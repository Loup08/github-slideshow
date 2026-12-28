extends SceneTree
# Assemble les maillages des personnages : os et poids dans CUSTOM0/1 (lus par foule.gdshader), allègement par meshoptimizer.
# godot --headless --path . -s outils/persos.gd -- DOSSIER_PERSO
func _init() -> void:
	var src := OS.get_cmdline_user_args()[0]
	for nom: String in ["noye", "rapide", "brute", "mage", "gardien"]:
		var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(src + "/" + nom + ".json"))
		var f := FileAccess.open(src + "/" + nom + ".bin", FileAccess.READ)
		var n := int(j.n); var ni := int(j.ni)
		var p := f.get_buffer(n * 12).to_vector3_array(); var nr := f.get_buffer(n * 12).to_vector3_array()
		var uv := f.get_buffer(n * 8).to_vector2_array(); var c := f.get_buffer(n * 16).to_color_array()
		var os := f.get_buffer(n * 4); var po := f.get_buffer(n * 4); var idx := f.get_buffer(ni * 4).to_int32_array()
		for i in range(0, ni, 3): # Godot veut l'ordre horaire
			var t := idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t
		var a := []; a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = p; a[Mesh.ARRAY_NORMAL] = nr; a[Mesh.ARRAY_TEX_UV] = uv; a[Mesh.ARRAY_COLOR] = c
		var taux := 1.0 if nom == "gardien" else 0.5
		a[Mesh.ARRAY_INDEX] = idx
		if taux < 1.0:
			var im := ImporterMesh.new(); im.add_surface(Mesh.PRIMITIVE_TRIANGLES, a); im.generate_lods(60.0, 25.0, [])
			for l in im.get_surface_lod_count(0):
				var li := im.get_surface_lod_indices(0, l)
				if li.size() > ni * 0.36: a[Mesh.ARRAY_INDEX] = li
		a[Mesh.ARRAY_CUSTOM0] = os; a[Mesh.ARRAY_CUSTOM1] = po
		var fmt := (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, fmt)
		m.custom_aabb = AABB(Vector3(-200, -60, -200), Vector3(400, 160, 400))
		ResourceSaver.save(m, "res://persos/%s.res" % nom, ResourceSaver.FLAG_COMPRESS)
		print(nom, " ", ni / 3, " -> ", a[Mesh.ARRAY_INDEX].size() / 3)
		if nom == "gardien": continue
		# Les morceaux qui volent en éclats, recentrés.
		var li2: PackedInt32Array = a[Mesh.ARRAY_INDEX]; var morceaux := []
		for g in 7:
			var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var centre := Vector3.ZERO; var nb := 0
			for i in range(0, li2.size(), 3):
				if roundi(c[li2[i]].g * 8.0) == g:
					for k in 3: centre += p[li2[i + k]]; nb += 1
			if nb == 0: morceaux.append(null); continue
			centre /= nb
			for i in range(0, li2.size(), 3):
				if roundi(c[li2[i]].g * 8.0) == g:
					for k in 3: var v := li2[i + k]; st.set_normal(nr[v]); st.set_uv(uv[v]); st.set_color(c[v]); st.add_vertex(p[v] - centre)
			st.index(); morceaux.append({"maille": st.commit(), "centre": centre})
		var r := Resource.new(); r.set_meta("morceaux", morceaux); ResourceSaver.save(r, "res://persos/%s_morceaux.res" % nom, ResourceSaver.FLAG_COMPRESS)
	var j2: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(src + "/noye.json"))
	var o := FileAccess.open("res://persos/squelette.json", FileAccess.WRITE); o.store_string(JSON.stringify({"os": j2.os, "ibm": j2.ibm})); o.close()
	quit()
