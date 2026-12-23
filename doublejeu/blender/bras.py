"""Anatomie des bras en vue subjective : l'épaule, le coude et la main se placent ensemble pour que le poignet reste dans ses
limites réelles (flexion ≈ 60°, inclinaison ≈ 25°, torsion portée par l'avant-bras). La paume, elle, reste exactement sur la prise.
Tout le geste est résolu d'un bloc (moindres carrés, continuité comprise). Sert aussi à calculer l'ouverture des doigts."""
import numpy as np
from scipy.optimize import least_squares
from scipy.sparse import lil_matrix
from rig import nz, frame, IX, FW

CAM = np.array([.20, .42, .20]); EPAULE = dict(r=CAM + [-.20, .02, -.24], l=CAM + [.17, .02, -.24]); POLE = dict(r=nz([-.55, .2, -1]), l=nz([.75, .15, -1])); NV = 9
un = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12); dot = lambda a, b: (a * b).sum(-1)
SOUPLE, DUR = dict(flex=30, dev=13, tors=62), dict(flex=62, dev=27, tors=95)


def rv(w):
    """vecteurs rotation (…, 3) → matrices"""
    a = np.linalg.norm(w, axis=-1)[..., None, None]; k = w / (a[..., 0] + 1e-12); K = np.zeros(w.shape[:-1] + (3, 3)); K[..., 0, 1], K[..., 0, 2], K[..., 1, 0], K[..., 1, 2], K[..., 2, 0], K[..., 2, 1] = -k[..., 2], k[..., 1], k[..., 2], -k[..., 0], -k[..., 1], k[..., 0]
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def qm(M):
    """matrices → quaternions (x, y, z, w), w ≥ 0"""
    t = lambda i, j: M[..., i, j]; w = np.sqrt(np.maximum(1e-12, 1 + t(0, 0) + t(1, 1) + t(2, 2))) / 2; S = np.stack([1 + t(0, 0) - t(1, 1) - t(2, 2), 1 - t(0, 0) + t(1, 1) - t(2, 2), 1 - t(0, 0) - t(1, 1) + t(2, 2)], -1); a = np.sqrt(np.maximum(0, S)) / 2
    q = np.stack([np.copysign(a[..., 0], t(2, 1) - t(1, 2)), np.copysign(a[..., 1], t(0, 2) - t(2, 0)), np.copysign(a[..., 2], t(1, 0) - t(0, 1)), w], -1); return un(q)


def rq(ax, a):
    return rv(ax * a[..., None])


def fr(d, s):
    d = un(d); s = un(s - d * dot(s, d)[..., None]); return np.stack([d, s, np.cross(d, s)], -1)


