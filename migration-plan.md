# Plan de migration /test/ → racine

Document de préparation — **ne rien exécuter sans instruction séparée**.
Le site réel vit sous `https://www.pepito-services.fr/test/` ; la racine
affiche la page « Site en construction » (`/opt/pepito/holding/`).

## Prérequis (avant toute bascule)

- [ ] Contenu validé par le propriétaire — tous les points de
      `TODO-CLIENT.md` soldés (FAQ, article démo, SIRET, zone, GBP).
- [ ] Fiche Google Business Profile opérationnelle (levier n°1 local).

## Étapes de bascule

1. **Code** — une seule variable pilote les URLs absolues :
   - `frontend/astro.config.mjs` : retirer `base: '/test'` (revenir à `/`).
     `site` reste `https://www.pepito-services.fr`.
   - Tout le reste (canonicals, og:url, sitemap, liens internes via
     `BASE_URL`, `settings.siteUrl`) suit automatiquement.
   - Vérifier `frontend/public/robots.txt` : remplacer le `Disallow`
     staging par `Allow: /` + `Sitemap: https://www.pepito-services.fr/sitemap.xml`.
2. **Env** — `infra/.env` sur le VPS : `PUBLIC_NOINDEX=0`
   (supprime meta robots + X-Robots-Tag applicatif).
3. **Caddy** (`/etc/caddy/Caddyfile`, bloc `www.pepito-services.fr`) :
   - supprimer le bloc `@preview /test*` avec `X-Robots-Tag` et le bloc
     `handle` du holding ;
   - servir l'app à la racine : `reverse_proxy 127.0.0.1:8094` ;
   - ajouter les redirections 301 `/test/<chemin>` → `/<chemin>`
     (table ci-dessous) — bloc `redir` par chemin ou matcher ;
   - `pepito-services.fr` (apex) → www : déjà en place.
4. **Robots.txt racine** — le fichier du holding devient :
   ```
   User-agent: *
   Allow: /
   Sitemap: https://www.pepito-services.fr/sitemap.xml
   ```
   (ou servir `frontend/public/robots.txt` via l'app).
5. **Déployer** : `cd /opt/pepito && git pull && docker compose -p pepito
   -f infra/docker-compose.production.yml --env-file infra/.env up -d --build
   backend frontend`, puis `caddy reload` / `systemctl reload caddy`.
6. **Vérifier** : robots.txt racine, plus aucun noindex sur `/`, sitemap
   racine 200, 301 sur `/test/` (échantillon), Search Console : soumettre
   le sitemap + inspection d'URL.

## Redirections 301 — les 43 URLs du sitemap staging

| Staging | Cible racine |
|---|---|
| `/test/` | `/` |
| `/test/a-propos/` | `/a-propos/` |
| `/test/realisations/` | `/realisations/` |
| `/test/services/` | `/services/` |
| `/test/clotures-rigides/` | `/clotures-rigides/` |
| `/test/clotures-souples/` | `/clotures-souples/` |
| `/test/clotures-alu-palissades/` | `/clotures-alu-palissades/` |
| `/test/portails-portillons/` | `/portails-portillons/` |
| `/test/motorisation-portail/` | `/motorisation-portail/` |
| `/test/terrassement-mini-pelle/` | `/terrassement-mini-pelle/` |
| `/test/zones/` | `/zones/` |
| `/test/actualites/` | `/actualites/` |
| `/test/contact/` | `/contact/` |
| `/test/mentions-legales/` | `/mentions-legales/` |
| `/test/politique-confidentialite/` | `/politique-confidentialite/` |
| `/test/realisations/cloture-rigide-chantier-residentiel/` | `/realisations/cloture-rigide-chantier-residentiel/` |
| `/test/realisations/palissade-d-occultation/` | `/realisations/palissade-d-occultation/` |
| `/test/realisations/portillon-d-acces/` | `/realisations/portillon-d-acces/` |
| `/test/realisations/delimitation-de-terrain/` | `/realisations/delimitation-de-terrain/` |
| `/test/realisations/cloture-rigide-ligne-de-propriete/` | `/realisations/cloture-rigide-ligne-de-propriete/` |
| `/test/realisations/occultation-sur-mesure/` | `/realisations/occultation-sur-mesure/` |
| `/test/realisations/portillon-et-cloture/` | `/realisations/portillon-et-cloture/` |
| `/test/realisations/bordure-et-delimitation/` | `/realisations/bordure-et-delimitation/` |
| `/test/realisations/cloture-rigide-avec-soubassement/` | `/realisations/cloture-rigide-avec-soubassement/` |
| `/test/realisations/palissade-decorative/` | `/realisations/palissade-decorative/` |
| `/test/realisations/chantier-fb-lot-001/` | `/realisations/chantier-fb-lot-001/` |
| `/test/realisations/chantier-fb-lot-002/` | `/realisations/chantier-fb-lot-002/` |
| `/test/realisations/chantier-fb-lot-003/` | `/realisations/chantier-fb-lot-003/` |
| `/test/realisations/chantier-fb-lot-004/` | `/realisations/chantier-fb-lot-004/` |
| `/test/realisations/chantier-fb-lot-005/` | `/realisations/chantier-fb-lot-005/` |
| `/test/realisations/chantier-fb-lot-006/` | `/realisations/chantier-fb-lot-006/` |
| `/test/realisations/chantier-fb-lot-013/` | `/realisations/chantier-fb-lot-013/` |
| `/test/realisations/preparation-de-terrain/` | `/realisations/preparation-de-terrain/` |
| `/test/realisations/nivellement-de-terrain/` | `/realisations/nivellement-de-terrain/` |
| `/test/realisations/creusement-de-tranchees/` | `/realisations/creusement-de-tranchees/` |
| `/test/realisations/curage-de-fosse/` | `/realisations/curage-de-fosse/` |
| `/test/realisations/arrachage-de-haie/` | `/realisations/arrachage-de-haie/` |
| `/test/clotures-palissades/saint-etienne/` | `/clotures-palissades/saint-etienne/` |
| `/test/clotures-palissades/montbrison/` | `/clotures-palissades/montbrison/` |
| `/test/clotures-palissades/issoire/` | `/clotures-palissades/issoire/` |
| `/test/clotures-portails/celles-sur-durolle/` | `/clotures-portails/celles-sur-durolle/` |
| `/test/clotures-portails/escoutoux/` | `/clotures-portails/escoutoux/` |
| `/test/clotures-portails/thiers/` | `/clotures-portails/thiers/` |

## Après la bascule

- Surveiller Search Console (couverture, erreurs de redirection).
- Les anciennes URL `/test/*` ne doivent plus répondre 200 : toutes en 301.
- `pepito.agencepoint.fr` (staging basic-auth) reste possible pour les
  tests futurs — prévoir un déploiement dédié si besoin.
