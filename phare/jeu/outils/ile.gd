extends SceneTree
# Sculpte l'île (voxels, 1 m) et l'archipel lointain (Terrain3D, 4 m) avec FastNoiseLite.
# godot --headless --path . -s outils/ile.gd
const PLAGES := [90.0, 215.0, 330.0] # directions des trois plages, en degrés
var doux := FastNoiseLite.new()
var crete := FastNoiseLite.new()
var cote := FastNoiseLite.new()
var mont := FastNoiseLite.new()

func _init() -> void:
	doux.seed = 7; doux.frequency = 0.028; doux.fractal_octaves = 4
	crete.seed = 21; crete.frequency = 0.045; crete.fractal_type = FastNoiseLite.FRACTAL_RIDGED; crete.fractal_octaves = 3
	cote.seed = 5; cote.frequency = 0.02; cote.fractal_octaves = 3
	mont.seed = 12; mont.frequency = 0.0032; mont.fractal_type = FastNoiseLite.FRACTAL_RIDGED; mont.fractal_octaves = 6
	mont.domain_warp_enabled = true; mont.domain_warp_amplitude = 40.0; mont.domain_warp_frequency = 0.004
	var h := Image.create_empty(256, 256, false, Image.FORMAT_RF)
	for z in 256:
		for x in 256:
			h.set_pixel(x, z, Color(ile(x - 128.0, z - 128.0), 0, 0))
	ResourceSaver.save(h, "res://data/ile.res", ResourceSaver.FLAG_COMPRESS)
	var piste := Image.create_empty(256, 256, false, Image.FORMAT_L8)
	for z in 256:
		for x in 256:
			var v := Vector2(x - 128.0, z - 128.0); var m := 0.0
			for q in PLAGES:
				var dir := Vector2.from_angle(deg_to_rad(q)); var le := v.dot(dir)
				var la := v.dot(dir.orthogonal()) + sin(le * 0.16) * 3.2 * smoothstep(8.0, 20.0, le)
				if le > 0.0: m = maxf(m, 1.0 - smoothstep(1.0, 2.6 + doux.get_noise_2d(x * 3.0, z * 3.0), absf(la)))
			m = maxf(m, 1.0 - smoothstep(7.0, 9.5, v.length() + doux.get_noise_2d(x * 4.0, z * 4.0) * 3.0))
			piste.set_pixel(x, z, Color.WHITE * m)
	piste.save_png("res://textures/piste.png")
	var bn := FastNoiseLite.new(); bn.frequency = 0.012; bn.fractal_octaves = 5
	bn.get_seamless_image(256, 256).save_png("res://textures/bruit.png")
	bn.frequency = 0.03; bn.fractal_octaves = 3
	var on := bn.get_seamless_image(256, 256); on.convert(Image.FORMAT_RGBA8); on.bump_map_to_normal_map(6.0); on.save_png("res://textures/ondes.png")
	var apercu := Image.create_empty(256, 256, false, Image.FORMAT_L8)
	for z in 256:
		for x in 256: apercu.set_pixel(x, z, Color.WHITE * clampf((h.get_pixel(x, z).r + 8.0) / 34.0, 0, 1))
	apercu.save_png("/opt/jeu/ile.png")
	var g := Image.create_empty(512, 512, false, Image.FORMAT_RF)
	for z in 512:
		for x in 512:
			g.set_pixel(x, z, Color(large((x - 256) * 4.0, (z - 256) * 4.0), 0, 0))
	await process_frame
	var t: Object = ClassDB.instantiate("Terrain3D")
	root.add_child(t)
	await process_frame
	t.vertex_spacing = 4.0
	t.change_region_size(256)
	t.data.import_images([g, null, null] as Array[Image], Vector3(-1024, 0, -1024), 0.0, 1.0)
	DirAccess.make_dir_recursive_absolute("res://data/archipel")
	t.data.save_directory("res://data/archipel")
	print("régions ", t.data.get_region_locations(), " h(400,0)=", t.data.get_height(Vector3(400, 0, 0)))
	quit()

func plage(a: float) -> float:
	var m := 0.0
	for p in PLAGES:
		m = maxf(m, 1.0 - smoothstep(16.0, 34.0, absf(rad_to_deg(angle_difference(a, deg_to_rad(p))))))
	return m

func ile(x: float, z: float) -> float:
	var r := Vector2(x, z).length()
	var a := atan2(z, x)
	var n := doux.get_noise_2d(x, z)
	var c := crete.get_noise_2d(x, z) * 0.5 + 0.5
	var rayon := 58.0 + 12.0 * cote.get_noise_2d(cos(a) * 60.0, sin(a) * 60.0)
	var d := r / rayon
	# Rampe douce vers la plage : c'est par là que montent les noyés.
	var rampe := lerpf(20.0, 1.2, smoothstep(0.12, 0.93, d)) if d < 0.93 else lerpf(1.2, -7.0, smoothstep(0.0, 1.0, (d - 0.93) / 0.42))
	rampe += n * 1.2 * smoothstep(0.25, 0.4, d)
	# Falaises et terrasses.
	var t := 20.0
	t = lerpf(t, 13.5 + n * 2.5, smoothstep(0.30, 0.40, d))
	t = lerpf(t, 9.0 + n * 3.0, smoothstep(0.62, 0.72, d))
	t += (c - 0.45) * 6.0 * smoothstep(0.36, 0.5, d) * (1.0 - smoothstep(0.85, 1.0, d))
	t = lerpf(t, -7.0, smoothstep(0.90, 1.12, d + n * 0.05))
	var h := lerpf(t, rampe, plage(a))
	h = lerpf(h, 20.0, 1.0 - smoothstep(11.0, 17.0, r)) # plateau du phare
	# Rochers dressés dans l'eau.
	for s: Variant in [Vector3(66, 22, 6.0), Vector3(-70, -14, 7.0), Vector3(-26, -72, 6.0), Vector3(20, 73, 4.0)]:
		var q: float = Vector2(x - s.x, z - s.y).length() / s.z
		h = maxf(h, lerpf(9.0 + c * 7.0, -9.0, smoothstep(0.25, 1.05, q + n * 0.25)))
	return maxf(h, -7.0)

func large(x: float, z: float) -> float:
	var r := Vector2(x, z).length()
	if maxf(absf(x), absf(z)) < 118.0: return -40.0
	var m := mont.get_noise_2d(x, z) * 0.5 + 0.5
	var a := atan2(z, x)
	var ouvert := smoothstep(0.35, 0.9, absf(angle_difference(a, deg_to_rad(70)))) # vue dégagée sur le large
	var anneau := smoothstep(330.0, 640.0, r + 120.0 * doux.get_noise_2d(x * 0.12, z * 0.12)) * ouvert
	var h := -7.0 - 10.0 * smoothstep(110.0, 300.0, r)
	h = lerpf(h, -14.0 + 210.0 * pow(m, 1.7), anneau)
	# Quelques îlots à mi-distance.
	for s: Variant in [Vector4(230, 150, 55, 34), Vector4(-210, 190, 48, 26), Vector4(-260, -170, 70, 48), Vector4(120, -260, 50, 30), Vector4(300, -90, 46, 38)]:
		var q: float = Vector2(x - s.x, z - s.y).length() / s.z
		h = maxf(h, lerpf(s.w * (0.55 + 0.7 * m), -18.0, smoothstep(0.0, 1.0, q)))
	return h
