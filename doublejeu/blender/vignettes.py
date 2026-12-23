"""vignettes des armes pour la boutique et le râtelier : rendu Cycles sur fond transparent
usage : vignettes.py <arme>…   → img/a_<arme>.webp"""
import bpy, sys, os, math
from mathutils import Matrix, Vector
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); CACHE = ('defense2', 'pile', 'noyau2', 'bocal', 'vitre_b', 'lucioles')
SEC = sys.argv[1:]
for k in SEC:
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=f'{R}/assets/arme/{k}.glb'); bpy.context.view_layer.update(); keep = []
    noms = set(sum([list(__import__('json').load(open(f'{R}/assets/fp.json'))[k].get('caches', []))], [])) | set(CACHE)
    for o in list(bpy.data.objects):
        ch, p = [], o
        while p: ch.append(p.name.split('.')[0]); p = p.parent
        if o.type != 'MESH': continue
        if any(c.startswith('loin') or c in noms for c in ch): o.hide_render = True; continue
        keep.append(o)
        if ch[0].startswith('vitre') or ch[1:] and ch[1].startswith('vitre'):
            v = bpy.data.materials.new('v'); v.use_nodes = True; b = v.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = .02; b.inputs['IOR'].default_value = 1.05; o.data.materials.clear(); o.data.materials.append(v)
    for m in bpy.data.materials:
        if m.name.startswith('lueur') and m.use_nodes and m.node_tree.nodes.get('Principled BSDF'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 3
    # contour réel (et non boîte englobante des pièces tournées)
    P = [o.matrix_world @ v.co for o in keep for v in o.data.vertices]; M = Matrix.Rotation(math.radians(72 if k == 'gloire' else 14), 4, 'Z') @ Matrix.Rotation(math.radians(-90), 4, 'Z'); Q = [M @ p for p in P]; lo = Vector([min(q[i] for q in Q) for i in range(3)]); hi = Vector([max(q[i] for q in Q) for i in range(3)]); c0 = (lo + hi) / 2; L = hi - lo; e = min(1.9 / L.x, .92 / L.z)
    M = Matrix.Scale(e, 4) @ Matrix.Translation(-c0) @ M
    for o in bpy.data.objects:
        if o.parent is None: o.matrix_world = M @ o.matrix_world
    def lampe(ty, loc, en, col, size):
        li = bpy.data.lights.new('l', 'AREA'); li.energy = en; li.size = size; li.color = col; o = bpy.data.objects.new('l', li); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    lampe(0, (-1.2, -2.2, 1.8), 130, (1, .90, .76), 1.2); lampe(0, (1.8, -1.0, .6), 45, (.6, .75, 1), 1.0); lampe(0, (.3, 1.6, 1.6), 120, (1, .85, .6), .8)
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .38, .45, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7; S.world = w
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (0, -4, 0); o.rotation_euler = (math.pi / 2, 0, 0); S.camera = o
    r = S.render; r.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = True; r.film_transparent = True; r.resolution_x, r.resolution_y = 320, 160; r.image_settings.file_format = 'WEBP'; r.image_settings.color_mode = 'RGBA'; r.image_settings.quality = 82; r.filepath = os.path.abspath(f'{R}/img/a_{k}.webp'); r.threads_mode = 'FIXED'; r.threads = 1; bpy.ops.render.render(write_still=True); print(k, 'ok', flush=True)
