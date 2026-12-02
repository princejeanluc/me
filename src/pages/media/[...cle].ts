import type { APIRoute } from 'astro';
import { cleValide, lire } from '../../lib/stockage';

// Sert les fichiers du compartiment public (images, PDF des pages).
// Les clés contiennent une empreinte du contenu : on peut les mettre en cache longtemps.
export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const cle = params.cle ?? '';
  if (!cleValide(cle)) return new Response(null, { status: 404 });
  const entetes: Record<string, string> = {};
  for (const h of ['if-none-match', 'if-modified-since', 'range']) {
    const v = request.headers.get(h);
    if (v) entetes[h] = v;
  }
  try {
    const r = await lire('public', cle, entetes);
    if (!r) return new Response(null, { status: 404 });
    const sortie = new Headers({ 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    for (const h of ['content-type', 'content-length', 'etag', 'last-modified', 'content-range', 'accept-ranges']) {
      const v = r.headers.get(h);
      if (v) sortie.set(h, v);
    }
    return new Response(r.body, { status: r.status, headers: sortie });
  } catch (e) {
    console.error('[media]', e);
    return new Response(null, { status: 502 });
  }
};
