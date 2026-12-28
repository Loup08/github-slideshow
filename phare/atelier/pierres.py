"""Le colosse, les blocs des tours, le feu de camp et Braise (Blender en Python). usage : python3 pierres.py SORTIE"""
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix, noise
OUT = sys.argv[1]; random.seed(8)
def vide(): bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
def matiere(n, c, e=0):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .85
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    return m
def objet(nom, bm, m):
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o); me.materials.append(m); return o
def roc(nom, taille, c=(0, 0, 0), m=None, rond=.34, n=22, biseau=.035, graine=None):
    """Un bloc taillé : enveloppe de points tirés sur une boîte arrondie, arêtes cassées."""
    r = random.Random(graine if graine is not None else nom); bm = bmesh.new(); t = Vector(taille) / 2
    for _ in range(n):
        v = Vector([r.uniform(-1, 1) for _ in range(3)]); k = max(abs(x) for x in v); v /= k; s = v.normalized() * 1.2; v = v.lerp(s, rond)
        bm.verts.new(Vector((v.x * t.x, v.y * t.y, v.z * t.z)) + Vector(c))
    h = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(14), verts=bm.verts, edges=bm.edges)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=biseau, segments=1, profile=.5, affect='EDGES', clamp_overlap=True); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return objet(nom, bm, m or P)
def exporter(nom, joindre=False):
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]; bpy.ops.object.convert(target='MESH')
    if joindre: bpy.ops.object.join(); bpy.context.object.name = nom
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    print(nom, sum(len(p.vertices) - 2 for o in bpy.context.selected_objects for p in o.data.polygons), 'triangles')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{nom}.glb', use_selection=True, export_yup=False, export_apply=True); vide()
P = matiere('roc', (.4, .4, .42)); L = matiere('lueur', (.2, .9, .85), 3); vide()
# ---- Le colosse. Repère de chaque os (Y le long de l'os), à l'échelle du squelette.
roc('hips', (.52, .30, .40), (0, .08, 0)); roc('spine', (.70, .44, .52), (0, .22, 0), n=26)
roc('chest', (.98, .40, .60), (0, .06, -.03), n=30); roc('chest_g', (.42, .40, .46), (.40, .16, -.04)); roc('chest_d', (.46, .34, .44), (-.42, .15, -.02)); roc('chest_dos', (.62, .5, .3), (0, .10, -.30))
roc('head', (.32, .30, .34), (0, .14, .08), rond=.2); roc('head_front', (.36, .12, .16), (0, .22, .22), rond=.1); roc('head_menton', (.28, .12, .2), (0, .0, .18), rond=.15)
for s in 'lr':
    roc('upperarm.' + s, (.28, .34, .28), (0, .10, 0), graine='b' + s); roc('lowerarm.' + s, (.36, .40, .36), (0, .13, 0), n=26, graine='a' + s); roc('hand.' + s, (.42, .34, .40), (0, .10, 0), n=26, rond=.25, graine='m' + s)
    roc('upperleg.' + s, (.30, .30, .32), (0, .11, 0), graine='c' + s); roc('lowerleg.' + s, (.34, .28, .36), (0, .08, 0), graine='j' + s); roc('foot.' + s, (.34, .28, .24), (0, .05, .02), rond=.15, graine='p' + s)
for x in (-.075, .075): roc('head_oeil%d' % (x > 0), (.07, .05, .06), (x, .135, .245), L, n=14, biseau=.004)
roc('spine_coeur', (.24, .30, .2), (0, .27, .21), L, rond=.05, n=16, biseau=.01)
exporter('colosse')
# ---- Quatre pierres taillées pour les tours, 1 unité de côté
for k in range(4): roc('bloc%d' % k, (.98, .97, .98), rond=.05, n=60, biseau=.05, graine=k)
exporter('blocs')
# ---- Le feu de camp : un rond de pierres, des bûches croisées, trois rondins pour s'asseoir (Z vers le haut)
def exporter_z(nom):
    bpy.ops.object.select_all(action='SELECT')
    for o in bpy.context.selected_objects: o.matrix_world = Matrix.Rotation(-math.pi / 2, 4, 'X') @ o.matrix_world
    bpy.context.view_layer.update(); exporter(nom, True)
