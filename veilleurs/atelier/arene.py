"""Le sanctuaire : modelé puis éclairé ici une fois pour toutes (Blender, Cycles), le téléphone n'affiche que le résultat.
usage : python3 arene.py SORTIE TAILLE ECHANTILLONS PHARE.glb"""
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix, noise
OUT, TAILLE, ECH, PHARE = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; R = random.Random(11)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def rgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))
def matiere(nom, a, b, echelle=1.6, use=None, lueur=0, mousse=0):
    """Deux tons mêlés par un bruit, arêtes éclaircies, creux foncés, mousse sur le dessus."""
    m = bpy.data.materials.new(nom); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; p.inputs['Roughness'].default_value = 1; p.inputs['Specular IOR Level'].default_value = 0
    if lueur: p.inputs['Emission Color'].default_value = (*rgb(a), 1); p.inputs['Emission Strength'].default_value = lueur; p.inputs['Base Color'].default_value = (*rgb(a), 1); return m
    g = n.new('ShaderNodeNewGeometry'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = echelle; t.inputs['Detail'].default_value = 5; l.new(g.outputs['Position'], t.inputs['Vector'])
    def mel(fac, c1, c2, mode='MIX'):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode
        for s, v in ((x.inputs[0], fac), (x.inputs[6], c1), (x.inputs[7], c2)):
            if isinstance(v, (tuple, float, int)): s.default_value = v
            else: l.new(v, s)
        return x.outputs[2]
    def plage(e, a0, a1, b0=0., b1=1.):
        x = n.new('ShaderNodeMapRange'); l.new(e, x.inputs[0]); x.inputs[1].default_value = a0; x.inputs[2].default_value = a1; x.inputs[3].default_value = b0; x.inputs[4].default_value = b1; return x.outputs[0]
    c = mel(plage(t.outputs[0], .38, .62), (*rgb(a), 1), (*rgb(b), 1))
    o = n.new('ShaderNodeObjectInfo'); at = n.new('ShaderNodeAttribute'); at.attribute_name = 'teinte'; c = mel(.55, c, at.outputs['Color'], 'OVERLAY')
    if mousse:
        s = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], s.inputs[0]); t2 = n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = .9; t2.inputs['Detail'].default_value = 6; l.new(g.outputs['Position'], t2.inputs['Vector'])
        k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; l.new(plage(s.outputs[2], .3, .8), k.inputs[0]); l.new(plage(t2.outputs[0], .60 - mousse * .2, .66 - mousse * .2), k.inputs[1]); c = mel(k.outputs[0], c, (*rgb('5f8a3c'), 1))
    if use:
        bv = n.new('ShaderNodeBevel'); bv.inputs[0].default_value = use; d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; l.new(bv.outputs[0], d.inputs[0]); l.new(g.outputs['Normal'], d.inputs[1]); c = mel(plage(d.outputs['Value'], .995, .80, 0, .6), c, (*rgb('fff0d4'), 1))
    l.new(c, p.inputs['Base Color']); return m
PIERRE = matiere('pierre', 'b9ac98', '94897f', 1.3, .035, 0, .35); DALLE = matiere('dalle', 'cdbfa6', 'aa9c8b', .8, .03, 0, .16); JOINT = matiere('joint', '6d6452', '57604a', 2, None, 0, .7)
TERRE = matiere('terre', '7fa246', '5d8a3f', .5); FALAISE = matiere('falaise', '9a8676', '7a6a66', .5, .08, 0, .5); BOIS = matiere('bois', '6b4a3a', '4c332b', 3, .03); FER = matiere('fer', '3a3a46', '2c2c36', 3, .02); ETOFFE = matiere('etoffe', 'b3263a', '8f1c34', 1.5); OR = matiere('or', 'e8b34c', 'c98a30', 3, .02); BRAISE = matiere('braise', 'ff9a3c', 'ff9a3c', lueur=9)
groupes = {'sol': [], 'decor': []}
def objet(bm, m, g='decor', lisse=False, biseau=0, teinte=None):
    me = bpy.data.meshes.new('m'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); me.materials.append(m); t = teinte if teinte is not None else .5 + R.uniform(-.13, .13)
    if biseau: md = o.modifiers.new('b', 'BEVEL'); md.width = biseau; md.segments = 1; md.limit_method = 'ANGLE'
    if lisse:
        for f in me.polygons: f.use_smooth = True
    ca = me.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT')
    for d in ca.data: d.color = (t, t * R.uniform(.98, 1.02), t * R.uniform(.95, 1.03), 1)
    groupes[g].append(o); return o
