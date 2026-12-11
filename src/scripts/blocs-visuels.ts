// Blocs visuels de la feuille : chaque bloc de la planche s'affiche avec l'allure du site et ses réglages.
// Le texte enregistré ne change pas de forme : chaque réglage réécrit la directive (::video{…}, :::encadre…).
import type { NodeViewRenderer, Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { attr, avecAttr, ecrireDirective, lireDirective, natureBloc, type Directive } from '../lib/editeur/schema';

export interface Renvoi { page: string; genre: string; titre: string; texte?: string; image?: string }
let envoyer: (f: File) => Promise<string> = async () => { throw new Error('Envoi indisponible.'); };
let renvois: Renvoi[] = [];
export function configurerBlocs(o: { envoyer: typeof envoyer; renvois: Renvoi[] }) { envoyer = o.envoyer; renvois = o.renvois; }

// --- petits outils DOM ---
let numero = 0;
const uid = (p: string) => `${p}-${++numero}`;
function el(tag: string, props: Record<string, unknown> = {}, ...enfants: (Node | string | false | null | undefined)[]): HTMLElement {
  const { class: c, ...reste } = props;
  const n = Object.assign(document.createElement(tag), reste);
  if (typeof c === 'string') n.className = c;
  n.append(...(enfants.filter(Boolean) as (Node | string)[]));
  return n;
}
function champ(libelle: string, valeur: string, o: { long?: boolean; requis?: boolean; aide?: string; type?: string } = {}) {
  const id = uid('ch');
  const saisie = (o.long
    ? el('textarea', { id, value: valeur, rows: Math.max(2, valeur.split('\n').length) })
    : el('input', { id, value: valeur, type: o.type ?? 'text', required: !!o.requis, placeholder: o.aide ?? '' })) as HTMLInputElement | HTMLTextAreaElement;
  if (o.requis) saisie.classList.toggle('manque', !valeur.trim());
  saisie.addEventListener('input', () => { if (o.requis) saisie.classList.toggle('manque', !saisie.value.trim()); });
  return { bloc: el('label', { class: 'bv-ch', htmlFor: id }, libelle, saisie), saisie };
}
function relier(s: HTMLInputElement | HTMLTextAreaElement, f: (v: string) => void) { s.addEventListener('change', () => f(s.value)); }
const bouton = (texte: string, props: Record<string, unknown> = {}) => el('button', { type: 'button', textContent: texte, ...props }) as HTMLButtonElement;
function choixFichier(accept: string, quand: (f: File) => void) {
  const i = el('input', { type: 'file', accept, hidden: true }) as HTMLInputElement;
  i.addEventListener('change', () => { const f = i.files?.[0]; if (f) quand(f); i.value = ''; });
  return i;
}
const estEchap = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// Contexte commun : remplacer la source du bloc, ou le bloc entier.
interface Ctx { node: PMNode; editor: Editor; getPos: () => number | undefined }
const position = (getPos: unknown) => (typeof getPos === 'function' ? (getPos as () => number | undefined)() : undefined);
function ecrire(c: Ctx, source: string) {
  const pos = c.getPos();
  if (pos === undefined) return;
  c.editor.view.dispatch(c.editor.view.state.tr.setNodeMarkup(pos, undefined, { source }));
}
function remplacer(c: Ctx, contenu: object) {
  const pos = c.getPos();
  if (pos !== undefined) c.editor.chain().focus().insertContentAt({ from: pos, to: pos + c.node.nodeSize }, contenu).run();
}
function supprimer(c: Ctx) {
  const pos = c.getPos();
  if (pos !== undefined) c.editor.chain().focus().deleteRange({ from: pos, to: pos + c.node.nodeSize }).run();
}

// Barre de réglages au-dessus d'un bloc (maquette : « Réglages de l'image »).
function barre(libelle: string, ...enfants: Node[]) {
  return el('div', { class: 'opts', role: 'toolbar', ariaLabel: libelle }, ...enfants);
}
function tailles(actuelle: string, choisir: (t: string) => void) {
  const items = [['', 'Colonne'], ['large', 'Large'], ['pleine', 'Pleine page']].map(([v, l]) => {
    const b = bouton(l, { ariaPressed: String(actuelle === v) });
    b.addEventListener('click', () => choisir(v));
    return b;
  });
  return [el('span', { textContent: 'Taille' }), ...items, el('span', { class: 's' })];
}

// --- figure (image avec taille, légende et texte alternatif) ---
interface Fig { src: string; alt: string; legende: string; taille: string }
function editeurFigure(f: Fig, maj: (f: Fig) => void, retirer: () => void, numeroFig = true) {
  const img = el('img', { src: f.src || '', alt: '' }) as HTMLImageElement;
  const vide = el('div', { class: 'bv-vide', textContent: 'Aucune image : cliquez sur « Remplacer » pour en déposer une.' });
  const ecran = f.taille === 'large' ? el('div', { class: 'fig-c' }, img) : img;
  vide.hidden = !!f.src; img.hidden = !f.src;
  const leg = el('input', { value: f.legende, placeholder: 'Légende (facultative)' }) as HTMLInputElement;
  leg.setAttribute('aria-label', 'Légende de l’image');
  const alt = champ('Texte alternatif (obligatoire)', f.alt, { requis: true, aide: 'Ce que montre l’image, pour qui ne la voit pas' });
  const etat = el('small', { class: 'bv-etat', role: 'status' });
  const fichier = choixFichier('image/*', async (fi) => {
    etat.textContent = 'Envoi en cours…';
    try { const src = await envoyer(fi); etat.textContent = ''; maj({ ...f, src }); } catch (e) { etat.textContent = (e as Error).message; }
  });
  const rempl = bouton('Remplacer'); rempl.addEventListener('click', () => fichier.click());
  const suppr = bouton('Supprimer'); suppr.addEventListener('click', retirer);
  leg.addEventListener('change', () => maj({ ...f, legende: leg.value.trim() }));
  alt.saisie.addEventListener('change', () => maj({ ...f, alt: alt.saisie.value.trim() }));
  const adresse = champ('Ou adresse de l’image', f.src, { aide: '/images/…webp' });
  relier(adresse.saisie, (v) => maj({ ...f, src: v.trim() }));
  return {
    elements: [ecran, vide, el('div', { class: 'cap-ed' }, numeroFig && el('b', { textContent: 'Fig.' }), leg), el('div', { class: 'alt-ed' }, alt.bloc, adresse.bloc), etat, fichier],
    boutons: [rempl, suppr],
  };
}
const lireFigure = (d: Directive): Fig => ({ src: attr(d, 'src'), alt: attr(d, 'alt'), legende: attr(d, 'legende'), taille: attr(d, 'taille') });
const ecrireFigure = (f: Fig) => ecrireDirective({ nom: 'figure', conteneur: false, corps: '', attrs: [['src', f.src], ['alt', f.alt], ['legende', f.legende], ['taille', f.taille]] });

/** Image Markdown (taille « colonne ») : passer en Large ou Pleine page la change en ::figure. */
export const vueImage: NodeViewRenderer = ({ node, getPos, editor }) => {
  const c: Ctx = { node, editor, getPos: () => position(getPos) };
  const f: Fig = { src: node.attrs.src ?? '', alt: node.attrs.alt ?? '', legende: node.attrs.title ?? '', taille: '' };
  const maj = (n: Fig) => {
    if (n.taille) return remplacer(c, { type: 'blocSource', attrs: { source: ecrireFigure(n) } });
    const pos = c.getPos();
    if (pos !== undefined) editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: n.src, alt: n.alt, title: n.legende }));
  };
  const e = editeurFigure(f, maj, () => supprimer(c));
  const dom = el('figure', { class: 'fig fig-ed bv sel', contentEditable: 'false' }, barre('Réglages de l’image', ...tailles('', (t) => maj({ ...f, taille: t })), ...e.boutons), ...e.elements);
  return { dom, stopEvent: (ev) => !!(ev.target as HTMLElement).closest?.('input, button, textarea, select'), ignoreMutation: () => true };
};

