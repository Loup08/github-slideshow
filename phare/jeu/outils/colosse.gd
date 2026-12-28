extends SceneTree
# Assemble le colosse et Braise : chaque bloc de pierre suit un os (CUSTOM0/1, lus par roc.gdshader).
# godot --headless --path . -s outils/colosse.gd -- DOSSIER_GLB
func _mailles(p: String) -> Array:
	var d := GLTFDocument.new(); var s := GLTFState.new(); d.append_from_file(p, s); var n := d.generate_scene(s); var l := []
	for m in n.find_children("*", "", true, false):
		if m is MeshInstance3D: l.append([String(m.name), (m as MeshInstance3D).mesh])
		elif m is ImporterMeshInstance3D: l.append([String(m.name), (m as ImporterMeshInstance3D).mesh.get_mesh()])
	return l
func _init() -> void:
	var src := OS.get_cmdline_user_args()[0]; var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://persos/squelette.json")); var ibm := {}
	for i in d.os.size(): var m: Array = d.ibm[i]; ibm[d.os[i]] = [i, Transform3D(Vector3(m[0], m[1], m[2]), Vector3(m[3], m[4], m[5]), Vector3(m[6], m[7], m[8]), Vector3(m[9], m[10], m[11])).affine_inverse()]
	var p := PackedVector3Array(); var n := PackedVector3Array(); var c := PackedColorArray(); var os := PackedByteArray(); var po := PackedByteArray(); var ix := PackedInt32Array(); var morceaux := []
	for e: Array in _mailles(src + "/colosse.glb"):
		var nom: String = e[0].replace("_l", ".l").replace("_r", ".r") if e[0].ends_with("_l") or e[0].ends_with("_r") else e[0]; var os_nom: String = nom.split("_")[0]; var b: Array = ibm[os_nom]; var a: Array = (e[1] as Mesh).surface_get_arrays(0); var lueur := nom.contains("oeil") or nom.contains("coeur")
		var pv: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var nv: PackedVector3Array = a[Mesh.ARRAY_NORMAL]; var iv: PackedInt32Array = a[Mesh.ARRAY_INDEX]; var o := p.size(); var ordre: float = {"chest_g": 0.2, "head_menton": 0.32, "chest_dos": 0.44, "chest_d": 0.56, "head_front": 0.68}.get(nom, 0.0); var t: Transform3D = b[1]; var centre := Vector3.ZERO
		for k in pv.size():
			var v := t * pv[k]; centre += v; p.append(v); n.append((t.basis * nv[k]).normalized()); c.append(Color(1.0 if lueur else 0.0, ordre, 0)); os.append_array([b[0], 0, 0, 0]); po.append_array([255, 0, 0, 0])
		for k in iv: ix.append(k + o)
		if lueur: continue
		centre /= pv.size(); var am := []; am.resize(Mesh.ARRAY_MAX); var q := PackedVector3Array(); var qn := PackedVector3Array()
		for k in pv.size(): q.append(t * pv[k] - centre); qn.append((t.basis * nv[k]).normalized())
		am[Mesh.ARRAY_VERTEX] = q; am[Mesh.ARRAY_NORMAL] = qn; am[Mesh.ARRAY_INDEX] = iv; var mm := ArrayMesh.new(); mm.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, am); morceaux.append({"maille": mm, "centre": centre, "os": os_nom, "nom": nom})
	var a2 := []; a2.resize(Mesh.ARRAY_MAX); a2[Mesh.ARRAY_VERTEX] = p; a2[Mesh.ARRAY_NORMAL] = n; a2[Mesh.ARRAY_COLOR] = c; a2[Mesh.ARRAY_CUSTOM0] = os; a2[Mesh.ARRAY_CUSTOM1] = po; a2[Mesh.ARRAY_INDEX] = ix
	var fmt := (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT); var m2 := ArrayMesh.new(); m2.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a2, [], {}, fmt); m2.custom_aabb = AABB(Vector3(-200, -60, -200), Vector3(400, 160, 400))
	ResourceSaver.save(m2, "res://persos/colosse.res", ResourceSaver.FLAG_COMPRESS); var r := Resource.new(); r.set_meta("morceaux", morceaux); ResourceSaver.save(r, "res://persos/colosse_morceaux.res", ResourceSaver.FLAG_COMPRESS)
	print("colosse ", ix.size() / 3, " triangles, ", morceaux.size(), " morceaux"); quit()
