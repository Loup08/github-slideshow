"""Outils communs aux objets : formes simples, planche photographique, ombre propre cuite aux sommets, export."""
import os
from kit import *
import bpy, bmesh, math, numpy as np, cuisson
from mathutils import Vector, Matrix, noise
from cuisson import u8, n8, axe, q16
i16 = lambda u: np.clip(np.round(u*1024), -32768, 32767).astype(np.int16)
def sortir(nom, X):
    P = np.vstack([axe(D['p']) for D in X.values()]); lo, hi = P.min(0), P.max(0)
    cuisson.ecrire(f"{os.environ['SORTIE']}/{nom}.bin", {n: dict(position=q16(axe(D['p']), lo, hi), normal=n8(axe(D['n'])), uv=i16(D['uv']), teinte=u8(np.hstack([np.sqrt(np.clip(D['t'][:, :3], 0, 1)), D['t'][:, 3:]])), ao=u8(D['ao'])) for n, D in X.items()}, dict(lo=lo.tolist(), hi=hi.tolist(), max=[1, 1]))
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
rng = np.random.default_rng(3); H = {}; PLAN = {}
# alpha de la teinte : 1 = mat, .75 = bois veiné, .65 = pierre moussue, .5 = laiton, .4 = toile, .2 = lumineux. Groupes « .scan » : planche photographique
B1, B2, B3, GR = (.62, .40, .23, .75), (.30, .19, .12, .75), (.86, .62, .38, .75), (.42, .37, .32, .75); LA, NO, ST, FE = (1, 1, 1, .5), (.05, .05, .055, 1), (.62, .58, .50, .65), (.26, .17, .12, 1)
def bo(cx, cy, cz, lx, ly, lz, c=B1, sens='y', ch=.012, rz=0, rx=0, ry=0):
    h = np.array([lx, ly, lz])/2; e = min(ch, *(h*.45)); V = [np.array([h[i]-(0 if i == a else e) for i in range(3)])*[sx, sy, sz] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1) for a in range(3)]
    m = bpy.data.meshes.new('b'); bm = bmesh.new(); [bm.verts.new(v) for v in V]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.dissolve_limit(bm, angle_limit=.02, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    k = rng.uniform(.82, 1.12); o = objet('p', [v.co for v in m.vertices], [tuple(p.vertices) for p in m.polygons], 'x', 'sommets', False, None, (min(1, c[0]*k), min(1, c[1]*k), min(1, c[2]*k), c[3])); l = o.data.uv_layers['uv']; d = rng.uniform(0, 9, 2); g = 'xyz'.index(sens)
    for p in o.data.polygons:
        n = max(range(3), key=lambda i: abs(p.normal[i])); r = [i for i in range(3) if i not in (g, n)] or [[i for i in range(3) if i != g][0]]
        for i in p.loop_indices: v = o.data.vertices[o.data.loops[i].vertex_index].co; l.data[i].uv = ((v[g] if n != g else v[(g+1) % 3])*.42+d[0], v[r[0]]*.42+d[1])
    o.data.transform(Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')); return o
T = lambda prof, n, c=(0, 0, 0), col=LA, **k: tour(prof, n, 'x', c, coul=col, **k)
tu = lambda pts, r, col=LA, n=7, **k: tube(pts, r, n, 'x', coul=col, **k)
def drap(P, col, seuil=60): return objet('d', *grille(P), 'x', 'sommets', True, None, col, seuil)
def caillou(c, r, col=ST, k=(1, 1, 1), g=0, sub=3, dur=.32):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); V = np.array([v.co for v in bm.verts]); F = [[v.index for v in q.verts] for q in bm.faces]; bm.free()
    for i, v in enumerate(V):
        q = Vector(v)*1.1+Vector((g*7.3, g*3.1, 0)); V[i] = v*(1+dur*noise.noise(q)+dur*.5*noise.noise(q*2.7)+.04*noise.noise(q*7))
    q = np.random.default_rng(g)
    for _ in range(7): n = unit(q.normal(size=3)); s = V@n; m = s > .74; V[m] -= np.outer(s[m]-.74, n)*.88      # facettes cassées
    return objet('c', V*np.array(k)*r+np.array(c), F, 'x', 'sommets', True, None, col, 38)
def lanterne(x, y, z, k=1.):
    f = lambda q: [(a*k, b*k) for a, b in q]; T(f([(0, 0), (.13, 0), (.15, .03), (.12, .06), (.11, .08)]), 8, (x, y, z)); T(f([(.12, .40), (.17, .42), (.13, .49), (.06, .55), (.05, .6), (0, .62)]), 8, (x, y, z))
    for a in np.arange(8)*pi/4+pi/8: tu([(x+.118*k*cos(a), y+.118*k*sin(a), z+.06*k), (x+.128*k*cos(a), y+.128*k*sin(a), z+.42*k)], .009*k, n=4)
    T(f([(.0, .09), (.045, .10), (.062, .17), (.05, .25), (.02, .33), (0, .36)]), 10, (x, y, z), (1, .62, .26, .2))
TUI = {}
def scan(nom, tris, loc=(0, 0, 0), rz=0, k=1., rx=0, noeuds=None, src=None):      # modèle photographié, uv déplacées dans la planche
    o = importe(nom, 'x', tris, noeuds=noeuds) if src is None else src
    if src is None:
        i = TUI.setdefault(nom, len(TUI)); l = o.data.uv_layers['uv']; n = len(l.data); a = np.zeros(n*2); l.data.foreach_get('uv', a); a = a.reshape(-1, 2) % 1.0; a = a*.246+.002+np.array([i % 4, 3-i//4])*.25; l.data.foreach_set('uv', a.ravel())
        for c in list(o.data.color_attributes): o.data.color_attributes.remove(c)
        c = o.data.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.tile([1, 1, 1, .85], len(o.data.vertices)))
    pose(o, 'x', loc, rz, k, rx=rx); return o
def piece(nom, f, dist=.8):
    n = len(OBJ); f(); L = [o for o, _, _ in OBJ[n:]]; del OBJ[n:]; H[nom] = (cuisson.fusion(L, nom), dist); return H[nom]
def cuire():
    """occlusion de chaque pièce, puis tri des parties photographiées"""
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 48; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; m = bpy.data.materials.new('m'); m.use_nodes = True
    for o in bpy.data.objects: o.hide_render = True
    X = {}
    for n, (o, dist) in H.items():
        o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons)); w.light_settings.distance = dist; o.hide_render = False; at = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); o.hide_render = True; D = cuisson.lire(o)
        t = D['c_teinte']; s = np.abs(t[:, 3]-.85) < .03; ao = np.tile(D['c_ao'][:, :1], (1, 4)); ao = np.sqrt(np.clip(ao, 0, 1))
        for suf, q in (('', ~s), ('.scan', s)):
            if q.any(): X[n+suf] = dict(p=D['p'][q], n=D['n'][q], uv=D['uv_uv'][q], t=t[q], ao=ao[q])
    return X