class Bras:
    def __init__(s, g, sd, A=None, tors=None, raide=1, obst=None):
        s.raide = raide; s.obst = obst; s.A0 = EPAULE[sd] if A is None else np.asarray(A); s.corps = A is not None; s.tronc = tors; p = lambda b: g.p0[IX[b + '_' + sd]]; s.sd = sd; s.L1 = np.linalg.norm(p('lowerarm') - p('upperarm')); s.L2 = np.linalg.norm(p('hand') - p('lowerarm')); s.u0 = nz(p('lowerarm') - p('upperarm')); s.l0 = nz(p('hand') - p('lowerarm')); s.h = g.hand[sd]; s.F = s.h['F']; s.Fu = frame(s.u0, np.cross(s.u0, FW)).T; s.Fl = frame(s.l0, np.cross(s.l0, FW)).T

    def membre(s, x, Rh, c):
        """x : (épaule 3, pôle 3, correction de la main 3) → tous les repères"""
        x = x.reshape(-1, NV); R = rv(x[:, 6:]) @ Rh; C = c - R @ s.h['c']; A = s.A0 + x[:, :3]; D = C - A; d = np.linalg.norm(D, axis=1); e = D / d[:, None]; mx = (s.L1 + s.L2) * .985; tr = np.maximum(0, d - mx); A = A + e * tr[:, None] * (not s.corps); d = np.maximum(d - tr, abs(s.L1 - s.L2) * 1.05)
        po = POLE[s.sd] + x[:, 3:6]; pp = un(po - e * dot(po, e)[:, None]); ca = np.clip((s.L1 ** 2 + d * d - s.L2 ** 2) / (2 * s.L1 * d), -1, 1); K = A + e * (s.L1 * ca)[:, None] + pp * (s.L1 * np.sqrt(np.maximum(0, 1 - ca * ca)))[:, None]
        u, l = un(K - A), un(C - K); ax = un(np.cross(u, -pp)); Ru = fr(u, ax) @ s.Fu; Rl = fr(l, ax) @ s.Fl
        B = np.swapaxes(Rl, 1, 2) @ R; q = qm(B); a = 2 * np.arctan2(q[:, :3] @ s.l0, q[:, 3]); a = (a + np.pi) % (2 * np.pi) - np.pi; Sw = np.swapaxes(rq(np.broadcast_to(s.l0, (len(a), 3)), a), 1, 2) @ B; qs = qm(Sw); v = qs[:, :3]; n = np.linalg.norm(v, axis=1); w = v * (2 * np.arctan2(n, qs[:, 3]) / (n + 1e-9))[:, None]
        return dict(R=R, C=C, A=A, K=K, u=u, l=l, Ru=Ru, Rl=Rl, tors=np.degrees(a), flex=np.degrees(w @ s.F[:, 1]), dev=np.degrees(w @ s.F[:, 2]), tr=tr, plie=np.degrees(np.arccos(np.clip(dot(u, l), -1, 1))), po=po)

    def cout(s, x, Rh, c, dt):
        m = s.membre(x, Rh, c); X = x.reshape(-1, NV); r = []
        if s.corps:
            for k, ps in (('flex', .35), ('dev', .35), ('tors', .25)):
                a = np.abs(m[k]); r += [ps * m[k] / SOUPLE[k], np.maximum(0, a - SOUPLE[k]) / (DUR[k] - SOUPLE[k]) * 2.2, np.maximum(0, a - DUR[k]) / 3]
            r += list((X[:, :3] / .0005).T) + list((X[:, 3:6] * .30).T) + [6 * np.maximum(0, .35 - np.linalg.norm(m['po'], axis=1))] + list((np.degrees(np.einsum('nji,nj->ni', Rh, X[:, 6:]) @ s.F) / np.array([14, 26, 22]) * .5).T)
            r += [np.maximum(0, m['plie'] - 135) / 6] + ([np.maximum(0, .23 - np.linalg.norm((m['K'] - s.tronc)[:, :2], axis=1)) / .03] if s.tronc is not None else [])
        for k, ps in () if s.corps else (('flex', .35), ('dev', .35), ('tors', .30)):
            a = np.abs(m[k]); r += [ps * m[k] / SOUPLE[k], np.maximum(0, a - SOUPLE[k]) / (DUR[k] - SOUPLE[k]) * 2.2, np.maximum(0, a - DUR[k]) / 3]
        if not s.corps: r += list((X[:, :3] / np.array([.13, .20, .13]) * .45).T) + list((np.maximum(0, np.abs(X[:, :3]) - np.array([.14, .17, .12])) / .02).T) + list((X[:, 3:6] * .30).T) + [np.linalg.norm(m['po'], axis=1) * .15 - .15, 6 * np.maximum(0, .35 - np.linalg.norm(m['po'], axis=1))] + list((np.degrees(np.einsum('nji,nj->ni', Rh, X[:, 6:]) @ s.F) / np.array([13, 15, 30]) * .6 * s.raide).T)
        if not s.corps: r += [np.maximum(0, m['plie'] - 128) / 6, np.maximum(0, 45 - m['plie']) / 25, m['tr'] / .02]
        # le coude et le bras restent hors du champ : sous l'œil et derrière lui ; l'avant-bras ne frôle pas la caméra
        if not s.corps:
            dp = CAM[1] - m['K'][:, 1]; r += [np.maximum(0, m['K'][:, 2] - (CAM[2] - .29 - .55 * np.maximum(0, dp))) / .03, np.maximum(0, dp - .22) / .06]; D = m['C'] - m['K']
            ec_ = lambda P: (P[:, 2] - CAM[2]) / np.maximum(.10, CAM[1] - P[:, 1]); yh = ec_(m['C']); r += [np.maximum(0, ec_(m['K'] + D * f_) - yh + .10) * w_ for f_, w_ in ((.5, 2.2), (.75, 2.2))]; f = np.clip(dot(CAM - m['K'], D) / dot(D, D), 0, 1); r += [np.maximum(0, .16 - np.linalg.norm(m['K'] + D * f[:, None] - CAM, axis=1)) / .02]
        if s.obst: r += list((np.maximum(0, s.obst[0].manche(m['K'], m['C'], s.obst[1]) - .004) / .010).T)
        r = np.stack(r, 1).ravel()
        if len(X) > 1:
            ec = np.array([.02, .02, .02, .10, .10, .10, .05, .05, .05]) * (dt / (1 / 30)); d1 = np.diff(X, axis=0) / ec * .10; d2 = np.diff(X, 2, axis=0) / ec * .22; r = np.r_[r, d1.ravel(), d2.ravel()]
        return r

    def resout(s, Rh, c, dt=1 / 25, boucle=False):
        """Rh (n, 3, 3) : main voulue ; c (n, 3) : centre de prise"""
        Rh, c = np.asarray(Rh, float), np.asarray(c, float); n = len(c); f = lambda x: s.cout(x, Rh, c, dt); x0 = np.zeros((n, NV)); m = len(f(x0.ravel()))
        k = (m - ((n - 1) * NV + (n - 2) * NV if n > 1 else 0)) // n; S = lil_matrix((m, n * NV), dtype=np.int8)
        for i in range(n): S[i * k:(i + 1) * k, i * NV:(i + 1) * NV] = 1
        o = n * k
        if n > 1:
            for i in range(n - 1):
                for j in range(NV): S[o + i * NV + j, [i * NV + j, (i + 1) * NV + j]] = 1
            o += (n - 1) * NV
            for i in range(n - 2):
                for j in range(NV): S[o + i * NV + j, [i * NV + j, (i + 1) * NV + j, (i + 2) * NV + j]] = 1
        # départ : chaque image seule, depuis plusieurs coudes, puis l'ensemble
        best = None
        for p0 in ((0, 0, 0), (.6 if s.sd == 'l' else -.6, .5, .5), (0, .9, .3)):
            x = x0.copy(); x[:, 3:6] = p0; q = least_squares(f, x.ravel(), jac_sparsity=S, method='trf', x_scale=np.tile([.05] * 3 + [.3] * 3 + [.2] * 3, n), max_nfev=70, loss='linear')
            if best is None or q.cost < best.cost: best = q
        x = best.x.reshape(-1, NV)
        if boucle: k = np.linspace(0, 1, n)[:, None]; e = x[-1] - x[0]; x = x - e * (k - .5) * (np.abs(2 * k - 1) ** 3)
        return s.membre(x, Rh, c)


