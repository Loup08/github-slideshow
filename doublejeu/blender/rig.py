"""DOUBLE JEU — squelette de jeu et animations (cinématique directe et inverse en numpy).  Repère : Z haut, face à −Y."""
import numpy as np

BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head',
         'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
         'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r']
PAR = [-1, 0, 1, 2, 3, 4, 5, 4, 7, 8, 9, 4, 11, 12, 13, 1, 15, 16, 17, 1, 19, 20, 21]
IX = {b: i for i, b in enumerate(BONES)}
LOWER = ['pelvis', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r']
UPPER = [b for b in BONES if b not in LOWER and b != 'root']
FPS = 20
nz = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)
FW = np.array([0, -1., 0]); UP = np.array([0, 0, 1.])


def rot(ax, deg):
    a = np.radians(deg); x, y, z = nz(ax); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


rx = lambda d: rot((1, 0, 0), d)      # + = penche en arrière ? (−Y devant) : rx(+) amène le haut vers −Y… voir pitch()
ry = lambda d: rot((0, 1, 0), d)
rz = lambda d: rot((0, 0, 1), d)
lean = lambda d: rot((1, 0, 0), d)    # + = se penche vers l'avant (−Y)
eul = lambda f=0, y=0, r=0: rz(y) @ ry(r) @ lean(f)   # flexion avant, lacet (+ = vers sa gauche), roulis


def frame(d, s):
    d = nz(d); s = np.asarray(s, float); s = nz(s - d * (s @ d)); return np.stack([d, s, np.cross(d, s)], 1)


def quat(R):
    m = R; t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, .25 * s]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3
        s = np.sqrt(max(1e-12, 1 + m[i, i] - m[j, j] - m[k, k])) * 2; q = [0] * 4
        q[i] = .25 * s; q[3] = (m[k, j] - m[j, k]) / s; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s
    return np.array(q) / np.linalg.norm(q)


def unq(q):
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


class Rig:
    def __init__(s, B):
        J = B.J; s.B = B
        s.p0 = np.array([np.zeros(3) if b == 'root' else np.array(J[b][0], float) for b in BONES])
        g = lambda b: np.array(J[b][0], float)
        s.hand = {}
        for sd in 'lr':
            h = g('hand_' + sd); m = g('middle_01_' + sd); d = nz(m - h); F = frame(d, g('index_01_' + sd) - g('pinky_01_' + sd)); n = F[:, 2] * (1 if sd == 'l' else -1)
            # la paume regarde vers le bas / l'avant en pose A
            s.hand[sd] = dict(F=F, n=n, c=(h + (m - h) * .80 + n * .034) - h, L=np.linalg.norm(m - h))
        s.Lu = {k: np.linalg.norm(s.p0[IX['lowerarm_' + k]] - s.p0[IX['upperarm_' + k]]) for k in 'lr'}
        s.eye = B.V[B.grp['joint-l-eye']].mean(0)
        s.hip = s.p0[IX['pelvis']][2]

    def pose(s):
        return Pose(s)

    # doigts refermés : agit sur les sommets de la main (os complets)
    def finger_pose(s, V, names, W, sd, curls, thumb):
        J = s.B.J; n = s.hand[sd]['n']; out = V.copy(); R = {}; T = {}
        P = {}
        for f, c in curls.items():
            par = (np.eye(3), np.zeros(3))
            d0 = nz(np.array(J[f'{f}_03_{sd}'][0]) - np.array(J[f'{f}_01_{sd}'][0])); ax = np.cross(d0, n)
            for i in range(3):
                b = f'{f}_0{i + 1}_{sd}'; h = np.array(J[b][0]); r = par[0] @ rot(ax, c[i]); hp = par[0] @ h + par[1]; par = (r, hp - r @ h); P[b] = par
        par = (np.eye(3), np.zeros(3)); F = s.hand[sd]['F']; k = 1 if sd == 'l' else -1
        for i in range(3):
            b = f'thumb_0{i + 1}_{sd}'; h = np.array(J[b][0]); a = thumb[i]
            r = par[0] @ rot(F[:, 0], a[0] * k) @ rot(np.cross(nz(np.array(J[f'thumb_03_{sd}'][0]) - np.array(J[f'thumb_01_{sd}'][0])), n), a[1]); hp = par[0] @ h + par[1]; par = (r, hp - r @ h); P[b] = par
        acc = np.zeros_like(V); w = np.zeros(len(V))
        for b, (r, t) in P.items():
            if b in names:
                q = W[:, names.index(b)]; acc += q[:, None] * (V @ r.T + t); w += q
        return acc + (1 - w)[:, None] * V


