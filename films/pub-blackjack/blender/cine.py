"""Rend les images du film « bande-annonce » avec Cycles, à partir du jeu noté par joue.js.
python cine.py <assets> <jeu> <lampes.json> <sortie> --frames 0,5,9 | --from a --to b --step n [--part i/n] [--size 720,1280] [--spp 24] [--threads 4]
Lumière : les vraies lampes et leurs ombres sur ce que la caméra regarde (groupes « g » du plan et tous les gens) ; ailleurs, et pour les rebonds, la lumière déjà cuite de la salle."""
import bpy, sys, os, json, base64, math, time, re, numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from cheveux import brins
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
AS, JEU, LAMPS, OUT = A[:4]; os.makedirs(OUT, exist_ok=True); W, H = map(int, opt('--size', '720,1280').split(',')); C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); CI = C.inverted()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; cy = None; sc.render.engine = 'CYCLES'; cy = sc.cycles; t0 = time.time()
cy.device = 'CPU'; cy.samples = int(opt('--spp', 24)); cy.use_adaptive_sampling = True; cy.adaptive_threshold = float(opt('--thr', .06)); cy.adaptive_min_samples = 8; cy.use_light_tree = True; cy.max_bounces = 6; cy.diffuse_bounces = 1; cy.glossy_bounces = 2; cy.transmission_bounces = 3; cy.transparent_max_bounces = 10; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 12; cy.caustics_reflective = cy.caustics_refractive = False; cy.blur_glossy = 1
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; cy.denoising_prefilter = 'FAST'; r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; r.use_persistent_data = True; r.threads_mode = 'FIXED'; r.threads = int(opt('--threads', 4)); r.image_settings.file_format = 'PNG'; r.image_settings.compression = 15; r.use_motion_blur = True; r.motion_blur_shutter = .45; r.motion_blur_position = 'START'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('--ev', .35)); sc.view_settings.use_white_balance = True; sc.view_settings.white_balance_temperature = float(opt('--k', 4700)); sc.view_settings.white_balance_tint = 6
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.020, .012, .010, 1)
bpy.ops.import_scene.gltf(filepath=os.path.join(AS, 'salon.glb')); print('salle', round(time.time() - t0, 1), flush=True)
srgb = lambda h: [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))]
HDR = dict(E_bulb=('#ffcf8a', 14), E_shade=('#ffdca8', 7), E_cove=('#ffb860', 5), E_sconce=('#ffc67e', 5), E_line=('#ff2a20', 4), E_btn=('#ffb040', 1.6), E_btnr=('#ff2a18', 3.4), E_sign=('#ffbe5c', 3.2), E_beacon=('#ff8a40', 5), E_key=('#ffd070', 2.4), E_keyr=('#ff3020', 3), E_neon=('#ff2038', 7), E_candle=('#ffb050', 9))
def img(path, cs='sRGB'): i = bpy.data.images.load(path, check_existing=True); i.colorspace_settings.name = cs; return i
LM = {}
for k, n in json.load(open(os.path.join(AS, 'lm.json'))).items():
    a = np.fromfile(os.path.join(AS, f'lm_{k}.bin'), np.float16).reshape(n, n, 4)[::-1].astype(np.float32); im = bpy.data.images.new('lm_' + k, n, n, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.ravel()); im.update(); im.pack(); LM[k] = im
print('lumières', round(time.time() - t0, 1), flush=True)
LIT = {}   # groupe → valeurs « éclairé pour de vrai »
def nodes(m): return m.node_tree.nodes, m.node_tree.links
def base_src(m, b):
    s = b.inputs['Base Color']; return s.links[0].from_socket if s.is_linked else tuple(s.default_value)
def feed(L, src, dst):
    if isinstance(src, tuple): dst.default_value = src
    else: L.new(src, dst)
