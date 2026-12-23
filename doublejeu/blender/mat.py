"""DOUBLE JEU — matériaux « intelligents » (usure, crasse, grain) et cuisson des textures (couleur, relief, ORM)."""
from bl import *


class N:
    """petit langage de nœuds"""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True
        s.t = s.m.node_tree; s.t.nodes.clear()
        s.co = s.node('ShaderNodeTexCoord').outputs['Object']

    def node(s, k, **kw):
        n = s.t.nodes.new(k)
        for a, b in kw.items():
            setattr(n, a, b)
        return n

    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            s.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)):
            sock.default_value = v if len(v) == len(sock.default_value) else (*v, 1)[:len(sock.default_value)]
        elif v is not None:
            sock.default_value = v

    def noise(s, scale, detail=4, rough=.55, dist=0, co=None, stretch=None):
        n = s.node('ShaderNodeTexNoise')
        c = co or s.co
        if stretch:
            mp = s.node('ShaderNodeMapping'); s.put(mp.inputs[0], c); mp.inputs['Scale'].default_value = stretch; c = mp.outputs[0]
        s.put(n.inputs['Vector'], c); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        return n.outputs[0]

    def vor(s, scale, feat='F1', co=None):
        n = s.node('ShaderNodeTexVoronoi', feature=feat); s.put(n.inputs['Vector'], co or s.co); n.inputs['Scale'].default_value = scale
        return n.outputs['Distance']

    def math(s, op, a, b=0., c=None):
        n = s.node('ShaderNodeMath', operation=op); s.put(n.inputs[0], a); s.put(n.inputs[1], b)
        if c is not None:
            s.put(n.inputs[2], c)
        return n.outputs[0]

    def ramp(s, f, a, b, lo=0., hi=1.):
        n = s.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        for i, v in enumerate((f, a, b, lo, hi)):
            s.put(n.inputs[i], v)
        return n.outputs[0]

    def mix(s, f, a, b, mode='MIX'):
        n = s.node('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        s.put(n.inputs[0], f); s.put(n.inputs[6], a); s.put(n.inputs[7], b)
        return n.outputs[2]

    def sep(s, v):
        n = s.node('ShaderNodeSeparateXYZ'); s.put(n.inputs[0], v); return n.outputs

    def attr(s, name):
        return s.node('ShaderNodeAttribute', attribute_name=name).outputs['Color']

    def edge(s, r):
        """masque d'arête (usure) par biseau virtuel"""
        b = s.node('ShaderNodeBevel', samples=6); b.inputs[0].default_value = r
        g = s.node('ShaderNodeNewGeometry')
        d = s.node('ShaderNodeVectorMath', operation='DOT_PRODUCT'); s.put(d.inputs[0], b.outputs[0]); s.put(d.inputs[1], g.outputs['Normal'])
        return s.math('SUBTRACT', 1., d.outputs['Value'])

    def ao(s, dist=.12, inside=False):
        n = s.node('ShaderNodeAmbientOcclusion', samples=8, inside=inside); n.inputs['Distance'].default_value = dist
        return n.outputs['AO']

    def finish(s, col, rough, metal=0., height=None, bump=.002, bevel=0, aod=.15, emit=None):
        s.put(s.node('ShaderNodeOutputMaterial', name='O_pbr').inputs[0], None)
        p = s.node('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], col); s.put(p.inputs['Roughness'], rough); s.put(p.inputs['Metallic'], metal)
        nrm = None
        if bevel:
            b = s.node('ShaderNodeBevel', samples=6); b.inputs[0].default_value = bevel; nrm = b.outputs[0]
        if height is not None:
            b = s.node('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = bump; s.put(b.inputs['Height'], height)
            if nrm:
                s.put(b.inputs['Normal'], nrm)
            nrm = b.outputs[0]
        if nrm:
            s.put(p.inputs['Normal'], nrm)
        if emit:
            s.put(p.inputs['Emission Color'], emit); p.inputs['Emission Strength'].default_value = 2
        o = s.t.nodes['O_pbr']; s.put(o.inputs[0], p.outputs[0])
        e = s.node('ShaderNodeEmission'); s.put(e.inputs[0], col); oc = s.node('ShaderNodeOutputMaterial', name='O_col'); s.put(oc.inputs[0], e.outputs[0])
        cb = s.node('ShaderNodeCombineXYZ'); s.put(cb.inputs[0], s.ao(aod)); s.put(cb.inputs[1], rough); s.put(cb.inputs[2], metal)
        e = s.node('ShaderNodeEmission'); s.put(e.inputs[0], cb.outputs[0]); oo = s.node('ShaderNodeOutputMaterial', name='O_orm'); s.put(oo.inputs[0], e.outputs[0])
        s.m['emit'] = 1 if emit else 0
        o.is_active_output = True
        return s.m


_mc = {}


def smart(name, base, var=None, vs=6, rough=.6, rv=.15, metal=0., wear=0., wc=None, wr=.35, wm=None, wsize=.004, dirt=0., dc=0x1a1511, grain=0., gs=400, dents=0., ds=20, bevel=0, emit=None, stretch=None, aod=.15, zone=None):
    """base/var : couleurs (hex) ; wear : usure des arêtes ; dirt : crasse dans les creux ; grain/dents : relief (m)"""
    k = name
    if k in _mc:
        try:
            _mc[k].name; return _mc[k]
        except ReferenceError:
            pass
    n = N(name)
    b = srgb(base); v = srgb(var) if var is not None else tuple(x * .72 for x in b[:3]) + (1,)
    f = n.ramp(n.noise(vs, 6, .6, stretch=stretch), .38, .66)
    col = n.mix(f, b, v)
    if zone is not None:
        zf = n.sep(n.attr('zone')); zz = zone if isinstance(zone, tuple) else (zone,)
        for i, zc in enumerate(zz):
            col = n.mix(n.ramp(zf[i], .47, .53), col, n.mix(f, srgb(zc), tuple(x * .7 for x in srgb(zc)[:3]) + (1,)))
    r = n.math('ADD', rough, n.math('MULTIPLY', n.math('SUBTRACT', n.noise(vs * 3, 5, .6), .5), rv * 2))
    m = metal
    if dirt:
        a = n.ao(.05)
        d = n.math('MULTIPLY', n.math('SUBTRACT', 1., a), 1.6)
        d = n.math('ADD', d, n.ramp(n.noise(vs * 1.7, 8, .7), .5, .75, 0, .5))
        d = n.math('MULTIPLY', d, dirt, None); d = n.math('MINIMUM', d, .9)
        col = n.mix(d, col, srgb(dc)); r = n.mix(d, r, (.85, .85, .85, 1)); r = n.sep(r)[0]
        if metal:
            m = n.math('MULTIPLY', metal, n.math('SUBTRACT', 1., d))
    if wear:
        e = n.edge(wsize)
        e = n.math('MULTIPLY', e, n.ramp(n.noise(60, 6, .7), .3, .6, .2, 2.2))
        e = n.ramp(e, .04, .22, 0, wear)
        col = n.mix(e, col, srgb(wc if wc is not None else 0x9a9a98))
        r = n.sep(n.mix(e, r, (wr,) * 3 + (1,)))[0]
        if wm is not None:
            m = n.sep(n.mix(e, (metal,) * 3 + (1,) if not isinstance(m, bpy.types.NodeSocket) else m, (wm,) * 3 + (1,)))[0]
    h = None
    if grain or dents:
        h = 0.
        if grain:
            h = n.math('MULTIPLY', n.noise(gs, 3, .6), grain / .002)
        if dents:
            h2 = n.math('MULTIPLY', n.noise(ds, 3, .5), dents / .002)
            h = n.math('ADD', h, h2) if grain else h2
    n.put(n.node('ShaderNodeValue').outputs[0], 0) if False else None
    _mc[k] = n.finish(col, n.math('MAXIMUM', n.math('MINIMUM', r, .98), .06), m, h, .002, bevel, aod, srgb(emit) if emit is not None else None)
    return _mc[k]


# ---------------------------------------------------------------- cuisson
def _img(name, S, col=False):
    im = bpy.data.images.new(name, S, S, alpha=True, float_buffer=False); im.generated_color = (0, 0, 0, 0)
    im.colorspace_settings.name = 'sRGB' if col else 'Non-Color'
    return im


def pack(lows, margin=.004, scale=None):
    """rassemble les UV de tous les objets « low » dans un seul atlas ; scale = {nom: densité}"""
    bpy.ops.object.select_all(action='DESELECT')
    for o in lows:
        o.select_set(True)
    bpy.context.view_layer.objects.active = lows[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in lows:
        k = o.get('dens', 1.)
        if k != 1:
            l = o.data.uv_layers.active.data
            a = np.empty(len(l) * 2, np.float32); l.foreach_get('uv', a); l.foreach_set('uv', a * k)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin=margin, margin_method='FRACTION', shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')


def unwrap(o, angle=66):
    active(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    return o


def set_out(kind):
    for m in bpy.data.materials:
        if m.use_nodes and kind in m.node_tree.nodes:
            m.node_tree.nodes[kind].is_active_output = True


def dilate(a, mask, it=12):
    a = a.copy(); mask = mask.copy()
    for _ in range(it):
        if mask.all():
            break
        acc = np.zeros_like(a); cnt = np.zeros(mask.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            m2 = np.roll(mask, (dy, dx), (0, 1)); acc += np.roll(a, (dy, dx), (0, 1)) * m2[..., None]; cnt += m2
        new = (~mask) & (cnt > 0)
        a[new] = acc[new] / cnt[new][:, None]; mask |= new
    return a


def bake(pairs, S=1024, cage=.02, passes=('col', 'orm', 'nrm'), samples=8, ray=0.):
    """pairs : [(low, [highs])] ; rend {passe: tableau SxSx3 0..1}. low==high possible."""
    s = bpy.context.scene
    s.cycles.use_denoising = False
    out = {}
    tm = bpy.data.materials.new('bake_t'); tm.use_nodes = True
    ti = tm.node_tree.nodes.new('ShaderNodeTexImage'); tm.node_tree.nodes.active = ti; ti.select = True
    cov = {}; lows = [p[0] for p in pairs]; highs = {h for _, hs in pairs for h in hs}
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.hide_render = o not in highs
    for pz in passes:
        set_out({'col': 'O_col', 'orm': 'O_orm', 'nrm': 'O_pbr'}[pz])
        A = np.zeros((S, S, 3), np.float32); M = np.zeros((S, S), bool)
        s.cycles.samples = {'col': 4, 'orm': samples, 'nrm': 4}[pz]
        for low, hs in pairs:
            im = _img('b', S, pz == 'col'); ti.image = im
            old = list(low.data.materials); low.data.materials.clear(); low.data.materials.append(tm)
            low.hide_render = False
            bpy.ops.object.select_all(action='DESELECT')
            for h in hs:
                h.select_set(True)
            low.select_set(True); bpy.context.view_layer.objects.active = low
            if pz == 'nrm':
                for o in highs:
                    o.hide_render = o not in hs
            c = low.get('cage', cage)
            bpy.ops.object.bake(type='NORMAL' if pz == 'nrm' else 'EMIT', use_selected_to_active=True, cage_extrusion=c, max_ray_distance=ray, margin=0, use_clear=True, normal_space='TANGENT')
            px = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(S, S, 4)
            m = px[..., 3] > .5
            if pz == passes[0]:
                cov[low.name] = m
            else:
                m = m & cov[low.name]
            A[m] = px[m][:, :3]; M |= m
            bpy.data.images.remove(im)
            low.data.materials.clear()
            for x in old:
                low.data.materials.append(x)
            low.hide_render = low not in highs
        out[pz] = dilate(A, M, 16)[::-1]
        out['mask'] = M[::-1]
    set_out('O_pbr')
    bpy.data.materials.remove(tm)
    return out


def save_img(a, path, q=88):
    from PIL import Image
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(path, quality=q, method=6) if path.endswith('.webp') else Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(path)


def tex_mat(name, files):
    """matériau final (textures cuites) pour les rendus de contrôle et l'export glTF"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']

    def im(f, col):
        n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f); n.image.colorspace_settings.name = 'sRGB' if col else 'Non-Color'; return n
    t.links.new(im(files['col'], True).outputs[0], p.inputs['Base Color'])
    if 'orm' in files:
        sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(im(files['orm'], False).outputs[0], sp.inputs[0])
        t.links.new(sp.outputs[1], p.inputs['Roughness']); t.links.new(sp.outputs[2], p.inputs['Metallic'])
    if 'nrm' in files:
        nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(im(files['nrm'], False).outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], p.inputs['Normal'])
    return m
