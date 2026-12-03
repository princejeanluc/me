#!/usr/bin/env node
// Vérifie la configuration de l'espace privé, point par point, sans afficher aucun secret.
// Sur le VPS :   docker exec -it site-jln node outils/verifier.mjs
//                docker exec -it site-jln node outils/verifier.mjs --debloquer   (efface les tentatives échouées)
//                docker exec -it site-jln node outils/verifier.mjs --email       (envoie un e-mail de test)
import { scryptSync, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { FORMAT_EMPREINTE, codeTotp, depuisBase32, question } from './commun.mjs';

const env = process.env;
let ok = true;
const ligne = (bon, texte) => { if (!bon) ok = false; console.log(`${bon ? '✓' : '✗'} ${texte}`); };

console.log('\nVérification de l’espace privé\n');

// 1. E-mail
ligne(Boolean(env.ADMIN_EMAIL?.trim()), `E-mail configuré : ${env.ADMIN_EMAIL?.trim() || '(vide)'}`);
if (env.ADMIN_EMAIL && env.ADMIN_EMAIL !== env.ADMIN_EMAIL.trim()) ligne(false, 'L’e-mail contient des espaces ou un retour à la ligne en trop.');

// 2. Empreinte du mot de passe
const empreinte = env.ADMIN_PASSWORD_HASH ?? '';
const formatOk = FORMAT_EMPREINTE.test(empreinte);
ligne(formatOk, formatOk
  ? 'Empreinte du mot de passe : format correct'
  : `Empreinte du mot de passe : format incorrect (${empreinte.length} caractères au lieu de 83, doit commencer par « scrypt: »). Relancez outils/preparer-secrets.mjs.`);

// 3. Clé TOTP
let totpOk = false;
try { totpOk = depuisBase32(env.ADMIN_TOTP_SECRET ?? '').length >= 10; } catch {}
ligne(totpOk, totpOk ? 'Clé de double authentification : format correct' : 'Clé de double authentification : absente ou invalide.');

// 4. Mot de passe saisi
if (formatOk) {
  const mdp = await question('\nTapez le mot de passe du site pour le tester (ne s’affiche pas) : ', true);
  const [, N, r, p, sel, attendu] = empreinte.split(':');
  const h = scryptSync(mdp, Buffer.from(sel, 'base64url'), 32, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 });
  ligne(timingSafeEqual(h, Buffer.from(attendu, 'base64url')), 'Mot de passe : ' + (timingSafeEqual(h, Buffer.from(attendu, 'base64url')) ? 'correct' : 'ne correspond pas à l’empreinte'));
}

// 5. Code attendu maintenant
if (totpOk) {
  const maintenant = new Date();
  console.log(`\n  Code attendu par le serveur maintenant : ${codeTotp(env.ADMIN_TOTP_SECRET)}`);
  console.log(`  Heure du serveur : ${maintenant.toLocaleTimeString('fr-FR', { timeZone: 'Africa/Douala' })} (Douala)`);
  console.log('  → Il doit être identique à celui de Google Authenticator au même instant.');
  console.log('    Sinon : la clé saisie dans l’application n’est pas la bonne, ou l’heure du téléphone n’est pas automatique.\n');
}

// 6. Blocage
try {
  const db = new DatabaseSync(join(env.DATA_DIR ?? '/data', 'site.db'));
  if (process.argv.includes('--debloquer')) {
    db.exec('DELETE FROM tentatives');
    ligne(true, 'Tentatives échouées effacées : la connexion est débloquée.');
  } else {
    const { n } = db.prepare('SELECT count(*) AS n FROM tentatives WHERE ts > ?').get(Date.now() - 15 * 60_000);
    ligne(n < 5, `Tentatives échouées (15 dernières minutes) : ${n}${n >= 5 ? ' → connexion bloquée. Relancez avec --debloquer.' : ''}`);
  }
} catch (e) {
  ligne(false, `Base de données inaccessible (${e.message}). Vérifiez : sudo chown -R 1000:1000 /opt/site-jln/data`);
}

// 7. Stockage
const s3 = env.S3_ACCESS_KEY && env.S3_ACCESS_KEY !== 'a-definir';
console.log(s3 ? '• Stockage : clés renseignées' : '• Stockage : clés pas encore renseignées (normal avant l’initialisation de Garage)');

