--!strict
-- Le moteur d'animation : il joue les poses de Poses.luau sur n'importe quel personnage Roblox.
-- Les pieds restent plantés, les coudes et les genoux se plient tout seuls, la seconde main suit le manche,
-- et chaque geste part de la pose affichée à l'instant : rien ne saute d'une image à l'autre.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Armes = require(ReplicatedStorage:WaitForChild("Partage"):WaitForChild("Armes")) :: any
local Poses = require(script.Parent:WaitForChild("Poses")) :: any

-- Une pose compilée : 36 nombres, trois par champ.
local CHAMPS = { "R", "H", "T", "N", "D", "G", "L", "E", "PD", "PG", "FD", "FG" }
local R, H, T, N, D, G, L, E, PD, PG, FD, FG = 0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33
local NOMBRES = 36
type Pose = { number }
type Geste = { t: { number }, p: { Pose }, m: { Pose }, jambes: boolean, deux: boolean }

local HAUT, AVANT = Vector3.new(0, 1, 0), Vector3.new(0, 0, -1)

local function lire(p: Pose, i: number): Vector3
	return Vector3.new(p[i + 1], p[i + 2], p[i + 3])
end

local function ecrire(p: Pose, i: number, v: Vector3)
	p[i + 1], p[i + 2], p[i + 3] = v.X, v.Y, v.Z
end

local function tourner(v: Vector3, degres: number): Vector3
	local a = math.rad(degres)
	local c, s = math.cos(a), math.sin(a)
	return Vector3.new(v.X * c + v.Z * s, v.Y, v.Z * c - v.X * s)
end

local function angles(p: Pose, i: number): CFrame
	return CFrame.Angles(0, math.rad(p[i + 2]), 0) * CFrame.Angles(math.rad(p[i + 1]), 0, 0) * CFrame.Angles(0, 0, math.rad(p[i + 3]))
end

local function doux(x: number): number
	x = math.clamp(x, 0, 1)
	return x * x * (3 - 2 * x)
end

-- Compilation ------------------------------------------------------------------------------

local SANS_ARME = Vector3.new(-0.2, 0.4, -0.9)

-- Les mains et l'arme sont rangées dans le repère du buste : un tour complet dessine un vrai cercle.
local function compiler(image: any): Pose
	local p: Pose = table.create(NOMBRES, 0)
	for i, nom in CHAMPS do
		if image[nom] then
			ecrire(p, (i - 1) * 3, image[nom])
		end
	end
	local bassin = p[R + 2]
	local lacet = bassin + p[T + 2]
	if not image.L then
		ecrire(p, L, SANS_ARME)
	end
	for _, i in { D, G, L, E } do
		ecrire(p, i, tourner(lire(p, i), -lacet))
	end
	for nom, i in ({ FD = FD, FG = FG } :: { [string]: number }) do
		if image[nom] then
			-- Au plus près du bassin quand on tourne sur soi-même.
			p[i + 2] += 360 * math.round((bassin - p[i + 2]) / 360)
		else
			local ecart = (bassin + 180) % 360 - 180
			p[i + 2] = if math.abs(ecart) <= 90 then bassin - ecart * 0.6 else bassin
		end
	end
	return p
end

-- Pentes d'une courbe qui passe par toutes les images sans jamais les dépasser.
local function pentes(temps: { number }, poses: { Pose }): { Pose }
	local m = {}
	for k in poses do
		local pente = table.create(NOMBRES, 0)
		if k > 1 and k < #poses then
			local h0, h1 = temps[k] - temps[k - 1], temps[k + 1] - temps[k]
			for i = 1, NOMBRES do
				local a = (poses[k][i] - poses[k - 1][i]) / h0
				local b = (poses[k + 1][i] - poses[k][i]) / h1
				if a * b > 0 then
					pente[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b)
				end
			end
		end
		m[k] = pente
	end
	return m
end

local function assembler(images: { any }, temps: { number }, jambes: boolean, deux: boolean): Geste
	local poses = {}
	for k, image in images do
		local p = compiler(image)
		-- Le tranchant regarde là où l'arme va.
		local ici = image.L
		local avant, apres = images[k - 1] or image, images[k + 1] or image
		if ici and avant.L and apres.L then
			local u = ici.Unit
			local va = apres.L.Unit - avant.L.Unit
			va -= u * va:Dot(u)
			if va.Magnitude > 0.2 then
				ecrire(p, E, tourner(va.Unit, -(p[R + 2] + p[T + 2])))
			end
		end
		poses[k] = p
	end
	return { t = temps, p = poses, m = pentes(temps, poses), jambes = jambes, deux = deux }
