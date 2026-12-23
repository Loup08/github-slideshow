"""DOUBLE JEU — carte de duel « Station Aurore » : relief de neige, observatoire en dôme, modules sur pilotis, tour de guet, falaises de glace."""
from carte import *
from duel_port import volee, neon
from lointain import bruit, ss
R = np.random.RandomState
NEIGE, GLACE, ROUGE, ORANGE, NOIR, BLANC = 0xffffff, 0xa8dcf4, 0xd8402c, 0xf07a24, 0x202428, 0xf2f2ee
PLATS = [(0, 0, 9.5, .0), (20.5, 23.5, 5.0, .35), (-15, 29, 5.5, .2), (9, 35, 5., .2), (3.2, 20.5, 3.2, .3), (24.5, 38.5, 3.5, .5)]


def H(x, z):
    """hauteur de la neige, identique après demi-tour de la carte"""
    x, z = np.asarray(x, float), np.asarray(z, float); f = lambda a, b: bruit(a * .062 + 40, b * .062 + 40, 7, 3) * 3.1 + bruit(a * .21 + 40, b * .21 + 40, 12, 2) * .42; h = (f(x, z) + f(-x, -z)) / 2 - 1.35
    for px, pz, r, y in PLATS:
        for s in (1, -1): d = np.hypot(x - s * px, z - s * pz); k = ss(r + 5, r, d); h = h * (1 - k) + y * k
    b = np.maximum(np.abs(x) - 26, np.abs(z) - 42) / 5; return h + 2.4 * ss(0, 1, b)


def h1(x, z): return float(H(np.array([x]), np.array([z]))[0])


def glace(K, x, z, y, w, h, d, ry=0, seed=0, n=26, col=1, neige=.55):
    """bloc de glace à facettes, coiffé de neige"""
    from scipy.spatial import ConvexHull
    r = R(seed); P = r.uniform(-1, 1, (n, 3)); P /= np.abs(P).max(1, keepdims=True) ** .8; P = np.r_[P, [(-.9, -1, -.9), (.9, -1, -.9), (.9, -1, .9), (-.9, -1, .9)]]; P[:, 0] *= 1 - .22 * (P[:, 1] + 1) / 2; P[:, 2] *= 1 - .22 * (P[:, 1] + 1) / 2; P = P * (w / 2, h / 2, d / 2) + (0, h / 2, 0); q = ConvexHull(P)
    with K.en(x, z, y, ry):
        for t, e in zip(q.simplices, q.equations):
            if e[1] < -.7: continue
            V = P[t]; n_ = e[:3]; u = norm(np.cross(n_, (0, 1, 0) if abs(n_[1]) < .9 else (1, 0, 0))); v = np.cross(n_, u); U = np.stack([V @ u, V @ v], 1); lo = U.min(0); sn = n_[1] > neige
            K.piece(V + (n_ * .0), np.tile(n_, (3, 1)), U, [[0, 1, 2]], 'platre', NEIGE if sn else (GLACE, 0x8cc8e8, 0xbfe6f6, 0x9ad2ee)[r.randint(4)], U - lo, tuple(U.max(0) - lo), .5)
        if col: K.col(0, 0, 0, w * .84, h * .93, d * .84)


def muret(K, x, z, L, ry=0, h=1.02, seed=0):
    """mur de briques de neige"""
    r = R(seed); y = h1(*[K.pt(x, 0, z)[i] for i in (0, 2)])
    with K.en(x, z, y, ry):
        n = max(1, round(L / .62))
        for j in range(3):
            for i in range(n + (j % 2)):
                a = -L / 2 + (i + (.0 if j % 2 else .5)) * L / n; w = L / n * (.55 if (j % 2 and i in (0, n)) else 1) - .02; a += (.14 if i == 0 else -.14) if (j % 2 and i in (0, n)) else 0
                if j == 2 and r.rand() < .14: continue
                K.B(a, -.35 if j == 0 else j * h / 3, r.uniform(-.02, .02), w, h / 3 - .015 + (.35 if j == 0 else 0), .44 + r.uniform(-.03, .03), 'platre', NEIGE, .035, ry=r.uniform(-2, 2), col=0, dens=.8, sauf='b')
        K.col(0, -.4, 0, L, h + .38, .44)


def pilotis(K, x, z, y0, y1, w=.3):
    K.B(x, y0 - .3, z, .95, .42, .95, 'metal', NOIR, .06, dens=.4); K.tige((x, y0, z), (x, y1, z), w / 2, 'metal', 0xb8bcc0, 10, det=False); K.tige((x, y0 + .3, z), (x, y1 - .5, z), w / 2 + .05, 'metal', 0x6a7278, 10); K.col(x, y0, z, w, y1 - y0, w)


