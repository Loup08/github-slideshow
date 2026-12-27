-- Fabrique carte.rbxm : lune run outils/carte.luau
-- Une petite ville arrachée au sol, qui flotte. Tout ce qui est dans Carte/Ville se casse :
-- un dossier par bâtiment ou objet, uniquement des blocs droits (jamais tournés en biais).
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local Instance, CFrame, Vector3, Color3, Enum = roblox.Instance, roblox.CFrame, roblox.Vector3, roblox.Color3, roblox.Enum
local M = Enum.Material

-- Hasard à graine fixe : la même ville à chaque fabrication.
local graine = 11
local function alea(a: number, b: number): number
	graine = (graine * 16807) % 2147483647
	return a + (b - a) * (graine / 2147483647)
end
local function rgb(r, g, b) return Color3.fromRGB(r, g, b) end

local function dossier(nom, parent)
	local d = Instance.new("Folder")
	d.Name = nom
	d.Parent = parent
	return d
end

local function bloc(parent, nom, taille, cadre, couleur, matiere)
	local p = Instance.new("Part")
	p.Name = nom
	p.Anchored = true
	p.Size = taille
	p.CFrame = cadre
	p.Color = couleur
	p.Material = matiere or M.Concrete
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

local carte = dossier("Carte")
local ville = dossier("Ville", carte)
local COTE = 220 -- largeur de l'île
local ETAGE = 12
local TROTTOIR = 0.5

local function groupe(nom, genre)
	local d = dossier(nom, ville)
	d:SetAttribute("Genre", genre)
	return d
end

