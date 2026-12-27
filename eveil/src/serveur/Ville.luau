--!strict
-- La ville destructible. Chaque dossier de Carte/Ville est un groupe (immeuble, voiture, arbre...)
-- fait de blocs droits. Une explosion découpe les grands blocs et retire les morceaux touchés ;
-- ce qui n'est plus soutenu s'effondre ; le groupe se reconstruit plus tard.
-- Les débris qui volent sont créés par chaque client : le serveur n'envoie que leur liste.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Reglages = require(ReplicatedStorage:WaitForChild("Partage"):WaitForChild("Reglages")) :: any
local Combat = require(script.Parent:WaitForChild("Combat")) :: any

type Piece = {
	part: BasePart,
	min: Vector3,
	max: Vector3,
	groupe: any,
	voisins: { [any]: boolean },
	cases: { number },
	etage: number, -- 0 si la pièce ne porte rien
	volume: number,
}
type Groupe = {
	genre: string,
	dossier: Instance,
	gabarit: { BasePart }, -- copies intactes, pour reconstruire
	pieces: { [Piece]: boolean },
	cases: { [number]: { [Piece]: boolean } },
	min: Vector3,
	max: Vector3,
	hauteur: number,
	initial: { [number]: number },
	porte: { [number]: number },
	volume: number,
	volumeInitial: number,
	abime: number?, -- moment du dernier dégât
}

local dossierVille = workspace:WaitForChild("Carte"):WaitForChild("Ville")
local parPart: { [BasePart]: Piece } = {}
local groupes: { Groupe } = {}
local NON_PORTEURS = { Dalle = true, Vitre = true, Marche = true, Machine = true, Enseigne = true, Auvent = true }
local CASE = 8

local filtre = OverlapParams.new()
filtre.FilterType = Enum.RaycastFilterType.Include
filtre.FilterDescendantsInstances = { dossierVille }

local Ville = {}
Ville.groupes = groupes
Ville.total = 0

local function volumeDe(a: Vector3, b: Vector3): number
	local t = b - a
	return t.X * t.Y * t.Z
end

local function enregistrer(part: BasePart, g: Groupe): Piece
	local demi = part.Size / 2
	local a, b = part.Position - demi, part.Position + demi
	local p: Piece = {
		part = part, min = a, max = b, groupe = g, voisins = {}, cases = {},
		etage = 0, volume = volumeDe(a, b),
	}
	if g.genre == "batiment" and not NON_PORTEURS[part.Name] then
		p.etage = math.floor((part.Position.Y - g.min.Y) / g.hauteur) + 1
		g.porte[p.etage] = (g.porte[p.etage] or 0) + p.volume
	end
	-- Voisins : tout bloc du même groupe qui touche celui-ci, trouvé par cases de 8 studs.
	local M = 0.1
	for x = math.floor((a.X - M) / CASE), math.floor((b.X + M) / CASE) do
		for y = math.floor((a.Y - M) / CASE), math.floor((b.Y + M) / CASE) do
			for z = math.floor((a.Z - M) / CASE), math.floor((b.Z + M) / CASE) do
				local cle = (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512)
				local contenu = g.cases[cle]
				if not contenu then
					contenu = {}
					g.cases[cle] = contenu
				end
				for autre in contenu do
					if a.X - M < autre.max.X and b.X + M > autre.min.X
						and a.Y - M < autre.max.Y and b.Y + M > autre.min.Y
						and a.Z - M < autre.max.Z and b.Z + M > autre.min.Z then
						p.voisins[autre] = true
						autre.voisins[p] = true
					end
				end
				contenu[p] = true
				table.insert(p.cases, cle)
			end
		end
	end
	g.pieces[p] = true
	g.volume += p.volume
	parPart[part] = p
	Ville.total += 1
	return p
end

