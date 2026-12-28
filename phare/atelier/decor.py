"""Modèles faits pour le jeu (Blender en Python). usage : python3 decor.py SORTIE"""
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix, noise
OUT = sys.argv[1]
COUL = dict(pierre=(.42,.42,.45), blanc=(.86,.84,.78), rouge=(.62,.09,.07), metal=(.10,.12,.14), verre=(1,.85,.5), bois=(.33,.19,.10), boisgris=(.36,.33,.29), lueur=(1,.72,.3), laiton=(.75,.5,.18), toit=(.20,.24,.30), cristal=(.3,.9,1), roche=(.33,.33,.36), corde=(.6,.48,.3))
MAT = {}
def mat(n):
    if n not in MAT:
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*COUL[n], 1); b.inputs['Roughness'].default_value = .35 if n in ('metal', 'laiton') else .8
        b.inputs['Metallic'].default_value = .8 if n in ('metal', 'laiton') else 0
        if n in ('lueur', 'verre', 'cristal'): b.inputs['Emission Color'].default_value = (*COUL[n], 1); b.inputs['Emission Strength'].default_value = 1
        MAT[n] = m
    return MAT[n]
def vide():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
def obj(bm, m, lisse=False, biseau=0.0):
    me = bpy.data.meshes.new(m); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(m, me); bpy.context.collection.objects.link(o)
    me.materials.append(mat(m))
    if lisse:
        for p in me.polygons: p.use_smooth = True
    if biseau:
        md = o.modifiers.new('b', 'BEVEL'); md.width = biseau; md.segments = 1; md.limit_method = 'ANGLE'
    return o
def tour(profil, m, n=24, z=0, c=(0, 0), lisse=True, uv=(6, .5), a0=0):
    """Solide de révolution, UV enroulée."""
    bm = bmesh.new(); l = bm.loops.layers.uv.new('UVMap'); R = []; L = [0]
    for (r, h), (r2, h2) in zip(profil, profil[1:]): L.append(L[-1] + math.hypot(r2 - r, h2 - h))
    for r, h in profil: R.append([bm.verts.new((c[0] + max(r, .0005) * math.cos(a0 + 2 * math.pi * i / n), c[1] + max(r, .0005) * math.sin(a0 + 2 * math.pi * i / n), z + h)) for i in range(n)])
    for k in range(len(R) - 1):
        for i in range(n):
            j = (i + 1) % n; f = bm.faces.new((R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]))
            for lo, (u, v) in zip(f.loops, ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1))): lo[l].uv = (u / n * uv[0], L[v] * uv[1])
    o = obj(bm, m, lisse)
    if lisse:
        md = o.modifiers.new('s', 'EDGE_SPLIT'); md.split_angle = math.radians(38)
    return o
def boite(t, m, p=(0, 0, 0), r=(0, 0, 0), b=.03):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); l = bm.loops.layers.uv.new('UVMap')
    bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    for f in bm.faces:
        a = max(range(3), key=lambda i: abs(f.normal[i])); u, v = [i for i in range(3) if i != a]
        for lo in f.loops: lo[l].uv = (lo.vert.co[u] * .5, lo.vert.co[v] * .5)
    o = obj(bm, m, False, b); o.location = p; o.rotation_euler = r; return o
def tube(a, b, r, m, n=8):
    a, b = Vector(a), Vector(b); d = b - a; o = tour([(0, 0), (r, 0), (r, d.length), (0, d.length)], m, n); o.matrix_world = Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); return o
