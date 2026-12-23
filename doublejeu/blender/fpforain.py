"""La Fête foraine : gestes des quatre attractions (rechargement, tir, repos). Même repère que fpmaudit.py."""
import numpy as np
from rig import nz, rx, ry, rz, lean
from fpmaudit import ss, V, I, TAU, sin, keyed, bump, main, chaine, mel, FORE, BELT, CACHE
from fpcurio import O, loc
from fpinvent import paume

mix = lambda A, B, k: (nz(A[0] * (1 - k) + B[0] * k), nz(A[1] * (1 - k) + B[1] * k))
tourne = lambda R, A: (R @ A[0], R @ A[1])


# ================================================================== LE BANDIT MANCHOT (on tire son bras, les rouleaux tournent)
BP_ = V(.0665, -.090, .062); BU = V(.012, 0, .112); BV = .2060; BAX = V(0, -.0836, .0936)        # pivot du bras, boule, viseur, axe des rouleaux
BM = paume([-.42, -.42, -.80], [-.40, -.88, .10])
def bandit(m, t):
    h = (V(.004, -.250, .026), *FORE)
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {'bras': (O, lean(-1.2 + 1.2 * sin(a)))}
    if m == 'tir': k = (1 - t) ** 2 * sin(t * 26); return O, I, h, {'bras': (O, lean(-7 * k))}
    q = bump(t, 0, .13, .88, .99); tir = ss((t - .205) / .135); lache = ss((t - .375) / .050); a = -76 * tir * (1 - lache) + 9 * sin((t - .42) * 95) * bump(t, .405, .425, .43, .52)
    co = bump(t, .30, .345, .36, .44); st = sum(bump(t, x, x + .010, x + .012, x + .05) for x in (.60, .69, .78))
    Wr = rz(-13 * q) @ ry(9 * q + 1.2 * st) @ lean(3 * q - 5 * co); Wp = V(-.045, -.045, .000) * q + V(0, .010, -.008) * co + V(0, 0, -.0025) * st; w = lambda x: Wr @ x + Wp; b = lambda a: w(BP_ + lean(a) @ BU)
    if t < .375: c = keyed(t, [(0, w(h[0])), (.10, w(BP_ + V(.075, .055, .075))), (.17, b(0)), (.20, b(0))]) if t < .20 else b(a)
    else: c = keyed(t, [(.375, w(BP_ + lean(-76) @ BU)), (.43, w(BP_ + lean(-76) @ BU + V(.050, .030, -.010))), (.52, w(V(.110, -.080, -.020))), (.62, w(h[0])), (1, w(h[0]))])
    g = bump(t, .02, .12, .43, .60); d, u = tourne(lean(-26 * ss((t - .20) / .14)), BM); return Wp, Wr, main(h, g, Wp, Wr, c, Wr @ d, Wr @ u), {'bras': (O, lean(a))}


# ================================================================== LE FLIPPER (trois billes dans l'entonnoir, on tire le lance-billes)
FE = V(.074, -.118, .1120); FK = V(.038, .0300, .0760); FV = .2100; FB = V(0, -.36, .05); FC = .040
FMA = paume([-.20, -.10, -.97], [-.42, -.88, .05]); FMP = paume([-.55, -.10, -.80], [-.30, -.92, .18])
def flipper(m, t):
    h = (V(.004, -.262, .032), *FORE); X = {f'bil{i}': (CACHE, I) for i in range(3)}; bat = lambda g, d: {'batg': (O, rz(g)), 'batd': (O, rz(-d))}
    if m == 'repos': a = t * TAU; k = 46 * bump(t, .42, .425, .435, .46); l = 46 * bump(t, .52, .525, .535, .56); return V(0, 0, .0016 * sin(a)), I, h, {'piston': (O, I), **bat(k, l), **X}
    if m == 'tir': k = 52 * bump(t, 0, .06, .22, .45); return O, I, h, {'piston': (V(0, .012 * bump(t, .02, .10, .16, .40), 0), I), **bat(k, k), **X}
    q = bump(t, 0, .12, .88, .99); se = bump(t, .772, .785, .84, .92); Wr = rz(-7 * q + 1.3 * se * sin(t * 190)) @ ry(11 * q + 1.6 * se * sin(t * 160)) @ lean(-11 * q); Wp = V(-.055, -.045, -.022) * q + V(.0016 * sin(t * 210), 0, 0) * se; w = lambda x: Wr @ x + Wp
    haut = FE + V(.006, .004, .066); P = FC * ss((t - .645) / .095); lach = ss((t - .770) / .012)
    c = keyed(t, [(0, w(h[0])), (.13, BELT), (.185, BELT), (.33, w(haut + V(.03, .02, .02))), (.385, w(haut)), (.50, w(haut + V(.002, .002, .004))), (.56, w(FK + V(.055, .040, .045))), (.615, w(FK)), (.645, w(FK))]) if t < .645 else w(FK + V(0, P, 0)) if t < .770 else keyed(t, [(.770, w(FK + V(0, FC, 0))), (.81, w(FK + V(.035, FC + .015, -.006))), (.88, w(V(.115, -.080, -.010))), (.975, w(h[0])), (1, w(h[0]))])
    d, u = mix(FMA, FMP, ss((t - .51) / .09)); g = bump(t, .02, .11, .87, .97); p = {'piston': (V(0, P * (1 - lach) - .004 * bump(t, .775, .782, .785, .80), 0), I), **X, **bat(46 * sum(bump(t, x, x + .008, x + .015, x + .035) for x in (.815, .885)), 46 * sum(bump(t, x, x + .008, x + .015, x + .035) for x in (.85, .915)))}
    lh = main(h, g, Wp, Wr, c, Wr @ d, Wr @ u)
    for i, (t0, of) in enumerate(((.395, V(.003, -.020, -.020)), (.430, V(-.010, -.004, -.018)), (.465, V(.004, .010, -.016)))):
        if t < .16: continue
        if t < t0: p[f'bil{i}'] = (loc(Wp, Wr, c, FB) + of, I); continue
        e = (t - t0) / .075
        if e < 1: x0 = haut - FB + of; x1 = FE - FB + V(0, 0, -.030); r = V(np.cos(e * 9 + i), np.sin(e * 9 + i), 0) * .011 * bump(e, .35, .5, .6, .95); k = min(1, e / .42); p[f'bil{i}'] = (V(x0[0] + (FE[0] - FB[0] - x0[0]) * k, x0[1] + (FE[1] - FB[1] - x0[1]) * k, x0[2] + (.006 + FE[2] - FB[2] - x0[2]) * k * k) + r if e < .42 else V(FE[0] - FB[0], FE[1] - FB[1], FE[2] - FB[2] + .006 - .036 * ((e - .42) / .58) ** 1.5) + r, lean(400 * e))
    return Wp, Wr, lh, p