// --- vues des blocs source, par nature ---
type Fabrique = (d: Directive, c: Ctx) => { titre?: string; corps: Node[]; boutons?: Node[] };
const majDir = (c: Ctx, d: Directive) => ecrire(c, ecrireDirective(d));
const lien = (c: Ctx, d: Directive, k: string) => (v: string) => majDir(c, avecAttr(d, k, v.trim()));

const VUES: Record<string, Fabrique> = {
  figure(d, c) {
    const f = lireFigure(d);
    const e = editeurFigure(f, (n) => (n.taille ? ecrire(c, ecrireFigure(n)) : remplacer(c, { type: 'image', attrs: { src: n.src, alt: n.alt, title: n.legende } })), () => supprimer(c));
    return { corps: [barre('Réglages de l’image', ...tailles(f.taille, (t) => (t ? ecrire(c, ecrireFigure({ ...f, taille: t })) : remplacer(c, { type: 'image', attrs: { src: f.src, alt: f.alt, title: f.legende } }))), ...e.boutons), ...e.elements] };
  },

  paire(d, c) {
    // Deux images Markdown dans le bloc : ![alt](src "légende")
    const imgs = [...d.corps.matchAll(/!\[([^\]]*)\]\(([^)\s]*)(?:\s+"([^"]*)")?\)/g)].map((m) => ({ src: m[2].replace(/^\/images\/$/, ''), alt: m[1], legende: m[3] ?? '', taille: '' }));
    while (imgs.length < 2) imgs.push({ src: '', alt: '', legende: '', taille: '' });
    const ecrirePaire = (l: Fig[]) => majDir(c, { ...d, corps: l.map((i) => `![${i.alt}](${i.src || '/images/'}${i.legende ? ` "${i.legende.replace(/"/g, '”')}"` : ''})`).join('\n\n') });
    const cases = imgs.slice(0, 2).map((f, i) => {
      const e = editeurFigure(f, (n) => { imgs[i] = n; ecrirePaire(imgs); }, () => { imgs[i] = { src: '', alt: '', legende: '', taille: '' }; ecrirePaire(imgs); });
      return el('div', { class: 'bv-case' }, ...e.elements, el('div', { class: 'opts-l' }, ...e.boutons));
    });
    return { corps: [el('div', { class: 'paire' }, ...cases)] };
  },

  video(d, c) {
    const url = attr(d, 'url'), titre = attr(d, 'titre');
    const tk = /tiktok\.com/.test(url);
    const champs = [
      champ('Lien YouTube ou TikTok', url, { requis: true, type: 'url', aide: 'https://youtu.be/…' }),
      champ('Titre', titre), champ('Série (facultatif)', attr(d, 'serie'), { aide: tk ? 'Vidéo TikTok · JLN' : 'Vidéo YouTube' }),
      champ('Durée', attr(d, 'duree'), { aide: '12 min' }), champ('Image d’écran (adresse, facultative)', attr(d, 'image'), { aide: '/images/…webp' }),
      champ('Légende (facultative)', attr(d, 'legende')),
    ];
    ['url', 'titre', 'serie', 'duree', 'image', 'legende'].forEach((k, i) => relier(champs[i].saisie, lien(c, d, k)));
    const fichier = choixFichier('image/*', async (f) => { try { majDir(c, avecAttr(d, 'image', await envoyer(f))); } catch { /* message dans l'état */ } });
    const depot = bouton('Déposer une image d’écran'); depot.addEventListener('click', () => fichier.click());
    const ecran = el('div', { class: 'ecran' }, attr(d, 'image') ? el('img', { src: attr(d, 'image'), alt: '' }) : el('span', { class: 'vt', textContent: titre || 'Titre de la vidéo' }),
      el('span', { class: 'lire', innerHTML: '<svg viewBox="0 0 26 30" aria-hidden="true"><path d="M3 2 L24 15 L3 28 Z"/></svg>' }));
    const cart = el('div', { class: `vcart${tk ? ' v' : ''}` }, el('div', { class: 'gr' }, el('small', { textContent: attr(d, 'serie') || (tk ? 'Vidéo TikTok · JLN' : 'Vidéo YouTube') }), titre || 'Titre'),
      attr(d, 'duree') && el('div', {}, el('small', { textContent: 'Durée' }), attr(d, 'duree')), el('span', { class: 'a', textContent: `Sur ${tk ? 'TikTok' : 'YouTube'} ↗` }));
    return { titre: tk ? 'Vidéo TikTok' : 'Vidéo', corps: [el('figure', { class: tk ? 'vtk' : 'vid' }, ecran, cart), el('div', { class: 'bv-champs' }, ...champs.map((x) => x.bloc), el('div', {}, depot, fichier))] };
  },

  encadre(d, c) {
    const type = attr(d, 'type') === 'attention' ? 'attention' : 'retenir';
    const choix = [['retenir', 'À retenir'], ['attention', 'Attention']].map(([v, l]) => {
      const b = bouton(l, { ariaPressed: String(type === v) });
      b.addEventListener('click', () => majDir(c, avecAttr(d, 'type', v === 'attention' ? 'attention' : '')));
      return b;
    });
    const texte = champ('Texte de l’encadré', d.corps, { long: true });
    relier(texte.saisie, (v) => majDir(c, { ...d, corps: v }));
    const etiquette = champ('Étiquette (facultative)', attr(d, 'titre'), { aide: type === 'attention' ? 'Attention' : 'À retenir' });
    relier(etiquette.saisie, lien(c, d, 'titre'));
    const boite = type === 'attention'
      ? el('aside', { class: 'enc attention' }, el('div', { class: 'hach' }), el('div', {}, el('span', { class: 'lb', textContent: attr(d, 'titre') || 'Attention' }), texte.bloc))
      : el('aside', { class: 'enc retenir' }, el('span', { class: 'lb', textContent: attr(d, 'titre') || 'À retenir' }), texte.bloc);
    return { boutons: choix, corps: [boite, etiquette.bloc] };
  },

  citation(d, c) {
    const texte = champ('Citation', d.corps, { long: true });
    relier(texte.saisie, (v) => majDir(c, { ...d, corps: v }));
    const champs = [champ('Auteur', attr(d, 'auteur')), champ('Source', attr(d, 'source')), champ('Lien de la source (facultatif)', attr(d, 'lien'), { type: 'url' })];
    ['auteur', 'source', 'lien'].forEach((k, i) => relier(champs[i].saisie, lien(c, d, k)));
    return { corps: [el('figure', { class: 'cit' }, texte.bloc), el('div', { class: 'bv-champs' }, ...champs.map((x) => x.bloc))] };
  },

  exergue(d, c) {
    const texte = champ('Phrase en exergue (*italique* = mot en orchidée)', d.corps, { long: true });
    relier(texte.saisie, (v) => majDir(c, { ...d, corps: v.replace(/\s*\n\s*/g, ' ') }));
    return { corps: [el('figure', { class: 'exergue' }, el('div', { class: 'hach' }), el('div', {}, texte.bloc, el('div', { class: 'dim' })))] };
  },

  chiffres(d, c) {
    const lignes = d.corps.split('\n').map((l) => l.match(/^\s*[-*]\s+\*\*(.+?)\*\*\s*(.*)$/)).filter((m) => m !== null).map((m) => ({ v: m![1], t: m![2] }));
    if (!lignes.length) lignes.push({ v: '', t: '' });
    const ecrireChiffres = () => majDir(c, { ...d, corps: lignes.filter((l) => l.v.trim()).map((l) => `- **${l.v.trim()}** ${l.t.trim()}`).join('\n') || '- **0** à compléter.' });
    const rangs = lignes.map((l, i) => {
      const v = champ('Chiffre', l.v, { aide: '× 4,7' }), t = champ('Ce qu’il mesure', l.t);
      relier(v.saisie, (x) => { lignes[i].v = x; ecrireChiffres(); });
      relier(t.saisie, (x) => { lignes[i].t = x; ecrireChiffres(); });
      const r = bouton('Retirer'); r.addEventListener('click', () => { lignes.splice(i, 1); ecrireChiffres(); });
      return el('div', { class: 'bv-rang' }, v.bloc, t.bloc, r);
    });
    const ajout = bouton('Ajouter un chiffre'); ajout.addEventListener('click', () => { lignes.push({ v: '0', t: 'à compléter.' }); ecrireChiffres(); });
    const apercu = el('div', { class: 'chiffres' }, ...lignes.filter((l) => l.v).map((l) => el('div', {}, el('b', { textContent: l.v }), el('span', { class: 'dim' }), el('span', { textContent: l.t }))));
    return { corps: [apercu, ...rangs, ajout] };
  },

  fichier(d, c) {
    const champs = [champ('Nom affiché', attr(d, 'nom')), champ('Poids', attr(d, 'taille'), { aide: '1,2 Mo' }), champ('Adresse du fichier', attr(d, 'url'), { requis: true })];
    ['nom', 'taille', 'url'].forEach((k, i) => relier(champs[i].saisie, lien(c, d, k)));
    const etat = el('small', { class: 'bv-etat', role: 'status' });
    const fichier = choixFichier('application/pdf', async (f) => {
      etat.textContent = 'Envoi en cours…';
      try {
        const url = await envoyer(f);
        const poids = f.size > 1e6 ? `${(f.size / 1e6).toFixed(1).replace('.', ',')} Mo` : `${Math.round(f.size / 1e3)} ko`;
        majDir(c, avecAttr(avecAttr(avecAttr(d, 'url', url), 'nom', attr(d, 'nom') || f.name.replace(/\.pdf$/i, '')), 'taille', poids));
      } catch (e) { etat.textContent = (e as Error).message; }
    });
    const depot = bouton('Déposer le PDF'); depot.addEventListener('click', () => fichier.click());
    const apercu = el('div', { class: 'fichier' });
    apercu.innerHTML = `<svg viewBox="0 0 28 34" aria-hidden="true"><path class="f1" d="M1 1 H19 L27 9 V33 H1 Z M19 1 V9 H27"/><path class="f2" d="M7 17 H21 M7 22 H21 M7 27 H15"/></svg><div><b>${estEchap(attr(d, 'nom') || 'Nom du fichier')}</b><small>PDF${attr(d, 'taille') ? ` · ${estEchap(attr(d, 'taille'))}` : ''}</small></div><span class="btn sm">Télécharger</span>`;
    return { boutons: [depot], corps: [apercu, el('div', { class: 'bv-champs' }, ...champs.map((x) => x.bloc)), etat, fichier] };
  },

  renvoi(d, c) {
    const id = uid('rv');
    const choix = el('select', { id }) as HTMLSelectElement;
    choix.append(el('option', { value: '', textContent: 'Choisir une page publiée…' }));
    for (const g of ['Projet', 'Article', 'Modèle']) {
      const groupe = el('optgroup', { label: g });
      renvois.filter((r) => r.genre === g).forEach((r) => groupe.append(el('option', { value: r.page, textContent: r.titre, selected: r.page === attr(d, 'page') })));
      if (groupe.childElementCount) choix.append(groupe);
    }
    choix.addEventListener('change', () => majDir(c, avecAttr(d, 'page', choix.value)));
    const r = renvois.find((x) => x.page === attr(d, 'page'));
    const carte = r
      ? el('div', { class: `renvoi${r.image ? '' : ' sans-im'}` }, r.image && el('div', { class: 'im' }, el('img', { src: r.image, alt: '' })),
        el('div', {}, el('small', { textContent: `${r.genre} lié` }), el('b', { textContent: r.titre }), r.texte && el('span', { textContent: r.texte })))
      : el('div', { class: 'bv-vide', textContent: attr(d, 'page') ? `Page introuvable ou non publiée : ${attr(d, 'page')}` : 'Choisissez la page à recommander.' });
    return { corps: [carte, el('label', { class: 'bv-ch', htmlFor: id }, 'Page liée', choix)] };
  },
};

/** Bloc source : vue visuelle selon sa nature (directive, formule, note), sinon sa syntaxe modifiable. */
export function vueBlocVisuel(): NodeViewRenderer {
  return ({ node, getPos, editor }) => {
    const c: Ctx = { node, editor, getPos: () => position(getPos) };
    const source: string = node.attrs.source;
    const d = lireDirective(source);
    let titre = natureBloc(source), corps: Node[] = [], boutons: Node[] = [];
    if (d && VUES[d.nom]) {
      const v = VUES[d.nom](d, c);
      titre = v.titre ?? titre; corps = v.corps; boutons = v.boutons ?? [];
    } else if (source.startsWith('$$')) {
      const tex = source.replace(/^\$\$\s*/, '').replace(/\s*\$\$$/, '');
      const zone = champ('Formule en LaTeX', tex, { long: true });
      const rendu = el('div', { class: 'formule', ariaLive: 'polite' });
      const dessiner = (t: string) => { rendu.innerHTML = katex.renderToString(t, { displayMode: true, throwOnError: false }); };
      dessiner(tex);
      zone.saisie.addEventListener('input', () => dessiner(zone.saisie.value));
      relier(zone.saisie, (v) => ecrire(c, `$$\n${v.trim()}\n$$`));
      corps = [rendu, zone.bloc];
    } else if (/^\[\^[^\]\s]+\]:/.test(source)) {
      const [, id, texte] = source.match(/^\[\^([^\]\s]+)\]:\s*([\s\S]*)$/)!;
      const zone = champ(`Texte de la note ${id}`, texte, { long: true });
      relier(zone.saisie, (v) => ecrire(c, `[^${id}]: ${v.replace(/\s*\n\s*/g, ' ').trim()}`));
      titre = `Note ${id}`;
      corps = [zone.bloc];
    } else {
      const zone = champ('Syntaxe du bloc', source, { long: true });
      relier(zone.saisie, (v) => (v.trim() ? ecrire(c, v.trim()) : supprimer(c)));
      corps = [zone.bloc];
    }
    const suppr = bouton('Supprimer le bloc'); suppr.addEventListener('click', () => supprimer(c));
    const dom = d?.nom === 'figure'
      ? el('figure', { class: 'fig fig-ed bv sel', contentEditable: 'false' }, ...corps)
      : el('div', { class: 'bv bsrc', contentEditable: 'false' }, el('div', { class: 'bv-tete' }, el('span', { class: 'bsrc-n', textContent: titre }), ...boutons, suppr), ...corps);
    return { dom, stopEvent: (ev) => !!(ev.target as HTMLElement).closest?.('input, button, textarea, select, label'), ignoreMutation: () => true };
  };
}
