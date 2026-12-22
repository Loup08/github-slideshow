"""Le salon de la pub, modelé en Python dans Blender.  python build.py <textures> <sortie> [--preview] [--bake groupe,groupe] [--export]
Repère d'un poste : x à droite, y vers le mur, z en haut ; la caméra arrive par -y.  Groupes cuits : floor, shell, st0..st7, hall."""
import bpy, bmesh, math, sys, os, random, time
from mathutils import Vector, Matrix
import addon_utils
TEX, OUT = sys.argv[1], sys.argv[2]; ARGS = sys.argv[3:]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles', default_set=True); addon_utils.enable('io_scene_gltf2', default_set=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'
KL = 3.2; TAU = math.tau; rnd = random.Random(4); GROUPS = {}; DYN = []; HIDE = []
def srgb(h): h = h.lstrip('#'); return tuple((lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
MATS = {}
def mat(name, col='#888888', r=.5, m=0, img=None, coat=0, emit=None, es=1, nrm=None, ns=.5, scale=None):
    if name in MATS: return MATS[name]
    a = bpy.data.materials.new(name); a.use_nodes = True; nt = a.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(col), 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    def im(f, cs='sRGB'):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEX, f + '.png'), check_existing=True); t.image.colorspace_settings.name = cs; return t
    if img: nt.links.new(im(img).outputs[0], b.inputs['Base Color'])
    if nrm: n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs[0].default_value = ns; nt.links.new(im(nrm, 'Non-Color').outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value = (*srgb(emit), 1); b.inputs['Emission Strength'].default_value = es
    MATS[name] = a; return a
GOLD = mat('gold', '#e2b25a', .24, 1); GOLDS = mat('goldsoft', '#c9973f', .42, 1); WALNUT = mat('walnut', r=.38, img='wood', coat=.5); LACQ = mat('lacquer', '#150608', .25, 0, coat=1)
LEATHER = mat('leather', '#3a0b12', .46, 0, nrm='leather_n', ns=.5, coat=.15); LEATHERK = mat('leatherk', '#17100f', .46, 0, nrm='leather_n', ns=.5, coat=.15); VELVET = mat('velvet', '#7d0c20', .9); BRASS = mat('brass', '#b98a3a', .3, 1); CHROME = mat('chrome', '#c9ccd2', .12, 1)
MARBLE = mat('marble', r=.14, img='marble', coat=.4); CARPET = mat('carpet', r=.97, img='carpet'); DAMASK = mat('damask', r=.75, img='damask'); PLASTER = mat('plaster', '#57302b', .8); PLASTERD = mat('plasterd', '#1a0c0d', .85)
BULB = mat('E_bulb', '#fff0cc', .4, emit='#ffcf8a', es=14); SHADEIN = mat('E_shade', '#fff2d8', .5, emit='#ffd9a0', es=9); COVE = mat('E_cove', '#fff0cc', .5, emit='#ffb860', es=7); CRYSTAL = mat('crystal', '#ffffff', .03, 0, coat=1); BLACK = mat('black', '#070607', .5)
IVORY = mat('ivory', '#efe6d2', .3, coat=.5); SHADE = mat('shadegreen', '#0c3d2a', .22, 0, coat=1)
CUR = None   # current group name
def link(o, dyn=False):
    sc.collection.objects.link(o)
    if dyn: DYN.append(o)
    elif CUR: GROUPS.setdefault('pr' + CUR[2:] if CUR[:2] == 'st' and o.name.startswith(('chip', 'card')) else CUR, []).append(o)   # small props are lit live
    return o
def obj(name, me, m, M=None, smooth=True, dyn=False):
    for x in (m if isinstance(m, (list, tuple)) else [m]): me.materials.append(x)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); o.matrix_world = (BASE @ M) if M is not None else BASE.copy(); return link(o, dyn)
BASE = Matrix.Identity(4); T = lambda x=0, y=0, z=0: Matrix.Translation((x, y, z)); R = lambda a, ax='Z': Matrix.Rotation(a, 4, ax); S = lambda x, y=None, z=None: Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))
def sharp(o, deg=35):
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); 
    for e in bm.edges: e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(deg))
    bm.to_mesh(me); bm.free(); return o
def uvbox(me, k=1.0):   # triplanar box projection in metres
    uv = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; a = (v.y, v.z) if ax == 0 else (v.x, v.z) if ax == 1 else (v.x, v.y); uv.data[li].uv = (a[0] * k, a[1] * k)
def box(w, d, h, m, M=None, bev=.01, seg=3, dyn=False, k=1.0, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:] , offset=min(bev, min(w, d, h) * .49), segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); uvbox(me, k); return sharp(obj(name, me, m, M, dyn=dyn), 50)
def lathe(prof, m, M=None, n=64, a0=0, a1=TAU, flute=None, dyn=False, name='lathe', deg=40, uvs=(1, 1)):   # prof: [(r, z)…]
    full = abs(a1 - a0 - TAU) < 1e-6; cols = n if full else n + 1; V = []; F = []; L = [0]
    for i in range(1, len(prof)): L.append(L[-1] + math.dist(prof[i], prof[i - 1]))
    for r, z in prof:
        for j in range(cols):
            a = a0 + (a1 - a0) * j / n; q = r * (1 - (flute[1] * (.5 + .5 * math.cos(a * flute[0])) ** 2 if flute else 0)); V.append((q * math.cos(a), q * math.sin(a), z))
    for i in range(len(prof) - 1):
        for j in range(n): b = (j + 1) % cols; F.append((i * cols + j, i * cols + b, (i + 1) * cols + b, (i + 1) * cols + j))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for q, li in enumerate(p.loop_indices): vi = me.loops[li].vertex_index; i, j = divmod(vi, cols); jj = p.index % n + (1 if q in (1, 2) else 0); uv.data[li].uv = (jj / n * uvs[0], L[i] / max(L[-1], 1e-6) * uvs[1])
    me.validate(); return sharp(obj(name, me, m, M, dyn=dyn), deg)
def disc(r, m, M=None, n=96, a0=0, a1=TAU, r0=0, dyn=False, name='disc', rr=None):   # flat, uv = picture seen from above
    rr = rr or r; V = []; F = []; cols = n + 1
    for q in (r0, r):
        for j in range(cols): a = a0 + (a1 - a0) * j / n; V.append((q * math.cos(a), q * math.sin(a), 0))
    F = [(j, cols + j, cols + j + 1, j + 1) for j in range(n)]; me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); uv = me.uv_layers.new(name='UVMap')
    for l in me.loops: v = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (.5 + v.x / rr / 2, .5 + v.y / rr / 2)
    return obj(name, me, m, M, dyn=dyn)
def quad(w, h, m, M=None, dyn=False, name='quad', uv=(0, 0, 1, 1)):   # in the xy plane
    me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='UVMap')
    for i, c in enumerate([(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])]): u.data[i].uv = c
    return obj(name, me, m, M, dyn=dyn)