def module(K, x, z, y, L, c, avant, arriere, bouts=(1, 1), seed=0, lum_=0xffc27a, nom=None):
    """module habitable aux arêtes arrondies, long selon x : fenêtres = [(s, l)], portes aux bouts"""
    r = R(seed); w, h = 4.6, 2.85; X = L / 2; Z = w / 2; fin, K.fin = K.fin, True
    with K.en(x, z, y, 0):
        hf, sf = .95, 1.0; f = lambda L_: [(s - l / 2, sf, l, hf) for s, l in L_]; po = (w / 2 - .6, .12, 1.2, 2.12)
        K.mur(X, -Z, -X, -Z, 0, h, .22, 'metal', c, f(avant), mi='plastique', ti=0xe8e6dc, haut=False, dens=.9); K.mur(-X, Z, X, Z, 0, h, .22, 'metal', c, f(arriere), mi='plastique', ti=0xe8e6dc, haut=False, dens=.9)
        K.mur(-X, -Z, -X, Z, 0, h, .22, 'metal', c, [po] if bouts[0] else [], mi='plastique', ti=0xe8e6dc, haut=False, dens=.9); K.mur(X, Z, X, -Z, 0, h, .22, 'metal', c, [po] if bouts[1] else [], mi='plastique', ti=0xe8e6dc, haut=False, dens=.9)
        for e in (-1, 1): # arêtes arrondies, liserés, cadres
            for yy, rr in ((.06, .20), (h - .02, .24)): K.tige((-X, yy, e * Z), (X, yy, e * Z), rr, 'metal', BLANC if yy < 1 else c, 12, det=False)
            for zz in (-1, 1): K.tige((e * X, 0, zz * Z), (e * X, h, zz * Z), .2, 'metal', c, 12, det=False)
            K.tige((e * X, h - .02, -Z), (e * X, h - .02, Z), .24, 'metal', c, 12, det=False); K.tige((e * X, .06, -Z), (e * X, .06, Z), .20, 'metal', BLANC, 12, det=False)
        for lst, q in ((avant, -1), (arriere, 1)):
            for s, l in lst:
                a = (X - s) if q < 0 else (-X + s)
                for yy in (sf - .05, sf + hf): K.B(a, yy, q * Z, l + .16, .07, .34, 'plastique', NOIR, .012, col=0, dens=.5)
                for k in (-1, 1): K.B(a + k * (l / 2 + .04), sf, q * Z, .08, hf, .34, 'plastique', NOIR, .012, col=0, dens=.5)
        for e, b in zip((-1, 1), bouts):
            if b:
                for k in (-1, 1): K.B(e * X, .12, k * .66, .36, 2.16, .12, 'metal', ORANGE, .02, col=0, dens=.5)
                K.B(e * X, 2.26, 0, .36, .12, 1.44, 'metal', ORANGE, .02, col=0, dens=.5); K.B(e * (X + .16), 2.52, 0, .16, .14, .5, 'lum', 0xffd090, 0, col=0, det=True); K.lampe(e * (X + .5), 2.45, 0, 0xffb860, 90, .15, 1.2)
        K.B(0, 0, 0, L, .12, w, 'metal', 0x6a7278, 0); K.B(0, .12, 0, L - .24, .012, w - .24, 'plastique', 0x5a6a70, 0, col=0, sauf='bgdac'); K.B(0, h - .02, 0, L, .14, w, 'metal', c, 0); K.B(0, h + .10, 0, L * .96, .10, w * .9, 'platre', NEIGE, .05, col=0, dens=.7)
        for i in range(max(1, int(L / 4))): xx = -L / 2 + (i + .5) * L / max(1, int(L / 4)); neon(K, xx, h - .10, 0, 0, 1.4, lum_, 105, .8)
        for i in range(5): a = r.uniform(-X + .6, X - .6); K.B(a, h + .12, r.uniform(-1.4, 1.4), r.uniform(.4, 1.1), r.uniform(.2, .5), r.uniform(.4, .9), 'metal', [0x8a9298, BLANC, c][r.randint(3)], .03, col=0, dens=.4)
        if nom: K.image(nom, -X + 1.0, 1.05, Z + .12, .8, .8); K.image(nom, X - 1.0, 1.05, -Z - .12, .8, .8, 180)
    K.fin = fin


def palier(K, x, z, y, ry, ysol, h=1.9):
    """palier devant une porte (local +x), escalier vers l'arrière (+z)"""
    with K.en(x, z, 0, ry):
        K.B(.85, y - .02, 0, 1.7, .12, 2.5, 'caillebotis', 0xffffff, 0); K.garde(1.66, -1.22, 1.66, 1.22, y + .1, 1.0, 'metal', ORANGE, style='tube'); K.garde(0.1, -1.22, 1.66, -1.22, y + .1, 1.0, 'metal', ORANGE, style='tube')
    X, _, Z = 0, 0, 0
    with K.en(x, z, 0, ry): volee(K, .85, 1.25 + 1.55, ysol, 1.4, y + .1 - ysol, 3.1, 180, t=0xffffff); [K.tige((a, ysol - .2, b), (a, y, b), .05, 'metal', 0xb8bcc0, 8) for a in (.15, 1.6) for b in (-1.15, 1.15)]


