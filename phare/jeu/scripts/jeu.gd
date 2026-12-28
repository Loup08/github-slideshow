class_name Jeu extends Node3D
# Le chef d'orchestre : jours, nuits, constructions, améliorations.

enum {CHARGE, TITRE, JOUR, NUIT, CHOIX, PERDU, GAGNE}
const SOMMET := 20.0
const NOMS_PLAGES := ["la plage de l'Épave", "l'anse aux Goélands", "la crique du Nord"]
const PRIX := {"baril": 10, "fanal": 40, "rempart": 15, "dynamite": 8}
const OBJETS := ["baril", "fanal", "rempart", "dynamite"]
const DUREE_JOUR := 75.0
const AMELIORATIONS := [
	{"id": "degats", "nom": "Lentille taillée", "texte": "+35 % de dégâts au fusil.", "max": 5},
	{"id": "cadence", "nom": "Ressort neuf", "texte": "Le fusil tire 25 % plus vite.", "max": 4},
	{"id": "canons", "nom": "Prisme double", "texte": "Un rayon de plus à chaque tir.", "max": 2},
	{"id": "perce", "nom": "Lumière perçante", "texte": "Tes tirs traversent un ennemi de plus.", "max": 3},
	{"id": "pioche", "nom": "Pioche de mineur", "texte": "Tu creuses plus large et plus vite.", "max": 3},
	{"id": "cristaux", "nom": "Œil du prospecteur", "texte": "Chaque filon donne 40 % de lumière en plus.", "max": 3},
	{"id": "faisceau", "nom": "Grand réflecteur", "texte": "Le faisceau du phare brûle deux fois plus fort.", "max": 3},
	{"id": "projecteur", "nom": "Moteur huilé", "texte": "Le Projecteur dure 2 s de plus et revient plus vite.", "max": 3},
	{"id": "fanaux", "nom": "Fanaux à répétition", "texte": "Tes fanaux tirent 40 % plus vite.", "max": 3},
	{"id": "poudre", "nom": "Poudre sèche", "texte": "Barils et dynamite : explosion plus large et plus forte.", "max": 3},
	{"id": "coeur", "nom": "Soupe chaude", "texte": "+30 points de vie et tu cours plus vite.", "max": 3},
	{"id": "flamme", "nom": "Huile de baleine bleue", "texte": "La flamme du phare gagne 30 points et se ravive.", "max": 4},
	{"id": "braise", "nom": "Souffle de forge", "texte": "Braise tire plus vite et brûle plus fort.", "max": 3},
	{"id": "orage", "nom": "Paratonnerre", "texte": "La foudre frappe un noyé toutes les 5 secondes.", "max": 3},
]

static var i: Jeu
var etat := CHARGE
var monde: Monde
var nav: Nav
var foule: Foule
var horde: Horde
var debris: Debris
var effets: Effets
var joueur: Joueur
var hud: Hud
var son: Son
var grotte: Grotte
var tours: Tours
var camp: Camp
var braise: Braise
var nuit := 1
var t_phase := 0.0
var flamme := 100.0
var flamme_max := 100.0
var lumiere := 0
var score := 0
var tues := 0
var record := 0
var record_nuit := 0
var stats := {}
var niveaux := {}
var fanaux: Array[Dictionary] = []
var barils: Array[RigidBody3D] = []
var dynamites: Array[RigidBody3D] = []
var filons: Array[Dictionary] = []
var vague: Array[Dictionary] = []
var plages: Array = []
var t_proj := 0.0 # Projecteur en cours
var c_proj := 0.0 # recharge
var angle_phare := 0.0
var cible_phare := Vector3(30, 5, 30)
var cible_jour := 1.0
var choix: Array = []
var tactile := false
var demo := false # tests : partie jouée toute seule
var combo := 0
var t_combo := 0.0
var t_orage := 0.0
var lumieres_gagnees := 0
var gains: Array[Dictionary] = [] # éclats qui volent vers le gardien
var mm_eclats: MultiMesh
var cam_titre := Camera3D.new()
var _saut := false
var _ralenti := 0.0
var _q_t := 0.0
var _apercu := MeshInstance3D.new()
var _t := 0.0

