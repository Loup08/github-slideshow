"""DOUBLE JEU — la Fête foraine : bandit manchot, flipper, chambre noire, paon (modèles originaux).
usage : foraine.py <nom>…   cuisson et export      foraine.py vue <nom> [t]   aperçu sans cuisson"""
import inventions as IV
from inventions import *
import fpforain as FO
R7 = np.random.default_rng(41)

ROUG = lambda: smart('f_rouge', 0xc01420, 0x8a0812, vs=8, rough=.12, rv=.04, metal=.15, wear=.6, wc=0xe8b0a0, wsize=.0013, dirt=.3, dc=0x240206, bevel=.0014, aod=.03)
CREM = lambda: smart('f_creme', 0xf6ecd0, 0xe4d2a4, vs=10, rough=.16, rv=.05, wear=.35, wc=0xa88a50, wsize=.0012, dirt=.35, dc=0x6a4a20, aod=.02)
CHR2 = lambda: smart('f_chrome', 0xd4d8dc, 0xaab0b8, vs=30, rough=.10, rv=.05, metal=1., wear=.2, wc=0xffffff, dirt=.35, dc=0x34302c, bevel=.0008, aod=.02)
BAND = lambda: smart('f_bande', 0xfbf6e6, 0xf0e8d0, vs=30, rough=.35, aod=.004)
SEPT = lambda: smart('f_sept', 0xe01018, 0xb00810, vs=40, rough=.25, aod=.004)
VERTE = lambda: smart('f_verte', 0x1e8c34, 0x0e5c20, vs=40, rough=.35, aod=.006)
JAUN = lambda: smart('f_jaune', 0xffd020, 0xf0a810, vs=40, rough=.3, aod=.006)
ORCL = lambda: smart('f_orclair', 0xffd060, 0xe8a828, vs=40, rough=.18, metal=1., aod=.008)
LAMP = lambda c, n: smart('f_lampe' + n, c, rough=.25, emit=c)
PLAT = lambda: smart('f_plateau', 0x1c2a78, 0x3a1a70, vs=14, rough=.12, rv=.04, dirt=.15, aod=.02)
PEIN = lambda c, n: smart('f_pein' + n, c, rough=.16, aod=.006)
CABI = lambda: smart('f_cabinet', 0x0c2c44, 0x061826, vs=10, rough=.16, rv=.05, wear=.65, wc=0xc8a068, wsize=.0016, dirt=.35, dc=0x02060a, bevel=.0014, aod=.03)
CAOR = lambda: smart('f_caorouge', 0xd81c20, 0x9c0c10, vs=50, rough=.5, dirt=.35, dc=0x300406, aod=.012)
BILL = lambda: smart('f_bille', 0xe8ecf0, 0xc4c8d0, vs=20, rough=.05, metal=1., aod=.01)
SOUF = lambda: smart('f_soufflet', 0x7c1420, 0x3e060e, vs=30, rough=.55, wear=.8, wc=0xc06a50, wr=.5, wsize=.0014, dirt=.6, dc=0x120204, grain=.0004, gs=700, bevel=.0006, aod=.02)
LENT = lambda: smart('f_lentille', 0x182c50, 0x4a2468, vs=9, rough=.03, metal=.5)
DEPO = lambda: smart('f_depoli', 0xb8c0b4, 0x98a094, vs=6, rough=.6, aod=.02)
PLAQ = lambda: smart('f_plaque', 0x14120f, 0x241c14, vs=20, rough=.35, wear=.5, wc=0x7a6a50, dirt=.4, bevel=.0008, aod=.02)
BRUL = lambda: smart('f_brule', 0x2a1a0e, 0x0a0604, vs=60, rough=.85, dirt=.8, dc=0x000000, wear=.4, wc=0xc08040, grain=.0008, gs=300, aod=.02)
MAGN = lambda: smart('f_reflec', 0xe8ecee, 0xc0c6cc, vs=20, rough=.16, metal=1., dirt=.3, dc=0x40342a, aod=.03)
AMPB = lambda: smart('f_ampoule', 0xe8f4ff, rough=.2, emit=0xcfe8ff)
PBLE = lambda: smart('f_pbleu', 0x1040c8, 0x061c74, vs=90, rough=.20, rv=.08, metal=.55, grain=.0008, gs=420, dents=.0006, ds=120, dirt=.35, dc=0x020824, wear=.55, wc=0x20c0d8, wr=.2, wm=.6, wsize=.0014, aod=.02)
PVER = lambda: smart('f_pvert', 0x0c8a5c, 0x0a4a6c, vs=70, rough=.22, rv=.08, metal=.55, grain=.0006, gs=420, dirt=.35, dc=0x01180c, wear=.6, wc=0xd8c040, wm=.6, wsize=.0014, aod=.02)
PAIL = lambda: smart('f_paile', 0xc8a070, 0x3a2418, vs=110, rough=.5, dirt=.3, dc=0x100804, grain=.0004, gs=500, stretch=(1, 3, 1), aod=.015)
PROU = lambda: smart('f_proux', 0xa85a24, 0x6a3010, vs=60, rough=.5, dirt=.35, dc=0x1c0a02, aod=.015)
PBLA = lambda: smart('f_pblanc', 0xf6f4ec, rough=.4)
PBEC = lambda: smart('f_pbec', 0xb8a88a, 0x7a6a50, vs=60, rough=.3, dirt=.3, aod=.01)
BARB = lambda: smart('f_barbe', 0x2c8a3c, 0x9a8a20, vs=120, rough=.32, metal=.45, dirt=.25, dc=0x0a2008, aod=.012)
OC = lambda c, n: smart('f_ocelle' + n, c, rough=.22, metal=.5, aod=.004)
POPC = lambda: smart('f_popcorn', 0xfff4d4, 0xf0c860, vs=140, rough=.55, dirt=.2, dc=0xb07818, aod=.006)
GRAI = lambda: smart('f_graine', 0xf0b830, 0xd08a18, vs=90, rough=.35, aod=.006)


def tord(o, M, p=(0, 0, 0)): o.data.transform(Matrix.Translation(Vector(p)) @ Matrix(np.array(M).tolist()).to_4x4()); return o
def noeudpap(P_, r, m, seg=7, **k): return corde(P_, [r] * len(P_), m, seg, **k)
def cercle(c, r, ep, m, axe='y', n=30, seg=7):
    A = np.linspace(0, TAU, n); f = {'y': lambda a: (math.cos(a) * r, 0, math.sin(a) * r), 'z': lambda a: (math.cos(a) * r, math.sin(a) * r, 0), 'x': lambda a: (0, math.cos(a) * r, math.sin(a) * r)}[axe]; return corde([np.array(c) + f(a) for a in A], [ep] * n, m, seg, cap=False)
def chassis(N_, L_, haut=.006, y=-.005):
    """poignée, pontet, détente, crosse communs"""
    return [crosse_grip(N_), guard(-.060, -.010, -.030, .010, L_, .012), trigger(-.033, .004, L_), corde([(0, .012, .010), (0, .070, .012), (0, .130, -.002), (0, .188, -.018)], [.0130, .0112, .0112, .0140], N_, 14, 1, .0002, sub=4), prof([(.180, .028), (.198, .025), (.207, -.062), (.189, -.067)], .032, N_, b=.006), prof([(.198, .024), (.204, .023), (.2125, -.062), (.2065, -.063)], .033, L_, b=.001)] + [turn([(q - .003, .0132), (q, .0148), (q + .003, .0132)], L_, 18, 'y', (0, 0, .010), cap=False) for q in (.036, .048)]
