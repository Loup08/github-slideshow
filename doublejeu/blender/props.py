"""DOUBLE JEU — objets et véhicules : géométrie détaillée + matières répétables partagées (matière|teinte|échelle).
usage : props.py [aperçu nom…]   → assets/objets.glb"""
from hard import *

J_ = json.load(open(OUT + '/mat/tailles.json')); CS = json.load(open(OUT + '/mat/planche.json')); SLOTS = {}


def M(slot, tint=0xffffff, k=1., lum=None, double=False):
    """matière : slot = nom dans assets/mat, k = facteur d'échelle du motif, lum = couleur émissive"""
    n = f'{slot}|{tint:06x}|{k:g}' + (f'|{lum:06x}' if lum is not None else '')
    if n in bpy.data.materials:
        return bpy.data.materials[n]
    m = bpy.data.materials.new(n); m['slot'] = slot; m['tint'] = tint; m['k'] = k; m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']
    if lum is not None:
        m['lumc'] = lum
        if slot == 'lum':
            p.inputs['Emission Color'].default_value = srgb(lum); p.inputs['Emission Strength'].default_value = 3; p.inputs['Base Color'].default_value = (0, 0, 0, 1); return m
    def tex(f, col):
        q = t.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(f, check_existing=True); q.image.colorspace_settings.name = 'sRGB' if col else 'Non-Color'; return q
    if slot in ('planche', 'tableaux', 'feuilles', 'ecran'):
        q = tex(f'{OUT}/mat/{"planche" if slot == "ecran" else slot}.webp', True); t.links.new(q.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6
        if slot == 'feuilles':
            t.links.new(q.outputs[1], p.inputs['Alpha'])
        if slot == 'ecran':
            t.links.new(q.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1.6
        return m
    if slot == 'verre_noir':
        p.inputs['Base Color'].default_value = srgb(tint); p.inputs['Roughness'].default_value = .06; return m
    if slot == 'cristal':
        p.inputs['Base Color'].default_value = srgb(tint); p.inputs['Roughness'].default_value = .05; p.inputs['Emission Color'].default_value = srgb(tint); p.inputs['Emission Strength'].default_value = .5; return m
    if slot == 'verre':
        p.inputs['Base Color'].default_value = srgb(tint); p.inputs['Roughness'].default_value = .05; p.inputs['Alpha'].default_value = .35; return m
    f = f'{OUT}/mat/{slot}_'; c = tex(f + 'c.webp', True); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = srgb(tint); t.links.new(c.outputs[0], mx.inputs[6]); t.links.new(mx.outputs[2], p.inputs['Base Color'])
    o = tex(f + 'o.webp', False); sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(o.outputs[0], sp.inputs[0]); t.links.new(sp.outputs[1], p.inputs['Roughness']); t.links.new(sp.outputs[2], p.inputs['Metallic'])
    nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(tex(f + 'n.webp', False).outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], p.inputs['Normal']); return m


def uv1(o):
    u = o.data.uv_layers
    if not u.get('UVMap'):
        u.new(name='UVMap')
    for q in [q.name for q in u if q.name != 'UVMap']:
        u.remove(u[q])
    u.active = u['UVMap']


def boxuv(o):
    """projection cubique à l'échelle réelle pour les matières répétables"""
    me = o.data; uv = me.uv_layers.get('UVMap')
    for f in me.polygons:
        m = me.materials[f.material_index]; s = m.get('slot', '')
        if s in ('planche', 'tableaux', 'feuilles', 'ecran', 'lum') or f.index in o.get('uvfix', []):
            continue
        k = J_.get(s, 1.) * m.get('k', 1.); n = f.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for li in f.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; u = (v.y, v.z) if a == 0 else (v.x, v.z) if a == 1 else (v.x, v.y); uv.data[li].uv = (u[0] / k, u[1] / k)
    return o


def quad(case, w, h, c, R=None, slot='planche', tint=0xffffff, bend=None, two=False):
    """panneau imprimé (x = largeur, z = hauteur, regarde −Y), case de la planche"""
    x, y, a, b = CS[case]; V = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
    R = Euler([math.radians(q) for q in (R or (0, 0, 0))]).to_matrix(); e = 1 / 2048
    o = mesh_obj('q', [tuple(R @ Vector(v) + Vector(c)) for v in V], [(0, 1, 2, 3)], [M(slot, tint)], uv=[(x + e, 1 - y - b + e), (x + a - e, 1 - y - b + e), (x + a - e, 1 - y - e), (x + e, 1 - y - e)], smooth=False); return o


def B(s, c, m, b=.01, r=(0, 0, 0)):
    return box(s, c, m, r, min(b, min(s) * .3))


def cylz(r, z0, z1, m, c=(0, 0), seg=20, b=.006):
    b = min(b, r * .3, (z1 - z0) * .3); return turn([(z0, r - b), (z0 + b, r), (z1 - b, r), (z1, r - b)], m, seg, 'z', (c[0], c[1], 0))


RN = np.random.RandomState(7)
P_ = {}


def prop(f):
    P_[f.__name__] = f; return f


@prop
def caisse0(v=0):
    """grande caisse en bois cerclée"""
    w, h = 2.05, 1.5; bo = M('bois', 0xffe8c8); fr = M('bois', 0xc8a880, .8); o = [B((w - .10, w - .10, h - .16), (0, 0, h / 2 + .02), bo, .0)]
    for sx in (1, -1):
        for sy in (1, -1):
            o.append(B((.13, .13, h - .06), (sx * (w / 2 - .05), sy * (w / 2 - .05), h / 2 + .03), fr))
    for z in (.10, h - .04):
        for s in (1, -1):
            o += [B((w - .10, .07, .15), (0, s * (w / 2 - .02), z), fr), B((.07, w - .10, .15), (s * (w / 2 - .02), 0, z), fr)]
    L = math.hypot(w - .3, h - .3); a = math.degrees(math.atan2(h - .3, w - .3))
    for s in (1, -1):
        o += [B((L, .045, .13), (0, s * (w / 2 - .035), h / 2 + .02), fr, .008, (0, a * s, 0)), B((.045, L, .13), (s * (w / 2 - .035), 0, h / 2 + .02), fr, .008, (a * s, 0, 0))]
    for k in range(5):
        o.append(B((w - .02, (w - .1) / 5 - .015, .035), (0, -w / 2 + .05 + (w - .1) / 5 * (k + .5), h + .03), bo))
    for x in (-.7, 0, .7):
        o.append(B((.12, w - .1, .10), (x, 0, .05), fr))
    for sx in (1, -1):
        for sy in (1, -1):
            for z in (.10, h - .04):
                o.append(B((.17, .17, .16), (sx * (w / 2 - .04), sy * (w / 2 - .04), z), M('metal', 0x5a5c60), .006))
    if v:
        o += [B((1.1, .95, .62), (.25, .2, h + .36), bo, .0, (0, 0, 14))] + [moved(B((1.14, .06, .10), (0, s * .47, zz), fr), (.25, .2, h + .05), (0, 0, 14)) for s in (1, -1) for zz in (.06, .56)] + [moved(quad('fragile', .42, .42, (0, -.485, .31)), (.25, .2, h + .05), (0, 0, 14))]
        o += [B((.62, .5, .42), (-.62, -.52, h + .26), M('plastique', 0xc09a68), .004, (0, 0, -9)), B((.63, .06, .422), (-.62, -.52, h + .262), M('plastique', 0xd8c090), .0, (0, 0, -9))]
    return o


@prop
def caisse1(v=0):
    """caisses militaires empilées sur palette"""
    g = M('metal', 0x55603a); d = M('metal', 0x3a4228); o = palette_()
    for k, (x, y, z, r) in enumerate(((-.5, -.5, .15, 2), (.52, -.48, .15, -3), (-.48, .52, .15, -2), (.5, .5, .15, 1), (-.46, -.44, .82, 5), (.5, .48, .82, -4))):
        q = [B((.94, .90, .56), (0, 0, .30), g, .02), B((.96, .92, .05), (0, 0, .44), d, .01), B((.96, .92, .04), (0, 0, .06), d, .01)] + [B((.05, .02, .10), (s * .28, -.46, .44), M('acier'), .004) for s in (1, -1)] + [quad('caisse_arme', .40, .30, (0, -.4515, .24))] + [B((.02, .26, .04), (s * .485, 0, .32), M('acier', 0x888888), .004) for s in (1, -1)] + [B((.10, .90, .03), (s * .3, 0, .595), d, .006) for s in (1, -1)]
        o += [moved(p, (x, y, z), (0, 0, r + (180 if k % 3 == 1 else 0))) for p in q]
    return o


def palette_(w=2.1):
    b = M('bois', 0xd8c0a0, .8); o = [B((w, .16, .025), (0, -w / 2 + .08 + k * (w - .16) / 8, .135), b, .004) for k in range(9)]
    return o + [B((.10, w, .085), (x, 0, .08), b, .004) for x in (-w / 2 + .05, 0, w / 2 - .05)] + [B((w, .10, .022), (0, y, .025), b, .004) for y in (-w / 2 + .05, 0, w / 2 - .05)]


@prop
def palette():
    return [moved(p, s=(.55, .5, 1)) for p in palette_()]


@prop
def baril():
    r = M('metal', 0xb83020); o = [turn([(.0, .270), (.0, .345), (.02, .360), (.03, .350), (.30, .350), (.315, .364), (.345, .364), (.36, .350), (.70, .350), (.715, .364), (.745, .364), (.76, .350), (1.05, .350), (1.06, .360), (1.08, .360), (1.085, .335), (1.06, .330), (1.055, .001)], r, 28, 'z')]
    o += [turn([(1.055, .045), (1.085, .045), (1.09, .038), (1.09, .001)], M('metal', 0x44464a), 14, 'z', (.2, .05, 0)), turn([(1.055, .028), (1.075, .028), (1.075, .001)], M('metal', 0x44464a), 12, 'z', (-.2, -.08, 0))]
    x, y, a, b = CS['danger']; V, F, U = [], [], []; n = 7
    for i in range(n):
        t = i / (n - 1); an = (t - .5) * .95
        for z, vv in ((.40, 1 - y - b), (.70, 1 - y)):
            V.append((math.sin(an) * .3525, -math.cos(an) * .3525, z)); U.append((x + a * t, vv))
    F = [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(n - 1)]; o.append(mesh_obj('q', V, F, [M('planche')], uv=[U[k] for f in F for k in f])); return o


def ecran_(c, w=.56, h=.34, case='pc_code', rz=0):
    d = M('plastique', 0x24262a, .5); q = [B((w + .03, .025, h + .03), (0, .015, 0), d, .008), B((w * .7, .04, h * .6), (0, .04, 0), d, .012), quad(case, w, h, (0, -.0005, 0), slot='ecran'), B((.05, .03, .22), (0, .05, -h / 2 - .06), d, .006), B((.24, .18, .015), (0, .05, -h / 2 - .165), d, .006)]
    return [moved(p, (c[0], c[1], c[2] + h / 2 + .175), (0, 0, rz)) for p in q]


@prop
def bureau0(v=0):
    """bureau de direction : plateau, caissons, écran, lampe, papiers"""
    w = M('placage', 0x9a6a48); dk = M('placage', 0x5a3822); o = [B((2.3, 1.12, .05), (0, 0, 1.0), w, .012), B((2.22, 1.04, .03), (0, 0, .962), dk, .006), B((2.1, .035, .72), (0, -.42, .58), dk, .004)]
    for s in (1, -1):
        o += [B((.52, .92, .86), (s * .80, 0, .52), dk, .008), B((.56, .96, .06), (s * .80, 0, .05), dk, .01)]
        for k in range(3):
            o += [B((.45, .02, .24), (s * .80, .47, .24 + k * .27), w, .006), tube([(s * .80 - .07, .49, .24 + k * .27), (s * .80 - .07, .505, .24 + k * .27), (s * .80 + .07, .505, .24 + k * .27), (s * .80 + .07, .49, .24 + k * .27)], .007, M('or'), 6)]
        o += [B((.40, .012, .62), (s * .80, -.462, .55), w, .008)]
    if v != 2:
        o += ecran_((.32, -.06, 1.025), case=('pc_plan', 'pc_bourse')[v % 2], rz=180) + [moved(quad('clavier', .44, .17, (0, 0, 0), (-90, 0, 0)), (.32, .26, 1.036), (0, 0, 180)), B((.46, .19, .016), (.32, .26, 1.027), M('plastique', 0x222428), .004), B((.06, .10, .025), (-.02, .26, 1.036), M('plastique', 0x222428), .01)]
    o += [quad('papier', .21, .30, (-.42, .12, 1.0275), (-90, 0, 14)), quad('papier', .21, .30, (-.30, -.10, 1.0285), (-90, 0, -22)), B((.26, .33, .035), (-.85, .10, 1.043), M('cuir', 0x4a1c18), .006, (0, 0, 8))]
    # lampe de banquier
    o += [cylz(.075, 1.025, 1.05, M('or'), (-.78, -.32)), cylz(.012, 1.04, 1.36, M('or'), (-.78, -.32), 10), moved(turn([(-.15, .055), (-.15, .062), (.15, .062), (.15, .055)], M('plastique', 0x1c6a44), 14, 'x', cap=False), (-.78, -.29, 1.38), (0, 0, 0), (1, 1, .8)), B((.24, .03, .02), (-.78, -.29, 1.355), M('lum', lum=0xffe0a0), .004)]
    o += [cylz(.04, 1.025, 1.12, M('plastique', 0x202226), (.95, -.3))] + [tube([(.95 + a * .01, -.3, 1.08), (.95 + a * .035, -.3 + b * .02, 1.19)], .004, M('plastique', c), 5) for a, b, c in ((-1, 0, 0x2040a0), (1, 1, 0xa02020), (0, -1, 0x202020))]
    return o


@prop
def bureau1():
    """guichet de banque : marbre, vitre, barreaux dorés"""
    g = M('marbre_vert', k=.6); w = M('placage', 0x7a4a2c); o = [B((2.5, .80, .06), (0, 0, 1.05), M('marbre', k=.7), .012), B((2.5, .62, .90), (0, .0, .55), w, .0), B((2.5, .70, .12), (0, 0, .06), g, .012), B((2.5, .68, .05), (0, 0, .985), M('or'), .012)]
    for x in (-.83, 0, .83):
        o += [B((.62, .03, .56), (x, -.32, .54), M('placage', 0x7a4c2e), .012), B((.46, .02, .40), (x, -.34, .54), g, .010), B((.64, .025, .58), (x, .32, .54), M('placage', 0x7a4c2e), .012)]
    for x in (-1.22, -.42, .42, 1.22):
        o += [cylz(.022, 1.08, 1.92, M('or'), (x, -.1), 12), turn([(1.92, .032), (1.95, .036), (1.985, .02), (2.0, .001)], M('or'), 12, 'z', (x, -.1, 0)), cylz(.036, 1.08, 1.11, M('or'), (x, -.1), 12)]
    o += [B((2.5, .05, .05), (0, -.1, 1.88), M('or'), .008)]
    for x in (-.82, .82):
        o += [cylz(.008, 1.08, 1.86, M('or'), (x + k * .10, -.1), 6) for k in range(-3, 4)]
    o += [B((.80, .012, .56), (0, -.1, 1.56), M('verre', 0xc8e0e8), 0), B((.80, .03, .03), (0, -.1, 1.27), M('or'), .006)] + ecran_((.0, .16, 1.08), .40, .28, 'pc_bourse', 180)
    o += [quad('billet', .17, .10, (.82, .12, 1.083), (-90, 0, 20)), B((.17, .09, .05), (.86, .24, 1.105), M('plastique', 0x9ab48a), .004, (0, 0, 8)), B((.30, .20, .012), (-.8, .1, 1.086), M('acier'), .004)]
    return o


@prop
def bureau2():
    """poste de contrôle technique : plan métal, trois écrans"""
    m = M('metal', 0x4a525c); d = M('metal', 0x2a2f36); o = [B((2.35, .95, .045), (0, 0, .98), m, .01), B((2.3, .04, .60), (0, -.42, .64), d, .006)] + [B((.07, .85, .95), (s * 1.1, 0, .49), d, .01) for s in (1, -1)] + [B((.44, .70, .62), (.78, .05, .36), d, .01)] + [quad('caisson', .40, .56, (.78, .4015, .37), (0, 0, 180), tint=0x707880)]
    for x, r, c in ((-.68, 162, 'pc_code'), (0, 180, 'pc_plan'), (.68, 198, 'camera')):
        o += ecran_((x, -.12 + abs(x) * .16, 1.0), .60, .36, c, r)
    o += [quad('clavier', .44, .17, (0, .28, 1.012), (-90, 0, 180)), B((.46, .19, .010), (0, .28, 1.006), d, .003), cylz(.04, 1.0, 1.10, M('plastique', 0xe0e0dc), (-.92, .25), 14), tube([(-.4, -.44, .95), (-.42, -.47, .5), (-.3, -.46, .1), (-.1, -.48, .015)], .012, M('plastique', 0x141414), 6), tube([(.3, -.44, .95), (.26, -.47, .6), (.34, -.46, .2), (.4, -.5, .015)], .010, M('plastique', 0x203a70), 6)]
    return o


@prop
def table_mission(v=0):
    """table avec document ou ordinateur (indices)"""
    return bureau0(0 if v else 2)


def _colonne(H, r, m, o_, fl=True):
    pr = [(.0, r * 1.5), (.10, r * 1.5), (.11, r * 1.42), (.16, r * 1.46), (.21, r * 1.36), (.24, r * 1.20), (.27, r * 1.28), (.31, r * 1.22), (.33, r * 1.02)]
    o = [turn(pr, m, 24, 'z'), B((r * 3.1, r * 3.1, .14), (0, 0, .0), m, .01)]
    n = 40; R = []
    for t in np.linspace(0, 1, 8):
        z = .32 + (H - .32 - .62) * t; rr = r * (1.0 - .13 * t ** 1.6); R.append([Vector((math.cos(a) * rr * (1 - (.055 if fl and k % 2 else 0)), math.sin(a) * rr * (1 - (.055 if fl and k % 2 else 0)), z)) for k, a in enumerate(np.linspace(0, 2 * math.pi, n, endpoint=False))])
    s = loft(R, m); o.append(s); T = H - .62
    o += [turn([(T - .03, r * .90), (T, r * 1.02), (T + .04, r * 1.02), (T + .06, r * .90)], o_, 24, 'z'), turn([(T + .06, r * .88), (T + .22, r * 1.0), (T + .38, r * 1.38), (T + .42, r * 1.42), (T + .44, r * 1.30)], o_, 24, 'z')]
    for k in range(8):
        a = k * math.pi / 4
        for zz, l, rr in ((T + .10, .20, 1.02), (T + .22, .20, 1.18)):
            aa = a + (math.pi / 8 if zz > T + .15 else 0); p = [(math.cos(aa) * r * (rr - .10 + q * .5 * q), math.sin(aa) * r * (rr - .10 + q * .5 * q), zz - .02 + l * math.sin(min(1, q * 1.15) * 1.7)) for q in np.linspace(0, 1, 6)]
            V = []; 
            for q, pp in enumerate(p):
                w = r * .30 * math.sin(math.pi * (.25 + .62 * q / 5)); V += [Vector(pp) + Vector((-math.sin(aa), math.cos(aa), 0)) * w * s_ + Vector((math.cos(aa), math.sin(aa), 0)) * (.0 if s_ else .012) for s_ in (-1, 0, 1)]
            o.append(mesh_obj('acanthe', V, [(q * 3 + i, q * 3 + i + 1, q * 3 + i + 4, q * 3 + i + 3) for q in range(5) for i in (0, 1)], [o_]))
    for sx in (1, -1):
        for sy in (1, -1):
            o.append(turn([(-.05, .001), (-.05, r * .30), (.05, r * .30), (.05, .001)], o_, 12, 'x' if False else 'y', (sx * r * 1.22, sy * r * 1.22, T + .34)))
    return o + [B((r * 3.1, r * 3.1, .10), (0, 0, H - .13), m, .02), B((r * 3.4, r * 3.4, .09), (0, 0, H - .045), m, .015)]


@prop
def colonne():
    """colonne corinthienne (hauteur 4 m ; étirée par le jeu)"""
    return _colonne(4., .36, M('marbre', k=.8), M('or'))


@prop
def pilier_beton():
    o = [B((.8, .8, 4.), (0, 0, 2.), M('beton'), .04), B((.86, .86, .9), (0, 0, .45), M('metal', 0xd8a820), .02)] + [B((.87, .87, .10), (0, 0, z), M('metal', 0x202226), .01) for z in (.2, .5, .8)]; return o


@prop
def etagere0():
    """bibliothèque / rayonnage de dossiers, double face"""
    w = M('placage', 0x8a5c3c); d = M('placage', 0x5a3822); o = [B((.06, .92, 2.4), (s * 1.17, 0, 1.2), d, .008) for s in (1, -1)] + [B((2.36, .03, 2.3), (0, 0, 1.2), d, 0), B((2.46, 1.0, .07), (0, 0, 2.43), w, .015), B((2.44, .98, .10), (0, 0, .05), d, .01)]
    for k in range(5):
        o.append(B((2.30, .90, .035), (0, 0, .12 + k * .56), w, .005))
    r = np.random.RandomState(3)
    for f in (1, -1):
        for k in range(4):
            for q in range(3):
                c = ('livres0', 'dossiers', 'livres0')[(k + q + (f > 0)) % 3]; x, y, a, b = CS[c]; h = .45; o.append(quad(c, .72, h, (-.76 + q * .76, -f * .36, .145 + k * .56 + h / 2), (0, 0, 0 if f > 0 else 180))); o.append(B((.72, .30, h - .03), (-.76 + q * .76, -f * .20, .135 + k * .56 + h / 2), M('plastique', 0x3a2a22), 0))
    return o


@prop
def etagere1():
    """rayonnage industriel : montants perforés, cartons, bidons"""
    b = M('metal', 0x2a4a80); g = M('metal', 0xd0681c); o = [B((.07, .07, 2.5), (sx * 1.18, sy * .48, 1.25), b, .006) for sx in (1, -1) for sy in (1, -1)]
    for z in (.18, .98, 1.78, 2.46):
        o += [B((2.36, .05, .10), (0, sy * .48, z), g, .006) for sy in (1, -1)] + ([B((2.34, .96, .03), (0, 0, z + .05), M('bois', 0xd8c0a0), 0)] if z < 2.4 else [])
    for sx in (1, -1):
        o += [tube([(sx * 1.18, -.46, .2 + k * .8), (sx * 1.18, .46, .9 + k * .8)], .012, b, 6) for k in range(3)]
    r = np.random.RandomState(5)
    for z in (.245, 1.045, 1.845):
        x = -1.08
        while x < .8:
            w = r.uniform(.34, .62); h = r.uniform(.28, .56); y = r.uniform(-.08, .08); t = r.randint(0, 4)
            if t < 3:
                o += [B((w, .72, h), (x + w / 2, y, z + h / 2), M('plastique', (0xb89060, 0xa88058, 0xc8a070)[t]), .006, (0, 0, r.uniform(-4, 4))), B((w + .004, .07, h + .004), (x + w / 2, y, z + h / 2), M('plastique', 0xd8c8a0), 0)]
                if h > .4: o.append(quad('fragile', .22, .22, (x + w / 2, y - .366, z + h / 2)))
            else:
                o += [turn([(z, .13), (z + .02, .15), (z + .36, .15), (z + .40, .10), (z + .44, .03)], M('plastique', 0x2a5a9a), 14, 'z', (x + .17, yy, 0)) for yy in (-.2, .18)]
            x += w + .05
    return o


@prop
def serveurs():
    """baie de serveurs double face"""
    d = M('metal', 0x24282e); m = M('metal', 0x3c434c); o = [B((2.44, 1.9, .10), (0, 0, .05), d, .01), B((2.44, 1.9, .10), (0, 0, 2.45), d, .015)] + [B((.06, 1.88, 2.4), (x, 0, 1.25), d, .008) for x in (-1.19, -.40, .40, 1.19)] + [B((2.36, .9, 2.3), (0, 0, 1.25), d, 0)]
    r = np.random.RandomState(8)
    for f in (1, -1):
        for x in (-.795, 0, .795):
            z = .14
            while z < 2.28:
                h = r.choice([.09, .135, .18, .27]); h = min(h, 2.37 - z); y = -f * (.80 + r.uniform(0, .05))
                o.append(B((.70, .60, h - .012), (x, y * .62, z + h / 2), m, 0))
                t = r.randint(0, 4)
                yy = y * .62 - f * .302
                if t == 0 and h > .12: o.append(quad('leds', .66, h - .035, (x, yy, z + h / 2), (0, 0, 0 if f > 0 else 180), slot='ecran'))
                elif t == 1: o.append(quad('grille', .66, h - .035, (x, yy, z + h / 2), (0, 0, 0 if f > 0 else 180)))
                else:
                    o += [B((.10, .012, h - .045), (x - .26 + k * .13, yy, z + h / 2), d, 0) for k in range(5)] + [B((.018, .008, .012), (x - .285 + k * .13, yy - f * .008, z + h / 2 + (h - .07) * .3), M('lum', lum=(0x30ff90, 0x30c8ff, 0xffa030)[r.randint(0, 3)]), 0) for k in range(5) if r.rand() < .8]
                z += h
        for x in (-1.19, 1.19):
            o.append(B((.02, .012, 2.2), (x, -f * .945, 1.25), M('lum', lum=0x20b8ff), 0))
        for x in (-.795, 0, .795):
            for k in range(3):
                px = x + r.uniform(-.28, .28); z0 = r.uniform(.4, 2.); z1 = r.uniform(.3, 2.1); o.append(tube([(px, -f * .81, z0), (px + .03, -f * .90, (z0 + z1) / 2 - .06), (px + r.uniform(-.1, .1), -f * .81, z1)], .007, M('plastique', (0x2060c0, 0xd0a020, 0xc03020)[k]), 5))
    o += [B((2.2, .30, .05), (0, 0, 2.52), M('metal', 0x5a6068), .004)]
    return o


def serveurs_loin():
    d = M('metal', 0x24282e); return [B((2.44, 1.7, 2.5), (0, 0, 1.25), d, 0)] + [quad('leds' if (k + j) % 3 else 'grille', .72, .56, (x, -f * .86, .32 + j * .58), (0, 0, 0 if f > 0 else 180), slot='ecran' if (k + j) % 3 else 'planche') for f in (1, -1) for k, x in enumerate((-.795, 0, .795)) for j in range(4)] + [B((.02, .012, 2.2), (x, -f * .945, 1.25), M('lum', lum=0x20b8ff), 0) for f in (1, -1) for x in (-1.19, 1.19)]


def slot_(gold=False, v=0):
    c = (0x7a0c30, 0x14306a, 0x4a1470, 0x0c4a4a)[v]; b = M('or') if gold else M('metal', c); o_ = M('or') if not gold else M('metal', 0x5a0c18); bk = M('plastique', 0x17181c)
    pf = [(-.30, .0), (-.42, .10), (-.42, .74), (-.52, .80), (-.52, .88), (-.32, .98), (-.24, 1.46), (-.34, 1.52), (-.34, 1.86), (.36, 1.86), (.42, 1.70), (.42, .0)]
    o = [prof(pf, .84, b, b=.02)] + [prof([(y - .012 if y < 0 else y, z) for y, z in pf], .035, o_, s * .43, b=.006) for s in (1, -1)]
    a = math.degrees(math.atan2(.08, .48))
    o += [B((.74, .02, .46), (0, -.286, 1.22), bk, .006, (-a, 0, 0)), moved(quad('rouleaux%d' % (2 if gold else v), .66, .38, (0, -.0125, 0), slot='ecran'), (0, -.287, 1.22), (-a, 0, 0)), quad('fronton%d' % (1 if gold else v % 2), .78, .30, (0, -.3425, 1.69), slot='ecran')]
    o += [B((.80, .014, .03), (0, -.348, z), M('lum', lum=0xffd070), .003) for z in (1.525, 1.855)] + [B((.014, .014, .30), (s * .40, -.348, 1.69), M('lum', lum=0xffd070), .003) for s in (1, -1)]
    o += [turn([(0, .036), (.012, .036), (.018, .028)], M('lum', lum=cc), 14, 'z', (x, -.43, .925)) for x, cc in ((-.28, 0xff4040), (-.16, 0x40ff70), (-.04, 0x4090ff), (.24, 0xffe060))]
    o += [B((.50, .10, .10), (0, -.44, .36), M('acier'), .02), B((.42, .06, .06), (0, -.47, .39), bk, .01), quad('couronne', .26, .26, (0, -.4225, .60)), turn([(1.86, .07), (1.88, .09), (1.98, .09), (2.0, .06)], M('lum', lum=0xff5030 if not gold else 0xfff0a0), 14, 'z', (0, 0, 0))]
    o += [turn([(.42, .05), (.47, .05), (.48, .035)], M('acier'), 14, 'x', (0, -.10, 1.10)), tube([(.47, -.10, 1.10), (.50, -.12, 1.30), (.50, -.16, 1.46)], .014, M('acier'), 8), turn([(-.045, .001), (-.04, .022), (-.02, .040), (0, .045), (.02, .040), (.04, .022), (.045, .001)], M('plastique', 0xc01818), 14, 'z', (.50, -.17, 1.50))]
    # tabouret
    o += [cylz(.20, .0, .025, M('acier'), (0, -.92), 20), cylz(.028, .02, .62, M('acier'), (0, -.92), 10), turn([(.60, .10), (.62, .19), (.68, .20), (.71, .17), (.715, .001)], M('cuir', 0x8a1420), 20, 'z', (0, -.92, 0)), turn([(.24, .15), (.255, .15), (.255, .14), (.24, .14), (.24, .15)], M('acier'), 20, 'z', (0, -.92, 0), cap=False)]
    return o


for _v in range(4):
    P_['machine%d' % _v] = lambda v=_v: slot_(False, v)
P_['machine_or'] = lambda: slot_(True)


@prop
def roulette():
    w = M('placage', 0x6a3c22); o = [prof([(-1.2, -.78), (.45, -.78), (.80, -.60), (1.16, -.28), (1.2, 0), (1.16, .28), (.80, .60), (.45, .78), (-1.2, .78)], .12, w, .90, .02, 'z'), prof([(-1.12, -.70), (.44, -.70), (.76, -.53), (1.08, -.25), (1.12, 0), (1.08, .25), (.76, .53), (.44, .70), (-1.12, .70)], .13, M('tissu', 0x0f6a35), .902, 0, 'z')]
    o += [tube([(-1.2, -.78, .96), (.45, -.78, .96), (.80, -.60, .96), (1.16, -.28, .96), (1.2, 0, .96), (1.16, .28, .96), (.80, .60, .96), (.45, .78, .96), (-1.2, .78, .96)], .055, M('cuir', 0x3a1c14), 10, True)]
    o += [quad('tapis_roulette', 1.50, .92, (-.32, 0, .9705), (-90, 0, 0))]
    o += [turn([(.90, .42), (.96, .44), (1.02, .44), (1.03, .40), (.99, .37), (.97, .34)], w, 32, 'z', (.72, 0, 0), cap=False)]
    x, y, a, b = CS['roue']; V = [(.72, 0, .985)] + [(.72 + math.cos(t) * .37, math.sin(t) * .37, .992) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)]; U = [(x + a / 2, 1 - y - b / 2)] + [(x + a / 2 + math.cos(t) * a * .43, 1 - y - b / 2 + math.sin(t) * b * .43) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)]; Fq = [(0, k + 1, (k + 1) % 28 + 1) for k in range(28)]; o.append(mesh_obj('roue', V, Fq, [M('planche')], uv=[U[i] for f in Fq for i in f]))
    o += [turn([(.985, .06), (1.0, .055), (1.03, .02), (1.09, .022), (1.11, .001)], M('or'), 14, 'z', (.72, 0, 0)), turn([(-.012, .001), (0, .012), (.012, .001)], M('plastique'), 8, 'z', (.98, .12, 1.0))]
    for sx, sy in ((-.8, 0), (.45, 0)):
        o += [turn([(0, .30), (.05, .32), (.09, .20), (.16, .10), (.40, .09), (.60, .14), (.76, .26), (.84, .30)], w, 20, 'z', (sx, sy, 0))]
    r = np.random.RandomState(2)
    for k in range(9):
        cx, cy = r.uniform(-1.0, .25), r.uniform(-.5, .5); c = (0xd02020, 0x2030b0, 0x18181a, 0xe8e8e0, 0x20a040)[k % 5]; n = r.randint(2, 8); o += [cylz(.030, .972 + q * .0085, .972 + q * .0085 + .0078, M('plastique', c), (cx + r.uniform(-.002, .002), cy), 12, .001) for q in range(n)]
    for k, (cx, cy) in enumerate(((-.9, 1.02), (-.1, 1.05), (-.5, -1.03), (.3, -1.02))):
        o += [cylz(.17, 0, .02, M('acier'), (cx, cy), 16), cylz(.025, .02, .68, M('acier'), (cx, cy), 8), turn([(.66, .10), (.68, .18), (.74, .18), (.76, .15), (.765, .001)], M('cuir', 0x7a1420), 16, 'z', (cx, cy, 0))]
    return o


