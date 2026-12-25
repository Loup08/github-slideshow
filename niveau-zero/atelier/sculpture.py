# Sculpture par champs de distance : une créature est une liste de volumes fondus, attachés à des os.
# Le maillage fin sert à cuire normales, occlusion et couleurs dans Blender sur le maillage léger du jeu.
from commun import *; import sys, json
from scipy.spatial import cKDTree; from skimage.measure import marching_cubes; from PIL import Image
V=lambda *a:np.array(a,np.float32); L=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); mel=lambda a,b,t:a+(b-a)*t
_g=np.random.default_rng(7).random((32,32,32)).astype(np.float32)
def bruit(P):
    i=np.floor(P).astype(int); f=P-i; f=f*f*(3-2*f); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_g[(i[...,0]+a)&31,(i[...,1]+b)&31,(i[...,2]+c)&31]*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r*2-1
def fbm(P,o=4):
    s=0;a=.5
    for _ in range(o): s=s+a*bruit(P); P=P*2.03+7.1; a*=.5
    return s
def cellules(P,r,g=3): # F1, bord (F2-F1), teinte
    rg=np.random.default_rng(g); lo,hi=P.min(0)-r,P.max(0)+r; pt=P[rg.choice(len(P),min(len(P),60000),replace=False)]; q=np.unique(np.floor(pt/r).astype(int),axis=0); pts=(q+rg.random((len(q),3))*.85)*r
    d,i=cKDTree(pts).query(P,k=2); return d[:,0]/r,(d[:,1]-d[:,0])/r,rg.random(len(pts))[i[:,0]]
def rot(rx=0,ry=0,rz=0):
    a,b,c=np.radians([rx,ry,rz]); X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); Y=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]); Z=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]); return (Y@X@Z).astype(np.float32)
