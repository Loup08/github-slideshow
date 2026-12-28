class_name Hud extends Control
# Tout ce qui s'affiche par-dessus le monde, et toutes les commandes : doigts, souris, clavier, manette.

const OR := Color(1.0, 0.80, 0.42)
const CLAIR := Color(0.95, 0.97, 0.96)
const NUITE := Color(0.03, 0.07, 0.10)
const BLEU := Color(0.45, 0.88, 1.0)
const ROUGE := Color(1.0, 0.35, 0.26)
var jeu: Jeu
var ft: Font = load("res://polices/titre.woff2")
var fx: Font = load("res://polices/texte.woff2")
var ic := {}
var ecran := "charge" # charge, titre, jeu, choix, fin, pause, aide
var avance := 0.0
var texte_charge := ""
var gagne := false
var zones: Array = [] # [Rect2, fonction]
var doigts := {} # index -> {role, o, p}
var baton := Vector2.ZERO
var _regard := Vector2.ZERO
var _saut := false
var _feu := false
var _creuse := false
var t_annonce := 0.0
var annonce1 := ""
var annonce2 := ""
var t_info := 0.0
var texte_info := ""
var t_exploit := 0.0
var texte_exploit := ""
var t_marque := 0.0
var marque_tete := false
var alertes: Array[Dictionary] = []
var gain_t := 0.0
var t_ecran := 0.0
var voile := 1.0
var survol := Vector2(-999, -999)
var _t := 0.0
var _affiche := 0.0
var conseil := 0
var sens := 1.0
var W := 1280.0
var H := 720.0
var portrait := false

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	set_anchors_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; texture_filter = TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	for f: String in ["baril", "fanal", "rempart", "dynamite", "tir", "pioche", "saut", "projecteur", "pause", "flamme", "eclat", "crane", "coeur", "degats", "cadence", "canons", "perce", "fanaux", "orage", "braise"]: ic[f] = load("res://icones/%s.svg" % f)
	ic["cristaux"] = ic["eclat"]; ic["faisceau"] = ic["projecteur"]; ic["poudre"] = ic["baril"]
	get_window().size_changed.connect(_taille); _taille()

func _taille() -> void:
	var s := Vector2(get_window().size); portrait = s.x < s.y; get_window().content_scale_size = Vector2i(720, 1280) if portrait else Vector2i(1280, 720)

# ------------------------------------------------------------------ interface pour le jeu
func charge(v: float, t: String) -> void: avance = v; texte_charge = t; ecran = "charge"
func montrer_titre() -> void: ecran = "titre"; t_ecran = 0.0; _souris(false); if Jeu.relancer: Jeu.relancer = false; jeu.commencer()
func montrer_choix() -> void: ecran = "choix"; t_ecran = 0.0; _souris(false); doigts.clear(); baton = Vector2.ZERO
func montrer_fin(g: bool) -> void: ecran = "fin"; gagne = g; t_ecran = 0.0; _souris(false); doigts.clear(); baton = Vector2.ZERO
func masquer() -> void: ecran = "jeu"; t_ecran = 0.0; _souris(true)
func annonce(a: String, b: String) -> void: annonce1 = a; annonce2 = b; t_annonce = 4.2
func info(t: String) -> void: texte_info = t; t_info = 2.4
func exploit(t: String) -> void: texte_exploit = t; t_exploit = 1.8
func marque(tete: bool) -> void: t_marque = 0.18; marque_tete = tete or (marque_tete and t_marque > 0.1)
func gain() -> void: gain_t = minf(gain_t + 0.35, 2.0)
func vibrer(ms: int) -> void: if jeu.tactile: Input.vibrate_handheld(ms)
func alerte(p: Vector3) -> void:
	for a in alertes:
		if a.p.distance_to(p) < 6.0: a.t = 1.6; return
	alertes.append({"p": p, "t": 1.6})
	if t_info <= 0.0: info("Le phare est attaqué !")
func _souris(prise: bool) -> void:
	if not jeu.tactile: Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if prise and not jeu.demo else Input.MOUSE_MODE_VISIBLE

func marche() -> Vector2:
	if jeu.demo: return get_meta("marche", Vector2.ZERO)
	var v := baton
	if not get_tree().paused:
		v += Vector2(float(Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT)) - float(Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT)), float(Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN)) - float(Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP)))
		var m := Vector2(Input.get_joy_axis(0, JOY_AXIS_LEFT_X), Input.get_joy_axis(0, JOY_AXIS_LEFT_Y)); if m.length() > 0.2: v += m
	return v.limit_length(1.0)
func regard() -> Vector2:
	var r := _regard; _regard = Vector2.ZERO; var m := Vector2(Input.get_joy_axis(0, JOY_AXIS_RIGHT_X), Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y)); if m.length() > 0.15: r += m * 0.045
	return r
func feu() -> bool:
	if jeu.demo: return get_meta("feu", false)
	return _feu or (Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and not jeu.tactile and t_ecran > 0.25) or Input.get_joy_axis(0, JOY_AXIS_TRIGGER_RIGHT) > 0.4
func creuse() -> bool:
	if jeu.demo: return get_meta("creuse", false)
	return _creuse or (Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) and not jeu.tactile) or Input.is_physical_key_pressed(KEY_E) or Input.get_joy_axis(0, JOY_AXIS_TRIGGER_LEFT) > 0.4
