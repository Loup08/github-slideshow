"""DOUBLE JEU — petits objets à ramasser, conteneurs, et grands décors de fond (port, ville, colline, route, île)."""
from hard import *
import vehicules as VH
P = None
LISTE = {}


def deco(f):
    LISTE[f.__name__] = f; return f


def boule(c, r, m, s=(1, 1, 1), seg=20, rings=12, f=None):
    V, F = [], []
    for i in range(rings + 1):
        t = i / rings * math.pi
        for k in range(seg):
            a = k / seg * 2 * math.pi; v = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)))
            if f: v = f(v)
            V.append(Vector(c) + Vector((v.x * r * s[0], v.y * r * s[1], v.z * r * s[2])))
    for i in range(rings):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg; F.append((a, a + seg, b + seg, b))
    o = mesh_obj('boule', V, F, [m]); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(o.data); bm.free(); return o


# ------------------------------------------------------------------ petits objets (centrés)
def canard_(m, bec, oeil):
    def corps(v):
        w = Vector(v)
        if v.y > .1:                       # queue relevée
            k = (v.y - .1) / .9; w.z += k * k * .75; w.x *= 1 - .55 * k
        if v.z < -.55: w.z = -.55 - (-.55 - v.z) * .25
        if v.y < -.2: w.z += .10 * (-v.y - .2)
        return w
    o = [boule((0, .03, 0), .25, m, (.88, 1.22, .82), 28, 18, corps), boule((0, -.17, .27), .165, m, (.96, 1., .98), 24, 16), turn([(.08, .15), (.14, .125), (.20, .13)], m, 24, 'z', (0, -.14, 0), cap=False)]
    for s in (1, -1):
        def aile(v):
            w = Vector(v)
            if v.y > 0: w.z += v.y * v.y * .5; w.x *= 1 - .3 * v.y
            return w
        a = boule((s * .205, .07, .035), .15, m, (.30, 1.18, .66), 20, 12, aile); o.append(moved(a, r=(0, 0, -s * 6)))
        o += [boule((s * .072, -.285, .315), .026, oeil, seg=14, rings=8), boule((s * .078, -.306, .323), .008, M_('plastique', 0xffffff), seg=8, rings=6)]
    def b_(v):
        return Vector((v.x, v.y, v.z * (1 + .5 * min(0, v.y)) + (.35 * v.y * v.y if v.y < 0 else 0)))
    return o + [boule((0, -.335, .248), .075, bec, (.95, 1.05, .30), 18, 10, b_), boule((0, -.325, .226), .06, bec, (.95, 1.0, .25), 16, 8, b_)]


def M_(*a, **k):
    return P.M(*a, **k)


@deco
def canard():
    g = M_('or'); return canard_(g, M_('or', 0xffb060), M_('plastique', 0x101010)) + [P.quad('couronne', .001, .001, (0, 0, -.1))][:0]


@deco
def canard_argent():
    return canard_(M_('acier', 0xf4f8ff), M_('or', 0xffc890), M_('plastique', 0x101010))


@deco
def carte():
    return [P.B((.50, .32, .022), (0, 0, 0), M_('plastique', 0x1c4a9a), .008), P.quad('couronne', .20, .20, (-.11, 0, .0125), (-90, 0, 0)), P.B((.50, .05, .003), (0, .12, .0115), M_('plastique', 0x0c0c10), 0), P.B((.07, .055, .004), (.15, .0, .0115), M_('or'), .001), P.B((.20, .012, .003), (.13, -.09, .0115), M_('plastique', 0xe8e8e8), 0), P.B((.14, .012, .003), (.10, -.12, .0115), M_('plastique', 0xe8e8e8), 0)]


@deco
def registre():
    l = M_('cuir', 0x5a2218); g = M_('or'); return [P.B((.48, .36, .09), (0, 0, 0), M_('plastique', 0xe8dcc0), .004), P.B((.52, .38, .016), (0, 0, .052), l, .006), P.B((.52, .38, .016), (0, 0, -.052), l, .006), P.B((.02, .38, .118), (-.255, 0, 0), l, .008), P.quad('couronne', .16, .16, (.02, 0, .0605), (-90, 0, 0))] + [P.B((.05, .05, .022), (sx * .235, sy * .165, .052), g, .004) for sx in (1, -1) for sy in (1, -1)] + [P.B((.05, .02, .10), (.262, 0, 0), g, .004)]


