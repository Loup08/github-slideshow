"""Atelier impossible : gestes des quatre inventions (rechargement, tir, repos). Même repère que fpmaudit.py."""
import numpy as np
from rig import nz, rx, ry, rz, lean
from fpmaudit import ss, V, I, TAU, sin, keyed, bump, main, FORE, BELT, CACHE
from fpcurio import O, loc


def paume(n, d):
    n = nz(np.array(n, float)); d = nz(np.array(d, float) - n * np.dot(n, d)); return d, np.cross(n, d)


# ================================================================== LA MACHINE À ÉCRIRE (vieille feuille arrachée, feuille neuve, molette, retour du chariot)
ML_ = np.array([.052, -.066, .126]); MB_ = (-.036, -.112, .100); MC = V(0, -.083, .112); COURSE = .040
MP = paume([-.55, -.45, -.55], [-.60, -.60, .35]); MM = paume([-.95, .05, -.10], [-.10, -.90, .35]); MLV = paume([-.90, -.25, -.10], [-.15, -.85, .45])
def machine(m, t):
    h = (V(.004, -.236, .034), *FORE); tc = lambda k: {f'touches{i}': (V(0, 0, -.0045 * max(0, sin(k + i * 2.1))), I) for i in range(3)}
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {'chariot': (O, I), 'papier': (O, I), 'papier2': (CACHE, I), 'levier': (O, rz(2 * sin(a))), 'sonnette': (O, I), **{f'touches{i}': (O, I) for i in range(3)}}
    if m == 'tir': k = bump(t, 0, .2, .3, 1); return O, I, h, {'chariot': (V(0, 0, .0015 * k), I), 'papier': (V(0, 0, .002 * k), lean(3 * k)), 'papier2': (CACHE, I), **tc(t * TAU)}
    q = bump(t, 0, .11, .87, .99); dg = bump(t, .845, .862, .868, .92); Wr = rz(-9 * q) @ ry(-13 * q - 4 * dg) @ lean(11 * q); Wp = V(-.004, -.010, -.024) * q + V(-.006, 0, 0) * dg
    dx = COURSE * (1 - ss((t - .765) / .085)); D = V(dx, 0, 0); w = lambda x: Wr @ x + Wp; coin = MC + V(.026, -.014, .064)
    tire = 1.0 * ss((t - .165) / .075); dv = V(.050, .030, .135) * tire; m2 = V(0, 0, .055) * (1 - ss((t - .555) / .035)) + V(0, 0, .040) * (1 - ss((t - .63) / .115)); tw = (np.clip((t - .625) / .12, 0, 1) * 2); f = tw % 1 if 0 < tw < 2 else 0.; rot = -32 + 64 * ss(f / .55) if f < .55 else 32 - 64 * ss((f - .55) / .45)
    rot = rot if 0 < tw < 2 else -32; mol = MC + V(.088, 0, .004); lev = ML_ + V(.030, .027, .005)
    c = keyed(t, [(0, w(h[0])), (.125, w(coin + D)), (.165, w(coin + D)), (.24, w(coin + D + V(.050, .030, .135))), (.29, V(.33, .02, .24)), (.375, BELT), (.415, BELT), (.51, w(coin + D + V(.02, .02, .13))), (.555, w(coin + D + V(0, 0, .095))), (.59, w(coin + D + V(0, 0, .040))), (.63, w(mol + D))]) if t < .63 else w(mol + D) if t < .745 else keyed(t, [(.745, w(mol + D)), (.768, w(lev + V(COURSE, 0, 0)))]) if t < .768 else w(lev + V(dx, 0, 0)) if t < .855 else keyed(t, [(.855, w(lev)), (.885, w(lev + V(.03, 0, .01))), (.985, w(h[0])), (1, w(h[0]))])
    a, b = bump(t, .60, .63, .745, .768), ss((t - .745) / .023); R = rx(rot * a); d = nz(MP[0] * (1 - max(a, b)) + R @ MM[0] * a + MLV[0] * b * (1 - a)); u = nz(MP[1] * (1 - max(a, b)) + R @ MM[1] * a + MLV[1] * b * (1 - a)); g = bump(t, .02, .10, .885, .98); lh = main(h, g, Wp, Wr, c, d, u); p = {'chariot': (D, I), 'levier': (D, rz(-26 * bump(t, .755, .775, .845, .88))), **tc(0), 'sonnette': (O, lean(7 * sin(t * 260) * bump(t, .848, .852, .86, .95)))}
    if t < .245: p['papier'] = (D + dv, ry(9 * tire) @ rz(5 * sin(t * 90) * bump(t, .165, .19, .21, .245)))
    elif t < .46: e = (t - .245) / .215; p0 = D + V(.050, .030, .135); p['papier'] = (p0 + Wr.T @ V(.55 * e, .10 * e, .20 * e - .95 * e * e), ry(9 + 190 * e) @ lean(60 * e))
    else: p['papier'] = (CACHE, I)
    if t > .395:
        k = ss((t - .43) / .085); cp = coin + D; p['papier2'] = (loc(Wp, Wr, c, cp) * 1. + D, ry(38 * (1 - k)) @ rz(-20 * (1 - k))) if t < .59 else (D + m2, I)
    else: p['papier2'] = (CACHE, I)
    return Wp, Wr, lh, p