func prendre_saut() -> bool:
	var s := _saut; _saut = false; return s

# ------------------------------------------------------------------ commandes
func _boutons() -> Dictionary: # centre et rayon
	if portrait: return {"feu": [Vector2(W - 118, H - 190), 66.0], "creuse": [Vector2(W - 262, H - 138), 52.0], "saut": [Vector2(W - 82, H - 334), 44.0], "proj": [Vector2(W - 226, H - 278), 48.0]}
	return {"feu": [Vector2(W - 138, H - 138), 62.0], "creuse": [Vector2(W - 280, H - 92), 48.0], "saut": [Vector2(W - 82, H - 276), 42.0], "proj": [Vector2(W - 236, H - 218), 46.0]}
func _cases() -> Array:
	var r := []; var l := 78.0; var g := 10.0; var tot := l * 4 + g * 3
	var o := Vector2(W * 0.5 - tot * 0.5, H - l - 22) if not (portrait and jeu.tactile) else Vector2(26, H - 470)
	if not portrait and jeu.tactile: o.x = W * 0.5 - tot * 0.5 - 20
	for k in 4: r.append(Rect2(o + (Vector2(k * (l + g), 0) if not (portrait and jeu.tactile) else Vector2(k * (l + g), 0)), Vector2(l, l)))
	return r

func _input(ev: InputEvent) -> void:
	if ev is InputEventMouseMotion:
		survol = ev.position
		if ecran == "jeu" and not jeu.tactile: _regard += ev.relative * 0.0026 * sens * (0.8 if feu() else 1.0)
	elif ev is InputEventMouseButton and ev.pressed and not jeu.tactile:
		if ecran == "jeu":
			if Input.mouse_mode != Input.MOUSE_MODE_CAPTURED and ev.button_index == MOUSE_BUTTON_LEFT: _souris(true); if _cliquer(ev.position): return
			if ev.button_index == MOUSE_BUTTON_MIDDLE: jeu.projecteur()
		elif ev.button_index == MOUSE_BUTTON_LEFT: _cliquer(ev.position)
	elif ev is InputEventScreenTouch: _touche(ev)
	elif ev is InputEventScreenDrag and doigts.has(ev.index):
		var d: Dictionary = doigts[ev.index]
		if d.role == "baton":
			var v: Vector2 = ev.position - d.o; var r := 74.0
			if v.length() > r * 1.35: d.o = ev.position - v.normalized() * r * 1.35
			baton = (v / r).limit_length(1.0)
			if baton.length() < 0.12: baton = Vector2.ZERO
		elif d.role != "rien":
			# On mesure le glissé doigt par doigt : sur le web, « relative » mélange les doigts dès qu'il y en a deux.
			var glisse: Vector2 = (ev.position - (d.p as Vector2)).limit_length(180.0); var k := 0.0052 if portrait else 0.0047; var acc := 1.0 + minf(glisse.length() / 28.0, 0.9); _regard += glisse * k * acc * sens * (0.72 if d.role == "feu" else 1.0)
		d.p = ev.position
	elif ev is InputEventKey and ev.pressed and not ev.echo:
		var k: Key = ev.physical_keycode
		if k == KEY_ESCAPE or k == KEY_P: basculer_pause()
		elif ecran == "jeu":
			if k == KEY_SPACE: _saut = true
			elif k >= KEY_1 and k <= KEY_4: jeu.poser(Jeu.OBJETS[k - KEY_1])
			elif k == KEY_F or k == KEY_Q: jeu.projecteur()
			elif k == KEY_N: jeu._tomber_nuit()
		elif ecran == "choix" and k >= KEY_1 and k <= KEY_3: jeu.prendre(k - KEY_1)
		elif ecran == "titre" and (k == KEY_ENTER or k == KEY_SPACE): jeu.commencer()
	elif ev is InputEventJoypadButton and ev.pressed:
		if ecran == "titre" or ecran == "fin": jeu.commencer()
		elif ecran == "choix" and ev.button_index <= 2: jeu.prendre(ev.button_index)
		elif ecran == "jeu":
			match ev.button_index:
				JOY_BUTTON_A: _saut = true
				JOY_BUTTON_Y: jeu.projecteur()
				JOY_BUTTON_START: basculer_pause()
				JOY_BUTTON_DPAD_UP: jeu.poser("baril")
				JOY_BUTTON_DPAD_RIGHT: jeu.poser("fanal")
				JOY_BUTTON_DPAD_DOWN: jeu.poser("rempart")
				JOY_BUTTON_DPAD_LEFT: jeu.poser("dynamite")

func _touche(ev: InputEventScreenTouch) -> void:
	jeu.tactile = true
	if not ev.pressed:
		if doigts.has(ev.index):
			var role: String = doigts[ev.index].role; doigts.erase(ev.index)
			if role == "baton": baton = Vector2.ZERO
			elif role == "feu": _feu = false
			elif role == "creuse": _creuse = false
		return
	if ecran != "jeu": _cliquer(ev.position); return
	if _cliquer(ev.position): doigts[ev.index] = {"role": "rien", "o": ev.position, "p": ev.position}; return
	var role := ""; var b := _boutons()
	for k: String in b:
		if ev.position.distance_to(b[k][0]) < b[k][1] * 1.18: role = k
	match role:
		"feu": _feu = true
		"creuse": _creuse = true
		"saut": _saut = true; role = "vue"
		"proj": jeu.projecteur(); role = "vue"
		_: role = "baton" if ev.position.x < W * 0.44 and not doigts.values().any(func(d: Dictionary) -> bool: return d.role == "baton") else "vue"
	doigts[ev.index] = {"role": role, "o": ev.position, "p": ev.position}

