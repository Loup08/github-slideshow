# L'ouverture : rien que du blackjack. La croupière seule à sa table, dans l'antichambre ; les portes du casino sont fermées derrière elle. Exécuté dans plans.py
YI = -7.35   # où elle se tient ; elle regarde vers -y, les portes (y = -6) sont dans son dos
COUL = 'cdhs'; JEU52 = [f'{v}{c}' for c in 'hcds' for v in ('A', 'R', 'D', 'V', '10', '9', '8', '7', '6', '5', '4', '3', '2')]
def antichambre(rat=True):   # la salle, invisible derrière les portes, est retirée du calcul
    def f():
        for o in list(bpy.data.objects):
            if o.type == 'LIGHT' or o.name.split('.')[0] in ('col', 'et', 'vo', 'lu', 'ta', 'rideau', 'faisceau') or o in FA: o.hide_render = True
        poser(cadre(), 'cadre', loc=(0, -6, 0)); B = battant(); g = []
        for sg in (1, -1): q = bpy.data.objects.new('gond', None); sc.collection.objects.link(q); q.location = (-sg * 1.5, -6, 0); q.scale = (sg, 1, 1); poser(B, 'bat', q); g.append(q)
        E = bpy.data.objects.new('ti', None); sc.collection.objects.link(E); h = act('hotesse').place(0, YI); E.location = h.R.location; E.scale = (.1,) * 3; poser(table_donne(8.2, 7.2, h.sol), 'ti', E); sb = poser(sabot(), 'sb', E, loc=(SAB[0], -SAB[2], TY))
        L = [((-.95, YI - 1.0, 2.35), (0, YI - .25, 1.40), 25, (1, .76, .50), .40), ((1.15, YI + .60, 2.45), (.1, YI, 1.55), 34, (.30, .62, 1), .4), ((-1.2, YI + .65, 1.95), (0, YI, 1.5), 26, (1, .14, .06), .45), ((0, YI - .60, 2.35), (0, YI - .50, 1.0), 17, (1, .82, .58), .26), ((0, -6.75, .25), (0, -6.02, 2.2), 7, (1, .50, .24), .5)]
        for p, a, e, c, s_ in L: o = lampe('AREA', p, a, e, c, s_, nom='anti'); o.visible_camera = False
        poser(fente(), 'fente', loc=(0, -5.35, 0)); return g, E, sb
    return une('anti', f)
def fente():   # la lumière du casino derrière les battants
    me = bpy.data.meshes.new('fente'); me.from_pydata([(-.5, 0, .02), (.5, 0, .02), (.5, 0, 3.6), (-.5, 0, 3.6)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('fente'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, .60, .26, 1); e.inputs[1].default_value = 0.; e.name = 'FENTE'; o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0], o.inputs[0]); me.materials.append(m); return [me]
def entrouvre(g, th, e): g[0].rotation_euler = (0, 0, th); g[1].rotation_euler = (0, 0, -th); bpy.data.materials['fente'].node_tree.nodes['FENTE'].inputs[1].default_value = e
def carte_libre(a, n, x, up, nn, C, ech=1.):   # carte posée par ses axes, repère du corps
    me = pcarte(n, True); h = TC.setdefault('h', max(v.co.y for v in me.vertices) - min(v.co.y for v in me.vertices)); o = bpy.data.objects.new('carte', me); sc.collection.objects.link(o); EPH.append(o); o.parent = a.R; o.matrix_parent_inverse.identity(); o.matrix_local = base(G(x), G(up), G(nn), G(C), HC / h * ech); return o
