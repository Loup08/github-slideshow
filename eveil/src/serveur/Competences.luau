--!strict
-- Une fonction par genre de technique. Les valeurs viennent de Partage/Pouvoirs.
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Retour = ReplicatedStorage:WaitForChild("Reseau"):WaitForChild("Retour") :: RemoteEvent
local Pouvoirs = require(ReplicatedStorage:WaitForChild("Partage"):WaitForChild("Pouvoirs")) :: any
local Combat = require(script.Parent:WaitForChild("Combat")) :: any

type C = any
type Technique = any

local PLAT = Vector3.new(1, 0, 1)
local HAUT = Vector3.new(0, 1, 0)

local filtre = RaycastParams.new()
filtre.FilterType = Enum.RaycastFilterType.Include
filtre.FilterDescendantsInstances = { workspace:WaitForChild("Carte") }

local Competences = {}

function Competences.distanceSegment(p: Vector3, a: Vector3, b: Vector3): number
	local ab = b - a
	local longueur2 = ab:Dot(ab)
	local t = if longueur2 < 1e-6 then 0 else math.clamp((p - a):Dot(ab) / longueur2, 0, 1)
	return (p - (a + ab * t)).Magnitude
end

local function aPlat(v: Vector3, defaut: Vector3): Vector3
	local plat = v * PLAT
	return if plat.Magnitude > 0.05 then plat.Unit else defaut
end

local function auSol(p: Vector3): Vector3
	local touche = workspace:Raycast(p + HAUT * 3, HAUT * -120, filtre)
	return if touche then touche.Position else Vector3.new(p.X, 0, p.Z)
end

local function styleDe(c: C, tech: Technique): string
	local eveil = if c.mode then Pouvoirs.liste[c.pouvoir].eveil else nil
	return tech.style or (eveil and eveil.style) or c.pouvoir
end

-- Ce qui coupe net plutôt que d'écraser.
local TRANCHANTS = { lame = true, vent = true, sang = true, ombre = true, glace = true, acier = true }
-- Les grands gestes demandent les deux mains ; le reste se fait d'une seule.
local DEUX_MAINS = { ultime = true, leve = true, sol = true }
local SANS_MAINS = { eveil = true, voile = true, retour = true, clignement = true, contre = true }

local function mainsQuiManquent(c: C, tech: Technique): string?
	if SANS_MAINS[tech.genre] then
		return nil
	end
	local mains = Combat.mains(c)
	if mains == 0 then
		return "Sans mains, plus de techniques. Frappe ou tiens bon."
	elseif mains == 1 and DEUX_MAINS[tech.posture] then
		return "Il faut deux mains pour cette technique."
	end
	return nil
end

local function coupDe(c: C, tech: Technique, direction: Vector3): any
	local pousse = direction * (tech.repousse or 0) + HAUT * (tech.souleve or 0)
	return {
		degats = tech.degats,
		etourdit = tech.etourdit,
		pousse = if pousse.Magnitude > 0 then pousse else nil,
		perceGarde = tech.perceGarde,
		brule = tech.brule,
		ralentit = tech.ralentit,
		fort = tech.degats >= 12,
		ultime = tech.perceGarde,
		annule = tech.annule,
		brise = tech.brise,
		tranchant = TRANCHANTS[Pouvoirs.style(styleDe(c, tech)).element] == true,
		vol = tech.vol,
	}
end

local function frapperAutour(c: C, tech: Technique, centre: Vector3, rayon: number, hauteur: number)
	for _, cible in Combat.dansRayon(centre, rayon, hauteur, c) do
		Combat.blesser(c, cible, coupDe(c, tech, aPlat(cible.racine.Position - centre, c.racine.CFrame.LookVector)))
	end
end

local function auHasard(centre: Vector3, rayon: number): Vector3
	local a, d = math.random() * math.pi * 2, rayon * math.sqrt(math.random())
	return centre + Vector3.new(math.cos(a) * d, 0, math.sin(a) * d)
end

