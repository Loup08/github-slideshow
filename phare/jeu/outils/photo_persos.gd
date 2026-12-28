extends Node3D
func _ready() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.10, 0.14, 0.2); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(0.4, 0.55, 0.8); e.ambient_light_energy = 0.7; e.tonemap_mode = Environment.TONE_MAPPER_ACES; e.glow_enabled = true; we.environment = e; add_child(we)
	var s := DirectionalLight3D.new(); s.rotation_degrees = Vector3(-42, 35, 0); s.light_energy = 1.6; s.light_color = Color(1, 0.9, 0.75); s.shadow_enabled = true; s.directional_shadow_max_distance = 30; add_child(s)
	var sol := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(60, 60); sol.mesh = pm; var mm := StandardMaterial3D.new(); mm.albedo_color = Color(0.25, 0.3, 0.3); sol.material_override = mm; add_child(sol)
	var c := Camera3D.new(); add_child(c); c.current = true; c.fov = 40; c.look_at_from_position(Vector3(0, 3.0, 10.5), Vector3(0, 1.1, 0))
	var f := Foule.new(); add_child(f)
	var a := [["noye", "walking_d_skeletons", 1.0], ["rapide", "running_b", 1.0], ["brute", "2h_melee_attack_chop", 1.35], ["mage", "spellcast_shoot", 1.0], ["noye", "1h_melee_attack_chop", 1.0]]
	var l := []
	for k: Array in a:
		if not f.types.has(k[0]): f.type(k[0], 8, {"mouille": 0.8})
		var i := f.ozz.ajouter(); f.jouer(i, k[1], 0.0); l.append(i)
	var g := f.ozz.ajouter(); f.jouer(g, "running_a", 0.0); f.jouer_haut(g, "2h_ranged_aiming")
	var mg := MeshInstance3D.new(); mg.mesh = load("res://persos/gardien.res"); mg.material_override = f.matiere(load("res://persos/gardien.png"), {"seul": true, "ligne_seule": float(g)}); mg.position = Vector3(4.6, 0, 0.8); mg.rotation.y = -0.5; add_child(mg)
	var arme := (load("res://modeles/fusil.glb") as PackedScene).instantiate(); add_child(arme)
	var d := OS.get_cmdline_user_args()[0]
	for n in 3:
		for j in 12:
			f.debut()
			for i in l.size(): f.dessiner(a[i][0], Transform3D(Basis.from_scale(Vector3.ONE * a[i][2]), Vector3(-5.4 + i * 2.1, 0, 0)), l[i])
			f.fin(); f.ozz.avancer(0.035); arme.transform = mg.transform * f.os(g, "handslot.r"); await get_tree().process_frame
		await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(d + "/p%d.png" % n)
	print("os main : ", f.os(g, "handslot.r")); get_tree().quit()
