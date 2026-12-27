--!strict
-- Règles du combat : qui peut agir, qui prend des dégâts, garde, étourdissement, K.O.
-- Tout se décide ici, sur le serveur. Le client ne fait que demander et afficher.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Reseau = ReplicatedStorage:WaitForChild("Reseau")
local Reglages = require(Partage:WaitForChild("Reglages")) :: any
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
	ult: number,
	lentJusqua: number,
	voileJusqua: number,
	barriereJusqua: number,
	figeJusqua: number,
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
	percute: boolean?, -- vient d'un choc contre un mur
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

function Combat.inscrire(modele: Model, joueur: Player?, nom: string, pouvoir: string): Combattant?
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
		recharges = {}, enGarde = false, garde = Reglages.garde, ult = 0,
		lentJusqua = 0, voileJusqua = 0, barriereJusqua = 0, figeJusqua = 0, bonusVoile = 1, transparences = {},
		bruleJusqua = 0, bruleForce = 0, bruleAuteur = nil, agresseur = nil, agresseurQuand = 0,
	}
	Combat.combattants[modele] = c
	-- Les débris ne bousculent pas les personnages.
	for _, piece in modele:GetDescendants() do
		if piece:IsA("BasePart") then
			piece.CollisionGroup = "Combattants"
		end
	end
	modele:SetAttribute("Pouvoir", pouvoir)
	modele:SetAttribute("Ult", 0)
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

local function etourdir(c: Combattant, duree: number)
	local t = os.clock()
	if t < c.armureJusqua then
		return
	end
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

local function chargerUlt(c: Combattant, gain: number)
	c.ult = math.clamp(c.ult + gain, 0, 100)
	c.modele:SetAttribute("Ult", math.floor(c.ult))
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

	if cible.enGarde and not coup.perceGarde then
		local versAuteur = (auteur.racine.Position - cible.racine.Position) * Vector3.new(1, 0, 1)
		local deFace = versAuteur.Magnitude < 0.1
			or versAuteur.Unit:Dot(cible.racine.CFrame.LookVector) > -0.1
		if deFace then
			cible.garde -= degats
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
	-- Un ultime ne recharge pas sa propre jauge.
	if not coup.ultime then
		chargerUlt(auteur, degats * Reglages.ultParDegatInflige)
	end
	chargerUlt(cible, degats * Reglages.ultParDegatSubi)
	Combat.effet("touche", cible.modele, degats, auteur.pouvoir, coup.fort == true, auteur.modele)
	-- En dernier : un K.O. retire la cible du registre.
	cible.humanoide.Health = math.max(0, cible.humanoide.Health - degats)
	return true
end

function Combat.garder(c: Combattant, actif: boolean)
	if actif and (not Combat.peutAgir(c) or c.garde < 8) then
		return
	end
	if c.enGarde ~= actif then
		c.enGarde = actif
		c.modele:SetAttribute("EnGarde", actif)
		if actif then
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
	c.combo = if t - c.dernierCoup < Reglages.fenetreCombo then c.combo % 4 + 1 else 1
	c.dernierCoup = t
	c.barriereJusqua = 0
	c.prochainCoup = t + (if c.combo == 4 then Reglages.delaiFinCombo else Reglages.delaiCoup)
	local combo, jeton = c.combo, c.jeton
	Combat.effet("posture", c.modele, "coup" .. combo)
	if not c.joueur then
		Combat.pousser(c, direction * 16, 0.1)
	end

	task.delay(0.1, function()
		if not c.vivant or c.jeton ~= jeton then
			return
		end
		local origine = c.racine.Position
		for _, cible in Combat.copie() do
			local ecart = cible.racine.Position - origine
			local plat = Vector3.new(ecart.X, 0, ecart.Z)
			local distance = plat.Magnitude
			if cible ~= c and distance < Reglages.porteeCoup and math.abs(ecart.Y) < 7
				and (distance < 2.5 or plat.Unit:Dot(direction) > 0.4) then
				Combat.blesser(c, cible, {
					degats = Reglages.degatsCombo[combo],
					etourdit = Reglages.etourdiCoup,
					pousse = if combo == 4 then direction * 58 + Vector3.new(0, 26, 0) else direction * 12,
					fort = combo == 4,
				})
			end
		end
		-- Les poings cassent aussi le décor, surtout le dernier coup.
		Combat.casser(c.racine.Position + direction * 4 + Vector3.new(0, 1, 0), if combo == 4 then 4.5 else 2.6, c)
	end)
end

function Combat.esquiver(c: Combattant, direction: Vector3)
	local t = os.clock()
	if not Combat.peutAgir(c) or t < c.prochaineEsquive then
		return
	end
	c.prochaineEsquive = t + Reglages.rechargeEsquive
	c.invincibleJusqua = math.max(c.invincibleJusqua, t + Reglages.invincibleEsquive)
	Combat.effet("esquive", c.modele, c.pouvoir)
	if c.joueur then
		Retour:FireClient(c.joueur, "recharge", 5, Reglages.rechargeEsquive)
	end
	Combat.pousser(c, direction * Reglages.vitesseEsquive, Reglages.dureeEsquive)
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
	local v = if c.enGarde then Reglages.vitesseGarde else Reglages.vitesse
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
		chargerUlt(c, Reglages.ultParSeconde * dt)
		local etourdi = t < c.etourdiJusqua
		if c.modele:GetAttribute("Etourdi") ~= etourdi then
			c.modele:SetAttribute("Etourdi", etourdi)
		end
		local v = vitesseVoulue(c, t)
		if c.humanoide.WalkSpeed ~= v then
			c.humanoide.WalkSpeed = v
			c.humanoide.JumpHeight = if v == 0 then 0 else 9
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
