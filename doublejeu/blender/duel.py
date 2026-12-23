"""DOUBLE JEU — les trois cartes du mode Duel, construites pour le tir à la lunette.
usage : duel.py <village|port|polaire> vue [n…]   → aperçus     duel.py <carte> [rapide]  → cuisson complète     duel.py <carte> ciel"""
from carte import *
import lointain as LO, duel_port as PO, duel_polaire as PL_
R = np.random.RandomState


# ====================================================================== morceaux communs
def maison(K, x, z, w, d, h, ry=0, mat='platre', t=0xffffff, vol=0x4a6a5a, y=0., toit=1.9, porte=True, seed=0, faces='avgd', deb=.4, lum=.25, sens=0, chem=True, faite=True):
    """maison fermée : façades percées, volets, porte, corniche, toit de tuiles, cheminée. Façade principale vers +z local"""
    r = R(seed + 11); ep = .36; et = max(1, round(h / 3.1)); he = h / et
    with K.en(x, z, y, ry):
        murs = dict(v=((-w / 2, d / 2, w / 2, d / 2), w), a=((w / 2, -d / 2, -w / 2, -d / 2), w), d=((w / 2, d / 2, w / 2, -d / 2), d), g=((-w / 2, -d / 2, -w / 2, d / 2), d))
        for f, ((xa, za, xb, zb), l) in murs.items():
            pi = toit if (toit and ((f in 'gd') if not sens else (f in 'va'))) else 0
            if f not in faces: K.mur(xa, za, xb, zb, 0, h, ep, mat, t, dos=False, haut=False, col=0, bouts=False, dens=.35, pignon=pi); continue
            n = max(1, int((l - 1.) / 2.3)); pas = l / n; ouv = []; ge = []; pp = r.randint(n) if (f == 'v' and porte) else -1
            for e in range(et):
                for i in range(n):
                    cx = (i + .5) * pas
                    if e == 0 and i == pp: ouv.append((cx - .55, 0, 1.1, 2.2)); ge.append('porte'); continue
                    if r.rand() < .12: continue
                    ouv.append((cx - .5, e * he + 1.0, 1.0, min(1.45, he - 1.35))); q = r.rand(); ge.append('allumee' if q < lum else 'volets' if q < lum + .3 else 'vitre')
            K.mur(xa, za, xb, zb, 0, h, ep, mat, t, ouv, dos=False, haut=False, col=0, bouts=False, pignon=pi)
            for o, g in zip(ouv, ge):
                K.fenetre(xa, za, xb, zb, 0, o, ep, g, vol)
                if g != 'porte' and r.rand() < .35: bac(K, *K_loc(xa, za, xb, zb, o[0] + o[2] / 2, ep / 2 + .12), o[1] - .02, .9, math.degrees(-math.atan2(zb - za, xb - xa)), r)
                if g == 'porte': K.B(*[q for q in (K_loc(xa, za, xb, zb, o[0] + .55, ep / 2 + .3)[0], 0, K_loc(xa, za, xb, zb, o[0] + .55, ep / 2 + .3)[1])], 1.5 if f in 'va' else .6, .14, .6 if f in 'va' else 1.5, 'pierre', 0xd8d0c0, .02, col=0)
        K.col(0, 0, 0, w + ep, h, d + ep)
        for (a, b) in ((-1, -1), (1, -1), (1, 1), (-1, 1)): # chaînes d'angle
            for i in range(int(h / .42)):
                q = .52 if i % 2 else .34; k = .34 if i % 2 else .52; K.B(a * (w / 2 + ep / 2 + .025 - q / 2), i * .42, b * (d / 2 + ep / 2 + .025 - k / 2), q, .40, k, 'pierre', 0xe6dcc4, .02, col=0, dens=.6, sauf='hb' if i % 2 else 'hb')
        K.B(0, 0, 0, w + ep + .10, .55, d + ep + .10, 'pierre', 0xb8ae98, .03, col=0, sauf='b')
        if toit:
            if sens: K.toit(0, 0, d + ep, w + ep, h, toit, 90, deb=deb)
            else: K.toit(0, 0, w + ep, d + ep, h, toit, 0, deb=deb)
            if chem:
                cx, cz = (r.uniform(-.3, .3) * w, .22 * d) if not sens else (.22 * w, r.uniform(-.3, .3) * d); K.B(cx, h + .3, cz, .7, toit + .5, .55, mat, t, .02); K.B(cx, h + toit + .8, cz, .86, .1, .7, 'pierre', 0xd8cbb0, .02); K.B(cx, h + toit + .9, cz, .4, .3, .3, 'tuile', 0xffffff, .02)
            bd = 'metal'; q = d / 2 + ep / 2 + deb
            if not sens:
                for e in (-1, 1): K.tige((-w / 2 - .4, h - deb * toit / (d / 2) - .02, e * (q + .06)), (w / 2 + .4, h - deb * toit / (d / 2) - .02, e * (q + .06)), .07, bd, 0x7a5a42, 8); K.tige((w / 2 + ep / 2 + .0, .3, e * (d / 2 + ep / 2 + .08)), (w / 2 + ep / 2, h - .3, e * (d / 2 + ep / 2 + .08)), .05, bd, 0x7a5a42, 8)


def K_loc(xa, za, xb, zb, s, off):
    l = math.hypot(xb - xa, zb - za); dx, dz = (xb - xa) / l, (zb - za) / l; return xa + dx * s - dz * off, za + dz * s + dx * off


def bac(K, x, z, y, l, ry, r, n=None):
    """jardinière fleurie"""
    with K.en(x, z, y, ry):
        K.B(0, 0, .06, l, .2, .2, 'tuile', 0xe0a080, .01, col=0, det=True)
        for i in range(n or int(l / .06)): feuille(K, r.uniform(-l / 2, l / 2) * .92, .2, .06 + r.uniform(-.06, .06), r, .16, (0xd83a3a, 0xf0a0b8, 0xffffff, 0xe85a20)[r.randint(4)] if r.rand() < .3 else 0)


def feuille(K, x, y, z, r, h, fleur=0):
    a = r.uniform(0, 6.28); b = r.uniform(.2, .9); h *= r.uniform(.6, 1.2); d = np.array([math.cos(a) * b, 1, math.sin(a) * b]); d /= np.linalg.norm(d); s = np.array([-math.sin(a), 0, math.cos(a)]) * h * .28; p = np.array([x, y, z]); n = np.cross(s, d); n = n / np.linalg.norm(n); m = p + d * h * .55; e = p + d * h
    c = [0x4a7a2c, 0x5e8a34, 0x3c6626][r.randint(3)]; K.piece([p, m + s, e, m - s] * 2, np.r_[np.tile(n, (4, 1)), np.tile(-n, (4, 1))], [(0, 0)] * 8, [[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6]], 'tissu', c)
    if fleur: K.tour(e[0], e[2], [(0, e[1] - .02), (.03, e[1]), (.035, e[1] + .02), (0, e[1] + .03)], 'tissu', fleur, 5, det=True)


def jarre(K, x, z, y=0., k=1., t=0xffffff, plante=True, seed=0):
    r = R(seed + int(abs(x * 7 + z * 13))); K.tour(x, z, [(.0, y), (.16 * k, y), (.27 * k, y + .22 * k), (.31 * k, y + .42 * k), (.24 * k, y + .60 * k), (.20 * k, y + .66 * k), (.26 * k, y + .72 * k), (.25 * k, y + .74 * k), (.18 * k, y + .70 * k), (0, y + .66 * k)], 'tuile', t, 14, dens=.6); K.col(x, y, z, .5 * k, .72 * k, .5 * k)
    if plante:
        for i in range(34): a = r.uniform(0, 6.28); q = r.uniform(0, .17) * k; feuille(K, x + math.cos(a) * q, y + .68 * k, z + math.sin(a) * q, r, .55 * k, 0xc83a6a if r.rand() < .2 else 0)


