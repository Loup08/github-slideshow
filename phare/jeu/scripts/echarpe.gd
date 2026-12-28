class_name Echarpe extends MeshInstance3D
# L'écharpe rouge du gardien : une corde de points tirée par le vent et la course, dessinée en ruban.

const N := 9
const PAS := 0.135
var pts := PackedVector3Array()
var av := PackedVector3Array()
var im := ImmediateMesh.new()
var _t := 0.0

func _ready() -> void:
	top_level = true; mesh = im; var m := StandardMaterial3D.new(); m.albedo_color = Color(0.74, 0.10, 0.06); m.roughness = 0.95; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.vertex_color_use_as_albedo = true; m.rim_enabled = true; m.rim = 0.35; material_override = m
	custom_aabb = AABB(Vector3(-100, -20, -100), Vector3(200, 100, 200)); pts.resize(N * 2); av.resize(N * 2)

func avancer(dt: float, cou: Vector3, cote: Vector3, dos: Vector3) -> void:
	var n := ceili(dt / 0.0125)
	for k in n: _pas_de(dt / n, _cou.lerp(cou, float(k + 1) / n) if _cou.distance_to(cou) < 2.0 else cou, cote, dos)
	_cou = cou; _ruban(cou, cote, dos)

var _cou := Vector3.INF
func _pas_de(dt: float, cou: Vector3, cote: Vector3, dos: Vector3) -> void:
	_t += dt; var vent := Vector3(1.4, 0.0, 0.7) * (0.7 + 0.5 * sin(_t * 0.7)); global_transform = Transform3D.IDENTITY
	for s in 2: # deux pans
		var o := cou + dos * 0.24 + cote * (0.07 if s else -0.05); var b := s * N
		if pts[b].distance_to(o) > 2.0:
			for i in N: pts[b + i] = o + (dos * 0.4 + Vector3.DOWN) * i * PAS; av[b + i] = pts[b + i]
		pts[b] = o; var n := N if s else N - 3
		for i in range(1, n):
			var v := (pts[b + i] - av[b + i]) * exp(-5.0 * dt); av[b + i] = pts[b + i]; var u := _t * 7.0 - i * 0.9 + s * 1.7
			pts[b + i] += v.limit_length(0.5) + (Vector3.DOWN * 17.0 + vent * 2.2 + cote * sin(u) * 2.4 + Vector3.UP * sin(u * 0.8 + 1.0) * 1.6 + dos * 1.3) * dt * dt
		for k in 3:
			for i in range(1, n):
				var d := pts[b + i] - pts[b + i - 1]; var l := maxf(d.length(), 0.001); var c := d * ((l - PAS) / l)
				if i == 1: pts[b + i] -= c
				else: pts[b + i] -= c * 0.5; pts[b + i - 1] += c * 0.5
				var r := pts[b + i] - cou; var rr := r.dot(dos)
				var large := 0.27 + 0.13 * clampf(-r.y * 1.6, 0.0, 1.0) # jamais dans la cape
				if rr < large and r.y > -1.3: pts[b + i] += dos * (large - rr)

func _ruban(cou: Vector3, cote: Vector3, dos: Vector3) -> void:
	im.clear_surfaces(); im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in 12: # le tour de cou
		var a := TAU * k / 12.0; var a2 := TAU * (k + 1) / 12.0; var p := cou + (cote * cos(a) * 0.235 + dos * sin(a) * 0.225); var q := cou + (cote * cos(a2) * 0.235 + dos * sin(a2) * 0.225); var n1 := (p - cou).normalized(); var n2 := (q - cou).normalized()
		for f: Array in [[-0.07, 0.0, -0.01, 0.045], [-0.01, 0.045, 0.06, -0.02]]: _quad(p + Vector3.UP * f[0] + n1 * f[1], q + Vector3.UP * f[0] + n2 * f[1], q + Vector3.UP * f[2] + n2 * f[3], p + Vector3.UP * f[2] + n1 * f[3], n1, n2, 0.92)
	for s in 2:
		var b := s * N; var n := N if s else N - 3
		for i in range(1, n):
			var p := pts[b + i - 1]; var q := pts[b + i]; var d := (q - p).normalized(); var l0 := 0.055 + 0.04 * minf(i - 1, 3) / 3.0; var l1 := 0.055 + 0.04 * minf(i, 3) / 3.0; var c := (cote + d.cross(dos) * 0.4).normalized(); var no := c.cross(d).normalized()
			if no.dot(dos) < 0.0: no = -no
			_quad(p - c * l0, p + c * l0, q + c * l1, q - c * l1, no, no, 1.15 if i % 3 == 2 and i > n - 4 else 0.95)
	im.surface_end()

func _quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, n1: Vector3, n2: Vector3, t: float) -> void:
	im.surface_set_color(Color(t, t, t))
	for v: Array in [[a, n1], [b, n2], [c, n2], [a, n1], [c, n2], [d, n1]]: im.surface_set_normal(v[1]); im.surface_add_vertex(v[0])
