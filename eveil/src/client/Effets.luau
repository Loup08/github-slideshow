--!strict
-- Tout ce qui brille, explose ou fait du bruit. Purement visuel : aucun dégât ici.
local Debris = game:GetService("Debris")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Pouvoirs = require(ReplicatedStorage:WaitForChild("Partage"):WaitForChild("Pouvoirs")) :: any
local Postures = require(script.Parent:WaitForChild("Postures")) :: any

local moi = Players.LocalPlayer
local hasard = Random.new()
local HAUT = Vector3.new(0, 1, 0)

local dossier = Instance.new("Folder")
dossier.Name = "Effets"
dossier.Parent = workspace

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

local function pic(sol: Vector3, hauteur: number, largeur: number, couleur: Color3, incline: CFrame, tenue: number)
	local base = CFrame.new(sol) * incline
	-- Deux coins dos à dos forment une pointe.
	for cote = 0, 1 do
		local p = Instance.new("WedgePart")
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.Material = Enum.Material.Glass
		p.Transparency = 0.15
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
	mur = { "collide.wav", 0.8, 0.6 },
	verre = { "collide.wav", 2.2, 0.5 },
	tir = { "Rocket shot.wav", 1.4, 0.4 },
	eclair = { "electronicpingshort.wav", 0.5, 0.6 },
	esquive = { "swordlunge.wav", 0.7, 0.35 },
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

-- Outils ---------------------------------------------------------------------------

local function racine(modele: any): BasePart?
	return if modele and modele.Parent then modele:FindFirstChild("HumanoidRootPart") else nil
end

local function eclatDImpact(centre: Vector3, id: string, rayon: number)
	local p = Pouvoirs.liste[id]
	sphere(centre, rayon * 0.4, rayon * 1.7, 0.35, p.couleur, 0.3)
	sphere(centre, rayon * 0.3, rayon, 0.22, p.clair, 0)
	lumiere(centre, p.couleur, rayon * 3.5, 0.45)
	if id == "brasier" then
		bouffee(centre, "feu", p.couleur, 26, rayon * 0.45, 0.8, rayon * 3)
		bouffee(centre, "fumee", Color3.fromRGB(70, 55, 60), 10, rayon * 0.35, 1.3, rayon * 1.5)
	elseif id == "foudre" then
		for _ = 1, 5 do
			foudre(centre, centre + hasard:NextUnitVector() * rayon, p, 0.18, 1)
		end
	elseif id == "ombre" then
		bouffee(centre, "fumee", p.sombre, 18, rayon * 0.4, 1, rayon * 2)
		bouffee(centre, "etincelle", p.clair, 14, 0.7, 0.7, rayon * 4)
	elseif id == "energie" or id == "vide" then
		bouffee(centre, "etincelle", p.couleur, 30, 1, 0.8, rayon * 4)
		for _ = 1, 7 do
			local d = hasard:NextUnitVector()
			segment(centre + d * rayon * 0.4, centre + d * rayon * 1.3, 0.35, p.clair, 0.3)
		end
	else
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
RunService.RenderStepped:Connect(function(dt)
	for id, tir in tirs do
		tir.reste -= tir.vitesse * dt
		tir.position += tir.direction * tir.vitesse * dt
		tir.piece.CFrame = CFrame.lookAt(tir.position, tir.position + tir.direction) * CFrame.Angles(0, 0, os.clock() * 12)
		if tir.reste < -15 then -- l'annonce de fin s'est perdue
			tir.piece:Destroy()
			tirs[id] = nil
		end
	end
end)

-- Effets demandés par le serveur ----------------------------------------------------

local liste: { [string]: (...any) -> () } = {}

function liste.posture(modele: any, nom: any, preparation: any)
	-- Nos propres coups sont déjà joués localement, sans attendre le serveur.
	if modele == moi.Character and string.sub(nom, 1, 4) == "coup" then
		return
	end
	Effets.posture(modele, nom, preparation)
end

function Effets.posture(modele: Model, nom: string, preparation: number?)
	local r = racine(modele)
	if not r then
		return
	end
	Postures.jouer(modele, nom, preparation)
	if string.sub(nom, 1, 4) == "coup" then
		son("coup", r.Position)
		local c = r.CFrame * CFrame.new(0, 0.5, -3.2)
		local traine = bloc(Vector3.new(4.5, 0.15, 0.7), c * CFrame.Angles(0, 0, hasard:NextNumber(-0.7, 0.7)), Color3.new(1, 1, 1))
		traine.Transparency = 0.5
		disparaitre(traine, 0.16, { Size = Vector3.new(7, 0.05, 0.1) })
	end