@deco
def jeton():
    b = M_('plastique', 0x141418); w = M_('plastique', 0xf0ece0); g = M_('or'); o = [cyl(.22, -.026, .026, b, 32)]
    for k in range(8):
        a = k * math.pi / 4; o.append(P.B((.085, .03, .0535), (math.cos(a) * .208, math.sin(a) * .208, 0), w, .003, (0, 0, math.degrees(a) + 90)))
    return o + [turn([(.026, .150), (.030, .150), (.030, .138), (.026, .138)], g, 32, 'z', cap=False), turn([(-.026, .150), (-.030, .150), (-.030, .138), (-.026, .138)], g, 32, 'z', cap=False), P.quad('couronne', .19, .19, (0, 0, .0275), (-90, 0, 0)), P.quad('couronne', .19, .19, (0, 0, -.0275), (90, 0, 0))]


def cyl(r, a, b, m, seg=20, c=(0, 0)):
    return P.cylz(r, a, b, m, c, seg)


def gemme(r, m, z=0.):
    V = [(0, 0, -.62)]; n = 8
    for rr, zz, off in ((1, .0, 0), (1, .04, 0), (.80, .22, .5), (.58, .34, 0)):
        V += [(math.cos((k + off) * 2 * math.pi / n) * rr, math.sin((k + off) * 2 * math.pi / n) * rr, zz) for k in range(n)]
    F = [(0, 1 + (k + 1) % n, 1 + k) for k in range(n)]
    for q in range(3):
        a = 1 + q * n
        for k in range(n):
            j = (k + 1) % n
            if q == 0: F.append((a + k, a + j, a + n + j, a + n + k))
            elif q == 1: F += [(a + k, a + j, a + n + k), (a + j, a + n + j, a + n + k)]
            else: F += [(a + k, a + n + j, a + n + k), (a + k, a + j, a + n + j)]
    F.append(tuple(1 + 3 * n + k for k in range(n))); o = mesh_obj('g', [(x * r, y * r, zz * r + z) for x, y, zz in V], F, [m], smooth=False); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o


@deco
def diamant():
    return [gemme(.30, M_('cristal', 0x9ad8ff))]


@deco
def cle():
    g = M_('or'); return [tube([(-.10, 0, 0), (.26, 0, 0)], .020, g, 10), tube([(-.20 + math.cos(a) * .10, math.sin(a) * .10, 0) for a in np.linspace(0, 2 * math.pi, 17)[:-1]], .022, g, 8, True), P.B((.03, .09, .024), (.24, -.05, 0), g, .004), P.B((.03, .06, .024), (.19, -.035, 0), g, .004), turn([(-.10, .034), (-.085, .038), (-.07, .034)], g, 12, 'x'), P.crown((-.20, 0, 0), Matrix.Identity(3), None, .09, g, .012) if False else boule((-.20, 0, 0), .03, M_('plastique', 0xa01020), (1, 1, .6), 12, 8)]


@deco
def billets():
    c = M_('plastique', 0xb4c8a4); o = []; r = np.random.RandomState(2)
    for x, y, z in ((-.11, 0, 0), (.11, .01, 0), (0, -.01, .09)):
        a = r.uniform(-7, 7); q = [P.B((.20, .20 * .55 * 2, .08), (0, 0, 0), c, .003), P.B((.045, .2235, .083), (0, 0, 0), M_('plastique', 0xd8c088), 0), P.quad('billet', .195, .215, (0, 0, .0405), (-90, 0, 0))]; q += [P.B((.2035, .222, .003), (0, 0, zz), M_('plastique', 0x7a9470), 0) for zz in (-.024, -.008, .010, .026)]
        o += [moved(p, (x, y, z), (0, 0, a)) for p in q]
    return [moved(p, (0, 0, -.045)) for p in o]


@deco
def soin():
    w = M_('plastique', 0xf0f0ee); o = [P.B((.44, .16, .32), (0, 0, 0), w, .03), P.B((.445, .012, .325), (0, .0, 0), M_('plastique', 0xb8bcc0), .003), P.quad('croix', .24, .24, (0, -.0805, -.01)), P.quad('croix', .24, .24, (0, .0805, -.01), (0, 0, 180)), tube([(-.08, 0, .15), (-.08, 0, .21), (.08, 0, .21), (.08, 0, .15)], .014, M_('plastique', 0xc02020), 8)]; return o + [P.B((.05, .175, .04), (s * .14, 0, .13), M_('acier'), .006) for s in (1, -1)]


