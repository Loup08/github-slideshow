# Les plans : une fonction par plan (temps en s, avancée 0..1) qui place tout. Exécuté dans film.py. Tous les gestes et toutes les expressions sont écrits ici, à la main
sst = lambda x, a, b: float(ss(np.float64(x), a, b)); RX = lambda a: rot([1, 0, 0], a); RY = lambda a: rot([0, 1, 0], a); RZ = lambda a: rot([0, 0, 1], a); FAIT = {}
bosse = lambda t, a, b, r=.25: sst(t, a, a + r) * (1 - sst(t, b - r, b))
def une(k, f):   # construit une seule fois
    if k not in FAIT: FAIT[k] = f()
    return FAIT[k]
def ex(*L):   # mélange d'expressions : (poids, dictionnaire)...
    R = {}
    for w, d in L:
        for k, v in d.items(): R[k] = R.get(k, 0.) + w * v
    return R
RIRE = dict(sourire=1., machoire=.78, levre=.55, joue=.6, plisse=.45, sourcil_ext=.35); JOIE = dict(sourire=.8, joue=.35, plisse=.2, sourcil_int=.25, sourcil_ext=.25); STUP = dict(machoire=.42, sourcil_int=.95, sourcil_ext=.85, clos=-.35, rond=.2); RAGE = dict(fronce=.9, nez=.8, serre=.3, sourcil_int=-.35, triste=.6, clos=-.55, machoire=.10); DOUTE = {'fronce': .5, 'sourcil_ext.L': .8, 'sourcil_int.L': .5, 'coin.R': -.3, 'plisse.R': .4}; CLIN = {'clos.L': 1., 'sourire.L': .8, 'sourire.R': .35, 'joue.L': .6, 'sourcil_ext.R': .5}; RUSE = {'sourire.L': .65, 'sourire.R': .3, 'sourcil_ext.R': .7, 'plisse': .2}
def cligne(t, g):   # battements de paupières
    r_ = np.random.default_rng(g); u, e = r_.uniform(.3, 2.), 0.
    while u < 9: e = max(e, math.exp(-((t - u) / .055) ** 2)); u += r_.uniform(1.4, 3.2)
    return dict(clos=e)
def vie(t, g, am=1.): return dict(buste=RX(.012 * am * math.sin(1.7 * t + g)) @ RY(.03 * am * math.sin(.8 * t + 2 * g)), cou=RZ(.02 * am * math.sin(.9 * t + g)), tete=RY(.05 * am * math.sin(.7 * t + 3 * g)) @ RX(.03 * am * math.sin(1.1 * t + g)))
def main_table(a, c, x, y, z, f='repos', ec=.04): sg = 1 if c == 'L' else -1; q = a.loc((x, y, z)); return dict(p=q + [0, .30, 0], z=(-sg * .25, -.18, 1), y=(sg * .10, 1, .15), f=f, e=ec)
# ---------- le geste de donne, le même pour la croupière et pour la géante (repère du corps)
HC = 1.12; TC = {}
def carte_pos(a, n, C, ang, phi=0., inc=0.):   # carte de hauteur HC centrée en C, haut vers la croupière, tournée de ang, retournée de phi
    me = pcarte(n, True); h = TC.setdefault('h', max(v.co.y for v in me.vertices) - min(v.co.y for v in me.vertices)); up = np.array([-math.sin(ang), 0, -math.cos(ang)]); nn = np.array([0, 1., 0]); x = np.cross(up, nn); R_ = rot(up, phi) @ rot(x, inc); o = bpy.data.objects.new('carte', me); sc.collection.objects.link(o); EPH.append(o); o.parent = a.R; o.matrix_parent_inverse.identity(); o.matrix_local = base(G(R_ @ x), G(R_ @ up), G(R_ @ nn), G(C), HC / h); return o
SAB = np.array([2.35, TY + .55, 2.35])
def donner(a, t, EV, repos, cote='R', sab=SAB):   # EV : dict(t, d, n | o, p=(x, z), a, de) ; renvoie la main
    K = [(-9., np.array(repos), 0., 0)]; sg = 1 if cote == 'L' else -1
    for e in EV:
        pi = 'o' in e; h = e.get('h', 0.); src = np.array([e['de'][0], TY + h + .02, e['de'][1]]) if pi else sab + [0, -.15, .62]; ds = np.array([e['p'][0], TY + (h + .02 if pi else .10), e['p'][1]]); ds = ds if pi else ds + np.array([math.sin(e['a']), 0, -math.cos(e['a'])]) * -0 - [0, 0, HC * .46]; T_, d = e['t'], e['d']
        K += [(T_, src, 0., pi), (T_ + .12 * d, src, 1., pi), (T_ + .66 * d, ds, 1., pi), (T_ + .76 * d, ds, 0., pi)]; e['K'] = (src, ds)
    K.append((EV[-1]['t'] + EV[-1]['d'] * 1.25, np.array(repos), 0., 0)); K.append((99, np.array(repos), 0., 0)); i = max(k for k in range(len(K)) if K[k][0] <= t); A_, B_ = K[i], K[min(i + 1, len(K) - 1)]; u = sst(t, A_[0], B_[0]) if B_[0] > A_[0] else 0; di = np.linalg.norm(B_[1] - A_[1]); p = A_[1] + (B_[1] - A_[1]) * u; p = p + [0, (.05 if A_[3] and A_[2] and B_[2] else .16) * di * math.sin(math.pi * u), 0]; fe = A_[2] + (B_[2] - A_[2]) * u; p = p + [0, levee(a.nom, cote), 0]
    w = (1 - u if A_[3] and not B_[3] else 1.) if B_[3] or A_[3] else 0.   # 1 : main qui pousse, 0 : main ouverte ; retour au repos progressif
    m = a.V.pincer(cote, p, lerp((-sg * .22, -.42, 1), (-sg * .15, -.75, .75), w), lerp((sg * .12, 1, .42), (0, .75, .75), w), mele(mele('ouverte', 'prise', .45 * w), mele('pince', 'prise', w), fe))
    for e in EV:
        T_, d = e['t'], e['d']; src, ds = e['K']; u = (t - T_) / d
        if 'o' in e:
            c = src if u < .12 else ds if u > .66 else p; q = np.array([c[0], TY, c[2]]); [setattr(o, 'location', G(q)) for o in e['o']]; continue
        if u < .06: continue
        c = p if u < .72 else np.array([ds[0], ds[1] + levee(a.nom, cote), ds[2]]); so = .46 if u > .34 else -.34 + .80 * sst(u, .06, .34); k = sst(u, .16, .60); fa_ = 0. if e.get('cache') else sst(u, .18, .52); y_ = TY + .02 + e.get('z', 0.) if u > .80 else c[1] - (c[1] - TY - .02 - e.get('z', 0.)) * sst(u, .72, .80); carte_pos(a, e['n'], np.array([c[0], y_, c[2]]) + np.array([math.sin(e['a'] * k), 0, math.cos(e['a'] * k)]) * HC * so, e['a'] * k, math.pi * (1 - fa_), -.35 * math.sin(math.pi * min(1, max(0, u / .7))))
    return {**m, 'leve': 1}
