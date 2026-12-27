--!strict
-- Les pouvoirs du jeu. Pour en ajouter un : copier un bloc, changer les valeurs,
-- et l'ajouter à `ordre` en bas du fichier.
--
-- genre :
--   projectile  tir qui explose au contact      rayon      trait instantané
--   zone        frappe l'endroit visé           autour     frappe autour de soi
--   charge      fonce tout droit                clignement téléportation derrière la cible
--   ligne       frappes successives au sol      attraction attire la cible
--   vague       rayon continu, traverse tout     sphere     grosse sphère lente, traverse tout
--   puits       aspire puis implose              barriere   intouchable un instant
--   rafale      coups répétés devant soi         deferlante onde qui avance et s'élargit
--   contre      renvoie le prochain coup         eveil      plus fort et plus rapide un moment
--   retour      revient dans le passé            temps      fige tout le monde
--   voile       invisibilité, prochain coup renforcé

export type Competence = {
	nom: string,
	description: string,
	genre: string,
	posture: string,
	recharge: number,
	degats: number,
	preparation: number, -- secondes entre l'appui et l'effet
	portee: number,
	rayon: number,
	vitesse: number?,
	nombre: number?,
	eventail: number?, -- degrés entre deux projectiles
	delai: number?, -- secondes d'avertissement au sol
	coups: number?,
	intervalle: number?,
	etourdit: number?,
	repousse: number?,
	souleve: number?,
	ralentit: number?, -- secondes
	brule: number?, -- dégâts par seconde pendant 3 s
	duree: number?,
	bonus: number?,
	perceGarde: boolean?,
	guide: number?, -- projectile qui poursuit la cible ; plus c'est grand, plus il tourne vite
	forme: string?, -- boule, lame, lance, croissant, shuriken, fleche, poing, bete, double, dragon
	taille: number?, -- grossit le projectile
	ouverture: number?, -- élargissement d'une déferlante
	vol: number?, -- part des dégâts rendue en PV
	soin: number?,
	cout: number, -- énergie dépensée (la barre fait 100)
	coutPV: number?, -- PV dépensés
	allure: number?, -- multiplicateur de vitesse
	annule: boolean?, -- brise barrières, ripostes et transformations
	style: string?, -- autre apparence, voir `styles`
	brise: boolean?, -- vide la garde adverse
}

-- Mode d'éveil : seulement pour les grimoires où la transformation a un sens.
export type Eveil = {
	nom: string,
	description: string,
	parure: string, -- voir Eveils.luau
	style: string?,
	duree: number,
	bonus: number, -- dégâts
	allure: number, -- vitesse
	soin: number,
	armure: number?, -- part des dégâts reçus
	drain: number?, -- PV perdus par seconde
	competences: { [number]: Competence }, -- techniques remplacées pendant l'éveil
}

export type Style = {
	couleur: Color3,
	clair: Color3,
	sombre: Color3,
	element: string, -- feu, foudre, ombre, energie, glace, vent, eau, sable, sang, lame, choc, temps, acier
}

export type Pouvoir = {
	nom: string,
	devise: string,
	prix: number,
	couleur: Color3,
	clair: Color3,
	sombre: Color3,
	element: string,
	arme: string?, -- identifiant dans Armes : remplace l'arme choisie
	bonusArme: number?,
	competences: { Competence }, -- trois techniques puis l'ultime
	eveil: Eveil?,
}

