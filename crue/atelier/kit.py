"""Kit de modélisation : géométrie en Python, biseaux, normales pondérées, occlusion ambiante par le BVH de Blender.
Repère : Y vers le haut, façade vers +Z (celui de three.js). Un sommet porte couleur, occlusion, rugosité, métal, lueur, genre."""
import math, json, gzip, base64, os, random
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
# genres de surface, lus par le shader
STD, VITRE, ENSEIGNE, FEUILLE, NEON, PEINT, VERRE, FER, SCINT = range(9)

def mat(c, r=.7, m=0., e=0., g=STD):
    if isinstance(c, str):
        c = [int(c[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return (tuple(c), r, m, e, g)

class M:
    def __init__(s): s.f = []            # (points, uvs|None, mat)
    def face(s, p, mt, uv=None): s.f.append(([tuple(map(float, q)) for q in p], uv, mt)); return s
    def add(s, o, t=None):
        for p, uv, mt in o.f:
            s.f.append(([t(q) for q in p] if t else p, uv, mt))
        return s
    def tr(s, x=0, y=0, z=0, ry=0, sx=1, sy=1, sz=1, rx=0, rz=0):
        cy, sy_, cx, sx_, cz, sz_ = math.cos(ry), math.sin(ry), math.cos(rx), math.sin(rx), math.cos(rz), math.sin(rz)
        def t(p):
            a, b, c = p[0]*sx, p[1]*sy, p[2]*sz
            a, b = a*cz - b*sz_, a*sz_ + b*cz
            b, c = b*cx - c*sx_, b*sx_ + c*cx
            a, c = a*cy + c*sy_, -a*sy_ + c*cy
            return (a+x, b+y, c+z)
        o = M(); flip = sx*sy*sz < 0
        for p, uv, mt in s.f:
            q = [t(v) for v in p]
            o.f.append((q[::-1], uv[::-1] if uv else None, mt) if flip else (q, uv, mt))
        return o
    # --- primitives
    def box(s, x, y, z, w, h, d, mt, b=0., bas=True):
        """centre en x,z ; y = base ; b = biseau"""
        X, Y, Z = (x-w/2, x+w/2), (y, y+h), (z-d/2, z+d/2)
        if b <= 0:
            def P(i, j, k): return (X[i], Y[j], Z[k])
            for q in [[(0,0,1),(1,0,1),(1,1,1),(0,1,1)], [(1,0,0),(0,0,0),(0,1,0),(1,1,0)], [(1,0,1),(1,0,0),(1,1,0),(1,1,1)],
                      [(0,0,0),(0,0,1),(0,1,1),(0,1,0)], [(0,1,1),(1,1,1),(1,1,0),(0,1,0)]] + ([[(0,0,0),(1,0,0),(1,0,1),(0,0,1)]] if bas else []):
                s.face([P(*c) for c in q], mt)
            return s
        b = min(b, w*.45, h*.45, d*.45); c = ((x+0, y+h/2, z)); H = (w/2, h/2, d/2)
        def V(sg, ax):  # coin sg, sommet appartenant à la face d'axe ax
            return tuple(c[i] + sg[i]*(H[i] - (0 if i == ax else b)) for i in range(3))
        def put(pts):
            n = np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0])); g = np.mean(pts, 0) - np.array(c)
            s.face(pts if np.dot(n, g) > 0 else pts[::-1], mt)
        for ax in range(3):
            u, v = [i for i in range(3) if i != ax]
            for sg in (-1, 1):
                q = []
                for a, e in ((-1,-1),(1,-1),(1,1),(-1,1)):
                    k = [0,0,0]; k[ax] = sg; k[u] = a; k[v] = e; q.append(V(k, ax))
                put(q)
            for a in (-1, 1):
                for e in (-1, 1):
                    k1 = [0,0,0]; k1[u] = a; k1[v] = e; k2 = list(k1); k1[ax] = -1; k2[ax] = 1
                    put([V(k1,u), V(k2,u), V(k2,v), V(k1,v)])
        for sx in (-1,1):
            for sy in (-1,1):
                for sz in (-1,1): put([V((sx,sy,sz), 0), V((sx,sy,sz), 1), V((sx,sy,sz), 2)])
        return s
    def tour(s, prof, mt, n=16, x=0, y=0, z=0, ax='y', a0=0., a1=2*math.pi):
        """révolution d'un profil [(r, h[, mat])]"""
        for (p, q) in zip(prof, prof[1:]):
            m2 = q[2] if len(q) > 2 else mt
            for i in range(n):
                a, b = a0 + (a1-a0)*i/n, a0 + (a1-a0)*(i+1)/n
                def P(r, h, t):
                    u, v = r*math.sin(t), r*math.cos(t)
                    return (x+u, y+h, z+v) if ax == 'y' else (x+u, y+v, z+h) if ax == 'z' else (x+h, y+u, z+v)
                pts = [P(p[0],p[1],a), P(p[0],p[1],b), P(q[0],q[1],b), P(q[0],q[1],a)]
                if p[0] < 1e-6: pts = [pts[0], pts[2], pts[3]]
                elif q[0] < 1e-6: pts = pts[:3]
                if ax != 'y': pts = pts[::-1]
                s.face(pts, m2)
        return s
    def cyl(s, x, y, z, r, h, mt, n=12, ax='y', r2=None):
        r2 = r if r2 is None else r2
        return s.tour([(0,0),(r,0),(r2,h),(0,h)], mt, n, x, y, z, ax)
    def tube(s, path, r, mt, n=6, ferme=False, bouts=True):
        P = [np.array(p, float) for p in path]; N = len(P); R = r if hasattr(r, '__len__') else [r]*N
        up = np.array([0,1,0.]); an = []
        for i, p in enumerate(P):
            t = (P[(i+1) % N] - P[i-1]) if ferme else P[min(i+1, N-1)] - P[max(i-1, 0)]
            t = t / (np.linalg.norm(t)+1e-9)
            if i == 0: u = np.cross(t, up if abs(t[1]) < .9 else np.array([1,0,0.]))
            else: u = u - t*np.dot(u, t)
            u = u/(np.linalg.norm(u)+1e-9); v = np.cross(u, t)
            an.append([p + R[i]*(math.cos(2*math.pi*k/n)*u + math.sin(2*math.pi*k/n)*v) for k in range(n)])
        for i in range(N if ferme else N-1):
            a, b = an[i], an[(i+1) % N]
            for k in range(n):
                l = (k+1) % n; s.face([a[l], a[k], b[k], b[l]], mt)
        if not ferme and bouts: s.face(an[0], mt); s.face(an[-1][::-1], mt)
        return s
    def barre(s, a, b, e, mt):  # poutre carrée, 4 faces
        return s.tube([a, b], e*.707, mt, 4, bouts=False)
    def profil(s, pts, x0, x1, mt, bouts=True):
        """extrusion le long de X d'un profil ouvert (z, y), du bas vers le haut"""
        for (a, b) in zip(pts, pts[1:]):
            s.face([(x0,a[1],a[0]), (x1,a[1],a[0]), (x1,b[1],b[0]), (x0,b[1],b[0])], mt)
        if bouts:
            z0 = min(p[0] for p in pts)
            pl = [(z0-.0, pts[0][1])] + list(pts) + [(z0-.0, pts[-1][1])]
            s.face([(x1,p[1],p[0]) for p in pl][::-1], mt); s.face([(x0,p[1],p[0]) for p in pl], mt)
        return s
    def loft(s, secs, mt, ferme=True, bouts=(True, True), inv=False):
        """secs : listes de points de même longueur ; mt : matière ou fonction(i, k)"""
        for i in range(len(secs)-1):
            a, b = secs[i], secs[i+1]; n = len(a)
            for k in range(n if ferme else n-1):
                l = (k+1) % n; q = [a[k], a[l], b[l], b[k]]
                m2 = mt(i, k) if callable(mt) else mt
                if m2: s.face(q[::-1] if inv else q, m2)
        for j, i in enumerate((0, -1)):
            if bouts[j]:
                m2 = mt(0 if j == 0 else len(secs)-2, 0) if callable(mt) else mt
                q = list(secs[i]); q = q[::-1] if (j == 0) != inv else q; s.face(q, m2)
        return s
    def vitre(s, x, y, z, w, h, n=0, typ=0, ry=0.):
        """vitrage : la couleur code identifiant, type, largeur/8, hauteur/8"""
        c, k = math.cos(ry), math.sin(ry); u = w/2
        q = [(x-u*c, y, z+u*k), (x+u*c, y, z-u*k), (x+u*c, y+h, z-u*k), (x-u*c, y+h, z+u*k)]
        return s.face(q, ((((n*37) % 256)/255, typ/255*16, min(w/8, 1)), min(h/8, 1), 0, 0, VITRE), [(0,0),(1,0),(1,1),(0,1)])
    def fer(s, x, y, z, w, h, c='#1b1f26', ry=0., typ=0):
        cs, k = math.cos(ry), math.sin(ry); u = w/2
        q = [(x-u*cs, y, z+u*k), (x+u*cs, y, z-u*k), (x+u*cs, y+h, z-u*k), (x-u*cs, y+h, z+u*k)]
        m2 = mat(c, .5, .3, 0, FER); return s.face(q, m2, [(0,0),(w/h,0),(w/h,1),(0,1)])