end

function liste.touche(modele: any, degats: any, id: any, fort: any, auteur: any)
	local r = racine(modele)
	if not r then
		return
	end
	local p = Pouvoirs.liste[id]
	local centre = r.Position
	if degats >= 3 then
		Postures.jouer(modele, "touche")
	end
	sphere(centre, 1, if fort then 7 else 4, 0.18, Color3.new(1, 1, 1), 0.1)
	for _ = 1, if fort then 9 else 5 do
		local d = hasard:NextUnitVector()
		segment(centre + d, centre + d * hasard:NextNumber(3, if fort then 8 else 5), 0.18, p.clair, 0.2)
	end
	son(if fort then "lourd" else "touche", centre)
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
	Postures.jouer(modele, "esquive")
	son("esquive", r.Position)
	task.spawn(function()
		for _ = 1, 5 do
			local ici = racine(modele)
			if not ici then
				return
			end
			local ombre = bloc(Vector3.new(2, 5, 1), ici.CFrame, Pouvoirs.liste[id].couleur)
			ombre.Transparency = 0.55
			disparaitre(ombre, 0.3, { Size = Vector3.new(0.4, 4, 0.2) })
			task.wait(0.04)
		end
	end)
end

function liste.tir(numero: any, position: any, direction: any, vitesse: any, portee: any, id: any, lame: any)
	local p = Pouvoirs.liste[id]
	local piece: Part
	if lame then
		piece = bloc(Vector3.new(4.5, 0.25, 1.2), CFrame.new(position), p.couleur)
	elseif id == "givre" then
		piece = bloc(Vector3.new(0.9, 0.9, 6), CFrame.new(position), p.clair)
	else
		piece = bloc(Vector3.one * 3, CFrame.new(position), if id == "vide" then Color3.fromRGB(255, 60, 70) else p.clair, Enum.PartType.Ball)
	end
	local sorte = if id == "brasier" then "feu" elseif id == "ombre" then "fumee" else "etincelle"
	local traine = emetteur(piece, sorte, ColorSequence.new(p.couleur, p.sombre), if lame then 1.4 else 2.6, 0.5, 4)
	traine.Rate = 70
	local l = Instance.new("PointLight")
	l.Color = p.couleur
	l.Range = 18
	l.Brightness = 4
	l.Parent = piece
	tirs[numero] = { piece = piece, position = position, direction = direction, vitesse = vitesse, reste = portee }
	son("tir", position)
end

function liste.finTir(numero: any, position: any, rayon: any, id: any)
	local tir = tirs[numero]
	if tir then
		tir.piece:Destroy()
		tirs[numero] = nil
	end
	eclatDImpact(position, id, math.max(rayon, 4))
	son("explosion", position)
	secouer(position, rayon * 0.12)
end

function liste.eclair(a: any, b: any, id: any)
	local p = Pouvoirs.liste[id]
	foudre(a, b, p, 0.5, 1.6)
	foudre(a, b, p, 0.25, 3)
	eclatDImpact(b, id, 5)
	son("eclair", a)
	secouer(b, 0.8)
end

