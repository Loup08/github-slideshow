--!strict
-- Animations faites par le code : aucune animation à importer dans Roblox.
-- Chaque posture est une suite d'images clés ; les angles sont en degrés (x, y, z),
-- x > 0 lève un bras ou une jambe vers l'avant.
local RunService = game:GetService("RunService")

type Angles = { [string]: { number } }
type Image = { t: number, a: Angles }

-- BD/BG bras droit/gauche, CD/CG coude, JD/JG jambe, GD/GG genou, T taille, R bassin
local POSTURES: { [string]: { duree: number, images: { Image } } } = {
	coup1 = { duree = 0.34, images = {
		{ t = 0, a = { BD = { -35, 0, 20 }, CD = { 100, 0, 0 }, T = { 0, -30, 0 } } },
		{ t = 0.3, a = { BD = { 95, 0, -10 }, CD = { 0, 0, 0 }, BG = { 40, 0, 0 }, CG = { 100, 0, 0 }, T = { -8, 45, 0 }, JD = { -20, 0, 0 }, JG = { 25, 0, 0 } } },
		{ t = 0.65, a = { BD = { 90, 0, -10 }, CD = { 5, 0, 0 }, BG = { 40, 0, 0 }, CG = { 100, 0, 0 }, T = { -8, 40, 0 } } },
	} },
	coup2 = { duree = 0.34, images = {
		{ t = 0, a = { BG = { -35, 0, -20 }, CG = { 100, 0, 0 }, T = { 0, 30, 0 } } },
		{ t = 0.3, a = { BG = { 95, 0, 10 }, CG = { 0, 0, 0 }, BD = { 40, 0, 0 }, CD = { 100, 0, 0 }, T = { -8, -45, 0 }, JG = { -20, 0, 0 }, JD = { 25, 0, 0 } } },
		{ t = 0.65, a = { BG = { 90, 0, 10 }, CG = { 5, 0, 0 }, BD = { 40, 0, 0 }, CD = { 100, 0, 0 }, T = { -8, -40, 0 } } },
	} },
	coup3 = { duree = 0.36, images = {
		{ t = 0, a = { BD = { -20, 0, 70 }, CD = { 80, 0, 0 }, T = { 10, -50, 0 } } },
		{ t = 0.35, a = { BD = { 120, 0, -30 }, CD = { 60, 0, 0 }, BG = { -20, 0, 0 }, T = { 12, 55, 0 }, JD = { -15, 0, 0 } } },
		{ t = 0.7, a = { BD = { 150, 0, -30 }, CD = { 50, 0, 0 }, T = { 15, 50, 0 } } },
	} },
	coup4 = { duree = 0.6, images = {
		{ t = 0, a = { JD = { -30, 0, 0 }, GD = { -90, 0, 0 }, T = { 10, -35, 0 }, BG = { 60, 0, -20 } } },
		{ t = 0.25, a = { JD = { 105, 0, 10 }, GD = { 0, 0, 0 }, JG = { -15, 0, 0 }, T = { 25, 40, 0 }, BD = { -50, 0, 30 }, BG = { 50, 0, -40 } } },
		{ t = 0.55, a = { JD = { 95, 0, 10 }, GD = { 0, 0, 0 }, T = { 22, 35, 0 }, BD = { -40, 0, 30 } } },
	} },
	tir = { duree = 0.6, images = {
		{ t = 0, a = { BD = { 10, 0, 30 }, CD = { 110, 0, 0 }, BG = { 60, 0, 0 }, T = { 0, -40, 0 } } },
		{ t = 0.35, a = { BD = { 92, 0, 0 }, BG = { 85, 0, 0 }, T = { -5, 5, 0 }, JG = { 25, 0, 0 }, JD = { -25, 0, 0 } } },
		{ t = 0.7, a = { BD = { 95, 0, 0 }, BG = { 85, 0, 0 }, T = { -3, 5, 0 } } },
	} },
	taille = { duree = 0.5, images = {
		{ t = 0, a = { BD = { 150, 0, -40 }, CD = { 40, 0, 0 }, T = { 5, 50, 0 } } },
		{ t = 0.4, a = { BD = { 50, 0, 80 }, T = { -12, -50, 0 }, BG = { -30, 0, 0 }, JG = { 30, 0, 0 } } },
		{ t = 0.7, a = { BD = { 30, 0, 70 }, T = { -10, -45, 0 } } },
	} },
	leve = { duree = 0.7, images = {
		{ t = 0, a = { BD = { 20, 0, 10 }, CD = { 80, 0, 0 }, BG = { 20, 0, -10 }, CG = { 80, 0, 0 }, T = { -20, 0, 0 } } },
		{ t = 0.35, a = { BD = { 165, 0, 25 }, BG = { 165, 0, -25 }, T = { 15, 0, 0 } } },
		{ t = 0.75, a = { BD = { 160, 0, 30 }, BG = { 160, 0, -30 }, T = { 12, 0, 0 } } },
	} },
	sol = { duree = 0.65, images = {
		{ t = 0, a = { BD = { 170, 0, 0 }, BG = { 170, 0, 0 }, T = { 15, 0, 0 } } },
		{ t = 0.4, a = { BD = { 55, 0, 0 }, BG = { 55, 0, 0 }, T = { -50, 0, 0 }, JD = { 40, 0, 0 }, GD = { -60, 0, 0 } } },
		{ t = 0.75, a = { BD = { 50, 0, 0 }, BG = { 50, 0, 0 }, T = { -45, 0, 0 } } },
	} },
	charge = { duree = 0.65, images = {
		{ t = 0, a = { T = { -30, 0, 0 }, BD = { -40, 0, 25 }, BG = { -40, 0, -25 }, JD = { -30, 0, 0 }, JG = { 40, 0, 0 } } },
		{ t = 0.75, a = { T = { -40, 0, 0 }, BD = { -70, 0, 20 }, BG = { -70, 0, -20 }, JD = { -40, 0, 0 }, JG = { 50, 0, 0 }, GG = { -50, 0, 0 } } },
	} },
	ultime = { duree = 1.3, images = {
		{ t = 0, a = { T = { -35, 0, 0 }, BD = { 40, 0, -30 }, CD = { 110, 0, 0 }, BG = { 40, 0, 30 }, CG = { 110, 0, 0 } } },
		{ t = 0.3, a = { T = { -30, 0, 0 }, BD = { 45, 0, -30 }, CD = { 115, 0, 0 }, BG = { 45, 0, 30 }, CG = { 115, 0, 0 } } },
		{ t = 0.45, a = { T = { 22, 0, 0 }, BD = { 130, 0, 60 }, BG = { 130, 0, -60 }, JD = { -10, 0, 12 }, JG = { -10, 0, -12 } } },
		{ t = 0.85, a = { T = { 20, 0, 0 }, BD = { 125, 0, 60 }, BG = { 125, 0, -60 } } },
	} },
	tranche1 = { duree = 0.4, images = {
		{ t = 0, a = { BD = { 120, 0, 75 }, CD = { 50, 0, 0 }, T = { 0, -55, 0 }, BG = { 30, 0, -10 } } },
		{ t = 0.35, a = { BD = { 80, 0, -45 }, CD = { 5, 0, 0 }, T = { -8, 50, 0 }, BG = { -20, 0, -25 }, JG = { 25, 0, 0 }, JD = { -20, 0, 0 } } },
		{ t = 0.7, a = { BD = { 60, 0, -60 }, CD = { 10, 0, 0 }, T = { -8, 55, 0 }, BG = { -20, 0, -25 } } },
	} },
	tranche2 = { duree = 0.4, images = {
		{ t = 0, a = { BD = { 85, 0, -65 }, CD = { 60, 0, 0 }, T = { 0, 50, 0 }, BG = { 40, 0, 10 } } },
		{ t = 0.35, a = { BD = { 85, 0, 60 }, CD = { 5, 0, 0 }, T = { -6, -50, 0 }, BG = { -25, 0, -20 }, JD = { 25, 0, 0 }, JG = { -20, 0, 0 } } },
		{ t = 0.7, a = { BD = { 70, 0, 75 }, CD = { 10, 0, 0 }, T = { -6, -55, 0 }, BG = { -25, 0, -20 } } },
	} },
	abat = { duree = 0.6, images = {
		{ t = 0, a = { BD = { 185, 0, 10 }, CD = { 40, 0, 0 }, BG = { 175, 0, -10 }, CG = { 40, 0, 0 }, T = { 22, 0, 0 } } },
		{ t = 0.35, a = { BD = { 45, 0, -10 }, CD = { 5, 0, 0 }, BG = { 45, 0, 15 }, CG = { 15, 0, 0 }, T = { -38, 0, 0 }, JG = { 40, 0, 0 }, JD = { -25, 0, 0 } } },
		{ t = 0.7, a = { BD = { 35, 0, -10 }, BG = { 35, 0, 15 }, T = { -35, 0, 0 }, JG = { 35, 0, 0 }, JD = { -25, 0, 0 } } },
	} },
	estoc = { duree = 0.38, images = {
		{ t = 0, a = { BD = { -20, 0, 15 }, CD = { 95, 0, 0 }, T = { 0, -45, 0 }, BG = { 60, 0, 10 } } },
		{ t = 0.32, a = { BD = { 60, 0, -5 }, CD = { 5, 0, 0 }, T = { -10, 42, 0 }, BG = { -25, 0, -15 }, JG = { 35, 0, 0 }, JD = { -30, 0, 0 } } },
		{ t = 0.65, a = { BD = { 58, 0, -5 }, CD = { 5, 0, 0 }, T = { -10, 40, 0 }, BG = { -25, 0, -15 } } },
	} },
	rafale = { duree = 0.5, images = {
		{ t = 0, a = { BD = { 95, 0, -10 }, BG = { 30, 0, 0 }, CG = { 110, 0, 0 }, T = { -8, 35, 0 } } },
		{ t = 0.18, a = { BG = { 95, 0, 10 }, BD = { 30, 0, 0 }, CD = { 110, 0, 0 }, T = { -8, -35, 0 } } },
		{ t = 0.36, a = { BD = { 95, 0, -10 }, BG = { 30, 0, 0 }, CG = { 110, 0, 0 }, T = { -8, 35, 0 } } },
		{ t = 0.54, a = { BG = { 95, 0, 10 }, BD = { 30, 0, 0 }, CD = { 110, 0, 0 }, T = { -8, -35, 0 } } },
		{ t = 0.72, a = { BD = { 100, 0, -10 }, BG = { 30, 0, 0 }, CG = { 110, 0, 0 }, T = { -12, 40, 0 } } },
	} },
	contre = { duree = 1.2, images = {
		{ t = 0, a = { BD = { 70, 0, -50 }, CD = { 60, 0, 0 }, BG = { 40, 0, 20 }, T = { -5, 25, 0 }, JG = { 20, 0, 0 }, JD = { -20, 0, 0 } } },
		{ t = 0.8, a = { BD = { 75, 0, -50 }, CD = { 60, 0, 0 }, BG = { 40, 0, 20 }, T = { -5, 28, 0 }, JG = { 20, 0, 0 }, JD = { -20, 0, 0 } } },
	} },
	bandage = { duree = 2.2, images = {
		{ t = 0, a = { T = { -30, 0, 0 }, BD = { 50, 0, -45 }, CD = { 80, 0, 0 }, BG = { 35, 0, 25 }, CG = { 50, 0, 0 } } },
		{ t = 0.25, a = { T = { -34, 10, 0 }, BD = { 60, 0, -60 }, CD = { 95, 0, 0 }, BG = { 35, 0, 25 }, CG = { 50, 0, 0 } } },
		{ t = 0.5, a = { T = { -30, 0, 0 }, BD = { 45, 0, -30 }, CD = { 70, 0, 0 }, BG = { 35, 0, 25 }, CG = { 50, 0, 0 } } },
		{ t = 0.75, a = { T = { -34, 10, 0 }, BD = { 60, 0, -60 }, CD = { 95, 0, 0 }, BG = { 35, 0, 25 }, CG = { 50, 0, 0 } } },
	} },
	vague = { duree = 0.8, images = {
		{ t = 0, a = { BD = { 85, 0, -18 }, BG = { 85, 0, 18 }, T = { -8, 0, 0 }, JG = { 30, 0, 0 }, JD = { -30, 0, 0 } } },
		{ t = 0.5, a = { BD = { 92, 0, -18 }, BG = { 92, 0, 18 }, T = { 6, 0, 0 }, JG = { 35, 0, 0 }, JD = { -35, 0, 0 } } },
		{ t = 0.85, a = { BD = { 88, 0, -18 }, BG = { 88, 0, 18 }, T = { -4, 0, 0 }, JG = { 30, 0, 0 }, JD = { -30, 0, 0 } } },
	} },
	touche = { duree = 0.3, images = {
		{ t = 0, a = { T = { 25, 20, 0 }, BD = { -20, 0, 25 }, BG = { -20, 0, -25 } } },
		{ t = 0.4, a = { T = { 15, 10, 0 }, BD = { -10, 0, 15 }, BG = { -10, 0, -15 } } },
	} },
	esquive = { duree = 0.32, images = {
		{ t = 0, a = { T = { -25, 0, 0 }, BD = { -50, 0, 15 }, BG = { -50, 0, -15 }, JD = { 35, 0, 0 }, JG = { -35, 0, 0 } } },
		{ t = 0.7, a = { T = { -20, 0, 0 }, BD = { -45, 0, 15 }, BG = { -45, 0, -15 } } },
	} },
}
local GARDE: Angles = { BD = { 85, 0, -35 }, CD = { 95, 0, 0 }, BG = { 85, 0, 35 }, CG = { 95, 0, 0 }, T = { -12, 0, 0 } }
local SONNE: Angles = { T = { -30, 0, 8 }, BD = { 10, 0, 8 }, BG = { 10, 0, -8 }, CD = { 15, 0, 0 }, CG = { 15, 0, 0 } }

