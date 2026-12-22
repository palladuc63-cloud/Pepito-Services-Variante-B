import { getArticles, getCityPages, getProjects } from '../lib/api.js';

// Sitemap dynamique — les routes SSR ne sont pas couvertes par @astrojs/sitemap.
const STATIC_PATHS = [
  '/',
  '/a-propos/',
  '/realisations/',
  '/services/',
  '/clotures-rigides/',
  '/clotures-souples/',
  '/clotures-alu-palissades/',
  '/portails-portillons/',
  '/motorisation-portail/',
  '/terrassement-mini-pelle/',
  '/zones/',
  '/actualites/',
  '/contact/',
  '/mentions-legales/',
  '/politique-confidentialite/',
];

const escXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

// Un <loc> doit être une URL valide sur une seule ligne : on nettoie tout
// caractère de contrôle / espace résiduel venant des slugs en base.
const clean = (s) => String(s ?? '').replace(/[\s\u0000-\u001f\u007f]+/g, '').trim();

export async function GET() {
  const origin = (import.meta.env.SITE || 'https://www.pepito-services.fr').replace(/\/$/, '');
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const url = (p) => `${origin}${base}${p}`;

  const urls = new Set(STATIC_PATHS.map(url));

  try {
    const [articles, cityPages, projects] = await Promise.all([getArticles(), getCityPages(), getProjects()]);
    for (const a of articles) urls.add(url(`/actualites/${clean(a.slug)}/`));
    for (const p of projects) urls.add(url(`/realisations/${clean(p.slug)}/`));
    for (const c of cityPages) urls.add(url(`/${clean(c.serviceSlug)}/${clean(c.slug)}/`));
  } catch (err) {
    console.error('sitemap:', err.message);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls].map((u) => `  <url><loc>${escXml(u)}</loc></url>`).join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