def bump(m, b, scale, strength, dist, kind='noise'):
    N, L = nodes(m); uv = N.new('ShaderNodeUVMap'); t = N.new('ShaderNodeTexNoise' if kind == 'noise' else 'ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value = scale; L.new(uv.outputs[0], t.inputs['Vector']); u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = strength; u.inputs['Distance'].default_value = dist; L.new(t.outputs[0], u.inputs['Height'])
    if b.inputs['Normal'].is_linked: L.new(b.inputs['Normal'].links[0].from_socket, u.inputs['Normal'])
    L.new(u.outputs[0], b.inputs['Normal']); return t
CACHE = {}
def emit(m, col, k, tex=None):
    N, L = nodes(m); N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = k; e.inputs[0].default_value = (*col, 1)
    if tex: t = N.new('ShaderNodeTexImage'); t.image = tex; t.name = 'TEX'; mp = N.new('ShaderNodeMapping'); mp.name = 'MAP'; uv = N.new('ShaderNodeUVMap'); L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0]); L.new(t.outputs[0], e.inputs[0])
    L.new(e.outputs[0], o.inputs[0]); m.cycles.emission_sampling = 'NONE' if k < 6 else 'AUTO'; return m
def tune(m, n):   # matières plus proches du vrai
    N, L = nodes(m); b = next(x for x in N if x.type == 'BSDF_PRINCIPLED')
    if n in ('carpet', 'runner'): b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = .1; b.inputs['Sheen Weight'].default_value = .25; b.inputs['Sheen Roughness'].default_value = .5; bump(m, b, 2600 if n == 'carpet' else 900, .55, .004)
    if n == 'velvet': b.inputs['Sheen Weight'].default_value = .7; b.inputs['Sheen Roughness'].default_value = .35; b.inputs['Specular IOR Level'].default_value = .15
    if re.match('f_|cloth_', n): b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .12; b.inputs['Sheen Weight'].default_value = .18; bump(m, b, 1500, .35, .0012)
    if n == 'crystal': b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .06
    if n in ('marble', 'marblef'): b.inputs['Roughness'].default_value = .10; b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .05
    if n in ('gold', 'goldsoft', 'brass'): t = bump(m, b, 90, .05, .002)
    return b
def static(m0, g):   # la matière d'un groupe fixe : vraie, ou cuite
    n = m0.name.split('|')[-1]; n = re.sub(r'\.\d+$', '', n); key = (n, g)
    if key in CACHE: return CACHE[key]
    m = m0.copy(); m.name = f'{g}|{n}'; CACHE[key] = m
    if n in HDR: return emit(m, srgb(HDR[n][0]), HDR[n][1])
    if n.startswith('E_'):
        b = next((x for x in m.node_tree.nodes if x.type == 'TEX_IMAGE'), None); return emit(m, (1, 1, 1), 1.5 if 'top' in n else 1.0, b and b.image)
    b = tune(m, n); m.use_backface_culling = False
    if g not in LM: return m
    N, L = nodes(m); metal = b.inputs['Metallic'].default_value > .5; src = base_src(m, b); uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap.001'; t = N.new('ShaderNodeTexImage'); t.image = LM[g]; L.new(uv.outputs[0], t.inputs[0])
    mu = N.new('ShaderNodeVectorMath'); mu.operation = 'MULTIPLY'; feed(L, src if not isinstance(src, tuple) else src, mu.inputs[0]) if not isinstance(src, tuple) else setattr(mu.inputs[0], 'default_value', src[:3]); L.new(t.outputs[0], mu.inputs[1])
    e = N.new('ShaderNodeEmission'); L.new(mu.outputs[0], e.inputs[0]); e.inputs[1].default_value = .35 if metal else 1.0; m.cycles.emission_sampling = 'NONE'
    out = next(x for x in N if x.type == 'OUTPUT_MATERIAL'); q = N.new('ShaderNodeBsdfPrincipled')   # cuite : lumière + reflet seul
    for s in b.inputs:
        if s.name in ('Weight',): continue
        d = q.inputs.get(s.name)
        if d is None: continue
        if s.is_linked: L.new(s.links[0].from_socket, d)
        else:
            try: d.default_value = s.default_value
            except Exception: pass
    for s in ('Sheen Weight',): q.inputs[s].default_value = 0
    if not metal: [L.remove(l) for l in list(q.inputs['Base Color'].links)]; q.inputs['Base Color'].default_value = (0, 0, 0, 1)
    ad = N.new('ShaderNodeAddShader'); L.new(e.outputs[0], ad.inputs[0]); L.new(q.outputs[0], ad.inputs[1])
    lp = N.new('ShaderNodeLightPath'); v = N.new('ShaderNodeValue'); v.name = 'LIT'; LIT.setdefault(g, []).append(v); f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; L.new(lp.outputs['Is Camera Ray'], f.inputs[0]); L.new(v.outputs[0], f.inputs[1])
    df = N.new('ShaderNodeMath'); df.operation = 'MAXIMUM'; L.new(lp.outputs['Is Diffuse Ray'], df.inputs[0]); L.new(lp.outputs['Is Shadow Ray'], df.inputs[1]); m1 = N.new('ShaderNodeMixShader'); L.new(df.outputs[0], m1.inputs[0]); L.new(ad.outputs[0], m1.inputs[1]); L.new(e.outputs[0], m1.inputs[2])
    m2 = N.new('ShaderNodeMixShader'); L.new(f.outputs[0], m2.inputs[0]); L.new(m1.outputs[0], m2.inputs[1]); L.new(b.outputs[0], m2.inputs[2]); L.new(m2.outputs[0], out.inputs[0]); return m
