"""Contact main / arme en vue subjective, sur les vrais maillages : la paume est repoussée hors de l'arme et des pièces mobiles,
puis chaque doigt se referme jusqu'à toucher la surface (ou garde sa pose de route s'il ne tient rien)."""
import os, re, json, struct
import numpy as np, bpy
from scipy.ndimage import map_coordinates, distance_transform_edt, binary_closing, label
import rig as RG
from bl import OUT
from glb import Glb
from scipy.optimize import least_squares
from bras import rv
from fparticule import chaines, lit, OUV, SER, POUCE, DOIGTS
VS = np.linspace(-1, 1, 21); TOL = .0022; IGN = ('loin',)


class Arme:
    """maillages par pièce mobile, dans le repère de l'arme (pose de repos)"""
    def __init__(s, k, noms):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{OUT}/arme/{k}.glb'); bpy.context.view_layer.update(); lot = {}; s.b0 = {}; s.par = {}; propre = lambda o: re.sub(r'\.\d+$', '', o.name); F = np.diag([-1., -1., 1.])
        def piece(o):
            while o and propre(o) not in noms: o = o.parent
            return o
        for o in bpy.data.objects:
            n = propre(o); 
            if n in noms: s.b0[n] = F @ np.array(o.matrix_world.translation); q = piece(o.parent) if o.parent else None; s.par[n] = propre(q) if q else None
            if o.type != 'MESH': continue
            ch, p = [], o
            while p: ch.append(propre(p)); p = p.parent
            if any(c.startswith(IGN) for c in ch): continue
            me = o.data; V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); M = np.array(o.matrix_world); V = (V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]) @ F.T; me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); q = piece(o); lot.setdefault(propre(q) if q else None, []).append((V, T.reshape(-1, 3)))
        s.P = {}
        for n, L in lot.items():
            o, V, T = 0, [], []
            for v, t in L: V.append(v); T.append(t + o); o += len(v)
            s.P[n] = volume(np.concatenate(V), np.concatenate(T))

    def poses(s, Wp, Wr, parts):
        """pièce → (R, t) : point de repos → monde"""
        out = {None: (Wr, Wp)}
        def de(n):
            if n in out: return out[n]
            Rp, tp = de(s.par.get(n)); T, R = parts.get(n, (np.zeros(3), np.eye(3))); b = s.b0[n]; Q = (Rp @ R, tp + Rp @ (b + T - R @ b)); out[n] = Q; return Q
        return {n: de(n) for n in s.P}

    def profondeur(s, X, pos, loin=.030, dirs=True):
        """X (n, 3) monde → enfoncement (> 0 dans la matière, < 0 : distance) et direction de sortie"""
        D = np.full(len(X), -MARGE); N = np.zeros((len(X), 3))
        for n, (phi, o) in s.P.items():
            R, t = pos[n]; Y = ((X - t) @ R - o) / PAS; k = np.nonzero(((Y > 0) & (Y < np.array(phi.shape) - 1)).all(1))[0]
            if not len(k): continue
            e = lambda y: map_coordinates(phi, y.T, order=1, mode='nearest'); d = e(Y[k]); m = d > D[k]; D[k[m]] = d[m]
            if dirs:
                q = m & (d > -.002)
                if q.any(): y = Y[k[q]]; g = np.stack([e(y - a) - e(y + a) for a in np.eye(3) * 1.5], 1); N[k[q]] = (g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)) @ R.T
        return D, N


def manche(s, K, C, pos):
    """avant-bras (n images) → enfoncement de la manche dans l'arme, par point"""
    X = np.stack([K + (C - K) * f for f, _ in AV], 1); D = np.full(X.shape[:2], -MARGE)
    for n, (phi, o) in s.P.items():
        R, t = pos[n]; Y = (np.einsum('imk,ikj->imj', X - t[:, None], R) - o) / PAS; k = ((Y > 0) & (Y < np.array(phi.shape) - 1)).all(2)
        if k.any(): D[k] = np.maximum(D[k], map_coordinates(phi, Y[k].T, order=1, mode='nearest'))
    return D + np.array([q for _, q in AV])


