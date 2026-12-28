class_name Nav extends Node3D
# Chemins des noyés : Recast (intégré à Godot) relit la vraie matière creusée, dalle par dalle.

const COTE := 32 # une dalle
const BORD := 2.0
signal refaite(tuile: Vector2i)
var monde: Monde
var regions := {} # Vector2i -> RID de région
var maillages := {}
var a_faire: Array[Vector2i] = []
var cotes := {} # obstacles : id -> {centre, contour, haut}
var mailleur := VoxelMesherTransvoxel.new()
var carte: RID
var _cible := Vector3.INF

func _init(m: Monde) -> void: monde = m; mailleur.transitions_enabled = false

func _ready() -> void:
	carte = get_world_3d().navigation_map
	NavigationServer3D.map_set_cell_size(carte, 0.5); NavigationServer3D.map_set_cell_height(carte, 0.25); NavigationServer3D.map_set_edge_connection_margin(carte, 0.9)
	NavigationServer3D.map_set_link_connection_radius(carte, 0.5)
	for x in range(-3, 3):
		for z in range(-3, 3):
			var t := Vector2i(x, z); var r := NavigationServer3D.region_create(); NavigationServer3D.region_set_map(r, carte); regions[t] = r; a_faire.append(t)
	a_faire.sort_custom(func(a: Vector2i, b: Vector2i) -> bool: return a.length_squared() < b.length_squared())
	monde.creuse.connect(func(c: Vector3, r: float) -> void: salir(c, r))

func _exit_tree() -> void:
	for t: Vector2i in regions: NavigationServer3D.free_rid(regions[t])

func obstacle(id: Variant, centre: Vector3, rayon: float, haut := 6.0) -> void:
	var p := PackedVector3Array()
	for i in 8: p.append(centre + Vector3(cos(TAU * i / 8.0), 0, sin(TAU * i / 8.0)) * rayon)
	cotes[id] = {"c": centre, "p": p, "h": haut, "r": rayon}; salir(centre, rayon)
func oter(id: Variant) -> void:
	if cotes.has(id): var o: Dictionary = cotes[id]; cotes.erase(id); salir(o.c, o.r)

func salir(c: Vector3, r: float) -> void:
	for x in range(floori((c.x - r - BORD) / COTE), floori((c.x + r + BORD) / COTE) + 1):
		for z in range(floori((c.z - r - BORD) / COTE), floori((c.z + r + BORD) / COTE) + 1):
			var t := Vector2i(x, z)
			if regions.has(t) and not a_faire.has(t): a_faire.append(t)

func geometrie(t: Vector2i) -> NavigationMeshSourceGeometryData3D:
	# On remaille les voxels de la dalle (Voxel Tools) et on confie les triangles à Recast.
	var g := NavigationMeshSourceGeometryData3D.new(); var b := VoxelBuffer.new(); var n := COTE + int(BORD) * 2 + 3
	var o := Vector3i(t.x * COTE - int(BORD) - 1, -2, t.y * COTE - int(BORD) - 1)
	b.create(n, 48, n); monde.outil.copy(o, b, 1 << VoxelBuffer.CHANNEL_SDF)
	var m := mailleur.build_mesh(b, []) as ArrayMesh
	if m:
		var tr := Transform3D(Basis(), Vector3(o) + Vector3.ONE)
		for s in m.get_surface_count(): g.add_mesh_array(m.surface_get_arrays(s), tr)
	for k: Variant in cotes:
		var c: Dictionary = cotes[k]
		if Rect2(t.x * COTE - BORD, t.y * COTE - BORD, COTE + BORD * 2, COTE + BORD * 2).grow(c.r).has_point(Vector2(c.c.x, c.c.z)): g.add_projected_obstruction(c.p, c.c.y - 3.0, c.h + 3.0, false)
	return g

func cuire(t: Vector2i) -> void:
	var nm := NavigationMesh.new(); nm.cell_size = 0.5; nm.cell_height = 0.25; nm.agent_radius = 0.5; nm.agent_height = 2.0; nm.agent_max_climb = 0.75; nm.agent_max_slope = 48.0
	nm.region_min_size = 4.0; nm.edge_max_length = 12.0; nm.border_size = BORD
	nm.filter_baking_aabb = AABB(Vector3(t.x * COTE - BORD, 0.75, t.y * COTE - BORD), Vector3(COTE + BORD * 2, 44, COTE + BORD * 2))
	NavigationServer3D.bake_from_source_geometry_data(nm, geometrie(t)); maillages[t] = nm
	NavigationServer3D.region_set_navigation_mesh(regions[t], nm); refaite.emit(t)

func pas(max_ms := 5.0) -> void: # au plus une dalle par image
	if a_faire: cuire(a_faire.pop_front())

func chemin(a: Vector3, b: Vector3) -> PackedVector3Array:
	return NavigationServer3D.map_get_path(carte, a, b, true)
