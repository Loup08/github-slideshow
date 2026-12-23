"""Le film : la visite du casino caché, puis le jeu final face à la géante. python film.py <sculptures> <assets> <jeu> <sortie> --plan nom --images 0,10 | --de a --a b --pas n [--part k/n] [--taille L,H] [--spp n] [--fils n] [--argile]
Sculptures (joueurs.py, croupiere.py, leviathan.py) : roi, dame, valet, joker, hotesse, geante, lev."""
import bpy, sys, os, math, json, base64, time, numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
SCU, AS, JEU, OUT = A[:4]; os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; T0 = time.time()
import matieres as M; M.ARGILE[0] = '--argile' in A; ARG = M.ARGILE[0]
import nef; from nef import *; from pose_lev import Lev, rot
TEX = os.path.join(AS, 'tex'); G = lambda p: Vector((p[0], -p[2], p[1])); FPS = 24
ease = lambda x: x * x * (3 - 2 * x); lerp = lambda a, b, t: np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t
batir(); print('nef', round(time.time() - T0, 1), flush=True)
# ---------- cartes
import perso; from perso import Vivant, FLEX, mele, nz; from salon import *; ME = {}; MPL = {}
def pcarte(n, plate=False):
    D_ = MPL if plate else ME
    if n not in D_: D_[n] = M.carte(n, TEX, courbe=.022) if plate else M.carte(n, TEX); (D_[n].materials.clear(), D_[n].materials.append(M.matiere('or_'))) if ARG else None
    return D_[n]
def base(x, y, z, p, s): m = Matrix.Identity(4); [[m[i].__setitem__(j, q[i] * s) for j, q in enumerate((x, y, z))] and m[i].__setitem__(3, p[i]) for i in range(3)]; return m
# ---------- les personnages vivants. Repère du corps : x à leur gauche, y en haut, z devant
FICH = dict(geante='geante.npz'); ACT = {}; BRAS, IM, ZB = {}, [None, 0], {}; import collision   # BRAS : gestes corrigés par collision.py, (plan, personnage, main) -> une ligne par image
if os.path.exists(BF := os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bras.npz')): BRAS.update({tuple(k.split('/')): v for k, v in np.load(BF).items()})
def levee(nom, c): b = BRAS.get((IM[0], nom, c)); return 0. if b is None else float(b[min(IM[1], len(b) - 1), 2])
class Act:
    def __init__(s, nom, ech=.1):
        s.nom = nom
        s.V = Vivant(os.path.join(SCU, FICH.get(nom, nom + '.npz'))); d = s.V.d; s.ech = ech; s.sol = float(d['v'][:, 1].min()); s.R = bpy.data.objects.new('r_' + nom, None); sc.collection.objects.link(s.R); s.R.scale = (ech,) * 3; me = maillage(nom, d['v'], d['f'], dict(dore=d['g'], teinte=d['c']), d['m'], d['uv']); M.habille(me); s.o = pose(me, nom); s.o.parent = s.R; s.cle = None; s.ang = 0.; print(nom, round(time.time() - T0, 1), flush=True)
        if nom == 'geante':
            for q, n in zip(d['extra'], d['noms']): k = bpy.data.objects.new('col', pcarte(str(n))); sc.collection.objects.link(k); k.parent = s.R; k.matrix_local = base(G(q[3:6]), G(q[6:9]), G(q[9:12]), G(q[:3]), q[12])
    def place(s, x, y, z=0., ang=0., brut=False): s.R.location = (x, y, z if brut else z - s.sol * s.ech); s.ang = ang; s.R.rotation_euler = (0, 0, ang); return s
    def dl(s, d): c, q = math.cos(s.ang), math.sin(s.ang); d = np.asarray(d, float); return np.array([c * d[0] + q * d[1], d[2], q * d[0] - c * d[1]])   # direction du monde -> corps
    def loc(s, p): return s.dl(np.asarray(p, float) - np.array(s.R.location)) / s.ech
    def mon(s, p): p = np.asarray(p, float) * s.ech; c, q = math.cos(s.ang), math.sin(s.ang); return np.array(s.R.location) + [c * p[0] + q * p[2], q * p[0] - c * p[2], p[1]]
    def joue(s, cle=None, **k):
        if cle is not None and cle == s.cle: return s
        s.cle = cle; k0 = k; k = {**k, 'mains': {c: collision.corrige(s.V, c, m, BRAS[IM[0], s.nom, c][min(IM[1], len(BRAS[IM[0], s.nom, c]) - 1)]) if (IM[0], s.nom, c) in BRAS else m for c, m in k.get('mains', {}).items()}}; s.zone_bras(k0, k) if '--bras' in A else None; v = s.V.pose(**k); s.o.data.vertices.foreach_set('co', np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).astype('f4').ravel()); s.o.data.update(); return s
    def zone_bras(s, k0, k):   # points touchés par la correction : bras avant et après, cartes tenues, ombres sur le tapis
        cs = [c for c in 'LR' if (IM[0], s.nom, c) in BRAS]
        if not cs: return
        B = collision.bras(SCU, s.nom); ZB[s.nom] = []
        for q in (k0, k):
            p = B.pts(q); p = p[np.isin(B.C, cs)][::3]; m = B.K[np.isin(B.C, cs)][::3] == 'main'; e = np.concatenate([p] + [p[m] + d for d in ([0, 0, 1.3], [.7, 0, .6], [-.7, 0, .6])]); o = e.copy(); o[:, 1] = np.minimum(o[:, 1], TY); ZB[s.nom] += [s.mon(x) for x in np.concatenate([e, o])]
    def serrer(s, c, p, z, y, flex='prise', av=0.):   # poing fermé autour d'un barreau passant par p
        G_ = s.V.doigts(c, flex); q = lambda k, j: (G_[f'd{k}{j}.{c}'] @ np.r_[s.V.jo[f'd{k}{j}.{c}'], 1])[:3]; t = np.mean([q(2, 2), q(4, 2), q(3, 3), q(3, 1), s.V.jo['d31.' + c] * .5 + s.V.H['b' + c] * .5 if 'b' + c in s.V.H else q(3, 1)], 0) - s.V.jo['main.' + c]; t = s.V.H[c] @ t; t = t + [0, -av, 0]; F = s.V.repere(c, z, y); return dict(p=np.asarray(p, float) - t @ F, z=z, y=y, f=flex)
