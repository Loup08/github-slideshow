class_name Grotte extends Node3D
# La grotte aux cristaux, creusée dans les voxels sous la colline du nord : un lac, une bouche dans la falaise, un puits de jour.

const CENTRE := Vector3(-5.0, 5.4, -37.0)
const BOUCHE := Vector3(6.0, 7.2, -40.4)
const PUITS := Vector3(-7.5, 14.6, -34.5)
const LAC := 2.35
var jeu: Jeu
var places: Array[Transform3D] = []
var connue := false
var mat := ShaderMaterial.new()

static func dessus(x: float, z: float, marge := 0.0) -> bool: # rien ne pousse au bord du puits ni devant la bouche
	return Vector2(x - PUITS.x, z - PUITS.z).length() < 3.4 + marge or Vector2(x - 3.5, z - BOUCHE.z).length() < 4.5 + marge

func _init(j: Jeu) -> void: jeu = j

func creuser() -> void: # avant la première cuisson des chemins
	var o := jeu.monde.outil; var rng := RandomNumberGenerator.new(); rng.seed = 5; o.mode = VoxelTool.MODE_REMOVE
	for k in 34: # la salle : des bulles serrées, aplaties en bas
		var a := rng.randf() * TAU; var r := sqrt(rng.randf()) * 6.0; var s := rng.randf_range(2.2, 3.5); var p := CENTRE + Vector3(cos(a) * r * 1.12, 0, sin(a) * r * 0.9)
		p.y = minf(1.0 + s + maxf(0.0, r - 3.2) * 0.45 + rng.randf() * 0.5, 9.4 - s * 0.45); o.do_sphere(p, s)
	o.do_sphere(CENTRE + Vector3(-1.2, 0.4, 0.6), 4.3); o.do_sphere(CENTRE + Vector3(1.5, 0.0, -0.4), 4.1)
	for k in 9: var t := k / 8.0; o.do_sphere(BOUCHE.lerp(Vector3(-1.6, 3.4, -38.0), t) + Vector3(0, 1.75 + rng.randf_range(-0.15, 0.25), rng.randf_range(-0.25, 0.25)), lerpf(2.35, 2.1, t))
	for k in 6: o.do_sphere(Vector3(PUITS.x + rng.randf_range(-0.3, 0.3), 8.6 + k * 1.4, PUITS.z + rng.randf_range(-0.3, 0.3)), 1.5 + k * 0.14)
	o.mode = VoxelTool.MODE_ADD
	for k in 9: # stalagmites et dents de pierre au plafond
		var a := TAU * k / 9.0 + rng.randf() * 0.4; var q := CENTRE + Vector3(cos(a) * 5.6, 0, sin(a) * 4.6); var haut := k % 2 == 0
		for i in 4: o.do_sphere(Vector3(q.x, (9.2 - i * 0.75) if haut else (1.2 + i * 0.7), q.z), 1.0 - i * 0.2)

