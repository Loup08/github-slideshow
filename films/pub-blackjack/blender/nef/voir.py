"""Essai d'une sculpture : python voir.py <croupiere.npz> <tex> <sortie.png> cx,cy,cz tx,ty,tz focale L,H spp argile threads"""
import bpy, sys, os, numpy as np, time
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import matieres as M
f, tex, out, c, t, foc, wh, spp, arg, th = sys.argv[1:11]; c, t = (Vector([float(x) for x in s.split(',')]) for s in (c, t)); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; T0 = time.time(); M.ARGILE[0] = arg == '1'
me, d = M.charge(f, 'croupiere'); M.habille(me); o = bpy.data.objects.new('croupiere', me); sc.collection.objects.link(o); G = lambda p: Vector((p[0], -p[2], p[1]))
if 'cartes' in d:
    ME = {}
    for q, n in zip(d['cartes'], d['noms']):
        n = str(n); ME.setdefault(n, None); ME[n] = ME[n] or M.carte(n, tex); x, y, z = G(q[3:6]), G(q[6:9]), G(q[9:12]); m = Matrix.Identity(4); s = q[12]
        for i in range(3): m[i][0], m[i][1], m[i][2], m[i][3] = x[i] * s, y[i] * s, z[i] * s, G(q[:3])[i]
        k = bpy.data.objects.new('c', ME[n]); k.matrix_world = m; sc.collection.objects.link(k)
        if M.ARGILE[0]: ME[n].materials.clear(); ME[n].materials.append(M.matiere('or_'))
def L(p, a, e, col, s): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = col; l.size = s; x = bpy.data.objects.new('l', l); x.location = G(p); x.rotation_euler = (G(a) - G(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(x)
v = d['yeux'].mean(0) if 'yeux' in d else np.zeros(3); w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True
if M.ARGILE[0]: L(v + [-6, 7, 8], v, 1500, (1, .98, .95), 2); L(v + [7, 5, -7], v, 2600, (.85, .92, 1), 3); L(v + [-8, 2, -5], v, 1300, (.9, .95, 1), 3); w.node_tree.nodes['Background'].inputs[0].default_value = (.055, .052, .056, 1)
else: L(v + [-4, 5, 6], v, 900, (1, .84, .66), 1.6); L(v + [7, 3, -6], v, 2600, (.18, .62, 1), 2.5); L(v + [-8, 3, -5], v, 2400, (1, .22, .10), 2.5); L(v + [0, 9, -6], v, 1800, (1, .72, .40), 3); L(v + [3, -4, 7], v, 90, (.5, .7, 1), 5); w.node_tree.nodes['Background'].inputs[0].default_value = (.004, .006, .010, 1)
cd = bpy.data.cameras.new('c'); cd.lens = float(foc); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; co = bpy.data.objects.new('c', cd); co.location = G(c); co.rotation_euler = (G(t) - G(c)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = map(int, wh.split(',')); r.threads_mode = 'FIXED'; r.threads = int(th); y = sc.cycles; y.samples = int(spp); y.use_denoising = True; y.denoising_prefilter = 'FAST'; y.max_bounces = 5; y.diffuse_bounces = 2; y.glossy_bounces = 3; y.sample_clamp_indirect = 4; sc.view_settings.view_transform = 'AgX' if not M.ARGILE[0] else 'Standard'; sc.view_settings.look = 'AgX - High Contrast' if not M.ARGILE[0] else 'None'
r.filepath = out; t1 = time.time(); bpy.ops.render.render(write_still=True); print('pose', round(t1 - T0, 1), 'rendu', round(time.time() - t1, 1))
