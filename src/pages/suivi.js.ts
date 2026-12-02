import type { APIRoute } from 'astro';

export const prerender = false;

// Charge le script de mesure d'audience d'Umami (stats.princejeanluc.work) sur les pages publiques.
// L'identifiant du site vient de l'environnement (credential Jenkins), d'où ce petit script servi par le serveur
// plutôt qu'une balise écrite dans les pages, dont certaines sont générées à la construction de l'image.
export const GET: APIRoute = () => {
  const id = process.env.UMAMI_WEBSITE_ID?.trim();
  const url = process.env.UMAMI_PUBLIC_URL?.trim() ?? 'https://stats.princejeanluc.work';
  const js = id && /^[0-9a-f-]{36}$/i.test(id)
    ? `(function(){var s=document.createElement('script');s.defer=true;s.src=${JSON.stringify(`${url}/script.js`)};s.setAttribute('data-website-id',${JSON.stringify(id)});s.setAttribute('data-domains','princejeanluc.work');document.head.appendChild(s);})();\n`
    : '/* mesure d’audience non configurée */\n';
  return new Response(js, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
