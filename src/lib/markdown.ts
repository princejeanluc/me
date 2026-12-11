import { Marked, Renderer, type Token, type Tokens } from 'marked';
import GithubSlugger from 'github-slugger';
import sanitizeHtml from 'sanitize-html';
import { createCssVariablesTheme, createHighlighter } from 'shiki';
import katex from 'katex';
import { randomUUID } from 'node:crypto';
import { LOGO_PATH, LOGO_VIEWBOX } from './logo.ts';

export interface Titre { depth: number; slug: string; text: string }
/** Page du site citée par un bloc ::renvoi (résolue par l'appelant, qui a accès à la base). */
export interface Renvoi { href: string; genre: string; titre: string; texte?: string; image?: string }
export interface Options { trouverRenvoi?: (page: string) => Renvoi | null }

// Coloration du code, calculée sur le serveur. Le thème « variables CSS » écrit des var(--shiki-…) :
// leurs valeurs sont dans site.css (charte : mots-clés et chaînes en orchidée foncée, commentaires en gris chaud).
const theme = createCssVariablesTheme({ name: 'charte', variablePrefix: '--shiki-', fontStyle: true });
const LANGUES = ['python', 'r', 'sql', 'javascript', 'typescript', 'bash', 'json', 'yaml', 'html', 'css', 'dockerfile', 'markdown'] as const;
const NOMS: Record<string, string> = {
  python: 'Python', py: 'Python', r: 'R', sql: 'SQL', javascript: 'JavaScript', js: 'JavaScript', typescript: 'TypeScript', ts: 'TypeScript',
  bash: 'Bash', sh: 'Bash', shell: 'Bash', json: 'JSON', yaml: 'YAML', yml: 'YAML', html: 'HTML', css: 'CSS', dockerfile: 'Dockerfile', markdown: 'Markdown', md: 'Markdown',
};
const ALIAS: Record<string, string> = { py: 'python', js: 'javascript', ts: 'typescript', sh: 'bash', shell: 'bash', yml: 'yaml', md: 'markdown' };
const surligneur = await createHighlighter({ themes: [theme], langs: [...LANGUES] });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const decoder = (s: string) => s.replace(/&(#39|quot|lt|gt|amp);/g, (_, e) => ({ '#39': "'", quot: '"', lt: '<', gt: '>', amp: '&' })[e as string]!);
const SITE = 'princejeanluc.work';
// Une cellule « chiffrée » : nombre, pourcentage, écart (+1 pt, × 4,7, −3 %…).
const CHIFFRE = /^[\s+\-−×~≈]*\d[\d\s  .,]*\s*(%|pt|pts|k|M|Md|€|\$|FCFA|ms|s|min|h|j|x)?$/;

// Nettoyage final : seules nos balises et quelques balises de mise en forme passent
// (le HTML brut tapé dans le texte perd ses scripts, iframes et attributs d'événement).
const nettoyer = (html: string) => sanitizeHtml(html, {
  allowedTags: ['h2', 'h3', 'h4', 'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'sub', 'sup', 'code', 'kbd', 'mark', 'small', 'abbr', 'span', 'a',
    'ul', 'ol', 'li', 'blockquote', 'figure', 'figcaption', 'img', 'div', 'pre', 'button', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'input',
    'aside', 'section', 'cite'],
  allowedAttributes: {
    '*': ['class', 'id'], a: ['href', 'title', 'rel', 'aria-label'], section: ['aria-label'], img: ['src', 'alt', 'title', 'loading'], abbr: ['title'], span: ['style', 'aria-hidden', 'data-bloc'],
    pre: ['style', 'tabindex'], div: ['tabindex', 'role', 'aria-label', 'data-bloc'], th: ['scope'], button: ['type', 'data-copier'], input: ['type', 'checked', 'disabled'],
  },
  allowedStyles: { '*': { color: [/^var\(--shiki-[a-z-]+\)$/], 'background-color': [/^var\(--shiki-[a-z-]+\)$/] } },
  allowedSchemes: ['http', 'https', 'mailto'],
});


// --- Blocs de la planche : syntaxe « directives » ---
//   ::nom{cle="valeur" …}                 bloc d'une ligne (vidéo, fichier, renvoi)
//   :::nom{cle="valeur" …} … :::          bloc qui contient du texte (encadré, citation, exergue, chiffres, paire)
//   $…$ et $$…$$                          formules (KaTeX, calculées sur le serveur)
//   [^1] et « [^1]: texte »               notes : en marge sur ordinateur, en bas d'article au téléphone
const attributs = (s = '') => Object.fromEntries([...s.matchAll(/([a-zA-Zéè]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const LIRE = '<button type="button" class="lire" aria-label="{L}"><svg viewBox="0 0 26 30" aria-hidden="true"><path d="M3 2 L24 15 L3 28 Z"/></svg></button>';
const LOGO = `<svg viewBox="${LOGO_VIEWBOX}" aria-hidden="true"><path d="${LOGO_PATH}"/></svg>`;
const FICHIER = '<svg viewBox="0 0 28 34" aria-hidden="true"><path class="f1" d="M1 1 H19 L27 9 V33 H1 Z M19 1 V9 H27"/><path class="f2" d="M7 17 H21 M7 22 H21 M7 27 H15"/></svg>';

interface Video { source: 'youtube' | 'tiktok'; id: string; lecteur: string; page: string }
export function lireVideo(url: string): Video | null {
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  const hote = u.hostname.replace(/^(www|m)\./, '');
  let id: string | undefined;
  if (hote === 'youtu.be') id = u.pathname.slice(1);
  else if (hote === 'youtube.com' || hote === 'youtube-nocookie.com') id = u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  if (id && /^[\w-]{6,20}$/.test(id)) {
    return { source: 'youtube', id, lecteur: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, page: `https://www.youtube.com/watch?v=${id}` };
  }
  if (hote === 'tiktok.com') {
    const t = u.pathname.match(/\/video\/(\d{8,25})/)?.[1];
    if (t) return { source: 'tiktok', id: t, lecteur: `https://www.tiktok.com/player/v1/${t}?autoplay=1`, page: url };
  }
  return null;
}

function blocVideo(a: Record<string, string>): string {
  const v = lireVideo(a.url ?? '');
  if (!v) return '';
  const titre = esc(a.titre || 'Vidéo');
  const tk = v.source === 'tiktok';
  const image = a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy" />` : `<span class="vt" aria-hidden="true">${titre}</span>`;
  const lire = LIRE.replace('{L}', `Lire la vidéo${tk ? ' TikTok' : ''} : ${titre}`);
  const serie = esc(a.serie || (tk ? 'Vidéo TikTok · JLN' : 'Vidéo YouTube'));
  const duree = a.duree ? `<div><small>Durée</small>${esc(a.duree)}</div>` : '';
  const lien = `<a${tk ? '' : ' class="yt"'} href="${esc(v.page)}" rel="noopener">Sur ${tk ? 'TikTok' : 'YouTube'} ↗</a>`;
  const legende = esc(a.legende || (tk ? 'Format vertical : la vidéo se charge depuis TikTok au moment où vous cliquez.' : 'Elle se charge depuis YouTube au moment où vous cliquez.'));
  return `<figure class="l ${tk ? 'vtk' : 'vid'}" data-lecteur="${esc(v.lecteur)}" data-titre="${titre}"><div class="ecran">${image}${lire}</div>`
    + `<div class="vcart${tk ? ' v' : ''}"><div>${LOGO}</div><div class="gr"><small>${serie}</small>${titre}</div>${duree}${lien}</div>`
    + `<figcaption class="cap"><b>Vidéo</b><span>${legende}</span></figcaption></figure>\n`;
}

function blocFichier(a: Record<string, string>): string {
  if (!a.url) return '';
  const nom = esc(a.nom || a.url.split('/').pop() || 'Fichier');
  const ext = (a.type || a.url.split('?')[0].split('.').pop() || '').toUpperCase();
  const info = [ext.length <= 5 ? esc(ext) : '', esc(a.taille ?? '')].filter(Boolean).join(' · ');
  return `<div class="fichier">${FICHIER}<div><b>${nom}</b>${info ? `<small>${info}</small>` : ''}</div><a class="btn sm" href="${esc(a.url)}" download>Télécharger<span class="vh"> ${nom}</span></a></div>\n`;
}

function blocRenvoi(r: Renvoi): string {
  const im = r.image ? `<div class="im"><img src="${esc(r.image)}" alt="" loading="lazy" /></div>` : '';
  return `<a class="renvoi${im ? '' : ' sans-im'}" href="${esc(r.href)}">${im}<div><small>${esc(r.genre)} lié</small><b>${esc(r.titre)}</b>${r.texte ? `<span>${esc(r.texte)}</span>` : ''}<i>Voir ${r.genre === 'Article' ? 'l’article' : r.genre === 'Modèle' ? 'le modèle' : 'le projet'} →</i></div></a>\n`;
}

const formule = (tex: string, affichage: boolean) =>
  katex.renderToString(tex, { displayMode: affichage, throwOnError: false, output: 'htmlAndMathml', trust: false, strict: 'ignore' });

// Rendu Markdown à la demande (le contenu vient de la base). Les titres reçoivent un id
// pour le sommaire, calculé comme le faisait Astro (github-slugger).
export function rendreMarkdown(source: string, options: Options = {}): { html: string; headings: Titre[] } {
  const slugger = new GithubSlugger();
  const headings: Titre[] = [];
  let figures = 0, tableaux = 0, formules = 0, codes = 0;
  // Blocs produits ici (lecteur vidéo, formules…) : ils contiennent du SVG ou du MathML que le nettoyage retirerait.
  // Ils passent par un repère, remis en place après le nettoyage. Leurs valeurs venant du texte sont échappées.
  const jeton = randomUUID().slice(0, 8);
  const surs: string[] = [];
  const garder = (html: string, enLigne = false) => {
    surs.push(html);
    const tag = enLigne ? 'span' : 'div';
    return `<${tag} data-bloc="${jeton}-${surs.length - 1}"></${tag}>${enLigne ? '' : '\n'}`;
  };
  // Notes : les définitions « [^id]: texte » sont retirées du texte puis numérotées dans l'ordre des appels.
  const definitions = new Map<string, string>();
  source = source.replace(/^\[\^([^\]\s]+)\]:[ \t]+(.+)$/gm, (_, id: string, texte: string) => { definitions.set(id, texte); return ''; });
  const notes: { id: string; n: number }[] = [];
  let enAttente: number[] = [];
  // Rendu par défaut de marked, appelé avec le renderer courant (this) pour garder nos cellules et le parseur.
  const base = new Renderer();
  const marked = new Marked({
    gfm: true,
    extensions: [
      {
        name: 'directive', level: 'block',
        start: (src) => src.match(/^:{2,3}[a-z]/m)?.index,
        tokenizer(src) {
          const c = /^:::([a-z]+)(?:\{([^}\n]*)\})?[ \t]*\n([\s\S]*?)\n:::[ \t]*(?:\n+|$)/.exec(src);
          if (c) {
            const [raw, nom, a, texte] = c;
            if (nom === 'exergue') return { type: 'directive', raw, nom, attrs: attributs(a), ligne: this.lexer.inlineTokens(texte.trim().replace(/\s*\n\s*/g, ' ')) };
            if (nom === 'chiffres') {
              // - **× 4,7** utilisateurs actifs par semaine.
              const items = texte.split('\n').map((l) => l.match(/^\s*[-*]\s+\*\*(.+?)\*\*\s*(.*)$/)).filter((m) => m !== null)
                .map((m) => ({ valeur: m[1], tokens: this.lexer.inlineTokens(m[2]) }));
              return { type: 'directive', raw, nom, attrs: attributs(a), items };
            }
            return { type: 'directive', raw, nom, attrs: attributs(a), tokens: this.lexer.blockTokens(texte, []) };
          }
          const f = /^::([a-z]+)\{([^}\n]*)\}[ \t]*(?:\n+|$)/.exec(src);
          if (f) return { type: 'directive', raw: f[0], nom: f[1], attrs: attributs(f[2]), tokens: [] };
          return undefined;
        },
        renderer(t) {
          const a = t.attrs as Record<string, string>;
          const dedans = () => this.parser.parse(t.tokens ?? []);
          switch (t.nom) {
            case 'figure': {
              // ::figure{src="…" alt="…" legende="…" taille="…"} : « large » = toute la largeur, image cadrée au centre ; « pleine » = image sur toute la largeur.
              if (!a.src) return '';
              const img = `<img src="${esc(a.src)}" alt="${esc(a.alt ?? '')}" loading="lazy" />`;
              const cap = a.legende ? `<figcaption class="cap"><b>Fig. ${++figures}</b><span>${esc(a.legende)}</span></figcaption>` : '';
              if (a.taille === 'large') return `<figure class="l"><div class="fig-c">${img}</div>${cap}</figure>\n`;
              if (a.taille === 'pleine') return `<figure class="l fig plein">${img}${cap}</figure>\n`;
              return `<figure class="fig">${img}${cap}</figure>\n`;
            }
            case 'video': return garder(blocVideo(a));
            case 'fichier': return garder(blocFichier(a));
            case 'renvoi': {
              const r = a.page ? options.trouverRenvoi?.(a.page.replace(/^\/+|\/+$/g, '')) : null;
              return r ? garder(blocRenvoi(r)) : '';
            }
            case 'encadre': {
              const attention = a.type === 'attention';
              const lb = `<span class="lb">${esc(a.titre || (attention ? 'Attention' : 'À retenir'))}</span>`;
              return attention
                ? `<aside class="enc attention"><div class="hach"></div><div>${lb}${dedans()}</div></aside>\n`
                : `<aside class="enc retenir">${lb}${dedans()}</aside>\n`;
            }
            case 'citation': {
              const qui = [a.auteur && esc(a.auteur), a.source && (a.lien ? `<cite><a href="${esc(a.lien)}">${esc(a.source)}</a></cite>` : `<cite>${esc(a.source)}</cite>`)].filter(Boolean).join(', ');
              return `<figure class="cit"><blockquote>${dedans()}</blockquote>${qui ? `<figcaption>— ${qui}</figcaption>` : ''}</figure>\n`;
            }
            case 'exergue':
              return `<figure class="exergue"><div class="hach"></div><div><blockquote>${this.parser.parseInline(t.ligne)}</blockquote><div class="dim"></div></div></figure>\n`;
            case 'chiffres':
              return `<div class="chiffres">${(t.items as { valeur: string; tokens: Token[] }[]).map((i) => `<div><b>${esc(i.valeur)}</b><span class="dim"></span><span>${this.parser.parseInline(i.tokens)}</span></div>`).join('')}</div>\n`;
            case 'paire': return `<div class="l paire">${dedans()}</div>\n`;
            default: return `<p>${esc(t.raw)}</p>\n`;
          }
        },
      },
      {
        name: 'formuleBloc', level: 'block',
        start: (src) => src.match(/^\$\$/m)?.index,
        tokenizer(src) {
          const m = /^\$\$\s*\n?([\s\S]+?)\n?\s*\$\$[ \t]*(?:\n+|$)/.exec(src);
          return m ? { type: 'formuleBloc', raw: m[0], tex: m[1].trim() } : undefined;
        },
        renderer: (t) => garder(`<div class="formule" role="group" aria-label="Formule ${++formules}">${formule(t.tex, true)}<small>(${formules})</small></div>\n`),
      },
      {
        // $x$ : pas d'espace juste après le $ ouvrant ni avant le $ fermant, pas de chiffre juste après (5 $ et 10 $ restent du texte).
        name: 'formuleLigne', level: 'inline',
        start: (src) => src.indexOf('$'),
        tokenizer(src) {
          const m = /^\$(?!\s)((?:\\\$|[^$\n])+?)(?<!\s)\$(?!\d)/.exec(src);
          return m ? { type: 'formuleLigne', raw: m[0], tex: m[1] } : undefined;
        },
        renderer: (t) => garder(formule(t.tex, false), true),
      },
      {
        name: 'appel', level: 'inline',
        start: (src) => src.indexOf('[^'),
        tokenizer(src) {
          const m = /^\[\^([^\]\s]+)\]/.exec(src);
          return m && definitions.has(m[1]) ? { type: 'appel', raw: m[0], id: m[1] } : undefined;
        },
        renderer(t) {
          let note = notes.find((x) => x.id === t.id);
          if (!note) { note = { id: t.id, n: notes.length + 1 }; notes.push(note); enAttente.push(note.n); }
          return `<sup class="appel"><a href="#note-${note.n}" id="appel-${note.n}" aria-label="Note ${note.n}">${note.n}</a></sup>`;
        },
      },
    ],
    renderer: {
      heading({ tokens, depth }) {
        const texte = this.parser.parseInline(tokens);
        const brut = decoder(texte.replace(/<[^>]+>/g, ''));
        const slug = slugger.slug(brut);
        headings.push({ depth, slug, text: brut });
        return `<h${depth} id="${slug}">${texte}</h${depth}>\n`;
      },
      // Une image seule dans son paragraphe devient une figure ; son titre ![alt](url "légende") devient la légende.
      paragraph(token) {
        const t = token.tokens.filter((x) => !(x.type === 'text' && !x.raw.trim()));
        if (t.length === 1 && t[0].type === 'image') {
          const img = t[0] as Tokens.Image;
          const legende = img.title ? `<figcaption class="cap"><b>Fig. ${++figures}</b><span>${esc(img.title)}</span></figcaption>` : '';
          return `<figure class="fig"><img src="${esc(img.href)}" alt="${esc(img.text)}" loading="lazy" />${legende}</figure>\n`;
        }
        return false;
      },
      image({ href, title, text }) {
        return `<img src="${esc(href)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ''} loading="lazy" />`;
      },
      // ```python titre="intervalle.py"
      code({ text, lang }) {
        const info = (lang ?? '').trim();
        const brute = (info.match(/^[^\s{]+/)?.[0] ?? '').toLowerCase();
        const langue = ALIAS[brute] ?? brute;
        const titre = info.match(/titre="([^"]+)"/)?.[1];
        const legende = info.match(/legende="([^"]+)"/)?.[1];
        const connue = (LANGUES as readonly string[]).includes(langue);
        const pre = connue
          ? surligneur.codeToHtml(text, { lang: langue, theme: 'charte' })
          : `<pre><code>${esc(text)}</code></pre>`;
        const nom = NOMS[brute];
        const entete = [titre && `<span>${esc(titre)}</span>`, nom && `<span>${nom}</span>`].filter(Boolean).join('');
        return `<figure class="l"><div class="codeb"><div class="hdc">${entete || '<span>Code</span>'}<button type="button" data-copier>Copier</button></div>${pre}</div>${legende ? `<figcaption class="cap"><b>Code ${++codes}</b><span>${esc(legende)}</span></figcaption>` : ''}</figure>\n`;
      },
      table(token) {
        tableaux++;
        // Une colonne dont toutes les cellules sont des chiffres s'aligne à droite, en-tête compris.
        token.header.forEach((h, i) => {
          if (token.rows.length && token.rows.every((r) => CHIFFRE.test(r[i]?.text ?? ''))) {
            h.align = 'right';
            token.rows.forEach((r) => { if (r[i]) r[i].align = 'right'; });
          }
        });
        // Première colonne en toutes lettres : elle nomme la ligne (en-tête de ligne, comme dans la maquette).
        let tableau = base.table.call(this, token);
        if (token.header[0]?.align !== 'right') tableau = tableau.replace(/<tr>\n<td>([\s\S]*?)<\/td>/g, '<tr>\n<th scope="row">$1</th>');
        // Légende : paragraphe « Tableau : … » juste après le tableau (voir le rendu bloc par bloc).
        const legende = (token as Tokens.Table & { legende?: string }).legende;
        const cap = legende ? `<figcaption class="cap"><b>Tableau ${tableaux}</b><span>${esc(legende)}</span></figcaption>` : '';
        return `<figure class="l"><div class="tart" tabindex="0" role="region" aria-label="Tableau ${tableaux}${legende ? ` : ${esc(legende)}` : ''}">${tableau}</div>${cap}</figure>\n`;
      },
      tablecell(token) {
        const contenu = this.parser.parseInline(token.tokens);
        const n = token.align === 'right';
        const tag = token.header ? 'th scope="col"' : 'td';
        return `<${tag}${n ? ' class="n"' : ''}>${contenu}</${token.header ? 'th' : 'td'}>\n`;
      },
      hr() {
        return '<div class="sep" role="separator"><div class="dim"></div></div>\n';
      },
      link(token) {
        const html = base.link.call(this, token);
        let externe = false;
        try { const u = new URL(token.href); externe = /^https?:$/.test(u.protocol) && !u.hostname.endsWith(SITE); } catch { /* lien relatif */ }
        return externe ? html.replace('<a ', '<a rel="noopener" ').replace(/<\/a>$/, '<span aria-hidden="true"> ↗</span></a>') : html;
      },
    },
  });
  // Rendu bloc par bloc : la note en marge se place juste après le bloc qui l'appelle.
  const texteNote = (id: string) => marked.parseInline(definitions.get(id) ?? '', { async: false });
  const jetons = marked.lexer(source);
  for (let i = jetons.length - 1; i > 0; i--) {
    const t = jetons[i];
    let k = i - 1;
    while (k > 0 && jetons[k].type === 'space') k--;
    const avant = jetons[k];
    const m = t.type === 'paragraph' && avant.type === 'table' ? /^Tableau\s*:\s*(.+)$/s.exec(t.text) : null;
    if (m) { (avant as Tokens.Table & { legende?: string }).legende = m[1].trim(); jetons.splice(i, 1); }
  }
  let brut = '';
  for (const j of jetons) {
    brut += marked.parser(Object.assign([j], { links: jetons.links }));
    for (const n of enAttente) brut += `<aside class="mg note-m"><b>${n}</b>${texteNote(notes[n - 1].id)}</aside>\n`;
    enAttente = [];
  }
  if (notes.length) {
    brut += `<section class="notes" aria-label="Notes"><span>Notes</span><ol>${notes.map((n) =>
      `<li id="note-${n.n}">${texteNote(n.id)} <a href="#appel-${n.n}" aria-label="Retour au texte">↩</a></li>`).join('')}</ol></section>\n`;
  }
  const html = nettoyer(brut).replace(new RegExp(`<(div|span) data-bloc="${jeton}-(\\d+)"></\\1>`, 'g'), (_, _t, i: string) => surs[Number(i)])
    .replace(/<(div|span) data-bloc="[^"]*"><\/\1>/g, ''); // repère imité dans le texte : retiré
  return { html, headings };
}