def dome(K):
    """observatoire géodésique : panneaux, ossature, quatre passages, télescope"""
    from lointain import boule
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); V = np.array([v.co for v in b.verts]); F = np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); V = np.stack([V[:, 0], V[:, 2], V[:, 1]], 1); k = [f for f in F if V[f, 1].min() > -.12]; r0 = 6.3; Q = V * r0 * (1, .92, 1) + (0, .55, 0); Q[:, 1] = np.maximum(Q[:, 1], .0)
    def vide(c): a = math.degrees(math.atan2(c[2], c[0])) % 180; return (c[1] < 2.75 and (abs(a - 58) < 17 or abs(a - 148) < 17)) or (2.0 < c[1] < 3.6 and abs(a - 100) < 11)
    ar = set(); pl = []
    for f in k:
        P = Q[f]; c = P.mean(0); n = norm(np.cross(P[1] - P[0], P[2] - P[0])); n = n if n @ (c - (0, 1, 0)) > 0 else -n
        for i in range(3): ar.add(tuple(sorted((f[i], f[(i + 1) % 3]))))
        if vide(c): continue
        pl.append(f); u = norm(np.cross((0, 1, 0), n)); v = np.cross(n, u)
        for o, nn, t in ((0, n, BLANC if (f.sum() % 5) else 0xc8d4dc), (-.10, -n, 0xd8d4c8)): W = P + n * o; U = np.stack([W @ u, W @ v], 1); lo = U.min(0); K.piece(W, np.tile(nn, (3, 1)), U, [[0, 1, 2]], 'plastique', t, U - lo, tuple(U.max(0) - lo), .7)
    for a, b_ in ar:
        if max(Q[a, 1], Q[b_, 1]) > .05: K.tige(Q[a] * 1.004, Q[b_] * 1.004, .055, 'metal', 0x5a646c, 6)
    for v in Q[np.unique(np.array(k))]:
        if v[1] > .3: K.B(v[0], v[1] - .07, v[2], .16, .14, .16, 'metal', ORANGE, 0, col=0, det=True)
    N = 28; Pf = Q[np.array(pl)]; t = BVHTree.FromPolygons(Pf.reshape(-1, 3).tolist(), np.arange(len(Pf) * 3).reshape(-1, 3).tolist())
    for y0, y1 in ((.0, .8), (.8, 1.7), (1.7, 2.6), (2.6, 3.5), (3.5, 4.4), (4.4, 5.3)):
        ym = (y0 + y1) / 2; rr = r0 * math.sqrt(max(0, 1 - ((ym - .55) / (r0 * .92)) ** 2))
        for i in range(N):
            a = 2 * math.pi * i / N; d = np.array([math.cos(a), 0, math.sin(a)]); h = t.ray_cast(Vector((0, ym, 0)), Vector(d), 9)
            if h[0]: K.col(d[0] * (rr - .05), y0, d[2] * (rr - .05), .28, y1 - y0, 2 * math.pi * rr / N * 1.03, -math.degrees(a))
    K.col(0, 5.3, 0, 5.4, 1.0, 5.4)
    # sol, plinthe, estrade, télescope
    K.tour(0, 0, [(6.6, -.6), (6.55, .10), (6.3, .14), (0, .14)], 'metal', 0x9aa2a8, 40, dens=.8); K.col(0, -1, 0, 12.4, 1.14, 5.2); K.col(0, -1, 0, 5.2, 1.14, 12.4); K.col(0, -1, 0, 9.2, 1.14, 9.2, 45); K.col(0, -1, 0, 9.2, 1.14, 9.2)
    K.tour(0, 0, [(1.9, .14), (1.85, .5), (1.7, .55), (0, .55)], 'metal', 0x5a646c, 28); K.col(0, 0, 0, 3.4, .55, 2.0); K.col(0, 0, 0, 2.0, .55, 3.4); K.tour(0, 0, [(.62, .55), (.5, 1.2), (.42, 1.9), (.6, 2.1), (.6, 2.3), (0, 2.3)], 'metal', BLANC, 20); K.col(0, .55, 0, .95, 1.8, .95)
    a, e = math.radians(35), math.radians(48); d = np.array([math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)]); u = norm(np.cross(d, (0, 1, 0))); v = np.cross(u, d); th = np.linspace(0, 2 * np.pi, 25); o = np.outer(np.cos(th), u) + np.outer(np.sin(th), v); c = np.array([0, 2.75, 0])
    for pr, t_ in (([(0, -1.5), (.34, -1.5), (.36, -1.2), (.36, -.9), (.52, -.8), (.52, 1.9), (.58, 1.95), (.58, 2.15), (.5, 2.15), (.48, 1.7), (0, 1.7)], BLANC), ([(.54, -.3), (.56, -.25), (.56, .15), (.54, .2)], ORANGE), ([(.54, 1.2), (.555, 1.22), (.555, 1.4), (.54, 1.42)], NOIR)): K.grille(np.stack([c + d * y + o * r for r, y in pr], 1), 'metal', t_, inv=True, dens=.8)
    for q in (-1, 1): K.tige(c + u * q * .5, c + u * q * .78, .16, 'metal', 0x5a646c, 12); K.tige((0, 2.2, 0), c + u * q * .70, .10, 'metal', 0x5a646c, 8)
    for s in (0, 1):
        with K.en(0, 0, 0, 180 * s):
            K.pose('console0', 3.9, .14, 1.0, -75); K.pose('console0', 4.0, .14, -.5, -95); K.pose('serveurs', -1.4, .14, 4.6, 160, .5); K.pose('caisse0', 1.6, .14, -4.2, 20, .55); neon(K, 3.0, 3.6, 2.4, 40, 1.2, 0xff5a3a, 130, 1.2); K.lampe(-2.6, 3.2, -1.5, 0xffb060, 90, .2, 0)


