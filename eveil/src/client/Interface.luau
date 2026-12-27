--!strict
-- Menu de choix du pouvoir et affichage en combat. Tout est construit par le code.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local StarterGui = game:GetService("StarterGui")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Partage = ReplicatedStorage:WaitForChild("Partage")
local Armes = require(Partage:WaitForChild("Armes")) :: any
local Reglages = require(Partage:WaitForChild("Reglages")) :: any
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

local vie = zone("Vie", Vector2.new(0.5, 1), 440, 62, 18)
if not tactile then
	vie.Position = UDim2.new(0.5, 0, 1, -114)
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
-- Énergie : une seule barre pour toutes les techniques, coupée en quatre quarts.
local fondEnergie, barreEnergie = barre(32, 24)
barreEnergie.Size = UDim2.fromScale(0, 1)
local refletEnergie = creer("UIGradient", barreEnergie, { Rotation = 90, Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(165, 165, 180)) })
for i = 1, 3 do
	creer("Frame", fondEnergie, { Position = UDim2.new(i / 4, -1, 0, 0), Size = UDim2.new(0, 2, 1, 0), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.45 })
end
local texteEnergie = texte(vie, "", 0, 32, 440, 24, 15, GRAS, PAPIER, Enum.TextXAlignment.Center)
texteEnergie.TextStrokeTransparency = 0.35
local contourEnergie = contour(fondEnergie, PAPIER, 2, 1)
local manque = 0 -- instant du dernier refus faute d'énergie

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
	-- Prix en énergie, en bas du bouton.
	local prix = texte(bouton, "", 0, taille - (if tactile then 22 else 19), taille, 16, if tactile then 14 else 13, GRAS, DOUX, Enum.TextXAlignment.Center)
	prix.TextStrokeTransparency = 0.5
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
	cases[numero] = { bouton = bouton, trait = trait, rideau = rideau, nom = nom, compte = compte, prix = prix, cout = 0, fin = 0, duree = 1 }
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
	case(commandes, 8, 150, 35, 74, "", "eveil").nom.Text = "ÉVEIL"
	case(commandes, 9, 2, 160, 68, "", "bandage").nom.Text = "BANDER"
	case(commandes, 10, 58, 58, 82, "", "concentre").nom.Text = "ÉNERGIE"
else
	commandes = zone("Commandes", Vector2.new(0.5, 1), 892, 82, 18)
	case(commandes, 6, 0, 0, 82, "Clic", "coup").nom.Text = "Frapper"
	case(commandes, 1, 90, 0, 82, nomTouche(Enum.KeyCode.E), "technique1")
	case(commandes, 2, 180, 0, 82, nomTouche(Enum.KeyCode.R), "technique2")
	case(commandes, 3, 270, 0, 82, nomTouche(Enum.KeyCode.F), "technique3")
	case(commandes, 4, 360, 0, 82, nomTouche(Enum.KeyCode.G), "technique4")
	case(commandes, 5, 450, 0, 82, nomTouche(Enum.KeyCode.Q), "esquive").nom.Text = "Esquive"
	case(commandes, 7, 540, 0, 82, nomTouche(Enum.KeyCode.C), "garde").nom.Text = "Garde"
	case(commandes, 10, 630, 0, 82, nomTouche(Enum.KeyCode.X), "concentre").nom.Text = "Énergie"
	case(commandes, 9, 720, 0, 82, nomTouche(Enum.KeyCode.H), "bandage").nom.Text = "Panser"
	case(commandes, 8, 810, 0, 82, nomTouche(Enum.KeyCode.Y), "eveil").nom.Text = "Éveil"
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
	Text = if tactile then "Grimoire et arme" else "Grimoire et arme  [" .. nomTouche(Enum.KeyCode.B) .. "]",
	Size = UDim2.fromScale(1, 1), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.25, TextColor3 = PAPIER, Font = GRAS, TextSize = 16,
})
coins(quitter, 8)

