class_name Tours extends Node3D
# Trois vieilles tours de guet au bord des sentiers. Une explosion ou un coup de pioche au pied, et Jolt les fait tomber sur les noyés.

enum {DEBOUT, CHUTE, TERRE, LEVE}
const RANGS := 9
const PAR_RANG := 8
var jeu: Jeu
var tours: Array[Dictionary] = []
var blocs: Array[Dictionary] = [] # {c: corps, place, taille, tour, mm, k, coup}
var mms: Array[MultiMesh] = []
var _formes := {}

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = 21; var mailles: Array[Mesh] = []; var n: Node = (load("res://modeles/blocs.glb") as PackedScene).instantiate()
	for m: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false): mailles.append(m.mesh)
	n.free(); var pm := PhysicsMaterial.new(); pm.friction = 0.85; pm.bounce = 0.05; var compte := [0, 0, 0, 0]
	for q: Array in [[90.0, -1, 32.0], [215.0, 1, 32.0], [330.0, 1, 32.0]]:
		var d := Vector2.from_angle(deg_to_rad(q[0] as float)); var l: float = q[2]; var cote: float = q[1]; var s := d * l - d.orthogonal() * sin(l * 0.16) * 3.2; var c := s + d.orthogonal() * 5.8 * cote; var bas := 99.0; var r := 1.75
		for k in 12: var e := c + Vector2.from_angle(TAU * k / 12.0) * r; bas = minf(bas, jeu.monde.h0(e.x, e.y))
		var o := Vector3(c.x, bas - 0.25, c.y); var it := tours.size(); var vers := Vector3(s.x - c.x, 0, s.y - c.y).normalized()
		tours.append({"c": o, "vers": vers, "etat": DEBOUT, "t": 0.0, "touches": 0, "id": "tour%d" % it, "sommet": o.y + RANGS * 0.82})
		for h in RANGS + 1:
			for k in PAR_RANG:
				if h >= RANGS - 1 and (k + it * 3) % PAR_RANG in ([0, 1, 5] if h == RANGS - 1 else [0, 1, 2, 4, 5, 7]): continue # le haut est déjà ébréché
				if (h == 2 or h == 1) and k == 3: continue # l'ancienne porte
				var a := TAU * (k + 0.5 * (h % 2)) / PAR_RANG + it; var rr := r - h * 0.035; var t := Vector3(0.78, 0.82, TAU * rr / PAR_RANG * 1.03) * Vector3(rng.randf_range(0.94, 1.08), 1.0, rng.randf_range(0.95, 1.0))
				var tr := Transform3D(Basis(Vector3.UP, -a), o + Vector3(cos(a) * rr, 0.41 + h * 0.82, sin(a) * rr)); var b := RigidBody3D.new(); b.collision_layer = 8; b.collision_mask = 1 | 8; b.mass = 3.0; b.freeze_mode = RigidBody3D.FREEZE_MODE_STATIC; b.freeze = true; b.physics_material_override = pm; b.angular_damp = 0.5
				var cs := CollisionShape3D.new(); var bo := BoxShape3D.new(); bo.size = t * 0.94; cs.shape = bo; b.add_child(cs); add_child(b); b.transform = tr; var v := rng.randi() % 4; blocs.append({"c": b, "place": tr, "taille": t, "tour": it, "mm": v, "k": compte[v], "coup": 0.0, "f": Vector3(rng.randf(), rng.randf(), rng.randf()), "h": h}); compte[v] += 1
		jeu.nav.obstacle(tours[it].id, Vector3(o.x, bas, o.z), r + 0.5)
	var mat := ShaderMaterial.new(); mat.shader = load("res://shaders/bloc.gdshader"); mat.set_shader_parameter("pierre", load("res://textures/colosse.png")); mat.set_shader_parameter("relief", load("res://textures/colosse_n.png")); mat.set_shader_parameter("lueur", Color(0.2, 0.95, 0.9))
	for v in 4:
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = mailles[v]; mm.instance_count = compte[v]; mms.append(mm); var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mat; mi.custom_aabb = AABB(Vector3(-70, -5, -70), Vector3(140, 50, 140)); add_child(mi)
	for b in blocs: _dessiner(b, b.place, 1.0, 0.0)
	jeu.monde.creuse.connect(_sape)

func _dessiner(b: Dictionary, t: Transform3D, e: float, lueur: float) -> void:
	mms[b.mm].set_instance_transform(b.k, t.scaled_local(b.taille * e)); mms[b.mm].set_instance_custom_data(b.k, Color(b.f.x, b.f.y, b.f.z, lueur))

func _sape(c: Vector3, r: float) -> void:
	if jeu.monde.outil.mode != VoxelTool.MODE_REMOVE: return # un rempart n'ébranle rien
	for k in tours.size():
		var t := tours[k]
		if t.etat == DEBOUT and Vector2(c.x - t.c.x, c.z - t.c.z).length() < 1.9 + r and c.y < t.c.y + 3.0: abattre(k, c, 5.0)

