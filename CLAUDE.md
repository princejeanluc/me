# Site personnel de Prince Jean Luc De Nteppe

Ce fichier se place à la racine du dépôt. Claude Code le lit au début de chaque session.

## But
Site personnel qui sert de point focal des activités professionnelles : projets, modèles, contenus, démarche, CV, contact.
Data science au centre ; domaines autour : Dev, DevOps, UX, Actuariat, Graphisme.

## Référence visuelle
- La maquette validée se trouve dans `design/maquette/` (index.html, styles.css, app.js, assets/).
  Ouvrir `design/maquette/index.html` dans un navigateur pour voir chaque écran (barre du haut : choix de l'écran, bureau ou mobile).
- Reprendre fidèlement la maquette : couleurs, typographies, espacements, composants. Ne pas « améliorer » le style sans demande.
- Charte : bleu nuit #0B1F3A, crème #FCECDE, orchidée #CC79CD (petits textes : #8A3B8E), papier #F5F7FA, encre #1A1A1A, graphite #32302D.
- Titres : Space Grotesk. Texte : Crimson Text.
- Idée directrice : planche d'architecte (grille de traçage, calques translucides, hachures, cartouche en pied de page).
- Interdits : dégradés en fond (sauf le logo), cartes arrondies avec ombres, emoji en icônes, mise en page « template ». Angles droits (2 px), filets de 1 px.
- Nom affiché partout : « Prince Jean Luc De Nteppe ».

## Pile technique
- Astro (TypeScript), adaptateur `@astrojs/node` en mode standalone (le serveur sert les CV privés et le formulaire de contact).
- Contenu : base SQLite du site (dans le volume Docker), éditée depuis l'espace privé sur mesure (/admin). Fichiers dans Garage (S3 auto-hébergé).
  Types de pages : projet, article, modèle, média, page simple. Les tags principaux = les six domaines.
- CSS : fichiers CSS simples avec variables, repris de `design/maquette/styles.css`. Pas de Tailwind.
- Recherche : Pagefind. Statistiques : Umami auto-hébergé. Commentaires : maison (SQLite), relus avant publication. E-mails : Gmail (mot de passe d'application).
- CV par offre : routes serveur Astro + SQLite, PDF dans un volume Docker hors du dépôt.
- Polices auto-hébergées via Fontsource. Détail et justification : `docs/choix-techniques.md`.

## Hébergement et déploiement
- VPS de la propriétaire, Docker. Traefik est DÉJÀ le reverse proxy : chaque conteneur est exposé par des labels Traefik, sur le réseau Docker de Traefik. Ne pas ajouter d'autre proxy.
- Domaine : princejeanluc.work (Cloudflare, proxy, SSL « Full (strict) »). Sous-domaines : apex + www (site), preview (branche develop), stats (Umami), jk (Jenkins, derrière Cloudflare Access).
- Reprendre le style des labels du conteneur tldraw existant (entrypoint, certresolver, réseau).
- Jenkins (déjà en conteneur sur le VPS) : webhook GitHub sur `main` → `npm ci` → `npm run build` → tests → build de l'image Docker → redémarrage du conteneur `site`.
- Jenkins n'est pas exposé publiquement : derrière Cloudflare Access.
- Secrets (SMTP, clés S3, compte admin, etc.) uniquement dans les credentials Jenkins (« Secret text »), injectés au déploiement ; jamais dans le dépôt ni dans un fichier sur le VPS.

## Fidélité à la maquette (obligatoire)
- Tokens : `src/styles/tokens.css`, extraits de `design/maquette/styles.css`. Aucune valeur de couleur, police ou espacement en dur ailleurs.
- Correspondance classes de la maquette → composants Astro tenue dans `docs/composants.md`.
- `npm run compare` : Playwright photographie l'écran de la maquette (`design/maquette/index.html#<écran>`) et la page Astro à 390 et 1440 px, et produit un diff dans `compare/`. Après chaque écran, lancer le script, REGARDER les images produites et corriger jusqu'à passer sous le seuil.
- Écran terminé = conforme à 390 et 1440 px, comparaison OK, accessibilité AA, validé par la propriétaire.

## Règles de travail
- Une étape de la feuille de route par session. Commencer en mode plan, attendre validation avant d'écrire du code.
- Petits commits clairs, en français, un par sous-tâche.
- Après chaque écran intégré : vérifier à 390 px et à 1440 px, et comparer à la maquette.
- Accessibilité : contrastes AA, focus visibles, cibles 44 px, textes alternatifs.
- Ne jamais committer de secrets ni de CV privés (les CV par offre vivent hors du dépôt, sur le VPS).