DYN, REEL = {}, {}
for o in list(bpy.data.objects):
    n = o.name
    if o.type != 'MESH' or n.startswith('d9_'): bpy.data.objects.remove(o); continue
    dyn = re.match(r'd\d_', n)
    for s in o.material_slots:
        s.material = static(s.material, 'dyn' if dyn else n); q = re.search(r'E_reel(\d)(\d)', s.material.name)
        if q: REEL[q.group(1) + q.group(2)] = s.material
    if dyn: DYN[n] = (o, CI @ o.matrix_world.copy() @ C)
    if n == 'chand':
        for i, y in enumerate((11, 20.5, 30)): c = o if i == 0 else o.copy(); (sc.collection.objects.link(c) if i else None); c.location = (-60, y, 5.35)
# lampes
for i, l in enumerate(json.load(open(LAMPS))):
    d = bpy.data.lights.new(f'l{i}', l['t']); d.energy = l['e']; d.color = l['c']
    if l['t'] == 'AREA': d.shape = 'RECTANGLE'; d.size = l['sx']; d.size_y = l['sy'] or l['sx']
    else: d.shadow_soft_size = l['r']
    if l['t'] == 'SPOT': d.spot_size = l['a']; d.spot_blend = l['b']
    o = bpy.data.objects.new(f'l{i}', d); o.matrix_world = Matrix(l['m']); sc.collection.objects.link(o)
LAMPO = [o for o in bpy.data.objects if o.type == 'LIGHT']
# cartes, jetons, verres
TX = os.path.join(AS, 'tex')
def newmat(n, tex=None, col=(1, 1, 1), rough=.5, coat=0, metal=0, trans=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = nodes(m); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .1; b.inputs['Metallic'].default_value = metal; b.inputs['Transmission Weight'].default_value = trans
    if tex: t = N.new('ShaderNodeTexImage'); t.image = img(tex); L.new(t.outputs[0], b.inputs['Base Color'])
    return m
def mesh(n, V, F, UV=None, MI=None, mats=(), smooth=False):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(C.to_3x3() @ Vector(v)) for v in V], [], F)
    if UV is not None: u = me.uv_layers.new(name='UVMap'); [u.data[li].uv.__setitem__(slice(0, 2), UV[me.loops[li].vertex_index]) for li in range(len(me.loops))]
    for m in mats: me.materials.append(m)
    if MI: me.polygons.foreach_set('material_index', MI)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update(); return me
