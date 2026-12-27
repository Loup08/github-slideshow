-- Fabrique carte.rbxm : lune run outils/carte.luau
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local Instance, CFrame, Vector3, Color3, Enum = roblox.Instance, roblox.CFrame, roblox.Vector3, roblox.Color3, roblox.Enum

-- Hasard à graine fixe : la même carte à chaque fabrication.
local graine = 7
local function alea(a: number, b: number): number
	graine = (graine * 16807) % 2147483647
	return a + (b - a) * (graine / 2147483647)
end

local function dossier(nom, parent)
	local d = Instance.new("Folder")
	d.Name = nom
	d.Parent = parent
	return d
end

local PIERRE = Color3.fromRGB(150, 138, 152)
local PIERRE_SOMBRE = Color3.fromRGB(92, 82, 104)
local ROCHE = Color3.fromRGB(86, 70, 84)
local LAQUE = Color3.fromRGB(190, 44, 40)
local NOIR = Color3.fromRGB(38, 30, 42)
local BOIS = Color3.fromRGB(86, 56, 48)
local ROSE = Color3.fromRGB(255, 170, 200)
local ROSE_PALE = Color3.fromRGB(255, 206, 222)
local LUEUR = Color3.fromRGB(255, 190, 110)

local function bloc(parent, nom, taille, cadre, couleur, matiere, forme)
	local p = Instance.new("Part")
	p.Name = nom
	p.Anchored = true
	p.Size = taille
	p.CFrame = cadre
	p.Color = couleur
	p.Material = matiere or Enum.Material.Slate
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	if forme then
		p.Shape = forme
	end
	p.Parent = parent
	return p
end

local function cylindre(parent, nom, rayon, hauteur, position, couleur, matiere)
	return bloc(parent, nom, Vector3.new(hauteur, rayon * 2, rayon * 2), CFrame.new(position) * CFrame.Angles(0, 0, math.pi / 2), couleur, matiere, Enum.PartType.Cylinder)
end

local carte = dossier("Carte")
local R = 92

-- Île -----------------------------------------------------------------------------
local ile = dossier("Ile", carte)
cylindre(ile, "Sol", R, 6, Vector3.new(0, -3, 0), PIERRE, Enum.Material.Slate)
cylindre(ile, "Bordure", R + 2.5, 5, Vector3.new(0, -3.6, 0), PIERRE_SOMBRE, Enum.Material.Rock)
-- Anneaux gravés, à fleur de sol.
cylindre(ile, "Anneau", 52, 0.1, Vector3.new(0, 0.02, 0), PIERRE_SOMBRE, Enum.Material.Slate)
cylindre(ile, "Anneau", 50, 0.1, Vector3.new(0, 0.05, 0), PIERRE, Enum.Material.Slate)
cylindre(ile, "Anneau", 24, 0.1, Vector3.new(0, 0.08, 0), NOIR, Enum.Material.Slate)
cylindre(ile, "Anneau", 22.5, 0.1, Vector3.new(0, 0.11, 0), Color3.fromRGB(176, 160, 172), Enum.Material.Marble)
for i = 0, 7 do
	local a = i * math.pi / 4
	bloc(ile, "Rayon", Vector3.new(24, 0.1, 1.4), CFrame.Angles(0, a, 0) * CFrame.new(37, 0.07, 0), PIERRE_SOMBRE, Enum.Material.Slate)
end
-- Dessous de l'île : roches en couches de plus en plus étroites.
for etage = 1, 5 do
	local rayon = R * (1 - etage * 0.165)
	for i = 1, 9 - etage do
		local a = i / (9 - etage) * math.pi * 2 + etage
		local t = rayon * alea(0.75, 1.05)
		bloc(ile, "Roche", Vector3.new(t, 22, t), CFrame.new(math.cos(a) * rayon * 0.52, -9 - etage * 13, math.sin(a) * rayon * 0.52) * CFrame.Angles(alea(-0.08, 0.08), alea(0, 3), alea(-0.08, 0.08)), ROCHE, Enum.Material.Rock)
	end
end

-- Estrades --------------------------------------------------------------------------
local decor = dossier("Decor", carte)
for i = 0, 3 do
	local a = i * math.pi / 2 + math.pi / 4
	local x, z = math.cos(a) * 56, math.sin(a) * 56
	cylindre(decor, "Estrade", 13, 2, Vector3.new(x, 1, z), PIERRE_SOMBRE, Enum.Material.Slate)
	cylindre(decor, "Estrade", 11, 2, Vector3.new(x, 3, z), PIERRE, Enum.Material.Slate)
end