@deco
def munitions():
    g = M_('metal', 0x4c5a34); d = M_('metal', 0x2e3620); b = M_('or', 0xe0a050); o = [P.B((.40, .20, .24), (0, 0, -.01), g, .012), P.B((.42, .22, .035), (0, 0, .115), d, .008), tube([(-.10, 0, .13), (-.10, 0, .175), (.10, 0, .175), (.10, 0, .13)], .010, d, 6), P.quad('caisse_arme', .18, .18, (0, -.1005, -.01)), P.quad('caisse_arme', .18, .18, (0, .1005, -.01), (0, 0, 180)), P.B((.03, .03, .12), (.215, 0, .06), M_('acier'), .005)]
    for k in range(6):
        o += [turn([(-.05, .012), (.02, .012), (.032, .007), (.045, .006), (.062, .001)], b, 8, 'z', (-.13 + k * .05, -.13 - (k % 2) * .025, -.08))]
    return o


@deco
def grenade():
    g = M_('metal', 0x46542e); s_ = M_('acier'); o = [turn([(-.085, .030), (-.075, .055), (-.03, .068), (.02, .066), (.055, .050), (.07, .026), (.07, .001)], g, 16, 'z')] + [turn([(z - .005, .064 - abs(z) * .1), (z, .072 - abs(z) * .1), (z + .005, .064 - abs(z) * .1)], g, 16, 'z', cap=False) for z in (-.045, -.015, .015, .04)]
    return o + [cyl(.022, .07, .10, s_, 12), P.B((.022, .02, .10), (.045, 0, .055), s_, .004, (0, 18, 0)), tube([(-.03 + math.cos(a) * .022, 0, .10 + math.sin(a) * .022) for a in np.linspace(0, 2 * math.pi, 11)[:-1]], .003, s_, 5, True)]


@deco
def obus():
    return [turn([(-.10, .001), (-.09, .022), (-.03, .040), (.06, .040), (.075, .034), (.075, .001)], M_('metal', 0x4a5030), 14, 'y'), turn([(.075, .030), (.09, .025), (.092, .001)], M_('lum', lum=0xff9030), 12, 'y')]


@deco
def roquette():
    d = M_('metal', 0x3c4248); o = [turn([(-.62, .001), (-.56, .055), (-.40, .085), (.30, .085), (.42, .070), (.46, .060)], d, 16, 'y'), turn([(-.42, .0865), (-.36, .0865)], M_('metal', 0xd8a020), 16, 'y', cap=False), turn([(.46, .055), (.49, .045), (.491, .001)], M_('lum', lum=0xff9030), 14, 'y')]
    return o + [moved(P.B((.008, .22, .13), (0, .32, .13), d, .002), r=(0, k * 90, 0)) for k in range(4)]


def sac_(c, lum, plein):
    t = M_('tissu', c, .6); w = M_('plastique', 0x15161a); R = []
    for y, k in ((-.40, .55), (-.385, .86), (-.33, 1.), (-.12, 1.06), (.12, 1.06), (.33, 1.), (.385, .86), (.40, .55)):
        R.append([Vector((y, math.cos(a) * .20 * k * (1 + .04 * math.sin(a * 3 + y * 9)), .215 + math.sin(a) * (.215 if math.sin(a) < 0 else .20 + .02 * math.sin(y * 14)) * k)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)])
    o = [loft(R, t, capt=True, capb=True)] + [turn([(x - .018, .001), (x - .018, .212), (x + .018, .212), (x + .018, .001)], w, 18, 'x', (0, 0, .215), cap=False) for x in (-.17, .17)] + [P.B((.66, .025, .010), (0, 0, .428), w, .002)]
    for s in (1, -1):
        o.append(tube([(-.17, s * .20, .25), (-.16, s * .20, .42), (-.10, s * .11, .52), (.10, s * .11, .52), (.16, s * .20, .42), (.17, s * .20, .25)], .012, w, 6))
    o += [P.B((.09, .012, .055), (.0, s * .213, .23), M_('lum', lum=lum), .003) for s in (1, -1)]
    return o + plein()


@deco
def sac_or(): return sac_(0x5c4a24, 0xffc040, lambda: [P.B((.22, .07, .055), (x, .02 * k, .445), M_('or'), .010, (0, 0, a)) for k, (x, a) in enumerate(((-.13, 12), (.02, -16), (.16, 7)))])


@deco
def sac_billets(): return sac_(0x2a3a2c, 0x60ff80, lambda: [moved(P.quad('billet', .16, .08, (0, 0, 0), (-70, 0, 0)), (x, 0, .455), (0, 0, a)) for x, a in ((-.12, 20), (0, -14), (.13, 32))])


@deco
def sac_art(): return sac_(0x26384c, 0x70c8ff, lambda: [cyl(.035, -.30, .30, M_('plastique', 0xd8ccb0), 14)] and [moved(cyl(.04, -.33, .33, M_('plastique', 0xd8ccb0), 14), (0, 0, .46), (0, 90, 0))])