def caisses(K, x, z, y=0., n=3, seed=0, h=.62):
    r = R(seed); pos = [(0, 0, 0), (.72, 0, .1), (.33, h, .05), (-.7, 0, .15), (.05, 0, .75)][:n]
    for a, b, c in pos:
        with K.en(x + a, z + c, y + b, r.uniform(-9, 9)):
            K.B(0, 0, 0, .62, h, .62, 'bois', 0xd8b890, .008, dens=.8)
            for e in (-1, 1):
                for q in (.03, h - .12): K.B(0, q, e * .325, .66, .09, .03, 'bois', 0xb89468, .005, col=0, det=True); K.B(e * .325, q, 0, .03, .09, .62, 'bois', 0xb89468, .005, col=0, det=True)


def lanterne(K, x, y, z, ry=0, c=0xffa850, e=26., murale=True):
    with K.en(x, z, y, ry):
        if murale: K.tige((0, .30, -.02), (0, .36, .34), .014, 'metal', 0x1c1c1e, 6); K.tige((0, .05, -.02), (0, .33, .22), .01, 'metal', 0x1c1c1e, 5); K.B(0, .0, -.01, .10, .42, .03, 'metal', 0x1c1c1e, .005, col=0, det=True); q = .34
        else: q = 0
        for a in range(4): w = math.pi / 4 + a * math.pi / 2; K.tige((.08 * math.cos(w), -.02, q + .08 * math.sin(w)), (.12 * math.cos(w), .26, q + .12 * math.sin(w)), .008, 'metal', 0x1c1c1e, 4)
        K.tour(0, q, [(.16, .25), (.12, .30), (.03, .36), (0, .40)], 'metal', 0x1c1c1e, 4, det=True); K.tour(0, q, [(0, -.05), (.10, -.03), (.10, 0), (0, .0)], 'metal', 0x1c1c1e, 4, det=True); K.tour(0, q, [(0, .02), (.035, .05), (.045, .11), (.02, .18), (0, .2)], 'lum', c, 8, det=True); K.lampe(0, .1, q, c, e, .10)


def linge(K, a, b, seed=0, fl=.35):
    """corde à linge : draps et chemises qui pendent"""
    r = R(seed); q = K.cable(a, b, fl, .008, 'tissu', 0xe8e0d0, 14); a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); d = (b - a) / L; s = .5
    while s < L - .9:
        w = r.uniform(.45, 1.2); h = r.uniform(.55, 1.15); f = lambda t: a + (b - a) * t - np.array([0, fl * 4 * t * (1 - t), 0]); c = [0xf4efe4, 0xd8523c, 0x5a86b0, 0xe8c25a, 0xf4efe4, 0x8fae8a][r.randint(6)]; n = np.array([-d[2], 0, d[0]]); ph = r.uniform(0, 6)
        P = np.array([[f((s + w * i / 8) / L) + np.array([0, -h * j / 4, 0]) + n * (.05 * math.sin(i * 1.7 + ph) * j / 4 + .10 * j / 4 * math.sin(ph)) for j in range(5)] for i in range(9)])
        for iv in (False, True): K.grille(P, 'tissu', c, det=True, inv=iv)
        s += w + r.uniform(.12, .5)


def auvent(K, x, z, w, d, y, ry, c1, c2=0xf2ead8, n=8, chute=.55, pieds=True):
    """étal : toile rayée bombée, montants, comptoir garni"""
    with K.en(x, z, 0, ry):
        for i in range(n):
            xa, xb = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n; c = c1 if i % 2 else c2
            P = np.array([[(xx, y - chute * (j / 6) ** 1.4 + .05 * math.sin(math.pi * (xx + w / 2) / w * 3), -d / 2 + d * j / 6) for j in range(7)] + [(xx, y - chute - .22 - .05 * abs(math.sin(math.pi * k_)), d / 2 + .01)] for xx, k_ in ((xa, 0), ((xa + xb) / 2, .5), (xb, 0))])
            K.grille(P, 'tissu', c, inv=True, dens=.8); K.grille(P - (0, .012, 0), 'tissu', c, det=True)
        if pieds:
            for e in (-1, 1):
                K.B(e * (w / 2 - .06), 0, d / 2 - .06, .08, y - chute, .08, 'bois', 0x8a6444, .008, col=2, det=True); K.B(e * (w / 2 - .06), 0, -d / 2 + .06, .08, y - .02, .08, 'bois', 0x8a6444, .008, col=2, det=True)


def etal(K, x, z, ry, c1, seed=0):
    r = R(seed); w = 3.2; auvent(K, x, z, w, 2.2, 2.75, ry, c1)
    with K.en(x, z, 0, ry):
        K.B(0, 0, .35, w - .3, .82, .8, 'bois', 0xb08a60, .015); K.B(0, .82, .35, w - .1, .06, .95, 'bois', 0xc8a070, .015, col=0)
        for i in range(5): # cagettes de fruits
            cx = -1.2 + i * .6; f = [0xe8842a, 0xd03a2a, 0xe8c83a, 0x6a9a3a, 0x7a3a6a][(i + seed) % 5]; K.B(cx, .88, .38, .52, .06, .62, 'bois', 0xd8b888, .004, col=0, det=True)
            for e in (-1, 1): K.B(cx, .90, .38 + e * .30, .52, .13, .02, 'bois', 0xd8b888, .003, col=0, det=True); K.B(cx + e * .25, .90, .38, .02, .13, .6, 'bois', 0xd8b888, .003, col=0, det=True)
            for a in range(4):
                for b in range(4): q = .062; K.tour(cx - .18 + a * .12 + r.uniform(-.01, .01), .16 + b * .145, [(q, .95), (q, 1.02), (0, 1.06)], 'plastique', f, 5, det=True)
        caisses(K, .9, -.55, 0, 2, seed); K.pose('baril', -1.0, 0, -.5, 20, .8)


def cypres(K, x, z, y=0., h=1.): K.pose('cypres', x, y, z, K.R.rand() * 360, h, col=0); K.col(x, y, z, .5, 6 * h, .5); K.col(x, y + 1, z, 1.5 * h, 6 * h, 1.5 * h, 0, f=3)


# ====================================================================== 1. LES DEUX CLOCHERS
VZ = (-31, -47, 31, 47)
def village(K):
    dl = 'dalles'
    # sol : place basse au centre, quartiers hauts (+1,2 m) aux deux bouts
    for i in range(6):
        for j in range(4): K.grille([[(-31 + 62 * (i + a) / 6, 0, -17.5 + 35 * (j + b) / 4) for b in (0, 1)] for a in (0, 1)], dl, 0xf4e6d0, inv=True)
    K.col(0, -2, 0, 70, 2, 40)
    # calade autour de la fontaine
    for a in (12, 102, 192, 282): # murets en arc : abris accroupis
        n = 5
        for i in range(n):
            b = math.radians(a + 11 * i); x, z = 8.6 * math.cos(b), 8.6 * math.sin(b); K.B(x, 0, z, .42, .92, 1.72, 'pierre', 0xe6dabc, .03, ry=-math.degrees(b)); K.B(x, .92, z, .56, .1, 1.74, 'pierre', 0xf4ead4, .03, ry=-math.degrees(b), col=0)
        for i in (-.7, n - .3): b = math.radians(a + 11 * i); jarre(K, 8.6 * math.cos(b), 8.6 * math.sin(b), 0, .95, seed=a)
    fontaine(K)
    for s in (0, 1):
        with K.en(0, 0, 0, 180 * s): demi(K, s)


