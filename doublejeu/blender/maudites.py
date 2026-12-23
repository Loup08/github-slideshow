"""DOUBLE JEU — la Collection maudite : sept armes vivantes (modèles originaux).  usage : maudites.py <nom>"""
from weapons import *
import weapons as WP, fpmaudit as FM
from sang import bosse
from mathutils import noise
R3 = np.random.default_rng(7)

CUIVRE = lambda: smart('m_cuivre', 0xb0683a, 0x7a4022, vs=30, rough=.30, rv=.14, metal=1., wear=.7, wc=0xf0b080, wsize=.0014, dirt=.75, dc=0x1c4a40, grain=.00005, gs=900, bevel=.0012, aod=.03)
VERDI = lambda: smart('m_verdi', 0x3f7f6c, 0x6a4a2a, vs=26, rough=.62, metal=.55, wear=.8, wc=0xc88a54, wm=1., wsize=.0018, dirt=.6, dc=0x142a26, grain=.0004, gs=500, bevel=.0014, aod=.03)
LAIT = lambda: smart('m_laiton', 0xd0a04a, 0x9c7028, vs=36, rough=.24, rv=.1, metal=1., wear=.7, wc=0xffe2a0, wsize=.0013, dirt=.6, dc=0x2c1c08, bevel=.001, aod=.03)
FERR = lambda: smart('m_fer', 0x34302e, 0x4a2c1c, vs=22, rough=.5, metal=.8, wear=.8, wc=0x9a9490, wm=1., wsize=.0016, dirt=.5, dc=0x3a1a0a, grain=.0002, gs=700, bevel=.0012, aod=.03)
NOYER = lambda: smart('m_noyer', 0x55280f, 0x2c1206, vs=10, rough=.34, rv=.15, wear=.6, wc=0x9c6236, wr=.6, wsize=.002, dirt=.55, dc=0x120804, grain=.00014, gs=500, bevel=.0016, stretch=(6, .7, 6), aod=.03)
CUIR = lambda: smart('m_cuir', 0x3a2015, 0x24130c, vs=20, rough=.6, wear=.6, wc=0x8a5a3a, wr=.5, dirt=.5, grain=.0005, gs=600, bevel=.0014, aod=.03)
ANG = lambda: smart('m_anguille', 0x8a7420, 0x23300f, vs=46, rough=.26, rv=.1, dirt=.35, dc=0x0e1206, grain=.0004, gs=420, dents=.0006, ds=60, bevel=.001, aod=.03)
VENTRE = lambda: smart('m_ventre', 0xc4b070, 0x8a7438, vs=30, rough=.3, dirt=.4, dc=0x2a2a10, grain=.0004, gs=420, aod=.03)
GUEULE = lambda: smart('m_gueule', 0xa83a44, 0x5c1220, vs=24, rough=.16, dirt=.5, dc=0x20040a, grain=.0004, gs=300, aod=.02)
DENT = lambda: smart('m_dent', 0xe8dcb4, 0xb89a5a, vs=50, rough=.24, dirt=.5, dc=0x5a3a14, aod=.01)
NAG = lambda: smart('m_nageoire', 0x4a5a18, 0xa08a28, vs=40, rough=.34, grain=.0005, gs=300, aod=.02)
PIEU = lambda: smart('m_pieuvre', 0x8c2f3e, 0x4a1634, vs=26, rough=.22, rv=.12, dirt=.4, dc=0x1e0614, grain=.0007, gs=300, dents=.0012, ds=70, bevel=.001, aod=.03)
VENTOUSE = lambda: smart('m_ventouse', 0xe0a898, 0xb06a68, vs=50, rough=.28, dirt=.5, dc=0x3a1018, aod=.012)
BERN = lambda: smart('m_bernacle', 0xcfc6ae, 0x8f8a76, vs=60, rough=.75, dirt=.7, dc=0x2c3a30, grain=.0008, gs=500, aod=.012)
EMAIL = lambda: smart('m_email', 0xf0e6cc, 0xd8c8a0, vs=8, rough=.12, dirt=.35, dc=0x6a4a20, aod=.03)
ENCRE = lambda: smart('m_encre', 0x14100c, rough=.4)
BLANC = lambda: smart('m_blanc', 0xece2d2, 0xd89a88, vs=34, rough=.08, rv=.03, dirt=.25, dc=0x9a2a20, aod=.02)
VEINE = lambda: smart('m_veine', 0x9a1c1c, 0x5c0c14, vs=60, rough=.2)
IRIS = lambda: smart('m_iris', 0xd8a018, 0x8a3c08, vs=120, rough=.08)
PUP = lambda: smart('m_pupille', 0x040304, rough=.04)
PEAU = lambda: smart('m_peau', 0xb08a5c, 0x74502e, vs=26, rough=.5, dirt=.45, dc=0x3a2010, wear=.5, wc=0xe0b880, grain=.0010, gs=260, dents=.0014, ds=60, aod=.03)
OSM = lambda: smart('m_osm', 0xd8ccae, 0xa08a62, vs=40, rough=.45, dirt=.6, dc=0x3a2814, grain=.0003, aod=.02)
BANDE = lambda: smart('m_bande', 0xe0d2a8, 0xb8a478, vs=30, rough=.85, dirt=.45, dc=0x4c341c, grain=.0009, gs=900, wear=.4, wc=0xe0d4b0, aod=.02)
CIRE = lambda: smart('m_cire', 0xe8d9a8, 0xc8a860, vs=30, rough=.3, dirt=.4, dc=0x6a4414, grain=.0003, aod=.02)
CIRE2 = lambda: smart('m_cire2', 0xd89a28, 0x9a5c0c, vs=40, rough=.28, dirt=.5, dc=0x4a2004, grain=.0004, gs=300, aod=.02)
PAILLE = lambda: smart('m_paille', 0xc09a4c, 0x7e5a22, vs=60, rough=.7, dirt=.7, dc=0x2c1a06, grain=.0010, gs=700, stretch=(1, 1, 6), wear=.5, wc=0xecd08c, aod=.02)
MIEL = lambda: smart('m_miel', 0xffa818, rough=.08, emit=0xff8a10)
ARC = lambda: smart('m_arc', 0x60d0ff, rough=.2, emit=0x40b8ff)
FLAM = lambda: smart('m_flamme', 0xffb040, rough=.4, emit=0xff8a28)
VERTF = lambda: smart('m_spectre', 0x80ffb0, rough=.4, emit=0x50ff90)
LAQUE = lambda: smart('m_laque', 0x0c0a0d, 0x1a0e14, vs=8, rough=.10, rv=.05, wear=.55, wc=0x6a3a30, wr=.3, wsize=.0016, dirt=.2, bevel=.0016, aod=.03)
SANGR = lambda: smart('m_sangr', 0xb80c14, 0x7a0410, vs=30, rough=.12, metal=.1, aod=.02)
CHIT = lambda: smart('m_chitine', 0x120e12, 0x2a1418, vs=40, rough=.18, wear=.5, wc=0x5a3a3c, wsize=.0014, grain=.0004, gs=500, aod=.02)
SOIE = lambda: smart('m_soie', 0xe8e6e0, 0xc4c0b8, vs=60, rough=.55, grain=.0006, gs=900, dirt=.3, aod=.02)
ROSE = lambda: smart('m_poisson', 0xf0862c, 0xd0d8dc, vs=60, rough=.2, metal=.25, grain=.0005, gs=700, aod=.012)


def corde(J, rr, m, seg=14, plat=1., relief=.0, fr=60., cap=True, up=(0, 0, 1), sub=1):
    """tuyau organique le long de points, rayons variables, relief bosselé ; plat = aplatissement vertical"""
    J = np.array(J, float); rr = np.array(rr, float)
    if sub > 1:
        t = np.arange(len(J)); T_ = np.linspace(0, len(J) - 1, (len(J) - 1) * sub + 1); S = FM.spline(J, 400); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; k = [np.argmin(np.linalg.norm(S - j, axis=1)) for j in J]; a = np.interp(T_, t, s[k]); J = np.stack([np.interp(a, s, S[:, i]) for i in range(3)], 1); rr = np.interp(T_, t, rr)
    F = FM.reperes(np.vstack([J, 2 * J[-1] - J[-2]]), up); RG = []
    for p, r, f in zip(J, rr, F):
        ring = []
        for i in range(seg):
            a = i / seg * TAU; n = f[:, 2] * math.cos(a) + f[:, 1] * math.sin(a) * plat; q = p + n * r
            if relief: q = q + n * relief * noise.fractal(Vector(q * fr), 1., 2., 3)
            ring.append(Vector(q))
        RG.append(ring)
    return loft(RG, m, capt=cap, capb=cap)


TAU = 2 * math.pi


def cone(p, d, L, r, m, seg=6, courbe=(0, 0, 0)):
    p, d = np.array(p, float), nz_(d); c = np.array(courbe, float); return corde([p, p + d * L * .4 + c * .3, p + d * L * .75 + c * .7, p + d * L + c], [r, r * .78, r * .4, r * .04], m, seg)


nz_ = lambda v: np.array(v, float) / (np.linalg.norm(v) + 1e-12)


def boule(c, r, m, sc=(1, 1, 1), sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); me.materials.append(m); o = link(bpy.data.objects.new('s', me)); o.data.transform(Matrix.Translation(Vector(c)) @ Matrix.Diagonal((*sc, 1))); return o


