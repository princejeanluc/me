// Éditeur visuel de l'espace privé (Tiptap). Chaque zone [data-editeur] devient une feuille éditable ;
// son Markdown est recopié dans la zone de texte voisine (textarea.md), envoyée avec le formulaire.
import { Editor, type JSONContent, type NodeViewRenderer } from '@tiptap/core';
import { Markdown } from '@tiptap/markdown';
import { extensionsEditeur, natureBloc } from '../lib/editeur/schema';

type Vue = { editeur: Editor; source: HTMLTextAreaElement; zone: HTMLElement };

export interface OptionsFeuille {
  envoyer: (f: File) => Promise<string>;
  modifie: () => void;
}

const MODELES: Record<string, string> = {
  paire: ':::paire\n![Décrire la première image](/images/…webp "Légende")\n\n![Décrire la seconde image](/images/…webp "Légende")\n:::',
  citation: ':::citation{auteur="" source=""}\nLa citation.\n:::',
  encadre: ':::encadre\nCe qu’il faut retenir.\n:::',
  chiffres: ':::chiffres\n- **× 4,7** ce que mesure ce chiffre.\n:::',
  formule: '$$\n\\frac{a}{b}\n$$',
  renvoi: '::renvoi{page="projets/…"}',
};

export function demarrerFeuilles(o: OptionsFeuille): Vue[] {
  const vues: Vue[] = [];
  let active: Vue | null = null;

  for (const zone of document.querySelectorAll<HTMLElement>('[data-editeur]')) {
    const source = zone.nextElementSibling as HTMLTextAreaElement;
    const niveaux = (zone.dataset.titres ?? '2,3').split(',').map(Number);
    const editeur = new Editor({
      element: zone,
      extensions: [...extensionsEditeur({ intertitres: niveaux.includes(2), vues: VUES }), Markdown],
      content: source.value,
      contentType: 'markdown',
      editorProps: {
        attributes: { 'aria-label': zone.dataset.libelle ?? 'Texte', 'aria-multiline': 'true', role: 'textbox', spellcheck: 'true', class: 'pm' },
        // Images collées ou déposées : envoyées puis insérées.
        handlePaste: (_v, e) => deposerFichiers([...(e.clipboardData?.files ?? [])]),
        handleDrop: (_v, e) => deposerFichiers([...(e.dataTransfer?.files ?? [])]),
      },
      onUpdate: () => { source.value = editeur.getMarkdown(); o.modifie(); etat(); },
      onFocus: () => { active = vue; etat(); },
      onSelectionUpdate: () => etat(),
    });
    const vue: Vue = { editeur, source, zone };
    vues.push(vue);
    source.hidden = true;
    zone.classList.add('pret');
  }
  active = vues[0] ?? null;

  function deposerFichiers(fichiers: File[]): boolean {
    const images = fichiers.filter((f) => f.type.startsWith('image/'));
    if (!images.length || !active) return false;
    (async () => { for (const f of images) await insererImage(f); })();
    return true;
  }

  async function insererImage(f: File) {
    if (!active) return;
    const ed = active.editeur;
    try {
      const url = await o.envoyer(f);
      ed.chain().focus().insertContent([{ type: 'image', attrs: { src: url, alt: '', title: '' } }, { type: 'paragraph' }]).run();
    } catch (e) {
      annoncer((e as Error).message);
    }
  }

  // --- barre d'outils ---
  const barre = document.querySelector<HTMLElement>('.wys .tb');
  const style = barre?.querySelector<HTMLSelectElement>('[data-style]');
  const presse = (cmd: string, on: boolean) => barre?.querySelector(`[data-cmd="${cmd}"]`)?.setAttribute('aria-pressed', String(on));
  function etat() {
    const ed = active?.editeur;
    if (!ed || !barre) return;
    presse('gras', ed.isActive('bold'));
    presse('italique', ed.isActive('italic'));
    presse('lien', ed.isActive('link'));
    presse('code', ed.isActive('code'));
    presse('puces', ed.isActive('bulletList'));
    presse('numeros', ed.isActive('orderedList'));
    presse('citation', ed.isActive('blockquote'));
    if (style) style.value = ed.isActive('heading', { level: 2 }) ? '2' : ed.isActive('heading', { level: 3 }) ? '3' : 'p';
    compter();
  }
  style?.addEventListener('change', () => {
    const ed = active?.editeur;
    if (!ed) return;
    const v = style.value;
    if (v === 'p') ed.chain().focus().setParagraph().run();
    else ed.chain().focus().setHeading({ level: Number(v) as 2 | 3 }).run();
  });
  barre?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-cmd]');
    const ed = active?.editeur;
    if (!b || !ed) return;
    const c = ed.chain().focus();
    switch (b.dataset.cmd) {
      case 'gras': c.toggleBold().run(); break;
      case 'italique': c.toggleItalic().run(); break;
      case 'code': c.toggleCode().run(); break;
      case 'puces': c.toggleBulletList().run(); break;
      case 'numeros': c.toggleOrderedList().run(); break;
      case 'citation': c.toggleBlockquote().run(); break;
      case 'lien': {
        if (ed.isActive('link')) { c.unsetLink().run(); break; }
        const url = prompt('Adresse du lien (https://… ou /projets/…)');
        if (url) c.extendMarkRange('link').setLink({ href: url.trim() }).run();
        break;
      }
      case 'note': {
        // Appel [^n] à l'endroit du curseur, et sa définition en fin de texte.
        const md = vues.map((v) => v.source.value).join('\n');
        let n = 1;
        while (md.includes(`[^${n}]`)) n++;
        c.insertContent({ type: 'sourceLigne', attrs: { source: `[^${n}]` } }).run();
        const ici = ed.state.selection.from, fin = ed.state.doc.content.size;
        ed.chain().insertContentAt(fin, { type: 'blocSource', attrs: { source: `[^${n}]: Texte de la note.` } }).setTextSelection(ici).focus().run();
        annoncer(`Note ${n} ajoutée : son texte est en fin de page.`);
        break;
      }
    }
    etat();
  });

  // --- menu « + Insérer » ---
  const bouton = document.querySelector<HTMLButtonElement>('#insb');
  const menu = document.querySelector<HTMLElement>('#ins');
  const choixImage = document.querySelector<HTMLInputElement>('#img-file');
  const choixPdf = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/pdf', hidden: true });
  document.body.append(choixPdf);
  const fermer = () => { if (menu && bouton) { menu.hidden = true; bouton.setAttribute('aria-expanded', 'false'); } };
  bouton?.addEventListener('click', () => {
    if (!menu) return;
    menu.hidden = !menu.hidden;
    bouton.setAttribute('aria-expanded', String(!menu.hidden));
    if (!menu.hidden) menu.querySelector<HTMLButtonElement>('button')?.focus();
  });
  menu?.addEventListener('keydown', (e) => {
    const items = [...menu.querySelectorAll<HTMLButtonElement>('button')];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') { fermer(); bouton?.focus(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  // Un bloc inséré est suivi d'un paragraphe : le curseur y va, et l'insertion suivante ne remplace pas le bloc.
  const bloc = (source: string) => active?.editeur.chain().focus().insertContent([{ type: 'blocSource', attrs: { source } }, { type: 'paragraph' }]).run();
  menu?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-inserer]');
    const ed = active?.editeur;
    if (!b || !ed) return;
    fermer();
    const quoi = b.dataset.inserer!;
    switch (quoi) {
      case 'image': choixImage?.click(); break;
      case 'fichier': choixPdf.click(); break;
      case 'code': ed.chain().focus().setCodeBlock({ language: 'python titre="fichier.py"' }).run(); break;
      case 'tableau': ed.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); break;
      case 'separateur': ed.chain().focus().setHorizontalRule().run(); break;
      case 'video': {
        const url = prompt('Lien de la vidéo YouTube ou TikTok');
        if (url) bloc(`::video{url="${url.trim().replace(/"/g, '')}" titre=""}`);
        break;
      }
      default: if (MODELES[quoi]) bloc(MODELES[quoi]);
    }
    // Le menu fermé, le navigateur rendrait la main au document : on la redonne à la feuille.
    if (quoi !== 'image' && quoi !== 'fichier') setTimeout(() => ed.view.focus(), 0);
  });
  document.addEventListener('click', (e) => { if (menu && !menu.hidden && !(e.target as HTMLElement).closest('#ins, #insb')) fermer(); });
  choixImage?.addEventListener('change', async () => {
    const f = choixImage.files?.[0];
    if (f) await insererImage(f);
    choixImage.value = '';
  });
  choixPdf.addEventListener('change', async () => {
    const f = choixPdf.files?.[0];
    if (!f) return;
    try {
      const url = await o.envoyer(f);
      const taille = f.size > 1e6 ? `${(f.size / 1e6).toFixed(1).replace('.', ',')} Mo` : `${Math.round(f.size / 1e3)} ko`;
      bloc(`::fichier{url="${url}" nom="${f.name.replace(/\.pdf$/i, '').replace(/"/g, '')}" taille="${taille}"}`);
    } catch (e) { annoncer((e as Error).message); }
    choixPdf.value = '';
  });

  // --- pied de feuille : mots et durée ---
  const pied = document.querySelector<HTMLElement>('[data-compte]');
  const texteInitial = pied?.textContent ?? '';
  function compter() {
    if (!pied) return;
    const mots = vues.reduce((n, v) => n + v.editeur.state.doc.textContent.split(/\s+/).filter(Boolean).length, 0);
    pied.textContent = `${mots} mots · ${Math.max(1, Math.round(mots / 230))} min de lecture. ${texteInitial}`;
  }
  compter();

  function annoncer(t: string) {
    const z = document.querySelector<HTMLElement>('#auto-etat');
    if (z) z.textContent = t;
  }

  return vues;
}

