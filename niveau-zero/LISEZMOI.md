# Niveau Zéro

Un mage commence au niveau 0 avec une étincelle et finit au niveau 999, capable d'effacer le monde. Jeu 3D en monde ouvert, au navigateur, pour téléphone en paysage (tenu debout, l'image se tourne toute seule) et pour ordinateur.

## Jouer
- Pouce gauche : marcher. Pouce droit : regarder. Étoile : attaquer, ou jeter ce que l'on porte.
- Huit cercles : les pouvoirs équipés. Quatre decks enregistrés, le rond numéroté (ou B) passe de l'un à l'autre. Livre : choisir parmi les 1 082, par niveau, par élément ou par nom.
- Corps à corps : onze armes, chacune avec sa garde, ses enchaînements et ses effets. Le bouton d'arme (touche X) passe de la magie à l'arme, V prend la suivante.
- Fusions : deux éléments lancés coup sur coup en créent un troisième, 40 en tout, à découvrir. Quatorze secrets s'obtiennent en résolvant une énigme (page Deck).
- Ulti : la jauge monte quand on frappe et quand on encaisse. Pleine, on bondit ; si ça touche, une scène de quelques secondes tue ou amoche très fort. Raté, elle retombe à moitié.
- Éveil : démon, ange, spectre, dragon, esprit ou astre, au choix dans la page Deck. Il se réveille tout seul au bord de la mort, ou quand on l’appelle : une courte scène montre la transformation (un appui la passe), puis vingt secondes de force et une minute de repos. Ses ailes sortent à chaque envol. Tant qu’il dure, l’étoile n’attaque plus pareil, chaque coup d’arme lâche une vague, et le bouton de l’éveil lance un coup spécial : griffes et appel du sang pour le démon, lances et verdict pour l’ange, rayon et passage de l’autre côté pour le spectre, souffle et chute pour le dragon, graines et forêt soudaine pour l’esprit, lames d’étoile pour l’astre.
- Mode libre : dans le menu, niveau 999 avec tous les pouvoirs, sans attente si on veut. La partie d’aventure n’y change pas.
- Clavier : T ulti, Y éveil, ZQSD/WASD, souris, E attaque, 1 à 8 pouvoirs, Espace saut, F vol, G deck, R parler, M carte, Échap pause.
- Histoire en 8 chapitres, 20 missions annexes, sept boss, voyage rapide depuis la carte.
- Le relief et les villages détruits reviennent quand on relance le jeu, ou avec « reconstruire » dans la pause.

- Ciel vivant : le jour, la nuit, la pluie, l'orage et l'arc-en-ciel se suivent tout seuls.

## Le monde sous la mer

Plonger : regarder vers le bas en avançant dans l'eau, ou voler droit dedans. On nage là où l'on regarde ; saut remonte, C descend. `js/fond.js` tient le relief du fond (une hauteur tous les 3 m, creusée elle aussi par les sorts), `js/abysse.js` le dessine et `js/ocean.js` le peuple : coraux, algues, bancs de poissons, méduses, requins, raies, baleine, cité engloutie, épave, fumeurs noirs, douze coffres. Rien n'en est dessiné tant qu'on est à l'air libre. `atelier/marins.py` fabrique `js/marins.js`.

## Les chemins des ennemis

`js/chemins.js` tient une petite carte de 76 × 76 cases d'un mètre autour du mage, relue par bandes en continu (le monde se casse, rien ne peut être calculé d'avance). Les ennemis à pied la descendent pour contourner maisons, rochers et eau profonde.

## Les scènes de cinéma

`js/cine.js` filme avec le moteur du jeu, rien n'est précalculé. L'ouverture (13 plans) se lance à la première partie et se revoit depuis le menu pause ; chaque gardien a son arrivée en trois plans. Une touche, Échap ou « Passer » coupe la scène et rend la partie telle qu'elle était. Le flou d'arrière-plan n'existe que pendant ces scènes : il ne coûte rien en jeu.

## Sauvegarde
`js/sauvegarde.js` garde la partie sur l'appareil et, si la page est ouverte dans Claude avec un compte, dans l'espace privé de ce compte : la plus récente des deux gagne. Hors de Claude, la partie reste sur l'appareil.

