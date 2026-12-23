"""DOUBLE JEU — paysages lointains des cartes de duel : terrain, mer, arbres, hameaux, rendus en panorama autour de la carte."""
from carte import *
R = np.random.RandomState


def bruit(x, y, g, oct=5, k=.5):
    """bruit de valeurs lissé, plusieurs octaves"""
    o = np.zeros_like(x); a = 1.; T = 0
    for i in range(oct):
        P = R(g + i * 17).rand(256, 256); f = 2. ** i; u, v = x * f + i * 13.7, y * f + i * 7.1; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - iu, v - iv; fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv); q = lambda a_, b_: P[(iu + a_) % 256, (iv + b_) % 256]
        o += a * ((q(0, 0) * (1 - fu) + q(1, 0) * fu) * (1 - fv) + (q(0, 1) * (1 - fu) + q(1, 1) * fu) * fv); T += a; a *= k
    return o / T


ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def mat_brume(nom, haze, dist, rug=1., metal=0., coul=None, spec=.1, bosse=None, emi=None):
    """matière à couleurs de sommets, noyée dans la brume selon la distance"""
    m = bpy.data.materials.new(nom); m.use_nodes = True; N = m.node_tree; L = N.links; b = N.nodes['Principled BSDF']; out = N.nodes['Material Output']; b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    if coul is None: a = N.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; L.new(a.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*coul, 1)
    if bosse:
        t = N.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bosse[0]; t.inputs['Detail'].default_value = 6; g = N.nodes.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'], t.inputs['Vector']); u = N.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bosse[1]; u.inputs['Distance'].default_value = bosse[2]; L.new(t.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    if emi: b.inputs['Emission Color'].default_value = (*emi[0], 1); b.inputs['Emission Strength'].default_value = emi[1]
    cd = N.nodes.new('ShaderNodeCameraData'); q = N.nodes.new('ShaderNodeMath'); q.operation = 'DIVIDE'; q.inputs[1].default_value = -dist; L.new(cd.outputs['View Distance'], q.inputs[0]); e = N.nodes.new('ShaderNodeMath'); e.operation = 'EXPONENT'; L.new(q.outputs[0], e.inputs[0]); em = N.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*haze, 1); mi = N.nodes.new('ShaderNodeMixShader'); L.new(e.outputs[0], mi.inputs[0]); L.new(em.outputs[0], mi.inputs[1]); L.new(b.outputs[0], mi.inputs[2])
    lp = N.nodes.new('ShaderNodeLightPath'); m2 = N.nodes.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Camera Ray'], m2.inputs[0]); L.new(b.outputs[0], m2.inputs[1]); L.new(mi.outputs[0], m2.inputs[2]); L.new(m2.outputs[0], out.inputs['Surface']); return m


def objet(nom, V, F, mat, C=None, lisse=True):
    me = bpy.data.meshes.new(nom); me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); n = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, n, dtype=np.int32)); me.update(calc_edges=True)
    if C is not None: a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
    if lisse: me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    me.materials.append(mat); o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); return o


def terrain(H, col, mat, r0=70, r1=7000, na=1440, nr=260):
    """nappe polaire autour de la carte ; H(x, y) hauteur, col(x, y, h, pente) couleur (repère Blender)"""
    a = np.linspace(0, 2 * np.pi, na, endpoint=False); r = r0 * (r1 / r0) ** np.linspace(0, 1, nr); A, Q = np.meshgrid(a, r); x, y = np.cos(A) * Q, np.sin(A) * Q; h = H(x, y); e = np.maximum(1, Q * .004); p = np.hypot(H(x + e, y) - h, H(x, y + e) - h) / e
    i, j = np.meshgrid(np.arange(na), np.arange(nr - 1)); k = lambda u, v: v * na + u % na; F = np.stack([k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)], -1).reshape(-1, 4)[:, ::-1]
    return objet('terrain', np.stack([x, y, h], -1).reshape(-1, 3), F, mat, col(x, y, h, p).reshape(-1, 3))


