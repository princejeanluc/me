// Tests du rendu Markdown des articles : node --test (voir « npm test »).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rendreMarkdown, lireVideo } from '../src/lib/markdown.ts';

const rendu = (s: string, o = {}) => rendreMarkdown(s, o).html;

test('le HTML dangereux tapé dans le texte est retiré', () => {
  const h = rendu('Bonjour <script>alert(1)</script><iframe src="x"></iframe><b onclick="x()">gras</b>');
  assert.doesNotMatch(h, /script|iframe|onclick/);
  assert.match(h, /<b>gras<\/b>/);
});

test('les repères des blocs ne peuvent pas être imités depuis le texte', () => {
  const h = rendu('<div data-bloc="00000000-0"></div>\n\n::video{url="https://youtu.be/dQw4w9WgXcQ"}');
  assert.equal((h.match(/class="l vid"/g) ?? []).length, 1);
  assert.doesNotMatch(h, /data-bloc/);
});

test('vidéo YouTube : rien ne se charge avant le clic', () => {
  const h = rendu('::video{url="https://www.youtube.com/watch?v=dQw4w9WgXcQ" titre="Épisode 4" duree="12 min"}');
  assert.match(h, /class="l vid" data-lecteur="https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?autoplay=1&amp;rel=0"/);
  assert.match(h, /aria-label="Lire la vidéo : Épisode 4"/);
  assert.match(h, /<small>Durée<\/small>12 min/);
  assert.doesNotMatch(h, /<iframe|ytimg/);
});