def shape(pts, h, m, M=None, bev=0, seg=4, uvf=None, dyn=False, name='shape'):   # extruded outline, top and bottom, bevelled
    bm = bmesh.new(); vs = [bm.verts.new((x, y, 0)) for x, y in pts]; f = bm.faces.new(vs); f.normal_update()
    if f.normal.z < 0: f.normal_flip()
    if h:
        g = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > 1], offset=bev, segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); uvbox(me)
    if uvf:
        u = me.uv_layers[0]
        for l in me.loops: v = me.vertices[l.vertex_index].co; u.data[l.index].uv = uvf(v.x, v.y)
    return sharp(obj(name, me, m, M, dyn=dyn), 45)
def tube(pts, r, m, M=None, closed=False, n=12, dyn=False, name='tube', prof=None):   # sweep a circle (or a profile in (side, up)) along points
    P = [Vector(p) for p in pts]; N = len(P); V = []; F = []; pr = prof or [(r * math.cos(k / n * TAU), r * math.sin(k / n * TAU)) for k in range(n)]; K = len(pr); up0 = Vector((0, 0, 1))
    for i, p in enumerate(P):
        t = (P[(i + 1) % N] - P[i - 1]) if closed or 0 < i < N - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2]); t.normalize(); up = up0 if abs(t.z) < .95 else Vector((0, 1, 0)); s = t.cross(up).normalized(); u = s.cross(t).normalized()
        if not prof and i and not closed: s = (s0 - t * s0.dot(t)).normalized(); u = s.cross(t).normalized()   # pas de torsion d'un anneau à l'autre
        s0 = s
        for a, b in pr: V.append(p + s * a + u * b)
    for i in range(N if closed else N - 1):
        for k in range(K): a, b = i * K + k, i * K + (k + 1) % K; c, d = ((i + 1) % N) * K + (k + 1) % K, ((i + 1) % N) * K + k; F.append((a, b, c, d))
    if not closed: F += [tuple(range(K)), tuple(reversed(range((N - 1) * K, N * K)))]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); uvbox(me, 2); return sharp(obj(name, me, m, M, dyn=dyn), 55)
def ball(r, m, M=None, seg=24, dyn=False, name='ball'):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r, calc_uvs=True); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if not me.uv_layers: uvbox(me)
    return obj(name, me, m, M, dyn=dyn)
FONT = bpy.data.fonts.load(os.path.join(TEX, 'Cinzel.ttf'))
def text(t, size, depth, m, M=None, bev=.006, fit=None, dyn=False, name='text', res=6):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = t; cu.font = FONT; cu.size = size; cu.extrude = depth; cu.bevel_depth = bev; cu.bevel_resolution = 3; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = res
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear()
    if fit: w = max(v.co.x for v in me.vertices) - min(v.co.x for v in me.vertices); k = min(1, fit / w); me.transform(S(k, k, 1))
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    uvbox(me); return sharp(obj(name, me, m, M, dyn=dyn), 30)
def area(x, y, z, w, h, e, col='#ffd9a4', rot=(0, 0, 0), name='area', spread=math.pi):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h; l.energy = e * KL; l.color = srgb(col); l.spread = spread; o = bpy.data.objects.new(name, l); o.matrix_world = BASE @ T(x, y, z) @ R(rot[2]) @ R(rot[1], 'Y') @ R(rot[0], 'X'); sc.collection.objects.link(o); return o
def point(x, y, z, e, col='#ffc680', r=.05): l = bpy.data.lights.new('pt', 'POINT'); l.energy = e * KL; l.color = srgb(col); l.shadow_soft_size = r; o = bpy.data.objects.new('pt', l); o.matrix_world = BASE @ T(x, y, z); sc.collection.objects.link(o); return o
def spot(x, y, z, e, deg, col='#ffe2b4', r=.08, blend=.6, rot=(0, 0, 0)): l = bpy.data.lights.new('sp', 'SPOT'); l.energy = e * KL; l.color = srgb(col); l.shadow_soft_size = r; l.spot_size = math.radians(deg); l.spot_blend = blend; o = bpy.data.objects.new('sp', l); o.matrix_world = BASE @ T(x, y, z) @ R(rot[1], 'Y') @ R(rot[0], 'X'); sc.collection.objects.link(o); return o

# ---------- props
CR, CT = .0325, .0052   # chip radius, half thickness (a little larger than life so they read on a phone)
CHIPP = [(0, CT), (CR * .66, CT), (CR * .70, CT * .86), (CR * .93, CT * .92), (CR * .985, CT * .7), (CR, CT * .3), (CR, -CT * .3), (CR * .985, -CT * .7), (CR * .93, -CT), (0, -CT)]
CHIPM = {k: mat('chip_' + k, r=.36, img='chip-' + k, coat=.35) for k in ('red', 'blue', 'green', 'black', 'violet')}; CHIPE = {k: mat('chipe_' + k, r=.4, img='chipedge-' + k, coat=.35) for k in CHIPM}
def chips(x, y, z, n, k, s=1.0):
    for i in range(n):
        kk = k if isinstance(k, str) else k[i]; o = lathe([(p[0] * s, p[1] * s) for p in CHIPP], [CHIPM[kk], CHIPE[kk]], T(x + rnd.uniform(-.0015, .0015), y + rnd.uniform(-.0015, .0015), z + CT * s * (2 * i + 1)) @ R(rnd.uniform(0, 6)), n=36, name='chip'); me = o.data; u = me.uv_layers[0]
        for p in me.polygons:
            c = p.center; top = p.normal.z > .5 or (c.x ** 2 + c.y ** 2) ** .5 < CR * s * .9
            if top or p.normal.z < -.5:
                p.material_index = 0
                for li in p.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; u.data[li].uv = (.5 + v.x / (2 * CR * s), .5 + v.y / (2 * CR * s))
            else: p.material_index = 1
