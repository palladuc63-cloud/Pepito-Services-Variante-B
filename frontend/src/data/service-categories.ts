// Sous-catégories « Services » : une page dédiée par entrée (/<slug>/) +
// les données du dropdown nav (label, gloss, icône, vignette iso, groupe).
// catSlug = slug de catégorie API pour filtrer les réalisations ;
// tag affine à l'intérieur d'une catégorie (ex. 'souple' dans 'clotures').
import isoCloture from '../assets/iso/cloture-rigide.webp';
import isoGrillage from '../assets/iso/grillage.webp';
import isoPalissade from '../assets/iso/palissade.webp';
import isoPortail from '../assets/iso/portail.webp';
import isoMotorisation from '../assets/iso/motorisation.webp';
import isoMinipelle from '../assets/iso/minipelle.webp';
import terraPrepa from '../assets/terrassement/preparation-terrain.webp';
import terraNivellement from '../assets/terrassement/nivellement.webp';
import terraTranchees from '../assets/terrassement/tranchees.webp';
import terraCurage from '../assets/terrassement/curage-fosses.jpg';
import terraArrachage from '../assets/terrassement/arrachage-haies.jpg';
import terraPrepaDesktop from '../assets/terrassement/preparation-terrain-desktop.jpg';
import terraNivellementDesktop from '../assets/terrassement/nivellement-desktop.jpg';
import terraTrancheesDesktop from '../assets/terrassement/tranchees-desktop.jpg';
import terraCurageDesktop from '../assets/terrassement/curage-fosses-desktop.jpg';
import terraArrachageDesktop from '../assets/terrassement/arrachage-haies-desktop.jpg';
import actPreparation from '../assets/iso/act-preparation.webp';
import actNivellement from '../assets/iso/act-nivellement.webp';
import actTranchees from '../assets/iso/act-tranchees.webp';
import actCurage from '../assets/iso/act-curage.webp';
import actArrachage from '../assets/iso/act-arrachage.webp';
import type { Project } from './types';

export interface ServiceCategory {
  slug: string;
  label: string;
  title: string;
  subtitle: string;
  icon: string;
  image: string;
  group: 'Clôtures' | 'Portails & extérieur' | 'Terrassement';
  desc: string;
  catSlug: string;
  tag?: string;
  /** Paragraphes d'introduction affichés sur la page catégorie,
      entre le hero et les réalisations. */
  intro: string[];
  /** Prestations affichées en pastilles sous l'intro (optionnel). */
  prestations?: string[];
  /** Images locales prioritaires pour le carrousel hero (avant celles
      des réalisations, optionnel). `desktop` = variante ≥900 px. */
  heroImages?: HeroImage[];
  /** Section « activités » entre l'intro et les réalisations : titre,
      sous-titre et cartes numérotées (icône iso en filigrane). */
  actsTitle?: string;
  actsSub?: string;
  activities?: ServiceActivity[];
}

export interface ServiceActivity {
  title: string;
  text: string;
  icon: string;
}

