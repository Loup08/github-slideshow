"""Les objets du jeu, rendus un par un sur fond transparent : jetons, anneaux de mise, boutons, panneau, titre. python objets_jeu.py <sortie> [noms...]"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); ICI = os.path.dirname(os.path.abspath(__file__))
A = sys.argv[1:]; OUT = A[0]; VEUT = A[1:]; os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
import matieres as M, nef; from nef import *; from salon import jeton, SUITS
C = sc.collection; r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.threads_mode = 'FIXED'; r.threads = 2; y = sc.cycles; y.samples = 28; y.use_denoising = True; y.max_bounces = 5; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - High Contrast'
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); C.objects.link(cam); sc.camera = cam; cd.type = 'ORTHO'; F_ = bpy.data.fonts.load(os.path.join(ICI, 'cinzel700.ttf')); GARDE = {cam}
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; t = w.node_tree; n = t.nodes; bg = n['Background']; tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); ra = n.new('ShaderNodeValToRGB'); t.links.new(tc.outputs['Generated'], sp.inputs[0]); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; t.links.new(sp.outputs[1], mr.inputs[0]); t.links.new(mr.outputs[0], ra.inputs[0]); t.links.new(ra.outputs[0], bg.inputs[0]); e = ra.color_ramp.elements   # reflets : sol rouge sombre, bande chaude, ciel bleu nuit
e[0].position = 0; e[0].color = (.10, .012, .006, 1); e[1].position = 1; e[1].color = (.05, .10, .16, 1)
for p, c in ((.42, (.03, .012, .008)), (.56, (1.3, .85, .45)), (.66, (.9, .55, .28)), (.72, (.05, .03, .03))): q = e.new(p); q.color = (*c, 1)
def lampe_(p, a, en, col, t_): d = bpy.data.lights.new('l', 'AREA'); d.energy = en; d.color = col; d.size = t_; o = bpy.data.objects.new('l', d); C.objects.link(o); o.location = p; o.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); GARDE.add(o)
lampe_((-3, 3.5, 5), (0, 0, 0), 420, (1, .84, .62), 1.6); lampe_((3.5, 1.5, 3), (0, 0, 0), 160, (.40, .66, 1), 1.4); lampe_((-1, -4, 2.2), (0, 0, 0), 120, (1, .22, .10), 1.4)
def vide_(): [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o not in GARDE]
def rendu(nom, L, H, larg, inc=0., cy=0.):   # larg : largeur vue ; inc : inclinaison de la caméra
    r.resolution_x, r.resolution_y = L, H; cd.ortho_scale = larg * max(1, H / L); a = math.radians(inc); cam.location = (0, cy - 20 * math.sin(a), 20 * math.cos(a)); cam.rotation_euler = (a, 0, 0); r.filepath = os.path.join(OUT, nom + '.png'); bpy.ops.render.render(write_still=True); vide_(); print(nom, flush=True)
def met(m, nom='o', **k): return [(lambda o: ([setattr(o, a, b) for a, b in k.items()], o)[1])(pose(me, nom)) for me in m.finir(nom)]
def texte(s, ta, ep, mat_, p=(0, 0, 0), biseau=.02, esp=1.): c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = F_; c.size = ta; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = ep; c.bevel_depth = biseau; c.bevel_resolution = 4; c.space_character = esp; c.materials.append(mat_); o = bpy.data.objects.new('t', c); C.objects.link(o); o.location = p; return o
def rond(L, H, R, n=16):   # contour d'un rectangle arrondi, sens direct
    P = []
    for cx, cy, a0 in ((L / 2 - R, H / 2 - R, 0), (-L / 2 + R, H / 2 - R, 90), (-L / 2 + R, -H / 2 + R, 180), (L / 2 - R, -H / 2 + R, 270)): P += [(cx + R * math.cos(math.radians(a0 + 90 * i / n)), cy + R * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return np.array(P)
def dalle(m, k, L, H, R, bombe=.10, z=0.):   # plaque bombée
    B = rond(L, H, R); K = np.linspace(1, 0.002, 14); V = np.concatenate([np.c_[B * [1 - (1 - q) * 1, 1 - (1 - q) * 1], np.full(len(B), z + bombe * (1 - q ** 3))] for q in K]); m[k].add(V, grid(len(K), len(B)), k if k in ('or_', 'obsidienne', 'rubis') else 'velours')
def cadre_(m, L, H, R, ep=.075, perles=True):
    B = np.r_[rond(L, H, R), rond(L, H, R)[:1]]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; q = np.linspace(0, d[-1], 420); X = np.c_[np.interp(q, d, B[:, 0]), np.interp(q, d, B[:, 1]), np.full(420, .05)]; m['or_'].tube(X, ep, 'or_', 14, strie=.16, ns=5, tw=max(20, int(d[-1] * 9)))
    k = 1 - 2.6 * ep / H; B2 = np.r_[rond(L - 4.4 * ep, H - 4.4 * ep, max(.02, R - 2.2 * ep)), rond(L - 4.4 * ep, H - 4.4 * ep, max(.02, R - 2.2 * ep))[:1]]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B2, axis=0), axis=1))]; q = np.linspace(0, d[-1], 300); m['or_'].tube(np.c_[np.interp(q, d, B2[:, 0]), np.interp(q, d, B2[:, 1]), np.full(300, .06)], ep * .28, 'or_', 8)
OBS = lambda: M.matiere('obsidienne'); nef.simple('or_poli', (1, .60, .22), .17, 1); nef.simple('nuitl', (.006, .004, .006), .38, 0, Coat_Weight=.25, Coat_Roughness=.3); ORM = lambda: nef.MATS[('or_poli', False)]; JET = {1: 'acier', 5: 'rubis', 10: 'saphir', 25: 'emeraude', 100: 'obsidienne', 500: 'violet'}
nef.simple('violet', (.10, .008, .26), .05, 0, Coat_Weight=1., Emission_Color=(.35, .03, .9, 1), Emission_Strength=.10)
def un_jeton(v, nb=True):
    k = JET[v]; m = Mod(); h = .24; pr = [(0, .0), (.95, 0), (1, .035), (1, h - .035), (.95, h), (.80, h), (.77, h - .04), (.66, h - .04), (.63, h), (.60, h), (.57, h - .05), (0, h - .05)]; kk = k if k not in ('violet', 'acier') else 'rubis'; tour(m[kk], pr, kk, 96); m['or_'].tube([(.715 * math.cos(a), .715 * math.sin(a), h - .045) for a in np.linspace(0, 6.2832, 97)], .018, 'or_', 8)
    for i in range(8):
        a0 = 6.2832 * i / 8
        for s_ in (-1, 0, 1): m['dent'].plaque(np.array([(-.075, -.085), (.075, -.085), (.075, .085), (-.075, .085)]), (.875 * math.cos(a0 + s_ * .13), .875 * math.sin(a0 + s_ * .13), h - .012), (-math.sin(a0), math.cos(a0), 0), (math.cos(a0), math.sin(a0), 0), 1., .03, 'dent')
        a1 = a0 + .3927; m['or_'].plaque(enseigne(SUITS[i % 4]), (.875 * math.cos(a1), .875 * math.sin(a1), h - .01), (-math.sin(a1), math.cos(a1), 0), (math.cos(a1), math.sin(a1), 0), .075, .03, 'or_')
    L = met(m)
    if k in ('violet', 'acier'): [o.data.materials.__setitem__(0, nef.MATS[(k, False)]) for o in L if o.data.materials[0].name.startswith('rubis')]
    if nb: texte(str(v), .62 if v < 100 else .46, .03, ORM(), (0, -.02, h - .04), .012)
    else: m2 = Mod(); m2['or_'].plaque(enseigne('pique'), (0, 0, h - .04), (1, 0, 0), (0, 1, 0), .30, .04, 'or_'); met(m2)
def f_bouton(k, L=3.2, H=1.1, R=.30):
    m = Mod(); dalle(m, 'velours' if k == 'nuitl' else k, L, H, R); cadre_(m, L, H, R); [o.data.materials.__setitem__(0, nef.MATS[('nuitl', False)]) for o in met(m) if k == 'nuitl' and o.data.materials[0].name.startswith('velours')]
F = {}
nef.simple('acier', (.30, .34, .40), .22, .6, Coat_Weight=.6)
for v in JET: F[f'jeton{v}'] = lambda v=v: (un_jeton(v), rendu(f'jeton{v}', 208, 208, 2.12, 14, .06)); F[f'mise{v}'] = lambda v=v: (un_jeton(v, False), rendu(f'mise{v}', 144, 144, 2.14, 30, .06))
def anneau():
    m = Mod()
    for R, r_, s_ in ((1., .045, 1), (.88, .014, 0)): m['or_'].tube([(R * math.cos(a), R * math.sin(a), .03) for a in np.linspace(0, 6.2832, 240)], r_, 'or_', 12, strie=.16 * s_, ns=5, tw=60 * s_)
    for i, s_ in enumerate(SUITS): a = math.pi / 4 + i * math.pi / 2; m['or_'].plaque(enseigne(s_), (1. * math.cos(a), 1. * math.sin(a), .05), (1, 0, 0), (0, 1, 0), .15, .05, 'or_')
    met(m); rendu('anneau', 360, 360, 2.4)
F['anneau'] = anneau
for n_, k in (('or', 'or_'), ('velours', 'velours'), ('nuit', 'nuitl')): F['bouton-' + n_] = lambda n_=n_, k=k: (f_bouton(k), rendu('bouton-' + n_, 680, 260, 3.42))
F['panneau'] = lambda: (f_bouton('nuitl', 4.6, 2.8, .34), rendu('panneau', 960, 600, 4.86))
F['titre'] = lambda: (texte('BLACKJACK', 1., .10, ORM(), biseau=.016, esp=1.06), rendu('titre', 1160, 200, 6.95))
def losange():
    m = Mod(); m['rubis'].plaque(np.array([(0, -1), (.72, 0), (0, 1), (-.72, 0)]), (0, 0, .06), (1, 0, 0), (0, 1, 0), .62, .25, 'rubis'); q = np.array([(0, -1), (.72, 0), (0, 1), (-.72, 0), (0, -1)]) * .80; [m['or_'].tube([(*a, .05), (*b, .05)], .07, 'or_', 12, strie=.15, ns=5, tw=8) for a, b in zip(q, q[1:])]; [m['or_'].perle((*p, .07), .11, 'or_', 14) for p in q[:4]]; met(m); rendu('losange', 160, 200, 1.7)
F['losange'] = losange
# ---------- le casino : roue, cuvette, symboles, panneaux
nef.simple('acier', (.30, .34, .40), .22, .6, Coat_Weight=.6); nef.simple('rouge_l', (.42, .006, .012), .16, 0, Coat_Weight=1.); nef.simple('noir_l', (.006, .006, .008), .16, 0, Coat_Weight=1.); nef.simple('vert_l', (.004, .20, .07), .16, 0, Coat_Weight=1.); nef.simple('ivoire_l', (.80, .74, .62), .3); nef.simple('jaune_l', (.80, .50, .02), .22, 0, Coat_Weight=.8, Subsurface_Weight=.2); nef.simple('orange_l', (.85, .22, .01), .34, 0, Coat_Weight=.5, Subsurface_Weight=.2); nef.simple('raisin_l', (.16, .012, .28), .16, 0, Coat_Weight=1.); nef.simple('feuille_l', (.03, .22, .02), .3, 0, Coat_Weight=.5); nef.simple('tige_l', (.10, .06, .015), .5); nef.simple('feutre_l', (.006, .16, .085), .92, 0, Sheen_Weight=.5, Sheen_Roughness=.4)
def f_bois(b): q = b.p((.16, .045, .014), .20, Coat_Weight=.9, Coat_Roughness=.06); b.l(b.rampe(b.bruit(2.2, 8), [(.3, (.035, .008, .003)), (.55, (.15, .040, .012)), (.8, (.27, .085, .026))]), q.inputs['Base Color']); b.out(q)
nef.mat('bois_l', f_bois)
def corps(mt, f): m = Mod(); f(m['velours']); L = met(m); [o.data.materials.__setitem__(0, nef.MATS[(mt, False)]) for o in L]; return L
V_ = 'velours'
def secteur(S, r0, r1, a0, a1, z0, z1, n=10): q = np.radians(np.linspace(a0, a1, n)); S.add(np.concatenate([np.stack([r * np.sin(q), r * np.cos(q), 0 * q + z], 1) for r, z in ((r1, z1), (r0, z0))]), grid(2, n, False), V_)
P_ = lambda r, a, z=0: (r * math.sin(math.radians(a)), r * math.cos(math.radians(a)), z)
def chiffre(t, r, a, ta, z, mt='ivoire_l', droit=False): o = texte(str(t), ta, .008, nef.MATS[(mt, False)], P_(r, a, z), .004); o.rotation_euler = (0, 0, 0 if droit else -math.radians(a)); return o
ORDRE_ = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]; ROUGES = {1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36}
def roue_fixe():
    corps('bois_l', lambda S: tour(S, [(1.735, -.10), (1.80, -.02), (1.90, .06), (1.94, .16), (1.985, .17), (1.995, .10), (1.995, -.1)], V_, 160)); m = Mod()
    for R, e in ((1.945, .018), (1.735, .016)): m['or_'].tube([P_(R, a, .175 if R > 1.9 else -.06) for a in np.linspace(0, 360, 181)], e, 'or_', 10, strie=.12, ns=5, tw=70)
    for k in range(8): a = k * 45 + 22.5; m['or_'].plaque(np.array([(0, -1), (.5, 0), (0, 1), (-.5, 0)]), P_(1.84, a, .08), P_(1, a + 90), P_(1, a), .075, .05, 'or_')
    met(m); rendu('roue-fixe', 900, 900, 4.0)
def roue_tourne():
    sg = 360 / 37; fam = {}; [fam.setdefault('vert_l' if n == 0 else 'rouge_l' if n in ROUGES else 'noir_l', []).append(i) for i, n in enumerate(ORDRE_)]
    for mt, I_ in fam.items(): corps(mt, lambda S: [(secteur(S, 1.44, 1.72, i * sg - sg / 2, i * sg + sg / 2, .04, .10), secteur(S, 1.16, 1.435, i * sg - sg / 2, i * sg + sg / 2, -.13, -.10), secteur(S, 1.435, 1.44, i * sg - sg / 2, i * sg + sg / 2, -.10, .04)) for i in I_])
    [chiffre(n, 1.58, i * sg, .165, .075) for i, n in enumerate(ORDRE_)]; m = Mod()
    for i in range(37): a = (i + .5) * sg; m['or_'].tube([P_(1.16, a, -.02), P_(1.43, a, .045), P_(1.72, a, .108)], .010, 'or_', 8)
    for R, z, e in ((1.72, .10, .020), (1.44, .045, .012), (1.165, .0, .026)): m['or_'].tube([P_(R, a, z) for a in np.linspace(0, 360, 181)], e, 'or_', 10, **(dict(strie=.12, ns=5, tw=60) if e > .015 else {}))
    corps('bois_l', lambda S: tour(S, [(1.16, .0), (1.0, .06), (.7, .14), (.45, .26), (.30, .34), (.01, .36)], V_, 128)); m['or_'].tube([P_(.70, a, .15) for a in np.linspace(0, 360, 121)], .012, 'or_', 8)
    tour(m['or_'], [(.26, .34), (.24, .42), (.14, .48), (.12, .62), (.17, .68), (.15, .78), (.06, .84), (.01, .86)], 'or_', 48)
    for a in (0, 90, 180, 270): m['or_'].tube([P_(.12, a, .62), P_(.34, a, .60), P_(.52, a, .56)], np.array([.030, .024, .030]), 'or_', 12); m['or_'].perle(P_(.55, a, .56), .062, 'or_', 18)
    met(m); rendu('roue-tourne', 900, 900, 4.0)
CUV = None
def cuvette():
    import re; J_ = open(os.path.join(ICI, '../../../../blackjack/casino.js')).read(); D_ = [int(x) for x in re.search(r'DISH=\[([\d,]+)\]', J_)[1].split(',')]; N_ = {int(x) for x in re.search(r'BNO=new Set\(\[([\d,]+)\]', J_)[1].split(',')} if 'BNO=new Set' in J_ else {1, 3, 6, 8}
    corps('bois_l', lambda S: tour(S, [(1.80, .0), (1.86, .14), (1.93, .20), (1.985, .17), (1.995, .0)], V_, 160)); m = Mod(); m['or_'].tube([P_(1.85, a, .15) for a in np.linspace(0, 360, 181)], .018, 'or_', 10, strie=.12, ns=5, tw=70)
    corps('feutre_l', lambda S: tour(S, [(1.85, .12), (1.74, .0), (1.5, -.06), (1.28, -.08), (.95, -.02), (.90, .0)], V_, 160))
    for i, n in enumerate(D_):
        a = i * 20; k = 'jaune_l' if n == 5 else 'noir_l' if n in N_ else 'rouge_l'; x = P_(1.58, a, -.03); corps(k, lambda S: S.perle(x, .125, V_, 24, (1, 1, .35))); m['or_'].tube([(x[0] + .125 * math.cos(q), x[1] + .125 * math.sin(q), .0) for q in np.linspace(0, 6.2832, 49)], .010, 'or_', 8); chiffre(n, 1.58, a, .17, .025, 'noir_l' if n == 5 else 'ivoire_l', True)
        y_ = P_(1.28, a, -.045); corps('noir_l', lambda S: S.perle(y_, .135, V_, 24, (1, 1, .12))); m['or_'].tube([(y_[0] + .145 * math.cos(q), y_[1] + .145 * math.sin(q), -.02) for q in np.linspace(0, 6.2832, 49)], .014, 'or_', 8)
    tour(m['or_'], [(.92, -.02), (.90, .06), (.80, .14), (.62, .20), (.58, .17), (.54, .20), (.30, .27), (.01, .28)], 'or_', 96); m['rubis'].plaque(enseigne('coeur'), (0, 0, .29), (1, 0, 0), (0, 1, 0), .20, .08, 'rubis'); met(m); rendu('cuvette', 900, 900, 4.0)
F['roue-fixe'] = roue_fixe; F['roue-tourne'] = roue_tourne; F['cuvette'] = cuvette
def feuille(S, p, d, L, l): d = np.asarray(d, float) / np.linalg.norm(d); t = np.linspace(0, 1, 16); P = np.asarray(p) + L * t[:, None] * d + np.c_[0 * t, 0 * t, .12 * np.sin(np.pi * t)]; S.tube(P, l * np.sin(np.pi * t ** .8) + .004, V_, 14, flat=.18, side=(-d[1], d[0], 0))
def s_cerise():
    corps('rouge_l', lambda S: [S.perle(p, .40, V_, 40, (1, .95, .95)) for p in ((-.40, -.42, 0), (.42, -.50, .05))]); corps('tige_l', lambda S: [S.tube([p, q, (.12, .72, .1)], .035, V_, 10) for p, q in (((-.40, -.10, .1), (-.25, .35, .15)), ((.42, -.18, .12), (.38, .30, .15)))]); corps('feuille_l', lambda S: (feuille(S, (.12, .72, .1), (.9, .10, 0), .75, .20)))
def s_citron(): L = corps('jaune_l', lambda S: S.perle((0, 0, 0), .60, V_, 48, (1.22, .95, .9))); corps('jaune_l', lambda S: S.perle((.70, 0, 0), .14, V_, 20)); corps('feuille_l', lambda S: feuille(S, (-.66, .10, .1), (-.2, .9, 0), .62, .20))
def s_orange(): corps('orange_l', lambda S: S.perle((0, -.10, 0), .72, V_, 56)); corps('feuille_l', lambda S: (feuille(S, (.0, .55, .2), (.8, .35, 0), .62, .19), feuille(S, (.0, .55, .2), (-.7, .45, 0), .45, .15))); corps('tige_l', lambda S: S.tube([(0, .5, .2), (.03, .78, .2)], .045, V_, 10))
def s_raisin(): corps('raisin_l', lambda S: [S.perle((x, y_, z), .235, V_, 24) for x, y_, z in [(-.45, .32, 0), (0, .36, .06), (.45, .32, 0), (-.24, .0, .12), (.24, .0, .12), (-.40, -.02, -.1), (.42, -.02, -.1), (0, -.30, .10), (-.22, -.34, -.05), (.24, -.34, -.05), (0, -.66, 0)]]); corps('feuille_l', lambda S: feuille(S, (0, .62, .1), (.8, .25, 0), .62, .22)); corps('tige_l', lambda S: S.tube([(0, .4, .1), (0, .88, .1)], .045, V_, 10))
def s_cloche(): m = Mod(); S = m['or_']; n0 = len(S.V); tour(S, [(.72, -.50), (.70, -.40), (.52, -.20), (.44, .15), (.36, .42), (.20, .58), (.01, .62)], 'or_', 64); tour(S, [(.74, -.56), (.76, -.50), (.72, -.46)], 'or_', 64); S.perle((0, 0, -.62), .15, 'or_', 20); S.perle((0, 0, .72), .11, 'or_', 18); L = met(m); [setattr(o, 'rotation_euler', (math.radians(-80), 0, 0)) for o in L]
def s_etoile():
    q = np.array([(r_ * math.sin(a), r_ * math.cos(a)) for i in range(5) for a, r_ in ((math.radians(72 * i), .95), (math.radians(72 * i + 36), .42))]); V = np.r_[np.c_[q, 0 * q[:, 0]], [[0, 0, .34]]]; me = bpy.data.meshes.new('e'); me.from_pydata(V.tolist(), [], [(10, (i + 1) % 10, i) for i in range(10)]); me.materials.append(ORM()); pose(me, 'e'); m = Mod(); K = np.r_[q, q[:1]]; [m['or_'].tube([(*a, 0), (*b, 0)], .045, 'or_', 10) for a, b in zip(K, K[1:])]; [m['or_'].perle((*p, 0), .05, 'or_', 12) for p in q]; met(m)
def s_sept(): texte('7', 2.35, .16, nef.MATS[('rouge_l', False)], (0, .0, 0), .05); texte('7', 2.35, .10, ORM(), (0, .0, -.02), .105)
def s_diamant():   # brillant vu de trois quarts, facettes franches
    n = 12; R = lambda r_, z, d=0.: [(r_ * math.cos((i + d) * 2 * math.pi / n), r_ * math.sin((i + d) * 2 * math.pi / n), z) for i in range(n)]; V = R(.52, .42) + R(.80, .24, .5) + R(.98, .0) + R(.55, -.46, .5) + [(0, 0, -.98)]; w = lambda i: (i + 1) % n; T, A, G_, B = 0, n, 2 * n, 3 * n
    Fc = [tuple(range(n))]
    for i in range(n): Fc += [(T + i, A + i, T + w(i)), (A + i, T + w(i), A + w(i)), (A + i, G_ + w(i), A + w(i)), (G_ + i, G_ + w(i), A + i), (G_ + i, B + i, G_ + w(i)), (B + i, G_ + w(i), B + w(i)), (B + i, B + w(i), 4 * n)]
    import bmesh; me = bpy.data.meshes.new('d'); me.from_pydata(V, [], Fc); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); K = [('dia0', (.10, .42, .85), .10), ('dia1', (.30, .72, 1), .30), ('dia2', (.75, .93, 1), .55), ('dia3', (.02, .16, .50), .05)]
    for k, c, e_ in K: nef.simple(k, c, .03, .55, Coat_Weight=1., Emission_Color=(*c, 1), Emission_Strength=e_); me.materials.append(nef.MATS[(k, False)])
    rg = np.random.default_rng(5)
    for q in me.polygons: q.material_index = int(rg.integers(0, 4)) if q.index else 1
    o = pose(me, 'd'); o.rotation_euler = (math.radians(-68), 0, math.radians(8)); o.location = (0, .20, 0)
for i, f_ in enumerate((s_cerise, s_citron, s_orange, s_raisin, s_cloche, s_etoile, s_sept, s_diamant)): F[f'sym{i}'] = lambda f_=f_, i=i: (f_(), rendu(f'sym{i}', 220, 220, 2.15))
def f_panneau(k, nom): m = Mod(); dalle(m, 'velours', 4.6, 2.8, .34, .03); cadre_(m, 4.6, 2.8, .34); [o.data.materials.__setitem__(0, nef.MATS[(k, False)]) for o in met(m) if o.data.materials[0].name.startswith('velours')]; rendu(nom, 960, 600, 4.86)
nef.simple('rouge_v', (.085, .004, .008), .7, 0, Sheen_Weight=.4, Sheen_Roughness=.4); F['panneau-vert'] = lambda: f_panneau('feutre_l', 'panneau-vert'); F['panneau-rouge'] = lambda: f_panneau('rouge_v', 'panneau-rouge')
def rond_(): m = Mod(); corps('rouge_l', lambda S: tour(S, [(.86, .0), (.84, .14), (.70, .24), (.40, .31), (.01, .33)], V_, 96)); m['or_'].tube([P_(.93, a, .06) for a in np.linspace(0, 360, 121)], .085, 'or_', 14, strie=.14, ns=5, tw=50); met(m); rendu('bouton-rond', 300, 300, 2.1)
F['bouton-rond'] = rond_
def billard():   # la table vue de dessus, aux mesures exactes de blackjack/billard.js (1 unité = 10 cm)
    import re; J_ = open(os.path.join(ICI, '../../../../blackjack/billard.js')).read(); g_ = lambda n: float(re.search(r'[ ,]' + n + r'=(-?[\d.]+)', J_)[1]); L_, W_, FR, CW, CM, SM = [g_(n) * 10 for n in ('L', 'W', 'FR', 'CW', 'CM', 'SM')]; X0, Y0 = L_ / 2, W_ / 2; c = lambda x, y_, z=0.: (x - X0, y_ - Y0, z)
    PO = [(-.13, -.13, .62), (X0, -.26, .56), (L_ + .13, -.13, .62), (-.13, W_ + .13, .62), (X0, W_ + .26, .56), (L_ + .13, W_ + .13, .62)]; m = Mod()
    def plan_(S, x0, y0, x1, y1, z): S.add(np.array([c(x0, y0, z), c(x1, y0, z), c(x1, y1, z), c(x0, y1, z)]), np.array([[0, 1, 2, 3]]), V_)
    corps('feutre_l', lambda S: plan_(S, -CW - .05, -CW - .05, L_ + CW + .05, W_ + CW + .05, 0))
    Lo, Ho = L_ + 2 * FR, W_ + 2 * FR; Li, Hi = L_ + 2 * CW, W_ + 2 * CW   # cadre de bois bombé, percé du tapis
    def bois(S):
        P0, P1 = rond(Lo - .02, Ho - .02, .5, 20), rond(Li, Hi, .06, 20); R_ = [np.c_[P1 * (1 - t) + P0 * t, np.full(len(P0), h)] for t, h in ((0, 0), (0, .30), (.08, .36), (.5, .39), (.9, .34), (1, .20), (1, 0))]; S.add(np.concatenate(R_), grid(len(R_), len(P0)), V_)
    corps('bois_l', bois)
    for LL, HH, rr, e, z in ((Lo - .10, Ho - .10, .46, .045, .30), (Li + .14, Hi + .14, .1, .016, .37)): B = np.r_[rond(LL, HH, rr), rond(LL, HH, rr)[:1]]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; q = np.linspace(0, d[-1], 900); m['or_'].tube(np.c_[np.interp(q, d, B[:, 0]), np.interp(q, d, B[:, 1]), np.full(900, z)], e, 'or_', 12, **(dict(strie=.14, ns=5, tw=260) if e > .03 else {}))
    def bande(p):   # bandes : nez en haut, pente vers le bois
        def f(S): a, b, d_, e_ = [np.array(c(*q)) for q in p]; h = np.array([0, 0, .30]); k_ = .22; V = np.array([a, b, a + h * .7, b + h * .7, a + (e_ - a) * k_ + h, b + (d_ - b) * k_ + h, e_ + h * 1.1, d_ + h * 1.1]); S.add(V, np.array([[0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 7, 6]]), V_); S.add(V[[0, 2, 4, 6]], np.array([[0, 1, 2, 3]]), V_); S.add(V[[1, 3, 5, 7]], np.array([[3, 2, 1, 0]]), V_)
        corps('feutre_l', f)
    for y_ in (0, W_): o = 1 if y_ else -1; bande([(CM, y_), (X0 - SM, y_), (X0 - SM + .3, y_ + o * CW), (CM - CW * .95, y_ + o * CW)]); bande([(X0 + SM, y_), (L_ - CM, y_), (L_ - CM + CW * .95, y_ + o * CW), (X0 + SM - .3, y_ + o * CW)])
    for x in (0, L_): o = 1 if x else -1; bande([(x, CM), (x, W_ - CM), (x + o * CW, W_ - CM + CW * .95), (x + o * CW, CM - CW * .95)])
    trou = simple('trou', (.0, .0, .0), 1.)
    for x, y_, v in PO: q = np.linspace(0, 6.2832, 65); corps('trou', lambda S: S.add(np.r_[[c(x, y_, .425)], [c(x + v * math.cos(t), y_ + v * math.sin(t), .425) for t in q[:-1]]], np.array([[0, 1 + i, 1 + (i + 1) % 64, 1 + (i + 1) % 64] for i in range(64)]), V_)); m['or_'].tube([c(x + (v + .035) * math.cos(t), y_ + (v + .035) * math.sin(t), .44) for t in q], .055, 'or_', 14, strie=.14, ns=5, tw=26)
    md = CW + (FR - CW) / 2; lz = np.array([(0, -1), (.62, 0), (0, 1), (-.62, 0)])
    for x, y_ in [(k * L_ / 8, s_) for k in range(1, 8) if k != 4 for s_ in (-md, W_ + md)] + [(s_, k * W_ / 4) for k in (1, 2, 3) for s_ in (-md, L_ + md)]: m['or_'].plaque(lz, c(x, y_, .395), (1, 0, 0), (0, 1, 0), .125, .03, 'or_'); m['dent'].plaque(lz, c(x, y_, .43), (1, 0, 0), (0, 1, 0), .075, .03, 'dent')
    for o in list(GARDE):
        if o.type == 'LIGHT': GARDE.discard(o); bpy.data.objects.remove(o)
    lampe_((0, 0, 9), (0, 0, 0), 1500, (1, .86, .66), 5.); lampe_((-15, 9, 10), (0, 0, 0), 520, (1, .72, .45), 4.); lampe_((15, 9, 10), (0, 0, 0), 320, (.55, .72, 1), 4.)
    met(m); rendu('billard', 1440, round(1440 * Ho / Lo), Lo)
F['billard'] = billard
for k in (VEUT or F): F[k]()
