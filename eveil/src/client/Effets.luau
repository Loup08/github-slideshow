--!strict
-- Tout ce qui brille, explose ou fait du bruit. Purement visuel : aucun dégât ici.
local Debris = game:GetService("Debris")
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Pouvoirs = require(ReplicatedStorage:WaitForChild("Partage"):WaitForChild("Pouvoirs")) :: any
local Reglages = require(ReplicatedStorage:WaitForChild("Partage"):WaitForChild("Reglages")) :: any
local Postures = require(script.Parent:WaitForChild("Postures")) :: any

local moi = Players.LocalPlayer
local hasard = Random.new()
local HAUT = Vector3.new(0, 1, 0)

local dossier = Instance.new("Folder")
dossier.Name = "Effets"
dossier.Parent = workspace

local filtreSol = RaycastParams.new()
filtreSol.FilterType = Enum.RaycastFilterType.Include
filtreSol.FilterDescendantsInstances = { workspace:WaitForChild("Carte") }

local Effets = {}
Effets.dossier = dossier

-- Briques de base ------------------------------------------------------------

local function bloc(taille: Vector3, cadre: CFrame, couleur: Color3, forme: Enum.PartType?): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Color = couleur
	p.Size = taille
	p.Shape = forme or Enum.PartType.Block
	p.CFrame = cadre
	p.Parent = dossier
	return p
end

local function vers(objet: Instance, duree: number, but: { [string]: any }, style: Enum.EasingStyle?, sens: Enum.EasingDirection?)
	TweenService:Create(objet, TweenInfo.new(duree, style or Enum.EasingStyle.Quart, sens or Enum.EasingDirection.Out), but):Play()
end

local function disparaitre(p: BasePart, duree: number, but: { [string]: any }?)
	local final = but or {}
	final.Transparency = 1
	vers(p, duree, final)
	Debris:AddItem(p, duree + 0.05)
end

local function sphere(centre: Vector3, de: number, a: number, duree: number, couleur: Color3, transparence: number?)
	local p = bloc(Vector3.one * de, CFrame.new(centre), couleur, Enum.PartType.Ball)
	p.Transparency = transparence or 0.25
	disparaitre(p, duree, { Size = Vector3.one * a })
end

-- Disque plat qui s'élargit au sol.
local function onde(centre: Vector3, rayon: number, duree: number, couleur: Color3, epaisseur: number?)
	local p = bloc(Vector3.new(epaisseur or 0.4, 1, 1), CFrame.new(centre + HAUT * 0.3) * CFrame.Angles(0, 0, math.pi / 2), couleur, Enum.PartType.Cylinder)
	p.Transparency = 0.35
	disparaitre(p, duree, { Size = Vector3.new(0.05, rayon * 2, rayon * 2) })
end

local TEXTURES = {
	feu = "rbxasset://textures/particles/fire_main.dds",
	fumee = "rbxasset://textures/particles/smoke_main.dds",
	etincelle = "rbxasset://textures/particles/sparkles_main.dds",
}

local function emetteur(parent: Instance, genre: string, couleur: ColorSequence, taille: number, vie: number, vitesse: number): ParticleEmitter
	local e = Instance.new("ParticleEmitter")
	e.Texture = (TEXTURES :: any)[genre]
	e.Color = couleur
	e.LightEmission = if genre == "fumee" then 0.1 else 0.9
	e.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, taille), NumberSequenceKeypoint.new(1, if genre == "fumee" then taille * 2 else 0) })
	e.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.1), NumberSequenceKeypoint.new(0.7, 0.4), NumberSequenceKeypoint.new(1, 1) })
	e.Lifetime = NumberRange.new(vie * 0.5, vie)
	e.Speed = NumberRange.new(vitesse * 0.4, vitesse)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Rotation = NumberRange.new(0, 360)
	e.RotSpeed = NumberRange.new(-120, 120)
	e.Drag = 3
	e.Rate = 0
	e.Parent = parent
	return e
end

local function bouffee(centre: Vector3, genre: string, couleur: Color3, nombre: number, taille: number, vie: number, vitesse: number)
	local p = bloc(Vector3.one * 0.2, CFrame.new(centre), couleur)
	p.Transparency = 1
	emetteur(p, genre, ColorSequence.new(couleur), taille, vie, vitesse):Emit(nombre)
	Debris:AddItem(p, vie + 0.2)
end

local function lumiere(centre: Vector3, couleur: Color3, portee: number, duree: number)
	local p = bloc(Vector3.one * 0.2, CFrame.new(centre), couleur)
	p.Transparency = 1
	local l = Instance.new("PointLight")
	l.Color = couleur
	l.Range = portee
	l.Brightness = 6
	l.Parent = p
	vers(l, duree, { Brightness = 0 })
	Debris:AddItem(p, duree + 0.05)
end

-- Éclats de roche projetés autour d'un impact.
local function gravats(centre: Vector3, rayon: number, nombre: number)
	for i = 1, nombre do
		local angle = i / nombre * math.pi * 2 + hasard:NextNumber(-0.2, 0.2)
		local dir = Vector3.new(math.cos(angle), 0, math.sin(angle))
		local taille = hasard:NextNumber(0.8, 2) * math.clamp(rayon / 12, 0.6, 1.8)
		local depart = centre + dir * rayon * 0.8 - HAUT * taille
		local p = bloc(Vector3.new(taille, taille * 1.4, taille), CFrame.new(depart), Color3.fromRGB(96, 88, 102))
		p.Material = Enum.Material.Slate
		vers(p, 0.15, { CFrame = CFrame.new(depart + HAUT * taille) * CFrame.Angles(hasard:NextNumber(-0.7, 0.7), angle, hasard:NextNumber(-0.7, 0.7)) }, Enum.EasingStyle.Back)
		task.delay(1.4, function()
			disparaitre(p, 0.5, { Position = depart - HAUT * taille })
		end)
	end
end

local function segment(a: Vector3, b: Vector3, epaisseur: number, couleur: Color3, duree: number)
	local longueur = (b - a).Magnitude
	if longueur < 0.05 then
		return
	end
	local p = bloc(Vector3.new(epaisseur, epaisseur, longueur), CFrame.lookAt((a + b) / 2, b), couleur)
	disparaitre(p, duree, { Size = Vector3.new(0.02, 0.02, longueur) })
end

-- Trait en zigzag avec des ramifications.
local function foudre(a: Vector3, b: Vector3, pouvoir: any, epaisseur: number, ecart: number)
	local pas = math.clamp(math.floor((b - a).Magnitude / 6), 3, 16)
	local precedent = a
	for i = 1, pas do
		local point = a:Lerp(b, i / pas)
		if i < pas then
			point += Vector3.new(hasard:NextNumber(-ecart, ecart), hasard:NextNumber(-ecart, ecart), hasard:NextNumber(-ecart, ecart))
		end
		segment(precedent, point, epaisseur, pouvoir.clair, 0.3)
		segment(precedent, point, epaisseur * 2.2, pouvoir.couleur, 0.18)
		if hasard:NextNumber() < 0.35 then
			segment(point, point + hasard:NextUnitVector() * hasard:NextNumber(3, 7), epaisseur * 0.5, pouvoir.couleur, 0.22)
		end
		precedent = point
	end
end

local function pic(sol: Vector3, hauteur: number, largeur: number, couleur: Color3, incline: CFrame, tenue: number, enPierre: Enum.Material?)
	local base = CFrame.new(sol) * incline
	-- Deux coins dos à dos forment une pointe.
	for cote = 0, 1 do
		local p = Instance.new("WedgePart")
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.Material = enPierre or Enum.Material.Glass
		p.Transparency = if enPierre then 0 else 0.15
		p.Color = couleur
		p.Size = Vector3.new(largeur, hauteur, largeur / 2)
		local place = base * CFrame.Angles(0, cote * math.pi, 0) * CFrame.new(0, hauteur / 2, -largeur / 4)
		p.CFrame = place - place.UpVector * hauteur
		p.Parent = dossier
		vers(p, 0.12, { CFrame = place }, Enum.EasingStyle.Back)
		task.delay(tenue, function()
			disparaitre(p, 0.4)
		end)
	end
end

local SONS: { [string]: { any } } = {
	-- fichier livré avec Roblox, hauteur, volume
	coup = { "swordslash.wav", 0.75, 0.5 },
	lourd = { "collide.wav", 0.6, 0.9 },
	touche = { "swordlunge.wav", 1.3, 0.5 },
	bloc = { "unsheath.wav", 1.6, 0.6 },
	explosion = { "collide.wav", 0.35, 1 },
	tranche = { "swordslash.wav", 1.15, 0.7 },
	mur = { "collide.wav", 0.8, 0.6 },
	verre = { "collide.wav", 2.2, 0.5 },
	tir = { "Rocket shot.wav", 1.4, 0.4 },
	eclair = { "electronicpingshort.wav", 0.5, 0.6 },
	esquive = { "swordlunge.wav", 0.7, 0.35 },
	concentre = { "electronicpingshort.wav", 0.28, 0.22 },
}

local function son(nom: string, centre: Vector3)
	local s = SONS[nom]
	local p = bloc(Vector3.one * 0.2, CFrame.new(centre), Color3.new())
	p.Transparency = 1
	local objet = Instance.new("Sound")
	objet.SoundId = "rbxasset://sounds/" .. s[1]
	objet.PlaybackSpeed = s[2] * hasard:NextNumber(0.92, 1.08)
	objet.Volume = s[3]
	objet.RollOffMaxDistance = 160
	objet.Parent = p
	objet:Play()
	Debris:AddItem(p, 3)
end

-- Secousse de caméra -------------------------------------------------------------

local secousse = 0
local function secouer(centre: Vector3, force: number)
	local camera = workspace.CurrentCamera
	local distance = (camera.CFrame.Position - centre).Magnitude
	secousse = math.min(math.max(secousse, force * math.clamp(1 - distance / 130, 0, 1)), 2.5)
