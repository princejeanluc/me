// Petites fonctions partagées par les outils de l'espace privé (sans dépendance).
import { createInterface } from 'node:readline';
import { createHmac } from 'node:crypto';

export function question(texte, masque = false) {
  return new Promise((ok) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (masque) rl._writeToOutput = (s) => rl.output.write(s.includes(texte) ? s : '');
    rl.question(texte, (r) => {
      rl.close();
      if (masque) process.stdout.write('\n');
      ok(r);
    });
  });
}

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function versBase32(buf) {
  let bits = '';
  for (const o of buf) bits += o.toString(2).padStart(8, '0');
  return (bits.match(/.{1,5}/g) ?? []).map((b) => ALPHA[parseInt(b.padEnd(5, '0'), 2)]).join('');
}

export function depuisBase32(texte) {
  let bits = '';
  for (const c of texte.toUpperCase().replace(/[\s=]/g, '')) {
    const v = ALPHA.indexOf(c);
    if (v < 0) throw new Error('caractère invalide');
    bits += v.toString(2).padStart(5, '0');
  }
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export function codeTotp(secret, pas = Math.floor(Date.now() / 30_000)) {
  const c = Buffer.alloc(8);
  c.writeBigUInt64BE(BigInt(pas));
  const h = createHmac('sha1', depuisBase32(secret)).update(c).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

export const PARAMS_SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const FORMAT_EMPREINTE = /^scrypt:\d+:\d+:\d+:[\w-]{22}:[\w-]{43}$/;
