"""Scene + animation. Everything is a pure function of time: pose(t)."""
import bpy, bmesh, math, random, sys, os, time
import numpy as np
from mathutils import Vector as V, Matrix as M, Quaternion as Q, Euler, noise
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
TMP = os.path.join(HERE, 'tmp'); os.makedirs(TMP, exist_ok=True)
PID = os.getpid()
FPS = 30; DUR = 8.0
CUT2, CUT3, CUT4 = 2.5, 3.9, 5.0
T_CLICK = 2.95      # blade leaves the sheath by a few cm
T_DRAW = 4.10       # start of the real draw
T2 = 6.72; T2H = 6.92   # second move: blade swung in front of the face
T_HIT = 4.33        # blade at full extension: flash
rnd = random.Random(7)

# ---------------------------------------------------------------- easing
def cl(x, a=0., b=1.): return max(a, min(b, x))
def seg(t, a, b): return cl((t - a) / (b - a))
def smooth(x): return x * x * (3 - 2 * x)
def expo(x): return 1 if x >= 1 else 1 - 2 ** (-10 * x)
def inq(x): return x * x
def back(x, s=1.7): x -= 1; return 1 + (s + 1) * x ** 3 + s * x * x
def lerp(a, b, k): return a + (b - a) * k
def wob(t, t0, amp, freq, damp):
    return 0 if t < t0 else amp * math.exp(-damp * (t - t0)) * math.sin(2 * math.pi * freq * (t - t0))

# ---------------------------------------------------------------- materials
MATS = {}
def mat(name, col, rough=.55, emis=0., ecol=None, img=None, scale=1., bump=0., fog=False, metal=0., nvar=0.):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    p = N['Principled BSDF']; out = N['Material Output']
    p.inputs['Base Color'].default_value = (*col, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    tc = N.new('ShaderNodeTexCoord')
    if img:
        im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(img)
        im.projection = 'BOX'; im.projection_blend = .1
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3
        L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], im.inputs[0])
        L.new(im.outputs[0], p.inputs['Base Color'])
    if nvar:
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3
        mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = 1 - nvar; mr.inputs[4].default_value = 1 + nvar
        mx = N.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; mx.inputs[0].default_value = col
        L.new(tc.outputs['Object'], nz.inputs['Vector']); L.new(nz.outputs[0], mr.inputs[0])
        L.new(mr.outputs[0], mx.inputs['Scale']); L.new(mx.outputs[0], p.inputs['Base Color'])
    if bump:
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40
        b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump
        b.inputs['Distance'].default_value = .02
        L.new(tc.outputs['Object'], nz.inputs['Vector']); L.new(nz.outputs[0], b.inputs['Height'])
        L.new(b.outputs[0], p.inputs['Normal'])
    if emis:
        p.inputs['Emission Color'].default_value = (*(ecol or col), 1)
        p.inputs['Emission Strength'].default_value = emis
    if fog:
        cd = N.new('ShaderNodeCameraData'); mr = N.new('ShaderNodeMapRange')
        mr.inputs[1].default_value = 12; mr.inputs[2].default_value = 95; mr.inputs[4].default_value = .7
        em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (.02, .06, .26, 1); em.inputs[1].default_value = 1
        mix = N.new('ShaderNodeMixShader')
        L.new(cd.outputs['View Distance'], mr.inputs[0]); L.new(mr.outputs[0], mix.inputs[0])
        L.new(p.outputs[0], mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
    m.cycles.emission_sampling = 'NONE'
    MATS[name] = m
    return m

def glowmat(name, col, strength, attr=True):
    """emission + transparency; per-vertex 'a' attribute = opacity, node 'K' = global gain"""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); tr = N.new('ShaderNodeBsdfTransparent')
    mix = N.new('ShaderNodeMixShader'); k = N.new('ShaderNodeValue'); k.name = 'K'; k.outputs[0].default_value = 1
    em.inputs[0].default_value = (*col, 1); em.inputs[1].default_value = strength
    if attr:
        a = N.new('ShaderNodeAttribute'); a.attribute_name = 'a'
        mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.use_clamp = True
        L.new(a.outputs['Fac'], mu.inputs[0]); L.new(k.outputs[0], mu.inputs[1]); L.new(mu.outputs[0], mix.inputs[0])
    else: L.new(k.outputs[0], mix.inputs[0])
    L.new(tr.outputs[0], mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
    m.cycles.emission_sampling = 'NONE'
    return m

# ---------------------------------------------------------------- mesh helpers
def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o
def empty(name, parent=None):
    return link(bpy.data.objects.new(name, None), parent)
def mesh(name, verts, faces, mt, parent=None, smooth_=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    if smooth_: me.shade_smooth()
    if mt: me.materials.append(mt)
    return link(bpy.data.objects.new(name, me), parent)
def box(name, size, loc, mt, parent=None, bev=.05, taper=(1, 1), top_off=(0, 0), rot=(0, 0, 0), seg_=3):
    """taper = xy scale of the TOP face relative to the bottom"""
    x, y, z = (s / 2 for s in size); vs = []
    for sz in (-1, 1):
        kx, ky = taper if sz > 0 else (1, 1); ox, oy = top_off if sz > 0 else (0, 0)
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)): vs.append((sx * x * kx + ox, sy * y * ky + oy, sz * z))
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mesh(name, vs, f, mt, parent); o.location = loc; o.rotation_euler = rot
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg_; b.harden_normals = True; b.limit_method = 'NONE'
    else: o.data.shade_flat()
    return o
def lathe(name, prof, mt, n=24, parent=None):
    vs = []; fs = []
    for r, z in prof:
        for i in range(n): a = 2 * math.pi * i / n; vs.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(len(prof) - 1):
        for i in range(n):
            k = (i + 1) % n; fs.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    return mesh(name, vs, fs, mt, parent)
def join(objs, name):
    """bake modifiers + transforms and merge in one mesh, so houses can be instanced"""
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); mats = []
    for o in objs:
        ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev); me.transform(o.matrix_world)
        idx = []
        for mm in me.materials:
            if mm not in mats: mats.append(mm)
            idx.append(mats.index(mm))
        n0 = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: f.material_index = idx[f.material_index] if idx else 0
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for mm in mats: me.materials.append(mm)
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
    return me
def inst(me, loc, rot=(0, 0, 0), sc=(1, 1, 1)):
    o = link(bpy.data.objects.new(me.name, me)); o.location = loc; o.rotation_euler = rot; o.scale = sc; return o

# ---------------------------------------------------------------- painted textures
def tex_asanoha(path, bg, fg, lw=5):
    """original hemp-leaf star pattern, tileable"""
    s = 256; h = int(s * math.sqrt(3)); im = Image.new('RGB', (s, h), bg); d = ImageDraw.Draw(im)
    H = h / 2
    def P(i, j): return (i * s + (j % 2) * s / 2, j * H)
    for j in range(-1, 4):
        for i in range(-2, 4):
            a = P(i, j); b = (a[0] + s, a[1]); c = (a[0] + s / 2, a[1] + H); e = (a[0] + s / 2, a[1] - H)
            for tri in ((a, b, c), (a, b, e)):
                g = (sum(p[0] for p in tri) / 3, sum(p[1] for p in tri) / 3)
                for p in tri: d.line([g, p], fill=fg, width=lw)
                for k in range(3): d.line([tri[k], tri[(k + 1) % 3]], fill=fg, width=lw)
    im.save(path); return path

