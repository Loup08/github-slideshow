class_name Joueur extends CharacterBody3D
# Le gardien du phare : course, saut, fusil à lumière, pioche.

var jeu: Jeu
var cam := Camera3D.new()
var lacet := 0.0
var tangage := -0.12
var pv := 100.0
var vivant := true
var t_mort := 0.0
var invincible := 0.0
var ligne := -1
var corps := MeshInstance3D.new()
var fusil: Node3D
var pioche: Node3D
var lanterne := OmniLight3D.new()
var cap := 0.0
var t_tir := 0.0
var t_combat := 0.0 # encore en position de tir
var t_creuse := 0.0
var recul := 0.0
var secousse := 0.0
var elan := Vector3.ZERO
var anim := ""
var en_air := 0.0
var dist := 5.2
var hausse := 0.0 # la caméra prend de la hauteur quand la pente la pousse dans le dos
var ecran_rouge := 0.0
var outil := "fusil"
var cible_visee := Vector3.ZERO
var t_soin := 0.0
var _pas := 0.0
var assis := 0.0 # au coin du feu
var t_calme := 0.0
var echarpe := Echarpe.new()
var _avant := Vector3.ZERO # positions des deux derniers pas de physique
var _apres := Vector3.ZERO
var lisse := Vector3.ZERO # position affichée, fluide à toutes les cadences
var _y := 0.0
var _cote := 1.0
var _tenu := 0.0

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	collision_layer = 2; collision_mask = 1 | 8; floor_max_angle = deg_to_rad(54); floor_snap_length = 0.5; safe_margin = 0.03
	var s := CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = 0.38; c.height = 1.65; s.shape = c; s.position.y = 0.83; add_child(s)
	ligne = jeu.foule.ozz.ajouter(); jeu.foule.jouer(ligne, "idle", 0.0); 
	corps.mesh = load("res://persos/gardien.res"); corps.material_override = jeu.foule.matiere(load("res://persos/gardien.png"), {"seul": true, "ligne_seule": float(ligne)}); add_child(corps)
	fusil = (load("res://modeles/fusil.glb") as PackedScene).instantiate(); add_child(fusil); pioche = (load("res://modeles/pioche.glb") as PackedScene).instantiate(); add_child(pioche); pioche.visible = false
	jeu.monde._matieres(fusil); jeu.monde._matieres(pioche)
	lanterne.light_color = Color(1.0, 0.72, 0.42); lanterne.omni_range = 11.0; lanterne.omni_attenuation = 1.1; lanterne.position = Vector3(0, 1.9, 0); add_child(lanterne)
	add_child(echarpe)
	cam.fov = 66; cam.near = 0.08; cam.far = 2400; cam.top_level = true; add_child(cam)

func placer(p: Vector3, vers := 0.0) -> void: global_position = p; _avant = p; _apres = p; _y = p.y; velocity = Vector3.ZERO; lacet = vers; cap = vers + PI; tangage = -0.12

func avant() -> Vector3: return -Basis.from_euler(Vector3(tangage, lacet, 0)).z
func tete() -> Vector3: return global_position + Vector3(0, 1.55, 0)

func blesser(q: float, de: Vector3, pousse := 4.0) -> void:
	if not vivant or invincible > 0.0: return
	pv -= q * jeu.stats.armure; invincible = 0.25; ecran_rouge = 1.0; secousse = maxf(secousse, 0.5); t_soin = 0.0; var d := global_position - de; d.y = 0; elan += d.normalized() * pousse + Vector3.UP * 2.0
	jeu.son.jouer("aie", global_position); jeu.hud.vibrer(40)
	if pv <= 0.0:
		pv = 0.0; vivant = false; t_mort = 4.0; anim = ""; jeu.foule.ozz.arreter_haut(ligne); jeu.foule.jouer(ligne, "death_a", 0.1, false); jeu.gardien_tombe()

