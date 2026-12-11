# Politique de Sécurité / Security Policy

Ce dépôt contient le portfolio statique de **Cheick Oumar Traoré**.

## Mesures de sécurité mises en place

- **Content Security Policy (CSP) stricte** (`index.html`, `_headers`, `vercel.json`) : aucun `'unsafe-inline'` ni `'unsafe-eval'` dans `script-src`, hash SHA-256 dédié à l'importmap, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`.
- **Subresource Integrity (SRI)** : vérification cryptographique `sha384` sur le module externe Three.js (`three@0.160.0`).
- **En-têtes HTTP de sécurité** prêts pour le déploiement (Netlify, Cloudflare Pages, Vercel) : `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security` (HSTS).
- **Protection DOM & formulaires** :
  - Configurations et dictionnaires i18n figés (`Object.freeze`).
  - Validation stricte des protocoles (`https:` / `mailto:`) et chemins relatifs des médias (`assets/...`), attributs `rel="noopener noreferrer"` et `referrerpolicy="no-referrer"` sur les liens externes.
  - Assainissement des entrées du formulaire (suppression CR/LF contre l'injection d'en-têtes, bornes de longueur, honeypot anti-bot, limitation de fréquence et délai d'expiration `AbortController` de 12 s).
- **Confidentialité des médias** : toutes les images du dossier `assets/` sont exemptes de métadonnées EXIF privées et de coordonnées GPS.

## Signaler une vulnérabilité

Pour signaler un problème de sécurité, écrivez à **cheicky.traore33@gmail.com**.
