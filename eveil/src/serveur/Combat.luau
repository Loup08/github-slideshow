--!strict
-- Règles du combat : qui peut agir, qui prend des dégâts, garde, étourdissement, K.O.
-- Tout se décide ici, sur le serveur. Le client ne fait que demander et afficher.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Reseau = ReplicatedStorage:WaitForChild("Reseau")
local Reglages = require(Partage:WaitForChild("Reglages")) :: any
local Armes = require(Partage:WaitForChild("Armes")) :: any
local Pouvoirs = require(Partage:WaitForChild("Pouvoirs")) :: any
local Impulsion = require(Partage:WaitForChild("Impulsion")) :: any
local Effet = Reseau:WaitForChild("Effet") :: RemoteEvent
local Retour = Reseau:WaitForChild("Retour") :: RemoteEvent

export type Combattant = {
	modele: Model,
	humanoide: Humanoid,
	racine: BasePart,
	joueur: Player?,
	nom: string,
	pouvoir: string,
	vivant: boolean,
	etourdiJusqua: number,
	debutChaine: number,
	occupeJusqua: number,
	armureJusqua: number,
	invincibleJusqua: number,
	jeton: number, -- change quand une action en cours est interrompue
	combo: number,
	dernierCoup: number,
	prochainCoup: number,
	prochaineEsquive: number,
	recharges: { [number]: number },
	enGarde: boolean,
	garde: number,
	energie: number,
	concentre: boolean,
	lentJusqua: number,
	voileJusqua: number,
	barriereJusqua: number,
	figeJusqua: number,
	contreJusqua: number,
	contreBonus: number,
	eveilJusqua: number,
	eveilBonus: number,
	eveilAllure: number,
	armeId: string,
	arme: any, -- l'arme vraiment en main, voir Armes
	-- Corps : BD, BG, JD, JG
	perdus: { [string]: boolean },
	abimes: { [string]: boolean },
	usure: { [string]: number },
	quandMembre: number,
	repousse: number,
	saigne: number, -- PV par seconde
	saigneAuteur: Combattant?,
	prochainBandage: number,
	bandageJusqua: number,
	hauteurHanche: number?,
	mode: boolean, -- transformé
	prochainMode: number,
	armure: number,
	drain: number,
	passe: { { t: number, position: Vector3, pv: number } }, -- les 4 dernières secondes
	bonusVoile: number,
	transparences: { [any]: number },
	bruleJusqua: number,
	bruleForce: number,
	bruleAuteur: Combattant?,
	agresseur: Combattant?,
	agresseurQuand: number,
}

export type Coup = {
	degats: number,
	etourdit: number?,
	pousse: Vector3?,
	perceGarde: boolean?,
	brule: number?,
	ralentit: number?,
	fort: boolean?,
	ultime: boolean?,
	annule: boolean?,
	brise: boolean?,
	tranchant: boolean?,
	vol: number?,
	renvoi: boolean?, -- coup renvoyé : ne peut pas l'être une seconde fois
	percute: boolean?, -- vient d'un choc contre un mur
	corps: boolean?, -- coup d'arme ou de poing : rend de l'énergie
}

local Combat = {}
Combat.combattants = {} :: { [Model]: Combattant }
-- Remplacé par Main : appelé une fois à chaque K.O.
Combat.surKO = function(_victime: Combattant, _auteur: Combattant?) end
-- Remplacé par Main : casse la ville dans une sphère, renvoie le nombre de morceaux.
Combat.casser = function(_centre: Vector3, _rayon: number, _auteur: Combattant?): number
	return 0
end

local function ilYaMoinsDe(quand: number, duree: number): boolean
	return os.clock() - quand < duree
end

function Combat.effet(nom: string, ...: any)
	Effet:FireAllClients(nom, ...)
end

function Combat.mains(c: Combattant): number
	return (if c.perdus.BD then 0 else 1) + (if c.perdus.BG then 0 else 1)
end

function Combat.jambes(c: Combattant): number
	return (if c.perdus.JD then 0 else 1) + (if c.perdus.JG then 0 else 1)
end

-- Remplacés par Main : effets des coups sur le corps.
Combat.surBlessure = function(_auteur: Combattant, _cible: Combattant, _coup: Coup, _degats: number) end
Combat.surSoin = function(_c: Combattant) end

function Combat.retour(c: Combattant, ...: any)
	if c.joueur then
		Retour:FireClient(c.joueur, ...)
	end
end

