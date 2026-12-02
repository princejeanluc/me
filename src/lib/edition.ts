import { getDb } from './db';
import { NOMS_DOMAINES } from '../data/domaines';
import { SCHEMAS, type TypePage } from './schemas';

// Lecture et écriture du contenu depuis l'espace privé.

export const LIBELLES: Record<TypePage, string> = { projet: 'Projet', article: 'Article', modele: 'Modèle' };
export const ADRESSES: Record<TypePage, string> = { projet: '/projets/', article: '/contenus/', modele: '/modeles#' };
export const estType = (t: unknown): t is TypePage => typeof t === 'string' && t in SCHEMAS;

// Blocs du gabarit « Projet » (maquette, écran Éditeur). Ils deviennent les titres H2 de la page publique.
export const BLOCS_PROJET = ['Problème abordé', 'Démarche', 'Solution proposée', 'Résultat', 'Ce que j’ai appris'] as const;

export interface Page {
  type: TypePage;
  slug: string;
  titre: string;
  statut: 'publie' | 'brouillon';
  donnees: Record<string, any>;
  corps: string;
  modifie: string;
}

interface Ligne { type: TypePage; slug: string; titre: string; statut: 'publie' | 'brouillon'; donnees: string; corps: string; modifie: string }
const versPage = (l: Ligne): Page => ({ ...l, donnees: JSON.parse(l.donnees) });

export function lirePage(type: TypePage, slug: string): Page | null {
  const l = getDb().prepare('SELECT * FROM pages WHERE type = ? AND slug = ?').get(type, slug) as Ligne | undefined;
  return l ? versPage(l) : null;
}

export function listerPages(): Page[] {
  return (getDb().prepare('SELECT * FROM pages ORDER BY modifie DESC, titre').all() as unknown as Ligne[]).map(versPage);
}