end

-- Gestes d'arme où la seconde main reste sur le manche.
local A_DEUX_MAINS = { lourd1 = true, lourd2 = true, ecrase = true, fauche = true, pique = true, pique2 = true, abat = true }
local gestes: { [string]: Geste } = {}
for nom, g in Poses.gestes do
	local temps = {}
	for k, image in g.images do
		temps[k] = image.t
	end
	gestes[nom] = assembler(g.images, temps, g.jambes, A_DEUX_MAINS[nom] == true)
end

local function groupe(source: any): { [string]: Pose }
	local l = {}
	for nom, image in source do
		l[nom] = compiler(image)
	end
	return l
end
local GARDES, AIR, TENUES = groupe(Poses.gardes), groupe(Poses.air), groupe(Poses.tenues)
local COURSES: { [string]: Pose } = {}
for nom, c in Poses.courses do
	COURSES[nom] = compiler({ R = Vector3.new(-9, 0, 0), T = Vector3.new(-7, 0, 0), D = c.D, G = c.G, L = c.L })
end
local BOITE = compiler({
	R = Vector3.new(-6, 0, 0), H = Vector3.zero, T = Vector3.new(-6, 0, 0), D = Vector3.new(0.75, 0.1, -1.1), G = Vector3.new(-0.6, 0.2, -1.2), L = Vector3.new(-0.3, 0.6, -0.8),
})
local RAMPE = compiler({
	R = Vector3.new(-52, 0, 0), T = Vector3.new(-12, 0, 0), N = Vector3.new(24, 0, 0), D = Vector3.new(0.7, -0.9, -1.1), G = Vector3.new(-0.7, -0.9, -1.1), L = Vector3.new(0.3, 0, -1),
})

-- Squelette ----------------------------------------------------------------------------------

type Joint = { objet: any, c0: CFrame, c1: CFrame, repos: CFrame, fixe: boolean? } -- repos : rotation de la pièce au repos
type Rig = { [string]: Joint }
type Jeu = { nom: string, geste: Geste, debut: number, avant: number, fin: number, depart: Pose, entree: number, fige: number }
type Etat = {
	rig: Rig, verifie: number, pose: Pose, base: Pose, jeu: Jeu?, jambes: number, deux: number,
	tenue: string?, tenueJusqua: number, allure: number, chute: number, enAir: boolean, graine: number, touche: number,
}

-- Nom de chaque articulation, en R15 puis en R6.
local NOMS: { [string]: string } = {
	Root = "B", RootJoint = "B", Waist = "T", Neck = "N",
	RightShoulder = "BD", LeftShoulder = "BG", RightElbow = "CD", LeftElbow = "CG", RightWrist = "MD", LeftWrist = "MG",
	RightHip = "JD", LeftHip = "JG", RightKnee = "GD", LeftKnee = "GG", RightAnkle = "PD", LeftAnkle = "PG",
	["Right Shoulder"] = "BD", ["Left Shoulder"] = "BG", ["Right Hip"] = "JD", ["Left Hip"] = "JG",
}
local PARENTS = { T = "B", N = "T", BD = "T", BG = "T", CD = "BD", CG = "BG", MD = "CD", MG = "CG", JD = "B", JG = "B", GD = "JD", GG = "JG", PD = "GD", PG = "GG" }
local ORDRE = { "B", "T", "N", "BD", "BG", "CD", "CG", "MD", "MG", "JD", "JG", "GD", "GG", "PD", "PG" }

local etats: { [Model]: Etat } = {}