def act(nom, ech=.1): ACT[nom] = ACT.get(nom) or Act(nom, ech); return ACT[nom]
def yeux(e):   # force des iris de la géante
    for m in (ACT['geante'].o.data.materials if 'geante' in ACT else []):
        if m.name.startswith('oeil') and not ARG: [setattr(n.inputs[1], 'default_value', e) for n in m.node_tree.nodes if n.type == 'MATH' and n.name == 'IRIS']
EPH = []   # objets d'une seule image
EPH_LU = []
def vide():
    [setattr(o, "hide_render", True) for o in EPH_LU]
    for o in EPH: d = o.data; bpy.data.objects.remove(o); (bpy.data.meshes.remove(d) if isinstance(d, bpy.types.Mesh) and d.name.startswith('volute') else bpy.data.lights.remove(d) if isinstance(d, bpy.types.Light) else None) if d is not None and d.users == 0 else None
    EPH.clear()
# ---------- le léviathan
LO = [None]; LV = dl = None
def leviathan(courbe, haut, ech, tete=np.eye(3), t=0., nage=1., plie=0.):
    global LV, dl
    if LV is None: dl = dict(np.load(os.path.join(SCU, 'lev.npz'))); LV = Lev(dl)
    v = LV.pose(courbe, haut, ech, tete, t, nage, plie)
    if LO[0] is None: me = maillage('lev', v, dl['f'], dict(dore=dl['g'], teinte=dl['c']), np.where(dl['m'] == 2, 10, dl['m']), dl['uv'], conv=False); M.habille(me); LO[0] = pose(me, 'leviathan')
    else: LO[0].data.vertices.foreach_set('co', v.astype('f4').ravel()); LO[0].data.update()
    LO[0].hide_render = False