@deco
def sac_bijoux(): return sac_(0x3c224c, 0xd080ff, lambda: [gemme(.06, M_('cristal', c), .47) if x == 0 else moved(gemme(.05, M_('cristal', c), .46), (x, 0, 0)) for x, c in ((-.13, 0xff5080), (0, 0x9ad8ff), (.13, 0x60ffa0))])


@deco
def bouclier():
    """bouclier balistique : poignée à l'origine, face vers −Y"""
    d = M_('metal', 0x1c2230); g = M_('verre_noir', 0x1a2a3a); n = 9; R = []
    def surf(y, m, w=.30, z0=-.62, z1=.48, th=.012):
        V, F = [], []
        for zz in (z0, z1):
            for k in range(n):
                t = -1 + 2 * k / (n - 1); V.append((t * w, y + t * t * .07, zz))
        F = [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)]; q = mesh_obj('b', V, F, [m]); md = q.modifiers.new('s', 'SOLIDIFY'); md.thickness = th; md.offset = 0; active(q); bpy.ops.object.modifier_apply(modifier='s'); return q
    o = [surf(-.16, d), surf(-.168, g, .19, .20, .38, .012), surf(-.170, M_('acier', 0x606870), .22, .395, .415, .02), surf(-.170, M_('acier', 0x606870), .22, .165, .185, .02), P.quad('couronne', .30, .30, (0, -.170, -.08)), P.B((.03, .03, .22), (0, -.02, 0), M_('plastique', 0x141414), .01)] + [P.B((.04, .14, .03), (0, -.09, z), M_('plastique', 0x141414), .01) for z in (.11, -.11)]
    return o + [tube([(s * .30, -.09, z) for z in (-.62, .48)], .012, M_('plastique', 0x121316), 6) for s in (1, -1)] + [P.B((.40, .012, .03), (0, -.172, -.40), M_('lum', lum=0x3080ff), .003)]


# ------------------------------------------------------------------ conteneurs : segments de 2,5 m (tôle ondulée réelle), teintés par le jeu
def onde(w, h, m, y, prof_=.045, pas=.28, s=1):
    """paroi ondulée de largeur w (x), face −Y"""
    V, F = [], []; x = -w / 2; pts = []
    while x < w / 2 - 1e-6:
        for dx, d in ((0, 0), (.30, 0), (.42, 1), (.88, 1)):
            q = x + dx * pas
            if q < w / 2: pts.append((q, d * prof_))
        x += pas
    pts.append((w / 2, 0)); n = len(pts); V = [(a, y + d, z) for z in (.10, h - .08) for a, d in pts]; F = [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)]; return mesh_obj('o', V, F, [m], smooth=False)


def cont_(kind):
    c = M_('metal', 0xffffff, 1.6); d = M_('metal', 0xb0b0b0, 1.6); h = 2.6; w = 2.44; o = []
    if kind == 'milieu':        # deux longues parois, le long de x
        for s in (0, 180):
            o += [moved(onde(2.5, h, c, -w / 2 + .03), r=(0, 0, s))]
        o += [P.B((2.5, .12, .14), (0, s * (w / 2 - .05), z), d, .0) for s in (1, -1) for z in (.07, h - .05)] + [P.B((2.5, w - .1, .04), (0, 0, h - .05), d, 0)]; return o
    o = [moved(onde(1.25 + 1.13, h, c, -w / 2 + .03), (-.06, 0, 0), (0, 0, s)) if s == 0 else moved(onde(1.25 + 1.13, h, c, -w / 2 + .03), (-.06, 0, 0), (0, 0, s)) for s in (0, 180)]
    o += [P.B((2.44, .12, .14), (-.03, s * (w / 2 - .05), z), d, .0) for s in (1, -1) for z in (.07, h - .05)] + [P.B((2.44, w - .1, .04), (-.03, 0, h - .05), d, 0)]
    X = 1.19
    for s in (1, -1):
        o += [P.B((.13, .13, h), (X - .05, s * (w / 2 - .055), h / 2), d, .01)] + [P.B((.18, .17, .12), (X - .03, s * (w / 2 - .06), z), M_('metal', 0x909090), .012) for z in (.06, h - .05)]
    o += [P.B((.10, w - .2, .14), (X - .06, 0, z), d, .01) for z in (.08, h - .06)]
    if kind == 'bout':
        o += [moved(onde(w - .2, h, c, 0), (X - .05, 0, 0), (0, 0, 90))]; return o
    for s in (1, -1):
        o += [P.B((.05, 1.09, 2.30), (X - .05, s * .555, h / 2), c, .012)] + [P.B((.03, .95, .05), (X - .02, s * .555, z), d, .008) for z in (.60, 1.30, 2.0)]
        for y in (.24, .84):
            o += [tube([(X + .03, s * y, .16), (X + .03, s * y, h - .16)], .020, M_('acier', 0xa8acb0), 8)] + [P.B((.06, .09, .07), (X + .01, s * y, z), M_('acier', 0x909498), .008) for z in (.22, .70, 1.9, h - .22)] + [P.B((.025, .26, .035), (X + .05, s * (y - .10), 1.15), M_('acier', 0x909498), .006)]
        o += [P.B((.05, .05, .10), (X, s * 1.10, z), d, .008) for z in (.35, .95, 1.65, 2.25)]
    return o + [P.quad('conteneur0', .42, .42, (X + .0, .82 - .28, 2.10), (0, 0, 90)), P.quad('danger', .20, .20, (X + .0, -.55, 1.65), (0, 0, 90))]


