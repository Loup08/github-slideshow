class_name Horde extends Node3D
# Les noyés : ils sortent de la mer, suivent les chemins de Recast et viennent éteindre le phare.

enum {SORT, MARCHE, FRAPPE, RECUL}
const TYPES := {
	"noye": {"pv": 30.0, "vit": 2.7, "deg": 5.0, "ech": 1.0, "ray": 0.45, "gain": 2, "marche": "walking_d_skeletons", "coup": "1h_melee_attack_chop", "pas": 1.7},
	"rapide": {"pv": 22.0, "vit": 5.0, "deg": 6.0, "ech": 0.95, "ray": 0.42, "gain": 2, "marche": "running_b", "coup": "dualwield_melee_attack_slice", "pas": 4.2},
	"brute": {"pv": 150.0, "vit": 1.9, "deg": 18.0, "ech": 1.4, "ray": 0.75, "gain": 6, "marche": "walking_a", "coup": "2h_melee_attack_chop", "pas": 2.1},
	"mage": {"pv": 42.0, "vit": 2.4, "deg": 9.0, "ech": 1.0, "ray": 0.45, "gain": 4, "marche": "walking_a", "coup": "spellcast_shoot", "pas": 1.6},
	"colosse": {"pv": 640.0, "vit": 1.55, "deg": 30.0, "ech": 3.3, "ray": 1.55, "gain": 34, "marche": "walking_a", "coup": "2h_melee_attack_chop", "pas": 5.2, "geant": true},
	"capitaine": {"geant": true, "pv": 1700.0, "vit": 2.3, "deg": 34.0, "ech": 2.7, "ray": 1.5, "gain": 60, "marche": "walking_a", "coup": "2h_melee_attack_chop", "pas": 4.0},
}

class Ennemi:
	var type: String; var d: Dictionary; var maille: String
	var pos: Vector3; var vy := 0.0; var recul := Vector3.ZERO; var cap := 0.0; var h := 1.75
	var pv := 1.0; var pvmax := 1.0; var ligne := -1
	var etat := 0; var t := 0.0; var fait := false; var colere := 0.0
	var chemin := PackedVector3Array(); var ic := 0; var t_chemin := 0.0; var atteint := true
	var repere := Vector3.ZERO; var t_fixe := 0.0
	var eclair := 0.0; var lent := 0.0; var brule := 0.0; var bloque := 0.0; var t_pioche := 0.0; var angle := 0.0; var t_pouvoir := 5.0
	var cible: Variant = null; var mort := false

var jeu: Jeu
var liste: Array[Ennemi] = []
var boules: Array[Dictionary] = [] # projectiles des mages
var niveau := 1.0
var capitaine: Ennemi
var _k := 0

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	for n: String in ["noye", "rapide", "brute", "mage"]: jeu.foule.type(n, 40 if n == "noye" else 24, {"mouille": 1.0})
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/colosse.gdshader"); m.set_shader_parameter("os_tex", jeu.foule.tex); m.set_shader_parameter("pierre", load("res://textures/colosse.png")); m.set_shader_parameter("relief", load("res://textures/colosse_n.png")); jeu.foule.type("colosse", 5, {"matiere": m})

func creer(type: String, p: Vector3, terre := false) -> Ennemi:
	var l := jeu.foule.ozz.ajouter()
	if l < 0: return null
	var e := Ennemi.new(); e.type = type; e.d = TYPES[type]; e.maille = "brute" if type == "capitaine" else type; e.ligne = l; e.pvmax = e.d.pv * niveau; e.pv = e.pvmax; e.h = 1.75 * e.d.ech
	e.pos = p; var y := jeu.monde.sol(p + Vector3.UP * 3.0, 3.0, 30.0); e.pos.y = y if y > -50.0 else -1.5
	e.cap = atan2(-p.x, -p.z); e.angle = randf_range(-0.5, 0.5); e.t_chemin = randf() * 0.3; e.t_pioche = 1.0
	jeu.foule.jouer(l, "spawn_ground_skeletons" if not e.d.has("geant") else "skeletons_awaken_floor", 0.0, false, 1.25)
	jeu.effets.jouer("terre" if terre or e.pos.y > 0.4 else "eau", Vector3(p.x, maxf(e.pos.y, 0.05), p.z), e.d.ech)
	liste.append(e); return e

func vivants() -> int: return liste.size()

