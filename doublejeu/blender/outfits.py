"""DOUBLE JEU — garde-robe : une fonction par personnage."""
from chars import *

GOLD = lambda: smart('or', 0xd8a438, 0xb07818, rough=.28, metal=1., dirt=.4, dc=0x3a2408)
STEEL = lambda: smart('acier', 0x6a7078, 0x4a4f56, rough=.38, metal=1., wear=.6, wc=0xc8ccd0, dirt=.4)
BLKM = lambda: smart('polymere', 0x17191c, 0x22252a, rough=.55, wear=.35, wc=0x4a4e54, dirt=.35, dc=0x2a241c, grain=.0002, gs=700)
WEB = lambda c=0x16181a, k='sangle': smart(k, c, None, vs=40, rough=.82, wear=.25, wc=0x5a5a55, grain=.0006, gs=420)


def eye_z(s):
    return s.B.V[s.B.grp['joint-l-eye']].mean(0)


def SH(s, sd, lo=.10):
    """trajet d'une bretelle : poitrine → épaule → dos"""
    w, z = s.waist, s.neck.z
    return [(sd * .115, -.16, w + lo), (sd * .12, -.17, w + .24), (sd * .115, -.13, z - .10), (sd * .110, -.06, z - .01), (sd * .108, .02, z + .01), (sd * .108, .09, z - .03), (sd * .108, .15, z - .12), (sd * .10, .17, w + .22), (sd * .09, .17, w + lo)]


def basehead(s, tone, **kw):
    e = eye_z(s); s.eye = e
    return s.face(skin('peau_' + s.key, tone, eyez=float(e[2]), ey=float(e[1]) - .012, **kw), zmin=s.neck.z - .07)


def hood(s, m, up=True):
    hc = Vector((0, s.eye[1] + .085, s.eye[2])); z0 = hc.z
    # (dz, rx, ry, dy, ouverture en degrés)
    R = [(.139, .010, .012, .012, 0), (.133, .050, .062, .006, 0), (.115, .084, .106, -.004, 8), (.086, .103, .128, -.010, 26), (.046, .110, .137, -.012, 36), (0, .110, .136, -.010, 41), (-.045, .107, .128, -.004, 42),
         (-.086, .106, .116, .006, 38), (-.118, .114, .110, .014, 24), (-.142, .130, .118, .018, 6), (-.166, .156, .136, .020, 0), (-.186, .182, .150, .022, 0), (-.200, .192, .154, .024, 0)]
    n = 40; V, F = [], []
    for dz, rx, ry, dy, op in R:
        o = math.radians(op)
        for k in range(n):
            a = -math.pi + o + (2 * math.pi - 2 * o) * k / (n - 1)      # 0 = nuque, ±pi = devant
            fold = 1 + (.045 * math.sin(a * 5 + dz * 50) + .022 * math.sin(a * 11 - dz * 90)) * max(.12, min(1, (-dz - .02) / .10))
            V.append((math.sin(a) * rx * fold, hc.y + dy + math.cos(a) * ry * fold, z0 + dz + (.012 * abs(math.cos(a / 2)) if op else 0)))
    for i in range(len(R) - 1):
        for k in range(n - 1):
            a = i * n + k; F.append((a, a + 1, a + n + 1, a + n))
    o = mesh_obj('hood', V, F, [])
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    # couture centrale + ourlet
    mod(o, 'SOLIDIFY', thickness=.011, offset=0)
    lo = o.copy(); lo.data = o.data.copy(); link(lo); mod(lo, 'DECIMATE', ratio=.62); unwrap(lo)
    mod(o, 'SUBSURF', levels=2, render_levels=2); o.data.materials.append(m)
    hs = [o]
    t = bvh(o); pts = []
    for a in np.linspace(math.radians(38), math.radians(200), 26):
        d = Vector((0, -math.cos(a), math.sin(a))); h = t.ray_cast(hc + d * .5, -d)
        if h[0]:
            pts.append(h[0])
    hs.append(tube(pts, .0022, m))
    s.add(lo, hs, {'head': 1}, dens=1.1, cage=.012)
    # le bas suit le cou et les épaules
    lo.vertex_groups.clear(); Vv = verts(lo)
    gh, gn, gs = [lo.vertex_groups.new(name=b) for b in ('head', 'neck_01', 'spine_03')]
    for i, v in enumerate(Vv):
        k = float(np.clip((v[2] - (z0 - .16)) / .08, 0, 1)); j = float(np.clip((v[2] - (z0 - .2)) / .05, 0, 1))
        gh.add([i], k, 'REPLACE'); gn.add([i], (1 - k) * j, 'REPLACE'); gs.add([i], (1 - k) * (1 - j), 'REPLACE')
    s.surf.insert(0, bvh(o))


def gaiter(s, m, top=-.022, off=.0055, low=-.2):
    """masque de tissu : du nez au cou"""
    ez, ey = s.eye[2], s.eye[1]
    def keep(c, d):
        lim = ez + top - max(0, (c[1] - (ey + .02))) * .28
        return c[2] < lim and c[2] > ez + low and abs(c[0]) < .11
    s.shell('mask', 'body', keep, off, m, sm=10, thick=.0025, tris_=900, dens=1.2)


def zipper(s, m, z0, z1, x=0., w=.012):
    pts = [s.hit(x, z, 1, .0)[0] for z in np.linspace(z0, z1, 30)]
    pts = [Vector((p.x, min(q.y for q in pts[max(0, i - 1):i + 2]) - .002, p.z)) for i, p in enumerate(pts)]
    for _ in range(3):
        pts = [pts[0]] + [(pts[i - 1] + pts[i] * 2 + pts[i + 1]) / 4 for i in range(1, len(pts) - 1)] + [pts[-1]]
    s.rigid([tube(pts, w * .5, m, 8, flat=.45)], {'spine_02': 1}, tris_=120, cage=.012)
    lo = s.pairs[-1][0]; s.W.weights(lo)


