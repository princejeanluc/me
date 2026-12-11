// Reconstruit l'article de la planche depuis l'éditeur visuel (menu « + Insérer » et réglages de chaque bloc),
// le publie, puis vérifie que la page publique montre chaque bloc. Usage : npm run build && npm run reconstruire
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const ROOT = process.cwd();
const SORTIE = process.env.SORTIE ?? join(ROOT, 'compare');
mkdirSync(SORTIE, { recursive: true });
const MDP = 'essai-local';
const sel = randomBytes(16);
const empreinte = ['scrypt', 32768, 8, 1, sel.toString('base64url'), scryptSync(MDP, sel, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('base64url')].join(':');
const port = 4337;
const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: mkdtempSync(join(tmpdir(), 'e2e-')), SAUVEGARDES: 'non', ADMIN_EMAIL: 'essai@exemple.org', ADMIN_PASSWORD_HASH: empreinte, ADMIN_TOTP_SECRET: '' };
const serveur = spawn('node', ['--disable-warning=ExperimentalWarning', `${ROOT}/dist/server/entry.mjs`], { env, stdio: 'ignore', cwd: ROOT });
const base = `http://localhost:${port}`;
process.on('exit', () => serveur.kill());
for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
const erreurs = [];
const pause = (ms = 200) => page.waitForTimeout(ms);
page.on('pageerror', (e) => erreurs.push(e.message));
page.on('dialog', (d) => { erreurs.push('dialogue : ' + d.message()); d.dismiss(); });
await page.goto(`${base}/admin/connexion`);
await page.fill('input[name=email]', 'essai@exemple.org');
await page.fill('input[name=motdepasse]', MDP);
await Promise.all([page.waitForURL((u) => !u.pathname.endsWith('/connexion')), page.click('button[type=submit]')]);
await page.goto(`${base}/admin/editeur?type=article`);
await pause(500); if (erreurs.length) { console.log(erreurs); }
await page.fill('.t-in', 'Pourquoi mon meilleur modèle n’a jamais servi');
await page.fill('.c-in', 'Une erreur moyenne de 6 %, et pourtant personne ne l’utilisait.');
const pm = page.locator('[data-editeur=corps] .pm');
await pm.click();
await page.keyboard.type('Il y a deux ans, j’ai livré un modèle de prévision des ventes.');


async function inserer(quoi) {
  await page.click('#insb'); await page.click(`[data-inserer=${quoi}]`); await pause();
  return page.locator('.feuille .bv').last();
}
async function remplir(bloc, libelle, valeur) {
  const c = bloc.getByLabel(libelle, { exact: true });
  await c.fill(valeur); await c.evaluate((n) => n.blur()); await pause(120);
}
const dernier = () => page.locator('.feuille .bv').last();
const fin = async () => { await pm.press('Control+End'); };