# ================================================================== LA CHAMBRE NOIRE (plaque brûlée retirée, plaque neuve, deux coups de poire)
CP = V(0, -.0520, .1080); CT = V(.0700, 0, 0); CPO = V(.0790, -.150, .0300); CV = .2020; NS = 7; CRS = .165
CM = paume([-.92, -.05, -.25], [-.18, -.86, .42]); CMP = paume([-.95, -.05, .10], [-.12, -.92, .25])
def chambre(m, t):
    h = (V(.004, -.238, .022), *FORE); souf = lambda s: {'avant': (V(0, s, 0), I), **{f'souf{i}': (V(0, s * (i + 1) / (NS + 1), 0), I) for i in range(NS)}}
    if m == 'repos': a = t * TAU; return V(0, 0, .0016 * sin(a)), I, h, {**souf(.0022 * sin(a)), 'plaque': (O, I), 'plaque2': (CACHE, I), 'poire': (O, lean(1.6 * sin(a)))}
    if m == 'tir': return O, I, h, {**souf(.034 * bump(t, 0, .07, .16, .75)), 'plaque': (V(.004 * bump(t, .05, .15, .2, .5), 0, 0), I), 'plaque2': (CACHE, I), 'poire': (O, lean(9 * (1 - t) * sin(t * 18)))}
    q = bump(t, 0, .12, .88, .99); cl = bump(t, .645, .662, .668, .70); pr = bump(t, .775, .790, .800, .825) + bump(t, .845, .860, .870, .895); Wr = rz(-9 * q) @ ry(-5 * q - 3 * cl) @ lean(5 * q); Wp = V(-.060, -.050, -.010) * q + V(-.006, 0, 0) * cl; w = lambda x: Wr @ x + Wp
    sor = CRS * ss((t - .175) / .085); ent = CRS * (1 - ss((t - .555) / .10)); dx = lambda x: V(x, 0, 0); tab = CP + CT
    if t < .27: c = keyed(t, [(0, w(h[0])), (.10, w(tab + V(.060, .030, -.010))), (.150, w(tab)), (.175, w(tab))]) if t < .175 else w(tab + dx(sor))
    elif t < .555: c = keyed(t, [(.27, w(tab + dx(CRS))), (.32, w(tab + V(.215, .040, -.060))), (.405, BELT), (.45, BELT), (.555, w(tab + dx(CRS)))])
    elif t < .70: c = w(tab + dx(ent)) if t < .672 else w(tab)
    else: c = keyed(t, [(.70, w(tab)), (.725, w(tab + V(.045, -.020, -.030))), (.768, w(CPO)), (.90, w(CPO)), (.925, w(CPO + V(.030, -.010, -.010))), (.985, w(h[0])), (1, w(h[0]))])
    d, u = mix(CM, CMP, ss((t - .70) / .065)); g = bump(t, .02, .11, .90, .98); lh = main(h, g, Wp, Wr, c, Wr @ d, Wr @ u); p = {**souf(.020 * pr), 'poire': (O, I)}
    if t < .27: p['plaque'] = (dx(sor), I)
    elif t < .46: e = (t - .27) / .19; p['plaque'] = (dx(CRS) + Wr.T @ V(.42 * e, .06 * e, .22 * e - 1.25 * e * e), ry(260 * e) @ lean(70 * e))
    else: p['plaque'] = (CACHE, I)
    if t > .43: p['plaque2'] = (loc(Wp, Wr, c, tab) if t < .555 else dx(ent), rz(-26 * (1 - ss((t - .46) / .085))))
    else: p['plaque2'] = (CACHE, I)
    return Wp, Wr, lh, p