def fontaine(K):
    K.tour(0, 0, [(2.9, 0), (2.95, .12), (2.75, .18), (2.7, .62), (2.85, .68), (2.9, .80), (2.55, .80), (2.5, .74), (2.5, .1), (0, .1)], 'pierre', 0xf0e6d0, 40); K.col(0, 0, 0, 5.4, .8, 2.3); K.col(0, 0, 0, 2.3, .8, 5.4); K.col(0, 0, 0, 4.2, .8, 4.2, 45)
    K.tour(0, 0, [(.62, .1), (.55, .5), (.32, .75), (.26, 1.5), (.36, 1.7), (.9, 1.95), (1.35, 2.15), (1.42, 2.28), (1.3, 2.28), (.9, 2.12), (.2, 2.05), (.2, 2.9), (.3, 3.0), (.62, 3.2), (.66, 3.28), (.2, 3.22), (.16, 3.7)], 'pierre', 0xe6dac0, 28); K.col(0, .8, 0, .9, 3.2, .9); K.col(0, 1.95, 0, 2.3, .35, 2.3)
    K.pose('canard', 0, 3.62, 0, 40, 1.5, col=0); K.eaux.append([*K.pt(0, .66, 0), 2.5]); K.eaux.append([*K.pt(0, 2.22, 0), 1.3])


def demi(K, s):
    t = [(0xf6dcb4, 0xe8b08c, 0xf0e4c8, 0xdca878), (0xf0d0a0, 0xe4c0a0, 0xf4ecd8, 0xd89a78)][s]; v = [(0x3f6f62, 0x2f5878, 0x7a3a30, 0x566a3a), (0x2f5878, 0x7a3a30, 0x3f6f62, 0x8a6a3a)][s]; Y = 1.2; dl = 'dalles'
    # quartier haut
    for i in range(5):
        for j in range(3): K.grille([[(-31 + 62 * (i + a) / 5, Y, 17.5 + 29.5 * (j + b) / 3) for b in (0, 1)] for a in (0, 1)], dl, 0xeedec4, inv=True)
    K.col(0, -2, 32.4, 70, 2 + Y, 29.8)
    # soutènement et emmarchements
    for xa, xb in ((-31, -10), (-3, 12), (19, 31)): K.mur(xb, 17.45, xa, 17.45, -.1, Y + .1, .5, 'pierre', 0xe0d2b4, dos=False, col=0, dens=.8); K.B((xa + xb) / 2, Y - .02, 17.45, xb - xa, .16, .62, 'pierre', 0xf0e4cc, .03, col=0); K.col((xa + xb) / 2, 0, 17.6, xb - xa, Y + .14, .7)
    K.escalier(-6.5, 16.2, 0, 7, Y, 2.6, 0, 'pierre', 0xf0e4cc, 7); K.escalier(15.5, 16.2, 0, 7, Y, 2.6, 0, 'pierre', 0xf0e4cc, 7)
    for x in (-10, -3, 12, 19): K.B(x, 0, 16.4, .5, Y + .95, 2.9, 'pierre', 0xe0d2b4, .03); K.B(x, Y + .95, 16.4, .64, .12, 3.04, 'pierre', 0xf0e4cc, .03, col=0); jarre(K, x, 15.4, Y + 1.07, .8, seed=s)
    K.B(4.5, Y + .14, 17.45, 14.4, .62, .42, 'pierre', 0xe0d2b4, .03); K.B(4.5, Y + .76, 17.45, 14.6, .1, .56, 'pierre', 0xf0e4cc, .03, col=0) # parapet : on se cache accroupi
    eglise(K, s, Y); maison_ouverte(K, s, Y, t[0], v[0]); terrasse(K, s, Y, t[1], v[1])
    # maison du milieu : coupe la ligne droite entre les deux départs
    maison(K, -4.5, 33.5, 8, 7, 6.4, 180, 'platre', t[2], v[2], Y, 1.9, seed=3 + s, lum=.3)
    # ceinture (vue de loin : arêtes simples)
    K.fin = False
    with K.en(0, 0, Y):
        for i, (x, w, h) in enumerate(((-24, 9, 7.2), (-14, 10, 9.2), (-4, 9, 6.3), (5.5, 9, 8.6), (15, 9, 6.8), (24.5, 9, 9.0))): maison(K, x, 45.6, w, 5, h, 180, ['platre', 'ocre', 'platre'][i % 3], [0xf4e0c0, 0xffffff, 0xe8b49a, 0xf0e8d4, 0xf0d8b0, 0xe0b890][(i + s) % 6], v[i % 4], 0, 1.5, seed=20 + i + 10 * s, faces='v', chem=i % 2 == 0)
        for i, (z, w, h) in enumerate(((22, 8.4, 8.4), (31, 9, 6.6), (39.5, 7.6, 8.8))): maison(K, 32.2, z, w, 5, h, -90, ['ocre', 'platre', 'platre'][(i + s) % 3], [0xf6e4c4, 0xe6b498, 0xf2e6cc][i], v[(i + 1) % 4], 0, 1.5, seed=50 + i + 10 * s, faces='v', chem=i == 1)
        for i, (z, w, h) in enumerate(((23, 8.4, 6.4), (32, 9, 8.2), (40.5, 7.6, 6.0))): maison(K, -32.2, z, w, 5, h, 90, ['platre', 'ocre', 'platre'][(i + s) % 3], [0xe6b498, 0xf6e4c4, 0xf2e6cc][i], v[(i + 2) % 4], 0, 1.5, seed=70 + i + 10 * s, faces='v', chem=i == 0)
    # place basse : belvédère sur la mer d'un côté, façades de l'autre
    K.garde(-30.4, -4, -30.4, 17.2, 0, 1.05, 'pierre', 0xf0e4cc, style='pierre', col=1); K.col(-31.2, 0, 6.5, 1, 6, 30, f=2)
    for z in (-1, 7.5, 15): cypres(K, -28.6, z, 0, .75)
    maison(K, 32.4, 11.6, 11, 5, 7.4, -90, 'ocre', 0xffffff, v[3], 0, 1.6, seed=90 + s, faces='v'); K.fin = True; arche(K, 29.9, 4.6, 90)
    # couverts de la place
    etal(K, -12.5, 9.5, 20, [0xc84a34, 0x3a6a8a][s], 1 + s); etal(K, 9.2, 10.2, -165, [0xd89a30, 0x4a7a4a][s], 4 + s); etal(K, 21.5, 5.0, 80, [0x4a7a4a, 0xc84a34][s], 7 + s)
    ruine(K, s); caisses(K, -21, 12.8, 0, 5, 5 + s); caisses(K, 3.5, 6.9, 0, 3, 8 + s); charrette(K, -20.5, 4.5, 25 + s * 40); puits(K, 16.5, 12.6)
    for x, z in ((13.5, 14.6), (2, 14.6)): K.pose('palmier', x, 0, z, K.R.rand() * 360, .95, col=0); K.col(x, 0, z, .55, 5, .55); bordure(K, x, z)
    for x, z, y in ((-15.2, 5, 0), (-8.4, 20.2, Y), (11.6, 14.5, 0), (25.6, 9, 0), (-.8, 28.6, Y), (15.6, 34.0, Y)): jarre(K, x, z, y, 1.0 + .3 * K.R.rand(), seed=s)
    K.pose('buisson', -24.8, 0, 14.8, 30, 1.6); K.pose('buisson', -23.2, 0, 15.6, 80, 1.2)
    linge(K, (-.4, Y + 5.2, 34), (4.4, Y + 5.0, 27.6), 3 + s); linge(K, (4.6, Y + 5.6, 40), (-.6, Y + 5.3, 36), 8 + s); linge(K, (13.6, Y + 5.6, 24), (18.6, Y + 6.4, 24.5), 13 + s)
    for a, b in (((-28.9, 7.4, 30), (-20, 7.6, 34)), ((14, 6.8, 21), (19, 6.4, 20.4))): K.cable(a, b, .5, .012, 'plastique', 0x18181a, 8)
    lanterne(K, -4.5 - 1.6, Y + 2.7, 29.78, 180); lanterne(K, 19.2, Y + 2.5, 18.62, 180); lanterne(K, 29.4, 3.0, 12, -90); lanterne(K, -14.05, Y + 2.7, 25, 90)
    K.spawns.append([(*K.pt(x, Y, z), a + math.pi * s) for x, z, a in ((-6.5, 41.4, 0), (22.5, 41.4, 0), (-24, 41.4, 0), (8, 41.0, 0), (-26.5, 20.5, 0), (27, 20.4, 0))])
    for p in ((4.0, Y, 18.4), (-1.8, Y, 18.4), (22, Y + 3.72, 19.7), (18.4, Y + 3.72, 23), (7.2, Y + 3.42, 21.2), (10.8, Y + 3.42, 21.2), (-17, Y + 8.4, 26.0), (-15.2, Y + 8.4, 27), (-12.5, 0, 8.6), (3.5, 0, 7.8), (-26.5, Y, 19), (15.5, 0, 13.6)): K.pts.append(K.pt(*p))


