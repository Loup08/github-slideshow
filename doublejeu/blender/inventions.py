"""DOUBLE JEU — l'Atelier impossible : machine à écrire, théière, bocal de piranhas, bonsaï (modèles originaux).
usage : inventions.py <nom>…   cuisson et export      inventions.py vue <nom> [t]   aperçu sans cuisson"""
import curiosites as CU
from curiosites import *
import fpinvent as FN
R6 = np.random.default_rng(23)

EMN = lambda: smart('i_emailn', 0x121a1c, 0x0a1012, vs=10, rough=.13, rv=.05, wear=.55, wc=0x8a7a5a, wm=1., wsize=.0014, dirt=.3, dc=0x2a1c0c, bevel=.0016, aod=.03)
TOUC = lambda: smart('i_touche', 0xf2ead2, 0xdccda4, vs=60, rough=.18, dirt=.35, dc=0x7a5a30, aod=.008)
CAOU = lambda: smart('i_caout', 0x1c1b1c, 0x282527, vs=40, rough=.62, wear=.4, wc=0x4a4644, dirt=.4, dc=0x5a5048, aod=.02)
PAPI = lambda: smart('i_papier', 0xf6f0dc, 0xe6dcba, vs=30, rough=.8, dirt=.25, dc=0xa88a54, aod=.02)
RUBA = lambda: smart('i_ruban', 0x16121c, 0xa81420, vs=1, rough=.55, aod=.01)
CHRO = lambda: smart('i_chrome', 0xc8ccd0, 0x9a9ea4, vs=30, rough=.14, rv=.06, metal=1., wear=.3, wc=0xffffff, dirt=.45, dc=0x2c2a26, bevel=.0008, aod=.02)
PORC = lambda: smart('i_porcel', 0xf6f7f4, 0xe6eae8, vs=8, rough=.07, rv=.02, dirt=.18, dc=0x8a7a5a, aod=.03)
COBA = lambda: smart('i_cobalt', 0x1a3aa8, 0x0c1c64, vs=60, rough=.08, rv=.03, aod=.01)
ORFI = lambda: smart('i_orfin', 0xf0c050, 0xd8a030, vs=40, rough=.16, metal=1., dirt=.3, dc=0x4a2808, aod=.01)
SUCR = lambda: smart('i_sucre', 0xfbf8f0, 0xe8e2d4, vs=200, rough=.75, grain=.0006, gs=1400, aod=.006)
FLBL = lambda: smart('i_flbleue', 0x50a0ff, rough=.3, emit=0x3080ff)
THE_ = lambda: smart('i_the', 0xc06a18, rough=.1, emit=0x8a3c06)
PIRA = lambda: smart('i_piranha', 0x5c7484, 0x28343c, vs=60, rough=.22, rv=.08, metal=.35, dirt=.2, grain=.0004, gs=700, wear=.4, wc=0xc8dce0, wsize=.0016, aod=.012)
PIRV = lambda: smart('i_piraventre', 0xe83a18, 0xf08a28, vs=50, rough=.22, metal=.15, grain=.0004, gs=700, aod=.012)
EAU_ = lambda: smart('i_eau', 0x2c8c9c, 0x1c6474, vs=20, rough=.05)
GRAV = lambda: smart('i_gravier', 0xe0a868, 0x7a9ac8, vs=160, rough=.6, grain=.0016, gs=300, aod=.01)
CORA = lambda: smart('i_corail', 0xf06a70, 0xf0a050, vs=30, rough=.45, grain=.0006, gs=500, aod=.012)
ALGU = lambda: smart('i_algue', 0x2c8a3a, 0x7ab030, vs=40, rough=.35, aod=.01)
SACP = lambda: smart('i_sac', 0xd8ecf0, rough=.08)
ECOR = lambda: smart('i_ecorce', 0x5a3c26, 0x2e1c10, vs=30, rough=.75, dirt=.75, dc=0x140b05, grain=.0016, gs=150, stretch=(3, .5, 3), dents=.0016, ds=50, wear=.6, wc=0x9a7450, wr=.6, wsize=.003, aod=.03)
AUBI = lambda: smart('i_aubier', 0xd8b078, 0xa87a44, vs=40, rough=.55, dirt=.5, dc=0x3a2410, grain=.0004, gs=400, aod=.02)
MOUS = lambda: smart('i_mousse', 0x5c8a24, 0x2c5410, vs=80, rough=.9, grain=.0022, gs=420, aod=.012)
FEU1 = lambda: smart('i_feuill1', 0x3f7a24, 0x6aa032, vs=60, rough=.5, dirt=.3, dc=0x14300a, aod=.014)
FEU2 = lambda: smart('i_feuill2', 0x82b83c, 0x4c8c28, vs=60, rough=.45, aod=.014)
CERI = lambda: smart('i_cerisier', 0xffd0e0, 0xf890b4, vs=90, rough=.45, dirt=.2, dc=0xd04070, aod=.010)
CELA = lambda: smart('i_celadon', 0x2a5c78, 0x14384c, vs=14, rough=.1, rv=.05, wear=.5, wc=0xb8d8dc, wsize=.0018, dirt=.3, dc=0x081820, aod=.03)
TERR = lambda: smart('i_terreau', 0x2c1a10, 0x4a3018, vs=90, rough=.95, grain=.0024, gs=300, aod=.012)


def tige(a, b, r, m, seg=8): return corde([a, (np.array(a) + np.array(b)) / 2, b], [r] * 3, m, seg)
def ruban(P, w, m, ep=.0005, axe=(1, 0, 0)):
    """bande souple de largeur w le long de P"""
    ax = np.array(axe, float); P = [np.array(p, float) for p in P]; R = []
    for i, p in enumerate(P):
        d = nz_(P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]); n = np.cross(ax, d); R.append([Vector(p + ax * w / 2 + n * ep), Vector(p - ax * w / 2 + n * ep), Vector(p - ax * w / 2 - n * ep), Vector(p + ax * w / 2 - n * ep)])
    return loft(R, m, capt=True, capb=True)