def outline(k=10, w=1, h=1.4, r=.055): return [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)) for a in (math.radians(a0 + 90 * i / k) for i in range(k + 1))]
paper = newmat('paper', col=(.80, .76, .66), rough=.6); CARD, CHIP = {}, {}
def cardm(n):
    if n in CARD: return CARD[n]
    fm = [newmat('c_' + x, os.path.join(TX, f'card-{x}.png'), rough=.42, coat=.18) for x in (n, 'back')]; O = outline(); N = len(O); Z = .0045
    V = [(x, y, Z) for x, y in O] + [(x, y, -Z) for x, y in O] + [(x, y, Z) for x, y in O] + [(x, y, -Z) for x, y in O]; UV = [(x + .5, y / 1.4 + .5) for x, y in O] + [(.5 - x, y / 1.4 + .5) for x, y in O] + [(0, 0)] * (2 * N)
    F = [list(range(N)), list(range(2 * N - 1, N - 1, -1))] + [[2 * N + i, 3 * N + i, 3 * N + (i + 1) % N, 2 * N + (i + 1) % N] for i in range(N)]; CARD[n] = mesh('card' + n, V, F, UV, [0, 1] + [2] * N, fm + [paper]); return CARD[n]
PF = [(0, .16), (.62, .16), (.655, .172), (.70, .172), (.725, .15), (.93, .156), (.985, .12), (1, .06), (1, -.06), (.985, -.12), (.93, -.156), (.725, -.15), (.70, -.172), (.655, -.172), (.62, -.16), (0, -.16)]
def chipm(n):
    if n in CHIP: return CHIP[n]
    K = 72; V, UV, F, MI = [], [], [], []
    for j in range(len(PF) - 1):
        (r0, z0), (r1, z1) = PF[j], PF[j + 1]; side = min(r0, r1) >= .97
        for i in range(K):
            q = len(V); P = [(r0, z0, i), (r0, z0, i + 1), (r1, z1, i + 1), (r1, z1, i)]
            for rr, zz, ii in P: a = math.tau * ii / K; x, y = rr * math.cos(a), rr * math.sin(a); V.append((x, y, zz)); UV.append((ii / K, .5 + zz / .24) if side else (.5 + x / 2 * (1 if z0 + z1 > 0 else -1), .5 + y / 2))
            F.append([q, q + 3, q + 2, q + 1]); MI.append(1 if side else 0)
    e = 'red' if n == 'hero' else n; CHIP[n] = mesh('chip' + n, V, F, UV, MI, [newmat('ch_' + n, os.path.join(TX, f'chip-{n}.png'), rough=.33, coat=.3), newmat('che_' + n, os.path.join(TX, f'chipedge-{e}.png'), rough=.38, coat=.3)]); return CHIP[n]
def glassm():
    if 'g' in CHIP: return CHIP['g']
    P = [(0, 0), (.03, 0), (.03, .003), (.004, .008), (.003, .09), (.012, .1), (.022, .14), (.024, .19), (.021, .215), (.019, .21), (.02, .17), (0, .165)]; K = 28; V = [(a * math.cos(math.tau * i / K), b, a * math.sin(math.tau * i / K)) for a, b in P for i in range(K)]; F = [[j * K + i, (j + 1) * K + i, (j + 1) * K + (i + 1) % K, j * K + (i + 1) % K] for j in range(len(P) - 1) for i in range(K)]
    CHIP['g'] = mesh('glass', V, F, mats=[newmat('champ', col=(.95, .80, .45), rough=.05, trans=.9)], smooth=True); return CHIP['g']
