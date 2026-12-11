# Écrire un article : les blocs de la planche

Dans l'espace privé, l'éditeur visuel écrit ces blocs pour vous : chacun s'insère depuis « + Insérer » et se règle dans sa vue (taille, champs, aperçu). Cette syntaxe reste celle qui est enregistrée ; elle sert à lire ou corriger le texte brut. Exemple complet : `scripts/comparaison/article-planche.md`.

| Bloc | Syntaxe |
| --- | --- |
| Image (largeur du texte) | `![texte alternatif](/images/x.webp "Légende")` |
| Figure large ou pleine page | `::figure{src="/images/x.webp" alt="…" legende="…" taille="large"}` (`taille="pleine"` : toute la largeur) |
| Deux images côte à côte | `:::paire` puis deux images, puis `:::` |
| Code | ```` ```python titre="fichier.py" legende="…" ```` |
| Tableau avec légende | le tableau, une ligne vide, puis `Tableau : légende` |
| Vidéo YouTube ou TikTok | `::video{url="…" titre="…" serie="…" duree="…" image="…" legende="…"}` |
| Encadré « À retenir » | `:::encadre` … `:::` |
| Encadré « Attention » | `:::encadre{type="attention"}` … `:::` (`titre="…"` change l'étiquette) |
| Citation | `:::citation{auteur="…" source="…" lien="…"}` … `:::` |
| Phrase en exergue | `:::exergue` … `:::` (*italique* = mot en orchidée) |
| Chiffres clés | `:::chiffres`, puis une ligne par chiffre : `- **× 4,7** texte`, puis `:::` |
| Fichier à télécharger | `::fichier{url="…" nom="…" taille="1,2 Mo"}` |
| Renvoi vers une page | `::renvoi{page="projets/posa"}` (ou `contenus/…`, `modeles/…`) |
| Formule dans la phrase | `$\hat{y}_t$` |
| Formule numérotée | `$$` sur une ligne, la formule, `$$` |
| Note | `texte[^1]`, et plus bas : `[^1]: La note.` |

La vidéo ne charge rien depuis YouTube ou TikTok avant le clic sur « Lire » (lecteur youtube-nocookie). Sans `image`, l'écran est le cadre bleu nuit avec le titre.
Les notes vont en marge sur ordinateur et en fin d'article sur téléphone.