def cibles(g, E, sd):
    F = g.hand[sd]['F'].T
    if sd == 'r': return np.array([frame(e[1] @ nz([.10, -1, -.12]), e[1] @ nz([0, .28, 1])) @ F for e in E]), np.array([e[0] for e in E], float)
    return np.array([frame(e[2][1], e[2][2]) @ F for e in E]), np.array([e[2][0] for e in E], float)


def adoucit(R, dt, vmax=430, sig=.05):
    """la main ne se retourne plus d'un coup : là où elle tournerait trop vite, sa rotation s'étale dans le temps"""
    s = max(.6, sig / dt); r = max(1, int(np.ceil(3 * s))); w = np.exp(-(np.arange(-r, r + 1) / s) ** 2 / 2); n = len(R); R = R.copy()
    for _ in range(14):
        v = vitesse(R, dt); f = np.clip((v - vmax * .85) / (vmax * .3), 0, 1); f = np.maximum(np.r_[f, 0], np.r_[0, f])
        if f.max() == 0: break
        f = np.convolve(np.pad(f, r, mode='edge'), w / w.max() , 'valid').clip(0, 1); L = []
        for i in range(n):
            k = np.clip(np.arange(i - r, i + r + 1), 0, n - 1); L.append(un_rot((R[k] * w[:, None, None]).sum(0) / w.sum() * f[i] + R[i] * (1 - f[i])))
        L[0], L[-1] = R[0], R[-1]; R = np.array(L)
    return R