test('vidéo TikTok : format vertical', () => {
  const h = rendu('::video{url="https://www.tiktok.com/@jln/video/7301234567890123456" titre="En 60 secondes"}');
  assert.match(h, /class="l vtk" data-lecteur="https:\/\/www\.tiktok\.com\/player\/v1\/7301234567890123456/);
  assert.match(h, /vcart v/);
});

test('adresse vidéo inconnue : aucun lecteur', () => {
  assert.equal(lireVideo('https://exemple.com/video'), null);
  assert.equal(rendu('::video{url="javascript:alert(1)"}').trim(), '');
});

test('les attributs sont échappés', () => {
  const h = rendu('::video{url="https://youtu.be/dQw4w9WgXcQ" titre="<img src=x onerror=alert(1)>"}');
  assert.doesNotMatch(h, /<img src=x/);
  assert.match(h, /&lt;img/);
});

test('encadrés', () => {
  assert.match(rendu(':::encadre{type="attention"}\nUn découpage **au hasard**.\n:::'), /<aside class="enc attention"><div class="hach"><\/div><div><span class="lb">Attention<\/span><p>Un découpage <strong>au hasard<\/strong>\.<\/p>/);
  assert.match(rendu(':::encadre\nDemander qui lit le chiffre.\n:::'), /<aside class="enc retenir"><span class="lb">À retenir<\/span><p>/);
});

test('citation, exergue, chiffres', () => {
  assert.match(rendu(':::citation{auteur="G. Box" source="Empirical Model-Building"}\nTous les modèles sont faux.\n:::'),
    /<figure class="cit"><blockquote><p>Tous les modèles sont faux\.<\/p>\n?<\/blockquote><figcaption>— G\. Box, <cite>Empirical Model-Building<\/cite><\/figcaption><\/figure>/);
  assert.match(rendu(':::exergue\nUn peu moins précis, *beaucoup* plus utilisé.\n:::'), /<figure class="exergue"><div class="hach"><\/div><div><blockquote>Un peu moins précis, <em>beaucoup<\/em> plus utilisé\.<\/blockquote><div class="dim"><\/div>/);
  const c = rendu(':::chiffres\n- **× 4,7** utilisateurs actifs.\n- **+1 pt** d’erreur.\n:::');
  assert.equal((c.match(/<div><b>/g) ?? []).length, 2);
  assert.match(c, /<b>× 4,7<\/b><span class="dim"><\/span><span>utilisateurs actifs\.<\/span>/);
});

test('paire d’images', () => {
  const h = rendu(':::paire\n![A](/a.webp "Avant")\n\n![B](/b.webp "Après")\n:::');
  assert.match(h, /<div class="l paire"><figure class="fig">.*Fig\. 1.*<figure class="fig">.*Fig\. 2/s);
});

test('fichier et renvoi', () => {
  assert.match(rendu('::fichier{url="/fichiers/guide.pdf" nom="Guide" taille="1,2 Mo"}'), /<div class="fichier"><svg.*<b>Guide<\/b><small>PDF · 1,2 Mo<\/small>.*href="\/fichiers\/guide\.pdf" download>/s);
  const trouverRenvoi = (p: string) => p === 'projets/posa' ? { href: '/projets/posa', genre: 'Projet', titre: 'Posa', texte: 'Lire le marché.' } : null;
  assert.match(rendu('::renvoi{page="projets/posa"}', { trouverRenvoi }), /<a class="renvoi sans-im" href="\/projets\/posa"><div><small>Projet lié<\/small><b>Posa<\/b>/);
  assert.equal(rendu('::renvoi{page="projets/inconnu"}', { trouverRenvoi }).trim(), '');
});

test('formules', () => {
  const h = rendu('La moyenne $\\bar{y}$ coûte 5 $ et 10 $.\n\n$$\nMAPE = \\frac{100}{n}\\sum_t \\left|\\frac{y_t - \\hat{y}_t}{y_t}\\right|\n$$');
  assert.match(h, /class="katex"/);
  assert.match(h, /<math/);
  assert.match(h, /coûte 5 \$ et 10 \$/);
  assert.match(h, /<div class="formule" role="group" aria-label="Formule 1">.*<small>\(1\)<\/small><\/div>/s);
});

test('notes : en marge après le bloc, et en fin d’article', () => {
  const h = rendu('Premier[^a] paragraphe.\n\nSecond[^b], encore[^a].\n\n[^a]: Note **A**.\n[^b]: Note B.');
  assert.match(h, /Premier<sup class="appel"><a href="#note-1" id="appel-1" aria-label="Note 1">1<\/a><\/sup> paragraphe\.<\/p>\n<aside class="mg note-m"><b>1<\/b>Note <strong>A<\/strong>\.<\/aside>/);
  assert.equal((h.match(/class="mg note-m"/g) ?? []).length, 2);
  assert.match(h, /<section class="notes" aria-label="Notes"><span>Notes<\/span><ol><li id="note-1">Note <strong>A<\/strong>\. <a href="#appel-1"/);
  assert.doesNotMatch(h, /\[\^/);
});

test('figure large, légendes du code et du tableau, en-têtes de ligne', () => {
  assert.match(rendu('::figure{src="/a.webp" alt="A" legende="Chaîne." taille="large"}'), /<figure class="l"><div class="fig-c"><img src="\/a\.webp" alt="A"[^>]*><\/div><figcaption class="cap"><b>Fig\. 1<\/b><span>Chaîne\.<\/span>/);
  assert.match(rendu('```python titre="a.py" legende="Un modèle."\nx = 1\n```'), /<figcaption class="cap"><b>Code 1<\/b><span>Un modèle\.<\/span><\/figcaption><\/figure>/);
  const t = rendu('| Indicateur | Avant |\n| --- | --- |\n| Utilisateurs | 3 |\n\nTableau : Chiffres d’exemple.');
  assert.match(t, /<th scope="row">Utilisateurs<\/th>/);
  assert.match(t, /<figcaption class="cap"><b>Tableau 1<\/b><span>Chiffres d’exemple\.<\/span><\/figcaption>/);
  assert.doesNotMatch(t, /<p>Tableau/);
});

test('figure pleine page', () => {
  assert.match(rendu('::figure{src="/a.webp" alt="A" taille="pleine"}'), /<figure class="l fig plein"><img src="\/a\.webp" alt="A"/);
});
