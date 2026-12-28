extends SceneTree
# Pente des montagnes lointaines, calculée une fois : le téléphone n'a plus à relire le relief à chaque pixel.
# godot --headless --path . -s outils/normales.gd
func _init() -> void:
	var h := PackedFloat32Array(); h.resize(512 * 512)
	for r: Vector2i in [Vector2i(-1, -1), Vector2i(0, -1), Vector2i(-1, 0), Vector2i(0, 0)]:
		var im: Image = load("res://data/archipel/terrain3d%s%s.res" % ["_%02d" % r.x if r.x >= 0 else "-%02d" % -r.x, "_%02d" % r.y if r.y >= 0 else "-%02d" % -r.y]).height_map
		for z in 256: for x in 256: h[(z + 256 * (r.y + 1)) * 512 + x + 256 * (r.x + 1)] = im.get_pixel(x, z).r
	var g := Image.create_empty(512, 512, false, Image.FORMAT_RGB8)
	for z in 512:
		for x in 512:
			var n := Vector3(h[z * 512 + maxi(x - 1, 0)] - h[z * 512 + mini(x + 1, 511)], 8.0, h[maxi(z - 1, 0) * 512 + x] - h[mini(z + 1, 511) * 512 + x]).normalized()
			g.set_pixel(x, z, Color(n.x * 0.5 + 0.5, n.y, n.z * 0.5 + 0.5))
	print(g.save_png("res://textures/archipel_n.png")); quit()