-- Sans jambes on rampe, sur une seule on penche.
local RAMPE: Angles = { T = { -62, 0, 0 }, BD = { 130, 0, 15 }, BG = { 110, 0, -15 } }
local BOITE: Angles = { T = { -10, 0, 9 } }

-- Noms des articulations R15, puis R6.
local NOMS: { [string]: { string } } = {
	BD = { "RightShoulder", "Right Shoulder" }, BG = { "LeftShoulder", "Left Shoulder" },
	CD = { "RightElbow" }, CG = { "LeftElbow" },
	JD = { "RightHip", "Right Hip" }, JG = { "LeftHip", "Left Hip" },
	GD = { "RightKnee" }, GG = { "LeftKnee" },
	MD = { "RightWrist" }, MG = { "LeftWrist" },
	T = { "Waist", "RootJoint" },
}

type Rig = { [string]: { objet: any, repere: CFrame } }
local rigs: { [Model]: Rig } = {}
local encours: { [Model]: { nom: string, debut: number, duree: number } } = {}

local function articulations(modele: Model): Rig
	local rig = rigs[modele]
	if rig then
		return rig
	end
	local nouveau: Rig = {}
	for _, objet in modele:GetDescendants() do
		if objet:IsA("Motor6D") or objet:IsA("AnimationConstraint") then
			for cle, noms in NOMS do
				if table.find(noms, objet.Name) then
					local repere = CFrame.identity
					if objet:IsA("Motor6D") then
						repere = objet.C0.Rotation
					elseif objet:IsA("AnimationConstraint") and objet.Attachment0 then
						repere = objet.Attachment0.CFrame.Rotation
					end
					nouveau[cle] = { objet = objet, repere = repere }
				end
			end
		end
	end
	-- Personnage encore en chargement : ne pas mémoriser un squelette incomplet.
	if nouveau.BD and nouveau.T then
		rigs[modele] = nouveau
	end
	return nouveau