local function squelette(modele: Model): Rig?
	local rig: Rig = {}
	for _, objet in modele:GetDescendants() do
		local cle = NOMS[objet.Name]
		if cle and objet:IsA("Motor6D") then
			rig[cle] = { objet = objet, c0 = objet.C0, c1 = objet.C1, repos = CFrame.identity }
		elseif cle and objet:IsA("AnimationConstraint") and objet.Attachment0 and objet.Attachment1 then
			rig[cle] = { objet = objet, c0 = (objet.Attachment0 :: Attachment).CFrame, c1 = (objet.Attachment1 :: Attachment).CFrame, repos = CFrame.identity }
		end
	end
	-- Personnage encore en chargement.
	if not (rig.BD and rig.BG and rig.JD and rig.JG) then
		return nil
	end
	if not rig.B then
		-- Bassin fixé autrement : il ne bougera pas, mais tout le reste s'anime.
		local racine = modele:FindFirstChild("HumanoidRootPart")
		local bassin = modele:FindFirstChild("LowerTorso") or modele:FindFirstChild("Torso")
		if not racine or not bassin or not racine:IsA("BasePart") or not bassin:IsA("BasePart") then
			return nil
		end
		rig.B = { objet = { Transform = CFrame.identity }, c0 = racine.CFrame:ToObjectSpace(bassin.CFrame), c1 = CFrame.identity, repos = CFrame.identity, fixe = true }
	end
	for _, cle in ORDRE do
		local j = rig[cle]
		if j then
			local parent = rig[(PARENTS :: any)[cle]] or (if cle ~= "B" then rig.B else nil)
			j.repos = (if parent then parent.repos else CFrame.identity) * j.c0.Rotation * j.c1.Rotation:Inverse()
		end
	end
	return rig
end

-- Oriente une pièce et renvoie son cadre ; poids < 1 garde une part de l'animation de Roblox.
local function orienter(parent: CFrame, j: Joint, rotation: CFrame, poids: number): CFrame
	local voulue = j.c0.Rotation:Inverse() * parent.Rotation:Inverse() * rotation * j.repos * j.c1.Rotation
	local transforme = if poids >= 0.999 then voulue else j.objet.Transform:Lerp(voulue, poids)
	j.objet.Transform = transforme
	return parent * j.c0 * transforme * j.c1:Inverse()
end

local function base(droite: Vector3, haut: Vector3): CFrame
	return CFrame.fromMatrix(Vector3.zero, droite, haut)
end

local function redresser(v: Vector3, axe: Vector3, secours: Vector3): Vector3
	local r = v - axe * v:Dot(axe)
	if r.Magnitude < 1e-3 then
		r = secours - axe * secours:Dot(axe)
		if r.Magnitude < 1e-3 then
			r = axe:Cross(Vector3.new(0.6, 0.3, 0.7))
		end
	end
	return r.Unit
end

-- Plie un membre à deux os pour que son bout touche la cible.
-- v1, v2 : les os au repos. sens = 1 pour un coude, -1 pour un genou.
local function plier(depart: CFrame, v1: Vector3, v2: Vector3?, cible: Vector3, pole: Vector3, sens: number): (CFrame, CFrame)
	local cote = Vector3.new(v1.X, 0, 0)
	local a, b = math.abs(v1.Y), if v2 then (v2 :: Vector3).Magnitude else 0
	local q1, q2 = depart.Rotation, depart.Rotation
	for _ = 1, 4 do
		local origine = depart.Position + q1 * cote
		local vers = cible - origine
		if vers.Magnitude < 1e-3 then
			vers = Vector3.new(0, -0.01, 0)
		end
		local axe = vers.Unit
		local p = redresser(pole, axe, HAUT)
		local h = p:Cross(axe) * sens
		if not v2 then
			q1 = base(h, -axe)
			q2 = q1
			continue
		end
		local d = math.clamp(vers.Magnitude, math.abs(a - b) + 0.06, (a + b) * 0.998)
		local cos = math.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)
		local d1 = axe * cos + p * math.sqrt(1 - cos * cos)
		q1 = base(h, -d1)
		local milieu = depart.Position + q1 * v1
		local d2 = cible - milieu
		d2 = if d2.Magnitude > 1e-3 then d2.Unit else axe
		q2 = base(redresser(h, d2, h), -d2)
	end
	return q1, q2
end

-- Là où pointe naturellement un coude pour un bras tendu dans cette direction (repère du buste).
local function coude(direction: Vector3, cote: number): Vector3
	local b = direction
	if b.Y > 0.6 then
		b = (b + Vector3.new(0, 0, -0.5)).Unit
	end
	local bas = Vector3.new(0, -1, 0)
	local axe = bas:Cross(b)
	local c = bas:Dot(b)
	local arriere = Vector3.new(0, 0, 1)
	local tourne = arriere
	if axe.Magnitude > 1e-3 and c > -0.98 then
		tourne = arriere * c + axe:Cross(arriere) + axe * (axe:Dot(arriere) / (1 + c))
	end
	return tourne + Vector3.new(cote * 0.3, -0.35, 0)
end

