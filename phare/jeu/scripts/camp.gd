class_name Camp extends Node3D
# Le feu de camp, sur le plateau. La scène decors/feu_de_camp.tscn a été montée par godot-mcp ; ici on l'habille.
# S'arrêter près du feu : le gardien s'assoit et reprend des forces.

const PLACE := Vector2(10.4, 9.4)
var jeu: Jeu
var lueur: OmniLight3D
var _t := 0.0

func _init(j: Jeu) -> void: jeu = j

func _ready() -> void:
	position = Vector3(PLACE.x, jeu.monde.sol(Vector3(PLACE.x, 24, PLACE.y), 0.0, 8.0), PLACE.y)
	var s: Node3D = (load("res://decors/feu_de_camp.tscn") as PackedScene).instantiate(); add_child(s); lueur = s.get_node("Lueur"); lueur.position.y = 1.0; lueur.light_color = Color(1.0, 0.55, 0.22)
	var f: Node3D = (load("res://modeles/feu.glb") as PackedScene).instantiate(); s.get_node("Pierres").add_child(f); jeu.monde._matieres(f)
	for m: MeshInstance3D in f.find_children("*", "MeshInstance3D", true, false):
		for k in m.mesh.get_surface_count():
			var mt := m.mesh.surface_get_material(k) as StandardMaterial3D
			if mt.resource_name == "charbon": mt.emission_enabled = true; mt.emission = Color(1.0, 0.25, 0.03); mt.emission_energy_multiplier = 0.9
			elif mt.resource_name == "pierre": var mr := ShaderMaterial.new(); mr.shader = load("res://shaders/bloc.gdshader"); mr.set_shader_parameter("pierre", load("res://textures/colosse.png")); mr.set_shader_parameter("relief", load("res://textures/colosse_n.png")); m.set_surface_override_material(k, mr)
	var fl: CPUParticles3D = s.get_node("Flammes"); fl.amount = 34; flammes(fl, 1.0); braises(s.get_node("Braises"))

static func flammes(p: CPUParticles3D, e: float) -> void:
	var q := QuadMesh.new(); q.size = Vector2(0.56, 0.95) * e; var m := StandardMaterial3D.new(); m.albedo_texture = Grotte.point(); m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.billboard_keep_scale = true; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.vertex_color_use_as_albedo = true; m.particles_anim_h_frames = 1; m.particles_anim_v_frames = 1; q.material = m; p.mesh = q
	p.direction = Vector3.UP; p.initial_velocity_min = 1.1 * e; p.initial_velocity_max = 2.1 * e; p.gravity = Vector3(0, 1.0 * e, 0); p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; p.emission_sphere_radius = 0.2 * e; p.angle_min = -14.0; p.angle_max = 14.0; p.position.y = 0.25 * e; p.scale_amount_min = 0.7; p.scale_amount_max = 1.3; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var c := Curve.new(); c.add_point(Vector2(0, 0.7)); c.add_point(Vector2(0.25, 1.0)); c.add_point(Vector2(1, 0.1)); p.scale_amount_curve = c
	var g := Gradient.new(); g.offsets = [0.0, 0.2, 0.55, 1.0]; g.colors = [Color(1.0, 0.55, 0.16, 0.0), Color(0.95, 0.36, 0.07, 0.62), Color(0.75, 0.13, 0.015, 0.5), Color(0.25, 0.015, 0.0, 0.0)]; p.color_ramp = g

static func braises(p: CPUParticles3D) -> void:
	var q := QuadMesh.new(); q.size = Vector2(0.05, 0.05); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.albedo_color = Color(2.4, 1.0, 0.25); m.albedo_texture = Grotte.point(); q.material = m; p.mesh = q
	p.direction = Vector3.UP; p.initial_velocity_min = 0.8; p.initial_velocity_max = 1.9; p.gravity = Vector3(0.35, 0.5, 0.1); p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; p.emission_sphere_radius = 0.25; p.position.y = 0.5; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var c := Curve.new(); c.add_point(Vector2(0, 1)); c.add_point(Vector2(1, 0)); p.scale_amount_curve = c

func place_assise() -> Vector3: var a := 2.5; return global_position + Vector3(cos(a), 0, sin(a)) * 1.55
func pres(p: Vector3) -> bool: return p.distance_to(global_position) < 3.6

func avancer(dt: float) -> void:
	_t += dt; lueur.light_energy = (2.4 + 0.5 * sin(_t * 11.0) * sin(_t * 7.3) + 0.3 * sin(_t * 23.0)) * lerpf(1.0, 0.45, jeu.monde.jour); lueur.position.x = sin(_t * 9.0) * 0.05