for _k in ('milieu', 'bout', 'porte'):
    LISTE['conteneur_' + _k] = lambda k=_k: cont_(k)


# ------------------------------------------------------------------ grands décors (vus de loin, peu de triangles)
@deco
def grue():
    """portique à conteneurs, 48 m de haut, flèche vers −Y (la mer)"""
    c = M_('metal', 0xc84020, 8.); g = M_('metal', 0x8a9098, 8.); L = M_('lum', lum=0xff3020); o = []; b = lambda a, b_, r, m=c: tube([a, b_], r, m, 4)
    for x in (-9, 9):
        for y in (-9, 9):
            o += [b((x, y, 0), (x * .9, y, 32), 1.0), P.B((2.6, 5, 1.6), (x, y, .8), g, .0)]
        o += [b((x, -9, 9), (x, 9, 9), .7), b((x * .95, -9, 9), (x * .92, 9, 31), .4), b((x * .9, -9, 31), (x * .9, 9, 31), .9)]
    o += [b((-9, y, 9), (9, y, 9), .7) for y in (-9, 9)] + [b((-8.2, y, 31), (8.2, y, 31), .9) for y in (-9, 9)]
    for x in (-3.2, 3.2):
        o += [P.B((1.2, 74, 2.2), (x, -17, 33), c, 0), b((x, -8, 34), (x * .5, -6, 50), .7), b((x, 9, 34), (x * .5, -6, 50), .55), b((x * .5, -6, 50), (x, -34, 34), .22), b((x * .5, -6, 50), (x, -52, 34), .22), b((x * .5, -6, 50), (x, 19, 34), .22)]
    o += [b((-3.2, y, 33.5), (3.2, y, 33.5), .4) for y in range(-53, 20, 9)] + [P.B((9, 12, 5), (0, 10, 37), g, 0), P.B((4, 5, 3.4), (0, -20, 30.6), g, 0), P.B((3.2, .1, 1.4), (0, -22.55, 30.8), M_('lum', lum=0xffe0a0), 0)] + [b((sx * 1.2, -20, 29), (sx * 1.2, -20, 17), .10, g) for sx in (1, -1)] + [P.B((12.2, 2.5, 2.6), (0, -20, 15.6), M_('metal', 0x3060a0, 3.), 0)]
    return o + [P.B((.9, .9, .9), p, L, 0) for p in ((0, -6, 50.6), (0, -54, 34.6), (0, 20, 34.6))] + [P.B((1.6, .3, .6), (x, y, 30.2), M_('lum', lum=0xfff0d0), 0) for x in (-8, 8) for y in (-9.8, 9.8)]


@deco
def cargo():
    """porte-conteneurs, 120 m, proue vers −Y, flottaison z = 0"""
    n = M_('metal', 0x22304a, 10.); r_ = M_('metal', 0x7a2018, 10.); w = M_('metal', 0xe0e0dc, 10.); R = []; o = []
    for y, wd, zt, zb in ((-62, .5, 15, 7), (-54, 5, 13.5, 0), (-42, 9, 12, -1), (-20, 10, 11, -1), (40, 10, 11, -1), (56, 9.4, 11.5, -1), (60, 8.5, 12, 1)):
        R.append([Vector((x, y, z)) for x, z in ((-wd, zt), (-wd * .96, 3), (-wd * .8, zb), (wd * .8, zb), (wd * .96, 3), (wd, zt))])
    o.append(loft(R, n, capt=True, capb=True)); o.append(P.B((19.6, 100, .3), (0, 2, 11), r_, 0)); q = np.random.RandomState(4); C = (0x8a2a20, 0x24508a, 0x2a6a4a, 0xa87828, 0x70747a, 0x9a4a20)
    for i in range(9):
        for j in range(7):
            for k in range(q.randint(2, 6)):
                o.append(P.B((2.45, 9.4, 2.55), (-8.1 + j * 2.7, -42 + i * 10, 12.5 + k * 2.65), M_('metal', C[q.randint(6)], 4.), 0))
    o += [P.B((17, 9, 26), (0, 50, 24), w, 0), P.B((22, 6, 3), (0, 47, 36), w, 0), P.B((21.6, .2, 1.3), (0, 43.9, 36.4), M_('lum', lum=0xffd890), 0), P.B((5, 5, 10), (0, 56, 40), M_('metal', 0x24508a, 6.), 0), tube([(0, 48, 37), (0, 48, 48)], .3, w, 5)]
    return o + [P.B((.9, .1, .9), (-7 + i * 2, 45.45, 16 + j * 3.4), M_('lum', lum=0xffc878), 0) for i in range(8) for j in range(6) if q.rand() < .55] + [P.B((1, 1, 1), (0, 48, 48.4), M_('lum', lum=0xff3020), 0), P.B((.8, .8, .8), (0, -60, 17), M_('lum', lum=0xfff0d0), 0)]


