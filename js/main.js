import { CONFIG } from './config.js';
import { EN } from './i18n.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/i;
const SAFE_ASSET_RE = /^assets\/[a-z0-9/_-]+\.(?:jpg|jpeg|png|webp|svg)$/i;
const cleanLine = (s) => String(s || '').replace(/[\r\n\0]+/g, ' ').trim();

/* =========================================================
   Config links (email, GitHub — protocol-validated)
   ========================================================= */
function applyConfig() {
  $$('[data-link]').forEach((a) => {
    const key = a.dataset.link;
    if (key === 'email') {
      if (!EMAIL_RE.test(CONFIG.email)) return;
      a.href = `mailto:${CONFIG.email}`;
      if (a.hasAttribute('data-link-text')) a.textContent = CONFIG.email;
    } else if (CONFIG[key]) {
      try {
        const u = new URL(CONFIG[key]);
        if (u.protocol !== 'https:') return;
        a.href = u.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.referrerPolicy = 'no-referrer';
      } catch (_) { /* ignore invalid URL */ }
    }
  });
  const ghLabel = $('[data-github-label]');
  if (ghLabel && CONFIG.githubLabel) ghLabel.textContent = CONFIG.githubLabel;
}

/* =========================================================
   i18n (FR source in HTML, frozen EN dictionary)
   ========================================================= */
const STR = Object.freeze({
  fr: Object.freeze({
    title: 'Cheick Oumar Traoré — Développeur Full-Stack & Architecte Logiciel',
    sending: 'Envoi en cours…',
    sent: 'Merci ! Votre message a bien été envoyé. Je vous réponds rapidement.',
    error: 'Oups, l’envoi a échoué. Écrivez-moi directement par e-mail.',
    invalid: 'Merci de remplir correctement tous les champs.',
    cooldown: 'Merci de patienter quelques secondes avant un nouvel envoi.',
    mailto: 'Votre client e-mail va s’ouvrir avec le message pré-rempli.',
    copied: 'Copié ✓',
  }),
  en: Object.freeze({
    title: 'Cheick Oumar Traoré — Full-Stack Developer & Software Architect',
    sending: 'Sending…',
    sent: 'Thank you! Your message has been sent. I’ll get back to you shortly.',
    error: 'Oops, sending failed. Please email me directly.',
    invalid: 'Please fill in all fields correctly.',
    cooldown: 'Please wait a few seconds before sending another message.',
    mailto: 'Your email client will open with the message pre-filled.',
    copied: 'Copied ✓',
  }),
});

let lang = 'fr';
const FR = {};
const FR_PH = {};
const i18nEls = $$('[data-i18n]');
const phEls = $$('[data-i18n-ph]');
i18nEls.forEach((el) => { if (!(el.dataset.i18n in FR)) FR[el.dataset.i18n] = el.innerHTML; });
phEls.forEach((el) => { FR_PH[el.dataset.i18nPh] = el.placeholder; });
Object.freeze(FR);
Object.freeze(FR_PH);

let refreshLightboxCaption = () => {};

function setLang(next) {
  lang = next === 'en' ? 'en' : 'fr';
  i18nEls.forEach((el) => {
    const k = el.dataset.i18n;
    const v = lang === 'en' ? EN[k] : FR[k];
    if (v != null) el.innerHTML = v;
  });
  phEls.forEach((el) => {
    const k = el.dataset.i18nPh;
    const v = lang === 'en' ? EN[k] : FR_PH[k];
    if (v != null) el.placeholder = v;
  });
  document.documentElement.lang = lang;
  document.title = STR[lang].title;
  $$('#lang-toggle [data-lang]').forEach((s) => s.classList.toggle('is-on', s.dataset.lang === lang));

  const activeLutBtn = $('#lut .lut-presets button.is-active');
  const lutName = $('#lut .lut-name');
  if (activeLutBtn && lutName) lutName.textContent = activeLutBtn.textContent;
  refreshLightboxCaption();

  try { localStorage.setItem('lang', lang); } catch (_) { /* private mode */ }
}

function initLang() {
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch (_) { /* ignore */ }
  setLang(saved === 'en' ? 'en' : 'fr');
  $('#lang-toggle')?.addEventListener('click', () => setLang(lang === 'fr' ? 'en' : 'fr'));
}

/* =========================================================
   Navigation : scroll state, progress, active link, mobile menu
   ========================================================= */
