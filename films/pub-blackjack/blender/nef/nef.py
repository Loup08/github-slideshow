"""La nef : une salle de casino démesurée. Mètres, x à droite, y vers le fond, z en haut. Modules très détaillés, répétés par instances."""
import bpy, math, numpy as np
from mathutils import Matrix, Vector
import matieres as M
from matieres import N
from sculpt import *
LARG, TRAVEE, NT, HET = 11., 9., 9, 6.2   # demi-largeur, longueur d'une travée, nombre, hauteur d'un étage
MATS = {}
def mat(k, f):
    q = (k, M.ARGILE[0])
    if q not in MATS:
        if M.ARGILE[0] and not k.startswith('vol'): MATS[q] = M.matiere('or_')
        else: m = MATS[q] = bpy.data.materials.new(k); b = N(m); f(b)
    return MATS[q]
def lumi(k, col, e):   # surface qui brille
    def f(b): x = b.n('ShaderNodeEmission'); x.inputs[0].default_value = (*col, 1); x.inputs[1].default_value = e; b.out(x)
    m = mat('E_' + k, f); m.cycles.emission_sampling = 'NONE'; return m
def marbre():
    def f(b):
        tc = b.n('ShaderNodeTexCoord'); no = b.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .35; no.inputs['Detail'].default_value = 9; no.inputs['Distortion'].default_value = 2.2; b.l(tc.outputs['Object'], no.inputs['Vector']); v = b.m('ABSOLUTE', b.m('SUBTRACT', no.outputs[0], .5)); q = b.p((.01, .012, .014), .05, Coat_Weight=.4, Coat_Roughness=.02); b.l(b.rampe(v, [(0, (.30, .24, .15)), (.012, (.035, .036, .036)), (.10, (.006, .009, .011)), (.3, (.003, .005, .007))]), q.inputs['Base Color']); b.l(b.mr(b.bruit(.8, 5), .35, .65, .035, .13), q.inputs['Roughness']); b.out(q)
    return mat('marbre', f)
def simple(k, col, r=.5, me=0, **a): return mat(k, lambda b: b.out(b.p(col, r, me, **a)))
def pierre():
    def f(b): q = b.p((.05, .055, .06), .45); u = M.usure(b); b.l(b.rampe(u, [(.2, (.006, .007, .008)), (.5, (.030, .034, .038)), (.85, (.12, .11, .10))]), q.inputs['Base Color']); b.bosse(b.bruit(3, 7), .35, .03, q); b.out(q)
    return mat('pierre', f)
def cuir():
    def f(b): q = b.p((.13, .016, .010), .34, Coat_Weight=.35, Coat_Roughness=.25); u = M.usure(b); b.l(b.rampe(u, [(.2, (.025, .004, .003)), (.55, (.14, .018, .011)), (.9, (.34, .075, .035))]), q.inputs['Base Color']); b.bosse(b.bruit(120, 4), .25, .004, q); b.out(q)
    return mat('cuir', f)
def velours(): return simple('velours', (.16, .006, .012), .85, Sheen_Weight=.8, Sheen_Roughness=.3)
class Mod:   # un module = plusieurs maillages, un par matière
    def __init__(s): s.P = {}
    def __getitem__(s, k): return s.P.setdefault(k, Sculpt())
    def finir(s, nom):
        L = []
        for k, S in s.P.items():
            if not S.V: continue
            v, f = np.concatenate(S.V), np.concatenate(S.F); me = maillage(nom + k, v, f, dict(dore=np.concatenate(S.G), teinte=np.concatenate(S.C)), None, None, conv=False); me.materials.append(dict(or_=lambda: M.matiere('or_'), obsidienne=lambda: M.matiere('obsidienne'), rubis=lambda: M.matiere('rubis'), pierre=pierre, velours=velours, chaud=lambda: lumi('chaud', (1, .55, .20), 4.5), froid=lambda: lumi('froid', (.25, .7, 1), 7), rouge=lambda: lumi('rouge', (1, .06, .04), 9), ecran=ecran, bougie=lambda: lumi('bougie', (1, .62, .28), 30), cristal=cristal, tapis=lambda: simple('tapis', (.006, .115, .062), .9, Sheen_Weight=.10), noir=lambda: simple('noir', (.001, .001, .001), .9), bois=lambda: simple('bois', (.30, .12, .035), .25, Coat_Weight=.7), cuir=cuir, verre=lambda: simple('verre', (.9, .95, 1), .02, Transmission_Weight=1., IOR=1.45), ambre=lambda: simple('ambre', (.62, .20, .02), .06, Coat_Weight=1., Emission_Color=(.9, .28, .03, 1), Emission_Strength=.12), abat=lambda: lumi('abat', (1, .50, .16), 2.2)).get(k, lambda: M.matiere(k))()); L.append(me)
        return L