@prop
def blackjack():
    w = M('placage', 0x6a3c22); n = 18; arc = [(math.cos(t) * 1.18, -.45 + -math.sin(t) * .0 + math.sin(t) * -1.0 * -1.0 * .0) for t in [0]]; A = np.linspace(0, math.pi, n)
    pt = [(math.cos(t) * 1.18, .50 - math.sin(t) * 1.15) for t in A]; o = [prof(pt, .10, w, .92, .015, 'z'), prof([(x * .93, .47 - (.50 - y) * .93) for x, y in pt], .11, M('tissu', 0x104a34), .922, 0, 'z')]
    o += [tube([(x, y, .975) for x, y in pt], .055, M('cuir', 0x2a1410), 10)]; o += [quad('tapis_bj', 1.7, .85, (0, .02, .9785), (-90, 0, 0)), B((1.0, .16, .03), (0, .38, .99), M('acier', 0x606060), .006)]
    for x, h, c in ((-.4, 6, 0xd02020), (-.28, 8, 0x18181a), (-.16, 5, 0x20a040), (0, 7, 0x2030b0), (.14, 9, 0xe8e8e0), (.28, 4, 0xd8a030)):
        o += [cylz(.030, 1.0, 1.0 + h * .009, M('plastique', c), (x, .38), 12, .002)]
    for x, y, r in ((-.55, -.18, 12), (-.50, -.16, 18), (.05, -.32, -4), (.58, -.12, -14), (.63, -.13, -20), (-.1, .16, 2)):
        o.append(quad('carte_dos', .064, .09, (x, y, .981 + abs(r) * .00008), (-90, 0, r)))
    o += [B((.10, .22, .10), (.62, .30, 1.03), M('plastique', 0x18181a), .01), turn([(0, .34), (.05, .36), (.10, .20), (.40, .12), (.70, .20), (.86, .40)], w, 20, 'z', (0, .05, 0))]
    for k, t in enumerate((.45, 1.1, 1.75, 2.45)):
        cx, cy = math.cos(t) * 1.42, .55 - math.sin(t) * 1.45; cx *= .80; cy = max(cy, -1.05); o += [cylz(.17, 0, .02, M('acier'), (cx, cy), 16), cylz(.025, .02, .68, M('acier'), (cx, cy), 8), turn([(.66, .10), (.68, .18), (.74, .18), (.76, .15), (.765, .001)], M('cuir', 0x1c1c24), 16, 'z', (cx, cy, 0))]
    return o


