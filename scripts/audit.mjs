// Audit avant lancement : accessibilité (axe-core, WCAG 2.2 AA), débordement horizontal, cibles tactiles, textes alternatifs.
// Usage : npm run build && npm run audit        (lance le serveur construit tout seul, comme npm run compare)
//         SITE_URL=https://princejeanluc.work npm run audit   (audite le site en ligne, pages publiques seulement)
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PUBLIQUES = ['/', '/projets', '/projets/kulu', '/modeles', '/contenus', '/demarche', '/a-propos', '/domaines/datascience', '/contact', '/recherche', '/cette-page-n-existe-pas'];
const PRIVEES = ['/admin/connexion', '/admin', '/admin/pages', '/admin/editeur?type=projet&slug=kulu', '/admin/editeur?type=article', '/admin/cv', '/admin/taxonomie', '/admin/commentaires'];
const LARGEURS = [390, 1440];
const EMAIL = 'audit@exemple.org', MDP = 'audit-local';

let serveur;
let base = process.env.SITE_URL;
const local = !base;
if (local) {
  const port = 4331;
  const sel = randomBytes(16);
  const empreinte = ['scrypt', 32768, 8, 1, sel.toString('base64url'), scryptSync(MDP, sel, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('base64url')].join(':');
  const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: mkdtempSync(join(tmpdir(), 'audit-')), SAUVEGARDES: 'non', ADMIN_EMAIL: EMAIL, ADMIN_PASSWORD_HASH: empreinte, ADMIN_TOTP_SECRET: '' };
  serveur = spawn('node', ['--disable-warning=ExperimentalWarning', 'dist/server/entry.mjs'], { env, stdio: 'ignore' });
  base = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let problemes = 0;
const signaler = (texte) => { problemes++; console.log(`  ✗ ${texte}`); };

for (const w of LARGEURS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  const chemins = [...PUBLIQUES, ...(local ? PRIVEES : [])];
  let connecte = false;
  for (const chemin of chemins) {
    if (chemin.startsWith('/admin') && chemin !== '/admin/connexion' && !connecte) {
      await page.goto(`${base}/admin/connexion`);
      await page.fill('input[name=email]', EMAIL);
      await page.fill('input[name=motdepasse]', MDP);
      await Promise.all([page.waitForURL((u) => !u.pathname.endsWith('/connexion')), page.click('button[type=submit]')]);
      connecte = true;
    }
    await page.goto(base + chemin, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    console.log(`${chemin} @${w}px`);
    const avant = problemes;

    // 1. Règles WCAG 2.2 A et AA (contrastes, libellés, titres, ARIA, langue…).
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).exclude('.cf-turnstile').analyze();
    for (const v of axe.violations) {
      signaler(`${v.id} (${v.impact}) : ${v.help}`);
      for (const n of v.nodes.slice(0, 3)) console.log(`      ${n.target.join(' ')}`);
    }

    // 2. Débordement horizontal, 3. cibles tactiles de moins de 44 px (liens dans le texte exceptés), 4. images sans alt.
    const r = await page.evaluate(() => {
      const largeur = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const petites = [];
      for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]')) {
        const s = getComputedStyle(el);
        if (s.visibility === 'hidden' || s.display === 'none' || el.closest('[hidden], .piege, [aria-hidden=true]')) continue;
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        // Lien dans une phrase : exception WCAG 2.5.8 (« inline »).
        if (el.tagName === 'A' && s.display === 'inline' && el.closest('p, li, td, small, .note, .crumb, figcaption')) continue;
        if (el.matches('input[type=checkbox], input[type=radio]') && el.closest('label')?.getBoundingClientRect().height >= 44) continue;
        if (b.height < 44 && b.width < 44 || b.height < 24 || b.width < 24) petites.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''} « ${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)} » ${Math.round(b.width)}×${Math.round(b.height)}`);
      }
      const sansAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.src.split('/').pop());
      return { largeur, petites, sansAlt };
    });
    if (r.largeur > 0) signaler(`la page déborde de ${r.largeur} px en largeur`);
    for (const p of r.petites) signaler(`cible trop petite : ${p}`);
    for (const i of r.sansAlt) signaler(`image sans attribut alt : ${i}`);
    if (problemes === avant) console.log('  ✓ rien à signaler');
  }
  await ctx.close();
}
await browser.close();
serveur?.kill();
console.log(problemes ? `\n${problemes} point(s) à corriger.` : '\nTout est conforme.');
process.exit(problemes ? 1 : 0);