end

RunService:BindToRenderStep("SecousseEveil", Enum.RenderPriority.Camera.Value + 1, function(dt)
	if secousse > 0.01 then
		local camera = workspace.CurrentCamera
		local f = secousse * 0.02
		camera.CFrame *= CFrame.Angles(hasard:NextNumber(-f, f), hasard:NextNumber(-f, f), hasard:NextNumber(-f, f))
		secousse *= math.exp(-7 * dt)
	end
end)

-- Entaille : un trait plat, très fin, dans un sens au hasard.
local function entaille(centre: Vector3, longueur: number, couleur: Color3, bord: Color3, duree: number)
	local place = CFrame.new(centre) * CFrame.Angles(hasard:NextNumber(-0.9, 0.9), hasard:NextNumber(0, 6.28), hasard:NextNumber(-0.9, 0.9))
	local fond = bloc(Vector3.new(0.7, 0.12, longueur), place, bord)
	fond.Transparency = 0.35
	disparaitre(fond, duree, { Size = Vector3.new(0.05, 0.05, longueur * 1.15) })
	local trait = bloc(Vector3.new(0.25, 0.16, longueur), place, couleur)
	disparaitre(trait, duree * 0.8, { Size = Vector3.new(0.02, 0.02, longueur * 1.2) })
end

-- Anneau dressé face à une direction : l'air qu'on frappe.
local function anneau(centre: Vector3, direction: Vector3, de: number, a: number, duree: number, couleur: Color3)
	local p = bloc(Vector3.new(0.4, de * 2, de * 2), CFrame.lookAt(centre, centre + direction) * CFrame.Angles(0, math.pi / 2, 0), couleur, Enum.PartType.Cylinder)
	p.Transparency = 0.6
	disparaitre(p, duree, { Size = Vector3.new(0.05, a * 2, a * 2) })
end

-- Ce que chaque élément laisse dans un volume. Sert aux impacts comme aux frappes de zone.
local function matiere(centre: Vector3, rayon: number, p: any): boolean
	local e = p.element
	if e == "lame" then
		for _ = 1, 6 do
			entaille(centre + hasard:NextUnitVector() * rayon * 0.5, rayon * hasard:NextNumber(1, 1.9), p.clair, p.couleur, 0.3)
		end
	elseif e == "vent" then
		for i = 1, 8 do
			local a = i * 0.8
			local ici = centre + Vector3.new(math.cos(a), i * 0.18 - 0.7, math.sin(a)) * rayon * 0.7
			segment(ici, ici + Vector3.new(-math.sin(a), 0.15, math.cos(a)) * rayon * 0.8, 0.4, p.clair, 0.35)
		end
		bouffee(centre, "fumee", p.clair, 10, rayon * 0.3, 0.8, rayon * 3)
	elseif e == "eau" then
		bouffee(centre, "etincelle", p.clair, 26, 1, 0.9, rayon * 3.5)
		bouffee(centre, "fumee", p.couleur, 14, rayon * 0.35, 0.8, rayon * 2)
		onde(centre - HAUT * 2, rayon * 1.2, 0.5, p.couleur, 1)
	elseif e == "sable" then
		bouffee(centre, "fumee", p.couleur, 26, rayon * 0.4, 1.5, rayon * 2)
		for _ = 1, 8 do
			local d = hasard:NextUnitVector()
			local grain = bloc(Vector3.one * hasard:NextNumber(0.4, 1.1), CFrame.new(centre), p.sombre)
			grain.Material = Enum.Material.Sand
			disparaitre(grain, 0.6, { Position = centre + d * rayon })
		end
	elseif e == "sang" then
		bouffee(centre, "fumee", p.couleur, 16, rayon * 0.25, 0.7, rayon * 3)
		for _ = 1, 7 do
			local d = hasard:NextUnitVector()
			segment(centre, centre + d * rayon * hasard:NextNumber(0.6, 1.2), 0.45, p.couleur, 0.35)
		end
	elseif e == "choc" then
		sphere(centre, rayon * 0.5, rayon * 2.1, 0.28, p.clair, 0.6)
		onde(centre - HAUT * 1.5, rayon * 1.4, 0.4, p.clair, 0.8)
		for _ = 1, 6 do
			local d = hasard:NextUnitVector()
			segment(centre + d * rayon * 0.5, centre + d * rayon * 1.5, 0.3, p.couleur, 0.25)
		end
	elseif e == "temps" then
		for i = 0, 11 do -- un cadran
			local a = i * math.pi / 6
			local d = Vector3.new(math.cos(a), 0, math.sin(a))
			segment(centre + d * rayon * 0.75, centre + d * rayon, 0.3, p.couleur, 0.5)
		end
		sphere(centre, 1, rayon * 1.2, 0.3, p.clair, 0.5)
	elseif e == "energie" then
		bouffee(centre, "etincelle", p.couleur, 30, 1, 0.8, rayon * 4)
		for _ = 1, 7 do
			local d = hasard:NextUnitVector()
			segment(centre + d * rayon * 0.4, centre + d * rayon * 1.3, 0.35, p.clair, 0.3)
		end
	elseif e == "acier" then
		bouffee(centre, "etincelle", Color3.fromRGB(255, 220, 160), 10, 0.4, 0.4, 20)
	else
		return false
	end
	return true
end

-- Outils ---------------------------------------------------------------------------

local function racine(modele: any): BasePart?
	return if modele and modele.Parent then modele:FindFirstChild("HumanoidRootPart") else nil
end

local function eclatDImpact(centre: Vector3, id: string, rayon: number)
	local p = Pouvoirs.style(id)
	if p.element == "acier" then
		matiere(centre, rayon, p)
		return
	end
	if p.element ~= "lame" and p.element ~= "choc" then
		sphere(centre, rayon * 0.4, rayon * 1.7, 0.35, p.couleur, 0.3)
		sphere(centre, rayon * 0.3, rayon, 0.22, p.clair, 0)
	end
	lumiere(centre, p.couleur, rayon * 3.5, 0.45)
	if p.element == "feu" then
		bouffee(centre, "feu", p.couleur, 26, rayon * 0.45, 0.8, rayon * 3)
		bouffee(centre, "fumee", Color3.fromRGB(70, 55, 60), 10, rayon * 0.35, 1.3, rayon * 1.5)
	elseif p.element == "foudre" then
		for _ = 1, 5 do
			foudre(centre, centre + hasard:NextUnitVector() * rayon, p, 0.18, 1)
		end
	elseif p.element == "ombre" then
		bouffee(centre, "fumee", p.sombre, 18, rayon * 0.4, 1, rayon * 2)
		bouffee(centre, "etincelle", p.clair, 14, 0.7, 0.7, rayon * 4)
	elseif not matiere(centre, rayon, p) then
		bouffee(centre, "etincelle", p.clair, 26, 0.8, 0.9, rayon * 4)
		for i = 1, 6 do
			local a = i * math.pi / 3
			segment(centre, centre + Vector3.new(math.cos(a), 0.3, math.sin(a)) * rayon * 0.8, 0.5, p.clair, 0.4)
		end
	end
end