end

local function enCFrame(angles: { number }?): CFrame
	if not angles then
		return CFrame.identity
	end
	return CFrame.Angles(math.rad(angles[1]), math.rad(angles[2]), math.rad(angles[3]))
end

local function appliquer(rig: Rig, cle: string, rotation: CFrame, poids: number)
	local art = rig[cle]
	if art then
		local cible = art.repere:Inverse() * rotation * art.repere
		art.objet.Transform = art.objet.Transform:Lerp(cible, poids)
	end
end

-- Sans bras droit, tout se joue de l'autre côté.
local MIROIR = { BD = "BG", BG = "BD", CD = "CG", CG = "CD", JD = "JG", JG = "JD", GD = "GG", GG = "GD" }
local COUPS_ARMES = { tranche1 = true, tranche2 = true, abat = true, estoc = true, taille = true, rafale = true }
local POIGNET = CFrame.Angles(math.rad(-62), 0, 0) -- l'arme s'aligne avec le bras tendu

local Postures = {}

function Postures.jouer(modele: Model, nom: string, preparation: number?)
	local posture = POSTURES[nom]
	if posture then
		encours[modele] = { nom = nom, debut = os.clock(), duree = math.max(posture.duree, (preparation or 0) * 2.2) }
	end
end

-- Après l'Animator, avant la physique : nos rotations remplacent celles de l'animation.
RunService.PreSimulation:Connect(function()
	local t = os.clock()
	for _, modele in Postures.combattants() do
		if not encours[modele] and (modele:GetAttribute("Perdu_JD") or modele:GetAttribute("Perdu_JG")) then
			local tenue = if modele:GetAttribute("Perdu_JD") and modele:GetAttribute("Perdu_JG") then RAMPE else BOITE
			local rig = articulations(modele)
			for cle, angles in tenue do
				appliquer(rig, cle, enCFrame(angles), 0.8)
			end
		end
	end
	for modele, jeu in encours do
		local avance = (t - jeu.debut) / jeu.duree
		if avance >= 1 or not modele.Parent then
			encours[modele] = nil
			continue
		end
		local images = POSTURES[jeu.nom].images
		local i = 1
		while images[i + 1] and images[i + 1].t <= avance do
			i += 1
		end
		local de, vers = images[i], images[i + 1] or images[i]
		local part = if vers.t > de.t then (avance - de.t) / (vers.t - de.t) else 0
		part = part * part * (3 - 2 * part)
		-- Entrée rapide, sortie douce vers l'animation normale.
		local poids = math.min(avance / 0.08, 1) * math.min((1 - avance) / 0.25, 1)
		local rig = articulations(modele)
		local miroir = modele:GetAttribute("Perdu_BD") == true
		for cle in NOMS do
			local a, b = de.a[cle], vers.a[cle]
			if a or b then
				local rotation = enCFrame(a):Lerp(enCFrame(b), part)
				if miroir then
					local x, y, z = rotation:ToEulerAnglesXYZ()
					rotation = CFrame.Angles(x, -y, -z)
				end
				appliquer(rig, if miroir then MIROIR[cle] or cle else cle, rotation, poids)
			end
		end
		if COUPS_ARMES[jeu.nom] and (modele:GetAttribute("Arme") or "mains") ~= "mains" then
			appliquer(rig, if miroir then "MG" else "MD", POIGNET, poids)
		end
	end
	for _, modele in Postures.combattants() do
		local tenue = if modele:GetAttribute("EnGarde") then GARDE
			elseif modele:GetAttribute("Etourdi") and not encours[modele] then SONNE
			else nil
		if tenue then
			local rig = articulations(modele)
			for cle, angles in tenue do
				appliquer(rig, cle, enCFrame(angles), 0.9)
			end
		end
	end
	for modele in rigs do
		if not modele.Parent then
			rigs[modele] = nil
		end
	end
end)

-- Tous les personnages en train de se battre (joueurs et bots).
function Postures.combattants(): { Model }
	local liste = {}
	for _, enfant in workspace:GetChildren() do
		if enfant:IsA("Model") and enfant:GetAttribute("Combattant") then
			table.insert(liste, enfant)
		end
	end
	return liste
end

return Postures
