--!strict
-- Commandes du joueur, visée et caméra. Les demandes partent au serveur, qui décide.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Reseau = ReplicatedStorage:WaitForChild("Reseau")
local Armes = require(Partage:WaitForChild("Armes")) :: any
local Reglages = require(Partage:WaitForChild("Reglages")) :: any
local Impulsion = require(Partage:WaitForChild("Impulsion")) :: any
local Postures = require(script.Parent:WaitForChild("Postures")) :: any
local Effets = require(script.Parent:WaitForChild("Effets")) :: any
local Interface = require(script.Parent:WaitForChild("Interface")) :: any
local Action = Reseau:WaitForChild("Action") :: RemoteEvent
local Effet = Reseau:WaitForChild("Effet") :: RemoteEvent
local Retour = Reseau:WaitForChild("Retour") :: RemoteEvent

local moi = Players.LocalPlayer
local appuis: { [string]: boolean } = {}
local prochainCoup, dernierCoup, combo = 0, 0, 0
local prochaineGarde = 0

local TOUCHES: { [Enum.KeyCode]: string } = {
	[Enum.KeyCode.E] = "technique1",
	[Enum.KeyCode.R] = "technique2",
	[Enum.KeyCode.F] = "technique3",
	[Enum.KeyCode.G] = "technique4",
	[Enum.KeyCode.Q] = "esquive",
	[Enum.KeyCode.C] = "garde",
	[Enum.KeyCode.X] = "concentre",
	[Enum.KeyCode.Y] = "eveil",
	[Enum.KeyCode.H] = "bandage",
	-- Manette
	[Enum.KeyCode.ButtonR2] = "coup",
	[Enum.KeyCode.ButtonX] = "technique1",
	[Enum.KeyCode.ButtonY] = "technique2",
	[Enum.KeyCode.ButtonR1] = "technique3",
	[Enum.KeyCode.ButtonL1] = "technique4",
	[Enum.KeyCode.ButtonB] = "esquive",
	[Enum.KeyCode.ButtonL2] = "garde",
	[Enum.KeyCode.DPadLeft] = "concentre",
	[Enum.KeyCode.DPadUp] = "eveil",
	[Enum.KeyCode.DPadDown] = "bandage",
}

local function corps(): (Model?, BasePart?)
	local modele = moi.Character
	if modele and modele:GetAttribute("Combattant") then
		return modele, modele:FindFirstChild("HumanoidRootPart") :: BasePart?
	end
	return nil, nil
end

-- Point visé dans le monde, avec une petite aide quand un adversaire est près du viseur.
local function viser(racine: BasePart): Vector3
	local camera = workspace.CurrentCamera
	local souris = UserInputService.MouseEnabled and UserInputService:GetLastInputType() ~= Enum.UserInputType.Gamepad1
	local viseur = if souris then UserInputService:GetMouseLocation() else camera.ViewportSize * Vector2.new(0.5, 0.45)
	local tolerance = if souris then 75 else camera.ViewportSize.X * 0.35
	local meilleur: Vector3?, score = nil, tolerance
	for _, modele in Postures.combattants() do
		local cible = modele:FindFirstChild("HumanoidRootPart") :: BasePart?
		if cible and modele ~= moi.Character then
			local ecran, visible = camera:WorldToViewportPoint(cible.Position)
			local distance = (cible.Position - racine.Position).Magnitude
			if visible and distance < 140 then
				local d = (Vector2.new(ecran.X, ecran.Y) - viseur).Magnitude
				-- Sans souris, on préfère aussi les adversaires proches.
				if not souris then
					d += distance * 2
				end
				if d < score then
					meilleur, score = cible.Position, d
				end
			end
		end
	end
	if meilleur then
		return meilleur
	end
	if not souris then
		return racine.Position + camera.CFrame.LookVector * Vector3.new(1, 0, 1) * 40
	end
	local rayon = camera:ViewportPointToRay(viseur.X, viseur.Y)
	local filtre = RaycastParams.new()
	filtre.FilterDescendantsInstances = { moi.Character :: any, Effets.dossier }
	local touche = workspace:Raycast(rayon.Origin, rayon.Direction * 600, filtre)
	return if touche then touche.Position else rayon.Origin + rayon.Direction * 200
end

local function seTourner(racine: BasePart, point: Vector3): Vector3
	local plat = (point - racine.Position) * Vector3.new(1, 0, 1)
	if plat.Magnitude < 0.5 then
		return racine.CFrame.LookVector
	end
	racine.CFrame = CFrame.lookAt(racine.Position, racine.Position + plat)
	return plat.Unit
end

local function libre(modele: Model): boolean
	return not modele:GetAttribute("Etourdi") and not modele:GetAttribute("EnGarde")
end

