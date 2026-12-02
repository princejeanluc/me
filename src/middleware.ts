import { defineMiddleware } from 'astro:middleware';
import { sessionValide } from './lib/auth';

export const COOKIE_SESSION = 'sid';
const PUBLIQUES = new Set(['/admin/connexion', '/admin/connexion/']);

// Garde de l'espace privé : toute page sous /admin exige une session, sauf la connexion.
// Les formulaires (POST) doivent venir du site lui-même (protection CSRF, en plus du cookie SameSite=Strict).
export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;
  if (!(pathname === '/admin' || pathname.startsWith('/admin/'))) return next();

  if (ctx.request.method !== 'GET' && ctx.request.method !== 'HEAD') {
    const origine = ctx.request.headers.get('origin');
    const hote = ctx.request.headers.get('x-forwarded-host') ?? ctx.request.headers.get('host');
    if (!origine || !hote || new URL(origine).host !== hote) return new Response('Origine refusée', { status: 403 });
  }

  const connecte = sessionValide(ctx.cookies.get(COOKIE_SESSION)?.value);
  ctx.locals.admin = connecte;
  if (!connecte && !PUBLIQUES.has(pathname)) return ctx.redirect('/admin/connexion', 303);

  const reponse = await next();
  reponse.headers.set('Cache-Control', 'no-store');
  reponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
  reponse.headers.set('X-Frame-Options', 'DENY');
  reponse.headers.set('Referrer-Policy', 'same-origin');
  reponse.headers.set('X-Content-Type-Options', 'nosniff');
  return reponse;
});