-- Une frappe unique rase la zone ; une frappe répétée la grignote.
local function casserZone(c: C, tech: Technique, centre: Vector3)
	if (tech.coups or 1) > 1 then
		Combat.casser(auHasard(centre, tech.rayon * 0.8) + HAUT * 4, math.max(7, tech.rayon * 0.28), c)
	else
		Combat.casser(centre + HAUT * 3, tech.rayon * 0.9, c)
	end
end

local genres: { [string]: (C, Technique, Vector3, Vector3) -> () } = {}

-- Projectiles en vol, avancés tous ensemble à chaque image.
local tirs: { [number]: any } = {}
local prochainId = 0

function genres.projectile(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local nombre = tech.nombre or 1
	for i = 1, nombre do
		local angle = math.rad((i - (nombre + 1) / 2) * (tech.eventail or 0))
		local dir = CFrame.Angles(0, angle, 0):VectorToWorldSpace(direction)
		prochainId += 1
		local position = c.racine.Position + dir * 2.5
		tirs[prochainId] = { auteur = c, tech = tech, position = position, direction = dir, reste = tech.portee, prochainAvis = 0 }
		Combat.effet("tir", prochainId, position, dir, tech.vitesse, tech.portee, styleDe(c, tech), tech.forme or "boule", tech.taille or 1)
	end
end

function Competences.pas(dt: number)
	for id, tir in tirs do
		local tech = tir.tech
		if tech.guide then
			local proche, distance = nil, 75
			for _, cible in Combat.copie() do
				local ecart = cible.racine.Position - tir.position
				if cible ~= tir.auteur and cible.voileJusqua == 0 and ecart.Magnitude < distance and ecart:Dot(tir.direction) > -5 then
					proche, distance = ecart, ecart.Magnitude
				end
			end
			if proche and distance > 0.5 then
				local vise = tir.direction:Lerp(proche.Unit, math.clamp(tech.guide * dt, 0, 1))
				if vise.Magnitude > 0.05 then
					tir.direction = vise.Unit
				end
			end
			if os.clock() > tir.prochainAvis then
				tir.prochainAvis = os.clock() + 0.1
				Combat.effet("guide", id, tir.position, tir.direction)
			end
		end
		local contact = 3.6 + ((tech.taille or 1) - 1) * 1.6
		local avance = math.min(tech.vitesse * dt, tir.reste)
		local avant = tir.position
		local apres = avant + tir.direction * avance
		local mur = workspace:Raycast(avant, apres - avant, filtre)
		if mur then
			apres = mur.Position
		end
		local touche = false
		for _, cible in Combat.copie() do
			if cible ~= tir.auteur and Competences.distanceSegment(cible.racine.Position, avant, apres) < contact then
				touche = true
				apres = cible.racine.Position
				break
			end
		end
		tir.position = apres
		tir.reste -= avance
		if touche or mur or tir.reste <= 0 then
			tirs[id] = nil
			Combat.effet("finTir", id, apres, tech.rayon, styleDe(tir.auteur, tech))
			Combat.casser(apres, math.max(tech.rayon * 0.85, 3), tir.auteur)
			for _, cible in Combat.copie() do
				if cible ~= tir.auteur and (cible.racine.Position - apres).Magnitude <= math.max(tech.rayon, contact) then
					Combat.blesser(tir.auteur, cible, coupDe(tir.auteur, tech, tir.direction * PLAT))
				end
			end
		end
	end
end

-- L'antimagie fait disparaître les projectiles adverses.
local function effacerTirs(c: C, rayon: number)
	for id, tir in tirs do
		if tir.auteur ~= c and (tir.position - c.racine.Position).Magnitude < rayon then
			tirs[id] = nil
			Combat.effet("finTir", id, tir.position, 3, c.pouvoir)
		end
	end
end

function genres.rayon(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local depart = c.racine.Position
	local fin = depart + direction * tech.portee
	local mur = workspace:Raycast(depart, fin - depart, filtre)
	if mur then
		fin = mur.Position
	end
	Combat.effet("eclair", depart, fin, styleDe(c, tech))
	Combat.casser(fin, tech.rayon + 1.5, c)
	for _, cible in Combat.copie() do
		if cible ~= c and Competences.distanceSegment(cible.racine.Position, depart, fin) <= tech.rayon then
			Combat.blesser(c, cible, coupDe(c, tech, direction * PLAT))
		end
	end
end

function genres.zone(c: any, tech: any, _direction: Vector3, visee: Vector3)
	local ecart = (visee - c.racine.Position) * PLAT
	if ecart.Magnitude > tech.portee then
		ecart = ecart.Unit * tech.portee
	end
	local centre = auSol(Vector3.new(c.racine.Position.X + ecart.X, visee.Y, c.racine.Position.Z + ecart.Z))
	local coups = tech.coups or 1
	local ultime = tech.perceGarde == true
	Combat.effet("annonce", centre, tech.rayon, tech.delai or 0, styleDe(c, tech), ultime)
	task.wait(tech.delai or 0)
	for i = 1, coups do
		if not c.vivant then
			return
		end
		Combat.effet("frappeZone", centre, tech.rayon, styleDe(c, tech), ultime, coups > 1)
		casserZone(c, tech, centre)
		frapperAutour(c, tech, centre, tech.rayon, 14)
		if i < coups then
			task.wait(tech.intervalle)
		end
	end
end

function genres.autour(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	if tech.annule then
		effacerTirs(c, tech.rayon + 4)
	end
	local coups = tech.coups or 1
	local ultime = tech.perceGarde == true
	Combat.effet("aura", c.modele, tech.rayon, coups * (tech.intervalle or 0), styleDe(c, tech), ultime)
	for i = 1, coups do
		if not c.vivant then
			return
		end
		Combat.effet("frappeZone", c.racine.Position - HAUT * 3, tech.rayon, styleDe(c, tech), ultime, coups > 1)
		casserZone(c, tech, c.racine.Position - HAUT * 2)
		frapperAutour(c, tech, c.racine.Position, tech.rayon, 14)
		if i < coups then
			task.wait(tech.intervalle)
		end
	end
end

function genres.charge(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local dir = aPlat(direction, c.racine.CFrame.LookVector)
	Combat.pousser(c, dir * (tech.portee / tech.duree), tech.duree)
	Combat.effet("charge", c.modele, tech.duree + 0.1, styleDe(c, tech))
	local deja: { [any]: boolean } = {}
	local fin = os.clock() + tech.duree + 0.12
	while c.vivant and os.clock() < fin do
		Combat.casser(c.racine.Position + dir * 4 + HAUT * 2.5, 5, c)
		for _, cible in Combat.dansRayon(c.racine.Position, tech.rayon, 7, c) do
			if not deja[cible] then
				deja[cible] = true
				Combat.blesser(c, cible, coupDe(c, tech, dir))
			end
		end
		RunService.Heartbeat:Wait()
	end
end

-- La cible la plus proche de l'axe visé, à portée.
local function cibleVisee(c: C, direction: Vector3, portee: number, cosinus: number): C?
	local meilleure, score = nil, cosinus
	for _, cible in Combat.copie() do
		local ecart = cible.racine.Position - c.racine.Position
		if cible ~= c and ecart.Magnitude <= portee and ecart.Magnitude > 0.1 then
			local cos = ecart.Unit:Dot(direction)
			if cos > score and cible.voileJusqua == 0 then
				meilleure, score = cible, cos
			end
		end
	end
	return meilleure
end

function genres.clignement(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local depart = c.racine.Position
	local dir = aPlat(direction, c.racine.CFrame.LookVector)
	local cible = cibleVisee(c, direction, tech.portee, 0.75)
	local arrivee: CFrame
	if cible then
		local derriere = aPlat(cible.racine.Position - depart, dir)
		local place = cible.racine.Position + derriere * 4
		-- Pas de téléportation dans un mur ni au-dessus du vide.
		if workspace:Raycast(cible.racine.Position, derriere * 5, filtre) or not workspace:Raycast(place, HAUT * -20, filtre) then
			place = cible.racine.Position - derriere * 4
		end
		arrivee = CFrame.lookAt(place, Vector3.new(cible.racine.Position.X, place.Y, cible.racine.Position.Z))
	else
		local mur = workspace:Raycast(depart, dir * 25, filtre)
		local place = if mur then mur.Position - dir * 3 else depart + dir * 25
		arrivee = CFrame.lookAt(place, place + dir)
	end
	c.modele:PivotTo(arrivee)
	Combat.effet("clignement", depart, arrivee.Position, styleDe(c, tech))
	if cible then
		task.wait(0.08)
		if cible.vivant and c.vivant then
			Combat.blesser(c, cible, coupDe(c, tech, arrivee.LookVector))
		end
	end
end

function genres.ligne(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local dir = aPlat(direction, c.racine.CFrame.LookVector)
	local depart = c.racine.Position
	local deja: { [any]: boolean } = {}
	for i = 1, 8 do
		if not c.vivant then
			return
		end
		local point = depart + dir * (4 + (tech.portee - 4) * (i - 1) / 7)
		if not workspace:Raycast(point + HAUT * 4, HAUT * -16, filtre) then
			return
		end
		local sol = auSol(point)
		Combat.effet("pic", sol, dir, i, styleDe(c, tech))
		Combat.casser(sol + HAUT * 3, 4.5, c)
		for _, cible in Combat.dansRayon(sol, tech.rayon, 9, c) do
			if not deja[cible] then
				deja[cible] = true
				Combat.blesser(c, cible, coupDe(c, tech, dir))
			end
		end
		task.wait(0.05)
	end
end

function genres.attraction(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local cible = cibleVisee(c, direction, tech.portee, 0.85)
	local fin = if cible then cible.racine.Position else c.racine.Position + direction * tech.portee
	Combat.effet("liane", c.modele, fin, styleDe(c, tech))
	if cible and Combat.blesser(c, cible, coupDe(c, tech, Vector3.zero)) and cible.vivant then
		local ecart = c.racine.Position - cible.racine.Position
		local trajet = ecart.Unit * math.max(ecart.Magnitude - 5, 0)
		if trajet.Magnitude > 1 then
			Combat.pousser(cible, trajet / 0.25 + HAUT * 6, 0.25)
		end
	end
end

-- Rayon continu qui avance et traverse tout, bâtiments compris.
function genres.vague(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local duree = tech.coups * tech.intervalle
	c.figeJusqua = os.clock() + duree
	c.occupeJusqua = os.clock() + duree
	c.armureJusqua = os.clock() + duree
	Combat.effet("posture", c.modele, "vague", duree / 2.2)
	Combat.effet("vague", c.modele, direction, tech.portee, tech.rayon, duree, styleDe(c, tech))
	local pas = tech.rayon * 1.3
	local fait = 3
	for i = 1, tech.coups do
		if not c.vivant then
			return
		end
		local depart = c.racine.Position + direction * 2
		local longueur = tech.portee * math.min(i / (tech.coups * 0.6), 1)
		while fait < longueur do
			fait += pas
			Combat.casser(depart + direction * fait, tech.rayon, c)
		end
		for _, cible in Combat.copie() do
			if cible ~= c and Competences.distanceSegment(cible.racine.Position, depart, depart + direction * longueur) <= tech.rayon + 1.5 then
				Combat.blesser(c, cible, coupDe(c, tech, aPlat(direction, c.racine.CFrame.LookVector)))
			end
		end
		task.wait(tech.intervalle)
	end
end

-- Sphère lente qui efface tout sur son passage.
function genres.sphere(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local position = c.racine.Position + direction * (tech.rayon + 2)
	Combat.effet("sphere", position, direction, tech.vitesse, tech.portee, tech.rayon, styleDe(c, tech))
	local deja: { [any]: boolean } = {}
	local parcouru, avant = 0, os.clock()
	while parcouru < tech.portee and c.vivant do
		Combat.casser(position, tech.rayon, c)
		for _, cible in Combat.copie() do
			if cible ~= c and not deja[cible] and (cible.racine.Position - position).Magnitude < tech.rayon + 2 then
				deja[cible] = true
				Combat.blesser(c, cible, coupDe(c, tech, aPlat(direction, c.racine.CFrame.LookVector)))
			end
		end
		task.wait(0.08)
		local avance = tech.vitesse * (os.clock() - avant)
		avant = os.clock()
		position += direction * avance
		parcouru += avance
	end
end

-- Point qui aspire les adversaires, puis implose.
function genres.puits(c: any, tech: any, _direction: Vector3, visee: Vector3)
	local ecart = visee - c.racine.Position
	if ecart.Magnitude > tech.portee then
		visee = c.racine.Position + ecart.Unit * tech.portee
	end
	local centre = auSol(visee) + HAUT * 5
	Combat.effet("puits", centre, tech.rayon, tech.coups * tech.intervalle, styleDe(c, tech))
	for i = 1, tech.coups do
		if not c.vivant then
			return
		end
		local dernier = i == tech.coups
		Combat.casser(auHasard(centre, tech.rayon * 0.5), if dernier then tech.rayon * 0.6 else 4, c)
		for _, cible in Combat.dansRayon(centre, tech.rayon, 14, c) do
			local vers = centre - cible.racine.Position
			local coup = coupDe(c, tech, Vector3.zero)
			coup.degats = if dernier then tech.degats * 3 else tech.degats
			coup.fort = dernier
			if Combat.blesser(c, cible, coup) and cible.vivant and vers.Magnitude > 2 then
				Combat.pousser(cible, vers.Unit * math.min(vers.Magnitude / tech.intervalle, 60), tech.intervalle * 0.8)
			end
		end
		task.wait(tech.intervalle)
	end
	Combat.effet("finTir", 0, centre, tech.rayon * 0.7, styleDe(c, tech))
end

-- Intouchable un court instant ; attaquer y met fin.
function genres.barriere(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	c.barriereJusqua = os.clock() + tech.duree
	Combat.effet("barriere", c.modele, tech.duree, styleDe(c, tech))
	frapperAutour(c, tech, c.racine.Position, tech.rayon, 8)
end

-- Coups répétés juste devant soi ; seul le dernier repousse.
function genres.rafale(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	local duree = tech.coups * tech.intervalle
	c.occupeJusqua = os.clock() + duree
	if tech.coups > 2 then
		Combat.effet("posture", c.modele, "rafale", duree / 2.2)
	end
	local jeton = c.jeton
	for i = 1, tech.coups do
		if not c.vivant or c.jeton ~= jeton then
			return
		end
		local devant = c.racine.CFrame.LookVector
		local dernier = i == tech.coups
		Combat.effet("frappeRafale", c.modele, tech.portee, styleDe(c, tech), dernier and tech.degats >= 7)
		for _, cible in Combat.copie() do
			local ecart = cible.racine.Position - c.racine.Position
			local plat = ecart * PLAT
			if cible ~= c and plat.Magnitude <= tech.portee and math.abs(ecart.Y) < 8
				and (plat.Magnitude < 3 or plat.Unit:Dot(devant) > 0.45) then
				local coup = coupDe(c, tech, devant)
				if not dernier then
					coup.pousse = nil
				end
				Combat.blesser(c, cible, coup)
			end
		end
		if dernier or i % 3 == 0 then
			Combat.casser(c.racine.Position + devant * tech.portee * 0.55 + HAUT, math.min(tech.rayon * 0.75, 5), c)
		end
		if not dernier then
			task.wait(tech.intervalle)
		end
	end
end

-- Onde qui avance en s'élargissant et emporte tout.
function genres.deferlante(c: any, tech: any, direction: Vector3, _visee: Vector3)
	local dir = aPlat(direction, c.racine.CFrame.LookVector)
	local depart = c.racine.Position
	local style = styleDe(c, tech)
	Combat.effet("deferlante", depart, dir, tech.portee, tech.rayon, tech.ouverture, style)
	local deja: { [any]: boolean } = {}
	local avance = tech.rayon * 0.6
	while avance < tech.portee and c.vivant do
		local rayon = tech.rayon + avance * tech.ouverture
		local centre = depart + dir * avance
		Combat.casser(centre + HAUT * rayon * 0.35, rayon, c)
		for _, cible in Combat.dansRayon(centre, rayon + 2, rayon + 6, c) do
			if not deja[cible] then
				deja[cible] = true
				Combat.blesser(c, cible, coupDe(c, tech, dir))
			end
		end
		avance += rayon * 0.9
		task.wait(0.05)
	end
end

function genres.contre(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	c.contreJusqua = os.clock() + tech.duree
	c.contreBonus = tech.bonus
	Combat.effet("contre", c.modele, tech.duree, styleDe(c, tech))
end

function genres.eveil(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	if tech.cout then
		c.humanoide.Health = math.max(1, c.humanoide.Health - tech.cout)
	end
	if tech.soin then
		c.humanoide.Health = math.min(c.humanoide.MaxHealth, c.humanoide.Health + tech.soin)
		Combat.surSoin(c)
	end
	Combat.eveiller(c, tech.duree, tech.bonus, tech.allure)
	Combat.effet("eveil", c.modele, tech.duree, styleDe(c, tech))
	Combat.casser(c.racine.Position, 5, c)
end

function genres.retour(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	local souvenir = c.passe[1]
	if not souvenir then
		return
	end
	local depart = c.racine.Position
	c.modele:PivotTo(CFrame.new(souvenir.position + HAUT * 0.5) * c.racine.CFrame.Rotation)
	c.humanoide.Health = math.max(c.humanoide.Health, souvenir.pv)
	c.bruleJusqua = 0
	c.passe = {}
	Combat.effet("retour", depart, souvenir.position, styleDe(c, tech))
end

function genres.temps(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	Combat.effet("temps", c.racine.Position, tech.rayon, tech.duree, styleDe(c, tech))
	for _, cible in Combat.dansRayon(c.racine.Position, tech.rayon, 60, c) do
		local coup = coupDe(c, tech, PLAT)
		coup.etourdit = tech.duree
		coup.pousse = nil
		Combat.blesser(c, cible, coup)
	end
end

function genres.voile(c: any, tech: any, _direction: Vector3, _visee: Vector3)
	Combat.effet("disparait", c.racine.Position, styleDe(c, tech))
	Combat.voiler(c, tech.duree, tech.bonus)
end

function Competences.lancer(c: C, numero: number, visee: Vector3): boolean
	local tech = Combat.technique(c, numero)
	local t = os.clock()
	if not tech or not Combat.peutAgir(c) or t < (c.recharges[numero] or 0) then
		return false
	end
	local empeche = mainsQuiManquent(c, tech)
	if empeche then
		if numero ~= 4 or c.ult >= 100 then
			Combat.retour(c, "message", empeche)
		end
		return false
	end
	local ultime = numero == 4
	if ultime then
		if c.ult < 100 then
			return false
		end
		c.ult = 0
		c.modele:SetAttribute("Ult", 0)
		-- L'ultime ne peut pas être interrompu pendant son lancement.
		c.armureJusqua = t + tech.preparation + (tech.delai or 0)
	end
	c.recharges[numero] = t + tech.recharge
	c.barriereJusqua = 0
	c.contreJusqua = 0
	c.occupeJusqua = t + tech.preparation + 0.15
	if c.joueur and not ultime then
		Retour:FireClient(c.joueur, "recharge", numero, tech.recharge)
	end
	Combat.effet("posture", c.modele, tech.posture, tech.preparation)
	if ultime then
		Combat.effet("ultime", c.modele, styleDe(c, tech), tech.nom, tech.preparation)
	end

	local jeton = c.jeton
	task.delay(tech.preparation, function()
		if not c.vivant or c.jeton ~= jeton then
			return
		end
		local ecart = visee - c.racine.Position
		local direction = if ecart.Magnitude > 0.5 then ecart.Unit else c.racine.CFrame.LookVector
		genres[tech.genre](c, tech, direction, visee)
	end)
	return true
end

return Competences