-- Portiques aux quatre points cardinaux ------------------------------------------------
for i = 0, 3 do
	local base = CFrame.Angles(0, i * math.pi / 2, 0) * CFrame.new(0, 0, -82)
	for cote = -1, 1, 2 do
		bloc(decor, "Socle", Vector3.new(5, 2.4, 5), base * CFrame.new(cote * 12, 1.2, 0), NOIR, Enum.Material.Slate)
		cylindre(decor, "Pilier", 1.6, 24, Vector3.new(0, 0, 0), LAQUE, Enum.Material.SmoothPlastic).CFrame = base * CFrame.new(cote * 12, 14, 0) * CFrame.Angles(0, 0, math.pi / 2)
		local bout = base * CFrame.new(cote * 19, 28.1, 0) * CFrame.Angles(0, 0, cote * 0.2)
		bloc(decor, "Toit", Vector3.new(7, 1.8, 4.6), bout, NOIR, Enum.Material.SmoothPlastic)
	end
	bloc(decor, "Traverse", Vector3.new(30, 2, 2.4), base * CFrame.new(0, 20, 0), LAQUE, Enum.Material.SmoothPlastic)
	bloc(decor, "Traverse", Vector3.new(34, 2.2, 3), base * CFrame.new(0, 25.5, 0), LAQUE, Enum.Material.SmoothPlastic)
	bloc(decor, "Toit", Vector3.new(32, 1.8, 4.6), base * CFrame.new(0, 27.4, 0), NOIR, Enum.Material.SmoothPlastic)
	bloc(decor, "Plaque", Vector3.new(3.4, 4, 1), base * CFrame.new(0, 22.8, 0), NOIR, Enum.Material.SmoothPlastic)
	bloc(decor, "Signe", Vector3.new(1.4, 1.4, 1.2), base * CFrame.new(0, 22.8, 0) * CFrame.Angles(0, 0, math.pi / 4), LUEUR, Enum.Material.Neon)
end

-- Lanternes -----------------------------------------------------------------------------
for i = 0, 11 do
	local a = i * math.pi / 6 + math.pi / 12
	local base = CFrame.Angles(0, a, 0) * CFrame.new(0, 0, -84)
	bloc(decor, "Lanterne", Vector3.new(2.6, 1, 2.6), base * CFrame.new(0, 0.5, 0), PIERRE_SOMBRE)
	bloc(decor, "Lanterne", Vector3.new(1.2, 4, 1.2), base * CFrame.new(0, 3, 0), PIERRE_SOMBRE)
	bloc(decor, "Lanterne", Vector3.new(2.8, 0.6, 2.8), base * CFrame.new(0, 5.3, 0), PIERRE_SOMBRE)
	local feu = bloc(decor, "Flamme", Vector3.new(1.9, 2, 1.9), base * CFrame.new(0, 6.6, 0), LUEUR, Enum.Material.Neon)
	bloc(decor, "Lanterne", Vector3.new(3.8, 0.7, 3.8), base * CFrame.new(0, 7.95, 0), NOIR)
	bloc(decor, "Lanterne", Vector3.new(2, 0.8, 2), base * CFrame.new(0, 8.7, 0), NOIR)
	local lumiere = Instance.new("PointLight")
	lumiere.Color = LUEUR
	lumiere.Range = 26
	lumiere.Brightness = 1.6
	lumiere.Parent = feu
end

-- Cerisiers ------------------------------------------------------------------------------
local function cerisier(parent, x, y, z, e)
	local tourne = CFrame.new(x, y, z) * CFrame.Angles(0, alea(0, 6), 0)
	bloc(parent, "Tronc", Vector3.new(2.2 * e, 9 * e, 2.2 * e), tourne * CFrame.new(0, 4 * e, 0) * CFrame.Angles(0, 0, 0.14), BOIS, Enum.Material.Wood)
	bloc(parent, "Branche", Vector3.new(1.3 * e, 7 * e, 1.3 * e), tourne * CFrame.new(-2.4 * e, 9.6 * e, 0) * CFrame.Angles(0, 0, 0.7), BOIS, Enum.Material.Wood)
	bloc(parent, "Branche", Vector3.new(1.2 * e, 6 * e, 1.2 * e), tourne * CFrame.new(1.4 * e, 9.6 * e, 0.6 * e) * CFrame.Angles(0.4, 0, -0.6), BOIS, Enum.Material.Wood)
	local touffes = { { 0, 14, 0, 9 }, { -5.4, 12.4, 1, 7.5 }, { 4.8, 12.6, 1.6, 7.5 }, { -1.6, 13, -4.6, 7 }, { 1.4, 12.2, 5, 6.5 }, { -3, 16.4, 1.6, 6 }, { 3, 16, -1.8, 6 } }
	for i, t in touffes do
		local boule = bloc(parent, "Fleurs", Vector3.new(t[4], t[4], t[4]) * e, tourne * CFrame.new(t[1] * e, t[2] * e, t[3] * e), i % 2 == 0 and ROSE or ROSE_PALE, Enum.Material.Grass, Enum.PartType.Ball)
		boule.CanCollide = false
	end
	return tourne
