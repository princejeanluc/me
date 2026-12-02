import type { APIRoute } from 'astro';
import { fermerSession } from '../../lib/auth';
import { COOKIE_SESSION } from '../../middleware';

export const prerender = false;

export const POST: APIRoute = ({ cookies, redirect }) => {
  fermerSession(cookies.get(COOKIE_SESSION)?.value);
  cookies.delete(COOKIE_SESSION, { path: '/admin' });
  return redirect('/admin/connexion', 303);
};