def un_rot(m):
    U, _, Vt = np.linalg.svd(m); return U @ np.diag([1, 1, np.linalg.det(U @ Vt)]) @ Vt
def vitesse(R, dt): return np.degrees(np.arccos(np.clip((np.einsum('nij,nij->n', R[:-1], R[1:]) - 1) / 2, -1, 1))) / dt


def gestes(g, k, cn, fn, n, dur, contact=None):
    """un geste entier → {os: (rotations, positions)}, mesures, doigts. contact : (module, arme, mains) pour le calage sur le vrai maillage"""
    E = [fn(i / n) for i in range(n + 1)]; G, M, T, I_ = {}, {}, {}, {}; dt = dur / n; sig = max(.6, .045 / dt)
    if contact:
        ct, A, H = contact; ct.Arme.manche = ct.manche; poses = [A.poses(e[0], e[1], {p: v for p, v in e[3].items() if p != 'tour_'}) for e in E]; ob = (A, {p: (np.array([q[p][0] for q in poses]), np.array([q[p][1] for q in poses])) for p in A.P})
    else: ob = None
    for sd in 'rl':
        Rh, c = cibles(g, E, sd)
        if sd == 'l' and cn == 'reload' and n > 8: Rh = adoucit(Rh, dt)
        T[sd] = [Rh, c]; M[sd] = Bras(g, sd, obst=ob if sd == 'l' else None).resout(Rh, c, dt)
    if contact:
        for sd in 'rl':
            fixe = sd == 'r' and k != 'grenade'; m = M[sd]; c0 = T[sd][1]; P = lambda i, R, C: A.profondeur(H[sd].paume @ R.T + C, poses[i], dirs=False)[0].max()
            if fixe:                                         # main droite : même prise pendant tout le geste
                x = ct.cale(A, H[sd], m['R'][0], m['C'][0], c0[0], poses[0], np.zeros(6), fixe=True); d = E[0][1].T @ x[:3]; q = E[0][1].T @ rv(x[3:]) @ m['R'][0]; R2 = np.array([e[1] @ q for e in E]); D = np.array([e[1] @ d for e in E])
            else:
                if sd == 'l' and cn == 'reload': S = contourne(ct, A, H[sd], m, E, poses, ob, prises(k, cn, fn, dur, n, A), dt); I_['detour'] = np.linalg.norm(S, axis=1).max(); c0 = c0 + S; m = dict(m, C=m['C'] + S)
                X, x = [], None
                for i in range(n + 1): x = ct.cale(A, H[sd], m['R'][i], m['C'][i], c0[i], poses[i], x if x is not None else np.zeros(6), x, fixe=i == 0); X.append(x)
                X = np.array(X); Xb = [X[-1]]                    # retour : même suite à l'envers, pour s'écarter avant de toucher
                for i in range(n - 1, -1, -1): Xb.append(ct.cale(A, H[sd], m['R'][i], m['C'][i], c0[i], poses[i], Xb[-1], Xb[-1]))
                X = ct.lisse((X + np.array(Xb)[::-1]) / 2, max(.5, .025 / dt)) if n > 8 else X; R2 = rv(X[:, 3:]) @ m['R']; D = X[:, :3]; R2 = adoucit(R2, dt, 520) if n > 8 else R2
            I_[sd] = (max(P(i, m['R'][i], m['C'][i]) for i in range(n + 1)), 0, np.linalg.norm(D, axis=1).max()); M[sd] = Bras(g, sd, raide=8, obst=ob if sd == 'l' else None).resout(R2, c0 + D, dt); I_[sd] = (I_[sd][0], max(P(i, M[sd]['R'][i], M[sd]['C'][i]) for i in range(n + 1)), I_[sd][2])
        I_['manche'] = A.manche(M['l']['K'], M['l']['C'], ob[1]).max(1)
        # doigts
        Pl = np.array(doigts(k, cn, fn, dur, n, A)); Ti = prises(k, cn, fn, dur, n, A); O = []
        for i, e in enumerate(E):
            q = []
            for sd in 'lr':
                m = M[sd]; v = Pl[i, 0] if sd == 'l' else Pl[i, 1]; tient = Ti[i] > 0 if sd == 'l' else v > -.2; pl = [v] * 4 + [min(1, v + .35) if sd == 'l' and v > 0 else v]; pr = [tient] * 5
                if sd == 'r': pl[0] = Pl[i, 2]; pr[0] = k == 'grenade' and tient; pl[4] = v if v < -.02 else 1.; 
                if sd == 'r' and k != 'grenade' and i and abs(pl[0] - av[0]) < .02 : q.append(dr); continue
                r, p = ct.ferme(A, H[sd], m['R'][i], m['C'][i], poses[i], pr, pl)
                if sd == 'r': dr, av = r, pl
                I_['d' + sd] = np.maximum(I_.get('d' + sd, 0), p); q.append(r)
            O.append(q[0] + q[1])
        O = np.array(O); O = ct.lisse(O, max(.5, .022 / dt)) if n > 8 else O; I_['doigts'] = O
    for sd in 'lr':
        m = M[sd]; G['upperarm_' + sd] = (m['Ru'], m['A']); G['lowerarm_' + sd] = (m['Rl'], m['K']); G['hand_' + sd] = (m['R'], m['C'])
        m['tourne'] = vitesse(m['R'], dt).max()
    return G, M, I_


