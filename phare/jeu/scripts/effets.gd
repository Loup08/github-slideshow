class_name Effets extends Node3D
# Effekseer pour les grands effets, plus les traits de lumière, les flammes-fumées et les éclairs de lampe.

const FX := {
	"eau": ["sample-material2/ToonWater", 0.42], "mort": ["sample-material2/ToonWater", 0.34], "impact": ["sample-material2/ToonHit", 0.075], "critique": ["sample-material2/ToonHit", 0.17],
	"boum": ["sample-material2/ToonHit", 0.95], "choc": ["sample-material3/ef_lightning02", 0.9], "foudre": ["sample-material3/ef_lightning02", 0.75], "impact_mage": ["sample-material3/ef_lightning01", 0.35],
	"sacre": ["sample-material3/ef_holy01", 0.9], "tempete": ["sample-material3/ef_wind03", 1.6], "pose": ["samples/Simple_Ring_Shape2", 1.3], "feu": ["sample-material3/ef_fire01", 0.5],
}
var jeu: Jeu
var sys: Object
var res := {}
var traits: MultiMesh
var tirs: Array[Dictionary] = [] # {p, v, t, q, perce, qui, vus}
var lampes: Array[Dictionary] = []
var feux: Array[CPUParticles3D] = []
var fumees: Array[CPUParticles3D] = []
var _if := 0
var orbes: MultiMesh

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	sys = EffekseerSystem
	for k: String in FX: res[k] = load("res://effets/%s.efkefc" % FX[k][0])
	traits = _multi(_croix(), 90, _lueur(Color(1.0, 0.78, 0.42), 3.2))
	var s := SphereMesh.new(); s.radius = 0.28; s.height = 0.56; s.radial_segments = 12; s.rings = 6; orbes = _multi(s, 32, _lueur(Color(0.35, 1.0, 0.85), 2.6))
	for i in 5:
		var o := OmniLight3D.new(); o.visible = false; o.omni_attenuation = 1.2; add_child(o); lampes.append({"n": o, "t": 0.0, "d": 1.0, "e": 0.0})
	for i in 4: feux.append(_bouffees(true)); fumees.append(_bouffees(false))

func _multi(m: Mesh, n: int, mat: Material) -> MultiMesh:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = m; mm.instance_count = n; mm.visible_instance_count = 0
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mat; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.custom_aabb = AABB(Vector3(-150, -30, -150), Vector3(300, 130, 300)); add_child(mi); return mm