local function chiffre(centre: Vector3, texte: string, couleur: Color3, taille: number)
	local p = bloc(Vector3.one * 0.2, CFrame.new(centre + Vector3.new(hasard:NextNumber(-1.5, 1.5), 2.5, 0)), couleur)
	p.Transparency = 1
	local panneau = Instance.new("BillboardGui")
	panneau.Size = UDim2.fromOffset(120, 50)
	panneau.AlwaysOnTop = true
	panneau.LightInfluence = 0
	local t = Instance.new("TextLabel")
	t.BackgroundTransparency = 1
	t.Size = UDim2.fromScale(1, 1)
	t.Font = Enum.Font.LuckiestGuy
	t.TextSize = taille
	t.Text = texte
	t.TextColor3 = couleur
	t.TextStrokeTransparency = 0.2
	t.Parent = panneau
	panneau.Parent = p
	vers(p, 0.7, { Position = p.Position + HAUT * 3.5 })
	vers(t, 0.7, { TextTransparency = 1, TextStrokeTransparency = 1 }, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
	Debris:AddItem(p, 0.75)
end

-- Projectiles ----------------------------------------------------------------------

local tirs: { [number]: any } = {}
local SPIRALE: { [string]: number } = { boule = 12, lame = 12, lance = 6, orbe = 4 }

local function placerTir(tir: any)
	local base = CFrame.lookAt(tir.position, tir.position + tir.direction)
	local t = os.clock()
	local tour = SPIRALE[tir.forme]
	if tir.forme == "shuriken" then
		base *= CFrame.Angles(0, t * 18, 0)
	elseif tour then
		base *= CFrame.Angles(0, 0, t * tour)
	elseif tir.forme == "arme" then
		base *= CFrame.Angles(-t * 16, 0, 0)
	elseif tir.forme == "bete" or tir.forme == "double" then
		base *= CFrame.new(0, math.abs(math.sin(t * 11)) * 0.9, 0) -- foulées
	end
	for i, morceau in tir.pieces do
		if morceau.corps then -- anneaux du dragon : ils repassent où la tête est passée
			local trace = tir.trace[math.max(#tir.trace - morceau.corps, 1)]
			morceau.part.CFrame = CFrame.new((trace or tir.position) + HAUT * math.sin(t * 7 - i * 0.6) * 1.6)
		else
			morceau.part.CFrame = base * morceau.place
		end
	end
end

RunService.RenderStepped:Connect(function(dt)
	for id, tir in tirs do
		tir.reste -= tir.vitesse * dt
		tir.position += tir.direction * tir.vitesse * dt
		if tir.trace then
			table.insert(tir.trace, tir.position)
			if #tir.trace > 70 then
				table.remove(tir.trace, 1)
			end
		end
		placerTir(tir)
		if tir.reste < -15 then -- l'annonce de fin s'est perdue
			for _, morceau in tir.pieces do
				morceau.part:Destroy()
			end
			tirs[id] = nil
		end
	end
end)

-- Formes des projectiles : une liste de blocs placés autour du centre, l'avant est -Z.
local FORMES: { [string]: (any, number, (Vector3, CFrame, Color3, Enum.PartType?, Enum.Material?) -> ()) -> () } = {
	boule = function(p, k, pose)
		pose(Vector3.one * 3 * k, CFrame.identity, p.clair, Enum.PartType.Ball)
	end,
	lame = function(p, k, pose)
		pose(Vector3.new(4.5, 0.25, 1.2) * k, CFrame.identity, p.couleur)
		pose(Vector3.new(4.7, 0.3, 0.3) * k, CFrame.new(0, 0, -0.5 * k), p.clair)
	end,
	lance = function(p, k, pose)
		pose(Vector3.new(0.7, 0.7, 5) * k, CFrame.identity, p.clair)
	end,
	arme = function(_p, k, pose)
		pose(Vector3.new(0.12, 0.45, 2.6) * k, CFrame.new(0, 0, -0.8), Color3.fromRGB(205, 210, 220), nil, Enum.Material.Metal)
		pose(Vector3.new(0.25, 0.3, 1.1) * k, CFrame.new(0, 0, 1), Color3.fromRGB(60, 44, 40), nil, Enum.Material.Wood)
	end,
	croissant = function(p, k, pose)
		local penche = CFrame.Angles(0, 0, math.rad(62))
		for i = -4, 4 do
			local a = math.rad(i * 19)
			local place = penche * CFrame.new(math.sin(a) * 3.6 * k, 0, (1 - math.cos(a)) * 3.6 * k) * CFrame.Angles(0, -a, 0)
			local epais = (1.5 - math.abs(i) * 0.27) * k
			pose(Vector3.new(1.4 * k, 0.3 * k, epais), place, p.couleur)
			pose(Vector3.new(1.4 * k, 0.36 * k, 0.25 * k), place * CFrame.new(0, 0, -epais / 2), p.clair)
		end
	end,
	shuriken = function(p, k, pose)
		pose(Vector3.one * 1.8 * k, CFrame.identity, p.clair, Enum.PartType.Ball)
		for i = 0, 3 do
			local tour = CFrame.Angles(0, i * math.pi / 2, 0)
			pose(Vector3.new(1 * k, 0.2 * k, 3 * k), tour * CFrame.new(0.5 * k, 0, -1.8 * k) * CFrame.Angles(0, -0.35, 0), p.couleur)
		end
	end,
	fleche = function(p, k, pose)
		pose(Vector3.new(0.45, 0.45, 7) * k, CFrame.identity, p.couleur)
		pose(Vector3.new(1.3, 1.3, 1.3) * k, CFrame.new(0, 0, -3.6 * k) * CFrame.Angles(0.78, 0, 0.78), p.clair)
		pose(Vector3.new(1.5, 0.1, 1.2) * k, CFrame.new(0, 0, 3 * k), p.clair)
	end,
	poing = function(p, k, pose)
		local peau = Color3.fromRGB(240, 196, 160)
		local lisse = Enum.Material.SmoothPlastic
		pose(Vector3.new(2, 1.9, 1.7) * k, CFrame.identity, peau, nil, lisse)
		for i = -1.5, 1.5 do
			pose(Vector3.new(0.44, 0.9, 0.5) * k, CFrame.new(i * 0.5 * k, 0.3 * k, -1 * k), peau, nil, lisse)
		end
		pose(Vector3.new(1.5, 1.5, 4) * k, CFrame.new(0, 0, 2.7 * k), peau, nil, lisse)
		pose(Vector3.new(1.9, 1.9, 0.8) * k, CFrame.new(0, 0, 4.6 * k), p.couleur, nil, lisse)
	end,
	bete = function(p, k, pose)
		local poil = Enum.Material.SmoothPlastic
		pose(Vector3.new(1.4, 1.5, 3.4) * k, CFrame.new(0, 0.2 * k, 0), p.sombre, nil, poil)
		pose(Vector3.new(1.2, 1.2, 1.3) * k, CFrame.new(0, 0.9 * k, -2.1 * k), p.sombre, nil, poil)
		pose(Vector3.new(0.6, 0.5, 0.9) * k, CFrame.new(0, 0.7 * k, -3 * k), p.sombre, nil, poil)
		pose(Vector3.new(0.35, 0.35, 1.8) * k, CFrame.new(0, 0.9 * k, 2.3 * k) * CFrame.Angles(0.5, 0, 0), p.couleur, nil, poil)
		for cote = -1, 1, 2 do
			pose(Vector3.new(0.2, 0.16, 0.1) * k, CFrame.new(cote * 0.32 * k, 1.1 * k, -2.8 * k), p.clair)
			pose(Vector3.new(0.3, 0.6, 0.3) * k, CFrame.new(cote * 0.4 * k, 1.7 * k, -1.9 * k), p.sombre, nil, poil)
			pose(Vector3.new(0.4, 1.5, 0.5) * k, CFrame.new(cote * 0.45 * k, -1 * k, -1.2 * k) * CFrame.Angles(0.4, 0, 0), p.sombre, nil, poil)
			pose(Vector3.new(0.4, 1.5, 0.5) * k, CFrame.new(cote * 0.45 * k, -1 * k, 1.2 * k) * CFrame.Angles(-0.4, 0, 0), p.sombre, nil, poil)
		end
	end,
	double = function(p, k, pose)
		local lisse = Enum.Material.SmoothPlastic
		pose(Vector3.new(1.8, 2, 1) * k, CFrame.identity, p.couleur, nil, lisse)
		pose(Vector3.one * 1.2 * k, CFrame.new(0, 1.7 * k, 0), Color3.fromRGB(240, 200, 165), nil, lisse)
		pose(Vector3.new(1.3, 0.5, 1.3) * k, CFrame.new(0, 2.3 * k, 0.05), p.clair, nil, lisse)
		for cote = -1, 1, 2 do
			pose(Vector3.new(0.7, 0.7, 2) * k, CFrame.new(cote * 1.25 * k, 0.6 * k, if cote > 0 then -0.9 * k else 0.9 * k), p.couleur, nil, lisse)
			pose(Vector3.new(0.8, 2, 0.8) * k, CFrame.new(cote * 0.45 * k, -1.8 * k, 0) * CFrame.Angles(cote * 0.6, 0, 0), p.sombre, nil, lisse)
		end
	end,
	dragon = function(p, k, pose)
		pose(Vector3.new(2.2, 1.8, 3) * k, CFrame.identity, p.couleur)
		pose(Vector3.new(1.6, 0.7, 2) * k, CFrame.new(0, -0.2 * k, -2.2 * k), p.clair)
		pose(Vector3.new(1.4, 0.4, 1.7) * k, CFrame.new(0, -1 * k, -2 * k) * CFrame.Angles(0.3, 0, 0), p.couleur)
		for cote = -1, 1, 2 do
			pose(Vector3.new(0.3, 0.3, 2) * k, CFrame.new(cote * 0.8 * k, 1.3 * k, 0.9 * k) * CFrame.Angles(-0.5, 0, 0), p.clair)
			pose(Vector3.new(0.4, 0.4, 0.2) * k, CFrame.new(cote * 0.85 * k, 0.5 * k, -1.5 * k), Color3.fromRGB(255, 240, 120))
		end
	end,
}

-- Effets demandés par le serveur ----------------------------------------------------

local liste: { [string]: (...any) -> () } = {}
-- Traînées : un vrai ruban accroché à la lame, au poing ou au pied, qui suit le geste exact.
local TRACE_ARME = { tranche1 = true, tranche2 = true, tournoie = true, abat = true, estoc = true, lourd1 = true, lourd2 = true, ecrase = true, fauche = true, pique = true, pique2 = true, taille = true, rafale = true }
local TRACE_CORPS = { coup1 = "BD", coup2 = "BG", coup3 = "BD", coup4 = "JD", tir = "BD", taille = "BD", rafale = "BD" }
local BOUTS = {
	BD = { "RightHand", "Right Arm" }, BG = { "LeftHand", "Left Arm" }, JD = { "RightFoot", "Right Leg" }, JG = { "LeftFoot", "Left Leg" },
}
local arrets: { [Trail]: number } = {}

local function ruban(a: Attachment, b: Attachment, duree: number): Trail
	local t = Instance.new("Trail")
	t.Name = "Trainee"
	t.Attachment0, t.Attachment1 = a, b
	t.Lifetime = duree
	t.MinLength = 0.05
	t.LightEmission = 0.7
	t.LightInfluence = 0
	t.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.25), NumberSequenceKeypoint.new(0.4, 0.55), NumberSequenceKeypoint.new(1, 1) })
	t.Enabled = false
	t.Parent = a.Parent
	return t
end

local function trainee(modele: Model, nom: string): Trail?
	local arme = modele:FindFirstChild("Arme")
	if arme and TRACE_ARME[nom] then
		local de, a = arme:FindFirstChild("Base", true), arme:FindFirstChild("Bout", true)
		if de and a and de:IsA("Attachment") and a:IsA("Attachment") then
			local deja = (de.Parent :: Instance):FindFirstChild("Trainee")
			return if deja then deja :: Trail else ruban(de, a, 0.17)
		end
		return nil
	end
	local membre = TRACE_CORPS[nom]
	if not membre then
		return nil
	end
	if modele:GetAttribute("Perdu_BD") then
		membre = ({ BD = "BG", BG = "BD", JD = "JG" } :: any)[membre]
	end
	local noms = (BOUTS :: any)[membre]
	local bout = modele:FindFirstChild(noms[1]) or modele:FindFirstChild(noms[2])
	if not bout or not bout:IsA("BasePart") then
		return nil
	end
	local deja = bout:FindFirstChild("Trainee")
	if deja then
		return deja :: Trail
	end
	local bas = if bout.Name == noms[1] then 0 else -0.8
	local points = {}
	for i, x in { -0.42, 0.42 } do
		local point = Instance.new("Attachment")
		point.Name = "PointTrainee"
		point.Position = Vector3.new(x, bas, 0)
		point.Parent = bout
		points[i] = point
	end
	return ruban(points[1], points[2], 0.14)