class Chemin:   # courbe lissée, parcourue à vitesse constante
    def __init__(s, P, n=2000):
        P = np.asarray(P, float); k = len(P); t = np.linspace(0, k - 1 - 1e-6, n); i = t.astype(int); f = (t - i)[:, None]; g = lambda j: P[np.clip(j, 0, k - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); s.p = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3); s.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s.p, axis=0), axis=1))]; s.L = s.s[-1]
    def __call__(s, x): return np.array([np.interp(x, s.s, s.p[:, j]) for j in range(3)])
# ---------- lumières de la salle
if ARG:
    lampe('SUN', (0, 0, 60), (-12, 26, 0), 2.6, (1, .98, .95), .06); lampe('SUN', (0, 0, 60), (30, 20, 30), 1.1, (.8, .9, 1), .2); FA = []; SO = [lampe('SUN', (-20, -20, 40), (0, 20, 12), 1.5, (1, .97, .93), .3), lampe('SUN', (30, 60, 30), (0, 30, 12), .8, (.85, .92, 1), .3), lampe('SUN', (-14, 0, 40), (0, 58, 16), 1.7, (1, .98, .95), .3)]; [setattr(o.data, 'use_shadow', False) for o in SO]
else:
    BLEU, OR, ROUGE = (.30, .68, 1), (1, .60, .26), (1, .10, .05)
    LS = [lampe('SPOT', (0, 50, 60), (0, 56, 14), 150000, (.62, .84, 1), 1.2, 30), lampe('SPOT', (-9, 38, 24), (0, 58, 19), 30000, OR, .6, 34), lampe('SPOT', (9, 68, 27), (0, 57, 20), 90000, BLEU, 1., 60), lampe('SPOT', (-10, 68, 16), (0, 57, 18), 90000, ROUGE, 1., 70), lampe('SPOT', (0, 44, 1.5), (0, 56, 14), 16000, OR, 1., 60)]; LS0 = [o.data.energy for o in LS]
    for y in (6, 24): lampe('SPOT', (0, y, 55), (0, y + 3, 0), 34000, (.55, .80, 1), 1., 16)
    for i in range(NT):
        y = -2 * TRAVEE + (i + .5) * TRAVEE
        for sg in (1, -1): lampe('AREA', (sg * 8.8, y, 23.5), (sg * 11, y, 10), 900, OR, 3.); lampe('SPOT', (sg * 9.2, y + TRAVEE / 2, .4), (sg * 10.2, y + TRAVEE / 2, 20), 2600, ROUGE if i % 2 else OR, .4, 50)
    FA = [faisceau((0, 47, 52), (0, 57, 4), 1.2, 9.5, (.50, .78, 1), .22, 'a'), faisceau((0, 6, 44), (0, 8, 0), .7, 3.8, (.45, .74, 1), .15, 'b'), faisceau((0, 24, 44), (0, 26, 0), .7, 4.2, (.45, .74, 1), .17, 'c')]
    for i in range(7):
        for sg in (1, -1): x, y = sg * (6.6 + .5 * (i % 2)), -9 + i * 7.2; lampe('SPOT', (x, y, 2.95), (x, y, 0), 260, (1, .74, .42), .12, 110); FA.append(faisceau((x, y, 2.95), (x, y, .3), .45, 1.9, (1, .62, .28), .10, f'{i}{sg}'))
def lum(*k): [setattr(o.data, 'energy', e * q) for o, e, q in zip(LS, LS0, k)] if not ARG else None   # dosage : ciel, face, bleu, rouge, sol
HALL = [(o, o.data.energy) for o in bpy.data.objects if o.type == 'LIGHT' and o not in (LS if not ARG else [])] if not ARG else []
def salle(k):   # dosage des lumières de la salle
    if ARG: return
    [setattr(o.data, 'energy', e * k) for o, e in HALL]
    for (n, _), m in nef.MATS.items():
        if n in ('E_chaud', 'E_bougie', 'E_rouge'):
            e = next(x for x in m.node_tree.nodes if x.type == 'EMISSION').inputs[1]; m['e0'] = m.get('e0', e.default_value); e.default_value = m['e0'] * k
