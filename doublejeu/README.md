# Double Jeu

FPS coopératif à deux pour téléphone (chacun sur le sien, en mode paysage), jouable aussi seul. Il se lance en ouvrant `index.html` depuis un serveur web.

- `js/` : le jeu (three.js, sans étape de compilation)
- `assets/` : modèles, matières et éclairages chargés par le jeu
- `blender/` : scripts Python Blender qui fabriquent les personnages, armes, objets, véhicules et matières
- `outils/` : calcul de l'éclairage des lieux de l'histoire

## Mode Duel (1 contre 1, lunette)

Trois cartes faites pour ce mode : le village, le port de nuit et la station polaire (`js/duel.js`, `assets/duel/`). Contre un ami ou contre un robot. Pour refaire une carte, son ciel, puis retirer le grain :

```
python blender/duel.py village
python blender/duel.py village ciel
python blender/lisse.py village
```

## Armes originales

- Collection maudite : modèles `blender/maudites.py`, gestes `blender/fpmaudit.py`, effets et sons `js/maudites.js`
- Cabinet de curiosités (Crapaud, Diva, Narval, Sablier, Gramophone, Planétaire) : modèles `blender/curiosites.py`, gestes `blender/fpcurio.py` (ajoutés aux bras par `blender/fpajoute.py`), effets et sons `js/curiosites.js`
- Vignettes de la boutique : `python blender/vignettes.py <arme>…` ; image du stand de tir : `python blender/affiche.py img/m_stand.jpg 90`

Le stand de tir (`PROC.stand` dans `js/procgen.js`) permet d'essayer toutes les armes sans les acheter.

À chaque publication, augmenter `DJ.VERSION` dans `js/game.js` et tous les `?v=` : deux joueurs dont les versions diffèrent sont prévenus.

## Refabriquer l'éclairage

À refaire si un plan de niveau ou une lampe change (sinon le jeu le recalcule au chargement, en moins fin) :

```
node outils/lumiere_donnees.js <adresse du jeu> <dossier> 0 1 3 4 5 6 7
node outils/lumiere_calcul.js <dossier> assets/lum docks bank casino museum datacenter villa island
python outils/lumiere_webp.py <dossier> assets/lum
```

## Crédits

- Morphologie de base des personnages : données MakeHuman (CC0)
- Rendu : three.js (licence MIT), décompression fflate (licence MIT)
- Réseau : PeerJS (licence MIT)
