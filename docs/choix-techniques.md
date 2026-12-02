# Choix techniques du site princejeanluc.work

À placer dans le dépôt sous `docs/choix-techniques.md`. Chaque choix donne les options étudiées, la recommandation et la raison.

## En bref

| Besoin | Recommandation | Alternatives écartées |
|---|---|---|
| Framework | **Astro** (HTML/CSS d'abord, serveur Node) | Next.js, Hugo, WordPress |
| Espace privé (projets, articles…) | **Keystatic**, contenu dans Git | Decap CMS, Directus, Strapi |
| CV par offre | **Routes serveur Astro + SQLite** | Tout mettre dans le CMS |
| Style | **CSS de la maquette, repris tel quel** | Tailwind, kit d'UI |
| Recherche | **Pagefind** | Algolia, recherche maison |
| Statistiques | **Umami**, auto-hébergé | Plausible, Google Analytics |
| Commentaires | **Maison** (SQLite du site), relus avant publication | Remark42, Giscus, Disqus |
| Formulaire de contact | **Route serveur + SMTP + Cloudflare Turnstile** | Formspree |
| Hébergement | **Votre VPS, Docker, Traefik, Cloudflare** | Netlify, Vercel |
| Déploiement | **Votre Jenkins** | GitHub Actions |

## 1. Framework : Astro
- **Pourquoi** : la maquette est déjà du HTML et du CSS simples. Astro écrit des pages en HTML presque identique, donc le portage est quasi 1:1, ce qui est la meilleure garantie de fidélité. Par défaut il n'envoie aucun JavaScript au navigateur, ce qui donne un site très rapide. Seuls le carrousel, les filtres et la recherche deviennent de petits « îlots » interactifs.
- Ses **collections de contenu** typées correspondent exactement à vos types de pages : projet, article, modèle, média, page.
- L'**adaptateur Node** ajoute un petit serveur. On en a besoin pour les CV privés, le formulaire de contact et l'espace privé.
- **Next.js** est écarté : React partout, plus lourd et plus complexe pour un site de contenu. **Hugo** est très rapide mais ses gabarits Go sont moins agréables, et l'espace privé est plus difficile à brancher. **WordPress** rend un thème fidèle difficile à obtenir, et demande une maintenance de sécurité permanente.

## 2. Espace privé : Keystatic
- C'est une interface d'édition (/keystatic) qui enregistre chaque projet ou article comme un fichier dans le dépôt GitHub. Ce commit déclenche Jenkins, qui redéploie le site : c'est ce qui permet au site de « s'adapter tout seul » quand vous ajoutez un projet.
- Il n'y a pas de base de données à gérer ni à sauvegarder, et l'historique Git sert de versionnement.
- **On commence en mode local** : vous éditez sur votre PC, puis vous poussez. On passe ensuite en **mode GitHub** pour publier depuis le site en ligne, même depuis un téléphone.
- **Decap CMS** fonctionne sur le même principe mais il est plus ancien et moins bien typé. **Directus et Strapi** reposent sur une base de données : c'est plus de maintenance, et ils ne servent que si le contenu devient très dynamique.

## 3. CV par offre : serveur Astro + SQLite
- Les PDF sont stockés **hors du dépôt**, dans un volume Docker du VPS, pour qu'ils ne finissent jamais sur GitHub.
- Un petit fichier SQLite garde pour chaque CV le jeton, l'entreprise, le poste, la date d'expiration et le nombre d'ouvertures.
- La page `/cv/<jeton>` est servie par le serveur. Elle est marquée `noindex` et refuse les liens expirés.
- L'écran « Admin · CV » est une page Astro protégée par Cloudflare Access (votre e-mail uniquement).
- Le **CV général** est un simple fichier publié depuis Keystatic.

## 4. Style : le CSS de la maquette
- `styles.css` de la maquette est découpé en `tokens.css` (couleurs, polices, espacements) et en un fichier CSS par composant. Les valeurs sont copiées, pas réinterprétées.
- **Tailwind est écarté** : il obligerait à retraduire chaque règle, et c'est là que la fidélité se perd.
- Les polices Space Grotesk et Crimson Text sont auto-hébergées (Fontsource), pour avoir le même rendu partout et ne rien charger chez Google.

## 5. Recherche : Pagefind
- Pagefind construit un index au moment de la compilation. La recherche se fait ensuite dans le navigateur, sans serveur ni service payant, et elle fonctionne en français.

## 6. Statistiques : Umami
- Il tourne dans un conteneur avec Postgres, sur `stats.princejeanluc.work`.
- Il ne pose pas de cookies, donc aucun bandeau de consentement n'est nécessaire.
- Il fournit vues, provenance et pages les plus lues.
- Plus tard, le tableau de bord de l'espace privé pourra lire son API pour reproduire l'écran de la maquette.

## 7. Commentaires : maison (révisé à l'étape 7)
- **Giscus oblige à avoir un compte GitHub** : c'est un frein pour un recruteur ou un follower non technique.
- Remark42 était prévu, mais il ne sait pas faire relire un commentaire avant publication et son widget ne peut pas reprendre le style de la maquette.
- Les commentaires et réactions vivent donc dans la base SQLite du site : formulaire Nom, E-mail, Commentaire comme la maquette, relecture avant publication, et écran « Commentaires » de l'espace privé (approuver, répondre, rejeter). Aucun conteneur en plus.

## 8. Contact
- Une route serveur Astro envoie l'e-mail par SMTP avec le compte Gmail de la propriétaire et un mot de passe d'application : gratuit, environ 500 e-mails par jour, et les messages arrivent dans sa propre boîte (pas de spam). Chaque message est aussi gardé dans la base.
- Cloudflare Turnstile (gratuit et sans casse-tête) bloque le spam, avec un champ piège en complément.

## 9. Hébergement : VPS + Traefik + Cloudflare
- Les sous-domaines prévus, chacun étant un conteneur déclaré par des labels Traefik :
  - `princejeanluc.work` et `www` : le site (www redirige vers le domaine nu)
  - `preview.princejeanluc.work` : la branche `develop`, pour relire avant de publier
  - `stats.princejeanluc.work` : Umami
  - `jk.princejeanluc.work` : Jenkins, derrière Cloudflare Access
- Cloudflare est en proxy, en mode SSL « Full (strict) ». Les certificats viennent du résolveur Traefik déjà en place.

## 10. Déploiement : Jenkins
- Le cycle : push sur `main` (ou publication Keystatic), webhook GitHub vers Jenkins, `npm ci`, build, tests (dont la comparaison visuelle), image Docker, puis `docker compose up -d site`.
- Une branche `develop` déploie de la même façon sur `preview`.
- **Point à régler** : si Jenkins est derrière Cloudflare Access, le webhook GitHub doit passer. On crée pour cela une règle de contournement limitée au chemin `/github-webhook/`, ou à défaut on interroge GitHub toutes les minutes.

## Pourquoi Astro plutôt que Next.js ? Et pourquoi pas un backend séparé ?

**Next.js n'est pas « meilleur » dans l'absolu : il est meilleur pour un autre type de produit.**

| | Astro | Next.js |
|---|---|---|
| Conçu pour | Sites de contenu (portfolio, blog, documentation) | Applications web (comptes, tableaux de bord, beaucoup d'état) |
| JavaScript envoyé | Aucun par défaut, îlots ciblés | React sur toutes les pages |
| Fidélité à la maquette HTML/CSS | Portage presque 1:1 | Tout réécrire en JSX, faisable |
| Contenu Markdown + CMS Git | Natif (collections) | Possible, à assembler |
| Serveur (CV privés, contact) | Adaptateur Node | Natif (routes API, server actions) |
| Complexité / mémoire | Faible | Plus élevée (RSC, cache, hydratation) |
| Valeur de CV | Bonne | Très demandée sur le marché |

Next.js serait le bon choix si : 1) le site doit devenir une application avec comptes followers, tableaux de bord interactifs ou abonnements payants ; 2) vous voulez que le site lui-même démontre votre maîtrise de React/Next.js à des recruteurs.