def exporter(nom):
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; o.name = nom
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{nom}.glb', use_selection=True, export_yup=True, export_apply=True)
    print(nom, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles'); vide()

vide(); random.seed(4)
# ---- Le phare
tour([(6.2, -3), (6.0, .5), (5.6, .5), (5.4, 1.2), (4.7, 1.2)], 'pierre', 12, lisse=False, uv=(10, .35))
H = 20.; r = lambda h: 3.7 - 1.35 * (h / H) ** .8
for k in range(5):
    a, b = 1.2 + k * (H - 1.2) / 5, 1.2 + (k + 1) * (H - 1.2) / 5
    tour([(r(a + (b - a) * t / 4), a + (b - a) * t / 4) for t in range(5)], 'blanc' if k % 2 == 0 else 'rouge', 28, uv=(8, .35))
tour([(r(H), 0), (2.7, .35), (3.5, .7), (3.5, 1.0), (0, 1.0)], 'pierre', 28, z=H)
for i in range(16):
    a = 2 * math.pi * i / 16; x, y = 3.35 * math.cos(a), 3.35 * math.sin(a); tube((x, y, H + 1), (x, y, H + 2.05), .035, 'metal', 6)
for h in (1.55, 2.05): tour([(3.32, 0), (3.38, 0), (3.38, .06), (3.32, .06), (3.32, 0)], 'metal', 32, z=H + h)
tour([(1.95, 0), (1.95, .8)], 'rouge', 8, z=H + 1, lisse=False)
tour([(1.85, 0), (1.85, 2.3)], 'verre', 8, z=H + 1.8, lisse=False)
for i in range(8):
    a = 2 * math.pi * i / 8; tube((1.9 * math.cos(a), 1.9 * math.sin(a), H + 1.7), (1.9 * math.cos(a), 1.9 * math.sin(a), H + 4.2), .07, 'metal', 6)
tour([(2.35, 0), (2.35, .15), (2.0, .55), (1.2, 1.25), (.35, 1.6), (.3, 2.0), (.42, 2.2), (.3, 2.45), (.05, 2.6), (.04, 4.0), (0, 4.0)], 'rouge', 16, z=H + 4.1)
boite((1.7, .5, 2.7), 'pierre', (0, -3.62, 2.4)); boite((1.2, .3, 2.2), 'bois', (0, -3.82, 2.25)); boite((.12, .1, .12), 'laiton', (.4, -4.0, 2.2))
for h, a in ((6.5, -90), (10.5, 20), (14.5, 150), (9, 200), (15.5, -70)):
    a = math.radians(a); R = r(h); o = boite((.35, .75, 1.25), 'pierre', (R * math.cos(a), R * math.sin(a), h), (0, 0, a)); boite((.4, .45, .9), 'lueur', ((R + .02) * math.cos(a), (R + .02) * math.sin(a), h), (0, 0, a), 0)
for i in range(4): boite((2.6 + .5 * (3 - i) * .6, .55, .32), 'pierre', (0, -4.6 - .5 * i, 1.0 - .3 * i))
exporter('phare')
# ---- La maison du gardien
boite((6, 4.4, 3), 'blanc', (0, 0, 1.4), b=.06); boite((6.3, 4.7, .9), 'pierre', (0, 0, -.1), b=.08)
bm = bmesh.new(); l = bm.loops.layers.uv.new('UVMap')
for s in (-1, 1):
    for x0 in range(7):
        pass
v = [bm.verts.new(p) for p in ((-3.05, -2.2, 2.9), (-3.05, 2.2, 2.9), (-3.05, 0, 4.9), (3.05, -2.2, 2.9), (3.05, 2.2, 2.9), (3.05, 0, 4.9))]
bm.faces.new((v[0], v[2], v[1])); bm.faces.new((v[3], v[4], v[5])); obj(bm, 'blanc')
for s in (-1, 1): boite((6.9, 3.4, .22), 'toit', (0, s * 1.32, 3.85), (-s * math.radians(42), 0, 0), .04)
boite((.9, .9, 2.2), 'pierre', (1.9, .6, 4.9)); boite((1.1, 1.1, .25), 'pierre', (1.9, .6, 6.0))
boite((1.15, .2, 2.1), 'bois', (-.2, -2.2, 1.25))
for x in (-2, 1.7): boite((1.15, .2, 1.15), 'bois', (x, -2.18, 1.7)); boite((.9, .24, .9), 'lueur', (x, -2.2, 1.7), b=0); boite((.07, .3, .9), 'bois', (x, -2.2, 1.7), b=0); boite((.9, .3, .07), 'bois', (x, -2.2, 1.7), b=0)
exporter('maison')
# ---- L'épave, éventrée sur la plage
for k in range(9):
    y = -5 + k * 1.25; w = 2.0 * math.sqrt(max(.05, 1 - (y / 6.6) ** 2)); prev = None
    for i in range(-6, 7):
        a = i / 6 * 1.45
        if k > 4 and i > 2 + random.random() * 2: continue
        p = (w * math.sin(a) * 1.05, y, 2.1 - 2.1 * math.cos(a) * (w / 2) ** .3)
        if prev: tube(prev, p, .11, 'bois', 5)
        prev = p
for i in range(-6, 6):
    a = (i + .5) / 6 * 1.45; pts = []
    for k in range(9):
        y = -5 + k * 1.25; w = 2.12 * math.sqrt(max(.05, 1 - (y / 6.6) ** 2)); pts.append(Vector((w * math.sin(a) * 1.05, y, 2.1 - 2.2 * math.cos(a) * (w / 2) ** .3)))
    fin = 9 if i < 1 else random.randint(3, 6)
    for p, q in zip(pts[:fin], pts[1:fin]):
        d = q - p; o = boite((.42, d.length * 1.04, .07), 'boisgris', (p + q) / 2, b=0); n = Vector((math.sin(a), 0, -math.cos(a))); o.matrix_world = Matrix.Translation((p + q) / 2) @ Matrix((d.normalized().cross(n).normalized(), d.normalized(), n)).transposed().to_4x4()
tube((0, -5.8, .3), (0, 5.6, .2), .2, 'bois', 6); tube((.2, 1, 0), (2.6, 2.2, 6.2), .16, 'bois', 7); tube((.4, 1.3, 4.0), (3.4, .2, 4.9), .08, 'bois', 6)
exporter('epave')
# ---- Le fusil à lumière : +Y devient -Z dans Godot (vers l'avant)
tube((0, -.25, 0), (0, .55, 0), .07, 'metal', 10); tube((0, .5, 0), (0, .62, 0), .11, 'laiton', 10); tube((0, -.02, 0), (0, .2, 0), .12, 'verre', 8)
for y in (-.05, .2): tour([(.09, 0), (.14, 0), (.14, .05), (.09, .05)], 'laiton', 10).matrix_world = Matrix.Translation((0, y, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
boite((.09, .42, .14), 'bois', (0, -.42, -.06), (.22, 0, 0)); boite((.07, .09, .2), 'bois', (0, -.17, -.15), (-.3, 0, 0)); tube((0, .25, -.1), (0, .5, -.06), .045, 'bois', 8)
exporter('fusil')
tube((0, 0, -.35), (0, 0, .75), .045, 'bois', 8)
for s in (-1, 1):
    tube((0, 0, .68), (s * .3, 0, .64), .06, 'metal', 6); o = tour([(.055, 0), (.0, .3)], 'metal', 6); o.matrix_world = Matrix.Translation((s * .28, 0, .645)) @ Vector((s, 0, -.35)).to_track_quat('Z', 'Y').to_matrix().to_4x4()
exporter('pioche')
# ---- Le fanal : tourelle, pied et tête séparés
tour([(.75, -.3), (.7, .15), (.35, .3), (.2, .5), (.17, 1.5), (.3, 1.6), (.3, 1.7), (0, 1.7)], 'metal', 10, lisse=False)
for i in range(3):
    a = 2 * math.pi * i / 3; tube((.15 * math.cos(a), .15 * math.sin(a), .8), (.85 * math.cos(a), .85 * math.sin(a), -.25), .06, 'laiton', 6)
exporter('fanal_pied')
tour([(.0, 0), (.36, 0), (.36, .08), (.3, .1)], 'laiton', 8, lisse=False); tour([(.27, .08), (.27, .6)], 'verre', 8, lisse=False)
tour([(.4, .58), (.38, .68), (.12, .95), (.05, 1.1), (0, 1.1)], 'rouge', 8, lisse=False)
for i in range(4):
    a = 2 * math.pi * (i + .5) / 4; tube((.29 * math.cos(a), .29 * math.sin(a), .05), (.29 * math.cos(a), .29 * math.sin(a), .62), .03, 'metal', 5)
tube((0, .2, .34), (0, .62, .34), .12, 'laiton', 8)
exporter('fanal_tete')
# ---- Cristaux
for k in range(7):
    a = k * 2.4; t = .1 + .32 * (k / 7) ; h = .95 - .55 * k / 7; rr = .19 - .012 * k
    o = tour([(0, -.2), (rr * .8, -.1), (rr, h * .7), (0, h)], 'cristal', 6, lisse=False); o.matrix_world = Matrix.Translation((t * .7 * math.cos(a), t * .7 * math.sin(a), 0)) @ Matrix.Rotation(t * 1.7, 4, Vector((-math.sin(a), math.cos(a), 0)))
exporter('cristal')
o = tour([(0, -.5), (.24, 0), (0, .5)], 'cristal', 6, lisse=False); exporter('eclat')
# ---- Rochers
for k in range(3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); bm.loops.layers.uv.new('UVMap')
    for v in bm.verts:
        d = v.co.normalized(); v.co = d * (1 + .35 * noise.noise(d * 1.3 + Vector((k * 9, 0, 0))))
        for q in range(5):
            n = Vector((math.sin(q * 2.1 + k), math.cos(q * 1.7 + k * 2), math.sin(q * 3.3 + k) * .7)).normalized(); e = v.co.dot(n) - .78
            if e > 0: v.co -= n * e * .9
        v.co.z *= .7
    obj(bm, 'roche'); bpy.ops.object.select_all(action='SELECT'); exporter(f'rocher{k}')
