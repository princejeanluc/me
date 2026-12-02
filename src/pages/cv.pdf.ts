import type { APIRoute } from 'astro';
import { cvGeneral, servirPdf } from '../lib/cv';

// CV général, téléchargé depuis la page À propos.
export const prerender = false;

export const GET: APIRoute = async () => {
  const cv = cvGeneral();
  if (!cv) return new Response(null, { status: 404 });
  return servirPdf(cv.cle, 'CV-Prince-Jean-Luc-De-Nteppe.pdf', false, 'public, max-age=300');
};