func _ready() -> void:
	i = self; process_mode = Node.PROCESS_MODE_ALWAYS; seed(int(Time.get_unix_time_from_system()))
	tactile = DisplayServer.is_touchscreen_available()
	var f := ConfigFile.new()
	if f.load("user://phare.cfg") == OK: record = f.get_value("r", "score", 0); record_nuit = f.get_value("r", "nuit", 0)
	son = Son.new(self); add_child(son); hud = Hud.new(self); var c := CanvasLayer.new(); add_child(c); c.add_child(hud)
	cam_titre.fov = 58; cam_titre.far = 2400; add_child(cam_titre); cam_titre.current = true; cam_titre.look_at_from_position(Vector3(-55, 12, 78), Vector3(0, 24, 0))
	hud.charge(0.05, "La marée monte…"); await get_tree().process_frame; await get_tree().process_frame
	monde = Monde.new(); add_child(monde); monde.regler_jour(0.55); hud.charge(0.3, "L'île sort de la brume…"); await get_tree().process_frame
	foule = Foule.new(); add_child(foule); debris = Debris.new(self); add_child(debris); await get_tree().process_frame
	horde = Horde.new(self); add_child(horde); effets = Effets.new(self); add_child(effets); hud.charge(0.4, "On remonte les os…"); await get_tree().process_frame
	while not monde.pret(): hud.charge(minf(0.85, hud.avance + 0.004), "L'île sort de la brume…"); await get_tree().process_frame
	grotte = Grotte.new(self); add_child(grotte); grotte.creuser(); hud.charge(0.86, "Les cristaux poussent sous la colline…"); await get_tree().process_frame; await get_tree().process_frame
	while not monde.pret(): await get_tree().process_frame
	await get_tree().physics_frame; await get_tree().physics_frame; grotte.garnir(); camp = Camp.new(self); add_child(camp)
	nav = Nav.new(monde); add_child(nav); tours = Tours.new(self); add_child(tours); nav.obstacle("camp", camp.position, 1.6); nav.obstacle("phare", Vector3(0, SOMMET, 0), 5.0); nav.obstacle("maison", Vector3(-8.6, SOMMET, 6.5), 3.2); nav.obstacle("epave", monde.epave, 6.5)
	while nav.a_faire: nav.pas(); hud.charge(0.85 + 0.1 * (1.0 - nav.a_faire.size() / 36.0), "On trace les sentiers…"); await get_tree().process_frame
	monde.creuse.connect(_sur_creuse)
	joueur = Joueur.new(self); add_child(joueur); joueur.placer(Vector3(5, SOMMET + 0.2, 9)); joueur.process_mode = Node.PROCESS_MODE_PAUSABLE; braise = Braise.new(self); add_child(braise); braise.placer(joueur.position + Vector3(0, 2, 0))
	var e: Mesh = _premiere_maille("res://modeles/eclat.glb"); mm_eclats = effets._multi(e, 60, _mat_cristal())
	var rs := SphereMesh.new(); rs.radius = 1.0; rs.height = 2.0; rs.radial_segments = 20; rs.rings = 10; _apercu.mesh = rs; _apercu.visible = false; add_child(_apercu)
	await _chauffe()
	_remettre(); etat = TITRE; hud.montrer_titre(); son.musique("titre"); print("PRET ", Time.get_ticks_msec())
	if OS.has_feature("web"): JavaScriptBridge.eval("window.jeuPret && jeuPret()")

func _premiere_maille(p: String) -> Mesh:
	var n: Node = (load(p) as PackedScene).instantiate(); var m: Mesh = (n.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh; n.free(); return m

func _mat_cristal() -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0.25, 0.75, 0.95); m.emission_enabled = true; m.emission = Color(0.25, 0.85, 1.0); m.emission_energy_multiplier = 1.8; m.roughness = 0.15; return m

func _chauffe() -> void: # tout montrer une fois derrière l'écran de chargement : pas de saccade ensuite
	hud.charge(0.97, "On allume la lampe…"); var p := cam_titre.global_position - cam_titre.global_basis.z * 14.0
	for k: String in Effets.FX: effets.jouer(k, p, 0.3)
	effets.boum(p, 2.0); effets.tirer(p, p + Vector3.UP * 9.0, 0.0, "test"); debris.gravats(p); debris.planches(p, 2)
	for k: String in ["noye", "rapide", "brute", "mage", "colosse"]: debris.eclater(k, Transform3D(Basis(), p), Vector3.ZERO)
	var l: Array = []
	for k: String in ["noye", "rapide", "brute", "mage", "colosse"]: var a := foule.ozz.ajouter(); foule.jouer(a, "idle", 0.0); l.append([k, a])
	for n in 3:
		foule.debut()
		for a: Array in l: foule.dessiner(a[0], Transform3D(Basis(), p), a[1])
		foule.fin(); foule.ozz.avancer(0.03); effets.avancer(0.016); await get_tree().process_frame
	for a: Array in l: foule.ozz.retirer(a[1])
	grotte.semer(); braise.placer(camp.position + Vector3.UP * 1.5) # un regard sur chaque lieu nouveau
	for v: Array in [[Grotte.CENTRE + Vector3(3, 1, 0), Grotte.CENTRE], [camp.position + Vector3(3, 2, 3), camp.position], [tours.tours[0].c + Vector3(6, 6, 6), tours.tours[0].c]]: cam_titre.look_at_from_position(v[0], v[1]); await get_tree().process_frame; await get_tree().process_frame
	debris.avancer(99.0); effets.sys.stop_all_effects()

# ------------------------------------------------------------------ parties
func _remettre() -> void:
	stats = {"degats": 11.0, "cadence": 0.17, "canons": 1, "perce": 0, "pioche": 0.36, "trou": 1.3, "cristaux": 1.0, "faisceau": 9.0, "duree_proj": 6.0, "recharge": 28.0, "fanaux": 0.55, "poudre": 1.0, "pvmax": 100.0, "vitesse": 6.4, "armure": 1.0, "orage": 0, "braise": 1.0}
	niveaux = {}; nuit = 1; flamme_max = 100.0; flamme = 100.0; lumiere = 40; score = 0; tues = 0; lumieres_gagnees = 0; combo = 0; t_proj = 0.0; c_proj = 0.0
	horde.vider()
	for f: Dictionary in fanaux: nav.oter(f.id); f.noeud.queue_free()
	for b in barils: b.queue_free()
	for d in dynamites: d.queue_free()
	for f: Dictionary in filons: f.noeud.queue_free()
	fanaux.clear(); barils.clear(); dynamites.clear(); filons.clear(); gains.clear(); joueur.pv = 100.0; joueur.vivant = true