@deco
def phare():
    w = M_('platre', 0xffffff, 3.); r_ = M_('metal', 0xb02820, 5.); o = [turn([(-2, 9), (0, 7), (1.2, 6.6), (1.2, .1)], M_('roche', 0xffffff, 3.), 12, 'z')]
    for k in range(5):
        a, b = 3.2 - k * .30, 3.2 - (k + 1) * .30; o.append(turn([(1 + k * 4, a), (5 + k * 4, b)], w if k % 2 == 0 else r_, 20, 'z', cap=False))
    return o + [turn([(21, 1.7), (21.2, 2.5), (21.6, 2.5), (21.7, 1.3)], r_, 20, 'z', cap=False), turn([(21.6, 1.1), (24, 1.1)], M_('lum', lum=0xffe8b0), 14, 'z', cap=False), turn([(24, 1.6), (25.6, .2), (26.4, .05)], r_, 16, 'z')]


@deco
def maison():
    """villa méditerranéenne de loin (12 × 9 m)"""
    w = M_('ocre', 0xfff4e4); t = M_('tuile'); L = M_('lum', lum=0xffc070); d = M_('placage', 0x4a3424); o = [P.B((12, 9, 6), (0, 0, 3), w, 0), P.B((6, 6, 4), (8.5, 1, 2), w, 0), P.B((7, .3, .3), (8.6, -2.1, 4.2), w, 0)]
    def toit(x, y, z, a, b, h):
        V = [(x - a, y - b, z), (x + a, y - b, z), (x + a, y + b, z), (x - a, y + b, z), (x - a * .5, y, z + h), (x + a * .5, y, z + h)]; return mesh_obj('t', V, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)], [t], smooth=False)
    o += [toit(0, 0, 6, 6.6, 5.1, 2.2), toit(8.5, 1, 4, 3.5, 3.5, 1.5)]; k = 0
    for x in (-4, -1.4, 1.4, 4):
        for z in (1.6, 4.4):
            for s in (-1, 1):
                k += 1; o += [P.B((1.1, .08, 1.5), (x, s * 4.52, z), L if k % 3 else M_('verre_noir', 0x101820), 0), P.B((.5, .10, 1.6), (x - .82, s * 4.54, z), d, 0), P.B((.5, .10, 1.6), (x + .82, s * 4.54, z), d, 0)]
    return o + [P.B((1.1, .08, 1.4), (8.5, -2.02, 1.8), L, 0), P.B((14, 6, .3), (2, -7, .15), M_('dalles'), 0)]


def arbre_(H, R_, cone, seed=1):
    r = np.random.RandomState(seed); o = [turn([(0, .30 * R_ / 2.4), (H * .5, .16 * R_ / 2.4), (H * .9, .04)], M_('bois', 0x8a7058, .8), 7, 'z')]; x, y, a, b = P.CS['f_herbe']
    n = 26 if cone else 34; V, F, U = [], [], []
    for k in range(n):
        an = r.uniform(0, 6.28)
        if cone:
            z = .10 * H + (H * .88) * (k / n) ** .9; rr = R_ * math.sin(min(1, (1 - k / n) * 1.25 + .06) * 1.57) * .62; tl = .95; s = R_ * 1.5
        else:
            z = H * .72 + r.uniform(-.09, .16) * H; rr = R_ * r.uniform(.1, .85); tl = .32; s = R_ * .95
        c = Vector((math.cos(an) * rr, math.sin(an) * rr, z)); t = Vector((-math.sin(an), math.cos(an), 0)); up = Vector((math.cos(an) * (1 - tl), math.sin(an) * (1 - tl), tl)).normalized(); i = len(V); V += [c - t * s * .5 - up * s * .25, c + t * s * .5 - up * s * .25, c + t * s * .5 + up * s * .75, c - t * s * .5 + up * s * .75]; F.append((i, i + 1, i + 2, i + 3)); U += [(x, 1 - y - b), (x + a, 1 - y - b), (x + a, 1 - y), (x, 1 - y)]
    return o + [mesh_obj('f', V, F, [M_('feuilles', 0x90a080 if cone else 0xa0b080)], uv=U, smooth=False)]