def calotte(c, r, m, a0, a1, axe='y', ep=.0025, seg=26, n=9, sc=(1, 1, 1)):
    """calotte sphérique creuse entre les latitudes a0..a1 (degrés depuis l'axe), avec épaisseur"""
    A = np.radians(np.linspace(a0, a1, n)); pr = [(math.cos(a) * r, max(1e-6, math.sin(a) * r)) for a in A] + [(math.cos(a) * (r - ep), max(1e-6, math.sin(a) * (r - ep))) for a in A[::-1]]; pr.append(pr[0]); o = turn(pr, m, seg, axe, (0, 0, 0), cap=False); o.data.transform(Matrix.Translation(Vector(c)) @ Matrix.Diagonal((*sc, 1))); return o


def rivets(pts, r, m, sc=(1, 1, 1)): return [boule(p, r, m, sc, 1) for p in pts]


def oeil(c, r, reg, mi=None, fente=False, blanc=None):
    """globe avec iris, pupille et veinules, regard vers « reg »"""
    d = nz_(reg); u = nz_(np.cross(d, [0, 0, 1.])); w = np.cross(u, d); c = np.array(c, float); M = Matrix(np.stack([u, d, w], 1).tolist()); o = [boule(c, r, blanc or BLANC(), sub=3)]
    def dis(rad, off, m, sx=1.):
        q = turn([(0., rad), (rad * .16, rad * .72), (rad * .22, .00001)], m, 20, 'y', (0, 0, 0)); q.data.transform(Matrix.Translation(Vector(c + d * off)) @ M.to_4x4() @ Matrix.Diagonal((sx, 1, 1, 1))); return q
    o += [dis(r * .56, r * .845, mi or IRIS()), dis(r * .27, r * .965, PUP(), .42 if fente else 1.)]
    return o


def veinules(c, r, reg, n, m, ep=.0009):
    d = nz_(reg); u = nz_(np.cross(d, [0, 0, 1.])); w = np.cross(u, d); o = []
    for i in range(n):
        a = i / n * TAU + R3.uniform(-.2, .2); pts = []; b = math.pi - .1
        while b > R3.uniform(.85, 1.2) and len(pts) < 9: pts.append(np.array(c) + (d * math.cos(b) + (u * math.cos(a) + w * math.sin(a)) * math.sin(b)) * r * 1.004); b -= .27; a += R3.uniform(-.22, .22)
        o.append(corde(pts, np.linspace(ep, ep * .3, len(pts)), m, 5))
    return o


def segs(nom, C0, L, rr, m, seg=12, up=(0, 0, 1), deco=None, plat=1., relief=.0008):
    """chaîne de segments : une pièce mobile chacun, avec un léger recouvrement"""
    J = FM.joints(C0, L); F = FM.reperes(J, up); P, V_ = {}, {}
    for i, l in enumerate(L):
        a, b, f = J[i], J[i + 1], F[i]; r0, r1 = rr[i], rr[i + 1]; d = f[:, 0]; pts = [a - d * r0 * .82, a - d * r0 * .5, a, a + d * l * .5, b, b + d * r1 * .5, b + d * r1 * .82]; q = [r0 * .5, r0 * .84, r0 * .99, (r0 + r1) / 2, r1 * .99, r1 * .84, r1 * .5]
        o = [corde(pts, q, m, seg, plat, relief)]
        if deco: o += deco(i, a, b, f, r0, r1)
        P[f'{nom}{i}'] = o; V_[f'{nom}{i}'] = tuple(a)
    return P, V_


def ventouses(i, a, b, f, r0, r1):
    o = []; m = VENTOUSE(); n = 3 if r0 > .006 else 2
    for k in range(n):
        for s in ((1, -1) if r0 > .007 else (0,)):
            t = (k + .5) / n; r = (r0 + (r1 - r0) * t); d = nz_(-f[:, 1] + f[:, 2] * s * .55); p = a + (b - a) * t + d * r * .94; q = turn([(-.001, r * .34), (r * .16, r * .40), (r * .20, r * .30), (r * .06, r * .16), (r * .05, .00001)], m, 9, 'y'); u = nz_(np.cross(d, f[:, 0])); q.data.transform(Matrix.Translation(Vector(p)) @ Matrix(np.stack([u, d, np.cross(u, d)], 1).tolist()).to_4x4()); o.append(q)
    return o


def crosse_grip(m, **k): return grip(m, **{**dict(h=.100, a=.28, w=.031, d=.048, top=.004), **k})


