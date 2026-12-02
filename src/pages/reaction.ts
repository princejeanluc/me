import type { APIRoute } from 'astro';
import { getDb } from '../lib/db';
import { basculerReaction, compterReactions, type TypeCommente } from '../lib/commentaires';
import { ipClient } from '../lib/auth';

export const prerender = false;

// Bouton de réaction sous un article : ajoute ou retire la voix du visiteur, renvoie les nouveaux totaux.
export const POST: APIRoute = async ({ request, clientAddress }) => {
  const origine = request.headers.get('origin');
  const hote = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origine || !hote || new URL(origine).host !== hote) return new Response(null, { status: 403 });
  let corps: { type?: string; slug?: string; cle?: string };
  try { corps = await request.json(); } catch { return new Response(null, { status: 400 }); }
  const { type, slug, cle } = corps;
  if ((type !== 'article' && type !== 'projet') || typeof slug !== 'string' || typeof cle !== 'string') return new Response(null, { status: 400 });
  if (!getDb().prepare("SELECT 1 FROM pages WHERE type = ? AND slug = ? AND statut = 'publie'").get(type, slug)) return new Response(null, { status: 404 });
  const ip = ipClient(request, clientAddress);
  if (!basculerReaction(type as TypeCommente, slug, cle, ip)) return new Response(null, { status: 400 });
  return Response.json(compterReactions(type as TypeCommente, slug, ip), { headers: { 'Cache-Control': 'no-store' } });
};
