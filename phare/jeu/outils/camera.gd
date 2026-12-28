extends Node
# Mesure la caméra image par image : ... --headless --fixed-fps N res://outils/camera.tscn -- trajet
# Affiche les à-coups : écart entre le pas d'une image et la moyenne de ses voisins.
var j: Jeu
var l: Array = []
var actif := false
func _init() -> void: process_priority = 200
func _process(_d: float) -> void:
	if actif: l.append([j.joueur.cam.global_position, j.joueur.global_position, j.joueur.dist, j.joueur.hausse, j.joueur.cam.fov])
func _ready() -> void:
	j = (load("res://principal.tscn") as PackedScene).instantiate(); j.demo = true; get_tree().root.add_child.call_deferred(j); await get_tree().process_frame; await get_tree().process_frame
	while j.etat == Jeu.CHARGE: await get_tree().process_frame
	seed(3); j.commencer(); j.filons.clear()
	var lieux := {"plateau": [Vector3(-4, 20.3, -9), PI * 0.5], "sentier": [Vector3(0, 20.2, 14), PI], "montee": [Vector3(1, 4, 44), 0.0], "grotte": [Vector3(9, 7.6, -40.4), PI * 0.5], "foret": [Vector3(-22, 15, 8), PI * 0.8]}
	for n: String in lieux:
		var p: Vector3 = lieux[n][0]; p.y = maxf(p.y, 0.0) if n == "grotte" else j.monde.sol(Vector3(p.x, 34, p.z), 0.0) + 0.1; j.joueur.placer(p, lieux[n][1]); j.hud.set_meta("marche", Vector2.ZERO)
		for k in 30: await get_tree().process_frame
		j.hud.set_meta("marche", Vector2(0, -1)); l.clear(); actif = true
		while l.size() < 240 and l.size() * get_process_delta_time() < 5.0: await get_tree().process_frame
		actif = false; var pire := 0.0; var somme := 0.0; var sd := 0; var pd := 0.0; var n2 := 0
		for i in range(1, l.size() - 1):
			var a: Vector3 = l[i + 1][0] - l[i][0]; var b: Vector3 = l[i][0] - l[i - 1][0]; var e := (a - b).length(); somme += e; n2 += 1; pire = maxf(pire, e); pd = maxf(pd, absf(l[i + 1][2] - l[i][2]))
			if (l[i + 1][2] - l[i][2]) * (l[i][2] - l[i - 1][2]) < -0.0004: sd += 1
		print("CAM %-8s à-coup moyen %.1f cm, pire %.0f cm, saut de recul max %.2f m, va-et-vient %d / %d images" % [n, somme / n2 * 100.0, pire * 100.0, pd, sd, n2])
	get_tree().quit()