def contourne(ct, A, H, m, E, poses, ob, L, dt):
    """trajets libres de la main gauche : elle passe à côté de l'arme (vers la gauche ou vers le bas) au lieu de couper à travers"""
    n = len(E); P = np.concatenate([H.paume[::3], H.poignet[::4]] + [d[7][::8] for d in H.doigt]); Xw = np.einsum('nij,mj->nmi', m['R'], P) + m['C'][:, None]; G = np.array([e[1] for e in E]); pas = np.arange(0, .211, .015); tenu = L > 0
    mur = np.array([(lambda j: j[0] if len(j) else 99)(np.sort(np.abs(np.nonzero(tenu)[0] - i))) for i in range(n)]) * dt; best = None
    for d in ((1, 0, 0), (.8, 0, -.6), (.8, 0, .6)):
        v = G @ nz(d); S = np.zeros(n)
        for i in np.nonzero(~tenu)[0]:
            for q in pas:
                a = A.profondeur(Xw[i] + v[i] * q, poses[i], dirs=False)[0].max(); o = {p: (t[0][i:i + 1], t[1][i:i + 1]) for p, t in ob[1].items()}; b = A.manche(m['K'][i:i + 1] + v[i] * q * .5, m['C'][i:i + 1] + v[i] * q, o)[0, 2:].max() - .012
                S[i] = q
                if max(a, b) < .002: break
        r = max(1, int(round(.10 / dt))); S = np.array([S[max(0, i - r):i + r + 1].max() for i in range(n)]); S = np.minimum(S, mur * 1.5); S = ct.lisse(S, max(.6, .05 / dt)); S = np.minimum(S, mur * 1.6); cout = S.max() + S.mean() * 2
        reste = max([A.profondeur(Xw[i] + v[i] * S[i], poses[i], dirs=False)[0].max() for i in np.nonzero(~tenu)[0]] + [0])
        if best is None or cout + 6 * max(0, reste) < best[0]: best = (cout + 6 * max(0, reste), v * S[:, None])
    return best[1]


