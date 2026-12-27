--!strict
-- Dessin des armes, pièce par pièce. La main est à l'origine, l'arme part vers -Z, le tranchant regarde -Y.
export type Piece = { forme: string, taille: Vector3, place: CFrame, couleur: Color3, matiere: Enum.Material, reflet: number }

local M = Enum.Material
local rgb = Color3.fromRGB
local ACIER, VIF, FONCE = rgb(168, 174, 186), rgb(232, 238, 246), rgb(74, 78, 88)
local BOIS, BOIS2, CUIR, OR = rgb(134, 90, 54), rgb(104, 66, 38), rgb(52, 38, 34), rgb(206, 164, 72)

local function atelier()
	local l: { Piece } = {}
	local a = {}
	a.pieces = l
	local function poser(forme: string, taille: Vector3, place: CFrame, couleur: Color3, matiere: Enum.Material, reflet: number?)
		table.insert(l, { forme = forme, taille = taille, place = place, couleur = couleur, matiere = matiere, reflet = reflet or 0 })
	end
	a.poser = poser
	function a.bloc(x: number, y: number, z: number, place: CFrame, couleur: Color3, matiere: Enum.Material, reflet: number?)
		poser("bloc", Vector3.new(x, y, z), place, couleur, matiere, reflet)
	end
	-- Cylindre couché le long de l'arme.
	function a.tube(diametre: number, longueur: number, place: CFrame, couleur: Color3, matiere: Enum.Material, reflet: number?)
		poser("cylindre", Vector3.new(longueur, diametre, diametre), place * CFrame.Angles(0, math.pi / 2, 0), couleur, matiere, reflet)
	end
	function a.boule(d: number, place: CFrame, couleur: Color3, matiere: Enum.Material, reflet: number?)
		poser("boule", Vector3.one * d, place, couleur, matiere, reflet)
	end
	-- Bande croisée autour d'un manche.
	function a.grip(de: number, vers: number, largeur: number, hauteur: number, nombre: number, couleur: Color3, matiere: Enum.Material, y: number?)
		for i = 0, nombre - 1 do
			local z = de + (vers - de) * (i + 0.5) / nombre
			a.bloc(largeur, hauteur, 0.1, CFrame.new(0, y or 0, z) * CFrame.Angles(0, (if i % 2 == 0 then 1 else -1) * 0.45, 0), couleur, matiere)
		end
	end
	-- Tronçon de lame affûtée : un dos plein et deux biseaux qui se rejoignent au tranchant.
	function a.troncon(place: CFrame, longueur: number, haut: number, bas: number, epais: number, corps: Color3, fil: Color3, part: number?)
		local hauteur = haut - bas
		local dos = hauteur * (1 - (part or 0.45))
		local biseau = hauteur - dos
		a.bloc(epais, dos, longueur, place * CFrame.new(0, haut - dos / 2, 0), corps, M.Metal, 0.12)
		for cote = -1, 1, 2 do
			-- Coin : le long côté suit la lame, la pente va du dos vers le fil.
			local cadre = CFrame.fromMatrix(Vector3.zero, Vector3.new(0, 0, -cote), Vector3.new(cote, 0, 0), Vector3.new(0, 1, 0))
			poser("coin", Vector3.new(longueur, epais / 2, biseau), place * CFrame.new(cote * epais / 4, bas + biseau / 2, 0) * cadre, fil, M.Metal, 0.25)
		end
	end
	-- Lame le long d'une courbe : f(t) donne la position (y, z), le haut et le bas à cet endroit.
	function a.lame(n: number, f: (number) -> (number, number, number, number), epais: number, corps: Color3, fil: Color3, part: number?)
		for i = 0, n - 1 do
			local y0, z0, h0, b0 = f(i / n)
			local y1, z1, h1, b1 = f((i + 1) / n)
			local d = Vector3.new(0, y1 - y0, z1 - z0)
			local milieu = CFrame.lookAt(Vector3.new(0, (y0 + y1) / 2, (z0 + z1) / 2), Vector3.new(0, (y0 + y1) / 2, (z0 + z1) / 2) + d)
			a.troncon(milieu, d.Magnitude + 0.05, (h0 + h1) / 2, (b0 + b1) / 2, epais, corps, fil, part)
		end
	end
	-- Pointe : triangle dont le dos reste droit (sens = 1) ou dont le tranchant reste droit (sens = -1).
	function a.pointe(place: CFrame, longueur: number, haut: number, bas: number, epais: number, couleur: Color3, sens: number)
		local cadre = if sens > 0 then CFrame.Angles(0, 0, math.pi) else CFrame.identity
		poser("coin", Vector3.new(epais, haut - bas, longueur), place * CFrame.new(0, (haut + bas) / 2, -longueur / 2) * cadre, couleur, M.Metal, 0.25)
	end
	return a
