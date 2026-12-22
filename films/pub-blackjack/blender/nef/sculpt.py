"""Outils de sculpture : bruit, tubes, cornes, écailles, subdivision. Une sculpture = une liste de morceaux (sommets, faces, matière, dorure)."""
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def _h(i, j, k, s=0):
    n = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 974711) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return (n ^ (n >> 16)) & 0xffffffff
def perlin(p):
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; w = f * f * f * (f * (f * 6 - 15) + 10); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = _h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c); t = (h & 1023) / 1023 * 2 * np.pi; z = ((h >> 10) & 1023) / 511.5 - 1; q = np.sqrt(1 - np.clip(z * z, 0, 1))
                r = r + (q * np.cos(t) * (f[..., 0] - a) + q * np.sin(t) * (f[..., 1] - b) + z * (f[..., 2] - c)) * (w[..., 0] if a else 1 - w[..., 0]) * (w[..., 1] if b else 1 - w[..., 1]) * (w[..., 2] if c else 1 - w[..., 2])
    return r * 1.5
def fbm(p, o=4): return sum(perlin(p * 2 ** k + 17 * k) * .5 ** k for k in range(o))
def ridged(p, o=4): return sum((1 - np.abs(perlin(p * 2 ** k + 31 * k)) * 2) * .5 ** k for k in range(o)) / 2
def worley(p):
    i = np.floor(p).astype(np.int64); F1 = np.full(p.shape[:-1], 9.); F2 = F1.copy(); ID = np.zeros(p.shape[:-1])
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                h = _h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c, 5); q = np.stack([i[..., 0] + a + (h & 255) / 255., i[..., 1] + b + ((h >> 8) & 255) / 255., i[..., 2] + c + ((h >> 16) & 255) / 255.], -1)
                d = np.linalg.norm(p - q, axis=-1); m = d < F1; F2 = np.where(m, F1, np.minimum(F2, d)); ID = np.where(m, ((h >> 4) & 1023) / 1023., ID); F1 = np.where(m, d, F1)
    return F1, F2, ID
def grid(n, m, close=True):
    k = m if close else m - 1; a = np.arange(n - 1)[:, None] * m + np.arange(k)[None]; b = np.arange(n - 1)[:, None] * m + (np.arange(k)[None] + 1) % m; return np.stack([a, b, b + m, a + m], -1).reshape(-1, 4)
