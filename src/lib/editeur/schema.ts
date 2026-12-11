// Schéma de l'éditeur visuel (Tiptap), partagé par le navigateur et les tests.
// Le contenu reste du Markdown : ce module dit comment le lire et l'écrire sans rien perdre.
//   - les blocs de la planche (::video, :::encadre, $$…$$, notes…) sont gardés tels quels, dans un « bloc source »
//   - les formules et appels de note dans la phrase sont gardés dans une « source en ligne »
import { Node, mergeAttributes, type AnyExtension, type NodeViewRenderer } from '@tiptap/core';
import CodeBlock from '@tiptap/extension-code-block';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';

// Mêmes motifs que le rendu public (src/lib/markdown.ts).
const CONTENEUR = /^:::([a-z]+)(?:\{[^}\n]*\})?[ \t]*\n[\s\S]*?\n:::[ \t]*(?:\n|$)/;
const FEUILLE = /^::([a-z]+)\{[^}\n]*\}[ \t]*(?:\n|$)/;
const FORMULE = /^\$\$\s*\n?[\s\S]+?\n?\s*\$\$[ \t]*(?:\n|$)/;
const NOTE = /^\[\^[^\]\s]+\]:[ \t]+.+(?:\n|$)/;
// HTML écrit à la main (schéma d'architecture d'un projet…) : gardé tel quel jusqu'à la ligne vide.
const HTML = /^<([a-z][a-z0-9]*)[\s>][\s\S]*?(?:\n[ \t]*\n|$)/;
const FORMULE_LIGNE = /^\$(?!\s)((?:\\\$|[^$\n])+?)(?<!\s)\$(?!\d)/;
const APPEL = /^\[\^[^\]\s]+\]/;

/** Un bloc « directive » lu en parties : nom, attributs (dans leur ordre) et texte intérieur. */
export interface Directive { nom: string; attrs: [string, string][]; corps: string; conteneur: boolean }

export function lireDirective(source: string): Directive | null {
  const c = /^:::([a-z]+)(?:\{([^}\n]*)\})?[ \t]*\n([\s\S]*?)\n:::\s*$/.exec(source);
  const f = c ? null : /^::([a-z]+)\{([^}\n]*)\}\s*$/.exec(source);
  const m = c ?? f;
  if (!m) return null;
  const attrs = [...(m[2] ?? '').matchAll(/([a-zA-Zéè]+)="([^"]*)"/g)].map((a) => [a[1], a[2]] as [string, string]);
  return { nom: m[1], attrs, corps: c ? c[3] : '', conteneur: !!c };
}

/** Réécrit une directive. Les guillemets droits d'une valeur deviennent typographiques (ils fermeraient l'attribut). */
export function ecrireDirective(d: Directive): string {
  const attrs = d.attrs.filter(([, v]) => v !== '').map(([k, v]) => `${k}="${v.replace(/"([^"]*)"/g, '“$1”').replace(/"/g, '”').replace(/[{}\n]/g, ' ')}"`).join(' ');
  const tete = `${d.conteneur ? ':::' : '::'}${d.nom}${attrs || !d.conteneur ? `{${attrs}}` : ''}`;
  return d.conteneur ? `${tete}\n${d.corps.trim()}\n:::` : tete;
}

/** Lit ou change un attribut d'une directive. */
export const attr = (d: Directive, k: string) => d.attrs.find(([n]) => n === k)?.[1] ?? '';
export function avecAttr(d: Directive, k: string, v: string): Directive {
  const attrs = d.attrs.some(([n]) => n === k) ? d.attrs.map(([n, x]) => [n, n === k ? v : x] as [string, string]) : [...d.attrs, [k, v] as [string, string]];
  return { ...d, attrs };
}

