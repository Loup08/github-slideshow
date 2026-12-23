"""DOUBLE JEU — le Cabinet de curiosités : six armes originales (trois créatures, trois objets impossibles).
usage : curiosites.py <nom>…            cuisson et export
        curiosites.py vue <nom> [t]     aperçu rapide sans cuisson (rechargement figé à l'instant t)"""
from maudites import *
import maudites as MA, fpcurio as FC
R5 = np.random.default_rng(11)

# ------------------------------------------------------------------ matières
CRAP = lambda: smart('c_crap', 0x5c7a24, 0x2a3a10, vs=42, rough=.28, rv=.10, dirt=.45, dc=0x141c08, grain=.0009, gs=260, dents=.0011, ds=75, wear=.45, wc=0xb0b050, wr=.2, wsize=.003, aod=.03)
CRAPV = lambda: smart('c_crapv', 0xd8c878, 0xb08c40, vs=40, rough=.26, dirt=.4, dc=0x4a4010, grain=.0006, gs=300, aod=.03)
VERRUE = lambda: smart('c_verrue', 0x8c9a34, 0x5c5a18, vs=60, rough=.22, wear=.6, wc=0xe0d070, wsize=.002, aod=.012)
BAMB = lambda: smart('c_bambou', 0xc0a050, 0x8a7a30, vs=14, rough=.32, dirt=.5, dc=0x3a2c10, grain=.0002, gs=500, stretch=(5, .5, 5), wear=.4, wc=0xe8d490, aod=.03)
CHAN = lambda: smart('c_chanvre', 0xb09a68, 0x7c6640, vs=60, rough=.85, dirt=.6, dc=0x2c2010, grain=.0010, gs=900, aod=.015)
LOTUS = lambda: smart('c_lotus', 0xf4a8c0, 0xe05a90, vs=30, rough=.35, dirt=.2, dc=0xa02060, aod=.02)
FEUIL = lambda: smart('c_feuille', 0x3c7a30, 0x5c9a3c, vs=40, rough=.4, dirt=.4, dc=0x12300c, grain=.0004, gs=300, aod=.02)
PUST = lambda: smart('c_pust', 0xb0ff30, rough=.2, emit=0x9cff20)
LUCI = lambda: smart('c_luci', 0xe8ff50, rough=.2, emit=0xd8ff30)
LIEGE = lambda: smart('c_liege', 0xc09060, 0x8a5c34, vs=80, rough=.8, grain=.0008, gs=600, dirt=.4, aod=.02)
VIT = lambda: smart('c_vitre', 0xc8dcd0, rough=.05)
NACRE = lambda: smart('c_nacre', 0x9c1434, 0x4c0618, vs=14, rough=.12, rv=.06, metal=.25, wear=.35, wc=0xf0a0a8, wsize=.0012, dirt=.3, dc=0x18020a, bevel=.0014, aod=.03)
DORE = lambda: smart('c_dore', 0xe8b040, 0xc08020, vs=30, rough=.22, rv=.08, metal=1., wear=.5, wc=0xfff0b0, wsize=.0014, dirt=.7, dc=0x3a1c08, bevel=.001, aod=.02)
IVOI = lambda: smart('c_ivoire', 0xf4ecd8, 0xe0cda0, vs=40, rough=.2, dirt=.4, dc=0x8a6a3a, bevel=.0008, aod=.012)
EBEN = lambda: smart('c_ebene', 0x17100e, 0x2a1a14, vs=20, rough=.2, rv=.08, wear=.5, wc=0x6a4a38, wsize=.0014, dirt=.2, stretch=(6, .7, 6), bevel=.0014, aod=.03)
TOILE = lambda: smart('c_toile', 0x7a1020, 0x46060e, vs=50, rough=.7, dirt=.5, dc=0x140206, grain=.0004, gs=900, wear=.6, wc=0xd8a040, wm=.8, wsize=.0016, aod=.02)
VELO = lambda: smart('c_velours', 0xa80c1c, 0x5c0410, vs=60, rough=.75, dirt=.6, dc=0x200206, grain=.0003, gs=1200, aod=.025)
LEVRE = lambda: smart('c_levre', 0xd80c28, 0xa00418, vs=40, rough=.09, rv=.03, dirt=.3, dc=0x40020a, grain=.00025, gs=300, stretch=(3, 1, .4), aod=.012)
LANGU = lambda: smart('c_langue', 0xe06a74, 0xb03a48, vs=50, rough=.2, dirt=.4, dc=0x5a1018, grain=.0006, gs=500, aod=.015)
VIOL = lambda: smart('c_violon', 0x8c3a10, 0x4a1604, vs=8, rough=.14, rv=.06, wear=.5, wc=0xd89040, wsize=.0016, dirt=.5, dc=0x1c0802, bevel=.0014, stretch=(5, .6, 5), aod=.03)
AMPO = lambda: smart('c_ampoule', 0xffd890, rough=.2, emit=0xffc060)
NARV = lambda: smart('c_narval', 0x6e8494, 0x2c3a48, vs=70, rough=.2, rv=.08, dirt=.3, dc=0x101820, grain=.0003, gs=260, wear=.3, wc=0xb0c4cc, wr=.2, wsize=.003, aod=.03)
NARVV = lambda: smart('c_narvalv', 0xdce4e4, 0x9cacb4, vs=60, rough=.22, dirt=.35, dc=0x38444c, grain=.0003, gs=260, aod=.03)
DEFE = lambda: smart('c_defense', 0xf0e6cc, 0xc4ae80, vs=26, rough=.26, dirt=.85, dc=0x5a4424, grain=.0002, gs=500, stretch=(2, .5, 2), aod=.010)
GIVRE = lambda: smart('c_givre', 0xc8ecff, 0x78c0f0, vs=60, rough=.08, rv=.05, dirt=.2, dc=0x2060a0, bevel=.0006, aod=.015)
GLACE = lambda: smart('c_glace', 0x90e8ff, rough=.1, emit=0x60d0ff)
CORD = lambda: smart('c_cordage', 0xc8b48c, 0x94805a, vs=70, rough=.8, dirt=.6, dc=0x342814, grain=.0010, gs=900, aod=.012)
SABL = lambda: smart('c_sable', 0xf0c050, 0xd09028, vs=90, rough=.7, grain=.0010, gs=900, metal=.2, dirt=.25, dc=0x9a5c10, aod=.02)
SABLL = lambda: smart('c_sablel', 0xffc850, rough=.4, emit=0xffb430)
LAPIS = lambda: smart('c_lapis', 0x1c3c9c, 0x0c1a50, vs=60, rough=.16, wear=.3, wc=0xe0b050, wm=1., wsize=.0010, dirt=.2, aod=.02)
ACAJ = lambda: smart('c_acajou', 0x7a2c14, 0x3a0e06, vs=9, rough=.16, rv=.06, wear=.55, wc=0xc07040, wsize=.0018, dirt=.45, dc=0x140402, bevel=.0016, stretch=(5, .6, 5), aod=.03)
PAVI = lambda: smart('c_pavillon', 0x0e5a58, 0x06302e, vs=20, rough=.16, rv=.06, metal=.35, wear=.7, wc=0xf0c860, wm=1., wsize=.0014, dirt=.4, dc=0x021412, aod=.03)
PAVO = lambda: smart('c_pavo', 0xe8b850, 0xb07820, vs=20, rough=.18, metal=1., dirt=.6, dc=0x3a1c06, aod=.05)
VINY = lambda: smart('c_vinyle', 0x0a0a0c, 0x141418, vs=30, rough=.18, rv=.05, aod=.01)
FEUTR = lambda: smart('c_feutre', 0x1c5a34, 0x124024, vs=60, rough=.9, grain=.0006, gs=1200, aod=.015)
NUIT = lambda: smart('c_nuit', 0x101a4c, 0x080c28, vs=20, rough=.10, rv=.04, dirt=.1, aod=.02)
CUIRB = lambda: smart('c_cuirb', 0x1c2440, 0x101428, vs=20, rough=.5, wear=.6, wc=0x6a7aa0, wr=.4, dirt=.4, dc=0x080a14, grain=.0005, gs=600, bevel=.0014, aod=.03)
ETOI = lambda: smart('c_etoile', 0xffb050, rough=.3, emit=0xffa030)
ASTR = lambda c, i: smart('c_astre%d' % i, c, rough=.3, emit=c)
ROCH = lambda: smart('c_roche', 0x241428, 0x100814, vs=40, rough=.5, wear=.7, wc=0x8a5ac0, wr=.3, wsize=.002, grain=.0006, gs=300, aod=.02)


# ------------------------------------------------------------------ formes
def corde(J, rr, m, *a, **k):
    # une tige parallèle au repère « haut » serait dégénérée : on change de repère
    d = np.diff(np.array(J, float), axis=0); d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)
    if 'up' not in k and len(a) < 6 and abs(d[0, 2]) > .985: k['up'] = (1, 0, 0) if abs(d[:, 0]).max() < .9 else (0, 1, 0)
    return MA.corde(J, rr, m, *a, **k)


def demi(R, m, haut=True, seg=18, bruit=0., fr=60., creux=.0):
    """demi-coque (tête ou mâchoire) : R = [(y, demi-largeur, hauteur, z de la commissure)…]"""
    s = 1 if haut else -1; RG = []
    for y, w, h, z in R:
        ring = []
        for a in np.linspace(0, math.pi, seg):
            p = np.array([math.cos(a) * w, y, z + s * math.sin(a) ** .8 * h])
            if bruit: p = p + np.array([math.cos(a), 0, s * math.sin(a)]) * bruit * noise.fractal(Vector(p * fr), 1., 2., 3)
            ring.append(Vector(p))
        ring += [Vector((-w * .86 + 1.72 * w * k / 6, y, z + s * creux * h * math.sin(math.pi * k / 6))) for k in range(1, 6)]; RG.append(ring if haut else ring[::-1])
    return loft(RG, m, capt=True, capb=True)


def oval(c, a, b, r, m, n=36, seg=9, a0=0., a1=None, f=lambda t: 1., dy=lambda t: 0., axe='y'):
    """bourrelet le long d'une ellipse dans le plan xz (axe y)"""
    a1 = TAU if a1 is None else a1; T = np.linspace(a0, a1, n); return corde([(c[0] + math.cos(t) * a, c[1] + dy(t), c[2] + math.sin(t) * b) for t in T], [r * f(t) for t in T], m, seg, cap=a1 - a0 < 6.2)


