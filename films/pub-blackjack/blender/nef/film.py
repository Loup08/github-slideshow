"""Le film « Léviathan » : tout se passe dans la nef. python film.py <sculptures> <assets> <jeu> <sortie> --plan nom --images 0,10 | --de a --a b --pas n [--part k/n] [--taille L,H] [--spp n] [--fils n] [--argile]
Sculptures : croupiere2.npz, lev.npz, main_paume.npz, main_pince.npz. Une croupière de 30 m tient la roulette, le léviathan nage entre les colonnes."""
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
# ---------- la croupière colossale
EK = 3.; PK = Vector((0, 58, -4.9)); RAC = bpy.data.objects.new('statue', None); sc.collection.objects.link(RAC); RAC.location = PK; RAC.scale = (EK,) * 3
me, dc = M.charge(os.path.join(SCU, 'croupiere2.npz'), 'croupiere'); M.habille(me); VT, WT = dc['v'], dc['w'][:, 0]; PIV = np.array(dc['cou'], float)
def tete(ax, ay=0.):   # tourne la tête de la croupière (ax : gauche-droite, ay : haut-bas)
    from pose_lev import rot; R = rot([0, 1, 0], ax) @ rot([1, 0, 0], ay); k = WT > 0; v = VT.copy(); d = v[k] - PIV; v[k] = v[k] * (1 - WT[k, None]) + (d @ R.T + PIV) * WT[k, None]; STA.data.vertices.foreach_set('co', np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).astype('f4').ravel()); STA.data.update()
def yeux(e):   # force des iris
    for m in STA.data.materials:
        if m.name.startswith('oeil') and not ARG: [setattr(n.inputs[1], 'default_value', e) for n in m.node_tree.nodes if n.type == 'MATH' and n.name == 'IRIS']
STA = pose(me, 'croupiere'); STA.parent = RAC; ME = {}
def pcarte(n):
    if n not in ME: ME[n] = M.carte(n, TEX); (ME[n].materials.clear(), ME[n].materials.append(M.matiere('or_'))) if ARG else None
    return ME[n]
def base(x, y, z, p, s): m = Matrix.Identity(4); [[m[i].__setitem__(j, q[i] * s) for j, q in enumerate((x, y, z))] and m[i].__setitem__(3, p[i]) for i in range(3)]; return m
for q, n in zip(dc['cartes'], dc['noms']): k = bpy.data.objects.new('col', pcarte(str(n))); sc.collection.objects.link(k); k.parent = RAC; k.matrix_local = base(G(q[3:6]), G(q[6:9]), G(q[9:12]), G(q[:3]), q[12])
mp, dm = M.charge(os.path.join(SCU, 'main_paume.npz'), 'paume'); M.habille(mp); MAINS = []
for q, sg in zip(dc['poignets'], (1, -1)):
    z = q[3:6] + [0, -.42, 0]; z = z / np.linalg.norm(z); y = np.array([0, -1., 0]); y -= z * (y @ z); y /= np.linalg.norm(y); x = np.cross(y, z) * (1 if sg > 0 else -1); k = bpy.data.objects.new('main', mp); sc.collection.objects.link(k); k.parent = RAC; k.matrix_local = base(G(x), G(y), G(z), G(q[:3] + z * .06), 1.25) @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); MAINS.append(k)
