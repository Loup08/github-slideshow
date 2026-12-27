# Éveil

Jeu Roblox de combat JcJ avec des pouvoirs d'animé : 22 grimoires, 12 armes de corps à corps, des membres qui s'arrachent, des modes d'éveil, une petite ville entièrement destructible, des bots pour jouer même seul.

## Y jouer

Ouvrir `Eveil.rbxlx` dans Roblox Studio (Fichier > Ouvrir depuis un fichier), puis F5.

| | AZERTY | Manette |
|---|---|---|
| Frapper (combo de 4, maintenir possible) | clic gauche | R2 |
| Techniques 1, 2, 3 | E, R, F | X, Y, R1 |
| Ultime (100 d'énergie) | G | L1 |
| Se concentrer : recharge l'énergie (maintenir) | X | Croix gauche |
| Esquive | A | B |
| Garde | C | L2 |
| Panser ses plaies | H | croix bas |
| Mode d'éveil, sous 50 % de vie | Y | croix haut |
| Changer de grimoire ou d'arme | B | |

Sur téléphone, des boutons s'affichent à l'écran.

Pour que la progression soit enregistrée : publier le jeu, puis activer « Enable Studio Access to API Services » dans les paramètres du jeu, onglet Sécurité. Sans cela le jeu marche, sans sauvegarde.

Dans Studio, et en ligne pour le créateur du jeu, tout est débloqué pour essayer (`toutOuvertDansStudio` et `toutOuvertAuCreateur` dans `Reglages.luau`). Les autres joueurs gagnent des éclats avec les K.O.

## Le corps

- Un coup fort peut amocher un membre, puis l'arracher. Les lames coupent plus que les armes contondantes.
- Un bras en moins : coups plus faibles, garde fragile, pas de technique à deux mains, l'arme change de main ou tombe si elle en demande deux.
- Une jambe en moins : on boite. Les deux : on rampe, sans esquive.
- Hémorragie : la vie descend jusqu'à ce qu'on se panse ou que ça coagule, et elle peut achever.
- Un membre repousse après 16 s au calme, sur un K.O., ou d'un coup avec un éveil.

`sang = false` et `membres = false` dans `Reglages.luau` retirent le sang et les membres arrachés.

## Avant de publier

Roblox demande de remplir le questionnaire de maturité du jeu : y déclarer le sang, la violence et les membres arrachés. Le sang est volontairement stylisé (gouttes et taches unies) ; un rendu réaliste risquerait une classification plus haute ou une modération. Règles : https://create.roblox.com/docs/production/promotion/content-maturity

## Modifier

- `src/partage/Pouvoirs.luau` : les grimoires, leurs dégâts, coûts en énergie, recharges, couleurs, prix et éveils. Un nouveau grimoire se fait en copiant un bloc et en l'ajoutant à `ordre` ; son `element` et la `forme` de ses tirs choisissent les dessins.
- `src/partage/Armes.luau` : les armes et leurs chiffres ; `Modeles.luau` les dessine pièce par pièce.
- `src/partage/Reglages.luau` : points de vie, vitesse, combo, garde, récompenses, nombre de bots.
- `src/serveur/` : règles du combat, techniques, bots, sauvegarde. Le serveur décide de tout. `Blessures.luau` gère le corps, `Eveils.luau` les transformations, `Ville.luau` la destruction.
- `src/client/` : commandes, effets, interface. `Poses.luau` contient les animations (où vont les mains, les pieds, l'arme), `Postures.luau` le moteur qui les joue.
- `outils/carte.luau` : fabrique la ville.
- `outils/katana.py` : modélise le katana en 3D (`modeles/katana.glb`). Essai, pas encore branché dans le jeu.

L'énergie : une barre de 100 pour toutes les techniques. Elle remonte seule, plus vite en frappant au corps à corps, et très vite en se concentrant (mais on est presque immobile, et un coup reçu coupe tout). Les nombres sont dans `Reglages.luau`.

### La ville

Chaque dossier de `Workspace/Carte/Ville` est un objet destructible. On peut en ajouter dans Studio : un dossier, des blocs ancrés et droits (tournés de 0° seulement), et l'attribut `Genre` (`batiment`, `voiture`, `decor` ou `sol`). Un `batiment` a aussi l'attribut `HauteurEtage` ; il s'effondre quand un étage perd trop de murs. Seule la chaussée est incassable. Solidité et délai de reconstruction : `soutienMin` et `delaiReconstruction` dans `Reglages.luau`.

Après une modification ici (outils : [Lune](https://github.com/lune-org/lune) et [Rojo](https://github.com/rojo-rbx/rojo)) :

```
lune run outils/carte.luau        # seulement si la carte change
rojo build -o Eveil.rbxlx
lune run outils/essai.luau              # joue le jeu dans un faux moteur et signale les erreurs
lune run outils/essai.luau techniques   # chaque technique et chaque éveil
lune run outils/essai.luau armes        # chaque arme
lune run outils/essai.luau corps        # membres, hémorragie, pansement
lune run outils/essai.luau poses sortie.json katana:tranche1 mains:@court   # images des animations
lune run outils/essai.luau equilibre    # bots seuls, K.O. par grimoire et par arme
```

Reconstruire remplace `Eveil.rbxlx` : ce qui a été modifié à la main dans Studio doit être enregistré sous un autre nom.