func _cliquer(p: Vector2) -> bool:
	for z: Array in zones.duplicate():
		if (z[0] as Rect2).has_point(p): (z[1] as Callable).call(); return true
	return false

func basculer_pause() -> void:
	if ecran == "jeu" and jeu.en_jeu(): get_tree().paused = true; ecran = "pause"; t_ecran = 0.0; _souris(false); doigts.clear(); baton = Vector2.ZERO; _feu = false; _creuse = false
	elif ecran == "pause": get_tree().paused = false; ecran = "jeu"; t_ecran = 0.0; _souris(true)

func _notification(n: int) -> void:
	if n == NOTIFICATION_APPLICATION_FOCUS_OUT and jeu and not jeu.demo and ecran == "jeu": basculer_pause()

func _process(dt: float) -> void:
	_t += dt; t_ecran += dt; var s := get_viewport_rect().size; W = s.x; H = s.y
	t_annonce -= dt; t_info -= dt; t_exploit -= dt; t_marque -= dt; gain_t = maxf(0.0, gain_t - dt * 1.5); _affiche = lerpf(_affiche, jeu.lumiere, 1.0 - exp(-12.0 * dt)); voile = move_toward(voile, 1.0 if ecran == "charge" else 0.0, dt * (9.0 if ecran == "charge" else 0.9))
	for k in range(alertes.size() - 1, -1, -1):
		alertes[k].t -= dt
		if alertes[k].t <= 0.0: alertes.remove_at(k)
	if ecran == "jeu" and not jeu.tactile and Input.mouse_mode != Input.MOUSE_MODE_CAPTURED and t_ecran > 1.2 and not jeu.demo and OS.has_feature("web") and has_meta("prise"): remove_meta("prise"); basculer_pause()
	if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED: set_meta("prise", true)
	queue_redraw()

# ------------------------------------------------------------------ dessin
func _txt(f: Font, p: Vector2, t: String, taille: int, c: Color, al := HORIZONTAL_ALIGNMENT_LEFT, larg := -1.0, ombre := true) -> void:
	if al == HORIZONTAL_ALIGNMENT_CENTER and larg < 0.0: larg = W; p.x -= W * 0.5
	elif al == HORIZONTAL_ALIGNMENT_RIGHT and larg < 0.0: larg = W; p.x -= W
	if ombre: draw_string_outline(f, p, t, al, larg, taille, maxi(4, taille / 6), Color(0.01, 0.03, 0.05, c.a * 0.55))
	draw_string(f, p, t, al, larg, taille, c)
func _icone(n: String, c: Vector2, t: float, coul: Color) -> void: draw_texture_rect(ic[n], Rect2(c - Vector2.ONE * t * 0.5, Vector2.ONE * t), false, coul)
func _plaque(r: Rect2, c: Color, bord := Color(0, 0, 0, 0), rayon := 10) -> void:
	var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(rayon); s.anti_aliasing = true
	if bord.a > 0.0: s.border_color = bord; s.set_border_width_all(2)
	draw_style_box(s, r)
func _jauge(r: Rect2, v: float, c: Color) -> void:
	_plaque(r.grow(3), Color(0.02, 0.05, 0.07, 0.72), Color(0, 0, 0, 0), int(r.size.y * 0.5) + 3)
	if v > 0.01: _plaque(Rect2(r.position, Vector2(maxf(r.size.y, r.size.x * clampf(v, 0, 1)), r.size.y)), c, Color(0, 0, 0, 0), int(r.size.y * 0.5))
func _bouton(r: Rect2, t: String, f: Callable, fort := true, taille := 34) -> void:
	var s := not jeu.tactile and r.has_point(survol); var c := OR if fort else Color(0.06, 0.12, 0.16, 0.78)
	_plaque(r.grow(2.0 if s else 0.0), c.lightened(0.18) if s else c, Color(0, 0, 0, 0) if fort else Color(1, 1, 1, 0.22), 14); _txt(ft if fort else fx, Vector2(r.position.x, r.get_center().y + taille * 0.35), t, taille, NUITE if fort else CLAIR, HORIZONTAL_ALIGNMENT_CENTER, r.size.x, false); zones.append([r, f])

func _draw() -> void:
	zones.clear()
	match ecran:
		"charge": pass
		"titre": _titre()
		"jeu", "pause": _partie()
		"choix": _choix()
		"fin": _ecran_fin()
	if ecran == "pause": _pause()
	if voile > 0.0: _chargement()