CARDW = .064
def cardpts(w, r=.045, n=5): h = w * 1.4; rr = w * r * 1.3; return [(sx * (w / 2 - rr) + rr * math.cos(a), sy * (h / 2 - rr) + rr * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [math.pi / 2 * (a0 + j / n) for j in range(n + 1)]]
def playcard(x, y, z, rot, name, w=CARDW * 1.35, tilt=0): return shape(cardpts(w), .0006, mat('c_' + name, r=.42, img='card-' + name, coat=.2), T(x, y, z) @ R(rot) @ R(tilt, 'X'), uvf=lambda a, b: (.5 + a / w, .5 + b / (w * 1.4)), name='card')
def stool(x, y, m=LEATHER, h=.74):
    M = T(x, y, 0); lathe([(0, .0), (.21, 0), (.215, .012), (.2, .022), (.06, .04), (.028, .07), (.024, h - .1), (.05, h - .07), (.15, h - .05)], GOLD, M, n=40); lathe([(.12, h - .055), (.19, h - .05), (.205, h - .02), (.205, h + .02), (.19, h + .045), (.13, h + .06), (0, h + .064)], m, M, n=40); tube([(.15 * math.cos(a / 24 * TAU), .15 * math.sin(a / 24 * TAU), .27) for a in range(24)], .011, GOLD, M, closed=True, n=8)
    for a in range(3): tube([(.02 * math.cos(a * TAU / 3), .02 * math.sin(a * TAU / 3), .27), (.15 * math.cos(a * TAU / 3), .15 * math.sin(a * TAU / 3), .27)], .008, GOLD, M, n=8)
def rrpts(w, d, r, n=10): return [(sx * (w / 2 - r) + r * math.cos(a), sy * (d / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [math.pi / 2 * (a0 + j / n) for j in range(n + 1)]]
RAILP = lambda s: [(s * (.075 * math.cos(a)), .05 * math.sin(a)) for a in [k / 14 * TAU for k in range(14)]]
HT = .86   # height of the cloth
def felttable(w, d, felt, r=.28, rail=LEATHER):
    f = mat('f_' + felt, r=.95, img=felt, nrm='felt_n', ns=.25); shape(rrpts(w, d, r), 0, f, T(0, 0, HT), uvf=lambda x, y: (.5 + x / w, .5 + y / d), name='cloth')
    shape(rrpts(w + .34, d + .34, r + .17), .09, WALNUT, T(0, 0, HT - .115), bev=.02); pts = [(x, y, HT + .012) for x, y in rrpts(w + .13, d + .13, r + .065)]; tube(pts, 0, rail, closed=True, prof=RAILP(1)); tube([(x, y, HT + .006) for x, y in rrpts(w - .005, d - .005, r)], .006, GOLD, closed=True, n=8)
    tube([(x, y, HT - .1) for x, y in rrpts(w + .345, d + .345, r + .172)], .009, GOLD, closed=True, n=8)
    for s in (-1, 1): lathe([(0, 0), (.3, 0), (.31, .03), (.29, .05), (.16, .1), (.11, .18), (.13, .34), (.15, .46), (.12, .58), (.16, .68), (.26, HT - .11), (0, HT - .11)], WALNUT, T(s * w * .27, 0, 0), n=48); lathe([(.302, .012), (.318, .02), (.302, .035)], GOLD, T(s * w * .27, 0, 0), n=48); lathe([(.155, .45), (.166, .46), (.155, .475)], GOLD, T(s * w * .27, 0, 0), n=48)
def bowl(x, y, z, r, inner, rim=True):
    lathe([(r * .80, z - .012), (r * .84, z + .012), (r * .95, z + .035), (r * .985, z + .062), (r * 1.0, z + .075), (r * 1.05, z + .082), (r * 1.1, z + .07), (r * 1.13, z + .02), (r * 1.13, z - .06)][::-1], WALNUT, T(x, y, 0), n=96); tube([(x + r * 1.01 * math.cos(a / 72 * TAU), y + r * 1.01 * math.sin(a / 72 * TAU), z + .08) for a in range(72)], .005, GOLD, closed=True, n=8)
    for k in range(8): a = (k + .5) / 8 * TAU; o = ball(.016, GOLD, T(x + r * .9 * math.cos(a), y + r * .9 * math.sin(a), z + .03) @ R(a + (0 if k % 2 else 1.57)) @ S(1.6, .55, .4), 12, name='deflector')
def pendant(x, y, z, r=.3, e=60, m=SHADE):
    M = T(x, y, z); lathe([(.03, .2), (.05, .19), (.06, .15), (r * .55, .11), (r * .9, .02), (r, -.03)][::-1], m, M, n=56); lathe([(r * .985, -.031), (r * .88, .012), (r * .53, .1), (0, .12)], SHADEIN, M, n=56); lathe([(r, -.038), (r * 1.02, -.03), (r, -.022)], GOLD, M, n=56); lathe([(.0, .3), (.02, .29), (.035, .24), (.034, .19)], GOLD, M, n=24); tube([(0, 0, .28), (0, 0, 5.4 - z)], .007, GOLD, M, n=8); spot(x, y, z - .02, e, 125, r=.12, blend=.8)
def shoe(x, y, rot=0): M = T(x, y, HT) @ R(rot); shape([(-.06, -.1), (.06, -.1), (.06, .12), (-.06, .12)], .085, LACQ, M, bev=.012); box(.085, .1, .012, GOLD, M @ T(0, -.115, .028) @ R(-.5, 'X'), bev=.004); playM = M @ T(0, -.125, .038) @ R(-.5, 'X'); o = shape(cardpts(.08), .001, mat('c_back', r=.42, img='card-back', coat=.2), playM, uvf=lambda a, b: (.5 + a / .08, .5 + b / .112), name='card')
def chiptray(x, y, w=.5):
    shape(rrpts(w, .13, .015, 4), .014, LACQ, T(x, y, HT), bev=.004); ks = ['violet', 'black', 'green', 'blue', 'red', 'red', 'blue', 'green']
    for i, k in enumerate(ks): 
        for j in range(9): lathe([(p[0] * .82, p[1] * .9) for p in CHIPP], CHIPE[k], T(x - w / 2 + .035 + i * (w - .07) / 7, y - .046 + j * .0115, HT + .024) @ R(math.pi / 2, 'X'), n=20, name='chip')

# ---------- the rotunda
APO, WH = 10.0, 5.0; NB = 8; RS = 7.0; NAMES = ['Roulette', 'La Boule', 'Machines à sous', 'Punto Banco', 'Vidéo poker', 'Stud Poker', 'Billard', 'Blackjack']
def room():
    global CUR, BASE
    CUR = 'floor'; disc(11.2, CARPET, T(0, 0, 0), n=64)
    for me in [GROUPS['floor'][0].data]:
        for d in me.uv_layers[0].data: d.uv = (d.uv[0] * 11, d.uv[1] * 11)
    lathe([(2.02, .0), (2.02, .012), (1.94, .014), (1.94, 0)], GOLD, n=96); disc(1.94, MARBLE, T(0, 0, .013), n=96)
    CUR = 'shell'; half = APO * math.tan(math.pi / NB)
    for i in range(NB):
        BASE = R(-i / NB * TAU) @ T(0, APO, 0)
        quad(2 * half, 3.9, DAMASK, T(0, 0, 1.05 + 1.95) @ R(math.pi / 2, 'X'), uv=(0, 0, 2 * half / .95, 3.9 / .95)); box(2 * half, .06, 1.05, WALNUT, T(0, -.02, .525), bev=0, k=.8)
        for x in [-3.45 + .985 * k for k in range(8)]: box(.8, .05, .62, WALNUT, T(x, -.055, .56), bev=.022, k=.8); tube([(x + a, -.085, .56 + b) for a, b in rrpts(.62, .44, .01, 1)], .007, GOLDS, closed=True, n=6)
        box(2 * half, .1, .16, WALNUT, T(0, -.05, .08), bev=.02); box(2 * half, .09, .07, WALNUT, T(0, -.05, 1.07), bev=.02); box(2 * half, .1, .018, GOLD, T(0, -.055, 1.115), bev=.006)
        # arch
        w, h0 = 1.95, 2.55; arch = [(-w, 1.12)] + [(-w, h0)] + [(-w * math.cos(a / 40 * math.pi), h0 + 1.75 * math.sin(a / 40 * math.pi)) for a in range(1, 40)] + [(w, h0), (w, 1.12)]
        tube([(x, -.02, z) for x, z in arch], 0, GOLD, prof=[(-.10, -.02), (-.10, .0), (-.07, .07), (-.03, .09), (.0, .06), (.035, .1), (.07, .08), (.09, .03), (.09, -.02)] if False else [(.09, 0), (.085, .05), (.045, .075), (.02, .045), (-.02, .05), (-.05, .085), (-.085, .05), (-.09, 0)], n=8)
        for s in (-1, 1):   # velvet curtains inside the arch
            n = 72; V = []; F = []; x0, x1 = s * 1.86, s * 1.22
            for zi in range(13):
                z = 1.12 + zi / 12 * 2.75; tie = math.exp(-((z - 1.9) / .33) ** 2)
                for j in range(n + 1): u = j / n; xe = x0 + (x1 - x0) * (1 - .62 * tie) ; x = x0 + (xe - x0) * u; V.append((x, -.13 - .055 * math.sin(u * TAU * 5.5 + .3 * math.sin(z * 2)) * (1 - .45 * tie), z))
            for a in range(12):
                for j in range(n): k = a * (n + 1) + j; F.append((k, k + 1, k + n + 2, k + n + 1))
            me = bpy.data.meshes.new('curtain'); me.from_pydata(V, [], F); uvbox(me); obj('curtain', me, VELVET); tube([(s * 1.9, -.2, 1.9), (s * 1.74, -.225, 1.86), (s * 1.6, -.2, 1.9)], .018, GOLD, n=8)
            # sconces outside the arch
            M = T(s * 2.72, 0, 2.55); lathe([(0, 0), (.06, 0), (.07, .015), (.05, .03), (0, .035)], GOLD, M @ R(math.pi / 2, 'X') @ S(1, 1.6, 1), n=32); tube([(0, -.02, 0), (0, -.1, -.05), (0, -.17, -.02), (0, -.18, .06)], .011, GOLD, M, n=8); lathe([(.028, .06), (.05, .07), (.03, .085), (0, .085)], GOLD, M @ T(0, -.18, 0), n=24); lathe([(.055, .1), (.075, .2), (.095, .33)], mat('E_sconce', '#fff0cc', .6, emit='#ffc67e', es=4), M @ T(0, -.18, 0), n=32); point(s * 2.72, -.2, 2.95, 9, r=.06); point(s * 2.72, -.2, 2.6, 4, r=.05)
        text(NAMES[i], .56 if len(NAMES[i]) < 12 else .5, .035, GOLD, T(0, -.2, 2.62) @ R(math.pi / 2, 'X'), bev=.012, fit=2.3, name='sign'); area(0, -.1, 2.62, 2.3, .34, 9, '#ffb45c', (math.pi / 2, 0, 0), 'halo')   # halo aimed at the wall
        area(0, -.22, 4.12, 1.6, .12, 38, '#ffcb8a', (.12, 0, 0), 'graze'); spot(0, -2.4, 4.7, 60, 34, r=.05, rot=(-.86, 0, 0)); [spot(q, -1.3, 4.75, 70, 60, r=.1, rot=(-.32, 0, 0)) for q in (-1.55, 1.55)]; [spot(q, -.55, .1, 26, 70, r=.06, rot=(math.pi - .2, 0, 0)) for q in (-2.72, 2.72)]
        # cornice and cove
        box(2 * half + .1, .3, .12, WALNUT, T(0, -.13, WH - .02), bev=.03); box(2 * half, .34, .03, GOLD, T(0, -.15, WH + .05), bev=.01); box(2 * half - .2, .06, .025, COVE, T(0, -.27, WH + .1), bev=0); area(0, -.25, WH + .16, 7.4, .1, 70, '#ffb868', (math.pi, 0, 0), 'cove')
        # column in the corner
        BASE = R(-(i + .5) / NB * TAU) @ T(0, APO / math.cos(math.pi / NB) - .62, 0)
        lathe([(.36, .34), (.355, 1.2), (.34, 2.6), (.315, 4.35)], MARBLE, n=120, flute=(20, .07), deg=60, uvs=(1.5, 3)); lathe([(.0, .0), (.54, 0), (.54, .12), (.5, .15), (.5, .2), (.46, .24), (.47, .28), (.42, .32), (.37, .345)], MARBLE, n=64); lathe([(.471, .245), (.482, .26), (.471, .28)], GOLD, n=64)
        lathe([(.31, 4.34), (.345, 4.36), (.345, 4.4), (.325, 4.42), (.34, 4.5), (.43, 4.72), (.5, 4.8), (.5, 4.88), (.54, 4.9), (.54, 5.0)], GOLD, n=64, flute=(16, .05)); lathe([(.36, .34), (.385, .36), (.36, .39)], GOLD, n=64)
    BASE = Matrix.Identity(4)
    lathe([(11, WH + .02), (9.9, WH + .05), (9.7, WH + .5), (8.6, WH + .86), (8.2, WH + .9), (8.1, WH + 1.0), (6.0, WH + 1.42), (5.7, WH + 1.45), (5.6, WH + 1.54), (3.0, WH + 1.82), (2.7, WH + 1.84), (2.6, WH + 1.92), (0, WH + 2.0)][::-1], PLASTER, n=96, deg=80)
    for r, z in ((8.3, .885), (5.8, 1.44), (2.8, 1.835)): lathe([(r - .06, WH + z), (r, WH + z - .05), (r + .06, WH + z)], GOLD, n=96)
    for k in range(24): a = k / 24 * TAU; tube([(q * math.cos(a), q * math.sin(a), WH + z - .012) for q, z in ((8.05, 1.0), (7, 1.22), (6.05, 1.41))], .02, GOLD, n=6); tube([(q * math.cos(a), q * math.sin(a), WH + z - .012) for q, z in ((5.55, 1.55), (4.3, 1.68), (3.05, 1.815))], .018, GOLD, n=6)
    for k in range(24): a = (k + .5) / 24 * TAU; p = R(a) @ T(6.95, 0, WH + 1.2); ball(.045, BULB, p, 12, name='dl')
    # chandelier
    CUR = 'chand'; z0 = 4.35
    lathe([(0, z0 - .72), (.03, z0 - .7), (.05, z0 - .62), (.02, z0 - .55), (.05, z0 - .4), (.09, z0 - .3), (.03, z0 - .15), (.03, z0 + .5), (.08, z0 + .6), (.03, z0 + .7), (.02, WH + 1.95)], GOLD, n=32)
    for r, z, n in ((1.15, 0, 16), (.78, .36, 12), (.42, .68, 8)):
        lathe([(r - .02, z0 + z - .03), (r + .015, z0 + z - .02), (r + .015, z0 + z + .02), (r - .02, z0 + z + .03)], GOLD, n=96)
        for k in range(n):
            a = k / n * TAU; M = T(r * math.cos(a), r * math.sin(a), z0 + z); lathe([(.0, .02), (.035, .03), (.045, .05), (.02, .055)], GOLD, M, n=16); lathe([(.014, .055), (.014, .15)], IVORY, M, n=12); lathe([(0, .15), (.016, .17), (.012, .2), (0, .235)], BULB, M, n=12)
            tube([(.03 * math.cos(a), .03 * math.sin(a), z0 + z - .22), (r * .6 * math.cos(a), r * .6 * math.sin(a), z0 + z - .16), (r * math.cos(a), r * math.sin(a), z0 + z)], .011, GOLD, n=6)
        for k in range(n * 4):
            a = k / n / 4 * TAU; L = 5 if r > 1 else 4
            for j in range(L): o = ball(.017 if j < L - 1 else .028, CRYSTAL, T(r * math.cos(a), r * math.sin(a), z0 + z - .05 - j * .042) @ S(1, 1, 1.25 if j < L - 1 else 1.7), 8, name='cr'); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
    for k in range(40): a = k / 40 * TAU; [ball(.017, CRYSTAL, T(q * math.cos(a), q * math.sin(a), z), 8, name='cr') for q, z in [(1.1 * (1 - j / 9) + .05, z0 - .06 - .56 * math.sin(j / 9 * 1.57)) for j in range(1, 9)]]
    for a in range(4): point(.5 * math.cos(a * 1.57), .5 * math.sin(a * 1.57), z0 + .1, 95, '#ffd092', r=.35)

# ---------- the eight games
def st_roulette():
    felttable(2.5, 1.25, 'felt-roulette'); x, y, z, r = -.68, .0, HT + .02, .40; bowl(x, y, z, r, None)
    global DYNP; M = T(x, y, z - .005); rot = [lathe([(.0, .02), (r * .22, .02), (r * .56, .004)], WALNUT, M, n=64, dyn=True, name='rotor_cone'), disc(r * .80, mat('wheel', r=.25, img='wheel', coat=1), M @ T(0, 0, .003), r0=r * .5, dyn=True, name='rotor_ring')]
    rot += [lathe([(.05, .02), (.055, .03), (.03, .04), (.018, .06), (.024, .085), (.015, .11), (.03, .125), (.018, .15), (0, .16)], GOLD, M, n=32, dyn=True, name='rotor_turret')]
    for k in range(4): rot.append(tube([(0, 0, .095), (.075 * math.cos(k * 1.571), .075 * math.sin(k * 1.571), .1)], .006, GOLD, M, n=8, dyn=True, name='rotor_arm')); rot.append(ball(.011, GOLD, M @ T(.078 * math.cos(k * 1.571), .078 * math.sin(k * 1.571), .1), 12, dyn=True, name='rotor_knob'))
    for k in range(37): a = (k + .5) / 37 * TAU; rot.append(box(r * .22, .0022, .010, GOLD, M @ R(a) @ T(r * .68, 0, .008), bev=0, dyn=True, name='rotor_fret'))
    ball(.0125, IVORY, T(x + r * .9, y, z + .035), 20, dyn=True, name='rball')
    cw = 2.5 * .53 / 13; X = lambda i: 2.5 * (.43 - .5) + (i + 1.5) * cw; Y = lambda q: 1.25 * (.5 - .17 - (q + .5) * .5 / 3)
    chips(X(4), Y(1), HT, 5, 'red'); chips(X(7), Y(0), HT, 3, 'blue'); chips(X(7) + cw / 2, Y(1), HT, 4, 'black'); chips(X(10), Y(2), HT, 6, 'green'); chips(X(1), Y(3), HT, 3, 'violet'); chips(X(9.5), Y(3), HT, 5, 'red')
    for i, k in enumerate(('red', 'blue', 'green', 'violet', 'black')): chips(.28 + i * .085, .49, HT, 9 - i, k)
    pendant(-.55, 0, 3.02, e=78); pendant(.65, 0, 3.02, e=78); [stool(a, b) for a, b in ((-1.75, -.1), (1.75, .1))]
def st_boule():
    felttable(2.5, 1.25, 'felt-boule'); x, y, z, r = -.62, 0, HT + .02, .44; bowl(x, y, z, r, None); disc(r * .82, mat('dish', r=.3, img='dish', coat=1), T(x, y, z + .002)); 
    lathe([(r * .30, 0), (r * .31, .01), (r * .30, .014)], GOLD, T(x, y, z), n=64)
    for j in range(18): a = -j / 18 * TAU; q = r * .82 * 330 / 512; tube([(x + q * math.cos(a) + .0345 * math.cos(b / 16 * TAU), y + q * math.sin(a) + .0345 * math.sin(b / 16 * TAU), z + .004) for b in range(16)], .003, GOLD, closed=True, n=6)
    ball(.021, mat('rubber', '#e9dfca', .5), T(x + r * .9, y, z + .045), 24, dyn=True, name='bball'); cw = 2.5 * .1; X = lambda i: 2.5 * (.46 - .5) + (i + .5) * cw
    chips(X(2), .02, HT, 6, 'red'); chips(X(1), .24, HT, 4, 'black'); chips(X(3), -.12, HT, 5, 'blue'); chips(X(0) - .05, -.36, HT, 4, 'violet'); chips(X(4), .24, HT, 3, 'green')
    pendant(-.55, 0, 3.02, e=78); pendant(.65, 0, 3.02, e=78); [stool(a, b) for a, b in ((-1.75, -.1), (1.75, .1))]
def st_slots():
    for q, (x, ry, k) in enumerate(((-.86, .3, 'blue'), (0, 0, 'red'), (.86, -.3, 'violet'))):
        global BASE; B0 = BASE; BASE = BASE @ T(x, .12 if x else 0, 0) @ R(ry); cm = mat('cab_' + k, {'blue': '#0b2a66', 'red': '#7a0a18', 'violet': '#35116a'}[k], .2, .3, coat=1)
        side = [(-.30, 0), (.30, 0), (.30, 1.78), (.12, 1.92), (-.10, 1.92), (-.16, 1.78), (-.12, 1.02), (-.30, .82), (-.34, .74), (-.30, .66), (-.26, .1), (-.30, .06)]
        shape([(b, a) for a, b in side], .70, cm, T(-.35, 0, 0) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1))), bev=.018)
        for s in (-1, 1): tube([(s * .352, a, b) for a, b in side], .011, GOLD, closed=True, n=8)
        z0, sl = 1.40, .052; F = T(0, -.148, z0) @ R(math.pi / 2 + sl, 'X')   # front plate, slightly leaning back
        shape(rrpts(.62, .72, .03, 5), .012, GOLD, F, bev=.005); shape(rrpts(.575, .36, .02, 5), .003, BLACK, F @ T(0, -.145, .012)); quad(.56, .28, mat('E_top_' + k, r=.4, img='slot-' + k), F @ T(0, .195, .0135), dyn=True, name='marq')
        for i in range(3):   # reels: a slice of a drum, texture scrolled in the film
            n = 14; V = []; Fc = []; w, rd = .165, .26
            for j in range(n + 1): a = (j / n - .5) * 1.42; V += [(-w / 2, rd * math.sin(a), rd * math.cos(a) - rd), (w / 2, rd * math.sin(a), rd * math.cos(a) - rd)]
            Fc = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(n)]; me = bpy.data.meshes.new('reel'); me.from_pydata(V, [], Fc); u = me.uv_layers.new(name='UVMap')
            for l in me.loops: a, b = divmod(l.vertex_index, 2); u.data[l.index].uv = (b, a / n * .375)
            obj(f'reel_{q}_{i}', me, mat(f'E_reel{q}{i}', r=.4, img=f'reel{i}'), F @ T((i - 1) * .178, -.145, .066), dyn=True)
        for i in (-1, 1): box(.011, .35, .055, GOLD, F @ T(i * .089, -.145, .042), bev=.004)
        for s in (-1, 1): box(.60, .02, .06, GOLD, F @ T(0, -.145 + s * .178, .04), bev=.006); box(.018, .37, .06, GOLD, F @ T(s * .284, -.145, .04), bev=.006)
        box(.55, .0025, .003, mat('E_line', '#ff3030', emit='#ff2020', es=3), F @ T(0, -.145, .0695), bev=0)
        for i in range(5): lathe([(0, .02), (.022, .019), (.026, .012), (.027, 0)], [mat('E_btn', '#ffd890', .3, emit='#ffb040', es=1.6), mat('E_btnr', '#ff4030', .3, emit='#ff2010', es=2)][i == 4], T(-.2 + i * .1, -.235, .925) @ R(.95, 'X'), n=24)
        box(.46, .02, .16, LACQ, T(0, -.292, .42), bev=.01); box(.34, .1, .05, CHROME, T(0, -.30, .2), bev=.02); lathe([(.035, 0), (.05, .02), (.03, .03), (.013, .04), (.011, .3)], CHROME, T(.37, -.02, 1.15) @ R(math.pi / 2, 'Y') @ R(0), n=24) if False else None
        L = T(.385, -.03, 1.08); lathe([(0, .04), (.04, .035), (.045, 0), (.045, -.02)], CHROME, L @ R(math.pi / 2, 'Y'), n=24); tube([(.03, 0, 0), (.05, -.02, .12), (.05, -.03, .36)], .011, CHROME, L, n=10); ball(.034, mat('knob', '#a30a14', .12, coat=1), L @ T(.05, -.03, .39), 20)
        lathe([(.05, 0), (.055, .02), (.05, .03), (.045, .13), (.0, .15)], mat('E_beacon', '#ffd0a0', .3, emit='#ff7a30', es=5), T(0, 0, 1.92), n=24)
        for i in range(18): a = i / 17; ball(.0095, BULB, F @ T(-.285 + .57 * a, .347, .014), 8)
        BASE = B0; stool(x * 1.05 + (.05 if x > 0 else -.05 if x < 0 else 0), -.78, h=.6) if x else None
    spot(0, -1.9, 3.7, 95, 60, r=.25, rot=(.62, 0, 0)); point(0, -.7, 1.5, 3, '#ffd0a0', .2)