@prop
def canape():
    l = M('cuir', 0x6a1420); o = [B((2.15, .86, .20), (0, 0, .20), l, .04), B((2.15, .24, .62), (0, .36, .50), l, .08, (-8, 0, 0))]
    o += [B((.68, .66, .18), (x, -.06, .38), l, .06) for x in (-.70, 0, .70)] + [B((.66, .18, .42), (x, .24, .62), l, .07, (-10, 0, 0)) for x in (-.70, 0, .70)] + [B((.22, .88, .46), (s * 1.02, 0, .40), l, .08) for s in (1, -1)]
    o += [turn([(0, .02), (.10, .032)], M('or'), 10, 'z', (sx * .98, sy * .34, 0)) for sx in (1, -1) for sy in (1, -1)] + [B((.40, .13, .36), (-.72, .06, .66), M('tissu', 0xc09040), .05, (-18, 8, 10))]
    return o


@prop
def plante():
    o = [turn([(0, .20), (.02, .22), (.42, .30), (.50, .32), (.54, .30), (.50, .27), (.46, .26), (.45, .001)], M('metal', 0x9a5a3a), 22, 'z')]; r = np.random.RandomState(1)
    for k in range(9):
        x, y, a, b = CS['f_plante']; an = k * 40 + r.uniform(-8, 8); h = r.uniform(.75, 1.15); tl = r.uniform(22, 55) if k > 2 else r.uniform(4, 15); V, F, U = [], [], []
        for i in range(5):
            t = i / 4; ang = math.radians(tl) * (.5 + t * 1.0); 
            for q in (0, 1):
                V.append((math.sin(ang) * h * t, (q - .5) * h * .95, .46 + math.cos(ang) * h * t)); U.append((x + a * q, 1 - y - b + b * t))
        F = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(4)]; q = mesh_obj('f', V, F, [M('feuilles')], uv=[U[j] for f in F for j in f]); o.append(moved(q, r=(0, 0, an)))
    return o