-- Met l'arme dans la main qui reste. Une arme à deux mains tombe s'il en manque une.
function Combat.armer(c: Combattant)
	local ancienne = c.modele:FindFirstChild("Arme")
	if ancienne then
		ancienne:Destroy()
	end
	local arme = Armes.liste[c.armeId]
	local mains = Combat.mains(c)
	local tenue = if mains == 0 or (arme.deuxMains and mains < 2) then "mains" else c.armeId
	c.arme = Armes.liste[tenue]
	c.modele:SetAttribute("Arme", tenue)
	if #c.arme.pieces == 0 then
		return
	end
	local cote = if c.perdus.BD then "Left" else "Right"
	local main = (c.modele:FindFirstChild(cote .. "Hand") or c.modele:FindFirstChild(cote .. " Arm")) :: BasePart?
	if not main then
		return
	end
	local dossier = Instance.new("Folder")
	dossier.Name = "Arme"
	-- En R6 la main est le bout du bras. Même décalage que dans Postures.luau.
	local prise = CFrame.new(0, if main.Name == cote .. "Hand" then -0.2 else -0.95, 0) * CFrame.Angles(math.rad(-14), 0, 0)
	for i, piece in c.arme.pieces do
		local p: BasePart
		if piece.forme == "coin" then
			p = Instance.new("WedgePart")
		else
			local bloc = Instance.new("Part")
			bloc.Shape = if piece.forme == "cylindre" then Enum.PartType.Cylinder elseif piece.forme == "boule" then Enum.PartType.Ball else Enum.PartType.Block
			p = bloc
		end
		p.Size = piece.taille
		p.Color = piece.couleur
		p.Material = piece.matiere
		p.Reflectance = piece.reflet
		p.TopSurface = Enum.SurfaceType.Smooth
		p.BottomSurface = Enum.SurfaceType.Smooth
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.Massless = true
		p.CFrame = main.CFrame * prise * piece.place
		if i == 1 then -- entre ces deux points, le client dessine la traînée
			for nom, z in ({ Base = c.arme.base, Bout = c.arme.bout } :: { [string]: number }) do
				local point = Instance.new("Attachment")
				point.Name = nom
				point.CFrame = piece.place:Inverse() * CFrame.new(0, 0, z)
				point.Parent = p
			end
		end
		local soudure = Instance.new("WeldConstraint")
		soudure.Part0 = main
		soudure.Part1 = p
		soudure.Parent = p
		p.Parent = dossier
	end
	dossier.Parent = c.modele
end

-- La technique d'un numéro, qui peut changer pendant un éveil.
function Combat.technique(c: Combattant, numero: number): any
	local pouvoir = Pouvoirs.liste[c.pouvoir]
	return (c.mode and pouvoir.eveil and pouvoir.eveil.competences[numero]) or pouvoir.competences[numero]
end

function Combat.inscrire(modele: Model, joueur: Player?, nom: string, pouvoir: string, arme: string): Combattant?
	local humanoide = modele:FindFirstChildOfClass("Humanoid")
	local racine = modele:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not humanoide or not racine or humanoide.Health <= 0 then
		return nil
	end
	if Combat.combattants[modele] then
		Combat.retirer(modele)
	end
	local maintenant = os.clock()
	humanoide.UseJumpPower = false
	humanoide.MaxHealth = Reglages.pv
	humanoide.Health = Reglages.pv
	humanoide.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOn

	local c: Combattant = {
		modele = modele, humanoide = humanoide, racine = racine, joueur = joueur,
		nom = nom, pouvoir = pouvoir, vivant = true,
		etourdiJusqua = 0, debutChaine = 0, occupeJusqua = 0, armureJusqua = 0,
		invincibleJusqua = maintenant + Reglages.protectionApparition,
		jeton = 0, combo = 0, dernierCoup = 0, prochainCoup = 0, prochaineEsquive = 0,
		recharges = {}, enGarde = false, garde = Reglages.garde, energie = Reglages.energieDepart, concentre = false,
		lentJusqua = 0, voileJusqua = 0, barriereJusqua = 0, figeJusqua = 0,
		contreJusqua = 0, contreBonus = 1, eveilJusqua = 0, eveilBonus = 1, eveilAllure = 1, passe = {},
		armeId = Pouvoirs.liste[pouvoir].arme or arme, arme = nil,
		perdus = {}, abimes = {}, usure = {}, quandMembre = 0, repousse = 0,
		saigne = 0, saigneAuteur = nil, prochainBandage = 0, bandageJusqua = 0, hauteurHanche = nil,
		mode = false, prochainMode = 0, armure = 1, drain = 0, bonusVoile = 1, transparences = {},
		bruleJusqua = 0, bruleForce = 0, bruleAuteur = nil, agresseur = nil, agresseurQuand = 0,
	}
	Combat.combattants[modele] = c
	Combat.armer(c)
	-- Les débris ne bousculent pas les personnages.
	for _, piece in modele:GetDescendants() do
		if piece:IsA("BasePart") then
			piece.CollisionGroup = "Combattants"
		end
	end
	modele:SetAttribute("Pouvoir", pouvoir)
	modele:SetAttribute("Energie", Reglages.energieDepart)
	modele:SetAttribute("Concentre", false)
	modele:SetAttribute("EnGarde", false)
	modele:SetAttribute("Etourdi", false)
	modele:SetAttribute("Combattant", true)

	humanoide.Died:Connect(function()
		if c.vivant and Combat.combattants[modele] == c then
			local auteur = if ilYaMoinsDe(c.agresseurQuand, 10) then c.agresseur else nil
			Combat.retirer(modele)
			Combat.effet("ko", racine.Position, pouvoir)
			Combat.surKO(c, auteur)
		end
	end)
	return c