# ================================================================== LA MURÈNE
def murene():
    A, L_, F_, B_ = ANG(), LAIT(), FERR(), VENTRE(); H = FM.MH
    corps = [corde([(0, .115, .062), (0, .06, .063), (.003, .0, .066), (0, -.07, .068), (-.003, -.14, .068), (0, -.21, .068), (0, -.262, .068), (0, -.300, .066)], [.022, .032, .039, .041, .040, .037, .036, .034], A, 22, 1.08, .0018, 40, sub=3)]
    corps.append(corde([(0, .08, .044), (0, .0, .036), (0, -.10, .035), (0, -.20, .038), (0, -.27, .042)], [.012, .021, .024, .022, .018], B_, 14, .8, .0008, 60, sub=3))
    # nageoire dorsale ondulée, rayons
    y = np.linspace(.12, -.27, 44); V_, F = [], []
    for i, yy in enumerate(y):
        h = .024 * math.sin(min(1, (i + 1) / 9) * 1.57) * (1 - .35 * i / 44) + .0035 * math.sin(i * 1.9); z = .092 + .012 * math.sin((yy + .10) * -6) * 0 + (.010 if yy < .02 else .010 * (1 - (yy - .02) / .1)); x = .004 * math.sin(i * .75)
        for s in (1, -1): V_.append((x * .2 + s * .0024, yy, z - .012)); V_.append((x + s * .0006, yy + .010, z + h))
    n = len(y)
    for i in range(n - 1): a, b = i * 4, i * 4 + 4; F += [(a, a + 1, b + 1, b), (a + 3, a + 2, b + 2, b + 3), (a + 1, a + 3, b + 3, b + 1)]
    corps.append(mesh_obj('nag', V_, F, [NAG()])); corps += [corde([(.002 * math.sin(i), yy, .096), (.004 * math.sin(i * .75), yy + .009, .100 + .020)], [.0016, .0007], A, 5) for i, yy in enumerate(np.linspace(.09, -.25, 22))]
    # harnais : colliers de laiton rivetés, bobines de cuivre, électrodes, câbles
    for yc in (.030, -.080, -.190):
        corps.append(turn([(yc - .009, .0415), (yc - .009, .0455), (yc - .006, .047), (yc + .006, .047), (yc + .009, .0455), (yc + .009, .0415)], L_, 26, 'y', (0, 0, .066), cap=False)); corps += rivets([(math.cos(a) * .047, yc, .066 + math.sin(a) * .047) for a in np.radians(np.arange(10, 360, 40))], .0032, L_)
    for yc in np.arange(-.105, -.170, -.0072): corps.append(turn([(yc - .0030, .0400), (yc - .0018, .0428), (yc + .0018, .0428), (yc + .0030, .0400)], CUIVRE(), 24, 'y', (0, 0, .067), cap=False))
    corps += [prof([(.050, .010), (.050, .026), (-.255, .030), (-.262, .022), (-.255, .012), (-.060, .000), (.040, -.002)], .020, F_, b=.002), crosse_grip(NOYER()), guard(-.060, -.010, -.028, .004, L_, .012), trigger(-.033, .004, F_), prof([(-.150, .022), (-.262, .026), (-.270, .010), (-.262, -.008), (-.165, -.014), (-.148, .000)], .040, NOYER(), b=.009)]
    corps += [prof([(.028, -.094), (.050, -.096), (.049, -.103), (.020, -.103)], .033, L_, b=.002)] + slots(4, -.178, -.022, .008, (.003, .010, .014), .0205, L_)
    for yc, zc in ((-.025, .096), (-.055, .100), (-.135, .101)):
        corps += [turn([(0, .0085), (.004, .0095), (.007, .0072), (.010, .0072)], L_, 14, 'z', (.026, yc, zc)), turn([(.010, .0056), (.024, .0068), (.034, .0058), (.040, .0025), (.041, .0001)], ARC(), 14, 'z', (.026, yc, zc)), corde([(.026, yc, zc + .010), (.026, yc, zc + .034)], [.0012, .0012], L_, 5)]
    corps += [corde([(.030, .026, .100), (.050, .005, .104), (.052, -.045, .094), (.045, -.078, .088)], [.0034] * 4, CUIR(), 8, sub=4), corde([(.044, -.085, .075), (.058, -.12, .066), (.056, -.165, .058), (.044, -.19, .060)], [.0030] * 4, SOMBRE(), 8, sub=4), corde([(-.044, -.085, .075), (-.058, -.12, .066), (-.056, -.165, .058), (-.044, -.19, .060)], [.0030] * 4, SOMBRE(), 8, sub=4)]
    # cadran de tension, face au joueur
    cad = [turn([(0, .0170), (.004, .0185), (.012, .0185), (.014, .0165)], L_, 22, 'y', (.0, .034, .124), cap=False), turn([(.010, .0165), (.0104, .00001)], EMAIL(), 22, 'y', (0, .034, .124)), turn([(-.004, .017), (0, .017)], L_, 20, 'y', (0, .034, .124)), box((.010, .010, .024), (0, .040, .104), L_)] + [box((.0014, .001, .004), (math.cos(a) * .0125, .0450, .124 + math.sin(a) * .0125), ENCRE(), (0, 90 - math.degrees(a), 0)) for a in np.radians(np.arange(-20, 201, 27.5))]
    corps += cad
    aig = [box((.0016, .0012, .014), (0, .0458, .129), smart('m_aig', 0xb01010, rough=.3)), turn([(.045, .0026), (.047, .002)], L_, 10, 'y', (0, 0, .124))]
    # tête : crâne aplati, gueule ouverte, dents, yeux
    def dem(prof_, m, bas):
        RG = []
        for yy, w, h, zc in prof_:
            r = []
            for i in range(20):
                a = i / 19 * math.pi; q = Vector((math.cos(a) * w, yy, zc + (-1 if bas else 1) * math.sin(a) ** .8 * h)); q += Vector((q.x, 0, q.z - zc)).normalized() * .0014 * noise.fractal(q * 50, 1, 2, 3); r.append(q)
            for i in range(1, 9): r.append(Vector((-w + 2 * w * i / 9, yy, zc + (.004 if bas else -.004) * math.sin(i / 9 * math.pi))))
            RG.append(r)
        return loft(RG, m, capt=True, capb=True)
    tete = [dem([(-.262, .030, .026, .066), (-.285, .037, .034, .064), (-.315, .041, .038, .062), (-.350, .040, .036, .061), (-.385, .034, .032, .060), (-.415, .027, .027, .060), (-.440, .019, .021, .060), (-.455, .010, .012, .061)], A, False)]
    tete += [box((.050, .120, .004), (0, -.365, .0605), GUEULE(), (0, 0, 0), .001)] + [corde([(s * .038, -.31, .084), (s * .033, -.36, .092), (s * .024, -.41, .084)], [.004, .006, .003], A, 8, sub=3) for s in (1, -1)]
    for s in (1, -1): tete += oeil((s * .0315, -.372, .083), .0125, (s, -.45, .25), smart('m_iris_m', 0xf0e060, 0x60b020, vs=150, rough=.08), True, smart('m_scl', 0xd8c050, 0x9a7820, vs=60, rough=.08)) + [calotte((s * .0315, -.372, .083), .0142, A, 100, 168, 'x' if s > 0 else 'x', .002, 16, 5, (-s, 1, 1)), corde([(s * .012, -.440, .078), (s * .016, -.452, .092)], [.0026, .0016], VENTRE(), 7)]
    for s in (1, -1):
        for i in range(11): yy = -.312 - i * .0125; w = np.interp(yy, [-.455, -.44, -.415, -.385, -.35, -.31], [.010, .018, .026, .033, .038, .040]) - .003; tete.append(cone((s * w, yy, .062), (s * .12, .10, -1), .010 + .009 * (i in (2, 5, 8, 9)), .0026, DENT(), 6, (0, .003, 0)))
    for i in range(3): tete.append(cone(((i - 1) * .006, -.446, .062), (0, .1, -1), .012, .0024, DENT(), 6))
    mach = [dem([(-.285, .030, .020, .056), (-.315, .037, .026, .057), (-.350, .036, .024, .057), (-.390, .029, .020, .057), (-.420, .021, .016, .057), (-.440, .012, .010, .057)], A, True), corde([(0, -.30, .058), (0, -.34, .062), (0, -.39, .060), (.003, -.425, .064)], [.010, .011, .008, .002], GUEULE(), 10, .6, sub=3)]
    for s in (1, -1):
        for i in range(9): yy = -.318 - i * .013; w = np.interp(yy, [-.44, -.42, -.39, -.35, -.31], [.011, .020, .028, .034, .036]) - .003; mach.append(cone((s * w, yy, .057), (s * .1, .10, 1), .008 + .008 * (i in (3, 6, 8)), .0024, DENT(), 6, (0, .003, 0)))
    mach += [boule((0, -.322, .060), .010, ARC(), (1, 1.4, .6), 2)]
    ouies = [corde([(s * .036, -.268 - k * .012, .090), (s * .0405, -.272 - k * .012, .070), (s * .037, -.268 - k * .012, .050)], [.0012, .0030, .0012], GUEULE(), 7, sub=4) for s in (1, -1) for k in range(3)] + [boule((s * .0415, -.274 - k * .012, .070), .0022, ARC(), (.5, 1, 4), 1) for s in (1, -1) for k in range(3)]
    P, pv = segs('queue', FM.MQ[::-1], FM.ML, [.0225, .020, .0165, .0125, .008, .003], A, 14, relief=.0012, deco=lambda i, a, b, f, r0, r1: [corde([a + f[:, 1] * r0 * .9, (a + b) / 2 + f[:, 1] * (r0 + .008 - i * .001), b + f[:, 1] * r1 * .9], [.002, .0016, .002], NAG(), 6, sub=3)])
    # le poisson du rechargement, tête en bas
    c = np.array([0, -.44, .06]); poi = [corde([c + (0, .0, .045), c + (0, 0, .032), c + (0, 0, .012), c + (0, 0, -.012), c + (0, 0, -.036), c + (0, 0, -.050)], [.003, .008, .014, .0165, .012, .003], ROSE(), 14, 1, .0004, sub=3)]; [moved(o, (0, 0, 0), (0, 0, 0), (.9, 1.7, 1.25), tuple(c)) for o in poi]
    poi += [prof([(c[1] - .027, c[2] + .092), (c[1], c[2] + .072), (c[1] + .027, c[2] + .092), (c[1] + .005, c[2] + .050), (c[1] - .005, c[2] + .050)], .004, ROSE()), prof([(c[1] + .024, c[2] + .014), (c[1] + .042, c[2] + .030), (c[1] + .024, c[2] - .016)], .003, ROSE())] + [o for s in (1, -1) for o in oeil(c + (s * .0105, -.006, -.044), .0062, (s, -.1, 0))]
    P.update(corps=corps, tete=tete, machoire=mach, ouies=ouies, aiguille=aig, poisson=poi); pv.update(tete=tuple(H), machoire=tuple(H), poisson=tuple(c), aiguille=(0, .046, .124)); return P, dict(bouche=(0, -.47, .060), ejection=(.03, -.05, .1), viseur=(0, 0, .152)), 'rifle', pv