def nox(s, skinv=0):
    jac, blk = {0: (0x8e1613, 0x161417), 1: (0x1b1b20, 0x0d0d10), 2: (0xc08a1c, 0x1c1408)}[skinv]
    basehead(s, 0xd0997a, stubble=.2)
    M = smart('veste', jac, None, vs=5, rough=.46, rv=.12, dirt=.35, dc=0x1a0a08, wear=.3, wc=0xd06a5a if skinv == 0 else 0x6a6a70, wsize=.006, grain=.0005, gs=260, dents=.0012, ds=30, zone=(blk, 0x8a8478))
    K = smart('noir', blk, 0x26232a, vs=8, rough=.78, dirt=.2, grain=.0005, gs=380)
    s.pants(smart('jean', 0x1f222b, 0x2f3440, vs=5, rough=.86, wear=.35, wc=0x4a5264, wsize=.01, grain=.0004, gs=500), grow=.09)
    w = s.waist; nk = s.neck; A, Z = s.W.J('upperarm_l'), s.W.J('lowerarm_l')
    def zone(v):
        x = abs(v.x); t = (Vector((x, v.y, v.z)) - A).dot((Z - A).normalized()) / (Z - A).length
        G = 9.
        yoke = max(min(v.z - (nk.z - .125), (.22 - t) * .28), min(w - .085 - v.z, .3 - x))
        return (.5 + yoke * G * 2, .5 + max(.03 - abs(t - .33), .03 - abs(t - .44)) * .28 * G * 4, 0.)
    s.jacket(M, grow=.08, hem=.14, zone=zone)
    s.boots(smart('cuir', 0x131212, 0x241e1a, rough=.42, wear=.5, wc=0x5a4a3c, dirt=.4, dents=.0008, ds=60), smart('semelle', 0x0b0b0b, rough=.9, dirt=.5, dc=0x3a3026))
    s.gloves(K, plate=BLKM())
    hair(s, 0x1a100a, off=.007, tufts=True); gaiter(s, K); hood(s, K)
    w = s.waist
    zipper(s, STEEL(), w - .1, s.neck.z - .09)
    # empiècements noirs aux épaules, poches, sangle de sac
    for sd in (1, -1):
        s.stick((.10, .016, .012), sd * .10, w + .045, STEEL(), b=.003, sink=.3, tilt=sd * .25, dens=.8)
        strap(s, SH(s, sd), .042, .007, WEB(), None)
        s.stick((.075, .11, .035), sd * .115, w + .15, WEB(0x141416, 'poche'), b=.01, sink=.2)
    s.stick((.26, .34, .10), 0, w + .23, smart('sac', 0x1c1a1c, 0x2a2628, vs=9, rough=.8, wear=.3, wc=0x5a5458, grain=.0005, gs=380, dents=.003, ds=18), front=-1, b=.04, sink=.12, dens=.8)
    s.stick((.20, .13, .05), 0, w + .16, WEB(0x201c1e, 'poche2'), front=-1, b=.018, sink=-1.9, dens=.8)
    s.belt(WEB(), STEEL())
    holster(s, -1)


def holster(s, sd=1):
    x = .17 * sd; w = s.waist
    c = Vector((x + .035 * sd, .0, w - .2))
    hs = [rbox((.045, .085, .17), c, Euler((.12, 0, 0)).to_matrix(), .012, BLKM(), 3), rbox((.032, .05, .07), c + Vector((0, .02, .11)), Euler((.3, 0, 0)).to_matrix(), .008, BLKM(), 3)]
    s.rigid(hs, {'thigh_l' if sd > 0 else 'thigh_r': .65, 'pelvis': .35}, tris_=180)


def cap(s, m, back=False, badge=False, brimm=None):
    ex, ey, ez = 0, s.eye[1], s.eye[2]; cy = ey + .083; z0 = ez + .036
    prof = [(0, .086, .107), (.022, .088, .109), (.045, .085, .105), (.066, .073, .090), (.080, .048, .058), (.086, .016, .018)]
    n = 36
    rings = [[Vector((math.sin(k / n * 2 * math.pi) * rx, cy - math.cos(k / n * 2 * math.pi) * ry, z0 + dz + (.012 * math.cos(k / n * 2 * math.pi) if dz < .05 else 0) * (-1 if back else 1))) for k in range(n)] for dz, rx, ry in prof]
    rings.insert(0, [Vector((v.x * .97, cy + (v.y - cy) * .97, v.z)) for v in rings[0]])
    o = loft(rings, m, capb=True); hs = [o]; mod(o, 'SUBSURF', levels=1, render_levels=2)
    sg = 1 if back else -1
    # visière
    V, F = [], []; q = 16; rr = 5
    for j in range(rr):
        t = j / (rr - 1)
        for i in range(q):
            a = (i / (q - 1) - .5) * 2.1; e = math.cos(a * .75)
            r = 1 + t * .72 * max(0, e) ** 1.2
            V.append((math.sin(a) * .088 * (1 + t * .06), cy + sg * math.cos(a) * .107 * r, z0 + .012 - t * .022 - (a * a) * .014 * t))
    for j in range(rr - 1):
        for i in range(q - 1):
            a = j * q + i; F.append((a, a + 1, a + q + 1, a + q))
    b = mesh_obj('brim', V, F, [brimm or m]); mod(b, 'SOLIDIFY', thickness=.004, offset=0); b2 = join_copy([b], 'b2'); mod(b, 'SUBSURF', levels=1, render_levels=1); hs.append(b)
    lows = [join_copy([o], 'c2'), b2]; mod(lows[0], 'DECIMATE', ratio=.12)
    hs.append(rbox((.012, .012, .006), (0, cy, z0 + .088), None, .002, m))
    if badge:
        R = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).transposed(); t = bvh(o); h = t.ray_cast(Vector((0, cy - .5, z0 + .036)), Vector((0, 1, 0)))
        hs.append(crown(h[0] + Vector((0, -.001, 0)), Matrix(((1, 0, 0), (0, .25, -1), (0, 1, .25))), None, .042, GOLD(), .006))
    s.rigid(hs, {'head': 1}, tris_=560, dens=1.1, lows=lows)
    s.surf.insert(0, bvh(o))