def bordure(K, x, z):
    K.tour(x, z, [(1.05, 0), (1.08, .34), (1.0, .42), (.86, .42), (.84, .3), (.3, .32)], 'pierre', 0xf0e4cc, 20, dens=.7); K.col(x, 0, z, 1.9, .42, 1.4); K.col(x, 0, z, 1.4, .42, 1.9); r = R(int(abs(x * 10 + z)))
    for i in range(60): a = r.uniform(0, 6.28); q = r.uniform(.25, .8); feuille(K, x + math.cos(a) * q, .3, z + math.sin(a) * q, r, .34, 0xf0a0b8 if r.rand() < .2 else 0)


def arche(K, x, z, ry):
    """porche au bout de la rue"""
    with K.en(x, z, 0, ry):
        K.mur(-3.4, 0, 3.4, 0, 0, 5.6, 1.0, 'pierre', 0xe6d8b8, [(1.8, 0, 3.2, 4.1, 'arc')]); K.toit(0, 0, 6.6, 1.1, 5.6, .5, 0, deb=.25)
        for i in range(-6, 7): a = math.radians(i * 15); K.B(1.78 * math.sin(a), 2.5 + 1.78 * math.cos(a) - .22, .52, .42, .44, .12, 'pierre', 0xf4ead4, .02, col=0, dens=.7, rz=-math.degrees(a))
        for q in range(16): K.B(-1.5 + .2 * q, 0, -.2, .17, 3.9 - abs(q - 7.5) * .10, .06, 'bois', 0x5a3e2a, .008, col=0, dens=.7)
        K.col(0, 0, -.2, 3.2, 4.2, .2); lanterne(K, 0, 4.35, .52, 0, e=30)


def ruine(K, s):
    """vieux mur de la place : deux arches et des trous de tir"""
    with K.en(-3.6, 11.2, 0, 8):
        K.mur(-5.2, 0, 3.4, 0, 0, 3.3, .62, 'pierre', 0xdccfae, [(1.0, 0, 1.9, 2.75, 'arc'), (4.3, 1.15, .8, .8), (6.4, 0, 1.4, 2.4, 'arc')])
        r = R(5 + s)
        for i in range(15): w = r.uniform(.35, .7); K.B(-5.2 + .3 + i * .59, 3.3, r.uniform(-.05, .05), w, r.uniform(.12, .6), .56, 'pierre', 0xe6dabc, .05, ry=r.uniform(-8, 8), dens=.7)
        for i in range(9): q = r.uniform(.2, .5); K.B(3.8 + r.uniform(0, 1.6), 0, r.uniform(-.9, .9), q * 1.4, q, q, 'pierre', 0xdccfae, .05, ry=r.uniform(0, 90), rz=r.uniform(-15, 15), dens=.7)


def puits(K, x, z):
    K.tour(x, z, [(1.0, 0), (1.0, .8), (1.1, .84), (1.1, .96), (.78, .96), (.76, .8), (.76, .1), (0, .1)], 'pierre', 0xe0d4b8, 22); K.col(x, 0, z, 1.9, .96, 1.2); K.col(x, 0, z, 1.2, .96, 1.9)
    with K.en(x, z, 0, 20):
        for e in (-1, 1): K.B(e * .95, .9, 0, .14, 1.75, .14, 'bois', 0x7a5638, .01, col=0, dens=.7)
        K.B(0, 2.6, 0, 2.2, .14, .14, 'bois', 0x7a5638, .01, col=0, dens=.7); K.tige((-.95, 2.1, 0), (.95, 2.1, 0), .07, 'bois', 0x8a6444, 8); K.tige((.1, 2.05, 0), (.1, 1.35, 0), .012, 'tissu', 0xc8b088, 5); K.tour(.1, 0, [(0, 1.05), (.12, 1.05), (.15, 1.33), (.13, 1.33), (.1, 1.1)], 'metal', 0x8a8a88, 12, det=True); K.toit(0, 0, 2.3, 1.5, 2.7, .6, 0, deb=.22, col=0)


def charrette(K, x, z, ry):
    with K.en(x, z, 0, ry):
        K.B(0, .72, 0, 2.6, .1, 1.3, 'bois', 0xa07850, .012, col=0)
        for e in (-1, 1):
            for q in (0, 1, 2): K.B(0, .86 + q * .2, e * .66, 2.6, .15, .05, 'bois', 0xa07850, .01, col=0, dens=.7, rx=e * 8)
            A = np.linspace(0, 2 * np.pi, 21); K.grille(np.stack([np.stack([.2 + .60 * np.cos(A), .6 + .60 * np.sin(A), np.full(21, e * .84 + d)], 1) for d in (-.04, .04)], 1), 'bois', 0x6a4a30, inv=False); K.grille(np.stack([np.stack([.2 + .50 * np.cos(A), .6 + .50 * np.sin(A), np.full(21, e * .84 + d)], 1) for d in (-.04, .04)], 1), 'bois', 0x6a4a30, inv=True)
            for d in (-.04, .04): K.grille(np.stack([np.stack([.2 + r * np.cos(A), .6 + r * np.sin(A), np.full(21, e * .84 + d)], 1) for r in (.5, .6)], 1), 'bois', 0x6a4a30, inv=d < 0)
            for i in range(8): a = i * math.pi / 4; K.tige((.2, .6, e * .84), (.2 + .52 * math.cos(a), .6 + .52 * math.sin(a), e * .84), .025, 'bois', 0x7a5638, 6)
            K.tige((-1.2, .75, e * .5), (-2.9, .62 - .3, e * .32), .04, 'bois', 0x7a5638, 6)
        K.tige((.2, .6, -.9), (.2, .6, .9), .05, 'metal', 0x3a3a3c, 8); r = R(3)
        for i in range(5): K.B(-.9 + i * .45, .82, r.uniform(-.2, .2), .5, .34, .8, 'tissu', [0xc8a868, 0xb89858][i % 2], .06, ry=r.uniform(-12, 12), col=0, dens=.7)
        K.col(0, 0, 0, 2.7, 1.35, 1.8)


