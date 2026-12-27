--!strict
-- Point d'entrée du serveur : arrivée des joueurs, demandes des clients, bots, K.O.
local PhysicsService = game:GetService("PhysicsService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Reseau = ReplicatedStorage:WaitForChild("Reseau")
local Reglages = require(Partage:WaitForChild("Reglages")) :: any
local Armes = require(Partage:WaitForChild("Armes")) :: any
local Pouvoirs = require(Partage:WaitForChild("Pouvoirs")) :: any
local Combat = require(script.Parent:WaitForChild("Combat")) :: any
local Competences = require(script.Parent:WaitForChild("Competences")) :: any
local Bots = require(script.Parent:WaitForChild("Bots")) :: any
local Profils = require(script.Parent:WaitForChild("Profils")) :: any
local Blessures = require(script.Parent:WaitForChild("Blessures")) :: any
local Eveils = require(script.Parent:WaitForChild("Eveils")) :: any
local Ville = require(script.Parent:WaitForChild("Ville")) :: any
local Action = Reseau:WaitForChild("Action") :: RemoteEvent
local Menu = Reseau:WaitForChild("Menu") :: RemoteEvent
local Retour = Reseau:WaitForChild("Retour") :: RemoteEvent

Combat.casser = Ville.exploser
Combat.surBlessure = Blessures.entamer
Combat.surSoin = Blessures.toutSoigner
PhysicsService:RegisterCollisionGroup("Debris")
PhysicsService:RegisterCollisionGroup("Combattants")
PhysicsService:CollisionGroupSetCollidable("Debris", "Combattants", false)
PhysicsService:CollisionGroupSetCollidable("Debris", "Debris", false)

local apparitions = workspace:WaitForChild("Carte"):WaitForChild("Apparitions"):GetChildren() :: { any }
local hasard = Random.new()
local series: { [Player]: number } = {}

-- Le point d'apparition le plus éloigné des combattants.
local function placer(): CFrame
	local meilleur, score = apparitions[1], -1
	for _, point in apparitions do
		local proche = 200
		for _, c in Combat.copie() do
			proche = math.min(proche, (c.racine.Position - point.Position).Magnitude)
		end
		proche += hasard:NextNumber(0, 25)
		if proche > score then
			meilleur, score = point, proche
		end
	end
	local p = meilleur.Position + Vector3.new(0, 3, 0)
	return CFrame.lookAt(p, Vector3.new(0, p.Y, 0))
end

local function combattant(joueur: Player): any
	return if joueur.Character then Combat.combattants[joueur.Character] else nil
end

local function entrer(joueur: Player)
	local modele = joueur.Character
	local profil = Profils.lire(joueur)
	if not modele or not profil or combattant(joueur) then
		return
	end
	local c = Combat.inscrire(modele, joueur, joueur.DisplayName, profil.pouvoir, profil.arme)
	if c then
		modele:PivotTo(placer())
	end
end

local function surPersonnage(joueur: Player, modele: Model)
	modele:WaitForChild("Humanoid", 10)
	modele:WaitForChild("HumanoidRootPart", 10)
	-- Laisse Roblox poser le personnage sur son SpawnLocation avant de le déplacer.
	task.wait(0.2)
	if joueur:GetAttribute("EnArene") and joueur.Character == modele then
		entrer(joueur)
	end
end

local function surJoueur(joueur: Player)
	joueur:SetAttribute("EnArene", false)
	joueur.CharacterAdded:Connect(function(modele)
		surPersonnage(joueur, modele)
	end)
	Profils.charger(joueur)
end

Players.PlayerAdded:Connect(surJoueur)
for _, joueur in Players:GetPlayers() do
	task.spawn(surJoueur, joueur)
end

Players.PlayerRemoving:Connect(function(joueur)
	if joueur.Character then
		Combat.retirer(joueur.Character)
	end
	series[joueur] = nil
	Profils.oublier(joueur)
end)

Combat.surKO = function(victime: any, auteur: any)
	local serie = 0
	if victime.joueur then
		series[victime.joueur] = 0
	end
	if auteur and auteur.joueur then
		local joueur = auteur.joueur :: Player
		serie = (series[joueur] or 0) + 1
		series[joueur] = serie
		local profil = Profils.lire(joueur)
		if profil then
			local bot = victime.joueur == nil
			local gain = (if bot then Reglages.eclatsBot else Reglages.eclatsJoueur) + math.min(serie - 1, 5) * 3
			profil.eclats += gain
			profil.xp += if bot then Reglages.xpBot else Reglages.xpJoueur
			profil.ko += 1
			Profils.publier(joueur)
			Retour:FireClient(joueur, "gain", victime.nom, gain, serie)
		end
	end
	if auteur and auteur.vivant then
		auteur.humanoide.Health = math.min(Reglages.pv, auteur.humanoide.Health + Reglages.soinKO)
		Combat.donnerEnergie(auteur, Reglages.energieParKO)
		Blessures.soignerUn(auteur)
	end
	Combat.effet("journal", if auteur then auteur.nom else nil, victime.nom, if auteur then auteur.pouvoir else nil)
end

-- Les clients peuvent envoyer n'importe quoi : tout est vérifié avant usage.
local function vecteurValide(v: any): boolean
	return typeof(v) == "Vector3" and v.Magnitude == v.Magnitude and v.Magnitude < 5000
end

local compteurs: { [Player]: number } = setmetatable({}, { __mode = "k" }) :: any
task.spawn(function()
	while true do
		task.wait(1)
		table.clear(compteurs)
	end
end)
local function tropRapide(joueur: Player): boolean
	compteurs[joueur] = (compteurs[joueur] or 0) + 1
	return compteurs[joueur] > 40
end

Action.OnServerEvent:Connect(function(joueur: Player, quoi: any, a: any, b: any)
	local c = combattant(joueur)
	if not c or tropRapide(joueur) then
		return
	end
	if quoi == "garde" then
		Combat.garder(c, a == true)
	elseif quoi == "concentre" then
		Combat.concentrer(c, a == true)
	elseif quoi == "eveil" then
		Eveils.lancer(c)
	elseif quoi == "bandage" then
		Blessures.bander(c)
	elseif quoi == "coup" or quoi == "esquive" then
		if not vecteurValide(a) then
			return
		end
		local plat = Vector3.new(a.X, 0, a.Z)
		local direction = if plat.Magnitude > 0.05 then plat.Unit else c.racine.CFrame.LookVector
		if quoi == "coup" then
			Combat.frapper(c, direction)
		else
			Combat.esquiver(c, direction)
		end
	elseif quoi == "technique" then
		if (a == 1 or a == 2 or a == 3 or a == 4) and vecteurValide(b) then
			Competences.lancer(c, a, b)
		end
	end
end)

Menu.OnServerEvent:Connect(function(joueur: Player, quoi: any, id: any)
	local profil = Profils.lire(joueur)
	if not profil or tropRapide(joueur) then
		return
	end
	if quoi == "choisir" or quoi == "acheter" then
		local pouvoir = if type(id) == "string" then Pouvoirs.liste[id] else nil
		if not pouvoir or combattant(joueur) then
			return
		end
		if quoi == "acheter" and not Profils.possede(joueur, id) and profil.eclats >= pouvoir.prix then
			profil.eclats -= pouvoir.prix
			profil.debloques[id] = true
		end
		if Profils.possede(joueur, id) then
			profil.pouvoir = id
		end
		Profils.publier(joueur)
	elseif quoi == "arme" or quoi == "acheterArme" then
		local arme = if type(id) == "string" then Armes.liste[id] else nil
		if not arme or arme.cachee or combattant(joueur) then
			return
		end
		if quoi == "acheterArme" and not Profils.possedeArme(joueur, id) and profil.eclats >= arme.prix then
			profil.eclats -= arme.prix
			profil.armes[id] = true
		end
		if Profils.possedeArme(joueur, id) then
			profil.arme = id
		end
		Profils.publier(joueur)
	elseif quoi == "combattre" then
		joueur:SetAttribute("EnArene", true)
		entrer(joueur)
	elseif quoi == "quitter" then
		local c = combattant(joueur)
		if c and not Combat.auCalme(c) then
			Retour:FireClient(joueur, "message", "Tu es en plein combat !")
			return
		end
		joueur:SetAttribute("EnArene", false)
		if c then
			Combat.retirer(c.modele)
			joueur:LoadCharacterAsync()
		end
	end
end)

RunService.Heartbeat:Connect(function(dt)
	Combat.pas(dt)
	Blessures.pas(dt)
	Competences.pas(dt)
end)

task.spawn(function()
	while true do
		task.wait(1)
		Ville.entretenir()
	end
end)

-- Complète l'arène avec des bots, et les retire quand de vrais joueurs arrivent.
while true do
	task.wait(2)
	local presents = 0
	for _, joueur in Players:GetPlayers() do
		if joueur:GetAttribute("EnArene") then
			presents += 1
		end
	end
	local voulus = math.max(0, Reglages.combattantsMin - presents)
	local bots = Bots.nombre()
	if bots < voulus then
		Bots.ajouter(placer)
	elseif bots > voulus then
		Bots.retirerUn()
	end
end
