"""La croupière sculptée : porcelaine, or, obsidienne, col de cartes. python croupiere.py <assets MakeHuman> <sortie.npz>  (unités : décimètres, y en haut, z devant)"""
import sys, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); MH, OUT = sys.argv[1:3]; VIV = '--vivante' in sys.argv; MAIN = sys.argv[sys.argv.index('--main') + 1] if '--main' in sys.argv else None
sys.argv = ['people.py', MH]; _s = open(os.path.join(HERE, '..', 'people.py')).read(); exec(compile(_s[:_s.index('# ---------- écriture')], 'people.py', 'exec'))
from sculpt import *
rng = np.random.default_rng(21)
X = {'eyes/%s-eye-scale-incr': .55, 'eyes/%s-eye-height2-incr': .25, 'eyes/%s-eye-corner2-up': .35, 'cheek/%s-cheek-bones-incr': .5, 'cheek/%s-cheek-volume-decr': .35, 'cheek/%s-cheek-inner-decr': .2}
X = {k % e: v for k, v in X.items() for e in 'lr'}; X.update({'nose/nose-scale-horiz-decr': .5, 'nose/nose-volume-decr': .45, 'nose/nose-point-width-decr': .4, 'nose/nose-hump-decr': .3, 'mouth/mouth-lowerlip-volume-incr': .25, 'mouth/mouth-upperlip-volume-incr': .20, 'mouth/mouth-cupidsbow-incr': .4, 'mouth/mouth-scale-horiz-decr': .05, 'chin/chin-width-decr': .6, 'chin/chin-height-decr': .15, 'head/head-oval': .5, 'head/head-scale-horiz-decr': .2, 'neck/neck-scale-horiz-decr': .35, 'neck/neck-scale-vert-incr': .5, 'expression/units/caucasian/eye-left-closure': .44, 'expression/units/caucasian/eye-right-closure': .44, 'expression/units/caucasian/mouth-corner-puller': .22})
SPEC = dict(gender=0, age=.02, race=(1, 0, 0), muscle=.5, weight=.36, height=.6, ideal=1)
if VIV: from perso import *; CP = Corps(MH, SPEC, X); P = CP.P; import perso; rng = np.random.default_rng(21)
else: P = body(**SPEC, extra=X)
FV = BA['faceVerts'].reshape(-1, 4)
J = lambda n, e='head': P[BM['joints'][next(b for b in BONES if b['name'] == n)[e]]].mean(0)
_, _, EY, _ = fit('eyes', 'high-poly', P); EC = np.array([EY[EY[:, 0] > 0].mean(0), EY[EY[:, 0] < 0].mean(0)]); print('yeux', EC.round(2).tolist())
MO = J('oris05', 'tail'); NK = J('neck02'); print('bouche', MO.round(2), 'cou', NK.round(2))
# ---------- pose : bras avancés, avant-bras relevés vers la table
def rot(ax, a): ax = np.asarray(ax, float); ax /= np.linalg.norm(ax); K_ = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K_ + (1 - np.cos(a)) * K_ @ K_
PAR = [b.get('parent', -1) if isinstance(b.get('parent', -1), int) else BI.get(b['parent'], -1) for b in BONES]
def pose(P, R):   # R : nom d'os → rotation monde autour de sa tête
    M = [None] * len(BONES)
    def get(i):
        if M[i] is None:
            A = get(PAR[i]) if PAR[i] is not None and PAR[i] >= 0 else np.eye(4); n = BONES[i]['name']
            if n in R: c = P[BM['joints'][BONES[i]['head']]].mean(0); B = np.eye(4); B[:3, :3] = R[n]; B[:3, 3] = c - R[n] @ c; A = A @ B
            M[i] = A
        return M[i]
    T = np.stack([get(i) for i in range(len(BONES))]); S = np.einsum('vb,bij->vij', WD, T); return np.einsum('vij,vj->vi', S[:, :3, :3], P) + S[:, :3, 3] / 1
S = Perso(CP) if VIV else Sculpt(); tete = P[FV].mean(1); S.ride = .35
def att(k):
    if VIV: S.att = k
