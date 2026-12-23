"""articule les bras déjà cuits (fp_*.glb) : deux os de torsion dans l'avant-bras, un os souple au poignet, trois os par doigt.
Les poids des doigts sont repris du corps d'origine ; la forme au repos ne change pas.  usage : fparticule.py fp_nox … (une seule fois par fichier)"""
import sys, re, json, struct
from export_char import *
from scipy.spatial import cKDTree
DOIGTS = ('index', 'middle', 'ring', 'pinky', 'thumb'); Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]])
# ouverts : main qui s'approche ; serrés : objet mince tenu ; (les autres poses sont dans rig.py)
OUV = (dict(index=(4, 14, 8), middle=(8, 18, 10), ring=(12, 22, 12), pinky=(14, 26, 14)), ((-6, -6), (0, 4), (0, 6)))
SER = (dict(index=(60, 78, 42), middle=(66, 84, 46), ring=(70, 88, 46), pinky=(74, 88, 46)), ((26, 22), (0, 26), (0, 24)))
POUCE = ((66, -10), (0, -19), (0, -12))        # pouce droit posé le long de la poignée, côté gauche


def chaines(g, sd, curls, thumb):
    """rotations globales et positions des articulations d'une main pour une pose (mêmes règles que Rig.finger_pose)"""
    J = g.B.J; n = g.hand[sd]['n']; F = g.hand[sd]['F']; k = 1 if sd == 'l' else -1; R, X = {}, {}
    for f in DOIGTS:
        r, t = np.eye(3), np.zeros(3); ax = np.cross(RG.nz(np.array(J[f'{f}_03_{sd}'][0]) - np.array(J[f'{f}_01_{sd}'][0])), n)
        for i in range(3):
            h = np.array(J[f'{f}_0{i + 1}_{sd}'][0]); L = RG.rot(F[:, 0], thumb[i][0] * k) @ RG.rot(ax, thumb[i][1]) if f == 'thumb' else RG.rot(ax, curls[f][i])
            hp = r @ h + t; r = r @ L; t = hp - r @ h; R[f, i] = r; X[f, i] = hp
    return R, X


ACC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}; TYP = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
def lit(G, i):
    a = G.j['accessors'][i]; v = G.j['bufferViews'][a['bufferView']]; n = ACC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(bytes(G.b), TYP[a['componentType']], a['count'] * n, o).reshape(-1, n).copy()


