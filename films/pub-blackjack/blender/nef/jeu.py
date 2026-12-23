# Le jeu : la table vue de la place du joueur, et tous les gestes de la croupière. Exécuté après plans.py (film.py --jeu)
HC = 1.45; LJ, DJ, SJ = 9.6, 8.6, np.array([3.75, TY + .55, 2.35])   # cartes un peu plus grandes que dans le film, table plus large et plus profonde
CAMJ = json.loads(opt('--cam', '[[0,12.2,2.62],[0,3.6,1.30],29,-0.12]'))
def ecrits(E):   # les règles, en lettres d'or cousues sur le tapis, le long d'arcs
    F_ = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cinzel700.ttf'))
    for txt, R_, z0, ta, esp in (('BLACKJACK PAIE 3 CONTRE 2', 7.2, 5.62, .56, 1.12), ('LE CROUPIER TIRE À 16 ET RESTE À 17', 7.2, 6.04, .275, 1.10)):
        L_ = []
        for ch in txt: c = bpy.data.curves.new('ecrit', 'FONT'); c.body = ch if ch != ' ' else 'i'; c.font = F_; c.size = ta; c.align_x = 'CENTER'; c.extrude = .006; c.bevel_depth = .004; c.materials.append(M.matiere('or_')); o = bpy.data.objects.new('ecrit', c); sc.collection.objects.link(o); L_.append((ch, o))
        bpy.context.view_layer.update(); W_ = [(o.dimensions.x if ch != ' ' else ta * .34) + ta * .13 * esp for ch, o in L_]; T_ = sum(W_); s_ = -T_ / 2
        for (ch, o), w_ in zip(L_, W_):
            an = (s_ + w_ / 2) / R_; s_ += w_
            if ch == ' ': bpy.data.objects.remove(o); continue
            o.parent = E; o.location = (R_ * math.sin(an), -(z0 - R_ + R_ * math.cos(an)), TY + .008); o.rotation_euler = (0, 0, an)
def defausse():   # le casier des cartes jouées
    s = Mod(); boite(s['obsidienne'], (-.72, -.95, 0), (.72, .95, .10), 'obsidienne'); [boite(s['obsidienne'], (x - .05, -.95, .1), (x + .05, .95, .62), 'obsidienne') for x in (-.68, .68)]; [s['or_'].tube([(x, -.95, .65), (x, .95, .65)], .045, 'or_', 10) for x in (-.68, .68)]; s['or_'].tube([(-.72, -.96, .10), (.72, -.96, .10)], .05, 'or_', 10); return s.finir('defausse')
def tapis_rond(R=1.62):   # tapis sombre sous la table : le marbre y renvoyait la lampe
    s = Mod(); a = np.linspace(0, 2 * np.pi, 161); s['velours'].add(np.concatenate([np.stack([r * np.cos(a[:-1]), r * np.sin(a[:-1]), 0 * a[:-1] + .012], 1) for r in (R, .01)]), grid(2, 160), 'velours')
    for r, e in ((R, .022), (R - .10, .006), (R - .14, .006)): s['or_'].tube([(r * math.cos(q), r * math.sin(q), .014) for q in a], e, 'or_', 10, **(dict(strie=.16, ns=5, tw=90) if e > .01 else {}))
    L = s.finir('tapisr'); m = simple('tapisr', (.035, .003, .006), .95, Sheen_Weight=.25, Sheen_Roughness=.5); [x.materials.__setitem__(0, m) for x in L if 'velours' in x.name]; return L
def scene_jeu():
    def f():
        for o in list(bpy.data.objects):
            if o.type == 'LIGHT' or o.name.split('.')[0] in ('col', 'et', 'vo', 'lu', 'ta', 'rideau', 'faisceau') or o in FA: o.hide_render = True
        poser(cadre(), 'cadre', loc=(0, -6, 0)); B = battant(); h = act('hotesse').place(0, YI)
        for sg in (1, -1): q = bpy.data.objects.new('gond', None); sc.collection.objects.link(q); q.location = (-sg * 1.5, -6, 0); q.scale = (sg, 1, 1); poser(B, 'bat', q)
        E = bpy.data.objects.new('ti', None); sc.collection.objects.link(E); E.location = h.R.location; E.scale = (.1,) * 3; poser(table_donne(LJ, DJ, h.sol, deco=False), 'ti', E); ecrits(E); poser(sabot(), 'sb', E, loc=(SJ[0], -SJ[2], TY)); poser(defausse(), 'sb', E, loc=(-3.85, -2.45, TY))
        poser(tapis_rond(), 'cadre', loc=(0, YI - .62, 0))
        for p, a, e, c, s_ in [((-.95, YI - 1.0, 2.35), (0, YI - .25, 1.40), 25, (1, .76, .50), .40), ((1.15, YI + .60, 2.45), (.1, YI, 1.55), 34, (.30, .62, 1), .4), ((-1.2, YI + .65, 1.95), (0, YI, 1.5), 26, (1, .14, .06), .45), ((0, YI - .70, 2.65), (0, YI - .62, 1.0), 30, (1, .82, .58), .5), ((0, -6.75, .25), (0, -6.02, 2.2), 7, (1, .50, .24), .5)]: o = lampe('AREA', p, a, e, c, s_, nom='anti'); o.visible_camera = False
        return E
    return une('jeu', f)
