class_name Debris extends Node3D
# Ce qui vole en éclats : os, planches et cailloux, simulés par Jolt. Une réserve fixe, recyclée.

const MAX := 54
var jeu: Jeu
var libres: Array[RigidBody3D] = []
var actifs: Array[RigidBody3D] = []
var morceaux := {}
var mat: ShaderMaterial
var mat_roc: ShaderMaterial
var mat_bois := StandardMaterial3D.new()
var planche := BoxMesh.new()
var graviers: Array[CPUParticles3D] = []
var ig := 0

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	mat = ShaderMaterial.new(); mat.shader = load("res://shaders/morceau.gdshader"); mat.set_shader_parameter("atlas", load("res://persos/noyes.png"))
	mat_bois.albedo_texture = load("res://textures/bois.png"); mat_bois.albedo_color = Color(0.7, 0.55, 0.42); planche.size = Vector3(0.14, 0.7, 0.05)
	for n: String in ["noye", "rapide", "brute", "mage"]: morceaux[n] = (load("res://persos/%s_morceaux.res" % n) as Resource).get_meta("morceaux")
	morceaux["colosse"] = (load("res://persos/colosse_morceaux.res") as Resource).get_meta("morceaux"); mat_roc = ShaderMaterial.new(); mat_roc.shader = load("res://shaders/bloc.gdshader"); mat_roc.set_shader_parameter("pierre", load("res://textures/colosse.png")); mat_roc.set_shader_parameter("relief", load("res://textures/colosse_n.png")); mat_roc.set_shader_parameter("echelle", 0.35); mat_roc.set_shader_parameter("eclat", 1.2)
	for i in MAX:
		var c := RigidBody3D.new(); c.collision_layer = 4; c.collision_mask = 1; c.mass = 0.6; c.freeze = true; c.visible = false; c.angular_damp = 0.6; c.linear_damp = 0.15
		var pm := PhysicsMaterial.new(); pm.bounce = 0.35; pm.friction = 0.8; c.physics_material_override = pm
		var s := CollisionShape3D.new(); s.shape = BoxShape3D.new(); c.add_child(s); var m := MeshInstance3D.new(); c.add_child(m); add_child(c); libres.append(c)
	var gm := StandardMaterial3D.new(); gm.albedo_color = Color(0.30, 0.22, 0.15); gm.roughness = 1.0; gm.vertex_color_use_as_albedo = true
	for i in 6:
		var p := CPUParticles3D.new(); var b := BoxMesh.new(); b.size = Vector3(0.12, 0.09, 0.1); b.material = gm; p.mesh = b; p.amount = 16; p.lifetime = 0.9; p.one_shot = true; p.explosiveness = 0.95; p.emitting = false
		p.direction = Vector3.UP; p.spread = 65.0; p.initial_velocity_min = 2.0; p.initial_velocity_max = 5.5; p.gravity = Vector3(0, -15, 0); p.angular_velocity_min = -400; p.angular_velocity_max = 400; p.scale_amount_min = 0.5; p.scale_amount_max = 1.5
		p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; p.emission_sphere_radius = 0.5; p.color_initial_ramp = _teintes(); add_child(p); graviers.append(p)

func _teintes() -> Gradient:
	var g := Gradient.new(); g.set_color(0, Color(1.1, 0.95, 0.8)); g.set_color(1, Color(0.6, 0.6, 0.62)); return g

func _lancer(t: Transform3D, maille: Mesh, matiere: Material, taille: Vector3, v: Vector3, vie: float, tourne := 1.0) -> void:
	var c: RigidBody3D = libres.pop_back() if libres else actifs.pop_front()
	c.freeze = true; c.global_transform = Transform3D(t.basis.orthonormalized(), t.origin); var e := t.basis.get_scale()
	var m: MeshInstance3D = c.get_child(1); m.mesh = maille; m.material_override = matiere; m.scale = e
	((c.get_child(0) as CollisionShape3D).shape as BoxShape3D).size = (taille * e).max(Vector3.ONE * 0.08)
	c.visible = true; c.freeze = false; c.linear_velocity = v; c.angular_velocity = Vector3(randf_range(-9, 9), randf_range(-9, 9), randf_range(-9, 9)) * tourne; c.set_meta("vie", vie); actifs.append(c)

func eclater(type: String, t: Transform3D, elan: Vector3) -> void:
	var parts: Array = morceaux[type]; var roche := type == "colosse"
	for i in parts.size():
		if parts[i] == null: continue
		var d: Dictionary = parts[i]; var m: Mesh = d.maille; var o: Vector3 = t * (d.centre as Vector3)
		var v := elan + (o - t * Vector3(0, 0.5, 0)).normalized() * randf_range(1.5, 4.0) + Vector3(randf_range(-1, 1), randf_range(2.0, 5.0), randf_range(-1, 1))
		if roche: v = elan * 0.6 + (o - t * Vector3(0, 0.7, 0)).normalized() * randf_range(1.0, 3.5) + Vector3(randf_range(-1, 1), randf_range(0.0, 2.5), randf_range(-1, 1))
		_lancer(Transform3D(t.basis, o), m, mat_roc if roche else mat, m.get_aabb().size * 0.75, v, randf_range(2.6, 4.0) if not roche else randf_range(4.5, 6.5), 1.0 if not roche else 0.35)

const PANS := ["chest_g", "head_menton", "chest_dos", "chest_d", "head_front"]
func pan(t: Transform3D, k: int, _ligne: int) -> void: # un morceau du colosse se détache
	for d: Dictionary in morceaux["colosse"]:
		if d.nom == PANS[k]: var m: Mesh = d.maille; _lancer(Transform3D(t.basis, t * (d.centre as Vector3)), m, mat_roc, m.get_aabb().size * 0.75, t.basis.z.normalized() * randf_range(1.0, 4.0) + Vector3(randf_range(-3, 3), 3.0, randf_range(-3, 3)), 4.0, 0.5)

func planches(p: Vector3, n := 6) -> void:
	for i in n:
		var a := randf() * TAU; _lancer(Transform3D(Basis(Vector3(cos(a), 0.3, sin(a)).normalized(), randf() * TAU), p + Vector3(cos(a) * 0.3, 0.4, sin(a) * 0.3)), planche, mat_bois, planche.size, Vector3(cos(a) * randf_range(3, 8), randf_range(4, 10), sin(a) * randf_range(3, 8)), 2.5)

func gravats(p: Vector3, ech := 1.0) -> void:
	var g := graviers[ig]; ig = (ig + 1) % graviers.size(); g.global_position = p; g.scale = Vector3.ONE * ech; g.restart(); g.emitting = true

func souffle(p: Vector3, r: float, force: float) -> void:
	for c in actifs:
		var d := c.global_position - p; var l := d.length()
		if l < r: c.apply_central_impulse((d / maxf(l, 0.2) + Vector3.UP * 0.7) * force * (1.0 - l / r) * c.mass)

func avancer(dt: float) -> void:
	for i in range(actifs.size() - 1, -1, -1):
		var c := actifs[i]; var v: float = c.get_meta("vie") - dt; c.set_meta("vie", v)
		if v < 0.4: c.get_child(1).scale *= maxf(0.0, 1.0 - dt * 7.0)
		if v <= 0.0 or c.global_position.y < -1.5: c.freeze = true; c.visible = false; actifs.remove_at(i); libres.append(c)
