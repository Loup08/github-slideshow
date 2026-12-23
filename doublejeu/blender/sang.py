"""DOUBLE JEU — sang et morceaux : planche de taches (métaballes rendues du dessus : normale, épaisseur, couverture) → assets/sang.webp
et morceaux de chair/os → assets/gore.glb   usage : sang.py taches|morceaux"""
import sys
from hard import *

R_ = np.random.default_rng(7)


def champ(pts, S=512):
    """pts : (x, y, r, h) dans [-1,1]² ; surface de métaballes par bmesh → rendu orthographique"""
    mb = bpy.data.metaballs.new('m'); mb.resolution = .016; mb.render_resolution = .016; mb.threshold = .35; o = link(bpy.data.objects.new('m', mb))
    for x, y, r, h in pts:
        e = mb.elements.new(type='ELLIPSOID'); e.co = (x, y, 0); e.radius = 1.; e.size_x = e.size_y = r * 1.25; e.size_z = h * 1.6; e.stiffness = 2.
    bpy.context.view_layer.update(); return o


def rendu(objs, S):
    """R,V = pente ; B = épaisseur ; A = couverture"""
    s = bpy.context.scene; m = bpy.data.materials.new('h'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeSeparateXYZ'); b = t.nodes.new('ShaderNodeSeparateXYZ'); c = t.nodes.new('ShaderNodeCombineXYZ'); t.links.new(g.outputs['Normal'], a.inputs[0]); t.links.new(g.outputs['Position'], b.inputs[0])
    for i, (src, k, d) in enumerate(((a.outputs[0], .5, .5), (a.outputs[1], .5, .5), (b.outputs[2], 5., 0.))):
        q = t.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = k; q.inputs[2].default_value = d; t.links.new(src, q.inputs[0]); t.links.new(q.outputs[0], c.inputs[i])
    e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(c.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0])
    for q in objs: q.data.materials.clear(); q.data.materials.append(m)
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 2; cam = link(bpy.data.objects.new('c', cd)); cam.location = (0, 0, 5); s.camera = cam; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = S; s.cycles.samples = 16; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '32'
    p = SCR + '/_t.exr'; s.render.filepath = p; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(p); a = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(S, S, 4)[::-1]


def semis(n, r0, r1, pw=1.5, a0=0, a1=6.283, d0=.25, d1=.92, et=0.):
    o = []
    for _ in range(n):
        a = R_.uniform(a0, a1); d = d0 + (d1 - d0) * R_.random() ** pw; r = r0 + (r1 - r0) * R_.random() ** 2.5 * (1.1 - d); x, y = math.cos(a) * d, math.sin(a) * d
        if et:
            for k in range(4): o.append((x * (1 - k * et * .06), y * (1 - k * et * .06), r * (1 - k * .2), .03))
        else: o.append((x, y, r, .035))
    return o


def flaque(n=9, e=.36):
    p = [(0, 0, .52, .06)]
    for i in range(n):
        a = i / n * 6.283 + R_.uniform(-.25, .25); d = R_.uniform(e * .7, e * 1.3); r = R_.uniform(.18, .34); p.append((math.cos(a) * d, math.sin(a) * d, r, .055))
        if R_.random() < .6: p.append((math.cos(a) * (d + r * .8), math.sin(a) * (d + r * .8), R_.uniform(.06, .13), .04))
    return p + semis(16, .008, .035, 1, d0=.72, d1=.94)


def eclat(n=26, c=.17):
    p = [(R_.normal(0, .07), R_.normal(0, .07), R_.uniform(.08, c), .05) for _ in range(7)]
    for _ in range(n):
        a = R_.uniform(0, 6.283); L = R_.uniform(.25, .92); r = R_.uniform(.018, .05); m = int(L / .022)
        for k in range(m):
            t = k / m; w = r * (1 - t * .8) * (1 if R_.random() > t * .55 else 0)
            if w > .006: p.append((math.cos(a) * t * L, math.sin(a) * t * L, w, .03))
        p.append((math.cos(a) * L, math.sin(a) * L, r * .62, .035))
    return p + semis(60, .006, .035, .8, d0=.2)


