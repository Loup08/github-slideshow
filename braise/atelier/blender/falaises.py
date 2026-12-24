# Cinq pics sculptés en haute définition, puis cuits : js/falaises.js (trois niveaux de détail), img/fal-n.webp (normales), img/fal-c.webp (occlusion, strates, replats).
from commun import *; import sys; from scipy.ndimage import gaussian_filter as gf; from scipy.spatial import cKDTree; from PIL import Image
NT,NH=1024,1024; P=np.random.default_rng(3).permutation(256); P=np.r_[P,P]; G=np.array([[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],float)
def perlin(x,y,z):
    X,Y,Z=[np.floor(v).astype(int) for v in(x,y,z)]; x,y,z=x-X,y-Y,z-Z; X,Y,Z=X&255,Y&255,Z&255; f=lambda t:t*t*t*(t*(t*6-15)+10); u,v,w=f(x),f(y),f(z); r=0
    for i in(0,1):
        for j in(0,1):
            for k in(0,1): g=G[P[P[P[X+i]+Y+j]+Z+k]%12]; r=r+(g[...,0]*(x-i)+g[...,1]*(y-j)+g[...,2]*(z-k))*(u if i else 1-u)*(v if j else 1-v)*(w if k else 1-w)
    return r
def fbm(x,y,z,o=5,k=.5): return sum(perlin(x*2**i,y*2**i,z*2**i)*k**i for i in range(o))*.8
L=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
ASP=[4.3,3.2,5.6,2.3,3.7]
def sculpter(q):
    A=ASP[q]; rg=np.random.default_rng(50+q); th=np.arange(NT)/NT*2*np.pi; t=np.linspace(0,1,NH)**.94; TH,T=np.meshgrid(th,t); C,S=np.cos(TH),np.sin(TH); y=T*A; s=q*17.3
    prof=.66*np.sqrt(np.clip(1-T**3.6,0,1))+.42*np.exp(-T*A*1.9)+.11*np.exp(-((T-.70)*5)**2)+.05*np.sin(T*9+q*2)
    n1=fbm(C*1.15+s,y*.55,S*1.15+s,5); fl=np.abs(perlin(C*3.4+s,y*.36+5,S*3.4)); ny=fbm(C*1.4,y*1.6+s,S*1.4,4)
    # strates : bancs durs en saillie, bancs tendres en retrait
    yy=(y+ny*.22+C*.10*np.sin(q)+S*.07)*7.5; ep=np.interp(yy,np.arange(-4,80),np.cumsum(.55+rg.random(84)*.95)); k=np.floor(ep).astype(int); f=ep-k; dur=rg.random(200)[np.clip(k,0,199)]; du2=rg.random(200)[np.clip(k+1,0,199)]; banc=dur+(du2-dur)*L(.80,1,f); saillie=(banc-.5)*.115*L(.02,.12,T)*(.5+1.1*np.clip(n1+.5,0,1)); joint=-.035*L(.08,.0,np.minimum(f,1-f))
    # diaclases verticales
    per=8; gx,gy=np.meshgrid(np.arange(26),np.arange(int(A*3.2)+1)); g=np.c_[((gx+rg.random(gx.shape))/26).ravel()*6.2832,((gy+rg.random(gy.shape))/3.2).ravel()]; tr=cKDTree(np.r_[g,g+[6.2832,0],g-[6.2832,0]]*[1,.42]); d,i=tr.query(np.c_[(TH+fbm(C*3,y*2,S*3+9,3)*.16).ravel(),(y+fbm(C*3,y*2,S*3+4,3)*.2).ravel()]*[1,.42],k=2); fis=(d[:,1]-d[:,0]).reshape(T.shape); bloc=np.random.default_rng(q).random(len(g))[i[:,0]%len(g)].reshape(T.shape)
    fin=fbm(C*6+s,y*5.5,S*6,6,.56)
    r=prof*(1+n1*.95+(fl-.22)*.62)+saillie*prof+joint*prof+(bloc-.5)*.075*prof-.075*L(.10,.0,fis)*prof+fin*.085*prof
    r=np.maximum(r,.0); r[-1]=0; lx,lz=(rg.random(2)-.5)*.55; tt=T**1.5
    Y=y/A+(n1*.26+fin*.05)*L(.5,.95,T)/A*1.0+banc*.012/A
    return np.dstack([C*r+lx*tt,Y,S*r+lz*tt]),A,banc
def traiter(q):
    p,A,banc=sculpter(q); e=p*[1,A,1]; dth=np.roll(e,-1,1)-np.roll(e,1,1); dy=np.gradient(e,axis=0); n=np.cross(dy,dth); n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9
    if (n[400:600,:,0]*np.cos(np.arange(NT)/NT*6.2832)).mean()<0: n=-n
    s=vide(20); m=2; H=e[::m,::m]; H=np.concatenate([H,H[:,:1]],1); a,b=H.shape[:2]; I=np.arange(a*b).reshape(a,b); F=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
    o=maille('p',H.reshape(-1,3),F); uv=o.data.uv_layers.new(name='uv'); U,V=np.meshgrid(np.arange(b)/(b-1),np.arange(a)/(a-1)); lu=np.zeros(len(o.data.loops),np.int32); o.data.loops.foreach_get('vertex_index',lu); uv.data.foreach_set('uv',np.c_[U.ravel()[lu],V.ravel()[lu]].astype(np.float32).ravel())
    # normales vers l'extérieur
    if (o.data.polygons[len(F)//2].normal.x*np.cos((len(F)//2%(b-1))/(b-1)*6.2832)+o.data.polygons[len(F)//2].normal.z*np.sin((len(F)//2%(b-1))/(b-1)*6.2832))<0: o.data.flip_normals()
    im=bpy.data.images.new('ao',512,512,float_buffer=True); mt=bpy.data.materials.new('m'); mt.use_nodes=True; nd=mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image=im; mt.node_tree.nodes.active=nd; o.data.materials.append(mt); s.world.light_settings.distance=.55
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.bake(type='AO',margin=4); ao=np.array(im.pixels[:],np.float32).reshape(512,512,4)[...,0]; ao=np.kron(ao,np.ones((2,2))); ao=gf(ao,1.1,mode=('nearest','wrap'))
    cr=np.zeros_like(ao); R=np.hypot(e[...,0],e[...,2]); 
    for z in(3,9): cr+=(gf(R,z,mode=('nearest','wrap'))-R)*14/z**.5
    c=np.dstack([ao**1.15*np.clip(1-np.clip(cr,0,.6),.2,1),banc,np.clip(L(.28,.72,n[...,1])+np.clip(cr,0,.3)*.4*(n[...,1]>.05),0,1)])
    np.savez(f'{TMP}/fal{q}.npz',p=p,n=n*.5+.5,c=c)
if len(sys.argv)>1: [traiter(int(a)) for a in sys.argv[1:]]
else:
    N=np.zeros((3072,2048,3)); K=N.copy(); J=[]
    for q in range(5):
        z=np.load(f'{TMP}/fal{q}.npz'); y,x=q//2*1024,q%2*1024; N[y:y+1024,x:x+1024]=z['n']; K[y:y+1024,x:x+1024]=z['c']; p=z['p']; l=[]
        for a,b in((96,78),(44,34),(18,15)):
            i=np.linspace(0,1023,b+1).round().astype(int); j=(np.arange(a+1)*1024//a)%1024; v=p[i][:,j]; l.append({'a':a,'b':b,'p':b64((v/3*32767).round().clip(-32767,32767).astype('<i2'))})
        J.append({'asp':ASP[q],'n':l})
    for f,a,k in(('fal-n',N,87),('fal-c',K,84)): Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(f'{JEU}/img/{f}.webp',quality=k,method=5)
    open(f'{JEU}/js/falaises.js','w').write('// Écrit par atelier/blender/falaises.py\nexport default '+json.dumps(J,separators=(',',':'))+';\n'); print([os.path.getsize(f'{JEU}/'+f) for f in('img/fal-n.webp','img/fal-c.webp','js/falaises.js')])
