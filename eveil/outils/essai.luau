-- Fait tourner tout le jeu sans Roblox Studio, dans un faux moteur en temps simulé :
--   lune run outils/essai.luau [minutes] [clavier|tactile] [vue]   partie complète
--   lune run outils/essai.luau techniques    chaque technique et chaque éveil, un par un
--   lune run outils/essai.luau armes         chaque arme sur une cible, et les membres qu'elle coûte
--   lune run outils/essai.luau corps         membres arrachés, hémorragie, pansement
--   lune run outils/essai.luau poses sortie.json katana:tranche1 mains:@court ...   images des animations
--   lune run outils/essai.luau equilibre [minutes]   bots seuls : K.O. par grimoire et par arme
-- Un joueur robot utilise chaque pouvoir contre les bots. Toute erreur de script arrête l'essai.
-- Ce n'est PAS le vrai moteur : ni collisions fines, ni rendu, ni réseau.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")
local Vector3, Vector2, UDim2 = roblox.Vector3, roblox.Vector2, roblox.UDim2
-- Le lookAt de Lune inverse l'axe Z : on le refait comme dans Roblox (l'avant est -Z).
local CFrame = setmetatable({
	lookAt = function(de, vers, haut)
		local arriere = (de - vers).Unit
		local droite = (haut or Vector3.yAxis):Cross(arriere)
		droite = if droite.Magnitude < 1e-4 then Vector3.xAxis else droite.Unit
		local h = arriere:Cross(droite)
		return roblox.CFrame.new(de.X, de.Y, de.Z, droite.X, h.X, arriere.X, droite.Y, h.Y, arriere.Y, droite.Z, h.Z, arriere.Z)
	end,
}, { __index = roblox.CFrame })

local mode = if tonumber(process.args[1]) or not process.args[1] then "partie" else process.args[1]
local minutes = tonumber(process.args[1]) or 6
local temps = 0
local erreurs = {}
local function erreur(quoi)
	erreurs[quoi] = (erreurs[quoi] or 0) + 1
end

-- Ordonnanceur ------------------------------------------------------------------
local attente = {}
local function reprendre(fil, ...)
	local ok, e = coroutine.resume(fil, ...)
	if not ok then
		erreur(tostring(e) .. "\n" .. debug.traceback(fil))
	end
end
local function planifier(delai, fil, ...)
	table.insert(attente, { t = temps + math.max(delai, 1 / 240), fil = fil, args = { ... } })
end
local function enFil(f)
	return if type(f) == "thread" then f else coroutine.create(f)
end
local fauxTask = {
	spawn = function(f, ...) local fil = enFil(f) reprendre(fil, ...) return fil end,
	defer = function(f, ...) local fil = enFil(f) planifier(0, fil, ...) return fil end,
	delay = function(d, f, ...) local fil = enFil(f) planifier(d or 0, fil, ...) return fil end,
	wait = function(d) planifier(d or 0, coroutine.running()) local debut = temps coroutine.yield() return temps - debut end,
}

local function signal()
	local s = { ecoutes = {} }
	function s:Connect(f)
		table.insert(s.ecoutes, f)
		return { Disconnect = function() table.remove(s.ecoutes, table.find(s.ecoutes, f)) end }
	end
	function s:Wait()
		local fil = coroutine.running()
		local c
		c = s:Connect(function(...) c.Disconnect() fauxTask.defer(fil, ...) end)
		return coroutine.yield()
	end
	function s:tirer(...)
		for _, f in table.clone(s.ecoutes) do
			reprendre(coroutine.create(f), ...)
		end
	end
	return s
end

-- Instances : une table par objet, doublée d'une vraie instance Lune qui valide les propriétés. ---
local Methodes, creer = {}, nil
local meta = {}
local interne = setmetatable({}, { __mode = "k" })
local SIGNAUX = {}
for _, n in { "Died", "Running", "OnServerEvent", "OnClientEvent", "PlayerAdded", "PlayerRemoving", "CharacterAdded", "InputBegan", "InputEnded", "WindowFocusReleased", "Heartbeat", "RenderStepped", "PreSimulation", "Activated" } do
	SIGNAUX[n] = true
end
-- Propriétés absentes des fichiers Roblox, donc inconnues de Lune.
-- Blocs de la carte, pour les rayons et les recherches de voisinage.
local solides = {}
local carteDuJeu = nil
local LIBRES = { CollisionGroup = true, AssemblyLinearVelocity = true, AssemblyAngularVelocity = true, Transform = true, Position = true, Health = true, Jump = true, MoveDirection = true, Character = true, UserId = true, DisplayName = true, CameraType = true, CameraSubject = true, CurrentCamera = true, ViewportSize = true, IsPlaying = true, LocalPlayer = true, CFrame = true, TouchEnabled = true, KeyboardEnabled = true, MouseEnabled = true, Size = true, WalkSpeed = true, Color = true, Looped = true, WalkDirection = true }

local function changer(objet, nom)
	local i = interne[objet]
	local s = i.changements[nom]
	if s then
		s:tirer()
	end
end
meta.__index = function(objet, nom)
	local i = interne[objet]
	if Methodes[nom] then
		return Methodes[nom]
	elseif SIGNAUX[nom] then
		i.signaux[nom] = i.signaux[nom] or signal()
		return i.signaux[nom]
	elseif nom == "Name" then
		return i.nom
	elseif nom == "ClassName" then
		return i.classe
	elseif nom == "Parent" then
		return i.parent
	elseif i.valeurs[nom] ~= nil then
		return i.valeurs[nom]
	end
	if nom == "Position" and i.valeurs.CFrame then
		return i.valeurs.CFrame.Position
	end
	local ok, v = pcall(function() return i.reel[nom] end)
	if ok and typeof(v) ~= "Instance" and v ~= nil then
		return v
	end
	for _, e in i.enfants do
		if interne[e].nom == nom then
			return e
		end
	end
	if not ok and not LIBRES[nom] then
		error(`{nom} n'existe pas sur {i.classe}`, 2)
	end
	return nil
end
meta.__newindex = function(objet, nom, v)
	local i = interne[objet]
	if i.detruit and nom == "Parent" and v ~= nil then
		error("Parent verrouillé : objet détruit", 2)
	end
	if nom == "Parent" then
		if i.parent then
			local freres = interne[i.parent].enfants
			table.remove(freres, table.find(freres, objet))
		end
		i.parent = v
		if v then
			table.insert(interne[v].enfants, objet)
		end
		if i.boite then
			local dedans = false
			local p = v
			while p do
				dedans = dedans or p == carteDuJeu
				p = interne[p].parent
			end
			solides[i.boite] = if dedans then true else nil
		end
		return
	elseif nom == "Name" then
		i.nom = v
		return
	end
	if type(v) ~= "table" and v ~= nil then -- tout sauf une référence à une autre instance
		local ok, e = pcall(function() i.reel[nom] = v end)
		if not ok and not LIBRES[nom] then
			error(`{i.classe}.{nom} : {e}`, 2)
		end
	end
	if nom == "Position" and i.classe ~= "Frame" and i.valeurs.CFrame then
		i.valeurs.CFrame = i.valeurs.CFrame.Rotation + v
	end
	local avant = i.valeurs[nom]
	i.valeurs[nom] = v
	if i.boite and (nom == "Size" or nom == "CFrame" or nom == "Position") then
		i.boite.perimee = true
	end
	if nom == "Health" and avant and avant > 0 and v <= 0 then
		objet.Died:tirer()
	end