def ecran():   # écrans des machines : bandes de couleurs changeantes
    def f(b):
        g = b.n('ShaderNodeObjectInfo'); tc = b.n('ShaderNodeTexCoord'); v = b.n('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 2.6; b.l(tc.outputs['Object'], v.inputs['Vector']); h = b.n('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = 1.5; h.inputs['Color'].default_value = (1, .18, .10, 1); b.l(b.m('ADD', b.m('MULTIPLY', b.n('ShaderNodeSeparateColor').outputs[0], 0), b.m('MULTIPLY', g.outputs['Random'], .35)), h.inputs['Hue']); e = b.n('ShaderNodeEmission'); b.l(h.outputs[0], e.inputs[0]); b.l(b.mr(v.outputs['Distance'], 0, .5, 7, 1.2), e.inputs[1]); b.out(e)
    m = mat('ecran', f); m.cycles.emission_sampling = 'NONE'; return m
def cristal(): return simple('cristal', (.9, .93, 1), .05, 1, Emission_Color=(1, .75, .45, 1), Emission_Strength=.25)
def boite(S, a, b, k):   # pavé chanfreiné
    a, b = np.minimum(a, b).astype(float), np.maximum(a, b).astype(float); c, h = (a + b) / 2, (b - a) / 2; e = min(.06, h.min() * .35); V, F = [], []
    for ax in range(3):
        for sg in (1, -1):
            u, w = [i for i in range(3) if i != ax]; q = len(V)
            for su, sw in ((1, 1), (-1, 1), (-1, -1), (1, -1)): p = np.zeros(3); p[ax] = sg * h[ax]; p[u] = su * (h[u] - e); p[w] = sw * (h[w] - e); V.append(c + p)
            n = np.cross(V[q + 1] - V[q], V[q + 2] - V[q]); F.append([q, q + 1, q + 2, q + 3] if n[ax] * sg > 0 else [q + 3, q + 2, q + 1, q])
    S.add(np.array(V), np.array(F), k)
    V2, F2 = [], []   # chanfreins
    from itertools import product
    for ax in range(3):
        u, w = [i for i in range(3) if i != ax]
        for su, sw in product((1, -1), (1, -1)):
            q = len(V2)
            for sa, k_ in ((1, 0), (1, 1), (-1, 1), (-1, 0)): p = np.zeros(3); p[ax] = sa * (h[ax] - e); p[u] = su * (h[u] - e * k_); p[w] = sw * (h[w] - e * (1 - k_)); V2.append(c + p)
            n = np.cross(V2[q + 1] - V2[q], V2[q + 2] - V2[q]); F2.append([q, q + 1, q + 2, q + 3] if n[u] * su + n[w] * sw > 0 else [q + 3, q + 2, q + 1, q])
    S.add(np.array(V2), np.array(F2), k)
def tour(S, P, k, m=64, c=(0, 0, 0), g=0., fl=None):   # profil (r, z) tourné ; fl : cannelures
    P = np.asarray(P, float); th = np.linspace(0, 2 * np.pi, m, endpoint=False); r = P[:, :1] * (1 if fl is None else fl(th)[None] if callable(fl) else 1); r = np.broadcast_to(r, (len(P), m)); S.add(np.stack([r * np.cos(th), r * np.sin(th), np.broadcast_to(P[:, 1:2], r.shape)], -1).reshape(-1, 3) + c, vers_haut(P, m), k, g)
def vers_haut(P, m): f = grid(len(P), m); return f
def tore(S, c, R, r, k, n=72, m=14, strie=0, ns=0, tw=0): q = np.linspace(0, 2 * np.pi, n); S.tube(np.asarray(c) + np.stack([R * np.cos(q), R * np.sin(q), 0 * q], 1), r, k, m, strie=strie, ns=ns, tw=tw)
# ---------- colonne
def colonne(H=25.):
    m = Mod(); z = np.linspace(2.2, H - 3, 60); m['pierre'].tube([(0, 0, x) for x in z], .95 + .06 * np.sin(np.linspace(0, np.pi, 60)), 'pierre', 144, strie=.05, ns=18, side=(1, 0, 0))
    tour(m['pierre'], [(1.9, 0), (1.9, .35), (1.7, .45), (1.7, .9), (1.55, 1.05), (1.35, 1.2), (1.35, 1.7), (1.2, 1.9), (1.1, 2.3)], 'pierre', 48)
    for zc, R, r in ((.42, 1.78, .09), (1.05, 1.52, .10), (1.8, 1.30, .12), (2.25, 1.10, .10), (2.5, 1.06, .05)): tore(m['or_'], (0, 0, zc), R, r, 'or_', strie=.15, ns=6, tw=90)
    for i in range(24): a = 2 * np.pi * i / 24; d = np.array([np.cos(a), np.sin(a), 0]); m['or_'].corne(d * 1.32 + [0, 0, 1.15], d * .5 + [0, 0, 1], 1.5, .16, 'or_', d * -.35, .3, np.cross(d, [0, 0, 1]), 20, 10, lambda t: np.sin(np.pi * t ** .6) ** .8 + .1)
    for b0 in (6.2, 12.4, 18.6):   # bagues à chaque étage
        for dz, R, r in ((-.45, 1.05, .07), (0, 1.02, .16), (.45, 1.05, .07)): tore(m['or_'], (0, 0, b0 + dz), R, r, 'or_', strie=.15, ns=6, tw=80)
        for i in range(12):
            a = 2 * np.pi * i / 12; d = np.array([np.cos(a), np.sin(a), 0]); m['or_' if i % 2 else 'rubis'].plaque(enseigne(('pique', 'coeur', 'trefle', 'carreau')[i % 4]), d * 1.16 + [0, 0, b0], (-d[1], d[0], 0), (0, 0, 1), .17, .04, 'or_' if i % 2 else 'rubis', 'or_' if i % 2 else 'rubis')
            m['or_'].corne(d * 1.05 + [0, 0, b0 + .5], d * .25 + [0, 0, 1], .9, .06, 'or_', d * .1, n=14, m=8)
    for rg, (zc, L, R, nl, out) in enumerate(((H - 3.6, 1.7, 1.0, 18, .55), (H - 2.7, 1.7, 1.15, 18, .75), (H - 1.8, 1.9, 1.3, 24, 1.0))):   # chapiteau de lames recourbées
        for i in range(nl): a = 2 * np.pi * (i + .5 * (rg % 2)) / nl; d = np.array([np.cos(a), np.sin(a), 0]); m['or_'].corne(d * R * .85 + [0, 0, zc], d * .3 + [0, 0, 1], L, .26, 'or_', d * out + [0, 0, -.25], .22, np.cross(d, [0, 0, 1]), 26, 14, lambda t: np.sin(np.pi * t ** .55) ** .7 * (1 - .2 * t) + .15 * (1 - t), strie=.10, ns=4)
    tour(m['pierre'], [(1.0, H - 3), (1.3, H - 1.6), (1.9, H - .5), (2.3, H - .3), (2.3, H), (0, H)], 'pierre', 48); return m.finir('colonne')
# ---------- étage de galerie (une travée)
def etage():
    m = Mod(); L = TRAVEE; H = HET; S, O = m['pierre'], m['or_']   # x : profondeur vers l'extérieur (0 = bord), y : 0..L
    boite(S, (-.3, 0, -.5), (5, L, 0), 'pierre'); boite(S, (-.45, 0, -.12), (-.1, L, .06), 'pierre'); boite(S, (4.6, 0, 0), (5, L, H), 'pierre'); boite(m['velours'], (4.45, 0, 0), (4.6, L, H - .6), 'velours'); m['chaud'].tube([(-.36, y, -.30) for y in np.linspace(0, L, 5)], .035, 'chaud', 8)
    for z, r in ((-.45, .07), (.02, .05), (1.12, .085), (.18, .05)): O.tube([(-.38 if z < 0 else -.2, y, z) for y in np.linspace(0, L, 40)], r, 'or_', 12, strie=.12, ns=5, tw=60)
    for i in range(26):   # balustres
        y = (i + .5) / 26 * L; t = np.linspace(0, 1, 26); O.tube([(-.2, y, .18 + .92 * q) for q in t], .035 + .055 * np.sin(np.pi * t) ** 4 + .03 * np.sin(np.pi * t * 3) ** 2, 'or_', 12)
        if i % 2 == 0: O.corne((-.42, y, -.42), (0, 0, -1), .45, .045, 'or_', (-.1, 0, 0), n=12, m=8)
        if i % 4 == 1: k = (i // 4) % 4; m['rubis' if k % 2 else 'or_'].plaque(enseigne(('pique', 'coeur', 'trefle', 'carreau')[k]), (-.32, y + L / 52, .62), (0, 1, 0), (0, 0, 1), .15, .03, 'rubis' if k % 2 else 'or_', 'or_' if not k % 2 else 'rubis')
    for c in (.5,):   # arc
        t = np.linspace(0, np.pi, 70)
        for r, rr, k in ((1.0, .16, 'or_'), (.94, .06, 'or_'), (1.07, .08, 'or_')): O.tube(np.stack([0 * t - .05, L / 2 + (L / 2 - .9) * r * np.cos(t), H * .42 + H * .48 * r * np.sin(t)], 1), rr, 'or_', 14, strie=.14, ns=5, tw=70)
        m['chaud'].tube(np.stack([0 * t + .12, L / 2 + (L / 2 - 1.15) * np.cos(t), H * .42 + H * .45 * np.sin(t)], 1), .03, 'chaud', 6)
        for i in range(2, 68, 5): d = np.array([0, np.cos(t[i]), np.sin(t[i])]); O.corne((-.08, L / 2 + (L / 2 - .9) * 1.08 * d[1], H * .42 + H * .48 * 1.08 * d[2]), d, .42, .06, 'or_', (-.2, 0, 0), .5, n=12, m=8)
        O.plaque(enseigne('pique'), (-.25, L / 2, H * .94), (0, 1, 0), (0, 0, 1), .42, .09, 'obsidienne' if False else 'or_')
    n = 5
    for i in range(n):   # machines à sous
        y0 = 1.1 + i * (L - 2.2) / n; w = (L - 2.2) / n - .22; y1 = y0 + w; ym = (y0 + y1) / 2; boite(m['velours'], (2.6, y0, 0), (3.6, y1, .9), 'velours'); boite(S, (2.9, y0, .9), (3.6, y1, 2.35), 'pierre'); boite(m['ecran'], (2.86, y0 + .10, 1.05), (2.92, y1 - .10, 1.75), 'ecran'); boite(m['ecran'], (2.86, y0 + .10, 1.86), (2.92, y1 - .10, 2.22), 'ecran')
        for q in (y0, y1): O.tube([(2.75, q, z) for z in np.linspace(0, 2.4, 8)], .05, 'or_', 10, strie=.15, ns=5, tw=20)
        t = np.linspace(0, np.pi, 24); O.tube(np.stack([0 * t + 2.8, ym + w / 2 * np.cos(t), 2.38 + .42 * np.sin(t)], 1), .06, 'or_', 10); m['rouge' if i % 2 else 'chaud'].perle((2.8, ym, 2.95), .11, 'braise', 10); boite(O, (2.45, y0 + .05, .88), (2.95, y1 - .05, .96), 'or_')
        tour(m['velours'], [(0, .72), (.24, .72), (.26, .66), (.22, .60), (.04, .58), (.04, .05), (.22, .03), (.22, 0)][::-1], 'velours', 20, (1.95, ym, 0))
    for y in (L * .25, L * .75): m['or_'].tube([(1.6, y, z) for z in np.linspace(H - .5, H - 1.7, 6)], .03, 'or_', 8); tour(O, [(.05, H - 1.6), (.35, H - 1.95), (.42, H - 2.1)][::-1], 'or_', 24, (1.6, y, 0)); m['bougie'].perle((1.6, y, H - 2.05), .16, 'braise', 12)
    boite(S, (-.1, 0, H - .85), (5, L, H - .5), 'pierre'); return m.finir('etage')
# ---------- voûte
def voute(H=25.):
    m = Mod(); L = TRAVEE; O, S = m['or_'], m['pierre']; t = np.linspace(0, np.pi, 90); hv = 13.
    A = lambda y, k=1.: np.stack([LARG * k * np.cos(t), 0 * t + y, H + hv * k * np.sin(t) ** .85], 1)
    S.tube(A(0), .55, 'pierre', 20, strie=.08, ns=5, side=(0, 1, 0)); O.tube(A(0, .955), .13, 'or_', 14, strie=.15, ns=5, tw=120); O.tube(A(.42, .97), .07, 'or_', 10); O.tube(A(-.42, .97), .07, 'or_', 10); m['chaud'].tube(A(.75, .985), .035, 'chaud', 6); m['chaud'].tube(A(-.75, .985), .035, 'chaud', 6)
    for i in range(6, 85, 6):
        p = A(0, .93)[i]; d = np.array([0, 0, H]) - p; d[1] = 0; d /= np.linalg.norm(d); O.corne(p, d, .9, .10, 'or_', n=14, m=8)
    for s in (1, -1):   # ogives croisées
        q = np.linspace(0, 1, 90); P = np.stack([LARG * np.cos(np.pi * q), L * (q if s > 0 else 1 - q), H + hv * .97 * np.sin(np.pi * q) ** .85], 1); S.tube(P, .30, 'pierre', 14); O.tube(P * [.975, 1, 1] - [0, 0, .28], .08, 'or_', 10, strie=.14, ns=5, tw=100)
    for k in range(1, 12):   # caissons
        if k in (6,): continue
        a = np.pi * k / 12; O.tube([(LARG * np.cos(a), y, H + hv * np.sin(a) ** .85) for y in np.linspace(0, L, 14)], .07, 'or_', 8)
    for y0, y1 in ((0, L),):   # panneaux (sauf au sommet : l'oculus)
        for k in range(12):
            if k in (5, 6): continue
            a = np.linspace(np.pi * k / 12, np.pi * (k + 1) / 12, 6); P = np.array([[(LARG * 1.02 * np.cos(x), y, H + hv * 1.02 * np.sin(x) ** .85) for x in a] for y in (0, L)]).reshape(-1, 3); S.add(P, grid(2, 6, False), 'pierre')
    k = 0
    for i in range(1, 12):
        for y in (L * .25, L * .5, L * .75):
            if i in (5, 6): continue
            a = np.pi * (i + .5) / 12; c = np.array([LARG * .985 * np.cos(a), y, H + hv * .985 * np.sin(a) ** .85]); d = np.array([0, 0, H]) - c; d[1] = 0; d /= np.linalg.norm(d); u = np.array([0, 1., 0]); O.plaque(enseigne(('pique', 'coeur', 'trefle', 'carreau')[k % 4]), c + d * .1, u, np.cross(d, u), .55, .09, 'or_'); k += 1
    return m.finir('voute')
# ---------- lustre
def lustre():
    m = Mod(); O = m['or_']; g = np.random.default_rng(3); C = m['cristal']; OV = np.array([(1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1.5), (0, 0, -1.5)], float); OF = np.array([(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)]); PX = []
    for (R, z, nb) in ((4.6, 0, 44), (3.6, 1.5, 34), (2.6, 2.9, 26), (1.6, 4.2, 16), (.8, 5.3, 10)):
        tore(O, (0, 0, z), R, .10, 'or_', 160, 14, .15, 5, 160); tore(O, (0, 0, z - .22), R * .98, .045, 'or_', 120, 8)
        for i in range(nb):
            a = 2 * np.pi * i / nb; d = np.array([np.cos(a), np.sin(a), 0]); p = d * (R + .12) + [0, 0, z]; O.corne(p, d + [0, 0, -.4], .5, .035, 'or_', d * -.1 + [0, 0, .9], n=14, m=8); q = p + d * .38 + [0, 0, .32]; m['bougie'].perle(q + [0, 0, .12], .055, 'braise', 8, (1, 1, 2.4)); O.perle(q, .06, 'or_', 8, (1, 1, .6))
            for k in range(9): PX.append((p + [0, 0, -.12 - .11 * k], .035 + .012 * (k == 8)))
            a2 = a + np.pi / nb
            for k in range(8): x = k / 7; dd = np.array([np.cos(a + 2 * np.pi / nb * x), np.sin(a + 2 * np.pi / nb * x), 0]); PX.append((dd * R + [0, 0, z - .25 - .45 * np.sin(np.pi * x)], .032))
    for i in range(16):
        a = 2 * np.pi * i / 16; d = np.array([np.cos(a), np.sin(a), 0]); t = np.linspace(0, 1, 40)
        for k in range(60): x = k / 59; PX.append((d * (4.6 * (1 - x) ** 1.4 + .3) + [0, 0, 6.6 * x], .03))
        O.tube(np.stack([(.25 + 4.4 * (1 - t) ** 1.8) * d[0], (.25 + 4.4 * (1 - t) ** 1.8) * d[1], .1 + 6.2 * t], 1), .04, 'or_', 8)
    P = np.array([p for p, _ in PX]); r = np.array([q for _, q in PX]); C.add((P[:, None] + OV[None] * r[:, None, None])[:, OF].reshape(-1, 3), np.arange(len(P) * 24).reshape(-1, 3), 'or_'); O.tube([(0, 0, z) for z in np.linspace(5, 30, 10)], .06, 'or_', 10)
    for i in range(24): a = 2 * np.pi * i / 24; d = np.array([np.cos(a), np.sin(a), 0]); O.corne(d * .5 + [0, 0, -.2], d + [0, 0, -.6], 2.2, .09, 'or_', [0, 0, -.5], n=20, m=10)
    return m.finir('lustre')
# ---------- table ronde avec sa lampe
def table():
    m = Mod(); O = m['or_']; tour(m['tapis'], [(1.12, .92), (0, .93)], 'tapis', 48); tour(m['velours'], [(1.0, .78), (1.30, .80), (1.38, .88), (1.34, .96), (1.2, .97), (1.12, .92)], 'velours', 64); tore(O, (0, 0, .93), 1.12, .02, 'or_', 80, 8); tore(O, (0, 0, .80), 1.30, .03, 'or_', 80, 10, .15, 5, 90)
    t = np.linspace(0, 1, 30); O.tube([(0, 0, .8 * q) for q in t], .16 + .10 * np.sin(t * 9) ** 2 + .35 * (1 - t) ** 6, 'or_', 40, strie=.08, ns=8); tour(O, [(.05, 3.45), (.10, 3.35), (.62, 3.02), (.64, 2.98)][::-1], 'or_', 40); m['bougie'].perle((0, 0, 3.02), .20, 'braise', 14, (1.6, 1.6, .5)); O.tube([(0, 0, z) for z in (3.4, 5, 8, 12)], .02, 'or_', 6)
    g = np.random.default_rng(9)
    for k in range(9): a = g.uniform(0, 6.28); r = g.uniform(.3, .95); [tour(m['rubis' if j % 3 else 'obsidienne'], [(0, .934 + .012 * j), (.045, .934 + .012 * j), (.045, .945 + .012 * j), (0, .945 + .012 * j)], 'rubis', 18, (r * np.cos(a), r * np.sin(a), 0)) for j in range(g.integers(3, 12))]
    return m.finir('table')
# ---------- la grande roulette (rayon 1, à l'échelle voulue)
def roulette():
    m = Mod(); O, S = m['or_'], m['pierre']; n = 37; ROUGE = {32, 19, 21, 25, 34, 27, 36, 30, 23, 5, 16, 1, 14, 9, 18, 7, 12, 3}; ORD = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
    fixe = Mod(); tour(fixe['obsidienne'], [(1.30, -.10), (1.34, .0), (1.32, .10), (1.24, .155), (1.16, .15), (1.10, .11), (.92, .035), (.84, .012)], 'obsidienne', 160); F = fixe['or_']
    for R, z, r in ((1.33, .02, .022), (1.24, .158, .016), (1.10, .112, .008), (.845, .015, .010)): tore(F, (0, 0, z), R, r, 'or_', 200, 14, .16, 5, 200)
    for i in range(16): a = 2 * np.pi * i / 16; d = np.array([np.cos(a), np.sin(a), 0]); F.gemme(d * 1.005 + [0, 0, .073], d * -.38 + [0, 0, 1], .026, 'rubis', 4, .6); F.plaque(enseigne(('pique', 'coeur', 'trefle', 'carreau')[i % 4]), d * 1.285 + [0, 0, .128], np.cross(d, [0, 0, 1]), d * -.7 + [0, 0, .5], .034, .008, 'or_')
    tour(m['obsidienne'], [(.84, .0), (.62, -.028), (.60, -.02), (.56, -.012), (.40, .055), (.22, .10), (.10, .12)], 'obsidienne', 160)
    for i in range(n):   # cases
        a0, a1 = 2 * np.pi * (i + .02) / n, 2 * np.pi * (i + .98) / n; q = np.linspace(a0, a1, 6)
        for r0, z0, r1, z1, dz in ((.835, .006, .715, -.012, .0),): V = [(r * np.cos(a), r * np.sin(a), z + .002) for r, z in ((r0, z0), (r1, z1)) for a in q]; m['tapis' if i == 0 else 'rubis' if ORD[i] in ROUGE else 'obsidienne'].add(np.array(V), grid(2, 6, False)[:, ::-1], 'rubis')
        d = np.array([np.cos(2 * np.pi * i / n), np.sin(2 * np.pi * i / n), 0]); O.tube([d * r + [0, 0, z] for r, z in ((.84, .006), (.715, -.006), (.70, .012), (.61, -.004))], .0045, 'or_', 8); O.perle(d * .84 + [0, 0, .008], .009, 'or_', 8)
    for R, z, r in ((.715, -.008, .006), (.605, -.012, .009), (.40, .057, .007), (.235, .10, .010)): tore(O, (0, 0, z), R, r, 'or_', 160, 12, .15, 5, 160)
    for i in range(24): a = 2 * np.pi * i / 24; d = np.array([np.cos(a), np.sin(a), 0]); O.corne(d * .25 + [0, 0, .096], d + [0, 0, -.38], .33, .020, 'or_', (0, 0, -.01), .4, np.cross(d, [0, 0, 1]), 30, 12, lambda t: np.sin(np.pi * t ** .7) ** .8 + .12, strie=.08, ns=4)
    t = np.linspace(0, 1, 120); O.tube([(0, 0, .10 + .38 * q) for q in t], .03 + .055 * np.sin(np.pi * t * 2.5) ** 2 * (1 - .55 * t) + .09 * (1 - t) ** 8, 'or_', 60, strie=.06, ns=9)
    for i in range(4): a = np.pi / 2 * i; d = np.array([np.cos(a), np.sin(a), 0]); O.tube([d * r + [0, 0, .33 + .02 * np.sin(r * 14)] for r in np.linspace(0, .22, 24)], np.linspace(.014, .010, 24), 'or_', 16); O.perle(d * .235 + [0, 0, .335], .030, 'or_', 20); O.gemme(d * .266 + [0, 0, .335], d, .015, 'braise' if False else 'rubis')
    O.plaque(enseigne('pique'), (0, 0, .54), (1, 0, 0), (0, 0, 1), .062, .016, 'or_'); return fixe.finir('roul_fixe'), m.finir('roul_mobile')
# ---------- volumes de lumière, sans bruit : cônes et nappes qui s'ajoutent à l'image
def vol_mat(col, e, ech=.35):
    def f(m):
        lw = m.n('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; fa = m.m('POWER', m.m('SUBTRACT', 1., lw.outputs['Facing']), 2.4); no = m.n('ShaderNodeTexNoise'); no.noise_dimensions = '4D'; no.inputs['Scale'].default_value = ech; no.inputs['Detail'].default_value = 3; no.name = 'FUMEE'; tc = m.n('ShaderNodeTexCoord'); m.l(tc.outputs['Object'], no.inputs['Vector']); k = m.m('MULTIPLY', m.m('MULTIPLY', fa, m.m('POWER', m.at('teinte').outputs['Fac'], 1.3)), m.m('MULTIPLY', m.mr(no.outputs[0], .3, .7, .55, 1.3), e)); em = m.n('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); m.l(k, em.inputs[1]); tr = m.n('ShaderNodeBsdfTransparent'); ad = m.n('ShaderNodeAddShader'); m.l(em.outputs[0], ad.inputs[0]); m.l(tr.outputs[0], ad.inputs[1]); m.out(ad)
    ma = bpy.data.materials.new('vol'); f(N(ma)); ma.cycles.emission_sampling = 'NONE'; return ma
def faisceau(a, b, r0, r1, col, e, nom='f'):
    a, b = np.asarray(a, float), np.asarray(b, float); S = Sculpt(); t = np.linspace(0, 1, 16); S.tube(a + (b - a) * t[:, None], r0 + (r1 - r0) * t, 'or_', 48, c=1 - t.repeat(48)); me = maillage('vol' + nom, np.concatenate(S.V), np.concatenate(S.F), dict(teinte=np.concatenate(S.C)), conv=False)
    me.materials.append(vol_mat(col, e)); o = pose(me, 'vol' + nom)
    for q in ('visible_diffuse', 'visible_shadow', 'visible_transmission'): setattr(o, q, False)
    return o
def pose(me, nom, loc=(0, 0, 0), rot=(0, 0, 0), sc=1.):
    o = bpy.data.objects.new(nom, me); o.location = loc; o.rotation_euler = rot; o.scale = sc if isinstance(sc, (tuple, list)) else (sc,) * 3; bpy.context.scene.collection.objects.link(o); return o
def batir(tables=True):
    H = 4 * HET + .2; CO, ET, VO, LU = colonne(H), etage(), voute(H), lustre(); Y0 = -2 * TRAVEE; O = {}
    s = Sculpt(); s.add(np.array([(-40, -60, 0), (40, -60, 0), (40, 140, 0), (-40, 140, 0)], float), np.array([[0, 1, 2, 3]]), 'or_'); me = maillage('sol', np.concatenate(s.V), np.concatenate(s.F), {}, conv=False); me.materials.append(marbre()); pose(me, 'sol')
    for i in range(NT + 1):
        y = Y0 + i * TRAVEE
        for sg in (1, -1):
            [pose(m, 'col', (sg * LARG, y, 0), (0, 0, i * 1.3)) for m in CO]
            if i < NT: [pose(m, 'et', (sg * (LARG + .6), y if sg > 0 else y, k * HET), (0, 0, 0), (sg, 1, 1)) for m in ET for k in range(4)]
        if i < NT: [pose(m, 'vo', (0, y, 0)) for m in VO]
    for x, y, z in ((0, 3, 18), (-7, 22, 23), (7, 22, 23)): [pose(m, 'lu', (x, y, z), (0, 0, 0), 1. if x == 0 else .5) for m in LU]
    if tables:
        TA = table()
        for i in range(7):
            for sg in (1, -1): [pose(m, 'ta', (sg * (6.6 + .5 * (i % 2)), -9 + i * 7.2, 0), (0, 0, i)) for m in TA]
    I = Mod(); so = I['or_']   # incrustations d'or au sol
    for x in (-3.1, -2.9, 2.9, 3.1): so.tube([(x, y, .0) for y in np.linspace(-30, 70, 3)], .025, 'or_', 6, flat=.25, side=(1, 0, 0))
    for i in range(22):
        y = -22 + 4 * i; [so.tube(np.array([[c * R, y + d * R, 0] for c, d in zip(np.cos(np.linspace(0, 6.2832, 60)), np.sin(np.linspace(0, 6.2832, 60)))]), .022, 'or_', 6, flat=.25, side=(0, 0, 1)) for R in (1.2, 1.3)]; E = enseigne(('pique', 'coeur', 'trefle', 'carreau')[i % 4]) * .75; so.tube(np.c_[E[:, 0], y + E[:, 1], 0 * E[:, 0]][np.r_[0:len(E), 0, 1]], .03, 'or_', 6, flat=.3, side=(0, 0, 1))
    [pose(m, 'inc') for m in I.finir('inc')]; return O
def lampe(k, p, a, e, col, s=1., ang=40, bl=.6, nom='lampe'):
    l = bpy.data.lights.new(nom, k); l.energy = e; l.color = col
    if k == 'AREA': l.size = s
    else: l.shadow_soft_size = s
    if k == 'SPOT': l.spot_size = math.radians(ang); l.spot_blend = bl
    o = bpy.data.objects.new(nom, l); o.location = p; o.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
