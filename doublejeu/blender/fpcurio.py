"""Cabinet de curiosités : animations des six armes de la deuxième collection (rechargement, tir, repos).
Même repère que fpmaudit.py : canon vers −Y, haut +Z, main gauche côté +X."""
import numpy as np
from rig import nz, rx, ry, rz, lean
from fpmaudit import ss, V, I, TAU, sin, keyed, bump, main, FORE, BELT, CACHE

O = V(0, 0, 0); DESSUS = (nz([-.66, -.70, -.26]), nz([-.70, .45, .55]))


def loc(Wp, Wr, p, piv): return Wr.T @ (p - Wp) - piv          # point du monde → déplacement de la pièce dans le repère de l'arme


# ================================================================== LE CRAPAUD (il gobe les lucioles du bocal)
CB = V(0, -.212, .080); CJ = V(0, -.100, .068); CY = V(0, -.128, .122); CL = V(0, -.36, .03)
def crapaud(m, t):
    h = (V(.004, -.185, -.012), *FORE); X = {'bocal': (CACHE, I), 'vitre_b': (CACHE, I), 'lucioles': (CACHE, I)}
    if m == 'repos':
        a = t * TAU; cl = bump(t, .22, .235, .245, .27) + bump(t, .70, .715, .725, .75) + bump(t, .77, .785, .79, .81)
        return V(0, 0, .0018 * sin(a)), I, h, {'machoire': (O, lean(-1.2 - 1.2 * sin(2 * a))), 'yeux': (V(0, 0, -.004 * min(1, cl)), I), 'paup': (O, lean(38 - 108 * min(1, cl))), 'langue': (O, I), **X}
    if m == 'tir':
        k = bump(t, 0, .12, .30, 1); return O, I, h, {'machoire': (O, lean(-44 * k)), 'yeux': (V(0, 0, -.010 * k), I), 'paup': (O, lean(38 - 92 * k)), 'langue': (V(0, -.012 * k, 0), I), **X}
    q = bump(t, 0, .12, .86, .98); av = bump(t, .60, .63, .66, .72)
    Wr = rz(-30 * q) @ ry(-13 * q) @ lean(9 * q - 5 * bump(t, .455, .475, .50, .56) + 5 * av); Wp = V(.052, .030, .030) * q
    bo = Wr @ (CB + V(0, -.135, .000)) + Wp; mn = V(.044, .010, -.012)
    c = keyed(t, [(0, Wr @ h[0] + Wp), (.15, BELT), (.22, BELT), (.39, bo + mn), (.52, bo + mn + V(.004, -.008, .004)), (.60, bo + mn + V(.05, .02, -.05)), (.73, BELT), (.78, BELT), (.92, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)])
    g = bump(t, .03, .12, .80, .92); lh = main(h, g, Wp, Wr, c, nz([-.80, -.52, .20]), nz([-.35, .25, .90]))
    Rb = rz(-30) @ lean(8 + 66 * bump(t, .28, .40, .54, .64)) @ rz(16 * sin(t * 70) * bump(t, .40, .43, .45, .47)); pb = c - mn; vis = .18 < t < .77
    b = (loc(Wp, Wr, pb, CL), Wr.T @ Rb) if vis else (CACHE, I); e = .150 * bump(t, .452, .474, .490, .525); p = {'bocal': b, 'vitre_b': b, 'langue': (V(0, -e, -.004 * e / .15), rz(5 * sin(t * 160) * bump(t, .47, .475, .50, .525)))}
    if .18 < t < .482: p['lucioles'] = b
    elif t < .528: p['lucioles'] = (CB + V(0, -.02 - e, .0) - CL, I)
    else: p['lucioles'] = (CACHE, I)
    ma = 38 * bump(t, .425, .455, .505, .535) + 7 * bump(t, .565, .585, .59, .61) + 7 * bump(t, .635, .655, .66, .68); sk = bump(t, .56, .585, .60, .63) + bump(t, .63, .655, .67, .71)
    p.update(machoire=(O, lean(-ma)), yeux=(V(0, 0, -.013 * sk), I), paup=(O, lean(38 + 10 * bump(t, .30, .36, .44, .5) - 108 * min(1, sk)))); return Wp, Wr, lh, p


