# Reprise du projet « Niveau Zéro »

Note de travail : où en est le jeu, ce qui est demandé ensuite, comment tester et livrer.
Répondre en français, court et simple. On dit « jeu mis à jour », jamais « publié ».

## Ce qui est voulu en général

- Aussi beau qu’un gros jeu, fluide sur iPhone en paysage (Safari et appli Claude) et sur Mac, le moins de bugs possible.
- Tout se détruit, puis repousse plus tard. Chaque sort a son geste et son effet.
- Gratuit seulement : aucun crédit payant (ne rien générer avec Higgsfield). Modèles gratuits en ligne plutôt que sculptés à la main ; sources permises : Poly Haven, ambientCG, Quaternius, Kenney, Hugging Face, npm, OpenGameArt (CC0). Noter chaque source dans `LISEZMOI.md`.
- Carte blanche (25 décembre 2026) : « tout ce que tu penses pouvoir être mieux refait », tant que ça n’a pas l’air fait par une IA. Donc : parti pris graphique net, noms et textes écrits avec humour et précision, pas de décor générique, pas de cercles et de dégradés partout. À faire après les Combattants : boutons et écrans du jeu, puis les parties les plus faibles.
- Une version d’essai à part, où l’on commence avec tout débloqué.

## Fait

Île, océan, villages, 1 082 sorts (et 570 de plus dans les grimoires du duel), niveau 999, armes, boss, missions, duel contre l’ordinateur ou un ami en direct, quatre personnages, sang et membres, torse percé, mana comptée, installation sur le téléphone.

- **Membres** (`js/gore.js`, `js/blessures.js`) : c’est le membre visé qui prend, jamais un autre. À chaque coup il a une chance d’être amoché, arraché ou d’éclater. Vaut pour les mages, les monstres et les boss. Un petit soin répare un membre amoché, un bon soin en fait repousser un, un très grand soin rend le corps entier. Le torse visé peut être percé de part en part (`percer`, `trouer`) : on perd du sang et la mana revient moins vite jusqu’au soin. Tout se voit pareil chez les deux joueurs.
- **Mana** (`js/jeu.js`, `manaMax` et `souffleMana`) : grandit avec le niveau, presque sans fin au niveau 999 ; en duel elle est comptée pour tout le monde. L’arme n’en coûte pas et chaque coup en rend.

- **Ultis** (`js/ultis.js`, `js/ultis-scenes.js`) : quatorze scènes, chacune en deux versions (mortelle, ou un membre et la moitié de la vie : gardien, mage à plus de 60 % de vie). Valables en solo, contre l’ordinateur (qui en lance aussi) et à deux. En ajouter une : un bloc de plus dans `ultis-scenes.js`.
- **Ailes et éveil** (`js/ailes.js`, `js/eveil.js`), demandés le 25 décembre 2026 pour le jeu normal (solo, duel, ami) : six natures originales. À reprendre comme transformation des combattants. La transformation est filmée (fin de `js/eveil.js`, demandé le 25 décembre) : quatre plans, 4 s, le monde s’arrête, un appui la passe ; plus courte pour l’adversaire et à deux. Chaque nature a son attaque, son coup spécial (second appui sur le bouton, 8 s de recharge) et son effet permanent (`js/eveil-coups.js`, essais `ec.js` en images, `eu.js` pour le bouton, `d7.js` à deux). Essais : `ev.js`, `evf.js` (images ; remplacer `@QUOI`, `@VOL`, `@RIVAL`), `evr.js` (cas délicats), `d6.js` à deux.
- **Bandes sombres en bas et en haut de l’écran** : la vraie cause était l’occlusion ambiante (`mAir` dans `js/rendu.js`), qui cherchait des points hors de l’écran et noircissait trop le sol tout près. Le rayon se réduit maintenant près de la caméra et les points hors champ sont repliés. Essai : `bord.js` (moyenne par ligne, elle doit rester plate).
- **Saccades** (signalées le 25 décembre) : quatre causes, corrigées. 1. La baisse automatique de finesse changeait le lissage et recréait toutes les cibles : tout se recompilait en pleine bagarre. 2. Chaque gardien compilait ses propres programmes à son arrivée et envoyait 33 Mo d’images d’un coup. 3. L’eau agitée ne se rendormait jamais. 4. Collisions, chemins et trous relisaient tout. Voir « Fluidité » dans `LISEZMOI.md`. Pas mesurable ici sur un vrai téléphone : demander à l’utilisateur ce qu’affiche le menu pause (images par seconde, calcul, finesse).
- **Changer d’éveil** : possible même transformé (`changer` dans `js/eveil.js`), l’autre forme arrive tout de suite avec le temps restant. Essai : `eb.js` (volets a et b).
- **Mode libre** (demandé le 25 décembre) : bouton du menu, niveau 999 avec tout, sans toucher à la partie (`entrerLibre`, `quitterLibre` dans `js/main.js`). Essai : `lib.js`.
- **Organes** (`js/organes.js`, `organeEn` et `sortir` dans `js/gore.js`, `percerMage` et `trouerE` dans `js/blessures.js`).