def eglise(K, s, Y):
    """clocher praticable : escalier extérieur, terrasse du bas-côté, volée intérieure, chambre des cloches ouverte aux quatre vents"""
    m, t, cl = 'pierre', [0xf2e4c4, 0xeeddc0][s], 0xfaf0dc
    with K.en(-17, 27, Y):
        a = 2.75; ep = .55; hb = 8.4; ht = 12.4 # tour 5,5 × 5,5
        murs = (((-a, a, a, a), 'v'), ((a, a, a, -a), 'd'), ((a, -a, -a, -a), 'a'), ((-a, -a, -a, a), 'g'))
        for (xa, za, xb, zb), f in murs:
            l = 2 * a; ouv = [(l / 2 - .95, hb + .95, 1.9, 2.75, 'arc')]
            if f == 'd': ouv += [(l / 2 - .6 + 1.2, 4.02, 1.15, 2.3, 'arc')]
            if f == 'a': ouv += [(l / 2 - .3, 2.4, .6, 1.3, 'arc'), (l / 2 - .3, 5.6, .6, 1.3, 'arc')]
            K.mur(xa, za, xb, zb, 0, ht, ep, m, t, ouv, haut=False, bouts=False)
        for (i, j) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            for q in range(27): w, d = (.66, .42) if q % 2 else (.42, .66); K.B(i * (a + ep / 2 + .03 - w / 2), q * .46, j * (a + ep / 2 + .03 - d / 2), w, .44, d, m, cl, .02, col=0, sauf='hb', dens=.6)
        for y, o in ((hb - .1, .16), (hb + .72, .08), (ht - .25, .28)): K.B(0, y, a + ep / 2 + o / 2 - .02, 2 * a + ep + 2 * o, .22, o + .04, m, cl, .03, col=0, dens=.7); K.B(0, y, -a - ep / 2 - o / 2 + .02, 2 * a + ep + 2 * o, .22, o + .04, m, cl, .03, col=0, dens=.7); K.B(a + ep / 2 + o / 2 - .02, y, 0, o + .04, .22, 2 * a + ep, m, cl, .03, col=0, dens=.7); K.B(-a - ep / 2 - o / 2 + .02, y, 0, o + .04, .22, 2 * a + ep, m, cl, .03, col=0, dens=.7)
        i_ = a - ep / 2; w = 1.15 # volées intérieures : 4 → 8,4
        K.B(0, 3.8, 0, 2 * i_, .2, 2 * i_, 'bois', 0xb08a60, 0, sauf='gdac')
        # départ côté porte (x+, z−) ; montée le long des murs
        c = i_ - w / 2; H4 = (hb - 4.0) / 3
        def palier(x, z, y): K.B(x, y - .14, z, w, .14, w, 'bois', 0xb89468, .01, dens=.6)
        L = 2 * i_ - 2 * w
        K.escalier(c, 0, 4.0, w, H4, L, 0, 'bois', 0xb89468, 7, plein=False); palier(c, c, 4 + H4)
        K.escalier(0, c, 4 + H4, w, H4, L, -90, 'bois', 0xb89468, 7, plein=False); palier(-c, c, 4 + 2 * H4)
        K.escalier(-c, 0, 4 + 2 * H4, w, H4, L, 180, 'bois', 0xb89468, 7, plein=False)
        K.voies.append([K.pt(*q) for q in ((3.9, 4, .6), (3.9, 4, -1.2), (1.8, 4.05, -1.2), (1.9, 4 + H4, 1.9), (-1.9, 4 + 2 * H4, 1.9), (-1.9, hb, -1.9), (.9, hb, -1.9), (1.2, hb, .3))])
        for q, e in (((-.3, 6.6, -1.2), 150), ((.4, 11.2, .2), 120), ((0, 3.2, 0), 60)): K.lampe(*q, 0xffb870, e, .15, 0)
        # plancher des cloches, percé au-dessus de la dernière volée
        xk = -.15; zk = i_ - w # percé aussi au-dessus de la fin de la deuxième volée
        for x, z, ww, d in ((w / 2, -w / 2, 2 * i_ - w, 2 * i_ - w), ((xk + i_) / 2, c, i_ - xk, w), (-c, -i_ + w / 2, w, w)): K.B(x, hb - .2, z, ww, .2, d, 'bois', 0xb08a60, .0, dens=.8)
        K.garde(-c + w / 2, -i_ + w, -c + w / 2, zk, hb, .95, 'bois', 0x7a5638, .3); K.garde(-c + w / 2, zk, xk, zk, hb, .95, 'bois', 0x7a5638, .3); K.garde(xk, zk, xk, i_, hb, .95, 'bois', 0x7a5638, .3)
        for e, q in ((0, 0),): cloche(K, .35, hb + 3.1, 0, 1.0)
        for e in (-1, 1): K.B(0, ht - .75, e * .5, 2 * a, .2, .2, 'bois', 0x7a5638, .015, col=0, dens=.6)
        # flèche
        q = a + ep / 2 + .35; P = [(-q, -q), (q, -q), (q, q), (-q, q)]; hf = 4.6
        for k in range(4):
            A, B_ = P[k], P[(k + 1) % 4]; ro = 3; G = [[(A[0] + (B_[0] - A[0]) * u, 0, A[1] + (B_[1] - A[1]) * u) for u in (0, 1)]]
            nr = norm(np.array([(A[1] + B_[1]) * 0 + (A[0] + B_[0]) / 2, q * q / hf, (A[1] + B_[1]) / 2])); N = 4 * 18; rows = []
            for j in range(ro + 1):
                f = 1 - j / ro * .985; rows.append([np.array([(A[0] + (B_[0] - A[0]) * i / N) * f, ht + hf * j / ro, (A[1] + (B_[1] - A[1]) * i / N) * f]) + nr * (.045 * (0, 1, 1, 0)[i % 4] * f) for i in range(N + 1)])
            K.grille(np.array(rows).transpose(1, 0, 2), 'tuile', 0xffffff, inv=True, dens=.7); K.tige((A[0], ht + .03, A[1]), (0, ht + hf, 0), .10, 'tuile', 0xffffff, 8)
        K.B(0, ht - .03, 0, 2 * q, .06, 2 * q, 'bois', 0x8a6a4a, 0, col=0, dens=.4); K.col(0, ht, 0, 2 * q * .8, 1.4, 2 * q * .8); K.col(0, ht + 1.4, 0, 2.6, 1.6, 2.6)
        K.tige((0, ht + hf - .1, 0), (0, ht + hf + 1.5, 0), .035, 'metal', 0x2a2a2c, 6); K.tige((-.35, ht + hf + 1.0, 0), (.35, ht + hf + 1.0, 0), .03, 'metal', 0x2a2a2c, 6); K.tour(0, 0, [(0, ht + hf - .1), (.16, ht + hf + .02), (0, ht + hf + .2)], 'or', 0xffffff, 10, det=True)
        # cadran
        K.tour(0, 0, [(0, 0)] * 2, m, t, 4, det=True) if 0 else None
        with K.en(0, -a - ep / 2 - .03, 7.35, 180): cadran(K, .85)
        # nef et bas-côté terrasse (y = 4)
        K.mur(4.6, 3.05, 4.6, 14.5, 0, 3.8, .5, m, t, [(2.0, 0, 1.5, 2.6, 'arc'), (5.2, 1.3, .8, 1.7, 'arc'), (8.3, 1.3, .8, 1.7, 'arc')], dos=False, col=0); K.mur(2.75, 3.05, 4.6, 3.05, 0, 3.8, .5, m, t, dos=False, col=0) if 0 else None
        K.mur(4.6, -2.75, 4.6, 3.05, 0, 3.8, .5, m, t, [(2.3, 1.2, .8, 1.7, 'arc')], dos=False, col=0); K.mur(3.0, -2.75, 4.6, -2.75, 0, 3.8, .5, m, t, dos=False, col=0) if 0 else K.mur(4.85, -2.5, 3.0, -2.5, 0, 3.8, .5, m, t, dos=False, col=0)
        K.B(3.8, 3.8, 5.9, 2.2, .2, 17.6, 'pierre', 0xf0e4cc, .02, col=0); K.col(3.85, 0, 5.9, 2.1, 4.0, 17.4)
        for e in ((2.0, 0, 1.5, 2.6),): K.fenetre(4.6, 3.05, 4.6, 14.5, 0, (*e, 'arc'), .5, 'porte', 0x5a3a26)
        for o in ((5.2, 1.3, .8, 1.7, 'arc'), (8.3, 1.3, .8, 1.7, 'arc')): K.fenetre(4.6, 3.05, 4.6, 14.5, 0, o, .5, 'allumee', None, lum=0xff9a50)
        K.fenetre(4.6, -2.75, 4.6, 3.05, 0, (2.3, 1.2, .8, 1.7, 'arc'), .5, 'allumee', None, lum=0xff9a50)
        # parapet bas du côté de la place, garde-corps le long
        K.B(4.75, 4.0, .1, .3, .62, 5.6, m, cl, .03); K.garde(4.75, 3.0, 4.75, 6.7, 4.0, 1.0); K.garde(4.75, 8.3, 4.75, 14.6, 4.0, 1.0); K.garde(4.75, 14.6, 2.9, 14.6, 4.0, 1.0); K.B(3.9, 4.0, -2.55, 2.0, .95, .3, m, cl, .03)
        K.escalier(5.8, 10.9, 0, 1.6, 4.0, 5.2, 180, 'pierre', 0xf0e4cc, 20); K.B(5.8, 0, 7.5, 1.6, 4.0, 1.6, 'pierre', 0xf0e4cc, .02, dens=.8)
        K.garde(6.55, 8.3, 6.55, 6.75, 4.0, 1.0); K.garde(6.55, 6.75, 4.75, 6.75, 4.0, 1.0)
        for i in range(6): K.B(6.55, 4.0 * (1 - (i + .5) / 6), 8.7 + i * .87, .05, .95, .05, 'metal', 0x24262a, .01, col=0, det=True)
        K.tige((6.55, 4.95, 8.3), (6.55, .95, 13.5), .03, 'metal', 0x24262a, 6); K.col(6.6, 0, 10.9, .06, 1.0, 5.2, 180, 5.0, f=2)
        # nef
        K.mur(2.75, 14.5, -4.6, 14.5, 0, 6.6, .5, m, t, dos=False, col=0, pignon=0, dens=.6); K.mur(2.75, 2.75, 2.75, 14.5, 3.9, 2.7, .5, m, t, [(1.8, .7, .8, 1.3, 'arc'), (4.9, .7, .8, 1.3, 'arc'), (8.0, .7, .8, 1.3, 'arc')], dos=False, col=0); K.mur(-4.6, 14.5, -4.6, 2.75, 0, 6.6, .5, m, t, dos=False, col=0, dens=.6); K.mur(-4.6, 2.75, -2.75, 2.75, 0, 6.6, .5, m, t, dos=False, col=0)
        for o in ((1.8, .7, .8, 1.3, 'arc'), (4.9, .7, .8, 1.3, 'arc'), (8.0, .7, .8, 1.3, 'arc')): K.fenetre(2.75, 2.75, 2.75, 14.5, 3.9, o, .5, 'allumee', None, lum=0xff9a50)
        K.col(-.9, 0, 8.7, 7.6, 6.6, 11.9); K.toit(-.9, 8.8, 11.6, 7.8, 6.6, 1.9, 90, deb=.35)
    lanterne(K, -17 + 4.9, Y + 2.9, 27 + 4.2, 90)