@prop
def palmier():
    r = np.random.RandomState(4); R = []; H = 5.6; n = 12; tr = M('bois', 0xb89a78, .5); pts = []
    for i in range(27):
        t = i / 26; z = H * t; cx, cy = .55 * t * t, .12 * math.sin(t * 3); rr = .21 - .09 * t + (.10 * (1 - t * 9) if t < .11 else 0); pts.append((cx, cy)); rr *= 1.09 if i % 2 else .97; R.append([Vector((cx + math.cos(a) * rr, cy + math.sin(a) * rr, z)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    o = [loft(R, tr, capb=True)]; cx, cy = pts[-1]; o += [turn([(-.12, .001), (-.08, .09), (0, .12), (.08, .09), (.12, .001)], M('bois', 0x7a5a30, .5), 8, 'z', (cx + math.cos(k * 1.3) * .19, cy + math.sin(k * 1.3) * .19, H - .10)) for k in range(5)]
    x, y, a, b = CS['f_palme']
    for k in range(17):
        L = r.uniform(2.3, 2.9); W = 1.15; up = r.uniform(.15, 1.25) if k % 3 else r.uniform(-.5, .1); an = k * 137.5; V, F, U = [], [], []; px, pz = 0, 0; ang = up
        for i in range(8):
            t = i / 7
            for q, s in enumerate((-.5, 0, .5)):
                V.append((px, s * W * (1 if i else .4), pz - (abs(s) * .42 * W * (.5 + t * .5)))); U.append((x + a * (s + .5), 1 - y - b + b * t))
            px += math.cos(ang) * L / 7; pz += math.sin(ang) * L / 7; ang -= .26 + .05 * i
        F = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(7) for j in (0, 1)]; q = mesh_obj('p', V, F, [M('feuilles')], uv=[U[j] for f in F for j in f]); o.append(moved(q, (cx, cy, H - .02), (0, 0, an)))
    return o


@prop
def buisson():
    x, y, a, b = CS['f_herbe']; o = []; r = np.random.RandomState(6)
    for k in range(6):
        w, h = r.uniform(.8, 1.2), r.uniform(.5, .85); q = mesh_obj('h', [(-w / 2, 0, -.03), (w / 2, 0, -.03), (w / 2, .12, h), (-w / 2, .12, h)], [(0, 1, 2, 3)], [M('feuilles')], uv=[(x, 1 - y - b), (x + a, 1 - y - b), (x + a, 1 - y), (x, 1 - y)], smooth=False); o.append(moved(q, (r.uniform(-.25, .25), r.uniform(-.25, .25), 0), (0, 0, k * 60)))
    return o


def corps_(pose, m, s=1.):
    """statue : le corps humain drapé, figé dans une pose"""
    B_ = Body(muscle=.7, weight=.45, height=.6); g = RG.Rig(B_); W_ = Wear(B_); p = g.pose(); pose(p, g); p.fk(); N_, WM = B_.weights(); MP = {b: i for i, b in enumerate(N_)}
    names = list(N_); idx = []
    for b in names:
        x = b
        while x not in RG.IX:
            q = B_.J[x][3]; x = q if q and q != 'Root' else 'pelvis'
        idx.append(RG.IX[x])
    out = []
    dr = W_.cut('drape', 'helper-tights', lambda c, d: (c[2] < W_.J('spine_01').z + .1 or (c[0] > -.05 and c[2] < W_.J('neck_01').z - .06 and abs(c[0]) < .24)) and c[2] > .25 and not any(x.startswith(('lowerarm', 'upperarm', 'hand')) for x in d)); inflate(dr, .03); smooth_np(dr, 2); co = W_.cut('col', 'helper-tights', lambda c, d: True); cloth(dr, co, lambda v: max(1 - (W_.J('neck_01').z - .08 - v[2]) / .1, 1 - (W_.J('spine_01').z - v[2]) / .04 if v[2] < W_.J('spine_01').z else 0), grow=.16); bpy.data.objects.remove(co)
    bd = W_.cut('corps', 'body', lambda c, d: True)
    for o in (bd, dr):
        W_.weights(o); V = verts(o); Q = np.zeros_like(V); gn = [q.name for q in o.vertex_groups]; w = np.zeros((len(V), len(gn)))
        for v in o.data.vertices:
            for q in v.groups: w[v.index, q.group] = q.weight
        w /= w.sum(1, keepdims=True)
        for j, b in enumerate(gn):
            i = idx[names.index(b)]; Q += w[:, j:j + 1] * ((V - g.p0[i]) @ p.R[i].T + p.P[i])
        set_verts(o, Q * s); o.data.materials.clear(); o.data.materials.append(m); mod(o, 'DECIMATE', ratio=min(1, (5200 if o is bd else 2600) / tris(o))); o['uvfix'] = []; out.append(o)
    ey, ez = g.eye[1], g.eye[2]
    hr = W_.cut('cheveux', 'body', lambda c, d: c[2] > ez + .055 or (c[1] - ey > .06 and c[2] > ez - .06)); inflate(hr, .012); V = verts(hr); V += np.random.RandomState(1).randn(*V.shape) * .004
    i = RG.IX['head']; set_verts(hr, ((V - g.p0[i]) @ p.R[i].T + p.P[i]) * s); hr.data.materials.clear(); hr.data.materials.append(m); out.append(hr); return out


import rig as RG


def _socle(m, o_, h=.62):
    return [B((1.0, 1.0, .12), (0, 0, .06), m, .015), B((.84, .84, h - .22), (0, 0, h / 2), m, .01), B((.98, .98, .10), (0, 0, h - .05), m, .02), B((.90, .90, .03), (0, 0, .135), o_, .008), quad('couronne', .30, .30, (0, -.4215, h / 2))]


@prop
def statue0():
    def pz(p, g):
        p.loc('pelvis', RG.eul(0, -6, 4)); p.t = np.array([.02, 0, -.02]); p.loc('spine_02', RG.eul(-2, 8, -6)); p.loc('head', RG.eul(6, 24, 0)); a = g.p0[RG.IX['foot_l']]; p.leg('l', [a[0] + .06, a[1] - .10, a[2]], 14); p.leg('r', [-a[0], a[1] + .05, a[2]], -10)
        p.loc('upperarm_r', RG.eul(-26, 0, 78)).loc('lowerarm_r', RG.eul(-40, 0, 30)); p.loc('upperarm_l', RG.eul(8, 0, 22)).loc('lowerarm_l', RG.eul(-58, 0, 0))
    m = M('platre', 0xf0ece2); return _socle(M('marbre', k=.5), M('or')) + [moved(o, (0, 0, .62)) for o in corps_(pz, m, .95)]


@prop
def statue1():
    def pz(p, g):
        p.t = np.array([0, 0, -.10]); p.loc('pelvis', RG.eul(6, 14, 0)); p.loc('spine_02', RG.eul(8, 14, 0)); p.loc('spine_03', RG.eul(4, 18, 0)); p.loc('head', RG.eul(-10, 20, 0)); a = g.p0[RG.IX['foot_l']]; p.leg('l', [a[0] + .04, a[1] - .34, a[2]], 6); p.leg('r', [-a[0] - .06, a[1] + .34, a[2]], -40, 24, -20)
        p.loc('upperarm_r', RG.eul(30, 0, 40)).loc('lowerarm_r', RG.eul(-50, 0, 20)); p.loc('upperarm_l', RG.eul(-62, 0, 10)).loc('lowerarm_l', RG.eul(-20, 0, 0))
    m = M('metal', 0x5a6a50); o = [moved(q, (0, 0, .62)) for q in corps_(pz, m, .92)]; return _socle(M('marbre_vert', k=.5), M('or')) + o


@prop
def sarcophage():
    g = M('or'); bl = M('plastique', 0x1c3c8c); st = M('pierre', k=.5); o = [B((1.55, 2.4, .20), (0, 0, .10), st, .03)]
    def sec(k, z, ex=0.):
        P = [(.30, 1.12), (.46, .95), (.50, .55), (.40, -.15), (.33, -.85), (.36, -1.12)]; pts = [(x * k + ex, y) for x, y in P]; return [(x, y, z) for x, y in pts] + [(-x, y, z) for x, y in pts[::-1]]
    o += [loft([[Vector(v) for v in sec(1, .20)], [Vector(v) for v in sec(1.05, .62)], [Vector(v) for v in sec(1.05, .66)]], g, capt=True), loft([[Vector(v) for v in sec(1.08, .66)], [Vector(v) for v in sec(1.08, .72)], [Vector(v) for v in sec(.98, .86)], [Vector(v) for v in sec(.60, .99)]], g, capb=True)]
    for k in range(7):
        y = .28 - k * .19; w = .42 - max(0, k - 1) * .018; o.append(tube([(-w, y, .855), (-w * .55, y, .975), (0, y, 1.0), (w * .55, y, .975), (w, y, .855)], .014, bl if k % 2 else M('plastique', 0xa02418), 6))
    hd = turn([(-.20, .001), (-.18, .10), (-.10, .17), (0, .19), (.10, .17), (.18, .10), (.20, .001)], g, 20, 'y', (0, .78, 1.0)); nm = [prof([(-.34, .52), (-.30, .96), (-.12, 1.10), (.12, 1.10), (.30, .96), (.34, .52), (.20, .50), (.18, .80), (-.18, .80), (-.20, .50)], .14, bl, .97, .02, 'z')]
    o += [hd] + nm + [B((.05, .02, .02), (s * .07, .80, 1.175), M('plastique', 0x101010), .004) for s in (1, -1)] + [B((.035, .10, .05), (0, .74, 1.19), g, .01), B((.05, .20, .05), (0, .52, 1.12), bl, .01)]
    for s in (1, -1):
        o += [tube([(s * .40, .42, .93), (s * .10, .20, 1.02), (-s * .16, .36, 1.06)], .055, g, 10), tube([(-s * .16, .36, 1.09), (-s * .20, .62, 1.10)], .016, M('plastique', 0xc8a020 if s > 0 else 0x1c3c8c), 8)]
    return o


@prop
def console0():
    """borne de commande à levier (le levier est ajouté par le jeu)"""
    m = M('metal', 0x5a626c); d = M('metal', 0x22262c); o = [prof([(-.40, 0), (-.40, .70), (-.46, .82), (-.46, .88), (.30, 1.06), (.40, 1.06), (.40, 0)], .96, m, b=.02), prof([(-.42, .0), (-.42, .10), (.42, .10), (.42, 0)], 1.0, d, b=.01)]
    o += [quad('rayures', .90, .10, (0, -.4015, .60)), quad('danger', .20, .20, (-.28, -.4015, .36)), quad('grille', .34, .26, (.18, -.4015, .33)), quad('jauges', .20, .20, (-.30, -.12, .965), (-90 + 13.5, 0, 0), slot='ecran')]
    o += [turn([(0, .028), (.02, .028), (.028, .018)], M('lum', lum=c), 12, 'z', (.24 + k * .08, -.14 + 0 * k, .955)) for k, c in enumerate((0x30ff80, 0xffb030))] + [B((.20, .16, .03), (0, 0, 1.0), d, .008, (13, 0, 0)), B((.05, .16, .02), (0, 0, 1.012), M('plastique', 0x050505), 0, (13, 0, 0)), tube([(.36, .40, .20), (.36, .50, .16), (.36, .62, .02), (.36, 1.1, .015)], .022, M('plastique', 0x121212), 8)]
    return o


@prop
def terminal():
    """terminal informatique (l'écran est animé par le jeu)"""
    m = M('metal', 0x4a525c); d = M('metal', 0x1e2228); o = [prof([(-.34, 0), (-.34, .84), (-.46, .94), (-.46, .99), (.10, 1.06), (.22, 1.72), (.36, 1.70), (.36, 0)], .90, m, b=.02), prof([(-.36, 0), (-.36, .10), (.38, .10), (.38, 0)], .94, d, b=.01)]
    a = math.degrees(math.atan2(.12, .66)); o += [B((.80, .02, .56), (0, .150, 1.40), d, .008, (-a, 0, 0)), moved(quad('clavier', .56, .22, (0, 0, 0), (-90, 0, 0)), (0, -.18, 1.030), (7.1, 0, 0)), quad('grille', .60, .40, (0, -.3415, .45)), quad('couronne', .14, .14, (0, -.3415, .75))]
    o += [B((.88, .012, .012), (0, -.462, .965), M('lum', lum=0x30a0ff), 0), tube([(.30, .36, .30), (.30, .48, .25), (.30, .60, .02), (.34, 1.1, .015)], .02, M('plastique', 0x121212), 8), tube([(.22, .36, .40), (.20, .50, .30), (.16, .64, .02), (.10, 1.1, .015)], .014, M('plastique', 0x203a70), 8)]
    return o


@prop
def digicode():
    """boîtier mural : regarde −Y, centré"""
    d = M('metal', 0x2a2f36); return [B((.44, .10, .66), (0, .0, 0), d, .02), B((.36, .02, .13), (0, -.05, .20), M('plastique', 0x08090a), .006), quad('clavier_num', .30, .30, (0, -.0515, -.08)), B((.10, .012, .012), (0, -.055, -.27), M('lum', lum=0x30a0ff), .002), tube([(0, .02, .33), (0, .02, .9), (0, .03, 2.2)], .018, M('metal', 0x5a6068), 8)]


@prop
def camera():
    """corps orientable : axe au centre, regarde −Y"""
    w = M('plastique', 0xe6e8ea); d = M('plastique', 0x1a1c20); return [prof([(-.22, -.07), (-.24, .07), (.20, .08), (.20, -.06)], .16, w, b=.02), prof([(-.30, .075), (-.30, .095), (.16, .105), (.16, .08)], .20, w, b=.006), turn([(-.262, .035), (-.262, .055), (-.22, .058), (-.20, .058)], d, 18, 'y', cap=False), turn([(-.250, .046), (-.249, .001)], M('verre', 0x203040), 18, 'y'), turn([(-.258, .030), (-.2575, .024)], M('acier'), 18, 'y', cap=False), tube([(0, .12, .02), (0, .24, .04), (0, .27, .16)], .024, w, 10), cylz(.07, .15, .18, w, (0, .27), 16)]


def turret_():
    m = M('metal', 0x6a727c); d = M('metal', 0x24282e); base = [cylz(.46, 0, .06, d, (0, 0), 24, .01)] + [moved(prof([(0, .05), (.40, .05), (.40, .10), (.10, .52), (0, .52)], .09, m, b=.01), r=(0, 0, k * 120)) for k in range(3)] + [cylz(.13, .10, .62, m, (0, 0), 18, .01), quad('rayures', .20, .07, (0, -.1315, .32))]
    tete = [cylz(.20, .62, .70, d, (0, 0), 24, .01), prof([(-.26, .72), (-.32, .86), (-.24, 1.06), (.20, 1.08), (.30, .94), (.28, .74)], .34, m, b=.03)] + [prof([(-.30, .66), (-.34, .90), (-.26, 1.04), (.10, 1.04), (.16, .66)], .025, m, s * .235, b=.006) for s in (1, -1)]
    for s in (1, -1):
        tete += [turn([(-.24, .036), (-.40, .036), (-.40, .022), (-.92, .022), (-.92, .032), (-1.0, .032), (-1.0, .018)], d, 14, 'y', (s * .10, 0, .90), cap=False)] + [turn([(y, .022), (y - .01, .032), (y - .03, .032), (y - .04, .022)], d, 14, 'y', (s * .10, 0, .90), cap=False) for y in np.arange(-.45, -.85, -.07)]
    tete += [B((.16, .30, .20), (.30, .02, .84), M('metal', 0x4a522e), .012), turn([(-.33, .050), (-.345, .050), (-.35, .040)], M('lum', lum=0xff3020), 18, 'y', (0, 0, .985)), B((.30, .02, .012), (0, .20, 1.085), M('lum', lum=0xff3020), 0)]
    return base, tete


def drone_():
    m = M('plastique', 0x2a2f36); d = M('metal', 0x14161a); b = [prof([(-.26, -.02), (-.22, .07), (.10, .10), (.24, .05), (.26, -.03), (.10, -.08), (-.20, -.08)], .26, m, b=.03), B((.18, .24, .05), (0, .02, .10), d, .012), turn([(-.24, .001), (-.225, .05), (-.18, .065), (-.12, .065)], d, 18, 'y', (0, 0, -.02)), turn([(-.262, .001), (-.250, .030), (-.24, .034)], M('lum', lum=0xff3020), 16, 'y', (0, 0, -.02)), turn([(-.10, .016), (-.42, .013), (-.42, .020), (-.46, .020), (-.46, .010)], d, 12, 'y', (0, 0, -.11), cap=False), B((.06, .16, .05), (0, -.04, -.11), d, .01)]
    rot = []
    for sx in (1, -1):
        for sy in (1, -1):
            b += [tube([(sx * .10, sy * .08, .04), (sx * .24, sy * .22, .07), (sx * .34, sy * .32, .06)], .020, m, 8), turn([(.02, .030), (.10, .030), (.115, .02)], d, 12, 'z', (sx * .34, sy * .32, 0)), turn([(.085, .205), (.105, .205), (.105, .195), (.085, .195), (.085, .205)], m, 24, 'z', (sx * .34, sy * .32, 0), cap=False), tube([(sx * .12, sy * .10, -.06), (sx * .16, sy * .14, -.16)], .010, d, 6)]
            r = [B((.37, .032, .004), (0, 0, .118), M('plastique', 0x18181c), 0, (6, 0, a)) for a in (0, 90)]; rot.append(((sx * .34, sy * .32, 0), [moved(q, (sx * .34, sy * .32, 0)) for q in r]))
    b += [B((.02, .008, .010), (s * .12, .262, .0), M('lum', lum=0x30ff60 if s > 0 else 0xff3030), 0) for s in (1, -1)]
    return b, rot


# ------------------------------------------------------------------ portes (largeur 2,5 m, hauteur 3,4 ; étirées par le jeu)
def porte(kind):
    W, H = 2.5, 3.4
    if kind == 'bois':
        w = M('placage', 0x9a6440); d = M('placage', 0x5e381f); g = M('or'); o = [B((W, .10, H), (0, 0, H / 2), d, 0)]
        for sx in (1, -1):
            for z, h in ((.62, .86), (1.62, .86), (2.72, 1.0)):
                for f in (1, -1):
                    o += [B((.92, .03, h), (sx * .60, f * .06, z), w, .012), B((.72, .025, h - .22), (sx * .60, f * .08, z), w, .02)]
            o += [B((.20, .02, .44), (sx * .13, f * .062, 1.12), g, .006) for f in (1, -1)] + [tube([(sx * .13, f * .07, 1.14), (sx * .13, f * .13, 1.14), (sx * .24, f * .13, 1.14)], .012, g, 8) for f in (1, -1)]
        o += [B((.05, .13, H), (0, 0, H / 2), d, .01)] + [B((W, .125, .26), (0, 0, .13), g, .006)]; return o
    if kind == 'metal':
        m = M('metal', 0x7a828c); d = M('metal', 0x3a4048); o = [B((W, .12, H), (0, 0, H / 2), m, 0)]
        for f in (1, -1):
            o += [B((2.2, .03, .10), (0, f * .07, z), d, .008) for z in (.35, 1.2, 2.1, 3.0)] + [B((.10, .03, 2.75), (s * 1.08, f * .07, 1.68), d, .008) for s in (1, -1)] + [quad('rayures', .9, .22, (x, -f * .0615 if f > 0 else .0615, .72), (0, 0, 0 if f > 0 else 180)) for x in (-.5, .45)] + [quad('interdit', .5, .5, (0, -.0615 if f > 0 else .0615, 1.65), (0, 0, 0 if f > 0 else 180)), B((.10, .05, .34), (.82, f * .08, 1.12), M('acier'), .01)]
            o += [turn([(0, .022), (.012 * f, .022), (.018 * f, .012)], M('acier'), 8, 'y', (x, f * .085, z)) for x in (-1.0, -.5, 0, .5, 1.0) for z in (.35, 2.1)]
        return o
    if kind == 'or':
        r = M('cuir', 0x5a0c18); g = M('or'); o = [B((W, .10, H), (0, 0, H / 2), M('placage', 0x5a2c20), 0)]
        for sx in (1, -1):
            for f in (1, -1):
                for i in range(3):
                    for j in range(8):
                        o.append(B((.30, .035, .335), (sx * (.30 + i * .32), f * .055, .42 + j * .355), r, .03))
                o += [turn([(0, .014), (.012 * f, .012), (.016 * f, .001)], g, 8, 'y', (sx * (.46 + i * .32), f * .075, .60 + j * .355)) for i in range(2) for j in range(7)]
                o += [B((1.12, .03, .05), (sx * .62, f * .065, z), g, .01) for z in (.20, 3.24)] + [B((.05, .03, 3.08), (sx * x, f * .065, 1.72), g, .01) for x in (.09, 1.15)] + [tube([(sx * .16, f * .07, .95), (sx * .16, f * .15, 1.0), (sx * .16, f * .15, 1.6), (sx * .16, f * .07, 1.65)], .020, g, 10)]
        return o
    if kind == 'grille':
        d = M('metal', 0x3a3e44); g = M('or'); o = [B((W, .05, .06), (0, 0, z), d, .008) for z in (.12, .95, 2.6, 3.05)]
        for k in range(17):
            x = -1.2 + k * .15; o += [cylz(.014, .05, 3.2, d, (x, 0), 8), turn([(3.2, .014), (3.22, .034), (3.30, .024), (3.40, .001)], g, 8, 'z', (x, 0, 0))]
        for k in range(8):
            o.append(turn([(-.012, .058), (.012, .058), (.012, .046), (-.012, .046), (-.012, .058)], d, 14, 'y', (-1.05 + k * .30, 0, 2.82), cap=False))
        c = crown((0, -.028, 1.72), Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))), None, .62, g, .05); c.data.materials.clear(); c.data.materials.append(g); o += [c, turn([(-.02, .50), (.02, .50), (.02, .45), (-.02, .45), (-.02, .50)], g, 32, 'y', (0, 0, 1.75), cap=False), B((.08, .08, 3.2), (-1.21, 0, 1.6), d, .01), B((.08, .08, 3.2), (1.21, 0, 1.6), d, .01)]; return o
    # chambre forte ronde
    a = M('acier', 0xd8dce0); d = M('metal', 0x4a5058); g = M('or'); z0 = 1.70; o = [turn([(.30, 1.02), (.22, 1.22), (.10, 1.24), (.08, 1.42), (-.10, 1.42), (-.13, 1.36), (-.16, 1.36), (-.18, 1.28), (-.18, .98), (-.14, .94), (-.14, .72), (-.20, .68), (-.20, .001)], a, 48, 'y', (0, 0, z0))]
    o += [turn([(-.18, .055), (-.24, .055), (-.255, .035), (-.255, .001)], d, 12, 'y', (math.sin(t) * 1.13, 0, z0 + math.cos(t) * 1.13)) for t in np.linspace(0, 2 * math.pi, 20, endpoint=False)]
    o += [turn([(.02, .075), (.30, .075), (.42, .075), (.44, .06), (.44, .001)], M('acier'), 14, 'y', (math.sin(t) * .86, 0, z0 + math.cos(t) * .86)) for t in np.linspace(0, 2 * math.pi, 12, endpoint=False)]
    o += [turn([(-.16, .70), (-.19, .70), (-.19, .66), (-.16, .66), (-.16, .70)], g, 40, 'y', (0, 0, z0), cap=False), turn([(-.20, .14), (-.30, .14), (-.32, .11), (-.38, .10), (-.40, .06), (-.40, .001)], g, 24, 'y', (0, 0, z0)), turn([(-.34, .44), (-.36, .46), (-.38, .44), (-.36, .42), (-.34, .44)], a, 32, 'y', (0, 0, z0), cap=False)]
    o += [tube([(math.sin(t) * .08, -.35, z0 + math.cos(t) * .08), (math.sin(t) * .44, -.36, z0 + math.cos(t) * .44), (math.sin(t) * .56, -.37, z0 + math.cos(t) * .56)], .022, a, 10) for t in np.linspace(0, 2 * math.pi, 5, endpoint=False)]
    o += [quad('couronne', .24, .24, (0, -.4015, z0)), B((.30, .22, 1.3), (-1.36 + .10, -.10, z0), d, .03), B((.34, .30, .24), (-1.26, -.12, z0 + .42), a, .03), B((.34, .30, .24), (-1.26, -.12, z0 - .42), a, .03)]
    return o