local liste: { [string]: Pouvoir } = {
	aucun = {
		nom = "Sans grimoire",
		devise = "Pas de magie : +40 % de dégâts avec ton arme.",
		prix = 0,
		couleur = Color3.fromRGB(190, 176, 160),
		clair = Color3.fromRGB(250, 244, 232),
		sombre = Color3.fromRGB(62, 56, 58),
		element = "acier",
		bonusArme = 1.4,
		competences = {
			{ nom = "Coup lourd", description = "Prend son temps, mais brise la garde.", genre = "rafale", posture = "abat", cout = 20, recharge = 1.8, degats = 15, preparation = 0.35, portee = 11, rayon = 7, coups = 1, intervalle = 0.1, repousse = 60, etourdit = 0.8, brise = true },
			{ nom = "Lancer", description = "Jette une lame de rechange.", genre = "projectile", posture = "taille", cout = 20, recharge = 2.1, degats = 11, preparation = 0.18, portee = 80, rayon = 3, vitesse = 110, forme = "arme", etourdit = 0.5 },
			{ nom = "Balayage", description = "Un tour complet, bras tendu.", genre = "autour", posture = "tranche1", cout = 25, recharge = 2.4, degats = 11, preparation = 0.15, portee = 0, rayon = 10, repousse = 45, etourdit = 0.5 },
			{ nom = "Rage", description = "Se soigne, puis 10 s plus fort et plus vif.", genre = "eveil", posture = "ultime", cout = 100, recharge = 30, degats = 0, preparation = 0.4, portee = 0, rayon = 0, duree = 10, bonus = 1.45, allure = 1.3, soin = 30, perceGarde = true },
		},
	},
	brasier = {
		nom = "Brasier",
		devise = "Frappe fort, brûle longtemps.",
		prix = 0,
		couleur = Color3.fromRGB(255, 106, 32),
		clair = Color3.fromRGB(255, 214, 110),
		sombre = Color3.fromRGB(122, 24, 12),
		element = "feu",
		competences = {
			{ nom = "Comète", description = "Boule de feu qui explose et brûle.", genre = "projectile", posture = "tir", cout = 20, recharge = 1.5, degats = 13, preparation = 0.2, portee = 130, rayon = 8, vitesse = 115, brule = 1.5, repousse = 30, etourdit = 0.3 },
			{ nom = "Charge ardente", description = "Fonce et renverse tout sur le passage.", genre = "charge", posture = "charge", cout = 25, recharge = 2.4, degats = 15, preparation = 0.15, portee = 42, rayon = 6, duree = 0.35, repousse = 45, souleve = 30, etourdit = 0.6 },
			{ nom = "Geyser de lave", description = "Fait jaillir la lave à l'endroit visé.", genre = "zone", posture = "leve", cout = 30, recharge = 3.3, degats = 17, preparation = 0.2, portee = 60, rayon = 10, delai = 0.65, souleve = 62, etourdit = 0.8, brule = 2 },
			{ nom = "Soleil déchu", description = "Un soleil s'écrase sur l'arène. Perce la garde.", genre = "zone", posture = "ultime", cout = 100, recharge = 30, degats = 42, preparation = 0.5, portee = 80, rayon = 26, delai = 1.4, souleve = 45, repousse = 70, etourdit = 1, brule = 3, perceGarde = true },
		},
	},
	foudre = {
		nom = "Foudre",
		devise = "Plus rapide que le regard.",
		prix = 0,
		couleur = Color3.fromRGB(82, 170, 255),
		clair = Color3.fromRGB(226, 244, 255),
		sombre = Color3.fromRGB(38, 42, 140),
		element = "foudre",
		competences = {
			{ nom = "Trait fulgurant", description = "Éclair instantané, droit devant.", genre = "rayon", posture = "tir", cout = 15, recharge = 1.8, degats = 14.5, preparation = 0.28, portee = 85, rayon = 3.5, etourdit = 0.5 },
			{ nom = "Pas-éclair", description = "Apparaît derrière la cible et frappe.", genre = "clignement", posture = "taille", cout = 20, recharge = 2.7, degats = 12.1, preparation = 0.1, portee = 48, rayon = 9, etourdit = 0.7 },
			{ nom = "Dôme d'orage", description = "La foudre tourne autour de toi.", genre = "autour", posture = "leve", cout = 25, recharge = 3.6, degats = 4.9, preparation = 0.2, portee = 0, rayon = 14, coups = 4, intervalle = 0.25, etourdit = 0.35 },
			{ nom = "Colère céleste", description = "Pluie d'éclairs sur une large zone.", genre = "zone", posture = "ultime", cout = 100, recharge = 30, degats = 4.5, preparation = 0.5, portee = 80, rayon = 24, delai = 0.7, coups = 9, intervalle = 0.28, etourdit = 0.25, perceGarde = true },
		},
	},
	ombre = {
		nom = "Ombre",
		devise = "On ne la voit qu'une fois.",
		prix = 400,
		couleur = Color3.fromRGB(150, 70, 235),
		clair = Color3.fromRGB(236, 150, 255),
		sombre = Color3.fromRGB(22, 10, 40),
		element = "ombre",
		competences = {
			{ nom = "Lames d'ombre", description = "Trois lames en éventail.", genre = "projectile", posture = "taille", cout = 20, recharge = 1.5, degats = 10.6, preparation = 0.15, portee = 90, rayon = 3, vitesse = 130, nombre = 3, eventail = 9, etourdit = 0.25, forme = "lame" },
			{ nom = "Étreinte du néant", description = "Attire un adversaire jusqu'à toi.", genre = "attraction", posture = "tir", cout = 25, recharge = 3, degats = 15.8, preparation = 0.25, portee = 48, rayon = 6, etourdit = 0.9 },
			{ nom = "Voile", description = "Invisible 4 s, prochain coup renforcé.", genre = "voile", posture = "leve", cout = 30, recharge = 9.8, degats = 0, preparation = 0.1, portee = 0, rayon = 0, duree = 4, bonus = 2.2 },
			{ nom = "Domaine des ténèbres", description = "Un dôme qui ralentit et dévore.", genre = "autour", posture = "ultime", cout = 100, recharge = 30, degats = 5.5, preparation = 0.6, portee = 0, rayon = 30, coups = 11, intervalle = 0.4, ralentit = 1, perceGarde = true },
		},
	},
	energie = {
		nom = "Énergie",
		devise = "Crie plus fort, frappe plus fort.",
		prix = 600,
		couleur = Color3.fromRGB(255, 196, 40),
		clair = Color3.fromRGB(255, 250, 200),
		sombre = Color3.fromRGB(120, 70, 10),
		element = "energie",
		competences = {
			{ nom = "Rafale", description = "Cinq boules d'énergie d'un coup.", genre = "projectile", posture = "tir", cout = 20, recharge = 1.8, degats = 5, preparation = 0.15, portee = 110, rayon = 4, vitesse = 135, nombre = 5, eventail = 5, etourdit = 0.2 },
			{ nom = "Explosion d'aura", description = "Repousse tout le monde autour de toi.", genre = "autour", posture = "leve", cout = 25, recharge = 3, degats = 13, preparation = 0.25, portee = 0, rayon = 15, repousse = 65, souleve = 25, etourdit = 0.6 },
			{ nom = "Transmission", description = "Apparaît derrière la cible et frappe.", genre = "clignement", posture = "taille", cout = 25, recharge = 3, degats = 11, preparation = 0.1, portee = 55, rayon = 9, etourdit = 0.6 },
			{ nom = "Vague absolue", description = "Un rayon géant qui traverse les immeubles.", genre = "vague", posture = "vague", cout = 100, recharge = 30, degats = 7, preparation = 0.9, portee = 170, rayon = 7, coups = 8, intervalle = 0.18, etourdit = 0.3, perceGarde = true },
		},
		eveil = {
			nom = "Super éveil", description = "Les cheveux dorés, l'aura qui hurle.", parure = "meches",
			duree = 18, bonus = 1.3, allure = 1.35, soin = 25,
			competences = {
				[1] = { nom = "Rafale infinie", description = "Neuf boules d'énergie.", genre = "projectile", posture = "tir", cout = 20, recharge = 1.5, degats = 2.6, preparation = 0.1, portee = 120, rayon = 4, vitesse = 150, nombre = 9, eventail = 4, etourdit = 0.2 },
			},
		},
	},
	vide = {
		nom = "Vide",
		devise = "Attire, repousse, efface.",
		prix = 1200,
		couleur = Color3.fromRGB(120, 80, 255),
		clair = Color3.fromRGB(220, 200, 255),
		sombre = Color3.fromRGB(30, 12, 70),
		element = "energie",
		competences = {
			{ nom = "Répulsion", description = "Une onde rouge qui projette à travers les murs.", genre = "projectile", posture = "tir", cout = 20, recharge = 1.8, degats = 12, preparation = 0.22, portee = 110, rayon = 7, vitesse = 125, repousse = 85, souleve = 15, etourdit = 0.5 },
			{ nom = "Attraction", description = "Un point bleu aspire tout, puis implose.", genre = "puits", posture = "leve", cout = 30, recharge = 3.6, degats = 2.5, preparation = 0.25, portee = 65, rayon = 16, coups = 5, intervalle = 0.22, etourdit = 0.35 },
			{ nom = "Barrière", description = "Intouchable 1,5 s, tant que tu n'attaques pas.", genre = "barriere", posture = "leve", cout = 35, recharge = 10.5, degats = 3, preparation = 0.05, portee = 0, rayon = 9, duree = 1.5, repousse = 40 },
			{ nom = "Effacement", description = "Une sphère qui raye une rue de la carte.", genre = "sphere", posture = "ultime", cout = 100, recharge = 30, degats = 42, preparation = 0.9, portee = 150, rayon = 12, vitesse = 65, repousse = 60, souleve = 30, etourdit = 1, perceGarde = true },
		},
	},
	givre = {
		nom = "Givre",
		devise = "Le combat s'arrête quand il le décide.",
		prix = 900,
		couleur = Color3.fromRGB(110, 225, 240),
		clair = Color3.fromRGB(240, 255, 255),
		sombre = Color3.fromRGB(28, 84, 128),
		element = "glace",
		competences = {
			{ nom = "Lance de givre", description = "Tir rapide qui ralentit.", genre = "projectile", posture = "tir", cout = 20, recharge = 1.5, degats = 12, preparation = 0.18, portee = 140, rayon = 4, vitesse = 150, ralentit = 2.5, etourdit = 0.2, forme = "lance" },
			{ nom = "Crocs de glace", description = "Des pics surgissent en ligne droite.", genre = "ligne", posture = "sol", cout = 25, recharge = 2.7, degats = 18, preparation = 0.25, portee = 52, rayon = 6, souleve = 48, etourdit = 0.7 },
			{ nom = "Cercueil de glace", description = "Gèle sur place ceux qui sont dans la zone.", genre = "zone", posture = "leve", cout = 30, recharge = 3.9, degats = 10, preparation = 0.2, portee = 55, rayon = 8, delai = 0.6, etourdit = 1.6 },
			{ nom = "Ère glaciaire", description = "Tout gèle autour de toi. Perce la garde.", genre = "autour", posture = "ultime", cout = 100, recharge = 30, degats = 42, preparation = 0.9, portee = 0, rayon = 34, etourdit = 1.6, ralentit = 4, perceGarde = true },
		},
	},
	spirale = {
		nom = "Spirale",
		devise = "Ne revient jamais sur sa parole.",
		prix = 200,
		couleur = Color3.fromRGB(70, 160, 255),
		clair = Color3.fromRGB(230, 245, 255),
		sombre = Color3.fromRGB(20, 50, 120),
		element = "vent",
		competences = {
			{ nom = "Orbe tourbillon", description = "Fonce avec une sphère de vent dans la main.", genre = "charge", posture = "charge", cout = 20, recharge = 2.1, degats = 12, preparation = 0.2, portee = 36, rayon = 6, duree = 0.32, repousse = 65, souleve = 15, etourdit = 0.6 },
			{ nom = "Doubles", description = "Trois copies de toi poursuivent la cible.", genre = "projectile", posture = "leve", cout = 25, recharge = 2.7, degats = 5.2, preparation = 0.25, portee = 110, rayon = 4, vitesse = 58, nombre = 3, eventail = 28, guide = 4, forme = "double", etourdit = 0.35 },
			{ nom = "Shuriken de vent", description = "Lame tournante qui explose en tempête.", genre = "projectile", posture = "taille", cout = 25, recharge = 2.7, degats = 11.1, preparation = 0.25, portee = 120, rayon = 10, vitesse = 105, forme = "shuriken", souleve = 25, etourdit = 0.4 },
			{ nom = "Étoile-tourbillon", description = "Un shuriken géant qui avale un immeuble.", genre = "projectile", posture = "ultime", cout = 100, recharge = 30, degats = 42, preparation = 0.8, portee = 160, rayon = 25, vitesse = 90, forme = "shuriken", taille = 3, repousse = 60, souleve = 40, etourdit = 1, perceGarde = true },
		},
		eveil = {
			nom = "Manteau du renard", description = "Neuf queues de lumière orange.", parure = "queues", style = "renard",
			duree = 18, bonus = 1.25, allure = 1.35, soin = 20,
			competences = {
				[1] = { nom = "Orbe géant", description = "Une sphère grande comme une voiture.", genre = "charge", posture = "charge", cout = 20, recharge = 1.8, degats = 17, preparation = 0.15, portee = 48, rayon = 10, duree = 0.36, repousse = 85, souleve = 25, etourdit = 0.8 },
				[3] = { nom = "Bombe de la bête", description = "Une sphère dense qui traverse les murs.", genre = "sphere", posture = "tir", cout = 30, recharge = 3.6, degats = 20, preparation = 0.4, portee = 100, rayon = 7, vitesse = 75, repousse = 50, souleve = 20, etourdit = 0.7 },
			},
		},
	},
	elastique = {
		nom = "Élastique",
		devise = "Ses bras vont plus loin que tes tirs.",
		prix = 300,
		couleur = Color3.fromRGB(255, 90, 90),
		clair = Color3.fromRGB(255, 225, 190),
		sombre = Color3.fromRGB(150, 40, 30),
		element = "choc",
		competences = {
			{ nom = "Poing élastique", description = "Le bras s'étire jusqu'à la cible.", genre = "rayon", posture = "tir", cout = 15, recharge = 1.5, degats = 13.2, preparation = 0.22, portee = 62, rayon = 4, repousse = 55, souleve = 10, etourdit = 0.4 },
			{ nom = "Mitraille", description = "Dix coups de poing en une seconde.", genre = "rafale", posture = "rafale", cout = 20, recharge = 2.7, degats = 2.2, preparation = 0.15, portee = 18, rayon = 7, coups = 10, intervalle = 0.1, etourdit = 0.25 },
			{ nom = "Fusée", description = "Se catapulte à travers les murs.", genre = "charge", posture = "charge", cout = 20, recharge = 2.4, degats = 14.3, preparation = 0.2, portee = 54, rayon = 6, duree = 0.4, repousse = 50, souleve = 20, etourdit = 0.5 },
			{ nom = "Poing du géant", description = "Un poing gros comme une maison.", genre = "projectile", posture = "ultime", cout = 100, recharge = 30, degats = 43, preparation = 0.9, portee = 150, rayon = 20, vitesse = 85, forme = "poing", taille = 5, repousse = 95, souleve = 30, etourdit = 1, perceGarde = true },
		},
		eveil = {
			nom = "Cinquième vitesse", description = "Cheveux blancs, rire aux éclats.", parure = "nuage", style = "nuage",
			duree = 18, bonus = 1.3, allure = 1.45, soin = 25,
			competences = {
				[1] = { nom = "Poing blanc", description = "Le bras traverse toute la rue.", genre = "rayon", posture = "tir", cout = 15, recharge = 1.1, degats = 14, preparation = 0.15, portee = 100, rayon = 6, repousse = 80, souleve = 15, etourdit = 0.5 },
				[3] = { nom = "Rebond", description = "Le sol devient élastique et propulse tout.", genre = "autour", posture = "sol", cout = 20, recharge = 2.4, degats = 13, preparation = 0.2, portee = 0, rayon = 18, souleve = 85, etourdit = 1 },
			},
		},
	},
	sable = {
		nom = "Sable",
		devise = "Le désert obéit à son regard.",
		prix = 350,
		couleur = Color3.fromRGB(214, 170, 100),
		clair = Color3.fromRGB(250, 225, 170),
		sombre = Color3.fromRGB(120, 84, 44),
		element = "sable",
		competences = {
			{ nom = "Vague de sable", description = "Le sable jaillit en ligne droite.", genre = "ligne", posture = "sol", cout = 20, recharge = 2.1, degats = 18.1, preparation = 0.22, portee = 55, rayon = 6, souleve = 40, etourdit = 0.5 },
			{ nom = "Cercueil de sable", description = "Enferme et broie ceux de la zone.", genre = "zone", posture = "leve", cout = 30, recharge = 3.9, degats = 15.6, preparation = 0.2, portee = 55, rayon = 8, delai = 0.55, etourdit = 1.5 },
			{ nom = "Bouclier de sable", description = "Intouchable 2 s, tant que tu n'attaques pas.", genre = "barriere", posture = "leve", cout = 35, recharge = 10.5, degats = 3.9, preparation = 0.05, portee = 0, rayon = 8, duree = 2, repousse = 35 },
			{ nom = "Tsunami du désert", description = "Une vague qui ensevelit toute la rue.", genre = "deferlante", posture = "ultime", cout = 100, recharge = 30, degats = 40, preparation = 0.9, portee = 110, rayon = 8, ouverture = 0.16, souleve = 45, repousse = 55, etourdit = 1.1, perceGarde = true },
		},
	},
	maree = {
		nom = "Souffle de l'eau",
		devise = "Coule, puis tranche.",
		prix = 450,
		couleur = Color3.fromRGB(40, 130, 240),
		clair = Color3.fromRGB(210, 240, 255),
		sombre = Color3.fromRGB(16, 50, 130),
		element = "eau",
		arme = "katana",
		competences = {
			{ nom = "Croissant d'eau", description = "Une lame d'eau file devant toi.", genre = "projectile", posture = "taille", cout = 20, recharge = 1.5, degats = 9.5, preparation = 0.16, portee = 100, rayon = 5, vitesse = 125, forme = "croissant", etourdit = 0.35 },
			{ nom = "Roue d'eau", description = "Tournoie vers l'avant en tranchant.", genre = "charge", posture = "charge", cout = 25, recharge = 2.4, degats = 11.1, preparation = 0.12, portee = 38, rayon = 7, duree = 0.35, souleve = 40, etourdit = 0.6 },
			{ nom = "Tourbillon", description = "Un remous aspire puis éclate.", genre = "puits", posture = "leve", cout = 30, recharge = 3.6, degats = 2, preparation = 0.25, portee = 55, rayon = 15, coups = 5, intervalle = 0.22, etourdit = 0.35 },
			{ nom = "Dragon d'eau", description = "Un dragon poursuit ta cible.", genre = "projectile", posture = "ultime", cout = 100, recharge = 30, degats = 42, preparation = 0.8, portee = 190, rayon = 13, vitesse = 72, guide = 3.5, forme = "dragon", taille = 2.5, repousse = 60, souleve = 35, etourdit = 1, perceGarde = true },
		},
		eveil = {
			nom = "Danse du soleil", description = "Son souffle passe de l'eau au feu.", parure = "soleil", style = "soleil",
			duree = 16, bonus = 1.25, allure = 1.25, soin = 20,
			competences = {
				[1] = { nom = "Croissant solaire", description = "Une lame de feu qui brûle.", genre = "projectile", posture = "taille", cout = 15, recharge = 1.2, degats = 13, preparation = 0.14, portee = 115, rayon = 7, vitesse = 135, forme = "croissant", taille = 1.8, brule = 2, etourdit = 0.4 },
				[2] = { nom = "Roue de feu", description = "Tournoie en laissant des flammes.", genre = "charge", posture = "charge", cout = 20, recharge = 1.8, degats = 13.5, preparation = 0.1, portee = 46, rayon = 8, duree = 0.36, souleve = 45, brule = 2, etourdit = 0.6 },
				[3] = { nom = "Cercle solaire", description = "Un cercle de feu autour de toi.", genre = "autour", posture = "taille", cout = 25, recharge = 2.7, degats = 14, preparation = 0.15, portee = 0, rayon = 15, brule = 2, repousse = 30, etourdit = 0.6 },
			},
		},
	},
	sang = {
		nom = "Sang",
		devise = "Tes blessures le soignent.",
		prix = 500,
		couleur = Color3.fromRGB(190, 10, 30),
		clair = Color3.fromRGB(255, 90, 100),
		sombre = Color3.fromRGB(60, 0, 8),
		element = "sang",
		competences = {
			{ nom = "Sang perçant", description = "Un jet instantané et très long.", genre = "rayon", posture = "tir", cout = 20, recharge = 1.8, degats = 13, preparation = 0.3, portee = 110, rayon = 3, etourdit = 0.35 },
			{ nom = "Lames écarlates", description = "Quatre disques de sang en éventail.", genre = "projectile", posture = "taille", cout = 20, recharge = 1.8, degats = 5, preparation = 0.15, portee = 90, rayon = 3, vitesse = 125, nombre = 4, eventail = 8, forme = "shuriken", etourdit = 0.25 },
			{ nom = "Festin", description = "Blesse autour de toi et te soigne.", genre = "autour", posture = "leve", cout = 30, recharge = 3.6, degats = 11, preparation = 0.25, portee = 0, rayon = 13, vol = 1, etourdit = 0.5 },
			{ nom = "Supernova pourpre", description = "Le sang explose encore et encore.", genre = "autour", posture = "ultime", cout = 100, recharge = 30, degats = 5.5, preparation = 0.6, portee = 0, rayon = 24, coups = 9, intervalle = 0.22, vol = 0.35, etourdit = 0.3, perceGarde = true },
		},
	},
	verrous = {
		nom = "Huit verrous",
		devise = "Pas de magie. Juste du travail.",
		prix = 550,
		couleur = Color3.fromRGB(60, 220, 110),
		clair = Color3.fromRGB(210, 255, 210),
		sombre = Color3.fromRGB(30, 90, 50),
		element = "choc",
		competences = {
			{ nom = "Tornade de feuilles", description = "Un coup de pied tournant qui fonce.", genre = "charge", posture = "charge", cout = 20, recharge = 1.8, degats = 13, preparation = 0.1, portee = 36, rayon = 6, duree = 0.28, repousse = 45, souleve = 15, etourdit = 0.5 },
			{ nom = "Lotus", description = "Envoie tout le monde en l'air.", genre = "autour", posture = "leve", cout = 25, recharge = 2.7, degats = 13, preparation = 0.18, portee = 0, rayon = 10, souleve = 75, etourdit = 0.9 },
			{ nom = "Ouverture", description = "6 s plus rapide et plus fort, coûte 8 PV.", genre = "eveil", posture = "ultime", cout = 35, recharge = 11.9, degats = 0, preparation = 0.2, portee = 0, rayon = 0, duree = 6, bonus = 1.35, allure = 1.45, coutPV = 8 },
			{ nom = "Tigre du crépuscule", description = "Un coup de poing qui souffle la rue.", genre = "deferlante", posture = "ultime", cout = 100, recharge = 30, degats = 43, preparation = 0.8, portee = 100, rayon = 8, ouverture = 0.1, repousse = 90, souleve = 25, etourdit = 1, perceGarde = true, style = "crepuscule" },
		},
		eveil = {
			nom = "Huitième verrou", description = "La puissance d'une vie entière. Elle te brûle.", parure = "vapeur", style = "crepuscule",
			duree = 15, bonus = 1.6, allure = 1.6, soin = 30, drain = 2.5,
			competences = {
				[3] = { nom = "Paon du matin", description = "Des poings si rapides qu'ils s'enflamment.", genre = "rafale", posture = "rafale", cout = 20, recharge = 2.1, degats = 1.5, preparation = 0.1, portee = 17, rayon = 8, coups = 14, intervalle = 0.07, brule = 1.5, etourdit = 0.25 },
			},
		},
	},
	meute = {
		nom = "Bêtes d'ombre",
		devise = "Son ombre a des crocs.",
		prix = 650,
		couleur = Color3.fromRGB(70, 95, 160),
		clair = Color3.fromRGB(180, 210, 255),
		sombre = Color3.fromRGB(12, 14, 28),
		element = "ombre",
		competences = {
			{ nom = "Chiens de nuit", description = "Deux chiens traquent la cible.", genre = "projectile", posture = "sol", cout = 20, recharge = 2.1, degats = 8.8, preparation = 0.22, portee = 130, rayon = 4, vitesse = 64, nombre = 2, eventail = 34, guide = 5, forme = "bete", etourdit = 0.45 },
			{ nom = "Rapace d'orage", description = "La foudre tombe à l'endroit visé.", genre = "zone", posture = "leve", cout = 25, recharge = 2.7, degats = 15.4, preparation = 0.18, portee = 70, rayon = 8, delai = 0.45, etourdit = 0.6, style = "orage" },
			{ nom = "Langue du crapaud", description = "Ramène un adversaire vers toi.", genre = "attraction", posture = "tir", cout = 25, recharge = 3, degats = 9.9, preparation = 0.2, portee = 50, rayon = 6, etourdit = 0.8 },
			{ nom = "Horde de la nuit", description = "Sept bêtes lâchées en même temps.", genre = "projectile", posture = "ultime", cout = 100, recharge = 30, degats = 10, preparation = 0.8, portee = 190, rayon = 6, vitesse = 66, nombre = 7, eventail = 22, guide = 5, forme = "bete", taille = 1.5, etourdit = 0.5, perceGarde = true },
		},
	},
	lune = {
		nom = "Croc lunaire",
		devise = "Une lame, une seule trajectoire.",
		prix = 750,
		couleur = Color3.fromRGB(225, 228, 240),
		clair = Color3.fromRGB(255, 255, 255),
		sombre = Color3.fromRGB(14, 14, 26),
		element = "lame",
		arme = "katana",
		competences = {
			{ nom = "Croc lunaire", description = "Une onde tranchante en croissant.", genre = "projectile", posture = "taille", cout = 20, recharge = 1.5, degats = 11.4, preparation = 0.18, portee = 120, rayon = 5, vitesse = 130, forme = "croissant", taille = 1.3, etourdit = 0.3 },
			{ nom = "Pas fantôme", description = "Apparaît derrière la cible et tranche.", genre = "clignement", posture = "taille", cout = 25, recharge = 2.7, degats = 9.7, preparation = 0.08, portee = 50, rayon = 9, etourdit = 0.6 },
			{ nom = "Garde lunaire", description = "1 s : renvoie le prochain coup.", genre = "contre", posture = "contre", cout = 30, recharge = 8.4, degats = 0, preparation = 0.03, portee = 0, rayon = 0, duree = 1, bonus = 1.3 },
			{ nom = "Croc final", description = "Un croissant haut comme un immeuble.", genre = "projectile", posture = "ultime", cout = 100, recharge = 30, degats = 43, preparation = 0.9, portee = 180, rayon = 15, vitesse = 125, forme = "croissant", taille = 5, repousse = 70, souleve = 25, etourdit = 1, perceGarde = true, style = "lunenoire" },
		},
		eveil = {
			nom = "Masque creux", description = "Le masque tombe sur son visage. Lui aussi.", parure = "masque", style = "lunenoire",
			duree = 16, bonus = 1.35, allure = 1.4, soin = 20,
			competences = {
				[1] = { nom = "Croc sombre", description = "Un croissant noir, deux fois plus grand.", genre = "projectile", posture = "taille", cout = 15, recharge = 1.2, degats = 13.5, preparation = 0.14, portee = 140, rayon = 8, vitesse = 145, forme = "croissant", taille = 2.6, repousse = 45, etourdit = 0.4 },
			},
		},
	},
	ecarlate = {
		nom = "Regard écarlate",
		devise = "Il a déjà lu ton prochain geste.",
		prix = 850,
		couleur = Color3.fromRGB(90, 110, 255),
		clair = Color3.fromRGB(225, 230, 255),
		sombre = Color3.fromRGB(70, 0, 24),
		element = "foudre",
		competences = {
			{ nom = "Mille éclairs", description = "Fonce, la main chargée de foudre.", genre = "charge", posture = "charge", cout = 20, recharge = 2.1, degats = 15.4, preparation = 0.2, portee = 46, rayon = 6, duree = 0.3, repousse = 40, etourdit = 0.7 },
			{ nom = "Flammes noires", description = "Un feu noir qui brûle très longtemps.", genre = "zone", posture = "tir", cout = 25, recharge = 3, degats = 8.8, preparation = 0.15, portee = 65, rayon = 7, delai = 0.35, brule = 4, etourdit = 0.3, style = "flammesnoires" },
			{ nom = "Illusion", description = "Un regard, et la cible reste figée.", genre = "rayon", posture = "leve", cout = 30, recharge = 4.2, degats = 5.5, preparation = 0.25, portee = 48, rayon = 4, etourdit = 1.6, style = "illusion" },
			{ nom = "Flèche du titan", description = "Une flèche géante, presque instantanée.", genre = "projectile", posture = "ultime", cout = 100, recharge = 30, degats = 42, preparation = 1, portee = 200, rayon = 16, vitesse = 210, forme = "fleche", taille = 3, repousse = 70, souleve = 30, etourdit = 1, perceGarde = true, style = "titan" },
		},
		eveil = {
			nom = "Titan d'âme", description = "Un squelette géant encaisse à ta place.", parure = "titan", style = "titan",
			duree = 18, bonus = 1.15, allure = 1, soin = 15, armure = 0.55,
			competences = {
				[3] = { nom = "Lame du titan", description = "Le titan abat son épée sur la rue.", genre = "deferlante", posture = "taille", cout = 25, recharge = 2.7, degats = 17, preparation = 0.3, portee = 55, rayon = 7, ouverture = 0.04, repousse = 60, souleve = 20, etourdit = 0.7 },
			},
		},
	},
	demon = {
		nom = "Marque démoniaque",
		devise = "Frappe-le. Il attend que ça.",
		prix = 1000,
		couleur = Color3.fromRGB(135, 45, 185),
		clair = Color3.fromRGB(230, 140, 255),
		sombre = Color3.fromRGB(18, 6, 26),
		element = "feu",
		arme = "katana",
		competences = {
			{ nom = "Flammes infernales", description = "Une boule de feu violette qui colle.", genre = "projectile", posture = "tir", cout = 20, recharge = 1.8, degats = 11, preparation = 0.2, portee = 110, rayon = 7, vitesse = 115, brule = 2.5, etourdit = 0.3 },
			{ nom = "Riposte totale", description = "1,2 s : renvoie le prochain coup, plus fort.", genre = "contre", posture = "contre", cout = 25, recharge = 7, degats = 0, preparation = 0.03, portee = 0, rayon = 0, duree = 1.2, bonus = 1.6 },
			{ nom = "Mille entailles", description = "Une rafale de coups de lame.", genre = "rafale", posture = "rafale", cout = 25, recharge = 2.7, degats = 3, preparation = 0.12, portee = 13, rayon = 7, coups = 6, intervalle = 0.12, etourdit = 0.3 },
			{ nom = "Nuit infernale", description = "Un incendie noir avale la rue.", genre = "deferlante", posture = "ultime", cout = 100, recharge = 30, degats = 40, preparation = 0.9, portee = 110, rayon = 9, ouverture = 0.14, repousse = 55, souleve = 30, etourdit = 1, brule = 3.5, perceGarde = true, style = "flammesnoires" },
		},
		eveil = {
			nom = "Mode assaut", description = "Deux ailes de ténèbres et plus aucune retenue.", parure = "ailes", style = "flammesnoires",
			duree = 18, bonus = 1.35, allure = 1.35, soin = 25,
			competences = {
				[1] = { nom = "Enfer noir", description = "Une boule de feu noir géante.", genre = "projectile", posture = "tir", cout = 20, recharge = 1.5, degats = 14, preparation = 0.2, portee = 120, rayon = 11, vitesse = 120, taille = 2, brule = 3.5, repousse = 40, etourdit = 0.4 },
				[3] = { nom = "Mille entailles déchaînées", description = "Deux fois plus de coups.", genre = "rafale", posture = "rafale", cout = 20, recharge = 2.1, degats = 2.4, preparation = 0.08, portee = 15, rayon = 7, coups = 12, intervalle = 0.08, etourdit = 0.25 },
			},
		},
	},
	antimagie = {
		nom = "Antimagie",
		devise = "Aucune magie ne résiste à sa lame.",
		prix = 1100,
		couleur = Color3.fromRGB(200, 30, 50),
		clair = Color3.fromRGB(255, 130, 130),
		sombre = Color3.fromRGB(20, 8, 14),
		element = "lame",
		arme = "espadon",
		competences = {
			{ nom = "Entaille noire", description = "Perce les barrières et les ripostes.", genre = "projectile", posture = "taille", cout = 20, recharge = 1.5, degats = 10.1, preparation = 0.2, portee = 100, rayon = 5, vitesse = 120, forme = "croissant", taille = 1.3, repousse = 38, etourdit = 0.35, annule = true },
			{ nom = "Ruée du taureau", description = "Fonce, l'épée en avant.", genre = "charge", posture = "charge", cout = 25, recharge = 2.4, degats = 11.9, preparation = 0.15, portee = 46, rayon = 6, duree = 0.36, repousse = 55, souleve = 20, etourdit = 0.6 },
			{ nom = "Rupture", description = "Efface tirs et protections autour de toi.", genre = "autour", posture = "taille", cout = 25, recharge = 3, degats = 9.3, preparation = 0.12, portee = 0, rayon = 14, repousse = 35, etourdit = 0.5, annule = true },
			{ nom = "Lame du démon", description = "Une entaille qui fend la ville en deux.", genre = "deferlante", posture = "ultime", cout = 100, recharge = 30, degats = 42, preparation = 0.9, portee = 130, rayon = 8, ouverture = 0.04, repousse = 75, souleve = 25, etourdit = 1, annule = true, perceGarde = true },
		},
		eveil = {
			nom = "Forme démon", description = "Cornes, aile noire : ses lames brisent tout.", parure = "demon", style = "antidemon",
			duree = 18, bonus = 1.3, allure = 1.3, soin = 20,
			competences = {
				[1] = { nom = "Entaille démoniaque", description = "Une entaille immense qui annule tout.", genre = "projectile", posture = "taille", cout = 15, recharge = 1.2, degats = 15, preparation = 0.18, portee = 130, rayon = 8, vitesse = 140, forme = "croissant", taille = 2.6, repousse = 55, etourdit = 0.4, annule = true },
				[2] = { nom = "Vol du démon", description = "Traverse la rue d'un battement d'aile.", genre = "charge", posture = "charge", cout = 20, recharge = 1.5, degats = 15, preparation = 0.08, portee = 66, rayon = 7, duree = 0.4, repousse = 60, souleve = 25, etourdit = 0.6, annule = true },
			},
		},
	},
	impact = {
		nom = "Éclat noir",
		devise = "Un dixième de seconde, un seul poing.",
		prix = 1200,
		couleur = Color3.fromRGB(230, 30, 45),
		clair = Color3.fromRGB(255, 205, 205),
		sombre = Color3.fromRGB(12, 0, 5),
		element = "choc",
		competences = {
			{ nom = "Poing décalé", description = "Frappe deux fois : le poing, puis l'onde.", genre = "rafale", posture = "tir", cout = 15, recharge = 1.5, degats = 8, preparation = 0.12, portee = 11, rayon = 7, coups = 2, intervalle = 0.3, repousse = 25, etourdit = 0.5 },
			{ nom = "Percée", description = "Un pas, et il est déjà sur toi.", genre = "charge", posture = "charge", cout = 15, recharge = 2.1, degats = 13.8, preparation = 0.08, portee = 40, rayon = 6, duree = 0.26, repousse = 45, etourdit = 0.6 },
			{ nom = "Brise-sol", description = "Frappe le sol et soulève tout.", genre = "autour", posture = "sol", cout = 20, recharge = 3, degats = 14.9, preparation = 0.25, portee = 0, rayon = 13, souleve = 55, etourdit = 0.8 },
			{ nom = "Éclair noir", description = "Un coup parfait qui tord l'espace.", genre = "charge", posture = "ultime", cout = 100, recharge = 30, degats = 48, preparation = 0.6, portee = 48, rayon = 7, duree = 0.28, repousse = 120, souleve = 25, etourdit = 1.2, perceGarde = true, style = "eclairnoir" },
		},
	},
	seisme = {
		nom = "Séisme",
		devise = "Il fend l'air comme une vitre.",
		prix = 1400,
		couleur = Color3.fromRGB(200, 215, 240),
		clair = Color3.fromRGB(255, 255, 255),
		sombre = Color3.fromRGB(70, 80, 110),
		element = "choc",
		competences = {
			{ nom = "Fissure", description = "L'air se brise devant toi.", genre = "deferlante", posture = "tir", cout = 15, recharge = 2.1, degats = 12, preparation = 0.2, portee = 46, rayon = 4, ouverture = 0.12, repousse = 50, etourdit = 0.4 },
			{ nom = "Crevasse", description = "Le sol s'ouvre en ligne droite.", genre = "ligne", posture = "sol", cout = 20, recharge = 2.7, degats = 14, preparation = 0.25, portee = 58, rayon = 6, souleve = 50, etourdit = 0.6 },
			{ nom = "Onde sismique", description = "Repousse tout le monde.", genre = "autour", posture = "sol", cout = 25, recharge = 3.3, degats = 13, preparation = 0.25, portee = 0, rayon = 16, repousse = 65, souleve = 20, etourdit = 0.5 },
			{ nom = "Fin du monde", description = "Toute la rue tremble et s'écroule.", genre = "autour", posture = "ultime", cout = 100, recharge = 30, degats = 7, preparation = 0.8, portee = 0, rayon = 42, coups = 6, intervalle = 0.35, etourdit = 0.3, perceGarde = true },
		},
	},
	sanctuaire = {
		nom = "Sanctuaire",
		devise = "Tout ce qu'il regarde est déjà coupé.",
		prix = 1600,
		couleur = Color3.fromRGB(225, 45, 40),
		clair = Color3.fromRGB(255, 225, 215),
		sombre = Color3.fromRGB(52, 6, 8),
		element = "lame",
		competences = {
			{ nom = "Démembrement", description = "Trois entailles presque invisibles.", genre = "projectile", posture = "taille", cout = 20, recharge = 1.5, degats = 5.2, preparation = 0.12, portee = 110, rayon = 3, vitesse = 175, nombre = 3, eventail = 6, forme = "lame", etourdit = 0.25 },
			{ nom = "Découpe", description = "Une pluie de lames juste devant toi.", genre = "rafale", posture = "rafale", cout = 25, recharge = 2.7, degats = 2.8, preparation = 0.12, portee = 14, rayon = 7, coups = 6, intervalle = 0.11, etourdit = 0.3 },
			{ nom = "Flèche de feu", description = "Lente à préparer, terrible à l'arrivée.", genre = "projectile", posture = "tir", cout = 30, recharge = 3.9, degats = 14.6, preparation = 0.55, portee = 150, rayon = 11, vitesse = 165, forme = "fleche", brule = 2, souleve = 35, etourdit = 0.6, style = "flechefeu" },
			{ nom = "Sanctuaire maudit", description = "Tout est tranché autour de toi.", genre = "autour", posture = "ultime", cout = 100, recharge = 30, degats = 4.6, preparation = 0.7, portee = 0, rayon = 31, coups = 11, intervalle = 0.28, etourdit = 0.2, perceGarde = true },
		},
		eveil = {
			nom = "Forme originelle", description = "Quatre bras, donc deux fois plus de lames.", parure = "quatrebras",
			duree = 18, bonus = 1.25, allure = 1.1, soin = 25, armure = 0.8,
			competences = {
				[2] = { nom = "Découpe absolue", description = "Douze entailles en une seconde.", genre = "rafale", posture = "rafale", cout = 20, recharge = 1.8, degats = 2.2, preparation = 0.1, portee = 18, rayon = 8, coups = 12, intervalle = 0.08, etourdit = 0.25 },
			},
		},
	},
	horloge = {
		nom = "Horloge",
		devise = "Tu n'as rien vu. Normal.",
		prix = 1800,
		couleur = Color3.fromRGB(240, 190, 60),
		clair = Color3.fromRGB(255, 245, 200),
		sombre = Color3.fromRGB(60, 40, 90),
		element = "temps",
		competences = {
			{ nom = "Couteaux", description = "Six lames lancées d'un coup.", genre = "projectile", posture = "taille", cout = 20, recharge = 1.8, degats = 5.8, preparation = 0.12, portee = 100, rayon = 3, vitesse = 140, nombre = 6, eventail = 4, forme = "lance", etourdit = 0.2 },
			{ nom = "Cent poings", description = "Une rafale de coups au corps à corps.", genre = "rafale", posture = "rafale", cout = 25, recharge = 2.7, degats = 2.8, preparation = 0.1, portee = 12, rayon = 7, coups = 11, intervalle = 0.09, etourdit = 0.25 },
			{ nom = "Retour", description = "Reviens où tu étais il y a 4 s, avec tes PV.", genre = "retour", posture = "leve", cout = 35, recharge = 12.6, degats = 0, preparation = 0.05, portee = 0, rayon = 0, duree = 4 },
			{ nom = "Arrêt du temps", description = "Tout se fige 2,6 s, sauf toi.", genre = "temps", posture = "ultime", cout = 100, recharge = 30, degats = 14, preparation = 0.7, portee = 0, rayon = 60, duree = 2.6, perceGarde = true },
		},
	},
	poing = {
		nom = "Un seul coup",
		devise = "Il s'ennuie. Toi, beaucoup moins.",
		prix = 2200,
		couleur = Color3.fromRGB(255, 210, 60),
		clair = Color3.fromRGB(255, 250, 220),
		sombre = Color3.fromRGB(200, 40, 40),
		element = "choc",
		competences = {
			{ nom = "Coup normal", description = "Pour lui, c'est un coup normal.", genre = "rafale", posture = "tir", cout = 15, recharge = 1.8, degats = 17.8, preparation = 0.15, portee = 12, rayon = 7, coups = 1, intervalle = 0.1, repousse = 90, souleve = 15, etourdit = 0.6 },
			{ nom = "Coups en série", description = "Une rafale de coups normaux.", genre = "rafale", posture = "rafale", cout = 20, recharge = 2.7, degats = 2.5, preparation = 0.12, portee = 14, rayon = 7, coups = 10, intervalle = 0.09, etourdit = 0.25 },
			{ nom = "Bond", description = "Saute droit devant, murs compris.", genre = "charge", posture = "charge", cout = 15, recharge = 2.1, degats = 13.1, preparation = 0.12, portee = 60, rayon = 6, duree = 0.4, repousse = 40, souleve = 25, etourdit = 0.4 },
			{ nom = "Coup sérieux", description = "Sépare la ville. Et le ciel.", genre = "deferlante", posture = "ultime", cout = 100, recharge = 30, degats = 48, preparation = 1.2, portee = 200, rayon = 10, ouverture = 0.16, repousse = 130, souleve = 35, etourdit = 1.2, perceGarde = true },
		},
	},
}