# les gens
CAST = json.load(open(os.path.join(AS, 'people/people.json'))); NB = len(CAST['bones']); BUF, POOL = {}, {}
def pmat(p, col, sex):
    f = p['mat']['map']; k = p['kind']; key = (f, k, tuple(round(x, 3) for x in col))
    if key in CACHE: return CACHE[key]
    m = CACHE[key] = bpy.data.materials.new(k + f); m.use_nodes = True; N, L = nodes(m); b = N['Principled BSDF']; t = N.new('ShaderNodeTexImage'); t.image = img(os.path.join(AS, 'people/tex', f)); mu = N.new('ShaderNodeVectorMath'); mu.operation = 'MULTIPLY'; L.new(t.outputs[0], mu.inputs[0]); mu.inputs[1].default_value = col[:3]; L.new(mu.outputs[0], b.inputs['Base Color'])
    if p['mat']['alpha']:
        if k == 'outfit': c = N.new('ShaderNodeMath'); c.operation = 'GREATER_THAN'; c.inputs[1].default_value = .5; L.new(t.outputs[1], c.inputs[0]); L.new(c.outputs[0], b.inputs['Alpha'])
        else: L.new(t.outputs[1], b.inputs['Alpha'])
    if p['mat']['normal']: nt = N.new('ShaderNodeTexImage'); nt.image = img(os.path.join(AS, 'people/tex', p['mat']['normal']), 'Non-Color'); nn = N.new('ShaderNodeNormalMap'); L.new(nt.outputs[0], nn.inputs[1]); L.new(nn.outputs[0], b.inputs['Normal'])
    I = lambda n, v: b.inputs[n].__setattr__('default_value', v)
    if k == 'skin':
        I('Subsurface Weight', .22); I('Subsurface Radius', (1, .32, .16)); I('Subsurface Scale', .010); I('Roughness', .47); I('Specular IOR Level', .42); I('Coat Weight', .10); I('Coat Roughness', .28); bump(m, b, 520, .16, .0012, 'vor'); bump(m, b, 160, .10, .002)
        g = N.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value = 26; uv = N.new('ShaderNodeUVMap'); L.new(uv.outputs[0], g.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .36; mr.inputs[4].default_value = .60; L.new(g.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], b.inputs['Roughness'])
    elif k == 'hair': I('Roughness', .7); I('Specular IOR Level', .06); mu.inputs[1].default_value = [x * .55 for x in col[:3]]
    elif k == 'eyes': I('Roughness', .12); I('Coat Weight', 1); I('Coat Roughness', .01)
    elif k == 'shoes': I('Roughness', .22); I('Coat Weight', .4)
    elif k == 'outfit':
        dress = sex < .5 and 'dress' in f; I('Roughness', .42 if dress else .82); I('Sheen Weight', .30 if dress else .45); I('Sheen Roughness', .35); I('Specular IOR Level', .5 if dress else .25); I('Anisotropic', .5 if dress else 0); bump(m, b, 420 if dress else 760, .20, .0010)
    else: I('Roughness', .7)
    return m
HEADB = [j for j, n in enumerate(CAST['bones']) if re.match('head|neck0[23]|eye|jaw', n)]; HAIRM, BR = {}, {}
POVB = [j for j, n in enumerate(CAST['bones']) if re.match('head|neck|eye|jaw|clavicle|shoulder|spine0[123]|breast|oris|tongue|special|levator|orbicularis|temporalis|risorius', n)]
def hairmat(col):
    k = tuple(round(x, 3) for x in col)
    if k in HAIRM: return HAIRM[k]
    m = HAIRM[k] = bpy.data.materials.new('brins'); m.use_nodes = True; N, L = nodes(m); N.clear(); o = N.new('ShaderNodeOutputMaterial'); h = N.new('ShaderNodeBsdfHairPrincipled'); h.model = 'CHIANG'; h.parametrization = 'COLOR'; h.inputs['Color'].default_value = (*[min(.8, x * .85 + .002) for x in col], 1); h.inputs['Roughness'].default_value = .30; h.inputs['Radial Roughness'].default_value = .6; h.inputs['IOR'].default_value = 1.36; h.inputs['Random Roughness'].default_value = .25; h.inputs['Random Roughness'].default_value = .3; L.new(h.outputs[0], o.inputs[0]); return m
def coiffe(cn, d, uv, tex, nb):   # mèches attachées à la coiffure
    k = (cn, nb)
    if k not in BR:
        im = img(tex); w_, h_ = im.size; a = np.empty(w_ * h_ * 4, np.float32); im.pixels.foreach_get(a); f = 'afro' in tex; BR[k] = brins(d['P'][:, :3], d['N'], d['T'], uv, a.reshape(h_, w_, 4), nb=nb, lon=(.02, .05) if f else (.03, .07) if re.search('short|hair_02', tex) else (.06, .16), ep=.012 if f else .004)
    return BR[k]