-- Même décalage que Combat.armer.
local PRISE = CFrame.Angles(math.rad(-14), 0, 0)

local function saisir(direction: Vector3, tranchant: Vector3, avantBras: Vector3): CFrame
	local arriere = -direction
	local haut = -redresser(tranchant + avantBras * 0.4, direction, Vector3.new(0, -1, 0))
	return CFrame.fromMatrix(Vector3.zero, haut:Cross(arriere), haut, arriere)
end

local function resoudre(etat: Etat, p: Pose, arme: any)
	local rig = etat.rig :: any
	-- Taille du personnage, mesurée sur ses os.
	local os1 = (rig.BD.c1:Inverse() * (if rig.CD then rig.CD.c0 else CFrame.new(0, -1, 0))).Position
	local os2 = if rig.CD and rig.MD then (rig.CD.c1:Inverse() * rig.MD.c0).Position else nil
	local paume = if rig.MD then -rig.MD.c1.Position.Y else 0
	local echelle = (math.abs(os1.Y) + (if os2 then os2.Magnitude else 0) + math.abs(paume)) / 1.62

	-- Bassin et buste
	local rotR, rotT = angles(p, R), angles(p, T)
	local B, w = rig.B, etat.jambes
	local reposB = B.c0 * B.c1:Inverse()
	local rotB = if rig.T then rotR else rotR * CFrame.identity:Lerp(rotT, 0.7)
	local anime = B.c0 * B.objet.Transform * B.c1:Inverse()
	local pivot = Vector3.new(0, rig.JD.c0.Position.Y, 0)
	local cible = (rotB + (reposB.Position + pivot - rotB * pivot + lire(p, H) * echelle)) * B.repos
	local jambes: { any } = {}
	if w > 0.01 then
		for _, c in { { "JD", "GD", "PD", PD, FD }, { "JG", "GG", "PG", PG, FG } } do
			local hanche, genou, cheville = rig[c[1] :: string], rig[c[2] :: string], rig[c[3] :: string]
			local v1 = (hanche.c1:Inverse() * (if genou then genou.c0 else CFrame.new(0, -1, 0))).Position
			local v2 = if genou then (genou.c1:Inverse() * (if cheville then cheville.c0 else CFrame.new(0, -0.8, 0))).Position else nil
			local repos = reposB.Position + hanche.c0.Position + v1 + (v2 or Vector3.zero)
			local rotPied = angles(p, c[5] :: number)
			local but = tourner(repos * Vector3.new(1, 0, 1), p[R + 2]) + Vector3.new(0, repos.Y, 0) + lire(p, c[4] :: number) * echelle
			-- Talon levé : la pointe du pied reste où elle est.
			if p[c[5] :: number + 1] < 0 and cheville then
				local pointe = Vector3.new(0, -0.25, -0.45) * echelle
				but += CFrame.Angles(0, math.rad(p[c[5] :: number + 2]), 0) * pointe - rotPied * pointe
			end
			table.insert(jambes, { hanche = hanche, genou = genou, cheville = cheville, v1 = v1, v2 = v2, but = but, pied = rotPied, portee = (math.abs(v1.Y) + (if v2 then v2.Magnitude else 0)) * 0.995 })
		end
		-- Le bassin descend juste assez pour que les pieds restent au sol.
		local baisse = 0
		for _, j in jambes do
			local d = j.but - (cible * j.hanche.c0).Position
			local large = Vector3.new(d.X, 0, d.Z).Magnitude
			baisse = math.max(baisse, -d.Y - math.sqrt(math.max(0.2, j.portee ^ 2 - large ^ 2)))
		end
		cible += Vector3.new(0, -math.min(baisse, 0.8), 0)
	end
	local bassin = if B.fixe then reposB elseif w >= 0.999 then cible else anime:Lerp(cible, w)
	if not B.fixe then
		B.objet.Transform = B.c0:Inverse() * bassin * B.c1
	end
	local buste, rotBuste = bassin, rotB
	if rig.T then
		rotBuste = rotR * rotT
		buste = orienter(bassin, rig.T, rotBuste, 1)
	end

	-- La tête garde les yeux sur l'adversaire, autant que le cou le permet.
	if rig.N then
		local vise = CFrame.identity:Lerp(rotBuste, 0.2) * angles(p, N)
		local regard = rotBuste:Inverse() * (vise * AVANT)
		local lacet = math.clamp(math.atan2(-regard.X, -regard.Z), -1.15, 1.15)
		local tangage = math.clamp(math.asin(math.clamp(regard.Y, -1, 1)), -0.6, 0.7)
		orienter(buste, rig.N, rotBuste * CFrame.Angles(0, lacet, 0) * CFrame.Angles(tangage, 0, 0) * CFrame.Angles(0, 0, math.rad(p[N + 3])), 1)
	end

	-- Bras : d'abord celui qui tient l'arme.
	local gaucher = etat.pose[NOMBRES + 1] == 1
	local lacet = p[R + 2] + p[T + 2]
	local epaules = ((buste * rig.BD.c0).Position + (buste * rig.BG.c0).Position) / 2 - buste.Rotation * HAUT * 0.5 * echelle
	local armee = arme.garde ~= "poings"
	local direction = tourner(lire(p, L), lacet)
	direction = if direction.Magnitude > 0.05 then direction.Unit else AVANT
	local fil = tourner(lire(p, E), lacet)
	local manche: CFrame? = nil
	local bras = { { "BD", "CD", "MD", 1, D }, { "BG", "CG", "MG", -1, G } }
	if gaucher then
		bras = { bras[2], bras[1] }
	end
	for rang, c in bras do
		local epaule, avant, main = rig[c[1] :: string], rig[c[2] :: string], rig[c[3] :: string]
		local attache = buste * epaule.c0
		local but = epaules + tourner(lire(p, c[5] :: number), lacet) * echelle
		local tient = armee and rang == 1
		if rang == 2 and manche and arme.prise2 and etat.deux > 0.01 then
			local point = ((manche :: CFrame) * CFrame.new(0, 0, arme.prise2)).Position
			local allonge = 1.62 * echelle
			local part = etat.deux * math.clamp((1.4 * allonge - (point - attache.Position).Magnitude) / (0.25 * allonge), 0, 1)
			but = but:Lerp(point, part)
			tient = part > 0.5
		end
		local v1 = (epaule.c1:Inverse() * (if avant then avant.c0 else CFrame.new(0, -1, 0))).Position
		local versMain = but - attache.Position
		versMain = if versMain.Magnitude > 1e-3 then versMain.Unit else -HAUT
		local pole = rotBuste * coude(rotBuste:Inverse() * versMain, c[4] :: number)
		local depart = rotBuste + attache.Position
		if avant and main then
			local v2 = (avant.c1:Inverse() * main.c0).Position
			local prise = if tient then saisir(direction, fil, versMain) * PRISE:Inverse() else nil
			local creux = main.c1.Position
			local poignet = but + (if prise then prise * creux else -versMain * creux.Magnitude)
			local q1, q2 = plier(depart, v1, v2, poignet, pole, 1)
			local haut = orienter(buste, epaule, q1, 1)
			local bas = orienter(haut, avant, q2, 1)
			local rotMain = q2
			if tient then
				rotMain = saisir(direction, fil, (q2 :: CFrame) * -HAUT) * PRISE:Inverse()
			end
			local cadre = orienter(bas, main, rotMain, 1)
			if rang == 1 then
				manche = cadre * CFrame.new(0, -0.2, 0) * PRISE
			end
		else
			-- R6 : un bras d'un seul tenant, qu'on tourne sur lui-même pour orienter l'arme.
			local q1 = plier(depart, v1, nil, but, pole, 1)
			if tient then
				local haut = q1 * HAUT
				local arriere = redresser(-direction, haut, q1 * -AVANT)
				q1 = CFrame.fromMatrix(Vector3.zero, haut:Cross(arriere), haut, arriere)
			end
			local cadre = orienter(buste, epaule, q1, 1)
			if rang == 1 then
				manche = cadre * CFrame.new(0, -0.95, 0) * PRISE
			end
		end
	end

	-- Jambes, une fois le bassin en place
	for _, j in jambes do
		local depart = rotB + (bassin * j.hanche.c0).Position
		local devant = j.pied * AVANT + rotB * AVANT * 0.6
		local pole = Vector3.new(devant.X, 0, devant.Z)
		local q1, q2 = plier(depart, j.v1, j.v2, j.but, if pole.Magnitude > 0.05 then pole.Unit else AVANT, -1)
		local cuisse = orienter(bassin, j.hanche, q1, w)
		if j.genou then
			local tibia = orienter(cuisse, j.genou, q2, w)
			if j.cheville then
				orienter(tibia, j.cheville, j.pied, w)
			end
		end
	end