LC = HC / 1.4   # largeur d'une carte
def ruban(a, bal, vague, n=38, R_=6.6, zc=-.95, am=.78, tilt=.075):   # bal : jusqu'où la main a étalé (0..1) ; vague : avancée du retournement (0..1)
    P_ = []; th = lambda q: -am + 2 * am * q; pose_ = bal * (n - 1); front = -7 + vague * (n + 14)
    for j in range(n):
        q = min(j, pose_) / (n - 1); an = th(q); c = np.array([R_ * math.sin(an), 0, zc + R_ * math.cos(an)]); d = np.array([math.cos(an), 0, -math.sin(an)]); up = np.array([-math.sin(an), 0, -math.cos(an)]); k = float(ss(np.float64((front - j) / 13. + .5), 0, 1)); a_ = -tilt + math.pi * k; Y_ = np.array([0, 1., 0]); att = max(0., j - pose_); k0 = min(1, att / 3)
        a_ = a_ * (1 - k0); b = d * math.cos(a_) + Y_ * math.sin(a_); nn = d * math.sin(a_) - Y_ * math.cos(a_); hy = LC * math.sin(tilt) * (1 - k) * (1 - k0) + att * .0105 + .018; C = c + Y_ * (TY + hy) + b * LC / 2 - d * LC * (.5 - .0) * (1 - k0) * 0; carte_libre(a, JEU52[(j * 11 + 6) % 52] if j != 20 else 'As', np.cross(up, nn), up, nn, C); P_.append((c, d, up, k))
    return P_
def arc_main(q, R_=6.6, zc=-.95, am=.78): an = -am + 2 * am * q; return np.array([R_ * math.sin(an), 0, zc + R_ * math.cos(an)]), np.array([math.cos(an), 0, -math.sin(an)])
def p_ruban(t, x):
    g, E, sb = antichambre(); [setattr(o, "hide_render", True) for o in sb]; h = act('hotesse').place(0, YI); b_ = sst(t, .25, 1.15); w_ = sst(t, 1.55, 3.05) if t < 3.05 else 1.; w_ = min(1, max(0, (t - 1.5) / 1.5)); ruban(h, b_, w_); v = vie(t, 1, .6)
    c, d = arc_main(b_); ret = sst(t, 1.2, 1.7); pg = c + d * (LC * .45) + np.array([0, TY + .55 + .25 * (1 - b_), -.15]); re = np.array([3.2, TY + .50, 2.1]); mg = dict(p=pg * (1 - ret) + re * ret - [0, 0, .75 * (1 - ret)] + [0, .5 * math.sin(math.pi * ret), 0], z=lerp((-.25, -.42, 1), (-.25, -.15, 1), ret), y=(.1, 1, .30), f=mele('repos', 'ouverte', .4 * (1 - ret)))
    c2, d2 = arc_main(min(.80, max(0, w_ * 1.12 - .06))); on = sst(t, 1.15, 1.5) * (1 - sst(t, 3.0, 3.4)); r0 = np.array([-2.7, TY + .50, 2.7]); pd = c2 + np.array([0, TY + 1.45, -1.45]); so_ = sst(t, 2.95, 3.45); on = on if t < 2.95 else 1 - so_; ar = math.sin(math.pi * so_) if t > 2.95 else 0.; pf = min(1., max(0., (c2[0] - .2) / 3.)); md = dict(p=r0 * (1 - on) + pd * on + np.array([0, .75 * ar, 1.5 * ar + .55 * pf * on]), coude=lerp((-.75, -1, -.45), (-.55, .10, 1.), max(ar, pf * on)), z=lerp((.25, -.15, 1), (.20, -.25, 1), on), y=(-.1, 1, .2), f=mele('repos', 'ouverte', .7 * on))
    mx = c[0] * (1 - on) + c2[0] * on; h.joue(e=ex((1, cligne(t, 6)), (.55 + .4 * sst(t, 2.7, 3.2), RUSE)), buste=RX(.24) @ RY(.045 * mx) @ v['buste'], tete=RX(.20 - .24 * sst(t, 2.8, 3.3)) @ RY(.06 * mx * (1 - sst(t, 2.8, 3.3))), regard=(.04 * mx * (1 - sst(t, 2.8, 3.3)), -.25 * (1 - sst(t, 2.8, 3.3))), mains=dict(L=mg, R=md)); entrouvre(g, 0, 0)
    vise(lerp((-.30, YI - 1.10, 1.84), (.18, YI - 1.18, 1.96), ease(x)), lerp((-.05, YI - .30, 1.33), (.0, YI - .26, 1.36), x), 25, 1.0, 4.5)
