# Le Dernier Phare

Jeu d'action 3D dans le navigateur, téléphone et ordinateur. Le jour, on creuse l'île pour trouver des cristaux et poser des défenses. La nuit, des marins noyés sortent de la mer et marchent vers le phare. Il faut garder la flamme allumée cinq nuits, battre le Capitaine, puis tenir le plus longtemps possible.

## Commandes

| | Téléphone | Ordinateur |
|---|---|---|
| Bouger | pouce gauche | ZQSD, WASD ou flèches |
| Viser | pouce droit | souris |
| Tirer | bouton cible | clic gauche |
| Creuser | bouton pioche | clic droit |
| Sauter | bouton flèche | Espace |
| Construire | les quatre cases | 1 à 4 |
| Projecteur du phare | bouton lampe | F |
| Lancer la nuit | bouton sous la flamme | N |

## Les dix outils, et où ils servent

| Outil | Rôle dans le jeu |
|---|---|
| Godot 4.7.2 | le moteur, rendu WebGL 2 |
| Jolt Physics | physique : débris, os, barils, joueur (intégré à Godot) |
| Terrain3D | les fonds marins et les montagnes autour de l'île |
| Voxel Tools | l'île elle-même, creusable partout |
| Recast Navigation | les chemins des noyés, recalculés quand le sol change (intégré à Godot) |
| ozz-animation | tous les personnages animés, par une extension écrite pour ce jeu (`extension/`) |
| Effekseer | impacts, foudre, explosions, arrivée du boss |
| Material Maker | matières d'herbe, de roche et de sable (`atelier/matieres`) |
| meshoptimizer | niveaux de détail des modèles à l'import (intégré à Godot) |
| FastNoiseLite | relief de l'île et de l'archipel, nuages et vagues (`jeu/outils/ile.gd`) |

## Dossiers

- `jeu/` : le projet Godot. `scripts/jeu.gd` contient les règles, les prix et les améliorations.
- `jeu/outils/` : `partie.tscn` photographie des scènes, `robot.tscn` joue des parties entières en accéléré.
- `extension/` : foule animée avec ozz, et les correctifs pour Voxel Tools (sans fils d'exécution) et Effekseer.
- `atelier/` : scripts qui fabriquent modèles, musique et bruitages.
- `moteur/` : compilation du moteur web allégé.
- `web/` : la page, et `emballe.py` qui assemble ce qui est publié.

## Refaire la version web

```
godot --headless --path jeu --export-release Web ../sortie/index.html
python3 web/emballe.py sortie publication
```

Le préréglage peut utiliser le moteur de `moteur/moteur_web.sh` comme modèle d'export (facultatif, plus léger). Avec le modèle officiel, le jeu marche aussi.

## Équilibrage

```
godot --headless --fixed-fps 20 --path jeu res://outils/robot.tscn -- 0.6 1
```

Le premier nombre est l'adresse du robot (0 à 1), le second la graine.

Les licences sont dans `web/credits.txt`.
