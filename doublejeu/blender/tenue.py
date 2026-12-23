"""une seule prise par arme : la main tient l'arme exactement au même endroit au repos, pendant le tir et aux deux bouts de la recharge
usage : tenue.py <nox|vega> <arme>…     relit DJ_WORK/gestes (fpgestes.py calcul), choisit la meilleure prise sur les vrais maillages, y raccorde les gestes"""
import sys, os, pickle
import numpy as np
AR = sys.argv[1:]; sys.argv = ['x']
from export_char import *
import fpanim as FA, bras, contact as ct
from scipy.spatial.transform import Rotation as Ro
DOS = os.path.join(os.environ.get('DJ_WORK', '.'), 'gestes'); base = AR[0]; g = RG.Rig(Body(**SPEC[base][1])); H = {sd: ct.Main(g, sd, 'fp_' + base) for sd in 'lr'}
lg = lambda R: Ro.from_matrix(R).as_rotvec(); ex = lambda v: Ro.from_rotvec(v).as_matrix(); net = lambda e: {p: v for p, v in e[3].items() if p != 'tour_'}


def note(A, sd, R, C, e, x):
    """qualité d'une prise au repos (petit = bon) : rien ne traverse, la paume touche, les doigts se ferment sur l'arme, le poignet reste droit"""
    po = A.poses(e[0], e[1], net(e)); M = H[sd]; dp = A.profondeur(M.paume @ R.T + C, po, dirs=False)[0]; plan = [.3] * 5; tient = [True] * 5
    if sd == 'r': plan[0] = -.25; tient[0] = False; plan[4] = 1.
    d, p = ct.ferme(A, M, R, C, po, tient, plan); t = 0
    for j, F in enumerate(M.doigt):
        if tient[j]: a = int(np.abs(ct.VS - d[j]).argmin()); q = A.profondeur(F[a] @ R.T + C, po, dirs=False)[0].max(); t += min(1, max(0, -q - .004) / .012)
    m = bras.Bras(g, sd, raide=8).membre(x, R[None], (C + R @ g.hand[sd]['c'])[None]) if x is not None else None
    return 1e3 * max(0, dp.max() - .002) * .8 + 1e3 * max(0, -dp.max() - .003) * .5 + 1e3 * max(0, max(p) - .003) * .5 + t * 2.5, d, dict(paume=1e3 * dp.max(), doigts=1e3 * max(p), vide=t)