def guidon(y, z0, z, L_, r=.0115, perle=None):
    """œilleton rond sur tige, centré à la hauteur z"""
    return [corde([(0, y, z0), (0, y, (z0 + z) / 2), (0, y, z - r)], [.0026, .0020, .0016], L_, 8), oval((0, y, z), r, r, .0016, L_, 28, 7), boule((0, y, z - r * .52), .0018, perle or LAMP(0xff5030, 'g'), sub=2), tige((0, y, z - r), (0, y, z - r * .55), .0008, L_, 5)]


# ================================================================== LE BANDIT MANCHOT
SYM = ('sept', 'cerise', 'cloche', 'citron', 'barre', 'cerise', 'cloche', 'citron')
def symbole(k):
    """un symbole posé dans le plan xy, face à +z, large d'environ 15 mm"""
    f = lambda o, s: flat(o, (0, 0, 0), s)
    if k == 'sept': return [prof([(-.0062, .0078), (.0066, .0078), (.0066, .0044), (.0006, -.0082), (-.0036, -.0082), (.0020, .0040), (-.0062, .0040)], .0012, SEPT(), .0004, axis='z'), prof([(-.0072, .0088), (.0076, .0088), (.0076, .0040), (.0014, -.0092), (-.0050, -.0092), (.0008, .0030), (-.0072, .0030)], .0006, ORCL(), .0001, axis='z')]
    if k == 'cerise': return [moved(f(boule((0, 0, 0), .0044, SEPT(), sub=2), (1, 1, .32)), (x, y, .0004)) for x, y in ((-.0042, -.0036), (.0040, -.0046))] + [corde([(x, y, .0012), (x * .5 + .0008, .003, .0012), (.0016, .0074, .0010)], [.0007, .0006, .0007], VERTE(), 5) for x, y in ((-.0042, 0), (.0040, -.001))] + [moved(f(boule((0, 0, 0), .0034, VERTE(), sub=1), (1.2, .55, .25)), (.0046, .0070, .0006))]
    if k == 'cloche': return [f(turn([(-.0062, .0072), (-.0052, .0070), (-.0030, .0050), (.0020, .0040), (.0050, .0026), (.0062, .0004)], ORCL(), 16, 'y'), (1, 1, .22)), moved(f(boule((0, 0, 0), .0019, SEPT(), sub=1), (1, 1, .5)), (0, -.0074, .0004)), box((.0140, .0010, .0010), (0, -.0050, .0014), SEPT())]
    if k == 'citron': return [f(corde([(-.0080, 0, 0), (-.0062, 0, 0), (-.0035, 0, 0), (0, 0, 0), (.0035, 0, 0), (.0062, 0, 0), (.0080, 0, 0)], [.0008, .0020, .0046, .0054, .0046, .0020, .0008], JAUN(), 14), (1, 1, .26)), moved(f(boule((0, 0, 0), .0030, VERTE(), sub=1), (1.3, .5, .25)), (.0030, .0062, .0006))]
    return [box((.0176, .0104, .0012), (0, 0, .0002), ENCRE()), box((.0186, .0114, .0008), (0, 0, 0), ORCL())] + [box((.0036 if i != 1 else .0040, .0062, .0008), ((i - 1) * .0050, 0, .0010), ORCL()) for i in range(3)]


