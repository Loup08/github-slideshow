extends Node3D
# Vues fixes du monde : xvfb-run godot --path . res://outils/photo_monde.tscn -- DOSSIER
func _ready() -> void:
	var m := Monde.new(); add_child(m); var c := Camera3D.new(); add_child(c); c.current = true; c.fov = 65; c.far = 2500
	var t := Time.get_ticks_msec()
	while not m.pret(): await get_tree().process_frame
	print("île prête en ", Time.get_ticks_msec() - t, " ms")
	var d := OS.get_cmdline_user_args()[0]
	m.creuser(Vector3(20, m.h0(20, 26), 26), 3.0); m.creuser(Vector3(22, m.h0(20, 26) - 2.5, 27.5), 2.6)
	m.viser_faisceau(Vector3(30, 5, 35))
	for v: Array in [["jour", 1.0, Vector3(38, 34, 62), Vector3(0, 22, 0)], ["soir", 0.55, Vector3(-55, 12, 78), Vector3(0, 24, 0)], ["nuit", 0.0, Vector3(52, 24, 66), Vector3(0, 26, 0)], ["sol", 1.0, Vector3(12, m.h0(12, 34) + 2.2, 34), Vector3(20, 17, 20)]]:
		m.regler_jour(v[1]); c.look_at_from_position(v[2], v[3])
		for i in 6: await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(d + "/%s.png" % v[0])
	get_tree().quit()