def rondin(a, b, r, m, n=9):
    a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new(); u = bm.loops.layers.uv.new('UVMap'); rg = random.Random(str(a)); R = []
    for t in (0, .33, .66, 1): R.append([bm.verts.new((r * (1 + rg.uniform(-.1, .1)) * math.cos(2 * math.pi * i / n), r * (1 + rg.uniform(-.1, .1)) * math.sin(2 * math.pi * i / n), t * d.length)) for i in range(n)])
    for k in range(3):
        for i in range(n):
            j = (i + 1) % n; f = bm.faces.new((R[k][i], R[k][j], R[k + 1][j], R[k + 1][i])); f.smooth = True
            for lo, (x, y) in zip(f.loops, ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1))): lo[u].uv = (x / n * 1.2, y * .5)
    for q, inv in ((R[0], True), (R[-1], False)): bm.faces.new(list(reversed(q)) if inv else q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = objet('rondin', bm, m); o.matrix_world = Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); return o
B = matiere('bois', (.33, .19, .10)); PI_ = matiere('pierre', (.42, .42, .45)); CH = matiere('charbon', (.05, .04, .04))
for i in range(10):
    a = 2 * math.pi * i / 10; o = roc('p%d' % i, (.34, .30, .26), m=PI_, graine=100 + i, n=16, biseau=.02); o.matrix_world = Matrix.Translation((.72 * math.cos(a), .72 * math.sin(a), .08)) @ Matrix.Rotation(a, 4, 'Z')
for i in range(5):
    a = 2 * math.pi * i / 5 + .3; rondin((.46 * math.cos(a), .46 * math.sin(a), .03), (-.05 * math.cos(a), -.05 * math.sin(a), .48), .065, CH if i % 2 else B, 7)
for i, a in enumerate((2.5, 4.6)): c = Vector((math.cos(a), math.sin(a), 0)); t = Vector((-c.y, c.x, 0)); rondin(c * 1.95 - t * .75 + Vector((0, 0, .17)), c * 1.95 + t * .75 + Vector((0, 0, .17)), .2, B, 11)
exporter_z('feu')
# ---- Braise : un morceau de charbon vivant, coiffé d'un chapeau de lanterne (Y vers le haut)
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=.36); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.06, segments=3, profile=.6, affect='EDGES'); bmesh.ops.triangulate(bm, faces=bm.faces)
for f in bm.faces: f.smooth = True
objet('corps', bm, P)
M = matiere('metal', (.10, .12, .14)); LA = matiere('laiton', (.75, .5, .18))
def anneau(prof, m, n=8, ferme=True):
    bm = bmesh.new(); R = [[bm.verts.new((r * math.cos(2 * math.pi * (i + .5) / n), h, r * math.sin(2 * math.pi * (i + .5) / n))) for i in range(n)] for r, h in prof]
    for k in range(len(R) - 1):
        for i in range(n): bm.faces.new((R[k][i], R[k][(i + 1) % n], R[k + 1][(i + 1) % n], R[k + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return objet('chapeau', bm, m)
anneau([(.20, .185), (.235, .185), (.235, .215), (.12, .275), (.05, .285), (.05, .32), (.01, .33)], M)
anneau([(.236, .188), (.25, .188), (.25, .208), (.236, .208), (.236, .188)], LA)
bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=6, radius=.012); a = objet('anse', bm, LA); bpy.ops.object.select_all(action='DESELECT')
bpy.data.objects.remove(a); bpy.ops.mesh.primitive_torus_add(major_radius=.05, minor_radius=.011, major_segments=14, minor_segments=5, location=(0, .375, 0)); bpy.context.object.name = 'anse'; bpy.context.object.data.materials.append(LA)
exporter('braise')
