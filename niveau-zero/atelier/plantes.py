# Rochers, souches, fougères, buissons et fleurs : des modèles scannés Poly Haven (domaine public), allégés et rangés sur une seule planche.
# python atelier/plantes.py <dossier des gltf>  →  js/plantes.js, img/plantes-c.webp, img/plantes-n.webp
import sys,json,os,base64,numpy as np,bpy
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter
SRC=sys.argv[1]; ICI=os.path.dirname(os.path.abspath(__file__))+'/..'; rng=np.random.default_rng(12); V=lambda *a:np.array(a,float)
L=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---------- lecture ----------
TYP={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def rot(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def lire(nom): # chaque objet du modèle : sommets, triangles, uv, posé à l'origine
    d=f'{SRC}/{nom}'; g=json.load(open(f'{d}/{nom}.gltf')); b=open(f"{d}/{g['buffers'][0]['uri']}",'rb').read(); O=[]
    def acc(k): a=g['accessors'][k]; v=g['bufferViews'][a['bufferView']]; n=NC[a['type']]; t=TYP[a['componentType']]; return np.frombuffer(b,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    for n in g['nodes']:
        if 'mesh' not in n: continue
        for p in g['meshes'][n['mesh']]['primitives']: P=acc(p['attributes']['POSITION']).astype(float)@rot(n.get('rotation',[0,0,0,1])).T*np.array(n.get('scale',[1,1,1])); O.append((P,acc(p['indices']).reshape(-1,3).astype(int),acc(p['attributes']['TEXCOORD_0']).astype(float)))
    return O
def centrer(o,h=None): # le pied au sol, la hauteur voulue
    P,F,U=o; P=P-V((P[:,0].min()+P[:,0].max())/2,P[:,1].min(),(P[:,2].min()+P[:,2].max())/2); return (P*(h/P[:,1].max() if h else 1),F,U)
def pied(o,h=None): # une plante : la tige à l'origine
    P,F,U=o; b=P[P[:,1]<P[:,1].min()+.06*np.ptp(P[:,1])]; P=P-V(b[:,0].mean(),P[:,1].min(),b[:,2].mean()); return (P*(h/P[:,1].max() if h else 1),F,U)
def tourner(o,y=0,x=0,e=1,t=(0,0,0)): c,s=np.cos(y),np.sin(y); d,u=np.cos(x),np.sin(x); P=o[0]*e@np.array([[1,0,0],[0,d,-u],[0,u,d]]).T@np.array([[c,0,s],[0,1,0],[-s,0,c]]).T+np.array(t); return (P,o[1],o[2])
def joindre(L_): n=np.cumsum([0]+[len(o[0]) for o in L_]); return (np.concatenate([o[0] for o in L_]),np.concatenate([o[1]+k for o,k in zip(L_,n)]),np.concatenate([o[2] for o in L_]))
def morceaux(o): # sépare les feuilles : une étiquette par sommet
    P,F,U=o; _,inv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    n=inv.max()+1; G=inv[F]; e=np.concatenate([G[:,[0,1]],G[:,[1,2]]]); _,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False); return l[inv]
# ---------- allègement ----------
def alleger(o,cible):
    P,F,U=o; 
    if len(F)<=cible: return o
    k,inv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); Q=np.zeros((len(k),3)); Q[inv]=P; G=inv[F]; ok=(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2]); G=G[ok]; H=F[ok]
    _,u1=np.unique(np.sort(G,1),axis=0,return_index=True); G=G[u1]; H=H[u1]; m=bpy.data.meshes.new('m'); m.from_pydata(Q.tolist(),[],G.tolist()); uv=m.uv_layers.new(name='u'); uv.data.foreach_set('uv',U[H].ravel().astype(np.float32)); ob=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(ob)
    d=ob.modifiers.new('d','DECIMATE'); d.ratio=cible/len(G); d.use_collapse_triangulate=True; e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); n=len(e.loop_triangles); lo=np.zeros(n*3,int); e.loop_triangles.foreach_get('loops',lo); vi=np.zeros(len(e.loops),int); e.loops.foreach_get('vertex_index',vi); co=np.zeros(len(e.vertices)*3); e.vertices.foreach_get('co',co); u=np.zeros(len(e.loops)*2); e.uv_layers[0].data.foreach_get('uv',u); co=co.reshape(-1,3); u=u.reshape(-1,2)
    r=np.concatenate([co[vi[lo]],u[lo]],1); _,i,j=np.unique(np.round(r*2e4).astype(int),axis=0,return_index=True,return_inverse=True); ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(m); return (r[i,:3],j.ravel().reshape(-1,3),r[i,3:])
