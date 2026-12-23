"""Collection maudite : courbes de repos et animations (rechargements uniques, vie au repos) partagées entre le modelage et le jeu.
Repère : canon vers −Y, haut +Z, main gauche côté +X (visible du joueur)."""
import numpy as np
from rig import nz, rx, ry, rz, lean

ss = lambda x: float(np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)))
V = lambda *a: np.array(a, float); I = np.eye(3); TAU = 2 * np.pi
sin = lambda x: float(np.sin(x))


def keyed(t, ks):
    for (t0, a), (t1, b) in zip(ks[:-1], ks[1:]):
        if t <= t1: return a + (b - a) * ss((t - t0) / (t1 - t0))
    return ks[-1][1]


def bump(t, a, b, c, d): return ss((t - a) / (b - a)) * (1 - ss((t - c) / (d - c)))


def rax(ax, deg):
    ax = nz(ax); a = np.radians(deg); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return I + np.sin(a) * K + (1 - np.cos(a)) * K @ K


# ------------------------------------------------------------------ chaînes souples (tentacules, pattes, corps)
def spline(C, n=120):
    C = np.array(C, float); P = np.vstack([2 * C[0] - C[1], C, 2 * C[-1] - C[-2]]); out = []
    for i in range(1, len(P) - 2):
        for u in np.linspace(0, 1, max(4, n // (len(P) - 3)), endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; out.append(.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u ** 3))
    return np.array(out + [P[-2]])


def joints(C, L):
    """articulations de longueurs fixes L posées le long de la courbe C"""
    S = spline(C); out = [S[0]]; k = 0
    for l in L:
        p = out[-1]
        while k < len(S) - 1 and np.linalg.norm(S[k] - p) < l: k += 1
        d = S[k] - p; e = np.linalg.norm(d); out.append(p + (d / e * l if e > 1e-6 else V(0, 0, -l)))
        if k >= len(S) - 1: S = np.vstack([S, S[-1] + (S[-1] - S[-2]) / (np.linalg.norm(S[-1] - S[-2]) + 1e-9) * .3 * np.arange(1, 9)[:, None] / 8]) 
    return np.array(out)


def reperes(J, up=(0, 0, 1)):
    F = []; u = np.array(up, float)
    for a, b in zip(J[:-1], J[1:]):
        d = nz(b - a); u = u - d * (u @ d); u = u / (np.linalg.norm(u) + 1e-9); F.append(np.stack([d, u, np.cross(d, u)], 1))
    return F


def chaine(nom, C0, L, C, up=(0, 0, 1)):
    """{piece: (T, R)} qui amènent la chaîne du repos C0 à la courbe C"""
    A, B = joints(C0, L), joints(C, L); Fa, Fb = reperes(A, up), reperes(B, up)
    return {f'{nom}{i}': (B[i] - A[i], Fb[i] @ Fa[i].T) for i in range(len(L))}


def mel(A, B, k): return [np.array(a) * (1 - k) + np.array(b) * k for a, b in zip(A, B)]


FORE = (nz([-.92, -.38, .10]), nz([-.35, -1, 0])); VERT = (nz([-.45, -1, .10]), nz([0, .15, 1])); PINCE = (nz([-.5, -.75, .3]), nz([-.4, -.5, .8]))
BELT = V(.12, .14, -.34); CACHE = V(0, .1, -1.2)


def main(h, g, Wp, Wr, c, d=PINCE[0], u=PINCE[1]):
    """mélange prise de repos → position libre (g = 0..1), dans le monde"""
    c0, d0, u0 = h; return (Wr @ c0 + Wp) * (1 - g) + c * g, nz(Wr @ d0 * (1 - g) + Wr @ d * g), nz(Wr @ u0 * (1 - g) + Wr @ u * g)


# ================================================================== LA MURÈNE
MH = V(0, -.285, .052)                                                    # charnière de la mâchoire
MQ = [(.075, .150, -.075), (.055, .185, -.020), (.012, .165, .040), (0, .100, .062)]; ML = [.030] * 5
def murene(m, t):
    h = (V(.004, -.215, .000), *FORE)
    if m == 'repos':
        a = t * TAU; g = .5 + .5 * sin(a); p = {'machoire': (V(0, 0, 0), lean(-5 - 5 * g)), 'tete': (V(0, 0, 0), rz(5 * sin(a)) @ lean(1.5 * sin(2 * a))), 'ouies': (V(.002 * g, 0, 0), I), 'poisson': (CACHE, I)}
        p['machoire'] = (V(0, 0, 0), p['tete'][1] @ p['machoire'][1]); p.update(chaine('queue', MQ[::-1], ML, [(0, .100, .062), (.012, .165, .040), (.055 + .012 * sin(a), .185, -.020 + .01 * sin(a + 1)), (.075 + .02 * sin(a - .8), .150 + .015 * sin(a), -.075)])); return V(0, 0, .0016 * sin(a)), I, h, p
    if m == 'tir':
        k = bump(t, 0, .12, .3, 1); return V(0, 0, 0), I, h, {'machoire': (V(0, 0, 0), lean(-34 * k)), 'tete': (V(0, 0, 0), lean(9 * k)), 'poisson': (CACHE, I)}
    q = bump(t, 0, .12, .86, 1); go = bump(t, .10, .24, .46, .50); sec = bump(t, .50, .53, .72, .82); vib = sec * sin(t * 260)
    Wr = rz(-10 * q + 2.2 * vib) @ ry(-20 * q + 3 * vib) @ lean(10 * q - 6 * go); Wp = V(-.015, .055, .055) * q + V(.002 * vib, 0, .003 * vib)
    mo = 40 * go + 16 * bump(t, .56, .58, .60, .63) + 12 * bump(t, .64, .66, .68, .71); p = {'machoire': (V(0, 0, 0), lean(-mo)), 'tete': (V(0, 0, 0), lean(mo * .35) @ rz(10 * bump(t, .06, .16, .28, .40)))}
    bou = Wr @ V(.012, -.455, .060) + Wp; c = keyed(t, [(0, Wr @ h[0] + Wp), (.16, BELT), (.24, BELT), (.40, bou + V(.03, .0, .055)), (.47, bou + V(.01, .055, .045)), (.51, bou + V(.03, .0, .06)), (.60, V(.10, -.20, .05)), (.72, Wr @ V(.035, -.06, .13) + Wp), (.78, Wr @ V(.03, -.09, .115) + Wp), (.90, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)])
    g = bump(t, .04, .14, .80, .90); lh = main(h, g, Wp, Wr, c, nz([-.50, -.84, -.18]), nz([-.8, .3, .5]))
    f = keyed(t, [(0, 0.), (.46, 0.), (.535, 1.), (1, 1.)]); m_ = Wr.T @ (c - Wp) + V(-.012, -.035, -.045); av = V(0, -.36 + .10 * f, .060)     # le poisson pend de la main puis est avalé
    p['poisson'] = ((m_ if t < .47 else av) - V(0, -.44, .06), lean(-62 + 62 * ss((t - .34) / .1)) @ rz(14 * sin(t * 90) * (1 - f))) if .20 < t < .56 else (CACHE, I)
    p.update(chaine('queue', MQ[::-1], ML, mel([(0, .100, .062), (.012, .165, .040), (.055, .185, -.020), (.075, .150, -.075)], [(0, .100, .062), (.02, .165, .075), (.075, .175, .105), (.10, .12, .12)], sec * (.8 + .2 * sin(t * 90))))); return Wp, Wr, lh, p


# ================================================================== LE KRAKEN (la tentacule recharge à la place du joueur)
KH = V(0, -.055, .026); KL = [.046] * 9
K0 = [(.034, .020, .086), (.058, -.040, .104), (.046, -.120, .100), (.030, -.200, .096), (.050, -.270, .110), (.078, -.300, .140), (.070, -.270, .165)]
def kraken(m, t):
    h = (V(.004, -.225, .012), *FORE)
    def ten(C, z=.35): return chaine('tent', K0, KL, C)
    if m == 'repos':
        a = t * TAU; C = [np.array(p) + V(.010 * sin(a - i * .8), .006 * sin(a - i * .6 + 1), .009 * sin(a - i * .9)) * (i / 6) ** 1.1 * (1 if i else 0) for i, p in enumerate(K0)]; p = ten(C)
        cl = 1 if .46 < t < .50 or .56 < t < .59 else 0; p.update({'oeil': (V(0, 0, 0), rz(16 * sin(a)) @ lean(8 * sin(2 * a))), 'paupiere': (V(0, 0, 0), lean(-70 * cl)), 'manteau': (V(0, 0, .0022 * sin(a * 2)), I), 'canons': (V(0, 0, 0), I), 'cartouches': (CACHE, I), 'douilles': (CACHE, I)}); return V(0, 0, .0018 * sin(a)), I, h, p
    if m == 'tir':
        k = bump(t, 0, .1, .25, 1); C = [np.array(p) + V(.02, .03, .035) * k * (i / 6) * (1 + .4 * sin(t * 20 + i)) for i, p in enumerate(K0)]; p = ten(C); p.update({'paupiere': (V(0, 0, 0), lean(-75 * k)), 'manteau': (V(0, .010 * k, -.004 * k), I), 'cartouches': (CACHE, I), 'douilles': (CACHE, I)}); return V(0, 0, 0), lean(6 * k), h, p
    q = bump(t, 0, .12, .84, .98); o = bump(t, .10, .18, .72, .775); Wr = rz(-8 * q) @ ry(-22 * q) @ lean(-6 * q + 7 * bump(t, .74, .78, .79, .88)); Wp = V(-.02, .04, .045) * q + V(0, 0, -.012) * bump(t, .74, .78, .79, .88)
    Rc = lean(-46 * o); p = {'canons': (V(0, 0, 0), Rc)}; e = np.clip((t - .165) / .16, 0, 1); p['douilles'] = (V(.02 * e, .26 * e, .30 * e - .62 * e * e), lean(260 * e)) if .165 < t < .325 else (CACHE, I)
    hc = KH + Rc @ (h[0] - KH); lh = (Wr @ hc + Wp, nz(Wr @ Rc @ h[1]), nz(Wr @ Rc @ h[2]))
    # la tentacule plonge vers la ceinture, revient avec deux cartouches et les enfonce dans les canons
    cul = KH + Rc @ (V(0, -.050, .062) - KH); ax = Rc @ V(0, 1, 0); bas = Wr.T @ (V(.17, .02, -.26) - Wp)
    B = [(.034, .020, .086), (.085, .015, .085), tuple(bas * .45 + V(.075, .0, .07)), tuple(bas * .75 + V(.03, 0, .02)), tuple(bas), tuple(bas + V(-.02, -.03, -.04)), tuple(bas + V(-.05, -.04, -.03))]
    y = cul + ax * .115; E = [(.034, .020, .086), (.075, .030, .125), tuple(cul * .3 + V(.085, .06, .140)), tuple(cul * .5 + V(.070, .115, .085)), tuple(y + ax * .055 + V(.030, 0, .025)), tuple(y + V(.012, 0, .012)), tuple(y - ax * .02 + V(-.01, 0, -.012))]
    E2 = [E[0], E[1]] + [tuple(np.array(x) - ax * .055 * w) for x, w in zip(E[2:], (.5, .8, 1, 1, 1))]
    w1 = ss((t - .20) / .14); w2 = ss((t - .40) / .15); w3 = ss((t - .57) / .07); w4 = ss((t - .70) / .16); C = mel(mel(mel(mel(K0, B, w1), E, w2), E2, w3), K0, w4)
    C = [np.array(c) + V(.007 * sin(t * 30 - i), 0, .007 * sin(t * 26 - i * 1.1)) * (i / 6) for i, c in enumerate(C)]; J = joints(C, KL); p.update(ten(C)); bout = J[-2]
    if .38 < t < .74:
        pos = bout if w2 < 1 else y - ax * .055 * w3; k = ss((t - .50) / .05); pos = bout * (1 - k) + (y - ax * .055 * w3) * k if t < .645 else cul + ax * .058 * 1.0; Rk = Rc if t > .50 else lean(-80 * (1 - ss((t - .40) / .10)) - 46 * ss((t - .40) / .10)); p['cartouches'] = (pos - V(0, .02, .062), Rk)
    else: p['cartouches'] = (CACHE, I)
    p['oeil'] = (V(0, 0, 0), rz(34 * bump(t, .2, .28, .45, .58)) @ lean(-30 * bump(t, .2, .28, .40, .5))); p['paupiere'] = (V(0, 0, 0), lean(-75 * bump(t, .745, .76, .80, .84))); p['manteau'] = (V(0, 0, .004 * sin(t * 40) * bump(t, .55, .6, .7, .75)), I); return Wp, Wr, lh, p


# ================================================================== L'HORLOGER (on remonte la clé, le coucou sonne la fin)
HK = V(.036, .020, .052); HT = V(0, -.085, -.050); HC = V(0, .062, .058)
def horloger(m, t):
    h = (V(.002, -.225, -.012), *VERT); G = lambda a: {'eng1': (V(0, 0, 0), rx(a)), 'eng2': (V(0, 0, 0), rx(-a * 16 / 11)), 'eng3': (V(0, 0, 0), rx(a * 16 / 9))}; X = {'coucou': (V(0, 0, 0), I), 'volet': (V(0, 0, 0), I)}
    if m == 'repos': a = t * TAU; tic = np.floor(t * 8) + ss(((t * 8) % 1) * 5); return V(0, 0, .0016 * sin(a)), I, h, {**G(tic * 22.5), 'balancier': (V(0, 0, 0), ry(26 * sin(t * TAU * 4))), 'cle': (V(0, 0, 0), I), 'tambour': (V(0, 0, 0), I), **X}
    if m == 'tir': return V(0, 0, 0), I, h, {**G(45 * t), 'tambour': (V(0, 0, 0), ry(36 * ss(t * 1.4))), 'cle': (V(0, 0, 0), rx(-18 * t)), 'balancier': (V(0, 0, 0), ry(20 * sin(t * 6)))}
    q = bump(t, 0, .12, .84, .98); Wr = rz(-24 * q) @ ry(-16 * q) @ lean(-8 * q); Wp = V(-.045, .035, .045) * q; n = 3; u = np.clip((t - .17) / .50, 0, 1) * n; i = min(n - 1, int(u)); f = min(1., u - i); tour = (i + ss(f / .62)) * 180
    if u >= n: tour = n * 180
    poi = -80 + 180 * ss(f / .62) if f < .62 else 100 - 180 * ss((f - .62) / .38); poi = poi if 0 < u < n else (-80 if u <= 0 else 100)
    lch = 0 if f < .62 else sin(np.pi * (f - .62) / .38); cle = HK + V(.052 + .030 * lch * (0 < u < n), 0, 0); c = Wr @ cle + Wp; g = bump(t, .04, .15, .69, .80)
    R = rx(poi * .55); d = nz(R @ V(-.96, -.25, .10)); up = nz(R @ V(0, -.55, .83)); lh = main(h, g, Wp, Wr, c, d, up); k = bump(t, .785, .815, .93, .97); z = abs(sin(t * 95)) * bump(t, .82, .84, .90, .93)
    return Wp, Wr, lh, {**G(-tour * 1.5), 'cle': (V(0, 0, 0), rx(tour)), 'tambour': (V(0, 0, 0), ry(-tour * .67)), 'balancier': (V(0, 0, 0), ry(26 * sin(t * 40))), 'volet': (V(0, 0, 0), lean(112 * k)), 'coucou': (V(0, .030 * k + .010 * z, .001 * z), lean(14 * z))}


# ================================================================== LE CYCLOPE (on change l'œil fatigué)
CO = V(0, -.150, .074)
def cyclope(m, t):
    h = (V(.004, -.205, -.004), *FORE); P = lambda a: {'pauph': (V(0, 0, 0), lean(a)), 'paupb': (V(0, 0, 0), lean(-a * .8))}
    if m == 'repos':
        a = t * TAU; cl = bump(t, .30, .325, .33, .36) + bump(t, .37, .39, .395, .42) + bump(t, .80, .825, .83, .86); rg = keyed(t, [(0, 0.), (.08, 0.), (.13, 38.), (.27, 38.), (.33, -24.), (.50, -24.), (.55, 168.), (.76, 168.), (.82, 0.), (1, 0.)]); return V(0, 0, .0018 * sin(a)), I, h, {'oeil': (V(0, 0, 0), rz(rg) @ lean(6 * sin(3 * a))), **P(-62 * min(1, cl)), 'oeil2': (CACHE, I)}
    if m == 'tir': k = bump(t, 0, .2, .4, 1); return V(0, 0, 0), I, h, {'oeil': (V(0, .002 * k, 0), I), **P(14 * k), 'oeil2': (CACHE, I)}
    q = bump(t, 0, .12, .84, .98); Wr = rz(-12 * q) @ ry(-26 * q) @ lean(12 * q); Wp = V(-.02, .06, .035) * q; pr = Wr @ (CO + V(.030, .010, .040)) + Wp; jet = V(.42, -.10, .16)
    c = keyed(t, [(0, Wr @ h[0] + Wp), (.17, pr), (.23, pr), (.31, pr + V(.05, .02, .09)), (.38, V(.26, .0, .10)), (.48, BELT), (.54, BELT), (.68, pr + V(.03, .0, .07)), (.74, pr), (.79, pr + V(.02, 0, .02)), (.90, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)]); g = bump(t, .05, .15, .80, .92); lh = main(h, g, Wp, Wr, c, nz([-.66, -.70, -.26]), nz([-.70, .45, .55]))
    loc = lambda w: Wr.T @ (w - Wp) - V(.030, .010, .040) - CO; x = loc(c); p = {}
    if t < .225: p['oeil'] = (V(0, 0, 0), rz(10 * sin(t * 60)))
    elif t < .36: p['oeil'] = (x, rx(-200 * (t - .22)))
    elif t < .47: e = (t - .36) / .11; p['oeil'] = (loc(pr) + Wr.T @ (jet * e * 1.4 + V(.1, 0, .05 - .9 * e * e)), rx(600 * e))
    else: p['oeil'] = (CACHE, I)
    p['oeil2'] = (x if t < .74 else V(0, 0, 0), rz(-150 * (1 - ss((t - .60) / .16))) @ rx(30 * (1 - ss((t - .6) / .14)))) if t > .50 else (CACHE, I)
    cl = 26 * bump(t, .13, .17, .74, .78); b = bump(t, .79, .81, .815, .835) + bump(t, .85, .87, .875, .895); p.update(P(cl - 62 * min(1, b))); return Wp, Wr, lh, p


# ================================================================== LA RUCHE (on change le rayon de miel)
RC = V(0, .072, .108); RK = V(0, .010, .062)
def ruche(m, t):
    h = (V(.004, -.225, .002), *FORE)
    def guepes(a, k=1): return {'guepe1': (V(.004 * sin(a), -.05 * (.5 + .5 * sin(a)), .002 * sin(2 * a)) * k, rz(90 * np.cos(a) * .4)), 'guepe2': (V(.0, .035 * sin(a + 2), .022 * sin(a)) * k, rx(50 * sin(a + 1)))}
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {**guepes(a), 'couvercle': (V(0, 0, 0), lean(-1.5 * abs(sin(3 * a)))), 'cadre': (V(0, 0, 0), I), 'cadre2': (CACHE, I)}
    if m == 'tir': k = bump(t, 0, .15, .3, 1); return V(0, 0, 0), I, h, {**guepes(0), 'couvercle': (V(0, 0, 0), lean(-14 * k)), 'cadre2': (CACHE, I)}
    q = bump(t, 0, .11, .86, .98); Wr = rz(-8 * q) @ ry(24 * q) @ lean(12 * q - 5 * bump(t, .80, .83, .84, .90)); Wp = V(-.115, .000, .006) * q + V(0, 0, -.014) * bump(t, .80, .83, .84, .90); o = bump(t, .10, .17, .775, .825)
    cou = Wr @ (V(.02, -.045, .140)) + Wp; pr = Wr @ (RK + V(.020, 0, .080)) + Wp
    c = keyed(t, [(0, Wr @ h[0] + Wp), (.10, cou), (.17, cou + V(.02, .10, .05)), (.22, pr), (.25, pr), (.36, pr + V(.03, .02, .13)), (.46, BELT + V(.06, 0, 0)), (.52, BELT), (.65, pr + V(.02, 0, .12)), (.74, pr), (.78, cou + V(.01, .06, .06)), (.825, cou), (.86, cou), (.95, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)]); g = bump(t, .03, .10, .86, .95); PRU = nz(np.array([-.58, -.10, -.80])); dRU = nz(V(-.42, -.90, .06) - PRU * np.dot(PRU, V(-.42, -.90, .06))); lh = main(h, g, Wp, Wr, c, dRU, np.cross(PRU, dRU))
    x = Wr.T @ (c - Wp) - V(.020, 0, .080) - RK; p = {**guepes(t * 40, 1.3), 'couvercle': (V(0, 0, 0), lean(-108 * o))}
    p['cadre'] = (x if .25 < t else V(0, 0, 0), I) if t < .48 else (CACHE, I); p['cadre2'] = (x if t < .74 else V(0, 0, 0), I) if t > .50 else (CACHE, I); return Wp, Wr, lh, p


# ================================================================== LA MAIN DE GLOIRE (on rallume les doigts au briquet)
GB = V(.0, -.06, .16)
DOIGTS = [((.030, -.050, .118), (.062, -.082, .140), (.078, -.104, .172)), ((.024, -.072, .172), (.036, -.092, .216), (.042, -.108, .252)), ((.006, -.076, .180), (.010, -.098, .232), (.011, -.116, .275)), ((-.013, -.073, .176), (-.018, -.094, .224), (-.022, -.112, .262)), ((-.030, -.064, .164), (-.042, -.082, .200), (-.050, -.096, .230))]
def gloire(m, t):
    h = (V(.15, .06, -.24), nz([-.3, -1, .4]), nz([0, .2, 1]))
    def dg(a, k=1.): return {f'doigt{i}': (V(0, 0, 0), lean(k * (4 * sin(a + i * 1.1) - 3))) for i in range(5)}
    if m == 'repos': a = t * TAU; return V(0, 0, .003 * sin(a)), rz(2 * sin(a)), h, {**dg(a), 'briquet': (CACHE, I), 'capot': (CACHE, I)}
    if m == 'tir': k = bump(t, 0, .22, .35, 1); return V(0, -.05, .01) * k, lean(-20 * k), h, {**dg(0), 'briquet': (CACHE, I), 'capot': (CACHE, I)}
    q = bump(t, 0, .14, .84, .98); Wr = rz(-6 * q) @ ry(8 * q) @ lean(14 * q); Wp = V(.015, .02, -.055) * q
    tips = [Wr @ V(*d[2]) + Wp for d in DOIGTS]; o = V(.012, .010, -.050); ks = [(0, Wr @ h[0] + Wp), (.10, V(.12, .06, -.12)), (.20, V(.13, -.04, .06)), (.32, V(.12, -.06, .10))] + [(.42 + i * .09, tips[i] + o) for i in range(5)] + [(.86, V(.14, -.02, .10)), (.96, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)]; c = keyed(t, ks)
    d, u = nz([-.55, -.80, .25]), nz([-.25, .10, 1.]); g = bump(t, .02, .10, .90, .98); lh = (c, nz(h[1] * (1 - g) + d * g), nz(h[2] * (1 - g) + u * g)); b = Wr.T @ (c + V(-.005, -.012, .012) - Wp) - GB
    p = dg(t * 9, 1.5); vis = .06 < t < .95; p['briquet'] = (b, Wr.T) if vis else (CACHE, I); cap = 128 * bump(t, .24, .29, .85, .88); p['capot'] = (b + Wr.T @ V(0, 0, 0), Wr.T @ ry(cap)) if vis else (CACHE, I); return Wp, Wr, lh, p


# ================================================================== LA VEUVE (fusil de précision : les pattes manœuvrent la culasse)
VP = [[(.026, .034, .050), (.085, .020, .095), (.115, -.020, .060), (.075, -.055, .030)], [(.026, .014, .052), (.080, -.030, .110), (.098, -.095, .080), (.050, -.120, .040)], [(-.022, .030, .054), (-.070, .020, .100), (-.100, -.010, .070), (-.060, -.040, .036)]]
VL = [[float(np.linalg.norm(np.array(a) - np.array(b))) for a, b in zip(p[:-1], p[1:])] for p in VP]
VC = V(.030, .010, .048)
def patte(i, but):
    """cinématique inverse d'une patte de 3 segments : la pointe va en « but »"""
    P0 = [np.array(p, float) for p in VP[i]]; L = VL[i]; P = [p.copy() for p in P0]; b = np.array(but, float); d = b - P0[0]; n = np.linalg.norm(d); b = P0[0] + d * min(1, sum(L) * .985 / n); P[1] += V(0, 0, .02)
    for _ in range(24):
        P[3] = b
        for k in (2, 1, 0): P[k] = P[k + 1] + nz(P[k] - P[k + 1]) * L[k]
        P[0] = P0[0]
        for k in (0, 1, 2): P[k + 1] = P[k] + nz(P[k + 1] - P[k]) * L[k]
    out = {}
    for k in range(3): 
        a, c = nz(P0[k + 1] - P0[k]), nz(P[k + 1] - P[k]); x = np.cross(a, c); s = np.linalg.norm(x); R = rax(x, np.degrees(np.arctan2(s, a @ c))) if s > 1e-6 else I; out[f'patte{i}_{k}'] = (P[k] - P0[k], R)
    return out


def veuve(m, t):
    h = (V(.004, -.300, .010), *FORE); r = [np.array(p[-1]) for p in VP]
    if m == 'repos':
        a = t * TAU; p = {}; tap = abs(sin(t * TAU * 6)) * bump(t, .4, .45, .6, .65)
        p.update(patte(0, r[0] + V(.004 * sin(a), .006 * sin(a + 1), .003 + .016 * tap))); p.update(patte(1, r[1] + V(0, .008 * sin(a + 2), .004 * (1 + sin(a))))); p.update(patte(2, r[2] + V(0, 0, .004 * sin(a)))); p.update({'abdomen': (V(0, 0, 0), lean(3 * sin(a)) @ rz(3 * sin(a + 1))), 'culasse': (V(0, 0, 0), I), 'cocon': (CACHE, I)}); return V(0, 0, .0014 * sin(a)), I, h, p
    def boulon(l, b): return (V(0, .075 * b, 0), ry(-62 * l))       # levée puis recul
    def poignee(l, b): return V(0, .075 * b, 0) + V(0, .022, .054) + ry(-62 * l) @ V(.050, 0, -.012)
    if m == 'tir':
        l = bump(t, .30, .40, .80, .90); b = bump(t, .42, .56, .62, .78); g = bump(t, .16, .30, .90, 1); p = {'culasse': boulon(l, b), 'cocon': (CACHE, I), 'abdomen': (V(0, 0, 0), lean(-8 * b))}; p.update(patte(0, r[0] * (1 - g) + poignee(l, b) * g)); p.update(patte(1, r[1] + V(0, 0, .03) * bump(t, .5, .56, .6, .7))); p.update(patte(2, r[2])); w = bump(t, .2, .4, .75, .95); return V(0, 0, -.004) * w, ry(-5 * w) @ lean(-2 * w), h, p
    q = bump(t, 0, .12, .86, .98); Wr = rz(-9 * q) @ ry(-24 * q) @ lean(-7 * q); Wp = V(-.02, .02, .045) * q; l = bump(t, .14, .19, .76, .82); b = bump(t, .20, .28, .68, .76); g = bump(t, .06, .14, .82, .90)
    fil = V(.045, .115, .020); cha = V(.004, -.020, .078); j = ss((t - .36) / .20); k = ss((t - .56) / .08); pos = fil * (1 - j) + (cha + V(.02, .01, .045)) * j; pos = pos * (1 - k) + cha * k + V(.02, 0, .03) * sin(np.pi * j) * 0; av = .055 * ss((t - .645) / .06); prise = pos + V(.016, .006, .020)
    p = {'culasse': boulon(l, b), 'abdomen': (V(0, 0, 0), lean(-16 * bump(t, .24, .34, .42, .52)))}; p.update(patte(0, r[0] * (1 - g) + poignee(l, b) * g)); a1 = bump(t, .18, .34, .66, .80); p.update(patte(1, r[1] * (1 - a1) + prise * a1)); a2 = bump(t, .44, .56, .66, .78); p.update(patte(2, r[2] * (1 - a2) + (pos + V(-.016, .0, .016)) * a2))
    p['cocon'] = (pos - VC + V(0, -av, -.012 * ss((t - .66) / .05)), rz(70 * (1 - j)) @ lean(-60 * (1 - j))) if .33 < t < .735 else (CACHE, I); return Wp, Wr, (Wr @ h[0] + Wp, Wr @ h[1], Wr @ h[2]), p


# ================================================================== LANCER DE GRENADE (on dégoupille, on arme le bras, on lance ; « reload » = le geste entier)
GO = V(.016, -.006, .024); GP, GL = V(.0275, 0, .0505) + GO, .60                                          # anneau ; instant du lâcher
def grenade(m, t):
    h = (V(.17, .10, -.20), nz([-.3, -1, .4]), nz([0, .2, 1]))
    if m != 'reload': return V(0, .1, -.5), I, (V(.20, .15, -.6), h[1], h[2]), {'cuillere': (V(0, 0, 0), I), 'goupille': (V(0, 0, 0), I), 'corps': (V(0, 0, 0), I)}
    ks = [(0, V(-.02, .10, -.22)), (.17, V(.075, -.030, .050)), (.27, V(.075, -.030, .050)), (.345, V(.060, -.010, .052)), (.50, V(-.085, .200, .215)), (.535, V(-.085, .205, .215)), (GL, V(.050, -.120, .235)), (.69, V(.100, -.120, .060)), (.82, V(.110, .040, -.200)), (1, V(.10, .10, -.34))]; Wp = keyed(t, ks)
    pen = keyed(t, [(0, 20.), (.17, -12.), (.33, -8.), (.50, -72.), (.535, -75.), (GL, 8.), (.70, 62.), (1, 80.)]); lac = keyed(t, [(0, 0.), (.17, -34.), (.34, -38.), (.50, 18.), (GL, 6.), (.72, -28.), (1, -28.)]); Wr = rz(lac) @ ry(keyed(t, [(0, 0.), (.17, 22.), (.36, 26.), (.52, -14.), (GL, 0.), (1, 0.)])) @ lean(pen)
    tire = ss((t - .275) / .075); an = Wr @ (GP + V(.030, .012, .004)) + Wp; loin = an + V(.115, .010, -.012)
    c = keyed(t, [(0, V(.24, .10, -.26)), (.175, an), (.275, an), (.35, loin), (.39, loin + V(.05, -.03, -.05)), (.50, V(.38, -.04, -.20)), (1, V(.26, .14, -.36))]); lh = (c, nz([-.75, -.50, .25]), nz([-.45, .30, .85]))
    tr = Wr.T @ (c - an) if t > .275 else V(0, 0, 0); p = {'corps': (GO, I), 'cuillere': (GO, I), 'goupille': (GO + tr, Wr.T @ rx(40 * tire) @ Wr if t > .275 else I)}
    if t >= GL - 1e-6: p['corps'] = (CACHE, I); p['cuillere'] = (CACHE, I)
    return Wp, Wr, lh, p


ARMES = dict(grenade=grenade, murene=murene, kraken=kraken, horloger=horloger, cyclope=cyclope, ruche=ruche, gloire=gloire, veuve=veuve)
DUREE = dict(grenade=(1.10, .1), murene=(2.3, .32), kraken=(2.4, .55), horloger=(2.5, .10), cyclope=(2.6, .12), ruche=(2.8, .45), gloire=(2.7, .40), veuve=(3.0, 1.25))
REPOS = dict(grenade=1., murene=4.2, kraken=5.0, horloger=2.0, cyclope=7.0, ruche=5.0, gloire=3.6, veuve=5.5)
NTIR = dict(grenade=1, murene=8, kraken=12, horloger=4, cyclope=2, ruche=8, gloire=10, veuve=30)
CACHES = dict(murene=['poisson'], kraken=['cartouches', 'douilles'], cyclope=['oeil2'], ruche=['cadre2'], gloire=['briquet', 'capot'], veuve=['cocon'])
if __name__ == '__main__': import sys; sys.modules['fpmaudit'] = sys.modules['__main__']
import fpcurio as FC; [d.update(e) for d, e in ((ARMES, FC.ARMES), (DUREE, FC.DUREE), (REPOS, FC.REPOS), (NTIR, FC.NTIR), (CACHES, FC.CACHES))]     # deuxième collection
import fpinvent as FN; [d.update(e) for d, e in ((ARMES, FN.ARMES), (DUREE, FN.DUREE), (REPOS, FN.REPOS), (NTIR, FN.NTIR), (CACHES, FN.CACHES))]     # troisième collection
import fpforain as FO; [d.update(e) for d, e in ((ARMES, FO.ARMES), (DUREE, FO.DUREE), (REPOS, FO.REPOS), (NTIR, FO.NTIR), (CACHES, FO.CACHES))]     # quatrième collection
CLIPS = {k: dict(reload=(DUREE[k][0], lambda t, f=f: f('reload', t)), tir=(DUREE[k][1], lambda t, f=f: f('tir', t)), repos=(REPOS[k], lambda t, f=f: f('repos', t))) for k, f in ARMES.items()}

if __name__ == '__main__':          # contrôle : continuité des pistes
    for k, C in CLIPS.items():
        for c, (d, fn) in C.items():
            n = 160; P = [fn(i / n) for i in range(n + 1)]; bad = []
            for a, b in zip(P[:-1], P[1:]):
                bad.append(max(np.abs(a[0] - b[0]).max(), np.abs(a[2][0] - b[2][0]).max()))
            nan = any(not np.isfinite(np.array([x for T, R in p[3].values() for x in (*T, *R.ravel())])).all() for p in P); print(k.ljust(9), c.ljust(6), 'saut max main/arme %.3f' % max(bad), 'boucle %.4f' % np.abs(P[0][2][0] - P[-1][2][0]).max(), 'pièces', len(P[0][3]), 'NaN' if nan else '')