func _chargement() -> void:
	draw_rect(Rect2(0, 0, W, H), Color(0.02, 0.045, 0.07, voile)); if ecran != "charge": return
	var c := Vector2(W * 0.5, H * 0.44); var a := _t * 1.4
	draw_colored_polygon(PackedVector2Array([c, c + Vector2.from_angle(a - 0.16) * 900, c + Vector2.from_angle(a + 0.16) * 900]), Color(1, 0.85, 0.5, 0.07)); draw_circle(c, 9 + sin(_t * 5.0), OR); _txt(ft, Vector2(W * 0.5, H * 0.62), "LE DERNIER PHARE", 52, CLAIR, HORIZONTAL_ALIGNMENT_CENTER)
	_jauge(Rect2(W * 0.5 - 170, H * 0.68, 340, 8), avance, OR); _txt(fx, Vector2(W * 0.5, H * 0.68 + 44), texte_charge, 22, Color(0.7, 0.8, 0.85), HORIZONTAL_ALIGNMENT_CENTER)

func _degrade(haut: bool, h: float, a: float) -> void:
	var y0 := 0.0 if haut else H; var y1 := h if haut else H - h; var c0 := Color(0.01, 0.03, 0.05, a); var c1 := Color(0.01, 0.03, 0.05, 0)
	draw_polygon(PackedVector2Array([Vector2(0, y0), Vector2(W, y0), Vector2(W, y1), Vector2(0, y1)]), PackedColorArray([c0, c0, c1, c1]))

func _titre() -> void:
	_degrade(false, H * 0.55, 0.75); _degrade(true, H * 0.3, 0.4); var k := clampf(t_ecran * 1.2, 0, 1); var x := W * 0.5; var y := H * (0.20 if portrait else 0.24)
	if portrait: _txt(ft, Vector2(x, y), "LE DERNIER", 88, Color(CLAIR, k), HORIZONTAL_ALIGNMENT_CENTER); _txt(ft, Vector2(x, y + 104), "PHARE", 128, Color(OR, k), HORIZONTAL_ALIGNMENT_CENTER); y += 104
	else: _txt(ft, Vector2(x, y), "LE DERNIER PHARE", 104, Color(CLAIR, k), HORIZONTAL_ALIGNMENT_CENTER)
	_txt(fx, Vector2(x, y + 52), "Creuse le jour. Tiens la nuit.", 32, Color(OR if not portrait else CLAIR, k), HORIZONTAL_ALIGNMENT_CENTER)
	var by := H - (330 if portrait else 196); _bouton(Rect2(x - 150, by, 300, 78), "JOUER", jeu.commencer, true, 40)
	if jeu.record > 0: _txt(fx, Vector2(x, by - 26), "Record : %d points, nuit %d" % [jeu.record, jeu.record_nuit], 24, Color(0.85, 0.9, 0.92), HORIZONTAL_ALIGNMENT_CENTER)
	var t := ["Pouce gauche : marcher. Pouce droit : regarder.", "Maintiens la cible pour tirer, la pioche pour creuser."] if jeu.tactile else ["ZQSD bouger, souris viser, clic gauche tirer, clic droit creuser", "Espace sauter, 1 à 4 construire, F projecteur, N lancer la nuit"]
	for i in 2: _txt(fx, Vector2(x, by + 122 + i * 32), t[i], 22, Color(0.78, 0.86, 0.9, k), HORIZONTAL_ALIGNMENT_CENTER)

func _projeter(p: Vector3) -> Array: # position à l'écran, ou au bord si hors champ
	var c := jeu.joueur.cam; var s := c.unproject_position(p) if not c.is_position_behind(p) else Vector2.ZERO; var m := 64.0; var r := Rect2(m, 150, W - m * 2, H - 150 - (150 if not portrait else 500))
	if not c.is_position_behind(p) and r.has_point(s): return [s, true]
	var l := c.global_transform.affine_inverse() * p; var d := Vector2(l.x, -l.y * 0.6); if l.z > 0.0: d.y = absf(d.y) + absf(l.x) * 0.3
	d = d.normalized() if d.length() > 0.01 else Vector2.DOWN; var o := r.get_center(); var k := minf(r.size.x * 0.5 / maxf(absf(d.x), 0.001), r.size.y * 0.5 / maxf(absf(d.y), 0.001)); return [o + d * k, false]