def tour_guet(K, x, z, y0):
    """tour métallique : trois volées, cabine ouverte sur les quatre côtés à 7,8 m"""
    Y = 7.8; h = Y / 2; g = ROUGE
    with K.en(x, z, y0, 0):
        for a in (-1.9, 1.9):
            for b in (-1.9, 1.9): K.B(a, -.6, b, .22, Y + .6, .22, 'metal', 0xc8ccd0, .02, dens=.4); K.B(a, -.6, b, .8, .72, .8, 'beton', 0xd8d8d4, .04, dens=.4)
        for k in range(2):
            for b in (-1.9, 1.9): K.tige((-1.9, .2 + k * h, b), (1.9, h + k * h - .1, b), .035, 'metal', 0xc8ccd0, 6); K.tige((1.9, .2 + k * h, b), (-1.9, h + k * h - .1, b), .035, 'metal', 0xc8ccd0, 6)
            K.tige((-1.9, .2 + k * h, -1.9), (-1.9, h + k * h - .1, 1.9), .035, 'metal', 0xc8ccd0, 6)
        # escalier extérieur côté +x : deux volées
        volee(K, 2.75, .5, 0, 1.15, h, 5.2, 0, t=0xffffff); K.B(3.4, h - .1, 3.8, 2.5, .10, 1.4, 'caillebotis', 0xffffff, 0); volee(K, 4.05, .5, h, 1.15, h, 5.2, 180); K.B(3.0, Y - .1, -2.75, 3.4, .10, 1.35, 'caillebotis', 0xffffff, 0)
        K.garde(2.15, 4.5, 4.65, 4.5, h, 1.0, 'metal', g, style='tube'); K.garde(2.15, 3.1, 2.15, 4.5, h, 1.0, 'metal', g, style='tube'); K.garde(4.65, 3.1, 4.65, 4.5, h, 1.0, 'metal', g, style='tube'); K.garde(4.65, -3.4, 4.65, -2.1, Y, 1.0, 'metal', g, style='tube'); K.garde(1.4, -3.4, 4.65, -3.4, Y, 1.0, 'metal', g, style='tube'); K.garde(2.0, -2.1, 3.4, -2.1, Y, 1.0, 'metal', g, style='tube')
        for a, b in ((4.6, 4.45), (2.2, 4.45), (4.6, -3.35)): K.B(a, -.5, b, .12, (h if b > 0 else Y) + .4, .12, 'metal', 0xc8ccd0, .01, dens=.4)
        # cabine
        K.B(0, Y - .22, 0, 4.4, .22, 4.4, 'metal', 0x6a7278, .03); K.B(1.55, Y - .1, -2.5, .6, .10, .9, 'caillebotis', 0xffffff, 0)
        for a in ((-2.1, -2.1, .9, -2.1), (-2.1, 2.1, -2.1, -2.1), (2.1, 2.1, -2.1, 2.1), (2.1, -2.1, 2.1, 2.1)): K.mur(*a, Y, .95, .12, 'metal', g, mi='plastique', ti=0xe0ddd2, dens=.9); l = math.hypot(a[2] - a[0], a[3] - a[1]); mx, mz = (a[0] + a[2]) / 2, (a[1] + a[3]) / 2; K.B(mx, Y + .95, mz, l + .1 if a[1] == a[3] else .22, .06, .22 if a[1] == a[3] else l + .1, 'metal', BLANC, .015, col=0, dens=.6)
        for a in (-2.05, 2.05):
            for b in (-2.05, 2.05): K.B(a, Y, b, .14, 2.5, .14, 'metal', g, .015, dens=.5)
        K.B(0, Y + 2.5, 0, 4.9, .2, 4.9, 'metal', g, .05); K.B(0, Y + 2.7, 0, 4.7, .14, 4.7, 'platre', NEIGE, .06, col=0); n = 12; A = np.linspace(-90, 90, 9); K.tour(0, 0, [(1.25 * math.cos(math.radians(q)), Y + 3.95 + 1.25 * math.sin(math.radians(q))) for q in A], 'plastique', BLANC, 18, dens=.6); K.B(0, Y + 2.8, 0, 1.0, .3, 1.0, 'metal', 0x6a7278, .03, col=0)
        neon(K, 0, Y + 2.46, .4, 0, 1.2, 0xffc27a, 70, .9); K.pose('caisse0', -1.35, Y, 1.35, 5, .5); K.tige((1.9, Y + 2.7, 1.9), (1.9, Y + 6.4, 1.9), .03, 'metal', 0xc8ccd0, 6); K.B(1.9, Y + 6.4, 1.9, .12, .16, .12, 'lum', 0xff2818, 0, col=0, det=True); K.lampe(1.9, Y + 6.7, 1.9, 0xff2010, 40, .1, 2.)
        K.B(-2.0, Y + 2.2, -2.35, .4, .3, .35, 'metal', NOIR, .02, col=0, det=True); K.B(-2.0, Y + 2.24, -2.54, .32, .22, .03, 'lum', 0xffe0a8, 0, col=0, det=True); K.lampe(-2.0, Y + 2.2, -2.9, 0xffcf90, 900, .2, 2.4)


