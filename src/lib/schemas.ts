import { z } from 'astro/zod';
import { NOMS_DOMAINES } from '../data/domaines';

// Champs de chaque type de page. Servent à l'import initial et, à l'étape 5b, à l'éditeur.
const domaine = z.enum(NOMS_DOMAINES);
// Champs communs : tags secondaires (Python, NLP…) et description pour les moteurs de recherche.
const communs = {
  tags: z.array(z.string()).default([]),
  description: z.string().optional(),
};

export const schemaProjet = z.object({
  titre: z.string().min(1),
  resume: z.string().min(1),
  domaines: z.array(domaine).min(1),
  annee: z.number(),
  couverture: z.string(),
  cadre: z.string().optional(),
  periode: z.string().optional(),
  probleme: z.string().optional(),
  solution: z.string().optional(),
  resultat: z.string().optional(),
  liens: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
  enAvant: z.boolean().default(false),
  ordre: z.number().default(100),
  commentaires: z.boolean().default(false), // la page projet de la maquette n'a pas de commentaires : à ouvrir projet par projet
  ...communs,
});

export const schemaArticle = z.object({
  titre: z.string().min(1),
  chapo: z.string().min(1),
  date: z.coerce.date(),
  type: z.enum(['Article', 'Vidéo YouTube', 'Vidéo TikTok']).default('Article'),
  duree: z.string(),
  domaine,
  lien: z.string().optional(),
  couverture: z.string().optional(), // en-tête de l'article et aperçu LinkedIn
  projetLie: z.string().optional(), // identifiant d'un projet : bandeau « La suite » en bas de l'article
  commentaires: z.boolean().default(true),
  ...communs,
});

export const schemaModele = z.object({
  titre: z.string().min(1),
  utilite: z.string().min(1),
  besoin: z.string(),
  domaine,
  projet: z.string(),
  ...communs,
});

export const TYPES_ARTICLE = ['Article', 'Vidéo YouTube', 'Vidéo TikTok'] as const;
export const SCHEMAS = { projet: schemaProjet, article: schemaArticle, modele: schemaModele } as const;
export type TypePage = keyof typeof SCHEMAS;
export type Projet = z.infer<typeof schemaProjet>;
export type Article = z.infer<typeof schemaArticle>;
export type Modele = z.infer<typeof schemaModele>;