def normales(m, ang=42):
    """normales par coin, pondérées par l'aire, coupées au-delà de l'angle"""
    fn, ar, ad = [], [], {}
    for i, (p, uv, mt) in enumerate(m.f):
        a = np.zeros(3); q = np.array(p)
        for k in range(len(q)): a += np.cross(q[k], q[(k+1) % len(q)])
        L = np.linalg.norm(a); fn.append(a/L if L > 1e-12 else np.array([0,1,0.])); ar.append(L)
        for v in p: ad.setdefault((round(v[0],4), round(v[1],4), round(v[2],4)), []).append(i)
    ct = math.cos(math.radians(ang)); out = []
    for i, (p, uv, mt) in enumerate(m.f):
        L = []
        for v in p:
            n = np.zeros(3)
            for j in ad[(round(v[0],4), round(v[1],4), round(v[2],4))]:
                if j == i or np.dot(fn[j], fn[i]) > ct: n += fn[j]*ar[j]
            l = np.linalg.norm(n); L.append(n/l if l > 1e-12 else fn[i])
        out.append(L)
    return out

_R = np.random.RandomState(4)
def _rayons(n):
    i = np.arange(n) + .5; r = np.sqrt(i/n); a = i*2.399963
    return np.stack([r*np.cos(a), r*np.sin(a), np.sqrt(1-r*r)], 1)

