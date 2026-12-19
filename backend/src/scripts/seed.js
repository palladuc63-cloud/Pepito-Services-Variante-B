import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql, eq } from 'drizzle-orm';
import { db } from '../db.js';
import { users, categories, services, projects, projectImages, settings, contentBlocks } from '../db/schema.js';
import { hashPassword } from '../utils/auth.js';
import { slugify } from '../utils/slug.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_IMG_DIR = path.join(__dirname, '..', '..', 'seed-images');
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'storage', 'uploads');

// ── Schéma (CREATE TABLE IF NOT EXISTS — compatible MariaDB) ──
const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin') NOT NULL DEFAULT 'admin',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    label VARCHAR(100) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS services (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    summary VARCHAR(500),
    description TEXT,
    image_url VARCHAR(500),
    confirmed TINYINT(1) NOT NULL DEFAULT 0,
    provisional TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    category_id BIGINT REFERENCES categories(id),
    summary VARCHAR(500),
    description TEXT,
    image_url VARCHAR(500),
    city VARCHAR(120),
    tags JSON,
    published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS slides (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200),
    subtitle VARCHAR(300),
    image_url VARCHAR(500),
    project_id BIGINT REFERENCES projects(id),
    link_url VARCHAR(500),
    link_label VARCHAR(100),
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS project_images (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    project_id BIGINT NOT NULL REFERENCES projects(id),
    image_url VARCHAR(500) NOT NULL,
    alt VARCHAR(255),
    sort_order INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS city_pages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(160) NOT NULL,
    city VARCHAR(120) NOT NULL,
    service_slug VARCHAR(80) NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    image_url VARCHAR(500),
    lat DOUBLE,
    lng DOUBLE,
    auto TINYINT(1) NOT NULL DEFAULT 0,
    published TINYINT(1) NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_city_page (service_slug, slug)
  )`,
  `CREATE TABLE IF NOT EXISTS seo_meta (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    entity_type ENUM('page','project','article','city_page','service') NOT NULL,
    entity_id BIGINT NOT NULL,
    meta_title VARCHAR(200),
    meta_desc VARCHAR(300),
    og_image VARCHAR(500)
  )`,
  `CREATE TABLE IF NOT EXISTS redirects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    old_path VARCHAR(500) NOT NULL UNIQUE,
    new_path VARCHAR(500) NOT NULL,
    status INT NOT NULL DEFAULT 301
  )`,
  `CREATE TABLE IF NOT EXISTS articles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    summary VARCHAR(500),
    content TEXT,
    image_url VARCHAR(500),
    published TINYINT(1) NOT NULL DEFAULT 0,
    published_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(40),
    project_type VARCHAR(100),
    message TEXT NOT NULL,
    source VARCHAR(40) NOT NULL DEFAULT 'contact',
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    replied_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS prospects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(40),
    source VARCHAR(40) NOT NULL DEFAULT 'contact',
    project_type VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'nouveau',
    consent TINYINT(1) NOT NULL DEFAULT 0,
    notes TEXT,
    last_contact_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    \`key\` VARCHAR(80) PRIMARY KEY,
    value TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS social_posts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ref_type ENUM('project','article') NOT NULL,
    ref_id INT NOT NULL,
    platform ENUM('facebook','google') NOT NULL DEFAULT 'facebook',
    content TEXT NOT NULL,
    image_url VARCHAR(500),
    link_url VARCHAR(500),
    status ENUM('draft','approved','published','failed') NOT NULL DEFAULT 'draft',
    fb_post_id VARCHAR(120),
    error TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP NULL
  )`,
  `CREATE TABLE IF NOT EXISTS content_blocks (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    page_key VARCHAR(100) NOT NULL,
    zone VARCHAR(50) DEFAULT 'main',
    block_key VARCHAR(150) NOT NULL,
    label VARCHAR(255) DEFAULT '',
    type VARCHAR(20) DEFAULT 'html',
    value LONGTEXT,
    sort_order INT DEFAULT 0,
    UNIQUE KEY uq_block_key (block_key),
    KEY idx_page (page_key, zone)
  )`,
];