func commencer() -> void:
	if etat == PERDU or etat == GAGNE or tues > 0: # une île neuve
		get_tree().paused = false; Jeu.relancer = true; get_tree().reload_current_scene(); return
	_remettre(); joueur.placer(Vector3(4, SOMMET + 0.3, 10), PI + 0.35); joueur.cam.current = true; son.musique("jour"); _jour()

static var relancer := false

func _jour() -> void:
	etat = JOUR; t_phase = DUREE_JOUR; cible_jour = 1.0; son.musique("jour"); _preparer_vague(); _semer_filons(); grotte.semer(); tours.relever(); braise.placer(joueur.global_position + Vector3(0, 2.2, 0))
	hud.annonce("JOUR %d" % nuit, "Creuse sous les lueurs bleues, puis défends le phare." if nuit == 1 else "Ils viendront par %s." % _liste_plages()); hud.masquer()

func _liste_plages() -> String:
	var n := plages.map(func(p: int) -> String: return NOMS_PLAGES[p])
	return n[0] if n.size() == 1 else ("%s et %s" % n if n.size() == 2 else "les trois plages")

func _tomber_nuit() -> void:
	if etat != JOUR: return
	etat = NUIT; t_phase = 0.0; cible_jour = 0.0; son.musique("nuit" if nuit % 5 else "boss"); son.jouer("corne", Vector3(0, 40, 0), 1.0, 2.0); hud.annonce("NUIT %d" % nuit, "Le Capitaine remonte des profondeurs…" if nuit % 5 == 0 else "Les noyés arrivent par %s." % _liste_plages())

func _preparer_vague() -> void:
	vague.clear(); var n := nuit; plages = [[0], [2], [0, 1], [1, 2], [0, 1, 2]][(n - 1) % 5]
	var total := mini(11 + n * 8, 90); var duree := 46.0 + minf(n * 5.0, 40.0); horde.niveau = 1.0 + maxf(0.0, n - 1) * 0.2
	for k in total:
		var u := float(k) / total; var t := 5.0 + u * duree + randf() * 1.5; var h := randf(); var type := "noye"
		if n >= 2 and h < 0.26: type = "rapide"
		elif n >= 3 and h < 0.38: type = "mage"
		elif n >= 4 and h < 0.47: type = "brute"
		if n == 3 and k == total - 1: type = "brute"
		vague.append({"t": t, "type": type, "plage": plages[(k / 4) % plages.size()]})
	if n >= 3 and n != 5:
		for k in mini(1 + (n - 3) / 3, 3): vague.append({"t": 16.0 + k * 14.0 + randf() * 4.0, "type": "colosse", "plage": plages[k % plages.size()]})
	if n % 5 == 0: vague.append({"t": 14.0, "type": "capitaine", "plage": plages[0]})
	vague.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.t < b.t)

func restants() -> int: return vague.size() + horde.vivants()

func horde_plus(type: String, p: Vector3) -> void: horde.creer(type, p, true)

func _semer_filons() -> void:
	for f: Dictionary in filons: f.noeud.queue_free()
	filons.clear(); var essais := 0; var mat := _mat_cristal(); var mh := ShaderMaterial.new(); mh.shader = load("res://shaders/halo.gdshader")
	while filons.size() < 8 and essais < 400:
		essais += 1; var a := randf() * TAU; var r := randf_range(15.0, 46.0) if filons.size() > 1 or nuit > 1 else randf_range(13.5, 19.0); var x := cos(a) * r; var z := sin(a) * r; var h := monde.sol(Vector3(x, 30, z), 5.0)
		if h < 5.0 or h < monde.h0(x, z) - 2.0 or Grotte.dessus(x, z, 2.0) or Vector2(x, z).distance_to(Camp.PLACE) < 5.0 or tours.tours.any(func(t: Dictionary) -> bool: return Vector2(x - t.c.x, z - t.c.z).length() < 4.5) or filons.any(func(f: Dictionary) -> bool: return f.sol.distance_to(Vector3(x, h, z)) < 9.0): continue
		var prof := randf_range(1.3, 1.9) if filons.size() < 2 else randf_range(1.6, 3.2 + minf(nuit * 0.3, 2.0)); var n: Node3D = (load("res://modeles/cristal.glb") as PackedScene).instantiate(); add_child(n); n.position = Vector3(x, h - prof - 0.5, z); n.scale = Vector3.ONE * randf_range(0.8, 1.1); n.rotation.y = randf() * TAU
		for m: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false): m.material_override = mat
		var o := OmniLight3D.new(); o.distance_fade_enabled = true; o.distance_fade_begin = 38.0; o.distance_fade_length = 10.0; o.light_color = Color(0.3, 0.8, 1.0); o.omni_range = 5.0; o.light_energy = 1.6; o.position.y = 0.6; n.add_child(o)
		var halo := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = 0.9; cy.bottom_radius = 0.9; cy.height = 7.0; cy.cap_top = false; cy.cap_bottom = false; cy.radial_segments = 20; cy.rings = 1; halo.mesh = cy; halo.material_override = mh; halo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.add_child(halo); halo.global_transform = Transform3D(Basis(), Vector3(x, h + 3.2, z))
		filons.append({"noeud": n, "p": n.position + Vector3.UP * 0.5, "sol": Vector3(x, h, z), "val": roundi(randf_range(12, 17) * stats.cristaux), "lib": false})

func _sur_creuse(c: Vector3, r: float) -> void:
	for f: Dictionary in filons.duplicate():
		if f.p.distance_to(c) < r + 0.95: _recolter(f)
	for b in barils: b.sleeping = false