- **Bandes sombres, suite** : il en restait à certains crans de finesse (dernière ligne de l’image, ou une ligne au milieu). La pente du sol se lit maintenant point par point (`lieu` dans `mAir`, `js/rendu.js`). Essais : `traits.js` (volets 0, 1, 2), `trfin.js`.
- **Outils demandés par l’utilisateur** (25 décembre) : Rapier (physique des immeubles, `@dimforge/rapier3d-compat`, Apache 2.0) et ACE-Step (musique, gratuit, version GGUF à essayer sur processeur) : oui. Godot, Effekseer, Material Maker : on en reprend des idées et des ressources gratuites (licence à vérifier à chaque fois), sans changer de moteur. Promis : boucliers en nid d’abeille, publicités en hologramme, impacts façon animé, immeubles qui s’effondrent. Babylon.js, Terrain3D, Jolt : non.

## À faire maintenant : le mode Combattants

Demandes de l’utilisateur, dans ses termes :

- Un autre mode, choisi dans le menu de départ. Dans le même jeu ou dans un jeu à part, au choix, mais **mêmes graphismes, même sang, mêmes démembrements, même direction artistique, tout destructible**.
- 100 à 150 combattants, chacun avec ses pouvoirs, ses transformations et son arme. On se bat contre l’ordinateur ou contre un ami, ou on fait l’histoire.
- Une autre carte. Idée qui lui plaît : un **monde ouvert cyberpunk**, avec de grandes villes très technologiques, où l’on entre dans les bâtiments et où l’on peut tout casser.
- Modèles gratuits en ligne pour les personnages, dans le même style que ceux du jeu.

Décidé et déjà expliqué à l’utilisateur : on ne copie pas de vrais personnages d’animés (nom, apparence, panoplie de pouvoirs), même pour un usage privé, ni « le même avec une lettre changée ». Les combattants sont **originaux**, avec leur nom, leur look et leurs pouvoirs ; on peut s’inspirer du genre. L’utilisateur peut changer lui-même noms, cheveux et couleurs.

**Les grimoires (duel), demandés le 25 décembre au soir : faits.** Cinquante livres, 780 pages dont 570 nouvelles (1 652 sorts en tout), cinq raretés, don, arme, ulti et transformation par livre ; « tiré au sort » (réglage de départ) ou « au choix » dans le salon ; anti-magie (`sansmagie`), temps (`derniereheure`), copie (`autreslivres`). Essais : `gr.js` volets 0 à 3 (chaque page de chaque livre), `li.js` (écrans), `d9.js` à deux. Voir LISEZMOI pour les fichiers. Pistes : équilibre à revoir selon ses retours, sons propres à chaque livre.