end

local function z(n: number): CFrame
	return CFrame.new(0, 0, n)
end

local Modeles: { [string]: () -> { Piece } } = {}

function Modeles.mains(): { Piece }
	return {}
end

function Modeles.katana()
	local a = atelier()
	local noir, blanc = rgb(28, 26, 38), rgb(226, 220, 206)
	a.bloc(0.2, 0.3, 1.5, z(0.2), blanc, M.Fabric)
	a.grip(-0.5, 0.9, 0.25, 0.35, 11, noir, M.Fabric)
	a.bloc(0.25, 0.36, 0.14, z(0.98), OR, M.Metal, 0.2)
	a.bloc(0.24, 0.35, 0.1, z(-0.52), OR, M.Metal, 0.2)
	-- Garde ronde, ajourée.
	a.tube(0.86, 0.08, z(-0.62), rgb(44, 40, 50), M.Metal, 0.1)
	a.tube(0.62, 0.1, z(-0.62), OR, M.Metal, 0.2)
	a.tube(0.5, 0.12, z(-0.62), rgb(44, 40, 50), M.Metal, 0.1)
	a.bloc(0.13, 0.36, 0.26, z(-0.78), OR, M.Metal, 0.25)
	local function courbe(t: number): (number, number, number, number)
		return 0.34 * t * t, -0.86 - 3.75 * t, 0.17 - 0.02 * t, -0.17 + 0.02 * t
	end
	a.lame(9, courbe, 0.1, ACIER, VIF, 0.5)
	a.pointe(CFrame.new(0, 0.34, -4.6) * CFrame.Angles(0.18, 0, 0), 0.46, 0.15, -0.15, 0.09, VIF, 1)
	return a.pieces
end

function Modeles.espadon()
	local a = atelier()
	local nuit, sang = rgb(30, 26, 34), rgb(226, 34, 58)
	a.tube(0.28, 1.7, z(0.35), CUIR, M.Fabric)
	a.grip(-0.4, 1.1, 0.33, 0.33, 9, rgb(92, 28, 36), M.Fabric)
	a.boule(0.44, z(1.28), FONCE, M.Metal, 0.1)
	for cote = -1, 1, 2 do -- garde en crocs
		a.poser("coin", Vector3.new(0.3, 0.7, 0.9), CFrame.new(0, cote * 0.75, -0.75) * CFrame.Angles(0, 0, if cote > 0 then 0 else math.pi), nuit, M.Metal)
	end
	a.bloc(0.4, 1.1, 0.5, z(-0.7), FONCE, M.Metal, 0.05)
	-- Large lame double, ébréchée.
	local bords = { 0.62, 0.66, 0.56, 0.68, 0.7, 0.6, 0.7, 0.66 }
	for i, b in bords do
		local place = z(-0.95 - (i - 0.5) * 0.62)
		a.troncon(place, 0.6, 0.1, -b, 0.26, nuit, rgb(96, 92, 104), 0.32)
		a.troncon(place * CFrame.Angles(0, 0, math.pi), 0.6, 0.1, -(bords[9 - i]), 0.26, nuit, rgb(96, 92, 104), 0.32)
		a.bloc(0.29, 0.1, 0.5, place, sang, M.Neon)
	end
	a.pointe(z(-5.9), 0.9, 0, -0.62, 0.22, rgb(96, 92, 104), 1)
	a.pointe(z(-5.9), 0.9, 0.62, 0, 0.22, rgb(96, 92, 104), -1)
	return a.pieces