async function ensureTables() {
  for (const stmt of DDL) await db.execute(sql.raw(stmt));
}

// Copie les images de seed vers le volume d'uploads (idempotent)
function copySeedImages() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(SEED_IMG_DIR)) return;
  for (const f of fs.readdirSync(SEED_IMG_DIR)) {
    const dest = path.join(UPLOAD_DIR, f);
    if (!fs.existsSync(dest)) fs.copyFileSync(path.join(SEED_IMG_DIR, f), dest);
  }
}

async function main() {
  await ensureTables();
  console.log('Tables OK.');
  copySeedImages();

  // 1. Admin
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('ADMIN_EMAIL et ADMIN_PASSWORD requis dans .env');
  const [existing] = await db.select().from(users).where(eq(users.email, email));
  if (!existing) {
    await db.insert(users).values({ email, passwordHash: await hashPassword(password) });
    console.log(`Admin créé : ${email}`);
  } else {
    console.log('Admin déjà présent, ignoré.');
  }

  // 2. Catégories — activités réelles : clôtures / portails / petits terrassements
  const cats = [
    { slug: 'clotures', label: 'Clôtures', sortOrder: 0 },
    { slug: 'clotures-alu-palissades', label: 'Clôtures alu & palissades', sortOrder: 1 },
    { slug: 'portails', label: 'Portails & portillons', sortOrder: 2 },
    { slug: 'motorisation-portail', label: 'Motorisation portail', sortOrder: 3 },
    { slug: 'terrassements', label: 'Terrassement mini-pelle', sortOrder: 4 },
  ];
  const catIds = {};
  for (const c of cats) {
    const [found] = await db.select().from(categories).where(eq(categories.slug, c.slug));
    if (found) { catIds[c.slug] = found.id; continue; }
    const [r] = await db.insert(categories).values(c);
    catIds[c.slug] = r.insertId;
  }
  console.log('Catégories OK.');

  // 3. Services (provisional — à valider par l'entreprise)
  const srvcs = [
    {
      slug: 'clotures-palissades',
      title: 'Clôtures & palissades',
      summary: 'Pose de clôtures rigides et palissades pour délimiter et sécuriser votre propriété.',
      description: 'Fabrication et pose de clôtures rigides, palissades et solutions d’occultation adaptées à vos besoins. Matériaux, hauteurs et finitions définis ensemble lors d’une visite sur site.',
      imageUrl: '/uploads/509217954_1158295859645962_722086975202862603_n.jpg',
      sortOrder: 0,
    },
    {
      slug: 'portails-portillons',
      title: 'Portails & portillons',
      summary: 'Portails et portillons pratiques et esthétiques pour compléter votre clôture.',
      description: 'Portails et portillons sur mesure, manuels ou équipés d’options à valider ensemble. Dimensions, sens d’ouverture et finitions précisés avec vous.',
      imageUrl: '/uploads/510103629_1162158062593075_1470665586469142132_n.jpg',
      sortOrder: 1,
    },
    {
      slug: 'petits-terrassements',
      title: 'Petits terrassements',
      summary: 'Petits travaux de terrassement pour préparer et aménager vos extérieurs.',
      description: 'Préparation de terrain, bordures, soubassements et petits terrassements associés à la pose de clôtures et d’aménagements extérieurs.',
      imageUrl: '/uploads/515879492_1171006688374879_4729343418322258480_n.jpg',
      sortOrder: 2,
    },
    // Service virtuel : espace URL combiné des pages villes (inactif — hors nav)
    {
      slug: 'clotures-portails',
      title: 'Clôtures & portails',
      summary: 'Pose de clôtures, palissades, portails et portillons.',
      description: 'Ensemble des prestations d’aménagement extérieur : clôtures, palissades, portails et portillons.',
      sortOrder: 99,
      active: false,
    },
  ];
  for (const s of srvcs) {
    const [found] = await db.select().from(services).where(eq(services.slug, s.slug));
    if (!found) await db.insert(services).values({ active: true, ...s, confirmed: true, provisional: true });
  }
  console.log('Services OK.');

  // 4. Réalisations — migration des projets existants (catégories recalées)
  const projets = [
    { title: 'Clôture rigide — chantier résidentiel', cat: 'clotures', img: '526667199_1193094866166061_2591278162826548176_n.jpg', summary: 'Pose d’un ensemble de panneaux rigides pour clôturer un jardin.', tags: ['rigide'] },
    { title: 'Palissade d’occultation', cat: 'clotures-alu-palissades', img: '526747947_1193094626166085_5444967661889720550_n.jpg', summary: 'Palissade en lames pour préserver l’intimité d’une terrasse.', tags: ['occultant', 'palissade'] },
    { title: 'Portillon d’accès', cat: 'portails', img: '548881804_1230845459057668_4375543893482562231_n.jpg', summary: 'Portillon intégré à une clôture pour un accès piéton.', tags: ['portillon'] },
    { title: 'Délimitation de terrain', cat: 'terrassements', img: '593997222_1299146238894256_7111244287217579699_n.jpg', summary: 'Aménagement de la limite extérieure d’une propriété.' },
    { title: 'Clôture rigide — ligne de propriété', cat: 'clotures', img: '595923527_1300166818792198_3149958148292069886_n.jpg', summary: 'Ligne de clôture rigide installée en périphérie d’un terrain.', tags: ['rigide'] },
    { title: 'Occultation sur mesure', cat: 'clotures-alu-palissades', img: '605111144_1313335420808671_4322054820875846881_n.jpg', summary: 'Panneau d’occultation adapté à une clôture existante.', tags: ['occultant', 'palissade'] },
    { title: 'Portillon et clôture', cat: 'clotures', img: '623332063_1342261117916101_1956875220114118373_n.jpg', summary: 'Portillon associé à un ensemble de clôture.', tags: ['portillon'] },
    { title: 'Bordure et délimitation', cat: 'terrassements', img: '632342391_1354493173359562_2227672343321464994_n.jpg', summary: 'Pose de bordures pour structurer l’espace extérieur.' },
    { title: 'Clôture rigide avec soubassement', cat: 'clotures', img: '637782513_1360817009393845_2058624423555773206_n.jpg', summary: 'Clôture rigide complétée d’un soubassement.', tags: ['rigide', 'sous-bassement'] },
    { title: 'Palissade décorative', cat: 'clotures-alu-palissades', img: '638047643_1359968719478674_538155947428496695_n.jpg', summary: 'Palissade alliant occultation et esthétique.', tags: ['palissade'] },
  ];
  const [count] = await db.select({ n: sql`count(*)` }).from(projects);
  if (Number(count.n) === 0) {
    let order = 0;
    for (const p of projets) {
      await db.insert(projects).values({
        slug: slugify(p.title),
        title: p.title,
        categoryId: catIds[p.cat],
        summary: p.summary,
        description: 'Description provisoire — à compléter et valider avec l’entreprise.',
        imageUrl: `/uploads/${p.img}`,
        tags: ['À valider', ...(p.tags || [])],
        published: true,
        sortOrder: order++,
      });
    }
    console.log(`${projets.length} réalisations insérées.`);
  } else {
    console.log('Réalisations déjà présentes, ignorées.');
  }

  // Réalisations terrassement — visuels du slideshow hero de la page
  // (illustrations ; le client remplacera par ses photos de chantier).
  // Insertion par slug : fonctionne même si la table n'est pas vide.
  const projetsTerra = [
    { slug: 'preparation-de-terrain', title: 'Préparation de terrain', summary: 'Débroussaillage et mise à nu du terrain avant aménagement — souches, pierres et accès dégagés à la mini-pelle.', img: 'terra-preparation-desktop.jpg', gallery: ['terra-preparation-desktop.jpg', 'terra-preparation-mobile.webp'] },
    { slug: 'nivellement-de-terrain', title: 'Nivellement de terrain', summary: 'Réglage du sol à la lame : creux comblés, reliefs arasés, terrain plat et stable prêt pour la suite du chantier.', img: 'terra-nivellement-desktop.jpg', gallery: ['terra-nivellement-desktop.jpg', 'terra-nivellement-mobile.webp'] },
    { slug: 'creusement-de-tranchees', title: 'Creusement de tranchées', summary: 'Tranchées régulières pour réseaux, drainages ou passages de gaines — déblai ordonné pour un remblaiement facile.', img: 'terra-tranchees-desktop.jpg', gallery: ['terra-tranchees-desktop.jpg', 'terra-tranchees-mobile.webp'] },
    { slug: 'curage-de-fosse', title: 'Curage de fosse', summary: 'Fossé envahi par la vase et la végétation remis en état — écoulement restauré sans abîmer les berges.', img: 'terra-curage-desktop.jpg', gallery: ['terra-curage-desktop.jpg', 'terra-curage-mobile.jpg'] },
    { slug: 'arrachage-de-haie', title: 'Arrachage de haie', summary: 'Haie et souches extraites racines comprises — terrain libéré proprement pour un nouvel aménagement.', img: 'terra-arrachage-desktop.jpg', gallery: ['terra-arrachage-desktop.jpg', 'terra-arrachage-mobile.jpg'] },
  ];
  let terraAdded = 0;
  for (const [i, p] of projetsTerra.entries()) {
    const [found] = await db.select().from(projects).where(eq(projects.slug, p.slug));
    if (found) continue;
    const [r] = await db.insert(projects).values({
      slug: p.slug,
      title: p.title,
      categoryId: catIds['terrassements'],
      summary: p.summary,
      description: 'Visuel d’illustration — photos du chantier à ajouter.',
      imageUrl: `/uploads/${p.img}`,
      tags: ['À valider', 'mini-pelle'],
      published: true,
      sortOrder: 20 + i,
    });
    for (const [j, g] of p.gallery.entries()) {
      await db.insert(projectImages).values({
        projectId: r.insertId, imageUrl: `/uploads/${g}`, alt: p.title, sortOrder: j,
      });
    }
    terraAdded++;
  }
  if (terraAdded) console.log(`${terraAdded} réalisations terrassement insérées.`);

  // 5. Settings — coordonnées en placeholder en attente du client
  const defaults = {
    site_name: 'Pépito Services',
    baseline: 'Clôtures, portails et petits terrassements sur mesure',
    description: 'Pépito Services vous accompagne dans la pose et la fabrication de clôtures, portails, palissades et petits travaux de terrassement. Demandez un chiffrage personnalisé.',
    about_text: 'Pépito Services accompagne les particuliers dans la pose et la fabrication de clôtures rigides, palissades, portails et aménagements extérieurs. Chaque projet est mené avec rigueur et un souci du détail, en privilégiant des solutions durables et esthétiques adaptées à votre terrain.',
    phone: null,
    email: null,
    address: null,
    service_area: null,
    hours: null,
    facebook_url: 'https://www.facebook.com/profile.php?id=100063966765186',
    instagram_url: null,
  };
  for (const [key, value] of Object.entries(defaults)) {
    const [found] = await db.select().from(settings).where(eq(settings.key, key));
    if (!found) await db.insert(settings).values({ key, value });
  }
  console.log('Settings OK.');

  // ── Blocs de contenu éditables (page d'accueil, thème Signature) ──
  // Blocs « text » référencés par lookup côté frontend (fallback sur les
  // valeurs du code si la clé est absente). Idempotent par block_key.
  const homeBlocks = [
    ['home.about.title', 'Titre de la présentation', 'Pépito Services, artisan installateur à Thiers'],
    ['home.about.p1', 'Présentation — paragraphe 1', "Pépito Services est l'entreprise individuelle de Sylvain Palladuc, artisan installateur basé à Thiers, au cœur du Livradois-Forez. Nous préparons et posons clôtures rigides et souples, palissades occultantes, portails et portillons, motorisations et petits terrassements à la mini-pelle — un seul interlocuteur, de l'étude du terrain à la réception du chantier."],
    ['home.about.p2', 'Présentation — paragraphe 2', 'Installés dans nos ateliers thiernois, nous intervenons dans tout le Puy-de-Dôme dans un rayon d\u2019environ 50 km. Chaque ouvrage est pensé pour durer\u00a0: matériaux résistants, sous-bassement béton contre l\u2019humidité et finitions propres. Devis gratuit et personnalisé.'],
    ['home.about.badge1', 'Présentation — badge 1', 'Thiers · Livradois-Forez'],
    ['home.about.badge2', 'Présentation — badge 2', "Rayon d'intervention ~50 km"],
    ['home.about.badge3', 'Présentation — badge 3', 'Devis gratuit'],
    ['home.process.title', 'Processus — titre', 'Notre processus de pose en 5 étapes'],
    ['home.process.sub', 'Processus — sous-titre', 'De la préparation du terrain à la réception du chantier — notre méthode de pose, étape par étape.'],
    ['home.process.step1.title', 'Étape 1 — titre', 'Étude & traçage'],
    ['home.process.step1.text', 'Étape 1 — texte', 'Analyse du terrain, alignement, repères.'],
    ['home.process.step2.title', 'Étape 2 — titre', 'Terrassement'],
    ['home.process.step2.text', 'Étape 2 — texte', 'Petites excavations pour les poteaux à la mini-pelle.'],
    ['home.process.step3.title', 'Étape 3 — titre', 'Scellement & sous-bassement'],
    ['home.process.step3.text', 'Étape 3 — texte', 'Mise en place des poteaux et glissement des plaques de sous-bassement béton.'],
    ['home.process.step4.title', 'Étape 4 — titre', 'Pose des panneaux'],
    ['home.process.step4.text', 'Étape 4 — texte', 'Installation et fixation des grilles en acier rigide.'],
    ['home.process.step5.title', 'Étape 5 — titre', 'Réception'],
    ['home.process.step5.text', 'Étape 5 — texte', 'Ajustements finaux — chantier livré clé en main.'],
    ['home.benefits.title', 'Pourquoi choisir — titre', 'Pourquoi choisir nos clôtures et portails ?'],
    ['home.benefits.lead', 'Pourquoi choisir — sous-titre', 'Clôtures rigides, portails et portillons sur mesure, murets et aménagements extérieurs : votre artisan local pour sécuriser et embellir votre propriété.'],
    ['home.benefits.1.title', 'Argument 1 — titre', 'Robustesse maximale'],
    ['home.benefits.1.text', 'Argument 1 — texte', 'Sécurité, rigidité — les plaques béton stabilisent la clôture et retiennent la terre.'],
    ['home.benefits.2.title', 'Argument 2 — titre', 'Finition parfaite et propre'],
    ['home.benefits.2.text', 'Argument 2 — texte', "Pas d'entretien de coupe en lisière de grillage — propreté et délimitation claire."],
    ['home.benefits.3.title', 'Argument 3 — titre', 'Longévité exceptionnelle'],
    ['home.benefits.3.text', 'Argument 3 — texte', 'Anti-humidité : pas de contact du métal avec le sol humide, résistant aux intempéries.'],
    ['home.installs.title', 'Réalisations — titre', 'Nos dernières installations'],
    ['home.zone.title', 'Zone intervention — titre', 'Artisan clôturier à Thiers — interventions dans un rayon de 50 km'],
    ['home.zone.p1', 'Zone intervention — paragraphe 1', 'Basée à Thiers dans le Puy-de-Dôme (63), <strong>Pépito Services</strong> se déplace dans un rayon de 50 km pour la pose de clôtures rigides, portails et portillons sur mesure, palissades, murets avec sous-bassement béton et petits travaux de terrassement.'],
    ['home.zone.p2', 'Zone intervention — paragraphe 2', 'Nous intervenons à Courpière, Billom, Lezoux, Pont-du-Château, Ambert, Cunlhat, Clermont-Ferrand, Riom, Vichy et Montbrison, ainsi que dans toutes les communes du Livradois-Forez et de la plaine de la Dore. Le chiffrage est gratuit et sans engagement — nous nous déplaçons chez vous pour étudier votre terrain.'],
  ];
  for (const [blockKey, label, value] of homeBlocks) {
    const [found] = await db.select().from(contentBlocks).where(eq(contentBlocks.blockKey, blockKey));
    if (!found) {
      await db.insert(contentBlocks).values({
        pageKey: 'home', zone: '_', blockKey, label, type: 'text', value,
      });
    }
  }
  console.log('Blocs de contenu OK.');

  // ── Page terrassement : section « activités » (cartes numérotées) ──
  // Même mécanique que les blocs home — clés lues par SigServicePage
  // (<slug>.acts.title|sub, <slug>.act<n>.title|text).
  const terraBlocks = [
    ['terrassement-mini-pelle.acts.title', 'Activités — titre de section', 'Cinq activités, une mini-pelle.'],
    ['terrassement-mini-pelle.acts.sub', 'Activités — sous-titre', 'De la préparation du sol à l’arrachage des haies — la mini-pelle intervient seule ou en première étape de vos aménagements extérieurs.'],
    ['terrassement-mini-pelle.act1.title', 'Activité 1 — titre', 'Préparation de terrain'],
    ['terrassement-mini-pelle.act1.text', 'Activité 1 — texte', 'Débroussaillage, extraction des pierres et des souches, ouverture des accès : la mini-pelle met votre terrain à nu avant tout aménagement. Une première étape qui laisse un sol propre et prêt à travailler — idéale avant la pose d’une clôture.'],
    ['terrassement-mini-pelle.act2.title', 'Activité 2 — titre', 'Nivellement'],
    ['terrassement-mini-pelle.act2.text', 'Activité 2 — texte', 'Repérage des hauteurs puis réglage du sol à la lame et au godet : nous comblons les creux, rabotons les reliefs et préparons un sol plat et stable. La base indispensable d’une clôture bien alignée ou d’un aménagement durable.'],
    ['terrassement-mini-pelle.act3.title', 'Activité 3 — titre', 'Tranchées'],
    ['terrassement-mini-pelle.act3.text', 'Activité 3 — texte', 'Creusement de tranchées régulières pour vos réseaux, drainages, fondations de muret ou passages de gaines. Profondeur et largeur adaptées à chaque ouvrage, avec un déblai ordonné qui facilite le remblaiement.'],
    ['terrassement-mini-pelle.act4.title', 'Activité 4 — titre', 'Curage de fosses'],
    ['terrassement-mini-pelle.act4.text', 'Activité 4 — texte', 'Remise en état des fossés et points d’eau envahis par la vase et la végétation : la mini-pelle retire les dépôts, restaure l’écoulement et redonne au fossé son rôle de drainage, sans abîmer les berges.'],
    ['terrassement-mini-pelle.act5.title', 'Activité 5 — titre', 'Arrachage de haies'],
    ['terrassement-mini-pelle.act5.text', 'Activité 5 — texte', 'Extraction complète des haies, arbustes et souches gênantes — racines comprises. Le terrain est libéré proprement, prêt pour une nouvelle plantation, une clôture ou tout autre aménagement.'],
    ['terrassement-mini-pelle.map.title', 'Carte chantiers — titre', 'Où nous sommes intervenus'],
    ['terrassement-mini-pelle.map.sub', 'Carte chantiers — sous-titre', 'Chaque point correspond à un chantier réalisé — cliquez pour voir la réalisation.'],
  ];
  for (const [blockKey, label, value] of terraBlocks) {
    const [found] = await db.select().from(contentBlocks).where(eq(contentBlocks.blockKey, blockKey));
    if (!found) {
      await db.insert(contentBlocks).values({
        pageKey: 'terrassement', zone: '_', blockKey, label, type: 'text', value,
      });
    }
  }
  console.log('Blocs terrassement OK.');

  console.log('Seed terminé.');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
