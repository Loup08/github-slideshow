extends Node
# Joue tout seul et photographie : ... res://outils/partie.tscn -- DOSSIER scénario
var j: Jeu
var d := ""
func photo(n: String) -> void:
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(d + "/" + n + ".png"); print("photo ", n, " phase ", j.etat, " ips ", Engine.get_frames_per_second())
func images(n: int) -> void:
	for k in n: await get_tree().process_frame
func _ready() -> void:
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
	if sc.begins_with("perdu"):
		j._tomber_nuit(); j.monde.regler_jour(0.0); await images(10); process_mode = Node.PROCESS_MODE_ALWAYS; j.hud.basculer_pause(); await images(6); await photo("pause"); j.hud.basculer_pause(); await images(4); j._fin(false); await images(40); await photo("perdu")
	get_tree().quit()