def prisme(pts, z0, z1, m, g='decor', biseau=.03, teinte=None):
    bm = bmesh.new(); a = [bm.verts.new((x, y, z0)) for x, y in pts]; b = [bm.verts.new((x, y, z1)) for x, y in pts]; bm.faces.new(b); bm.faces.new(a[::-1])
    for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((a[i], a[j], b[j], b[i]))
    return objet(bm, m, g, False, biseau, teinte)
def tour(profil, m, c=(0, 0, 0), n=16, lisse=True, g='decor', mat=None):
    bm = bmesh.new(); A = [[bm.verts.new((max(r, .001) * math.cos(6.28318 * i / n), max(r, .001) * math.sin(6.28318 * i / n), h)) for i in range(n)] for r, h in profil]
    for a, b in zip(A, A[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(A[-1]); bm.faces.new(A[0][::-1]); bm.transform((Matrix.Translation(c) if mat is None else mat)); o = objet(bm, m, g, lisse)
    if lisse: md = o.modifiers.new('s', 'EDGE_SPLIT'); md.split_angle = .7
    return o
def roc(c, t, m, graine, n=26, biseau=.05):
    r = random.Random(graine); bm = bmesh.new()
    for _ in range(n):
        v = Vector([r.uniform(-1, 1) for _ in range(3)]); v /= max(abs(x) for x in v); v = v.lerp(v.normalized() * 1.2, .4); bm.verts.new(Vector((v.x * t[0], v.y * t[1], v.z * t[2])) / 2 + Vector(c))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=.25, verts=bm.verts, edges=bm.edges); return objet(bm, m, 'decor', False, biseau)
# ---- Dallage : anneaux de pierres taillées, une par une
tour([(8.1, -1.2), (8.1, -.10), (.01, -.10)], JOINT, n=48, lisse=False, g='sol')
def anneau(r0, r1, n, dec, h=.0, m=DALLE, trou=0):
    for i in range(n):
        if R.random() < trou: continue
        a0, a1 = (i + dec) * 6.28318 / n, (i + 1 + dec) * 6.28318 / n; e = .025; k = max(2, int(24 / n) + 1); pts = [((r0 + e) * math.cos(a), (r0 + e) * math.sin(a)) for a in [a0 + e / (r0 + .3) + (a1 - a0 - 2 * e / (r0 + .3)) * q / k for q in range(k + 1)]] + [((r1 - e) * math.cos(a), (r1 - e) * math.sin(a)) for a in [a1 - e / r1 - (a1 - a0 - 2 * e / r1) * q / k for q in range(k + 1)]]
        prisme(pts, -.3, h + R.uniform(-.035, .02), m, 'sol', .03)
tour([(.9, -.2), (.9, .02), (.84, .05), (.01, .05)], PIERRE, n=32, g='sol')
anneau(.95, 1.9, 8, 0); anneau(1.9, 2.25, 26, .3, .01, PIERRE); anneau(2.25, 3.5, 14, .5); anneau(3.5, 4.7, 20, .1); anneau(4.7, 5.05, 44, 0, .01, PIERRE); anneau(5.05, 6.4, 24, .4, 0, DALLE, .03); anneau(6.4, 7.5, 30, .2, 0, DALLE, .06); anneau(7.5, 8.1, 34, 0, .10, PIERRE, .05)
# ---- Terrain autour, puis la falaise
bm = bmesh.new(); N = 72; an = [8.0, 8.7, 9.6, 10.8, 12.4, 13.4, 13.8, 14.2, 14.6]; A = []
for k, r in enumerate(an):
    l = []
    for i in range(N):
        a = 6.28318 * i / N; s = math.sin(a); rr = r + (0 if k < 2 else noise.noise(Vector((math.cos(a) * 2, s * 2, k * .1))) * 1.5 * (k / 5)); rr *= 1 - .16 * max(0, s) * min(1, k / 4); z = -.12 + noise.noise(Vector((rr * math.cos(a) * .35, rr * s * .35, 1))) * .5 * min(1, k / 3) + .7 * max(0, -s) * min(1, k / 4)
        if k > 4: z -= [0, 0, 0, 0, 0, .5, 3, 8, 16][k]
        l.append(bm.verts.new((rr * math.cos(a), rr * s, z)))
    A.append(l)
for k, (a, b) in enumerate(zip(A, A[1:])):
    for i in range(N): bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
ter = objet(bm, TERRE, 'decor', True, 0, .5); ter.data.materials.append(FALAISE)
for f in ter.data.polygons:
    if f.index >= 5 * N: f.material_index = 1
def h_sol(x, y):
    r = math.hypot(x, y); k = min(1, max(0, (r - 8.7) / 3)); return -.1 + noise.noise(Vector((x * .35, y * .35, 1))) * .5 * k + .7 * max(0, -y / max(r, .1)) * k
for i in range(16): a = R.uniform(.1, 3.04); r = R.uniform(11.6, 12.4); s = R.uniform(.9, 2.3); roc((r * math.cos(a), r * math.sin(a) * .9, R.uniform(-1.6, -.4)), (s * 1.3, s, s * 1.5), FALAISE, i)
for i in range(9): a = R.uniform(-.6, 3.7); r = R.uniform(8.8, 10); s = R.uniform(.3, .8); roc((r * math.cos(a), r * math.sin(a), .0), (s * 1.3, s, s), PIERRE, 40 + i)
# ---- Colonnes et arche
def colonne(a, h, casse=False, r=7.35):
    c = Vector((r * math.cos(a), r * math.sin(a), 0)); M = Matrix.Translation(c) @ Matrix.Rotation(a, 4, 'Z')
    for t, z0, z1 in ((.72, 0, .32), (.60, .32, .5)): o = prisme([(-t, -t), (t, -t), (t, t), (-t, t)], z0, z1, PIERRE, 'decor', .05); o.matrix_world = M
    z = .5; k = 0
    while z < h - .1:
        d = min(R.uniform(.75, 1.05), h - z); e = R.uniform(-.02, .02); r0 = .44 - .07 * z / 6; r1 = .44 - .07 * (z + d) / 6
        tour([(r0 - .03, z), (r0, z + .04), (r1, z + d - .04), (r1 - .03, z + d)], PIERRE, n=14, mat=M @ Matrix.Translation((e, e, 0)) @ Matrix.Rotation(R.uniform(0, 1), 4, 'Z')); z += d; k += 1
    if casse: roc(tuple(c + Vector((.05, 0, h))), (.8, .75, .5), PIERRE, int(h * 100)); roc(tuple(c * 1.17 + Vector((R.uniform(-1, 1), 0, .1))), (.8, 1.2, .7), PIERRE, int(h * 90))
    else:
        for t, z0, z1 in ((.50, h, h + .18), (.66, h + .18, h + .42)): o = prisme([(-t, -t), (t, -t), (t, t), (-t, t)], z0, z1, PIERRE, 'decor', .05); o.matrix_world = M
    return c
G, DR = math.radians(118), math.radians(62); cg, cd = colonne(G, 4.6), colonne(DR, 4.6); colonne(math.radians(152), 3.9); colonne(math.radians(28), 2.4, True); colonne(math.radians(182), 1.5, True); colonne(math.radians(-3), 3.9)
mi = (cg + cd) / 2; ra = (cd - cg).length / 2; y = mi.y; n = 13 # l'arche, claveau par claveau
for i in range(n):
    if i in (8, 9): continue
    a0, a1 = math.pi * i / n + .008, math.pi * (i + 1) / n - .008; e = .28 if i != 6 else .42; bm = bmesh.new(); P = []
    for yy in (y - .42, y + .42): P.append([bm.verts.new((mi.x + q * math.cos(a), yy, 5.02 + q * math.sin(a) * .92)) for q, a in ((ra - .32, a0), (ra + e, a0), (ra + e, a1), (ra - .32, a1))])
    bm.faces.new(P[0]); bm.faces.new(P[1][::-1])
    for k in range(4): bm.faces.new((P[0][k], P[0][(k + 1) % 4], P[1][(k + 1) % 4], P[1][k]))
    objet(bm, PIERRE, 'decor', False, .05)
roc((3.0, 6.0, .28), (1.1, .8, .7), PIERRE, 301); roc((2.1, 6.9, .22), (.8, .9, .5), PIERRE, 302)
# ---- Vasques et bannières
feux = []
for a in (math.radians(200), math.radians(-20), math.radians(100), math.radians(80)):
    q = 6.9 if a > 3 or a < 0 else 8.6; c = (q * math.cos(a), q * math.sin(a), 0)
    if a > 3 or a < 0: tour([(.42, 0), (.42, .15), (.2, .3), (.16, 1.0), (.3, 1.15), (.55, 1.45), (.52, 1.5), (.42, 1.42), (.01, 1.40)], FER, c, 12); tour([(.40, 1.43), (.3, 1.52), (.01, 1.56)], BRAISE, c, 10); feux.append((c[0], c[1], 1.6))
def banniere(c, ang, h, L=2.6, l=.62):
    bm = bmesh.new(); V = []
    for i in range(11):
        t = i / 10; V.append([bm.verts.new(((u - .5) * 2 * l, -.14 - .10 * math.sin(t * 5 + u * 2) * t, h - t * L - (.32 * (1 - abs(u - .5) * 2) * (i == 10)))) for u in (0, .25, .5, .75, 1)])
    for a, b in zip(V, V[1:]):
        for i in range(4): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    M = Matrix.Translation(c) @ Matrix.Rotation(ang, 4, 'Z'); o = objet(bm, ETOFFE, 'decor', True, 0, .5); o.matrix_world = M
    bm = bmesh.new() # un phare brodé
    for pts in ([(-.16, -1.45), (.16, -1.45), (.09, -.72), (-.09, -.72)], [(-.14, -.68), (.14, -.68), (.1, -.5), (-.1, -.5)], [(-.13, -.46), (.13, -.46), (0, -.28)], [(.2, -.55), (.48, -.42), (.48, -.7)], [(-.2, -.55), (-.48, -.42), (-.48, -.7)]):
        f = bm.faces.new([bm.verts.new((x, -.24 - .10 * math.sin(-z / L * 5 + 1) * -z / L, h + z)) for x, z in pts]); 
        if f.normal.y > 0: f.normal_flip()
    o = objet(bm, OR, 'decor', False, 0, .5); o.matrix_world = M; o = tour([(.05, -.8), (.05, .8)], FER, n=8, mat=M @ Matrix.Translation((0, -.14, h + .03)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
banniere(cg * .935, 0.0, 4.5); banniere(cd * .935, 0.0, 4.5)
# ---- L'arbre en fleurs
feuilles = []
def branche(p, d, r, L, prof):
    q = p; n = 4; pts = [(p, r)]
    for i in range(n): d = (d + Vector((R.uniform(-.25, .25), R.uniform(-.25, .25), R.uniform(-.02, .25)))).normalized(); q = q + d * L / n; pts.append((q, r * (1 - .4 * (i + 1) / n)))
    bm = bmesh.new(); A = []
    for i, (c, rr) in enumerate(pts):
        t = ((pts[min(i + 1, n)][0] - pts[max(i - 1, 0)][0])).normalized(); u = t.orthogonal().normalized(); v = t.cross(u); u = Vector((1, 0, 0)) - t * t.x; u.normalize(); v = t.cross(u); A.append([bm.verts.new(c + (u * math.cos(6.283 * k / 7) + v * math.sin(6.283 * k / 7)) * rr) for k in range(7)])
    for a, b in zip(A, A[1:]):
        for k in range(7): bm.faces.new((a[k], a[(k + 1) % 7], b[(k + 1) % 7], b[k]))
    objet(bm, BOIS, 'decor', True, 0, .5)
    if prof == 0 or prof == 1: feuilles.append((q, R.uniform(1.0, 1.45)))
    if prof > 0:
        for k in range(3): branche(pts[-1][0] if k else pts[-2][0], (d + Vector((math.cos(k * 2.1 + r * 40), math.sin(k * 2.1 + r * 40), R.uniform(0, .5))) * .95).normalized(), pts[-1][1] * .8, L * .72, prof - 1)
branche(Vector((-9.0, 3.6, -.3)), Vector((.25, -.05, 1)), .42, 2.9, 2); branche(Vector((9.6, 5.2, -.4)), Vector((-.2, .1, 1)), .34, 2.3, 1)
SOL = Vector((-.55, -.42, .72)).normalized() # vers le soleil
vb = bmesh.new(); vc = vb.loops.layers.float_color.new('Color'); vu = vb.loops.layers.uv.new('UVMap')
def lame(pts, coul, souple):
    f = vb.faces.new([vb.verts.new(p) for p in pts])
    for lo, c, s in zip(f.loops, coul, souple): lo[vc] = (*c, 1); lo[vu].uv = (s, R_ph)
centre = sum((c for c, _ in feuilles[:9]), Vector()) / 9
def mel3(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
ROSE = [rgb('8c3f78'), rgb('d9668f'), rgb('ffa9b4'), rgb('ffe3d6')]
for c, r in feuilles:
    for _ in range(int(150 * r)):
        v = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); p = c + Vector((v.x * r, v.y * r, v.z * r * .72)) * R.uniform(.72, 1.05); lum = max(0, min(1, .5 + .55 * v.dot(SOL) + R.uniform(-.12, .12))) * 2.99; k = int(lum); col = mel3(ROSE[k], ROSE[min(3, k + 1)], (lum - k) ** 2)
        u = (v.orthogonal() + Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * .7).normalized(); w = v.cross(u).normalized(); t = R.uniform(.15, .27); R_ph = R.random(); lame([p - u * t, p - w * t * .55, p + u * t, p + w * t * .55], [col] * 4, [.5] * 4)
HB = [rgb('3f6e36'), rgb('86ad45'), rgb('d8d873')]
for _ in range(1900):
    a = R.uniform(0, 6.283); r = 8.15 + abs(R.gauss(0, 1.5)); x, y = r * math.cos(a), r * math.sin(a)
    if r > 12 or (y > 9.6): continue
    if y < -4 and r < 9: continue
    z = h_sol(x, y) - .05; R_ph = R.random(); h = R.uniform(.22, .5) * (1.3 if noise.noise(Vector((x, y, 3))) > .1 else .8); q = R.uniform(-.14, .14); b = R.uniform(0, 3.14); dx, dy = math.cos(b) * .035, math.sin(b) * .035; hb = R.uniform(.3, 1)
    lame([(x - dx, y - dy, z), (x + dx, y + dy, z), (x + q, y + q * .5, z + h)], [HB[0], HB[0], mel3(HB[1], HB[2], hb)], [0, 0, 1])
for _ in range(240): # fleurs et pétales tombés
    a = R.uniform(0, 6.283); r = R.uniform(8.3, 11); x, y = r * math.cos(a), r * math.sin(a); z = h_sol(x, y) + R.uniform(.12, .3); R_ph = R.random(); t = .07; c = rgb(R.choice(['ffffff', 'ffe08a', 'ffb3c4'])); lame([(x - t, y, z), (x, y - t, z + .03), (x + t, y, z), (x, y + t, z + .03)], [c] * 4, [.6] * 4)
for _ in range(130): x, y = R.gauss(-5.5, 2.4), R.gauss(2.5, 2.4); t = R.uniform(.05, .09); b = R.uniform(0, 3); R_ph = 0; c = mel3(ROSE[1], ROSE[3], R.random()); u, v = math.cos(b) * t, math.sin(b) * t; math.hypot(x, y) < 7.6 and lame([(x - u, y - v, .045), (x + v * .5, y - u * .5, .05), (x + u, y + v, .045), (x - v * .5, y + u * .5, .05)], [c] * 4, [0] * 4)
# ombre portée des feuillages pendant la cuisson
me = bpy.data.meshes.new('vivant'); vb.to_mesh(me); vb.free(); viv = bpy.data.objects.new('vivant', me); sc.collection.objects.link(viv); mv = bpy.data.materials.new('vivant'); mv.use_nodes = True; me.materials.append(mv); mv.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.7, .3, .35, 1)
# ---- Le phare, sur son îlot
av = set(sc.collection.all_objects); bpy.ops.import_scene.gltf(filepath=PHARE); ph = [o for o in sc.collection.all_objects if o not in av and o.type == 'MESH']
for o in ph: o.matrix_world = Matrix.Translation((8.6, 33, -5.5)) @ Matrix.Scale(.36, 4) @ o.matrix_world; o.parent = None; [md for md in ()]; groupes['decor'].append(o); ca = o.data.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT'); [setattr(d, 'color', (.5, .5, .5, 1)) for d in ca.data]
for i in range(5): roc((8.6 + R.uniform(-2.6, 2.6), 33 + R.uniform(-2, 2), -7.2), (5, 4.5, R.uniform(3, 4.4)), FALAISE, 500 + i)
# ---- Lumière et cuisson
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ECH; sc.cycles.max_bounces = 4; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .50, .86, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
s = bpy.data.lights.new('s', 'SUN'); s.energy = 2.9; s.color = (1, .80, .56); s.angle = .03; so = bpy.data.objects.new('s', s); so.rotation_euler = SOL.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)
for f in feux: l = bpy.data.lights.new('f', 'POINT'); l.energy = 60; l.color = (1, .5, .2); l.shadow_soft_size = .2; o = bpy.data.objects.new('f', l); o.location = Vector(f) + Vector((0, 0, .3)); sc.collection.objects.link(o)
for nom, l in groupes.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in l: o.select_set(True)
    bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; o.name = nom; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bm = bmesh.new(); bm.from_mesh(o.data) # rien sous les dalles
    if nom == 'sol': bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.5 or max(v.co.z for v in f.verts) < -.25], context='FACES')
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    if nom == 'sol': bpy.ops.object.mode_set(mode='OBJECT'); [setattr(lu, 'uv', (.5 + v.x / 16.6, .5 + v.y / 16.6)) for lu, v in ((o.data.uv_layers[0].data[lo.index], o.data.vertices[lo.vertex_index].co) for lo in o.data.loops)]
    else: bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0015, area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
    if nom == 'sol': # photographié d'en haut : dalles et joints partagent la même image
        for x in list(sc.collection.all_objects): x.visible_camera = x is o
        ca = bpy.data.cameras.new('c'); ca.type = 'ORTHO'; ca.ortho_scale = 16.6; co = bpy.data.objects.new('c', ca); co.location = (0, 0, 30); sc.collection.objects.link(co); sc.camera = co; r = sc.render; r.resolution_x = r.resolution_y = TAILLE; r.resolution_percentage = 100; r.film_transparent = False; sc.view_settings.view_transform = 'Standard'; sc.cycles.use_denoising = True; r.image_settings.file_format = 'PNG'; r.filepath = f'{OUT}/sol.png'; bpy.ops.render.render(write_still=True); print('photo du sol', flush=True)
        for x in list(sc.collection.all_objects): x.visible_camera = True
        o.data.color_attributes.remove(o.data.color_attributes['teinte']); o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new(nom)); continue
    im = bpy.data.images.new(nom, TAILLE, TAILLE); im.generated_color = (.4, .35, .3, 1)
    for m in o.data.materials: nd = m.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; m.node_tree.nodes.active = nd
    print(nom, len(o.data.polygons), 'triangles', flush=True); bpy.ops.object.bake(type='COMBINED', margin=4, use_clear=False); im.filepath_raw = f'{OUT}/{nom}.png'; im.file_format = 'PNG'; im.save(); print('cuit', nom, flush=True)
    o.data.color_attributes.remove(o.data.color_attributes['teinte']); o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new(nom))
print('vivant', len(viv.data.polygons)); bpy.ops.object.select_all(action='DESELECT')
for n in ('sol', 'decor', 'vivant'): bpy.data.objects[n].select_set(True)
viv.data.materials.clear(); bpy.ops.export_scene.gltf(filepath=f'{OUT}/arene.glb', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=False); print('feux', feux)