def bandit():
    R_, C_, L_, N_, S_, K_ = ROUG(), CHR2(), LAIT(), NOYER(), SOMBRE(), CREM(); c, P, pv = [], {}, {}
    # meuble : profil galbé, fenêtre inclinée vers le joueur, évidée jusqu'aux rouleaux
    fl = [(-.024, .012), (-.018, .026), (-.022, .052), (-.034, .064), (-.040, .072), (-.078, .142), (-.088, .1500), (-.128, .1500), (-.150, .1380), (-.168, .1080), (-.174, .0600), (-.170, .0140)]
    n = np.array([0, .879, .477]); u = np.array([0, -.477, .879]); m0 = np.array([0, -.059, .107]); al = -math.degrees(math.atan2(.477, .879))
    me = prof(fl, .100, R_, 0, .003); me = cut(me, box((.0820, .074, .0480), tuple(m0 - n * .030), S_, (28.5, 0, 0))); c += [me]
    # joues chromées à gradins (art déco), nervures
    for s in (1, -1):
        c += [prof([(y * .985 - .0008, z * .985 + .0012) for y, z in fl], .0050, C_, s * .0510, .0014), prof([(-.044, .030), (-.052, .066), (-.086, .134), (-.126, .134), (-.146, .102), (-.154, .030)], .0040, R_, s * .0540, .0010), prof([(-.056, .038), (-.064, .068), (-.092, .122), (-.120, .122), (-.134, .098), (-.140, .038)], .0030, K_, s * .0562, .0008)]
        c += [prof([(q, .020), (q + .0035, .020), (q + .0035, .0265), (q, .0265)], .1130, L_, 0, .0004) for q in np.arange(-.156, -.050, .0120)] if s > 0 else []
        # les quatre couleurs du jeu de cartes, en relief
        co = lambda y, z, k, m: prof([(y + a * k, z + b_ * k) for a, b_ in ((0, -1.1), (.55, -.45), (.95, .15), (.9, .62), (.5, .85), (.12, .62), (0, .35), (-.12, .62), (-.5, .85), (-.9, .62), (-.95, .15), (-.55, -.45))], .0016, m, s * .0582, .0002); lo = lambda y, z, k, m: prof([(y, z - k * 1.2), (y + k * .85, z), (y, z + k * 1.2), (y - k * .85, z)], .0016, m, s * .0582, .0002)
        if s < 0: c += [co(-.106, .098, .0095, SEPT()), lo(-.100, .060, .0085, SEPT())]
        else: c += [lo(-.112, .104, .0085, SEPT())]
        c += [boule((s * .0572, y, z), .0026, L_, (.6, 1, 1), 2) for y, z in ((-.062, .044), (-.134, .044), (-.095, .117))]
    # cadre de la fenêtre, ligne de gain, flèches
    T = lambda a, b_, h=.0: tuple(np.array([a, 0, 0]) + m0 + u * b_ + n * h); inc = (28.5, 0, 0)
    c += [box((.0940, .0060, .0050), T(0, s * .0255, .0014), C_, inc, .001) for s in (1, -1)] + [box((.0050, .0060, .0540), T(s * .0440, 0, .0014), C_, inc, .001) for s in (1, -1)] + [box((.0026, .0040, .0480), T(x, 0, -.0006), L_, inc, .0004) for x in (-.0135, .0135)] + [corde([T(-.041, 0, .0034), T(0, 0, .0036), T(.041, 0, .0034)], [.0005] * 3, SEPT(), 5)] + [oriente(turn([(0, .0040), (.0090, .0002)], SEPT(), 3, 'z'), T(s * .0480, 0, .0036), (-s, 0, 0)) for s in (1, -1)]
    # rouleaux : bande émaillée, joues, huit symboles chacun
    A = np.array(FO.BAX)
    for i, x in enumerate((.0270, 0, -.0270)):
        o = [turn([(-.0118, .0001), (-.0118, .0270), (-.0114, .0288), (.0114, .0288), (.0118, .0270), (.0118, .0001)], BAND(), 40, 'x', (x, A[1], A[2])), turn([(-.0122, .0262), (-.0122, .0296), (-.0112, .0296), (-.0112, .0262)], L_, 40, 'x', (x, A[1], A[2]), cap=False), turn([(.0112, .0262), (.0112, .0296), (.0122, .0296), (.0122, .0262)], L_, 40, 'x', (x, A[1], A[2]), cap=False)]
        for k, s in enumerate(SYM):
            R = np.array(FM.lean(45. * k)); d = R @ n; p = np.array([x, A[1], A[2]]) + d * .0289
            for q in symbole(s): o.append(oriente(q, p, d, 1.12, tuple(R @ u)))
        P[f'roul{i}'] = o; pv[f'roul{i}'] = (x, A[1], A[2])
    # fronton : couronne étoilée et lampe du gros lot
    c += [prof([(-.046, 0), (-.046, .0110), (-.030, .0150), (-.018, .0230), (0, .0270), (.018, .0230), (.030, .0150), (.046, .0110), (.046, 0)], .0120, C_, 0, .0014, axis='y'), prof([(-.040, .0020), (-.040, .0090), (-.026, .0124), (-.015, .0196), (0, .0230), (.015, .0196), (.026, .0124), (.040, .0090), (.040, .0020)], .0140, R_, 0, .0006, axis='y')]
    for o in c[-2:]: o.data.transform(Matrix.Translation((0, -.1080, .1470)))
    et = [(math.cos(a) * r, math.sin(a) * r) for a, r in ((math.pi / 2 + i * math.pi / 5, .0085 if i % 2 == 0 else .0036) for i in range(10))]; q = prof(et, .0170, ORCL(), 0, .0002, axis='y'); q.data.transform(Matrix.Translation((0, -.1080, .1585))); c.append(q)
    P['lampe'] = [boule((x, -.1080 + s * .0076, .1510), .0026, LAMP(0xffd060, 'a'), (1, .8, 1), 1) for x in np.linspace(-.036, .036, 7) for s in (1, -1)] + [boule(tuple(np.array(T(s * .0440, b_, .0056))), .0024, LAMP(0xffd060, 'a'), sub=1) for s in (1, -1) for b_ in np.linspace(-.024, .024, 5)]
    P['gros'] = [turn([(0, .0084), (.0060, .0080), (.0110, .0056), (.0130, .0001)], LAMP(0xff3020, 'b'), 18, 'z', (.0330, -.112, .1540))]; c += [turn([(-.002, .0098), (.0016, .0098), (.0024, .0084)], L_, 20, 'z', (.0330, -.112, .1530))]; pv['gros'] = (.0330, -.112, .1540); pv['lampe'] = tuple(A)
    # réceptacle : bac bordé de laiton et son tas de pièces
    c += [prof([(-.034, .044), (-.004, .044), (.004, .050), (.006, .058), (.001, .058), (-.001, .052), (-.006, .0485), (-.034, .0485)], .078, L_, 0, .0008)] + [prof([(-.034, .044), (-.004, .044), (.004, .050), (.006, .058), (-.006, .064), (-.034, .066)], .0040, C_, s * .0400, .0008) for s in (1, -1)]
    pi = []
    for _ in range(46):
        x, y = R7.uniform(-.033, .033), R7.uniform(-.029, -.004); z = .0498 + .0105 * max(0, 1 - (x / .036) ** 2) * R7.uniform(.2, 1) * (1 - abs(y + .018) * 22); d = nz_(R7.normal(size=3) * (.5, .5, .1) + (0, 0, 1)); pi.append(oriente(turn([(-.0007, .0058), (-.0002, .0062), (.0002, .0062), (.0007, .0058)], ORCL(), 12, 'z'), (x, y, z), d))
    P['tas'] = pi; pv['tas'] = (0, -.016, .0490)
    # bras : moyeu, tige chromée, boule rouge
    p0, B = np.array(FO.BP_), np.array(FO.BP_ + FO.BU); c += [turn([(.0560, .0200), (.0600, .0200), (.0625, .0165), (.0625, .0110)], L_, 28, 'x', (0, p0[1], p0[2])), turn([(.0560, .0225), (.0585, .0225)], C_, 28, 'x', (0, p0[1], p0[2]))]
    P['bras'] = [turn([(.0600, .0118), (.0720, .0118), (.0745, .0090), (.0745, .0001)], C_, 24, 'x', (0, p0[1], p0[2])), corde([p0 + (.001, 0, .004), p0 + (.006, 0, .030), p0 + (.011, 0, .066), B - (0, 0, .012)], [.0066, .0054, .0044, .0040], C_, 14, sub=4), turn([(-.0200, .0060), (-.0150, .0078), (-.0130, .0070)], L_, 18, 'z', tuple(B)), boule(B, .0158, SEPT(), sub=3)]; pv['bras'] = tuple(p0)
    # canon : gueule de distributeur, trois tubes de cuivre cerclés, couronne d'ampoules
    Z = .070; c += [turn([(-.170, .0420), (-.180, .0420), (-.186, .0360), (-.196, .0340)], C_, 34, 'y', (0, 0, Z)), turn([(-.194, .0315), (-.200, .0345), (-.206, .0315)], L_, 34, 'y', (0, 0, Z), cap=False)]
    for a in (math.pi / 2, math.pi / 2 + TAU / 3, math.pi / 2 - TAU / 3): x, z = math.cos(a) * .0155, Z + math.sin(a) * .0155; c += [turn([(-.186, .0128), (-.330, .0128), (-.338, .0142), (-.338, .0098), (-.300, .0092), (-.298, .0001)], CUIVRE(), 24, 'y', (x, 0, z), cap=False)]
    for y in (-.236, -.292): c += [turn([(y - .005, .0300), (y - .004, .0318), (y + .004, .0318), (y + .005, .0300), (y + .005, .0240), (y - .005, .0240), (y - .005, .0300)], C_, 34, 'y', (0, 0, Z), cap=False)]
    c += [turn([(-.322, .0290), (-.326, .0350), (-.342, .0380), (-.350, .0365), (-.348, .0305), (-.322, .0290)], R_, 36, 'y', (0, 0, Z), cap=False), turn([(-.345, .0372), (-.352, .0362), (-.350, .0300)], L_, 36, 'y', (0, 0, Z), cap=False)]; P['ampA'] = [boule((math.cos(a) * .0378, -.335, Z + math.sin(a) * .0378), .0034, LAMP(0xffd060, 'a'), sub=1) for a in np.arange(0, TAU, TAU / 8)]; P['ampB'] = [boule((math.cos(a) * .0378, -.335, Z + math.sin(a) * .0378), .0034, LAMP(0xffd060, 'a'), sub=1) for a in np.arange(TAU / 16, TAU, TAU / 8)]; pv.update(ampA=(0, -.335, Z), ampB=(0, -.335, Z))
    # garde-main de noyer, châssis
    c += [prof([(-.180, .012), (-.180, .034), (-.200, .040), (-.300, .040), (-.312, .032), (-.306, .018), (-.200, .008)], .038, N_, b=.007), prof([(-.176, .010), (-.182, .010), (-.182, .036), (-.176, .036)], .042, L_, b=.001), box((.034, .150, .012), (0, -.096, .008), S_, b=.003)] + chassis(N_, L_) + guidon(-.300, Z + .030, FO.BV, L_)
    P['corps'] = c
    return P, dict(bouche=(0, -.356, Z), ejection=(.03, -.05, .1), viseur=(0, 0, FO.BV)), 'rifle', pv, ('roul0', 'roul1', 'roul2', 'tas')