def cam_jeu(): a, b, l, sy = CAMJ; W_ = lambda q: (q[0] * .1, YI - q[1] * .1, q[2]); vise(W_(a), W_(b), l); cd.shift_y = sy

# ---------- les gestes. Chaque morceau part d'une pose commune et y revient : le jeu les enchaîne dans n'importe quel ordre
TE, RE = -.24, .06   # tête et regard au repos : vers toi
SEG = [('repos', 72), ('prend', 11), ('donne_b', 18), ('donne_d', 18), ('donne_c', 18), ('donne_g', 18), ('rend', 11), ('paie_g', 24), ('paie_c', 24), ('paie_d', 24), ('ramasse', 30), ('invite', 34), ('sourit', 38), ('desolee', 38), ('bravo', 46)]
DEB = {}; _n = 0
for n_, k_ in SEG: DEB[n_] = (_n, k_); _n += k_
NJ = _n; LACHE = dict(b=(0., 4.45, 0.), d=(1.75, 5.35, .16), c=(.10, 5.75, 0.), g=(-1.35, 5.35, -.30)); T_L = .50   # où la carte quitte sa main (x, z, angle) et quand
RL, RR = np.array([2.55, TY + .42, 2.75]), np.array([-2.55, TY + .42, 2.75]); PL = np.array([3.75, TY + .40, 2.97]); TRACE = {}
zR = lambda sg: dict(z=np.array([-sg * .3, -.15, 1]), y=np.array([sg * .1, 1, .1]))
def chem(u, K):   # K : (u, point, bosse) ; chemin lissé entre des points
    for (a, p, _), (b, q, h) in zip(K, K[1:]):
        if u <= b: k = sst(u, a, b); return np.asarray(p, float) * (1 - k) + np.asarray(q, float) * k + [0, h * math.sin(math.pi * k), 0]
    return np.asarray(K[-1][1], float)