func _recolter(f: Dictionary) -> void:
	filons.erase(f); f.noeud.queue_free(); _semer_eclats(f.p, f.val); effets.eclair(f.p + Vector3.UP * 0.5, Color(0.3, 0.85, 1.0), 4.0, 0.7, 9.0); son.jouer("cristal", f.p); hud.vibrer(30); score += 20

func _semer_eclats(p: Vector3, n: int) -> void:
	var paquets := mini(n, 9)
	for k in paquets: gains.append({"p": p, "v": Vector3(randf_range(-3, 3), randf_range(3, 7), randf_range(-3, 3)), "t": 0.0, "n": n / paquets + (1 if k < n % paquets else 0)})

# ------------------------------------------------------------------ coups et explosions
func creuser(p: Vector3, r: float) -> bool: return monde.creuser(p, r)

func secousse(p: Vector3, f: float) -> void: joueur.secousse = maxf(joueur.secousse, f * clampf(1.3 - joueur.global_position.distance_to(p) / 30.0, 0.0, 1.0))

func explosion(p: Vector3, r: float, q: float, cratere := true) -> void:
	effets.boum(p, r); son.jouer("boum", p, randf_range(0.9, 1.1), 3.0); secousse(p, 1.0); hud.vibrer(60); debris.souffle(p, r * 1.6, 13.0); debris.gravats(p, 1.8)
	if q > 0.0:
		var n := horde.souffle(p, r, q)
		if n >= 5: _ralenti = 0.35; hud.exploit("%d d'un coup !" % n)
	if q > 0.0: tours.souffle(p, r * 0.62)
	if cratere: creuser(p + Vector3.UP * 0.2, r * 0.5)
	for b: RigidBody3D in barils.duplicate():
		var d := b.global_position.distance_to(p)
		if d < r and d > 0.01: allumer(b, 0.1 + d * 0.03)
		elif d < r * 1.7: b.apply_central_impulse((b.global_position - p).normalized() * 6.0)
	var dj := joueur.global_position.distance_to(p)
	if q > 0.0 and dj < r * 0.75: joueur.blesser(18.0 * (1.0 - dj / r), p, 9.0)

func allumer(b: RigidBody3D, delai: float) -> void:
	if b.has_meta("feu"): return
	b.set_meta("feu", true); effets.jouer("feu", b.global_position + Vector3.UP * 0.6)
	get_tree().create_timer(delai, false).timeout.connect(func() -> void:
		if is_instance_valid(b) and b in barils: barils.erase(b); var p := b.global_position + Vector3.UP * 0.3; b.queue_free(); debris.planches(p); explosion(p, 5.2 * (0.8 + 0.2 * stats.poudre), 95.0 * stats.poudre))

func touche(tete: bool, _p: Vector3, _q: float) -> void: hud.marque(tete); son.jouer("touche", null, 1.35 if tete else 1.0, -6.0)

func tue(e: Horde.Ennemi, source: String) -> void:
	tues += 1; combo += 1; t_combo = 3.5; score += int(e.pvmax * 0.5) + mini(combo, 20) * 2; _semer_eclats(e.pos + Vector3.UP, e.d.gain)
	if e.type == "capitaine": _ralenti = 1.2; hud.exploit("Le Capitaine est vaincu !")
	elif e.type == "colosse": _ralenti = 0.7; hud.exploit("Colosse en miettes !"); braise.dire("Il n'en reste que des cailloux !")
	elif source == "faisceau" and t_proj > 0.0: score += 5

func frappe_phare(q: float, p: Vector3) -> void:
	if etat != NUIT: return
	flamme -= q; hud.alerte(p); son.jouer("pierre", p); effets.jouer("impact", p.lerp(Vector3(0, p.y, 0), 0.25) + Vector3.UP * 1.3, 1.6)
	if flamme <= 0.0: flamme = 0.0; _fin(false)

func frappe_fanal(f: Dictionary, q: float) -> void:
	f.pv -= q; son.jouer("tinte", f.pos); f.sec = 1.0
	if f.pv <= 0.0 and f in fanaux: fanaux.erase(f); nav.oter(f.id); f.noeud.queue_free(); debris.planches(f.pos, 8); effets.jouer("impact", f.pos + Vector3.UP, 5.0); son.jouer("casse", f.pos); hud.info("Un fanal est détruit !")

func gardien_tombe() -> void: hud.info("Tu es tombé… la mer te rejette au pied du phare."); flamme = maxf(1.0, flamme - 12.0)

# ------------------------------------------------------------------ constructions
func cout(nom: String) -> int: return PRIX[nom] + (8 * fanaux.size() if nom == "fanal" else 0)