# ================================================================== LA THÉIÈRE (couvercle, deux sucres, elle siffle)
TO = V(0, -.100, .110); TK = TO + V(0, .0355, .0530); TN = V(.081, -.082, .088); TV = .2150
TD = paume([-.62, -.10, -.76], [-.30, -.95, .12]); TS = paume([-.72, -.15, -.62], [-.30, -.92, .20])
def theiere(m, t):
    h = (V(.004, -.236, .020), *FORE); X = {'sucre1': (CACHE, I), 'sucre2': (CACHE, I)}
    if m == 'repos': a = t * TAU; j = abs(sin(t * 60)) * bump(t, .52, .54, .60, .64); return V(0, 0, .0016 * sin(a)), I, h, {'couvercle': (O, lean(2.2 * j)), 'flamme': (V(0, 0, .0006 * sin(9 * a)), I), 'thee': (O, I), **X}
    if m == 'tir': k = bump(t, 0, .10, .3, 1); return O, I, h, {'couvercle': (O, lean(15 * k)), 'flamme': (O, I), **X}
    q = bump(t, 0, .11, .86, .98); fr = bump(t, .755, .79, .85, .89); Wr = rz(-6 * q + 1.6 * fr * sin(t * 210)) @ ry(36 * q + 2.2 * fr * sin(t * 170)) @ lean(14 * q); Wp = V(-.125, -.030, -.020) * q + V(.0015 * sin(t * 230), 0, .002 * sin(t * 190)) * fr
    ou = 82 * (ss((t - .125) / .085) - ss((t - .645) / .065)); w = lambda x: Wr @ x + Wp; bt = TO + V(.008, .004, .094); su = lambda a: TK + lean(a) @ (bt - TK); R = lean(ou * .55); au = TO + V(.030, .010, .125)
    if t < .125: c = keyed(t, [(0, w(h[0])), (.10, w(bt)), (.125, w(bt))])
    elif t < .21: c = w(su(ou))
    elif t < .60: c = keyed(t, [(.21, w(su(82.))), (.25, w(su(82.) + V(.05, 0, .03))), (.35, BELT), (.40, BELT), (.50, w(au)), (.60, w(au + V(0, 0, .004)))])
    elif t < .645: c = keyed(t, [(.60, w(au + V(0, 0, .004))), (.645, w(su(82.) + V(.004, .006, .010)))])
    elif t < .755: c = w(su(ou))
    else: c = keyed(t, [(.755, w(bt)), (.85, w(bt + V(0, 0, .002))), (.88, w(bt + V(.05, -.02, .02))), (.975, w(h[0])), (1, w(h[0]))])
    lid = bump(t, .03, .10, .22, .30) + bump(t, .60, .645, .86, .93); s = bump(t, .22, .30, .60, .645); d = nz(R @ TD[0] * max(.001, lid) + TS[0] * s); u = nz(R @ TD[1] * max(.001, lid) + TS[1] * s); g = bump(t, .02, .10, .88, .97); lh = main(h, g, Wp, Wr, c, d, u)
    p = {'couvercle': (O, lean(ou + 5 * fr * abs(sin(t * 240)))), 'flamme': (O, I), 'thee': (V(0, 0, .0014 * sin(t * 120) * bump(t, .54, .56, .62, .7)), I)}
    for i, (t0, of) in enumerate(((.505, V(-.026, -.020, -.040)), (.56, V(-.026, -.002, -.040)))):
        x = loc(Wp, Wr, c, TO) + of; dep = loc(Wp, Wr, w(au), TO) + of
        if not .375 < t < t0 + .062: p[f'sucre{i + 1}'] = (CACHE, I); continue
        e = (t - t0) / .062; p[f'sucre{i + 1}'] = (x, rz(20 * i)) if e < 0 else (dep * (1 - ss(e)) * V(1, 1, 0) + V(0, 0, dep[2] - (dep[2] - .018) * e * e), rx(230 * e) @ rz(120 * e))
    return Wp, Wr, lh, p