def libre(sg, p, f='repos', coude=None): return dict(p=np.asarray(p, float), f=f, **zR(sg), **({'coude': coude} if coude else {}))
def tient(h, c, p, w, f): sg = 1 if c == 'L' else -1; return h.V.pincer(c, p, lerp((-sg * .30, -.40, 1), (-sg * .15, -.75, .75), w), lerp((sg * .12, 1, .42), (0, .75, .75), w), f)
def p_jeu(t, x):
    i = IM[1]; nom, (d0, n) = next((k, v) for k, v in DEB.items() if v[0] <= i < v[0] + v[1]); j = i - d0; u = j / n; scene_jeu(); h = act('hotesse').place(0, YI); ph = 2 * math.pi * u
    B = dict(e=ex((.62, RUSE)), bu=[.13, 0., 0.], te=[TE, 0., 0.], re=[0., RE], L=libre(1, RL), R=libre(-1, RR), clav={}); k_ = lambda a, b: sst(u, a, b); vers_ = lambda a, b, c, d: k_(a, b) * (1 - k_(c, d)); carte_ = None
    lv = lambda c: np.array([0, levee('hotesse', c), 0])
    def poseL(p, w, fe): m = tient(h, 'L', np.asarray(p) + lv('L'), w, mele(mele('ouverte', 'prise', .45 * w), mele('pince', 'prise', w), fe)); return {**m, 'leve': 1, 'coude': (.95, -.75, -.1)}
    if nom == 'repos':
        cl = max(math.exp(-((j - 26) / 1.5) ** 2), math.exp(-((j - 60) / 1.5) ** 2)); rg = vers_(.42, .50, .72, .80); B['e'] = ex((.62 + .12 * math.sin(ph) ** 2, RUSE), (1, dict(clos=cl))); B['bu'] = [.13 + .012 * math.sin(ph), .02 * math.sin(ph), 0]; B['te'] = [TE + .02 * math.sin(2 * ph), .05 * math.sin(ph) + .07 * rg, .025 * math.sin(ph)]; B['re'] = [.16 * rg, RE - .10 * rg]
        for c, sg in (('L', 1), ('R', -1)): B[c] = libre(sg, (RL if sg > 0 else RR) + [0, .05 * math.sin(ph) ** 2, 0], mele('repos', 'ouverte', .22 * math.sin(ph / 2 + (0 if sg > 0 else .6) * math.sin(ph / 2)) ** 2))
    elif nom in ('prend', 'rend'):
        q = j / (n - 1) if nom == 'prend' else 1 - (j + 1) / n; q = q * (n - 1) / n if nom == 'prend' else q; k = sst(q, 0, 1); a = libre(1, RL); b = poseL(PL, 0., 1.); m = {**b, 'p': a['p'] * (1 - k) + (b['p']) * k + [0, .45 * math.sin(math.pi * k), 0], 'z': nz(nz(a['z']) * (1 - k) + nz(b['z']) * k), 'y': nz(nz(a['y']) * (1 - k) + nz(b['y']) * k), 'f': mele('repos', b['f'], k)}; B['L'] = m; B['bu'] = [.13 + .05 * k, .10 * k, 0]; B['te'] = [TE + .20 * k, .16 * k, 0]; B['re'] = [.10 * k, RE - .26 * k]
    elif nom.startswith('donne'):
        X, Z, an = LACHE[nom[-1]]; ds = np.array([X, TY + .10, Z - HC * .46]); far = k_(.08, .46) * (1 - k_(.60, .96)); p = chem(u, [(0, PL, 0), (.08, PL, 0), (.48, ds, .30), (.58, ds + [0, .05, 0], 0), (.97, PL, .55), (1.01, PL, 0)]); fe = 1 - vers_(.48, .56, .80, .95); B['L'] = poseL(p, 0., fe); lat = (X - PL[0]) / 5
        B['bu'] = [.18 + (.03 if nom[-1] == 'b' else .12) * far, .10 * (1 - far) + .12 * lat * far, 0]; B['te'] = [TE + .20 + .02 * far, .16 * (1 - far) + (.09 * X) * far, 0]; B['re'] = [.10 * (1 - far) + .05 * X * far, RE - .26]
        if .03 < u < T_L: a = an * k_(.10, .46); so = -.34 + .80 * k_(.03, .22); q = p + lv('L'); carte_ = (np.array([q[0], q[1] - (q[1] - TY - .03) * k_(.40, .49), q[2]]) + np.array([math.sin(a), 0, math.cos(a)]) * HC * so, a, -.30 * math.sin(math.pi * k_(.05, .48)))
    elif nom.startswith('paie'):
        c = 'L' if nom[-1] == 'd' else 'R'; sg = 1 if c == 'L' else -1; X = dict(g=-1.55, c=-.25, d=1.55)[nom[-1]]; Zf = 5.2 if nom[-1] != 'c' else 5.5; a = np.array([sg * .75, TY + .30, 2.75]); b = np.array([X, TY + .30, Zf]); r0 = RL if sg > 0 else RR; w = vers_(.12, .24, .58, .72); p = chem(u, [(0, r0, 0), (.24, a, .35), (.58, b, 0), (.98, r0, .45), (1.01, r0, 0)]); f_ = vers_(.24, .58, .60, .96); q = tient(h, c, p + lv(c), 1., mele('repos', 'prise', .8)); l0 = libre(sg, r0); k = min(1, k_(.0, .24)) * (1 - k_(.60, .97)); B[c] = {**q, 'p': (p + lv(c)) * (1 - k) + q['p'] * k, 'z': nz(nz(l0['z']) * (1 - k) + nz(q['z']) * k), 'y': nz(nz(l0['y']) * (1 - k) + nz(q['y']) * k), 'f': mele('repos', q['f'], k), 'leve': 1, 'coude': (sg * .95, -.75, -.1)}
        B['bu'] = [.13 + .15 * f_, .06 * X * f_, 0]; B['te'] = [TE + .20 * vers_(0, .2, .66, .9), .08 * X * f_, .04 * f_]; B['re'] = [.05 * X * f_, RE - .24 * vers_(0, .2, .6, .85)]; B['e'] = ex((.62 + .2 * f_, RUSE), (.35 * vers_(.5, .7, .85, .99), JOIE))
    elif nom == 'ramasse':
        p = chem(u, [(0, RR, 0), (.24, (.85, TY + .34, 5.05), .7), (.62, (-2.0, TY + .34, 5.0), 0), (.80, (-3.3, TY + .75, 3.4), .1), (.99, RR, .25), (1.01, RR, 0)]); k = k_(0, .22) * (1 - k_(.70, .97)); l0 = libre(-1, RR); B['R'] = {**l0, 'p': p + lv('R'), 'z': nz(nz(l0['z']) * (1 - k) + nz([-.25, -.12, 1]) * k), 'y': nz(nz(l0['y']) * (1 - k) + nz([.55, .85, .1]) * k), 'f': mele('repos', 'ouverte', .75 * k), 'leve': 1, 'coude': (-.95, -.75, -.1)}
        X = p[0]; f_ = vers_(.0, .22, .68, .95); B['bu'] = [.13 + .14 * f_, .045 * X * f_, 0]; B['te'] = [TE + .22 * vers_(0, .18, .76, .97), .10 * X * f_, 0]; B['re'] = [.05 * X * f_, RE - .24 * vers_(0, .18, .76, .97)]
    elif nom == 'invite':
        k = vers_(.0, .34, .66, .98); l0 = libre(-1, RR); B['R'] = {**l0, 'p': RR * (1 - k) + np.array([-1.75, TY + 1.05, 4.15]) * k, 'z': nz(nz(l0['z']) * (1 - k) + nz([.18, .10, 1]) * k), 'y': nz(nz(l0['y']) * (1 - k) + nz([-.80, .55, .1]) * k), 'f': mele('repos', 'ouverte', k), 'coude': (-.95, -.75, -.1)}; B['bu'] = [.13 + .03 * k, -.05 * k, 0]; B['te'] = [TE - .03 * k + .05 * math.sin(math.pi * k_(.36, .62)), .04 * k, .10 * k]; B['e'] = ex((.62 + .3 * k, RUSE), (.30 * k, JOIE), (.5 * k, dict(sourcil_ext=.6)), (1, dict(clos=math.exp(-((j - 9) / 1.4) ** 2))))
    elif nom == 'sourit':
        k = vers_(.0, .30, .68, .98); w = vers_(.36, .44, .54, .62); B['e'] = ex((.62 * (1 - k), RUSE), (1.05 * k, JOIE), (.4 * k, dict(sourcil_ext=.5)), (w, CLIN)); B['te'] = [TE - .04 * k + .10 * math.sin(2 * math.pi * k_(.10, .40)) * k, 0, .12 * k]; B['bu'] = [.13 - .03 * k, .03 * k, 0]
        for c, sg in (('L', 1), ('R', -1)): B[c] = libre(sg, (RL if sg > 0 else RR) + [0, .12 * k, .1 * k], mele('repos', 'ouverte', .5 * k))
    elif nom == 'desolee':
        k = vers_(.0, .30, .68, .98); s_ = math.sin(2 * math.pi * 1.5 * k_(.16, .74)); B['e'] = ex((.62 * (1 - k), RUSE), (k, dict(sourcil_int=.95, triste=.45, plisse=.12, serre=.25)), (1, dict(clos=math.exp(-((j - 12) / 1.8) ** 2)))); B['te'] = [TE + .06 * k, .13 * s_ * k, -.09 * k]; B['bu'] = [.13 + .02 * k, 0, 0]
        for c, sg in (('L', 1), ('R', -1)): r0 = RL if sg > 0 else RR; l0 = libre(sg, r0); B[c] = {**l0, 'p': r0 + np.array([sg * .35, .55, .45]) * k, 'y': nz(nz(l0['y']) * (1 - k) + nz([sg * .80, .55, .1]) * k), 'z': nz(nz(l0['z']) * (1 - k) + nz([sg * .25, .05, 1]) * k), 'f': mele('repos', 'ouverte', k)}
    elif nom == 'bravo':
        k = vers_(.0, .24, .74, .985); q = .5 - .5 * math.cos(2 * math.pi * 3 * k_(.24, .74)); B['e'] = ex((.62 * (1 - k), RUSE), (.80 * k, RIRE), (.5 * k, dict(sourcil_int=.5, sourcil_ext=.6)), (.7 * k * q, dict(clos=.35))); B['te'] = [TE - .02 * k + .035 * q * k, .05 * math.sin(2 * math.pi * k_(.2, .8)) * k, .05 * k]; B['bu'] = [.13 - .08 * k + .015 * q * k, 0, 0]
        for c, sg in (('L', 1), ('R', -1)): r0 = RL if sg > 0 else RR; l0 = libre(sg, r0); B[c] = {**l0, 'p': r0 * (1 - k) + np.array([sg * (2.55 + .12 * q), TY + 2.95 + .10 * q, 3.3]) * k + [sg * .25 * math.sin(math.pi * k), 0, .25 * math.sin(math.pi * k)], 'y': nz(nz(l0['y']) * (1 - k) + nz([sg * .55, .25, -.80]) * k), 'z': nz(nz(l0['z']) * (1 - k) + nz([sg * .40, 1, .25]) * k), 'f': mele('repos', 'ouverte', k), 'coude': tuple(lerp((sg * .75, -1, -.45), (sg * .8, -1, .1), k))}
    if carte_: carte_pos(h, 'As', carte_[0], carte_[1], math.pi, carte_[2])
    TRACE[i] = dict(seg=nom, j=j, carte=None if carte_ is None else [*map(float, carte_[0]), float(carte_[1])]); R3 = lambda q: RX(q[0]) @ RY(q[1]) @ RZ(q[2])
    h.joue(e=B['e'], buste=R3(B['bu']), tete=R3(B['te']), regard=tuple(B['re']), mains=dict(L=B['L'], R=B['R'])); cam_jeu()
    if opt('--mattes'): decoupe(h, i, carte_)
