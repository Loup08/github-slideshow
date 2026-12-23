"""Les jeux du casino, à taille humaine et à taille de géante : table de cartes, roulette, machine à sous, billard, fumoir. Mètres, z en haut, sauf la table de donne (repère du corps)."""
import bpy, math, numpy as np
import nef; from nef import *
from mathutils import Matrix, Vector
SUITS = ('pique', 'coeur', 'trefle', 'carreau'); TY = 3.1   # hauteur du tapis dans le repère du corps
SEPT = np.array([(-.75, 1), (.8, 1), (.8, .55), (.05, -1), (-.5, -1), (.15, .45), (-.75, .45)])[::-1]
def poser(L, nom, par=None, **k):
    R = []
    for m in L: o = pose(m, nom, **k); o.parent = par; R.append(o)
    return R
def jeton(S, k, x, y, z, r=.02, h=.0033, m=32):   # un jeton à liseré et incrustations
    pr = [(0, 0), (.95, 0), (1, .2), (1, .8), (.95, 1), (.80, 1), (.76, .9), (.70, .9), (.66, 1), (0, 1)]; tour(S[k], [(a * r, b * h) for a, b in pr], k, m, (x, y, z)); S['or_'].tube([(x + r * .73 * math.cos(a), y + r * .73 * math.sin(a), z + h * .96) for a in np.linspace(0, 6.2832, 25)], r * .022, 'or_', 5)
    for i in range(8): a = 6.2832 * i / 8 + x * 37 + z * 211; S['or_'].tube([(x + r * 1.005 * math.cos(a + e), y + r * 1.005 * math.sin(a + e), z + h / 2) for e in (-.13, 0, .13)], h * .40, 'or_', 5)
def pile(n, k, r=.02, h=None, graine=0):
    s = Mod(); g = np.random.default_rng(graine); h = h or r * .165
    for j in range(n): jeton(s, k if j % 5 != 3 else 'dent', *g.normal(0, r * .035, 2), h * j * 1.02, r, h)
    return s.finir('pile' + k)