# ================================================================== LA MACHINE À ÉCRIRE
def machine():
    E_, L_, T_, K_, C_, N_, S_ = EMN(), LAIT(), TOUC(), CAOU(), CHRO(), NOYER(), SOMBRE(); c = []
    fl = [(.074, .016), (.080, .034), (.060, .046), (.004, .066), (-.020, .092), (-.112, .092), (-.128, .078), (-.132, .020), (-.118, .012), (.060, .010)]
    for s in (1, -1): c += [prof(fl, .007, E_, s * .058, .0022), prof([(.055, .022), (.052, .034), (.002, .054), (-.020, .076), (-.104, .078), (-.114, .068), (-.116, .026)], .0016, L_, s * .0622, .0004), prof([(.052, .024), (.049, .032), (.001, .051), (-.022, .073), (-.102, .075), (-.111, .066), (-.113, .028)], .0020, E_, s * .0624)]
    c += [box((.112, .186, .010), (0, -.028, .016), E_, b=.003), box((.112, .008, .066), (0, -.128, .048), E_, b=.003), box((.112, .064, .004), (0, .034, .036), S_, (-22, 0, 0)), box((.114, .020, .006), (0, .070, .030), E_, (-22, 0, 0), .002)]
    # écusson, vis, filets
    c += [prof([(-.030, .000), (-.022, .009), (0, .013), (.022, .009), (.030, 0), (.022, -.009), (0, -.013), (-.022, -.009)], .0016, L_, 0, .0004, axis='y')]; c[-1].data.transform(Matrix.Translation((0, -.1325, .052))); c += [boule((s * .0625, y, z), .0030, L_, (.6, 1, 1), 2) for s in (1, -1) for y, z in ((.060, .030), (-.108, .083), (-.122, .022), (.004, .058))]
    # clavier : quatre rangées de touches rondes cerclées, sur tiges
    P, pv = {}, {}; tg = [[], [], []]
    for r in range(4):
        y, z = .056 - r * .0165, .0400 + r * .0088; n = (7, 8, 9, 9)[r]
        for i in range(n):
            x = (i - (n - 1) / 2) * .0122; q = (x, y, z + .007); o = [turn([(-.0016, .0050), (.0012, .0052), (.0016, .0046), (.0006, .0042)], L_, 14, 'z', q), turn([(-.001, .0043), (.0010, .0043), (.0014, .0001)], T_, 12, 'z', q), tige((x, y, z - .006), (x, y, z + .006), .0009, C_, 5), prof([(-.0018, -.0002), (.0018, -.0002), (.0018, .0002), (-.0018, .0002)], .0006, ENCRE(), x + (.0008 if i % 2 else -.0008))]
            o[-1].data.transform(Matrix.Translation((0, y, z + .0087))); tg[(i * 5 + r * 2) % 3] += o
    tg[1] += [box((.062, .0085, .0045), (0, .0700, .0415), T_, (-12, 0, 0), .0016)]
    for i in range(3): P[f'touches{i}'] = tg[i]; pv[f'touches{i}'] = (0, .03, .05)
    # corbeille de marteaux en éventail, ruban et bobines
    for a in np.linspace(-68, 68, 23): t = math.radians(a); p0 = np.array([math.sin(t) * .040, -.030, .058 - 0 + .004]); p1 = np.array([math.sin(t) * .021, -.056, .0800 + math.cos(t) * .006]); c += [tige(p0, p1, .00095, C_, 5), box((.0030, .0036, .0062), tuple(p1), C_)]
    c += [corde([(math.sin(t) * .043, -.026, .056 + .010 * math.cos(t)) for t in np.linspace(-1.35, 1.35, 22)], [.0034] * 22, L_, 8)]
    for s in (1, -1): c += [turn([(-.003, .0001), (-.003, .0165), (-.001, .0170), (-.001, .0110), (.005, .0110), (.005, .0170), (.007, .0165), (.0075, .0060), (.010, .0040), (.010, .0001)], S_, 26, 'z', (s * .036, -.024, .0800)), turn([(-.001, .0140), (.005, .0140)], RUBA(), 24, 'z', (s * .036, -.024, .0800)), boule((s * .036, -.024, .0905), .0028, L_, sub=2)]
    c += [ruban([(.036, -.038, .083), (.018, -.066, .0955), (0, -.0685, .0965), (-.018, -.066, .0955), (-.036, -.038, .083)], .007, RUBA(), .0003, (0, 0, 1))]
    # chariot : cylindre, molettes, règle graduée, presse-papier
    zc, yc = .1120, -.0830; ch = [turn([(-.056, .0130), (.056, .0130)], K_, 30, 'x', (0, yc, zc)), box((.122, .0060, .0060), (0, yc - .018, zc - .012), L_, b=.0012), box((.118, .0012, .0090), (0, yc + .0155, zc + .0060), L_, (-20, 0, 0))]
    ch += [box((.0005, .0014, .0030 if i % 5 else .0060), (-.054 + i * .0027, yc + .0148, zc + .0070), ENCRE(), (-20, 0, 0)) for i in range(41)] + [prof([(yc - .024, zc - .014), (yc - .024, zc + .006), (yc - .008, zc + .017), (yc + .008, zc + .015), (yc + .017, zc + .002), (yc + .013, zc - .015)], .0045, E_, s * .0600, .0012) for s in (1, -1)]
    ch += [turn([(-.0010, .0050), (.0050, .0050), (.0060, .0118), (.0085, .0128), (.0150, .0128), (.0168, .0112), (.0168, .0001)], S_, 22, 'x', (.0640, yc, zc))] + [box((.0092, .0014, .0020), (.0760, yc + math.cos(a) * .0128, zc + math.sin(a) * .0128), S_, (math.degrees(a), 0, 0)) for a in np.arange(0, TAU, TAU / 18)] + [turn([(-.0010, .0050), (.0050, .0050), (.0060, .0118), (.0150, .0128), (.0168, .0112), (.0168, .0001)], S_, 22, 'x', (-.0808, yc, zc))]
    ch += [tige((-.052, yc + .004, zc + .0180), (.052, yc + .004, zc + .0180), .0014, C_, 7)] + [turn([(-.004, .0040), (.004, .0040)], K_, 14, 'x', (x, yc + .004, zc + .0180)) for x in (-.034, 0, .034)]
    pa = lambda dz=0: [ruban([(0, yc + .0140, zc - .004), (0, yc + .0145, zc + .008), (0, yc + .010, zc + .024), (0, yc + .002, zc + .040), (0, yc - .010, zc + .056), (0, yc - .024, zc + .070)], .084, PAPI(), .0004)]
    def lignes(n): 
        o = []
        for i in range(n):
            t = i / 6; y, z = yc + .0118 - t * .030 * .9, zc + .0210 + t * .046; x = -.036
            while x < .030: w = R6.uniform(.004, .012); o.append(box((w, .0003, .0012), (x + w / 2, y + .0012, z), ENCRE(), (38, 0, 0))); x += w + .0028
        return o
    P['papier'] = pa() + lignes(6); P['papier2'] = pa(); P['chariot'] = ch
    # levier de retour, sonnette
    lv = FN.ML_; P['levier'] = [corde([lv, lv + (.012, .008, .002), lv + (.019, .020, .003), lv + (.022, .031, .002)], [.0032, .0030, .0028, .0034], C_, 9, .55, sub=4), boule(lv + (.022, .032, .002), .0052, S_, (.8, 1.1, .8), 2), turn([(-.004, .0060), (.004, .0060), (.005, .0040)], L_, 14, 'z', tuple(lv))]
    b = np.array(FN.MB_); P['sonnette'] = [calotte(b, .0170, L_, 0, 92, 'z', .0014, 28, 10), boule(b + (0, 0, .0180), .0030, L_, sub=2), corde([b + (math.cos(a) * .0172, math.sin(a) * .0172, 0) for a in np.linspace(0, TAU, 30)], [.0013] * 30, L_, 6, cap=False)]; c += [tige(b - (0, 0, .012), b + (0, 0, .016), .0018, C_), box((.012, .012, .006), tuple(b - (0, 0, .012)), E_, b=.001)]
    # canon : tube de laiton nervuré sortant de la face avant, collier de caractères d'imprimerie
    c += [turn([(-.124, .0250), (-.134, .0250), (-.140, .0200), (-.300, .0165), (-.306, .0205), (-.322, .0215), (-.326, .0195), (-.326, .0120), (-.300, .0112)], L_, 30, 'y', (0, 0, .048), cap=False)] + [turn([(y - .002, .0185), (y, .0215), (y + .002, .0185)], C_, 26, 'y', (0, 0, .048), cap=False) for y in (-.158, -.176)] + [turn([(-.190, .0190), (-.186, .0235), (-.282, .0215), (-.286, .0180)], N_, 26, 'y', (0, 0, .048), cap=False)]
    for i in range(18): a = i / 18 * TAU; d = np.array([math.cos(a), 0, math.sin(a)]); c.append(box((.0048, .0100, .0040), tuple(np.array([0, -.314, .048]) + d * .0215), C_, (0, -math.degrees(a) + 90, 0), .0004))
    c += [tige((s * .012, -.130, .078), (s * .010, -.305, .066), .0022, C_, 7) for s in (1, -1)]
    # poignée, pontet, crosse en porte-plume, plume d'acier
    c += [crosse_grip(N_), guard(-.060, -.010, -.030, .012, L_, .012), trigger(-.033, .006, L_), box((.030, .040, .012), (0, -.004, .008), E_, b=.003), corde([(0, .070, .018), (0, .110, .010), (0, .160, -.004), (0, .200, -.018)], [.0095, .0085, .0095, .0120], N_, 14, 1, .0002, sub=4), turn([(.066, .0125), (.072, .0135), (.080, .0110)], L_, 20, 'y', (0, 0, .018)), prof([(.192, .018), (.206, .016), (.214, -.066), (.198, -.070)], .032, N_, b=.005), prof([(.205, .017), (.211, .016), (.219, -.066), (.213, -.067)], .033, L_, b=.001)]
    # œilleton sur tige
    c += [corde([(0, -.128, .082), (0, -.1300, .110), (0, -.1300, .1700)], [.0024, .0020, .0016], C_, 8), oval((0, -.130, .1810), .0110, .0110, .0016, L_, 28, 7), tige((-.011, -.130, .181), (-.0030, -.130, .181), .0007, L_, 5), tige((.011, -.130, .181), (.0030, -.130, .181), .0007, L_, 5), tige((0, -.130, .170), (0, -.130, .178), .0007, L_, 5)]
    P['corps'] = c; pv.update(chariot=(0, yc, zc), papier=(0, yc, zc), papier2=(0, yc, zc), levier=tuple(lv), sonnette=tuple(b))
    return P, dict(bouche=(0, -.330, .048), ejection=(.03, -.05, .1), viseur=(0, 0, .1810)), 'smg', pv, ('papier', 'papier2')


