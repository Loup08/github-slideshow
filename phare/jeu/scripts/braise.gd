class_name Braise extends Node3D
# Braise, morceau de charbon vivant du vieux phare. Le jour, elle vole vers les cristaux. La nuit, elle crache des étincelles.

var jeu: Jeu
var corps := Node3D.new()
var yeux: Array[MeshInstance3D] = []
var mat := ShaderMaterial.new()
var lampe := OmniLight3D.new()
var flamme := CPUParticles3D.new()
var vit := Vector3.ZERO
var cap := 0.0
var t_tir := 1.0
var t_cligne := 2.0
var t_dit := 0.0
var dit := ""
var saut := 0.0 # petite joie
var degats := 8.0
var _t := 0.0
var _dites := {}

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	add_child(corps); var n: Node3D = (load("res://modeles/braise.glb") as PackedScene).instantiate(); corps.add_child(n)
	mat.shader = load("res://shaders/braise.gdshader"); mat.set_shader_parameter("pierre", load("res://textures/colosse.png")); mat.set_shader_parameter("relief", load("res://textures/colosse_n.png"))
	for m: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false):
		if m.name.begins_with("corps"): m.material_override = mat
	var mo := StandardMaterial3D.new(); mo.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mo.albedo_color = Color(1.7, 1.45, 0.95); var c := CapsuleMesh.new(); c.radius = 0.027; c.height = 0.105; c.radial_segments = 10; c.rings = 3
	for x: float in [-0.07, 0.07]: var e := MeshInstance3D.new(); e.mesh = c; e.material_override = mo; e.position = Vector3(x, 0.02, 0.182); e.scale.z = 0.45; e.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; corps.add_child(e); yeux.append(e)
	lampe.light_color = Color(1.0, 0.55, 0.2); lampe.omni_range = 5.5; lampe.omni_attenuation = 1.2; add_child(lampe)
	flamme.amount = 12; flamme.lifetime = 0.5; flamme.spread = 12.0; add_child(flamme); Camp.flammes(flamme, 0.36); flamme.position.y = -0.2; flamme.direction = Vector3.DOWN; flamme.gravity = Vector3(0, 0.4, 0); flamme.local_coords = false
	scale = Vector3.ONE * 1.15

func placer(p: Vector3) -> void: global_position = p; vit = Vector3.ZERO

func dire(t: String, une_fois := "") -> void:
	if une_fois != "":
		if _dites.has(une_fois): return
		_dites[une_fois] = true
	dit = t; t_dit = 2.6 + t.length() * 0.045; saut = 1.0; jeu.son.jouer("touche", global_position, 1.9, -9.0)

func avancer(dt: float) -> void:
	_t += dt; t_dit -= dt if jeu.hud.t_exploit <= 0.0 and jeu.hud.t_annonce <= 0.0 else 0.0; t_tir -= dt; t_cligne -= dt; saut = maxf(0.0, saut - dt * 1.8); var j := jeu.joueur; var b := Basis(Vector3.UP, j.lacet); var o := j.global_position
	var portrait := jeu.hud.portrait; var but := o + b * Vector3(-0.75 if portrait else -1.25, 2.0, -0.25); var regard := Vector3.INF; var assis := j.assis > 0.0
	if assis: but = jeu.camp.global_position + (o - jeu.camp.global_position).rotated(Vector3.UP, 0.75) * 0.95 + Vector3.UP * 0.75; regard = o + Vector3.UP * 0.8 if fmod(_t, 7.0) < 3.0 else jeu.camp.global_position + Vector3.UP * 0.4
	elif jeu.etat == Jeu.JOUR and jeu.filons:
		var m: Dictionary = {}; var d := 1e9
		for f: Dictionary in jeu.filons: var l: float = f.sol.distance_to(o); if l < d: d = l; m = f
		if d < 60.0: # elle ouvre la route, puis tourne au-dessus du filon
			regard = m.sol
			if d > 5.0: var v: Vector3 = (m.sol - o); v.y = 0.0; but = o + v.normalized() * 2.4 + Vector3.UP * (1.9 + clampf((m.sol.y - o.y) * 0.1, -0.4, 0.6)) + b.x * -0.5
			else: but = m.sol + Vector3(cos(_t * 2.2) * 1.0, 1.7, sin(_t * 2.2) * 1.0)
	elif jeu.etat == Jeu.NUIT:
		var m: Horde.Ennemi = null; var d := 12.5
		for e in jeu.horde.liste:
			if e.etat == Horde.SORT: continue
			var l := e.pos.distance_to(global_position); if l < d: d = l; m = e
		if m:
			var c := m.pos + Vector3.UP * m.h * 0.6; regard = c
			if t_tir <= 0.0 and j.vivant:
				t_tir = 1.1 / (1.0 + 0.35 * jeu.niveaux.get("braise", 0))
				if jeu.monde.rayon(global_position, c).is_empty(): jeu.effets.tirer(global_position + (c - global_position).normalized() * 0.4, c, degats * jeu.stats.braise, "braise"); jeu.effets.eclair(global_position, Color(1.0, 0.5, 0.15), 1.6, 0.1, 5.0); jeu.son.jouer("fanal", global_position, 1.7, -11.0); vit += (global_position - c).normalized() * 2.2
	but.y += sin(_t * 2.6) * 0.09
	vit += ((but - global_position) * 34.0 - vit * 9.0) * dt; global_position += vit.limit_length(26.0) * dt
	if global_position.distance_to(o) > 14.0: placer(but)
	var plat := regard - global_position if regard != Vector3.INF else -j.avant()
	if regard == Vector3.INF and vit.length() > 1.5: plat = vit
	if jeu.etat == Jeu.JOUR and fmod(_t, 5.0) < 1.3: plat = j.cam.global_position - global_position # un coup d'œil en arrière
	cap = rotate_toward(cap, atan2(plat.x, plat.z), dt * 7.0); var tang := clampf(-plat.normalized().y, -0.5, 0.5)
	corps.basis = Basis.from_euler(Vector3(tang + vit.dot(Vector3(sin(cap), 0, cos(cap))) * 0.05, cap, -vit.dot(Vector3(cos(cap), 0, -sin(cap))) * 0.06 + sin(_t * 1.7) * 0.05))
	var e := absf(sin(saut * PI * 2.0)) * saut * 0.22; corps.scale = Vector3(1.0 - e * 0.6, 1.0 + e, 1.0 - e * 0.6); corps.position.y = e * 1.2
	if t_cligne < -0.12: t_cligne = randf_range(1.6, 4.5)
	for y in yeux: y.scale.y = lerpf(y.scale.y, 0.12 if t_cligne < 0.0 else (0.35 if assis and fmod(_t, 9.0) > 5.0 else 1.0), 1.0 - exp(-30.0 * dt))
	lampe.light_energy = lerpf(0.35, 1.25, 1.0 - jeu.monde.jour) * (1.0 + 0.12 * sin(_t * 13.0)); mat.set_shader_parameter("chaleur", 1.0 + clampf(1.0 - t_tir * 3.0, 0.0, 1.0) * 0.4 if jeu.etat == Jeu.NUIT else 0.9)
	visible = j.dist > 0.9 or assis