# ------------------------------------------------------------------ dégâts
func touche(a: Vector3, b: Vector3, marge := 0.12) -> Dictionary: # le premier ennemi sur le segment a→b
	var mieux := {}; var td := INF
	for e in liste:
		if e.etat == SORT and e.t < 0.5: continue
		var r: float = e.d.ray + marge; var ab := b - a; var l2 := ab.length_squared()
		var c := e.pos + Vector3.UP * e.h * 0.5
		if l2 < 0.0001 or (c - a).length_squared() > pow(sqrt(l2) + e.h, 2): continue
		for f: float in [0.28, 0.55, 0.86]: # jambes, torse, tête
			var s := e.pos + Vector3.UP * e.h * f; var t := clampf((s - a).dot(ab) / l2, 0.0, 1.0); var p := a + ab * t
			var rr: float = r * (0.95 if f > 0.8 else 1.0)
			if p.distance_squared_to(s) < rr * rr and t < td: td = t; mieux = {"e": e, "p": p - ab.normalized() * r * 0.6, "tete": f > 0.8}
	return mieux

func blesser(e: Ennemi, q: float, elan := Vector3.ZERO, source := "tir") -> void:
	if e.mort: return
	if e.type == "capitaine" and source == "boum": q *= 0.7
	if e.type == "colosse": q *= {"tir": 0.55, "fanal": 0.55, "braise": 0.55, "faisceau": 0.6, "boum": 1.7, "pioche": 1.7, "bloc": 2.0}.get(source, 1.0); _ebrecher(e, q)
	e.pv -= q; e.eclair = 1.0 if source != "faisceau" else maxf(e.eclair, 0.35)
	if source == "tir" or source == "pioche": e.colere = 4.0
	if e.d.has("geant") and e.type != "capitaine": pass
	elif e.type != "capitaine" and e.type != "brute": e.recul += elan * 0.35
	elif source == "boum": e.recul += elan * 0.12
	if e.pv <= 0.0: tuer(e, elan, source)
	elif q > e.pvmax * 0.3 and e.etat == MARCHE and not e.d.has("geant"): e.etat = RECUL; e.t = 0.0; jeu.foule.jouer(e.ligne, "hit_a" if randf() < 0.5 else "hit_b", 0.05, false, 1.4)

func _ebrecher(e: Ennemi, q: float) -> void: # des pans de pierre se détachent
	var a := 1.0 - e.pv / e.pvmax; var b := 1.0 - (e.pv - q) / e.pvmax
	for s: float in [0.2, 0.32, 0.44, 0.56, 0.68]:
		if a <= s and b > s: jeu.debris.pan(transfo(e), int(roundf((s - 0.2) / 0.12)), e.ligne); jeu.son.jouer("casse", e.pos, 0.6, 2.0); jeu.debris.gravats(e.pos + Vector3.UP * 3.5, 1.6)

func tuer(e: Ennemi, elan: Vector3, source: String) -> void:
	e.mort = true; var t := transfo(e); jeu.debris.eclater(e.maille, t, elan.limit_length(14.0 if e.type != "colosse" else 3.0)); jeu.effets.jouer("mort", e.pos + Vector3.UP * e.h * 0.5, e.d.ech)
	jeu.son.jouer("os", e.pos, randf_range(0.85, 1.15)); jeu.tue(e, source)
	if e.type == "colosse":
		jeu.son.jouer("boum", e.pos, 0.6, 4.0); jeu.secousse(e.pos, 1.0); jeu.effets.eclair(e.pos + Vector3.UP * 3.0, Color(0.3, 1.0, 0.9), 7.0, 0.8, 16.0)
		for k in 3: jeu.debris.gravats(e.pos + Vector3.UP * (0.6 + k * 1.6), 2.4)
	if e == capitaine: capitaine = null; jeu.explosion(e.pos + Vector3.UP * 2.0, 6.0, 0.0, false)

func souffle(p: Vector3, r: float, q: float, source := "boum") -> int:
	var n := 0
	for e: Ennemi in liste.duplicate():
		var d := e.pos + Vector3.UP * e.h * 0.4 - p; var l := maxf(d.length() - e.d.ray, 0.0)
		if l < r: n += 1; blesser(e, q * (1.0 - 0.6 * l / r), (d.normalized() + Vector3.UP * 0.8) * 13.0 * (1.0 - 0.5 * l / r), source)
	return n

func vider() -> void:
	for e in liste: jeu.foule.ozz.retirer(e.ligne)
	liste.clear(); boules.clear(); capitaine = null

# ------------------------------------------------------------------ vie
func transfo(e: Ennemi) -> Transform3D: return Transform3D(Basis(Vector3.UP, e.cap).scaled(Vector3.ONE * e.d.ech), e.pos)