FS = 640
def draw_face(path, open_=1., look=(0, 0), brow=0., browy=0., mouth='flat', glow=0., mo=0.):
    """anime-ish face decal, 2x supersampled"""
    S = FS * 2; im = Image.new('RGBA', (S, S), (60, 30, 20, 0)); d = ImageDraw.Draw(im)
    u = S / 100.
    ink = (38, 22, 26, 255)
    for sx in (-1, 1):
        cx = 50 + sx * 21; cy = 47
        rw, rh = 11.5, 14.5 * max(open_, .02)
        d.ellipse([(cx - 9 + sx * 4) * u, 64 * u, (cx + 9 + sx * 4) * u, 71 * u], fill=(235, 120, 95, 90))
        if open_ > .12:
            eye = Image.new('L', (S, S), 0); ImageDraw.Draw(eye).ellipse([(cx - rw) * u, (cy - rh) * u, (cx + rw) * u, (cy + rh) * u], fill=255)
            lay = Image.new('RGBA', (S, S), (250, 250, 252, 255)); q = ImageDraw.Draw(lay)
            ix = cx + look[0] * 4.2; iy = cy + look[1] * 5; r = 8.6
            c0 = np.array((104, 58, 26)); c1 = np.array((20, 120, 255)); c = c0 + (c1 - c0) * glow
            c2 = np.array((196, 128, 52)); c3 = np.array((150, 240, 255)); cc = c2 + (c3 - c2) * glow
            q.ellipse([(ix - r) * u, (iy - r * 1.18) * u, (ix + r) * u, (iy + r * 1.18) * u], fill=ink)
            q.ellipse([(ix - r + .9) * u, (iy - r * 1.18 + .9) * u, (ix + r - .9) * u, (iy + r * 1.18 - .9) * u], fill=tuple(int(v) for v in c) + (255,))
            q.ellipse([(ix - 5.6) * u, (iy - .5) * u, (ix + 5.6) * u, (iy + 8.4) * u], fill=tuple(int(v) for v in cc) + (255,))
            q.ellipse([(ix - 4.2) * u, (iy - 5) * u, (ix + 4.2) * u, (iy + 4.6) * u], fill=(18, 12, 20, 255))
            q.ellipse([(ix - 5.8) * u, (iy - 7.6) * u, (ix - .8) * u, (iy - 2.2) * u], fill=(255, 255, 255, 255))
            q.ellipse([(ix + 2.2) * u, (iy + 3) * u, (ix + 4.8) * u, (iy + 5.6) * u], fill=(255, 255, 255, 235))
            q.rectangle([0, 0, S, (cy - rh + 2.6) * u], fill=(170, 175, 205, 255))
            im.paste(lay, (0, 0), eye)
            d.arc([(cx - rw - 1) * u, (cy - rh - 1.2) * u, (cx + rw + 1) * u, (cy + rh + 1) * u], 188, 352, fill=ink, width=int(3.1 * u))
            d.arc([(cx - rw) * u, (cy - rh) * u, (cx + rw) * u, (cy + rh) * u], 35, 145, fill=ink, width=int(.9 * u))
        else:
            d.arc([(cx - rw) * u, (cy - 5) * u, (cx + rw) * u, (cy + 7) * u], 15, 165, fill=ink, width=int(2.6 * u))
        by = 24 - browy * 4
        i_ = (cx - sx * 10, by + brow * 5); o_ = (cx + sx * 11, by - brow * 3.5 + 1.5); mid = (cx + sx * 1, by - 1.6)
        d.line([(p[0] * u, p[1] * u) for p in (i_, mid, o_)], fill=ink, width=int(4 * u), joint='curve')
        for p in (i_, o_): d.ellipse([(p[0] - 2) * u, (p[1] - 2) * u, (p[0] + 2) * u, (p[1] + 2) * u], fill=ink)
    my = 78
    if mouth == 'flat': d.line([(44 * u, my * u), (56 * u, my * u)], fill=ink, width=int(1.9 * u))
    elif mouth == 'smirk': d.arc([39 * u, (my - 10) * u, 63 * u, (my + 3) * u], 25, 140, fill=ink, width=int(2 * u))
    elif mouth == 'open':
        h = 2 + 9 * mo
        d.chord([38 * u, (my - h - 1) * u, 62 * u, (my + h) * u], 0, 180, fill=(110, 25, 35, 255), outline=ink, width=int(1.6 * u))
        d.rectangle([42 * u, (my - .8) * u, 58 * u, (my + 1.4) * u], fill=(255, 255, 255, 255))
    elif mouth == 'o': d.ellipse([46.5 * u, (my - 3.5) * u, 53.5 * u, (my + 3.5) * u], fill=(110, 25, 35, 255), outline=ink, width=int(1.5 * u))
    im.resize((FS, FS), Image.LANCZOS).save(path)

# ================================================================= BUILD
R = {}      # rig / animated things
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    build_world(sc); build_env(); build_hero(); build_fx(); build_cam(sc)