// Figure large
let b = await inserer('image');
await remplir(b, 'Ou adresse de l’image', '/images/reseau.webp');
await remplir(dernier(), 'Texte alternatif (obligatoire)', 'Chaîne de prévision reliée au tableau de bord');
await remplir(dernier(), 'Légende de l’image', 'La chaîne de prévision, de l’extraction des ventes au tableau de bord.');
await dernier().getByRole('button', { name: 'Large' }).click(); await pause();
await fin();
// Paire
b = await inserer('paire');
for (const [i, src] of [[0, '/images/onde.webp'], [1, '/images/iso.webp']]) {
  const cas = dernier().locator('.bv-case').nth(i);
  await remplir(cas, 'Ou adresse de l’image', src);
  await remplir(dernier().locator('.bv-case').nth(i), 'Texte alternatif (obligatoire)', `Image ${i + 1}`);
}
await fin();
// Formule
b = await inserer('formule');
await remplir(b, 'Formule en LaTeX', '\\mathrm{MAPE} = \\frac{100}{n}\\sum_t \\left|\\frac{y_t-\\hat y_t}{y_t}\\right|');
await fin();
// Encadré Attention
b = await inserer('encadre');
await b.getByRole('button', { name: 'Attention' }).click(); await pause();
await remplir(dernier(), 'Texte de l’encadré', 'Un découpage au hasard mélange passé et futur.');
await fin();
// Vidéo YouTube
b = await inserer('video');
await remplir(b, 'Lien YouTube ou TikTok', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
await remplir(dernier(), 'Titre', 'Prévoir le risque crypto en Python');
await remplir(dernier(), 'Série (facultatif)', 'Data en pratique · Épisode 04');
await remplir(dernier(), 'Durée', '12 min');
await remplir(dernier(), 'Image d’écran (adresse, facultative)', '/images/medias.webp');
await fin();
// Vidéo TikTok
b = await inserer('video');
await remplir(b, 'Lien YouTube ou TikTok', 'https://www.tiktok.com/@jln/video/7301234567890123456');
await remplir(dernier(), 'Titre', 'L’intervalle de prévision en 60 secondes');
await remplir(dernier(), 'Image d’écran (adresse, facultative)', '/images/portrait.webp');
await fin();
// Chiffres
b = await inserer('chiffres');
await remplir(b.locator('.bv-rang').first(), 'Chiffre', '× 4,7');
await remplir(dernier().locator('.bv-rang').first(), 'Ce qu’il mesure', 'utilisateurs actifs par semaine.');
await dernier().getByRole('button', { name: 'Ajouter un chiffre' }).click(); await pause();
await remplir(dernier().locator('.bv-rang').nth(1), 'Chiffre', '+1 pt');
await remplir(dernier().locator('.bv-rang').nth(1), 'Ce qu’il mesure', 'd’erreur moyenne, acceptée.');
await fin();
// Citation
b = await inserer('citation');
await remplir(b, 'Citation', 'Un modèle qu’on ne comprend pas est un modèle qu’on n’utilise pas.');
await remplir(dernier(), 'Auteur', 'Une commerciale');
await fin();
// Encadré À retenir
b = await inserer('encadre');
await remplir(b, 'Texte de l’encadré', 'Avant d’optimiser l’erreur, demander qui lit le chiffre.');
await fin();
// Fichier
b = await inserer('fichier');
await remplir(b, 'Adresse du fichier', '/fichiers/guide-intervalle.pdf');
await remplir(dernier(), 'Nom affiché', 'Guide de lecture de l’intervalle');
await remplir(dernier(), 'Poids', '1,2 Mo');
await fin();
// Renvoi
b = await inserer('renvoi');
await b.getByLabel('Page liée').selectOption('projets/posa'); await pause();
await fin();
// Note
await page.keyboard.type('Une phrase avec une note');
await page.click('[data-cmd=note]'); await pause();
await remplir(page.locator('.feuille .bv').last(), 'Texte de la note 1', 'La fonction donne la médiane attendue.');

await page.screenshot({ path: `${SORTIE}/reconstruction-editeur.png`, fullPage: true });
// Accessibilité de la feuille remplie (WCAG 2.2 AA), puis largeur téléphone sans débordement.
const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
for (const v of axe.violations) console.log(`✗ axe ${v.id} : ${v.nodes.length} élément(s) · ${v.nodes[0].target.join(' ')}`);
if (axe.violations.length) erreurs.push(`${axe.violations.length} règle(s) d’accessibilité non respectée(s)`);
await page.setViewportSize({ width: 390, height: 900 }); await pause(300);
const deborde = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
console.log(deborde ? '✗ la feuille déborde à 390 px' : '✓ pas de débordement à 390 px');
if (deborde) erreurs.push('débordement à 390 px');
await page.screenshot({ path: `${SORTIE}/reconstruction-editeur-390.png`, fullPage: true });
await page.setViewportSize({ width: 1440, height: 1000 });
const md = await page.locator('textarea[name=corps]').inputValue();
console.log('--- Markdown ---\n' + md);
await page.locator('#tgv').evaluate((n) => { n.value = 'DataScience, Prévision'; });
const invalides = await page.evaluate(() => [...document.querySelectorAll('#ed :invalid, [form=ed]:invalid')].map((n) => n.name || n.id || n.outerHTML.slice(0, 80)));
if (invalides.length) console.log('Champs invalides :', invalides);
await page.click('button[value=publier]');
await page.waitForURL(/ok=publie/, { timeout: 8000 }).catch(async () => { console.log('Publication refusée :', await page.locator('.err').innerText().catch(() => '?')); });
const slug = new URL(page.url()).searchParams.get('slug');
await page.goto(`${base}/contenus/${slug}`);
const verifs = {
  'figure large': '.corps figure.l .fig-c img[src="/images/reseau.webp"]',
  paire: '.corps .paire img[src="/images/iso.webp"]',
  formule: '.corps .formule .katex',
  attention: '.corps .enc.attention',
  retenir: '.corps .enc.retenir',
  youtube: '.corps .vid',
  tiktok: '.corps .vtk',
  chiffres: '.corps .chiffres > div:nth-child(2)',
  citation: '.corps .cit',
  fichier: '.corps .fichier a[href="/fichiers/guide-intervalle.pdf"]',
  renvoi: '.corps a.renvoi[href="/projets/posa"]',
  note: '.corps .notes li',
};
let ok = true;
for (const [nom, s] of Object.entries(verifs)) { const n = await page.locator(s).count(); if (!n) ok = false; console.log(`${n ? '✓' : '✗'} ${nom}`); }
await page.screenshot({ path: `${SORTIE}/reconstruction-publique.png`, fullPage: true });
console.log(erreurs.length ? 'Erreurs : ' + erreurs.join(' | ') : 'Aucune erreur de page');
await browser.close(); serveur.kill();
process.exit(ok && !erreurs.length ? 0 : 1);