func _choisir(e: Ennemi) -> void: # phare, gardien ou fanal ?
	var j := jeu.joueur; e.cible = null
	if j.vivant:
		var dj := e.pos.distance_to(j.global_position); var portee := 6.5 if e.type != "rapide" else 11.0
		if dj < portee or (e.colere > 0.0 and dj < 18.0): e.cible = j
	for f: Dictionary in jeu.fanaux:
		if e.pos.distance_to(f.pos) < 3.6 and (e.cible == null or randf() < 0.5): e.cible = f

func _but(e: Ennemi) -> Vector3:
	if e.cible is Joueur: return (e.cible as Joueur).global_position
	if e.cible is Dictionary: return e.cible.pos
	var a := atan2(e.pos.z, e.pos.x) + e.angle; return Vector3(cos(a) * 6.3, Jeu.SOMMET, sin(a) * 6.3)

func _portee(e: Ennemi) -> float:
	if e.type == "mage": return 17.0
	return e.d.ray + (1.0 if not e.d.has("geant") else 2.6) + (0.4 if not e.cible is Dictionary else 0.8)

func avancer(dt: float) -> void:
	_k += 1
	for e in liste:
		e.t += dt; e.eclair = maxf(0.0, e.eclair - dt * 7.0); e.colere -= dt; e.lent = maxf(0.0, e.lent - dt * 1.5); e.recul = e.recul.lerp(Vector3.ZERO, 1.0 - exp(-6.0 * dt))
		if e.brule > 0.0: e.brule -= dt
		var v := Vector3.ZERO
		match e.etat:
			SORT:
				if e.t > 1.35 * (1.6 if e.d.has("geant") else 1.0): e.etat = MARCHE; e.t = 0.0; jeu.foule.jouer(e.ligne, e.d.marche, 0.3, true, e.d.vit / e.d.pas)
			RECUL:
				if e.t > 0.45: e.etat = MARCHE; jeu.foule.jouer(e.ligne, e.d.marche, 0.15, true, e.d.vit / e.d.pas)
			FRAPPE: _frapper(e, dt)
			MARCHE: v = _marcher(e, dt)
		_bouger(e, v, dt)
	_ecarter()
	_boules(dt)
	for i in range(liste.size() - 1, -1, -1):
		if liste[i].mort: jeu.foule.ozz.retirer(liste[i].ligne); liste.remove_at(i)

func _marcher(e: Ennemi, dt: float) -> Vector3:
	e.t_chemin -= dt; e.t_pioche -= dt
	if e.t_chemin <= 0.0:
		_choisir(e); var but := _but(e); e.t_chemin = randf_range(0.6, 1.0) if e.cible else randf_range(1.1, 1.8)
		e.chemin = jeu.nav.chemin(e.pos, but); e.ic = 1; e.atteint = e.chemin.size() > 0 and Vector2(e.chemin[-1].x - but.x, e.chemin[-1].z - but.z).length() < 2.6 and absf(e.chemin[-1].y - but.y) < 4.0
	var b := _but(e); var ecart := b - e.pos; var plat := Vector2(ecart.x, ecart.z).length()
	# À portée : on frappe.
	var centre := e.cible == null
	var pres := Vector2(e.pos.x, e.pos.z).length() < 6.4 + _portee(e) and absf(e.pos.y - Jeu.SOMMET) < 5.0 if centre else plat < _portee(e) and absf(ecart.y) < 2.6 + e.h * 0.3
	if e.type == "mage": pres = (Vector2(e.pos.x, e.pos.z).length() < 19.0 if centre else plat < 16.0) and not jeu.monde.rayon(e.pos + Vector3.UP * 1.5, (Vector3(e.pos.x, 0, e.pos.z).normalized() * 5.2 + Vector3.UP * (Jeu.SOMMET + 5.0)) if centre else b + Vector3.UP * 1.2)
	if e.type == "capitaine":
		e.t_pouvoir -= dt
		if e.t_pouvoir <= 0.0: e.t_pouvoir = randf_range(9.0, 13.0); e.etat = FRAPPE; e.t = 0.0; e.fait = false; e.set_meta("appel", true); jeu.foule.jouer(e.ligne, "taunt", 0.2, false, 1.2); jeu.son.jouer("rugit", e.pos); return Vector3.ZERO
	if pres:
		e.etat = FRAPPE; e.t = 0.0; e.fait = false; e.angle = randf_range(-0.3, 0.3)
		jeu.foule.jouer(e.ligne, e.d.coup, 0.12, false, 1.25 if not e.d.has("geant") else 0.75); return Vector3.ZERO
	# Le long du chemin, sinon tout droit en creusant ou en comblant.
	var vers := ecart
	if e.atteint or e.chemin.size() > e.ic + 1:
		while e.ic < e.chemin.size() and Vector2(e.chemin[e.ic].x - e.pos.x, e.chemin[e.ic].z - e.pos.z).length() < 0.7: e.ic += 1
		if e.ic < e.chemin.size(): vers = e.chemin[e.ic] - e.pos
		elif not e.atteint: _percer(e, ecart)
	else: _percer(e, ecart)
	vers.y = 0.0; var dir := vers.normalized()
	var vit: float = e.d.vit * (1.0 - 0.55 * minf(e.lent, 1.0)); jeu.foule.ozz.jouer(e.ligne, jeu.foule.clips[e.d.marche], 0.2, true, vit / e.d.pas)
	e.cap = rotate_toward(e.cap, atan2(dir.x, dir.z), dt * 6.0); return dir * vit