**Les grimoires en solo (demandés ensuite) : faits.** Un livre tous les vingt niveaux, tiré au sort (`tirerNeuf` dans `js/grimoires.js`), jusqu’aux cinquante au niveau 999 ; une partie avancée rattrape tout de suite. Bouton livre à l’écran (ou L) et onglet dans le Deck. Bibliothèque et « appel » : `solo`, `appeler` dans `js/livres.js`. Ouvrir un livre (`prendreLivre`, `poserLivre` dans `js/main.js`) prend ses deux pages, son don, son arme, son ulti et sa métamorphose ; `J.sansLivre` garde ce qu’on avait, et les cases du deck attendent dans `DECKS`. Les pages des livres possédés (`J.mes`) vont aussi dans les decks. Dons contre les monstres : `donner`, `piquer` dans `js/jeu.js`. Force et prix des pages selon le niveau : `mesure` (`js/sorts.js`), `prix` (`js/main.js`). Pages spéciales face aux monstres : `js/contre.js`. Mode libre et version d’essai : les cinquante sont ouverts. **Pas dans Haute-Tension** (précisé par l’utilisateur). Essais : `so.js`, `so2.js`.

**En cours : « Haute-Tension », un jeu à part** (l’utilisateur préfère deux jeux). Page `combattants.html` (copie d’`index.html` avec `data-jeu="combattants"`, à refaire si `index.html` change) ; `js/quel.js` dit quel jeu la page ouvre (`COMBAT`), `js/lieu.js` donne le bon monde. Le reste du code est commun. À garder vrai : avec `COMBAT` faux, rien ne change pour l’île.