func _partie() -> void:
	var j := jeu.joueur; var n := jeu.etat == Jeu.NUIT
	if j.ecran_rouge > 0.0 or j.pv < 35.0:
		var a := maxf(j.ecran_rouge * 0.5, (1.0 - j.pv / 35.0) * (0.35 + 0.1 * sin(_t * 6.0))); var b := 120.0; var c := Color(0.75, 0.05, 0.02, a); var z := Color(0.75, 0.05, 0.02, 0)
		draw_polygon(PackedVector2Array([Vector2(0, 0), Vector2(W, 0), Vector2(W, b), Vector2(0, b)]), PackedColorArray([c, c, z, z])); draw_polygon(PackedVector2Array([Vector2(0, H), Vector2(W, H), Vector2(W, H - b), Vector2(0, H - b)]), PackedColorArray([c, c, z, z]))
		draw_polygon(PackedVector2Array([Vector2(0, 0), Vector2(b, 0), Vector2(b, H), Vector2(0, H)]), PackedColorArray([c, z, z, c])); draw_polygon(PackedVector2Array([Vector2(W, 0), Vector2(W - b, 0), Vector2(W - b, H), Vector2(W, H)]), PackedColorArray([c, z, z, c]))
	_reperes(n)
	if j.vivant: _viseur()
	# Flamme du phare, au centre en haut.
	var lw := minf(W * (0.52 if portrait else 0.36), 380.0); var x := W * 0.5; var y := 40.0; var v := jeu.flamme / jeu.flamme_max; var cf := OR if v > 0.35 else ROUGE.lerp(OR, 0.5 + 0.5 * sin(_t * 9.0))
	_jauge(Rect2(x - lw * 0.5, y, lw, 16), v, cf); _icone("flamme", Vector2(x - lw * 0.5 - 8, y + 6), 46 + 3 * sin(_t * 7.0), cf)
	var st := "NUIT %d" % jeu.nuit if n else "JOUR %d" % jeu.nuit; var dr := "%d noyés" % jeu.restants() if n else "la nuit dans %d s" % ceili(jeu.t_phase); _txt(ft, Vector2(x - lw * 0.5 + 20, y + 48), st, 26, CLAIR); _txt(fx, Vector2(x + lw * 0.5, y + 47), dr, 24, CLAIR if jeu.t_phase > 10.0 or n else ROUGE, HORIZONTAL_ALIGNMENT_RIGHT, -1.0)
	if not n and jeu.t_phase < DUREE_VISIBLE: var r := Rect2(x - 118, y + 62, 236, 40); _bouton(r, "Lancer la nuit" + ("" if jeu.tactile else "  (N)"), jeu._tomber_nuit, false, 21)
	# Lumière et vie, en haut à gauche.
	var g := 1.0 + gain_t * 0.12; var yy := 34.0 if not portrait else 122.0; _icone("eclat", Vector2(44, yy + 14), 40 * g, BLEU); _txt(ft, Vector2(70, yy + 29), str(roundi(_affiche)), int(38 * g), CLAIR)
	_icone("coeur", Vector2(44, yy + 62), 28, Color(1, 0.45, 0.4)); _jauge(Rect2(70, yy + 56, 130, 11), j.pv / jeu.stats.pvmax, Color(1, 0.45, 0.4))
	if jeu.score > 0: _txt(fx, Vector2(44 - 16, yy + 106), "%d points" % jeu.score, 21, Color(0.82, 0.88, 0.9))
	if jeu.combo > 4: _txt(ft, Vector2(28, yy + 142), "x%d" % jeu.combo, 30 + mini(jeu.combo / 4, 14), OR)
	var b := Rect2(W - 78, 22, 56, 56); _plaque(b, Color(0.03, 0.07, 0.1, 0.55), Color(1, 1, 1, 0.18), 14); _icone("pause", b.get_center(), 26, CLAIR); zones.append([b, basculer_pause])
	# Le Capitaine.
	var geant := jeu.horde.capitaine
	if geant == null:
		for e in jeu.horde.liste: if e.type == "colosse" and (geant == null or e.pv < geant.pv): geant = e
	if geant and t_annonce <= 0.0: var c := geant; var lb := minf(W * 0.6, 640.0); var yb := y + (100.0 if not portrait else 260.0); _txt(ft, Vector2(x, yb), "LE CAPITAINE" if c.type == "capitaine" else "COLOSSE DE PIERRE", 26, Color(0.75, 1, 0.92), HORIZONTAL_ALIGNMENT_CENTER); _jauge(Rect2(x - lb * 0.5, yb + 12, lb, 14), c.pv / c.pvmax, Color(0.25, 0.85, 0.68))
	_bulle()
	_objets()
	if jeu.tactile: _pouces()
	elif n: _projo(Vector2(W - 70, H - 70), 40.0, "F")
	if t_annonce > 0.0 and ecran != "pause":
		var a := clampf(minf(t_annonce, (4.2 - t_annonce) * 3.0), 0, 1); var ya := H * 0.30; _txt(ft, Vector2(x, ya), annonce1, 84, Color(OR if not n else Color(0.7, 1, 0.93), a), HORIZONTAL_ALIGNMENT_CENTER)
		draw_multiline_string_outline(fx, Vector2(W * 0.08, ya + 44), annonce2, HORIZONTAL_ALIGNMENT_CENTER, W * 0.84, 29, -1, 6, Color(0, 0.02, 0.04, a * 0.6)); draw_multiline_string(fx, Vector2(W * 0.08, ya + 44), annonce2, HORIZONTAL_ALIGNMENT_CENTER, W * 0.84, 29, -1, Color(CLAIR, a))
	elif t_exploit > 0.0: var a := clampf(t_exploit * 2.0, 0, 1); _txt(ft, Vector2(x, H * 0.33), texte_exploit, 50 + int(maxf(0.0, t_exploit - 1.5) * 60), Color(OR, a), HORIZONTAL_ALIGNMENT_CENTER)
	if t_info > 0.0: _txt(fx, Vector2(x, H * (0.68 if not portrait else 0.56)), texte_info, 26, Color(CLAIR, clampf(t_info * 2.0, 0, 1)), HORIZONTAL_ALIGNMENT_CENTER)
	elif jeu.nuit == 1: _tuto(n)
	if not j.vivant: _txt(ft, Vector2(x, H * 0.5), "Retour dans %d" % ceili(j.t_mort), 44, CLAIR, HORIZONTAL_ALIGNMENT_CENTER)

const DUREE_VISIBLE := 68.0

