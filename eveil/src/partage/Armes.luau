--!strict
-- Armes de corps à corps : aucune magie, juste du bois et de l'acier.
-- Leur dessin est dans Modeles.luau, sous le même identifiant.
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
	garde: string, -- posture de repos, voir Poses.luau
	gestes: { string },
	base: number, -- début et bout de la lame, pour la traînée
	bout: number,
	prise2: number?, -- où la seconde main tient l'arme
	-- Calculés plus bas
	pieces: any?,
	impact: number?, -- secondes entre l'appui et le choc
}

local Modeles = require(script.Parent:WaitForChild("Modeles")) :: any

local POINGS = { "coup1", "coup2", "coup3", "coup4" }
local LAME = { "tranche1", "tranche2", "tournoie", "abat" }
local LOURD = { "lourd1", "lourd2", "lourd1", "ecrase" }
local PIQUE = { "pique", "lourd2", "pique", "pique2" }

local liste: { [string]: Arme } = {
	mains = {
		nom = "Mains nues", description = "Rapide, et toujours sur toi.", prix = 0,
		degats = { 5.6, 5.6, 5.6, 10 }, delai = 0.36, delaiFin = 1, portee = 8.5, ouverture = 0.4, etourdit = 0.5, repousse = 58, casse = 1,
		tranchant = false, deuxMains = false, gestes = POINGS,
		garde = "poings", base = 0, bout = 0,
	},
	pelle = {
		nom = "Pelle", description = "Sonne bien. Au sens propre.", prix = 0,
		degats = { 6.5, 6.5, 6.5, 12 }, delai = 0.48, delaiFin = 1.05, portee = 10.5, ouverture = 0.3, etourdit = 0.65, repousse = 62, casse = 1.3,
		tranchant = false, deuxMains = true, gestes = LOURD,
		garde = "deux", base = -3, bout = -5.4, prise2 = -1.7,
	},
	batte = {
		nom = "Batte", description = "Envoie les gens loin, très loin.", prix = 0,
		degats = { 7, 7, 7, 13 }, delai = 0.42, delaiFin = 1, portee = 9.5, ouverture = 0.3, etourdit = 0.55, repousse = 85, casse = 1.1,
		tranchant = false, deuxMains = false, gestes = LAME,
		garde = "deux", base = -1.5, bout = -4.3, prise2 = 0.6,
	},
	poele = {
		nom = "Poêle", description = "Petite, lourde, étourdissante.", prix = 80,
		degats = { 6.6, 6.6, 6.6, 11 }, delai = 0.42, delaiFin = 1, portee = 8.5, ouverture = 0.35, etourdit = 0.8, repousse = 50, casse = 1,
		tranchant = false, deuxMains = false, gestes = LAME,
		garde = "une", base = -1.2, bout = -2.9,
	},
	couteaux = {
		nom = "Couteau", description = "Peu de portée, mais il ne s'arrête jamais.", prix = 120,
		degats = { 5.4, 5.4, 5.4, 9 }, delai = 0.24, delaiFin = 0.7, portee = 7.5, ouverture = 0.45, etourdit = 0.32, repousse = 25, casse = 0.7,
		tranchant = true, deuxMains = false, gestes = { "estoc", "tranche2", "tranche1", "estoc" },
		garde = "courte", base = -0.5, bout = -2.2,
	},
	piedbiche = {
		nom = "Pied-de-biche", description = "Ouvre les portes, et les murs.", prix = 160,
		degats = { 6.4, 6.4, 6.4, 12 }, delai = 0.41, delaiFin = 1, portee = 9, ouverture = 0.35, etourdit = 0.55, repousse = 55, casse = 1.7,
		tranchant = false, deuxMains = false, gestes = LAME,
		garde = "une", base = -1.5, bout = -3.4,
	},
	machette = {
		nom = "Machette", description = "Simple et vive. Fait saigner.", prix = 220,
		degats = { 5.5, 5.5, 5.5, 10 }, delai = 0.35, delaiFin = 0.95, portee = 9, ouverture = 0.35, etourdit = 0.45, repousse = 40, casse = 0.9,
		tranchant = true, deuxMains = false, gestes = LAME,
		garde = "une", base = -0.6, bout = -3.4,
	},
	lance = {
		nom = "Lance", description = "Touche avant que l'autre arrive.", prix = 300,
		degats = { 6.8, 6.8, 6.8, 12 }, delai = 0.46, delaiFin = 1.05, portee = 13.5, ouverture = 0.8, etourdit = 0.5, repousse = 48, casse = 0.9,
		tranchant = true, deuxMains = true, gestes = PIQUE,
		garde = "lance", base = -4.9, bout = -6.9, prise2 = -1.6,
	},
	katana = {
		nom = "Katana", description = "Équilibré, tranchant, sans pitié.", prix = 400,
		degats = { 5.4, 5.4, 5.4, 10 }, delai = 0.36, delaiFin = 1, portee = 10, ouverture = 0.3, etourdit = 0.5, repousse = 45, casse = 0.9,
		tranchant = true, deuxMains = false, gestes = LAME,
		garde = "une", base = -1, bout = -5, prise2 = 0.65,
	},
	hache = {
		nom = "Hache", description = "Lente. Un membre y passe vite.", prix = 480,
		degats = { 8, 8, 8, 15 }, delai = 0.56, delaiFin = 1.1, portee = 9.5, ouverture = 0.35, etourdit = 0.6, repousse = 55, casse = 1.4,
		tranchant = true, deuxMains = false, gestes = LOURD,
		garde = "une", base = -2.2, bout = -3.6,
	},
	faux = {
		nom = "Faux", description = "Fauche tout ce qui est devant.", prix = 600,
		degats = { 6.6, 6.6, 6.6, 12 }, delai = 0.56, delaiFin = 1.1, portee = 12, ouverture = -0.1, etourdit = 0.55, repousse = 40, casse = 1,
		tranchant = true, deuxMains = true, gestes = { "lourd1", "lourd2", "lourd1", "fauche" },
		garde = "deux", base = -3.4, bout = -5, prise2 = -1.6,
	},
	masse = {
		nom = "Masse", description = "Faite pour les murs. Marche aussi sur les gens.", prix = 700,
		degats = { 11, 11, 11, 19 }, delai = 0.76, delaiFin = 1.25, portee = 10.5, ouverture = 0.35, etourdit = 0.7, repousse = 80, casse = 2.2,
		tranchant = false, deuxMains = true, gestes = { "lourd1", "lourd2", "ecrase", "ecrase" },
		garde = "deux", base = -2.6, bout = -4.2, prise2 = -1.3,
	},
	espadon = {
		nom = "Espadon", description = "L'épée du grimoire.", prix = 0, cachee = true,
		degats = { 7.4, 7.4, 7.4, 13 }, delai = 0.52, delaiFin = 1.05, portee = 11, ouverture = 0.25, etourdit = 0.55, repousse = 62, casse = 1.4,
		tranchant = true, deuxMains = false, gestes = LOURD,
		garde = "deux", base = -1.2, bout = -6.7, prise2 = 0.8,
	},
}

for id, arme in liste do
	arme.pieces = Modeles[id]()
	arme.impact = math.min(arme.delai * 0.3, 0.2)
end

return {
	liste = liste,
	ordre = { "mains", "pelle", "batte", "poele", "couteaux", "piedbiche", "machette", "lance", "katana", "hache", "faux", "masse" },
}
