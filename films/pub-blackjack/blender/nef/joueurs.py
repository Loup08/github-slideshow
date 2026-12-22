"""Les quatre figures sorties de leurs cartes : le Roi, la Dame, le Valet, le Joker. python joueurs.py <assets MakeHuman> <dossier> roi|dame|valet|joker|hotesse (la croupière à taille humaine)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from perso import *
MH, OUT, QUI = sys.argv[1:4]; rng = np.random.default_rng(dict(roi=3, dame=5, valet=8, joker=11, hotesse=17)[QUI]); lr = lambda d: {k % e: v for k, v in d.items() for e in 'lr'}
CO = dict(roi=dict(gender=1, age=.62, race=(1, 0, 0), muscle=.55, weight=.80, height=.55, ideal=.5), dame=dict(gender=0, age=.0, race=(1, 0, 0), muscle=.45, weight=.58, height=.55, ideal=.8), valet=dict(gender=1, age=.0, race=(.3, 0, .7), muscle=.55, weight=.42, height=.65, ideal=1.), hotesse=dict(gender=0, age=.0, race=(.5, 0, .5), muscle=.45, weight=.45, height=.6, ideal=1.), joker=dict(gender=1, age=.30, race=(1, 0, 0), muscle=.35, weight=.22, height=.60, ideal=.3))[QUI]
EX = dict(roi={'nose/nose-scale-horiz-incr': .3, 'nose/nose-volume-incr': .4, 'nose/nose-hump-incr': .35, 'chin/chin-width-incr': .3, **lr({'cheek/%s-cheek-bones-incr': .5, 'eyes/%s-eye-bag-incr': .5})},
    dame={'nose/nose-volume-decr': .4, 'nose/nose-point-width-decr': .3, 'mouth/mouth-lowerlip-volume-incr': .55, 'mouth/mouth-upperlip-volume-incr': .5, 'mouth/mouth-cupidsbow-incr': .5, 'chin/chin-width-decr': .3, 'head/head-oval': .4, **lr({'eyes/%s-eye-scale-incr': .8, 'eyes/%s-eye-corner2-up': .3, 'cheek/%s-cheek-bones-incr': .5, 'cheek/%s-cheek-volume-incr': .15})},
    valet={'chin/chin-width-incr': .3, 'chin/chin-prominent-incr': .2, 'nose/nose-point-width-decr': .3, 'mouth/mouth-lowerlip-volume-incr': .3, **lr({'eyes/%s-eye-scale-incr': .25, 'cheek/%s-cheek-bones-incr': .7, 'cheek/%s-cheek-volume-decr': .3})},
    hotesse={'nose/nose-volume-decr': .5, 'nose/nose-point-width-decr': .4, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .4, 'mouth/mouth-cupidsbow-incr': .4, 'chin/chin-width-decr': .3, 'head/head-oval': .3, **lr({'eyes/%s-eye-scale-incr': .8, 'eyes/%s-eye-corner2-up': .4, 'cheek/%s-cheek-bones-incr': .6})},
    joker={'nose/nose-scale-depth-incr': .7, 'nose/nose-point-down': .6, 'nose/nose-hump-incr': .4, 'chin/chin-prominent-incr': .9, 'chin/chin-height-incr': .4, 'chin/chin-width-decr': .5, 'mouth/mouth-scale-horiz-incr': .5, 'head/head-invertedtriangular': .5, **lr({'cheek/%s-cheek-bones-incr': 1., 'cheek/%s-cheek-volume-decr': .7, 'eyes/%s-eye-scale-incr': .4})})[QUI]
C = Corps(MH, CO, EX); S = Perso(C); S.ride = dict(hotesse=.30, roi=1.1, dame=.30, valet=.7, joker=1.)[QUI]; P, FV, J = C.P, C.FV, C.J; ex, ey, ez = C.OE[0]; lv = C.lv; NK = C.NK; te = P[FV].mean(1); CR = S.CR = np.array([0, ey + .28, ez - 1.0]); haut = P[np.unique(FV), 1].max(); sol = P[np.unique(FV), 1].min(); print(QUI, 'yeux', C.OE[0].round(2), 'haut', haut.round(2), 'sol', sol.round(2))
PEAU = dict(hotesse='porcelaine', roi='ivoire', dame='porcelaine', valet='onyx', joker='masque')[QUI]; POIL = dict(hotesse='laque', roi='argent', dame='cuivre', valet='or_', joker='laque')[QUI]; ETO = dict(hotesse='smoking', roi='pourpre', dame='carmin', valet='nuit', joker='arlequin')[QUI]; IRIS = dict(hotesse=.1, roi=.1, dame=.3, valet=.5, joker=.7)[QUI]
G = Visage.G
# ---------- tête et cou
sel = (te[:, 1] > NK[1] - .75) & (np.abs(te[:, 0]) < 1.2); v, f, n, W, mj = C.morceau(sel, 3); x, y, z = v.T
m1 = v * 1.5 + .30 * np.stack([fbm(v * 2.3 + k * 9 + 4 * len(QUI), 4) for k in range(3)], 1); F1, F2, ID = worley(m1); vis = np.clip(sum(G(v, c, (.30, .20, .5)) for c in C.OE) * 1.4 + G(v, lv, (.42, .26, .6)) * 1.4 + (G(v, (0, (lv[1] + ey) / 2, ez + .3), (.55, .55, .9)) * 2 if QUI in ('dame', 'hotesse') else 0), 0, 1); zone = ss(perlin(v * .8 + [1.7, 4.2, .3 * len(QUI)]), .12 if QUI != 'valet' else -.05, .40) * (1 - vis); fil = (1 - ss(F2 - F1, .004, .030)) * zone; cr = (1 - ss(F2 - F1, .02, .09)) * zone
lm = np.exp(-((x / .30) ** 2 + ((y - lv[1]) / (.115 - .06 * np.clip(np.abs(x) / .30, 0, 1) ** 1.5)) ** 2) ** 3) * ss(z, lv[2] - .40, lv[2] - .22); omb = sum(np.exp(-(((x - c[0]) / .27) ** 2 + ((y - c[1] - .05) / .17) ** 2) ** 2) for c in C.OE) * ss(z, ez - .10, ez + .05)
teinte = .62 - .3 * cr; pores = .0012 * fbm(v * 24, 3)
if QUI == 'joker':   # maquillage : losanges noirs sur les yeux, sourire rouge
    omb = np.maximum.reduce([1 - ss(np.abs(x - c[0]) / .20 + np.abs(y - c[1] - .02) / .50, .94, 1.06) for c in C.OE]) * ss(z, ez - .35, ez - .15); lg = lv[1] - .02 + .30 * np.clip(np.abs(x) / .52, 0, 1.2) ** 2; lm = np.maximum(lm, (1 - ss(np.abs(y - lg) / (.085 * np.sqrt(np.clip(1 - (x / .56) ** 2, 0, 1)) + 1e-4), .9, 1.1)) * (np.abs(x) < .56) * ss(z, lv[2] - .75, lv[2] - .55))
if QUI in ('roi', 'valet'): lm = lm * (.55 if QUI == 'roi' else .35)
if QUI == 'roi': pores = pores + .006 * ridged(v * [2, 9, 3] + 3, 3) * (1 - vis) * ss(y, ey + .1, ey + .5) * .4
S.visage(v, f, n, W, mj, PEAU, .009 * fil - .004 * cr + pores, np.clip(fil * 1.4, 0, 1), teinte, np.c_[lm, omb]); print('tête', len(v))
# yeux, cils, dents, langue
for i, c in enumerate(C.OE):
    S.att = 'os:oeil.' + 'LR'[i]; R_ = C.OR * .955; a, b = np.linspace(0, np.pi, 80), np.linspace(0, 2 * np.pi, 80, endpoint=False); A_, B_ = np.meshgrid(a, b, indexing='ij'); q = np.stack([np.sin(A_) * np.cos(B_), np.sin(A_) * np.sin(B_), np.cos(A_)], -1) * (R_ * (1 + .05 * np.exp(-(A_ / .42) ** 4)))[..., None]; fi = .5 + .5 * perlin(np.stack([np.cos(B_) * 9, np.sin(B_) * 9, A_ * 7], -1)); S.add((q + c).reshape(-1, 3), grid(80, 80), 'regard', IRIS, fi.ravel(), np.stack([A_ / np.pi, B_ / 6.2832], -1).reshape(-1, 2))
from scipy.sparse.csgraph import connected_components; from scipy.sparse import coo_matrix
_, a, T, _ = C.B['fit']('teeth', 'teeth_base', P); FT, _ = C.B['tris'](a['faceSizes'], a['faceVerts'], a['faceUVs']); lab = connected_components(coo_matrix((np.ones(len(FT) * 2), (np.r_[FT[:, 0], FT[:, 1]], np.r_[FT[:, 1], FT[:, 2]])), shape=(len(T), len(T))))[1]; my = np.bincount(lab, T[:, 1]) / np.bincount(lab); ha = my[lab] > np.median(np.unique(my[lab]))
def ndv(T, k, F): u, inv = np.unique(F[k[F].all(1)], return_inverse=True); return T[u], inv.reshape(-1, 3)
S.att = 'os:tete'; S.add(*ndv(T, ha, FT), 'dent' if QUI != 'joker' else 'or_', c=.9); S.att = 'dents'; S.add(*ndv(T, ~ha, FT), 'dent', c=.9)
_, a, T, _ = C.B['fit']('tongue', 'tongue01', P); FT, _ = C.B['tris'](a['faceSizes'], a['faceVerts'], a['faceUVs']); S.add(T, FT, 'langue')
S.att = 'peau'
for i, c in enumerate(C.OE):
    sg = 1 if i == 0 else -1; k, wu, wl, H, L, _ = Visage(C, v, n, mj, 0).LI[i] if i == 0 else LI1; LI1 = None
    if i == 0: _V = Visage(C, v, n, mj, 0); LI1 = _V.LI[1]; k, wu, wl, H, L, _ = _V.LI[0]
    p = v[k] - c; nb = 34 if QUI in ('dame', 'hotesse') else 22; lon = dict(hotesse=.11, dame=.115, joker=.085, valet=.06, roi=.045)[QUI]
    for j in range(nb):   # cils posés sur le bord de la paupière
        t = (j / (nb - 1) * 2 - 1) * C.OR * .92; q = np.argmin(np.abs(p[:, 0] - t) + 9 * np.abs(wu - 1) + 2 * np.abs(np.arctan2(p[:, 1], p[:, 2]) - H)); h = H[q]; b0 = c + C.OR * 1.03 * np.array([t / C.OR, np.sin(h) * np.sqrt(max(.05, 1 - (t / C.OR) ** 2)), np.cos(h) * np.sqrt(max(.05, 1 - (t / C.OR) ** 2))]); d = nz([t * 3.2, .05, .8]); S.corne(b0, d, lon * (.7 + .5 * (.5 + sg * t / C.OR / 2)), .006, 'laque', (t * 1.5, .75, .05), n=9, m=5)
def surpeau(X, Y, off=.0):   # point de la peau vu de face
    q, _ = S.surf.ray([X, Y, 5], [0, 0, -1]); return None if q is None else q + [0, 0, off]
# sourcils : mèches une à une
ep = dict(hotesse=(70, .008, .10, .034), roi=(110, .020, .20, .075), dame=(60, .007, .10, .030), valet=(80, .010, .11, .045), joker=(80, .012, .15, .05))[QUI]
for sg in (1, -1):
    for j in range(ep[0]):
        t = rng.random(); X = .10 + .44 * t; Y = ey + .235 + (.09 if QUI != 'joker' else .20) * np.sin(np.pi * min(1, t * .95 + .08)) ** 1.0 - .05 * t + ep[3] * (rng.random() - .5) * (1.3 - t); q = surpeau(sg * X, Y, .004)
        if q is not None: d = nz([sg * (.35 + .75 * t), .75 - 1.0 * t, .28]); S.corne(q, d, ep[2] * (.8 + .5 * rng.random()), ep[1], POIL if QUI != 'dame' else 'cuivre', (sg * .25, -.35, -.25), n=10, m=5, c=.3 + .6 * rng.random())
# ---------- outils de chevelure et de parure
def crane(a, h, off=0.): d = np.array([np.sin(a) * np.cos(h), np.sin(h), np.cos(a) * np.cos(h)]); q = S.rayon(d); return q + d * off, d
def meche(Q, r, mat=POIL, m=14, ns=5, strie=.13, tw=2., flat=.8, prof=None): Q = np.asarray(Q); t = np.linspace(0, 1, len(Q)); S.tube(Q, r * ((.30 + .70 * np.sin(np.pi * np.clip(t * .95 + .05, 0, 1)) ** .6) if prof is None else prof(t)), mat, m, c=.25 + .65 * rng.random(), strie=strie, ns=ns, tw=tw, flat=flat)
def lisse(Q, n): Q = np.asarray(Q, float); t = np.linspace(0, len(Q) - 1.0001, n); i = t.astype(int); f_ = (t - i)[:, None]; g = lambda j: Q[np.clip(j, 0, len(Q) - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f_ + (2 * a - 5 * b + 4 * c - d) * f_ ** 2 + (3 * b - a - 3 * c + d) * f_ ** 3)
def anneau(c, R, r, mat='or_', ry=None, inc=0., n=200, **k): q = np.linspace(0, 2 * np.pi, n); S.tube(np.asarray(c) + np.stack([np.sin(q) * R, np.cos(q) * R * inc, np.cos(q) * (ry or R)], 1), r, mat, k.pop('m', 16), strie=.13, ns=5, tw=n / 3, **k)
def rose(p, d, r, mat='carmin'):   # pétales enroulés
    d = nz(d); u = nz(np.cross(d, [.2, 1, .1])); b = np.cross(d, u)
    for i in range(22):
        a = i * 2.4; q = i / 21; R0 = r * (.12 + .88 * q); s_, t_ = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 8), indexing='ij'); an = a + s_ * (1.05 - .25 * q); ra = R0 * (.45 + .62 * t_ ** (1 + q)) * (1 - .18 * s_ ** 2 * t_); hh = r * ((1.0 - .75 * q) * np.sin(t_ * 1.5) * .95 + .05 - .22 * q * t_ ** 3); vv = p + (ra * np.cos(an))[..., None] * u + (ra * np.sin(an))[..., None] * b + hh[..., None] * d; vv = vv.reshape(-1, 3); ff = grid(11, 8, False); S.add(np.r_[vv, vv - d * .012 * r], np.r_[ff, ff[:, ::-1] + len(vv)], mat, c=.35 + .5 * q)
    S.perle(p + d * r * .55, r * .16, 'or_', 10)
def grelot(p, r, d=(0, -1, 0)): d = nz(d); S.perle(p, r, 'or_', 28); u = nz(np.cross(d, [.3, .2, 1])); b = np.cross(d, u); q = np.linspace(0, 6.4, 50); S.tube(p + r * 1.02 * (np.cos(q)[:, None] * u + np.sin(q)[:, None] * b), r * .09, 'or_', 8); q = np.linspace(-1, 1, 20); S.tube(p + r * 1.0 * (np.cos(q)[:, None] * d + np.sin(q)[:, None] * u), r * .10, 'laque', 8); S.perle(p - d * r * 1.1, r * .25, 'or_', 10)
lisere = np.linspace(-np.pi, np.pi, 73); HH = lambda af: np.interp(af, [0, .5, 1.0, 1.45, 1.9, 2.5, 3.15], np.array([.60, .54, .34, .02, -.42, -.66, -.70]) - (np.array([.15, .13, .06, 0, 0, 0, 0]) if QUI in ('dame', 'hotesse') else 0)); SU = ['pique', 'coeur', 'trefle', 'carreau']
# ---------- les coiffes
S.att = 'os:tete'
if QUI == 'roi':
    for i in range(170):   # cheveux longs, ondulés
        a = rng.uniform(.95, np.pi) * rng.choice([-1, 1]); h = HH(abs(a)) + rng.uniform(-.1, .85); q, d = crane(a, h, .04); ou = nz([np.sin(a), 0, np.cos(a)]); L = rng.uniform(.8, 1.25) * (1 + h * .5); Q = [q + ou * (.10 + .16 * np.sin(2.6 * t)) * min(1, t * 3) + [.05 * np.sin(7 * t + i), -L * t * 1.55, 0] + ou * .05 * np.sin(9 * t + i * 1.7) for t in np.linspace(0, 1, 26)]; meche(Q, .062, tw=6)
    S.att = 'peau'
    for i in range(330):   # la barbe, boucle à boucle
        a = rng.uniform(-1.25, 1.25); h = rng.uniform(-1.05, -.30) if abs(a) < .75 else rng.uniform(-.85, -.05); q = S.rayon([np.sin(a) * np.cos(h), np.sin(h), np.cos(a) * np.cos(h)])
        if q[1] > lv[1] - .13 and abs(q[0]) < .48: continue
        ou = nz([q[0] * 1.2, -.1, .9]); L = (.95 - .40 * abs(a)) * rng.uniform(.6, 1.) * (1.3 if q[1] < lv[1] - .35 else .8); ph = rng.uniform(0, 6.3); ce = np.array([-.30 * q[0], 0, 0]); Q = [q + ou * (.05 + .16 * t ** .7) + ce * t + [.045 * np.sin(8 * t + ph) * t ** .5, -L * t, .045 * np.cos(8 * t + ph) * t ** .5] for t in np.linspace(0, 1, 26)]; meche(Q, .046, tw=5, m=10)
    for sg in (1, -1):   # moustache en crosse
        for i in range(26):
            q = surpeau(sg * (.04 + .012 * i * .8), lv[1] + .165 - .004 * (i % 7), .01); k_ = i / 26; Q = lisse([q, q + [sg * .16, -.05 - .03 * k_, .08], q + [sg * .36, -.10 + .05 * k_, .02], q + [sg * .58, .02 + .06 * k_, -.10], q + [sg * .66, .16 + .03 * k_, -.14], q + [sg * .56, .20, -.10]], 30); meche(Q, .026, tw=4, m=9)
    S.att = 'os:tete'; B0 = np.array([0, 0, 0]); ban = np.array([crane(a, HH(abs(a)) * .55 + .28, .06)[0] for a in lisere]); ct = ban.mean(0); ban[:, 1] = ct[1] + .25 * (ban[:, 1] - ct[1]); dd = ban - ct; dd[:, 1] = 0; dd /= np.linalg.norm(dd, axis=1, keepdims=True); ban = ct + dd * np.linalg.norm((ban - ct)[:, [0, 2]], axis=1, keepdims=True) * 1.02 + [0, .02, 0]
    qs = np.linspace(0, .62, 9); X = np.stack([ban + dd * (.05 + .16 * t) + [0, t, 0] for t in qs]); X2 = X - dd[None] * .035; vv = np.r_[X.reshape(-1, 3), X2.reshape(-1, 3)]; ff = grid(9, 73, False); S.add(vv, np.r_[ff, ff[:, ::-1] + len(vv) // 2], 'or_', c=.6)   # bandeau
    for t, r in ((0, .055), (.10, .028), (.52, .030), (.62, .05)): S.tube(ban + dd * (.06 + .16 * t) + [0, t, 0], r, 'or_', 16, strie=.15, ns=5, tw=50)
    for i in range(0, 72, 4): b = ban[i] + dd[i] * .14 + [0, .31, 0]; S.gemme(b, dd[i] + [0, .1, 0], .10 if i % 8 == 0 else .07, 'rubis' if i % 8 == 0 else 'braise'); [S.perle(ban[i] + dd[i] * .15 + np.cross(dd[i], [0, 1, 0]) * e + [0, .31, 0], .030, 'dent', 10) for e in (.17, -.17)]
    for i in range(0, 72, 9):   # fleurons
        b = ban[i] + dd[i] * .16 + [0, .62, 0]; sd = np.cross([0, 1, 0], dd[i]); u = np.array([0, 1, 0]) + dd[i] * .25; big = i % 18 == 0; S.corne(b - u * .05, u, .48 if big else .34, .13, 'or_', flat=.35, side=sd, prof=lambda t: .35 + .65 * np.sin(np.pi * np.clip(t, 0, 1) ** .7) ** .8 * (1 - .4 * t), n=30, m=16, strie=.05, ns=4)
        S.plaque(enseigne(SU[(i // 9) % 4]), b + u * (.62 if big else .46), sd, u, .17 if big else .12, .035, 'rubis' if (i // 9) % 2 else 'obsidienne'); [S.corne(b, u * .7 + sd * e, .28, .05, 'or_', sd * e * .5 - [0, .3, 0], n=16) for e in (.8, -.8)]
    for i in range(0, 72, 18): b = ban[i] + dd[i] * .10 + [0, .62, 0]; to = ct + [0, 1.45, 0]; Q = lisse([b, b + [0, .42, 0] + dd[i] * .10, (b + to) / 2 + [0, .35, 0], to], 40); S.tube(Q, .045, 'or_', 14, strie=.12, ns=5, tw=12); [S.perle(Q[k] + nz(Q[k] - ct) * .06, .035, 'dent', 10) for k in range(4, 38, 3)]
    S.perle(ct + [0, 1.52, 0], .14, 'or_', 30); S.plaque(enseigne('pique'), ct + [0, 1.80, 0], (1, 0, 0), (0, 1, 0), .16, .04, 'rubis'); a, b = np.linspace(0, np.pi / 2, 26), np.linspace(0, 2 * np.pi, 120, endpoint=False); A_, B_ = np.meshgrid(a, b, indexing='ij'); rr = .80 * (1 + .05 * np.cos(B_ * 12) * np.sin(A_)); q = np.stack([np.sin(A_) * np.sin(B_) * rr * .92, np.cos(A_) * .95 + .30, np.sin(A_) * np.cos(B_) * rr * 1.05], -1).reshape(-1, 3) + ct; S.add(q, grid(26, 120)[:, ::-1], ETO, c=.5)
elif QUI == 'dame':
    for i in range(230):   # cheveux relevés depuis le front
        a = (i / 229 * 2 - 1) * 1.75; h = HH(abs(a)) + rng.uniform(-.03, .02); q, d = crane(a, h, .02); d1 = nz([.10 * np.sign(a), 1, -.55]); om = np.arccos(np.clip(d @ d1, -1, 1)); Q = []
        for t in np.linspace(0, 1, 34): dr = nz((np.sin((1 - t) * om) * d + np.sin(t * om) * d1) / np.sin(om)); Q.append(S.rayon(dr) + dr * (.03 + .30 * np.sin(np.pi * min(.93, t * .9 + .02)) ** .8 + .02 * np.sin(8 * t + i)))
        meche(Q, .062, 'cuivre', tw=2, ns=6)
    for sg in (1, -1):   # cœur de cheveux : deux grands rouleaux
        co = np.array([sg * .74, haut + .42, ez - .98])
        for i in range(120):
            a0 = rng.uniform(-.2, 2.2); k_ = i / 120; zz = (k_ - .5) * 1.7; q, d = crane(sg * (.10 + 1.30 * k_), HH(.1 + 1.3 * k_) + .03, .03); R0 = .86 * (1 - .20 * abs(zz)); th0 = -2.2; tt = np.linspace(0, 1, 44); th = th0 + tt * 7.2; ra = R0 * (1 - .62 * tt); roul = np.stack([sg * -np.cos(th) * ra, np.sin(th) * ra, np.full(44, zz + .06 * np.sin(5 * k_))], 1) + co; m_ = ss(tt, 0, .26)[:, None]; dep = np.array([q + d * .10 * np.sin(np.pi * min(1, t * 2)) + (roul[8] - q) * ss(t, 0, .25) for t in tt]); meche(dep * (1 - m_) + roul * m_, .075, 'cuivre', tw=3, ns=6)
    for i in range(110):   # nuque relevée
        a = rng.uniform(1.2, np.pi) * rng.choice([-1, 1]); h = HH(abs(a)) + .02; q, d = crane(a, h, .03); to = np.array([rng.uniform(-.5, .5), haut + .15, ez - 1.35 + rng.uniform(-.2, .2)]); Q = []
        for t in np.linspace(0, 1, 28): w_ = q * (1 - t) + to * t; dr = nz(w_ - CR); Q.append(S.rayon(dr) + dr * (.04 + .10 * np.sin(np.pi * t)) + [0, .1 * t, 0])
        meche(Q, .075, 'cuivre', tw=2)
    for sg in (1, -1):
        for i in range(5): q, d = crane(sg * 1.35, HH(1.35) + .06 - .02 * i, .05); Q = [q + [sg * (.05 + .10 * np.sin(6 * t + i)), -1.25 * t, .06 * np.cos(6 * t + i)] for t in np.linspace(0, 1, 34)]; meche(Q, .040, 'cuivre', tw=5, m=10)   # anglaises
        for i, (a, h, r) in enumerate(((.62, .66, .26), (.98, .46, .20), (.32, .80, .18))): q, d = crane(sg * a, h, .12); rose(q, d, r)
        q = crane(sg * 1.55, -.30, .02)[0]; [S.perle(q + [sg * .04, -.09 * k, 0], .035 + .012 * (k == 5), 'dent' if k < 5 else 'rubis', 14) for k in range(1, 6)]; S.plaque(enseigne('coeur'), q + [sg * .04, -.66, 0], (1, 0, 0), (0, 1, 0), .11, .03, 'rubis')
    c0 = np.array([0, haut + .62, ez - .30]); q = np.linspace(-1.35, 1.35, 90); arc = c0 + np.stack([np.sin(q) * .62, -.10 * np.abs(q), np.cos(q) * .40 - .35], 1); S.tube(arc, .045, 'or_', 16, strie=.15, ns=5, tw=30); S.tube(arc + [0, .10, 0], .022, 'or_', 10)
    for i in range(7): k = 8 + i * 12; b = arc[k]; u = nz([.35 * np.sin(q[k]), 1, .15]); g = 1 - abs(i - 3) / 5; S.corne(b, u, .62 * g, .07, 'or_', n=26, strie=.1, ns=5); S.plaque(enseigne('coeur' if i % 2 else 'carreau'), b + u * (.62 * g + .10), (np.cos(q[k]), 0, -np.sin(q[k])), u, .12 * (.7 + .5 * g), .03, 'rubis'); S.gemme(b + [0, .05, .05], (np.sin(q[k]), .1, np.cos(q[k])), .05, 'rubis')
    S.att = 'peau'; q = surpeau(-.40, lv[1] + .30, .008); S.plaque(enseigne('coeur'), q, (1, 0, .35), (0, 1, .1), .040, .008, 'laque')
elif QUI == 'valet':
    for i in range(260):   # boucles courtes sous le béret
        a = rng.uniform(-np.pi, np.pi); h = HH(abs(a)) + rng.uniform(-.06, .50); q, d = crane(a, h, .03); u = nz(np.cross(d, [0, 1, .1])); b = np.cross(u, d); r = rng.uniform(.07, .12); th = np.linspace(0, rng.uniform(5, 9), 24); ra = r * (1 - .45 * th / 9); Q = q + d * (.03 + .015 * th)[:, None] + (np.cos(th) * ra)[:, None] * u + (np.sin(th) * ra)[:, None] * b; meche(Q, .034, 'laque', m=9, tw=2)
    c0 = np.array([.12, haut - .30, ez - .95]); a, b = np.linspace(0, np.pi, 40), np.linspace(0, 2 * np.pi, 160, endpoint=False); A_, B_ = np.meshgrid(a, b, indexing='ij'); pl = 1 + .035 * np.cos(B_ * 18) * np.sin(A_) ** 2; q = np.stack([np.sin(A_) * np.sin(B_) * 1.55 * pl, np.cos(A_) * .36 - .10 * np.sin(A_) * np.sin(B_), np.sin(A_) * np.cos(B_) * 1.50 * pl], -1).reshape(-1, 3); q = q @ rot([0, 0, 1], -.24).T @ rot([1, 0, 0], -.10).T + c0 + [0, .12, 0]; S.add(q, grid(40, 160)[:, ::-1], ETO, c=.45); 
    ban = np.array([crane(a, .55 * HH(abs(a)) + .30, .07)[0] for a in lisere]); S.tube(ban, .085, 'or_', 20, strie=.13, ns=6, tw=70); [S.gemme(ban[i] + nz(ban[i] - CR) * .08, ban[i] - CR, .055, 'saphir') for i in range(0, 72, 6)]
    for pl_, (L, inc) in enumerate(((2.5, .0), (2.1, .28))):   # plumes
        b0 = c0 + [.95, .10, .75]; Q = lisse([b0, b0 + [.45, .65, -.10 - inc], b0 + [.55, 1.25, -.75 - inc], b0 + [.25, 1.45 - inc, -1.55 - inc]], 90); S.tube(Q, np.linspace(.030, .006, 90), 'or_', 10); T_ = np.gradient(Q, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True)
        for i in range(6, 90):
            sd = nz(np.cross(T_[i], [.4, .3, 1])); L_ = .42 * np.sin(np.pi * (i / 92) ** .7) + .05
            for e in (1, -1): S.corne(Q[i], sd * e + T_[i] * .9, L_, .016, 'dent' if pl_ == 0 else 'nuit', -T_[i] * .1 + [0, -.35, 0], flat=.4, n=12, m=5, c=.5 + .4 * rng.random())
    S.gemme(c0 + [.92, .06, .80], (.7, .3, .8), .13, 'saphir'); S.att = 'peau'
    for sg in (1, -1):
        for i in range(34): q = surpeau(sg * (.03 + .22 * i / 34), lv[1] + .125 - .03 * i / 34 + .012 * (rng.random() - .5), .004); S.corne(q, (sg * .9, -.35 + .2 * i / 34, .25), .09, .008, 'laque', (sg * .2, .3, -.2), n=8, m=5)
elif QUI == 'hotesse':   # chignon tiré, diadème de pique
    for i in range(260):
        a = (i / 259 * 2 - 1) * np.pi; h = HH(abs(a)) + rng.uniform(-.03, .02); q, d = crane(a, h, .02); d1 = nz([.02 * np.sign(a), .62, -1]); om = np.arccos(np.clip(d @ d1, -1, 1)); Q = []
        for t in np.linspace(0, 1, 34): dr = nz((np.sin((1 - t) * om) * d + np.sin(t * om) * d1) / np.sin(om)); Q.append(S.rayon(dr) + dr * (.03 + .07 * np.sin(np.pi * min(.95, t)) ** .8 + .008 * np.sin(8 * t + i)))
        meche(Q, .060, tw=2, ns=6)
    for sg in (1, -1):   # crans : grandes vagues depuis la raie jusqu'à la nuque
        for i in range(95):
            k_ = i / 94; ap, hp = .30 + (.05 if sg > 0 else -.02), .62 + .85 * k_; a1, h1 = sg * (1.75 + .55 * k_), -.42 + .55 * k_; Q = []
            for t in np.linspace(0, 1, 46): a = ap + (a1 - ap) * t ** (.85 + .3 * k_); h = hp + (h1 - hp) * t ** 1.25 - (.20 * (1 - k_) * np.sin(np.pi * t) if sg < 0 else .10 * (1 - k_) * np.sin(np.pi * t)) + .035 * np.sin(13 * t + 2.2 * k_); q, d = crane(a, h); Q.append(q + d * (.05 + .30 * np.sin(np.pi * min(1, t * 1.02)) ** .7 * (.55 + .45 * k_) + .050 * np.sin(13 * t + 2.2 * k_)))
            meche(Q, .062, tw=2, ns=6)
    c1 = nz([0, .62, -1]); q = S.rayon(c1) + c1 * .36; u = np.array([1., 0, 0]); w_ = np.cross(c1, u)
    for i in range(60):   # chignon torsadé
        f0 = 6.2832 * i / 60; th = np.linspace(0, 2.4, 40); P_ = [q + (np.cos(f0 + 1.5 * t) * u + np.sin(f0 + 1.5 * t) * w_) * (.30 + .20 * np.cos(t * 2.6 - 1.3)) + c1 * .30 * np.sin(t * 2.6 - 1.3) for t in th]; meche(P_, .075, tw=2)
    for sg in (1, -1): S.tube(np.array([q + c1 * .1 + (sg * u * .9 + w_ * .35) * t for t in np.linspace(-1, 1, 20)]), .022, 'or_', 10); S.perle(q + c1 * .1 + (sg * u * .9 + w_ * .35), .06, 'rubis', 16)
    lx = np.linspace(-1.25, 1.25, 70); arc = np.array([crane(a, HH(abs(a)) + .42, .36)[0] for a in lx]); S.tube(arc, .035, 'or_', 14, strie=.15, ns=5, tw=30)
    for i in range(-4, 5): b = arc[35 + i * 6]; d = nz(b - CR); g = 1 - abs(i) / 6; S.corne(b, d * .35 + [0, 1, 0], .42 * g, .04, 'or_', n=18); S.plaque(enseigne('pique' if i % 2 == 0 else 'coeur'), b + nz(d * .35 + [0, 1, 0]) * (.42 * g + .07), nz(np.cross([0, 1, 0], d)), nz(d * .35 + [0, 1, 0]), .09 * (.6 + .6 * g), .025, 'or_' if i % 2 == 0 else 'rubis')
    for sg in (1, -1): q = crane(sg * 1.55, -.30, .02)[0]; [S.perle(q + [sg * .04, -.10 * k, 0], .035 + .012 * (k == 4), 'or_' if k < 4 else 'rubis', 14) for k in range(1, 5)]
else:   # joker : capuche à trois cornes
    a, b = np.linspace(0, 1.66, 40), np.linspace(0, 2 * np.pi, 160, endpoint=False); ax = nz([0, 1, -.42]); X = []
    for A_ in a:
        for B_ in b: d = rot([1, 0, 0], -.56) @ np.array([np.sin(A_) * np.sin(B_), np.cos(A_), np.sin(A_) * np.cos(B_)]); X.append(S.rayon(d) + d * (.07 + .012 * np.cos(B_ * 8)))
    X = np.array(X); S.add(X, grid(40, 160)[:, ::-1], ETO, c=np.tile((np.arange(160) // 40) % 2, 40) * 1.); bd = X[-160:]; S.tube(np.r_[bd, bd[:2]], .055, 'or_', 14, strie=.14, ns=5, tw=60)
    for (a, h, L, r, be) in ((-1.45, .55, 2.0, .55, (-.55, -1.15, .1)), (1.45, .55, 2.0, .55, (.55, -1.15, .1)), (0., 1.35, 1.9, .55, (0, -.55, -1.15))):
        q, d = crane(a, h, -.10); d = nz(d + [0, .55, 0]); t = np.linspace(0, 1, 80); Q = q + L * (d * t[:, None] + np.array(be) * (t ** 2.2)[:, None]); k_ = int(a > 0) if a else 0; R_ = r * (1 - t) ** .75 * (1 + .05 * np.cos(t * 60)) + .035; S.tube(Q, R_, ETO, 40, c=np.repeat(((np.arange(80) // 10) + k_) % 2, 40) * 1.)
        for i in range(0, 80, 10): S.tube(Q[i] + (R_[i] + .012) * np.stack([np.cos(w_) * nz(np.cross(np.gradient(Q, axis=0)[i], [.1, .2, 1])) + np.sin(w_) * nz(np.cross(np.gradient(Q, axis=0)[i], np.cross(np.gradient(Q, axis=0)[i], [.1, .2, 1]))) for w_ in np.linspace(0, 6.4, 50)]), .018, 'or_', 8)
        grelot(Q[-1] + nz(Q[-1] - Q[-4]) * .16, .17, nz(Q[-1] - Q[-4]))
    for i in range(40): a = rng.uniform(.75, 1.35) * rng.choice([-1, 1]); q, d = crane(a, HH(abs(a)) - .04, .03); Q = [q + d * .06 * np.sin(3 * t) + [.05 * np.sin(5 * t + i) + .10 * np.sign(a) * t, -.26 * t, .02] for t in np.linspace(0, 1, 16)]; meche(Q, .030, 'laque', m=9)
S.CR = CR
# ---------- le vêtement
wx = J('wrist.L')[0]; P2 = P.copy(); ed = np.concatenate([FV[:, [k, (k + 1) % 4]] for k in range(4)]); ed = np.r_[ed, ed[:, ::-1]]; dg = np.bincount(ed[:, 0], minlength=len(P2))[:, None]; epy = J('upperarm01.L')[1]; zn = (ss(P2[:, 1], epy - 3.6, epy - 3.0) * (1 - ss(P2[:, 1], epy - .5, epy)) * ss(P2[:, 2], -.3, .3) * (1 - ss(np.abs(P2[:, 0]), 1.4, 1.9)))[:, None]
for _ in range(30 if QUI == 'dame' else 12): mo = np.zeros_like(P2); np.add.at(mo, ed[:, 0], P2[ed[:, 1]]); P2 = P2 + (mo / np.maximum(dg, 1) - P2) * .7 * zn * (dg > 0)
wh = S.C.W; mainw = wh[:, [OI[k] for k in OS if k.startswith('main') or k.startswith('d')]].sum(1); robe = (te[:, 1] > 1.0) & (te[:, 1] < NK[1] - .15) & (mainw[FV].max(1) < .35); v, f, n, W, _ = C.morceau(robe, 3, P2); m = v * [1, 1, 1]; m[:, 0] = np.abs(m[:, 0]); e_, sh, wr = J('upperarm01.L'), J('lowerarm01.L'), J('wrist.L'); bras = W[:, [OI[k + c] for k in ('bras', 'av1', 'av2') for c in ('.L', '.R')]].sum(1)
def cyl(m, p, q): ax = nz(q - p); al = (m - p) @ ax; pr = m - p - al[:, None] * ax; ub = nz(np.cross(ax, [0, 0, 1.])); vb = np.cross(ax, ub); return al, np.arctan2(pr @ ub, pr @ vb)
an = np.arctan2(v[:, 0], v[:, 2] - .05); Lu = np.linalg.norm(sh - e_); al, a2 = cyl(m, e_, sh); al_, a3 = cyl(m, sh, wr); av = al > Lu; al = np.where(av, al_ + Lu, al); a2 = np.where(av, a3, a2); La = Lu + np.linalg.norm(wr - sh); s1 = -v[:, 1]; b_ = bras > .5; U = np.where(b_, a2 * .55, an * 1.45); T_ = np.where(b_, al, s1); g = np.zeros(len(v)); t_ = np.full(len(v), .5); plis = .035 * ridged(v * [1.6, 1.1, 1.6] + 7, 3)
if QUI == 'roi': q1, q2 = (U + T_) / .42, (U - T_) / .42; h = np.abs(np.sin(np.pi * q1) * np.sin(np.pi * q2)); co = np.minimum(np.abs(np.sin(np.pi * q1)), np.abs(np.sin(np.pi * q2))); disp = .06 * h ** .5 + plis * .5; g = 1 - ss(co, .04, .09); t_ = .35 + .4 * h
elif QUI == 'dame': H1, E1, I1 = shingles(U, T_, .30, .22); disp = .08 * H1 + .02 * (I1 - .5); g = ss(E1, .80, .87) * (1 - ss(E1, .985, 1)); t_ = .25 + .55 * I1
elif QUI == 'valet': q1 = U / .30; h = np.abs(np.sin(np.pi * q1)); bo = .5 + .5 * np.cos(T_ * 2 * np.pi / 1.15); disp = .10 * h ** .6 * (.35 + .65 * bo) + plis * .4; g = (1 - ss(h, .10, .20)); t_ = np.where(np.floor(q1) % 2 == 0, .25, .8)
elif QUI == 'hotesse': q1 = U / .24; h = np.abs(np.sin(np.pi * q1)); disp = np.where(b_, plis * 1.6 + .02, .02 * h ** .5 + plis * .25); g = np.where(b_, 0, 1 - ss(h, .05, .10)); t_ = np.where(b_, .8, .35)
else: q1, q2 = (U + T_ * .75) / .52, (U - T_ * .75) / .52; co = np.minimum(np.abs(np.sin(np.pi * q1)), np.abs(np.sin(np.pi * q2))); disp = .035 * ss(co, 0, .5) + plis; g = 1 - ss(co, .03, .07); t_ = ((np.floor(q1) + np.floor(q2)) % 2)
S.att = W; ROB = v + n * (disp + .055)[:, None]; 
if QUI == 'hotesse':
    fb = b_[f].mean(1) > .5
    for k_, m_ in ((fb, 'dentelle'), (~fb, ETO)): u_, iv_ = np.unique(f[k_], return_inverse=True); S.att = W[u_]; S.add(ROB[u_], iv_.reshape(-1, f.shape[1]), m_, g[u_], t_[u_])
else: S.add(ROB, f, ETO, g, t_)
BU = Surface(ROB, f); print('robe', len(v))
# jupe jusqu'au sol
S.att = 'os:bas'; y0 = 1.75; b = np.linspace(0, 2 * np.pi, 360, endpoint=False); YY = np.linspace(0, 1, 70); ceint = np.array([(lambda q: q if q is not None else np.array([np.sin(a) * 1.4, y0, np.cos(a) * 1.0]))(BU.ray([np.sin(a) * 6, y0, np.cos(a) * 6], [-np.sin(a), 0, -np.cos(a)])[0]) for a in b]); r0 = np.hypot(ceint[:, 0], ceint[:, 2]) + .04; amp = dict(hotesse=.45, roi=.9, dame=1.7, valet=.55, joker=.8)[QUI]; X = []
for t in YY: r_ = r0 + amp * (t ** .8) * 1.0 + .13 * t ** .6 * np.cos(b * 22 + .8 * np.sin(b * 5)) + .05 * t * np.cos(b * 47); X.append(np.stack([np.sin(b) * r_, np.full(360, y0 + (sol - y0) * t), np.cos(b) * r_], 1))
X = np.array(X).reshape(-1, 3); by = np.repeat(YY, 360); gg = np.maximum(ss(by, .955, .965), ss(by, .90, .905) * (1 - ss(by, .925, .93))); S.add(X, grid(70, 360)[:, ::-1], ETO, gg, np.where((np.tile(b, 70) * 22 / 6.2832).astype(int) % 2 == 0, .3, .75)); anneau((0, y0 + .02, ceint[:, 2].mean() * 0), ceint[:, 0].max() + .10, .11, ry=np.abs(ceint[:, 2]).max() + .10)
S.att = 'auto'
def buste(X, Y, off=.04): q, _ = BU.ray([X, Y, 6], [0, 0, -1]); return (q if q is not None else np.array([X, Y, 1.])) + [0, 0, off]
cb = np.array([0, NK[1] - .42, NK[2] + .02])
if QUI == 'roi':   # hermine, chaîne de médailles
    for i in range(1500):
        a = rng.uniform(-np.pi, np.pi); u = rng.random(); R_ = .95 + 1.0 * u; q, k = BU.ray([np.sin(a) * R_ * 1.25, 14, np.cos(a) * R_ - .05], [0, -1, 0])
        if q is None: continue
        d = nz(np.array([np.sin(a) * .9, -.35, np.cos(a) * .9]) + rng.normal(0, .25, 3) + (k if k is not None else 0) * .55); S.corne(q + [0, .06, 0], d, rng.uniform(.26, .42), .062, 'hermine' if i % 23 else 'laque', (0, -.5, 0), n=9, m=7, c=.5 + .5 * rng.random())
    for k in range(24): t = k / 23 * 2 - 1; q = buste(t * 1.45, epy - .55 - 1.5 * (1 - t * t), .10); (S.perle(q, .085, 'or_', 16) if k % 3 else (S.plaque(enseigne(SU[(k // 3) % 4]), q, (1, 0, -t * .5), (0, 1, .1), .17, .04, 'rubis')))
    q = buste(0, epy - 2.35, .14); S.gemme(q, (0, .05, 1), .24, 'rubis'); anneau(q, .34, .05, inc=1., ry=.02)
elif QUI == 'dame':   # fraise de dentelle
    S.att = 'os:buste'
    for rg, (R0, R1, yy, hh) in enumerate(((.62, 1.65, .06, .11), (.60, 1.40, .20, .10))):
        nb = 900; b = np.linspace(0, 2 * np.pi, nb, endpoint=False); rr = np.linspace(0, 1, 16); X = []
        for t in rr: R_ = R0 + (R1 - R0) * t; X.append(cb + np.stack([np.sin(b) * R_ * 1.08, yy + .22 + .20 * t - .16 * np.cos(b) * t + hh * (.35 + .65 * t) * np.sin(b * 30 + rg), np.cos(b) * R_], 1))
        X = np.array(X); S.add(np.r_[X.reshape(-1, 3), X.reshape(-1, 3) - [0, .012, 0]], np.r_[grid(16, nb), grid(16, nb)[:, ::-1] + 16 * nb], 'dentelle', np.repeat(ss(rr, .92, .97), nb)[None].repeat(2, 0).ravel(), .8); S.tube(np.r_[X[-1], X[-1][:2]], .016, 'or_', 8); [S.perle(X[-1][k], .026, 'dent', 9) for k in range(7, nb, 15)]
    S.gemme(cb + [0, .15, .98], (0, .2, 1), .14, 'rubis'); S.att = 'auto'
    for sg in (1, -1):
        for x0, y0_, x1, y1, bx, rr in ((.05, -.5, 1.1, -1.4, .5, .04), (1.1, -1.4, .08, -3.1, .35, .045), (.08, -1.1, .7, -1.7, .3, .022), (.7, -1.7, .05, -2.6, .2, .022)): t = np.linspace(0, 1, 50); S.tube(np.array([buste(sg * (x0 + (x1 - x0) * q + bx * np.sin(np.pi * q) * .5), epy + y0_ + (y1 - y0_) * q) for q in t]), rr, 'or_', 14, strie=.14, ns=5, tw=40)
    [S.plaque(enseigne('coeur'), buste(0, epy - yy, .08), (1, 0, 0), (0, 1, .1), q, .05, 'rubis') for yy, q in ((1.25, .22), (1.95, .15), (2.5, .11))]
elif QUI == 'valet':
    for k in range(6): q = buste(0, epy - .5 - .52 * k, .07); S.gemme(q, (0, 0, 1), .085, 'saphir'); [S.tube(lisse([q, q + [sg * .28, .10, .03], q + [sg * .55, 0, -.02], q + [sg * .30, -.09, .02], q], 40), .024, 'or_', 9) for sg in (1, -1)]
    nb = 500; b = np.linspace(0, 2 * np.pi, nb, endpoint=False); S.att = 'os:buste'
    for yy, R1 in ((.12, .98), (.24, .90)): X = np.array([cb + np.stack([np.sin(b) * (.62 + (R1 - .62) * t) * 1.05, yy + .20 + .06 * t + .07 * np.sin(b * 24) * (.3 + .7 * t), np.cos(b) * (.62 + (R1 - .62) * t)], 1) for t in np.linspace(0, 1, 10)]); S.add(np.r_[X.reshape(-1, 3), X.reshape(-1, 3) - [0, .012, 0]], np.r_[grid(10, nb), grid(10, nb)[:, ::-1] + 10 * nb], 'dentelle', 0, .8); S.tube(np.r_[X[-1], X[-1][:2]], .014, 'or_', 8)
    S.att = 'auto'
    for sg, c in ((1, 'L'), (-1, 'R')):   # manches à crevés
        b0 = J('upperarm01.' + c); u = nz(J('lowerarm01.' + c) - b0)
        for i in range(12): a = 6.2832 * i / 12; e1 = nz(np.cross(u, [0, 0, 1])); e2 = np.cross(u, e1); d = np.cos(a) * e1 + np.sin(a) * e2; S.corne(b0 - u * .25 + d * .30, u, 1.35, .22, ETO if i % 2 else 'or_', flat=.45, side=np.cross(u, d), prof=lambda t: np.sin(np.pi * np.clip(t * .94 + .03, 0, 1)) ** .6, n=30, m=14, strie=.05, ns=5, c=.3) if False else S.tube(np.array([b0 + u * (1.25 * t - .22) + d * (.42 + .40 * np.sin(np.pi * t) ** .8) for t in np.linspace(0, 1, 26)]), .115 * np.sin(np.pi * np.linspace(.06, .94, 26)) ** .4, ETO if i % 2 else 'or_', 14, c=.25, flat=.6)
elif QUI == 'hotesse':   # col blanc, nœud papillon, boutons d'or, épaulettes
    nb = 200; b = np.linspace(0, 2 * np.pi, nb, endpoint=False); X = np.array([cb + np.stack([np.sin(b) * (.62 + .10 * t), .10 + .42 * t - .10 * np.cos(b) * t, np.cos(b) * (.60 + .10 * t)], 1) for t in np.linspace(0, 1, 8)]); S.att = 'os:buste'; S.add(np.r_[X.reshape(-1, 3), X.reshape(-1, 3) * [.99, 1, .99]], np.r_[grid(8, nb), grid(8, nb)[:, ::-1] + 8 * nb], 'dentelle', 0, .8); S.tube(np.r_[X[-1], X[-1][:2]], .016, 'or_', 8)
    q = cb + [0, .22, .80]
    for sg in (1, -1):
        for k in range(9): a = (k - 4) * .13; S.corne(q, nz([sg * np.cos(a), np.sin(a), .10]), .52, .10, 'rubis' if False else 'carmin', (0, 0, .05), flat=.5, prof=lambda t: .35 + .65 * np.sin(np.pi * np.clip(t * .8 + .1, 0, 1)), n=20, m=12, c=.4 + .05 * k)
    S.gemme(q + [0, 0, .07], (0, 0, 1), .10, 'rubis')
    for k in range(5): p = buste(0, epy - .75 - .55 * k, .05); S.gemme(p, (0, 0, 1), .075, 'rubis'); tore_ = np.linspace(0, 6.2832, 40); S.tube(p + np.stack([.10 * np.cos(tore_), .10 * np.sin(tore_), 0 * tore_], 1), .016, 'or_', 8)
    for sg in (1, -1):
        S.tube(np.array([buste(sg * (.62 * (1 - t) ** .8 + .10), epy - .15 - 1.9 * t, .07) for t in np.linspace(0, .98, 50)]), .045, 'or_', 14, strie=.14, ns=5, tw=40)
        e0 = J('upperarm01.' + ('L' if sg > 0 else 'R'))
        for i in range(16): a = i / 15 * np.pi - np.pi / 2; d = nz([sg * .8, -.35, np.sin(a) * .8]); S.corne(e0 + [sg * .10, .42, np.sin(a) * .42], d, .75, .055, 'or_', (0, -.5, 0), n=16, m=8)
else:
    for rg, (nb, R1, yy) in enumerate(((10, 2.05, .02), (10, 1.65, .16))):   # collerette en pointes à grelots
        for i in range(nb):
            a = 6.2832 * (i + .5 * rg) / nb; d = np.array([np.sin(a) * 1.05, 0, np.cos(a)]); sd = np.array([np.cos(a), 0, -np.sin(a)]); Q = np.array([cb + [0, yy + .20, 0] + d * (.55 + (R1 - .55) * t) + [0, .16 * np.sin(np.pi * t) - .42 * t ** 2, 0] for t in np.linspace(0, 1, 26)]); S.tube(Q, .40 * (1 - np.linspace(0, 1, 26)) ** .7 + .015, ETO, 18, c=float((i + rg) % 2), side=sd, flat=.16); S.tube(np.r_[Q + sd * (.40 * (1 - np.linspace(0, 1, 26)) ** .7)[:, None], (Q - sd * (.40 * (1 - np.linspace(0, 1, 26)) ** .7)[:, None])[::-1]], .020, 'or_', 8); grelot(Q[-1] + [0, -.10, 0], .095)
    for k in range(5): q = buste(0, epy - .9 - .52 * k, .16); [S.corne(q, nz([np.cos(w_), np.sin(w_), .5 + .3 * rng.random()]), .20, .035, 'dent', n=10, m=6, c=.8) for w_ in np.linspace(0, 6.28, 34)]; S.perle(q + [0, 0, .10], .05, 'or_', 12)
# ---------- les mains
S.att = 'auto'
for c, sg in (('L', 1), ('R', -1)):
    k = [OI['main.' + c]] + [OI[d + '.' + c] for d in DOIGTS]; hm = C.W[:, k].sum(1); av = C.W[:, OI['av2.' + c]]; q = (hm[FV].max(1) > .02) & ((hm + av)[FV].min(1) > .5); v, f, n, W, _ = C.morceau(q, 3); S.att = W; S.add(v + n * .001 * fbm(v * 20, 2)[:, None], f, PEAU, 0, .62, np.zeros((len(v), 2))); HS = Surface(v, f); S.att = 'auto'; w0 = J('wrist.' + c); ax = nz(J('lowerarm01.' + c) - w0); e1 = nz(np.cross(ax, [0, 1, .1])); e2 = np.cross(ax, e1)
    S.att = 'os:av2.' + c
    for i, (o, R_, r) in enumerate(((.10, .42, .05), (.22, .46, .09), (.36, .50, .07), (.52, .55, .11), (.68, .56, .05))): th = np.linspace(0, 6.2832, 90); S.tube(w0 + ax * o + R_ * (np.cos(th)[:, None] * e1 + np.sin(th)[:, None] * e2), r, ('or_', ETO, 'or_', 'hermine' if QUI == 'roi' else 'dentelle' if QUI in ('dame', 'valet', 'hotesse') else ETO, 'or_')[i], 16, strie=.12, ns=6, tw=30, c=.6)
    if QUI in ('dame', 'valet'):
        nb = 260; b = np.linspace(0, 2 * np.pi, nb, endpoint=False); X = np.array([w0 + ax * (.30 - .34 * t) + (.42 + .26 * t + .035 * np.sin(b * 16))[:, None] * (np.cos(b)[:, None] * e1 + np.sin(b)[:, None] * e2) for t in np.linspace(0, 1, 9)]); S.add(np.r_[X.reshape(-1, 3), X.reshape(-1, 3) * .9999], np.r_[grid(9, nb), grid(9, nb)[:, ::-1] + 9 * nb], 'dentelle', 0, .8); S.tube(np.r_[X[-1], X[-1][:2]], .012, 'or_', 7)
    if QUI == 'joker': [grelot(w0 + ax * .1 + .52 * (np.cos(a) * e1 + np.sin(a) * e2), .075, -ax) for a in np.linspace(0, 6.28, 7)[:-1]]
    for d in range(1, 6):   # ongles et bagues
        a, b, e, t = (C.jo[f'd{d}{j}.{c}'] for j in (1, 2, 3)), None, None, C.jo[f'b{d}.{c}']; p1, p2, p3 = a; u = nz(t - p3); z_ = nz(C.jo['d31.' + c] - w0); xh = C.jo['d51.' + c] - C.jo['d21.' + c]; do = nz(np.cross(z_, xh - z_ * (xh @ z_))); do = -do if do @ (C.jo['b1.' + c] - w0) > 0 else do; do = do if d > 1 else nz(do + .9 * nz(C.jo['d21.' + c] - C.jo['d51.' + c])); do = nz(do - u * (do @ u)); q, _ = HS.ray(t - u * .06 + do * 1.0, -do)
        if q is not None: S.att = f'os:d{d}3.{c}'; S.corne(q - u * .075 - do * .004, u, .19 if QUI in ('dame', 'joker', 'hotesse') else .13, .045, dict(hotesse='rubis', roi='dent', dame='rubis', valet='or_', joker='laque')[QUI], -do * .12, flat=.28, side=np.cross(u, do), prof=lambda t: np.sqrt(np.clip(1 - ((t - .42) / .60) ** 2, .02, 1)), n=16, m=12)
        if d in dict(hotesse=(4,), roi=(2, 3, 5), dame=(3, 4), valet=(2,), joker=(2, 5))[QUI]:
            mi = p1 * .45 + p2 * .55; uu = nz(p2 - p1); d2 = nz(do - uu * (do @ uu)); sd = np.cross(uu, d2); th = np.linspace(0, 6.2832, 50); RR = [HS.ray(mi + (np.cos(w_) * d2 + np.sin(w_) * sd) * .16, -(np.cos(w_) * d2 + np.sin(w_) * sd))[0] for w_ in th]; Rm = np.median([np.linalg.norm(r_ - mi) for r_ in RR if r_ is not None] or [.09]); Rm = min(Rm, .12); S.att = f'os:d{d}1.{c}'; S.tube(mi + Rm * 1.06 * (np.cos(th)[:, None] * d2 + np.sin(th)[:, None] * sd), .022, 'or_', 12, strie=.15, ns=5, tw=20); S.gemme(mi + d2 * (Rm * 1.15), d2, .075 if QUI == 'roi' else .055, dict(hotesse='rubis', roi='rubis', dame='rubis', valet='saphir', joker='emeraude')[QUI])
S.sauve(os.path.join(OUT, QUI + '.npz'))