# ================================================================== LE BOCAL (un sachet de piranhas renversé dedans, deux tapes sur la vitre)
BO = V(0, -.075, .118); BR = .068; BV = .2080; BS = V(0, -.36, .03); BP = paume([-.93, -.12, .10], [-.15, -.80, .55]); BT = paume([-.95, -.05, -.10], [-.30, -.75, .58])
def bocal(m, t):
    h = (V(.004, -.262, .078), *FORE); X = {k: (CACHE, I) for k in ('sac', 'vitre_s', 'alevins', 'tombe')}
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {'eau': (V(0, 0, .0006 * sin(3 * a)), rx(1.5 * sin(a)) @ ry(1.2 * sin(2 * a))), **X}
    if m == 'tir': k = (1 - t) * sin(t * 22); return O, I, h, {'eau': (V(0, 0, .002 * k), rx(9 * k)), **X}
    q = bump(t, 0, .12, .87, .99); ta = bump(t, .765, .785, .787, .81) + bump(t, .825, .845, .847, .87); Wr = rz(-6 * q) @ ry(27 * q - 2 * ta) @ lean(12 * q); Wp = V(-.115, -.030, -.040) * q; w = lambda x: Wr @ x + Wp
    ver = BO + V(.062, .004, .118); po = -140 * bump(t, .40, .49, .60, .66); Rb = ry(po); pr = V(.027, .008, -.006); tape = BO + V(.098, .012, .006) - V(.014, 0, 0) * ta
    cs = lambda a: w(ver) + Wr @ ry(a * .62) @ pr
    c = keyed(t, [(0, w(h[0])), (.13, BELT), (.19, BELT), (.36, cs(0)), (.40, cs(0))]) if t < .40 else cs(po) if t < .62 else keyed(t, [(.62, cs(po)), (.69, V(.36, .04, .02)), (.76, w(tape)), (.80, w(tape))]) if t < .76 else w(tape) if t < .87 else keyed(t, [(.87, w(tape)), (.975, w(h[0])), (1, w(h[0]))])
    k = ss((t - .67) / .07); d, u = nz(ry(po * .5) @ BP[0] * (1 - k) + BT[0] * k), nz(ry(po * .5) @ BP[1] * (1 - k) + BT[1] * k); g = bump(t, .02, .11, .88, .97); lh = main(h, g, Wp, Wr, c, d, u); p = dict(X); ev = bump(t, .50, .55, .70, .85); p['eau'] = (V(0, 0, .003 * ev * sin(t * 80)), rx(9 * ev * sin(t * 60)) @ ry(7 * ev * sin(t * 47)))
    if .15 < t < .66: T = loc(Wp, Wr, c, BS) - ry(po * .62) @ pr; T = T if t < .62 else T; b = (T, Rb @ rz(6 * sin(t * 50) * (t < .4))); p['sac'] = b; p['vitre_s'] = b; al = -.030 * 0; p['alevins'] = (T + Rb @ V(0, 0, .040 * ss((t - .44) / .07)), Rb @ rz(14 * sin(t * 75))) if t < .515 else (CACHE, I)
    elif .66 <= t < .80: e = (t - .66) / .14; T0 = loc(Wp, Wr, keyed(.66, [(.62, cs(-140)), (.69, V(.36, .04, .02))]), BS); b = (T0 + Wr.T @ V(.45 * e, .05 * e, .05 * e - 1.2 * e * e), ry(-40 + 300 * e)); p['sac'] = b; p['vitre_s'] = b
    if .50 < t < .60: e = (t - .50) / .10; p['tombe'] = (V(.030 * (1 - ss(e * 1.5)), 0, .092 * (1 - e * e)), lean(-50 - 160 * e) @ ry(90 * e))
    return Wp, Wr, lh, p