SUI = []
def suivre(p, L):   # lampes qui suivent la bête : (décalage, watts, couleur, taille)
    for d, e, col, t in ([] if ARG else L): o = lampe('AREA', Vector(p) + Vector(d), p, e, col, t, nom='suit'); o.visible_camera = False; EPH.append(o)
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .42, .44, 1) if ARG else (.010, .018, .028, 1)
# ---------- caméra et rendu
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.clip_start = .02; cd.clip_end = 400; cd.dof.aperture_blades = 9
def vise(p, a, lens, foc=None, f=0, roulis=0.): p, a = Vector(p), Vector(a); cam.location = p; cam.rotation_euler = ((a - p).to_track_quat('-Z', 'Y') @ __import__('mathutils').Quaternion((0, 0, 1), roulis)).to_euler(); cd.lens = lens; cd.dof.use_dof = f > 0; cd.dof.focus_distance = foc or (a - p).length; cd.dof.aperture_fstop = f or 8
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = map(int, opt('--taille', '720,1280').split(',')); r.threads_mode = 'FIXED'; r.threads = int(opt('--fils', 4)); r.use_persistent_data = True; r.image_settings.file_format = 'PNG'; r.image_settings.compression = 15
y = sc.cycles; y.samples = int(opt('--spp', 8)); y.use_adaptive_sampling = False; y.use_denoising = True; y.denoising_prefilter = 'FAST'; y.max_bounces = 4; y.diffuse_bounces = 1; y.glossy_bounces = 3; y.transparent_max_bounces = 24; y.sample_clamp_indirect = 3; y.sample_clamp_direct = 20; y.use_light_tree = True; y.caustics_reflective = y.caustics_refractive = False
sc.view_settings.view_transform = 'Standard' if ARG else 'AgX'; sc.view_settings.look = 'None' if ARG else 'AgX - High Contrast'; sc.view_settings.exposure = float(opt('--ev', 0))
BR0 = {}; BR = dict(debut=12., prof=95., col=(.030, .075, .105), k=.80)   # brume : début, profondeur, couleur, part au loin
def compo():
    vl = sc.view_layers[0]; vl.use_pass_mist = True; t = bpy.data.node_groups.new('compo', 'CompositorNodeTree'); sc.compositing_node_group = t; n = lambda k: t.nodes.new(k); rl = n('CompositorNodeRLayers'); t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); o = n('NodeGroupOutput'); L = t.links.new
    if ARG: L(rl.outputs['Image'], o.inputs[0]); return
    mu = n('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L(rl.outputs['Mist'], mu.inputs[0]); mu.inputs[1].default_value = BR['k']; BR0['n'] = mu; mx = n('ShaderNodeMix'); mx.data_type = 'RGBA'; ip = [i for i in mx.inputs if i.type == 'RGBA']; L(mu.outputs[0], mx.inputs[0]); L(rl.outputs['Image'], ip[0]); ip[1].default_value = (*BR['col'], 1); out = next(i for i in mx.outputs if i.type == 'RGBA')
    gl = n('CompositorNodeGlare'); 
    for k_, v_ in (('Type', 'Fog Glow'), ('Quality', 'High'), ('Threshold', 1.2), ('Strength', .55), ('Size', .55)):
        try: gl.inputs[k_].default_value = v_
        except Exception as e: print('glare', k_, e)
    L(out, gl.inputs['Image']); L(gl.outputs['Image'], o.inputs[0])
r.compositor_device = 'CPU'; compo()
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plans.py')).read())
if '--jeu' in A: exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'jeu.py')).read())
ZONES = dict(donne=[(0, 400, 345, 860)], gain=[(0, 440, 215, 800), (425, 440, 612, 800)])
def retouche(src, dst, force=1.):   # ne recalcule que les zones maquillées des visages (--retouche dossier) et les incruste dans une image déjà faite
    from PIL import Image; from scipy.ndimage import gaussian_filter, maximum_filter
    I = np.asarray(Image.open(src).convert('RGB')).astype('f4'); H, W = I.shape[:2]; bpy.context.view_layer.update(); mc = np.array(cam.matrix_world.inverted()); n_ = 0; vz = np.array(cam.matrix_world)[:3, 3]
    for nom, a in (ACT.items() if '--zone' not in A and '--bras' not in A else ()):
        if nom in ('roi', 'valet'): continue
        d = a.V.d; b0, b1 = d['tete']; uv = d['uv'][b0:b1]; k = np.flatnonzero(((uv[:, 0] > .2) & (d['v'][b0:b1][:, 2] > d['lv'][2] - .3)) | ((uv[:, 1] > .2) & (nom == 'dame'))); k = np.flatnonzero(d['fuite']) if '--fuite' in A else k; co = np.empty(len(a.o.data.vertices) * 3, 'f4'); a.o.data.vertices.foreach_get('co', co); m = np.array(a.o.matrix_world); q = co.reshape(-1, 3)[b0:b1][k] @ m[:3, :3].T + m[:3, 3]; av = a.dl(vz - q.mean(0))
        c = q @ mc[:3, :3].T + mc[:3, 3]
        if (av[2] < 0 and '--fuite' not in A) or c[:, 2].max() > -.02: continue
        e = cd.lens / 36 * H; X = W / 2 - c[:, 0] / c[:, 2] * e; Y = H / 2 + c[:, 1] / c[:, 2] * e; g = (X > 0) & (X < W) & (Y > 0) & (Y < H)
        if g.sum() < 200 or np.ptp(X) < 5: continue
        T = np.zeros((H, W), 'f4'); T[Y[g].astype(int), X[g].astype(int)] = 1; dl_ = 5 + int(np.ptp(X) * .10); T = np.clip(gaussian_filter(maximum_filter(T, dl_), dl_ * .35), 0, 1); T[T < .01] = 0; ys, xs = np.nonzero(T); mg = 26; x0, x1, y0, y1 = max(0, xs.min() - mg), min(W, xs.max() + 1 + mg), max(0, ys.min() - mg), min(H, ys.max() + 1 + mg)
        r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = (x0 + .05) / W, (x1 + .05) / W, 1 - (y1 - .05) / H, 1 - (y0 - .05) / H; r.filepath = dst + '.z.png'; bpy.ops.render.render(write_still=True); Z = np.asarray(Image.open(dst + '.z.png').convert('RGB')).astype('f4'); os.remove(dst + '.z.png'); O = I[y0:y1, x0:x1]
        if Z.shape != O.shape: print('taille', nom, Z.shape, O.shape); z_ = np.zeros_like(O); h_, l_ = min(Z.shape[0], O.shape[0]), min(Z.shape[1], O.shape[1]); z_[:h_, :l_] = Z[:h_, :l_]; Z = z_
        t_ = T[y0:y1, x0:x1]; hors = t_ < .01; ec = np.array([np.median((O - Z)[hors][:, j]) for j in range(3)]); print('retouche', nom, x1 - x0, y1 - y0, 'écart', ec.round(1), 'bruit', np.abs((O - Z - ec)[hors]).mean().round(2), flush=True); I[y0:y1, x0:x1] = O + (Z + ec - O) * t_[..., None]; n_ += 1
    ZP = ZONES.get(P, [])
    if '--bras' in A:
        c = np.array(sum(ZB.values(), [])); c = c @ mc[:3, :3].T + mc[:3, 3]; c = c[c[:, 2] < -.05]; e = cd.lens / 36 * H; X = W / 2 - c[:, 0] / c[:, 2] * e; Y = H / 2 + c[:, 1] / c[:, 2] * e; g = W * 34 / 612; b = lambda v, n: float(np.clip(v, 0, n)) * 612 / W; ZP = [(b(X.min() - g, W), b(Y.min() - g, H), b(X.max() + g, W), b(Y.max() + g, H))]; ZP = [(0 if z[0] < 40 else z[0], z[1], 612 if z[2] > 572 else z[2], z[3] if z[3] < 1048 else 1088) for z in ZP]; print('zone', round((ZP[0][2] - ZP[0][0]) * (ZP[0][3] - ZP[0][1]) / 612 / 1088, 2), np.round(ZP[0]), flush=True)
    for zo in (ZP if '--fuite' not in A else []):   # un morceau d'image refait en entier (x0, y0, x1, y1 en pixels de 612 x 1088)
        x0, y0, x1, y1 = [int(q * W / 612) for q in zo]; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = (x0 + .05) / W, (x1 + .05) / W, 1 - (y1 - .05) / H, 1 - (y0 - .05) / H; r.filepath = dst + '.z.png'; bpy.ops.render.render(write_still=True); Z = np.asarray(Image.open(dst + '.z.png').convert('RGB')).astype('f4'); os.remove(dst + '.z.png'); O = I[y0:y1, x0:x1]; assert Z.shape == O.shape, (Z.shape, O.shape)
        yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]; di = np.min([yy + (999 if y0 == 0 else 0), y1 - y0 - 1 - yy + (999 if y1 >= H else 0), xx + (999 if x0 == 0 else 0), x1 - x0 - 1 - xx + (999 if x1 >= W else 0)], 0); t_ = np.clip(di / 24, 0, 1); ec = np.median((O - Z)[di < 24], 0) if (di < 24).any() else np.zeros(3); I[y0:y1, x0:x1] = O + (Z + ec - O) * (t_ * t_ * (3 - 2 * t_))[..., None]; n_ += 1; print('zone', P, 'écart', ec, 'bord', np.abs((O - Z - ec)[di < 24]).mean().round(2), flush=True)
    r.use_border = r.use_crop_to_border = False; Image.fromarray(np.clip(I + .5, 0, 255).astype('u1')).save(dst, compress_level=3); return n_
