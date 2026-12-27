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
}

export type Pouvoir = {
	nom: string,
	devise: string,
	prix: number,
	couleur: Color3,
	clair: Color3,
	sombre: Color3,
	competences: { Competence }, -- trois techniques puis l'ultime
}

local liste: { [string]: Pouvoir } = {
	brasier = {
		nom = "Brasier",
		devise = "Frappe fort, brûle longtemps.",
		prix = 0,
		couleur = Color3.fromRGB(255, 106, 32),
		clair = Color3.fromRGB(255, 214, 110),
		sombre = Color3.fromRGB(122, 24, 12),
		competences = {
			{ nom = "Comète", description = "Boule de feu qui explose et brûle.", genre = "projectile", posture = "tir", recharge = 5, degats = 13, preparation = 0.2, portee = 130, rayon = 8, vitesse = 115, brule = 1.5, repousse = 30, etourdit = 0.3 },
			{ nom = "Charge ardente", description = "Fonce et renverse tout sur le passage.", genre = "charge", posture = "charge", recharge = 8, degats = 15, preparation = 0.15, portee = 42, rayon = 6, duree = 0.35, repousse = 45, souleve = 30, etourdit = 0.6 },
			{ nom = "Geyser de lave", description = "Fait jaillir la lave à l'endroit visé.", genre = "zone", posture = "leve", recharge = 11, degats = 17, preparation = 0.2, portee = 60, rayon = 10, delai = 0.65, souleve = 62, etourdit = 0.8, brule = 2 },
			{ nom = "Soleil déchu", description = "Un soleil s'écrase sur l'arène. Perce la garde.", genre = "zone", posture = "ultime", recharge = 0, degats = 42, preparation = 0.5, portee = 80, rayon = 26, delai = 1.4, souleve = 45, repousse = 70, etourdit = 1, brule = 3, perceGarde = true },
		},
	},
	foudre = {
		nom = "Foudre",
		devise = "Plus rapide que le regard.",
		prix = 0,
		couleur = Color3.fromRGB(82, 170, 255),
		clair = Color3.fromRGB(226, 244, 255),
		sombre = Color3.fromRGB(38, 42, 140),
		competences = {
			{ nom = "Trait fulgurant", description = "Éclair instantané, droit devant.", genre = "rayon", posture = "tir", recharge = 6, degats = 12, preparation = 0.28, portee = 85, rayon = 3.5, etourdit = 0.5 },
			{ nom = "Pas-éclair", description = "Apparaît derrière la cible et frappe.", genre = "clignement", posture = "taille", recharge = 9, degats = 10, preparation = 0.1, portee = 48, rayon = 9, etourdit = 0.7 },
			{ nom = "Dôme d'orage", description = "La foudre tourne autour de toi.", genre = "autour", posture = "leve", recharge = 12, degats = 4, preparation = 0.2, portee = 0, rayon = 14, coups = 4, intervalle = 0.25, etourdit = 0.35 },
			{ nom = "Colère céleste", description = "Pluie d'éclairs sur une large zone.", genre = "zone", posture = "ultime", recharge = 0, degats = 4.5, preparation = 0.5, portee = 80, rayon = 24, delai = 0.7, coups = 9, intervalle = 0.28, etourdit = 0.25, perceGarde = true },
		},
	},
	ombre = {
		nom = "Ombre",
		devise = "On ne la voit qu'une fois.",
		prix = 400,
		couleur = Color3.fromRGB(150, 70, 235),
		clair = Color3.fromRGB(236, 150, 255),
		sombre = Color3.fromRGB(22, 10, 40),
		competences = {
			{ nom = "Lames d'ombre", description = "Trois lames en éventail.", genre = "projectile", posture = "taille", recharge = 5, degats = 8, preparation = 0.15, portee = 90, rayon = 3, vitesse = 130, nombre = 3, eventail = 9, etourdit = 0.25 },
			{ nom = "Étreinte du néant", description = "Attire un adversaire jusqu'à toi.", genre = "attraction", posture = "tir", recharge = 10, degats = 12, preparation = 0.25, portee = 48, rayon = 6, etourdit = 0.9 },
			{ nom = "Voile", description = "Invisible 4 s, prochain coup renforcé.", genre = "voile", posture = "leve", recharge = 14, degats = 0, preparation = 0.1, portee = 0, rayon = 0, duree = 4, bonus = 2.2 },
			{ nom = "Domaine des ténèbres", description = "Un dôme qui ralentit et dévore.", genre = "autour", posture = "ultime", recharge = 0, degats = 5.5, preparation = 0.6, portee = 0, rayon = 30, coups = 11, intervalle = 0.4, ralentit = 1, perceGarde = true },
		},
	},
	energie = {
		nom = "Énergie",
		devise = "Crie plus fort, frappe plus fort.",
		prix = 600,
		couleur = Color3.fromRGB(255, 196, 40),
		clair = Color3.fromRGB(255, 250, 200),
		sombre = Color3.fromRGB(120, 70, 10),
		competences = {
			{ nom = "Rafale", description = "Cinq boules d'énergie d'un coup.", genre = "projectile", posture = "tir", recharge = 6, degats = 5, preparation = 0.15, portee = 110, rayon = 4, vitesse = 135, nombre = 5, eventail = 5, etourdit = 0.2 },
			{ nom = "Explosion d'aura", description = "Repousse tout le monde autour de toi.", genre = "autour", posture = "leve", recharge = 10, degats = 13, preparation = 0.25, portee = 0, rayon = 15, repousse = 65, souleve = 25, etourdit = 0.6 },
			{ nom = "Transmission", description = "Apparaît derrière la cible et frappe.", genre = "clignement", posture = "taille", recharge = 10, degats = 11, preparation = 0.1, portee = 55, rayon = 9, etourdit = 0.6 },
			{ nom = "Vague absolue", description = "Un rayon géant qui traverse les immeubles.", genre = "vague", posture = "ultime", recharge = 0, degats = 7, preparation = 0.9, portee = 170, rayon = 7, coups = 8, intervalle = 0.18, etourdit = 0.3, perceGarde = true },
		},
	},
	vide = {
		nom = "Vide",
		devise = "Attire, repousse, efface.",
		prix = 1200,
		couleur = Color3.fromRGB(120, 80, 255),
		clair = Color3.fromRGB(220, 200, 255),
		sombre = Color3.fromRGB(30, 12, 70),
		competences = {
			{ nom = "Répulsion", description = "Une onde rouge qui projette à travers les murs.", genre = "projectile", posture = "tir", recharge = 6, degats = 12, preparation = 0.22, portee = 110, rayon = 7, vitesse = 125, repousse = 85, souleve = 15, etourdit = 0.5 },
			{ nom = "Attraction", description = "Un point bleu aspire tout, puis implose.", genre = "puits", posture = "leve", recharge = 12, degats = 2.5, preparation = 0.25, portee = 65, rayon = 16, coups = 5, intervalle = 0.22, etourdit = 0.35 },
			{ nom = "Barrière", description = "Intouchable 1,5 s, tant que tu n'attaques pas.", genre = "barriere", posture = "leve", recharge = 15, degats = 3, preparation = 0.05, portee = 0, rayon = 9, duree = 1.5, repousse = 40 },
			{ nom = "Effacement", description = "Une sphère qui raye une rue de la carte.", genre = "sphere", posture = "ultime", recharge = 0, degats = 42, preparation = 0.9, portee = 150, rayon = 12, vitesse = 65, repousse = 60, souleve = 30, etourdit = 1, perceGarde = true },
		},
	},
	givre = {
		nom = "Givre",
		devise = "Le combat s'arrête quand il le décide.",
		prix = 900,
		couleur = Color3.fromRGB(110, 225, 240),
		clair = Color3.fromRGB(240, 255, 255),
		sombre = Color3.fromRGB(28, 84, 128),
		competences = {
			{ nom = "Lance de givre", description = "Tir rapide qui ralentit.", genre = "projectile", posture = "tir", recharge = 5, degats = 12, preparation = 0.18, portee = 140, rayon = 4, vitesse = 150, ralentit = 2.5, etourdit = 0.2 },
			{ nom = "Crocs de glace", description = "Des pics surgissent en ligne droite.", genre = "ligne", posture = "sol", recharge = 9, degats = 18, preparation = 0.25, portee = 52, rayon = 6, souleve = 48, etourdit = 0.7 },
			{ nom = "Cercueil de glace", description = "Gèle sur place ceux qui sont dans la zone.", genre = "zone", posture = "leve", recharge = 13, degats = 10, preparation = 0.2, portee = 55, rayon = 8, delai = 0.6, etourdit = 1.6 },
			{ nom = "Ère glaciaire", description = "Tout gèle autour de toi. Perce la garde.", genre = "autour", posture = "ultime", recharge = 0, degats = 42, preparation = 0.9, portee = 0, rayon = 34, etourdit = 1.6, ralentit = 4, perceGarde = true },
		},
	},
}

return {
	liste = liste,
	ordre = { "brasier", "foudre", "ombre", "energie", "givre", "vide" },
}