def p_jaillit(t, x):   # les cartes jaillissent d'une main à l'autre
    g, E, sb = antichambre(); [setattr(o, "hide_render", True) for o in sb]; h = act('hotesse').place(0, YI); v = vie(t, 2, .6); N = 44; T0_, T1_, vol = .45, 2.05, .42; s_ = math.sin(2.2 * t); A_ = np.array([-1.85 - .35 * bosse(t, .35, 2.2, .5), 5.45 + .75 * bosse(t, .3, 2.3, .5), 4.0]); B_ = np.array([1.85 + .35 * bosse(t, .35, 2.4, .5), 4.55 - .10 * bosse(t, .3, 2.3, .5), 4.1]); rj = sst(t, 2.35, 2.75); A_ = A_ * (1 - rj) + np.array([-1.75, 5.05, 4.0]) * rj; B_ = B_ * (1 - rj) + np.array([.42, 5.05, 4.1]) * rj
    fz = nz([.0, .30, 1.]); ux = nz(np.cross([0, 1, 0], fz)); uy = np.cross(fz, ux)
    for i in range(N):
        t0 = T0_ + (T1_ - T0_) * i / (N - 1); u = min(1, max(0, (t - t0) / vol)); a0 = -.10; a1 = .14; n = 'As' if i == N - 1 else JEU52[(i * 7 + 3) % 52]
        if u <= 0: C = A_ + fz * (.0105 * (N - i)) + [LC * .55, .30, 0]; an = a0
        elif u >= 1: C = B_ + fz * (.0105 * (i - N / 2)) + [-LC * .55, .30, 0]; an = a1
        else: P0, P1 = A_ + [LC * .55, .30, 0], B_ + [-LC * .55, .30, 0]; C = P0 * (1 - u) + P1 * u + np.array([0, .62, .35]) * 4 * u * (1 - u); an = a0 + (a1 - a0) * u - .55 * math.sin(math.pi * u); 
        k = math.sin(math.pi * u) if 0 < u < 1 else 0; f2 = nz(fz + ux * .55 * k + uy * .25 * k); x2 = nz(np.cross(uy, f2)); y2 = np.cross(f2, x2); x_, y_ = x2 * math.cos(an) + y2 * math.sin(an), y2 * math.cos(an) - x2 * math.sin(an); carte_libre(h, n, x_, y_, f2, C)
    mR = h.V.pincer('R', A_ + [LC * .12, .10, .0], (.55, .62, .45), (-.35, -.10, -1), mele('prise', 'pince', .3)); mL = h.V.pincer('L', B_ + [-LC * .12, .10, .0], (-.55, .55, .45), (.35, -.10, -1), mele('prise', 'pince', .3)); mR['coude'] = (-1, -.7, -.2); mL['coude'] = (1, -.7, -.2)
    h.joue(e=ex((1, cligne(t, 11)), (.7, RUSE), (.5 * sst(t, 2.2, 2.7), JOIE)), buste=RX(.06) @ v['buste'], tete=RY(.10 * s_ * (1 - rj)) @ RX(.02 + .10 * bosse(t, .3, 2.3, .4)) @ RZ(.05 * s_), regard=(.10 * s_ * (1 - rj), -.12 * bosse(t, .3, 2.2, .3)), mains=dict(L=mL, R=mR)); entrouvre(g, 0, 0)
    vise(lerp((.30, YI - 1.32, 1.46), (-.14, YI - 1.06, 1.56), ease(x)), lerp((.0, YI - .2, 1.47), (.0, YI - .2, 1.53), x), 30, None, 4.)