def prises(k, cn, fn, dur, n, A=None):
    """images où la main gauche tient l'arme (1) ou une pièce / un objet (2) ; 0 : en route"""
    E = [fn(i / n) for i in range(n + 1)]; dt = dur / n; O = np.zeros(n + 1, int)
    if cn != 'reload': return O + 1
    if k == 'grenade': t = np.arange(n + 1) / n; return np.where((t > .16) & (t < .40), 2, 0)
    q = np.array([e[1].T @ (e[2][0] - e[0]) for e in E]); P = {p: np.array([e[3][p][0] for e in E]) for p in E[0][3] if p != 'tour_' and all(p in e[3] for e in E)}
    vit = lambda a: np.convolve(np.pad(np.linalg.norm(np.diff(a, axis=0), axis=1) / dt, 1, mode='edge'), [.25, .5, .25], 'same')[1:][:n + 1]; O[vit(q) < .10] = 1
    for T in P.values(): O[(vit(q - T) < .10) & (np.linalg.norm(T - T[0], axis=1) > .004) & (np.abs(T).max(1) < .6)] = 2
    for p, T in P.items():                                   # pièce qui pivote (canons, couvercle, sablier) : la main la suit
        if A is None or p not in A.b0: continue
        b = np.asarray(A.b0[p]); R = np.array([e[3][p][1] for e in E]); x = np.einsum('nji,nj->ni', R, q - T - b); tourne = np.arccos(np.clip((np.trace(R, axis1=1, axis2=2) - 1) / 2, -1, 1)) > .03; O[(vit(x) < .14) & tourne & (np.abs(T).max(1) < .6)] = 2
    return O


def doigts(k, cn, fn, dur, n=48, A=None):
    """intention des doigts : [main gauche, main droite, index droit] par image ; −1 ouverte, 0 souple, 1 serrée (contact.py fait le reste)"""
    t = np.arange(n + 1) / n; dt = dur / n; O = prises(k, cn, fn, dur, n, A); L = np.where(O > 0, .3, .28); D = np.zeros(n + 1); X = np.full(n + 1, -.25); av = max(1, int(round(.12 / dt)))
    for i in range(1, n + 1):
        if O[i] and not O[i - 1]: L[max(0, i - av):i] = -.35
    if cn == 'tir': X = -.25 + .55 * np.exp(-((t * dur - .02) / .035) ** 2)
    elif cn == 'reload': X = np.where((t > .06) & (t < .93), -.75, -.25)
    if k == 'grenade': X[:] = 0; D = np.where(t > .575, -.95, .05) * (t < .86) - .3 * (t >= .86); X = D.copy()
    r = max(1, int(round(.10 / dt))); w = np.exp(-(np.arange(-r, r + 1) * dt / .035) ** 2 / 2); w /= w.sum(); lis = lambda a: np.convolve(np.pad(a, r, mode='edge'), w, 'valid')
    if cn == 'reload': L, D, X = lis(L), lis(D), lis(X)
    return [[float(v) for v in x] for x in zip(L, D, X)]


def corps(g, poses, dur, boucle):
    """personnage entier : corrige les deux bras d'une animation (l'épaule reste au tronc) → rotation locale de l'arme par image"""
    n = len(poses); [p.fk() for p in poses]; arme = None
    for sd in 'rl':
        if any('hand_' + sd not in p.G for p in poses): continue
        h = g.hand[sd]; i = {b: IX[b + '_' + sd] for b in ('upperarm', 'lowerarm', 'hand')}; Rh = np.array([p.R[i['hand']] for p in poses]); c = np.array([p.P[i['hand']] for p in poses]) + Rh @ h['c']; A = np.array([p.P[i['upperarm']] for p in poses]); T = np.array([p.P[IX['spine_02']] for p in poses])
        b = Bras(g, sd, A, T); m = b.resout(Rh, c, dur / max(1, n - 1), boucle)
        for k, p in enumerate(poses): p.G['upperarm_' + sd] = m['Ru'][k]; p.G['lowerarm_' + sd] = rq(m['l'][k:k + 1], np.radians(m['tors'][k:k + 1]) * .5)[0] @ m['Rl'][k]; p.G['hand_' + sd] = m['R'][k]
        if sd == 'r': Rg = frame(np.array([.10, -1, -.12]), np.array([0, .28, 1])) @ h['F'].T; arme = np.swapaxes(m['R'], 1, 2) @ Rh @ Rg.T
        poses[0].mesure = dict(getattr(poses[0], 'mesure', {}), **{sd: tuple(float(np.abs(m[k]).max()) for k in ('flex', 'dev', 'tors'))})
    return arme