def eclair(c, r=1., k=1., az=0., cle=(1, .78, .54), fr=(.32, .68, 1), ro=(1, .15, .06)):   # trois lampes autour du sujet
    if ARG: return
    c = Vector(c)
    for (x, y_, z), e, s_, col in (((-1.5, -2., 1.9), 95, .7, cle), ((1.9, 1.5, 1.6), 120, .7, fr), ((-1.9, 1.5, .9), 85, .7, ro), ((0, .3, 2.6), 45, .5, cle)): q = Vector((x * math.cos(az) - y_ * math.sin(az), x * math.sin(az) + y_ * math.cos(az), z)) * r; o = lampe('AREA', c + q, c, e * k * r * r, col, s_ * r, nom='ec'); o.visible_camera = False
def foule(L):   # silhouettes au loin, posées une fois : (nom, x, y, angle)
    for n, x, y_, an in L:
        a = act(n); o = bpy.data.objects.new('loin', a.o.data); sc.collection.objects.link(o); o.scale = (.1,) * 3; o.rotation_euler = (0, 0, an); o.location = (x, y_, -a.sol * .1)
def rideau(k=0., y0=44.):   # le grand rideau de velours qui cache la géante ; k : ouverture 0..1
    def f():
        L_ = []
        for sg in (1, -1):
            n, m = 420, 44; u = np.linspace(0, 1, n); w_ = np.linspace(0, 1, m); X = np.array([np.stack([u * 11.4, .55 * np.sin(u * 62 + .8 * np.sin(u * 9)) * (.55 + .45 * h_) + .18 * np.sin(u * 141), np.full(n, 34 * (1 - h_) + .05)], 1) for h_ in w_]).reshape(-1, 3); s = Mod(); s['velours'].add(X, grid(m, n, False)[:, ::-1] if sg > 0 else grid(m, n, False), 'velours'); O = s['or_']
            for z, r_ in ((1.2, .10), (1.6, .05), (.5, .06)): q = X[-n:].copy(); q[:, 1] -= .12; q[:, 2] = z; O.tube(q, r_, 'or_', 8)
            for i in range(0, n, 5): O.corne((X[-n + i, 0], X[-n + i, 1] - .12, 1.15), (0, -.05, -1), .75, .045, 'or_', n=6, m=5)
            for j, z in enumerate((7, 13, 19)): O.plaque(enseigne(SUITS[(j + (sg > 0)) % 4]), (5.7, -1.0, z), (1, 0, 0), (0, 0, 1), 1.5, .22, 'or_')
            e = bpy.data.objects.new('rid', None); sc.collection.objects.link(e); e.location = (0, y0, 0); e.scale = (sg, 1, 1); poser(s.finir('rideau'), 'rideau', e); L_.append(e)
        if not ARG: [lampe('SPOT', (sg * 7, y0 - 14, 1.0), (sg * 4, y0, 13), 26000, c, .8, 62) for sg, c in ((1, (1, .55, .28)), (-1, (1, .50, .24)))]; lampe('SPOT', (0, y0 - 16, 30), (0, y0, 8), 16000, (1, .72, .5), 1., 50)
        return L_
    for e in une('rideau', f): sg = math.copysign(1, e.scale.x); e.scale.x = sg * (1 - .80 * k); e.location.x = sg * 11.2 * .80 * k
# ================= la visite
def p_porte(t, x):
    rideau()
    def f(): poser(cadre(), 'cadre', loc=(0, -6, 0)); g = [bpy.data.objects.new('gond', None) for _ in 'ab']; [sc.collection.objects.link(q) for q in g]; B = battant(); [poser(B, 'bat', q) for q in g]; g[0].location = (-1.5, -6, 0); g[1].location = (1.5, -6, 0); g[1].scale = (-1, 1, 1); eclair((0, -7.4, 1.5), 1.25, 1.1); return g
    g = une('porte', f); th = 1.42 * sst(t, .55, 2.9); g[0].rotation_euler = (0, 0, th); g[1].rotation_euler = (0, 0, -th); h = act('hotesse'); yh = -6.60 + 1.3 * math.sin(th); h.place(0, yh, 0, math.pi); MA = {}; li = sst(t, 1.45, 2.05)
    for c, sg in (('L', -1), ('R', 1)):   # ses mains tiennent les poignées
        P_ = np.array([sg * (1.5 - (1.3 * math.cos(th) + .2 * math.sin(th))), -6 + 1.3 * math.sin(th) - .2 * math.cos(th), 1.63]); s2 = 1 if c == 'L' else -1; m = h.serrer(c, h.loc(P_), (-s2 * .62, .72, .30), (s2 * .30, .25, -1), mele('prise', 'ouverte', li)); q = dict(p=np.array([s2 * 4.7, 2.9, 1.5]), z=(s2 * .95, .22, .25), y=(-s2 * .1, .45, -.9)); MA[c] = dict(p=m['p'] * (1 - li) + q['p'] * li, z=np.array(m['z']) * (1 - li) + np.array(q['z']) * li, y=np.array(m['y']) * (1 - li) + np.array(q['y']) * li, f=m['f'], coude=(s2 * .55, -1, -.1))
    k = sst(t, 2.1, 3.); h.joue(e=ex((1, cligne(t, 4)), (.7, JOIE)), buste=RX(.10 * bosse(t, .2, 1.8, .5)) @ RY(-.45 * k), cou=RY(-.35 * k), tete=RY(-.85 * k) @ RX(-.05 * k), regard=(-.35 * k, 0), mains=MA); vise(lerp((1.02, -8.75, 1.72), (.72, -7.25, 1.66), ease(x)), lerp((-.10, -6, 1.50), (-.1, 4, 2.9), sst(t, 1.3, 3.4)), 27, 2.6, 5.6); cd.dof.focus_distance = max(.8, (cam.location - Vector((0, yh, 1.7))).length); salle(1.2)
LOIN = [('roi', -5.4, 3.2, 1.2), ('dame', 5.5, 4., -1.2), ('valet', 5.6, 11.8, -1.7), ('joker', -5.6, 12.6, 1.6), ('hotesse', -7.6, 5.4, .4), ('hotesse', 7.7, 5.4, -.4), ('dame', -5.8, 20, 1.3), ('roi', 5.9, 19, -1.3)]
def p_nef(t, x):
    rideau()
    def f(): foule(LOIN); a, b = act('dame'), act('valet'); [act(n).place(x_, y_, 0, an) for n, x_, y_, an in (('roi', -2.5, 3.0, .7), ('joker', 2.7, 6.0, -.8), ('hotesse', -1.5, 11, .2))]; [act(n).joue(cle=1, **vie(1, 3)) for n in ('roi', 'joker', 'hotesse')]
    une('nef', f); d, v = act('dame'), act('valet'); bal = lambda p: dict(L=dict(p=np.array([2.6, .6, .9 + .7 * math.sin(p)]), z=(.1, -1, .3), y=(1, 0, 0), f='repos'), R=dict(p=np.array([-2.6, .6, .9 - .7 * math.sin(p)]), z=(-.1, -1, .3), y=(-1, 0, 0), f='repos')); y0 = 1.2 + 1.0 * t
    for a, x_, ph in ((d, -.42, 0), (v, .42, 1.4)): p = 6.3 * t + ph; a.place(x_ + .015 * math.sin(p), y0 + .1 * ph, .018 * abs(math.sin(p)), math.pi); a.joue(buste=RY(.07 * math.sin(p)), tete=RY((.5 if a is d else -.4) * sst(t, .8 + ph * .5, 2.)) @ RX(-.12), mains=bal(p))
    vise(lerp((.9, -8, 1.45), (.25, -3.4, 2.5), ease(x)), lerp((0, 40, 9.5), (0, 40, 12.5), x), 25); lum(.5, 0, .25, .25, 0); salle(1.15)
