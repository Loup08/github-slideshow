# Photographie de vrais rameaux (Cycles, vus de face) : couleur + découpe + relief.  python rameaux.py <gltf> <sortie> <arbre> <n° image>
import sys; SRC,OUT,NOM,QUI=sys.argv[1:5]; sys.argv=['x',SRC]
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from scans import *
import bpy; from scipy.spatial import cKDTree
R={'jacaranda_tree':(1.15,0),'tree_small_02':(.42,0),'island_tree_01':(.42,0),'fir_sapling_medium':(.62,1)}[NOM]; ray,pin=R; rng=np.random.default_rng(int(QUI)*7+3)
O=lire(SRC,NOM); 
if pin: O=O[:3]
fe=[o for o in O if 'leaves' in o[3] or 'twigs' in o[3]]; br=[o for o in O if 'branches' in o[3] and 'dead' not in o[3]]
P=fe[0][0]; C=P[fe[0][1][:,0]]; T=cKDTree(C[::23]); ce=np.array([(C[:,k].max()+C[:,k].min())/2 for k in range(3)]); cand=C[rng.integers(0,len(C),400)]; dens=np.array([len(T.query_ball_point(c,ray*.55)) for c in cand]); d=np.linalg.norm((cand-ce)*V(1,.8,1),axis=1); s=dens/dens.max()+d/d.max()*.9; c0=cand[np.argsort(-s)[int(QUI)*9]]
if pin: # une branche entière : du tronc vers le bout
    h=[2.6,4.2][int(QUI)%2]; r=np.linalg.norm(C[:,[0,2]],axis=1); m=np.abs(C[:,1]-h)<.35; k=np.where(m)[0][r[m].argmax()]; c0=C[k]*V(.62,1,.62)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; out=(c0-ce); out[1]*=.3; out/=np.linalg.norm(out)
e1=np.cross(V(0,1,0),out); e1/=np.linalg.norm(e1); up=np.cross(out,e1)
if pin: r=c0*V(1,0,1); r/=np.linalg.norm(r); up=r; out=V(0,1,0); e1=np.cross(up,out)
M=np.stack([e1,up,out],1)
def mat(nom,mot,alpha):
    m=bpy.data.materials.new(nom); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); d=f'{SRC}/{NOM}/textures'; f=[x for x in sorted(os.listdir(d)) if '_diff' in x and mot in x][0]; im=bpy.data.images.load(f'{os.path.abspath(d)}/{f}'); tx=t.nodes.new('ShaderNodeTexImage'); tx.image=im; ao=t.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=ray*.35; ao.samples=8; mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; mu.inputs[1].default_value=.55; mu.inputs[2].default_value=.45; mi=t.nodes.new('ShaderNodeVectorMath'); mi.operation='SCALE'; em=t.nodes.new('ShaderNodeEmission'); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(ao.outputs['AO'],mu.inputs[0]); t.links.new(tx.outputs['Color'],mi.inputs[0]); t.links.new(mu.outputs[0],mi.inputs['Scale']); t.links.new(mi.outputs[0],em.inputs[0]); t.links.new(em.outputs[0],o.inputs[0]); return m
for k,o in enumerate(fe+br):
    P,F,U=o[0],o[1],o[2]; g=P[F].mean(1); q=(g-c0)@M; l=np.hypot(q[:,0],q[:,1]); az=np.arctan2(q[:,1],q[:,0]); bord=ray*(.74+.15*np.sin(az*3+int(QUI))+.13*np.sin(az*8+1)+.10*np.sin(az*17+2)); ok=(l<bord*(1 if k<len(fe) else .8))&(np.abs(q[:,2])<ray*(.30 if pin else .24 if 'small' in NOM else .45)); 
    if k<len(fe): # feuilles entières : on garde par morceaux grossiers
        pass
    F=F[ok]; ki,i=np.unique(F,return_inverse=True); X=(P[ki]-c0)@M; me=bpy.data.meshes.new('m'); me.from_pydata(X.tolist(),[],i.reshape(-1,3).tolist()); uv=me.uv_layers.new(); uv.data.foreach_set('uv',np.c_[U[ki][i.ravel()][:,0],1-U[ki][i.ravel()][:,1]].ravel().astype(np.float32)); me.materials.append(mat(f'm{k}','leaves' if 'leaves' in o[3] else 'twigs' if 'twigs' in o[3] else 'branch',0)); sc.collection.objects.link(bpy.data.objects.new('o',me)); print(NOM,o[3],len(F))
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=ray*2.02; co=bpy.data.objects.new('c',c); co.location=(0,0,10); sc.collection.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=512; sc.view_settings.view_transform='Standard'; vl=sc.view_layers[0]; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=f'{OUT}/{NOM}_{QUI}_c.png'; bpy.ops.render.render(write_still=True)
nm=bpy.data.materials.new('n'); nm.use_nodes=True; t=nm.node_tree; t.nodes.clear(); g=t.nodes.new('ShaderNodeNewGeometry'); a=t.nodes.new('ShaderNodeVectorMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=(.5,.5,.5); a.inputs[2].default_value=(.5,.5,.5); em=t.nodes.new('ShaderNodeEmission'); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(g.outputs['Normal'],a.inputs[0]); t.links.new(a.outputs[0],em.inputs[0]); t.links.new(em.outputs[0],o.inputs[0]); vl.material_override=nm; sc.view_settings.view_transform='Raw'; sc.cycles.samples=12; sc.render.filepath=f'{OUT}/{NOM}_{QUI}_n.png'; bpy.ops.render.render(write_still=True)