# ================================================================== LE KRAKEN
KO = (.036, .074, .118)
def kraken():
    V_, W_, F_, P_ = VERDI(), NOYER(), FERR(), PIEU(); B = BERN()
    c = [crosse_grip(W_, h=.104, a=.34), prof([(.060, .004), (.070, .050), (.056, .084), (-.010, .088), (-.052, .080), (-.058, .012), (-.046, .000), (.050, -.002)], .050, V_, b=.005), guard(-.060, -.010, -.030, .002, V_, .013), trigger(-.030, .002, F_), trigger(-.044, .002, F_)]
    c += screws([(.034, .022), (-.030, .060), (.040, .062)], LAIT(), .0052, .0256) + [turn([(-.030, .009), (.030, .009)], F_, 14, 'x', (0, -.055, .026)), prof([(.058, .046), (.068, .056), (.250, .040), (.262, .026), (.262, -.070), (.248, -.078), (.150, -.012), (.064, .006)], .040, W_, b=.009), prof([(.258, .032), (.272, .028), (.274, -.074), (.258, -.078)], .043, V_, b=.004)]
    c += [turn([(y, .0215), (y - .010, .0215)], V_, 18, 'y', (0, 0, .030), cap=False) for y in ()]
    # manteau du poulpe, assis sur la culasse
    man = [bosse(.040, P_, (.92, 1.25, .95), .10, 2.6, 3, 4)]; moved(man[0], (.004, .062, .108)); man += [boule((.004 + math.cos(a) * .034, .062 + math.sin(a) * .044, .118 + .016 * math.sin(a * 3)), .004 + .003 * abs(math.sin(a * 5)), P_, sub=2) for a in np.arange(0, 6.2, .55)] + [corde([(.004, .10, .13), (.004, .115, .152), (.004, .108, .168)], [.010, .006, .001], P_, 9, sub=3)]
    man += [calotte(KO, .0195, P_, 48, 100, 'x', .004, 22, 6)]
    for i, (C, r) in enumerate((([(.02, .05, .085), (.036, .02, .066), (.030, -.02, .040), (.028, -.035, .010), (.012, -.020, -.006)], .010), ([(-.02, .05, .090), (-.036, .02, .070), (-.031, -.02, .046), (-.030, .01, .014), (-.016, .03, .000)], .010), ([(.012, .092, .090), (.026, .115, .060), (.024, .150, .040), (-.010, .170, .044), (-.026, .160, .020), (-.018, .130, -.004), (.018, .120, -.004), (.028, .145, .006)], .011), ([(-.01, .092, .088), (-.028, .12, .064), (-.024, .19, .040), (.012, .215, .040), (.027, .215, .010), (.012, .22, -.030), (-.022, .215, -.024)], .010))):
        J = FM.spline(C, 48)[::2]; rr = np.linspace(r, .0022, len(J)); c.append(corde(J, rr, P_, 12, 1, .0009)); Fm = FM.reperes(np.vstack([J, 2 * J[-1] - J[-2]]))
        for k in range(2, len(J) - 2, 2): cen = np.array([0, J[k][1], .03]); d = nz_((cen - J[k]) * (1, 0, 1)); q = J[k] + nz_(np.cross(Fm[k][:, 0], d)) * rr[k] * .72 + d * rr[k] * .2; c.append(boule(q, rr[k] * .36, VENTOUSE(), (1, 1, 1), 1))
    oe = oeil(KO, .0165, (.55, .75, .32), smart('m_iris_k', 0xf0a020, 0xc04808, vs=140, rough=.06), False, smart('m_sclk', 0xe8d8a0, 0xc09848, vs=40, rough=.08)); pup = [box((.012, .002, .003), (0, 0, 0), PUP())]; bpy.data.objects.remove(pup[0])
    pau = [calotte(KO, .0184, P_, 0, 82, 'z', .0014, 24, 8)]
    # canons rongés par la mer, bernacles, gueules en ventouse
    k = []
    for s in (1, -1):
        k.append(turn([(-.058, .0185), (-.060, .0225), (-.092, .0225), (-.100, .0200), (-.360, .0185), (-.372, .0215), (-.392, .0245), (-.408, .0255), (-.412, .0235), (-.408, .0165), (-.395, .0150), (-.30, .0148)], V_, 26, 'y', (s * .0205, 0, .062), cap=False)); k.append(turn([(-.058, .0185), (-.0582, .0142), (-.12, .0142)], F_, 22, 'y', (s * .0205, 0, .062), cap=False)); k.append(turn([(-.13, .0145), (-.1302, .00001)], PUP(), 18, 'y', (s * .0205, 0, .062)))
        k += [boule((s * .0205 + math.cos(a) * .0205, -.4105, .062 + math.sin(a) * .0205), .0034, VENTOUSE(), (1, .6, 1), 1) for a in np.radians(np.arange(0, 360, 36))]
    k += [prof([(-.062, .078), (-.340, .076), (-.340, .083), (-.062, .085)], .010, V_, b=.001), boule((0, -.336, .0865), .0032, LAIT(), sub=2), box((.022, .006, .010), (0, -.070, .088), V_), prof([(-.075, .044), (-.070, .030), (-.110, .010), (-.290, .002), (-.315, .014), (-.318, .040)], .046, W_, b=.010), prof([(-.316, .044), (-.312, .012), (-.330, .018), (-.336, .044)], .040, V_, b=.004), box((.070, .012, .040), (0, -.336, .060), V_, b=.004), box((.070, .010, .040), (0, -.215, .058), V_, b=.004)] + slots(5, -.140, -.030, .018, (.003, .016, .016), .0232, V_)
    for i in range(46):
        a = R3.uniform(-.6, 3.6); s = 1 if math.cos(a) > 0 else -1; y = R3.choice([R3.uniform(-.40, -.22), R3.uniform(-.20, -.10)]); r = R3.uniform(.0026, .0068); d = np.array([math.cos(a), 0, math.sin(a)]); p = np.array([s * .0205, y, .062]) + d * .0185; q = turn([(-.001, r), (r * .8, r * .62), (r * .85, r * .42), (r * .3, r * .28), (r * .28, .00001)], B, 8, 'y'); u = nz_(np.cross(d, [0, 1, 0])); q.data.transform(Matrix.Translation(Vector(p)) @ Matrix(np.stack([u, d, np.cross(u, d)], 1).tolist()).to_4x4()); k.append(q)
    P, pv = segs('tent', FM.K0, FM.KL, [.0125, .0118, .0108, .0098, .0088, .0077, .0066, .0054, .0040, .0018], P_, 14, deco=ventouses, relief=.001)
    def cartes(vide):
        o = []
        for s in (1, -1): o += [turn([(.030, .0165), (.027, .0165), (.026, .0150), (.010, .0150), (.0099, .0145)], LAIT(), 18, 'y', (s * .0205, .02, .062)), turn([(.010, .0145), (-.040, .0145), (-.0405, .0145 if vide else .0120), (-.038, .012), (-.02 if vide else -.0381, .00001)], smart('m_douille', 0x7a1426, 0x4a0a1a, vs=50, rough=.4, dirt=.4, grain=.0003), 18, 'y', (s * .0205, .02, .062))]
        return o
    P.update(corps=c, manteau=man, oeil=oe, paupiere=pau, canons=k, cartouches=cartes(False), douilles=cartes(True)); pv.update(canons=tuple(FM.KH), oeil=KO, paupiere=KO, cartouches=(0, .02, .062), douilles=(0, .02, .062)); return P, dict(bouche=(0, -.42, .062), ejection=(0, -.05, .08), viseur=(.004, 0, .172)), 'rifle', pv


# ================================================================== L'HORLOGER
def dentee(c, r, n, e, m, m2=None, trous=5):
    """roue dentée ajourée, axe x"""
    p = [];
    for i in range(n):
        for da, rr in ((-.30, .90), (-.16, 1.06), (.16, 1.06), (.30, .90)): a = (i + da) / n * TAU; p.append((math.cos(a) * r * rr, math.sin(a) * r * rr))
    o = prof(p, e, m); tr = []
    for i in range(trous):
        a = i / trous * TAU; tr.append(turn([(-.02, r * .21), (.02, r * .21)], m, 12, 'x', (0, math.cos(a) * r * .52, math.sin(a) * r * .52)))
    o = cut(o, *tr); g = [o, turn([(-e * .9, r * .16), (e * 1.3, r * .16), (e * 1.6, r * .10)], m2 or m, 12, 'x')]; return [moved(q, c) for q in g]


HE = [(.031, -.052, .062, .032, 16), (.031, -.0985, .0745, .0205, 11), (.031, -.020, .0975, .0175, 9)]
def horloger():
    L_, F_, C_, S_ = LAIT(), FERR(), CUIVRE(), SOMBRE()
    pl = [(.066, .030), (.070, .092), (.056, .108), (-.120, .108), (-.150, .092), (-.156, .040), (-.140, .016), (.050, .006)]
    c = [crosse_grip(NOYER()), prof(pl, .006, L_, -.020, b=.0014), prof([(.060, .010), (.060, .028), (-.146, .034), (-.140, .014)], .050, L_, b=.003), prof([(.058, .094), (.050, .108), (-.126, .108), (-.146, .096)], .050, L_, b=.003), prof([(.050, .024), (.050, .098), (-.140, .098), (-.140, .026)], .010, F_, -.012), prof([(.066, .030), (.070, .092), (.056, .092), (.052, .030)], .050, L_, b=.002), prof([(-.140, .030), (-.146, .096), (-.156, .092), (-.156, .040)], .050, L_, b=.002)]
    c += [guard(-.060, -.010, -.028, .006, L_, .012), trigger(-.033, .006, F_), prof([(-.176, .012), (-.268, .018), (-.268, .036), (-.176, .036)], .030, L_, b=.003), moved(grip(NOYER(), .080, .04, .032, .040, .010), (0, -.225, .004))]
    c += [prof([(.068, .034), (.078, .052), (.215, .052), (.225, .040), (.222, -.046), (.208, -.054), (.196, -.010), (.120, .014), (.070, .016)], .034, NOYER(), b=.007), prof([(.220, .046), (.232, .042), (.230, -.050), (.214, -.054)], .038, L_, b=.003)]
    # canon à ressort, bouche en pavillon
    c += [turn([(-.150, .0130), (-.300, .0110), (-.304, .0150), (-.330, .0150), (-.336, .0170), (-.352, .0210), (-.360, .0220), (-.360, .0190), (-.34, .0080), (-.30, .0070)], L_, 24, 'y', (0, 0, .066), cap=False), corde([(math.cos(a) * .0185, -.158 - a * .0062, .066 + math.sin(a) * .0185) for a in np.arange(0, TAU * 3.5, .35)], [.0026] * 63, F_, 7)]
    c += [turn([(y, .0205), (y - .004, .0225), (y - .010, .0225), (y - .014, .0205)], L_, 24, 'y', (0, 0, .066), cap=False) for y in (-.150, -.296)] + [corde([(s * .013, -.152, .094), (s * .013, -.300, .090)], [.0030, .0030], C_, 8) for s in (1, -1)]
    c += screws([(.050, .040), (.044, .100), (-.130, .100), (-.134, .024), (.030, .018), (-.060, .020)], C_, .0042, .0252)
    # pont du mécanisme, ressort spiral, gravures
    c += [turn([(.018, .007), (.024, .007), (.026, .005)], C_, 14, 'x', (0, y, z)) for _, y, z, _, _ in HE] + [corde([(.022, .024 + math.cos(a) * (.004 + a * .00095), .052 + math.sin(a) * (.004 + a * .00095)) for a in np.arange(0, TAU * 2.6, .3)], [.0010] * 55, F_, 5)]
    # cadran émaillé, face au joueur
    cy = .0785; cz = .0745; c += [turn([(.066, .026), (.0785, .030), (.0830, .030), (.0860, .0275), (.0835, .0262)], L_, 34, 'y', (0, 0, cz), cap=False), turn([(cy, .0265), (cy + .0004, .00001)], EMAIL(), 34, 'y', (0, 0, cz))]
    for i in range(12): a = i / 12 * TAU; c.append(box((.0022 if i % 3 else .0036, .0008, .0040 if i % 3 else .0066), (math.sin(a) * .0212, cy + .0008, cz + math.cos(a) * .0212), ENCRE(), (0, math.degrees(a), 0)))
    aig = [prof([(-.0010, -.006), (.0010, -.006), (.0014, .012), (.0032, .015), (0, .0225), (-.0032, .015), (-.0014, .012)], .0012, ENCRE(), 0, axis='y'), turn([(-.001, .0030), (.0022, .0024)], L_, 10, 'y')]; [moved(o, (0, cy + .0022, cz)) for o in aig]
    bal = [box((.0016, .0016, .030), (0, 0, -.015), L_), turn([(-.0016, .0075), (0, .0088), (.0016, .0075)], L_, 18, 'y', (0, 0, -.034))]; [moved(o, (.0225, .034, .092)) for o in bal]
    E = {f'eng{i + 1}': dentee((x, y, z), r, n, .0042, C_ if i == 1 else L_, F_) for i, (x, y, z, r, n) in enumerate(HE)}
    # clé papillon
    K = np.array(FM.HK); cle = [turn([(-.014, .0046), (.030, .0046), (.031, .0065), (.040, .0065)], F_, 12, 'x'), prof([(math.cos(a) * (.010 + .023 * abs(math.cos(a)) ** 1.0), math.sin(a) * (.0125 + .002 * abs(math.cos(a)))) for a in np.arange(0, TAU, .22)], .0056, L_, .046, b=.0014)]; cle[1] = cut(cle[1], *[turn([(.03, .0072), (.06, .0072)], L_, 14, 'x', (0, s * .0195, 0)) for s in (1, -1)]); cle += [boule((.046, s * .034, 0), .0042, L_, sub=2) for s in (1, -1)]; [moved(o, tuple(K)) for o in cle]
    # tambour de verre plein de balles
    T_ = np.array(FM.HT); tam = [turn([(-.030, .0300), (-.027, .0330), (-.022, .0330), (-.020, .0300)], L_, 28, 'y'), turn([(.020, .0300), (.022, .0330), (.027, .0330), (.030, .0300)], L_, 28, 'y'), turn([(-.034, .008), (.034, .008)], F_, 14, 'y')] + [turn([(-.018, .0052), (.004, .0052), (.012, .0032), (.017, .0010)], LAITON(), 10, 'y', (math.cos(a) * .0235, 0, math.sin(a) * .0235)) for a in np.radians(np.arange(0, 360, 36))] + [box((.003, .044, .0035), (math.cos(a) * .0308, 0, math.sin(a) * .0308), L_, (0, -math.degrees(a), 0)) for a in np.radians(np.arange(18, 378, 72))]; [moved(o, tuple(T_)) for o in tam]
    c += [prof([(-.060, .010), (-.110, .012), (-.106, -.018), (-.064, -.018)], .014, L_, b=.002)]
    # le coucou et son volet
    H = np.array(FM.HC); tr = [box((.034, .040, .030), (0, .020, .122), NOYER(), b=.002), prof([(.046, .136), (-.006, .136), (.020, .158)], .040, NOYER(), b=.002), box((.044, .056, .003), (0, .020, .137), L_)]; c += tr + [boule((s * .013, .041, .127), .0024, LAIT(), sub=1) for s in (1, -1)]
    vol = [box((.022, .003, .022), (0, .0425, .124), smart('m_volet', 0x1f5a46, 0x123a2c, vs=30, rough=.35, wear=.6, wc=0xc8a868), b=.001), boule((.006, .0455, .124), .0018, L_, sub=1)]
    jau = smart('m_coucou', 0xe8b020, 0xb87a0c, vs=40, rough=.4, wear=.5, wc=0xfff0c0); cou = [boule((0, .030, .122), .0085, jau, (1, 1.25, 1), 2), boule((0, .038, .1305), .0062, jau, sub=2), cone((0, .043, .1300), (0, 1, -.1), .010, .0028, smart('m_bec', 0xd84a10, rough=.35), 8), prof([(.022, .122), (.008, .134), (.010, .124)], .004, jau), corde([(0, .012, .118), (0, .028, .119)], [.0022, .0022], F_, 6)] + [boule((s * .0048, .0415, .1325), .0016, PUP(), sub=1) for s in (1, -1)] + [boule((s * .0075, .029, .122), .006, smart('m_aile', 0xb04818, 0x7a2a0c, vs=60, rough=.45), (.4, 1.2, .8), 2) for s in (1, -1)]
    P = dict(corps=c, balancier=bal, cle=cle, tambour=tam, volet=vol, coucou=cou, aiguille=aig, **E); pv = {f'eng{i + 1}': h[:3] for i, h in enumerate(HE)}; pv.update(balancier=(.0225, .034, .092), cle=tuple(K), tambour=tuple(T_), volet=(0, .0425, .1125), coucou=(0, .030, .122), aiguille=(0, cy + .0022, cz)); return P, dict(bouche=(0, -.365, .066), ejection=(.03, -.09, .1), viseur=(0, 0, .172)), 'rifle', pv


