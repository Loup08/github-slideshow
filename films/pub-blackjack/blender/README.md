# Tournage de la pub Blackjack

Le salon est modelé en Python dans Blender, sa lumière est précalculée par Cycles, puis le film est tourné dedans image par image avec three.js (chaque image additionne 10 à 17 rendus : flou de bougé, profondeur de champ, ombres douces).

`$T` textures · `$L` lumières cuites · `$A` assets · `$N` un `node_modules` avec `three@0.128`, `@fontsource/cinzel`, `@fontsource/inter` · Python 3.13 avec `bpy numpy pillow fonttools brotli pyoidn cffi`.

1. `node export-art.js $T $N` puis `python noise.py $T $N` : cartes, jetons, tapis, bois, marbre, cuir, police.
2. `python build.py $T $L --bake st0,st1,st2,st3,st4,st5,st6,st7,hall,floor,shell --spp 20` (aperçu : `--preview 0,7,hall`).
3. `python build.py $T $L --export`, `python denoise.py $L $A`, copier `$L/salon.glb` dans `$A` et lier `$A/tex` à `$T`.
4. `node shoot.js $N $A sortie --stills` : vignettes du récapitulatif, une seule fois.
5. `node shoot.js $N $A images --wav`, puis `node shoot.js $N $A images --n 10` (reprend où il s'est arrêté ; `--at 4.3,20` pour quelques instants).
6. Vidéo en deux passes, vers 30 Mo (le grain de film fait vite dépasser 100 Mo en `-crf`), après avoir remonté le son :
   `ffmpeg -i images/mix.wav -af "acompressor=threshold=-24dB:ratio=2.5:attack=8:release=180,volume=11dB,aresample=192000,alimiter=limit=0.84:level=false,aresample=48000" son.wav`
   puis `ffmpeg -framerate 30 -i images/f%05d.jpg -i son.wav -vf hqdn3d=1.5:1.5:4:4 -c:v libx264 -b:v 4650k -maxrate 11000k -bufsize 16000k -aq-mode 3 -pix_fmt yuv420p -pass 1|2 -c:a aac -b:a 192k -movflags +faststart pub-blackjack.mp4`

Le tournage prend 1 cœur par processus : en lancer un par cœur avec `--from` et `--to`.

Fichiers : `art.js` dessins 2D · `build.py` salon · `bake.py` cuisson et export · `engine.js` image · `world.js` chargement et matières · `film.js` mise en scène · `words.js` et `overlays.js` textes · `sound.js` bande-son.

## La visite du casino (`visite.html`)

Un seul plan de 57 s : les portes s'ouvrent, on marche dans une grande salle pleine de monde jusqu'à la table de blackjack.

1. `python people.py $MH $A/people` : 24 personnages (corps, vêtements, cheveux, squelette) fabriqués à partir des données MakeHuman, sous licence CC0 ; `$MH` est le dossier `assets` de `ara3d-data` (on n'en lit que les `.pack` et les textures).
2. `python casino.py $T $L --bake floor,aisle,steps,shell,vault,apse,slotL,slotR,hall,st0,st1,st3,st4,st5,st6,st7 --res 1 --spp 20` (se coupe en plusieurs processus), puis `--export` et `--probes --spp 64` (lumière ambiante que reçoivent les gens).
3. `python denoise.py $L $A`, copier `$L/salon.glb` et `$L/probes.json` dans `$A`, lier `$A/tex` à `$T`.
4. `node shoot.js $N $A images --page visite --wav`, puis `node shoot.js $N $A images --page visite --n 8` par tranches `--from`/`--to`.

Fichiers : `casino.py` grande salle · `people.py` et `people.js` personnages et poses · `salle.js` chargement, reflets du marbre, lumière ambiante · `gens.js` qui fait quoi · `visite.js` caméra et objets en mouvement · `mots.js` textes · `son.js` bande-son · `billard.js` physique de la casse (partagée avec l'autre film).

## La bande-annonce (`cinema.html`)

Treize plans courts, 31 s à 24 images par seconde. Chaque image est calculée par Cycles (lancer de rayons) : lampes, ombres et reflets sont vrais là où la caméra regarde, la lumière cuite de la salle sert pour le reste et pour les rebonds.

1. Mêmes personnages et mêmes données que la visite (`$A`). `python lampes.py $T travail lampes.json` : la liste des lampes de `casino.py` (type, matrice, énergie, couleur, taille), relevée une fois la salle construite.
2. `node joue.js $N $A jeu` : joue la scène et note, image par image, la caméra, les gens, les cartes, les jetons, les boules.
3. `python cine.py $A jeu lampes.json images --size 720,1280 --spp 4 --from 0 --to 749 --part 0/2 --threads 2` (et `1/2` en parallèle).
4. `node joue.js $N $A titres --mots 1` : les titres sur fond transparent ; `node joue.js $N $A titres --son bande.f32` : le son (48 kHz, stéréo, flottants).
5. ffmpeg assemble le tout en 1080 × 1920.

Fichiers : `cinema.js` plans et caméras · `cine.py` rendu, matières, lumières de portrait · `cheveux.py` mèches tracées dans le sens du peigné · `bande.js` titres et bande-son · `joue.js` prise de notes.

## Le film (`nef/`)

Vingt-trois plans, 85 s à 24 images par seconde (2 040 images), tout en Blender (Cycles, processeur) : décor, personnages sculptés, gestes et expressions posés image par image. La croupière géante n'apparaît que pour la dernière main. Les six premiers plans (`intro.py`) sont une partie de blackjack dans l'antichambre, portes fermées. Ce film remplace la bande-annonce ci-dessus.

1. `sculpt.py`, `joueurs.py`, `croupiere.py`, `leviathan.py` : les sculptures (`.npz`) ; `maquille.py entree.npz sortie.npz dame|joker|hotesse|geante` pose le rouge sur les lèvres.
2. `python film.py sculptures matieres jeu images --plan porte --de 0 --a 84 --taille 612,1088 --spp 4` : une tranche d'images ; un deuxième lancement reprend où le premier s'est arrêté. `--argile` rend la version en terre des plans qui se dévoilent.
3. `--retouche dossier` ne recalcule que les visages dans des images déjà faites, `--zone` un rectangle (`ZONES`), `--fuite` la nuque.
4. `python stable.py images calme porte:0:84 --r 4` : calme le scintillement en suivant le mouvement d'une image à l'autre (`plan:début:fin:coupes`, les coupes ne se mélangent pas). À passer sur tous les plans avant le montage. `lisse.py` étale un saut de lumière sur une longue rampe, avant ce filtre (plan `final`, image 56). `cartesnettes.py` remet ensuite les cartes d'origine dans le plan `jaillit`.
5. Bras et tables : `python collision_releve.py sculptures matieres jeu col --plan donne` relève les gestes et la hauteur des tables ; `python collision.py sculptures col resout donne geante R` (puis `mesure`, `range`) lève la main, plie les doigts et écarte le coude pour que rien ne traverse. Le résultat, `bras.npz`, est appliqué au rendu ; `--bras --retouche dossier` ne recalcule que la zone des bras dans des images déjà faites.
6. `python son.py son.wav` : la bande-son. `python montage.py calme polices son.wav film.mp4` : dévoilement, titres, assemblage en 1080 × 1920.

Fichiers : `ordre.py` ordre et durée des plans · `plans.py` caméras et jeu · `intro.py` l'ouverture · `perso.py` squelette, mains, expressions · `mains.py` mains · `nef.py` et `salon.py` décor · `matieres.py` matières.
