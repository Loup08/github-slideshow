# Reprise du projet « Niveau Zéro »

Note de travail : où en est le jeu, ce qui est demandé ensuite, comment tester et livrer.
Répondre en français, court et simple. On dit « jeu mis à jour », jamais « publié ».

## Ce qui est voulu en général

- Aussi beau qu’un gros jeu, fluide sur iPhone en paysage (Safari et appli Claude) et sur Mac, le moins de bugs possible.
- Tout se détruit, puis repousse plus tard. Chaque sort a son geste et son effet.
- Gratuit seulement : aucun crédit payant (ne rien générer avec Higgsfield). Modèles gratuits en ligne plutôt que sculptés à la main ; sources permises : Poly Haven, ambientCG, Quaternius, Kenney, Hugging Face, npm. Noter chaque source dans `LISEZMOI.md`.
- Une version d’essai à part, où l’on commence avec tout débloqué.

## Fait

Île, océan, villages, 1 082 sorts, niveau 999, armes, boss, missions, duel contre l’ordinateur ou un ami en direct, quatre personnages, sang et membres, torse percé, mana comptée, installation sur le téléphone.

- **Membres** (`js/gore.js`, `js/blessures.js`) : c’est le membre visé qui prend, jamais un autre. À chaque coup il a une chance d’être amoché, arraché ou d’éclater. Vaut pour les mages, les monstres et les boss. Un petit soin répare un membre amoché, un bon soin en fait repousser un, un très grand soin rend le corps entier. Le torse visé peut être percé de part en part (`percer`, `trouer`) : on perd du sang et la mana revient moins vite jusqu’au soin. Tout se voit pareil chez les deux joueurs.
- **Mana** (`js/jeu.js`, `manaMax` et `souffleMana`) : grandit avec le niveau, presque sans fin au niveau 999 ; en duel elle est comptée pour tout le monde. L’arme n’en coûte pas et chaque coup en rend.

## À faire en premier : les ultis en cinématique

Demande de l’utilisateur : des attaques spéciales « un peu à la Mortal Kombat » ou comme dans les jeux de combat d’animé. On lance l’ulti ; **si elle touche**, une cinématique démarre et montre l’attaque de près. Exemple donné : il attrape le bras de l’adversaire et l’arrache, on voit l’os ressortir et le sang couler ; il peut arracher la tête. Prendre 10 à 15 des sorts les plus stylés et les plus gore parmi les 1 082, chacun avec sa cinématique. L’ulti tue, ou amoche très fort.

Avec, demandé en même temps : **les organes**. Un trou dans le torse a une chance d’arracher le cœur, et là c’est la mort instantanée ; pareil pour les autres organes, avec chacun son effet, « un truc stylé à mort, avec des belles animations ». Aujourd’hui `trouer` donne la place du trou (`u`, `v` : part de la largeur et de la hauteur du torse), donc de quoi savoir quel organe est touché. Idées : cœur (mort ; sur un boss, gros dégâts), poumon (souffle court, mana lente), foie ou ventre (saigne plus vite) ; l’organe sort en vrai objet 3D, le cœur bat encore. À deux, celui qui est touché décide et l’autre page le montre.

Piste :

- Une jauge d’ulti qui se remplit en frappant et en encaissant, un bouton à part, un coup d’amorce qu’on peut esquiver. Raté : rien ne démarre.
- Une cinématique = une suite de plans (caméra, geste du lanceur, geste de la victime, moment où ça lâche), écrite en données. `js/cine.js` a déjà la caméra des arrivées de boss, `js/bras.js` tient les bras sur une cible, `js/mouvements.js` et `js/gestes.js` ont les gestes, `js/gore.js` sait détacher, faire éclater, percer (`percer`) et montrer l’os.
- Mêmes ultis sur les mages, les monstres et les boss (adapter à la taille ; sur un boss, un membre plutôt que la mort).
- À deux : l’attaquant décide que ça touche, les deux pages jouent la même cinématique en même temps, puis la victime applique le résultat. Prévoir la coupure de connexion en plein milieu.
- Deux à cinq secondes, passable d’un toucher en solo. Respecter le réglage « Sang : Non ».

## Ensuite : le mode Combattants

Demandes de l’utilisateur, dans ses termes :

- Un autre mode, choisi dans le menu de départ. Dans le même jeu ou dans un jeu à part, au choix, mais **mêmes graphismes, même sang, mêmes démembrements, même direction artistique, tout destructible**.
- 100 à 150 combattants, chacun avec ses pouvoirs, ses transformations et son arme. On se bat contre l’ordinateur ou contre un ami, ou on fait l’histoire.
- Une autre carte. Idée qui lui plaît : un **monde ouvert cyberpunk**, avec de grandes villes très technologiques, où l’on entre dans les bâtiments et où l’on peut tout casser.
- Modèles gratuits en ligne pour les personnages, dans le même style que ceux du jeu.