# ================================================================== LE CYCLOPE
def cyclope():
    C_, L_, V_, S_ = CUIVRE(), LAIT(), VEINE(), FERR(); O = np.array(FM.CO); r = .046
    c = [crosse_grip(CUIR()), prof([(.060, .006), (.066, .050), (.040, .070), (-.060, .062), (-.074, .040), (-.070, .010), (-.050, .002), (.050, .000)], .046, C_, b=.006), guard(-.060, -.010, -.028, .004, L_, .012), trigger(-.033, .004, S_)]
    # orbite : anneau de scaphandre, griffes, boulons
    def an(y0, R0, e, m, n=30): return turn([(y0 - e, R0), (y0 - e, R0 + .007), (y0 - e * .5, R0 + .010), (y0 + e * .5, R0 + .010), (y0 + e, R0 + .007), (y0 + e, R0)], m, n, 'y', (0, 0, O[2]), cap=False)
    c += [an(O[1] - .020, .045, .0075, L_), an(O[1] + .026, .042, .006, C_)] + rivets([(math.cos(a) * .054, O[1] - .020, O[2] + math.sin(a) * .054) for a in np.radians(np.arange(0, 360, 30))], .0040, C_, (1, 1, 1)) + [corde([(math.cos(a) * .053, O[1] - .018, O[2] + math.sin(a) * .053), (math.cos(a) * .060, O[1] + .004, O[2] + math.sin(a) * .060), (math.cos(a) * .050, O[1] + .028, O[2] + math.sin(a) * .050)], [.0055, .0048, .0055], L_, 10, sub=3) for a in np.radians([200, 340, 270, 160, 20])]
    # canon-lentille : cône nervuré, verre
    c += [turn([(O[1] - .026, .046), (O[1] - .044, .040), (O[1] - .100, .030), (O[1] - .170, .024), (O[1] - .176, .0290), (O[1] - .194, .0310), (O[1] - .200, .0290), (O[1] - .200, .0225), (O[1] - .15, .0200), (O[1] - .05, .034)], C_, 32, 'y', (0, 0, O[2]), cap=False)] + [corde([(math.cos(a) * .044, O[1] - .034, O[2] + math.sin(a) * .044), (math.cos(a) * .034, O[1] - .085, O[2] + math.sin(a) * .034), (math.cos(a) * .0255, O[1] - .170, O[2] + math.sin(a) * .0255)], [.0034, .0028, .0022], L_, 7, sub=4) for a in np.radians(np.arange(0, 360, 45))] + [turn([(O[1] - .190, .0225), (O[1] - .196, .013), (O[1] - .198, .00001)], smart('m_lent', 0xff5a30, rough=.05, emit=0xd02808), 24, 'y', (0, 0, O[2]))]
    c += [prof([(-.080, .030), (-.080, .008), (-.250, .016), (-.270, .026), (-.262, .046), (-.200, .032)], .040, CUIR(), b=.008), box((.044, .012, .030), (0, -.100, .020), L_, b=.003), box((.044, .012, .026), (0, -.240, .028), L_, b=.003)]
    # nerf optique et muscles : de l'arrière de l'œil jusqu'à la poignée
    for i, (x, z) in enumerate(((0, .0), (.012, .010), (-.012, .008), (.010, -.010), (-.010, -.012))): c.append(corde([(x * .8, O[1] + .040, O[2] + z * .8), (x * 1.6, O[1] + .075, O[2] + z * 1.2 + .010), (x * 1.8, -.045, .078 + z), (x * 1.3, .0, .060 + z * .6)], [.0065 if i == 0 else .0045] * 4, GUEULE() if i % 2 == 0 else V_, 10, 1, .0008, sub=5))
    for s in (1, -1):
        for k in range(3): c.append(corde([(s * .020, .030 - k * .02, .062), (s * (.034 + .004 * k), .010 - k * .03, .074 + .006 * k), (s * .036, -.060 - k * .014, .070 - k * .014), (s * .040, O[1] + .034, .068 - k * .018)], [.0030, .0034, .0030, .0024], V_, 8, sub=5))
    # crosse en os et jauge de fatigue
    c += [corde([(0, .058, .034), (0, .10, .040), (0, .16, .030), (0, .215, .012)], [.015, .012, .012, .016], OSM(), 14, 1.1, .0010, sub=4), prof([(.205, .044), (.222, .042), (.226, -.052), (.206, -.050)], .036, CUIR(), b=.006), an(.075, .016, .005, L_) if False else turn([(.060, .0165), (.066, .0185), (.078, .0185), (.084, .0165)], L_, 20, 'y', (0, 0, .036), cap=False)]
    c += [turn([(0, .0115), (.003, .0130), (.010, .0130), (.012, .0110)], L_, 20, 'y', (.0, .030, .094)), turn([(.0118, .0108), (.0120, .00001)], EMAIL(), 20, 'y', (0, .030, .094)), box((.008, .008, .020), (0, .036, .076), L_)] + [prof([(-.0010, -.002), (.0010, -.002), (0, .0088)], .0010, ENCRE(), 0, axis='y')]; moved(c[-1], (0, .0430, .094)); aig = [c.pop()]
    c += [prof([(O[1] - .024, .126), (O[1] - .012, .126), (O[1] - .018, .142)], .004, L_), prof([(.024, .108), (.034, .108), (.032, .124), (.026, .124)], .022, L_)]; c[-1] = cut(c[-1], box((.006, .03, .012), (0, .029, .122), L_))
    oe = lambda f: oeil(O, r, (0, -1, 0), smart('m_iris_c' + f, 0x30c8c0 if f == 'n' else 0xc06018, 0x106070 if f == 'n' else 0x6a2008, vs=130, rough=.05), False, smart('m_scl' + f, 0xf0e8dc if f == 'n' else 0xe0b8a0, 0xd8a090 if f == 'n' else 0xb04838, vs=26, rough=.07, rv=.02)) + veinules(O, r, (0, -1, 0), 9 if f == 'n' else 16, V_, .0009 if f == 'n' else .0014) + [corde([O + (0, r * .92, 0), O + (.002, r + .012, .002), O + (.006, r + .026, -.006)], [.010, .0065, .003], GUEULE(), 10, 1, .001, sub=3)]
    PA = smart('m_paup', 0xa86048, 0x6a3024, vs=30, rough=.34, dirt=.4, dc=0x2a0a0a, grain=.0008, gs=300, dents=.0008, ds=80, aod=.02); ph = [calotte(O, r + .0042, PA, 0, 60, 'z', .003, 32, 9), corde([O + (math.cos(a) * (r + .003) * math.sin(1.047), math.sin(a) * (r + .003) * math.sin(1.047), (r + .003) * math.cos(1.047)) for a in np.linspace(math.pi * 1.02, TAU * .99, 18)], [.0028] * 18, PA, 7)]
    ph += [cone(O + (math.cos(a) * (r + .004) * .866, math.sin(a) * (r + .004) * .866, (r + .004) * .5), (math.cos(a), math.sin(a), .3), .014, .0009, ENCRE(), 5, (0, 0, .004)) for a in np.linspace(math.pi * 1.12, TAU * .94, 13)]
    pb = [calotte(O, r + .0036, PA, 180, 128, 'z', .003, 32, 8)]
    return dict(corps=c, oeil=oe('v'), oeil2=oe('n'), pauph=ph, paupb=pb, aiguille=aig), dict(bouche=(0, -.355, float(O[2])), ejection=(.03, -.1, .1), viseur=(0, 0, .1425)), 'rifle', dict(oeil=tuple(O), oeil2=tuple(O), pauph=tuple(O), paupb=tuple(O), aiguille=(0, .043, .094))