# ================================================================== LA THÉIÈRE
def theiere():
    P_, B_, O_, L_, N_, C_ = PORC(), COBA(), ORFI(), LAIT(), NOYER(), CUIVRE(); O = np.array(FN.TO); Rk = .062; c = []
    pr = [(-.052, .0290), (-.050, .0330), (-.046, .0335), (-.043, .0400), (-.030, .0560), (-.010, .0650), (.012, .0650), (.030, .0560), (.042, .0420), (.047, .0350), (.050, .0350), (.052, .0320), (.047, .0300), (.030, .0480), (.010, .0590), (-.030, .0500), (-.046, .0001)]
    c += [turn(pr, P_, 44, 'z', tuple(O), cap=False)]
    ry_ = lambda z: float(np.interp(z, [q[0] for q in pr[:12]], [q[1] for q in pr[:12]]))
    # décor : filets d'or, frise bleue, pivoines peintes
    for z, m, e in ((.0425, O_, .0014), (-.0425, O_, .0014), (.036, B_, .0010), (-.036, B_, .0010)): r = ry_(z) + .0002; c.append(corde([O + (math.cos(a) * r, math.sin(a) * r, z) for a in np.linspace(0, TAU, 60)], [e] * 60, m, 6, cap=False))
    def pose_(a, z, h=.0004): r = ry_(z) + h; return O + (math.cos(a) * r, math.sin(a) * r, z), nz_((math.cos(a), math.sin(a), z / .065 * .55))
    for a0 in (.15, math.pi - .15, 1.25, math.pi + .9, -.9):
        for k in range(7):
            a = k / 7 * TAU; p, d = pose_(a0 + math.cos(a) * .17, math.sin(a) * .0105); q = flat(boule((0, 0, 0), .0062, B_, sub=2), (0, 0, 0), (1, .62, .10)); c.append(oriente(q, p, d))
        p, d = pose_(a0, 0, .0010); c.append(oriente(flat(boule((0, 0, 0), .0042, O_, sub=2), (0, 0, 0), (1, 1, .3)), p, d))
        for s in (1, -1): c.append(corde([pose_(a0 + s * (.24 + t * .30), .004 + math.sin(t * 5) * .010)[0] for t in np.linspace(0, 1, 12)], np.linspace(.0013, .0005, 12), B_, 5)); c += [oriente(flat(boule((0, 0, 0), .0038, B_, sub=1), (0, 0, 0), (1, .5, .14)), *pose_(a0 + s * (.30 + t * .24), .012 * math.cos(t * 6))) for t in (0, .35, .7, 1)]
    for i in range(30): p, d = pose_(i / 30 * TAU, .0392); c.append(oriente(flat(boule((0, 0, 0), .0026, B_, sub=1), (0, 0, 0), (1, 1, .3)), p, d))
    # bec verseur en col de cygne, cerclé d'or, gueule évasée
    S = [O + v for v in ((0, -.052, -.018), (0, -.084, -.012), (0, -.112, .008), (0, -.134, .028), (0, -.168, .036), (0, -.206, .038))]; c += [corde(S, [.0230, .0190, .0150, .0128, .0120, .0150], P_, 24, sub=5), turn([(-.2060, .0148), (-.2085, .0165), (-.2100, .0160), (-.2100, .0110), (-.190, .0085)], O_, 28, 'y', (0, O[1], O[2] + .038), cap=False), turn([(-.1900, .0084), (-.189, .0001)], ENCRE(), 20, 'y', (0, O[1], O[2] + .038))]
    c += [corde([O + (math.cos(a) * .0165, -.098 + .008 * math.sin(a), -.003 + math.sin(a) * .0150) for a in np.linspace(0, TAU, 30)], [.0013] * 30, O_, 6, cap=False), corde([O + (math.cos(a) * .0128, -.150, .0325 + math.sin(a) * .0128) for a in np.linspace(0, TAU, 28)], [.0012] * 28, O_, 6, cap=False)] + [corde([O + (s * .0215, -.060, -.010), O + (s * .0205, -.086, -.004), O + (s * .0150, -.112, .012), O + (s * .0126, -.140, .032)], [.0016, .0014, .0010, .0004], B_, 6, sub=4) for s in (1, -1)]
    # anse vers la poignée
    c += [corde([O + (0, .058, .024), O + (0, .088, .030), O + (0, .106, .010), O + (0, .100, -.020), O + (0, .062, -.030)], [.0085, .0078, .0074, .0074, .0080], P_, 16, sub=5), corde([O + (0, .064, .0325), O + (0, .090, .0380), O + (0, .1135, .012)], [.0014, .0014, .0010], O_, 6, sub=4)]
    # réchaud de laiton : berceau, brûleur, flamme bleue, fût de prise
    c += [turn([(-.060, .0360), (-.056, .0385), (-.052, .0360), (-.052, .030)], L_, 34, 'z', tuple(O), cap=False), box((.030, .070, .012), (0, O[1] + .040, O[2] - .064), L_, b=.003), turn([(-.080, .0140), (-.078, .0170), (-.070, .0170), (-.068, .0120)], L_, 24, 'z', tuple(O))] + [turn([(-.110 - .13, .0145), (-.112, .0165), (-.106, .0150)], N_, 24, 'y', (0, O[1] + .06, O[2] - .076), cap=True), turn([(-.262, .0120), (-.258, .0170), (-.246, .0175), (-.240, .0150)], L_, 24, 'y', (0, O[1] + .06, O[2] - .076)), turn([(-.118, .0160), (-.108, .0185), (-.040, .0185), (-.030, .0150)], L_, 24, 'y', (0, O[1] + .06, O[2] - .076))]
    c += [corde([O + (s * .036 * math.cos(b_), .036 * math.sin(b_), -.056), O + (s * .030 * math.cos(b_), .030 * math.sin(b_), -.068), O + (s * .012 * math.cos(b_), .012 * math.sin(b_), -.076)], [.0030] * 3, L_, 8, sub=3) for s in (1, -1) for b_ in (.7, -.7)] + [corde([O + (0, -.180, -.070), O + (0, -.186, -.020), O + (0, -.176, .022)], [.0032, .0026, .0024], L_, 9, sub=4), corde([O + (math.cos(a) * .0140, -.176, .0365 + math.sin(a) * .0140) for a in np.linspace(math.pi * .95, math.pi * 2.05, 18)], [.0022] * 18, L_, 7)]
    c += [crosse_grip(N_), guard(-.060, -.010, -.030, .006, L_, .012), trigger(-.033, .000, L_), box((.030, .070, .014), (0, -.016, .006), L_, b=.003), prof([(-.060, .010), (-.076, .024), (-.074, .046), (-.030, .044), (.004, .024), (.014, .010)], .024, L_, b=.003), corde([(0, .010, .010), (0, .070, .012), (0, .130, -.002), (0, .190, -.018)], [.0125, .0110, .0110, .0140], N_, 14, 1, .0002, sub=4), prof([(.182, .026), (.198, .024), (.206, -.062), (.190, -.066)], .034, N_, b=.005)]
    # niveau de thé (tube de verre) côté joueur, manomètre, petit œilleton
    g = np.array(FN.TN); c += [turn([(-.004, .0060), (0, .0068), (.004, .0060)], L_, 16, 'z', tuple(g - (0, 0, .004))), turn([(-.004, .0060), (0, .0068), (.004, .0060)], L_, 16, 'z', tuple(g + (0, 0, .050))), tige(g - (.014, 0, .004), g - (0, 0, .004), .0030, L_), tige(g + (-.014, 0, .050), g + (0, 0, .050), .0030, L_)]
    P = dict(corps=c, vitre_v=[turn([(0, .0048), (.046, .0048)], VIT(), 16, 'z', tuple(g), cap=False)], niveau=[turn([(0, .0036), (.045, .0036)], THE_(), 14, 'z', tuple(g))]); pv = dict(vitre_v=tuple(g), niveau=tuple(g))
    P['flamme'] = [turn([(-.0005, .0016 - .0001 * i), (.0025, .0033 - .0002 * i), (.0060 + .0002 * i, .0020), (.0125 - .0005 * i, .0002)], FLBL(), 7, 'z', tuple(O + (math.cos(a) * .0085 * (i > 0), math.sin(a) * .0085 * (i > 0), -.068))) for i, a in enumerate(np.arange(0, 7) * TAU / 6 + .13)]; pv['flamme'] = tuple(O - (0, 0, .068))
    # couvercle : dôme peint, bouton en or, charnière arrière
    K = np.array(FN.TK); co = [turn([(.050, .0338), (.0530, .0340), (.0560, .0310), (.0640, .0230), (.0690, .0110), (.0700, .0001)], P_, 40, 'z', tuple(O)), turn([(.0500, .0300), (.044, .0290), (.0440, .0001)], P_, 34, 'z', tuple(O)), corde([O + (math.cos(a) * .0326, math.sin(a) * .0326, .0552) for a in np.linspace(0, TAU, 44)], [.0012] * 44, O_, 6, cap=False), turn([(.0690, .0050), (.0730, .0040), (.0770, .0075), (.0820, .0088), (.0870, .0070), (.0890, .0001)], O_, 24, 'z', tuple(O))]
    for i in range(8): a = i / 8 * TAU; p = O + (math.cos(a) * .0215, math.sin(a) * .0215, .0652); co.append(oriente(flat(boule((0, 0, 0), .0048, B_, sub=1), (0, 0, 0), (1, .55, .16)), p, nz_((math.cos(a) * .7, math.sin(a) * .7, 1))))
    co += [tige(K - (.010, 0, 0), K + (.010, 0, 0), .0028, L_), corde([K, K + (0, -.006, .006), K + (0, -.016, .009)], [.0026, .0024, .0020], L_, 8)]; c += [tige(K - (.013, 0, 0), K - (.010, 0, 0), .0036, L_), tige(K + (.010, 0, 0), K + (.013, 0, 0), .0036, L_), corde([K - (0, 0, .001), K + (0, .003, -.010), K + (0, -.002, -.020)], [.0026] * 3, L_, 8)]
    P['couvercle'] = co; pv['couvercle'] = tuple(K)
    P['sucre1'] = [box((.014, .014, .014), tuple(O), SUCR(), b=.0022)]; P['sucre2'] = [box((.014, .014, .014), tuple(O), SUCR(), b=.0022)]; pv.update(sucre1=tuple(O), sucre2=tuple(O))
    P['thee'] = [turn([(.030, .0480), (.0305, .0001)], THE_(), 36, 'z', tuple(O))]; pv['thee'] = tuple(O)
    c += [corde([O + (0, -.176, .050), O + (0, -.176, .066), O + (0, -.176, .1000)], [.0022, .0018, .0015], L_, 8), oval((0, O[1] - .176, FN.TV), .0105, .0105, .0015, O_, 28, 7), boule((0, O[1] - .176, FN.TV - .0105 + .0045), .0016, FLBL(), sub=2)]
    return P, dict(bouche=(0, float(O[1]) - .215, float(O[2]) + .038), ejection=(.03, -.05, .1), viseur=(0, 0, FN.TV)), 'rifle', pv, ('sucre1', 'sucre2', 'thee')


