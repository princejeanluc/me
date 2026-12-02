import { getDb } from './db';
import { SCHEMAS, type Article, type Modele, type Projet, type TypePage } from './schemas';

// Accès au contenu publié. Les objets gardent la forme { id, data, body } des anciennes
// collections Astro, pour que les gabarits de page restent inchangés.
export interface Entree<T> { id: string; data: T; body: string }

export const fmtDate = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

interface Ligne { slug: string; donnees: string; corps: string }

// Chaque fiche repasse par son schéma : valeurs par défaut (tags…) et dates typées,
// y compris pour les fiches enregistrées avant l'ajout d'un champ.
function publies<T>(type: TypePage): Entree<T>[] {
  const lire = (b: unknown) => SCHEMAS[type].parse(b) as T;
  const lignes = getDb()
    .prepare("SELECT slug, donnees, corps FROM pages WHERE type = ? AND statut = 'publie'")
    .all(type) as unknown as Ligne[];
  return lignes.map((l) => ({ id: l.slug, data: lire(JSON.parse(l.donnees)), body: l.corps }));
}

export function projetsPublies(): Entree<Projet>[] {
  return publies<Projet>('projet').sort((a, b) => b.data.annee - a.data.annee || a.data.ordre - b.data.ordre);
}
export function projetsEnAvant(n = 5): Entree<Projet>[] {
  return projetsPublies().filter((p) => p.data.enAvant).sort((a, b) => a.data.ordre - b.data.ordre).slice(0, n);
}
export function articlesPublies(): Entree<Article>[] {
  return publies<Article>('article').sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
export function modeles(): Entree<Modele>[] {
  return publies<Modele>('modele').sort((a, b) => a.id.localeCompare(b.id));
}