def cadran(K, r):
    A = np.linspace(0, 2 * np.pi, 33); K.poly((0, 0, .02), (1, 0, 0), (0, 1, 0), [(r * math.cos(a), r * math.sin(a)) for a in A[:-1]], [], 'platre', 0xf8f0dc, n=(0, 0, 1))
    K.grille(np.stack([np.stack([q * np.cos(A), q * np.sin(A), np.full(33, d)], 1) for q, d in ((r, .02), (r + .02, .09), (r + .12, .09), (r + .15, 0))], 1), 'pierre', 0xe0d0b0, inv=False, dens=.7)
    for i in range(12): a = i * math.pi / 6; K.B(math.sin(a) * r * .86, math.cos(a) * r * .86 - .06, .03, .045, .13, .02, 'metal', 0x2a2420, 0, col=0, det=True, rz=-math.degrees(a))
    for a, l, w in ((-55, .5, .06), (62, .72, .045)): b = math.radians(a); K.B(math.sin(b) * r * l / 2, math.cos(b) * r * l / 2 - r * l / 2, .05, w, r * l, .02, 'metal', 0x2a2420, 0, col=0, det=True, rz=-a)


def cloche(K, x, y, z, k):
    """cloche de bronze sous son joug"""
    K.tour(x, z, [(.0, y), (.18 * k, y - .02), (.26 * k, y - .12 * k), (.30 * k, y - .45 * k), (.40 * k, y - .8 * k), (.55 * k, y - .98 * k), (.57 * k, y - 1.04 * k), (.50 * k, y - 1.04 * k), (.34 * k, y - .75 * k), (.2 * k, y - .2 * k)][::-1], 'or', 0xb8925a, 24); K.B(x, y, z, .3, .3, 1.4 * k, 'bois', 0x6a4a30, .03, col=0, dens=.7); K.tige((x, y - .2, z), (x, y - 1.12 * k, z), .035, 'metal', 0x3a3a3c, 6); K.tour(x, z, [(0, y - 1.22 * k), (.1, y - 1.12 * k), (0, y - 1.0 * k)], 'metal', 0x3a3a3c, 8, det=True); K.col(x, y - 1.0 * k, z, .8 * k, 1.1 * k, .8 * k)


