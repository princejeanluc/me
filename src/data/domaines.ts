// Les six domaines : tags principaux. Positions = constellation de l'accueil (viewBox 600×430).
export const DOMAINES = [
  { nom: 'DataScience', slug: 'datascience', x: 300, y: 212, r: 84, plein: false, texte: 'Le centre : modéliser, prévoir, rendre lisible.' },
  { nom: 'Dev', slug: 'dev', x: 452, y: 78, r: 52, plein: true, texte: 'Construire les applications qui portent les modèles.' },
  { nom: 'UX', slug: 'ux', x: 128, y: 92, r: 44, plein: false, texte: 'Partir de la douleur réelle de l’utilisateur.' },
  { nom: 'Actuariat', slug: 'actuariat', x: 540, y: 236, r: 40, plein: true, texte: 'Mesurer et tarifer le risque.' },
  { nom: 'DevOps', slug: 'devops', x: 116, y: 318, r: 50, plein: true, texte: 'Livrer, surveiller, recommencer.' },
  { nom: 'Graphisme', slug: 'graphisme', x: 430, y: 366, r: 48, plein: false, texte: 'Donner une forme claire aux idées.' },
] as const;

export const NOMS_DOMAINES = DOMAINES.map((d) => d.nom) as [string, ...string[]];