func _tuto(n: bool) -> void:
	var t := ""; var j := jeu.joueur
	if not n:
		if jeu.lumieres_gagnees < 10: t = "Va jusqu'à la lueur bleue, puis maintiens la pioche en visant le sol." if jeu.tactile else "Va jusqu'à la lueur bleue, puis maintiens le clic droit en visant le sol."
		elif jeu.fanaux.is_empty() and jeu.lumiere >= 40: t = "Pose un fanal près du sentier de l'Épave : il tire tout seul."
		elif jeu.barils.is_empty() and jeu.lumiere >= 10: t = "Les barils explosent quand tu tires dessus. Pose-les sur leur chemin."
	elif jeu.c_proj <= 0.0 and jeu.horde.vivants() > 4: t = "Projecteur prêt : dirige le faisceau du phare sur les noyés !"
	if t == "" or not j.vivant or t_annonce > 0.0: return
	var lt := minf(W - 60.0, 760.0); var s := fx.get_multiline_string_size(t, HORIZONTAL_ALIGNMENT_CENTER, lt, 24); var y := 152.0 if not portrait else 290.0
	_plaque(Rect2(W * 0.5 - s.x * 0.5 - 20, y, s.x + 40, s.y + 18), Color(0.03, 0.08, 0.11, 0.66), Color(OR, 0.35 + 0.25 * sin(_t * 3.0)), 12); draw_multiline_string(fx, Vector2(W * 0.5 - lt * 0.5, y + 32), t, HORIZONTAL_ALIGNMENT_CENTER, lt, 24, -1, Color(1, 0.95, 0.82))

func _bulle() -> void: # les mots de Braise
	var b := jeu.braise
	if b.t_dit <= 0.0 or t_annonce > 0.0 or t_exploit > 0.0 or ecran == "pause": return
	var a := clampf(b.t_dit * 3.0, 0, 1); var lt := 330.0; var t := 24; var s := fx.get_multiline_string_size(b.dit, HORIZONTAL_ALIGNMENT_LEFT, lt, t); var c := jeu.joueur.cam; var q := Vector2(W * 0.5, H * 0.4)
	if not c.is_position_behind(b.global_position): q = c.unproject_position(b.global_position + Vector3.UP * 0.55)
	var r := Rect2(q.x - s.x * 0.5 - 18, q.y - s.y - 40, s.x + 36, s.y + 22); r.position.x = clampf(r.position.x, 18, W - r.size.x - 18); r.position.y = clampf(r.position.y, 400.0 if portrait else 190.0, H * 0.62)
	_plaque(r, Color(1.0, 0.95, 0.86, 0.94 * a), Color(0, 0, 0, 0), 16); var x := clampf(q.x, r.position.x + 26, r.end.x - 26); draw_colored_polygon(PackedVector2Array([Vector2(x - 10, r.end.y - 1), Vector2(x + 10, r.end.y - 1), Vector2(x, r.end.y + 13)]), Color(1.0, 0.95, 0.86, 0.94 * a))
	draw_multiline_string(fx, r.position + Vector2(18, 31), b.dit, HORIZONTAL_ALIGNMENT_LEFT, lt, t, -1, Color(0.22, 0.09, 0.03, a))

func _reperes(n: bool) -> void:
	var j := jeu.joueur; var o := j.global_position
	if not n:
		var m := {}; var d := 1e9
		for f: Dictionary in jeu.filons: var l: float = f.sol.distance_to(o); if l < d: d = l; m = f
		if m and d > 5.0: var p := _projeter(m.sol + Vector3.UP * 1.6); _icone("eclat", p[0], 30 + 2 * sin(_t * 4.0), Color(BLEU, 0.95)); _txt(fx, p[0] + Vector2(0, 36), "%d m" % d, 19, Color(BLEU, 0.9), HORIZONTAL_ALIGNMENT_CENTER)
		for k: int in jeu.plages: var a := deg_to_rad(Monde.PLAGES[k]); var q := Vector3(cos(a) * 54, 4, sin(a) * 54); var p := _projeter(q); _icone("crane", p[0], 26, Color(1, 0.55, 0.45, 0.75))
	else:
		for a in alertes: var p := _projeter(a.p + Vector3.UP * 2.0); _icone("flamme", p[0], 40 + 6 * sin(_t * 14.0), Color(ROUGE, minf(1.0, a.t)))
		if jeu.horde.vivants() > 0 and jeu.horde.vivants() <= 6 and jeu.vague.is_empty():
			for e in jeu.horde.liste: var p := _projeter(e.pos + Vector3.UP * (e.h + 0.6)); _icone("crane", p[0], 24, Color(0.7, 1, 0.9, 0.85))
		elif jeu.horde.vivants() > 0: # au bord de l'écran : d'où ils arrivent
			for k: int in jeu.plages: var a := deg_to_rad(Monde.PLAGES[k]); var p := _projeter(Vector3(cos(a) * 50, 6, sin(a) * 50)); if not p[1]: _icone("crane", p[0], 24, Color(0.7, 1, 0.9, 0.6))

