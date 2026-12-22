# TODO-CLIENT — points à valider avec le propriétaire

Liste des données et contenus provisoires en place sur le site. Chacun est
éditable à un seul endroit (indiqué). À faire valider **avant** d'exécuter
`migration-plan.md`.

## Contenus rédigés provisoirement (marqués « TODO-CLIENT : à valider »)

| Élément | Où | Édition |
|---|---|---|
| Réponses FAQ de `/services/` (5 questions : prix clôture rigide, délais, entretien portail alu, souple vs rigide, devis gratuit) | `frontend/src/data/service-categories.ts` → `servicesFaq` | code |
| Réponses FAQ des 6 pages services (`Quel prix / quel délai / quel secteur`) | `frontend/src/data/service-categories.ts` → `serviceFaq()` | code |
| Article de démonstration « Comment choisir entre clôture rigide, palissade et grillage souple ? » (brouillon, non publié) | table `articles` (BO → Actualités) | BO |

## Données certaines déjà centralisées (vérifier l'exactitude)

| Donnée | Valeur actuelle | Où |
|---|---|---|
| Téléphone | 06 68 53 26 38 | BO → Paramètres (`settings.phone`) |
| Email | contact@pepito-services.fr | `settings.email` |
| Adresse | 21 impasse de la Farge 63300 Thiers | `settings.address` |
| Horaires | Lun – Ven / 8h – 17h | `settings.hours` (+ spec JSON-LD `opens 08:00 / closes 17:00` dans `frontend/src/lib/seo.js`) |
| Zone annoncée | « 50km » | `settings.service_area` |
| Facebook | profil renseigné | `settings.facebook_url` |

## À confirmer explicitement

- **Confirmer la liste définitive des communes servies et le rayon
  d'intervention** — l'à-propos annonce « artisan local à Thiers, 50 km »,
  la page zones évoque « la Loire et Auvergne-Rhône-Alpes », et des pages
  communes existent en Loire (Saint-Étienne 42000, Montbrison) alors que
  Saint-Étienne est à plus de 100 km de Thiers. La liste des pages villes
  vit dans le BO (Pages villes / `city_pages`) ; `areaServed` du JSON-LD
  suit cette liste automatiquement.
- **URL de la fiche Google Business Profile** (`settings.google_profile_url`,
  actuellement vide) — alimente le lien footer, `sameAs` et le maillage SEO.
- **Instagram** (`settings.instagram_url`, actuellement vide) — renseigner
  ou assumer l'absence.
- **SIRET** — les mentions légales indiquent « Immatriculation en cours » ;
  remplacer par le numéro dès obtention.
- **Photo og:image par défaut** — actuellement la clôture rigide du hero
  (`frontend/public/og-default.jpg`, 1200×630). Remplaçable par une image
  dédiée si souhaité.
- Valider le template de title/meta des pages villes
  (« {Prestation} à {Commune} ({CP}) — Devis gratuit — Pépito Services »,
  généré par `backend/src/utils/citygen.js`, surchargeable fiche par fiche
  via `seo_meta` dans le BO).
