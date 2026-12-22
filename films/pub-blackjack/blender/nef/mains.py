"""Les mains de la croupière : porcelaine fendue d'or, griffes, bagues. python mains.py <assets MakeHuman> <sortie.npz> paume|pince
Repère de sortie : poignet à l'origine, doigts vers +z, dos de la main vers +y, pouce vers -x (main gauche), en décimètres."""
import sys, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); MH, OUT, POSE = sys.argv[1:4]
sys.argv = ['people.py', MH]; _s = open(os.path.join(HERE, '..', 'people.py')).read(); exec(compile(_s[:_s.index('# ---------- écriture')], 'people.py', 'exec'))
from sculpt import *; from pose_lev import rot
rng = np.random.default_rng(5); X = {f'armslegs/{s}-hand-fingers-length-incr': .7 for s in 'lr'}; X.update({f'armslegs/{s}-hand-fingers-diameter-decr': .35 for s in 'lr'}); P = body(0, .02, (1, 0, 0), .5, .30, .6, 1, {k: v for k, v in X.items() if k in TM['targets']}); FV = BA['faceVerts'].reshape(-1, 4)
Jt = lambda n, e='head': P[BM['joints'][next(b for b in BONES if b['name'] == n)[e]]].mean(0)
W0 = Jt('wrist.L'); mc = [Jt(f'finger{k}-1.L') for k in range(1, 6)]; z = mc[2] - W0; z /= np.linalg.norm(z); x = mc[4] - mc[1]; x -= z * (x @ z); x /= np.linalg.norm(x); y = np.cross(z, x); B = np.stack([x, y, z]); T_ = lambda p: (np.asarray(p) - W0) @ B.T   # x : vers l'auriculaire
P = T_(P); pouce = P[BM['joints'][next(b for b in BONES if b['name'] == 'finger1-3.L')['tail']]].mean(0); print('pouce', pouce.round(2))
if pouce[1] > .15: P[:, 1] *= -1; P[:, 0] *= 1; FL = True   # dos vers +y (le pouce est côté paume)
else: FL = False
J_ = lambda n, e='head': P[BM['joints'][next(b for b in BONES if b['name'] == n)[e]]].mean(0)
PAR = [b.get('parent', -1) if isinstance(b.get('parent', -1), int) else BI.get(b['parent'], -1) for b in BONES]
FLEX = dict(paume=[(.05, .10, .1), (-.12, .10, .10), (-.08, .12, .12), (-.02, .16, .14), (.06, .22, .18)], pince=[(-.05, .30, .35), (.62, .55, .30), (.72, .62, .35), (.95, .85, .5), (1.1, 1.0, .6)], vivante=[(0, 0, 0)] * 5, griffe=[(.1, .3, .3), (-.05, .55, .5), (.0, .6, .5), (.05, .65, .5), (.12, .7, .5)])[POSE]
M = [None] * len(BONES); R = {}
for k in range(1, 6):
    for j in range(1, 4):
        n = f'finger{k}-{j}.L'; d = J_(n, 'tail') - J_(n); d /= np.linalg.norm(d); ax = np.cross(d, [0, -1, 0]) if k > 1 else np.cross(d, [.75, -.35, .1]); R[n] = rot(ax, FLEX[k - 1][j - 1]) @ (rot([0, 1, 0], (k - 3) * .07 * (1 if POSE != 'pince' else .3)) if j == 1 and k > 1 else np.eye(3))
def get(i):
    if M[i] is None:
        A = get(PAR[i]) if PAR[i] is not None and PAR[i] >= 0 else np.eye(4); n = BONES[i]['name']
        if n in R: c = P[BM['joints'][BONES[i]['head']]].mean(0); Q = np.eye(4); Q[:3, :3] = R[n]; Q[:3, 3] = c - R[n] @ c; A = A @ Q
        M[i] = A
    return M[i]
