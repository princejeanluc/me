import { createHash } from 'node:crypto';
import { getDb } from './db';
import { envoyerEmail, verifierTurnstile } from './contact';

// Commentaires et réactions, gardés dans la base SQLite du site.
// Un commentaire est relu avant publication : il arrive « en attente », la propriétaire l'approuve, y répond ou le rejette.

export type TypeCommente = 'article' | 'projet';
export type Statut = 'attente' | 'publie' | 'rejete';
export type Commentaire = {
  id: number; type: TypeCommente; slug: string; nom: string; email: string; texte: string;
  statut: Statut; recu: string; reponse: string | null; repondu: string | null;
};
export type Envoi = { ok: true } | { ok: false; erreur: string; champs: { nom: string; email: string; texte: string } };

export const REACTIONS = [
  { cle: 'utile', label: 'Utile' },
  { cle: 'creuser', label: 'À creuser' },
  { cle: 'desaccord', label: 'Je ne suis pas d’accord' },
] as const;
export type CleReaction = (typeof REACTIONS)[number]['cle'];

const PAR_IP_HEURE = 5;
const uneLigne = (s: string, max: number) => s.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

export async function deposerCommentaire(f: FormData, type: TypeCommente, slug: string, titre: string, ip: string): Promise<Envoi> {
  const champs = {
    nom: uneLigne(String(f.get('nom') ?? ''), 60),
    email: uneLigne(String(f.get('email') ?? ''), 200),
    texte: String(f.get('texte') ?? '').replace(/\r\n/g, '\n').trim().slice(0, 3000),
  };
  if (String(f.get('site_web') ?? '')) return { ok: true }; // champ piège rempli : robot
  const ko = (erreur: string): Envoi => ({ ok: false, erreur, champs });
  if (!champs.nom) return ko('Indiquez votre nom.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(champs.email)) return ko('L’adresse e-mail ne semble pas valide.');
  if (champs.texte.length < 3) return ko('Le commentaire est vide.');
  if (!(await verifierTurnstile(String(f.get('cf-turnstile-response') ?? ''), ip))) return ko('La vérification anti-robot a échoué. Réessayez.');
  const d = getDb();
  const { n } = d.prepare("SELECT count(*) AS n FROM commentaires WHERE ip = ? AND recu > datetime('now', '-1 hour')").get(ip) as { n: number };
  if (n >= PAR_IP_HEURE) return ko('Trop de commentaires envoyés depuis votre connexion. Réessayez dans une heure.');
  d.prepare('INSERT INTO commentaires (type, slug, nom, email, texte, ip) VALUES (?, ?, ?, ?, ?, ?)').run(type, slug, champs.nom, champs.email, champs.texte, ip);
  void envoyerEmail(
    `Commentaire à relire : « ${uneLigne(titre, 80)} »`,
    `${champs.nom} (${champs.email}) a écrit :\n\n${champs.texte}\n\nApprouver, répondre ou rejeter : https://princejeanluc.work/admin/commentaires`,
  );
  return { ok: true };
}

export function commentairesPublies(type: TypeCommente, slug: string): Commentaire[] {
  return getDb().prepare("SELECT * FROM commentaires WHERE type = ? AND slug = ? AND statut = 'publie' ORDER BY recu").all(type, slug) as Commentaire[];
}

export function listerCommentaires(): (Commentaire & { titre: string | null })[] {
  // En attente d'abord, puis les plus récents.
  return getDb().prepare(`
    SELECT c.*, p.titre FROM commentaires c LEFT JOIN pages p ON p.type = c.type AND p.slug = c.slug
    WHERE c.statut != 'rejete' OR c.recu > datetime('now', '-30 days')
    ORDER BY c.statut = 'attente' DESC, c.recu DESC LIMIT 200`).all() as (Commentaire & { titre: string | null })[];
}

export function enAttente(): number {
  return (getDb().prepare("SELECT count(*) AS n FROM commentaires WHERE statut = 'attente'").get() as { n: number }).n;
}

export function moderer(id: number, statut: Statut): void {
  getDb().prepare('UPDATE commentaires SET statut = ? WHERE id = ?').run(statut, id);
}

// Répondre publie aussi le commentaire. Une réponse vide retire la réponse.
export function repondre(id: number, reponse: string): void {
  const r = reponse.replace(/\r\n/g, '\n').trim().slice(0, 3000);
  getDb().prepare("UPDATE commentaires SET reponse = ?, repondu = CASE WHEN ? IS NULL THEN NULL ELSE datetime('now') END, statut = 'publie' WHERE id = ?")
    .run(r || null, r || null, id);
}

export function supprimerCommentaire(id: number): void {
  getDb().prepare('DELETE FROM commentaires WHERE id = ?').run(id);
}

// Réactions : une voix par visiteur et par bouton. Le visiteur est reconnu par une empreinte de son IP, jamais l'IP elle-même.
const votant = (ip: string, slug: string) => createHash('sha256').update(`reaction:${slug}:${ip}`).digest('base64url').slice(0, 22);

export function compterReactions(type: TypeCommente, slug: string, ip?: string): Record<CleReaction, { n: number; moi: boolean }> {
  const d = getDb();
  const lignes = d.prepare('SELECT cle, count(*) AS n FROM reactions WHERE type = ? AND slug = ? GROUP BY cle').all(type, slug) as { cle: CleReaction; n: number }[];
  const miennes = ip ? new Set((d.prepare('SELECT cle FROM reactions WHERE type = ? AND slug = ? AND votant = ?').all(type, slug, votant(ip, slug)) as { cle: string }[]).map((r) => r.cle)) : new Set<string>();
  return Object.fromEntries(REACTIONS.map(({ cle }) => [cle, { n: lignes.find((l) => l.cle === cle)?.n ?? 0, moi: miennes.has(cle) }])) as Record<CleReaction, { n: number; moi: boolean }>;
}

export function basculerReaction(type: TypeCommente, slug: string, cle: string, ip: string): boolean {
  if (!REACTIONS.some((r) => r.cle === cle)) return false;
  const d = getDb();
  const v = votant(ip, slug);
  const r = d.prepare('DELETE FROM reactions WHERE type = ? AND slug = ? AND cle = ? AND votant = ?').run(type, slug, cle, v);
  if (r.changes === 0) d.prepare('INSERT INTO reactions (type, slug, cle, votant) VALUES (?, ?, ?, ?)').run(type, slug, cle, v);
  return true;
}