end
meta.__tostring = function(objet) return interne[objet].nom end

function creer(classe, reel)
	local objet = setmetatable({}, meta)
	interne[objet] = { classe = classe, nom = reel and reel.Name or classe, enfants = {}, attributs = {}, signaux = {}, changements = {}, valeurs = {}, reel = reel or roblox.Instance.new(classe) }
	if objet:IsA("BasePart") then
		interne[objet].valeurs.CFrame = interne[objet].reel.CFrame or CFrame.identity
	end
	if classe == "Part" then
		interne[objet].boite = { objet = objet, perimee = true }
	end
	if classe == "Motor6D" or classe == "AnimationConstraint" then
		interne[objet].valeurs.Transform = CFrame.identity
	end
	return objet
end

function Methodes:IsA(c) return interne[self].reel:IsA(c) end
function Methodes:GetChildren() return table.clone(interne[self].enfants) end
function Methodes:GetDescendants()
	local l = {}
	local function visiter(o)
		for _, e in interne[o].enfants do
			table.insert(l, e)
			visiter(e)
		end
	end
	visiter(self)
	return l
end
function Methodes:FindFirstChild(n)
	for _, e in interne[self].enfants do
		if interne[e].nom == n then return e end
	end
	return nil
end
function Methodes:FindFirstChildOfClass(c)
	for _, e in interne[self].enfants do
		if interne[e].classe == c then return e end
	end
	return nil
end
function Methodes:WaitForChild(n) return self:FindFirstChild(n) or error(n .. " introuvable dans " .. interne[self].nom, 2) end
function Methodes:SetAttribute(n, v)
	local i = interne[self]
	if i.attributs[n] ~= v then
		i.attributs[n] = v
		changer(self, "@" .. n)
	end
end
function Methodes:GetAttribute(n) return interne[self].attributs[n] end
function Methodes:GetAttributeChangedSignal(n)
	local c = interne[self].changements
	c["@" .. n] = c["@" .. n] or signal()
	return c["@" .. n]
end
function Methodes:GetPropertyChangedSignal(n)
	local c = interne[self].changements
	c[n] = c[n] or signal()
	return c[n]
end
function Methodes:Destroy()
	self.Parent = nil
	interne[self].detruit = true
	for _, e in self:GetChildren() do
		e:Destroy()
	end
end
function Methodes:Clone()
	local i = interne[self]
	local c = creer(i.classe, i.reel:Clone())
	interne[c].nom = i.nom
	for n, v in i.valeurs do
		interne[c].valeurs[n] = v
	end
	for _, e in i.enfants do
		e:Clone().Parent = c
	end
	return c
end
function Methodes:PivotTo(cf) self:WaitForChild("HumanoidRootPart").CFrame = cf end
function Methodes:CanSetNetworkOwnership() return self.Parent ~= nil end
function Methodes:SetNetworkOwner() end
function Methodes:Emit() end
function Methodes:Play() interne[self].valeurs.IsPlaying = true end
function Methodes:Stop() interne[self].valeurs.IsPlaying = false end
function Methodes:AdjustSpeed() end
function Methodes:LoadAnimation() return creer("Animation") end
function Methodes:MoveTo(p) interne[self].but = p end

-- Le vrai fichier du jeu -------------------------------------------------------------
assert((CFrame.lookAt(Vector3.zero, Vector3.new(1, 0, -2)).LookVector - Vector3.new(1, 0, -2).Unit).Magnitude < 1e-3, "lookAt")
local place = roblox.deserializePlace(fs.readFile("Eveil.rbxlx"))
local function copier(reel, parent)
	local objet = creer(reel.ClassName, reel)
	if reel.Name == "Carte" then
		carteDuJeu = objet
	end
	for n, v in reel:GetAttributes() do
		interne[objet].attributs[n] = v
	end
	if parent then
		objet.Parent = parent
	end
	for _, e in reel:GetChildren() do
		copier(e, objet)
	end
	return objet
end
local jeu = creer("Folder")
interne[jeu].valeurs.CreatorId, interne[jeu].valeurs.CreatorType = 999, roblox.Enum.CreatorType.User
local services = {}
local function service(nom)
	if not services[nom] then
		local ok, reel = pcall(function() return place:GetService(nom) end)
		services[nom] = if ok then copier(reel) else creer("Folder")
	end
	return services[nom]
end
Methodes.GetService = function(_, nom) return service(nom) end
local fermetures = {}
Methodes.BindToClose = function(_, f) table.insert(fermetures, f) end

local monde = service("Workspace")
monde.CurrentCamera = creer("Camera")
monde.CurrentCamera.ViewportSize = Vector2.new(1280, 720)
monde.CurrentCamera.CFrame = CFrame.new(0, 20, 60)
local moi
-- Vue de dessus centrée sur le joueur : le plus proche du viseur est le plus proche de lui.
Methodes.WorldToViewportPoint = function(_, p)
	local o = if moi and moi.Character then moi.Character.HumanoidRootPart.Position else Vector3.zero
	return Vector3.new(640 + (p.X - o.X) * 3, 360 + (p.Z - o.Z) * 3, 1), true
end
Methodes.ViewportPointToRay = function(_, x, y) return { Origin = Vector3.new(x - 640, 50, y - 360), Direction = Vector3.new(0, -1, 0) } end
local function boite(s)
	if s.perimee then
		local p, t = s.objet.Position, s.objet.Size / 2
		s.x0, s.y0, s.z0, s.x1, s.y1, s.z1 = p.X - t.X, p.Y - t.Y, p.Z - t.Z, p.X + t.X, p.Y + t.Y, p.Z + t.Z
		s.actif = s.objet.CanQuery ~= false
		s.perimee = false
	end
	return s
end
Methodes.Raycast = function(_, o, d)
	local ox, oy, oz, dx, dy, dz = o.X, o.Y, o.Z, d.X, d.Y, d.Z
	local ix, iy, iz = 1 / (dx + 1e-9), 1 / (dy + 1e-9), 1 / (dz + 1e-9)
	local proche, objet = 1, nil
	for s in solides do
		if s.perimee then boite(s) end
		if s.actif then
			local ax, bx = (s.x0 - ox) * ix, (s.x1 - ox) * ix
			if ax > bx then ax, bx = bx, ax end
			local ay, by = (s.y0 - oy) * iy, (s.y1 - oy) * iy
			if ay > by then ay, by = by, ay end
			local az, bz = (s.z0 - oz) * iz, (s.z1 - oz) * iz
			if az > bz then az, bz = bz, az end
			local entree, sortie = math.max(ax, ay, az), math.min(bx, by, bz)
			if entree <= sortie and entree >= 0 and entree < proche then
				proche, objet = entree, s.objet
			end
		end
	end
	return if objet then { Position = o + d * proche, Instance = objet } else nil
