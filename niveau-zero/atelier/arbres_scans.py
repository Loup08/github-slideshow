# Arbres : troncs et branches scannés (Poly Haven, domaine public) allégés, feuillage en vrais rameaux photographiés, replacé là où poussent les vraies feuilles.
# python arbres_scans.py <gltf> <rameaux> <anciennes planches et arbres> [une seule variante → json]
import sys; SRC,RAMX,VIEUX=sys.argv[1:4]; SEUL=sys.argv[4] if len(sys.argv)>4 else None; sys.argv=['x',SRC]
import os,base64,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from scans import *
from PIL import Image; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt,gaussian_filter; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
ICI=os.path.dirname(os.path.abspath(__file__))+'/..'; rng=np.random.default_rng(5); nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
# cases de la planche (moitié basse 2048×1024) : colonne, ligne
CASE={'ile1':(0,2),'ile0':(1,2),'petit1':(2,2),'petit0':(3,2),'sapin0':(0,3),'sapin1':(1,3),'jac':(2,3),'fleur0':(0,0),'fleur1':(1,0)}
def uvc(c,a,b): x,y=CASE[c]; m=.012; return ((x+m+a*(1-2*m))/4,(y+m+(1-b)*(1-2*m))/4)
def planche():
    C=np.zeros((2048,2048,3),np.uint8); N=np.zeros((2048,2048,3),np.uint8); N[...]=(128,128,0); C[:1024]=np.asarray(Image.open(VIEUX+'/ram0-c.webp').convert('RGB').resize((2048,1024))); n0=Image.open(VIEUX+'/ram0-n.webp').convert('RGB').resize((2048,1024)); N[:1024]=np.asarray(n0)
    def case(nom,c,n,ton=(1,1,1),plein=0.):
        x,y=CASE[nom]; a=np.asarray(c).astype(float); al=a[...,3]/255; rgb=a[...,:3]/np.maximum(al[...,None],.02) if False else a[...,:3]; i=distance_transform_edt(al<.6,return_distances=False,return_indices=True); rgb=rgb[i[0],i[1]]; g=rgb.mean(-1,keepdims=True); rgb=np.clip(rgb*np.array(ton),0,255); q=np.asarray(n).astype(float)[...,:3]; nx,ny,nzv=[q[...,k]/127.5-1 for k in range(3)]; s=np.where(nzv<0,-1,1); C[y*512:y*512+512,x*512:x*512+512]=rgb.astype(np.uint8); d=distance_transform_edt(al>.5)-distance_transform_edt(al<=.5); cou=np.clip(np.where(al>.5,.62+d*.12,al*.8),0,1); cou=np.maximum(cou,np.clip(gaussian_filter(al,2.2)*plein,0,1)) # découpe douce
        N[y*512:y*512+512,x*512:x*512+512]=(np.stack([(nx*s)*.8*.5+.5,(ny*s)*.8*.5+.5,cou],-1)*255).clip(0,255).astype(np.uint8)
    im=lambda n:(Image.open(f'{RAMX}/{n}_c.png').convert('RGBA'),Image.open(f'{RAMX}/{n}_n.png').convert('RGBA'))
    case('ile1',*im('island_tree_01_1'),(1.0,1.42,1.5),.7); case('ile0',*im('island_tree_01_0'),(1.0,1.42,1.5),.9); case('petit1',*im('tree_small_02_1'),(.95,1.12,1.0),.7); case('petit0',*im('tree_small_02_0'),(.95,1.12,1.0),.7)
    for k,nom in enumerate(('sapin0','sapin1')):
        R=[]
        for q in im('fir_sapling_medium_1'):
            b=Image.new('RGBA',(512,512),(0,0,0,0)); src=q if k==0 else q.transpose(Image.FLIP_LEFT_RIGHT)
            r_=np.random.default_rng(3+k); src=src.crop(src.getbbox()); y=505.; cote=1
            while y>95: # la branche : un axe, des ramilles de chaque côté, plus courtes vers le bout
                t_=(505-y)/505; L0=250*(1-t_)**.75+55; e=L0*r_.uniform(.86,1.1)/src.height; z=src.resize((max(8,int(src.width*e*1.05)),int(src.height*e))); t=Image.new('RGBA',(1024,1024),(0,0,0,0)); t.paste(z,(512-z.width//2,512-z.height),z); t=t.rotate(-cote*r_.uniform(48,60)*(1-t_*.35),center=(512,512),resample=Image.BICUBIC); q_=t.crop((512-256,512-int(y),512+256,512-int(y)+512)); b.alpha_composite(q_); cote=-cote; y-=36*(1-t_*.45)
            z=src.resize((int(src.width*.32),int(src.height*.32))); b.alpha_composite(z,(256-z.width//2,8))
            R.append(b)
        case(nom,*R,(.60,.80,.78),.7)
    Image.fromarray(C).save(f'{ICI}/img/ram-c.webp',quality=84,method=6); Image.fromarray(N).save(f'{ICI}/img/ram-n.webp',quality=86,method=6)
def compos(P,F): _,inv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); n=inv.max()+1; G=inv[F]; e=np.concatenate([G[:,[0,1]],G[:,[1,2]]]); _,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False); return l[inv]
def orienter(o): # chaque face existe deux fois, à l'endroit puis à l'envers : on ne garde que l'endroit
    P,F,U=o[:3]; _,inv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True); G=np.sort(inv.ravel()[F],1); ok=(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2]); F=F[ok]; _,u=np.unique(G[ok],axis=0,return_index=True); F=F[np.sort(u)]; print('  peau',len(F)); return P,F,U