export interface HeroImage {
  src: string;
  desktop?: string;
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    slug: 'clotures-souples',
    label: 'Clôtures souples',
    title: 'Clôtures souples',
    subtitle:
      'Grillage simple torsion tendu sur poteaux — la solution économique et rapide pour délimiter un terrain.',
    icon: 'grillage',
    image: isoGrillage.src,
    group: 'Clôtures',
    desc: 'Grillage simple torsion, économique et rapide',
    catSlug: 'clotures',
    tag: 'souple',
    intro: [
      'La clôture souple — ou grillage simple torsion — reste la solution la plus économique pour délimiter un terrain. Posée sur des poteaux métalliques scellés ou vissés, le grillage se tend à la main ou au tendeur et s’adapte aux terrains en pente ou irréguliers, là où un panneau rigide demanderait des adaptations coûteuses.',
      'C’est le choix idéal pour sécuriser un jardin, retenir un animal ou délimiter un grand terrain sans grever le budget. Nous posons vos clôtures souples à Thiers et dans tout le Puy-de-Dôme : mesure précise des linéaires, poteaux espacés régulièrement, tension uniforme du fil et finitions soignées aux angles et portillons. Il est aussi possible d’ajouter un brise-vue ou un occultant pour préserver votre intimité.',
    ],
  },
  {
    slug: 'clotures-rigides',
    label: 'Clôtures rigides',
    title: 'Clôtures rigides',
    subtitle:
      'Panneaux soudés robustes et durables — pose propre, alignement parfait, sans entretien.',
    icon: 'fence',
    image: isoCloture.src,
    group: 'Clôtures',
    desc: 'Panneaux soudés, durables, sans entretien',
    catSlug: 'clotures',
    tag: 'rigide',
    intro: [
      'La clôture rigide en panneaux soudés allie robustesse et esthétique épurée. Chaque panneau en fil d’acier soudé et galvanisé se fixe sur des poteaux adaptés, pour un alignement net et durable — même en terrain légèrement accidenté grâce aux panneaux à redresser.',
      'Disponibles en plusieurs hauteurs, largeurs et coloris (verts, gris, anthracite…), les panneaux rigides résistent aux intempéries, ne rouillent pas et ne demandent aucun entretien. Nous les posons à Thiers et alentour : calage précis des poteaux, alignement au laser et visserie discrète pour un résultat propre et durable.',
    ],
  },
  {
    slug: 'clotures-alu-palissades',
    label: 'Alu & palissades',
    title: 'Clôtures alu & palissades',
    subtitle:
      'Lames aluminium design et occultation sur mesure — modernité, intimité et zéro entretien.',
    icon: 'palissade',
    image: isoPalissade.src,
    group: 'Clôtures',
    desc: 'Lames alu design, occultation sur mesure',
    catSlug: 'clotures-alu-palissades',
    intro: [
      'La palissade en aluminium est la solution contemporaine pour clôturer tout en préservant son intimité. Ses lames horizontales ou verticales créent un effet visuel moderne et graphique, tout en offrant une occultation totale ou partielle selon le modèle choisi.',
      'Léger, inoxydable et sans entretien, l’aluminium ne craint ni la corrosion ni le vieillissement. Nous fabriquons et posons des clôtures alu sur mesure à Thiers et dans le Puy-de-Dôme : choix des lames, couleurs, motifs ajourés, serrures et portes assorties. La palissade se marie aussi très bien avec un muret ou une clôture rigide existante pour un rendu haut de gamme.',
    ],
  },
  {
    slug: 'portails-portillons',
    label: 'Portails',
    title: 'Portails & portillons',
    subtitle:
      'Battants, coulissants, aluminium sur mesure — l’entrée de votre propriété, soignée dans les détails.',
    icon: 'gate',
    image: isoPortail.src,
    group: 'Portails & extérieur',
    desc: 'Battants, coulissants, alu sur mesure',
    catSlug: 'portails',
    intro: [
      'Le portail et le portillon sont la première impression que vos visiteurs ont de votre propriété. Battants ou coulissants, en aluminium ou en acier, ils se fabriquent sur mesure pour s’adapter parfaitement à la largeur de votre accès et au style de votre clôture.',
      'Nous posons des portails et portillons à Thiers et ses environs : prise de cotes sur site, quincaillerie robuste, équilibrage soigné des vantaux et finitions propres. Battants pour les accès classiques, coulissants pour gagner de la place ou s’adapter à une pente — chaque installation est étudiée en fonction du terrain et de vos contraintes.',
    ],
  },
  {
    slug: 'motorisation-portail',
    label: 'Motorisation',
    title: 'Motorisation portail',
    subtitle:
      'Automatismes posés, réglés et expliqués sur site — confort au quotidien, sécurité garantie.',
    icon: 'motor',
    image: isoMotorisation.src,
    group: 'Portails & extérieur',
    desc: 'Automatismes posés et réglés sur site',
    catSlug: 'motorisation-portail',
    intro: [
      'Motoriser un portail, c’est gagner en confort et en sécurité chaque jour. Ouverture et fermeture depuis votre véhicule ou par télécommande, fini les sorties sous la pluie ou dans le froid — votre accès devient un geste simple et fluide.',
      'Nous installons et réglons des motorisations sur portails battants et coulissants à Thiers et dans le Puy-de-Dôme. Chaque automatisation est dimensionnée selon le poids et l’encombrement du portail : vérins, bras articulés ou moteurs coulissants adaptés à votre cas. Réglage de la vitesse, des fins de course et de la sensibilité d’obstacle — tout est testé sur place avant de partir.',
    ],
  },
  {
    slug: 'terrassement-mini-pelle',
    label: 'Mini-pelle',
    title: 'Terrassement mini-pelle',
    subtitle:
      'Préparation de terrain, nivellement, tranchées, curage de fosses, arrachage de haies.',
    icon: 'digger',
    image: isoMinipelle.src,
    group: 'Terrassement',
    desc: 'Préparation de terrain, nivellement, tranchées, curage de fosses, arrachage de haies.',
    catSlug: 'terrassements',
    intro: [],
    actsTitle: 'Cinq activités, une mini-pelle.',
    actsSub:
      'De la préparation du sol à l’arrachage des haies — la mini-pelle intervient seule ou en première étape de vos aménagements extérieurs.',
    activities: [
      {
        title: 'Préparation de terrain',
        text: 'Débroussaillage, extraction des pierres et des souches, ouverture des accès : la mini-pelle met votre terrain à nu avant tout aménagement. Une première étape qui laisse un sol propre et prêt à travailler — idéale avant la pose d’une clôture.',
        icon: actPreparation.src,
      },
      {
        title: 'Nivellement',
        text: 'Repérage des hauteurs puis réglage du sol à la lame et au godet : nous comblons les creux, rabotons les reliefs et préparons un sol plat et stable. La base indispensable d’une clôture bien alignée ou d’un aménagement durable.',
        icon: actNivellement.src,
      },
      {
        title: 'Tranchées',
        text: 'Creusement de tranchées régulières pour vos réseaux, drainages, fondations de muret ou passages de gaines. Profondeur et largeur adaptées à chaque ouvrage, avec un déblai ordonné qui facilite le remblaiement.',
        icon: actTranchees.src,
      },
      {
        title: 'Curage de fosses',
        text: 'Remise en état des fossés et points d’eau envahis par la vase et la végétation : la mini-pelle retire les dépôts, restaure l’écoulement et redonne au fossé son rôle de drainage, sans abîmer les berges.',
        icon: actCurage.src,
      },
      {
        title: 'Arrachage de haies',
        text: 'Extraction complète des haies, arbustes et souches gênantes — racines comprises. Le terrain est libéré proprement, prêt pour une nouvelle plantation, une clôture ou tout autre aménagement.',
        icon: actArrachage.src,
      },
    ],
    heroImages: [
      { src: terraPrepa.src, desktop: terraPrepaDesktop.src },
      { src: terraNivellement.src, desktop: terraNivellementDesktop.src },
      { src: terraTranchees.src, desktop: terraTrancheesDesktop.src },
      { src: terraCurage.src, desktop: terraCurageDesktop.src },
      { src: terraArrachage.src, desktop: terraArrachageDesktop.src },
    ],
  },
];