# ================================================================== LA RUCHE
def hexa(c, r, L, m, ep=.0022, ax='y'):
    p = [(math.cos(a) * r, math.sin(a) * r) for a in np.radians(np.arange(30, 390, 60))]; q = [(math.cos(a) * (r - ep), math.sin(a) * (r - ep)) for a in np.radians(np.arange(30, 390, 60))]; V_, F = [], []
    for y, P in ((0, p), (L, p), (L, q), (0, q)): V_ += [(c[0] + a, c[1] + y, c[2] + b) for a, b in P]
    for i in range(6):
        j = (i + 1) % 6
        for k in range(3): F.append((k * 6 + i, k * 6 + j, k * 6 + 6 + j, k * 6 + 6 + i))
        F.append((18 + i, 18 + j, j, i))
    o = mesh_obj('hex', V_, F, [m], smooth=False); return o


def guepe(p, m1, m2, ma, s=1.):
    p = np.array(p, float); o = [boule(p, .0062 * s, m1, (1, 1.2, 1), 2), boule(p + (0, -.0095 * s, .001), .0046 * s, m2, sub=2), corde([p + (0, .006 * s, 0), p + (0, .013 * s, -.001), p + (0, .022 * s, -.003), p + (0, .030 * s, -.007)], [.002 * s, .0064 * s, .0058 * s, .0006 * s], m1, 10, sub=3)]
    o += [turn([(y - .0016, .0067), (y + .0016, .0067)], m2, 12, 'y', (0, 0, 0), cap=False) for y in ()] + [corde([p + (sx * .003, -.002, -.002), p + (sx * .011, -.004 + k * .006, .001), p + (sx * .015, -.006 + k * .008, -.008)], [.0009, .0008, .0004], m2, 5) for sx in (1, -1) for k in range(3)]
    for k in range(3): a = p + (0, (.0115 + k * .0055) * s, -.0012 - k * .0012); o.append(turn([(-.0011, (.0063, .0062, .0050)[k] * s * 1.05), (.0011, (.0063, .0060, .0046)[k] * s * 1.05)], m2, 12, 'y', tuple(a), cap=False))
    for sx in (1, -1): q = mesh_obj('aile', [tuple(p + v) for v in ((sx * .002, 0, .005), (sx * .013, .004, .014), (sx * .016, .013, .013), (sx * .010, .017, .009), (sx * .003, .008, .006))], [(0, 1, 2, 3, 4)] , [ma]); o.append(q)
    return o


def ruche():
    B_, W_, L_, C1, C2, P_ = FERR(), NOYER(), LAIT(), CIRE(), CIRE2(), PAILLE()
    c = [crosse_grip(W_), guard(-.060, -.010, -.028, .004, L_, .012), trigger(-.033, .004, B_)]
    # caisse de ruche ouverte sur le dessus : planches à queue d'aronde, cadres
    for s in (1, -1): c += [box((.006, .150, .034), (s * .039, 0, .024), W_, b=.0012), box((.006, .150, .034), (s * .039, 0, .061), W_, b=.0012), box((.006, .150, .026), (s * .039, 0, .0935), W_, b=.0012), box((.003, .036, .020), (s * .0425, -.010, .061), L_, b=.0008)]
    c += [box((.082, .006, .100), (0, .072, .057), W_, b=.0012), box((.082, .006, .100), (0, -.072, .057), W_, b=.0012), box((.080, .146, .006), (0, 0, .010), W_, b=.0012)] + [box((.009, .010, .013), (s * .038, y, z), L_, b=.001) for s in (1, -1) for y in (.070, -.070) for z in (.016, .056, .098)]
    c += [box((.004, .110, .066), (x, 0, .058), C2) for x in (-.027, -.0135, .027)] + [box((.007, .120, .005), (x, 0, .094), W_) for x in (-.027, -.0135, .027)]
    c += [hexa((x * .0098 + (k % 2) * .0049, .0756, .030 + k * .0085), .0055, .003, C1, .0012) for x in range(-3, 4) for k in range(7)] + [turn([(.0752, .0040), (.0768, .0001)], MIEL(), 6, 'y', (x * .0098 + (k % 2) * .0049, 0, .030 + k * .0085), a0=.5236) for x in range(-3, 4) for k in range(7) if (x * 5 + k * 3) % 4 == 0]
    # canon : sept alvéoles de cire cerclées de paille tressée
    for i in range(7):
        a = math.radians(60 * (i - 1)); x, z = (0, 0) if i == 0 else (math.cos(a) * .0245, math.sin(a) * .0245); c += [hexa((x, -.330, .058 + z), .0145, .255, C1 if i % 2 else C2, .0026), turn([(-.255, .0112), (-.2552, .00001)], MIEL() if i in (0, 2, 5) else PUP(), 6, 'y', (x, 0, .058 + z), a0=.5236)]
    for y in (-.092, -.150, -.300):
        for k in range(3): c.append(corde([(math.cos(a) * (.0425 + .0012 * math.sin(a * 24 + k)), y - k * .0072, .058 + math.sin(a) * (.0425 + .0012 * math.sin(a * 24 + k))) for a in np.linspace(0, TAU, 61)], [.0042] * 61, P_, 7, cap=False))
    c += [prof([(-.170, .016), (-.280, .018), (-.288, .004), (-.280, -.014), (-.180, -.018), (-.166, -.004)], .042, W_, b=.009)] + slots(4, -.192, -.024, .000, (.003, .012, .014), .0215, L_)
    # coulures de miel
    for x, y, z, l in ((.041, -.03, .108, .040), (.0425, .02, .080, .028), (.012, -.331, .048, .030), (-.022, -.331, .040, .034), (.030, -.331, .066, .022), (.0435, -.055, .045, .030)): c += [corde([(x, y, z), (x * 1.02, y - .001, z - l * .5), (x * 1.02, y, z - l)], [.0042, .0024, .0040], MIEL(), 8, sub=4)]
    c += [prof([(.074, .046), (.084, .058), (.230, .050), (.240, .036), (.238, -.052), (.224, -.060), (.208, -.014), (.130, .012), (.076, .012)], .036, W_, b=.008), prof([(.236, .044), (.248, .040), (.246, -.058), (.230, -.060)], .040, L_, b=.003), prof([(-.318, .104), (-.306, .104), (-.312, .134)], .004, L_)]
    cv = [box((.092, .156, .007), (0, -.004, .1115), W_, b=.002), box((.096, .160, .003), (0, -.004, .1160), smart('m_zinc', 0x8a9298, 0x5a6268, vs=30, rough=.4, metal=.9, wear=.5, dirt=.5, grain=.0002), b=.001), corde([(-.016, -.045, .118), (-.014, -.045, .132), (.014, -.045, .132), (.016, -.045, .118)], [.0030] * 4, L_, 8, sub=3)] + rivets([(sx * .040, y, .1180) for sx in (1, -1) for y in (.060, .02, -.03, -.070)], .0028, L_) + [box((.022, .010, .004), (sx * .026, .074, .110), L_) for sx in (1, -1)]
    cv += [prof([(.016, .118), (.028, .118), (.026, .1345), (.018, .1345)], .024, L_)]; cv[-1] = cut(cv[-1], box((.007, .03, .013), (0, .022, .1335), L_))
    def cadre(plein):
        k = np.array([0, 0, .058]); o = [box((.008, .124, .006), k + (0, 0, .036), W_, b=.001), box((.007, .112, .005), k + (0, 0, -.034), W_, b=.001)] + [box((.007, .005, .066), k + (0, s * .054, 0), W_, b=.001) for s in (1, -1)] + [box((.0025, .104, .062), k, C2)]; n = 0
        for i in range(10):
            for j in range(7):
                y, z = -.046 + i * .0102, -.026 + j * .0088 + (i % 2) * .0044
                for s in (1, -1):
                    pl = plein and (i * 7 + j * 3) % 5 != 0 or (not plein and (i * 5 + j * 3) % 11 == 0); q = turn([(.0012 * s, .0055), (.0046 * s, .0055), (.0046 * s, .0043), (.0012 * s, .0043)] if not pl else [(.0012 * s, .0055), (.0042 * s, .0055), (.0050 * s, .0030), (.0050 * s, .00001)], MIEL() if pl else C1, 6, 'x', (k[0], k[1] + y, k[2] + z), cap=False); o.append(q)
        o += [box((.010, .012, .008), k + (0, s * .058, .036), L_, b=.001) for s in (1, -1)] + [corde([k + (.004, y, -.034), k + (.004, y, -.048)], [.0030, .0024], MIEL(), 7) for y in ((-.03, .01, .035) if plein else ())]; return o
    m1, m2, ma = smart('m_gjaune', 0xf0b010, 0xc07808, vs=60, rough=.35), smart('m_gnoir', 0x120c08, rough=.3), smart('m_gaile', 0xd8c8a0, 0xa89868, vs=60, rough=.25)
    g1 = guepe((.022, -.030, .1245), m1, m2, ma, 1.); g2 = guepe((0, 0, 0), m1, m2, ma, 1.); [moved(o, (.0465, -.030, .074), (0, 90, 0)) for o in g2]
    dec = [moved(o, (.045, .040, .040), (0, 90, 160)) for o in guepe((0, 0, 0), m1, m2, ma, .9)] + guepe((-.015, -.27, .1085), m1, m2, ma, .9); c += dec
    return dict(corps=c, couvercle=cv, cadre=cadre(False), cadre2=cadre(True), guepe1=g1, guepe2=g2), dict(bouche=(0, -.345, .058), ejection=(.03, -.05, .1), viseur=(0, 0, .1315)), 'rifle', dict(couvercle=tuple(FM.RC), cadre=tuple(FM.RK), cadre2=tuple(FM.RK), guepe1=(.022, -.030, .1245), guepe2=(.0465, -.030, .074))