# ================================================================== LE BOCAL (piranhas)
def piranha(p, s=1., gueule=.0):
    """petit poisson, tête vers −Y, centré en p"""
    A_, V_, D_ = PIRA(), PIRV(), DENT(); o = [corde([(0, -.0165, .0004), (0, -.0120, .0008), (0, -.004, .0010), (0, .006, .0006), (0, .0135, 0), (0, .0180, 0)], [.0044, .0088, .0112, .0088, .0042, .0026], A_, 12, 1.12, .0004, 120, sub=2), corde([(0, -.0140, -.0032), (0, -.0070, -.0044), (0, .001, -.0042), (0, .009, -.0024)], [.0040, .0074, .0076, .0040], V_, 10, 1.0, .0003, 120, sub=2)]
    fin = lambda q, m=V_, x=0.: prof(q, .0009, m, x, .0002)
    o += [fin([(.0165, 0), (.0290, .0110), (.0265, .0010), (.0290, -.0100)]), fin([(-.0020, .0110), (.0040, .0190), (.0095, .0150), (.0085, .0070)]), fin([(.0020, -.0110), (.0085, -.0170), (.0110, -.0120), (.0090, -.0060)])]
    for k in (1, -1): q = fin([(0, 0), (.0100, -.0040), (.0090, -.0085), (.0010, -.0040)]); q.data.transform(Matrix.Translation((k * .0072, -.0050, -.0025)) @ Matrix.Rotation(k * .7, 4, 'Z')); o += [q, boule((k * .0066, -.0118, .0036), .0024, smart('i_oeilp', 0xffd020, 0xf06010, vs=200, rough=.05), sub=1), boule((k * .0082, -.0122, .0037), .0012, PUP(), sub=1)]
    o += [corde([(k * .0058, -.0118, -.0028), (k * .0040, -.0168, -.0020), (0, -.0186, -.0016)], [.0012, .0016, .0016], V_, 7, sub=3) for k in (1, -1)] + [cone((k * .0046 * (1 - i / 7), -.0150 - i * .0007, -.0012), (0, -.15, 1), .0026, .0008, D_, 4) for k in (1, -1) for i in range(5)] + [cone((k * .0044 * (1 - i / 7), -.0152 - i * .0007, .0016), (0, -.15, -1), .0022, .0007, D_, 4) for k in (1, -1) for i in range(4)]
    for q in o: q.data.transform(Matrix.Translation(Vector(p)) @ Matrix.Scale(s, 4))
    return o


