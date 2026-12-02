import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { deposer } from '../../lib/stockage';
import { slugifier } from '../../lib/edition';

// Envoi d'un fichier depuis l'éditeur (session vérifiée par le middleware).
//   - images (JPEG, PNG, WebP, GIF, AVIF) : redimensionnées à 2000 px max et converties en WebP
//   - PDF : déposés tels quels
// Réponse : { url } à insérer dans la page.
export const prerender = false;

const TAILLE_MAX = 20 * 1024 * 1024;
const IMAGES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

const erreur = (message: string, status = 400) => Response.json({ erreur: message }, { status });

export const POST: APIRoute = async ({ request }) => {
  const f = (await request.formData()).get('fichier');
  if (!(f instanceof File) || f.size === 0) return erreur('Aucun fichier reçu.');
  if (f.size > TAILLE_MAX) return erreur('Fichier trop lourd (20 Mo maximum).', 413);

  const brut = Buffer.from(await f.arrayBuffer());
  const base = slugifier(f.name.replace(/\.[^.]+$/, '')) || 'fichier';
  const empreinte = createHash('sha256').update(brut).digest('hex').slice(0, 12);
  const annee = new Date().getFullYear();

  let cle: string, contenu: Buffer, type: string;
  if (IMAGES.has(f.type)) {
    try {
      contenu = await sharp(brut, { animated: f.type === 'image/gif' })
        .rotate()
        .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      return erreur('Image illisible.');
    }
    cle = `images/${annee}/${empreinte}-${base}.webp`;
    type = 'image/webp';
  } else if (f.type === 'application/pdf' && brut.subarray(0, 5).toString() === '%PDF-') {
    contenu = brut;
    cle = `documents/${annee}/${empreinte}-${base}.pdf`;
    type = 'application/pdf';
  } else {
    return erreur('Format non accepté : images (JPEG, PNG, WebP, GIF, AVIF) ou PDF.', 415);
  }

  try {
    await deposer('public', cle, new Uint8Array(contenu), type);
  } catch (e) {
    console.error('[media]', e);
    return erreur('Le stockage n’a pas accepté le fichier. Réessayez dans un instant.', 502);
  }
  return Response.json({ url: `/media/${cle}` });
};