-- Avertissement au sol avant une frappe.
function liste.annonce(centre: any, rayon: any, delai: any, id: any, ultime: any)
	local p = Pouvoirs.liste[id]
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
	local p = Pouvoirs.liste[id]
	local grand = ultime and not repete
	onde(centre, rayon * 1.1, if grand then 0.8 else 0.4, p.couleur, if grand then 3 else 0.6)
	if id == "brasier" then
		local colonne = bloc(Vector3.new(6, rayon * 1.2, rayon * 1.2), CFrame.new(centre) * CFrame.Angles(0, 0, math.pi / 2), p.couleur, Enum.PartType.Cylinder)
		colonne.Transparency = 0.2
		local haut = rayon * 3.2
		disparaitre(colonne, 0.6, { Size = Vector3.new(haut, 1, 1), Position = centre + HAUT * haut / 2 })
		bouffee(centre + HAUT * 3, "feu", p.couleur, 45, rayon * 0.4, 1.1, rayon * 3.5)
		bouffee(centre + HAUT * 3, "fumee", Color3.fromRGB(60, 45, 50), 18, rayon * 0.4, 1.8, rayon * 2)
	elseif id == "foudre" then
		for _ = 1, if repete and ultime then 3 else 4 do
			local a, d = hasard:NextNumber(0, math.pi * 2), rayon * math.sqrt(hasard:NextNumber())
			local sol = centre + Vector3.new(math.cos(a) * d, 0, math.sin(a) * d)
			foudre(sol + Vector3.new(hasard:NextNumber(-8, 8), if ultime then 90 else 16, hasard:NextNumber(-8, 8)), sol, p, if ultime then 0.8 else 0.3, if ultime then 5 else 1.5)
			sphere(sol, 1, 7, 0.25, p.clair, 0.2)
		end
		son("eclair", centre)
	elseif id == "ombre" then
		bouffee(centre + HAUT * 2, "fumee", p.sombre, 24, rayon * 0.22, 1.1, rayon * 1.6)
		for _ = 1, 6 do
			local a, d = hasard:NextNumber(0, math.pi * 2), rayon * math.sqrt(hasard:NextNumber())
			local sol = centre + Vector3.new(math.cos(a) * d, 0, math.sin(a) * d)
			segment(sol, sol + Vector3.new(hasard:NextNumber(-3, 3), hasard:NextNumber(6, 13), hasard:NextNumber(-3, 3)), 0.6, p.couleur, 0.4)
		end
	elseif id == "energie" or id == "vide" then
		sphere(centre + HAUT * 2, rayon * 0.4, rayon * 2, 0.45, p.couleur, 0.35)
		sphere(centre + HAUT * 2, rayon * 0.3, rayon * 1.4, 0.3, p.clair, 0.1)
		bouffee(centre + HAUT * 2, "etincelle", p.clair, 40, 1, 0.9, rayon * 4)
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
	local p = Pouvoirs.liste[id]
	local dome = bloc(Vector3.one, CFrame.new(r.Position), if id == "ombre" then p.sombre else p.couleur, Enum.PartType.Ball)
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
	local p = Pouvoirs.liste[id]
	Postures.jouer(modele, "charge")
	son("tir", r.Position)
	local attache = Instance.new("Attachment")
	attache.Parent = r
	emetteur(attache, "feu", ColorSequence.new(p.couleur :: Color3), 4, 0.6, 8).Rate = 160
	Debris:AddItem(attache, duree + 0.6)
	task.spawn(function()
		local fin = os.clock() + duree
		while os.clock() < fin and r.Parent do
			sphere(r.Position, 5, 2, 0.3, p.couleur, 0.4)
			task.wait(0.04)
		end
		for _, e in attache:GetChildren() do
			(e :: ParticleEmitter).Enabled = false
		end
	end)
end

function liste.clignement(a: any, b: any, id: any)
	local p = Pouvoirs.liste[id]
	foudre(a, b, p, 0.4, 2)
	sphere(a, 5, 0.5, 0.25, p.clair, 0.1)
	sphere(b, 1, 8, 0.25, p.couleur, 0.3)
	son("eclair", b)
end

function liste.pic(sol: any, direction: any, rang: any, id: any)
	local p = Pouvoirs.liste[id]
	local cote = direction:Cross(HAUT)
	local penche = CFrame.lookAt(Vector3.zero, direction) * CFrame.Angles(-0.35, 0, 0)
	pic(sol, 4.5 + rang * 0.7, 3, p.couleur, penche, 0.9)
	pic(sol + cote * 2.2, 3 + rang * 0.4, 2, p.clair, penche * CFrame.Angles(0, 0, -0.3), 0.9)
	pic(sol - cote * 2.2, 3 + rang * 0.4, 2, p.clair, penche * CFrame.Angles(0, 0, 0.3), 0.9)
	bouffee(sol + HAUT, "etincelle", p.clair, 6, 0.7, 0.6, 14)
	if rang % 2 == 1 then
		son("lourd", sol)
	end
	secouer(sol, 0.6)
end

function liste.liane(modele: any, fin: any, id: any)
	local r = racine(modele)
	if r then
		local p = Pouvoirs.liste[id]
		for i = -1, 1 do
			local decale = r.CFrame.RightVector * i * 0.8
			segment(r.Position + decale, fin, 0.5, if i == 0 then p.clair else p.couleur, 0.45)
		end
		eclatDImpact(fin, id, 4)
		son("tir", r.Position)
	end
end

function liste.disparait(centre: any, id: any)
	local p = Pouvoirs.liste[id]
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
	local p = Pouvoirs.liste[id]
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
	local p = Pouvoirs.liste[id]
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
	local p = Pouvoirs.liste[id]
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

function liste.puits(centre: any, rayon: any, duree: any, _id: any)
	local BLEU = Color3.fromRGB(70, 150, 255)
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
	local p = Pouvoirs.liste[id]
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

function Effets.jouer(nom: string, ...: any)
	local f = liste[nom]
	if f then
		f(...)
	end
end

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
