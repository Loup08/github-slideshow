# Braise

Jeu 3D en monde ouvert, dans le navigateur : un dragon rallume les neuf brasiers d'une baie plongée dans la nuit. Aucune compilation : servir le dossier et ouvrir `index.html`. Aucun modèle, texture ou son importés : tout est fabriqué par les scripts du dossier, dont une partie dans Blender.

- `js/commun.js` : bruit, ciel, brume et éclairage partagés. `js/relief.js` : îles, pics, arches, cascades, grille de hauteurs (collisions, ombres, écume, mini-carte).
- `js/ville.js` : pièces d'architecture, plan de la ville, position des brasiers (`BRASIERS`), nappe de lumière des lanternes. `js/nature.js` : ciel, mer, arbres, pluie, pétales, oiseaux.
- `js/dragon.js` : corps, crinière et animation.
- `js/effets.js` : feu, follets, ombres. `js/rendu.js` : ombres en deux cascades, reflets, occlusion et lumière dans l'air, halo, étalonnage. `js/son.js` : musique et bruitages synthétisés.
- `js/main.js` : vol, règles, caméras, interface, qualité adaptative.

## Atelier

Fichiers produits, à ne pas modifier à la main. Il faut `pip install bpy numpy scipy pillow` (Blender en module Python) et `export TMP_HD=/un/dossier`. Chaque script se lance depuis `atelier/blender/`.

| Script | Produit |
| --- | --- |
| `matieres.py` | `img/mat-*.webp`, seize matières raccordables |
| `falaises.py 0 1 2 3 4`, puis sans argument | `js/falaises.js`, `img/fal-*.webp` |
| `rameaux.py 0 1 … 7`, puis sans argument | `img/ram-*.webp` |
| `arbres.py` | `js/arbres.js` |
| `node ../sculpt.mjs $TMP_HD`, `dragon.py tete`, `machoire`, `patte`, puis sans argument | `js/modeles.js`, `img/dra-*.webp` |
| `node ../pieces.mjs $TMP_HD/pieces.json`, puis `occlusion.py` | `js/occlusion.js`, à refaire si une pièce de `ville.js` change |
| `enseignes.py police.ttf` (Kaisei Tokumin) | `img/ens.webp` |

Commandes : pouce gauche, Souffle et Élan au doigt ; flèches ou ZQSD, Espace, Maj, C (vue), V (ciné) et Échap au clavier ; manette acceptée. `index.html?essai` expose l'état du jeu dans `window.B` pour les tests.

Crédits : three.js (MIT, voir `lib/`), polices Kaisei Tokumin et Zen Kaku Gothic New (OFL).
