// L'éditeur visuel lit et réécrit le Markdown sans rien perdre : le rendu public est identique avant et après.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MarkdownManager } from '@tiptap/markdown';
import { extensionsEditeur } from '../src/lib/editeur/schema.ts';
import { rendreMarkdown } from '../src/lib/markdown.ts';

const article = new MarkdownManager({ extensions: extensionsEditeur() });
const projet = new MarkdownManager({ extensions: extensionsEditeur({ intertitres: false }) });
const allerRetour = (md: string, m = article) => m.serialize(m.parse(md));
const rendu = (md: string) => rendreMarkdown(md, { trouverRenvoi: (p) => ({ href: '/' + p, genre: 'Projet', titre: p }) }).html.replace(/\s+/g, ' ').trim();
const corps = (fichier: string) => readFileSync(fichier, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');

const pages = [
  'scripts/comparaison/article-planche.md',
  ...readdirSync('contenu-initial', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')).map((f) => `contenu-initial/${f}`),
];

for (const f of pages) {
  test(`aller-retour sans perte : ${f}`, () => {
    const md = corps(f);
    const une = allerRetour(md);
    assert.equal(rendu(une), rendu(md));
    assert.equal(allerRetour(une), une, 'un second passage ne change plus rien');
  });
}

test('les blocs de la planche restent intacts', () => {
  const blocs = [
    '::video{url="https://youtu.be/dQw4w9WgXcQ" titre="A [b] *c*"}',
    ':::encadre{type="attention"}\nUn **texte**.\n\n- une liste\n:::',
    '$$\n\\frac{a_1}{b_2}\n$$',
    '[^n1]: Une note avec un [lien](https://exemple.org).',
  ];
  for (const b of blocs) assert.equal(allerRetour(b).trim(), b);
  assert.equal(allerRetour('Le coût $\\hat{y}_t$ et 5 $ puis 10 $, une note[^a].\n\n[^a]: Texte.').trim(), 'Le coût $\\hat{y}_t$ et 5 $ puis 10 $, une note[^a].\n\n[^a]: Texte.');
});

test('code avec nom de fichier et légende', () => {
  const md = '```python titre="a.py" legende="Un modèle."\nx = 1\n```';
  assert.equal(allerRetour(md).trim(), md);
});

test('un bloc de projet ne garde pas de H2 (il casserait le découpage)', () => {
  const json = projet.parse('## Titre\n\nTexte');
  assert.notEqual(json.content?.[0]?.attrs?.level, 2);
});

test('blocs de projet : chaque bloc fait l’aller-retour sans perte', () => {
  for (const f of pages.filter((p) => p.includes('/projets/'))) {
    for (const bloc of corps(f).split(/^## +.+$/m).map((b) => b.trim()).filter(Boolean)) {
      assert.equal(rendu(allerRetour(bloc, projet)), rendu(bloc), f);
    }
  }
});

test('directives : lecture et réécriture à l’identique', async () => {
  const { lireDirective, ecrireDirective, avecAttr, attr } = await import('../src/lib/editeur/schema.ts');
  const md = corps('scripts/comparaison/article-planche.md');
  const blocs = md.split(/\n\n+/).filter((b) => /^:{2,3}[a-z]/.test(b));
  const conteneurs = md.match(/^:::[a-z][\s\S]*?\n:::$/gm) ?? [];
  for (const b of [...blocs.filter((b) => b.startsWith('::') && !b.startsWith(':::')), ...conteneurs]) {
    const d = lireDirective(b);
    assert.ok(d, b);
    assert.equal(ecrireDirective(d!), b);
  }
  const v = lireDirective('::video{url="https://youtu.be/x" titre=""}')!;
  assert.equal(ecrireDirective(avecAttr(v, 'titre', 'Un "titre"')), '::video{url="https://youtu.be/x" titre="Un “titre”"}');
  assert.equal(attr(avecAttr(v, 'duree', '4 min'), 'duree'), '4 min');
  assert.equal(ecrireDirective({ nom: 'encadre', attrs: [['type', '']], corps: 'Texte.', conteneur: true }), ':::encadre\nTexte.\n:::');
});
