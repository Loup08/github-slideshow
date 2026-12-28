extends Node3D
func _ready() -> void:
	var m := Monde.new(); add_child(m)
	while not m.pret(): await get_tree().process_frame
	var n := Nav.new(m); add_child(n); n.obstacle("phare", Vector3(0, 19.85, 0), 4.6)
	var t0 := Time.get_ticks_usec(); var nb := 0
	while n.a_faire: n.pas(); nb += 1
	print("dalles ", nb, " en ms ", (Time.get_ticks_usec() - t0) / 1000.0)
	var pl := 0
	for k: Vector2i in n.maillages: pl += n.maillages[k].get_polygon_count()
	print("polygones ", pl)
	for r in [0.0, 3.0, 5.5, 6.0, 8.0, 12.0, 20.0, 30.0]: print("r ", r, " h0 ", m.h0(0, r), " sol ", m.sol(Vector3(0, 40, r)))
	for i in 5: await get_tree().physics_frame
	await get_tree().physics_frame; await get_tree().physics_frame; await get_tree().physics_frame
	var essai := func() -> void:
		for q: float in Monde.PLAGES:
			var d := Vector2.from_angle(deg_to_rad(q)) * 57.0; var a := Vector3(d.x, m.h0(d.x, d.y), d.y)
			var t1 := Time.get_ticks_usec(); var c := n.chemin(a, Vector3(d.x, 0, d.y).normalized() * 6.0 + Vector3(0, 20, 0)); var l := 0.0; var maxi := 0.0
			for i in range(1, c.size()): l += c[i].distance_to(c[i - 1])
			for p in c: maxi = maxf(maxi, absf(p.y - m.sol(p, 3.0)))
			print("plage ", q, " h=", a.y, " points ", c.size(), " longueur ", snappedf(l, 0.1), " fin ", c[-1] if c else null, " écart sol ", snappedf(maxi, 0.01), " µs ", Time.get_ticks_usec() - t1)
	essai.call()
	for i in range(-9, 10): var d := Vector2.from_angle(deg_to_rad(90)); var c := d * 34.0 + d.orthogonal() * i * 2.0; m.creuser(Vector3(c.x, m.h0(c.x, c.y), c.y), 2.4); m.creuser(Vector3(c.x, m.h0(c.x, c.y) - 2, c.y), 2.4)
	t0 = Time.get_ticks_usec(); nb = 0
	while n.a_faire: n.pas(); nb += 1
	print("recuit ", nb, " en ms ", (Time.get_ticks_usec() - t0) / 1000.0)
	await get_tree().physics_frame; await get_tree().physics_frame; await get_tree().physics_frame; essai.call(); get_tree().quit()