end
Methodes.GetPartBoundsInRadius = function(_, c, r)
	local l = {}
	local cx, cy, cz = c.X, c.Y, c.Z
	for s in solides do
		if s.perimee then boite(s) end
		local x, y, z = math.clamp(cx, s.x0, s.x1) - cx, math.clamp(cy, s.y0, s.y1) - cy, math.clamp(cz, s.z0, s.z1) - cz
		if x * x + y * y + z * z <= r * r then
			table.insert(l, s.objet)
		end
	end
	return l
end
Methodes.CreatePath = function()
	local depart, but
	return {
		Status = roblox.Enum.PathStatus.Success,
		ComputeAsync = function(_, a, b) depart, but = a, b fauxTask.wait(0.05) end,
		-- Par la rue la plus proche : suffisant pour un essai.
		GetWaypoints = function()
			local marche = roblox.Enum.PathWaypointAction.Walk
			local rue = if depart.X < 0 then -38 else 38
			return { { Position = depart, Action = marche }, { Position = Vector3.new(rue, 3, depart.Z), Action = marche }, { Position = Vector3.new(rue, 3, but.Z), Action = marche }, { Position = but, Action = marche } }
		end,
	}
end
Methodes.RegisterCollisionGroup = function() end
Methodes.CollisionGroupSetCollidable = function() end

-- Réseau -----------------------------------------------------------------------------
local statistiques = { effets = {}, ko = {}, bots = {} }
Methodes.FireAllClients = function(self, ...)
	local nom, a, b, c = ...
	statistiques.effets[nom] = (statistiques.effets[nom] or 0) + 1
	if nom == "journal" then
		statistiques.ko[c or "vide"] = (statistiques.ko[c or "vide"] or 0) + 1
	end
	self.OnClientEvent:tirer(...)
end
Methodes.FireClient = function(self, _joueur, ...) self.OnClientEvent:tirer(...) end
Methodes.FireServer = function(self, ...) self.OnServerEvent:tirer(moi, ...) end

-- Joueurs et personnages -----------------------------------------------------------------
local joueurs = service("Players")
-- Nom, parent, pièce, attache sur le parent (x, y), attache sur la pièce (x, y).
local ARTICULATIONS = {
	{ "Root", "HumanoidRootPart", "LowerTorso", 0, -1, 0, -0.2 },
	{ "Waist", "LowerTorso", "UpperTorso", 0, 0.2, 0, -0.8 },
	{ "Neck", "UpperTorso", "Head", 0, 0.8, 0, -0.6 },
}
for _, c in { { "Right", 1 }, { "Left", -1 } } do
	local n, x = c[1], c[2]
	for _, a in {
		{ "Shoulder", "UpperTorso", "UpperArm", x, 0.563, -0.5 * x, 0.394 },
		{ "Elbow", "UpperArm", "LowerArm", 0, -0.334, 0, 0.259 },
		{ "Wrist", "LowerArm", "Hand", 0, -0.501, 0, 0.125 },
		{ "Hip", "LowerTorso", "UpperLeg", 0.5 * x, -0.2, 0, 0.421 },
		{ "Knee", "UpperLeg", "LowerLeg", 0, -0.401, 0, 0.379 },
		{ "Ankle", "LowerLeg", "Foot", 0, -0.548, 0, 0.1 },
	} do
		table.insert(ARTICULATIONS, { n .. a[1], if a[2]:find("Torso") then a[2] else n .. a[2], n .. a[3], a[4], a[5], a[6], a[7] })
	end
end
local R6 = table.find(process.args, "r6") ~= nil
local ARTICULATIONS_R6 = {}
do
	local couche = CFrame.fromMatrix(Vector3.zero, Vector3.new(-1, 0, 0), Vector3.new(0, 0, 1), Vector3.new(0, 1, 0))
	local d, g = CFrame.Angles(0, math.pi / 2, 0), CFrame.Angles(0, -math.pi / 2, 0)
	for _, a in {
		{ "RootJoint", "HumanoidRootPart", "Torso", couche, couche },
		{ "Neck", "Torso", "Head", CFrame.new(0, 1, 0) * couche, CFrame.new(0, -0.5, 0) * couche },
		{ "Right Shoulder", "Torso", "Right Arm", CFrame.new(1, 0.5, 0) * d, CFrame.new(-0.5, 0.5, 0) * d },
		{ "Left Shoulder", "Torso", "Left Arm", CFrame.new(-1, 0.5, 0) * g, CFrame.new(0.5, 0.5, 0) * g },
		{ "Right Hip", "Torso", "Right Leg", CFrame.new(1, -1, 0) * d, CFrame.new(0.5, 1, 0) * d },
		{ "Left Hip", "Torso", "Left Leg", CFrame.new(-1, -1, 0) * g, CFrame.new(-0.5, 1, 0) * g },
	} do
		table.insert(ARTICULATIONS_R6, a)
	end
end
local function personnage(nom)
	local m = creer("Model")
	m.Name = nom
	local h = creer("Humanoid")
	h.Parent = m
	h.Health = 100
	if R6 then -- ancien corps de Roblox, en six morceaux
		for _, n in { "HumanoidRootPart", "Torso", "Head", "Right Arm", "Left Arm", "Right Leg", "Left Leg" } do
			local p = creer("Part")
			p.Name = n
			p.CFrame = CFrame.new(1500, 3, 0)
			p.Parent = m
		end
		m.HumanoidRootPart.Transparency = 1
		m.HumanoidRootPart.AssemblyLinearVelocity = Vector3.zero
		for _, a in ARTICULATIONS_R6 do
			local j = creer("Motor6D")
			j.Name, j.C0, j.C1 = a[1], a[4], a[5]
			j.Parent = m[a[2]]
		end
		return m
	end
	for _, n in { "HumanoidRootPart", "Head", "UpperTorso", "LowerTorso", "RightUpperArm", "RightLowerArm", "RightHand", "LeftUpperArm", "LeftLowerArm", "LeftHand", "RightUpperLeg", "RightLowerLeg", "RightFoot", "LeftUpperLeg", "LeftLowerLeg", "LeftFoot" } do
		local p = creer("Part")
		p.Name = n
		p.CFrame = CFrame.new(1500, 3, 0)
		p.Parent = m
	end
	m.HumanoidRootPart.Transparency = 1
	m.HumanoidRootPart.AssemblyLinearVelocity = Vector3.zero
	for _, a in ARTICULATIONS do
		local j = creer("Motor6D")
		j.Name = a[1]
		j.C0, j.C1 = CFrame.new(a[4], a[5], 0), CFrame.new(a[6], a[7], 0)
		j.Parent = m[a[3]]
	end
	return m