# ================================================================== LA DIVA (accordéon : on actionne le soufflet)
DF = 7; DA = V(0, -.200, .070); DL = V(0, -.262, .074)
def diva(m, t):
    h0 = V(.004, -.222, -.004)
    def corps(d, ouv, touche=0., lu=0.):
        # d : recul de l'avant (soufflet comprimé si > 0) ; ouv : ouverture de la bouche
        p = {f'pli{i}': (V(0, d * (i + 1) / (DF + 1), 0), I) for i in range(DF)}; f = V(0, d, 0)
        p.update(avant=(f, I), levh=(f, lean(ouv * .55)), levb=(f, lean(-ouv)), luette=(f, lean(lu)), touches0=(V(-.0028 * max(0, touche), 0, 0), I), touches1=(V(-.0028 * max(0, -touche), 0, 0), I)); return p
    if m == 'repos':
        a = t * TAU; d = .006 * sin(a); return V(0, 0, .0016 * sin(a)), I, (h0 + V(0, d, 0), *FORE), corps(d, 3 + 3 * sin(a) + 9 * bump(t, .55, .62, .68, .78), sin(a) * (abs(sin(a)) > .9), 6 * sin(3 * a))
    if m == 'tir':
        k = bump(t, 0, .10, .22, .95); d = .046 * k; return O, I, (h0 + V(0, d, 0), *FORE), corps(d, 46 * bump(t, 0, .07, .50, 1) + 3 * sin(t * 90) * (1 - t), sin(t * 14), 30 * sin(t * 45) * (1 - t))
    q = bump(t, 0, .12, .88, 1); d = keyed(t, [(0, 0.), (.13, .0), (.29, -.088), (.42, .046), (.58, -.092), (.72, .046), (.80, -.012), (.88, 0.), (1, 0.)]); u = d / .09
    Wr = rz(-20 * q + 6 * u) @ ry(-24 * q + 4 * u) @ lean(6 * q + 3 * u); Wp = V(.050, .020, .022) * q; c = Wr @ (h0 + V(0, d, 0)) + Wp
    vib = bump(t, .74, .78, .90, .97); ouv = 14 * (bump(t, .15, .19, .27, .30) + bump(t, .44, .48, .56, .59)) + vib * (30 + 5 * sin(t * 120)); to = (1 if int(t * 26) % 2 else -1) * bump(t, .12, .15, .85, .9)
    return Wp, Wr, (c, Wr @ FORE[0], Wr @ FORE[1]), corps(d, ouv, to, 26 * sin(t * 110) * vib)