@prop
def cadre_coffre():
    """mur percé d'un trou rond autour de la porte de chambre forte (2,5 × 3,4 × 0,9)"""
    d = M('metal', 0x5a6068); z0 = 1.70; n = 48; f, V, F = [], [], []; R0 = 1.24
    for y in (-.42, .42):
        for t in np.linspace(0, 2 * math.pi, n, endpoint=False):
            c, s = math.sin(t), math.cos(t); k = min(1.25 / max(abs(c), 1e-6), 1.70 / max(abs(s), 1e-6)); V += [(c * R0, y, z0 + s * R0), (c * k, y, z0 + s * k)]
    for i in range(n):
        j = (i + 1) % n; a = 2 * n; F += [(i * 2, i * 2 + 1, j * 2 + 1, j * 2), (a + i * 2, a + j * 2, a + j * 2 + 1, a + i * 2 + 1), (i * 2, j * 2, a + j * 2, a + i * 2)]
    q = mesh_obj('mur', V, F, [d]); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(q.data); bm.free()
    return [q, turn([(-.46, 1.24), (-.46, 1.25), (-.42, 1.25)], M('or'), 48, 'y', (0, 0, z0), cap=False)] + [turn([(-.46, .03), (-.43, .035)], M('acier'), 10, 'y', (sx * 1.12, 0, z)) for sx in (1, -1) for z in (.14, .5, 2.9, 3.26)] + [quad('plaque', .5, .5, (.95, -.4215, 3.1))] * 0


