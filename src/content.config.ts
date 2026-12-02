import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { NOMS_DOMAINES } from './data/domaines';

const domaine = z.enum(NOMS_DOMAINES);

// Gabarit « Projet » : le corps Markdown suit Problème / Démarche / Solution / Résultat / Ce que j'ai appris.
const projets = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projets' }),
  schema: z.object({
    titre: z.string(),
    resume: z.string(),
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
    brouillon: z.boolean().default(false),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    titre: z.string(),
    chapo: z.string(),
    date: z.coerce.date(),
    type: z.enum(['Article', 'Vidéo YouTube', 'Vidéo TikTok']).default('Article'),
    duree: z.string(),
    domaine: domaine,
    lien: z.string().optional(),
    brouillon: z.boolean().default(false),
  }),
});

const modeles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/modeles' }),
  schema: z.object({
    titre: z.string(),
    utilite: z.string(),
    besoin: z.string(),
    domaine: domaine,
    projet: z.string(),
  }),
});

export const collections = { projets, articles, modeles };