# ================================================================== LE NARVAL (fusil de précision : on arrache la défense, on en visse une neuve)
NB = V(0, -.178, .060)
def narval(m, t):
    h = (V(.004, -.150, -.006), *FORE)
    def vie(a, n=1., cl=0.): return {'nagg': (O, ry(9 * n * sin(a)) @ rz(7 * n * sin(a + .8))), 'nagd': (O, ry(-9 * n * sin(a)) @ rz(-7 * n * sin(a + .8))), 'queue': (O, lean(4 * n * sin(a - .7))), 'paup': (O, lean(24 - 92 * min(1, cl)))}
    if m == 'repos':
        a = t * TAU; return V(0, 0, .0014 * sin(a)), I, h, {**vie(a, 1, bump(t, .40, .415, .425, .45)), 'defense': (O, I), 'defense2': (CACHE, I)}
    if m == 'tir':
        w = bump(t, .18, .36, .80, 1); av = bump(t, .28, .42, .56, .72); return V(0, 0, -.004) * w, ry(-4 * w) @ lean(2 * w), h, {**vie(t * 9, 1 + w, bump(t, 0, .04, .20, .32)), 'defense': (V(0, .030 * av, 0), ry(120 * ss((t - .30) / .42))), 'defense2': (CACHE, I)}
    q = bump(t, 0, .12, .88, 1); Wr = rz(-15 * q) @ ry(-16 * q) @ lean(9 * q); Wp = V(.062, .070, .004) * q; pr = V(.024, -.062, .016); C = lambda y, a=0.: Wr @ (NB + ry(a) @ (pr + V(0, y, 0))) + Wp
    v1 = 46 * ss((t - .15) / .07); jet = V(.46, -.10, -.16); sort = C(-.13, 0) + V(.10, 0, .03)
    # vissage : la main tourne, lâche, revient, tourne encore
    u = np.clip((t - .705) / .15, 0, 1) * 2; i = min(1, int(u)); f = u - i; tour = (i + ss(f / .62)) * 95; poi = (-48 + 96 * ss(f / .62)) if f < .62 else (48 - 96 * ss((f - .62) / .38)); lch = 0 if f < .62 else sin(np.pi * (f - .62) / .38)
    if u <= 0: poi, lch = -48, 0
    if u >= 2: poi, lch, tour = 48, 0, 190
    pose2 = C(-.15) + V(.13, .02, .04)
    c = keyed(t, [(0, Wr @ h[0] + Wp), (.125, C(0)), (.15, C(0)), (.22, C(0, v1)), (.31, C(-.10, 46)), (.37, sort), (.42, V(.40, -.02, -.05)), (.49, BELT + V(.10, 0, 0)), (.52, BELT + V(.10, 0, 0)), (.61, pose2), (.66, C(-.09, -48)), (.705, C(0, -48))]) if t <= .705 else (C(0, poi) + Wr @ V(.022 * lch, 0, .020 * lch)) * (1 - ss((t - .87) / .09)) + (Wr @ h[0] + Wp) * ss((t - .87) / .09)
    tw = v1 if t < .5 else poi; g = bump(t, .03, .12, .87, .96); lh = main(h, g, Wp, Wr, c, ry(tw * .6) @ nz([-.86, -.24, -.32]), ry(tw * .6) @ nz([-.22, -.95, .10])); p = vie(t * 30, .6 + 1.2 * bump(t, .2, .3, .4, .5), bump(t, .23, .26, .36, .42) + bump(t, .70, .72, .74, .77))
    if t < .335: p['defense'] = (Wr.T @ (c - C(0, v1)) if t > .22 else O, ry(v1))
    elif t < .50: e = (t - .335) / .165; b = Wr.T @ (c - C(0, 46)) if t < .37 else None; b0 = Wr.T @ (sort - C(0, 46)); p['defense'] = (b if b is not None else b0 + Wr.T @ (jet * (e - .2) * 1.9 + V(0, 0, -1.6 * max(0, e - .2) ** 2)), ry(46) @ rz(-60 * max(0, e - .1)) @ lean(-70 * max(0, e - .15)))
    else: p['defense'] = (CACHE, I)
    if t > .515:
        k = ss((t - .53) / .10); Rl = Wr.T @ (rz(-32 * (1 - k)) @ lean(74 * (1 - k)) @ Wr) @ ry(-190 + tour); w = Wr.T @ (c - Wp) - (Wr.T @ (rz(-32 * (1 - k)) @ lean(74 * (1 - k)) @ Wr)) @ (ry(-48) @ pr) - NB; p['defense2'] = ((w if t < .705 else O), Rl)
    else: p['defense2'] = (CACHE, I)
    return Wp, Wr, lh, p


# ================================================================== LE SABLIER (on le retourne, le temps repart)
SC = V(0, -.092, .084)
def _paume(n, d): n = nz(np.array(n, float)); d = nz(np.array(d, float) - n * np.dot(n, d)); return d, np.cross(n, d)
PSB = _paume([-.45, -.05, -.88], [-.55, -.83, -.05])
def sablier(m, t):
    h = (V(.004, -.215, -.006), *FORE)
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {'verre': (O, I), 'cadran': (O, ry(-360 * t)), 'gachette': (O, I)}
    if m == 'tir': return O, I, h, {'verre': (V(0, .0015 * bump(t, 0, .2, .4, 1), 0), I), 'cadran': (O, ry(-30 * t))}
    q = bump(t, 0, .13, .84, .98); cl = bump(t, .635, .655, .67, .74); Wr = rz(-16 * q) @ ry(20 * q) @ lean(6 * q - 6 * cl); Wp = V(-.060, -.020, -.040) * q + V(0, 0, -.010) * cl
    phi = keyed(t, [(0, 0.), (.17, 0.), (.255, 84.)]) if t < .255 else 84 + (540 - 84) * (1 - (1 - np.clip((t - .255) / .385, 0, 1)) ** 2.1); R = lean(-phi)
    hp = lambda a: Wr @ (SC + lean(-a) @ V(.018, .012, .076)) + Wp; fin = Wr @ (SC + V(.018, .010, .080)) + Wp
    c = keyed(t, [(0, Wr @ h[0] + Wp), (.135, hp(0)), (.17, hp(0))]) if t < .17 else hp(phi) if t < .255 else keyed(t, [(.255, hp(84)), (.33, hp(84) + V(.10, .02, .06)), (.52, fin + V(.12, .03, .03)), (.60, fin + V(.01, 0, .05)), (.64, fin), (.70, fin + V(0, 0, -.002)), (.76, fin + V(.03, 0, .03)), (.93, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)])
    g = bump(t, .03, .12, .74, .90); lh = main(h, g, Wp, Wr, c, *PSB); return Wp, Wr, lh, {'verre': (O, R), 'cadran': (O, ry(-900 * ss((t - .2) / .5)))}


