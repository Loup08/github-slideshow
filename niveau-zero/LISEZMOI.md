# Niveau Zéro

Un mage commence au niveau 0 avec une étincelle et finit au niveau 100 capable d'effacer l'île. Jeu 3D au navigateur, pensé pour le téléphone en paysage (tenu debout, l'image se tourne toute seule).

## Jouer
- Pouce gauche : marcher. Pouce droit : regarder. Étoile : attaquer, ou jeter ce que l'on porte.
- Six cercles : les pouvoirs équipés. Livre : choisir parmi les 200.
- Clavier : ZQSD/WASD, souris, E attaque, 1 à 6 pouvoirs, Espace saut, F vol, G grimoire, Échap pause.
- Pause : couper les monstres, reconstruire l'île, tout débloquer, choisir le ciel et la qualité d'image.

## Fichiers
- `js/terrain.js` : l'île en voxels (512 × 96 × 512, 1,5 m), creusée, coupée, arrachée et retriangulée en direct.
- `js/decor.js` : maisons, arbres, herbe, gravats. `js/troupe.js` + `js/creatures.js` : créatures et animations.
- `js/pouvoirs.js` : la liste des 200 pouvoirs. `js/sorts.js` : ce que font les 43 familles de sorts.
- `js/jeu.js` : héros, ennemis, sept boss, failles. `js/effets.js` : particules et magie. `js/main.js` : écran, commandes, sauvegarde.
- `atelier/` : scripts Blender (bpy) qui fabriquent créatures, monde et cercles magiques. Inutiles pour jouer.

Pas d'étape de construction : servir le dossier avec n'importe quel serveur statique. `index.html?essai` expose `window.B` pour les tests.

three.js : licence MIT (`lib/three-LICENSE.txt`). Tout le reste (modèles, textures, sons) est fabriqué par le code.
