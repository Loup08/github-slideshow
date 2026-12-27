--!strict
-- Adversaires contrôlés par le serveur, pour jouer même seul.
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Reglages = require(Partage:WaitForChild("Reglages")) :: any
local Pouvoirs = require(Partage:WaitForChild("Pouvoirs")) :: any
local Armes = require(Partage:WaitForChild("Armes")) :: any
local Blessures = require(script.Parent:WaitForChild("Blessures")) :: any
local Eveils = require(script.Parent:WaitForChild("Eveils")) :: any
local Combat = require(script.Parent:WaitForChild("Combat")) :: any
local Competences = require(script.Parent:WaitForChild("Competences")) :: any

local NOMS = { "Kaïto", "Reina", "Sorano", "Akumi", "Tetsu", "Yuna", "Hibiki", "Nagare" }
local PEAUX = { Color3.fromRGB(245, 205, 170), Color3.fromRGB(205, 150, 110), Color3.fromRGB(130, 85, 60), Color3.fromRGB(255, 220, 190) }
-- Animations de base fournies par Roblox.
local COURSE, REPOS = "rbxassetid://507767714", "rbxassetid://507766388"

local Bots = {}
Bots.actifs = {} :: { [Model]: boolean }
local hasard = Random.new()
local numero = 0

local function piece(parent: Instance, tete: BasePart, taille: Vector3, cadre: CFrame, couleur: Color3)
	local p = Instance.new("WedgePart")
	p.Name = "Meche"
	p.Size = taille
	p.Color = couleur
	p.Material = Enum.Material.SmoothPlastic
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Massless = true
	p.CFrame = tete.CFrame * cadre
	local soudure = Instance.new("WeldConstraint")
	soudure.Part0 = tete
	soudure.Part1 = p
	soudure.Parent = p
	p.Parent = parent
end

-- Coiffure en pointes, à la couleur du pouvoir.
local function coiffer(modele: Model, pouvoir: any)
	local tete = modele:FindFirstChild("Head") :: BasePart?
	if not tete then
		return
	end
	for rang = 0, 2 do
		for i = 0, 5 do
			local tour = math.rad(i * 60 + rang * 30)
			local penche = math.rad(75 - rang * 32)
			local cadre = CFrame.new(0, 0.25 + rang * 0.15, 0.08)
				* CFrame.Angles(0, tour, 0)
				* CFrame.Angles(penche, 0, 0)
				* CFrame.new(0, 0.75, 0)
			-- Pas de mèche devant le visage.
			local devant = math.cos(tour) < -0.4
			if not (rang == 0 and devant) then
				local teinte = if (i + rang) % 3 == 0 then pouvoir.clair else pouvoir.couleur
				piece(modele, tete, Vector3.new(0.45, 0.95 + hasard:NextNumber(0, 0.4), 0.5), cadre, teinte)
			end
		end
	end
end