# ---------- table de donne : bord droit côté croupière, arc côté joueurs. Repère du corps couché (x, -z, y)
def table_donne(L=7., D=6.6, bas=-8., rx=2.2, seg=220, jeu=True, ep=1., deco=True):
    s = Mod(); O = s['or_']; z0 = 1.55; u = np.linspace(0, 1, seg); a = np.pi * u; e = 2 / 2.7; arc = np.stack([L * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e, z0 + D * np.abs(np.sin(a)) ** e], 1); B = np.r_[arc, [[-L * .5, z0 - .02], [0, z0 - .02], [L * .5, z0 - .02]]]; n = len(B); c = np.array([0, z0 + D * .35]); P = lambda k, y: np.stack([c[0] + (B[:, 0] - c[0]) * k, -(c[1] + (B[:, 1] - c[1]) * k), np.full(n, y)], 1); V = np.concatenate([P(k, TY) for k in np.linspace(.001, 1, 12)]); s['tapis'].add(V, grid(12, n)[:, ::-1], 'or_')
    ad = np.r_[arc]; bo = np.stack([ad[:, 0], -ad[:, 1], np.full(seg, TY + .10 * ep)], 1); s['velours'].tube(bo, .34 * ep, 'velours', 24, flat=.75, side=(0, 0, 1)); d = ad - c; d /= np.linalg.norm(d, axis=1, keepdims=True)
    for off, y, r in ((-.36, .04, .055), (.36, -.02, .075), (.33, -.30, .05)): O.tube(np.stack([ad[:, 0] + d[:, 0] * off * ep, -(ad[:, 1] + d[:, 1] * off * ep), np.full(seg, TY + y * ep)], 1), r * ep ** .7, 'or_', 12, strie=.16, ns=5, tw=seg)
    for i in range(6, seg - 5, 9): q = ad[i] + d[i] * .40 * ep; O.perle((q[0], -q[1], TY + .10 * ep), .06 * ep ** .7, 'or_', 10)
    for k, r in ((.80, .016), (.77, .009), (.52, .012)) if deco else ((.93, .02), (.91, .010)): q = c + (ad[8:-8] - c) * k; O.tube(np.stack([q[:, 0], -q[:, 1], np.full(len(q), TY + .012)], 1), r, 'or_', 6, flat=.4, side=(0, 0, 1))
    for i in range(11 if deco else 0): t = (i + .5) / 11; q = c + (arc[int(t * (seg - 1))] - c) * .655; E = enseigne(SUITS[i % 4]) * .24; b = np.pi * t - np.pi / 2; R = np.array([[np.cos(b), -np.sin(b)], [np.sin(b), np.cos(b)]]); E = E @ R.T; O.tube(np.c_[q[0] + E[:, 0], -q[1] + E[:, 1], 0 * E[:, 0] + TY + .012][np.r_[0:len(E), 0, 1]], .013, 'or_', 6)
    nb = 90; j = np.linspace(2, seg - 3, nb).astype(int); hh = np.linspace(TY - .25, bas, 10); q = np.repeat(ad[j][None], 10, 0) + d[j][None] * (.02 + .10 * np.cos(np.arange(nb) * np.pi)[None, :, None] - .22 * np.sin(np.linspace(0, np.pi, 10))[:, None, None]); X = np.concatenate([np.c_[q[k, :, 0], -q[k, :, 1], np.full(nb, hh[k])] for k in range(10)]); s['velours'].add(X, grid(10, nb, False)[:, ::-1], 'velours')   # jupe drapée
    for i in range(4, nb - 3, 8):
        p = ad[j[i]] + d[j[i]] * .16; dd = np.array([d[j[i], 0], -d[j[i], 1], 0]); O.plaque(enseigne(SUITS[(i // 8) % 4]), (p[0], -p[1], TY - 1.45), (-dd[1], dd[0], 0), (0, 0, 1), .42, .07, 'or_' if (i // 8) % 2 else 'rubis', 'or_'); O.corne((p[0], -p[1], TY - .42), dd * .1 + [0, 0, -1], .9, .10, 'or_', dd * .2, n=14, m=8); O.corne((p[0], -p[1], TY - 2.2), dd * .1 + [0, 0, -1], 1.6, .10, 'or_', dd * .3, n=16, m=8)
    if not jeu: return s.finir("donne")
    x0 = min(L * .42, 1.9)   # râtelier de jetons
    for i in range(9):
        x = (i - 4) * x0 / 5; k = ('rubis', 'obsidienne', 'or_', 'saphir', 'emeraude')[i % 5]; O.tube([(x - x0 / 10, -1.75, TY + .08), (x - x0 / 10, -2.35, TY + .08)], .03, 'or_', 8)
        for m in range(20): y = -1.78 - .028 * m; q = np.linspace(0, 6.2832, 19)[:-1]; s[k if m % 5 else 'dent'].tube([(x, y, TY + .17), (x, y - .025, TY + .17)], x0 / 11.5, k, 18); s[k].add(np.c_[x + x0 / 11.5 * np.cos(q), np.full(18, y - .025), TY + .17 + x0 / 11.5 * np.sin(q)], np.array([[a, a + 1, b - 1, b] if a + 1 < b - 1 else [a, a + 1, b, b] for a, b in zip(range(0, 8), range(17, 9, -1))]), k) if m in (0, 19) else None
    return s.finir('donne')
def sabot():   # le sabot d'où sortent les cartes, repère du corps couché, origine sur le tapis
    s = Mod(); O = s['or_']; boite(s['obsidienne'], (-.52, -.55, 0), (.52, .75, .16), 'obsidienne'); [boite(s['obsidienne'], (x - .06, -.55, .1), (x + .06, .75, .75), 'obsidienne') for x in (-.50, .50)]; boite(s['dent'], (-.40, -.45, .14), (.40, .66, .46), 'dent')
    for x in (-.50, .50): O.tube([(x, -.55, .78), (x, .75, .78)], .05, 'or_', 10, strie=.15, ns=5, tw=20); O.plaque(enseigne('pique'), (x + math.copysign(.07, x), .1, .44), (0, 1, 0), (0, 0, 1), .17, .03, 'or_')
    O.tube([(-.5, .76, .78), (.5, .76, .78)], .05, 'or_', 10); O.tube([(-.55, -.56, .10), (.55, -.56, .10)], .06, 'or_', 10); return s.finir('sabot')
# ---------- machine à sous : 1 m de large, 2.35 m de haut, face vers -y
def machine():
    s = Mod(); O = s['or_']; V = s['velours']; OB = s['obsidienne']; boite(OB, (-.46, -.05, .0), (.46, .55, .75), 'or_'); boite(OB, (-.46, .10, .75), (.46, .55, 1.95), 'or_'); boite(V, (-.40, -.07, .12), (.40, -.03, .62), 'or_'); boite(OB, (-.46, -.22, .74), (.46, .14, .84), 'or_')
    for x in (-.46, .46): O.tube([(x, -.06, z) for z in np.linspace(0, .76, 20)], .035, 'or_', 14, strie=.16, ns=5, tw=14); O.tube([(x, .09, z) for z in np.linspace(.84, 1.95, 30)], .04, 'or_', 14, strie=.16, ns=5, tw=22); O.perle((x, .09, 1.99), .065, 'or_', 18)
    for z in (.02, .76): O.tube([(x, -.07, z) for x in np.linspace(-.48, .48, 20)], .03, 'or_', 12, strie=.14, ns=5, tw=24)
    O.plaque(enseigne('coeur'), (0, -.09, .37), (1, 0, 0), (0, 0, 1), .17, .03, 'or_'); s['rubis'].plaque(enseigne('coeur'), (0, -.125, .37), (1, 0, 0), (0, 0, 1), .125, .03, 'rubis')
    x0, x1, z0, z1 = -.36, .36, 1.08, 1.60   # fenêtre
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))): O.tube([(a[0] + (b[0] - a[0]) * t, .06, a[1] + (b[1] - a[1]) * t) for t in np.linspace(-.02, 1.02, 14)], .034, 'or_', 14, strie=.14, ns=5, tw=16); s['chaud'].tube([(a[0] * .93 + (b[0] - a[0]) * t * .93, .075, 1.34 + (a[1] - 1.34) * .93 + (b[1] - a[1]) * t * .93) for t in np.linspace(0, 1, 4)], .008, 'chaud', 6)
    for x in (-.12, .12): O.tube([(x, .055, z) for z in np.linspace(z0, z1, 8)], .018, 'or_', 10)
    for sx in (1, -1): O.corne((sx * .345, .035, 1.34), (-sx, 0, 0), .07, .022, 'rubis')
    boite(OB, (-.42, .06, .86), (.42, .14, 1.02), 'or_'); [s[('rubis', 'saphir', 'emeraude', 'or_', 'rubis')[i]].perle((-.28 + .14 * i, -.08, .85), .042, 'or_', 20, (1, 1, .55)) for i in range(5)]; [tore(O, (-.28 + .14 * i, -.08, .845), .046, .009, 'or_', 30, 8) for i in range(5)]
    t = np.linspace(0, np.pi, 60)   # fronton rayonnant
    for R, r in ((.46, .045), (.40, .02)): O.tube(np.stack([R * np.cos(t), 0 * t + .07, 1.95 + R * .92 * np.sin(t)], 1), r, 'or_', 14, strie=.16, ns=5, tw=40)
    q = np.r_[np.stack([.42 * np.cos(t), .92 * .42 * np.sin(t)], 1)]; V.plaque(q, (0, .12, 1.95), (1, 0, 0), (0, 0, 1), 1., .05, 'velours')
    for i in range(1, 14): a = np.pi * i / 14; d = np.array([np.cos(a), 0, np.sin(a)]); O.corne((d[0] * .13, .06, 1.99 + d[2] * .13), d, .24, .022, 'or_', n=14, m=8); s['bougie'].perle((d[0] * .46, .02, 1.95 + d[2] * .423), .020, 'braise', 10); O.corne((d[0] * .48, .07, 1.95 + d[2] * .45), d, .26 if i % 2 else .15, .028, 'or_', n=14, m=8)
    s['rubis'].plaque(SEPT, (0, .035, 2.11), (1, 0, 0), (0, 0, 1), .095, .035, 'rubis'); O.plaque(SEPT, (0, .06, 2.11), (1, 0, 0), (0, 0, 1), .125, .02, 'or_')
    tour(O, [(0, .0), (.30, .0), (.36, .05), (.38, .11), (.35, .12), (.30, .04), (0, .02)], 'or_', 60, (0, -.30, .60)); O.tube([(.46, .18, 1.25), (.56, .18, 1.25)], .07, 'or_', 24); O.perle((.565, .18, 1.25), .085, 'or_', 24); return s.finir('machine')
SYMB = ['sept', 'pique', 'coeur', 'carreau', 'sept', 'trefle', 'coeur', 'pique', 'carreau', 'trefle']
def rouleau():   # cylindre d'axe x, dix symboles
    s = Mod(); R = .235; q = np.linspace(0, 2 * np.pi, 60, endpoint=False); s['dent'].add(np.concatenate([np.c_[np.full(60, x), -R * np.cos(q), R * np.sin(q)] for x in (-.105, .105)]), grid(2, 60), 'dent')
    for i, k in enumerate(SYMB):
        a = 2 * np.pi * i / 10; d = np.array([0, -math.cos(a), math.sin(a)]); u = np.array([0, math.sin(a), math.cos(a)]); m = 'rubis' if k in ('coeur', 'carreau', 'sept') else 'obsidienne'; F = SEPT if k == 'sept' else enseigne(k); s['or_'].plaque(F, d * (R + .001), (1, 0, 0), u, .064 if k != 'sept' else .062, .006, 'or_'); s[m].plaque(F, d * (R + .008), (1, 0, 0), u, .051 if k != 'sept' else .046, .010, m)
        for x in (-.1, .1): s['or_'].perle(np.array([x, 0, 0]) + (d * math.cos(.314) + u * math.sin(.314)) * R, .008, 'or_', 8)
    return s.finir('rouleau')
def levier(): s = Mod(); s['or_'].tube([(0, 0, z) for z in np.linspace(0, .52, 24)], np.linspace(.026, .017, 24), 'or_', 16, strie=.14, ns=5, tw=10); s['or_'].perle((0, 0, 0), .05, 'or_', 18); s['rubis'].perle((0, 0, .56), .058, 'rubis', 40); tore(s['or_'], (0, 0, .515), .03, .012, 'or_', 30, 8); return s.finir('levier')
def piece(): s = Mod(); tour(s['or_'], [(0, 0), (.95, 0), (1, .1), (1, .7), (.95, .8), (.82, .8), (.8, .6), (0, .6)], 'or_', 40); s['or_'].plaque(enseigne('pique'), (0, 0, .7), (1, 0, 0), (0, 1, 0), .5, .16, 'or_'); return s.finir('piece')
# ---------- billard : tapis 2.6 x 1.3, longueur selon x
BL, BP, BZ = 1.30, .65, .90
def billard():
    s = Mod(); O = s['or_']; boite(s['tapis'], (-BL - .05, -BP - .05, BZ - .05), (BL + .05, BP + .05, BZ), 'tapis')
    for sx in (1, -1): boite(s['tapis'], (sx * BL, -BP + .07, BZ - .01), (sx * (BL + .06), BP - .07, BZ + .040), 'tapis'); boite(s['obsidienne'], (sx * (BL + .06), -BP - .2, BZ - .16), (sx * (BL + .2), BP + .2, BZ + .055), 'or_')
    for sy in (1, -1):
        for sx in (1, -1): boite(s['tapis'], (sx * .07, sy * BP, BZ - .01), (sx * (BL - .07), sy * (BP + .06), BZ + .040), 'tapis')
        boite(s['obsidienne'], (-BL - .2, sy * (BP + .06), BZ - .16), (BL + .2, sy * (BP + .2), BZ + .055), 'or_'); O.tube([(x, sy * (BP + .205), BZ - .03) for x in np.linspace(-BL - .2, BL + .2, 40)], .022, 'or_', 12, strie=.15, ns=5, tw=60)
        for i in range(-3, 4): O.gemme((i * .33, sy * (BP + .13), BZ + .056), (0, 0, 1), .018, 'rubis', 4) if i else None
    for sx in (1, -1): O.tube([(sx * (BL + .205), y, BZ - .03) for y in np.linspace(-BP - .2, BP + .2, 24)], .022, 'or_', 12, strie=.15, ns=5, tw=34)
    for x, y in [(a * (BL + .02), b * (BP + .02)) for a in (1, 0, -1) for b in (1, -1)]:
        tour(s['noir'], [(.001, .003), (.066, .004)], 'or_', 40, (x, y, BZ)); tore(O, (x, y, BZ + .045), .078, .017, 'or_', 60, 12, .15, 5, 24)
        for i in range(10): a = .628 * i; O.tube([(x + math.cos(a + z * 3) * .06, y + math.sin(a + z * 3) * .06, BZ - .03 - z) for z in np.linspace(0, .16, 8)], .006, 'or_', 6)
    for x in (-BL, BL):
        for y in (-BP, BP): t = np.linspace(0, 1, 50); O.tube([(x, y, (BZ - .14) * q) for q in t], .055 + .05 * np.sin(np.pi * t * 2.5) ** 2 + .05 * t ** 6, 'or_', 40, strie=.09, ns=8, tw=2)
    boite(s['obsidienne'], (-BL, -BP, BZ - .34), (BL, BP, BZ - .12), 'or_'); [O.plaque(enseigne(SUITS[i % 4]), (-1. + .5 * i, sy * (BP + .012), BZ - .24), (1, 0, 0), (0, 0, 1), .07, .02, 'or_') for i in range(5) for sy in (1, -1)]; return s.finir('billard')
BOULES = [(.80, .76, .66), (.75, .42, .02), (.01, .06, .42), (.50, .01, .015), (.16, .02, .32), (.80, .16, .01), (.01, .22, .08), (.24, .012, .02), (.006, .006, .008), (.75, .42, .02), (.01, .06, .42), (.50, .01, .015), (.16, .02, .32), (.80, .16, .01), (.01, .22, .08), (.24, .012, .02)]; RB_ = .034
def boule(i):
    s = Sculpt(); s.perle((0, 0, 0), RB_, 'or_', 48); me, _, _ = s.mesh('boule'); me.materials.clear()
    def f(b):
        q = b.p(BOULES[i], .06, Coat_Weight=1., Coat_Roughness=.01)
        if i: tc = b.n('ShaderNodeTexCoord'); sp = b.n('ShaderNodeSeparateXYZ'); b.l(tc.outputs['Object'], sp.inputs[0]); z = b.m('ABSOLUTE', sp.outputs[2]); bl = b.p((.78, .74, .64), .06, Coat_Weight=1.); o = b.mr(z, RB_ * (.50 if i > 8 else .88), RB_ * (.52 if i > 8 else .90), 0, 1); b.out(b.mix(o, q.outputs[0], bl.outputs[0])); return
        b.out(q)
    me.materials.append(mat(f'boule{i}', f)); return me
def casse(v0=5.2, dt=1 / 480, T=4., cible=None):   # vraie casse calculée : chocs élastiques, bandes, frottement
    R = RB_; g = np.random.default_rng(12); P = [(-.62, .0)]; [P.append((.50 + r * R * 1.745, (k - r / 2) * 2.012 * R)) for r in range(5) for k in range(r + 1)]; P = np.array(P) + np.r_[[[0, 0]], g.normal(0, .0003, (15, 2))]; V = np.zeros((16, 2)); V[0] = nz_((np.array([.50, .004]) - P[0])) * v0; Q = np.repeat(np.eye(3)[None], 16, 0); OUT = []; vi = np.ones(16, bool); PO = np.array([(a * (BL + .02), b * (BP + .02)) for a in (1, 0, -1) for b in (1, -1)])
    for k in range(int(T / dt)):
        if k % 5 == 0: OUT.append((P.copy(), Q.copy(), vi.copy()))
        P = P + V * dt; sp = np.linalg.norm(V, axis=1); V *= np.maximum(0, 1 - (.32 * dt) / np.maximum(sp, 1e-6))[:, None]
        for i in np.flatnonzero(sp > 1e-3): Q[i] = rot_(np.array([-V[i, 1], V[i, 0], 0]) / sp[i], sp[i] * dt / R) @ Q[i]
        for ax, L in ((0, BL - R), (1, BP - R)): h = (np.abs(P[:, ax]) > L) & vi; V[h, ax] = -np.sign(P[h, ax]) * np.abs(V[h, ax]) * .8; P[h, ax] = np.clip(P[h, ax], -L, L)
        for i in range(16):
            if vi[i] and np.linalg.norm(PO - P[i], axis=1).min() < .095: vi[i] = False; V[i] = 0; P[i] = (9 + i, 9)
        for _ in range(3):
            D = P[:, None] - P[None]; di = np.linalg.norm(D, axis=2) + np.eye(16) * 9
            for i, j in zip(*np.where(np.triu(di < 2 * R))): n = D[i, j] / di[i, j]; e = (2 * R - di[i, j]) / 2; P[i] += n * e; P[j] -= n * e; w = (V[i] - V[j]) @ n; (V.__setitem__(i, V[i] - n * w * .97), V.__setitem__(j, V[j] + n * w * .97)) if w < 0 else None
    return OUT
nz_ = lambda v: v / np.linalg.norm(v)
def rot_(a, t): K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def queue(): s = Mod(); t = np.linspace(0, 1, 60); s['or_'].tube([(0, 0, 1.45 * q) for q in t[:22]], (.016 - .009 * t)[:22], 'or_', 20, strie=.12, ns=6, tw=18); s['bois'].tube([(0, 0, 1.45 * q) for q in t[21:58]], (.016 - .010 * t)[21:58], 'or_', 20); s['dent'].tube([(0, 0, 1.45 * q) for q in t[57:]], .0062, 'or_', 14); s['rubis'].perle((0, 0, -.005), .017, 'rubis', 14); return s.finir('queue')
# ---------- fumoir : fauteuil capitonné, guéridon, lampe, paravent
def coussin(S, c, h, k, bt=(0, 0), ax=2, sens=1, n=90, p=.30, O=None):   # pavé arrondi, capitonné sur une face
    c, h = np.array(c, float), np.array(h, float); u, v = np.linspace(-np.pi / 2, np.pi / 2, n), np.linspace(-np.pi, np.pi, 2 * n, endpoint=False); U, V = np.meshgrid(u, v, indexing='ij'); f = lambda w: np.sign(w) * np.abs(w) ** p; X = np.stack([f(np.cos(U)) * f(np.cos(V)), f(np.cos(U)) * f(np.sin(V)), f(np.sin(U))], -1).reshape(-1, 3)
    if bt[0]:   # panneau capitonné posé sur la face
        a, b = [i for i in range(3) if i != ax]; g = np.linspace(-.90, .90, 120); A_, B_ = np.meshgrid(g, g, indexing='ij'); q1, q2 = A_ * bt[0] / 2, B_ * bt[1] / 2; m = np.abs(np.sin(np.pi * (q1 + q2)) * np.sin(np.pi * (q1 - q2))) ** .5; bd = np.clip((.90 - np.maximum(np.abs(A_), np.abs(B_))) / .10, 0, 1) ** .5; Y = np.zeros((120 * 120, 3)); Y[:, a] = A_.ravel() * h[a]; Y[:, b] = B_.ravel() * h[b]; Y[:, ax] = sens * (h[ax] - .03 + (.012 + .055 * m) * bd).ravel(); F = grid(120, 120, False); n_ = np.cross(Y[F[0, 1]] - Y[F[0, 0]], Y[F[0, 2]] - Y[F[0, 0]]); S.add(c + Y, F if n_[ax] * sens > 0 else F[:, ::-1], k)
        for i in range(-9, 10):
            for j in range(-9, 10):
                q = np.zeros(3); q[a] = i / bt[0]; q[b] = j / bt[1]; q[ax] = sens
                if (i + j) % 2 == 0 and max(abs(q[a]), abs(q[b])) < .84: O.perle(c + q * h - np.eye(3)[ax] * sens * .012, .013, 'or_', 12)
    S.add(c + X * h, grid(n, 2 * n), k)
def fauteuil():
    s = Mod(); O = s['or_']; V = s['cuir']; coussin(V, (0, 0, .36), (.40, .42, .13), 'or_', (5, 5), 2, 1, O=O); coussin(V, (0, .46, .82), (.47, .13, .56), 'or_', (6, 7), 1, -1, O=O); coussin(V, (0, .05, .17), (.52, .50, .12), 'or_')
    for sx in (1, -1):
        coussin(V, (sx * .50, .02, .42), (.09, .46, .30), 'or_', p=.4); q = np.linspace(0, 1, 40); V.tube([(sx * .52, -.44 + .88 * t, .70 + .02 * math.sin(3 * t)) for t in q], .105, 'or_', 26); O.perle((sx * .52, -.455, .70), .085, 'or_', 24, (1, .35, 1)); O.gemme((sx * .52, -.49, .70), (0, -1, 0), .034, 'rubis'); [O.perle((sx * .52 + .092 * math.cos(a), -.455, .70 + .092 * math.sin(a)), .010, 'or_', 8) for a in np.linspace(0, 6.28, 22)[:-1]]
        coussin(V, (sx * .46, .30, 1.02), (.075, .20, .28), 'or_', p=.5); [O.perle((sx * .585, -.42 + .05 * i, .30), .011, 'or_', 8) for i in range(18)]
        for y in (-.38, .42): t = np.linspace(0, 1, 20); O.tube([(sx * .42, y, .10 * (1 - q) - .0) for q in t], .03 + .03 * np.sin(np.pi * t), 'or_', 20)
    t = np.linspace(0, np.pi, 60); O.tube(np.stack([.47 * np.cos(t), 0 * t + .50, 1.30 + .16 * np.sin(t)], 1), .032, 'or_', 14, strie=.16, ns=5, tw=40); O.plaque(enseigne('pique'), (0, .44, 1.50), (1, 0, 0), (0, 0, 1), .11, .03, 'or_'); [O.corne((x, .5, 1.42 + .05 * (1 - abs(x) * 3)), (x * 1.6, 0, 1), .17, .024, 'or_') for x in (-.28, -.18, .18, .28)]; return s.finir('fauteuil')
def gueridon():   # table basse, cendrier fumant, carafe, lampe à pampilles
    s = Mod(); O = s['or_']; t = np.linspace(0, 1, 40); O.tube([(0, 0, .60 * q) for q in t], .03 + .035 * np.sin(np.pi * t * 3) ** 2 + .10 * (1 - t) ** 7, 'or_', 30, strie=.1, ns=7); tour(s['obsidienne'], [(0, .60), (.30, .60), (.31, .615), (.30, .63), (0, .63)], 'or_', 80); tore(O, (0, 0, .615), .31, .014, 'or_', 100, 10, .15, 5, 80)
    tour(O, [(0, .632), (.07, .632), (.085, .665), (.075, .668), (.06, .645), (0, .643)], 'or_', 50, (.12, -.14, 0)); s['ambre'].perle((-.05, -.17, .67), .038, 'or_', 24); tour(s['verre'], [(.040, .632), (.046, .635), (.05, .74), (.045, .74), (.041, .645)], 'or_', 40, (-.05, -.17, 0)); tour(s['verre'], [(0, .632), (.065, .634), (.075, .68), (.066, .76), (.025, .80), (.022, .87), (.03, .88)], 'or_', 40, (-.18, .02, 0)); s['ambre'].perle((-.18, .02, .69), .055, 'or_', 24, (1, 1, .9)); s['rubis'].perle((-.18, .02, .915), .035, 'or_', 20)
    O.tube([(.05, .12, .63 + .50 * q) for q in t], .014 + .03 * np.sin(np.pi * t * 2) ** 4 + .05 * (1 - t) ** 8, 'or_', 24); tour(s['abat'], [(.24, 1.02), (.20, 1.12), (.13, 1.26), (.09, 1.32)], 'or_', 80, (.05, .12, 0)); s['bougie'].perle((.05, .12, 1.12), .035, 'braise', 14); tore(O, (.05, .12, 1.02), .24, .010, 'or_', 90, 8, .15, 5, 60); [O.perle((.05 + .24 * math.cos(a), .12 + .24 * math.sin(a), .99 - .012 * j), .007, 'or_', 6) for a in np.linspace(0, 6.283, 44)[:-1] for j in range(4)]; return s.finir('gueridon')
def paravent(n=5):
    s = Mod(); O = s['or_']
    for i in range(n):
        x = (i - (n - 1) / 2) * .92; y = .10 * (-1) ** i; boite(s['cuir'], (x - .42, y - .02, .12), (x + .42, y + .02, 2.35), 'or_'); [O.tube([(x + sx * .44, y, z) for z in np.linspace(0, 2.45, 26)], .032, 'or_', 14, strie=.15, ns=5, tw=26) for sx in (1, -1)]; t = np.linspace(0, np.pi, 40); O.tube(np.stack([x + .44 * np.cos(t), 0 * t + y, 2.40 + .28 * np.sin(t)], 1), .03, 'or_', 12, strie=.15, ns=5, tw=24)
        for z, r in ((1.75, .26), (1.05, .20), (.50, .14)): O.plaque(enseigne(SUITS[(i + int(z * 2)) % 4]), (x, y - .035, z), (1, 0, 0), (0, 0, 1), r, .03, 'or_'); tore_v(O, (x, y - .03, z), r * 1.32, .012)
        for sx in (1, -1): [O.corne((x + sx * .36, y - .03, z), (-sx * .5, 0, 1), .30, .018, 'or_', (sx * .5, 0, 0)) for z in (.25, .75, 1.3, 1.95)]
    return s.finir('paravent')
def tore_v(S, c, R, r): a = np.linspace(0, 6.2832, 70); S.tube(np.stack([c[0] + R * np.cos(a), 0 * a + c[1], c[2] + R * np.sin(a)], 1), r, 'or_', 8)
def genoux(k):   # robe assise : cuisses puis plis jusqu'au sol, repère du corps couché
    n, m = 60, 160; u = np.linspace(0, 1, n); C = np.array([(0, 1.35, .2), (0, 1.25, 1.6), (0, 1.15, 3.6), (0, .55, 4.6), (0, -1.2, 5.0), (0, -3.6, 5.3)]); s_ = np.linspace(0, 5 - 1e-6, n); i = s_.astype(int); f = (s_ - i)[:, None]; g = lambda j: C[np.clip(j, 0, 5)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); Q = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3); T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N_ = np.cross(T, [1., 0, 0]); q = np.linspace(0, 2 * np.pi, m, endpoint=False); X = []
    for j in range(n): w = 1.75 + .5 * u[j]; h = 1.0 - .15 * u[j]; de = 1 - .20 * np.exp(-(np.sin(q) - 1) ** 2 / .02) + .045 * np.sin(q * 17 + 3 * u[j]) * u[j] + .02 * np.sin(q * 41); r_ = np.sign(np.cos(q)) * np.abs(np.cos(q)) ** .75; X.append(Q[j] + (r_ * w * de)[:, None] * [1, 0, 0] + (np.sin(q) * h * de)[:, None] * -N_[j])
    X = np.array(X).reshape(-1, 3); g_ = np.repeat(ss(u, .955, .965), m); me = maillage('genoux', X, grid(n, m), dict(dore=g_, teinte=np.tile(np.where((q * 17 / 6.2832).astype(int) % 2, .3, .75), n))); me.materials.append(__import__('matieres').matiere(k)); return me