def enraciner(t,y0,h): # un tronc très allégé perd son pied : on ramène ses points les plus bas jusque dans la terre
    P=t[0].copy(); b=P[:,1].min(); m=P[:,1]<b+.05*h; P[m,1]=np.minimum(P[m,1],y0-.004*h); return (P,)+tuple(t[1:])
def reduire(o,nb): # branchages emmêlés que Blender refuse d'alléger : meshoptimizer (dossier donné par la variable MESHOPT)
    import subprocess,tempfile; P,F,U=o[:3]
    if len(F)<=nb: return P,F,U
    k,ix,inv=np.unique(np.round(P*2e4).astype(int),axis=0,return_index=True,return_inverse=True); Q=P[ix].astype('<f4'); G=inv.ravel()[F].astype('<u4'); d=tempfile.mkdtemp(); Q.tofile(d+'/p'); G.tofile(d+'/i'); js="import fs from 'fs';const {MeshoptSimplifier:M}=await import(process.argv[1]+'/node_modules/meshoptimizer/meshopt_simplifier.js');await M.ready;const r=n=>new Uint8Array(fs.readFileSync(process.argv[2]+n)).buffer,p=new Float32Array(r('/p')),i=new Uint32Array(r('/i'));fs.writeFileSync(process.argv[2]+'/o',M.simplify(i,p,3,process.argv[3]*3,1,['Prune'])[0])"
    subprocess.run(['node','--input-type=module','-e',js,os.path.abspath(os.environ['MESHOPT']),d,str(nb)],check=True); H=np.fromfile(d+'/o','<u4').reshape(-1,3).astype(int); v,j=np.unique(H,return_inverse=True); print('  branches',len(F),'->',len(H)); return Q[v].astype(float),j.reshape(-1,3),np.zeros((len(v),2))
def garder(o,nb): # les plus grands morceaux de branche
    P,F,U=o[:3]; l=compos(P,F); n=l.max()+1; mi=np.full((n,3),1e9); ma=-mi; [np.minimum.at(mi[:,k],l,P[:,k]) for k in range(3)]; [np.maximum.at(ma[:,k],l,P[:,k]) for k in range(3)]; t=np.linalg.norm(ma-mi,axis=1); q=np.argsort(-t)[:nb]; G=F[np.isin(l[F[:,0]],q)]; k,i=np.unique(G,return_inverse=True); return P[k],i.reshape(-1,3),U[k]
def amas(X,K,it=9): # regroupe les feuilles
    c=X[rng.choice(len(X),K,replace=False)]
    for _ in range(it): d,i=cKDTree(c).query(X); n=np.bincount(i,minlength=K); c=np.where(n[:,None]>0,np.stack([np.bincount(i,X[:,k],K) for k in range(3)],1)/np.maximum(n,1)[:,None],c)
    d,i=cKDTree(c).query(X); r=np.sqrt(np.bincount(i,d*d,K)/np.maximum(n,1)); return c,r,n
