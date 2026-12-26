// Un sort à chaque niveau, de 200 à 998 : vingt-sept livres. Nom | élément (ou deux) | forme (ou deux) | phrase. Les formes et leurs réglages : pouvoirs4.js
export const L3 = `
# La forge
Enclume tombée|terre|mar|Elle n'était pas à toi. Elle est à eux, maintenant.
Copeaux brûlants|feu|fro|Six éclats rouges tournent, puis choisissent.
Trempe à l'eau|vapeur|col|Le métal crie quand on le plonge. Le sol aussi.
Fil rouge|braise2|iai|Le trait qu'un forgeron ne fait qu'une fois.
Soufflet de cuir|vent|sou|Il attise tout ce qu'il touche.
Marteau sans manche|or|jug|Quelqu'un l'a lâché de très haut.
Clous de charpente|argent|epe|Plantés de travers, mais plantés.
Coulée|magma|vag|La porte du four est restée ouverte.
Étau|rouille|poi|Un quart de tour de trop.
Meule|sable|moi|Un tour complet, et plus rien ne dépasse.
Mille coups de lime|argent|raf|La patience, mais très vite.
Laitier en fusion|magma|zon|Ce qui reste quand le métal s'en va.
Premier acier|argent|lan|Il siffle encore de fierté.
Rivets|foudre|cha|Il relie ce qui préférait rester séparé.
Creuset|magma|gue|Le fond est très loin et très chaud.
Tenailles|rouille|ten|Des deux côtés à la fois, c'est le principe.
Lingot|or|met|Pur à quatre-vingt-dix-neuf pour cent. Le reste, c'est la chute.
Enclume qui rebondit|terre|reb|Personne ne sait pourquoi elle rebondit.
Cent étincelles|feu|jai|Elles attendaient sous la grille.
Le four respire|feu|tam|Quatre grandes bouffées.
Gants d'amiante|terre|boc|On ne sent plus rien. C'est agréable.
Poinçon|argent|sce|Une marque sur chacun, un coup pour tous.
Bain d'huile|ombre|zon|Noir, lent, et facilement vexé par le feu.
Scie circulaire|argent|tou|Elle s'est échappée de l'établi.
Forge ambulante|feu|gar|Elle marche derrière toi et tape quand tu tapes.
Dernier coup de marteau|or|mar+tam|Celui qui signe la pièce.
# Le jardin
Tulipe de fer|cerise|fle|Elle s'ouvre une fois.
Graine têtue|nature|sem|Elle refuse de germer au premier endroit.
Lierre pressé|seve|ecl|Il grimpe en une demi-seconde.
Pollen|seve|nue|Atchoum, dit la montagne.
Tuteur|nature|pic|Bien droit, bien pointu.
Épouvantail|ombre|inv|Les corbeaux ne reviendront pas. Les autres non plus.
Arrosoir percé|eau|fon|Il arrose surtout les autres.
Râteau|terre|cas|Quelqu'un l'avait laissé dans l'herbe.
Taille d'automne|rouille|lam|On coupe au-dessus du deuxième bourgeon.
Ruche renversée|or|env|Elles savent qui a fait ça.
Compost|terre|gue|Tout y retourne, tôt ou tard.
Rose des quatre vents|vent|cro|Quatre tiges, toutes en épines.
Potager vertical|nature|org|Les carottes sortent toutes seules. Trop vite.
Serre chaude|vapeur|dom|Trente-huit degrés à l'ombre, sans ombre.
Tondeuse|jade|moi|Le gazon n'avait rien demandé.
Nénuphar|eau|fle|Il fleurit même là où il n'y a pas d'eau.
Racine carrée|nature|ech|Le jardinier était mathématicien.
Chardon|pourpre|tra|Il s'accroche aux vêtements, puis au reste.
Sécateur|argent|ten|Clic.
Champignonnière|songe|zon|On ne sait pas lesquels sont comestibles.
Tournesol de guerre|lumiere|orb|Il se tourne toujours vers l'ennemi.
Bouture|nature|soi|Un morceau de toi repousse.
Vent dans les bambous|jade|dan|On entend d'abord les feuilles.
Pluie de prunes|pourpre|plu|Bien mûres, lancées de très haut.
Allée de cyprès|nature|cas|Elle pousse vers eux, un arbre à la fois.
Jardin à la nuit tombée|cerise/ombre|fle+env|Les fleurs s'ouvrent, et quelque chose s'envole.
# L'orage
Premier grondement|tempete|tam|Compte les secondes. Il n'y en a pas.
Paratonnerre|foudre|tot|Il attire. Il redistribue.
Fil de foudre|foudre|toi|Une toile que l'araignée n'ose pas toucher.
Averse oblique|eau|ten|Elle vient de gauche et de droite.
Œil du cyclone|tempete|tor|Tout va bien, exactement au milieu.
Grêlons d'août|glace|reb|Ils rebondissent sur les toits et sur les gens.
Nuage bas|vapeur|nua|Il passait. Tu es monté.
Éclair en boule|plasma|com|Il entre par la fenêtre et fait le tour de la pièce.
Rideau de pluie|eau|mur|On ne voit plus rien au travers. C'est le but.
Foudre retournée|foudre|jai|Aujourd'hui, c'est la terre qui frappe le ciel.
Coup de vent|vent|asc|Tu n'as fait que passer.
Arc de tempête|tempete|iai|Une ligne blanche dans un ciel noir.
Bourrasque en colimaçon|vent|spi|Elle tourne avant de partir.
Tonnerre roulant|foudre|cas|Il descend la vallée marche par marche.
Cumulus|tempete|met|Il avait l'air léger.
Ciel de plomb|argent|pgt|Il s'est rapproché. Beaucoup.
Fourche|foudre|cro|Elle hésite entre quatre directions, puis les prend toutes.
Air chargé|plasma|sce|Les cheveux se dressent. Ensuite, le reste.
Rafales croisées|tempete|rid|De face, de dos, et de nulle part.
Mousson|eau|fou|Il pleut des éclairs mouillés.
Girouette|or|tou|Elle montre le nord en y allant.
Chat du tonnerre|foudre|inv|Il ronronne à deux mille volts.
Pression basse|tempete|sip|L'air s'en va, et il les emmène.
Clocher foudroyé|foudre|jug|L'aiguille est tombée la première.
Accalmie|azur|soi|Trois secondes de silence, et tout va mieux.
Le grand orage de 4 h|foudre/eau|fou+vag|Il réveille l'île entière.
# La mer
Coquillage|nacre|boc|On y entend la mer. Eux, ils s'y cassent les dents.
Ancre|argent|pen|Elle balaie le pont, puis le quai.
Harpon de brume|vapeur|lan|On ne le voit qu'en ressortant.
Banc de sardines|argent|env|Toutes ensemble, toutes en colère.
Ressac|eau|tam|Il revient toujours un peu plus loin.
Filet dérivant|abysse|bul|Rien ne passe entre les mailles.
Oursin|abysse|sem|Il lance tout ce qu'il a.
Baïne|eau|sip|Le courant part vers le large, avec eux.
Corail tranchant|corail|pic|Il a poussé cent ans en une seconde.
Bouteille à la mer|jade|reb|Le message dit : pardon.
Sirène de brume|vapeur|vol|Un son très grave. Tout le monde s'assoit.
Phare|lumiere|cro|Il tourne, et il ne prévient personne.
Méduse|songe|fle|Belle, lente, à ne pas toucher.
Quille|terre|per|La coque est restée derrière.
Tentacules|abysse|fue|Il y a quelqu'un en dessous.
Marée d'équinoxe|azur|vag|La plus haute de l'année.
Perle noire|abysse|ast|Personne n'a jamais vu l'huître.
Écume|nacre|nue|Légère comme rien, coupante comme tout.
Trombe marine|abysse|tor|La mer se lève pour aller voir.
Épave|rouille|met|Elle avait coulé. Elle a changé d'avis.
Dents du récif|corail|gue|Le chenal était pourtant balisé.
Requin de sable|sable|dra|Il nage dans la plage.
Cargaison perdue|or|plu|Quarante coffres, sans parachute.
Vague pyramidale|eau|sat|Elle monte en pointe, et l'île avec elle.
Grande fosse|abysse|tro|Onze kilomètres de profondeur, repliés.
Le port s'enflamme|feu/eau|vag+plu|La mer brûle, c'est contrariant.
# La fête foraine
Chamboule-tout|terre|reb|Trois balles, tout doit tomber.
Grande roue|lumiere|orn|Elle tourne autour de toi, cabines comprises.
Pomme d'amour|sang|ast|Rouge, brillante, et bien trop grosse.
Tir à la carabine|foudre|tra|Dix plombs, un ours en peluche.
Manège|cerise|moi|Encore un tour.
Barbe à papa|songe|cag|Ça colle. Ça colle vraiment.
Train fantôme|ombre|cov|Il traverse les gens.
Palais du rire|songe|mir|Dans celui-ci, tu es très grand.
Pétards mouillés|vapeur|cas|Ils partent quand même, un par un.
Auto-tamponneuse|plasma|mng|Priorité à toi.
Pêche aux canards|or|fon|Tout le monde gagne quelque chose. Sur la tête.
Lancer de couteaux|argent|fro|L'assistante est très courageuse.
Homme-canon|feu|per+nov|Il n'avait pas mis le casque.
Marteau de force|corail|mar|La cloche a sonné, le mât est parti.
Ballons|cerise|env|Un seul enfant les a tous lâchés.
Diseuse de bonne aventure|pourpre|cta|Elle voit ton avenir. Eux n'en ont plus.
Toboggan géant|eau|vag|Gardez les bras à l'intérieur.
Roulette|or|ech|Rouge, noir, rouge, noir, boum.
Dompteur|or|inv|Il a oublié son fouet, pas ses fauves.
Trapèze|songe|pen|Personne au bout. C'est une lame.
Feu de Bengale|cerise|jai|Vert, rose, doré, et très chaud.
Cracheur de feu|feu|sou|Il a mangé épicé.
Funambule|vent|plo|Huit pas sur un fil, huit coupures.
Loterie|lumiere|sce|Tous les numéros sont tirés.
Le magicien s'en va|songe|tel|Et la fumée reste.
Bouquet final|cerise/or|jai+cst|Tout ce qui restait dans la caisse.
# L'horlogerie
Tic|temps|iai|Le premier des deux bruits.
Tac|temps|tam|Le second.
Aiguille des minutes|argent|moi|Elle fait le tour. Elle ne s'arrête pas pour toi.
Ressort|rouille|reb|Il avait été remonté pendant dix ans.
Engrenages|rouille|orn|Quatre roues dentées, bien huilées.
Balancier|or|pen|Gauche. Droite. Gauche.
Coucou|nature|env|Il est l'heure. Il est toujours l'heure.
Retard|temps|gel|Ils arriveront plus tard. Beaucoup plus tard.
Avance|temps|buf|Tu es déjà demain matin.
Rouage grippé|rouille|gue|On y a laissé un doigt. Puis le reste.
Cadran solaire|lumiere|cro|L'ombre tourne, et elle coupe.
Minuit moins une|eclipse|cta|Il leur reste soixante secondes. Non, trois.
Sable fin|sable|sou|Le contenu d'un sablier, d'un seul coup.
Quart d'heure|temps|mrq|Une case sur deux, puis l'autre.
Montre arrêtée|argent|sus|Elle a raison deux fois par jour. C'est maintenant.
Seconde perdue|songe|tel|Tu l'as retrouvée un peu plus loin.
Carillon fêlé|or|tam|Quatre coups, dont un de trop.
Trotteuse|argent|tou|Elle court après tout le monde.
Fuseau horaire|azur|por|Ici il est midi, là-bas il est trop tard.
Échappement|vapeur|col|La machine respire par le sol.
Clepsydre|eau|fon|Le temps fuit, goutte après goutte.
Poids de l'horloge|terre|met|Il était au bout d'une chaîne.
Heure creuse|neant|bul|On n'y trouve rien. Pas même l'heure.
Mécanisme|or|tou2|Un automate de cinq mètres, remonté à fond.
Heure bleue|azur|roy|Entre le jour et la nuit, tu fermes la porte.
Dernier coup de minuit|temps/ombre|jug+tam|Le carrosse redevient citrouille. Brutalement.
# La bibliothèque
Marque-page|sang|lan|Tu reprendras exactement là.
Encre renversée|encre|zon|La tache s'étend.
Point-virgule|encre|tra|Ni fini ; ni pas fini.
Page arrachée|nacre|nue|Six cents feuilles au vent, toutes coupantes.
Étagère bancale|terre|cas|Le premier livre a poussé le deuxième.
Dictionnaire|terre|met|Tous les mots, d'un coup.
Ex-libris|or|sce|Ceci m'appartient. Cela aussi.
Silence, s'il vous plaît|argent|vol|La bibliothécaire a levé les yeux.
Plume d'oie|nacre|iai|Une signature.
Chapitre deux|arcane|tel|Entre-temps, notre héros s'était déplacé.
Note de bas de page|encre|jai|Voir en dessous.
Reliure|rouille|cni|Tout tient ensemble, surtout eux.
Fautes d'orthographe|corail|raf|Quarante-sept, soulignées en rouge.
Enluminure|or|ann|Lettre après lettre, l'or s'épaissit.
Poussière|sable|sou|Personne n'avait ouvert ce livre depuis longtemps.
Conte pour dormir|songe|gel|Il était une fois. Et puis plus rien.
Grimoire affamé|pourpre|gue|Il lit les gens.
Alphabet|arcane|spi|Vingt-six projectiles, dans l'ordre.
Rayon interdit|flammenoire|ray|Celui du fond, derrière la chaîne.
Table des matières|arcane|ech|Chaque chose à sa page.
Majuscule|or|pgt|Elle commence la phrase et la termine.
Buvard|encre|sip|Il boit ce qu'ils ont.
Trois petits points|encre|reb|Et...
Personnage secondaire|nacre|leg|Il y en a dix-huit, et ils veulent un rôle.
Épilogue|encre|enc|Le lecteur ferme le livre. Le livre se défend.
La bibliothèque brûle|feu/encre|roy+plu|Tous les mots s'envolent en même temps.
# La montagne
Caillou perdu|terre|reb|Il descend. Il a pris goût à descendre.
Cairn|terre|tot|Une pile de pierres qui montre le chemin. Vers eux.
Névé|glace|vag|La neige de l'an dernier a bougé.
Piolet|argent|pen|Il a glissé des mains de quelqu'un.
Écho|vent|tam|Il répond quatre fois, de plus en plus fort.
Aiguille rocheuse|terre|jai|Le sommet arrive par le bas.
Crevasse|glace|sei|Le pont de neige n'a pas tenu.
Aigle royal|or|env|Il ne chasse jamais seul.
Stalactite|glace|jug|Douze mille ans de goutte à goutte, puis hop.
Vent de crête|vent|ten|Les deux versants soufflent en même temps.
Bouquetin|rouille|vri|Tête baissée.
Mer de nuages|vapeur|nua|Le sommet dépasse. Toi aussi.
Chute de séracs|glace|cas|Un, puis deux, puis tout le glacier.
Cristal de fente|nacre|mir|Une salle entière que personne n'avait vue.
Ours des hauteurs|terre|inv|Il dormait. Il dormait bien.
Corde de rappel|argent|cag|Bien serrée, dans le mauvais sens.
Éboulis|terre|fon|La montagne éternue.
Granit|terre|mur|On ne passe pas.
Oxygène rare|azur|sip|À cette hauteur, chaque souffle compte.
Avalanche dorée|or|vag|Le soleil était levé depuis dix minutes de trop.
Source chaude|vapeur|soi|Les pieds dedans, les yeux fermés.
Yéti|glace|gar|Il est timide. Il imite tes gestes.
Dent de dragon|braise2|pic|On l'appelait ainsi sur les cartes.
Arête|argent|lam|Un pas à gauche, un pas à droite, mille mètres.
Drapeau au sommet|sang|sat|Il est planté sur un morceau d'île qui s'envole.
La montagne accouche|terre/magma|mon+col|Ce n'était pas une souris.
# Le désert
Grain de sable|sable|tra|Un seul. Dans le mauvais engrenage.
Mirage|songe|mir|L'oasis te ressemble.
Scorpion|rouille|lan|La queue arrive en premier.
Dune qui marche|sable|vag|Un mètre par an, d'habitude.
Rose des sables|sable|fle|Des pétales de pierre, fins comme des lames.
Caravane|or|leg|Vingt chameaux de moins, vingt mages de plus.
Simoun|sable|tor|Le vent du sud a faim.
Obélisque|or|jug|Il cherchait une place.
Soif|sang|sip|Tu bois à leur santé.
Serpent à sonnette|jade|dra|Il a prévenu. Deux fois.
Midi pile|lumiere|orb|Plus une seule ombre au sol.
Verre fondu|verre|zon|Le sable a eu très chaud.
Scarabée|or|com|Il pousse un petit soleil devant lui.
Tempête sèche|sable|toi|Des éclairs, et pas une goutte.
Ossements|nacre|jai|Ils étaient là avant les dunes.
Puits à sec|sable|tro|On jette une pierre, on n'entend jamais le bruit.
Khamsin|braise2|sou|Cinquante jours de vent en deux secondes.
Lame de silex|verre|dan|Très vieille, et toujours coupante.
Tapis volant|pourpre|nua|Le motif est d'époque.
Tribut|or|plu|Le roi enterré rend l'argent.
Fennec|braise2|inv|Deux grandes oreilles, une très mauvaise humeur.
Tombeau scellé|terre|poi|On referme la porte.
Zénith|lumiere|ann|Le soleil passe par chaque anneau.
Nuit du désert|abysse|gel|Il fait moins dix. Ils n'avaient pas de manteau.
Sphinx sans énigme|or|gar|Il ne pose plus de questions.
Le désert avance|sable/feu|roy+vag|Demain, il sera à la mer.
# Le cirque des glaces
Patin|glace|dan|Huit figures, huit blessures.
Boule de neige|glace|reb|Elle grossit à chaque bond.
Bonhomme de neige|glace|inv|Il a une carotte et des intentions.
Verglas|verre|gel|Personne ne tient debout.
Flocon|nacre|cro|Six branches, toutes différentes, toutes coupantes.
Glace pilée|glace|nov|Avec un peu de sirop.
Igloo|glace|boc|Il fait bon dedans.
Traîneau|glace|per|Attention devant.
Stalagmite fine|verre|jai|Elle sonne quand elle casse.
Aurore pliée|aurore|ten|Deux pans de ciel se referment.
Souffle du nord|glace|sou|Il a traversé la banquise pour toi.
Iceberg|glace|sat|La partie cachée passe au-dessus.
Banquise qui craque|glace|ech|Elle craque par carrés.
Harfang|nacre|env|Des chouettes blanches, sans un bruit.
Lustre|verre|met|Trois mille pendeloques et un clou usé.
Neige rouge|noirrouge|plu|On n'en parle pas au village.
Moufle|cerise|boc|Tricotée main, à l'épreuve des démons.
Givre en dentelle|nacre|toi|Il pousse d'une vitre à l'autre.
Luge folle|azur|vri|Sans frein.
Sorbet|cerise|ast|Fraise, taille montagne.
Dernier glacier|azur|vag|Il ne lui reste qu'un voyage.
Œil de glace|azur|oei|Il ne cligne jamais.
Tigre des neiges|glace|gue|On ne voit que les dents.
Polaire|aurore|ray|Une lumière verte qui ne chauffe pas.
Six mois de nuit|abysse|roy|Tu éteins. Ils cherchent l'interrupteur.
La reine patine|glace/aurore|spi+cst|Chaque tour dessine une étoile.
# La musique
Do grave|abysse|org|On le sent dans le ventre.
Archet|argent|iai|Un aller, sans retour.
Corde cassée|argent|cha|Elle fouette tout l'orchestre.
Cymbales|or|eta|Entre les deux, c'était une mauvaise place.
Métronome|rouille|pen|Cent vingt à la minute.
Trompette bouchée|or|sou|La note sort d'un seul coup.
Triolet|songe|reb|Trois notes pour le prix de deux.
Solo de batterie|corail|raf|Le batteur n'écoute plus personne.
Harpe|or|cag|Vingt-deux cordes, toutes tendues sur eux.
Fausse note|corail|bri|Le cristal n'a pas supporté.
Piano à queue|encre|met|Par la fenêtre du sixième.
Gamme montante|azur|cas|Do, ré, mi, boum.
Flûte|jade|spi|Les serpents aiment bien.
Contretemps|temps|ech|Toujours sur l'autre case.
Chœur|lumiere|leg|Vingt voix, une seule note.
Silence écrit|argent|sus|Une mesure entière de rien.
Tambour de guerre|sang|tam|Il s'entend d'une île à l'autre.
Grelot|verre|fro|Six petites cloches pas gentilles.
Refrain|songe|com|Il revient, il revient, il revient.
Sourdine|ombre|cta|Tout s'éteint doucement.
Orgue|lumiere|col|Chaque tuyau sort du sol.
Boîte à musique|cerise|fle|La danseuse a des lames.
Diapason|argent|nov|Tout vibre, tout casse.
Hurlement de guitare|plasma|ray|Le volume est sur onze.
Baguette de chef|nacre|sce|Un geste, et tout le monde entre.
Accord final|or/argent|poi+tam|L'orchestre se lève.
# La cuisine
Poêle à frire|argent|mar|Un classique.
Grain de poivre|encre|tra|Vingt grains, moulus fin.
Eau bouillante|vapeur|vag|Ne pas porter à ébullition près des ennemis.
Couteau d'office|argent|lan|Le petit. C'est toujours le petit.
Farine|nacre|zon|Ne pas approcher d'une flamme. Oups.
Rouleau à pâtisserie|terre|vri|Dans l'escalier, en chaussons.
Œufs brouillés|or|reb|Il en reste onze.
Sel|nacre|gel|Une pincée par personne.
Piment oiseau|corail|jai|Il pique deux fois.
Four à pain|braise2|dom|Thermostat neuf cents.
Pâte levée|sable|sat|Elle a triplé de volume, et l'île avec.
Friture|feu|fon|Ça saute hors de la casserole.
Fouet|or|tou|En neige, bien ferme.
Plat du jour|braise2|met|Il est servi.
Louche|argent|pen|Encore un peu ?
Sauce épaisse|sang|vag|Mijotée huit heures.
Hachoir|argent|ten|Clac, clac.
Miel chaud|miel|cni|Il coule, il prend, il ne lâche plus.
Citron pressé|seve|poi|Jusqu'à la dernière goutte.
Gâteau d'anniversaire|cerise|col|Neuf cent bougies.
Champagne|or|can|Le bouchon n'a jamais été retrouvé.
Rôti|feu|gue|On referme la porte du four.
Tasse de thé|jade|soi|Le vieux du village avait raison.
Ail|nacre|vol|Tout le monde recule.
Chef étoilé|etoile|cst|Trois étoiles. Dans la figure.
Banquet|miel/feu|plu+gue|Tout le monde est invité. Tout le monde est au menu.
# Les bêtes
Griffure|rouille|moi|Le chat voulait dormir.
Essaim|miel|nue|Ils sont douze mille et ils ont ton odeur.
Cobra d'onyx|encre|dra|Il se dresse avant de tomber.
Taureau|sang|vri|La porte de l'arène vient de s'ouvrir.
Chauves-souris|ombre|env|Elles voient avec les oreilles.
Grenouille|jade|reb|Un bond, un coup de langue, un bond.
Toile d'araignée|argent|toi|La propriétaire rentre bientôt.
Hérisson|rouille|spi|Il s'est mis en boule. Il a tout lâché.
Paon|azur|orn|Il montre toutes ses plumes. Elles coupent.
Meute grise|argent|inv|Ils courent sans bruit, tous à la même vitesse.
Morsure|sang|gue|Une seule, bien placée.
Bernard-l'ermite|corail|boc|Tu empruntes une coquille.
Fourmis de feu|braise2|sce|Une sur chacun. Pour commencer.
Rhinocéros|terre|per|Il a une mauvaise vue. C'est leur problème.
Pieuvre|encre|fue|Huit bras, un nuage noir.
Coq de bruyère|or|tam|Quatre cris, et le jour se lève de force.
Panthère|encre|dan|Tu ne vois que des yeux, puis plus rien.
Luciole|lumiere|fro|De la taille d'un ballon.
Corne de licorne|nacre|iai|On te croira ou pas.
Baleine|abysse|met|Elle saute. Elle retombe.
Caméléon|jade|tel|Il était là tout le temps.
Mante|jade|ten|Elle prie, puis elle se referme.
Papillons de nuit|pourpre|env|Attirés par tout ce qui brille encore.
Dragon de papier|cerise|dra|Plié mille fois. Il prend mal les critiques.
Mammouth|glace|gar|Il se souvient de tout.
L'arche est pleine|nature/or|inv+env|Deux de chaque, et tous énervés.
# L'alchimie
Fiole bleue|azur|reb|L'étiquette dit : ne pas agiter.
Mercure|argent|zon|Il coule vers eux tout seul.
Soufre|seve|fon|Ça sent la bêtise.
Pierre rouge|sang|ast|Elle change tout ce qu'elle touche en souvenir.
Distillation|vapeur|col|Goutte à goutte, mais vers le haut.
Plomb en or|or|ech|Une case sur deux.
Sel gemme|cristalrose|pic|Rose, salé, très pointu.
Acide|seve|vag|Il passera au travers du sol aussi.
Fumée violette|pourpre|cag|Ne respirez pas.
Réaction en chaîne|plasma|cha|La première était un accident.
Élixir|miel|soi|Goût cerise.
Creusage|terre|tou|À la recherche du bon ingrédient.
Homoncule|cristalrose|leg|Tu avais mis trop de poudre.
Cinabre|noirrouge|cas|Il explose par ordre croissant.
Éther|etoile|nov|Il remplit tout, puis il remplit trop.
Alambic|vapeur|spi|Trois tours de serpentin, puis la sortie.
Antimoine|encre|sce|Le symbole est joli. L'effet, moins.
Solvant universel|neant|zon|On ne sait pas dans quoi le ranger.
Verre soufflé|verre|fle|La bulle tient une seconde.
Poudre noire|encre|cas|Une traînée, une allumette.
Vapeur rouge|noirrouge|dom|Le laboratoire est fermé de l'intérieur.
Catalyseur|plasma|buf|Tu vas trois fois plus vite et tu souris bizarrement.
Phosphore|jade|jai|Il brille dans le noir, puis dans eux.
Grand œuvre|or|ann|Sept étapes, une seule sortie.
Transmutation|cristalrose|gel|Tout le monde en statue.
Le laboratoire saute|seve/plasma|nov+fon|Les voisins s'y attendaient.
# Les astres
Croissant fin|nacre|lan|La lune avait un bord coupant.
Étoile filante|etoile|plo|Fais un vœu. Vite.
Poussière d'étoile|etoile|nue|Tout en est fait. Eux aussi, bientôt.
Tache solaire|braise2|zon|Le soleil a débordé.
Anneau de Saturne|sable|moi|Emprunté pour la soirée.
Comète apprivoisée|azur|com|Elle répond à son nom.
Révolution|etoile|orn|Huit planètes, une seule colère.
Vent solaire|lumiere|sou|Huit minutes de voyage.
Nébuleuse|pourpre|fle|Elle s'ouvre, et des étoiles en sortent.
Quinconce|etoile|ech|Le ciel, bien rangé.
Marée lunaire|nacre|sip|Tout se penche du même côté.
Orbite basse|argent|orb|On distingue très bien les visages.
Pluie d'août|etoile|plu|Soixante à l'heure. Ici, à la seconde.
Astre jumeau|braise2|ten|L'un de chaque côté.
Lumière fossile|or|ray|Partie avant que l'île existe.
Pulsar|plasma|cro|Il tourne six cents fois par seconde.
Éclipse partielle|eclipse|iai|Le jour s'est ouvert d'un trait.
Gravité lourde|neant|poi|Deux masses s'attirent. Ils sont entre.
Trou de ver|espace|por|On entre ici, on en sort partout.
Sonde perdue|rouille|met|Elle rentre à la maison. Vite.
Horizon|eclipse|lam|Une ligne qui ne finit pas.
Satellite naturel|nacre|sat|Il fallait bien le fabriquer avec quelque chose.
Voie lactée|etoile|spi|Trois bras, trente étoiles chacun.
Naine blanche|nacre|ast|Une cuillère pèse une montagne.
Silence de l'espace|abysse|sus|Personne n'entend rien. Tout est arrêté.
Naissance d'un soleil|braise2/etoile|sol+nov|Reculez de cent cinquante millions de kilomètres.
# Les fantômes
Drap blanc|nacre|gel|C'est idiot, mais ça marche.
Courant d'air|vent|tel|La porte était pourtant fermée.
Chaînes traînées|rouille|cni|On les entend dans l'escalier.
Table tournante|pourpre|tou|Un coup pour oui, deux coups pour aïe.
Main froide|glace|poi|Sur l'épaule, puis sur l'autre.
Portrait qui suit|songe|oei|Il te regardait. Maintenant il les regarde, eux.
Veilleuse éteinte|ombre|cta|Il y avait quelqu'un sous le lit.
Feux du marais|jade|env|Ils connaissent le marais par cœur.
Brume du cimetière|vapeur|zon|Elle s'arrête aux genoux. Les mains, non.
Cri lointain|pourpre|nov|Pas si lointain.
Escalier sans fin|encre|cas|Une marche de plus à chaque fois.
Revenant|ombre|rel|Il avait oublié ses clés.
Faux du portier|encre|moi|Il fait l'appel.
Bougie renversée|braise2|toi|La flamme court d'un rideau à l'autre.
Double-fond|neant|asc|Le plancher n'était qu'une suggestion.
Rire dans les murs|songe|raf|De tous les côtés, et personne.
Pendu au clocher|encre|pen|Il se balance encore.
Oubliettes|ombre|tro|On les a oubliées, justement.
Miroir voilé|pourpre|mir|Quelqu'un a retiré le drap.
Somnambule|songe|dan|Tu dors. Tes mains, non.
Croque-mitaine|encre|inv|Il existait donc.
Treizième coup|ombre|jug|L'horloge n'en a que douze.
Bal des absents|nacre|leg|La musique reprend, la poussière danse.
Pacte|noirrouge|sce|Signe ici, ici, et ici.
Manoir|ombre|roy|La porte se referme toute seule.
Nuit des lanternes éteintes|ombre/jade|rel+env|Ils se lèvent, et leurs lumières avec.
# Le royaume
Couronne|or|orn|Lourde, et très bien aiguisée.
Bannière|sang|tot|Tant qu'elle flotte, elle frappe.
Édit royal|or|vol|Lu à voix haute. Tous à genoux.
Archers du rempart|argent|plu|Au signal.
Bouffon|cerise|reb|Il saute, il rit, il explose.
Bélier|rouille|vri|La porte a dit non. Une fois.
Tour d'angle|terre|jug|Déplacée en diagonale. C'est interdit.
Échec|encre|ech|Le roi est menacé.
Mat|argent|iai|Et voilà.
Trébuchet|terre|met|Quatre-vingt-dix kilos à trois cents mètres.
Garde rapprochée|argent|leg|Ils ont tous ton visage. C'est pratique.
Impôt|or|sip|Dix pour cent. Puis dix. Puis dix.
Herse|rouille|jai|Elle descend d'habitude.
Tournoi|sang|per|Une lance, un cheval imaginaire.
Vitrail|cristalrose|bri|Il racontait une belle histoire.
Trône de ronces|seve|dom|On s'y assoit une fois.
Catapulte à poules|or|fon|L'ingénieur s'est trompé de caisse.
Bourreau|encre|mar|Il fait ça très proprement.
Serment|lumiere|ann|Sept anneaux, une parole.
Oriflamme|feu|lam|Une bande de tissu rouge, longue comme l'île.
Dernier carré|argent|boc|Dos à dos avec soi-même.
Messager|azur|dan|Il court d'un camp à l'autre.
Haute trahison|noirrouge|cag|Personne ne sort de la salle.
Champion|or|gar|Il combat à ta place, quand tu combats.
Sacre|lumiere|buf|Tu te sens soudain très important.
Le roi est tombé|or/noirrouge|jug+cha|Vive le roi.
# Le métier à tisser
Aiguille|argent|tra|Elle passe, le fil suit.
Fil d'argent|argent|cha|Il traverse six boutons.
Ourlet|cerise|lam|Bien droit, à deux doigts du sol.
Patron|nacre|sce|On découpe en suivant les pointillés.
Navette|corail|com|Aller, retour, aller, retour.
Nœud plat|rouille|cni|Impossible à défaire avec les dents.
Bobine folle|cerise|tou|Elle roule sous tous les meubles.
Ciseaux de tailleur|argent|poi|Deux lames, un seul avis.
Point de croix|corail|cro|Quatre branches, bien régulières.
Dentelle noire|encre|toi|Fine, et sans pitié.
Déchirure|pourpre|bri|Elle continue toute seule.
Mètre ruban|miel|iai|Quarante mètres, d'un coup sec.
Épingles|argent|jai|Tombées par terre. Pointe en l'air.
Rapiéçage|cerise|soi|On ne voit presque rien.
Manteau d'étoiles|etoile|boc|Doublé, chaud, à l'épreuve des météores.
Trame|azur|cag|Dessus, dessous, dessus.
Bouton perdu|nacre|reb|Il est sous le canapé. Non. Non plus.
Velours|pourpre|nue|Très doux. Trop.
Tapisserie|or|por|Les chevaliers en sortent les armes à la main.
Soie|nacre|spi|Un kilomètre par cocon.
Doublure|songe|leg|La même chose, à l'intérieur.
Faux pli|neant|rup|L'espace a été mal repassé.
Coup de fer|vapeur|plo|À température coton.
Cape rouge|sang|nua|Elle claque au vent, tu montes.
Dernière maille|noirrouge|cta|On tire dessus, et tout vient.
La couturière a fini|cerise/argent|toi+epe|Elle retire toutes les épingles.
# Les profondeurs
Goutte|eau|reb|Elle tombait depuis mille ans.
Lampe de mineur|miel|fro|Six lampes, et plus de mineur.
Grisou|seve|nov|Le canari l'avait dit.
Filon|or|cas|Il court sous la roche et ressort.
Wagonnet|rouille|per|Le frein est resté à la gare.
Pic de chauve-souris|encre|pic|On ne lève jamais assez la tête.
Lac souterrain|abysse|zon|Sans fond, sans bruit, sans retour.
Dynamite|corail|sce|Un bâton pour chacun.
Cristal géant|cristalrose|jug|Il pousse, il pousse, il casse.
Ver des roches|terre|dra|Il ne creuse pas, il mange.
Écho profond|abysse|tam|On t'a répondu. Tu n'avais rien dit.
Géode|pourpre|fle|Grise dehors. Dedans, une fête.
Coup de pioche|argent|pen|Et encore un.
Champignon lumineux|aurore|tot|Il éclaire et il tire.
Boyau|terre|gue|Il se resserre.
Marais noir|encre|sip|La lampe s'éteint, puis la main.
Cœur de pierre|terre|boc|Il ne ressent plus rien.
Charbon ardent|braise2|spi|Il en restait sous la cendre.
Golem de quartz|cristalrose|inv|Il sonne quand il marche.
Éboulement|terre|plu|Tout le plafond, en une fois.
Fissure chaude|magma|sei|On voit le rouge au travers.
Pilier|terre|ech|Le toit ne tenait qu'à ça.
Ténèbres épaisses|ombre|dom|On peut les toucher. Elles aussi.
Noyau|magma|ast|Le milieu du monde, en petit.
Remontée|vapeur|tel|La cage grince, puis tu es dehors.
Le fond répond|magma/abysse|jai+tro|Il a une très grosse voix.
# Les rêves
Marchand de sable|sable|gel|Une poignée dans les yeux.
Chute sans fin|songe|sat|Le sol s'éloigne, puis revient très fort.
Dents qui tombent|nacre|plu|On vérifie avec la langue.
Couloir trop long|songe|per|Tu cours. Pour une fois, tu avances.
Éléphant rose|cristalrose|inv|Ne pense surtout pas à lui.
Escalier en papier|nacre|cas|Chaque marche se froisse et explose.
Pluie de plumes|nacre|nue|L'oreiller avait raison.
Lune en fromage|miel|ast|Avec des trous. Elle en fait aussi.
Oubli|vapeur|sip|Comment tu t'appelais, déjà ?
Cheval à bascule|cerise|pen|Il date de tes quatre ans. Il a grandi.
Voix de personne|songe|vol|Elle dit ton prénom. Eux l'entendent aussi.
Porte au plafond|azur|por|Il fallait juste lever les yeux.
Encrier renversé dans le ciel|encre|plu|Il pleut des taches.
Réveil en sursaut|lumiere|nov|Le cœur bat, les murs aussi.
Montagne molle|songe|poi|Elle se replie comme une couverture.
Poisson volant|azur|env|Ils nagent dans l'air, sans s'étonner.
Miroir à l'envers|verre|mir|C'est eux, l'image.
Bras trop longs|songe|raf|Tu touches le fond de la vallée.
Labyrinthe|jade|cag|Les murs avancent.
Berceuse|aurore|soi|Personne ne la connaît en entier.
Monstre gentil|cristalrose|gar|Il vit dans le placard. Il est de ton côté.
Seconde peau|nacre|mue|Tu te réveilles dans quelqu'un de plus fort.
Horloge molle|temps|toi|Elle coule d'un piquet à l'autre.
Vol plané|vent|nua|Comme quand tu étais petit.
Cauchemar en boîte|flammenoire|gue|Il ne fallait pas ouvrir.
Rêver qu'on rêve|songe/azur|roy+leg|Et à l'intérieur, on rêve encore.
# Le port de nuit
Lanterne rouge|sang|fro|Six quais, six lanternes.
Bruine|vapeur|jai|Elle tombe vers le haut, ce soir.
Contrebande|encre|tel|Tu n'étais pas là. Tu n'as jamais été là.
Amarre coupée|argent|cha|Elle siffle, elle attrape tout.
Grue|rouille|pen|Le crochet n'est attaché à rien.
Caisse de rhum|miel|reb|Elle s'est ouverte au troisième bond.
Mouettes|nacre|env|Ce ne sont pas des frites, mais bon.
Docker|terre|raf|Trente sacs à l'heure. À la seconde.
Pavillon noir|flammenoire|rid|Personne n'ose l'enlever.
Sillage|azur|iai|La trace reste, le bateau est loin.
Coup de grisou marin|abysse|bri|La coque a fait un drôle de bruit.
Rat des quais|ombre|inv|Il a des amis.
Boulet|encre|tra|Deux canons sur trois ont tiré.
Abordage|sang|leg|Dix-huit, une corde chacun.
Gouvernail|rouille|moi|Barre à tribord toute.
Corne de brume|vapeur|sou|On l'entend depuis le large.
Feu Saint-Elme|plasma|mrq|Il danse sur chaque mât.
Cale sèche|terre|poi|On referme les deux portes.
Longue-vue|or|ray|Tu les vois. Ils te voient trop tard.
Figure de proue|or|met|Elle est partie devant.
Treuil|rouille|cni|Il remonte ce qu'il a trouvé.
Marée noire|encre|vag|Épaisse, et facile à allumer.
Naufrageur|flammenoire|cro|Un faux phare, sur les vrais rochers.
Quai numéro treize|ombre|por|Les bateaux qui en partent arrivent toujours.
Dernier appel|argent|ann|Tous les passagers sont priés de courir.
Le port entier sombre|abysse/encre|sat+vag|On ne garde que les mouettes.
# Le tribunal
Marteau du juge|or|mar|Silence.
Pièce à conviction|argent|lan|Elle est entrée par la fenêtre.
Balance|or|ten|Chaque plateau pèse une tonne.
Témoin oculaire|azur|oei|Il a tout vu. Il voit encore.
Perpétuité|encre|cag|Non négociable.
Appel rejeté|noirrouge|nov|Au suivant.
Menottes|argent|cni|Deux par personne.
Circonstances aggravantes|braise2|buf|Tu avais prévenu.
Procès-verbal|nacre|raf|Quarante pages, lues très vite.
Greffier|encre|tra|Il note tout, avec une plume pointue.
Flagrant délit|lumiere|per|La main dans le sac, ton pied dans la porte.
Échafaud|rouille|jug|Construit en deux secondes, utilisé en une.
Bandeau|ombre|gel|Elle est aveugle, eux aussi maintenant.
Sentence lue|noirrouge|cta|Exécutoire immédiatement.
Code civil|terre|met|L'édition reliée.
Contre-interrogatoire|corail|reb|Répondez par oui ou par non. Aïe n'est pas une réponse.
Alibi|songe|mng|Tu étais à dix-huit endroits à la fois.
Preuve par neuf|or|ech|Le compte est bon.
Clémence|lumiere|soi|Pour toi seulement.
Exil|espace|sat|Avec leurs meubles et leur terrain.
Jurés|pourpre|orn|Douze, et tous d'accord.
Vice de forme|cristalrose|bri|Tout le dossier s'effondre.
Prison de verre|verre|mir|On les voit de partout.
Verdict|argent|iai|Un mot, un trait.
Dernière volonté|lumiere|enc|On a le droit d'en avoir une. La tienne.
La cour se retire|or/encre|cro+cta|Elle ne revient pas.
# Le théâtre
Trois coups|terre|tam|Et le rideau se lève.
Rideau|sang|mur|En velours, à l'épreuve de tout.
Projecteur|lumiere|orb|Tout le monde te regarde. Surtout eux.
Trappe|ombre|gue|Sortie des artistes.
Doublure de scène|nacre|leg|Elles connaissent le texte par cœur.
Poignard en carton|argent|fro|Le carton, c'était pour les répétitions.
Coup de théâtre|pourpre|bri|Personne ne l'avait vu venir.
Souffleur|vent|sou|Il a oublié de le faire doucement.
Tirade|or|spi|Sans reprendre son souffle.
Masque rieur|or|oei|Il rit de quelque chose derrière toi.
Masque triste|azur|sip|Il pleure ce qu'ils perdent.
Côté cour|braise2|ten|Et côté jardin, en même temps.
Lustre décroché|verre|pen|Le fantôme de la maison salue.
Machiniste|rouille|cni|Il tire toutes les cordes.
Décor en trompe-l'œil|songe|mir|La porte était peinte.
Entrée en scène|or|vri|Fracassante.
Aparté|encre|tel|Tu reviens dans un instant.
Duel au premier acte|argent|dan|On compte sept touches.
Tomates|corail|plu|Le public est venu avec ce qu'il fallait.
Fumigènes|vapeur|dom|On ne voit plus que ta silhouette.
Rappel|cerise|reb|Encore ! Encore !
Roses lancées|cerise|jai|Avec les épines, à cette vitesse.
Spectre du père|jade|gar|Il a deux mots à leur dire.
Grande scène de mort|noirrouge|fle|Longue, belle, définitive.
Changement de costume|cerise|mue|En coulisses, tu es devenu quelqu'un d'autre.
Rideau final|sang/or|lam+plu|Le public est debout. Il n'a pas le choix.
# Les ruines
Colonne brisée|terre|jug|Dorique, je crois.
Inscription|or|sce|Traduction : ne pas toucher.
Mosaïque|cristalrose|ech|Il manque quelques carreaux. Bientôt tous.
Amphore|rouille|reb|Elle était entière jusqu'ici.
Lézard de pierre|terre|inv|Il se chauffait au soleil depuis mille ans.
Voûte|terre|poi|Elle tenait debout par habitude.
Dieu oublié|jade|gar|Il se souvient de tout, lui.
Pierre levée|terre|jai|Elle s'est levée du mauvais pied.
Autel|noirrouge|orb|On n'a jamais nettoyé la tache.
Aqueduc|eau|vag|Il manque une arche.
Buste sans tête|nacre|met|On a retrouvé la tête, plus tard, plus bas.
Lierre centenaire|seve|toi|Il tenait le mur. Il tient autre chose.
Poussière de temple|sable|nue|Chaque grain a entendu une prière.
Gardiens jumeaux|or|ten|Un de chaque côté de la porte.
Clé rouillée|rouille|lan|Elle ouvre. N'importe quoi.
Oracle|songe|cta|Il avait dit que ça finirait comme ça.
Feu sacré|braise2|cro|On ne devait pas le laisser seul.
Labyrinthe effondré|terre|cas|Couloir après couloir.
Statue pleureuse|eau|fon|Elle pleure très fort.
Relique|or|boc|Un os, une boîte, beaucoup de confiance.
Prêtresse du sel|nacre|gel|Elle s'est retournée. Eux aussi.
Bas-relief|sable|leg|Ils sortent du mur en rang.
Tablette|terre|ann|Sept lignes, une malédiction.
Malédiction|flammenoire|cag|Trois mille ans de garantie.
Ciel peint|azur|por|Le plafond s'ouvre sur un vrai.
Le temple se redresse|or/terre|mon+cro|Pierre par pierre, et de mauvaise humeur.
# La haute magie
Premier cercle|arcane|orn|Celui qu'on apprend. Celui qu'on n'oublie pas.
Contresort|nacre|nov|Non.
Glyphe volant|arcane|fro|Dessiné en l'air, lancé à la main.
Miroir de mana|azur|boc|Il renvoie la politesse.
Rune instable|plasma|reb|Elle n'est pas finie.
Formule courte|etoile|tra|Tout est dans la prononciation.
Formule longue|arcane|ann|Tout est dans la patience.
Bâton planté|jade|tot|Il apprend vite.
Main spectrale|pourpre|poi|Il y en a deux, finalement.
Sixième doigt|cristalrose|raf|Très pratique pour compter.
Main gauche|flammenoire|ray|La droite n'est pas au courant.
Racine de mana|azur|jai|Le sol en est plein.
Familier|jade|env|Il a amené la famille.
Porte dérobée|pourpre|tel|Il y en a une dans chaque mur.
Cercle de sel|nacre|dom|Rien ne sort. C'était pour ça.
Nom véritable|noirrouge|cta|Il suffit de le prononcer.
Orbe captif|azur|com|Il préférerait être ailleurs, il le montre.
Triangle|etoile|toi|Trois sommets, aucune sortie.
Ombre détachée|encre|dan|Elle travaille à son compte.
Voix double|songe|sou|Les deux disent la même chose. Fort.
Écorce du monde|terre|bri|On gratte, ça se décolle.
Œil intérieur|or|oei|Il s'est tourné vers l'extérieur.
Baguette de sureau|seve|iai|Bois tendre, coup dur.
Compas|argent|moi|Un cercle parfait.
Magie sans manuel|cristalrose|mue|On n'a pas lu la page des précautions.
Le dernier cercle|arcane/or|ann+roy|Il se referme sur tout le monde.
# Les colères
Agacement|corail|tra|Un petit soupir, vingt projectiles.
Impatience|braise2|raf|Tu ne voulais plus attendre.
Porte claquée|terre|bri|Et le mur avec.
Regard noir|encre|oei|Tu n'as même pas froncé les sourcils.
Mots de trop|corail|cas|Chacun est pire que le précédent.
Verre brisé|verre|spi|Lancé contre le mur, il est revenu.
Poing sur la table|or|mar|La table était une colline.
Vieille rancune|rouille|cni|Dix ans que tu la gardes au chaud.
Jalousie|jade|gue|Verte, avec beaucoup de dents.
Goutte de trop|eau|met|Le vase était pourtant immense.
Sang chaud|sang|mue|On te l'a toujours dit.
Colère froide|glace|cta|La pire des deux.
Larmes de rage|azur|jai|Elles montent.
Cri étouffé|ombre|nov|Dans un oreiller gros comme une montagne.
Vengeance|noirrouge|sce|Tu avais fait une liste.
Tout casser|terre|tam|Méthodiquement.
Tempête intérieure|tempete|dom|Elle est sortie.
Insomnie|pourpre|cro|Ça tourne, ça tourne, ça tourne.
Mauvaise foi|songe|leg|C'est vous tous qui avez tort.
Dent contre dent|nacre|ten|Et œil pour œil.
Feu aux joues|braise2|sou|Tu réponds un peu vite.
Bouc émissaire|encre|reb|Il fallait que ça tombe sur quelqu'un.
Grincement|argent|toi|Une craie sur l'ardoise du monde.
Coup de tête|or|vri|Tu y repenseras plus tard.
Fureur de vivre|plasma|buf|Tu n'as jamais été aussi réveillé.
Colère noire|flammenoire/corail|nov+mar|Il n'y a plus rien à dire.
# La fin des temps
Avant-dernière heure|eclipse|tam|On les entend toutes.
Pluie de cendres|encre|plu|Elle tombait déjà hier.
Cavalier pâle|nacre|per|Il ne ralentit pas.
Cavalier roux|rouille|vri|Il a une grande épée et peu de conversation.
Cavalier noir|encre|dan|Il tient une balance. Elle penche.
Trompette du matin|or|sou|La première des sept.
Coupe renversée|sang|vag|On avait dit de ne pas la remplir.
Étoile absinthe|jade|met|L'eau sera amère.
Sauterelles|seve|nue|Elles ont des visages, presque.
Septième sceau|noirrouge|sce|Il restait celui-là.
Balance rompue|or|pen|Un des plateaux est parti.
Désert de demain|sable|dom|Il n'y aura plus que lui.
Soleil fatigué|braise2|com|Il fait son dernier tour.
Lune fendue|nacre|bri|On voit les étoiles à travers.
Mer de verre|verre|ech|Tranquille. Puis en morceaux.
Sans lendemain|temps|cta|Le calendrier s'arrête là.
Couronne d'épines noires|flammenoire|orn|Elle tourne et ne pardonne pas.
Arbre calciné|flammenoire|fle|Il fleurit une dernière fois.
Ville engloutie|abysse|poi|Deux vagues, une seule rue.
Les morts comptent|ombre|leg|Ils sont plus nombreux que les vivants.
Ange de fer|argent|gar|Il n'a pas d'ailes. Il n'en a pas besoin.
Ciel décousu|pourpre|por|Des choses regardent par les trous.
Ultime rayon|eclipse|ray|Après lui, il faudra des bougies.
Silence d'après|nacre|sus|Même la poussière attend.
Grand vide|neant|enc|Il ne reste qu'à le remplir.
Rien ne va plus|eclipse/flammenoire|ech+pgt|Les jeux sont faits.
# Le commencement
Première goutte|eau|fon|Avant elle, il n'y avait pas de bruit.
Première flamme|feu|cro|Quelqu'un a dû la nommer.
Premier vent|vent|spi|Il ne savait pas encore où aller.
Première pierre|terre|ann|On a construit tout le reste dessus.
Premier matin|lumiere|sou|Il a tout découvert d'un coup.
Première nuit|ombre|spi|Elle a commencé par avoir peur.
Première neige|glace|env|Chaque flocon a des ailes.
Premier pas|jade|per|Il était de quarante mètres.
Premier mot|arcane|vol|Tout le monde s'est tu pour l'écouter.
Première étoile|etoile|com|Elle cherche encore sa place.
Première larme|azur|fle|Une fleur a poussé là.
Premier sang|sang|dan|Personne ne sait qui a commencé.
Premier feu de camp|braise2|tot|On s'y réchauffe. Eux, beaucoup.
Première roue|terre|moi|Le reste a suivi.
Premier fer|rouille|mar|Il est tombé du ciel, comme les autres.
Première ombre|encre|lan|Elle est arrivée juste après la lumière.
Premier rire|cristalrose|nov|Contagieux. Dévastateur.
Premier souffle|vapeur|soi|On devrait s'en souvenir plus souvent.
Premier océan|abysse|vag|Il cherchait un bord.
Première montagne|terre|sat|Elle a voulu voir plus haut.
Premier or|or|fle|Et aussitôt, la première dispute.
Premier rêve|songe|fro|On ne l'a raconté à personne.
Premier éclair|plasma|jug|La vie, paraît-il, vient de là.
Première porte|espace|por|Quelqu'un était déjà de l'autre côté.
Premier mage|arcane|gar|Il te ressemble. C'est normal.
Avant tout|nacre/neant|enc+cst|Il n'y avait que toi, et tu as compté jusqu'à zéro.
`.trim().split('\n');
