# Outils communs aux modèles scannés (gltf) : lire, alléger, calculer les normales.
import json,os,numpy as np,bpy
V=lambda *a:np.array(a,float)
TYP={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def rot(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def lire(src,nom): # chaque morceau : sommets, triangles, uv, nom de la matière
    d=f'{src}/{nom}'; g=json.load(open(f'{d}/{nom}.gltf')); b=np.memmap(f"{d}/{os.path.basename(g['buffers'][0]['uri'])}",np.uint8,'r'); O=[]
    def acc(k):
        a=g['accessors'][k]; v=g['bufferViews'][a['bufferView']]; n=NC[a['type']]; t=TYP[a['componentType']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(b[o:o+a['count']*n*np.dtype(t).itemsize].tobytes(),t).reshape(-1,n)
    def noeud(i,M,T):
        n=g['nodes'][i]; R=rot(n.get('rotation',[0,0,0,1]))*np.array(n.get('scale',[1,1,1])); T2=T+M@np.array(n.get('translation',[0,0,0]),float); M2=M@R
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']: O.append((acc(p['attributes']['POSITION']).astype(float)@M2.T+T2,acc(p['indices']).reshape(-1,3).astype(int),acc(p['attributes']['TEXCOORD_0']).astype(float),g['materials'][p['material']]['name'],n.get('name','')))
        for c in n.get('children',[]): noeud(c,M2,T2)
    for i in g['scenes'][g.get('scene',0)]['nodes']: noeud(i,np.eye(3),np.zeros(3))
    return O
def joindre(L_): n=np.cumsum([0]+[len(o[0]) for o in L_]); return (np.concatenate([o[0] for o in L_]),np.concatenate([o[1]+k for o,k in zip(L_,n)]),np.concatenate([o[2] for o in L_]))
def alleger(o,cible):
    P,F,U=o; 
    if len(F)<=cible: return o
    k,inv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); Q=np.zeros((len(k),3)); Q[inv]=P; G=inv[F]; ok=(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2]); G=G[ok]; H=F[ok]
    _,u1=np.unique(np.sort(G,1),axis=0,return_index=True); G=G[u1]; H=H[u1]; m=bpy.data.meshes.new('m'); m.from_pydata(Q.tolist(),[],G.tolist()); uv=m.uv_layers.new(name='u'); uv.data.foreach_set('uv',U[H].ravel().astype(np.float32)); ob=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(ob)
    d=ob.modifiers.new('d','DECIMATE'); d.ratio=cible/len(G); d.use_collapse_triangulate=True; e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); n=len(e.loop_triangles); lo=np.zeros(n*3,int); e.loop_triangles.foreach_get('loops',lo); vi=np.zeros(len(e.loops),int); e.loops.foreach_get('vertex_index',vi); co=np.zeros(len(e.vertices)*3); e.vertices.foreach_get('co',co); u=np.zeros(len(e.loops)*2); e.uv_layers[0].data.foreach_get('uv',u); co=co.reshape(-1,3); u=u.reshape(-1,2)
    r=np.concatenate([co[vi[lo]],u[lo]],1); _,i,j=np.unique(np.round(r*2e4).astype(int),axis=0,return_index=True,return_inverse=True); ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(m); return (r[i,:3],j.ravel().reshape(-1,3),r[i,3:])
def normales(P,F): w=np.round(P*2e4).astype(int); _,inv=np.unique(w,axis=0,return_inverse=True); inv=inv.ravel(); n=np.zeros((inv.max()+1,3)); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,inv[F[:,k]],fn) for k in range(3)]; l=np.linalg.norm(n,axis=1,keepdims=True); n=np.where(l<1e-12,[0,1,0],n/np.maximum(l,1e-12)); return n[inv]
