# Sauvegardes

## Ce qui est sauvegardé automatiquement sur le VPS

| Quoi | Où | Fréquence | Gardé |
|---|---|---|---|
| Base du site (pages, commentaires, messages, CV par offre…) | `/opt/site-jln/data/sauvegardes/site-AAAA-MM-JJ.db` | chaque jour | 14 jours |
| Base des statistiques (Umami) | `/opt/site-jln/sauvegardes/umami/umami-AAAA-MM-JJ.sql.gz` | chaque jour | 14 jours |
| Index des fichiers (Garage) | `/opt/site-jln/garage/meta/snapshots/` | toutes les 6 h | 2 derniers |
| Fichiers eux-mêmes (images, PDF, CV) | `/opt/site-jln/garage/data/` | — (fichiers sur le disque) | — |

Ces copies protègent contre une erreur (page supprimée, mauvaise manipulation), **pas** contre la perte du VPS.
Pour cela, il faut une copie **hors du VPS**, une fois par mois par exemple.

## Copier les sauvegardes hors du VPS (une fois par mois)

1. Sur le VPS, créez une archive :

   ```
   sudo tar czf ~/site-jln-$(date +%F).tar.gz -C /opt/site-jln data/sauvegardes sauvegardes garage/meta/snapshots garage/data
   sudo chown $USER ~/site-jln-*.tar.gz
   ```

2. Sur votre PC (PowerShell sous Windows, ou Terminal sous Mac/Linux), récupérez-la :

   ```
   scp utilisateur@adresse-du-vps:~/site-jln-*.tar.gz .
   ```

3. Rangez l'archive sur un disque externe ou un cloud personnel, puis supprimez-la du VPS :

   ```
   rm ~/site-jln-*.tar.gz
   ```

Le dépôt GitHub contient déjà tout le code : seules les données ci-dessus sont à copier.

## Restaurer

**Base du site** (par exemple celle du 2 décembre) :

```
docker stop site-jln
sudo cp /opt/site-jln/data/sauvegardes/site-2026-12-02.db /opt/site-jln/data/site.db
sudo rm -f /opt/site-jln/data/site.db-wal /opt/site-jln/data/site.db-shm
sudo chown 1000:1000 /opt/site-jln/data/site.db
docker start site-jln
```

**Base d'Umami** :

```
gunzip -c /opt/site-jln/sauvegardes/umami/umami-2026-12-02.sql.gz | docker exec -i umami-db-jln psql -U umami -d umami
```

(à faire sur une base Umami vide : arrêtez `umami-jln`, videz `/opt/site-jln/umami/db`, relancez le pipeline, puis importez.)

**Fichiers (Garage)** : remettez `garage/data` et, si l'index est abîmé, le dernier instantané de `garage/meta/snapshots`
à la place de `garage/meta` (Garage arrêté). Voir https://garagehq.deuxfleurs.fr/documentation/operations/recovering/