-- Pose un bloc par ses bords : plus sûr que par son centre pour que tout se touche.
local function poser(parent, nom, x0, y0, z0, x1, y1, z1, couleur, matiere)
	return bloc(parent, nom, Vector3.new(x1 - x0, y1 - y0, z1 - z0), CFrame.new((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), couleur, matiere)
end

-- Île ------------------------------------------------------------------------------
local ile = dossier("Ile", carte)
local D = COTE / 2
poser(ile, "Chaussee", -D, -4, -D, D, 0, D, rgb(62, 64, 72), M.Asphalt)
poser(ile, "Terre", -D + 1, -9, -D + 1, D - 1, -4, D - 1, rgb(112, 80, 60), M.Ground)
for couche = 1, 5 do
	local demi = D * (1 - couche * 0.17)
	local n = 6 - couche
	for i = 1, n do
		for j = 1, n do
			local x = -demi + (i - 0.5) * 2 * demi / n
			local z = -demi + (j - 0.5) * 2 * demi / n
			local t = 2 * demi / n * alea(0.9, 1.15)
			bloc(ile, "Roche", Vector3.new(t, 20, t), CFrame.new(x, -13 - couche * 12, z) * CFrame.Angles(alea(-0.07, 0.07), alea(0, 3), alea(-0.07, 0.07)), rgb(92, 76, 72), M.Rock)
		end
	end
end
-- Marquage au sol
local function marque(x0, z0, x1, z1)
	local p = poser(ile, "Marquage", x0, 0, z0, x1, 0.06, z1, rgb(236, 234, 224), M.SmoothPlastic)
	p.CanCollide = false
	p.CanQuery = false
end
for _, rue in { -38, 38 } do
	for t = -100, 96, 12 do
		if math.abs(math.abs(t + 3) - 38) > 20 then
			marque(rue - 0.4, t, rue + 0.4, t + 6)
			marque(t, rue - 0.4, t + 6, rue + 0.4)
		end
	end
	-- Passages piétons autour de chaque carrefour
	for _, croix in { -38, 38 } do
		for k = -4, 4 do
			for _, bord in { -17, 14 } do
				marque(rue + k * 2.6 - 0.8, croix + bord, rue + k * 2.6 + 0.8, croix + bord + 3)
				marque(croix + bord, rue + k * 2.6 - 0.8, croix + bord + 3, rue + k * 2.6 + 0.8)
			end
		end
	end
end

-- Trottoirs : un carré de 50 par pâté de maisons, coupé en quatre dalles.
local CENTRES = { -76, 0, 76 }
for i, cx in CENTRES do
	for j, cz in CENTRES do
		local g = groupe("Trottoir" .. i .. j, "sol")
		for _, dx in { -25, 0 } do
			for _, dz in { -25, 0 } do
				poser(g, "Dalle", cx + dx, 0, cz + dz, cx + dx + 25, TROTTOIR, cz + dz + 25, rgb(176, 174, 178), M.Pavement)
			end
		end
	end
end

-- Bâtiments --------------------------------------------------------------------------
type Style = { mur: any, bande: any, vitre: any, matiere: any, enseigne: any?, toit: any? }

local numero = 0
-- l × p au sol (multiples de 8), n étages. L'escalier intérieur mène jusqu'au toit.
local function batiment(cx, cz, l, p, n, style, porte)
	numero += 1
	local g = groupe("Immeuble" .. numero, "batiment")
	g:SetAttribute("HauteurEtage", ETAGE)
	local x0, x1, z0, z1 = cx - l / 2, cx + l / 2, cz - p / 2, cz + p / 2
	local base = TROTTOIR
	-- Cage d'escalier : 5 de large contre le mur est, 19 de long.
	local ex0, ex1 = x1 - 7, x1 - 2
	local ez0 = cz - 9.5
	local ez1 = ez0 + 19

	for e = 0, n - 1 do
		local y = base + e * ETAGE
		local commerce = e == 0
		local bas = if commerce then 1.5 else 3 -- hauteur de l'allège
		local haut = if commerce then 8.5 else 8 -- bas du linteau

		-- Une façade : a0 → a1 le long du mur, b0 → b1 dans son épaisseur.
		local function facade(a0, a1, b0, b1, surX, ouverture)
			local function mur(nom, u0, v0, u1, v1, retrait, couleur, matiere)
				local c0, c1 = b0 + retrait, b1 - retrait
				if surX then
					return poser(g, nom, u0, y + v0, c0, u1, y + v1, c1, couleur, matiere)
				end
				return poser(g, nom, c0, y + v0, u0, c1, y + v1, u1, couleur, matiere)
			end
			mur("Linteau", a0, haut, a1, ETAGE - 1, 0, style.bande, style.matiere)
			local modules = math.floor((a1 - a0) / 8 + 0.5)
			local pas = (a1 - a0) / modules
			local milieu = if ouverture then math.ceil(modules / 2) else 0
			for m = 1, modules do
				local u0, u1 = a0 + (m - 1) * pas, a0 + m * pas
				mur("Poteau", u0, 0, u0 + 1, haut, 0, style.mur, style.matiere)
				if m == modules then
					mur("Poteau", u1 - 1, 0, u1, haut, 0, style.mur, style.matiere)
				end
				local fin = if m == modules then u1 - 1 else u1
				if m ~= milieu then
					mur("Allege", u0 + 1, 0, fin, bas, 0, style.bande, style.matiere)
					local v = mur("Vitre", u0 + 1, bas, fin, haut, 0.3, style.vitre, M.Glass)
					v.Transparency = 0.35
				end
			end
		end
		facade(x0, x1, z0, z0 + 1, true, commerce and porte == "nord")
		facade(x0, x1, z1 - 1, z1, true, commerce and porte == "sud")
		facade(z0 + 1, z1 - 1, x0, x0 + 1, false, commerce and porte == "ouest")
		facade(z0 + 1, z1 - 1, x1 - 1, x1, false, commerce and porte == "est")

		-- Plafond percé pour l'escalier.
		local d0, d1 = y + ETAGE - 1, y + ETAGE
		local teinte = if e == n - 1 then style.toit or rgb(120, 118, 124) else rgb(196, 190, 182)
		poser(g, "Dalle", x0, d0, z0, ex0, d1, z1, teinte, M.Concrete)
		poser(g, "Dalle", ex0, d0, z0, x1, d1, ez0, teinte, M.Concrete)
		poser(g, "Dalle", ex0, d0, ez1, x1, d1, z1, teinte, M.Concrete)
		poser(g, "Dalle", ex1, d0, ez0, x1, d1, ez1, teinte, M.Concrete)
		for k = 1, 6 do
			poser(g, "Marche", ex0, y + (k - 1) * 2, ez0 + (k - 1) * 3, ex1, y + k * 2, ez0 + (k - 1) * 3 + 4, rgb(150, 146, 150), M.Concrete)
		end
		-- Piliers intérieurs dans les grands immeubles.
		if l >= 40 then
			poser(g, "Pilier", cx - 7, y, cz - 1.5, cx - 4, y + ETAGE - 1, cz + 1.5, style.mur, M.Concrete)
		end
	end

	local h = base + n * ETAGE
	poser(g, "Muret", x0, h, z0, x1, h + 2.5, z0 + 1, style.bande, style.matiere)
	poser(g, "Muret", x0, h, z1 - 1, x1, h + 2.5, z1, style.bande, style.matiere)
	poser(g, "Muret", x0, h, z0 + 1, x0 + 1, h + 2.5, z1 - 1, style.bande, style.matiere)
	poser(g, "Muret", x1 - 1, h, z0 + 1, x1, h + 2.5, z1 - 1, style.bande, style.matiere)
	-- Climatiseurs et réservoir
	poser(g, "Machine", x0 + 4, h, z0 + 4, x0 + 8, h + 3, z0 + 9, rgb(206, 208, 210), M.Metal)
	poser(g, "Machine", x0 + 4, h, z0 + 11, x0 + 8, h + 3, z0 + 15, rgb(206, 208, 210), M.Metal)
	if n >= 4 then
		poser(g, "Pied", x0 + 13, h, z1 - 10, x0 + 14, h + 4, z1 - 9, rgb(90, 90, 98), M.Metal)
		poser(g, "Pied", x0 + 18, h, z1 - 5, x0 + 19, h + 4, z1 - 4, rgb(90, 90, 98), M.Metal)
		poser(g, "Reservoir", x0 + 12, h + 4, z1 - 11, x0 + 20, h + 11, z1 - 3, rgb(168, 92, 72), M.Wood)
	end

	-- Enseigne et auvent du côté de la porte.
	if style.enseigne then
		local z = if porte == "sud" then z1 else z0 - 0.6
		local x = if porte == "ouest" then x0 - 0.6 else x1
		if porte == "nord" or porte == "sud" then
			poser(g, "Enseigne", x0 + 2, base + 9, z, x1 - 2, base + 11.4, z + 0.6, style.enseigne, M.Neon)
			local a0 = if porte == "sud" then z1 else z0 - 4
			poser(g, "Auvent", x0 + 1, base + 8.4, a0, x1 - 1, base + 8.9, a0 + 4, style.bande, M.Fabric)
		else
			poser(g, "Enseigne", x, base + 9, z0 + 2, x + 0.6, base + 11.4, z1 - 2, style.enseigne, M.Neon)
			local a0 = if porte == "est" then x1 else x0 - 4
			poser(g, "Auvent", a0, base + 8.4, z0 + 1, a0 + 4, base + 8.9, z1 - 1, style.bande, M.Fabric)
		end
		if n >= 3 then -- enseigne verticale accrochée à l'angle
			poser(g, "Enseigne", x0 - 3, base + 14, z0 + 1, x0, base + 14 + 16, z0 + 2, style.enseigne, M.Neon)
		end
	end
	return g
end

local CREME: Style = { mur = rgb(238, 226, 206), bande = rgb(214, 196, 172), vitre = rgb(150, 200, 224), matiere = M.Concrete, enseigne = rgb(255, 92, 92) }
local BRIQUE: Style = { mur = rgb(178, 92, 74), bande = rgb(222, 206, 186), vitre = rgb(255, 224, 160), matiere = M.Brick, enseigne = rgb(255, 196, 64) }
local TOUR: Style = { mur = rgb(222, 228, 234), bande = rgb(74, 98, 128), vitre = rgb(112, 176, 220), matiere = M.Metal, enseigne = rgb(64, 214, 255), toit = rgb(92, 104, 120) }
local MENTHE: Style = { mur = rgb(232, 240, 232), bande = rgb(110, 176, 156), vitre = rgb(176, 224, 220), matiere = M.Concrete, enseigne = rgb(72, 230, 150) }
local ROSE: Style = { mur = rgb(246, 226, 226), bande = rgb(222, 138, 150), vitre = rgb(196, 214, 240), matiere = M.Concrete, enseigne = rgb(255, 110, 190) }
local BLEU: Style = { mur = rgb(226, 230, 240), bande = rgb(88, 118, 182), vitre = rgb(160, 204, 236), matiere = M.Concrete, enseigne = rgb(120, 140, 255) }

batiment(-76, -76, 40, 32, 6, TOUR, "sud")
batiment(0, -76, 40, 24, 3, CREME, "sud")
batiment(76, -76, 32, 40, 4, BRIQUE, "ouest")
batiment(-76, 0, 32, 40, 3, MENTHE, "est")
batiment(76, 0, 24, 40, 5, BLEU, "ouest")
batiment(-88, 76, 24, 32, 2, ROSE, "est")
batiment(0, 76, 40, 32, 4, TOUR, "nord")
batiment(76, 78, 40, 24, 2, BRIQUE, "nord")

-- Objets de rue --------------------------------------------------------------------------
local compte = 0
local function objet(genre)
	compte += 1
	return groupe(genre .. compte, if genre == "Voiture" then "voiture" else "decor")
end

local function voiture(x, z, enLong, couleur)
	local g = objet("Voiture")
	-- u : longueur, w : largeur
	local function b(nom, u0, y0, w0, u1, y1, w1, c, m)
		if enLong then
			return poser(g, nom, x + w0, y0, z + u0, x + w1, y1, z + u1, c, m)
		end
		return poser(g, nom, x + u0, y0, z + w0, x + u1, y1, z + w1, c, m)
	end
	for _, u in { -5, 3 } do
		for _, w in { -3, 2.2 } do
			b("Roue", u, 0, w, u + 2, 2, w + 0.8, rgb(28, 28, 32), M.SmoothPlastic)
		end
	end
	b("Caisse", -6.5, 1, -2.2, 6.5, 2, 2.2, couleur, M.SmoothPlastic)
	b("Caisse", -6.5, 2, -3, 6.5, 3.6, 3, couleur, M.SmoothPlastic)
	b("Vitre", -4, 3.6, -2.7, 2.8, 5.2, 2.7, rgb(60, 80, 100), M.Glass)
	b("Toit", -3.8, 5.2, -2.7, 2.6, 5.6, 2.7, couleur, M.SmoothPlastic)
	b("Phare", 6.5, 2.4, -2.6, 6.6, 3.1, -1.4, rgb(255, 246, 210), M.Neon)
	b("Phare", 6.5, 2.4, 1.4, 6.6, 3.1, 2.6, rgb(255, 246, 210), M.Neon)
	b("Feu", -6.6, 2.4, -2.6, -6.5, 3.1, -1.4, rgb(255, 60, 50), M.Neon)
	b("Feu", -6.6, 2.4, 1.4, -6.5, 3.1, 2.6, rgb(255, 60, 50), M.Neon)
end
local TEINTES = { rgb(226, 62, 56), rgb(246, 246, 246), rgb(48, 110, 200), rgb(250, 190, 40), rgb(50, 54, 62), rgb(120, 200, 170) }
for i, v in {
	{ -46, -70, true }, { -46, 8, true }, { -30, 62, true }, { 30, -88, true }, { 46, -12, true }, { 30, 84, true },
	{ -84, -46, false }, { 6, -30, false }, { 70, -46, false }, { -60, 30, false }, { 14, 46, false }, { 90, 30, false },
} do
	voiture(v[1], v[2], v[3], TEINTES[(i - 1) % #TEINTES + 1])
end

local function lampadaire(x, z, sens)
	local g = objet("Lampadaire")
	poser(g, "Mat", x - 0.4, TROTTOIR, z - 0.4, x + 0.4, 15, z + 0.4, rgb(58, 66, 74), M.Metal)
	poser(g, "Bras", math.min(x - 0.4, x + sens * 5), 15, z - 0.4, math.max(x + 0.4, x + sens * 5), 15.6, z + 0.4, rgb(58, 66, 74), M.Metal)
	local a = poser(g, "Ampoule", math.min(x + sens * 3, x + sens * 5), 14.5, z - 0.6, math.max(x + sens * 3, x + sens * 5), 15, z + 0.6, rgb(255, 232, 180), M.Neon)
	local l = Instance.new("PointLight")
	l.Color = rgb(255, 224, 170)
	l.Range = 24
	l.Brightness = 0.8
	l.Parent = a
end
for _, cx in CENTRES do
	for _, cz in CENTRES do
		lampadaire(cx + 23.5, cz - 23, 1)
		lampadaire(cx - 23.5, cz + 23, -1)
	end
end

local function arbre(x, z, fleurs)
	local g = objet("Arbre")
	local c1, c2 = rgb(104, 176, 92), rgb(136, 200, 104)
	if fleurs then
		c1, c2 = rgb(255, 164, 196), rgb(255, 200, 218)
	end
	poser(g, "Tronc", x - 0.9, TROTTOIR, z - 0.9, x + 0.9, 9, z + 0.9, rgb(104, 72, 54), M.Wood)
	poser(g, "Feuilles", x - 4.5, 8, z - 4.5, x + 4.5, 13, z + 4.5, c1, M.Grass)
	poser(g, "Feuilles", x - 6, 9.5, z - 3, x + 6, 12, z + 3, c2, M.Grass)
	poser(g, "Feuilles", x - 3, 9.5, z - 6, x + 3, 12, z + 6, c2, M.Grass)
	poser(g, "Feuilles", x - 3, 13, z - 3, x + 3, 16, z + 3, c2, M.Grass)
end
local function banc(x, z)
	local g = objet("Banc")
	poser(g, "Pied", x - 2.8, TROTTOIR, z - 0.8, x - 2.2, 1.9, z + 0.8, rgb(60, 62, 70), M.Metal)
	poser(g, "Pied", x + 2.2, TROTTOIR, z - 0.8, x + 2.8, 1.9, z + 0.8, rgb(60, 62, 70), M.Metal)
	poser(g, "Assise", x - 3.5, 1.9, z - 1, x + 3.5, 2.3, z + 1, rgb(166, 112, 70), M.WoodPlanks)
end
local function distributeur(x, z, couleur)
	local g = objet("Distributeur")
	poser(g, "Coffre", x - 1.8, TROTTOIR, z - 1.3, x + 1.8, 7.5, z + 1.3, couleur, M.SmoothPlastic)
	poser(g, "Ecran", x - 1.4, 3.5, z + 1.3, x + 1.4, 7, z + 1.4, rgb(214, 244, 255), M.Neon)
end

-- Place centrale : fontaine, cerisiers et bancs.
local fontaine = objet("Fontaine")
local MARBRE = rgb(226, 222, 216)
poser(fontaine, "Bassin", -9, TROTTOIR, -9, 9, 1, 9, MARBRE, M.Marble)
poser(fontaine, "Bord", -9, 1, -9, 9, 2.6, -8, MARBRE, M.Marble)
poser(fontaine, "Bord", -9, 1, 8, 9, 2.6, 9, MARBRE, M.Marble)
poser(fontaine, "Bord", -9, 1, -8, -8, 2.6, 8, MARBRE, M.Marble)
poser(fontaine, "Bord", 8, 1, -8, 9, 2.6, 8, MARBRE, M.Marble)
local eau = poser(fontaine, "Eau", -8, 1, -8, 8, 2, 8, rgb(96, 190, 226), M.Glass)
eau.Transparency = 0.3
poser(fontaine, "Colonne", -1.5, 1, -1.5, 1.5, 8, 1.5, MARBRE, M.Marble)
poser(fontaine, "Vasque", -4, 8, -4, 4, 9, 4, MARBRE, M.Marble)
poser(fontaine, "Statue", -1.2, 9, -1.2, 1.2, 14, 1.2, rgb(214, 170, 70), M.Metal)
for _, p in { { -18, -18 }, { 18, -18 }, { -18, 18 }, { 18, 18 } } do
	arbre(p[1], p[2], true)
end
banc(0, -16) banc(0, 16) banc(-14, 6) banc(14, -6)
-- Petit parc à côté de la maison rose
for _, p in { { -64, 66 }, { -58, 84 }, { -66, 94 } } do
	arbre(p[1], p[2], false)
end
banc(-60, 74)
for _, p in { { -96, -54 }, { 21, -56 }, { 55, -98 }, { -54, 21 }, { 56, 21 }, { -21, 56 }, { 55, 58 }, { 97, 58 } } do
	arbre(p[1], p[2], p[1] > 0)
end
distributeur(14, -61, rgb(226, 62, 56))
distributeur(18, -61, rgb(48, 110, 200))
distributeur(-62, -57, rgb(246, 246, 246))
distributeur(60, 64, rgb(226, 62, 56))

-- Apparitions, dans les rues et sur la place -------------------------------------------------
local apparitions = dossier("Apparitions", carte)
for i, p in { { -38, -100 }, { 38, -100 }, { -100, -38 }, { 100, -38 }, { -100, 38 }, { 100, 38 }, { -38, 100 }, { 38, 100 }, { -38, -38 }, { 38, 38 } } do
	local point = bloc(apparitions, "Point" .. i, Vector3.new(4, 1, 4), CFrame.new(p[1], 0.5, p[2]), rgb(255, 255, 255))
	point.Transparency = 1
	point.CanCollide = false
	point.CanQuery = false
	point.CanTouch = false
end

-- Plateforme d'attente, loin de la ville, pendant que le menu est ouvert ------------------------
local attente = dossier("Attente", carte)
bloc(attente, "Sol", Vector3.new(60, 4, 60), CFrame.new(1500, -2, 0), rgb(150, 150, 158))
local depart = Instance.new("SpawnLocation")
depart.Name = "Depart"
depart.Anchored = true
depart.Size = Vector3.new(30, 1, 30)
depart.CFrame = CFrame.new(1500, 0.5, 0)
depart.Color = rgb(110, 110, 120)
depart.Material = M.Concrete
depart.Neutral = true
depart.Duration = 0
depart.Parent = attente

fs.writeFile("carte.rbxm", roblox.serializeModel({ carte }))
local pieces = 0
for _, d in ville:GetDescendants() do
	if d:IsA("BasePart") then
		pieces += 1
	end
end
print(`carte.rbxm : {#ville:GetChildren()} objets destructibles, {pieces} blocs`)
