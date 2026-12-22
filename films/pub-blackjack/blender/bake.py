# exécuté à la fin de build.py : aperçus Cycles, cuisson des lumières, export GLB
c = sc.cycles; c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.transmission_bounces = 2; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.use_persistent_data = True
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.030, .016, .012, 1)
def opt(n): return ARGS[ARGS.index(n) + 1] if n in ARGS else None
def camera(phi, r=2.75, eye=2.3, tz=1.42, lens=26, dist=4.25, loc=None, tgt=None):
    cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); sc.collection.objects.link(o); d = Vector((math.sin(phi), math.cos(phi), 0)); p = Vector(loc) if loc else d * r + Vector((0, 0, eye)); t = Vector(tgt) if tgt else d * (r + dist) + Vector((0, 0, tz)); o.matrix_world = Matrix.Translation(p) @ (t - p).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.angle_y = math.radians(lens); sc.camera = o; return o
if '--preview' in ARGS:
    W, H, spp = (int(v) for v in (opt('--size') or '360,640,24').split(',')); sc.render.resolution_x, sc.render.resolution_y, c.samples = W, H, spp
    for v in opt('--preview').split(','):
        if v in globals().get('VIEWS', {}): p_, t_, l_ = VIEWS[v]; camera(0, loc=p_, tgt=t_, lens=l_)
        elif v == 'hall': camera(0, loc=(HX, -7.2, 1.55), tgt=(HX, 0, 1.75), lens=48)
        elif v == 'over': camera(.35, r=-3.2, eye=2.6, tz=2.2, lens=62)
        elif v == 'phone': camera(0, loc=(-40, -4, 0), tgt=(-40, 0, 0), lens=30)
        elif v.startswith('z'): i = int(v[1:]); camera(i / NB * TAU, r=5.0, eye=1.75, tz=.95, dist=2.0, lens=46)
        else: camera(int(v) / NB * TAU, lens=52)
        t = time.time(); sc.render.filepath = os.path.join(OUT, f'prev_{v}.png'); bpy.ops.render.render(write_still=True); print('preview', v, round(time.time() - t, 1), flush=True)
SIZE = globals().get('SIZE') or dict(floor=1024, shell=2560, hall=1024, chand=0, **{f'st{i}': 1024 for i in range(8)})
if '--bake' in ARGS:
    import numpy as np
    todo = opt('--bake').split(','); spp = int(opt('--spp') or 48); c.use_denoising = False; c.use_adaptive_sampling = False; c.samples = spp; sc.render.bake.margin = 6
    for o in DYN: o.hide_render = True   # what moves must not leave its shadow in the light
    for k in todo:
        o = JO[k]; t = time.time(); N = int(SIZE[k] * float(opt('--res') or 1)); me = o.data; lm = me.uv_layers.new(name='LM'); me.uv_layers.active = lm; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=.6, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(margin=2.0 / N, margin_method='FRACTION', rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); print(k, 'uv', round(time.time() - t, 1), flush=True)
        img = bpy.data.images.new('LM_' + k, N, N, float_buffer=True, alpha=False)
        for i, ms in enumerate(o.material_slots):
            m = ms.material = ms.material.copy(); m.name = f'{k}|{m.name.split(".")[0]}'; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; [setattr(x, 'select', x == n) for x in m.node_tree.nodes]
            b = m.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 0   # metals have no diffuse: bake their light as if painted
        me.uv_layers['UVMap'].active_render = True
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, margin=6); a = np.array(img.pixels[:], dtype=np.float32).reshape(N, N, 4)[::-1, :, :3]; np.save(os.path.join(OUT, f'lm_{k}.npy'), a); print(k, 'baked', round(time.time() - t, 1), 'mean', a.mean(), 'p99', np.percentile(a, 99), flush=True)
        # the uv set must be the same at export time
        uv = np.empty(len(me.loops) * 2, dtype=np.float32); me.uv_layers['LM'].data.foreach_get('uv', uv); np.save(os.path.join(OUT, f'uv_{k}.npy'), uv)
if '--export' in ARGS:
    import numpy as np
    for k, o in JO.items():
        f = os.path.join(OUT, f'uv_{k}.npy')
        if os.path.exists(f) and 'LM' not in o.data.uv_layers: uv = np.load(f); l = o.data.uv_layers.new(name='LM'); l.data.foreach_set('uv', uv)
        o.data.uv_layers.active_index = 0
    byn = {}
    for o in DYN: byn.setdefault((o['st'], o.name.split('.')[0].split('_')[0] if o.name.startswith(('rotor', 'cue')) else o.name.split('.')[0]), []).append(o)
    keep = list(JO.values())
    for (st, n), L in byn.items():
        if len(L) > 1:   # joined about the first piece's own origin
            bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in L]; bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join()
        L[0].name = f'd{st}_{n}'; keep.append(L[0])
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in keep]
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'salon.glb'), use_selection=True, export_format='GLB', export_image_format='JPEG', export_image_quality=88, export_apply=True, export_yup=True, export_lights=False, export_cameras=False, export_tangents=False)
    print('glb', round(os.path.getsize(os.path.join(OUT, 'salon.glb')) / 1e6, 1), 'Mo', len(keep), flush=True)