# ------------------------------------------------------------------ luminaires, mobilier urbain
@prop
def reverbere():
    d = M('metal', 0x30343a); return [turn([(0, .20), (.03, .20), (.05, .14), (.50, .10), (.55, .12), (.58, .07), (4.6, .045)], d, 14, 'z'), tube([(0, 0, 4.5), (0, -.05, 4.72), (0, -.25, 4.84), (0, -.60, 4.86)], .035, d, 10), prof([(-1.15, 4.80), (-1.10, 4.88), (-.50, 4.93), (-.42, 4.86), (-.44, 4.80)], .30, d, b=.02), B((.22, .56, .02), (0, -.80, 4.79), M('lum', lum=0xffd8a0), .004), B((.16, .02, .30), (0, -.115, .85), d, .01)]


@prop
def plafonnier():
    d = M('metal', 0xd0d2d4); return [B((1.25, .62, .06), (0, 0, -.03), d, .01), B((1.12, .50, .012), (0, 0, -.064), M('lum', lum=0xffffff), 0)] + [B((.012, .52, .03), (x, 0, -.066), M('acier'), 0) for x in np.linspace(-.5, .5, 9)] + [B((1.14, .012, .03), (0, y, -.066), M('acier'), 0) for y in (-.13, 0, .13)]