end

function Combat.retirer(modele: Model)
	local c = Combat.combattants[modele]
	if c then
		Combat.finVoile(c)
		c.vivant = false
		c.jeton += 1
		Combat.combattants[modele] = nil
		modele:SetAttribute("Combattant", nil)
		modele:SetAttribute("EnGarde", false)
		modele:SetAttribute("Etourdi", false)
	end
end

function Combat.peutAgir(c: Combattant): boolean
	local t = os.clock()
	return c.vivant and not c.enGarde and t >= c.etourdiJusqua and t >= c.occupeJusqua
end

-- Un joueur contrôle la physique de son personnage : c'est son client qui applique la poussée.
function Combat.pousser(c: Combattant, vitesse: Vector3, duree: number)
	if c.joueur then
		Retour:FireClient(c.joueur, "elan", vitesse, duree)
	else
		Impulsion(c.racine, vitesse, duree)
	end
end

function Combat.voiler(c: Combattant, duree: number, bonus: number)
	Combat.finVoile(c)
	c.voileJusqua = os.clock() + duree
	c.bonusVoile = bonus
	for _, piece in c.modele:GetDescendants() do
		if piece:IsA("BasePart") or piece:IsA("Decal") then
			local visible = piece :: any
			if visible.Transparency < 1 then
				c.transparences[visible] = visible.Transparency
				visible.Transparency = 0.94
			end
		end
	end
	c.humanoide.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
end

function Combat.finVoile(c: Combattant)
	if c.voileJusqua == 0 then
		return
	end
	c.voileJusqua = 0
	c.bonusVoile = 1
	for piece, valeur in c.transparences do
		piece.Transparency = valeur
	end
	c.transparences = {}
	c.humanoide.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.Viewer
	Combat.effet("apparait", c.racine.Position, c.pouvoir)
end

function Combat.eveiller(c: Combattant, duree: number, bonus: number, allure: number)
	c.eveilJusqua = os.clock() + duree
	c.eveilBonus = bonus
	c.eveilAllure = allure
	c.modele:SetAttribute("Eveil", true)
end

function Combat.finEveil(c: Combattant)
	if c.eveilJusqua > 0 then
		c.eveilJusqua = 0
		c.modele:SetAttribute("Eveil", nil)
		if c.mode then
			c.mode = false
			c.armure, c.drain = 1, 0
			c.recharges = {}
			c.modele:SetAttribute("Mode", nil)
			local parure = c.modele:FindFirstChild("Parure")
			if parure then
				parure:Destroy()
			end
			Combat.effet("finTransformation", c.modele, c.pouvoir)
		end
	end
end

-- Maintenir la concentration recharge vite, mais laisse presque immobile et sans défense.
function Combat.concentrer(c: Combattant, actif: boolean)
	if actif and (not Combat.peutAgir(c) or c.energie >= 100) then
		return
	end
	if c.concentre ~= actif then
		c.concentre = actif
		c.modele:SetAttribute("Concentre", actif)
		if actif then
			Combat.finVoile(c)
			c.barriereJusqua, c.contreJusqua = 0, 0
		end
	end
end

-- Ce que coûte une technique à cet instant.
function Combat.cout(c: Combattant, tech: any): number
	return if c.mode then math.floor(tech.cout * Reglages.coutEveille + 0.5) else tech.cout