def build_world(sc):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    N = w.node_tree.nodes; L = w.node_tree.links; bg = N['Background']
    tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); cr = N.new('ShaderNodeValToRGB')
    L.new(tc.outputs['Generated'], sx.inputs[0]); L.new(sx.outputs['Z'], cr.inputs[0])
    e = cr.color_ramp.elements; e[0].position = 0; e[0].color = (.10, .13, .42, 1); e[1].position = .65; e[1].color = (.006, .022, .15, 1)
    e2 = e.new(.22); e2.color = (.022, .07, .36, 1)
    vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 70
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .035; mr.inputs[2].default_value = .11
    mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0
    wn = N.new('ShaderNodeMath'); wn.operation = 'MULTIPLY'; sp = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Generated'], vo.inputs['Vector']); L.new(vo.outputs['Distance'], mr.inputs[0])
    L.new(vo.outputs['Color'], sp.inputs[0]); L.new(mr.outputs[0], wn.inputs[0]); L.new(sp.outputs[0], wn.inputs[1])
    ad = N.new('ShaderNodeMixRGB'); ad.blend_type = 'ADD'; ad.inputs[0].default_value = 1
    L.new(cr.outputs[0], ad.inputs[1]); L.new(wn.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 1.0
    R['bg'] = bg
    def light(name, kind, loc, rot_to, energy, col, size=1):
        l = bpy.data.lights.new(name, kind); l.energy = energy; l.color = col
        if kind == 'AREA': l.size = size
        elif kind == 'POINT': l.shadow_soft_size = size
        o = link(bpy.data.objects.new(name, l)); o.location = loc
        if rot_to is not None: o.rotation_euler = (V(rot_to) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
        return o
    R['light'] = light
    R['key'] = light('key', 'AREA', (-4.4, -4.2, 5.0), (0, 0, 1.4), 330, (1, .88, .78), 1.8)
    R['rim'] = light('rim', 'AREA', (3.2, 4.0, 5.0), (0, 0, 1.5), 520, (.42, .60, 1), 1.6)
    R['fill'] = light('fill', 'AREA', (5, -5, 2.0), (0, 0, 1.2), 90, (.45, .5, 1), 4)

def roof(name, L_, D, H, mt):
    ny = int(L_ / .035); nx = 26; vs = []; fs = []
    for side in (-1, 1):
        b = len(vs)
        for i in range(nx + 1):
            u = i / nx; z = H * (1 - u) ** 1.55; x = side * D * u
            for j in range(ny + 1):
                y = -L_ / 2 + L_ * j / ny; e = abs(y) / (L_ / 2)
                rib = .055 * abs(math.cos(math.pi * y / .26)) ** .6
                row = .035 * ((u * 8) % 1)
                vs.append((x, y, z + rib + row + .30 * e ** 5 * (.4 + u)))
        for i in range(nx):
            for j in range(ny):
                a = b + i * (ny + 1) + j; q = (a, a + 1, a + ny + 2, a + ny + 1); fs.append(q if side < 0 else q[::-1])
    return mesh(name, vs, fs, mt)

def build_env():
    wood = mat('wood', (.10, .035, .022), .6, fog=True, nvar=.35); wood2 = mat('wood2', (.20, .07, .04), .6, fog=True, nvar=.3)
    wall = mat('wall', (.42, .25, .17), .8, fog=True); teal = mat('teal', (.018, .10, .16), .35, fog=True, nvar=.3)
    red = mat('red', (.62, .025, .018), .35, fog=True, nvar=.12); black = mat('black', (.02, .018, .025), .4, fog=True)
    paper = mat('paper', (1, .55, .22), .8, emis=.95, ecol=(1, .36, .08)); gold = mat('gold', (.9, .55, .12), .3, metal=.8)
    # ---- ground: wet flagstones
    g = mat('stone', (.2, .2, .26), .4); nt = g.node_tree; N = nt.nodes; L = nt.links; p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.25, 1.0, 1)
    L.new(tc.outputs['Object'], mp.inputs[0])
    ve = N.new('ShaderNodeTexVoronoi'); ve.feature = 'DISTANCE_TO_EDGE'; vc = N.new('ShaderNodeTexVoronoi')
    for v_ in (ve, vc): v_.inputs['Scale'].default_value = 1.15; v_.inputs['Randomness'].default_value = .75; L.new(mp.outputs[0], v_.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs[1].default_value = .012; mr.inputs[2].default_value = .06; L.new(ve.outputs[0], mr.inputs[0])
    sp = N.new('ShaderNodeSeparateXYZ'); L.new(vc.outputs['Color'], sp.inputs[0])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.15, .13, .20, 1); cr.color_ramp.elements[1].color = (.34, .28, .33, 1)
    L.new(sp.outputs[0], cr.inputs[0])
    mx = N.new('ShaderNodeMixRGB'); mx.inputs[1].default_value = (.025, .03, .04, 1); L.new(mr.outputs[0], mx.inputs[0]); L.new(cr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], p.inputs['Base Color'])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.3; nz.inputs['Detail'].default_value = 5; L.new(tc.outputs['Object'], nz.inputs['Vector'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs[1].default_value = .35; rr.inputs[2].default_value = .65; rr.inputs[3].default_value = .14; rr.inputs[4].default_value = .5
    L.new(nz.outputs[0], rr.inputs[0]); L.new(rr.outputs[0], p.inputs['Roughness'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 9; n2.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], n2.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .22; L.new(n2.outputs[0], ad.inputs[0]); L.new(mr.outputs[0], ad.inputs[2])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .7; bp.inputs['Distance'].default_value = .05; L.new(ad.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], p.inputs['Normal'])
    mesh('ground', [(-60, -20, 0), (60, -20, 0), (60, 90, 0), (-60, 90, 0)], [(0, 1, 2, 3)], g, smooth_=False)
    # ---- house (street side = -X face, instanced / mirrored)
    def house(seed):
        r = random.Random(seed); o = []
        W = 4.4
        o.append(box('b', (2.6, W, 2.5), (0, 0, 1.25), wall, bev=0)); o.append(box('b', (2.2, W - .3, 1.9), (.1, 0, 3.6), wall, bev=0))
        for z in (.12, 2.45): o.append(box('b', (2.75, W + .1, .2), (0, 0, z), wood, bev=.02, seg_=1))
        for y in np.linspace(-W / 2, W / 2, 5):
            o.append(box('b', (.16, .16, 2.5), (-1.32, y, 1.25), wood, bev=.02, seg_=1)); o.append(box('b', (.13, .13, 1.9), (-1.02, y * .93, 3.6), wood, bev=.02, seg_=1))
        for k in range(4):
            y = -W / 2 + W / 8 + k * W / 4
            for x, z, h, on in ((-1.31, 1.25, 1.75, r.random() < .8), (-1.01, 3.6, 1.0, r.random() < .7)):
                o.append(box('b', (.04, .86, h), (x, y, z), paper if on else wood2, bev=0))
                for q in (-.29, 0, .29): o.append(box('b', (.05, .03, h), (x - .02, y + q, z), wood, bev=0))
                for q in np.linspace(-h / 2, h / 2, 5): o.append(box('b', (.05, .9, .03), (x - .02, y, z + q), wood, bev=0))
        rf = roof('r', W + 1.0, 1.9, 1.35, teal); rf.location = (.1, 0, 4.55); o.append(rf)
        rf = roof('r', W + .7, 1.0, .5, teal); rf.location = (-1.15, 0, 2.5); o.append(rf)
        o.append(box('b', (.26, W + 1.1, .26), (.1, 0, 5.95), black, bev=.05));
        bpy.context.view_layer.update(); return join(o, 'house%d' % seed)
    hs = [house(1), house(2), house(3)]
    for i, y in enumerate((.5, 5.9, 11.3)):
        inst(hs[i % 3], (4.0 + .10 * i, y + 1.2, 0)); inst(hs[(i + 1) % 3], (-4.0 - .10 * i, y + 2.0, 0), (0, 0, math.pi))
    # ---- torii
    def torii():
        o = []
        for s in (-1, 1):
            c = lathe('c', [(.34, 0), (.32, 5.6)], red); c.location = (s * 2.9, 0, 0); c.rotation_euler = (0, -s * .04, 0); o.append(c)
            c = lathe('c', [(.44, 0), (.44, .7), (.40, .74), (.3, .74)], black); c.location = (s * 2.9, 0, 0); o.append(c)
        o.append(box('n', (7.0, .3, .42), (0, 0, 4.4), red, bev=.04))
        for z, h, ln, mt_ in ((5.62, .34, 7.6, red), (5.98, .34, 8.6, black)):
            n = 24; vs = []; fs = []
            for i in range(n + 1):
                x = -ln / 2 + ln * i / n; b = .55 * (abs(x) / (ln / 2)) ** 2.6; w = .3
                vs += [(x, -w, z + b), (x, w, z + b), (x, w, z + b + h), (x, -w, z + b + h)]
            for i in range(n):
                a = i * 4
                for q in range(4): fs.append((a + q, a + 4 + q, a + 4 + (q + 1) % 4, a + (q + 1) % 4))
            fs += [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]
            o.append(mesh('k', vs, fs, mt_, smooth_=False))
        o.append(box('p', (.75, .14, 1.0), (0, -.2, 5.0), gold, bev=.03)); o.append(box('p', (.6, .16, .85), (0, -.22, 5.0), black, bev=.02))
        o.append(box('p', (.09, .2, .5), (0, -.24, 5.0), gold, bev=.01)); o.append(box('p', (.4, .2, .09), (0, -.24, 5.05), gold, bev=.01))
        bpy.context.view_layer.update(); return join(o, 'torii')
    to = torii(); [inst(to, (0, 15.5 + 6 * i, [0, .9, 2.1, 3.5, 5.2][i]), sc=(1.02, 1.1, 1.3)) for i in range(5)]
    # ---- mountain
    n = 90; vs = []; fs = []
    for j in range(n + 1):
        for i in range(n + 1):
            x = (i / n - .5) * 120; y = (j / n - .5) * 60; d = math.hypot(x * .85, y * 1.6) / 36
            h = 52 * max(0, 1 - d) ** 1.25; nn = noise.fractal(V((x, y, 3)) * .085, 1, 2, 6)
            vs.append((x + 5, y + 95, h * (1 + .42 * nn) + 3 * nn - 1))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; fs.append((a, a + 1, a + n + 2, a + n + 1))
    mm = mat('mount', (.16, .22, .50), .9); R['light']('sun', 'SUN', (0, 0, 50), (40, 60, 0), .9, (.6, .75, 1))
    mesh('mount', vs, fs, mm, smooth_=False)
    # ---- moon
    mo = mat('moon', (0, 0, 0), 1, emis=1.0, ecol=(.93, .95, .86)); o = lathe('moon', [(0, 0), (5.2, 0)], mo, 64); o.location = (-17, 130, 47); o.rotation_euler = (V((0, -6, 1)) - o.location).to_track_quat('Z', 'Y').to_euler()
    # ---- pines
    pine = mat('pine', (.012, .05, .055), .8, fog=True); o = []
    for k in range(7):
        z = 1.0 + k * .95; r_ = 1.75 * (1 - k / 7.6); vs = [(0, 0, z + 1.5)]; m_ = 22
        for i in range(m_): a = 2 * math.pi * i / m_; q = r_ * (1 if i % 2 else .62) * rnd.uniform(.85, 1.1); vs.append((q * math.cos(a), q * math.sin(a), z - .25 * (i % 2)))
        o.append(mesh('p', vs, [(0, 1 + i, 1 + (i + 1) % m_) for i in range(m_)], pine, smooth_=False))
    bpy.context.view_layer.update(); pm = join(o, 'pine')
    for i in range(70):
        s = rnd.choice((-1, 1)); y = rnd.uniform(20, 52); x = s * rnd.uniform(6.0 , 24); k = rnd.uniform(.9, 1.7); inst(pm, (x, y, 0), (0, 0, rnd.uniform(0, 6)), (k, k, k * rnd.uniform(1, 1.3)))
    # ---- cherry trees
    pk = mat('pk', (.90, .30, .48), .7, fog=True, nvar=.25); pk2 = mat('pk2', (1, .52, .66), .7, fog=True); bark = mat('bark', (.07, .035, .03), .8, fog=True)
    o = [lathe('t', [(.26, 0), (.18, .8), (.14, 1.7), (.1, 2.6)], bark, 10)]
    for a in range(5):
        b = lathe('t', [(.1, 0), (.05, 1.5)], bark, 8); b.location = (0, 0, 1.5); b.rotation_euler = (0, .85, a * 1.26); o.append(b)
    vs = []; fs = []; blobs = []
    for a in range(16):
        th = a * 2.4; rr_ = 1.35 * math.sqrt(a / 16); blobs.append((V((rr_ * math.cos(th), rr_ * math.sin(th), 2.9 + .75 * (1 - rr_ / 1.4) + rnd.uniform(-.2, .2))), rnd.uniform(.5, .78)))
    for c, r_ in blobs:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r_ * .9, location=c); q = bpy.context.object; q.data.materials.append(pk); o.append(q)
        for k in range(420):
            n_ = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); c2 = c + n_ * r_ * rnd.uniform(.88, 1.12)
            t1 = (n_ + V((rnd.gauss(0, .7), rnd.gauss(0, .7), rnd.gauss(0, .7)))).normalized().orthogonal().normalized(); t2 = n_.cross(t1).normalized(); s = rnd.uniform(.05, .085); b = len(vs)
            vs += [c2 - t1 * s, c2 - t2 * s * .7, c2 + t1 * s, c2 + t2 * s * .7]; fs.append((b, b + 1, b + 2, b + 3))
    o.append(mesh('lv', vs, fs, pk2, smooth_=False)); bpy.context.view_layer.update(); tr = join(o, 'cherry')
    for x, y, k in ((-2.55, 1.6, .62), (3.0, 14.2, 1.0), (-3.2, 14.6, 1.05), (-6.0, 21, 1.6), (6.2, 22, 1.6)): inst(tr, (x, y, 0), (0, 0, x), (k,) * 3)
    # ---- lantern strings
    def lantern(col, tall, nm):
        em = mat('lan' + nm, col, .6, emis=1.05, ecol=col); prof = []; k = 40
        for i in range(k + 1):
            u = i / k; z = (u - .5) * (.62 if tall else .5)
            r_ = (.20 * (1 - abs(2 * u - 1) ** 6) ** .5 if tall else .29 * math.sqrt(max(0, 1 - (2 * u - 1) ** 2 * .9))) ; r_ = max(r_, .09) + .010 * math.cos(u * 2 * math.pi * 9)
            prof.append((r_, z - .42))
        o = [lathe('l', prof, em, 20)]
        for s in (-1, 1): z = s * (.32 if tall else .26) - .42; o.append(lathe('l', [(.0, z - .03), (.11, z - .03), (.11, z + .03), (0, z + .03)], black, 16))
        o.append(lathe('l', [(.008, -.12), (.008, .02)], black, 6)); z = -.72 if not tall else -.78
        o.append(lathe('l', [(.012, z + .1), (.03, z), (.035, z - .16)], gold, 8)); bpy.context.view_layer.update(); return join(o, 'lan' + nm)
    lr = lantern((.95, .045, .02), False, 'r'); lo = lantern((1, .36, .05), True, 'o'); R['lan'] = []
    for si, y in enumerate((-1.2, 1.9, 5.0, 8.6)):
        a = V((-3.0, y, 4.35)); b = V((3.0, y + .5, 4.35)); sag = .6; pts = []
        for i in range(25): u = i / 24; q = a.lerp(b, u); q.z -= sag * 4 * u * (1 - u); pts.append(q)
        cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .012; sp_ = cu.splines.new('POLY'); sp_.points.add(24)
        for i, q in enumerate(pts): sp_.points[i].co = (*q, 1)
        cu.materials.append(black); link(bpy.data.objects.new('s', cu))
        for i in range(6):
            u = (i + .5 + (.25 if si % 2 else -.1)) / 6; q = a.lerp(b, u); q.z -= sag * 4 * u * (1 - u); s = rnd.uniform(.9, 1.15)
            o = inst(lr if (i + si) % 2 else lo, q, (0, 0, rnd.uniform(0, 6)), (s,) * 3); R['lan'].append((o, rnd.uniform(0, 6), rnd.uniform(.3, .5), q.copy()))
        if si < 5:
            for x in (-1.7, 1.7)[si % 2::2] if si > 2 else (-1.7, 1.7): R['light']('lp', 'POINT', (x, y - .1, 3.0), None, 60, (1, .36, .12), .3)
    # ---- stone lanterns / props at street level
    st = mat('st', (.2, .21, .26), .8, nvar=.3); o = [box('s', (.5, .5, .2), (0, 0, .1), st), box('s', (.24, .24, .8), (0, 0, .55), st), box('s', (.5, .5, .12), (0, 0, 1.0), st), box('s', (.34, .34, .34), (0, 0, 1.2), paper, bev=.02), box('s', (.72, .72, .26), (0, 0, 1.5), st, taper=(.3, .3))]
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): o.append(box('s', (.07, .07, .36), (a * .17, b * .17, 1.2), st, bev=.01))
    bpy.context.view_layer.update(); sl = join(o, 'slan')
    for x, y in ((-1.75, 4.6), (1.75, 2.9), (-1.8, 10.5), (1.8, 9)): inst(sl, (x, y, 0))
    for x, y in ((-1.75, 4.6), (1.75, 2.9)): R['light']('sp', 'POINT', (x * .86, y - .5, 1.2), None, 22, (1, .45, .15), .15)

