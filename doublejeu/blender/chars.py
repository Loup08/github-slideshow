"""DOUBLE JEU — les 9 personnages : Nox, Vega, gardes de la Couronne, Baron.  usage : chars.py <clé> [aperçu]"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear import *
from mat import *
from human import Body, MPFB

T0 = time.time()


def log(*a):
    print('[%5.1fs]' % (time.time() - T0), *a, flush=True)


ARM = ('upperarm', 'lowerarm', 'clavicle', 'hand')


class Char:
    def __init__(s, key, **body):
        s.key = key
        reset()
        s.B = Body(**body); s.W = Wear(s.B); B = s.B
        s.col = s.W.cut('collider', 'helper-tights', lambda c, d: True)
        s.waist = s.W.J('spine_01').z; s.neck = s.W.J('neck_01'); s.head = s.W.J('head')
        s.top = B.V[B.grp['body'], 2].max()
        s.pairs = []   # (low, [high])
        s.surf = [s.W.tvh]; s.pbvh = None

    # --- enregistre une pièce : high = liste d'objets, low = objet (UV prêts), os = poids rigides ou None
    def add(s, low, highs, only=None, dens=1., cage=.02):
        low['dens'] = dens; low['cage'] = cage
        s.W.weights(low, only)
        s.pairs.append((low, highs))
        return low

    def tissue(s, name, keep, off, pin, m, grow=.08, extra=1, dens=1., after=None, zone=None, **kw):
        o = s.W.cut(name, 'helper-tights', keep)
        inflate(o, off); smooth_np(o, 3)
        cloth(o, s.col, pin, grow=grow, **kw)
        if after:
            after(o)
        if name == 'jacket' and s.pbvh:
            s.push(o, s.pbvh, .012, s.waist + .06)
        low = o.copy(); low.data = o.data.copy(); link(low); low.name = name + '_low'
        mod(low, 'DECIMATE', decimate_type='UNSUBDIV', iterations=2)
        s.panels(low)
        o.data.materials.append(m)
        mod(o, 'SUBSURF', levels=extra, render_levels=extra)
        if zone:
            mod(o, 'SUBSURF', levels=1, render_levels=1)
            a = o.data.color_attributes.new('zone', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', np.array([[*zone(v.co), 1] for v in o.data.vertices], np.float32).ravel())
        s.surf.insert(0, bvh(o))
        if name == 'pants':
            s.pbvh = s.surf[0]
        s.add(low, [o], dens=dens, cage=.018)
        return o

    def panels(s, o):
        """patron : devant / dos / manches, coutures sur les côtés"""
        me = o.data; n = len(me.polygons); lab = np.zeros(n, int); t = s.W.tvh; dom = lambda c: s.W.names[int(np.argmax(sum(s.W.WM[j] / (d + 1e-3) for _, j, d in s.W.kd.find_n(c, 4))))]
        for i, f in enumerate(me.polygons):
            h = t.find_nearest(f.center); b = dom(f.center)
            lab[i] = (1 if h[1].y > 0 else 0) + (2 if b.startswith(('upperarm', 'lowerarm', 'hand')) else 0) + (4 if f.center.x > 0 and (b.startswith(('upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot'))) else 0)
        ek = {}
        for i, f in enumerate(me.polygons):
            for e in f.edge_keys:
                ek.setdefault(e, []).append(i)
        nb = [[] for _ in range(n)]
        for v in ek.values():
            if len(v) == 2:
                nb[v[0]].append(v[1]); nb[v[1]].append(v[0])
        for _ in range(8):
            new = lab.copy()
            for i in range(n):
                q = [lab[j] for j in nb[i]]
                b = max(set(q), key=q.count) if q else lab[i]
                if q.count(b) >= 3 or (q.count(b) >= 2 and q.count(lab[i]) <= 1):
                    new[i] = b
            lab = new
        for e in me.edges:
            v = ek.get(tuple(sorted(e.vertices)), []); e.use_seam = bool(len(v) == 2 and lab[v[0]] != lab[v[1]])
        active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.002); bpy.ops.object.mode_set(mode='OBJECT')

    def push(s, o, tree, d, zmax):
        V = verts(o)
        for i, v in enumerate(V):
            if v[2] > zmax or abs(v[0]) > .3:
                continue
            r = Vector((v[0], v[1] - .01, 0)); L = r.length
            if L < .01:
                continue
            r /= L; h = tree.ray_cast(Vector((0, .01, v[2])) + r * .5, -r)
            if h[0]:
                need = .5 - h[3] + d
                if L < need:
                    V[i, :2] = [r.x * need, r.y * need + .01]
        set_verts(o, V); return o

    # --- tenues
    def jacket(s, m, grow=.08, off=.024, hem=.15, sleeves=True, collar=.02, **kw):
        w, nk = s.waist, s.neck
        wr = [s.W.J('hand_l'), s.W.J('hand_r')]; el = [s.W.J('lowerarm_l'), s.W.J('lowerarm_r')]

        def keep(c, d):
            if not sleeves and any(x.startswith(('lowerarm', 'upperarm')) for x in d) and abs(c[0]) > .235:
                return False
            return (c[2] > w - hem and not (c[2] < w - .1 and all(x.startswith('calf') for x in d))) and (abs(c[0]) < .22 or c[2] > w + .05 or any(x.startswith(ARM) for x in d)) or (abs(c[0]) > .35 and c[2] > .8)

        def pin(v):
            v = Vector(v); a = 0
            for q in wr:
                a = max(a, 1 - ((v - q).length - .05) / .05)
            if abs(v.x) < .12:
                a = max(a, 1 - (nk.z - collar - v.z) / .05)
            if abs(v.x) < .3:
                a = max(a, 1 - (v.z - (w - hem + .03)) / .03)
            if not sleeves and abs(v.x) > .2:
                a = max(a, .8)
            return a
        return s.tissue('jacket', keep, off, pin, m, grow=grow, **kw)

    def pants(s, m, grow=.08, off=.02, bottom=.17, pinb=.24, **kw):
        w = s.waist
        return s.tissue('pants', lambda c, d: c[2] < w + .02 and abs(c[0]) < .4 and c[2] > bottom and not any(x.startswith(ARM) for x in d) , off,
                        lambda v: max(1 - (w - v[2]) / .05, 1 - (v[2] - pinb) / .05), m, grow=grow, **kw)

    def boots(s, m, ms, top=.27, thick=.012, laces=True, low_tris=1300, shoe=False):
        B = s.B
        o = s.W.cut('boots', 'body', lambda c, d: c[2] < top)
        V0 = verts(o)[:, 2]
        inflate(o, thick + .018 * np.clip((V0 - .10) / .08, 0, 1))
        # ferme le haut pour le remaillage
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bm.to_mesh(o.data); bm.free()
        mod(o, 'REMESH', mode='VOXEL', voxel_size=.007)
        smooth_np(o, 8, .5)
        V = verts(o); V[:, 2] = np.maximum(V[:, 2] + .012, .02)
        toe = np.clip((-.10 - V[:, 1]) / .06, 0, 1); hi_ = V[:, 2] > .04
        V[hi_, 2] += toe[hi_] * .014
        set_verts(o, V); smooth_np(o, 6)
        # semelle
        sol = o.copy(); sol.data = o.data.copy(); link(sol); inflate(sol, .0035)
        V = verts(sol); V[:, 2] = np.clip(V[:, 2] - .016, 0, .024)
        set_verts(sol, V)
        bm = bmesh.new(); bm.from_mesh(sol.data); bmesh.ops.dissolve_degenerate(bm, dist=.0005, edges=bm.edges); bm.to_mesh(sol.data); bm.free()
        mod(sol, 'REMESH', mode='VOXEL', voxel_size=.007); smooth_np(sol, 1)
        o.data.materials.clear(); o.data.materials.append(m); sol.data.materials.clear(); sol.data.materials.append(ms)
        hs = [o, sol]
        if laces:
            t = bvh(o)
            for sd in (1, -1):
                fx = s.W.J('foot_l').x * sd; fy = s.W.J('foot_l').y
                for i in range(6):
                    z = .11 + i * .026
                    pts = []
                    for u in np.linspace(-.03, .03, 9):
                        h = t.ray_cast(Vector((fx + u, fy - .4, z + abs(u) * .1)), Vector((0, 1, 0)))
                        if h[0]:
                            pts.append(h[0] + Vector((0, -.002, 0)))
                    if len(pts) > 3:
                        hs.append(tube(pts, .0032, smart('lacet', 0x0c0c0c, rough=.8)))
        low = join_copy([o, sol], 'boots_low')
        mod(low, 'REMESH', mode='VOXEL', voxel_size=.01)
        mod(low, 'DECIMATE', ratio=min(1, low_tris / max(1, tris(low))))
        unwrap(low)
        s.add(low, hs, dens=.75, cage=.02)

    def gloves(s, m, off=.003, cuff=None, bare=False, tris_=1500, plate=None):
        """mains : gants (bare = peau)"""
        o = s.W.cut('hands', 'body', lambda c, d: any(x.startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')) for x in d) or (abs(c[0]) > .47 and c[2] > .9))
        if not bare:
            inflate(o, off); smooth_np(o, 1, .3)
        hi = o.copy(); hi.data = o.data.copy(); link(hi); mod(hi, 'SUBSURF', levels=1, render_levels=1)
        hi.data.materials.append(m)
        mod(o, 'DECIMATE', ratio=min(1, tris_ / tris(o)))
        hs = [hi]
        if plate:
            for sd in ('l', 'r'):
                a, b = s.W.J('middle_01_' + sd), s.W.J('hand_' + sd)
                d = (a - b).normalized(); side = (s.W.J('index_01_' + sd) - s.W.J('pinky_01_' + sd)).normalized(); up = d.cross(side).normalized() * (1 if sd == 'r' else -1)
                hs.append(rbox((.07, .05, .014), a - d * .012 + up * .014, Matrix((side, d, up)).transposed(), .005, plate))
        s.add(o, hs, dens=1.0, cage=.02)
        return o

    def face(s, m, zmin=None, tris_=2600, dens=1.5, keep=None):
        zc = zmin or s.neck.z - .05
        o = s.W.cut('head', 'body', lambda c, d: c[2] > zc and abs(c[0]) < .13 and (keep is None or keep(c)))
        for g in ('helper-l-eye', 'helper-r-eye'):
            e = s.W.cut('eye', g, lambda c, d: True); e.data.materials.append(eye_mat()); 
            el = join_copy([e], 'eye_low'); mod(el, 'DECIMATE', ratio=.35); s.add(el, [e], {'head': 1}, dens=2.0)
        hi = o.copy(); hi.data = o.data.copy(); link(hi); mod(hi, 'SUBSURF', levels=2, render_levels=2); hi.data.materials.append(m)
        mod(o, 'DECIMATE', ratio=min(1, tris_ / tris(o)))
        s.add(o, [hi], dens=dens, cage=.012)
        s.headbvh = bvh(hi); s.surf.append(s.headbvh)
        return hi

    def shell(s, name, group, keep, off, m, sm=4, thick=.004, tris_=700, only=None, dens=1., after=None, sub=1):
        """coque : portion du corps gonflée et lissée (cagoule, gilet, cheveux…)"""
        o = s.W.cut(name, group, keep); inflate(o, off); smooth_np(o, sm)
        if after:
            set_verts(o, after(verts(o)))
        mod(o, 'SOLIDIFY', thickness=thick, offset=1)
        hi = o.copy(); hi.data = o.data.copy(); link(hi); mod(hi, 'SUBSURF', levels=sub, render_levels=sub); hi.data.materials.append(m)
        if tris(o) > tris_:
            mod(o, 'DECIMATE', ratio=tris_ / tris(o))
        if group == 'helper-tights':
            unwrap(o, 75)
        s.add(o, [hi], only, dens=dens, cage=.015)
        s.surf.insert(0, bvh(hi))
        return hi

    # rayon vers le vêtement : front=1 (devant), -1 (dos)
    def hit(s, x, z, front=1, off=0.):
        best = None
        for t in s.surf:
            h = t.ray_cast(Vector((x, -front * 1.0, z)), Vector((0, front, 0)))
            if h[0] and (best is None or h[0].y * front < best[0].y * front):
                best = (h[0], h[1])
        if best is None:
            return Vector((x, 0, z)), Vector((0, -front, 0))
        n = best[1]
        if n.y * front > 0:
            n = -n
        return best[0] + n * off, n

    def stick(s, size, x, z, m, front=1, b=.006, sink=.35, only=None, tilt=0., dens=1., flat=True, extra=None):
        """pose une boîte arrondie sur la poitrine/le dos/la ceinture"""
        p, n = s.hit(x, z, front)
        if flat:
            n = Vector((n.x, n.y, 0)).normalized()
        up = Vector((0, 0, 1)); r = up.cross(n).normalized(); up = n.cross(r)
        R = Matrix((r, up, n)).transposed().to_4x4() @ Matrix.Rotation(tilt, 4, 'Z')
        c = p + n * size[2] * (.5 - sink)
        hi = rbox(size, c, R.to_3x3(), b, m, 3); lo = rbox(size, c, R.to_3x3(), b, None, 1); unwrap(lo)
        hs = [hi] + ([x for x in extra(c, R.to_3x3(), n)] if extra else [])
        s.add(lo, hs, only or {'spine_03' if z > s.waist + .22 else 'spine_01' if z > s.waist - .02 else 'pelvis': 1}, dens=dens, cage=.012)
        return c, R.to_3x3(), n

    def rigid(s, highs, only, tris_=600, dens=1., cage=.012, lows=None):
        lo = join_copy(lows or highs, 'rig_low')
        if tris(lo) > tris_:
            mod(lo, 'DECIMATE', ratio=tris_ / tris(lo))
        unwrap(lo)
        return s.add(lo, highs, only, dens=dens, cage=cage)

    def belt(s, m, buckle=None, z=None, h=.045, r=.012):
        z = z or s.waist - .035
        pts = ring_on(s, z)
        hi = band(pts, h, r, m, 3); lo = band(pts[::2], h, r, None, 1); unwrap(lo)
        hs = [hi]
        if buckle:
            p, n = s.hit(0, z, 1); hs.append(rbox((.05, .042, .012), p + Vector((0, -.012, 0)), Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).transposed(), .004, buckle))
        s.add(lo, hs, {'pelvis': .7, 'spine_01': .3}, cage=.02)


# ---------------------------------------------------------------- géométrie utilitaire
def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def bvh(o):
    return BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])


def join_copy(objs, name):
    c = []
    for o in objs:
        q = o.copy(); q.data = o.data.copy(); link(q); c.append(q)
    j = join(c, name)
    j.data.transform(j.matrix_world); j.matrix_world = Matrix()
    return j


def rbox(size, loc, R=None, b=.004, m=None, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if b:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(b, min(size) * .45), segments=seg, profile=.6, affect='EDGES')
    M = (R.to_4x4() if R else Matrix()); M.translation = Vector(loc)
    bm.transform(M)
    me = bpy.data.meshes.new('box'); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('box', me)); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if m:
        me.materials.append(m)
    return o


def tube(pts, r, m=None, seg=8, close=False, flat=1.):
    pts = [Vector(p) for p in pts]; n = len(pts); V, F = [], []
    up = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if close or i else p; b = pts[(i + 1) % n] if close or i < n - 1 else p
        d = (b - a).normalized(); u = d.cross(up) if abs(d.z) < .95 else d.cross(Vector((0, 1, 0))); u.normalize(); w = u.cross(d)
        for k in range(seg):
            t = k / seg * 2 * math.pi; V.append(p + u * math.cos(t) * r + w * math.sin(t) * r * flat)
    m_ = n if close else n - 1
    for i in range(m_):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg; c, d = ((i + 1) % n) * seg + (k + 1) % seg, ((i + 1) % n) * seg + k
            F.append((a, b, c, d))
    if not close:
        F.append(tuple(range(seg))[::-1]); F.append(tuple((n - 1) * seg + k for k in range(seg)))
    return mesh_obj('tube', V, F, [m] if m else [])


def ring_on(s, z, n=40, cx=0., cy=.01):
    """contour du vêtement à la hauteur z"""
    pts = []
    for k in range(n):
        a = k / n * 2 * math.pi; d = Vector((math.cos(a), math.sin(a), 0)); best = 0
        for t in s.surf[:4]:
            h = t.ray_cast(Vector((cx, cy, z)) + d * .6, -d)
            if h[0] and h[3] < .6:
                best = max(best, .6 - h[3])
        pts.append(Vector((cx, cy, z)) + d * (best or .15))
    # lissage
    for _ in range(3):
        pts = [(pts[i - 1] + pts[i] * 2 + pts[(i + 1) % n]) / 4 for i in range(n)]
    return pts


def band(pts, h, r, m=None, seg=2, close=True):
    """bande (ceinture, sangle) : section rectangulaire h × r le long de pts, normale horizontale"""
    n = len(pts); V, F = [], []
    prof = [(-.5, 0), (-.5, .7), (-.42, 1), (.42, 1), (.5, .7), (.5, 0)] if seg > 1 else [(-.5, 0), (-.46, 1), (.46, 1), (.5, 0)]
    q = len(prof)
    c = sum(pts, Vector()) / n
    for i, p in enumerate(pts):
        a = pts[i - 1] if i or close else p; b = pts[(i + 1) % n] if close or i < n - 1 else p
        t = (b - a).normalized(); o_ = t.cross(Vector((0, 0, 1))).normalized()
        if o_.dot(p - c) < 0:
            o_ = -o_
        for u, w in prof:
            V.append(p + Vector((0, 0, u * h)) + o_ * (w * r - .002))
    for i in range(n if close else n - 1):
        for k in range(q - 1):
            a, b = i * q + k, i * q + k + 1; j = (i + 1) % n
            F.append((a, j * q + k, j * q + k + 1, b))
    return mesh_obj('band', V, F, [m] if m else [])


def strap(s, path, w, r, m, only, n=26, dens=1.):
    """sangle plate plaquée sur le vêtement : path = [(x, z, front)] interpolés ; passe par-dessus l'épaule"""
    P = []
    for p0, p1 in zip(path[:-1], path[1:]):
        k = max(2, int(n / (len(path) - 1)))
        for i in range(k):
            t = i / k; P.append([a + (b - a) * t for a, b in zip(p0, p1)])
    P.append(list(path[-1]))
    tr = s.surf[0]; pts, nr = [], []
    ax = lambda q: Vector((q.x * .5, .012, min(q.z, s.neck.z - .10)))
    for q in P:
        q = Vector(q); c = ax(q); d = (q - c).normalized(); best = None
        for t in s.surf[:3]:
            h = t.ray_cast(c + d * .6, -d)
            if h[0] and h[3] < .58 and (best is None or h[3] < best[1]):
                best = (h[0], h[3])
        pts.append(best[0] if best else q); nr.append(d)
    for _ in range(3):
        nr = [nr[0]] + [(nr[i - 1] + nr[i] * 2 + nr[i + 1]).normalized() for i in range(1, len(nr) - 1)] + [nr[-1]]
        pts = [pts[0]] + [(pts[i - 1] + pts[i] * 2 + pts[i + 1]) / 4 for i in range(1, len(pts) - 1)] + [pts[-1]]
    # ressort au-dessus du tissu sur toute la largeur
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); sd = t.cross(nr[i]).normalized(); lift = 0
        for u in (-.45, 0, .45):
            for tt in s.surf[:3]:
                h = tt.ray_cast(p + sd * u * w + nr[i] * .3, -nr[i])
                if h[0] and h[3] < .3:
                    lift = max(lift, .3 - h[3])
        pts[i] = p + nr[i] * (min(lift, .05) + .001)
    V, F = [], []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); sd = t.cross(nr[i]).normalized(); nn = sd.cross(t).normalized()
        if nn.dot(nr[i]) < 0:
            nn = -nn
        for u, h in ((-.5, -.012), (-.5, r), (.5, r), (.5, -.012)):
            V.append(p + sd * u * w + nn * h)
    for i in range(len(pts) - 1):
        for k in range(3):
            F.append((i * 4 + k, i * 4 + k + 1, i * 4 + 5 + k, i * 4 + 4 + k))
    hi = mesh_obj('strap', V, F, [m], smooth=False)
    lo = join_copy([hi], 'strap_low'); lo.data.materials.clear(); unwrap(lo)
    s.add(lo, [hi], only, dens=dens, cage=.015)
    return hi


