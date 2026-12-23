"""Boîte à outils Blender : scène, matériaux, maillages, rendus de contrôle."""
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion

SCR = os.environ.get('DJ_WORK', '/tmp/claude-0/s/367447213975/scratchpad/work')
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'assets'))
os.makedirs(SCR, exist_ok=True); os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.render.threads_mode = 'AUTO'
    s.view_settings.view_transform = 'Standard'
    return s


def srgb(h):
    if isinstance(h, str):
        h = int(h.lstrip('#'), 16)
    c = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def link(o, col=None):
    (col or bpy.context.scene.collection).objects.link(o)
    return o


def mesh_obj(name, V, F, mats=(), mi=None, uv=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F])
    for m in mats:
        me.materials.append(m)
    if mi is not None:
        me.polygons.foreach_set('material_index', np.array(mi, np.int32))
    if uv is not None:
        l = me.uv_layers.new(name='UVMap')
        l.data.foreach_set('uv', np.array(uv, np.float32).ravel())
    me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth))
    me.update()
    return link(bpy.data.objects.new(name, me))


def verts(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def set_verts(o, a):
    o.data.vertices.foreach_set('co', np.asarray(a, np.float32).ravel()); o.data.update()


def active(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True); bpy.context.view_layer.objects.active = o
    return o


def apply_mods(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data
    o.modifiers.clear(); o.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return o


def mod(o, kind, apply=True, **kw):
    m = o.modifiers.new(kind.lower(), kind)
    for k, v in kw.items():
        setattr(m, k, v)
    if apply:
        apply_mods(o)
    return o


def join(objs, name=None):
    objs = [o for o in objs if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    if name:
        o.name = name; o.data.name = name
    return o


def look(cam, tgt):
    d = Vector(tgt) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def studio(strength=1.0, bg=(0.05, 0.055, 0.07)):
    """éclairage de contrôle : clé, remplissage, contre-jour"""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*bg, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    for n, loc, e, sz, c in (('key', (-3, -4, 4), 380, 2, (1, .95, .88)), ('fill', (4, -3, 2), 120, 3, (.7, .82, 1)), ('rim', (1.5, 4, 3.5), 420, 1.5, (.8, .9, 1))):
        l = bpy.data.lights.new(n, 'AREA'); l.energy = e * strength; l.size = sz; l.color = c
        o = link(bpy.data.objects.new(n, l)); o.location = loc
        look(o, (0, 0, 1))


def shot(path, loc, tgt, lens=50, res=(700, 900), samples=24, ortho=None):
    s = bpy.context.scene
    cd = bpy.data.cameras.new('cam'); c = link(bpy.data.objects.new('cam', cd))
    cd.lens = lens
    cd.clip_end = 2000
    if ortho:
        cd.type = 'ORTHO'; cd.ortho_scale = ortho
    c.location = loc; look(c, tgt)
    s.camera = c
    s.render.resolution_x, s.render.resolution_y = res
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.view_settings.view_transform = 'AgX'
    s.render.filepath = path
    s.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(c)