def build_hero():
    pat = tex_asanoha(TMP + '/asa.png', (238, 230, 214), (52, 70, 150)); pat2 = tex_asanoha(TMP + '/asa2.png', (26, 32, 74), (52, 62, 120), 4)
    skin = mat('skin', (.72, .38, .22), .5); skin.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = 0.0
    haori = mat('haori', (.9, .87, .8), .75, img=pat, scale=4.2, bump=.25); hak = mat('hak', (.05, .06, .18), .75, img=pat2, scale=5, bump=.25)
    inner = mat('inner', (.10, .13, .42), .7, bump=.2); trim = mat('trim', (.06, .08, .28), .6); scarf = mat('scarf', (.95, .16, .03), .7, bump=.3)
    hair = mat('hair', (.022, .016, .040), .42, bump=.04); obi = mat('obi', (.80, .42, .06), .5, bump=.2); black = MATS['black']; white = mat('white', (.85, .85, .85), .6)
    gold = MATS['gold']; straw = mat('straw', (.62, .42, .2), .8)
    root = empty('root'); hip = empty('hip', root); tor = empty('torso', hip); head = empty('head', tor)
    R.update(root=root, hip=hip, tor=tor, head=head)
    # legs / hakama (pleated trapezoids) - on root, feet stay planted
    for s in (-1, 1):
        f = empty('leg%d' % s, root); R['leg%d' % s] = f; f.location = (s * .27, 0, 0)
        box('sandal', (.34, .5, .07), (0, -.05, .035), straw, f, .02); box('foot', (.28, .42, .14), (0, -.05, .13), white, f, .04)
        box('hk', (.62, .62, .72), (0, 0, .52), hak, f, .05, taper=(.76, .74), top_off=(-s * .04, 0))
        for k in range(4): box('pl', (.035, .03, .66), (-.2 + k * .133, -.285, .50), trim, f, .012, rot=(-.11, 0, (k - 1.5) * .0), seg_=2)
    # torso (origin at the hips z=.85)
    box('tb', (.92, .54, .86), (0, 0, .43), haori, tor, .07, taper=(1.0, .95))
    box('in', (.40, .03, .80), (0, -.265, .45), inner, tor, .012)
    for s in (-1, 1):
        box('co', (.10, .05, .62), (s * .115, -.275, .62), white, tor, .015, rot=(0, s * .34, 0)); box('ct', (.09, .055, .90), (s * .235, -.272, .42), trim, tor, .015, rot=(0, s * .03, 0))
    box('obi', (.96, .58, .17), (0, 0, .10), obi, tor, .04); box('obk', (.2, .1, .2), (-.13, -.31, .10), obi, tor, .04)
    for s in (-1, 1): box('obt', (.075, .04, .32), (-.13 + s * .06, -.315, -.08), obi, tor, .015, rot=(0, -s * .2, 0))
    box('hem', (.98, .60, .30), (0, .02, -.08), haori, tor, .05, taper=(.95, .92))
    # scarf wrap
    box('sw', (.66, .56, .20), (0, -.01, .93), scarf, tor, .08); box('sw2', (.60, .52, .16), (.02, -.03, 1.03), scarf, tor, .07, rot=(.05, .06, 0))
    # head
    head.location = (0, 0, 1.06)
    box('hd', (.80, .68, .70), (0, 0, .37), skin, head, .11, seg_=5)
    for s in (-1, 1): box('ear', (.08, .16, .18), (s * .42, .02, .34), skin, head, .035)
    dm = bpy.data.materials.new('face'); dm.use_nodes = True; N = dm.node_tree.nodes; L = dm.node_tree.links; p = N['Principled BSDF']; p.inputs['Roughness'].default_value = .35
    R['facefile'] = TMP + '/face_%d.png' % PID; draw_face(R['facefile'])
    im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(R['facefile']); im.extension = 'CLIP'; R['facenode'] = im; L.new(im.outputs[0], p.inputs['Base Color']); L.new(im.outputs[1], p.inputs['Alpha'])
    L.new(im.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .06
    fc = mesh('fc', [(-.35, -.3425, .03), (.35, -.3425, .03), (.35, -.3425, .73), (-.35, -.3425, .73)], [(0, 1, 2, 3)], dm, head, False)
    uv = fc.data.uv_layers.new();
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    # hair: chunky blocks
    box('h0', (.90, .60, .30), (0, .08, .70), hair, head, .10); box('h1', (.90, .24, .66), (0, .30, .42), hair, head, .09)
    for s in (-1, 1): box('hs', (.12, .40, .44), (s * .42, .14, .56), hair, head, .045); box('hl', (.11, .13, .36), (s * .405, -.27, .56), hair, head, .04, taper=(1.1, 1.1), rot=(0, 0, 0))
    for i, (x, w, h, r_) in enumerate(((-.30, .22, .22, .25), (-.12, .22, .27, .12), (.07, .22, .20, -.18), (.26, .24, .25, -.3))): box('fr', (w, .12, h), (x, -.335, .75 - h * .25), hair, head, .045, taper=(1.15, 1), rot=(.08, r_, 0))
    for i, (x, y, r1, r2, h) in enumerate(((-.3, 0, -.5, .1, .28), (-.1, -.12, -.15, .3, .3), (.14, -.06, .25, .2, .32), (.34, .06, .6, 0, .26), (0, .16, 0, -.4, .3), (-.24, .24, -.4, -.5, .26), (.24, .26, .4, -.5, .28))): box('sp', (.25, .25, h), (x, y, .88), hair, head, .05, taper=(.35, .35), rot=(-r2, r1, 0))
    tk = empty('tk', head); tk.location = (0, .24, .92); R['tk'] = tk; box('tb1', (.15, .15, .1), (0, 0, .03), scarf, tk, .03); box('tk1', (.26, .26, .34), (0, .03, .22), hair, tk, .08, taper=(1.25, 1.25), rot=(-.3, 0, 0))
    # arms: local origin at the shoulder, arm along -Z
    for nm in ('armR', 'armL'):
        a = empty(nm); R[nm] = a
        box('sl', (.40, .44, .60), (0, 0, -.27), haori, a, .06, taper=(.80, .80)); box('cu', (.425, .465, .07), (0, 0, -.555), trim, a, .025)
        box('fa', (.22, .22, .22), (0, 0, -.62), skin, a, .04); box('hn', (.27, .29, .25), (0, 0, -.80), skin, a, .065)
    # scarf tails (rebuilt every frame)
    NS = 18; R['tails'] = []
    for k in range(2):
        vs = [(0, 0, 0)] * ((NS + 1) * 3); fs = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(NS) for j in range(2)]
        o = mesh('tail', vs, fs, scarf); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .035; so.offset = 0; R['tails'].append(o)
    R['NS'] = NS
    # sheath (on the torso)
    sh = empty('sheath', tor); R['sheath'] = sh
    box('sy', (.085, .13, 1.22), (0, 0, .61 + .02), mat('saya', (.045, .012, .02), .2), sh, .03); box('sm', (.105, .15, .07), (0, 0, .04), gold, sh, .02); box('se', (.105, .15, .09), (0, 0, 1.2), gold, sh, .03)
    # sword: grip centred on origin, blade along +Z
    sw = empty('sword'); R['sword'] = sw
    box('gr', (.075, .095, .40), (0, 0, -.02), mat('grip', (.04, .06, .2), .6, bump=.4), sw, .025)
    for k in range(5): box('gw', (.085, .055, .055), (0, 0, -.17 + k * .075), white, sw, .01, rot=(math.pi / 4, 0, 0))
    box('pm', (.09, .11, .06), (0, 0, -.235), gold, sw, .025); g = lathe('gd', [(0, .175), (.14, .175), (.15, .19), (.15, .205), (.14, .22), (0, .22)], gold, 28, sw); g.scale = (.85, 1.1, 1)
    bl = empty('blade', sw); bl.location = (0, 0, .215); R['blade'] = bl
    n = 40; Lb = 1.45; vs = []; fs = []
    for i in range(n + 1):
        u = i / n; z = Lb * u; c = .10 * u * u; w = .078 * (1 if u < .9 else max(.02, (1 - u) / .1) ** .6); y0 = c - w * .0
        vs += [(-.014, y0 + .03 - .06 * 0, z), (.014, y0 + .03, z), (.016, y0 - .01, z), (0, y0 - 2 * w + .03, z), (-.016, y0 - .01, z)]
    for i in range(n):
        for q in range(5): a = i * 5; fs.append((a + q, a + (q + 1) % 5, a + 5 + (q + 1) % 5, a + 5 + q))
    m = mat('steel', (.75, .8, .9), .18, metal=1.0); N = m.node_tree.nodes; L = m.node_tree.links; p = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0])
    fr = N.new('ShaderNodeValue'); fr.name = 'front'; ga = N.new('ShaderNodeValue'); ga.name = 'gain'
    su = N.new('ShaderNodeMath'); su.operation = 'SUBTRACT'; L.new(fr.outputs[0], su.inputs[0]); L.new(sp.outputs[2], su.inputs[1])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = .16; L.new(su.outputs[0], mr.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(mr.outputs[0], mu.inputs[0]); L.new(ga.outputs[0], mu.inputs[1])
    p.inputs['Emission Color'].default_value = (.02, .17, 1, 1); L.new(mu.outputs[0], p.inputs['Emission Strength']); R['steel'] = m
    mesh('bl', vs, fs, m, bl); R['Lb'] = Lb

def dynmesh(name, nseg, mt, cross=1):
    c = cross + 1; vs = [(0, 0, 0)] * ((nseg + 1) * c); fs = [(i * c + j, i * c + j + 1, i * c + c + j + 1, i * c + c + j) for i in range(nseg) for j in range(cross)]
    o = mesh(name, vs, fs, mt); o.data.attributes.new('a', 'FLOAT', 'POINT'); return o
def setmesh(o, co, a=None):
    me = o.data; me.vertices.foreach_set('co', np.asarray(co, np.float32).ravel())
    if a is not None: me.attributes['a'].data.foreach_set('value', np.asarray(a, np.float32).ravel())
    me.update()

def build_fx():
    R['trailm'] = glowmat('trail', (.03, .24, 1), 1.8); R['trail'] = dynmesh('trail', 48, R['trailm'], 4)
    R['heliM'] = glowmat('heli', (.03, .26, 1), 1.6); R['heli'] = [dynmesh('heli%d' % i, 90, R['heliM'], 4) for i in range(2)]
    R['ringm'] = glowmat('ring', (.06, .4, 1), 1.8); R['ring'] = dynmesh('ring', 96, R['ringm'], 4)
    l = R['light']; R['bl1'] = l('bl1', 'POINT', (0, 0, 0), None, 0, (.10, .42, 1), .12); R['bl2'] = l('bl2', 'POINT', (0, 0, 0), None, 0, (.10, .42, 1), .12)
    # petals
    pm = mat('petal', (1, .45, .62), .6, emis=.25, ecol=(1, .3, .5)); vs = []; n = 5
    me = bpy.data.meshes.new('pet'); me.from_pydata([(-.5, 0, 0), (-.15, -.32, .08), (.4, -.2, .02), (.5, 0, -.04), (.4, .2, .02), (-.15, .32, .08)], [], [(0, 1, 2, 3, 4, 5)]); me.materials.append(pm)
    R['pet'] = []
    for i in range(85):
        o = inst(me, (0, 0, 0)); R['pet'].append((o, V((rnd.uniform(-3.4, 3.4), rnd.uniform(-4.2, 7), rnd.uniform(0, 5.2))), rnd.uniform(.35, .7), rnd.uniform(0, 6.28), V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized(), rnd.uniform(1.5, 4), rnd.uniform(.06, .10)))
    # sparks
    sm = mat('spark', (0, 0, 0), 1, emis=1.8, ecol=(.12, .42, 1)); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); q = bpy.context.object; q.data.shade_smooth(); q.data.materials.append(sm); sme = q.data; bpy.data.objects.remove(q)
    R['spk'] = [(inst(sme, (0, 0, -5)), rnd.uniform(0, 6.28), rnd.uniform(0, 1), rnd.uniform(.5, 1.3), rnd.uniform(.009, .024), rnd.uniform(1.2, 4.2), rnd.uniform(.2, 1.3)) for i in range(70)]