# ---------- la tête et le cou
WHEAD = lambda y: ss(y, NK[1] - .1, NK[1] + .75)   # part de la tête dans le mouvement
sel = (tete[:, 1] > NK[1] - .95) & (np.abs(tete[:, 0]) < .85); f0 = FV[sel]; u, inv = np.unique(f0, return_inverse=True); (v, f, n, W_, mj_) = CP.morceau(sel, 3) if VIV else (*subdiv(P[u], inv.reshape(-1, 4), 3), None, None, None); n = vnorm(v, f); print('tête', len(v))
if ((v - [0, 8.2, .4]) * n)[v[:, 1] > 7.5].sum() < 0: f = f[:, ::-1]; n = -n
SURF = Surface(v, f); sv = v.copy(); r = np.hypot(v[:, 0], v[:, 2] - .35)
warp = v * 1.55 + .30 * np.stack([fbm(v * 2.3 + k * 9, 4) for k in range(3)], 1); F1, F2, ID = worley(warp); zone = ss(perlin(v * .9 + [3.1, .7, 5.2]) + .55 * ss(v[:, 0], -.2, .7) - .1, .05, .35)
fil = 1 - ss(F2 - F1, .004, .030); vis = np.exp(-(((np.abs(v[:, 0]) - EC[0, 0]) / .27) ** 2 + ((v[:, 1] - EC[0, 1]) / .17) ** 2) ** 2) + np.exp(-((v[:, 0] / .33) ** 2 + ((v[:, 1] - MO[1]) / .17) ** 2) ** 2); front = ss(v[:, 2], .3, .9); kin = fil * zone * (1 - np.clip(vis, 0, 1)); creux = (1 - ss(F2 - F1, .02, .09)) * zone * (1 - np.clip(vis, 0, 1))
levre = np.exp(-((v[:, 0] / .255) ** 2 + ((v[:, 1] - MO[1] + .0) / (.088 - .045 * np.clip(np.abs(v[:, 0]) / .25, 0, 1) ** 1.5)) ** 2) ** 3) * ss(v[:, 2], MO[2] - .25, MO[2] - .12)
disp = .010 * kin - .004 * creux + .0009 * fbm(v * 26, 2) + .004 * (ID - .5) * zone * (1 - np.clip(vis, 0, 1)); (S.add if not VIV else lambda V_, f_, m_, g_, c_, uv_, w_: S.visage(v, f_, n, W_, mj_, m_, disp, g_, c_, uv_))(v + n * disp[:, None], f, 'porcelaine', np.clip(kin * 1.4, 0, 1), np.clip(.62 - .3 * creux + .25 * levre * 0, 0, 1), np.c_[levre, np.exp(-(((np.abs(v[:, 0]) - EC[0, 0]) / .30) ** 2 + ((v[:, 1] - EC[0, 1] - .02) / .15) ** 2) ** 2) * ss(v[:, 2], .8, 1.1)], (WHEAD(v[:, 1]), 0, 0))
HW = (1., 0, 0)
# yeux : globe noir, iris de braise
for c in EC:
    att('os:oeil.' + ('L' if c[0] > 0 else 'R'))
    e = EY[np.sign(EY[:, 0]) == np.sign(c[0])]; c0 = (e.max(0) + e.min(0)) / 2; R_ = (e[:, 1].max() - e[:, 1].min()) / 2 * 1.005; a = np.linspace(0, np.pi, 90); b = np.linspace(0, 2 * np.pi, 96, endpoint=False); A_, B_ = np.meshgrid(a, b, indexing='ij'); q = np.stack([np.sin(A_) * np.cos(B_), np.sin(A_) * np.sin(B_), np.cos(A_)], -1); bo = 1 + .07 * np.exp(-(A_ / .42) ** 4)
    fi = .5 + .5 * perlin(np.stack([np.cos(B_) * 9, np.sin(B_) * 9, A_ * 7], -1)); S.add((q * (R_ * bo)[..., None] + c0).reshape(-1, 3), grid(90, 96), 'oeil', c=fi.ravel(), uv=np.stack([A_ / np.pi, B_ / 6.2832], -1).reshape(-1, 2), w=HW)
att('peau')
# ---------- ciselures : rinceaux posés sur la peau
def pose_peau(Q, off=.004):   # (angle, hauteur) → surface
    O = []
    for a, y in Q:
        d = np.array([np.sin(a), 0, np.cos(a)]); p, k = SURF.ray(np.array([0, y, .35]) + d * 4, -d)
        if p is None: return None
        O.append(p + d * off)
    return np.array(O)
def filet(Q, r0=.011, r1=.003, perle=.02, off=.004, mat='or_'):
    for sg in (1, -1):
        W = pose_peau([(a * sg, y) for a, y in Q], off)
        if W is None or len(W) < 4 or np.abs(np.diff(W, axis=0)).max() > .14: continue
        S.tube(W, np.linspace(r0, r1, len(W)), mat, 8, flat=.8, w=HW)
        if perle: S.perle(W[-1], perle, mat, 10, w=HW)