def spirale(c, r0, r1, tours, a0, ep, m, x=0., n=60, seg=12):
    """volute dans le plan yz"""
    A = np.linspace(0, tours * TAU, n); return corde([(x, c[0] + math.cos(a0 + a) * (r0 + (r1 - r0) * a / A[-1]), c[1] + math.sin(a0 + a) * (r0 + (r1 - r0) * a / A[-1])) for a in A], [ep * (1 - .45 * a / A[-1]) for a in A], m, seg, up=(1, 0, 0))


def oriente(o, p, d, s=1., up=(0, 0, 1)):
    """pose un objet construit le long de +z au point p, axe vers d"""
    d = nz_(d); u = np.cross(up, d); u = nz_(u if np.linalg.norm(u) > .01 else np.cross((1, 0, 0), d)); M = Matrix(np.stack([u, np.cross(d, u), d], 1).tolist()).to_4x4(); o.data.transform(Matrix.Translation(Vector(p)) @ M @ Matrix.Scale(s, 4)); return o


def prisme(L, r, m, n=6, pointe=.35):
    """cristal : prisme à pointe, le long de z, base en 0"""
    o = turn([(0, r * .75), (L * .15, r), (L * (1 - pointe), r * .92), (L, .0002)], m, n, 'z', (0, 0, 0)); return o


def cristaux(p, d, n, L, r, m, ouv=.6):
    o = []
    for i in range(n):
        e = np.array(R5.normal(size=3)) * ouv * (i > 0); k = 1 if i == 0 else R5.uniform(.4, .8); o.append(oriente(prisme(L * k, r * (.6 + .4 * k), m), np.array(p) + np.array(R5.normal(size=3)) * r * .5, nz_(d) + e))
    return o


def flat(o, c, s): o.data.transform(Matrix.Translation(Vector(c)) @ Matrix.Diagonal((*s, 1)) @ Matrix.Translation(-Vector(c))); return o


# ================================================================== LE CRAPAUD
def crapaud():
    S_, V_, B_, L_, K_ = CRAP(), CRAPV(), BAMB(), LAIT(), CHAN(); Y = np.array(FC.CY)
    jy, jr = [.098, .080, .050, .010, -.035, -.080, -.112], [.012, .036, .053, .061, .060, .054, .046]; jz = [.066, .068, .074, .079, .081, .080, .078]
    c = [corde([(0, y, z) for y, z in zip(jy, jz)], jr, S_, 26, .84, .0030, 34, sub=4), corde([(0, y, z - .018) for y, z in zip(jy[1:], jz[1:])], np.array(jr[1:]) * .80, V_, 20, .72, .0016, 40, sub=3)]
    ry_ = lambda y: float(np.interp(-y, [-q for q in jy], jr)); zz = lambda y: float(np.interp(-y, [-q for q in jy], jz))
    # tête : crâne plat, narines, arcades, bouche immense
    c += [demi([(-.082, .050, .044, .076), (-.110, .0535, .043, .078), (-.140, .0525, .038, .079), (-.168, .047, .031, .080), (-.192, .036, .022, .081), (-.207, .022, .012, .081), (-.213, .008, .004, .081)], S_, True, 22, .0022, 45, .25)]
    c += [corde([(s * .047, -.088, .108), (s * .040, -.106, .112), (s * .030, -.108, .112), (s * .018, -.120, .112)], [.003, .0085, .0080, .003], S_, 9, sub=4) for s in (1, -1)] + [corde([(s * .020, -.150, .104), (s * .017, -.172, .101), (s * .013, -.190, .096)], [.002, .0042, .002], S_, 8, sub=3) for s in (1, -1)] + [boule((s * .010, -.200, .094), .0030, PUP(), (1, 1, .7), 1) for s in (1, -1)] + [boule((s * .010, -.198, .0935), .0052, S_, (1, 1.2, .9), 2) for s in (1, -1)]
    c += [corde([(s * .0535, -.105, .078), (s * .053, -.140, .079), (s * .046, -.172, .080), (s * .034, -.196, .081), (s * .014, -.211, .081)], [.0022, .0034, .0034, .0030, .0026], V_, 8, sub=3) for s in (1, -1)]
    # verrues : grosses glandes derrière les yeux, semis sur le dos
    vr = VERRUE(); c += [boule((s * .043, -.070 + i * .017, .107 - i * .002), .0105 - i * .002, vr, (.8, 1.3, .8), 2) for s in (1, -1) for i in range(3)]
    for i in range(74):
        y = R5.uniform(-.105, .078); a = R5.uniform(.05, math.pi - .05) if i % 4 else R5.uniform(-.3, .3) + (math.pi if i % 8 else 0); r = ry_(y); q = R5.uniform(.0018, .0050); c.append(boule((math.cos(a) * r * .985, y, zz(y) + math.sin(a) * r * .84), q, vr if i % 3 else S_, (1, 1, .9), 2))
    # pattes arrière repliées, pattes avant serrées sur le bambou
    for s in (1, -1):
        c += [corde([(s * .040, .062, .070), (s * .078, .046, .080), (s * .094, .000, .070), (s * .088, -.036, .054)], [.020, .024, .019, .012], S_, 14, .9, .0016, sub=4), corde([(s * .088, -.036, .054), (s * .084, .004, .036), (s * .070, .046, .024)], [.012, .013, .009], S_, 12, 1, .0014, sub=4), corde([(s * .070, .046, .024), (s * .062, .012, .012), (s * .050, -.012, .012)], [.009, .0075, .0065], S_, 10, 1, .0008, sub=3), boule((s * .070, .047, .024), .0100, S_, sub=2), boule((s * .0885, -.037, .054), .0128, S_, sub=2), boule((s * .040, .064, .070), .0210, S_, sub=2)]
        for k in range(4): e = np.array([s * (.060 - k * .016), -.050 + abs(k - 1.4) * .008, .006 + (.012 if k == 3 else 0)]); c += [corde([(s * .050, -.010, .012), (np.array([s * .050, -.010, .016]) + e) / 2, e], [.0050, .0036, .0026], S_, 8, sub=3), boule(e, .0046, V_, (1, 1, .7), 2)]
        c += [corde([(s * .044, -.080, .062), (s * .074, -.070, .046), (s * .066, -.104, .022), (s * .036, -.138, .014)], [.016, .0125, .0095, .0070], S_, 13, 1, .0014, sub=4)]
        for k in range(4): a = -.9 + k * .62; e = np.array([s * (.0195 * math.cos(a * .5) + .002), -.140 - .014 * math.sin(a) - k * .006, -.006 + (k % 2) * .008]); c += [corde([(s * .036, -.138, .014), (s * .031, -.143 - k * .005, .010), e], [.0055, .0038, .0026], S_, 8, sub=3), boule(e, .0046, V_, (.8, 1, 1), 2)]
        for i in range(12): k = R5.uniform(0, 1); c.append(boule((s * (.080 + .016 * math.sin(k * 3)), .046 - .08 * k, .088 - .022 * k), R5.uniform(.0015, .0034), vr, sub=1))
    # monture : bambou noué, poignée, crosse, nénuphar
    c += [turn([(.066, .0150), (.066, .0180), (-.254, .0172), (-.262, .0160), (-.262, .0125), (-.24, .0120)], B_, 18, 'y', (0, 0, .002), cap=False)] + [turn([(y - .005, .0176), (y - .002, .0196), (y + .002, .0196), (y + .005, .0176)], B_, 18, 'y', (0, 0, .002), cap=False) for y in (.020, -.095, -.215)] + [corde([(math.cos(a) * .0190, y0 - a * .0009, .002 + math.sin(a) * .0190) for a in np.arange(0, TAU * n, .35)], [.0021] * len(np.arange(0, TAU * n, .35)), K_, 6) for y0, n in ((-.176, 5), (-.232, 3), (.052, 5))]
    c += [crosse_grip(NOYER()), guard(-.060, -.010, -.030, -.004, L_, .012), trigger(-.033, -.004, L_), corde([(0, .058, .004), (0, .110, .010), (0, .170, .000), (0, .226, -.018)], [.0165, .0150, .0150, .0165], B_, 16, 1, .0003, sub=4)] + [boule((0, y, z), .0172, B_, (1, .35, 1), 2) for y, z in ((.112, .010), (.170, .000))] + [prof([(.218, .030), (.232, .028), (.238, -.062), (.222, -.066)], .036, NOYER(), b=.005)] + [corde([(math.cos(a) * .0178, .196 + a * .0009, -.008 + math.sin(a) * .0178) for a in np.arange(0, TAU * 5, .35)], [.0020] * len(np.arange(0, TAU * 5, .35)), K_, 6)]
    f = np.array([-.004, .150, .024]); c += [flat(turn([(-.0012, .0360), (.0012, .0370), (.0016, .0300), (0, .0002)], FEUIL(), 26, 'z', tuple(f)), f, (1, 1.05, 1))]
    for k, (n, r, h) in enumerate(((9, .024, .15), (8, .019, .55), (6, .013, 1.1))):
        for i in range(n):
            a = (i + k * .5) / n * TAU; d = np.array([math.cos(a), math.sin(a), h]); b = f + (0, 0, .003 + k * .002); e = b + nz_(d) * r; p = corde([b, (b + e) / 2 - (0, 0, .002), e], [.0022, .0062 - k * .0010, .0008], LOTUS(), 8, .30, sub=3, up=(0, 0, 1)); c.append(p)
    c += [boule(f + (0, 0, .010), .0050, smart('c_pistil', 0xf0c030, 0xd09010, vs=90, rough=.5, grain=.0008, gs=900), sub=2)]
    # pièces mobiles
    mach = [demi([(-.090, .049, .026, .077), (-.112, .0525, .027, .078), (-.142, .0515, .025, .078), (-.170, .046, .021, .079), (-.193, .035, .015, .080), (-.207, .021, .009, .080), (-.212, .008, .004, .080)], V_, False, 20, .0012, 50, .25), corde([(0, -.095, .080), (0, -.150, .080), (0, -.200, .081)], [.036, .040, .014], GUEULE(), 14, .10, sub=3)] + [corde([(s * .0525, -.108, .078), (s * .052, -.142, .0785), (s * .045, -.172, .0795), (s * .033, -.196, .0805), (s * .013, -.2105, .0805)], [.0022, .0032, .0032, .0028, .0024], S_, 8, sub=3) for s in (1, -1)]
    lang = [corde([(0, -.060, .082), (0, -.120, .083), (0, -.160, .083), (0, -.186, .084), (0, -.198, .084)], [.010, .010, .0105, .0120, .0060], LANGU(), 12, .5, .0008, sub=4)]
    go = [boule((0, -.142, .054), .030, V_, (1.18, 1.25, .78), 3)]
    ir = smart('c_iris_c', 0xf0b020, 0x8a3c04, vs=170, rough=.05); yx, pa = [], []
    for s in (1, -1):
        e = Y + (s * .0335, 0, 0); d = nz_((s * .86, -.40, .22)); u = nz_(np.cross(d, [0, 0, 1.])); w = np.cross(u, d); r = .0178; M = Matrix(np.stack([u, d, w], 1).tolist()).to_4x4(); yx.append(boule(e, r, ir, sub=3)); q = turn([(0., r * .52), (r * .16, r * .36), (r * .22, .00001)], PUP(), 22, 'y', (0, 0, 0)); q.data.transform(Matrix.Translation(Vector(e + d * r * .86)) @ M @ Matrix.Diagonal((1.25, 1, .52, 1))); yx.append(q); yx.append(boule(e - (0, 0, .012), .0150, S_, sub=2))
        pa.append(calotte(e, r + .0022, S_, 0, 84, 'z', .0018, 26, 9)); pa.append(corde([e + (math.cos(a) * (r + .0020), math.sin(a) * (r + .0020), .0022) for a in np.linspace(0, TAU, 28)], [.0017] * 28, V_, 6, cap=False))
    J = np.array(FC.CL); boc = [turn([(.036, .0265), (.036, .0315), (.041, .0320), (.046, .0320), (.046, .0265)], L_, 26, 'z', tuple(J), cap=False), turn([(-.044, .0001), (-.044, .0290), (-.038, .0318), (-.034, .0305), (-.036, .0001)], LIEGE(), 26, 'z', tuple(J)), corde([J + (math.cos(a) * .0300, math.sin(a) * .0300, .034 + .0008 * math.sin(a * 9)) for a in np.linspace(0, TAU * 2, 60)], [.0014] * 60, K_, 5, cap=False)]
    boc += [prof([(-.016, -.012), (.016, -.012), (.016, .012), (-.016, .012)], .0008, BANDE(), 0, axis='x')]; boc[-1].data.transform(Matrix.Translation(Vector(J + (.0312, 0, -.004)))); vb = [turn([(-.040, .0290), (-.030, .0305), (.028, .0305), (.036, .0285)], VIT(), 26, 'z', tuple(J), cap=False)]
    lu = []
    for i in range(7): p = J + np.array([math.cos(i * 2.4) * .015, math.sin(i * 2.4) * .013, -.024 + i * .007]); lu += [boule(p, .0046, LUCI(), (1, 1.5, 1), 2), boule(p + (0, -.0065, .001), .0030, smart('c_lucin', 0x20140c, rough=.3), sub=1)] + [flat(boule(p + (s * .004, -.001, .004), .0040, smart('c_ailel', 0xe8e0c0, rough=.3), sub=1), p + (s * .004, -.001, .004), (1.2, 1.4, .18)) for s in (1, -1)]
    P, pv = {}, {}
    for i, (y, a) in enumerate(((.052, 1.05), (.032, 1.92), (.006, 1.16), (-.020, 1.86), (-.046, 1.40))):
        r = ry_(y); p = np.array([math.cos(a) * r * 1.0, y, zz(y) + math.sin(a) * r * .84]); c.append(boule(p - (0, 0, .003), .0118, S_, sub=2)); P[f'pust{i}'] = [boule(p + (0, 0, .002), .0092, PUST(), (1, 1, .9), 2)]; pv[f'pust{i}'] = tuple(p)
    P.update(corps=c, machoire=mach, langue=lang, gorge=go, yeux=yx, paup=pa, bocal=boc, vitre_b=vb, lucioles=lu); pv.update(machoire=tuple(FC.CJ), gorge=(0, -.142, .062), yeux=tuple(Y), paup=tuple(Y), bocal=tuple(J), vitre_b=tuple(J), lucioles=tuple(J))
    return P, dict(bouche=(0, -.225, .080), ejection=(.03, -.05, .1), viseur=(0, 0, .1475)), 'rifle', pv, ('bocal', 'vitre_b', 'lucioles', 'langue')


