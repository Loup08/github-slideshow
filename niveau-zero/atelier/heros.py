# Le héros : base « AvatarSample_C » du projet VRoid (pixiv ; modification, partage, usage commercial et violent autorisés, crédit facultatif), rhabillée et rebranchée sur le squelette du jeu.
# python heros.py <model.vrm>  (le fichier vient du paquet npm @v-idol/vidol-agent-sample-c) ; écrit js/corps-heros.js, img/heros-c.webp, img/heros-n.webp
import sys,json,struct,io,os,base64; import numpy as np; from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
JEU=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V=lambda *a:np.array(a,np.float64); b64=lambda a:base64.b64encode(a.tobytes()).decode()
def L(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# ---------- lecture ----------
B=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',B[12:16])[0]; J=json.loads(B[20:20+n]); BIN=B[28+n:]; N=J['nodes']; PA={c:i for i,x in enumerate(N) for c in x.get('children',[])}; VR=J['extensions']['VRM']
def acc(i):
    a=J['accessors'][i]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; t={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]; r=np.zeros((a['count'],k),t)
    if 'bufferView' in a: v=J['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride',0) or k*np.dtype(t).itemsize; r=np.ndarray((a['count'],k),t,BIN,o,(s,np.dtype(t).itemsize)).copy()
    if 'sparse' in a:
        q=a['sparse']; vi=J['bufferViews'][q['indices']['bufferView']]; vv=J['bufferViews'][q['values']['bufferView']]; it={5121:'u1',5123:'<u2',5125:'<u4'}[q['indices']['componentType']]
        r[np.frombuffer(BIN,it,q['count'],vi.get('byteOffset',0)+q['indices'].get('byteOffset',0))]=np.frombuffer(BIN,t,q['count']*k,vv.get('byteOffset',0)+q['values'].get('byteOffset',0)).reshape(-1,k)
    return r
def img(i): v=J['bufferViews'][J['images'][i]['bufferView']]; o=v.get('byteOffset',0); return np.asarray(Image.open(io.BytesIO(BIN[o:o+v['byteLength']])).convert('RGBA'),np.float32)/255
T2=V(-1,1,-1) # le modèle regarde vers -z : demi-tour
def lieu(i): p=np.array(N[i].get('translation',[0,0,0]),float); return p+(lieu(PA[i]) if i in PA else 0)
W0={i:lieu(i)*T2 for i in range(len(N))}; H={h['bone']:h['node'] for h in VR['humanoid']['humanBones']}; NOM={v:k for k,v in H.items()}
# ---------- la pose de repos du jeu : bras le long du corps ----------
def rot(a,b): # au plus court de a vers b
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def axe(u,a): u=u/np.linalg.norm(u); K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
CIB={}; COTE=(('left',1,'G'),('right',-1,'D'))
for l,s,_ in COTE:
    ha=axe(V(0,0,1),-s*.10); CIB[H[l+'Shoulder']]=ha
    br=V(s*.155,-.23,0); av=V(s*.115,-.215,.055); R=rot(W0[H[l+'LowerArm']]-W0[H[l+'UpperArm']],br); CIB[H[l+'UpperArm']]=axe(br,-s*.25)@R
    Ra=rot(W0[H[l+'Hand']]-W0[H[l+'LowerArm']],av); CIB[H[l+'LowerArm']]=axe(av,-s*.42)@Ra; CIB[H[l+'Hand']]=axe(av,-s*.62)@Ra
    cu=V(s*.022,-.43,.004); CIB[H[l+'UpperLeg']]=rot(W0[H[l+'LowerLeg']]-W0[H[l+'UpperLeg']],cu); ti=V(s*.006,-.45,-.032); CIB[H[l+'LowerLeg']]=rot(W0[H[l+'Foot']]-W0[H[l+'LowerLeg']],ti); CIB[H[l+'Foot']]=axe(V(0,1,0),s*.10)
RW,PW={},{}
def poser(i):
    if i in RW: return
    if i in PA: poser(PA[i]); RW[i]=RW[PA[i]]; PW[i]=PW[PA[i]]+RW[PA[i]]@(W0[i]-W0[PA[i]])
    else: RW[i]=np.eye(3); PW[i]=W0[i]
    if i in CIB: RW[i]=CIB[i]
for i in range(len(N)): poser(i)
sk=J['skins']; 
# ---------- les os du jeu ----------
j=lambda k:PW[H[k]]; OS=[('bassin',None,j('hips')),('buste','bassin',j('spine')),('tete','buste',j('neck')*.45+j('head')*.55)]
for l,s,c in COTE: OS+=[('bras'+c,'buste',j(l+'UpperArm')),('avant'+c,'bras'+c,j(l+'LowerArm')),('main'+c,'avant'+c,j(l+'Hand')),('cuisse'+c,'bassin',j(l+'UpperLeg')),('tibia'+c,'cuisse'+c,j(l+'LowerLeg')),('pied'+c,'tibia'+c,j(l+'Foot'))]
OURLET=.985; CAPE=[OURLET+.03,OURLET-.14,OURLET-.29,OURLET-.44]; OS+=[(f'cape{k+1}',f'cape{k}' if k else 'bassin',V(0,y,-.115-.022*k)) for k,y in enumerate(CAPE)]
for l,s,c in COTE: OS+=[('doigts'+c,'main'+c,np.mean([j(l+f+'Proximal') for f in('Index','Middle','Ring','Little')],0)),('bouts'+c,'doigts'+c,np.mean([j(l+f+'Intermediate') for f in('Index','Middle','Ring','Little')],0)),('pouce'+c,'main'+c,j(l+'ThumbProximal')),('pince'+c,'pouce'+c,j(l+'ThumbIntermediate'))]
ID={o[0]:i for i,o in enumerate(OS)}
def versjeu(i): # os du modèle -> [(os du jeu, part)]
    while i not in NOM and i in PA: i=PA[i]
    k=NOM.get(i,'hips'); c='G' if k[:4]=='left' else 'D'; q=k.replace('left','').replace('right','')
    if q in('hips',): return [('bassin',1)]
    if q=='spine': return [('bassin',.35),('buste',.65)]
    if q in('chest','upperChest','Shoulder'): return [('buste',1)]
    if q=='neck': return [('buste',.45),('tete',.55)]
    if q in('head','Eye','jaw'): return [('tete',1)]
    if 'ThumbIntermediate' in q or 'ThumbDistal' in q: return [('pince'+c,1)]
    if 'Thumb' in q: return [('pouce'+c,1)]
    if 'Proximal' in q: return [('doigts'+c,1)]
    if 'Intermediate' in q or 'Distal' in q: return [('bouts'+c,1)]
    return [({'UpperArm':'bras','LowerArm':'avant','Hand':'main','UpperLeg':'cuisse','LowerLeg':'tibia','Foot':'pied','Toes':'pied'}[q]+c,1)]
def matjeu(js): M=np.zeros((len(js),len(OS)),np.float32); [M.__setitem__((a,ID[o]),M[a,ID[o]]+p) for a,i in enumerate(js) for o,p in versjeu(i)]; return M
# ---------- les morceaux ----------
MAT=[m['name'] for m in J['materials']]; TX=[m['textureProperties'].get('_MainTex') for m in VR['materialProperties']]; EX={}
for g in VR['blendShapeMaster']['blendShapeGroups']: EX[g['name']]=[(b['index'],b['weight']/100) for b in g['binds']]
def maillage(mi,garder=lambda p,c:np.ones(len(c),bool)):
    m=J['meshes'][mi]; nd=[x for x in N if x.get('mesh')==mi][0]; js=sk[nd['skin']]['joints']; a=m['primitives'][0]['attributes']; P=acc(a['POSITION']).astype(float)*T2; No=acc(a['NORMAL']).astype(float)*T2; U=acc(a['TEXCOORD_0']).astype(float); JO=acc(a['JOINTS_0']).astype(int); WE=acc(a['WEIGHTS_0']).astype(float)
    if WE.max()>1.5: WE/=WE.max()
    WE/=np.maximum(WE.sum(1,keepdims=True),1e-9); R=np.stack([RW[i] for i in js]); O=np.stack([PW[i]-RW[i]@W0[i] for i in js]); P1=np.einsum('vk,vkij,vj->vi',WE,R[JO],P)+np.einsum('vk,vki->vi',WE,O[JO]); N1=np.einsum('vk,vkij,vj->vi',WE,R[JO],No); N1/=np.maximum(np.linalg.norm(N1,axis=1,keepdims=True),1e-9)
    G=np.einsum('vk,vkb->vb',WE,matjeu(js)[JO]); me=np.array([0. if i in NOM else 1. for i in js]); prof=np.array([0 if i in NOM else (1 if PA.get(i) in NOM or PA.get(i) is None or PA.get(PA[i]) in NOM else 2) for i in js]); S=np.einsum('vk,vk->v',WE,(me*(prof+.0))[JO]) # part de mèche libre
    ex={}
    if 'targets' in m['primitives'][0]: ex={k:sum((acc(m['primitives'][0]['targets'][t]['POSITION'])*w for t,w in b),np.zeros_like(P))*T2 for k,b in EX.items() if b}
    par={}
    for p in m['primitives']:
        f=acc(p['indices']).reshape(-1,3).astype(int); par.setdefault(p['material'],[]).append(f)
    return P,P1,N1,U,G,S,ex,{MAT[k]:np.concatenate(v) for k,v in par.items()}
def arrondir(P,N1,F,champs,force=.75): # chaque triangle en quatre, bombé selon les normales
    w=np.round(P*1e5).astype(int); _,inv=np.unique(w,axis=0,return_inverse=True); inv=inv.ravel(); n=np.zeros((inv.max()+1,3)); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,inv[F[:,k]],fn) for k in range(3)]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); n=n[inv]
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); e,ie=np.unique(E,axis=0,return_inverse=True); ie=ie.ravel()+len(P); a,b=e.T; m=(P[a]+P[b])/2; pa=m-np.sum((m-P[a])*n[a],1)[:,None]*n[a]; pb=m-np.sum((m-P[b])*n[b],1)[:,None]*n[b]; m=m+((pa+pb)/2-m)*force
    P2=np.concatenate([P,m]); q=len(F); x,y,z=ie[:q],ie[q:2*q],ie[2*q:]; F2=np.concatenate([np.c_[F[:,0],x,z],np.c_[x,F[:,1],y],np.c_[z,y,F[:,2]],np.c_[x,y,z]]); return P2,F2,[np.concatenate([c,(c[a]+c[b])/2]) for c in champs]