GRIP = dict(index=(28, 62, 30), middle=(62, 88, 45), ring=(66, 88, 45), pinky=(70, 86, 45))
GRIPT = ((20, 18), (0, 22), (0, 20))
OPEN = dict(index=(38, 48, 25), middle=(44, 52, 28), ring=(48, 55, 30), pinky=(52, 58, 30))
OPENT = ((10, 8), (0, 12), (0, 12))


class Pose:
    """pose = rotations globales + positions ; tout est recalculé dans l'ordre de la hiérarchie"""
    def __init__(s, rig):
        s.g = rig; s.L = {}; s.t = np.zeros(3); s.G = {}

    def loc(s, b, R):
        s.L[b] = R; return s

    def fk(s, upto=None):
        g = s.g; n = len(BONES); s.R = np.zeros((n, 3, 3)); s.P = np.zeros((n, 3))
        for i, b in enumerate(BONES):
            p = PAR[i]
            if p < 0:
                s.R[i] = np.eye(3); s.P[i] = 0; continue
            s.P[i] = s.P[p] + s.R[p] @ (g.p0[i] - g.p0[p]) + (s.t if b == 'pelvis' else 0)
            s.R[i] = s.G[b] if b in s.G else s.R[p] @ s.L.get(b, np.eye(3))
        return s

    def ik(s, a, b, c, tgt, pole, flex, Rend=None, twist=.5):
        """membre a→b→c ; flex : direction de flexion au repos (pour l'axe de charnière)"""
        s.fk(); g = s.g; A = s.A[a] if a in getattr(s, 'A', {}) else s.P[IX[a]]; p = lambda q: g.p0[IX[q]]
        u0, l0 = nz(p(b) - p(a)), nz(p(c) - p(b)); L1, L2 = np.linalg.norm(p(b) - p(a)), np.linalg.norm(p(c) - p(b))
        D = np.asarray(tgt, float) - A; d = np.linalg.norm(D)
        if a in getattr(s, 'A', {}) and d > (L1 + L2) * .985:
            A = A + nz(D) * (d - (L1 + L2) * .985); D = np.asarray(tgt, float) - A; d = np.linalg.norm(D)
        dm = min(d, (L1 + L2) * .995); dm = max(dm, abs(L1 - L2) * 1.05); e = nz(D)
        pp = nz(np.asarray(pole, float) - e * (np.asarray(pole, float) @ e))
        ca = (L1 * L1 + dm * dm - L2 * L2) / (2 * L1 * dm); h = L1 * np.sqrt(max(0, 1 - ca * ca)); K = A + e * L1 * ca + pp * h; C = A + e * dm
        u, l = nz(K - A), nz(C - K); ax = nz(np.cross(u, -pp))
        F0 = lambda d0: frame(d0, np.cross(u0, flex))
        s.G[a] = frame(u, ax) @ F0(u0).T
        Rl = frame(l, ax) @ F0(l0).T
        if Rend is not None:
            Q = Rend @ Rl.T; # torsion autour de l'avant-bras
            v = np.array([Q[2, 1] - Q[1, 2], Q[0, 2] - Q[2, 0], Q[1, 0] - Q[0, 1]]) ; q = quat(Q); tw = 2 * np.arctan2(q[:3] @ l, q[3]); tw = (tw + np.pi) % (2 * np.pi) - np.pi
            Rl = rot(l, np.degrees(tw) * twist) @ Rl
            s.G[c] = Rend
        s.G[b] = Rl; s.X = getattr(s, 'X', {}); s.X.update({a: A, b: K, c: C})
        return s

    def leg(s, sd, foot, yaw=0, pitch=0, toe=0, out=.12):
        k = 1 if sd == 'l' else -1; R = rz(yaw) @ lean(pitch)
        s.ik('thigh_' + sd, 'calf_' + sd, 'foot_' + sd, foot, rz(yaw) @ np.array([k * out, -1, .1]), np.array([0, 1., 0]), None)
        s.G['foot_' + sd] = R; s.G['ball_' + sd] = R @ lean(toe); return s

    def grip(s, sd, pos, d, up, pole):
        """main sd : centre de prise en pos, métacarpes vers d, index vers up"""
        h = s.g.hand[sd]; R = frame(d, up) @ h['F'].T; c = np.asarray(pos) - R @ h['c']; k = 1 if sd == 'l' else -1
        return s.ik('upperarm_' + sd, 'lowerarm_' + sd, 'hand_' + sd, c, pole, FW, R)

    def local(s):
        s.fk(); out = np.zeros((len(BONES), 4))
        for i in range(len(BONES)):
            p = PAR[i]; out[i] = quat(s.R[i] if p < 0 else s.R[p].T @ s.R[i])
        return out, s.P[1].copy()


