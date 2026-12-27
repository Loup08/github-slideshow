--!strict
-- Armes de corps à corps : aucune magie, juste du bois et de l'acier.
-- Le bloc `pieces` dessine l'arme : la poignée est à l'origine, la lame part vers -Z.
export type Arme = {
	nom: string,
	description: string,
	prix: number,
	degats: { number }, -- les quatre coups du combo
	delai: number, -- entre deux coups
	delaiFin: number, -- après le quatrième
	portee: number,
	ouverture: number, -- cosinus : plus c'est petit, plus l'arc est large
	etourdit: number,
	repousse: number, -- recul du quatrième coup
	casse: number, -- force contre les murs
	tranchant: boolean, -- coupe les membres et fait saigner
	deuxMains: boolean,
	cachee: boolean?, -- réservée à un grimoire
	gestes: { string },
	pieces: { { taille: Vector3, place: Vector3, couleur: Color3, matiere: Enum.Material } },
}

local V, C, M = Vector3.new, Color3.fromRGB, Enum.Material
local BOIS, ACIER, SOMBRE = C(140, 98, 62), C(205, 210, 220), C(48, 44, 50)

local function p(tx: number, ty: number, tz: number, x: number, y: number, z: number, couleur: Color3, matiere: Enum.Material): any
	return { taille = V(tx, ty, tz), place = V(x, y, z), couleur = couleur, matiere = matiere }
end

local POINGS = { "coup1", "coup2", "coup3", "coup4" }
local LAME = { "tranche1", "tranche2", "tranche1", "abat" }
local LOURD = { "tranche1", "tranche2", "abat", "abat" }
local PIQUE = { "estoc", "tranche2", "estoc", "estoc" }