// ── FAQ des pages services ───────────────────────────────────────────
// Réponses PROVISOIRES — TODO-CLIENT: à valider avant la bascule en
// racine (cf. migration-plan.md). Texte générique basé sur des faits
// déjà publics (devis gratuit + visite technique, secteur Thiers/63).
export const servicesFaq: { q: string; a: string }[] = [
  {
    q: 'Combien coûte une clôture rigide en panneaux soudés ?',
    a: 'Le prix dépend des linéaires, de la hauteur, du terrain (pente, accès) et des finitions choisies (sous-bassement béton, occultant, coloris). Chaque projet est chiffré sur devis après une visite technique gratuite sur place.',
  },
  {
    q: 'Quels sont vos délais pour la pose d’une clôture ?',
    a: 'Ils varient selon l’ampleur du chantier et la planification en cours. Un calendrier précis est communiqué avec votre devis, et la pose est réalisée par nos propres équipes.',
  },
  {
    q: 'Un portail aluminium demande-t-il de l’entretien ?',
    a: 'L’aluminium ne rouille pas : un nettoyage à l’eau savonneuse une à deux fois par an et une vérification occasionnelle de la quincaillerie suffisent.',
  },
  {
    q: 'Quelle différence entre un grillage souple et une clôture rigide ?',
    a: 'Le grillage souple (simple torsion) est la solution économique, tendue entre poteaux — idéale pour les grands terrains ou en pente. La clôture rigide en panneaux soudés offre plus de robustesse, un alignement net durable et aucun entretien, pour un coût supérieur.',
  },
  {
    q: 'Le devis est-il payant ?',
    a: 'Non — le devis est gratuit et sans engagement. Il est précédé d’une visite technique sur site pour les relevés et le conseil sur les matériaux.',
  },
];

// FAQ générique d'une page catégorie — même gabarit pour toutes
// (TODO-CLIENT: à valider). Personnalisable par entrée si besoin.
export function serviceFaq(cat: ServiceCategory): { q: string; a: string }[] {
  return [
    {
      q: `Quel est le prix d'un chantier de type « ${cat.title} » ?`,
      a: 'Le tarif dépend des dimensions, du terrain et des finitions. Chaque projet est chiffré sur devis gratuit, après une visite technique sur place.',
    },
    {
      q: 'Sous quel délai pouvez-vous intervenir ?',
      a: 'Les délais dépendent de la planification en cours et de l’ampleur du chantier ; un calendrier précis est communiqué avec le devis.',
    },
    {
      q: 'Dans quel secteur intervenez-vous ?',
      a: 'Nous sommes basés à Thiers (Puy-de-Dôme) et intervenons dans tout le secteur — les communes couvertes sont listées sur la page Zones d’intervention.',
    },
  ];
}

// Réalisations de la sous-catégorie (catégorie API + tag éventuel).
export function catProjects(cat: ServiceCategory, projects: Project[]): Project[] {
  return projects.filter(
    (p) => p.category?.slug === cat.catSlug && (!cat.tag || p.tags?.includes(cat.tag))
  );
}

// Images du carrousel hero : heroImages local quand défini, sinon les
// réalisations de la sous-catégorie puis les autres réalisations.
export function heroImagesFor(cat: ServiceCategory, projects: Project[], max = 6): HeroImage[] {
  if (cat.heroImages?.length) return cat.heroImages.slice(0, max);
  const inCat = catProjects(cat, projects);
  const rest = projects.filter((p) => !inCat.includes(p));
  const urls = (p: Project) =>
    (p.images?.map((i) => i.imageUrl).filter(Boolean).length
      ? p.images.map((i) => i.imageUrl)
      : [p.imageUrl]
    ).filter(Boolean) as string[];
  return [...inCat, ...rest]
    .flatMap(urls)
    .slice(0, max)
    .map((src) => ({ src }));
}
