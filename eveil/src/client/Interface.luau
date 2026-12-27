--!strict
-- Menu de choix du pouvoir et affichage en combat. Tout est construit par le code.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local StarterGui = game:GetService("StarterGui")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Pouvoirs = require(Partage:WaitForChild("Pouvoirs")) :: any
local Menu = ReplicatedStorage:WaitForChild("Reseau"):WaitForChild("Menu") :: RemoteEvent

local moi = Players.LocalPlayer
local tactile = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled

local ENCRE = Color3.fromRGB(20, 15, 30)
local PAPIER = Color3.fromRGB(255, 246, 232)
local DOUX = Color3.fromRGB(196, 184, 208)
local TITRE, TEXTE, GRAS = Enum.Font.Bangers, Enum.Font.GothamMedium, Enum.Font.GothamBold

local Interface = {}
Interface.tactile = tactile
Interface.surAction = function(_nom: string, _appui: boolean) end

-- Fabrique ---------------------------------------------------------------------

local function creer(classe: string, parent: Instance?, proprietes: { [string]: any }): any
	local objet = Instance.new(classe) :: any
	if objet:IsA("GuiObject") then
		objet.BorderSizePixel = 0
	end
	for nom, valeur in proprietes do
		objet[nom] = valeur
	end
	objet.Parent = parent
	return objet
end

local function coins(parent: Instance, rayon: number)
	creer("UICorner", parent, { CornerRadius = UDim.new(0, rayon) })
end

