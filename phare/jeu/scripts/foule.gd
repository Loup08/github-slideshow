class_name Foule extends Node3D
# Tous les personnages à l'écran : ozz-animation calcule les poses, un MultiMesh par type les dessine d'un seul coup.

const ECH := 1.0
var ozz: OzzFoule
var clips := {}
var os_id := {}
var types := {} # nom -> {mm, mat, libres, nb}
var tex: ImageTexture

func _init() -> void:
	ozz = OzzFoule.new(); ozz.charger_squelette(FileAccess.get_file_as_bytes("res://anims/squelette.bytes"))
	for f in DirAccess.get_files_at("res://anims"):
		if f.ends_with(".bytes") and f != "squelette.bytes": clips[f.get_basename()] = ozz.ajouter_clip(FileAccess.get_file_as_bytes("res://anims/" + f))
	var noms := ozz.noms_os()
	for i in noms.size(): os_id[noms[i]] = i
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://persos/squelette.json"))
	var ids := PackedInt32Array(); var inv: Array[Transform3D] = []
	for i in d.os.size():
		ids.append(os_id[d.os[i]]); var m: Array = d.ibm[i]
		inv.append(Transform3D(Vector3(m[0], m[1], m[2]), Vector3(m[3], m[4], m[5]), Vector3(m[6], m[7], m[8]), Vector3(m[9], m[10], m[11])))
	ozz.preparer(52, ids, inv, os_id["spine"]); tex = ozz.get_texture()

func matiere(atlas: Texture2D, p := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/foule.gdshader"); m.set_shader_parameter("os_tex", tex); m.set_shader_parameter("atlas", atlas)
	for k: String in p: m.set_shader_parameter(k, p[k])
	return m

func type(nom: String, places: int, p := {}) -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = load("res://persos/%s.res" % nom); mm.instance_count = places; mm.visible_instance_count = 0
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = p.matiere if p.has("matiere") else matiere(load("res://persos/noyes.png"), p); mi.custom_aabb = AABB(Vector3(-200, -60, -200), Vector3(400, 160, 400)); add_child(mi)
	types[nom] = {"mm": mm, "n": 0, "places": places}

func jouer(i: int, nom: String, fondu := 0.2, boucle := true, vitesse := 1.0) -> void: ozz.jouer(i, clips[nom], fondu, boucle, vitesse)
func jouer_haut(i: int, nom: String, boucle := true, vitesse := 1.0) -> void: ozz.jouer_haut(i, clips[nom], boucle, vitesse)
func duree(nom: String) -> float: return ozz.duree(clips[nom])
func os(i: int, nom: String) -> Transform3D: return ozz.os(i, os_id[nom])

func debut() -> void:
	for t: String in types: types[t].n = 0
func dessiner(nom: String, t: Transform3D, ligne: int, eclair := 0.0, fondu := 0.0, mal := 0.0) -> void:
	var d: Dictionary = types[nom]
	if d.n >= d.places: return
	d.mm.set_instance_transform(d.n, t); d.mm.set_instance_custom_data(d.n, Color(ligne, eclair, fondu, mal)); d.n += 1
func fin() -> void:
	for t: String in types: types[t].mm.visible_instance_count = types[t].n