T = np.stack([get(i) for i in range(len(BONES))]); S4 = np.einsum('vb,bij->vij', WD, T); P1 = np.einsum('vij,vj->vi', S4[:, :3, :3], P) + S4[:, :3, 3]
def Jp(n, e='head'): i = BI[n]; p = np.r_[J_(n, e), 1]; return (T[i] @ p)[:3]
S = Sculpt(); hb = [BI[b['name']] for b in BONES if b['name'].endswith('.L') and ('finger' in b['name'] or 'wrist' in b['name'] or 'metacarpal' in b['name'] or 'lowerarm' in b['name'])]; sel = (WD[:, hb].sum(1) > .6)[FV].all(1); f0 = FV[sel]; u, inv = np.unique(f0, return_inverse=True); v, f = subdiv(P1[u], inv.reshape(-1, 4), 4); n = vnorm(v, f); c0 = v.mean(0)
vol = np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum(); (f, n) = (f[:, ::-1], -n) if vol < 0 else (f, n)
ab = v[:, 2] < -.9; W_ = v * 3.0 + .35 * np.stack([fbm(v * 4 + k * 9, 4) for k in range(3)], 1); F1, F2, ID = worley(W_); zone = ss(perlin(v * 1.6 + [4.1, 1.7, .2]) + .10, .0, .3); fil = (1 - ss(F2 - F1, .004, .034)) * zone; cr = (1 - ss(F2 - F1, .02, .10)) * zone
S.add(v + n * (.008 * fil - .004 * cr + .0012 * fbm(v * 24, 2) + .003 * (ID - .5) * zone)[:, None], f, 'porcelaine', np.clip(fil * 1.4, 0, 1), np.clip(.62 - .3 * cr, 0, 1)); SF = Surface(v, f); print('main', len(v))
for k in range(1, 6):   # doigts : griffe, dé gravé, bagues articulées, arête d'or
    a, b, c, d = Jp(f'finger{k}-1.L'), Jp(f'finger{k}-2.L'), Jp(f'finger{k}-3.L'), Jp(f'finger{k}-3.L', 'tail'); up = lambda p, q: (lambda w: w / np.linalg.norm(w))(np.array([0, 1., 0]) - (q - p) * ((q - p)[1] / ((q - p) @ (q - p))))
    ray = lambda p, q: np.mean([np.linalg.norm(SF.ray(p, np.cross((q - p) / np.linalg.norm(q - p), rot(q - p, th) @ up(p, q)))[0] - p) if SF.ray(p, np.cross((q - p) / np.linalg.norm(q - p), rot(q - p, th) @ up(p, q)))[0] is not None else .075 for th in (0, 1.57, 3.14, 4.71)])
    t = (d - c) / np.linalg.norm(d - c); s0 = c + (d - c) * .42; r = min(ray(s0, d), .095) * 1.10; L = np.linalg.norm(d - s0) + .42; hu = up(c, d); q = np.linspace(0, 1, 60); Q = s0 + t * (q * L)[:, None] - hu * (.16 * q ** 2.4)[:, None]
    S.tube(Q, r * np.clip(1.05 - q ** 1.7, .015, 2) * (1 + .05 * np.sin(q * 60) * (q < .45)), 'or_', 36, strie=.02, ns=9, side=hu)
    for e in (.0, .10, .2): S.tube(s0 + t * e * .35 + r * 1.06 * (np.cos(np.linspace(0, 6.4, 50))[:, None] * hu + np.sin(np.linspace(0, 6.4, 50))[:, None] * np.cross(t, hu)), .011, 'or_', 10)
    S.gemme(s0 + hu * r * 1.02 + t * .10, hu, .034, 'rubis')
    for p, q_, w in ((b, c, .5), (a, b, .46), (a, b, .72)):
        m = p + (q_ - p) * w; tt = (q_ - p) / np.linalg.norm(q_ - p); h = up(p, q_); r = min(ray(m, q_), .11) * 1.06; th = np.linspace(0, 2 * np.pi, 70); C = m + r * (np.cos(th)[:, None] * h + np.sin(th)[:, None] * np.cross(tt, h)); S.tube(C, .013, 'or_', 14, strie=.2, ns=5, tw=40); S.tube(C + tt * .026, .006, 'or_', 8); S.tube(C - tt * .026, .006, 'or_', 8)
        for i in range(0, 69, 6): S.perle(C[i] + (C[i] - m) * .13, .009, 'or_', 8)
    if k in (2, 4): m = a + (b - a) * .46; S.gemme(m + up(a, b) * r * 1.2, up(a, b), .062, 'braise' if k == 2 else 'rubis')
    for e, rr in ((0, .010), (.020, .004), (-.020, .004)):   # nervure du dos de la main jusqu'à la première bague
        if k == 1: continue
        G = [];
        for t_ in np.linspace(.12, .92, 40): p = a * t_ + np.array([e * 2, 0, -.05]) * (1 - t_) + np.array([.03 * np.sin(9 * t_ + k), 0, 0]) + [e, 0, 0]; h, _ = SF.ray(p + [0, 2, 0], [0, -1, 0]); (G.append(h + [0, .004, 0]) if h is not None else None)
        if len(G) > 8: S.tube(np.array(G), rr, 'or_', 8)