end

local function etourdir(c: Combattant, duree: number)
	local t = os.clock()
	if t < c.armureJusqua then
		return
	end
	Combat.concentrer(c, false)
	if t > c.etourdiJusqua + 0.6 then
		c.debutChaine = t
	elseif t - c.debutChaine > Reglages.etourdiMax then
		return
	end
	c.etourdiJusqua = math.max(c.etourdiJusqua, t + duree)
	c.jeton += 1
	c.occupeJusqua = 0
	c.modele:SetAttribute("Etourdi", true)
end

function Combat.donnerEnergie(c: Combattant, gain: number)
	c.energie = math.clamp(c.energie + gain, 0, 100)
	c.modele:SetAttribute("Energie", math.floor(c.energie))
end

-- Un coup violent envoie la cible à travers les murs.
local function projeter(auteur: Combattant, cible: Combattant, direction: Vector3)
	task.spawn(function()
		local blesse = false
		for _ = 1, 8 do
			if not cible.vivant then
				return
			end
			if Combat.casser(cible.racine.Position + direction * 3, 3.8, auteur) > 0 and not blesse then
				blesse = true
				Combat.blesser(auteur, cible, { degats = Reglages.degatsMur, etourdit = 0.5, percute = true })
			end
			task.wait(0.06)
		end
	end)
end

-- Renvoie vrai si le coup a porté (même bloqué).
function Combat.blesser(auteur: Combattant, cible: Combattant, coup: Coup): boolean
	local t = os.clock()
	if coup.annule and cible.vivant and cible ~= auteur then
		cible.barriereJusqua = 0
		cible.contreJusqua = 0
		if not cible.mode then
			Combat.finEveil(cible)
		end
	end
	if cible.vivant and cible ~= auteur and t < cible.contreJusqua and not coup.renvoi and not coup.percute then
		cible.contreJusqua = 0
		local ecart = (auteur.racine.Position - cible.racine.Position) * Vector3.new(1, 0, 1)
		local dir = if ecart.Magnitude > 0.1 then ecart.Unit else cible.racine.CFrame.LookVector
		Combat.effet("riposte", cible.modele, auteur.racine.Position, cible.pouvoir)
		Combat.blesser(cible, auteur, {
			degats = math.max(coup.degats * cible.contreBonus, 12),
			etourdit = 0.9,
			pousse = dir * 60 + Vector3.new(0, 20, 0),
			fort = true,
			renvoi = true,
		})
		return false
	end
	if cible.vivant and cible ~= auteur and t < cible.barriereJusqua then
		Combat.effet("bloque", cible.modele, cible.pouvoir)
		return false
	end
	if not cible.vivant or cible == auteur or t < cible.invincibleJusqua then
		return false
	end
	cible.agresseur = auteur
	cible.agresseurQuand = t
	auteur.invincibleJusqua = math.min(auteur.invincibleJusqua, t)

	local degats = coup.degats
	if auteur.voileJusqua > 0 then
		degats *= auteur.bonusVoile
		Combat.finVoile(auteur)
	end

	if t < auteur.eveilJusqua and not coup.percute then
		degats *= auteur.eveilBonus
	end

	if cible.enGarde and not coup.perceGarde then
		local versAuteur = (auteur.racine.Position - cible.racine.Position) * Vector3.new(1, 0, 1)
		local deFace = versAuteur.Magnitude < 0.1
			or versAuteur.Unit:Dot(cible.racine.CFrame.LookVector) > -0.1
		if deFace then
			-- D'un seul bras, la garde tient moins longtemps.
			cible.garde -= if coup.brise then 1000 else degats * (if Combat.mains(cible) < 2 then 1.7 else 1)
			if cible.garde > 0 then
				-- Les dégâts de garde ne tuent jamais.
				local pv = cible.humanoide.Health
				cible.humanoide.Health = math.max(math.min(pv, 1), pv - degats * Reglages.degatsBloques)
				Combat.effet("bloque", cible.modele, cible.pouvoir)
			else
				Combat.garder(cible, false)
				etourdir(cible, Reglages.etourdiGardeBrisee)
				Combat.effet("gardeBrisee", cible.modele)
			end
			return true
		end
	end

	degats *= cible.armure
	Combat.garder(cible, false)
	Combat.finVoile(cible)
	if coup.etourdit then
		etourdir(cible, coup.etourdit)
	end
	if coup.brule then
		cible.bruleJusqua = t + 3
		cible.bruleForce = coup.brule
		cible.bruleAuteur = auteur
	end
	if coup.ralentit then
		cible.lentJusqua = math.max(cible.lentJusqua, t + coup.ralentit)
	end
	if coup.pousse and t >= cible.armureJusqua then
		Combat.pousser(cible, coup.pousse, 0.18)
		local plat = coup.pousse * Vector3.new(1, 0, 1)
		if plat.Magnitude > 35 and not coup.percute then
			projeter(auteur, cible, plat.Unit)
		end
	end
	-- Se battre au corps à corps nourrit les techniques.
	if coup.corps then
		Combat.donnerEnergie(auteur, Reglages.energieParCoup)
	end
	Combat.donnerEnergie(cible, degats * Reglages.energieParDegatSubi)
	if coup.vol and auteur.vivant then
		auteur.humanoide.Health = math.min(Reglages.pv, auteur.humanoide.Health + degats * coup.vol)
	end
	Combat.effet("touche", cible.modele, degats, auteur.pouvoir, coup.fort == true, auteur.modele, coup.tranchant == true)
	Combat.surBlessure(auteur, cible, coup, degats)
	-- En dernier : un K.O. retire la cible du registre.
	cible.humanoide.Health = math.max(0, cible.humanoide.Health - degats)
	return true