# ------------------------------------------------------------------------------ postures
def stance(g, crouch=.055, blade=22, w=.13, breath=0.):
    P = g.pose(); P.t = np.array([0, 0, -crouch + breath * .004]); P.loc('pelvis', eul(2, -blade, 0)); a = g.p0[IX['foot_l']]
    P.leg('l', [a[0] + .02 + w * .1, a[1] - .13, a[2]], 8); P.leg('r', [-a[0] - .02 - w * .3, a[1] + .16, a[2]], -38)
    return P


def torso(P, f=4, yaw=22, head=None, r=0, breath=0.):
    P.loc('spine_01', eul(f, yaw * .3, r * .3)).loc('spine_02', eul(f + breath * .6, yaw * .3, r * .3)).loc('spine_03', eul(f, yaw * .25, r * .3))
    h = head if head is not None else (-f * 1.6, yaw * .15, 0)
    P.loc('neck_01', eul(h[0] * .5, h[1] * .5, h[2] * .5)).loc('head', eul(h[0] * .5, h[1] * .5, h[2] * .5)); return P


def hold(P, W, o, two='rifle', polR=(-.75, .25, -.75), polL=(.45, .1, -1), rel=None):
    """tient une arme : W = rotation de l'arme, o = position de la poignée ; two = appui de la main gauche"""
    P.grip('r', o, W @ nz([.10, -1, -.12]), W @ nz([0, .28, 1]), polR)
    if two == 'rifle':
        P.grip('l', o + W @ np.array([.004, -.315, .038]), W @ nz([-.92, -.38, .10]), W @ nz([-.35, -1, .0]), polL)
    elif two == 'pistol':
        P.grip('l', o + W @ np.array([.016, -.028, -.022]), W @ nz([-.42, -1, .05]), W @ nz([.12, .3, 1]), polL)
    elif two == 'mag':
        P.grip('l', o + W @ np.asarray(rel), W @ nz([-.25, -.55, .8]), W @ nz([0, -1, -.4]), polL)
    return P


def aim_pt(g, kind):
    """position de la poignée quand on vise droit devant"""
    e = g.eye
    return np.array([-.075, e[1] - .165, e[2] - .165]) if kind == 'rifle' else np.array([-.03, e[1] - .40, e[2] - .115])


