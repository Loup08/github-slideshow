"""Matières des sculptures (Cycles) et chargement des .npz. argile(True) : tout devient gris, comme un modèle dans la fenêtre de Blender."""
import bpy, os, numpy as np
from sculpt import maillage, MAT
NG = {}
class N:   # petit constructeur de nœuds
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.t.nodes.clear(); s.o = s.n('ShaderNodeOutputMaterial')
    def n(s, k, **a): x = s.t.nodes.new(k); [setattr(x, q, v) for q, v in a.items()]; return x
    def l(s, a, b): s.t.links.new(a, b)
    def p(s, col=(.5, .5, .5), r=.4, me=0, **a):
        b = s.n('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me; [b.inputs[k.replace('_', ' ')].__setattr__('default_value', v) for k, v in a.items()]; return b
    def at(s, k): x = s.n('ShaderNodeAttribute'); x.attribute_name = k; return x
    def m(s, op, a, b=None, c=None):
        x = s.n('ShaderNodeMath', operation=op)
        for i, q in enumerate((a, b, c)):
            if q is None: continue
            if isinstance(q, (int, float)): x.inputs[i].default_value = q
            else: s.l(q, x.inputs[i])
        return x.outputs[0]
    def mr(s, v, a, b, c, d): x = s.n('ShaderNodeMapRange'); s.l(v, x.inputs[0]); [x.inputs[i + 1].__setattr__('default_value', q) for i, q in enumerate((a, b, c, d))]; return x.outputs[0]
    def rampe(s, v, E):
        x = s.n('ShaderNodeValToRGB'); s.l(v, x.inputs[0]); e = x.color_ramp.elements
        while len(e) < len(E): e.new(.5)
        for i, (p, c) in enumerate(E): e[i].position = p; e[i].color = (*c, 1)
        return x.outputs[0]
    def bruit(s, sc, det=4, coo='Object', kind='ShaderNodeTexNoise'): tc = s.n('ShaderNodeTexCoord'); x = s.n(kind); x.inputs['Scale'].default_value = sc; s.l(tc.outputs[coo], x.inputs['Vector']); (x.inputs['Detail'].__setattr__('default_value', det) if 'Detail' in x.inputs else None); return x.outputs[0]
    def bosse(s, h, st, d, b): x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = st; x.inputs['Distance'].default_value = d; s.l(h, x.inputs['Height']); s.l(x.outputs[0], b.inputs['Normal'])
    def mix(s, f, a, b): x = s.n('ShaderNodeMixShader'); (s.l(f, x.inputs[0]) if not isinstance(f, (int, float)) else x.inputs[0].__setattr__('default_value', f)); s.l(a, x.inputs[1]); s.l(b, x.inputs[2]); return x.outputs[0]
    def out(s, x): s.l(x if not hasattr(x, 'outputs') else x.outputs[0], s.o.inputs[0])
ARGILE = [False]; ECH = 10.   # sculptures : 1 unité = 1 dm ; ECH = échelle des reliefs fins
def usure(b): g = b.n('ShaderNodeNewGeometry'); return b.mr(g.outputs['Pointiness'], .43, .57, 0, 1)
def or_shader(b, sombre=.35):
    u = usure(b); nz = b.bruit(6, 6); q = b.p((1, .62, .24), .22, 1); b.l(b.rampe(u, [(.15, (.10 * sombre * 2, .045 * sombre * 2, .012)), (.45, (.80, .46, .14)), (.8, (1, .74, .34))]), q.inputs['Base Color']); b.l(b.m('ADD', b.mr(nz, .3, .7, .12, .34), b.mr(u, 0, .5, .25, 0)), q.inputs['Roughness']); b.bosse(b.bruit(60, 3), .12, .02, q); return q
def matiere(k, tex=None):
    key = (k, tex, ARGILE[0])
    if key in NG: return NG[key]
    m = NG[key] = bpy.data.materials.new(k); b = N(m)
    if ARGILE[0]:
        u = usure(b); q = b.p((.3, .3, .3), .48); b.l(b.rampe(u, [(.1, (.045, .044, .046)), (.5, (.26, .255, .26)), (.9, (.60, .595, .60))]), q.inputs['Base Color']); b.out(q); return m
    if k == 'porcelaine':
        u = usure(b); q = b.p((.86, .80, .72), .16, Subsurface_Weight=.35, Subsurface_Scale=.12, Coat_Weight=.6, Coat_Roughness=.05); q.inputs['Subsurface Radius'].default_value = (1, .45, .28); b.l(b.rampe(b.m('MULTIPLY', b.at('teinte').outputs['Fac'], b.mr(u, .1, .6, .72, 1.05)), [(.2, (.10, .06, .045)), (.5, (.66, .55, .46)), (.63, (.90, .84, .76))]), q.inputs['Base Color'])
        lk = b.p((.13, .003, .008), .16, Coat_Weight=1.); nr = b.p((.012, .011, .014), .20, Coat_Weight=.7); uv = b.n('ShaderNodeUVMap'); sp = b.n('ShaderNodeSeparateXYZ'); b.l(uv.outputs[0], sp.inputs[0]); s1 = b.mix(b.mr(sp.outputs[0], .35, .55, 0, 1), q.outputs[0], lk.outputs[0]); s2 = b.mix(b.mr(sp.outputs[1], .30, 1.0, 0, .86), s1, nr.outputs[0]); b.out(b.mix(b.mr(b.at('dore').outputs['Fac'], .2, .5, 0, 1), s2, or_shader(b).outputs[0]))
    elif k == 'or_': b.out(or_shader(b))
    elif k == 'obsidienne':
        q = b.p((.012, .013, .018), .18, Coat_Weight=.8, Coat_Roughness=.06); b.l(b.rampe(b.at('teinte').outputs['Fac'], [(.2, (.004, .006, .010)), (.6, (.012, .022, .030)), (.95, (.022, .055, .065))]), q.inputs['Base Color']); b.l(b.mr(b.bruit(14, 6), .3, .7, .10, .36), q.inputs['Roughness']); b.bosse(b.bruit(30, 5), .18, .02, q); b.out(b.mix(b.mr(b.at('dore').outputs['Fac'], .35, .65, 0, 1), q.outputs[0], or_shader(b).outputs[0]))
    elif k == 'bete':   # cuir de roche sombre, or dans les fissures et sur les arêtes
        u = usure(b); q = b.p((.02, .05, .055), .40, Coat_Weight=.22, Coat_Roughness=.18); b.l(b.rampe(b.m('MULTIPLY', b.at('teinte').outputs['Fac'], b.mr(u, .15, .75, .35, 1.5)), [(.12, (.001, .003, .004)), (.45, (.010, .025, .030)), (.62, (.030, .068, .075)), (.9, (.11, .18, .185))]), q.inputs['Base Color']); b.l(b.mr(b.bruit(3, 6), .3, .7, .30, .52), q.inputs['Roughness']); b.bosse(b.bruit(9, 6), .25, .03, q); g = or_shader(b); b.out(b.mix(b.mr(b.at('dore').outputs['Fac'], .45, .75, 0, .92), q.outputs[0], g.outputs[0]))
    elif k == 'laque': q = b.p((.010, .008, .010), .26, Coat_Weight=.5, Coat_Roughness=.12, Anisotropic=.5); b.l(b.rampe(b.at('teinte').outputs['Fac'], [(.4, (.006, .005, .007)), (.8, (.026, .016, .014))]), q.inputs['Base Color']); b.out(q)
    elif k == 'rubis': b.out(b.p((.42, .004, .012), .03, Coat_Weight=1., Emission_Color=(.7, .01, .02, 1), Emission_Strength=.12))
    elif k == 'braise': b.out(b.p((.1, .02, 0), .2, Emission_Color=(1, .32, .05, 1), Emission_Strength=3.5))
    elif k == 'oeil':   # globe noir, iris incandescent
        uv = b.n('ShaderNodeUVMap'); sp = b.n('ShaderNodeSeparateXYZ'); b.l(uv.outputs[0], sp.inputs[0]); r = sp.outputs[0]; fi = b.at('teinte').outputs['Fac']; an = b.m('MULTIPLY', b.mr(r, .050, .085, 0, 1), b.mr(r, .115, .140, 1, 0)); q = b.p((.006, .005, .006), .04, Coat_Weight=1., Coat_Roughness=.01); e = b.m('MULTIPLY', an, b.mr(fi, .3, .7, .10, 1.3)); q.inputs['Emission Color'].default_value = (1, .34, .05, 1); iz = b.m('MULTIPLY', e, 1.5); iz.node.name = 'IRIS'; b.l(iz, q.inputs['Emission Strength']); b.out(q)
    elif k in ('carte', 'dos'):
        t = b.n('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex, check_existing=True); uv = b.n('ShaderNodeUVMap'); b.l(uv.outputs[0], t.inputs[0]); q = b.p(r=.38, Coat_Weight=.25, Coat_Roughness=.12); mu = b.n('ShaderNodeVectorMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = (.60, .55, .47); b.l(t.outputs[0], mu.inputs[0]); b.l(mu.outputs[0], q.inputs['Base Color']); b.out(q)
    elif k == 'papier': b.out(b.p((.50, .45, .37), .6))
    else: b.out(b.p((.02, .02, .02), .6))
    return m
ORDRE = sorted(MAT, key=MAT.get)
def charge(f, nom):
    d = np.load(f); me = maillage(nom, d['v'], d['f'], dict(dore=d['g'], teinte=d['c']), d['m'], d['uv']); return me, d
def habille(me):
    x = np.empty(len(me.polygons), 'i4'); me.polygons.foreach_get('material_index', x); me.materials.clear(); [me.materials.append(matiere(k if k not in ('carte', 'dos', 'tissu') else 'papier')) for k in ORDRE]; me.polygons.foreach_set('material_index', x); me.update()
def carte(nom, tex, W=1., H=1.4, courbe=.10):   # une carte un peu bombée, recto et verso
    nx, ny, r, e = 14, 18, .07, .006; V, UV, F, M = [], [], [], []
    for cote in (1, -1):
        q = len(V)
        for j in range(ny + 1):
            y = j / ny - .5
            for i in range(nx + 1):
                x = i / nx - .5; X, Y = x * W, y * H; cx, cy = abs(X) - (W / 2 - r), abs(Y) - (H / 2 - r)
                if cx > 0 and cy > 0: l = np.hypot(cx, cy); k = max(cx, cy) / l; X = np.sign(X) * (W / 2 - r + cx * k); Y = np.sign(Y) * (H / 2 - r + cy * k)
                V.append((X, Y, courbe * (1 - (2 * X / W) ** 2) * .5 + courbe * .4 * (2 * Y / H) ** 2 + e * cote)); UV.append((X / W + .5 if cote > 0 else .5 - X / W, Y / H + .5))
        for j in range(ny):
            for i in range(nx): a = q + j * (nx + 1) + i; g = [a, a + 1, a + nx + 2, a + nx + 1]; F.append(g if cote > 0 else g[::-1]); M.append(0 if cote > 0 else 1)
    me = maillage('carte' + nom, np.array(V), np.array(F), {}, np.array(M), np.array(UV), conv=False); me.materials.append(matiere('carte', os.path.join(tex, f'card-{nom}.png'))); me.materials.append(matiere('dos', os.path.join(tex, 'card-back.png'))); return me
