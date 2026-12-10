Il y a deux ans, j’ai livré un modèle de prévision des ventes avec une erreur moyenne de **6 %** sur le jeu de test. Trois semaines après sa mise en production, l’équipe commerciale avait cessé de l’utiliser.

Ce texte raconte ce que j’ai compris en cherchant pourquoi : ce n’était pas une question de précision.

## Le modèle n’était pas le problème

Sur le papier, tout allait bien : validation croisée **dans le temps**, variables calendaires, effet des promotions. Mais le tableau de bord affichait un seul chiffre par semaine, calculé par `predict()`, sans marge d’erreur[^1].

Le premier mois où la réalité s’est écartée de 15 %, la confiance s’est effondrée. La méthode est décrite dans la [documentation de LightGBM](https://lightgbm.readthedocs.io).

> Un modèle qu’on ne comprend pas est un modèle qu’on n’utilise pas.

## Ce que j’ai changé

Trois décisions, prises avec les commerciaux et pas pour eux :

1. Afficher un **intervalle** plutôt qu’un chiffre unique.
2. Expliquer chaque écart de plus de 10 % en une phrase.
3. Mettre à jour la prévision chaque lundi, pas chaque jour.

::figure{src="/images/reseau.webp" alt="Chaîne de prévision : sources de données reliées jusqu’au tableau de bord" legende="La chaîne de prévision, de l’extraction des ventes au tableau de bord." taille="large"}

### Le code de l’intervalle

L’intervalle vient des quantiles de la régression, calculés avec `lightgbm` :

```python titre="intervalle.py" legende="Un modèle par quantile ; l’intervalle va de la borne 10 % à la borne 90 %."
import lightgbm as lgb

bornes = {}
for q in (0.1, 0.5, 0.9):   # bas, médiane, haut
    m = lgb.LGBMRegressor(objective="quantile", alpha=q)
    m.fit(X_train, y_train)
    bornes[q] = m.predict(X_test)
```

$$
\mathrm{MAPE} = \frac{100}{n} \sum_t \left| \frac{y_t - \hat{y}_t}{y_t} \right|
$$

:::encadre{type="attention"}
Un découpage au hasard mélange passé et futur : le score paraît bon, il ne vaut rien en production.
:::

## En vidéo

J’ai refait la démarche pas à pas, sur un autre jeu de données, dans cet épisode :

::video{url="https://www.youtube.com/watch?v=dQw4w9WgXcQ" titre="Prévoir le risque crypto en Python" serie="Data en pratique · Épisode 04" duree="[durée]" image="/images/medias.webp"}

Et la version courte, en format vertical :

::video{url="https://www.tiktok.com/@jln/video/7301234567890123456" titre="L’intervalle de prévision en 60 secondes" duree="[durée]" image="/images/portrait.webp" legende="Format vertical : le lecteur garde la largeur d’un téléphone."}

## Les résultats, six mois après

:::chiffres
- **× 4,7** utilisateurs actifs par semaine.
- **+1 pt** d’erreur moyenne, acceptée.
:::

| Indicateur | Avant | Après |
| --- | --- | --- |
| Utilisateurs actifs par semaine | 3 | 14 |
| Écart moyen (MAPE) | 6 % | 7 % |
| Demandes d’explication | 22 | 4 |

Tableau : Chiffres d’exemple.

:::exergue
Le modèle est un peu moins précis, et *beaucoup* plus utilisé.
:::

:::encadre
Avant d’optimiser l’erreur, demander qui lit le chiffre et ce qu’il en fait.
:::

::fichier{url="/fichiers/guide-intervalle.pdf" nom="Guide de lecture de l’intervalle" taille="[poids]"}

::renvoi{page="projets/posa"}

---

[^1]: La fonction donne la médiane attendue, pas la plage où la vente a des chances de tomber.
