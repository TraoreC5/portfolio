/**
 * Hero 3D — an interactive microservices architecture (Cobalt Blue edition).
 * Nodes = services, curved edges = network calls, cobalt packets = requests.
 * Drag to rotate · hover a service · click it to fire a burst of requests.
 */
import * as THREE from 'three';

const canvas = document.getElementById('hero-canvas');
if (canvas) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    document.documentElement.classList.add('no-webgl');
    return;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const host = canvas.parentElement;
  const hero = host.closest('.hero');
  const labelsLayer = document.getElementById('hero-labels');

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const BG = new THREE.Color('#F2F5FA');
  const INK = new THREE.Color('#0C1424');
  const ACCENT = new THREE.Color('#1E5EFF');
  const DARK = new THREE.Color(0x13203B);
  const customCursor = document.documentElement.classList.contains('has-cursor');

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 14, 30);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.4, 15);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd4deec, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.85);
  key.position.set(6, 9, 10);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x528bff, 1.35);
  rim.position.set(-8, -3, -6);
  scene.add(rim);

  const root = new THREE.Group();
  const world = new THREE.Group();
  scene.add(root);
  root.add(world);

  /* ---------- services ---------- */
  const SERVICES = [
    { id: 'gateway', label: 'api-gateway', sub: 'Node.js · Express', pos: [0, 0.1, 0], size: 0.78, core: true },
    { id: 'auth', label: 'auth-service', sub: 'TypeScript', pos: [-3.3, 1.9, 0.9], size: 0.42 },
    { id: 'budget', label: 'budget-service', sub: 'Java · Quarkus', pos: [3.2, 2.0, -0.4], size: 0.52 },
    { id: 'analytics', label: 'projection-svc', sub: 'Python', pos: [3.5, -1.8, 1.0], size: 0.48 },
    { id: 'db', label: 'postgres', sub: 'Neon · Prisma', pos: [-0.2, -3.2, -0.6], size: 0.5, shape: 'db' },
    { id: 'mobile', label: 'mobile-app', sub: 'React Native · Expo', pos: [-3.7, -1.5, -0.8], size: 0.4, shape: 'box' },
    { id: 'registry', label: 'containers', sub: 'Docker', pos: [0.5, 3.4, -1.6], size: 0.36, shape: 'box' },
  ];
  const EDGES = [
    ['mobile', 'gateway'], ['gateway', 'auth'], ['gateway', 'budget'], ['gateway', 'analytics'],
    ['budget', 'db'], ['analytics', 'db'], ['auth', 'db'], ['registry', 'budget'],
    ['registry', 'gateway'], ['mobile', 'auth'], ['budget', 'analytics'],
  ];

  const solidMat = new THREE.MeshStandardMaterial({ color: 0x13203b, roughness: 0.36, metalness: 0.24, flatShading: true });
  const coreMat = new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.32, metalness: 0.12, emissive: ACCENT, emissiveIntensity: 0.28, flatShading: true });

  const nodes = SERVICES.map((s) => {
    const group = new THREE.Group();
    group.position.fromArray(s.pos);
    const mat = (s.core ? coreMat : solidMat).clone();
    let core;

    if (s.shape === 'db') {
      core = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const disk = new THREE.Mesh(new THREE.CylinderGeometry(s.size, s.size, s.size * 0.42, 32), mat);
        disk.position.y = (i - 1) * s.size * 0.52;
        core.add(disk);
      }
    } else if (s.shape === 'box') {
      core = new THREE.Mesh(new THREE.BoxGeometry(s.size * 1.4, s.size * 1.4, s.size * 1.4), mat);
    } else {
      core = new THREE.Mesh(new THREE.IcosahedronGeometry(s.size, s.core ? 1 : 0), mat);
    }
    group.add(core);

    const shell = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(s.size * 1.6, 1)),
      new THREE.LineBasicMaterial({ color: s.core ? ACCENT : INK, transparent: true, opacity: s.core ? 0.52 : 0.15 }),
    );
    group.add(shell);

    let rings = [];
    if (s.core) {
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(s.size * 2.2, 0.018, 8, 140), new THREE.MeshBasicMaterial({ color: ACCENT }));
      r1.rotation.x = Math.PI / 2.3;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(s.size * 2.7, 0.01, 8, 140), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.32 }));
      r2.rotation.set(Math.PI / 3, Math.PI / 5, 0);
      group.add(r1, r2);
      rings = [r1, r2];
    }
    world.add(group);

    const label = document.createElement('div');
    label.className = `node-label${s.core ? ' is-core' : ''}`;
    const nameSpan = document.createElement('span');
    nameSpan.className = 'nl-name';
    nameSpan.textContent = s.label;
    const subSpan = document.createElement('span');
    subSpan.className = 'nl-sub';
    subSpan.textContent = s.sub;
    label.append(nameSpan, subSpan);
    labelsLayer?.appendChild(label);

    return { ...s, isCore: !!s.core, group, core, shell, rings, mat, label, hover: 0, pulse: 0, scale: 1, spin: 0.2 + Math.random() * 0.3 };
  });
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  /* ---------- edges ---------- */
  const lineMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.22 });
  const links = EDGES.map(([a, b]) => {
    const A = byId[a].group.position;
    const B = byId[b].group.position;
    const mid = A.clone().add(B).multiplyScalar(0.5);
    mid.z += 1.1;
    mid.y += 0.25;
    const curve = new THREE.QuadraticBezierCurve3(A.clone(), mid, B.clone());
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(60)), lineMat.clone());
    world.add(line);
    return { a: byId[a], b: byId[b], curve, line };
  });

  /* ---------- packets ---------- */
  const packetGeo = new THREE.SphereGeometry(0.075, 14, 14);
  const packetMat = new THREE.MeshBasicMaterial({ color: ACCENT });
  const packetInk = new THREE.MeshBasicMaterial({ color: INK });
  const haloTex = makeHalo();
  const packets = [];

  function spawn(link, opts = {}) {
    const dir = opts.dir ?? (Math.random() < 0.5 ? 1 : -1);
    const mesh = new THREE.Mesh(packetGeo, opts.ink ? packetInk : packetMat);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: ACCENT, transparent: true, opacity: opts.ink ? 0 : 0.6, depthWrite: false }));
    halo.scale.setScalar(0.58);
    mesh.add(halo);
    world.add(mesh);
    packets.push({
      link, dir, mesh, halo,
      t: dir > 0 ? 0 : 1,
      speed: opts.speed ?? 0.16 + Math.random() * 0.22,
      ambient: !opts.burst,
      delay: opts.delay ?? Math.random() * 3,
    });
  }
  if (!reduced) {
    links.forEach((l, i) => { spawn(l); if (i % 2 === 0) spawn(l, { ink: true }); });
  }

  function burst(node) {
    node.pulse = 1;
    links.filter((l) => l.a === node || l.b === node).forEach((l) => {
      for (let k = 0; k < 3; k++) {
        spawn(l, { dir: l.a === node ? 1 : -1, speed: 0.55 + Math.random() * 0.25, burst: true, delay: k * 0.12 });
      }
    });
  }

  /* ---------- particles & blueprint grid ---------- */
  const P = 520;
  const pPos = new Float32Array(P * 3);
  for (let i = 0; i < P; i++) {
    const r = 7 + Math.random() * 10;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pPos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.6, r * Math.cos(ph)], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: ACCENT, map: haloTex, size: 0.09, transparent: true, opacity: 0.42, alphaTest: 0.02, depthWrite: false, sizeAttenuation: true }),
  );
  scene.add(particles);

  const grid = new THREE.GridHelper(40, 40, ACCENT, ACCENT);
  grid.material.transparent = true;
  grid.material.opacity = 0.085;
  grid.position.y = -5.2;
  root.add(grid);

  /* ---------- interaction ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(10, 10);
  let rotY = -0.35, rotX = 0.12, velY = 0, velX = 0;
  let parX = 0, parY = 0, tParX = 0, tParY = 0;
  let dragging = false, dragDist = 0, lastX = 0, lastY = 0;
  let hovered = null;

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; dragDist = 0; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (dragging) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      dragDist += Math.abs(dx) + Math.abs(dy);
      velY = dx * 0.005; velX = dy * 0.004;
      rotY += velY; rotX = THREE.MathUtils.clamp(rotX + velX, -0.8, 0.8);
      lastX = e.clientX; lastY = e.clientY;
    }
  });
  const release = (e) => {
    if (!dragging) return;
    dragging = false;
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (dragDist < 6 && hovered) burst(hovered);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { ndc.set(10, 10); });

  window.addEventListener('pointermove', (e) => {
    tParX = (e.clientX / innerWidth) * 2 - 1;
    tParY = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  function setHovered(n) {
    if (n === hovered) return;
    if (hovered) hovered.label.classList.remove('is-hover');
    hovered = n;
    if (hovered) hovered.label.classList.add('is-hover');
    if (!customCursor) canvas.style.cursor = hovered ? 'pointer' : 'grab';
    document.body.classList.toggle('hover-3d', !!hovered);
    document.dispatchEvent(new Event('hover3d'));
  }

  /* ---------- layout ---------- */
  let W = 1, H = 1, isDesktop = true;
  function resize() {
    W = host.clientWidth; H = host.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    isDesktop = W > 960;
    if (isDesktop) {
      root.position.set(W / H > 1.9 ? 4.2 : 3.5, -0.05, 0);
      root.scale.setScalar(0.8);
      camera.fov = 38;
    } else {
      root.position.set(0.25, 2.35, 0);
      root.scale.setScalar(W < 600 ? 0.56 : 0.72);
      camera.fov = 46;
    }
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  /* ---------- scroll coupling ---------- */
  let scrollP = 0;
  window.addEventListener('scroll', () => {
    scrollP = THREE.MathUtils.clamp(window.scrollY / (hero?.offsetHeight || innerHeight), 0, 1);
  }, { passive: true });

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const coreMeshes = nodes.map((n) => n.core);

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (!dragging) {
      velY *= 0.94; velX *= 0.9;
      rotY += velY + (reduced ? 0 : dt * 0.08);
      rotX += velX;
      rotX += (0.12 - rotX) * 0.02;
    }
    parX += (tParX - parX) * 0.05;
    parY += (tParY - parY) * 0.05;
    world.rotation.y = rotY + parX * 0.25;
    world.rotation.x = rotX + parY * 0.12 + scrollP * 0.5;
    world.position.y = (reduced ? 0 : Math.sin(t * 0.7) * 0.12) + scrollP * 1.8;
    camera.position.z = 15 + scrollP * 4;
    particles.rotation.y = t * 0.015 + parX * 0.1;

    if (!dragging) {
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(coreMeshes, true)[0];
      setHovered(hit ? nodes.find((n) => n.core === hit.object || n.core === hit.object.parent) : null);
    }

    for (const n of nodes) {
      n.hover += ((n === hovered ? 1 : 0) - n.hover) * 0.15;
      n.pulse *= 0.93;
      const target = 1 + n.hover * 0.22 + n.pulse * 0.35;
      n.scale += (target - n.scale) * 0.2;
      n.group.scale.setScalar(n.scale);
      if (!reduced) {
        n.core.rotation.y += dt * n.spin;
        n.core.rotation.x += dt * n.spin * 0.4;
        n.shell.rotation.y -= dt * 0.12;
      }
      n.shell.material.opacity = (n.isCore ? 0.52 : 0.15) + n.hover * 0.4 + n.pulse * 0.4;
      if (!n.isCore) n.mat.color.lerpColors(DARK, ACCENT, Math.max(n.hover, n.pulse) * 0.88);
      n.rings.forEach((r, i) => { r.rotation.z += dt * (i ? -0.3 : 0.45); });

      n.group.getWorldPosition(tmp);
      const depth = tmp.z;
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * W;
      const y = (-tmp.y * 0.5 + 0.5) * H;
      const flip = x > W - 170;
      n.label.style.transform = flip
        ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(calc(-100% - 44px))`
        : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      n.label.style.opacity = THREE.MathUtils.clamp(0.35 + (depth + 3) / 7, 0.3, 1).toFixed(2);
      n.label.style.zIndex = String(Math.round(depth * 10 + 100));
    }

    for (const l of links) {
      const k = Math.max(l.a.hover, l.b.hover, l.a.pulse, l.b.pulse);
      l.line.material.opacity = 0.2 + k * 0.52;
      l.line.material.color.lerpColors(INK, ACCENT, k);
    }

    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      if (p.delay > 0) { p.delay -= dt; p.mesh.visible = false; continue; }
      p.mesh.visible = true;
      p.t += p.dir * p.speed * dt;
      if (p.t > 1 || p.t < 0) {
        const arrived = p.dir > 0 ? p.link.b : p.link.a;
        arrived.pulse = Math.max(arrived.pulse, p.ambient ? 0.25 : 0.7);
        if (p.ambient) {
          p.dir = Math.random() < 0.5 ? 1 : -1;
          p.t = p.dir > 0 ? 0 : 1;
          p.delay = Math.random() * 1.5;
        } else {
          world.remove(p.mesh);
          p.halo.material.dispose();
          packets.splice(i, 1);
          continue;
        }
      }
      p.link.curve.getPoint(THREE.MathUtils.clamp(p.t, 0, 1), p.mesh.position);
    }

    renderer.render(scene, camera);
  }

  let onScreen = true;
  const setLoop = () => renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; clock.getDelta(); setLoop(); }).observe(host);
  document.addEventListener('visibilitychange', () => { clock.getDelta(); setLoop(); });
  if (!customCursor) canvas.style.cursor = 'grab';
  setLoop();
}

function makeHalo() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