func _viseur() -> void:
	var c := Vector2(W * 0.5, H * 0.5); var j := jeu.joueur; var pioche := j.outil == "pioche"; var col := BLEU if pioche else CLAIR; var e := 9.0 + j.recul * 6.0
	draw_circle(c, 2.4, Color(0, 0, 0, 0.5)); draw_circle(c, 1.7, col)
	for d: Vector2 in [Vector2.UP, Vector2.DOWN, Vector2.LEFT, Vector2.RIGHT]: draw_line(c + d * e, c + d * (e + 8.0), Color(0, 0, 0, 0.45), 4.0, true); draw_line(c + d * e, c + d * (e + 8.0), Color(col, 0.9), 2.0, true)
	if t_marque > 0.0:
		var m := OR if marque_tete else CLAIR; var r := 13.0 if marque_tete else 10.0
		for d: Vector2 in [Vector2(1, 1), Vector2(1, -1), Vector2(-1, 1), Vector2(-1, -1)]: draw_line(c + d * r * 0.7, c + d * r * 1.5, Color(m, t_marque * 5.5), 3.0, true)

func _objets() -> void:
	var l := _cases()
	for k in 4:
		var nom: String = Jeu.OBJETS[k]; var r: Rect2 = l[k]; var prix := jeu.cout(nom); var ok := jeu.lumiere >= prix
		_plaque(r, Color(0.03, 0.07, 0.10, 0.62 if ok else 0.38), Color(OR if ok else Color.WHITE, 0.55 if ok else 0.1), 14); _icone(nom, r.position + Vector2(r.size.x * 0.5, 30), 42, Color(CLAIR, 1.0 if ok else 0.35))
		var t := str(prix); var lt := fx.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 20).x; _icone("eclat", r.position + Vector2(r.size.x * 0.5 - lt * 0.5 - 5, 65), 17, Color(BLEU, 1.0 if ok else 0.35)); _txt(fx, r.position + Vector2(r.size.x * 0.5 - lt * 0.5 + 6, 72), t, 20, Color(CLAIR, 1.0 if ok else 0.4), HORIZONTAL_ALIGNMENT_LEFT, -1, false)
		if not jeu.tactile: _txt(fx, r.position + Vector2(8, 20), str(k + 1), 17, Color(1, 1, 1, 0.5), HORIZONTAL_ALIGNMENT_LEFT, -1, false)
		if jeu.tactile or Input.mouse_mode != Input.MOUSE_MODE_CAPTURED: zones.append([r, jeu.poser.bind(nom)])

func _rond(c: Vector2, r: float, nom: String, appui: bool, coul := CLAIR, a := 1.0) -> void:
	draw_circle(c, r, Color(0.03, 0.08, 0.11, (0.62 if appui else 0.42) * a), true, -1.0, true); draw_circle(c, r, Color(coul, (0.95 if appui else 0.5) * a), false, 3.0, true); _icone(nom, c, r * 1.02, Color(coul, (1.0 if appui else 0.88) * a))
func _projo(c: Vector2, r: float, touche := "") -> void:
	var pret := jeu.c_proj <= 0.0 and jeu.etat == Jeu.NUIT; var k := OR if pret or jeu.t_proj > 0.0 else Color(0.7, 0.78, 0.8); _rond(c, r + (3.0 * sin(_t * 6.0) if pret else 0.0), "projecteur", jeu.t_proj > 0.0, k, 1.0 if jeu.etat == Jeu.NUIT else 0.45)
	if jeu.c_proj > 0.0: var tot: float = jeu.stats.recharge + jeu.stats.duree_proj; draw_arc(c, r + 5, -PI / 2, -PI / 2 + TAU * (1.0 - jeu.c_proj / tot), 48, OR, 5.0, true)
	if touche: _txt(fx, c + Vector2(-5, -r - 12), touche, 19, Color(1, 1, 1, 0.6))
func _pouces() -> void:
	var b := _boutons(); _rond(b.feu[0], b.feu[1], "tir", _feu, OR if _feu else CLAIR); _rond(b.creuse[0], b.creuse[1], "pioche", _creuse, BLEU if _creuse else CLAIR); _rond(b.saut[0], b.saut[1], "saut", false); _projo(b.proj[0], b.proj[1])
	var c := Vector2(150, H - 160) if not portrait else Vector2(150, H - 210); var p := c
	for d: Dictionary in doigts.values(): if d.role == "baton": c = d.o; p = c + baton * 74.0
	draw_circle(c, 74, Color(0.03, 0.08, 0.11, 0.28), true, -1.0, true); draw_circle(c, 74, Color(1, 1, 1, 0.28), false, 2.5, true); draw_circle(p, 32, Color(1, 1, 1, 0.42), true, -1.0, true)