end

function Modeles.machette()
	local a = atelier()
	a.bloc(0.24, 0.36, 1.1, z(0.1), rgb(36, 40, 36), M.Plastic)
	a.bloc(0.24, 0.24, 0.3, CFrame.new(0, -0.14, 0.62), rgb(36, 40, 36), M.Plastic)
	for i = -1, 1 do
		a.tube(0.1, 0.28, CFrame.new(0, 0.02, 0.1 + i * 0.34) * CFrame.Angles(0, math.pi / 2, 0), ACIER, M.Metal, 0.2)
	end
	local function f(t: number): (number, number, number, number)
		return -0.14 * t, -0.45 - 2.5 * t, 0.2 + 0.14 * t, -0.2 - 0.08 * t
	end
	a.lame(6, f, 0.09, rgb(104, 110, 116), VIF, 0.32)
	a.pointe(z(-2.95), 0.5, 0.2, -0.42, 0.08, rgb(150, 156, 164), -1)
	return a.pieces
end

function Modeles.couteaux()
	local a = atelier()
	a.bloc(0.22, 0.3, 0.95, z(0.1), CUIR, M.Wood)
	a.grip(-0.25, 0.45, 0.25, 0.33, 5, rgb(82, 58, 44), M.Fabric)
	a.bloc(0.26, 0.36, 0.14, z(0.62), ACIER, M.Metal, 0.2)
	a.bloc(0.2, 0.72, 0.12, z(-0.42), ACIER, M.Metal, 0.2)
	local function f(t: number): (number, number, number, number)
		return 0, -0.5 - 1.15 * t, 0.18, -0.2 - 0.05 * math.sin(t * 3)
	end
	a.lame(4, f, 0.1, ACIER, VIF, 0.42)
	a.pointe(z(-1.65), 0.6, 0.16, -0.2, 0.08, VIF, -1)
	for i = 0, 4 do -- dents sur le dos
		a.bloc(0.09, 0.09, 0.09, CFrame.new(0, 0.18, -0.65 - i * 0.16) * CFrame.Angles(math.pi / 4, 0, 0), FONCE, M.Metal)
	end
	return a.pieces
end

function Modeles.hache()
	local a = atelier()
	for i = 0, 6 do -- manche légèrement galbé
		a.bloc(0.24, 0.32 - 0.02 * i % 3, 0.66, CFrame.new(0, 0.1 * math.sin(i * 0.75), 0.9 - i * 0.58) * CFrame.Angles(0.08 * math.cos(i * 0.75), 0, 0), if i % 2 == 0 then BOIS else rgb(126, 84, 50), M.Wood)
	end
	a.grip(-0.5, 0.9, 0.29, 0.38, 8, CUIR, M.Fabric, 0.07)
	a.bloc(0.36, 0.56, 0.72, CFrame.new(0, 0, -2.85), FONCE, M.Metal, 0.05)
	a.bloc(0.24, 0.2, 0.3, CFrame.new(0, 0.02, -3.3), BOIS2, M.Wood)
	-- Joues qui s'élargissent, puis le fil en arc.
	for i = 0, 3 do
		a.bloc(0.26 - i * 0.045, 0.3, 0.78 + i * 0.3, CFrame.new(0, -0.38 - i * 0.24, -2.85 - i * 0.02), rgb(110, 116, 126), M.Metal, 0.08)
	end
	for i = -3, 3 do
		local angle = i * 0.2
		a.troncon(CFrame.new(0, 0.55, -2.92) * CFrame.Angles(angle, 0, 0) * CFrame.new(0, -1.9, 0), 0.44, 0.2, -0.24, 0.13, rgb(150, 156, 166), VIF, 0.7)
	end
	-- Pic au dos.
	a.poser("coin", Vector3.new(0.24, 0.42, 0.9), CFrame.new(0, 0.7, -2.85) * CFrame.Angles(math.pi / 2, 0, 0), rgb(120, 126, 136), M.Metal, 0.15)
	return a.pieces