# ================================================================== LE FLIPPER
def flipper():
    W_, C_, L_, N_, S_, V_ = CABI(), CHR2(), LAIT(), NOYER(), SOMBRE(), CAOR(); c, P, pv = [], {}, {}
    # plateau incliné vers le joueur : repère local (x, avancée y, hauteur)
    y0, y1, z0, z1 = -.030, -.236, .0680, .0920; zp = lambda y: z0 + (z1 - z0) * (y - y0) / (y1 - y0); inc = math.degrees(math.atan2(z1 - z0, y0 - y1)); Q = lambda x, y, h=0.: (x, y, zp(y) + h)
    c += [box((.110, .2070, .0040), (0, (y0 + y1) / 2, zp((y0 + y1) / 2) - .002), PLAT(), (-inc, 0, 0))]
    for s in (1, -1): c += [prof([(y0 + .006, .030), (y0 + .006, zp(y0) + .0200), (y0 - .004, zp(y0) + .0230), (y1 + .006, zp(y1) + .0240), (y1 - .008, zp(y1) + .0240), (y1 - .008, .040), (y1 + .060, .022)], .0070, W_, s * .0580, .0016), prof([(y0 + .0066, zp(y0) + .0180), (y0 + .0066, zp(y0) + .0222), (y0 - .004, zp(y0) + .0252), (y1 - .0086, zp(y1) + .0262), (y1 - .0086, zp(y1) + .0236), (y0 - .004, zp(y0) + .0226)], .0084, C_, s * .0580, .0005)]
    c += [prof([(-.0580, .030), (.0580, .030), (.0580, zp(y0) + .0200), (-.0580, zp(y0) + .0200)], .0070, W_, y0 + .0030, .0014, axis='y'), box((.112, .200, .010), (0, -.132, .042), W_, b=.003), box((.1180, .0076, .0034), (0, y0 + .003, zp(y0) + .0214), C_, b=.0006)]
    # flammes et étoiles peintes sur les flancs
    for s in (1, -1):
        for i in range(5): y = -.060 - i * .034; k = .010 + .0025 * (i % 2); c.append(prof([(y + .010, .046), (y + .004, .052 + k * .4), (y + .007, .056 + k), (y - .002, .054 + k * .6), (y - .006, .058 + k * 1.2), (y - .010, .052 + k * .4), (y - .014, .046)], .0008, PEIN(0xff7a18, 'o'), s * .0618, .0)); c.append(prof([(y + .005, .046), (y + .002, .052), (y - .003, .050 + k * .5), (y - .007, .052), (y - .010, .046)], .0008, PEIN(0xffe050, 'j'), s * .0621, .0))
    # décor du plateau : cible, soleil, couloirs, flèches lumineuses
    di = lambda x, y, r, m, h=.0004, n=26: oriente(turn([(0, r), (h, r), (h + .0001, .0001)], m, n, 'z'), Q(x, y), (0, math.sin(math.radians(inc)), math.cos(math.radians(inc))))
    c += [di(0, -.150, .034, PEIN(0xe83888, 'r')), di(0, -.150, .028, PEIN(0x2838a8, 'b'), .0006), di(0, -.150, .0215, PEIN(0xffb020, 'j2'), .0008), di(0, -.150, .0150, PEIN(0xe83888, 'r'), .0010)]
    for i in range(12): a = i / 12 * TAU; c.append(box((.0024, .0100, .0004), Q(math.cos(a) * .0245, -.150 + math.sin(a) * .0245, .0008), PEIN(0xffe050, 'j'), (-inc, 0, math.degrees(a) + 90)))
    for x, col in ((-.024, 0x40e0ff), (-.012, 0x60ff70), (0, 0xffe040), (.012, 0xff9030), (.024, 0xff4060)): q = prof([(-.0032, -.005), (.0032, -.005), (.0032, .001), (.0052, .001), (0, .0062), (-.0052, .001), (-.0032, .001)], .0008, LAMP(col, 'f%x' % col), 0, axis='z'); c.append(tord(q, FM.rz(-x * 700), Q(x, -.100 - .010 * math.cos(x * 60), .0006)))
    # guides chromés, frondes, cibles tombantes, rampe
    for s in (1, -1): c += [corde([Q(s * .036, -.098, .005), Q(s * .036, -.074, .005), Q(s * .0205, -.0580, .005)], [.0011] * 3, C_, 7), prof([(s * .0310, -.096), (s * .0310, -.080), (s * .0225, -.0690)], .0070, V_, zp(-.082) + .004, .0010, axis='z'), di(s * .0280, -.0830, .0024, LAMP(0xffffff, 'w'), .0078, 12)] + [corde([Q(s * .0440, y, .004) for y in (-.058, -.120, -.170)], [.0012] * 3, C_, 7)]
    c += [box((.0070, .0024, .0080), Q(-.0420 + i * .0002, -.150 - i * .0095, .004), PEIN((0xff3040, 0xffffff, 0x30b0ff, 0xffd030)[i], 'c%d' % i), (0, 0, 90)) for i in range(4)]
    c += [corde([Q(x + .0030 * k, y, h) for x, y, h in ((-.028, -.118, .006), (-.032, -.160, .012), (-.024, -.204, .017), (0, -.218, .018), (.026, -.204, .016), (.036, -.170, .010), (.0365, -.128, .006))], [.0010] * 7, C_, 6, sub=5) for k in (-1, 1)] + [corde([Q(x, y, 0), Q(x, y, h)], [.0008] * 2, C_, 5) for x, y, h in ((-.032, -.160, .011), (0, -.2165, .017), (.034, -.176, .010))]
    # champignons : socle, collerette, chapeau lumineux
    bu = [(-.0170, -.158, 0xff3848), (.0170, -.158, 0x38a8ff), (0, -.190, 0xffc828)]
    for i, (x, y, col) in enumerate(bu):
        N = (0, math.sin(math.radians(inc)), math.cos(math.radians(inc))); c += [oriente(turn([(0, .0078), (.0040, .0070), (.0080, .0070)], CREM(), 20, 'z'), Q(x, y), N), oriente(turn([(.0030, .0094), (.0042, .0100), (.0054, .0094)], C_, 22, 'z', cap=False), Q(x, y), N)]; P[f'cap{i}'] = [oriente(turn([(.0080, .0096), (.0100, .0100), (.0124, .0074), (.0136, .0001)], LAMP(col, 'k%d' % i), 22, 'z'), Q(x, y), N), oriente(turn([(.0134, .0030), (.0144, .0001)], PEIN(0xffffff, 'bl'), 10, 'z'), Q(x, y), N)]; pv[f'cap{i}'] = Q(x, y)
    # batteurs
    for n_, s in (('batg', 1), ('batd', -1)):
        a = np.array(Q(s * .0190, -.0560, .0056)); b = np.array(Q(s * .0035, -.0440, .0056)); d = b - a; o = [corde([a - d * .10, a, a + d * .5, b, b + d * .06], [.0036, .0044, .0036, .0026, .0014], PEIN(0xf4f0e4, 'bat'), 12, .95, sub=2), corde([a - d * .12, a, a + d * .5, b, b + d * .10], [.0040, .0050, .0041, .0031, .0018], V_, 12, .45, sub=2), boule(a + (0, 0, .0040), .0024, C_, sub=2)]; P[n_] = o; pv[n_] = tuple(a)
    # bille en jeu, réserve de six billes dans leur gouttière vitrée
    P['jeu'] = [boule(Q(.0100, -.120, .0048), .0048, BILL(), sub=2)]; pv['jeu'] = Q(.0100, -.120, .0048)
    for i in range(6): p = Q(.0505, -.060 - i * .0112, .0050); P[f'bille{i}'] = [boule(p, .0050, BILL(), sub=2)]; pv[f'bille{i}'] = p
    c += [corde([Q(.0445, -.052, .0072), Q(.0445, -.200, .0072)], [.0009] * 2, C_, 6)]
    P['vitre_v'] = [prof([(y0 + .002, zp(y0) + .0195), (y0 + .002, zp(y0) + .0203), (y1 + .002, zp(y1) + .0203), (y1 + .002, zp(y1) + .0195)], .1080, VIT(), 0)]; pv['vitre_v'] = (0, -.13, .09)
    # fronton : caisson, écran des scores, couronne d'ampoules
    yb = y1 - .0080; c += [prof([(-.0610, .078), (-.0610, .172), (-.0480, .1850), (-.0200, .1900), (.0200, .1900), (.0480, .1850), (.0610, .172), (.0610, .078)], .0180, W_, yb - .004, .0020, axis='y'), prof([(-.0560, .1140), (-.0560, .1690), (-.0450, .1800), (-.0190, .1846), (.0190, .1846), (.0450, .1800), (.0560, .1690), (.0560, .1140)], .0020, C_, yb + .0055, .0004, axis='y')]
    P['ecran'] = [prof([(-.0500, .1290), (-.0500, .1660), (.0500, .1660), (.0500, .1290)], .0010, PEIN(0x140a20, 'ec'), yb + .0072, axis='y')]; pv['ecran'] = (0, yb + .0072, .1475)
    et = [(math.cos(a) * r, .1755 + math.sin(a) * r) for a, r in ((math.pi / 2 + i * math.pi / 5, .0070 if i % 2 == 0 else .0030) for i in range(10))]; c += [prof(et, .0030, ORCL(), yb + .0075, axis='y')] + [prof([(s * .012, .1722), (s * .040, .1700), (s * .043, .1735), (s * .014, .1790)], .0022, PEIN(0xe83888, 'r'), yb + .0070, axis='y') for s in (1, -1)]
    lum = [(-.0530, z) for z in np.linspace(.120, .166, 5)] + [(.0530, z) for z in np.linspace(.120, .166, 5)] + [(x, .1215) for x in np.linspace(-.042, .042, 7)]; P['ampA'] = [boule((x, yb + .0070, z), .0026, LAMP(0xffe090, 'c'), sub=1) for x, z in lum[::2]]; P['ampB'] = [boule((x, yb + .0070, z), .0026, LAMP(0xff5080, 'd'), sub=1) for x, z in lum[1::2]]; pv.update(ampA=(0, yb, .145), ampB=(0, yb, .145))
    # canon de lancement : tube chromé, anneaux de caoutchouc rouge
    Z = .056; c += [turn([(y1 + .010, .0240), (y1 - .012, .0240), (y1 - .016, .0190), (-.340, .0180), (-.346, .0205), (-.356, .0205), (-.360, .0185), (-.360, .0130), (-.300, .0120), (-.298, .0001)], C_, 32, 'y', (0, 0, Z), cap=False)] + [turn([(y - .0042, .0184), (y - .0030, .0222), (y + .0030, .0222), (y + .0042, .0184)], V_, 28, 'y', (0, 0, Z), cap=False) for y in (-.268, -.300, -.332)]
    c += [prof([(-.196, .012), (-.202, .036), (-.300, .040), (-.314, .032), (-.306, .018), (-.226, .008)], .036, N_, b=.007), prof([(-.312, .028), (-.318, .028), (-.318, .042), (-.312, .042)], .030, L_, b=.001)]
    # entonnoir à billes sur le flanc, lance-billes à ressort
    F = np.array(FO.FE); c += [turn([(.0030, .0185), (.0020, .0200), (.0005, .0195), (-.0110, .0092), (-.0240, .0080), (-.0240, .0066), (-.0105, .0076), (.0030, .0180)], L_, 30, 'z', tuple(F), cap=False), corde([F + (0, 0, -.020), F + (-.004, .002, -.032), F + (-.014, .004, -.038)], [.0082, .0080, .0074], L_, 14, sub=4)] + [corde([F + (math.cos(a) * .0190, math.sin(a) * .0190, .0022) for a in np.linspace(0, TAU, 34)], [.0014] * 34, C_, 7, cap=False)]
    K = np.array(FO.FK); c += [turn([(y0 + .0050, .0125), (y0 + .0085, .0125), (y0 + .0100, .0100), (y0 + .0160, .0084)], C_, 24, 'y', (K[0], 0, K[2] - .0020))]
    P['piston'] = [tige((K[0], y0 - .004, K[2] - .002), (K[0], K[1] - .004, K[2] - .002), .0034, C_, 10), corde([(K[0] + math.cos(a) * .0058, -.0130 + a * .00048, K[2] - .002 + math.sin(a) * .0058) for a in np.arange(0, TAU * 7.5, .42)], [.0011] * len(np.arange(0, TAU * 7.5, .42)), L_, 5), turn([(K[1] - .0080, .0060), (K[1] - .0060, .0100), (K[1] + .0020, .0128), (K[1] + .0070, .0120), (K[1] + .0095, .0070), (K[1] + .0100, .0001)], SEPT(), 26, 'y', (K[0], 0, K[2] - .002)), turn([(K[1] - .0110, .0072), (K[1] - .0070, .0080)], C_, 18, 'y', (K[0], 0, K[2] - .002))]; pv['piston'] = tuple(K)
    B = np.array(FO.FB); [P.update({f'bil{i}': [boule(B, .0078, BILL(), sub=3)]}) or pv.update({f'bil{i}': tuple(B)}) for i in range(3)]
    # bouton de batteur, châssis, œilleton
    c += [turn([(.0600, .0066), (.0640, .0066), (.0650, .0050), (.0650, .0001)], SEPT(), 18, 'x', (0, -.066, .058)), turn([(.0600, .0084), (.0622, .0084)], C_, 20, 'x', (0, -.066, .058)), box((.034, .120, .014), (0, -.075, .022), S_, b=.003), prof([(-.034, .014), (-.040, .036), (.004, .036), (.016, .014)], .030, L_, b=.003)] + chassis(N_, L_) + guidon(yb - .006, .188, FO.FV, L_)
    P['corps'] = c
    return P, dict(bouche=(0, -.366, Z), ejection=(.03, -.05, .1), viseur=(0, 0, FO.FV)), 'rifle', pv, ('bil0', 'bil1', 'bil2', 'jeu', 'ecran', 'vitre_v') + tuple(f'bille{i}' for i in range(6))