if __name__ == '__main__':
    P = opt('--plan'); D, f = PLANS[P]; n = int(D * FPS); F = [int(x) for x in opt('--images').split(',')] if opt('--images') else list(range(int(opt('--de', 0)), int(opt('--a', n)), int(opt('--pas', 1)))); k, q = map(int, opt('--part', '0/1').split('/'))
    for i in F[k::q]:
        p = os.path.join(OUT, f"{P}{'_g' if ARG else ''}_{i:04d}.png")
        if os.path.exists(p) and '--force' not in A: continue
        print('profil', y.samples) if '--profil' in A else None; t = time.time(); IM[:] = P, i; ZB.clear(); vide(); LO[0] and setattr(LO[0], 'hide_render', True); lum(1, 1, 1, 1, 1); salle(1); BR['k'] = .80; f(i / FPS, i / max(1, n - 1)); BR0 and setattr(BR0['n'].inputs[1], 'default_value', BR['k']); mi = w.mist_settings; mi.start = BR['debut']; mi.depth = BR['prof']; mi.falloff = 'LINEAR'; y.seed = 0 if '--jeu' in A else i
        for o in FA:
            for x in o.data.materials[0].node_tree.nodes:
                if x.name == 'FUMEE': x.inputs['W'].default_value = i / FPS * .12
        if opt('--retouche'): t1 = time.time(); q_ = retouche(os.path.join(opt('--retouche'), os.path.basename(p)), p + '.tmp.png'); os.replace(p + '.tmp.png', p); print('image', P, i, 'zones', q_, round(t1 - t, 1), round(time.time() - t1, 1), flush=True); continue
        if opt('--fenetre'): r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, a_, b_ = map(float, opt('--fenetre').split(',')); r.border_min_y, r.border_max_y = 1 - b_, 1 - a_   # gauche, droite, haut, bas (0..1)
        r.filepath = p + '.tmp.png'; t1 = time.time(); bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.png', p); print('image', P, i, round(t1 - t, 1), round(time.time() - t1, 1), flush=True)