def cuire(m, dist=2.5, rays=40, sol=None, ang=42, force=1.):
    """-> tableaux prêts à l'export"""
    N = normales(m, ang); V, T = [], []
    for p, uv, mt in m.f:
        if mt[4] in (FER, NEON): continue
        b = len(V); V += p
        for k in range(1, len(p)-1): T.append((b, b+k, b+k+1))
    if sol is not None:
        b = len(V); V += [(-999, sol, -999), (999, sol, -999), (999, sol, 999), (-999, sol, 999)]; T += [(b, b+2, b+1), (b, b+3, b+2)]
    bvh = BVHTree.FromPolygons(V, T) if dist > 0 else None; RY = _rayons(rays); mem, idx = {}, []; tab = []
    ao = {}
    def occ(p, n):
        k = tuple(np.round(p, 3)) + tuple(np.round(n, 1))
        if k in ao: return ao[k]
        a = np.array([1,0,0.]) if abs(n[0]) < .8 else np.array([0,1,0.]); u = np.cross(n, a); u /= np.linalg.norm(u); v = np.cross(n, u)
        o = Vector(np.array(p) + n*.012 * max(1, dist/2.5)); s = 0.
        for r in RY:
            h = bvh.ray_cast(o, Vector(u*r[0] + v*r[1] + n*r[2]), dist)
            if h[0] is not None: s += 1 - (h[3]/dist)**.7
        ao[k] = max(0., 1 - force*s/rays); return ao[k]
    for (p, uv, mt), nn in zip(m.f, N):
        ids = []; c, r, me, e, g = mt
        for k, v in enumerate(p):
            a = occ(v, nn[k]) if bvh and g not in (FER, NEON) else 1.
            t = uv[k] if uv else (0, 0)
            key = (*[round(q, 3) for q in v], *[int(round(q*127)) for q in nn[k]], *[int(max(0,min(255,round(q*255)))) for q in (*c, a, r, me, e/8)], g, round(t[0], 3), round(t[1], 3))
            if key not in mem: mem[key] = len(tab); tab.append(key)
            ids.append(mem[key])
        for k in range(1, len(p)-1):
            if len({ids[0], ids[k], ids[k+1]}) == 3: idx += [ids[0], ids[k], ids[k+1]]
    A = np.array([t[:3] for t in tab], np.float32)
    return dict(p=A, n=np.array([t[3:6] for t in tab], np.int8), c=np.array([t[6:10] for t in tab], np.uint8),
                q=np.array([t[10:14] for t in tab], np.uint8), t=np.array([t[14:16] for t in tab], np.float32), i=np.array(idx, np.uint32))

