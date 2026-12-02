#!/usr/bin/env node
// Vérifie la configuration de l'espace privé, point par point, sans afficher aucun secret.
// Sur le VPS :   docker exec -it site-jln node outils/verifier.mjs
//                docker exec -it site-jln node outils/verifier.mjs --debloquer   (efface les tentatives échouées)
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

console.log(ok ? '\nTout est en ordre.\n' : '\nCorrigez les lignes ✗ ci-dessus.\n');
process.exit(ok ? 0 : 1);
