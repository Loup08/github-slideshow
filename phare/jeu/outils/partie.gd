extends Node
# Joue tout seul et photographie : ... res://outils/partie.tscn -- DOSSIER scénario
var j: Jeu
var d := ""
func photo(n: String) -> void:
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(d + "/" + n + ".png"); print("photo ", n, " phase ", j.etat, " ips ", Engine.get_frames_per_second(), " appels ", Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME), " triangles ", Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
func images(n: int) -> void:
	for k in n: await get_tree().process_frame
var oeil := Camera3D.new(); var cadrer := false
func _process(_dt: float) -> void: if cadrer: oeil.current = true
func cadre(p: Vector3, vers: Vector3, champ := 50.0) -> void: cadrer = true; p.y = maxf(p.y, j.monde.sol(p + Vector3.UP * 12.0, 0.0) + 0.9); oeil.fov = champ; oeil.look_at_from_position(p, vers); oeil.current = true; j.hud.visible = false
func _ready() -> void:
	process_priority = 100; oeil.far = 2400.0; add_child(oeil)
	d = OS.get_cmdline_user_args()[0]; var sc: String = OS.get_cmdline_user_args()[1]
	j = (load("res://principal.tscn") as PackedScene).instantiate(); j.demo = true; get_tree().root.add_child.call_deferred(j); await get_tree().process_frame; await get_tree().process_frame
	if sc.contains("doigt"): j.tactile = true
	while j.etat == Jeu.CHARGE: await get_tree().process_frame
	if sc.begins_with("affiche"): j.hud.visible = false; await images(30); await photo("affiche"); get_tree().quit(); return
	if sc.begins_with("titre"): await images(40); await photo("titre"); get_tree().quit(); return
	j.commencer(); if sc.contains("doigt"): j.tactile = true
	if sc.begins_with("jour"):
		await images(30); await photo("jour1")
		var f: Dictionary = j.filons[0]; j.joueur.placer(f.sol + Vector3(0, 0.4, 3.2), 0.0); j.joueur.tangage = -0.75; j.hud.set_meta("creuse", true); await images(26); await photo("jour2"); await images(60); await photo("jour3"); j.hud.set_meta("creuse", false)
		j.lumiere = 400; j.joueur.placer(Vector3(0, 13, 26), PI - 0.25); j.joueur.tangage = -0.2; await images(10); j.poser("fanal"); await images(6); j.joueur.lacet += 0.6; await images(3); j.poser("baril"); j.joueur.lacet += 0.5; await images(3); j.poser("rempart"); j.joueur.lacet -= 0.6; await images(30); await photo("jour4")
	if sc.begins_with("nuit"):
		j.lumiere = 400; j.nuit = 4; j._preparer_vague(); j.joueur.placer(Vector3(2, 15, 22), PI); j.joueur.tangage = -0.16; await images(4); j.poser("fanal"); j._tomber_nuit(); j.monde.regler_jour(0.0)
		for k in 14: var t: String = ["noye", "noye", "rapide", "brute", "mage"][k % 5]; j.horde.creer(t, Vector3(-9 + (k % 7) * 3.0, 0, 33 + (k / 7) * 4.0), true)
		await images(50); await photo("nuit1"); j.hud.set_meta("feu", true); await images(25); await photo("nuit2"); await images(12); await photo("nuit3"); j.explosion(j.horde.liste[0].pos if j.horde.liste else Vector3(0, 10, 32), 5.2, 95.0); await images(3); await photo("nuit4"); await images(4); await photo("nuit5"); j.projecteur(); await images(25); await photo("nuit6")
	if sc.begins_with("tir"):
		j.joueur.placer(Vector3(2, 15, 22), PI); await images(6); j.hud.set_meta("feu", true); j._tomber_nuit(); await images(24); await photo("tir1"); j.joueur.lacet += 0.8; j.joueur.tangage = 0.2; await images(14); await photo("tir2"); j.joueur.tangage = -0.7; await images(10); await photo("tir3"); j.hud.set_meta("feu", false); j.hud.set_meta("marche", Vector2(0, -1)); await images(34); await photo("tir4")
	if sc.begins_with("boss"):
		j.nuit = 5; j._preparer_vague(); j.joueur.placer(Vector3(3, 6, 40), PI); j._tomber_nuit(); j.monde.regler_jour(0.0); j._sortir({"type": "capitaine", "plage": 0}); await images(18); await photo("boss1"); await images(80); await photo("boss2"); j._offrir(); await images(20); await photo("choix"); j._fin(true); await images(40); await photo("fin")
	if sc.begins_with("grotte"):
		j.monde.regler_jour(0.9); j.joueur.placer(Vector3(9, 7.6, -40.4), PI * 0.5); j.joueur.tangage = -0.1; await images(30); await photo("grotte1")
		j.joueur.placer(Vector3(-1.2, 4.6, -38.5), PI * 0.5 - 0.25); j.joueur.tangage = -0.12; await images(40); await photo("grotte2"); j.joueur.placer(Vector3(-5, 3, -33.5), 0.1); await images(30); await photo("grotte3")
		j.monde.regler_jour(0.0); j.cible_jour = 0.0; j.joueur.placer(Vector3(-4, 21, -18), 0.12); j.joueur.tangage = -0.35; await images(30); await photo("grotte4")
	if sc.begins_with("tour"):
		var t: Dictionary = j.tours.tours[0]; var s: Vector3 = t.c + t.vers * 9.0 + Vector3(0, 0, -6); s.y = j.monde.sol(s + Vector3.UP * 20.0, 0.0) + 0.3; j.joueur.placer(s, atan2(-(t.c.x - s.x), -(t.c.z - s.z))); j.joueur.tangage = -0.02; await images(40); await photo("tour1")
		j._tomber_nuit(); j.monde.regler_jour(0.25)
		for k in 7: j.horde.creer(["noye", "rapide"][k % 2], t.c + t.vers * (3.0 + k * 0.6) + Vector3(0, 0, -2 + k * 0.7), true)
		await images(24); j.explosion(t.c + Vector3(0, 1, 0) - t.vers * 1.5, 5.2, 95.0); await images(10); await photo("tour2"); await images(12); await photo("tour3"); await images(45); await photo("tour4"); j.horde.vider(); j.vague.clear(); for k in 95: j.tours.avancer(0.1)
		j.tours.relever(); await images(34); await photo("tour5"); await images(80); await photo("tour6")
	if sc.begins_with("colosse"):
		j.nuit = 3; j._preparer_vague(); j.vague = [{"t": 9999.0, "type": "noye", "plage": 0}] as Array[Dictionary]; j.hud.t_annonce = 0.0; j._tomber_nuit(); j.hud.t_annonce = 0.0; j.monde.regler_jour(0.12); j.cible_jour = 0.12; var e := j.horde.creer("colosse", Vector3(-10, 12, 24)); e.etat = Horde.MARCHE; j.foule.jouer(e.ligne, "walking_a", 0.0); j.t_phase = -99.0
		for k in 28: await images(1); j.joueur.placer(e.pos + Vector3(7, 0.6, 5.5), 0.92); j.joueur.tangage = 0.12; j.cible_phare = e.pos
		await photo("colosse1"); j.horde.blesser(e, 200.0, Vector3.ZERO, "boum"); await images(8); await photo("colosse2"); e.etat = Horde.FRAPPE; e.t = 0.0; e.fait = false; j.foule.jouer(e.ligne, "2h_melee_attack_chop", 0.12, false, 0.75); await images(17); await photo("colosse3"); await images(6); await photo("colosse4")
		j.horde.blesser(e, 9999.0, Vector3.ZERO, "boum"); await images(14); await photo("colosse5"); await images(24); await photo("colosse6")
	if sc.begins_with("camp"):
		j.monde.regler_jour(0.12); j.t_phase = 20.0; j.joueur.placer(j.camp.place_assise() + Vector3.UP * 0.3, 0.6); j.joueur.tangage = -0.2; await images(100); await photo("camp1"); j.joueur.lacet = 2.4; await images(20); await photo("camp2"); j.monde.regler_jour(1.0); j.joueur.placer(Vector3(3, 20.3, 12), PI + 0.4); await images(30); await photo("camp3"); j.joueur.velocity = Vector3(0, 0, 6); j.hud.set_meta("marche", Vector2(0, -1)); await images(40); await photo("camp4")
	if sc.begins_with("studio1"): # le colosse, de près
		j.nuit = 3; j._preparer_vague(); j.vague = [{"t": 9999.0, "type": "noye", "plage": 0}] as Array[Dictionary]; j._tomber_nuit(); j.t_phase = -99.0; j.monde.regler_jour(0.62); j.cible_jour = 0.62; j.joueur.placer(Vector3(5, 20.3, 9)); var e := j.horde.creer("colosse", Vector3(2, 12, 30)); e.etat = Horde.MARCHE; j.foule.jouer(e.ligne, "walking_a", 0.0)
		await images(16); var f := Vector3(sin(e.cap), 0, cos(e.cap)); cadre(e.pos + f * 7.5 + Vector3(-3.5, 1.0, 0), e.pos + Vector3.UP * 3.0); await images(2); await photo("s1"); j.monde.regler_jour(0.0); j.cible_jour = 0.0; await images(2); await photo("s2"); j.horde.blesser(e, 230.0, Vector3.ZERO, "boum"); await images(5); await photo("s3")
		var t: Dictionary = j.tours.tours[0]; j.monde.regler_jour(1.0); j.cible_jour = 1.0; cadre(t.c + t.vers * 4.0 + Vector3(0, 3.0, -2.5), t.c + Vector3.UP * 3.0); await images(2); await photo("s4")
	if sc.begins_with("studio2"): # le feu, Braise, l'écharpe
		j.t_phase = 30.0; j.monde.regler_jour(0.18); j.cible_jour = 0.18; j.joueur.placer(j.camp.place_assise() + Vector3.UP * 0.3, 0.6); await images(40); var c := j.camp.global_position; cadre(c + Vector3(3.2, 1.7, 2.6), c + Vector3(-0.5, 0.7, 0.3)); await photo("t1"); cadre(j.braise.global_position + Vector3(0.9, 0.35, 0.9), j.braise.global_position, 40.0); await photo("t2")
		j.monde.regler_jour(1.0); j.cible_jour = 1.0; j.filons.clear(); j.joueur.placer(Vector3(4, 20.3, 12), PI + 0.4); j.hud.set_meta("marche", Vector2(0, -1)); await images(14); var o := j.joueur.global_position; var d := j.joueur.velocity.normalized(); cadre(o + d * 3.0 + d.cross(Vector3.UP) * 2.6 + Vector3.UP * 1.5, o + d * 0.9 + Vector3.UP); await images(2); await photo("t3"); o = j.joueur.global_position; cadre(o - d * 2.4 + d.cross(Vector3.UP) * 1.4 + Vector3.UP * 1.9, o + d * 1.0 + Vector3.UP * 1.1); await images(2); await photo("t4")
		j.hud.set_meta("marche", Vector2.ZERO); j._offrir(); cadrer = false; j.hud.visible = true; await images(45); await photo("t5"); j.prendre(0); await images(10); await photo("t6")
	if sc.begins_with("echarpe"):
		j.filons.clear(); j.joueur.placer(Vector3(-4, 20.3, -9), PI * 0.5); await images(50); var o := j.joueur.global_position; cadre(o + Vector3(1.6, 1.5, 2.4), o + Vector3.UP); await images(2); await photo("e1"); j.hud.set_meta("marche", Vector2(0, -1)); await images(40)
		for k in 3: o = j.joueur.global_position; cadre(o + Vector3(1.7, 1.6, 2.2), o + Vector3.UP); await images(1); await photo("e%d" % (k + 2)); await images(9)
	if sc.begins_with("perdu"):
		j._tomber_nuit(); j.monde.regler_jour(0.0); await images(10); process_mode = Node.PROCESS_MODE_ALWAYS; j.hud.basculer_pause(); await images(6); await photo("pause"); j.hud.basculer_pause(); await images(4); j._fin(false); await images(40); await photo("perdu")
	get_tree().quit()
