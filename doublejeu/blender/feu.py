"""DOUBLE JEU — flammes, explosion et fumée : simulations de fluide (Mantaflow) rendues par Cycles en planches animées.  usage : feu.py flamme|boum|fumee, puis feu.py planche"""
import bpy, sys, os, math, numpy as np, time, shutil
SCR = os.environ.get('DJ_WORK', '/tmp') + '/feu/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/../assets/fx/'; N = 16; T0 = time.time()


def fluide(nom):
    """solveur de gaz chaud (Navier-Stokes incompressible, projection spectrale, confinement de tourbillons), Mantaflow n'étant pas utilisable dans cette version du module"""
    from scipy import fft, ndimage as nd
    boum = nom != 'flamme'; H = (2.4, 2.4, 2.4) if boum else (1.3, 1.3, 2.1); h = .030 if boum else .0235; G = tuple(int(round(a / h)) for a in H); X = np.stack(np.meshgrid(*[(np.arange(n) + .5) * h - (a / 2 if k < 2 else .05) for k, (n, a) in enumerate(zip(G, H))], indexing='ij')).astype(np.float32); I = np.stack(np.meshgrid(*[np.arange(n) for n in G], indexing='ij')).astype(np.float32)
    K = np.meshgrid(*[2 * np.pi * (fft.fftfreq(n, h) if k < 2 else fft.rfftfreq(n, h)) for k, n in enumerate(G)], indexing='ij'); K2 = sum(k * k for k in K); K2[0, 0, 0] = 1; R = np.random.default_rng(3); U = np.zeros((3, *G), np.float32); F = np.zeros(G, np.float32); D = F.copy(); dt = 1 / 30
    def bruit(sg, seed): b = nd.gaussian_filter(np.random.default_rng(seed).normal(size=G).astype(np.float32), sg, mode='wrap'); return b / b.std()
    NB = [bruit(3, q) for q in range(3)]; bord = np.minimum.reduce([X[0] + H[0] / 2, H[0] / 2 - X[0], X[1] + H[1] / 2, H[1] / 2 - X[1], H[2] - .05 - X[2]]); am = np.clip(bord / .22, 0, 1)
    def adv(q, P): return nd.map_coordinates(q, P, order=1, mode='nearest')
    fr = [36 + round(i * 1.4) for i in range(N)] if not boum else ([1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 17, 20, 24, 28, 33, 39] if nom == 'boum' else [3 + round(i * 2.6) for i in range(N)]); S = []
    for f in range(1, fr[-1] + 1):
        for _ in range(2):
            d = dt / 2; t = f * dt; SR = None
            if not boum:
                r = np.sqrt((X[0] / .24) ** 2 + (X[1] / .24) ** 2 + ((X[2] - .10) / .10) ** 2); so = np.clip(1.25 - r + .35 * np.roll(NB[f // 7 % 3], f * 2, 2), 0, 1); F = np.maximum(F, so); U[2] += so * 9 * d
            elif f <= (4 if nom == 'boum' else 3):
                r = np.sqrt(X[0] ** 2 + X[1] ** 2 + (X[2] - .75) ** 2); so = np.clip(1.5 - r / .20 + .55 * NB[0] + .3 * NB[1], 0, 1); F = np.maximum(F, so * (1 if nom == 'boum' else 0)); D = np.maximum(D, so); SR = so * (30. if nom == 'boum' else 16.)
                k = (34 if nom == 'boum' else 13) * d * (1 + .5 * NB[2]); U += np.stack([X[0], X[1], X[2] - .62]) / (r + .05) * k * np.exp(-(r / .42) ** 2)
            U[2] += (F * (7. if not boum else 2.6) + D * (.4 if nom != 'fumee' else 1.1)) * d
            w = np.stack([np.gradient(U[2], axis=1) - np.gradient(U[1], axis=2), np.gradient(U[0], axis=2) - np.gradient(U[2], axis=0), np.gradient(U[1], axis=0) - np.gradient(U[0], axis=1)]) / h; m = np.sqrt((w ** 2).sum(0)); g = np.stack(np.gradient(m)); g /= np.sqrt((g ** 2).sum(0)) + 1e-4; U += np.cross(g, w, axis=0) * h * d * (9 if not boum else 7) * np.minimum(1, (F + D) * 3)
            V = [fft.rfftn(u, workers=2) for u in U]; dv = (sum(k * v for k, v in zip(K, V)) + (1j * fft.rfftn(SR, workers=2) if SR is not None else 0)) / K2; U = np.stack([fft.irfftn(v - k * dv, G, workers=2) for k, v in zip(K, V)]).astype(np.float32) * am * (1 - (.4 if not boum else 2.2) * d)
            P = I - U * d / h; U = np.stack([adv(u, P) for u in U]); D = adv(D, P) * am; F0 = adv(F, P); F = np.clip(F0 - (2.1 if not boum else (1.25 + 1.2 * (NB[1] > .4))) * d * (.45 + .55 * (F0 < .5)), 0, 1.4) * am; D = np.clip(D + (F0 - F) * (.35 if not boum else 1.3), 0, 2) * (1 - (3.5 if not boum else .5) * d)
        if f in fr: S.append((np.clip(F, 0, 1), D.copy()))
    print(nom, 'simulé %.0f s' % (time.time() - T0), 'vitesse max %.1f' % np.abs(U).max(), flush=True); return S, h, H


def sim(nom):
    bpy.utils.expose_bundled_modules(); import openvdb as vdb
    d = SCR + nom + '/'; os.makedirs(d, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = bpy.context.collection; boum = nom != 'flamme'; h = .030 if boum else .0235; H = (2.4, 2.4, 2.4) if boum else (1.3, 1.3, 2.1); FR = [] if os.path.exists(d + '15.vdb') else fluide(nom)[0]
    for i, (F, D) in enumerate(FR):
        gs = []
        for n, a in (('flame', F), ('density', D)): g = vdb.FloatGrid(); g.copyFromArray(np.ascontiguousarray(a, dtype=np.float32)); g.name = n; g.transform = vdb.createLinearTransform(h); gs.append(g)
        vdb.write(d + '%02d.vdb' % i, grids=gs)
    m = bpy.data.materials.new('v'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new; ou = nt.nodes.new('ShaderNodeOutputMaterial'); pv = nt.nodes.new('ShaderNodeVolumePrincipled'); at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'flame'; ra = nt.nodes.new('ShaderNodeValToRGB'); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 46. if not boum else 34.; e = ra.color_ramp.elements; e[0].position = .02; e[0].color = (.6, .02, 0, 1); e[1].position = .75; e[1].color = (1, .72, .28, 1); x = e.new(.3); x.color = (1, .19, .012, 1)
    de = nt.nodes.new('ShaderNodeAttribute'); de.attribute_name = 'density'; md = nt.nodes.new('ShaderNodeMath'); md.operation = 'MULTIPLY'; md.inputs[1].default_value = dict(flamme=1.5, boum=16., fumee=9.)[nom]; L(de.outputs['Fac'], md.inputs[0]); pv.inputs['Color'].default_value = (.05, .045, .04, 1) if nom != 'fumee' else (.5, .5, .5, 1); pv.inputs['Density Attribute'].default_value = ''; L(md.outputs[0], pv.inputs['Density']); L(at.outputs['Fac'], mu.inputs[0]); L(mu.outputs[0], pv.inputs['Emission Strength']); L(at.outputs['Fac'], ra.inputs[0]); L(ra.outputs[0], pv.inputs['Emission Color']); L(pv.outputs[0], ou.inputs['Volume']); pass
    S.render.engine = 'CYCLES'; S.cycles.samples = 14 if nom == 'flamme' else 40; S.cycles.volume_biased = True; S.cycles.volume_step_rate = 1.5; S.cycles.use_denoising = True; S.cycles.max_bounces = 2; S.cycles.volume_bounces = 1; S.render.film_transparent = True; S.render.threads_mode = 'FIXED'; S.render.threads = 2; S.view_settings.view_transform = 'Raw'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_mode = 'RGBA'; S.render.resolution_x = S.render.resolution_y = 128
    if nom == 'fumee':
        l = bpy.data.lights.new('s', 'SUN'); l.energy = 5; lo = bpy.data.objects.new('s', l); lo.rotation_euler = (.7, .5, 0); C.objects.link(lo); w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .75, .8, 1)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.35 if boum else 1.75; ca = bpy.data.objects.new('c', c); ca.location = (0, -6, 1.12 if boum else .84); ca.rotation_euler = (math.pi / 2, 0, 0); C.objects.link(ca); S.camera = ca
    for i in range(N):
        v = bpy.data.volumes.new('v%d' % i); v.filepath = d + '%02d.vdb' % i; v.materials.append(m); o = bpy.data.objects.new('v', v); o.location = (-H[0] / 2, -H[1] / 2, -.05); C.objects.link(o); S.render.filepath = d + '%02d.exr' % i; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
    print(nom, 'ok %.0f s' % (time.time() - T0))


def planche():
    from PIL import Image
    os.makedirs(OUT, exist_ok=True); S = 128; im = np.zeros((4 * S, 12 * S, 4))
    for k, nom in enumerate(('flamme', 'boum', 'fumee')):
        for i in range(N):
            I = bpy.data.images.load(SCR + nom + '/%02d.exr' % i); a = np.array(I.pixels[:]).reshape(S, S, 4)[::-1]; y, x = np.mgrid[0:S, 0:S] / (S - 1) * 2 - 1; bord = np.clip((1 - np.maximum(abs(x), abs(y))) / .12, 0, 1)[..., None]; a = a * bord
            c = a[..., :3]; al = a[..., 3:]
            if nom == 'fumee': c = np.clip(c * .75, 0, 1) ** (1 / 2.2); out = np.concatenate([c, np.clip(al, 0, 1)], -1)
            else: # prémultiplié : la lumière s'ajoute, la suie masque
                c = 1 - np.exp(-c * (.95 if nom == 'flamme' else .8)); out = np.concatenate([np.clip(c, 0, 1) ** (1 / 2.2), np.clip(al, 0, 1)], -1)
            X, Y = k * 4 * S + (i % 4) * S, (i // 4) * S; im[Y:Y + S, X:X + S] = out
    A = (im * 255).astype(np.uint8); rgb = Image.fromarray(A[..., :3]); al = Image.fromarray(A[..., 3]); f = Image.new('RGB', (12 * S, 8 * S)); f.paste(rgb, (0, 0)); f.paste(Image.merge('RGB', [al] * 3), (0, 4 * S)); f.save(OUT + 'feu.webp', quality=88, method=6); f.save(SCR + 'feu.png'); print('planche', os.path.getsize(OUT + 'feu.webp') // 1024, 'ko', [float(A[..., :4, 3].max())])


if __name__ == '__main__':
    planche() if sys.argv[1] == 'planche' else sim(sys.argv[1])
