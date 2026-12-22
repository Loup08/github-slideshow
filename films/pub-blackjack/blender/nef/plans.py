# Les plans : durée (s), puis une fonction (temps en s, avancée 0..1) qui place tout. Exécuté dans film.py
sst = lambda x, a, b: float(ss(np.float64(x), a, b))
def rouler(t, v=1.1): [setattr(o, 'rotation_euler', (0, 0, v * t)) for o in TOURNE]; a = -2.1 * t + 1.; BIL.location = (1.0 * math.cos(a), 1.0 * math.sin(a), .105)
def nage(P, s0, ech, t, haut=(0, 0, 1), onde=.30, tete_=np.eye(3), plie=0.):   # P va de la queue vers la tête ; s0 : place de la tête sur le chemin
    C = P if isinstance(P, Chemin) else Chemin(P); f = lambda u: C(max(0, s0 - u * ech)) + np.array([math.sin(u * .9 - t * 2.6), 0, .6 * math.sin(u * .7 - t * 2.1 + 1)]) * onde * ech * min(1, u / 4) - np.array([0, 0, 0]); leviathan(f, lambda u: haut, ech, tete_, t, plie=plie)
def volee(t, n, centre, R, H, graine=1, vit=1., sc=.55):   # cartes qui tourbillonnent
    g = np.random.default_rng(graine); N_ = [f'{r_}{s_}' for r_ in ('A', 'R', 'D', 'V', '10') for s_ in 'shdc']
    for i in range(n):
        a0, r, z0, w1, w2, w3, v = g.uniform(0, 6.28), R * g.uniform(.35, 1) ** .7, g.uniform(0, H), *g.uniform(-2.4, 2.4, 3), g.uniform(.25, .6); a = a0 + vit * v * t; z = (z0 - vit * 1.1 * t * v) % H; o = bpy.data.objects.new('vol', pcarte(N_[i % 20])); o.location = Vector(centre) + Vector((r * math.cos(a), r * math.sin(a), z)); o.rotation_euler = (w1 * t + i, w2 * t + 2 * i, w3 * t); o.scale = (sc,) * 3; sc_.collection.objects.link(o); EPH.append(o)
sc_ = sc; MPL = {}
def pcarte_plate(n):
    if n not in MPL: MPL[n] = M.carte(n, TEX, courbe=.022); (MPL[n].materials.clear(), MPL[n].materials.append(M.matiere('or_'))) if ARG else None
    return MPL[n]
# ---------- table des gros plans (grandeur nature)
TB = Vector((0, 8, 1.)); MP = [None]
def table_macro():
    if MP[0]: return
    s = Mod(); tour(s['obsidienne'], [(1.2, 0), (0, 0)], 'obsidienne', 96); O = s['or_']; tour(s['velours'], [(1.2, -.12), (1.36, -.10), (1.44, 0), (1.40, .05), (1.28, .06), (1.2, 0)], 'velours', 96); tore(O, (0, 0, .004), 1.19, .008, 'or_', 160, 10)
    for R_ in (.62, .65): O.tube(np.array([[R_ * math.cos(a), R_ * math.sin(a), 0] for a in np.linspace(0, 6.2832, 160)]), .0016, 'or_', 6, flat=.3, side=(0, 0, 1))
    for i in range(24): a = 6.2832 * i / 24; O.tube((lambda E: np.c_[E[:, 0], E[:, 1], 0 * E[:, 0]][np.r_[0:len(E), 0, 1]] * .035 + [.92 * math.cos(a), .92 * math.sin(a), 0])(enseigne(('pique', 'coeur', 'trefle', 'carreau')[i % 4])), .0014, 'or_', 6)
    g = np.random.default_rng(4)
    for x, y, n, k in ((-.30, .30, 14, 'rubis'), (-.245, .345, 9, 'obsidienne'), (.33, .34, 17, 'obsidienne'), (.385, .30, 11, 'rubis'), (.30, .42, 7, 'or_'), (-.36, .40, 20, 'or_')):
        for j in range(n):
            dx, dy = g.normal(0, .0009, 2); z = .0035 * j; q = np.linspace(0, 6.2832, 49)[:-1]; pr = [(0, .0033), (.0145, .0033), (.0150, .0030), (.0160, .0030), (.0165, .0033), (.0192, .0033), (.0200, .0026), (.0200, .0007), (.0192, 0), (0, 0)][::-1]; tour(s[k], [(r_ * 1.1, z_) for r_, z_ in pr], k, 48, (x + dx, y + dy, z), g=0)
            for i in range(8): a = 6.2832 * i / 8 + dx * 900; O.tube([(x + dx + .0221 * math.cos(a + e), y + dy + .0221 * math.sin(a + e), z + .00165) for e in np.linspace(-.13, .13, 6)], .0014, 'or_', 6)
    for m in s.finir('macro'): pose(m, 'macro', TB)
    me, d = M.charge(os.path.join(SCU, 'main_pince.npz'), 'pince'); M.habille(me); MP[0] = (pose(me, 'pince'), G(d['index']), G(d['pouce'])); lampe('AREA', TB + Vector((-.9, .5, 1.3)), TB, 7, (1, .74, .46), .16, nom='mac'); lampe('AREA', TB + Vector((1.1, .9, .7)), TB, 9, (.30, .68, 1), .3, nom='mac'); lampe('AREA', TB + Vector((-1.2, 1.2, .4)), TB, 9, (1, .14, .06), .3, nom='mac')
