import type { APIRoute } from 'astro';
import { rendreMarkdown } from '../../lib/markdown';
import { trouverRenvoi } from '../../lib/contenu';

// Aperçu d'un bloc Markdown dans l'éditeur (session vérifiée par le middleware).
export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const { texte } = (await request.json().catch(() => ({}))) as { texte?: unknown };
  if (typeof texte !== 'string' || texte.length > 200_000) return new Response('Texte invalide', { status: 400 });
  return new Response(rendreMarkdown(texte, { trouverRenvoi }).html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
