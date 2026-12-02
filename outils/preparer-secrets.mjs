#!/usr/bin/env node
// Génère TOUS les secrets du site et dit, pour chacun, dans quel credential Jenkins le coller.
// Sur le VPS :   docker exec -it site-jln node outils/preparer-secrets.mjs
// Rien n'est écrit sur le disque : les valeurs s'affichent une seule fois à l'écran.
import { randomBytes, scryptSync } from 'node:crypto';
import { PARAMS_SCRYPT, question, versBase32 } from './commun.mjs';

console.log('\nPréparation des secrets de princejeanluc.work\n');
console.log('Le mot de passe est propre au site : ce n’est PAS celui de Google.');
const email = (await question('E-mail de connexion au site : ')).trim();
if (!/^[^@\s]+@[^@\s]+$/.test(email)) { console.error('E-mail invalide.'); process.exit(1); }
const mdp = await question('Mot de passe du site (12 caractères minimum, ne s’affiche pas) : ', true);
if (mdp.length < 12) { console.error('Mot de passe trop court.'); process.exit(1); }
if (mdp !== (await question('Retapez le mot de passe : ', true))) { console.error('Les deux saisies diffèrent.'); process.exit(1); }

const sel = randomBytes(16);
const empreinte = ['scrypt', PARAMS_SCRYPT.N, PARAMS_SCRYPT.r, PARAMS_SCRYPT.p, sel.toString('base64url'),
  scryptSync(mdp, sel, 32, PARAMS_SCRYPT).toString('base64url')].join(':');
const totp = versBase32(randomBytes(20));

const valeurs = [
  ['site-admin-email', email],
  ['site-admin-password-hash', empreinte],
  ['site-admin-totp-secret', totp],
  ['garage-rpc-secret', randomBytes(32).toString('hex')],
  ['garage-admin-token', randomBytes(32).toString('hex')],
];

const trait = '─'.repeat(72);
console.log(`\n${trait}\nA. Dans Jenkins › Credentials › Global : pour chaque ligne, ouvrez le credential`);
console.log('   (ou « Add Credentials », Kind = Secret text) et collez la valeur en entier.\n');
valeurs.forEach(([id, v], i) => console.log(`${i + 1}. ID : ${id}\n   Valeur : ${v}\n`));
console.log(`Ne touchez pas à site-s3-access-key ni site-s3-secret-key (laissez « a-definir »).`);
console.log(`\n${trait}\nB. Dans Google Authenticator : « + » › « Saisir une clé de configuration »`);
console.log(`   Compte : princejeanluc.work`);
console.log(`   Clé    : ${totp.match(/.{1,4}/g).join(' ')}`);
console.log(`   Type   : Basé sur l'heure`);
console.log(`   Supprimez l'ancienne entrée « princejeanluc.work » si elle existe.`);
console.log(`\n${trait}\nC. Relancez le pipeline Jenkins, puis vérifiez :`);
console.log(`   docker exec -it site-jln node outils/verifier.mjs\n`);
console.log('Ensuite, tapez « clear » pour effacer ces valeurs de l’écran.\n');