W = dc['poignets']; CR = (W[0, :3] + W[1, :3]) / 2 + [0, 1.05, 1.0]; CRM = PK + G(CR) * EK; RF, RM = roulette(); ROU = bpy.data.objects.new('roue', None); sc.collection.objects.link(ROU); ROU.location = CRM; ROU.rotation_euler = (math.radians(14), 0, 0); ROU.scale = (5.6,) * 3; TOURNE = []
for m in RF + RM: o = pose(m, 'r'); o.parent = ROU; (TOURNE.append(o) if m in RM else None)
s = Sculpt(); s.perle((0, 0, 0), .030, 'porcelaine', 40); mb, _, _ = s.mesh('bille'); mb.materials.append(M.matiere('or_' if ARG else 'papier')); BIL = pose(mb, 'bille'); BIL.parent = ROU; print('croupière', round(time.time() - T0, 1), flush=True)
# ---------- la foule (gens du film précédent, posés autour des tables)
CAST = json.load(open(os.path.join(AS, 'people/people.json'))); NB = len(CAST['bones']); BUF = {}; PM = {}; GENS = []
def pmat(f, col, k):
    key = (f, tuple(round(x, 2) for x in col))
    if key not in PM:
        if ARG: PM[key] = M.matiere('or_')
        else:
            m = PM[key] = bpy.data.materials.new('g'); b = N(m); t = b.n('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(AS, 'people/tex', f), check_existing=True); mu = b.n('ShaderNodeVectorMath'); mu.operation = 'MULTIPLY'; b.l(t.outputs[0], mu.inputs[0]); mu.inputs[1].default_value = col[:3]; q = b.p(r=.55 if k != 'outfit' else .7, Sheen_Weight=.3 if k == 'outfit' else 0); b.l(mu.outputs[0], q.inputs['Base Color']); b.l(t.outputs[1], q.inputs['Alpha']) if k in ('hair', 'eyebrows', 'eyelashes') else None; b.out(q)
    return PM[key]
def personne(q, loc=None, ang=0.):
    cn = q['c']; c = CAST['cast'][cn]; bf = BUF.setdefault(cn, open(os.path.join(AS, 'people', cn + '.bin'), 'rb').read()); at = lambda o, t, n: np.frombuffer(bf, t, n, o); B = np.frombuffer(base64.b64decode(q['B']), '<f4').reshape(NB, 3, 4); Mx = np.array(q['m'], np.float32).reshape(4, 4).T
    for p, col in zip(c['parts'], q['tint']):
        if p['kind'] in ('eyebrows', 'eyelashes'): continue
        P = at(p['p'], '<f4', p['n'] * 3).reshape(-1, 3); T = at(p['i'], '<u2', p['ni']).reshape(-1, 3).astype(np.int32); uv = at(p['uv'], '<f4', p['n'] * 2).reshape(-1, 2); J_ = at(p['j'], 'u1', p['n'] * 4).reshape(-1, 4); Wt = at(p['w'], 'u1', p['n'] * 4).reshape(-1, 4) / 255.; v = np.einsum('vk,vkij,vj->vi', Wt, B[J_], np.c_[P, np.ones(len(P))]) @ Mx[:3, :3].T
        me = maillage('gens', v, np.c_[T, T[:, 2]], {}, None, uv); me.materials.append(pmat(p['mat']['map'], col, p['kind'])); o = pose(me, 'gens', loc, (0, 0, ang)); GENS.append(o)
    return [GENS[-1]]
if os.path.exists(JEU):
    d = json.load(open(os.path.join(JEU, '320.json')))
    for q in d['people']:
        x, y = q['m'][12], -q['m'][14]
        if abs(x) > 2.0 and q['c'] != 'dealer': personne(q, (x + (2.3 if x > 0 else -2.3), y - 14, 0))
print('foule', len(GENS), round(time.time() - T0, 1), flush=True)
EPH = []   # objets d'une seule image
# ---------- le léviathan
dl = np.load(os.path.join(SCU, 'lev.npz')); LV = Lev(dl); LO = [None]
def leviathan(courbe, haut, ech, tete=np.eye(3), t=0., nage=1., plie=0.):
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
if __name__ == '__main__':
    P = opt('--plan'); D, f = PLANS[P]; n = int(D * FPS); F = [int(x) for x in opt('--images').split(',')] if opt('--images') else list(range(int(opt('--de', 0)), int(opt('--a', n)), int(opt('--pas', 1)))); k, q = map(int, opt('--part', '0/1').split('/'))
    for i in F[k::q]:
        p = os.path.join(OUT, f"{P}{'_g' if ARG else ''}_{i:04d}.png")
        if os.path.exists(p) and '--force' not in A: continue
        print('profil', y.samples) if '--profil' in A else None; t = time.time(); [bpy.data.objects.remove(o) for o in EPH]; EPH.clear(); LO[0] and setattr(LO[0], 'hide_render', True); lum(1, 1, 1, 1, 1); salle(1); BR['k'] = .80; f(i / FPS, i / max(1, n - 1)); BR0 and setattr(BR0['n'].inputs[1], 'default_value', BR['k']); mi = w.mist_settings; mi.start = BR['debut']; mi.depth = BR['prof']; mi.falloff = 'LINEAR'; y.seed = i
        for o in FA:
            for x in o.data.materials[0].node_tree.nodes:
                if x.name == 'FUMEE': x.inputs['W'].default_value = i / FPS * .12
        r.filepath = p + '.tmp.png'; t1 = time.time(); bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.png', p); print('image', P, i, round(t1 - t, 1), round(time.time() - t1, 1), flush=True)