-- État du corps : une silhouette dont les membres changent de couleur.
local corps = zone("Corps", Vector2.new(0, 0), 230, 96, 14)
corps.Position = UDim2.new(0, 14, 0, 122)
local function morceau(x: number, y: number, l: number, h: number): any
	local m = creer("Frame", corps, { Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(l, h), BackgroundColor3 = PAPIER, BackgroundTransparency = 0.15 })
	coins(m, 4)
	return m
end
morceau(22, 0, 18, 18)
morceau(18, 20, 26, 32)
-- Vu de dos, comme le personnage à l'écran : son bras droit est à droite.
local silhouette: { [string]: any } = { BG = morceau(5, 20, 11, 32), BD = morceau(46, 20, 11, 32), JG = morceau(18, 54, 12, 34), JD = morceau(32, 54, 12, 34) }
local texteCorps = texte(corps, "", 70, 18, 170, 24, 19, TITRE, Color3.fromRGB(255, 90, 90))
texteCorps.TextStrokeTransparency = 0.4
local aideCorps = texte(corps, "", 70, 40, 170, 22, 14, GRAS, PAPIER)
aideCorps.TextStrokeTransparency = 0.5

-- Menu -----------------------------------------------------------------------------

local menu = zone("Menu", Vector2.new(0.5, 0.5), 960, 560, 0)
texte(menu, "ÉVEIL", 0, 0, 320, 84, 88, TITRE, PAPIER).TextStrokeTransparency = 0.6
local consigne = texte(menu, "", 4, 84, 400, 26, 19, GRAS, PAPIER)
consigne.TextStrokeTransparency = 0.7
local solde = texte(menu, "", 560, 40, 400, 28, 22, GRAS, PAPIER, Enum.TextXAlignment.Right)
solde.TextStrokeTransparency = 0.6
local fondXp = creer("Frame", menu, { Position = UDim2.fromOffset(740, 76), Size = UDim2.fromOffset(220, 8), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.3 })
coins(fondXp, 4)
local pleinXp = creer("Frame", fondXp, { Size = UDim2.fromScale(0, 1), BackgroundColor3 = PAPIER })
coins(pleinXp, 4)

local onglet = "grimoire"
local choisi = "brasier"
local armeChoisie = "mains"
local PAS, HAUT_LISTE = 60, 378
local boutons: { [string]: any } = {}
local boutonsArme: { [string]: any } = {}

-- Deux onglets, chacun avec ce qui est équipé écrit dessous.
local onglets: { [string]: any } = {}
local listes: { [string]: any } = {}
for i, nom in { "grimoire", "arme" } do
	local bouton = creer("TextButton", menu, {
		Name = nom, Position = UDim2.fromOffset((i - 1) * 153, 122), Size = UDim2.fromOffset(147, 52), Text = "", AutoButtonColor = false, BackgroundColor3 = ENCRE,
	})
	coins(bouton, 10)
	texte(bouton, if i == 1 then "Grimoire" else "Arme", 0, 3, 147, 28, 25, TITRE, PAPIER, Enum.TextXAlignment.Center)
	onglets[nom] = { bouton = bouton, trait = contour(bouton, PAPIER, 2, 1), equipe = texte(bouton, "", 4, 29, 139, 18, 13, GRAS, DOUX, Enum.TextXAlignment.Center) }
	listes[nom] = creer("ScrollingFrame", menu, {
		Name = "Liste_" .. nom, Position = UDim2.fromOffset(0, 182), Size = UDim2.fromOffset(312, HAUT_LISTE), BackgroundTransparency = 1,
		ScrollBarThickness = 6, ScrollBarImageColor3 = PAPIER, ScrollingDirection = Enum.ScrollingDirection.Y,
	})
end

local detail = creer("Frame", menu, { Position = UDim2.fromOffset(326, 122), Size = UDim2.fromOffset(634, 438), BackgroundColor3 = ENCRE, BackgroundTransparency = 0.12 })
coins(detail, 14)
local detailNom = texte(detail, "", 28, 12, 590, 52, 48, TITRE, PAPIER)
local detailDevise = texte(detail, "", 28, 64, 580, 24, 17, TEXTE, DOUX)

