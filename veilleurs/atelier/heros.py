# Habille les modèles VRoid (CC0) en personnages du jeu.   python3 heros.py DOSSIER_VRM SORTIE nom [nom…]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from couture import *
SRC, OUT = sys.argv[1:3]
OR, ACIER = '#f0b64a', '#c9d3e6'
def ouvrir(n): return Vrm(f'{SRC}/{n}.vrm')
def teinte(v, mat): i = v.mats.index(mat); q = v.j['extensions']['VRM']['materialProperties'][i]['vectorProperties'].get('_Color', [1, 1, 1, 1]); return np.array(q[:3])
def img(v, mat, taille, f=None):
    a = np.asarray(v.image(mat).resize(taille, Image.LANCZOS), float) / 255; a[..., :3] *= teinte(v, mat)
    if f: a[..., :3] = f(a[..., :3])
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
lum = lambda a: a @ [.3, .59, .11]
def rampe(l, *cs): # luminance -> dégradé de couleurs [(seuil, couleur)]
    x = [c[0] for c in cs]; return np.stack([np.interp(l, x, [hexa(c[1])[k] for c in cs]) for k in range(3)], -1)
MORPHS = {'EYE_Close': 'cligne', 'ALL_Angry': 'colere', 'ALL_Joy': 'joie', 'ALL_Sorrow': 'douleur', 'MTH_A': 'cri'}
def tete(rig, v, at, iris=None, sourcils=None, peau=None, cils='#2a1a2e', T=512, yeux=None): # visage, yeux et expressions
    L = []; c = rig.p('C_Head') + [0, .075, .0]
    for mat, d in v.parts.items():
        k = mat.split('_')[3]; 
        if not (mat.endswith('_FACE') or mat.endswith('_EYE') or 'Face_00_SKIN' in mat) or k == 'EyeExtra': continue
        m = piece(rig, v, mat, tuile=k); m.morph = {MORPHS[a]: b for a, b in m.morph.items() if a in MORPHS}
        if k == 'Face': m.N = nrm(m.N * .35 + nrm((m.P - c) * [1, .8, 1]) * .65); m.fx[:] = PEAU; m.t[:] = .55; at.pose(k, img(v, mat, (T, T), peau))
        else:
            m.t[:] = 0; m.N = np.broadcast_to([0, .15, .98], m.P.shape).copy(); w = {'EyeIris': (T // 2, T // 4), 'EyeWhite': (T // 4, T // 8), 'FaceMouth': (T // 4, T // 4), 'EyeHighlight': (T // 4, T // 8)}.get(k, (T // 2, T // 8))
            f = {'EyeIris': iris, 'FaceBrow': (lambda a: np.broadcast_to(hexa(sourcils), a.shape)) if sourcils else None, 'FaceEyelash': lambda a: np.broadcast_to(hexa(cils), a.shape), 'FaceEyeline': lambda a: np.where(lum(a)[..., None] > .75, a, hexa(cils)) , 'EyeWhite': yeux}.get(k); at.pose(k, img(v, mat, w, f))
            if k in ('EyeIris', 'EyeHighlight'): m.fx[:] = [0, .12, 0, 0] if k == 'EyeIris' else LUEUR
            else: m.fx[:] = PEAU
        L.append(m)
    return assemble(L)
def chevelure(rig, v, at, rampe_, cible, pointes=None, decal=None, T=(256, 512), base=None, sauf=()): # pointes : (couleur, y haut, y bas)
    L = []
    for mat in v.parts:
        if not mat.split('_')[-1] in ('HAIR',) and '_HAIR' not in mat or mat in sauf: continue
        b = 'HairBack' in mat; n = 'nuque' if b else 'cheveux'; m = piece(rig, v, mat, tuile=n, fx=CHEVEU, trait=.85); u = m.UV[:, 0].max(); m.UV[:, 0] /= max(u, 1); m.P = m.P + (decal if decal is not None else 0)
        if n not in at.L: at.pose(n, img(v, mat, (256, 256) if b else T, lambda a: rampe_(lum(a / np.maximum(teinte(v, mat), .02)))))
        if b: a = at.L[n]; a.putalpha(255)
        L.append(m if b else simplifier(m, int(cible * len(m.I) / sum(len(v.parts[q]['I']) for q in v.parts if '_HAIR' in q and 'HairBack' not in q))))
    m = assemble(L); o = rig.p('C_Head') + [0, .06, -.01]; m.N = nrm(m.N * .30 + nrm((m.P - o) * [1, .55, 1]) * .70) # normales de sphère : ombre nette et propre, sans taches entre les mèches
    if pointes: c, y1, y0 = pointes; t = pas(y1, y0, m.P[:, 1])[:, None]; m.col = m.col * (1 - t) + hexa(c) * t
    c = rig.p('C_Head') + [0, .09, 0]; m.N = nrm(m.N * .6 + nrm(m.P - c) * .4); return m
def corps_peint(rig, v, at, mat, T, f, tuile='corps', garde=None, **k): # f(P, N, rgb) -> rgb, peint directement à la position sur le corps
    m = piece(rig, v, mat, tuile=tuile, **k); a = np.asarray(img(v, mat, (T, T)), float) / 255; P, N, ok = carte_position(m, T); c = np.clip(f(P, N, a[..., :3]), 0, 1); c = np.where(ok[..., None], c, a[..., :3]); at.pose(tuile, Image.fromarray((c * 255).astype(np.uint8)))
    if garde is not None: g = garde(m.P); m = sous(m, g[m.I].all(1))
    return m
def mixe(c, coul, k): k = np.asarray(k, float)[..., None]; return c * (1 - k) + (hexa(coul) if isinstance(coul, str) else coul) * k
def bande(x, c, l, d=.0015): return pas(l + d, l - d, np.abs(x - c)) if False else 1 - pas(l - d, l + d, np.abs(x - c))
def finir(nom, rig, at, corps, visage, meta, T=2048, occ=True, q=88):
    c = assemble(corps); 
    if occ: o = occlusion(c)[:, None]; k = (1 - c.fx[:, 1:2]) * (1 - .92 * c.fx[:, 2:3]); c.col = c.col * (1 - (1 - o) * k * [.85, .9, .62])
    at.pose('blanc', Image.new('RGB', (16, 16), 'white')); exporter(f'{OUT}/{nom}.glb', rig, c, visage, at, meta, q)
def plaque_epaule(rig, os, O, cote, ech, col, lis, n=3, fx=METAL, pointe=.0): # spalière à lames superposées, coté = +1 ou -1
    L = []
    for i in range(n):
        s = 1 - i * .1; P, I = [], []; nu, nv = 14, 7
        for a in range(nv + 1):
            for b in range(nu + 1):
                t = a / nv; f = (b / nu - .5) * 2; an = f * (1.25 - .15 * i); r = .105 * s * ech; x = (.055 + .075 * i + .085 * t) * ech; h = math.cos(an) * r * (1.06 - .42 * t ** 2.2) ; z = math.sin(an) * r * 1.12 * (1 - .12 * t); y = h - (.028 * i + .055 * t * t) * ech + .02 * ech; k = max(0, 1 - abs(f) * 2.2) * pointe * t * ech; P.append((cote * (x + k * .55), y + k * .8, z))
        for a in range(nv):
            for b in range(nu): q = a * (nu + 1) + b; I += [[q, q + 1, q + nu + 1], [q + 1, q + nu + 2, q + nu + 1]]
        P = np.array(P) + O; W = poids(rig, len(P), os); m = oriente(M(P, I, W, col=col, fx=fx, trait=.8)); L.append(m); inn = M(P - m.N * .006, m.I[:, ::-1], W, col=hexa(col) * .3, fx=fx, trait=0); L.append(inn)
        t = [nv * (nu + 1) + b for b in range(nu + 1)]; bord = [a * (nu + 1) for a in range(nv + 1)] + t[1:] + [a * (nu + 1) + nu for a in range(nv - 1, -1, -1)]; Q, w = reechantillonne(P[bord], W[bord], .014, False); L.append(tube(Q, w, .0058 * ech, False, 5, .8, col=lis, fx=METAL, trait=.4))
    return L
def ceinture(rig, src, y, h, ecart, col, fx=(0,) * 4, lis=None, pente=0): return coque(src, lambda P: np.minimum(h / 2 - np.abs(P[:, 1] - y - pente * P[:, 0]), .32 - np.abs(P[:, 0])), ecart, 10, .012, col, fx, lis)
def gemme(rig, os, O, r, col, cadre=OR, plat=.45): # pierre lumineuse sertie, face à +Z
    L = [attache(rig, place(tour([(1e-4, r * plat * 1.7), (r * .55, r * plat * 1.45), (r, r * plat * .5), (r, 0)], 10, col=col, fx=[.2, .8, 0, 0], trait=0), O, (0, 0, 1), (1, 0, 0), (0, 1, 0)), os)]; a = np.arange(16) * math.pi / 8; P = O + np.c_[np.cos(a) * r * 1.12, np.sin(a) * r * 1.12, np.zeros(16) + r * .15]; L.append(tube(P, poids(rig, 16, os), r * .26, True, 6, col=cadre, fx=METAL, trait=.5)); return L
def poing(rig, cote): # repère de l'arme : lame vers l'avant du poing
    h, m = rig.p(f'{cote}_Hand'), rig.p(f'{cote}_Middle1'); s = 1 if cote == 'L' else -1; return h * .1 + m * .9 + np.array([s * .012, -.034, .0]), np.array([0, 0, 1.]), np.array([s, 0, 0.]), np.array([0, 1., 0])

def brann():
    v = ouvrir('Sakurada_Fumiriya'); rig = Rig(v); at = Atlas(2048); p = rig.p; peau = 'M00_001_01_Body_00_SKIN'
    vis = tete(rig, v, at, iris=lambda a: rampe(lum(a), (0, '#2a0a10'), (.25, '#b23a10'), (.5, '#ffb02a'), (1, '#fff2b0')), sourcils='#7a1d16')
    L = [chevelure(rig, v, at, lambda l: rampe(l, (0, '#9a1c1e'), (.45, '#c02a1f'), (.75, '#ee4a24'), (1, '#ff9a4a')), 9000, ('#ffc65a', 1.76, 1.68))]
    xm = lambda P: np.abs(P[..., 0])
    def f(P, N, c): # combinaison noire, gants
        l = lum(c)[..., None]; s = mixe(c, '#23202e', (P[..., 1] < p('C_Neck')[1] + .012).astype(float)); s = s * (1 - .25 * pas(.02, .0, np.abs(np.sin(P[..., 1] * 60)))[..., None] * 0)
        for x in (.44, .5, .56): s = mixe(s, '#3b364a', bande(xm(P), x, .004) * (P[..., 1] < 1.62))
        g = (xm(P) > .60) & (P[..., 1] > 1.2); s = mixe(s, '#5a2320', g); return s
    corps = corps_peint(rig, v, at, peau, 768, f, garde=lambda P: (P[:, 1] > 1.1)); corps.t[:] = .7; L.append(corps); B = piece(rig, v, peau)
    def fb(P, N, c): l = lum(c)[..., None]; r = hexa('#2b2a3d') * (.55 + 2.6 * l); return r
    bas = corps_peint(rig, v, at, 'M00_001_01_Bottoms_01_CLOTH', 512, fb, 'bas', garde=lambda P: P[:, 1] > .30); L.append(bas); PB = piece(rig, v, 'M00_001_01_Bottoms_01_CLOTH')
    ch = piece(rig, v, 'M00_001_01_Shoes_01_CLOTH', col='#2c2230', trait=.9); L.append(ch)
    # peinture du manteau
    for k, nom in enumerate(TUILES):
        t = Toile(768, '#2a2438'); t.degrade(1.1, 1.6, '#c8c4dc', '#ffffff')
        def plis(d):
            for s in (1, -1):
                for x, y in ((.30, 1.57), (.345, 1.50), (.385, 1.58), (.42, 1.49)): d.trait([(s * x, y), (s * (x + .02), y - .035), (s * (x + .008), y - .08)], '#8f88b0', .012)
                d.trait([(s * .1, 1.30), (s * .15, 1.22), (s * .13, 1.12)], '#7d769c', .02); d.trait([(s * .19, 1.42), (s * .16, 1.34), (s * .17, 1.24)], '#8f88b0', .014)
        t.flou(plis, .006)
        if k == 0:
            t.trait([(.045, 1.60), (.075, 1.45), (.07, 1.30), (.085, 1.12)], '#f0b64a', .007, True); t.trait([(.062, 1.60), (.092, 1.45), (.087, 1.30), (.102, 1.12)], '#a32a2a', .014, True)
        else:
            t.trait([(0, 1.56), (0, 1.12)], '#17131f', .006); t.poly([(0, 1.53), (.06, 1.44), (0, 1.33), (-.06, 1.44)], '#f0b64a'); t.poly([(0, 1.515), (.048, 1.44), (0, 1.35), (-.048, 1.44)], '#2a2438'); t.poly([(-.012, 1.37), (.012, 1.37), (.008, 1.46), (-.008, 1.46)], '#f0b64a'); t.rond(0, 1.475, .013, '#fff0b0')
            for a in range(-2, 3): t.trait([(math.sin(a * .55) * .022, 1.475 + math.cos(a * .55) * .022), (math.sin(a * .55) * .036, 1.475 + math.cos(a * .55) * .036)], '#f0b64a', .004)
        t.trait([(.53, 1.40), (.53, 1.66)], '#f0b64a', .008, True); t.trait([(.505, 1.40), (.505, 1.66)], '#a32a2a', .018, True); at.pose(nom, t.fin())
    lis = dict(r=.0055, col=OR)
    haut = lambda P: np.minimum.reduce([P[:, 1] - 1.10, 1.585 - P[:, 1] + .02 * (P[:, 2] < 0), np.where(P[:, 2] > 0, np.maximum(np.abs(P[:, 0]) - .035 - .10 * pas(1.50, 1.62, P[:, 1]), .05 - .2 * (P[:, 1] > 1.0)), 1), .545 - np.abs(P[:, 0])])
    L += coque(B, haut, lambda P: .016 + .016 * pas(.40, .545, np.abs(P[:, 0])) + .008 * pas(1.25, 1.10, P[:, 1]), 8, .014, '#ffffff', lisere=lis, tuile='avant')
    # plastron, épaules, gantelets, jambières
    pl = lambda P: np.minimum.reduce([P[:, 2] - .005, .150 - np.abs(P[:, 0]) - .10 * pas(1.42, 1.56, P[:, 1]) * 1.0, 1.545 - P[:, 1] - .25 * np.maximum(0, .07 - np.abs(P[:, 0])), P[:, 1] - 1.315 - .28 * np.abs(P[:, 0])])
    L += coque(B, pl, lambda P: .034 + .012 * pas(.08, 0, np.abs(P[:, 0])), 14, .02, ACIER, METAL, dict(r=.0065, col=OR)); L += gemme(rig, 'C_UpperChest', np.array([0, 1.435, B.P[(np.abs(B.P[:, 0]) < .03) & (np.abs(B.P[:, 1] - 1.435) < .03)][:, 2].max() + .05]), .026, '#ffcf4a')
    L += plaque_epaule(rig, 'L_UpperArm', p('L_UpperArm') + [-.055, .0, 0], 1, 1.18, ACIER, OR, 3, pointe=.05); L += plaque_epaule(rig, 'R_UpperArm', p('R_UpperArm') + [.05, .0, 0], -1, .92, ACIER, OR, 2)
    for s in (1, -1):
        L += coque(B, lambda P: np.minimum(s * P[:, 0] - .405 - .9 * np.maximum(0, .02 + P[:, 1] - 1.53) * 0, .592 - s * P[:, 0]), lambda P: .021 + .026 * pas(.50, .41, s * P[:, 0]) + .014 * pas(.565, .592, s * P[:, 0]), 6, .012, ACIER, METAL, dict(r=.0052, col=OR))
        L += coque(PB, lambda P: np.minimum.reduce([s * P[:, 0] + .002, P[:, 1] - .10, .545 - P[:, 1] + .35 * np.maximum(0, P[:, 2] - .02)]), lambda P: .012 + .016 * pas(.42, .56, P[:, 1]), 10, .012, '#3a2430', lisere=dict(r=.005, col=OR))
        L += coque(PB, lambda P: np.minimum.reduce([s * P[:, 0] + .002, P[:, 1] - .16 - .5 * np.abs(P[:, 0] - s * .05), .60 - P[:, 1] - 1.6 * np.abs(P[:, 0] - s * .055), P[:, 2] + .015]), lambda P: .026 + .016 * pas(.42, .56, P[:, 1]), 10, .012, ACIER, METAL, dict(r=.005, col=OR))
    taille = souder(PB); L += ceinture(rig, B, 1.165, .055, .04, '#5a2a24', lis=dict(r=.004, col=OR)); L += ceinture(rig, B, 1.12, .035, .046, '#7a3a28', lis=dict(r=.003, col='#c98a3a'), pente=.35)
    zc = .135; L += gemme(rig, 'C_Hips', np.array([0, 1.165, zc + .02]), .03, '#ff7a3a')
    # pans du manteau
    def pan(u, v): a = -math.pi * (.5 - .16) + u * 2 * math.pi * (1 - .16) ; a = math.pi / 2 + math.pi * .13 + u * math.pi * 1.74; r = .155 + .14 * v ** .9 + .018 * math.sin(a * 7) * v; return (math.cos(a) * r * 1.05, 1.185 - .78 * v - .04 * math.sin(a * 2.0) * v, math.sin(a) * r * (.86 + .15 * v) + .012)
    t = Toile(640, '#2a2438', 1, .6, 0); t.poly([(0, 0), (1, 0), (1, .055), (0, .055)], '#a32a2a'); t.trait([(0, .058), (1, .058)], '#f0b64a', .008); t.trait([(0, .082), (1, .082)], '#f0b64a', .003)
    for i in range(12): x = (i + .5) / 12; t.poly([(x - .022, .1), (x, .175), (x + .022, .1), (x, .118)], '#f0b64a')
    t.flou(lambda d: [d.trait([(i / 14 + .02, .56), (i / 14 + .035, .3), (i / 14 + .03, .0)], '#8a84ac', .022) for i in range(14)], .012); t.degrade(.6, .25, '#b9b4d2', '#ffffff'); at.pose('pans', t.fin()); t = Toile(192, '#9c2328', 1, .6, 0); t.flou(lambda d: [d.trait([(i / 9 + .02, .6), (i / 9 + .05, .0)], '#a05068', .04) for i in range(9)], .02); at.pose('doublure', t.fin())
    L += nappe(rig, 'pan', 'C_Hips', pan, 36, 10, 7, 3, 'pans', 'doublure', .01, lisere=dict(r=.0055, col=OR))
    # cape et col de fourrure
    def cape(u, v): x = (u - .5) * 2; w = .155 + .20 * v ** .8; return (x * w * (1 - .1 * v), 1.565 - .03 * x * x * (1 - v) - 1.13 * v, -.115 - .03 * (1 - x * x) * (1 - v) - .20 * v ** .9 - .028 * math.cos(x * 9) * v)
    t = Toile(512, '#c4262e', 1, 1.6, 0); t.degrade(1.6, .3, '#c9a0b8', '#ffffff'); t.poly([(0, 0), (1, 0), (1, .07), (0, .07)], '#7a1424'); t.trait([(0, .075), (1, .075)], '#f0b64a', .014); t.trait([(0, .11), (1, .11)], '#f0b64a', .005); cx, cy = .5, .78
    t.poly([(cx - .10, cy - .32), (cx + .10, cy - .32), (cx + .055, cy + .12), (cx - .055, cy + .12)], '#f0b64a'); t.poly([(cx - .087, cy - .2), (cx + .087, cy - .2), (cx + .08, cy - .11), (cx - .08, cy - .11)], '#c4262e'); t.poly([(cx - .075, cy - .03), (cx + .075, cy - .03), (cx + .068, cy + .05), (cx - .068, cy + .05)], '#c4262e'); t.poly([(cx - .085, cy + .13), (cx + .085, cy + .13), (cx + .085, cy + .155), (cx - .085, cy + .155)], '#f0b64a'); t.rond(cx, cy + .205, .045, '#fff0b8'); t.poly([(cx - .08, cy + .25), (cx + .08, cy + .25), (cx, cy + .33)], '#f0b64a')
    for a in range(-5, 6):
        if abs(a) > 1: an = a * .30; t.poly([(cx + math.sin(an) * .1, cy + .205 + math.cos(an) * .1), (cx + math.sin(an - .05) * .32, cy + .205 + math.cos(an - .05) * .32), (cx + math.sin(an + .05) * .32, cy + .205 + math.cos(an + .05) * .32)], '#f0b64a')
    t.flou(lambda d: [d.trait([(i / 6 + .06, 1.6), (i / 6 + .09, .8), (i / 6 + .07, 0)], '#a05078', .045) for i in range(6)], .025); at.pose('cape', t.fin().resize((384, 614), Image.LANCZOS))
    L += nappe(rig, 'cape', 'C_UpperChest', cape, 20, 16, 4, 4, 'cape', 'doublure', .012, lisere=dict(r=.006, col=OR))
    a = np.linspace(-2.45, 2.45, 26); C = np.c_[np.sin(a) * (.135 + .02 * np.cos(a)), 1.572 + .035 * -np.cos(a) - .012 * np.cos(a), -np.cos(a) * .10 - .005]; C[:, 1] = 1.578 - .035 * pas(.0, .11, C[:, 2]) + .012 * (C[:, 2] < 0); W = poids(rig, 26, 'C_UpperChest'); D = nrm(np.c_[C[:, 0] * 1.5, np.full(26, .035), C[:, 2] * 1.5]); poil = [tube(C, W, .021, False, 6, col='#fffaf2', trait=.0)] + fourrure(rig, C, W, D, 104, .082, .019, '#ffffff')
    for m in poil: m.fx[:] = [0, .22, 0, 0]
    L += poil
    # épée de phare
    O, a1, b1, c1 = poing(rig, 'R'); E = lambda m: attache(rig, place(m, O, a1, b1, c1), 'R_Hand'); g = .11
    L.append(E(facettes(lame([(g, .036, .036), (g + .05, .062, .062), (g + .14, .050, .050), (g + .80, .066, .066), (g + .92, .072, .072), (g + 1.13, .001, .001)], .013, col='#dfe8f8', fx=METAL)))); L.append(E(facettes(lame([(g, .017, .017), (g + .86, .013, .013), (g + .97, .001, .001)], .0165, col='#ffd35a', fx=[0, .9, 0, 0], trait=0))))
    L.append(E(tour([(.012, -.115), (.0155, -.11), (.0135, -.02), (.0155, .07), (.013, .10)], 8, col='#5a2320', trait=.8)))
    for h in (-.09, -.06, -.03, .0, .03, .06): L.append(E(tour([(.0155, h - .005), (.018, h), (.0155, h + .005)], 8, col=OR, fx=METAL, trait=0)))
    for s in (1, -1):
        for l, w, d in ((.185, .030, .05), (.10, .024, -.035)): q = bezier((.10, 0), (.10 + d * .3, s * l * .6), (.10 + d * 1.5, s * l), n=8); m = tube(np.c_[q, np.zeros(8)], np.zeros((8, NB), np.float32), np.linspace(w, .002, 8), False, 6, .55, N=np.tile([0, 0, 1.], (8, 1)), col=OR, fx=METAL, trait=.8); L.append(E(m))
    L.append(E(tour([(1e-4, .066), (.036, .078), (.04, .10), (.034, .122), (1e-4, .134)], 10, col=OR, fx=METAL))); L.append(E(tour([(1e-4, -.165), (.02, -.15), (.024, -.135), (.012, -.112)], 8, col=OR, fx=METAL)))
    for s in (1, -1): m = tour([(1e-4, .014), (.012, .010), (.021, 0)], 8, col='#ff6a3a', fx=[.2, .9, 0, 0], trait=0); L.append(attache(rig, place(m, O + a1 * .10 + c1 * s * .034, c1 * s, a1, b1), 'R_Hand'))
    finir('chevalier', rig, at, L, vis, dict(nom='Brann', arme=[[*(O + a1 * .2)], [*(O + a1 * 1.2)]], main='J_Bip_R_Hand'))
def ruban(rig, nom, os, O, dx, L_, l, tuile, dos, lis=None, dz=-.10, cv=5, tors=.5): # longue écharpe souple
    def f(u, v): w = l * (1 - .25 * v) * (u - .5); a = tors * v; return (O[0] + dx * v + w * math.cos(a), O[1] - L_ * v, O[2] + dz * v ** .8 + w * math.sin(a) - .02 * math.sin(v * 6))
    return nappe(rig, nom, os, f, 4, 14, 1, cv, tuile, dos, .006, lisere=lis)
def isaure():
    v = ouvrir('HairSample_Female'); h = ouvrir('Sendagaya_Shino'); rig = Rig(v); garde = [n for n in rig.nom if not n.startswith('HairJoint')]
    # squelette : corps de l'une, cheveux de l'autre
    rig = Rig(v); ix = [i for i, n in enumerate(rig.nom) if not n.startswith('HairJoint')]; mp = {a: b for b, a in enumerate(ix)}; rig.par = [mp.get(rig.par[i], -1) for i in ix]; rig.pos = [rig.pos[i] for i in ix]; rig.nom = [rig.nom[i] for i in ix]; rig.ressorts = [n for n in rig.ressorts if 'Hair' not in n]; dec = rig.p('C_Head') - h.pos[h.os('J_Bip_C_Head')]
    for i, n in enumerate(h.noms):
        if n.startswith('HairJoint'): rig.ajoute(n, h.noms[h.par[i]], h.pos[i] + dec)
    at = Atlas(2048); p = rig.p; xm = lambda P: np.abs(P[..., 0]); BL, OC = '#f4f8ff', '#173a8f'
    vis = tete(rig, v, at, iris=lambda a: rampe(lum(a), (0, '#0a1a4a'), (.2, '#1f6fe0'), (.5, '#5fe0ff'), (1, '#f0ffff')), sourcils='#2f5fb0', cils='#16224f')
    L = [chevelure(rig, h, at, lambda l: rampe(l, (0, '#1d3f9a'), (.4, '#3a78d8'), (.75, '#6fc0ff'), (1, '#d0f4ff')), 9500, ('#d8f6ff', 1.38, 1.12), dec, sauf=('F00_000_Hair_00_HAIR_02',))]
    L.append(corps_peint(rig, v, at, 'F00_002_02_Body_00_SKIN', 640, lambda P, N, c: mixe(mixe(c, '#1c2350', (P[..., 1] < .70).astype(float)), '#e8eefc', (P[..., 1] < p('C_Neck')[1]) & (P[..., 1] > .75) & (xm(P) < .5)), garde=lambda P: (P[:, 1] > 1.28) | (P[:, 1] < .72)))
    def robe(P, N, c):
        l = lum(c)[..., None]; y = P[..., 1]; a = np.arctan2(P[..., 0], P[..., 2]); s = (rampe(pas(1.02, .64, y), (0, OC), (.55, '#2257c4'), (1, '#35b6e8'))) * (.42 + .72 * l); bras = xm(P) > .13; s = np.where((bras & (y > 1.15))[..., None], hexa(BL) * (.55 + .5 * l), s)
        for k, (d, coul, e) in enumerate([(.665, '#eafcff', .010), (.70, '#eafcff', .004), (.745, OR, .004)]): yy = y + .012 * np.sin(a * 14 + k * 1.3) * (k < 2); s = mixe(s, coul, bande(yy, d, e))
        s = mixe(s, '#c4f4ff', ((y + .02 * np.sin(a * 14)) < .655).astype(float) * .85); plast = pas(.062, .056, xm(P) + .25 * np.maximum(0, y - 1.12)) * (P[..., 2] > 0) * (y > .98) * (~bras); s = mixe(s, hexa(BL) * (.55 + .5 * l), plast)
        s = mixe(s, OR, bande(xm(P) + .25 * np.maximum(0, y - 1.12), .061, .0035) * (P[..., 2] > 0) * (y > .98) * (~bras)); s = mixe(s, hexa(BL) * (.6 + .4 * l), (y > 1.325) & ~bras); s = mixe(s, OR, bande(y, 1.327, .004) * ~bras); return s
    R = corps_peint(rig, v, at, 'F00_002_01_Tops_01_CLOTH', 1024, robe, 'robe'); L.append(R); B = piece(rig, v, 'F00_002_02_Body_00_SKIN'); L.append(piece(rig, v, 'F00_002_01_Shoes_01_CLOTH', col='#2a3568', trait=.9))
    for k, nom in enumerate(TUILES):
        t = Toile(512, '#f7faff'); t.degrade(1.18, 1.34, '#b9cdf6', '#ffffff')
        for s in (1, -1):
            for x in (.05, .10, .15): t.trait([(s * x, 1.36), (s * (x + .03), 1.20)], '#cfdcf8', .006)
        t.poly([(-.03, 1.30), (.03, 1.30), (0, 1.22)], OR) if k else None; at.pose(nom, t.fin())
    lis = dict(r=.0045, col=OR)
    L += coque(R, lambda P: np.minimum.reduce([1.335 - P[:, 1], P[:, 1] - 1.205 - .10 * pas(.12, .0, np.abs(P[:, 0])) * (P[:, 2] > 0) + .05 * (P[:, 2] < 0), .205 - np.abs(P[:, 0])]), lambda P: .016 + .03 * pas(.10, .2, np.abs(P[:, 0])) + .02 * pas(1.3, 1.2, P[:, 1]), 12, .012, '#ffffff', lisere=lis, tuile='avant')
    zf = R.P[(np.abs(R.P[:, 0]) < .03) & (np.abs(R.P[:, 1] - 1.305) < .02)][:, 2].max(); L += gemme(rig, 'C_UpperChest', np.array([0, 1.30, zf + .03]), .021, '#59e0ff')
    # manches évasées
    t = Toile(256, '#f7faff', 1, 1, 0); t.degrade(1, .1, '#ffffff', '#8fd0ff'); t.trait([(0, .05), (1, .05)], OR, .03); t.trait([(0, .14), (1, .14)], '#3f9fe8', .02); [t.trait([(i / 8, 1), (i / 8 + .02, .15)], '#d4e2fa', .012) for i in range(9)]; at.pose('manche', t.fin()); at.pose('manche_d', Toile(64, '#2f7fe0', 1, 1, 0).fin())
    for s, c in ((1, 'L'), (-1, 'R')):
        e, m = p(f'{c}_LowerArm'), p(f'{c}_Hand')
        def man(u, w, s=s, e=e, m=m): a = u * 2 * math.pi; r = .042 + .085 * w ** 1.6; x = e[0] + (m[0] - e[0]) * (.12 + .86 * w) + s * .0; bas = max(0, -math.sin(a)); return (x + s * (.02 * w + .05 * bas * w * w), e[1] + math.sin(a) * r * (1 + bas * 1.5 * w * w), e[2] + .008 + math.cos(a) * r * .85)
        o = nappe(rig, 'x', f'{c}_LowerArm', man, 20, 7, 1, 1, 'manche', 'manche_d', .006, lisere=None); k = [rig.i('x_0_0')]
        for q in o: q.W[:] = 0; q.W[:, rig.i(f'{c}_LowerArm')] = 1
        if ((o[0].P - o[0].P.mean(0)) * o[0].N * [0, 1, 1]).sum() < 0:
            for q in o: q.I = q.I[:, ::-1]; q.N = -q.N
        L += o; rig.nom.pop(); rig.pos.pop(); rig.par.pop(); rig.ressorts.pop(); a = np.linspace(0, 1, 26, endpoint=False); C = np.array([man(u, 1.) for u in a]); L.append(tube(C, poids(rig, 26, f'{c}_LowerArm'), .005, True, 5, 1, col=OR, fx=METAL, trait=0))
    # écharpes d'eau, nœud, halo, gouttes en orbite, diadème
    t = Toile(128, '#6fd4ff', .25, 1, 0); t.degrade(1, 0, '#dff6ff', '#3f7fe8'); [t.trait([(0, y), (.08, y + .03), (.17, y - .02), (.25, y + .01)], '#eafcff', .012) for y in (.08, .2, .36, .55, .78)]; at.pose('ruban', t.fin()); at.pose('ruban_d', Toile(64, '#9fd8ff', 1, 1, 0).fin()); li = dict(r=.0032, col='#eafcff', fx=[0, .5, 0, 0])
    for s in (1, -1): L += ruban(rig, 'cape_e' + 'gd'[s > 0], 'C_Spine', np.array([s * .055, 1.0, -.115]), s * .20, .86, .10, 'ruban', 'ruban_d', li, -.20, 5, s * .8); L += ruban(rig, 'cape_f' + 'gd'[s > 0], 'C_UpperChest', np.array([s * .10, 1.30, -.09]), s * .30, .95, .075, 'ruban', 'ruban_d', li, -.26, 5, -s * .8)
    for s in (1, -1): q = bezier((0, 0, 0), (s * .07, .09, -.03), (s * .15, .02, -.02), (s * .06, -.05, -.01), (0, 0, 0), n=12) + [0, 1.0, -.125]; L.append(tube(q, poids(rig, 12, 'C_Spine'), .02, False, 6, .5, col='#bfe9ff', trait=.7))
    hz = np.array([0, p('C_Head')[1] + .11, -.17]); a = np.linspace(-.62 * math.pi, 1.62 * math.pi, 44); r = .215; C = hz + np.c_[np.cos(a) * r, np.sin(a) * r, 0 * a]; 
    L.append(tube(C, poids(rig, 44, 'C_UpperChest'), .0025 + .012 * np.sin(np.linspace(0, math.pi, 44)) ** .7, False, 6, .6, col='#8feaff', fx=[0, 1, 0, 0], trait=.5))
    for i in range(9): b = math.pi / 2 + (i - 4) * .33; d = np.array([math.cos(b), math.sin(b), 0]); L.append(attache(rig, place(cristal(.010, .06 if i % 2 else .095, 5, col=OR if i % 2 else '#d8fbff', fx=METAL if i % 2 else LUEUR, trait=.5), hz + d * (r + .03), d, np.cross(d, [0, 0, 1]), (0, 0, 1)), 'C_UpperChest'))
    rig.ajoute('orbes', 'C_Chest', (0, 1.12, 0), False)
    for i in range(3): b = i * 2.094; o = np.array([math.cos(b) * .42, 1.12 + .10 * math.sin(b * 2), math.sin(b) * .42]); L.append(attache(rig, place(tour([(1e-4, -.042), (.024, -.030), (.036, -.004), (.030, .022), (.012, .050), (1e-4, .078)], 9, col='#5fd4ff', fx=[.25, .75, 0, 0], trait=.8), o, (0, 1, 0), (1, 0, 0), (0, 0, 1)), 'orbes'))
    finir('mage', rig, at, L, vis, dict(nom='Isaure', arme=[[*p('R_Middle1')], [*(p('R_Middle1') + [-.05, 0, .02])]], main='J_Bip_R_Hand'))
def vesna():
    v = ouvrir('Vita'); rig = Rig(v); at = Atlas(2048); p = rig.p; xm = lambda P: np.abs(P[..., 0]); G = ((0, '#170b1c'), (.16, '#3a1030'), (.34, '#a01846'), (.55, '#ff3f74'), (.8, '#ff9ab4'), (1, '#fff0f2'))
    def rose(c): b = pas(-.02, .06, np.maximum(c[..., 1], c[..., 2]) - c[..., 0]); return mixe(c, rampe(lum(c), *G), b)
    vis = tete(rig, v, at, iris=lambda a: np.where((np.arange(a.shape[1]) < a.shape[1] / 2)[None, :, None], rampe(lum(a), (0, '#3a0a1a'), (.3, '#e0305a'), (.6, '#ff8fae'), (1, '#fff')if False else (1, '#ffffff')), rampe(lum(a), (0, '#3a1a0a'), (.3, '#e08a20'), (.6, '#ffd35a'), (1, '#ffffff'))), sourcils='#b9a4b8', cils='#3a1428', peau=rose)
    L = [chevelure(rig, v, at, lambda l: rampe(l, (0, '#8a6f92'), (.5, '#cfbcd4'), (.8, '#f4ecf6'), (1, '#ffffff')), 8000, ('#ff9dbb', 1.55, 1.46), sauf=('F00_000_Hair_00_HAIR_03',))]
    m = piece(rig, v, 'F00_000_Hair_00_HAIR_03', tuile='cornes', trait=.8); at.pose('cornes', img(v, 'F00_000_Hair_00_HAIR_03', (64, 128), rose)); L.append(m)
    def corps(P, N, c): s = rose(c); q = (c[..., 0] - c[..., 2] > .02) & (P[..., 1] > .80) & (P[..., 1] < 1.345) & (xm(P) < .125); s = mixe(s, '#2a1026', q); return s
    L.append(corps_peint(rig, v, at, 'F00_002_02_Body_00_SKIN', 1024, corps)); B = piece(rig, v, 'F00_002_02_Body_00_SKIN')
    m = piece(rig, v, 'F00_002_01_Tops_01_CLOTH', tuile='haut'); at.pose('haut', img(v, 'F00_002_01_Tops_01_CLOTH', (640, 640), rose)); L.append(m); m = piece(rig, v, 'F00_002_01_Shoes_01_CLOTH', tuile='bottes'); at.pose('bottes', img(v, 'F00_002_01_Shoes_01_CLOTH', (256, 256), rose)); L.append(m); lis = dict(r=.0042, col=OR)
    # boléro, épaulière, brassards, cuissardes
    for k, nom in enumerate(TUILES):
        t = Toile(512, '#f2e6ea'); t.degrade(1.12, 1.36, '#d8b4c6', '#ffffff'); [t.trait([(s * x, 1.37), (s * (x + .01), 1.13)], '#c4335e', .006) for s in (1, -1) for x in (.075, .095)]
        if k: t.poly([(0, 1.33), (.05, 1.27), (0, 1.17), (-.05, 1.27)], '#c4335e'); t.poly([(0, 1.31), (.034, 1.27), (0, 1.20), (-.034, 1.27)], '#fff0f2')
        at.pose(nom, t.fin())
    L += coque(B, lambda P: np.minimum.reduce([P[:, 1] - 1.155 + .05 * (P[:, 2] < 0), 1.372 - P[:, 1], np.where(P[:, 2] > 0, np.abs(P[:, 0]) - .058, 1), .215 - np.abs(P[:, 0])]), lambda P: .013 + .016 * pas(.10, .21, np.abs(P[:, 0])) + .010 * pas(1.22, 1.15, P[:, 1]), 8, .012, '#ffffff', lisere=lis, tuile='avant')
    L += plaque_epaule(rig, 'R_UpperArm', p('R_UpperArm') + [.045, .0, 0], -1, .86, '#e8475f', OR, 3, pointe=.05)
    for s in (1, -1):
        L += coque(B, lambda P: np.minimum(s * P[:, 0] - .37, .53 - s * P[:, 0]), lambda P: .010 + .022 * pas(.46, .37, s * P[:, 0]), 5, .01, '#d63a5e', [.7, 0, 0, 0], lis)
        L += coque(B, lambda P: np.minimum.reduce([s * P[:, 0], P[:, 1] - .20 - .5 * np.abs(P[:, 0] - s * .055), .60 - P[:, 1] - 1.4 * np.abs(P[:, 0] - s * .057), P[:, 2] + .02]), lambda P: .016 + .014 * pas(.45, .57, P[:, 1]), 8, .01, '#d63a5e', [.7, 0, 0, 0], lis)
    L += ceinture(rig, B, .985, .04, .024, '#3a1428', lis=lis); L += gemme(rig, 'C_Hips', np.array([0, .985, .125]), .022, '#ff5f8f')
    # grande écharpe : tour de cou et deux pans
    t = Toile(160, '#ff4a6e', .3, 1, 0); t.degrade(1, 0, '#ffffff', '#c86a9a'); [t.poly([(.15 - .06, y), (.15, y + .035), (.15 + .06, y), (.15, y - .035)], '#ffd6de') for y in (.10, .22, .36)]; t.trait([(0, .03), (.3, .03)], OR, .02); at.pose('echarpe', t.fin()); at.pose('echarpe_d', Toile(64, '#b02452', 1, 1, 0).fin()); li = dict(r=.0035, col=OR)
    L += ruban(rig, 'cape_g', 'C_UpperChest', np.array([.05, 1.385, -.075]), .32, 1.02, .15, 'echarpe', 'echarpe_d', li, -.34, 6, .7); L += ruban(rig, 'cape_d', 'C_UpperChest', np.array([-.04, 1.385, -.08]), .06, .88, .14, 'echarpe', 'echarpe_d', li, -.36, 6, -.6)
    for k, (y, r, g) in enumerate([(1.385, .078, .030), (1.415, .070, .026), (1.36, .092, .026)]): a = np.arange(22) * 2 * math.pi / 22; C = np.c_[np.cos(a) * r, y + .010 * np.sin(a * 2 + k) - .012 * np.sin(a), np.sin(a) * r * .92 - .010]; L.append(tube(C, poids(rig, 22, 'C_UpperChest') * .5 + poids(rig, 22, 'C_Neck') * .5, g + .004 * np.sin(a * 3 + k), True, 7, .8, col=['#ff5676', '#ff6a86', '#e8405f'][k], trait=.8))
    # sabres jumeaux
    for c in 'LR':
        O, a1, b1, c1 = poing(rig, c); c1 = c1 if c == 'R' else c1; E = lambda m: attache(rig, place(m, O, a1, c1, b1), f'{c}_Hand'); n = 11; T_ = np.linspace(0, 1, n); pr = [(.055 + .56 * q, .030 * (1 - q) ** .55 + .10 * q * q + .001, .026 * (1 - q) ** .7 - .10 * q * q + .001) for q in T_]
        m = lame(pr, .009, col='#f6e8f0', fx=METAL); L.append(E(facettes(m))); m = lame([(t_, .006 + .10 * ((t_ - .055) / .56) ** 2, .006 - .10 * ((t_ - .055) / .56) ** 2) for t_, _, _ in pr[:-1]], .0115, col='#ff4a80', fx=[0, .95, 0, 0], trait=0); L.append(E(facettes(m)))
        L.append(E(tour([(1e-4, -.105), (.017, -.095), (.011, -.075), (.0125, .0), (.0115, .045)], 8, col='#3a1428'))); L.append(E(tour([(1e-4, .036), (.026, .044), (.022, .056), (1e-4, .062)], 8, col=OR, fx=METAL)))
        q = bezier((.05, -.01), (.03, -.06), (-.06, -.075), (-.09, -.02), n=9); L.append(E(tube(np.c_[q, np.zeros(9)], np.zeros((9, NB), np.float32), .0055, False, 6, .7, col=OR, fx=METAL, trait=.6)))
    O, a1, *_ = poing(rig, 'R'); finir('rodeuse', rig, at, L, vis, dict(nom='Vesna', arme=[[*(O + a1 * .1)], [*(O + a1 * .6)]], main='J_Bip_R_Hand'))
# ---- les ennemis : l'équipage noyé
FROID = lambda c: mixe(c, rampe(lum(c), (0, '#1c2c44'), (.5, '#7f9fb4'), (1, '#e6f4f4')), .72) # teint de noyé
def calotte(O, r, n=22, m=16): # demi-sphère de départ pour capuches et chapeaux
    P, I = [], []
    for j in range(m + 1):
        for i in range(n): a, b = i / n * 2 * math.pi, j / m * math.pi; P.append((O[0] + r[0] * math.sin(b) * math.sin(a), O[1] + r[1] * math.cos(b), O[2] + r[2] * math.sin(b) * math.cos(a)))
    for j in range(m):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; I += [[a, a + n, b], [b, a + n, b + n]]
    return np.array(P), I
def capuche(rig, col, lis, pointe=.10, dedans='#0b0f1c'):
    O = rig.p('C_Head') + [0, .085, -.012]; P, I = calotte(O, (.132, .152, .150)); m = oriente(souder(M(P, I, poids(rig, len(P), 'C_Head')))); h = pas(.0, -.14, P[0, 2] * 0 + m.P[:, 2] - O[2]) * pas(-.05, .12, m.P[:, 1] - O[1]); m.P[:, 2] -= pointe * h; m.P[:, 1] += pointe * .15 * h
    bas = pas(-.02, -.13, m.P[:, 1] - O[1])[:, None]; W2 = poids(rig, len(m.P), 'C_Neck') * .5 + poids(rig, len(m.P), 'C_UpperChest') * .5; m.W = m.W * (1 - bas) + W2 * bas; m.P[:, [0, 2]] += (m.P - O)[:, [0, 2]] * bas * .35
    f = lambda Q: np.maximum(-(Q[:, 2] - O[2] - .02), np.sqrt(((Q[:, 0]) / .088) ** 2 + ((Q[:, 1] - O[1] + .012) / .118) ** 2) - 1) * .1
    return coque(m, f, 0, 0, .02, col, lisere=lis)
def masque(rig, v, at, dessin, champ, ecart=.009, T=256): # porcelaine moulée sur le visage, peinte de face
    F = piece(rig, v, [k for k in v.parts if 'Face_00_SKIN' in k][0]); y0 = rig.p('C_Head')[1] - .06; r = coque(F, champ, ecart, 10, .008, '#ffffff'); m = r[0]; m.UV = np.c_[(m.P[:, 0] + .11) / .22, 1 - (m.P[:, 1] - y0) / .28]; m.tuile = 'masque'; t = Toile(T, '#f3efe6', .22, .28, -.11, 3); dessin(t); at.pose('masque', t.fin()); m.N = nrm(m.N * .5 + nrm(m.P - rig.p('C_Head') - [0, .07, 0]) * .5); return r
def loque(rig, nom, os, y, larg, L_, z, tuile, dos, cu=4, cv=3, dents=9, amp=.16, evase=1.5, creux=.03, fuite=.16): # cape déchirée
    a = np.random.RandomState(len(nom) + dents); k = a.rand(dents * 2 + 1)
    def f(u, w): x = (u - .5) * 2; s = 1 - amp * k[min(int(round(u * dents * 2)), dents * 2)] - amp * .7 * (int(round(u * dents * 2)) % 2); return (x * larg * (1 + (evase - 1) * w), y - .03 * x * x * (1 - w) - L_ * s * w, z - creux * (1 - x * x) * (1 - w) - fuite * w ** .8 - .02 * math.cos(x * 8) * w)
    return nappe(rig, nom, os, f, dents * 2, 9, cu, cv, tuile, dos, .008)
def tissu(at, nom, T, col, bas, w=1, h=1, plis=8, fort='#8a84ac', plus=None): t = Toile(T, col, w, h, 0); t.degrade(h, .1 * h, '#ffffff', bas); t.flou(lambda d: [d.trait([((i + .3) / plis * w, h), ((i + .55) / plis * w, h * .5), ((i + .4) / plis * w, 0)], fort, .03 * w) for i in range(plis)], .015 * w); (plus(t) if plus else None); at.pose(nom, t.fin())
def sbire():
    v = ouvrir('HairSample_Male'); rig = Rig(v, lambda n: False); at = Atlas(1536); p = rig.p; xm = lambda P: np.abs(P[..., 0]); L = []; C = '#5ff0ff'
    def d(t):
        t.degrade(.28, .02, '#ffffff', '#a9c4d0')
        for s in (1, -1): t.poly([(s * .012, .115), (s * .062, .150), (s * .066, .118), (s * .036, .098)], '#0c1626'); t.poly([(s * .022, .117), (s * .056, .139), (s * .058, .121), (s * .036, .107)], C); t.trait([(s * .044, .10), (s * .046, .03)], '#2b9fc0', .007); t.trait([(s * .034, .097), (s * .034, .06)], '#2b9fc0', .003)
        t.trait([(0, .27), (.006, .22), (-.004, .185), (.004, .155)], '#7f97a4', .0025); t.poly([(-.012, .24), (0, .262), (.012, .24), (0, .205)], '#1c3a5a'); t.trait([(-.020, .045), (.020, .045)], '#8aa2ae', .003)
    vis = assemble(masque(rig, v, at, d, lambda P: np.minimum(P[:, 2] - .022 + rig.p('C_Head')[2] * 0, .1 - np.abs(P[:, 0]) - .55 * np.maximum(0, p('C_Head')[1] + .03 - P[:, 1]))))
    L.append(corps_peint(rig, v, at, 'M00_001_01_Body_00_SKIN', 512, lambda P, N, c: mixe(FROID(c), '#16202e', (P[..., 1] < 1.52) & (xm(P) < .52)), garde=lambda P: P[:, 1] > 1.0))
    def pull(P, N, c): l = lum(c)[..., None]; s = rampe(pas(.85, 1.5, P[..., 1]), (0, '#10343f'), (.5, '#1c4a5c'), (1, '#2b5f78')) * (.35 + .8 * l); s = mixe(s, '#7fd8d0', bande(P[..., 1] + .01 * np.sin(P[..., 0] * 60), .99, .006)); return mixe(s, '#c9b27a', bande(xm(P), .47, .008) * (P[..., 1] > 1.2))
    H = corps_peint(rig, v, at, 'M00_006_01_Tops_01_CLOTH', 768, pull, 'pull'); L.append(H); L.append(corps_peint(rig, v, at, 'M00_001_01_Bottoms_01_CLOTH', 384, lambda P, N, c: hexa('#1a2436') * (.6 + 2.4 * lum(c)[..., None]), 'bas')); L.append(piece(rig, v, 'M00_001_01_Shoes_01_CLOTH', col='#2a2430', trait=.9)); B = piece(rig, v, 'M00_001_01_Body_00_SKIN'); PB = piece(rig, v, 'M00_001_01_Bottoms_01_CLOTH')
    tissu(at, 'loque', 256, '#2a6a7c', '#5fb0b4', fort='#6a7ca0', plus=lambda t: [t.rond(.12 + .19 * i, .3 + .2 * (i % 2), .03, '#c7b98a') for i in range(5)]); tissu(at, 'dos', 64, '#12242f', '#8fb0b0')
    L += capuche(rig, '#2a6276', dict(r=.0055, col='#c9b27a', fx=[.5, 0, 0, 0])); L += loque(rig, 'cape', 'C_UpperChest', 1.47, .17, .92, -.12, 'loque', 'dos', 4, 3, 8)
    L += ceinture(rig, PB, 1.02, .05, .05, '#6a5638', lis=dict(r=.004, col='#c9b27a'))
    for s in (1, -1): L += coque(B, lambda P: np.minimum(s * P[:, 0] - .36, .535 - s * P[:, 0]), .014, 4, .01, '#4c5a68', METAL, dict(r=.0045, col='#c9b27a')); L += coque(PB, lambda P: np.minimum.reduce([s * P[:, 0], P[:, 1] - .10, .50 - P[:, 1]]), .012, 8, .01, '#3a3240', lisere=dict(r=.0045, col='#c9b27a'))
    L += plaque_epaule(rig, 'R_UpperArm', p('R_UpperArm') + [.05, 0, 0], -1, .85, '#5c7484', '#c9b27a', 2)
    O, a1, b1, c1 = poing(rig, 'R'); E = lambda m: attache(rig, place(m, O, a1, c1, b1), 'R_Hand'); pr = [(.06 + .66 * q, .030 + .035 * q * (1 - q) * 4 * q + .12 * q ** 2.2 - .03 * (q > .99), .026 - .12 * q ** 2.2 + (-.028 if q > .99 else 0)) for q in np.linspace(0, 1, 10)]; L.append(E(facettes(lame(pr, .010, col='#8fb4bc', fx=METAL)))); L.append(E(facettes(lame([(a, (h - b) / 2 + .006, -(h - b) / 2 + .006) for a, h, b in pr[:-1]], .0125, col=C, fx=[0, .9, 0, 0], trait=0))))
    L.append(E(tour([(1e-4, -.10), (.018, -.09), (.012, -.07), (.0135, 0), (.012, .05)], 8, col='#3a2c22'))); L.append(E(tour([(1e-4, .04), (.05, .05), (.042, .066), (1e-4, .072)], 10, col='#c9b27a', fx=METAL))); finir('sbire', rig, at, L, vis, dict(nom='Noyé', arme=[[*(O + a1 * .1)], [*(O + a1 * .7)]], main='J_Bip_R_Hand'), q=84)
def larron():
    v = ouvrir('HairSample_Male'); rig = Rig(v); at = Atlas(1536); p = rig.p; xm = lambda P: np.abs(P[..., 0]); G = '#d8a24a'; yh = p('C_Head')[1]
    vis = tete(rig, v, at, iris=lambda a: rampe(lum(a), (0, '#0a2a2a'), (.2, '#18b8a8'), (.5, '#7fffe8'), (1, '#ffffff')), sourcils='#2f3f55', peau=FROID, cils='#101828', T=384)
    r = coque(piece(rig, v, 'M00_000_00_Face_00_SKIN'), lambda P: np.minimum.reduce([yh + .022 + .25 * np.abs(P[:, 0]) - P[:, 1], P[:, 2] + .035, P[:, 1] - yh + .06]), .008, 8, .008, '#a8283a', lisere=dict(r=.0025, col=G)); L = list(r)
    L.append(chevelure(rig, v, at, lambda l: rampe(l, (0, '#26405a'), (.3, '#4f7f94'), (.6, '#9fd4d4'), (1, '#f0ffff')), 7000, None, T=(192, 384)))
    L.append(corps_peint(rig, v, at, 'M00_001_01_Body_00_SKIN', 512, lambda P, N, c: mixe(mixe(FROID(c), '#efe6d6', (P[..., 1] < 1.44) & (xm(P) < .50)), '#1f4a63', (P[..., 1] < 1.425) & (xm(P) < .50) & (np.mod(P[..., 1], .044) < .017)), garde=lambda P: P[:, 1] > 1.0)); B = piece(rig, v, 'M00_001_01_Body_00_SKIN'); PB = piece(rig, v, 'M00_001_01_Bottoms_01_CLOTH')
    L.append(corps_peint(rig, v, at, 'M00_001_01_Bottoms_01_CLOTH', 384, lambda P, N, c: hexa('#2a2030') * (.6 + 2.6 * lum(c)[..., None]), 'bas')); L.append(piece(rig, v, 'M00_001_01_Shoes_01_CLOTH', col='#241a20', trait=.9))
    for k, nom in enumerate(TUILES):
        t = Toile(512, '#5a1a34'); t.degrade(1.0, 1.48, '#b0a0c8', '#ffffff')
        for s in (1, -1): t.trait([(s * .075, 1.46), (s * .095, 1.25), (s * .09, 1.0)], G, .007) if not k else None; [t.rond(s * .115, y, .008, G) for y in (1.36, 1.28, 1.20, 1.12)] if not k else None; t.trait([(s * .46, 1.3), (s * .46, 1.5)], G, .008)
        if k: t.poly([(-.05, 1.36), (.05, 1.36), (.03, 1.28), (-.03, 1.28)], G); t.rond(0, 1.36, .045, G); t.rond(.018, 1.36, .012, '#5a1a34'); t.rond(-.018, 1.36, .012, '#5a1a34')
        at.pose(nom, t.fin())
    li = dict(r=.0048, col=G); L += coque(B, lambda P: np.minimum.reduce([P[:, 1] - 1.0, 1.475 - P[:, 1], np.where(P[:, 2] > 0, np.abs(P[:, 0]) - .06, 1), .47 - np.abs(P[:, 0])]), lambda P: .017 + .022 * pas(.36, .47, np.abs(P[:, 0])), 8, .012, '#ffffff', lisere=li, tuile='avant')
    def pan(u, w): a = math.pi / 2 + math.pi * .16 + u * math.pi * 1.68; r = .150 + .17 * w ** .9 + .016 * math.sin(a * 7) * w; return (math.cos(a) * r * 1.05, 1.045 - (.52 + .10 * math.sin(a)* -1) * w, math.sin(a) * r * (.86 + .15 * w) + .008)
    tissu(at, 'pans', 384, '#5a1a34', '#a890c0', 1, .6, 12, plus=lambda t: (t.trait([(0, .04), (1, .04)], G, .012), t.trait([(0, .075), (1, .075)], G, .004))); tissu(at, 'dos', 64, '#1d6a70', '#9fc0c0'); L += nappe(rig, 'pan', 'C_Hips', pan, 28, 8, 7, 3, 'pans', 'dos', .01, lisere=li)
    L += ceinture(rig, PB, 1.03, .05, .046, '#2a1a18', lis=dict(r=.004, col=G)); L += gemme(rig, 'C_Hips', np.array([0, 1.03, .155]), .024, '#5ff0d8'); L += ceinture(rig, B, 1.23, .035, .032, '#3a2420', lis=dict(r=.003, col=G), pente=.9)
    for s in (1, -1): L += coque(PB, lambda P: np.minimum.reduce([s * P[:, 0], P[:, 1] - .10, .52 - P[:, 1] + .3 * np.maximum(0, P[:, 2])]), lambda P: .013 + .024 * pas(.40, .52, P[:, 1]), 8, .01, '#3a2420', lisere=li); L += plaque_epaule(rig, ('L' if s > 0 else 'R') + '_UpperArm', p('L_UpperArm') * [s, 1, 1] + [-s * .05, 0, 0], s, .72, '#8a2a40', G, 2, [.3, 0, 0, 0])
    a = np.arange(28) * 2 * math.pi / 28; C_ = np.c_[np.sin(a) * .122, yh + .150 + .016 * np.cos(a), np.cos(a) * .147 - .004]; L.append(tube(C_, poids(rig, 28, 'C_Head'), .019, True, 6, .45, nrm(C_ - [0, yh + .1, 0]), col='#c22f46', trait=.7)); L += ruban(rig, 'cape_g', 'C_Head', np.array([.03, yh + .13, -.135]), .16, .42, .05, 'dos', 'dos', None, -.22, 4, .6); L += ruban(rig, 'cape_d', 'C_Head', np.array([-.02, yh + .13, -.135]), .04, .36, .045, 'dos', 'dos', None, -.24, 4, -.5)
    O, a1, b1, c1 = poing(rig, 'R'); d1 = b1 # pistolet : canon dans l'axe du bras
    E = lambda m, o=O: attache(rig, place(m, o, d1, a1, c1), 'R_Hand'); o2 = O + a1 * .035
    L.append(E(tour([(1e-4, -.05), (.020, -.045), (.022, .02), (.017, .06), (.016, .24), (.024, .27), (.027, .29), (.017, .291), (.012, .20)], 10, col='#7a8c9c', fx=METAL), o2)); L.append(E(tour([(.024, .0), (.0255, .01), (.024, .02)], 10, col=G, fx=METAL, trait=0), o2)); L.append(E(tour([(.0185, .14), (.021, .15), (.0185, .16)], 10, col=G, fx=METAL, trait=0), o2)); q = bezier((-.03, .03), (-.07, .0), (-.055, -.06), (-.075, -.09), n=7); L.append(E(tube(np.c_[q, np.zeros(7)], np.zeros((7, NB), np.float32), [.016, .018, .017, .016, .016, .019, .021], False, 7, .8, col='#4a2a20', trait=.8))); L.append(E(tour([(1e-4, .287), (.014, .288)], 10, col='#5ff0d8', fx=LUEUR, trait=0), o2)); finir('larron', rig, at, L, vis, dict(nom='Pilleur', arme=[[*O], [*(o2 + d1 * .3)]], main='J_Bip_R_Hand'), q=84)
def chapeau(rig, O, r, bord, h, col, ruban_, gal, plume=None, tricorne=False, pointe=0): # couronne et bord relevé
    L = []; n = 40; a = np.arange(n + 1) * 2 * math.pi / n; P, I = [], []
    rg = [(1e-3, h), (r * .72, h * .97), (r * .93, h * .72), (r, 0), (r * 1.05, -.004)] if not pointe else [(1e-3, h), (r * .20, h * .72), (r * .42, h * .45), (r * .72, h * .2), (r, 0), (r * 1.05, -.004)]
    for q, y in rg: k = max(0, y / h) ** 1.6 * pointe if pointe else 0; P += [(math.sin(t) * q + k * .35, y - k * .10, math.cos(t) * q * 1.12 - k) for t in a]
    for t in a:
        lv = (.5 + .5 * math.cos(3 * t)) if tricorne else 0; e = bord * (1 - .40 * (1 - lv) * tricorne); P.append((math.sin(t) * (r + e * .55), .0 + (.055 * (1 - lv) if tricorne else -.004 + .018 * math.sin(t * 3)), math.cos(t) * (r * 1.12 + e * .55)))
    for t in a:
        lv = (.5 + .5 * math.cos(3 * t)) if tricorne else 0; e = bord * (1 - .55 * (1 - lv) * tricorne); P.append((math.sin(t) * (r + e), (.125 * (1 - lv) - .01 * lv) if tricorne else -.02 + .035 * math.sin(t * 3 + 1), math.cos(t) * (r * 1.12 + e)))
    m1 = len(P) // (n + 1)
    for j in range(m1 - 1):
        for i in range(n): q = j * (n + 1) + i; I += [[q, q + n + 1, q + 1], [q + 1, q + n + 1, q + n + 2]]
    P = np.array(P) + O; W = poids(rig, len(P), 'C_Head'); N = normales(P, I); I = np.array(I); L.append(M(P, I, W, N=N, col=col)); L.append(M(P - N * .008, I[:, ::-1], W, N=-N, col=hexa(col) * .45, trait=0)); b = P[-(n + 1):-1]; L.append(tube(b, W[:n], .007, True, 6, .9, col=gal, fx=METAL, trait=.4)); y = .025; L.append(tube(np.array([(math.sin(t) * r * 1.0, y, math.cos(t) * r * 1.12) for t in a[:-1]]) + O, W[:n], .017, True, 6, .4, nrm(np.array([(math.sin(t), 0, math.cos(t)) for t in a[:-1]])), col=ruban_, trait=.3))
    if plume: 
        for k in range(3): q = bezier((r * .8, .03, .0), (r * 1.5, .16 + .04 * k, -.05), (r * 1.6, .22 + .05 * k, -.20 - .03 * k), (r * 1.2, .10 + .05 * k, -.34 - .03 * k), n=12) + O; L.append(tube(q, poids(rig, 12, 'C_Head'), .034 * np.sin(np.linspace(.25, math.pi * .97, 12)) + .001, False, 6, .28, col=plume, trait=.7))
    return L
def cristaux(rig, os, O, n, r, col, graine=2, dirs=None):
    a = np.random.RandomState(graine); L = []
    for i in range(n): d = nrm(np.array(dirs or (0, 1, 0)) + a.randn(3) * .55); u = nrm(np.cross(d, [.3, .2, 1])); L.append(attache(rig, place(facettes(cristal(r * (.6 + .7 * a.rand()), r * (3 + 4 * a.rand()), 5, col=col, fx=[.35, .45, 0, 0])), O + a.randn(3) * r * 1.1, d, u, np.cross(d, u)), os))
    return L
def sorcier():
    v = ouvrir('Darkness_Shibu'); rig = Rig(v); at = Atlas(1536); p = rig.p; xm = lambda P: np.abs(P[..., 0]); G = '#d9b25a'; SEL = '#e8c4ff'; yh = p('C_Head')[1]; T_ = [k for k in v.parts if 'Tops' in k][0]; BO = [k for k in v.parts if 'Body' in k][0]
    vis = tete(rig, v, at, iris=lambda a: rampe(lum(a), (0, '#3a0418'), (.2, '#d01848'), (.5, '#ff7a9a'), (1, '#ffffff')), sourcils='#5a1030', cils='#2a0418', T=384); L = [chevelure(rig, v, at, lambda l: rampe(l, (0, '#4a0828'), (.4, '#a01440'), (.75, '#e02a58'), (1, '#ffb0c4')), 7500, ('#7a2a9a', 1.42, 1.34), T=(192, 384), sauf=('F00_000_Hair_00_HAIR_02',))]
    L.append(corps_peint(rig, v, at, BO, 512, lambda P, N, c: mixe(c, '#241030', P[..., 1] < .80), garde=lambda P: (P[:, 1] > 1.27) | (P[:, 1] < .74)))
    def robe(P, N, c): l = lum(c); a = np.arctan2(P[..., 0], P[..., 2]); y = P[..., 1]; s = rampe(np.clip(l * 1.5, 0, 1), (0, '#1a0a26'), (.35, '#44185e'), (.7, '#8a3aa8'), (1, '#f0c8ff')); s = mixe(s, G, bande(y + .010 * np.abs(np.sin(a * 9)), .668, .006) + bande(y + .010 * np.abs(np.sin(a * 9)), .695, .0025)); return s
    R = corps_peint(rig, v, at, T_, 896, robe, 'robe'); L.append(R); L.append(piece(rig, v, [k for k in v.parts if 'Shoes' in k][0], col='#2a1036'))
    L += chapeau(rig, np.array([0, yh + .165, -.012]), .112, .165, .30, '#2f1244', '#c02a58', G, None, False, .13); L += cristaux(rig, 'C_Head', np.array([.10, yh + .20, .05]), 5, .013, SEL, 4, (.5, 1, .2))
    lis = dict(r=.0045, col=G); L += coque(R, lambda P: np.minimum.reduce([1.345 - P[:, 1], P[:, 1] - 1.235 + .06 * (P[:, 2] < 0) - .05 * pas(.10, 0, np.abs(P[:, 0])) * (P[:, 2] > 0), .185 - np.abs(P[:, 0])]), lambda P: .016 + .03 * pas(.10, .19, np.abs(P[:, 0])), 10, .012, '#3a1650', lisere=lis)
    for s in (1, -1): L += cristaux(rig, ('L' if s > 0 else 'R') + '_UpperArm', p('L_UpperArm') * [s, 1, 1] + [s * .02, .055, 0], 7, .017, SEL, 5 + s, (s * .7, 1, 0))
    zf = R.P[(np.abs(R.P[:, 0]) < .03) & (np.abs(R.P[:, 1] - 1.27) < .02)][:, 2].max(); L += gemme(rig, 'C_UpperChest', np.array([0, 1.275, zf + .035]), .02, '#ff5a8a', G)
    tissu(at, 'loque', 256, '#3a1650', '#c05a90', fort='#7a5aa0', plus=lambda t: t.trait([(0, .06), (1, .06)], G, .02)); tissu(at, 'dos', 64, '#a0244e', '#d0a0c0'); L += loque(rig, 'cape', 'C_UpperChest', 1.30, .15, .98, -.13, 'loque', 'dos', 4, 4, 7, .10, 1.9, fuite=.30)
    rig.ajoute('orbes', 'C_Chest', (0, 1.1, 0), False)
    for i in range(5): b = i * 1.2566; o = np.array([math.cos(b) * .46, 1.10 + .14 * math.sin(b * 2 + 1), math.sin(b) * .46]); L.append(attache(rig, place(facettes(cristal(.026, .11, 5, col='#f0d0ff', fx=[.3, .55, 0, 0])), o, (0, 1, 0), (1, 0, 0), (0, 0, 1)), 'orbes'))
    finir('sorcier', rig, at, L, vis, dict(nom='Sorcière des sels', arme=[[*p('R_Middle1')], [*p('R_Middle1')]], main='J_Bip_R_Hand'), q=84)
def guerrier():
    v = ouvrir('Sakurada_Fumiriya'); h = ouvrir('Sendagaya_Shino'); rig = Rig(v, lambda n: False); at = Atlas(2048); p = rig.p; xm = lambda P: np.abs(P[..., 0]); G = '#e0b04a'; C = '#4ff0d8'; peau = 'M00_001_01_Body_00_SKIN'; yh = p('C_Head')[1]
    dec = p('C_Head') - h.pos[h.os('J_Bip_C_Head')] + [0, .006, 0]
    for i, n in enumerate(h.noms):
        if n.startswith('HairJoint'): rig.ajoute(n, h.noms[h.par[i]], h.pos[i] + dec)
    vis = tete(rig, v, at, iris=lambda a: rampe(lum(a), (0, '#06302e'), (.2, '#18c8b0'), (.5, '#9ffff0'), (1, '#ffffff')), sourcils='#8fa4b4', peau=lambda c: mixe(c, FROID(c), .85), cils='#0e1424'); L = [chevelure(rig, h, at, lambda l: rampe(l, (0, '#5a6a8a'), (.4, '#a8bccc'), (.75, '#e4f0f4'), (1, '#ffffff')), 9000, ('#5fc8c0', 1.62, 1.36), dec, sauf=('F00_000_Hair_00_HAIR_02',))]
    L.append(corps_peint(rig, v, at, peau, 640, lambda P, N, c: mixe(mixe(FROID(c), '#141824', (P[..., 1] < p('C_Neck')[1] - .02).astype(float)), '#2a1c20', (xm(P) > .60) & (P[..., 1] > 1.2)), garde=lambda P: P[:, 1] > 1.1)); B = piece(rig, v, peau); PB = piece(rig, v, 'M00_001_01_Bottoms_01_CLOTH')
    L.append(corps_peint(rig, v, at, 'M00_001_01_Bottoms_01_CLOTH', 512, lambda P, N, c: hexa('#1b2030') * (.55 + 2.6 * lum(c)[..., None]), 'bas', garde=lambda P: P[:, 1] > .3)); L.append(piece(rig, v, 'M00_001_01_Shoes_01_CLOTH', col='#1c1620', trait=.9))
    for k, nom in enumerate(TUILES):
        t = Toile(768, '#123640'); t.degrade(1.1, 1.6, '#a8a0c8', '#ffffff')
        for s in (1, -1):
            if not k: t.trait([(s * .10, 1.60), (s * .125, 1.40), (s * .11, 1.12)], G, .012); [(t.trait([(s * .13, y), (s * .185, y + .012)], G, .010), t.rond(s * .135, y, .011, G)) for y in (1.46, 1.38, 1.30, 1.22, 1.15)]
            t.trait([(s * .52, 1.4), (s * .52, 1.66)], G, .010); t.trait([(s * .495, 1.4), (s * .495, 1.66)], G, .004)
        if k: t.trait([(0, 1.52), (0, 1.26)], G, .016); t.trait([(-.05, 1.47), (.05, 1.47)], G, .014); t.trait([(x, 1.30 + 14 * x * x) for x in np.linspace(-.085, .085, 15)], G, .016); t.rond(0, 1.535, .022, G); t.rond(0, 1.535, .011, '#123640')
        at.pose(nom, t.fin())
    li = dict(r=.0062, col=G); L += coque(B, lambda P: np.minimum.reduce([P[:, 1] - 1.10, 1.60 - P[:, 1], np.where(P[:, 2] > 0, np.abs(P[:, 0]) - .05 - .05 * pas(1.4, 1.62, P[:, 1]), 1), .55 - np.abs(P[:, 0])]), lambda P: .024 + .03 * pas(.40, .55, np.abs(P[:, 0])), 8, .016, '#ffffff', lisere=li, tuile='avant')
    L += coque(B, lambda P: np.minimum.reduce([P[:, 2] - .005, .135 - np.abs(P[:, 0]), 1.53 - P[:, 1] - .2 * np.abs(P[:, 0]), P[:, 1] - 1.24]), .034, 14, .02, '#5f7486', METAL, dict(r=.007, col=G)); z1 = B.P[(np.abs(B.P[:, 0]) < .03) & (np.abs(B.P[:, 1] - 1.42) < .03)][:, 2].max(); L += gemme(rig, 'C_UpperChest', np.array([0, 1.42, z1 + .045]), .034, C, G)
    for s in (1, -1):
        L += plaque_epaule(rig, ('L' if s > 0 else 'R') + '_UpperArm', p('L_UpperArm') * [s, 1, 1] + [-s * .06, .01, 0], s, 1.45 if s > 0 else 1.25, '#4a5f72', G, 3, pointe=.12); L += coque(B, lambda P: np.minimum(s * P[:, 0] - .40, .592 - s * P[:, 0]), lambda P: .034 + .03 * pas(.50, .41, s * P[:, 0]), 6, .012, '#5f7486', METAL, li)
        L += coque(PB, lambda P: np.minimum.reduce([s * P[:, 0] + .002, P[:, 1] - .10, .58 - P[:, 1] + .3 * np.maximum(0, P[:, 2] - .02)]), lambda P: .014 + .034 * pas(.44, .58, P[:, 1]), 10, .012, '#2a1c20', lisere=li); L += coque(PB, lambda P: np.minimum.reduce([s * P[:, 0] + .002, P[:, 1] - .16 - .5 * np.abs(P[:, 0] - s * .05), .62 - P[:, 1] - 1.6 * np.abs(P[:, 0] - s * .055), P[:, 2] + .015]), lambda P: .028 + .03 * pas(.44, .58, P[:, 1]), 10, .012, '#5f7486', METAL, li)
        L += cristaux(rig, ('L' if s > 0 else 'R') + '_UpperArm', p('L_UpperArm') * [s, 1, 1] + [s * .05, .13, -.02], 5, .018, C, 8 + s, (s * .8, 1, -.2))
    L += ceinture(rig, B, 1.165, .07, .05, '#3a2420', lis=dict(r=.005, col=G)); L += gemme(rig, 'C_Hips', np.array([0, 1.165, .172]), .036, C, G)
    def pan(u, w): a = math.pi / 2 + math.pi * .13 + u * math.pi * 1.74; r = .165 + .20 * w ** .9 + .020 * math.sin(a * 7) * w; return (math.cos(a) * r * 1.05, 1.185 - .84 * w - .05 * abs(math.sin(a * 5)) * w, math.sin(a) * r * (.86 + .15 * w) + .012)
    tissu(at, 'pans', 640, '#123640', '#8a88b8', 1, .6, 13, plus=lambda t: (t.trait([(0, .05), (1, .05)], G, .014), t.trait([(0, .085), (1, .085)], G, .005), [t.rond((i + .5) / 13, .14, .013, G) for i in range(13)])); tissu(at, 'dos', 128, '#8a1c34', '#b08ab0'); L += nappe(rig, 'pan', 'C_Hips', pan, 34, 10, 7, 3, 'pans', 'dos', .012, lisere=li)
    tissu(at, 'loque', 384, '#7a1a30', '#5a5a90', fort='#8a6a98', plus=lambda t: (t.trait([(.5, .72), (.5, .34)], G, .03), t.trait([(.40, .64), (.60, .64)], G, .026), t.trait([(.5 + x, .36 + 5 * x * x) for x in np.linspace(-.17, .17, 15)], G, .03), t.rond(.5, .76, .045, G), t.rond(.5, .76, .022, '#7a1a30'))); L += loque(rig, 'cape', 'C_UpperChest', 1.575, .20, 1.28, -.165, 'loque', 'dos', 5, 4, 10, .16, 1.75, fuite=.34)
    a = np.linspace(-2.5, 2.5, 26); D0 = np.c_[np.sin(a) * .135, 1.60 - .03 * pas(0, .1, -np.cos(a) * .1), -np.cos(a) * .105 - .008]; f = fourrure(rig, D0, poids(rig, 26, 'C_UpperChest'), nrm(np.c_[D0[:, 0] * 1.5, np.full(26, .05), D0[:, 2] * 1.5]), 80, .10, .022, '#4a5a70'); L += f + [tube(D0, poids(rig, 26, 'C_UpperChest'), .024, False, 6, col='#3a4a60', trait=0)]
    L += chapeau(rig, np.array([0, yh + .165, -.004]), .120, .165, .125, '#152a36', '#8a1c34', G, '#e8f4f4', True); m = gemme(rig, 'C_Head', np.array([0, yh + .195, .150]), .024, C, G); L += m
    # l'ancre de guerre
    O, a1, b1, c1 = poing(rig, 'R'); E = lambda m: attache(rig, place(m, O, a1, c1, b1), 'R_Hand'); L.append(E(tour([(1e-4, -.42), (.028, -.40), (.030, -.37), (.017, -.35), (.017, .95), (.030, .98), (.034, 1.12), (1e-4, 1.16)], 9, col='#4a5a6a', fx=METAL)))
    for y in np.linspace(-.28, .72, 9): L.append(E(tour([(.0175, y - .012), (.022, y), (.0175, y + .012)], 8, col=G, fx=METAL, trait=0)))
    for s in (1, -1):
        q = bezier((1.06, 0), (1.10, s * .22), (.92, s * .40), (.70, s * .44), n=13); L.append(E(tube(np.c_[q, np.zeros(13)], np.zeros((13, NB), np.float32), np.linspace(.046, .026, 13), False, 8, .55, np.tile([0, 0, 1.], (13, 1)), col='#5f7486', fx=METAL))); L.append(E(tube(np.c_[q[:-1], np.zeros(12)], np.zeros((12, NB), np.float32), np.linspace(.013, .008, 12), False, 6, 2.2, np.tile([0, 0, 1.], (12, 1)), col=C, fx=LUEUR, trait=0)))
        tr = np.array([(.52, s * .47, 0), (.74, s * .34, 0), (.80, s * .53, 0)]); c_ = tr.mean(0); P = np.vstack([tr, c_ + [0, 0, .035], c_ - [0, 0, .035]]); I = [[0, 1, 3], [1, 2, 3], [2, 0, 3], [1, 0, 4], [2, 1, 4], [0, 2, 4]]; L.append(E(facettes(oriente(M(P, I, np.zeros((5, NB), np.float32), col='#9fb4c4', fx=METAL)))))
    q = np.linspace(-.17, .17, 5); L.append(E(tube(np.c_[np.full(5, .80), q, np.zeros(5)], np.zeros((5, NB), np.float32), [.016, .02, .022, .02, .016], False, 7, col=G, fx=METAL))); an = np.arange(14) * 2 * math.pi / 14; L.append(E(tube(np.c_[-.475 + .06 * np.cos(an), .06 * np.sin(an), 0 * an], np.zeros((14, NB), np.float32), .012, True, 6, col=G, fx=METAL, trait=.8)))
    finir('guerrier', rig, at, L, vis, dict(nom='Le Capitaine', arme=[[*(O + a1 * .4)], [*(O + a1 * 1.1)]], main='J_Bip_R_Hand'), q=84)
if __name__ == '__main__':
    for n in sys.argv[3:]: globals()[n]()