end

-- Lecture des gestes ---------------------------------------------------------------------------

local function evaluer(g: Geste, u: number, sortie: Pose)
	local t, n = g.t, #g.t
	if u >= t[n] then
		table.move(g.p[n], 1, NOMBRES, 1, sortie)
		return
	end
	local k = 1
	while k < n - 1 and t[k + 1] <= u do
		k += 1
	end
	local h = t[k + 1] - t[k]
	local x = math.clamp((u - t[k]) / h, 0, 1)
	local x2, x3 = x * x, x * x * x
	local a, b, c, d = 2 * x3 - 3 * x2 + 1, (x3 - 2 * x2 + x) * h, 3 * x2 - 2 * x3, (x3 - x2) * h
	local p0, p1, m0, m1 = g.p[k], g.p[k + 1], g.m[k], g.m[k + 1]
	for i = 1, NOMBRES do
		sortie[i] = a * p0[i] + b * m0[i] + c * p1[i] + d * m1[i]
	end
end

-- Ramène les tours complets au plus près d'une autre pose.
local function derouler(p: Pose, modele: Pose)
	for _, i in { R + 2, FD + 2, FG + 2 } do
		p[i] += 360 * math.round((modele[i] - p[i]) / 360)
	end
end

local function melanger(a: Pose, b: Pose, part: number, sortie: Pose)
	for i = 1, NOMBRES do
		sortie[i] = a[i] + (b[i] - a[i]) * part
	end