local function frapper()
	local modele, racine = corps()
	local t = os.clock()
	if not modele or not racine or t < prochainCoup or not libre(modele) then
		return
	end
	local arme = Armes.liste[(modele:GetAttribute("Arme") :: any) or "mains"]
	combo = if t - dernierCoup < Reglages.fenetreCombo then combo % 4 + 1 else 1
	dernierCoup = t
	prochainCoup = t + (if combo == 4 then arme.delaiFin else arme.delai)
	local direction = seTourner(racine, viser(racine))
	Effets.posture(modele, arme.gestes[combo], arme.impact, nil, true)
	Impulsion(racine, direction * 16, 0.1)
	Action:FireServer("coup", direction)
end

local function agir(nom: string, appui: boolean)
	appuis[nom] = appui
	local modele, racine = corps()
	if not modele or not racine then
		return
	end
	if nom == "garde" then
		if not appui then
			Action:FireServer("garde", false)
		end
	elseif nom == "concentre" then
		Action:FireServer("concentre", appui)
		prochaineGarde = os.clock() + 0.25
	elseif not appui then
		return
	elseif nom == "coup" then
		frapper()
	elseif nom == "eveil" or nom == "bandage" then
		Action:FireServer(nom)
	elseif nom == "esquive" then
		local humanoide = modele:FindFirstChildOfClass("Humanoid")
		local sens = if humanoide and humanoide.MoveDirection.Magnitude > 0.1 then humanoide.MoveDirection else racine.CFrame.LookVector
		Action:FireServer("esquive", sens)
	elseif libre(modele) then
		if not Interface.payer(tonumber(string.sub(nom, -1))) then
			return
		end
		local point = viser(racine)
		seTourner(racine, point)
		Action:FireServer("technique", tonumber(string.sub(nom, -1)), point)
	end
end
Interface.surAction = agir

UserInputService.InputBegan:Connect(function(entree, dejaPris)
	if dejaPris then
		return
	end
	if entree.UserInputType == Enum.UserInputType.MouseButton1 then
		agir("coup", true)
	elseif entree.KeyCode == Enum.KeyCode.B then
		if not Interface.menuOuvert() then
			Interface.demanderMenu()
		end
	elseif TOUCHES[entree.KeyCode] then
		agir(TOUCHES[entree.KeyCode], true)
	end
end)

UserInputService.InputEnded:Connect(function(entree)
	if entree.UserInputType == Enum.UserInputType.MouseButton1 then
		agir("coup", false)
	elseif TOUCHES[entree.KeyCode] then
		agir(TOUCHES[entree.KeyCode], false)
	end
end)

UserInputService.WindowFocusReleased:Connect(function()
	for nom in appuis do
		agir(nom, false)
	end
end)

Effet.OnClientEvent:Connect(function(nom: string, ...: any)
	if nom == "journal" then
		Interface.noter(...)
	else
		Effets.jouer(nom, ...)
	end
end)

Retour.OnClientEvent:Connect(function(quoi: string, a: any, b: any, c: any)
	if quoi == "elan" then
		local _, racine = corps()
		if racine then
			Impulsion(racine, a, b)
		end
	elseif quoi == "recharge" then
		Interface.recharge(a, b)
	elseif quoi == "gain" then
		local titre = if c >= 2 then `K.O. x{c} !` else "K.O. !"
		Interface.annoncer(titre, `{a}  ·  +{b} éclats`, Color3.fromRGB(255, 214, 110))
	elseif quoi == "message" then
		Interface.annoncer("", a)
	end
end)

-- Les recharges repartent de zéro à chaque nouvelle vie.
moi.CharacterAdded:Connect(function()
	for _, i in { 1, 2, 3, 4, 5, 8, 9 } do
		Interface.recharge(i, 0.01)
	end
end)

local enMenu = false
RunService:BindToRenderStep("Eveil", Enum.RenderPriority.Camera.Value - 1, function()
	local camera = workspace.CurrentCamera
	if Interface.menuOuvert() then
		-- Tour de l'arène derrière le menu.
		enMenu = true
		local angle = os.clock() * 0.06
		camera.CameraType = Enum.CameraType.Scriptable
		camera.CFrame = CFrame.lookAt(Vector3.new(math.cos(angle) * 165, 92, math.sin(angle) * 165), Vector3.new(0, 8, 0))
	elseif enMenu then
		enMenu = false
		camera.CameraType = Enum.CameraType.Custom
		local modele = moi.Character
		if modele then
			camera.CameraSubject = modele:FindFirstChildOfClass("Humanoid") :: any
		end
	end

	Interface.pas(moi.Character)

	-- Touches maintenues : le combo continue et la garde se relève dès que possible.
	if appuis.coup then
		frapper()
	end
	local modele = corps()
	if appuis.garde and modele and libre(modele) and os.clock() > prochaineGarde then
		prochaineGarde = os.clock() + 0.12
		Action:FireServer("garde", true)
	elseif appuis.concentre and modele and libre(modele) and not modele:GetAttribute("Concentre") and os.clock() > prochaineGarde
		and ((modele:GetAttribute("Energie") :: any) or 0) < 95 then
		-- Interrompu par un coup : on reprend tant que la touche est tenue.
		prochaineGarde = os.clock() + 0.25
		Action:FireServer("concentre", true)
	end
end)