def st_punto():
    felttable(2.5, 1.34, 'felt-punto', r=.5, rail=LEATHERK)
    for i, (n, r) in enumerate((('Rs', -.05), ('8h', .06))): playcard(-.075 + i * .125, .30, HT + .001 + i * .001, r, n, .108)
    for i, (n, r) in enumerate((('4c', .05), ('5d', -.04))): playcard(-.075 + i * .125, -.31, HT + .001 + i * .001, r, n, .108)
    shoe(.86, .2, -.5); chips(-.5, -.42, HT, 8, 'blue'); chips(-.42, -.45, HT, 5, 'red'); chips(.45, .42, HT, 6, 'violet'); chips(.53, .40, HT, 9, 'black'); chips(-.62, .38, HT, 4, 'green'); chiptray(0, .55, .55) if False else None
    pendant(-.55, 0, 3.02, e=78); pendant(.65, 0, 3.02, e=78); [stool(a, b, LEATHERK) for a, b in ((-1.75, -.1), (1.75, .1))]
def st_vpoker():
    global BASE
    for q, (x, ry) in enumerate(((-.52, .2), (.52, -.2))):
        B0 = BASE; BASE = BASE @ T(x, 0, 0) @ R(ry); cm = mat('cab_navy', '#0a1230', .2, .3, coat=1); side = [(-.32, 0), (.32, 0), (.32, 1.68), (.16, 1.78), (-.02, 1.78), (-.10, 1.66), (.02, 1.02), (-.36, .86), (-.40, .78), (-.34, .7), (-.28, .1), (-.32, .06)]
        shape([(b, a) for a, b in side], .84, cm, T(-.42, 0, 0) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1))), bev=.018)
        for s in (-1, 1): tube([(s * .422, a, b) for a, b in side], .011, GOLD, closed=True, n=8)
        ln = math.hypot(.12, .64); an = math.atan2(.12, .64); F = T(0, -.04, 1.34) @ R(-.0) @ R(math.pi / 2 - an if False else math.pi / 2 + an, 'X'); F = T(0, -.047, 1.34) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Rotation(an * 1.0, 4, 'X')
        shape(rrpts(.76, .60, .03, 5), .014, GOLD, F, bev=.006); shape(rrpts(.72, .545, .02, 5), .004, BLACK, F @ T(0, 0, .013)); quad(.70, .4922, mat(f'E_vp{q}', r=.3, img=f'vp{q}'), F @ T(0, 0, .0185), dyn=True, name='vscreen')
        for i in range(5): box(.085, .045, .022, mat('E_key', '#fff0c0', .3, emit='#ffd070', es=1.3), T(-.27 + i * .11, -.21, .952) @ R(.4, 'X'), bev=.007)
        box(.1, .06, .024, mat('E_keyr', '#ff5040', .3, emit='#ff2010', es=1.6), T(.31, -.21, .952) @ R(.4, 'X'), bev=.008); box(.5, .012, .5, LACQ, T(0, -.312, .4), bev=.01); suitp = None
        text('Poker', .13, .008, GOLD, T(0, -.066, 1.725) @ R(math.pi / 2 - .5, 'X') if False else T(0, -.325, .42) @ R(math.pi / 2, 'X'), bev=.002); BASE = B0; stool(x * 1.35, -.85, h=.6)
    spot(0, -1.9, 3.7, 90, 55, r=.25, rot=(.62, 0, 0)); point(0, -.8, 1.4, 2.5, '#9fb8ff', .2)