local liste: { [string]: Arme } = {
	mains = {
		nom = "Mains nues", description = "Rapide, et toujours sur toi.", prix = 0,
		degats = { 5.6, 5.6, 5.6, 10 }, delai = 0.36, delaiFin = 1, portee = 8.5, ouverture = 0.4, etourdit = 0.5, repousse = 58, casse = 1,
		tranchant = false, deuxMains = false, gestes = POINGS, pieces = {},
	},
	pelle = {
		nom = "Pelle", description = "Sonne bien. Au sens propre.", prix = 0,
		degats = { 6.5, 6.5, 6.5, 12 }, delai = 0.48, delaiFin = 1.05, portee = 10.5, ouverture = 0.3, etourdit = 0.65, repousse = 62, casse = 1.3,
		tranchant = false, deuxMains = true, gestes = LOURD,
		pieces = { p(0.22, 0.22, 4.4, 0, 0, -1.2, BOIS, M.Wood), p(0.9, 0.22, 0.22, 0, 0, 1.1, BOIS, M.Wood), p(1.3, 0.14, 1.7, 0, 0, -4.1, C(120, 126, 134), M.Metal), p(0.8, 0.14, 0.4, 0, 0, -5.1, C(120, 126, 134), M.Metal) },
	},
	batte = {
		nom = "Batte", description = "Envoie les gens loin, très loin.", prix = 0,
		degats = { 7, 7, 7, 13 }, delai = 0.42, delaiFin = 1, portee = 9.5, ouverture = 0.3, etourdit = 0.55, repousse = 85, casse = 1.1,
		tranchant = false, deuxMains = false, gestes = LAME,
		pieces = { p(0.24, 0.24, 1.4, 0, 0, 0, SOMBRE, M.Fabric), p(0.32, 0.32, 1, 0, 0, -1.2, C(206, 160, 104), M.Wood), p(0.46, 0.46, 2, 0, 0, -2.7, C(206, 160, 104), M.Wood) },
	},
	poele = {
		nom = "Poêle", description = "Petite, lourde, étourdissante.", prix = 80,
		degats = { 6.6, 6.6, 6.6, 11 }, delai = 0.42, delaiFin = 1, portee = 8.5, ouverture = 0.35, etourdit = 0.8, repousse = 50, casse = 1,
		tranchant = false, deuxMains = false, gestes = LAME,
		pieces = { p(0.24, 0.2, 1.8, 0, 0, -0.4, SOMBRE, M.Metal), p(1.7, 0.18, 1.7, 0, 0, -2.1, C(36, 36, 42), M.Metal), p(1.2, 0.24, 2, 0, 0.02, -2.1, C(36, 36, 42), M.Metal) },
	},
	couteaux = {
		nom = "Couteau", description = "Peu de portée, mais il ne s'arrête jamais.", prix = 120,
		degats = { 4.8, 4.8, 4.8, 8 }, delai = 0.24, delaiFin = 0.7, portee = 7.5, ouverture = 0.45, etourdit = 0.32, repousse = 25, casse = 0.7,
		tranchant = true, deuxMains = false, gestes = { "estoc", "coup2", "tranche1", "estoc" },
		pieces = { p(0.24, 0.3, 0.9, 0, 0, 0, SOMBRE, M.Wood), p(0.1, 0.36, 1.5, 0, 0, -1.2, ACIER, M.Metal), p(0.1, 0.2, 0.3, 0, 0.06, -2.05, ACIER, M.Metal) },
	},
	piedbiche = {
		nom = "Pied-de-biche", description = "Ouvre les portes, et les murs.", prix = 160,
		degats = { 6.4, 6.4, 6.4, 12 }, delai = 0.41, delaiFin = 1, portee = 9, ouverture = 0.35, etourdit = 0.55, repousse = 55, casse = 1.7,
		tranchant = false, deuxMains = false, gestes = LAME,
		pieces = { p(0.24, 0.24, 3.8, 0, 0, -1.2, C(176, 40, 36), M.Metal), p(0.24, 0.7, 0.24, 0, -0.3, -3.1, C(176, 40, 36), M.Metal), p(0.3, 0.2, 0.7, 0, -0.65, -2.8, C(60, 60, 66), M.Metal) },
	},
	machette = {
		nom = "Machette", description = "Simple et vive. Fait saigner.", prix = 220,
		degats = { 5.5, 5.5, 5.5, 10 }, delai = 0.35, delaiFin = 0.95, portee = 9, ouverture = 0.35, etourdit = 0.45, repousse = 40, casse = 0.9,
		tranchant = true, deuxMains = false, gestes = LAME,
		pieces = { p(0.26, 0.3, 1, 0, 0, 0, SOMBRE, M.Wood), p(0.1, 0.5, 2.6, 0, -0.05, -1.8, ACIER, M.Metal), p(0.1, 0.34, 0.4, 0, 0.03, -3.3, ACIER, M.Metal) },
	},
	lance = {
		nom = "Lance", description = "Touche avant que l'autre arrive.", prix = 300,
		degats = { 6.8, 6.8, 6.8, 12 }, delai = 0.46, delaiFin = 1.05, portee = 13.5, ouverture = 0.8, etourdit = 0.5, repousse = 48, casse = 0.9,
		tranchant = true, deuxMains = true, gestes = PIQUE,
		pieces = { p(0.2, 0.2, 7, 0, 0, -1.4, BOIS, M.Wood), p(0.12, 0.5, 1.1, 0, 0, -5.4, ACIER, M.Metal), p(0.1, 0.22, 0.5, 0, 0, -6.2, ACIER, M.Metal), p(0.34, 0.34, 0.3, 0, 0, -4.8, C(180, 40, 40), M.Fabric) },
	},
	katana = {
		nom = "Katana", description = "Équilibré, tranchant, sans pitié.", prix = 400,
		degats = { 5.4, 5.4, 5.4, 10 }, delai = 0.36, delaiFin = 1, portee = 10, ouverture = 0.3, etourdit = 0.5, repousse = 45, casse = 0.9,
		tranchant = true, deuxMains = false, gestes = LAME,
		pieces = { p(0.28, 0.32, 1.3, 0, 0, 0.1, C(40, 34, 60), M.Fabric), p(0.7, 0.7, 0.12, 0, 0, -0.6, C(196, 160, 72), M.Metal), p(0.1, 0.34, 4.2, 0, 0, -2.7, ACIER, M.Metal), p(0.05, 0.08, 4.2, 0, -0.19, -2.7, C(255, 255, 255), M.Metal) },
	},
	hache = {
		nom = "Hache", description = "Lente. Un membre y passe vite.", prix = 480,
		degats = { 8, 8, 8, 15 }, delai = 0.56, delaiFin = 1.1, portee = 9.5, ouverture = 0.35, etourdit = 0.6, repousse = 55, casse = 1.4,
		tranchant = true, deuxMains = false, gestes = LOURD,
		pieces = { p(0.26, 0.3, 3.8, 0, 0, -1.1, BOIS, M.Wood), p(0.2, 1.4, 0.8, 0, -0.6, -2.7, C(150, 154, 162), M.Metal), p(0.08, 0.3, 1.2, 0, -1.4, -2.7, ACIER, M.Metal), p(0.34, 0.5, 0.6, 0, 0.3, -2.7, C(150, 40, 36), M.Metal) },
	},
	faux = {
		nom = "Faux", description = "Fauche tout ce qui est devant.", prix = 600,
		degats = { 6.6, 6.6, 6.6, 12 }, delai = 0.56, delaiFin = 1.1, portee = 12, ouverture = -0.1, etourdit = 0.55, repousse = 40, casse = 1,
		tranchant = true, deuxMains = true, gestes = { "tranche1", "tranche2", "tranche1", "tranche2" },
		pieces = { p(0.24, 0.24, 6.4, 0, 0, -1.4, BOIS, M.Wood), p(0.12, 1.4, 0.6, 0, -0.7, -4.5, ACIER, M.Metal), p(0.12, 1.5, 0.45, 0, -1.9, -4.2, ACIER, M.Metal), p(0.12, 0.9, 0.3, 0, -2.9, -3.8, ACIER, M.Metal) },
	},
	masse = {
		nom = "Masse", description = "Faite pour les murs. Marche aussi sur les gens.", prix = 700,
		degats = { 11, 11, 11, 19 }, delai = 0.76, delaiFin = 1.25, portee = 10.5, ouverture = 0.35, etourdit = 0.7, repousse = 80, casse = 2.2,
		tranchant = false, deuxMains = true, gestes = { "tranche1", "tranche2", "abat", "abat" },
		pieces = { p(0.26, 0.26, 4.8, 0, 0, -1.4, BOIS, M.Wood), p(1, 1.8, 1, 0, 0, -3.9, C(104, 108, 118), M.Metal), p(1.1, 0.2, 1.1, 0, 0.8, -3.9, C(230, 180, 40), M.Metal) },
	},
	espadon = {
		nom = "Espadon", description = "L'épée du grimoire.", prix = 0, cachee = true,
		degats = { 7.4, 7.4, 7.4, 13 }, delai = 0.52, delaiFin = 1.05, portee = 11, ouverture = 0.25, etourdit = 0.55, repousse = 62, casse = 1.4,
		tranchant = true, deuxMains = false, gestes = LOURD,
		pieces = { p(0.3, 0.3, 1.5, 0, 0, 0.2, SOMBRE, M.Fabric), p(0.5, 1.9, 0.24, 0, 0, -0.6, C(120, 30, 40), M.Metal), p(0.3, 1.3, 5.6, 0, 0, -3.5, C(24, 16, 22), M.Metal), p(0.1, 0.12, 5.6, 0, -0.68, -3.5, C(220, 40, 60), M.Neon) },
	},
}

return {
	liste = liste,
	ordre = { "mains", "pelle", "batte", "poele", "couteaux", "piedbiche", "machette", "lance", "katana", "hache", "faux", "masse" },
}