def clips(g):
    """toutes les animations : {nom: (os, durée, boucle, [poses])}"""
    C = {}; a = g.p0[IX['foot_l']]; gz = a[2]; e = g.eye; H = g.hip
    def make(name, bones, dur, fn, loop=True):
        n = max(1, round(dur * FPS)); C[name] = (bones, dur, loop, [fn(i / n) for i in range(n + 1)])
    S = lambda t, k=1, o=0: np.sin(2 * np.pi * (t * k + o))

    # -- jambes
    make('l_idle', LOWER, 3., lambda t: stance(g, .05 + .004 * S(t)))
    def gait(t, stride, lift, bob, crouch, f, duty, roll=3, yaw=5):
        P = g.pose(); P.t = np.array([.012 * S(t), 0, -crouch + bob * S(t, 2, -.1)]); P.loc('pelvis', eul(f, yaw * S(t, 1, .25), roll * S(t, 1, 0)))
        for sd, o in (('l', 0), ('r', .5)):
            k = 1 if sd == 'l' else -1; q = (t + o) % 1
            if q < duty:
                u = q / duty; y = -stride + 2 * stride * u; z = 0; pt = -22 * max(0, 1 - u * 7) * min(1, stride * 3); toe = 0
                if u > .62:
                    r = (u - .62) / .38; pt = 38 * r; toe = -30 * r; z = .062 * r
            else:
                u = (q - duty) / (1 - duty); y = stride - 2 * stride * (.5 - .5 * np.cos(np.pi * u)); z = lift * np.sin(np.pi * u ** .8) + .062 * (1 - u) ** 2; pt = 38 * (1 - u) ** 1.5 + 25 * np.sin(np.pi * u) - 22 * u ** 3 * min(1, stride * 3); toe = -20 * (1 - u)
            P.leg(sd, [k * (a[0] * .82), a[1] + y - .02, gz + z], k * 6, pt, toe)
        return P
    make('l_walk', LOWER, 1.0, lambda t: gait(t, .30, .07, .014, .045, 3, .6))
    make('l_run', LOWER, .64, lambda t: gait(t, .48, .20, .032, .075, 10, .42, 4, 9))
    # accroupi (mode Duel) : appuis larges, bassin bas ; marche ramassée
    def bas_(t):
        P = stance(g, .42 + .004 * S(t), 26, .30); P.loc('pelvis', eul(9, -26, 0)); P.leg('l', [a[0] + .06, a[1] - .24, gz], 10); P.leg('r', [-a[0] - .05, a[1] + .30, gz + .05], -22, 38, -38); return P
    make('l_bas', LOWER, 3., bas_); make('l_bas_marche', LOWER, .95, lambda t: gait(t, .24, .10, .012, .36, 12, .58, 3, 7))

    # -- haut du corps
    def aim(kind, br=0., kick=0., low=0.):
        P = stance(g); two = kind
        bl = 26 if kind == 'rifle' else 14
        torso(P, 5, bl, (-6, -4 if kind == 'rifle' else 6, -7 if kind == 'rifle' else 0), 0, br)
        o = aim_pt(g, kind) + np.array([0, kick * .045, br * .004 + kick * .012]); W = lean(-kick * 7)
        P.fk(); return hold(P, W, o, two)
    for kd in ('rifle', 'pistol'):
        make('u_aim_' + kd, UPPER, 3., lambda t, kd=kd: aim(kd, S(t)))
        make('u_fire_' + kd, UPPER, .25, lambda t, kd=kd: aim(kd, 0, np.exp(-t * 5) * np.sin(min(1, t * 5) * np.pi / 2) * 1.6), False)
    def low(kind, t, sw=0.):
        P = stance(g); torso(P, 3, 16, (2 + S(t) * 1.5, 0, 0), 0, S(t)); P.fk()
        if kind == 'rifle':
            return hold(P, rz(38) @ lean(38), np.array([-.13, -.25 + .008 * S(t), H + .19 + .006 * S(t)]), 'rifle', (-.8, .4, -.6))
        hold(P, lean(62) @ rz(14), np.array([-.20, -.16, H + .02 + .006 * S(t)]), None, (-.6, .8, -.3))
        return P.grip('l', [.27, -.05, H - .02], (.12, -.25, -1), (0, -1, .1), (.7, .8, -.2))
    make('u_low_rifle', UPPER, 3.4, lambda t: low('rifle', t)); make('u_low_pistol', UPPER, 3.4, lambda t: low('pistol', t))
    def runu(kind, t):
        P = gait(t, .48, .2, .032, .075, 10, .42, 4, 9); y = 9 * S(t, 1, .25)
        torso(P, 6, -y * 2.2, (-13, y * .8, 0), 0); P.fk(); sp = P.P[IX['spine_03']]
        if kind == 'rifle':
            return hold(P, rz(48 - y) @ lean(20 + 5 * S(t, 2)), sp + np.array([-.13 + .02 * S(t), -.27, -.17 + .015 * S(t, 2)]), 'rifle', (-.8, .5, -.5))
        q = S(t, 1, .25)
        hold(P, lean(18 + 25 * q), np.array([-.21, sp[1] - .10 - .20 * q, sp[2] - .24 + .10 * q]), None, (-.5, 1, -.4))
        return P.grip('l', [.21, sp[1] - .10 + .20 * q, sp[2] - .24 - .10 * q], (-.15, -1, .25 - .5 * q), (0, 0, 1), (.5, 1, -.4))
    make('u_run_rifle', UPPER, .64, lambda t: runu('rifle', t)); make('u_run_pistol', UPPER, .64, lambda t: runu('pistol', t))
    ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    def reload(kind, t):
        """main gauche : cherche un chargeur à la ceinture, l'insère, revient"""
        P = stance(g); k = ss(t / .14) * (1 - ss((t - .84) / .16)); torso(P, 5 + 3 * k, 24 if kind == 'rifle' else 14, (-6 + 14 * k, -3, -4 * (1 - k)), 0)
        o = aim_pt(g, kind) * (1 - k) + (np.array([-.10, e[1] - .27, e[2] - .30])) * k; W = rz(-10 * k) @ ry(-24 * k) @ lean(-26 * k); P.fk(); hold(P, W, o, None)
        mag = o + W @ np.array([.02, -.085 if kind == 'rifle' else -.005, -.11]); belt = np.array([.17, -.16, H + .03]); base = o + W @ (np.array([.004, -.315, .038]) if kind == 'rifle' else np.array([.016, -.028, -.022]))
        ks = [(0, base), (.16, mag), (.30, mag + W @ np.array([0, 0, -.12])), (.48, belt), (.64, mag + W @ np.array([0, 0, -.10])), (.74, mag), (.82, mag), (1, base)]
        for (t0, p0), (t1, p1) in zip(ks[:-1], ks[1:]):
            if t0 <= t <= t1:
                q = p0 + (p1 - p0) * ss((t - t0) / (t1 - t0)); break
        m = ss(t / .12) * (1 - ss((t - .84) / .14)); d0, u0 = (nz([-.92, -.38, .10]), nz([-.35, -1, 0])) if kind == 'rifle' else (nz([-.42, -1, .05]), nz([.12, .3, 1]))
        d = nz(W @ d0 * (1 - m) + nz([-.35, -.5, .6]) * m); u = nz(W @ u0 * (1 - m) + nz([-.6, -.6, -.4]) * m)
        return P.grip('l', q, d, u, (.6, .2, -1))
    make('u_reload_rifle', UPPER, 1.8, lambda t: reload('rifle', t), False); make('u_reload_pistol', UPPER, 1.4, lambda t: reload('pistol', t), False)
    def melee(t):
        P = stance(g); k = ss(t / .28) * (1 - ss((t - .28) / .16)); h = ss((t - .28) / .16) * (1 - ss((t - .55) / .45))
        torso(P, 4 + 16 * h, 16 - 38 * k + 46 * h, (-6, 20 * k - 24 * h, 0), 0); P.fk(); sp = P.P[IX['spine_03']]
        rest = np.array([-.19, -.33, sp[2] - .08]); up_ = np.array([-.30, .02, sp[2] + .32]); hit = np.array([.06, -.56, sp[2] - .02])
        o = rest + (up_ - rest) * k + (hit - rest) * h; W = rz(40 * h) @ lean(-35 - 65 * k + 95 * h); hold(P, W, o, None, (-.8, .4, -.5))
        return P.grip('l', [.20 - .04 * h, -.30 + .12 * h, sp[2] - .02], (-.45, -.6, .7), (.4, -.5, .7), (.8, .4, -.7))
    make('u_melee', UPPER, .62, melee, False)
    def lance(kind, t):
        """lancer de grenade du bras gauche : on dégoupille contre la poitrine, on arme loin derrière, on fouette (lâcher à t = .55)"""
        P = stance(g); a = ss(t / .16) * (1 - ss((t - .24) / .14)); k = ss((t - .24) / .18) * (1 - ss((t - .47) / .10)); h = ss((t - .47) / .10) * (1 - ss((t - .62) / .36)); m = ss(t / .16) * (1 - ss((t - .76) / .24))
        torso(P, 5 + 3 * a - 9 * k + 6 * h, (26 if kind == 'rifle' else 14) + 24 * k - 30 * h, (-6 + 14 * a - 2 * k - 4 * h, 4 - 20 * k + 14 * h, 0), 0); P.fk(); sp = P.P[IX['spine_03']]
        o0 = aim_pt(g, kind); W0 = np.eye(3); o1 = np.array([-.20, -.24, sp[2] - .20 + .06 * a]); W1 = rz(22) @ lean(34 - 30 * a); o = o0 * (1 - m) + o1 * m; Wm = rz(22 * m) @ lean((34 - 30 * a) * m); hold(P, Wm, o, None, (-.8, .5, -.5))
        base = o0 + (np.array([.004, -.315, .038]) if kind == 'rifle' else np.array([.016, -.028, -.022])); poi = np.array([.03, -.27, sp[2] - .05]); arr = np.array([.42, .20, sp[2] + .34]); jet = np.array([.14, -.56, sp[2] + .30]); bas = np.array([.06, -.46, sp[2] - .22])
        ks = [(0, base), (.16, poi), (.24, poi), (.42, arr), (.47, arr), (.55, jet), (.68, bas), (1, base)]
        for (t0, p0), (t1, p1) in zip(ks[:-1], ks[1:]):
            if t0 <= t <= t1: q = p0 + (p1 - p0) * ss((t - t0) / (t1 - t0)); break
        if .24 < t < .42: q = q + np.array([.16, 0, -.04]) * np.sin(np.pi * ss((t - .24) / .18))
        d0, u0 = (nz([-.92, -.38, .10]), nz([-.35, -1, 0])) if kind == 'rifle' else (nz([-.42, -1, .05]), nz([.12, .3, 1])); j = max(k, h)
        d = nz(d0 * (1 - m) + (nz([-.8, -.5, .3]) * (1 - j) + nz([.05, .45 * k - 1. * h, .9 * k + .25 * h]) * j) * m); u = nz(u0 * (1 - m) + (nz([-.3, .4, .9]) * (1 - j) + nz([-1, .1, .1]) * j) * m)
        return P.grip('l', q, d, u, (.8, .5, -.6 + .8 * k))
    make('u_lance_rifle', UPPER, 1.1, lambda t: lance('rifle', t), False); make('u_lance_pistol', UPPER, 1.1, lambda t: lance('pistol', t), False)
    make('u_low_baton', UPPER, 3., lambda t: melee(0.) if False else low('pistol', t)); make('u_aim_baton', UPPER, 2., lambda t: melee(0.))
    def shield(t, br=0):
        P = stance(g); torso(P, 7, 34, (-8, -12, 0), 0, S(t)); P.fk(); sp = P.P[IX['spine_03']]
        hold(P, np.eye(3), np.array([-.25, sp[1] - .42, sp[2] + .07 + .004 * S(t)]), None, (-.7, .2, -.8))
        return P.grip('l', [.03, sp[1] - .33, sp[2] - .06], (-1, -.12, .15), (0, -.1, 1), (1, -.1, -.5))
    make('u_shield', UPPER, 3., shield)
    def carry(t):
        P = stance(g); torso(P, 12, 10, (-14, 0, 0), 0, S(t)); P.fk(); sp = P.P[IX['spine_03']]
        hold(P, lean(20), np.array([-.17, sp[1] - .33, sp[2] - .14]), None, (-.8, .3, -.6))
        return P.grip('l', [.13, sp[1] - .17, sp[2] + .03], (-.35, -.1, 1), (-.3, -1, 0), (.8, -.2, -.8))
    make('u_carry', UPPER, 3., carry)

    # -- corps entier
    ALL = LOWER + UPPER
    def ground(P, r=.075):
        P.fk(); rad = np.full(len(BONES), r); rad[IX['pelvis']] = .13; rad[IX['spine_02']] = .15; rad[IX['spine_03']] = .16; rad[IX['head']] = .02; rad[IX['neck_01']] = .08
        for q in 'lr':
            rad[IX['foot_' + q]] = gz * .9; rad[IX['ball_' + q]] = .03; rad[IX['hand_' + q]] = .035; rad[IX['thigh_' + q]] = .1; rad[IX['clavicle_' + q]] = .1; rad[IX['upperarm_' + q]] = .07
        hd = P.P[IX['head']] + P.R[IX['head']] @ np.array([0, -.0, .10])
        m = min((P.P[1:, 2] - rad[1:]).min(), hd[2] - .115); return m
    def fall(keys, t):
        """keys : (temps, dict(t=déplacement bassin, os=euler…)) interpolées puis posées au sol"""
        for (t0, a_), (t1, b_) in zip(keys[:-1], keys[1:]):
            if t0 <= t <= t1 + 1e-9:
                break
        u = ss((t - t0) / (t1 - t0)); P = g.pose(); P.t = np.array(a_['t']) * (1 - u) + np.array(b_['t']) * u
        for b in ALL:
            sg = np.array([-1, 1, 1]) if 'arm' in b else np.ones(3)
            A, B_ = quat(eul(*(sg * a_.get(b, (0, 0, 0))))), quat(eul(*(sg * b_.get(b, (0, 0, 0)))))
            if A @ B_ < 0:
                B_ = -B_
            P.loc(b, unq(A * (1 - u) + B_ * u))
        m = ground(P)
        if m < 0 or t > .5:
            P.t[2] -= m * (1 if m < 0 else ss((t - .5) / .15))
        return P
    st = dict(t=(0, 0, -.05), pelvis=(2, -10, 0), spine_01=(4, 6, 0), spine_02=(4, 6, 0), head=(-6, 0, 0), upperarm_l=(38, -20, 28), lowerarm_l=(60, 10, 10), upperarm_r=(38, 20, -28), lowerarm_r=(60, -10, -10), thigh_l=(-14, 6, 0), calf_l=(20, 0, 0), foot_l=(-6, 0, 0), thigh_r=(8, -14, 0), calf_r=(18, 0, 0), foot_r=(-10, 0, 0))
    b1 = dict(t=(0, .10, -.10), pelvis=(-14, -14, 4), spine_01=(-10, 0, 6), spine_02=(-12, 0, 6), spine_03=(-12, 0, 0), head=(20, 0, 0), upperarm_l=(30, -30, 45), lowerarm_l=(50, 0, 0), upperarm_r=(20, 30, -50), lowerarm_r=(60, 0, 0), thigh_l=(-34, 6, 0), calf_l=(50, 0, 0), thigh_r=(-8, -10, 0), calf_r=(40, 0, 0))
    b2 = dict(t=(.03, .52, -.62), pelvis=(-62, -16, 6), spine_01=(4, 0, 4), spine_02=(4, 0, 4), head=(26, 0, 0), upperarm_l=(20, -20, 30), lowerarm_l=(40, 0, 0), upperarm_r=(10, 20, -20), lowerarm_r=(30, 0, 0), thigh_l=(-46, 8, 0), calf_l=(60, 0, 0), foot_l=(14, 0, 0), thigh_r=(-20, -14, 0), calf_r=(30, 0, 0), foot_r=(20, 0, 0))
    b3 = dict(t=(.05, .74, -H + .13), pelvis=(-90, -18, 0), spine_01=(2, 0, 2), spine_02=(0, 0, 2), spine_03=(-2, 0, 0), head=(6, 28, 0), upperarm_l=(0, 0, -34), lowerarm_l=(4, 0, -22), upperarm_r=(0, 0, 6), lowerarm_r=(6, 0, 58), thigh_l=(-26, 16, -6), calf_l=(48, 0, 0), foot_l=(24, 0, 0), thigh_r=(2, -14, 6), calf_r=(4, 0, 0), foot_r=(30, -20, 0))
    make('death1', ALL, 1.0, lambda t: fall([(0, st), (.18, b1), (.52, b2), (.8, b3), (1, b3)], t), False)
    c1 = dict(t=(0, 0, -.22), pelvis=(14, 0, 4), spine_01=(16, 8, 4), spine_02=(16, 8, 4), spine_03=(10, 0, 0), head=(24, 0, 0), upperarm_l=(44, -10, 34), lowerarm_l=(80, 0, 0), upperarm_r=(20, 20, -30), lowerarm_r=(40, 0, 0), thigh_l=(-34, 6, 0), calf_l=(78, 0, 0), thigh_r=(-20, -8, 0), calf_r=(74, 0, 0), foot_l=(-30, 0, 0), foot_r=(-30, 0, 0))
    c2 = dict(t=(-.04, -.12, -H + .50), pelvis=(26, 14, -10), spine_01=(20, 6, -6), spine_02=(18, 6, -6), spine_03=(12, 0, 0), head=(20, 10, 0), upperarm_l=(40, -10, 30), lowerarm_l=(70, 0, 0), upperarm_r=(44, 10, -26), lowerarm_r=(30, 0, 0), thigh_l=(-28, 6, 0), calf_l=(118, 0, 0), thigh_r=(-20, -8, 0), calf_r=(112, 0, 0), foot_l=(20, 0, 0), foot_r=(24, 0, 0))
    c3 = dict(t=(-.10, -.46, -H + .15), pelvis=(88, 18, -8), spine_01=(0, 4, -3), spine_02=(-2, 4, -3), head=(-6, 50, 0), upperarm_l=(2, 0, -72), lowerarm_l=(4, 0, -64), upperarm_r=(-2, 0, 6), lowerarm_r=(2, 0, 16), thigh_l=(-14, 14, 0), calf_l=(52, 0, 0), foot_l=(44, 0, 0), thigh_r=(6, -6, 0), calf_r=(12, 0, 0), foot_r=(50, 0, 0))
    make('death2', ALL, 1.1, lambda t: fall([(0, st), (.22, c1), (.5, c2), (.82, c3), (1, c3)], t), False)
    def down(t):
        q = S(t); d = dict(b3); d['head'] = (24 + 3 * q, 14, 0); d['spine_01'] = (10 + q, 0, 0); d['spine_02'] = (9 + q, 0, 0); d['spine_03'] = (6, 0, 0); d['upperarm_l'] = (48, 20, 34); d['lowerarm_l'] = (92, 30, 0); d['upperarm_r'] = (-14, 10, -20); d['lowerarm_r'] = (62, 0, 0); d['thigh_l'] = (-52 + 3 * q, 10, -4); d['calf_l'] = (92, 0, 0); d['foot_l'] = (16, 0, 0)
        return fall([(0, d), (1, d)], .9)
    make('down', ALL, 2.4, down)
    return C
