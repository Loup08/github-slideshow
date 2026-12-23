# Le message, en 3D (Blender)

Scène « Derrière elle » (18 s, 1080 × 1920). Tout est construit et animé par du code : Léa, la maison, la chose.

| Fichier | Rôle |
|---|---|
| `preparer.sh` | installe Blender (module Python) et la base de personnages libre de droits (CC0) dans `ressources/` |
| `lea.py` | Léa : visage, peau, yeux, cheveux, sweat, squelette, expressions |
| `chose.py` | la chose |
| `decor.py` | salon, porte, lampe, répondeur, réveil, escalier |
| `rig.py` | outils d'animation |
| `film.py` | lumières, plans, animation, calcul des images |
| `monter.sh` | montage final avec le son |

```sh
./preparer.sh
env/bin/python film.py construire
env/bin/python film.py rendre sortie/essai C:3.4,C:9 --res 400        # quelques images d'essai
for p in "A 0 106" "B 0 70" "C 0 225"; do env/bin/python film.py plan sortie/images $p --res 540 --spp 10; done
(cd ../le-message && node tools/render.js scene-3d-son.html ../le-message-3d/sortie/son.wav --audio)
./monter.sh sortie/images sortie/son.wav sortie/scene.mp4
```

Le calcul reprend là où il s'était arrêté : une image déjà présente n'est pas refaite.

## Les deux parties entières

Mêmes voix, mêmes sons et mêmes temps que les films dessinés de `../le-message` : seule l'image change.

- `plans.py` : le découpage (quel plan, à quel instant) et l'état de l'histoire (lampe, réveil, voyant, éclairs).
- `scene.py` : pour chaque plan, la pose, la lumière et la caméra.
- `plaques.py` : prépare les images calculées pour le montage.
- `../le-message/tools/render-3d.js` : pose titres, sous-titres, effets et son par-dessus.

```sh
python film.py construire                                   # la maison et les personnages
python plans.py essai essais P1:46.8,P2:39.9 --res 270      # quelques images pour voir
python plans.py rendre images P1                            # toute la partie 1 (environ 6 h sans carte graphique ; reprend si on coupe)
python plaques.py images plaques-1 P1
node ../le-message/tools/render-3d.js index.html partie-1-3d.mp4 --plaques plaques-1      # partie-2.html pour la partie 2
```