end
for i = 0, 3 do
	local a = i * math.pi / 2 + math.pi / 4
	local tourne = cerisier(decor, math.cos(a) * 56, 4, math.sin(a) * 56, 1.15)
	-- Pétales qui tombent.
	local source = bloc(decor, "Petales", Vector3.new(16, 1, 16), tourne * CFrame.new(0, 14, 0), ROSE)
	source.Transparency = 1
	source.CanCollide = false
	source.CanQuery = false
	source.CanTouch = false
	local e = Instance.new("ParticleEmitter")
	e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	e.Color = roblox.ColorSequence.new(ROSE)
	e.Size = roblox.NumberSequence.new(0.35)
	e.Lifetime = roblox.NumberRange.new(6, 9)
	e.Speed = roblox.NumberRange.new(1, 3)
	e.Rate = 7
	e.Acceleration = Vector3.new(1.2, -1.2, 0.6)
	e.EmissionDirection = Enum.NormalId.Bottom
	e.SpreadAngle = roblox.Vector2.new(60, 60)
	e.RotSpeed = roblox.NumberRange.new(-90, 90)
	e.Parent = source
end

-- Colonnes brisées : de quoi se mettre à couvert --------------------------------------------
for i = 0, 7 do
	local a = i * math.pi / 4 + math.pi / 8
	local d = i % 2 == 0 and 36 or 70
	local h = alea(5, 13)
	local x, z = math.cos(a) * d, math.sin(a) * d
	bloc(decor, "Colonne", Vector3.new(5.4, 1.4, 5.4), CFrame.new(x, 0.7, z) * CFrame.Angles(0, a, 0), PIERRE_SOMBRE)
	cylindre(decor, "Colonne", 2, h, Vector3.new(x, 1.4 + h / 2, z), PIERRE, Enum.Material.Marble)
	bloc(decor, "Colonne", Vector3.new(3.4, 1.6, 3.2), CFrame.new(x, 1.2 + h, z) * CFrame.Angles(alea(-0.3, 0.3), a, alea(-0.3, 0.3)), PIERRE, Enum.Material.Marble)
end

-- Îlots flottants au loin ----------------------------------------------------------------------
for i = 1, 12 do
	local a = i / 12 * math.pi * 2 + alea(-0.2, 0.2)
	local d = alea(170, 330)
	local t = alea(16, 42)
	local y = alea(-40, 60)
	local x, z = math.cos(a) * d, math.sin(a) * d
	cylindre(decor, "Ilot", t / 2, 4, Vector3.new(x, y, z), Color3.fromRGB(112, 128, 96), Enum.Material.Grass)
	for k = 1, 3 do
		local l = t * (0.86 - k * 0.2)
		bloc(decor, "Ilot", Vector3.new(l, t * 0.36, l), CFrame.new(x, y - k * t * 0.26, z) * CFrame.Angles(alea(-0.2, 0.2), alea(0, 3), alea(-0.2, 0.2)), ROCHE, Enum.Material.Rock)
	end
	if i % 2 == 0 then
		cerisier(decor, x, y + 2, z, t / 26)
	end
end

-- Points d'apparition dans l'arène -----------------------------------------------------------------
local apparitions = dossier("Apparitions", carte)
for i = 0, 7 do
	local a = i * math.pi / 4
	local p = bloc(apparitions, "Point" .. (i + 1), Vector3.new(4, 1, 4), CFrame.new(math.cos(a) * 66, 0.5, math.sin(a) * 66), LUEUR)
	p.Transparency = 1
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
end

-- Plateforme d'attente, loin de l'arène, pendant que le menu est ouvert --------------------------------
local attente = dossier("Attente", carte)
bloc(attente, "Sol", Vector3.new(60, 4, 60), CFrame.new(1500, -2, 0), PIERRE)
local depart = Instance.new("SpawnLocation")
depart.Name = "Depart"
depart.Anchored = true
depart.Size = Vector3.new(30, 1, 30)
depart.CFrame = CFrame.new(1500, 0.5, 0)
depart.Color = PIERRE_SOMBRE
depart.Material = Enum.Material.Slate
depart.Neutral = true
depart.Duration = 0
depart.Parent = attente

fs.writeFile("carte.rbxm", roblox.serializeModel({ carte }))
print("carte.rbxm : " .. #carte:GetDescendants() .. " objets")
