"""Les objets du jeu, rendus un par un sur fond transparent : jetons, anneaux de mise, boutons, panneau, titre. python objets_jeu.py <sortie> [noms...]"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); ICI = os.path.dirname(os.path.abspath(__file__))
A = sys.argv[1:]; OUT = A[0]; VEUT = A[1:]; os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
import matieres as M, nef; from nef import *; from salon import jeton, SUITS
C = sc.collection; r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.threads_mode = 'FIXED'; r.threads = 2; y = sc.cycles; y.samples = 48; y.use_denoising = True; y.max_bounces = 5; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - High Contrast'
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
OBS = lambda: M.matiere('obsidienne'); nef.simple('or_poli', (1, .60, .22), .17, 1); nef.simple('nuitl', (.006, .004, .006), .38, 0, Coat_Weight=.25, Coat_Roughness=.3); ORM = lambda: nef.MATS[('or_poli', False)]; JET = {5: 'rubis', 10: 'saphir', 25: 'emeraude', 100: 'obsidienne', 500: 'violet'}
nef.simple('violet', (.10, .008, .26), .05, 0, Coat_Weight=1., Emission_Color=(.35, .03, .9, 1), Emission_Strength=.10)
def un_jeton(v, nb=True):
    k = JET[v]; m = Mod(); h = .24; pr = [(0, .0), (.95, 0), (1, .035), (1, h - .035), (.95, h), (.80, h), (.77, h - .04), (.66, h - .04), (.63, h), (.60, h), (.57, h - .05), (0, h - .05)]; kk = k if k != 'violet' else 'rubis'; tour(m[kk], pr, kk, 96); m['or_'].tube([(.715 * math.cos(a), .715 * math.sin(a), h - .045) for a in np.linspace(0, 6.2832, 97)], .018, 'or_', 8)
    for i in range(8):
        a0 = 6.2832 * i / 8
        for s_ in (-1, 0, 1): m['dent'].plaque(np.array([(-.075, -.085), (.075, -.085), (.075, .085), (-.075, .085)]), (.875 * math.cos(a0 + s_ * .13), .875 * math.sin(a0 + s_ * .13), h - .012), (-math.sin(a0), math.cos(a0), 0), (math.cos(a0), math.sin(a0), 0), 1., .03, 'dent')
        a1 = a0 + .3927; m['or_'].plaque(enseigne(SUITS[i % 4]), (.875 * math.cos(a1), .875 * math.sin(a1), h - .01), (-math.sin(a1), math.cos(a1), 0), (math.cos(a1), math.sin(a1), 0), .075, .03, 'or_')
    L = met(m)
    if k == 'violet': [o.data.materials.__setitem__(0, nef.MATS[('violet', False)]) for o in L if o.data.materials[0].name.startswith('rubis')]
    if nb: texte(str(v), .62 if v < 100 else .46, .03, ORM(), (0, -.02, h - .04), .012)
    else: m2 = Mod(); m2['or_'].plaque(enseigne('pique'), (0, 0, h - .04), (1, 0, 0), (0, 1, 0), .30, .04, 'or_'); met(m2)
def f_bouton(k, L=3.2, H=1.1, R=.30):
    m = Mod(); dalle(m, 'velours' if k == 'nuitl' else k, L, H, R); cadre_(m, L, H, R); [o.data.materials.__setitem__(0, nef.MATS[('nuitl', False)]) for o in met(m) if k == 'nuitl' and o.data.materials[0].name.startswith('velours')]
F = {}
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
for k in (VEUT or F): F[k]()
