import type { APIRoute } from 'astro';
import { projetsPublies, articlesPublies, modeles } from '../lib/contenu';

// Index de recherche construit à chaque appel depuis la base (petit volume : un JSON suffit).
export const prerender = false;
export const GET: APIRoute = async () => {
  const idx = [
    ...projetsPublies().map((p) => ({ k: 'Projet', t: p.data.titre, x: p.data.resume, h: `/projets/${p.id}`, tg: [...p.data.domaines, ...p.data.tags].join(' ') })),
    ...modeles().map((m) => ({ k: 'Modèle', t: m.data.titre, x: m.data.utilite, h: '/modeles', tg: [m.data.domaine, ...m.data.tags].join(' ') })),
    ...articlesPublies().map((a) => ({ k: a.data.type, t: a.data.titre, x: a.data.chapo, h: a.data.type === 'Article' ? `/contenus/${a.id}` : a.data.lien ?? '/contenus', tg: [a.data.domaine, ...a.data.tags].join(' ') })),
    { k: 'Page', t: 'Démarche', x: 'Comprendre la douleur, planifier et prioriser, exécuter', h: '/demarche', tg: '' },
    { k: 'Page', t: 'Ma synthèse', x: 'Parcours, formation, compétences, CV', h: '/a-propos', tg: '' },
  ];
  return new Response(JSON.stringify(idx), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
};