def chenillette(K, x, z, ry):
    y = h1(*[K.pt(x, 0, z)[i] for i in (0, 2)])
    with K.en(x, z, y, ry):
        for e in (-1, 1):
            K.B(e * 1.15, .0, 0, .62, .82, 4.0, 'plastique', 0x1c1e20, .28, dens=.7)
            for i in range(5): K.tige((e * 1.15 - .33, .40, -1.5 + i * .75), (e * 1.15 + .33, .40, -1.5 + i * .75), .30, 'metal', 0x9aa0a4, 14)
            for i in range(20): K.B(e * 1.15, .80, -1.75 + i * .184, .66, .05, .07, 'metal', 0x5a6064, 0, col=0, det=True)
        K.B(0, .62, 0, 1.9, .5, 4.3, 'metal', ORANGE, .08); K.B(0, 1.1, -.9, 2.1, 1.45, 1.9, 'metal', ORANGE, .16); K.B(0, 2.5, -.9, 1.9, .10, 1.7, 'metal', BLANC, .04, col=0); K.B(0, 1.1, 1.2, 2.2, .5, 2.0, 'metal', 0x6a7278, .04); K.B(0, 1.6, 2.15, 2.2, .4, .08, 'metal', ORANGE, .02); [K.B(q * 1.07, 1.6, 1.2, .08, .4, 2.0, 'metal', ORANGE, .02) for q in (-1, 1)]
        K.B(0, 1.72, -1.87, 1.7, .66, .03, 'verre_noir', 0x18222a, 0, col=0, det=True); [K.B(q * 1.06, 1.72, -.9, .02, .6, 1.3, 'verre_noir', 0x18222a, 0, col=0, det=True) for q in (-1, 1)]
        K.B(0, .15, -2.75, 3.2, .95, .16, 'metal', 0xe8b020, .05); [K.tige((q * .7, .7, -2.0), (q * .7, .5, -2.7), .08, 'metal', NOIR, 8) for q in (-1, 1)]
        for q in (-1, 1): K.B(q * .7, 2.6, -1.7, .24, .18, .12, 'lum', 0xffecc0, 0, col=0, det=True); K.lampe(q * .7, 2.68, -2.0, 0xffe6b8, 220, .12, 1.6); K.B(q * .8, .86, -2.17, .2, .14, .04, 'lum', 0xffecc0, 0, col=0, det=True)
        K.pose('caisse0', 0, 1.6, 1.1, 4, .55)


def tente(K, x, z, ry, c=ROUGE, L=3.8):
    y = h1(*[K.pt(x, 0, z)[i] for i in (0, 2)]); A = np.radians(np.linspace(0, 180, 13)); r = 1.55
    with K.en(x, z, y - .1, ry):
        P = np.array([[(e * L / 2, math.sin(a) * r * 1.15 * (1 + .02 * math.sin(e * 7)), math.cos(a) * r) for e in np.linspace(-1, 1, 7)] for a in A]); K.grille(P, 'tissu', c, inv=True, dens=.9)
        for e in (-1, 1): Q = [(math.cos(a) * r, math.sin(a) * r * 1.15) for a in A]; K.poly((e * L / 2, 0, 0), (0, 0, 1), (0, 1, 0), Q if e > 0 else Q[::-1], [], 'tissu', c, n=(e, 0, 0)); K.B(e * (L / 2 + .01), .1, 0, .02, 1.4, .8, 'tissu', NOIR, 0, col=0, det=True)
        for i in range(4): xx = -L / 2 + i * L / 3; [K.tige((xx, math.sin(a) * r * 1.16, math.cos(a) * r * 1.01), (xx, math.sin(b) * r * 1.16, math.cos(b) * r * 1.01), .025, 'metal', 0xe8e8e0, 5) for a, b in zip(A, A[1:])]
        K.col(0, 0, 0, L, 1.35, r * 1.7); K.col(0, 1.35, 0, L, .4, r * 1.0); K.lampe(0, .8, L * .0 + 1.9, 0xff9a50, 14, .2, 0)