// --- vues personnalisées ---
const el = (tag: string, props: Record<string, unknown> = {}, ...enfants: (Node | string)[]): HTMLElement => {
  const { class: c, ...reste } = props;
  const n = Object.assign(document.createElement(tag), reste);
  if (typeof c === 'string') n.className = c;
  n.append(...enfants);
  return n;
};
const champ = (props: Record<string, unknown>) => el('input', props) as HTMLInputElement;
let numero = 0;

// Image : la figure de la planche, avec légende (« Fig. ») et texte alternatif obligatoire.
const vueImage: NodeViewRenderer = ({ node, getPos, editor }) => {
  const id = `alt-${++numero}`;
  const img = el('img', { src: node.attrs.src, alt: node.attrs.alt ?? '' });
  const legende = champ({ value: node.attrs.title ?? '', placeholder: 'Légende (facultative)' });
  legende.setAttribute('aria-label', 'Légende de l’image');
  const alt = champ({ id, value: node.attrs.alt ?? '', required: true, placeholder: 'Ce que montre l’image, pour qui ne la voit pas' });
  const supprimer = el('button', { type: 'button', textContent: 'Supprimer l’image' });
  const fig = el('figure', { class: 'fig fig-ed', contentEditable: 'false' },
    img,
    el('div', { class: 'cap-ed' }, el('b', { textContent: 'Fig.' }), legende),
    el('div', { class: 'alt-ed' }, el('label', { htmlFor: id }, 'Texte alternatif (obligatoire)', alt)),
    el('div', { class: 'opts-l' }, supprimer));
  const maj = (attrs: Record<string, string>) => {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (pos === undefined) return;
    editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { ...editor.view.state.doc.nodeAt(pos)?.attrs, ...attrs }));
  };
  legende.addEventListener('change', () => maj({ title: legende.value.trim() }));
  alt.addEventListener('change', () => maj({ alt: alt.value.trim() }));
  alt.classList.toggle('manque', !alt.value.trim());
  alt.addEventListener('input', () => alt.classList.toggle('manque', !alt.value.trim()));
  supprimer.addEventListener('click', () => {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (pos !== undefined) editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
  });
  return {
    dom: fig,
    stopEvent: (e) => (e.target as HTMLElement).closest?.('input, button') !== null,
    ignoreMutation: () => true,
  };
};

