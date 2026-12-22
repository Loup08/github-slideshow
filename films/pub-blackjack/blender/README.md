# Tournage de la pub Blackjack

Le salon est modelé en Python dans Blender, sa lumière est précalculée par Cycles, puis le film est tourné dedans image par image avec three.js (chaque image additionne 10 à 17 rendus : flou de bougé, profondeur de champ, ombres douces).

`$T` textures · `$L` lumières cuites · `$A` assets · `$N` un `node_modules` avec `three@0.128`, `@fontsource/cinzel`, `@fontsource/inter` · Python 3.13 avec `bpy numpy pillow fonttools brotli pyoidn cffi`.

1. `node export-art.js $T $N` puis `python noise.py $T $N` : cartes, jetons, tapis, bois, marbre, cuir, police.
2. `python build.py $T $L --bake st0,st1,st2,st3,st4,st5,st6,st7,hall,floor,shell --spp 20` (aperçu : `--preview 0,7,hall`).
3. `python build.py $T $L --export`, `python denoise.py $L $A`, copier `$L/salon.glb` dans `$A` et lier `$A/tex` à `$T`.
4. `node shoot.js $N $A sortie --stills` : vignettes du récapitulatif, une seule fois.
5. `node shoot.js $N $A images --wav`, puis `node shoot.js $N $A images --n 10` (reprend où il s'est arrêté ; `--at 4.3,20` pour quelques instants).
6. `ffmpeg -framerate 30 -i images/f%05d.jpg -i images/mix.wav -c:v libx264 -crf 19 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest pub-blackjack.mp4`

Fichiers : `art.js` dessins 2D · `build.py` salon · `bake.py` cuisson et export · `engine.js` image · `world.js` chargement et matières · `film.js` mise en scène · `words.js` et `overlays.js` textes · `sound.js` bande-son.
