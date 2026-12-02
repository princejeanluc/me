import type { APIRoute } from 'astro';
import { estRobot, etatCv, lireCvOffre, noterTelechargement, servirPdf } from '../../../lib/cv';
import { slugifier } from '../../../lib/edition';

// PDF d'un CV par offre : ?vue=1 pour l'aperçu dans la page, sinon téléchargement (compté).
export const prerender = false;

export const GET: APIRoute = async ({ params, url, request }) => {
  const cv = lireCvOffre(params.code ?? '');
  if (!cv || etatCv(cv) !== 'actif') return new Response('Ce lien n’est plus actif.', { status: 410 });
  const enLigne = url.searchParams.has('vue');
  if (!enLigne && !estRobot(request.headers.get('user-agent'))) noterTelechargement(cv.code);
  return servirPdf(cv.cle_pdf, `CV-Prince-Jean-Luc-De-Nteppe-${slugifier(cv.entreprise) || 'offre'}.pdf`, enLigne);
};
