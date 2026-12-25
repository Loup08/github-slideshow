# Vie marine : baleine, requin et raie (statues scannées, détachées de leur socle et redressées), épave et coffre. Poly Haven, domaine public.
# MESHOPT=<dossier de meshoptimizer> python marins.py <dossier des gltf>
import sys,os,base64,json; ICI=os.path.dirname(os.path.abspath(__file__)); SRC=sys.argv[1]; sys.path.insert(0,ICI); sys.argv=['x',SRC,'.','.']
t=open(ICI+'/arbres_scans.py').read(); exec(t[:t.index("def emballer")].replace('__file__',repr(ICI+'/arbres_scans.py'))); SRC=sys.argv[1]
b=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def image(n,mot): d=f'{SRC}/{n}/textures'; f=[x for x in os.listdir(d) if mot in x and 'diff' in x][0]; return np.asarray(Image.open(d+'/'+f).convert('RGB'))/255.
def teindre(o,T): h,w=T.shape[:2]; u=o[2]%1; return T[np.minimum((u[:,1]*h).astype(int),h-1),np.minimum((u[:,0]*w).astype(int),w-1)]
def ecrire(P,F,C): N=normales(P,F); e=float(np.abs(P).max()); print('   ',len(F),'triangles',len(P),'sommets',P.min(0).round(2),P.max(0).round(2)); return dict(e=e,p=b(np.round(P/e*32767).astype('<i2')),n=b(np.round(N*127).astype(np.int8)),c=b(np.round(np.clip(C,0,1)*255).astype(np.uint8)),i=b(F.astype('<u2')))
def fondre(P,F,C): k,ix,inv=np.unique(np.round(P*2e4).astype(int),axis=0,return_index=True,return_inverse=True); return P[ix],inv.ravel()[F],C[ix]
def alle(P,F,C,nb): Q,G,_=reduire((P,F,np.zeros((len(P),2))),nb); return Q,G,C[cKDTree(P).query(Q)[1]]
OUT={}
def bete(nom,mod,ymin,nb,redresse):
    o=lire(SRC,mod)[0]; l=compos(o[0],o[1]); g=np.argmax(np.bincount(l[o[1][:,0]])); F=o[1][l[o[1][:,0]]==g]; k,i=np.unique(F,return_inverse=True); P,F,C=fondre(o[0][k],i.reshape(-1,3),teindre((o[0][k],0,o[2][k]),image(mod,'')))
    if nom=='raie':
        c=P.mean(0); _,_,A=np.linalg.svd(P-c); P=(P-c)@A.T; P=P[:,[0,2,1]]; P=np.stack([P[:,2],P[:,1],-P[:,0]],1); vol=np.einsum('ij,ij->i',P[F[:,0]],np.cross(P[F[:,1]],P[F[:,2]])).sum(); F=F if vol>0 else F[:,::-1] # large, mince, long : le nez devant
    if nom=='baleine': m=(P[:,1]<ymin); print('  socle',m.sum())
    z=P[:,2]; nb_=14; q=np.linspace(z.min(),z.max(),nb_+1); zc=[];mx=[];my=[]
    for a,c in zip(q[:-1],q[1:]):
        m=(z>=a)&(z<=c)
        if m.sum()>3: zc.append((a+c)/2); mx.append((P[m,0].min()+P[m,0].max())/2 if nom!='requin' else np.median(P[m,0])); my.append(np.median(P[m,1]))
    if 'x' in redresse: P[:,0]-=np.polyval(np.polyfit(zc,mx,4),z)
    if 'y' in redresse: P[:,1]-=np.polyval(np.polyfit(zc,my,3),z)*.8
    L=np.ptp(P[:,2]); P=(P-[np.median(P[:,0]),np.median(P[:,1]),(P[:,2].min()+P[:,2].max())/2])/L; Q,G,D=alle(P,F,C,nb); OUT[nom]=ecrire(Q,G,D)
bete('requin','bronze_shark_statue',0,2600,'xy'); bete('raie','bronze_ray_statue',0,1762,''); bete('baleine','bronze_whale_statue',.47,2040,'y')
O=lire(SRC,'dutch_ship_large_01'); L=[]
for mot,nb,part,seuil in(('hull',6500,1,1.1),('rigging',2300,1,2.4)):
    o=[x for x in O if mot in x[3]][0]; T=image('dutch_ship_large_01',mot); l=compos(o[0],o[1]); n=l.max()+1; mi=np.full((n,3),1e9); ma=-mi; [np.minimum.at(mi[:,k],l,o[0][:,k]) for k in range(3)]; [np.maximum.at(ma[:,k],l,o[0][:,k]) for k in range(3)]; g=np.linalg.norm(ma-mi,axis=1)>seuil; F=o[1][g[l[o[1][:,0]]]]; k,i=np.unique(F,return_inverse=True); P,F,C=fondre(o[0][k],i.reshape(-1,3),teindre((0,0,o[2][k]),T)); L.append(alle(P,F,C,nb))
n=len(L[0][0]); OUT['epave']=ecrire(np.concatenate([x[0] for x in L]),np.concatenate([L[0][1],L[1][1]+n]),np.concatenate([x[2] for x in L]))
O=lire(SRC,'treasure_chest'); T=image('treasure_chest','')
for nom,mots,nb in(('coffre',('bottom','handle','lock'),1500),('couvercle',('lid',),900)):
    q=[o for o in O if any(m in o[4] for m in mots)]; J=joindre([o[:3] for o in q]); P,F,C=fondre(J[0],J[1],teindre((0,0,J[2]),T)); OUT[nom]=ecrire(*alle(P,F,C,nb))
open(ICI+'/js/marins.js','w').write('// Écrit par atelier/marins.py\nexport default '+json.dumps(OUT,separators=(',',':'))+';\n'); print(os.path.getsize(ICI+'/js/marins.js')//1024,'ko')
