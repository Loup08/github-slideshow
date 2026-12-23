"""DOUBLE JEU — le blessé qui a perdu un bras : il recule sous le choc, hurle, serre le moignon de l'autre main, vacille et faiblit.
Haut du corps seulement (les jambes gardent leur marche).  Ajoute blesse_l / blesse_r à assets/morts.bin   usage : blesse.py [vue]"""
import sys
from morts import *

DUR = 3.4
def cles(c):
    """c : côté perdu ; tout est écrit pour le bras gauche (+x), l'autre est son miroir"""
    k = 1 if c == 'l' else -1; o = 'r' if c == 'l' else 'l'; e = lambda f, y=0, r=0: (f, y * k, r * k)
    def pose(bas, tete, moi, serre=None, cou=(0, 0, 0), libre=None, tr=0.):
        d = {'pelvis': (2, 0, 0), 'spine_01': e(bas[0] * .32, bas[1] * .3, bas[2] * .32), 'spine_02': e(bas[0] * .36, bas[1] * .35, bas[2] * .36), 'spine_03': e(bas[0] * .32, bas[1] * .35, bas[2] * .32), 'neck_01': e(*[x * .45 for x in tete]), 'head': e(*[x * .55 for x in tete]), f'upperarm_{c}': e(*moi), f'lowerarm_{c}': e(30, 0, 0)}
        if libre: d[f'upperarm_{o}'], d[f'lowerarm_{o}'] = e(*libre[0]), e(*libre[1])
        if serre is not None:                                             # la main empoigne le moignon par-devant, le pouce dessus
            q, s = serre; d['mains'] = {o: ('upperarm_' + c, np.array([.090 * k, -.075 - .10 * (1 - s), -.050 + .015 * q]) * (1, 1, 1), (.72 * k, -.30, .10), (-.12 * k, -.15, 1), (-.75 * k, -.35, -.62))}
        return d
    K = [(0, pose((2, 8, 0), (0, 4, 0), (34, -10, 26), libre=((38, 0, -28), (62, 0, 0)))),
         (.09, pose((-16, 40, 6), (24, -10, 8), (6, -20, 62), libre=((20, 0, -44), (44, 0, 0)))),        # le coup fait pivoter l'épaule
         (.34, pose((-10, 26, 10), (-26, 14, 6), (4, -10, 50), (0, .15))),
         (.52, pose((4, 10, 12), (-34, 6, 10), (16, 0, 44), (0, 1)))]                                     # tête en arrière, il hurle
    for i, (t, b, h, q) in enumerate(((.78, 14, -26, .3), (1.02, 24, 2, 0), (1.26, 34, 14, .4), (1.55, 30, 20, 0), (1.85, 40, 6, .4), (2.12, 34, -14, 0), (2.42, 42, 18, .3), (2.75, 48, 26, 0), (3.08, 46, 32, .2), (DUR, 54, 36, 0))):
        s = 1 if i % 2 else -1; K.append((t, pose((b, 12 - 5 * s, 12 + 4 * s), (h, (34 if h > 0 else 8) + 3 * s, 8 - 4 * s), (16 + 5 * s, 0, 46 + 5 * s), (q, 1))))
    return K