def eclaircir(o,part,gros): # moins de feuilles, un peu plus grandes
    P,F,U=o; l=morceaux(o); n=l.max()+1; t=np.bincount(l,minlength=n); grand=np.argsort(-np.array([np.ptp(P[l==i],axis=0).max() if t[i] else 0 for i in range(n)])) if n<4000 else np.arange(n); grand=grand if n<4000 else grand; garde=rng.random(n)<part; garde[grand[:n//25]]=True; Q=P.copy(); c=np.stack([np.bincount(l,P[:,k],n)/np.maximum(t,1) for k in range(3)],1); e=np.where(np.isin(np.arange(n),grand[:n//25]),1,gros); Q=c[l]+(P-c[l])*e[l][:,None]
    f=garde[l[F[:,0]]]; F=F[f]; k,i=np.unique(F,return_inverse=True); return (Q[k],i.reshape(-1,3),U[k])
def facettes(o,nb,seuil=.30): # chaque feuille plate devient un polygone de nb côtés qui garde sa texture ; les tiges restent telles quelles
    P,F,U=o; l=morceaux(o); lf=l[F[:,0]]; ordre=np.argsort(lf,kind='stable'); F=F[ordre]; lf=lf[ordre]; bornes=np.flatnonzero(np.r_[True,np.diff(lf)>0,True]); Rp,Rf,Ru=[],[],[]; n=0; feu=0; Gp,Gf,Gu=[],[],[]; m=0
    for a,b in zip(bornes[:-1],bornes[1:]):
        k=np.unique(F[a:b]); p,u=P[k],U[k]; ok=False
        if b-a>nb and len(k)>4:
            M=np.c_[u,np.ones(len(u))]; A,*_=np.linalg.lstsq(M,p,rcond=None); e=np.sqrt(((M@A-p)**2).sum(1).mean())/max(np.linalg.norm(p.std(0)),1e-9); ok=e<seuil
        if ok:
            c=u.mean(0); w,v_=np.linalg.eigh(np.cov((u-c).T)+1e-12*np.eye(2)); q=(u-c)@v_/np.sqrt(np.maximum(w,1e-12)); t=np.arange(nb)*2*np.pi/nb+np.pi/2; ex=np.array([np.argmax(q@V(np.cos(x),np.sin(x))) for x in t]); uu=c+(u[ex]-c)*1.12; pp=p[ex]+(np.c_[uu,np.ones(nb)]-np.c_[u[ex],np.ones(nb)])@A; Rp.append(pp); Ru.append(uu); Rf.append(np.array([[0,i,i+1] for i in range(1,nb-1)])+n); n+=nb; feu+=1
        else: k_,i=np.unique(F[a:b],return_inverse=True); Gp.append(P[k_]); Gu.append(U[k_]); Gf.append(i.reshape(-1,3)+m); m+=len(k_)
    return ((np.concatenate(Rp),np.concatenate(Rf),np.concatenate(Ru)) if feu else None),((np.concatenate(Gp),np.concatenate(Gf),np.concatenate(Gu)) if m else None),feu
def normales(P,F): w=np.round(P*2e4).astype(int); _,inv=np.unique(w,axis=0,return_inverse=True); inv=inv.ravel(); n=np.zeros((inv.max()+1,3)); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,inv[F[:,k]],fn) for k in range(3)]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); return n[inv]
# ---------- la planche ----------
W,H=4096,2048; PC=np.zeros((H,W,3),np.uint8); PN=np.zeros((H//2,W//2,3),np.uint8); CASES={}
def image(nom,mot): d=f'{SRC}/{nom}/textures'; f=[x for x in os.listdir(d) if mot in x]; return np.asarray(Image.open(f'{d}/{f[0]}').convert('RGB')) if f else None
def alpha(nom):
    for a in('alpha','opacity'):
        p=f'{SRC}/{nom}/{a}.img'
        if os.path.exists(p): return np.asarray(Image.open(p).convert('L')).astype(np.float32)/255
def ranger(nom,x,y,t,sat=1,lum=1,rvb=(1,1,1)): # normale (rg), découpe (b)
    c=image(nom,'_diff').astype(np.float32); n=image(nom,'_nor_gl'); a=alpha(nom)
    if a is not None: i=distance_transform_edt(a<.5,return_distances=False,return_indices=True); c=c[i[0],i[1]]
    g=c.mean(-1,keepdims=True); c=np.clip((g+(c-g)*sat)*lum*np.array(rvb),0,255).astype(np.uint8); PC[y:y+t,x:x+t]=np.asarray(Image.fromarray(c).resize((t,t),Image.LANCZOS)); h=t//2; q=np.asarray(Image.fromarray(n).resize((h,h),Image.LANCZOS)).copy()
    q[...,2]=255 if a is None else np.clip(np.asarray(Image.fromarray((a*255).astype(np.uint8)).resize((h,h),Image.BOX)).astype(float)*1.25,0,255); PN[y//2:y//2+h,x//2:x//2+h]=q; CASES[nom]=(x,y,t)
for k,n in enumerate(['rock_moss_set_01','rock_moss_set_02','boulder_01','namaqualand_boulder_03']): ranger(n,k*1024,0,1024)
B=['fern_02','shrub_04','anthurium_botany_01','calathea_orbifolia_01','tree_stump_01','dead_tree_trunk','flower_gazania','flower_ursinia','flower_empodium','shrub_sorrel_01','shrub_03','nettle_plant','celandine_01','weed_plant_02','dry_branches_medium_01']
TON={'dry_branches_medium_01':(.9,.62),'dead_tree_trunk':(1,.85),'flower_gazania':(1.1,1.0),'flower_ursinia':(1.1,1.0),'shrub_03':(.9,.85,(.88,1.02,.9)),'flower_empodium':(1.15,1.25),'nettle_plant':(1.1,1.2),'calathea_orbifolia_01':(1.1,1.3),'anthurium_botany_01':(1.1,1.25),'shrub_04':(1.1,.80,(.72,1.04,.62))}
for k,n in enumerate(B): ranger(n,k%8*512,1024+k//8*512,512,*TON.get(n,(1.05,1.05)))
# le roseau : une lame verte à gauche, l'épi brun à droite, peints ici
x,y,t=7*512,1536,512; vv,uu=np.mgrid[0:t,0:t]/t; f=gaussian_filter(rng.standard_normal((t,t)),(40,1.2)); f/=np.abs(f).max(); g=np.stack([.30+.22*(1-vv),.44+.10*(1-vv),.15+.05*(1-vv)],-1)*(1+.35*f[...,None])*(1-.35*np.exp(-((uu-.25)/.012)**2))[...,None]; e=np.stack([.30+0*vv,.17+0*vv,.08+0*vv],-1)*(1+.6*gaussian_filter(rng.standard_normal((t,t)),1)[...,None]*2); PC[y:y+t,x:x+t]=(np.clip(np.where((uu<.5)[...,None],g,e),0,1)*255).astype(np.uint8); PN[y//2:y//2+256,x//2:x//2+256]=(128,128,255); CASES['roseau']=(x,y,t)
# ---------- les objets du décor ----------
SORTIE={}; total=0
def poser(nom,mod,o,n0,n1,plante=0,feuilles=None):
    global total; x,y,t=CASES[mod]; lots=[]
    for k,cible in enumerate((n0,n1)):
        q=o
        if plante and nom not in('roseau','fougere0','fougere1'):
            fe,ti,nb=facettes(o,6 if k==0 else 4); ntf=(4 if k==0 else 2)*nb; pt=.80 if fe else 0; part=min(1,cible*pt/max(ntf,1)); L_=[]
            if fe: L_.append(eclaircir(fe,part,part**-.45) if part<1 else fe)
            if ti: L_.append(alleger(ti,max(24,cible-min(ntf,cible*pt))))
            q=joindre(L_); print(f'    {nom} {k} feuilles {nb} gardées {part:.2f} tiges {len(ti[1]) if ti else 0}→{len(L_[-1][1]) if ti else 0}')
        else: q=alleger(q,cible)
        P,F,U=q; ab=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1); F=F[ab>1e-9]; k_,i=np.unique(F,return_inverse=True); P,U,F=P[k_],U[k_],i.reshape(-1,3)
        N=normales(P,F); h=P[:,1].max(); r=np.linalg.norm(P[:,[0,2]],axis=1); R=np.percentile(r,96); 
        if plante: c=P-V(0,h*.25,0); c/=np.maximum(np.linalg.norm(c,axis=1,keepdims=True),1e-9); s=np.sign((N*c).sum(1,keepdims=True)); N=N*np.where(s==0,1,s)*.55+c*.45+V(0,.25,0); N/=np.linalg.norm(N,axis=1,keepdims=True)
        l=morceaux((P,F,U)); al=rng.random(l.max()+1)[l]; ao=np.clip(.30+.45*L(0,.8,P[:,1]/h)+.45*L(.15,.9,r/R),0,1) if plante else np.ones(len(P)); souple=np.clip(P[:,1]/h,0,1)**1.5*plante if plante else np.zeros(len(P)); u=np.clip(np.where((U<0)|(U>1.0001),U%1,U),.002,.998); u=(u*t+[x,y])/[W,H]; e=np.abs(P).max()
        lots.append(dict(e=float(e),p=np.round(P/e*32767).astype(np.int16),n=np.round(N*127).astype(np.int8),u=np.round(u*65535).astype(np.uint16),f=np.round(np.stack([np.clip(souple,0,1),ao,al],1)*255).astype(np.uint8),i=F.astype(np.uint16))); total+=len(F)
    b=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); SORTIE[nom]=[{k:(round(v,5) if k=='e' else b(v)) for k,v in d.items()} for d in lots]; P=lots[0]['p']/32767*lots[0]['e']; print(f'{nom:12s}',[len(d['i']) for d in lots],[len(d['p']) for d in lots],np.round(np.ptp(P,axis=0),2))
def bouquet(L_,n,ray,e=(.8,1.2),pen=.0): # plusieurs brins plantés en touffe
    r=[]; 
    for k in range(n): o=L_[k%len(L_)]; a=k*2.399+rng.uniform(-.3,.3); d=ray*np.sqrt((k+.3)/n); s=rng.uniform(*e); r.append(tourner(tourner(o,rng.uniform(0,6.28),0,s),0,0) if not pen else tourner(tourner(o,rng.uniform(0,6.28),0,s),a,pen*d/max(ray,1e-6))); r[-1]=(r[-1][0]+V(np.sin(a)*d,0,np.cos(a)*d),)+r[-1][1:]
    return joindre(r)
m1,m2=lire('rock_moss_set_01'),lire('rock_moss_set_02'); roc=lambda o,h:centrer(o,h)
for k,(o,h) in enumerate([(m1[0],1.0),(m1[3],1.15),(m1[5],.8)]): poser(f'roc{k}','rock_moss_set_01',roc(o,h),900,130)
for k,(o,h) in enumerate([(m2[3],1.0),(m2[6],.8),(m2[1],.45)]): poser(f'roc{k+3}','rock_moss_set_02',roc(o,h),800,120)
poser('roc6','boulder_01',roc(lire('boulder_01')[0],1),900,130); poser('roc7','namaqualand_boulder_03',roc(lire('namaqualand_boulder_03')[0],1),800,110)
poser('souche','tree_stump_01',centrer(lire('tree_stump_01')[0],.75),900,140); poser('tronc','dead_tree_trunk',centrer(lire('dead_tree_trunk')[0],.42),700,110); b=lire('dry_branches_medium_01'); poser('branche','dry_branches_medium_01',centrer(joindre([tourner(centrer(b[2],.36),.4),tourner(centrer(b[1],.16),1.9,0,1,(.2,0,.1))]),.40),360,70)
f=lire('fern_02'); poser('fougere0','fern_02',pied(f[0],.70),800,130,1); poser('fougere1','fern_02',joindre([pied(f[1],.62),tourner(pied(f[2],.44),1,0,1,(.55,0,.25))]),900,140,1)
s=lire('shrub_04')[0]; l=morceaux(s); P=s[0]; ordre=np.sort(P[:,0]); trous=[(ordre[i]+ordre[i+1])/2 for i in np.argsort(-np.diff(ordre))[:3]]; ga=np.digitize(P[:,0],sorted(trous)); brins=[]
for k in range(4): F=s[1][ga[s[1][:,0]]==k]; i,j=np.unique(F,return_inverse=True); brins.append(pied((P[i],j.reshape(-1,3),s[2][i])))
brins=[(b[0]*5.2,)+b[1:] for b in brins if len(b[1])>1000]; print('brins',[(len(b[1]),np.round(np.ptp(b[0],axis=0),2)) for b in brins]); poser('buisson0','shrub_04',bouquet(brins,8,.34,(.75,1.1),.75),2000,300,1,(.42,.10)); poser('buisson1','shrub_04',bouquet(brins[::-1],5,.22,(.6,.95),.6),1400,220,1,(.45,.12))
a=lire('anthurium_botany_01'); c=lire('calathea_orbifolia_01'); poser('feuillage0','anthurium_botany_01',pied(a[1],.80),800,110,1); poser('feuillage1','calathea_orbifolia_01',bouquet([pied(c[0],.75),pied(c[1],.55)],3,.30),900,130,1)
z=lire('flower_gazania'); poser('fleur0','flower_gazania',bouquet([pied(z[4],.34),pied(z[7],.26),pied(z[5],.32)],4,.34),1100,190,1,(1,.22))
z=lire('flower_ursinia'); poser('fleur1','flower_ursinia',bouquet([pied(z[0],.34),pied(z[1],.30)],3,.24),1200,160,1,(.45,.14))
z=lire('flower_empodium'); poser('fleur2','flower_empodium',bouquet([pied(z[0],.42),pied(z[1],.36),pied(z[2],.34)],7,.40),1200,190,1,(1,.25))
z=lire('shrub_sorrel_01'); poser('trefle','shrub_sorrel_01',bouquet([pied(q,.22) for q in(z[4],z[1],z[0],z[5],z[2])],14,.46),1000,180,1,(1,.25))
z=lire('shrub_03'); poser('epis','shrub_03',bouquet([pied(z[0],.95),pied(z[1],.85),pied(z[2],.75)],6,.30,(.75,1.15),.25),1200,180,1,(.6,.2))
z=lire('nettle_plant'); poser('ortie','nettle_plant',bouquet([pied(z[4],.80),pied(z[5],.70),pied(z[0],.52)],6,.30,(.8,1.15),.15),1200,180,1,(.6,.22))
z=lire('celandine_01'); poser('rosette','celandine_01',bouquet([pied(z[0],.26),pied(z[1],.20),pied(z[4],.18)],6,.40),900,150,1,(1,.25)); z=lire('weed_plant_02'); poser('herbette','weed_plant_02',bouquet([pied(z[0],.13),pied(z[1],.13)],5,.42),700,120,1)
def roseau(): # touffe de joncs, trois épis
    G=[]
    for k in range(30):
        a,d,h=rng.uniform(0,6.28),.42*np.sqrt(rng.random()),rng.uniform(1.1,2.0); ep=k<4; h=h if not ep else rng.uniform(1.9,2.3); w=.016 if not ep else .006; pl=rng.uniform(.05,.34)*(0.3 if ep else 1); n=4; P=[];U=[];F=[]
        for i in range(n+1): t_=i/n; q=V(np.cos(a)*(d+pl*t_*t_*h),h*t_*(1-.12*pl*t_),np.sin(a)*(d+pl*t_*t_*h)); la=w*(1-t_**2.5*(0 if ep else 1)); P+=[q+V(-np.sin(a),0,np.cos(a))*la,q-V(-np.sin(a),0,np.cos(a))*la]; U+=[[.1,1-t_],[.4,1-t_]]
        for i in range(n): F+=[[2*i,2*i+1,2*i+2],[2*i+1,2*i+3,2*i+2]]
        G.append((np.array(P),np.array(F),np.array(U)))
        if ep:
            q=V(np.cos(a)*(d+pl*h*.86),h*.86,np.sin(a)*(d+pl*h*.86)); P=[];U=[];F=[]
            for j,(yy,rr) in enumerate([(-.12,.004),(-.10,.024),(.08,.024),(.11,.004)]): P+=[q+V(np.cos(b)*rr,yy,np.sin(b)*rr) for b in np.arange(5)*1.2566]; U+=[[.55+.08*b,j/3] for b in range(5)]
            for j in range(3): F+=[x_ for b in range(5) for x_ in([j*5+b,(j+1)*5+b,j*5+(b+1)%5],[j*5+(b+1)%5,(j+1)*5+b,(j+1)*5+(b+1)%5])]
            G.append((np.array(P),np.array(F),np.array(U)))
    return joindre(G)
CASES['roseau']=(7*512,1536,512); poser('roseau','roseau',roseau(),600,110,1,(1,.5))
Image.fromarray(PC).save(f'{ICI}/img/plantes-c.webp',quality=80,method=6); Image.fromarray(PN).save(f'{ICI}/img/plantes-n.webp',quality=82,method=6)
open(f'{ICI}/js/plantes.js','w').write('// Fabriqué par atelier/plantes.py (scans Poly Haven, domaine public) : ne pas modifier à la main.\nexport default '+json.dumps(SORTIE,separators=(',',':'))+';\n'); print(total,'triangles',os.path.getsize(f'{ICI}/js/plantes.js')>>10,'ko',os.path.getsize(f'{ICI}/img/plantes-c.webp')>>10,os.path.getsize(f'{ICI}/img/plantes-n.webp')>>10)