local function retirer(p: Piece)
	local g = p.groupe
	g.pieces[p] = nil
	g.volume -= p.volume
	if p.etage > 0 then
		g.porte[p.etage] -= p.volume
	end
	for autre in p.voisins do
		autre.voisins[p] = nil
	end
	for _, cle in p.cases do
		g.cases[cle][p] = nil
	end
	parPart[p.part] = nil
	Ville.total -= 1
	p.part:Destroy()
end

-- Débris ----------------------------------------------------------------------------

type Debris = { positions: { Vector3 }, tailles: { Vector3 }, couleurs: { Color3 }, verre: { boolean } }
local function nouveauxDebris(): Debris
	return { positions = {}, tailles = {}, couleurs = {}, verre = {} }
end
local function noterDebris(d: Debris, position: Vector3, taille: Vector3, part: BasePart)
	table.insert(d.positions, position)
	table.insert(d.tailles, taille)
	table.insert(d.couleurs, part.Color)
	table.insert(d.verre, part.Material == Enum.Material.Glass)
end
-- Au plus `limite` morceaux, pris régulièrement dans la liste.
local function envoyer(d: Debris, centre: Vector3, force: number, limite: number)
	local n = #d.positions
	if n == 0 then
		return
	end
	local court = d
	if n > limite then
		court = nouveauxDebris()
		for i = 1, limite do
			local k = math.floor((i - 1) * n / limite) + 1
			court.positions[i], court.tailles[i] = d.positions[k], d.tailles[k]
			court.couleurs[i], court.verre[i] = d.couleurs[k], d.verre[k]
		end
	end
	Combat.effet("debris", centre, force, court.positions, court.tailles, court.couleurs, court.verre)
end

-- Découpe -------------------------------------------------------------------------------

local AXES = { Vector3.new(1, 0, 0), Vector3.new(0, 1, 0), Vector3.new(0, 0, 1) }

-- Coupe un grand bloc en cellules d'environ 4 studs, retire celles que la sphère touche
-- et regroupe les autres en rectangles, pour ne pas multiplier les blocs.
local function decouper(p: Piece, centre: Vector3, rayon: number, debris: Debris): boolean
	local taille = p.max - p.min
	local dims = { taille.X, taille.Y, taille.Z }
	local ordre = { 1, 2, 3 }
	table.sort(ordre, function(i, j)
		if dims[i] == dims[j] then
			return i < j
		end
		return dims[i] > dims[j]
	end)
	local nombre, pas, axe = {}, {}, {}
	for k = 1, 3 do
		local d = dims[ordre[k]]
		nombre[k] = if d > 6 then math.ceil(d / 4) else 1
		pas[k] = d / nombre[k]
		axe[k] = AXES[ordre[k]]
	end
	local cellule = axe[1] * pas[1] + axe[2] * pas[2] + axe[3] * pas[3]
	local origine = p.min + cellule / 2
	local gardes: { { number } } = {} -- a0, a1, b0, b1, c
	local touche = false

	for c = 0, nombre[3] - 1 do
		local ouverts: { [number]: { number } } = {}
		for b = 0, nombre[2] - 1 do
			local suivants: { [number]: { number } } = {}
			local debut: number? = nil
			for a = 0, nombre[1] do
				local garde = false
				if a < nombre[1] then
					local milieu = origine + axe[1] * (a * pas[1]) + axe[2] * (b * pas[2]) + axe[3] * (c * pas[3])
					garde = (milieu - centre).Magnitude > rayon
					if not garde then
						touche = true
						noterDebris(debris, milieu, cellule, p.part)
					end
				end
				if garde and not debut then
					debut = a
				elseif not garde and debut then
					local cle = debut * 1000 + a
					local r = ouverts[cle]
					if r then
						r[4] = b
					else
						r = { debut, a - 1, b, b, c }
						table.insert(gardes, r)
					end
					suivants[cle] = r
					debut = nil
				end
			end
			ouverts = suivants
		end
	end
	if not touche then
		return false
	end

	local g = p.groupe
	for _, r in gardes do
		local a = p.min + axe[1] * (r[1] * pas[1]) + axe[2] * (r[3] * pas[2]) + axe[3] * (r[5] * pas[3])
		local b = p.min + axe[1] * ((r[2] + 1) * pas[1]) + axe[2] * ((r[4] + 1) * pas[2]) + axe[3] * ((r[5] + 1) * pas[3])
		local morceau = p.part:Clone()
		morceau.Size = b - a
		morceau.CFrame = CFrame.new((a + b) / 2)
		morceau.Parent = g.dossier
		enregistrer(morceau, g)
	end
	retirer(p)
	return true
