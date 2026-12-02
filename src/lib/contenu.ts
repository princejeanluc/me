import { getCollection } from 'astro:content';

export const fmtDate = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

export async function projetsPublies() {
  return (await getCollection('projets', (p) => !p.data.brouillon)).sort((a, b) => b.data.annee - a.data.annee || a.data.ordre - b.data.ordre);
}
export async function articlesPublies() {
  return (await getCollection('articles', (a) => !a.data.brouillon)).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
export async function modeles() {
  return getCollection('modeles');
}