func poser(nom: String) -> void:
	if (etat != JOUR and etat != NUIT) or not joueur.vivant: return
	var prix := cout(nom)
	if lumiere < prix: hud.info("Il te faut %d de lumière." % prix); son.jouer("non", null); return
	var f := joueur.avant(); var plat := Vector3(f.x, 0, f.z).normalized(); var ok := true
	if nom == "dynamite":
		var c := _corps(Vector3(0.16, 0.42, 0.16), 1.0); add_child(c); c.global_position = joueur.tete() + f * 0.7 + Vector3.UP * 0.1; c.linear_velocity = f * 15.0 + Vector3.UP * 3.5 + joueur.velocity * 0.4; c.angular_velocity = Vector3(6, 3, 8); c.set_meta("t", 1.7); dynamites.append(c); son.jouer("meche", c.global_position); foule.jouer_haut(joueur.ligne, "throw", false, 1.8); joueur.t_combat = 0.6
	else:
		var r := monde.rayon(joueur.cam.global_position + f * joueur.dist, joueur.cam.global_position + f * (joueur.dist + 8.0)); var p: Vector3 = r.position if r else joueur.global_position + plat * 3.6
		if Vector2(p.x - joueur.global_position.x, p.z - joueur.global_position.z).length() < 1.7: p = joueur.global_position + plat * 2.2
		p.y = monde.sol(p + Vector3.UP * 2.5, 0.0, 9.0)
		if p.y < 0.2: ok = false
		elif nom == "baril": _poser_baril(p)
		elif nom == "fanal": ok = _poser_fanal(p)
		else:
			ok = Vector2(p.x, p.z).length() > 10.0
			if ok:
				var c := plat.cross(Vector3.UP)
				for k in 3: var q := p + c * (k - 1) * 2.1 + plat * 0.6; q.y = monde.sol(q + Vector3.UP * 3.0, 0.0, 9.0) + 0.9; ok = monde.remblayer(q, 1.75) and ok
				debris.gravats(p, 2.0); son.jouer("rempart", p)
	if not ok: hud.info("Impossible de poser ça ici."); son.jouer("non", null); return
	lumiere -= prix; hud.vibrer(20)

func _corps(t: Vector3, masse: float) -> RigidBody3D:
	var c := RigidBody3D.new(); c.mass = masse; c.collision_layer = 8; c.collision_mask = 1 | 2 | 8; var s := CollisionShape3D.new(); var cy := CylinderShape3D.new(); cy.radius = t.x * 0.5; cy.height = t.y; s.shape = cy; c.add_child(s)
	var m := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = t.x * 0.4; cm.bottom_radius = t.x * 0.4; cm.height = t.y; m.mesh = cm; var mt := StandardMaterial3D.new(); mt.albedo_color = Color(0.75, 0.12, 0.08); m.material_override = mt; c.add_child(m); return c

func _poser_baril(p: Vector3) -> void:
	var c := RigidBody3D.new(); c.mass = 2.0; c.collision_layer = 8; c.collision_mask = 1 | 2 | 8; c.angular_damp = 2.0; c.linear_damp = 0.4; c.set_meta("baril", true); var n: Node3D = (load("res://modeles/tonneau.glb") as PackedScene).instantiate(); c.add_child(n); n.position.y = -0.55
	for m: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false): m.material_override = _mat_donjon()
	var s := CollisionShape3D.new(); var cy := CylinderShape3D.new(); cy.radius = 0.45; cy.height = 1.1; s.shape = cy; c.add_child(s); add_child(c); c.global_position = p + Vector3.UP * 0.62; barils.append(c); effets.jouer("pose", p); son.jouer("bois", p)

var _md: StandardMaterial3D
func _mat_donjon() -> StandardMaterial3D:
	if _md == null: _md = StandardMaterial3D.new(); _md.albedo_texture = load("res://textures/donjon.png"); _md.roughness = 0.8; _md.albedo_color = Color(1.0, 0.72, 0.6)
	return _md

func _poser_fanal(p: Vector3) -> bool:
	if Vector2(p.x, p.z).length() < 7.5 or fanaux.any(func(f: Dictionary) -> bool: return f.pos.distance_to(p) < 2.5): return false
	var n := StaticBody3D.new(); n.collision_layer = 1; add_child(n); n.global_position = p - Vector3.UP * 0.05; var a: Node3D = (load("res://modeles/fanal_pied.glb") as PackedScene).instantiate(); n.add_child(a); monde._matieres(a); var t: Node3D = (load("res://modeles/fanal_tete.glb") as PackedScene).instantiate(); n.add_child(t); monde._matieres(t); t.position.y = 1.45
	var s := CollisionShape3D.new(); var cy := CylinderShape3D.new(); cy.radius = 0.4; cy.height = 1.9; s.shape = cy; s.position.y = 0.95; n.add_child(s); var o := OmniLight3D.new(); o.distance_fade_enabled = true; o.distance_fade_begin = 38.0; o.distance_fade_length = 10.0; o.light_color = Color(1.0, 0.7, 0.35); o.omni_range = 7.0; o.light_energy = 1.2; o.position.y = 2.3; n.add_child(o)
	var id := n.get_instance_id(); fanaux.append({"noeud": n, "tete": t, "pos": p, "pv": 70.0, "t": 0.0, "id": id, "sec": 0.0, "cap": 0.0}); nav.obstacle(id, p, 0.7, 2.5); effets.jouer("pose", p, 1.4); son.jouer("bois", p); return true

func _fanaux(dt: float) -> void:
	for f: Dictionary in fanaux:
		f.t -= dt; f.sec = maxf(0.0, f.sec - dt * 5.0); var o: Vector3 = f.pos + Vector3.UP * 1.75; var m: Horde.Ennemi = null; var dm := 19.0
		for e in horde.liste:
			if e.etat == Horde.SORT: continue
			var d := e.pos.distance_to(f.pos)
			if d < dm: dm = d; m = e
		if m:
			var c := m.pos + Vector3.UP * m.h * 0.6; f.cap = lerp_angle(f.cap, atan2(-(c.x - o.x), -(c.z - o.z)), 1.0 - exp(-9.0 * dt))
			if f.t <= 0.0:
				f.t = stats.fanaux
				if monde.rayon(o + (c - o).normalized() * 0.7, c): f.t = 0.3
				else: effets.tirer(o + (c - o).normalized() * 0.8, c, 9.0, "fanal"); effets.eclair(o, Color(1.0, 0.7, 0.35), 1.6, 0.08, 6.0); son.jouer("fanal", o, randf_range(0.95, 1.05), -5.0)
		else: f.cap += dt * 0.4
		f.tete.rotation.y = f.cap; f.noeud.rotation.z = sin(_t * 60.0) * 0.05 * f.sec