def gerbe():
    p = [(0, -.55, .16, .05), (.05, -.45, .12, .05), (-.06, -.4, .1, .05)]
    for _ in range(46):
        a = 1.571 + R_.normal(0, .42); L = R_.uniform(.3, 1.5); r = R_.uniform(.012, .042); m = int(L / .024); t0 = R_.uniform(0, .5)
        for k in range(int(m * t0), m):
            t = k / m; w = r * (.5 + .5 * t) * (1 if R_.random() > .22 else 0); x, y = math.cos(a) * t * L, -.55 + math.sin(a) * t * L
            if w > .006 and abs(x) < .95 and y < .93: p.append((x, y, w, .03))
    return p


def coulures():
    p = [(R_.normal(0, .22), .62 + R_.normal(0, .12), R_.uniform(.07, .17), .05) for _ in range(14)] + [(x, y * .3 + .6, r, h) for x, y, r, h in semis(50, .008, .03, .8, d0=.2)]
    for _ in range(13):
        x = R_.normal(0, .27); L = R_.uniform(.3, 1.35); r = R_.uniform(.014, .032); y0 = .62
        for k in range(int(L / .014)): p.append((x + .012 * math.sin(k * .13 + L * 9), y0 - k * .014, r * (1 - .45 * k * .014 / L), .03))
        p.append((x + .012 * math.sin(L / .014 * .13 + L * 9), y0 - L, r * 1.35, .045))
    return p


def trainee():
    p = []
    for _ in range(26):
        x = R_.normal(0, .17); r = R_.uniform(.015, .055); a, b = sorted(R_.uniform(-.93, .93, 2))
        for y in np.arange(a, b, .02):
            if R_.random() > .1: p.append((x + .02 * math.sin(y * 5), y, r * R_.uniform(.7, 1.1), .022))
    return p + semis(20, .01, .03)