for k in AR[1:]:
    f = f'{DOS}/{base}_{k}.pkl'; O = pickle.load(open(f, 'rb')); CL = FA.CLIPS[k]; E = {cn: [CL[cn][1](i / O[cn][1]) for i in range(O[cn][1] + 1)] for cn in O}
    A = ct.Arme(k, {p for c in CL.values() for x in (0., .5) for p in c[1](x)[3] if p != 'tour_'}); ct.Arme.manche = ct.manche; s = k.ljust(11)
    hc = {sd: g.hand[sd]['c'] for sd in 'lr'}; NW = {cn: {} for cn in O}; ND = {cn: O[cn][3].copy() for cn in O}
    for sd in 'rl':
        dans = lambda cn, i: (E[cn][i][1].T @ O[cn][2]['hand_' + sd][0][i], E[cn][i][1].T @ (O[cn][2]['hand_' + sd][1][i] - E[cn][i][0])); e0 = E['reload'][0]; ref = {cn: [bras.cibles(g, [E[cn][i]], sd) for i in (0, -1)] for cn in O}
        cand = [('repos', *dans('reload', 0)), ('fin', *dans('reload', -1))] + ([('tir', *dans('tir', 0))] if 'tir' in O else [])
        Rh, c = bras.cibles(g, [e0], sd); m = bras.Bras(g, sd).resout(Rh, c); po = A.poses(e0[0], e0[1], net(e0)); x = ct.cale(A, H[sd], m['R'][0], m['C'][0], c[0], po, np.zeros(6), fixe=True); m = bras.Bras(g, sd, raide=8).resout((bras.rv(x[3:]) @ m['R'][0])[None], (c[0] + x[:3])[None]); cand.append(('neuf', e0[1].T @ m['R'][0], e0[1].T @ (m['C'][0] - e0[0])))
        aut = f'{DOS}/../prises_{"nox" if base == "vega" else "vega"}_{k}_{sd}.npy'                        # la prise trouvée pour l'autre personnage, recalée sur cette main
        if os.path.exists(aut):
            Z = np.load(aut); R0 = Z[:3]; P0 = Z[3]; C0 = P0 - R0 @ hc[sd]; Rw = e0[1] @ R0; Cw = e0[1] @ C0 + e0[0]; x = ct.cale(A, H[sd], Rw, Cw, Cw + Rw @ hc[sd], po, np.zeros(6), fixe=True); R1 = bras.rv(x[3:]) @ Rw; C1 = Cw + Rw @ hc[sd] + x[:3] - R1 @ hc[sd]; cand.append(('autre', e0[1].T @ R1, e0[1].T @ (C1 - e0[0])))
        N = []
        for nom, R, C in cand:
            q = note(A, sd, e0[1] @ R, e0[1] @ C + e0[0], e0, None); ec = np.linalg.norm(e0[1] @ (C + R @ hc[sd]) + e0[0] - c[0]); N.append((q[0] + 1e3 * max(0, ec - .020) * .25 + 12 * np.linalg.norm(lg(R @ (e0[1].T @ Rh[0]).T)) ** 2, nom, R, C, q[1], q[2]))
        N.sort(key=lambda a: a[0]); n0, nom, Rc, Cc, dc, q = N[0]; s += f' | {sd.upper()} {nom} {n0:.1f} (' + ' '.join(f'{a[1]} {a[0]:.0f}' for a in N[1:]) + f') paume {q["paume"]:.0f} doigts {q["doigts"]:.0f} vide {q["vide"]:.1f}'
        Pc = Cc + Rc @ hc[sd]; np.save(f'{DOS}/../prises_{base}_{k}_{sd}.npy', np.vstack([Rc, Pc]))
        for cn, (dur, n, G, D) in O.items():
            Wp, Wr = np.array([e[0] for e in E[cn]]), np.array([e[1] for e in E[cn]]); T = np.swapaxes(Wr, 1, 2); R = T @ G['hand_' + sd][0]; P = np.einsum('nij,nj->ni', T, G['hand_' + sd][1] - Wp) + R @ hc[sd]; Rb, cb = bras.cibles(g, E[cn], sd); Rb = T @ Rb; cb = np.einsum('nij,nj->ni', T, cb - Wp)
            loin = lambda i: np.linalg.norm(cb - cb[i], axis=1) + .10 * np.linalg.norm(lg(Rb @ Rb[i].T), axis=1); f_ = lambda a: 1 - np.clip(a / .09, 0, 1) ** 2 * (3 - 2 * np.clip(a / .09, 0, 1))
            wa = np.minimum.accumulate(f_(loin(0))); wb = np.minimum.accumulate(f_(loin(-1))[::-1])[::-1]
            if cn == 'tir' or wa[-1] > .5: t = np.linspace(0, 1, n + 1); t = t * t * (3 - 2 * t); wa, wb = 1 - t, t
            da, db = Pc - P[0], Pc - P[-1]; ra, rb = lg(Rc @ R[0].T), lg(Rc @ R[-1].T); P2 = P + wa[:, None] * da + wb[:, None] * db; R2 = ex(wa[:, None] * ra + wb[:, None] * rb) @ R
            c2 = np.einsum('nij,nj->ni', Wr, P2) + Wp; R2 = Wr @ R2; m = bras.Bras(g, sd, raide=30).resout(R2, c2, dur / n)
            # les deux bouts retombent exactement sur la prise
            NW[cn]['upperarm_' + sd] = (m['Ru'], m['A']); NW[cn]['lowerarm_' + sd] = (m['Rl'], m['K']); NW[cn]['hand_' + sd] = (m['R'], m['C']); j = slice(0, 5) if sd == 'l' else slice(5, 10); d0 = np.array(dc); a = D[:, j]
            nv = a + wa[:, None] * (d0 - a[0]) + wb[:, None] * (d0 - a[-1])
            if sd == 'r': nv[:, 0] = a[:, 0]
            ND[cn][:, j] = np.clip(nv, -1, 1); pn = lambda RR, CC, i: A.profondeur(H[sd].paume @ RR[i].T + CC[i], A.poses(E[cn][i][0], E[cn][i][1], net(E[cn][i])), dirs=False)[0].max()
            av = max(pn(*G['hand_' + sd], i) for i in range(n + 1)); ap = max(pn(m['R'], m['C'], i) for i in range(n + 1)); s += f' [{cn} {1e3 * np.linalg.norm(da):.0f}/{1e3 * np.linalg.norm(db):.0f} mm, traverse {1e3 * av:.0f}→{1e3 * ap:.0f}, flex {abs(m["flex"]).max():.0f} dev {abs(m["dev"]).max():.0f}, rot {bras.vitesse(m["R"], dur / n).max():.0f}]'
    pickle.dump({cn: (O[cn][0], O[cn][1], NW[cn], ND[cn]) for cn in O}, open(f, 'wb')); print(s, flush=True)