def manchot(K, x, z, a, k=1.):
    y = h1(*[K.pt(x, 0, z)[i] for i in (0, 2)])
    with K.en(x, z, y, a):
        K.tour(0, 0, [(0, .02), (.17 * k, .05), (.21 * k, .3 * k), (.18 * k, .55 * k), (.10 * k, .70 * k), (.105 * k, .80 * k), (.07 * k, .90 * k), (0, .93 * k)], 'plastique', 0x16181c, 10, det=True); K.tour(0, -.055 * k, [(0, .06), (.13 * k, .10), (.175 * k, .3 * k), (.13 * k, .54 * k), (0, .66 * k)], 'tissu', 0xffffff, 8, det=True)
        K.tige((0, .82 * k, -.08 * k), (0, .80 * k, -.20 * k), .018 * k, 'plastique', 0xf0902a, 5); [K.tige((q * .19 * k, .55 * k, 0), (q * .25 * k, .22 * k, .03), .035 * k, 'plastique', 0x16181c, 5) for q in (-1, 1)]; [K.B(q * .08 * k, 0, -.05 * k, .09 * k, .04, .16 * k, 'plastique', 0xf0902a, 0, col=0, det=True) for q in (-1, 1)]; K.B(0, .55 * k, -.13 * k, .10 * k, .07 * k, .03, 'tissu', 0xf0c040, 0, col=0, det=True)


def parabole(K, x, z, r, el, az, y=None):
    y = h1(*[K.pt(x, 0, z)[i] for i in (0, 2)]) if y is None else y
    with K.en(x, z, y, 0):
        a, e = math.radians(az), math.radians(el); d = np.array([math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)]); u = norm(np.cross(d, (0, 1, 0))); v = np.cross(u, d); th = np.linspace(0, 2 * np.pi, 25); o = np.outer(np.cos(th), u) + np.outer(np.sin(th), v); c = np.array([0, r + 1.0, 0]); pr = [(q * r, .32 * r * q * q) for q in np.linspace(0, 1, 6)]
        K.grille(np.stack([c + d * b + o * a_ for a_, b in pr], 1), 'metal', BLANC, inv=False, dens=.7); K.grille(np.stack([c + d * (b - .05) + o * a_ for a_, b in pr], 1), 'metal', 0xb8c0c8, inv=True, dens=.5)
        for q in (0, 8, 16): K.tige(c + d * .32 * r + o[q] * r, c + d * r * .8, .03, 'metal', 0x9aa2a8, 5)
        K.tour(0, 0, [(.7, -.5), (.6, .3), (.3, .4), (.22, r + .8), (0, r + .9)], 'metal', 0xb8c0c8, 14); K.col(0, -.4, 0, .9, r + 1, .9); K.B(*(c + d * r * .8 - (0, .1, 0)), .2, .2, .2, 'metal', ORANGE, .02, col=0, det=True)


