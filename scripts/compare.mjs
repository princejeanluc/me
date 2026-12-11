// Comparaison visuelle maquette ↔ site.
// Usage : npm run build && npm run compare            (lance le serveur construit tout seul)
//         SITE_URL=http://localhost:4321 npm run compare   (compare avec le serveur de dev)
// Options : ECRANS=accueil,projets  SEUIL=4 (écart max en %)  CHROME_PATH=/chemin/vers/chrome
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// écran de la maquette (#hash) → chemin du site. Ajouter une ligne à chaque écran intégré.
const ECRANS = {
  accueil: '/',
  projets: '/projets',
  'projet-posa': '/projets/posa',
  article: '/contenus/planche-article',
  modeles: '/modeles',
  contenus: '/contenus',
  demarche: '/demarche',
  apropos: '/a-propos',
  'domaine-datascience': '/domaines/datascience',
  contact: '/contact',
  recherche: '/recherche',
  introuvable: '/cette-page-n-existe-pas',
  'admin-connexion': '/admin/connexion',
  'admin-tableau': '/admin',
  'admin-pages': '/admin/pages',
  'admin-nouvelle': '/admin/nouvelle',
  'admin-editeur': '/admin/editeur?type=article&slug=exemple-modele-exact',
  'admin-taxonomie': '/admin/taxonomie',
  'admin-cv': '/admin/cv',
  'admin-commentaires': '/admin/commentaires',
};
const LARGEURS = [390, 1440];
const SEUIL = Number(process.env.SEUIL ?? 4);
const choix = process.env.ECRANS ? process.env.ECRANS.split(',') : Object.keys(ECRANS);
const maquette = pathToFileURL(resolve('design/maquette/index.html')).href;
const out = resolve('compare');
mkdirSync(out, { recursive: true });

const EMAIL_TEST = 'comparaison@exemple.org';
const MDP_TEST = process.env.COMPARE_MDP ?? 'comparaison-locale';
let serveur;
let base = process.env.SITE_URL;
if (!base) {
  const port = 4329;
  // Serveur jetable : base neuve (contenu initial) et compte de test sans double authentification.
  const sel = randomBytes(16);
  const empreinte = ['scrypt', 32768, 8, 1, sel.toString('base64url'), scryptSync(MDP_TEST, sel, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('base64url')].join(':');
  const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: mkdtempSync(join(tmpdir(), 'compare-')), SAUVEGARDES: 'non', ADMIN_EMAIL: EMAIL_TEST, ADMIN_PASSWORD_HASH: empreinte, ADMIN_TOTP_SECRET: '' };
  serveur = spawn('node', ['--disable-warning=ExperimentalWarning', 'dist/server/entry.mjs'], { env, stdio: 'ignore' });
  base = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  // Article de la planche (écran « article ») : ajouté seulement dans cette base jetable, jamais dans le contenu initial.
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(join(env.DATA_DIR, 'site.db'));
  const donnees = { titre: 'Pourquoi mon meilleur modèle n’a jamais servi', chapo: 'Une erreur moyenne de 6 %, et pourtant personne ne l’utilisait. Ce que la mise en production m’a appris sur la confiance.',
    date: '2026-12-08', type: 'Article', duree: '6 min', domaine: 'DataScience', tags: ['Prévision', 'LightGBM'], commentaires: true, couverture: '/images/trace-decoupage.svg', projetLie: 'posa' };
  db.prepare("INSERT INTO pages (type, slug, titre, statut, donnees, corps) VALUES ('article', 'planche-article', ?, 'publie', ?, ?)")
    .run(donnees.titre, JSON.stringify(donnees), readFileSync(resolve('scripts/comparaison/article-planche.md'), 'utf8'));
  db.close();
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const masquerBarre = '.mk{display:none!important} :root{--mkh:0px!important} *{transition:none!important;animation:none!important}';
let echecs = 0;

async function capture(page, url, cible, estMaquette) {
  // Écrans privés : se connecter d'abord avec le compte de test (ou COMPARE_EMAIL / COMPARE_MDP).
  if (!estMaquette && new URL(url).pathname.startsWith('/admin') && !new URL(url).pathname.endsWith('/admin/connexion')) {
    await page.goto(new URL('/admin/connexion', url).href);
    await page.fill('input[name=email]', process.env.COMPARE_EMAIL ?? EMAIL_TEST);
    await page.fill('input[name=motdepasse]', MDP_TEST);
    await Promise.all([page.waitForURL((u) => !u.pathname.endsWith('/connexion')), page.click('button[type=submit]')]);
  }
  await page.goto(url, { waitUntil: 'load' });
  await page.addStyleTag({ content: masquerBarre });
  await page.evaluate(() => document.fonts.ready);
  // fait défiler la page pour charger les images en loading="lazy"
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
    await Promise.race([
      Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: cible, fullPage: true });
}

for (const nom of choix) {
  const chemin = ECRANS[nom];
  if (!chemin) { console.warn(`Écran inconnu : ${nom}`); continue; }
  for (const w of LARGEURS) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    const fm = `${out}/${nom}-${w}-maquette.png`, fs = `${out}/${nom}-${w}-site.png`, fd = `${out}/${nom}-${w}-diff.png`;
    await capture(page, `${maquette}#${nom}`, fm, true);
    await capture(page, base + chemin, fs, false);
    await page.close();
    const a = PNG.sync.read(readFileSync(fm)), b = PNG.sync.read(readFileSync(fs));
    const width = Math.min(a.width, b.width), height = Math.min(a.height, b.height);
    const crop = (img) => { const c = new PNG({ width, height }); PNG.bitblt(img, c, 0, 0, width, height, 0, 0); return c; };
    const diff = new PNG({ width, height });
    const n = pixelmatch(crop(a).data, crop(b).data, diff.data, width, height, { threshold: 0.1 });
    writeFileSync(fd, PNG.sync.write(diff));
    const pct = (100 * n) / (width * height);
    const hauteurs = a.height === b.height ? '' : ` (hauteurs : maquette ${a.height}px, site ${b.height}px)`;
    const ok = pct <= SEUIL && !hauteurs;
    if (!ok) echecs++;
    console.log(`${ok ? '✓' : '✗'} ${nom} @${w}px : ${pct.toFixed(2)} % de pixels différents${hauteurs}`);
  }
}
await browser.close();
serveur?.kill();
console.log(`Captures et diff dans compare/. Seuil : ${SEUIL} %.`);
process.exit(echecs ? 1 : 0);