func garnir() -> void: # une fois la matière maillée
	mat.shader = load("res://shaders/cristal.gdshader"); var rng := RandomNumberGenerator.new(); rng.seed = 9
	var o := CENTRE + Vector3(0, -0.6, 0)
	for k in 60:
		if places.size() >= 13: break
		var a := rng.randf() * TAU; var v := Vector3(cos(a), rng.randf_range(-0.42, 0.5), sin(a)).normalized(); var r := jeu.monde.rayon(o, o + v * 14.0)
		if r.is_empty() or absf(angle_difference(a, atan2(-1.0, 3.4))) < 0.42 or places.any(func(t: Transform3D) -> bool: return t.origin.distance_to(r.position) < 2.6): continue
		var n: Vector3 = (r.normal as Vector3).lerp(Vector3.UP if v.y < 0.2 else Vector3.DOWN, 0.35).normalized(); var x := n.cross(Vector3(0.3, 0.1, 1.0)).normalized(); places.append(Transform3D(Basis(x, n, x.cross(n)), r.position - n * 0.25))
	var lac := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(17, 15); lac.mesh = pm; var ml := ShaderMaterial.new(); ml.shader = load("res://shaders/lac.gdshader"); ml.set_shader_parameter("ondes", load("res://textures/ondes.png")); lac.material_override = ml; lac.position = Vector3(CENTRE.x, LAC, CENTRE.z); lac.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(lac)
	for l: Array in [[Vector3(-7, 3.4, -36), Color(0.15, 0.95, 0.9), 11.0, 2.3], [Vector3(-1.5, 5.4, -38.5), Color(0.2, 0.75, 1.0), 9.0, 1.3], [Vector3(-7.5, 11.5, -34.5), Color(0.25, 1.0, 0.9), 7.0, 1.4], [Vector3(4.8, 9.0, -40.3), Color(0.2, 0.9, 1.0), 6.0, 1.1]]:
		var n := OmniLight3D.new(); n.distance_fade_enabled = true; n.distance_fade_begin = 38.0; n.distance_fade_length = 10.0; n.position = l[0]; n.light_color = l[1]; n.omni_range = l[2]; n.light_energy = l[3]; n.omni_attenuation = 0.9; add_child(n)
	# Un voile de lumière sort du puits, la nuit surtout : on le voit depuis le phare.
	var h := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = 2.6; cy.bottom_radius = 1.5; cy.height = 17.0; cy.cap_top = false; cy.cap_bottom = false; cy.radial_segments = 24; cy.rings = 1; h.mesh = cy; var mh := ShaderMaterial.new(); mh.shader = load("res://shaders/puits.gdshader"); h.material_override = mh; h.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; h.position = Vector3(PUITS.x, 12.0, PUITS.z); add_child(h)
	var p := CPUParticles3D.new(); var q := QuadMesh.new(); q.size = Vector2(0.075, 0.075); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; m.albedo_color = Color(0.5, 1.6, 1.5); m.albedo_texture = Grotte.point(); q.material = m; p.mesh = q
	p.amount = 46; p.lifetime = 6.0; p.preprocess = 6.0; p.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; p.emission_box_extents = Vector3(7, 2.4, 6); p.gravity = Vector3(0, 0.05, 0); p.initial_velocity_max = 0.25; p.spread = 180.0; p.position = CENTRE; add_child(p)
	var c := Curve.new(); c.add_point(Vector2(0, 0)); c.add_point(Vector2(0.4, 1)); c.add_point(Vector2(1, 0)); p.scale_amount_curve = c

static func point() -> GradientTexture2D: # un grain de lumière tout rond
	var t := GradientTexture2D.new(); t.width = 32; t.height = 32; t.fill = GradientTexture2D.FILL_RADIAL; t.fill_from = Vector2(0.5, 0.5); t.fill_to = Vector2(0.5, 0.02); var g := Gradient.new(); g.set_color(0, Color.WHITE); g.set_color(1, Color.BLACK); t.gradient = g; return t

func semer() -> void: # chaque matin, sept cristaux ont repoussé
	var l := places.duplicate(); l.shuffle(); var scene: PackedScene = load("res://modeles/cristal.glb")
	for t: Transform3D in l.slice(0, 7):
		var n: Node3D = scene.instantiate(); jeu.add_child(n); n.transform = t.scaled_local(Vector3.ONE * randf_range(1.7, 2.7))
		for m: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false): m.material_override = mat
		var p: Vector3 = t.origin + t.basis.y * 0.9; jeu.filons.append({"noeud": n, "p": p, "sol": p, "val": roundi(randf_range(7, 10) * jeu.stats.get("cristaux", 1.0)), "lib": false, "grotte": true})

func dedans(p: Vector3) -> bool: return p.y < 11.0 and Vector2(p.x - CENTRE.x, p.z - CENTRE.z).length() < 8.6 and p.y < jeu.monde.h0(p.x, p.z) - 2.0

func avancer() -> void:
	if not connue and dedans(jeu.joueur.global_position): connue = true; jeu.hud.exploit("La grotte aux cristaux"); jeu.son.jouer("cristal", null, 0.6)
