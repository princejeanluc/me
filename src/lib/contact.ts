import nodemailer, { type Transporter } from 'nodemailer';
import { getDb } from './db';

// Formulaire de contact : chaque message est d'abord gardé dans la base, puis envoyé par e-mail (SMTP Gmail).
// Si l'envoi échoue, il est retenté toutes les 15 minutes : aucun message n'est perdu.
// Secrets (credentials Jenkins) : SMTP_USER, SMTP_PASSWORD, TURNSTILE_SECRET_KEY. Clé publique : TURNSTILE_SITE_KEY.

export const PROFILS = ['Recruteur', 'Futur collaborateur', 'Lecteur / follower', 'Autre'] as const;
const PAR_IP_HEURE = 3;
const PAR_JOUR = 100;
const ESSAIS_MAX = 8;

const env = (k: string) => process.env[k]?.trim() || undefined;
export const cleTurnstile = () => env('TURNSTILE_SITE_KEY');

export type Champs = { profil: string; nom: string; email: string; objet: string; message: string };
export type Resultat = { ok: true } | { ok: false; erreur: string; champs?: Partial<Champs> };

const uneLigne = (s: string, max: number) => s.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

function lireChamps(f: FormData): Champs {
  const t = (k: string) => String(f.get(k) ?? '');
  return {
    profil: t('profil'),
    nom: uneLigne(t('nom'), 100),
    email: uneLigne(t('email'), 200),
    objet: uneLigne(t('objet'), 150),
    message: t('message').replace(/\r\n/g, '\n').trim().slice(0, 5000),
  };
}

function valider(c: Champs): string | undefined {
  if (!(PROFILS as readonly string[]).includes(c.profil)) return 'Choisissez qui vous êtes dans la liste.';
  if (!c.nom) return 'Indiquez votre nom.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return 'L’adresse e-mail ne semble pas valide.';
  if (!c.objet) return 'Indiquez l’objet du message.';
  if (c.message.length < 10) return 'Le message est trop court.';
}

// Vérification Cloudflare Turnstile côté serveur. Sans clé secrète (poste local), la vérification est sautée.
// Renvoie null si tout va bien, sinon le message à afficher. La raison précise part dans les journaux du conteneur.
export async function verifierTurnstile(jeton: string, ip: string): Promise<string | null> {
  const secret = env('TURNSTILE_SECRET_KEY');
  if (!secret) return process.env.NODE_ENV !== 'production' || !env('TURNSTILE_SITE_KEY') ? null : 'La vérification anti-robot n’est pas configurée.';
  if (!jeton) return 'La vérification anti-robot n’était pas terminée. Attendez que la case Cloudflare affiche « Réussi », puis renvoyez.';
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: jeton, remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    const d = (await r.json()) as { success?: boolean; 'error-codes'?: string[]; hostname?: string };
    if (d.success === true) return null;
    console.error(`[turnstile] refus : ${(d['error-codes'] ?? []).join(', ') || 'sans code'} (hostname ${d.hostname ?? '?'})`);
  } catch (e) {
    console.error('[turnstile] Cloudflare injoignable :', e);
  }
  return 'La vérification anti-robot a échoué. Rechargez la page et réessayez.';
}

function tropDeMessages(ip: string): boolean {
  const db = getDb();
  const { n } = db.prepare("SELECT count(*) AS n FROM messages WHERE ip = ? AND recu > datetime('now', '-1 hour')").get(ip) as { n: number };
  const { t } = db.prepare("SELECT count(*) AS t FROM messages WHERE recu > datetime('now', '-1 day')").get() as { t: number };
  return n >= PAR_IP_HEURE || t >= PAR_JOUR;
}

export async function recevoirMessage(f: FormData, ip: string): Promise<Resultat> {
  const champs = lireChamps(f);
  // Champ piège invisible : un robot le remplit, un humain non. On fait comme si tout allait bien.
  if (String(f.get('site_web') ?? '')) return { ok: true };
  const erreur = valider(champs);
  if (erreur) return { ok: false, erreur, champs };
  const robot = await verifierTurnstile(String(f.get('cf-turnstile-response') ?? ''), ip);
  if (robot) return { ok: false, erreur: robot, champs };
  if (tropDeMessages(ip))
    return { ok: false, erreur: 'Trop de messages envoyés depuis votre connexion. Réessayez dans une heure.', champs };

  const { id } = getDb()
    .prepare('INSERT INTO messages (profil, nom, email, objet, message, ip) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
    .get(champs.profil, champs.nom, champs.email, champs.objet, champs.message, ip) as { id: number };
  void envoyer(id);
  return { ok: true };
}

let transport: Transporter | undefined;
export function smtpConfigure() {
  return Boolean(env('SMTP_USER') && env('SMTP_PASSWORD'));
}
function getTransport(): Transporter {
  transport ??= nodemailer.createTransport({
    host: env('SMTP_HOST') ?? 'smtp.gmail.com',
    port: Number(env('SMTP_PORT') ?? 465),
    secure: Number(env('SMTP_PORT') ?? 465) === 465,
    // Le mot de passe d'application Gmail s'affiche avec des espaces : on les retire.
    auth: { user: env('SMTP_USER'), pass: env('SMTP_PASSWORD')?.replace(/\s+/g, '') },
  });
  return transport;
}

type Ligne = Champs & { id: number; recu: string };

// Envoie un e-mail (hors formulaire), par exemple une alerte. Renvoie false si l'envoi est impossible.
export async function envoyerEmail(objet: string, texte: string): Promise<boolean> {
  if (!smtpConfigure()) return false;
  try {
    const moi = env('SMTP_USER')!;
    await getTransport().sendMail({ from: { name: 'princejeanluc.work', address: moi }, to: env('CONTACT_DESTINATAIRE') ?? moi, subject: objet, text: texte });
    return true;
  } catch (e) {
    console.error('[email] échec :', e);
    return false;
  }
}

async function envoyer(id: number) {
  const db = getDb();
  const m = db.prepare('SELECT * FROM messages WHERE id = ? AND envoye = 0').get(id) as Ligne | undefined;
  if (!m || !smtpConfigure()) return;
  db.prepare('UPDATE messages SET essais = essais + 1 WHERE id = ?').run(id);
  try {
    const moi = env('SMTP_USER')!;
    await getTransport().sendMail({
      from: { name: 'Contact princejeanluc.work', address: moi },
      to: env('CONTACT_DESTINATAIRE') ?? moi,
      replyTo: { name: m.nom, address: m.email },
      subject: `[Contact · ${m.profil}] ${m.objet}`,
      text: `${m.message}\n\n--\n${m.nom} (${m.profil})\n${m.email}\nReçu le ${m.recu} UTC. Répondez directement à cet e-mail pour lui écrire.`,
    });
    db.prepare('UPDATE messages SET envoye = 1 WHERE id = ?').run(id);
  } catch (e) {
    console.error(`[contact] envoi du message ${id} impossible :`, e);
  }
}

// Reprise des messages non envoyés (panne SMTP, mot de passe changé…).
export async function envoyerEnAttente() {
  const ids = getDb().prepare('SELECT id FROM messages WHERE envoye = 0 AND essais < ? ORDER BY id').all(ESSAIS_MAX) as { id: number }[];
  for (const { id } of ids) await envoyer(id);
}

export function messagesNonEnvoyes(): number {
  return (getDb().prepare('SELECT count(*) AS n FROM messages WHERE envoye = 0').get() as { n: number }).n;
}

if (process.env.NODE_ENV === 'production') setInterval(() => void envoyerEnAttente(), 15 * 60_000).unref();