/** Nature d'un bloc source, pour son étiquette dans l'éditeur. */
export function natureBloc(source: string): string {
  const nom = source.match(/^:{2,3}([a-z]+)/)?.[1];
  if (nom) return ({ video: 'Vidéo', figure: 'Figure', fichier: 'Fichier', renvoi: 'Renvoi', encadre: 'Encadré', citation: 'Citation', exergue: 'Exergue', chiffres: 'Chiffres clés', paire: 'Paire d’images' } as Record<string, string>)[nom] ?? nom;
  if (source.startsWith('$$')) return 'Formule';
  if (source.startsWith('[^')) return 'Note';
  if (source.startsWith('<')) return 'HTML';
  return 'Bloc';
}

export const BlocSource = Node.create({
  name: 'blocSource',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { source: { default: '' } };
  },
  parseHTML() {
    return [{ tag: 'div[data-bloc-source]', getAttrs: (el) => ({ source: (el as HTMLElement).dataset.blocSource ?? '' }) }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-bloc-source': node.attrs.source, class: 'bsrc' }), ['span', { class: 'bsrc-n' }, natureBloc(node.attrs.source)], ['pre', {}, node.attrs.source]];
  },
  markdownTokenizer: {
    name: 'blocSource',
    level: 'block',
    start: (src: string) => {
      const m = src.match(/^(?::{2,3}[a-z]|\$\$|\[\^[^\]\s]+\]:|<[a-z])/m);
      return m?.index ?? -1;
    },
    tokenize(src: string) {
      const m = CONTENEUR.exec(src) ?? FEUILLE.exec(src) ?? FORMULE.exec(src) ?? NOTE.exec(src) ?? HTML.exec(src);
      if (!m) return undefined;
      return { type: 'blocSource', raw: m[0], text: m[0].replace(/\s+$/, '') };
    },
  },
  parseMarkdown(token) {
    return { type: 'blocSource', attrs: { source: token.text ?? (token.raw ?? '').trim() } };
  },
  renderMarkdown(node) {
    return node.attrs?.source ?? '';
  },
});

export const SourceLigne = Node.create({
  name: 'sourceLigne',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { source: { default: '' } };
  },
  parseHTML() {
    return [{ tag: 'span[data-source-ligne]', getAttrs: (el) => ({ source: (el as HTMLElement).dataset.sourceLigne ?? '' }) }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-source-ligne': node.attrs.source, class: 'lsrc' }), node.attrs.source];
  },
  markdownTokenizer: {
    name: 'sourceLigne',
    level: 'inline',
    start: (src: string) => {
      const i = src.search(/\$|\[\^/);
      return i;
    },
    tokenize(src: string) {
      const m = FORMULE_LIGNE.exec(src) ?? APPEL.exec(src);
      return m ? { type: 'sourceLigne', raw: m[0], text: m[0] } : undefined;
    },
  },
  parseMarkdown(token) {
    return { type: 'sourceLigne', attrs: { source: token.text ?? token.raw } };
  },
  renderMarkdown(node) {
    return node.attrs?.source ?? '';
  },
});

export interface OptionsSchema {
  intertitres?: boolean;
  /** Vues du navigateur (légende et texte alternatif d'une image, en-tête du code, bloc source modifiable). */
  vues?: Partial<Record<'image' | 'codeBlock' | 'blocSource', NodeViewRenderer>>;
}

/** Extensions de l'éditeur. `intertitres: false` (blocs d'un projet) limite les titres au H3. */
export function extensionsEditeur(o: OptionsSchema = {}): AnyExtension[] {
  const v = o.vues ?? {};
  const avecVue = <T extends AnyExtension>(ext: T, vue?: NodeViewRenderer): T => (vue ? (ext as any).extend({ addNodeView: () => vue }) : ext);
  return [
    StarterKit.configure({
      heading: { levels: o.intertitres === false ? [3] : [2, 3] },
      link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: null, target: null } },
      underline: false,
      strike: false,
      codeBlock: false,
    }),
    avecVue(CodeBlock.configure({ HTMLAttributes: { class: 'pm-code' } }), v.codeBlock),
    avecVue(Image.configure({ inline: false, allowBase64: false }), v.image),
    TableKit.configure({ table: { resizable: false } }),
    avecVue(BlocSource, v.blocSource),
    SourceLigne,
  ];
}