def bocal():
    L_, C_, N_, V_ = LAIT(), CUIVRE(), NOYER(), VERDI(); O = np.array(FN.BO); r = FN.BR; c, P, pv = [], {}, {}
    A = np.linspace(28, 158, 26); gl = [(math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r) for a in A]; P['vitre_v'] = [turn(gl + [(gl[-1][0], .0001)], VIT(), 44, 'z', tuple(O), cap=False)]; zt = gl[0][0]; rt = gl[0][1]
    c += [turn([(zt - .003, rt - .0010), (zt - .002, rt + .0040), (zt + .004, rt + .0050), (zt + .007, rt + .0025), (zt + .006, rt - .0015), (zt - .003, rt - .0015)], L_, 44, 'z', tuple(O), cap=False)] + [boule(O + (math.cos(a) * (rt + .0045), math.sin(a) * (rt + .0045), zt + .001), .0022, C_, sub=1) for a in np.arange(0, TAU, TAU / 16)]
    # monture de scaphandrier : couronne, arceaux, écrous papillon
    c += [turn([(-r - .010, .034), (-r - .006, .040), (-r + .010, .0420), (-r + .016, .0380), (-r + .010, .0350), (-r - .004, .0001)], C_, 40, 'z', tuple(O), cap=False), turn([(-r - .018, .0260), (-r - .010, .0300), (-r - .006, .0300)], L_, 34, 'z', tuple(O))]
    for a in (.55, math.pi - .55, math.pi + .55, -.55): c += [corde([O + np.array([math.cos(a) * math.sin(math.radians(t)), math.sin(a) * math.sin(math.radians(t)), math.cos(math.radians(t))]) * (r + .0022) for t in np.linspace(30, 146, 18)], [.0028] * 18, L_, 8), boule(O + np.array([math.cos(a), math.sin(a), 0]) * (r + .003), .0050, C_, (.8, .8, 1), 2)]
    # fond : gravier, corail, algues, petit château
    gz = -.040; c += [turn([(gz - .018, .040), (gz - .004, r * .80), (gz, r * .76), (gz + .002, .0001)], GRAV(), 36, 'z', tuple(O))] + [boule(O + (R6.uniform(-.036, .036), R6.uniform(-.036, .036), gz + .002), R6.uniform(.0018, .0040), GRAV(), sub=1) for _ in range(46)]
    for k in range(3):
        b = O + (-.022 + k * .006, .014 + k * .007, gz); c += [corde([b, b + (R6.uniform(-.008, .008), R6.uniform(-.008, .008), .014), b + (R6.uniform(-.014, .014), R6.uniform(-.012, .012), .026 - k * .004)], [.0034, .0028, .0022], CORA(), 9, 1, .0006, 90, sub=3) for _ in range(3)]
    c += [ruban([O + (.026 + .006 * k + .005 * math.sin(t * 6 + k), -.022 + k * .013, gz + t * .040) for t in np.linspace(0, 1, 9)], .005, ALGU(), .0004, (.6, .8, 0)) for k in range(3)] + [box((.014, .014, .018), tuple(O + (.002, .016, gz + .009)), SUCR(), b=.0006), turn([(gz + .017, .0088), (gz + .029, .0001)], CORA(), 4, 'z', tuple(O + (.002, .016, 0))), box((.004, .0010, .008), tuple(O + (.002, .0092, gz + .006)), ENCRE())]
    P['eau'] = [turn([(.0240, (r ** 2 - .024 ** 2) ** .5 - .003), (.0246, .0001)], EAU_(), 40, 'z', tuple(O))]; pv['eau'] = tuple(O + (0, 0, .024))
    # canon : hublot de laiton, tuyau cannelé, gueule grillagée comme une mâchoire
    Y = O[1]; Z = O[2] - .012; c += [turn([(Y - r + .012, .0300), (Y - r - .002, .0340), (Y - r - .010, .0330), (Y - r - .014, .0260), (Y - r - .070, .0230), (Y - r - .074, .0275), (Y - r - .084, .0275), (Y - r - .088, .0230), (Y - r - .150, .0220), (Y - r - .158, .0300), (Y - r - .172, .0320), (Y - r - .176, .0290), (Y - r - .172, .0215), (Y - r - .060, .0190), (Y - r - .058, .0001)], C_, 36, 'y', (0, 0, Z), cap=False)] + [boule((math.cos(a) * .0325, Y - r - .006, Z + math.sin(a) * .0325), .0030, L_, sub=2) for a in np.arange(0, TAU, TAU / 12)] + [turn([(y - .002, .0232), (y, .0250), (y + .002, .0232)], L_, 28, 'y', (0, 0, Z), cap=False) for y in np.linspace(Y - r - .062, Y - r - .024, 5)]
    c += [cone((math.cos(a) * .0275, Y - r - .172, Z + math.sin(a) * .0275), (-math.cos(a) * .35, -1, -math.sin(a) * .35), .0140, .0040, DENT(), 7) for a in np.arange(0, TAU, TAU / 11)]
    c += [turn([(Y - r - .148, .0225), (Y - r - .144, .0262), (Y - r - .094, .0262), (Y - r - .090, .0225)], N_, 26, 'y', (0, 0, Z), cap=False)]
    # vanne papillon à gauche, tuyau d'air, manomètre
    c += [tige((.026, Y - r - .036, Z), (.046, Y - r - .036, Z), .0044, L_), corde([(.0480, Y - r - .036 + math.cos(a) * .0135, Z + math.sin(a) * .0135) for a in np.linspace(0, TAU, 26)], [.0026] * 26, V_, 7, cap=False)] + [tige((.0480, Y - r - .036, Z), (.0480, Y - r - .036 + math.cos(a) * .0135, Z + math.sin(a) * .0135), .0017, V_, 6) for a in np.arange(0, TAU, TAU / 5)]
    c += [corde([(-.030, Y - r - .050, Z - .012), (-.058, Y - r - .020, Z - .024), (-.066, Y + .020, Z - .040), (-.040, Y + .058, Z - .046), (-.010, Y + .072, Z - .044)], [.0062] * 5, CAOU(), 12, 1, sub=6)]
    # poignée, crosse : rame de bois
    c += [crosse_grip(N_), guard(-.060, -.010, -.030, .006, L_, .012), trigger(-.033, .000, L_), box((.034, .110, .018), (0, -.036, .010), V_, b=.004), box((.026, .070, .016), (0, Y, O[2] - r - .020), V_, b=.004), corde([(0, .010, .010), (0, .070, .010), (0, .130, -.002), (0, .182, -.016)], [.0135, .0115, .0115, .0140], N_, 14, 1, .0002, sub=4), prof([(.176, .030), (.196, .026), (.206, -.062), (.188, -.068)], .030, N_, b=.007)] + [turn([(y - .003, .0135), (y, .0150), (y + .003, .0135)], L_, 18, 'y', (0, 0, .008), cap=False) for y in (.040, .052)]
    c += [corde([(0, Y - r - .165, Z + .030), (0, Y - r - .165, Z + .06), (0, Y - r - .165, FN.BV - .012)], [.0024, .0019, .0016], L_, 8), oval((0, Y - r - .165, FN.BV), .0115, .0115, .0016, L_, 28, 7), boule((0, Y - r - .165, FN.BV - .006), .0017, smart('i_perle', 0xff5030, rough=.2, emit=0xff3010), sub=2)]
    for i in range(6): P[f'poiss{i}'] = piranha(O, .95); pv[f'poiss{i}'] = tuple(O)
    P['tombe'] = [q for d in ((0, 0, 0), (.012, .010, .022), (-.012, -.006, .040)) for q in piranha(O + d, .80)]; pv['tombe'] = tuple(O)
    # sachet noué, eau et trois poissons
    S = np.array(FN.BS); sp = [(-.044, .0001), (-.043, .0180), (-.034, .0290), (-.012, .0330), (.010, .0290), (.024, .0160), (.030, .0055), (.034, .0040)]; P['vitre_s'] = [turn(sp, SACP(), 26, 'z', tuple(S), cap=False)]; P['sac'] = [turn([(.029, .0062), (.031, .0072), (.035, .0066), (.037, .0050)], smart('i_elast', 0xe02838, rough=.5), 16, 'z', tuple(S))] + [corde([S + (0, 0, .034), S + (.006 * math.cos(a), .006 * math.sin(a), .046), S + (.016 * math.cos(a), .016 * math.sin(a), .058 + .004 * math.sin(a * 3))], [.0040, .0030, .0010], SACP(), 6, .35, sub=3) for a in np.arange(0, TAU, TAU / 7)]
    P['alevins'] = [q for d in ((.004, .004, -.014), (-.008, -.006, -.026), (.008, -.010, .002)) for q in piranha(S + d, .72)]; pv.update(vitre_s=tuple(S), sac=tuple(S), alevins=tuple(S), vitre_v=tuple(O)); P['corps'] = c
    return P, dict(bouche=(0, float(Y - r - .185), float(Z)), ejection=(.03, -.05, .1), viseur=(0, 0, FN.BV)), 'rifle', pv, ('tombe', 'sac', 'vitre_s', 'alevins', 'vitre_v') + tuple(f'poiss{i}' for i in range(6))