def p_roulette(t, x):
    rideau()
    def f():
        E = bpy.data.objects.new('tr', None); sc.collection.objects.link(E); h = act('hotesse').place(0, 6); E.location = h.R.location; E.scale = (.1,) * 3; poser(table_donne(8.6, 8.4, h.sol, jeu=False), 'tr', E); W = bpy.data.objects.new('roue', None); sc.collection.objects.link(W); W.parent = E; W.location = (0, -4.75, TY + .25); W.scale = (2.4,) * 3; RF, RM = roulette(); poser(RF, 'rf', W); tr = poser(RM, 'rm', W); s = Sculpt(); s.perle((0, 0, 0), .030, 'porcelaine', 40); mb, _, _ = s.mesh('bille'); mb.materials.append(M.matiere('or_' if ARG else 'dent')); b = pose(mb, 'bille'); b.parent = W; [poser(pile(5 + 3 * i, k, .22, graine=i), 'p', E, loc=(x_, -y_, TY + .01)) for i, (k, x_, y_) in enumerate((('rubis', -5.2, 6), ('saphir', -5.9, 5.2), ('or_', 5.3, 6.2), ('emeraude', 5.9, 5.1), ('obsidienne', 4.9, 7)))]; eclair((0, 5.4, 1.3), 1.15); foule(LOIN[2:4]); return tr, b
    tr, b = une('roulette', f); h = act('hotesse'); th0 = lambda u: -2.2 + 2.1 * ss(np.float64(u), .35, 1.15) if u < 1.0 else None; w = 4.6; a1 = -2.2 + 2.1 * sst(t, .35, 1.05); an = a1 if t < .78 else (-2.2 + 2.1 * sst(.78, .35, 1.05)) + w * (1 - math.exp(-(t - .78) * .32)) / .32; [setattr(o, 'rotation_euler', (0, 0, an)) for o in tr]
    r_ = 1.16 - .30 * sst(t, 2.4, 3.6); ab = 9 * (1 - math.exp(-t * .5)) * 1.25; b.location = (r_ * math.cos(-ab), r_ * math.sin(-ab), .15 - .115 * sst(t, 2.4, 3.6) + .03 * abs(math.sin(9 * t)) * bosse(t, 2.7, 3.8)); q = min(t, .80); aa = -2.2 + 2.1 * sst(q, .35, 1.05); br = np.array([.56 * math.cos(aa + math.pi), TY + .25 + .80, 4.75 - .56 * math.sin(aa + math.pi) * 1.0]); br = np.array([.56 * math.cos(aa), TY + 1.08, 4.75 - .56 * math.sin(aa)]); k = sst(t, .80, 1.5); m = h.V.pincer('R', br * (1 - k) + np.array([-2.5, TY + .5, 3.0]) * k + [0, .5 * math.sin(math.pi * k), 0], (.12, -.55, 1), (0, 1, .5), mele('pince', 'repos', k)); v = vie(t, 1); h.joue(e=ex((1, cligne(t, 6)), (.6 + .3 * sst(t, 1.4, 2.4), RUSE)), buste=RX(.26 - .16 * k) @ v['buste'], tete=RX(.18 - .26 * sst(t, 1.4, 2.2)) @ RY(.25 * sst(t, 1.6, 2.6)), regard=(.15 * sst(t, 1.6, 2.6), -.25 * (1 - sst(t, 1.4, 2.2))), mains=dict(R=m, L=dict(p=np.array([2.7, TY + .42, 2.6]), z=(-.35, -.15, 1), y=(.1, 1, .1), f='repos')))
    d = act('dame'); d.place(-.72, 5.0, 0, 2.55); d.joue(e=ex((1, cligne(t, 9)), (sst(t, 1.3, 2.4), JOIE)), **{**vie(t, 5), 'tete': RX(.22) @ RY(-.12)}, mains=dict(L=main_table(d, 'L', -.62, 5.36, 1.13), R=main_table(d, 'R', -.36, 5.22, 1.13))); vise(lerp((.86, 4.45, 1.66), (.42, 4.35, 1.98), ease(x)), lerp((-.20, 5.7, 1.42), (-.10, 5.72, 1.44), x), 30, None, 5.6); salle(.9)
def p_machines(t, x):
    rideau()
    def f():
        MM = machine(); RR = rouleau(); LL = levier(); poser(MM, 'm', loc=(0, 6, 0)); R_ = [poser(RR, 'r', loc=(q, 6.27, 1.34)) for q in (-.24, 0, .24)]; L_ = poser(LL, 'l', loc=(.60, 6.18, 1.25)); poser([q for q in lumiere_fond()], 'fd', loc=(0, 6, 0))
        for i in (-2, -1, 2): poser(MM, 'm', loc=(i * 1.25 + (.5 if i > 0 else 0), 6.2 + .12 * abs(i), 0)); [poser(RR, 'r', loc=(i * 1.25 + (.5 if i > 0 else 0) + q, 6.47 + .12 * abs(i), 1.34), rot=(i + q * 9, 0, 0)) for q in (-.24, 0, .24)]
        eclair((.35, 5.5, 1.4), 1.1, 1.); return R_, L_, piece()
    R_, L_, PI_ = une('mach', f); tr = .55; ph = 1.75 * (sst(t, tr, 1.15) - sst(t, 1.35, 2.1)) + .12; [setattr(o, 'rotation_euler', (ph, 0, 0)) for o in L_]
    for i, G_ in enumerate(R_): T1 = 2.15 + .38 * i; u = min(max(t - 1.0, 0), T1 - 1.0); D_ = T1 - 1.0; n = (5 + 2 * i) * 2 * math.pi; q = n * (1 - (1 - u / D_) ** 1.6) + .10 * math.exp(-max(0, t - T1) * 9) * math.sin(max(0, t - T1) * 38) - n; [setattr(o, 'rotation_euler', (-q, 0, 0)) for o in G_]
    j = act('joker'); j.place(1.13, 5.72, 0, -.50); kb = Vector((.60, 6.18, 1.25)) + Vector((0, -math.sin(ph) * .56, math.cos(ph) * .56)); li = sst(t, 1.35, 1.7); m = j.serrer('R', j.loc(kb), (-.45, .1 - .55 * sst(t, tr, 1.15), 1), (-.35, 1, .3), mele('prise', 'ouverte', li)); k = sst(t, 2.95, 3.35); sec = math.sin(t * 17) * k; p1 = np.array([-2.7 + .1 * sec, 8.2 + .35 * sec, 3.2]); p0 = np.array([-2.2, 3.4, 3.4]); m['p'] = (m['p'] * (1 - li) + p0 * li) * (1 - k) + p1 * k; m['z'] = np.array(m['z']) * (1 - k) + np.array([-.1, 1, .25]) * k; m['y'] = np.array(m['y']) * (1 - k) + np.array([-.3, .1, -1]) * k
    ml = dict(p=np.array([2.2, 2.2, 3.2]) * (1 - k) + np.array([2.7 - .1 * sec, 8.0 - .35 * sec, 3.0]) * k, z=np.array([-.5, .1, 1]) * (1 - k) + np.array([.1, 1, .25]) * k, y=np.array([.4, 1, 0]) * (1 - k) + np.array([.3, .1, -1]) * k, f=mele('repos', 'ouverte', k)); at = bosse(t, 1.3, 3.0, .4); j.joue(e=ex((1, cligne(t, 3)), ((1 - at) * (1 - k), RUSE), (at, dict(sourcil_int=.7, sourcil_ext=.5, machoire=.16, clos=-.25)), (k * (1 + .12 * sec), RIRE)), buste=RX(.16 * bosse(t, .3, 1.4) - .12 * k + .03 * sec) @ RY(-.18), tete=RY(-.45 * (1 - k)) @ RX(.02 - .14 * k + .05 * sec), regard=(-.35 * (1 - k), 0), mains=dict(R=m, L=ml))
    if t > 2.95:   # la pluie de pièces
        g = np.random.default_rng(5)
        for i in range(150):
            t0 = 2.95 + g.uniform(0, 1.3); u = t - t0; vx, vy, vz = g.normal(0, .38), -g.uniform(.5, 1.5), g.uniform(1.0, 2.7); 
            if u < 0: continue
            z = .80 + vz * u - 4.9 * u * u; T_ = (vz + math.sqrt(vz * vz + 19.6 * .79)) / 9.8; so = z < .012; u2 = min(u, T_); o = bpy.data.objects.new('pc', PI_[0]); o.location = (g.uniform(-.2, .2) + vx * u2, 5.70 + vy * u2, .012 if so else z); o.rotation_euler = (g.uniform(-.2, .2), 0, i) if so else (9 * u + i, 7 * u, i); o.scale = (.026,) * 3; sc.collection.objects.link(o); EPH.append(o)
    vise(lerp((-.35, 3.0, 1.50), (.25, 3.25, 1.45), ease(x)), lerp((.44, 6, 1.52), (.60, 6, 1.52), x), 29, None, 5.6); salle(.9)