def loft(rings, m=None, close=True, capt=False, capb=False):
    n = len(rings[0]); V = [p for r in rings for p in r]; F = []
    for i in range(len(rings) - 1):
        for k in range(n if close else n - 1):
            a, b = i * n + k, i * n + (k + 1) % n; F.append((a, b, b + n, a + n))
    if capt:
        F.append(tuple(range(n))[::-1])
    if capb:
        F.append(tuple((len(rings) - 1) * n + k for k in range(n)))
    return mesh_obj('loft', V, F, [m] if m else [])


def crown(c, R, n, size, m, thick=.004):
    """écusson de la Couronne (plaqué)"""
    w, h = size, size * .72
    P = [(-.5, -.5), (.5, -.5), (.5, .32), (.28, -.02), (.0, .5), (-.28, -.02), (-.5, .32)]
    bm = bmesh.new(); vs = [bm.verts.new((x * w, y * h, 0)) for x, y in P]; f = bm.faces.new(vs)
    e = bmesh.ops.extrude_face_region(bm, geom=[f]); [setattr(v, 'co', v.co + Vector((0, 0, thick))) for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]
    for x, y in ((.5, .36), (0, .56), (-.5, .36)):
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.07 * w, matrix=Matrix.Translation((x * w, y * h, thick * .6)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    M = R.to_4x4(); M.translation = Vector(c); bm.transform(M)
    me = bpy.data.meshes.new('crown'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    return link(bpy.data.objects.new('crown', me))


# ---------------------------------------------------------------- peau, yeux
def skin(name, base, stubble=0., lips=0x8a4a42, old=0., brow=0x1c130d, scar=False, hz=1.79, ey=-.12, eyez=1.775):
    n = N(name)
    uv = n.node('ShaderNodeUVMap').outputs[0]

    def mask(f):
        im = n.node('ShaderNodeTexImage'); im.image = bpy.data.images.load(MPFB + '/textures/' + f, check_existing=True); n.put(im.inputs[0], uv)
        return n.sep(im.outputs[0])[0]
    x, y, z = n.sep(n.co)[:3]
    ax = n.math('ABSOLUTE', x)
    b = srgb(base)
    col = n.mix(n.ramp(n.noise(22, 5), .35, .7), b, tuple(c * k for c, k in zip(b[:3], (.86, .74, .68))) + (1,))
    # rougeurs : nez, joues, oreilles
    front = n.ramp(y, ey + .055, ey, 0, 1)
    ck = n.math('MULTIPLY', n.ramp(n.math('ABSOLUTE', n.math('SUBTRACT', z, eyez - .045)), .03, .0), front)
    col = n.mix(n.math('MULTIPLY', ck, .35), col, tuple(c * k for c, k in zip(b[:3], (.95, .55, .48))) + (1,))
    lp = n.ramp(mask('mpfb_lips.jpg'), .3, .7)
    n_l = n.math('MULTIPLY', lp, .75)
    col = n.mix(n_l, col, srgb(lips))
    # barbe
    if stubble:
        sb = n.math('MULTIPLY', n.ramp(z, eyez - .045, eyez - .075), n.ramp(z, eyez - .17, eyez - .13))
        sb = n.math('MULTIPLY', sb, n.ramp(n.noise(260, 3, .7), .3, .62, .35, 1))
        sb = n.math('MULTIPLY', sb, n.math('SUBTRACT', 1., lp))
        col = n.mix(n.math('MULTIPLY', sb, stubble), col, srgb(brow))
    # sourcils
    bz = n.math('SUBTRACT', z, n.math('ADD', eyez + .024, n.math('MULTIPLY', n.math('SUBTRACT', ax, .033), -.18)))
    bw = n.math('MULTIPLY', n.ramp(n.math('ABSOLUTE', bz), .0075, .0035), n.math('MULTIPLY', n.ramp(n.math('ABSOLUTE', n.math('SUBTRACT', ax, .034)), .026, .018), front))
    bw = n.math('MULTIPLY', bw, n.ramp(n.noise(300, 2, .6, stretch=(.4, 1, 1.5)), .3, .55, .5, 1))
    col = n.mix(n.math('MULTIPLY', bw, .92), col, srgb(brow))
    # cernes
    ez = n.math('MULTIPLY', n.math('MULTIPLY', n.ramp(n.math('ABSOLUTE', n.math('SUBTRACT', z, eyez - .004)), .017, .004), n.ramp(n.math('ABSOLUTE', n.math('SUBTRACT', ax, .032)), .024, .01)), front)
    col = n.mix(n.math('MULTIPLY', ez, .4), col, tuple(c * k for c, k in zip(b[:3], (.42, .3, .3))) + (1,))
    h = n.math('ADD', n.math('MULTIPLY', n.noise(420, 3), .10), n.math('MULTIPLY', n.noise(60, 4), .15 + old * .6))
    if old:
        w = n.noise(70, 3, .6, stretch=(.35, 1, 3)); h = n.math('ADD', h, n.math('MULTIPLY', w, old * .9)); col = n.mix(n.ramp(w, .6, .42, 0, old * .3), col, tuple(c * .55 for c in b[:3]) + (1,))
    ao = n.ao(.03); col = n.mix(n.ramp(ao, .7, .25, 0, .55), col, tuple(c * k for c, k in zip(b[:3], (.35, .18, .15))) + (1,))
    return n.finish(col, n.math('SUBTRACT', .56, n.math('MULTIPLY', lp, .15)), 0., h, .0016, 0, .08)


def eye_mat():
    if 'eye' in bpy.data.materials:
        return bpy.data.materials['eye']
    n = N('eye'); g = n.node('ShaderNodeNewGeometry'); x, y, z = n.sep(g.outputs['Normal'])[:3]
    f = n.math('MULTIPLY', y, -1.)
    c = n.mix(n.ramp(f, .955, .962), srgb(0xd8d0c8), srgb(0x4a3320)); c = n.mix(n.ramp(f, .99, .993), c, srgb(0x050404))
    return n.finish(c, .12, 0.)