end

-- Un coup de poing ou d'arme. Les nôtres sont déjà joués localement, sans attendre le serveur.
function liste.frappe(modele: any, nom: any, avant: any)
	if modele ~= moi.Character then
		Effets.posture(modele, nom, avant, nil, true)
	end
end

function liste.posture(modele: any, nom: any, avant: any, duree: any)
	Effets.posture(modele, nom, avant, duree, false)
end

-- avant : secondes jusqu'à l'impact ; duree : temps pendant lequel la pose est tenue ensuite.
function Effets.posture(modele: Model, nom: string, avant: number, duree: number?, coup: boolean?)
	local r = racine(modele)
	if not r then
		return
	end
	Postures.jouer(modele, nom, avant, duree)
	local trace = trainee(modele, nom)
	if trace then
		local p = Pouvoirs.style(modele:GetAttribute("Pouvoir") :: any)
		local blanc = Color3.new(1, 1, 1)
		-- Une arme ne laisse qu'un reflet ; un poing chargé d'énergie prend la couleur du grimoire.
		trace.Color = ColorSequence.new(if coup then blanc else p.clair, if coup then Color3.fromRGB(190, 205, 225) else p.couleur)
		task.delay(avant * 0.4, function()
			if trace.Parent then
				trace.Enabled = true
				arrets[trace] = os.clock() + avant * 0.6 + 0.12 + (duree or 0)
			end
		end)
	end
	if coup then
		task.delay(avant * 0.6, function()
			if r.Parent then
				son("coup", r.Position)
			end
		end)
	end
end

RunService.RenderStepped:Connect(function()
	local t = os.clock()
	for trace, fin in arrets do
		if t >= fin or not trace.Parent then
			trace.Enabled = false
			arrets[trace] = nil
		end
	end
end)

-- Sang --------------------------------------------------------------------------------

local ROUGE = Color3.fromRGB(158, 14, 22)
local taches: { BasePart } = {}

local function tache(position: Vector3, taille: number)
	if not Reglages.sang then
		return
	end
	local sol = workspace:Raycast(position, HAUT * -14, filtreSol)
	if not sol then
		return
	end
	local p = bloc(Vector3.new(0.06, 0.2, 0.2), CFrame.new(sol.Position + HAUT * 0.03) * CFrame.Angles(0, hasard:NextNumber(0, 6), math.pi / 2), ROUGE, Enum.PartType.Cylinder)
	p.Material = Enum.Material.SmoothPlastic
	vers(p, 0.5, { Size = Vector3.new(0.06, taille, taille * hasard:NextNumber(0.7, 1)) })
	table.insert(taches, p)
	if #taches > 70 then
		(table.remove(taches, 1) :: BasePart):Destroy()
	end
	task.delay(14, function()
		local i = table.find(taches, p)
		if i then
			table.remove(taches, i)
			disparaitre(p, 1.5)
		end
	end)
end

-- Gouttes qui giclent dans le sens du coup, puis taches au sol.
local function gicler(centre: Vector3, direction: Vector3, nombre: number, force: number)
	if not Reglages.sang then
		return
	end
	bouffee(centre, "fumee", ROUGE, math.min(4 + nombre, 14), 0.8, 0.45, force * 0.6)
	for _ = 1, nombre do
		local d = direction + hasard:NextUnitVector() * 0.7 + HAUT * 0.25
		local fin = centre + d * hasard:NextNumber(force * 0.12, force * 0.35)
		local goutte = bloc(Vector3.one * hasard:NextNumber(0.2, 0.5), CFrame.new(centre), ROUGE, Enum.PartType.Ball)
		goutte.Material = Enum.Material.SmoothPlastic
		vers(goutte, 0.22, { Position = fin })
		task.delay(0.22, function()
			disparaitre(goutte, 0.3, { Position = fin - HAUT * 3 })
			if hasard:NextNumber() < 0.4 then
				tache(fin, hasard:NextNumber(0.8, 2))
			end
		end)
	end
end