def build_cam(sc):
    c = bpy.data.cameras.new('cam'); o = link(bpy.data.objects.new('cam', c)); sc.camera = o; c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; c.dof.use_dof = True; R['cam'] = o; c.clip_end = 400

# ================================================================= ANIMATION
SH_LOC = V((.24, -.45, .16))                       # sheath mouth on the belt (torso space)
SH_DIR = V((.86, .30, -.42)).normalized()          # towards the sheath tip
def body(t):
    """hip height offset, twist, lean, side, head"""
    br = math.sin(t * 2 * math.pi / 2.6)
    dip = -.02 * smooth(seg(t, 1.2, 2.4)) - .10 * smooth(seg(t, 3.3, 3.85)) - .06 * smooth(seg(t, 3.9, 4.10))
    rel = expo(seg(t, T_DRAW + .03, T_DRAW + .5)); dip = dip * (1 - rel) + wob(t, T_HIT, -.07, 2.1, 5)
    tw = .10 + .12 * smooth(seg(t, 3.2, 3.8)) + .16 * smooth(seg(t, 3.9, 4.10)); tw = lerp(tw, -.34, back(seg(t, T_DRAW, T_DRAW + .38), 1.4)) if t > T_DRAW else tw
    if t >= CUT4: tw = lerp(-.30, -.16, smooth(seg(t, CUT4, 7)))
    lean = .02 + .10 * smooth(seg(t, 3.2, 4.05)); lean = lerp(lean, -.05, expo(seg(t, T_DRAW, T_DRAW + .4)))
    return dip + .008 * br, tw, lean, br