func _choix() -> void:
	draw_rect(Rect2(0, 0, W, H), Color(0.02, 0.05, 0.08, 0.16 * clampf(t_ecran * 3.0, 0, 1))); _degrade(true, H * 0.75, 0.8); var x := W * 0.5; _txt(ft, Vector2(x, H * 0.13 if portrait else 108.0), "L'AUBE SE LÈVE", 66, OR, HORIZONTAL_ALIGNMENT_CENTER); _txt(fx, Vector2(x, (H * 0.13 if portrait else 108.0) + 42), "Le phare tient toujours. Choisis une amélioration.", 26, CLAIR, HORIZONTAL_ALIGNMENT_CENTER)
	var n := jeu.choix.size(); var cw := 300.0 if not portrait else W - 80.0; var ch := 350.0 if not portrait else 226.0; var g := 26.0
	for k in n:
		var a: Dictionary = jeu.choix[k]; var e := clampf(t_ecran * 3.0 - k * 0.35, 0, 1); e = 1.0 - pow(1.0 - e, 3); var r := Rect2(x - (cw * n + g * (n - 1)) * 0.5 + k * (cw + g), 205 + (1.0 - e) * 60, cw, ch) if not portrait else Rect2(40, H * 0.13 + 100 + k * (ch + g) + (1.0 - e) * 60, cw, ch)
		var s := not jeu.tactile and r.has_point(survol); _plaque(r.grow(5 if s else 0), Color(0.05, 0.11, 0.15, 0.94 * e), Color(OR, (1.0 if s else 0.5) * e), 18); var niv: int = jeu.niveaux.get(a.id, 0)
		if portrait:
			_icone(a.id, r.position + Vector2(78, ch * 0.5), 92, Color(OR, e)); _txt(ft, r.position + Vector2(152, 66), a.nom, 33, Color(CLAIR, e), HORIZONTAL_ALIGNMENT_LEFT, cw - 165); draw_multiline_string(fx, r.position + Vector2(152, 106), a.texte, HORIZONTAL_ALIGNMENT_LEFT, cw - 180, 27, -1, Color(0.8, 0.88, 0.92, e))
		else:
			_icone(a.id, r.position + Vector2(cw * 0.5, 92), 104, Color(OR, e)); _txt(ft, r.position + Vector2(10, 196), a.nom, 26, Color(CLAIR, e), HORIZONTAL_ALIGNMENT_CENTER, cw - 20); draw_multiline_string(fx, r.position + Vector2(24, 238), a.texte, HORIZONTAL_ALIGNMENT_CENTER, cw - 48, 24, -1, Color(0.8, 0.88, 0.92, e))
		for q in int(a.max): var pp := r.position + (Vector2(cw * 0.5 + (q - (a.max - 1) * 0.5) * 20, ch - 26) if not portrait else Vector2(158 + q * 20, ch - 34)); draw_circle(pp, 5.5, Color(OR, e) if q < niv else Color(1, 1, 1, 0.16 * e), true, -1.0, true)
		if e > 0.8: zones.append([r, jeu.prendre.bind(k)])

func _ecran_fin() -> void:
	var k := clampf(t_ecran - 0.6, 0, 1); draw_rect(Rect2(0, 0, W, H), Color(0.01, 0.03, 0.05, 0.45 * k)); _degrade(false, H * 0.6, 0.6); var x := W * 0.5; var y := H * (0.15 if portrait else 0.25)
	_txt(ft, Vector2(x, y), "LE JOUR SE LÈVE" if gagne else "LA FLAMME S'ÉTEINT", (76 if not portrait else 62), Color(OR if gagne else Color(0.7, 0.9, 1.0), k), HORIZONTAL_ALIGNMENT_CENTER)
	draw_multiline_string(fx, Vector2(W * 0.1, y + 50), "Le Capitaine a coulé pour de bon. Le phare brille encore." if gagne else "Les noyés ont atteint la lampe pendant la nuit %d." % jeu.nuit, HORIZONTAL_ALIGNMENT_CENTER, W * 0.8, 29, -1, Color(CLAIR, k))
	var l := [["Points", str(jeu.score)], ["Noyés renvoyés à la mer", str(jeu.tues)], ["Meilleur score", str(jeu.record)]]
	for q in 3: var yy := y + 138 + q * 44; _txt(fx, Vector2(x - 14, yy), l[q][0], 27, Color(0.78, 0.86, 0.9, k), HORIZONTAL_ALIGNMENT_RIGHT); _txt(ft, Vector2(x + 14, yy), l[q][1], 30, Color(CLAIR, k))
	if t_ecran < 1.2: return
	var by := H - (330 if portrait else 170)
	if gagne: _bouton(Rect2(x - 170, by - 92, 340, 74), "Continuer sans fin", jeu.continuer, true, 30); _bouton(Rect2(x - 130, by + 6, 260, 60), "Nouvelle partie", jeu.commencer, false, 26)
	else: _bouton(Rect2(x - 150, by, 300, 78), "REJOUER", jeu.commencer, true, 38)

func _pause() -> void:
	draw_rect(Rect2(0, 0, W, H), Color(0.02, 0.05, 0.08, 0.72)); var x := W * 0.5; var y := H * 0.5 - 170; _txt(ft, Vector2(x, y), "PAUSE", 72, CLAIR, HORIZONTAL_ALIGNMENT_CENTER); zones.clear()
	_bouton(Rect2(x - 160, y + 50, 320, 74), "REPRENDRE", basculer_pause, true, 34); _bouton(Rect2(x - 160, y + 142, 320, 58), "Son : %s" % ("coupé" if jeu.son.muet else "activé"), jeu.son.basculer, false, 25)
	_bouton(Rect2(x - 160, y + 212, 152, 58), "Visée  –", func() -> void: sens = maxf(0.4, sens - 0.15), false, 25); _bouton(Rect2(x + 8, y + 212, 152, 58), "Visée  +", func() -> void: sens = minf(2.5, sens + 0.15), false, 25); _txt(fx, Vector2(x, y + 304), "Vitesse de visée : %d %%" % roundi(sens * 100), 22, Color(0.75, 0.84, 0.88), HORIZONTAL_ALIGNMENT_CENTER)
	_bouton(Rect2(x - 160, y + 326, 320, 58), "Recommencer", func() -> void: jeu.tues = 1; jeu.commencer(), false, 25)