# ================================================================== LA DIVA
def diva():
    N_, D_, I_, E_, T_, L_ = NACRE(), DORE(), IVOI(), EBEN(), TOILE(), LEVRE(); G_ = GUEULE(); O_ = VIOL(); yl, zl = -.262, .074
    dem = lambda y0, y1, w, h, zc, m, b=.006: prof([(y0, zc - h / 2), (y1, zc - h / 2), (y1, zc + h / 2), (y0, zc + h / 2)], w, m, b=b)
    # caisse arrière : laque grenat, filets d'or, clavier d'ivoire côté joueur, boutons de nacre
    c = [dem(-.052, .052, .088, .108, .068, N_, .010), dem(-.060, -.050, .098, .118, .068, D_, .004), dem(.048, .056, .072, .092, .068, D_, .003), box((.050, .106, .050), (0, -.105, .066), PUP())]
    c += [prof([(-.046, .034), (.046, .034), (.046, .106), (-.046, .106)], .004, E_, .044, b=.001), prof([(-.049, .030), (.049, .030), (.049, .034), (-.049, .034)], .007, D_, .045, b=.001), prof([(-.049, .106), (.049, .106), (.049, .110), (-.049, .110)], .007, D_, .045, b=.001)]
    t0, t1 = [], []
    for i in range(9):
        y = .0405 - i * .0101; (t0 if i % 2 else t1).append(box((.0072, .0090, .062), (.0482, y, .068), I_, b=.0009))
        if i < 8 and i % 7 not in (2, 6): (t1 if i % 2 else t0).append(box((.0070, .0056, .036), (.0536, y - .005, .081), E_, b=.0010))
    c += [turn([(-.0475, .0001), (-.0475, .0030), (-.044, .0036)], I_, 10, 'x', (0, .036 - i * .012, .040 + j * .013 + (i % 2) * .006)) for i in range(7) for j in range(5)]
    # dessus : grille d'or en rinceaux et rampe d'ampoules
    c += [dem(-.044, .044, .064, .004, .1235, E_, .001)] + [spirale((y, 0), .0135, .002, 1.6, a, .0017, D_, 0, 34, 7) for y, a in ()]
    for k, (x, y, s) in enumerate(((.016, .020, 1), (-.016, .020, -1), (.016, -.020, -1), (-.016, -.020, 1))): A = np.linspace(0, 3.2 * math.pi, 40); c.append(corde([(x + math.cos(s * a + k) * (.0145 - .0011 * a), y + math.sin(s * a + k) * (.0145 - .0011 * a), .1262) for a in A], [.0020 - .0001 * a for a in A], D_, 7))
    c += [corde([(-.030, -.042, .126), (-.031, .0, .1265), (-.030, .042, .126), (.0, .0425, .1265), (.030, .042, .126), (.031, 0, .1265), (.030, -.042, .126), (0, -.0425, .1265), (-.030, -.042, .126)], [.0022] * 9, D_, 7, sub=2)]
    P, pv = {}, {}
    for i in range(6): x = -.030 + i * .012; c += [turn([(.114, .0050), (.118, .0058), (.122, .0046)], D_, 12, 'z', (x, .0515, 0))]; P[f'amp{i}'] = [boule((x, .0515, .1262), .0050, AMPO(), (1, 1, 1.15), 2)]; pv[f'amp{i}'] = (x, .0515, .124)
    # poignée, sous-garde, crosse en volute de violon
    c += [crosse_grip(E_), prof([(.044, .020), (.050, .006), (-.050, .004), (-.054, .018)], .044, D_, b=.003), guard(-.060, -.010, -.030, .004, D_, .012), trigger(-.033, .004, D_)]
    c += [corde([(0, .050, .050), (0, .085, .056), (0, .130, .046), (0, .175, .022), (0, .200, -.010)], [.022, .0170, .0150, .0150, .0165], O_, 18, 1.25, .0002, sub=4), spirale((.200, -.034), .030, .005, 1.75, math.pi / 2, .0125, O_, 0, 60, 14)] + [spirale((.200, -.034), .030, .006, 1.7, math.pi / 2, .0036, D_, s * .0118, 54, 7) for s in (1, -1)] + [boule((s * .011, .200, -.034), .0060, D_, sub=2) for s in (1, -1)]
    for i, y in enumerate((.098, .120, .142)): c += [turn([(-.030 if i % 2 else -.012, .0026), (.012 if i % 2 else .030, .0026)], E_, 10, 'x', (0, y, .050 - i * .007)), flat(boule(((-1 if i % 2 else 1) * .034, y, .050 - i * .007), .0085, E_, sub=2), ((-1 if i % 2 else 1) * .034, y, .050 - i * .007), (1, .42, .9))]
    c += [corde([(x, .046, .092), (x * .8, .100, .080), (x * .6, .165, .050)], [.0006] * 3, I_, 4, sub=4) for x in (-.008, 0, .008)]
    # soufflet : sept plis de toile à coins dorés
    for i in range(FC.DF):
        y = -.0725 - i * .0158; r = math.sqrt(2); o = turn([(y + .0165, .0400 * r), (y + .0060, .0450 * r), (y, .0485 * r), (y - .0060, .0450 * r), (y - .0165, .0400 * r)], T_, 4, 'y', (0, 0, 0), cap=False, a0=math.pi / 4); o.data.transform(Matrix.Translation((0, 0, .068)) @ Matrix.Diagonal((.90, 1, 1.10, 1))); mod(o, 'SOLIDIFY', thickness=.0016)
        P[f'pli{i}'] = [o] + [box((.0085, .0075, .0085), (sx * .0425, y, .068 + sz * .0520), D_, b=.0012) for sx in (1, -1) for sz in (1, -1)]; pv[f'pli{i}'] = (0, y, .068)
    # avant : petite scène de théâtre
    y0, y1 = -.186, -.232; a = [dem(y1, y0, .096, .118, .068, N_, .008), dem(y0 - .004, y0 + .004, .102, .124, .068, D_, .003), box((.046, .060, .046), (0, -.160, .066), PUP())]
    a += [prof([(y1 - .004, .010), (y1 + .004, .010), (y1 + .004, .020), (y1 - .004, .020)], .098, D_, b=.002)] + [turn([(.008, .0080), (.012, .0070), (.110, .0062), (.114, .0080), (.120, .0085)], D_, 14, 'z', (s * .0455, y1 - .003, 0)) for s in (1, -1)] + [corde([(s * .0455 + .0072 * math.cos(q), y1 - .003 + .0072 * math.sin(q), .014 + q * .0046) for q in np.arange(0, 21, .4)], [.0014] * 53, D_, 5) for s in (1, -1)]
    a += [corde([(math.cos(q) * .0455, y1 - .003, .118 + math.sin(q) * .020) for q in np.linspace(0, math.pi, 22)], [.0065] * 22, D_, 10), prof([(-.0455 * math.cos(q), .118 + math.sin(q) * .020) for q in np.linspace(0, math.pi, 16)], .010, N_, y1 + .001, axis='y')]
    a += [spirale((0, 0), .010, .002, 1.4, 0, .0022, D_, 0, 26, 7) for _ in ()] + [oriente(corde([(math.cos(q) * (.011 - .0011 * q) * s, 0, math.sin(q) * (.011 - .0011 * q)) for q in np.linspace(0, 8, 30)], np.linspace(.0024, .0010, 30), D_, 7), (s * .020, y1 - .007, .126), (0, 0, 1)) for s in (1, -1)] + [boule((0, y1 - .008, .1335), .0056, L_, sub=2)]
    # fond de gorge, rideaux de velours, embrasses
    a += [flat(turn([(y1 - .0035, .044), (y1 - .0030, .0001)], PUP(), 30, 'y', (0, 0, zl)), (0, 0, zl), (1, 1, .92)), flat(turn([(y1 - .004, .038), (y1 - .012, .034), (y1 - .006, .012), (y1 - .0045, .0001)], G_, 28, 'y', (0, 0, zl), cap=False), (0, 0, zl), (1, 1, .82))]
    for s in (1, -1):
        for i in range(6): x = s * (.0425 - i * .0058); a.append(corde([(x, y1 - .006, .119), (x + s * i * .0010, y1 - .009, .098), (s * (.0415 - i * .0016), y1 - .010, .070), (s * (.0425 - i * .0034), y1 - .009, .044), (x + s * .001, y1 - .008, .022)], [.0040, .0043, .0036, .0044, .0050], VELO(), 8, sub=4))
        a.append(corde([(s * .046, y1 - .004, .074), (s * .040, y1 - .015, .070), (s * .031, y1 - .010, .074)], [.0022] * 3, D_, 7, sub=4)); a.append(boule((s * .040, y1 - .015, .064), .0040, D_, (1, 1, 1.6), 2))
    for i in range(8): x = -.0368 + i * .0105; a.append(corde([(x - .0055, y1 - .010, .1185), (x, y1 - .013, .1105), (x + .0055, y1 - .010, .1185)], [.0050, .0060, .0050], VELO(), 8, sub=3))
    # garde-main de bois et lyre de visée
    a += [prof([(-.186, .010), (-.186, -.010), (-.200, -.018), (-.248, -.016), (-.256, -.004), (-.250, .010)], .040, O_, b=.007), prof([(-.180, .012), (-.180, -.010), (-.186, -.012), (-.186, .012)], .044, D_, b=.002)]
    a += [corde([(s * .0015, y1, .138), (s * .0085, y1, .142), (s * .0095, y1, .150), (s * .0060, y1, .157), (s * .0095, y1, .162)], [.0017, .0019, .0017, .0014, .0018], D_, 7, sub=4) for s in (1, -1)] + [corde([(x, y1, .140), (x, y1, .157)], [.0006, .0006], I_, 5) for x in (-.003, 0, .003)] + [box((.014, .0020, .0020), (0, y1, .1575), D_)]
    c += [prof([(.036, .125), (.044, .125), (.043, .1565), (.038, .1565)], .020, D_, b=.001)]; c[-1] = cut(c[-1], box((.0075, .03, .014), (0, .04, .1540), D_))
    # la bouche : lèvres laquées, dents, gencives, langue, luette
    H = np.array(FC.DL); arc = lambda t, a_=.0330: (math.cos(t) * a_, yl - .010 * math.sin(t) ** 2 * 1.0, 0)
    T = np.linspace(0, math.pi, 25); lh = [corde([(math.cos(t) * .0335, yl - .012 * math.sin(t), zl + .0215 * math.sin(t) - .0060 * math.exp(-((t - math.pi / 2) / .20) ** 2)) for t in T], [.0032 + .0062 * math.sin(t) ** .7 - .0014 * math.exp(-((t - math.pi / 2) / .16) ** 2) for t in T], L_, 14, sub=2)]
    lh += [corde([(math.cos(t) * .0290, yl - .004 * math.sin(t), zl + .0190 * math.sin(t)) for t in T], [.0052] * 25, G_, 9)] + [box((.0066 if i in (3, 4) else .0056, .0040, .0120 if i in (3, 4) else .0098), (x, yl - .001 + abs(x) * .25, zl + .0060 + .0100 * math.sqrt(max(0, 1 - (x / .029) ** 2))), IVOI(), (0, 0, 0), .0012) for i, x in enumerate(np.linspace(-.0225, .0225, 8))]
    lb = [corde([(math.cos(t) * .0335, yl - .014 * math.sin(t), zl - .0205 * math.sin(t)) for t in T], [.0032 + .0078 * math.sin(t) ** .8 for t in T], L_, 14, sub=2), corde([(math.cos(t) * .0290, yl - .004 * math.sin(t), zl - .0185 * math.sin(t)) for t in T], [.0052] * 25, G_, 9)] + [box((.0052, .0038, .0084), (x, yl - .000 + abs(x) * .25, zl - .0070 - .0090 * math.sqrt(max(0, 1 - (x / .029) ** 2))), IVOI(), (0, 0, 0), .0011) for x in np.linspace(-.0215, .0215, 8)] + [corde([(0, yl + .024, zl - .012), (0, yl + .012, zl - .008), (0, yl, zl - .010), (0, yl - .006, zl - .0145)], [.012, .0165, .0150, .0060], LANGU(), 14, .42, .0005, sub=4), boule((.0165, yl - .0125, zl - .0385), .0020, PUP(), sub=1)]
    lu = [corde([(0, yl + .022, zl + .024), (0, yl + .021, zl + .012), (0, yl + .020, zl + .006)], [.0055, .0028, .0042], LANGU(), 10, sub=3)]
    P.update(corps=c, avant=a, levh=lh, levb=lb, luette=lu, touches0=t0, touches1=t1); pv.update(avant=tuple(FC.DA), levh=(0, yl + .012, zl), levb=(0, yl + .012, zl), luette=(0, yl + .022, zl + .024), touches0=(.048, 0, .068), touches1=(.048, 0, .068))
    return P, dict(bouche=(0, -.285, zl), ejection=(.03, -.05, .1), viseur=(0, 0, .1520)), 'rifle', pv, tuple(f'pli{i}' for i in range(FC.DF))


