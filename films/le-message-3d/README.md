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
