"""affiche du stand de tir : six armes originales posées au mur, rendu Cycles
usage : affiche.py <sortie.jpg> [échantillons]"""
import bpy, sys, os, math
from mathutils import Matrix, Vector
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 96
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene


def mat(n, c, r=.6, m=0., e=None, k=0.):
    M = bpy.data.materials.new(n); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if e: b.inputs['Emission Color'].default_value = (*e, 1); b.inputs['Emission Strength'].default_value = k
    return M


def boite(loc, s, m, rot=0., bis=.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = s; o.rotation_euler = (0, 0, rot); bpy.ops.object.transform_apply(location=False, rotation=False); o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = 2; return o


bois = mat('bois', (.055, .020, .010), .45); t = bois.node_tree; w = t.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 3; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 6; cr = t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.022, .008, .004, 1); cr.color_ramp.elements[1].color = (.085, .032, .014, 1)
tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 1, 3); t.links.new(tc.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], w.inputs[0]); t.links.new(w.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color'])
feutre = mat('feutre', (.010, .045, .032), .95); or_ = mat('or', (.80, .50, .16), .28, 1.)
# panneau : planches, niches de feutre encadrées de laiton (vue depuis −Y, armes de profil dans le plan XZ)
for i in range(9): boite((0, .06, -.72 + i * .18), (2.9, .03, .176), bois)
A = [('flipper', -.80, .31), ('theiere', 0, .31), ('paon', .80, .31), ('bocal', -.80, -.31), ('bandit', 0, -.31), ('chambre', .80, -.31)]
CACHE = dict(crapaud=('bocal', 'vitre_b', 'lucioles'), narval=('defense2',), gramophone=('pile',), planetaire=('noyau2',), machine=('papier2',), theiere=('sucre1', 'sucre2'), bocal=('sac', 'vitre_s', 'alevins', 'tombe'), bonsai=('arrosoir',), flipper=('bil0', 'bil1', 'bil2'), chambre=('plaque2',), paon=('graines',))
for k, x, z in A:
    boite((x, .035, z), (.72, .02, .50), feutre)
    for a, b, c, d in ((x, z + .255, .75, .014), (x, z - .255, .75, .014), (x - .367, z, .014, .52), (x + .367, z, .014, .52)): boite((a, .022, b), (c, .03, d), or_, bis=.003)
    av = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{R}/assets/arme/{k}.glb'); new = [o for o in bpy.data.objects if o not in av]
    bpy.context.view_layer.update(); keep = []
    for o in new:
        p = o; loin = False
        while p: loin |= p.name.split('.')[0].startswith('loin'); p = p.parent
        n = o.name.split('.')[0]
        if o.type == 'MESH' and (loin or n in CACHE.get(k, ()) or any(q.name.split('.')[0] in CACHE.get(k, ()) for q in [o.parent] if q)): o.hide_render = True
        elif o.type == 'MESH':
            keep.append(o)
            if n.startswith('vitre'):
                v = bpy.data.materials.new('v'); v.use_nodes = True; b = v.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = .02; b.inputs['IOR'].default_value = 1.05; o.data.materials.clear(); o.data.materials.append(v)
    P = [o.matrix_world @ Vector(c) for o in keep for c in o.bound_box]; lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); L = hi - lo
    e = min(.665 / L.y, .43 / L.z); M = Matrix.Translation((x, -.10, z)) @ Matrix.Rotation(math.radians(10), 4, 'Z') @ Matrix.Rotation(math.radians(-90), 4, 'Z') @ Matrix.Scale(e, 4) @ Matrix.Translation(-(lo + hi) / 2)
    for o in new:
        if o.parent is None: o.matrix_world = M @ o.matrix_world
    li = bpy.data.lights.new('s', 'SPOT'); li.energy = 62; li.color = (1, .80, .56); li.spot_size = 1.15; li.spot_blend = .7; li.shadow_soft_size = .05; o = bpy.data.objects.new('s', li); S.collection.objects.link(o); o.location = (x - .10, -.75, z + .62); o.rotation_euler = (Vector((x, 0, z - .04)) - o.location).to_track_quat('-Z', 'Y').to_euler()
for m in bpy.data.materials:
    if m.name.startswith('lueur') and m.use_nodes:
        b = m.node_tree.nodes.get('Principled BSDF')
        if b: b.inputs['Emission Strength'].default_value = 5
li = bpy.data.lights.new('a', 'AREA'); li.energy = 34; li.size = 2.5; li.color = (.55, .70, 1); o = bpy.data.objects.new('a', li); S.collection.objects.link(o); o.location = (-1.4, -2.4, 1.0); o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .16, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .5; S.world = W
c = bpy.data.cameras.new('c'); c.lens = 50; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (-.18, -3.35, .05); o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
r = S.render; r.engine = 'CYCLES'; S.cycles.samples = N; S.cycles.use_denoising = True; r.resolution_x, r.resolution_y = 1280, 720; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 86; r.filepath = os.path.abspath(out); S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .55; bpy.ops.render.render(write_still=True); print('ok')