def sapin(T,X,ori,e,H,cases,k):
    r_=np.random.default_rng(11); PT=(T[0]-ori)*e; NS=(9,6,4)[k]; NH=(9,5,2)[k]; ys=np.linspace(0,.985*H,NH+1); ax=[]
    for y in ys: m=np.abs(PT[:,1]-y)<.05*H; m&=np.linalg.norm(PT[:,[0,2]],axis=1)<.12*H; q=PT[m]; ax.append(np.median(q[:,[0,2]],axis=0) if len(q)>8 else ax[-1] if ax else np.zeros(2))
    ax=np.array(ax); ax[0]=0; ray=lambda y:H*(.0215*(1-y/H)**.9+.0016+.012*np.exp(-y/(.02*H))); cen=lambda y:V(np.interp(y,ys,ax[:,0]),y,np.interp(y,ys,ax[:,1])); P=[];N=[];U=[];A=[];F=[]; v=0
    for i,y in enumerate(ys):
        for j in range(NS): a=j/NS*2*np.pi; d=V(np.sin(a),0,np.cos(a)); P.append(cen(y)+d*ray(y)*(1+.18*np.sin(a*3+1)*np.exp(-y/(.03*H)))-V(0,.25 if i==0 else 0,0)); N.append(d); U.append((-100,-100)); A.append((0,.55 if y>.12*H else .9,.5))
    for i in range(NH):
        for j in range(NS): a,b=i*NS+j,i*NS+(j+1)%NS; F+=[[a,b,a+NS],[b,b+NS,a+NS]]
    v=len(P); R=np.linalg.norm(X[:,[0,2]],axis=1); hs=np.linspace(0,H,15); prof=np.array([np.percentile(R[np.abs(X[:,1]-h)<H/14],94) if (np.abs(X[:,1]-h)<H/14).sum()>40 else 0 for h in hs]); y0=np.percentile(X[:,1],1.5); nb,seg=((150,3),(66,2),(24,1))[k]; g=2.399963
    for i in range(nb): # les branches montent en spirale, longues en bas, courtes en haut
        t=(i+.5)/nb; y=y0+(H*.965-y0)*(t**.92); L_=max(.34,np.interp(y,hs,prof)*(1.12 if k<2 else 1.2))*r_.uniform(.80,1.12); a=i*g+r_.uniform(-.25,.25); d=V(np.sin(a),0,np.cos(a)); s_=V(d[2],0,-d[0]); mo=.10+.55*t**2.2; tomb=.34*(1-t)**.6; W=L_*(.37 if k==0 else .50 if k==1 else .72); ca=cases[i%2]; al=r_.random(); mi=r_.random()<.5
        def rang(z,la,plat): # z : 0 au tronc, 1 au bout
            c=cen(y)+d*(L_*z)+V(0,L_*(mo*z-tomb*z*z*1.25+.10*z**4),0); return c
        for quel in ((0,1) if k==0 else (0,)): # la nappe, et un voile dressé qui donne de l'épaisseur
            for j in range(seg+1):
                z=j/seg; c=rang(z,0,0)
                for q in(-1,1):
                    if quel==0: p=c+s_*q*W-V(0,W*.22,0)*(1); nn=nz(V(0,.75,0)+d*(.25+.5*z)+s_*q*.45)
                    else: p=c+V(0,1,0)*q*W*.36+s_*q*W*.22; nn=nz(V(0,.45,0)+d*.6+s_*.2)
                    if quel==0: p=p+V(0,W*.22*(1-abs(q)),0)
                    P.append(p); N.append(nn); U.append(uvc(ca,(q*.5+.5) if mi else .5-q*.5,z)); A.append((.25+.75*z*min(1,L_),(.34+.66*z**.8)*(.78+.22*t),al))
            for j in range(seg): a_=v+2*j; F+=[[a_,a_+1,a_+3],[a_,a_+3,a_+2]]
            v+=2*(seg+1)
    for j in range(2 if k<2 else 1): # la flèche
        a=j*1.57+.4; s_=V(np.sin(a),0,np.cos(a)); h=.12*H; c=cen(H*.90)
        for bb in(0,1):
            for q in(-1,1): P.append(c+s_*q*h*.36+V(0,h*bb,0)); N.append(nz(V(0,.6,0)+s_*q*.5)); U.append(uvc(cases[0],q*.5+.5,bb)); A.append((.5+.5*bb,.95,.5))
        F+=[[v,v+1,v+3],[v,v+3,v+2]]; v+=4
    return emballer(*(np.array(q) for q in(P,F,N,U,A)))