def tor_mat(t):
    dip, tw, lean, br = body(t)
    s = 1 + .010 * br - .35 * dip * 0
    return M.Translation((0, 0, .85 + dip)) @ M.Rotation(tw, 4, 'Z') @ M.Rotation(lean, 4, 'X') @ M.Diagonal((1 / math.sqrt(s), 1 / math.sqrt(s), s, 1))
def aim(d, up=V((0, -1, 0))):
    """rotation with local Z along d and local -Y (cutting edge) as close as possible to 'up'"""
    z = d.normalized(); y = -(up - z * up.dot(z)); y.normalize(); x = y.cross(z); return M((x, y, z)).transposed()
UPP = V((-.92, -.52, 1.92)); UPD = V((-.20, -.10, 1)).normalized()
def sword(t):
    """world hand position, blade direction, exposed length 0..1"""
    T = tor_mat(t); m = T @ SH_LOC; d = (T.to_3x3() @ SH_DIR).normalized(); base = m - d * .235
    slip = .30 * back(seg(t, T_CLICK, T_CLICK + .16), 2.2) + .05 * smooth(seg(t, 3.2, 3.9)) - .05 * smooth(seg(t, 3.93, 4.09))
    if t <= T_DRAW:
        return base - d * slip, d, cl(slip / R_LB)
    # big arc: slide out, sweep in front of the body, up to camera-left
    k = seg(t, T_DRAW, T_HIT + .02); k = k * k * (3 - 2 * k) * .35 + .65 * k ** 1.5 if k < 1 else 1
    P0 = base - d * .30; P1 = V((-.35, -1.12, 1.02)); P2 = V((-1.0, -.92, 1.30)); P3 = UPP
    q = 1 - k; H = P0 * q ** 3 + P1 * 3 * q * q * k + P2 * 3 * q * k * k + P3 * k ** 3
    dirs = [d, V((.75, -.62, -.02)).normalized(), V((-.35, -.92, .12)).normalized(), V((-.93, -.18, .42)).normalized(), UPD]
    f = k * (len(dirs) - 1); i = min(int(f), len(dirs) - 2); D = dirs[i].slerp(dirs[i + 1], f - i)
    a = t - T_HIT                                                 # follow-through: overshoot, settle, then float
    if a > 0:
        D = (M.Rotation(wob(t, T_HIT, -.38, 2.0, 5.5), 3, 'Y') @ D).normalized(); H = H + V((wob(t, T_HIT, -.05, 2.0, 5.5), 0, wob(t, T_HIT, .07, 1.7, 5) + .012 * math.sin(a * 2.4)))
        D = (D + V((.02 * math.sin(a * 1.7), 0, 0))).normalized()
    if t > 6.45:
        an = smooth(seg(t, 6.45, T2)); D = (M.Rotation(-.30 * an, 3, 'Y') @ D).normalized(); H = H + V((-.05, .06, .10)) * an
        k = seg(t, T2, T2H); k = k ** 1.4 if k < 1 else 1; E_ = V((.95, -.10, .11)).normalized(); mid = V((.45, -.62, .62)).normalized()
        D = (D.slerp(mid, k * 2) if k < .5 else mid.slerp(E_, k * 2 - 1)) if k > 0 else D
        H = H.lerp(V((-.80, -.98, 1.50)), k) + V((0, -.25, .10)) * math.sin(math.pi * k)
        if t > T2H: D = (M.Rotation(wob(t, T2H, .22, 2.3, 6), 3, 'Y') @ D).normalized(); H = H + V((0, 0, wob(t, T2H, -.06, 2.0, 5) + .010 * math.sin((t - T2H) * 2.6)))
    return H, D, cl((.30 + 1.3 * seg(t, T_DRAW, T_DRAW + .11)) / R_LB)
R_LB = 1.45
def gain(t):
    """blade light: 0 asleep, leak, flash, sustained pulse"""
    g = .55 * smooth(seg(t, T_CLICK, T_CLICK + .2)) + .55 * smooth(seg(t, 3.2, 3.9)); g += (.12 * math.sin(t * 38) * g if T_CLICK < t < T_DRAW else 0)
    if t > T_DRAW: g = 1.0 + 1.5 * smooth(seg(t, T_DRAW, T_HIT));
    if t > T_HIT: g = 1.25 + 2.4 * math.exp(-(t - T_HIT) * 5) + .14 * math.sin((t - T_HIT) * 6.5) + (1.1 * math.exp(-(t - T2H) * 5) if t > T2H else .5 * seg(t, T2, T2H))
    return g