def lumiere_fond(): return []
def table_cartes():
    E = bpy.data.objects.new('tc', None); sc.collection.objects.link(E); h = act('hotesse').place(0, 6); E.location = h.R.location; E.scale = (.1,) * 3; poser(table_donne(7.4, 6.6, h.sol), 'tc', E); poser(sabot(), 'sb', E, loc=(SAB[0], -SAB[2], TY)); eclair((0, 5.4, 1.35), 1.1); return E
def joueurs_table(t, tete_=None, E_=None):
    for n, x_, y_, an, g in (('roi', -.66, 4.93, 2.75, 2), ('valet', .66, 4.93, 3.53, 7), ('dame', 0., 4.80, math.pi, 5)):
        a = act(n).place(x_, y_, 0, an); f_ = np.array([math.sin(an), -math.cos(an)]); s_ = np.array([math.cos(an), math.sin(an)]); v = vie(t, g); v['tete'] = (tete_ or {}).get(n, RX(.12)) @ v['tete']; a.joue(e=ex((1, cligne(t, g)), (1, (E_ or {}).get(n, {}))), **v, mains={c: main_table(a, c, *(np.array([x_, y_]) + f_ * .29 + s_ * q * .15), 1.135) for c, q in (('L', 1), ('R', -1))})
DON = [dict(t=.35 + .74 * i, d=.60, n=n, p=p, a=a, z=.05 * (i // 3)) for i, (n, p, a) in enumerate((('9h', (-2.25, 4.5), -.35), ('Dc', (0, 4.75), .04), ('10s', (2.2, 4.5), .35), ('8d', (-1.62, 4.62), -.16), ('As', (.66, 4.86), -.20), ('Vh', (2.86, 4.55), .52)))]
def suivi(V, t, t0, pas, l):   # le regard glisse d'une carte à la suivante au lieu de sauter
    return V[0] + sum((V[k] - V[k - 1]) * sst(t, t0 + pas * k - l, t0 + pas * k + l) for k in range(1, len(V)))
def p_cartes(t, x):
    rideau()
    une('tc', table_cartes); h = act('hotesse'); joueurs_table(t); m = donner(h, t, DON, (1.75, TY + .45, 3.0), 'L'); rx = suivi([e['p'][0] for e in DON], t, .35, .74, .20); v = vie(t, 1); b_ = bosse(t, .47, .90, .17); m = {**m, 'coude': lerp((.75, -1, -.45), (1.1, -.35, .75), b_)}; h.joue(e=ex((1, cligne(t, 6)), (.5 + .4 * bosse(t, 3.9, 6, .5), RUSE)), buste=RY(-.34 * b_) @ RX(.20 - .06 * b_) @ v['buste'], tete=RY(.09 * rx * bosse(t, .3, 4.6, .5)) @ RX(.22 - .22 * sst(t, 4.5, 5.0)), regard=(.05 * rx, -.2 * (1 - sst(t, 4.5, 5))), mains=dict(L=m, R=dict(p=np.array([-1.7 - .75 * b_, TY + .42, 2.7 - .25 * b_]), z=(.3, -.15, 1), y=(-.1, 1, .1), f='repos')))
    if t < 2.75: vise(lerp((.33, 4.35, 1.86), (.34, 4.6, 1.80), t / 2.75), (.0, 5.85, 1.45), 31, None, 4.)
    else: k = (t - 2.75) / 2.75; vise(lerp((-.50, 4.98, 1.40), (-.34, 5.02, 1.47), ease(k)), lerp((.06, 5.62, 1.27), (.05, 5.9, 1.56), sst(t, 4.2, 5.2)), 30, None, 2.8)
    salle(.9)
def fond(): une('fond', lambda: ([poser(cadre(), 'cadre', loc=(0, -6, 0))] + [poser(battant(), 'bat', loc=(sg * 1.5, -6, 0), rot=(0, 0, 0 if sg < 0 else 0), sc=(-sg, 1, 1)) for sg in (1, -1)]))
def p_jetons(t, x):
    rideau()
    def f(): E = une('tc', table_cartes); return [(poser(pile(n, k, .24, graine=i), 'pj', E), n) for i, (k, n) in enumerate((('rubis', 12), ('or_', 9), ('saphir', 10), ('emeraude', 7)))]
    PJ = une('pj', f); h = act('hotesse'); hp = lambda n: n * .24 * .165 * 1.02; EL = [dict(t=.15, d=1.15, o=PJ[0][0], h=hp(12), de=(1.1, 2.5), p=(.62, 3.82)), dict(t=1.55, d=1.15, o=PJ[1][0], h=hp(9), de=(1.7, 2.5), p=(1.25, 3.76))]; ER = [dict(t=.75, d=1.15, o=PJ[2][0], h=hp(10), de=(-1.1, 2.5), p=(-.02, 3.80)), dict(t=2.1, d=1.05, o=PJ[3][0], h=hp(7), de=(-1.6, 2.5), p=(-.66, 3.74))]; ml = donner(h, t, EL, (2.0, TY + .45, 2.6), 'L'); mr = donner(h, t, ER, (-2.0, TY + .45, 2.6), 'R'); h.joue(e=ex((1, cligne(t, 14)), (.75, RUSE)), buste=RX(.26) @ RY(.05 * math.sin(2.2 * t)), tete=RX(.24 - .16 * bosse(t, 1.0, 1.9, .3)) @ RY(.16 * math.cos(3.2 * t)), regard=(.10 * math.cos(3.2 * t), -.25 + .25 * bosse(t, 1.0, 1.9, .3)), mains=dict(L=ml, R=mr)); [carte_pos(h, n, np.array([p[0], TY + .02 + .05 * i, p[1] + .04]), a) for i, (n, p, a) in enumerate((('Dc', (0, 4.75), .04), ('As', (.66, 4.86), -.20)))]
    k = sst(t, 2.35, 2.75); joueurs_table(t, dict(dame=RX(.20 - .16 * k)), dict(dame=ex((1 - k, dict(sourcil_int=.5, machoire=.1)), (k, {**JOIE, 'sourire': 1.0, 'machoire': .12})), roi=ex((k, RAGE)), valet=ex((k, STUP)))); fond()
    if t < 2.2: k = t / 2.2; vise(lerp((.31, 4.98, 1.37), (.24, 5.04, 1.43), ease(k)), lerp((.02, 5.66, 1.25), (.0, 5.78, 1.38), ease(k)), 28, None, 3.5); cd.dof.focus_distance = .62
    else: k = (t - 2.2) / 1.3; vise(lerp((.44, 5.58, 1.56), (.36, 5.52, 1.55), ease(k)), (-.02, 4.85, 1.46), 33, None, 3.2)
    salle(.9)
def p_fumoir(t, x):
    rideau()
    def f():
        poser(fauteuil(), 'f', loc=(0, 6, 0)); poser(gueridon(), 'g', loc=(.86, 5.75, 0)); poser(paravent(), 'pv', loc=(0, 7.3, 0)); r_ = act('roi').place(0, 5.98, 0, 0); r_.R.location.z = .47; g = genoux('pourpre'); o = pose(g, 'gx'); o.parent = r_.R; s = Mod(); tore(s['or_'], (0, 0, .004), 1.62, .012, 'or_', 160, 8); tour(s['velours'], [(1.6, .004), (0, .006)][::1], 'velours', 120); poser(s.finir('tapis'), 'tp', loc=(.2, 5.6, 0))
        c = Mod(); c['bois'].tube([(0, 0, q) for q in np.linspace(0, 1.25, 30)], .085 + .012 * np.sin(np.linspace(0, 3.1, 30)), 'bois', 24); c['or_'].tube([(0, 0, q) for q in (.36, .52)], .098, 'or_', 24); c['braise'].perle((0, 0, 1.25), .078, 'braise', 20, (1, 1, .6)); cg = bpy.data.objects.new('cig', None); sc.collection.objects.link(cg); cg.parent = r_.R; poser(c.finir('cigare'), 'ci', cg); eclair((0, 5.7, 1.1), 1., .55, cle=(1, .62, .30)); lampe('POINT', (.91, 5.87, 1.12), (0, 0, 0), 26, (1, .55, .22), .10) if not ARG else None; return cg
    cg = une('fum', f); r_ = act('roi'); V = r_.V; bou = V.C.lv; k = bosse(t, .35, 2.05, .65); tir = bosse(t, 1.0, 1.9, .3); sou = bosse(t, 2.35, 3.7, .35); loin_ = np.array([-2.6, 4.9, 4.4]); T0_ = np.array([-.30, bou[1] - .02, bou[2] + .85]); p = loin_ * (1 - k) + T0_ * k + [0, .35 * math.sin(math.pi * k), .5 * math.sin(math.pi * k)]; dc = nz(np.array([-.25, .55, .8]) * (1 - k) + np.array([-.42, .12, 1.]) * k); m = V.pincer('R', p, nz(np.array([.10, .8, .6]) * (1 - k) + np.array([.62, .62, .30]) * k), nz(np.array([-.75, .1, .5]) * (1 - k) + np.array([-.35, -.1, 1.]) * k), 'cigare'); C0 = p - dc * .42; bz = G(dc); bx = bz.orthogonal().normalized(); cg.matrix_local = base(bx, bz.cross(bx), bz, G(C0), 1.)
    v = vie(t, 2, .7); r_.joue(e=ex((1, cligne(t, 12)), (tir, dict(rond=.7, joue=-.2, plisse=.35, fronce=.35)), (sou, dict(rond=.9, machoire=.16, plisse=.5, sourcil_ext=.3)), (sst(t, 3.6, 4.2), RUSE)), buste=RX(-.10) @ v['buste'], tete=RX(.02 - .16 * sou) @ RY(-.12 * k + .22 * sst(t, 2.2, 2.9)) @ v['tete'], regard=(.1, -.1 * k), mains=dict(R=m, L=dict(p=np.array([5.0, 3.1, 3.3]), z=(.06, -.22, 1), y=(.2, 1, .1), f='repos')))
    bt_ = r_.mon(C0 + dc * 1.28)   # fumées : le bout du cigare, le cendrier, la bouffée
    for i, (P0, H_, w_, e_) in enumerate(((bt_, 1.0, .05, .55), (np.array([.98, 5.61, .67]), 1.3, .06, .45))): u = np.linspace(0, 1, 46); EPH.append(volute(np.stack([P0[0] + w_ * 2.4 * u ** 1.3 * np.sin(7 * u - 2.4 * t + i), P0[1] + w_ * 1.5 * u * np.cos(5 * u - 1.9 * t + 2 * i), P0[2] + H_ * u], 1), .005 + .075 * u ** 1.2, (.72, .80, 1), e_))
    if t > 2.4:
        md = nz(np.array([.22, .05, 1.])); 
        for i in range(9):
            a0 = 2.42 + .13 * i; u = (t - a0) / 1.7
            if 0 < u < 1.: g = np.random.default_rng(i); q0 = r_.mon(bou + [.1, .02, .1]); d3 = np.array(r_.mon(md)) - np.array(r_.mon([0, 0, 0])); d3 /= np.linalg.norm(d3); L_ = .06 + .75 * u ** .6; w3 = np.linspace(.15, 1, 24); sw = np.stack([.05 * np.sin(6 * w3 + i + 3 * t), 0 * w3, .10 * w3 * u + .04 * np.cos(5 * w3 + 2 * i + 2 * t)], 1) * u; EPH.append(volute(q0 + d3 * (w3 * L_)[:, None] + sw, (.02 + .16 * u) * np.sin(np.pi * np.linspace(.05, .97, 24)) ** .6 + .004, (1, .82, .62),   .50 * (1 - u) ** 1.2))
    vise(lerp((-.72, 4.05, 1.24), (.16, 4.30, 1.42), ease(x)), lerp((.06, 6, 1.14), (.02, 6, 1.32), x), 34, None, 3.2); salle(.55)
def p_billard(t, x):
    rideau()
    def f(): poser(billard(), 'b', loc=(0, 7, 0)); q = bpy.data.objects.new('q', None); sc.collection.objects.link(q); poser(queue(), 'q', q); B = [pose(boule(i), 'bo') for i in range(16)]; [setattr(o.data.materials, 'clear', None) if False else None for o in B]; eclair((-.4, 7, 1.1), 1.35, .9, -1.2); poser([m for m in table_lampe()], 'tl', loc=(0, 7, 0)); foule([('dame', -.9, 8.6, .35), ('roi', .5, 8.9, -.1)]); act('dame'); return q, B, casse(7.5)
    q, B, CA = une('bil', f); T1 = 1.30; P_, Q_, vi = CA[min(len(CA) - 1, max(0, int((t - T1) * 96)))]
    for i, o in enumerate(B): o.hide_render = not vi[i]; o.location = (P_[i][0], 7 + P_[i][1], BZ + RB_); o.rotation_euler = Matrix(Q_[i].tolist()).to_euler()
    s_ = -.05 - .10 * bosse(t, .15, .7, .25) - .22 * sst(t, .75, 1.12) + .30 * float(ss(np.float64(t), 1.14, 1.36)); tip = np.array([-.62 + s_, 7., BZ + .040]); d = nz([1, 0, -.115]); bt_ = tip - d * 1.45; q.location = bt_; q.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); v = act('valet'); v.place(-1.80, 7.17, 0, math.pi / 2); pt = lambda x_: tip + d * (x_ - tip[0]) / d[0]; pl = pt(-1.40); k = sst(t, 1.7, 2.5); mr = v.serrer('R', v.loc(bt_ + d * .28), (.30, -.95, .30), (-1, -.1, .1), 'prise'); ml = v.V.pincer('L', v.loc(pl), (-.25, -.12, 1), (.10, 1, .10), 'pince'); v.joue(e=ex((1, cligne(t, 8)), ((1 - k) * sst(t, .1, .5), {'clos.R': .75, 'fronce': .5, 'serre': .3}), (k, JOIE)), bas=RX(.10), buste=RX(.82 - .10 * k), cou=RX(-.30), tete=RX(-.42 - .05 * k) @ RY(.05), regard=(0, .05), mains=dict(L=ml, R=mr)); vise(lerp((1.36, 6.78, 1.045), (1.16, 6.62, 1.15), ease(x)), lerp((-1.2, 7.08, 1.17), (-1.1, 7.06, 1.12), x), 31, None, 5.); cd.dof.focus_distance = 2.4 - .9 * sst(t, 1.2, 1.7); salle(.9)
def table_lampe():
    s = Mod(); O = s['or_']; O.tube([(x_, 0, 2.55) for x_ in np.linspace(-.9, .9, 20)], .025, 'or_', 12, strie=.14, ns=5, tw=20)
    for x_ in (-.75, 0, .75): tour(s['emeraude'], [(.26, 2.18), (.22, 2.28), (.12, 2.38), (.05, 2.42)], 'emeraude', 60, (x_, 0, 0)); tore(O, (x_, 0, 2.18), .26, .014, 'or_', 70, 8); O.tube([(x_, 0, z) for z in (2.4, 2.56)], .02, 'or_', 8); s['bougie'].perle((x_, 0, 2.24), .06, 'braise', 14)
    [O.tube([(x_, 0, z) for z in np.linspace(2.55, 14, 6)], .012, 'or_', 6) for x_ in (-.8, .8)]; return s.finir('lamp')
def nage(P, s0, ech, t, haut=(0, 0, 1), onde=.30, tete_=np.eye(3), plie=0.):   # P va de la queue vers la tête ; s0 : place de la tête sur le chemin
    C = P if isinstance(P, Chemin) else Chemin(P); f = lambda u: C(max(0, s0 - u * ech)) + np.array([math.sin(u * .9 - t * 2.6), 0, .6 * math.sin(u * .7 - t * 2.1 + 1)]) * onde * ech * min(1, u / 4); leviathan(f, lambda u: haut, ech, tete_, t, plie=plie)
def volee(t, n, centre, R, H, graine=1, vit=1., sc_=.55, jet=None):   # cartes ou jetons qui tourbillonnent
    g = np.random.default_rng(graine); N_ = [f'{r_}{s_}' for r_ in ('A', 'R', 'D', 'V', '10') for s_ in 'shdc']
    for i in range(n):
        a0, r, z0, w1, w2, w3, v = g.uniform(0, 6.28), R * g.uniform(.35, 1) ** .7, g.uniform(0, H), *g.uniform(-2.4, 2.4, 3), g.uniform(.25, .6); a = a0 + vit * v * t; z = (z0 - vit * 1.1 * t * v) % H; 
        for me in (jet[i % len(jet)] if jet else [pcarte(N_[i % 20])]): o = bpy.data.objects.new('vol', me); o.location = Vector(centre) + Vector((r * math.cos(a), r * math.sin(a), z)); o.rotation_euler = (w1 * t + i, w2 * t + 2 * i, w3 * t); o.scale = (sc_,) * 3; sc.collection.objects.link(o); EPH.append(o)
L_NEF = Chemin([(8, 36, 8), (8.5, 45, 12), (9.2, 53, 19), (8.5, 62, 28), (2, 67, 32.5), (-6, 65, 31), (-9, 57, 25), (-8.4, 49, 19), (-7.8, 41, 14), (-7, 34, 10), (-6.2, 27, 7.5)])
L_VOL = Chemin([(9, 80, 30), (3, 68, 33), (-8, 60, 27), (-8, 50, 18), (0, 43, 12), (6.5, 35, 11), (4, 27, 13), (-3, 21, 10.5), (-4.5, 13, 8.5), (-1, 5, 9), (4, -4, 11), (6, -14, 12)])
def p_leviathan(t, x):   # la Dame et le Joker lèvent les yeux
    une('lv', lambda: (eclair((0, 5.2, 1.6), 1.2, .8), None)); salle(.40); lum(1.2, 0, .3, .3, 0); nage(L_VOL, 74 + 7.2 * t, 1.75, t, (0, 0, 1), .22); h = L_VOL(74 + 7.2 * t - 3); suivre(h, [((3, 9, 9), 9000, (.35, .72, 1), 5), ((-7, 3, 5), 3500, (.30, .65, 1), 4), ((3, -11, -2.5), 2600, (1, .72, .42), 1.6), ((-8, -4, -4), 2600, (1, .16, .07), 2)]); k = sst(t, .15, .9); tx = .35 * sst(t, .6, 2.8)
    for n, x_, y_, an, g in (('dame', -.80, 4.9, 2.2, 3), ('joker', .92, 5.3, 3.9, 8)): a = act(n).place(x_, y_, 0, an); s2 = 1 if n == 'dame' else -1; a.joue(e=ex((1, cligne(t, g)), (k, STUP)), buste=RX(-.10 * k), cou=RX(-.12 * k), tete=RX(-.34 * k) @ RY(s2 * (.55 - tx) * k), regard=(s2 * .2, .25 * k), mains=dict(L=dict(p=np.array([1.2, 3.2 + 3.1 * k, 3.0 - .6 * k]), z=(-.25, .75, .4), y=(.2, -.3, 1), f=mele('repos', 'ouverte', k)), R=dict(p=np.array([-2.6, 1.0, 1.3]), z=(-.1, -1, .3), y=(-1, 0, 0), f='repos')))
    vise(lerp((.15, 2.2, 1.30), (.0, 2.5, 1.22), x), lerp((-.1, 14, 6.2), (-.3, 14, 7.0), ease(x)), 21)
def p_gueule(t, x):
    k = sst(t, 0, 1.5); C = lambda u: np.array([1.6 * math.sin(u * .33 - t * .8) * min(1, u / 3), 20 + u * 1.3, 8.8 + 1.5 * math.sin(u * .28) + .10 * math.sin(t * 2)]); R_ = rot([0, 0, 1], .55 * (1 - k)) @ rot([1, 0, 0], .16 - .22 * k + .05 * math.sin(t * 2)); lum(1, 0, .3, .3, 0); leviathan(C, lambda u: (0, 0, 1), 1.6, R_, t); salle(.45); suivre((0, 20, 9), [((4, 5, 6), 5200, (.32, .70, 1), 3), ((-6, 3, 3), 3000, (1, .16, .06), 3), ((-4, -7, 6), 2300, (1, .74, .46), 1.2), ((3, -9, -4), 500, (.4, .7, 1), 3)]); vise(lerp((-4.2, 8.6, 6.6), (-1.5, 10.2, 7.5), ease(x)), (.5, 20, 8.6), 40, None, 0)
# ================= le jeu final : la géante
EK = 3.; PK = np.array([0, 58, -4.9]); ZT = PK[2] + TY * EK; YJ = 38.6; XJ = dict(roi=-5.1, dame=-1.7, valet=1.7, joker=5.1); SG = np.array([2.35, TY + .45, 2.3])
def geante(): g = act('geante', EK); g.place(*PK, 0., True); return g
def table_geante():
    g = geante(); E = bpy.data.objects.new('tg', None); sc.collection.objects.link(E); E.location = g.R.location; E.scale = (EK,) * 3; poser(table_donne(3.05, 4.6, -4., seg=260, ep=.26), 'tg', E); poser(sabot(), 'sb', E, loc=(SG[0], -SG[2], TY), sc=.8); s = Mod(); z0 = ZT - .86
    boite(s['obsidienne'], (-10.2, YJ - 1.5, z0 - .5), (10.2, YJ + .85, z0), 'pierre'); s['or_'].tube([(x_, YJ - 1.5, z0 - .02) for x_ in np.linspace(-10.2, 10.2, 60)], .05, 'or_', 12, strie=.15, ns=5, tw=80)
    for i in range(12): z = z0 - .28 * (i + 1); y_ = YJ - 1.5 - .42 * (i + 1); boite(s['obsidienne'], (-10.2, y_, z - .4), (10.2, y_ + .5, z), 'pierre'); s['or_'].tube([(x_, y_ - .005, z - .02) for x_ in np.linspace(-10.2, 10.2, 50)], .022, 'or_', 8)
    poser(s.finir('estrade'), 'es'); [lampe('SPOT', (XJ[n], YJ - 3.5, z0 + 5), (XJ[n], YJ, z0 + 1), 420, (1, .76, .50), .3, 34) for n in XJ] if not ARG else None; [lampe('SPOT', (XJ[n] + 1.5, YJ + 3.5, z0 + 3.2), (XJ[n], YJ, z0 + 1.3), 260, (.4, .72, 1), .2, 40) for n in XJ] if not ARG else None; lampe('AREA', (0, 41, 20), (0, 46, ZT), 1500, (1, .80, .56), 3., nom='tapisG') if not ARG else None; return E
def quatre(t, E_=None, tete_=None, mains=None, seuls=None, cle=None):   # les quatre joueurs sur l'estrade, face à la géante
    for i, n in enumerate(('roi', 'dame', 'valet', 'joker')):
        if seuls and n not in seuls: continue
        a = act(n).place(XJ[n], YJ, ZT - .86, math.pi - XJ[n] * .02); v = vie(t, i * 2 + 1); v['tete'] = (tete_ or {}).get(n, RX(-.28)) @ v['tete']; a.joue(cle=cle, e=ex((1, cligne(t, i + 20) if not seuls else {}), (1, (E_ or {}).get(n, {}))), **v, mains=(mains or {}).get(n) or {c: main_table(a, c, XJ[n] - q * .24, YJ + .30, ZT + .24) for c, q in (('L', 1), ('R', -1))})
def corps(t, e, regard=(0, 0), tx=0., ty=0., pen=.30, mains={}): v = vie(t, 1, .6); geante().joue(e=ex((1, cligne(t, 31)), (1, e)), regard=regard, buste=RX(pen) @ v['buste'], cou=RX(-pen * .45), tete=RY(tx) @ RX(ty) @ v['tete'], mains=mains)
RG = dict(p=np.array([-2.35, TY + .50, 3.0]), z=(.25, -.15, 1), y=(-.1, 1, .1), f='griffe', e=.05); RGL = dict(p=np.array([2.35, TY + .50, 3.0]), z=(-.25, -.15, 1), y=(.1, 1, .1), f='griffe', e=.05)
def p_visage(t, x): rideau(ease(min(1, .06 + .94 * sst(t, .1, 1.7)))); corps(t, ex((sst(t, 2.2, 3.1), RUSE)), tx=-.26 + .30 * sst(t, 1.3, 2.9), ty=.10 - .13 * sst(t, 1.2, 2.6), pen=.05, mains=dict(L=RGL, R=RG)); lum(.10, .14, 1., 1.2, .05); salle(.5); yeux(.02 + 1.1 * sst(t, 1.7, 2.1) + 1.5 * math.exp(-((t - 2.1) / .14) ** 2)); vise(lerp((-9., 33, 16.5), (-5.2, 36, 18.4), ease(x)), lerp((0, 57, 20.8), (0, 57, 21.8), x), 42, None, 0); nage(L_NEF, 40 + t, 2.1, t); volee(t, 40, (0, 50, 8), 12, 26, 3)
XG = [q / EK for q in (-5.1, -1.7, 1.7, 5.1)]; DG = [dict(t=.45 + 1.15 * i, d=1.30, n=n, p=(XG[i], 4.25), a=a) for i, (n, a) in enumerate((('Rc', -.12), ('As', 0), ('Vd', 0.), ('9c', .12)))]
def p_donne(t, x):
    rideau(1.); une('tg', table_geante); m = donner(geante(), t, DG, (2.3, TY + .55, 3.0), 'L', SG); rx = suivi(XG, t, .45, 1.15, .25); corps(t, RUSE, (.08 * rx, -.15), .10 * rx * bosse(t, .4, 5.4, .5), .24, .36, dict(L=m, R=dict(p=np.array([-2.55, TY + .50, 1.95]), z=(.05, -.15, 1), y=(-.1, 1, .1), f='griffe', e=.05))); quatre(t); yeux(1.2); lum(1.3, 1.7, 1.2, 1.2, 1.2); vise(lerp((2.6, 26.5, 8.6), (-1.6, 25., 11.2), ease(x)), lerp((0, 50, 9.4), (0, 50, 11.2), x), 23); salle(.8); volee(t, 24, (0, 64, 6), 10, 30, 3)
def p_mises(t, x):
    def f(): E = une('tg', table_geante); return [(poser(pile(n, k, .27, graine=i), 'pg', E), n * .27 * .165 * 1.02) for i, (k, n) in enumerate((('or_', 11), ('rubis', 14), ('saphir', 9), ('emeraude', 12)))]
    P_ = une('pg', f); g = geante(); ER = [dict(t=.10, d=1.5, o=P_[0][0], h=P_[0][1], de=(-.9, 2.5), p=(-.50, 4.5)), dict(t=1.85, d=1.4, o=P_[2][0], h=P_[2][1], de=(-1.5, 2.5), p=(-1.15, 4.4))]; EL = [dict(t=.75, d=1.5, o=P_[1][0], h=P_[1][1], de=(.9, 2.5), p=(.35, 4.6)), dict(t=2.4, d=1.4, o=P_[3][0], h=P_[3][1], de=(1.5, 2.5), p=(1.0, 4.4))]; mr = donner(g, t, ER, (-2.2, TY + .5, 2.7), 'R'); ml = donner(g, t, EL, (2.2, TY + .5, 2.7), 'L'); [carte_pos(g, e['n'], np.array([e['p'][0], TY + .02, e['p'][1] + .05]), e['a']) for e in DG]; corps(t, RUSE, (0, -.2), 0, .30, .40, dict(L=ml, R=mr)); rideau(1.); k = sst(t, .7, 1.3); quatre(t, dict(dame=ex((k, STUP)), valet=ex((k, STUP))), dict(dame=RX(-.12) @ RY(-.3), valet=RX(-.12) @ RY(.3))); yeux(1.2); lum(.8, .85, 1.2, 1.2, 1.2); vise(lerp((1.2, 33.6, 6.3), (-.5, 34.2, 6.9), ease(x)), lerp((-.2, 46, 5.4), (0, 48, 7.8), sst(t, .8, 3.2)), 24); salle(.8)
def p_reactions(t, x):   # quatre visages, une seconde chacun
    une('tg', table_geante); i = min(3, int(t)); u = t - i; n = ('roi', 'dame', 'valet', 'joker')[i]; k = sst(u, .12, .50); s_ = math.sin(u * 19); E_ = dict(roi=ex((1 - k, DOUTE), (k, RAGE)), dame=ex((1 - k, dict(sourire=.2)), (bosse(u, .25, .95, .16), CLIN)), valet=ex((1 - k, dict(fronce=.4)), (k, STUP)), joker=ex((1 - k, RUSE), (k * (1 + .12 * s_), RIRE))); H_ = dict(roi=RX(.06 * k), dame=RX(-.05) @ RY(.18 - .3 * k) @ RZ(.10 * k), valet=RX(-.12 * k), joker=RX(-.10 * k + .05 * s_ * k) @ RZ(-.08)); me = act(n); mm = dict(p=np.array([1.35, 6.1, 2.6]) * k + np.array([1.4, 3.6, 3.2]) * (1 - k), z=(-.3, .9, -.05), y=(.5, .2, 1), f='ouverte'); quatre(t, E_, H_, dict(valet=dict(L=mm, R=main_table(act('valet').place(XJ['valet'], YJ, ZT - .86, math.pi - XJ['valet'] * .02), 'R', XJ['valet'] + .24, YJ + .3, ZT + .24))), seuls=(n,)); une('rl' + n, lambda: eclair((XJ[n], YJ, ZT + .7), .8, .9, math.pi)); c = me.mon((me.V.C.OE[0] + me.V.C.OE[1]) / 2 + [0, -.25, 0]); sd = (-1) ** i; vise(c + np.array([sd * (.24 - .05 * u), .98 - .12 * u, .03]), c + np.array([0, 0, .0]), 42, None, 2.8); lum(.6, 0, .4, .4, .3); salle(.9)
AG = [dict(t=-.25, d=1.25, n='As', p=(-.42, 4.15), a=-.06), dict(t=1.0, d=1.25, n='Rh', p=(.44, 4.2), a=.08, z=.012)]
def p_as(t, x): rideau(1.); une('tg', table_geante); g = geante(); m = donner(g, t, AG, (2.2, TY + .6, 2.8), 'L', SG); corps(t, ex((1, RUSE), (sst(t, 2.2, 2.8), JOIE)), (0, -.3 * (1 - sst(t, 2.3, 2.8))), 0, .32 - .22 * sst(t, 2.2, 2.9), .40, dict(L=m, R=RG)); yeux(1.2 + 1.2 * math.exp(-((t - 2.45) / .15) ** 2)); lum(1.0, 1.3, 1.2, 1.2, 1.3); quatre(t, cle=7); vise(lerp((.0, 37.6, 11.2), (0, 36.8, 9.4), ease(x)), lerp((0, 46, 4.6), (0, 49, 9.6), sst(t, 1.5, 3.2)), 25); salle(.8)
def p_gain(t, x):   # la joie sous la pluie de jetons
    def f(): une('tg', table_geante); eclair((0, YJ, ZT + .8), 1.7, .5, math.pi); return [pile(1, k, .16) for k in ('or_', 'rubis', 'saphir')]   # le jeton entier : disque et cercle ensemble
    J_ = une('gn', f); k = sst(t, .05, .5); E_, H_, M_ = {}, {}, {}; X2 = dict(roi=-1.02, dame=-.34, valet=.36, joker=1.02)
    for i, n in enumerate(X2):
        s_ = math.sin(t * (10 + i) + i); a = act(n).place(X2[n], YJ - .30 * (i in (0, 3)) + .06 * (i % 2), ZT - .86 + .05 * abs(s_) * k, math.pi - X2[n] * .25); haut = dict(L=dict(p=np.array([2.4, 8.4 + .4 * s_, 2.4]), z=(.1, 1, .2), y=(.3, .1, -1), f='ouverte' if n != 'valet' else 'poing'), R=dict(p=np.array([-2.4, 8.4 - .4 * s_, 2.4]), z=(-.1, 1, .2), y=(-.3, .1, -1), f='ouverte' if n != 'valet' else 'poing')); haut.update(dict(joker=dict(L=dict(p=np.array([1.35, 5.7 + .25 * s_, 2.75]), z=(-.45, .85, -.05), y=(.4, .2, 1), f='ouverte')), roi=dict(R=dict(p=np.array([-2.0, 2.9 + .25 * s_, 3.0]), z=(.95, .12, .25), y=(-.2, .25, 1), f='repos'))).get(n, {})); a.joue(e=ex((1, cligne(t, i + 3)), (k * (1 + .08 * s_), RIRE)), buste=RX(-.08) @ RZ(.05 * s_), tete=RX(-.16) @ RY(.25 * math.sin(3 * t + i)), mains=haut)
    volee(t, 170, (0, YJ + .4, ZT - 1.), 3.2, 6.5, 11, 3.2, 1., J_); vise(lerp((.35, YJ + 3.1, ZT + 1.02), (-.15, YJ + 2.6, ZT + .92), ease(x)), (0, YJ, ZT + .90), 25, None, 4.); lum(1, 0, .6, .6, .3); salle(1.)
L_FIN = Chemin([(-9.5, 38, 1), (-9.4, 46, 6), (-9.2, 54, 12), (-9, 62, 19), (-6, 67, 27), (1, 68, 32), (8, 65, 31), (9.6, 59, 29), (8.6, 52, 26.5), (6.6, 46, 24), (4.3, 41, 22), (2.8, 35, 20.8)])
def p_final(t, x):
    une('tg', table_geante); g = geante(); [carte_pos(g, n, np.array([p[0], TY + .02 + z, p[1] + .5]), a) for n, p, a, z in (('As', (-.42, 4.15), -.06, 0), ('Rh', (.44, 4.2), .08, .012))]; k = sst(t, .3, 1.8); M_ = {c: dict(p=np.array([sg * (2.1 + .1 * k), TY + .5 + 1.2 * k, 3.1]), z=(sg * (-.25 + .75 * k), -.15 + .45 * k, 1), y=(sg * .1, 1, .1 - .5 * k), f=mele('griffe', 'ouverte', k), e=.08) for c, sg in (('L', 1), ('R', -1))}; corps(t, ex((1, RUSE), (.5 * k, JOIE)), (0, 0), .16 * (1 - sst(t, .2, 1.6)), .06, .10, M_); quatre(t); yeux(1.2); lum(.9, 1.1, 1.2, 1.2, 1.); L_ = L_FIN.L - 4.5 - 3.2 * (1 - sst(t, 0, 2.2)); nage(L_FIN, L_, 1.45, t, (0, -.1, 1), .16, rot([0, 0, 1], -.35 * sst(t, .8, 2.2)), plie=1.25); BR['k'] = .42; h = L_FIN(L_ - 3); salle(.7); suivre(h, [((4, 7, 6), 5200, (.32, .70, 1), 3), ((2, -8, 4), 2000, (1, .70, .40), 2)]); vise(lerp((0, 24, 11.5), (0, 20, 13.2), ease(x)), lerp((0, 58, 14.2), (0, 58, 15.4), x), 31); volee(t, 80, (0, 62, 0), 11, 34, 8); volee(t, 26, (0, 38, 2), 9.5, 24, 9)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'intro.py')).read())
PLANS = {p: (d, globals()['p_' + p]) for p, d in __import__('ordre').ORDRE}