func souffle(p: Vector3, r: float) -> void:
	for k in tours.size():
		var t := tours[k]
		if t.etat == DEBOUT and Vector2(p.x - t.c.x, p.z - t.c.z).length() < 1.4 + r and p.y < t.sommet + r: abattre(k, p, 13.0)
		elif t.etat == CHUTE:
			for b in blocs:
				if b.tour == k and b.c.global_position.distance_to(p) < r * 1.4: b.c.apply_central_impulse(((b.c.global_position - p).normalized() + Vector3.UP * 0.5) * 9.0 * b.c.mass)

func abattre(k: int, de: Vector3, force: float) -> void: # vers le sentier, là où ils passent
	var t := tours[k]; t.etat = CHUTE; t.t = 0.0; t.touches = 0; jeu.nav.oter(t.id); jeu.son.jouer("boum", t.c, 0.55, 5.0); jeu.son.jouer("casse", t.c, 0.6, 3.0); jeu.secousse(t.c, 1.0); jeu.hud.vibrer(80)
	for h in 3: jeu.debris.gravats(t.c + Vector3.UP * (1.0 + h * 2.2), 2.6)
	for b in blocs:
		if b.tour != k: continue
		var c: RigidBody3D = b.c; var f: float = float(b.h) / RANGS; var d := c.global_position - de; var pres := clampf(1.0 - d.length() / 6.0, 0.0, 1.0)
		c.freeze = false; c.linear_velocity = t.vers * (0.6 + f * f * 7.5) + (d.normalized() + Vector3.UP * 0.35) * pres * force + Vector3(randf_range(-1, 1), randf_range(-0.3, 0.8), randf_range(-1, 1)) * 0.8; c.angular_velocity = t.vers.cross(Vector3.UP) * -f * 1.6 + Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * (0.6 + pres * 4.0)

func relever() -> void: # au matin, la lumière remet chaque pierre à sa place
	for t in tours:
		if t.etat != DEBOUT and t.etat != LEVE:
			t.etat = LEVE; t.t = 0.0
			for b in blocs:
				if b.tour == tours.find(t): b.c.freeze = true; b.dep = b.get("fin", b.c.global_transform)

func avancer(dt: float) -> void:
	for k in tours.size():
		var t := tours[k]
		if t.etat == DEBOUT or t.etat == TERRE: continue
		t.t += dt; var fini := true
		for b in blocs:
			if b.tour != k: continue
			var c: RigidBody3D = b.c
			if t.etat == CHUTE:
				var e := clampf(1.0 - (t.t - 7.0) / 1.6, 0.0, 1.0); var tr := c.global_transform
				if t.t > 7.0:
					if not c.freeze: c.freeze = true; c.collision_layer = 0; b.fin = tr
					tr = b.fin; tr.origin.y -= (1.0 - e) * 1.3
				else: _ecraser(b, dt, t)
				_dessiner(b, tr, maxf(e, 0.001) if e < 0.05 else 1.0, 0.0); if e > 0.0: fini = false
			else:
				var u := clampf((t.t - b.h * 0.16) / 0.9, 0.0, 1.0); var s := 1.0 - pow(1.0 - u, 3.0); var dep: Transform3D = b.dep; dep.origin.y = minf(dep.origin.y, t.c.y) - 1.0 if u <= 0.0 else dep.origin.y
				var tr := dep.interpolate_with(b.place, s); tr.origin.y += sin(u * PI) * 2.2; _dessiner(b, tr, maxf(0.001, minf(1.0, u * 4.0)), 1.0 - smoothstep(0.7, 1.0, u) if u > 0.0 else 0.0)
				if u < 1.0: fini = false
				elif c.collision_layer == 0: c.global_transform = b.place; c.collision_layer = 8; _dessiner(b, b.place, 1.0, 0.0)
		if fini:
			if t.etat == CHUTE: t.etat = TERRE
			else:
				t.etat = DEBOUT; jeu.nav.obstacle(t.id, t.c, 2.25); jeu.son.jouer("pierre", t.c, 0.7)
				for b in blocs:
					if b.tour == k: b.c.global_transform = b.place; b.c.collision_layer = 8; _dessiner(b, b.place, 1.0, 0.0)

func _ecraser(b: Dictionary, dt: float, t: Dictionary) -> void:
	b.coup = maxf(0.0, b.coup - dt); var v: Vector3 = b.c.linear_velocity
	if b.coup > 0.0 or v.length_squared() < 7.0: return
	var p: Vector3 = b.c.global_position
	for e: Horde.Ennemi in jeu.horde.liste:
		var d := p - e.pos
		if d.y > -0.6 and d.y < e.h + 0.7 and Vector2(d.x, d.z).length() < e.d.ray + 0.85:
			b.coup = 0.5; t.touches += 1; jeu.horde.blesser(e, 70.0 * (1.0 + jeu.horde.niveau * 0.3), v.normalized() * 7.0 + Vector3.UP * 2.0, "bloc"); jeu.effets.jouer("impact", p, 1.6)
			if t.touches == 6: jeu.hud.exploit("Écrasés !")
			return
