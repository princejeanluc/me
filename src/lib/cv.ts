import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './db';
import { envoyerEmail } from './contact';
import { deposer, supprimer } from './stockage';
import { slugifier } from './edition';

// CV général (public, bouton de la page À propos) et CV par offre (lien privé, non référencé).
// Tous les PDF vivent dans le compartiment privé de Garage : ils ne sortent que par les routes du site.

export const TAILLE_MAX_PDF = 10 * 1024 * 1024;

type PdfVerifie = { ok: true; contenu: Uint8Array<ArrayBuffer> } | { ok: false; erreur: string };
export async function verifierPdf(f: FormDataEntryValue | null): Promise<PdfVerifie> {
  if (!(f instanceof File) || f.size === 0) return { ok: false, erreur: 'Choisissez un fichier PDF.' };
  if (f.size > TAILLE_MAX_PDF) return { ok: false, erreur: 'PDF trop lourd (10 Mo maximum).' };
  const contenu = new Uint8Array(await f.arrayBuffer());
  return Buffer.from(contenu.subarray(0, 5)).toString() === '%PDF-' ? { ok: true, contenu } : { ok: false, erreur: 'Ce fichier n’est pas un PDF.' };
}

// --- CV général ---
export interface CvGeneral { cle: string; depose: string }

export function cvGeneral(): CvGeneral | null {
  const l = getDb().prepare("SELECT valeur FROM reglages WHERE cle = 'cv_general'").get() as { valeur: string } | undefined;
  return l ? (JSON.parse(l.valeur) as CvGeneral) : null;
}

export async function deposerCvGeneral(contenu: Uint8Array<ArrayBuffer>): Promise<void> {
  const ancien = cvGeneral();
  const cle = `cv/general-${createHash('sha256').update(contenu).digest('hex').slice(0, 12)}.pdf`;
  await deposer('prive', cle, contenu, 'application/pdf');
  const valeur: CvGeneral = { cle, depose: new Date().toISOString() };
  getDb().prepare("INSERT INTO reglages (cle, valeur) VALUES ('cv_general', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur").run(JSON.stringify(valeur));
  if (ancien && ancien.cle !== cle) await supprimer('prive', ancien.cle).catch(() => {});
}

export async function retirerCvGeneral(): Promise<void> {
  const ancien = cvGeneral();
  getDb().prepare("DELETE FROM reglages WHERE cle = 'cv_general'").run();
  if (ancien) await supprimer('prive', ancien.cle).catch(() => {});
}

// --- CV par offre ---
export interface CvOffre {
  code: string; entreprise: string; poste: string; pitch: string; projets: string[]; cle_pdf: string;
  expire: string; actif: boolean; ouvertures: number; telechargements: number; derniere_ouverture: string | null; cree: string;
}
export type EtatCv = 'actif' | 'expire' | 'desactive';

type Ligne = Omit<CvOffre, 'projets' | 'actif'> & { projets: string; actif: number };
const versCv = (l: Ligne): CvOffre => ({ ...l, projets: JSON.parse(l.projets), actif: l.actif === 1 });

export function etatCv(cv: CvOffre, maintenant = new Date()): EtatCv {
  if (!cv.actif) return 'desactive';
  // valable jusqu'à la fin du jour d'expiration (heure de Douala, UTC+1)
  return maintenant.getTime() > new Date(`${cv.expire}T23:59:59+01:00`).getTime() ? 'expire' : 'actif';
}

export function listerCvOffres(): CvOffre[] {
  return (getDb().prepare('SELECT * FROM cv_offres ORDER BY cree DESC').all() as unknown as Ligne[]).map(versCv);
}

export function lireCvOffre(code: string): CvOffre | null {
  if (!/^[a-z0-9-]{6,60}$/.test(code)) return null;
  const l = getDb().prepare('SELECT * FROM cv_offres WHERE code = ?').get(code) as Ligne | undefined;
  return l ? versCv(l) : null;
}