## Fichiers
- `js/terrain.js` : le monde en voxels, creusé, coupé, arraché et retriangulé en direct. `js/ciel.js` : ciel, nuages, mer, lave.
- `js/eau.js` : l'eau qui coule, remplit et s'infiltre, les traces de feu, de gel et d'eau, les rides. `js/nature.js` : ce que les sorts et les pas font au monde. `js/faune.js` : oiseaux, papillons, poissons.
- `js/son.js` : bruitages, ambiances et musique lus dans `sons/`, fabriqués par `atelier/sons.py`.
- `js/deck.js` : page « Mon deck » : les huit sorts du combat, les quatre decks, les armes, les fusions, les secrets.
- `js/armes.js` + `js/corps-armes.js` : les armes, leurs coups et leurs traînées. `js/fusions.js` : fusions, sorts secrets et façon de les gagner (ajouter à la fin des listes : les parties gardent les numéros).
- `js/decor.js` : pose et dessin des maisons, arbres, herbe, gravats. `js/pieces.js` : la forme des bâtiments, dont la collection où piochent au hasard les sorts de construction. `js/solides.js` et `js/murs.js` : murs, planchers et toits solides.
- Ajouter un modèle à la collection : une ligne dans `COLLECTION` (`js/pieces.js`), son nom dans `FAMILLE` (`js/sorts.js`), puis `node atelier/formes.mjs <dossier>` et `python atelier/occlusion.py <dossier>` pour ses ombres douces.
- Fluidité : `cadrerChamp` (`js/commun.js`) dit ce qui est dans le champ, rien d'autre n'est envoyé à la carte graphique ; `Carreaux` n'envoie que les bouts de cartes qui ont changé. Ne jamais relire la carte graphique (`getParameter`, `readPixels`) pendant le jeu : elle fait attendre tout le téléphone. Rien ne se recrée en jeu : quand la carte graphique peine, `doser` (`js/main.js`) dessine la scène sur une part plus petite de sa cible (`rendu.part`) dès la deuxième image en retard, puis lui rend sa taille ; le lissage (`msaa`) ne change jamais en cours de partie, sinon le téléphone recompile tout. Tous les programmes sont compilés au chargement (`chauffer`) : un nombre d’os ou une option propre à un modèle passe en `uniform`, jamais en `defines`. Les grandes images montent sur la carte graphique une par une (`envoi.f` dans `js/troupe.js`). Essais : `hoquets.js` + `ho_*.js` (compilations, envois et pics en jeu, doivent rester à zéro), `perf.js` (temps de calcul), `dose.js`. `js/troupe.js` + `js/creatures.js` : créatures et animations.
- Relief : `js/ouvrier.js` (un ou deux ouvriers à côté du jeu) retriangule le sol cassé avec `js/mailler.js` ; sans ouvriers, le jeu le fait lui-même. `js/allege.js` : versions légères des bâtiments et des créatures pour le lointain, le reflet et les ombres, écrites par `atelier/alleger.mjs` (à relancer si un modèle change).
- `js/animaux.js` + `js/betes.js` : cerfs, renards, chevaux, sangliers, moutons, vaches (sculptés par `atelier/animaux.py`), leur pelage et leur vie. `js/maisons.js` : intérieurs meublés, portes et vue en coupe.
- `js/corps.js` + `js/mouvements.js` : les vrais mouvements joués par le mage.
- `js/boss.js` + `js/corps-*.js` : les sept boss, leurs déplacements et leurs attaques.
- `js/pouvoirs.js` : les 200 premiers pouvoirs ; `js/pouvoirs2.js` : les 100 d'au-delà du niveau 200, joués par `js/legendes.js` (formes) et `js/prodiges.js` (matières) ; `js/pouvoirs3.js` : un sort par niveau de 200 à 998, une ligne chacun, `js/pouvoirs4.js` : leurs réglages, gestes et couleurs, `js/formes3.js` : vingt formes de plus. `js/sorts.js` : leurs effets. `js/gestes.js` : gestes du mage. `js/magie.js`, `js/modeles.js` : sorts modélisés.
- `js/recits.js` : textes. `js/missions.js` : moteur des missions. `js/journal.js` : dialogues, suivi, carte.
- `js/jeu.js` : héros, ennemis, failles. `js/effets.js` : particules. `js/main.js` : écran et commandes.
- `atelier/` : scripts Blender (bpy) qui fabriquent créatures, boss, monde, carte et cercles. Inutiles pour jouer. `atelier/heros.py` fait le héros à partir d’un modèle VRoid. `atelier/combattants.py` fait de même pour Naël, Aube et Nyx, sur le même squelette.
- `js/gore.js` (ce qu’on voit : sang, morceaux, moignons, lances plantées) et `js/blessures.js` (ce que ça change). Le membre touché est celui qui se trouve sous le viseur ; à chaque coup il a une chance d’être amoché, arraché ou d’éclater. Une main en moins : plus de sorts à deux mains. Une jambe en moins : on boite ; aucune : on rampe. Un soin ou du repos fait repousser. Réglage « Sang » dans la pause.
- `js/ultis.js` (la jauge, l’amorce qu’on esquive, le moteur des scènes) et `js/ultis-scenes.js` (les quatorze ultis, écrits en données : gestes, caméra, instants). Touche T ou grand cercle ; on choisit le sien dans la page Deck, onglet Ultis. Celui qui lance prend la taille de sa proie : une scène vaut pour un mage, un monstre ou un gardien. À deux, l’attaquant dit que ça touche, les deux pages jouent la même scène, la victime applique le résultat.
- `js/eveil-coups.js` : ce que chaque nature lance et ce qu’elle fait toute seule (`COUPS`, formes `ev_…` et `eu_…`, `PASSIF`).
- `js/eveil.js` : les six éveils, leurs bonus et leur déroulement, pour le joueur, l’ordinateur et l’ami en direct (`crochet.eveil` dans `js/jeu.js`). `js/ailes.js` : leurs ailes, cornes, halos et masque, dessinés par le code. Ajouter un éveil : une ligne dans `EVEILS`, et une forme dans `AILES` ou `TETES` s’il en faut une nouvelle.
- `js/organes.js` : cœur, poumons, foie, boyaux, colonne, os, sculptés au chargement. Un trou dans le torse peut emporter l’organe qui se trouve derrière (`organeEn` dans `js/gore.js`) : cœur, mort immédiate ; poumon, souffle court et mana lente ; foie ou boyaux, on saigne plus vite ; colonne, les jambes lâchent un moment.
- `js/salle-directe.js` : jouer à deux hors de Claude, par liaison directe entre appareils (PeerJS, licence MIT, `lib/peerjs.min.js`). `js/installe.js`, `service.js`, `manifest.json` : installation sur l’écran d’accueil et jeu sans réseau, hors de Claude seulement.
- Grimoires (duel, et partie solo : un livre tous les vingt niveaux) : cinquante livres, une seule magie chacun, 13 à 16 pages. `js/grimoires1.js` et `js/grimoires2.js` : les livres et leurs pages, une ligne chacune (nom | moule | phrase | réglages). `js/grimoires.js` : les seize magies nouvelles, les raretés (38, 30, 20, 9, 3 %), les pages rangées en deux fois huit, le tirage. `js/contre.js` : couper, renvoyer, sceller, vider la mana, rembobiner, copier, hasard, pesanteur. `js/objets.js` : treize objets lancés, dessinés par le code. `js/blasons.js` : les blasons. `js/livre3d.js` : le livre qui flotte près du mage. `js/livres.js` : la bibliothèque et le tirage à l’écran. Les dons (`don` : dégâts, vie volée, épines, poison, gel…) sont appliqués dans `js/duel.js` et `js/jeu.js` par `J.grB`. À deux, l’hôte envoie une graine : les deux téléphones tirent les mêmes livres. Ces 570 pages n’existent que dans les livres, le mode libre et la version d’essai (`possede` dans `js/fusions.js`). Ajouter toujours à la fin : les parties gardent les numéros des sorts.
- Haute-Tension (`combattants.html`) : second jeu, même moteur. `js/quel.js` (`COMBAT`) dit lequel la page ouvre. Portraits, corps et coiffures : modèles VRoid CC0. Polices Barlow Condensed et Tilt Neon : licence OFL. `js/regles.js` : la règle et l’attaque de base de chaque combattant ; `js/exclusifs.js` : ses deux techniques (chargés seulement ici). `js/quartiers.js` : la ligne 9, les réacteurs, le marché et le chat, dessinés par le code. `js/foule.js` : rien n’est envoyé à la carte graphique s’il est trop loin ou hors de l’image.
- `js/forces.js` : ce que la tornade, le trou noir, le vent et le feu font au reste du monde (attirer, avaler, attiser, grimper aux murs).
- `js/bestiaire.js`, `js/etreintes.js`, `js/tombes.js`, `js/variantes.js` : les formes propres à un sort (bêtes, mains, objets qui tombent, façons de faire une vague, une lame, une pluie…). `js/propres.js` dit quel sort prend laquelle.
- `js/jets.js` : 48 façons de tirer. `js/cascades.js` : l’eau (ou la lave) qui passe un bord et tombe. Les liquides (lave, acide, miel…) sont la table `NATURES` de `js/eau.js`.
- `js/parures.js` : les ailes et la coiffe de chaque magie. En ajouter une : une forme dans `AILES` ou `TETES`, une ligne dans `PARURES`.
- `js/sauts.js` : ce qui rebondit et ce qui jaillit du sol, un sort à la fois.
- `js/emprises.js`, `js/elans.js`, `js/escortes.js` : zones, marques, files, domaines, gardiens, légions, nuées, rayons, un code par sort. `js/compagnons.js` : les alliés appelés, chacun son corps et sa façon de se battre.
- `js/sculptures.js` + `js/sculpt.js` : les bêtes et objets des sorts, fondus en une seule forme par `atelier/sculpter.mjs` (à relancer quand une figure change).
- `js/convoi.js` : le relief et la ville, des centaines de morceaux dessinés en quelques envois. `js/calc.js` : la longueur d’un vecteur, à la place de `Math.hypot`.
- `js/echine.js` : le corps continu des dragons et des serpents.
- Hauteur du sol pour un sort : `solSort` (`js/sorts.js`), qui monte avec les combattants quand ils volent.
- Arrêt du temps : `U.uTemps` est l’horloge de l’image, `U.uTempsM` celle du monde (vent, eau, bêtes, feuilles, gens). `main.js` calcule à chaque pas la vitesse du monde (`monde.v` dans `js/effets.js`) d’après le mage le plus lent ; à zéro, tout s’arrête sauf celui qui a lancé le sort. Ce qui bouge dans le monde doit lire `uTempsM` ou multiplier son pas par `monde.v`. En duel, `monde.fige` dit quel mage est pris dans l’arrêt : ni corps, ni sorts, ni commandes ; il perd au plus un tiers de sa vie par arrêt.
- `js/mages.js`, `js/duel.js`, `js/machine.js`, `js/reseau.js`, `js/salon.js` : le duel. Plusieurs mages dans le même moteur, les règles, l’ordinateur, la partie en direct, les menus.