# ================================================================== LE GRAMOPHONE (nouvelle pile de disques, manivelle, aiguille)
GC = V(0, -.040, .092); GT = V(-.052, .030, .108); GM = V(.050, -.040, .040)
def gramophone(m, t):
    h = (V(.004, -.200, -.006), *FORE)
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {'bras': (O, lean(.8 * abs(sin(4 * a)))), 'manivelle': (O, rx(-360 * t)), 'pile': (CACHE, I), 'plateau': (O, rz(-720 * t))}
    if m == 'tir': k = bump(t, 0, .15, .35, 1); return O, I, h, {'bras': (O, rz(9 * k) @ lean(-7 * k)), 'manivelle': (O, rx(-70 * t)), 'pile': (CACHE, I), 'plateau': (O, rz(-240 * t))}
    q = bump(t, 0, .12, .88, .99); po = bump(t, .485, .505, .52, .57); Wr = rz(-16 * q) @ ry(-20 * q) @ lean(-13 * q - 3 * po); Wp = V(.060, -.030, -.052) * q + V(0, 0, -.007) * po
    br = 62 * bump(t, .10, .16, .845, .885); lv = -9 * bump(t, .08, .10, .15, .18) - 9 * bump(t, .84, .85, .865, .885)
    tete = lambda b: Wr @ (GT + rz(b) @ (V(.052, -.052, .012))) + Wp; dep = V(.050, .012, .010); axe = Wr @ (GC + V(0, 0, .012)) + Wp
    n = 3; u = np.clip((t - .60) / .215, 0, 1); tour = n * 360 * (u + .10 * np.sin(np.pi * u)) if 0 < u < 1 else n * 360 * u; mp = lambda a: Wr @ (GM + rx(-a) @ V(.034, 0, .034)) + Wp
    ks = [(0, Wr @ h[0] + Wp), (.085, tete(0) + V(.012, .01, .012)), (.165, tete(62) + V(.012, .01, .012)), (.26, BELT), (.32, BELT), (.43, axe + dep + V(.02, 0, .10)), (.475, axe + dep + V(0, 0, .055)), (.505, axe + dep), (.53, axe + dep + V(.02, .0, .01)), (.60, mp(0))]
    if t < .60: c = keyed(t, ks)
    elif t < .815: c = mp(tour)
    else: c = keyed(t, [(.815, mp(0)), (.845, tete(62) + V(.012, .01, .012)), (.885, tete(0) + V(.012, .01, .012)), (.97, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)])
    cr = bump(t, .54, .60, .80, .84); g = bump(t, .02, .08, .89, .97); d = nz(nz([-.62, -.62, -.42]) * (1 - cr) + nz([-.95, -.22, .05]) * cr); uu = nz(nz([-.60, .60, .40]) * (1 - cr) + nz([-.05, -.55, .83]) * cr); lh = main(h, g, Wp, Wr, c, d, uu)
    p = {'bras': (O, rz(br) @ lean(lv)), 'manivelle': (O, rx(-tour)), 'plateau': (O, rz(-1440 * ss((t - .58) / .42)))}
    if .28 < t < .505: k = ss((t - .36) / .10); p['pile'] = (loc(Wp, Wr, c - dep + V(0, 0, 0), GC + V(0, 0, .012)), Wr.T @ (rz(-20) @ ry(62 * (1 - k)) @ lean(20 * (1 - k))) @ (I if k < 1 else I) if k < .999 else I)
    elif t >= .505: p['pile'] = (O, rz(-1440 * ss((t - .58) / .42)))
    else: p['pile'] = (CACHE, I)
    if .36 < t < .505: k = ss((t - .36) / .10); R = rz(-20 * (1 - k)) @ ry(62 * (1 - k)) @ lean(20 * (1 - k)); p['pile'] = (p['pile'][0], (Wr.T @ R @ Wr) if k < 1 else I)
    return Wp, Wr, lh, p