end

function Modeles.pelle()
	local a = atelier()
	local fer, usure = rgb(88, 94, 100), rgb(150, 156, 160)
	a.tube(0.24, 4.3, z(-0.75), BOIS, M.Wood)
	-- Poignée en D.
	for cote = -1, 1, 2 do
		a.bloc(0.16, 0.16, 0.62, CFrame.new(cote * 0.24, 0, 1.6) * CFrame.Angles(0, cote * 0.45, 0), rgb(44, 46, 50), M.Metal)
	end
	a.tube(0.22, 0.9, CFrame.new(0, 0, 1.92) * CFrame.Angles(0, math.pi / 2, 0), rgb(196, 60, 44), M.Plastic)
	a.tube(0.34, 0.9, z(-2.95), fer, M.Metal, 0.05)
	-- Fer creux : trois pans, une nervure et une pointe.
	a.bloc(0.62, 0.09, 1.5, CFrame.new(0, 0.02, -4.05), fer, M.Metal, 0.08)
	for cote = -1, 1, 2 do
		a.bloc(0.46, 0.09, 1.4, CFrame.new(cote * 0.5, -0.08, -4.02) * CFrame.Angles(0, 0, cote * -0.42), fer, M.Metal, 0.08)
		a.bloc(0.62, 0.12, 0.2, CFrame.new(cote * 0.42, -0.02, -3.3) * CFrame.Angles(0, 0, cote * -0.3), usure, M.Metal, 0.1)
		-- Pointe arrondie
		a.poser("coin", Vector3.new(0.09, 0.72, 0.75), CFrame.new(cote * 0.36, -0.05, -5.12) * CFrame.Angles(0, 0, cote * -math.pi / 2), usure, M.Metal, 0.15)
	end
	a.tube(0.16, 1.2, CFrame.new(0, 0.05, -3.8), usure, M.Metal, 0.1)
	return a.pieces
end

function Modeles.batte()
	local a = atelier()
	local claire = rgb(202, 152, 96)
	a.tube(0.44, 0.14, z(0.85), rgb(176, 124, 74), M.Wood)
	a.tube(0.24, 1.5, z(0.1), rgb(30, 30, 36), M.Fabric)
	a.grip(-0.6, 0.75, 0.24, 0.24, 9, rgb(70, 70, 80), M.Fabric)
	local tailles = { 0.27, 0.3, 0.34, 0.39, 0.45, 0.5, 0.53, 0.54, 0.54, 0.52 }
	for i, d in tailles do
		a.tube(d, 0.38, z(-0.6 - (i - 0.5) * 0.35), claire, M.Wood)
	end
	a.boule(0.52, z(-4.1), claire, M.Wood)
	a.tube(0.56, 0.1, z(-2.2), rgb(150, 30, 36), M.SmoothPlastic)
	a.tube(0.56, 0.05, z(-2.36), rgb(150, 30, 36), M.SmoothPlastic)
	for i = 0, 9 do -- clous
		local tour = CFrame.new(0, 0, -2.75 - i * 0.13) * CFrame.Angles(0, 0, i * 2.4)
		a.tube(0.055, 0.42, tour * CFrame.new(0, 0.36, 0) * CFrame.Angles(math.pi / 2, 0, 0), ACIER, M.Metal, 0.2)
		a.tube(0.14, 0.04, tour * CFrame.new(0, 0.29, 0) * CFrame.Angles(math.pi / 2, 0, 0), FONCE, M.Metal)
	end
	return a.pieces
end