def demi(K, s):
    r = R(70 + s); g = lambda x, z: h1(*[K.pt(x, 0, z)[i] for i in (0, 2)])
    # grand module d'habitation et labo, sur pilotis
    y = 2.0
    for x in (-19.6, -15, -10.4):
        for z in (27.4, 30.6): pilotis(K, x, z, g(x, z), y)
    module(K, -15, 29, y, 12, ROUGE, [(2.2, 1.7), (6.0, 1.9), (9.8, 1.7)], [(3.2, 1.6), (8.8, 1.6)], seed=s, nom='couronne' if 0 else 'interdit'); palier(K, -8.9, 29, y, 0, g(-8, 32.5)); K.garde(-22.7, 30.2, -22.7, 27.8, y + .1, 1.0, 'metal', ORANGE, style='tube'); K.garde(-21.1, 27.8, -22.7, 27.8, y + .1, 1.0, 'metal', ORANGE, style='tube'); K.B(-21.95, y - .02, 29, 1.7, .12, 2.5, 'caillebotis', 0xffffff, 0); volee(K, -21.95, 31.8, g(-22, 33.3), 1.4, y + .1 - g(-22, 33.3), 3.1, 180)
    K.pose('console0', -19.4, y + .12, 30.6, 180); K.pose('bureau1', -15.2, y + .12, 30.5, 180, .85); K.pose('serveurs', -11.6, y + .12, 30.7, 180, .55); K.pose('caisse0', -17.4, y + .12, 27.5, 5, .42)
    for x in (6, 12):
        for z in (33.4, 36.6): pilotis(K, x, z, g(x, z), y)
    module(K, 9, 35, y, 9, (0x2f6f98, 0x3a7a5a)[s], [(2.4, 1.9), (6.6, 1.9)], [(4.5, 1.6)], (1, 0), seed=9 + s, lum_=0xdcecff, nom='danger')
    with K.en(4.5, 35, 0, 180): K.B(.85, y - .02, 0, 1.7, .12, 2.5, 'caillebotis', 0xffffff, 0); K.garde(1.66, -1.22, 1.66, 1.22, y + .1, 1.0, 'metal', ORANGE, style='tube'); K.garde(0.1, 1.22, 1.66, 1.22, y + .1, 1.0, 'metal', ORANGE, style='tube'); q = g(3.6, 39); volee(K, .85, -2.8, q, 1.4, y + .1 - q, 3.1, 0)
    K.pose('console0', 11.6, y + .12, 36.4, 180); K.pose('machine0', 8.3, y + .12, 36.3, 180, .8)
    tour_guet(K, 20.5, 23.5, g(20.5, 23.5)); chenillette(K, 3.2, 20.5, 25 + 180 * 0); tente(K, -25.2, 38.6, 20); tente(K, -3.2, 38.8, 75, 0xe8a020); parabole(K, 24.6, 38.4, 2.3, 42, 200); parabole(K, 26.4, 13.2, 1.3, 35, 250)
    # abris de neige
    for i, (x, z, L, a) in enumerate(((-6.2, 12.8, 3.6, 12), (1.6, 14.4, 3.0, -8), (9.6, 12.2, 3.6, 18), (-12.2, 17.2, 3.2, -14), (-20.6, 20.4, 3.4, 8), (13.8, 18.6, 2.6, 90), (-3.6, 24.6, 3.4, 5), (11.6, 27.2, 3.4, -6), (26.0, 21.6, 2.6, 80), (-25.8, 27.2, 2.8, 86), (-1.4, 31.6, 3.0, 88), (17.4, 34.6, 3.2, 10))): muret(K, x, z, L, a, seed=i + 20 * s)
    # chaos de glace de part et d'autre de l'observatoire
    for i, (x, z, w, h, d, a) in enumerate(((-15.5, 4.8, 4.8, 4.6, 3.4, 20), (-19.6, 7.4, 3.6, 3.2, 4.2, 65), (-13.2, 8.4, 2.4, 1.7, 2.0, 40), (-22.4, 2.0, 4.6, 6.2, 3.6, 0), (15.8, 6.8, 3.0, 2.4, 2.4, 30), (12.6, 4.4, 2.0, 1.2, 1.7, 10), (22.6, 8.4, 3.4, 3.6, 2.8, 50), (-26.0, 12.6, 3.6, 4.4, 3.2, 15), (18.2, 11.6, 1.8, 1.1, 1.5, 70), (-10.6, 23.0, 2.0, 1.3, 1.6, 25), (27.4, 28.6, 3.2, 3.6, 3.6, 5), (14.6, 41.2, 3.6, 2.6, 2.6, 30), (-14.2, 39.6, 3.4, 2.4, 2.8, 70))): glace(K, x, z, g(x, z) - .5, w, h + .5, d, a, 100 + i)
    # dépôt, caisses, fanions
    for i, (x, z) in enumerate(((16.6, 30.0), (17.4, 30.2), (16.9, 30.9), (17.8, 31.0), (-7.2, 34.6), (-6.5, 35.1), (6.4, 25.0))): K.pose('baril', x, g(x, z) - .03, z, r.uniform(0, 360), 1, t=[0xe07050, 0x7098c0][i % 2])
    for x, z, k, a in ((-9.4, 26.0, .7, 12), (-8.2, 25.2, .5, 40), (22.8, 32.4, .72, -10), (22.7, 33.8, .55, 20), (0.6, 27.0, .66, 33), (-18.6, 35.6, .7, 4)): K.pose('caisse0', x, g(x, z) - .04, z, a, k)
    for i in range(9):
        x, z = -1.5 + 2.2 * math.sin(i * .9), 11 + i * 3.6; q = g(x, z); K.tige((x, q - .2, z), (x, q + 1.7, z), .018, 'metal', 0x9a9a9a, 5); [K.piece([(x, q + 1.68, z), (x, q + 1.42, z), (x + .38, q + 1.52, z + .08)], np.tile((0, 0, e), (3, 1)), [(0, 0), (0, .3), (.4, .15)], [[0, 1, 2]], 'tissu', [ORANGE, 0xe03a2a, 0xf0c030][i % 3]) for e in (1, -1)]
    for i in range(9): manchot(K, -24.6 + r.uniform(-1.6, 1.6), 17.6 + r.uniform(-1.4, 1.4), r.uniform(0, 360), r.uniform(.75, 1.1))
    if s == 0: K.pose('canard', -24.6, g(-24.6, 17.6) - .02, 17.6, 200, .8, col=0)
    # éolienne, mâts de lumière
    x, z = -27.2, 33.4; q = g(x, z); K.tour(x, z, [(.32, q - .4), (.2, q + 5), (.13, q + 10.5)], 'metal', BLANC, 12, dens=.5); K.col(x, q - .3, z, .5, 10, .5); K.B(x, q + 10.4, z - .1, .4, .42, 1.0, 'metal', BLANC, .06, col=0); [K.tige((x, q + 10.6, z - .66), (x + math.sin(b) * 3.1, q + 10.6 + math.cos(b) * 3.1, z - .70), .09, 'metal', BLANC, 6) for b in (.4, 2.5, 4.6)]
    for x, z, a in ((-4.6, 21.2, 0), (17.2, 14.6, 0), (-22.2, 24.0, 0), (1.4, 33.8, 0)):
        q = g(x, z); K.tour(x, z, [(.07, q - .3), (.05, q + 4.6)], 'metal', 0x8a9298, 8, dens=.3); K.col(x, q, z, .16, 4.6, .16); K.B(x, q + 4.55, z, .44, .14, .44, 'metal', NOIR, .03, col=0); K.B(x, q + 4.47, z, .34, .08, .34, 'lum', 0xffc070, 0, col=0, det=True); K.lampe(x, q + 4.2, z, 0xffae58, 620, .18, 2.2)
    # falaises de glace tout autour
    k = 0
    for i in range(12): z = 1.5 + i * 4.1; glace(K, -30.6 + r.uniform(-.6, .6), z, h1(*[K.pt(-30.6, 0, z)[j] for j in (0, 2)]) - 1.2, r.uniform(4.2, 5.6), r.uniform(5.5, 10), r.uniform(4.6, 5.8), r.uniform(-20, 20), 300 + i + 40 * s, 30); K.col(-30.4, -2, z, 3.4, 16, 4.2, f=2)
    for i in range(12): z = 1.5 + i * 4.1; glace(K, 30.6 + r.uniform(-.6, .6), z, h1(*[K.pt(30.6, 0, z)[j] for j in (0, 2)]) - 1.2, r.uniform(4.2, 5.6), r.uniform(5.5, 10), r.uniform(4.6, 5.8), r.uniform(-20, 20), 500 + i + 40 * s, 30); K.col(30.4, -2, z, 3.4, 16, 4.2, f=2)
    for i in range(15): x = -29 + i * 4.15; glace(K, x, 46.6 + r.uniform(-.5, .5), h1(*[K.pt(x, 0, 46.6)[j] for j in (0, 2)]) - 1.2, r.uniform(4.6, 5.8), r.uniform(5.5, 10), r.uniform(4.2, 5.4), r.uniform(-20, 20), 700 + i + 40 * s, 30)
    K.col(0, -2, 46.8, 70, 16, 3.6, f=2)
    K.spawns.append([(*K.pt(x, g(x, z), z), a + math.pi * s) for x, z, a in ((-20.5, 42.6, 0), (-6.5, 43.0, 0), (10, 43.0, 0), (20.4, 42.4, 0), (-27.0, 23.4, 0), (25.8, 33.4, 0))])
    for p in ((-11.2, y + .12, 27.6), (-15, y + .12, 27.6), (-18.8, y + .12, 27.6), (6.9, y + .12, 33.6), (11.1, y + .12, 33.6), (19.4, g(20.5, 23.5) + 7.8, 22.2), (21.4, g(20.5, 23.5) + 7.8, 22.3), (-6.2, None, 14.0), (1.7, None, 15.6), (9.9, None, 13.4), (-12.4, None, 18.4), (-20.7, None, 21.6), (-3.6, None, 25.8), (11.6, None, 28.4), (-1.6, .14, 4.6), (4.4, .14, 2.6), (-14.4, None, 11.0)): K.pts.append(K.pt(p[0], g(p[0], p[2]) if p[1] is None else p[1], p[2]))