# ================================================================== LE BONSAÏ (on l'arrose, il refleurit)
OP = V(0, .030, .092); OA = V(0, -.36, .0); OF = [(-.050, -.046, .150), (-.016, -.086, .160), (.042, -.030, .142), (.034, -.100, .152)]; OS = [.027, .025, .022, .023]; OV = .2000; AR = paume([-.85, -.05, .30], [-.25, -.80, .45])
def bonsai(m, t):
    h = (V(.004, -.226, .036), *FORE); br = lambda k, a: {f'feuill{i}': (O, lean(k * sin(a + i)) @ ry(k * .8 * sin(a * 1.3 + i * 2))) for i in range(4)}
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {**br(2.2, a), 'arrosoir': (CACHE, I)} if False else {**{f'feuill{i}': (O, lean(2.0 * sin(a + i)) @ ry(1.6 * sin(2 * a + i * 2))) for i in range(4)}, 'arrosoir': (CACHE, I)}
    if m == 'tir': k = (1 - t) ** 2; return O, I, h, {**br(13 * k, t * 34), 'arrosoir': (CACHE, I)}
    q = bump(t, 0, .12, .87, .99); fr = bump(t, .60, .66, .76, .88); Wr = rz(-14 * q) @ ry(12 * q + 1.4 * fr * sin(t * 130)) @ lean(9 * q); Wp = V(-.070, -.025, -.045) * q; w = lambda x: Wr @ x + Wp
    vs = bump(t, .36, .43, .58, .64); R = ry(-44 * vs) @ rz(-74) @ lean(4 * sin(t * 40) * (1 - vs)); an = V(.0, .040, .008); cib = OP + V(.082 + .006 * sin(t * 40) * vs, .004 + .012 * sin(t * 28) * vs, .082); ch = lambda: w(cib) + Wr @ R @ an + Wr @ V(.006, 0, 0)
    c = keyed(t, [(0, w(h[0])), (.13, BELT), (.19, BELT), (.35, ch())]) if t < .35 else ch() if t < .62 else keyed(t, [(.62, ch()), (.75, BELT), (.79, BELT), (.975, w(h[0])), (1, w(h[0]))]); g = bump(t, .02, .11, .82, .95); K = ry(-30 * vs); lh = main(h, g, Wp, Wr, c, K @ AR[0], K @ AR[1])
    p = br(1.5 + 9 * fr, t * 60); p['arrosoir'] = (loc(Wp, Wr, c, OA) - R @ an - V(.006, 0, 0), R) if .16 < t < .77 else (CACHE, I); return Wp, Wr, lh, p


ARMES = dict(machine=machine, theiere=theiere, bocal=bocal, bonsai=bonsai)
DUREE = dict(machine=(3.0, .11), theiere=(3.0, .50), bocal=(3.1, .55), bonsai=(3.0, .70))
REPOS = dict(machine=5.0, theiere=5.0, bocal=4.5, bonsai=5.0)
NTIR = dict(machine=4, theiere=12, bocal=14, bonsai=16)
CACHES = dict(machine=['papier2'], theiere=['sucre1', 'sucre2'], bocal=['sac', 'vitre_s', 'alevins', 'tombe'], bonsai=['arrosoir'])
