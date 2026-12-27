"""Cuisson de la lumière (chaude : bougies ; froide : lune) et export binaire compact."""
import bpy, json, gzip, struct, os, time
import numpy as np
SORTIE = os.environ.get('SORTIE', '.')

def fusion(objs, nom):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if 'teinte' not in o.data.color_attributes:
            a = o.data.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.ones(4*len(o.data.vertices)))
        for l in [l for l in o.data.uv_layers if l.name != 'uv']: o.data.uv_layers.remove(l)
        for a in [a for a in o.data.color_attributes if a.name != 'teinte']: o.data.color_attributes.remove(a)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = objs[0]; o.name = nom; return o

def debruite(a):
    """Open Image Denoise, filtre prévu pour les cartes de lumière (pip install oidn, apt install libtbb12)"""
    import oidn
    a = np.ascontiguousarray(a, np.float32); b = np.zeros_like(a); d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RTLightmap')
    oidn.SetSharedFilterImage(f, 'color', a, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0]); oidn.SetSharedFilterImage(f, 'output', b, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0])
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); e = oidn.GetDeviceError(d); assert np.isfinite(b).all() and b.max() > 0, e; oidn.ReleaseFilter(f); oidn.ReleaseDevice(d); return b

def groupe(l, vis):
    for o in l: o.hide_render = not vis

def lire(o):
    """tableaux par coin de triangle"""
    m = o.data; m.calc_loop_triangles(); T = len(m.loop_triangles)
    li = np.zeros(T*3, int); m.loop_triangles.foreach_get('loops', li); mi = np.zeros(T, int); m.loop_triangles.foreach_get('material_index', mi)
    vi = np.zeros(len(m.loops), int); m.loops.foreach_get('vertex_index', vi)
    P = np.zeros(len(m.vertices)*3); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    N = np.zeros(len(m.loops)*3); m.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
    d = dict(p=P[vi][li], n=N[li], m=np.repeat(mi, 3))
    for l in m.uv_layers: a = np.zeros(len(m.loops)*2); l.data.foreach_get('uv', a); d['uv_'+l.name] = a.reshape(-1, 2)[li]
    for c in m.color_attributes:
        a = np.zeros(len(c.data)*4); c.data.foreach_get('color', a); a = a.reshape(-1, 4); d['c_'+c.name] = a[li] if c.domain == 'CORNER' else a[vi][li]
    return d

def ecrire(chemin, groupes, meta):
    """groupes = {nom: {attribut: (tableau n×k, type)}} ; sommets identiques réunis, index 16 ou 32 bits"""
    H = dict(meta, groupes={}); B = b''
    for nom, A in groupes.items():
        cles = list(A); brut = np.hstack([A[k].reshape(len(A[k]), -1).view(np.uint8).reshape(len(A[k]), -1) for k in cles]); brut = np.ascontiguousarray(brut)
        v = brut.view(np.dtype((np.void, brut.shape[1]))).ravel(); _, i, inv = np.unique(v, return_index=True, return_inverse=True)
        ordre = np.argsort(i); rang = np.empty_like(ordre); rang[ordre] = np.arange(len(ordre)); i = i[ordre]; inv = rang[inv.ravel()]
        t = inv.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        g = dict(n=len(i), a={}); H['groupes'][nom] = g
        for k in cles:
            a = np.ascontiguousarray(A[k][i]); B += b'\0'*(-len(B) % 4); g['a'][k] = [len(B), a.dtype.name, a.shape[1]]; B += a.tobytes()
        a = t.ravel().astype(np.uint16 if len(i) < 65536 else np.uint32); B += b'\0'*(-len(B) % 4); g['i'] = [len(B), a.dtype.name, len(a)]; B += a.tobytes()
    h = json.dumps(H, separators=(',', ':'), default=float).encode(); h += b' '*(-len(h) % 4)
    brut = struct.pack('<I', len(h))+h+B; open(chemin, 'wb').write(gzip.compress(brut, 9)); print(chemin, len(brut)//1024, 'Ko, compressé', os.path.getsize(chemin)//1024, 'Ko', {k: g['n'] for k, g in H['groupes'].items()})

def u8(x): return np.clip(np.round(x*255), 0, 255).astype(np.uint8)
def n8(n): return np.hstack([np.round(np.clip(n, -1, 1)*127), np.zeros((len(n), 1))]).astype(np.int8)
def axe(p): return np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)       # repère du jeu
def q16(p, lo, hi): return np.hstack([np.round((p-lo)/(hi-lo)*65535), np.zeros((len(p), 1))]).astype(np.uint16)