def taches(S=512):
    T = [flaque(9), flaque(12, .42), eclat(), eclat(38, .12), gerbe(), coulures(), semis(120, .007, .05, .7, d0=.0, et=0), trainee()]; out = np.zeros((S * 2, S * 4, 4), np.float32)
    for i, p in enumerate(T):
        reset(); a = rendu([champ(p)], S); al = np.clip(a[..., 3:], 0, 1); a[..., :3] = np.where(al > .02, a[..., :3] / np.maximum(al, .02), (.5, .5, 0)); a[..., 3] = al[..., 0]; out[(i // 4) * S:(i // 4 + 1) * S, (i % 4) * S:(i % 4 + 1) * S] = a; log('tache', i, len(p), 'couv %.2f' % al.mean(), 'h max %.2f' % a[..., 2].max())
    # étendre les couleurs sous l'alpha nul pour éviter les liserés
    m = out[..., 3] > .02; out[..., :3] = dilate(out[..., :3], m, 6); m2 = dilate(np.repeat(m[..., None].astype(np.float32), 3, 2), m, 6)[..., 0] > .5; out[~m2, :3] = (.5, .5, 0)
    from PIL import Image
    u = (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(u, 'RGBA').save(OUT + '/sang.webp', quality=86, method=6, exact=True)
    bg = np.full((*u.shape[:2], 3), 150, np.float32); k = u[..., 3:] / 255.; c = np.stack([90 + 90 * (out[..., 0] - .5) + 60 * (out[..., 1] - .5), out[..., 2] * 0 + 6, out[..., 2] * 0 + 8], -1); Image.fromarray(np.clip(bg * (1 - k) + c * k, 0, 255).astype(np.uint8)).save(SCR + '/sang.png'); print('sang.webp', os.path.getsize(OUT + '/sang.webp') // 1024, 'ko')


# ------------------------------------------------------------------ morceaux
CHAIR = lambda: smart('chair', 0x7a0c0a, 0x3c0404, vs=22, rough=.24, rv=.14, wear=.5, wc=0xc4564a, wr=.2, wsize=.004, dirt=.5, dc=0x1c0202, grain=.0012, gs=170, dents=.002, ds=60, aod=.04)
OSM = lambda: smart('os', 0xd8c8a4, 0xb08a68, vs=30, rough=.42, wear=.3, wc=0xf0e6cc, dirt=.75, dc=0x5a0a06, grain=.0003, gs=300, aod=.03)
GRAS = lambda: smart('gras', 0xc88a3c, 0x9a2a18, vs=60, rough=.3, dirt=.5, dc=0x5a0404, grain=.0012, gs=260)
CERV = lambda: smart('cerv', 0xb87068, 0x8a2a28, vs=50, rough=.22, dirt=.9, dc=0x3c0404, aod=.02)
OEILM = lambda: smart('oeil', 0xe8e0d4, 0xd8b0a0, vs=40, rough=.12, dirt=.2, dc=0x7a1010)
IRIS = lambda: smart('iris', 0x2a5a78, 0x1a3040, vs=120, rough=.08); PUP = lambda: smart('pup', 0x040404, rough=.05)


def bosse(r, m, sc=(1, 1, 1), amp=.35, fr=3., seed=0, sub=3):
    from mathutils import noise
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        n = noise.fractal(v.co * fr * .5 + Vector((seed * 7.3, 0, 0)), 1., 2., 3); v.co = Vector((v.co.x * sc[0], v.co.y * sc[1], v.co.z * sc[2])) * r * (1 + amp * n)
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m); return link(bpy.data.objects.new('b', me))


def os_long(L, r, m, casse=1):
    pr = [(-L / 2, r * .7), (-L / 2 + .004, r * 1.55), (-L / 2 + .016, r * 1.75), (-L / 2 + .034, r * 1.05), (0, r * .85)] + ([(L / 2 - .01, r * .95), (L / 2, r * .9), (L / 2 - .004, r * .5), (L / 2 - .02, r * .45)] if casse else [(L / 2 - .034, r * 1.05), (L / 2 - .016, r * 1.7), (L / 2 - .004, r * 1.5), (L / 2, r * .7)])
    o = turn(pr, m, 12, 'y'); r_ = np.random.default_rng(3)
    if casse:
        for v in o.data.vertices:
            if v.co.y > L / 2 - .012: v.co.y += r_.uniform(-.012, .016)
    return o


FIBR = lambda: smart('fibre', 0x9c1812, 0x48060a, vs=70, rough=.20, rv=.1, wear=.55, wc=0xd86a58, wr=.2, wsize=.0016, dirt=.5, dc=0x200204, grain=.0010, gs=260, dents=.0008, ds=190, aod=.02)
GRA2 = lambda: smart('gras2', 0xb07a50, 0x8a3020, vs=80, rough=.28, dirt=.7, dc=0x4a0404, grain=.0010, gs=300, aod=.015)
TEND = lambda: smart('tendon', 0xd8b8a0, 0x9a4a3c, vs=60, rough=.24, dirt=.6, dc=0x5a0808, aod=.012)
MOEL = lambda: smart('moelle', 0x8a1410, 0xc05030, vs=160, rough=.28, dents=.0012, ds=380, dirt=.6, dc=0x2a0202, aod=.01)
TISS = lambda: smart('tissu', 0x1c1416, 0x2c0608, vs=30, rough=.55, rv=.15, grain=.0006, gs=900, dirt=.7, dc=0x240002, aod=.02)
PEAU = lambda: smart('peau', 0xb87860, 0x8a3a2c, vs=30, rough=.38, dirt=.75, dc=0x5a0606, aod=.02)


def os_casse(r, z0, z1, m, mo, seg=22, ec=.020, g=0, evase=1.15):
    """os long brisé net : fût creux, bord en esquilles, moelle au fond"""
    q = np.random.default_rng(40 + g); pr = [(z0, r * evase), (z0 + (z1 - z0) * .35, r * 1.02), (z0 + (z1 - z0) * .7, r * .97), (z1 - .006, r), (z1, r * .97), (z1, r * .66), (z1 - .010, r * .60), (z1 - .020, r * .56)]
    o = turn(pr, m, seg, 'z', cap=False); H = np.interp(np.arange(seg), np.arange(0, seg + 1, 2), np.r_[(e := q.uniform(-.35, 1., seg // 2) ** 3), e[0]]) * ec; H = H + q.uniform(-.0016, .0016, seg) + .5 * ec * np.maximum(0, np.cos(np.arange(seg) / seg * 6.283 - 1.)) ** 2
    for i, v in enumerate(o.data.vertices):
        k = i // seg; w = (0, 0, 0, .45, 1., .92, .25, 0)[k]; v.co.z += float(H[i % seg]) * w
        if k >= 4 and k <= 5: v.co.x *= 1 - .10 * w * float(H[i % seg]) / ec; v.co.y *= 1 - .10 * w * float(H[i % seg]) / ec
    L = [o, moved(bosse(r * .62, mo, (1, 1, .7), .35, 6, 60 + g, 2), (0, 0, z1 - .014))]
    for i in range(3):                                                   # esquilles détachées, encore tenues par la chair
        a = q.uniform(0, 6.283); h = q.uniform(.016, .030); s = turn([(0, .0002), (h * .3, .0024), (h * .7, .0016), (h, .0001)], m, 5, 'z'); L.append(moved(s, (math.cos(a) * r * 2.1, math.sin(a) * r * 2.1, q.uniform(-.002, .006)), (q.uniform(-35, 35), q.uniform(-35, 35), 0)))
    return L


def lambeau(a, r, L, l, ep, m, courbe, q, n=7):
    """languette déchirée (peau, tissu) partant du bord vers l'avant puis retombant vers l'extérieur"""
    V, F = [], []; ce = np.array([math.cos(a), math.sin(a), 0]); tg = np.array([-math.sin(a), math.cos(a), 0]); p = ce * r + [0, 0, -.026]; an = 0.; z = np.array([0, 0, 1.])
    for i in range(n):
        t = i / (n - 1); an = courbe * t ** 1.4; d = z * math.cos(an) + ce * math.sin(an); no = ce * math.cos(an) - z * math.sin(an); w = l * (1 - .75 * t ** 1.6) * (1 + q.uniform(-.22, .22)); de = q.uniform(-.12, .12) * l
        for s_, e in ((-1, 0), (1, 0), (1, 1), (-1, 1)): V.append(tuple(p + tg * (s_ * w / 2 + de) + no * e * ep * (1 - .6 * t)))
        p = p + d * L / (n - 1)
    for i in range(n - 1):
        for k in range(4): F.append((i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k))
    F += [(3, 2, 1, 0), tuple(range(4 * n - 4, 4 * n))]; return mesh_obj('lam', V, F, [m])


def moignons(K, C, O_, Gr):
    Fi, Te, Mo, Ti, Pe = FIBR(), TEND(), MOEL(), TISS(), PEAU(); Gr = GRA2()
    def chair_ouverte(r, creux, g, nb):
        """section : coupe de muscles en faisceaux effilochés, graisse et peau au bord"""
        q = np.random.default_rng(80 + g); L = []
        d = turn([(-.050, r * .96), (-.022, r * 1.0), (-.004, r * .97), (.004, r * .86), (.002 - creux * .4, r * .55), (-creux, r * .25), (-creux, 0)], C, 26, 'z')
        for v in d.data.vertices:
            if v.co.z > -.02: v.co.z += q.uniform(-.004, .006); v.co.x *= q.uniform(.96, 1.05); v.co.y *= q.uniform(.96, 1.05)
        L.append(d)
        for i in range(nb):                                               # faisceaux de muscles : gros à la base, déchirés au bout
            a = i * 2.399 + q.uniform(-.2, .2); e = r * (.34 + .50 * math.sqrt((i + .5) / nb)); h = q.uniform(.012, .034) * (r / .062) ** .5; p = np.array([math.cos(a) * e, math.sin(a) * e, -.016 - creux * (1 - e / r)]); o_ = np.array([math.cos(a), math.sin(a), 0]); w = q.uniform(.0095, .0145) * r / .062
            L.append(tube([p, p + [0, 0, h * .6] + o_ * .002, p + [0, 0, h] + o_ * q.uniform(.002, .009)], w * .82, Fi, 8, flat=.72)); f = p + [0, 0, h] + o_ * .005
            L.append(moved(bosse(w * .95, Fi, (1, 1, .75), .55, 6, 100 + g * 20 + i, 2), tuple(f)))
            for j in range(2):                                            # fibres qui pendent
                b = a + q.uniform(-1.1, 1.1); u = np.array([math.cos(b), math.sin(b), 0]); l = q.uniform(.012, .026); L.append(tube([f, f + u * l * .35 + [0, 0, l * .6], f + u * l * .9 + [0, 0, l * .7]], q.uniform(.0009, .0018), Fi, 5))
        for i in range(int(13 * r / .062)): a = i * 6.283 / int(13 * r / .062) + q.uniform(-.1, .1); L.append(moved(bosse(q.uniform(.0060, .0090), Gr, (1.3, 1.3, .6), .35, 4, 200 + i, 2), (math.cos(a) * r * .93, math.sin(a) * r * .93, q.uniform(-.006, .003))))
        for i in range(7): L.append(lambeau(i * .9 + q.uniform(-.25, .25), r * 1.0, q.uniform(.034, .052), r * q.uniform(.42, .72), .0022, Pe, q.uniform(.5, 1.9), q))
        for i in range(8): L.append(lambeau(i * .785 + q.uniform(-.3, .3), r * 1.10, q.uniform(.036, .070), r * q.uniform(.30, .60), .0014, Ti, q.uniform(.2, 2.1), q))
        for i in range(2): a = 1.2 + i * 2.6; b = np.array([math.cos(a) * r * .40, math.sin(a) * r * .40, -.012]); L += [tube([b, b + [0, 0, .020], b + [.004, .003, .031], b + [.010, .004, .036]], .0033, C, 8)]   # artères sectionnées
        return L, q
    def tendons(n, r, L_, q):
        o = []
        for i in range(n):
            a = q.uniform(0, 6.283); e = r * q.uniform(.2, .7); p = np.array([math.cos(a) * e, math.sin(a) * e, -.014]); l = q.uniform(.6, 1) * L_; u = np.array([math.cos(a), math.sin(a), 0]); w = np.array([-u[1], u[0], 0]) * q.uniform(-1, 1)
            o.append(tube([p, p + [0, 0, l * .35] + u * l * .05, p + [0, 0, l * .65] + u * l * .22 + w * l * .10, p + [0, 0, l * .82] + u * l * .45 + w * l * .22], q.uniform(.0016, .0027), Te, 6))
        return o
    L, q = chair_ouverte(.062, .004, 0, 9); K['moi_bras'] = L + [moved(o, (.004, .003, 0), (5, -4, 0)) for o in os_casse(.0145, -.040, .096, O_, Mo, g=0)] + tendons(4, .062, .055, q)
    L, q = chair_ouverte(.095, .004, 1, 12); K['moi_jambe'] = L + [moved(o, (.006, -.004, 0), (-4, 5, 0)) for o in os_casse(.0185, -.045, .078, O_, Mo, seg=24, ec=.027, g=1)] + tendons(4, .095, .070, q)
    L, q = chair_ouverte(.062, .022, 2, 8); K['bout_bras'] = L + [moved(o, (.003, -.003, 0), (-4, 3, 0)) for o in os_casse(.0125, -.045, .010, O_, Mo, g=2, ec=.014)] + tendons(7, .062, .095, q)
    L, q = chair_ouverte(.095, .026, 3, 11); K['bout_jambe'] = L + [moved(o, (.004, .004, 0), (4, -3, 0)) for o in os_casse(.0185, -.050, .014, O_, Mo, seg=24, ec=.018, g=3)] + tendons(7, .095, .115, q)


def morceaux():
    reset(); bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 4; C, O_, Gr = CHAIR(), OSM(), GRAS(); K = {}
    K['chair1'] = [bosse(.045, C, (1.2, .8, .7), .5, 3, 1), bosse(.018, Gr, (1, 1, .7), .4, 3, 2, 2)]; moved(K['chair1'][1], (.028, .012, .016))
    K['chair2'] = [bosse(.036, C, (1.7, .7, .6), .6, 4, 3), moved(os_long(.07, .008, O_), (.02, 0, .006), (0, 10, 80))]
    K['chair3'] = [bosse(.030, C, (1, 1.1, .7), .6, 5, 5)]
    K['os'] = [os_long(.20, .0125, O_), moved(bosse(.026, C, (.9, 1.5, .9), .5, 4, 6), (0, -.055, 0))]
    cot = []
    for i in range(4):
        a = np.linspace(.2, 2.3, 9); cot.append(tube([(math.cos(t) * .085, i * .026, math.sin(t) * .075) for t in a], .0062, O_, 8, flat=.7))
    K['cotes'] = cot + [moved(bosse(.05, C, (.55, 1.1, .5), .5, 4, 8), (.066, .038, .03)), moved(bosse(.034, C, (.5, 1.3, .5), .6, 4, 9), (-.02, .04, .078))]
    cr = bosse(.082, O_, (1, 1.1, .9), .04, 2, 10); cr = cut(cr, bosse(.075, C, (1, 1.1, .9), .05, 2, 10), moved(box((.3, .3, .2), (0, 0, -.085), O_), (0, 0, 0), (18, 12, 0)), moved(bosse(.05, C, (1, 1, 1), .5, 3, 12), (.06, .05, .03)))
    K['crane'] = [cr, moved(bosse(.022, C, (1.6, 1, .5), .6, 4, 13), (-.02, -.02, .052))]
    cv = bosse(.040, CERV(), (1, 1.25, .75), .10, 2, 14, 4)
    for v in cv.data.vertices:
        n = v.co.normalized(); v.co += n * .0035 * math.sin(n.x * 26 + 5 * math.sin(n.y * 9) + 4 * math.sin(n.z * 11))
    K['cervelle'] = [cv]
    K['oeil'] = [turn([(-.012, .0), (-.0115, .0035), (-.0085, .0085), (0, .0120), (.0085, .0085), (.0115, .0035), (.012, 0)], OEILM(), 16, 'y', cap=False), turn([(-.0126, .0002), (-.0122, .0022)], PUP(), 14, 'y'), turn([(-.0121, .0022), (-.0108, .0056)], IRIS(), 16, 'y', cap=False), tube([(0, .011, 0), (.003, .024, -.004), (-.002, .036, .002), (.005, .048, -.003)], .0028, C, 8)]
    # moignon du cou : chair irrégulière, vertèbre et trachée
    d = turn([(-.045, .052), (-.020, .056), (.0, .055), (.010, .046), (.012, .030), (.008, 0)], C, 24, 'z')
    for v in d.data.vertices:
        if v.co.z > -.01: v.co.z += R_.uniform(-.006, .012); v.co.x *= R_.uniform(.94, 1.06)
    K['cou'] = [d, turn([(-.01, .015), (.022, .016), (.026, .013), (.026, .006), (.016, .005)], O_, 12, 'z', (0, .018, 0)), turn([(-.01, .0115), (.020, .0115), (.022, .009), (.01, .008)], CERV(), 14, 'z', (0, -.018, 0), cap=False), moved(box((.012, .024, .008), (0, .036, .012), O_), (0, 0, 0))] + [moved(bosse(.012, C, (1, 1, 1.6), .6, 4, 20 + i, 2), (math.cos(i * 1.3) * .040, math.sin(i * 1.3) * .038, .010)) for i in range(5)]
    # moignon de membre
    d = turn([(-.05, .050), (-.02, .053), (.0, .052), (.010, .042), (.010, .020), (.006, 0)], C, 20, 'z')
    for v in d.data.vertices:
        if v.co.z > -.01: v.co.z += R_.uniform(-.008, .014)
    K['moignon'] = [d, turn([(-.01, .013), (.034, .012), (.030, .006), (.01, .005)], O_, 12, 'z')] + [moved(bosse(.012, C, (1, 1, 1.8), .6, 4, 30 + i, 2), (math.cos(i * 1.25) * .036, math.sin(i * 1.25) * .036, .010)) for i in range(5)]
    moignons(K, C, O_, Gr)
    O = {}
    for n, L in K.items():
        for o in L: shade(o, 60)
        o = O[n] = join(L, n); mx = dict(cou=900, cotes=700, moignon=700, moi_bras=2300, moi_jambe=2600, bout_bras=1500, bout_jambe=1700).get(n, 420)
        if tris(o) > mx: mod(o, 'DECIMATE', ratio=mx / tris(o), use_collapse_triangulate=True)
        unwrap(o, 60)
    objs = list(O.values()); [setattr(o, 'location', (0, i * .5, 0)) for i, o in enumerate(objs)]; bpy.context.view_layer.update(); pack(objs, .004); log({n: tris(o) for n, o in O.items()}); A = bake_self(objs, 1280, 12); F = write_tex(A, 'gore', q=(78, 70, 78)); p = Pack(F, 'gore')
    [setattr(o, 'location', (0, 0, 0)) for o in objs]; bpy.context.view_layer.update()                       # chaque morceau autour de sa propre origine
    for n, o in O.items(): p.obj(n, o)
    p.save(OUT + '/gore.glb'); tm = tex_mat('t', F)
    for o in list(bpy.context.scene.objects):
        if o not in objs: bpy.data.objects.remove(o)
    for i, o in enumerate(objs): o.data.materials.clear(); o.data.materials.append(tm); o.location = ((i % 7) * .22 - .66, 0, .13 - .26 * (i // 7)); o.rotation_euler = (.75, 0, .6); o.scale = (1.,) * 3
    studio(.05)
    for l in bpy.data.objects:
        if l.type == 'LIGHT': l.location *= .35; l.data.size *= .35
    shot(SCR + '/gore.png', (0, -1.7, .25), (0, 0, 0), lens=42, res=(1700, 760), samples=16); log('ok')


if __name__ == '__main__':
    for a in sys.argv[1:]: globals()[a]()
