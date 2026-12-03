import type { APIRoute } from 'astro';
import { getDb } from '../lib/db';
import { DOMAINES } from '../data/domaines';

export const prerender = false; // suit les publications faites dans l'espace privé

const FIXES = ['/', '/projets/', '/modeles/', '/contenus/', '/demarche/', '/a-propos/', '/contact/', '/recherche/'];

// Plan du site pour les moteurs de recherche : pages fixes, domaines, projets et articles publiés.
export const GET: APIRoute = ({ site }) => {
  const pages = getDb().prepare("SELECT type, slug, donnees, modifie FROM pages WHERE statut = 'publie' AND type IN ('projet', 'article')").all() as { type: string; slug: string; donnees: string; modifie: string }[];
  const urls: { loc: string; lastmod?: string }[] = [
    ...FIXES.map((c) => ({ loc: c })),
    ...DOMAINES.map((d) => ({ loc: `/domaines/${d.slug}/` })),
    ...pages
      // Les vidéos YouTube ou TikTok renvoient vers la plateforme : pas de page sur le site.
      .filter((p) => p.type === 'projet' || ((JSON.parse(p.donnees) as { type?: string }).type ?? 'Article') === 'Article')
      .map((p) => ({ loc: `/${p.type === 'projet' ? 'projets' : 'contenus'}/${p.slug}/`, lastmod: p.modifie.slice(0, 10) })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${new URL(u.loc, site)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