-- Apparence d'une technique qui ne ressemble pas au reste de son grimoire (champ `style`).
local styles: { [string]: Style } = {
	orage = { couleur = Color3.fromRGB(255, 220, 90), clair = Color3.fromRGB(255, 250, 215), sombre = Color3.fromRGB(90, 70, 20), element = "foudre" },
	flammesnoires = { couleur = Color3.fromRGB(38, 22, 48), clair = Color3.fromRGB(200, 60, 90), sombre = Color3.fromRGB(8, 4, 12), element = "feu" },
	illusion = { couleur = Color3.fromRGB(215, 20, 40), clair = Color3.fromRGB(255, 120, 120), sombre = Color3.fromRGB(40, 0, 6), element = "ombre" },
	titan = { couleur = Color3.fromRGB(140, 80, 255), clair = Color3.fromRGB(235, 215, 255), sombre = Color3.fromRGB(50, 20, 110), element = "energie" },
	crepuscule = { couleur = Color3.fromRGB(255, 70, 50), clair = Color3.fromRGB(255, 225, 190), sombre = Color3.fromRGB(120, 16, 10), element = "choc" },
	lunenoire = { couleur = Color3.fromRGB(24, 22, 38), clair = Color3.fromRGB(190, 215, 255), sombre = Color3.fromRGB(4, 4, 10), element = "lame" },
	eclairnoir = { couleur = Color3.fromRGB(20, 4, 10), clair = Color3.fromRGB(255, 40, 60), sombre = Color3.fromRGB(0, 0, 0), element = "foudre" },
	antidemon = { couleur = Color3.fromRGB(34, 8, 16), clair = Color3.fromRGB(255, 50, 80), sombre = Color3.fromRGB(12, 4, 8), element = "lame" },
	renard = { couleur = Color3.fromRGB(255, 150, 30), clair = Color3.fromRGB(255, 235, 150), sombre = Color3.fromRGB(130, 50, 8), element = "energie" },
	nuage = { couleur = Color3.fromRGB(250, 248, 255), clair = Color3.fromRGB(255, 255, 255), sombre = Color3.fromRGB(196, 150, 220), element = "choc" },
	soleil = { couleur = Color3.fromRGB(255, 96, 30), clair = Color3.fromRGB(255, 226, 130), sombre = Color3.fromRGB(140, 22, 10), element = "feu" },
	flechefeu = { couleur = Color3.fromRGB(255, 110, 30), clair = Color3.fromRGB(255, 225, 130), sombre = Color3.fromRGB(120, 24, 10), element = "feu" },
}

return {
	styles = styles,
	style = function(id: string): Style
		return (liste[id] :: any) or styles[id]
	end,
	liste = liste,
	-- Du moins cher au plus cher.
	ordre = {
		"aucun", "brasier", "foudre", "spirale", "elastique", "sable", "ombre", "maree", "sang", "verrous", "energie", "meute",
		"lune", "ecarlate", "givre", "demon", "antimagie", "impact", "vide", "seisme", "sanctuaire", "horloge", "poing",
	},
}