const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789'; // sans caractères ambigus (l, 1, o, 0, i)
function suffixe(n = 10): string {
  return [...randomBytes(n)].map((b) => ALPHA[b % ALPHA.length]).join('');
}

export async function creerCvOffre(e: { entreprise: string; poste: string; pitch: string; projets: string[]; expire: string; contenu: Uint8Array<ArrayBuffer> }): Promise<string> {
  const code = `${slugifier(e.entreprise).slice(0, 24).replace(/-+$/, '') || 'cv'}-${suffixe()}`;
  const cle = `cv/offres/${code}.pdf`;
  await deposer('prive', cle, e.contenu, 'application/pdf');
  getDb().prepare('INSERT INTO cv_offres (code, entreprise, poste, pitch, projets, cle_pdf, expire) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(code, e.entreprise, e.poste, e.pitch, JSON.stringify(e.projets), cle, e.expire);
  return code;
}

export function changerActif(code: string, actif: boolean): void {
  getDb().prepare('UPDATE cv_offres SET actif = ? WHERE code = ?').run(actif ? 1 : 0, code);
}

export function prolonger(code: string, jours = 30): void {
  const cv = lireCvOffre(code);
  if (!cv) return;
  const depart = Math.max(Date.now(), new Date(`${cv.expire}T12:00:00Z`).getTime());
  const nouvelle = new Date(depart + jours * 86_400_000).toISOString().slice(0, 10);
  getDb().prepare('UPDATE cv_offres SET expire = ?, actif = 1 WHERE code = ?').run(nouvelle, code);
}

export async function supprimerCvOffre(code: string): Promise<void> {
  const cv = lireCvOffre(code);
  if (!cv) return;
  getDb().prepare('DELETE FROM cv_offres WHERE code = ?').run(code);
  await supprimer('prive', cv.cle_pdf).catch(() => {});
}

// Les aperçus de liens (messageries, réseaux) et les robots ne comptent pas comme une ouverture.
const ROBOTS = /bot|crawl|spider|preview|facebookexternalhit|slack|whatsapp|linkedin|telegram|discord|skype|curl|wget|python|headless/i;
export function estRobot(ua: string | null): boolean {
  return !ua || ROBOTS.test(ua);
}

// Compte l'ouverture et prévient la propriétaire par e-mail (au plus une fois toutes les 6 heures par lien).
export function noterOuverture(code: string): void {
  const d = getDb();
  const avant = d.prepare("SELECT entreprise, poste, ouvertures, derniere_ouverture IS NULL OR derniere_ouverture < datetime('now', '-6 hours') AS prevenir FROM cv_offres WHERE code = ?")
    .get(code) as { entreprise: string; poste: string; ouvertures: number; prevenir: number } | undefined;
  d.prepare("UPDATE cv_offres SET ouvertures = ouvertures + 1, derniere_ouverture = datetime('now') WHERE code = ?").run(code);
  if (avant?.prevenir) {
    void envoyerEmail(
      `CV ouvert : ${avant.entreprise} · ${avant.poste}`,
      `Le lien de CV pour « ${avant.poste} » chez ${avant.entreprise} vient d’être ouvert (ouverture n° ${avant.ouvertures + 1}).\n\nDétail : https://princejeanluc.work/admin/cv`,
    );
  }
}
export function noterTelechargement(code: string): void {
  getDb().prepare('UPDATE cv_offres SET telechargements = telechargements + 1 WHERE code = ?').run(code);
}

// Réponse HTTP pour un PDF du compartiment privé (affiché dans la page ou téléchargé).
export async function servirPdf(cle: string, nomFichier: string, enLigne: boolean, cache = 'private, no-store'): Promise<Response> {
  const { lire } = await import('./stockage');
  const r = await lire('prive', cle).catch(() => null);
  if (!r) return new Response('Fichier indisponible', { status: 404 });
  return new Response(r.body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${enLigne ? 'inline' : 'attachment'}; filename="${nomFichier}"`,
      'Cache-Control': cache,
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      ...(r.headers.get('content-length') ? { 'Content-Length': r.headers.get('content-length')! } : {}),
    },
  });
}