**Backend séparé.** Avec Astro, le serveur Node joue déjà le rôle de backend léger : CV par jeton, contact, lecture des stats. Un backend séparé (FastAPI, NestJS…) ajoute un second service, de l'authentification entre les deux, du CORS et deux déploiements. Ce n'est utile qu'avec plusieurs clients (une application mobile) ou une vraie logique métier.

**Le cas où un backend séparé a tout son sens chez vous : les démos de modèles.** Une API **Python (FastAPI)** dans son propre conteneur, sur `api.princejeanluc.work`, qui fait tourner vos modèles en direct depuis la page « Modèles » (par exemple un mini Posa). C'est votre métier de data scientist rendu visible. Ce service s'ajoute plus tard sans rien changer au site.

**Recommandation** : Astro aujourd'hui (front + backend léger intégré), puis une API FastAPI séparée pour les démos de modèles quand vous serez prêt.

## Votre VPS (état au 2 déc. 2026)
- 8 Go de RAM, 144 Go de disque (environ 25 % utilisés), Docker Compose, secrets dans les credentials Jenkins.
- Traefik v3.6.1 (443 publié, 8085 → 8080 publié). Tournent : excalidraw (+ postgres, room, storage), tldraw, phpMyAdmin, MariaDB.
- Arrêtés : Jenkins, Posa (front, mcp, scraper, worker), Prometheus, Grafana.
- Budget mémoire estimé pour le site : site Astro environ 150 Mo, Umami + Postgres environ 300 Mo, Jenkins 1 à 2 Go pendant un build. Ça tient largement dans 8 Go.

## Comment Claude Code reproduit fidèlement la maquette

1. **La maquette sert de source de vérité dans le dépôt** (`design/maquette/`). Claude lit le HTML et le CSS eux-mêmes, pas une image : il récupère les valeurs exactes (couleurs, tailles, marges, grilles).
2. **La première étape extrait les tokens** dans `src/styles/tokens.css`. Toute valeur utilisée ensuite doit venir de là.
3. **Une table de correspondance relie chaque classe de la maquette à son composant Astro** (par exemple `.hd` → `Header.astro`, `.cart` → `Cartouche.astro`, `.trio` → `SeeNow.astro`). Claude la tient à jour dans `docs/composants.md`.
4. **La comparaison visuelle est automatique** : un script Playwright (`npm run compare`) photographie chaque écran de la maquette et la page Astro correspondante, à 390 px et à 1440 px, puis produit une image des différences.
   - Claude Code sait lire des images. Après chaque écran, il lance le script, regarde les captures et corrige jusqu'à ce que l'écart soit sous le seuil fixé.
   - Le même script tourne dans Jenkins : un écart trop grand bloque le déploiement.
5. **En option, le serveur MCP Playwright** dans VS Code permet à Claude d'ouvrir lui-même `localhost`, de naviguer et de cliquer pour vérifier les interactions (carrousel, filtres, formulaires).
6. **Un écran est terminé** quand il est conforme à la maquette à 390 et 1440 px, que la comparaison passe, qu'il respecte l'accessibilité AA et qu'il a été validé par vous.
