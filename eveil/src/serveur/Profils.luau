--!strict
-- Sauvegarde des joueurs : éclats, expérience, K.O., pouvoirs débloqués.
-- Si le chargement échoue, le joueur joue quand même mais rien n'est enregistré,
-- pour ne jamais écraser une vraie sauvegarde avec un profil vide.
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Armes = require(Partage:WaitForChild("Armes")) :: any
local Pouvoirs = require(Partage:WaitForChild("Pouvoirs")) :: any
local Reglages = require(Partage:WaitForChild("Reglages")) :: any

export type Profil = {
	eclats: number,
	xp: number,
	ko: number,
	pouvoir: string,
	debloques: { [string]: boolean },
	arme: string,
	armes: { [string]: boolean },
}

local Profils = {}
local charges: { [Player]: Profil } = {}
local sauvables: { [Player]: boolean } = {}

local magasin: DataStore? = nil
do
	local ok, resultat = pcall(function()
		return DataStoreService:GetDataStore("Profils_v1")
	end)
	if ok then
		magasin = resultat
	else
		warn("[Éveil] Sauvegarde désactivée : publie le jeu et active « Studio Access to API Services » pour la tester.")
	end
end

local function neuf(): Profil
	return { eclats = 0, xp = 0, ko = 0, pouvoir = "brasier", debloques = {}, arme = "mains", armes = {} }
end

local function cle(joueur: Player): string
	return "joueur_" .. joueur.UserId
end

-- Niveau n atteint à 50·n·(n-1) points d'expérience.
function Profils.niveau(xp: number): number
	return math.floor((1 + math.sqrt(1 + xp * 4 / 50)) / 2)
end

-- Le créateur du jeu essaie tout, partout ; les autres joueurs débloquent avec leurs éclats.
local function toutOuvert(joueur: Player): boolean
	return (Reglages.toutOuvertDansStudio == true and RunService:IsStudio())
		or (Reglages.toutOuvertAuCreateur == true and game.CreatorType == Enum.CreatorType.User and joueur.UserId == game.CreatorId)
end

function Profils.possede(joueur: Player, id: string): boolean
	local p = charges[joueur]
	return p ~= nil and (p.debloques[id] == true or Pouvoirs.liste[id].prix == 0 or toutOuvert(joueur))
end

function Profils.possedeArme(joueur: Player, id: string): boolean
	local p = charges[joueur]
	return p ~= nil and (p.armes[id] == true or Armes.liste[id].prix == 0 or toutOuvert(joueur))
end

function Profils.publier(joueur: Player)
	local p = charges[joueur]
	if not p then
		return
	end
	local niveau = Profils.niveau(p.xp)
	joueur:SetAttribute("Eclats", p.eclats)
	joueur:SetAttribute("Niveau", niveau)
	joueur:SetAttribute("Progres", (p.xp - 50 * niveau * (niveau - 1)) / (100 * niveau))
	joueur:SetAttribute("Pouvoir", p.pouvoir)
	joueur:SetAttribute("Arme", p.arme)
	for _, nom in Armes.ordre do
		joueur:SetAttribute("Arme_" .. nom, Profils.possedeArme(joueur, nom) or nil)
	end
	for _, nom in Pouvoirs.ordre do
		joueur:SetAttribute("Debloque_" .. nom, Profils.possede(joueur, nom) or nil)
	end
	local tableau = joueur:FindFirstChild("leaderstats")
	if tableau then
		(tableau:FindFirstChild("K.O.") :: IntValue).Value = p.ko;
		(tableau:FindFirstChild("Niveau") :: IntValue).Value = niveau
	end
end

function Profils.charger(joueur: Player): Profil
	local p = neuf()
	local store = magasin
	if store then
		local ok, donnees = false, nil :: any
		-- Dans Studio, un refus vient des réglages : inutile d'insister.
		for essai = 1, if RunService:IsStudio() then 1 else 3 do
			ok, donnees = pcall(function()
				return store:GetAsync(cle(joueur))
			end)
			if ok then
				break
			end
			task.wait(essai)
		end
		if ok then
			sauvables[joueur] = true
			if type(donnees) == "table" then
				p.eclats = donnees.eclats or 0
				p.xp = donnees.xp or 0
				p.ko = donnees.ko or 0
				for nom in donnees.debloques or {} do
					p.debloques[nom] = true
				end
				-- Un grimoire essayé dans Studio, ou retiré du jeu, n'est pas repris.
				if Pouvoirs.liste[donnees.pouvoir] and (p.debloques[donnees.pouvoir] or Pouvoirs.liste[donnees.pouvoir].prix == 0) then
					p.pouvoir = donnees.pouvoir
				end
				for nom in donnees.armes or {} do
					p.armes[nom] = true
				end
				if Armes.liste[donnees.arme] and (p.armes[donnees.arme] or Armes.liste[donnees.arme].prix == 0) then
					p.arme = donnees.arme
				end
			end
		else
			warn("[Éveil] Profil non chargé, progression non enregistrée :", donnees)
		end
	end
	if not joueur.Parent then
		sauvables[joueur] = nil
		return p
	end

	local tableau = Instance.new("Folder")
	tableau.Name = "leaderstats"
	for _, nom in { "K.O.", "Niveau" } do
		local valeur = Instance.new("IntValue")
		valeur.Name = nom
		valeur.Parent = tableau
	end
	tableau.Parent = joueur
	charges[joueur] = p
	Profils.publier(joueur)
	return p
end

function Profils.lire(joueur: Player): Profil?
	return charges[joueur]
end

function Profils.enregistrer(joueur: Player)
	local p, store = charges[joueur], magasin
	if not p or not store or not sauvables[joueur] then
		return
	end
	local ok, erreur = pcall(function()
		store:UpdateAsync(cle(joueur), function()
			return p :: any
		end)
	end)
	if not ok then
		warn("[Éveil] Échec de sauvegarde :", erreur)
	end
end

function Profils.oublier(joueur: Player)
	Profils.enregistrer(joueur)
	charges[joueur] = nil
	sauvables[joueur] = nil
end

task.spawn(function()
	while true do
		task.wait(120)
		for _, joueur in Players:GetPlayers() do
			Profils.enregistrer(joueur)
		end
	end
end)

game:BindToClose(function()
	local restants = 0
	for _, joueur in Players:GetPlayers() do
		restants += 1
		task.spawn(function()
			Profils.enregistrer(joueur)
			restants -= 1
		end)
	end
	local limite = os.clock() + 20
	while restants > 0 and os.clock() < limite do
		task.wait(0.1)
	end
end)

return Profils
