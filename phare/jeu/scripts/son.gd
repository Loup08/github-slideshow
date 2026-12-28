class_name Son extends Node
# Bruitages placés dans l'espace et musique qui change avec la phase.

const NOMS := ["tir", "fanal", "touche", "os", "boum", "pioche", "tinte", "cristal", "piece", "pas", "saut", "aie", "bois", "casse", "meche", "rempart", "non", "corne", "sort", "rugit", "pierre", "projecteur", "aube", "eteint", "prend", "foudre"]
var jeu: Jeu
var sons := {}
var voix2: Array[AudioStreamPlayer] = []
var voix3: Array[AudioStreamPlayer3D] = []
var i2 := 0
var i3 := 0
var m := [AudioStreamPlayer.new(), AudioStreamPlayer.new()]
var mk := 0
var piste := ""
var muet := false
var dernier := {}
var mer := AudioStreamPlayer.new()

func _init(j: Jeu) -> void: jeu = j; process_mode = Node.PROCESS_MODE_ALWAYS

func _ready() -> void:
	var genre := AudioServer.PLAYBACK_TYPE_SAMPLE if OS.has_feature("web") else AudioServer.PLAYBACK_TYPE_DEFAULT
	for n: String in NOMS:
		if not ResourceLoader.exists("res://sons/%s.ogg" % n): continue
		sons[n] = load("res://sons/%s.ogg" % n)
		if OS.has_feature("web"): AudioServer.register_stream_as_sample(sons[n])
	for k in 8: var a := AudioStreamPlayer.new(); a.playback_type = genre; add_child(a); voix2.append(a)
	for k in 14: var a := AudioStreamPlayer3D.new(); a.playback_type = genre; a.unit_size = 9.0; a.max_distance = 110.0; a.attenuation_filter_db = 0.0; add_child(a); voix3.append(a)
	for a: AudioStreamPlayer in m + [mer]: a.playback_type = genre; add_child(a)
	if ResourceLoader.exists("res://sons/mer.ogg"): var s: AudioStreamOggVorbis = load("res://sons/mer.ogg"); s.loop = true; mer.stream = s; mer.volume_db = -20.0; mer.play()

func jouer(nom: String, p: Variant = null, ton := 1.0, db := 0.0) -> void:
	if not sons.has(nom): return
	var t := Time.get_ticks_msec()
	if t - dernier.get(nom, -999) < 38: return
	dernier[nom] = t
	if p == null: var a := voix2[i2]; i2 = (i2 + 1) % voix2.size(); a.stream = sons[nom]; a.pitch_scale = ton; a.volume_db = db; a.play()
	else: var a := voix3[i3]; i3 = (i3 + 1) % voix3.size(); a.stream = sons[nom]; a.pitch_scale = ton; a.volume_db = db; a.position = p; a.play()

func musique(nom: String) -> void:
	if nom == piste: return
	piste = nom
	if OS.has_feature("web"): JavaScriptBridge.eval("window.musique && musique('%s')" % nom); return # décodée par le navigateur : aucune saccade
	var f := "res://sons/m_%s.ogg" % nom; mk = 1 - mk; var a: AudioStreamPlayer = m[mk]; var b: AudioStreamPlayer = m[1 - mk]
	var tw := create_tween(); tw.tween_property(b, "volume_db", -50.0, 1.4); tw.tween_callback(b.stop)
	if ResourceLoader.exists(f): var s: AudioStreamOggVorbis = load(f); s.loop = nom != "victoire"; a.stream = s; a.volume_db = -40.0; a.play(); create_tween().tween_property(a, "volume_db", -9.0, 1.2)

func basculer() -> void: muet = not muet; AudioServer.set_bus_mute(0, muet); if OS.has_feature("web"): JavaScriptBridge.eval("window.muet && muet(%s)" % str(muet).to_lower())