function initNav() {
  const nav = $('#nav');
  const bar = $('.scroll-progress');
  const hero = $('.hero');
  const links = $$('.nav-links a');
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  let ticking = false;

  const setActive = (id) => {
    links.forEach((l) => l.classList.remove('is-active'));
    if (id) map.get(id)?.classList.add('is-active');
  };

  const update = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('is-scrolled', y > 20);
    bar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    if (hero) {
      const p = clamp(y / hero.offsetHeight, 0, 1);
      document.documentElement.style.setProperty('--hero-fade', (1 - p * 0.85).toFixed(3));
    }
    if (y < 120) setActive(null);
    else if (max > 0 && y >= max - 40) setActive('contact');
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) setActive(e.target.id === 'top' ? null : e.target.id);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => io.observe(s));

  const burger = $('#nav-burger');
  const toggle = (open) => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => toggle(!document.body.classList.contains('menu-open')));
  links.forEach((a) => a.addEventListener('click', () => toggle(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
}

/* =========================================================
   Reveal on scroll
   ========================================================= */
function initReveal() {
  const els = $$('.reveal');
  $$('.poles, .timeline, .gallery').forEach((group) => {
    [...group.children].forEach((child, i) => child.style.setProperty('--rd', `${i * 0.07}s`));
  });
  if (reduced || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach((el) => io.observe(el));
}

/* =========================================================
   Custom cursor
   ========================================================= */
function initCursor() {
  if (!finePointer || reduced) return;
  document.documentElement.classList.add('has-cursor');
  const cursor = $('.cursor');
  const dot = $('.cursor-dot');
  const ring = $('.cursor-ring');
  let mx = -100, my = -100, rx = -100, ry = -100;

  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
  }, { passive: true });
  addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  addEventListener('pointerup', () => cursor.classList.remove('is-down'));

  const interactive = 'a, button, input[type="range"], .tag, .arch-node, .tile, .screen-card, .about-portrait, [data-cursor]';
  document.addEventListener('pointerover', (e) => {
    cursor.classList.toggle('is-hover', !!e.target.closest(interactive) || document.body.classList.contains('hover-3d'));
  });
  document.addEventListener('hover3d', () => cursor.classList.toggle('is-hover', document.body.classList.contains('hover-3d')));
  document.addEventListener('pointerleave', () => { mx = my = -100; });

  (function loop() {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(loop);
  })();
}

/* =========================================================
   Magnetic buttons & 3D tilt cards
   ========================================================= */
function initMagnetic() {
  if (!finePointer || reduced) return;
  $$('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (el.disabled) return;
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${x * 0.22}px, ${y * 0.32}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

function initTilt() {
  if (!finePointer || reduced) return;
  $$('.tilt').forEach((el) => {
    const max = el.classList.contains('tile') ? 6 : 4;
    el.addEventListener('pointerenter', () => el.classList.add('is-tilting'));
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
      el.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`);
      el.style.setProperty('--mx', `${px * 100}%`);
      el.style.setProperty('--my', `${py * 100}%`);
    });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  });
}

/* =========================================================
   3D tag sphere (stack)
   ========================================================= */
function initTagSphere() {
  const el = $('#tag-sphere');
  if (!el) return;
  const TAGS = [
    ['Node.js', 'backend'], ['Express', 'backend'], ['TypeScript', 'backend'], ['tsx', 'backend'],
    ['Java', 'backend'], ['Quarkus', 'backend'], ['Python', 'backend'], ['REST API', 'backend'],
    ['Microservices', 'backend'], ['Turborepo', 'backend'], ['Monorepo', 'backend'],
    ['React Native', 'front'], ['Expo', 'front'], ['HTML', 'front'], ['CSS', 'front'], ['JavaScript', 'front'],
    ['PostgreSQL', 'data'], ['Neon Cloud', 'data'], ['Prisma ORM', 'data'], ['Docker', 'data'], ['Git', 'data'], ['GitHub', 'data'],
    ['Data', 'modeling'], ['Projections', 'modeling'], ['Workflows', 'modeling'], ['KPIs', 'modeling'],
  ];
  const N = TAGS.length;
  const items = TAGS.map(([label, pole], i) => {
    const phi = Math.acos(-1 + (2 * i + 1) / N);
    const theta = Math.sqrt(N * Math.PI) * phi;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tag';
    b.textContent = label;
    b.dataset.pole = pole;
    el.appendChild(b);
    return { el: b, x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
  });

  let R = 0;
  const resize = () => { R = el.clientWidth * 0.38; };
  resize();
  new ResizeObserver(resize).observe(el);

  let vx = 0.0022, vy = 0.0032;
  const base = { vx: 0.0022, vy: 0.0032 };
  let dragging = false, lastX = 0, lastY = 0, hovering = false, moved = 0;

  el.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    vy = dx * 0.004; vx = -dy * 0.004;
    lastX = e.clientX; lastY = e.clientY;
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    el.releasePointerCapture?.(e.pointerId);
    if (moved < 6) {
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tag');
      if (target) highlightPole(target.dataset.pole);
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('pointerenter', () => { hovering = true; });
  el.addEventListener('pointerleave', () => { hovering = false; });
  el.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('tag')) {
      e.preventDefault(); highlightPole(e.target.dataset.pole);
    }
  });

  function rotate(ax, ay) {
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
    for (const p of items) {
      const y1 = p.y * cx - p.z * sx;
      const z1 = p.y * sx + p.z * cx;
      const x2 = p.x * cy + z1 * sy;
      const z2 = -p.x * sy + z1 * cy;
      p.x = x2; p.y = y1; p.z = z2;
    }
  }
  function render() {
    for (const p of items) {
      const s = 0.62 + (p.z + 1) * 0.28;
      p.el.style.transform = `translate(-50%, -50%) translate3d(${(p.x * R).toFixed(1)}px, ${(p.y * R).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
      p.el.style.opacity = (0.22 + (p.z + 1) * 0.39).toFixed(2);
      p.el.style.zIndex = String(Math.round((p.z + 1) * 100));
      p.el.style.filter = p.z < -0.35 ? 'blur(.6px)' : '';
    }
  }

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(el);
  render();

  (function loop() {
    if (visible && !reduced) {
      if (!dragging) {
        const k = hovering ? 0.25 : 1;
        vx += (base.vx * k - vx) * 0.03;
        vy += (base.vy * k - vy) * 0.03;
      }
      rotate(vx, vy);
      render();
    }
    requestAnimationFrame(loop);
  })();

  $$('.pole').forEach((pole) => {
    pole.addEventListener('pointerenter', () => setTagsActive(pole.dataset.pole));
    pole.addEventListener('pointerleave', () => setTagsActive(activePole));
  });
}

let activePole = null;
function setTagsActive(pole) {
  $$('.tag').forEach((t) => t.classList.toggle('is-active', !!pole && t.dataset.pole === pole));
}
function highlightPole(pole) {
  activePole = activePole === pole ? null : pole;
  setTagsActive(activePole);
  $$('.pole').forEach((p) => p.classList.toggle('is-active', p.dataset.pole === activePole));
}

/* =========================================================
   Workflow stepper (DGBF · DSIB)
   ========================================================= */
function initWorkflow() {
  const wf = $('#workflow');
  if (!wf) return;
  const steps = $$('.wf-step', wf);
  const panels = $$('.wf-panel', wf);
  const bar = $('.wf-progress span', wf);
  let cur = 0, pausedUntil = 0, visible = false;

  steps.forEach((s, i) => {
    s.id = `wf-tab-${i}`;
    panels[i].id = `wf-panel-${i}`;
    s.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('aria-labelledby', s.id);
  });

  const go = (i) => {
    cur = (i + steps.length) % steps.length;
    steps.forEach((s, j) => {
      s.classList.toggle('is-active', j === cur);
      s.classList.toggle('is-done', j < cur);
      s.setAttribute('aria-selected', String(j === cur));
      s.tabIndex = j === cur ? 0 : -1;
    });
    panels.forEach((p, j) => { p.hidden = j !== cur; });
    bar.style.width = `${(cur / (steps.length - 1)) * 100}%`;
  };

  steps.forEach((s, i) => s.addEventListener('click', () => { go(i); pausedUntil = Date.now() + 12000; }));
  wf.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      go(cur + (e.key === 'ArrowRight' ? 1 : -1));
      steps[cur].focus();
      pausedUntil = Date.now() + 12000;
    }
  });

  go(0);
  if (reduced) return;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.4 }).observe(wf);
  setInterval(() => {
    if (visible && Date.now() > pausedUntil && !wf.matches(':hover')) go(cur + 1);
  }, 3800);
}