end

-- Effondrement -----------------------------------------------------------------------------

local function effondrer(g: Groupe, chute: { Piece }, auteur: any)
	if #chute == 0 then
		return
	end
	local a: Vector3, b: Vector3 = Vector3.one * 1e6, Vector3.one * -1e6
	local debris = nouveauxDebris()
	for _, p in chute do
		a, b = a:Min(p.min), b:Max(p.max) :: Vector3
		noterDebris(debris, (p.min + p.max) / 2, p.max - p.min, p.part)
	end
	for _, p in chute do
		retirer(p)
	end
	local milieu = (a + b) / 2
	envoyer(debris, milieu, 0, 90)
	if #chute < 12 or g.genre ~= "batiment" then
		return
	end
	Combat.effet("effondrement", a, b, g.min.Y)
	-- Ceux qui sont dessous ou dedans prennent les gravats.
	if auteur then
		for _, c in Combat.copie() do
			local p = c.racine.Position
			if p.X > a.X - 3 and p.X < b.X + 3 and p.Z > a.Z - 3 and p.Z < b.Z + 3 and p.Y < b.Y + 4 then
				Combat.blesser(auteur, c, { degats = Reglages.degatsEffondrement, etourdit = 0.6, fort = true })
			end
		end
	end
end

local function verifierSoutien(g: Groupe, auteur: any)
	local chute: { Piece } = {}
	-- Un étage qui a perdu trop de murs ne porte plus ce qu'il y a au-dessus.
	if g.genre == "batiment" then
		local etage = 1
		while g.initial[etage] do
			if g.porte[etage] < g.initial[etage] * Reglages.soutienMin then
				local seuil = g.min.Y + etage * g.hauteur - 1.2
				for p in g.pieces do
					if p.min.Y >= seuil then
						table.insert(chute, p)
					end
				end
				break
			end
			etage += 1
		end
		effondrer(g, chute, auteur)
	end
	-- Tout doit rester relié au sol, de bloc en bloc.
	local tenus: { [Piece]: boolean } = {}
	local pile: { Piece } = {}
	for p in g.pieces do
		if p.min.Y <= g.min.Y + 0.3 then
			tenus[p] = true
			table.insert(pile, p)
		end
	end
	while #pile > 0 do
		local p = table.remove(pile) :: Piece
		for autre in p.voisins do
			if not tenus[autre] then
				tenus[autre] = true
				table.insert(pile, autre)
			end
		end
	end
	chute = {}
	for p in g.pieces do
		if not tenus[p] then
			table.insert(chute, p)
		end
	end
	effondrer(g, chute, auteur)
end

local function exploserVoiture(g: Groupe, auteur: any)
	local centre = (g.min + g.max) / 2
	local restes: { Piece } = {}
	for p in g.pieces do
		table.insert(restes, p)
	end
	effondrer(g, restes, nil)
	Combat.effet("explosionVoiture", centre)
	task.delay(0.12, function()
		Ville.exploser(centre, 8, auteur)
		if auteur then
			for _, c in Combat.dansRayon(centre, 11, 10, auteur) do
				local ecart = (c.racine.Position - centre) * Vector3.new(1, 0, 1)
				local dir = if ecart.Magnitude > 0.1 then ecart.Unit else Vector3.xAxis
				Combat.blesser(auteur, c, { degats = Reglages.degatsVoiture, etourdit = 0.4, pousse = dir * 40 + Vector3.new(0, 30, 0), brule = 1 })
			end
		end
	end)