def maison_ouverte(K, s, Y, t, v):
    """maison de tir : escalier intérieur, deux fenêtres sur la place et un balcon"""
    w, d, h = 9.4, 7.4, 6.6; ep = .36; e1 = 3.4
    with K.en(9, 23.6, Y):
        V = [(1.2, 1.0, 1.0, 1.4), (6.9, 0, 1.15, 2.25), (1.35, e1 + .95, 1.1, 1.4), (4.15, e1 + .02, 1.1, 2.3), (6.95, e1 + .95, 1.1, 1.4)] # façade sud (−z)
        K.mur(w / 2, -d / 2, -w / 2, -d / 2, 0, h, ep, 'ocre' if s else 'platre', t, V, 'platre', 0xf0e6d2, haut=False, bouts=False)
        G = [(2.9, 0, 1.2, 2.25), (1.0, e1 + .95, 1.0, 1.35)]; K.mur(-w / 2, -d / 2, -w / 2, d / 2, 0, h, ep, 'ocre' if s else 'platre', t, G, 'platre', 0xf0e6d2, haut=False, bouts=False, pignon=1.9)
        D_ = [(3.2, e1 + .95, 1.0, 1.35)]; K.mur(w / 2, d / 2, w / 2, -d / 2, 0, h, ep, 'ocre' if s else 'platre', t, D_, 'platre', 0xf0e6d2, haut=False, bouts=False, pignon=1.9)
        A = [(6.8, 0, 1.2, 2.25), (3.6, e1 + .95, 1.0, 1.35)]; K.mur(-w / 2, d / 2, w / 2, d / 2, 0, h, ep, 'ocre' if s else 'platre', t, A, 'platre', 0xf0e6d2, haut=False, bouts=False)
        K.fenetre(w / 2, -d / 2, -w / 2, -d / 2, 0, V[0], ep, 'vitre', v)
        for o in (V[2], V[4]): K.fenetre(w / 2, -d / 2, -w / 2, -d / 2, 0, o, ep, 'ouverte', v)
        for o in (V[1], V[3]): K.fenetre(w / 2, -d / 2, -w / 2, -d / 2, 0, o, ep, 'ouverte')
        K.fenetre(-w / 2, -d / 2, -w / 2, d / 2, 0, G[1], ep, 'ouverte', v); K.fenetre(w / 2, d / 2, w / 2, -d / 2, 0, D_[0], ep, 'allumee', v); K.fenetre(-w / 2, d / 2, w / 2, d / 2, 0, A[1], ep, 'ouverte', v)
        for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            for q in range(int(h / .42)): ww, dd = (.52, .34) if q % 2 else (.34, .52); K.B(i * (w / 2 + ep / 2 + .025 - ww / 2), q * .42, j * (d / 2 + ep / 2 + .025 - dd / 2), ww, .4, dd, 'pierre', 0xe6dcc4, .02, col=0, dens=.6, sauf='hb')
        iw, id_ = w - ep, d - ep; K.B(0, 0, 0, iw, .03, id_, 'tuile', 0xe8b89a, 0, col=0, sauf='bgdac')
        for q, e in (((1.6, 2.7, -.6), 170), ((-2.2, 2.7, -.6), 120), ((1.4, e1 + 2.5, -.6), 190), ((-2.4, e1 + 2.5, -.4), 150)): K.lampe(*q, 0xffc080, e, .15, 0); K.tige((q[0], q[1] + .12, q[2]), (q[0], q[1] + .6, q[2]), .012, 'metal', 0x2a2a2c, 4); K.B(q[0], q[1] + .04, q[2], .09, .11, .09, 'lum', 0xffd8a0, 0, col=0, det=True)
        # escalier le long du mur nord, trémie dans le plancher
        L = 4.6; K.escalier(-iw / 2 + .3 + L / 2 + .6, id_ / 2 - .55, 0, 1.1, e1, L, 90, 'bois', 0xb89468, 17); xt = -iw / 2 + .9 + L
        for x, z, a, b in ((0, -.55, iw, id_ - 1.1), ((xt + iw / 2) / 2, id_ / 2 - .55, iw / 2 - xt, 1.1)): K.B(x, e1 - .22, z, a, .22, b, 'bois', 0xc8a478, 0, dens=.8, sauf='gda')
        for i in range(7): K.B(-iw / 2 + .5 + i * 1.33, e1 - .40, -.55, .16, .18, id_ - 1.1, 'bois', 0x7a5638, .01, col=0, dens=.5, sauf='hac')
        K.garde(-iw / 2, id_ / 2 - 1.1, xt - .2, id_ / 2 - 1.1, e1, .95, 'bois', 0x7a5638, .22)
        K.toit(0, 0, w + ep, d + ep, h, 1.9, 0); K.B(0, h - .02, 0, iw, .05, id_, 'bois', 0x9a7a58, 0, col=0, dens=.5, sauf='hgdac'); K.col(0, h, 0, iw, .2, id_)
        # balcon
        bx = w / 2 - V[3][0] - .55; K.B(bx, e1 - .16, -d / 2 - ep / 2 - .55, 2.6, .16, 1.1, 'pierre', 0xf0e4cc, .02); zz = -d / 2 - ep / 2
        for e in (-1, 1): K.B(bx + e * .95, e1 - .6, zz - .3, .2, .44, .6, 'pierre', 0xf0e4cc, .03, col=0, dens=.7)
        for a in ((bx - 1.25, zz, bx - 1.25, zz - 1.05), (bx - 1.25, zz - 1.05, bx + 1.25, zz - 1.05), (bx + 1.25, zz - 1.05, bx + 1.25, zz)): K.garde(*a, e1)
        r = R(4 + s); bac(K, bx - .5, zz - 1.12, e1 + .5, .9, 180, r); bac(K, bx + .6, zz - 1.12, e1 + .5, .9, 180, r)
        # mobilier
        K.B(2.6, 0, -1.6, 1.7, .76, .9, 'bois', 0xa87c50, .015); caisses(K, 3.4, 1.0, 0, 2, s); K.B(3.3, e1, 1.2, 1.9, .5, 1.0, 'tissu', 0xd8c8a8, .06); K.B(2.55, e1, 1.2, .1, .95, 1.05, 'bois', 0x7a5638, .02, col=0); caisses(K, -3.4, -1.0, e1, 3, 4 + s); jarre(K, 3.6, -2.7, e1, .8, seed=s)
        lanterne(K, .2, 2.75, .2, 0, e=70, murale=False); lanterne(K, -1.0, e1 + 2.75, -.4, 0, e=60, murale=False); K.tige((-1, e1 + 3.1, -.4), (-1, h, -.4), .008, 'metal', 0x222222, 4); K.tige((.2, 3.1, .2), (.2, e1, .2), .008, 'metal', 0x222222, 4)


