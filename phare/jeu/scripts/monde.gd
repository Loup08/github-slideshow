class_name Monde extends Node3D
# L'île creusable (Voxel Tools), l'archipel (Terrain3D), la mer, le ciel, le phare et la végétation.
const DEMI := 80 # demi-côté de la zone creusable
const BAS := -8.0
const PLAGES := [90.0, 215.0, 330.0]
const LAMPE := Vector3(0, 42.9, 0)

signal creuse(centre: Vector3, rayon: float)

var hauteurs: Image
var terrain: VoxelTerrain
var outil: VoxelTool
var mat_ile: ShaderMaterial
var mat_mer: ShaderMaterial
var mat_ciel: ShaderMaterial
var mat_loin: ShaderMaterial
var soleil: DirectionalLight3D
var env: Environment
var phare: Node3D
var faisceau: Node3D
var faisceau_mat: ShaderMaterial
var spot: SpotLight3D
var lampe: OmniLight3D
var mat_lueur: StandardMaterial3D
var jour := 1.0
var epave := Vector3.ZERO
var lanternes: Array[OmniLight3D] = []
var herbes := {} # tuile -> [MultiMesh, positions]
var arbres: Array[Dictionary] = []
var gel_arbre := 0
var tranchee: Dictionary = {}

func _ready() -> void:
	hauteurs = load("res://data/ile.res")
	var demi: Image = hauteurs.duplicate(); demi.convert(Image.FORMAT_RH)
	var tex_h := ImageTexture.create_from_image(demi)
	var couleur: TextureLayered = load("res://textures/sol_couleur.png"); var relief: TextureLayered = load("res://textures/sol_relief.png")
	mat_ile = _nuanceur("ile", {"couleur": couleur, "relief": relief, "origine": tex_h, "piste": load("res://textures/piste.png")})
	_ile(); _archipel(couleur); _mer(tex_h); _ciel(); _phare(); _decor(); _herbe()
	regler_jour(1.0)

func _nuanceur(nom: String, p := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % nom)
	for k: String in p: m.set_shader_parameter(k, p[k])
	return m

func _ile() -> void:
	var g := VoxelGeneratorImage.new(); g.image = _reduite(); g.set("offset", Vector2i(-128, -128)); g.channel = VoxelBuffer.CHANNEL_SDF
	g.set("height_start", 0.0); g.set("height_range", 48.0)
	terrain = VoxelTerrain.new(); terrain.generator = g
	var ms := VoxelMesherTransvoxel.new(); ms.transitions_enabled = false; terrain.mesher = ms
	terrain.mesh_block_size = 16; terrain.max_view_distance = 256; terrain.material_override = mat_ile
	terrain.bounds = AABB(Vector3(-DEMI, -16, -DEMI), Vector3(DEMI * 2, 64, DEMI * 2))
	terrain.collision_layer = 1 | 32; add_child(terrain)
	outil = terrain.get_voxel_tool(); outil.channel = VoxelBuffer.CHANNEL_SDF
	var v := VoxelViewer.new(); v.view_distance = 160; v.position = Vector3(0, 12, 0); add_child(v)

func _reduite() -> Image: # Voxel Tools attend des hauteurs entre 0 et 1
	var f := hauteurs.get_data().to_float32_array()
	for i in f.size(): f[i] /= 48.0
	return Image.create_from_data(256, 256, false, Image.FORMAT_RF, f.to_byte_array())

func pret() -> bool:
	return terrain.is_area_meshed(AABB(Vector3(-DEMI, -8, -DEMI), Vector3(DEMI * 2, 40, DEMI * 2)))

func _archipel(couleur: TextureLayered) -> void:
	var t := Terrain3D.new(); t.name = "Archipel"; t.free_editor_textures = false; add_child(t)
	t.collision_mode = 0; t.set_clipmap_target(self); t.vertex_spacing = 4.0; t.data_directory = "res://data/archipel"
	t.cast_shadows = RenderingServer.SHADOW_CASTING_SETTING_OFF; t.mesh_lods = 5
	t.material.show_checkered = false; t.material.world_background = 0; t.material.shader_override = load("res://shaders/archipel.gdshader"); t.material.shader_override_enabled = true
	t.material.set_shader_param("matieres", couleur); t.material.set_shader_param("pentes", load("res://textures/archipel_n.png"))