DI = [dict(t=.30, d=.80, n='As', p=(-.46, 5.75), a=.04), dict(t=1.28, d=.80, n='6d', p=(-.46, 3.55), a=-.03), dict(t=2.26, d=.80, n='Rs', p=(.46, 5.70), a=-.05, z=.012), dict(t=3.24, d=.80, n='9c', p=(.52, 3.55), a=.03, cache=1)]
def tapis_main(h, L, dz=0.): [carte_pos(h, e['n'], np.array([e['p'][0], TY + .02 + e.get('z', 0.), e['p'][1]]) + np.array([math.sin(e['a']), 0, math.cos(e['a'])]) * HC * .46, e['a'], math.pi if e.get('cache') else 0.) for e in L]
def p_table(t, x):   # vu de ta place : elle te donne l'As et le Roi
    g, E, sb = antichambre(); [setattr(o, "hide_render", False) for o in sb]; h = act('hotesse').place(0, YI); m = donner(h, t, DI, (2.0, TY + .45, 2.9), 'L'); i = max(0, min(3, int((t - .3) / .98))); lo = DI[i]['p'][1] > 5; b_ = sum(bosse(t, e['t'] + .1, e['t'] + .75, .22) for e in DI if e['p'][1] > 5); v = vie(t, 1, .6); fin = sst(t, 4.0, 4.4)
    m = {**m, 'coude': lerp((.75, -1, -.45), (1.0, -.6, .3), min(1, b_))}; h.joue(e=ex((1, cligne(t, 9)), (.5 + .4 * fin, RUSE)), buste=RX(.20 + .10 * b_) @ RY(-.06 * b_) @ v['buste'], tete=RX(.20 - .22 * fin), regard=(0, -.25 * (1 - fin)), mains=dict(L=m, R=dict(p=np.array([-2.3, TY + .42, 2.8]), z=(.3, -.15, 1), y=(-.1, 1, .1), f='repos'))); entrouvre(g, 0, 0)
    vise(lerp((.10, YI - 1.14, 1.96), (.02, YI - 1.06, 1.86), ease(x)), lerp((.0, YI - .30, 1.32), (.0, YI - .28, 1.34), x), 27, 1.0, 5.6)
def p_vingt(t, x):   # l'As et le Roi, au ras du tapis
    def f(): E = antichambre()[1]; return [poser(pile(n, k, .26, graine=i), 'pv', E, loc=(x_, -z_, TY + .01)) for i, (n, k, x_, z_) in enumerate(((9, 'or_', 1.75, 5.3), (13, 'rubis', 2.25, 4.75), (6, 'saphir', -1.85, 5.0)))]
    g, E, sb = antichambre(); [setattr(o, "hide_render", True) for o in sb]; une('pv', f); h = act('hotesse').place(0, YI); tapis_main(h, DI[:1] + DI[2:3]); v = vie(t, 5, .6); r_ = sst(t, .9, 1.6); h.joue(e=ex((1, cligne(t, 5)), (.6, RUSE), (r_, JOIE)), buste=RX(.10) @ v['buste'], tete=RX(.10 - .06 * r_) @ RZ(.10 * r_), regard=(0, -.10), mains={c: dict(p=np.array([sg * 2.5, TY + .42, 2.6]), z=(-sg * .3, -.15, 1), y=(sg * .1, 1, .1), f='repos') for c, sg in (('L', 1), ('R', -1))}); entrouvre(g, 0, 0)
    a = 2.6 * (t / 2.5) - 1.3; lu_ = une('lui', lambda: lampe('AREA', (0, 0, 2), (0, 0, 0), 5, (1, .86, .62), .25, nom='anti')); lu_.visible_camera = False; lu_.location = (a * .8, YI - .15, 1.55); lu_.rotation_euler = (Vector((0, YI - .62, 1.1)) - lu_.location).to_track_quat('-Z', 'Y').to_euler(); lu_.hide_render = False; EPH_LU.append(lu_)
    vise(lerp((-.24, YI - .98, 1.36), (.18, YI - .94, 1.42), ease(x)), lerp((-.01, YI - .54, 1.10), (.01, YI - .48, 1.15), x), 27, (Vector((0, YI - .60, 1.08)) - Vector((0, YI - .96, 1.39))).length, 3.6)
