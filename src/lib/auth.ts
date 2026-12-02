import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { getDb } from './db';

// Espace privé : un seul compte, défini dans le .env du VPS (jamais dans le dépôt).
//   ADMIN_EMAIL           adresse de connexion
//   ADMIN_PASSWORD_HASH   empreinte scrypt générée par outils/preparer-secrets.mjs
//   ADMIN_TOTP_SECRET     clé de double authentification (base32), même script
const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

export const DUREE_SESSION_MS = 7 * 24 * 3600_000;
const FENETRE_MS = 15 * 60_000;
const MAX_ECHECS_IP = 5;
const MAX_ECHECS_TOTAL = 30;

export function compteConfigure(): boolean {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH);
}
export function doubleAuthActive(): boolean {
  return Boolean(process.env.ADMIN_TOTP_SECRET);
}

// --- mot de passe (format « scrypt:N:r:p:sel:empreinte », sans « $ » pour docker compose) ---
export async function empreinteMotDePasse(motDePasse: string): Promise<string> {
  const N = 32768, r = 8, p = 1;
  const sel = randomBytes(16);
  const h = await scrypt(motDePasse, sel, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return ['scrypt', N, r, p, sel.toString('base64url'), h.toString('base64url')].join(':');
}

async function verifierMotDePasse(motDePasse: string, stocke: string): Promise<boolean> {
  const [algo, N, r, p, sel, attendu] = stocke.split(':');
  if (algo !== 'scrypt' || !sel || !attendu) return false;
  const ref = Buffer.from(attendu, 'base64url');
  const h = await scrypt(motDePasse, Buffer.from(sel, 'base64url'), ref.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(h, ref);
}

// --- double authentification TOTP (RFC 6238 : 6 chiffres, pas de 30 s) ---
function base32(texte: string): Buffer {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of texte.toUpperCase().replace(/[\s=]/g, '')) {
    const v = alpha.indexOf(c);
    if (v < 0) throw new Error('Clé TOTP invalide');
    bits += v.toString(2).padStart(5, '0');
  }
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export function codeTotp(secret: string, pas: number): string {
  const compteur = Buffer.alloc(8);
  compteur.writeBigUInt64BE(BigInt(pas));
  const h = createHmac('sha1', base32(secret)).update(compteur).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

let dernierPasUtilise = 0; // un code ne sert qu'une fois
function verifierTotp(code: string, secret: string): boolean {
  const propre = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(propre)) return false;
  const maintenant = Math.floor(Date.now() / 30_000);
  for (const pas of [maintenant - 1, maintenant, maintenant + 1]) {
    if (pas <= dernierPasUtilise) continue;
    if (timingSafeEqual(Buffer.from(codeTotp(secret, pas)), Buffer.from(propre))) {
      dernierPasUtilise = pas;
      return true;
    }
  }
  return false;
}

// --- limitation des tentatives ---
export function estBloque(ip: string): boolean {
  const d = getDb();
  const depuis = Date.now() - FENETRE_MS;
  d.prepare('DELETE FROM tentatives WHERE ts < ?').run(depuis);
  const { n } = d.prepare('SELECT count(*) AS n FROM tentatives WHERE ip = ?').get(ip) as { n: number };
  const { t } = d.prepare('SELECT count(*) AS t FROM tentatives').get() as { t: number };
  return n >= MAX_ECHECS_IP || t >= MAX_ECHECS_TOTAL;
}

// --- connexion ---
export type ResultatConnexion = { ok: true; jeton: string } | { ok: false; raison: 'bloque' | 'invalide' | 'non-configure' };

export async function connecter(ip: string, email: string, motDePasse: string, code: string): Promise<ResultatConnexion> {
  if (!compteConfigure()) return { ok: false, raison: 'non-configure' };
  if (estBloque(ip)) return { ok: false, raison: 'bloque' };
  const emailOk = email.trim().toLowerCase() === process.env.ADMIN_EMAIL!.trim().toLowerCase();
  const mdpOk = await verifierMotDePasse(motDePasse, process.env.ADMIN_PASSWORD_HASH!.trim()); // toujours calculé : même durée
  const totpOk = !doubleAuthActive() || verifierTotp(code, process.env.ADMIN_TOTP_SECRET!.trim());
  if (!(emailOk && mdpOk && totpOk)) {
    getDb().prepare('INSERT INTO tentatives (ip, ts) VALUES (?, ?)').run(ip, Date.now());
    return { ok: false, raison: 'invalide' };
  }
  getDb().prepare('DELETE FROM tentatives WHERE ip = ?').run(ip);
  return { ok: true, jeton: creerSession(ip) };
}

// --- sessions (seule l'empreinte du jeton est stockée) ---
const empreinte = (jeton: string) => createHash('sha256').update(jeton).digest('hex');

function creerSession(ip: string): string {
  const jeton = randomBytes(32).toString('base64url');
  const maintenant = Date.now();
  getDb().prepare('INSERT INTO sessions (id, cree, expire, ip) VALUES (?, ?, ?, ?)').run(empreinte(jeton), maintenant, maintenant + DUREE_SESSION_MS, ip);
  return jeton;
}

export function sessionValide(jeton: string | undefined): boolean {
  if (!jeton) return false;
  const d = getDb();
  d.prepare('DELETE FROM sessions WHERE expire < ?').run(Date.now());
  return Boolean(d.prepare('SELECT 1 FROM sessions WHERE id = ?').get(empreinte(jeton)));
}

export function fermerSession(jeton: string | undefined): void {
  if (jeton) getDb().prepare('DELETE FROM sessions WHERE id = ?').run(empreinte(jeton));
}

// Adresse du visiteur : Cloudflare la transmet dans CF-Connecting-IP, Traefik dans X-Forwarded-For.
export function ipClient(request: Request, adresse: string): string {
  return request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? adresse;
}
