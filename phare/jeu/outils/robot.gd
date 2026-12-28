extends Node
# Joue une partie entière en accéléré : ... --headless --fixed-fps 20 res://outils/robot.tscn -- adresse(0..1) graine
var j: Jeu
var adresse := 0.6
var t := 0.0
var t_etat := 0.0
var dernier := -1
var file: Array = []
var visee := 0.0
var bloques := {}
var pire := 0.0
var rejoue := false
var degats := {}
var fl := 100.0
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS; var a := OS.get_cmdline_user_args(); adresse = float(a[0]); j = (load("res://principal.tscn") as PackedScene).instantiate(); j.demo = true; get_tree().root.add_child.call_deferred(j); await get_tree().process_frame; await get_tree().process_frame
	while j.etat == Jeu.CHARGE: await get_tree().process_frame
	seed(int(a[1])); j.commencer()
func _process(dt: float) -> void:
	if j == null or j.etat == Jeu.CHARGE or j.etat == Jeu.TITRE: return
	t += dt; t_etat += dt; pire = maxf(pire, Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0)
	if j.etat != dernier:
		print("%5.0f s  %s nuit %d  flamme %d/%d  vie %d  lumière %d  tués %d  fanaux %d  score %d  pire ms %.1f" % [t, ["", "", "JOUR", "NUIT", "CHOIX", "PERDU", "GAGNE"][j.etat], j.nuit, j.flamme, j.flamme_max, j.joueur.pv, j.lumiere, j.tues, j.fanaux.size(), j.score, pire]); print("        dégâts par ", degats); degats = {}; dernier = j.etat; t_etat = 0.0; pire = 0.0; file = []
	if j.flamme < fl:
		for e in j.horde.liste:
			if e.etat == Horde.FRAPPE and e.cible == null: degats[e.type] = degats.get(e.type, 0.0) + (fl - j.flamme); break
	fl = j.flamme
	match j.etat:
		Jeu.JOUR: _jour(dt)
		Jeu.NUIT: _nuit(dt)
		Jeu.CHOIX: if t_etat > 1.0: print("        prend ", j.choix[0].nom); j.prendre(0)
		Jeu.PERDU, Jeu.GAGNE:
			print("FIN ", "GAGNE" if j.etat == Jeu.GAGNE else "PERDU"); var suite := OS.get_cmdline_user_args().size() > 2
			if suite and j.etat == Jeu.GAGNE: j.continuer(); dernier = -1; return
			if suite and not rejoue: rejoue = true; _relancer(); return
			_compte(); get_tree().quit(); set_process(false)
func _relancer() -> void:
	set_process(false); print("RELANCE objets ", Performance.get_monitor(Performance.OBJECT_COUNT), " noeuds ", Performance.get_monitor(Performance.OBJECT_NODE_COUNT)); var avant := j
	get_tree().current_scene = j; j.commencer(); j = null
	while get_tree().current_scene == null or get_tree().current_scene == avant: await get_tree().process_frame
	j = get_tree().current_scene; j.demo = true
	while j.etat == Jeu.CHARGE: await get_tree().process_frame
	print("RELANCÉ etat ", j.etat, " flamme ", j.flamme, " lumière ", j.lumiere, " objets ", Performance.get_monitor(Performance.OBJECT_COUNT), " noeuds ", Performance.get_monitor(Performance.OBJECT_NODE_COUNT)); dernier = -1; bloques = {}; set_process(true)

func _jour(dt: float) -> void:
	visee -= dt; j.hud.set_meta("feu", false)
	if visee > 0.0: return
	if j.filons and j.t_phase > 14.0:
		var f: Dictionary = j.filons[0]; for g: Dictionary in j.filons: if g.sol.distance_to(j.joueur.global_position) < f.sol.distance_to(j.joueur.global_position): f = g
		visee = f.sol.distance_to(j.joueur.global_position) / 5.0 + 2.0 + (1.0 - adresse) * 4.0; j.joueur.placer(f.sol + Vector3.UP); j.creuser(f.sol - Vector3.UP * 0.6, 1.3); j.creuser(f.p + Vector3.UP * 0.4, 1.3); return
	var q: float = Monde.PLAGES[j.plages[randi() % j.plages.size()]]; var d := Vector2.from_angle(deg_to_rad(q)); var r := randf_range(18, 26); var p := Vector3(d.x * r, 0, d.y * r); p.y = j.monde.sol(p + Vector3.UP * 30.0)
	j.joueur.placer(p, atan2(-d.x, -d.y)); j.joueur.tangage = -0.4; visee = 1.0
	if j.lumiere >= j.cout("fanal") and j.fanaux.size() < 7: j.poser("fanal")
	elif j.lumiere >= 10 and j.barils.size() < 6: j.poser("baril")
	elif j.t_phase > 4.0: j._tomber_nuit()