def st_stud():
    felttable(2.5, 1.34, 'felt-stud', r=.55, rail=LEATHERK)
    for i in range(5):
        x = 2.5 * (-.25 + i * .124 + .0) ; w = .125
        playcard(x, 1.34 * .5 - 1.34 * .1 - 2.5 * .07, HT + .001, 0, ('Ac', 'back', 'back', 'back', 'back')[i], w * 1.62); playcard(x, 1.34 * .5 - 1.34 * .6 - 2.5 * .07, HT + .001, 0, ('2h', '6h', '9h', 'Vh', 'Rh')[i], w * 1.62)
    chips(-1.0, -.32, HT, 7, 'green'); chips(1.0, -.32, HT, 5, 'red'); chips(-.92, .3, HT, 6, 'black'); chips(.95, .32, HT, 9, 'violet'); pendant(-.55, 0, 3.02, e=78); pendant(.65, 0, 3.02, e=78); [stool(a, b, LEATHERK) for a, b in ((-1.75, -.1), (1.75, .1))]
BR_ = .0305
def st_billard():
    w, d = 2.3, 1.15; f = mat('cloth_pool', '#073f4b', .95, nrm='felt_n', ns=.25); quad(w + .1, d + .1, f, T(0, 0, HT)); shape(rrpts(w + .42, d + .42, .1), .2, WALNUT, T(0, 0, HT - .235), bev=.03)
    P = [(-w / 2, -d / 2), (0, -d / 2 - .03), (w / 2, -d / 2), (w / 2, d / 2), (0, d / 2 + .03), (-w / 2, d / 2)]
    for s in (-1, 1):
        for t in (-1, 1): box(w / 2 - .13, .05, .04, f, T(t * w / 4, s * (d / 2 + .01), HT + .018), bev=.014); box(w / 2 - .09, .15, .055, WALNUT, T(t * w / 4, s * (d / 2 + .115), HT + .02), bev=.016, k=1); [ball(.006, IVORY, T(t * w / 4 + (j - 1) * .26, s * (d / 2 + .12), HT + .046) @ S(1, 1, .4), 8) for j in range(3)]
        box(.05, d - .16, .04, f, T(s * (w / 2 + .01), 0, HT + .018), bev=.014); box(.15, d - .1, .055, WALNUT, T(s * (w / 2 + .115), 0, HT + .02), bev=.016)
    for x, y in P: lathe([(.058, .012), (.05, .0), (.045, -.12), (0, -.13)], BLACK, T(x, y, HT), n=32); lathe([(.056, .036), (.066, .05), (.086, .05), (.092, .03), (.092, -.01)][::-1], BRASS, T(x, y, HT), n=32); disc(.057, BLACK, T(x, y, HT + .002), n=24)
    for x in (-1, 1):
        for y in (-1, 1): lathe([(0, 0), (.07, 0), (.075, .03), (.05, .06), (.055, .1), (.09, .3), (.1, .42), (.07, .5), (.1, .56), (.1, .64), (0, .64)], WALNUT, T(x * .98, y * .42, 0), n=32); lathe([(.071, .5), (.08, .505), (.071, .515)], GOLD, T(x * .98, y * .42, 0), n=32)
    k = 0
    for r, row in enumerate([[1], [9, 2], [10, 8, 3], [11, 7, 14, 4], [5, 13, 15, 6, 12]]):
        for j, n in enumerate(row): ball(BR_, mat(f'b{n}', r=.06, img=f'ball{n}', coat=1), T(.42 + r * BR_ * 1.75, (j - r / 2) * BR_ * 2.03, HT + BR_) @ Matrix.Rotation(rnd.uniform(0, 6), 4, (rnd.random(), rnd.random(), .4)), 28, dyn=True, name=f'pball_{n}')
    ball(BR_, mat('b0', r=.06, img='ball0', coat=1), T(-.62, 0, HT + BR_), 28, dyn=True, name='pball_0'); Q = T(-.62, 0, HT + BR_ + .008); cq = R(math.pi / 2 - .07, 'Y')   # cue points to +x
    prof = [(0, 0), (.0055, 0), (.0062, .02), (.0095, .75), (.0145, 1.38), (.0145, 1.42), (0, 1.425)]; lathe([(r, -z) for r, z in prof[::-1]], mat('maple', '#c99a5a', .3, coat=1), Q @ cq, n=16, dyn=True, name='cue_a'); lathe([(0, -1.39), (.0152, -1.385), (.0143, -.96), (0, -.955)], mat('cuebutt', '#2a0c08', .2, coat=1), Q @ cq, n=16, dyn=True, name='cue_b'); lathe([(.0146, -1.1), (.0158, -1.095), (.0146, -1.08)], GOLD, Q @ cq, n=16, dyn=True, name='cue_c')
    z = 2.98; tube([(-.85, 0, z + .3), (.85, 0, z + .3)], .014, GOLD, n=10); [pendant(x, 0, z, .24, 46) for x in (-.62, 0, .62)]; box(.045, .045, .02, mat('chalk', '#1a5a9a', .9), T(.5, -d / 2 - .12, HT + .058), bev=.003)