# ================================================================== LA MAIN DE GLOIRE
def gloire():
    S_, B_, L_, O_, C_ = PEAU(), BANDE(), LAIT(), OSM(), CIRE()
    # manche : os gravé, bagues, bandelettes ; paume desséchée, tendons
    c = [corde([(0, .038, -.105), (0, .022, -.060), (0, .004, -.010), (0, -.012, .030)], [.019, .015, .0155, .018], O_, 16, 1.05, .0012, sub=4), boule((0, .042, -.112), .021, L_, (1, 1.1, .7), 3)] + [turn([(-.005, .0185), (-.004, .0215), (.004, .0215), (.005, .0185)], L_, 22, 'z', p, cap=False) for p in ((0, .026, -.072), (0, -.006, .014))]
    c += [corde([(0, -.010, .024), (.001, -.022, .055), (0, -.036, .085), (0, -.052, .120), (0, -.064, .150), (-.002, -.070, .170)], [.0185, .0190, .0240, .0330, .0360, .0300], S_, 22, .55, .0020, 34, sub=4)]
    c += [corde([(x * .5, -.012, .045), (x * .8, -.030, .095), (x, -.056, .150)], [.0030, .0026, .0034], S_, 7, sub=4) for x in (-.024, -.010, .006, .020)] + [boule((d[0][0], d[0][1] + .006, d[0][2]), .0115, S_, (1, 1, .9), 2) for d in FM.DOIGTS[1:]] + [corde([(.016, -.030, .080), (.026, -.044, .104), (.030, -.050, .118)], [.014, .013, .0115], S_, 12, 1, .0014, sub=3)]
    for i in range(7):
        z = .028 + i * .0085; y = np.interp(z, [.024, .055, .085], [-.010, -.022, -.036]); r = np.interp(z, [.02, .06, .09], [.0205, .0205, .026]); ti = .004 * math.sin(i * 2.1); c.append(corde([(math.cos(a) * (r + .0010 * math.sin(a * 5 + i)), y + math.sin(a) * r * .68, z + ti * math.cos(a) + .002 * math.sin(a * 2)) for a in np.linspace(0, TAU, 30)], [.0050] * 30, B_, 6, .42, cap=False))
    c += [corde([(.022, -.012, .050), (.034, .004, .030), (.036, .010, -.010), (.042, .006, -.040)], [.0046, .0042, .0040, .0026], B_, 6, .3, sub=5), corde([(-.020, -.010, .040), (-.030, .010, .020), (-.028, .016, -.014)], [.0044, .0040, .0020], B_, 6, .3, sub=5)]
    c += [turn([(-.0040, .0022), (-.0040, .0135), (-.0015, .0150), (.0015, .0150), (.0040, .0135), (.0040, .0022)], L_, 20, 'y', (0, .016 - .038, .128), cap=False)] if False else []
    c += oeil((0, -.034, .134), .0110, (0, 1, .25), smart('m_iris_g', 0x60e890, 0x108040, vs=130, rough=.06), True) + [corde([(math.cos(a) * .0135, -.031 + .003 * math.cos(a * 2), .134 + math.sin(a) * .0100) for a in np.linspace(0, TAU, 25)], [.0030] * 25, S_, 8, cap=False)]                       # un œil dans la paume regarde le joueur
    P, pv = {}, {}
    for i, d in enumerate(FM.DOIGTS):
        a, b, e = [np.array(x) for x in d]; m = (a + b) / 2; r = (.0098, .0088, .0092, .0088, .0076)[i]; ax = nz_(e - b); o = [corde([a - (b - a) * .15, m, b, (b + e) / 2, e], [r * 1.05, r * .86, r * .98, r * .78, r * .62], S_, 14, 1, .0014, 60, sub=4), boule(b, r * 1.04, S_, (1, 1, .9), 2), corde([e - ax * .010 + (0, -.0045, 0), e + (0, -.006, .001), e + ax * .008 + (0, -.0035, 0)], [.0030, .0040, .0012], O_, 8, .5, sub=3)]
        o += [corde([e - ax * .004, e + ax * .001, e + ax * .004], [r * .70, r * .80, r * .5], C_, 12, 1, .0008, sub=2), corde([e, e + ax * .010], [.0011, .0009], ENCRE(), 6)] + [corde([e + np.array([math.cos(q) * r * .62, math.sin(q) * r * .62, 0]), e + np.array([math.cos(q) * r * .82, math.sin(q) * r * .82, 0]) - ax * l * .5, e + np.array([math.cos(q) * r * .86, math.sin(q) * r * .86, 0]) - ax * l], [.0018, .0014, .0022], C_, 7, sub=3) for q, l in ((.4, .018), (2.0, .026), (3.6, .014), (5.1, .022))]
        P[f'doigt{i}'] = o; pv[f'doigt{i}'] = tuple(a); f = e + ax * .008; P[f'flamme{i}'] = [corde([f, f + (0, 0, .007), f + (0, 0, .018), f + (0, 0, .030), f + (0, 0, .040)], [.0022, .0058, .0062, .0034, .0003], FLAM(), 10, sub=3)]; pv[f'flamme{i}'] = tuple(f)
    # briquet tempête : charnière en GB
    g = np.array(FM.GB); AC = ACIER(); bq = [box((.030, .013, .038), g + (-.015, 0, -.020), AC, b=.003), box((.024, .009, .012), g + (-.015, 0, .004), smart('m_chem', 0x9aa0a6, 0x6a7076, vs=60, rough=.35, metal=1.), b=.001), turn([(-.0035, .0052), (.0035, .0052)], LAIT(), 14, 'y', tuple(g + (-.006, 0, .009))), crown(tuple(g + (-.015, .0066, -.018)), Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0))), None, .016, LAIT(), .0012), corde([g + (-.018, 0, .010), g + (-.018, 0, .018), g + (-.018, 0, .030), g + (-.018, 0, .042)], [.002, .0052, .0042, .0003], FLAM(), 9, sub=3)] + [box((.002, .0092, .0022), g + (-.022 + k * .0045, 0, .006), ENCRE()) for k in range(3)]
    cap = [box((.030, .013, .018), g + (-.015, 0, .0085), AC, b=.003)]; cap[0] = cut(cap[0], box((.026, .0098, .018), g + (-.015, 0, .0055), AC)); cap.append(turn([(-.0065, .0022), (.0065, .0022)], AC, 10, 'y', tuple(g)))
    P.update(corps=c, briquet=bq, capot=cap); pv.update(briquet=tuple(g), capot=tuple(g)); return P, dict(bouche=(0, -.13, .22), ejection=(0, -.1, .2), viseur=(0, 0, .30)), 'pistol', pv