end

local function refleter(p: Pose)
	for _, i in { R, T, N, FD, FG } do
		p[i + 2], p[i + 3] = -p[i + 2], -p[i + 3]
	end
	for _, i in { H, D, G, L, E, PD, PG } do
		p[i + 1] = -p[i + 1]
	end
	for _, paire in { { D, G }, { PD, PG }, { FD, FG } } do
		for k = 1, 3 do
			local a, b = paire[1] + k, paire[2] + k
			p[a], p[b] = p[b], p[a]
		end
	end
end

local Postures = {}

local function etatDe(modele: Model, t: number): Etat?
	local etat = etats[modele]
	if etat and t < etat.verifie then
		return etat
	end
	-- Relu de temps en temps : la tenue ou la taille du personnage peut changer.
	local rig = squelette(modele)
	if not rig then
		return nil
	end
	if etat then
		etat.rig, etat.verifie = rig, t + 2
		return etat
	end
	local pose = table.clone(GARDES.poings)
	local nouveau: Etat = {
		rig = rig, verifie = t + 2, pose = pose, base = table.clone(pose), jeu = nil, jambes = 0, deux = 0,
		tenue = nil, tenueJusqua = 0, allure = 0, chute = 0, enAir = false, graine = math.random() * 6, touche = 0,
	}
	etats[modele] = nouveau
	return nouveau
end

