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
DUR = dict(pistol=1.45, smg=1.6, shotgun=2.2, rifle=1.9, magnum=2.3, lmg=3.6, launcher=2.8)


def paume(n, d):
    """main décrite par ce que regarde la paume (n) et la direction des métacarpes (d) → (d, côté de l'index)"""
    n = nz(np.array(n, float)); d = nz(np.array(d, float) - n * np.dot(n, d)); return d, np.cross(n, d)
CHA = paume([-.85, -.10, .50], [-.25, -.75, .60]); LEV = paume([-.80, .05, -.55], [-.25, -.90, .30]); OBUS = paume([-.45, -.10, .88], [-.40, -.90, .20]); CHR = paume([-.75, .20, -.60], [-.45, -.85, .25]); GRE = paume([-.90, .05, -.35], [-.20, -.90, .30])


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
    if k == 'smg':                                             # deux chargeurs scotchés : on tire, on retourne, on enfonce, claque sur le levier
        q = bump(t, 0, .12, .82, .98); cl = bump(t, .84, .865, .88, .93); Wr = rz(-8 * q) @ ry(-26 * q - 5 * cl) @ lean(-16 * q); Wp = V(-.01, .02, .035) * q + V(-.008, 0, -.004) * cl
        dn = keyed(t, [(0, 0.), (.18, 0.), (.29, 1.), (.55, 1.), (.63, .1), (.66, 0.), (1, 0.)]); de = bump(t, .26, .36, .48, .58); to = 180 * ss((t - .30) / .22); m = V(.014, -.100, -.080); T = V(0, .010 * dn, -.150 * dn) + V(.045, .02, .02) * de; parts['chargeur'] = (T, ry(to))
        g = bump(t, .05, .17, .68, .76); hc = Wr @ (m + T + V(.016, .006, -.004)) + Wp; c = (Wr @ h + Wp) * (1 - g) + hc * g; d = nz(Wr @ d0 * (1 - g) + Wr @ ry(to * .5) @ CHA[0] * g); u = nz(Wr @ u0 * (1 - g) + Wr @ ry(to * .5) @ CHA[1] * g)
        rr = bump(t, .73, .82, .90, .98); cr = Wr @ keyed(t, [(0, V(.05, -.10, .15)), (.83, V(.05, -.10, .15)), (.87, V(.030, -.085, .080)), (.91, V(.05, -.06, .03)), (1, V(.05, -.06, .03))]) + Wp; c = c * (1 - rr) + cr * rr; parts['culasse'] = (V(0, .045 * bump(t, .10, .16, .855, .875), 0), I); return Wp, Wr, (c, nz(d * (1 - rr) + Wr @ LEV[0] * rr), nz(u * (1 - rr) + Wr @ LEV[1] * rr)), parts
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
        if k == 'lmg': co = sum(bump(t, a, a + .015, a + .02, a + .05) for a in (.90, .945)); Wp = Wp + V(0, 0, -.010) * co; Wr = Wr @ lean(-3 * co)
        parts['chargeur'] = (magp, lean(-25 * path + (360 * ss((t - .47) / .145) if k == 'rifle' else 0)))
        g = bump(t, .06, .19, .70, .80); hc = Wr @ (m + magp) + Wp
        c0 = Wr @ h + Wp; c = c0 * (1 - g) + hc * g
        # culasse actionnée à la fin (main gauche) ou relâchée (pistolet)
        rack = bump(t, .84, .88, .885, .91); parts['culasse'] = (V(0, .045 * (max(rack, 1. if k == 'pistol' and .10 < t < .76 else 0)), 0), I)
        d = nz(Wr @ d0 * (1 - g) + Wr @ CHA[0] * g); u = nz(Wr @ u0 * (1 - g) + Wr @ CHA[1] * g)
        if k == 'pistol': parts['tour_'] = (V(0, -.040, -.004), lean(-720 * ss((t - .79) / .20)))
        else:
            r = bump(t, .74, .83, .89, .97); cr = Wr @ V(.030, -.09 + .045 * rack, .075) + Wp; 
            if k == 'lmg': cr = cr + V(0, -.02, .085) * bump(t, .885, .90, .99, 1.) - V(0, 0, .055) * co; r = bump(t, .74, .83, .965, 1.)
            c = c * (1 - r) + cr * r; d = nz(d * (1 - r) + Wr @ LEV[0] * r); u = nz(u * (1 - r) + Wr @ LEV[1] * r)
        return Wp, Wr, (c, d, u), parts
    if k == 'shotgun':
        q = bump(t, 0, .12, .80, .92); Wr = rz(-6 * q) @ ry(30 * q) @ lean(-14 * q); Wp = V(-.01, .03, .05) * q
        c0 = Wr @ h + Wp; port = Wr @ V(.0, -.085, -.030) + Wp; belt = V(.13, .10, -.30); n = 3; c = c0
        u_ = (t - .10) / .68
        sec = bump(t, .80, .845, .855, .90); Wr = Wr @ lean(24 * sec); Wp = Wp + V(0, .02, -.035) * bump(t, .83, .865, .88, .93) + V(0, 0, .035) * sec; pump = bump(t, .845, .875, .895, .925); c0 = Wr @ h + Wp
        if 0 <= u_ <= 1:
            f = u_ * n % 1; c = keyed(f, [(0, belt), (.38, port + V(0, .03, -.03)), (.55, port + V(0, -.02, .0)), (.72, port + V(0, 0, -.02)), (1, belt)])
            if u_ < .5 / n * .9:
                c = c0 * (1 - ss(u_ * n * 2)) + c * ss(u_ * n * 2)
        elif t > .78:
            e = ss((t - .89) / .10); c = belt * (1 - e) + c0 * e
        else:
            e = ss(t / .10); c = c0 * (1 - e) + belt * e
        g = bump(t, .06, .16, .90, .98); d = nz(Wr @ d0 * (1 - g) + OBUS[0] * g); u = nz(Wr @ u0 * (1 - g) + OBUS[1] * g)
        parts['pompe'] = (V(0, .085 * pump, 0), I); return Wp, Wr, (c, d, u), parts
    if k == 'magnum':
        q = bump(t, 0, .14, .82, .97); o = bump(t, .10, .20, .72, .80); dump = bump(t, .20, .28, .34, .44)
        Wr = rz(-14 * q) @ ry(-18 * q) @ lean(-16 * q - 34 * dump); Wp = V(-.02, .02, .05) * q + V(0, 0, .03) * dump
        cyl = V(.036 * o, 0, -.012 * o); parts['barillet'] = (cyl, ry(-90 * o - 720 * ss((t - .66) / .16))); parts['tour_'] = (V(0, -.045, -.004), lean(-360 * ss((t - .86) / .13))); cc = Wr @ (V(.036, .045, .024)) + Wp; belt = V(.10, .12, -.30); c0 = Wr @ h + Wp
        c = keyed(t, [(0, c0), (.10, Wr @ V(.035, -.03, .02) + Wp), (.34, Wr @ V(.04, -.03, .02) + Wp), (.48, belt), (.62, cc), (.70, cc), (.80, Wr @ V(.035, -.03, .03) + Wp), (.94, c0), (1, c0)])
        g = bump(t, .04, .12, .82, .93); d = nz(Wr @ d0 * (1 - g) + Wr @ CHR[0] * g); u = nz(Wr @ u0 * (1 - g) + Wr @ CHR[1] * g); return Wp, Wr, (c, d, u), parts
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
        g = bump(t, .06, .14, .82, .94); d = nz(Wr @ d0 * (1 - g) + Wr @ GRE[0] * g); u = nz(Wr @ u0 * (1 - g) + Wr @ GRE[1] * g)
        parts['barillet'] = (V(0, 0, 0), ry(tu + 1080 * (1 - (1 - np.clip((t - .845) / .155, 0, 1)) ** 2))); return Wp, Wr, (c, d, u), parts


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

import fpmaudit as FM
CLIPS.update(FM.CLIPS)
NR = lambda k: 60 if k in FM.ARMES else max(N, round(DUR.get(k, 0) * 24))
NT = lambda k: FM.NTIR.get(k, 12)
CACHES = FM.CACHES