func _percer(e: Ennemi, ecart: Vector3) -> void: # aucun chemin : à coups d'os dans la terre
	if e.t_pioche > 0.0: return
	e.t_pioche = 0.9 if e.type != "brute" and not e.d.has("geant") else 0.45
	var d := Vector3(ecart.x, 0, ecart.z).normalized(); var p := e.pos + d * 1.4; var y := jeu.monde.sol(p + Vector3.UP * 6.0, 0.0, 14.0); var monte := ecart.y > 1.5
	if y > e.pos.y + 0.7 or e.bloque > 0.4: jeu.creuser(e.pos + d * 1.5 + Vector3.UP * (1.35 if monte else 1.0), 1.45)
	elif y < e.pos.y - 1.6 and ecart.y > -3.0: jeu.monde.remblayer(Vector3(p.x, maxf(y, e.pos.y - 3.0) + 0.4, p.z), 1.5)
	jeu.foule.jouer_haut(e.ligne, "1h_melee_attack_chop", false, 1.6)

func _bouger(e: Ennemi, v: Vector3, dt: float) -> void:
	v += e.recul; var np := e.pos + v * dt
	var y := jeu.monde.sol(Vector3(np.x, e.pos.y, np.z), 1.7, 30.0)
	if y == -INF: y = -1.6
	if y > e.pos.y + 1.15 and e.etat != SORT: e.bloque += dt; np.x = e.pos.x; np.z = e.pos.z; y = e.pos.y # une paroi
	else: e.bloque = maxf(0.0, e.bloque - dt * 0.5)
	if e.bloque > 0.8: e.atteint = false; e.chemin = PackedVector3Array(); _percer(e, _but(e) - e.pos)
	if y < e.pos.y - 0.25: e.vy -= 18.0 * dt; np.y = maxf(y, e.pos.y + e.vy * dt)
	else: e.vy = 0.0; np.y = lerpf(e.pos.y, y, 1.0 - exp(-14.0 * dt))
	np.y = maxf(np.y, -1.7); e.pos = np
	# Garde-fou : au fond d'un trou sans issue, on remonte à la surface, un peu plus près du phare.
	if e.etat != MARCHE or e.pos.distance_squared_to(e.repere) > 4.0: e.repere = e.pos; e.t_fixe = 0.0; return
	e.t_fixe += dt
	if e.t_fixe > 5.0:
		var but := _but(e); var d := Vector3(but.x - e.pos.x, 0, but.z - e.pos.z).normalized(); var p := e.pos + d * 2.4; var h := jeu.monde.sol(Vector3(p.x, 34.0, p.z), 0.0, 40.0)
		jeu.debris.gravats(e.pos, 1.0)
		e.pos = Vector3(p.x, maxf(h, -1.6), p.z); e.vy = 0.0; e.repere = e.pos; e.t_fixe = 0.0; e.bloque = 0.0; e.t_chemin = 0.0

func _ecarter() -> void:
	for i in liste.size():
		var a := liste[i]
		for k in range(i + 1, liste.size()):
			var b := liste[k]; var dx := b.pos.x - a.pos.x; var dz := b.pos.z - a.pos.z; var r: float = a.d.ray + b.d.ray + 0.1; var d2 := dx * dx + dz * dz
			if d2 < r * r and d2 > 0.0001 and absf(a.pos.y - b.pos.y) < 1.8:
				var d := sqrt(d2); var f := (r - d) * 0.3 / d; var pa: float = b.d.ray / (a.d.ray + b.d.ray); a.pos.x -= dx * f * pa; a.pos.z -= dz * f * pa; b.pos.x += dx * f * (1.0 - pa); b.pos.z += dz * f * (1.0 - pa)
		var l := Vector2(a.pos.x, a.pos.z).length()
		if l < 5.2 + a.d.ray and a.pos.y > Jeu.SOMMET - 2.0 and l > 0.1: a.pos.x *= (5.2 + a.d.ray) / l; a.pos.z *= (5.2 + a.d.ray) / l