func _lueur(c: Color, e: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(c.r * e, c.g * e, c.b * e); m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; return m

func _croix() -> ArrayMesh: # deux losanges croisés, long de 1 vers -Z
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for d: Vector3 in [Vector3(0.085, 0, 0), Vector3(0, 0.085, 0)]:
		for p: Vector3 in [Vector3(0, 0, -0.5), d + Vector3(0, 0, -0.32), -d + Vector3(0, 0, -0.32), d + Vector3(0, 0, -0.32), Vector3(0, 0, 0.5), -d + Vector3(0, 0, -0.32)]: st.add_vertex(p)
	return st.commit()

func _bouffees(feu: bool) -> CPUParticles3D:
	var p := CPUParticles3D.new(); var q := QuadMesh.new(); q.size = Vector2(1.6, 1.6); var m := StandardMaterial3D.new(); m.albedo_texture = load("res://textures/bouffee.png"); m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.billboard_keep_scale = true; m.particles_anim_h_frames = 2; m.particles_anim_v_frames = 2; m.particles_anim_loop = false
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.vertex_color_use_as_albedo = true; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED if feu else BaseMaterial3D.SHADING_MODE_PER_VERTEX
	if feu: m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	q.material = m; p.mesh = q; p.one_shot = true; p.emitting = false; p.explosiveness = 0.92; p.amount = 14 if feu else 12; p.lifetime = 0.55 if feu else 1.9; p.anim_offset_max = 1.0
	p.direction = Vector3.UP; p.spread = 85.0; p.initial_velocity_min = 2.0; p.initial_velocity_max = 7.0 if feu else 4.0; p.damping_min = 4.0; p.damping_max = 6.0; p.gravity = Vector3(0, 2.0, 0); p.angle_min = 0; p.angle_max = 360; p.angular_velocity_min = -60; p.angular_velocity_max = 60
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; p.emission_sphere_radius = 0.7; p.scale_amount_min = 0.8; p.scale_amount_max = 1.9
	var c := Curve.new(); c.add_point(Vector2(0, 0.35)); c.add_point(Vector2(0.25, 0.9)); c.add_point(Vector2(1, 1.25)); p.scale_amount_curve = c
	var g := Gradient.new()
	if feu: g.offsets = [0.0, 0.25, 0.6, 1.0]; g.colors = [Color(3.0, 2.4, 1.4, 1), Color(2.4, 1.1, 0.3, 0.9), Color(1.0, 0.25, 0.05, 0.5), Color(0.2, 0.02, 0, 0)]
	else: g.offsets = [0.0, 0.15, 0.6, 1.0]; g.colors = [Color(0.25, 0.2, 0.18, 0), Color(0.24, 0.21, 0.20, 0.75), Color(0.34, 0.33, 0.33, 0.4), Color(0.4, 0.4, 0.42, 0)]
	p.color_ramp = g; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(p); return p

func jouer(nom: String, p: Vector3, ech := 1.0, cap := 0.0) -> void:
	if nom == "terre": jeu.debris.gravats(p, ech); return
	var e: float = FX[nom][1] * ech
	sys.spawn_effect_3d(res[nom], self, Transform3D(Basis(Vector3.UP, cap).scaled(Vector3.ONE * e), p))
	var em := get_child(-1)
	if em.is_class("EffekseerEmitter3D"): get_tree().create_timer(6.0).timeout.connect(em.queue_free) # au cas où un effet boucle

func boum(p: Vector3, r: float) -> void:
	var k := r / 5.0; jouer("boum", p, k); eclair(p + Vector3.UP, Color(1.0, 0.6, 0.25), 9.0 * k, 0.45, r * 3.2)
	for l: Array in [feux, fumees]: var f: CPUParticles3D = l[_if]; f.global_position = p; f.scale = Vector3.ONE * k * 1.25; f.restart(); f.emitting = true
	_if = (_if + 1) % feux.size()

func eclair(p: Vector3, c: Color, e: float, duree: float, portee := 10.0) -> void:
	var m: Dictionary = lampes[0]
	for l in lampes:
		if l.t < m.t: m = l
	m.t = duree; m.d = duree; m.e = e; var o: OmniLight3D = m.n; o.position = p; o.light_color = c; o.omni_range = portee; o.light_energy = e; o.visible = true

func tirer(de: Vector3, vers: Vector3, q: float, qui: String, perce := 0) -> void:
	tirs.append({"p": de, "v": (vers - de).normalized() * ({"joueur": 105.0, "braise": 42.0}.get(qui, 75.0)), "t": 0.0, "q": q, "perce": perce, "qui": qui, "vus": []})

func avancer(dt: float) -> void:
	for l in lampes:
		if l.t > 0.0:
			l.t -= dt; l.n.light_energy = l.e * maxf(0.0, l.t / l.d)
			if l.t <= 0.0: l.n.visible = false
	for i in range(tirs.size() - 1, -1, -1):
		var t := tirs[i]; var np: Vector3 = t.p + t.v * dt; t.t += dt; var fini: bool = t.t > 0.9
		var r := jeu.monde.rayon(t.p, np, 1 | 8); var bout: Vector3 = r.position if r else np
		var h := jeu.horde.touche(t.p, bout)
		if h and not t.vus.has(h.e):
			var e: Horde.Ennemi = h.e; t.vus.append(e); var q: float = t.q * (2.0 if h.tete else 1.0); jeu.horde.blesser(e, q, t.v.normalized() * 9.0, "tir" if t.qui == "joueur" else t.qui); jouer("critique" if h.tete else "impact", h.p)
			if t.qui == "joueur": jeu.touche(h.tete, h.p, q)
			t.perce -= 1; fini = t.perce < 0
		elif r and not h:
			fini = true
			if r.collider is RigidBody3D and r.collider.has_meta("baril"): jeu.allumer(r.collider, 0.05)
			else: jouer("impact", bout, 0.8)
		t.p = np
		if fini: tirs.remove_at(i)
	var n := mini(tirs.size(), 90); traits.visible_instance_count = n
	for i in n:
		var t := tirs[i]; var d: Vector3 = t.v.normalized(); var l := minf(5.5, 1.5 + t.t * 60.0); traits.set_instance_transform(i, Transform3D(Basis.looking_at(d, Vector3.UP if absf(d.y) < 0.95 else Vector3.RIGHT).scaled_local(Vector3(1.6, 1.6, l)), t.p - d * l * 0.5))
	n = mini(jeu.horde.boules.size(), 32); orbes.visible_instance_count = n
	for i in n: orbes.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * (1.0 + 0.15 * sin(jeu.horde.boules[i].t * 20.0))), jeu.horde.boules[i].p))
