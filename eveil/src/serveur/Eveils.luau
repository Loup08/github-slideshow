--!strict
-- Les modes d'éveil : une transformation propre à certains grimoires.
-- On peut l'appeler quand on est blessé ; elle change l'allure, la force et plusieurs techniques.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Pouvoirs = require(Partage:WaitForChild("Pouvoirs")) :: any
local Reglages = require(Partage:WaitForChild("Reglages")) :: any
local Combat = require(script.Parent:WaitForChild("Combat")) :: any
local Blessures = require(script.Parent:WaitForChild("Blessures")) :: any

local M = Enum.Material
local Eveils = {}

-- Parures ------------------------------------------------------------------------------

type Pose = (sur: string, taille: Vector3, place: CFrame, couleur: Color3, matiere: Enum.Material, transparence: number?) -> ()

local function deg(x: number, y: number, z: number): CFrame
	return CFrame.Angles(math.rad(x), math.rad(y), math.rad(z))
end

local function aile(pose: Pose, cote: number, couleur: Color3, bord: Color3)
	for i = 0, 4 do
		local plume = CFrame.new(cote * 0.4, 0.5, 0.6) * deg(0, cote * 25, cote * (-65 + i * 24)) * CFrame.new(cote * (2.6 - i * 0.18), 0, 0)
		pose("UpperTorso", Vector3.new(4.6 - i * 0.5, 0.75, 0.14), plume, couleur, M.SmoothPlastic)
	end
	pose("UpperTorso", Vector3.new(4.8, 0.2, 0.2), CFrame.new(cote * 0.4, 0.5, 0.6) * deg(0, cote * 25, cote * 40) * CFrame.new(cote * 2.6, 0, 0), bord, M.Neon)
end

local function cornes(pose: Pose, couleur: Color3)
	for cote = -1, 1, 2 do
		pose("Head", Vector3.new(0.28, 0.9, 0.28), CFrame.new(cote * 0.45, 0.8, -0.1) * deg(0, 0, cote * -25), couleur, M.SmoothPlastic)
		pose("Head", Vector3.new(0.18, 0.7, 0.18), CFrame.new(cote * 0.58, 1.4, -0.1) * deg(0, 0, cote * 12), couleur, M.SmoothPlastic)
	end
end

local function meches(pose: Pose, couleur: Color3, matiere: Enum.Material)
	for i = 0, 6 do
		local tour = i * 51
		pose("Head", Vector3.new(0.4, 1.5, 0.4), CFrame.new(0, 0.5, 0.1) * deg(0, tour, 0) * deg(38, 0, 0) * CFrame.new(0, 0.75, 0), couleur, matiere)
	end
	pose("Head", Vector3.new(0.5, 1.7, 0.5), CFrame.new(0, 1.3, 0.1), couleur, matiere)
end