def polaire(K):
    K.relief = H; c = 1. # nappe de neige au pas de la grille exportée
    for a in range(4):
        for b in range(6):
            X = np.linspace(-34 + a * 17, -34 + (a + 1) * 17, 18); Z = np.linspace(-51 + b * 17, -51 + (b + 1) * 17, 18); P = np.array([[(x, 0, z) for z in Z] for x in X]); P[..., 1] = H(P[..., 0], P[..., 2]); e = .3; N = norm(np.stack([H(P[..., 0] - e, P[..., 2]) - H(P[..., 0] + e, P[..., 2]), np.full(P.shape[:2], 2 * e), H(P[..., 0], P[..., 2] - e) - H(P[..., 0], P[..., 2] + e)], -1)); n = 18; i = np.arange(n * n).reshape(n, n); A, B_, C, D = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); L = P[..., [0, 2]].reshape(-1, 2) - (X[0], Z[0])
            K.piece(P, N, P[..., [0, 2]].reshape(-1, 2), np.r_[np.stack([A, B_, C], 1), np.stack([A, C, D], 1)], 'platre', NEIGE, L, (17, 17), 1.)
    dome(K)
    for s in (0, 1):
        with K.en(0, 0, 0, 180 * s): demi(K, s)


def monde(n):
    """nuit polaire : bleu profond, lueur verte de l'aurore"""
    b = n.nodes['Background']; L = n.links; t = n.nodes.new('ShaderNodeTexCoord'); s = n.nodes.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Generated'], s.inputs[0]); r = n.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0.; e[0].color = (.055, .105, .17, 1); e[1].position = .9; e[1].color = (.012, .045, .070, 1); q = r.color_ramp.elements.new(.35); q.color = (.022, .13, .115, 1); L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = 1.15


SOL = ((.55, .42, .40), 0xa9c8ff, 1.15, 1.2)
VUES = [((-6, 2.2, 36), (2, 3, 0)), ((21.4, 9.9, 22.6), (-6, 1, -8)), ((-15, 3.9, 28.4), (-2, 1, 4)), ((3.4, 1.8, 3.6), (-2, 3, -2)), ((-20, 2.2, 14), (8, 2, 14)), ((12, 32, 62), (0, 0, 0)), ((26, 2.8, 26), (0, 4, 30)), ((-23.2, 1.6, 13.4), (-25, 1.0, 19))]


def monde_ciel(n):
    """le même ciel, plus sombre en haut : l'aurore et les étoiles, vivantes, sont ajoutées par le jeu"""
    monde(n); e = next(q for q in n.nodes if q.type == 'VALTORGB').color_ramp.elements
    for i, c in enumerate(((.050, .115, .150, 1), (.016, .070, .080, 1), (.004, .012, .026, 1))): e[i].color = c