local pageGrimoire = creer("Frame", detail, { Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1 })
local fiches: { any } = {}
for i = 1, 5 do -- quatre techniques, puis l'éveil quand il existe
	local y = 98 + (i - 1) * 52
	local ligne = creer("Frame", pageGrimoire, { Position = UDim2.fromOffset(0, y), Size = UDim2.fromOffset(634, 48), BackgroundTransparency = 1 })
	local touche = creer("TextLabel", ligne, {
		Position = UDim2.fromOffset(28, 3), Size = UDim2.fromOffset(42, 42), Font = TITRE, TextSize = 26, TextColor3 = ENCRE,
		Text = if tactile then (if i == 5 then "É" else tostring(i)) else nomTouche(({ Enum.KeyCode.E, Enum.KeyCode.R, Enum.KeyCode.F, Enum.KeyCode.G, Enum.KeyCode.Y })[i]),
	})
	coins(touche, 8)
	fiches[i] = {
		ligne = ligne,
		touche = touche,
		nom = texte(ligne, "", 86, 0, 370, 26, 19, GRAS, PAPIER),
		description = texte(ligne, "", 86, 24, 530, 22, 16, TEXTE, DOUX),
		temps = texte(ligne, "", 456, 0, 150, 26, 16, TEXTE, DOUX, Enum.TextXAlignment.Right),
	}
end

local pageArme = creer("Frame", detail, { Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Visible = false })
local mesures: { any } = {}
for i, nom in { "Dégâts", "Vitesse", "Portée", "Recul", "Murs" } do
	local y = 106 + (i - 1) * 32
	texte(pageArme, nom, 28, y, 110, 24, 18, GRAS, PAPIER)
	local fond = creer("Frame", pageArme, { Position = UDim2.fromOffset(140, y + 7), Size = UDim2.fromOffset(466, 10), BackgroundColor3 = Color3.fromRGB(60, 50, 76) })
	coins(fond, 5)
	mesures[i] = creer("Frame", fond, { Size = UDim2.fromScale(0.5, 1), BackgroundColor3 = PAPIER })
	coins(mesures[i], 5)
end
local noteArme = texte(pageArme, "", 28, 272, 580, 80, 17, TEXTE, PAPIER)
noteArme.TextYAlignment = Enum.TextYAlignment.Top

local valider = creer("TextButton", detail, {
	Position = UDim2.fromOffset(28, 368), Size = UDim2.fromOffset(578, 54), Font = TITRE, TextSize = 32, TextColor3 = ENCRE, Text = "",
})
coins(valider, 10)

local function possede(id: string): boolean
	return moi:GetAttribute("Debloque_" .. id) == true
end

local function possedeArme(id: string): boolean
	return moi:GetAttribute("Arme_" .. id) == true
end

-- Techniques affichées en combat : celles de l'éveil quand il est actif.
local function afficherCases()
	local id = (moi:GetAttribute("Pouvoir") :: any) or choisi
	local mien = Pouvoirs.liste[id]
	local personnage = moi.Character
	local eveil = if personnage and personnage:GetAttribute("Mode") then mien.eveil else nil
	local style = if eveil and eveil.style then Pouvoirs.style(eveil.style) else mien
	for i = 1, 4 do
		local tech = (eveil and eveil.competences[i]) or mien.competences[i]
		cases[i].nom.Text = tech.nom
		cases[i].cout = if eveil then math.floor(tech.cout * Reglages.coutEveille + 0.5) else tech.cout
		cases[i].prix.Text = tostring(cases[i].cout)
		cases[i].trait.Color = style.clair:Lerp(style.couleur, 0.6)
	end
	barreEnergie.BackgroundColor3 = mien.couleur:Lerp(mien.clair, 0.25)
	contourEnergie.Color = mien.clair
	cases[10].trait.Color = mien.clair
	cases[8].bouton.Visible = mien.eveil ~= nil
	cases[8].trait.Color = mien.clair
end