if __name__ == '__main__':
    for key in sys.argv[1:]:
        base = re.match(r'fp_([a-zA-Z]+)', key).group(1); p = f'{OUT}/char/{key}.glb'; d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; G = Glb(); G.j = json.loads(d[20:20 + n]); G.b = bytearray(d[28 + n:]); J = G.j
        if any(q.get('name') == 'poignet_l' for q in J['nodes']): print(key, 'déjà articulé'); continue
        B = Body(**SPEC[base][1]); g = RG.Rig(B); nm, WB = B.weights(); sk = J['skins'][0]; noms = [J['nodes'][i]['name'] for i in sk['joints']]; ibm = lit(G, sk['inverseBindMatrices']); racine = next(i for i, q in enumerate(J['nodes']) if q.get('name') == 'fp')
        nj = {b: i for i, b in enumerate(noms)}; add = []
        def os_(nom, X, parent, Xp=None, extras=None):
            q = dict(name=nom, translation=yup(X - (Xp if Xp is not None else 0)).tolist()); extras and q.update(extras=extras); J['nodes'].append(q); i = len(J['nodes']) - 1; J['nodes'][parent].setdefault('children', []).append(i); sk['joints'].append(i); m = np.eye(4, dtype=np.float32); m[3, :3] = -yup(X); add.append(m.ravel()); nj[nom] = len(sk['joints']) - 1; return i
        q4 = lambda R: [round(float(x), 5) for x in RG.quat(Cm @ R @ Cm.T)]; corps = {}
        for sd in 'lr':
            el, po = g.p0[RG.IX['lowerarm_' + sd]], g.p0[RG.IX['hand_' + sd]]; l0 = RG.nz(po - el); os_('tors1_' + sd, el, racine); os_('tors2_' + sd, el, racine); os_('poignet_' + sd, po, racine, extras=dict(axe=[round(float(x), 5) for x in yup(l0)]))
            Rb, Xb = chaines(g, sd, *((RG.OPEN, RG.OPENT) if sd == 'l' else (RG.GRIP, RG.GRIPT))); Po = {n_: chaines(g, sd, *q)[0] for n_, q in (('o', OUV), ('f', SER if sd == 'l' else (SER[0], POUCE)))}; main = next(i for i, q in enumerate(J['nodes']) if q.get('name') == 'hand_' + sd)
            for f in DOIGTS:
                par, Xp = main, po
                for i in range(3):
                    ex = {}
                    for n_, Rp in Po.items():
                        D = Rp[f, i] @ Rb[f, i].T; D0 = Rp[f, i - 1] @ Rb[f, i - 1].T if i else np.eye(3); ex[n_] = q4(D0.T @ D)
                    par = os_(f'{f}{i + 1}_{sd}', Xb[f, i], par, Xp, ex); Xp = Xb[f, i]
            k = B.V[:, 0] * (1 if sd == 'l' else -1) > 0; us = np.isin(np.arange(len(B.V)), np.unique([v for q in B.faces('body') for v in B.F[q]])) & k & (WB[:, [nm.index(f'{f}_0{i}_{sd}') for f in DOIGTS for i in (1, 2, 3)] + [nm.index('hand_' + sd)]].sum(1) > .5)
            V = g.finger_pose(B.V, nm, WB, sd, *((RG.OPEN, RG.OPENT) if sd == 'l' else (RG.GRIP, RG.GRIPT)))[us]; Fo = np.zeros_like(B.V)
            Vp = B.V.copy(); Vp[us] = V
            for q in B.faces('body'):
                a = B.F[q]; nn = np.cross(Vp[a[2]] - Vp[a[0]], Vp[a[3 if len(a) > 3 else 1]] - Vp[a[1]]); Fo[a] += nn
            Fo /= np.linalg.norm(Fo, axis=1, keepdims=True) + 1e-12; W = WB[us][:, [nm.index(f'{f}_0{i}_{sd}') for f in DOIGTS for i in (1, 2, 3)]]; corps[sd] = (cKDTree(np.c_[V, Fo[us] * .009]), W)
        for pr in J['meshes'][0]['primitives']:
            at = pr['attributes']; P = lit(G, at['POSITION']); N = lit(G, at['NORMAL']); Jo = lit(G, at['JOINTS_0']); We = lit(G, at['WEIGHTS_0']).astype(float); We /= We.sum(1, keepdims=True) + 1e-9; Pz = np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1); Nz = np.stack([-N[:, 0], N[:, 2], N[:, 1]], 1); M = np.zeros((len(P), len(sk['joints'])))
            for c in range(4): np.add.at(M, (np.arange(len(P)), Jo[:, c]), We[:, c])
            for sd in 'lr':
                el, po = g.p0[RG.IX['lowerarm_' + sd]], g.p0[RG.IX['hand_' + sd]]; l0 = RG.nz(po - el); L = np.linalg.norm(po - el); lo, ha = nj['lowerarm_' + sd], nj['hand_' + sd]; tot = M[:, lo] + M[:, ha]; s = (Pz - el) @ l0; u = s / L
                T = np.interp(u, [.08, .92], [0, 2]); h = np.clip((s - L + .034) / .068, 0, 1); h = h * h * (3 - 2 * h)                          # torsion répartie, puis poignet arrondi sur 7 cm
                wl, w1, w2 = np.clip(1 - T, 0, 1), 1 - np.abs(T - 1), np.clip(T - 1, 0, 1); a, b, c = np.clip(1 - 2 * h, 0, 1), 1 - np.abs(2 * h - 1), np.clip(2 * h - 1, 0, 1); up = M[:, nj['upperarm_' + sd]]
                M[:, lo] = tot * a * wl; M[:, nj['tors1_' + sd]] = tot * a * w1; M[:, nj['tors2_' + sd]] = tot * a * w2; M[:, nj['poignet_' + sd]] = tot * b; M[:, ha] = tot * c
                k = np.where(M[:, ha] > .01)[0]
                if len(k):
                    tr, W = corps[sd]; ds, ix = tr.query(np.c_[Pz[k], Nz[k] * .009], k=4); w = 1 / (ds + 5e-4) ** 2; w /= w.sum(1, keepdims=True); Wf = (W[ix] * w[..., None]).sum(1); Wf[ds[:, 0] > .02] = 0; mh = M[k, ha].copy(); col = [nj[f'{f}{i}_{sd}'] for f in DOIGTS for i in (1, 2, 3)]; M[k, ha] = mh * (1 - Wf.sum(1)); M[k[:, None], np.array(col)[None]] = mh[:, None] * Wf
                    print(key, sd, len(k), 'sommets de main, écart médian %.4f max %.4f' % (np.median(ds[:, 0]), ds[:, 0].max()))
            j8, w8 = four(M); at['JOINTS_0'] = G.acc(j8, 34962); at['WEIGHTS_0'] = G.acc(w8, 34962, norm=True)
        sk['inverseBindMatrices'] = G.acc(np.r_[ibm, np.array(add)].astype(np.float32)); J['animations'] = J.get('animations', []); G.save(p); print(key, 'ok', len(sk['joints']), 'os')