end

function Combat.garder(c: Combattant, actif: boolean)
	if actif and (not Combat.peutAgir(c) or c.garde < 8 or Combat.mains(c) == 0) then
		return
	end
	if c.enGarde ~= actif then
		c.enGarde = actif
		c.modele:SetAttribute("EnGarde", actif)
		if actif then
			Combat.concentrer(c, false)
			Combat.finVoile(c)
		end
	end
end

function Combat.frapper(c: Combattant, direction: Vector3)
	local t = os.clock()
	-- Petite tolérance : les demandes du client n'arrivent pas à intervalle parfait.
	if not Combat.peutAgir(c) or t < c.prochainCoup - 0.07 then
		return
	end
	local arme = c.arme
	c.combo = if t - c.dernierCoup < Reglages.fenetreCombo then c.combo % 4 + 1 else 1
	c.dernierCoup = t
	c.barriereJusqua = 0
	c.contreJusqua = 0
	c.prochainCoup = t + (if c.combo == 4 then arme.delaiFin else arme.delai)
	local combo, jeton = c.combo, c.jeton
	Combat.concentrer(c, false)
	Combat.effet("frappe", c.modele, arme.gestes[combo], arme.impact)
	if not c.joueur then
		Combat.pousser(c, direction * 16, 0.1)
	end

	-- Un bras en moins, ou amoché, frappe moins fort.
	local force = ({ [0] = 0.5, 0.78, 1 })[Combat.mains(c)] :: number
	for m in c.abimes do
		if m == "BD" or m == "BG" then
			force *= 0.88
		end
	end
	if c.armeId ~= "mains" then
		force *= Pouvoirs.liste[c.pouvoir].bonusArme or 1
	end

	task.delay(arme.impact, function()
		if not c.vivant or c.jeton ~= jeton then
			return
		end
		local origine = c.racine.Position
		for _, cible in Combat.copie() do
			local ecart = cible.racine.Position - origine
			local plat = Vector3.new(ecart.X, 0, ecart.Z)
			local distance = plat.Magnitude
			if cible ~= c and distance < arme.portee and math.abs(ecart.Y) < 7
				and (distance < 2.5 or plat.Unit:Dot(direction) > arme.ouverture) then
				Combat.blesser(c, cible, {
					degats = arme.degats[combo] * force,
					etourdit = arme.etourdit,
					tranchant = arme.tranchant,
					pousse = if combo == 4 then direction * arme.repousse + Vector3.new(0, 22, 0) else direction * 12,
					fort = combo == 4,
					corps = true,
				})
			end
		end
		-- Les poings cassent aussi le décor, surtout le dernier coup.
		Combat.casser(c.racine.Position + direction * 4 + Vector3.new(0, 1, 0), (if combo == 4 then 4.5 else 2.6) * math.sqrt(arme.casse), c)
	end)
end

function Combat.esquiver(c: Combattant, direction: Vector3)
	local t = os.clock()
	local jambes = Combat.jambes(c)
	if not Combat.peutAgir(c) or t < c.prochaineEsquive or jambes == 0 then
		return
	end
	Combat.concentrer(c, false)
	c.prochaineEsquive = t + Reglages.rechargeEsquive
	c.invincibleJusqua = math.max(c.invincibleJusqua, t + Reglages.invincibleEsquive)
	Combat.effet("esquive", c.modele, c.pouvoir)
	if c.joueur then
		Retour:FireClient(c.joueur, "recharge", 5, Reglages.rechargeEsquive)
	end
	Combat.pousser(c, direction * Reglages.vitesseEsquive * (if jambes == 1 then 0.6 else 1), Reglages.dureeEsquive)