local function contour(parent: Instance, couleur: Color3, epaisseur: number, transparence: number?): any
	return creer("UIStroke", parent, { Color = couleur, Thickness = epaisseur, Transparency = transparence or 0, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end

local function texte(parent: Instance, contenu: string, x: number, y: number, l: number, h: number, taille: number, police: Enum.Font, couleur: Color3, aligne: Enum.TextXAlignment?): any
	return creer("TextLabel", parent, {
		Text = contenu, Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(l, h),
		TextSize = taille, Font = police, TextColor3 = couleur, BackgroundTransparency = 1,
		TextXAlignment = aligne or Enum.TextXAlignment.Left, TextWrapped = true,
	})
end

local ecran = creer("ScreenGui", moi:WaitForChild("PlayerGui"), {
	Name = "Eveil", ResetOnSpawn = false, IgnoreGuiInset = true, ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
})

-- Voile rouge quand on prend un coup, et fondu blanc de l'ultime.
local eclair = creer("Frame", ecran, { Name = "Eclair", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(200, 20, 30), BackgroundTransparency = 1 })

-- Un conteneur par zone de l'écran : chacun garde son ancrage quand l'échelle change.
local echelles: { any } = {}
local function zone(nom: string, ancre: Vector2, l: number, h: number, marge: number): any
	local z = creer("Frame", ecran, {
		Name = nom, AnchorPoint = ancre, BackgroundTransparency = 1, Size = UDim2.fromOffset(l, h),
		Position = UDim2.new(ancre.X, marge * (1 - 2 * ancre.X), ancre.Y, marge * (1 - 2 * ancre.Y)),
	})
	table.insert(echelles, creer("UIScale", z, {}))
	return z
end

local function ajuster()
	local taille = workspace.CurrentCamera.ViewportSize
	local e = math.clamp(math.min(taille.X / 1150, taille.Y / 680), 0.58, 1.35)
	for _, echelle in echelles do
		echelle.Scale = e
	end
end
workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(ajuster)

-- Affichage en combat -------------------------------------------------------------

local vie = zone("Vie", Vector2.new(0.5, 1), 440, 58, 18)
if not tactile then
	vie.Position = UDim2.new(0.5, 0, 1, -112)
end

local function barre(y: number, h: number): (any, any)
	local fond = creer("Frame", vie, { Position = UDim2.fromOffset(0, y), Size = UDim2.fromOffset(440, h), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.25, ClipsDescendants = true })
	coins(fond, 5)
	local plein = creer("Frame", fond, { Size = UDim2.fromScale(1, 1), BackgroundColor3 = PAPIER })
	coins(plein, 5)
	return fond, plein
end
local _, barreVie = barre(0, 26)
barreVie.BackgroundColor3 = Color3.fromRGB(94, 214, 120)
local texteVie = texte(vie, "100", 0, 0, 440, 26, 17, GRAS, PAPIER, Enum.TextXAlignment.Center)
texteVie.TextStrokeTransparency = 0.4
local fondUlt, barreUlt = barre(34, 14)
barreUlt.Size = UDim2.fromScale(0, 1)
local contourUlt = contour(fondUlt, PAPIER, 2, 1)

local cases: { [number]: any } = {}

local function nomTouche(code: Enum.KeyCode): string
	-- Donne la lettre du clavier du joueur (Q devient A sur un AZERTY).
	local nom = UserInputService:GetStringForKeyCode(code)
	return if nom ~= "" then nom else code.Name
end

local function case(parent: Instance, numero: number, x: number, y: number, taille: number, touche: string, action: string)
	local bouton = creer("TextButton", parent, {
		Name = action, Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(taille, taille), Text = "",
		AutoButtonColor = false, BackgroundColor3 = ENCRE, BackgroundTransparency = 0.2, ClipsDescendants = true,
	})
	coins(bouton, if tactile then taille // 2 else 10)
	local trait = contour(bouton, DOUX, 2, 0.3)
	local rideau = creer("Frame", bouton, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.fromScale(1, 0), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.45 })
	coins(rideau, if tactile then taille // 2 else 10) -- ClipsDescendants ignore les coins arrondis
	local nom = texte(bouton, "", 4, if tactile then 0 else 24, taille - 8, if tactile then taille else taille - 28, if tactile then 13 else 12, GRAS, PAPIER, Enum.TextXAlignment.Center)
	if not tactile then
		texte(bouton, touche, 0, 4, taille, 22, 20, TITRE, DOUX, Enum.TextXAlignment.Center)
	end
	local compte = texte(bouton, "", 0, 0, taille, taille, 28, TITRE, PAPIER, Enum.TextXAlignment.Center)
	compte.TextStrokeTransparency = 0.3
	bouton.InputBegan:Connect(function(entree: InputObject)
		if entree.UserInputType == Enum.UserInputType.Touch or entree.UserInputType == Enum.UserInputType.MouseButton1 then
			Interface.surAction(action, true)
		end
	end)
	bouton.InputEnded:Connect(function(entree: InputObject)
		if entree.UserInputType == Enum.UserInputType.Touch or entree.UserInputType == Enum.UserInputType.MouseButton1 then
			Interface.surAction(action, false)
		end
	end)
	cases[numero] = { bouton = bouton, trait = trait, rideau = rideau, nom = nom, compte = compte, fin = 0, duree = 1 }
	return cases[numero]
end

local commandes: any
if tactile then
	-- En arc autour du bouton de saut de Roblox, en bas à droite.
	commandes = zone("Commandes", Vector2.new(1, 1), 400, 330, 10)
	case(commandes, 6, 150, 215, 100, "", "coup").nom.Text = "FRAPPER"
	case(commandes, 1, 60, 235, 78, "", "technique1")
	case(commandes, 2, 78, 145, 78, "", "technique2")
	case(commandes, 3, 165, 120, 78, "", "technique3")
	case(commandes, 4, 252, 90, 88, "", "technique4")
	case(commandes, 5, 318, 10, 72, "", "esquive").nom.Text = "ESQUIVE"
	case(commandes, 7, 232, 5, 72, "", "garde").nom.Text = "GARDE"
else
	commandes = zone("Commandes", Vector2.new(0.5, 1), 620, 82, 18)
	case(commandes, 6, 0, 0, 82, "Clic", "coup").nom.Text = "Frapper"
	case(commandes, 1, 90, 0, 82, nomTouche(Enum.KeyCode.E), "technique1")
	case(commandes, 2, 180, 0, 82, nomTouche(Enum.KeyCode.R), "technique2")
	case(commandes, 3, 270, 0, 82, nomTouche(Enum.KeyCode.F), "technique3")
	case(commandes, 4, 360, 0, 82, nomTouche(Enum.KeyCode.G), "technique4")
	case(commandes, 5, 450, 0, 82, nomTouche(Enum.KeyCode.Q), "esquive").nom.Text = "Esquive"
	case(commandes, 7, 540, 0, 82, nomTouche(Enum.KeyCode.C), "garde").nom.Text = "Garde"
end

local journal = zone("Journal", Vector2.new(1, 0), 340, 170, 60)
journal.Position = UDim2.new(1, -14, 0, 130)
local lignes: { any } = {}

local annonce = zone("Annonce", Vector2.new(0.5, 0), 700, 100, 90)
local annonceTitre = texte(annonce, "", 0, 0, 700, 54, 46, TITRE, PAPIER, Enum.TextXAlignment.Center)
local annonceDetail = texte(annonce, "", 0, 54, 700, 28, 20, GRAS, PAPIER, Enum.TextXAlignment.Center)
annonceTitre.TextStrokeTransparency = 0.3
annonceDetail.TextStrokeTransparency = 0.5
local numeroAnnonce = 0

local boutonMenu = zone("BoutonMenu", Vector2.new(0, 0), 230, 44, 14)
boutonMenu.Position = UDim2.new(0, 14, 0, 66)
local quitter = creer("TextButton", boutonMenu, {
	Text = if tactile then "Changer de pouvoir" else "Changer de pouvoir  [" .. nomTouche(Enum.KeyCode.B) .. "]",
	Size = UDim2.fromScale(1, 1), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.25, TextColor3 = PAPIER, Font = GRAS, TextSize = 16,
})
coins(quitter, 8)

-- Menu -----------------------------------------------------------------------------

local menu = zone("Menu", Vector2.new(0.5, 0.5), 960, 560, 0)
texte(menu, "ÉVEIL", 0, 0, 320, 84, 88, TITRE, PAPIER).TextStrokeTransparency = 0.6
texte(menu, "Choisis ton pouvoir", 4, 84, 300, 26, 19, GRAS, PAPIER).TextStrokeTransparency = 0.7
local solde = texte(menu, "", 560, 40, 400, 28, 22, GRAS, PAPIER, Enum.TextXAlignment.Right)
solde.TextStrokeTransparency = 0.6
local fondXp = creer("Frame", menu, { Position = UDim2.fromOffset(740, 76), Size = UDim2.fromOffset(220, 8), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.3 })
coins(fondXp, 4)
local pleinXp = creer("Frame", fondXp, { Size = UDim2.fromScale(0, 1), BackgroundColor3 = PAPIER })
coins(pleinXp, 4)

local choisi = "brasier"
local boutons: { [string]: any } = {}

local detail = creer("Frame", menu, { Position = UDim2.fromOffset(320, 126), Size = UDim2.fromOffset(640, 434), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.12 })
coins(detail, 14)
local detailNom = texte(detail, "", 28, 18, 400, 56, 54, TITRE, PAPIER)
local detailDevise = texte(detail, "", 28, 74, 580, 24, 17, TEXTE, DOUX)
local fiches: { any } = {}
for i = 1, 4 do
	local y = 112 + (i - 1) * 56
	local touche = creer("TextLabel", detail, {
		Position = UDim2.fromOffset(28, y + 3), Size = UDim2.fromOffset(42, 42), Font = TITRE, TextSize = 26, TextColor3 = ENCRE,
		Text = if tactile then tostring(i) else nomTouche(({ Enum.KeyCode.E, Enum.KeyCode.R, Enum.KeyCode.F, Enum.KeyCode.G })[i]),
	})
	coins(touche, 8)
	fiches[i] = {
		touche = touche,
		nom = texte(detail, "", 86, y, 380, 26, 19, GRAS, PAPIER),
		description = texte(detail, "", 86, y + 25, 530, 22, 16, TEXTE, DOUX),
		temps = texte(detail, "", 470, y, 142, 26, 16, TEXTE, DOUX, Enum.TextXAlignment.Right),
	}
end
local valider = creer("TextButton", detail, {
	Position = UDim2.fromOffset(28, 354), Size = UDim2.fromOffset(584, 58), Font = TITRE, TextSize = 34, TextColor3 = ENCRE, Text = "",
})
coins(valider, 10)

local function possede(id: string): boolean
	return moi:GetAttribute("Debloque_" .. id) == true
end

local function rafraichir()
	local p = Pouvoirs.liste[choisi]
	local eclats = moi:GetAttribute("Eclats")
	local pret = eclats ~= nil
	solde.Text = if pret then `Niveau {moi:GetAttribute("Niveau")}   ·   {eclats} éclats` else "Chargement..."
	pleinXp.Size = UDim2.fromScale(math.clamp((moi:GetAttribute("Progres") :: any) or 0, 0, 1), 1)
	detailNom.Text = p.nom
	detailNom.TextColor3 = p.clair
	detailDevise.Text = p.devise
	for i, fiche in fiches do
		local tech = p.competences[i]
		fiche.nom.Text = tech.nom
		fiche.description.Text = tech.description
		fiche.temps.Text = if i == 4 then "jauge pleine" else `{tech.recharge} s`
		fiche.touche.BackgroundColor3 = if i == 4 then p.clair else p.couleur
	end
	if not pret then
		valider.Text = "Chargement..."
		valider.BackgroundColor3 = DOUX
	elseif possede(choisi) then
		valider.Text = "Combattre"
		valider.BackgroundColor3 = p.couleur
	elseif (eclats :: any) >= p.prix then
		valider.Text = `Débloquer pour {p.prix} éclats`
		valider.BackgroundColor3 = p.clair
	else
		valider.Text = `Encore {p.prix - (eclats :: any)} éclats pour le débloquer`
		valider.BackgroundColor3 = DOUX
	end
	for id, b in boutons do
		local actif = id == choisi
		b.bouton.BackgroundTransparency = if actif then 0.05 else 0.3
		b.trait.Transparency = if actif then 0 else 1
		b.etat.Text = if possede(id) then "" else tostring(Pouvoirs.liste[id].prix)
	end
	for i = 1, 4 do
		local mien = Pouvoirs.liste[(moi:GetAttribute("Pouvoir") :: any) or choisi]
		cases[i].nom.Text = mien.competences[i].nom
		cases[i].trait.Color = mien.couleur
		barreUlt.BackgroundColor3 = mien.couleur
		contourUlt.Color = mien.clair
	end
end

for i, id in Pouvoirs.ordre do
	local p = Pouvoirs.liste[id]
	local bouton = creer("TextButton", menu, {
		Name = id, Position = UDim2.fromOffset(0, 126 + (i - 1) * 73), Size = UDim2.fromOffset(300, 69), Text = "", AutoButtonColor = false,
		BackgroundColor3 = p.sombre:Lerp(ENCRE, 0.35),
	})
	coins(bouton, 14)
	local pastille = creer("Frame", bouton, { Position = UDim2.fromOffset(20, 18), Size = UDim2.fromOffset(33, 33), Rotation = 45, BackgroundColor3 = p.couleur })
	coins(pastille, 8)
	local coeur = creer("Frame", pastille, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromScale(0.45, 0.45), BackgroundColor3 = p.clair })
	coins(coeur, 4)
	texte(bouton, p.nom, 76, 0, 130, 69, 34, TITRE, PAPIER)
	local etat = texte(bouton, "", 186, 0, 98, 69, 16, GRAS, p.clair, Enum.TextXAlignment.Right)
	boutons[id] = { bouton = bouton, trait = contour(bouton, p.couleur, 3), etat = etat }
	bouton.Activated:Connect(function()
		choisi = id
		if possede(id) then
			Menu:FireServer("choisir", id)
		end
		rafraichir()
	end)
end

valider.Activated:Connect(function()
	if possede(choisi) then
		Menu:FireServer("choisir", choisi)
		Menu:FireServer("combattre")
	else
		Menu:FireServer("acheter", choisi)
	end
end)

function Interface.demanderMenu()
	Menu:FireServer("quitter")
end
quitter.Activated:Connect(Interface.demanderMenu)

local function basculer()
	local enArene = moi:GetAttribute("EnArene") == true
	menu.Visible = not enArene
	for _, z in { vie, commandes, boutonMenu } do
		z.Visible = enArene
	end
	if not enArene then
		choisi = (moi:GetAttribute("Pouvoir") :: any) or choisi
	end
	rafraichir()
end

function Interface.menuOuvert(): boolean
	return menu.Visible
end

moi:GetAttributeChangedSignal("EnArene"):Connect(basculer)
for _, nom in { "Eclats", "Niveau", "Progres", "Pouvoir" } do
	moi:GetAttributeChangedSignal(nom):Connect(rafraichir)
end
for _, id in Pouvoirs.ordre do
	moi:GetAttributeChangedSignal("Debloque_" .. id):Connect(rafraichir)
end

-- Mises à jour ------------------------------------------------------------------------

function Interface.recharge(numero: number, duree: number)
	local c = cases[numero]
	c.duree = duree
	c.fin = os.clock() + duree
end

local viePrecedente = 100
function Interface.pas(personnage: Model?)
	local t = os.clock()
	for _, c in cases do
		local reste = c.fin - t
		if reste > 0 then
			c.rideau.Size = UDim2.fromScale(1, reste / c.duree)
			c.compte.Text = if reste >= 1 then tostring(math.ceil(reste)) else string.format("%.1f", reste)
		elseif c.compte.Text ~= "" then
			c.rideau.Size = UDim2.fromScale(1, 0)
			c.compte.Text = ""
		end
	end
	local humanoide = if personnage then personnage:FindFirstChildOfClass("Humanoid") else nil
	if personnage and humanoide then
		local pv = humanoide.Health
		local part = math.clamp(pv / math.max(humanoide.MaxHealth, 1), 0, 1)
		barreVie.Size = UDim2.fromScale(part, 1)
		barreVie.BackgroundColor3 = Color3.fromRGB(226, 60, 60):Lerp(Color3.fromRGB(94, 214, 120), math.clamp(part * 1.6 - 0.3, 0, 1))
		texteVie.Text = tostring(math.ceil(pv))
		if pv < viePrecedente - 2 then
			eclair.BackgroundTransparency = 0.72
			TweenService:Create(eclair, TweenInfo.new(0.35), { BackgroundTransparency = 1 }):Play()
		end
		viePrecedente = pv
		local ult = (personnage:GetAttribute("Ult") :: any) or 0
		barreUlt.Size = UDim2.fromScale(ult / 100, 1)
		local plein = ult >= 100
		contourUlt.Transparency = if plein then 0.2 + 0.4 * math.sin(t * 8) ^ 2 else 1
		cases[4].rideau.Size = UDim2.fromScale(1, 1 - ult / 100)
		cases[4].trait.Thickness = if plein then 4 else 2
	end
end

function Interface.annoncer(titre: string, sousTitre: string, couleur: Color3?)
	numeroAnnonce += 1
	local mien = numeroAnnonce
	annonceTitre.Text = titre
	annonceTitre.TextColor3 = couleur or PAPIER
	annonceDetail.Text = sousTitre
	task.delay(2.2, function()
		if numeroAnnonce == mien then
			annonceTitre.Text = ""
			annonceDetail.Text = ""
		end
	end)
end

function Interface.noter(auteur: string?, victime: string, idPouvoir: string?)
	local couleur = if idPouvoir then Pouvoirs.liste[idPouvoir].clair else DOUX
	local phrase = if auteur then `{auteur}  a mis K.O.  {victime}` else `{victime} est tombé dans le vide`
	local ligne = texte(journal, phrase, 0, 0, 340, 24, 15, GRAS, couleur, Enum.TextXAlignment.Right)
	ligne.TextStrokeTransparency = 0.5
	table.insert(lignes, 1, ligne)
	while #lignes > 6 do
		local vieille = table.remove(lignes) :: any
		vieille:Destroy()
	end
	for i, l in lignes do
		l.Position = UDim2.fromOffset(0, (i - 1) * 26)
	end
	task.delay(6, function()
		local i = table.find(lignes, ligne)
		if i then
			table.remove(lignes, i)
			ligne:Destroy()
		end
	end)
end

ajuster()
basculer()
task.spawn(function()
	-- L'interface de Roblox n'est pas toujours prête au tout début.
	for _ = 1, 10 do
		if pcall(function()
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Health, false)
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
		end) then
			return
		end
		task.wait(0.5)
	end
end)

return Interface
