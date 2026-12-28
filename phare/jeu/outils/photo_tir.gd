extends Node3D
func _ready() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.2, 0.25, 0.3); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(0.5, 0.6, 0.8); we.environment = e; add_child(we)
	var s := DirectionalLight3D.new(); s.rotation_degrees = Vector3(-42, 35, 0); add_child(s)
	var c := Camera3D.new(); add_child(c); c.current = true; c.projection = Camera3D.PROJECTION_ORTHOGONAL; c.size = 7.2; c.look_at_from_position(Vector3(0, 9, 5), Vector3(0, 0.6, 0))
	var f := Foule.new(); add_child(f); var k := 0
	for a: Array in [["2h_ranged_aiming", 0.0], ["2h_ranged_aiming", 0.72], ["2h_ranged_aiming", -0.72], ["2h_ranged_shoot", 0.72], ["1h_melee_attack_chop", 0.0]]:
		var g := f.ozz.ajouter(); f.jouer(g, "running_a", 0.0); f.jouer_haut(g, a[0]); f.ozz.viser(g, 0.0, a[1]); for i in 12: f.ozz.avancer(0.03)
		var mg := MeshInstance3D.new(); mg.mesh = load("res://persos/gardien.res"); mg.material_override = f.matiere(load("res://persos/gardien.png"), {"seul": true, "ligne_seule": float(g)}); mg.position = Vector3(-4.8 + k * 2.4, 0, 0); add_child(mg)
		var arme := (load("res://modeles/fusil.glb" if k < 4 else "res://modeles/pioche.glb") as PackedScene).instantiate(); add_child(arme); arme.transform = mg.transform * f.os(g, "handslot.r"); k += 1
		print(a, " z main ", f.os(g, "handslot.r").basis)
	for i in 3: await get_tree().process_frame
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(OS.get_cmdline_user_args()[0] + "/tir.png"); get_tree().quit()