/* =========================================================
   LUT before / after comparator (real photo + fallback)
   ========================================================= */
function drawFallbackScene(ctx, w, h) {
  const horizon = h * 0.62;
  let g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, '#102048');
  g.addColorStop(0.5, '#35508c');
  g.addColorStop(1, '#e0a96d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, horizon + 1);
  g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, '#44629a');
  g.addColorStop(1, '#0b1224');
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, w, h - horizon);
}

function initLut() {
  const fig = $('#lut');
  if (!fig) return;
  const stage = $('.lut-stage', fig);
  const before = $('#lut-before');
  const after = $('#lut-after');
  const range = $('#lut-range');
  const nameEl = $('.lut-name', fig);
  let photo = null;

  const paint = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    [before, after].forEach((c) => { c.width = w * dpr; c.height = h * dpr; });
    const ctx = before.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (photo) {
      const s = Math.max(w / photo.width, h / photo.height);
      ctx.drawImage(photo, (w - photo.width * s) / 2, (h - photo.height * s) / 2, photo.width * s, photo.height * s);
    } else {
      drawFallbackScene(ctx, w, h);
    }
    const actx = after.getContext('2d');
    actx.setTransform(1, 0, 0, 1, 0, 0);
    actx.drawImage(before, 0, 0);
  };

  if (CONFIG.media?.lutDemo && SAFE_ASSET_RE.test(CONFIG.media.lutDemo)) {
    const img = new Image();
    img.onload = () => { photo = img; paint(); };
    img.src = CONFIG.media.lutDemo;
  }

  new ResizeObserver(paint).observe(stage);
  paint();

  const setPos = (v) => { stage.style.setProperty('--pos', `${clamp(Number(v) || 50, 0, 100)}%`); };
  range.addEventListener('input', () => setPos(range.value));

  $$('.lut-presets button', fig).forEach((b) => {
    b.addEventListener('click', () => {
      fig.dataset.preset = b.dataset.preset;
      $$('.lut-presets button', fig).forEach((x) => x.classList.toggle('is-active', x === b));
      nameEl.textContent = b.textContent;
    });
  });

  if (!reduced) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t) => {
        const p = clamp((t - t0) / 1800, 0, 1);
        const v = 50 + Math.sin(p * Math.PI * 2) * 26 * (1 - p);
        setPos(v); range.value = v;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.5 });
    io.observe(stage);
  }
}

