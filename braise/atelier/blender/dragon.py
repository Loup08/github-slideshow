# Peau du dragon : écailles semées sur la sculpture fine, puis cuisson (normales objet, occlusion, couleur) sur le maillage du jeu.
# node sculpt.mjs $TMP_HD ; python dragon.py tete|machoire|patte ; python dragon.py  (assemble js/modeles.js, img/dra-n.webp, img/dra-c.webp)
from commun import *; import sys; from scipy.spatial import cKDTree; from PIL import Image
TAILLES={'tete':1024,'machoire':512,'patte':512}; REDUC={'tete':.11,'machoire':.08,'patte':.08}
L=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def lire(n):
    b=open(f'{TMP}/{n}.bin','rb').read(); nv,nt=np.frombuffer(b,'<u4',2); f=np.frombuffer(b,'<f4',nv*11,8); return f[:nv*3].reshape(-1,3).copy(),f[nv*3:nv*7].reshape(-1,4).copy(),f[nv*7:].reshape(-1,4).copy(),np.frombuffer(b,'<u4',nt*3,8+nv*44).reshape(-1,3).astype(np.int32)
def ecailler(n,P,N,C):
    # semis de Poisson à rayon variable : petites écailles au museau et aux yeux, grandes sur les joues
    m=N[:,3]; rg=np.random.default_rng(3); x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]
    if n=='tete': r=.085+.085*L(1.6,-1.2,z)-.035*L(.62,.25,np.sqrt((x-.86)**2+(y-.82)**2+(z-.66)**2))
    elif n=='machoire': r=.09+.04*L(1.5,-.4,z)
    else: r=.085+.10*L(-1.6,0,y)
    cand=rg.permutation(np.flatnonzero(m>.12)); cand=cand[:60000]; t=cKDTree(P[cand]); pris=np.ones(len(cand),bool); gard=[]
    for i,c in enumerate(cand):
        if not pris[i]: continue
        gard.append(c); pris[t.query_ball_point(P[c],r[c]*1.05)]=False
    g=np.array(gard); A=np.array([1,1,.80]) # allongées vers l'arrière
    d,i=cKDTree(P[g]*A).query(P*A,k=3); f=(d[:,1]-d[:,0])/r[g[i[:,0]]]; dz=(P[:,2]-P[g[i[:,0]],2])/r[g[i[:,0]]]; dome=np.sqrt(np.clip(1-(d[:,0]/(r[g[i[:,0]]]*1.05))**2,0,1)); bord=L(.0,.34,f)
    h=bord*(.55+.45*dome-.28*dz)*r[g[i[:,0]]]*.34*L(.08,.4,m); ton=np.random.default_rng(1).random(len(g))[i[:,0]]; k=L(.08,.35,m)
    C[:,:3]*=(1-k*(1-(.30+.80*bord)*(.82+.36*ton)))[:,None]; or_=k*L(.42,.12,f)*L(.02,.14,f)*.55; C[:,:3]=C[:,:3]*(1-or_[:,None])+np.array([.95,.55,.20])*or_[:,None]
    return P+N[:,:3]*(h-.03*k)[:,None],C,len(g)
def cuire(n):
    P,N,C,F=lire(n); Q,C,ng=ecailler(n,P,N,C.copy()); print(n,len(P),'points',ng,'écailles',flush=True); s=vide(16); T=TAILLES[n]
    bas=maille('bas',P,F); md=bas.modifiers.new('d','DECIMATE'); md.ratio=REDUC[n]; bpy.context.view_layer.objects.active=bas; bas.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
    haut=maille('haut',Q,F,C[:,:3]); bpy.ops.object.select_all(action='DESELECT'); bas.select_set(True); bpy.context.view_layer.objects.active=bas; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    im=bpy.data.images.new('i',T,T,float_buffer=True); mb=bpy.data.materials.new('b'); mb.use_nodes=True; nd=mb.node_tree.nodes.new('ShaderNodeTexImage'); nd.image=im; mb.node_tree.nodes.active=nd; bas.data.materials.append(mb)
    haut.data.materials.append(mat_emission(lambda t,e:t.links.new((lambda a:(setattr(a,'layer_name','Col'),a)[1])(t.nodes.new('ShaderNodeVertexColor')).outputs[0],e.inputs[0]))); haut.select_set(True); s.render.bake.use_selected_to_active=True; s.render.bake.cage_extrusion=.09; s.render.bake.max_ray_distance=.22; s.world.light_settings.distance=.8; px=lambda:np.array(im.pixels[:],np.float32).reshape(T,T,4)[...,:3]; R={}
    for ty,ec,kw in(('NORMAL',1,dict(normal_space='OBJECT')),('EMIT',1,{}),('AO',12,{})): s.cycles.samples=ec; bpy.ops.object.bake(type=ty,margin=6,**kw); R[ty]=px()
    me=bas.data; me.calc_loop_triangles(); uv=np.zeros(len(me.loops)*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); lv=np.zeros(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',lv); co=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); no=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('normal',no); no=no.reshape(-1,3); lt=np.zeros(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',lt)
    cle=np.c_[lv,np.round(uv*8192).astype(int)]; _,pr,inv=np.unique(cle,axis=0,return_index=True,return_inverse=True); np.savez(f'{TMP}/dr_{n}.npz',p=co[lv[pr]],n=no[lv[pr]],uv=uv[pr],i=inv.ravel()[lt],N=R['NORMAL'],C=R['EMIT'],A=R['AO'][...,0]); print(n,len(pr),'sommets',len(lt)//3,'triangles',flush=True)
if len(sys.argv)>1: cuire(sys.argv[1])
else:
    N=np.full((1024,1536,3),.5); C=np.zeros((1024,1536,3)); J={}
    for n,(x,y,t) in {'tete':(0,0,1024),'machoire':(1024,0,512),'patte':(1024,512,512)}.items():
        z=np.load(f'{TMP}/dr_{n}.npz'); N[y:y+t,x:x+t]=z['N']; C[y:y+t,x:x+t]=np.clip(z['C'],0,1)*(z['A'][...,None]**.9); uv=(z['uv']*t+[x,y])/[1536,1024]; assert len(z['p'])<65536; J[n]={'p':b64(np.round(z['p']*5000).astype('<i2')),'n':b64(np.round(z['n']*127).astype('i1')),'u':b64(np.round(uv*65535).astype('<u2')),'i':b64(z['i'].astype('<u2'))}
    for f,a,q in(('dra-n',N,90),('dra-c',C,88)): Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(f'{JEU}/img/{f}.webp',quality=q,method=5); print(f,os.path.getsize(f'{JEU}/img/{f}.webp'))
    open(f'{JEU}/js/modeles.js','w').write('// Écrit par atelier/blender/dragon.py\nexport default '+json.dumps(J,separators=(',',':'))+';\n'); print(os.path.getsize(f'{JEU}/js/modeles.js'))