def terrasse(K, s, Y, t, v):
    """arcades surmontées d'une terrasse : longue ligne de tir, parapet crénelé de jarres"""
    x0, x1, z0, z1, h = 17.0, 27.4, 18.8, 36.4, 3.5
    with K.en(0, 0, Y):
        n = 5; l = z1 - z0; pas = l / n; K.mur(x0, z0, x0, z1, 0, h, .6, 'pierre', 0xeadcba, [(i * pas + .55, 0, pas - 1.1, 3.0, 'arc') for i in range(n)])
        K.mur(x1, z0, x0, z0, 0, h, .6, 'pierre', 0xeadcba, [(1.2 + i * 4.4, 0, 3.2, 3.0, 'arc') for i in range(2)], bouts=True); K.mur(x0, z1, x1, z1, 0, h, .5, 'platre', t, [(5.6, 0, 1.3, 2.3)]); K.fenetre(x0, z1, x1, z1, 0, (5.6, 0, 1.3, 2.3), .5, 'ouverte')
        K.B((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + .7, .22, l + .7, 'tuile', 0xf0c8a8, .03, dens=1.); K.B((x0 + x1) / 2, h - .02, (z0 + z1) / 2, x1 - x0, .02, l, 'platre', 0xf4ead4, 0, col=0, sauf='hgdac', dens=.6)
        for i in range(1, 5): K.B((x0 + x1) / 2, h - .3, z0 + i * pas, x1 - x0, .3, .24, 'bois', 0x7a5638, .015, col=0, dens=.6, sauf='h')
        for i in (1, 3): K.B(22.6, 0, z0 + i * pas, .6, h - .3, .6, 'pierre', 0xf0e4cc, .04)
        T = h + .22
        for a, b in ((x0 - .1, 20.6), (22.2, 25.2)): K.B((a + b) / 2, T, z0 - .1, b - a, .95, .36, 'pierre', 0xf0e4cc, .03); K.B((a + b) / 2, T + .95, z0 - .1, b - a + .12, .1, .5, 'pierre', 0xfaf0dc, .03, col=0)
        K.B(21.4, T, z0 - .1, 1.6, .45, .36, 'pierre', 0xf0e4cc, .03); K.B(26.4, T, z0 - .1, 2.4, .45, .36, 'pierre', 0xf0e4cc, .03)
        for a, b in ((z0 + .2, z0 + 3), (z0 + 4.4, z0 + 9), (z0 + 10.6, z1 - 1.0)): K.B(x0 - .1, T, (a + b) / 2, .36, .95, b - a, 'pierre', 0xf0e4cc, .03); K.B(x0 - .1, T + .95, (a + b) / 2, .5, .1, b - a + .12, 'pierre', 0xfaf0dc, .03, col=0)
        for a, b in ((z0 + 3, z0 + 4.4), (z0 + 9, z0 + 10.6)): K.garde(x0 - .1, a, x0 - .1, b, T)
        K.garde(x0, z1 + .1, 25.0, z1 + .1, T, 1.0)
        K.escalier(26.2, z1 + 2.9, 0, 2.0, T, 5.4, 180, 'pierre', 0xf0e4cc, 19); K.B(25.05, 0, z1 + 2.9, .24, 1.0, 5.4, 'pierre', 0xf0e4cc, .02, col=0)
        for i in range(7): K.B(25.15, 0, z1 + .4 + i * .85, .1, T * (1 - (i + .1) / 6.4) + .95 if i < 6 else 1.1, .1, 'metal', 0x24262a, .01, col=0, det=True)
        # pergola et vigne
        for x in (19.6, 24.2):
            for z in (z0 + 6.4, z0 + 9.8, z0 + 13.2): K.B(x, T, z, .2, 2.5, .2, 'bois', 0x8a6444, .015, dens=.6)
            K.B(x, T + 2.5, z0 + 9.8, .16, .2, 8.0, 'bois', 0x8a6444, .015, col=0, dens=.6)
        r = R(9 + s)
        for i in range(12): z = z0 + 6 + i * .7; K.B(21.9, T + 2.7, z, 6.0, .12, .1, 'bois', 0x9a7450, .01, col=0, det=True)
        for i in range(420): feuille(K, r.uniform(18.9, 24.9), T + 2.72 + r.uniform(-.05, .12), z0 + r.uniform(5.8, 13.9), r, .42, 0xb050c0 if r.rand() < .25 else 0)
        for x, z in ((18.2, z0 + 1.2), (26.4, z0 + 1.6), (18.1, z1 - 2)): jarre(K, x, z, T, 1.15, seed=s)
        caisses(K, 23.9, z0 + 4.2, T, 3, 2 + s); K.B(22, T, z0 + 9.8, 1.8, .74, 1.0, 'bois', 0xa87c50, .015)
        for e in (-1, 1): K.B(22, T, z0 + 9.8 + e * .95, 1.6, .45, .3, 'bois', 0xa87c50, .015)
        K.pose('baril', 25.6, 0, z0 + 8, 10, .95); K.pose('baril', 26.3, 0, z0 + 8.8, 50, .95); caisses(K, 25.4, z0 + 12, 0, 5, 14 + s); lanterne(K, 22.6, 2.6, z0 + 8.8, 0, murale=False, e=70)


SOL_V = ((.80, .36, .30), 0xffb066, 7.0, .8)
def monde_v(n):
    b = n.nodes['Background']; q = n.nodes.new('ShaderNodeTexSky'); q.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in [i.identifier for i in q.bl_rna.properties['sky_type'].enum_items] else 'NISHITA'; q.sun_disc = False; q.sun_elevation = math.radians(9); d = SOL_V[0]; q.sun_rotation = math.atan2(-d[0], d[2]); q.altitude = 200; n.links.new(q.outputs[0], b.inputs[0]); b.inputs[1].default_value = .42


def monde_vc(n): # même ciel, avec des nuages effilés pour le panorama
    monde_v(n); b = n.nodes['Background']; m = n.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1; m.inputs[7].default_value = (1.25, .86, .66, 1); n.links.new(b.inputs[0].links[0].from_socket, m.inputs[6]); o = LO.nuages(n, m.outputs[2], (.95, .42, .36), (5.5, 2.3, .8), (.47, .68), 2.6, .85); n.links.new(o, b.inputs[0])


CARTES = dict(
    village=dict(f=village, monde=monde_v, soleil=SOL_V, zone=VZ, hs=(1.6, 8.5), sale=dict(force=.8), nom='Les Deux Clochers', ciel=(monde_vc, LO.village, SOL_V),
                 vues=[((-6.5, 2.9, 41), (4, 3, 0)), ((22, 6.7, 20.3), (-4, 1.5, -10)), ((-15.4, 11.3, 26), (6, 3, -20)), ((-24, 1.7, 8), (0, 3, 20)), ((26, 1.7, 4), (-8, 4, 14)), ((9, 30, 60), (0, 0, 0)), ((10.5, 6.2, 25), (6, 4.5, 15)), ((14, 1.65, 6), (6, 4.5, 24))]),
    port=dict(f=PO.port, monde=PO.monde, soleil=PO.SOL, zone=VZ, hs=(1.6, 10.5), sale=dict(force=1.), nom='Minuit au port', ciel=(LO.port_ciel(PO.monde), LO.port, None), vues=PO.VUES),
    polaire=dict(f=PL_.polaire, monde=PL_.monde, soleil=PL_.SOL, zone=VZ, hs=(1.8, 9.), sale=dict(force=.35, bas=(.80, .84, .88), mousse=(.86, .91, .95)), nom='Station Aurore', ciel=(PL_.monde_ciel, LO.polaire, PL_.SOL), vues=PL_.VUES),
)


if __name__ == '__main__':
    nom = sys.argv[1]; C = CARTES[nom]; quoi = sys.argv[2] if len(sys.argv) > 2 else ''; cpu = int(os.environ.get('CPU', 4));
    if quoi == 'ciel': m, d, so = C['ciel']; ciel(nom, m, d, S=int(os.environ.get('S', 4096)), ech=int(os.environ.get('ECH', 48)), cpu=cpu, soleil=so); sys.exit()
    K = Carte(); C['f'](K); log(nom, 'pièces', len(K.P), 'triangles', sum(len(p['T']) for p in K.P), 'volumes', len(K.C), 'surface', round(sum(p['wh'][0] * p['wh'][1] for p in K.P if p['L'] is not None)))
    if quoi == 'vue':
        S = Scene(K, C['monde'], C['soleil'], tex=True, cpu=cpu); L = [int(a) for a in sys.argv[3:]] or range(len(C['vues']))
        for i in L: S.vue(f'{SCR}/d_{nom}{i}.png', *C['vues'][i], ech=int(os.environ.get('ECH', 10)), res=(800, 450)); log('vue', i)
    else: exporte(nom, K, C['monde'], C['soleil'], dict(zone=C['zone']), hs=C['hs'], sale=C['sale'], cpu=cpu, rapide=quoi == 'rapide', ech=int(os.environ.get('ECH', 160)))
