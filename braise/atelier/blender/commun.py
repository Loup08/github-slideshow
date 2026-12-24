import bpy, numpy as np, os, base64, json
JEU=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')); TMP=os.environ.get('TMP_HD','/tmp')
def vide(ech=16):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=ech; s.cycles.use_denoising=False; s.view_settings.view_transform='Raw'; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('FILS','2')); w=bpy.data.worlds.new('w'); s.world=w; w.light_settings.distance=1.0; return s
def maille(nom,P,F,col=None,lisse=True):
    m=bpy.data.meshes.new(nom); P=np.asarray(P,np.float32); F=np.asarray(F,np.int32); k=F.shape[1]
    m.vertices.add(len(P)); m.vertices.foreach_set('co',P.ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index',F.ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32)); m.polygons.foreach_set('use_smooth',np.full(len(F),lisse)); m.update(calc_edges=True); m.validate()
    if col is not None: a=m.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col,np.ones(len(P))].astype(np.float32).ravel())
    o=bpy.data.objects.new(nom,m); bpy.context.collection.objects.link(o); return o
def mat_emission(faire):
    m=bpy.data.materials.new('m'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); e=t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0],o.inputs[0]); faire(t,e); return m
def b64(a): return base64.b64encode(a.tobytes()).decode()
