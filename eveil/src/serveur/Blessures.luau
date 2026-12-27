--!strict
-- Ce que les coups font au corps : membre amoché, membre arraché, hémorragie, pansement, repousse.
-- Mêmes règles que Niveau Zéro. Les malus eux-mêmes (vitesse, garde, sorts) sont dans Combat et Competences.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Reglages = require(ReplicatedStorage:WaitForChild("Partage"):WaitForChild("Reglages")) :: any
local Combat = require(script.Parent:WaitForChild("Combat")) :: any

local hasard = Random.new()
-- BD/BG bras droit/gauche, JD/JG jambe droite/gauche. Noms R15 puis R6 ; torse où poser le moignon.
local MEMBRES: { [string]: { pieces: { string }, place: Vector3 } } = {
	BD = { pieces = { "RightUpperArm", "RightLowerArm", "RightHand", "Right Arm" }, place = Vector3.new(1.05, 0.55, 0) },
	BG = { pieces = { "LeftUpperArm", "LeftLowerArm", "LeftHand", "Left Arm" }, place = Vector3.new(-1.05, 0.55, 0) },
	JD = { pieces = { "RightUpperLeg", "RightLowerLeg", "RightFoot", "Right Leg" }, place = Vector3.new(0.5, -1.1, 0) },
	JG = { pieces = { "LeftUpperLeg", "LeftLowerLeg", "LeftFoot", "Left Leg" }, place = Vector3.new(-0.5, -1.1, 0) },
}
local ORDRE = { "BD", "BG", "JD", "JG" }

local Blessures = {}

local function montrer(c: any, membre: string, visible: boolean)
	for _, nom in MEMBRES[membre].pieces do
		local part = c.modele:FindFirstChild(nom)
		if part and part:IsA("BasePart") then
			part.Transparency = if visible then 0 else 1
			for _, enfant in part:GetChildren() do
				if enfant:IsA("Decal") then
					enfant.Transparency = part.Transparency
				end
			end
		end
	end
	-- Accessoires portés sur ce membre, et vêtements 3D qui garderaient la manche.
	for _, accessoire in c.modele:GetChildren() do
		local poignee = if accessoire:IsA("Accessory") then accessoire:FindFirstChild("Handle") :: any else nil
		if poignee then
			local soudure = poignee:FindFirstChild("AccessoryWeld")
			local porteur = if soudure and soudure.Part1 then soudure.Part1.Name else ""
			if table.find(MEMBRES[membre].pieces, porteur) then
				poignee.Transparency = if visible then 0 else 1
			elseif poignee:FindFirstChildOfClass("WrapLayer") then
				poignee.Transparency = if next(c.perdus) == nil then 0 else 1
			end
		end
	end
	local nomMoignon = "Moignon" .. membre
	local ancien = c.modele:FindFirstChild(nomMoignon)
	if ancien then
		ancien:Destroy()
	end
	local torse = (c.modele:FindFirstChild("UpperTorso") or c.modele:FindFirstChild("Torso")) :: BasePart?
	if not visible and torse then
		local m = Instance.new("Part")
		m.Name = nomMoignon
		m.Shape = Enum.PartType.Ball
		m.Size = Vector3.one * 0.85
		m.Color = if Reglages.sang then Color3.fromRGB(140, 12, 20) else Color3.fromRGB(90, 90, 100)
		m.Material = Enum.Material.SmoothPlastic
		m.CanCollide = false
		m.CanQuery = false
		m.CanTouch = false
		m.Massless = true
		m.CFrame = torse.CFrame * CFrame.new(MEMBRES[membre].place)
		local soudure = Instance.new("WeldConstraint")
		soudure.Part0 = torse
		soudure.Part1 = m
		soudure.Parent = m
		m.Parent = c.modele
	end
end

-- Sans jambe, le corps descend : on rampe.
local function ajusterHauteur(c: any)
	c.hauteurHanche = c.hauteurHanche or c.humanoide.HipHeight
	local n = Combat.jambes(c)
	c.humanoide.HipHeight = c.hauteurHanche * (if n == 0 then 0.35 elseif n == 1 then 0.9 else 1)
end

function Blessures.saigner(c: any, force: number, auteur: any)
	c.saigne = math.min(c.saigne + force, Reglages.hemorragieMax)
	c.saigneAuteur = auteur or c.saigneAuteur
end

function Blessures.amocher(c: any, membre: string)
	c.abimes[membre] = true
	c.modele:SetAttribute("Abime_" .. membre, true)
end

function Blessures.arracher(c: any, membre: string, direction: Vector3, auteur: any)
	if c.perdus[membre] then
		return
	end
	c.perdus[membre] = true
	c.abimes[membre] = nil
	c.quandMembre = os.clock()
	c.repousse = 0
	c.modele:SetAttribute("Abime_" .. membre, nil)
	c.modele:SetAttribute("Perdu_" .. membre, true)
	-- L'effet part avant de cacher le membre : chaque client en copie l'apparence.
	Combat.effet("membre", c.modele, membre, direction)
	montrer(c, membre, false)
	ajusterHauteur(c)
	if membre == "BD" or membre == "BG" then
		Combat.garder(c, false)
		Combat.armer(c)
	end
	Blessures.saigner(c, Reglages.hemorragieMembre, auteur)
end