AV = ((.30, .050), (.45, .049), (.60, .047), (.74, .044), (.86, .039))      # avant-bras (manche) : place le long de l'os, rayon
PAS, MARGE = .0025, .055
def volume(V, T):
    """maillage (même ouvert) → grille signée : profondeur sous la surface, négative dehors"""
    o = V.min(0) - MARGE; dim = np.ceil((V.max(0) + MARGE - o) / PAS).astype(int) + 1; S = np.zeros(dim, bool); A, B, C = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    m = np.ceil(np.maximum.reduce([np.linalg.norm(B - A, axis=1), np.linalg.norm(C - A, axis=1), np.linalg.norm(C - B, axis=1)]) / (PAS * .8)).astype(int).clip(1)
    for q in np.unique(m):
        k = m == q; u, v = [a.ravel() for a in np.meshgrid(np.arange(q + 1) / q, np.arange(q + 1) / q)]; w = u + v <= 1 + 1e-9; u, v = u[w][:, None, None], v[w][:, None, None]; P = (A[k] + (B[k] - A[k]) * u + (C[k] - A[k]) * v).reshape(-1, 3); i = np.round((P - o) / PAS).astype(int); S[i[:, 0], i[:, 1], i[:, 2]] = True
    F = binary_closing(S, iterations=2) | S; L, _ = label(~F); dedans = ~F & (L != L[0, 0, 0]); plein = dedans | S
    ext = distance_transform_edt(~plein) if not plein.all() else np.zeros(dim); ins = distance_transform_edt(~(S | (L == L[0, 0, 0])))
    return np.where(plein, ins, .5 - ext).astype(np.float32) * PAS, o


class Main:
    """points de la peau d'une main (repère du poignet au repos), pour chaque ouverture de doigt"""
    def __init__(s, g, sd, cle='fp_nox'):
        d = open(f'{OUT}/char/{cle}.glb', 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; G = Glb(); G.j = json.loads(d[20:20 + n]); G.b = bytearray(d[28 + n:]); at = G.j['meshes'][0]['primitives'][0]['attributes']; nj = {G.j['nodes'][q]['name']: i for i, q in enumerate(G.j['skins'][0]['joints'])}
        P = lit(G, at['POSITION']); Jo = lit(G, at['JOINTS_0']); We = lit(G, at['WEIGHTS_0']).astype(float) / 255; P = np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1); _, u = np.unique(np.round(P, 4), axis=0, return_index=True); P, Jo, We = P[u], Jo[u], We[u]; po = g.p0[RG.IX['hand_' + sd]]; w = lambda b: (We * (Jo == nj[b])).sum(1)
        def tri(k, m):                                              # échantillon régulier
            k = np.nonzero(k)[0]; q = [k[0]]; dd = np.linalg.norm(P[k] - P[k[0]], axis=1)
            while len(q) < min(m, len(k)): i = dd.argmax(); q.append(k[i]); dd = np.minimum(dd, np.linalg.norm(P[k] - P[k[i]], axis=1))
            return np.array(q)
        k = tri((w('hand_' + sd) > .55), 150); s.paume = P[k] - po; k = tri((w('tors2_' + sd) + w('poignet_' + sd) > .6), 60); s.poignet = P[k] - po
        base = (RG.OPEN, RG.OPENT) if sd == 'l' else (RG.GRIP, RG.GRIPT); Rb, Xb = chaines(g, sd, *base); Eo = chaines(g, sd, *OUV)[0]; Ef = chaines(g, sd, *(SER if sd == 'l' else (SER[0], POUCE)))[0]; s.doigt = []
        for f in DOIGTS:
            W = np.stack([w(f'{f}{j}_{sd}') for j in (1, 2, 3)], 1); k = tri(W.sum(1) > .5, 80); W = W[k]; X0 = P[k]; out = []
            for v in VS:
                E = Eo if v < 0 else Ef; D, X = [], []; Dp, Xp, Xbp = np.eye(3), po, po
                for i in range(3):
                    L = lambda R: R[f, i] @ Rb[f, i].T; L0 = lambda R: R[f, i - 1] @ Rb[f, i - 1].T if i else np.eye(3); q = RG.quat(L0(E).T @ L(E)); q = q if q[3] >= 0 else -q; a = 2 * np.arccos(min(1, q[3])); ax = q[:3] / (np.linalg.norm(q[:3]) + 1e-9)
                    x = Xp + Dp @ (Xb[f, i] - Xbp); Dp = Dp @ RG.rot(ax, np.degrees(a) * abs(v)); Xp, Xbp = x, Xb[f, i]; D.append(Dp); X.append(x)
                out.append(sum(W[:, i:i + 1] * ((X0 - Xb[f, i]) @ D[i].T + X[i]) for i in range(3)) + (1 - W.sum(1))[:, None] * X0 - po)
            s.doigt.append(np.array(out))