# ================================================================== LA CHAMBRE NOIRE
def cadre_(w, h, e, ep, y, z, m, b=.0008):
    """cadre rectangulaire dans le plan xz : largeur, hauteur extérieures, bord e, épaisseur ep"""
    return [box((w, ep, e), (0, y, z + s * (h - e) / 2), m, b=b) for s in (1, -1)] + [box((e, ep, h - 2 * e), (s * (w - e) / 2, y, z), m, b=b) for s in (1, -1)]


def chambre():
    A_, L_, N_, S_, C_ = ACAJ(), LAIT(), NOYER(), SOMBRE(), CUIVRE(); c, P, pv = [], {}, {}; Z = float(FO.CP[2]); yp = float(FO.CP[1])
    # corps arrière : caisson d'acajou cerclé de laiton, fente du châssis
    c += cadre_(.112, .104, .0085, .026, yp - .022, Z, A_, .0014) + cadre_(.112, .104, .0085, .010, yp + .0130, Z, A_, .0014) + [box((.112, .012, .0050), (0, yp + .0010, Z + s * .0494), A_, b=.0008) for s in (1, -1)] + [box((.0050, .012, .094), (-.0535, yp + .0010, Z), A_, b=.0008)]
    c += [box((.0140, .0400, .0140), (sx * .0508, yp - .009, Z + sz * .0468), L_, b=.0016) for sx in (1, -1) for sz in (1, -1)] + [boule((sx * .0582, yp - .009 + dy, Z + sz * .0468), .0017, L_, (.6, 1, 1), 1) for sx in (1, -1) for sz in (1, -1) for dy in (-.012, .012)] + cadre_(.0960, .0880, .0030, .0040, yp + .0190, Z, L_, .0005)
    P['depoli'] = [box((.0900, .0016, .0820), (0, yp + .0180, Z), DEPO())]; pv['depoli'] = (0, yp + .0180, Z)
    c += [box((.0006, .0004, .0820), (x, yp + .0190, Z), ENCRE()) for x in (-.0225, 0, .0225)] + [box((.0900, .0004, .0006), (0, yp + .0190, Z + z), ENCRE()) for z in (-.0205, 0, .0205)]
    # plaque en place (brûlée) et plaque neuve
    for n_, m in (('plaque', BRUL()), ('plaque2', PLAQ())):
        x = float(FO.CT[0]); P[n_] = [box((.0980, .0066, .0830), (-.001, yp + .0010, Z), m, b=.0008), box((.0110, .0100, .0880), (.0530, yp + .0010, Z), A_ if n_ == 'plaque2' else m, b=.0014), box((.0140, .0040, .0300), (.0640, yp + .0010, Z), L_, b=.0012), cercle((x + .0010, yp + .0010, Z), .0070, .0017, L_, 'y', 20)] + cadre_(.0860, .0730, .0030, .0076, yp + .0010, Z, L_ if n_ == 'plaque2' else m, .0004); pv[n_] = tuple(FO.CP)
        if n_ == 'plaque': P[n_] += [boule((R7.uniform(-.036, .036), yp + .0044, Z + R7.uniform(-.03, .03)), R7.uniform(.002, .005), BRUL(), (1, .25, 1), 1) for _ in range(12)]
    # soufflet : sept plis mobiles, chacun en accordéon
    ya, yb = yp - .0350, -.2060; n = FO.NS
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n; RG = []
        for k, (u, g) in enumerate(((0, .0), (.5, .0052), (1.0, .0))):
            t = t0 + (t1 - t0) * (u * 1.16 - .08); w = (.0465 + (.0330 - .0465) * t) + g; h = (.0425 + (.0320 - .0425) * t) + g; y = ya + (yb - ya) * t; e = .006; RG.append([Vector(q) for q in ((w - e, y, Z + h), (w, y, Z + h - e), (w, y, Z - h + e), (w - e, y, Z - h), (-w + e, y, Z - h), (-w, y, Z - h + e), (-w, y, Z + h - e), (-w + e, y, Z + h))])
        P[f'souf{i}'] = [loft(RG, SOUF(), capt=False, capb=False)]; pv[f'souf{i}'] = (0, float(ya + (yb - ya) * (t0 + t1) / 2), Z)
    # corps avant : planchette, objectif de laiton, bagues, lentille, tirette, viseur à cadre
    f = [box((.0800, .0110, .0780), (0, -.2120, Z), A_, b=.0018)] + cadre_(.0820, .0800, .0040, .0130, -.2120, Z, L_, .0006) + [turn([(-.2160, .0330), (-.2210, .0330), (-.2230, .0285), (-.2420, .0275), (-.2440, .0300), (-.2520, .0300), (-.2540, .0270), (-.2780, .0262), (-.2800, .0305), (-.2980, .0325), (-.3020, .0315), (-.3010, .0275), (-.2860, .0250)], L_, 40, 'y', (0, 0, Z), cap=False), turn([(-.2860, .0252), (-.2905, .0190), (-.2925, .0100), (-.2930, .0001)], LENT(), 32, 'y', (0, 0, Z))]
    f += [box((.0020, .0070, .0030), (math.cos(a) * .0302, -.2480, Z + math.sin(a) * .0302), L_, (0, -math.degrees(a), 0), .0003) for a in np.arange(0, TAU, TAU / 26)] + [boule((math.cos(a) * .0300, -.2212, Z + math.sin(a) * .0300), .0020, L_, (1, .6, 1), 1) for a in np.arange(.4, TAU, TAU / 6)] + [turn([(-.2660, .0272), (-.2640, .0288), (-.2620, .0272)], C_, 34, 'y', (0, 0, Z), cap=False), corde([(.0230, -.2300, Z + .0180), (.0340, -.2300, Z + .0290), (.0360, -.2290, Z + .0400)], [.0018, .0015, .0015], L_, 7), boule((.0362, -.2290, Z + .0420), .0034, L_, sub=2)]
    f += [box((.0100, .0120, .0120), (0, -.2140, Z + .0450), L_, b=.0010), corde([(0, -.2140, Z + .050), (0, -.2140, FO.CV - .0150)], [.0024, .0016], L_, 8)] + [corde([(sx * .0190, -.2140, FO.CV - .0130 * s), (sx * .0190, -.2140, FO.CV + .0130 * s)], [.0010] * 2, L_, 6) for sx in (1, -1) for s in (1,)] + [corde([(-.0190, -.2140, FO.CV + s * .0130), (.0190, -.2140, FO.CV + s * .0130)], [.0010] * 2, L_, 6) for s in (1, -1)] + [tige((-.0190, -.2140, FO.CV), (-.0040, -.2140, FO.CV), .0006, L_, 5), tige((.0040, -.2140, FO.CV), (.0190, -.2140, FO.CV), .0006, L_, 5), tige((0, -.2140, FO.CV - .0130), (0, -.2140, FO.CV - .0036), .0006, L_, 5), boule((0, -.2140, FO.CV), .0011, LAMP(0xff5030, 'g'), sub=1)]
    P['avant'] = f; pv['avant'] = (0, -.2120, Z)
    # base : chariot d'acajou, crémaillères de laiton, molettes
    c += [box((.0720, .2020, .0090), (0, -.1300, Z - .0560), A_, b=.0016)] + [box((.0060, .1900, .0050), (s * .0260, -.1300, Z - .0500), L_, b=.0006) for s in (1, -1)] + [box((.0070, .0012, .0022), (s * .0260, y, Z - .0470), L_) for s in (1, -1) for y in np.arange(-.2140, -.050, .0062)] + [turn([(.0360, .0050), (.0440, .0050), (.0450, .0120), (.0530, .0120), (.0540, .0050), (.0545, .0001)], L_, 24, 'x', (0, -.1880, Z - .0560))]
    c += [corde([(s * .0400, yp - .020, Z + .0350), (s * .0420, -.110, Z - .0050), (s * .0395, -.170, Z - .0480)], [.0020, .0018, .0020], L_, 7, .5) for s in (-1,)]
    # poire de caoutchouc rouge et son tuyau
    B = np.array(FO.CPO); P['poire'] = [corde([B + (0, .0260, 0), B + (0, .0200, 0), B + (0, .0080, 0), B + (0, -.0060, 0), B + (0, -.0170, 0), B + (0, -.0240, 0), B + (0, -.0310, 0)], [.0020, .0110, .0178, .0190, .0140, .0072, .0052], CAOR(), 22, sub=3), turn([(-.0330, .0062), (-.0300, .0070), (-.0270, .0062)], L_, 18, 'y', tuple(B))]; pv['poire'] = tuple(B - (0, .030, 0))
    c += [corde([B + (0, -.0320, 0), B + (-.004, -.0480, .006), B + (-.016, -.0620, .020), (.0440, -.2060, .0720), (.0330, -.2140, .0800)], [.0034] * 5, CAOR(), 9, sub=5), corde([B + (-.0200, -.030, .0060), B + (-.0080, -.030, .0020)], [.0030, .0030], L_, 8), box((.0240, .0100, .0060), tuple(B + (-.0290, -.030, .0100)), L_, b=.001)]
    # éclair au magnésium : potence, coupe d'argent, ampoule à filament
    G = np.array([-.0720, -.1100, .1960]); c += [corde([(-.0520, yp - .022, Z + .0300), (-.0680, yp - .030, Z + .0420), (-.0720, -.0960, .160), G + (0, .0140, -.010)], [.0044, .0040, .0036, .0036], L_, 10, sub=5), box((.0080, .0220, .0260), (-.0580, yp - .022, Z + .0280), L_, b=.0012), turn([(.0240, .0075), (.0180, .0100), (.0040, .0110), (.0000, .0100)], L_, 24, 'y', tuple(G)), turn([(.0020, .0100), (-.0060, .0230), (-.0180, .0330), (-.0290, .0375), (-.0300, .0365), (-.0185, .0318), (-.0070, .0215), (-.0010, .0001)], MAGN(), 36, 'y', tuple(G), cap=False), turn([(-.0285, .0378), (-.0300, .0386), (-.0312, .0374)], L_, 36, 'y', tuple(G), cap=False)]
    P['ampoule'] = [turn([(-.0010, .0050), (-.0060, .0060), (-.0140, .0098), (-.0210, .0090), (-.0265, .0050), (-.0280, .0001)], AMPB(), 20, 'y', tuple(G))]; pv['ampoule'] = tuple(G)
    # fût, garde-main, châssis
    c += [prof([(-.030, .010), (-.030, .044), (-.232, .044), (-.232, .030), (-.216, .010)], .034, N_, b=.004), prof([(-.180, .010), (-.190, .000), (-.284, .000), (-.296, .010), (-.290, .030), (-.236, .040), (-.186, .040)], .038, N_, b=.008), prof([(-.292, .008), (-.300, .008), (-.300, .026), (-.292, .030)], .034, L_, b=.001), box((.040, .0400, .0060), (0, -.052, .0480), L_, b=.001)] + chassis(N_, L_)
    P['corps'] = c
    return P, dict(bouche=(0, -.3060, Z), ejection=(.03, -.05, .1), viseur=(0, 0, FO.CV)), 'rifle', pv, ('plaque', 'plaque2', 'depoli', 'poire')