def rinceau(a, y, cap, L, k0, k1, r0=.012, feuilles=True, depth=0):   # spirale qui se resserre, avec des pousses
    N = max(12, int(L / .018)); s = np.linspace(0, 1, N); th = cap + np.cumsum((k0 + (k1 - k0) * s ** 1.6) * L / N); ds = L / N; Q = np.stack([a + np.cumsum(np.cos(th)) * ds / .85, y + np.cumsum(np.sin(th)) * ds], 1); filet(Q, r0, r0 * .35, r0 * 1.7)
    if feuilles and depth < 2:
        for t in (.22, .42, .6): i = int(t * N); sg = 1 if int(t * 10) % 4 == 2 else -1; rinceau(*Q[i], th[i] + sg * .7, L * .38 * (1 - t * .5), sg * 5, sg * 24, r0 * .62, True, depth + 1)
ex, ey = EC[0, 0], EC[0, 1]; ae = np.arctan2(ex, .95)
t = np.linspace(-.15, np.pi + .1, 60)
for k, (rx, ry, r0) in enumerate(((.36, .25, .012), (.42, .31, .006))): filet(np.stack([ae + .02 + rx / .95 * np.cos(np.pi - t) * -1, ey - .03 + ry * np.sin(t)], 1)[::-1], r0, r0 * .7, .018)   # arcs au-dessus des yeux
for i in range(13): q = np.pi * (.06 + .88 * i / 12); a, y = ae + .02 - .39 / .95 * np.cos(q), ey - .03 + .28 * np.sin(q); W = pose_peau([(a, y), (-a, y)]); (S.perle(W[0], .013 + .008 * np.sin(q), w=HW), S.perle(W[1], .013 + .008 * np.sin(q), w=HW)) if W is not None else None
rinceau(.03, ey + .30, 1.45, .62, -3.2, -13); rinceau(ae + .46, ey + .06, .9, .75, -1.5, -14); rinceau(ae + .44, ey - .10, -1.0, .8, 1.0, 13); rinceau(ae + .05, ey + .33, .8, .5, -4, -16, .010); rinceau(ae + .20, ey - .29, -1.1, .42, 4, 18, .009)
W = pose_peau([(0, y) for y in np.linspace(ey + .16, ey + .62, 30)]); S.tube(W, np.linspace(.006, .016, 30), 'or_', 8, w=HW)
for y, q in ((ey + .22, .03), (ey + .33, .04)): p = pose_peau([(0, y)])[0]; S.gemme(p, (0, .1, 1), q, w_) if False else None
for i in range(7): p = pose_peau([(0, ey - .62 - .0 - .045 * i)]); 
for sg in (1, -1):   # larme d'or sous l'œil droit seulement, et mouches
    if sg > 0:
        W = pose_peau([(ae + .02, y) for y in np.linspace(ey - .16, ey - .62, 40)], .006); S.tube(W, .006 + .016 * np.linspace(0, 1, 40) ** 6, 'or_', 10, w=HW)
        S.plaque(enseigne('pique')[::1], pose_peau([(ae + .02, ey - .72)], .012)[0], (.92, 0, -.35), (0, 1, .1), .055, .012, 'obsidienne')
S.V and None
if VIV:   # dents, langue, cils
    from scipy.sparse.csgraph import connected_components; from scipy.sparse import coo_matrix
    _, a_, T_, _ = fit('teeth', 'teeth_base', P); FT, _ = tris(a_['faceSizes'], a_['faceVerts'], a_['faceUVs']); lab = connected_components(coo_matrix((np.ones(len(FT) * 2), (np.r_[FT[:, 0], FT[:, 1]], np.r_[FT[:, 1], FT[:, 2]])), shape=(len(T_), len(T_))))[1]; my = np.bincount(lab, T_[:, 1]) / np.bincount(lab); ha = my[lab] > np.median(np.unique(my[lab]))
    for q_, at_ in ((ha, 'os:tete'), (~ha, 'dents')): u_, iv_ = np.unique(FT[q_[FT].all(1)], return_inverse=True); att(at_); S.add(T_[u_], iv_.reshape(-1, 3), 'dent', c=.9)
    _, a_, T_, _ = fit('tongue', 'tongue01', P); FT, _ = tris(a_['faceSizes'], a_['faceVerts'], a_['faceUVs']); S.add(T_, FT, 'langue'); att('peau')
    LI_ = Visage(CP, v, n, mj_, 0).LI
    for i_, c_ in enumerate(CP.OE):
        k_, wu_, wl_, H_, L_, _ = LI_[i_]; p_ = v[k_] - c_; sg_ = 1 if i_ == 0 else -1
        for j_ in range(30): t_ = (j_ / 29 * 2 - 1) * CP.OR * .92; q_ = np.argmin(np.abs(p_[:, 0] - t_) + 9 * np.abs(wu_ - 1) + 2 * np.abs(np.arctan2(p_[:, 1], p_[:, 2]) - H_)); h_ = H_[q_]; e_ = np.sqrt(max(.05, 1 - (t_ / CP.OR) ** 2)); S.corne(c_ + CP.OR * 1.03 * np.array([t_ / CP.OR, np.sin(h_) * e_, np.cos(h_) * e_]), [t_ * 3.2, .05, .8], .12 * (.7 + .5 * (.5 + sg_ * t_ / CP.OR / 2)), .007, 'laque', (t_ * 1.5, .75, .05), n=9, m=5)