func _mer(tex_h: Texture2D) -> void:
	mat_mer = _nuanceur("mer", {"origine": tex_h, "ondes": load("res://textures/ondes.png")})
	# Un carré finement découpé près de l'île, un grand anneau autour.
	for k in 2:
		var pm := PlaneMesh.new(); pm.size = Vector2.ONE * (260.0 if k == 0 else 2600.0); pm.subdivide_width = 64 if k == 0 else 24; pm.subdivide_depth = pm.subdivide_width
		var mi := MeshInstance3D.new(); mi.mesh = pm; mi.material_override = mat_mer; mi.position.y = 0.0 if k == 0 else -0.5
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.sorting_offset = -100.0 * (k + 1); add_child(mi)

func _ciel() -> void:
	mat_ciel = _nuanceur("ciel", {"nuages": load("res://textures/bruit.png")})
	var c := Sky.new(); c.sky_material = mat_ciel; c.radiance_size = Sky.RADIANCE_SIZE_32; c.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	env = Environment.new(); env.background_mode = Environment.BG_SKY; env.sky = c
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_white = 6.0
	env.fog_enabled = true; env.fog_mode = Environment.FOG_MODE_EXPONENTIAL; env.fog_sky_affect = 0.0
	env.glow_enabled = true; env.glow_intensity = 0.55; env.glow_bloom = 0.02; env.glow_hdr_threshold = 1.0
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	soleil = DirectionalLight3D.new(); soleil.shadow_enabled = true; soleil.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	soleil.directional_shadow_max_distance = 110.0; soleil.directional_shadow_split_1 = 0.22; soleil.directional_shadow_blend_splits = true; soleil.shadow_bias = 0.06; soleil.shadow_normal_bias = 1.6; soleil.shadow_opacity = 0.9; add_child(soleil)

func regler_jour(j: float) -> void:
	# 1 = plein jour, 0 = pleine nuit ; entre les deux, le couchant.
	jour = j
	var cr := smoothstep(0.0, 0.8, 1.0 - absf(j - 0.5) * 2.0)
	if j > 0.42: # soleil : bas et chaud, les ombres restent longues même à midi
		var h := lerpf(3.0, 38.0, (j - 0.42) / 0.58); soleil.rotation_degrees = Vector3(-h, -32, 0)
		soleil.light_color = Color(1.0, 0.50, 0.26).lerp(Color(1.0, 0.90, 0.74), smoothstep(4.0, 30.0, h)); soleil.light_energy = lerpf(0.0, 1.55, smoothstep(3.0, 15.0, h))
	else: # lune
		soleil.rotation_degrees = Vector3(lerpf(-34.0, -20.0, j / 0.42), -128, 0); soleil.light_color = Color(0.50, 0.70, 1.0); soleil.light_energy = lerpf(1.5, 0.0, smoothstep(0.25, 0.42, j))
	env.ambient_light_color = Color(0.20, 0.36, 0.60).lerp(Color(0.50, 0.66, 0.86), j).lerp(Color(0.62, 0.45, 0.52), cr * 0.5); env.ambient_light_energy = lerpf(0.95, 0.5, j)
	env.fog_light_color = Color(0.075, 0.17, 0.27).lerp(Color(0.46, 0.64, 0.82), j).lerp(Color(0.75, 0.42, 0.32), cr * 0.55); env.fog_density = lerpf(0.0050, 0.0019, j)
	mat_ciel.set_shader_parameter("jour", j); mat_ciel.set_shader_parameter("crepuscule", cr); mat_mer.set_shader_parameter("jour", j)
	var n := 1.0 - smoothstep(0.35, 0.7, j)
	faisceau.visible = n > 0.01; faisceau_mat.set_shader_parameter("force", 0.42 * n); spot.visible = n > 0.01; spot.light_energy = 26.0 * n
	lampe.light_energy = 3.0 * n; mat_lueur.emission_energy_multiplier = lerpf(0.4, 3.2, n)
	for l in lanternes: l.visible = n > 0.01; l.light_energy = 2.2 * n

func h0(x: float, z: float) -> float:
	var u := clampf(x + 128.0, 0.0, 254.99); var v := clampf(z + 128.0, 0.0, 254.99); var a := int(u); var b := int(v); var f := u - a; var g := v - b
	return lerpf(lerpf(hauteurs.get_pixel(a, b).r, hauteurs.get_pixel(a + 1, b).r, f), lerpf(hauteurs.get_pixel(a, b + 1).r, hauteurs.get_pixel(a + 1, b + 1).r, f), g)

