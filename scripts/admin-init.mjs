#!/usr/bin/env node
// Prépare les identifiants de l'espace privé, à ranger dans les credentials Jenkins (docs/espace-prive.md).
//   node scripts/admin-init.mjs            (demande l'e-mail et le mot de passe)
// Rien n'est écrit sur le disque : le script affiche seulement les lignes à copier.
import { randomBytes, scrypt as scryptCb } from 'node:crypto';
import { promisify } from 'node:util';
import { createInterface } from 'node:readline';

const scrypt = promisify(scryptCb);

function question(texte, masque = false) {
  return new Promise((ok) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (masque) rl._writeToOutput = (s) => rl.output.write(s.includes(texte) ? s : '');
    rl.question(texte, (r) => { rl.close(); if (masque) process.stdout.write('\n'); ok(r); });
  });
}

function base32(buf) {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const o of buf) bits += o.toString(2).padStart(8, '0');
  return (bits.match(/.{1,5}/g) ?? []).map((b) => alpha[parseInt(b.padEnd(5, '0'), 2)]).join('');
}

const email = (await question('E-mail de connexion : ')).trim();
const mdp = await question('Mot de passe (12 caractères minimum) : ', true);
if (mdp.length < 12) { console.error('Mot de passe trop court.'); process.exit(1); }
if (mdp !== await question('Confirmez le mot de passe : ', true)) { console.error('Les deux saisies diffèrent.'); process.exit(1); }

const N = 32768, r = 8, p = 1;
const sel = randomBytes(16);
const h = await scrypt(mdp, sel, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
const empreinte = ['scrypt', N, r, p, sel.toString('base64url'), h.toString('base64url')].join(':');
const totp = base32(randomBytes(20));
const uri = `otpauth://totp/${encodeURIComponent('princejeanluc.work:' + email)}?secret=${totp}&issuer=princejeanluc.work`;

console.log(`
Valeurs à ranger dans Jenkins (credentials « Secret text ») :
  ADMIN_EMAIL → site-admin-email, ADMIN_PASSWORD_HASH → site-admin-password-hash,
  ADMIN_TOTP_SECRET → site-admin-totp-secret

ADMIN_EMAIL=${email}
ADMIN_PASSWORD_HASH=${empreinte}
ADMIN_TOTP_SECRET=${totp}

Double authentification : dans Google Authenticator (ou équivalent),
« Ajouter un code » → « Saisir une clé de configuration », puis :
  Compte : princejeanluc.work
  Clé    : ${totp}
  Type   : basé sur l'heure
(lien otpauth, pour un générateur de QR hors ligne : ${uri})
`);