# ================================================================== LA VEUVE
def veuve():
    L_, R_, C_, S_, N_, A_ = LAQUE(), SANGR(), CHIT(), SOIE(), NOIR(), ACIER()
    c = [crosse_grip(L_, h=.096, a=.36, w=.030, d=.046, top=.006), prof([(.300, .058), (.290, .068), (.150, .062), (.120, .046), (.060, .040), (.040, .034), (-.440, .036), (-.462, .026), (-.448, .010), (-.140, .000), (.010, .000), (.060, .006), (.110, .002), (.200, -.030), (.285, -.060), (.300, -.054)], .042, L_, b=.007), prof([(.298, .058), (.312, .056), (.314, -.056), (.300, -.060)], .043, R_, b=.004), prof([(.140, .066), (.150, .080), (.262, .080), (.270, .068)], .034, L_, b=.006)]
    c += [turn([(.070, .0150), (.064, .0180), (-.150, .0180), (-.158, .0150), (-.700, .0108), (-.702, .0160), (-.712, .0175), (-.775, .0185), (-.784, .0165), (-.784, .0068), (-.75, .0064)], N_, 24, 'y', (0, 0, .054), cap=False)] + [box((.041, .0085, .009), (0, -.722 - i * .017, .054), PUP()) for i in range(4)] + [turn([(y, .0140), (y - .003, .0165), (y - .010, .0165), (y - .013, .0140)], R_, 20, 'y', (0, 0, .054), cap=False) for y in (-.170, -.450)]
    c += [box((.021, .100, .013), (0, -.020, .0705), PUP(), b=.001), guard(-.066, -.010, -.030, .002, N_, .011), trigger(-.036, .002, R_), box((.028, .070, .018), (0, -.090, -.002), N_, b=.003)]
    # sabliers rouges incrustés
    def sablier(p, n, s):
        n = nz_(n); u = nz_(np.cross(n, [0, 1, 0]) if abs(n[1]) < .9 else [1, 0, 0]); M = Matrix(np.stack([np.cross(n, u) * -1, u, n], 1).tolist()).to_4x4(); o = prof([(-1, 1), (1, 1), (.16, 0), (1, -1), (-1, -1), (-.16, 0)], .0012, R_, 0, axis='z'); o.data.transform(Matrix.Translation(Vector(p)) @ M @ Matrix.Diagonal((s * .62, s, 1, 1))); return o
    c += [sablier((s * .0214, .215, .010), (s, 0, 0), .024) for s in (1, -1)] + [sablier((s * .0214, -.350, .020), (s, 0, 0), .010) for s in (1, -1)]
    # lunette : tube cerclé de rouge, œilleton, tourelles, pare-soleil
    y, z = -.020, .124; c += [box((.024, .018, .030), (0, y + d, .090), L_, b=.003) for d in (-.050, .046)] + [turn([(y + d - .010, .0190), (y + d - .010, .0215), (y + d + .010, .0215), (y + d + .010, .0190)], R_, 26, 'y', (0, 0, z), cap=False) for d in (-.050, .046)]
    c += [turn([(y - .215, .0265), (y - .212, .0290), (y - .120, .0290), (y - .090, .0175), (y + .080, .0175), (y + .096, .0225), (y + .140, .0225), (y + .146, .0205), (y + .140, .0185), (y + .12, .0180)], L_, 30, 'y', (0, 0, z), cap=False), turn([(y - .214, .0265), (y - .18, .0255)], PUP(), 26, 'y', (0, 0, z), cap=False), turn([(y - .178, .0256), (y - .184, .014), (y - .186, .00001)], smart('m_lentr', 0xff1828, rough=.05, emit=0xa00810), 26, 'y', (0, 0, z)), turn([(y + .128, .0182), (y + .132, .010), (y + .133, .00001)], smart('m_ocul', 0x200408, 0x400810, rough=.04, metal=.3), 26, 'y', (0, 0, z))]
    c += [turn([(.016, .0110), (.032, .0110), (.035, .0095)], R_, 18, 'z', (0, y, z)), turn([(.016, .0110), (.030, .0110), (.033, .0095)], L_, 18, 'x', (0, y, z))] + [box((.0016, .0016, .014), (math.cos(a) * .0112, y + math.sin(a) * .0112, z + .025), N_) for a in np.radians(np.arange(0, 360, 30))]
    # soie : fils tendus entre lunette, canon et fût, toile
    for a, b in (((.006, -.215, .096), (.008, -.420, .066)), ((-.006, -.190, .096), (-.006, -.330, .066)), ((.020, -.230, .120), (.010, -.500, .062)), ((0, -.232, .098), (0, -.300, .068))): a, b = np.array(a), np.array(b); c.append(corde([a, (a + b) / 2 - (0, 0, .006), b], [.0007] * 3, S_, 4, sub=4))
    for k in range(5): c.append(corde([(math.cos(a) * (.0155 + .0006 * math.sin(a * 5 + k)), -.310 - k * .0034 + .004 * math.cos(a + k), .054 + math.sin(a) * .0155) for a in np.linspace(0, TAU, 22)], [.0011] * 22, S_, 4, cap=False))
    # l'araignée : céphalothorax sur la culasse, yeux rouges, pattes fixes sur le fût
    c += [bosse(.0215, C_, (1.0, 1.25, .62), .08, 3, 2, 3)]; moved(c[-1], (0, .044, .056)); ye = smart('m_oeilr', 0xff2020, rough=.1, emit=0xe01018); c += [boule((x, .068 + abs(x) * -.3, z_), r, ye, sub=2) for x, z_, r in ((.005, .066, .0030), (-.005, .066, .0030), (.011, .063, .0022), (-.011, .063, .0022), (.004, .0585, .0018), (-.004, .0585, .0018))]
    for s in (1, -1):
        for yb, yt, h in ((-.060, -.180, .030), (-.075, -.235, .026)): c.append(corde([(s * .020, .030, .048), (s * .046, yb * .4, .070), (s * .046, yb - .05, .060), (s * .026, yt, .034), (s * .018, yt - .012, .018)], [.0040, .0046, .0036, .0026, .0008], C_, 9, 1, .0004, sub=5))
    P, pv = {}, {}
    for i, J in enumerate(FM.VP):
        for k in range(3):
            a, b = np.array(J[k], float), np.array(J[k + 1], float); r = (.0056, .0044, .0030)[k]; q = [corde([a, a + (b - a) * .25, a + (b - a) * .8, b], [r * .8, r * 1.1, r * .72, r * .55 if k < 2 else .0006], C_, 10, 1, .0004, sub=3), boule(a, r * 1.05, C_, sub=2)]; d = nz_(b - a); u = nz_(np.cross(d, [.3, .2, 1])); w = np.cross(d, u)
            q += [turn([(-.0012, r * 1.16), (.0012, r * 1.16)], R_, 10, 'y', (0, 0, 0), cap=False)]; q[-1].data.transform(Matrix.Translation(Vector(a + (b - a) * .55)) @ Matrix(np.stack([u, d, w], 1).tolist()).to_4x4()); q += [cone(a + (b - a) * t + (u * math.cos(h) + w * math.sin(h)) * r * .8, u * math.cos(h) + w * math.sin(h) + d * .6, .0065, .0005, C_, 4) for t in (.3, .45, .7, .85) for h in (0.4, 2.5, 4.6)]
            P[f'patte{i}_{k}'] = q; pv[f'patte{i}_{k}'] = tuple(a)
    ab = [bosse(.034, C_, (1., 1.28, .95), .05, 2, 5, 4)]; moved(ab[0], (0, .108, .058)); ab += [sablier((0, .112, .0905), (0, .10, 1), .013), corde([(0, .066, .056), (0, .080, .057)], [.006, .009], C_, 10), cone((0, .148, .050), (0, 1, -.2), .010, .005, C_, 8)] + [cone((math.cos(a) * .030, .108 + math.sin(a) * .036, .068), (math.cos(a), math.sin(a), .7), .007, .0005, C_, 4) for a in np.arange(0, 6.2, .4)]
    cu = [turn([(.060, .0100), (.056, .0125), (-.030, .0125), (-.034, .0100)], A_, 20, 'y', (0, 0, .054)), turn([(.060, .0085), (.072, .0060), (.074, .0001)], R_, 14, 'y', (0, 0, .054)), corde([(.008, .022, .054), (.026, .022, .050), (.040, .022, .044), (.050, .022, .042)], [.0050, .0040, .0038, .0036], A_, 10, sub=3), boule((.054, .022, .041), .0090, R_, sub=3)] + [box((.026, .003, .003), (0, -.02 + k * .01, .0665), N_) for k in range(4)]
    v = np.array(FM.VC); co = [turn([(-.052, .0008), (-.044, .0042), (-.030, .0056), (-.026, .0064)], R_, 14, 'y', tuple(v)), turn([(-.026, .0070), (-.020, .0096), (.030, .0098), (.031, .0084), (.034, .0084), (.035, .0098), (.039, .0098)], LAIT(), 16, 'y', tuple(v))] + [corde([(v[0] + math.cos(a) * .0104, v[1] - .016 + a * .0021 + .004 * math.sin(a * 1.7), v[2] + math.sin(a) * .0104) for a in np.arange(0, 18, .5)], [.0011] * 36, S_, 4)]
    P.update(corps=c, abdomen=ab, culasse=cu, cocon=co); pv.update(abdomen=(0, .072, .056), culasse=(0, 0, .054), cocon=tuple(v)); return P, dict(bouche=(0, -.79, .054), ejection=(.02, -.02, .075), viseur=(0, 0, z)), 'rifle', pv


ALL_M = dict(murene=murene, kraken=kraken, horloger=horloger, cyclope=cyclope, ruche=ruche, gloire=gloire, veuve=veuve)
if __name__ == '__main__':
    for k in sys.argv[1:]:
        WP.ALL[k] = ALL_M[k]; WP.run(k, 1024)
