# Les vrais mouvements du mage : captures CMU et animations Quaternius / KayKit (jeu « open-vrma » de Hugging Face), posées sur le squelette du jeu.
# lire(fichier) → images/s, pour chaque image : rotations locales des 15 os du jeu (quaternions x y z w), déplacement du bassin
import json,struct,sys,os,numpy as np
V=lambda *a:np.array(a,float); T2=V(-1,1,-1)
OSJ=['bassin','buste','tete','brasG','avantG','mainG','brasD','avantD','mainD','cuisseG','tibiaG','piedG','cuisseD','tibiaD','piedD']
VRM={'bassin':'hips','buste':'upperChest','tete':'head',**{p+c:l+n for c,l in(('G','left'),('D','right')) for p,n in(('bras','UpperArm'),('avant','LowerArm'),('main','Hand'),('cuisse','UpperLeg'),('tibia','LowerLeg'),('pied','Foot'))}}
PERE={'bassin':None,'buste':'bassin','tete':'buste',**{p+c:q for c in 'GD' for p,q in(('bras','buste'),('avant','bras'+c),('main','avant'+c),('cuisse','bassin'),('tibia','cuisse'+c),('pied','tibia'+c))}}
def qm(a,b): x1,y1,z1,w1=np.moveaxis(a,-1,0); x2,y2,z2,w2=np.moveaxis(b,-1,0); return np.stack([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2],-1)
def qc(a): return a*V(-1,-1,-1,1)
def qv(q,v): u=q[...,:3]; t=2*np.cross(u,v); return v+q[...,3:]*t+np.cross(u,t)
def mat2q(m):
    t=np.trace(m); 
    if t>0: s=np.sqrt(t+1)*2; q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m))); j,k=(i+1)%3,(i+2)%3; s=np.sqrt(1+m[i,i]-m[j,j]-m[k,k])*2; q=[0]*4; q[i]=s/4; q[3]=(m[k,j]-m[j,k])/s; q[j]=(m[j,i]+m[i,j])/s; q[k]=(m[k,i]+m[i,k])/s
    q=np.array(q); return q/np.linalg.norm(q)
def rot(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def axe(u,a): u=u/np.linalg.norm(u); K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
# pose de repos du jeu, vue depuis la pose en T (les mêmes réglages que heros.py)
def repos(vrm):
    B=open(vrm,'rb').read(); n=struct.unpack('<I',B[12:16])[0]; J=json.loads(B[20:20+n]); N=J['nodes']; PA={c:i for i,x in enumerate(N) for c in x.get('children',[])}; H={h['bone']:h['node'] for h in J['extensions']['VRM']['humanoid']['humanBones']}
    def lieu(i): p=np.array(N[i].get('translation',[0,0,0]),float); return p+(lieu(PA[i]) if i in PA else 0)
    W=lambda k:lieu(H[k])*T2; R={k:np.eye(3) for k in OSJ}
    for l,s,c in(('left',1,'G'),('right',-1,'D')):
        br=V(s*.155,-.23,0); av=V(s*.115,-.215,.055); R['bras'+c]=axe(br,-s*.25)@rot(W(l+'LowerArm')-W(l+'UpperArm'),br); Ra=rot(W(l+'Hand')-W(l+'LowerArm'),av); R['avant'+c]=axe(av,-s*.42)@Ra; R['main'+c]=axe(av,-s*.62)@Ra
        cu=V(s*.022,-.43,.004); ti=V(s*.006,-.45,-.032); R['cuisse'+c]=rot(W(l+'LowerLeg')-W(l+'UpperLeg'),cu); R['tibia'+c]=rot(W(l+'Foot')-W(l+'LowerLeg'),ti); R['pied'+c]=axe(V(0,1,0),s*.10)
    return {k:mat2q(m) for k,m in R.items()}
def lire(f,REP):
    B=open(f,'rb').read(); n=struct.unpack('<I',B[12:16])[0]; J=json.loads(B[20:20+n]); BIN=B[28+n:]; N=J['nodes']; PA={c:i for i,x in enumerate(N) for c in x.get('children',[])}; E=J['extensions']['VRMC_vrm_animation']['humanoid']['humanBones']; H={k:v['node'] for k,v in E.items()}
    def acc(i): a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]; t={5126:'<f4',5122:'<i2',5120:'i1'}[a['componentType']]; x=np.ndarray((a['count'],k),t,BIN,v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride') or k*np.dtype(t).itemsize,np.dtype(t).itemsize)).astype(float); return x/32767 if t=='<i2' else x
    A=J['animations'][0]; ro,tr={},{}; T=0
    for c in A['channels']:
        s=A['samplers'][c['sampler']]; t=acc(s['input'])[:,0]; T=max(T,t[-1]); (ro if c['target']['path']=='rotation' else tr if c['target']['path']=='translation' else {})[c['target']['node']]=(t,acc(s['output']))
    F=max(2,int(round(T*30))+1); tt=np.arange(F)/30
    def ech(t,x,q): 
        if len(t)==1: return np.repeat(x[:1],F,0)
        x=x.copy()
        if q:
            for i in range(1,len(x)):
                if x[i]@x[i-1]<0: x[i]=-x[i]
        i=np.clip(np.searchsorted(t,tt,'right')-1,0,len(t)-2); u=np.clip((tt-t[i])/np.maximum(t[i+1]-t[i],1e-6),0,1)[:,None]; r=x[i]*(1-u)+x[i+1]*u; return r/np.linalg.norm(r,axis=1,keepdims=True) if q else r
    MO={}
    def monde(i):
        if i in MO: return MO[i]
        l=ech(*ro[i],True) if i in ro else np.repeat([np.array(N[i].get('rotation',[0,0,0,1]),float)],F,0); MO[i]=qm(monde(PA[i]),l) if i in PA else l; return MO[i]
    W={}
    for o in OSJ:
        k=VRM[o]; 
        if k not in H: k={'upperChest':'chest','head':'head'}.get(k,k)
        if k not in H: k='spine'
        W[o]=qm(monde(H[k]),qc(np.repeat([REP[o]],F,0)))
    L=np.stack([W[o] if PERE[o] is None else qm(qc(W[PERE[o]]),W[o]) for o in OSJ],1)
    for i in range(1,F): L[i]*=np.where((L[i]*L[i-1]).sum(-1,keepdims=True)<0,-1,1)
    h=H['hips']; hy=np.array(N[h].get('translation',[0,1,0]),float); p=ech(*tr[h],False) if h in tr else np.repeat([hy],F,0); return dict(L=L,p=p/hy[1],F=F,W=W)