def peigne(b, o, v, n, T, rad):
    n = n * np.where(((v - v.mean(0)) * n).sum(1) < -.01, -1, 1)[:, None]; t, B, cnt = T[b['t']], b['b'], b['n']; p = (v[t] * B[..., None]).sum(2); q = (n[t] * B[..., None]).sum(2); tg = np.gradient(p, axis=1); sd = np.cross(tg, q); sd /= np.linalg.norm(sd, axis=-1, keepdims=True) + 1e-9; p = p + q * b['off'][..., None] + sd * b['lat'][..., None]; M = np.arange(p.shape[1])[None] < cnt[:, None]; p = p[M]; hc = o.data; hc.position_data.foreach_set('vector', np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).astype(np.float32).ravel()); hc.update_tag()
def actor(q, far=9):
    i, cn = q['id'], q['c']; key = (i, cn); c = CAST['cast'][cn]
    if cn not in BUF: BUF[cn] = open(os.path.join(AS, 'people', cn + '.bin'), 'rb').read()
    bf = BUF[cn]; at = lambda o, t, n: np.frombuffer(bf, t, n, o)
    if key not in POOL:
        L = []
        for p, col in zip(c['parts'], q['tint']):
            if i == 999 and re.search('hair|eye', p['kind']): continue
            P = at(p['p'], '<f4', p['n'] * 3).reshape(-1, 3); T = at(p['i'], '<u2', p['ni']).reshape(-1, 3).astype(np.int32); uv = at(p['uv'], '<f4', p['n'] * 2).reshape(-1, 2); J_ = at(p['j'], 'u1', p['n'] * 4).reshape(-1, 4); Wt = at(p['w'], 'u1', p['n'] * 4).reshape(-1, 4) / 255.
            if i == 999: T = T[~np.isin(J_[np.arange(len(J_)), Wt.argmax(1)], POVB)[T].any(1)]   # la caméra est dans sa tête : on ne garde que les bras et le bas du corps
            me = bpy.data.meshes.new(cn + p['kind']); me.vertices.add(p['n']); me.loops.add(T.size); me.polygons.add(len(T)); me.loops.foreach_set('vertex_index', T.ravel()); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', uv[T.ravel()].astype(np.float32).ravel()); me.materials.append(pmat(p, col, c['sex'])); me.update()
            o = bpy.data.objects.new(me.name, me); sc.collection.objects.link(o); Nn = at(p['nr'], '<f4', p['n'] * 3).reshape(-1, 3); L.append(dict(o=o, me=me, P=np.c_[P, np.ones(len(P))].astype(np.float32), N=Nn, T=T, J=J_, W=Wt.astype(np.float32), B=at(p['blink'], '<f4', p['n'] * 3).reshape(-1, 3) if p['blink'] is not None else None, robe=p['kind'] == 'outfit' and 'dress' in p['mat']['map']))
            if p['kind'] == 'hair' and cn == 'dealer':   # ses cheveux longs passent devant la veste
                Q = L[-1]['P']; ny = c['joints'][CAST['bones'].index('neck01')][1]; k_ = np.clip((ny + .03 - Q[:, 1]) / .10, 0, 1); k_ = k_ * k_ * (3 - 2 * k_); Q[:, 2] += np.where(Q[:, 2] > -.02, .045, -.03) * k_; Q[:, 0] *= 1 - .06 * k_
            if p['kind'] == 'hair': L[-1].update(uv=uv, tex=os.path.join(AS, 'people/tex', p['mat']['map']), col=col, hc=None)
        POOL[key] = L
    for d in POOL[key]:
        if 'hc' in d and d['hc'] is None and far < 6 and 'short04' not in d['tex']:
            b = coiffe(cn, d, d['uv'], d['tex'], 24000 if far < 2.2 else 12000); hc = bpy.data.hair_curves.new('brins'); hc.add_curves(b['n'].tolist()); o = bpy.data.objects.new('brins', hc); sc.collection.objects.link(o); hc.materials.append(hairmat(d['col'])); f = np.concatenate([np.linspace(0, 1, n) for n in b['n']]); hc.attributes.new('radius', 'FLOAT', 'POINT') if 'radius' not in hc.attributes else None; hc.attributes['radius'].data.foreach_set('value', ((.00016 if far < 2.2 else .00026) * (1 - f ** 3 * .75)).astype(np.float32)); d['hc'] = (o, b); d['hc'][0].name = 'brins'
    B = np.frombuffer(base64.b64decode(q['B']), '<f4').reshape(NB, 3, 4); M = np.array(q['m'], np.float32).reshape(4, 4).T
    for d in POOL[key]:
        P = d['P']
        if d['B'] is not None and q['k']: P = P.copy(); P[:, :3] += d['B'] * q['k']
        S = np.einsum('vk,vkij->vij', d['W'], B[d['J']]); v = np.einsum('vij,vj->vi', S, P) @ M[:3, :3].T + M[:3, 3]; n = np.einsum('vij,vj->vi', S[:, :, :3], d['N']) @ M[:3, :3].T; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        if d.get('robe'): v = v + n * .0045   # la bretelle passe au-dessus de l'épaule
        if d.get('hc'): sg = np.where(((v - v.mean(0)) * n).sum(1) < -.01, -1, 1)[:, None]; vb = v; v = v - n * sg * .003
        d['me'].vertices.foreach_set('co', np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).astype(np.float32).ravel()); d['me'].normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).astype(np.float32)); d['me'].update(); d['o'].hide_render = False
        if d.get('hc'): peigne(d['hc'][1], d['hc'][0], vb, n, d['T'], 0); d['hc'][0].hide_render = False
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.clip_start = .02; cd.dof.use_dof = True; cd.dof.aperture_blades = 9; PROPS = []
mat4 = lambda e: C @ Matrix([[e[c * 4 + r_] for c in range(4)] for r_ in range(4)]) @ CI
load = lambda i: json.load(open(os.path.join(JEU, f'{i}.json')))
def setcam(d, f): cam.matrix_world = C @ Matrix([[d['cam'][c * 4 + q] for c in range(4)] for q in range(4)]); cam.keyframe_insert('location', frame=f); cam.rotation_mode = 'QUATERNION'; cam.keyframe_insert('rotation_quaternion', frame=f)
# lumière de portrait et contre-jours colorés, par plan : (à droite, en haut, vers le sujet) depuis la caméra ou le sujet, watts, couleur, taille
NEON, CYAN, DOUX = (1, .10, .42), (.08, .55, 1), (1, .80, .62); KEYS = dict(as_=[('s', -.5, .35, .5, 5, NEON, .25), ('s', .6, .5, .3, 5, CYAN, .3)], donne=[('s', -.6, .4, .4, 5, NEON, .25), ('s', .5, .5, .5, 6, CYAN, .3)], roi=[('s', -.6, .5, .5, 5, NEON, .3), ('s', .6, .5, .5, 5, CYAN, .3)], jetons=[('s', -.4, .25, .5, 5, NEON, .25), ('s', .5, .3, .3, 5, CYAN, .25)],
    croupiere=[('c', -.7, .45, .3, 4, DOUX, .6), ('s', -.7, .4, .6, 4, NEON, .3), ('s', .7, .3, .5, 3.5, CYAN, .3)], couple=[('c', -.8, .6, 1.2, 34, DOUX, .9), ('s', 1.3, 1, 1.4, 45, CYAN, .5)], jackpot=[('s', -1.0, .3, .1, 14, NEON, .4), ('s', .8, .7, -.3, 10, CYAN, .4)], joie=[('c', .5, .4, .4, 5, DOUX, .7), ('s', -1.0, .4, .7, 13, NEON, .4), ('s', 1.0, .5, .6, 10, CYAN, .4)], casse=[('s', -1.0, .8, .6, 10, CYAN, .4)], enseigne=[('c', -.9, .4, 1.2, 16, DOUX, .7)]); KL = []