att('os:tete')
# ---------- coiffe : mèches laquées tirées vers le chignon
CR = np.array([0, 8.55, .20]); BUN = np.array([0, 9.05, -1.15])
def crane(a, h):   # demi-crâne : a autour, h hauteur
    d = np.array([np.sin(a) * np.cos(h), np.sin(h), np.cos(a) * np.cos(h)]); p, k = SURF.ray(CR + d * 4, -d); return p, d
for couche, (nb, ep, dh) in enumerate(((70, .075, 0.), (54, .06, .05))):
    for i in range(nb):
        a = (i + .5 * couche) / nb * 2 * np.pi - np.pi; af = np.abs(a); h0 = np.interp(af, [0, .5, 1.0, 1.45, 1.9, 2.5, 3.15], [.70, .62, .42, .02, -.38, -.62, -.66]) + dh + .02 * rng.normal(); T = np.linspace(0, 1, 46); Q = []
        d0 = np.array([np.sin(a) * np.cos(h0), np.sin(h0), np.cos(a) * np.cos(h0)]); d1 = (BUN - CR) / np.linalg.norm(BUN - CR); om = np.arccos(np.clip(d0 @ d1, -1, 1)); tour = .28 * np.sin(a * 1.0)
        for t in T:
            tt = t * .90; d = (np.sin((1 - tt) * om) * d0 + np.sin(tt * om) * d1) / np.sin(om); d = d + np.cross(d, d1) * tour * np.sin(np.pi * tt) * .5; d /= np.linalg.norm(d); p, _ = SURF.ray(CR + d * 4, -d); Q.append(p + d * (.03 + .035 * couche + .10 * np.sin(np.pi * min(tt * 1.15, 1)) + .02 * np.sin(9 * t + i)))
        Q = np.array(Q); ker = np.array([1, 2, 3, 2, 1]) / 9; Q[2:-2] = sum(k * Q[2 + j:len(Q) - 2 + j] for j, k in zip(range(-2, 3), ker)); S.tube(Q, ep * (.35 + .65 * np.sin(np.pi * np.clip(T * 1.1 + .06, 0, 1)) ** .5), 'laque', 40, c=.4 + .4 * rng.random(), strie=.10, ns=9, tw=2.2 * rng.choice([-1, 1]), flat=.72, w=HW)
t = np.linspace(0, 1, 420)
for i in range(7):   # chignon tressé
    a = 2 * np.pi * i / 7; th = t * 2 * np.pi * 3 + a; ph = t * 2 * np.pi * 4 + a * 2; R1, R2 = .36, .20; Q = np.stack([(R1 + R2 * np.cos(ph)) * np.cos(th), (R1 + R2 * np.cos(ph)) * np.sin(th), R2 * np.sin(ph)], 1); S.tube(BUN + Q @ rot([1, 0, 0], -.5).T, .075, 'laque', 26, c=.4 + .4 * rng.random(), strie=.10, ns=7, tw=30, w=HW)