BJR = 1.18   # radius of the blackjack cloth; its centre is on the dealer's edge
def st_bj():
    y0 = .55; M = T(0, y0, HT); A = [math.pi + a / 72 * math.pi for a in range(73)]; arc = [(BJR * math.cos(a), BJR * math.sin(a)) for a in A]
    shape(arc, 0, mat('f_bj', r=.95, img='felt-bj', nrm='felt_n', ns=.25), M, uvf=lambda x, y: (.5 + x / BJR / 2, 1 + y / BJR), name='cloth')
    ro = BJR + .19; shape([(ro * math.cos(a), ro * math.sin(a)) for a in A] + [(ro, .1), (-ro, .1)], .1, WALNUT, T(0, y0, HT - .125), bev=.025); rp = BJR + .07; tube([(rp, .06, .012)][::-1] + [(rp * math.cos(a), rp * math.sin(a), .012) for a in reversed(A)] + [(-rp, .06, .012)], 0, LEATHER, M, prof=RAILP(1)); tube([((BJR - .004) * math.cos(a), (BJR - .004) * math.sin(a), .005) for a in A], .006, GOLD, M, n=8)
    box(2 * BJR + .02, .1, .05, WALNUT, M @ T(0, .06, .0), bev=.014); box(2 * BJR, .008, .01, GOLD, M @ T(0, .006, .022), bev=.002); tube([(ro * math.cos(a) * 1.003, ro * math.sin(a) * 1.003, -.1) for a in A], .009, GOLD, M, n=8)
    lathe([(0, 0), (.42, 0), (.43, .04), (.4, .06), (.2, .13), (.14, .24), (.17, .4), (.2, .5), (.16, .62), (.24, .7), (.42, HT - .12), (0, HT - .12)], WALNUT, T(0, .12, 0), n=56); lathe([(.42, .015), (.442, .025), (.42, .045)], GOLD, T(0, .12, 0), n=56)
    chiptray(0, y0 - .085, .56); shoe(.72, y0 - .15, -.55); box(.09, .13, .03, LACQ, T(-.72, y0 - .13, HT + .015) @ R(.45), bev=.01); [stool(rp2 * math.cos(a), y0 + rp2 * math.sin(a)) for rp2 in (BJR + .55,) for a in (math.pi * 1.1, math.pi * 1.9)]; pendant(-.55, 0, 3.02, .3, 80); pendant(.55, 0, 3.02, .3, 80)