// 8. E-mail du formulaire de contact (Gmail + mot de passe d'application)
if (env.SMTP_USER && env.SMTP_PASSWORD) {
  const { default: nodemailer } = await import('nodemailer');
  const pass = env.SMTP_PASSWORD.replace(/\s+/g, '');
  ligne(pass.length === 16, `Mot de passe d’application : ${pass.length} caractères (attendu : 16, espaces retirés)`);
  const port = Number(env.SMTP_PORT ?? 465);
  const t = nodemailer.createTransport({ host: env.SMTP_HOST ?? 'smtp.gmail.com', port, secure: port === 465, auth: { user: env.SMTP_USER.trim(), pass } });
  try {
    await t.verify();
    ligne(true, 'Connexion au serveur d’e-mail : acceptée');
    if (process.argv.includes('--email')) {
      await t.sendMail({ from: env.SMTP_USER.trim(), to: (env.CONTACT_DESTINATAIRE ?? env.SMTP_USER).trim(), subject: 'Test du formulaire de contact', text: 'Si vous lisez ceci, l’envoi d’e-mails du site fonctionne.' });
      ligne(true, 'E-mail de test envoyé : regardez votre boîte de réception.');
    }
  } catch (e) {
    ligne(false, `Connexion au serveur d’e-mail refusée (${e.message}). Vérifiez l’adresse Gmail et le mot de passe d’application.`);
  }
} else {
  ligne(false, 'E-mail : SMTP_USER ou SMTP_PASSWORD manquant');
}
try {
  const db = new DatabaseSync(join(env.DATA_DIR ?? '/data', 'site.db'));
  const { n } = db.prepare('SELECT count(*) AS n FROM messages WHERE envoye = 0').get();
  ligne(n === 0, `Messages de contact en attente d’envoi : ${n}`);
} catch {}

// 9. Anti-robot Turnstile
const tsSite = env.TURNSTILE_SITE_KEY?.trim() ?? '';
const tsSecret = env.TURNSTILE_SECRET_KEY?.trim() ?? '';
ligne(Boolean(tsSite && tsSecret), 'Turnstile : clé de site et clé secrète renseignées');
if (tsSite && tsSecret) {
  ligne(tsSite !== tsSecret, 'Turnstile : les deux clés sont différentes');
  ligne(tsSite.startsWith('0x'), `Turnstile : la clé de site commence par 0x (${tsSite.slice(0, 6)}…)`);
  try {
    // Un faux jeton : Cloudflare doit répondre « jeton invalide » et non « clé secrète invalide ».
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: tsSecret, response: 'test-verificateur' }) });
    const codes = (await r.json())['error-codes'] ?? [];
    const mauvaiseCle = codes.includes('invalid-input-secret') || codes.includes('missing-input-secret');
    ligne(!mauvaiseCle, mauvaiseCle ? 'Turnstile : Cloudflare refuse la clé secrète. Recopiez la « Secret Key » dans site-turnstile-secret-key.' : 'Turnstile : clé secrète acceptée par Cloudflare');
  } catch (e) {
    ligne(false, `Turnstile : Cloudflare injoignable depuis le conteneur (${e.message})`);
  }
}

// 10. Statistiques Umami
const defini = (v) => v && v.trim() && v.trim() !== 'a-definir';
if (defini(env.UMAMI_USER) && defini(env.UMAMI_PASSWORD) && defini(env.UMAMI_WEBSITE_ID)) {
  const url = env.UMAMI_URL ?? 'http://umami:3000';
  try {
    const r = await fetch(`${url}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: env.UMAMI_USER.trim(), password: env.UMAMI_PASSWORD.trim() }) });
    const d = await r.json().catch(() => ({}));
    ligne(Boolean(d.token), d.token ? 'Umami : connexion acceptée' : `Umami : connexion refusée (${r.status}${d.requiresTwoFactor ? ', double authentification active sur ce compte' : ''})`);
    if (d.token) {
      const fin = Date.now();
      const s = await fetch(`${url}/api/websites/${env.UMAMI_WEBSITE_ID.trim()}/stats?startAt=${fin - 30 * 86_400_000}&endAt=${fin}`, { headers: { Authorization: `Bearer ${d.token}` } });
      const st = await s.json().catch(() => ({}));
      ligne(s.ok, s.ok ? `Umami : site trouvé, ${st.visitors ?? 0} visiteurs sur 30 jours` : `Umami : site introuvable (${s.status}). Vérifiez site-umami-website-id.`);
    }
  } catch (e) {
    ligne(false, `Umami injoignable (${e.message}). Le conteneur umami-jln tourne-t-il ?`);
  }
} else {
  console.log('• Statistiques : compte Umami pas encore renseigné (normal avant la configuration d’Umami)');
}

console.log(ok ? '\nTout est en ordre.\n' : '\nCorrigez les lignes ✗ ci-dessus.\n');
process.exit(ok ? 0 : 1);