local function rafraichir()
	local eclats = moi:GetAttribute("Eclats")
	local pret = eclats ~= nil
	local surArme = onglet == "arme"
	local p = Pouvoirs.liste[choisi]
	local arme = Armes.liste[armeChoisie]
	local actuel = Pouvoirs.liste[(moi:GetAttribute("Pouvoir") :: any) or choisi]
	solde.Text = if pret then `Niveau {moi:GetAttribute("Niveau")}   ·   {eclats} éclats` else "Chargement..."
	pleinXp.Size = UDim2.fromScale(math.clamp((moi:GetAttribute("Progres") :: any) or 0, 0, 1), 1)
	consigne.Text = if surArme then "Choisis ton arme" else "Choisis ton grimoire"
	pageGrimoire.Visible = not surArme
	pageArme.Visible = surArme
	for nom, o in onglets do
		o.bouton.BackgroundTransparency = if nom == onglet then 0.05 else 0.45
		o.trait.Transparency = if nom == onglet then 0 else 1
		listes[nom].Visible = nom == onglet
	end
	onglets.grimoire.equipe.Text = actuel.nom
	onglets.arme.equipe.Text = Armes.liste[actuel.arme or moi:GetAttribute("Arme") or "mains"].nom

	local aMoi, prix, vif, clair
	if surArme then
		detailNom.Text = arme.nom
		detailNom.TextColor3 = PAPIER
		detailDevise.Text = arme.description
		local valeurs = { arme.degats[1] / 11, 0.26 / arme.delai, arme.portee / 13.5, arme.repousse / 85, arme.casse / 2.2 }
		for i, barreMesure in mesures do
			barreMesure.Size = UDim2.fromScale(math.clamp(valeurs[i], 0.05, 1), 1)
		end
		local notes = {
			if arme.tranchant then "Tranchante : coupe les membres et fait saigner." else "Contondante : assomme plus qu'elle ne coupe.",
			if arme.deuxMains then "À deux mains : tu la lâches si tu perds un bras." else "À une main : elle change de main si tu perds un bras.",
		}
		if actuel.arme then
			table.insert(notes, `Le grimoire {actuel.nom} garde sa propre lame.`)
		end
		noteArme.Text = table.concat(notes, "\n")
		aMoi, prix, vif, clair = possedeArme(armeChoisie), arme.prix, PAPIER, PAPIER
	else
		detailNom.Text = p.nom
		detailNom.TextColor3 = p.clair
		detailDevise.Text = p.devise
		for i, fiche in fiches do
			local tech = if i == 5 then p.eveil else p.competences[i]
			fiche.ligne.Visible = tech ~= nil
			if tech then
				fiche.nom.Text = if i == 5 then `Éveil : {tech.nom}` else tech.nom
				fiche.description.Text = tech.description
				fiche.temps.Text = if i == 5 then "sous 50 % de vie" else `{tech.cout} énergie`
				fiche.touche.BackgroundColor3 = if i >= 4 then p.clair else p.couleur
			end
		end
		aMoi, prix, vif, clair = possede(choisi), p.prix, p.couleur:Lerp(p.clair, 0.35), p.clair
	end
	if not pret then
		valider.Text = "Chargement..."
		valider.BackgroundColor3 = DOUX
	elseif aMoi then
		valider.Text = "Combattre"
		valider.BackgroundColor3 = vif
	elseif (eclats :: any) >= prix then
		valider.Text = `Débloquer pour {prix} éclats`
		valider.BackgroundColor3 = clair
	else
		valider.Text = `Encore {prix - (eclats :: any)} éclats pour débloquer`
		valider.BackgroundColor3 = DOUX
	end
	for id, b in boutons do
		b.bouton.BackgroundTransparency = if id == choisi then 0.05 else 0.3
		b.trait.Transparency = if id == choisi then 0 else 1
		b.etat.Text = if possede(id) then "" else tostring(Pouvoirs.liste[id].prix)
	end
	for id, b in boutonsArme do
		b.bouton.BackgroundTransparency = if id == armeChoisie then 0.05 else 0.3
		b.trait.Transparency = if id == armeChoisie then 0 else 1
		b.etat.Text = if possedeArme(id) then "" else tostring(Armes.liste[id].prix)
	end
	afficherCases()
end