/* =========================================================
   Lightbox (grouped prev/next, bilingual caption, path-checked)
   ========================================================= */
function initLightbox() {
  const lb = $('#lightbox');
  if (!lb) return;
  const img = $('#lightbox-img', lb);
  const cap = $('#lightbox-cap', lb);
  const countEl = $('#lightbox-count', lb);
  const closeBtn = $('#lightbox-close', lb);
  const prevBtn = $('#lightbox-prev', lb);
  const nextBtn = $('#lightbox-next', lb);

  const allItems = $$('[data-zoom]');
  let group = [];
  let idx = 0;
  let lastTrigger = null;

  const getCaption = (el) => (lang === 'en' && el.dataset.captionEn ? el.dataset.captionEn : el.dataset.caption || '');

  const show = (i) => {
    if (!group.length) return;
    idx = (i + group.length) % group.length;
    const el = group[idx];
    const src = el.dataset.zoom || '';
    if (!SAFE_ASSET_RE.test(src)) return;
    const innerImg = $('img', el);
    const caption = getCaption(el);
    img.src = src;
    img.alt = innerImg?.alt || caption;
    cap.textContent = caption;
    const multi = group.length > 1;
    if (prevBtn) prevBtn.hidden = !multi;
    if (nextBtn) nextBtn.hidden = !multi;
    if (countEl) {
      countEl.hidden = !multi;
      countEl.textContent = `${idx + 1} / ${group.length}`;
    }
  };

  refreshLightboxCaption = () => {
    if (!lb.hidden && group[idx]) cap.textContent = getCaption(group[idx]);
  };

  const openFrom = (el) => {
    const src = el.dataset.zoom || '';
    if (!SAFE_ASSET_RE.test(src)) return;
    lastTrigger = el;
    const gName = el.dataset.zoomGroup;
    group = gName ? allItems.filter((x) => x.dataset.zoomGroup === gName) : [el];
    idx = Math.max(0, group.indexOf(el));
    show(idx);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  };

  const close = () => {
    if (lb.hidden) return;
    lb.hidden = true;
    img.removeAttribute('src');
    document.body.style.overflow = '';
    lastTrigger?.focus?.();
  };

  allItems.forEach((el) => {
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.addEventListener('click', () => openFrom(el));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFrom(el); }
    });
  });

  prevBtn?.addEventListener('click', () => show(idx - 1));
  nextBtn?.addEventListener('click', () => show(idx + 1));
  closeBtn.addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && group.length > 1) show(idx - 1);
    else if (e.key === 'ArrowRight' && group.length > 1) show(idx + 1);
  });
}

