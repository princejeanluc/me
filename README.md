# princejeanluc.work

Site personnel de Prince Jean Luc De Nteppe. Astro + serveur Node, déployé sur le VPS (Docker, Traefik, Cloudflare) par Jenkins.

## Démarrer en local
```bash
npm install
npx playwright install chromium   # une fois, pour la comparaison visuelle
npm run dev                       # http://localhost:4321
```

## Vérifier la fidélité à la maquette
```bash
npm run build && npm run compare  # captures + diff dans compare/
```
La maquette de référence est `design/maquette/index.html` (à ouvrir dans un navigateur).

## Ajouter un projet
Créer un fichier dans `src/content/projets/` (copier `posa.md`), puis pousser sur `main` : Jenkins reconstruit et redéploie.
L'espace privé (Keystatic) arrive à l'étape 5.

## Déployer à la main (secours)
```bash
docker compose -p site-jln up -d --build
```

Voir `CLAUDE.md` (règles pour Claude Code) et `docs/choix-techniques.md`.