def cles(d):
    for o in KL: bpy.data.objects.remove(o)
    KL.clear(); M = cam.matrix_world.to_3x3(); R, U, F_ = M @ Vector((1, 0, 0)), Vector((0, 0, 1)), -(M @ Vector((0, 0, 1))); c0 = cam.matrix_world.translation; s0 = c0 + F_ * d['foc']
    for w, a, b, c, e, col, z in KEYS.get('as_' if d['plan'] == 'as' else d['plan'], []):
        l = bpy.data.lights.new('cle', 'AREA'); l.energy = e; l.color = col; l.size = z; o = bpy.data.objects.new('cle', l); p = (c0 if w == 'c' else s0) + R * a + U * b + F_ * c; o.location = p; o.rotation_euler = (s0 - p).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = d['foc'] > .9; sc.collection.objects.link(o); KL.append(o)
def scene(i):
    d = load(i); cam.animation_data_clear(); setcam(d, 1); e = os.path.join(JEU, f'{i + 1}.json'); nx = json.load(open(e)) if os.path.exists(e) else None; setcam(nx if nx and nx['plan'] == d['plan'] else d, 2); sc.frame_set(1)
    cd.angle_y = math.radians(d['fov']); fl = cd.lens / 1000; cd.dof.focus_distance = d['foc']; cd.dof.aperture_fstop = max(.2, fl / (2 * d['ap'])) if d['ap'] else 64
    for g, L in LIT.items(): [setattr(v.outputs[0], 'default_value', 1.0 if g in d['g'] else 0.0) for v in L]
    for n, (o, M0) in DYN.items(): o.hide_render = n not in d['dyn']; (setattr(o, 'matrix_world', mat4(d['dyn'][n])) if n in d['dyn'] else None)
    for c_, r_, y in d['reels']:
        m = REEL.get(f'{c_}{r_}')
        if m and m.node_tree.nodes.get('MAP'): m.node_tree.nodes['MAP'].inputs[1].default_value[1] = -y
    for o in PROPS: bpy.data.objects.remove(o)
    PROPS.clear()
    def put(me, e, s=1): o = bpy.data.objects.new('p', me); o.matrix_world = mat4(e) @ Matrix.Scale(s, 4) if s != 1 else mat4(e); sc.collection.objects.link(o); PROPS.append(o)
    for n, e, _ in d['cards']:   # une carte qui glisse reste au-dessus du tapis
        put(cardm(n), e); M = PROPS[-1].matrix_world; lo = min((M @ (C @ Vector((x, y, 0)))).z for x in (-.5, .5) for y in (-.7, .7)); lift = 1.0208 - lo
        if abs(M.translation.y - 41) < 1.5 and lift > 0: PROPS[-1].matrix_world = Matrix.Translation((0, 0, lift)) @ M
    [put(chipm(n), e, q) for n, e, q in d['chips']]; [put(glassm(), e) for e in d['glasses']]
    for n, e in d['balls']: put(BALL[d['ballNo'][n]], e)
    for L in POOL.values(): [(setattr(x['o'], 'hide_render', True), x.get('hc') and setattr(x['hc'][0], 'hide_render', True)) for x in L]
    cp, cf = cam.matrix_world.translation, -(cam.matrix_world.to_3x3() @ Vector((0, 0, 1)))
    for q in d['people']:
        p = Vector((q['m'][12], -q['m'][14], q['m'][13] + 1)); v = p - cp
        if v.length < 2.5 or v.normalized().dot(cf) > .2 or v.length < 6: actor(q, v.length)
    R_ = float(opt('--reach', 15)); fpt = cp + cf * min(max(d['foc'], 1), 8)
    for o in LAMPO: o.hide_render = (o.matrix_world.translation - fpt).length > R_
    cles(d); cy.seed = i; return d
exec(opt('--set', ''))   # réglages d'essai
BALL = {int(n.split('_')[-1]): o.data for n, (o, _) in DYN.items() if 'pball' in n}
if __name__ == '__main__':
    F = [int(x) for x in opt('--frames').split(',')] if opt('--frames') else list(range(int(opt('--from', 0)), int(opt('--to', 1)), int(opt('--step', 1))))
    if opt('--part'): a, b = map(int, opt('--part').split('/')); F = F[a::b]
    print('prêt', round(time.time() - t0, 1), flush=True)
    for i in F:
        p = os.path.join(OUT, f'f{i:05d}.png')
        if os.path.exists(p) and '--force' not in A: continue
        t = time.time(); scene(i); t1 = time.time(); r.filepath = p + '.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.png', p); print('image', i, 'pose', round(t1 - t, 1), 'rendu', round(time.time() - t1, 1), flush=True)
