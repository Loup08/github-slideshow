# La Crue Express

Paris est inondé, il pleut, et on livre des colis en jet-ski entre les néons. Jeu 3D dans le navigateur, sans étape de compilation : servir le dossier et ouvrir `index.html`.

- `js/moteur.js` : modèles, lumière volumique des néons et matière unique de la ville (pierre, zinc, vitrages avec pièces intérieures, ferronnerie, peinture).
- `js/ville.js` : plan des rues, trois quartiers, lampes, obstacles, tri des instances. `js/enseignes.js` : enseignes et affiches dessinées au chargement.
- `js/rendu.js` : eau, reflet, sillages, ciel, pluie, embruns, lueur et étalonnage. `js/jeu.js` : pilotage, caméras, circulation, livraisons, baleine. `js/son.js` : tout le son, synthétisé. `js/main.js` : commandes, interface, boucle.
- `atelier/` : modèles écrits en Python pour Blender (`pip install bpy`) : `python ville.py`, `objets.py`, `engins.py` depuis ce dossier réécrivent `modeles/`.

`?arret` dans l'adresse coupe la boucle automatique, pour les tests (`window.JEU`).

Crédits : three.js (MIT, voir `lib/`), polices Righteous, Bungee, Monoton, Limelight, Yellowtail et Barlow Condensed (OFL). Aucun autre élément extérieur.