func _frapper(e: Ennemi, dt: float) -> void:
	var b := _but(e) if e.cible else Vector3(0, Jeu.SOMMET, 0); var v := b - e.pos; e.cap = rotate_toward(e.cap, atan2(v.x, v.z), dt * 7.0)
	var appel := e.has_meta("appel"); var instant := 0.42 if not e.d.has("geant") else (0.9 if appel else 1.05)
	if not e.fait and e.t > instant:
		e.fait = true
		if appel:
			e.remove_meta("appel")
			for i in 4: var a := TAU * i / 4.0 + randf(); jeu.horde_plus("noye" if i % 2 else "rapide", e.pos + Vector3(cos(a), 0, sin(a)) * 4.0)
		elif e.type == "mage":
			var o := e.pos + Vector3.UP * 1.6; var but := b + Vector3.UP * (1.1 if e.cible else 5.0); boules.append({"p": o, "v": (but - o).normalized() * 13.0, "deg": e.d.deg * niveau, "t": 0.0, "suit": e.cible is Joueur}); jeu.son.jouer("sort", e.pos)
		elif e.d.has("geant"):
			var p := e.pos + Vector3(sin(e.cap), 0, cos(e.cap)) * 3.2; jeu.effets.jouer("choc", p, 1.4); jeu.secousse(p, 0.9); jeu.son.jouer("boum", p, 0.7); jeu.creuser(p + Vector3.UP * 0.6, 2.2); jeu.debris.gravats(p, 2.0); jeu.tours.souffle(p, 2.5)
			if jeu.joueur.global_position.distance_to(p) < 4.6: jeu.joueur.blesser(e.d.deg, p, 9.0)
			if e.cible == null: jeu.frappe_phare(e.d.deg * 0.45, e.pos)
			for f: Dictionary in jeu.fanaux.duplicate():
				if f.pos.distance_to(p) < 4.6: jeu.frappe_fanal(f, 80.0)
		elif e.cible is Joueur:
			if e.pos.distance_to(b) < _portee(e) + 0.7: jeu.joueur.blesser(e.d.deg * minf(niveau, 1.8), e.pos, 4.0 if e.type != "brute" else 10.0)
		elif e.cible is Dictionary: jeu.frappe_fanal(e.cible, e.d.deg)
		else: jeu.frappe_phare(e.d.deg * 0.3, e.pos)
	if e.t > (1.0 if not e.d.has("geant") else 2.0) + (0.9 if e.type == "mage" else 0.0): e.etat = MARCHE; e.t_chemin = minf(e.t_chemin, 0.1); jeu.foule.jouer(e.ligne, e.d.marche, 0.2, true, e.d.vit / e.d.pas)

func _boules(dt: float) -> void:
	for i in range(boules.size() - 1, -1, -1):
		var b := boules[i]; b.t += dt; var j := jeu.joueur
		if b.suit and j.vivant: b.v = b.v.lerp((j.global_position + Vector3.UP - b.p).normalized() * 13.0, dt * 1.1)
		var np: Vector3 = b.p + b.v * dt; var fini: bool = b.t > 5.0
		if j.vivant and np.distance_to(j.global_position + Vector3.UP) < 0.9: j.blesser(b.deg, b.p, 4.0); fini = true
		var r := jeu.monde.rayon(b.p, np) if not fini else {}
		if r:
			fini = true; np = r.position
			if Vector2(np.x, np.z).length() < 6.0 and np.y > Jeu.SOMMET: jeu.frappe_phare(b.deg * 0.22, np)
			else:
				for f: Dictionary in jeu.fanaux.duplicate():
					if f.pos.distance_to(np) < 1.8: jeu.frappe_fanal(f, b.deg)
		b.p = np
		if fini: jeu.effets.jouer("impact_mage", np); boules.remove_at(i)

func dessiner(cam: Vector3) -> void:
	for e in liste:
		var d := e.pos.distance_squared_to(cam); jeu.foule.ozz.regler_pas(e.ligne, 1 if d < 600.0 else (2 if d < 2000.0 else 3))
		jeu.foule.dessiner(e.maille, transfo(e), e.ligne, e.eclair, clampf(e.brule * 2.0, 0.0, 1.0), 1.0 - e.pv / e.pvmax)
