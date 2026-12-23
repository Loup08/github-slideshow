"""Les bras face à la table : mesure ce qui passe sous le relief relevé par collision_releve.py.
python collision.py <sculptures> <dossier> mesure plan ... : enfoncement par image et par bras (décimètres du corps)"""
import sys, os, pickle, copy, time, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import perso; from perso import Vivant, OI, nz, rot
from scipy.spatial import cKDTree
PARTS = ('bras', 'av1', 'av2', 'main'); FICH = {}
class Bras:   # un personnage réduit à quelques milliers de points de ses bras
    def __init__(s, f, n=1500):
        V = Vivant(f); s.V = V; dom = V.wi[np.arange(len(V.v)), V.ww.argmax(1)]; r = np.random.default_rng(1); K, C = [], []; s.V0 = V.v
        for c in 'LR':
            for k, q in [('bras', n // 5), ('av1', n // 5), ('av2', n // 4), ('main', n // 5)] + [(f'd{i}{j}', n // 60) for i in range(1, 6) for j in (1, 2, 3)]:
                i = np.flatnonzero(dom == OI[f'{k}.{c}']); i = r.choice(i, min(q, len(i)), False); K.append(i); C += [(c, k)] * len(i)
        t = np.flatnonzero(np.isin(dom, [OI['buste'], OI['bas'], OI['clav.L'], OI['clav.R'], OI['cou']]) & (V.v[:, 1] > 2.2) & (V.v[:, 1] < (7.4 if 'geante' in f else 6.3)) & (np.abs(V.v[:, 0]) < (4.5 if 'geante' in f else 2.2))); t = r.choice(t, min(30000, len(t)), False); s.tronc = V.v[t]
        K = np.concatenate(K); s.C = np.array([c[0] for c in C]); s.K = np.array([c[1] for c in C]); V.v = V.v[K]; V.wi = V.wi[K]; V.ww = V.ww[K]; V.su = V.sk = V.de = np.zeros(0, int); V.a = V.b = 0; V.CIL = []
    def pts(s, k): return s.V.pose(**{a: b for a, b in k.items() if a not in ('e', 'regard')})
class Relief:
    def __init__(s, d): H = np.where(np.isfinite(d['H']), d['H'], -99.); s.H, s.x0, s.z0, s.p = H, d['X'][0], d['Z'][0], d['X'][1] - d['X'][0]
    def __call__(s, p):   # hauteur libre sous chaque point (négative : enfoncé)
        i = np.round((p[:, 0] - s.x0) / s.p).astype(int); j = np.round((p[:, 2] - s.z0) / s.p).astype(int); ok = (i >= 0) & (j >= 0) & (i < s.H.shape[0]) & (j < s.H.shape[1]); h = np.full(len(p), 99.); h[ok] = p[ok, 1] - s.H[i[ok], j[ok]]; return h
def vers(q, m, p):   # repère du corps de q -> repère du corps de m
    c, s = np.cos(q['ang']), np.sin(q['ang']); p = p * q['ech']; w = q['loc'] + np.stack([c * p[:, 0] + s * p[:, 2], s * p[:, 0] - c * p[:, 2], p[:, 1]], 1) - m['loc']; c, s = np.cos(m['ang']), np.sin(m['ang']); return np.stack([c * w[:, 0] + s * w[:, 1], w[:, 2], s * w[:, 0] - c * w[:, 1]], 1) / m['ech']
def corrige(V, c, m, b):   # b : inclinaison de la main, repli des trois derniers doigts, levée, angle du coude (0 : vers le bas, pi/2 : vers l'extérieur)
    f = m.get('f', 'repos'); f = np.asarray(perso.FLEX[f] if isinstance(f, str) else f, float); G = V.doigts(c, f, m.get('e', 0.)); t = (V.bout(c, f, 1, m.get('e', 0.), G) + V.bout(c, f, 2, m.get('e', 0.), G)) / 2; F = V.repere(c, m['z'], m['y']); g = np.asarray(m['p'], float) + t @ F   # le point tenu ne bouge pas
    z = np.cos(b[0]) * F[2] - np.sin(b[0]) * F[1]; y = np.cos(b[0]) * F[1] + np.sin(b[0]) * F[2]; f = f.copy(); f[2:] += b[1] * np.array([.55, .60, .30]); return {**m, 'p': g - t @ V.repere(c, z, y) + [0, 0. if 'leve' in m else b[2], 0], 'z': z, 'y': y, 'f': f, **({'psi': b[3]} if np.isfinite(b[3]) else {})}
def bras(SC, n): FICH[n] = FICH.get(n) or Bras(os.path.join(SC, n + '.npz')); return FICH[n]
AL, KA, LE, PS = np.linspace(0, 1.05, 6), np.array([0., .7]), np.array([0., .12, .25, .45, .7, 1.0, 1.3]), np.radians(np.arange(5, 146, 14))
ET = np.array(np.meshgrid(AL, KA, LE, PS, indexing='ij')).reshape(4, -1).T
def avec(V, c, m, b): return corrige(V, c, {**m, 'p': np.asarray(m['p'], float) + [0, b[2], 0]} if 'leve' in m else m, b)
def dans_tronc(B, p):   # profondeur dans le buste : rayon du tronc par hauteur et par direction
    if not hasattr(B, 'tr'):
        q = B.tronc; h = np.clip(((q[:, 1] - 2.2) / .25).astype(int), 0, 23); a = ((np.arctan2(q[:, 0], q[:, 2] - .1) + np.pi) / (2 * np.pi) * 36).astype(int) % 36; B.tr = np.zeros((24, 36)); np.maximum.at(B.tr, (h, a), np.hypot(q[:, 0], q[:, 2] - .1) * (h < 23)); X_ = B.V.d['extra']; [np.maximum.at(B.tr, (np.clip(((X_[:, 1] + e - 2.2) / .25).astype(int), 0, 23), ((np.arctan2(X_[:, 0], X_[:, 2] - .1) + np.pi) / (2 * np.pi) * 36).astype(int) % 36), np.hypot(X_[:, 0], X_[:, 2] - .1) + .3) for e in (-.2, 0, .2)] if len(X_) else None
    M = B.V.M['buste']; q = (p - M[:3, 3]) @ M[:3, :3]; h = ((q[:, 1] - 2.2) / .25).astype(int); a = ((np.arctan2(q[:, 0], q[:, 2] - .1) + np.pi) / (2 * np.pi) * 36).astype(int) % 36; ok = (h >= 0) & (h < 23); return np.where(ok, B.tr[np.clip(h, 0, 23), a] - np.hypot(q[:, 0], q[:, 2] - .1), -9.)
def coude0(V, c):
    M = V.M; sg = 1 if c == 'L' else -1; ap = lambda k, j: M[k + '.' + c][:3, :3] @ V.jo[j + '.' + c] + M[k + '.' + c][:3, 3]; S1, E, W = ap('clav', 'bras'), ap('av1', 'av1'), V.poignet[c][0]; u = nz(W - S1); a = nz(np.array([0, -1., 0]) + u * u[1]); e = E - S1; return np.arctan2(sg * (e @ np.cross(u, a)), e @ a), nz(W - E)
MARGE = .035
def cout(B, R, q, mt, c, m, b, ps0, k):   # peine d'un réglage, enfoncement restant
    p = B.pts({**k, 'mains': {c: avec(B.V, c, m, b)}}); s = B.C == c; h = -R(vers(q, mt, p[s])) + MARGE; d = np.char.startswith(B.K[s], 'd'); h = np.where(d, h - MARGE, h); e = max(0, h.max()); t = max(0., dans_tronc(B, p[s & ~np.isin(B.K, ('bras',))]).max()) if q is mt else 0.
    z = np.cos(b[0]) * nz(m['z']) - np.sin(b[0]) * np.array([0, 1., 0]); pl = np.arccos(np.clip(nz(z) @ coude0(B.V, c)[1], -1, 1)); return 600 * e * e + 30 * e + 25 * t * t + .5 * b[0] ** 2 + .15 * b[1] ** 2 + (5. if 'leve' in m else .8) * b[2] ** 2 + .25 * (b[3] - ps0) ** 2 + 6 * max(0, pl - .95) ** 2, e, t
def resout(SC, d, n, c, pas=4):
    B = bras(SC, n); R = Relief(d); N_ = len(d['L']); K = sorted({*range(0, N_, pas), N_ - 1}); T = []; P0 = []
    for i in K:
        q, mt = d['L'][i][n], d['L'][i][d['maitre']]; k = {a: b for a, b in q['k'].items() if a not in ('e', 'regard')}; m = k['mains'][c]; B.pts(k); ps0 = coude0(B.V, c)[0]; P0.append(ps0); T.append([cout(B, R, q, mt, c, m, b, ps0, k)[0] for b in ET])
    D = ET[:, None] - ET[None]; W = 3 * D[..., 0] ** 2 + .5 * D[..., 1] ** 2 + 14 * D[..., 2] ** 2 + 3 * D[..., 3] ** 2; C = np.array(T[0]); ar = []   # chemin le plus doux
    for t in T[1:]: q = C[:, None] + W; j = q.argmin(0); ar.append(j); C = q[j, np.arange(len(ET))] + t
    j = [int(C.argmin())]; [j.append(int(a[j[-1]])) for a in ar[::-1]]; X = ET[j[::-1]]; from scipy.ndimage import gaussian_filter1d, maximum_filter1d
    b0 = np.stack([np.interp(np.arange(N_), K, X[:, a]) for a in range(4)], 1); b = gaussian_filter1d(b0, 2.6, axis=0, mode='nearest'); reste = []
    for tour in range(4):   # vérifie chaque image ; là où il reste un contact, lève un peu plus, en douceur
        r = []; aj = np.zeros(N_)
        for i in range(N_):
            q, mt = d['L'][i][n], d['L'][i][d['maitre']]; k = {a: v for a, v in q['k'].items() if a not in ('e', 'regard')}; _, e, tr = cout(B, R, q, mt, c, k['mains'][c], b[i], P0[0], k); r.append((e, tr)); aj[i] = e
        reste.append(max(x[0] for x in r))
        if reste[-1] < .02 or tour == 3: break
        up = gaussian_filter1d(maximum_filter1d(aj, 9), 2.2, mode='nearest'); b[:, 2] += up * 1.0
    return b, np.array(r), reste
if __name__ == '__main__':
    SC, DO, quoi = sys.argv[1:4]
    if quoi == 'resout':   # collision.py <sculptures> <dossier> resout plan perso main
        P, n, c = sys.argv[4:7]; T0 = time.time(); d = pickle.load(open(f'{DO}/{P}.pkl', 'rb')); b, r, re = resout(SC, d, n, c, int(sys.argv[7]) if len(sys.argv) > 7 else 4); np.save(f'{DO}/b_{P}_{n}_{c}.npy', b.astype('f4')); print(P, n, c, 'reste table', np.round(re, 3), 'buste', r[:, 1].max().round(2), 'levée max', b[:, 2].max().round(2), 'inclinaison', b[:, 0].min().round(2), b[:, 0].max().round(2), 'coude', np.degrees(b[:, 3]).min().round(), np.degrees(b[:, 3]).max().round(), round(time.time() - T0), 's', flush=True)
    if quoi == 'leve':   # garde le coude écrit à la main, ne lève que la main : collision.py ... leve plan perso main
        from scipy.ndimage import gaussian_filter1d, maximum_filter1d
        P, n, c = sys.argv[4:7]; d = pickle.load(open(f'{DO}/{P}.pkl', 'rb')); B = bras(SC, n); R = Relief(d); N_ = len(d['L']); b = np.zeros((N_, 4)); b[:, 3] = np.nan
        for tour in range(6):
            r = np.array([cout(B, R, d['L'][i][n], d['L'][i][d['maitre']], c, d['L'][i][n]['k']['mains'][c], b[i], 0., {a: v for a, v in d['L'][i][n]['k'].items() if a not in ('e', 'regard')})[1:] for i in range(N_)]); print(P, n, c, 'reste table', r[:, 0].max().round(3), 'buste', r[:, 1].max().round(2), 'levée', b[:, 2].max().round(2), flush=True)
            if r[:, 0].max() < .02: break
            b[:, 2] += gaussian_filter1d(maximum_filter1d(r[:, 0], 11), 2.6, mode='nearest')
        np.save(f'{DO}/b_{P}_{n}_{c}.npy', b.astype('f4'))
    if quoi == 'range': np.savez(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bras.npz'), **{f[2:-4].replace('_', '/'): np.load(f'{DO}/{f}') for f in sorted(os.listdir(DO)) if f.startswith('b_')})
    if quoi == 'mesure':
        for P in sys.argv[4:]:
            d = pickle.load(open(f'{DO}/{P}.pkl', 'rb')); R = Relief(d); T = {}; pas = 3
            for i in range(0, len(d['L']), pas):
                for n, q in d['L'][i].items():
                    B = bras(SC, n); h = R(vers(q, d['L'][i][d['maitre']], B.pts(q['k'])))
                    for c in 'LR':
                        for k, g in (('coude', ('bras', 'av1')), ('poignet', ('av2',)), ('main', ('main',)), ('doigts', None)): m = (B.C == c) & (np.isin(B.K, g) if g else np.char.startswith(B.K, 'd')); T.setdefault((n, c, k), []).append(-h[m].min())
            print('==', P)
            for (n, c, k), v in T.items():
                v = np.array(v)
                if v.max() > .03: print(f'  {n:8s} {c} {k:8s} images touchées {100 * (v > .03).mean():3.0f} %  pire {v.max():.2f} à {pas * int(v.argmax())}')