end
Methodes.CreateHumanoidModelFromDescriptionAsync = function(_, d) assert(d:IsA("HumanoidDescription")) return personnage("bot") end
Methodes.GetPlayers = function() return if moi then { moi } else {} end
Methodes.LoadCharacterAsync = function(j)
	if j.Character then
		j.Character:Destroy()
	end
	local m = personnage(j.DisplayName)
	m.Parent = monde
	j.Character = m
	m.Humanoid.Died:Connect(function() fauxTask.delay(3, function() if j.Character == m then j:LoadCharacterAsync() end end) end)
	j.CharacterAdded:tirer(m)
end

-- Sauvegarde en mémoire
local disque = {}
Methodes.GetDataStore = function() return {
	GetAsync = function(_, c) return if disque[c] then serde.decode("json", disque[c]) else nil end,
	UpdateAsync = function(_, c, f) disque[c] = serde.encode("json", f(nil)) end,
} end

-- Divers services
local rendus = {}
Methodes.BindToRenderStep = function(_, nom, ordre, f) table.insert(rendus, { nom = nom, ordre = ordre, f = f }) table.sort(rendus, function(a, b) return a.ordre < b.ordre end) end
Methodes.AddItem = function(_, objet, d) fauxTask.delay(d, function() if not interne[objet].detruit then objet:Destroy() end end) end
Methodes.IsStudio = function() return false end
Methodes.SetCoreGuiEnabled = function() end
Methodes.GetStringForKeyCode = function(_, code) return if code.Name == "Q" then "A" else code.Name end
Methodes.GetMouseLocation = function() return Vector2.new(640, 360) end
Methodes.GetLastInputType = function() return roblox.Enum.UserInputType.MouseMovement end
local entrees = service("UserInputService")
entrees.TouchEnabled = process.args[2] == "tactile"
entrees.KeyboardEnabled = not entrees.TouchEnabled
entrees.MouseEnabled = entrees.KeyboardEnabled
Methodes.Create = function(_, objet, info, but)
	return { Play = function()
		fauxTask.delay(info.duree, function()
			if not interne[objet].detruit then
				for n, v in but do objet[n] = v end
			end
		end)
	end }
end

-- Environnement des scripts -----------------------------------------------------------------
local RandomFaux = { new = function()
	return {
		NextNumber = function(_, a, b) return (a or 0) + ((b or 1) - (a or 0)) * math.random() end,
		NextInteger = function(_, a, b) return math.random(a, b) end,
		NextUnitVector = function() return Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.501).Unit end,
	}
end }
local env = {
	game = jeu, workspace = monde, task = fauxTask,
	Instance = { new = function(c) return creer(c) end },
	os = setmetatable({ clock = function() return temps end }, { __index = os }),
	RaycastParams = { new = function() return {} end },
	OverlapParams = { new = function() return {} end },
	TweenInfo = { new = function(d) return { duree = d } end },
	Random = RandomFaux, typeof = typeof,
	warn = function(...) erreur("warn : " .. table.concat({ ... }, " ")) end,
	print = print, pcall = pcall,
}
for _, n in { "Vector3", "Vector2", "CFrame", "Color3", "UDim", "UDim2", "Enum", "NumberSequence", "NumberSequenceKeypoint", "NumberRange", "ColorSequence" } do
	env[n] = roblox[n]
end
env.CFrame = CFrame
local modules = {}
local function executer(script)
	local e = table.clone(env)
	e.script = script
	e.require = function(m)
		if modules[m] == nil then
			modules[m] = executer(m)
		end
		return modules[m]
	end
	return luau.load(script.Source, { debugName = script.Name, environment = e })()
end

-- Physique très simple ------------------------------------------------------------------------
local function bouger(dt)
	for _, m in monde:GetChildren() do
		local h = m:IsA("Model") and m:FindFirstChildOfClass("Humanoid")
		if h and h.Health > 0 then
			local r = m.HumanoidRootPart
			local i = interne[h]
			local p, rot = r.CFrame.Position, r.CFrame.Rotation
			local elan = r:FindFirstChild("Impulsion")
			i.vy = i.vy or 0
			if elan then
				local v = elan:FindFirstChildOfClass("LinearVelocity").VectorVelocity
				p += v * dt
				i.vy = v.Y
			else
				i.vy -= 196 * dt
				p += Vector3.new(0, i.vy * dt, 0)
				local ecart = if i.but then (i.but - p) * Vector3.new(1, 0, 1) else Vector3.zero
				if ecart.Magnitude > 1 then
					p += ecart.Unit * math.min(ecart.Magnitude, h.WalkSpeed * dt)
					rot = CFrame.lookAt(Vector3.zero, ecart).Rotation
				end
			end
			-- Murs : on s'arrête devant. Sol : on se pose dessus.
			local ancien = r.CFrame.Position
			local pas = (p - ancien) * Vector3.new(1, 0, 1)
			if pas.Magnitude > 0.01 and monde:Raycast(ancien - Vector3.new(0, 0.5, 0), pas + pas.Unit) then
				p = Vector3.new(ancien.X, p.Y, ancien.Z)
				if h.Jump then
					i.vy = 45
				end
			end
			h.Jump = false
			local sol = monde:Raycast(Vector3.new(p.X, math.max(p.Y, ancien.Y), p.Z), Vector3.new(0, -3.2, 0))
			if sol and i.vy <= 0 then
				p = Vector3.new(p.X, sol.Position.Y + 3, p.Z)
				i.vy = 0
			end
			if p ~= p or p.Magnitude > 1e5 then
				error("position invalide pour " .. m.Name)
			end
			r.CFrame = CFrame.new(p) * rot
			r.AssemblyLinearVelocity = i.vitesse or (p - ancien) / dt
		end
	end
end

local course = service("RunService")
local function avancer(duree)
	local fin = temps + duree
	while temps < fin do
		local dt = 1 / 60
		temps += dt
		local prets, restants = {}, {}
		for _, a in attente do
			table.insert(if a.t <= temps then prets else restants, a)
		end
		attente = restants
		for _, a in prets do
			reprendre(a.fil, table.unpack(a.args))
		end
		course.PreSimulation:tirer(dt)
		bouger(dt)
		course.Heartbeat:tirer(dt)
		for _, r in rendus do
			reprendre(coroutine.create(r.f), dt)
		end
		course.RenderStepped:tirer(dt)
		if next(erreurs) then
			break
		end
	end
end

local function controler()
	for e, n in erreurs do
		print(`ERREUR ({n}x) {e}`)
	end
	if next(erreurs) then
		process.exit(1)
	end
end

-- Déroulement --------------------------------------------------------------------------------------
local function touche(nom, appui)
	local code = roblox.Enum.KeyCode[nom]
	entrees[if appui then "InputBegan" else "InputEnded"]:tirer({ KeyCode = code, UserInputType = roblox.Enum.UserInputType.Keyboard }, false)
end