- `js/monde2.js` : relief, routes, plan des sols, neuf lieux autour de la ville (port, spatioport, dunes et paraboles, fonderie, canyon de serveurs, serres, casse, belvédère). `js/ville.js` : 83 immeubles en cellules de 6 × 4 × 6 m, façades et pièces calculées dans le nuanceur (`matVille`), lumière des rues (`eclairer`). `js/mobilier.js` : capsules volantes, réclames, lampadaires, toits, pylône, anneau, tous dessinés par le code (`Forme`).
- **Direction voulue par l’utilisateur (25 décembre)** : « une vibe de cyberpunk, hyper lumineux, robotique et futuriste ». Donc nuit par défaut, sol mouillé qui reflète, néons partout (cyan, rose vif, jaune acide, orange), hologrammes géants, écrans sur des façades entières, robots (drones, androïdes, géants), traînées de lumière. Vrai monde ouvert dans ce style, pas seulement la ville.
- **Netteté et fluidité de la ville (signalé : « pixelisé et ça bug »)** : le jeu baissait la finesse parce que la ville était trop lourde. Corrigé : 1. l’image se recompose sur plusieurs images de suite (`mTem` dans `js/rendu.js`, seulement ici) : la scène est dessinée plus petite et décalée d’une fraction de point, l’image finale garde sa taille (`SORTIE` dans `js/main.js`), plus de lissage matériel ; `rendu.mob` donne les corps qui bougent. 2. `js/foule.js` ne garde que les robots, capsules et meubles visibles (1,1 million de triangles → 0,4). 3. Les immeubles sont dessinés en premier (`renderOrder` −10), ce qu’ils cachent n’est plus calculé. 4. Dans la rue, la matière de terrain sous le bitume est sautée (`rueV` dans `js/terrain.js`). 5. Images moins lourdes (457 → 270 Mo). Mesures : `gpuv.js`, `tri3.js`, `parts.js`, `mem.js`, `taa.js`, avec la page `combattants.html`. Attendre le retour sur vrai téléphone.
- **Première version jouable (25 décembre au soir)** : accueil, choix parmi les 20 combattants (`js/choix.js`, `tension.css`, portraits `img/combattants.webp` faits par `essais/tetes.js` puis `atelier/planche.py`), combat contre l'ordinateur, « Versus » à deux, promenade dans la ville (`entrerVille` dans `js/main.js`). Page : `python atelier/tension.py` refait `combattants.html` depuis `index.html` ; `python atelier/tension-fichiers.py <dossier>` rassemble les fichiers de son artefact. Les cellules cassées sont échangées à deux (`nouvelles`/`perdre` dans `js/ville-casse.js`). Essais : `ht.js` (page `combattants.html`), `d10.js` (`PAGE=/niveau-zero/combattants.html node deux.mjs ./d10.js`).
- **Coups, pièces, boucliers (26 décembre)** : arrêt à l'impact (`lien.impact`, `arret` dans `js/main.js` : 0,05 s puis 0,10 à 0,15 s, 0,42 s de repos, jamais en ligne), secousse liée et poussée de caméra (`secousse`, `pousser` dans `js/jeu.js`), réglage « Secousses et flashs » dans la pause. Meubles : `js/logis.js` (12 meubles, usage par style d'immeuble et boutiques au rez-de-chaussée ; bousculés, brisés en fonçant ou par un sort). Bouclier en alvéoles : `sphere`, mode 3 dans `js/effets.js`. Le sol des étages clignotait (hauteur pile sur le bord d'une cellule) : corrigé. Essais : `logis.js`, `choc.js`.
- **Quarante combattants (26 décembre)** : vingt de plus, chacun avec une magie que personne d'autre n'a (aimant, papier, fil, os, venin, musique, miroir, bêtes, dragons, gravité, hasard, cuisine, rouille, vapeur, verre, miel, cerise, or, espace, éclipse) ; leurs sorts viennent des pages de grimoires (importées par `js/combattants.js`), sans livre. Couleurs : jamais une seule teinte des pieds à la tête. Portraits : `essais/tetes.js` (volets `0,14 14,27 27,40`) prend le corps seul et son contour, `planche.py` le pose sur un aplat. File sur deux rangs ; au-delà de soixante il faudra des pages ou un tri. Barrettes et rubans de Nyx : matière 15 (`orner` dans `js/troupe.js`, `js/heros.js`). Essai : `comb.js` (volets `20,27` etc.). Magies encore libres : feu, eau, sang, corail, aurore, cristalrose, nature, sel, champignons, copie.
- **Immeubles qui tombent (26 décembre, signalé : « il traverse la map »)** : dans `js/ville-casse.js`, un morceau d'immeuble est maintenant un vrai corps solide (`peser`, `majChute`, `pas`, `briser`) : poids, élan, contacts avec le sol, les murs et les autres morceaux, il verse, se casse en gros blocs et reste en ruine 90 s ; on bute dessus, on monte dessus, un sort l'entame. Dix-huit morceaux au plus. À deux, chacun calcule sa chute de son côté. Essai : `chute.js` (volet = numéro de tour), `pireSous` doit rester à 0.
- **Flou dans la ville (26 décembre, signalé deux fois)** : trois causes. 1. Le réglage automatique baissait au moindre ralentissement et gardait ce cran d'une partie à l'autre : il ignore maintenant le chargement (`patienter`), ne baisse plus quand c'est le calcul qui traîne, remonte après 8 s, et part d'une nouvelle clé (`cran3`) ; jamais moins d'environ 1 point par point d'écran. 2. L'image finale s'arrêtait à 2 points par pixel : 2,5 maintenant (halo et brume gardent l'ancienne taille). 3. Le miroir des flaques était minuscule aux crans bas : tailles à lui (`NIVEAUX[i].reflet`). Plus de flou de vitesse en vol ni aux chocs, seulement à l'élan. Essais : `net.js` (volet « cran,mouvement »), `node regl.mjs` (réglage automatique joué sans navigateur). Pas encore vu sur un vrai téléphone : l'écran Pause dit les images par seconde et la finesse, demander une capture si c'est encore flou.
- **« Trop de pouvoirs qui se ressemblent » (26 décembre)**, pour les deux jeux : 1. `js/signatures.js` : un impact propre à chacune des 57 magies (`EMPREINTES`), une façon de voler (`VOLS`) et une traînée ; `EL[k].cle` est la magie elle-même, `EL[k].id` sa magie mère (ce qu'elle fait). Le vol finit toujours où l'on vise. 2. `js/formes4.js` : dix-neuf attaques neuves (convoi, dominos, étau, fouet, grappin, bulle, rouleau, tourelle, plongeon, aileron, encerclement, grappe, rideau, marque, orgue, manège, billard, ascenseur, semis), leurs moules dans `M` (`js/pouvoirs4.js` : cov dmn eta fue grp bul rou tou2 plo ail ecl gpe rid mrq org mng bil asc sem) ; 75 sorts ont changé de moule (`pouvoirs3.js`, `grimoires1.js`, `grimoires2.js`), jamais de place : les decks gardés restent bons. Saisir un autre joueur : `tenir` (5e nombre de `attente.tr` : tenu, rien ne s'arrache). Essais : `sig.js` (volets 0 à 3, planche des impacts), `vol.js` (arrive-t-il ?), `f4.js` (0 à 2, planche des attaques), `f5.js` (contre un joueur). Pour voir les doublons : compter les formes par combattant.
- Reste : enseigne en 3D, les autres lieux en cyberpunk, musique (ACE-Step), puis les autres combattants et l’histoire.
- Règles d’impact retenues : petit coup sans arrêt, coup normal 0,05 s, gros coup 0,10 à 0,15 s, un seul maître du temps ; secousse = force au carré, qui décroît ; réglage pour réduire secousses et flashs.
- Voir une vue : `/tmp/essais/vv.sh` (éphémère) lance `j.mjs` avec `PAGE=/niveau-zero/combattants.html` et place la caméra.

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
- Ultis : `bash ul.sh rodeur 1 0,1,2,3,4 5,6,7,8,9 10,11,12,13` (ou `mage`, `azgarod`, et 0 pour la version non mortelle) écrit une planche d’images par ulti dans `$S/v/pl_*.jpg`. `uo.js` : lancer, rater, esquiver, organes. `uv.js` : bouton et page de choix. `node deux.mjs ./d5.js` : à deux, coupure comprise.
- `S=/tmp/essais node fin.mjs` : ouvre le jeu et la version d’essai comme un joueur.
- Série complète : `go7 go10 man ui2 bl2 entz0 entz1 entz2 entz3 tact save boss_0 boss_4 casse cin2 chm hab ma0 ma1 gp_a gp_b gp_c vues ec_t tri2 vieux uo uv go10 go11 dk8 deck3 dk9 dbl du1`, puis `mis.sh`, `d2.js`, `fin.mjs`.
- Pour travailler pendant un test : copier le jeu dans `$S/gel/niveau-zero` et passer `PAGE=/s/gel/niveau-zero/index.html` (`PRE=/s/gel` pour `deux.mjs`).
- Sans carte graphique ici : la fluidité réelle sur iPhone ne se mesure pas. Le chargement prend environ 50 s.
- Ne pas afficher `creatures.js`, `interieurs.js`, `mouvements.js`, `corps*.js` : ce sont des données, très longues.

## Livrer

Trois artefacts privés, à mettre à jour ensemble avec `publish_files`, en n’envoyant que les fichiers changés (comparer avec `list_files`) :

- Jeu : `9e07aff0-58ef-4100-ad96-afb9536084c8`
- Version d’essai : `52d09a31-bb4c-4bf9-aad7-bd1888b70b2f`
- Haute-Tension : `35ddd239-3945-4f08-84c2-6121029208b2` (`python atelier/tension-fichiers.py <dossier>` rassemble les fichiers ; `combattants.html` y devient `index.html`)

La version d’essai ne diffère que par `index.html` (titre, description, h1 « Banc d’essai », texte d’accueil) et `js/mode.js`. Ne jamais lui envoyer ces deux fichiers du jeu principal. `atelier/` et `LISEZMOI.md` ne vont pas dans les artefacts. `room` est déclaré sur les deux, pour jouer à deux.

Troisième endroit : le site GitHub (`https://loup08.github.io/github-slideshow/niveau-zero/`), servi depuis la branche `claude/intelligent-euler-lkysgj` (pas `main` : partagée avec Bagarre et le carnet, `site.sh` ne touche que `niveau-zero/`), public. L’utilisateur veut l’y installer sur son téléphone. Accord donné une fois pour toutes par l’utilisateur (25 décembre 2026) : à chaque étape finie et testée, y pousser aussi le jeu, sans redemander. `bash atelier/site.sh "message"` le fait (seulement `niveau-zero/`, sans `atelier/`), une fois l’étape enregistrée ici. Jamais une étape à moitié faite. Là-bas le jeu à deux passe par `js/salle-directe.js` (PeerJS, sans compte) et la partie se garde dans l’appareil. Essais : `DIRECT=1 node deux.mjs ./d2.js` et `node horsligne.mjs`.

Git : tout est sur la branche `claude/loving-heisenberg-obxpfb`. Pas de demande de fusion sans que l’utilisateur la demande.