func rayon(de: Vector3, a: Vector3, masque := 1) -> Dictionary:
	return get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(de, a, masque))

func sol(p: Vector3, dessus := 2.5, dessous := 40.0) -> float:
	var r := rayon(p + Vector3.UP * dessus, p - Vector3.UP * dessous)
	return r.position.y if r else -INF

func protege(p: Vector3, r: float) -> bool: # on ne creuse ni sous le phare ni hors de l'île
	return Vector2(p.x, p.z).length() < 8.0 + r or Vector2(p.x, p.z).distance_to(Camp.PLACE) < 2.4 + r or maxf(absf(p.x), absf(p.z)) > DEMI - 4.0 - r

func creuser(p: Vector3, r: float) -> bool:
	if protege(p, r): return false
	p.y = maxf(p.y, 0.9 + r) # la nappe d'eau : on ne descend pas sous la mer
	outil.mode = VoxelTool.MODE_REMOVE; outil.do_sphere(p, r)
	for t: Vector2i in herbes:
		var a: Array = herbes[t]
		if absf(t.x * 32 + 16 - p.x) < 17 + r and absf(t.y * 32 + 16 - p.z) < 17 + r:
			var pos: PackedVector3Array = a[1]; var mm: MultiMesh = a[0]
			for i in pos.size():
				if pos[i].distance_squared_to(p) < (r + 0.35) * (r + 0.35): mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), pos[i])); pos[i].y = -99.0
			a[1] = pos
	for a in arbres:
		if not a.tombe and a.pos.distance_to(p) < r + 0.5: _tomber(a, p)
	creuse.emit(p, r); return true

func remblayer(p: Vector3, r: float) -> bool:
	if Vector2(p.x, p.z).length() < 7.0 + r or maxf(absf(p.x), absf(p.z)) > DEMI - 4.0 - r: return false
	outil.mode = VoxelTool.MODE_ADD; outil.do_sphere(p, r); creuse.emit(p, r); return true

func _tomber(a: Dictionary, p: Vector3) -> void:
	a.tombe = true; var n: Node3D = a.noeud; var d: Vector3 = (a.pos - p); d.y = 0; d = d.normalized() if d.length() > 0.1 else Vector3.RIGHT
	var axe := Vector3.UP.cross(d).normalized(); var b := n.basis; var tw := create_tween()
	tw.tween_method(func(t: float) -> void: n.basis = Basis(axe, t) * b, 0.0, PI * 0.47, 1.3).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
	tw.tween_interval(3.0); tw.tween_property(n, "position:y", n.position.y - 3.0, 2.0); tw.tween_callback(n.hide)

# ------------------------------------------------------------------ décor
func _matieres(n: Node) -> void:
	for mi: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false):
		for s in mi.mesh.get_surface_count():
			var m := mi.mesh.surface_get_material(s) as StandardMaterial3D
			if m == null: continue
			match m.resource_name:
				"pierre": m.albedo_texture = load("res://textures/pierre.png"); m.normal_enabled = true; m.normal_texture = load("res://textures/pierre_n.png"); m.albedo_color = Color(0.78, 0.8, 0.86); m.uv1_scale = Vector3.ONE * 0.9
				"bois", "boisgris": m.normal_scale = 0.4; m.roughness = 0.85; m.albedo_texture = load("res://textures/bois.png"); m.albedo_color = Color(0.92, 0.84, 0.78) if m.resource_name == "bois" else Color(0.75, 0.85, 0.95); m.normal_enabled = true; m.normal_texture = load("res://textures/bois_n.png")
				"blanc", "rouge": m.detail_enabled = false; m.normal_enabled = true; m.normal_texture = load("res://textures/pierre_n.png"); m.normal_scale = 0.18; m.uv1_scale = Vector3(1.0, 1.0, 1.0); m.roughness = 0.75
				"halloweenbits_texture", "HalloweenBits", "halloweenbits": m.albedo_color = Color(0.70, 0.66, 0.66); m.roughness = 0.9; m.metallic_specular = 0.2
				"lueur": m.emission_enabled = true; m.emission = Color(1.0, 0.62, 0.25); mat_lueur = m if mat_lueur == null else mat_lueur; mi.set_surface_override_material(s, mat_lueur)
				"verre": m.emission_enabled = true; m.emission = Color(1.0, 0.80, 0.45); m.emission_energy_multiplier = 1.6