# ================================================================== LE PAON
def plume(L, k=1., grand=True, n=15):
    """plume de paon dressée le long de +z, ocelle face à +y"""
    B_ = BARB(); o = [corde([(0, 0, 0), (0, .0006, L * .5), (0, 0, L * .86)], [.0014 * k, .0010 * k, .0005 * k], PBLA() if grand else PROU(), 5)]
    for i in range(n):
        t = .16 + .72 * i / n; z = L * t; w = (.0070 + .0090 * math.sin(t * 2.4)) * k
        for s in (1, -1): o.append(corde([(0, -.0002, z), (s * w * .55, .0004 * (i % 3), z + w * .55), (s * w, -.0006 * (i % 2), z + w * 1.15)], [.0005 * k, .0013 * k, .0002 * k], B_, 4, .35))
    # couronne de barbes autour de l'œil
    c = np.array([0, 0, L * .86]); el = lambda a, b, m, y, dz=0.: moved(turn([(-.0006, 1.), (.0004, 1.), (.0007, .0001)], m, 20 if grand else 14, 'y'), (0, y, float(c[2]) + dz), s=(a, 1, b))
    for i in range(18 if grand else 10): a = -.5 + i / (17 if grand else 9) * (math.pi + 1); d = np.array([math.cos(a), 0, math.sin(a)]); o.append(corde([c + d * .0075 * k, c + d * .0125 * k, c + d * (.0165 + .0020 * (i % 2)) * k], [.0016 * k, .0018 * k, .0002 * k], B_, 4, .35))
    o += [el(.0112 * k, .0132 * k, OC(0xb87828, 'b'), .0004), el(.0092 * k, .0108 * k, OC(0xe8c040, 'o'), .0010), el(.0076 * k, .0088 * k, OC(0x18b0a0, 't'), .0016, -.0006 * k), el(.0044 * k, .0048 * k, OC(0x0c1470, 'n'), .0022, -.0016 * k)]
    return o