fauxTask.spawn(function() executer(service("ServerScriptService").Serveur.Main) end)
moi = creer("Player")
moi.Parent = joueurs
moi.UserId = 1
moi.DisplayName = "Testeur"
joueurs.LocalPlayer = moi
creer("Folder").Parent = moi
moi:GetChildren()[1].Name = "PlayerGui"
joueurs.PlayerAdded:tirer(moi)
moi:LoadCharacterAsync()
local client = service("StarterPlayer").StarterPlayerScripts.Client
fauxTask.spawn(function() executer(client.Main) end)
avancer(3)
controler()

local ecran = moi.PlayerGui.Eveil
-- Description de l'interface, pour en dessiner un aperçu.
local function decrire(o)
	local i = interne[o]
	local d = { classe = i.classe, nom = i.nom, enfants = {} }
	for _, n in { "Text", "TextSize", "TextTransparency", "BackgroundTransparency", "Visible", "Rotation", "Scale", "Thickness", "Transparency", "ClipsDescendants" } do
		local ok, v = pcall(function() return o[n] end)
		if ok and (type(v) == "number" or type(v) == "string" or type(v) == "boolean") then d[n] = v end
	end
	local okDefile, defile = pcall(function() return o.CanvasPosition end)
	if okDefile and typeof(defile) == "Vector2" then d.Defile = defile.Y end
	for _, n in { "Position", "Size" } do
		local ok, v = pcall(function() return o[n] end)
		if ok and typeof(v) == "UDim2" then d[n] = { v.X.Scale, v.X.Offset, v.Y.Scale, v.Y.Offset } end
	end
	for _, n in { "BackgroundColor3", "TextColor3", "Color" } do
		local ok, v = pcall(function() return o[n] end)
		if ok and typeof(v) == "Color3" then d[n] = "#" .. v:ToHex() end
	end
	for _, n in { "TextXAlignment", "Font" } do
		local ok, v = pcall(function() return o[n] end)
		if ok and v then d[n] = v.Name end
	end
	local ok, a = pcall(function() return o.AnchorPoint end)
	if ok and a then d.Ancre = { a.X, a.Y } end
	local ok2, c = pcall(function() return o.CornerRadius end)
	if ok2 and c then d.Coin = c.Offset end
	for _, e in i.enfants do table.insert(d.enfants, decrire(e)) end
	return d
end
local vue = mode == "partie" and process.args[3] ~= "r6" and process.args[3]
if vue then
	fs.writeFile(vue .. "-menu.json", serde.encode("json", decrire(ecran)))
	ecran.Menu.arme.Activated:tirer()
	ecran.Menu.Liste_arme.Katana.Activated:tirer()
	fs.writeFile(vue .. "-armes.json", serde.encode("json", decrire(ecran)))
	ecran.Menu.grimoire.Activated:tirer()
end