export function slugifier(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

// --- corps des projets : blocs ↔ Markdown ---
export function decouperBlocs(corps: string): string[] {
  const blocs = BLOCS_PROJET.map(() => '');
  const parties = corps.split(/^## +(.+)$/m);
  if (parties[0].trim()) blocs[0] = parties[0].trim(); // texte avant le premier titre
  for (let i = 1; i < parties.length; i += 2) {
    const titre = parties[i].trim().replace(/'/g, '’');
    const n = BLOCS_PROJET.findIndex((b) => b === titre);
    const texte = parties[i + 1]?.trim() ?? '';
    if (n >= 0) blocs[n] = [blocs[n], texte].filter(Boolean).join('\n\n');
    else blocs[1] = [blocs[1], `## ${parties[i].trim()}\n\n${texte}`].filter(Boolean).join('\n\n');
  }
  return blocs;
}

export function assemblerBlocs(blocs: string[]): string {
  return BLOCS_PROJET.map((titre, i) => (blocs[i]?.trim() ? `## ${titre}\n\n${blocs[i].trim()}` : '')).filter(Boolean).join('\n\n');
}

// Premier paragraphe d'un bloc, en texte brut, pour les cartes de l'accueil.
export function premierParagraphe(md: string, max = 260): string | undefined {
  const para = md.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith('<') && !p.startsWith('#') && !p.startsWith('!['));
  if (!para) return undefined;
  const brut = para.replace(/^>\s?/gm, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  if (brut.length <= max) return brut;
  const coupe = brut.slice(0, max);
  const fin = Math.max(coupe.lastIndexOf('. '), coupe.lastIndexOf(' '));
  return coupe.slice(0, fin > 80 ? fin + 1 : max).trim() + '…';
}

// Images Markdown sans texte alternatif : refusées à l'enregistrement.
export function imagesSansAlt(md: string): number {
  return [...md.matchAll(/!\[([^\]]*)\]\(/g)].filter((m) => !m[1].trim() || m[1].trim() === 'Décrire l’image ici').length;
}

// --- enregistrement ---
export type Resultat = { ok: true; slug: string } | { ok: false; erreurs: string[] };

export function enregistrerPage(e: { type: TypePage; ancienSlug?: string; slug: string; statut: 'publie' | 'brouillon'; donnees: unknown; corps: string }): Resultat {
  const erreurs: string[] = [];
  const parse = SCHEMAS[e.type].safeParse(e.donnees);
  if (!parse.success) {
    for (const i of parse.error.issues) erreurs.push(messageChamp(String(i.path[0] ?? ''), i.message));
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug)) erreurs.push('Adresse : lettres minuscules, chiffres et tirets uniquement.');
  const n = imagesSansAlt(e.corps);
  if (n) erreurs.push(`${n} image${n > 1 ? 's' : ''} sans texte alternatif : décrivez chaque image entre les crochets ![…](…).`);
  const d = getDb();
  if (e.slug !== e.ancienSlug && d.prepare('SELECT 1 FROM pages WHERE type = ? AND slug = ?').get(e.type, e.slug)) {
    erreurs.push(`Adresse déjà utilisée par un autre ${LIBELLES[e.type].toLowerCase()}.`);
  }
  if (erreurs.length || !parse.success) return { ok: false, erreurs };

  const donnees = parse.data as Record<string, any>;
  d.exec('BEGIN');
  try {
    if (e.ancienSlug) {
      d.prepare("UPDATE pages SET slug = ?, titre = ?, statut = ?, donnees = ?, corps = ?, modifie = datetime('now') WHERE type = ? AND slug = ?")
        .run(e.slug, donnees.titre, e.statut, JSON.stringify(donnees), e.corps, e.type, e.ancienSlug);
      if (e.slug !== e.ancienSlug) {
        // Les commentaires et réactions suivent la page quand son adresse change.
        d.prepare('UPDATE commentaires SET slug = ? WHERE type = ? AND slug = ?').run(e.slug, e.type, e.ancienSlug);
        d.prepare('UPDATE OR IGNORE reactions SET slug = ? WHERE type = ? AND slug = ?').run(e.slug, e.type, e.ancienSlug);
      }
    } else {
      d.prepare('INSERT INTO pages (type, slug, titre, statut, donnees, corps) VALUES (?, ?, ?, ?, ?, ?)')
        .run(e.type, e.slug, donnees.titre, e.statut, JSON.stringify(donnees), e.corps);
    }
    const ins = d.prepare('INSERT OR IGNORE INTO tags (nom) VALUES (?)');
    for (const t of donnees.tags ?? []) ins.run(t);
    d.exec('COMMIT');
  } catch (err) {
    d.exec('ROLLBACK');
    throw err;
  }
  return { ok: true, slug: e.slug };
}

export function supprimerPage(type: TypePage, slug: string): void {
  const d = getDb();
  d.prepare('DELETE FROM pages WHERE type = ? AND slug = ?').run(type, slug);
  d.prepare('DELETE FROM commentaires WHERE type = ? AND slug = ?').run(type, slug);
  d.prepare('DELETE FROM reactions WHERE type = ? AND slug = ?').run(type, slug);
}

const NOMS_CHAMPS: Record<string, string> = {
  titre: 'Titre', resume: 'Résumé', chapo: 'Chapô', domaines: 'Tags principaux', domaine: 'Tag principal', annee: 'Année',
  couverture: 'Image de couverture', date: 'Date', duree: 'Durée', utilite: 'Utilité', besoin: 'Type de besoin', projet: 'Projet lié', type: 'Format',
};
function messageChamp(champ: string, message: string): string {
  const nom = NOMS_CHAMPS[champ] ?? champ;
  if (champ === 'domaines') return 'Tags : choisissez au moins un des six domaines (DataScience, Dev, DevOps, UX, Actuariat, Graphisme).';
  if (champ === 'domaine') return 'Tags : choisissez exactement un des six domaines comme tag principal.';
  if (champ === 'couverture') return 'Image de couverture : ajoutez une image.';
  return `${nom} : à renseigner.${message && !/required|expected/i.test(message) ? ` (${message})` : ''}`;
}

// --- tags ---
export const estDomaine = (t: string) => (NOMS_DOMAINES as readonly string[]).includes(t);

export function compterTags(): { nom: string; n: number; domaine: boolean }[] {
  const compte = new Map<string, number>();
  for (const nom of NOMS_DOMAINES) compte.set(nom, 0);
  for (const { nom } of getDb().prepare('SELECT nom FROM tags ORDER BY nom COLLATE NOCASE').all() as { nom: string }[]) if (!compte.has(nom)) compte.set(nom, 0);
  for (const p of listerPages()) {
    const tags = [...(p.donnees.domaines ?? []), ...(p.donnees.domaine ? [p.donnees.domaine] : []), ...(p.donnees.tags ?? [])];
    for (const t of new Set<string>(tags)) compte.set(t, (compte.get(t) ?? 0) + 1);
  }
  return [...compte].map(([nom, n]) => ({ nom, n, domaine: estDomaine(nom) }));
}

export function ajouterTag(nom: string): string | null {
  const propre = nom.trim().replace(/\s+/g, ' ').slice(0, 40);
  if (!propre) return 'Nom de tag vide.';
  if (estDomaine(propre)) return 'Ce tag est déjà un des six domaines.';
  getDb().prepare('INSERT OR IGNORE INTO tags (nom) VALUES (?)').run(propre);
  return null;
}

export function supprimerTag(nom: string): void {
  getDb().prepare('DELETE FROM tags WHERE nom = ?').run(nom);
}
