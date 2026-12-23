# Double Jeu

FPS coopératif à deux pour téléphone (chacun sur le sien, en mode paysage), jouable aussi seul. Il se lance en ouvrant `index.html` depuis un serveur web.

- `js/` : le jeu (three.js, sans étape de compilation)
- `assets/` : modèles, matières et éclairages chargés par le jeu
- `blender/` : scripts Python Blender qui fabriquent les personnages, armes, objets, véhicules et matières
- `outils/` : calcul de l'éclairage des lieux de l'histoire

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