-- avant : secondes jusqu'à l'impact. duree : secondes pendant lesquelles la pose d'impact est tenue ensuite.
function Postures.jouer(modele: Model, nom: string, avant: number?, duree: number?)
	local t = os.clock()
	local etat = etatDe(modele, t)
	if not etat then
		return
	end
	if Poses.tenues[nom] then -- une tenue qui dure, comme le pansement
		etat.tenue, etat.tenueJusqua, etat.jeu = nom, t + (duree or 1), nil
		return
	end
	local temps = math.max(avant or 0.12, 0.05)
	local geste = gestes[nom]
	if nom == "touche" then
		if etat.jeu and etat.jeu.nom ~= "touche1" and etat.jeu.nom ~= "touche2" and t < etat.jeu.debut + etat.jeu.avant then
			return -- un geste en préparation n'est pas coupé par une égratignure
		end
		etat.touche += 1
		nom = if etat.touche % 2 == 0 then "touche1" else "touche2"
		geste, temps = gestes[nom], 0.08
	elseif nom == "rafale" then
		local arme = (modele:GetAttribute("Arme") or "mains") ~= "mains"
		local boucle = if arme then Poses.boucles.rafaleArme else Poses.boucles.rafale
		local cadence = if arme then 0.12 else 0.085
		local images, instants = { boucle[1] }, { 0 }
		for k = 0, math.ceil((duree or 0.6) / cadence) do
			table.insert(images, boucle[k % #boucle + 1])
			table.insert(instants, 1 + k * cadence)
		end
		geste = assembler(images, instants, false, false)
	end
	if not geste then
		return
	end
	local actuel = etat.jeu
	if duree and actuel and actuel.nom == nom and nom ~= "rafale" and t < actuel.debut + actuel.avant + 0.3 then
		-- La technique qui vient de partir tient sa pose jusqu'au bout.
		actuel.fin = math.max(actuel.fin, t + duree)
		return
	end
	local entree = math.min(0.09, temps * 0.5)
	local depart = table.clone(etat.pose)
	derouler(depart, geste.p[1])
	local fin = math.max(geste.t[#geste.t] - 1, duree or 0)
	etat.tenue = nil
	etat.jeu = { nom = nom, geste = geste, debut = t, avant = temps, fin = t + temps + fin, depart = depart, entree = entree, fige = 0 }
end

-- Arrêt sur image très court : c'est lui qui donne du poids aux coups.
function Postures.figer(modele: Model, duree: number)
	local etat = etats[modele]
	local jeu = etat and etat.jeu
	if jeu and jeu.nom ~= "rafale" and jeu.nom ~= "vague" and os.clock() >= jeu.fige then
		jeu.fige = os.clock() + duree
		jeu.debut += duree
		jeu.fin += duree
	end
end

local SORTIE = 0.2
local voulue: Pose = table.create(NOMBRES, 0)
local courante: Pose = table.create(NOMBRES, 0)

local function animer(modele: Model, etat: Etat, t: number, dt: number)
	local racine = modele:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not racine then
		return
	end
	local arme = Armes.liste[(modele:GetAttribute("Arme") :: any) or "mains"] or Armes.liste.mains
	local elan = racine.AssemblyLinearVelocity
	local plat = Vector3.new(elan.X, 0, elan.Z).Magnitude
	etat.allure += (plat - etat.allure) * (1 - math.exp(-dt * 14))
	local court = etat.allure > 4
	-- En l'air, mais pas au sommet d'une simple bosse.
	etat.chute = if math.abs(elan.Y) > 7 then etat.chute + dt else math.max(0, math.min(etat.chute, 0.12) - dt)
	etat.enAir = etat.chute > 0.07

	local sansD, sansG = modele:GetAttribute("Perdu_JD") == true, modele:GetAttribute("Perdu_JG") == true
	local vivacite, appui, deux = 13, true, arme.prise2 ~= nil
	local souffle = math.sin(t * 2.3 + etat.graine)
	if etat.tenue and t > etat.tenueJusqua then
		etat.tenue = nil
	end
	if sansD and sansG then
		table.move(RAMPE, 1, NOMBRES, 1, voulue)
		local pas = math.sin(t * 6) * math.clamp(etat.allure / 5, 0, 1)
		voulue[D + 3] += pas * 0.6
		voulue[G + 3] -= pas * 0.6
		voulue[T + 2] = pas * 12
		deux = false
	elseif etat.tenue then
		table.move(TENUES[etat.tenue], 1, NOMBRES, 1, voulue)
		voulue[D + 1] += math.sin(t * 9) * 0.16
		voulue[D + 2] += math.cos(t * 9) * 0.18
		deux = false
	elseif modele:GetAttribute("EnGarde") then
		table.move(if arme.garde == "poings" then TENUES.garde else TENUES.gardeArme, 1, NOMBRES, 1, voulue)
		vivacite, deux = 26, false
	elseif modele:GetAttribute("Etourdi") then
		table.move(TENUES.sonne, 1, NOMBRES, 1, voulue)
		voulue[R + 3] += math.sin(t * 3) * 5
		voulue[N + 3] += math.sin(t * 3 + 1) * 8
		deux = false
	elseif modele:GetAttribute("Concentre") then
		table.move(TENUES.concentre, 1, NOMBRES, 1, voulue)
		for _, i in { D + 2, G + 2, T + 1 } do -- le corps tremble sous l'effort
			voulue[i] += math.sin(t * 47 + i) * 0.03
		end
		deux = false
	elseif etat.enAir then
		table.move(if elan.Y > 0 then AIR.monte else AIR.tombe, 1, NOMBRES, 1, voulue)
		vivacite, deux = 9, false
	elseif court then
		table.move(COURSES[arme.garde], 1, NOMBRES, 1, voulue)
		-- Les bras balancent au rythme des jambes de l'animation de course.
		local balance = (Poses.courses[arme.garde].balance or 0.12) :: number
		local j = etat.rig.JG
		local x = (j.c0.Rotation * j.objet.Transform.Rotation * j.c0.Rotation:Inverse()):ToEulerAnglesXYZ()
		voulue[G + 3] += math.clamp(x, -1, 1) * balance
		voulue[D + 3] -= math.clamp(x, -1, 1) * 0.12
		voulue[T + 2] += math.clamp(x, -1, 1) * 9
		voulue[R + 1] *= math.clamp(etat.allure / 20, 0.3, 1.5)
		appui, vivacite = false, 11
	else
		table.move(GARDES[arme.garde], 1, NOMBRES, 1, voulue)
		voulue[H + 2] += souffle * 0.035
		voulue[T + 1] += souffle * 1.4
		voulue[D + 2] += souffle * 0.03
		voulue[G + 2] += math.sin(t * 2.3 + etat.graine + 0.7) * 0.04
		-- Petits transferts d'appui : personne ne tient immobile avant de frapper.
		voulue[H + 1] += math.sin(t * 1.1 + etat.graine) * 0.05
	end
	if (sansD or sansG) and not (sansD and sansG) then
		local cote = if sansD then -1 else 1
		if not etat.tenue then
			for _, i in { R, H, T, PD, PG } do
				ecrire(voulue, i, lire(BOITE, i))
			end
			local saut = if court then math.abs(math.sin(t * 8)) else 0
			voulue[H + 2] = saut * 0.35
			voulue[(if sansD then PG else PD) + 2] = saut * 0.3
			voulue[R + 1] -= if court then 8 else 0
		end
		voulue[R + 3] += 7 * cote
		voulue[H + 1] += 0.35 * cote
		appui = true
	end
	derouler(etat.base, voulue)
	melanger(etat.base, voulue, 1 - math.exp(-dt * vivacite), etat.base)

	local jeu = etat.jeu
	if jeu then
		-- Pendant l'arrêt sur image, le temps du geste est suspendu.
		local ecoule = math.max(t, jeu.fige) - jeu.debut
		if t >= jeu.fin + SORTIE then
			etat.jeu, jeu = nil, nil
			table.move(etat.base, 1, NOMBRES, 1, courante)
		else
			-- L'élan part doucement et arrive à pleine vitesse.
			local u = if ecoule < jeu.avant then math.max(0, ecoule / jeu.avant) ^ 1.45 else 1 + ecoule - jeu.avant
			evaluer(jeu.geste, u, courante)
			if ecoule < jeu.entree then
				melanger(jeu.depart, courante, doux(ecoule / jeu.entree), courante)
			end
			if t > jeu.fin then
				derouler(courante, etat.base)
				melanger(courante, etat.base, doux((t - jeu.fin) / SORTIE), courante)
			elseif jeu.geste.jambes and not etat.enAir then
				appui = true
			end
			deux = deux and (jeu.geste.deux or t > jeu.fin)
		end
	else
		table.move(etat.base, 1, NOMBRES, 1, courante)
	end

	etat.jambes += ((if appui then 1 else 0) - etat.jambes) * (1 - math.exp(-dt * 16))
	if etat.jambes > 0.99 and appui then
		etat.jambes = 1
	end
	etat.deux += ((if deux then 1 else 0) - etat.deux) * (1 - math.exp(-dt * 22))

	table.move(courante, 1, NOMBRES, 1, etat.pose)
	-- Sans bras droit, tout se joue de l'autre côté.
	local gaucher = modele:GetAttribute("Perdu_BD") == true
	if gaucher then
		refleter(courante)
	end
	etat.pose[NOMBRES + 1] = if gaucher then 1 else 0
	resoudre(etat, courante, arme)
end

-- Après l'Animator, avant la physique : nos rotations remplacent celles de l'animation.
RunService.PreSimulation:Connect(function(dt: number)
	local t = os.clock()
	local camera = workspace.CurrentCamera
	for _, modele in Postures.combattants() do
		local humanoide = modele:FindFirstChildOfClass("Humanoid")
		local racine = modele:FindFirstChild("HumanoidRootPart")
		if humanoide and humanoide.Health > 0 and racine and racine:IsA("BasePart")
			and (racine.Position - camera.CFrame.Position).Magnitude < 260 then
			local etat = etatDe(modele, t)
			if etat then
				animer(modele, etat, t, math.min(dt, 0.1))
			end
		end
	end
	for modele in etats do
		if not modele.Parent then
			etats[modele] = nil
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
