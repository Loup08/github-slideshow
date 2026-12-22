"""La grande salle du second film : perron, allée de marbre, machines, tables, alcôve du blackjack.  python casino.py <textures> <sortie> [--preview vues] [--bake groupes] [--export]
Reprend les outils et les jeux de build.py.  Repère : x à droite, y vers le fond, z en haut, sol à 0 ; le perron est à z = LAND, la porte en y = 0."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(HERE, 'build.py')).read().split('\nt0 = time.time(); room()')[0]
SUBS = [("enumerate(((-.86, .3, 'blue'), (0, 0, 'red'), (.86, -.3, 'violet')))", 'SLOTS'), ("BASE @ T(x, .12 if x else 0, 0) @ R(ry); cm = mat('cab_' + k", "BASE @ T(x, 0, 0) @ R(ry); cm = mat('cab_' + k"), ("BASE = B0; stool(x * 1.05 + (.05 if x > 0 else -.05 if x < 0 else 0), -.78, h=.6) if x else None", 'BASE = B0; stool(x, -.80, h=.6)'), ("spot(0, -1.9, 3.7, 95, 60, r=.25, rot=(.62, 0, 0)); point(0, -.7, 1.5, 3, '#ffd0a0', .2)", 'slotlight()'),
        ('enumerate(((-.52, .2), (.52, -.2)))', 'VPOK'), ("BASE = B0; stool(x * 1.35, -.85, h=.6)", 'BASE = B0; stool(x, -.86, h=.6)'), ('5.4 - z', 'CEIL - z'), ('BASE = T(HX, 0, 0); L = 9', 'BASE = T(0, 0, LAND); L = 9')]
for a, b in SUBS: assert SRC.count(a) == 1, (SRC.count(a), a); SRC = SRC.replace(a, b)
LAND, CEIL, HW, YL, HZ, COLX = .96, 8.2, 10.0, 40.0, 6.4, 7.9; AY, AR = 41.2, 5.3   # alcôve : centre et rayon
exec(SRC); HX = 0; KL = 3.2
MARBF = mat('marblef', r=.12, img='marble', coat=.4); VAULT = mat('vault', '#3a1110', .7); PANEL = mat('panel', '#2a0b10', .6); NEON = mat('E_neon', '#ff3050', .4, emit='#ff2a48', es=6); RUN = mat('runner', '#6d0a18', .95)
#         x      y     rotation : le croupier est du côté +y local
ST = {0: (-4.7, 16.9, 60), 1: (4.7, 20.3, -60), 2: (0, 0, 0), 3: (-4.7, 23.9, 60), 4: (-5.1, 30.5, 74), 5: (4.7, 27.3, -60), 6: (4.8, 33.8, -72), 7: (0, AY - .2, 0)}
SLOTS = VPOK = []
def slotlight(): [spot(x, -1.7, 3.6, 34, 80, r=.25, rot=(.5, 0, 0)) for x in (-1.5, 1.5)]; [point(x, -.80, 1.45, 1.1, c, .25) for x, c in ((-1.9, '#ff5a70'), (-.6, '#ffb060'), (.7, '#6a8cff'), (1.9, '#ff5a70'))]
def arch(half, open_=True):
    global CUR
    w, h0 = 1.95, 2.55; pts = [(-w, 1.12), (-w, h0)] + [(-w * math.cos(a / 40 * math.pi), h0 + 1.75 * math.sin(a / 40 * math.pi)) for a in range(1, 40)] + [(w, h0), (w, 1.12)]
    tube([(x, -.02, z) for x, z in pts], 0, GOLD, prof=[(.09, 0), (.085, .05), (.045, .075), (.02, .045), (-.02, .05), (-.05, .085), (-.085, .05), (-.09, 0)])
    for s in (-1, 1):
        n = 54; V = []; F = []; x0, x1 = s * 1.86, s * .62
        for zi in range(13):
            z = 1.12 + zi / 12 * 2.75; tie = math.exp(-((z - 1.9) / .33) ** 2)
            for j in range(n + 1): u = j / n; xe = x0 + (x1 - x0) * (1 - .62 * tie); V.append((x0 + (xe - x0) * u, -.13 - .055 * math.sin(u * TAU * 5.5 + .3 * math.sin(z * 2)) * (1 - .45 * tie), z))
        for a in range(12):
            for j in range(n): k = a * (n + 1) + j; F.append((k, k + 1, k + n + 2, k + n + 1)[::s])
        me = bpy.data.meshes.new('curtain'); me.from_pydata(V, [], F); uvbox(me); obj('curtain', me, VELVET); g_ = CUR; CUR = 'curt'; me = bpy.data.meshes.new('drape'); me.from_pydata([(x, y - .012, z) for x, y, z in V], [], [f[::-1] for f in F]); uvbox(me); obj('drape', me, VELVET); CUR = g_; tube([(s * 1.9, -.2, 1.9), (s * 1.74, -.225, 1.86), (s * 1.6, -.2, 1.9)], .018, GOLD, n=8)
def sconce(x, z=2.55, e=9):
    M = T(x, 0, z); lathe([(0, 0), (.06, 0), (.07, .015), (.05, .03), (0, .035)], GOLD, M @ R(math.pi / 2, 'X') @ S(1, 1.6, 1), n=24); tube([(0, -.02, 0), (0, -.1, -.05), (0, -.17, -.02), (0, -.18, .06)], .011, GOLD, M, n=8); lathe([(.028, .06), (.05, .07), (.03, .085), (0, .085)], GOLD, M @ T(0, -.18, 0), n=20); lathe([(.055, .1), (.075, .2), (.095, .33)], mat('E_sconce', '#fff0cc', .6, emit='#ffc67e', es=4), M @ T(0, -.18, 0), n=24); point(x, -.2, z + .4, e * 1.6, r=.06); point(x, -.2, z + .05, e * .7, r=.05)
def wainscot(half, z0=0, H=6.4):
    quad(2 * half, H - 1.05, DAMASK, T(0, 0, (H + 1.05) / 2) @ R(math.pi / 2, 'X'), uv=(0, 0, 2 * half / .95, (H - 1.05) / .95)); box(2 * half, .06, 1.05, WALNUT, T(0, -.02, .525), bev=0, k=.8); n = max(1, round(2 * half / 1.0)); p = 2 * half / n
    for k in range(n): x = -half + p * (k + .5); box(p - .18, .05, .62, WALNUT, T(x, -.055, .56), bev=.022, k=.8); tube([(x + a, -.085, .56 + b) for a, b in rrpts(p - .36, .44, .01, 1)], .007, GOLDS, closed=True, n=6)
    box(2 * half, .1, .16, WALNUT, T(0, -.05, .08), bev=.02); box(2 * half, .09, .07, WALNUT, T(0, -.05, 1.07), bev=.02); box(2 * half, .1, .018, GOLD, T(0, -.055, 1.115), bev=.006)
def column(x, y, h=5.55):
    M = T(x, y, 0); lathe([(.36, .34), (.355, 1.2), (.34, 2.6), (.315, h - .65)], MARBLE, M, n=100, flute=(20, .07), deg=60, uvs=(1.5, 3)); lathe([(.0, .0), (.54, 0), (.54, .12), (.5, .15), (.5, .2), (.46, .24), (.47, .28), (.42, .32), (.37, .345)], MARBLE, M, n=48); lathe([(.471, .245), (.482, .26), (.471, .28)], GOLD, M, n=48)
    lathe([(.31, h - .66), (.345, h - .64), (.345, h - .6), (.325, h - .58), (.34, h - .5), (.43, h - .28), (.5, h - .2), (.5, h - .12), (.54, h - .1), (.54, h)], GOLD, M, n=64, flute=(16, .05)); lathe([(.36, .34), (.385, .36), (.36, .39)], GOLD, M, n=48)
COLY = [6.6 + 6.3 * k for k in range(6)]   # 6.6 … 38.1
def vz(x): return HZ + .25 + 2.5 * math.sqrt(max(0, 1 - (x / COLX) ** 2))
def shell():
    global CUR, BASE; BASE = Matrix.Identity(4); CUR = 'floor'
    for s in (-1, 1): quad(HW - 1.9, YL - 3, CARPET, T(s * (HW + 1.9) / 2, (YL + 3) / 2, 0), uv=(0, 0, (HW - 1.9) / 2, (YL - 3) / 2)); quad(.06, YL - 4.9, GOLD, T(s * 1.93, (YL + 4.9) / 2, .003)); quad(.03, YL - 4.9, GOLD, T(s * 1.55, (YL + 4.9) / 2, .004))
    CUR = 'aisle'; quad(3.8, YL - 4.7, MARBF, T(0, (YL + 4.7) / 2, .001), uv=(0, 0, 1.3, 1.3 * (YL - 4.7) / 3.8)); quad(2 * HW, .3, MARBF, T(0, YL + .1, .001)); disc(AR + .1, MARBF, T(0, AY, .0005), n=96)
    # perron, marches, garde-corps
    CUR = 'steps'; quad(2 * HW, 3.0, MARBF, T(0, 1.5, LAND), uv=(0, 0, 6, .9)); quad(4.0, 2.4, RUN, T(0, 1.45, LAND + .004)); [quad(.05, 2.4, GOLD, T(s * 1.93, 1.45, LAND + .006)) for s in (-1, 1)]
    for s in (-1, 1): box(HW - 2.35, .12, LAND - .02, WALNUT, T(s * (HW + 2.35) / 2, 3.0, LAND / 2 - .01), bev=0, k=.8); box(HW - 2.35, .2, .06, MARBLE, T(s * (HW + 2.35) / 2, 3.0, LAND - .02), bev=.012); box(HW - 2.35, .02, .02, GOLD, T(s * (HW + 2.35) / 2, 3.075, LAND - .14), bev=.004)
    for i in range(6): z = LAND - .16 * (i + 1); box(4.7, .34, .16, MARBLE, T(0, 3.0 + .30 * i + .15, z + .08 - (.16 if i == 5 else 0) + (0 if i < 5 else .0)), bev=.008) if i < 5 else None; (quad(3.9, .30, RUN, T(0, 3.15 + .3 * i, z + .1605)), quad(3.9, .16, RUN, T(0, 2.999 + .3 * i, z + .08 + .16) @ R(math.pi / 2, 'X')) if i else None, box(3.95, .012, .012, GOLD, T(0, 3.0 + .3 * i + .03, z + .168), bev=0)) if i < 5 else None
    quad(3.9, .16, RUN, T(0, 4.501, .08) @ R(math.pi / 2, 'X')); [box(.22, 1.5, .18, WALNUT, T(s * 2.42, 3.75, LAND - .44) @ R(-math.atan2(LAND, 1.8), 'X') @ S(1, 1.25, 1), bev=.02) for s in (-1, 1)]
    def post(x, y, z, h=.95, big=False): r = 1.7 if big else 1; lathe([(0, 0), (.035 * r, 0), (.035 * r, .03), (.016 * r, .05), (.014 * r, .3), (.03 * r, .42), (.014 * r, .55), (.013 * r, h - .06), (.03 * r, h - .03), (.03 * r, h)] + ([(.02 * r, h + .02), (.05 * r, h + .08), (.04 * r, h + .13), (0, h + .15)] if big else []), GOLD, T(x, y, z), n=20)
    for s in (-1, 1):
        for k in range(26): post(s * (2.6 + k * .29), 2.95, LAND)
        box(HW - 2.4, .09, .05, WALNUT, T(s * (HW + 2.4) / 2, 2.95, LAND + .97), bev=.02); box(HW - 2.4, .05, .012, GOLD, T(s * (HW + 2.4) / 2, 2.95, LAND + .94), bev=.004); post(s * 2.42, 2.95, LAND, .98, True); post(s * 2.42, 4.75, 0, .98, True)
        for k in range(1, 6): post(s * 2.42, 2.95 + .3 * k, LAND - .16 * k, .95)
        tube([(s * 2.42, 2.95, LAND + .97), (s * 2.42, 4.75, .97)], .03, GOLD, n=12)
    # murs
    CUR = 'shell'
    for s in (-1, 1):
        for k in range(6):
            y0 = [0.0] + COLY; y1 = COLY + [YL]; a, b = (y0[k], y1[k]) if k else (0.0, COLY[0]); a, b = y0[k], y0[k + 1]; BASE = T(s * HW, (a + b) / 2, 0) @ R(-s * math.pi / 2); hf = (b - a) / 2; wainscot(hf, H=5.6); arch(hf); [sconce(q) for q in (-hf + .55, hf - .55)]; area(0, -.3, 4.5, 1.8, .12, 30, '#ffcb8a', (.1, 0, 0)); spot(0, -1.6, 5.3, 60, 60, r=.1, rot=(-.5, 0, 0)); box(.34, .12, 5.6, WALNUT, T(hf, -.06, 2.8), bev=.02); [box(.02, .13, 5.5, GOLD, T(hf + e * .12, -.066, 2.8), bev=.005) for e in (-1, 1)]
        BASE = T(s * HW, (COLY[-1] + YL) / 2, 0) @ R(-s * math.pi / 2); wainscot((YL - COLY[-1]) / 2, H=5.6)
        # murs du fond, de part et d'autre de l'alcôve ; mur de la porte
        BASE = T(s * (HW + AR) / 2, YL, 0); wainscot((HW - AR) / 2, H=8.2); [sconce(q, 2.7) for q in (-1.5, 1.5)]; box(1.7, .06, 2.4, GOLD, T(0, -.03, 3.3), bev=.03); quad(1.5, 2.1, mat('tab' + 'RL'[s < 0], r=.4, img='card-' + ('Rh' if s > 0 else 'As')), T(0, -.066, 3.3) @ R(math.pi / 2, 'X'))
        BASE = T(s * (HW + 1.35) / 2, 0.2, LAND) @ R(math.pi); quad(HW - 1.35, 7.2, DAMASK, T(0, 0, 3.6) @ R(math.pi / 2, 'X'), uv=(0, 0, 9, 7.6)); box(HW - 1.35, .06, 1.05, WALNUT, T(0, -.02, .525), bev=0, k=.8); [sconce(q) for q in (-2.6, 0, 2.6)]
        BASE = Matrix.Identity(4); [column(s * COLX, y) for y in COLY]
        # entablement, gorge lumineuse, plafond des bas-côtés
        box(.9, YL, .75, WALNUT, T(s * COLX, YL / 2, 5.95), bev=.04, k=.6); box(.96, YL, .04, GOLD, T(s * COLX, YL / 2, 5.6), bev=.012); box(1.1, YL, .06, GOLD, T(s * COLX, YL / 2, HZ - .04), bev=.02); box(.05, YL - .4, .03, COVE, T(s * (COLX - .42), YL / 2, HZ + .06), bev=0); [area(s * (COLX - .5), 3.4 + 6.6 * k, HZ + .12, .16, 6.2, 150, '#ffb868', (0, math.pi - s * .5, 0)) for k in range(6)]
        for k in range(90): box(.06, .16, .16, GOLD, T(s * (COLX - .48), .4 + k * .44, 6.18), bev=.012, seg=1)
        quad(HW - COLX, YL, PLASTER, T(s * (HW + COLX) / 2, YL / 2, 5.58) @ R(math.pi, 'X')); [(lathe([(.10, 0), (.12, -.02), (.09, -.02), (.08, .0)], GOLD, T(s * 9, y, 5.575), n=24), disc(.08, SHADEIN, T(s * 9, y, 5.572) @ R(math.pi, 'X'), n=20), spot(s * 9, y, 5.5, 60, 95, r=.1)) for y in [2.5 + 3.15 * k for k in range(12)]]
    # voûte à caissons
    CUR = 'vault'; n = 48; X = [-COLX * math.cos(a / n * math.pi) for a in range(n + 1)]; V = [(x, y, vz(x)) for y in (0, YL) for x in X]; me = bpy.data.meshes.new('vault'); me.from_pydata(V, [], [(n + 1 + i, n + 2 + i, i + 1, i) for i in range(n)]); uvbox(me); obj('vault', me, VAULT)
    A = [math.pi * (.06 + .88 * k / 10) for k in range(11)]; ys = [.35 + 3.15 * k * .5 * 1.0 for k in range(26)]; ys = [y for y in ys if y < YL - .1]
    for a in A: x = -COLX * math.cos(a); box(.13, YL, .13, WALNUT, T(x, YL / 2, vz(x) - .03) @ R(math.atan2(math.cos(a) * 2.5, COLX * math.sin(a)) * 1.0, 'Y'), bev=.02); tube([(x, .1, vz(x) - .11), (x, YL - .1, vz(x) - .11)], .022, GOLD, n=6)
    for j, y in enumerate(ys): big = j % 4 == 0; tube([(-COLX * .985 * math.cos(a / 40 * math.pi), y, vz(COLX * math.cos(a / 40 * math.pi)) - (.10 if big else .05)) for a in range(1, 40)], 0, GOLD if big else WALNUT, prof=[(-.14, .1), (-.14, -.04), (-.07, -.09), (.07, -.09), (.14, -.04), (.14, .1)] if big else [(-.06, .06), (-.06, -.05), (.06, -.05), (.06, .06)])
    for j in range(len(ys) - 1):
        for q in range(10): a = (A[q] + A[q + 1]) / 2; x = -COLX * math.cos(a); ball(.04, BULB, T(x, (ys[j] + ys[j + 1]) / 2, vz(x) - .02), 8, name='dl')
    # alcôve du blackjack : estrade, mur courbe, rayons d'or, demi-coupole
    CUR = 'apse'; BASE = T(0, AY, 0); lathe([(0, .16), (3.35, .16), (3.36, .15), (3.36, 0)][::-1], [MARBLE], n=96); disc(3.2, CARPET, T(0, 0, .1615), n=96, rr=4); tube([(3.3 * math.cos(a / 96 * TAU), 3.3 * math.sin(a / 96 * TAU), .163) for a in range(96)], .012, GOLD, closed=True, n=6)
    a0, a1 = -.23, math.pi + .23; lathe([(AR, 5.8), (AR, 0)], DAMASK, n=96, a0=a0, a1=a1, uvs=(19, 6)); lathe([(AR - .05, 0), (AR - .05, 1.05), (AR - .1, 1.08), (AR - .1, 1.12), (AR, 1.14)][::-1], WALNUT, n=96, a0=a0, a1=a1, uvs=(14, 1)); lathe([(AR - .11, 1.1), (AR - .12, 1.115), (AR - .11, 1.13)], GOLD, n=96, a0=a0, a1=a1); lathe([(AR - .02, 5.5), (AR - .25, 5.55), (AR - .3, 5.7), (AR - .25, 5.8), (AR, 5.82)][::-1], GOLD, n=96, a0=a0, a1=a1); lathe([(AR - .16, 5.86), (AR - .12, 5.88)][::-1], COVE, n=96, a0=a0, a1=a1)
    lathe([(AR * math.cos(t / 24 * math.pi / 2), 5.8 + 2.35 * math.sin(t / 24 * math.pi / 2)) for t in range(25)][::-1], VAULT, n=96, a0=a0, a1=a1, deg=80); [tube([((AR - .04) * math.cos(t / 20 * 1.45) * math.cos(b), (AR - .04) * math.cos(t / 20 * 1.45) * math.sin(b), 5.8 + 2.3 * math.sin(t / 20 * 1.45)) for t in range(21)], .03, GOLD, n=6) for b in [k / 16 * math.pi for k in range(17)]]
    for k in range(17):   # rayons derrière la croupière
        b = math.pi * (.5 + (k - 8) * .052); r = AR - .06; long = 3.6 if k % 2 == 0 else 2.7; tube([(r * math.cos(b), r * math.sin(b), 1.5), (r * math.cos(math.pi / 2 + (b - math.pi / 2) * (1 + long * .16)), r * math.sin(math.pi / 2 + (b - math.pi / 2) * (1 + long * .16)), 1.5 + long)], .028 if k % 2 == 0 else .016, GOLD, n=8)
    tx = text('Blackjack', .92, .05, [GOLD, mat('E_sign', '#ffe2a8', .5, emit='#ffc46a', es=1.3)], T(0, AR - .5, 3.35) @ R(math.pi / 2, 'X'), bev=.016, fit=4.2, name='sign'); [setattr(p, 'material_index', 1) for p in tx.data.polygons if p.normal.z > .9]; [point(q * .38, AR - .40, 3.3, 4.2, '#ffb45c', .16) for q in range(-5, 6)]; tube([(x, AR - .5, 2.74) for x in (-2.05, 0, 2.05)], .012, NEON, n=8); point(0, AR - .8, 2.7, 6, '#ff4058', .3)
    for s in (-1, 1):
        for b in (.32, .95): M = R(math.pi / 2 - s * (math.pi / 2 - b)); B1 = BASE; BASE = BASE @ (R(b - math.pi / 2) if s > 0 else R(math.pi / 2 - b)) @ T(0, AR - .03, 0); sconce(0, 2.6, 12); BASE = B1
    [area((AR - .35) * math.cos(b), (AR - .35) * math.sin(b), 5.95, 1.6, .1, 55, '#ffb868', (math.pi, 0, b + math.pi / 2)) for b in [math.pi * (k + .5) / 8 for k in range(8)]]; [spot(q, -1.6, 6.6, 110, 46, r=.12, rot=(-.55, 0, 0)) for q in (-1.6, 0, 1.6)]
    # grand arc de l'alcôve
    BASE = T(0, YL - .02, 0); w = 5.3; pts = [(-w, 0), (-w, 5.6)] + [(-w * math.cos(a / 48 * math.pi), 5.6 + 2.45 * math.sin(a / 48 * math.pi)) for a in range(1, 48)] + [(w, 5.6), (w, 0)]; tube([(x, 0, z) for x, z in pts], 0, GOLD, prof=[(.22, 0), (.22, .06), (.12, .12), (.04, .08), (-.04, .08), (-.12, .14), (-.22, .06), (-.22, 0)])
    V = []; F = []; m = 48
    for a in range(m + 1): x = -w * math.cos(a / m * math.pi); V += [(x, .02, 5.6 + 2.45 * math.sin(a / m * math.pi)), (x, .02, 9.2)]
    me = bpy.data.meshes.new('tymp'); me.from_pydata(V, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(m)]); uvbox(me); obj('tymp', me, VAULT); BASE = Matrix.Identity(4)
    quad(2 * HW, 2.6, VAULT, T(0, .19, 7.8) @ R(-math.pi / 2, 'X') @ R(math.pi))
def chandelier():   # un seul modèle, centré, répété dans le film
    global CUR, BASE; CUR = 'chand'; BASE = T(60, 0, 0); z0 = 0; k_ = 1.5; B = BASE; BASE = BASE @ S(k_)
    lathe([(0, z0 - .72), (.03, z0 - .7), (.05, z0 - .62), (.02, z0 - .55), (.05, z0 - .4), (.09, z0 - .3), (.03, z0 - .15), (.03, z0 + .5), (.08, z0 + .6), (.03, z0 + .7), (.012, z0 + 2.4)], GOLD, n=28)
    for r, z, n in ((1.15, 0, 18), (.78, .36, 12), (.42, .68, 8)):
        lathe([(r - .02, z0 + z - .03), (r + .015, z0 + z - .02), (r + .015, z0 + z + .02), (r - .02, z0 + z + .03)], GOLD, n=72)
        for k in range(n):
            a = k / n * TAU; M = T(r * math.cos(a), r * math.sin(a), z0 + z); lathe([(.0, .02), (.035, .03), (.045, .05), (.02, .055)], GOLD, M, n=12); lathe([(.014, .055), (.014, .15)], IVORY, M, n=8); lathe([(0, .15), (.018, .17), (.014, .2), (0, .245)], BULB, M, n=8)
            tube([(.03 * math.cos(a), .03 * math.sin(a), z0 + z - .22), (r * .6 * math.cos(a), r * .6 * math.sin(a), z0 + z - .16), (r * math.cos(a), r * math.sin(a), z0 + z)], .011, GOLD, n=5)
        for k in range(n * 3):
            a = k / n / 3 * TAU; L = 5 if r > 1 else 4
            for j in range(L): o = ball(.019 if j < L - 1 else .03, CRYSTAL, T(r * math.cos(a), r * math.sin(a), z0 + z - .05 - j * .046) @ S(1, 1, 1.25 if j < L - 1 else 1.7), 6, name='cr'); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
    for k in range(32): a = k / 32 * TAU; [ball(.019, CRYSTAL, T(q * math.cos(a), q * math.sin(a), z), 6, name='cr') for q, z in [(1.1 * (1 - j / 9) + .05, z0 - .06 - .56 * math.sin(j / 9 * 1.57)) for j in range(1, 9)]]
    BASE = Matrix.Identity(4)
CHY, CHZ = (11.0, 20.5, 30.0), 5.35
def lights():
    global BASE; BASE = Matrix.Identity(4)
    for y in CHY: [point(.7 * math.cos(a * 1.57), y + .7 * math.sin(a * 1.57), CHZ + .2, 190, '#ffd092', r=.4) for a in range(4)]
    for y in (1.6, 6.5, 15.8, 25.3, 35): spot(0, y, 8.3, 130, 70, r=.15)
    spot(0, AY - .4, 6.0, 90, 42, r=.12)
def banks():
    global CUR, BASE, SLOTS; C = ['red', 'blue', 'violet', 'red', 'blue']
    for s, g in ((-1, 'slotL'), (1, 'slotR')):
        CUR = g; ys = [-1.96 + .98 * i for i in range(5)]; SLOTS = [((i * 3 + (s > 0)) % 4, (x, 0, C[(i + (s > 0)) % 5])) for i, x in enumerate(ys)]
        BASE = T(s * 3.75, 10.2, 0) @ R(-s * math.pi / 2); st_slots(); SLOTS = [((i * 3 + 2 + (s > 0)) % 4, (x, 0, C[(i + 2) % 5])) for i, x in enumerate(ys)]; BASE = T(s * 4.42, 10.2, 0) @ R(s * math.pi / 2); st_slots()
        BASE = T(s * 4.08, 10.2, 0); box(.5, 5.1, .1, WALNUT, T(0, 0, 1.98), bev=.02); BASE = T(s * 4.08, 7.62, 0) @ R(math.pi); box(1.4, .08, .5, LACQ, T(0, .02, 2.32), bev=.02); text('Jackpot', .30, .015, GOLD, T(0, -.045, 2.32) @ R(math.pi / 2, 'X') @ R(0), bev=.005) if False else None
        BASE = T(s * 4.08, 7.62, 0); box(1.5, .1, .52, LACQ, T(0, 0, 2.34), bev=.02); text('Jackpot', .30, .015, GOLD, T(0, -.065, 2.33) @ R(math.pi / 2, 'X'), bev=.005, fit=1.3); [tube([(-.72, -.055, 2.34 + z), (.72, -.055, 2.34 + z)], .01, NEON, n=6) for z in (-.22, .22)]; [box(.05, .05, 2.1, GOLD, T(q, 0, 1.05), bev=.01) for q in (-.68, .68)]
def probes():   # cubes blancs de 5 cm : chaque face mesure la lumière dans une direction
    import numpy as np; xs = [-9 + 1.5 * i for i in range(13)]; ysp = [-6.0 + 1.5 * j for j in range(35)]; V = []; F = []; UV = []; n = 0; N = len(xs) * len(ysp) * 2 * 6; side = math.ceil(math.sqrt(N)); c = 1 / side; e = .025
    D = [((1, 0, 0), (0, 1, 0)), ((-1, 0, 0), (0, 1, 0)), ((0, 0, 1), (1, 0, 0)), ((0, 0, -1), (1, 0, 0)), ((0, -1, 0), (1, 0, 0)), ((0, 1, 0), (1, 0, 0))]   # three.js : +x −x +y −y +z −z
    for h in (.62, 1.5):
        for y in ysp:
            z0 = LAND if y < 3 else max(0, LAND - (y - 3) / 1.8 * LAND)
            for x in xs:
                for d, u in D: d = Vector(d); u = Vector(u); v = d.cross(u); p = Vector((x, y, z0 + h)) + d * e; b = len(V); V += [tuple(p + u * (a * e) + v * (q * e)) for a, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F.append((b, b + 1, b + 2, b + 3)); cx, cy = n % side, n // side; UV += [((cx + .05 + .9 * a) * c, (cy + .05 + .9 * q) * c) for a, q in ((0, 0), (1, 0), (1, 1), (0, 1))]; n += 1
    me = bpy.data.meshes.new('probe'); me.from_pydata(V, [], F); uv = me.uv_layers.new(name='LM'); [setattr(uv.data[i], 'uv', q) for i, q in enumerate(UV)]; me.materials.append(mat('white', '#ffffff', 1)); o = bpy.data.objects.new('probe', me); sc.collection.objects.link(o); return o, dict(xs=xs, ys=ysp, side=side)
COCK = [(-2.75, 14.3), (2.9, 16.4), (-2.9, 27.4)]
def cocktail():   # mange-debout et coupes de champagne
    global CUR, BASE; CUR = 'steps'; CH_ = mat('champagne', '#e0b860', .08, .6)
    for x, y in COCK:
        BASE = T(x, y, 0); lathe([(0, 0), (.24, 0), (.245, .015), (.2, .03), (.05, .06), (.025, .1), (.022, 1.0), (.06, 1.04), (0, 1.04)], GOLD, n=32); lathe([(0, 1.04), (.33, 1.04), (.345, 1.05), (.345, 1.065), (.33, 1.075), (0, 1.075)], MARBLE, n=48); lathe([(.342, 1.048), (.352, 1.057), (.342, 1.066)], GOLD, n=48)
        for a, r in ((.4, .2), (2.3, .16), (4.2, .22)): M = T(r * math.cos(a), r * math.sin(a), 1.075); lathe([(0, 0), (.03, 0), (.03, .003), (.004, .008), (.003, .09), (.012, .1), (.022, .14), (.024, .19), (.021, .215)], GOLDS, M, n=16); lathe([(0, .105), (.018, .13), (.021, .185), (0, .186)], CH_, M, n=16)
        lathe([(0, 0), (.035, 0), (.045, .05), (.035, .055), (0, .056)], mat('E_candle', '#ffd8a0', .5, emit='#ffb050', es=3), T(0, 0, 1.075), n=16); point(0, 0, 1.25, 1.2, '#ffb060', .05)
    BASE = Matrix.Identity(4)
t0 = time.time(); shell(); banks(); cocktail()
for i, f in enumerate(STN):
    if i == 2: [o.__setitem__('st', 2) for o in DYN if 'st' not in o]; continue
    CUR = f'st{i}'; x, y, a = ST[i]; BASE = T(x, y, .16 if i == 7 else 0) @ R(math.radians(a)); VPOK = [(j % 2, (-1.53 + 1.02 * j, 0)) for j in range(4)]; f(); [o.__setitem__('st', i) for o in DYN if 'st' not in o]
hall(); [o.__setitem__('st', 8) for o in DYN if 'st' not in o]; extras(); [o.__setitem__('st', 9) for o in DYN if 'st' not in o]; chandelier(); lights(); bpy.context.view_layer.update()
print('built', {k: (len(v), sum(len(o.data.polygons) for o in v)) for k, v in GROUPS.items()}, 'dyn', len(DYN), sum(len(o.data.polygons) for o in DYN), 'lights', len(bpy.data.lights), round(time.time() - t0, 1), flush=True)
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
JO = {k: join(v, k) for k, v in GROUPS.items()}; print('joined', round(time.time() - t0, 1), flush=True)
SIZE = dict(floor=1536, aisle=1024, steps=1536, shell=3072, vault=1536, curt=1536, apse=1536, slotL=1536, slotR=1536, hall=1024, chand=0, **{f'st{i}': 1024 for i in range(8)})
VIEWS = dict(porte=((0, -1.2, 2.75), (0, 20, 2.0), 74), perron=((0, 2.6, 2.7), (0, 20, 1.6), 74), allee=((.3, 6, 1.65), (-.5, 20, 1.9), 66), tables=((.6, 13.5, 1.65), (-3, 18.5, 1.2), 62), fond=((0, 33.5, 1.65), (0, 42, 2.0), 62), haut=((0, 1, 8), (0, 26, 0), 70))
if '--probes' in ARGS: PROBE, PGRID = probes()
exec(open(os.path.join(HERE, 'bake.py')).read())
if '--probes' in ARGS:   # → probes.json : pour chaque point de la grille, six couleurs
    import numpy as np, json
    o = PROBE; N = PGRID['side'] * 6; img = bpy.data.images.new('LMP', N, N, float_buffer=True, alpha=False); m = o.data.materials[0]; nd = m.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = img; m.node_tree.nodes.active = nd
    for d in DYN: d.hide_render = True
    c.use_denoising = False; c.use_adaptive_sampling = False; c.samples = int(opt('--spp') or 96); sc.render.bake.margin = 0; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; t = time.time()
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, margin=0); a = np.array(img.pixels[:], dtype=np.float32).reshape(N, N, 4)[..., :3]; q = PGRID['side']; a = a.reshape(q, 6, q, 6, 3).transpose(0, 2, 1, 3, 4)[:, :, 1:5, 1:5].mean((2, 3)).reshape(-1, 3); nx, ny = len(PGRID['xs']), len(PGRID['ys']); a = a[:nx * ny * 12].reshape(2, ny, nx, 6, 3)
    dark = a.mean((3, 4)) < .012
    for h, j, i in np.argwhere(dark):   # point tombé dans un meuble : on prend ses voisins
        nb = [a[h, j + v, i + u] for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= i + u < nx and 0 <= j + v < ny and not dark[h, j + v, i + u]]; a[h, j, i] = np.mean(nb, 0) if nb else a[h, j, i]
    json.dump(dict(xs=PGRID['xs'], ys=PGRID['ys'], v=[round(float(x), 4) for x in a.ravel()]), open(os.path.join(OUT, 'probes.json'), 'w')); print('probes', a.shape, 'mean', a.mean(), 'dark', int(dark.sum()), round(time.time() - t, 1), flush=True)
