"""Animations en vue subjective : trajectoires communes aux bras et aux pièces mobiles de l'arme (t de 0 à 1)."""
import numpy as np
from rig import nz, rx, ry, rz, lean, quat

ss = lambda x: float(np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)))
V = lambda *a: np.array(a, float)
N = 40
# appui de la main gauche au repos : (centre de prise, direction des métacarpes, direction de l'index)
FORE = (nz([-.92, -.38, .10]), nz([-.35, -1, 0])); VERT = (nz([-.45, -1, .10]), nz([0, .15, 1])); PIST = (nz([-.42, -1, .05]), nz([.12, .3, 1]))
HOLD = dict(pistol=(V(.016, -.028, -.022), *PIST), magnum=(V(.017, -.026, -.022), *PIST), smg=(V(.002, -.222, -.012), *VERT), rifle=(V(.004, -.335, .030), *FORE), shotgun=(V(.004, -.360, .012), *FORE), lmg=(V(.004, -.285, .000), *FORE), launcher=(V(.004, -.300, .008), *FORE), baton=(V(.16, .10, -.16), nz([-.3, -1, .4]), nz([0, .2, 1])))
MAG = dict(pistol=V(0, .012, -.085), smg=V(0, -.10, -.10), rifle=V(0, -.11, -.10), lmg=V(-.02, -.08, -.10))
DUR = dict(pistol=1.1, smg=1.7, shotgun=2.2, rifle=1.9, magnum=1.9, lmg=3.6, launcher=2.8)


def keyed(t, ks):
    for (t0, a), (t1, b) in zip(ks[:-1], ks[1:]):
        if t <= t1:
            return a + (b - a) * ss((t - t0) / (t1 - t0))
    return ks[-1][1]


def bump(t, a, b, c, d):
    return ss((t - a) / (b - a)) * (1 - ss((t - c) / (d - c)))


