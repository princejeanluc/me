# Services de l'étape 7 : e-mail, anti-robot, statistiques

Tout est gratuit. Les valeurs secrètes vont **uniquement** dans Jenkins, en credentials « Secret text »
(Jenkins → Administrer Jenkins → Credentials → System → Global credentials → Add Credentials → Kind : *Secret text*).
L'**ID** de chaque credential doit être exactement celui indiqué ci-dessous.

Les commentaires n'ont besoin d'aucun réglage : ils sont gardés dans la base du site et se modèrent dans l'espace privé.

---

## 1. E-mail : Gmail avec un mot de passe d'application

Le formulaire de contact, les alertes de commentaires et les alertes d'ouverture de CV partent de votre compte Gmail vers votre propre boîte.

1. Ouvrez https://myaccount.google.com/security et vérifiez que la **validation en deux étapes** est activée (obligatoire pour l'étape suivante).
2. Ouvrez https://myaccount.google.com/apppasswords, donnez le nom `site princejeanluc`, puis cliquez sur **Créer**.
3. Google affiche un code de **16 lettres** en 4 groupes. Copiez-le (les espaces ne gênent pas).
4. Créez dans Jenkins :

| ID | Valeur |
|---|---|
| `site-smtp-user` | votre adresse Gmail complète |
| `site-smtp-password` | le code de 16 lettres |

## 2. Anti-robot : Cloudflare Turnstile

1. Tableau de bord Cloudflare → **Turnstile** (menu de gauche) → **Add widget**.
2. Nom : `site`. Hostname : `princejeanluc.work`. Mode : **Managed**. Créez.
3. Cloudflare affiche deux clés. Créez dans Jenkins :

| ID | Valeur |
|---|---|
| `site-turnstile-site-key` | la **Site Key** (publique) |
| `site-turnstile-secret-key` | la **Secret Key** |

## 3. Statistiques : Umami (stats.princejeanluc.work)

### 3a. Avant le premier déploiement

1. Sur le VPS : `sudo mkdir -p /opt/site-jln/umami/db`
2. Dans Cloudflare → DNS : ajoutez un enregistrement **A** `stats` vers l'adresse IP du VPS, proxy activé (nuage orange), comme `jk`.
3. Sur le VPS, générez deux valeurs aléatoires (lancez la commande deux fois) : `openssl rand -hex 32`
4. Créez dans Jenkins :

| ID | Valeur |
|---|---|
| `umami-app-secret` | la 1re valeur générée |
| `umami-db-password` | la 2e valeur générée |
| `site-umami-user` | `a-definir` (provisoire) |
| `site-umami-password` | `a-definir` (provisoire) |
| `site-umami-website-id` | `a-definir` (provisoire) |

5. Lancez le pipeline.

### 3b. Configurer Umami

1. Ouvrez https://stats.princejeanluc.work et connectez-vous avec `admin` / `umami` (compte par défaut).
2. **Changez tout de suite le mot de passe** : Paramètres → Profil → Changer le mot de passe.
3. Paramètres → Sites web → **Ajouter un site** : nom `princejeanluc.work`, domaine `princejeanluc.work`.
4. Ouvrez le site créé : copiez son **ID de site** (format `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
5. Dans Jenkins, remplacez les trois valeurs provisoires (Update sur chaque credential) :

| ID | Valeur |
|---|---|
| `site-umami-user` | `admin` |
| `site-umami-password` | le nouveau mot de passe choisi à l'étape 2 |
| `site-umami-website-id` | l'ID de site copié |

6. Relancez le pipeline.

> N'activez pas la double authentification sur ce compte Umami : le tableau de bord du site ne pourrait plus lire les chiffres.
> Umami reste protégé par son mot de passe ; vous pouvez aussi le placer derrière Cloudflare Access comme Jenkins,
> **en excluant** le chemin `/script.js` et `/api/send` (les visiteurs du site en ont besoin).

## 4. Vérifier

Sur le VPS :

```
docker exec -it site-jln node outils/verifier.mjs --email
```

Chaque ligne doit être ✓. Un e-mail de test arrive dans votre boîte.
Puis : envoyez-vous un message depuis la page Contact, et ouvrez le tableau de bord de l'espace privé.
Les statistiques apparaissent quelques minutes après les premières visites.