# ================================================================== LE PLANÉTAIRE (une étoile neuve au cœur des anneaux)
PC = V(0, -.262, .080)
def planetaire(m, t):
    h = (V(.004, -.150, -.006), *FORE)
    if m == 'repos': a = t * TAU; return V(0, 0, .0018 * sin(a)), I, h, {'noyau': (V(0, 0, .002 * sin(2 * a)), I), 'noyau2': (CACHE, I), 'levier': (O, I)}
    if m == 'tir': k = bump(t, 0, .10, .25, 1); return O, I, h, {'noyau': (V(0, -.02 * k, 0), I), 'levier': (O, lean(24 * k)), 'noyau2': (CACHE, I)}
    q = bump(t, 0, .12, .88, .99); ch = bump(t, .56, .585, .60, .68); Wr = rz(-4 * q) @ ry(-14 * q) @ lean(8 * q - 4 * ch); Wp = V(-.010, .040, -.016) * q; ce = Wr @ PC + Wp; mn = V(.030, .024, -.004); lat = Wr @ V(1, .1, .1)
    c = keyed(t, [(0, Wr @ h[0] + Wp), (.10, Wr @ V(.034, .012, .126) + Wp), (.145, Wr @ V(.034, .040, .112) + Wp), (.25, BELT), (.32, BELT), (.44, ce + mn + lat * .15 + V(0, 0, .03)), (.50, ce + mn + lat * .085), (.575, ce + mn + lat * .012), (.615, ce + mn + lat * .02), (.67, ce + lat * .115 + V(0, .02, .05)), (.715, ce + lat * .080 + V(0, .0, .075)), (.765, ce + lat * .090 + V(0, .02, -.075)), (.92, Wr @ h[0] + Wp), (1, Wr @ h[0] + Wp)])
    g = bump(t, .03, .10, .78, .92); lh = main(h, g, Wp, Wr, c, nz([-.33, -.93, .10]), nz([-.18, -.02, .98]))
    p = {'levier': (O, lean(62 * bump(t, .10, .145, .57, .62))), 'noyau': (O, I)}; p['noyau2'] = (loc(Wp, Wr, c - mn, PC), I) if .29 < t < .585 else (O, I) if t >= .585 else (CACHE, I); return Wp, Wr, lh, p


def cadre(f, th, piv, sh=(0, 0, 0), e=(0, .13, .86, .99), incl=0.):
    """présente l'arme de profil pendant le rechargement : tout l'ensemble (arme et main gauche) pivote autour de piv"""
    piv, sh = V(*piv), V(*sh)
    def g(m, t):
        Wp, Wr, lh, p = f(m, t)
        if m != 'reload': return Wp, Wr, lh, p
        q = bump(t, *e); G = ry(-incl * q) @ rz(-th * q); mv = lambda x: G @ (x - piv) + piv + sh * q; return mv(Wp), G @ Wr, (mv(lh[0]), G @ lh[1], G @ lh[2]), p
    return g


ARMES = dict(crapaud=cadre(crapaud, 26, (0, -.14, .04), (.005, 0, 0)), diva=cadre(diva, 40, (0, -.16, .06), (.01, -.02, 0)), narval=cadre(narval, 24, (0, -.16, .06), (.0, -.05, -.005)),
             sablier=cadre(sablier, 30, (0, -.10, .06), (-.01, -.05, -.015)), gramophone=cadre(gramophone, 28, (0, -.08, .06), (0, -.03, -.01)), planetaire=cadre(planetaire, 36, (0, -.18, .06), (.02, -.01, 0)))
DUREE = dict(crapaud=(2.9, .42), diva=(2.6, .60), narval=(3.3, 1.30), sablier=(2.2, .10), gramophone=(3.0, .36), planetaire=(3.1, .60))
REPOS = dict(crapaud=5.0, diva=4.0, narval=5.0, sablier=6.0, gramophone=4.0, planetaire=4.5)
NTIR = dict(crapaud=10, diva=16, narval=32, sablier=3, gramophone=10, planetaire=12)
CACHES = dict(crapaud=['bocal', 'vitre_b', 'lucioles'], narval=['defense2'], gramophone=['pile'], planetaire=['noyau2'])