def face(t):
    blink = lambda c: max(0, 1 - abs(t - c) / .09)
    s = dict(open_=1, look=(0, 0), brow=0, browy=0, mouth='flat', glow=0, mo=0)
    if t < CUT2: s['open_'] = .92 * (1 - blink(.75)); s['look'] = (.0 + .5 * smooth(seg(t, 1.35, 1.6)), .75 * smooth(seg(t, 1.35, 1.6))); s['brow'] = .15
    elif t < CUT3:
        k = smooth(seg(t, T_CLICK, T_CLICK + .1)); w = smooth(seg(t, 3.45, 3.65))
        s.update(open_=lerp(.8, 1.12, k) * lerp(1, .62, w), look=(lerp(.5, 0, w), lerp(.85, .05, w)), brow=lerp(lerp(.1, -.25, k), 1., w), browy=lerp(0, 1, k) * (1 - w), mouth='o' if k > .5 and w < .5 else 'flat', glow=.15 * k + .3 * w)
    elif t < CUT4: s.update(open_=.68 if t < T_HIT else lerp(.68, .95, seg(t, T_HIT, T_HIT + .2)), brow=1, mouth='open' if t > T_DRAW else 'flat', mo=.55 + .3 * smooth(seg(t, T_DRAW, T_HIT)), glow=lerp(.45, 1, seg(t, T_DRAW, T_HIT)))
    else:
        k = smooth(seg(t, 5.9, 6.15)); s.update(open_=lerp(1.0, .82, k) * (1 - .14 * smooth(seg(t, T2, T2H))) * (1 - blink(6.70)), brow=lerp(.35, .75, k) + .35 * smooth(seg(t, T2, T2H)), browy=.3 * (1 - k), mouth='open' if t < 5.95 else 'smirk', mo=.35, glow=1, look=(lerp(-.45, 0, k), lerp(-.35, 0, k)))
    s['open_'] = max(0, s['open_']); return s
def camera(t):
    if t < CUT2: k = seg(t, 0, CUT2); k = .5 * k + .5 * smooth(k); return V((lerp(1.0, .45, k), lerp(-8.6, -6.2, k), lerp(1.0, 1.25, k))), V((0, 0, lerp(1.95, 1.72, k))), 44, 2.8
    if t < CUT3: k = smooth(seg(t, CUT2, CUT3)); return V((lerp(1.25, .95, k), lerp(-4.0, -3.3, k), lerp(1.05, 1.12, k))), V((.10, -.15, lerp(1.50, 1.56, k))), 46, 2.8
    if t < CUT4:
        k = expo(seg(t, T_DRAW, T_DRAW + .8)); a = smooth(seg(t, CUT3, T_DRAW)); p = V((.35 - .1 * k, lerp(lerp(-5.0, -4.7, a), -6.3, k), lerp(1.2, .95, k))); q = V((lerp(0, -.28, k), 0, lerp(1.45, 1.80, k)))
        if t > T_HIT: s = .07 * math.exp(-(t - T_HIT) * 8); p += V((s * math.sin(t * 95), 0, s * math.cos(t * 83))); q += V((s * math.sin(t * 77 + 1), 0, s * math.cos(t * 101)))
        return p, q, 40, 3.5
    k3 = back(seg(t, T2 + .02, T2 + .75), .6); k = expo(seg(t, CUT4, CUT4 + 2.2)) * .55 + .45 * seg(t, CUT4, DUR); k = k; a = lerp(-.42, -.10, k); r = lerp(lerp(5.4, 4.6, k), 3.75 - .12 * seg(t, 7.2, DUR), k3)
    return V((r * math.sin(a), -r * math.cos(a), lerp(lerp(.36, .52, k), 1.35, k3) + (.05 * math.exp(-(t - T2H) * 8) * math.sin(t * 90) if t > T2H else 0))), V((lerp(lerp(-.38, -.32, k), -.06, k3), 0, lerp(lerp(1.98, 1.95, k), 1.93, k3))), 36, 3.2

def ribbon(pts, dirs, w, cross=4):
    out = []
    for p, d, ww in zip(pts, dirs, w):
        for j in range(cross + 1): out.append(p + d * ww * (j / cross - .5) * 2)
    return out
