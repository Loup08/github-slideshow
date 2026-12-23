"""DOUBLE JEU — carte de duel « Minuit au port » : darse, barge, portique roulant à passerelle, conteneurs, hangar à mezzanine, capitainerie."""
from carte import *
R = np.random.RandomState
COUL = [0xa8432c, 0x2f6a98, 0x3f7a55, 0xd0912c, 0x9aa2a6, 0x7a3f5e, 0xdcd6c6, 0x35506a, 0xb8602a]
JAUNE, NOIR, ORANGE = 0xf0b428, 0x24262a, 0xe8762a


def onde(l, pas=.28, pr=.036):
    """profil trapézoïdal d'une tôle nervurée : abscisses, profondeurs"""
    n = max(2, round(l / pas)); p = l / n; X, D = [], []
    for i in range(n): X += [i * p, (i + .30) * p, (i + .44) * p, (i + .86) * p]; D += [0, 0, -pr, -pr]
    return np.array(X + [l]), np.array(D + [0])


def conteneur(K, x, z, y=0., ry=0., L=6.06, c=0, ouvert=(0, 0), logo=None, toit=True, dessous=False):
    """conteneur maritime, long selon x local ; ouvert = (bout −x, bout +x) ; portes sur le bout +x"""
    t = COUL[c % len(COUL)]; h, w = 2.59, 2.44; X, D = onde(L - .3); X = X - (L - .3) / 2; op = any(ouvert); fin, K.fin = K.fin, False
    with K.en(x, z, y, ry):
        for q in (-1, 1):
            f = lambda o, s: np.stack([np.stack([X, np.full(len(X), yy), q * (w / 2 - .035 + D * s) + o], 1) for yy in (.13, h - .11)], 1)
            K.grille(f(0, 1), 'metal', t, inv=q < 0, dens=.7)
            if op: K.grille(f(-q * .012, 1), 'metal', t, inv=q > 0, dens=.6)
            K.B(0, 0, q * (w / 2 - .05), L - .2, .15, .10, 'metal', t, col=0, dens=.5); K.B(0, h - .12, q * (w / 2 - .04), L - .2, .12, .08, 'metal', t, col=0, dens=.5)
            for e in (-1, 1):
                K.B(e * (L / 2 - .085), 0, q * (w / 2 - .085), .17, h, .17, 'metal', t, col=0, dens=.5)
                for yy in (-.004, h - .115): K.B(e * (L / 2 - .09), yy, q * (w / 2 - .09), .195, .12, .195, 'metal', 0x6a6a6a, col=0, det=True)
        if toit:
            Xr, Dr = onde(L - .3, .56, .02); P = np.stack([np.stack([Xr - (L - .3) / 2, h - .012 + Dr, np.full(len(Xr), zz)], 1) for zz in (-w / 2 + .05, w / 2 - .05)], 1); K.grille(P, 'metal', t, inv=True, dens=.6)
        if op: K.B(0, h - .06, 0, L - .2, .02, w - .1, 'metal', t, col=0, dens=.5, sauf='hgdac'); K.B(0, .08, 0, L - .06, .06, w - .16, 'bois', 0xb08a68, col=0, dens=.7, sauf='b')
        for e in (-1, 1):
            if ouvert[(e + 1) // 2]:
                for q in (-1, 1):
                    K.B(e * (L / 2 - .62), .14, q * (w / 2 + .055), 1.16, h - .28, .05, 'metal', t, col=0, dens=.6)
                    for a in (.3, .8): K.tige((e * (L / 2 - a), .1, q * (w / 2 + .10)), (e * (L / 2 - a), h - .1, q * (w / 2 + .10)), .02, 'metal', 0x9a9a9a, 6)
            elif e > 0 or op:
                for q in (-1, 1):
                    K.B(e * (L / 2 - .04), .14, q * .545, .05, h - .28, 1.06, 'metal', t, col=0, dens=.7)
                    for yy in (.45, 1.05, 1.65, 2.2): K.B(e * (L / 2 + .0), yy, q * .545, .03, .05, .98, 'metal', t, col=0, det=True)
                    for a in (.25, .78): K.tige((e * (L / 2 + .035), .08, q * a), (e * (L / 2 + .035), h - .06, q * a), .021, 'metal', 0xa8a8a4, 6); K.B(e * (L / 2 + .06), 1.02, q * (a + .1), .025, .04, .26, 'metal', 0xb8b8b4, col=0, det=True)
            else:
                Z, D2 = onde(w - .34, .26); P = np.stack([np.stack([e * (L / 2 - .035 + D2), np.full(len(Z), yy), Z - (w - .34) / 2], 1) for yy in (.13, h - .11)], 1); K.grille(P, 'metal', t, inv=e > 0, dens=.6); K.B(e * (L / 2 - .05), 0, 0, .10, .15, w - .3, 'metal', t, col=0, det=True); K.B(e * (L / 2 - .05), h - .12, 0, .10, .12, w - .3, 'metal', t, col=0, det=True)
        if logo:
            for q in (-1, 1): K.image(logo, 0 if L > 8 else -.6, .75, q * (w / 2 - .026), 2.4 if logo == 'compagnie' else 1.1, 1.2 if logo == 'compagnie' else 1.1, 0 if q > 0 else 180)
        if op:
            for q in (-1, 1): K.col(0, 0, q * (w / 2 - .05), L, h, .10)
            K.col(0, h - .09, 0, L, .09, w); K.col(0, 0, 0, L, .14, w)
            for e in (-1, 1):
                if not ouvert[(e + 1) // 2]: K.col(e * (L / 2 - .05), 0, 0, .1, h, w)
        else: K.col(0, 0, 0, L, h, w)
    K.fin = fin


def pile(K, x, z, ry, L, n, c, r, logo=None):
    for i in range(n): conteneur(K, x + r.uniform(-.05, .05), z + r.uniform(-.05, .05), i * 2.59, ry + r.uniform(-.5, .5) * (i > 0), L, c + i * 3 + r.randint(3), logo=logo if i == 0 else ('compagnie' if r.rand() < .3 else None), toit=i == n - 1)


def volee(K, x, z, y, w, h, l, ry, mat='caillebotis', t=0xffffff, rampe=True, n=None):
    """escalier métallique ajouré, limons et mains courantes ; monte vers +z local"""
    n = n or round(h / .19); a, g = h / n, l / n; fin, K.fin = K.fin, False
    with K.en(x, z, y, ry):
        for i in range(n): K.B(0, (i + 1) * a - .05, -l / 2 + (i + .5) * g, w, .05, g + .03, mat, t, col=0, det=True)
        for q in (-1, 1):
            P = np.array([[(q * (w / 2 + .02), y0 + d, zz) for d in (-.22, .06)] for y0, zz in ((a, -l / 2), (h, l / 2))])
            for o, iv in ((.02, q < 0), (-.02, q > 0)): K.grille(P + (q * o, 0, 0), 'metal', JAUNE, det=True, inv=iv)
            if rampe:
                for hh in (.52, 1.0): K.tige((q * (w / 2 + .02), a + hh, -l / 2), (q * (w / 2 + .02), h + hh, l / 2), .022, 'metal', JAUNE, 6)
                for k in range(int(l / 1.4) + 1): zz = -l / 2 + k * l / int(l / 1.4); yy = a + (h - a) * (zz + l / 2) / l; K.tige((q * (w / 2 + .02), yy, zz), (q * (w / 2 + .02), yy + 1.0, zz), .02, 'metal', JAUNE, 5)
                K.col(q * (w / 2 + .04), 0, 0, .06, 1.0, l, 0, h + 1.0, f=2)
        m = 6
        for i in range(m): b = max(0, i * h / m - .28); K.col(0, b, -l / 2 + (i + .5) * l / m, w, i * h / m + .02 - b, l / m, 0, (i + 1) * h / m + .02 - b)
    K.fin = fin


def glissiere(K, x, z, ry=0, L=2.4, y=0., t=0xe8e2d4):
    """séparateur en béton : abri accroupi"""
    p = [(.30, 0), (.30, .08), (.16, .32), (.10, .92), (-.10, .92), (-.16, .32), (-.30, .08), (-.30, 0)]
    with K.en(x, z, y, ry):
        P = np.array([[(e * L / 2, b, a) for e in (1, -1)] for a, b in p]); N = len(p)
        for i in range(N - 1): K.grille(P[i:i + 2], 'beton', t, inv=False, dens=.8)
        for e in (-1, 1): K.poly((e * L / 2, 0, 0), (0, 0, 1), (0, 1, 0), p if e < 0 else p[::-1], [], 'beton', t, n=(e, 0, 0), dens=.6)
        for i in range(int(L / .5)): # bandes réfléchissantes
            if i % 2 == 0: K.B(-L / 2 + .25 + i * .5, .70, 0, .4, .1, .27, 'plastique', ORANGE, 0, col=0, det=True, sauf='hbgd')
        K.col(0, 0, 0, L, .92, .34); K.col(0, 0, 0, L, .2, .6)


def mat_(K, x, z, h=11., ry=0, c=0xffa850, e=5200.):
    """mât d'éclairage : trois projecteurs"""
    with K.en(x, z, 0, ry):
        K.B(0, 0, 0, .7, .5, .7, 'beton', 0xd8d4c8, .03); K.tour(0, 0, [(.13, .5), (.09, h)], 'metal', 0x8a8e92, 10, dens=.4); K.col(0, .5, 0, .24, h, .24); K.B(0, h - .1, 0, 1.9, .1, .12, 'metal', 0x8a8e92, 0, col=0, det=True)
        for i in (-1, 0, 1):
            K.B(i * .8, h - .42, .16, .52, .32, .24, 'metal', NOIR, 0, col=0, det=True, rx=35); K.piece([(i * .8 - .22, h - .46, .20), (i * .8 + .22, h - .46, .20), (i * .8 + .22, h - .30, .38), (i * .8 - .22, h - .30, .38)], np.tile(norm(np.array([0, -.7, .7])), (4, 1)), [(0, 0)] * 4, [[0, 1, 2], [0, 2, 3]], 'lum', c)
        K.lampe(0, h - .75, .75, c, e, .35, 3.)


def neon(K, x, y, z, ry=0, L=1.5, c=0xdcecff, e=110., halo=1.2):
    with K.en(x, z, y, ry): K.B(0, 0, 0, L, .08, .22, 'metal', 0xb8bcc0, 0, col=0, det=True); K.B(0, -.05, 0, L - .1, .05, .08, 'lum', c, 0, col=0, det=True); K.lampe(0, -.22, 0, c, e, .2, halo)


def barils(K, x, z, n, r, y=0.):
    for a, b in [(0, 0), (.75, .1), (.35, .7), (1.1, .75), (-.4, .75)][:n]: K.pose('baril', x + a + r.uniform(-.04, .04), y, z + b, r.uniform(0, 360), 1, t=[0xffffff, 0x9ab8d8, 0xe8a060][r.randint(3)])


def portique(K, s):
    """moitié du grand portique : deux jambes, tour d'escalier, demi-passerelle à 10,2 m"""
    j = JAUNE; H = 8.9
    for q in (-1, 1):
        K.B(q * 4.2, 1.0, 13, .8, H - 1.0, .8, 'metal', j, .05); K.B(q * 4.2, 2.6, 13, .84, .9, .84, 'metal', NOIR, .05, col=0)
        for e in (-1, 1): K.B(q * 4.2 + e * 1.15, .30, 13, 1.7, .5, .7, 'metal', j, .04, col=0); K.B(q * 4.2 + e * 1.15, 0, 13, 1.5, .62, .42, 'metal', NOIR, .03)
        for e in (-1.7, -.75, .75, 1.7): K.B(q * 4.2 + e, .02, 13, .56, .56, .16, 'acier', 0x8a8a8a, .1, col=0)
        K.tige((q * 4.2, 6.2, 13), (q * 1.4, H + .1, 13), .13, 'metal', j, 8); K.B(q * 1.05, H, 8.5, .42, 1.15, 17.2, 'metal', j, .03)
        for z in (3.5, 9.5, 15.5): K.B(q * 1.05, H + .1, z, .46, .95, .10, 'metal', j, .01, col=0, det=True)
    K.B(0, .55, 13, 8.4, .55, .6, 'metal', j, .04); K.B(0, H - .02, 13, 9.4, .9, .8, 'metal', j, .04); K.image('danger', -2.2, .60, 13.32, .5, .5); K.image('compagnie', 0, H + .1, 13.42, 2.0, .7)
    # rails au sol
    for d in (-.36, .36): K.B(0, 0, 13 + d * .3, 61, .025, .05, 'acier', 0xb0b0b0, 0, col=0, det=True)
    # tour d'escalier : trois volées, trois paliers
    P = 'caillebotis'
    volee(K, 5.95, 13.1, 0, 1.2, 3.4, 5., 0); K.B(6.7, 3.32, 16.3, 2.9, .10, 1.45, P, 0xffffff, 0)
    volee(K, 7.4, 13.1, 3.4, 1.2, 3.4, 5., 180); K.B(6.7, 6.72, 9.9, 2.9, .10, 1.45, P, 0xffffff, 0)
    volee(K, 5.95, 13.1, 6.8, 1.2, 3.4, 5., 0); K.B(3.4, 10.10, 16.3, 9.5, .10, 1.45, P, 0xffffff, 0)
    for x, z in ((5.2, 17), (8.2, 17), (5.2, 9.2), (8.2, 9.2)): K.B(x, 0, z, .16, 10.1 if z > 10 else 6.8, .16, 'metal', j, .015, dens=.5)
    for y, z in ((3.4, 17), (6.8, 9.2)): K.garde(5.2, z, 8.2, z, y, 1.0, 'metal', j, style='tube'); K.garde(8.15, 15.6 if z > 10 else 9.2, 8.15, 17 if z > 10 else 10.6, y, 1.0, 'metal', j, style='tube'); K.garde(5.25, 15.6 if z > 10 else 9.2, 5.25, 17 if z > 10 else 10.6, y, 1.0, 'metal', j, style='tube')
    K.garde(-1.3, 17, 8.15, 17, 10.2, 1.0, 'metal', j, style='tube'); K.garde(8.15, 15.6, 8.15, 17, 10.2, 1.0, 'metal', j, style='tube'); K.garde(6.6, 15.6, 8.15, 15.6, 10.2, 1.0, 'metal', j, style='tube'); K.garde(1.35, 15.6, 5.3, 15.6, 10.2, 1.0, 'metal', j, style='tube')
    K.B(0, 10.05, 7.8, 2.7, .15, 15.65, P, 0xffffff, 0)
    for q in (-1, 1):
        K.garde(q * 1.32, 0, q * 1.32, 15.6 if q > 0 else 17, 10.2, 1.0, 'metal', j, style='tube')
        for z in ((3.2, 10.4) if q > 0 else (6.0, 13.2)): K.B(q * 1.30, 10.22, z, .05, .92, 2.8, 'metal', 0xd8d4c8, .0); K.image('rayures', q * 1.27, 10.4, z, 1.6, .5, -q * 90)
    for z in (5.2, 12.8): neon(K, -1.24, 10.5, z, 90, 1.2, 0xffc070, 34, .7)
    K.B(.55, 10.2, 8.6, .9, .95, .6, 'metal', 0x7a8288, .03); K.B(-.55, 10.2, 2.4, .9, 1.0, .5, 'metal', 0x7a8288, .03)
    for z in (4.5, 11.): K.B(1.55, 8.55, z, .4, .3, .4, 'metal', NOIR, .02, col=0, det=True); K.B(1.55, 8.52, z, .32, .03, .32, 'lum', 0xe8f2ff, 0, col=0, det=True); K.lampe(1.55, 8.3, z, 0xdcebff, 1700, .25, 2.4)
    K.B(-1.3, 11.2, 16.9, .12, .18, .12, 'lum', 0xff2818, 0, col=0, det=True); K.lampe(-1.3, 11.4, 16.9, 0xff2010, 26, .1, 2.); neon(K, 6.7, 6.6, 15.9, 0, 1.2, 0xffe0b0, 60)


def hangar(K, s, r):
    x0, x1, z0, z1, h = -30.2, -9., 29., 46.5, 7.; t = (0x8fa6ae, 0xb08a78)[s]; j = JAUNE
    fen = [(1.5 + i * 3.5, 4.95, 1.75, 1.25) for i in range(6)]
    K.mur(x1, z0, x0, z0, 0, h, .28, 'tole', t, [(2.2, 0, 4.2, 3.4), (13.6, 0, 4.2, 3.4)] + fen, dens=.8); K.mur(x1, z1, x1, z0, 0, h, .28, 'tole', t, [(9.4, 0, 1.4, 2.3), (2.4, 1.0, 2.2, 1.2), (13.2, 1.0, 2.2, 1.2), (13.0, 4.95, 1.9, 1.25)], dens=.8, pignon=2.05)
    K.mur(x0, z1, x1, z1, 0, h, .28, 'tole', t, dos=True, dens=.5); K.mur(x0, z0, x0, z1, 0, h, .28, 'tole', t, dens=.5, pignon=2.05)
    for o in fen: # encadrements
        for a, b, w, hh in ((o[0] + o[2] / 2, 4.88, o[2] + .16, .08), (o[0] + o[2] / 2, 6.2, o[2] + .16, .08), (o[0] - .04, 4.95, .08, 1.25), (o[0] + o[2] + .04, 4.95, .08, 1.25)): K.B(x1 - a, b, z0, w, hh, .36, 'metal', NOIR, .01, col=0, dens=.4)
    for s0 in (2.2, 13.6): # portes coulissantes, rail, bandes
        K.B(x1 - s0 - 2.1, 3.42, z0 - .24, 8.6, .16, .14, 'metal', NOIR, .01, col=0); K.B(x1 - s0 + 1.95 - .0, .05, z0 - .22, 3.9, 3.4, .08, 'metal', (0x2f5f86, 0x7a3a2c)[s], .01, col=1, dens=.8)
        for q in (0, 4.2): K.B(x1 - s0 - q, 0, z0, .16, 3.42, .42, 'metal', j, .02, dens=.6)
        K.image('danger', x1 - s0 + 2.2, 1.5, z0 - .265, .9, .9, 180)
    # sol, mezzanine, escalier
    K.B((x0 + x1) / 2, .001, (z0 + z1) / 2, x1 - x0 - .3, .012, z1 - z0 - .3, 'beton', 0xc8c4b8, 0, col=0, sauf='bgdac')
    K.B((x0 + x1) / 2, 3.77, z0 + 2.3, x1 - x0 - .3, .18, 4.3, 'caillebotis', 0xffffff, 0); zg = z0 + 4.45
    K.garde(-11.75, zg, x0 + .2, zg, 3.95, 1.0, 'metal', j, style='tube'); K.garde(x1 - .2, zg, -10.2, zg, 3.95, 1.0, 'metal', j, style='tube'); volee(K, -10.97, zg + 2.9, 0, 1.3, 3.95, 5.8, 180)
    for i in range(6): x = x0 + .6 + i * 4.0; K.B(x, 0, zg - .1, .22, 3.77, .22, 'metal', 0x5a666c, .02, dens=.5); K.B(x, 3.55, z0 + 2.3, .16, .22, 4.2, 'metal', 0x5a666c, .01, col=0, dens=.4)
    for i in range(5): # fermes
        x = x0 + 1.6 + i * 4.5; zm = (z0 + z1) / 2; a = [(x, h - .1, z0 + .2), (x, h - .1, z1 - .2)]; K.tige(*a, .06, 'metal', 0x5a666c, 6); q = 6
        for k in range(q): zz = z0 + .2 + (z1 - z0 - .4) * k / q; zn = z0 + .2 + (z1 - z0 - .4) * (k + 1) / q; f = lambda v: h - .1 + 2.0 * (1 - abs(v - zm) / (zm - z0)); K.tige((x, h - .1, zz), (x, f(zn if k < q / 2 else zz), zn if k < q / 2 else zz), .035, 'metal', 0x5a666c, 5); K.tige((x, f(zz), zz), (x, f(zn), zn), .045, 'metal', 0x5a666c, 5)
        for e in (0, 1): K.B(x, 0, z1 - .4 if e else zm + 3, .24, h, .24, 'metal', 0x5a666c, .02, dens=.4)
        if i in (0, 2, 4): neon(K, x + 1.2, 6.4, zm - 1.5, 90, 1.8, 0xe4f0ff, 480, 1.6); neon(K, x + 1.2, 6.4, zm + 5, 90, 1.8, 0xe4f0ff, 360, 1.4)
    for i in range(4): neon(K, x0 + 3 + i * 5, 3.68, z0 + 2.4, 0, 1.4, 0xffd9a0, 110, .9)
    K.toit((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h, 2.1, 0, 'tole', t, deb=.35, pas=.5)
    # stocks
    for x, z, ry in ((-27.6, 41, 0), (-24.6, 41, 0), (-21.6, 41, 0), (-27.6, 44.6, 0), (-24.6, 44.6, 0), (-21.6, 44.6, 0), (-15.5, 44.8, 0), (-12.6, 44.8, 0)): K.pose('etagere0', x, 0, z, ry, 1.18)
    K.pose('chariot', -17.5, 0, 37.2, 35); K.pose('caisse0', -26.5, 0, 35.5, 12, .8); K.pose('caisse0', -24.7, 0, 36.4, -8, .62); K.pose('caisse0b', -26.4, 1.24, 35.5, 40, .55); barils(K, -28.6, 32.0, 5, r); K.pose('palette', -19.6, 0, 35.2, 10, 1.2); K.pose('palette', -19.6, .17, 35.2, 14, 1.2); K.pose('caisse1', -19.6, .34, 35.2, 12, .7); K.pose('caisse0', -16.0, 3.95, 32.2, 5, .55); K.pose('caisse0b', -23.6, 3.95, 31.9, 50, .5); K.pose('cartons', -28.5, 3.95, 31, 20); K.pose('machine0', -10.0, 0, 42.5, -90, 1)


def capitainerie(K, s, r):
    x0, x1, z0, z1, Y = 12., 22., 30.4, 38., 3.6; c = 0xd8d2c2
    vit = [(1.0, 1.0, 1.5, 1.4), (4.2, 1.0, 1.5, 1.4), (7.4, 1.0, 1.5, 1.4)]
    for a, o in (((x1, z0, x0, z0), vit), ((x0, z1, x1, z1), []), ((x1, z1, x1, z0), [(5.4, 0, 1.1, 2.2)]), ((x0, z0, x0, z1), [(2.6, 1.0, 1.5, 1.4)])):
        K.mur(*a, 0, Y, .3, 'beton', c, o, dos=False, haut=False)
        for i, q in enumerate(o): K.fenetre(*a, 0, q, .3, 'porte' if q[1] < .1 else ('allumee' if i != 1 else 'vitre'), cadre=0x8a8e92, volets=0x4a5a66 if q[1] < .1 else None, lum=0xffd08a)
    K.col((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, Y - .2, z1 - z0); K.B((x0 + x1) / 2, Y - .2, (z0 + z1) / 2 - 1.0, x1 - x0 + .4, .2, z1 - z0 + 2.4, 'beton', 0xe4dfd0, .03)
    K.B(23.0, Y - .2, 29.8, 1.9, .2, 2.8, 'beton', 0xe4dfd0, .03); volee(K, 23.1, 34.1, 0, 1.3, Y, 5.8, 180)
    for x in (12.2, 17, 23.7): K.B(x, 0, 28.5, .26, Y - .2, .26, 'beton', c, .03)
    K.garde(23.9, 28.4, 11.85, 28.4, Y, 1.0, 'metal', 0xd8d8d4, style='tube'); K.garde(11.9, 30.3, 11.9, 28.4, Y, 1.0, 'metal', 0xd8d8d4, style='tube'); K.garde(23.9, 31.2, 23.9, 28.4, Y, 1.0, 'metal', 0xd8d8d4, style='tube')
    for x in (13.4, 20.6): K.B(x, Y, 28.42, 1.9, .95, .06, 'metal', 0xc8462c, .0); K.B(x, Y + .35, 28.37, 1.9, .22, .02, 'plastique', 0xf4f0e8, 0, col=0, det=True)
    h = 2.9; o = [(.8, .95, 2.3, 1.35), (3.8, .95, 2.4, 1.35), (6.9, 0, 1.2, 2.2)]
    K.mur(x1, z0, x0, z0, Y, h, .26, 'beton', 0xe8e4d8, [(1.0, 0, 1.2, 2.2), (3.0, .95, 2.6, 1.35), (6.5, .95, 2.6, 1.35)], mi='platre', ti=0xc8d4cc); K.mur(x0, z1, x1, z1, Y, h, .26, 'beton', 0xe8e4d8, mi='platre', ti=0xc8d4cc); K.mur(x1, z1, x1, z0, Y, h, .26, 'beton', 0xe8e4d8, [(2.2, .95, 2.4, 1.35)], mi='platre', ti=0xc8d4cc); K.mur(x0, z0, x0, z1, Y, h, .26, 'beton', 0xe8e4d8, [(2.2, .95, 2.4, 1.35)], mi='platre', ti=0xc8d4cc)
    K.B((x0 + x1) / 2, Y, (z0 + z1) / 2, x1 - x0 - .2, .015, z1 - z0 - .2, 'plastique', 0x4a5a5e, 0, col=0, sauf='bgdac'); K.B((x0 + x1) / 2, Y + h, (z0 + z1) / 2 - .5, x1 - x0 + 1.2, .22, z1 - z0 + 1.9, 'beton', 0xd8d2c2, .04); K.B((x0 + x1) / 2, Y + h + .22, (z0 + z1) / 2, x1 - x0 + .2, .3, z1 - z0 + .2, 'metal', 0x5a666c, .03, col=0)
    for a in ((1.0 + .6, 2.25), (4.3, 2.36), (7.8, 2.36)): K.B(x1 - a[0], Y + a[1], z0 - .16, 2.7, .10, .16, 'metal', (0x2f5f86, 0x7a3a2c)[s], .01, col=0, det=True)
    K.pose('console0', 15.6, Y, 36.4, 180); K.pose('bureau1', 18.6, Y, 36.4, 180, .95); K.pose('serveurs', 13.4, Y, 36.9, 180, .55); neon(K, 17, Y + h - .1, 34.5, 0, 1.6, 0xfff0d0, 190, 1.); neon(K, 17, Y + h - .1, 29.4, 0, 1.2, 0xffd8a0, 60, 1.)
    for i, (x, hh) in enumerate(((13, 4.2), (20.8, 2.6))): K.tige((x, Y + h + .4, 36.5), (x, Y + h + .4 + hh, 36.5), .035, 'metal', 0xc8c8c8, 6); K.B(x, Y + h + .4 + hh, 36.5, .1, .14, .1, 'lum', 0xff2818, 0, col=0, det=True); K.lampe(x, Y + h + .7 + hh, 36.5, 0xff2010, 16, .08, 1.4)
    K.tour(17, 34.5, [(.05, Y + h + .5), (.06, Y + h + 1.6), (.7, Y + h + 1.7), (.74, Y + h + 1.95), (0, Y + h + 2.0)], 'metal', 0xe8e4d8, 14, dens=.4); K.image('plaque', 11.84, 1.6, 33.6, .8, .5, -90)


def barge(K):
    K.B(0, -1.9, 0, 27, 2.4, 7.2, 'metal', 0x7a3426, .08); K.B(0, .49, 0, 26.6, .02, 6.9, 'metal', 0x6a7074, 0, col=0, sauf='bgdac')
    conteneur(K, 7.6, -1.25, .5, 0, 6.06, 1, logo='compagnie'); conteneur(K, -7.6, 1.25, .5, 180, 6.06, 1, logo='compagnie')
    with K.en(0, 0, 0, 0): conteneur(K, 0, 0, 5.3, 0, 6.06, 3, logo='compagnie') # suspendu au portique
    for a in (-1, 1):
        for b in (-1, 1): K.tige((a * 2.9, 7.9, b * 1.1), (a * .9, 9.3, b * .6), .025, 'metal', NOIR, 5)
    K.B(0, 9.1, 0, 2.6, .7, 2.0, 'metal', 0x5a666c, .04, col=0); K.B(0, 7.86, 0, 6.0, .16, 2.3, 'metal', JAUNE, .02, col=0)
    for s in (0, 1):
        with K.en(0, 0, 0, 180 * s):
            K.B(12.0, .5, 0, 2.2, 2.3, 3.6, 'metal', 0xe8e0cc, .05); K.B(12.0, 2.8, 0, 2.6, .12, 4.0, 'metal', 0x2f5f86, .03)
            for z in (-1, 0, 1): K.B(10.88, 1.55, z, .04, .6, .75, 'lum', 0xffcc80, 0, col=0, det=True)
            K.lampe(10.3, 2.2, 0, 0xffc070, 45, .2, 1.4); K.tige((12, 2.9, 0), (12, 6.0, 0), .05, 'metal', 0xd8d8d4, 6); K.lampe(12, 6.1, 0, 0x30ff60, 10, .08, 1.3)
            for a, b in ((-13.3, 4.9), (6.9, 13.3)): # pavois, coupé devant la passerelle
                K.B((a + b) / 2, .5, 3.45, b - a, .62, .12, 'metal', 0x7a3426, .02); K.B((a + b) / 2, 1.12, 3.45, b - a, .07, .22, 'metal', 0x9a4a36, .02, col=0)
            K.B(13.35, .5, 0, .12, .62, 6.9, 'metal', 0x7a3426, .02)
            K.pose('caisse0', 1.6, .5, 1.8, 14, .62); K.pose('caisse0b', 2.9, .5, 1.3, -20, .5); barils(K, -1.4, 1.6, 2, R(4 + s), .5); K.pose('cables', 4.2, .5, 2.2, 30)
            for i in range(4): K.tour(9.5 - i * 6.2, 3.72, [(.34, -.9), (.46, -.75), (.46, -.35), (.34, -.2)], 'plastique', 0x1a1a1c, 12, dens=.3)


def demi(K, s):
    r = R(40 + s)
    # sol du quai, bordure, défenses
    for i in range(6):
        for j in range(4): K.grille([[(-31 + 62 * (i + a) / 6, 0, 5.3 + 41.7 * (j + b) / 4) for b in (0, 1)] for a in (0, 1)], 'quai', 0xffffff, inv=True)
    K.col(0, -4, 26.2, 90, 4, 42.4); K.B(0, -5, 5.15, 90, 5.16, .9, 'beton', 0xe0d8c4, .06, dens=.7)
    for x in range(-29, 31, 3): K.B(x, .165, 4.78, 1.5, .004, .16, 'plastique', JAUNE, 0, col=0, det=True, sauf='bgdac'); K.B(x, -1.7, 4.55, .5, 1.6, .3, 'plastique', 0x18181a, .05, col=0, dens=.4)
    for x in (-20, -9.5, 3, 16, 28): K.pose('bitte', x, .0, 6.0, 0, 1)
    for z, c in ((7.4, 0xf0c040), (28., 0xe8e8e0)):
        for i in range(15): K.B(-28.5 + i * 4.1, .002, z, 2.6, .006, .13, 'plastique', c, 0, col=0, det=True, sauf='bgdac')
    portique(K, s)
    # passerelles de la darse
    for x in (-24, 24):
        if (x > 0) != (s == 1) or 1: K.B(x, -.22, 2.62, 2.6, .28, 5.3, 'metal', 0x5a666c, .03); K.garde(x - 1.27, 0, x - 1.27, 5.0, .06, 1.0, 'metal', JAUNE, style='tube'); K.garde(x + 1.27, 0, x + 1.27, 5.0, .06, 1.0, 'metal', JAUNE, style='tube'); K.B(x, .055, 2.6, 2.4, .01, 5.2, 'caillebotis', 0xffffff, 0, col=0, det=True, sauf='bgdac')
    K.col(-24, -.2, 5.5, 2.6, .27, 1.6, 0, .22); K.col(24, -.2, 5.5, 2.6, .27, 1.6, 0, .22); glissiere(K, -23.4, 3.0, 0, 1.3, .06); glissiere(K, 24.6, 3.0, 0, 1.3, .06)
    # passerelle vers la barge
    K.piece([(5.2, .52, 3.4), (6.6, .52, 3.4), (6.6, .2, 5.5), (5.2, .2, 5.5)], np.tile(norm(np.array([0, 1, .15])), (4, 1)), [(0, 0), (1.4, 0), (1.4, 2.1), (0, 2.1)], [[0, 1, 2], [0, 2, 3]], 'caillebotis'); K.col(5.9, -.1, 4.45, 1.4, .62, 2.1, 0, .30); K.col(5.9, -.1, 5.75, 1.4, .3, .5, 0, .1)
    for x in (5.2, 6.6): K.tige((x, .5, 3.4), (x, .18, 5.5), .05, 'metal', JAUNE, 6); K.tige((x, 1.5, 3.4), (x, 1.18, 5.5), .022, 'metal', JAUNE, 6); K.tige((x, .5, 3.4), (x, 1.5, 3.4), .022, 'metal', JAUNE, 5); K.tige((x, .2, 5.5), (x, 1.18, 5.5), .022, 'metal', JAUNE, 5)
    # conteneurs
    pile(K, -21.6, 11.6, 0, 12.19, 2, 0, r, 'compagnie'); conteneur(K, -10.2, 11.2, 0, 0, 6.06, 4, (1, 1)); conteneur(K, 15.4, 10.6, 0, 180, 12.19, 1, logo='compagnie'); pile(K, 24.6, 17.8, 90, 6.06, 2, 6, r)
    pile(K, -27.8, 21.2, 90, 12.19, 2, 2, r, 'compagnie'); pile(K, -19.2, 19.2, 0, 6.06, 1, 7, r, 'fragile'); conteneur(K, -9.6, 21.6, 0, 0, 12.19, 0, (1, 1)); conteneur(K, -12.4, 21.6, 2.59, 0, 6.06, 6, logo='compagnie')
    pile(K, 2.2, 23.2, 90, 6.06, 2, 3, r); pile(K, 14.2, 19.6, 0, 6.06, 1, 2, r, 'compagnie'); pile(K, 28.4, 26.8, 90, 12.19, 3, 8, r)
    # toit praticable du conteneur de quai : escalier, abris
    volee(K, 23.35, 10.6, 0, 1.2, 2.59, 3.7, -90); K.pose('caisse0', 12.6, 2.59, 9.95, 8, .62); K.B(17.4, 2.59, 9.55, 2.2, .95, .07, 'metal', 0xd8d4c8, 0); K.image('rayures', 17.4, 2.8, 9.60, 1.6, .5); K.garde(9.35, 9.4, 9.35, 11.8, 2.59, 1.0, 'metal', JAUNE, style='tube'); K.pose('cables', 14.6, 2.59, 11.2, 0)
    # second toit : planche vers le conteneur ouvert, caisses en marches
    K.pose('caisse0', 9.8, 0, 19.7, 0, .56); K.pose('caisse0b', 10.6, .87, 19.6, 20, .5); K.pose('caisse0', 11.1, 0, 19.6, 6, .56); K.B(16.4, 2.59, 18.55, 1.6, .9, .07, 'metal', 0xc8a030, 0)
    # abris bas
    for x, z, a in ((-14.8, 8.4, 0), (-3.4, 9.0, 12), (9.8, 15.2, 90), (19.4, 14.8, 0), (-2.6, 17.6, 0), (-15.4, 15.4, 90), (21.5, 23.6, 8), (8.2, 28.2, 0), (-6, 26.6, 0), (28.6, 9.4, 90)): glissiere(K, x, z, a)
    for x, z, a in ((-6.4, 27.8, 20), (26.4, 40.5, 5), (5, 34, -30)): K.pose('palette', x, 0, z, a, 1.2); K.pose('caisse1' if x > 0 else 'caisse0', x, .16, z, a + 4, .66)
    barils(K, 17.8, 16.2, 3, r); barils(K, -24.8, 15.6, 4, r); barils(K, 7.5, 31, 3, r); K.pose('fourgon', 2.4, 0, 38, 160); K.pose('chariot', 18.5, 0, 25.0, 70); K.pose('poubelle', 10.8, 0, 31.6, 90); K.pose('poubelle', -8.3, 0, 33, -90)
    hangar(K, s, r); capitainerie(K, s, r)
    mat_(K, -15.6, 25.8, 11, 0); mat_(K, 20.4, 7.6, 11, 180); mat_(K, 6.8, 26.4, 11, 180); mat_(K, 28.8, 36.5, 9, -90, e=3600); mat_(K, -26.2, 8.2, 11, 180, 0xffb060)
    # clôtures : murs de béton, fil de fer, et rangée de conteneurs au fond
    for x, z0, z1 in ((-30.9, 5.4, 28.8), (30.9, 5.4, 47)):
        K.mur(x, *((z0, x, z1) if x < 0 else (z1, x, z0)), 0, 3.0, .24, 'beton', 0xc4beb0, dens=.6)
        for i in range(int((z1 - z0) / 3)): zz = z0 + 1.5 + i * 3; K.B(x, 0, zz, .4, 3.2, .3, 'beton', 0xb4aea0, .02, col=0, dens=.4); K.tige((x, 3.1, zz), (x - .35 * np.sign(x), 3.6, zz), .025, 'metal', 0x7a7a7a, 5)
        for k in range(3): K.tige((x - .1 * (k + .5) * np.sign(x), 3.22 + k * .15, z0), (x - .1 * (k + .5) * np.sign(x), 3.22 + k * .15, z1), .008, 'metal', 0x9a9a9a, 4)
        K.col(x, 3, (z0 + z1) / 2, .4, 9, z1 - z0, 0, f=2)
    pile(K, -2.4, 45.8, 0, 12.19, 3, 5, r); pile(K, 10.2, 45.8, 0, 12.19, 2, 0, r, 'compagnie'); pile(K, 23.0, 45.8, 0, 12.19, 3, 2, r); K.col(11, 0, 47.4, 42, 14, .5, f=2)
    # au-delà du mur : dalles et piles lointaines
    d, K.dens = K.dens, .12
    for x0, x1, z0, z1 in ((-75, -31, 5.3, 47), (-75, -31, 47, 90), (31, 75, 5.3, 47), (31, 75, 47, 90), (-31, 0, 47, 90), (0, 31, 47, 90)): K.grille([[(x, -.02, z) for z in (z0, z1)] for x in (x0, x1)], 'quai', 0xffffff, inv=True)
    K.dens = d; f, K.fin = K.fin, False
    for i in range(16):
        a = [(-38 - r.rand() * 25, 14 + r.rand() * 55), (38 + r.rand() * 25, 14 + r.rand() * 55), (-25 + r.rand() * 50, 54 + r.rand() * 25)][i % 3]; n = r.randint(2, 5); K.B(a[0], 0, a[1], 12.2, 2.6 * n, 2.44, 'tole', COUL[r.randint(9)], 0, ry=90 * r.randint(2), col=0, det=True)
    K.fin = f
    K.spawns.append([(*K.pt(x, 0, z), a + math.pi * s) for x, z, a in ((-18.5, 40.0, 0), (-3.5, 42.2, 0), (9.5, 41.5, 0), (25.4, 43.0, 0), (-23.0, 25.6, 0), (25.2, 36.6, 0))])
    for p in ((-11.4, 3.95, 30.2), (-14.9, 3.95, 30.2), (-18.4, 3.95, 30.2), (-25.4, 3.95, 30.2), (0, 10.2, 5.2), (0, 10.2, 11.6), (13.6, 2.59, 11.4), (16.8, 2.59, 10.6), (17.7, 3.6, 31.6), (14.2, 3.6, 31.6), (-14.8, 0, 9.4), (-3.2, 0, 10.2), (-2.6, 0, 18.6), (19.4, 0, 15.8), (-10.2, .14, 21.6), (2.0, .5, 3.0)): K.pts.append(K.pt(*p))


def port(K):
    barge(K); K.eaux.append([0, -1.35, 0, 80, 5.2])
    for i in range(4): K.B(-60 + i * 40, -5.2, 0, 40, .1, 12, 'plastique', 0x060a0c, 0, col=0, det=True)
    for s in (0, 1):
        with K.en(0, 0, 0, 180 * s): demi(K, s)


def monde(n):
    """nuit d'orage : plafond de nuages éclairé par la ville"""
    b = n.nodes['Background']; L = n.links; t = n.nodes.new('ShaderNodeTexCoord'); s = n.nodes.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Generated'], s.inputs[0]); r = n.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0.; e[0].color = (.030, .020, .012, 1); e[1].position = .75; e[1].color = (.010, .015, .028, 1); q = r.color_ramp.elements.new(.18); q.color = (.026, .027, .036, 1); L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = 1.6


SOL = ((-.45, .75, -.5), 0x9ab8ff, .16, 3.)
VUES = [((-6, 1.7, 26), (4, 4, 0)), ((0, 11.9, 14), (3, 1, -20)), ((-14.9, 5.6, 30.2), (0, 3, 0)), ((24, 1.8, 3), (0, 3, -14)), ((-20, 1.7, 39), (-12, 2.5, 28)), ((14.5, 5.3, 33), (8, 3, 10)), ((28, 26, 52), (0, 0, 0)), ((13, 4.3, 12), (-6, 2, -14))]