def posee(n, p, a, incl=(0, 0)): o = bpy.data.objects.new('vol', pcarte_plate(n)); o.location = TB + Vector(p); o.rotation_euler = (*incl, a); o.scale = (.072,) * 3; sc.collection.objects.link(o); EPH.append(o); return o
def p_main(t, x):
    table_macro(); rouler(t); mn, ix, po = MP[0]; k = sst(t, 0, .95); q = sst(t, 1.12, 1.9); z = .20 * (1 - k) + .0035; p = Vector((-.040 - .16 * (1 - k), .02 + .10 * (1 - k), z)); inc = (-.55 * (1 - k), .25 * (1 - k)); posee('As', p, .16 + .3 * (1 - k), inc)
    s_ = .105; mn.scale = (s_,) * 3; mn.rotation_euler = (math.radians(38) - .25 * q, math.radians(-18), math.radians(196) + .12 * q); R_ = mn.rotation_euler.to_matrix(); tip = (ix + po) / 2 * s_; bord = Vector((-.012, .046, .004)); mn.location = TB + p + bord - R_ @ tip + Vector((-.10 * q, .26 * q, .22 * q))
    if t > 1.75: u = sst(t, 1.75, 2.3); a = (1 - u); posee('Rh', (.052 + .9 * a * a, -.004 + .35 * a, .0085 + .22 * math.sin(math.pi * min(1, a * 1.1)) * a), -.10 + 5 * a, (6.2832 * a, 0))
    vise(lerp(TB + Vector((.17, -.40, .115)), TB + Vector((.05, -.31, .125)), ease(x)), TB + Vector((lerp((-.03, .08, .085), (.008, .03, .030), sst(t, .3, 2.)))), 40, None, 2.4); cd.dof.focus_distance = (cam.location - (TB + Vector((0, .0, .01)))).length; nage(L_NEF, 34, 2.1, t)
L_NEF = [(8, 36, 8), (8.5, 45, 12), (9.2, 53, 19), (8.5, 62, 28), (2, 67, 32.5), (-6, 65, 31), (-9, 57, 25), (-8.4, 49, 19), (-7.8, 41, 14), (-7, 34, 10), (-6.2, 27, 7.5)]; L_NEF = Chemin(L_NEF)
def p_visage(t, x):
    rouler(t); tete(-.26 + .30 * sst(t, 1.3, 2.9), .10 - .13 * sst(t, 1.2, 2.6)); lum(.10, .14, 1., 1.2, .05); salle(.5); yeux(.02 + 1.1 * sst(t, 1.7, 2.1) + 1.5 * math.exp(-((t - 2.1) / .14) ** 2)); vise(lerp((-9., 33, 16.5), (-5.2, 36, 18.4), ease(x)), lerp((0, 57, 20.8), (0, 57, 21.8), x), 42, None, 0); nage(L_NEF, 40 + t, 2.1, t); volee(t, 40, (0, 50, 8), 12, 26, 3)
def marcheurs(t):
    d = json.load(open(os.path.join(JEU, f'{min(385, 314 + int(t * 17))}.json'))); n0 = len(GENS); [personne(q, (-.1, 1.0, 0)) for q in d['people'] if q['id'] in (52, 53)]; EPH.extend(GENS[n0:]); del GENS[n0:]