func physique(dt: float, mv: Vector2, saut: bool) -> void:
	invincible -= dt; t_soin += dt; _avant = global_position
	if vivant and jeu.camp.pres(global_position): pv = minf(jeu.stats.pvmax, pv + 12.0 * dt)
	if vivant and t_soin > 5.0: pv = minf(jeu.stats.pvmax, pv + 7.0 * dt)
	if not vivant: mv = Vector2.ZERO
	var d := Basis(Vector3.UP, lacet) * Vector3(mv.x, 0, mv.y); var vit: float = jeu.stats.vitesse * (0.82 if t_combat > 0.0 else 1.0) * (0.55 if global_position.y < -0.35 else 1.0)
	var plat := Vector3(velocity.x, 0, velocity.z).lerp(d * vit, 1.0 - exp(-(11.0 if is_on_floor() else 4.0) * dt))
	velocity.x = plat.x; velocity.z = plat.z
	if is_on_floor():
		if en_air > 0.35: secousse = maxf(secousse, minf(0.3, en_air * 0.25)); jeu.debris.gravats(global_position, 0.4); jeu.son.jouer("pas", global_position)
		en_air = 0.0
		if saut and vivant: velocity.y = 8.2; en_air = 0.01; floor_snap_length = 0.0; jeu.son.jouer("saut", global_position)
	else: velocity.y -= 21.0 * dt; en_air += dt
	if velocity.y <= 0.0: floor_snap_length = 0.5
	velocity += elan; elan = Vector3.ZERO
	move_and_slide()
	for i in get_slide_collision_count():
		var c := get_slide_collision(i); var o := c.get_collider()
		if o is RigidBody3D: (o as RigidBody3D).apply_central_impulse(-c.get_normal() * 1.6)
	var l := Vector2(global_position.x, global_position.z)
	if l.length() > 73.0: l = l.limit_length(73.0); global_position.x = l.x; global_position.z = l.y
	if global_position.y < -1.35: global_position.y = -1.35; velocity.y = maxf(velocity.y, 0.0)
	_apres = global_position
	if is_on_floor() and mv.length() > 0.2:
		_pas += dt * vit
		if _pas > 2.6: _pas = 0.0; jeu.son.jouer("pas", global_position, randf_range(0.85, 1.15), -9.0)

func viser(tactile: bool) -> void: # le point visé, avec une aide à la visée au doigt
	var o := cam.global_position; var f := avant(); var depart := o + f * (dist + 0.6); var r := jeu.monde.rayon(depart, o + f * 120.0, 1 | 8); cible_visee = r.position if r else o + f * 90.0
	var h := jeu.horde.touche(depart, cible_visee, 0.25)
	if h: cible_visee = h.p; return
	var mieux := cos(deg_to_rad(7.5 if tactile else 1.6)); var portee := cible_visee.distance_to(o) + 3.0
	for e in jeu.horde.liste:
		var c := e.pos + Vector3.UP * e.h * 0.6; var v := c - o; var l := v.length()
		if l > minf(60.0, portee + 8.0) or l < dist: continue
		var k := v.dot(f) / l
		if k > mieux and not jeu.monde.rayon(tete(), c): mieux = k; cible_visee = c

func agir(dt: float, feu: bool, creuse: bool, tactile: bool) -> void:
	t_tir -= dt; t_combat -= dt; t_creuse -= dt; recul = maxf(0.0, recul - dt * 6.0)
	if not vivant: return
	viser(tactile)
	if creuse:
		outil = "pioche"; t_combat = 0.5
		if t_creuse <= 0.0: t_creuse = jeu.stats.pioche; jeu.foule.jouer_haut(ligne, "1h_melee_attack_chop", false, 1.05 / jeu.stats.pioche * 0.62); get_tree().create_timer(jeu.stats.pioche * 0.42).timeout.connect(_coup_de_pioche)
	elif feu:
		outil = "fusil"; t_combat = 1.1
		if t_tir <= 0.0 and t_creuse <= 0.0: _tirer()
	elif t_combat <= 0.0 and outil == "pioche" and t_creuse <= 0.0: outil = "fusil"

func _coup_de_pioche() -> void:
	if not vivant or not is_inside_tree(): return
	var o := cam.global_position; var f := avant(); var p := tete()
	for e: Horde.Ennemi in jeu.horde.liste.duplicate(): # la pioche cogne aussi
		var v := e.pos + Vector3.UP - p
		if v.length() < 2.6 + e.d.ray and v.normalized().dot(f) > 0.25: jeu.horde.blesser(e, 26.0 * jeu.stats.degats / 11.0, f * 12.0, "pioche"); jeu.effets.jouer("impact", e.pos + Vector3.UP * 1.2, 2.0); jeu.touche(false, e.pos + Vector3.UP * 1.4, 26.0)
	var r := jeu.monde.rayon(o + f * (dist - 0.3), o + f * (dist + 4.6))
	if r and not (r.collider is StaticBody3D):
		var c: Vector3 = r.position + f * 0.3 - Vector3(0, 0.12, 0)
		if jeu.creuser(c, jeu.stats.trou): secousse = maxf(secousse, 0.12); jeu.debris.gravats(r.position); jeu.son.jouer("pioche", r.position, randf_range(0.85, 1.15)); jeu.hud.vibrer(12)
		else: jeu.son.jouer("tinte", r.position); jeu.hud.info("Trop près du phare pour creuser." if Vector2(c.x, c.z).length() < 12.0 else "Rien à creuser ici.")
	elif r: jeu.effets.jouer("impact", r.position); jeu.son.jouer("tinte", r.position)