def goggles(s, frame, lens, dz=.062, dy=0.):
    """lunettes de vision relevées sur le front (sangle autour de la tête)"""
    ey, ez = s.eye[1], s.eye[2]; cy = ey + .083; z = ez + dz
    pts = [Vector((math.sin(a) * .094, cy - math.cos(a) * .114, z + .004 * math.cos(a))) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    hs = [band(pts, .024, .006, WEB(0x101214, 'sangle_t'), 3)]; em = []
    for sd in (1, -1):
        c = Vector((sd * .034, cy - .118 + dy, z)); R = Euler((math.radians(-8), 0, sd * .28)).to_matrix()
        ring = [[c + R @ Vector((math.sin(a) * rx * (1 + .12 * math.cos(2 * a)), yy, math.cos(a) * rz)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)] for rx, rz, yy in ((.031, .025, .02), (.034, .028, .0), (.033, .027, -.016), (.028, .022, -.018), (.027, .021, -.010))]
        f = loft(ring, frame); mod(f, 'SUBSURF', levels=1, render_levels=1); hs.append(f)
        l = loft([[c + R @ Vector((math.sin(a) * .027, -.0105, math.cos(a) * .021)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)], [c + R @ Vector((math.sin(a) * .012, -.0145, math.cos(a) * .010)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)]], lens, capb=True)
        em.append(l)
    hs.append(rbox((.022, .016, .016), (0, cy - .127 + dy, z), None, .004, frame))
    s.rigid(hs, {'head': 1}, tris_=760, dens=1.2); s.rigid(em, {'head': 1}, tris_=160)


def vega(s, skinv=0):
    jac, pan, len_ = {0: (0x1d55b8, 0x12151c, 0x33e0ff), 1: (0xd8dae0, 0x2a2c34, 0xff3fc0), 2: (0x12181f, 0x0a0d11, 0x40ff90)}[skinv]
    basehead(s, 0xbf8a68, stubble=0., brow=0x15100e)
    hair(s, 0x14110f, tufts=True)
    M = smart('veste', jac, None, vs=5, rough=.6, rv=.12, dirt=.3, dc=0x0a0e18, wear=.3, wc=0x6a9ae0 if skinv == 0 else 0x9098a0, wsize=.006, grain=.0004, gs=300, dents=.0012, ds=28, zone=(pan, 0xc8ccd4))
    K = smart('noir', pan, 0x22262e, vs=8, rough=.72, dirt=.2, grain=.0005, gs=380)
    s.pants(smart('cargo', 0x23262d, 0x343842, vs=5, rough=.85, wear=.3, wc=0x5a6070, wsize=.01, grain=.0004, gs=450), grow=.10)
    w = s.waist; nk = s.neck; A, Z = s.W.J('upperarm_l'), s.W.J('lowerarm_l'); E = s.W.J('hand_l')
    def zone(v):
        x = abs(v.x); q = Vector((x, v.y, v.z)); t = (q - A).dot((Z - A).normalized()) / (Z - A).length; u = (q - Z).dot((E - Z).normalized()) / (E - Z).length
        G = 18.
        side = min(x - (.115 + .03 * math.sin(v.z * 9)), .24 - x, nk.z - .2 - v.z, (.1 - t) * .28)
        arm = min((t - .25) * .28, (.62 - t) * .28, v.x - .2)
        return (.5 + max(side, (u - .72) * .25, min(w - .08 - v.z, .3 - x), arm) * G, .5 + (.022 - abs(t - .17)) * .28 * G * 3, 0.)
    s.jacket(M, grow=.08, hem=.13, zone=zone)
    collar(s, K)
    s.boots(smart('cuir', 0x15161a, 0x2a2c32, rough=.5, wear=.5, wc=0x5a5c62, dirt=.3, dents=.0006, ds=60), smart('semelle', len_ if skinv else 0x20242c, rough=.8, dirt=.3))
    s.gloves(K, plate=BLKM())
    cap(s, K, back=True)
    L = smart('verre', len_, None, rough=.12, emit=len_)
    goggles(s, BLKM(), L)
    w = s.waist
    zipper(s, STEEL(), w - .1, s.neck.z - .1)
    for sd in (1, -1):
        strap(s, SH(s, sd), .036, .007, WEB(), None)
        s.stick((.046, .024, .012), sd * .122, w + .235, STEEL(), b=.003, sink=-.3)
        for lv in (0,):
            c = s.W.J('thigh_' + ('l' if sd > 0 else 'r')).lerp(s.W.J('calf_' + ('l' if sd > 0 else 'r')), .55)
            s.rigid([rbox((.05, .13, .15), c + Vector((sd * .092, .0, 0)), Euler((0, sd * .08, 0)).to_matrix(), .014, smart('poche_c', 0x23262d, 0x343842, rough=.85, wear=.3, wc=0x5a6070), 3)], {'thigh_l' if sd > 0 else 'thigh_r': 1}, tris_=110)
    # sangle de poitrine et sac de hacker
    pts = [s.hit(x, w + .235, 1, .004)[0] for x in np.linspace(-.12, .12, 12)]
    s.rigid([band(pts, .024, .006, WEB(), 3, close=False)], {'spine_03': 1}, tris_=120)
    pk = smart('coque', 0x1b1f27, 0x2b313c, rough=.45, wear=.5, wc=0x7a8494, dirt=.3, grain=.0002, gs=600)
    s.stick((.27, .36, .085), 0, w + .22, pk, front=-1, b=.03, sink=.12, dens=.9)
    s.stick((.18, .10, .03), 0, w + .30, BLKM(), front=-1, b=.01, sink=-3.2, dens=.9)
    c, R, n = s.stick((.13, .012, .008), 0, w + .30, L, front=-1, b=.003, sink=-15.8)
    p, n = s.hit(.11, w + .38, -1)
    s.rigid([tube([p + Vector((0, .03, -.02)), p + Vector((0, .032, .22))], .004, BLKM(), 6), rbox((.018, .018, .05), p + Vector((0, .03, .0)), None, .004, BLKM())], {'spine_03': 1}, tris_=60)
    # bracelet ordinateur
    a, b = s.W.J('lowerarm_l'), s.W.J('hand_l'); d = (b - a).normalized(); up = Vector((.55, -.35, .75)); up = (up - d * up.dot(d)).normalized(); sd = d.cross(up)
    R = Matrix((sd, d, up)).transposed(); c = a.lerp(b, .68) + up * .058
    s.rigid([rbox((.066, .12, .018), c, R, .006, BLKM(), 3)], {'lowerarm_l': 1}, tris_=90, lows=None)
    s.rigid([rbox((.052, .095, .004), c + up * .0095, R, .002, L, 2)], {'lowerarm_l': 1}, tris_=24)
    s.belt(WEB(), STEEL()); holster(s, -1)


def collar(s, m, h=.075):
    nk = s.neck; n = 36; rings = []
    for t, k in ((0, 1.24), (.35, 1.12), (.8, 1.08), (1, 1.12)):
        r = []
        for i in range(n):
            a = -math.pi + .34 + (2 * math.pi - .68) * i / (n - 1)
            r.append(Vector((math.sin(a) * .078 * k, nk.y - .004 + math.cos(a) * .082 * k - (.02 if t < .5 else .012), nk.z - .035 + t * h - .03 * max(0, -math.cos(a)) * (1 - t * .3))))
        rings.append(r)
    o = loft(rings, None, close=False); mod(o, 'SOLIDIFY', thickness=.008, offset=0); lo = join_copy([o], 'col_low'); unwrap(lo)
    mod(o, 'SUBSURF', levels=2, render_levels=2); o.data.materials.append(m)
    s.add(lo, [o], {'neck_01': .5, 'spine_03': .5}, cage=.012)


def hair(s, col, tufts=False, slick=False, off=.010):
    ey, ez = s.eye[1], s.eye[2]
    n = N('cheveux_%06x' % col); w = n.noise(150, 4, .7, stretch=(1, .16, .3) if slick else (1, .5, .25))
    c = n.mix(n.ramp(w, .3, .7), srgb(col), tuple(min(1, x * 2.6 + .01) for x in srgb(col)[:3]) + (1,))
    m = n.finish(c, .5, 0., n.math('MULTIPLY', w, 2.2), .002)

    def keep(q, d):
        x, y, z = q; f = y - ey
        if z > ez + .062 + max(0, .03 - abs(x)) * .2:
            return True
        return f > .062 + (.02 if z < ez + .02 else 0) and z > ez - .055 and not (abs(x) > .062 and z < ez + .025 and f < .11)
    s.shell('hair', 'body', keep, off, m, sm=2, thick=.004, tris_=900, only={'head': 1}, dens=1.1)
    if tufts:
        hs = []
        rnd = np.random.RandomState(4)
        for i in range(17):
            x = (i / 16 - .5) * .15; a = x / .078; p = Vector((x, ey + .083 - math.sqrt(max(0, 1 - a * a * .85)) * .099, ez + .058 + rnd.rand() * .006)); L = .026 + rnd.rand() * .022
            sw = .55 if x > -.02 else -.5
            q = [p + Vector(((sw * L + x * .15) * t * t + rnd.randn() * .001, -.016 * math.sin(t * 2.4), -L * t)) for t in np.linspace(0, 1, 6)]
            V, F = [], []
            for k, c_ in enumerate(q):
                wd = .0135 * (1 - (k / 5.15) ** 1.6)
                V += [c_ + Vector((-wd, .003, 0)), c_ + Vector((0, -.003, 0)), c_ + Vector((wd, .003, 0))]
            for k in range(5):
                for j in (0, 1):
                    F.append((k * 3 + j, k * 3 + j + 1, k * 3 + j + 4, k * 3 + j + 3))
            hs.append(mesh_obj('tuft', V, F, [m]))
        t = join(hs, 'tufts'); mod(t, 'SOLIDIFY', thickness=.002, offset=0); s.rigid([t], {'head': 1}, tris_=500, dens=.7)


def vest(s, m, off=.05, z0=.02, thick=.02, tris_=900):
    w = s.waist; nk = s.neck
    def keep(c, d):
        x, y, z = abs(c[0]), c[1], c[2]
        if z < w + z0 or z > nk.z - .055:
            return False
        lim = .205 if z < w + .2 else .205 - (z - (w + .2)) * .75
        return x < lim and not any(q.startswith(('upperarm', 'lowerarm')) for q in d)
    o = s.shell('vest', 'helper-tights', keep, off, m, sm=8, thick=thick, tris_=tris_, sub=2)
    return o


def molle(s, z0, z1, m, hw=.14, front=1, step=.032):
    """rangées de sangles cousues"""
    hs = []
    for z in np.arange(z0, z1, step):
        pts = [s.hit(x, z, front, .0)[0] for x in np.linspace(-hw, hw, 14)]
        hs.append(band(pts, .017, .005, m, 3, close=False))
    s.rigid(hs, None, tris_=60 * len(hs), dens=.7)


def guard(s):
    basehead(s, 0xc99878, stubble=.55)
    hair(s, 0x1c1410, off=.005)
    SH = smart('chemise', 0x51658c, 0x43557a, vs=5, rough=.78, dirt=.3, wear=.2, wc=0x4a5878, grain=.0004, gs=450)
    s.pants(smart('pantalon', 0x171b26, 0x232836, vs=5, rough=.82, wear=.25, wc=0x3a4256, wsize=.01, grain=.0004, gs=450), grow=.08)
    s.jacket(SH, grow=.08, hem=.05)
    collar(s, SH, h=.05)
    s.boots(smart('cuir', 0x0e0e10, 0x1c1c1e, rough=.35, wear=.4, wc=0x4a4a4c, dirt=.4), smart('semelle', 0x0a0a0a, rough=.9, dirt=.5, dc=0x3a3026))
    s.gloves(smart('gant', 0x121214, rough=.7, grain=.0004), plate=None)
    V = smart('gilet', 0x10131b, 0x181d2a, vs=8, rough=.74, wear=.4, wc=0x3e4a66, dirt=.35, grain=.0006, gs=350)
    vest(s, V)
    w = s.waist
    molle(s, w + .06, w + .17, WEB(0x10141e, 'molle'))
    for x in (-.10, 0, .10):
        s.stick((.078, .115, .034), x, w + .105, WEB(0x121724, 'poche'), b=.009, sink=.1, dens=.9)
        s.stick((.080, .04, .012), x, w + .15, WEB(0x0e121c, 'rabat'), b=.004, sink=-2.6, dens=.6)
    emblem(s, .085, w + .285, .06)
    emblem(s, 0, w + .27, .16, front=-1)
    # radio d'épaule
    s.stick((.045, .10, .035), -.105, w + .28, BLKM(), b=.008, sink=.1)
    p, n = s.hit(-.09, w + .36, 1)
    s.rigid([tube([p + Vector((0, -.012, -.02)), p + Vector((0, -.008, .10))], .0045, BLKM(), 6)], {'spine_03': 1}, tris_=40)
    s.belt(WEB(), GOLD(), h=.05)
    for x, sz in ((.14, (.05, .08, .035)), (-.13, (.06, .07, .035)), (.075, (.04, .07, .03))):
        s.stick(sz, x, w - .045, BLKM(), b=.008, sink=.05, only={'pelvis': 1})
    cap(s, smart('casquette', 0x161c2c, 0x1e263a, vs=9, rough=.8, wear=.2, wc=0x3a4a6a, grain=.0004), badge=True, brimm=smart('visiere', 0x0a0b0d, rough=.25))
    holster(s, -1)


def emblem(s, x, z, size, front=1, only=None):
    p, n = s.hit(x, z, front); n = Vector((n.x, n.y, n.z * .5)).normalized(); up = Vector((0, 0, 1)); r = up.cross(n).normalized(); up = n.cross(r)
    c = crown(p + n * .002, Matrix((r, up, n)).transposed(), n, size, GOLD(), .005)
    s.rigid([c], only or {'spine_03': 1}, tris_=60, dens=1.3)


def helmet(s, m, rail=True, off=1.0, ears=True):
    ey, ez = s.eye[1], s.eye[2]; cy = ey + .088
    n = 40; rings = []
    prof = [(-.055, .108, .128), (-.02, .114, .134), (.02, .1155, .136), (.055, .110, .130), (.088, .092, .110), (.112, .060, .072), (.122, .02, .024)]
    for dz, rx, ry in prof:
        r = []
        for k in range(n):
            a = k / n * 2 * math.pi; f = math.cos(a)       # 1 devant
            cut = 0
            if dz < .03:
                fr = max(0, min(1, (f - .35) / .3)); side = max(0, min(1, (f + .25) / .6))
                cut = fr * (.052 - dz) + (1 - fr) * side * max(0, -.012 - dz) * 1.0
            r.append(Vector((math.sin(a) * rx * off, cy - f * ry * off, ez + .018 + dz + cut)))
        rings.append(r)
    o = loft(rings, None, capb=True); mod(o, 'SOLIDIFY', thickness=.008, offset=1)
    lo = join_copy([o], 'h'); mod(lo, 'DECIMATE', ratio=.75)
    mod(o, 'SUBSURF', levels=2, render_levels=2); o.data.materials.append(m); hs = [o]; lows = [lo]
    if rail:
        for sd in (1, -1):
            b = rbox((.012, .11, .022), (sd * .122, cy, ez + .042), Euler((0, sd * .1, 0)).to_matrix(), .004, BLKM(), 2); hs.append(b); lows.append(b)
            for i in range(5):
                hs.append(rbox((.006, .006, .024), (sd * .129, cy - .04 + i * .02, ez + .042), None, .001, BLKM(), 1))
        b = rbox((.042, .02, .038), (0, cy - .142, ez + .075), Euler((-.35, 0, 0)).to_matrix(), .005, BLKM(), 2); hs.append(b); lows.append(b)
    if ears:
        for sd in (1, -1):
            c = Vector((sd * .102, cy + .008, ez - .018))
            e = loft([[c + Vector((sd * dx, math.sin(a) * r_ * .9, math.cos(a) * r_ * 1.15)) for a in np.linspace(0, 2 * math.pi, 20, endpoint=False)] for dx, r_ in ((-.02, .036), (.008, .038), (.016, .032), (.018, .0))], BLKM()); hs.append(e); l2 = join_copy([e], 'e'); mod(l2, 'DECIMATE', ratio=.6); lows.append(l2)
    s.rigid(hs, {'head': 1}, tris_=1200, dens=1.1, lows=lows)
    s.surf.insert(0, bvh(o))


def balaclava(s, m, hole=True):
    ey, ez = s.eye[1], s.eye[2]
    def keep(c, d):
        x, y, z = abs(c[0]), c[1], c[2]
        if hole and y < ey + .035 and x < .058 and ez - .018 < z < ez + .026:
            return False
        return z > s.neck.z - .055 and x < .13
    s.shell('bala', 'body', keep, .005, m, sm=5, thick=.0025, tris_=1500, dens=1.2)


def visor(s, col, w=.082, h=.026, dz=.0, full=False, tint=0x0c1014):
    """bandeau lumineux ou visière intégrale"""
    ey, ez = s.eye[1], s.eye[2]; cy = ey + .088
    L = smart('visiere_%06x' % col, col, rough=.12, emit=col)
    def arc(r0, r1, z0, z1, a0, m, th=.006, seg=22):
        V, F = [], []
        for j, (z, r) in enumerate(((z0, r0), ((z0 + z1) / 2, (r0 + r1) / 2 + .004), (z1, r1))):
            for i in range(seg):
                a = (i / (seg - 1) * 2 - 1) * a0; V.append((math.sin(a) * r * .86, cy - math.cos(a) * r, z))
        for j in range(2):
            for i in range(seg - 1):
                a = j * seg + i; F.append((a, a + 1, a + seg + 1, a + seg))
        o = mesh_obj('visor', V, F, [m]); mod(o, 'SOLIDIFY', thickness=th, offset=0); return o
    if full:
        g = arc(.142, .150, ez - .11, ez + .055, 1.25, smart('plexi', tint, rough=.1), .005); s.rigid([g], {'head': 1}, tris_=200)
        l = arc(.1515, .1535, ez - .005, ez + .008, .85, L, .004); s.rigid([l], {'head': 1}, tris_=90)
    else:
        f = arc(.122, .124, ez - .026, ez + .034, 1.05, BLKM(), .016); s.rigid([f], {'head': 1}, tris_=200)
        l = arc(.1325, .1345, ez - .006, ez + .012, .72, L, .004); s.rigid([l], {'head': 1}, tris_=90)


def pads(s, m, knees=True, elbows=False, big=False):
    for sd in ('l', 'r'):
        k = 1 if sd == 'l' else -1
        a = s.W.J('upperarm_' + sd); b = s.W.J('lowerarm_' + sd); d = (b - a).normalized()
        if big:
            hs = []
            for i, (t, r, l) in enumerate(((.0, .098, .10), (.30, .088, .09), (.52, .078, .08))):
                c = a.lerp(b, t) + Vector((k * .018, 0, .02)); out = Vector((k * .62, -.05, .78)); out = (out - d * out.dot(d)).normalized(); side = d.cross(out)
                V, F = [], []
                for j in range(5):
                    u = (j / 4 - .5) * l
                    for q in range(11):
                        an = (q / 10 - .5) * 2.7; rr = r * (1 - .28 * abs(j / 4 - .35) ** 1.6)
                        V.append(c + d * u + out * math.cos(an) * rr + side * math.sin(an) * rr * 1.05)
                for j in range(4):
                    for q in range(10):
                        f = j * 11 + q; F.append((f, f + 1, f + 12, f + 11))
                o = mesh_obj('pad', V, F, [m]); mod(o, 'SOLIDIFY', thickness=.012, offset=0); hs.append(o)
            lows = [join_copy([h], 'l') for h in hs]
            for h in hs:
                mod(h, 'BEVEL', width=.003, segments=2, limit_method='ANGLE'); 
            s.rigid(hs, {'upperarm_' + sd: .75, 'clavicle_' + sd: .25}, tris_=520, lows=lows, dens=.9)
        if knees:
            c = s.W.J('calf_' + sd); hs = []
            for dz, w_, h_ in ((.02, .115, .13), (-.115, .10, .16)):
                V, F = [], []
                for j in range(5):
                    for q in range(9):
                        an = (q / 8 - .5) * 2.2; v = j / 4 - .5; r_ = (.088 if dz > 0 else .076) * (1 - .3 * abs(v) ** 2 * 2)
                        V.append(c + Vector((math.sin(an) * r_, -math.cos(an) * r_ + .012, dz + v * h_)))
                for j in range(4):
                    for q in range(8):
                        f = j * 9 + q; F.append((f, f + 1, f + 10, f + 9))
                o = mesh_obj('knee', V, F, [m]); mod(o, 'SOLIDIFY', thickness=.012, offset=0); hs.append(o)
            lows = [join_copy([h], 'l') for h in hs]
            for h in hs:
                mod(h, 'BEVEL', width=.003, segments=2, limit_method='ANGLE')
            s.rigid(hs, {'calf_' + sd: 1}, tris_=360, lows=lows, dens=.8)


def heavy(s):
    basehead(s, 0xb98a6c)
    K = smart('noir', 0x141517, 0x212326, vs=8, rough=.8, dirt=.3, grain=.0004)
    PL = smart('blindage', 0x3c4248, 0x2b3036, vs=5, rough=.5, metal=.2, wear=.9, wc=0x9aa0a6, wr=.35, wm=.9, wsize=.006, dirt=.5, dc=0x1a1610, dents=.0008, ds=25)
    s.pants(smart('treillis', 0x1a1c20, 0x2a2d32, vs=9, rough=.85, wear=.3, wc=0x4a4e54, wsize=.01), grow=.12, off=.03)
    s.jacket(smart('treillis_h', 0x3a2020, 0x2a1616, vs=9, rough=.85, wear=.3, wc=0x4a4e54, wsize=.01), grow=.10, off=.03, hem=.08)
    s.boots(smart('cuir', 0x101010, 0x1e1c1a, rough=.45, wear=.5, wc=0x4a443c, dirt=.5), smart('semelle', 0x0a0a0a, rough=.9, dirt=.6, dc=0x3a3026), top=.3, thick=.018)
    s.gloves(K, off=.006, plate=PL)
    balaclava(s, K)
    vest(s, smart('gilet', 0x1e2124, 0x2a2e32, vs=8, rough=.72, wear=.5, wc=0x5a6066, dirt=.4, grain=.0006, gs=350), off=.068, z0=-.03, thick=.03, tris_=1100)
    w = s.waist
    s.stick((.29, .24, .045), 0, w + .25, PL, b=.02, sink=.25, dens=1.1)
    s.stick((.25, .10, .04), 0, w + .075, PL, b=.016, sink=.25)
    s.stick((.31, .36, .05), 0, w + .21, PL, front=-1, b=.022, sink=.25)
    for x in (-.115, -.04, .04, .115):
        s.stick((.062, .10, .04), x, w - .015, WEB(0x17191c, 'poche'), b=.01, sink=.05, only={'spine_01': .5, 'pelvis': .5})
    emblem(s, 0, w + .27, .11)
    # col blindé
    collar(s, PL, h=.10)
    pads(s, PL, big=True); helmet(s, PL); visor(s, 0xff3020)
    s.belt(WEB(), STEEL(), h=.055)


def shieldman(s):
    basehead(s, 0xc49474, stubble=.4)
    K = smart('noir', 0x12141a, 0x1c2029, vs=8, rough=.8, dirt=.3, grain=.0004)
    PL = smart('coque_q', 0x1b2438, 0x141a28, vs=5, rough=.42, wear=.7, wc=0x7a8aa8, dirt=.4, dents=.0005)
    s.pants(smart('pantalon', 0x161a26, 0x222838, vs=6, rough=.84, wear=.25, wc=0x3a4256), grow=.10, off=.026)
    s.jacket(smart('blouson', 0x1a2032, 0x262e44, vs=6, rough=.7, wear=.3, wc=0x44506c), grow=.09, off=.026, hem=.08)
    s.boots(smart('cuir', 0x0e0e10, 0x1c1c1e, rough=.4, wear=.4, wc=0x4a4a4c, dirt=.5), smart('semelle', 0x0a0a0a, rough=.9, dirt=.6, dc=0x3a3026), top=.3)
    s.gloves(K, off=.005, plate=PL); balaclava(s, K, hole=True)
    vest(s, smart('gilet', 0x151b2a, 0x1e263a, vs=8, rough=.72, wear=.45, wc=0x44506c, dirt=.4, grain=.0006, gs=350), off=.058, z0=0., thick=.026)
    w = s.waist
    s.stick((.26, .20, .035), 0, w + .27, PL, b=.018, sink=.25); s.stick((.28, .32, .04), 0, w + .22, PL, front=-1, b=.02, sink=.25)
    emblem(s, 0, w + .28, .10); emblem(s, 0, w + .26, .17, front=-1)
    for x in (-.09, 0, .09):
        s.stick((.07, .10, .034), x, w + .06, WEB(0x121724, 'poche'), b=.009, sink=.1)
    pads(s, PL, big=True); helmet(s, PL, rail=False, ears=True); visor(s, 0x30a0ff, full=True)
    collar(s, K, h=.08); s.belt(WEB(), STEEL())


def sniper(s):
    basehead(s, 0xc08e6e, stubble=.7, brow=0x2a1a10)
    hair(s, 0x2a1c12, off=.004)
    J = smart('camo', 0x3f4a30, 0x272e1e, vs=9, rough=.86, wear=.25, wc=0x6a7450, dirt=.35, grain=.0004)
    s.pants(smart('camo_p', 0x353d28, 0x20261a, vs=9, rough=.87, wear=.25, wc=0x5e6848), grow=.11, off=.024)
    s.jacket(J, grow=.12, off=.027, hem=.17)
    # chèche rouge de la Couronne
    SC = smart('cheche', 0x7a1512, 0x4c0d0c, vs=16, rough=.9, grain=.0006, gs=300)
    n = 36; nk = s.neck; rings = []
    for i, (dz, r) in enumerate(((-.075, .150), (-.045, .152), (-.02, .128), (.0, .122), (.03, .112), (.055, .098), (.06, .088))):
        rings.append([Vector((math.sin(a) * r * (1 + .06 * math.sin(a * 5 + i * 1.3)), nk.y - .012 - math.cos(a) * r * .95 * (1 + .05 * math.sin(a * 7 + i)), nk.z + dz + .014 * math.sin(a * 3 + i) - .02 * math.cos(a))) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    o = loft(rings, None); mod(o, 'SOLIDIFY', thickness=.008); lo = join_copy([o], 'sc'); mod(lo, 'DECIMATE', ratio=.5); mod(o, 'SUBSURF', levels=2, render_levels=2); o.data.materials.append(SC); unwrap(lo)
    s.add(lo, [o], {'neck_01': .4, 'spine_03': .6}, cage=.015)
    s.boots(smart('cuir', 0x2a2016, 0x3a2e20, rough=.6, wear=.4, wc=0x7a6850, dirt=.6, dc=0x3a3020), smart('semelle', 0x14110c, rough=.9))
    s.gloves(smart('gant', 0x2a2c20, rough=.8))
    # béret
    ey, ez = s.eye[1], s.eye[2]; cy = ey + .085
    BR = smart('beret', 0x6e1210, 0x4c0c0b, vs=20, rough=.92, grain=.0005, gs=300)
    rings = []
    for dz, r, sh in ((.036, .100, 0), (.05, .102, 0), (.066, .122, .014), (.084, .126, .022), (.100, .108, .024), (.110, .06, .02), (.112, .01, .016)):
        rings.append([Vector((math.sin(a) * r * .98 - sh * 1.3, cy - math.cos(a) * r * 1.12, ez + dz + .010 * math.cos(a) + (math.sin(a) * .28 * r * (1 if dz > .06 else 0) * .9))) for a in np.linspace(0, 2 * math.pi, 32, endpoint=False)])
    o = loft(rings, None, capb=True); lo = join_copy([o], 'br'); mod(lo, 'DECIMATE', ratio=.7); mod(o, 'SUBSURF', levels=2, render_levels=2); o.data.materials.append(BR)
    s.surf.insert(0, bvh(o)); h, nn = s.hit(.05, ez + .066, 1)
    s.rigid([o, crown(h, Matrix(((1, .2, 0), (0, .2, -1), (0, 1, .2))), None, .034, GOLD(), .005)], {'head': 1}, tris_=440, lows=[lo])
    # optique rouge sur l'œil droit
    R_ = smart('optique', 0xff2020, rough=.1, emit=0xff2020); ex = -.032
    ring = lambda r, y: [Vector((ex + math.sin(a) * r, y, ez + math.cos(a) * r)) for a in np.linspace(0, 2 * math.pi, 20, endpoint=False)]
    yy = ey - .02
    t = loft([ring(.022, yy + .012), ring(.023, yy - .004), ring(.019, yy - .03), ring(.016, yy - .031), ring(.015, yy - .024)], BLKM()); s.rigid([t], {'head': 1}, tris_=160)
    t = loft([ring(.0155, yy - .025), ring(.004, yy - .027)], R_, capb=True); s.rigid([t], {'head': 1}, tris_=30)
    pts = [Vector((math.sin(a) * .088, cy - math.cos(a) * .108, ez + .004)) for a in np.linspace(0, 2 * math.pi, 36, endpoint=False)]
    s.rigid([band(pts, .014, .005, WEB(), 3)], {'head': 1}, tris_=220)
    w = s.waist
    for sd in (1, -1):
        strap(s, SH(s, sd), .04, .007, WEB(0x2a2c1c, 'sg'), None)
        for i in range(2):
            s.stick((.07, .10, .035), sd * (.06 + i * .078), w + .06, WEB(0x2c301e, 'poche'), b=.01, sink=.15)
    s.stick((.24, .30, .10), 0, w + .2, WEB(0x262a1a, 'sacdos'), front=-1, b=.035, sink=.12)
    s.belt(WEB(0x2a2c1c, 'sg'), STEEL())


def brawler(s):
    basehead(s, 0xc49272, stubble=1., brow=0x2a140a)
    # bras nus
    A = skin('peau_bras', 0xc49272, eyez=9, ey=9)
    o = s.W.cut('arms', 'body', lambda c, d: abs(c[0]) > .19 and any(x.startswith(('upperarm', 'lowerarm', 'clavicle', 'hand', 'spine')) for x in d) and c[2] > .9 and not any(x.startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')) for x in d))
    hi = o.copy(); hi.data = o.data.copy(); link(hi); mod(hi, 'SUBSURF', levels=1, render_levels=1); hi.data.materials.append(A); mod(o, 'DECIMATE', ratio=min(1, 1400 / tris(o))); s.add(o, [hi], cage=.012, dens=.9)
    s.pants(smart('cargo', 0x2a2622, 0x3a342e, vs=6, rough=.86, wear=.35, wc=0x6a6054, wsize=.01), grow=.12, off=.03)
    s.jacket(smart('debardeur', 0x8a3412, 0x5e220c, vs=6, rough=.82, dirt=.5, dc=0x2a1206, grain=.0004), grow=.07, off=.018, hem=.1, sleeves=False)
    s.boots(smart('cuir', 0x2a1c12, 0x3e2a1a, rough=.5, wear=.6, wc=0x8a6a4a, dirt=.5), smart('semelle', 0x120e0a, rough=.9, dirt=.6), top=.28, thick=.016)
    s.gloves(smart('bandes', 0xb0a488, 0x7a6e56, vs=30, rough=.92, dirt=.7, dc=0x3a1a10, dents=.001, ds=90), off=.005)
    w = s.waist
    LE = smart('bretelle', 0x1e140c, 0x32200f, rough=.55, wear=.5, wc=0x7a5a38)
    for sd in (1, -1):
        strap(s, SH(s, sd, .0), .034, .006, LE, None)
    s.belt(LE, GOLD(), h=.055)
    # barbe
    ey, ez = s.eye[1], s.eye[2]
    n = N('barbe'); q = n.noise(170, 4, .7, stretch=(1, .5, .22)); m = n.finish(n.mix(n.ramp(q, .3, .7), srgb(0x2a140a), srgb(0x6a3416)), .7, 0., n.math('MULTIPLY', q, 3), .002)
    s.shell('beard', 'body', lambda c, d: c[1] < ey + .075 and ez - .15 < c[2] < ez - .052 - max(0, .024 - abs(c[0])) * .8 and not (abs(c[0]) < .026 and ez - .088 < c[2] < ez - .066) and abs(c[0]) < .085, .012, m, sm=3, thick=.006, tris_=600, only={'head': 1})
    # tatouage couronne et bracelets de cuir
    for sd in ('l', 'r'):
        a, b = s.W.J('lowerarm_' + sd), s.W.J('hand_' + sd); d = (b - a).normalized(); u = d.cross(Vector((0, 1, 0))).normalized(); v = d.cross(u); r = []
        for t, k in ((.66, .047), (.70, .049), (.88, .043), (.92, .041)):
            c = a.lerp(b, t); r.append([c + (u * math.cos(q) * .85 + v * math.sin(q) * 1.1) * k for q in np.linspace(0, 2 * math.pi, 18, endpoint=False)])
        o = loft(r, LE); mod(o, 'SOLIDIFY', thickness=.006); s.rigid([o], {'lowerarm_' + sd: 1}, tris_=160)


def thug(s):
    basehead(s, 0xc49474, stubble=.3)
    J = smart('cuir_v', 0x1b1a1a, 0x2c2826, vs=6, rough=.38, wear=.55, wc=0x6a5e54, dirt=.3, dents=.0012, ds=45)
    s.pants(smart('jean', 0x20242c, 0x333a48, vs=5, rough=.86, wear=.4, wc=0x5a6478, wsize=.01), grow=.09)
    s.jacket(J, grow=.09, off=.026, hem=.11)
    collar(s, J, h=.06)
    s.boots(smart('cuir', 0x101010, 0x201c18, rough=.4, wear=.5, wc=0x5a4a3c, dirt=.4), smart('semelle', 0x0a0a0a, rough=.9))
    s.gloves(smart('gant', 0x0e0e0e, rough=.55))
    gaiter(s, smart('foulard', 0x861815, 0x5a0f0d, vs=16, rough=.9, grain=.0005), off=.008)
    hair(s, 0x1a120c, off=.005)
    cap(s, smart('casquette', 0x18181a, 0x26262a, vs=9, rough=.85, wear=.2, wc=0x4a4a50), badge=True)
    w = s.waist
    zipper(s, STEEL(), w - .08, s.neck.z - .1); emblem(s, 0, w + .25, .2, front=-1); s.belt(WEB(), GOLD())
    strap(s, [(.15, -.12, w - .02), (.02, -.14, w + .16), (-.115, -.10, w + .32), (-.12, -.02, s.neck.z - .05), (-.08, .10, w + .28), (.10, .13, w + .05)], .045, .008, WEB(0x241a10, 'bandouliere'), None, n=34)


def biker(s):
    basehead(s, 0xc49474)
    J = smart('cuir_v', 0x1b1a1a, 0x2c2826, vs=6, rough=.36, wear=.55, wc=0x6a5e54, dirt=.3, dents=.0012, ds=45)
    s.pants(smart('jean', 0x16171a, 0x26282e, vs=5, rough=.6, wear=.4, wc=0x4a4e58, wsize=.01), grow=.08)
    s.jacket(J, grow=.08, off=.026, hem=.11); collar(s, J, h=.06)
    s.boots(smart('cuir', 0x101010, 0x201c18, rough=.4, wear=.5, wc=0x5a4a3c, dirt=.4), smart('semelle', 0x0a0a0a, rough=.9), top=.32)
    s.gloves(smart('gant', 0x0e0e0e, rough=.55), plate=BLKM())
    PL = smart('casque_m', 0x8a1410, 0x5e0d0b, rough=.18, wear=.5, wc=0xb8b0a8, dirt=.2)
    ey, ez = s.eye[1], s.eye[2]; cy = ey + .085; n = 40; rings = []
    for dz, rx, ry in ((-.125, .088, .105), (-.11, .102, .125), (-.06, .116, .143), (0, .124, .150), (.05, .121, .146), (.09, .102, .124), (.118, .066, .082), (.130, .02, .024)):
        rings.append([Vector((math.sin(a) * rx, cy - math.cos(a) * ry * (1.05 if dz < -.05 and math.cos(a) > .5 else 1), ez + .012 + dz)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    o = loft(rings, PL, capb=True); lo = join_copy([o], 'h'); mod(lo, 'DECIMATE', ratio=.8); mod(o, 'SUBSURF', levels=1, render_levels=2); s.rigid([o], {'head': 1}, tris_=560, lows=[lo]); s.surf.insert(0, bvh(o))
    visor2(s, cy, ez)
    w = s.waist; zipper(s, STEEL(), w - .08, s.neck.z - .1); emblem(s, 0, w + .25, .2, front=-1)
    pads(s, BLKM()); s.belt(WEB(), GOLD())


def visor2(s, cy, ez):
    V, F = [], []; seg = 24
    for j in range(5):
        z = ez - .035 + j * .021
        for i in range(seg):
            a = (i / (seg - 1) * 2 - 1) * 1.15; k = 1 - .05 * abs(j - 2) / 2; V.append((math.sin(a) * .1275 * k, cy - math.cos(a) * .156 * k, z))
    for j in range(4):
        for i in range(seg - 1):
            a = j * seg + i; F.append((a, a + 1, a + seg + 1, a + seg))
    o = mesh_obj('v', V, F, [smart('verre_m', 0x07090d, 0x10141c, rough=.07)]); mod(o, 'SOLIDIFY', thickness=.005, offset=0); s.rigid([o], {'head': 1}, tris_=260)


def baron(s):
    basehead(s, 0xd2a488, stubble=.25, old=.6, brow=0x8a8884, lips=0x8a5a52)
    hair(s, 0x8c8c90, slick=True, off=.009)
    W_ = smart('costume', 0xe8e2d4, 0xd6cebc, vs=5, rough=.72, dirt=.18, dc=0x8a7a60, grain=.0003, gs=500)
    BK = smart('chemise_n', 0x121114, 0x1e1c22, vs=6, rough=.4, grain=.0002)
    s.pants(smart('pantalon_b', 0xe0dacb, 0xcfc7b6, vs=5, rough=.74, dirt=.2, dc=0x8a7a60), grow=.05, off=.022, bottom=.05, pinb=.1)
    # chemise sous la veste
    w = s.waist
    s.shell('shirt', 'helper-tights', lambda c, d: abs(c[0]) < .11 and c[1] < .06 and c[2] > w + .05, .012, BK, sm=2, thick=.003, tris_=300)
    collar(s, BK, h=.055)
    def openv(o):
        """ouvre la veste en V et ajoute des revers"""
        V = verts(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        zb = w + .06; zt = s.neck.z
        kill = [f for f in bm.faces if f.calc_center_median().y < 0 and f.calc_center_median().z > zb and abs(f.calc_center_median().x) < (f.calc_center_median().z - zb) * .235]
        bmesh.ops.delete(bm, geom=kill, context='FACES')
        for v in bm.verts:
            if v.is_boundary and v.co.y < 0 and zb - .02 < v.co.z < zt + .05 and abs(v.co.x) < (v.co.z - zb) * .235 + .03 and abs(v.co.x) < .14:
                v.co.x = math.copysign(max(0, (v.co.z - zb) * .235), v.co.x)
        bm.to_mesh(o.data); bm.free()
    s.jacket(W_, grow=.05, off=.032, hem=.24, after=openv)
    zb, zt = w + .06, s.neck.z - .015
    for sd in (1, -1):
        V, F = [], []; n = 14
        for i in range(n):
            t = i / (n - 1); z = zb + (zt - zb) * t; x0 = (z - zb) * .235 + .004; wd = .012 + .06 * math.sin(min(1, t * 1.15) * math.pi * .62) * (1 if t < .82 else .55)
            for u in (0, .5, 1):
                p, nn = s.hit(sd * (x0 + wd * u), z, 1); V.append(p + nn * (.007 + .004 * u) if u else p + nn * .004)
        for i in range(n - 1):
            for k in range(2):
                a = i * 3 + k; F.append((a, a + 1, a + 4, a + 3))
        o = mesh_obj('revers', V, F, [W_]); mod(o, 'SOLIDIFY', thickness=.004, offset=0); s.rigid([o], None, tris_=130, dens=1.1)
    emblem(s, .125, w + .30, .036)
    # pochette noire, boutons dorés
    s.stick((.055, .028, .006), .10, w + .245, BK, b=.002, sink=.1)
    for i in range(2):
        p, n = s.hit(.012, w + .045 - i * .075, 1); c = p + n * .002
        o = loft([[c + Vector((math.sin(a) * r_, -h, math.cos(a) * r_)) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)] for r_, h in ((.011, 0), (.011, .004), (.007, .006))], GOLD(), capb=True); s.rigid([o], {'spine_01': 1}, tris_=40)
    s.boots(smart('verni', 0x2a1a10, 0x3e2616, rough=.2, wear=.3, wc=0x7a5a3a), smart('semelle', 0x120c08, rough=.7), top=.14, laces=False, low_tris=900, thick=.009)
    hd = s.gloves(skin('peau_mains', 0xd2a488, eyez=9, ey=9, old=.4), bare=True)
    # monocle + chaîne, cigare
    ex, ey, ez = .033, s.eye[1], s.eye[2]
    c = Vector((ex, ey - .024, ez)); t = tube([c + Vector((math.sin(a) * .021, 0, math.cos(a) * .021)) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)], .0026, GOLD(), 8, close=True)
    ch = tube([c + Vector((.021, 0, 0)), c + Vector((.045, .03, -.03)), c + Vector((.055, .045, -.09)), Vector((.075, -.10, w + .33))], .0012, GOLD(), 5)
    s.rigid([t, ch], {'head': 1}, tris_=260)
    m0 = Vector((-.012, ey - .012, ez - .068)); d = Vector((-.45, -1, -.12)).normalized()
    cg = tube([m0 + d * t for t in np.linspace(0, .085, 6)], .0075, smart('cigare', 0x4a2a14, 0x6a4020, vs=60, rough=.8), 10); tip = tube([m0 + d * .085, m0 + d * .092], .0074, smart('braise', 0xff6a20, rough=.9, emit=0xff5a10), 10)
    s.rigid([cg], {'head': 1}, tris_=90); s.rigid([tip], {'head': 1}, tris_=30)


SPEC = {
    'nox': (nox, dict(muscle=.5, weight=.45, height=.58)),
    'vega': (vega, dict(muscle=.45, weight=.40, height=.60)),
    'g': (guard, dict(muscle=.55, weight=.62, height=.55, extra=(('head/head-square', .4),))),
    'h': (heavy, dict(muscle=.95, weight=.72, height=.8)),
    'q': (shieldman, dict(muscle=.75, weight=.6, height=.62)),
    'n': (sniper, dict(muscle=.5, weight=.40, height=.6, extra=(('head/head-rectangular', .5), ('nose/nose-hump-incr', .5)))),
    'w': (brawler, dict(muscle=1., weight=.75, height=.72, extra=(('head/head-square', .7), ('nose/nose-compression-compress', .5)))),
    'm': (thug, dict(muscle=.6, weight=.5, height=.55, extra=(('head/head-triangular', .3),))),
    'k': (biker, dict(muscle=.6, weight=.5, height=.55)),
    'B': (baron, dict(muscle=.6, weight=.52, height=.72, old=.55, extra=(('nose/nose-hump-incr', .5), ('head/head-rectangular', .4), ('chin/chin-prominent-incr', .4)))),
}


def make(key, skinv=None):
    fn, body = SPEC[key]
    c = Char(key, **body)
    fn(c, skinv) if skinv is not None else fn(c)
    c.col.hide_render = True
    log(key, 'pieces', len(c.pairs), 'tris', sum(tris(l) for l, _ in c.pairs))
    return c


if __name__ == '__main__':
    key = sys.argv[1]
    c = make(key)
    studio()
    keep = {h for _, hs in c.pairs for h in hs}
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o not in keep and not o.get('studio'):
            o.hide_render = True
    bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 1
    H = c.top
    shot(SCR + f'/c_{key}_f.png', (-1.6, -5.2, 1.5), (0, 0, H * .52), lens=78, res=(440, 760), samples=8)
    shot(SCR + f'/c_{key}_h.png', (-.7, -1.6, H - .02), (0, 0, H - .16), lens=80, res=(520, 520), samples=10)
    shot(SCR + f'/c_{key}_b.png', (2.4, 4.6, 1.6), (0, 0, H * .52), lens=78, res=(440, 760), samples=8)
    log('ok')