def reload(k, t):
    """→ (position arme, rotation arme, main gauche (c, d, u) dans le monde, {pièce: (T, R)})"""
    h, d0, u0 = HOLD[k]; parts = {}; I = np.eye(3)
    if k in MAG:
        q = bump(t, 0, .14, .80, .98); lift = bump(t, .56, .66, .68, .80)
        Wr = rz(-8 * q) @ ry(-26 * q) @ lean(-20 * q - 5 * lift); Wp = V(-.01, .02, .035) * q + V(0, 0, .012) * lift
        m = MAG[k]; ax = nz([0, .22 if k == 'pistol' else .04, -1]); belt = V(.10, .16, -.34)
        out = keyed(t, [(0, 0.), (.20, 0.), (.31, .16), (1, .16)]); inn = keyed(t, [(0, 1.), (.50, 1.), (.62, .13), (.68, 0.), (1, 0.)])
        gone = t < .47
        # chargeur : sort, disparaît vers la ceinture, revient
        off = ax * (out if gone else .13 * inn if t > .62 else .13) ; world = None
        path = keyed(t, [(0, 0.), (.31, 0.), (.44, 1.), (.49, 1.), (.62, 0.), (1, 0.)])
        magp = off + Wr.T @ (belt * path)
        parts['chargeur'] = (magp, lean(-25 * path))
        g = bump(t, .06, .19, .70, .80); hc = Wr @ (m + magp) + Wp
        c0 = Wr @ h + Wp; c = c0 * (1 - g) + hc * g
        # culasse actionnée à la fin (main gauche) ou relâchée (pistolet)
        rack = bump(t, .84, .88, .885, .91); parts['culasse'] = (V(0, .045 * (max(rack, 1. if k == 'pistol' and .10 < t < .76 else 0)), 0), I)
        d = nz(Wr @ d0 * (1 - g) + Wr @ nz([-.35, -.55, .75]) * g); u = nz(Wr @ u0 * (1 - g) + Wr @ nz([-.35, -.9, -.4]) * g)
        if k != 'pistol':
            r = bump(t, .74, .83, .89, .97); cr = Wr @ V(.030, -.09 + .045 * rack, .075) + Wp; c = c * (1 - r) + cr * r; d = nz(d * (1 - r) + Wr @ nz([-.5, -.8, .1]) * r)
        return Wp, Wr, (c, d, u), parts
    if k == 'shotgun':
        q = bump(t, 0, .12, .80, .92); Wr = rz(-6 * q) @ ry(30 * q) @ lean(-14 * q); Wp = V(-.01, .03, .05) * q
        c0 = Wr @ h + Wp; port = Wr @ V(.0, -.085, -.030) + Wp; belt = V(.13, .10, -.30); n = 3; c = c0
        u_ = (t - .10) / .68
        pump = bump(t, .84, .88, .90, .94)
        if 0 <= u_ <= 1:
            f = u_ * n % 1; c = keyed(f, [(0, belt), (.38, port + V(0, .03, -.03)), (.55, port + V(0, -.02, .0)), (.72, port + V(0, 0, -.02)), (1, belt)])
            if u_ < .5 / n * .9:
                c = c0 * (1 - ss(u_ * n * 2)) + c * ss(u_ * n * 2)
        elif t > .78:
            e = ss((t - .78) / .06); c = belt * (1 - e) + (Wr @ (h + V(0, .085 * pump, 0)) + Wp) * e
        else:
            e = ss(t / .10); c = c0 * (1 - e) + belt * e
        g = bump(t, .06, .16, .74, .83); d = nz(Wr @ d0 * (1 - g) + nz([-.45, -.55, .7]) * g); u = nz(Wr @ u0 * (1 - g) + nz([-.6, -.7, -.3]) * g)
        parts['pompe'] = (V(0, .085 * pump, 0), I); return Wp, Wr, (c, d, u), parts
    if k == 'magnum':
        q = bump(t, 0, .14, .82, .97); o = bump(t, .10, .20, .72, .80); dump = bump(t, .20, .28, .34, .44)
        Wr = rz(-14 * q) @ ry(-18 * q) @ lean(-16 * q - 34 * dump); Wp = V(-.02, .02, .05) * q + V(0, 0, .03) * dump
        cyl = V(.036 * o, 0, -.012 * o); parts['barillet'] = (cyl, ry(-90 * o) @ ry(0)); cc = Wr @ (V(.036, .045, .024)) + Wp; belt = V(.10, .12, -.30); c0 = Wr @ h + Wp
        c = keyed(t, [(0, c0), (.10, Wr @ V(.035, -.03, .02) + Wp), (.34, Wr @ V(.04, -.03, .02) + Wp), (.48, belt), (.62, cc), (.70, cc), (.80, Wr @ V(.035, -.03, .03) + Wp), (.94, c0), (1, c0)])
        g = bump(t, .04, .12, .82, .93); d = nz(Wr @ d0 * (1 - g) + Wr @ nz([-.7, -.55, .45]) * g); u = nz(Wr @ u0 * (1 - g) + Wr @ nz([-.3, -.6, .75]) * g); return Wp, Wr, (c, d, u), parts
    if k == 'launcher':
        q = bump(t, 0, .10, .86, .98); Wr = rz(-10 * q) @ ry(-34 * q) @ lean(-24 * q); Wp = V(-.01, .04, .06) * q; n = 4; u_ = (t - .10) / .74
        port = Wr @ V(.052, -.060, .030) + Wp; belt = V(.14, .10, -.30); c0 = Wr @ h + Wp; tu = 0
        if 0 <= u_ <= 1:
            f = u_ * n % 1; i = int(min(n - 1, u_ * n)); c = keyed(f, [(0, belt), (.40, port + Wr @ V(.03, .05, 0)), (.60, port), (.78, port + Wr @ V(.02, .01, 0)), (1, belt)]); tu = (i + ss((f - .62) / .16)) * 60
            if u_ < .4 / n:
                e = ss(u_ * n / .4); c = c0 * (1 - e) + c * e
        elif t > .84:
            e = ss((t - .84) / .12); c = belt * (1 - e) + c0 * e; tu = n * 60
        else:
            c = c0
        g = bump(t, .06, .14, .82, .94); d = nz(Wr @ d0 * (1 - g) + Wr @ nz([-.75, -.6, .3]) * g); u = nz(Wr @ u0 * (1 - g) + Wr @ nz([-.4, -.5, .8]) * g)
        parts['barillet'] = (V(0, 0, 0), ry(tu)); return Wp, Wr, (c, d, u), parts


def fire(k, t):
    """cycle après le tir (fusil à pompe : on pompe ; sinon petit retour de culasse)"""
    h, d0, u0 = HOLD[k]; I = np.eye(3)
    if k == 'shotgun':
        p = bump(t, .30, .50, .55, .76); w = bump(t, .22, .45, .60, .95); Wr = ry(-7 * w) @ lean(-5 * w); Wp = V(0, 0, -.006) * w; return Wp, Wr, (Wr @ (h + V(0, .085 * p, 0)) + Wp, Wr @ d0, Wr @ u0), {'pompe': (V(0, .085 * p, 0), I)}
    p = bump(t, 0, .2, .3, .9)
    if k in ('magnum', 'launcher'):
        return V(0, 0, 0), I, (h, d0, u0), {'barillet': (V(0, 0, 0), ry(60 * ss(t * 1.6)))}
    return V(0, 0, 0), I, (h, d0, u0), {'culasse': (V(0, {'pistol': .042, 'smg': .05, 'rifle': .05, 'lmg': .06}.get(k, 0) * p, 0), I)}


CLIPS = {k: dict(reload=(DUR[k], lambda t, k=k: reload(k, t)), tir=({'shotgun': .70, 'magnum': .22, 'launcher': .5}.get(k, .09), lambda t, k=k: fire(k, t))) for k in DUR}