func _nuit(dt: float) -> void:
	var o := j.joueur.global_position; var m: Horde.Ennemi = null; var dm := 999.0
	for e in j.horde.liste:
		var d := e.pos.distance_to(o); if e.pos.length() < 32.0: d -= 14.0
		if d < dm and e.etat != Horde.SORT: dm = d; m = e
		if e.etat == Horde.MARCHE:
			var b: Dictionary = bloques.get_or_add(e, {"p": e.pos, "t": 0.0}); b.t += dt
			if e.pos.distance_to(b.p) > 1.5: b.p = e.pos; b.t = 0.0
			if b.t > 7.0: print("        COINCÉ ", e.type, " ", e.pos, " but ", j.horde._but(e), " atteint ", e.atteint, " chemin ", e.chemin.size()); b.t = -20.0
	if t_etat > 240.0 and int(t_etat) % 30 == 0 and int((t_etat - dt)) % 30 != 0: print("        longue nuit, restent ", j.horde.liste.map(func(e: Horde.Ennemi) -> String: return e.type + str(e.pos.round())), " vague ", j.vague.size())
	if m and j.flamme < 60.0 and Engine.get_process_frames() % 60 == 0: print("        siège : ", m.type, " ", m.pos.snappedf(0.1), " pv ", int(m.pv), " etat ", m.etat, " moi ", o.snappedf(0.1), " d ", snappedf(m.pos.distance_to(o), 0.1), " cache ", j.monde.rayon(j.joueur.tete(), m.pos + Vector3.UP * m.h * 0.7).get("collider"), " tirs ", j.effets.tirs.size(), " vise ", j.joueur.cible_visee.snappedf(0.1), " reste ", j.horde.vivants())
	if m == null: j.hud.set_meta("feu", false); j.hud.set_meta("marche", Vector2.ZERO); return
	var v := m.pos + Vector3.UP * m.h * 0.55 - j.joueur.cam.global_position; var k := 1.0 - exp(-dt * (2.0 + adresse * 9.0)); j.joueur.lacet = lerp_angle(j.joueur.lacet, atan2(-v.x, -v.z) + randf_range(-1, 1) * 0.10 * (1.0 - adresse), k); j.joueur.tangage = lerpf(j.joueur.tangage, atan2(v.y, Vector2(v.x, v.z).length()) + randf_range(-1, 1) * 0.06 * (1.0 - adresse), k)
	var cache := not j.monde.rayon(j.joueur.tete(), m.pos + Vector3.UP * m.h * 0.7).is_empty()
	visee = visee + dt if cache else 0.0
	if visee > 3.5: visee = 0.0; var c := m.pos + Vector3(randf_range(-9, 9), 0, randf_range(-9, 9)); c.y = j.monde.sol(c + Vector3.UP * 12.0); if c.y > 1.0: j.joueur.placer(c + Vector3.UP * 0.2, j.joueur.lacet)
	j.hud.set_meta("feu", not cache and dm < 34.0 and sin(t * 1.7) < 0.2 + adresse); var l := m.pos.distance_to(o); j.hud.set_meta("marche", Vector2(sin(t * 0.9), -1.0 if cache or l > 24.0 else (1.0 if l < 7.0 else 0.0)))
	if j.c_proj <= 0.0 and j.horde.vivants() > 5: j.projecteur()
	if j.lumiere > 60 and l < 13.0 and l > 6.0 and j.horde.vivants() > 6 and randf() < dt * 0.4 * adresse: j.poser("dynamite")

func _compte() -> void:
	var c := {}; for n: Node in j.find_children("*", "", true, false): var k := n.get_class() + " < " + n.get_parent().get_class() + " " + str(n.get_parent().name).left(14); c[k] = c.get(k, 0) + 1
	var l := c.keys(); l.sort_custom(func(a: String, b: String) -> bool: return c[a] > c[b]); for k: String in l.slice(0, 8): print("   ", c[k], " ", k)