def vnorm(v, f):
    n = np.zeros_like(v); fn = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]])
    for k in range(4): np.add.at(n, f[:, k], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def shingles(a, s, w, h):
    """écailles de poisson : a en travers, s le long (vers la pointe) → (relief 0..1, bord 0..1, numéro)"""
    best = np.full(np.shape(a), -1.); edge = np.zeros(np.shape(a)); num = np.zeros(np.shape(a)); r0 = np.floor(s / h).astype(int)
    for k in (0, 1, 2):   # la rangée de devant recouvre la suivante
        r = r0 - k; off = (r % 2) * .5; cu = np.floor(a / w - off + .5) + off; da = (a / w - cu); ds = s / h - r; d = np.sqrt((da / .56) ** 2 + (ds / 2.05) ** 2); inn = (d < 1) & (ds >= 0)
        new = inn; best = np.where(new, ds / 2.05, best); edge = np.where(new, d, edge); num = np.where(new, _h(r, np.round(cu * 2).astype(int), r * 0 + 3) % 997 / 997., num)
    return np.clip(best, 0, 1), edge, num
MAT = dict(porcelaine=0, or_=1, obsidienne=2, laque=3, carte=4, dos=5, braise=6, rubis=7, oeil=8, tissu=9, bete=10, ivoire=11, onyx=12, masque=13, regard=14, dent=15, langue=16, argent=17, cuivre=18, pourpre=19, carmin=20, nuit=21, arlequin=22, hermine=23, dentelle=24, saphir=25, emeraude=26, smoking=27)
class Sculpt:
    """accumule les morceaux ; g = dorure 0..1 par sommet, c = teinte 0..1"""
    def __init__(s): s.V, s.F, s.G, s.C, s.M, s.U, s.n, s.W = [], [], [], [], [], [], 0, []
    def add(s, v, f, mat, g=0., c=.6, uv=None, w=None):
        v = np.asarray(v, float); f = np.asarray(f); f = np.c_[f, f[:, 2]] if f.shape[1] == 3 else f; s.V.append(v); s.F.append(f + s.n); s.G.append(np.broadcast_to(np.asarray(g, float), len(v))); s.C.append(np.broadcast_to(np.asarray(c, float), len(v))); s.M.append(np.full(len(f), MAT.get(mat, 1))); s.U.append(np.zeros((len(v), 2)) if uv is None else uv); s.n += len(v)
        s.W.append(np.zeros((len(v), 3)) if w is None else np.stack([np.broadcast_to(np.asarray(x, float), len(v)) for x in w], 1))
    def tube(s, P, R, mat, m=8, g=0., c=.6, side=None, flat=1., strie=0, ns=0, tw=0, w=None, bout=True):
        P = np.asarray(P, float); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; R = np.broadcast_to(np.asarray(R, float), n)
        if side is None:   # repère transporté
            u = np.cross(T[0], [.31, .9, .2]); u /= np.linalg.norm(u); S = [u]
            for i in range(1, n): u = u - T[i] * (T[i] @ u); u = u / (np.linalg.norm(u) + 1e-12); S.append(u)
            S = np.array(S)
        else: S = np.broadcast_to(np.asarray(side, float), (n, 3)); S = S - T * (S * T).sum(1, keepdims=True); S = S / (np.linalg.norm(S, axis=1, keepdims=True) + 1e-12)
        B = np.cross(T, S); th = np.linspace(0, 2 * np.pi, m, endpoint=False)[None] + (tw * np.linspace(0, 1, n))[:, None]; rr = R[:, None] * (1 + strie * np.cos(ns * th))
        v = P[:, None] + rr[..., None] * (np.cos(th)[..., None] * S[:, None] + flat * np.sin(th)[..., None] * B[:, None]); s.add(v.reshape(-1, 3), grid(n, m), mat, g, c, w=w)
    def corne(s, base, d, L, r, mat='or_', bend=(0, 0, 0), flat=1., side=None, n=26, m=12, prof=None, rough=.0, g=0., c=.6, strie=0, ns=0, w=None):
        base, d, bend = (np.asarray(x, float) for x in (base, d, bend)); d = d / np.linalg.norm(d); t = np.linspace(0, 1, n); P = base + L * (d * t[:, None] + bend * (t * t)[:, None]); R = r * ((1 - t) ** .8 * (1 + .25 * np.exp(-t * 9)) if prof is None else prof(t)) + 1e-4
        if rough: R = R * (1 + rough * perlin(P * (1 / max(r, .02)) + base * 3))
        s.tube(P, R, mat, m, g, c, side, flat, strie, ns, w=w)
    def perle(s, p, r, mat='or_', m=12, sq=(1, 1, 1), c=.6, w=None):
        a = np.linspace(0, np.pi, m // 2 + 2); b = np.linspace(0, 2 * np.pi, m, endpoint=False); A, B = np.meshgrid(a, b, indexing='ij'); v = np.stack([np.sin(A) * np.cos(B), np.cos(A), np.sin(A) * np.sin(B)], -1).reshape(-1, 3) * r * np.asarray(sq) + np.asarray(p); s.add(v, grid(len(a), m)[:, ::-1], mat, c=c, w=w)
    def gemme(s, p, nrm, r, mat='rubis', k=8, h=.55, sertie=True):   # pierre taillée + griffes d'or
        nrm = np.asarray(nrm, float); nrm = nrm / np.linalg.norm(nrm); u = np.cross(nrm, [.1, 1, .2]); u /= np.linalg.norm(u); b = np.cross(nrm, u); p = np.asarray(p, float); R = [(1.0, 0), (.95, .25), (.55, h)]; V = []
        for j, (q, z) in enumerate(R):
            for i in range(k): a = 2 * np.pi * (i + .5 * (j % 2)) / k; V.append(p + r * (q * (np.cos(a) * u + np.sin(a) * b) + z * nrm))
        V.append(p + nrm * r * h); F = []
        for j in range(2):
            for i in range(k): a_, b_, c_, d_ = j * k + i, j * k + (i + 1) % k, (j + 1) * k + i, (j + 1) * k + (i + 1) % k; F += [[a_, b_, c_, c_], [b_, d_, c_, c_]]
        F += [[2 * k + i, 2 * k + (i + 1) % k, 3 * k, 3 * k] for i in range(k)]; V = np.array(V); F = np.array(F); W = V[F].reshape(-1, 3); s.add(W, np.arange(len(W)).reshape(-1, 4), mat)   # facettes nettes
        if sertie:
            th = np.linspace(0, 2 * np.pi, 41); s.tube(p + r * 1.08 * (np.cos(th)[:, None] * u + np.sin(th)[:, None] * b), r * .13, 'or_', 8)
            for i in range(k): a = 2 * np.pi * i / k; s.perle(p + r * 1.24 * (np.cos(a) * u + np.sin(a) * b), r * .13, m=8)
    def plaque(s, O, p, u, v, sc, ep, mat='or_', bord='or_', c=.6):   # contour 2D fermé extrudé, avec bourrelet
        O = np.asarray(O, float); u, v = np.asarray(u, float), np.asarray(v, float); u = u / np.linalg.norm(u); v = v - u * (u @ v); v = v / np.linalg.norm(v); w = np.cross(u, v); X = np.asarray(p, float) + sc * (O[:, :1] * u + O[:, 1:] * v); k = len(O); ct = X.mean(0)
        for z in (1, -1):
            q = [X + w * ep * z * .55, ct + (X - ct) * .86 + w * ep * z, ct + (X - ct) * .55 + w * ep * z * 1.3, ct + (X - ct) * .02 + w * ep * z * 1.45]; f = grid(4, k); s.add(np.concatenate(q), f if z > 0 else f[:, ::-1], mat, c=c)
        s.tube(np.r_[X, X[:2]], ep * .8, bord, 8)
    def mesh(s, name, conv=True):
        v, f = np.concatenate(s.V), np.concatenate(s.F); return maillage(name, v, f, dict(dore=np.concatenate(s.G), teinte=np.concatenate(s.C)), np.concatenate(s.M), np.concatenate(s.U), conv), v, np.concatenate(s.W)
def maillage(name, v, f, at={}, mi=None, uv=None, conv=True):
    q = f[:, 2] != f[:, 3]; o = np.argsort(~q, kind='stable'); f = f[o]; nq = int(q.sum()); loops = np.r_[f[:nq].ravel(), f[nq:, :3].ravel()].astype('i4'); st = np.r_[np.arange(nq) * 4, nq * 4 + np.arange(len(f) - nq) * 3].astype('i4')
    me = bpy.data.meshes.new(name); w = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) if conv else v; me.vertices.add(len(v)); me.vertices.foreach_set('co', w.astype('f4').ravel()); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops); me.polygons.add(len(st)); me.polygons.foreach_set('loop_start', st)
    if mi is not None: me.polygons.foreach_set('material_index', mi[o].astype('i4'))
    me.polygons.foreach_set('use_smooth', np.ones(len(st), bool)); me.update(calc_edges=True)
    for k, a in at.items(): x = me.attributes.new(k, 'FLOAT', 'POINT'); x.data.foreach_set('value', a.astype('f4'))
    if uv is not None: u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', uv[loops].astype('f4').ravel())
    return me