def p_nef(t, x):
    rouler(t); marcheurs(t); vise(lerp((.5, -13, 1.35), (.1, -5, 2.6), ease(x)), lerp((0, 58, 12.5), (0, 58, 15.5), x), 27); nage(L_NEF, 78 + 1.2 * t, 2.1, t, (.25, -.2, 1)); yeux(1.2); lum(1.6, 1.9, 1.2, 1.2, 1.5)
L_VOL = Chemin([(9, 80, 30), (3, 68, 33), (-8, 60, 27), (-8, 50, 18), (0, 43, 12), (6.5, 35, 11), (4, 27, 13), (-3, 21, 10.5), (-4.5, 13, 8.5), (-1, 5, 9), (4, -4, 11), (6, -14, 12)])
def p_leviathan(t, x): rouler(t); salle(.40); lum(1.2, 1.2, 1, 1, 1); nage(L_VOL, 74 + 7.2 * t, 1.75, t, (0, 0, 1), .22); h = L_VOL(74 + 7.2 * t - 3); suivre(h, [((3, 9, 9), 9000, (.35, .72, 1), 5), ((-7, 3, 5), 3500, (.30, .65, 1), 4), ((3, -11, -2.5), 2600, (1, .72, .42), 1.6), ((-8, -4, -4), 2600, (1, .16, .07), 2)]); vise(lerp((3.4, 8.5, 6.2), (2.2, 10.5, 7.0), x), lerp((-1.2, 34, 12), (-2.8, 25, 10.5), ease(x)), 23); volee(t, 60, (0, 30, 0), 9, 24, 5); yeux(1.2)
def p_gueule(t, x):
    k = sst(t, 0, 1.5); C = lambda u: np.array([1.6 * math.sin(u * .33 - t * .8) * min(1, u / 3), 20 + u * 1.3, 8.8 + 1.5 * math.sin(u * .28) + .10 * math.sin(t * 2)]); R_ = rot([0, 0, 1], .55 * (1 - k)) @ rot([1, 0, 0], .16 - .22 * k + .05 * math.sin(t * 2)); leviathan(C, lambda u: (0, 0, 1), 1.6, R_, t); salle(.45); suivre((0, 20, 9), [((4, 5, 6), 5200, (.32, .70, 1), 3), ((-6, 3, 3), 3000, (1, .16, .06), 3), ((-4, -7, 6), 2300, (1, .74, .46), 1.2), ((3, -9, -4), 500, (.4, .7, 1), 3)]); vise(lerp((-4.2, 8.6, 6.6), (-1.5, 10.2, 7.5), ease(x)), (.5, 20, 8.6), 40, None, 0); rouler(t); yeux(1.2)
def p_roue(t, x): rouler(t, 1.7); tete(.10 * math.sin(t), .20); yeux(1.2); lum(.35, .5, 1.1, 1.1, .5); vise(CRM + Vector(lerp((4.6, -10.2, 3.6), (1.2, -10.8, 4.6), ease(x))), CRM + Vector(lerp((0, 1, 2.6), (0, 2, 4.4), x)), 24); nage(L_NEF, 40 + t, 2.1, t); volee(t, 34, (0, 66, 6), 10, 30, 3)
L_FIN = Chemin([(-9.5, 38, 1), (-9.4, 46, 6), (-9.2, 54, 12), (-9, 62, 19), (-6, 67, 27), (1, 68, 32), (8, 65, 31), (9.6, 59, 29), (8.6, 52, 26.5), (6.6, 46, 24), (4.3, 41, 22), (2.8, 35, 20.8)])
def p_final(t, x):
    rouler(t); tete(.16 * (1 - sst(t, .2, 1.6)), .04); yeux(1.2); lum(.7, .75, 1.1, 1.1, .8); L_ = L_FIN.L - 4.5 - 3.2 * (1 - sst(t, 0, 2.2)); nage(L_FIN, L_, 1.45, t, (0, -.1, 1), .16, rot([0, 0, 1], -.35 * sst(t, .8, 2.2)), plie=1.25); BR['k'] = .62; h = L_FIN(L_ - 3); salle(.7); suivre(h, [((4, 7, 6), 5200, (.32, .70, 1), 3), ((2, -8, 4), 2000, (1, .70, .40), 2)]); vise(lerp((0, 24, 13.5), (0, 20, 14.6), ease(x)), lerp((0, 58, 17.5), (0, 58, 18.4), x), 34); volee(t, 80, (0, 62, 0), 11, 34, 8); volee(t, 26, (0, 38, 2), 9.5, 24, 9)
PLANS = {p: (d, globals()['p_' + p]) for p, d in __import__('ordre').ORDRE}
