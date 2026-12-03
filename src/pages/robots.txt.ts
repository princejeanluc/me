import type { APIRoute } from 'astro';

// Tout le site public est indexable, sauf l'espace privé et les liens de CV par offre.
export const GET: APIRoute = ({ site }) => new Response(
  `User-agent: *\nDisallow: /admin\nDisallow: /cv/\nDisallow: /reaction\n\nSitemap: ${new URL('/sitemap.xml', site)}\n`,
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