def subdiv(v, f, n):   # Catmull-Clark par Blender
    me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = n; m.use_limit_surface = False; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', V); F = np.empty(len(e.loops), 'i4'); e.loops.foreach_get('vertex_index', F); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return V.reshape(-1, 3).astype(float), F.reshape(-1, 4)
class Surface:   # projeter sur une surface
    def __init__(s, v, f): s.b = BVHTree.FromPolygons(v.tolist(), f.tolist())
    def ray(s, o, d): p, n, _, _ = s.b.ray_cast(Vector(o), Vector(d)); return (np.array(p), np.array(n)) if p is not None else (None, None)
    def near(s, p): q, n, _, _ = s.b.find_nearest(Vector(p)); return np.array(q), np.array(n)
# contours des quatre enseignes, dans un carré de côté 2
def enseigne(k, n=22):
    t = np.linspace(0, np.pi, n)
    if k == 'carreau': a = np.linspace(0, 1, 9)[:-1]; P = [(0, 1.15), (.78, 0), (0, -1.15), (-.78, 0)]; return np.array([[P[i][0] * (1 - x) + P[(i + 1) % 4][0] * x, P[i][1] * (1 - x) + P[(i + 1) % 4][1] * x] for i in range(4) for x in a]) * (1 - .0)
    q = np.linspace(0, 2 * np.pi, 72, endpoint=False); H = np.stack([16 * np.sin(q) ** 3, 13 * np.cos(q) - 5 * np.cos(2 * q) - 2 * np.cos(3 * q) - np.cos(4 * q)], 1) / 16
    if k == 'coeur': return H
    pied = np.array([(.10, -.55), (.14, -.8), (.42, -1.12), (-.42, -1.12), (-.14, -.8), (-.10, -.55)])
    if k == 'pique': S = H * [1, -1]; S = S[np.argsort(np.arctan2(S[:, 0], S[:, 1] + .0), kind='stable')]; i = np.argmin(np.abs(np.arctan2(S[:, 0], S[:, 1]) - np.pi * .97)); S = S[np.abs(np.arctan2(S[:, 0], S[:, 1])) < np.pi * .955]; return np.r_[S, pied]
    c = lambda x, y, a, b: np.stack([x + .47 * np.cos(np.linspace(a, b, n)), y + .47 * np.sin(np.linspace(a, b, n))], 1); d = np.pi / 180
    return np.r_[c(0, .55, 215 * d, -35 * d), c(.52, -.22, 125 * d, -125 * d), pied, c(-.52, -.22, 305 * d, 55 * d)]