LISTE['cypres'] = lambda: arbre_(8.5, 1.3, True); LISTE['pin'] = lambda: arbre_(8.0, 3.2, False, 5)


@deco
def glissiere():
    """glissière d'autoroute, 4 m le long de y"""
    z = M_('acier', 0xc8ccd0); return [prof([(-.02, .50), (.05, .56), (-.02, .63), (-.02, .67), (.05, .74), (-.02, .80), (-.05, .80), (.02, .74), (-.05, .67), (-.05, .63), (.02, .56), (-.05, .50)], 4., z, axis='y') if False else moved(prof([(0, .50), (.07, .56), (0, .63), (0, .67), (.07, .74), (0, .80), (-.03, .80), (.04, .74), (-.03, .67), (-.03, .63), (.04, .56), (-.03, .50)], 4., z), r=(0, 0, 90))] + [P.B((.10, .14, .80), (.08, y, .38), z, .0) for y in (-1, 1)]


@deco
def portique():
    """portique de signalisation au-dessus de la route (30 m de large)"""
    g = M_('metal', 0x8a9098, 4.); b = M_('plastique', 0x1c4c9c); w = M_('plastique', 0xf0f0f0); o = [P.B((.5, .5, 8), (s * 15, 0, 4), g, 0) for s in (1, -1)] + [tube([(-15, y, z), (15, y, z)], .12, g, 6) for y in (-.4, .4) for z in (7.2, 8.2)] + [tube([(-15 + k * 2.5, -.4, 7.2 + (k % 2)), (-12.5 + k * 2.5, -.4, 8.2 - (k % 2))], .06, g, 5) for k in range(12)]
    for x, wd in ((-7, 7), (4.5, 8)):
        o += [P.B((wd, .12, 3.4), (x, -.6, 7.4), b, .02), P.B((wd - .3, .13, .08), (x, -.605, 8.9), w, 0), P.B((wd - .3, .13, .08), (x, -.605, 5.9), w, 0)] + [P.B((wd * k, .14, .30), (x - wd * (.42 - k / 2), -.61, z), w, 0) for k, z in ((.55, 8.1), (.38, 7.4))] + [P.B((.35, .14, 1.0), (x + wd * .32, -.61, 6.9), w, 0)]
    return o


@deco
def lampadaire():
    """double lampadaire d'autoroute"""
    g = M_('acier', 0xa0a4a8); return [turn([(0, .22), (.4, .16), (10, .08)], g, 8, 'z')] + [tube([(0, 0, 9.9), (s * 1.0, 0, 10.5), (s * 2.2, 0, 10.6)], .06, g, 6) for s in (1, -1)] + [P.B((1.0, .34, .14), (s * 2.6, 0, 10.6), g, .02) for s in (1, -1)] + [P.B((.8, .26, .03), (s * 2.6, 0, 10.52), M_('lum', lum=0xffc070), 0) for s in (1, -1)]


@deco
def transat():
    w = M_('placage', 0xb08050); c = M_('tissu', 0xf0ead8); return [P.B((.06, 1.9, .06), (s * .32, 0, .32), w, .01) for s in (1, -1)] + [P.B((.05, .05, .32), (s * .32, y, .16), w, .008) for s in (1, -1) for y in (-.8, .6)] + [P.B((.62, 1.25, .10), (0, -.28, .40), c, .03), P.B((.62, .72, .10), (0, .62, .60), c, .03, (38, 0, 0)), P.B((.40, .20, .10), (0, .80, .80), M_('tissu', 0xc04030), .03, (38, 0, 0))]


