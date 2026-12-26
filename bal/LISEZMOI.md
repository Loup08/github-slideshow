# Le Bal des Masques (maquette)

Décor jouable d'un futur jeu de bluff à 3-8 joueurs : on se promène dans un bal masqué, au téléphone ou à l'ordinateur. Une seule personne pour l'instant, pas encore de réseau, de rôles ni de vote.

Aucune étape de construction : servir le dossier avec n'importe quel serveur statique. `index.html?photo` fige la boucle et expose `window.Bal` pour les tests.

- Commandes : pouce gauche marcher, pouce droit regarder. Ordinateur : ZQSD ou flèches, souris, Maj pour presser le pas, R saluer, G danser, F changer de masque, N minuit.
- `js/moteur.js` : chargement, matières, sol poli et miroirs (reflets plans), image finale. `js/salle.js` : décor, bougies, orage, horloge. `js/foule.js` : invités, valse, déplacements, obstacles. `js/son.js` : musique, cloche, tonnerre. `js/main.js` : commandes, caméra, minuit, réglage automatique de la finesse.
- `atelier/` : sources Blender en Python (`pip install bpy scipy pillow oidn`). `salle.py cuire 2048 24` refait la salle et sa lumière, `invites.py export` les personnages, `textures.py` les textures, `valse.py` la musique. Variables : `PH` (modèles Poly Haven), `SORTIE`.
- La lumière est cuite deux fois, bougies et lune, et mélangée en direct : éteindre les bougies ne coûte rien.
- Les invités sont sculptés d'un bloc dans leur pose, l'étoffe est animée dans le nuanceur : aucun bras ne peut traverser une table ou un corps.

Crédits : three.js (MIT). Lustre, chandelier, coupes, vase, buste, cadres, toiles et fauteuil : Poly Haven (CC0). Sons d'instruments : FluidR3 GM (MIT). Valse, architecture, invités, textures : faits ici.

## Jouer à plusieurs (étape 1)

- « Jouer avec des amis » : prénom, puis « Créer un bal » (code de quatre lettres, lien `?code=ABCD` à envoyer) ou « Rejoindre ». Huit joueurs au maximum.
- `js/reseau.js` : liaison directe entre appareils (PeerJS, licence MIT dans `lib/`). Le serveur public de PeerJS sert à se trouver. Ne marche pas dans une page Claude, qui interdit ces liaisons : il faut un vrai site.
- `js/partie.js` : l'hôte fait vivre la foule, l'horloge, les éclairs et les danses, et envoie l'état dix fois par seconde (environ 4,4 Ko/s par joueur). Chacun fait marcher son propre personnage. Un invité coupé revient tout seul ; si l'hôte ferme la page, le bal s'arrête.
- Danser : on invite la personne la plus proche dont la silhouette complète la sienne. Un bot accepte, un joueur choisit.
- L'hôte peut cacher les prénoms et déclencher minuit.
