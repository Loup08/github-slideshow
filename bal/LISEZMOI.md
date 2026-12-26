# Le Bal des Masques (maquette)

Décor jouable d'un futur jeu de bluff à 3-8 joueurs : on se promène dans un bal masqué, au téléphone ou à l'ordinateur. Une seule personne pour l'instant, pas encore de réseau, de rôles ni de vote.

Aucune étape de construction : servir le dossier avec n'importe quel serveur statique. `index.html?photo` fige la boucle et expose `window.Bal` pour les tests.

- Commandes : pouce gauche marcher, pouce droit regarder. Ordinateur : ZQSD ou flèches, souris, Maj pour presser le pas, R saluer, G danser, F changer de masque, N minuit.
- `js/moteur.js` : chargement, matières, sol poli et miroirs (reflets plans), image finale. `js/salle.js` : décor, bougies, orage, horloge. `js/foule.js` : invités, valse, déplacements, obstacles. `js/son.js` : musique, cloche, tonnerre. `js/main.js` : commandes, caméra, minuit, réglage automatique de la finesse.
- `atelier/` : sources Blender en Python (`pip install bpy scipy pillow oidn`). `salle.py cuire 2048 24` refait la salle et sa lumière, `invites.py export` les personnages, `textures.py` les textures, `valse.py` la musique. Variables : `PH` (modèles Poly Haven), `SORTIE`.
- La lumière est cuite deux fois, bougies et lune, et mélangée en direct : éteindre les bougies ne coûte rien.
- Les invités sont sculptés d'un bloc dans leur pose, l'étoffe est animée dans le nuanceur : aucun bras ne peut traverser une table ou un corps.

Crédits : three.js (MIT). Lustre, chandelier, coupes, vase, buste, cadres, toiles et fauteuil : Poly Haven (CC0). Sons d'instruments : FluidR3 GM (MIT). Valse, architecture, invités, textures : faits ici.
