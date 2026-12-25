# Les autres corps jouables : même squelette, mêmes gestes et même matière que le héros, à partir d'autres modèles VRoid (modification, partage et usage libres, crédit facultatif).
# python combattants.py <nom> <model.vrm> [chaussures.vrm] ; écrit js/corps-<nom>.js, img/<nom>-c.webp, img/<nom>-n.webp
#   nael : garçon, base « guy » du paquet npm @thewulf7/openclaw-avatarcam   aube : AvatarSample_A   nyx : AvatarSample_B (paquets npm @v-idol/vidol-agent-sample-a et -b)
import sys,os,json; import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter; from scipy.spatial import cKDTree
ICI=os.path.dirname(os.path.abspath(__file__)); JEU=os.path.dirname(ICI); NOM_=sys.argv[1]; T_=open(ICI+'/heros.py').read(); debut=T_[:T_.index("ACC=np.array(")]
def atelier(vrm): n={'__file__':ICI+'/heros.py','__name__':'x'}; av=sys.argv; sys.argv=['x',vrm]; exec(debut,n); sys.argv=av; n['visible']=None; i=T_.index('def visible('); exec(T_[i:T_.index('# ---------- le long manteau')],n); return n
A=atelier(sys.argv[2]); globals().update({k:v for k,v in A.items() if k!="V" and not k.startswith('__')}); V=lambda *a:np.array(a,np.float64)
CONF={'nael':dict(h=1.80,mul={'Tops':1.9}),'aube':dict(h=1.67,mul={}),'nyx':dict(h=1.70,mul={}),
 # les corps du mode Combattants (CC0, page « VRoid Studio CC0 models » d'OpenGameArt) : ils n'ont que leur corps ou que leur coiffure à prêter
 'robe':dict(h=1.66),'pull':dict(h=1.66),'soiree':dict(h=1.70),'dame':dict(h=1.72),'poupee':dict(h=1.62),'gilet':dict(h=1.66),'cravate':dict(h=1.78),'ample':dict(h=1.64),'libre':dict(h=1.80),'veste':dict(h=1.80),'ruban':dict(h=1.67)}[NOM_]; CONF.setdefault('mul',{})
VM={m['name']:m for m in VR['materialProperties']}; cle=lambda m:m.split('_')[3]
def tex(m,k='_MainTex'):
    i=VM[m]['textureProperties'].get(k); return None if i is None else img(J['textures'][i]['source'] if 'textures' in J else i).copy()
def teinte(m):
    c=tex(m); q=np.array(VM[m]['vectorProperties']['_Color'][:3],np.float32); c[...,:3]=np.clip(c[...,:3]*q*CONF['mul'].get(cle(m),1),0,1); return c
nrm=lambda m:(lambda n:None if n is None or n.shape[0]<64 else n[...,:2])(tex(m,'_BumpMap'))
CH=[m for m in MAT if 'HAIR' in m]; par={cle(m):m for m in MAT if 'HAIR' not in m}
cheveu=lambda c:1-.5*((c[...,:3].max(-1)<.38)&(c[...,0]>c[...,2]*1.05)).astype(np.float32)[...,None]
vis=teinte(par['Face']); mv=cheveu(vis); yy,xx=np.mgrid[0:vis.shape[0],0:vis.shape[1]]/vis.shape[0]; mv[(yy>.42)&(np.abs(xx-.5)<.44)]=1; un=lambda c:np.ones(c.shape[:2]+(1,),np.float32)
peau=teinte(par['Body']); par.setdefault('Tops',par.get('Onepice')); tops=teinte(par['Tops']); bas=teinte(par['Bottoms']) if 'Bottoms' in par else None
if NOM_=='nyx': # pas de dessin sur le haut : un tissu uni, prêt à être reteint
    k=tops[...,:3]; s=(k.max(-1)-k.min(-1))>.25; from scipy.ndimage import distance_transform_edt,binary_dilation; s=binary_dilation(s,iterations=3); ij=distance_transform_edt(s,return_distances=False,return_indices=True); k[s]=k[ij[0],ij[1]][s]
