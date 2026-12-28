# Les Veilleurs

Combat à cartes en 3D, au tour par tour, pensé pour le téléphone. Cette version est un premier combat d'essai : deux vagues, trois héros, neuf attaques dont trois ultimes.

## Règles

- Trois actions par tour : toucher une carte pour la jouer, ou la glisser pour la déplacer.
- Deux cartes identiques côte à côte fusionnent en une carte plus forte (jusqu'à trois étoiles).
- Jouer, déplacer ou fusionner remplit la jauge du héros. À cinq, sa carte ultime arrive.
- Toucher un ennemi le désigne comme cible.

## Pourquoi c'est léger

- Pas de moteur de jeu complet : `three.js` et environ 8 Mo de fichiers, musique comprise. Les modèles sont compressés (meshopt).
- La lumière du décor est calculée à l'avance dans Blender et enregistrée dans deux images.
- Le ciel est peint une seule fois au démarrage.
- Chaque personnage tient en deux maillages (corps et visage) et une seule image ; les particules sont animées par la carte graphique.
- La finesse de l'image baisse toute seule si le téléphone ne suit pas.

## Fichiers

- `js/regles.js` : règles, sans image. `node atelier/essai_regles.mjs` joue 800 combats pour régler la difficulté.
- `js/jeu.js` : tours, cartes, mise en scène des attaques. `js/scene.js` : décor, caméra, fluidité. `js/persos.js`, `js/effets.js`, `js/son.js`.
- `atelier/heros.py` : habille les sept personnages à partir des modèles VRoid CC0 (`python3 heros.py DOSSIER_VRM SORTIE brann isaure…`), avec `couture.py` (armures, capes, armes, atlas) et `vrm.py` (lecture). Les fichiers VRM viennent de github.com/madjin/vrm-samples et ne sont pas copiés ici.
- `atelier/gestes.mjs` : adapte les animations Mesh2Motion. `atelier/serrer.mjs` : compresse les modèles.
- `atelier/arene.py` : modèle et éclaire le sanctuaire (`python3 arene.py SORTIE 2048 40 ../phare/jeu/modeles/phare.glb`, puis conversion en JPEG).

Pour l'ouvrir en local : `python3 -m http.server` dans ce dossier.
