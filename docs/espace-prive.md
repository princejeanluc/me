# Mise en service de l'espace privé (étape 5a)

À faire une seule fois, sur le VPS et dans Jenkins.
Comptez 20 minutes.

## Ce qui tourne après cette étape

| Conteneur    | Rôle                                               | Exposé ?                      |
|--------------|----------------------------------------------------|-------------------------------|
| `site-jln`   | Site public + espace privé `/admin`                | Oui, par Traefik              |
| `garage-jln` | Stockage des fichiers (images, PDF, CV privés)     | Non : réseau Docker interne   |

Données sur l'hôte, hors du dépôt :

- `/opt/site-jln/data/site.db` : la base (contenu, sessions).
- `/opt/site-jln/data/sauvegardes/` : une copie par jour, 14 jours gardés.
- `/opt/site-jln/garage/` : les fichiers déposés.

## 1. Créer les dossiers (VPS)

```bash
sudo mkdir -p /opt/site-jln/data /opt/site-jln/garage/meta /opt/site-jln/garage/data
sudo chown -R 1000:1000 /opt/site-jln/data   # le site tourne avec l'utilisateur node (uid 1000)
```

## 2. Générer les secrets

Sur votre PC, dans le dépôt à jour (`git pull`, puis `npm ci`) :

```bash
npm run admin:init
```

Le script demande l'e-mail et le mot de passe (12 caractères minimum). Il affiche trois valeurs
`ADMIN_…` et une clé à saisir tout de suite dans Google Authenticator (« Ajouter un code » →
« Saisir une clé de configuration », type « basé sur l'heure »). Rien n'est écrit sur le disque.

Puis, deux fois :

```bash
openssl rand -hex 32
```

## 3. Ranger les secrets dans Jenkins

Les secrets ne vivent que dans Jenkins : aucun fichier sur le VPS ni dans le dépôt. Au déploiement,
Jenkins les passe aux conteneurs et les masque dans les journaux.

Jenkins › Administrer Jenkins › Credentials › System › Global credentials › **Add Credentials**,
une fois par ligne, avec Kind = **Secret text** et l'ID exact :

| ID                          | Valeur                                                    |
|-----------------------------|-----------------------------------------------------------|
| `site-admin-email`          | `ADMIN_EMAIL` affiché par le script                       |
| `site-admin-password-hash`  | `ADMIN_PASSWORD_HASH` affiché par le script               |
| `site-admin-totp-secret`    | `ADMIN_TOTP_SECRET` affiché par le script                 |
| `garage-rpc-secret`         | première valeur `openssl`                                 |
| `garage-admin-token`        | deuxième valeur `openssl`                                 |
| `site-s3-access-key`        | `a-definir` pour l'instant (remplacé à l'étape 5)         |
| `site-s3-secret-key`        | `a-definir` pour l'instant (remplacé à l'étape 5)         |

Fermez ensuite le terminal où le script a affiché les valeurs.

## 4. Déployer

Relancez le job (ou fusionnez sur `main`). Jenkins construit et démarre `site-jln` et `garage-jln`.
Le site public et l'espace privé fonctionnent déjà. Seuls les fichiers attendent l'étape 5.

## 5. Initialiser Garage (une seule fois)

```bash
docker exec garage-jln /garage status
# Repérez l'identifiant du nœud (première colonne, ex. 563e1ac825ee3323)
docker exec garage-jln /garage layout assign -z vps -c 20G <identifiant>
docker exec garage-jln /garage layout apply --version 1

docker exec garage-jln /garage bucket create site-public
docker exec garage-jln /garage bucket create site-prive
docker exec garage-jln /garage key create site-jln
# Notez « Key ID » (GK…) et « Secret key »
docker exec garage-jln /garage bucket allow --read --write site-public --key site-jln
docker exec garage-jln /garage bucket allow --read --write site-prive --key site-jln
```

`-c 20G` est la place réservée aux fichiers. Vous pourrez l'augmenter plus tard avec une nouvelle
version de layout.

Dans Jenkins, modifiez les credentials `site-s3-access-key` (Key ID) et `site-s3-secret-key`
(Secret key), puis relancez le job.

## 6. Protéger `/admin` avec Cloudflare Access

Zero Trust › Access › Applications › **Add an application** › Self-hosted :

- Nom : `Espace privé du site`.
- Domaine : `princejeanluc.work`, chemin `admin`. Cela couvre aussi `/admin/…`.
- Policy : la même que Jenkins (Allow, votre e-mail).

Cloudflare demande alors un code par e-mail **avant** même la page de connexion du site.

## 7. Vérifier

1. Ouvrez `https://princejeanluc.work/admin`. Cloudflare Access s'affiche, puis la page de connexion du site.
2. Connectez-vous : e-mail, mot de passe, code de l'application. Le tableau de bord liste vos 4 projets et 4 modèles.
3. Après 5 erreurs, la connexion est bloquée 15 minutes. C'est voulu.
4. Le lendemain, vérifiez la sauvegarde : `ls /opt/site-jln/data/sauvegardes`.

## Restaurer une sauvegarde

```bash
docker stop site-jln
cd /opt/site-jln/data
sudo cp site.db site.db.avant-restauration
sudo cp sauvegardes/site-AAAA-MM-JJ.db site.db
sudo rm -f site.db-wal site.db-shm
sudo chown 1000:1000 site.db
docker start site-jln
```

Les sauvegardes restent sur le même VPS. Une copie hors du serveur viendra plus tard.

## Changer le mot de passe ou le téléphone de double authentification

Relancez `npm run admin:init`, mettez à jour les trois credentials `site-admin-…` dans Jenkins,
puis relancez le job. Les sessions ouvertes restent valides au plus 7 jours.