def hexa(h): return np.array([int(h[i:i+2],16)/255 for i in(0,2,4)],np.float32)
# matières : (teinte A, teinte B, relief) ; « em » = luit (la couleur monte à 1, le jeu le reconnaît)
MAT={}
def matiere(n,a,b,relief=None,em=False): MAT[n]=(hexa(a),hexa(b),relief,em)
class Sculpt:
    apercuN=False
    def __init__(s,nom,haut,vox,tris,tex=1024): s.nom,s.H,s.vox,s.tris,s.tex=nom,haut,vox,tris,tex; s.os=[]; s.pr=[]; s.ext=[]; s.sym=False
    def o(s,n,parent,p):
        s.os.append((n,parent,V(*p)))
        if s.sym: s.os.append((s.m(n),s.m(parent) if parent else None,V(-p[0],p[1],p[2])))
    @staticmethod
    def m(n): return n[:-1]+'D' if n.endswith('G') else n
    def aj(s,f,box,bone,mat,k,op,t=None):
        s.pr.append(dict(f=f,lo=np.array(box[0]),hi=np.array(box[1]),b=bone,m=mat,k=k,op=op))
        if s.sym: M=V(-1,1,1); s.pr.append(dict(f=lambda P,f=f:f(P*M),lo=np.array([-box[1][0],*box[0][1:]]),hi=np.array([-box[0][0],*box[1][1:]]),b=s.m(bone),m=mat,k=k,op=op))
    def cap(s,a,b,ra,rb,bone,mat,k=.02,bombe=0,op=1,apl=(1,1,1)):
        a,b=V(*a),V(*b); ab=b-a; q=max(float(ab@ab),1e-9); A=V(*apl)
        def f(P): t=np.clip((P-a)@ab/q,0,1); return np.linalg.norm((P-a-t[...,None]*ab)/A,axis=-1)-(ra+(rb-ra)*t+bombe*np.sin(np.pi*t))
        r=max(ra,rb)+abs(bombe); r=r*max(1,max(apl)); s.aj(f,(np.minimum(a,b)-r,np.maximum(a,b)+r),bone,mat,k,op)
    def ell(s,c,r,bone,mat,k=.02,R=(0,0,0),op=1):
        c,r=V(*c),V(*r); M=rot(*R)
        def f(P): q=(P-c)@M; a=np.linalg.norm(q/r,axis=-1); b=np.linalg.norm(q/(r*r),axis=-1); return a*(a-1)/np.maximum(b,1e-6)
        m=r.max(); s.aj(f,(c-m,c+m),bone,mat,k,op)
    def boi(s,c,r,bone,mat,k=.01,R=(0,0,0),ar=.02,op=1):
        c,r=V(*c),V(*r); M=rot(*R)
        def f(P): q=np.abs((P-c)@M)-r+ar; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-ar
        m=np.linalg.norm(r); s.aj(f,(c-m,c+m),bone,mat,k,op)
    def tor(s,c,Rg,r,bone,mat,k=.01,R=(0,0,0),apl=1.,op=1): # anneau d'axe z local ; apl étire la section selon l'axe
        c=V(*c); M=rot(*R)
        def f(P): q=(P-c)@M; return np.hypot(np.hypot(q[...,0],q[...,1])-Rg,q[...,2]/apl)-r
        m=Rg+r*max(1,apl); s.aj(f,(c-m,c+m),bone,mat,k,op)
    def crb(s,pts,rs,bone,mat,k=.01): # corne, doigt, tentacule : suite de cônes
        for i in range(len(pts)-1): s.cap(pts[i],pts[i+1],rs[i],rs[i+1],bone if isinstance(bone,str) else bone[i],mat,k if i==0 else .004)
    def arc(s,a,b,c,ra,rb,bone,mat,k=.01,n=7): # Bézier
        a,b,c=V(*a),V(*b),V(*c); t=np.linspace(0,1,n); p=[(1-u)**2*a+2*u*(1-u)*b+u*u*c for u in t]; s.crb(p,[ra+(rb-ra)*u for u in t],bone,mat,k)
    # ---- surfaces minces : plumes, membranes, tissus
    def lame(s,P,uv,F,bone,n=None):
        P=np.array(P,np.float32); uv=np.array(uv,np.float32); F=np.array(F,int); s.ext.append((P,uv,F,bone))
        if s.sym: s.ext.append((P*V(-1,1,1),uv,F[:,::-1],[(s.m(a),s.m(b),t) for a,b,t in bone] if isinstance(bone,list) else s.m(bone)))
    def plume(s,p,d,n,L_,w,bone,cas=0,cour=.12):
        p,d,n=V(*p),V(*d),V(*n); d=d/np.linalg.norm(d); l=np.cross(d,n); l/=np.linalg.norm(l); n=np.cross(l,d); P=[];U=[];F=[]
        for i,(t,e) in enumerate(((0,.35),(.25,.95),(.6,1.),(.86,.74),(1.,.10))):
            c=p+d*L_*t-n*cour*L_*t*t
            for j,q in enumerate((-1,1)): P.append(c+l*q*w*.5*e+n*(.0)); U.append(((cas+.5+q*.46*e)/8,t))
            if i: k=i*2; F+=[(k-2,k-1,k),(k-1,k+1,k)]
        s.lame(P,U,F,bone)
    def aile_plumes(s,ep,co,po,bo,lp,bones,ech=1.,cas=0,rec=(0,-1,-.25),nor=(0,.15,1)):
        ep,co,po,bo=map(lambda v:V(*v),(ep,co,po,bo)); r=np.random.default_rng(5); dv=V(*rec); dv/=np.linalg.norm(dv); ext=(bo-po)/np.linalg.norm(bo-po)
        for rang,(kl,kw,dec) in enumerate(((1.,1.,0.),(.58,.95,.030),(.34,.85,.055))):
            N=V(*nor); N=N/np.linalg.norm(N); off=N*dec*ech
            for (a,b,bn,n,l0,l1,f0,f1) in ((ep,co,bones[0],6,.55,.72,.10,.16),(co,po,bones[1],8,.74,.92,.16,.42),(po,bo,bones[2],10,.98,1.12,.46,1.65)):
                for i in range(n):
                    t=(i+.5)/n; fan=f0+(f1-f0)*t; d=dv+ext*fan; s.plume(mel(a,b,t)+off,d,N,lp*(l0+(l1-l0)*t)*kl*(1+r.normal()*.03),lp*.17*kw,bn,cas+(rang>0)*1,.10+.05*rang)
    def membrane(s,poignet,doigts,bones,base=None,bb=None,cas=4,nu=5,nv=6,fest=.16): # toile tendue entre des doigts
        w=V(*poignet); D=[V(*d) for d in doigts]; seg=[(w,D[i],w,D[i+1],bones[i],bones[i+1]) for i in range(len(D)-1)]
        if base is not None: seg.append((w,D[-1],V(*base[0]),V(*base[1]),bones[-1],bb))
        for a0,a1,b0,b1,ba,bbn in seg:
            P=[];U=[];F=[];B=[]
            for j in range(nv+1):
                for i in range(nu+1):
                    u,v=i/nu,j/nv; f=1-fest*4*u*(1-u)*v; p=mel(mel(a0,a1,v*f),mel(b0,b1,v*f),u); p=p+V(0,0,-.06)*np.linalg.norm(a1-a0)*np.sin(np.pi*u)*v; P.append(p); U.append(((cas+.04+.92*u)/8,v)); B.append((ba,bbn,u))
                    if i and j: k=j*(nu+1)+i; F+=[(k-nu-2,k-nu-1,k-1),(k-nu-1,k,k-1)]
            s.lame(P,U,F,B)
    def drap(s,rang,os,cas=6,nu=16,sub=4,plis=5,amp=.10,dech=.12,g=1): # tissu à plis : rang = [(x,y,z,demi-largeur,creux)], un os par intervalle
        r=np.random.default_rng(g); R=np.array(rang,np.float32); nv=(len(R)-1)*sub; P=[];U=[];F=[];B=[]; fr=r.random(nu+1)
        for j in range(nv+1):
            v=j/nv; q=min(j/sub,len(R)-1-1e-6); k=int(q); t=q-k; x,y,z,w,c=[float(np.interp(j/sub,range(len(R)),R[:,i])) for i in range(5)]
            for i in range(nu+1):
                u=i/nu*2-1; pl=np.sin(u*plis*3.1416+np.sin(v*3+g)*.6)*amp*(.25+.75*v)*(w/float(R[-1,3])); d=(fr[i]-.5)*dech*2*(j==nv)*1.1; P.append((x+u*w,y-d,z+c*(1-u*u)*-1+pl)); U.append(((cas+.5+u*.46)/8,v)); a=min(k,len(os)-1); b=min(a+1,len(os)-1); B.append((os[a],os[b],float(np.clip(t,0,1)) if b!=a else 0.))
                if i and j: m=j*(nu+1)+i; F+=[(m-nu-2,m-nu-1,m-1),(m-nu-1,m,m-1)]
        s.lame(P,U,F,B)
    def grossir(s,ids,c,e): # agrandit une partie du corps autour d'un point
        c=V(*c)
        for p in s.pr:
            if p['b'] in ids: p['lo']=(p['lo']-c)*e+c; p['hi']=(p['hi']-c)*e+c; p['f']=(lambda f:lambda P:f((P-c)/e+c)*e)(p['f'])
        s.os=[(n,a,(b-c)*e+c if n in ids else b) for n,a,b in s.os]
    # ---- champ, maillage
    def champ(s):
        lo=np.min([p['lo'] for p in s.pr],0)-.06*s.H; hi=np.max([p['hi'] for p in s.pr],0)+.06*s.H; n=np.ceil((hi-lo)/s.vox).astype(int); D=np.full(n,1e3,np.float32); ax=[lo[i]+np.arange(n[i],dtype=np.float32)*s.vox for i in range(3)]
        for p in s.pr:
            mg=p['k']*1.2+3*s.vox+.02*s.H; i0=np.clip(((p['lo']-mg-lo)/s.vox).astype(int),0,n-1); i1=np.clip(((p['hi']+mg-lo)/s.vox).astype(int)+2,1,n); sl=tuple(slice(a,b) for a,b in zip(i0,i1)); G=np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)],indexing='ij'),-1); d=p['f'](G).astype(np.float32); o=D[sl]; k=max(p['k'],1e-5)
            if p['op']>0: h=np.maximum(k-np.abs(o-d),0)/k; D[sl]=np.minimum(o,d)-h*h*k*.25
            else: h=np.maximum(k-np.abs(o+d),0)/k; D[sl]=np.maximum(o,-d)+h*h*k*.25
        v,f,nn,_=marching_cubes(D,0.,spacing=(s.vox,)*3); return (v+lo).astype(np.float32),f.astype(np.int32),nn
    def habiller(s,P): # couleurs, os et relief de chaque sommet
        U=[];D=[] # un creux enlève la matière des volumes d'avant et montre la sienne
        for p in s.pr:
            d=np.asarray(p['f'](P),np.float32)
            if p['op']<=0 and getattr(s,'creux',False): D=[np.maximum(q,-d) for q in D]; d=np.abs(d)-.0018*s.H
            elif p['op']<=0: continue
            U.append(p); D.append(d)
        D=np.stack(D,1); m=D.min(1,keepdims=True); W=np.exp(-(D-m)/(getattr(s,'net',.0022)*s.H)); W/=W.sum(1,keepdims=True); ids=[n for n,_,_ in s.os]
        Wb=np.exp(-(D-m)/(.030*s.H)); B=np.zeros((len(P),len(ids)),np.float32)
        for j,p in enumerate(U): B[:,ids.index(p['b'])]=np.maximum(B[:,ids.index(p['b'])],Wb[:,j])
        PA={n:q for n,q,_ in s.os}; lien=np.array([[float(a==b or PA[a]==b or PA[b]==a) for b in ids] for a in ids],np.float32); B*=lien[B.argmax(1)] # un sommet ne suit que son os, le parent ou l'enfant
        o=np.argsort(-B,1)[:,:4]; w=np.take_along_axis(B,o,1); w=np.where(w<.05,0,w); w/=w.sum(1,keepdims=True); return U,W,o.astype(np.uint8),w