def emballer(P,F,N,U,A): m=float(np.abs(P).max()); b=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); print('    ',len(F),'triangles'); return dict(e=m,p=b(np.round(P/m*32767).astype('<i2')),n=b(np.round(N*127).astype(np.int8)),u=b(U.astype('<f4')),f=b(np.round(np.clip(A,0,1)*255).astype(np.uint8)),i=b(F.astype('<u2')))
VAR={ # essence : (modèle, objet, hauteur voulue, cases, amas proche/moyen/loin, taille, sapin)
 'cerisier':[('jacaranda_tree',0,10.2,('fleur0','fleur1'),(560,105,26),1.0),('island_tree_02',0,8.6,('fleur0','fleur1'),(480,95,24),1.0),('tree_small_02',0,10.0,('fleur0','fleur1'),(460,95,22),1.05)],
 'pin':[('fir_sapling_medium',0,14.5,('sapin0','sapin1'),(520,95,30),1.0),('fir_sapling_medium',1,12.5,('sapin0','sapin1'),(460,130,28),1.0),('fir_sapling_medium',2,10.5,('sapin0','sapin1'),(460,130,26),1.0)],
 'feuillu':[('island_tree_01',0,12.5,('ile1','ile0'),(600,110,28),1.0),('tree_small_02',0,12.0,('petit1','petit0'),(560,105,26),1.05),('jacaranda_tree',0,12.0,('petit1','petit0'),(620,110,28),1.0),('island_tree_02',0,9.5,('ile1','ile0'),(520,100,26),1.0)]}