function liste.touche(modele: any, degats: any, id: any, fort: any, auteur: any, tranchant: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	local centre = r.Position
	if degats >= 3 then
		Postures.jouer(modele, if fort then "touche3" else "touche", 0.09)
	end
	-- Une fraction de seconde figée au contact : le coup pèse.
	local frappeur = racine(auteur)
	if frappeur and auteur ~= modele and (frappeur.Position - centre).Magnitude < 15 then
		local arret = if fort then 0.09 else 0.045
		Postures.figer(auteur, arret)
		Postures.figer(modele, arret)
	end
	if tranchant then
		entaille(centre, if fort then 9 else 6, Color3.new(1, 1, 1), Color3.fromRGB(200, 24, 34), 0.2)
	end
	sphere(centre, 1, if fort then 7 else 4, 0.18, Color3.new(1, 1, 1), 0.1)
	for _ = 1, if fort then 9 else 5 do
		local d = hasard:NextUnitVector()
		segment(centre + d, centre + d * hasard:NextNumber(3, if fort then 8 else 5), 0.18, p.clair, 0.2)
	end
	son(if tranchant then "tranche" elseif fort then "lourd" else "touche", centre)
	local dir = HAUT
	local ra = racine(auteur)
	if ra and (centre - ra.Position).Magnitude > 0.1 then
		dir = (centre - ra.Position).Unit
	end
	if degats >= 3 then
		gicler(centre, dir, math.clamp(math.floor(degats * (if tranchant then 0.8 else 0.35)), 1, 14), 14 + degats)
	end
	if modele == moi.Character then
		secouer(centre, if fort then 1.6 else 0.7)
	elseif auteur == moi.Character then
		secouer(centre, if fort then 0.9 else 0.35)
	end
	if modele == moi.Character or auteur == moi.Character then
		chiffre(centre, tostring(math.max(1, math.floor(degats + 0.5))), if modele == moi.Character then Color3.fromRGB(255, 80, 80) else p.clair, if fort then 38 else 26)
	end
	local eclat = Instance.new("Highlight")
	eclat.FillColor = Color3.new(1, 1, 1)
	eclat.FillTransparency = 0.25
	eclat.OutlineTransparency = 1
	eclat.DepthMode = Enum.HighlightDepthMode.Occluded
	eclat.Adornee = modele
	eclat.Parent = dossier
	vers(eclat, 0.18, { FillTransparency = 1 })
	Debris:AddItem(eclat, 0.2)
end

function liste.bloque(modele: any, _id: any)
	local r = racine(modele)
	if r then
		local devant = (r.CFrame * CFrame.new(0, 0.5, -2)).Position
		sphere(devant, 1, 5, 0.2, Color3.fromRGB(190, 220, 255), 0.4)
		bouffee(devant, "etincelle", Color3.fromRGB(220, 235, 255), 10, 0.5, 0.4, 18)
		son("bloc", devant)
	end
end

function liste.gardeBrisee(modele: any)
	local r = racine(modele)
	if r then
		chiffre(r.Position, "GARDE BRISÉE", Color3.fromRGB(255, 220, 90), 24)
		sphere(r.Position, 3, 11, 0.35, Color3.fromRGB(255, 220, 90), 0.4)
		son("lourd", r.Position)
		secouer(r.Position, 1)
	end
end

function liste.esquive(modele: any, id: any)
	local r = racine(modele)
	if not r then
		return
	end
	Postures.jouer(modele, "esquive", 0.07)
	son("esquive", r.Position)
	task.spawn(function()
		for _ = 1, 5 do
			local ici = racine(modele)
			if not ici then
				return
			end
			local ombre = bloc(Vector3.new(2, 5, 1), ici.CFrame, Pouvoirs.style(id).couleur)
			ombre.Transparency = 0.55
			disparaitre(ombre, 0.3, { Size = Vector3.new(0.4, 4, 0.2) })
			task.wait(0.04)
		end
	end)
end

function liste.tir(numero: any, position: any, direction: any, vitesse: any, portee: any, id: any, forme: any, taille: any)
	local p = Pouvoirs.style(id)
	local tir: any = { pieces = {}, position = position, direction = direction, vitesse = vitesse, reste = portee, forme = forme }
	local dessine = FORMES[forme] or FORMES.boule
	dessine(p, taille, function(dimension, place, couleur, genre, matiereBloc)
		local part = bloc(dimension, CFrame.new(position), couleur, genre)
		if matiereBloc then
			part.Material = matiereBloc
		end
		table.insert(tir.pieces, { part = part, place = place })
	end)
	if forme == "dragon" then
		tir.trace = { position }
		for i = 1, 12 do
			local anneauCorps = bloc(Vector3.one * (2.3 - i * 0.12) * taille, CFrame.new(position), if i % 2 == 0 then p.couleur else p.clair, Enum.PartType.Ball)
			anneauCorps.Transparency = 0.15
			table.insert(tir.pieces, { part = anneauCorps, place = CFrame.identity, corps = i * 4 })
		end
	end
	tirs[numero] = tir
	son("tir", position)
	if p.element == "acier" then
		return -- une arme lancée ne brille pas
	end
	local coeur = tir.pieces[1].part
	local sorte = if p.element == "feu" then "feu" elseif p.element == "ombre" or p.element == "sable" or p.element == "sang" then "fumee" else "etincelle"
	local traine = emetteur(coeur, sorte, ColorSequence.new(p.couleur, p.sombre), math.clamp(1.6 * taille, 1.4, 6), 0.5, 4)
	traine.Rate = 60
	local l = Instance.new("PointLight")
	l.Color = p.couleur
	l.Range = math.min(14 + 6 * taille, 40)
	l.Brightness = 4
	l.Parent = coeur
end

-- Un projectile qui poursuit corrige sa route plusieurs fois par seconde.
function liste.guide(numero: any, position: any, direction: any)
	local tir = tirs[numero]
	if tir then
		tir.position = tir.position:Lerp(position, 0.5)
		tir.direction = direction
	end
end

function liste.finTir(numero: any, position: any, rayon: any, id: any)
	local tir = tirs[numero]
	if tir then
		for _, morceau in tir.pieces do
			morceau.part:Destroy()
		end
		tirs[numero] = nil
	end
	eclatDImpact(position, id, math.max(rayon, 4))
	son("explosion", position)
	secouer(position, rayon * 0.12)
end

function liste.eclair(a: any, b: any, id: any)
	local p = Pouvoirs.style(id)
	if p.element == "choc" then
		-- Bras qui s'étire, et le poing au bout.
		local peau = Color3.fromRGB(240, 196, 160)
		local sens = CFrame.lookAt(a, b)
		local longueur = (b - a).Magnitude
		local bras = bloc(Vector3.new(0.9, 0.9, longueur), sens * CFrame.new(0, 0, -longueur / 2), if p.clair.R > 0.99 and p.clair.G > 0.99 then p.couleur else peau)
		bras.Material = Enum.Material.SmoothPlastic
		disparaitre(bras, 0.3, { Size = Vector3.new(0.3, 0.3, 1), CFrame = sens })
		local poing = bloc(Vector3.new(2.2, 2.2, 2.2), CFrame.new(b), bras.Color)
		poing.Material = Enum.Material.SmoothPlastic
		disparaitre(poing, 0.3, { Position = a })
		anneau(b, b - a, 1, 6, 0.3, p.clair)
	elseif p.element == "foudre" then
		foudre(a, b, p, 0.5, 1.6)
		foudre(a, b, p, 0.25, 3)
	else
		segment(a, b, 0.9, p.clair, 0.35)
		segment(a, b, 1.8, p.couleur, 0.25)
	end
	eclatDImpact(b, id, 5)
	son("eclair", a)
	secouer(b, 0.8)
end

-- Avertissement au sol avant une frappe.
function liste.annonce(centre: any, rayon: any, delai: any, id: any, ultime: any)
	local p = Pouvoirs.style(id)
	local duree = delai + 0.1
	local couche = CFrame.Angles(0, 0, math.pi / 2)
	local fond = bloc(Vector3.new(0.12, rayon * 2, rayon * 2), CFrame.new(centre + HAUT * 0.1) * couche, p.couleur, Enum.PartType.Cylinder)
	fond.Transparency = 0.75
	local coeur = bloc(Vector3.new(0.16, 1, 1), CFrame.new(centre + HAUT * 0.12) * couche, p.couleur, Enum.PartType.Cylinder)
	coeur.Transparency = 0.5
	vers(coeur, duree, { Size = Vector3.new(0.16, rayon * 2, rayon * 2) }, Enum.EasingStyle.Linear)
	Debris:AddItem(fond, duree)
	Debris:AddItem(coeur, duree)
	if ultime and id == "brasier" then
		local depart = centre + Vector3.new(30, 130, 30)
		local soleil = bloc(Vector3.one * 34, CFrame.new(depart), p.clair, Enum.PartType.Ball)
		local halo = bloc(Vector3.one * 42, CFrame.new(depart), p.couleur, Enum.PartType.Ball)
		halo.Transparency = 0.55
		emetteur(soleil, "feu", ColorSequence.new(p.couleur :: Color3), 14, 0.9, 25).Rate = 60
		for _, astre in { soleil, halo } do
			vers(astre, delai, { Position = centre + HAUT * 6 }, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
			Debris:AddItem(astre, delai + 0.05)
		end
	end
end

function liste.frappeZone(centre: any, rayon: any, id: any, ultime: any, repete: any)
	local p = Pouvoirs.style(id)
	local grand = ultime and not repete
	onde(centre, rayon * 1.1, if grand then 0.8 else 0.4, p.couleur, if grand then 3 else 0.6)
	if p.element == "feu" then
		local colonne = bloc(Vector3.new(6, rayon * 1.2, rayon * 1.2), CFrame.new(centre) * CFrame.Angles(0, 0, math.pi / 2), p.couleur, Enum.PartType.Cylinder)
		colonne.Transparency = 0.2
		local haut = rayon * 3.2
		disparaitre(colonne, 0.6, { Size = Vector3.new(haut, 1, 1), Position = centre + HAUT * haut / 2 })
		bouffee(centre + HAUT * 3, "feu", p.couleur, 45, rayon * 0.4, 1.1, rayon * 3.5)
		bouffee(centre + HAUT * 3, "fumee", Color3.fromRGB(60, 45, 50), 18, rayon * 0.4, 1.8, rayon * 2)
	elseif p.element == "foudre" then
		for _ = 1, if repete and ultime then 3 else 4 do
			local a, d = hasard:NextNumber(0, math.pi * 2), rayon * math.sqrt(hasard:NextNumber())
			local sol = centre + Vector3.new(math.cos(a) * d, 0, math.sin(a) * d)
			foudre(sol + Vector3.new(hasard:NextNumber(-8, 8), if ultime then 90 else 16, hasard:NextNumber(-8, 8)), sol, p, if ultime then 0.8 else 0.3, if ultime then 5 else 1.5)
			sphere(sol, 1, 7, 0.25, p.clair, 0.2)
		end
		son("eclair", centre)
	elseif p.element == "ombre" then
		bouffee(centre + HAUT * 2, "fumee", p.sombre, 24, rayon * 0.22, 1.1, rayon * 1.6)
		for _ = 1, 6 do
			local a, d = hasard:NextNumber(0, math.pi * 2), rayon * math.sqrt(hasard:NextNumber())
			local sol = centre + Vector3.new(math.cos(a) * d, 0, math.sin(a) * d)
			segment(sol, sol + Vector3.new(hasard:NextNumber(-3, 3), hasard:NextNumber(6, 13), hasard:NextNumber(-3, 3)), 0.6, p.couleur, 0.4)
		end
	elseif p.element ~= "glace" then
		-- Une grande zone est remplie par plusieurs bouffées de son élément.
		if p.element == "energie" then
			sphere(centre + HAUT * 2, rayon * 0.4, rayon * 2, 0.45, p.couleur, 0.35)
			sphere(centre + HAUT * 2, rayon * 0.3, rayon * 1.4, 0.3, p.clair, 0.1)
		end
		for _ = 1, if grand then 5 else 3 do
			local a, d = hasard:NextNumber(0, math.pi * 2), rayon * 0.6 * math.sqrt(hasard:NextNumber())
			matiere(centre + Vector3.new(math.cos(a) * d, hasard:NextNumber(1, 5), math.sin(a) * d), math.clamp(rayon * 0.55, 4, 14), p)
		end
	else
		for i = 1, if grand then 26 else 9 do
			local a = i * 2.4
			local d = rayon * math.sqrt(i / (if grand then 26 else 9)) * 0.92
			local sol = centre + Vector3.new(math.cos(a) * d, 0, math.sin(a) * d)
			local incline = CFrame.Angles(0, -a, 0) * CFrame.Angles(0, 0, -hasard:NextNumber(0.1, 0.5))
			pic(sol, hasard:NextNumber(4, if grand then 12 else 7), hasard:NextNumber(1.6, 3), if i % 2 == 0 then p.clair else p.couleur, incline, 1.3)
		end
		bouffee(centre + HAUT * 2, "etincelle", p.clair, 40, 1, 1.2, rayon * 3)
	end
	lumiere(centre + HAUT * 4, p.couleur, math.min(rayon * 3, 60), 0.5)
	if not repete then
		gravats(centre, rayon, if grand then 22 else 10)
		son("explosion", centre)
	end
	secouer(centre, if grand then 2.5 elseif repete then 0.5 else 1.3)
end

function liste.aura(modele: any, rayon: any, duree: any, id: any, _ultime: any)
	local r = racine(modele)
	if not r or duree <= 0 then
		return
	end
	local p = Pouvoirs.style(id)
	local dome = bloc(Vector3.one, CFrame.new(r.Position), if p.element == "ombre" then p.sombre else p.couleur, Enum.PartType.Ball)
	dome.Material = Enum.Material.ForceField
	dome.Transparency = 0.1
	vers(dome, 0.35, { Size = Vector3.one * rayon * 2 })
	task.spawn(function()
		local fin = os.clock() + duree
		while os.clock() < fin and r.Parent do
			dome.CFrame = CFrame.new(r.Position)
			RunService.RenderStepped:Wait()
		end
		disparaitre(dome, 0.3)
	end)
end

function liste.charge(modele: any, duree: any, id: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	Postures.jouer(modele, "charge", 0.05, duree)
	son("tir", r.Position)
	local attache = Instance.new("Attachment")
	attache.Parent = r
	local sorte = if p.element == "feu" then "feu" elseif p.element == "ombre" or p.element == "sang" then "fumee" else "etincelle"
	emetteur(attache, sorte, ColorSequence.new(p.couleur :: Color3), if sorte == "etincelle" then 1.6 else 4, 0.6, 8).Rate = 140
	Debris:AddItem(attache, duree + 0.6)
	task.spawn(function()
		local fin = os.clock() + duree
		while os.clock() < fin and r.Parent do
			if p.element == "foudre" then
				foudre(r.Position, r.Position + hasard:NextUnitVector() * 6, p, 0.3, 1.5)
			elseif p.element == "lame" or p.element == "eau" then
				entaille(r.Position, 9, p.clair, p.couleur, 0.25)
			elseif p.element == "vent" or p.element == "energie" then
				-- La sphère tenue à bout de bras.
				sphere((r.CFrame * CFrame.new(0, 0, -3)).Position, 4, 3, 0.12, p.clair, 0.2)
				anneau(r.Position, r.CFrame.LookVector, 2, 5, 0.25, p.couleur)
			elseif p.element == "choc" then
				anneau(r.Position, r.CFrame.LookVector, 1.5, 5, 0.25, p.clair)
			else
				sphere(r.Position, 5, 2, 0.3, p.couleur, 0.4)
			end
			task.wait(0.04)
		end
		for _, e in attache:GetChildren() do
			(e :: ParticleEmitter).Enabled = false
		end
	end)
end

function liste.clignement(a: any, b: any, id: any)
	local p = Pouvoirs.style(id)
	foudre(a, b, p, 0.4, 2)
	sphere(a, 5, 0.5, 0.25, p.clair, 0.1)
	sphere(b, 1, 8, 0.25, p.couleur, 0.3)
	son("eclair", b)
end

function liste.pic(sol: any, direction: any, rang: any, id: any)
	local p = Pouvoirs.style(id)
	local cote = direction:Cross(HAUT)
	local penche = CFrame.lookAt(Vector3.zero, direction) * CFrame.Angles(-0.35, 0, 0)
	local pierre = if p.element == "sable" then Enum.Material.Sand elseif p.element == "choc" then Enum.Material.Slate else nil
	local c1 = if p.element == "choc" then Color3.fromRGB(104, 100, 108) else p.couleur
	local c2 = if p.element == "choc" then Color3.fromRGB(132, 128, 136) else p.clair
	pic(sol, 4.5 + rang * 0.7, 3, c1, penche, 0.9, pierre)
	pic(sol + cote * 2.2, 3 + rang * 0.4, 2, c2, penche * CFrame.Angles(0, 0, -0.3), 0.9, pierre)
	pic(sol - cote * 2.2, 3 + rang * 0.4, 2, c2, penche * CFrame.Angles(0, 0, 0.3), 0.9, pierre)
	bouffee(sol + HAUT, "etincelle", p.clair, 6, 0.7, 0.6, 14)
	if rang % 2 == 1 then
		son("lourd", sol)
	end
	secouer(sol, 0.6)
end

function liste.liane(modele: any, fin: any, id: any)
	local r = racine(modele)
	if r then
		local p = Pouvoirs.style(id)
		for i = -1, 1 do
			local decale = r.CFrame.RightVector * i * 0.8
			segment(r.Position + decale, fin, 0.5, if i == 0 then p.clair else p.couleur, 0.45)
		end
		eclatDImpact(fin, id, 4)
		son("tir", r.Position)
	end
end

function liste.disparait(centre: any, id: any)
	local p = Pouvoirs.style(id)
	bouffee(centre, "fumee", p.sombre, 30, 3, 1.1, 14)
	bouffee(centre, "etincelle", p.clair, 14, 0.6, 0.8, 18)
	son("esquive", centre)
end
liste.apparait = liste.disparait

function liste.ko(centre: any, id: any)
	eclatDImpact(centre, id, 9)
	onde(centre - HAUT * 2.5, 14, 0.5, Color3.new(1, 1, 1))
	son("explosion", centre)
	secouer(centre, 1.2)
end

function liste.ultime(modele: any, id: any, nom: any, preparation: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	for i = 0, 3 do
		task.delay(i * preparation / 4, function()
			onde(r.Position - HAUT * 2.7, 13, 0.4, p.couleur)
		end)
	end
	sphere(r.Position, 14, 1, preparation, p.couleur, 0.5)
	lumiere(r.Position, p.couleur, 45, preparation + 0.5)
	gravats(r.Position - HAUT * 3, 7, 8)
	chiffre(r.Position + HAUT * 2, string.upper(nom), p.clair, 34)
	secouer(r.Position, 1.4)
end

-- La ville qui se casse ---------------------------------------------------------------

local GRIS = Color3.fromRGB(176, 168, 160)
local debrisMax = if UserInputService.TouchEnabled then 90 else 240
local debrisVivants = 0

function liste.debris(centre: any, force: any, positions: any, tailles: any, couleurs: any, verre: any)
	for i, position in positions do
		if debrisVivants >= debrisMax then
			break
		end
		debrisVivants += 1
		local p = Instance.new("Part")
		p.Size = tailles[i] * 0.88
		p.Color = couleurs[i]
		p.Material = if verre[i] then Enum.Material.Glass else Enum.Material.Concrete
		p.Transparency = if verre[i] then 0.4 else 0
		p.CollisionGroup = "Debris"
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.CFrame = CFrame.new(position)
		p.Parent = dossier
		local ecart = position - centre
		local dir = if ecart.Magnitude > 0.2 then ecart.Unit else hasard:NextUnitVector()
		-- force 0 : effondrement, les morceaux tombent presque droit.
		p.AssemblyLinearVelocity = if force > 0
			then dir * hasard:NextNumber(12, 42) + HAUT * hasard:NextNumber(8, 32)
			else hasard:NextUnitVector() * 5
		p.AssemblyAngularVelocity = hasard:NextUnitVector() * hasard:NextNumber(1, if force > 0 then 9 else 3)
		task.delay(hasard:NextNumber(2.2, 3.8), function()
			debrisVivants -= 1
			disparaitre(p, 0.5, { Size = p.Size * 0.2 })
		end)
	end
	local n = #positions
	if n >= 3 and force > 0 then
		bouffee(centre, "fumee", GRIS, math.min(4 + n // 3, 16), math.clamp(force * 0.45, 1.5, 6), 1.4, force * 1.6)
	end
	son(if verre[1] then "verre" else "mur", centre)
end

function liste.effondrement(a: any, b: any, sol: any)
	local milieu = (a + b) / 2
	local base = Vector3.new(milieu.X, sol + 2, milieu.Z)
	local largeur = math.max(b.X - a.X, b.Z - a.Z)
	secouer(base, 2.5)
	son("explosion", milieu)
	-- La poussière roule au sol quand les étages arrivent en bas.
	for i = 0, 3 do
		task.delay(0.25 + i * 0.2, function()
			bouffee(base, "fumee", GRIS, 26, largeur * 0.32, 2.8, largeur * 1.5)
			onde(base, largeur * 0.9, 0.7, GRIS, 1)
			secouer(base, 1.8)
			son("lourd", base)
		end)
	end
end

function liste.explosionVoiture(centre: any)
	eclatDImpact(centre, "brasier", 9)
	onde(centre - HAUT * 2, 12, 0.4, Color3.fromRGB(255, 170, 80))
	son("explosion", centre)
	secouer(centre, 1.8)
end

function liste.reconstruit(a: any, b: any)
	local taille = b - a
	if taille.Magnitude < 25 then
		return
	end
	-- Un balayage lumineux monte le long du bâtiment.
	local plan = bloc(Vector3.new(taille.X + 1, 0.4, taille.Z + 1), CFrame.new((a.X + b.X) / 2, a.Y, (a.Z + b.Z) / 2), Color3.fromRGB(150, 230, 255))
	plan.Transparency = 0.45
	disparaitre(plan, 1.2, { Position = Vector3.new((a.X + b.X) / 2, b.Y, (a.Z + b.Z) / 2) })
end

-- Énergie et Vide ---------------------------------------------------------------------------

function liste.vague(modele: any, direction: any, portee: any, rayon: any, duree: any, id: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	local couche = CFrame.Angles(0, math.pi / 2, 0) -- l'axe d'un cylindre est X
	local coeur = bloc(Vector3.one, r.CFrame, p.clair, Enum.PartType.Cylinder)
	local gaine = bloc(Vector3.one, r.CFrame, p.couleur, Enum.PartType.Cylinder)
	local tete = bloc(Vector3.one * rayon * 2.4, r.CFrame, p.clair, Enum.PartType.Ball)
	local bouche = bloc(Vector3.one * rayon * 1.5, r.CFrame, p.clair, Enum.PartType.Ball)
	gaine.Transparency = 0.5
	tete.Transparency = 0.1
	son("explosion", r.Position)
	task.spawn(function()
		local debut = os.clock()
		while os.clock() - debut < duree and r.Parent do
			local avance = (os.clock() - debut) / duree
			local depart = r.Position + direction * 3
			local longueur = math.max(portee * math.min(avance / 0.6, 1), 1)
			local bat = 1 + 0.12 * math.sin(os.clock() * 45)
			local place = CFrame.lookAt(depart + direction * longueur / 2, depart + direction * longueur) * couche
			coeur.Size = Vector3.new(longueur, rayon * 1.2 * bat, rayon * 1.2 * bat)
			gaine.Size = Vector3.new(longueur, rayon * 2 * bat, rayon * 2 * bat)
			coeur.CFrame, gaine.CFrame = place, place
			tete.CFrame = CFrame.new(depart + direction * longueur)
			bouche.CFrame = CFrame.new(depart)
			secouer(r.Position, 1.6)
			RunService.RenderStepped:Wait()
		end
		for _, piece in { coeur, gaine } do
			disparaitre(piece, 0.3, { Size = Vector3.new(piece.Size.X, 0.1, 0.1) })
		end
		disparaitre(tete, 0.3, { Size = Vector3.one * rayon * 4 })
		disparaitre(bouche, 0.3)
	end)
end

function liste.sphere(position: any, direction: any, vitesse: any, portee: any, rayon: any, id: any)
	local p = Pouvoirs.style(id)
	local duree = portee / vitesse
	local coeur = bloc(Vector3.one * rayon * 1.5, CFrame.new(position), p.sombre, Enum.PartType.Ball)
	local gaine = bloc(Vector3.one * rayon * 2, CFrame.new(position), p.couleur, Enum.PartType.Ball)
	gaine.Transparency = 0.45
	local l = Instance.new("PointLight")
	l.Color = p.couleur
	l.Range = 50
	l.Brightness = 6
	l.Parent = coeur
	emetteur(gaine, "etincelle", ColorSequence.new(p.clair :: Color3), 2.4, 0.7, 20).Rate = 90
	for _, piece in { coeur, gaine } do
		vers(piece, duree, { Position = position + direction * portee }, Enum.EasingStyle.Linear)
	end
	son("explosion", position)
	task.spawn(function()
		local fin = os.clock() + duree
		while os.clock() < fin do
			local ici = coeur.Position
			foudre(ici, ici + hasard:NextUnitVector() * rayon * 1.7, p, 0.35, 2)
			secouer(ici, 1.8)
			task.wait(0.07)
		end
		eclatDImpact(coeur.Position, id, rayon)
		coeur:Destroy()
		gaine:Destroy()
	end)
end

function liste.puits(centre: any, rayon: any, duree: any, id: any)
	local BLEU = if id == "vide" then Color3.fromRGB(70, 150, 255) else Pouvoirs.style(id).couleur
	local coeur = bloc(Vector3.one, CFrame.new(centre), Color3.fromRGB(210, 235, 255), Enum.PartType.Ball)
	vers(coeur, duree, { Size = Vector3.one * 5 })
	Debris:AddItem(coeur, duree)
	lumiere(centre, BLEU, 40, duree + 0.3)
	son("eclair", centre)
	task.spawn(function()
		local fin = os.clock() + duree
		while os.clock() < fin do
			-- Des traits filent vers le centre.
			for _ = 1, 4 do
				local bord = centre + hasard:NextUnitVector() * rayon
				local trait = bloc(Vector3.new(0.3, 0.3, 5), CFrame.lookAt(bord, centre), BLEU)
				disparaitre(trait, 0.25, { Position = centre })
			end
			sphere(centre, rayon * 1.6, 2, 0.25, BLEU, 0.8)
			task.wait(0.05)
		end
	end)
end

function liste.barriere(modele: any, duree: any, id: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	local b = bloc(Vector3.one * 3, r.CFrame, p.clair, Enum.PartType.Ball)
	b.Material = Enum.Material.ForceField
	vers(b, 0.15, { Size = Vector3.one * 11 })
	onde(r.Position - HAUT * 2.5, 9, 0.35, p.couleur)
	son("bloc", r.Position)
	task.spawn(function()
		local fin = os.clock() + duree
		while os.clock() < fin and r.Parent do
			b.CFrame = r.CFrame
			RunService.RenderStepped:Wait()
		end
		disparaitre(b, 0.2)
	end)
end

-- Nouvelles techniques ----------------------------------------------------------------------

function liste.frappeRafale(modele: any, portee: any, id: any, lourd: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	local devant = r.CFrame * CFrame.new(hasard:NextNumber(-2.5, 2.5), hasard:NextNumber(-1.5, 2.5), -portee * hasard:NextNumber(0.35, 0.8))
	if p.element == "choc" or p.element == "temps" or p.element == "acier" then
		local depart = r.CFrame * CFrame.new(hasard:NextNumber(-1.5, 1.5), hasard:NextNumber(-0.5, 1.5), -1.5)
		local poing = bloc(Vector3.new(1.1, 1.1, 2.4), depart, if p.element == "acier" then p.clair else Color3.fromRGB(240, 196, 160))
		poing.Material = Enum.Material.SmoothPlastic
		disparaitre(poing, 0.16, { CFrame = CFrame.lookAt(devant.Position, devant.Position + r.CFrame.LookVector) })
		if lourd then
			anneau(devant.Position, r.CFrame.LookVector, 2, 10, 0.35, p.clair)
			sphere(devant.Position, 2, 8, 0.25, p.clair, 0.4)
			son("lourd", devant.Position)
			secouer(devant.Position, 1.6)
		elseif p.couleur.R > 0.9 then
			anneau(devant.Position, r.CFrame.LookVector, 0.5, 3, 0.2, p.clair)
		end
	else
		entaille(devant.Position, portee * 0.7, p.clair, p.couleur, 0.22)
		entaille(devant.Position, portee * 0.5, p.clair, p.couleur, 0.18)
	end
	son(if lourd then "lourd" else "coup", devant.Position)
end

function liste.deferlante(depart: any, direction: any, portee: any, rayon: any, ouverture: any, id: any)
	local p = Pouvoirs.style(id)
	son("explosion", depart)
	secouer(depart, 2.2)
	local cote = direction:Cross(HAUT)
	task.spawn(function()
		local avance = rayon * 0.6
		while avance < portee do
			local r = rayon + avance * ouverture
			local centre = depart + direction * avance
			local e = p.element
			if e == "lame" or e == "energie" then
				-- Une entaille verticale géante qui file.
				local lame = bloc(Vector3.new(0.5, r * 3.4, r * 0.9), CFrame.lookAt(centre + HAUT * r, centre + HAUT * r + direction), p.couleur)
				disparaitre(lame, 0.3, { Size = Vector3.new(0.05, r * 4, 0.1) })
				local fil = bloc(Vector3.new(0.7, r * 3.4, 0.4), CFrame.lookAt(centre + HAUT * r + direction * r * 0.45, centre + HAUT * r + direction * r), p.clair)
				disparaitre(fil, 0.25)
			elseif e == "sable" or e == "feu" then
				for _ = 1, 3 do
					local ici = centre + cote * hasard:NextNumber(-r, r)
					bouffee(ici + HAUT * 2, if e == "feu" then "feu" else "fumee", p.couleur, 14, r * 0.5, 1.1, r * 2.2)
					if e == "sable" then
						pic(ici - HAUT * 3, r * hasard:NextNumber(0.8, 1.5), r * 0.5, p.couleur, CFrame.lookAt(Vector3.zero, direction) * CFrame.Angles(-0.4, 0, 0), 0.5, Enum.Material.Sand)
					end
				end
				if e == "feu" then
					sphere(centre + HAUT * r * 0.4, r * 0.8, r * 2, 0.35, p.couleur, 0.35)
				end
			else
				anneau(centre + HAUT * r * 0.3, direction, r * 0.4, r * 1.3, 0.35, p.clair)
				for _ = 1, 3 do -- l'air se fend comme une vitre
					local ici = centre + hasard:NextUnitVector() * r * 0.8
					segment(ici, ici + hasard:NextUnitVector() * r * 0.8, 0.3, p.couleur, 0.4)
				end
			end
			gravats(Vector3.new(centre.X, centre.Y - 3, centre.Z), r * 0.7, 3)
			secouer(centre, 1.6)
			avance += r * 0.9
			task.wait(0.05)
		end
	end)
end

function liste.contre(modele: any, duree: any, id: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	local eclat = Instance.new("Highlight")
	eclat.FillColor = p.couleur
	eclat.FillTransparency = 0.6
	eclat.OutlineColor = p.clair
	eclat.DepthMode = Enum.HighlightDepthMode.Occluded
	eclat.Adornee = modele
	eclat.Parent = dossier
	Debris:AddItem(eclat, duree)
	onde(r.Position - HAUT * 2.6, 6, 0.3, p.couleur)
	son("bloc", r.Position)
end

function liste.riposte(modele: any, fin: any, id: any)
	local r = racine(modele)
	if r then
		local p = Pouvoirs.style(id)
		chiffre(r.Position, "RIPOSTE", p.clair, 32)
		sphere(r.Position, 2, 12, 0.25, p.couleur, 0.3)
		for _ = 1, 4 do
			entaille(r.Position:Lerp(fin, hasard:NextNumber()), 10, p.clair, p.couleur, 0.35)
		end
		son("lourd", r.Position)
		secouer(r.Position, 1.8)
	end
end

-- Aura tant que l'attribut Eveil est là.
local function aura(modele: Model, p: any, duree: number, dense: boolean)
	local r = racine(modele)
	if not r then
		return
	end
	local attache = Instance.new("Attachment")
	attache.Position = Vector3.new(0, -2, 0)
	attache.Parent = r
	local sorte = if p.element == "feu" then "feu" elseif p.element == "ombre" or p.element == "choc" then "fumee" else "etincelle"
	local e = emetteur(attache, sorte, ColorSequence.new(p.couleur, p.clair), if sorte == "etincelle" then 1.2 else 2.4, 0.8, 9)
	e.SpreadAngle = Vector2.new(35, 35)
	e.Rate = if dense then 55 else 28
	local l = Instance.new("PointLight")
	l.Color = p.couleur
	l.Range = if dense then 24 else 14
	l.Brightness = 3
	l.Parent = attache
	task.spawn(function()
		local fin = os.clock() + duree
		task.wait(0.3)
		while os.clock() < fin and r.Parent and modele:GetAttribute("Eveil") do
			if dense then
				if p.element == "foudre" or p.element == "energie" then
					foudre(r.Position - HAUT * 2, r.Position + hasard:NextUnitVector() * 5, p, 0.15, 1)
				end
				onde(r.Position - HAUT * 2.8, 5, 0.4, p.couleur)
			end
			task.wait(0.45)
		end
		attache:Destroy()
	end)
end

function liste.eveil(modele: any, duree: any, id: any)
	local r = racine(modele)
	if r then
		local p = Pouvoirs.style(id)
		sphere(r.Position, 2, 14, 0.4, p.couleur, 0.4)
		onde(r.Position - HAUT * 2.6, 14, 0.5, p.clair)
		son("explosion", r.Position)
		secouer(r.Position, 1.2)
		aura(modele, p, duree, false)
	end
end

function liste.transformation(modele: any, id: any, nom: any, duree: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.style(id)
	-- Une colonne de lumière, trois ondes et le nom crié.
	local colonne = bloc(Vector3.new(140, 7, 7), CFrame.new(r.Position + HAUT * 66) * CFrame.Angles(0, 0, math.pi / 2), p.couleur, Enum.PartType.Cylinder)
	colonne.Transparency = 0.25
	disparaitre(colonne, 1, { Size = Vector3.new(140, 0.3, 0.3) })
	for i = 0, 2 do
		task.delay(i * 0.18, function()
			onde(r.Position - HAUT * 2.7, 24, 0.6, if i == 1 then p.clair else p.couleur, 1.2)
			matiere(r.Position, 8, p)
			secouer(r.Position, 2.2)
		end)
	end
	sphere(r.Position, 18, 3, 0.4, p.clair, 0.4)
	lumiere(r.Position, p.couleur, 60, 1.4)
	gravats(r.Position - HAUT * 3, 10, 14)
	chiffre(r.Position + HAUT * 3, string.upper(nom), p.clair, 42)
	son("explosion", r.Position)
	Postures.jouer(modele, "ultime", 0.4, 0.5)
	aura(modele, p, duree, true)
end

function liste.finTransformation(modele: any, id: any)
	local r = racine(modele)
	if r then
		bouffee(r.Position, "fumee", Pouvoirs.style(id).clair, 16, 2, 1, 10)
		son("esquive", r.Position)
	end
end

function liste.retour(a: any, b: any, id: any)
	local p = Pouvoirs.style(id)
	matiere(a, 6, p)
	matiere(b, 6, p)
	for i = 1, 6 do
		sphere(a:Lerp(b, i / 6), 3, 1, 0.3 + i * 0.05, p.couleur, 0.4)
	end
	son("eclair", b)
end

function liste.temps(centre: any, rayon: any, duree: any, id: any)
	local p = Pouvoirs.style(id)
	son("eclair", centre)
	matiere(centre, 14, p)
	local onde1 = bloc(Vector3.one, CFrame.new(centre), p.couleur, Enum.PartType.Ball)
	onde1.Material = Enum.Material.ForceField
	vers(onde1, 0.5, { Size = Vector3.one * rayon * 2 })
	task.delay(duree, function()
		disparaitre(onde1, 0.4, { Size = Vector3.one })
	end)
	-- Le monde perd ses couleurs pour ceux qui sont pris dedans.
	if (workspace.CurrentCamera.CFrame.Position - centre).Magnitude < rayon + 30 then
		local teinte = Instance.new("ColorCorrectionEffect")
		teinte.Parent = Lighting
		vers(teinte, 0.25, { Saturation = -0.9, Contrast = 0.25 })
		task.delay(duree, function()
			vers(teinte, 0.4, { Saturation = 0, Contrast = 0 })
			Debris:AddItem(teinte, 0.5)
		end)
	end
end

-- Blessures ------------------------------------------------------------------------------------

local PIECES: { [string]: { string } } = {
	BD = { "RightUpperArm", "RightLowerArm", "RightHand", "Right Arm" },
	BG = { "LeftUpperArm", "LeftLowerArm", "LeftHand", "Left Arm" },
	JD = { "RightUpperLeg", "RightLowerLeg", "RightFoot", "Right Leg" },
	JG = { "LeftUpperLeg", "LeftLowerLeg", "LeftFoot", "Left Leg" },
}

function liste.membre(modele: any, membre: any, direction: any)
	local premier: BasePart? = nil
	for _, nom in PIECES[membre] do
		local source = modele:FindFirstChild(nom)
		if source and source:IsA("BasePart") then
			local copie = source:Clone()
			for _, enfant in copie:GetDescendants() do
				if enfant:IsA("JointInstance") or enfant:IsA("Constraint") or enfant:IsA("Attachment") or enfant:IsA("WrapTarget") then
					enfant:Destroy()
				end
			end
			copie.Transparency = 0
			copie.Anchored = false
			copie.CanCollide = true
			copie.CanQuery = false
			copie.CanTouch = false
			copie.CollisionGroup = "Debris"
			copie.CFrame = source.CFrame
			copie.Parent = dossier
			if premier then
				local lien = Instance.new("WeldConstraint")
				lien.Part0 = premier
				lien.Part1 = copie
				lien.Parent = copie
			else
				premier = copie
				copie.AssemblyLinearVelocity = direction * 26 + HAUT * 24 + hasard:NextUnitVector() * 8
				copie.AssemblyAngularVelocity = hasard:NextUnitVector() * 14
			end
			task.delay(7, function()
				disparaitre(copie, 1)
			end)
		end
	end
	local r = racine(modele)
	local centre = if premier then premier.Position elseif r then r.Position else nil
	if not centre then
		return
	end
	gicler(centre, direction, 16, 30)
	tache(centre, 4.5)
	son("lourd", centre)
	secouer(centre, if modele == moi.Character then 2 else 1)
	-- Le membre laisse une traînée tant qu'il vole.
	local vol = premier
	if vol and Reglages.sang then
		task.spawn(function()
			for _ = 1, 8 do
				task.wait(0.12)
				if not vol.Parent then
					return
				end
				tache(vol.Position, hasard:NextNumber(0.6, 1.4))
			end
		end)
	end
end

function liste.repousse(modele: any, _membre: any)
	local r = racine(modele)
	if r then
		sphere(r.Position, 5, 1, 0.4, Color3.fromRGB(150, 255, 190), 0.5)
		bouffee(r.Position, "etincelle", Color3.fromRGB(150, 255, 190), 18, 0.7, 0.8, 10)
		son("bloc", r.Position)
	end
end

function liste.bandage(modele: any, duree: any)
	Postures.jouer(modele, "bandage", 0, duree)
end

-- Ceux qui saignent laissent une piste derrière eux.
task.spawn(function()
	while true do
		task.wait(0.35)
		for _, modele in Postures.combattants() do
			local saigne = modele:GetAttribute("Saigne")
			local r = racine(modele)
			if r and saigne and saigne > 0 then
				tache(r.Position + Vector3.new(hasard:NextNumber(-1, 1), 0, hasard:NextNumber(-1, 1)), 0.5 + saigne * 0.45)
			end
		end
	end
end)

function Effets.jouer(nom: string, ...: any)
	local f = liste[nom]
	if f then
		f(...)
	end
end

-- Concentration : l'énergie remonte du sol, de plus en plus vite ------------------------

type Foyer = { attache: Attachment, particules: ParticleEmitter, lumiere: PointLight, debut: number, prochain: number }
local foyers: { [Model]: Foyer } = {}

local function eteindre(modele: Model, f: Foyer)
	f.particules.Enabled = false
	f.lumiere.Enabled = false
	Debris:AddItem(f.attache, 1)
	foyers[modele] = nil
end

RunService.RenderStepped:Connect(function()
	local t = os.clock()
	for _, modele in Postures.combattants() do
		local r = racine(modele)
		if r and modele:GetAttribute("Concentre") then
			local p = Pouvoirs.style(modele:GetAttribute("Pouvoir") :: any)
			local f = foyers[modele]
			if not f then
				local attache = Instance.new("Attachment")
				attache.Position = Vector3.new(0, -2.6, 0)
				attache.Parent = r
				local e = emetteur(attache, "etincelle", ColorSequence.new(p.clair, p.couleur), 1.1, 0.7, 16)
				e.SpreadAngle = Vector2.new(24, 24)
				e.Rate = 50
				local l = Instance.new("PointLight")
				l.Color = p.couleur
				l.Range = 16
				l.Parent = attache
				f = { attache = attache, particules = e, lumiere = l, debut = t, prochain = t }
				foyers[modele] = f
			end
			local force = math.clamp((t - f.debut) / 2, 0, 1)
			f.particules.Rate = 50 + 90 * force
			f.lumiere.Brightness = 2 + 4 * force + math.sin(t * 30) * 0.6
			if t >= f.prochain then
				f.prochain = t + 0.34 - 0.14 * force
				local sol = r.Position - HAUT * 2.8
				-- Un anneau se resserre, puis des cailloux décollent.
				local cercle = bloc(Vector3.new(0.2, 15, 15), CFrame.new(sol + HAUT * 0.2) * CFrame.Angles(0, 0, math.pi / 2), p.couleur, Enum.PartType.Cylinder)
				cercle.Transparency = 0.75
				vers(cercle, 0.32, { Size = Vector3.new(0.2, 2, 2), Transparency = 0.35 })
				Debris:AddItem(cercle, 0.34)
				for _ = 1, 2 do
					local angle = hasard:NextNumber(0, math.pi * 2)
					local depart = sol + Vector3.new(math.cos(angle), 0, math.sin(angle)) * hasard:NextNumber(2.5, 5)
					local caillou = bloc(Vector3.one * hasard:NextNumber(0.25, 0.6), CFrame.new(depart) * CFrame.Angles(angle, angle * 2, 0), Color3.fromRGB(110, 104, 116))
					caillou.Material = Enum.Material.Slate
					disparaitre(caillou, 0.8, { Position = depart + HAUT * hasard:NextNumber(3, 6) })
				end
				son("concentre", r.Position)
			end
		end
	end
	for modele, f in foyers do
		if not modele.Parent or not modele:GetAttribute("Concentre") then
			eteindre(modele, f)
		end
	end
end)

-- Bouclier visible autour de ceux qui se protègent ------------------------------------

local boucliers: { [Model]: BasePart } = {}
RunService.RenderStepped:Connect(function()
	for _, modele in Postures.combattants() do
		local r = racine(modele)
		if r and modele:GetAttribute("EnGarde") then
			if not boucliers[modele] then
				local b = bloc(Vector3.one * 8, r.CFrame, Color3.fromRGB(150, 200, 255), Enum.PartType.Ball)
				b.Material = Enum.Material.ForceField
				boucliers[modele] = b
			end
			boucliers[modele].CFrame = r.CFrame
		end
	end
	for modele, b in boucliers do
		if not modele.Parent or not modele:GetAttribute("EnGarde") then
			b:Destroy()
			boucliers[modele] = nil
		end
	end
end)

return Effets