end

-- Copie de la liste : un K.O. pendant une boucle modifie le registre.
function Combat.copie(): { Combattant }
	local liste = {}
	for _, c in Combat.combattants do
		table.insert(liste, c)
	end
	return liste
end

function Combat.dansRayon(centre: Vector3, rayon: number, hauteur: number, sauf: Combattant): { Combattant }
	local liste = {}
	for _, c in Combat.copie() do
		local ecart = c.racine.Position - centre
		if c ~= sauf and Vector3.new(ecart.X, 0, ecart.Z).Magnitude <= rayon and math.abs(ecart.Y) <= hauteur then
			table.insert(liste, c)
		end
	end
	return liste
end

local function vitesseVoulue(c: Combattant, t: number): number
	if t < c.etourdiJusqua or t < c.figeJusqua then
		return 0
	end
	local v = if c.enGarde then Reglages.vitesseGarde elseif c.concentre then Reglages.vitesseConcentration else Reglages.vitesse
	v *= ({ [0] = 0.3, 0.62, 1 })[Combat.jambes(c)] :: number
	for m in c.abimes do
		if m == "JD" or m == "JG" then
			v *= 0.88
		end
	end
	if t < c.bandageJusqua then
		v *= 0.35
	end
	if t < c.eveilJusqua then
		v *= c.eveilAllure
	end
	if t < c.lentJusqua then
		v *= 0.5
	elseif c.voileJusqua > 0 then
		v *= 1.3
	end
	return v
end

function Combat.pas(dt: number)
	local t = os.clock()
	for _, c in Combat.copie() do
		if c.racine.Position.Y < Reglages.profondeurMort then
			c.humanoide.Health = 0
			continue
		end
		if c.voileJusqua > 0 and t > c.voileJusqua then
			Combat.finVoile(c)
		end
		if c.eveilJusqua > 0 and t > c.eveilJusqua then
			Combat.finEveil(c)
		end
		if c.drain > 0 then -- un éveil qui consume, sans jamais tuer
			c.humanoide.Health = math.max(math.min(c.humanoide.Health, 1), c.humanoide.Health - c.drain * dt)
		end
		local dernier = c.passe[#c.passe]
		if not dernier or t - dernier.t > 0.25 then
			-- Jamais de souvenir en pleine chute dans le vide.
			if c.racine.Position.Y > -3 then
				table.insert(c.passe, { t = t, position = c.racine.Position, pv = c.humanoide.Health })
			end
			while c.passe[1] and t - c.passe[1].t > 4 do
				table.remove(c.passe, 1)
			end
		end
		if t < c.bruleJusqua then
			local pv = c.humanoide.Health - c.bruleForce * dt
			if c.bruleAuteur then
				c.agresseur = c.bruleAuteur
				c.agresseurQuand = t
			end
			c.humanoide.Health = math.max(0, pv)
			if pv <= 0 then
				continue
			end
		end
		if not c.enGarde then
			c.garde = math.min(Reglages.garde, c.garde + Reglages.gardeParSeconde * dt)
		end
		Combat.donnerEnergie(c, (if c.concentre then Reglages.energieConcentration else Reglages.energieParSeconde) * dt)
		if c.concentre and c.energie >= 100 then
			Combat.concentrer(c, false)
		end
		local etourdi = t < c.etourdiJusqua
		if c.modele:GetAttribute("Etourdi") ~= etourdi then
			c.modele:SetAttribute("Etourdi", etourdi)
		end
		local v = vitesseVoulue(c, t)
		if c.humanoide.WalkSpeed ~= v then
			c.humanoide.WalkSpeed = v
			c.humanoide.JumpHeight = if v == 0 then 0 else ({ [0] = 0, 5, 9 })[Combat.jambes(c)]
		end
	end
end

-- Durée depuis la dernière agression subie, pour empêcher de fuir par le menu.
function Combat.auCalme(c: Combattant): boolean
	return not ilYaMoinsDe(c.agresseurQuand, Reglages.delaiRetourMenu)
end

function Combat.donneesPouvoir(c: Combattant): any
	return Pouvoirs.liste[c.pouvoir]
end

return Combat