# ================================================================== LE NARVAL
def narval():
    S_, V_, L_, O_, K_, C_ = NARV(), NARVV(), LAIT(), OSM(), CORD(), CUIR(); B = np.array(FC.NB); D_ = DEFE()
    y = [.205, .160, .110, .050, -.010, -.070, -.120, -.155, -.176, -.186]; r = [.0125, .0195, .0290, .0390, .0440, .0445, .0415, .0350, .0245, .0110]; z = [.036, .043, .050, .055, .058, .060, .062, .062, .060, .058]
    c = [corde([(0, a, b) for a, b in zip(y, z)], r, S_, 28, 1., .0010, 30, sub=4), corde([(0, a, b - .0065) for a, b in zip(y[1:-1], z[1:-1])], np.array(r[1:-1]) * .93, V_, 24, 1., .0008, 40, sub=4)]
    # front bombé, sourire, évent, crête dorsale, cicatrices, mouchetures
    c += [boule((0, -.150, .074), .0290, S_, (1.02, .95, .86), 3)] + [corde([(s * .0385, -.112, .050), (s * .0370, -.140, .0445), (s * .0275, -.164, .0445), (s * .0120, -.180, .0485)], [.0004, .0016, .0016, .0008], PUP(), 6, sub=4) for s in (1, -1)] + [corde([(0, .100, .083), (0, .050, .0965), (0, .000, .1045), (0, -.040, .1055)], [.001, .0042, .0040, .001], S_, 8, 1.2, .0008, sub=4)]
    for i in range(110):
        yy = R5.uniform(-.165, .175); a = R5.uniform(-.1, math.pi + .1); rr = float(np.interp(-yy, [-q for q in y], r)); q = R5.uniform(.0014, .0044); p = np.array([math.cos(a) * rr, yy, float(np.interp(-yy, [-q_ for q_ in y], z)) + math.sin(a) * rr]); n = np.array([math.cos(a), 0, math.sin(a)]); o = turn([(-.0006, q), (.0004, q * .8), (.0005, .0001)], smart('c_tache', 0x1c2832, 0x101820, vs=60, rough=.25), 9, 'z'); c.append(flat(oriente(o, p, n), p, (1, R5.uniform(1, 1.9), 1)))
    for s, pts in ((1, ((.0400, -.080, .078), (.0415, -.050, .070), (.0420, -.015, .066))), (1, ((.0370, -.090, .086), (.0385, -.060, .082), (.0400, -.030, .080))), (-1, ((-.0400, .0, .075), (-.0400, .040, .070)))): c.append(corde(pts, [.0005, .0012, .0005][:len(pts)], V_, 5, sub=4))
    # yeux (paupières mobiles), harnais de laiton et de corde, os gravé
    e = np.array([.0385, -.128, .0660]); pa = []
    for s in (1, -1): q = e * (s, 1, 1); c += oeil(q, .0080, (s, -.22, .10), smart('c_iris_n', 0x385468, 0x101820, vs=120, rough=.05), False, smart('c_scl_n', 0x182028, rough=.06)) + [oval((0, 0, 0), .0092, .0078, .0018, V_, 22, 7)]; c[-1].data.transform(Matrix.Translation(Vector(q + (s * .0022, 0, 0))) @ Matrix.Rotation(math.pi / 2, 4, 'Z')); pa.append(calotte(q, .0092, S_, 0, 86, 'z', .0010, 18, 7))
    for yc, rr, zc in ((.062, .0385, .0540), (-.046, .0462, .0592)): c += [turn([(yc - .009, rr - .001), (yc - .009, rr + .0025), (yc - .006, rr + .004), (yc + .006, rr + .004), (yc + .009, rr + .0025), (yc + .009, rr - .001)], L_, 32, 'y', (0, 0, zc), cap=False)] + rivets([(math.cos(a) * (rr + .004), yc, zc + math.sin(a) * (rr + .004)) for a in np.radians(np.arange(0, 360, 30))], .0027, L_)
    for s in (1, -1): c += [corde([(s * .0395, .058, .066), (s * .0455, .020, .072), (s * .0480, -.020, .070), (s * .0480, -.044, .070)], [.0026] * 4, K_, 8, 1, .0004, sub=5), corde([(s * .0395, .058, .040), (s * .0450, .020, .046), (s * .0478, -.020, .050), (s * .0480, -.044, .050)], [.0026] * 4, K_, 8, 1, .0004, sub=5)] + [corde([(s * .0430, .046 - k * .022, .042), (s * .0480, .036 - k * .022, .058), (s * .0445, .026 - k * .022, .073)], [.0019] * 3, K_, 7, sub=3) for k in range(4)]
    c += [prof([(.070, .018), (.060, .000), (.012, -.004), (-.060, -.004), (-.110, -.012), (-.172, -.014), (-.186, -.002), (-.180, .016), (-.120, .022), (-.050, .018), (.020, .020)], .038, O_, b=.006), crosse_grip(O_, h=.102), guard(-.062, -.010, -.032, -.004, L_, .012), trigger(-.034, -.004, L_)] + [corde([(math.cos(a) * .0205, -.126 - a * .0008, .001 + math.sin(a) * .0170) for a in np.arange(0, TAU * 6, .35)], [.0021] * len(np.arange(0, TAU * 6, .35)), K_, 6)] + [corde([(math.cos(a) * .0185, .030 + math.sin(a) * .0275, -.050 - a * .0011 ) for a in np.arange(0, TAU * 4, .35)], [.0019] * len(np.arange(0, TAU * 4, .35)), K_, 6)]
    # gravure de marin sur l'os : petit bateau et vagues
    g_ = smart('c_gravure', 0x1c2c3c, rough=.6); c += [corde([(.0194, p[0], p[1]) for p in L], [.0005] * len(L), g_, 4) for L in (((-.150, -.004), (-.146, -.009), (-.134, -.009), (-.130, -.004), (-.150, -.004)), ((-.140, -.004), (-.140, .010)), ((-.140, .010), (-.132, -.001), (-.140, -.001)), ((-.141, .008), (-.147, -.001), (-.141, -.001)), ((-.158, -.008), (-.154, -.006), (-.150, -.008)), ((-.130, -.008), (-.126, -.006), (-.122, -.008)))]
    # longue-vue de laiton gainée de cuir
    zs = .1330; c += [box((.016, .014, .030), (0, yy, .110), L_, b=.003) for yy in (.045, -.050)] + [turn([(yy - .008, .0178), (yy - .008, .0202), (yy + .008, .0202), (yy + .008, .0178)], L_, 26, 'y', (0, 0, zs), cap=False) for yy in (.045, -.050)]
    c += [turn([(-.180, .0225), (-.176, .0250), (-.168, .0250), (-.160, .0215), (-.090, .0215), (-.084, .0230), (-.076, .0230), (-.072, .0180)], L_, 30, 'y', (0, 0, zs), cap=False), turn([(-.160, .0222), (-.092, .0222)], C_, 30, 'y', (0, 0, zs), cap=False), turn([(-.074, .0176), (.060, .0176), (.064, .0150)], C_, 28, 'y', (0, 0, zs), cap=False), turn([(.058, .0160), (.062, .0185), (.068, .0185), (.070, .0150), (.110, .0150), (.113, .0195), (.122, .0205), (.128, .0190), (.124, .0165), (.10, .016)], L_, 28, 'y', (0, 0, zs), cap=False)]
    c += [turn([(-.179, .0224), (-.14, .021)], PUP(), 26, 'y', (0, 0, zs), cap=False), turn([(-.152, .0214), (-.158, .012), (-.160, .0001)], smart('c_lentn', 0x40a0ff, rough=.04, emit=0x1858b0), 26, 'y', (0, 0, zs)), turn([(.106, .0165), (.110, .009), (.111, .0001)], smart('c_oculn', 0x081828, 0x103048, rough=.04, metal=.3), 26, 'y', (0, 0, zs)), turn([(.016, .0090), (.026, .0090), (.029, .0070)], L_, 18, 'z', (0, -.010, zs))]
    # la défense : ivoire torsadé, virole, givre
    def defense(neuf):
        L0 = .600; rr = lambda s: .0128 * (1 - s) ** .85 + .0016; ys = lambda s: B[1] - .010 - s * L0; S = np.linspace(0, 1, 46); o = [corde([(0, ys(s), B[2]) for s in S], [rr(s) * .86 for s in S], D_, 12)]
        n = 170; Sn = np.linspace(0, .985, n)
        for q in range(3): o.append(corde([(math.cos(q * TAU / 3 + s * 26) * rr(s) * .78, ys(s), B[2] + math.sin(q * TAU / 3 + s * 26) * rr(s) * .78) for s in Sn], [rr(s) * .36 for s in Sn], D_, 5))
        o += [turn([(B[1] + .012, .0145), (B[1] + .010, .0175), (B[1] - .006, .0180), (B[1] - .010, .0165), (B[1] - .022, .0155), (B[1] - .026, .0130)], L_, 24, 'y', (0, 0, B[2]))] + [box((.0030, .012, .0030), (math.cos(a) * .0180, B[1] + .002, B[2] + math.sin(a) * .0180), L_, (0, -math.degrees(a), 0)) for a in np.arange(0, TAU, TAU / 14)]
        ny = (.05, .16, .30, .47, .66, .84)
        for i, s in enumerate(ny): a = i * 2.1; d = np.array([math.cos(a), -.5, math.sin(a)]); o += cristaux((math.cos(a) * rr(s) * .8, ys(s), B[2] + math.sin(a) * rr(s) * .8), d, 4, .026 - s * .010, .0042 - s * .0016, GIVRE())
        return o + [oriente(prisme(.030, .0040, GLACE(), 6, .7), (0, ys(1) + .012, B[2]), (0, -1, 0))]
    c += [turn([(B[1] + .020, .0190), (B[1] + .016, .0215), (B[1] + .010, .0205), (B[1] + .010, .0160)], L_, 26, 'y', (0, 0, B[2]), cap=False)]
    # nageoires et queue
    P, pv = {}, {}
    for n, s in (('nagg', 1), ('nagd', -1)): b = np.array([s * .036, -.088, .040]); P[n] = [corde([b, b + (s * .022, .016, -.012), b + (s * .040, .040, -.024), b + (s * .046, .062, -.030)], [.012, .0165, .0130, .0030], S_, 14, .30, .0005, sub=4, up=(s * .55, 0, 1))]; pv[n] = tuple(b)
    q = np.array([0, .200, .036]); qu = [corde([q - (0, .006, 0), q + (0, .020, -.003)], [.0130, .0095], S_, 12, sub=3)]
    for s in (1, -1): qu.append(corde([q + (0, .016, -.003), q + (s * .024, .026, -.004), q + (s * .050, .044, -.006), q + (s * .064, .066, -.008)], [.012, .0180, .0130, .0020], S_, 14, .26, .0004, sub=4))
    P['queue'] = qu; pv['queue'] = tuple(q)
    for i in range(4): p = np.array([.0455, .046 - i * .026, .058]); c.append(turn([(-.002, .0062), (.002, .0070), (.004, .0050)], L_, 12, 'x', tuple(p))); P[f'cris{i}'] = [oriente(prisme(.016, .0044, GLACE(), 6, .5), p + (.002, 0, 0), (1, .1, .25))]; pv[f'cris{i}'] = tuple(p)
    P.update(corps=c, paup=pa, defense=defense(0), defense2=defense(1)); pv.update(paup=(0, float(e[1]), float(e[2])), defense=tuple(B), defense2=tuple(B))
    return P, dict(bouche=(0, -.815, float(B[2])), ejection=(0, -.085, .108), viseur=(0, 0, zs)), 'rifle', pv, ('defense2',)