local function creerModele(nom: string, pouvoir: any): Model
	local description = Instance.new("HumanoidDescription")
	local peau = PEAUX[hasard:NextInteger(1, #PEAUX)]
	description.HeadColor = peau
	description.LeftArmColor = peau
	description.RightArmColor = peau
	description.TorsoColor = pouvoir.sombre
	description.LeftLegColor = Color3.fromRGB(30, 28, 38)
	description.RightLegColor = Color3.fromRGB(30, 28, 38)
	local modele = Players:CreateHumanoidModelFromDescriptionAsync(description, Enum.HumanoidRigType.R15)
	modele.Name = nom
	coiffer(modele, pouvoir)
	return modele
end

local function animer(humanoide: Humanoid)
	local animateur = humanoide:FindFirstChildOfClass("Animator") or Instance.new("Animator")
	animateur.Parent = humanoide
	local function piste(id: string): AnimationTrack
		local animation = Instance.new("Animation")
		animation.AnimationId = id
		local p = (animateur :: Animator):LoadAnimation(animation)
		p.Looped = true
		return p
	end
	local course, repos = piste(COURSE), piste(REPOS)
	repos:Play()
	humanoide.Running:Connect(function(vitesse)
		if vitesse > 1 then
			if not course.IsPlaying then
				course:Play(0.15)
			end
			course:AdjustSpeed(vitesse / 18)
		else
			course:Stop(0.15)
		end
	end)
end

local function plat(v: Vector3): Vector3
	return Vector3.new(v.X, 0, v.Z)
end

local function choisirCible(c: any): any
	local meilleure, score = nil, math.huge
	for _, autre in Combat.copie() do
		if autre ~= c and (autre.voileJusqua == 0) then
			local d = (autre.racine.Position - c.racine.Position).Magnitude
			-- On garde un peu de rancune envers le dernier agresseur.
			if autre == c.agresseur then
				d *= 0.7
			end
			if d < score then
				meilleure, score = autre, d
			end
		end
	end
	return meilleure
end

local filtre = RaycastParams.new()
filtre.FilterType = Enum.RaycastFilterType.Include
filtre.FilterDescendantsInstances = { workspace:WaitForChild("Carte") }

-- Va vers un point : tout droit si la voie est libre, sinon par un itinéraire.
local function allerVers(c: any, memoire: any, but: Vector3)
	local position = c.racine.Position
	local t = os.clock()
	if not workspace:Raycast(position, but - position, filtre) then
		memoire.chemin = nil
		c.humanoide:MoveTo(but)
		return
	end
	if t > memoire.prochainChemin then
		memoire.prochainChemin = t + 1.3
		task.spawn(function()
			local itineraire = PathfindingService:CreatePath({ AgentRadius = 2.2, AgentHeight = 5, AgentCanJump = true })
			local ok = pcall(function()
				itineraire:ComputeAsync(position, but)
			end)
			memoire.chemin = if ok and itineraire.Status == Enum.PathStatus.Success then itineraire:GetWaypoints() else nil
			memoire.etape = 2
		end)
	end
	local chemin = memoire.chemin
	if chemin and chemin[memoire.etape] then
		local point = chemin[memoire.etape]
		if plat(point.Position - position).Magnitude < 3 then
			memoire.etape += 1
			point = chemin[memoire.etape] or point
		end
		if point.Action == Enum.PathWaypointAction.Jump then
			c.humanoide.Jump = true
		end
		c.humanoide:MoveTo(point.Position)
	else
		c.humanoide:MoveTo(but)
	end
end

local function reflechir(c: any, memoire: any)
	local cible = choisirCible(c)
	local position = c.racine.Position
	if c.enGarde and os.clock() > memoire.finGarde then
		Combat.garder(c, false)
	end
	if not cible then
		allerVers(c, memoire, Vector3.new(0, position.Y, 20))
		return
	end
	local ecart = plat(cible.racine.Position - position)
	local distance = ecart.Magnitude
	local direction = if distance > 0.1 then ecart.Unit else c.racine.CFrame.LookVector

	-- Reprendre de l'énergie tant que personne n'approche.
	if c.concentre and (distance < 13 or c.energie > memoire.pleinA) then
		Combat.concentrer(c, false)
	end

	-- Rester loin du bord : on ne suit pas une cible qui tombe.
	local but = cible.racine.Position - direction * 4
	local limite = Reglages.demiVille - 7
	but = Vector3.new(math.clamp(but.X, -limite, limite), but.Y, math.clamp(but.Z, -limite, limite))
	local auBord = math.max(math.abs(position.X), math.abs(position.Z)) > limite + 2
	if distance > 5 or auBord then
		allerVers(c, memoire, but)
	else
		c.humanoide:MoveTo(position + c.racine.CFrame.RightVector * memoire.cote * 6)
	end

	-- Bloqué contre un obstacle : sauter et changer de côté.
	if distance > 8 and plat(position - memoire.position).Magnitude < 0.4 and c.humanoide.WalkSpeed > 0 then
		memoire.cote = -memoire.cote
		-- Rien ne vaut une porte qu'on fait soi-même.
		if Combat.peutAgir(c) and hasard:NextNumber() < 0.6 then
			Combat.frapper(c, direction)
		else
			c.humanoide.Jump = true
		end
	end
	memoire.position = position

	if not Combat.peutAgir(c) then
		return
	end
	if c.concentre then
		return
	end
	local de = hasard:NextNumber()

	-- Se protéger quand la cible frappe de près.
	if distance < 10 and os.clock() - cible.dernierCoup < 0.4 and de < 0.18 then
		Combat.garder(c, true)
		memoire.finGarde = os.clock() + hasard:NextNumber(0.4, 1)
		return
	end

	local imprecision = Vector3.new(hasard:NextNumber(-3, 3), 0, hasard:NextNumber(-3, 3))
	local visee = cible.racine.Position + imprecision
	if de < 0.15 and Eveils.possible(c) then
		Eveils.lancer(c)
		return
	end
	-- Hémorragie : se panser dès que l'adversaire est un peu loin.
	if c.saigne > 1 and distance > 14 and de < 0.4 then
		Blessures.bander(c)
		return
	end
	-- Riposte : la lever quand la cible frappe.
	for n, tech in Pouvoirs.liste[c.pouvoir].competences do
		if tech.genre == "contre" and distance < 11 and os.clock() - cible.dernierCoup < 0.35 and de < 0.3 then
			Competences.lancer(c, n, cible.racine.Position)
			return
		end
	end
	if distance > 20 and c.energie < 30 and de < 0.3 then
		memoire.pleinA = hasard:NextNumber(55, 100)
		Combat.concentrer(c, true)
		return
	end
	if memoire.economise and distance < 22 and de < 0.35 then
		c.racine.CFrame = CFrame.lookAt(position, position + direction)
		if Competences.lancer(c, 4, visee) then
			memoire.economise = false
			return
		elseif c.energie >= 100 then
			memoire.economise = false
		end
	end
	if os.clock() > memoire.prochaineTechnique and not memoire.economise then
		local n = hasard:NextInteger(1, 3)
		local tech = Combat.technique(c, n)
		local utile: number = if tech.genre == "autour" then tech.rayon - 3 elseif tech.genre == "voile" then 40 elseif tech.genre == "eveil" or tech.genre == "retour" then 40
			elseif tech.genre == "barriere" or tech.genre == "contre" then 12
			else tech.portee * 0.8
		-- À travers un mur : seulement de temps en temps, pour le plaisir de tout casser.
		local degage = not workspace:Raycast(position, cible.racine.Position - position, filtre)
		if distance < utile and (degage or de < 0.12) then
			c.racine.CFrame = CFrame.lookAt(position, position + direction)
			if Competences.lancer(c, n, visee) then
				memoire.prochaineTechnique = os.clock() + hasard:NextNumber(1.2, 3.2)
				-- De temps en temps, il garde tout pour son ultime.
				memoire.economise = hasard:NextNumber() < 0.2
				return
			end
		end
	end
	if distance < c.arme.portee - 1 and de < 0.7 then
		c.racine.CFrame = CFrame.lookAt(position, position + direction)
		Combat.frapper(c, direction)
	elseif distance > 25 and distance < 60 and de < 0.05 then
		Combat.esquiver(c, direction)
	end
end

-- Pioche sans remise : tous les grimoires passent avant qu'un seul revienne.
local pioche: { string } = {}
local function tirerPouvoir(): string
	if #pioche == 0 then
		pioche = table.clone(Pouvoirs.ordre)
	end
	return table.remove(pioche, hasard:NextInteger(1, #pioche)) :: string
end

function Bots.ajouter(placer: () -> CFrame)
	numero += 1
	local idPouvoir = tirerPouvoir()
	local nom = NOMS[(numero - 1) % #NOMS + 1] .. " (bot)"
	local ok, resultat = pcall(creerModele, nom, Pouvoirs.liste[idPouvoir])
	if not ok then
		warn("[Éveil] Bot non créé :", resultat)
		return
	end
	local modele = resultat :: Model
	Bots.actifs[modele] = true
	modele:PivotTo(placer())
	modele.Parent = workspace
	for _, p in modele:GetDescendants() do
		if p:IsA("BasePart") and p:CanSetNetworkOwnership() then
			p:SetNetworkOwner(nil)
		end
	end
	local c = Combat.inscrire(modele, nil, nom, idPouvoir, Armes.ordre[hasard:NextInteger(1, #Armes.ordre)])
	if not c then
		Bots.actifs[modele] = nil
		modele:Destroy()
		return
	end
	animer(c.humanoide)

	task.spawn(function()
		local memoire = { finGarde = 0, prochaineTechnique = os.clock() + 2, pleinA = 80, economise = false, cote = 1, position = Vector3.zero, prochainChemin = 0, etape = 2 }
		while c.vivant and modele.Parent do
			reflechir(c, memoire)
			task.wait(0.15)
		end
		Bots.actifs[modele] = nil
		task.wait(3)
		modele:Destroy()
	end)
end

function Bots.nombre(): number
	local n = 0
	for _ in Bots.actifs do
		n += 1
	end
	return n
end

-- Retire un bot, de préférence un qui ne se bat pas.
function Bots.retirerUn()
	for modele in Bots.actifs do
		local c = Combat.combattants[modele]
		if c and Combat.auCalme(c) then
			Bots.actifs[modele] = nil
			Combat.retirer(modele)
			modele:Destroy()
			return
		end
	end
end

return Bots