@deco
def parasol():
    c = M_('tissu', 0xf0ead8); r_ = M_('tissu', 0xc04030); n = 16; V = [(0, 0, 2.75)] + [(math.cos(k / n * 2 * math.pi) * 1.5, math.sin(k / n * 2 * math.pi) * 1.5, 2.25 - .05 * (k % 2)) for k in range(n)]; o = mesh_obj('p', V, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)], [c, r_], mi=[(k // 2) % 2 for k in range(n)], smooth=False); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .02; active(o); bpy.ops.object.modifier_apply(modifier='s'); return [o, cyl(.025, 0, 2.75, M_('placage', 0xb08050), 10), turn([(0, .28), (.07, .26), (.09, .05)], M_('beton'), 18, 'z')]


@deco
def clim():
    """groupe de climatisation de toit"""
    g = M_('metal', 0xb8bcc0); d = M_('plastique', 0x14161a); o = [P.B((2.2, 1.3, 1.25), (0, 0, .75), g, .03), P.B((2.2, .10, .12), (0, .5, .06), d, 0), P.B((2.2, .10, .12), (0, -.5, .06), d, 0), P.quad('grille', .95, .95, (-.52, -.655, .75)), P.quad('grille', .95, .95, (.52, -.655, .75)), P.quad('grille', .95, .95, (-.52, .655, .75), (0, 0, 180)), P.quad('grille', .95, .95, (.52, .655, .75), (0, 0, 180))]
    for x in (-.55, .55):
        o += [turn([(1.37, .46), (1.45, .46), (1.45, .42), (1.37, .42)], g, 20, 'z', (x, 0, 0), cap=False), turn([(1.385, .42), (1.386, .001)], d, 20, 'z', (x, 0, 0))] + [P.B((.84, .10, .012), (x, 0, 1.42), g, .0, (10, 0, a)) for a in (0, 60, 120)]
    return o


@deco
def brasero():
    d = M_('metal', 0x3a342e); o = [turn([(.80, .001), (.80, .18), (.92, .32), (1.02, .36), (1.02, .33), (.90, .22), (.88, .001)], d, 16, 'z')] + [tube([(math.cos(a) * .22, math.sin(a) * .22, .88), (math.cos(a) * .12, math.sin(a) * .12, .45), (math.cos(a) * .34, math.sin(a) * .34, 0)], .022, d, 6) for a in (0, 2.09, 4.19)]
    return o + [turn([(.93, .24), (.99, .15), (1.02, .001)], M_('lum', lum=0xff7020), 12, 'z')]


@deco
def tresor():
    """tas de pièces, coffre ouvert, coupes"""
    g = M_('or'); w = M_('placage', 0x6a4024); d = M_('metal', 0x3a3a3c); r = np.random.RandomState(3)
    def tas(v): return Vector((v.x * (1 + .1 * math.sin(v.y * 9)), v.y * (1 + .1 * math.sin(v.x * 8)), max(0, v.z)))
    o = [boule((0, 0, -.02), 1., g, (1.05, .95, .55), 26, 12, tas), P.B((.95, .60, .42), (.35, .25, .55), w, .02, (8, 0, 14)), P.B((1.0, .10, .10), (.35, .25, .76), d, .01, (8, 0, 14))]
    lid = moved(prof([(0, 0), (.05, .16), (.20, .27), (.40, .27), (.55, .16), (.60, 0)], .95, w, b=.02), (.27, .56, .78), (-62, 0, 14)); o.append(lid); o += [boule((.35, .22, .74), .30, g, (1.35, .8, .35), 16, 8)]
    for k in range(70):
        a = r.uniform(0, 6.28); q = r.uniform(.25, 1.5); z = max(.012, .55 * math.sqrt(max(0, 1 - (q / 1.02) ** 2)) + .01); o.append(moved(cyl(.045, -.005, .005, g, 9), (math.cos(a) * q, math.sin(a) * q * .92, z), (r.uniform(-28, 28), r.uniform(-28, 28), 0)))
    for x, y, z, c in ((-.5, -.35, .46, 0xff4070), (-.1, -.62, .36, 0x60ffa0), (.55, -.45, .42, 0x80c8ff), (-.72, .1, .40, 0xffd040)):
        o.append(moved(gemme(.075, M_('cristal', c)), (x, y, z), (r.uniform(-40, 40), 20, 0)))
    return o + [moved(turn([(0, .09), (.02, .09), (.04, .02), (.14, .02), (.18, .07), (.32, .11), (.32, .10), (.18, .05), (.17, .001)], g, 16, 'z'), (-.45, .3, .45), (14, -10, 0)), moved(turn([(0, .09), (.02, .09), (.04, .02), (.14, .02), (.18, .07), (.32, .11), (.32, .10), (.18, .05), (.17, .001)], g, 16, 'z'), (-.95, -.55, .04), (80, 0, 30))]


def build(add, props):
    global P
    P = props
    for n, f in LISTE.items():
        props.grounded = n.startswith(('conteneur', 'maison', 'transat', 'parasol', 'clim', 'tresor', 'brasero')); add(n, f())
