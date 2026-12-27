-- Fait tourner tout le jeu sans Roblox Studio, dans un faux moteur en temps simulé :
--   lune run outils/essai.luau [minutes] [vue]
-- Un joueur robot utilise chaque pouvoir contre les bots. Toute erreur de script arrête l'essai.
-- Ce n'est PAS le vrai moteur : ni collisions fines, ni rendu, ni réseau.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")
local Vector3, CFrame, Vector2, UDim2 = roblox.Vector3, roblox.CFrame, roblox.Vector2, roblox.UDim2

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
local LIBRES = { CollisionGroup = true, AssemblyLinearVelocity = true, AssemblyAngularVelocity = true, Transform = true, Position = true, Health = true, Jump = true, MoveDirection = true, Character = true, UserId = true, DisplayName = true, CameraType = true, CameraSubject = true, CurrentCamera = true, ViewportSize = true, IsPlaying = true, LocalPlayer = true, CFrame = true, TouchEnabled = true, KeyboardEnabled = true, MouseEnabled = true, Size = true, WalkSpeed = true, Color = true, Looped = true }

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
Methodes.WorldToViewportPoint = function(_, p) return Vector3.new(640 + p.X, 360 + p.Z, 1), true end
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
local moi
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
local function personnage(nom)
	local m = creer("Model")
	m.Name = nom
	local h = creer("Humanoid")
	h.Parent = m
	h.Health = 100
	for _, n in { "HumanoidRootPart", "Head", "UpperTorso", "RightUpperArm" } do
		local p = creer("Part")
		p.Name = n
		p.CFrame = CFrame.new(1500, 3, 0)
		p.Parent = m
	end
	m.HumanoidRootPart.Transparency = 1
	for _, n in { "RightShoulder", "LeftShoulder", "RightElbow", "LeftElbow", "RightHip", "LeftHip", "RightKnee", "LeftKnee", "Waist" } do
		local a = creer("Motor6D")
		a.Name = n
		a.Parent = m.UpperTorso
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
		if ok and type(v) ~= "table" then d[n] = v end
	end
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
local vue = process.args[2] and process.args[3]
if vue then fs.writeFile(vue .. "-menu.json", serde.encode("json", decrire(ecran))) end

assert(moi:GetAttribute("EnArene") == false, "le joueur commence au menu")
local Menu = service("ReplicatedStorage").Reseau.Menu
-- Sans argent, un pouvoir payant reste verrouillé.
Menu:FireServer("acheter", "givre")
assert(moi:GetAttribute("Pouvoir") == "brasier" and not moi:GetAttribute("Debloque_givre"), "givre verrouillé")
-- Demandes absurdes : le serveur doit les ignorer.
local Action = service("ReplicatedStorage").Reseau.Action

local ordre = modules[service("ReplicatedStorage").Partage.Pouvoirs].ordre
local Profils = modules[service("ServerScriptService").Serveur.Profils]
local Combat = modules[service("ServerScriptService").Serveur.Combat]
Profils.lire(moi).eclats = 5000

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
				interne[c.humanoide].but = proche.racine.Position:Lerp(Vector3.zero, 0.1)
			end
		end
		local n = ({ "E", "R", "F", "G", "Q", "C" })[math.random(1, 6)]
		touche(n, true)
		entrees.InputBegan:tirer({ KeyCode = roblox.Enum.KeyCode.Unknown, UserInputType = roblox.Enum.UserInputType.MouseButton1 }, false)
		avancer(0.5)
		if vue and images == 24 and id == "foudre" then fs.writeFile(vue .. "-combat.json", serde.encode("json", decrire(ecran))) end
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
