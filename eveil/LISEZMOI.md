# Éveil

Jeu Roblox de combat JcJ avec des pouvoirs d'animé : quatre pouvoirs originaux, une arène flottante, des bots pour jouer même seul.

## Y jouer

Ouvrir `Eveil.rbxlx` dans Roblox Studio (Fichier > Ouvrir depuis un fichier), puis F5.

| | AZERTY | Manette |
|---|---|---|
| Frapper (combo de 4, maintenir possible) | clic gauche | R2 |
| Techniques 1, 2, 3 | E, R, F | X, Y, R1 |
| Ultime, jauge pleine | G | L1 |
| Esquive | A | B |
| Garde | C | L2 |
| Changer de pouvoir | B | |

Sur téléphone, des boutons s'affichent à l'écran.

Pour que la progression soit enregistrée : publier le jeu, puis activer « Enable Studio Access to API Services » dans les paramètres du jeu, onglet Sécurité. Sans cela le jeu marche, sans sauvegarde.

## Modifier

- `src/partage/Pouvoirs.luau` : les pouvoirs, leurs dégâts, recharges, couleurs et prix. Un nouveau pouvoir se fait en copiant un bloc ; ses dessins d'effets se choisissent par son identifiant dans `src/client/Effets.luau`.
- `src/partage/Reglages.luau` : points de vie, vitesse, combo, garde, récompenses, nombre de bots.
- `src/serveur/` : règles du combat, techniques, bots, sauvegarde. Le serveur décide de tout.
- `src/client/` : commandes, effets, animations, interface.
- `outils/carte.luau` : fabrique la carte.

Après une modification ici (outils : [Lune](https://github.com/lune-org/lune) et [Rojo](https://github.com/rojo-rbx/rojo)) :

```
lune run outils/carte.luau        # seulement si la carte change
rojo build -o Eveil.rbxlx
lune run outils/essai.luau        # joue le jeu dans un faux moteur et signale les erreurs
```

Reconstruire remplace `Eveil.rbxlx` : ce qui a été modifié à la main dans Studio doit être enregistré sous un autre nom.