function Modeles.poele()
	local a = atelier()
	local fonte, bord = rgb(38, 39, 44), rgb(64, 66, 74)
	a.bloc(0.24, 0.18, 1.5, z(0), rgb(28, 28, 32), M.Plastic)
	a.bloc(0.3, 0.22, 0.3, z(0.72), rgb(28, 28, 32), M.Plastic)
	a.tube(0.12, 0.24, CFrame.new(0, 0, 0.74) * CFrame.Angles(math.pi / 2, 0, 0), ACIER, M.Metal, 0.2)
	a.bloc(0.2, 0.12, 0.7, CFrame.new(0, 0.02, -0.95), ACIER, M.Metal, 0.15)
	-- Fond, puis le bord en couronne évasée.
	a.tube(1.62, 0.1, CFrame.new(0, -0.1, -2.05) * CFrame.Angles(math.pi / 2, 0, 0), fonte, M.Metal, 0.03)
	a.tube(1.3, 0.12, CFrame.new(0, -0.09, -2.05) * CFrame.Angles(math.pi / 2, 0, 0), rgb(26, 26, 30), M.Metal, 0.08)
	for i = 0, 15 do
		local tour = CFrame.new(0, 0, -2.05) * CFrame.Angles(0, i * math.pi / 8, 0)
		a.bloc(0.36, 0.34, 0.08, tour * CFrame.new(0, 0.03, -0.86) * CFrame.Angles(-0.35, 0, 0), bord, M.Metal, 0.05)
	end
	return a.pieces
end

function Modeles.piedbiche()
	local a = atelier()
	local rouge, nu = rgb(168, 34, 32), rgb(120, 124, 132)
	a.tube(0.24, 4, z(-0.9), rouge, M.Metal, 0.05)
	a.bloc(0.2, 0.2, 4, z(-0.9) * CFrame.Angles(0, 0, math.pi / 4), rgb(150, 28, 28), M.Metal)
	a.grip(-0.5, 0.7, 0.27, 0.27, 7, rgb(34, 34, 38), M.Fabric)
	a.bloc(0.3, 0.14, 0.5, CFrame.new(0, 0.03, 1.2) * CFrame.Angles(-0.2, 0, 0), nu, M.Metal, 0.1)
	-- Crosse recourbée puis deux dents.
	for i = 0, 6 do
		local angle = i * 0.36
		a.tube(0.25, 0.26, CFrame.new(0, -0.55, -2.9) * CFrame.Angles(-angle, 0, 0) * CFrame.new(0, 0.55, 0), if i > 4 then nu else rouge, M.Metal, 0.08)
	end
	for cote = -1, 1, 2 do
		a.poser("coin", Vector3.new(0.12, 0.14, 0.62), CFrame.new(0, -0.55, -2.9) * CFrame.Angles(-2.45, 0, 0) * CFrame.new(cote * 0.1, 0.55, -0.32) * CFrame.Angles(0, cote * -0.12, 0), nu, M.Metal, 0.15)
	end
	return a.pieces
end

function Modeles.lance()
	local a = atelier()
	a.tube(0.2, 7.2, z(-1.4), rgb(96, 58, 36), M.Wood)
	a.grip(-1.9, -1.2, 0.24, 0.24, 6, rgb(150, 34, 40), M.Fabric)
	a.grip(-0.4, 0.4, 0.24, 0.24, 6, rgb(150, 34, 40), M.Fabric)
	for _, p in { 1.9, -4.7, -4.95 } do
		a.tube(0.28, 0.14, z(p), OR, M.Metal, 0.2)
	end
	a.poser("coin", Vector3.new(0.14, 0.2, 0.7), CFrame.new(0, 0, 2.4) * CFrame.Angles(0, math.pi, 0), ACIER, M.Metal, 0.2)
	-- Fer en feuille, affûté des deux côtés.
	local demi = { 0.14, 0.28, 0.36, 0.34, 0.27, 0.18 }
	for i, d in demi do
		for tour = 0, 1 do
			a.troncon(z(-5.05 - (i - 0.5) * 0.24) * CFrame.Angles(0, 0, tour * math.pi), 0.25, 0.03, -d, 0.15, ACIER, VIF, 0.72)
		end
	end
	a.pointe(z(-6.48), 0.5, 0, -0.16, 0.1, VIF, 1)
	a.pointe(z(-6.48), 0.5, 0.16, 0, 0.1, VIF, -1)
	for i = 0, 8 do -- crins rouges
		local tour = CFrame.new(0, 0, -4.8) * CFrame.Angles(0, 0, i * 0.7)
		a.bloc(0.09, 0.09, 0.85, tour * CFrame.new(0, 0.2, 0.42) * CFrame.Angles(0.22, 0, 0), if i % 2 == 0 then rgb(196, 30, 38) else rgb(150, 18, 28), M.Fabric)
	end
	return a.pieces