func poser(nom: String, p: Vector3, tour := 0.0, e := 1.0, solide := false) -> Node3D:
	var n: Node3D = (load("res://modeles/%s" % nom) as PackedScene).instantiate(); add_child(n); n.position = p; n.rotation.y = tour; n.scale = Vector3.ONE * e; _matieres(n)
	if solide:
		for mi: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false): mi.create_trimesh_collision(); (mi.get_child(-1) as StaticBody3D).collision_layer = 1 | 32 if nom.begins_with("phare") or nom.begins_with("maison") else 1
	return n

func _pres(n: Node, d: float) -> void: # disparaît quand l'objectif passe dedans
	for mi: MeshInstance3D in n.find_children("*", "MeshInstance3D", true, false): mi.visibility_range_begin = d

func _phare() -> void:
	mat_lueur = null
	phare = poser("phare.glb", Vector3(0, 19.85, 0), PI, 1.0, true)
	lampe = OmniLight3D.new(); lampe.position = LAMPE - Vector3(0, 1.5, 0); lampe.omni_range = 26.0; lampe.light_color = Color(1, 0.75, 0.42); lampe.omni_attenuation = 1.3; add_child(lampe)
	faisceau = Node3D.new(); faisceau.position = LAMPE; add_child(faisceau)
	faisceau_mat = _nuanceur("faisceau", {"bruit": load("res://textures/bruit.png")})
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var l := 95.0
	for i in 32:
		var a0 := TAU * i / 32.0; var a1 := TAU * (i + 1) / 32.0
		var q := [Vector3(cos(a0) * 0.9, sin(a0) * 0.9, 0), Vector3(cos(a1) * 0.9, sin(a1) * 0.9, 0), Vector3(cos(a1) * 9.0, sin(a1) * 9.0, -l), Vector3(cos(a0) * 9.0, sin(a0) * 9.0, -l)]
		for k: int in [0, 1, 2, 0, 2, 3]: st.set_normal(Vector3(q[k].x, q[k].y, 0).normalized()); st.set_uv(Vector2(0, 0.0 if k < 2 else 1.0)); st.add_vertex(q[k])
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = faisceau_mat; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; faisceau.add_child(mi)
	spot = SpotLight3D.new(); spot.spot_range = 110.0; spot.spot_angle = 6.5; spot.spot_attenuation = 0.35; spot.spot_angle_attenuation = 0.5; spot.light_color = Color(1.0, 0.86, 0.6); faisceau.add_child(spot)

func viser_faisceau(cible: Vector3) -> void:
	if cible.distance_to(LAMPE) > 1.0: faisceau.look_at(cible, Vector3.UP)