end

-- Casse tout dans une sphère. Renvoie le nombre de morceaux arrachés.
function Ville.exploser(centre: Vector3, rayon: number, auteur: any?): number
	local debris = nouveauxDebris()
	local touches: { [Groupe]: boolean } = {}
	for _, part in workspace:GetPartBoundsInRadius(centre, rayon, filtre) do
		local p = parPart[part]
		if p then
			local g = p.groupe
			local taille = p.max - p.min
			local grand = math.max(taille.X, taille.Y, taille.Z) > 6
			if grand and Ville.total < Reglages.blocsMax then
				if decouper(p, centre, rayon, debris) then
					touches[g] = true
				end
			elseif ((p.min + p.max) / 2 - centre).Magnitude <= rayon + 0.5 then
				noterDebris(debris, (p.min + p.max) / 2, taille, p.part)
				retirer(p)
				touches[g] = true
			end
		end
	end
	envoyer(debris, centre, rayon, 45)
	for g in touches do
		g.abime = os.clock()
		if g.genre == "voiture" and g.volume > 0 and g.volume < g.volumeInitial * 0.8 then
			exploserVoiture(g, auteur)
		elseif g.genre ~= "sol" then
			verifierSoutien(g, auteur)
		end
	end
	return #debris.positions
end

-- Reconstruction ------------------------------------------------------------------------------

local function occupe(g: Groupe): boolean
	for _, c in Combat.copie() do
		local p = c.racine.Position
		if p.X > g.min.X - 3 and p.X < g.max.X + 3 and p.Z > g.min.Z - 3 and p.Z < g.max.Z + 3
			and p.Y > g.min.Y - 3 and p.Y < g.max.Y + 6 then
			return true
		end
	end
	return false
end

local function poserGabarit(g: Groupe)
	for _, modele in g.gabarit do
		local part = modele:Clone()
		part.Parent = g.dossier
		enregistrer(part, g)
	end
end

function Ville.reconstruire(g: Groupe)
	local restes: { Piece } = {}
	for p in g.pieces do
		table.insert(restes, p)
	end
	for _, p in restes do
		retirer(p)
	end
	g.cases, g.porte, g.volume, g.abime = {}, {}, 0, nil
	poserGabarit(g)
	Combat.effet("reconstruit", g.min, g.max)
end

-- À appeler régulièrement : reconstruit au plus un groupe à la fois.
function Ville.entretenir()
	local t = os.clock()
	for _, g in groupes do
		if g.abime and t - (g.abime :: number) > Reglages.delaiReconstruction and not occupe(g) then
			Ville.reconstruire(g)
			return
		end
	end
end

for _, dossier in dossierVille:GetChildren() do
	local a: Vector3, b: Vector3 = Vector3.one * 1e6, Vector3.one * -1e6
	local parts: { BasePart } = {}
	for _, part in dossier:GetChildren() do
		if part:IsA("BasePart") then
			a, b = a:Min(part.Position - part.Size / 2), b:Max(part.Position + part.Size / 2) :: Vector3
			table.insert(parts, part)
		end
	end
	local g: Groupe = {
		genre = (dossier:GetAttribute("Genre") :: any) or "decor", dossier = dossier, gabarit = {}, pieces = {}, cases = {},
		min = a, max = b, hauteur = (dossier:GetAttribute("HauteurEtage") :: any) or 12,
		initial = {}, porte = {}, volume = 0, volumeInitial = 0, abime = nil,
	}
	for _, part in parts do
		table.insert(g.gabarit, part:Clone())
		enregistrer(part, g)
	end
	g.initial = table.clone(g.porte)
	g.volumeInitial = g.volume
	table.insert(groupes, g)
end

return Ville
