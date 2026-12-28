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

## Sur l'île

- **La grotte aux cristaux**, sous la colline du nord : une salle creusée dans les voxels, un lac, un puits de jour. Sept cristaux y repoussent chaque matin.
- **Trois tours de guet** au bord des sentiers. Une explosion ou un coup de pioche au pied, et leurs pierres écrasent les noyés. Elles se relèvent au matin.
- **Le colosse de pierre**, à partir de la nuit 3. Les tirs l'abîment peu : il lui faut des barils, la dynamite, la pioche ou une tour.
- **Le feu de camp** près du phare : s'arrêter à côté soigne le gardien.
- **Braise**, le petit charbon vivant : elle guide vers les cristaux le jour et tire la nuit.

## Les outils, et où ils servent

| Outil | Rôle dans le jeu |
|---|---|
| Godot 4.7.2 | le moteur, rendu WebGL 2 |
| Jolt Physics | physique : débris, os, barils, joueur, tours qui s'écroulent, colosse en morceaux (intégré à Godot) |
| Terrain3D | les fonds marins et les montagnes autour de l'île |
| Voxel Tools | l'île elle-même, creusable partout, et la grotte (`jeu/scripts/grotte.gd`) |
| Recast Navigation | les chemins des noyés, recalculés quand le sol change (intégré à Godot) |
| ozz-animation | tous les personnages animés, par une extension écrite pour ce jeu (`extension/`) |
| Effekseer | impacts, foudre, explosions, arrivée du boss |
| Material Maker | matières d'herbe, de roche, de sable, et pierre fendue du colosse avec mousse et rouille (`atelier/matieres`) |
| godot-mcp | relie Claude à Godot pendant la fabrication ; il ne fait pas partie du jeu |
| meshoptimizer | niveaux de détail des modèles à l'import (intégré à Godot) |
| FastNoiseLite | relief de l'île et de l'archipel, nuages et vagues (`jeu/outils/ile.gd`) |

## godot-mcp

[godot-mcp](https://github.com/Coding-Solo/godot-mcp) laisse Claude créer des scènes, lancer le jeu et lire sa console. Il a servi ici à monter `jeu/decors/feu_de_camp.tscn` et à contrôler le lancement. Pour l'ajouter à Claude Code :

```
claude mcp add godot -- npx @coding-solo/godot-mcp
```

`atelier/godot_mcp.mjs` pilote le même serveur depuis un script.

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