def arbre(mod,ob,H,cases,KS,gr):
    O=lire(SRC,mod); pin='fir' in mod
    if pin: a='abc'[ob]; O=[o for o in O if f'_{a}_LOD' in o[4] and 'dead' not in o[3]]
    fe=[o for o in O if 'leaves' in o[3] or 'twigs' in o[3]][0]; bois=[o for o in O if o is not fe]; tronc=[o for o in bois if 'branches' not in o[3]] or bois; br=[o for o in bois if not any(o is q for q in tronc)]
    T=joindre([o[:3] for o in tronc]); T=garder(orienter(T),1) if 'jac' in mod else T; y0=T[0][:,1].min(); pied=T[0][T[0][:,1]<y0+.05*np.ptp(T[0][:,1])]; ori=V(np.median(pied[:,0]),y0+(.03 if not pin else 0),np.median(pied[:,2])); haut=max(fe[0][:,1].max(),T[0][:,1].max())-y0; e=H/haut
    X=fe[0][fe[1][:,0]]; X=(X[rng.choice(len(X),min(len(X),45000),replace=False)]-ori)*e; ce=V(np.median(X[:,0]),np.percentile(X[:,1],38),np.median(X[:,2])); az=np.arctan2(X[:,0]-ce[0],X[:,2]-ce[2]); R=np.linalg.norm((X-ce),axis=1); b=((az+np.pi)/(2*np.pi)*12).astype(int)%12; el=np.clip(((np.arcsin(np.clip((X[:,1]-ce[1])/np.maximum(R,1e-6),-1,1))+np.pi/2)/np.pi*6).astype(int),0,5); B=np.full((12,6),1e-3)
    for i in range(12):
        for j in range(6): m=(b==i)&(el==j); B[i,j]=np.percentile(R[m],93) if m.sum()>30 else np.percentile(R,80)
    gros=garder(br[0],90 if 'jac' in mod else 60) if br else None; lots=[]
    for k,(K,nt,nb) in enumerate(zip(KS,(900,110,40),(800,110,0))):
        if pin: lots.append(sapin(T,X,ori,e,H,cases,k)); print('  ',mod,ob,'lot',k); continue
        t=alleger(T if not pin else garder(T,(70,10,1)[k]),nt if not pin else (560,90,14)[k]); t=enraciner(t,T[0][:,1].min(),np.ptp(T[0][:,1])) if not pin else t; L_=[t]
        if gros is not None and nb: L_.append(reduire(garder(orienter(gros),(40,10,0)[k]),nb) if 'jac' in mod else alleger(garder(gros,(90,14,0)[k]),nb))
        P,F,U=joindre(L_); P=(P-ori)*e; N=normales(P,F); hy=P[:,1]/H; dc=np.linalg.norm(P-ce,axis=1)/np.percentile(R,85); aoB=np.where(P[:,1]>ce[1]*.7,np.clip(.35+.4*dc,.3,.8),.95); fB=np.stack([np.clip((hy-.35),0,1)*.25,aoB,np.full(len(P),.5)],1); uB=np.full((len(P),2),-100.) # écorce : projetée par le jeu
        B0=cKDTree(P) if k==0 else B0; c,r,n=amas(X,K); ok=(n>len(X)/K*.12)&(B0.query(c)[0]<(1.7,2.0,2.6)[k]); # une touffe sans branche à portée flotterait toute seule
        c,r=c[ok],r[ok]; K=len(c); rm=np.median(r); r=np.clip(r,rm*.75,rm*1.5); Q=[];G=[];W=[];A=[];Nf=[]; v=0
        for i in range(K):
            d=c[i]-ce; l=np.linalg.norm(d); d=d/max(l,1e-6); rad=nz(V(c[i][0],0,c[i][2])+1e-4); al=rng.random(); ca=cases[int(rng.random()*len(cases))]
            if pin: up=nz(rad+V(0,rng.uniform(-.38,.02),0)); no=nz(V(0,1,0)+rad*.25+rng.normal(0,.16,3)); s=r[i]*(1.75 if k==0 else 1.95 if k==1 else 2.2)*gr; cen=c[i]
            else: up=nz(d*.6+V(0,.75,0)+rng.normal(0,.38,3)); no=nz(d+rng.normal(0,.45,3)); s=r[i]*(1.62 if k==0 else 1.80 if k==1 else 1.9)*gr; cen=c[i]
            dr=nz(np.cross(up,no)); no=nz(np.cross(dr,up)); j=int(b_:=((np.arctan2(d[0],d[2])+np.pi)/(2*np.pi)*12))%12; je=min(5,int((np.arcsin(np.clip(d[1],-1,1))+np.pi/2)/np.pi*6)); prof=l/B[j,je]; ao=float(np.clip(.26+.74*np.clip((prof-.25)/.75,0,1)**1.3,0,1))*(.80+.20*np.clip(c[i][1]/H,0,1))
            plans=[(dr,1.)]; 
            if k==0 or (k==1 and not pin): plans.append((no,.92)) if not pin else plans.append((nz(dr*.75+no*.66),.85))
            for px,z in plans:
                for a,bb in((0,0),(1,0),(1,1),(0,1)):
                    p=cen+px*(a*2-1)*s*z+up*(bb*2-1)*s*z; 
                    if pin: p=p-V(0,.14*s*abs(a*2-1)**2+(.10*s if bb else 0),0)
                    Q.append(p); W.append(uvc(ca,a if al<.5 else 1-a,bb)); nn=nz(nz(p-ce)*.85+no*.25+V(0,.30,0)); Nf.append(nn); A.append((.45+.55*min(1,prof),ao*(.86+.14*bb),al))
                G+=[[v,v+1,v+2],[v,v+2,v+3]]; v+=4
        Q=np.array(Q); PP=np.concatenate([P,Q]); FF=np.concatenate([F,np.array(G)+len(P)]); NN=np.concatenate([N,np.array(Nf)]); UU=np.concatenate([uB,np.array(W)]); AA=np.concatenate([fB,np.array(A)]); m=float(np.abs(PP).max()); b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); lots.append(dict(e=m,p=b64(np.round(PP/m*32767).astype('<i2')),n=b64(np.round(NN*127).astype(np.int8)),u=b64(UU.astype('<f4')),f=b64(np.round(np.clip(AA,0,1)*255).astype(np.uint8)),i=b64(FF.astype('<u2')))); print('  ',mod,ob,'lot',k,len(FF),'triangles',len(PP),'sommets amas',K,'rayon',round(float(rm),2))
    return lots
if SEUL=='planche': planche()
elif SEUL: es,i=SEUL.split(':'); json.dump(arbre(*VAR[es][int(i)]),open(f'{RAMX}/{es}_{i}.json','w'))
else:
    t=open(VIEUX+'/arbres0.mjs').read(); A=json.loads(t[t.index('{'):t.rindex('}')+1]); 
    for es,l in A.items(): # les herbes de l'ancienne moitié haute : la planche est deux fois plus haute
        for g in l:
            for d in g: u=np.frombuffer(base64.b64decode(d['u']),'<f4').reshape(-1,2).copy(); u[:,1]=np.where(u[:,0]>=0,u[:,1]*.5,u[:,1]); d['u']=base64.b64encode(u.tobytes()).decode()
    for es in VAR: A[es]=[json.load(open(f'{RAMX}/{es}_{i}.json')) for i in range(len(VAR[es]))]
    open(f'{ICI}/js/arbres.js','w').write('// Écrit par atelier/arbres_scans.py\nexport default '+json.dumps(A,separators=(',',':'))+';\n'); print(os.path.getsize(f'{ICI}/js/arbres.js')//1024,'ko')
