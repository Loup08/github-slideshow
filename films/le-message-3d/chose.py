"""La chose : un corps humain étiré, sec, presque noir. Des cheveux très longs sur le visage, des yeux pâles."""
import bpy, math, numpy as np
from mathutils import Vector
import lea
from lea import *
FORM={'macrodetails/caucasian-female-old':1,'macrodetails/universal-female-old-minmuscle-minweight':1,'cheek/l-cheek-volume-decr':1,'cheek/r-cheek-volume-decr':1,'cheek/l-cheek-bones-incr':.8,'cheek/r-cheek-bones-incr':.8,'eyes/l-eye-scale-incr':.6,'eyes/r-eye-scale-incr':.6,'eyes/l-eye-height2-incr':.7,'eyes/r-eye-height2-incr':.7,'chin/chin-height-incr':.6,'mouth/mouth-scale-horiz-incr':1.}
def build(col=None):
    col=col or bpy.context.scene.collection; P=POS0.copy()
    for k,v in FORM.items():
        if k in lea._tm['targets']: P=P+target(k)*v
        else: print('cible absente',k)
    P[:,1]-=P[:13380,1].min()
    for n,v in(('mouth-open',.30),('mouth-depression',.4)): P=P+target(EXPR[n])*v
    J={k:conv(P[v].mean(0)[None])[0] for k,v in JOINTS.items()}
    ad=bpy.data.armatures.new('SqueletteChose'); arm=bpy.data.objects.new('Chose',ad); col.objects.link(arm); bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
    for b in BONES:
        e=ad.edit_bones.new(b['name']); e.head=J[b['head']]; e.tail=J[b['tail']]
        if e.length<.002: e.tail=e.head+Vector((0,0,.01))
    for b in BONES:
        if b['parent']: ad.edit_bones[b['name']].parent=ad.edit_bones[b['parent']]
        ad.edit_bones[b['name']].inherit_scale='NONE'
    bpy.ops.object.mode_set(mode='OBJECT'); L={'arm':arm,'P':P,'J':J}
    m=N('PeauChose'); co=m.n('ShaderNodeTexCoord').outputs['Object']; n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=22.,i_Detail=10.,i_Roughness=.7,i_Distortion=.6).outputs[0]; v=m.n('ShaderNodeTexVoronoi',i_Vector=co,i_Scale=150.,feature='DISTANCE_TO_EDGE').outputs[0]
    m.set(Base_Color=m.mix(m.ramp(n,[(.35,(0,0,0)),(.7,(1,1,1))]),(.045,.034,.032),(.20,.165,.15)),Roughness=m.math('ADD',.26,m.math('MULTIPLY',n,.35)),Subsurface_Weight=.05,Subsurface_Scale=.01,Normal=m.bump(m.math('ADD',n,m.math('MULTIPLY',m.math('MINIMUM',v,.12),3.)),.6,.003))
    fs=[f for f in range(len(FACES)) if max(FACES[f])<13380]
    ob=mesh('CorpsChose',conv(P[:13380]),[list(map(int,FACES[f])) for f in fs],[list(FUV[f]) for f in fs],UVS,col); bind(ob,BW[:13380],arm); ob.data.materials.append(m.m); ob.modifiers.new('Lisse','SUBSURF').render_levels=1; L['body']=ob
    pr=Proxy('teeth_teeth_base'); o=mesh('DentsChose',conv(pr.fit(P)),pr.faces,pr.fuv,pr.uvs,col); bind(o,proxw(pr),arm); t=N('DentsChose'); t.set(Base_Color=(.20,.14,.07,1),Roughness=.3); o.data.materials.append(t.m)
    eyeballs(L,col,iris=((.42,.45,.46),(.62,.66,.66)),dead=True); L['pupil'].outputs[0].default_value=.07
    for o,_,_ in L['eyes'].values():             # un reste de lueur, pour qu'on les devine dans le noir
        mt=o.data.materials[0]; p=mt.node_tree.nodes['Principled BSDF']; lk=p.inputs['Base Color'].links[0].from_socket; mt.node_tree.links.new(lk,p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.22; L['eyeglow']=p.inputs['Emission Strength']
    # cheveux : ils tombent droit devant et derrière
    from mathutils.bvhtree import BVHTree
    rg=np.random.default_rng(11); Q=conv(P[:13380]); ez=J['eye.L____head'][2]; bvh=BVHTree.FromPolygons([tuple(v) for v in Q],[list(map(int,FACES[f])) for f in fs if Q[FACES[f]][:,2].mean()>ez-.13]); hv=Q[Q[:,2]>ez]; C=np.array([0,(hv[:,1].min()+hv[:,1].max())/2,ez+.028]); paths=[]
    nc=210; cl=rg.normal(size=(nc,3)); cl/=np.linalg.norm(cl,axis=1,keepdims=True); cl=cl[cl[:,2]>-.35]; nc=len(cl); ph=rg.random((nc,2))*6.28; ln=rg.uniform(.40,.92,nc); gros=rg.uniform(-.004,.011,nc); coin=rg.choice([.03,.10,.22,.40],nc,p=[.35,.25,.25,.15])
    def chemin(d,p,i,L_,rx):
        az=math.degrees(abs(math.atan2(d[0],-d[1]))); hd=d*np.array([1,1,0]); hd/=max(np.linalg.norm(hd),1e-6)
        if az<60: hd=hd+np.array([(1 if d[0]>0 else -1)*coin[i]*(1-az/60),0,0]); hd/=np.linalg.norm(hd)
        k=20; out=[]; st=C+hd*rx*np.array([.86,1.02,1]); st[2]=min(p[2],C[2]+.01)
        for j in range(k):
            u=j/(k-1); s=u*L_; a=min(1,s/.12); a=a*a*(3-2*a); q=p*(1-a)+st*a; q[2]=p[2]+.004*math.sin(min(1,s/.05)*math.pi)-max(0,s-.012); w=.013*min(1,s*3); q[:2]+=np.array([math.sin(ph[i,0]+s*11),math.sin(ph[i,1]+s*9)])*w*.7
            low=max(0,C[2]-.10-q[2]); q[:2]+=hd[:2]*(.075*(1-math.exp(-low*4)))*(.35 if az<60 else 1); r=np.linalg.norm(q-C); mn=.099+gros[i]*.7
            if r<mn and q[2]>C[2]-.01: q=C+(q-C)/r*mn
            out.append(q)
        return np.array(out)
    def racine(d):
        h=bvh.ray_cast(Vector(C+d*.3),Vector(-d),.3); return np.array(h[0]) if h[0] else None
    centre=[(lambda p:None if p is None else chemin(d,p,i,ln[i],.102+gros[i]))(racine(d)) for i,d in enumerate(cl)]
    while len(paths)<9500:
        d=rg.normal(size=3); d/=np.linalg.norm(d); p=racine(d)
        if p is None: continue
        az=math.degrees(abs(math.atan2(d[0],-d[1])))
        if p[2]<ez+np.interp(az,[0,40,70,95,130,180],[.070,.060,.030,.0,-.04,-.07]): continue
        i=int(np.argmax(cl@d))
        if centre[i] is None: continue
        fou=rg.random()<.05; q=chemin(d,p,i,ln[i]*(.72+.28*rg.random()),.102+gros[i]+(.018*rg.random() if fou else .004*rg.random())); u=np.linspace(0,1,len(q))[:,None]; t=np.clip(u*3.2,0,1)*(.25 if fou else .80); c_=centre[i]; g=np.array([np.interp(q[:,2][::-1],c_[:,2][::-1],c_[:,k_][::-1])[::-1] for k_ in(0,1)]).T
        q[:,:2]=q[:,:2]*(1-t)+(g+rg.normal(size=2)*.0024*(1+.6*u))*t; q=q+rg.normal(size=(len(q),3))*.0007*u; bas=C[1]
        if az<95:                                # les mèches de devant glissent sur le visage
            pr=.004+.010*rg.random(); av=0.
            for k_ in range(2,len(q)):
                h=bvh.ray_cast(Vector((q[k_,0],-1.,q[k_,2])),Vector((0,1,0)),1.2) if q[k_,1]<C[1]+.02 else (None,)
                if h[0] and q[k_,1]>h[0][1]-pr: av=h[0][1]-pr-q[k_,1]; q[k_,1]+=av
                elif av<0: av*=.93; q[k_,1]+=av
            q[2:-1]=(q[1:-2]+q[2:-1]*2+q[3:])/4
        paths.append(q)
    m=hairmat('CheveuxChose',1.,.0); o=strands('CheveuxChose',paths,.00013,m,col); L['hair']=o; o['racines']=1
    # robe en lambeaux
    b=N('Robe'); g=b.n('ShaderNodeTexCoord').outputs['Object']; n=b.n('ShaderNodeTexNoise',i_Vector=g,i_Scale=30.,i_Detail=8.).outputs[0]; b.set(Base_Color=b.mix(n,(.006,.005,.006),(.028,.022,.022)),Roughness=.95,Normal=b.bump(n,.5,.003)); vs=[];F_=[]; na,nz=140,46; sh=J['upperarm01.L____head']; nk=J['neck01____head']; zt=nk[2]+.015; 
    for j in range(nz):
        u=j/(nz-1); z=zt-u*(zt-.28); wx=np.interp(u,[0,.05,.12,.3,.5,1],[.060,.125,.165,.150,.165,.25]); wy=np.interp(u,[0,.05,.12,.3,.5,1],[.062,.085,.115,.12,.135,.23]); cy=np.interp(u,[0,.12,.4,1],[nk[1],nk[1]+.004,J['root____head'][1] if 'root____head' in J else 0,0])
        for i in range(na): a=2*math.pi*i/na; fo=1+min(1,u*2)*(.055*math.sin(a*11+2.2*math.sin(u*3))+.035*math.sin(a*19+1+u*4)); rag=(.13*abs(math.sin(a*9.3))**3+.10*rg.random())*(u>.985); vs.append((math.cos(a)*wx*fo,cy+math.sin(a)*wy*fo,z+rag))
    for j in range(nz-1):
        for i in range(na): F_.append((j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i))
    r=bpy.data.objects.new('Robe',bpy.data.meshes.new('Robe')); r.data.from_pydata(vs,[],F_); col.objects.link(r); r.data.polygons.foreach_set('use_smooth',[True]*len(F_)); r.data.materials.append(b.m)
    from scipy.spatial import cKDTree
    names=[x['name'] for x in BONES]; ok=[i for i in range(13380) if names[max(BW[i],key=BW[i].get)].split('.')[0].rstrip('0123456789') in('spine','breast','clavicle','pelvis','root','upperleg','lowerleg','neck')]; kd=cKDTree(Q[ok]); d,ix=kd.query(np.array(vs),k=5); W=[]
    for dd,ii in zip(d,ix):
        w=1/(dd+.03)**2; w/=w.sum(); q={}
        for a,x in zip(ii,w):
            for bn,v in BW[ok[a]].items(): q[bn]=q.get(bn,0)+v*x
        W.append(q)
    bind(r,W,arm); L['gown']=r; return L
def stretch(arm):
    """Trop grande, trop longue : bras, doigts, cou."""
    B=arm.pose.bones
    for s in 'LR':
        for b,k in(('upperarm01',1.18),('upperarm02',1.18),('lowerarm01',1.30),('lowerarm02',1.30),('upperleg01',1.15),('upperleg02',1.15),('lowerleg01',1.2),('lowerleg02',1.2)): B[f'{b}.{s}'].scale=(.86,k,.86)
        for f in range(1,6):
            for k in(1,2,3): B[f'finger{f}-{k}.{s}'].scale=(.74,1.62 if f>1 else 1.4,.74)
            if f<5: B[f'metacarpal{f}.{s}'].scale=(.85,1.18,.85)
    for b in('neck01','neck02','neck03'): B[b].scale=(.8,1.35,.8)