function Blessures.repousser(c: any, membre: string)
	if c.perdus[membre] then
		c.perdus[membre] = nil
		c.modele:SetAttribute("Perdu_" .. membre, nil)
		montrer(c, membre, true)
		ajusterHauteur(c)
		Combat.armer(c)
		Combat.effet("repousse", c.modele, membre)
	end
	c.abimes[membre] = nil
	c.usure[membre] = nil
	c.modele:SetAttribute("Abime_" .. membre, nil)
end

-- Un seul membre : les bras d'abord. Sans membre perdu, soigne les membres amochés.
function Blessures.soignerUn(c: any)
	for _, m in ORDRE do
		if c.perdus[m] then
			Blessures.repousser(c, m)
			c.saigne = 0
			return
		end
	end
	for _, m in ORDRE do
		Blessures.repousser(c, m)
	end
end

function Blessures.toutSoigner(c: any)
	for _, m in ORDRE do
		Blessures.repousser(c, m)
	end
	c.saigne = 0
end

-- Le membre touché : du côté d'où vient le coup, les bras un peu plus souvent que les jambes.
local function choisirMembre(c: any, auteur: any): string
	local ecart = auteur.racine.Position - c.racine.Position
	local cote = if ecart.Magnitude > 0.1 then ecart.Unit:Dot(c.racine.CFrame.RightVector) else 0
	local droite = hasard:NextNumber(-0.7, 0.7) < cote
	local bras = hasard:NextNumber() < 0.58
	return (if bras then "B" else "J") .. (if droite then "D" else "G")
end

-- Appelé par Combat à chaque coup qui porte, avant que les PV baissent.
function Blessures.entamer(auteur: any, c: any, coup: any, degats: number)
	if not Reglages.membres or coup.percute then
		return
	end
	local mortel = degats >= c.humanoide.Health
	local part = degats / Reglages.pv
	local ecart = c.racine.Position - auteur.racine.Position
	local direction = if coup.pousse then coup.pousse.Unit elseif ecart.Magnitude > 0.1 then ecart.Unit else Vector3.yAxis

	-- Une grosse entaille ouvre une hémorragie, même sans rien arracher.
	if coup.tranchant and degats >= 5 and hasard:NextNumber() < part * 2.5 then
		Blessures.saigner(c, 0.8 + part * 5, auteur)
	end

	local membre = choisirMembre(c, auteur)
	if c.perdus[membre] then
		return
	end
	local t = os.clock()
	c.usure[membre] = (c.usure[membre] or 0) + part
	local chance = part * Reglages.chanceMembre * (if c.abimes[membre] then 2 else 1) * (if coup.tranchant then 1.5 else 0.8)
	if mortel then
		chance = if coup.tranchant or degats >= 14 then 0.75 else 0.2
	elseif t - c.quandMembre < Reglages.delaiEntreMembres or Combat.mains(c) + Combat.jambes(c) <= 2 then
		return -- on garde toujours deux membres tant qu'on est debout
	end
	if hasard:NextNumber() < math.min(chance, 0.75) then
		Blessures.arracher(c, membre, direction, auteur)
	elseif not c.abimes[membre] and c.usure[membre] > 0.12 and hasard:NextNumber() < 0.5 then
		Blessures.amocher(c, membre)
	end
end

-- Pansement : deux secondes et demie presque à l'arrêt, interrompu par n'importe quel coup.
function Blessures.bander(c: any)
	local t = os.clock()
	if not Combat.peutAgir(c) or t < c.prochainBandage or (c.saigne <= 0 and next(c.abimes) == nil and c.humanoide.Health > Reglages.pv * 0.9) then
		return
	end
	Combat.concentrer(c, false)
	c.occupeJusqua = t + Reglages.dureeBandage
	c.bandageJusqua = c.occupeJusqua
	local jeton = c.jeton
	Combat.effet("bandage", c.modele, Reglages.dureeBandage)
	task.delay(Reglages.dureeBandage, function()
		if not c.vivant then
			return
		end
		c.bandageJusqua = 0
		if c.jeton ~= jeton then
			return
		end
		c.prochainBandage = os.clock() + Reglages.rechargeBandage
		Combat.retour(c, "recharge", 9, Reglages.rechargeBandage)
		c.saigne = 0
		for _, m in ORDRE do
			if c.abimes[m] then
				Blessures.repousser(c, m)
			end
		end
		c.humanoide.Health = math.min(Reglages.pv, c.humanoide.Health + Reglages.soinBandage)
	end)
end

-- À chaque image : saigner, coaguler, et laisser repousser.
function Blessures.pas(dt: number)
	local t = os.clock()
	for _, c in Combat.copie() do
		if c.saigne > 0 then
			if c.saigneAuteur then
				c.agresseur = c.saigneAuteur
				c.agresseurQuand = math.max(c.agresseurQuand, t - 4) -- crédite le K.O. sans bloquer le menu longtemps
			end
			local pv = c.humanoide.Health - c.saigne * dt
			c.saigne = math.max(0, c.saigne - Reglages.coagulation * dt)
			c.humanoide.Health = math.max(0, pv)
			if pv <= 0 then
				continue
			end
		end
		local affiche = math.ceil(c.saigne)
		if c.modele:GetAttribute("Saigne") ~= affiche then
			c.modele:SetAttribute("Saigne", affiche)
		end
		if next(c.perdus) ~= nil then
			c.repousse += if t - c.agresseurQuand > 6 then dt else dt * 0.3
			if c.repousse > Reglages.delaiRepousse then
				c.repousse = 0
				Blessures.soignerUn(c)
			end
		end
	end
end

return Blessures
