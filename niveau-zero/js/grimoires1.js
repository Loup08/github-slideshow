// Les cinquante grimoires, première moitié. Une ligne « # » par livre, puis ses pages à lui, puis « + » : les sorts du jeu qui sont de la même magie.
// # id | nom | nature | élément | rareté (0 commun, 1 rare, 2 épique, 3 légendaire, 4 mythique) | arme | ulti | base de la transformation | ailes | tête | son nom | don | le don en clair | la phrase du livre
// une page : nom | moule (pouvoirs4.js, grimoires.js) | phrase
export const LIVRES1 = `
# brasier|Le Brasier ouvert|Feu|feu|0|croc|cent|dragon|cuir|dragon|Tison|seuil:1.3|Sous un tiers de vie, tes coups brûlent plus fort.|Il est tiède au toucher. C’est mauvais signe.
Allumette suédoise|tra|Une seule. Elle est très longue.
Brûle-gueule|gue|Le sol ouvre la bouche et le four est derrière.
Feu de cheminée|col|Il monte tout droit, comme il faut.
Tison lancé|lan|Encore rouge au bout.
Étincelles de meule|cas|Une traînée de petits départs de feu.
Rond de flammes|ann|Le tigre a refusé de sauter dedans.
Fagot|fro|Six bûches, déjà prêtes.
Chaudière|nov|La soupape n’a jamais marché.
Armure de braise|arm|Tes coups brûlent plus fort, et rester près de toi aussi.
Couvre-feu|dom|À partir de maintenant, tout le monde brûle à la même heure.
+ Boule de feu, Serpent de feu, Tornade de feu, Éruption, Météores jumeaux, Enfer
# ruisseau|Le Lit de la rivière|Eau|eau|0|maree|noeud|sylve|lumiere|eclats|Crue|regen:.012|Tes blessures se referment doucement.|Les pages gondolent. Le livre, lui, trouve ça normal.
Ricochets|reb|Sept, le record du village.
Verre d’eau renversé|vag|Un grand verre.
Pluie de juin|plu|Personne n’avait pris de manteau.
Tourbillon de baignoire|tro|Tout finit par y passer.
Lance à incendie|ray|À deux mains, c’est écrit dessus.
Moulin à eau|moi|Une roue entière, et la rivière derrière.
Bouillons|cas|Ça commence petit, au fond.
Anguille|dra|Elle glisse entre les doigts, puis entre les côtes.
Goutte à goutte|sce|Celle qui empêche de dormir.
Lit de galets|jai|La rivière a gardé les plus pointus.
+ Bulle, Geysers, Tsunami, Dragon d'eau, La mer en tranches, Nénuphar
# girouette|Quatre vents et demi|Vent|vent|0|perceciel|lame|astral|plumes|eclats|Plein ciel|vit:1.18|Tu cours et tu voles plus vite.|Il tourne ses pages tout seul, rarement au bon moment.
Pichenette d’air|tra|Rien vu. Bien senti.
Armure des quatre vents|arm|L’élan ne s’épuise plus, et il coupe.
Porte qui claque|nov|Quelqu’un avait laissé la fenêtre ouverte.
Cerf-volant coupé|com|Le fil a lâché. Pas lui.
Vent du nord|vag|Il ne s’excuse pas en entrant.
Hélice|tou|Trois pales, aucune prudence.
Le demi-vent|per|Le cinquième, celui dont personne ne parle.
Sifflement|sus|Il s’arrête. Tout s’arrête. Il reprend.
Éventail|ten|Il se referme d’un coup sec.
Mistral|tor|Trois jours, ou six, ou neuf.
+ Lame de vent, Couper la montagne, Danse des lames, Ouragan de lames, Rose des quatre vents, Funambule
# labour|La Terre retournée|Terre|terre|0|marteau|poing|dragon|cuir|bois|Motte|dur:.86|Les coups te font moins mal.|Il pèse onze kilos. Trois sont des cailloux.
Pavé|tra|Sous la plage, comme prévu.
Taupinière|jai|Elles étaient trente, elles ont voté.
Coup de bêche|lam|Net, droit, et profond.
Avalanche de gravier|plu|Ça commence par un petit bruit.
Main de glaise|poi|Encore fraîche. Elle garde l’empreinte.
Carapace de grès|arm|Lente, énorme, et chaque chute est un séisme.
Meulière|reb|Une boule de pierre qui ne demande qu’à rouler.
Champ de mines de sel|ech|Une case sur deux, c’est la règle.
Terrassement|sei|Tout le monde descend d’un étage.
Menhir|jug|Il était très bien où il était.
+ Stalagmites, Patate géante, Tombeau scellé, Trébuchet, Ver des roches, Pluie de montagnes
# givre|L’Hiver relié|Glace|glace|0|jumelles|gel|ange|plumes|halo|Janvier|gel:.35|Tes coups engourdissent celui qui les reçoit.|On l’ouvre avec des gants.
Glaçon dans le cou|tra|Il n’y a rien de pire.
Patinoire|zon|Fraîchement lissée.
Harnois de givre|arm|Qui s’approche gèle. Si elle éclate, tout le monde gèle.
Souffle de janvier|sou|On voit le mot qu’il prononce.
Engelure|gel|Ça picote, puis plus rien du tout.
Flocon à six lames|cro|Il n’y en a pas deux pareils. Celui-ci coupe.
Dent de glace|jai|Le lac a refermé la bouche.
Boule à neige|cag|On la retourne, et ça recommence.
Pic à glace|iai|Il fond. Aucune preuve.
Mur du nord|mur|Personne ne l’a jamais fait en hiver.
+ Lance de glace, Mille aiguilles, Lune de givre, Palais des glaces, Tigre des neiges, Banquise qui craque
# orage|Le Registre des orages|Foudre|foudre|0|perceciel|foudre|astral|lumiere|eclats|Tension|cd:.86|Tes sorts reviennent plus vite.|Chaque page a été frappée au moins une fois.
Coup de jus|cha|La prise était mouillée.
Ligne à haute tension|lam|Danger de mort. C’est écrit, pourtant.
Fusible|nov|Il a sauté. Toi aussi.
Boule d’orage|com|Elle entre par la fenêtre et visite.
Trois secondes d’écart|tam|Il est tombé à un kilomètre. Puis à moitié.
Combinaison de tension|arm|Elle décharge toute seule, et tes sorts reviennent plus vite.
Éclair de chaleur|iai|Pas un bruit. C’est ça qui inquiète.
Pylône|jug|Il cherchait la terre. Il l’a trouvée.
Grésillement|toi|L’air se met à sentir le métal.
Dynamo|vri|Pédale plus vite.
+ Éclair, Foudre en chaîne, Tempête de foudre, Saut de l'éclair, Dragon de foudre, Zigzag
# verger|L’Herbier têtu|Plantes|nature|0|mains|noeud|sylve|sylve|bois|Grand chêne|regen:.014|Tes blessures se referment doucement.|On y a pressé une forêt. Elle respire encore.
Gland|reb|Avec de la patience, un chêne.|look=champignon
Liseron|cni|Il a poussé pendant que tu parlais.
Ortie|jai|Personne ne la cueille deux fois.|look=ronce
Racine baladeuse|per|Elle va où il y a à boire.
Tronc d’arbre|jug|Attention, il tombe. Trop tard.
Bourgeon|fle|Il attendait le printemps, ou un ennemi.
Taillis|toi|Plus on tire, plus ça serre.
Feuilles mortes|nue|Elles ne sont pas si mortes.
Écorce|arm|Elle te soigne, et ses racines cherchent les autres.
Plante carnivore|gue|Elle sourit parce qu’elle a faim.
+ Ronces, Racines du monde, La forêt se lève, Potager vertical, Allée de cyprès, Bouture
# dune|Mille pages de sable|Sable|sable|0|aube|noeud|dragon|plumes|dragon|Simoun|lent:1.2|Tes coups ralentissent : l’autre marche dans le sable.|Secoue-le : il en sort toujours un peu.
Poignée de sable|tra|Dans les yeux, c’est interdit. Donc dans les yeux.
Sables mouvants|zon|Surtout, ne bouge pas.
Château de sable|mur|Avec un drapeau, et des douves.
Marée de dunes|vag|Le désert a décidé de rentrer chez lui.
Sablier géant|sat|Quelqu’un l’a retourné au-dessus de toi.
Fourmilion|tro|Il attend au fond, très poli.
Pelle et râteau|ten|Des deux côtés, comme à la plage.
Tempête d’août|tor|On en retrouve encore en décembre.
Lame de grès|iai|Un vent patient l’a aiguisée mille ans.
Oued|cas|À sec depuis dix ans. Pas aujourd’hui.
+ Requin de sable, Rose des sables, Meule, Marchand de sable, Bas-relief, Désert de demain
# ferraille|L’Inventaire du ferrailleur|Rouille|rouille|0|marteau|bourreau|demon|cuir|cornes|Vieux fer|vol:.10|Chaque coup te rend un peu de vie.|Trois cents objets cassés, tous utilisables une fois.
Boulon|tra|Il en manquait un. Le voilà.
Tôle ondulée|lam|Le vent l’a arrachée d’un toit.
Presse|eta|Elle fait des cubes. De tout.
Barbelés|ecl|La clôture n’était pas pour les vaches.
Clous rouillés|jai|Pense à ton vaccin.
Tronçonneuse|tou|Elle démarre au troisième coup.
Carcasse|rou|Elle avait encore quatre roues.
Bobine de câble|toi|Enroulé trop vite, déroulé trop fort.
Blindage de casse|arm|La ferraille du coin vient s’y coller, puis repart.
Broyeur|gue|On y met tout. Même le livre, une fois.
+ Engrenages, Scorpion, Grue, Bélier, Herse, Échafaud
# buee|Le Livre embué|Vapeur|vapeur|0|mains|poing|spectre|ombre|masque|Brouillard|dash:.6|Tes esquives reviennent presque deux fois plus vite.|On écrit dedans du bout du doigt.
Bouilloire|org|Elle siffle, puis elle ne siffle plus.
Jet de vapeur|ray|Sous pression depuis ce matin.
Locomotive|cov|Elle est à l’heure. C’est bien la première fois.
Hammam|dom|Il fait bon. Puis il fait trop bon.
Soupape|nov|On l’avait prévenue.
Silhouettes dans le brouillard|leg|Il y en a une de trop.
Rouleau compresseur|vri|Doucement, mais jusqu’au bout.
Cocotte|gpe|Le couvercle est parti d’abord.
Rideau de brume|mir|Derrière, c’est toi. Encore toi.
Marmite des sorcières|fon|Ça monte, ça déborde, ça brûle.
+ Geyser bouillant, Harpon de brume, Échappement, Eau bouillante, Alambic, Corne de brume
# vitrail|Le Livre de verre|Verre|verre|0|lune|lame|astral|lumiere|halo|Transparence|epines:.18|Qui te frappe se coupe.|Tourne la page doucement. Non, plus doucement.
Tesson|tra|Le reste de la bouteille est là aussi.
Carreau cassé|bri|Sept ans, dit-on. Pour qui, on ne dit pas.
Flûte à champagne|iai|Très fine, très haute, très coupante.
Pluie de carreaux|plu|Un immeuble entier de fenêtres.|look=pic
Billes|reb|Tout le sac, dans l’escalier.
Rosace|cro|Six couleurs, six lames.
Loupe au soleil|orb|Les fourmis connaissent bien.
Coupes empilées|dmn|Il suffisait d’en retirer une.
Éclats en suspens|sus|Ils brillent une seconde avant.
Canne du souffleur|sou|Du sable, du feu, et beaucoup d’air.
+ Lame de silex, Lustre, Verre soufflé, Prison de verre, Verre brisé, Mer de verre
# ruche|Le Livre de la ruche|Miel|miel|0|aube|cent|sylve|lumiere|eclats|Reine|regen:.013|Le miel referme tes blessures.|Il bourdonne quand on le contrarie.
Dard|lan|Elle ne pouvait le faire qu’une fois.
Cire chaude|zon|Elle fige très vite.
Alvéoles|ech|Six côtés, aucune place perdue.
Reine mère|gar|Elle ne sort jamais. Elle est sortie.
Mille ailes|nue|Une seule idée pour toutes.
Pot renversé|vag|Lent, doré, inévitable.
Faux bourdons|tou2|Ils ne savent pas ce qu’ils font, mais ils y vont.
Gelée royale|boc|Réservée à la famille.
Coup d’aiguillon|plo|Piqûre, piqûre, piqûre.
Ruche tombée|gpe|Le bruit de l’intérieur est pire.
+ Miel chaud, Essaim, Élixir, Lune en fromage, Lampe de mineur
# recettes|Le Livre de recettes|Cuisine|epice|0|mains|gueule|demon|cuir|cornes|Coup de feu|vol:.12|Tu manges un morceau de chaque coup : ta vie remonte.|Taché de sauce à toutes les pages importantes.
Pincée de piment|tra|Une pincée de géant.
Moulin à poivre|sem|Un tour, deux tours, et tu pleures.
Flambée au rhum|nov|Recule. Recule encore.
Rouleau de printemps|vri|Il passe à la friture, toi aussi.
Coup de couvercle|tam|À table !
Hachis|rid|Très fin, très vite.
Louche de lave|gue|C’est encore un peu chaud au milieu.
Brochette|eta|Tout le monde sur le même pic.
Soufflé raté|cas|Il monte, il monte, il explose.
Salade de couteaux|epe|Bien mélanger.
Crème brûlée|ray|Le chalumeau est dans le tiroir.
Service en salle|leg|Dix serveurs, un seul plat : toi.
+ Friture, Rôti, Four à pain, Piment oiseau
# saline|Le Livre salé|Sel|sel|0|neantine|gel|ange|lumiere|halo|Statue|dur:.87|Une croûte de sel arrête une partie des coups.|Il a séché au soleil avec un poisson dedans.
Pincée par-dessus l’épaule|fro|Ça porte chance. À toi.
Grain gris|tra|Ramassé à la main, à Guérande ou ailleurs.
Statue de sel|gel|Il ne fallait pas se retourner.
Croûte|boc|On la casse à la cuillère, d’habitude.
Marais salant|ech|Des carrés, de l’eau, du soleil, puis plus d’eau.
Colonnes blanches|col|Tout ce qui reste de la ville.
Sur la plaie|sce|Tu savais que ça piquerait.
Bloc à lécher|jug|Les vaches l’adorent. Il pèse une tonne.
Mer morte|vag|On y flotte. Pas longtemps.
Tempête blanche et sèche|nue|Elle gratte, elle ronge, elle conserve.
Lame de saumure|lam|Elle coupe et ça ne cicatrise pas.
Mine de sel|jai|Le plafond est très beau. Il descend.
+ Sel, Sel gemme, Cercle de sel, Prêtresse du sel
# pliage|Le Livre plié|Papier|papier|0|zero|lame|ange|plumes|masque|Feuille à feuille|dash:.6|Léger comme une feuille : tes esquives reviennent bien plus vite.|Il s’est plié tout seul en livre. Avant, c’était un oiseau.
Avion en papier|lan|Il vole mieux que certains vrais.
Coupure de feuille|lam|La pire de toutes, et on ne la voit pas venir.
Mille grues|env|On fait un vœu à la millième.
Confettis|nue|La fête est finie, eux non.
Boulette|reb|Lancée du dernier rang.
Rame de papier|plu|Cinq cents feuilles, aucune ne tombe à plat.
Cocotte en papier|sce|Choisis un chiffre. Mauvais chiffre.
Origami de guerre|gar|Une seule feuille, sans ciseaux.
Fort en carton|mur|Deux étages, un drapeau, interdit aux adultes.
Déchiqueteuse|rid|Pour les documents sensibles.
Pop-up|jai|On tourne la page et tout se dresse.|look=grue
Lettre recommandée|mrq|À remettre en main propre.
+ Page arrachée, Escalier en papier, Dragon de papier, Plume d'oie
# champignon|Le Sous-bois|Champignons|spore|0|mains|siphon|sylve|sylve|bois|Mycélium|poison:1|Tes coups empoisonnent.|Ne lèche pas tes doigts en tournant les pages.
Spore|tra|Une seule suffit, elles viennent à cent.
Rond de sorcière|cas|Ne marche jamais dedans.
Chapeau rouge à points|reb|Il est beau. C’est l’avertissement.
Pied-de-mouton|jai|Ils poussent la nuit, tous ensemble.
Vesse-de-loup|nov|On appuie, et pouf.
Nuage de spores|zon|On respire une fois. On voit des couleurs.
Racines blanches|cni|Elles relient tous les arbres, et maintenant toi.
Amanite reine|gar|Elle a un très grand chapeau.
Moisissure|sip|Elle mange doucement, elle a le temps.
Truffe|gue|Il faut creuser. Elle creuse aussi.
Pluie d’automne|plu|Le lendemain, il y en a partout.
Forêt sous la forêt|dom|Ce qu’on voit n’est que le fruit.
+ Champignonnière, Champignon lumineux, Géant de mousse, Pollen
# pleinjour|Plein Jour|Lumière|lumiere|1|aube|croix|ange|plumes|halo|Midi|degats:1.10|Tes coups sont plus forts d’un dixième.|Impossible à lire la nuit : il réveille tout le monde.
Rai de lumière|ray|Il est passé par la fente du volet.
Lame de l’aube|iai|Le matin commence par un trait.
Réverbère|orb|Il s’allume quand tu passes dessous.
Vingt cierges|jai|Et pas un souffle pour les éteindre.|look=lance
Lucarne|por|Le jour entre par tous les trous.
Croix de lumière|cro|Elle tourne lentement au plafond.
Aveuglement|gel|Tu ne vois plus rien, et c’est blanc.
Cuirasse de midi|arm|Six épées dans le dos. Elles choisissent leurs cibles.
Pluie de lances claires|plu|Un ciel bleu, sans un nuage, plein de lances.|look=lance
Chevalier du matin|gar|Il se lève tôt.
+ Regard solaire, Arsenal infini, Colonne du jugement, Couronne solaire, Phare, Zénith
# sanslampe|Le Livre sans lampe|Ombre|ombre|1|moissonneuse|gueule|spectre|ombre|masque|Minuit|premier:1.6|Après trois secondes sans frapper, ton premier coup est terrible.|Les lettres sont noires sur noir. Il faut les toucher.
Ombre portée|per|Elle arrive avant toi.
Main sous le lit|poi|Tu avais raison, à six ans.
Manteau de minuit|arm|Tu sèmes des doubles. Ils explosent quand on les regarde de trop près.
Couloir éteint|cas|L’interrupteur est à l’autre bout.
Ombres chinoises|leg|Un lapin, un chien, un bourreau.
Encoche dans la nuit|iai|On n’a vu qu’un reflet.
Puits sans corde|tro|On jette une pièce. On n’entend rien.
Tentures|toi|Elles bougent. Il n’y a pas de vent.
Ventre de la nuit|gue|Il gargouille.
Heure du loup|dom|Entre trois et quatre, quand personne ne répond.
+ Griffes d'ombre, Faux cosmique, Légion d'ombres, Train fantôme, Chauves-souris, Jardin mort
# livrerouge|Le Livre rouge|Sang|sang|1|moissonneuse|sang|demon|ombre|cornes|Hémorragie|vol:.18|Chaque coup te rend de la vie.|L’encre n’a jamais séché.
Goutte vive|tra|Elle sait où elle veut aller.|look=orbe
Artère|ray|Le débit est impressionnant.
Aiguilles rouges|jai|Tirées de ce qui est déjà par terre.
Armure de sang|arm|Elle boit ce qui passe à portée, et te le rend.
Transfusion|sip|Du tien vers le mien.
Mare|zon|Ne regarde pas ton reflet dedans.
Pouls|tam|Boum. Boum. Boum.
Lames coagulées|fro|Elles durcissent dès qu’elles touchent l’air.|look=epee
Cœur dehors|ast|Il bat très bien sans toi.
Bain de sang|vag|L’expression, au pied de la lettre.
+ Buveur de vie, Siphon d'âmes, Le banquet, Drapeau au sommet, Tournoi, Premier sang
# vifargent|Vif-argent|Argent|argent|1|jumelles|lame|astral|lumiere|eclats|Mercure|epines:.20|L’argent se hérisse : qui te frappe se blesse.|Il coule de l’étagère si on le range debout.
Goutte de mercure|reb|Elle se casse en deux, puis revient entière.
Aigle d’argent|env|Il vient de se détacher de l’armoirie.
Lances du salon|por|Accrochées au mur depuis trois siècles. Plus maintenant.|look=lance
Miroitement|per|Un reflet, puis une coupure.
Couverts du dimanche|epe|Les beaux, ceux qu’on ne sort jamais.
Rempart liquide|mur|Il se referme derrière le coup.
Brume d’argent|nue|Fine, belle, et pleine de lames.
Marteau d’orfèvre|mar|Un petit coup. Un grand creux.
Fleuve blanc|vag|Il a quitté son lit pour toi.
Étoile de tour|cro|Six pointes taillées à la main.
+ Mercure, Mille tranchants, Le trait blanc, Banc de sardines, Lancer de couteaux, Archers du rempart
# grandlivre|Le Grand-Livre|Or|or|1|zero|poing|ange|lumiere|halo|Fortune faite|mana:1.7|Ta mana revient presque deux fois plus vite.|Tout y est compté, même toi.
Pièce de cent|reb|Pile, tu perds. Face, aussi.
Lance-monnaie|tou2|La maison ne rend pas la monnaie.
Coffre-fort|jug|Il est tombé du quatrième.
Pluie d’or|plu|On lève les mains pour l’attraper. Erreur.
Armure de parade|arm|Elle ne fait rien, sauf tenir. Et payer très cher sa casse.
Main de Midas|poi|Il aurait dû garder ses gants.
Roue de la fortune|cro|Elle tourne, et c’est encore toi.
Lame dorée|iai|Vingt-quatre carats, un seul coup.|look=epee
Dette|mrq|Elle te retrouve toujours.
Couronne trop lourde|asc|Personne ne l’a portée longtemps.
+ Lingot, Aigle royal, Avalanche dorée, Obélisque, Édit royal, Tapisserie
# doigtsbrules|Le Livre qui brûle les doigts|Magma|magma|1|marteau|poing|dragon|cuir|dragon|Cratère|epines:.16,degats:1.06|Tu brûles au toucher, et tu frappes un peu plus fort.|Se lit avec des pincettes.
Crachat du volcan|tra|Il ne sait pas dire bonjour autrement.
Bombe volcanique|met|Encore molle au milieu.
Rivière lente|vag|On a le temps de la voir. Pas de l’éviter.
Cheminée|col|Le bouchon vient de céder.
Croûte noire|arm|Tu laisses une trace de lave derrière toi.
Bulles de lave|fon|Elles éclatent, elles éclaboussent.
Poing de basalte|poi|Il a refroidi exprès.
Dalle fondue|zon|Le parquet, avant.
Geyser rouge|jai|Il sort de partout à la fois.
Le bouchon saute|nov|Trois mille ans qu’il retenait ça.
Serpent de roche fondue|dra|Il laisse une route derrière lui.
+ Coulée, Creuset, Fissure chaude, Noyau, Petit volcan
# encrevive|L’Encre vivante|Encre|encre|1|zero|bras|spectre|plumes|masque|Marge noire|dash:.7,lent:.6|Tu glisses comme une tache, et tes coups engluent.|Il se réécrit pendant que tu le lis.
Tache|zon|Elle s’étend, et ça ne part pas.
Coup de pinceau|lam|D’un seul geste, sans lever la main.
Rature|iai|On barre, et ça n’a jamais existé.
Poulpe des marges|gue|Dessiné par un moine qui s’ennuyait.
Tigre à l’encre|per|Trois traits, et il bondit.
Majuscule ornée|jug|Celle du début. Elle pèse son poids.
Caillots noirs|fro|Six gouttes au bout de la plume.
Paragraphe|raf|Sans virgule, sans respirer.
Calligraphie|dan|Chaque coupure est un mot. Lis vite.
Bouteille cassée|nov|Sur la nappe blanche, évidemment.
+ Encre renversée, Cobra d'onyx, Pieuvre, Panthère, Encrier renversé dans le ciel, Piano à queue
`;