STN = [st_roulette, st_boule, st_slots, st_punto, st_vpoker, st_stud, st_billard, st_bj]

# ---------- the hidden corridor and its two doors
HX = 40
def hall():
    global CUR, BASE; CUR = 'hall'; BASE = T(HX, 0, 0); L = 9
    o = quad(4.4, L, CARPET, T(0, -L / 2, 0), uv=(0, 0, 2.2, 4.5)); quad(4.4, L, PLASTERD, T(0, -L / 2, 4.3) @ R(math.pi, 'X'))
    for s in (-1, 1):
        quad(L, 3.3, DAMASK, T(s * 2.2, -L / 2, 2.65) @ R(-s * math.pi / 2) @ R(math.pi / 2, 'X'), uv=(0, 0, L / .95, 3.47)); box(.06, L, 1.0, WALNUT, T(s * 2.17, -L / 2, .5), bev=0); box(.09, L, .06, GOLD, T(s * 2.16, -L / 2, 1.03), bev=.015); box(.16, L, .14, WALNUT, T(s * 2.13, -L / 2, 4.22), bev=.03)
        for y in (-1.5, -3.6, -5.7): M = T(s * 2.17, y, 2.3) @ R(-s * math.pi / 2); lathe([(.028, .06), (.05, .07), (.03, .085), (0, .085)], GOLD, M @ T(0, -.18, 0), n=24); tube([(0, 0, 0), (0, -.1, -.05), (0, -.17, -.02), (0, -.18, .06)], .011, GOLD, M, n=8); lathe([(.055, .1), (.075, .2), (.095, .33)], mat('E_sconce', emit='#ffc67e'), M @ T(0, -.18, 0), n=32); point(s * 1.97, y, 2.72, 17, r=.06); point(s * 1.97, y, 2.3, 8, r=.05); [box(.05, .74, .55, WALNUT, T(s * 2.13, y + q, .52), bev=.02) for q in (-.95, 0, .95)]
    w, h = 1.15, 3.1; [box(2.2 - w, .2, 4.3, PLASTER, T(s * (w + (2.2 - w) / 2), .1, 2.15), bev=0) for s in (-1, 1)]; box(2 * w, .2, 4.3 - h, PLASTER, T(0, .1, h + (4.3 - h) / 2), bev=0)
    fr = [(-w, 0), (-w, h), (w, h), (w, 0)]; P = [(.0, 0), (.0, .09), (.03, .13), (.08, .13), (.1, .09), (.15, .1), (.19, .06), (.2, 0)]
    for s in (-1, 1): box(.22, .14, h, WALNUT, T(s * (w + .11), -.05, h / 2), bev=.03); box(.03, .16, h + .02, GOLD, T(s * (w + .015), -.05, h / 2), bev=.01); box(.02, .15, h, GOLD, T(s * (w + .2), -.055, h / 2), bev=.008)
    box(2 * w + .5, .18, .3, WALNUT, T(0, -.06, h + .15), bev=.04); box(2 * w + .02, .16, .03, GOLD, T(0, -.05, h + .015), bev=.01); box(2 * w + .6, .24, .05, GOLD, T(0, -.08, h + .32), bev=.015); text('Salon privé', .24, .012, GOLD, T(0, -.165, h + .155) @ R(math.pi / 2, 'X'), bev=.005); [spot(q, -1.7, 4.15, 75, 62, r=.1, rot=(-.8, 0, 0)) for q in (-.7, .7)]; area(0, -5, 4.2, 2, 5, 25, '#ffc98a')
    for s in (-1, 1):   # leaves: hinge at x = s*w ; names doorL / doorR
        D = T(s * w, 0, 0); q = -s * w / 2; nm = 'doorL' if s < 0 else 'doorR'; red = mat('doorlac', '#5c0716', .2, 0, coat=1)
        box(w - .006, .07, h - .01, red, D @ T(q, 0, h / 2), bev=.008, dyn=True, name=nm)
        for z, hh in ((.72, 1.0), (2.2, 1.55)):
            tube([(q + a, -.037, z + b) for a, b in rrpts(w - .26, hh, .02, 2)], .012, GOLD, D, closed=True, n=8, dyn=True, name=nm); tube([(q + a, -.037, z + b) for a, b in rrpts(w - .36, hh - .1, .02, 2)], .005, GOLD, D, closed=True, n=6, dyn=True, name=nm)
        cz = 1.52
        for r in (.15, .27, .39): tube([(q + r * math.cos(a / 24 * math.pi), -.037, cz + r * math.sin(a / 24 * math.pi)) for a in range(25)], .006, GOLD, D, n=6, dyn=True, name=nm)
        for k in range(1, 12): a = k / 12 * math.pi; r1 = min(.39 / 1, 1.3 / max(math.sin(a), .01), .395 / max(abs(math.cos(a)), .01)); tube([(q + .15 * math.cos(a), -.037, cz + .15 * math.sin(a)), (q + r1 * math.cos(a), -.037, cz + r1 * math.sin(a))], .0045, GOLD, D, n=6, dyn=True, name=nm)
        text('21', .3, .01, GOLD, D @ T(q, -.04, .72) @ R(math.pi / 2, 'X'), bev=.004, dyn=True, name=nm); hx = -s * (w - .11); tube([(hx, -.04, 1.12), (hx, -.1, 1.14), (hx, -.105, 1.3), (hx, -.105, 1.62), (hx, -.1, 1.78), (hx, -.04, 1.8)], .014, GOLD, D, n=12, dyn=True, name=nm); [ball(.024, GOLD, D @ T(hx, -.04, z), 16, dyn=True, name=nm) for z in (1.12, 1.8)]
    BASE = Matrix.Identity(4)