if mode ~= "partie" then
	local S = service("ServerScriptService").Serveur
	local P = service("ReplicatedStorage").Partage
	local Combat, Competences, Bots = modules[S.Combat], modules[S.Competences], modules[S.Bots]
	local Blessures, Eveils = modules[S.Blessures], modules[S.Eveils]
	local Pouvoirs, Armes, Reglages = modules[P.Pouvoirs], modules[P.Armes], modules[P.Reglages]
	local PLACE = Vector3.new(38, 3, 20)
	local avancerVrai = avancer
	local function avancer(duree)
		avancerVrai(duree)
		controler()
	end

	local function mannequin(nom, pouvoir, arme)
		local m = personnage(nom)
		m.Parent = monde
		return assert(Combat.inscrire(m, nil, nom, pouvoir, arme or "mains"), "inscription de " .. nom)
	end
	local function face(a, b, ecart)
		a.racine.CFrame = CFrame.lookAt(PLACE, PLACE + Vector3.new(0, 0, -1))
		b.racine.CFrame = CFrame.lookAt(PLACE + Vector3.new(0, 0, -ecart), PLACE)
	end
	local function neuf(c)
		Blessures.toutSoigner(c)
		c.humanoide.Health = 100
		c.invincibleJusqua, c.etourdiJusqua, c.occupeJusqua, c.figeJusqua, c.contreJusqua, c.agresseurQuand = 0, 0, 0, 0, 0, -100
		c.recharges, c.garde, c.quandMembre = {}, 100, 0
		c.energie = 100
		Combat.concentrer(c, false)
	end
	local function oter(c)
		Combat.retirer(c.modele)
		if not interne[c.modele].detruit then c.modele:Destroy() end
	end
	local function viderBots()
		Reglages.combattantsMin = 0
		for m in table.clone(Bots.actifs) do
			Bots.actifs[m] = nil
			Combat.retirer(m)
			m:Destroy()
		end
		-- Seul le sol autour du test compte : les rayons vont bien plus vite.
		for s in table.clone(solides) do
			boite(s)
			if s.x0 < 1000 and (s.x1 < PLACE.X - 45 or s.x0 > PLACE.X + 45 or s.z1 < PLACE.Z - 45 or s.z0 > PLACE.Z + 45 or s.y0 > 1) then
				solides[s] = nil
			end
		end
	end

	if mode == "techniques" then
		viderBots()
		avancer(1)
		local SANS_DEGATS = { contre = true, eveil = true, retour = true, voile = true, barriere = true, temps = true, attraction = true }
		local lignes = 0
		for _, id in Pouvoirs.ordre do
			for _, eveille in if Pouvoirs.liste[id].eveil then { false, true } else { false } do
				local a, b = mannequin("A", id), mannequin("B", "aucun")
				avancer(0.1)
				if eveille then
					neuf(a)
					Eveils.lancer(a)
					assert(not a.mode, id .. " : pas d'éveil à pleine vie")
					a.humanoide.Health = 40
					Blessures.arracher(a, "BD", Vector3.xAxis, b)
					Eveils.lancer(a)
					assert(a.mode and a.modele:FindFirstChild("Parure") and next(a.perdus) == nil, id .. " : éveillé et entier")
					avancer(0.8)
				end
				for n = 1, 4 do
					local tech = Combat.technique(a, n)
					if not eveille or Pouvoirs.liste[id].eveil.competences[n] then
						if not b.vivant then
							oter(b)
							b = mannequin("B", "aucun")
							avancer(0.1)
						end
						neuf(a)
						neuf(b)
						a.energie = 100
						face(a, b, 8)
						interne[a.humanoide].but, interne[b.humanoide].but = nil, nil
						assert(Competences.lancer(a, n, b.racine.Position), `{id} {n} refusée`)
						if tech.genre == "contre" then
							avancer(0.15)
							Combat.frapper(b, (a.racine.Position - b.racine.Position).Unit)
						end
						local bas = 100
						for _ = 1, 12 do
							avancer(0.25)
							bas = math.min(bas, b.humanoide.Health)
						end
						controler()
						lignes += 1
						local perte = math.floor(100 - bas + 0.5)
						assert(SANS_DEGATS[tech.genre] or perte > 0, `{id}{if eveille then " éveillé" else ""} : « {tech.nom} » ({tech.genre}) ne touche pas`)
						assert(tech.genre ~= "contre" or perte > 0, id .. " : la riposte ne renvoie rien")
						print(`{id}{if eveille then "*" else ""}\t{tech.nom}\t{tech.genre}\t-{perte}`)
					end
				end
				if eveille then
					for _ = 1, 80 do if a.mode then avancer(0.25) end end
					assert(not a.mode and not a.modele:FindFirstChild("Parure"), id .. " : l'éveil se termine")
				end
				oter(a)
				oter(b)
				avancer(0.1)
				controler()
			end
		end
		print(`{lignes} techniques essayées, {math.floor(temps)} s simulées, aucune erreur`)
	elseif mode == "armes" then
		viderBots()
		avancer(1)
		local chance = Reglages.chanceMembre
		Reglages.chanceMembre = 0
		for _, id in Armes.ordre do
			local a, b = mannequin("A", "brasier", id), mannequin("B", "brasier")
			neuf(a)
			neuf(b)
			face(a, b, Armes.liste[id].portee - 1.5)
			assert(a.modele:GetAttribute("Arme") == id and (id == "mains") == (a.modele:FindFirstChild("Arme") == nil), id .. " en main")
			local debut, coups = temps, 0
			while b.vivant and temps - debut < 30 do
				face(a, b, Armes.liste[id].portee - 1.5)
				b.saigne = 0
				b.humanoide.Health = math.min(b.humanoide.Health, 100)
				Combat.frapper(a, Vector3.new(0, 0, -1))
				avancer(0.05)
			end
			controler()
			assert(not b.vivant, id .. " : K.O. possible")
			print(`{id}\tK.O. en {string.format("%.1f", temps - debut)} s sur une cible immobile`)
			oter(a)
			oter(b)
		end
		Reglages.chanceMembre = chance
		-- Fréquence des membres perdus sur de vrais échanges.
		for _, arme in { "mains", "katana", "hache" } do
			local pertes, morts = 0, 0
			for _ = 1, 40 do
				local x, y = mannequin("X", "brasier", arme), mannequin("Y", "brasier")
				neuf(x)
				neuf(y)
				local n = 0
				while y.vivant and n < 40 do
					n += 1
					Combat.blesser(x, y, { degats = Armes.liste[arme].degats[1], tranchant = Armes.liste[arme].tranchant })
					avancer(0.1)
					if n % 4 == 0 then avancer(0.4) end
				end
				for _ in y.perdus do pertes += 1 end
				morts += if y.vivant then 0 else 1
				oter(x)
				oter(y)
			end
			controler()
			print(`{arme} : {pertes / 40} membre(s) perdu(s) par K.O., {morts} K.O. sur 40`)
		end
		print(`armes : tout est bon, {math.floor(temps)} s simulées`)
	elseif mode == "poses" then
		-- Planche de contrôle des animations : arme:geste[:avant[:duree]] ..., à dessiner ensuite.
		viderBots()
		avancer(0.2)
		local Postures = modules[client.Postures]
		local planche = {}
		local INSTANTS = { -1, 0.35, 0.7, 1, 1.05, 1.12, 1.25, 1.45 }
		for i = 3, #process.args do
			if process.args[i] == "r6" then continue end
			local arme, geste, avant, duree = table.unpack(process.args[i]:split(":"))
			avant, duree = tonumber(avant) or 0.2, tonumber(duree)
			local c = mannequin("P", "brasier", arme)
			neuf(c)
			c.racine.CFrame = CFrame.new(PLACE)
			local images = {}
			local function photo()
				local pose = { HumanoidRootPart = CFrame.identity }
				local l = {}
				for _, a in if R6 then ARTICULATIONS_R6 else ARTICULATIONS do
					local j = c.modele[if R6 then a[2] else a[3]]:FindFirstChild(a[1])
					pose[a[3]] = pose[a[2]] * j.C0 * j.Transform * j.C1:Inverse()
					table.insert(l, { n = a[3], c = { pose[a[3]]:GetComponents() } })
				end
				local cote = if c.perdus.BD then "Left" else "Right"
				local prise = (if R6 then pose[cote .. " Arm"] * CFrame.new(0, -0.95, 0) else pose[cote .. "Hand"] * CFrame.new(0, -0.2, 0)) * CFrame.Angles(math.rad(-14), 0, 0)
				for _, p in c.arme.pieces do
					table.insert(l, { f = p.forme, s = { p.taille.X, p.taille.Y, p.taille.Z }, k = "#" .. p.couleur:ToHex(), c = { (prise * p.place):GetComponents() } })
				end
				table.insert(images, l)
			end
			local attribut = geste:sub(1, 1) == "@"
			if attribut then
				for a in geste:sub(2):gmatch("[^+]+") do
					if a:sub(1, 6) == "Perdu_" then Blessures.arracher(c, a:sub(7), Vector3.xAxis, c)
					elseif a == "court" then interne[c.humanoide].vitesse = Vector3.new(0, 0, -18)
					elseif a == "saute" then interne[c.humanoide].vitesse = Vector3.new(0, 30, 0)
					elseif a == "tombe" then interne[c.humanoide].vitesse = Vector3.new(0, -30, 0)
					elseif a == "bandage" then avancer(0.1) Postures.jouer(c.modele, a, 0, 9)
					elseif a ~= "repos" then c.modele:SetAttribute(a, true) if a == "Etourdi" then c.etourdiJusqua = temps + 9 end end
				end
				for _ = 1, 8 do avancer(0.2) photo() end
			else
				avancer(0.8)
				local debut = temps
				for _, u in INSTANTS do
					if u == -1 then photo() Postures.jouer(c.modele, geste, avant, duree) continue end
					local t = debut + (if u <= 1 then u * avant else avant + (u - 1) * (if duree then duree * 2 else 1))
					avancer(math.max(0, t - temps - 0.001))
					photo()
				end
			end
			table.insert(planche, { nom = process.args[i], images = images })
			oter(c)
		end
		fs.writeFile(process.args[2], serde.encode("json", planche))
	elseif mode == "corps" then
		viderBots()
		avancer(1)
		local a, b = mannequin("A", "brasier", "katana"), mannequin("B", "brasier", "pelle")
		avancer(0.1)
		neuf(b)
		-- Un bras : l'arme à deux mains tombe, l'ultime est refusé, une technique simple passe.
		Blessures.arracher(b, "BD", Vector3.xAxis, a)
		assert(b.modele.RightHand.Transparency == 1 and b.modele:FindFirstChild("MoignonBD") and b.modele:GetAttribute("Perdu_BD"), "bras caché")
		assert(b.modele:GetAttribute("Arme") == "mains", "la pelle tombe")
		b.energie = 100
		assert(not Competences.lancer(b, 4, PLACE), "ultime à deux mains refusé")
		assert(b.energie == 100, "la jauge est gardée")
		assert(Competences.lancer(b, 1, PLACE), "technique à une main permise")
		avancer(1)
		Blessures.arracher(a, "BD", Vector3.xAxis, b)
		assert(a.modele:GetAttribute("Arme") == "katana", "le katana change de main")
		-- Énergie : payée, refusée quand elle manque, rechargée en se concentrant, coupée par un coup.
		neuf(b)
		avancer(0.1)
		b.energie = 100
		assert(Competences.lancer(b, 1, PLACE) and b.energie == 100 - Combat.technique(b, 1).cout, "la technique est payée")
		avancer(2)
		b.energie = 0
		assert(not Competences.lancer(b, 2, PLACE), "pas d'énergie, pas de technique")
		neuf(b)
		b.energie = 0
		Combat.concentrer(b, true)
		avancer(1)
		assert(b.concentre and b.energie > 30 and b.humanoide.WalkSpeed == Reglages.vitesseConcentration, "la concentration recharge")
		Combat.blesser(a, b, { degats = 1, etourdit = 0.3 })
		assert(not b.concentre and b.modele:GetAttribute("Concentre") == false, "un coup coupe la concentration")
		avancer(0.5)
		neuf(b)
		b.energie = 95
		Combat.concentrer(b, true)
		avancer(0.5)
		assert(not b.concentre and b.energie == 100, "barre pleine : fin de la concentration")
		-- Une jambe puis deux : plus lent, plus d'esquive.
		neuf(b)
		avancer(0.1)
		local normale = b.humanoide.WalkSpeed
		Blessures.arracher(b, "JD", Vector3.xAxis, a)
		avancer(0.1)
		local boite = b.humanoide.WalkSpeed
		Blessures.arracher(b, "JG", Vector3.xAxis, a)
		avancer(0.1)
		local rampe = b.humanoide.WalkSpeed
		assert(rampe < boite and boite < normale and rampe > 0, `vitesses {normale} > {boite} > {rampe}`)
		print(`vitesse : entier {normale}, une jambe {string.format("%.1f", boite)}, sans jambes {string.format("%.1f", rampe)}`)
		-- Hémorragie : elle coagule seule, mais elle peut achever.
		neuf(b)
		Blessures.saigner(b, 4, a)
		avancer(5)
		assert(b.humanoide.Health < 90 and b.vivant and b.saigne < 4, "saigne et coagule")
		b.occupeJusqua = 0
		Blessures.bander(b)
		avancer(2.5)
		assert(b.saigne == 0, "le pansement arrête l'hémorragie")
		-- Interrompu par un coup.
		neuf(b)
		b.prochainBandage = 0
		Blessures.saigner(b, 3, a)
		Blessures.bander(b)
		avancer(0.5)
		Combat.blesser(a, b, { degats = 1, etourdit = 0.5 })
		avancer(2.5)
		assert(b.saigne > 0, "un coup interrompt le pansement")
		-- Repousse au calme.
		neuf(a)
		neuf(b)
		Blessures.arracher(b, "BG", Vector3.xAxis, a)
		b.saigne = 0
		avancer(Reglages.delaiRepousse + 1)
		assert(not b.perdus.BG and b.modele.LeftHand.Transparency == 0 and not b.modele:FindFirstChild("MoignonBG"), "le bras repousse")
		neuf(b)
		b.humanoide.Health = 3
		local koAvant = statistiques.ko.brasier or 0
		Blessures.saigner(b, 4, a)
		avancer(2)
		assert(not b.vivant and (statistiques.ko.brasier or 0) == koAvant + 1, "mort d'hémorragie, créditée à l'auteur")
		print(`corps : tout est bon, {math.floor(temps)} s simulées`)
	elseif mode == "equilibre" then
		-- Bots seuls. On compte le temps de présence de chacun pour comparer à égalité.
		local presence, ko, morts = {}, {}, {}
		local arme = {}
		service("ReplicatedStorage").Reseau.Effet.OnClientEvent.ecoutes = {}
		local blesserVrai = Combat.surKO
		Combat.surKO = function(victime, auteur, ...)
			local cle = victime.pouvoir
			morts[cle] = (morts[cle] or 0) + 1
			if auteur then
				ko[auteur.pouvoir] = (ko[auteur.pouvoir] or 0) + 1
				arme[auteur.armeId] = arme[auteur.armeId] or { 0, 0 }
				arme[auteur.armeId][1] += 1
			end
			return blesserVrai(victime, auteur, ...)
		end
		Combat.casser = function() return 0 end
		Reglages.combattantsMin = 10
		-- Terrain plat et sans affichage : on compare les grimoires, pas la ville.
		for s in table.clone(solides) do
			if boite(s).y1 > 1.5 then solides[s] = nil end
		end
		table.clear(rendus)
		course.PreSimulation.ecoutes, course.RenderStepped.ecoutes = {}, {}
		local fin = temps + (tonumber(process.args[2]) or 10) * 60
		while temps < fin and not next(erreurs) do
			avancer(0.5)
			for _, c in Combat.copie() do
				presence[c.pouvoir] = (presence[c.pouvoir] or 0) + 0.5
				arme[c.armeId] = arme[c.armeId] or { 0, 0 }
				arme[c.armeId][2] += 0.5
			end
		end
		controler()
		print("DONNEES " .. serde.encode("json", { presence = presence, ko = ko, morts = morts, arme = arme }))
	end
	process.exit(0)
