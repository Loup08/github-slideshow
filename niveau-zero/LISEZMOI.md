# Niveau Zéro

Un mage commence au niveau 0 avec une étincelle et finit au niveau 200, capable d'effacer le monde. Jeu 3D en monde ouvert, au navigateur, pour téléphone en paysage (tenu debout, l'image se tourne toute seule) et pour ordinateur.

## Jouer
- Pouce gauche : marcher. Pouce droit : regarder. Étoile : attaquer, ou jeter ce que l'on porte.
- Six cercles : les pouvoirs équipés. Livre : choisir parmi les 200 (un par niveau).
- Clavier : ZQSD/WASD, souris, E attaque, 1 à 6 pouvoirs, Espace saut, F vol, G deck, R parler, M carte, Échap pause.
- Histoire en 8 chapitres, 20 missions annexes, sept boss, voyage rapide depuis la carte.
- Le relief et les villages détruits reviennent quand on relance le jeu, ou avec « reconstruire » dans la pause.

## Sauvegarde
`js/sauvegarde.js` garde la partie sur l'appareil et, si la page est ouverte dans Claude avec un compte, dans l'espace privé de ce compte : la plus récente des deux gagne. Hors de Claude, la partie reste sur l'appareil.

## Fichiers
- `js/terrain.js` : le monde en voxels, creusé, coupé, arraché et retriangulé en direct. `js/ciel.js` : ciel, nuages, mer, lave.
- `js/deck.js` : page « Mon deck », les six sorts du combat.
- `js/decor.js` : maisons, arbres, herbe, gravats. `js/murs.js` : murs, planchers et toits solides. `js/troupe.js` + `js/creatures.js` : créatures et animations.
- `js/boss.js` + `js/corps-*.js` : les sept boss, leurs déplacements et leurs attaques.
- `js/pouvoirs.js` : les 200 pouvoirs. `js/sorts.js` : leurs effets. `js/gestes.js` : gestes du mage. `js/magie.js`, `js/modeles.js` : sorts modélisés.
- `js/recits.js` : textes. `js/missions.js` : moteur des missions. `js/journal.js` : dialogues, suivi, carte.
- `js/jeu.js` : héros, ennemis, failles. `js/effets.js` : particules. `js/main.js` : écran et commandes.
- `atelier/` : scripts Blender (bpy) qui fabriquent créatures, boss, monde, carte et cercles. Inutiles pour jouer.

## Version d'essai
`bash atelier/essai.sh <dossier>` écrit une copie du jeu qui démarre au niveau 200, tous les pouvoirs ouverts, avec un panneau pour les passer en revue (`js/mode.js`, `js/bac.js`).

Pas d'étape de construction : servir le dossier avec n'importe quel serveur statique. `index.html?essai` expose `window.B` pour les tests.

three.js : licence MIT (`lib/three-LICENSE.txt`). Polices : licence OFL. Tout le reste (modèles, textures, sons) est fabriqué par le code.