# ---------- phone and title letters (exported apart, lit in the film)
def extras():
    global CUR, BASE; CUR = None; BASE = T(-40, 0, 0); w, h, r = .0716 * 10, .1477 * 10, .115; V = R(math.pi / 2, 'X')   # ×10
    ti = mat('titanium', '#6b625c', .3, 1); gl = mat('phoneglass', '#050506', .05, 0, coat=1)
    shape(rrpts(w, h, r, 12), .078, ti, V @ T(0, 0, -.039), bev=.022, seg=5, dyn=True, name='phone_body'); shape(rrpts(w - .022, h - .022, r - .011, 12), .004, gl, V @ T(0, 0, .0385), dyn=True, name='phone_bezel'); sw, sh = w - .062, h - .062; shape(rrpts(sw, sh, r - .03, 12), 0, mat('E_phone', '#ffffff', .2), V @ T(0, 0, .0432), uvf=lambda x, y: (.5 + x / sw, .5 + y / sh), dyn=True, name='phone_screen')
    for s, y, l in ((1, .2, .19), (-1, .38, .06), (-1, .24, .12), (-1, .08, .12)): box(.014, .02, l, ti, T(s * (w / 2 + .003), 0, y), bev=.006, dyn=True, name='phone_btn')
    BASE = T(-50, 0, 0); x = 0; from_w = []
    me = None
    for i, ch in enumerate('BLACKJACK'): o = text(ch, 1.0, .11, GOLD, V, bev=.022, dyn=True, name=f'L{i}', res=10); xs = [v.co.x for v in o.data.vertices]; from_w.append((o, min(xs), max(xs)))
    for o, a, b in from_w: o.matrix_world = BASE @ T(x - a, 0, 0) @ V; x += b - a + .07
    for o, a, b in from_w: o.matrix_world = T(-x / 2 + .035, 0, 0) @ o.matrix_world
    BASE = Matrix.Identity(4)

t0 = time.time(); room()
for i, f in enumerate(STN): CUR = f'st{i}'; BASE = R(-i / NB * TAU) @ T(0, RS, 0); f(); [o.__setitem__('st', i) for o in DYN if 'st' not in o]
hall(); [o.__setitem__('st', 8) for o in DYN if 'st' not in o]; extras(); [o.__setitem__('st', 9) for o in DYN if 'st' not in o]; bpy.context.view_layer.update()
print('built', {k: (len(v), sum(len(o.data.polygons) for o in v)) for k, v in GROUPS.items()}, 'dyn', len(DYN), round(time.time() - t0, 1), flush=True)
# one mesh per group; the emissive meshes stay visible but do not light (real lights do), which keeps the bake clean
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
JO = {k: join(v, k) for k, v in GROUPS.items()}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bake.py')).read())