def lisse(a, s):
    r = max(1, int(np.ceil(3 * s))); w = np.exp(-(np.arange(-r, r + 1) / s) ** 2 / 2); w /= w.sum(); a = np.asarray(a, float); return np.apply_along_axis(lambda x: np.convolve(np.pad(x, r, mode='edge'), w, 'valid'), 0, a)


def cale(A, M, R, C, pivot, pos, x0, prec=None, n=10, fixe=False):
    """petite correction (déplacement 3, rotation 3) d'une main autour de sa prise : rien ne traverse, chaque doigt garde au moins une ouverture libre"""
    P = np.concatenate([M.paume[::2 if not fixe else 1], M.poignet[::3]]); V = VS[::2]; F = [f[::2, ::3] for f in M.doigt]
    prise = A.profondeur(P @ R.T + C, pos, dirs=False)[0].max() > -.012
    def res(x):
        Q = rv(x[3:]) @ R; c = pivot + x[:3] + Q @ (R.T @ (C - pivot)); r = [np.maximum(0, A.profondeur(P @ Q.T + c, pos, dirs=False)[0] - .001) / .003]
        X = np.concatenate([f.reshape(-1, 3) for f in F]); d = A.profondeur(X @ Q.T + c, pos, dirs=False)[0]; o = 0
        for f in F: q = d[o:o + f.shape[0] * f.shape[1]].reshape(f.shape[:2]); o += q.size; e = np.maximum(0, q - .001); r.append(e[(e ** 2).sum(1).argmin()] / .003)
        r += [x[:3] / .012 * .6, x[3:] / .20 * .6]
        if prise: r.append([max(0, -A.profondeur(P @ Q.T + c, pos, dirs=False)[0].max() - .001) / .003])
        if prec is not None: r.append((x - prec) / np.r_[[.006] * 3, [.10] * 3] * .7)
        return np.concatenate(r)
    r0 = res(np.zeros(6))
    if np.abs(r0[:len(P)]).max() == 0 and np.sum(r0[len(P):] ** 2) == (0 if prec is None else np.sum((prec / np.r_[[.006] * 3, [.10] * 3] * .7) ** 2)) and (prec is None or np.abs(prec).max() < 1e-4): return np.zeros(6)
    b = None
    for d in ([x0] + [np.r_[v, 0, 0, 0] for v in (.012 * np.array([(0, 0, -1), (0, 1, 0), (1, 0, 0), (-1, 0, 0), (0, 0, 1)]))] if fixe else [x0]):
        q = least_squares(res, d, x_scale=[.01] * 3 + [.15] * 3, diff_step=None, jac=lambda x: np.stack([(res(x + h) - res(x - h)) / (2 * np.abs(h).max()) for h in np.diag([.0012] * 3 + [.012] * 3)], 1), max_nfev=n * (3 if fixe else 1), bounds=([-.045] * 3 + [-.5] * 3, [.045] * 3 + [.5] * 3))
        if b is None or q.cost < b.cost: b = q
    return b.x


def ferme(A, M, R, C, pos, prises, plan):
    """une image : ouverture retenue pour chaque doigt ; prises : tient quelque chose ; plan : pose de route"""
    out, pire = [], []
    for j, F in enumerate(M.doigt):
        p = np.array([A.profondeur(F[a] @ R.T + C, pos, dirs=False)[0].max() for a in range(len(VS))]); ok = p < TOL
        if prises[j]:
            i0 = np.argmax(ok) if ok.any() else int(p.argmin()); i = i0
            while i + 1 < len(VS) and p[i + 1] < TOL: i += 1
            touche = p[i] > -.004 or (i + 1 < len(VS)); v = VS[i] if touche else .35
        else:
            c = np.where(ok, np.abs(VS - plan[j]), 9 + p * 100); i = int(c.argmin()); v = VS[i] if abs(VS[i] - plan[j]) > .06 else plan[j]
        out.append(float(v)); pire.append(float(np.interp(v, VS, p)))
    return out, pire