end

function Modeles.faux()
	local a = atelier()
	local noir = rgb(44, 34, 40)
	for i = 0, 7 do -- hampe en S
		a.tube(0.24, 0.9, CFrame.new(0, 0.18 * math.sin(i * 0.8), 1.7 - i * 0.82) * CFrame.Angles(0.16 * math.cos(i * 0.8), 0, 0), noir, M.Wood)
	end
	a.grip(-0.5, 0.5, 0.29, 0.29, 7, rgb(120, 30, 44), M.Fabric, 0.17)
	a.grip(-2, -1.3, 0.29, 0.29, 5, rgb(120, 30, 44), M.Fabric)
	a.bloc(0.4, 0.6, 0.55, CFrame.new(0, -0.1, -4.3), FONCE, M.Metal, 0.08)
	a.poser("coin", Vector3.new(0.2, 0.36, 0.8), CFrame.new(0, 0.5, -4.35) * CFrame.Angles(math.pi / 2, 0, 0), FONCE, M.Metal, 0.1)
	-- Grande lame en croissant : elle descend et revient vers le porteur.
	local avant = Vector3.new(0, -0.3, -4.45)
	for i = 0, 10 do
		local t0, t1 = i / 11, (i + 1) / 11
		local function point(t: number): Vector3
			return avant + Vector3.new(0, -3.5 * t, -0.95 * math.sin(t * 2.4) + 1.5 * t * t)
		end
		local p0, p1 = point(t0), point(t1)
		local largeur = 0.78 * (1 - t0) ^ 0.7 + 0.06
		local milieu = (p0 + p1) / 2
		-- Ici la lame avance vers le bas : son fil regarde le porteur (+Z).
		local cadre = CFrame.lookAt(milieu, milieu + (p1 - p0), Vector3.new(0, 0, -1))
		a.troncon(cadre, (p1 - p0).Magnitude + 0.06, largeur * 0.4, -largeur * 0.6, 0.13, rgb(64, 60, 72), VIF, 0.45)
	end
	return a.pieces
end

function Modeles.masse()
	local a = atelier()
	a.tube(0.28, 4.9, z(-1.1), rgb(178, 126, 66), M.Wood)
	a.grip(-0.6, 1.1, 0.32, 0.32, 9, rgb(30, 30, 34), M.Fabric)
	a.tube(0.36, 0.16, z(1.3), rgb(30, 30, 34), M.Fabric)
	-- Tête à huit pans, faces de frappe usées.
	for i = 0, 1 do
		a.bloc(0.74, 1.7, 0.74, z(-3.5) * CFrame.Angles(0, i * math.pi / 4, 0), rgb(78, 82, 92), M.Metal, 0.05)
	end
	for cote = -1, 1, 2 do
		for i = 0, 1 do
			a.bloc(0.86, 0.3, 0.86, CFrame.new(0, cote * 0.92, -3.5) * CFrame.Angles(0, i * math.pi / 4, 0), rgb(150, 154, 162), M.Metal, 0.12)
			a.bloc(0.78, 0.12, 0.78, CFrame.new(0, cote * 0.55, -3.5) * CFrame.Angles(0, i * math.pi / 4, 0), rgb(232, 176, 32), M.SmoothPlastic)
		end
	end
	a.bloc(0.34, 0.34, 0.22, z(-3.98), rgb(120, 82, 44), M.Wood)
	return a.pieces
end

return Modeles