# bandeau d'or et de pierres au bord des cheveux
A_ = np.linspace(-1.75, 1.75, 160); ban = []
for a in A_: h = np.interp(abs(a), [0, .5, 1.0, 1.45, 1.9], [.70, .62, .42, .02, -.38]) - .015; p, d = crane(a, h); ban.append(p + d * .05)
ban = np.array(ban); nb = ban - CR; nb /= np.linalg.norm(nb, axis=1, keepdims=True); S.tube(ban, .050, 'or_', 24, strie=.16, ns=6, tw=60, w=HW); S.tube(ban + nb * .02 + [0, .085, 0], .022, 'or_', 12, w=HW); S.tube(ban + nb * .02 - [0, .06, 0], .016, 'or_', 12, w=HW)
for i in range(4, 156, 5): S.perle(ban[i] + nb[i] * .035 + [0, .125, 0], .026, 'or_', w=HW); S.corne(ban[i] + [0, .05, 0], nb[i] * .2 + [0, 1, 0], .16 + .05 * (i % 2), .020, 'or_', w=HW)
# diadème : éventail de lames, enseignes et piques
C0 = np.array([0, 8.75, .02]); suits = ['pique', 'coeur', 'trefle', 'carreau']
for rang, (nl, r0, r1, lar, zz) in enumerate(((33, .95, 2.55, .085, -.42), (32, .95, 1.95, .070, -.25), (23, .92, 1.45, .055, -.08))):
    for i in range(nl):
        q = (i / (nl - 1) - .5) * 2; a = q * 1.92; L = (r1 - r0) * (1 - .30 * abs(q) ** 1.5) * (1. if i % 2 == 0 else .80); d = np.array([np.sin(a), np.cos(a), -.10]); d /= np.linalg.norm(d); b = C0 + d * r0 * [1, .92, 1] + [0, 0, zz]; sd = np.array([np.cos(a), -np.sin(a), 0])
        S.corne(b, d, L, lar, 'or_' if (i + rang) % 2 == 0 else 'obsidienne', (0, 0, -.12), .28, sd, 46, 16, lambda t: np.sin(np.pi * np.clip(t, 0, 1) ** .62) ** .7 * (1 - .25 * t) + .22 * (1 - t), strie=.05, ns=4, w=HW)
        S.tube(np.array([b + d * L * x + [0, 0, .028 - .12 * L * x * x] for x in np.linspace(.05, .93, 24)]), np.linspace(.012, .004, 24), 'or_', 8, w=HW)
        tip = b + d * L * 1.0 + [0, 0, -.12 * L]
        if rang == 0 and i % 2 == 0: S.plaque(enseigne(suits[(i // 2) % 4]), tip + d * .15, sd, d, .14, .028, 'rubis' if (i // 2) % 2 else 'obsidienne'); S.perle(tip + d * .0, .035, w=HW)
        else: S.perle(tip + d * .02, .032 if rang else .028, 'or_' if rang else 'braise', w=HW)
        if rang == 2: S.gemme(b + d * .10 + [0, 0, .05], (d * .1 + [0, 0, 1]), .042, 'rubis' if i % 2 else 'braise', w_=0) if False else S.gemme(b + d * .10 + [0, 0, .05], d * .1 + [0, 0, 1], .042, 'rubis' if i % 2 else 'braise')
for R0, rr, zz in ((1.02, .040, -.05), (1.62, .018, -.25), (2.05, .016, -.45)): q = np.linspace(-1.95, 1.95, 240); S.tube(C0 + np.stack([np.sin(q) * R0, np.cos(q) * R0 * .97, np.full(240, zz)], 1), rr, 'or_', 16, strie=.15, ns=5, tw=90, w=HW)
S.plaque(enseigne('pique'), [0, 9.58, .62], (1, 0, 0), (0, 1, -.35), .235, .05, 'obsidienne'); S.gemme([0, 9.56, .69], (0, .3, 1), .075, 'braise')
# pendeloques le long du visage
for sg in (1, -1):
    for j, (a, LL) in enumerate(((1.18, .95), (1.32, 1.25), (1.46, 1.05))):
        h = np.interp(a, [0, .5, 1.0, 1.45, 1.9], [.70, .62, .42, .02, -.38]); p, d = crane(a * sg, h - .02); p = p + d * .13; k = int(LL / .045)
        for i in range(k): S.perle(p + [0, -.045 * i, 0] + d * .02 * np.sin(i * .2), .0165 if i % 6 else .028, 'or_' if i % 6 else 'rubis', 10, w=HW)
        S.plaque(enseigne(suits[j]), p + [0, -.045 * k - .08, 0], (sg * .6, 0, .8) if False else (.75, 0, -.66 * sg), (0, 1, 0), .062, .013, 'or_')
att('os:buste')
# ---------- col de cartes
c0 = np.array([0, NK[1] - .28, NK[2] + .02]); 
faces = [r_ + s_ for r_ in ('A', 'R', 'D', 'V', '10') for s_ in 'shdc']; CARTES = []
for rang, (nk, r0, ht, sc, dv) in enumerate(((27, .92, -.34, 1.30, 0.), (25, .84, -.20, 1.12, .16), (21, .76, -.06, .92, .30))):   # col Médicis : couché devant, dressé derrière la tête
    for i in range(nk):
        a = ((i + .5) / nk * 2 - 1) * (np.pi - .0); q = abs(a) / np.pi; up = np.interp(q, [0, .28, .5, .75, 1], [-.62, -.30, .30, .80, .98]) + dv * np.interp(q, [0, .5, 1], [.35, .8, 1])
        ou = np.array([np.sin(a) * 1.10, 0, np.cos(a)]); dr = ou * np.cos(up) + np.array([0, np.sin(up), 0]); dr /= np.linalg.norm(dr); si = np.array([np.cos(a), 0, -np.sin(a)]); si = si - dr * (si @ dr); si /= np.linalg.norm(si); si = -si; nn = np.cross(si, dr); si2 = si * np.cos(.17) + nn * np.sin(.17); nn = np.cross(si2, dr); CARTES.append((c0 + ou * r0 + [0, ht - .10 * (1 - q), 0] + dr * sc * .60, si2, dr, nn, sc, faces[(i * 7 + rang * 5) % 20]))
for R0, y, rr in ((.84, -.16, .085), (.72, .02, .06), (.95, -.32, .07), (.63, .16, .04)): q = np.linspace(0, 2 * np.pi, 200); S.tube(c0 + np.stack([np.sin(q) * R0 * 1.1, np.full(200, y), np.cos(q) * R0], 1), rr, 'or_', 20, strie=.14, ns=6, tw=80)
for i in range(40): a = 2 * np.pi * i / 40; S.perle(c0 + [np.sin(a) * .93 * 1.1, -.18, np.cos(a) * .93], .045, 'or_' if i % 2 else 'rubis')
att('auto')
# ---------- robe d'écailles : obsidienne ourlée d'or
def vers(a, b): a, b = a / np.linalg.norm(a), np.asarray(b, float) / np.linalg.norm(b); c = np.cross(a, b); return rot(c, np.arctan2(np.linalg.norm(c), a @ b))
RB = {}; WR = []
for cd, sg in (('L', 1), ('R', -1)): b1 = J('lowerarm01.' + cd) - J('upperarm01.' + cd); b2 = J('wrist.' + cd) - J('lowerarm01.' + cd); q1 = vers(b1, (sg * .62, -1, .28)); q2 = vers(q1 @ b2, (-sg * .62, .06, 1)); RB['upperarm01.' + cd] = q1; RB['lowerarm01.' + cd] = q2
if VIV: RB = {}
P0_ = P.copy(); P2 = P.copy(); NB_ = {}   # le buste devient une cuirasse lisse
ed = np.concatenate([FV[:, [k, (k + 1) % 4]] for k in range(4)]); ed = np.r_[ed, ed[:, ::-1]]; dg = np.bincount(ed[:, 0], minlength=len(P2))[:, None]; zn = (ss(P2[:, 1], 3.4, 4.0) * (1 - ss(P2[:, 1], 5.7, 6.1)) * ss(P2[:, 2], -.2, .25) * (1 - ss(np.abs(P2[:, 0]), 1.25, 1.6)))[:, None]
for _ in range(26): mo = np.zeros_like(P2); np.add.at(mo, ed[:, 0], P2[ed[:, 1]]); P2 = P2 + (mo / np.maximum(dg, 1) - P2) * .7 * zn * (dg > 0)
wx = J('wrist.L')[0]; bodyf = (tete[:, 1] > 1.2) & (tete[:, 1] < NK[1] - .05) & (np.abs(tete[:, 0]) < wx - .12); f0 = FV[bodyf]; u, inv = np.unique(f0, return_inverse=True); v0, f = subdiv(P2[u], inv.reshape(-1, 4), 4); PP = P2 if VIV else pose(P2, RB); (v, f, n, W_, _) = CP.morceau(bodyf, 4, P2) if VIV else (*subdiv(PP[u], inv.reshape(-1, 4), 4), None, None, None); n = vnorm(v, f)
if ((v - [0, 4, 0]) * n)[np.abs(v[:, 0]) < .8].sum() < 0: f = f[:, ::-1]; n = -n
n0 = n.copy(); vp, v = v, v0; e_, sh, wr = J('upperarm01.L'), J('lowerarm01.L'), J('wrist.L'); m = v * [1, 1, 1]; m[:, 0] = np.abs(m[:, 0]); bras = ss(m[:, 0] - (1.45 + .25 * ss(m[:, 1], 5.0, 5.8)), -.02, .02)
def cyl(m, p, q): ax = (q - p) / np.linalg.norm(q - p); al = (m - p) @ ax; pr = m - p - al[:, None] * ax; ub = np.cross(ax, [0, 0, 1.]); ub /= np.linalg.norm(ub); vb = np.cross(ax, ub); return al, np.arctan2(pr @ ub, pr @ vb) * .5
an = np.arctan2(v[:, 0], v[:, 2] - .1); s1 = -v[:, 1] + .10 * np.cos(an * 2); a1 = an * 1.35; Lu = np.linalg.norm(sh - e_); al, a2 = cyl(m, e_, sh); al_, a3 = cyl(m, sh, wr); av = al_ > (al - Lu) * 0 + .0; av = av & (al > Lu * .8); al = np.where(av, al_ + Lu, al); a2 = np.where(av, a3 * .8, a2)
H1, E1, I1 = shingles(a1, s1, .235, .17); H2, E2, I2 = shingles(a2, al, .20, .15); Hh = np.where(bras > .5, H2, H1); Eh = np.where(bras > .5, E2, E1); Ih = np.where(bras > .5, I2, I1)
disp = .075 * Hh + .03 * (Ih - .5) * Hh - .01 * ss(Eh, .93, 1) + .006 * fbm(v * [9, 3, 9], 2) * Hh; v = vp; att(W_); S.add(v + n * disp[:, None] + n * .03, f, 'obsidienne', ss(Eh, .80, .86) * (1 - ss(Eh, .985, 1)), .25 + .6 * Ih); print('robe', len(v)); att('auto')
# coudes et poignets
MPOS = np.eye(4); 
def mat_os(nom): 
    i = BI[nom]; A = np.eye(4); ch = []
    while i is not None and i >= 0: ch.append(i); i = PAR[i]
    for i in ch[::-1]:
        n_ = BONES[i]['name']
        if n_ in RB: c = P[BM['joints'][BONES[i]['head']]].mean(0); B = np.eye(4); B[:3, :3] = RB[n_]; B[:3, 3] = c - RB[n_] @ c; A = A @ B
    return A
for cd, sg in (('L', 1), ('R', -1)):
    ap = lambda A, p: (A @ np.r_[p, 1])[:3]; co = ap(mat_os('upperarm01.' + cd), J('lowerarm01.' + cd)); wr_ = ap(mat_os('lowerarm01.' + cd), J('wrist.' + cd)); d = (wr_ - co) / np.linalg.norm(wr_ - co); WR.append(np.r_[wr_, d]); u1 = np.cross(d, [0, 1, 0]); u1 /= np.linalg.norm(u1); u2 = np.cross(d, u1); th = np.linspace(0, 2 * np.pi, 80)
    for x, R_, rr in ((.0, .56, .06), (.10, .54, .10), (.20, .52, .06), (1.35, .40, .07), (1.45, .38, .05)): S.tube(co + d * x + R_ * (np.cos(th)[:, None] * u1 + np.sin(th)[:, None] * u2), rr, 'or_', 18, strie=.15, ns=6, tw=60)
    for i in range(16): a = 2 * np.pi * i / 16; q = np.cos(a) * u1 + np.sin(a) * u2; S.corne(co + d * .1 + q * .5, q - d * .8, .75, .07, 'or_' if i % 2 else 'obsidienne', -d * .2, n=20)
# plastron : arêtes d'or, pierres, chaînes
BU = Surface(v + n * .10, f)
def buste(x, y, off=.03): p, k = BU.ray([x, y, 5], [0, 0, -1]); return p + np.array([0, 0, off])
for sg in (1, -1):
    for x0, y0, x1, y1, bx, rr in ((.05, 5.75, 1.05, 4.9, .55, .040), (1.05, 4.9, .10, 3.2, .35, .045), (.10, 5.3, .80, 4.6, .3, .024), (.80, 4.6, .06, 3.6, .2, .024), (.08, 4.9, .52, 4.45, .18, .016), (.52, 4.45, .05, 3.95, .12, .016), (1.02, 4.85, .75, 2.1, -.12, .040), (.10, 3.2, .42, 2.0, -.1, .030)):
        t = np.linspace(0, 1, 60); S.tube(np.array([buste(sg * (x0 + (x1 - x0) * q + bx * np.sin(np.pi * q) * .5), y0 + (y1 - y0) * q) for q in t]), rr, 'or_', 16, strie=.14, ns=5, tw=50)
    for y in np.linspace(5.5, 2.3, 22): S.perle(buste(sg * .07, y, .05), .030, 'or_')
    for k, (x, y) in enumerate(((.95, 4.95), (.72, 4.55), (.47, 4.42), (.33, 3.55), (.80, 3.4), (.72, 2.6))): S.gemme(buste(sg * x, y, .05), (sg * .25, .05, 1), .085 if k < 2 else .06, 'rubis' if k % 2 == 0 else 'braise')
    for k in range(5):   # chaînes d'épaule
        a, b = np.array(buste(sg * (.30 + .10 * k), 5.45 - .12 * k, .06)), np.array(buste(sg * 1.15, 5.35 - .10 * k, .06))
        for t in np.linspace(0, 1, 26): x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (.16 + .07 * k) * np.sin(np.pi * t); S.perle(buste(x, y, .05), .020 if int(t * 25) % 5 else .032, 'or_' if int(t * 25) % 5 else 'rubis', 10)
for y, q in ((5.05, .20), (4.2, .14), (3.35, .11)): S.plaque(enseigne('pique') if q > .19 else enseigne('carreau'), buste(0, y, .08), (1, 0, 0), (0, 1, .12), q, .045, 'obsidienne' if q > .19 else 'rubis')
S.gemme(buste(0, 5.03, .15), (0, .1, 1), .075, 'braise')
# épaulières : jetons et pointes
for sg in (1, -1):
    c = J('upperarm01.L') * [sg, 1, 1] + [0.05 * sg, .12, 0]
    for k in range(5):
        for i in range(9):
            a = (i / 8 - .5) * 2.7; b = .15 + k * .34; d = np.array([sg * np.cos(b) * .55 + sg * np.sin(b) * .8 * np.cos(a) * .9, np.cos(b), np.sin(a) * np.sin(b) + .0]); d /= np.linalg.norm(d); S.corne(c + d * (.50 - .02 * k), d * [1.1, .35, 1.1] + [sg * .35, .15, 0], .42 + .20 * (k == 1) + .1 * rng.random(), .10, 'or_' if (i + k) % 3 == 0 else 'obsidienne', (sg * .1, -.35, 0), .30, np.cross(d, [0, 1, .01]), 30, 14, lambda t: np.sin(np.pi * np.clip(t, 0, 1) ** .55) ** .8 * (1 - .2 * t) + .15 * (1 - t), strie=.05, ns=4)
    for i in range(6): d = np.array([sg * (.35 + .12 * i), 1 - .1 * i, .25 * np.sin(i * 2.1)]); S.corne(c + d * .35, d, .95 - .09 * i, .075, 'or_', (sg * .35, .1, -.15), .8, n=34, strie=.10, ns=5)
if VIV:   # les mains gravées, attachées os par os
    mn = np.load(MAIN); B_ = mn['repere']; w0 = CP.jo['main.L']; EM = 1.25; mir = lambda q, c: q * ([1, 1, 1] if c == 'L' else [-1, 1, 1])
    for c_ in 'LR':
        vv = mir(w0 + mn['v'] * EM @ B_, c_); ff = mn['f'] if c_ == 'L' else mn['f'][:, ::-1]; tri = ff[:, 2] == ff[:, 3] if c_ == 'L' else ff[:, 0] == ff[:, 1]; ff = np.where(tri[:, None], np.c_[mn['f'][:, 0], mn['f'][:, 2], mn['f'][:, 1], mn['f'][:, 1]], ff) if c_ == 'R' else ff
        Wm = np.zeros((len(vv), len(OS))); [np.add.at(Wm, (slice(None), OI[str(k_) + '.' + c_]), mn['poids'][:, i_]) for i_, k_ in enumerate(mn['os'])]
        for k_ in np.unique(mn['m']): fk = ff[mn['m'] == k_]; u_, iv_ = np.unique(fk, return_inverse=True); att(Wm[u_]); S.add(vv[u_], iv_.reshape(-1, 4), next(q for q, z_ in MAT.items() if z_ == k_), mn['g'][u_], mn['c'][u_], mn['uv'][u_])
        for k_, p_ in zip(mn['os'], mn['joints']): CP.jo[str(k_) + '.' + c_] = mir(w0 + p_ * EM @ B_, c_)
        for i_ in range(5): CP.jo[f'b{i_ + 1}.{c_}'] = mir(w0 + mn['bouts'][i_] * EM @ B_, c_)
    S.extra = [[*p, *s_, *d, *n_, sc] for p, s_, d, n_, sc, _ in CARTES]; S.noms = [c[-1] for c in CARTES]; S.sauve(OUT); sys.exit()
V_, F_ = np.concatenate(S.V), np.concatenate(S.F); print('total', len(V_), len(F_))
fz = {r_: i for i, r_ in enumerate(faces)}
np.savez(OUT, v=V_.astype('f4'), f=F_.astype('i4'), g=np.concatenate(S.G).astype('f4'), c=np.concatenate(S.C).astype('f4'), m=np.concatenate(S.M).astype('i1'), uv=np.concatenate(S.U).astype('f4'), w=np.concatenate(S.W).astype('f4'), cartes=np.array([[*p, *s_, *d, *n_, sc] for p, s_, d, n_, sc, _ in CARTES]), noms=np.array([c[-1] for c in CARTES]), yeux=EC, bouche=MO, cou=NK, poignets=np.array(WR))