# ------------------------------------------------------------------ phare
func projecteur() -> void:
	if etat != NUIT or c_proj > 0.0 or not joueur.vivant: return
	t_proj = stats.duree_proj; c_proj = stats.recharge + stats.duree_proj; son.jouer("projecteur", null, 1.0, 2.0); hud.exploit("PROJECTEUR !")

func _phare(dt: float) -> void:
	c_proj = maxf(0.0, c_proj - dt); var fort := t_proj > 0.0
	if fort:
		t_proj -= dt; cible_phare = cible_phare.lerp(joueur.cible_visee, 1.0 - exp(-9.0 * dt))
		if fposmod(t_proj, 0.4) < dt: effets.jouer("sacre", cible_phare, 0.55)
	else:
		angle_phare += dt * 0.42; var r := 30.0 + 13.0 * sin(angle_phare * 0.37); var x := cos(angle_phare) * r; var z := sin(angle_phare) * r; cible_phare = cible_phare.lerp(Vector3(x, monde.h0(x, z), z), 1.0 - exp(-4.0 * dt))
	monde.viser_faisceau(cible_phare)
	var n := 1.0 - smoothstep(0.35, 0.7, monde.jour); monde.faisceau_mat.set_shader_parameter("force", (1.25 if fort else 0.42) * n); monde.spot.light_energy = (70.0 if fort else 26.0) * n; monde.spot.light_color = Color(1.0, 0.95, 0.82) if fort else Color(1.0, 0.86, 0.6)
	if n < 0.5: return
	var rr := 5.5 if fort else 4.8; var q: float = stats.faisceau * (8.5 if fort else 1.0) * dt
	for e: Horde.Ennemi in horde.liste.duplicate():
		if Vector2(e.pos.x - cible_phare.x, e.pos.z - cible_phare.z).length() < rr + e.d.ray and absf(e.pos.y - cible_phare.y) < 7.0: e.lent = 1.0; e.brule = 0.6; horde.blesser(e, q, Vector3.UP * 4.0, "faisceau")

# ------------------------------------------------------------------ boucle
func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventScreenTouch: tactile = true

func en_jeu() -> bool: return (etat == JOUR or etat == NUIT) and not get_tree().paused

func _physics_process(dt: float) -> void:
	if joueur and en_jeu(): joueur.physique(dt, hud.marche(), _saut or hud.prendre_saut()); _saut = false

func _process(dt: float) -> void:
	_t += dt
	if etat == CHARGE: return
	if not demo: _qualite(dt)
	if get_tree().paused: return
	if _ralenti > 0.0: _ralenti -= dt; Engine.time_scale = 0.35; dt = minf(dt, 0.05)
	else: Engine.time_scale = 1.0
	dt = minf(dt, 0.05)
	if etat == TITRE or etat == PERDU or etat == GAGNE:
		var a := _t * 0.045 + 2.2; var portrait := get_viewport().get_visible_rect().size.aspect() < 1.0; var r := 92.0 if not portrait else 105.0; cam_titre.look_at_from_position(Vector3(cos(a) * r, 11.0 + 3.0 * sin(_t * 0.1), sin(a) * r), Vector3(0, 25.0 if not portrait else (36.0 if etat != TITRE else 30.0), 0)); cam_titre.current = true
		if etat == TITRE: cible_jour = 0.53
		monde.regler_jour(move_toward(monde.jour, cible_jour, dt * 0.2))
	elif etat == CHOIX: _veillee(dt)
	else: _jouer(dt)
	nav.pas(); _phare(dt) if etat != CHOIX else null
	foule.debut()
	if etat != CHOIX:
		horde.avancer(dt) if etat != TITRE else null
	horde.dessiner(get_viewport().get_camera_3d().global_position); foule.fin(); foule.ozz.avancer(dt); effets.avancer(dt); debris.avancer(dt); _eclats(dt); camp.avancer(dt); tours.avancer(dt)
	if etat == JOUR or etat == NUIT: braise.avancer(dt); grotte.avancer(); _conseils()
	elif etat != CHOIX: braise.visible = false