def normales(P,F):
    a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]]; f=np.cross(b-a,c-a); N=np.zeros_like(P); [np.add.at(N,F[:,i],f) for i in range(3)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
ETOFFES=['20264d','7e2a16','c79a48'] # deux tissus et leur galon
def bande_std(T): # planche des surfaces minces, 8 cases : plume claire ×2, plume sombre ×2, membrane ×2, étoffe ×2
    h=T//8; w=T//8; C=np.zeros((h,T,3),np.float32); y,x=np.mgrid[0:h,0:w]; u=x/w*2-1; v=y/h
    for k in range(8):
        P=np.stack([u*3+k*9,v*3,u*0+k],-1); n=fbm(P*2,4)
        if k<4: barb=.5+.5*np.sin((v*46-np.abs(u)*16)*2.2+n*2); t=.70+.22*barb+.12*n; t*=1-.55*np.exp(-(u/.07)**2)*.5; a,b=(hexa('fbf4e4'),hexa('cda768')) if k<2 else (hexa('2b2535'),hexa('6d1f2e')); c=mel(a,b,(L(.62,1.,v)*.75 if k%2==0 else L(.2,1,v)*.55)[...,None])*t[...,None]
        elif k<6: ve=np.abs(bruit(P*V(1.4,2.2,1)+fbm(P*1.5,3)[...,None])); vv=L(.12,.0,ve); a,b=(hexa('6a1420'),hexa('240a14')) if k==4 else (hexa('3a2350'),hexa('150c22')); c=mel(a,b,(L(.0,.9,v)*.8)[...,None])*(.75+.5*n[...,None]); c=c*(1-vv[...,None]*.55)
        else: a=hexa(ETOFFES[k-6]); c=a*(.8+.25*n[...,None]+.08*np.sin(v*90)[...,None]); bd=L(.90,.93,np.abs(u))+L(.93,.95,v)*(1-L(.985,.99,v)); mo=L(.10,.04,np.abs(np.hypot((u*4.4)%1-.5,((v*11)%1-.5))-.27))*.17*(np.abs(u)<.86); c=mel(c,hexa(ETOFFES[2]),np.clip(bd+mo,0,1)[...,None])
        C[:,k*w:(k+1)*w]=np.clip(c,0,.88)
    return C
def affiner(P,F,ou): # coupe en quatre les triangles d'une région : la peinture y gagne en finesse
    k=ou(P[F].mean(1)); G=F[k]; e=np.sort(np.concatenate([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]),1); u,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.ravel()+len(P); n=len(G); a,b,c=inv[:n],inv[n:2*n],inv[2*n:]
    return np.concatenate([P,(P[u[:,0]]+P[u[:,1]])*.5]).astype(np.float32),np.concatenate([F[~k],np.c_[G[:,0],a,c],np.c_[a,G[:,1],b],np.c_[c,b,G[:,2]],np.c_[a,b,c]]).astype(np.int32)
def cuire(S,apercu=True):
    P,F,_=S.champ(); P0,F0=P,F
    for ou in getattr(S,'fins',[]): P,F=affiner(P,F,ou)
    N=normales(P,F); U,W,_,_=S.habiller(P); C=np.zeros((len(P),3),np.float32); H=np.zeros(len(P),np.float32); E=np.zeros(len(P),np.float32); mats=[p['m'] for p in U]
    for n in sorted(set(mats)):
        w=W[:,[i for i,q in enumerate(mats) if q==n]].sum(1); a,b,rel,em=MAT[n]; k=w>.002
        if not k.any(): continue
        h,t,e=rel(P[k],N[k]) if rel else (0,.35+.3*fbm(P[k]*9/S.H,3),0); c=np.clip(t,0,.84).astype(np.float32) if np.ndim(t)==2 else mel(a,b,np.clip(np.broadcast_to(t,k.sum()),0,1)[:,None]); e=np.broadcast_to(np.asarray(e,np.float32),k.sum()); lum=c/np.maximum(c.max(1,keepdims=True),.01); c=np.minimum(c,.86); c=mel(c,EM.get(n,lum[0]) if n in EM else lum,(np.clip(e,0,1) if not em else np.ones(k.sum()))[:,None]); C[k]+=c*w[k,None]; H[k]+=h*w[k]; E[k]+=w[k]*(1 if em else e)
    Q=P+N*H[:,None]; print(S.nom,len(P),'points fins',flush=True); s=vide(12); T=S.tex; part=getattr(S,'part',7/8); ph=int(T*part)
    bas=maille('bas',P0,F0); bpy.context.view_layer.objects.active=bas; bas.select_set(True); we=bas.modifiers.new('w','WELD'); we.merge_threshold=S.vox*.25; bpy.ops.object.modifier_apply(modifier='w'); md=bas.modifiers.new('d','DECIMATE'); md.ratio=S.tris/len(bas.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
    haut=maille('haut',Q,F,C); we=haut.modifiers.new('w','WELD'); we.merge_threshold=S.vox*(.06 if hasattr(S,'fins') else .2); bpy.ops.object.select_all(action='DESELECT'); bas.select_set(True); bpy.context.view_layer.objects.active=bas; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    if hasattr(S,'visage'): # le visage reçoit plus de place sur la planche
        ou,ec=S.visage; pl=bas.data.polygons; se=[bool(ou(V(*f.center)[None])[0]) for f in pl]; bpy.context.tool_settings.mesh_select_mode=(False,False,True)
        for tour in(1,0):
            for f,q in zip(pl,se): f.select=(q==bool(tour))
            for x in list(bas.data.edges)+list(bas.data.vertices): x.select=False
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=1.25 if tour else 1.15,island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); uv=bas.data.uv_layers.active.data
        for f,q in zip(pl,se):
            if q:
                for i in f.loop_indices: uv[i].uv*=ec
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
    im=bpy.data.images.new('i',T,T,float_buffer=True); mb=bpy.data.materials.new('b'); mb.use_nodes=True; nd=mb.node_tree.nodes.new('ShaderNodeTexImage'); nd.image=im; mb.node_tree.nodes.active=nd; bas.data.materials.append(mb)
    haut.data.materials.append(mat_emission(lambda t,e:t.links.new((lambda a:(setattr(a,'layer_name','Col'),a)[1])(t.nodes.new('ShaderNodeVertexColor')).outputs[0],e.inputs[0]))); haut.select_set(True); s.render.bake.use_selected_to_active=True; s.render.bake.cage_extrusion=getattr(S,'cage',.022)*S.H; s.render.bake.max_ray_distance=getattr(S,'cage',.022)*2.7*S.H; s.world.light_settings.distance=.16*S.H; px=lambda:np.array(im.pixels[:],np.float32).reshape(T,T,4)[...,:3]; R={}
    for ty,ec,kw in(('NORMAL',1,dict(normal_space='OBJECT')),('EMIT',1,{}),('AO',10,{})): s.cycles.samples=ec; bpy.ops.object.bake(type=ty,margin=5,**kw); R[ty]=px()
    me=bas.data; me.calc_loop_triangles(); g=lambda col,at,n,ty:(lambda a:(col.foreach_get(at,a),a)[1])(np.zeros(n,ty)); uv=g(me.uv_layers.active.data,'uv',len(me.loops)*2,np.float32).reshape(-1,2); lv=g(me.loops,'vertex_index',len(me.loops),np.int32); co=g(me.vertices,'co',len(me.vertices)*3,np.float32).reshape(-1,3); no=g(me.vertices,'normal',len(me.vertices)*3,np.float32).reshape(-1,3); lt=g(me.loop_triangles,'loops',len(me.loop_triangles)*3,np.int32)
    cle=np.c_[lv,np.round(uv*8192).astype(int)]; _,pr,inv=np.unique(cle,axis=0,return_index=True,return_inverse=True); p,n,u,ix=co[lv[pr]],no[lv[pr]],uv[pr]*[1,part],inv.ravel()[lt]; _,_,bi,bw=S.habiller(p); bw=np.round(bw*255).astype(np.uint8)
    # la peau occupe les 7/8 du bas de la planche ; la bande du haut sert aux surfaces minces
    def tasse(a): return np.asarray(Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)).resize((T,ph),Image.LANCZOS),np.float32)/255
    em=R['EMIT'].max(-1,keepdims=True); ao=mel(np.clip(R['AO'],0,1)**.8,1,L(.90,.97,em)); NI=np.full((T,T,3),.5,np.float32); CI=np.zeros((T,T,3),np.float32); NI[:ph]=tasse(R['NORMAL']); CI[:ph]=tasse(np.clip(R['EMIT'],0,1)*ao); CI[ph:]=(getattr(S,'bande',None) or bande_std)(T)[:T-ph]
    ids=[a for a,_,_ in S.os]; base=len(p); ep,en,eu,ei,eb,ew=[p],[n],[u],[ix],[bi],[bw]
    for P2,U2,F2,B2 in S.ext:
        ep.append(P2); en.append(normales(P2,F2)); eu.append(np.c_[U2[:,0],part+.003+U2[:,1]*(1-part-.006)]); ei.append((F2+base).ravel()); b=np.zeros((len(P2),4),np.uint8); w=np.zeros((len(P2),4),np.uint8)
        if isinstance(B2,str): b[:,0]=ids.index(B2); w[:,0]=255
        else:
            for i,(x,y,t) in enumerate(B2): b[i,:2]=ids.index(x),ids.index(y); w[i,:2]=round(255-t*255),round(t*255)
        eb.append(b); ew.append(w); base+=len(P2)
    p,n,u,ix,bi,bw=map(np.concatenate,(ep,en,eu,ei,eb,ew)); assert len(p)<65536; e=float(np.abs(p).max())
    J={**({'t':part} if part!=7/8 else {}),'e':round(e,5),'h':S.H,'p':b64(np.round(p/e*32767).astype('<i2')),'n':b64(np.round(n*127).astype('i1')),'u':b64(np.round(np.clip(u,0,1)*65535).astype('<u2')),'b':b64(bi),'w':b64(bw),'i':b64(ix.astype('<u2')),'os':[[a,ids.index(b) if b else -1,*[round(float(x),4) for x in c]] for a,b,c in S.os]}
    json.dump(J,open(f'{TMP}/{S.nom}.json','w'),separators=(',',':'))
    for f,a,q in(('n',NI,88),('c',CI,88)): Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(f'{JEU}/img/{S.nom}-{f}.webp',quality=q,method=4)
    print(S.nom,len(p),'sommets',len(ix)//3,'tris',len(ids),'os',flush=True)
    if apercu: voir(S,p,n,u,ix.reshape(-1,3),CI,NI)
def voir(S,p,n,u,F,CI,NI): # aperçu éclairé, deux angles
    import math; s=vide(24); T=S.tex; s.view_settings.view_transform='Standard'; s.cycles.use_denoising=False; o=maille('v',p@np.array([[1,0,0],[0,0,1],[0,-1,0]],np.float32),F); m=o.data; uvl=m.uv_layers.new(name='u'); lv=np.zeros(len(m.loops),np.int32); m.loops.foreach_get('vertex_index',lv); uvl.data.foreach_set('uv',u[lv].astype(np.float32).ravel())
    def img(a): i=bpy.data.images.new('t',T,T,float_buffer=True); i.pixels.foreach_set(np.concatenate([a,np.ones((T,T,1),np.float32)],-1).astype(np.float32).ravel()); return i
    mt=bpy.data.materials.new('m'); mt.use_nodes=True; t=mt.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.55; a=t.nodes.new('ShaderNodeTexImage'); a.image=img(CI**2.2); t.links.new(a.outputs[0],b.inputs['Base Color']); g=t.nodes.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.86; sp=t.nodes.new('ShaderNodeSeparateColor'); sp.mode='HSV'; t.links.new(a.outputs[0],sp.inputs[0]); t.links.new(sp.outputs[2],g.inputs[0]); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=5; t.links.new(g.outputs[0],mu.inputs[0]); t.links.new(a.outputs[0],b.inputs['Emission Color']); t.links.new(mu.outputs[0],b.inputs['Emission Strength'])
    x=t.nodes.new('ShaderNodeTexImage'); x.image=img(NI); x.image.colorspace_settings.name='Non-Color'; nm=t.nodes.new('ShaderNodeNormalMap'); nm.space='OBJECT'; cr=t.nodes.new('ShaderNodeCombineColor'); sr=t.nodes.new('ShaderNodeSeparateColor'); inv=t.nodes.new('ShaderNodeMath'); inv.operation='SUBTRACT'; inv.inputs[0].default_value=1; t.links.new(x.outputs[0],sr.inputs[0]); t.links.new(sr.outputs[0],cr.inputs[0]); t.links.new(sr.outputs[2],inv.inputs[1]); t.links.new(inv.outputs[0],cr.inputs[1]); t.links.new(sr.outputs[1],cr.inputs[2]); t.links.new(cr.outputs[0],nm.inputs['Color']); t.links.new(nm.outputs[0],b.inputs['Normal']) if S.apercuN else None; o.data.materials.append(mt)
    s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.20,.30,1); s.world.node_tree.nodes['Background'].inputs[1].default_value=1.1
    lo,hi=p.min(0),p.max(0); c=(lo+hi)/2; R=float(np.linalg.norm(hi-lo))
    for pos,e,col in(((.8,-1,1.1),1500,(1,.86,.7)),((-1,.9,.8),900,(.45,.6,1))): l=bpy.data.lights.new('l','AREA'); l.energy=e*(R/4)**2; l.size=R*.4; l.color=col; ob=bpy.data.objects.new('l',l); bpy.context.collection.objects.link(ob); ob.location=(c[0]+pos[0]*R,-c[2]+pos[1]*R,c[1]+pos[2]*R); ob.rotation_euler=(__import__('mathutils').Vector((c[0],-c[2],c[1]))-ob.location).to_track_quat('-Z','Y').to_euler()
    s.render.resolution_x,s.render.resolution_y=560,620; ims=[]
    for k,a in enumerate((.5,2.6)):
        cam=bpy.data.cameras.new('c'); cam.lens=60; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); co.location=(c[0]+math.sin(a)*R*1.02,-c[2]-math.cos(a)*R*1.02,c[1]+R*.10); co.rotation_euler=(__import__('mathutils').Vector((c[0],-c[2],c[1]))-co.location).to_track_quat('-Z','Y').to_euler(); s.camera=co; s.render.filepath=f'{TMP}/ap_{S.nom}{k}.png'; bpy.ops.render.render(write_still=True)
EM={}