@prop
def lustre():
    """lustre à cristaux, 1,2 m de haut, suspendu à z = 0"""
    g = M('or'); o = [turn([(0, .09), (-.03, .10), (-.05, .04)], g, 16, 'z'), cylz(.010, -.45, -.03, g, (0, 0), 6), turn([(-.42, .001), (-.46, .05), (-.52, .03), (-.60, .10), (-.68, .05), (-.80, .06), (-.90, .02), (-.96, .035), (-1.0, .001)][::-1], g, 16, 'z')]; r = 8
    for k in range(r):
        a = k / r * 2 * math.pi; c, s = math.cos(a), math.sin(a); o += [tube([(c * .05, s * .05, -.66), (c * .22, s * .22, -.78), (c * .42, s * .42, -.74), (c * .52, s * .52, -.60)], .011, g, 6), turn([(-.61, .02), (-.595, .05), (-.585, .05), (-.58, .015)], g, 10, 'z', (c * .52, s * .52, 0)), cylz(.013, -.585, -.49, M('plastique', 0xfff4e0), (c * .52, s * .52), 8), turn([(-.49, .004), (-.475, .013), (-.45, .010), (-.42, .001)], M('lum', lum=0xffc870), 8, 'z', (c * .52, s * .52, 0))]
        for q in range(4):
            aa = a + (q - 1.5) * .19; rr = .52 - .10 * abs(q - 1.5); o.append(turn([(-.04, .001), (-.012, .012), (0, .001)], M('verre', 0xfff2d8), 5, 'z', (math.cos(aa) * rr, math.sin(aa) * rr, -.66 - .03 * (q % 2))))
    return o


@prop
def suspension():
    """abat-jour industriel"""
    d = M('metal', 0x2c4a3c); return [cylz(.008, -.55, 0, M('plastique', 0x111111), (0, 0), 6), turn([(-.52, .03), (-.56, .06), (-.62, .08), (-.70, .30), (-.76, .34), (-.765, .34), (-.71, .29), (-.63, .07)], d, 24, 'z', cap=False), turn([(-.64, .001), (-.65, .05), (-.70, .06), (-.74, .03), (-.75, .001)][::-1], M('lum', lum=0xffd8a0), 14, 'z')]


@prop
def applique():
    """applique murale : mur à y = 0, regarde −Y"""
    g = M('or'); return [prof([(0, -.16), (-.02, -.14), (-.03, 0), (-.02, .14), (0, .16)], .12, g, b=.01), tube([(0, -.02, -.04), (0, -.12, -.09), (0, -.16, -.02)], .012, g, 8), turn([(-.02, .035), (0, .055), (.18, .085), (.19, .083), (.0, .05)], M('lum', lum=0xffd090), 16, 'z', (0, -.16, 0), cap=False)]


@prop
def bitte():
    d = M('metal', 0x24272c); return [turn([(0, .30), (.05, .30), (.07, .20), (.36, .17), (.42, .27), (.50, .28), (.54, .22), (.55, .001)], d, 20, 'z')] + [turn([(.05, .03), (.075, .03), (.08, .02)], M('acier'), 8, 'z', (math.cos(a) * .25, math.sin(a) * .25, 0)) for a in np.arange(0, 6.2, 1.05)] + [turn([(-.04, .30), (0, .34), (.04, .30), (0, .26), (-.04, .30)], M('tissu', 0xb8a070, .4), 20, 'z', (0, 0, .14 + k * .07), cap=False) for k in range(2)]


@prop
def gardecorps():
    """garde-corps 2,5 m, le long de x"""
    m = M('metal', 0xd8c038); return [tube([(-1.25, 0, z), (1.25, 0, z)], .024, m, 8) for z in (.55, 1.05)] + [cylz(.028, 0, 1.06, m, (x, 0), 8) for x in (-1.22, 0, 1.22)] + [B((.16, .16, .015), (x, 0, .008), m, .003) for x in (-1.22, 0, 1.22)] + [B((2.5, .012, .12), (0, 0, .07), m, .003)]


@prop
def cordon():
    g = M('or'); o = []
    for x in (-1.0, 1.0):
        o += [turn([(0, .16), (.02, .16), (.05, .10), (.07, .03), (.90, .025), (.92, .045), (.96, .045), (1.0, .02), (1.01, .001)], g, 16, 'z', (x, 0, 0))]
    return o + [tube([(-1.0 + 2 * t, 0, .90 - .34 * (1 - (2 * t - 1) ** 2)) for t in np.linspace(0, 1, 13)], .025, M('tissu', 0x9a1420, .4), 8)]


@prop
def poubelle():
    r = np.random.RandomState(3); o = []
    for x, y, s in ((0, 0, 1), (.42, .12, .8), (.12, -.38, .7)):
        R = []
        for t in np.linspace(0, 1, 8):
            rr = .30 * s * math.sin(min(1, .25 + t) * math.pi * .86) ** .7 if t < .92 else .05; R.append([Vector((x + math.cos(a) * rr * (1 + .09 * math.sin(a * 5 + t * 9) + r.uniform(-.03, .03)), y + math.sin(a) * rr * (1 + .09 * math.cos(a * 4 + t * 7)), t * .62 * s)) for a in np.linspace(0, 2 * math.pi, 16, endpoint=False)])
        o.append(loft(R, M('plastique', 0x1a1b1f), capt=True, capb=True))
    return o


@prop
def cartons():
    c = lambda t: M('plastique', t); o = [B((.62, .5, .42), (0, 0, .21), c(0xb89060), .005, (0, 0, 7)), B((.63, .06, .422), (0, 0, .211), c(0xdcc8a0), 0, (0, 0, 7)), B((.46, .42, .32), (.05, .02, .585), c(0xa88058), .005, (0, 0, -12)), B((.47, .05, .322), (.05, .02, .586), c(0xdcc8a0), 0, (0, 0, -12)), B((.42, .36, .28), (-.58, .12, .14), c(0xc09a68), .005, (0, 0, 28)), quad('fragile', .24, .24, (-.03, -.258, .21), (0, 0, 7))]; return o


@prop
def papiers():
    r = np.random.RandomState(9); return [quad('papier' if k % 3 else 'journal', .21, .30, (r.uniform(-.5, .5), r.uniform(-.5, .5), .006 + k * .0015), (-90, 0, r.uniform(0, 360))) for k in range(6)]


@prop
def cables():
    r = np.random.RandomState(4); o = []
    for k, c in enumerate((0x121214, 0x121214, 0x1c3a78, 0xb08818)):
        y = r.uniform(-.1, .1); o.append(tube([(-1.1 + t * 2.2, y + .16 * math.sin(t * 5 + k * 1.7) + k * .05, .014) for t in np.linspace(0, 1, 16)], .012, M('plastique', c), 6))
    return o


@prop
def plaque_sol():
    d = M('metal', 0x5a626c); return [B((1.5, 1.5, .05), (0, 0, .025), d, .015), B((1.3, 1.3, .03), (0, 0, .055), M('caillebotis', k=.5), .008)] + [quad('rayures', 1.3, .10, (0, s * .70, .0515), (-90, 0, 0)) for s in (1, -1)]


@prop
def emetteur():
    """émetteur laser mural : regarde −Y"""
    d = M('metal', 0x24282e); o = [B((.22, .12, 2.15), (0, .0, 1.10), d, .02)]
    for z in (.35, .85, 1.35, 1.85):
        o += [turn([(-.06, .035), (-.09, .035), (-.095, .025)], M('acier'), 14, 'y', (0, 0, z)), turn([(-.096, .020), (-.0965, .001)], M('lum', lum=0xff2030), 12, 'y', (0, 0, z))]
    return o


@prop
def tableau_cadre():
    """cadre doré 1,5 × 1,5 (la toile est ajoutée par le jeu) : mur à y = 0, regarde −Y"""
    g = M('or'); o = []; p = [(0, 0), (-.05, .0), (-.085, .03), (-.07, .07), (-.045, .10), (-.05, .125), (-.03, .14), (0, .14)]
    for k in range(4):
        a = k * math.pi / 2; R = Matrix.Rotation(a, 3, 'Y'); V = []
        for s in (-1, 1):
            V += [tuple(R @ Vector((s * (.75 - w + .0), y, .75 - w))) for y, w in p]
        n = len(p); o.append(mesh_obj('c', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], [g], smooth=False))
    for q in o:
        bm = bmesh.new(); bm.from_mesh(q.data); c = Vector((0, .2, 0)); [f.normal_flip() for f in bm.faces if f.normal.dot(f.calc_center_median() - Vector((f.calc_center_median().x * .85, .05, f.calc_center_median().z * .85))) < 0]; bm.to_mesh(q.data); bm.free()
    return o + [turn([(-.10, .001), (-.09, .03), (-.05, .05)], g, 10, 'y', (sx * .70, 0, sz * .70)) for sx in (1, -1) for sz in (1, -1)]


@prop
def vitrine():
    """vitrine de musée (socle + cage de verre)"""
    w = M('placage', 0x5a3420); g = M('or'); o = [B((1.0, 1.0, .86), (0, 0, .43), w, .01), B((1.06, 1.06, .06), (0, 0, .88), g, .012), B((1.06, 1.06, .10), (0, 0, .05), g, .012), turn([(.91, .22), (.94, .24), (.99, .22), (1.0, .001)], M('tissu', 0x801020, .5), 24, 'z')]
    return o + [B((.018, .018, .72), (sx * .47, sy * .47, 1.27), g, .003) for sx in (1, -1) for sy in (1, -1)] + [B((.96, .96, .02), (0, 0, 1.64), g, .004)] + [B((.92, .004, .70), (0, s * .47, 1.27), M('verre', 0xc0e4f0), 0) for s in (1, -1)] + [B((.004, .92, .70), (s * .47, 0, 1.27), M('verre', 0xc0e4f0), 0) for s in (1, -1)]