def cuire(OBJ, LC, LM, taille, ech, COUL):
    S = bpy.context.scene; S.cycles.use_denoising = True; t0 = time.time()
    c = fusion([o for o, _, k in OBJ if k == 'carte'], 'carte'); v = fusion([o for o, _, k in OBJ if k == 'sommets'], 'sommets')
    # dépliage
    m = c.data; m.uv_layers.new(name='uv2'); m.uv_layers.active = m.uv_layers['uv2']; m.uv_layers['uv2'].active_render = True
    bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.context.view_layer.objects.active = c
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=.0015, scale_to_bounds=False, correct_aspect=False); bpy.ops.object.mode_set(mode='OBJECT')
    res = {}
    for nom, on, off in (('chaud', LC, LM), ('froid', LM, LC)):
        groupe(on, True); groupe(off, False)
        im = bpy.data.images.new(nom, taille, taille, float_buffer=True)
        for mt in c.data.materials:
            nt = mt.node_tree; n = nt.nodes.get('cible') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'cible'; n.image = im; nt.nodes.active = n
        bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.context.view_layer.objects.active = c
        S.cycles.samples = ech; S.render.bake.margin = 6; S.render.bake.use_pass_color = False; S.render.bake.target = 'IMAGE_TEXTURES'
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True)
        a = np.zeros(taille*taille*4, np.float32); im.pixels.foreach_get(a); res[nom] = a.reshape(taille, taille, 4)[::-1, :, :3]; print(nom, 'carte', round(time.time()-t0), 's', flush=True)
        at = v.data.color_attributes.new(nom, 'FLOAT_COLOR', 'CORNER'); v.data.color_attributes.active_color = at
        bpy.ops.object.select_all(action='DESELECT'); v.select_set(True); bpy.context.view_layer.objects.active = v
        S.cycles.samples = max(48, ech); S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); print(nom, 'sommets', round(time.time()-t0), 's', flush=True)
    for k in res: res[k] = debruite(res[k])
    print('débruité', round(time.time()-t0), 's', flush=True)
    C, V = lire(c), lire(v); mats = [m.name for m in c.data.materials], [m.name for m in v.data.materials]
    P = np.vstack([axe(C['p']), axe(V['p'])]); lo, hi = P.min(0), P.max(0)
    # lissage des coins qui partagent position et orientation : pas de grain d'une facette à l'autre
    cle = np.hstack([np.round(V['p']*2000), np.round(V['n']*6)]).astype(np.int64); _, inv = np.unique(cle, axis=0, return_inverse=True); inv = inv.ravel()
    for k in ('c_chaud', 'c_froid'):
        n = np.bincount(inv); V[k] = np.stack([np.bincount(inv, V[k][:, j])/n for j in range(3)], 1)[inv]
    lum = lambda a: a @ np.array([.2, .7, .1])
    MC = float(np.percentile(res['chaud'].max(-1), 99.7)); MF = float(np.percentile(lum(res['froid']), 99.7)); print('maxima', MC, MF)
    from PIL import Image
    def enc(a, m): return u8(np.sqrt(np.clip(a/m, 0, 1)))
    Image.fromarray(enc(res['chaud'], MC)).save(SORTIE+'/chaud.png'); Image.fromarray(enc(lum(res['froid']), MF)).save(SORTIE+'/froid.png')
    G = {}
    for D, ms, k in ((C, mats[0], 'c'), (V, mats[1], 'v')):
        for i, nom in enumerate(ms):
            s = D['m'] == i
            if not s.any(): continue
            A = dict(position=q16(axe(D['p'][s]), lo, hi), normal=n8(axe(D['n'][s])), uv=np.clip(np.round(D['uv_uv'][s]*1024), -32768, 32767).astype(np.int16), teinte=u8(D['c_teinte'][s]*[.25, .25, .2, 1]))
            if k == 'c': A['uv2'] = np.round(np.clip(D['uv_uv2'][s], 0, 1)*65535).astype(np.uint16)
            else: A['cuit'] = np.hstack([enc(D['c_chaud'][s], MC), enc(lum(D['c_froid'][s]), MF)[:, None]])
            G[nom+'_'+k] = A
    ecrire(SORTIE+'/salle.bin', G, dict(lo=lo.tolist(), hi=hi.tolist(), max=[MC, MF])); print('fini', round(time.time()-t0), 's')