# ================================================================== LE BONSAÏ
def fleur(p, d, r, m=None):
    """fleur de cerisier : cinq pétales creusés, étamines"""
    d = nz_(d); u = nz_(np.cross((.3, .9, .2), d)); w = np.cross(d, u); o = []; p = np.array(p, float)
    for k in range(5): a = k / 5 * TAU; e = u * math.cos(a) + w * math.sin(a); o.append(corde([p, p + e * r * .55 + d * r * .10, p + e * r + d * r * .34], [r * .10, r * .36, r * .20], m or CERI(), 5, .16, sub=1, up=tuple(d)))
    return o + [boule(p + d * r * .18, r * .20, smart('i_pistil', 0xf8e060, 0xf08040, vs=300, rough=.5), sub=1)]


def bonsai():
    E_, M_, L_, N_, K_ = ECOR(), MOUS(), LAIT(), NOYER(), CELA(); c, P, pv = [], {}, {}
    # tronc-canon : double fût torsadé, bouche évasée en racines
    T0 = [(0, .020, .040), (0, -.030, .046), (.004, -.090, .056), (-.003, -.150, .058), (0, -.220, .058), (0, -.300, .058), (0, -.352, .058)]; c += [corde(T0, [.0290, .0300, .0260, .0225, .0215, .0220, .0270], E_, 26, 1, .0034, 34, sub=6)]
    c += [turn([(-.350, .0265), (-.362, .0280), (-.366, .0240), (-.362, .0165), (-.30, .0150), (-.298, .0001)], AUBI(), 28, 'y', (0, 0, .058), cap=False)]
    for k in range(5):
        a0 = k / 5 * TAU; c.append(corde([(math.cos(a0 + t * 3.6) * (.0245 + .0035 * math.sin(t * 9 + k)), .010 - t * .345, .046 + .012 * min(1, t * 3) + math.sin(a0 + t * 3.6) * (.0245 + .003 * math.cos(t * 8))) for t in np.linspace(0, 1, 26)], np.linspace(.0085, .0050, 26), E_, 9, 1, .0016, 60))
    c += [cone((math.cos(a) * .024, -.350, .058 + math.sin(a) * .024), (math.cos(a) * .8, -1, math.sin(a) * .8), .024, .0060, E_, 7, (0, -.004, 0)) for a in np.arange(.2, TAU, TAU / 7)] + [boule((math.cos(a) * .026, y, .054 + math.sin(a) * .026), r_, E_, (1, 1.2, .9), 2) for a, y, r_ in ((.4, -.120, .010), (2.6, -.200, .008), (-.6, -.250, .009), (3.6, -.080, .011))]
    # mousse, épines
    for _ in range(60): a = R6.uniform(.2, math.pi - .2); y = R6.uniform(-.33, .0); c.append(boule((math.cos(a) * .0262, y, .053 + math.sin(a) * .0262), R6.uniform(.003, .0065), M_, (1.2, 1.4, .55), 1))
    for _ in range(26): a = R6.uniform(-.8, math.pi + .8); y = R6.uniform(-.33, -.03); d = np.array([math.cos(a), R6.uniform(-.6, .1), math.sin(a)]); c.append(cone((math.cos(a) * .023, y, .055 + math.sin(a) * .023), d, .013, .0022, AUBI(), 5))
    # pot de céramique bleue à l'arrière, terreau, racines qui débordent
    O = np.array(FN.OP); c += [turn([(-.034, .0300), (-.032, .0345), (-.026, .0350), (-.022, .0400), (.018, .0500), (.022, .0545), (.028, .0550), (.030, .0520), (.027, .0480), (.016, .0460), (.016, .0001)], K_, 6, 'z', tuple(O), a0=math.pi / 6), turn([(.018, .0420), (.024, .0360), (.027, .0001)], TERR(), 22, 'z', tuple(O))] + [turn([(-.024, .0382), (-.0225, .0398), (-.021, .0390)], ORFI(), 6, 'z', tuple(O), a0=math.pi / 6, cap=False), turn([(.0205, .0530), (.0225, .0556), (.0245, .0550)], ORFI(), 6, 'z', tuple(O), a0=math.pi / 6, cap=False)]
    c += [corde([O + (math.cos(a) * .008, math.sin(a) * .008 - .004, .034), O + (math.cos(a) * .026, math.sin(a) * .026, .031), O + (math.cos(a) * .040, math.sin(a) * .040, .024), O + (math.cos(a) * .054, math.sin(a) * .054, .020 - .016 * (i % 2))], [.0100, .0072, .0050, .0022], E_, 10, 1, .0010, 70, sub=4) for i, a in enumerate(np.arange(.3, TAU, TAU / 7))]
    # tronc de l'arbre et branches
    tr = [O + (0, 0, .024), O + (.004, -.010, .036), O + (-.006, -.030, .044), O + (.002, -.056, .050), O + (.008, -.082, .056)]; c += [corde(tr, [.0170, .0135, .0110, .0086, .0050], E_, 16, 1, .0022, 50, sub=5)]
    br = FN.OF; an = [tr[2], tr[3], tr[2], tr[4]]
    for i, b in enumerate(br):
        b = np.array(b); a = np.array(an[i]); c.append(corde([a, a * .5 + b * .5 + (0, 0, -.004), b - (0, 0, .004)], [.0068, .0050, .0032], E_, 9, 1, .0008, 70, sub=4)); pv[f'feuill{i}'] = tuple(b - (0, 0, .004)); s = FN.OS[i]; o = []
        # nuage de feuillage : bouquets de petites feuilles
        for _ in range(9): q = R6.normal(size=3) * (.5, .5, .22); o.append(boule(b + q * s * .62, s * R6.uniform(.36, .52), FEU1(), (1, 1, .52), 1))
        for _ in range(64):
            d = nz_(R6.normal(size=3) * (1, 1, .7) + (0, 0, .35)); p = b + d * s * (1.02, 1.02, .52) * R6.uniform(.82, 1.02); e = nz_(d + R6.normal(size=3) * .5); o.append(corde([p, p + e * .0042, p + e * .0088], [.0006, .0032, .0003], FEU2() if R6.random() < .5 else FEU1(), 4, .25))
        P[f'feuill{i}'] = o
    for i in range(6):
        b = np.array(br[i % 4]); s = FN.OS[i % 4]; a = i * 2.1 + .6; d = nz_((math.cos(a) * .8, .55, math.sin(a) * .4 + .55)); p = b + d * s * (1., 1., .60); P[f'fleur{i}'] = fleur(p, d, .0115) + fleur(p + (.010, .003, -.003), d + (.4, 0, 0), .0085) + fleur(p + (-.007, .002, .007), d + (-.3, 0, .3), .0080); pv[f'fleur{i}'] = tuple(p)
    # fût, poignée, crosse de bois flotté, cordelette, lanterne-œilleton
    c += [corde([(math.cos(a) * .0275, y0 - a * .0010, .056 + math.sin(a) * .0275) for a in np.arange(0, TAU * n, .35)], [.0021] * len(np.arange(0, TAU * n, .35)), CORD(), 6) for y0, n in ((-.170, 4), (-.278, 4))] + [crosse_grip(N_), guard(-.060, -.010, -.030, .012, L_, .012), trigger(-.033, .006, L_), box((.030, .060, .016), (0, -.012, .010), L_, b=.003), corde([(0, .020, .020), (0, .080, .010), (0, .140, .000), (0, .196, -.018)], [.0170, .0140, .0135, .0175], E_, 16, 1, .0016, 60, sub=5), prof([(.186, .024), (.204, .020), (.212, -.064), (.194, -.068)], .036, N_, b=.006)]
    c += [corde([(0, -.318, .078), (0, -.320, .100), (0, -.320, FN.OV - .012)], [.0034, .0024, .0018], E_, 8, 1, .0004), oval((0, -.320, FN.OV), .0115, .0115, .0018, E_, 28, 7), boule((0, -.320, FN.OV - .0055), .0018, smart('i_lum', 0xff90c0, rough=.2, emit=0xff60a0), sub=2)]
    P['corps'] = c
    # arrosoir de cuivre : corps, bec à pomme, anse
    A = np.array(FN.OA); U = CUIVRE(); P['arrosoir'] = [turn([(-.026, .0001), (-.026, .0250), (-.024, .0262), (-.022, .0250), (.016, .0215), (.018, .0230), (.020, .0215), (.019, .0190), (.004, .0190), (.004, .0001)], U, 30, 'z', tuple(A)), turn([(-.012, .0246), (-.010, .0256), (-.008, .0244)], L_, 30, 'z', tuple(A), cap=False), corde([A + (0, -.020, -.014), A + (0, -.042, .004), A + (0, -.060, .024)], [.0056, .0044, .0036], U, 12, sub=4), oriente(turn([(-.002, .0040), (.006, .0110), (.009, .0115), (.0105, .0001)], L_, 20, 'z', (0, 0, 0)), A + (0, -.060, .024), (0, -.75, .65)), corde([A + (0, .020, -.010), A + (0, .040, .002), A + (0, .038, .022), A + (0, .016, .034), A + (0, -.006, .030), A + (0, -.014, .018)], [.0032] * 6, U, 9, sub=5)]; pv['arrosoir'] = tuple(A)
    return P, dict(bouche=(0, -.372, .058), ejection=(.03, -.05, .1), viseur=(0, 0, FN.OV)), 'rifle', pv, ('arrosoir',) + tuple(f'feuill{i}' for i in range(4))


ALL_I = dict(machine=machine, theiere=theiere, bocal=bocal, bonsai=bonsai); ALL_C.update(ALL_I)
if __name__ == '__main__':
    if sys.argv[1] == 'vue': vue(sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else None)
    else:
        for k in sys.argv[1:]: WP.ALL[k] = ALL_I[k]; WP.run(k, 1024)