ranger('Tops',tops,0,0,1936,1236,n=relief(tops)); 'Bottoms' in par and ranger('Bottoms',bas,1940,0,1000,892,n=relief(bas)); ranger('Face',vis,1940,896,1024,1024,n=nrm(par['Face']),b=mv); ranger('Body',peau,0,1240,800,800,n=nrm(par['Body']),b=un(peau))
for i,m in enumerate(CH):
    c=teinte(m); n_=nrm(m); g=c[...,:3].mean(-1,keepdims=True); x,y,w,h=(3588,0,500,1024) if i==max(range(len(CH)),key=lambda q:sum(J['accessors'][p['indices']]['count'] for z in J['meshes'] for p in z['primitives'] if MAT[p['material']]==CH[q])) else (804+284*(i%4),1240+400*(i//4),280,396); ranger(m,c,x,y,w,h,n=n_,b=un(c)*.35)
iris=tex(par['EyeIris']); g=iris[...,:3].max(-1,keepdims=True); iris[...,:3]=np.clip(g**1.15*np.array([.50,.70,1.05]),0,1)
for nom,c,r in(('EyeIris',iris,(2968,1260,760,380)),('EyeWhite',teinte(par['EyeWhite']),(2968,1644,380,190)),('FaceBrow',teinte(par['FaceBrow']),(3352,1644,740,185)),('FaceEyelash',teinte(par['FaceEyelash']),(3584,1028,508,127)),('EyeHighlight',teinte(par['EyeHighlight']),(3732,1260,360,180)),('FaceMouth',teinte(par['FaceMouth']),(3732,1444,196,196)),('FaceEyeline',teinte(par['FaceEyeline']),(2968,1840,824,206))): ranger(nom,c,*r)
SO=[]; ME=[]
def ajoute(nom,P,No,Uv,F,G,mat,S=None,cl=None,ef=None): SO.append((P,No,Uv,G,np.full(len(P),mat),np.zeros(len(P)) if S is None else S,np.zeros((len(P),3)) if cl is None else cl,np.zeros((len(P),3)) if ef is None else ef)); ME.append(F); print(f'  {nom:26s}{len(P):6d} sommets {len(F):6d} triangles')
def net(F,*A): k,i=np.unique(F,return_inverse=True); return i.reshape(-1,3),[a[k] for a in A]
P,P1,N1,U,G,S_,ex,F_=maillage(0); cl=ex['Blink']; ef=ex['Angry']*.75+ex['A']*.22; ce=j('head')+V(0,.085,.012)
for m,F in F_.items():
    nom=cle(m)
    if nom=='EyeExtra': continue
    mat={'Face':1,'EyeWhite':2,'EyeIris':3,'EyeHighlight':4,'FaceBrow':5,'FaceEyelash':6,'FaceEyeline':6,'FaceMouth':7}[nom]; f,(p,n_,q,g,c,e)=net(F,P1,N1,U,G,cl,ef)
    if nom=='Face': e_=(p-ce)/V(.085,.125,.105); e_/=np.linalg.norm(e_,axis=1,keepdims=True); w=(L(-.02,.05,p[:,2])*.62)[:,None]; n_=n_*(1-w)+e_*w
    ajoute(nom,p,n_/np.maximum(np.linalg.norm(n_,axis=1,keepdims=True),1e-9),uvs(nom,q),f,g,mat,None,c,e)
P,P1,N1,U,G,S_,_,F_=maillage(1); HAB={}
for m,F in F_.items():
    nom=cle(m)
    if nom=='Onepice': nom='Tops'
    if nom=='Accessory' and 'Accessory' not in HAB: acc_=tex(m); ranger('Accessory',teinte(m),2944,644,396,250,n=relief(teinte(m),.8,1.5))
    if nom in('Tops','Bottoms','Shoes','Accessory'): HAB[nom]=visible(F,U,{'Tops':tops,'Bottoms':bas}.get(nom,tex(m)))
xh,yh=np.abs(j('leftUpperLeg')[0]),j('hips')[1]; yk=j('leftLowerLeg')[1]
if NOM_=='nyx': # la jupe suit les cuisses et se balance derrière, comme le pan d'un manteau
    vt=np.unique(HAB['Bottoms']); p=P1[vt]; y0,y1=p[:,1].max(),p[:,1].min(); k=L(y0-.05,y1,p[:,1])*.80; d=np.clip(.5+p[:,0]/.10,0,1); ar=np.clip(-p[:,2]/.12,0,1)*.45*k; g=np.zeros((len(vt),len(OS)),np.float32); g[:,0]=1-k; g[:,ID['cuisseG']]=(k-ar)*d; g[:,ID['cuisseD']]=(k-ar)*(1-d); g[:,ID['cape1']]=ar*.6; g[:,ID['cape2']]=ar*.4; G[vt]=g; P1[vt]=P1[vt]*1
JU={'robe':'Tops','soiree':'Tops','dame':'Tops','poupee':'Tops','pull':'Tops','ample':'Tops','gilet':'Bottoms','ruban':'Bottoms'}.get(NOM_)
if JU in HAB: # même chose pour les robes et les jupes : tout ce qui pend sous les hanches suit les cuisses
    vt=np.unique(HAB[JU]); bras_=G[:,[i for i,o in enumerate(OS) if o[0][:4] in('bras','avan','main','doig','bout','pouc','pinc')]].sum(1); vt=vt[(P1[vt,1]<yh-.01)&(bras_[vt]<.3)]
    if len(vt): p=P1[vt]; y0,y1=yh-.01,p[:,1].min(); k=L(y0-.02,min(y1,y0-.18),p[:,1])*.82; d=np.clip(.5+p[:,0]/.10,0,1); ar=np.clip(-p[:,2]/.12,0,1)*.40*k; g=np.zeros((len(vt),len(OS)),np.float32); g[:,0]=1-k; g[:,ID['cuisseG']]=(k-ar)*d; g[:,ID['cuisseD']]=(k-ar)*(1-d); g[:,ID['cape1']]=ar*.6; g[:,ID['cape2']]=ar*.4; G[vt]=g
hab=np.concatenate(list(HAB.values())); ct=np.concatenate([P1[np.unique(hab)],P1[hab].mean(1),(P1[hab[:,0]]+P1[hab[:,1]])/2,(P1[hab[:,1]]+P1[hab[:,2]])/2,(P1[hab[:,2]]+P1[hab[:,0]])/2]); arb=cKDTree(ct)
F=F_[par['Body']]; F=visible(F,U,tex(par['Body'])); c=P1[F].mean(1); n_=N1[F].mean(1); n_/=np.linalg.norm(n_,axis=1,keepdims=True); cache=np.zeros(len(F),bool)
for i,l in enumerate(arb.query_ball_point(c+n_*.018,.034)): 
    if l: d=(ct[l]-c[i])@n_[i]; cache[i]=(d>.001).sum()>=3
v=np.unique(F[~cache]); garde=cache&(np.isin(F,v).sum(1)>0); F=F[~cache|garde] # une rangée de marge
if len(sys.argv)>3: F=F[P1[F].mean(1)[:,1]>.085]
f,(p,n_,q,g)=net(F,P1,N1,U,G); 
if len(sys.argv)<=3 and 'Shoes' not in HAB: pass
ajoute('Body',p-n_*.0015*(np.abs(p[:,:1])<.25),n_,uvs('Body',q),f,g,1)
for nom,F in HAB.items():
    if nom=='Shoes': ranger('Shoes',teinte(par['Shoes']),2944,0,640,640,n=relief(teinte(par['Shoes']),.8,1.5))
    f,(p,q,g)=net(F,P1,U,G); p,f,(q,g)=arrondir(p,None,f,[q,g],.75 if nom!='Shoes' else .5); ajoute(nom,p,normales(p,f),uvs(nom,q),f,g,{'Tops':8,'Bottoms':8,'Shoes':9,'Accessory':8}[nom])
if len(sys.argv)>3: # il était pieds nus : les baskets du héros, à sa pointure
    B_=atelier(sys.argv[3]); m='M00_007_01_Shoes_01_CLOTH'; sh=B_['img'](B_['TX'][B_['MAT'].index(m)]); ranger('Shoes',sh,2944,0,640,640,n=relief(sh,.8,1.5)); _,p1,_,u_,g_,_,_,f_=B_['maillage'](1); f,(p,q,g)=net(f_[m],p1,u_,g_); s=p[:,0]>0
    for l,k in(('left',s),('right',~s)): p[k]+=(j(l+'Foot')-B_['j'](l+'Foot'))
    p,f,(q,g)=arrondir(p,None,f,[q,g],.5); ajoute('Shoes',p,normales(p,f),uvs('Shoes',q),f,g,9)
DOS=[(m,F,P1,N1,U,G,S_) for m,F in F_.items() if 'HAIR' in m]; yc=j('neck')[1]
if len(J['meshes'])>2: P,P1,N1,U,G,S_,_,F_=maillage(2)
else: F_={}
for m,F,P1,N1,U,G,S_ in DOS+[(m,F,P1,N1,U,G,S_) for m,F in F_.items()]:
    f,(p,n_,q,g,s)=net(F,P1,N1,U,G,S_); s=np.clip(s/2,0,1)*L(ce[1]+.02,ce[1]-.12,p[:,1]); lon=L(yc-.02,yc-.30,p[:,1]); g=np.zeros_like(g); g[:,ID['tete']]=1-lon*.85; g[:,ID['buste']]=lon*.85; s=np.maximum(s,lon*.75)
    e_=p-ce; e_/=np.linalg.norm(e_,axis=1,keepdims=True); k=(1-lon)[:,None]; n_=n_*.7+e_*.45*k; n_/=np.linalg.norm(n_,axis=1,keepdims=True); p=p+e_*.006*k; p[:,2]-=.02*lon; ajoute(m,p,n_,uvs(m,q),f,g,10,s)
ba=np.cumsum([0]+[len(s[0]) for s in SO]); ix=np.concatenate([f+b for f,b in zip(ME,ba)]).ravel(); p,n_,q,g,m,s,c,e=[np.concatenate(x) for x in zip(*SO)]; assert len(p)<65536,len(p)
k=CONF['h']/(p[:,1].max()-p[:,1].min()); bas_=p[:,1].min(); p=(p-[0,bas_,0])*k; c=c*k; e=e*k; OS=[(a,b,(np.asarray(x)-[0,bas_,0])*k) for a,b,x in OS]; print('échelle',round(k,3),'taille',p.min(0).round(3),p.max(0).round(3))
o=np.argsort(-g,1)[:,:4]; w=np.take_along_axis(g,o,1); w/=w.sum(1,keepdims=True); w=np.where(w<.03,0,w); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1); h=float(np.abs(p).max()); ed=max(float(np.abs(c).max()),float(np.abs(e).max()))
i=T_.index('\nAX={}'); exec(T_[i:T_.index('\nD={',i)])
# de quoi reteindre : clarté moyenne du manteau, du clair, du bas, des chaussures (au carré, comme dans le jeu)
def lum(nom): x,y,w_,h_,_=CASES[nom]; z=(PC[y:y+h_,x:x+w_]**2).mean(-1); a=PN[y//2:(y+h_)//2,x//2:(x+w_)//2,2]; return z
l=lum('Tops'); cl_=l[l>.22]; so=l[(l<=.22)&(l>.0008)]; B__='Bottoms' if 'Bottoms' in par else 'Tops'; ref=[float(np.median(so)) if len(so)>l.size*.04 else float(np.median(l)),float(np.median(cl_)) if len(cl_)>l.size*.03 else .5,float(np.median(lum(B__)[lum(B__)>.0008])),float(np.median(lum('Shoes')[lum('Shoes')>.0008])) if 'Shoes' in CASES else .05]; print('clartés',np.round(ref,4))
D={'e':round(h,5),'h':1.85,'ax':AX,'ed':round(ed,5),'ref':[round(x,5) for x in ref],'p':b64(np.round(p/h*32767).astype('<i2')),'n':b64(np.round(n_*127).astype('i1')),'u':b64(np.round(q*65535).astype('<u2')),'b':b64(o.astype('u1')),'w':b64(w8.astype('u1')),'m':b64(np.stack([m,np.round(s*255),0*m,0*m],1).astype('u1')),'c':b64(np.round(c/ed*127).astype('i1')),'f':b64(np.round(e/ed*127).astype('i1')),'i':b64(ix.astype('<u2')),'os':[[a,ID[b] if b else -1,*[round(float(x),4) for x in c_]] for a,b,c_ in OS]}
open(f'{JEU}/js/corps-perso-{NOM_}.js','w').write('// Écrit par atelier/combattants.py\nexport default '+json.dumps(D,separators=(',',':'))+';\n')
for f,a,ql,t in(('c',PC,90,(2048,1024)),('n',PN,88,(1024,512))): Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).resize(t,Image.LANCZOS).save(f'{JEU}/img/perso-{NOM_}-{f}.webp',quality=ql,method=4)
print(NOM_,len(p),'sommets',len(ix)//3,'triangles',os.path.getsize(f'{JEU}/js/corps-perso-{NOM_}.js')>>10,'ko')