Décidé et déjà expliqué à l’utilisateur : on ne copie pas de vrais personnages d’animés (nom, apparence, panoplie de pouvoirs), même pour un usage privé, ni « le même avec une lettre changée ». Les combattants sont **originaux**, avec leur nom, leur look et leurs pouvoirs ; on peut s’inspirer du genre. L’utilisateur peut changer lui-même noms, cheveux et couleurs.

Piste :

1. Garder le même jeu : le menu de départ propose « Aventure », « Duel », « Combattants ». Le moteur (terrain, sorts, sang, réseau, rendu) sert tel quel.
2. Combattants = corps × coiffure × couleurs × taille, environ huit sorts à eux choisis parmi les 1 082 (`js/pouvoirs*.js`, `js/legendes.js`), une transformation, une arme. Chercher d’abord d’autres corps gratuits du même style, pour ne pas avoir 120 fois les quatre mêmes silhouettes. Voir `atelier/combattants.py` et `atelier/heros.py` pour l’import d’un modèle VRoid.
3. Fiche par combattant dans un seul fichier de données, et un éditeur (nom, cheveux, couleurs) gardé dans la sauvegarde.
4. Ville : `js/monde.js`, `js/maisons.js`, `js/murs.js`, `js/pieces.js`, `js/interieurs.js` montrent comment les bâtiments sont faits de blocs destructibles et ont un intérieur. Néons, pluie, reflets mouillés, circulation.
5. Livrer par étapes jouables : la ville et une vingtaine de combattants, puis les autres, puis l’histoire.

## Tester

Tout est dans `atelier/essais/`. Les résultats vont dans `$S` (`/tmp/essais` par défaut).

- `bash lint.sh` : deux erreurs « claude is not defined » sont normales (sauvegarde.js).
- `node j.mjs script.js [largeur hauteur]` : ouvre le jeu et lance un script. Dedans : `B` (tout le jeu), `pas(s)`, `photo(nom)`, `cap(nom)`, `ecran(nom)`.
- `bash lot.sh ui2 bl2 entz0 …` : plusieurs scripts, trois à la fois, pas plus.
- `TPS=200 bash mis.sh h0 h3 a0` : missions.
- `node deux.mjs ./d2.js` (et `./d4.js` pour le torse) : deux joueurs sur la même île (plus de deux minutes : à lancer en fond).
- `S=/tmp/essais node fin.mjs` : ouvre le jeu et la version d’essai comme un joueur.
- Série complète : `go7 go10 man ui2 bl2 entz0 entz1 entz2 entz3 tact save boss_0 boss_4 casse cin2 chm hab ma0 ma1 gp_a gp_b gp_c vues ec_t tri2 vieux dk8 deck3 dk9 dbl du1`, puis `mis.sh`, `d2.js`, `fin.mjs`.
- Pour travailler pendant un test : copier le jeu dans `$S/gel/niveau-zero` et passer `PAGE=/s/gel/niveau-zero/index.html` (`PRE=/s/gel` pour `deux.mjs`).
- Sans carte graphique ici : la fluidité réelle sur iPhone ne se mesure pas. Le chargement prend environ 50 s.
- Ne pas afficher `creatures.js`, `interieurs.js`, `mouvements.js`, `corps*.js` : ce sont des données, très longues.

## Livrer

Deux artefacts privés, à mettre à jour ensemble avec `publish_files`, en n’envoyant que les fichiers changés (comparer avec `list_files`) :

- Jeu : `9e07aff0-58ef-4100-ad96-afb9536084c8`
- Version d’essai : `52d09a31-bb4c-4bf9-aad7-bd1888b70b2f`

La version d’essai ne diffère que par `index.html` (titre, description, h1 « Banc d’essai », texte d’accueil) et `js/mode.js`. Ne jamais lui envoyer ces deux fichiers du jeu principal. `atelier/` et `LISEZMOI.md` ne vont pas dans les artefacts. `room` est déclaré sur les deux, pour jouer à deux.

Troisième endroit : le site GitHub (`https://loup08.github.io/github-slideshow/niveau-zero/`), servi depuis la branche `main`, public. L’utilisateur veut l’y installer sur son téléphone. N’y pousser qu’avec son accord. Là-bas le jeu à deux passe par `js/salle-directe.js` (PeerJS, sans compte) et la partie se garde dans l’appareil. Essais : `DIRECT=1 node deux.mjs ./d2.js` et `node horsligne.mjs`.

Git : tout est sur la branche `claude/loving-heisenberg-obxpfb`. Pas de demande de fusion sans que l’utilisateur la demande.