func _decor() -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = 11
	poser("maison.glb", Vector3(-8.6, h0(-8.6, 6.5) + 0.35, 6.5), 2.4, 1.0, true)
	var e := deg_to_rad(PLAGES[0]) + 0.34; var pe := Vector3(cos(e) * 56.0, 0, sin(e) * 56.0); pe.y = h0(pe.x, pe.z) - 0.3
	epave = pe; var ep := poser("epave.glb", pe, 0.9, 1.35, true); ep.rotation.z = 0.32
	var essais := 0
	while arbres.size() < 46 and essais < 3000:
		essais += 1
		var a := rng.randf() * TAU; var r := sqrt(rng.randf()) * 62.0; var x := cos(a) * r; var z := sin(a) * r; var h := h0(x, z)
		var pente := Vector2(h0(x + 1, z) - h0(x - 1, z), h0(x, z + 1) - h0(x, z - 1)).length() * 0.5
		if h < 4.0 or r < 15.0 or pente > 0.55 or _sur_piste(x, z) > 0.1 or Grotte.dessus(x, z) or Vector2(x, z).distance_to(Camp.PLACE) < 4.5: continue
		if arbres.any(func(b: Dictionary) -> bool: return b.pos.distance_to(Vector3(x, h, z)) < 3.4): continue
		var nom: String = ["tree_pine_orange_large", "tree_pine_yellow_large", "tree_pine_orange_medium", "tree_dead_medium"][rng.randi() % 4]
		var n := poser(nom + ".gltf", Vector3(x, h - 0.15, z), rng.randf() * TAU, rng.randf_range(0.75, 1.2)); _pres(n, 2.6); arbres.append({"noeud": n, "pos": Vector3(x, h, z), "tombe": false})
	for q: float in PLAGES: # lanternes et clôtures le long des sentiers
		var d := Vector2.from_angle(deg_to_rad(q))
		for l: float in [17.0, 27.0, 38.0, 49.0]:
			var c := d * l + d.orthogonal() * (3.6 if int(l) % 2 else -3.6) - d.orthogonal() * sin(l * 0.16) * 3.2
			_pres(poser("post_lantern.gltf", Vector3(c.x, h0(c.x, c.y) - 0.1, c.y), -deg_to_rad(q) + (PI if int(l) % 2 else 0.0), 1.15), 2.4)
			var g := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.11; sm.height = 0.22; sm.radial_segments = 8; sm.rings = 4; g.mesh = sm; g.material_override = mat_lueur; add_child(g)
			g.position = Vector3(c.x, h0(c.x, c.y) + 2.35, c.y)
			var o := OmniLight3D.new(); o.distance_fade_enabled = true; o.distance_fade_begin = 38.0; o.distance_fade_length = 10.0; o.position = g.position; o.omni_range = 9.0; o.omni_attenuation = 1.4; o.light_color = Color(1.0, 0.66, 0.32); add_child(o); lanternes.append(o)
	for i in 12:
		var a := rng.randf() * TAU; var c := Vector2.from_angle(a) * rng.randf_range(50, 66); poser("rocher%d.glb" % (i % 3), Vector3(c.x, h0(c.x, c.y), c.y), rng.randf() * TAU, rng.randf_range(0.8, 2.6))
	var mr := StandardMaterial3D.new(); mr.albedo_texture = null; mr.albedo_color = Color(0.32, 0.32, 0.34); mr.roughness = 0.9

var _piste: Image
func _sur_piste(x: float, z: float) -> float:
	if _piste == null: _piste = (load("res://textures/piste.png") as Texture2D).get_image()
	return _piste.get_pixel(clampi(int(x + 128), 0, 255), clampi(int(z + 128), 0, 255)).r

func _herbe() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var rng := RandomNumberGenerator.new(); rng.seed = 3
	for i in 9:
		var a := rng.randf() * TAU; var o := Vector3(rng.randf_range(-0.32, 0.32), 0, rng.randf_range(-0.32, 0.32)); var l := Vector3(cos(a), 0, sin(a)) * 0.045; var h := rng.randf_range(0.32, 0.62); var c := Vector3(-sin(a), 0, cos(a)) * rng.randf_range(0.05, 0.2)
		for v: Array in [[o - l, 0.0], [o + l, 0.0], [o + c + Vector3(0, h, 0), 1.0]]: st.set_normal(Vector3.UP); st.set_uv(Vector2(0, v[1])); st.add_vertex(v[0])
	var touffe := st.commit(); var mat := _nuanceur("herbe")
	for tx in range(-2, 2):
		for tz in range(-2, 2):
			var pos := PackedVector3Array(); var essais := 0
			while pos.size() < 620 and essais < 2400:
				essais += 1; var x := tx * 32 + rng.randf() * 32.0; var z := tz * 32 + rng.randf() * 32.0; var h := h0(x, z)
				if h < 3.0 or _sur_piste(x, z) > 0.25 or Vector2(x, z).length() < 6.8 or Grotte.dessus(x, z, -0.6) or Vector2(x, z).distance_to(Camp.PLACE) < 2.3: continue
				if absf(h0(x + 0.8, z) - h) > 0.62 or absf(h0(x, z + 0.8) - h) > 0.62: continue
				pos.append(Vector3(x, h - 0.04, z))
			if pos.is_empty(): continue
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = touffe; mm.instance_count = pos.size()
			for i in pos.size():
				mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(0.8, 1.5)), pos[i])); mm.set_instance_custom_data(i, Color(rng.randf(), 0, 0, 0))
			var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mat; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.visibility_range_end = 62.0; add_child(mi)
			herbes[Vector2i(tx, tz)] = [mm, pos]