def semis(M, F, P, S, mat, C, rz=None):
    """recopie un petit modèle (M, F) aux points P, échelles S (n,3), couleurs C (n,3)"""
    n = len(P); a = R(3).rand(n) * 6.28 if rz is None else rz; c, s = np.cos(a)[:, None], np.sin(a)[:, None]; m = M[None] * S[:, None]; V = np.stack([m[..., 0] * c - m[..., 1] * s, m[..., 0] * s + m[..., 1] * c, m[..., 2]], -1) + P[:, None]; return objet('semis', V.reshape(-1, 3), (F[None] + np.arange(n)[:, None, None] * len(M)).reshape(-1, F.shape[1]), mat, np.repeat(C, len(M), 0))


def boule(sub=2, g=1, k=.35):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1); V = np.array([v.co for v in b.verts]); F = np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); q = bruit(V[:, 0] * 2.2 + 5, V[:, 1] * 2.2 + V[:, 2] * 1.7 + 5, g, 3); return V * (1 - k / 2 + k * q)[:, None], F


def olivier(sub, g):
    """houppier irrégulier : plusieurs masses de feuillage, tronc fourchu"""
    r = R(g); V, F, b = [], [], 0; M, G = boule(sub, g, .9)
    for i in range(7): a = i * .9 + r.rand(); q = r.uniform(.42, .66); m = M * (q, q, q * .8) + (math.cos(a) * .55 * (i > 0), math.sin(a) * .55 * (i > 0), r.uniform(-.15, .35)); V.append(m); F.append(G + b); b += len(m)
    t = np.array([(math.cos(k * 2.1) * w, math.sin(k * 2.1) * w, z) for z, w in ((-1.6, .13), (0, .08)) for k in range(3)]); V.append(t); F.append(np.array([(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4), (2, 0, 3), (2, 3, 5)]) + b); return np.concatenate(V), np.concatenate(F)