@prop
def caisse_ravit():
    """caisse de ravitaillement"""
    g = M('metal', 0x4c5a34); d = M('metal', 0x2e3620); return [B((1.2, .80, .70), (0, 0, .40), g, .03), B((1.24, .84, .10), (0, 0, .70), d, .02), B((1.24, .84, .08), (0, 0, .09), d, .02), quad('caisse_arme', .46, .46, (0, -.4015, .40))] + [B((.10, .03, .16), (s * .42, -.42, .68), M('acier'), .008) for s in (1, -1)] + [B((.03, .30, .05), (s * .625, 0, .45), M('acier'), .008) for s in (1, -1)] + [B((1.0, .03, .02), (0, -.415, .56), M('lum', lum=0xffc040), 0)]


# ------------------------------------------------------------------ rochers, or
def rocher_(seed, n=3):
    o = []; r = np.random.RandomState(seed)
    for k in range(n):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); R = r.randn(9, 3); R /= np.linalg.norm(R, axis=1, keepdims=True); d = r.uniform(.62, .92, 9); s = Vector((r.uniform(.6, 1.05), r.uniform(.5, .95), r.uniform(.5, .95))) * (1 if k == 0 else .55); c = Vector((r.uniform(-.5, .5) if k else 0, r.uniform(-.5, .5) if k else 0, s.z * .45))
        ph = r.uniform(0, 6, 3)
        for v in bm.verts:
            p = v.co.copy(); m = min([1.] + [d[i] / max(1e-3, p.dot(Vector(R[i]))) for i in range(9) if p.dot(Vector(R[i])) > .3]); p *= m; p *= 1 + .05 * math.sin(p.x * 7 + ph[0]) * math.sin(p.y * 8 + ph[1]) * math.sin(p.z * 9 + ph[2]) + r.uniform(-.012, .012); v.co = Vector((p.x * s.x, p.y * s.y, p.z * s.z)) + c
        me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); me.materials.append(M('roche', 0xffffff, .6)); o.append(link(bpy.data.objects.new('r', me)))
    return o


P_['rocher0'] = lambda: rocher_(11); P_['rocher1'] = lambda: rocher_(23, 4)


@prop
def or_palette():
    g = M('or'); o = [moved(p, s=(.85, .75, 1)) for p in palette_()]; r = np.random.RandomState(1)
    for z in range(4):
        nx, ny = (4, 8) if z < 3 else (3, 4)
        for i in range(nx):
            for j in range(ny):
                if z == 3 and r.rand() < .45: continue
                x = (i - (nx - 1) / 2) * .40; y = (j - (ny - 1) / 2) * .17; b = B((.37, .15, .085), (x + r.uniform(-.006, .006), y, .19 + z * .092), g, .012, (0, 0, r.uniform(-2, 2) + (r.uniform(-20, 20) if z == 3 else 0))); o.append(b)
    return o


def main_export():
    reset(); p = Pack(None); root = None; tot = 0; stat = {}
    def fin(L, name):
        for o in L:
            shade(o, 40); uv1(o)
        o = join(L, name); boxuv(o)
        md = o.modifiers.new('w', 'WEIGHTED_NORMAL'); md.keep_sharp = True; active(o); bpy.ops.object.modifier_apply(modifier='w'); return o
    def ao(o):
        """occlusion ambiante par sommet + teinte → couleur"""
        from mathutils.bvhtree import BVHTree as BT
        me = o.data; P, N_, U, T, mi, vi = mesh_arrays(o); t = BT.FromPolygons([v.co[:] for v in me.vertices], [q.vertices[:] for q in me.polygons]); r = np.random.RandomState(0); D = r.randn(20, 3); D /= np.linalg.norm(D, axis=1, keepdims=True); A = np.ones(len(P), np.float32); zmin = P[:, 2].min(); cache = {}
        for i in range(len(P)):
            k = (tuple(np.round(P[i], 3)), tuple(np.round(N_[i], 1)))
            if k in cache:
                A[i] = cache[k]; continue
            n = N_[i]; p0 = Vector(P[i] + n * .006); h = 0; w = 0
            for d in D:
                c = d @ n; q = d if c > 0 else -d; c = abs(c); w += c; hit = t.ray_cast(p0, Vector(q), .55)
                if hit[0]: h += c * (1 - hit[3] / .55) ** .6
                elif grounded and q[2] < 0 and (P[i, 2] - zmin) / -q[2] < .5: h += c * .55
            A[i] = cache[k] = max(.25, 1 - h / w * .95)
        return P, N_, U, T, mi, A
    def add(name, L, parent=None, piv=(0, 0, 0), loin=None):
        nonlocal tot
        o = L if not isinstance(L, list) else fin(L, name); n0 = tris(o)
        if name == 'serveurs': loin = fin(serveurs_loin(), 'serveurs@')
        elif n0 > 900 and not name.endswith('@') and name not in ('camion', 'cargo', 'canard', 'canard_argent', 'yacht') and not name.startswith('helico'):
            loin = o.copy(); loin.data = o.data.copy(); link(loin); bm = bmesh.new(); bm.from_mesh(loin.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bm.to_mesh(loin.data); bm.free(); mod(loin, 'DECIMATE', ratio=max(260, n0 * (.16 if n0 > 2500 else .24)) / n0)
        if loin: add(name + '@', loin, parent, piv)
        P, N_, U, T, mi, A = ao(o); P = P - np.array(piv, np.float32); g = {}
        for j, m in enumerate(o.data.materials):
            s = m['slot']; key = s if s != 'lum' else 'lum_%06x' % m['lumc']; g.setdefault(key, []).append((j, m))
        prims = []
        for key, js in g.items():
            tint = np.ones((len(o.data.materials), 3), np.float32)
            for j, m in js:
                tint[j] = srgb(m['tint'])[:3]
            sel = np.isin(mi, [j for j, _ in js]); t = T[sel]
            if not len(t):
                continue
            # un sommet partagé entre teintes doit être dédoublé
            kk = t * 64 + mi[sel][:, None]; ids, inv = np.unique(kk, return_inverse=True); vi_ = ids // 64; mj = ids % 64
            at = dict(POSITION=yup(P[vi_]).astype(np.float32), NORMAL=yup(N_[vi_]).astype(np.float32))
            if not key.startswith('lum_'):
                at['TEXCOORD_0'] = np.stack([U[vi_, 0], 1 - U[vi_, 1]], 1).astype(np.float32); col = np.concatenate([tint[mj] * A[vi_][:, None], np.ones((len(vi_), 1))], 1); at['COLOR_0'] = np.clip(np.sqrt(np.clip(col, 0, 1)) * 255 + .5, 0, 255).astype(np.uint8)
            if key == 'verre': pass
            prims.append((at, inv.reshape(-1, 3), p.extra(key, rough=.8, metal=0)))
        n = p.G.mesh(name, prims); nt = len(T); stat[name] = nt; tot += nt
        bpy.data.objects.remove(o); return p.G.node(name, parent, mesh=n, translation=yup(np.array(piv, float)).tolist())
    only = [a for a in sys.argv[1:] if a in P_] if len(sys.argv) > 1 else None
    for n, f in P_.items():
        if only and n not in only: continue
        grounded = n not in ('lustre', 'suspension', 'plafonnier', 'applique', 'digicode', 'camera', 'tableau_cadre'); add(n, f())
    grounded = True
    add('caisse0b', caisse0(1)); add('bureau0b', bureau0(1)); add('bureau0c', bureau0(2))
    for k in ('bois', 'metal', 'or', 'grille', 'coffre'):
        grounded = False; add('porte_' + k, porte(k))
    b, t = turret_(); r = p.empty('tourelle'); grounded = True; add('tourelle_base', b, r); add('tourelle_tete', t, r)
    grounded = False; b, rs = drone_(); r = p.empty('drone'); add('drone_corps', b, r)
    for i, (c, L) in enumerate(rs): add('drone_rotor%d' % i, L, r, c)
    import vehicules as VH
    VH.build(add, p, sys.modules[__name__]); import decors as DC; DC.build(add, sys.modules[__name__])
    print(stat, 'total', tot); p.save(OUT + '/objets.glb')


def preview(names, f, cols=4, D=3.2):
    import vehicules as VH
    VH.P = sys.modules[__name__]; D = 6. if any(n in VH.LISTE for n in names) else D; cols = 3 if D > 5 else cols; reset(); studio(1.4); z0 = 0
    for i, n in enumerate(names):
        L = P_[n]() if n in P_ else porte(n[6:]) if n.startswith('porte_') else VH.LISTE[n]() if n in VH.LISTE else sum(VH.helico(), []) if n == 'helico' else None
        for o in L:
            shade(o, 40); uv1(o)
        o = join(L, n); boxuv(o); o.location = ((i % cols) * D, (i // cols) * D * 1.25, 1.6 if n in ('lustre', 'suspension', 'plafonnier') else 1.2 if n in ('applique', 'digicode', 'camera', 'tableau_cadre') else 0); print(n, tris(o))
    r = (len(names) + cols - 1) // cols; w = (cols - 1) * D; h = (r - 1) * D * 1.25; rbox((60, 60, .02), (w / 2, h / 2, -.012), None, 0, M('beton_sombre'))
    for l in list(bpy.data.objects):
        if l.type == 'LIGHT': l.location = Vector(l.location) * 2.2 + Vector((w / 2, h / 2, 0)); l.data.energy *= 5; l.data.size *= 2
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 4
    shot(SCR + '/' + f, (w / 2 - 2.5, -13 * (D / 3.2) ** .8, 7.5 * (D / 3.2) ** .7), (w / 2, h / 2, .7), lens=38 if r < 3 else 32, res=(1600, 500 + 330 * (r - 1)), samples=10)


def gros(f, L, loc, tgt, lens=45):
    """gros plan"""
    import vehicules as VH, decors as DC
    VH.P = DC.P = sys.modules[__name__]; reset(); studio(6)
    for n, x, y, rz in L:
        q = sum(VH.helico()[:1], []) if n == 'helico' else (VH.LISTE.get(n) or DC.LISTE.get(n) or P_.get(n))()
        for o in q: shade(o, 40); uv1(o)
        o = join(q, n); boxuv(o); o.location = (x, y, -min(v.co.z for v in o.data.vertices)); o.rotation_euler = (0, 0, math.radians(rz)); print(n, tris(o))
    k_ = math.dist(loc, tgt) / 11
    for l in list(bpy.data.objects):
        if l.type == 'LIGHT': l.location = Vector(l.location) * 2.6 * k_; l.data.size *= 3 * k_; l.data.energy *= k_ * k_
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 7; rbox((160 * k_, 160 * k_, .02), (0, 0, -.012 - (1.4 if L[0][0] in ('camion',) else 0)), None, 0, M('asphalte')); shot(SCR + '/' + f, loc, tgt, lens=lens, res=(1300, 620), samples=12)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'gros':
        gros(*eval(sys.argv[2]))
    elif len(sys.argv) > 1 and sys.argv[1] == 'vue':
        preview(sys.argv[3:], sys.argv[2])
    else:
        main_export()