local function entree(parent: any, rang: number, nom: string, fond: Color3, couleur: Color3, clair: Color3): any
	local bouton = creer("TextButton", parent, {
		Name = nom, Position = UDim2.fromOffset(3, 3 + (rang - 1) * PAS), Size = UDim2.fromOffset(292, PAS - 7), Text = "", AutoButtonColor = false,
		BackgroundColor3 = fond,
	})
	coins(bouton, 12)
	local pastille = creer("Frame", bouton, { Position = UDim2.fromOffset(18, 14), Size = UDim2.fromOffset(25, 25), Rotation = 45, BackgroundColor3 = couleur })
	coins(pastille, 6)
	local coeur = creer("Frame", pastille, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromScale(0.45, 0.45), BackgroundColor3 = clair })
	coins(coeur, 3)
	texte(bouton, nom, 62, 0, 176, PAS - 7, 25, TITRE, PAPIER)
	local etat = texte(bouton, "", 214, 0, 64, PAS - 7, 16, GRAS, clair, Enum.TextXAlignment.Right)
	return { bouton = bouton, trait = contour(bouton, couleur, 3), etat = etat, rang = rang }
end

for i, id in Pouvoirs.ordre do
	local p = Pouvoirs.liste[id]
	local b = entree(listes.grimoire, i, p.nom, p.sombre:Lerp(ENCRE, 0.35), p.couleur, p.clair)
	boutons[id] = b
	b.bouton.Activated:Connect(function()
		choisi = id
		if possede(id) then
			Menu:FireServer("choisir", id)
		end
		rafraichir()
	end)
end
for i, id in Armes.ordre do
	local arme = Armes.liste[id]
	local couleur = if arme.tranchant then Color3.fromRGB(196, 60, 66) else Color3.fromRGB(176, 128, 78)
	local b = entree(listes.arme, i, arme.nom, ENCRE, couleur, PAPIER)
	boutonsArme[id] = b
	b.bouton.Activated:Connect(function()
		armeChoisie = id
		if possedeArme(id) then
			Menu:FireServer("arme", id)
		end
		rafraichir()
	end)