local PARURES: { [string]: (Pose, any) -> () } = {
	demon = function(pose, s)
		cornes(pose, s.sombre)
		aile(pose, 1, s.sombre, s.clair)
		pose("Head", Vector3.new(0.25, 0.7, 0.06), CFrame.new(0.3, 0, -0.62), s.clair, M.Neon)
	end,
	ailes = function(pose, s)
		aile(pose, 1, s.sombre, s.clair)
		aile(pose, -1, s.sombre, s.clair)
		pose("Head", Vector3.new(0.35, 0.35, 0.06), CFrame.new(0, 0.35, -0.62) * deg(0, 0, 45), s.sombre, M.SmoothPlastic)
	end,
	queues = function(pose, s)
		for i = -4, 4 do
			local base = CFrame.new(0, -0.3, 0.5) * deg(0, i * 17, 0)
			pose("LowerTorso", Vector3.new(0.5, 0.5, 2.6), base * deg(25, 0, 0) * CFrame.new(0, 0, 1.3), s.couleur, M.Neon, 0.35)
			pose("LowerTorso", Vector3.new(0.6, 0.6, 2), base * CFrame.new(0, 0, 2.4) * deg(55, 0, 0) * CFrame.new(0, 0.4, 1), s.couleur, M.Neon, 0.35)
		end
		for cote = -1, 1, 2 do
			pose("Head", Vector3.new(0.3, 0.9, 0.25), CFrame.new(cote * 0.45, 0.95, 0) * deg(0, 0, cote * -18), s.couleur, M.Neon, 0.35)
		end
	end,
	titan = function(pose, s)
		-- Cage thoracique et crâne d'un géant translucide.
		for i = 0, 3 do
			for cote = -1, 1, 2 do
				pose("UpperTorso", Vector3.new(0.5, 0.5, 5), CFrame.new(cote * 3, 2.6 - i * 1.5, 0), s.couleur, M.ForceField)
				pose("UpperTorso", Vector3.new(2.8, 0.5, 0.5), CFrame.new(cote * 1.7, 2.6 - i * 1.5, -2.5), s.couleur, M.ForceField)
			end
		end
		pose("UpperTorso", Vector3.new(0.7, 7, 0.7), CFrame.new(0, 1, 2.6), s.couleur, M.ForceField)
		pose("UpperTorso", Vector3.new(3, 3, 3), CFrame.new(0, 6, 0), s.couleur, M.ForceField)
		pose("UpperTorso", Vector3.new(0.6, 0.35, 0.1), CFrame.new(0.7, 6.2, -1.55), s.clair, M.Neon)
		pose("UpperTorso", Vector3.new(0.6, 0.35, 0.1), CFrame.new(-0.7, 6.2, -1.55), s.clair, M.Neon)
	end,
	nuage = function(pose, s)
		meches(pose, s.couleur, M.SmoothPlastic)
		for i = 0, 7 do -- écharpe de nuage derrière la tête
			local a = math.rad(-20 + i * 32)
			pose("UpperTorso", Vector3.new(1.1, 1.1, 1.1), CFrame.new(math.cos(a) * 2.2, 1.4 + math.sin(a) * 1.7, 0.9), s.couleur, M.SmoothPlastic, 0.15)
		end
	end,
	vapeur = function(pose, s)
		pose("Head", Vector3.new(1.3, 0.2, 1.3), CFrame.new(0, 0.35, 0), s.sombre, M.Fabric)
	end,
	masque = function(pose, s)
		pose("Head", Vector3.new(1.1, 1.2, 0.2), CFrame.new(0, 0, -0.62), Color3.fromRGB(240, 238, 230), M.SmoothPlastic)
		for i = -1, 1 do
			pose("Head", Vector3.new(0.1, 0.8, 0.06), CFrame.new(-0.3 + i * 0.13, 0.15, -0.74), Color3.fromRGB(170, 20, 30), M.SmoothPlastic)
		end
		for cote = -1, 1, 2 do
			pose("Head", Vector3.new(0.28, 0.14, 0.06), CFrame.new(cote * 0.26, 0.12, -0.75), Color3.fromRGB(255, 210, 60), M.Neon)
		end
		cornes(pose, s.sombre)
	end,
	quatrebras = function(pose, s)
		local peau = Color3.fromRGB(226, 176, 146)
		for cote = -1, 1, 2 do
			pose("UpperTorso", Vector3.new(0.75, 1.5, 0.75), CFrame.new(cote * 1.5, -0.3, 0.2) * deg(-20, 0, cote * 50), peau, M.SmoothPlastic)
			pose("UpperTorso", Vector3.new(0.65, 1.5, 0.65), CFrame.new(cote * 2.1, -0.3, -0.7) * deg(70, 0, cote * 15), peau, M.SmoothPlastic)
			pose("UpperTorso", Vector3.new(0.8, 0.14, 0.8), CFrame.new(cote * 1.7, -0.45, 0.1) * deg(-20, 0, cote * 50), s.sombre, M.SmoothPlastic)
			pose("Head", Vector3.new(0.3, 0.1, 0.06), CFrame.new(cote * 0.3, -0.15, -0.62), s.couleur, M.Neon)
		end
	end,
	meches = function(pose, s)
		meches(pose, s.couleur, M.Neon)
	end,
	soleil = function(pose, s)
		pose("Head", Vector3.new(0.5, 0.35, 0.06), CFrame.new(0.2, 0.4, -0.62) * deg(0, 0, 20), s.couleur, M.Neon)
		for i = 0, 11 do -- couronne de feu dans le dos
			pose("UpperTorso", Vector3.new(0.2, 0.9, 0.2), CFrame.new(0, 0.6, 0.9) * deg(0, 0, i * 30) * CFrame.new(0, 2.1, 0), s.couleur, M.Neon, 0.2)
		end
	end,
}