## Version d'essai
`bash atelier/essai.sh <dossier>` écrit une copie du jeu qui démarre au niveau 999, tous les pouvoirs ouverts, avec un panneau pour les passer en revue (`js/mode.js`, `js/bac.js`).

Pas d'étape de construction : servir le dossier avec n'importe quel serveur statique. `index.html?essai` expose `window.B` pour les tests.

three.js : licence MIT (`lib/three-LICENSE.txt`). Polices : licence OFL. Musiques et sons : adaptés de 0 A.D. et de Flare (CC BY-SA 3.0) et de Sonic Pi (CC0), voir `sons/CREDITS.txt`. Rochers, fougères, buissons, fleurs, souches et troncs : modèles scannés de Poly Haven (CC0), allégés par `atelier/plantes.py`. Baleine, requin, raie, épave et coffres : modèles scannés de Poly Haven (CC0), repris par `atelier/marins.py`. Pierre, herbe, terre, bois, toits et écorce : surfaces scannées de Poly Haven (CC0), assemblées par `atelier/matieres.py`. Héros : base « AvatarSample_C » du projet VRoid de pixiv (libre : modification, partage et usage commercial autorisés, crédit facultatif), rhabillée par `atelier/heros.py`. Arbres : scans Poly Haven (CC0 : jacaranda_tree, island_tree_01 et 02, tree_small_02, fir_sapling_medium), allégés par `atelier/arbres_scans.py` et `atelier/rameaux.py`. Meubles des maisons : Poly Haven (CC0). Mouvements du mage : Quaternius Universal Animation Library 1 et 2 (CC0), KayKit (CC0) et la base de Carnegie Mellon (via le jeu de données `Sanami/open-vrma`), recadrés par `atelier/cuire_mouvements.py`. « The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. » Allures des animaux : tirées du cheval des « Farm Animals » de Quaternius (CC0). Tout le reste (modèles, textures) est fabriqué par le code. Naël : modèle « guy » du paquet npm `@thewulf7/openclaw-avatarcam` (licence VRoid Hub, usage et modification libres). Aube et Nyx : AvatarSample_A et AvatarSample_B du projet VRoid (usage, modification et partage libres).