def paon():
    B_, V_, L_, N_, D_ = PBLE(), PVER(), LAIT(), NOYER(), DORE(); c, P, pv = [], {}, {}
    # perchoir : branche dorée et torsadée qui sert de canon, bagues, embout
    Z = .040; c += [turn([(.012, .0130), (-.060, .0120), (-.200, .0115), (-.330, .0115), (-.336, .0150), (-.350, .0165), (-.356, .0150), (-.356, .0090), (-.320, .0085), (-.318, .0001)], D_, 26, 'y', (0, 0, Z), cap=False)] + [corde([(math.cos(a0 + t * 13) * .0128, .004 - t * .325, Z + math.sin(a0 + t * 13) * .0128) for t in np.linspace(0, 1, 56)], [.0022] * 56, L_, 6) for a0 in (0, math.pi)] + [turn([(y - .005, .0120), (y - .003, .0172), (y + .003, .0172), (y + .005, .0120)], L_, 26, 'y', (0, 0, Z), cap=False) for y in (-.026, -.182, -.304)]
    c += [prof([(-.186, .010), (-.196, .004), (-.292, .004), (-.302, .014), (-.296, .030), (-.190, .032)], .035, N_, b=.008)]
    # plumes d'or autour de la gueule
    c += [corde([(math.cos(a) * .0140, -.326, Z + math.sin(a) * .0140), (math.cos(a) * .0200, -.344, Z + math.sin(a) * .0200), (math.cos(a) * .0270, -.352, Z + math.sin(a) * .0270)], [.0020, .0034, .0004], D_, 7, .4, sub=3) for a in np.arange(0, TAU, TAU / 10)]
    # corps : poitrail tourné vers le joueur, ventre, croupion
    c += [corde([(0, .030, .088), (0, .018, .087), (0, -.010, .084), (0, -.050, .084), (0, -.095, .088), (0, -.135, .092), (0, -.160, .092)], [.0120, .0260, .0350, .0370, .0320, .0220, .0120], B_, 24, 1.02, .0012, 60, sub=4), corde([(0, .010, .064), (0, -.040, .060), (0, -.095, .068)], [.0160, .0240, .0140], V_, 16, .7, .0010, 60, sub=4)]
    # plumage du dos et du poitrail : petites plumes serrées, bleu puis vert doré vers la croupe
    ry_ = lambda y: float(np.interp(y, [-.160, -.135, -.095, -.050, -.010, .018, .026], [.0135, .0235, .0335, .0385, .0365, .0275, .0190])); zc = lambda y: float(np.interp(y, [-.160, -.095, -.050, .018], [.092, .088, .084, .087]))
    for i in range(17):
        y = .022 - i * .0100; r = ry_(y); m_ = max(5, int(r * 330))
        for k in range(m_):
            a = -1.75 + (k + .5 * (i % 2)) / m_ * 3.5; e = .0052 + .0012 * (i % 3 == 0); d = np.array([math.sin(a), .55 if y < .005 else .95, math.cos(a)]); p = np.array([math.sin(a) * r * .985, y, zc(y) + math.cos(a) * r])
            c.append(oriente(flat(boule((0, 0, 0), e, (B_ if i < 6 else V_ if (i + k) % 4 else BARB()), sub=1), (0, 0, 0), (.95, 1.55, .26)), p, d, up=(0, 1, 0)))
    # ailes repliées : couvertures bronze en tuiles, miroir vert, longues rémiges rousses
    for s in (1, -1):
        c += [corde([(s * .0300, -.004, .092), (s * .0365, -.034, .088), (s * .0345, -.080, .086), (s * .0250, -.128, .088)], [.0060, .0110, .0100, .0030], PAIL(), 12, 1.5, .0003, 90, sub=4, up=(s * 1., 0, .2))]
        for i in range(7):
            for j in range(5):
                y = -.010 - i * .0125 - j * .0025; ec = (j - 2.0) * .0082; x = float(np.interp(y, [-.12, -.08, -.034, -.004], [.0310, .0445, .0470, .0370])) - .0022 * abs(j - 2) ** 1.5; m = V_ if j == 0 else B_ if j == 1 and i > 1 else PAIL()
                c.append(oriente(flat(boule((0, 0, 0), .0072, m, sub=1), (0, 0, 0), (.70, 1.50, .20)), (s * x, y, .0885 - ec), (s, .22, -.10 * (j - 2)), up=(0, 1, .12)))
        c += [corde([(s * (.0415 - j * .001), -.078, .092 - j * .0052), (s * (.0370 - j * .001), -.118, .092 - j * .0046), (s * .0270, -.158 - j * .003, .094 - j * .0040)], [.0034, .0050, .0006], PROU() if j else V_, 7, .30, sub=3, up=(s * 1., 0, .2)) for j in range(6)]
    # pattes et serres agrippées au perchoir
    for s in (1, -1):
        c += [corde([(s * .0130, -.040, .062), (s * .0190, -.046, .052), (s * .0165, -.050, .048)], [.0050, .0034, .0032], PBEC(), 9, 1, .0004, 200, sub=3)]
        for j, dy in enumerate((-.012, 0, .012)): c += [corde([(s * .0165, -.050 + dy * .4, .050), (s * .0172, -.050 + dy, .040), (s * .0120, -.050 + dy * 1.2, .0275), (s * .0050, -.050 + dy * 1.2, .0255)], [.0032, .0030, .0026, .0010], PBEC(), 8, 1, .0004, 200, sub=3), cone((s * .0055, -.050 + dy * 1.2, .0256), (-s, 0, .35), .0070, .0014, SOMBRE(), 6)]
    # roue : base de duvet, petites plumes fixes, sept grandes plumes-projectiles
    O = np.array([0, -.150, .092]); c += [boule(O, .0230, V_, (1.25, .6, 1.0), 3)]
    pose = lambda L, a, dy, t=-7.: [tord(q, np.array(FM.lean(0)) @ np.array(FM.ry(a)) @ np.array(FM.lean(-t)), O + (0, dy, 0)) for q in L]
    for i, a in enumerate(np.linspace(-84, 84, 11)): c += pose(plume(.070 + .004 * (i % 2), .92, False, 10), a, .0050 + .0008 * (i % 2))
    c += [q for a in np.linspace(-88, 88, 15) for q in pose([corde([(0, 0, .012), (0, 0, .040), (0, 0, .074)], [.0030, .0066, .0024], PROU(), 7, .16, up=(0, 1, 0))], a, -.0050, -3.)]
    for i, a in enumerate(FO_A): P[f'plume{i}'] = pose(plume(.110, 1.28, True, 17), a, -.0010 - .0012 * (i % 2)); pv[f'plume{i}'] = tuple(O)
    # cou articulé, tête, aigrette, bec
    Q, pq = segs('cou', FO.PK, FO.PL_, [.0225, .0165, .0132, .0112, .0100, .0092], B_, 16, up=(0, 1, .2), relief=.0010); P.update(Q); pv.update(pq); H = np.array(FO.PT)
    te = [corde([H + (0, -.0130, .0020), H + (0, -.0080, .0032), H + (0, .0020, .0034), H + (0, .0110, .0016), H + (0, .0170, 0)], [.0062, .0112, .0122, .0092, .0056], B_, 18, 1.02, .0004, 200, sub=3), corde([H + (0, .0150, .0010), H + (0, .0210, .0012), H + (0, .0280, -.0010), H + (0, .0325, -.0050)], [.0052, .0042, .0026, .0005], PBEC(), 10, .9, sub=3)]
    for s in (1, -1): te += [flat(boule(H + (s * .0092, .0070, .0072), .0052, PBLA(), sub=2), H + (s * .0092, .0070, .0072), (.34, 1.7, .30)), flat(boule(H + (s * .0098, .0050, -.0030), .0052, PBLA(), sub=2), H + (s * .0098, .0050, -.0030), (.34, 1.3, .36)), corde([H + (s * .0112, -.0050, .0030), H + (s * .0116, .0040, .0022), H + (s * .0086, .0160, .0010)], [.0012, .0022, .0008], ENCRE(), 6, sub=3), boule(H + (s * .0108, .0060, .0026), .0030, smart('f_iris', 0xc06018, 0x7a3008, vs=200, rough=.06), sub=2), boule(H + (s * .0128, .0064, .0028), .0017, PUP(), sub=1)]
    for a in np.linspace(-34, 34, 7): d = np.array([math.sin(math.radians(a)) * .35, -.30 + math.sin(math.radians(a)) * .75, math.cos(math.radians(a))]); b = H + (0, -.0020, .0130); te += [corde([b, b + d * .0140, b + d * .0260], [.0007, .0005, .0005], PBLA(), 5), oriente(flat(boule((0, 0, 0), .0042, V_, sub=1), (0, 0, 0), (1, .45, 1.3)), b + d * .0280, d)]
    P['tete'] = te; P['bec'] = [corde([H + (0, .0130, -.0036), H + (0, .0200, -.0038), H + (0, .0272, -.0052)], [.0044, .0032, .0006], PBEC(), 9, .55, sub=3), boule(H + (0, .0125, -.0040), .0042, GUEULE(), (1, 1, .5), 1)]; pv.update(tete=tuple(H), bec=tuple(H))
    # cornet de pop-corn : papier crème à rayures rouges, bord roulé, tas qui déborde ; PG au milieu de la prise
    G = np.array(FO.PG); r_ = lambda z: .0045 + .0295 * (z + .060) / .105; g = [turn([(-.062, .0001), (-.060, .0045), (-.030, r_(-.030)), (0, r_(0)), (.045, r_(.045)), (.0462, r_(.045) + .0012), (.0474, r_(.045)), (.0440, r_(.045) - .0022), (.0400, r_(.040) - .0030), (.0390, .0001)], CREM(), 40, 'z', tuple(G), cap=False)]
    for a in np.arange(0, TAU, TAU / 8): d = np.array([math.cos(a), math.sin(a), 0]); g.append(corde([G + d * (r_(z) + .0001) + (0, 0, z) for z in np.linspace(-.058, .0445, 8)], [.40 * r_(z) for z in np.linspace(-.058, .0445, 8)], ROUG(), 8, .055, sub=2, up=tuple(d)))
    for i in range(46):
        a = i * 2.39996; r = .0285 * math.sqrt((i + .5) / 46); q = G + np.array([math.cos(a) * r, math.sin(a) * r, .0440 + .0120 * (1 - (r / .0285) ** 2) + R7.uniform(-.0015, .0015)]); m = POPC() if i % 5 else GRAI()
        for j in range(4 if i % 5 else 1): g.append(boule(q + R7.normal(size=3) * .0030 * bool(i % 5), R7.uniform(.0034, .0048), m, sub=1))
    P['graines'] = g; pv['graines'] = tuple(G)
    # châssis, collier, œilleton
    c += [prof([(-.080, .012), (-.090, .030), (-.080, .046), (.004, .046), (.018, .028), (.016, .010)], .026, L_, b=.003)] + chassis(N_, L_) + guidon(-.176, .100, FO.PV, L_, .0105, LAMP(0x30ffc0, 'p'))
    P['corps'] = c
    return P, dict(bouche=(0, -.210, .150), ejection=(.03, -.05, .1), viseur=(0, 0, FO.PV)), 'rifle', pv, ('graines', 'tete', 'bec') + tuple(f'plume{i}' for i in range(7))


FO_A = (-76, 76, -51, 51, -26, 26, 0)        # ordre de départ des plumes : des bords vers le centre
ALL_F = dict(bandit=bandit, flipper=flipper, chambre=chambre, paon=paon); ALL_C.update(ALL_F)
if __name__ == '__main__':
    if sys.argv[1] == 'vue': vue(sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else None)
    else:
        for k in sys.argv[1:]: WP.ALL[k] = ALL_F[k]; WP.run(k, 1024)