# ---------- fumée : volutes additives, sans bruit
def volute(P, R, col, e, nom='vol'):
    S = Sculpt(); n = len(P); S.tube(np.asarray(P), np.asarray(R), 'or_', 28, c=np.repeat(np.sin(np.pi * np.linspace(.02, .98, n)) ** .8, 28)); me = maillage('volute', np.concatenate(S.V), np.concatenate(S.F), dict(teinte=np.concatenate(S.C)), conv=False); me.materials.append(nef.vol_mat(col, e, 9.)); o = pose(me, nom)
    for q in ('visible_diffuse', 'visible_shadow', 'visible_transmission', 'visible_glossy'): setattr(o, q, False)
    return o

# ---------- la grande porte : un battant de 1.5 x 3.6 m, charnière en x=0, poignée verticale à l'autre bord
def battant():
    s = Mod(); O = s['or_']; L, H = 1.5, 3.6; boite(s['cuir'], (0, -.05, 0), (L, .05, H), 'or_')
    for x in (.05, L - .05): O.tube([(x, -.06, z) for z in np.linspace(.03, H - .03, 40)], .035, 'or_', 14, strie=.15, ns=5, tw=50)
    for z in (.05, 1.25, H - .05): O.tube([(x, -.06, z) for x in np.linspace(.05, L - .05, 20)], .032, 'or_', 14, strie=.15, ns=5, tw=20)
    for z, r, k in ((2.45, .42, 'pique'), (.65, .27, 'coeur')): O.plaque(enseigne(k), (.68, -.10, z), (1, 0, 0), (0, 0, 1), r, .05, 'or_'); tore_v(O, (.68, -.08, z), r * 1.32, .022); [O.corne((.68 + r * 1.36 * math.cos(a), -.08, z + r * 1.36 * math.sin(a)), (math.cos(a), 0, math.sin(a)), r * .30, .022, 'or_') for a in np.linspace(0, 6.2832, 25)[:-1]]
    for i in range(12): O.perle((.05, -.10, .15 + .3 * i), .03, 'or_', 14); O.perle((L - .05, -.10, .15 + .3 * i), .03, 'or_', 14) if abs(.15 + .3 * i - 1.25) > .5 else None
    O.tube([(L - .20, -.20, z) for z in np.linspace(.85, 1.75, 40)], .022, 'or_', 18, strie=.10, ns=5, tw=16); [O.tube([(L - .20, -.20, z), (L - .20, -.05, z)], .026, 'or_', 14) for z in (.92, 1.68)]; [O.perle((L - .20, -.20, z), .042, 'or_', 20) for z in (.84, 1.76)]; return s.finir('battant')
def cadre():
    s = Mod(); O = s['or_']
    for sx in (1, -1): boite(s['pierre'], (sx * 1.52, -.35, 0), (sx * 2.1, .35, 4.2), 'pierre'); boite(s['pierre'], (sx * 2.1, -.2, 0), (sx * 9, .2, 9), 'pierre'); O.tube([(sx * 1.55, -.37, z) for z in np.linspace(0, 3.65, 40)], .05, 'or_', 14, strie=.15, ns=5, tw=40)
    boite(s['pierre'], (-2.1, -.35, 3.62), (2.1, .35, 4.6), 'pierre'); boite(s['pierre'], (-2.1, -.2, 4.6), (2.1, .2, 9), 'pierre'); O.tube([(x, -.37, 3.65) for x in np.linspace(-1.6, 1.6, 30)], .05, 'or_', 14, strie=.15, ns=5, tw=40); [O.plaque(enseigne(k), (x, -.40, 4.1), (1, 0, 0), (0, 0, 1), .24, .05, 'or_') for x, k in ((-1.2, 'trefle'), (-.4, 'coeur'), (.4, 'pique'), (1.2, 'carreau'))]; return s.finir('cadre')
