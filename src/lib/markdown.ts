import { Marked, Renderer, type Tokens } from 'marked';
import GithubSlugger from 'github-slugger';
import sanitizeHtml from 'sanitize-html';
import { createCssVariablesTheme, createHighlighter } from 'shiki';

export interface Titre { depth: number; slug: string; text: string }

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
    'ul', 'ol', 'li', 'blockquote', 'figure', 'figcaption', 'img', 'div', 'pre', 'button', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'input'],
  allowedAttributes: {
    '*': ['class', 'id'], a: ['href', 'title', 'rel'], img: ['src', 'alt', 'title', 'loading'], abbr: ['title'], span: ['style', 'aria-hidden'],
    pre: ['style', 'tabindex'], div: ['tabindex', 'role', 'aria-label'], th: ['scope'], button: ['type', 'data-copier'], input: ['type', 'checked', 'disabled'],
  },
  allowedStyles: { '*': { color: [/^var\(--shiki-[a-z-]+\)$/], 'background-color': [/^var\(--shiki-[a-z-]+\)$/] } },
  allowedSchemes: ['http', 'https', 'mailto'],
});

// Rendu Markdown à la demande (le contenu vient de la base). Les titres reçoivent un id
// pour le sommaire, calculé comme le faisait Astro (github-slugger).
export function rendreMarkdown(source: string): { html: string; headings: Titre[] } {
  const slugger = new GithubSlugger();
  const headings: Titre[] = [];
  let figures = 0, tableaux = 0;
  // Rendu par défaut de marked, appelé avec le renderer courant (this) pour garder nos cellules et le parseur.
  const base = new Renderer();
  const marked = new Marked({
    gfm: true,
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
        const connue = (LANGUES as readonly string[]).includes(langue);
        const pre = connue
          ? surligneur.codeToHtml(text, { lang: langue, theme: 'charte' })
          : `<pre><code>${esc(text)}</code></pre>`;
        const nom = NOMS[brute];
        const entete = [titre && `<span>${esc(titre)}</span>`, nom && `<span>${nom}</span>`].filter(Boolean).join('');
        return `<figure class="l"><div class="codeb"><div class="hdc">${entete || '<span>Code</span>'}<button type="button" data-copier>Copier</button></div>${pre}</div></figure>\n`;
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
        return `<figure class="l"><div class="tart" tabindex="0" role="region" aria-label="Tableau ${tableaux}">${base.table.call(this, token)}</div></figure>\n`;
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
  const html = nettoyer(marked.parse(source, { async: false }));
  return { html, headings };
}