func _jouer(dt: float) -> void:
	var r := hud.regard(); joueur.lacet = wrapf(joueur.lacet - r.x, -PI, PI); joueur.tangage = clampf(joueur.tangage - r.y, -1.3, 1.2)
	joueur.agir(dt, hud.feu(), hud.creuse(), tactile); joueur.animer(dt, hud.marche(), tactile); joueur.cam.current = true
	if not joueur.vivant:
		joueur.t_mort -= dt
		if joueur.t_mort <= 0.0: joueur.vivant = true; joueur.pv = stats.pvmax; joueur.invincible = 3.0; joueur.placer(Vector3(4, SOMMET + 0.3, 9), PI); effets.jouer("sacre", joueur.global_position)
	t_combo -= dt
	if t_combo <= 0.0: combo = 0
	_fanaux(dt)
	for k in range(dynamites.size() - 1, -1, -1):
		var d := dynamites[k]; var t: float = d.get_meta("t") - dt; d.set_meta("t", t)
		if t < 1.4 and horde.liste.any(func(e: Horde.Ennemi) -> bool: return e.pos.distance_to(d.global_position) < 1.3 + e.d.ray): t = 0.0
		if t <= 0.0: dynamites.remove_at(k); var p := d.global_position; d.queue_free(); explosion(p, 5.6 * (0.8 + 0.2 * stats.poudre), 80.0 * stats.poudre)
	for k in range(barils.size() - 1, -1, -1):
		if barils[k].global_position.y < -3.0: barils[k].queue_free(); barils.remove_at(k)
	if etat == JOUR:
		t_phase -= dt; cible_jour = lerpf(0.5, 1.0, smoothstep(0.0, 0.75, t_phase / DUREE_JOUR)); monde.regler_jour(move_toward(monde.jour, cible_jour, dt * 0.35))
		if t_phase <= 0.0: _tomber_nuit()
	else:
		t_phase += dt; monde.regler_jour(move_toward(monde.jour, 0.0, dt * 0.13))
		while vague and vague[0].t <= t_phase and horde.vivants() < 42: _sortir(vague.pop_front())
		if vague and horde.vivants() == 0 and vague[0].t > t_phase + 3.0: t_phase = vague[0].t - 2.0
		if stats.orage > 0:
			t_orage -= dt
			if t_orage <= 0.0 and horde.vivants(): t_orage = 5.0 / stats.orage; var e: Horde.Ennemi = horde.liste.pick_random(); effets.jouer("foudre", e.pos); effets.eclair(e.pos + Vector3.UP * 2.0, Color(0.75, 0.6, 1.0), 6.0, 0.3, 14.0); son.jouer("foudre", e.pos); horde.souffle(e.pos, 2.6, 60.0, "foudre")
		if vague.is_empty() and horde.vivants() == 0 and etat == NUIT: _aube()

func _sortir(v: Dictionary) -> void:
	var a := deg_to_rad(Monde.PLAGES[v.plage]) + randf_range(-0.13, 0.13); var r := randf_range(56.0, 61.0); var p := Vector3(cos(a) * r, 0, sin(a) * r)
	if v.type == "colosse": p = Vector3(cos(a) * 50.0, 0, sin(a) * 50.0); son.jouer("rugit", p, 0.6, 5.0); secousse(p, 0.8); hud.exploit("Un colosse de pierre !"); braise.dire("Les balles glissent sur lui. Il lui faut des explosions !", "colosse")
	if v.type == "capitaine": p = Vector3(cos(a) * 52.0, 0, sin(a) * 52.0); effets.jouer("tempete", p); son.jouer("rugit", p, 0.8, 6.0); joueur.secousse = 1.0
	var e := horde.creer(v.type, p)
	if v.type == "capitaine": horde.capitaine = e

func _eclats(dt: float) -> void:
	var but := joueur.global_position + Vector3.UP; var n := 0
	for k in range(gains.size() - 1, -1, -1):
		var g := gains[k]; g.t += dt
		if g.t > 0.55: g.v = g.v.lerp((but - g.p).normalized() * (9.0 + g.t * 14.0), 1.0 - exp(-7.0 * dt))
		else: g.v.y -= 11.0 * dt
		g.p += g.v * dt
		if g.t > 0.5 and g.p.distance_to(but) < 1.0 or g.t > 7.0: lumiere += g.n; lumieres_gagnees += g.n; gains.remove_at(k); son.jouer("piece", null, 1.0 + minf(hud.gain_t, 1.0) * 0.25, -8.0); hud.gain()
	for g in gains:
		if n < 60: mm_eclats.set_instance_transform(n, Transform3D(Basis(Vector3(0.3, 1, 0.2).normalized(), g.t * 7.0).scaled(Vector3.ONE * 0.42), g.p)); n += 1
	mm_eclats.visible_instance_count = n

func _conseils() -> void: # ce que Braise raconte, une seule fois chaque chose
	if etat == JOUR and t_phase < DUREE_JOUR - 5.0:
		if nuit == 1: braise.dire("Moi, c'est Braise. Suis-moi, je sens les cristaux !", "salut")
		elif nuit == 2: braise.dire("Il y a une grotte pleine de lumière, sous la colline du nord.", "grotte")
		elif nuit == 3: braise.dire("Ces vieilles tours ne tiennent à rien. Un baril au pied, et boum !", "tours")
	if etat == JOUR and t_phase < 12.0: braise.dire("La nuit tombe. Reste près du phare !", "soir%d" % mini(nuit, 2))
	if joueur.assis > 0.5: braise.dire("On est bien, au coin du feu.", "feu")
	if etat == NUIT and joueur.pv < 30.0 and joueur.vivant: braise.dire("Tu es blessé ! Le feu de camp te soignera.", "blesse%d" % nuit)

func _aube() -> void:
	score += 150 * nuit + int(flamme) * 2; _noter()
	if nuit == 5: _fin(true); return
	_offrir()

func _veillee(dt: float) -> void: # entre deux nuits : le gardien et Braise au coin du feu
	monde.regler_jour(move_toward(monde.jour, 0.42, dt * 0.25)); joueur.velocity = Vector3.ZERO; joueur.t_combat = 0.0; joueur.t_calme = 9.0; joueur.animer(dt, Vector2.ZERO, tactile); braise.avancer(dt)
	var c := camp.global_position; var a := _t * 0.05 + 0.55; var portrait := hud.portrait; var r := 6.4 if portrait else 7.2; var s := joueur.global_position.lerp(c, 0.45)
	cam_titre.look_at_from_position(c + Vector3(cos(a) * r, 1.9, sin(a) * r), s + Vector3.UP * (2.7 if portrait else 3.3)); cam_titre.current = true