def normales(P,F): w=np.round(P*1e5).astype(int); _,inv=np.unique(w,axis=0,return_inverse=True); inv=inv.ravel(); n=np.zeros((inv.max()+1,3)); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,inv[F[:,k]],fn) for k in range(3)]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); return n[inv]
# ---------- la planche ----------
LX,LY=4096,2048; PC=np.zeros((LY,LX,3),np.float32); PN=np.full((LY//2,LX//2,3),.5,np.float32); PN[...,2]=1; CASES={}
def ranger(nom,c,x,y,w,h,uv=(0,0,1,1),n=None,b=None): # c : rgba ; uv : morceau utile
    u0,v0,u1,v1=uv; hh,ww=c.shape[:2]; k=c[int(v0*hh):int(np.ceil(v1*hh)),int(u0*ww):int(np.ceil(u1*ww))]
    def red(a,w,h): return np.stack([np.asarray(Image.fromarray(a[...,i]).resize((w,h),Image.LANCZOS)) for i in range(a.shape[2])],-1)
    al=k[...,3:]; col=k[...,:3]
    if al.min()<.99: # sous le vide, la couleur du bord : pas de liseré
        from scipy.ndimage import distance_transform_edt; ij=distance_transform_edt(al[...,0]<.6,return_distances=False,return_indices=True); col=col[ij[0],ij[1]]
    PC[y:y+h,x:x+w]=np.clip(red(col.copy(),w,h),0,1); X,Y,W2,H2=x//2,y//2,w//2,h//2
    if n is not None: k2=n[int(v0*n.shape[0]):int(np.ceil(v1*n.shape[0])),int(u0*n.shape[1]):int(np.ceil(u1*n.shape[1]))]; PN[Y:Y+H2,X:X+W2,:2]=np.clip(red(k2[...,:2].copy(),W2,H2),0,1)
    PN[Y:Y+H2,X:X+W2,2]=np.clip(red((al if b is None else b[int(v0*b.shape[0]):int(np.ceil(v1*b.shape[0])),int(u0*b.shape[1]):int(np.ceil(u1*b.shape[1]))]).copy(),W2,H2)[...,0],0,1); CASES[nom]=(x,y,w,h,uv)
def uvs(nom,U): x,y,w,h,(u0,v0,u1,v1)=CASES[nom]; q=(U-[u0,v0])/[u1-u0,v1-v0]; return np.clip((np.clip(q,.001,.999)*[w,h]+[x,y])/[LX,LY],0,1)
def relief(c,s=1.2,f=2.2): # les plis peints deviennent un vrai relief
    g=gaussian_filter(c[...,:3].mean(-1),s); g2=gaussian_filter(c[...,:3].mean(-1),6); h=g*.6+g2; dy,dx=np.gradient(h); return np.stack([.5-dx*f*4,.5-dy*f*4],-1).astype(np.float32)
ACC=np.array([.30,.62,.95],np.float32) # l'accent : bleu mage
def bleuir(c): r=(c[...,0]>c[...,1]*1.6)&(c[...,0]>.25); l=c[...,0:1]*1.15; c[...,:3]=np.where(r[...,None],ACC*l,c[...,:3]); return c
tx=lambda nom:img(TX[MAT.index(nom)]).copy()
tops=tx('M00_008_03_Tops_01_CLOTH')
for x in(648,1397): tops[165:255,x-34:x+34]=np.where(np.linspace(0,1,68)[None,:,None]<.5,tops[165:255,x-40:x-39],tops[165:255,x+40:x+41]) # plus de logo sur les manches
c0=tops[318:408,1068:1072].mean((0,1)); z=tops[325:400,1085:1165]; z[...,:3]=np.where(z[...,:3].mean(-1,keepdims=True)>.24,tops[325:400,1070:1071,:3],z[...,:3])
def tinter(c,som,cla): g=c[...,:3].mean(-1,keepdims=True); return np.concatenate([np.clip(np.where(g<.42,np.asarray(som,np.float32)*(g/.17),np.asarray(cla,np.float32)*(g/.68)),0,1),c[...,3:]],-1)
sat=tops[...,:3].max(-1)-tops[...,:3].min(-1); rouge=(tops[...,0]>tops[...,1]*1.6)&(tops[...,0]>.25); t2=tinter(tops,(.150,.165,.205),(.80,.79,.77)); t2=np.where(rouge[...,None],bleuir(tops.copy()),t2).astype(np.float32)
bas=tinter(tx('M00_008_01_Bottoms_01_CLOTH'),(.150,.158,.180),(.8,.8,.8)).astype(np.float32); sh=tx('M00_007_01_Shoes_01_CLOTH'); sh[290:340,340:395]=np.where(sh[290:340,340:395,:3].mean(-1,keepdims=True)>.42,np.r_[sh[285,335,:3],1],sh[290:340,340:395])
peau=tx('M00_000_00_Body_00_SKIN'); vis=tx('M00_000_00_Face_00_SKIN')
cheveu=lambda c:1-.5*((c[...,:3].max(-1)<.38)&(c[...,0]>c[...,2]*1.05)).astype(np.float32)[...,None]
mv=cheveu(vis); yy,xx=np.mgrid[0:vis.shape[0],0:vis.shape[1]]/vis.shape[0]; mv[(yy>.42)&(np.abs(xx-.5)<.44)]=1 # seulement la racine des cheveux, pas les traits
ranger('Tops',t2,0,0,1936,1236,(25/900,4/900,877/900,550/900),n=relief(t2)); ranger('Bottoms',bas,1940,0,1000,892,(4/450,0,440/450,392/450),n=relief(bas)); ranger('Shoes',sh,2944,0,640,640,n=relief(sh,.8,1.5)); ranger('Face',vis,1940,896,1024,1024,n=img(9)[...,:2],b=mv)
ranger('Hair',tx('F00_000_Hair_00_HAIR'),3588,0,500,1024,n=img(21)[...,:2],b=img(23)[...,:1]); ranger('Body',peau,2968,644,612,612,(0,0,1,1),n=img(16)[...,:2],b=cheveu(peau))
iris=tx('M00_000_00_EyeIris_00_EYE'); g=iris[...,:3].max(-1,keepdims=True); iris[...,:3]=np.clip(g**1.25*np.array([.42,.72,1.12])*1.05,0,1) # iris bleu-gris
sourc=tx('M00_000_00_FaceBrow_00_FACE'); cils=tx('M00_000_00_FaceEyelash_00_FACE'); 
ranger('EyeIris',iris,2968,1260,760,380); ranger('EyeWhite',tx('M00_000_00_EyeWhite_00_EYE'),2968,1644,380,190); ranger('FaceBrow',sourc,3352,1644,740,185); ranger('FaceEyelash',cils,3584,1028,508,127); ranger('EyeHighlight',tx('M00_000_00_EyeHighlight_00_EYE'),3732,1260,360,180); ranger('FaceMouth',tx('M00_000_00_FaceMouth_00_FACE'),3732,1444,196,196); ranger('FaceEyeline',tx('M00_000_00_FaceEyeline_00_FACE'),2968,1840,824,206)
def visible(F,U,T): # le modèle cache des morceaux sous une texture transparente : on les jette
    h,w=T.shape[:2]; a=T[...,3]; m=gaussian_filter((a>.4).astype(np.float32),9)>.02; q=lambda u:m[(np.clip(u[:,1],0,.999)*h).astype(int),(np.clip(u[:,0],0,.999)*w).astype(int)]; return F[q(U[F].mean(1))|(q(U[F[:,0]]*.6+U[F].mean(1)*.4)&q(U[F[:,1]]*.6+U[F].mean(1)*.4))]
# ---------- le long manteau, sous la veste ----------
r_=np.random.default_rng(4); NU,NV=73,19; u,v=np.meshgrid(np.linspace(0,1,NU),np.linspace(0,1,NV)); th=(u-.5)*2*(np.pi-.36) # 0 = dans le dos
P0,P1,N1,U,G,S_,_,F_=maillage(1); FT=F_['M00_008_03_Tops_01_CLOTH']; FT=visible(FT,U,tops); vt=np.unique(FT); q=P1[vt]; hem=q[(q[:,1]<OURLET+.10)&(U[vt][:,1]>.4)]; print('ourlet veste',hem[:,1].min())
d=np.stack([np.sin(th[0]),-np.cos(th[0])],1); r0=np.array([(hem[:,[0,2]]@e).max() for e in d]); xy=np.stack([d[:,0]*r0,d[:,1]*r0],1); r0=np.array([1/np.max(np.abs(e@d.T)/r0*0+np.maximum(e@d.T,0)/r0) for e in d]); r0=gaussian_filter(r0,2.0,mode='nearest')*.955
Yh,Yb=OURLET+.085,.40; y=Yh+(Yb-Yh)*v; pl=.5+.5*np.sin(th*7+.6*np.sin(th*2)); pl2=.5+.5*np.sin(th*13+1.3); ev=v**.85; av=L(1.9,2.75,np.abs(th)); R_=(r0[None]*(.97-.10*av*L(.12,.0,v))-.006)*(1+.40*ev*(1-.25*av))+(pl*.036+pl2*.012-.018)*L(.05,.75,v)*(1-.55*av)
CP=np.stack([np.sin(th)*R_,y-.018*np.cos(th*3)*v,-np.cos(th)*R_],-1).reshape(-1,3); KG=np.arange(NU*NV).reshape(NV,NU); a,b_,c,d_=KG[:-1,:-1],KG[:-1,1:],KG[1:,:-1],KG[1:,1:]; CF=np.concatenate([np.c_[a.ravel(),c.ravel(),b_.ravel()],np.c_[b_.ravel(),c.ravel(),d_.ravel()]]); CU=np.stack([u,v],-1).reshape(-1,2)
if (normales(CP,CF)*(CP*[1,0,1])).sum()<0: CF=CF[:,::-1]
def poids_manteau(P):
    B=np.zeros((len(P),len(OS)),np.float32); x,y,z=P.T; t=np.abs(np.arctan2(x,-z)); do=L(1.95,1.25,t); q=np.interp(y,[CAPE[3]-.09,CAPE[2]-.08,CAPE[1]-.08,CAPE[0]-.075,CAPE[0]],[3,2,1,0,-1]); av=.90*L(OURLET+.03,OURLET-.20,y)
    for i in range(4): B[:,ID[f'cape{i+1}']]=np.clip(1-np.abs(q-i),0,1)*do
    B[:,0]=np.clip(-q,0,1)*do+(1-do)*(1-av); lat=.42*do*L(.35,1.2,t)*av; B*=(1-lat)[:,None]
    for s,c in((1,'G'),(-1,'D')): p_=np.clip(.5+x*s/.06,0,1); B[:,ID['cuisse'+c]]+=((1-do)*av+lat)*p_
    return B
hc,wc=1024,1000; vv,uu=np.mgrid[0:hc,0:wc]; vv=vv/hc; uu=uu/wc; tt=(uu-.5)*2*(np.pi-.36); br=gaussian_filter(r_.standard_normal((hc,wc)),(60,14)); br/=np.abs(br).max(); fin_=gaussian_filter(r_.standard_normal((hc,wc)),.7); pli=.5+.5*np.sin(tt*7+.6*np.sin(tt*2)+br*1.2*vv); g=.78+.34*pli*L(.0,.6,vv)+.10*br+.018*fin_; g*=1-.30*L(.16,0,vv)
c=np.array([.150,.165,.205])[None,None]*g[...,None]; ligne=lambda d,l:np.clip(1-np.abs(d)/l,0,1)[...,None]
for w in(.905,.922): c=c*(1-ligne(vv-w,.0026)*.95)+np.array([.86,.87,.90])*ligne(vv-w,.0026)*.95 # les deux filets blancs des manches
c*=1-.45*ligne(vv-.985,.003)-.35*ligne(np.abs(uu-.5),.0016)-.35*ligne(np.abs(uu-.5)-.19,.0014); bo=np.minimum(uu,1-uu); c=c*(1-ligne(bo-.012,.0022)*.9)+ACC*.75*ligne(bo-.012,.0022)*.9; mant=np.concatenate([np.clip(c,0,1),np.ones((hc,wc,1))],-1).astype(np.float32)
et=np.zeros((512,512),np.float32); xs,ys=r_.integers(0,512,(2,260)); et[ys,xs]=r_.uniform(.3,1,260); et=np.clip(gaussian_filter(et,.75)*5,0,1); ne=gaussian_filter(r_.standard_normal((512,512)),34,mode='wrap'); ne=np.clip(ne/ne.std()*.22+.35,0,1); dbl=np.stack([.05+.10*ne**2+et*.8,.09+.17*ne+et*.9,.22+.36*ne+et],-1); dbl=np.concatenate([np.clip(dbl,0,1),np.ones((512,512,1))],-1).astype(np.float32)
ranger('Manteau',mant,0,1240,1000,804,n=relief(mant,1.5,1.8)); ranger('Doublure',dbl,1004,1240,512,512,b=np.clip(et*1.5,0,1)[...,None]); 
# ---------- la ceinture : cuir sombre, boucle d'argent, un pan qui retombe ----------
cu=np.ones((128,512,4),np.float32); vy,vx=np.mgrid[0:128,0:512]/np.array([128,512])[:,None,None]; gr=gaussian_filter(r_.standard_normal((128,512)),1.1); cu[...,:3]=np.array([.135,.120,.125])*(1+.35*gr[...,None]); cu[...,:3]*=1-.5*ligne(np.minimum(vy,1-vy)-.10,.03); cu[...,:3]+=.16*ligne(np.minimum(vy,1-vy)-.16,.02)*(np.sin(vx*512*.55)>0)[...,None]
ar=np.ones((64,64,4),np.float32); ar[...,:3]=np.array([.80,.83,.88])*(.72+.34*np.mgrid[0:64,0:64][0][...,None]/64); ranger('Cuir',cu,1520,1240,512,128,n=relief(cu,1,2)); ranger('Argent',ar,1520,1372,64,64)
def affiner(p,g): # la veste : manches et taille plus fines, ourlet remonté
    p=p.copy(); 
    for s,c_ in COTE_: 
        A=[np.array(OS[ID[n+c_]][2]) for n in('bras','avant','main')]; w=g[:,ID['bras'+c_]]+g[:,ID['avant'+c_]]+g[:,ID['main'+c_]]; b=np.full(len(p),9.); q=p.copy()
        for a0,a1 in zip(A,A[1:]): d=a1-a0; t=np.clip((p-a0)@d/(d@d),0,1.12)[:,None]; c=a0+t*d; e=np.linalg.norm(p-c,axis=1); m=e<b; q[m]=c[m]; b=np.minimum(b,e)
        k=(L(.35,.95,w)*.15)[:,None]; p=p+(q-p)*k
    y=p[:,1]; t=1-L(.13,.21,np.abs(p[:,0]))*L(1.02,1.2,y); bras=sum(g[:,ID[n+c_]] for n in('bras','avant','main') for c_ in 'GD'); t=t*(1-L(.1,.6,bras)); w=t*np.exp(-((y-1.07)/.12)**2); p[:,0]*=1-.115*w; p[:,2]=(p[:,2]-.005)*(1-.09*w)+.005; p[:,1]=np.where(y<1.15,y+(1.15-y)*.22*t,y); return p
COTE_=[(1,'G'),(-1,'D')]
def ceinture():
    n=96; a=np.linspace(0,2*np.pi,n+1); Q=[];UVs=[]; r1=np.interp(np.abs((a+np.pi)%(2*np.pi)-np.pi),np.abs(th[0])[NU//2:],((R_[2]*.7+R_[3]*.3))[NU//2:]); av_=np.abs((a+np.pi)%(2*np.pi)-np.pi); r1=np.where(av_>np.pi-.40,np.interp(av_,[np.pi-.40,np.pi],[r1[np.argmin(np.abs(av_-(np.pi-.40)))],.118]),r1); r1=gaussian_filter(r1,1.5,mode='wrap')+.006
    for k,(dy,dr) in enumerate([(-.019,-.004),(-.017,.003),(.017,.003),(.019,-.004)]): Q.append(np.stack([np.sin(a)*(r1+dr),YC+dy+.010*np.sin(a+.6),-np.cos(a)*(r1+dr)],1)); UVs.append(np.stack([(a*3/(2*np.pi))%1.0001,np.full(n+1,[.02,.06,.94,.98][k])],1))
    i=np.arange(n); F=np.concatenate([np.concatenate([np.c_[i+k*(n+1),i+1+k*(n+1),i+(k+1)*(n+1)],np.c_[i+1+k*(n+1),i+1+(k+1)*(n+1),i+(k+1)*(n+1)]]) for k in range(3)]); P=np.concatenate(Q); 
    if (normales(P,F)*(P*[1,0,1])).sum()<0: F=F[:,::-1]
    return P,F,np.concatenate(UVs),r1
def boite(c,u,v,w,uvr): # pavé : centre, demi-axes
    P=[];F=[];U=[]
    for s in(1,-1):
        for A,B,C in((u,v,w),(v,w,u),(w,u,v)): o=len(P); P+=[c+s*C-A-B,c+s*C+A-B,c+s*C+A+B,c+s*C-A+B]; F+=[[o,o+1,o+2],[o,o+2,o+3]] if s>0 else [[o,o+2,o+1],[o,o+3,o+2]]; U+=[[.1,.1],[.9,.1],[.9,.9],[.1,.9]]
    return np.array(P),np.array(F),np.array(U)
YC=.985
# ---------- assemblage ----------
SO=[]; ME=[]
def ajoute(nom,P,No,Uv,F,G,mat,S=None,cl=None,ef=None): SO.append((P,No,Uv,G,np.full(len(P),mat),np.zeros(len(P)) if S is None else S,np.zeros((len(P),3)) if cl is None else cl,np.zeros((len(P),3)) if ef is None else ef)); ME.append(F); print(f'  {nom:14s}{len(P):6d} sommets {len(F):6d} triangles')
def net(F,*A): k,i=np.unique(F,return_inverse=True); return i.reshape(-1,3),[a[k] for a in A]
P,P1,N1,U,G,S_,ex,F_=maillage(0); cl=ex['Blink']; ef=ex['Angry']*.75+ex['A']*.22; ce=j('head')+V(0,.085,.012)
for m,F in F_.items():
    nom=m.split('_')[3]; 
    if nom=='EyeExtra': continue
    mat={'Face':1,'EyeWhite':2,'EyeIris':3,'EyeHighlight':4,'FaceBrow':5,'FaceEyelash':6,'FaceEyeline':6,'FaceMouth':7}[nom]; f,(p,n_,q,g,c,e)=net(F,P1,N1,U,G,cl,ef)
    if nom=='Face': e_=(p-ce)/V(.085,.125,.105); e_/=np.linalg.norm(e_,axis=1,keepdims=True); w=(L(-.02,.05,p[:,2])*.62)[:,None]; n_=n_*(1-w)+e_*w # un visage éclairé d'un seul tenant, sans ombres parasites
    ajoute(nom,p,n_/np.maximum(np.linalg.norm(n_,axis=1,keepdims=True),1e-9),uvs(nom,q),f,g,mat,None,c,e)
P,P1,N1,U,G,S_,_,F_=maillage(1)
for m,F in F_.items():
    nom=m.split('_')[3]; 
    if nom=='Body': ct=P[F].mean(1); F=F[(np.abs(ct[:,0])>.575)|(ct[:,1]>1.385)&(np.abs(ct[:,0])<.10)|(ct[:,1]<.32)&(ct[:,1]>.10)] # sous les habits, rien
    if nom=='Tops': F=visible(F,U,tops)
    if nom=='Bottoms': F=visible(F,U,bas)
    f,(p,q,g)=net(F,P1,U,G)
    if nom in('Tops','Bottoms','Shoes'): p,f,(q,g)=arrondir(p,None,f,[q,g],.75 if nom!='Shoes' else .5)
    if nom=='Tops': p=affiner(p,g)
    ajoute(nom,p,normales(p,f),uvs(nom,q),f,g,{'Body':0,'Tops':8,'Bottoms':8,'Shoes':9}[nom])
P,P1,N1,U,G,S_,_,F_=maillage(2); F=np.concatenate(list(F_.values())); f,(p,n_,q,g,s)=net(F,P1,N1,U,G,S_); s=np.clip(s/2,0,1)*L(1.72,1.60,p[:,1]); print('mèches',s.max(),s.mean()); e_=p-ce; e_/=np.linalg.norm(e_,axis=1,keepdims=True); n_=n_*.7+e_*.45; n_/=np.linalg.norm(n_,axis=1,keepdims=True); an=np.arctan2(e_[:,0],e_[:,2]); ht=L(1.60,1.74,p[:,1]); p=p+e_*(.012*ht+.010*s*(.5+.5*np.sin(an*11+p[:,1]*60)))[:,None]; p[:,1]+=.010*ht; ajoute('Hair',p,n_,uvs('Hair',q),f,g,10,s)
P,F,Uv,r1=ceinture(); g=np.zeros((len(P),len(OS)),np.float32); g[:,0]=1; ajoute('Ceinture',P,normales(P,F),uvs('Cuir',Uv),F,g,13)
zf=r1[len(r1)//2]; o_=V(.012,YC+.010*np.sin(np.pi+.6),zf); X_,Y_,Z_=V(1,0,0),V(0,1,0),V(0,0,1)
for c_,a_,b_ in((V(0,.0225,.004),.029,.0045),(V(0,-.0225,.004),.029,.0045),(V(.0265,0,.004),.0045,.022),(V(-.0265,0,.004),.0045,.022),(V(.004,0,.007),.024,.0028)): p,f,q=boite(o_+c_,X_*a_,Y_*b_,Z_*.0045,None); g=np.zeros((len(p),len(OS)),np.float32); g[:,0]=1; ajoute('boucle',p,normales(p,f),uvs('Argent',q),f,g,14)
k_=np.linspace(0,1,7); lx=.050+.020*k_+.006*np.sin(k_*4); ly=YC-.012-.150*k_; lz=zf+.006+.016*np.sin(k_*2.4); P=np.concatenate([np.stack([lx+s*.0135*(1-.45*(k_>.95)),ly,lz-abs(s)*.0],1) for s in(-1,1)]); Uv=np.concatenate([np.stack([k_*.9,np.full(7,v_)],1) for v_ in(.03,.97)]); i=np.arange(6); F=np.concatenate([np.c_[i,i+1,i+7],np.c_[i+1,i+8,i+7]]); n_=normales(P,F); F=F if n_[:,2].mean()>0 else F[:,::-1]; g=np.zeros((len(P),len(OS)),np.float32); kk=np.tile(k_,2)*.75; g[:,0]=1-kk; g[:,ID['cuisseG']]=kk; ajoute('pan',P,np.abs(normales(P,F))*[0,0,1]+[0,0,.01],uvs('Cuir',Uv),F,g,13)
no=normales(CP,CF); g=poids_manteau(CP); ajoute('Manteau',CP,no,uvs('Manteau',CU),CF,g,12); ajoute('Doublure',CP-no*.005,-no,uvs('Doublure',CU*[.998,.998]),CF[:,::-1],g,11)
E_=np.concatenate([KG[:,0],KG[-1,1:],KG[::-1,-1][1:]]); ne_=len(E_); a=np.arange(ne_-1); pe=np.concatenate([CP[E_],(CP-no*.005)[E_]]); fe=np.concatenate([np.c_[a,a+1,a+ne_],np.c_[a+1,a+1+ne_,a+ne_]]); ajoute('tranche',pe,np.concatenate([no[E_],-no[E_]]),uvs('Manteau',np.concatenate([CU[E_]]*2)),np.concatenate([fe,fe[:,::-1]]),np.concatenate([g[E_]]*2),8)
ba=np.cumsum([0]+[len(s[0]) for s in SO]); ix=np.concatenate([f+b for f,b in zip(ME,ba)]).ravel(); p,n_,q,g,m,s,c,e=[np.concatenate(x) for x in zip(*SO)]; assert len(p)<65536; print('taille',p.min(0).round(3),p.max(0).round(3))
o=np.argsort(-g,1)[:,:4]; w=np.take_along_axis(g,o,1); w/=w.sum(1,keepdims=True); w=np.where(w<.03,0,w); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1); h=float(np.abs(p).max()); ed=max(float(np.abs(c).max()),float(np.abs(e).max())); print('expressions',ed)
AX={}
for l,s_,c_ in COTE: # l'axe autour duquel se ferment les doigts
    a=j(l+'IndexProximal')-j(l+'LittleProximal'); a/=np.linalg.norm(a); bout=np.mean([j(l+f+'Distal') for f in('Index','Middle','Ring','Little')],0); u=bout-OS[ID['doigts'+c_]][2]; pau=np.cross(a,u); vers=j(l+'ThumbDistal')-OS[ID['doigts'+c_]][2]; paume=RW[H[l+'Hand']]@V(0,-1,0); a=a*np.sign(np.cross(a,u)@paume); t_=j(l+'ThumbDistal')-j(l+'ThumbProximal'); b=np.cross(t_,paume-u*.0); b/=np.linalg.norm(b); AX[c_]=[*np.round(a,4).tolist(),*np.round(b,4).tolist()]; print('main',c_,'paume',paume.round(2),'axe',a.round(2),'pouce',b.round(2))
D={'e':round(h,5),'h':1.85,'ax':AX,'ed':round(ed,5),'p':b64(np.round(p/h*32767).astype('<i2')),'n':b64(np.round(n_*127).astype('i1')),'u':b64(np.round(q*65535).astype('<u2')),'b':b64(o.astype('u1')),'w':b64(w8.astype('u1')),'m':b64(np.stack([m,np.round(s*255),0*m,0*m],1).astype('u1')),'c':b64(np.round(c/ed*127).astype('i1')),'f':b64(np.round(e/ed*127).astype('i1')),'i':b64(ix.astype('<u2')),'os':[[a,ID[b] if b else -1,*[round(float(x),4) for x in c_]] for a,b,c_ in OS]}
open(f'{JEU}/js/corps-heros.js','w').write('// Écrit par atelier/heros.py\nexport default '+json.dumps(D,separators=(',',':'))+';\n')
for f,a,ql in(('c',PC,93),('n',PN,92)): Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(f'{JEU}/img/heros-{f}.webp',quality=ql,method=4)
print(len(p),'sommets',len(ix)//3,'triangles',os.path.getsize(f'{JEU}/js/corps-heros.js')>>10,'ko'); print([(o[0],*np.round(o[2],3)) for o in OS])