def projette(P):   # points du monde -> image, unité : hauteur de l'image, x compté depuis le milieu
    bpy.context.view_layer.update(); m = np.array(cam.matrix_world.inverted()); c = np.c_[P, np.ones(len(P))] @ m.T; e = cd.lens / 36; return np.stack([-c[:, 0] / c[:, 2] * e, .5 + c[:, 1] / c[:, 2] * e + cd.shift_y], 1)
def decoupe(h, i, ca):   # silhouette des bras et de la carte tenue : ce qui passe au-dessus des cartes posées
    import cv2; D_ = opt('--mattes'); os.makedirs(D_, exist_ok=True); H_ = 1500; W_ = 1000; me = h.o.data; co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); q = co.reshape(-1, 3)
    if not hasattr(h, 'fbras'): dom = h.V.wi[np.arange(len(h.V.v)), h.V.ww.argmax(1)]; ok = np.isin(dom, [perso.OI[k] for k in perso.OI if k.split('.')[0] in ('av1', 'av2', 'main') or (k[0] == 'd' and k[1:3].isdigit())]); h.fbras = np.array([list(p.vertices)[:4] + [p.vertices[-1]] * (4 - len(p.vertices)) for p in me.polygons if ok[p.vertices[0]]])
    m = np.array(h.R.matrix_world); P = projette(q @ m[:3, :3].T + m[:3, 3]); X = np.round((P * H_ + [W_ / 2, 0]) * 16).astype(np.int32); I = np.zeros((H_, W_), np.uint8)
    for f in h.fbras: cv2.fillConvexPoly(I, X[f], 255, cv2.LINE_AA, 4)
    if ca: a = ca[1]; w_ = HC / 2.8; g = [np.array([x_ * math.cos(a) + z_ * math.sin(a), 0, -x_ * math.sin(a) + z_ * math.cos(a)]) + ca[0] for x_, z_ in ((-w_, -HC / 2), (w_, -HC / 2), (w_, HC / 2), (-w_, HC / 2))]; cv2.fillConvexPoly(I, np.round((projette(np.array([h.mon(p) for p in g])) * H_ + [W_ / 2, 0]) * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
    cv2.imwrite(os.path.join(D_, f'm_{i:04d}.png'), I)
PLANS['jeu'] = (NJ / FPS, p_jeu)
def exporte(f):   # caméra, morceaux et positions pour la page : point (x, hauteur, z) en décimètres autour de la croupière -> image
    h = act('hotesse').place(0, YI); cam_jeu(); bpy.context.view_layer.update(); m = np.array(cam.matrix_world.inverted()); e = cd.lens / 36; o = h.mon([0, TY, 0]); A_ = np.stack([h.mon([1, TY, 0]) - o, h.mon([0, TY + 1, 0]) - o, h.mon([0, TY, 1]) - o, o], 1); A_ = np.r_[A_, [[0, 0, 0, 1]]]; c = m @ A_; M_ = np.stack([-e * c[0], .5 * c[2] + e * c[1] + cd.shift_y * c[2], c[2]]) * -1
    json.dump(dict(P=np.round(M_, 6).tolist(), HC=HC, seg={k: [n for n in v] for k, v in DEB.items()}, lache=LACHE, t_l=T_L), open(f, 'w')); print(M_)
if opt('--exporte'): exporte(opt('--exporte'))
