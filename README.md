# Portfolio — Cheick Oumar Traoré

Site portfolio interactif (HTML5 / CSS3 / modules ES + scène 3D **Three.js**), conçu sans étape de build ni dépendances lourdes.

## Aperçu

- **Scène 3D interactive (Three.js)** modélisant une architecture microservices (`api-gateway`, `auth-service`, `budget-service` Java/Quarkus, `projection-svc` Python, `postgres` Neon/Prisma, `mobile-app` Expo, `containers` Docker).
- **Sphère 3D de compétences** reliée aux 4 pôles techniques.
- **Projets & réalisations** : simulateur de workflow en 5 étapes + captures réelles du stage **DGBF · DSIB**, schéma d'architecture animé du projet **Capstone (IUGB)**.
- **Section « Hors du code »** : comparateur interactif avant/après d'étalonnage couleur (**LOG vs LUT 3D**) et galerie photographique personnelle avec visionneuse plein écran.
- **Bilingue FR / EN** instantané.
- **Sécurité renforcée** : CSP stricte sans `unsafe-inline` script, Subresource Integrity (`sha384`) sur Three.js, en-têtes HTTP (`_headers`, `vercel.json`), validation des entrées et médias sans EXIF/GPS (voir `SECURITY.md`).

## Lancer en local

Les modules ES nécessitent un serveur HTTP local :

```bash
cd Portfolio
python -m http.server 5500
# ou
npx serve .
```

Puis ouvrir `http://localhost:5500`.

## Personnaliser

| Élément | Fichier |
|---|---|
| E-mail, GitHub, endpoint Formspree | `js/config.js` |
| Textes français | `index.html` |
| Traductions anglaises | `js/i18n.js` |
| Palette (thème bleu) & typographies | `css/style.css` |
| Graphe 3D des microservices | `js/hero3d.js` |

## Déploiement

100 % statique — compatible **GitHub Pages**, **Cloudflare Pages**, **Netlify** et **Vercel** (les fichiers `_headers` et `vercel.json` appliquent automatiquement les en-têtes HTTP de sécurité).