def hameau(P, ori, mats, g=1, mur=(.72, .55, .38), toit=(.42, .16, .08), k=1.):
    """maisons simples à toit à deux pentes, quelques fenêtres allumées"""
    r = R(g); V, F, C, VL, FL = [], [], [], [], []
    for x, y, z in P:
        w, d, h, a = r.uniform(5, 9) * k, r.uniform(6, 12) * k, r.uniform(5, 9) * k, ori + r.choice([0, 1.57]) + r.normal(0, .08); ca, sa = math.cos(a), math.sin(a); t = w * .22
        q = np.array([(-w / 2, -d / 2, -8), (w / 2, -d / 2, -8), (w / 2, d / 2, -8), (-w / 2, d / 2, -8), (-w / 2, -d / 2, h), (w / 2, -d / 2, h), (w / 2, d / 2, h), (-w / 2, d / 2, h), (0, -d / 2, h + t), (0, d / 2, h + t), (-w / 2 - .4, -d / 2 - .3, h), (w / 2 + .4, -d / 2 - .3, h), (w / 2 + .4, d / 2 + .3, h), (-w / 2 - .4, d / 2 + .3, h), (0, -d / 2 - .3, h + t + .3), (0, d / 2 + .3, h + t + .3)]); b = sum(map(len, V)); W = np.stack([q[:, 0] * ca - q[:, 1] * sa + x, q[:, 0] * sa + q[:, 1] * ca + y, q[:, 2] + z], 1)
        V.append(W); F += [[b + i for i in f] for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8, 8), (6, 7, 9, 9), (10, 14, 15, 13), (11, 12, 15, 14))]; m = np.array(mur) * r.uniform(.8, 1.15); C.append(np.array([m] * 10 + [np.array(toit) * r.uniform(.75, 1.2)] * 6))
        for f in range(4):
            for _ in range(3):
                if r.rand() < .35:
                    u, v = r.uniform(-.38, .38), r.uniform(1.2, h - 1.8); e = .06; p = [(u * w + i * .45 * k, -d / 2 - e, v + j * .65 * k) if f == 0 else (u * w + i * .45 * k, d / 2 + e, v + j * .65 * k) if f == 1 else (-w / 2 - e, u * d + i * .45 * k, v + j * .65 * k) if f == 2 else (w / 2 + e, u * d + i * .45 * k, v + j * .65 * k) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b2 = len(VL); VL += [(c[0] * ca - c[1] * sa + x, c[0] * sa + c[1] * ca + y, c[2] + z) for c in p]; FL.append([b2, b2 + 1, b2 + 2, b2 + 3])
    V = np.concatenate(V); T = np.array([[f[0], f[1], f[2]] for f in F] + [[f[0], f[2], f[3]] for f in F if f[2] != f[3]]); objet('hameau', V, T, mats[0], np.concatenate(C), False)
    if VL: objet('feux', np.array(VL), np.array(FL), mats[1], None, False)


# ---------------------------------------------------------------------- le village : collines d'oliviers, mer au couchant
def village():
    haze = (.80, .42, .22); az = math.atan2(.30, -.80) # azimut du soleil (repère Blender : x inversé, y = z du jeu)
    def mer(x, y): d = np.abs((np.arctan2(y, x) - az + np.pi) % (2 * np.pi) - np.pi); return ss(1.15, .62, d + (bruit(x * .0011 + 9, y * .0011, 5, 3) - .5) * .5)
    def H(x, y):
        r = np.hypot(x, y); n = bruit(x * .0009 + 3, y * .0009 + 8, 1, 6); m = 1 - np.abs(bruit(x * .0006, y * .0006 + 4, 9, 6) * 2 - 1); v = -7 - 52 * ss(68, 330, r); mt = ss(260, 1500, r) * (n * 190 - 20) + ss(1100, 4300, r) * (m ** 2.2 * 620 + 60); pet = (bruit(x * .012, y * .012, 21, 4) - .5) * 14 * ss(75, 200, r); s = mer(x, y); s = s * ss(330, 1100, r)
        t = v + mt + pet; te = np.round(t / 3.2) * 3.2; t = np.where((r > 90) & (r < 700) & (bruit(x * .006, y * .006, 31, 2) > .48), t * .35 + te * .65, t); return t * (1 - s) + (-95) * s
    def col(x, y, h, p):
        q = bruit(x * .02, y * .02, 41, 4)[..., None]; g = bruit(x * .004, y * .004, 47, 3)[..., None]; c = np.array([.16, .17, .055]) * (1 - q) + np.array([.42, .32, .13]) * q; c = c * (1 - ss(.45, .62, g) * .7) + np.array([.10, .14, .045]) * ss(.45, .62, g) * .7; ro = ss(.45, .9, p)[..., None]; return (c * (1 - ro) + np.array([.46, .38, .28]) * ro) * (.75 + .5 * q)
    mt = mat_brume('terre', haze, 5200., bosse=(.35, .5, 1.2)); terrain(H, col, mt)
    me = mat_brume('mer', (.95, .50, .24), 9000., rug=.16, coul=(.012, .035, .045), spec=.5, bosse=(.05, .35, 2.)); a = np.linspace(0, 6.2832, 129)[:-1]; objet('mer', np.concatenate([np.stack([np.cos(a) * r, np.sin(a) * r, a * 0 - 72], 1) for r in (200, 60000)]), np.array([[i, (i + 1) % 128, 128 + (i + 1) % 128, 128 + i] for i in range(128)])[:, ::-1], me)
    r = R(5); n = 26000; a = r.rand(n) * 6.283; d = 105 * (3000 / 105) ** r.rand(n) ** .72; x, y = np.cos(a) * d, np.sin(a) * d; h = H(x, y); ok = (h > -66) & (bruit(x * .006, y * .006, 47, 3) + r.rand(n) * .35 > .62); x, y, h, d = x[ok], y[ok], h[ok], d[ok]; n = len(x); cy = r.rand(n) < .16; mf = mat_brume('feuil', haze, 5200.)
    for g, (sub, sel) in enumerate(((3, d < 260), (2, (d >= 260) & (d < 900)), (1, d >= 900))):
        for c in (0, 1):
            M, F = boule(sub, 3 + g, .55) if c or g > 1 else olivier(sub - 1, 3 + g)
            s = sel & (cy == bool(c)); m = s.sum(); k = r.uniform(.7, 1.35, m); S = np.stack([k * 2.5, k * 2.5, k * 2.2], 1) if not c else np.stack([k * 1.1, k * 1.1, k * 5.5], 1); P = np.stack([x[s], y[s], h[s] + (k * 3.1 if not c else k * 5)], 1); C = (np.array([.13, .16, .075]) if not c else np.array([.035, .065, .025]))[None] * r.uniform(.7, 1.3, (m, 1)); semis(M, F, P, S, mf, C)
    # hameaux perchés, tour de guet, village d'en face
    mh, ml = mat_brume('murs', haze, 5200.), mat_brume('feux', haze, 5200., coul=(0, 0, 0), emi=((1., .55, .2), 14.))
    for i, (an, di, nb, et) in enumerate(((2.0, 420, 26, 45), (-1.35, 620, 34, 60), (.35, 900, 46, 85), (3.9, 780, 22, 50), (1.2, 1500, 60, 120), (-.6, 1700, 60, 120))):
        q = R(50 + i); cx, cy_ = math.cos(an) * di, math.sin(an) * di; P = np.stack([cx + q.normal(0, et, nb), cy_ + q.normal(0, et * .6, nb)], 1); hh = H(P[:, 0], P[:, 1]); P = [(p[0], p[1], z) for p, z in zip(P, hh) if z > -60]
        if P: hameau(P, an, (mh, ml), 60 + i)
        if P: t = max(P, key=lambda p: p[2]); hameau([(t[0], t[1], t[2] + 0)], an, (mh, ml), 80 + i, k=.7); objet('tour', np.array([(t[0] + sx * 2.6, t[1] + sy * 2.6, t[2] + zz) for zz in (-5, 21) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(t[0], t[1], t[2] + 27)]), np.array([(0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)]), mh, np.array([(.72, .55, .38)] * 8 + [(.40, .15, .08)]), False)


def nuages(n, tree_out, c0, c1, seuil=(.52, .72), ech=3.2, force=1., allonge=5.):
    """nuages effilés mélangés au ciel du monde : couleurs c0 (ombre) et c1 (lisière éclairée)"""
    L = n.links; N = n.nodes.new; tc = N('ShaderNodeTexCoord'); se = N('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], se.inputs[0]); ad = N('ShaderNodeMath'); ad.operation = 'ADD'; ad.inputs[1].default_value = .18; L.new(se.outputs[2], ad.inputs[0]); dv = []
    for i in (0, 1): q = N('ShaderNodeMath'); q.operation = 'DIVIDE'; L.new(se.outputs[i], q.inputs[0]); L.new(ad.outputs[0], q.inputs[1]); dv.append(q)
    co = N('ShaderNodeCombineXYZ'); L.new(dv[0].outputs[0], co.inputs[0]); m = N('ShaderNodeMath'); m.operation = 'MULTIPLY'; m.inputs[1].default_value = allonge / 3; L.new(dv[1].outputs[0], m.inputs[0]); L.new(m.outputs[0], co.inputs[1]); t = N('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = ech / 3; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .58; t.inputs['Distortion'].default_value = .5; L.new(co.outputs[0], t.inputs['Vector'])
    r = N('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value, r.inputs[2].default_value = seuil; L.new(t.outputs[0], r.inputs[0]); r2 = N('ShaderNodeMapRange'); r2.inputs[1].default_value = -.01; r2.inputs[2].default_value = .10; L.new(se.outputs[2], r2.inputs[0]); mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(r.outputs[0], mu.inputs[0]); L.new(r2.outputs[0], mu.inputs[1]); mu2 = N('ShaderNodeMath'); mu2.operation = 'MULTIPLY'; mu2.inputs[1].default_value = force; L.new(mu.outputs[0], mu2.inputs[0])
    cr = N('ShaderNodeMix'); cr.data_type = 'RGBA'; cr.inputs[6].default_value = (*c1, 1); cr.inputs[7].default_value = (*c0, 1); L.new(r.outputs[0], cr.inputs[0]); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(mu2.outputs[0], mx.inputs[0]); L.new(tree_out, mx.inputs[6]); L.new(cr.outputs[2], mx.inputs[7]); return mx.outputs[2]


# ---------------------------------------------------------------------- le port : ville de l'autre côté de la rade, grues, cargos
def boites(P, nom, mat, cols=None):
    """P = [(cx, cy, z0, w, d, h, angle)] : pavés réunis en un seul maillage"""
    P = np.asarray(P, float); q = np.array([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], float); F = np.array([(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]); c, s = np.cos(P[:, 6])[:, None], np.sin(P[:, 6])[:, None]; x = q[None, :, 0] * P[:, 3:4] / 2; y = q[None, :, 1] * P[:, 4:5] / 2
    V = np.stack([x * c - y * s + P[:, :1], x * s + y * c + P[:, 1:2], P[:, 2:3] + q[None, :, 2] * P[:, 5:6]], -1); return objet(nom, V.reshape(-1, 3), (F[None] + np.arange(len(P))[:, None, None] * 8).reshape(-1, 4), mat, np.repeat(np.asarray(cols, float), 8, 0) if cols is not None else None, False)


def mat_ville(nom, haze, dist, pas=(3.4, 3.4, 3.3), seuil=.66, force=7.):
    """façades de nuit : fenêtres éclairées au hasard, dans la brume"""
    m = mat_brume(nom, haze, dist, coul=(.018, .020, .026)); N = m.node_tree; L = N.links; b = N.nodes['Principled BSDF']; g = N.nodes.new('ShaderNodeNewGeometry'); v = lambda op, *a: (lambda q: (setattr(q, 'operation', op), [L.new(x, q.inputs[i]) if hasattr(x, 'links') else setattr(q.inputs[i], 'default_value', x) for i, x in enumerate(a)], q)[2])(N.nodes.new('ShaderNodeVectorMath'))
    M = lambda op, *a: (lambda q: (setattr(q, 'operation', op), [L.new(x, q.inputs[i]) if hasattr(x, 'links') else setattr(q.inputs[i], 'default_value', x) for i, x in enumerate(a)], q.outputs[0])[2])(N.nodes.new('ShaderNodeMath'))
    s = v('SNAP', g.outputs['Position'], pas); w = N.nodes.new('ShaderNodeTexWhiteNoise'); L.new(s.outputs[0], w.inputs[0]); f = v('FRACTION', v('DIVIDE', g.outputs['Position'], pas).outputs[0]); se = N.nodes.new('ShaderNodeSeparateXYZ'); L.new(f.outputs[0], se.inputs[0]); no = N.nodes.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], no.inputs[0])
    k = M('MULTIPLY', M('GREATER_THAN', w.outputs[0], seuil), M('MULTIPLY', M('LESS_THAN', M('ABSOLUTE', M('SUBTRACT', se.outputs[2], .5)), .28), M('LESS_THAN', M('ABSOLUTE', no.outputs[2]), .5))); cr = N.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (1., .52, .20, 1); cr.color_ramp.elements[1].color = (.62, .80, 1., 1); cr.color_ramp.elements.new(.6).color = (1., .72, .42, 1); se2 = N.nodes.new('ShaderNodeSeparateXYZ'); L.new(w.outputs[1], se2.inputs[0]); L.new(se2.outputs[1], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Emission Color']); L.new(M('MULTIPLY', k, M('MULTIPLY', M('ADD', se2.outputs[2], .25), force)), b.inputs['Emission Strength']); return m


def lampes(P, coul, force, r, nom='lampes'):
    m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*coul, 1); b.inputs['Emission Strength'].default_value = force; M, F = boule(1, 1, 0); P = np.asarray(P, float); semis(M, F, P, np.repeat(np.full((len(P), 1), 1.) * np.broadcast_to(np.asarray(r, float).reshape(-1, 1), (len(P), 1)), 3, 1), m, np.ones((len(P), 3)))


def port():
    haze = (.034, .028, .026); r = R(11); eau = mat_brume('eau', (.030, .026, .026), 5000., rug=.11, coul=(.004, .008, .011), spec=.5, bosse=(.06, .55, 2.5)); a = np.linspace(0, 6.2832, 97)[:-1]
    objet('eau', np.concatenate([np.stack([np.cos(a) * q, np.sin(a) * q, a * 0 - 2.2], 1) for q in (40, 60000)]), np.array([[i, (i + 1) % 96, 96 + (i + 1) % 96, 96 + i] for i in range(96)])[:, ::-1], eau)
    # terre-plein du port derrière les murs (z du jeu = y de Blender)
    q = mat_brume('sol', haze, 3000., coul=(.03, .028, .026)); boites([(0, s * 260, -2.2, 700, 420, 2.1, 0) for s in (-1, 1)], 'terre', q)
    B, C = [], []
    for i in range(150): # piles et hangars proches
        s = r.choice([-1, 1]); x, y = r.uniform(-330, 330), s * r.uniform(105, 440); n = r.randint(1, 5); B.append((x, y, 0, 12.2, 2.44 * r.randint(1, 5), 2.6 * n, r.choice([0, 1.57]))); C.append(np.array([(.30, .08, .05), (.06, .14, .24), (.08, .18, .11), (.36, .20, .05), (.25, .26, .27)][r.randint(5)]) * .8)
    mc = mat_brume('piles', haze, 3000.); boites(B, 'piles', mc, C); so = [(r.uniform(-330, 330), s * r.uniform(110, 430), r.uniform(12, 18)) for s in (-1, 1) for _ in range(26)]; lampes(so, (1., .50, .16), 9., .6)
    for x, y, z in so[::3]: l = bpy.data.lights.new('s', 'POINT'); l.energy = 30000; l.color = (1., .55, .22); o = bpy.data.objects.new('s', l); o.location = (x, y, z - 1); bpy.context.scene.collection.objects.link(o)
    # ville : bandes d'immeubles tout autour de la rade, tours au centre
    B = []
    for i in range(1500):
        an = r.uniform(0, 6.283); cote = abs(math.sin(an)) > .62; d = r.uniform(620, 1500) if cote else r.uniform(900, 1900); ce = math.exp(-((an - .35) / .35) ** 2) + .8 * math.exp(-((an - 3.5) / .3) ** 2); h = r.uniform(10, 30) * (1 + ce * r.uniform(0, 5.5)); w = r.uniform(14, 34); B.append((math.cos(an) * d, math.sin(an) * d, -2, w, r.uniform(14, 34), h, r.choice([0, .4, -.3, .9])))
    boites(B, 'ville', mat_ville('ville', haze, 2300., force=1.5)); H = sorted(B, key=lambda b: -b[5])[:40]; lampes([(b[0], b[1], b[2] + b[5] + 3) for b in H], (1., .06, .03), 14., 1.3, 'balises'); lampes([(math.cos(t) * d, math.sin(t) * d, 3) for t, d in zip(r.uniform(0, 6.283, 420), r.uniform(590, 900, 420))], (1., .62, .28), 5., 1.0, 'quais')
    # collines noires derrière la ville
    terrain(lambda x, y: -30 + ss(1900, 4200, np.hypot(x, y)) * (60 + 330 * bruit(x * .0007 + 4, y * .0007, 3, 5)), lambda x, y, h, p: np.repeat((h * 0 + .012)[..., None], 3, -1), mat_brume('monts', haze, 3800.), 1700, 6000, 360, 40); th = r.uniform(0, 6.283, 700); dh = r.uniform(2000, 3000, 700); lampes(np.stack([np.cos(th) * dh, np.sin(th) * dh, -30 + ss(1900, 4200, dh) * (60 + 330 * bruit(np.cos(th) * dh * .0007 + 4, np.sin(th) * dh * .0007, 3, 5)) + 4], 1), (1., .66, .34), 2.6, 1.5, 'villas')
    # grues de quai et cargos dans la rade (vers ±x)
    B, bal, pro = [], [], []
    for x, y, a in ((-190, 74, 0), (-255, 80, 0), (-330, 76, 0), (200, -76, 0), (270, -80, 0), (345, -78, 0), (150, 78, 0), (-140, -80, 0)):
        for u in (-9, 9):
            for v in (-12, 12): B.append((x + u, y + v, 0, 1.6, 1.6, 42, 0))
        B += [(x - 9, y, 41, 2, 30, 2.5, 0), (x + 9, y, 41, 2, 30, 2.5, 0), (x - 3, y - np.sign(y) * 14, 43, 1.6, 92, 3.0, 0), (x + 3, y - np.sign(y) * 14, 43, 1.6, 92, 3.0, 0), (x, y, 42, 20, 2, 3, 0), (x, y + np.sign(y) * 12, 46, 9, 12, 7, 0), (x, y, 46, 1.4, 1.4, 20, 0)]; bal += [(x, y, 67), (x, y - np.sign(y) * 60, 47)]; pro += [(x - 5, y - np.sign(y) * v, 42) for v in (6, 22, 38)]
    boites(B, 'grues', mat_brume('grue', haze, 2600., coul=(.10, .045, .015))); lampes(bal, (1., .06, .03), 26., .8, 'bal'); lampes(pro, (.8, .9, 1.), 26., .75, 'pro')
    B, C, F = [], [], []
    for x, y, a, k in ((-430, 6, .1, 1.), (520, -20, -.12, 1.2), (-800, 210, .6, 1.), (900, 260, -.4, 1.1)):
        c, s = math.cos(a), math.sin(a); P = lambda u, v: (x + u * c - v * s, y + u * s + v * c); L_ = 150 * k
        B.append((*P(0, 0), -3, L_, 24, 12, a)); C.append((.10, .03, .025)); B.append((*P(L_ * .38, 0), 9, 14, 22, 20, a)); C.append((.4, .4, .4)); F += [(*P(L_ * .38 - 7.4, v), 22) for v in range(-9, 10, 3)] + [(*P(-L_ * .46, 0), 26), (*P(L_ * .38, 0), 33)]
        for i in range(9):
            for j in range(4): B.append((*P(-L_ * .42 + i * 13, -8.5 + j * 5.7), 9, 12, 5.2, 2.6 * r.randint(1, 6), a)); C.append(np.array([(.30, .08, .05), (.06, .14, .24), (.08, .18, .11), (.36, .20, .05)][r.randint(4)]) * .6)
    boites(B, 'cargos', mc, C); lampes(F, (1., .75, .45), 9., .7, 'hublots')
    # phare au bout de la jetée
    boites([(-620, -170, -3, 260, 9, 5, .5), (-520, -118, 0, 7, 7, 26, .3)], 'phare', q); lampes([(-520, -118, 29)], (1., .92, .7), 90., 2., 'phare')


def port_ciel(monde):
    def f(n): monde(n); b = n.nodes['Background']; o = nuages(n, b.inputs[0].links[0].from_socket, (.007, .009, .014), (.075, .058, .050), (.38, .66), 2.2, .9, 3.6); n.links.new(o, b.inputs[0])
    return f


# ---------------------------------------------------------------------- la banquise : montagnes, séracs, icebergs, étoiles
def polaire():
    haze = (.050, .115, .150)
    cr = lambda x, y, f, g, o=2: 1 - np.abs(bruit(x * f + 3, y * f + 5, g, o, .4) * 2 - 1) # lignes de crête
    def h(x, y):
        r = np.hypot(x, y); wx, wy = x + 260 * (bruit(x * .0016, y * .0016, 71, 2) - .5), y + 260 * (bruit(x * .0016, y * .0016, 73, 2) - .5); a = cr(wx, wy, .00075, 61, 1) ** 3; b = cr(wx, wy, .0022, 67, 1) ** 2; c = cr(wx, wy, .0062, 69, 1) ** 2
        return -2 + (bruit(x * .02, y * .02, 63, 4) - .5) * 9 * ss(60, 200, r) * (1 - ss(600, 1500, r)) + ss(650, 2600, r) * (a * 1050 + b * (90 + 420 * a) + c * (24 + 130 * a)) + ss(150, 500, r) * 14 * bruit(x * .004, y * .004, 65, 3)
    def c(x, y, z, p): k = (ss(1.5, 2.2, p + .5 * (bruit(x * .012, y * .012, 75, 4) - .5)) * ss(40, 200, z))[..., None]; return np.array([.80, .86, .92]) * (1 - k) + np.array([.085, .10, .125]) * k
    terrain(h, c, mat_brume('neige', haze, 6500., rug=.7, bosse=(.05, .3, 3.)), 24, 8000, 2000, 320)
    r = R(8); V, C, F, b = [], [], [], 0; from scipy.spatial import ConvexHull
    for i in range(420): # séracs et aiguilles
        a = r.uniform(0, 6.283); d = 90 * (1500 / 90) ** r.rand(); x, y = math.cos(a) * d, math.sin(a) * d; z = float(h(np.array([x]), np.array([y]))[0]); w = r.uniform(3, 9) * (1 + d / 500); q = r.uniform(-1, 1, (18, 3)) * (w, w * .8, w * r.uniform(.5, 1.5)) + (x, y, z); H_ = ConvexHull(q)
        for t in H_.simplices: V.append(q[t]); F.append((b, b + 1, b + 2)); C += [(.34, .60, .74)] * 3; b += 3
    objet('seracs', np.concatenate(V), np.array(F), mat_brume('glace', haze, 6500., rug=.35, spec=.5), np.array(C), False)
    # les étoiles sont dessinées par le jeu, nettes à toute focale
    m = mat_brume('feux', haze, 6500., coul=(0, 0, 0), emi=((1., .5, .18), 9.)); boites([(-820, 510, float(h(np.array([-820.]), np.array([510.]))[0]) + 4, 26, 7, 5, .4), (1150, -300, float(h(np.array([1150.]), np.array([-300.]))[0]) + 4, 30, 8, 6, -.3)], 'avant-poste', m)