def pose(t):
    T = tor_mat(t); dip, tw, lean, br = body(t)
    R['hip'].matrix_basis = M(); R['tor'].matrix_basis = T
    hr = -.6 * tw; pitch = .05 + .10 * smooth(seg(t, 1.35, 1.65)) if t < CUT2 else lerp(.16, .0, smooth(seg(t, 3.45, 3.7))); yaw = hr
    if t > T_DRAW: pitch = lerp(0, -.08, seg(t, T_DRAW, T_HIT)) + wob(t, T_HIT, .10, 2.2, 5)
    if t >= CUT4: k = smooth(seg(t, 5.9, 6.2)); pitch = lerp(-.12, .02, k); yaw = hr + lerp(-.30, .02, k)
    R['head'].matrix_basis = M.Translation((0, 0, 1.06 + .006 * br)) @ M.Rotation(yaw, 4, 'Z') @ M.Rotation(pitch, 4, 'X') @ M.Rotation(.03 * math.sin(t * 1.3) + wob(t, T_HIT, .07, 2, 5), 4, 'Y')
    R['tk'].rotation_euler = (.05 * math.sin(t * 2.2) + wob(t, T_HIT + .04, .5, 2.6, 4) - .25 * smooth(seg(t, T_DRAW, T_HIT)) * math.exp(-max(0, t - T_HIT) * 4), 0, .05 * math.sin(t * 1.7))
    # stance widens on the draw
    st = expo(seg(t, T_DRAW, T_DRAW + .3))
    R['leg-1'].location = (-.27 - .13 * st, -.10 * st, 0); R['leg1'].location = (.27 + .11 * st, .12 * st, 0)
    for s, k in ((-1, 'leg-1'), (1, 'leg1')): R[k].scale = (1 , 1, 1 + dip * .9); R[k].rotation_euler = (0, s * -.05 * st, -s * -.10 * st)
    # sheath, sword, arms
    R['sheath'].matrix_basis = M.Translation(SH_LOC) @ aim(SH_DIR).to_4x4()
    H, D, ex = sword(t); edge = V((-.3, -1, .1)) if t <= T_DRAW else V((-.9, -.5, 0)); A = aim(D, edge)
    R['sword'].matrix_basis = M.Translation(H) @ A.to_4x4(); R['blade'].scale = (1, 1, max(.02, ex))
    def arm(o, sh, tgt, L_=.80):
        d = tgt - sh; o.matrix_basis = M.Translation(sh) @ d.to_track_quat('-Z', 'Y').to_matrix().to_4x4() @ M.Diagonal((1, 1, cl(d.length / L_, .72, 1.42), 1))
    arm(R['armR'], T @ V((-.60, -.02, .72)), H)
    shL = T @ V((.60, 0, .72)); hold = T @ (SH_LOC + SH_DIR * .40 + V((.06, -.05, .0))); free = T @ V((1.02, -.12 + .02 * math.sin(t * 2), .08))
    k = back(seg(t, T_DRAW + .03, T_DRAW + .40), 1.6) if t > T_DRAW else 0; arm(R['armL'], shL, hold.lerp(free, k))
    # face
    fn = TMP + '/face_%d_%d.png' % (PID, round(t * 1000)); draw_face(fn, **face(t)); old = R['facenode'].image; R['facenode'].image = bpy.data.images.load(fn); bpy.data.images.remove(old)
    if R.get('lastface'): os.remove(R['lastface'])
    R['lastface'] = fn
    # scarf tails: travelling wave, wind + impulse of the draw
    NS = R['NS']
    for k, o in enumerate(R['tails']):
        org = T @ V((.20 + .06 * k, .24, .97 - .05 * k)); co = []; p = org.copy(); ln = (1.75, 1.35)[k] / NS
        gust = .9 * math.exp(-max(0, t - T_HIT) * 2.0) if t > T_HIT else .5 * seg(t, T_DRAW, T_HIT)
        lift = .15 + .10 * math.sin(t * 1.1 + k) + (.35 if t > T_HIT else 0) * (1 - math.exp(-max(0, t - T_HIT) * 3)) + gust * .7
        for i in range(NS + 1):
            u = i / NS; ph = t * 5.2 - u * 5.5 + k * 1.3; el = -1.05 * (1 - u) * (1 - min(1, lift)) + lift * .55 - .35 + (.42 + .35 * gust) * u * math.sin(ph); az = .55 - .15 * k + .30 * u * math.sin(ph * .7 + 1)
            dd = V((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)));
            if i: p = p + dd * ln
            side = V((-.15, .25 * math.sin(ph * .6), 1)); side = (side - dd * side.dot(dd)).normalized(); w = .10 + .03 * u
            for j in (-1, 0, 1): co.append(p + side * w * j + V((0, 1, 0)) * .02 * (1 - j * j))
        setmesh(o, co)
    # blade light
    g = gain(t); N = R['steel'].node_tree.nodes; N['gain'].outputs[0].default_value = 3.2 * g; fr_ = 3 if t > T_DRAW else (3 if t > T_CLICK else -1); N['front'].outputs[0].default_value = fr_
    bw = H + D * (.22 + .35 * ex * R_LB); R['bl1'].location = bw + V((0, -.16, 0)); R['bl2'].location = H + D * (.22 + .85 * ex * R_LB) + V((0, -.12, 0))
    EB = lerp(14, 58, smooth(seg(t, T_HIT - .10, T_HIT))) * lerp(1, .5, seg(t, T2, T2H))
    R['bl1'].data.energy = (26 if t <= T_DRAW else EB) * g; R['bl2'].data.energy = (0 if t <= T_DRAW else EB) * g
    # everything else dims so the blade becomes the brightest thing
    dm = 1 - .42 * smooth(seg(t, CUT2, 3.3)) - .02 * smooth(seg(t, T_HIT, T_HIT + .6)); R['key'].data.energy = 330 * dm; R['rim'].data.energy = 520 * dm
    # trail
    n = 48; on = T_DRAW + .05 < t < T_HIT + .42 or T2 < t < T2H + .35; A0, A1, tl = (T_DRAW + .06, T_HIT, .17) if t < T2 else (T2, T2H, .13); co = []; al = []
    if on:
        t1 = min(t, A1 + .05); t0 = min(max(A0, t - tl), t1); fade = 1 - smooth(seg(t, A1, A1 + .34))
        for i in range(n + 1):
            tt = lerp(t0, t1, i / n); h, d, e = sword(tt)
            for j in range(5): u = j / 4; co.append(h + d * (.22 + R_LB * lerp(.30, .99, u))); al.append(fade * (i / n) ** 1.3 * (.15 + .85 * u ** 1.5) * .9)
    else: co = [(0, 0, -9)] * ((n + 1) * 5); al = [0] * ((n + 1) * 5)
    setmesh(R['trail'], co, al)
    # helix aura
    X = A.col[0]; Y = A.col[1]
    for h_, o in enumerate(R['heli']):
        n = 90; gr = expo(seg(t, T_HIT + .12, T_HIT + 1.3)); co = []; al = []
        for i in range(n + 1):
            u = i / n; z = .12 + u * 1.62; a = u * 2 * math.pi * 2.1 - t * 6.0 + h_ * math.pi; r = (.10 + .13 * math.sin(math.pi * min(1, u * 1.05))) * (1 + .12 * math.sin(t * 3 + u * 9)) * (1 - .45 * smooth(seg(t, T2, T2H + .2))); c = H + D * z + (X * math.cos(a) + Y * math.sin(a)) * r
            c += Y * (.10 * u * u); w = .036 * math.sin(math.pi * cl(u)) ** .6 * (1 + .3 * math.sin(u * 14 - t * 7)); dn = (D + (X * -math.sin(a) + Y * math.cos(a)) * -.35).normalized(); vis = smooth(cl((gr * 1.15 - u) / .15)) * math.sin(math.pi * cl(u)) ** .5
            for j in range(5): co.append(c + dn * w * (j / 2 - 1)); al.append(vis * (.85 if j in (1, 2, 3) else .15) * (1 - .3 * h_))
        if t < T_HIT + .12: co = [(0, 0, -9)] * len(co)
        setmesh(o, co, al)
    # shock ring on the ground
    a = t - T_HIT; k = expo(cl(a / .75)) if a > 0 else 0; r = .3 + 4.6 * k; w = .30 * (1 - .5 * k); f = (1 - seg(a, .05, .62)) if a > 0 else 0; co = []; al = []
    for i in range(97):
        th = 2 * math.pi * i / 96
        for j in range(5): rr = r + w * (j / 2 - 1) + .05 * math.sin(th * 9) * k; co.append((rr * math.cos(th), rr * math.sin(th), .03 if f > 0 else -9)); al.append(f * (0, .35, .8, 1, 0)[j])
    setmesh(R['ring'], co, al)
    # petals: drift, then blown away from the blade
    b = expo(seg(t, T_HIT, T_HIT + 1.1))
    for o, p0, sp, ph, ax, rs, sz in R['pet']:
        z = (p0.z - sp * t) % 5.2; q = V((p0.x + .35 * math.sin(t * 1.3 + ph) + .16 * t, p0.y + .2 * math.sin(t + ph), z)); d = q - V((0, -.2, 1.2)); ds = max(d.length, .5)
        if t >= CUT4 : pass
        q = q + d.normalized() * b * 2.6 / (1 + ds * .5); c = R['cam_p'] if 'cam_p' in R else V((0, -9, 1)); near = (q - c).length < 1.3
        o.location = q if not near else (0, 0, -9); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Q(ax, ph + rs * t + 5 * b); o.scale = (sz,) * 3
    # sparks: burst from the blade, then rising around the hero
    for o, th, u, sp, sz, rs, rad in R['spk']:
        if t < T_HIT: o.location = (0, 0, -9); continue
        a = t - T_HIT; life = (a * sp * .8 + u) % 1; h = life * 3.3
        if a < .55: h0, d0, e0 = sword(T_HIT); c = h0 + d0 * (.3 + u * 1.1); e = expo(a / .55); v = V((math.cos(th), -.5 * abs(math.sin(th * 2)), math.sin(th))); o.location = c + v * rad * 1.5 * e + V((0, 0, -.9 * a * a)); s = sz * 1.3 * (1 - a / .6)
        else: r = .55 + rad * .55; o.location = (-.2 + r * math.cos(th + a * .8), .1 + r * math.sin(th + a * .8), h); s = sz * math.sin(math.pi * life) * smooth(seg(a, .55, .9))
        o.scale = (max(s, 1e-4),) * 3
    # lanterns
    for o, ph, am, q in R['lan']:
        push = wob(t, T_HIT + .06 + .012 * (q - V((0, 0, 1.5))).length, .34, 1.1, 1.3); o.rotation_euler = ((.05 * math.sin(t * 1.9 + ph)) - push * .8, .06 * math.sin(t * 1.5 + ph * 2) + push * (.4 if q.x > 0 else -.4), ph)
    # camera
    p, q, lens, fs = camera(t); c = R['cam']; R['cam_p'] = p; c.location = p; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = (q - p).to_track_quat('-Z', 'Y')
    c.data.lens = lens; c.data.dof.focus_distance = (V((0, -.3, 1.5)) - p).length; c.data.dof.aperture_fstop = fs / 2.6

def setup(w, h, spp, threads=0):
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; r.resolution_x = w; r.resolution_y = h; r.resolution_percentage = 100; r.fps = FPS
    c = s.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'
    c.max_bounces = 3; c.diffuse_bounces = 1; c.glossy_bounces = 2; c.transmission_bounces = 0; c.transparent_max_bounces = 12; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 0
    r.use_persistent_data = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 15
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0
    if threads: r.threads_mode = 'FIXED'; r.threads = threads

if __name__ == '__main__':
    # scene.py outdir w h spp threads frame,frame | a:b:step
    out, w, h, spp, th, fr = sys.argv[1:7]; os.makedirs(out, exist_ok=True)
    t0 = time.time(); build(); setup(int(w), int(h), int(spp), int(th)); print('build %.1fs' % (time.time() - t0), flush=True)
    frames = [int(x) for x in fr.split(',')] if ':' not in fr else list(range(*[int(x) for x in fr.split(':')]))
    for f in frames:
        fn = '%s/%04d.png' % (out, f)
        if os.path.exists(fn): continue
        t0 = time.time(); s = bpy.context.scene; s.cycles.seed = f; pose(f / FPS); s.render.filepath = fn + '.tmp.png'; bpy.ops.render.render(write_still=True); os.rename(fn + '.tmp.png', fn); print('F %d %.1fs' % (f, time.time() - t0), flush=True)