// Bloc de code : en-tête de la planche (langue et nom de fichier modifiables), code modifiable dessous.
const vueCode: NodeViewRenderer = ({ node, getPos, editor }) => {
  const info = champ({ value: node.attrs.language ?? '', placeholder: 'python titre="fichier.py"' });
  info.setAttribute('aria-label', 'Langue et nom du fichier (ex. : python titre="intervalle.py")');
  const code = el('code');
  const dom = el('div', { class: 'codeb pm-codeb' }, el('div', { class: 'hdc', contentEditable: 'false' }, el('span', {}, info)), el('pre', {}, code));
  info.addEventListener('change', () => {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (pos !== undefined) editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, language: info.value.trim() || null }));
  });
  return {
    dom,
    contentDOM: code,
    stopEvent: (e) => e.target === info,
    ignoreMutation: (m) => (m.target as Node) === info || info.contains(m.target as Node),
    update: (n) => { if (n.type !== node.type) return false; if (document.activeElement !== info) info.value = n.attrs.language ?? ''; return true; },
  };
};

// Bloc source (vidéo, encadré, formule, note…) : sa syntaxe, modifiable, en attendant sa version visuelle.
const vueBloc: NodeViewRenderer = ({ node, getPos, editor }) => {
  const id = `src-${++numero}`;
  const zone = el('textarea', { id, value: node.attrs.source, spellcheck: false, rows: Math.min(12, node.attrs.source.split('\n').length + 1) }) as HTMLTextAreaElement;
  const nature = el('label', { class: 'bsrc-n', htmlFor: id, textContent: natureBloc(node.attrs.source) });
  const dom = el('div', { class: 'bsrc', contentEditable: 'false' }, nature, zone);
  zone.addEventListener('change', () => {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (pos === undefined) return;
    if (!zone.value.trim()) editor.chain().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
    else editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { source: zone.value.trim() }));
  });
  zone.addEventListener('input', () => { zone.rows = Math.min(12, zone.value.split('\n').length + 1); nature.textContent = natureBloc(zone.value); });
  return { dom, stopEvent: (e) => e.target === zone, ignoreMutation: () => true };
};

const VUES = { image: vueImage, codeBlock: vueCode, blocSource: vueBloc };
export type { JSONContent };