def cuit(D, c):
    K = cles(c); P = [D.pose(d) for _, d in K]; T = np.array([t for t, _ in K]); n = int(DUR * FO) + 1; LQ = np.array([[quat(p.R[PAR[i]].T @ p.R[i]) for i in range(1, len(BONES))] for p in P])
    for f in range(1, len(LQ)): m = (LQ[f] * LQ[f - 1]).sum(1) < 0; LQ[f][m] *= -1
    ts = np.arange(n) / FO; Q = np.zeros((n, len(BONES) - 1, 4)); r = np.random.default_rng(5)
    dT = np.diff(T); S = np.diff(LQ, axis=0) / dT[:, None, None]; M = np.zeros_like(LQ); M[1:-1] = (S[:-1] * dT[1:, None, None] + S[1:] * dT[:-1, None, None]) / (dT[1:] + dT[:-1])[:, None, None] * .85   # courbe continue entre les poses
    for f, t in enumerate(ts):
        i = min(len(T) - 2, max(0, np.searchsorted(T, t, 'right') - 1)); h = T[i + 1] - T[i]; u = (t - T[i]) / h; Q[f] = (2 * u**3 - 3 * u**2 + 1) * LQ[i] + (u**3 - 2 * u**2 + u) * h * M[i] + (-2 * u**3 + 3 * u**2) * LQ[i + 1] + (u**3 - u**2) * h * M[i + 1]
    Q /= np.linalg.norm(Q, axis=2, keepdims=True); tr = np.clip((ts - .3) / .3, 0, 1)                      # tremblement de douleur
    for b, a in (('spine_03', .010), ('head', .016), ('neck_01', .008)):
        i = IX[b] - 1
        for f in range(n): v = a * tr[f] * np.array([math.sin(ts[f] * 61 + i), .6 * math.sin(ts[f] * 47 + 2 * i), .6 * math.sin(ts[f] * 53)]); Q[f, i] = quat(unq(Q[f, i]) @ unq(np.r_[v, 1.] / np.linalg.norm(np.r_[v, 1.])))
    H = np.repeat((D.g.p0[1] + [0, 0, -.05])[None], n, 0); return Q, H


def ajoute():
    D = Poupee(); z = gzip.decompress(open(OUT + '/morts.bin', 'rb').read()); n = struct.unpack('<I', z[:4])[0]; J = json.loads(z[4:4 + n]); b = z[4 + n:]; old = J['clips']; nb = bytearray(); C = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]]); no = len(J['os'])
    J['clips'] = {}
    for k, c in old.items():
        if k.startswith('blesse'): continue
        m = c['n'] * (no * 4 + 3) * 2; J['clips'][k] = {**c, 'o': len(nb)}; nb += b[c['o']:c['o'] + m]
    for c in 'lr':
        Q, H = cuit(D, c); q = np.stack([-Q[..., 0], Q[..., 2], Q[..., 1], Q[..., 3]], -1); J['clips']['blesse_' + c] = dict(n=len(Q), o=len(nb), fin=[0, 0, 0], pts=[]); nb += np.round(q * 32767).astype('<i2').tobytes() + np.round((H @ C.T) * 4096).astype('<i2').tobytes()
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); z = gzip.compress(struct.pack('<I', len(j)) + j + bytes(nb), 9, mtime=0); open(OUT + '/morts.bin', 'wb').write(z); print('morts.bin', len(z) // 1024, 'ko', list(J['clips']))


def vue():
    from export_char import skin_np
    from hard import smart
    reset(); D = Poupee(); studio(); m = smart('peau', 0x9aa4b4, rough=.6); L = [0, 3, 10, 16, 24, 38, 56, 84]
    for j, c in enumerate('lr'):
        Q, H = cuit(D, c)
        for i, f in enumerate(L):
            P = D.g.pose(); P.t = H[f] - D.g.p0[1]; [P.loc(BONES[a], unq(Q[f][a - 1])) for a in range(1, len(BONES))]; P.fk(); V = skin_np(D.P, D.W, _fige(P), D.g); V = V + [i * .85 - 3, 0, 1.05 * (1 - j) - .0]
            cache = D.W[:, [IX['lowerarm_' + c], IX['hand_' + c]]].sum(1) > .5; F = [t for t in D.T.tolist() if not cache[t].any() and V[t][:, 2].min() > .75 + 1.05 * (1 - j)]; mesh_obj(f'p{j}{i}', V.tolist(), F, [m])
    for l in bpy.data.lights: l.energy *= 2.5
    shot(SCR + '/blesse.png', (0, -9, 1.9), (0, 0, 1.86), lens=44, res=(1700, 620), samples=8)


from morts import _fige
if __name__ == '__main__': (vue if 'vue' in sys.argv else ajoute)()
