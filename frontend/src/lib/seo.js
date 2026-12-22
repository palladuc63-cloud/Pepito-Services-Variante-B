// Données structurées schema.org partagées entre les pages.
// Toutes les briques puisent dans `settings` (BO → Paramètres) et dans
// `city_pages` (BO → Pages villes) — rien de codé en dur par page.

/**
 * Entité locale canonique — `@id #business`, référencée par les autres
 * nœuds (Service, CreativeWork, Article). `areaServed` est construit
 * depuis la liste des communes publiées (city_pages), pas codée en dur.
 * TODO-CLIENT: confirmer la liste définitive des communes et le rayon
 * d'intervention (l'à-propos annonce 50 km, certaines pages villes sont
 * à plus de 100 km — Saint-Étienne, Montbrison).
 */
export function businessJsonLd(settings, cityPages = []) {
  const siteUrl = settings.siteUrl.replace(/\/$/, '');
  const areaServed = cityPages.map((c) => ({ '@type': 'City', name: c.city }));
  return {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${siteUrl}/#business`,
    name: settings.name,
    url: siteUrl,
    image: `${siteUrl}/pepito-logo.svg`,
    ...(settings.contact.phone && { telephone: settings.contact.phone }),
    ...(settings.contact.email && { email: settings.contact.email }),
    ...(settings.contact.address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.contact.address,
        addressCountry: 'FR',
      },
    }),
    geo: { '@type': 'GeoCoordinates', latitude: 45.8567, longitude: 3.5489 },
    ...(areaServed.length && { areaServed }),
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '08:00',
      closes: '17:00',
    },
    ...(settings.sameAs?.length && { sameAs: settings.sameAs }),
  };
}

/**
 * Garantit la présence de l'entité #business dans le graphe JSON-LD de
 * la page : les pages qui l'embarquent déjà (accueil, villes) ne sont
 * pas dupliquées.
 */
export function withBusiness(jsonLd, settings, cityPages = []) {
  const arr = jsonLd ?? [];
  // Dédup : nœud « entité » = @id …#business + d'autres propriétés ; une
  // référence nue ({'@id': '…#business'}) ne compte pas.
  const hasBiz = (o) => {
    if (!o || typeof o !== 'object') return false;
    if (
      typeof o['@id'] === 'string' &&
      o['@id'].endsWith('#business') &&
      Object.keys(o).length > 1
    ) {
      return true;
    }
    return Object.values(o).some(hasBiz);
  };
  if (hasBiz(arr)) return arr;
  return [businessJsonLd(settings, cityPages), ...arr];
}

/**
 * Fil d'Ariane — `items` = [{ name, path }] (path relatif au site,
 * ex. '/realisations/'). Le dernier item = page courante.
 */
export function breadcrumbJsonLd(items, settings) {
  const siteUrl = settings.siteUrl.replace(/\/$/, '');
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

/** FAQ visible + JSON-LD FAQPage — `faq` = [{ q, a }]. */
export function faqJsonLd(faq) {
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

// ── Gabarits title / description paramétrables ───────────────────────
// La localité vient de l'adresse des paramètres BO (« … 63300 Thiers »
// → « à Thiers (63) ») : un seul endroit à éditer si l'entreprise bouge.
function localityFrom(settings) {
  const m = settings.contact.address?.match(/(\d{5})\s+([A-Za-zÀ-ÿ'’ -]+)\s*$/);
  return m ? { city: m[2].trim(), dept: m[1].slice(0, 2) } : null;
}

/** « {Prestation} à {Ville} ({Dept}) — Devis gratuit » (suffixe nom du
 * site ajouté par SeoHead). */
export function serviceTitle(cat, settings) {
  const loc = localityFrom(settings);
  return `${cat.title}${loc ? ` à ${loc.city} (${loc.dept})` : ''} — Devis gratuit`;
}

/** Meta description gabarit : pitch de la catégorie + promesse locale. */
export function serviceDesc(cat, settings) {
  const loc = localityFrom(settings);
  const where = loc ? ` à ${loc.city} (${loc.dept}) et alentours` : '';
  return `${cat.subtitle} Devis gratuit et visite technique sur place${where}.`;
}

/** Prestation (pages /clotures-rigides/ etc.) — cat = ServiceCategory. */
export function serviceJsonLd(cat, settings) {
  const siteUrl = settings.siteUrl.replace(/\/$/, '');
  return {
    '@type': 'Service',
    name: cat.title,
    description: cat.subtitle,
    serviceType: cat.label,
    provider: { '@id': `${siteUrl}/#business` },
    url: `${siteUrl}/${cat.slug}/`,
  };
}

/** Article de blog — dates ISO, image absolue, auteur = l'entreprise. */
export function articleJsonLd(article, settings, pageUrl, imageUrl) {
  const siteUrl = settings.siteUrl.replace(/\/$/, '');
  return {
    '@type': 'Article',
    headline: article.title,
    ...(article.summary && { description: article.summary }),
    ...(imageUrl && { image: [imageUrl] }),
    datePublished: article.publishedAt ?? article.createdAt,
    ...(article.updatedAt && { dateModified: article.updatedAt }),
    author: { '@id': `${siteUrl}/#business` },
    publisher: { '@id': `${siteUrl}/#business` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
  };
}