# ================================================================== LE PAON (il picore dans un cornet de pop-corn, refait la roue et crie)
PK = [(.004, -.004, .108), (.010, .026, .130), (.024, .024, .154), (.036, .010, .176)]; PL_ = [.0170] * 5; PV = .2100; PG = V(0, -.36, .0); PS = V(.064, .052, .108); PH_ = .055   # PS : dessus du pop-corn sous le bec ; PG : prise du cornet, PH_ plus bas
PBC = [(.004, -.004, .108), (.014, .014, .136), (.034, .044, .128), (PS[0] + .004, PS[1] - .002, PS[2] + .012)]; PCR = [(.004, -.004, .108), (.012, .012, .140), (.020, .008, .172), (.026, .002, .205)]
from fpmaudit import joints
PT = joints(PK, PL_)[-1]; PMA = (nz([-.50, -.96, .06]), nz([-.10, -.02, 1])); PMR = rz(0) @ ry(-6) @ lean(1)   # main autour du cornet, cornet dressé
def paon(m, t):
    h = (V(.004, -.256, .022), *FORE)
    def cou(C, R, bec=0.): e = joints(C, PL_)[-1] - PT; return {**chaine('cou', PK, PL_, C, (0, 1, .2)), 'tete': (e, R), 'bec': (e, R @ lean(-bec))}
    saut = lambda k: float(np.floor(k) + ss((k % 1) / .12))                               # un oiseau bouge la tête par à-coups
    if m == 'repos':
        a = t * TAU; L_ = [-22, 14, -46, -30, -8, -22]; k = t * 5; i = int(min(4, k)); z = L_[i] + (L_[i + 1] - L_[i]) * ss((k - i) / .14); r = [0, 9, -7, 4, 10, 0]; y = r[i] + (r[i + 1] - r[i]) * ss((k - i) / .14)
        C = [PK[0], np.array(PK[1]) + (.0015 * sin(a), 0, 0), np.array(PK[2]) + (.003 * sin(a), .002 * sin(2 * a), 0), np.array(PK[3]) + (.004 * sin(a), .003 * sin(2 * a), .002 * sin(a))]; return V(0, 0, .0016 * sin(a)), I, h, {**cou(C, rz(z) @ ry(y)), 'graines': (CACHE, I)}
    if m == 'tir': k = bump(t, 0, .10, .25, .9); return O, I, h, {**cou(mel(PK, [(.004, -.004, .108), (.012, .030, .126), (.030, .034, .140), (.046, .026, .158)], k), rz(-22 - 12 * k) @ lean(8 * k), 16 * k), 'graines': (CACHE, I)}
    q = bump(t, 0, .12, .88, .99); cr = bump(t, .795, .835, .895, .95); fr = bump(t, .70, .74, .80, .86); Wr = rz(-10 * q + .8 * fr * sin(t * 170)) @ ry(8 * q + 1.0 * fr * sin(t * 140)) @ lean(-4 * q); Wp = V(-.055, -.055, -.012) * q; w = lambda x: Wr @ x + Wp
    d, u = PMA; pal = w(PS - PMR @ V(0, 0, PH_))
    c = keyed(t, [(0, w(h[0])), (.13, BELT), (.185, BELT), (.29, pal + V(.075, .040, -.050)), (.36, pal), (.665, pal), (.72, pal + V(.090, .020, -.050)), (.80, V(.20, .02, -.14)), (.965, w(h[0])), (1, w(h[0]))]); g = bump(t, .02, .13, .72, .95); lh = main(h, g, Wp, Wr, c, d, u)
    pk = sum(bump(t, x, x + .018, x + .024, x + .050) for x in (.392, .458, .524, .590)); app = bump(t, .30, .37, .655, .71); C = mel(mel(PK, PBC, app * (.54 + .46 * pk)), PCR, cr); lac = -22 * (1 - app) - 36 * app
    p = cou(C, rz(lac * (1 - cr) - 14 * cr) @ lean(-34 * app - 34 * pk + 34 * cr), 15 * pk * abs(sin(t * 150)) + 26 * cr); vis = .165 < t < .668
    p['graines'] = (Wr.T @ (c - Wp) - PG, PMR) if vis else (CACHE, I); return Wp, Wr, lh, p


ARMES = dict(bandit=bandit, flipper=flipper, chambre=chambre, paon=paon)
DUREE = dict(bandit=(2.9, .40), flipper=(3.1, .45), chambre=(3.2, .80), paon=(3.1, .36))
REPOS = dict(bandit=5.0, flipper=5.0, chambre=5.0, paon=7.0)
NTIR = dict(bandit=12, flipper=14, chambre=20, paon=10)
CACHES = dict(flipper=['bil0', 'bil1', 'bil2'], chambre=['plaque2'], paon=['graines'])