def p_paye(t, x):   # elle pousse le gain jusqu'à toi
    hp = lambda n: n * .26 * .165 * 1.02
    def f(): E = antichambre()[1]; return [(poser(pile(n, k, .26, graine=i + 3), 'pp', E), n) for i, (n, k) in enumerate(((15, 'or_'), (12, 'rubis')))]
    g, E, sb = antichambre(); [setattr(o, "hide_render", True) for o in sb]; PP = une('pp', f); h = act('hotesse').place(0, YI); EL = [dict(t=.20, d=1.7, o=PP[0][0], h=hp(15), de=(1.3, 3.1), p=(.42, 5.05))]; ER = [dict(t=.55, d=1.7, o=PP[1][0], h=hp(12), de=(-1.3, 3.1), p=(-.32, 5.15))]; ml = donner(h, t, EL, (2.4, TY + .45, 2.8), 'L'); mr = donner(h, t, ER, (-2.4, TY + .45, 2.8), 'R'); [carte_pos(h, n, np.array([p, TY + .02 + z, 6.55]), a) for n, p, a, z in (('As', -.46, .04, 0), ('Rs', .46, -.05, .012))]
    b_ = bosse(t, .5, 2.0, .5); fi = sst(t, 1.9, 2.5); v = vie(t, 7, .6); h.joue(e=ex((1, cligne(t, 15)), (.6 + .3 * fi, RUSE)), buste=RX(.18 + .16 * b_) @ v['buste'], tete=RX(.20 - .26 * fi) @ RZ(-.07 * fi), regard=(0, -.25 * (1 - fi)), mains=dict(L=ml, R=mr)); entrouvre(g, 0, 0)
    vise(lerp((-.24, YI - 1.14, 1.76), (-.06, YI - 1.10, 1.68), ease(x)), lerp((.0, YI - .32, 1.30), (.0, YI - .22, 1.38), sst(t, .9, 2.5)), 26, 1.0, 4.5)
def p_invite(t, x):   # derrière elle, la porte s'éclaire ; « suis-moi »
    g, E, sb = antichambre(); [setattr(o, "hide_render", True) for o in sb]; h = act('hotesse').place(0, YI); k = sst(t, .55, 1.15) * (1 - sst(t, 1.45, 1.95)); li = sst(t, .35, 1.2); ap = sst(t, 1.7, 2.2); cr = math.sin(max(0, t - 2.05) * 11) * (t > 2.05); v = vie(t, 9, .6); entrouvre(g, .27 * li, 2.6 * li); o_ = lampe('AREA', (0, -6.35, 1.9), (0, YI, 1.6), .01 + 9 * li, (1, .62, .28), .5, nom='anti'); o_.visible_camera = False; EPH.append(o_); FI = np.asarray(FLEX['index']).copy(); FI[1] = np.array([.05, .08, .05]) + np.array([.55, .75, .5]) * max(0, cr)
    R = dict(p=lerp((-2.4, TY + .42, 2.8), (-1.20, 6.15, 3.7), ap), z=lerp((.3, -.15, 1), (.10, 1, .18), ap), y=lerp((-.1, 1, .1), (.05, .1, -1), ap), f=mele('repos', FI, ap), coude=(-1, -.7, .1))
    h.joue(e=ex((1, cligne(t, 21)), (.8, RUSE), (bosse(t, 2.15, 2.75, .16), CLIN)), buste=RX(.22) @ RY(-.35 * k) @ v['buste'], cou=RY(-.30 * k), tete=RY(-.62 * k) @ RX(-.05) @ RZ(.08 * ap), regard=(-.35 * k, 0), mains=dict(R=R, L=dict(p=np.array([2.2, TY + .42, 3.1]), z=(-.4, -.15, 1), y=(.1, 1, .1), f='repos')))
    vise(lerp((.40, YI - 1.30, 1.60), (.30, YI - 1.04, 1.64), ease(x)), lerp((-.02, YI, 1.55), (-.04, YI, 1.57), x), 28, None, 4.); cd.dof.focus_distance = max(.6, (cam.location - Vector((0, YI - .1, 1.65))).length)