for i in range(16):   # manchette : anneaux, pointes, chaînettes
    zc = -.30 - .115 * i; p = np.array([0, 0, zc]); R_ = [SF.ray(np.array([0, 0, zc]) + np.r_[np.cos(a), np.sin(a), 0] * 2, -np.r_[np.cos(a), np.sin(a), 0])[0] for a in np.linspace(0, 2 * np.pi, 60)]
    if any(q is None for q in R_): break
    R_ = np.array(R_); m = R_.mean(0); C = m + (R_ - m) * 1.10; S.tube(C, .045 if i % 3 == 0 else .030, 'or_' if i % 3 != 1 else 'obsidienne', 18, strie=.16, ns=5, tw=60)
    if i % 3 == 0:
        for j in range(0, 60, 4): d = (C[j] - m) / np.linalg.norm(C[j] - m); S.corne(C[j], d * .55 + [0, 0, -.8], .20, .026, 'or_', d * .25, n=18); S.perle(C[j] + d * .045, .020, 'rubis' if j % 8 else 'or_', 10)
v = np.concatenate(S.V); f = np.concatenate(S.F); print('total', len(v), v.min(0).round(2), v.max(0).round(2)); 
OSM = ['av2', 'main'] + [f'd{k}{j}' for k in range(1, 6) for j in range(1, 4)]; from scipy.spatial import cKDTree
def _os(n): return None if not n.endswith('.L') else f'd{n[6]}{n[8]}' if n.startswith('finger') else 'main' if n.startswith(('wrist', 'metacarpal')) else 'av2' if n.startswith('lowerarm') else None
WM = np.zeros((len(P), len(OSM))); [np.add.at(WM, (slice(None), OSM.index(_os(b['name']))), WD[:, i]) for i, b in enumerate(BONES) if _os(b['name'])]; ub = np.unique(FV[sel]); tr = cKDTree(P1[ub]); PO = []
for i, q in enumerate(S.V): di, ix = tr.query(q, k=4); w = 1 / (di + 1e-3); W_ = (WM[ub][ix] * w[..., None]).sum(1) / w.sum(1, keepdims=True); W_ = W_ if i == 0 else np.repeat(W_.mean(0, keepdims=True), len(q), 0); PO.append(W_ / (W_.sum(1, keepdims=True) + 1e-9))
JO = np.array([Jp('lowerarm01.L') if k == 'av2' else np.zeros(3) if k == 'main' else Jp(f'finger{k[1]}-{k[2]}.L') for k in OSM]); BO = np.array([Jp(f'finger{k}-3.L', 'tail') for k in range(1, 6)]); BB = B * [[1], [-1], [1]] if FL else B
np.savez(OUT, os=np.array(OSM), poids=np.concatenate(PO).astype('f4'), joints=JO, bouts=BO, repere=BB, v=v.astype('f4'), f=f.astype('i4'), g=np.concatenate(S.G).astype('f4'), c=np.concatenate(S.C).astype('f4'), m=np.concatenate(S.M).astype('i1'), uv=np.concatenate(S.U).astype('f4'), index=Jp('finger2-3.L', 'tail'), pouce=Jp('finger1-3.L', 'tail'), milieu=Jp('finger3-3.L', 'tail'))