end

assert(moi:GetAttribute("EnArene") == false, "le joueur commence au menu")
local Menu = service("ReplicatedStorage").Reseau.Menu
-- Sans argent, un pouvoir payant reste verrouillé.
Menu:FireServer("acheter", "givre")
assert(moi:GetAttribute("Pouvoir") == "brasier" and not moi:GetAttribute("Debloque_givre"), "givre verrouillé")
-- Le créateur du jeu, lui, a tout.
interne[jeu].valeurs.CreatorId = 1
Menu:FireServer("choisir", "givre")
assert(moi:GetAttribute("Pouvoir") == "givre", "tout est ouvert au créateur")
Menu:FireServer("choisir", "brasier")
interne[jeu].valeurs.CreatorId = 999
Menu:FireServer("choisir", "givre")
assert(moi:GetAttribute("Pouvoir") == "brasier", "refermé pour les autres")
-- Demandes absurdes : le serveur doit les ignorer.
local Action = service("ReplicatedStorage").Reseau.Action

local ordre = modules[service("ReplicatedStorage").Partage.Pouvoirs].ordre
local Profils = modules[service("ServerScriptService").Serveur.Profils]
local Combat = modules[service("ServerScriptService").Serveur.Combat]
Profils.lire(moi).eclats = 50000

-- Avec l'option vue : enregistre la ville dans son état actuel, pour la dessiner.
local function photographier(nom)
	if not vue then
		return
	end
	local l = {}
	for b in solides do
		local o = b.objet
		table.insert(l, { s = { o.Size.X, o.Size.Y, o.Size.Z }, c = { o.CFrame:GetComponents() }, k = "#" .. o.Color:ToHex(), n = o.Material.Name == "Neon", t = o.Transparency > 0, f = "Block" })
	end
	fs.writeFile(vue .. "-ville-" .. nom .. ".json", serde.encode("json", l))