func _tirer() -> void:
	t_tir = jeu.stats.cadence; var b := bouche(); var n: int = jeu.stats.canons
	for i in n:
		var c := cible_visee; var e := 0.012 * b.distance_to(c)
		if n > 1: c += cam.global_basis.x * (i - (n - 1) * 0.5) * 0.045 * b.distance_to(c)
		jeu.effets.tirer(b, c + Vector3(randf_range(-e, e), randf_range(-e, e), randf_range(-e, e)) * 0.4, jeu.stats.degats, "joueur", jeu.stats.perce)
	recul = 1.0; secousse = maxf(secousse, 0.07); jeu.effets.eclair(b, Color(1.0, 0.75, 0.4), 2.2, 0.08, 7.0); jeu.son.jouer("tir", b, randf_range(0.94, 1.06)); jeu.foule.jouer_haut(ligne, "1h_ranged_shoot", false, 2.0)

func bouche() -> Vector3: return fusil.global_transform * Vector3(0, 0.06, -0.85)

func animer(dt: float, mv: Vector2, tactile: bool) -> void:
	var vp := Vector2(velocity.x, velocity.z).length(); var arme := t_combat > 0.0 and vivant
	if vivant:
		var a := "idle"; var vit := 1.0
		t_calme = 0.0 if vp > 0.3 or arme or not jeu.camp.pres(global_position) else t_calme + dt; assis = t_calme if t_calme > 0.9 else 0.0
		if assis > 0.0: a = "sit_floor_idle"; var f := jeu.camp.global_position - global_position; cap = rotate_toward(cap, atan2(f.x, f.z), dt * 6.0)
		elif en_air > 0.12: a = "jump_idle"
		elif vp > 0.6:
			if arme:
				if mv.y > 0.35: a = "walking_backwards"; vit = vp / 2.6
				elif absf(mv.x) > 0.75: a = "running_strafe_right" if mv.x > 0 else "running_strafe_left"; vit = vp / 4.6
				else: a = "running_a"; vit = vp / 5.0
			else: a = "running_a"; vit = maxf(0.5, vp / 5.0)
		jeu.foule.jouer(ligne, a, 0.16 if assis <= 0.0 else 0.4, true, vit)
		if arme and outil == "fusil" and t_tir < -0.12: jeu.foule.jouer_haut(ligne, "1h_ranged_aiming")
		elif not arme: jeu.foule.ozz.arreter_haut(ligne)
		var vers := lacet + PI if arme else (atan2(velocity.x, velocity.z) if vp > 0.6 else cap)
		cap = rotate_toward(cap, vers, dt * (14.0 if arme else 10.0) * maxf(0.3, absf(angle_difference(cap, vers))))
		var tors := 0.0; var tang := 0.0
		if arme: tang = clampf(-tangage, -0.6, 0.7) * (0.7 if outil == "pioche" else 0.3); tors = clampf(angle_difference(cap, lacet + PI), -0.6, 0.6)
		jeu.foule.ozz.viser(ligne, tang, tors); jeu.foule.ozz.regarder(ligne, jeu.foule.os_id["head"] if arme else -1, clampf(-tangage * 0.4, -0.4, 0.4)); jeu.foule.ozz.pointer(ligne, jeu.foule.os_id["upperarm.r"] if arme and outil == "fusil" else -1, jeu.foule.os_id["handslot.r"], tangage)
	lisse = _avant.lerp(_apres, clampf(Engine.get_physics_interpolation_fraction(), 0.0, 1.0)) if jeu.en_jeu() and _apres.is_equal_approx(global_position) else global_position
	corps.position = lisse - global_position; lanterne.position = corps.position + Vector3(0, 1.9, 0)
	corps.rotation.y = cap; corps.visible = dist > 1.15
	var m := corps.transform * jeu.foule.os(ligne, "handslot.r"); fusil.visible = outil == "fusil" and corps.visible and assis <= 0.0; pioche.visible = outil == "pioche" and corps.visible
	fusil.transform = m * Transform3D(Basis(Vector3.UP, PI), Vector3.ZERO) * Transform3D(Basis(), Vector3(0, 0, recul * 0.1)); pioche.transform = m
	var cou := corps.transform * jeu.foule.os(ligne, "head"); var dos := -(corps.global_basis * jeu.foule.os(ligne, "chest").basis.z).normalized(); echarpe.visible = corps.visible
	echarpe.avancer(minf(dt, 0.033), global_position + cou.origin + Vector3(0, -0.05, 0), dos.cross(Vector3.UP).normalized(), dos)
	# Caméra par-dessus l'épaule, rapprochée par le relief.
	var portrait := get_viewport().get_visible_rect().size.aspect() < 1.0; var b := Basis.from_euler(Vector3(tangage, lacet, 0))
	_y = clampf(lerpf(_y, lisse.y, 1.0 - exp(-(16.0 if en_air < 0.1 else 40.0) * dt)), lisse.y - 0.45, lisse.y + 0.45) # les bosses du sol ne secouent pas la vue
	var pivot := Vector3(lisse.x, _y + 2.05, lisse.z)
	var ecart := 0.62 if portrait else 1.4; var voulu := (6.0 if portrait else 5.2) - (0.8 if arme and outil == "fusil" else 0.0)
	var r0 := jeu.monde.rayon(pivot, pivot + b.x * (ecart + 0.3), 32); var ct := clampf((pivot.distance_to(r0.position) - 0.3) / ecart, 0.0, 1.0) if r0 else 1.0
	_cote = lerpf(_cote, ct, 1.0 - exp(-(24.0 if ct < _cote else 5.0) * dt)); var ep := pivot + b.x * ecart * _cote
	var r := jeu.monde.rayon(ep, ep + b.z * (voulu + 0.3), 32); var l: float = clampf(ep.distance_to(r.position) - 0.3, 0.25, voulu) if r else voulu
	var serre := r and l < voulu * 0.8
	hausse = lerpf(hausse, 1.9 * clampf((voulu - l) / voulu * 1.6, 0.0, 1.0) if serre else 0.0, 1.0 - exp(-(5.0 if serre else 1.2) * dt))
	if hausse > 0.05:
		var plaf := jeu.monde.rayon(ep, ep + Vector3.UP * (hausse + 0.3), 32); ep.y += minf(hausse, ep.distance_to(plaf.position) - 0.3) if plaf else hausse
		r = jeu.monde.rayon(ep, ep + b.z * (voulu + 0.3), 32); l = clampf(ep.distance_to(r.position) - 0.3, 0.25, voulu) if r else voulu
	# Elle se rapproche vite mais sans saut, et attend un peu avant de reculer : pas de va-et-vient.
	if l < dist: dist = lerpf(dist, l, 1.0 - exp(-20.0 * dt)); _tenu = 0.3
	else:
		_tenu -= dt
		if _tenu <= 0.0: dist = lerpf(dist, l, 1.0 - exp(-4.0 * dt))
	secousse = maxf(0.0, secousse - dt * 2.2)
	var t := Time.get_ticks_msec() * 0.001; var q := secousse * secousse * 0.35 + secousse * 0.05
	cam.global_transform = Transform3D(b * Basis.from_euler(Vector3(sin(t * 47.0) * q * 0.35, sin(t * 39.0 + 1.0) * q * 0.35, sin(t * 31.0) * q * 0.3)), ep + b.z * dist + b * Vector3(sin(t * 53.0), sin(t * 43.0 + 2.0), 0) * q)
	cam.fov = lerpf(cam.fov, (78.0 if portrait else 66.0) - (5.0 if arme and outil == "fusil" else 0.0), 1.0 - exp(-8.0 * dt))
	var sous := clampf((jeu.monde.h0(global_position.x, global_position.z) - global_position.y - 1.2) * 0.6, 0.0, 1.0); lanterne.light_energy = lerpf(lanterne.light_energy, maxf(1.0 - smoothstep(0.35, 0.65, jeu.monde.jour), sous) * 1.5, 1.0 - exp(-4.0 * dt)); lanterne.visible = lanterne.light_energy > 0.02
	ecran_rouge = maxf(0.0, ecran_rouge - dt * 2.0)