func _offrir() -> void:
	joueur.vivant = true; joueur.placer(camp.place_assise()); joueur.global_position.y = monde.sol(joueur.global_position + Vector3.UP * 2.0, 0.0); braise.placer(camp.global_position + Vector3.UP * 1.5)
	etat = CHOIX; son.musique("jour"); son.jouer("aube", null); choix = AMELIORATIONS.filter(func(a: Dictionary) -> bool: return niveaux.get(a.id, 0) < a.max); choix.shuffle(); choix = choix.slice(0, 3); hud.montrer_choix(); cible_jour = 1.0

func prendre(k: int) -> void:
	if etat != CHOIX or k >= choix.size(): return
	var a: String = choix[k].id; niveaux[a] = niveaux.get(a, 0) + 1; son.jouer("prend", null)
	match a:
		"degats": stats.degats *= 1.35
		"cadence": stats.cadence /= 1.25
		"canons": stats.canons += 1
		"perce": stats.perce += 1
		"pioche": stats.trou += 0.22; stats.pioche *= 0.82
		"cristaux": stats.cristaux *= 1.4
		"faisceau": stats.faisceau *= 2.0
		"projecteur": stats.duree_proj += 2.0; stats.recharge *= 0.75
		"fanaux": stats.fanaux /= 1.4
		"poudre": stats.poudre += 0.5
		"coeur": stats.pvmax += 30.0; stats.vitesse += 0.4
		"flamme": flamme_max += 30.0; flamme = flamme_max
		"orage": stats.orage += 1
		"braise": stats.braise *= 1.4
	nuit += 1; flamme = minf(flamme_max, flamme + 25.0); joueur.pv = stats.pvmax; joueur.vivant = true; monde.regler_jour(0.62); hud.masquer(); _jour()

func continuer() -> void: # mode sans fin après la victoire
	joueur.cam.current = true; _offrir()

func _noter() -> void:
	record = maxi(record, score); record_nuit = maxi(record_nuit, nuit); var f := ConfigFile.new(); f.set_value("r", "score", record); f.set_value("r", "nuit", record_nuit); f.save("user://phare.cfg")

func _fin(gagne: bool) -> void:
	etat = GAGNE if gagne else PERDU; _noter(); cible_jour = 0.6 if gagne else 0.0; son.musique("victoire" if gagne else "titre"); son.jouer("aube" if gagne else "eteint", null, 1.0, 3.0)
	if not gagne: monde.lampe.light_energy = 0.0; monde.mat_lueur.emission_energy_multiplier = 0.0; monde.faisceau.visible = false
	else: horde.vider()
	hud.montrer_fin(gagne)

func _qualite(dt: float) -> void:
	# On part prudemment sur téléphone, on ne monte qu'une fois si tout est fluide, et on ne remonte jamais après une baisse :
	# changer sans arrêt de netteté coûtait plus cher que cela ne rapportait.
	if _q_niv < 0: regler_qualite(2 if tactile else 0); return
	if get_tree().paused or etat == CHOIX: _q_t = 0.0; _q_n = 0; return
	_q_t += dt / maxf(Engine.time_scale, 0.1); _q_n += 1
	if _q_t < 2.0: return
	var ips := _q_n / _q_t; _q_t = 0.0; _q_n = 0
	if ips < 50.0 and not (ips > 28.5 and ips < 31.5 and _q_niv >= 3): # 30 pile : l'iPhone en économie d'énergie
		_q_bas += 1; _q_haut = 0
		if _q_bas >= 2 and _q_niv < QUALITE.size() - 1: _q_bas = 0; _q_fige = true; regler_qualite(_q_niv + 1)
	else:
		_q_bas = 0; _q_haut = _q_haut + 1 if ips > 58.0 else 0
		if _q_haut >= 6 and not _q_fige and _q_niv > (1 if tactile else 0): _q_haut = 0; regler_qualite(_q_niv - 1)

# pixels en 3D, plafond d'échelle, lissage des bords, portée des ombres, deux plans d'ombre, halo
const QUALITE := [[1700000.0, 1.0, true, 110.0, true, true], [1000000.0, 0.9, true, 80.0, true, true], [800000.0, 0.8, false, 55.0, false, true], [560000.0, 0.7, false, 45.0, false, true], [380000.0, 0.6, false, 36.0, false, false], [250000.0, 0.5, false, 28.0, false, false]]
var _q_niv := -1
var _q_n := 0
var _q_bas := 0
var _q_haut := 0
var _q_fige := false
func regler_qualite(n: int) -> void:
	_q_niv = n; var q: Array = QUALITE[n]; var v := get_viewport(); var t := DisplayServer.window_get_size(); var s := monde.soleil
	v.scaling_3d_scale = clampf(snappedf(sqrt(q[0] / maxf(1.0, t.x * t.y)), 0.01), 0.3, q[1]); v.msaa_3d = Viewport.MSAA_2X if q[2] else Viewport.MSAA_DISABLED
	s.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if q[4] else DirectionalLight3D.SHADOW_ORTHOGONAL; s.directional_shadow_max_distance = q[3]
	RenderingServer.directional_shadow_atlas_set_size(2048 if n < 3 else 1024, false); monde.env.glow_enabled = q[5]; print("QUALITE %d échelle %.2f" % [n, v.scaling_3d_scale])