end

-- La ville : découpe exacte, effondrement, reconstruction.
local Ville = modules[service("ServerScriptService").Serveur.Ville]
local intacts = Ville.total
do
	local tour, trottoir
	for _, g in Ville.groupes do
		if g.dossier.Name == "Immeuble1" then tour = g end
		if g.dossier.Name == "Trottoir22" then trottoir = g end
	end
	local avant = trottoir.volume
	local n = Ville.exploser(Vector3.new(-8, 0.5, 21), 4, nil)
	local cellule = 25 / 7
	assert(n > 0 and math.abs(avant - trottoir.volume - n * cellule * cellule * 0.5) < 0.01, "la découpe conserve le volume")
	local haut = tour.max.Y
	Ville.exploser(Vector3.new(-76, 30, -60), 6, nil)
	assert(tour.volume > tour.volumeInitial * 0.9, "un trou au milieu d'un mur ne fait pas tomber la tour")
	for _, p in { { -96, -92 }, { -76, -92 }, { -56, -92 }, { -96, -60 }, { -76, -60 }, { -56, -60 }, { -96, -76 }, { -56, -76 } } do
		Ville.exploser(Vector3.new(p[1], 6, p[2]), 9, nil)
	end
	local reste = 0
	for p in tour.pieces do reste = math.max(reste, p.max.Y) end
	assert(reste < 14, "sans rez-de-chaussée, la tour s'effondre (reste " .. reste .. " sur " .. haut .. ")")
	-- Une vague d'énergie à travers l'immeuble du sud, et un soleil sur celui de l'est.
	for z = 50, 100, 6 do
		Ville.exploser(Vector3.new(4, 20, z), 7, nil)
	end
	Ville.exploser(Vector3.new(66, 3, -6), 23, nil)
	Ville.exploser(Vector3.new(-62, 22, 4), 9, nil)
	Ville.exploser(Vector3.new(14, 30, -66), 8, nil)
	photographier("scene")
	for _, g in Ville.groupes do
		Ville.reconstruire(g)
	end
	assert(Ville.total == intacts, "toute la ville est revenue")
	Ville.reconstruire(tour)
	Ville.reconstruire(trottoir)
	assert(math.abs(tour.volume - tour.volumeInitial) < 0.01, "la tour est reconstruite à l'identique")
	controler()
end

for _, id in ordre do
	Menu:FireServer("acheter", id)
	assert(moi:GetAttribute("Pouvoir") == id, "achat de " .. id)
	Menu:FireServer("combattre")
	avancer(4) -- le temps de réapparaître s'il vient d'être mis K.O.
	if not Combat.combattants[moi.Character] then
		avancer(4)
	end
	controler()
	assert(Combat.combattants[moi.Character], "entré dans l'arène avec " .. id)
	Action:FireServer("technique", 1, Vector3.new(0 / 0, 0, 0))
	Action:FireServer("technique", 99, Vector3.zero)
	Action:FireServer("technique", "x", {})
	Action:FireServer(nil, nil)
	Menu:FireServer("choisir", 12)

	local fin = temps + minutes * 60 / #ordre
	local images = 0
	while temps < fin and not next(erreurs) do
		images += 1
		statistiques.maxBlocs = math.max(statistiques.maxBlocs or 0, Ville.total)
		local c = Combat.combattants[moi.Character]
		if c then
			local proche, d = nil, math.huge
			for _, autre in Combat.copie() do
				local e = (autre.racine.Position - c.racine.Position).Magnitude
				if autre ~= c and e < d then proche, d = autre, e end
			end
			if proche then
				-- Trop loin : on l'amène au contact, sinon il passe son temps contre un mur.
				if d > 14 then
					c.racine.CFrame = CFrame.lookAt(proche.racine.Position + Vector3.new(0, 1, 6), proche.racine.Position)
				end
				interne[c.humanoide].but = proche.racine.Position + Vector3.new(0, 0, 4)
			end
		end
		local n = ({ "E", "R", "F", "G", "Q", "C", "Y", "H", "X", "X" })[math.random(1, 10)]
		touche(n, true)
		entrees.InputBegan:tirer({ KeyCode = roblox.Enum.KeyCode.Unknown, UserInputType = roblox.Enum.UserInputType.MouseButton1 }, false)
		avancer(0.5)
		if vue and images == 6 and id == "foudre" then fs.writeFile(vue .. "-combat.json", serde.encode("json", decrire(ecran))) end
		touche(n, false)
		avancer(0.2)
	end
	controler()
	photographier(id)
	entrees.WindowFocusReleased:tirer()
	-- Retour au menu : refusé en plein combat, accepté au calme.
	local essais = 0
	while moi:GetAttribute("EnArene") and essais < 200 and not next(erreurs) do
		essais += 1
		for _, autre in Combat.copie() do autre.agresseurQuand = -100 end
		touche("B", true)
		avancer(0.2)
	end
	avancer(0.5)
	assert(next(erreurs) or not Combat.combattants[moi.Character], "sorti de l'arène")
end

do -- Un K.O. du joueur rapporte.
	local profil = Profils.lire(moi)
	local ko, eclats = profil.ko, profil.eclats
	Menu:FireServer("combattre")
	avancer(4)
	local c, cible = Combat.combattants[moi.Character], nil
	for _, autre in Combat.copie() do
		if autre ~= c then cible = autre end
	end
	assert(c and cible, "un joueur et un bot en jeu")
	cible.invincibleJusqua, cible.barriereJusqua, cible.contreJusqua, cible.enGarde, cible.humanoide.Health = 0, 0, 0, false, 1
	Combat.blesser(c, cible, { degats = 20 })
	assert(profil.ko == ko + 1 and profil.eclats > eclats, "le K.O. est compté et payé")
	for _ = 1, 200 do
		if not moi:GetAttribute("EnArene") then break end
		for _, autre in Combat.copie() do autre.agresseurQuand = -100 end
		touche("B", true)
		avancer(0.2)
	end
end
-- Armes : achat, arme réservée refusée.
Menu:FireServer("acheterArme", "katana")
assert(moi:GetAttribute("Arme") == "katana", "achat du katana")
Menu:FireServer("acheterArme", "espadon")
Menu:FireServer("arme", "nimporte")
assert(moi:GetAttribute("Arme") == "katana", "arme réservée refusée")

controler()
for _, f in fermetures do fauxTask.spawn(f) end
avancer(1)
local restes = 0
for _, m in monde:GetChildren() do if m.Name == "Effets" then restes = #m:GetChildren() end end
print(`{math.floor(temps)} s simulées, aucune erreur`)
print(`ville : {intacts} blocs au départ, {Ville.total} à la fin, {statistiques.maxBlocs} au plus`)
print("effets :", serde.encode("json", statistiques.effets))
print("K.O. par pouvoir :", serde.encode("json", statistiques.ko))
print("sauvegarde :", disque.joueur_1)
print("objets d'effets encore présents :", restes)