# ================================================================== LE SABLIER
def sablier():
    E_, D_, Z_, L_ = EBEN(), DORE(), LAPIS(), LAIT(); C = np.array(FC.SC); cz = .066
    prb = [(.0, .0034), (.0050, .0050), (.0120, .0115), (.0220, .0195), (.0330, .0255), (.0420, .0268), (.0470, .0240), (.0490, .0180)]
    # monture : ébène, filets d'or, disques solaires qui portent l'axe
    c = [crosse_grip(E_), prof([(.066, .012), (.070, .052), (.050, .082), (.010, .088), (-.012, .076), (-.018, .040), (-.014, .012), (.040, .004)], .046, E_, b=.007), prof([(.060, .010), (.056, -.002), (-.300, -.002), (-.310, .008), (-.300, .013), (-.030, .013), (.030, .014)], .034, D_, b=.003), guard(-.060, -.010, -.030, .000, D_, .012), trigger(-.033, .000, D_)]
    for s in (1, -1):
        c += [prof([(.062, .020), (.064, .048), (.046, .074), (.012, .080), (-.006, .070), (-.010, .044), (-.006, .020), (.040, .014)], .0025, Z_, s * .0232, b=.001), corde([(s * .0245, p[0], p[1]) for p in ((.062, .020), (.064, .048), (.046, .074), (.012, .080), (-.006, .070), (-.010, .044), (-.006, .020), (.040, .014), (.062, .020))], [.0016] * 9, D_, 6, cap=False)]
        # œil d'or et étoiles sur le lapis
        c += [corde([(s * .0250, .028 + math.cos(a) * .017, .048 + math.sin(a) * .009 * (1 if a < math.pi else .8)) for a in np.linspace(0, TAU, 26)], [.0014] * 26, D_, 6, cap=False), boule((s * .0245, .028, .048), .0060, D_, (.4, 1, 1), 2), corde([(s * .0250, .012, .044), (s * .0250, .004, .034), (s * .0250, .010, .028)], [.0016, .0012, .0008], D_, 6, sub=3)] + [boule((s * .0245, a, b), .0014, D_, sub=1) for a, b in ((.052, .032), (.048, .062), (.004, .058), (.020, .070), (.036, .026), (.058, .046))]
        # bras latéral : col de cygne, disque rayonnant
        c += [corde([(s * .016, -.026, .010), (s * .040, -.040, .014), (s * .0565, -.070, .040), (s * .0565, C[1], C[2] - .006)], [.0062, .0056, .0050, .0060], D_, 12, sub=4), corde([(s * .016, -.160, .010), (s * .040, -.146, .014), (s * .0565, -.114, .040), (s * .0565, C[1], C[2] - .006)], [.0062, .0056, .0050, .0060], D_, 12, sub=4), turn([(s * .0500, .0110), (s * .0610, .0110), (s * .0635, .0085), (s * .0640, .0001)], D_, 24, 'x', (0, C[1], C[2])), turn([(s * .0638, .0060), (s * .0652, .0040), (s * .0655, .0001)], Z_, 16, 'x', (0, C[1], C[2]))]
        for i in range(12): a = i / 12 * TAU; u = np.array([0, math.cos(a), math.sin(a)]); c.append(cone(np.array([s * .0575, C[1], C[2]]) + u * .0108, u, .0095 if i % 2 else .0060, .0022, D_, 5))
    # canon : tube de cuivre doré, hélice de sable lumineux, bouche en soleil
    c += [turn([(-.166, .0200), (-.170, .0260), (-.180, .0270), (-.184, .0220)], D_, 28, 'y', (0, 0, cz)), turn([(-.1652, .0150), (-.1640, .0110), (-.1636, .0001)], Z_, 24, 'y', (0, 0, cz)), turn([(-.168, .0130), (-.400, .0118), (-.402, .0085), (-.38, .0080)], E_, 24, 'y', (0, 0, cz), cap=False)] + [corde([(math.cos(a + q * math.pi) * .0142, -.214 - a * .0092, cz + math.sin(a + q * math.pi) * .0142) for a in np.arange(0, TAU * 2.62, .28)], [.0030 if q else .0024] * len(np.arange(0, TAU * 2.62, .28)), D_ if q else SABLL(), 8) for q in (0, 1)]
    c += [turn([(yy + .006, .0135), (yy + .004, .0185), (yy - .004, .0185), (yy - .006, .0135)], D_, 26, 'y', (0, 0, cz), cap=False) for yy in (-.212, -.368)] + [turn([(-.392, .0120), (-.396, .0190), (-.408, .0230), (-.414, .0220), (-.414, .0130), (-.40, .0090)], D_, 30, 'y', (0, 0, cz), cap=False)] + [cone((math.cos(a) * .0205, -.402, cz + math.sin(a) * .0205), (math.cos(a), -.35, math.sin(a)), .020 if i % 2 else .013, .0036, D_, 6) for i, a in enumerate(np.arange(0, TAU, TAU / 16))]
    c += [prof([(-.176, .044), (-.176, .012), (-.300, .010), (-.306, .030), (-.290, .048)], .026, E_, b=.005), prof([(-.186, .000), (-.200, -.014), (-.262, -.014), (-.276, .000)], .032, E_, b=.006)] + [corde([(s * .0135, -.186, .038), (s * .0140, -.230, .026), (s * .0135, -.290, .038)], [.0014] * 3, D_, 6, sub=5) for s in (1, -1)]
    # crosse : croissant de lune et étoile
    A = np.linspace(-1.9, 1.9, 30); ext = [(.150 + math.cos(a) * .082, -.002 + math.sin(a) * .066) for a in A]; inn = [(.128 + math.cos(a) * .070, .000 + math.sin(a) * .0500) for a in A[::-1]]
    c += [prof(ext + inn, .026, E_, b=.003), corde([(0, p[0], p[1]) for p in ext], [.0040] * 30, D_, 8), prof([(.060, .058), (.060, .034), (.130, .056), (.128, .066)], .024, E_, b=.004), prof([(.050, .010), (.050, -.004), (.128, -.066), (.132, -.054)], .022, E_, b=.004)]
    st = [(.150 + math.cos(a) * r_, .000 + math.sin(a) * r_) for a, r_ in ((math.pi / 2 + i * math.pi / 5, .024 if i % 2 == 0 else .010) for i in range(10))]; c += [prof(st, .008, D_, b=.001), corde([(0, .150, .024), (0, .150, .062)], [.0010] * 2, D_, 5), corde([(0, .150, -.018), (0, .150, -.066)], [.0010] * 2, D_, 5)]
    # visée : obélisque et cran
    c += [prof([(-.350, .076), (-.366, .076), (-.360, .1470), (-.356, .1470)], .0050, D_), prof([(-.340, .078), (-.376, .078), (-.366, .086), (-.350, .086)], .016, D_, b=.001), prof([(.036, .082), (.050, .078), (.046, .1510), (.040, .1510)], .022, D_, b=.001)]; c[-1] = cut(c[-1], box((.0085, .03, .016), (0, .043, .1460), D_), box((.010, .03, .040), (0, .043, .110), D_))
    # le verre tournant : plateaux, colonnettes torses, ampoule, sable
    ve = []
    for s in (1, -1): ve += [turn([(C[2] + s * .0500, .0380), (C[2] + s * .0520, .0400), (C[2] + s * .0560, .0400), (C[2] + s * .0590, .0370), (C[2] + s * .0600, .0300), (C[2] + s * .0605, .0001)], E_, 30, 'z', (0, C[1], 0)), oval((0, 0, 0), .0385, .0385, .0024, D_, 34, 7)]; ve[-1].data.transform(Matrix.Translation((0, C[1], C[2] + s * .0590)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); ve += [turn([(C[2] + s * .0600, .0140), (C[2] + s * .0625, .0120), (C[2] + s * .0635, .0001)], D_, 22, 'z', (0, C[1], 0)), boule((0, C[1], C[2] + s * .0630), .0058, Z_, (1, 1, .5), 2)] + [cone((math.cos(a) * .0150, C[1] + math.sin(a) * .0150, C[2] + s * .0604), (math.cos(a), math.sin(a), 0), .0120, .0022, D_, 5) for a in np.arange(0, TAU, TAU / 10)]
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2; x, yy = math.cos(a) * .0335, C[1] + math.sin(a) * .0335; ve += [corde([(x, yy, C[2] - .050), (x, yy, C[2] + .050)], [.0022] * 2, D_, 8), corde([(x + math.cos(q) * .0024, yy + math.sin(q) * .0024, C[2] - .046 + q * .0049) for q in np.arange(0, 18.8, .4)], [.0011] * len(np.arange(0, 18.8, .4)), D_, 5)] + [boule((x, yy, C[2] + dz), .0042, D_, (1, 1, .8), 2) for dz in (-.047, 0, .047)]
    ve += [turn([(C[2] - .0035, .0060), (C[2] - .0020, .0080), (C[2] + .0020, .0080), (C[2] + .0035, .0060)], D_, 20, 'z', (0, C[1], 0), cap=False), turn([(-.052, .0032), (-.034, .0032)], D_, 10, 'x', (0, C[1], C[2])), turn([(.034, .0032), (.052, .0032)], D_, 10, 'x', (0, C[1], C[2])), oval((0, 0, 0), .0350, .0350, .0026, D_, 34, 7)]; ve[-1].data.transform(Matrix.Translation((0, C[1], C[2])) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    gl = [turn([(C[2] + s * t, r_) for t, r_ in prb], VIT(), 26, 'z', (0, C[1], 0), cap=False) for s in (1, -1)]
    k = .955; sh = [turn([(C[2] + t, max(.0008, r_ * k - .0006)) for t, r_ in prb[:6]] + [(C[2] + .0425, .0200), (C[2] + .0405, .0001)], SABL(), 26, 'z', (0, C[1], 0))]; sb = [turn([(C[2] - .0488, .0170)] + [(C[2] - t, r_ * k - .0004) for t, r_ in prb[6:2:-1]] + [(C[2] - .0250, .0090), (C[2] - .0215, .0001)], SABL(), 26, 'z', (0, C[1], 0))]; fi = [turn([(C[2] - .0480, .0011), (C[2] + .0040, .0011)], SABLL(), 8, 'z', (0, C[1], 0))]
    # cadran des heures autour du canon
    ca = [turn([(-.186, .0215), (-.188, .0330), (-.194, .0345), (-.200, .0330), (-.202, .0215)], D_, 34, 'y', (0, 0, cz), cap=False), turn([(-.1875, .0235), (-.1870, .0310)], Z_, 34, 'y', (0, 0, cz), cap=False)] + [box((.0020 if i % 3 else .0034, .0020, .0060), (math.sin(a) * .0272, -.1866, cz + math.cos(a) * .0272), D_, (0, math.degrees(a), 0)) for i, a in enumerate(np.arange(0, TAU, TAU / 12))] + [cone((math.cos(a) * .0335, -.194, cz + math.sin(a) * .0335), (math.cos(a), 0, math.sin(a)), .0060, .0024, D_, 5) for a in np.arange(0, TAU, TAU / 12)]
    t_ = tuple(C); P = dict(corps=c, verre=ve, vitre_v=gl, sable_h=sh, sable_b=sb, filet=fi, cadran=ca); pv = dict(verre=t_, vitre_v=t_, sable_h=t_, sable_b=(0, C[1], C[2] - .0488), filet=t_, cadran=(0, -.194, cz))
    return P, dict(bouche=(0, -.42, cz), ejection=(.03, -.09, .1), viseur=(0, 0, .1475)), 'rifle', pv, ('vitre_v', 'sable_h', 'sable_b', 'filet')


# ================================================================== LE GRAMOPHONE
ETIQ = (0xd02030, 0x2060c0, 0xe0a020, 0x209060, 0x8030a0, 0xe06020, 0x20a0b0, 0xc02070)
def disque(z, i, r=.0560, e=.0018):
    x, y = FC.GC[0], FC.GC[1]; et = smart(f'c_etiq{i}', ETIQ[i], rough=.4, dirt=.2, aod=.005); pr = [(z, .0155), (z, r), (z + e * .5, r + .0006), (z + e, r)]; rs = np.linspace(r - .002, .0170, 15)
    for k, q in enumerate(rs): pr.append((z + e - (.00028 if k % 2 else 0), q))
    return [turn(pr, VINY(), 40, 'z', (x, y, 0), cap=False), turn([(z + e * .1, .0160), (z + e + .0002, .0160), (z + e + .0003, .0030), (z + e * .1, .0030)], et, 26, 'z', (x, y, 0), cap=False), turn([(z + e + .0003, .0120), (z + e + .0004, .0112)], EMAIL(), 26, 'z', (x, y, 0), cap=False), box((.012, .0022, .0004), (x, y + .0072, z + e + .0004), EMAIL()), box((.007, .0014, .0004), (x, y - .0078, z + e + .0004), EMAIL())]


def gramophone():
    B_, D_, L_, E_ = ACAJ(), DORE(), LAIT(), EBEN(); G = np.array(FC.GC); T = np.array(FC.GT); M_ = np.array(FC.GM); hz = .052
    # caisse d'acajou : moulures, panneaux, coins de laiton, pieds
    c = [prof([(.052, .012), (.052, .078), (-.128, .078), (-.128, .012)], .094, B_, b=.003), prof([(.058, .076), (.058, .084), (-.134, .084), (-.134, .076)], .106, B_, b=.0025), prof([(.058, .006), (.058, .015), (-.134, .015), (-.134, .006)], .106, B_, b=.0025)]
    for s in (1, -1):
        c += [box((.0022, .120, .044), (s * .0475, -.038, .046), E_, b=.001)] + [corde([(s * .0490, a, b) for a, b in ((.018, .028), (.018, .064), (-.094, .064), (-.094, .028), (.018, .028))], [.0013] * 5, D_, 6)] + [box((.008, .008, .070), (s * .0475, y, .046), D_, b=.0014) for y in (.050, -.126)]
        c += [corde([(s * .0492, y + math.cos(a) * (.0105 - .0011 * a) * q, .046 + math.sin(a) * (.0105 - .0011 * a)) for a in np.linspace(0, 8, 26)], np.linspace(.0016, .0008, 26), D_, 5) for y, q in (((-.076, 1), (.004, -1)) if s > 0 else ((-.076, 1), (-.020, 1), (.004, -1)))]
    c += [turn([(.0535, .0001), (.0535, .0160), (.0555, .0175), (.0575, .0165), (.0565, .0140), (.0560, .0001)], D_, 26, 'y', (0, 0, .046)), box((.022, .0012, .0030), (0, .0575, .046), E_), box((.014, .0012, .0022), (0, .0575, .0400), E_)]
    # platine : plateau de feutre, axe changeur, arrêt
    pl = [turn([(.0855, .0520), (.0865, .0600), (.0915, .0605), (.0930, .0585), (.0930, .0001)], L_, 40, 'z', (G[0], G[1], 0)), turn([(.0931, .0575), (.0938, .0565), (.0939, .0001)], FEUTR(), 40, 'z', (G[0], G[1], 0))] + [box((.0030, .0022, .0030), (G[0] + math.cos(a) * .0606, G[1] + math.sin(a) * .0606, .0890), D_, (0, 0, math.degrees(a))) for a in np.arange(0, TAU, TAU / 36)]
    c += [turn([(.090, .0026), (.1190, .0026), (.1210, .0016), (.1220, .0001)], L_, 12, 'z', (G[0], G[1], 0))]
    # bras de lecture en S, tête, pivot
    c += [turn([(.083, .0100), (.087, .0105), (.090, .0070), (.1040, .0060), (.1060, .0075)], D_, 20, 'z', (T[0], T[1], 0))]
    h = T + (.052, -.052, .012); br = [boule(T, .0082, D_, sub=3), corde([T + (-.008, .016, .002), T, T + (.012, -.012, .013), T + (.030, -.022, .015), T + (.044, -.040, .015), h + (0, 0, .002)], [.0058, .0036, .0030, .0029, .0028, .0030], ACIER(), 10, sub=5), boule(T + (-.010, .020, .002), .0072, ACIER(), sub=2), turn([(-.0045, .0001), (-.0045, .0095), (-.0030, .0110), (.0030, .0110), (.0045, .0095), (.0045, .0001)], D_, 22, 'y', tuple(h + (0, 0, 0))), cone(h + (0, 0, -.009), (.1, 0, -1), .0085, .0010, ACIER(), 6), turn([(-.0050, .0060), (-.0056, .0001)], E_, 16, 'y', tuple(h))]
    # manivelle
    ma = [turn([(M_[0] - .006, .0090), (M_[0] - .002, .0100), (M_[0] + .002, .0080)], D_, 18, 'x', (0, M_[1], M_[2])), turn([(M_[0] - .004, .0034), (M_[0] + .012, .0034)], L_, 12, 'x', (0, M_[1], M_[2])), corde([M_ + (.011, 0, -.004), M_ + (.012, 0, .016), M_ + (.013, 0, .036)], [.0034, .0028, .0036], L_, 10, sub=4), turn([(M_[0] + .012, .0022), (M_[0] + .040, .0022)], L_, 10, 'x', (0, M_[1], M_[2] + .034)), turn([(M_[0] + .016, .0040), (M_[0] + .020, .0062), (M_[0] + .032, .0068), (M_[0] + .040, .0048), (M_[0] + .042, .0001)], E_, 16, 'x', (0, M_[1], M_[2] + .034))]
    # le pavillon : corolle à neuf pétales, laque canard dehors, or dedans
    c += [turn([(-.122, .0180), (-.136, .0185), (-.140, .0150), (-.146, .0145)], D_, 26, 'y', (0, 0, hz))]
    ys = np.r_[np.linspace(-.140, -.300, 12), np.linspace(-.312, -.392, 12)]; f = (ys - ys[0]) / (ys[-1] - ys[0]); rr = .0115 + .0070 * f + .0500 * f ** 3.4; n = 108
    def anneau(y, r, q, dr=0.): return [Vector(((r * (1 + .11 * q * (abs(math.cos(4.5 * a)) ** .6 - .62)) + dr) * math.cos(a), y - .010 * q * abs(math.cos(4.5 * a)), hz + (r * (1 + .11 * q * (abs(math.cos(4.5 * a)) ** .6 - .62)) + dr) * math.sin(a))) for a in np.arange(n) / n * TAU]
    q = f ** 2.2; ex = loft([anneau(y, r, k) for y, r, k in zip(ys, rr, q)], PAVI()); it = loft([anneau(y, r, k, -.0012) for y, r, k in zip(ys, rr, q)][::-1], PAVO()); c += [ex, it, corde([tuple(v) for v in anneau(ys[-1], rr[-1], 1)] + [tuple(anneau(ys[-1], rr[-1], 1)[0])], [.0022] * (n + 1), D_, 6, cap=False)]
    for i in range(9): a = (i + .5) / 9 * TAU; c.append(corde([(math.cos(a) * (r * (1 - .068 * k) + .0004), y, hz + math.sin(a) * (r * (1 - .068 * k) + .0004)) for y, r, k in list(zip(ys, rr, q))[2:]], [.0014] * 22, D_, 5))
    c += [turn([(y - .003, r_), (y, r_ + .003), (y + .003, r_)], D_, 26, 'y', (0, 0, hz), cap=False) for y, r_ in ((-.190, .0145), (-.250, .0170))]
    # poignée, garde-main, crosse, visée
    c += [crosse_grip(E_), guard(-.060, -.010, -.030, .004, L_, .012), trigger(-.033, .004, L_), prof([(-.130, .034), (-.130, .004), (-.146, -.014), (-.236, -.014), (-.252, .000), (-.240, .018), (-.160, .026)], .034, B_, b=.007), box((.040, .010, .040), (0, -.248, .016), D_, b=.003), corde([(0, -.248, .034), (0, -.250, .040)], [.006, .010], D_, 10)]
    c += [prof([(.054, .064), (.070, .062), (.120, .046), (.215, .044), (.226, .034), (.224, -.052), (.206, -.058), (.180, -.020), (.110, .010), (.054, .014)], .036, B_, b=.009), prof([(.222, .040), (.234, .036), (.232, -.056), (.216, -.060)], .040, D_, b=.004)] + [corde([(s * .0190, .160 + math.cos(a) * (.016 - .0015 * a), .010 + math.sin(a) * (.016 - .0015 * a)) for a in np.linspace(0, 9, 32)], np.linspace(.0018, .0008, 32), D_, 5) for s in (1, -1)]
    c += [prof([(-.300, .080), (-.312, .083), (-.308, .1400), (-.304, .1400)], .0050, D_), boule((0, -.306, .1420), .0034, D_, sub=2), prof([(.046, .082), (.058, .082), (.055, .1440), (.049, .1440)], .022, D_, b=.001)]; c[-1] = cut(c[-1], box((.0085, .03, .016), (0, .052, .1390), D_), box((.010, .03, .034), (0, .052, .108), D_))
    P = dict(corps=c, plateau=pl, bras=br, manivelle=ma, pile=[o for i in range(8) for o in disque(.0942 + i * .0024, i)]); pv = dict(plateau=tuple(G), bras=tuple(T), manivelle=tuple(M_), pile=tuple(G + (0, 0, .012)))
    for i in range(8): P[f'disque{i}'] = disque(.0942 + i * .0024, i); pv[f'disque{i}'] = tuple(G)
    return P, dict(bouche=(0, -.40, hz), ejection=(.03, -.09, .1), viseur=(0, 0, .1415)), 'rifle', pv, tuple(f'disque{i}' for i in range(8)) + ('pile', 'bras')


# ================================================================== LE PLANÉTAIRE
def planetaire():
    D_, L_, N_, K_, C_ = DORE(), LAIT(), NUIT(), CUIRB(), CUIVRE(); O = np.array(FC.PC); et = EMAIL()
    # corps : astrolabe, cadrans étoilés, engrenages apparents
    c = [crosse_grip(K_), prof([(.064, .008), (.068, .060), (.050, .092), (-.060, .096), (-.120, .088), (-.136, .070), (-.130, .020), (-.100, .002), (.040, .000)], .044, L_, b=.007), guard(-.060, -.010, -.030, .000, D_, .012), trigger(-.033, .000, D_), prof([(-.094, .004), (-.104, -.016), (-.186, -.016), (-.198, -.002), (-.186, .010), (-.120, .014)], .036, K_, b=.007), box((.040, .008, .026), (0, -.190, .000), D_, b=.002)]
    for s in (1, -1):
        p = (0, -.020, .048); c += [turn([(s * .0210, .0370), (s * .0245, .0385), (s * .0265, .0370), (s * .0255, .0340)], D_, 40, 'x', p, cap=False), turn([(s * .0238, .0345), (s * .0242, .0001)], N_, 40, 'x', p)]
        c += [boule((s * .0243, p[1] + math.cos(i * 2.4) * .0055 * math.sqrt(i), p[2] + math.sin(i * 2.4) * .0055 * math.sqrt(i)), .0016 if i % 5 == 0 else .0009, et if i % 3 else D_, (.5, 1, 1), 1) for i in range(1, 36)] + [corde([(s * .0245, p[1] + math.cos(a) * r_, p[2] + math.sin(a) * r_) for a in np.linspace(0, TAU, 40)], [.0006] * 40, D_, 4, cap=False) for r_ in (.0130, .0225, .0305)]
        c += [box((.0014, .0014, .0050 if i % 3 else .0080), (s * .0246, p[1] + math.sin(a) * .0315, p[2] + math.cos(a) * .0315), et, (-math.degrees(a), 0, 0)) for i, a in enumerate(np.arange(0, TAU, TAU / 24))] + [turn([(s * .0235, .0060), (s * .0290, .0060), (s * .0305, .0040), (s * .0308, .0001)], D_, 16, 'x', p), prof([(p[1] - .0016, p[2] - .008), (p[1] + .0016, p[2] - .008), (p[1] + .0005, p[2] + .030), (p[1] - .0005, p[2] + .030)], .0012, D_, s * .0290)]
        c += dentee((s * .0235, .045, .070), .0150, 13, .0040, D_, C_, 5) + dentee((s * .0235, -.092, .062), .0190, 17, .0040, C_, D_, 5) + dentee((s * .0235, -.115, .036), .0105, 9, .0040, D_, C_, 4)
    # berceau : méridien fixe, bras d'horizon, griffes
    A = np.linspace(.75, TAU - .75, 60); c += [corde([(0, O[1] - math.cos(a) * .0790, O[2] + math.sin(a) * .0790) for a in A], [.0042] * 60, D_, 8, 1.0), corde([(math.sin(a) * .0790, O[1] + math.cos(a) * .0790, O[2]) for a in np.linspace(-2.2, 2.2, 52)], [.0036] * 52, D_, 8)]
    c += [box((.0052, .0016, .0034), (0, O[1] - math.cos(a) * .0826, O[2] + math.sin(a) * .0826), et, (math.degrees(a), 0, 0)) for a in np.linspace(1.0, TAU - 1.0, 40)]
    c += [turn([(-.128, .0300), (-.134, .0340), (-.142, .0330), (-.150, .0240), (-.176, .0130), (-.184, .0120)], L_, 30, 'y', (0, 0, O[2] - .004)), turn([(-.180, .0110), (-.196, .0085), (-.206, .0030)], C_, 20, 'y', (0, 0, O[2] - .002))]
    for s in (1, -1): c += [corde([(s * .078, O[1] - .010, O[2]), (s * .074, O[1] - .040, O[2]), (s * .054, O[1] - .074, O[2]), (s * .026, O[1] - .096, O[2]), (s * .012, O[1] - .092, O[2])], [.0040, .0050, .0044, .0032, .0010], D_, 10, sub=4), boule((s * .0790, O[1], O[2]), .0070, L_, sub=3)]
    for s in (1, -1): c += [corde([(0, O[1] - .056, O[2] + s * .056), (0, O[1] - .078, O[2] + s * .038), (0, O[1] - .094, O[2] + s * .018), (0, O[1] - .090, O[2] + s * .010)], [.0040, .0042, .0030, .0010], D_, 9, sub=4)] + [boule((0, O[1], O[2] + s * .0790), .0062, L_, sub=3)]
    # crosse : lunette astronomique gainée
    c += [turn([(.060, .0200), (.064, .0225), (.074, .0225), (.078, .0190), (.140, .0190), (.144, .0165), (.200, .0165), (.204, .0215), (.214, .0225), (.222, .0205), (.222, .0001)], L_, 28, 'y', (0, 0, .048)), turn([(.082, .0197), (.136, .0197)], K_, 28, 'y', (0, 0, .048), cap=False), turn([(.2224, .0180), (.2230, .0001)], N_, 26, 'y', (0, 0, .048)), prof([(.150, .036), (.150, .026), (.214, -.036), (.222, -.030), (.222, .030)], .020, K_, b=.004)] + [turn([(yy - .002, .0195), (yy, .0212), (yy + .002, .0195)], D_, 28, 'y', (0, 0, .048), cap=False) for yy in (.090, .128, .160, .186)]
    # petit système solaire posé sur le dos : réserve de tirs
    H = np.array([0, .024, .092]); c += [turn([(0, .0150), (.004, .0160), (.008, .0090), (.022, .0036), (.026, .0050)], D_, 22, 'z', tuple(H)), boule(H + (0, 0, .029), .0058, ETOI(), sub=2)]
    P, pv = {}, {}
    for i, (r_, zz, rp, col) in enumerate(((.018, .018, .0050, 0x40d0ff), (.027, .014, .0062, 0xff6a40), (.036, .010, .0046, 0xb070ff))):
        P[f'orbite{i}'] = [turn([(zz - .0015, .0052), (zz + .0015, .0052)], D_, 14, 'z', tuple(H)), corde([H + (.004, 0, zz), H + (r_ - .004, 0, zz), H + (r_, 0, zz + .004)], [.0014, .0012, .0012], D_, 6, sub=2), oval((0, 0, 0), rp * 1.55, rp * 1.55, .0007, D_, 22, 5)]; P[f'orbite{i}'][-1].data.transform(Matrix.Translation(Vector(H + (r_, 0, zz + .004 + rp))) @ Matrix.Rotation(1.2, 4, 'X')); P[f'astre{i}'] = [boule(H + (r_, 0, zz + .004 + rp), rp, ASTR(col, i), sub=2)]; pv[f'orbite{i}'] = tuple(H); pv[f'astre{i}'] = tuple(H + (r_, 0, zz + .004 + rp))
    # levier de déverrouillage, visée
    lv = np.array([.028, .034, .088]); le = [turn([(.020, .0050), (.034, .0050)], D_, 14, 'x', (0, lv[1], lv[2])), corde([lv, lv + (.004, -.004, .018), lv + (.006, .004, .034)], [.0036, .0030, .0034], L_, 9, sub=4), boule(lv + (.006, .005, .038), .0066, N_, sub=3)]
    c += [prof([(O[1] + .004, O[2] + .078), (O[1] - .004, O[2] + .078), (O[1] - .0015, O[2] + .090), (O[1] + .0015, O[2] + .090)], .0040, D_)] + [cone((math.cos(a) * .0045, O[1], O[2] + .092 + math.sin(a) * .0045), (math.cos(a), 0, math.sin(a)), .0034, .0010, D_, 4) for a in np.arange(0, TAU, TAU / 8)] + [oval((0, -.050, .1640), .0105, .0105, .0016, D_, 26, 7), corde([(0, -.050, .094), (0, -.050, .1535)], [.0030, .0016], D_, 8)] + [corde([(s * .0105, -.050, .1640), (s * .0040, -.050, .1640)], [.0008, .0006], D_, 5) for s in (1, -1)]
    # anneaux mobiles : écliptique gradué, tropique, polaire ; une planète chacun
    for i, (r_, w, m) in enumerate(((.0690, .0070, D_), (.0600, .0060, C_), (.0510, .0052, L_))):
        o = [turn([(-w / 2, r_ - .0012), (-w / 2, r_ + .0012), (w / 2, r_ + .0012), (w / 2, r_ - .0012), (-w / 2, r_ - .0012)], m, 64, 'x', tuple(O), cap=False)] + [box((w * .7, .0010, .0016), (0, O[1] + math.cos(a) * (r_ + .0014), O[2] + math.sin(a) * (r_ + .0014)), N_, (math.degrees(a) + 90, 0, 0)) for a in np.arange(0, TAU, TAU / (36 - i * 6))]
        a = 1.1 + i * 2.2; q = O + (0, math.cos(a) * r_, math.sin(a) * r_); o += [boule(q, (.0088, .0074, .0060)[i], (smart('c_jup', 0xd8a070, 0x9a5a38, vs=20, rough=.3, stretch=(.3, 1, 5)), LAPIS(), smart('c_mars', 0xc04820, 0x7a2408, vs=60, rough=.5, grain=.0004, gs=400))[i], sub=3)]
        if i == 1: o.append(oval((0, 0, 0), .0122, .0122, .0010, D_, 26, 5)); o[-1].data.transform(Matrix.Translation(Vector(q)) @ Matrix.Rotation(.5, 4, 'Y'))
        P[f'an{i}'] = o; pv[f'an{i}'] = tuple(O)
    def noyau(): return [boule(O, .0135, ETOI(), sub=3)] + [oriente(prisme(R5.uniform(.010, .017), R5.uniform(.0034, .0056), ROCH(), 5, .6), O + np.array(d) * .0085, d) for d in [nz_(R5.normal(size=3)) for _ in range(16)]]
    P.update(corps=c, levier=le, noyau=noyau(), noyau2=noyau()); pv.update(levier=tuple(lv), noyau=tuple(O), noyau2=tuple(O))
    return P, dict(bouche=(0, -.365, float(O[2])), ejection=(.03, -.05, .1), viseur=(0, 0, .1640)), 'rifle', pv, ('noyau', 'noyau2')


ALL_C = dict(crapaud=crapaud, diva=diva, narval=narval, sablier=sablier, gramophone=gramophone, planetaire=planetaire)


def vue(k, t=None):
    """aperçu direct : trois angles, dont celui du joueur"""
    reset(); r_ = ALL_C[k](); P, pts, _, pv = r_[:4]; O = {}; n = 0; cl = FM.CLIPS[k]['reload' if t is not None else 'repos'][1](t or 0.); Wp, Wr, lh, T = cl; W0 = Matrix.Translation(Vector(Wp)) @ Matrix(np.array(Wr).tolist()).to_4x4()
    for a, L in P.items():
        for o in L: shade(o)
        q = O[a] = join(L, a); n += tris(q); d, R = T.get(a, (np.zeros(3), np.eye(3))); par = {'vitre_v': 'verre', 'sable_h': 'verre', 'sable_b': 'verre', 'filet': 'verre'}.get(a); par = par if par in T else None; p = Vector(pv.get(a, (0, 0, 0)))
        if par: d, R = T[par]; p = Vector(pv[par])
        M = Matrix.Translation(Vector(d) + p) @ Matrix(np.array(R).tolist()).to_4x4() @ Matrix.Translation(-p); q.data.transform(W0 @ M)
        if a.startswith('vitre'): q.hide_render = True
        if t is None and a in FM.CACHES.get(k, []): q.hide_render = True
        if t is not None and a.startswith('disque') and t > .5: q.hide_render = True
    log(k, 'tris', n, {a: tris(o) for a, o in O.items() if tris(o) > 1500}); studio(.05)
    for l in bpy.data.objects:
        if l.type == 'LIGHT': l.location *= .28; l.data.size *= .28
    hand = boule(lh[0], .022, smart('main', 0x3060ff, rough=.6)); S = k + ('' if t is None else '_%02d' % round(t * 100)); hand.hide_render = t is None; cam = np.array([.20, .42, .20])
    c = np.array([0, -.12, .06]); L = 1.0 if k != 'narval' else 1.75
    if t is None:
        shot(SCR + f'/v_{S}_0.png', (.62 * L, c[1] + .40 * L, .36 * L), tuple(c + (0, -.12 * (L > 1), 0)), lens=44, res=(760, 440), samples=12); shot(SCR + f'/v_{S}_1.png', (.50 * L, c[1] - .52 * L, .22 * L), tuple(c + (0, -.05, 0)), lens=44, res=(760, 440), samples=12)
    shot(SCR + f'/v_{S}_2.png', tuple(cam), tuple(cam + np.array([-.02, -1, -.10])), lens=30, res=(760, 440), samples=12)


if __name__ == '__main__':
    if sys.argv[1] == 'vue': vue(sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else None)
    else:
        for k in sys.argv[1:]: WP.ALL[k] = ALL_C[k]; WP.run(k, 1024)
