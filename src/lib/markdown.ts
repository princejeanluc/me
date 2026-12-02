import { Marked } from 'marked';
import GithubSlugger from 'github-slugger';

export interface Titre { depth: number; slug: string; text: string }

// Rendu Markdown à la demande (le contenu vient de la base). Les titres reçoivent un id
// pour le sommaire des études de cas, calculé comme le faisait Astro (github-slugger).
export function rendreMarkdown(source: string): { html: string; headings: Titre[] } {
  const slugger = new GithubSlugger();
  const headings: Titre[] = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const texte = this.parser.parseInline(tokens);
        const brut = texte.replace(/<[^>]+>/g, '');
        const slug = slugger.slug(brut);
        headings.push({ depth, slug, text: brut });
        return `<h${depth} id="${slug}">${texte}</h${depth}>\n`;
      },
    },
  });
  const html = marked.parse(source, { async: false });
  return { html, headings };
}