def exporter(nom, parts, dossier):
    """parts : {nom: données cuites} -> json contenant du base64 gzippé"""
    tete, corps = {}, b''
    def pose(a):
        nonlocal corps
        o = len(corps); corps += a.tobytes(); corps += b'\0'*(-len(corps) % 4); return o
    for k, d in parts.items():
        lo, hi = d['p'].min(0), d['p'].max(0); e = np.maximum(hi-lo, 1e-6)
        P = np.zeros((len(d['p']), 4), np.uint16); P[:, :3] = np.round((d['p']-lo)/e*65535)
        N = np.zeros((len(d['p']), 4), np.int8); N[:, :3] = d['n']
        tete[k] = dict(v=len(P), i=len(d['i']), lo=[round(float(x), 5) for x in lo], e=[round(float(x), 5) for x in e], p=pose(P), n=pose(N), c=pose(d['c']), q=pose(d['q']),
                       t=pose(d['t'].astype(np.float16)), x=pose(d['i'].astype(np.uint16 if len(P) < 65536 else np.uint32)), l=0 if len(P) < 65536 else 1)
    h = json.dumps(tete).encode(); h += b' '*(-len(h) % 4)
    brut = len(h).to_bytes(4, 'little') + h + corps
    z = base64.b64encode(gzip.compress(brut, 9, mtime=0)).decode()
    os.makedirs(dossier, exist_ok=True)
    with open(os.path.join(dossier, nom + '.json'), 'w') as f: json.dump([z], f)
    print(nom, {k: (v['v'], v['i']//3) for k, v in tete.items()}, round(len(z)/1024), 'Ko')

_J = {}
def _une(k):
    f, kw = _J[k]; return k, cuire(f(), **kw)
def cuire_tout(jobs):
    """{nom: (fonction, options de cuisson)} -> pièces cuites, sur tous les cœurs"""
    import multiprocessing as mp
    _J.clear(); _J.update(jobs)
    with mp.get_context('fork').Pool(os.cpu_count()) as p: d = dict(p.imap_unordered(_une, list(jobs), 1))
    return {k: d[k] for k in jobs}