local function vetir(c: any, nom: string, style: any)
	local dossier = Instance.new("Folder")
	dossier.Name = "Parure"
	PARURES[nom](function(sur, taille, place, couleur, matiere, transparence)
		local support = (c.modele:FindFirstChild(sur) or c.modele:FindFirstChild(if sur == "Head" then "Head" else "Torso") or c.racine) :: BasePart
		local p = Instance.new("Part")
		p.Size = taille
		p.Color = couleur
		p.Material = matiere
		p.Transparency = transparence or 0
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.Massless = true
		p.CFrame = support.CFrame * place
		local soudure = Instance.new("WeldConstraint")
		soudure.Part0 = support
		soudure.Part1 = p
		soudure.Parent = p
		p.Parent = dossier
	end, style)
	dossier.Parent = c.modele
end

-- Déroulement ---------------------------------------------------------------------------

function Eveils.possible(c: any): boolean
	return Pouvoirs.liste[c.pouvoir].eveil ~= nil and not c.mode and os.clock() >= c.prochainMode
		and c.humanoide.Health <= Reglages.pv * Reglages.seuilEveil
end

function Eveils.lancer(c: any)
	local eveil = Pouvoirs.liste[c.pouvoir].eveil
	if not eveil or not c.vivant then
		return
	end
	if not Eveils.possible(c) then
		if not c.mode and os.clock() >= c.prochainMode then
			Combat.retour(c, "message", `L'éveil répond sous {math.floor(Reglages.seuilEveil * 100)} % de vie`)
		end
		return
	end
	local t = os.clock()
	c.mode = true
	Combat.concentrer(c, false)
	Combat.donnerEnergie(c, 50)
	c.prochainMode = t + eveil.duree + Reglages.rechargeEveil
	c.recharges = {}
	-- La transformation libère de tout, et rend le corps entier.
	c.etourdiJusqua = 0
	c.invincibleJusqua = math.max(c.invincibleJusqua, t + 0.9)
	c.occupeJusqua = t + 0.7
	c.figeJusqua = t + 0.7
	Combat.garder(c, false)
	Combat.finVoile(c)
	Blessures.toutSoigner(c)
	c.humanoide.Health = math.min(Reglages.pv, c.humanoide.Health + eveil.soin)
	Combat.eveiller(c, eveil.duree, eveil.bonus, eveil.allure)
	c.armure = eveil.armure or 1
	c.drain = eveil.drain or 0
	local id = eveil.style or c.pouvoir
	vetir(c, eveil.parure, Pouvoirs.style(id))
	c.modele:SetAttribute("Mode", true)
	Combat.effet("transformation", c.modele, id, eveil.nom, eveil.duree)
	Combat.retour(c, "recharge", 8, eveil.duree + Reglages.rechargeEveil)
	Combat.casser(c.racine.Position + Vector3.new(0, 1, 0), 8, c)
	for _, cible in Combat.dansRayon(c.racine.Position, 14, 10, c) do
		local ecart = (cible.racine.Position - c.racine.Position) * Vector3.new(1, 0, 1)
		local dir = if ecart.Magnitude > 0.1 then ecart.Unit else c.racine.CFrame.LookVector
		Combat.blesser(c, cible, { degats = 4, etourdit = 0.6, pousse = dir * 50 + Vector3.new(0, 20, 0) })
	end
end

return Eveils