end
listes.grimoire.CanvasSize = UDim2.fromOffset(0, #Pouvoirs.ordre * PAS)
listes.arme.CanvasSize = UDim2.fromOffset(0, #Armes.ordre * PAS)
for nom, o in onglets do
	o.bouton.Activated:Connect(function()
		onglet = nom
		rafraichir()
	end)
end

valider.Activated:Connect(function()
	if onglet == "arme" then
		if possedeArme(armeChoisie) then
			Menu:FireServer("arme", armeChoisie)
			Menu:FireServer("combattre")
		else
			Menu:FireServer("acheterArme", armeChoisie)
		end
	elseif possede(choisi) then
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
	for _, z in { vie, commandes, boutonMenu, corps } do
		z.Visible = enArene
	end
	if not enArene then
		choisi = (moi:GetAttribute("Pouvoir") :: any) or choisi
		armeChoisie = (moi:GetAttribute("Arme") :: any) or armeChoisie
		-- La liste s'ouvre sur ce qui est équipé.
		listes.grimoire.CanvasPosition = Vector2.new(0, math.max(0, (boutons[choisi].rang - 3) * PAS))
		listes.arme.CanvasPosition = Vector2.new(0, math.max(0, (boutonsArme[armeChoisie].rang - 3) * PAS))
	end
	rafraichir()
end

function Interface.menuOuvert(): boolean
	return menu.Visible
end

moi:GetAttributeChangedSignal("EnArene"):Connect(basculer)
for _, nom in { "Eclats", "Niveau", "Progres", "Pouvoir", "Arme" } do
	moi:GetAttributeChangedSignal(nom):Connect(rafraichir)
end
for _, id in Pouvoirs.ordre do
	moi:GetAttributeChangedSignal("Debloque_" .. id):Connect(rafraichir)
end
for _, id in Armes.ordre do
	moi:GetAttributeChangedSignal("Arme_" .. id):Connect(rafraichir)
end

-- Mises à jour ------------------------------------------------------------------------

function Interface.recharge(numero: number, duree: number)
	local c = cases[numero]
	c.duree = duree
	c.fin = os.clock() + duree
end

-- Vrai si la technique peut partir. Sinon la barre d'énergie le montre.
local dernierConseil = -100
function Interface.payer(numero: number): boolean
	local c = cases[numero]
	local personnage = moi.Character
	local energie = (personnage and personnage:GetAttribute("Energie") :: any) or 0
	if energie >= c.cout then
		return true
	end
	manque = os.clock()
	if manque - dernierConseil > 10 then
		dernierConseil = manque
		Interface.annoncer("", if tactile then "Plus d'énergie : reste appuyé sur ÉNERGIE" else `Plus d'énergie : reste appuyé sur {nomTouche(Enum.KeyCode.X)}`)
	end
	return false
end

local viePrecedente = 100
local modePrecedent = false
local energieAffichee = 0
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
		local energie = (personnage:GetAttribute("Energie") :: any) or 0
		-- La barre glisse vers sa valeur au lieu de sauter.
		energieAffichee += (energie - energieAffichee) * 0.25
		barreEnergie.Size = UDim2.fromScale(energieAffichee / 100, 1)
		texteEnergie.Text = `{energie}`
		local concentre = personnage:GetAttribute("Concentre") == true
		local refus = t - manque < 0.45
		fondEnergie.BackgroundColor3 = if refus then Color3.fromRGB(170, 24, 34) else ENCRE
		fondEnergie.Position = UDim2.fromOffset(if refus then math.sin(t * 70) * 5 else 0, 32)
		contourEnergie.Transparency = if concentre then 0 elseif energie >= 100 then 0.2 + 0.4 * math.sin(t * 8) ^ 2 else 1
		refletEnergie.Offset = Vector2.new(0, if concentre then math.sin(t * 14) * 0.5 else 0)
		cases[10].trait.Thickness = if concentre or energie < 25 then 4 else 2
		for i = 1, 4 do
			-- Trop cher pour l'instant : le bouton s'éteint et son prix rougit.
			local c = cases[i]
			local ok = energie >= c.cout
			c.nom.TextTransparency = if ok then 0 else 0.55
			c.trait.Transparency = if ok then 0.1 else 0.75
			c.prix.TextColor3 = if ok then PAPIER else Color3.fromRGB(255, 96, 96)
		end
		cases[4].trait.Thickness = if energie >= cases[4].cout and cases[4].fin <= t then 4 else 2

		local mode = personnage:GetAttribute("Mode") == true
		if mode ~= modePrecedent then
			modePrecedent = mode
			afficherCases()
		end
		-- L'éveil et le pansement s'allument quand ils servent.
		local eveilPret = not mode and part <= Reglages.seuilEveil and cases[8].fin <= t
		cases[8].trait.Thickness = if eveilPret then 5 else 2
		cases[8].bouton.BackgroundTransparency = if eveilPret then 0.05 else 0.5
		local saigne = (personnage:GetAttribute("Saigne") :: any) or 0
		cases[9].trait.Thickness = if saigne > 0 then 4 else 2
		cases[9].trait.Color = if saigne > 0 then Color3.fromRGB(255, 80, 80) else DOUX
		local perdus = 0
		for cle, membre in silhouette do
			local perdu = personnage:GetAttribute("Perdu_" .. cle)
			local abime = personnage:GetAttribute("Abime_" .. cle)
			perdus += if perdu then 1 else 0
			membre.BackgroundColor3 = if perdu then Color3.fromRGB(150, 16, 26) elseif abime then Color3.fromRGB(255, 160, 60) else PAPIER
			membre.BackgroundTransparency = if perdu then 0.65 else 0.15
		end
		texteCorps.Text = if saigne > 0 then "HÉMORRAGIE" elseif perdus > 0 then "MEMBRE PERDU" else ""
		texteCorps.TextTransparency = if saigne > 0 then 0.4 * math.sin(t * 6) ^ 2 else 0
		aideCorps.Text = if saigne > 0 then "Panse-toi vite" elseif perdus > 0 then "Il repousse au calme" else ""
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