/* =========================================================
   Contact form (sanitized, length-bounded, rate-limited)
   ========================================================= */
function initForm() {
  const form = $('#contact-form');
  if (!form) return;
  const status = $('#form-status');
  const submitBtn = $('button[type="submit"]', form);
  let cooldownUntil = 0;
  let sending = false;

  const setStatus = (key, cls = '') => {
    status.textContent = STR[lang][key];
    status.className = `form-status ${cls}`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;

    const data = new FormData(form);
    if (data.get('_gotcha')) return; // honeypot

    if (Date.now() < cooldownUntil) {
      setStatus('cooldown', 'is-err');
      return;
    }

    const name = cleanLine(data.get('name'));
    const email = cleanLine(data.get('email'));
    const message = String(data.get('message') || '').replace(/\0/g, '').trim();
    const allowedSubjects = [...form.elements.subject.options].map((o) => o.value);
    const rawSubject = cleanLine(data.get('subject'));
    const subjectVal = allowedSubjects.includes(rawSubject) ? rawSubject : allowedSubjects[0];

    const checks = {
      name: name.length >= 2 && name.length <= 100,
      email: email.length <= 160 && EMAIL_RE.test(email),
      message: message.length >= 5 && message.length <= 3000,
    };

    let ok = true;
    Object.entries(checks).forEach(([field, valid]) => {
      form.elements[field].closest('.field').classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) { setStatus('invalid', 'is-err'); return; }

    if (CONFIG.formspreeEndpoint) {
      let endpointUrl;
      try {
        endpointUrl = new URL(CONFIG.formspreeEndpoint);
        if (endpointUrl.protocol !== 'https:' || endpointUrl.hostname !== 'formspree.io') throw new Error('Untrusted endpoint');
      } catch (_) {
        setStatus('error', 'is-err');
        return;
      }

      sending = true;
      if (submitBtn) submitBtn.disabled = true;
      setStatus('sending');
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);

      try {
        const payload = new FormData();
        payload.set('name', name);
        payload.set('email', email);
        payload.set('subject', subjectVal);
        payload.set('message', message);

        const res = await fetch(endpointUrl.href, {
          method: 'POST',
          body: payload,
          headers: { Accept: 'application/json' },
          signal: ctrl.signal,
          referrerPolicy: 'strict-origin-when-cross-origin',
        });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        cooldownUntil = Date.now() + 15000;
        setStatus('sent', 'is-ok');
      } catch (_) {
        setStatus('error', 'is-err');
      } finally {
        clearTimeout(timer);
        sending = false;
        if (submitBtn) submitBtn.disabled = false;
      }
    } else if (EMAIL_RE.test(CONFIG.email)) {
      const subject = `[Portfolio] ${subjectVal} — ${name}`;
      const body = `${message}\n\n— ${name} (${email})`;
      cooldownUntil = Date.now() + 8000;
      window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus('mailto', 'is-ok');
    }
  });

  form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-invalid'));

  $('#copy-email')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (!EMAIL_RE.test(CONFIG.email)) return;
    try {
      await navigator.clipboard.writeText(CONFIG.email);
      btn.textContent = STR[lang].copied;
      btn.classList.add('is-done');
      setTimeout(() => {
        btn.innerHTML = lang === 'en' ? EN['contact.copy'] : FR['contact.copy'];
        btn.classList.remove('is-done');
      }, 1800);
    } catch (_) {
      window.location.href = `mailto:${CONFIG.email}`;
    }
  });
}

/* =========================================================
   Misc : Abidjan clock, year
   ========================================================= */
function initClock() {
  const el = $('#abj-time');
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Abidjan', hour: '2-digit', minute: '2-digit' });
  const tick = () => { el.textContent = fmt.format(new Date()); };
  tick();
  setInterval(tick, 30000);
  const y = $('#year');
  if (y) y.textContent = String(new Date().getFullYear());
}

/* ========================================================= */
applyConfig();
initLang();
initNav();
initReveal();
initCursor();
initMagnetic();
initTilt();
initTagSphere();
initWorkflow();
initLut();
initLightbox();
initForm();
initClock();
requestAnimationFrame(() => document.documentElement.classList.add('smooth'));
