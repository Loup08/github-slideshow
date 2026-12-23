"""Léa en 3D : corps MakeHuman (CC0) assemblé dans Blender, avec squelette et expressions."""
import bpy, math, numpy as np
from mathutils import Vector
from mh import pack, A

S=.1                                             # décimètres → mètres
def conv(p): p=np.asarray(p,np.float64); return np.stack([p[:,0],-p[:,2],p[:,1]],1)*S   # y en haut → z en haut

BASE,_b=pack('base.pack'); POS0=_b['positions'].reshape(-1,3).astype(np.float64); NV=len(POS0)
FACES=_b['faceVerts'].reshape(-1,4).astype(int); FUV=_b['faceUVs'].reshape(-1,4).astype(int); UVS=_b['uvs'].reshape(-1,2)
WOFF,WB,WV=_b['wOff'],_b['wBone'],_b['wVal']; BONES=BASE['bones']; JOINTS=BASE['joints']
_tm,_t=pack('targets.pack')
def target(name):
    o,n,sc=_tm['targets'][name]; d=np.zeros((NV,3)); i=_t['idx'][o:o+n].astype(np.int64)
    i=np.cumsum(i)&65535                         # les indices sont toujours stockés en différences
    for k,a in enumerate('xyz'):
        v=np.cumsum(_t[a+'lo'][o:o+n].astype(np.int64)|(_t[a+'hi'][o:o+n].astype(np.int64)<<8))&65535
        d[i,k]=np.where(v>32767,v-65536,v)*sc
    return d

EXPR={k:'expression/units/caucasian/'+k for k in '''eye-left-closure eye-right-closure eye-left-opened-up eye-right-opened-up eye-left-slit eye-right-slit
eyebrows-left-down eyebrows-right-down eyebrows-left-extern-up eyebrows-right-extern-up eyebrows-left-inner-up eyebrows-right-inner-up eyebrows-left-up eyebrows-right-up
mouth-open mouth-corner-puller mouth-depression mouth-depression-retraction mouth-elevation mouth-eversion mouth-parling mouth-part-later mouth-protusion mouth-pursing mouth-retraction
mouth-compression mouth-upward-retraction neck-platysma nose-compression nose-left-dilatation nose-right-dilatation'''.split()}

class Proxy:
    def __init__(s,f):
        s.meta,a=pack('proxies/'+f+'.pack'); n=s.meta['vertexCount']; s.n=n
        s.ref=a['refs'].reshape(n,3).astype(int); s.w=a['weights'].reshape(n,3).astype(np.float64); s.off=a['offsets'].reshape(n,3).astype(np.float64)
        s.sizes=a['faceSizes']; q=a['faceVerts'].reshape(-1,4).astype(int); u=a['faceUVs'].reshape(-1,4).astype(int)
        s.faces=[list(q[i][:k]) for i,k in enumerate(s.sizes)]; s.fuv=[list(u[i][:k]) for i,k in enumerate(s.sizes)]; s.uvs=a['uvs'].reshape(-1,2); s.dele=a['deleteVerts'].astype(int)
    def fit(s,P):
        sc=np.array([abs(P[a][k]-P[b][k])/d for k,(a,b,d) in enumerate(s.meta['scale'])])
        return (P[s.ref]*s.w[:,:,None]).sum(1)+s.off*sc

def mesh(name,co,faces,fuv,uvs,col):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in co],[],faces); lay=me.uv_layers.new(name='UV')
    lay.data.foreach_set('uv',np.asarray([uvs[i] for f in fuv for i in f],np.float32).ravel()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.validate(clean_customdata=False); ob=bpy.data.objects.new(name,me); col.objects.link(ob); return ob
def keys(ob,base,forms):
    ob.shape_key_add(name='Basis')
    for k,co in forms.items():
        if np.abs(co-base).max()<1e-5: continue
        sk=ob.shape_key_add(name=k,from_mix=False); sk.data.foreach_set('co',co.astype(np.float32).ravel()); sk.value=0; sk.slider_max=1.5
def bodyweights():
    W=[]
    for i in range(NV): W.append({int(WB[j]):float(WV[j]) for j in range(WOFF[i],WOFF[i+1])})
    return W
BW=bodyweights()
def bind(ob,weights,arm):
    vg=[ob.vertex_groups.new(name=b['name']) for b in BONES]
    for i,w in enumerate(weights):
        for b,v in w.items():
            if v>1e-3: vg[b].add([i],v,'REPLACE')
    m=ob.modifiers.new('Squelette','ARMATURE'); m.object=arm; m.use_deform_preserve_volume=True; ob.parent=arm
def proxw(pr):
    out=[]
    for r,w in zip(pr.ref,pr.w):
        d={}
        for i,x in zip(r,w):
            if x<=0: continue
            for b,v in BW[i].items(): d[b]=d.get(b,0)+v*x
        t=sum(d.values()) or 1; out.append({b:v/t for b,v in d.items()})
    return out

def tex(path,nonc=False):
    im=bpy.data.images.load(path,check_existing=True)
    if nonc: im.colorspace_settings.name='Non-Color'
    return im
class N:                                          # petit raccourci pour écrire des matières
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.t=s.m.node_tree; s.p=s.t.nodes['Principled BSDF']; s.out=s.t.nodes['Material Output']
    def n(s,kind,**k):
        x=s.t.nodes.new(kind)
        for a,v in k.items():
            if a.startswith('i_'):
                key=a[2:]; key=int(key) if key.isdigit() else key.replace('_',' ')
                if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[key])
                else: x.inputs[key].default_value=v
            else: setattr(x,a,v)
        return x
    def set(s,**k):
        for a,v in k.items():
            i=s.p.inputs[a.replace('_',' ')]
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
            else: i.default_value=v
        return s
    def ramp(s,fac,stops):
        r=s.n('ShaderNodeValToRGB'); s.t.links.new(fac,r.inputs[0]); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for q,(p,c) in zip(e,stops): q.position=p; q.color=(*c,1) if len(c)==3 else c
        return r.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        for i,v in((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v if i==0 or len(v)==4 else (*v,1)
        return x.outputs[2]
    def math(s,op,a,b=0.,c=0.):
        x=s.n('ShaderNodeMath',operation=op)
        for i,v in enumerate((a,b,c)):
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[0]
    def bump(s,h,strength=.3,dist=.002,normal=None):
        b=s.n('ShaderNodeBump'); b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist; s.t.links.new(h,b.inputs['Height'])
        if normal: s.t.links.new(normal,b.inputs['Normal'])
        return b.outputs[0]

def skin():
    m=N('Peau'); im=m.n('ShaderNodeTexImage',image=tex(A+'textures/skin_young_caucasian_female.jpg')).outputs[0]
    co=m.n('ShaderNodeTexCoord'); g=co.outputs['Generated']; uv=co.outputs['UV']
    # taches de rousseur : nez et pommettes (coordonnées UV du visage)
    vor=m.n('ShaderNodeTexVoronoi',i_Vector=uv,i_Scale=230.).outputs['Distance']; ns=m.n('ShaderNodeTexNoise',i_Vector=uv,i_Scale=160.).outputs[0]
    m.freck=m.math('MULTIPLY',m.math('LESS_THAN',vor,.24),m.math('GREATER_THAN',ns,.5))
    at=m.n('ShaderNodeAttribute',attribute_name='rousseur').outputs['Fac']; f=m.math('MULTIPLY',m.freck,at)
    c=m.mix(m.math('MULTIPLY',f,.62),im,(.30,.13,.07),'MIX'); lip=m.n('ShaderNodeAttribute',attribute_name='levres').outputs['Fac']; c=m.mix(m.math('MULTIPLY',lip,.45),c,(.42,.12,.11)); rouge=m.n('ShaderNodeAttribute',attribute_name='joues').outputs['Fac']; c=m.mix(m.math('MULTIPLY',rouge,.22),c,(.75,.25,.2),'SOFT_LIGHT')
    c=m.mix(m.math('MULTIPLY',m.n('ShaderNodeAttribute',attribute_name='paupiere').outputs['Fac'],.55),c,(.60,.36,.27))
    c=m.mix(m.n('ShaderNodeAttribute',attribute_name='scalp').outputs['Fac'],c,(.035,.018,.011))
    pores=m.n('ShaderNodeTexNoise',i_Vector=uv,i_Scale=900.,i_Detail=3.).outputs[0]; big=m.n('ShaderNodeTexNoise',i_Vector=uv,i_Scale=60.,i_Detail=4.).outputs[0]
    ro=m.math('ADD',.40,m.math('MULTIPLY',pores,.22)); ro=m.math('SUBTRACT',ro,m.math('MULTIPLY',lip,.16))
    m.set(Base_Color=c,Roughness=ro,Normal=m.bump(m.math('ADD',pores,m.math('MULTIPLY',big,.6)),.22,.0012),Subsurface_Weight=.22,Subsurface_Scale=.012)
    m.p.inputs['Subsurface Radius'].default_value=(1,.35,.18); m.p.inputs['Specular IOR Level'].default_value=.42; return m.m
def cut(name,img,color=None,rough=.7,gain=1.):
    m=N(name); t=m.n('ShaderNodeTexImage',image=tex(A+'textures/'+img)); m.set(Base_Color=color or t.outputs[0],Alpha=m.math('MULTIPLY',t.outputs[1],gain),Roughness=rough); return m.m
def cloth(name,img,nor=None,rough=.85,mul=(1,1,1)):
    m=N(name); t=m.n('ShaderNodeTexImage',image=tex(A+'textures/'+img)).outputs[0]; c=m.mix(1.,t,mul,'MULTIPLY'); uv=m.n('ShaderNodeTexCoord').outputs['UV']
    w=m.n('ShaderNodeTexWave',i_Vector=uv,i_Scale=260.,i_Distortion=1.).outputs[1]; nn=None
    if nor: nn=m.n('ShaderNodeNormalMap',i_Color=m.n('ShaderNodeTexImage',image=tex(A+'textures/'+nor,True)).outputs[0],i_Strength=1.).outputs[0]
    m.set(Base_Color=c,Roughness=rough,Normal=m.bump(w,.12,.0006,nn),Sheen_Weight=.15); return m.m

SHAPE={ # le visage de Léa : jeune adulte, yeux un peu grands, menton fin
 'macrodetails/caucasian-female-young':1,'macrodetails/universal-female-young-averagemuscle-averageweight':.55,'macrodetails/universal-female-young-averagemuscle-minweight':.45,
 'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions':.5,
 'eyes/l-eye-scale-incr':.42,'eyes/r-eye-scale-incr':.42,'eyes/l-eye-height2-decr':.12,'eyes/r-eye-height2-decr':.12,'eyes/l-eye-bag-decr':.5,'eyes/r-eye-bag-decr':.5,
 'chin/chin-width-decr':.35,'nose/nose-scale-horiz-decr':.4,'nose/nose-scale-vert-decr':.15,'mouth/mouth-lowerlip-volume-incr':.35,'mouth/mouth-upperlip-volume-incr':.3,
 'cheek/l-cheek-bones-incr':.25,'cheek/r-cheek-bones-incr':.25}

def build(col=None,hidden=True):
    col=col or bpy.context.scene.collection
    P=POS0.copy(); 
    for k,v in SHAPE.items():
        if k in _tm['targets']: P=P+target(k)*v
        else: print('cible absente',k)
    P[:,1]-=P[:13380,1].min()
    EX={k:target(t) for k,t in EXPR.items()}
    # les paupières fermées doivent glisser sur l'œil, pas le traverser
    pe=Proxy('eyes_high-poly').fit(P)
    for sd,sg in(('left',1),('right',-1)):
        q=pe[(pe[:,0]*sg)>0]; c=(q.min(0)+q.max(0))/2; c[2]-=.012; r=(q[:,0].max()-q[:,0].min())/2; d=EX[f'eye-{sd}-closure']; mv=np.linalg.norm(d,axis=1)
        i=np.flatnonzero((mv>.004)&(np.arange(NV)<13380)); v=P[i]+d[i]*1.0-c; n=np.linalg.norm(v,axis=1); fr=(v[:,2]>.25*r)&(n<r*1.045); k=i[fr]; v=v[fr]*(r*1.045/n[fr])[:,None]; d[k]=v+c-P[k]
        # à mi-course, la paupière doit suivre l'arc de l'œil et non la corde
        h=np.zeros((NV,3)); v=P[i]+d[i]*.5-c; n=np.linalg.norm(v,axis=1); fr=(v[:,2]>.15*r)&(n<r*1.06); h[i[fr]]=v[fr]*(r*1.06/n[fr]-1)[:,None]
        hp=np.flatnonzero((mv>.004)&(np.arange(NV)>=13380)); v=P[hp]+d[hp]*.5-c; n=np.linalg.norm(v,axis=1); fr=n<r*1.06; h[hp[fr]]=v[fr]*(r*1.06/n[fr]-1)[:,None]; EX[f'eye-{sd}-mid']=h
        print('paupière',sd,len(i),'corrigés',len(k),'rayon',r)
    d=EX['eye-right-closure']
    lids=np.maximum(np.linalg.norm(EX['eye-left-closure'],axis=1),np.linalg.norm(d,axis=1))[:13380]
    J={k:conv(P[v].mean(0)[None])[0] for k,v in JOINTS.items()}
    ad=bpy.data.armatures.new('Squelette'); arm=bpy.data.objects.new('Lea',ad); col.objects.link(arm); bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
    for b in BONES:
        e=ad.edit_bones.new(b['name']); e.head=J[b['head']]; e.tail=J[b['tail']]
        if e.length<.002: e.tail=e.head+Vector((0,0,.01))
    for b in BONES:
        if b['parent']: ad.edit_bones[b['name']].parent=ad.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in arm.pose.bones: b.rotation_mode='XYZ'
    out={'arm':arm,'P':P,'J':J,'EX':EX}
    # corps, sans ce que cachent les vêtements
    pants=Proxy('outfit_female_casualsuit01'); shoes=Proxy('shoes_shoes02'); gone=set(pants.dele.tolist())|set(shoes.dele.tolist()) if hidden else set()
    body=[(f,u) for f,u in zip(FACES,FUV) if max(f)<13380 and not all(int(v) in gone for v in f)]
    ob=mesh('Corps',conv(P[:13380]),[list(map(int,f)) for f,_ in body],[list(u) for _,u in body],UVS,col)
    keys(ob,conv(P[:13380]),{k:conv((P+d)[:13380]) for k,d in EX.items()}); bind(ob,BW[:13380],arm); ob.data.materials.append(skin()); out['body']=ob
    m=ob.modifiers.new('Lisse','SUBSURF'); m.levels=0; m.render_levels=2
    # masques peints : lèvres (os « oris »), joues, taches de rousseur
    c=conv(P[:13380]); mouth=(J['oris01____head']+J['oris05____head'])/2 if 'oris01____head' in J else J['jaw____tail']; q=c.copy(); q[(np.abs(c[:,0])>.02)|(c[:,2]<J['eye.L____head'][2]-.07)|(c[:,2]>J['eye.L____head'][2])]=9; nose=q[q[:,1].argmin()]
    out['nose']=nose
    def attr(n,v): a=ob.data.attributes.new(n,'FLOAT','POINT'); a.data.foreach_set('value',v.astype(np.float32))
    g=lambda q,s:np.exp(-(((c-q)/s)**2).sum(1))
    e=[(J['eye.L____head']),(J['eye.R____head'])]; mid=(e[0]+e[1])/2; low=np.array([0,0,-.034]); r=np.zeros(len(c))
    for q in e: r=np.maximum(r,g(np.array([q[0]*1.05,nose[1]+.035,q[2]-.03]),np.array([.026,.05,.014])))
    r=np.maximum(r,g(np.array([0,nose[1]+.012,nose[2]+.012]),np.array([.022,.03,.014]))); r[c[:,1]>mid[1]+.03]=0
    attr('rousseur',r); attr('joues',np.maximum(g(np.array([e[0][0]*1.2,nose[1]+.04,e[0][2]-.045]),.028),g(np.array([e[1][0]*1.2,nose[1]+.04,e[1][2]-.045]),.028)))
    attr('levres',np.zeros(len(c))); attr('paupiere',np.clip(lids/.05,0,1))
    def add(f,name,mat,pr=None,keep=None):
        pr=pr or Proxy(f); co=conv(pr.fit(P)); F_,U_=pr.faces,pr.fuv
        if keep is not None:
            idx=[i for i in range(len(F_)) if keep(np.mean([pr.uvs[j] for j in U_[i]],0))]; F_=[F_[i] for i in idx]; U_=[U_[i] for i in idx]
        o=mesh(name,co,F_,U_,pr.uvs,col); keys(o,co,{k:conv(pr.fit(P+d)) for k,d in EX.items()}); bind(o,proxw(pr),arm); o.data.materials.append(mat); out[name]=o; return o
    add('eyelashes_eyelashes02','Cils',cut('Cils','eyelashes_eyelashes02.png',(.012,.008,.006,1),.5,1.3))
    add('eyebrows_eyebrow008','Sourcils',cut('Sourcils','eyebrows_eyebrow008.png',(.055,.026,.014,1),.6,.95))
    t=N('Dents'); t.set(Base_Color=t.n('ShaderNodeTexImage',image=tex(A+'textures/teeth_teeth_base.png')).outputs[0],Roughness=.22,Subsurface_Weight=.1); add('teeth_teeth_base','Dents',t.m)
    t=N('Langue'); t.set(Base_Color=(.35,.09,.08,1),Roughness=.35); add('tongue_tongue01','Langue',t.m)
    add('','Jean',cloth('Jean','outfit_female_casualsuit01.jpg','outfit_female_casualsuit01_normal.jpg',.9,(.42,.46,.58)),pants,lambda uv:uv[1]<.56 and uv[0]<.72).modifiers.new('Lisse','SUBSURF').render_levels=1
    add('','Chaussures',cloth('Chaussures','outfit_shoes02.jpg',None,.6),shoes).modifiers.new('Lisse','SUBSURF').render_levels=1
    eyeballs(out,col); hoodie(out,col); hair(out,col)
    return out
def eyemat(iris=((.085,.034,.012),(.24,.11,.036)),dead=False):
    m=N('Oeil'); co=m.n('ShaderNodeTexCoord').outputs['Object']; sp=m.n('ShaderNodeSeparateXYZ',i_0=co)
    x,y,z=sp.outputs; rho=m.math('SQRT',m.math('ADD',m.math('MULTIPLY',x,x),m.math('MULTIPLY',z,z)))   # distance à l'axe du regard, en rayons d'œil
    ang=m.math('ARCTAN2',z,x); front=m.math('LESS_THAN',y,0.)
    cv=m.n('ShaderNodeCombineXYZ',i_0=m.math('MULTIPLY',ang,5.),i_1=m.math('MULTIPLY',rho,2.2)).outputs[0]
    fib=m.n('ShaderNodeTexNoise',i_Vector=cv,i_Scale=5.,i_Detail=6.,i_Roughness=.7).outputs[0]
    pu=m.n('ShaderNodeValue'); pu.name='pupille'; pu.outputs[0].default_value=.17
    t=m.math('ADD',rho,m.math('MULTIPLY',m.math('SUBTRACT',fib,.5),.10))
    ir=m.ramp(t,[(.0,iris[1]),(.24,iris[1]),(.40,iris[0]),(.49,tuple(c*.25 for c in iris[0])),(.56,(.01,.006,.005))]); ir=m.mix(m.math('MULTIPLY',fib,.8),ir,(.9,.8,.6),'SOFT_LIGHT')
    vein=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=5.,i_Detail=8.,i_Roughness=.75,i_Distortion=1.4).outputs[0]
    v=m.math('MULTIPLY',m.math('COMPARE',vein,.5,.022),m.math('SMOOTH_MIN',m.math('MULTIPLY',m.math('MAXIMUM',m.math('SUBTRACT',rho,.55),0.),1.6),1.,.1))
    scl=m.mix(m.math('MULTIPLY',v,.75 if not dead else 1.),(.70,.635,.59),(.50,.06,.04)); scl=m.mix(m.ramp(rho,[(.62,(0,0,0)),(.98,(1,1,1))]),scl,(.42,.18,.14))
    inI=m.ramp(rho,[(.485,(1,1,1)),(.535,(0,0,0))]); inI=m.math('MULTIPLY',inI,front)
    inP=m.math('MULTIPLY',m.math('SUBTRACT',1.,m.math('SMOOTHSTEP',0.,1.,1.) if False else m.math('GREATER_THAN',rho,pu.outputs[0])),front)
    c=m.mix(inI,scl,ir); c=m.mix(inP,c,(.002,.002,.002))
    m.set(Base_Color=c,Roughness=.28,Coat_Weight=1.,Coat_Roughness=.015,Coat_IOR=1.45,Subsurface_Weight=.0); m.p.inputs['Specular IOR Level'].default_value=.3
    return m.m,pu
def eyeballs(L,col,**k):
    """Deux vrais globes : ils tournent autour de leur centre, indépendamment des paupières."""
    mat,L['pupil']=eyemat(**k); L['eyes']={}
    for sd in 'LR':
        c=Vector(L['J'][f'eye.{sd}____head']); pr=conv(Proxy('eyes_high-poly').fit(L['P'])); pr=pr[(pr[:,0]>0)==(sd=='L')]; ctr=(pr.min(0)+pr.max(0))/2; r=(pr[:,0].max()-pr[:,0].min())/2; ctr[1]+=.0012; r*=.985
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=48,radius=1,rotation=(math.pi/2,0,0)); o=bpy.context.object; o.name='Oeil.'+sd; bpy.ops.object.transform_apply(rotation=True)
        for v in o.data.vertices:                 # légère bosse de la cornée
            q=math.hypot(v.co.x,v.co.z)
            if v.co.y<0 and q<.56: v.co.y-=.075*(1-(q/.56)**2)
        for q in o.data.polygons: q.use_smooth=True
        for u in list(o.users_collection): u.objects.unlink(o)
        col.objects.link(o); o.data.materials.append(mat); o.scale=(r*1.0,)*3
        o.parent=L['arm']; o.parent_type='BONE'; o.parent_bone='head'; bpy.context.view_layer.update(); o.matrix_world=__import__('mathutils').Matrix.LocRotScale(Vector(ctr),None,Vector((r,)*3)); L['eyes'][sd]=o
        o.rotation_mode='XYZ'
    bpy.context.view_layer.update()
    for sd,o in L['eyes'].items(): L['eyes'][sd]=(o,o.matrix_basis.copy(),o.matrix_parent_inverse.copy())

# ---------------------------------------------------------------- cheveux
def hairmat(name='Cheveux',mel=.86,red=.35):
    m=bpy.data.materials.new(name); t=m.node_tree; t.nodes.remove(t.nodes['Principled BSDF']); h=t.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization='MELANIN'
    for a,v in dict(Melanin=mel,Roughness=.28,Coat=.0).items():
        if a in h.inputs: h.inputs[a].default_value=v
    for a,v in {'Melanin Redness':red,'Radial Roughness':.35,'Random Color':.25,'Random Roughness':.2}.items():
        if a in h.inputs: h.inputs[a].default_value=v
    t.links.new(h.outputs[0],t.nodes['Material Output'].inputs[0]); return m
def strands(name,paths,rad,mat,col,origin=(0,0,0)):
    cu=bpy.data.hair_curves.new(name); sizes=[len(p) for p in paths]; cu.add_curves(sizes); pts=np.concatenate(paths)-np.asarray(origin)
    cu.attributes['position'].data.foreach_set('vector',pts.astype(np.float32).ravel())
    r=np.concatenate([rad*(1-.75*np.linspace(0,1,k)**3) for k in sizes]); a=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',r.astype(np.float32))
    cu.set_types(type='CATMULL_ROM') if hasattr(cu,'set_types') else None
    cu.materials.append(mat); o=bpy.data.objects.new(name,cu); o.location=origin; col.objects.link(o); return o
def boneparent(o,arm,bone='head'):
    bpy.context.view_layer.update(); m=o.matrix_world.copy(); o.parent=arm; o.parent_type='BONE'; o.parent_bone=bone; bpy.context.view_layer.update(); o.matrix_world=m
def hair(L,col,n=15000,nt=6500,seed=3):
    from mathutils.bvhtree import BVHTree
    rg=np.random.default_rng(seed); P=conv(L['P'][:13380]); F_=[list(map(int,f)) for f in FACES if max(f)<13380]
    ez=L['J']['eye.L____head'][2]; hf=[f for f in F_ if P[f][:,2].mean()>ez-.12 and abs(P[f][:,0]).max()<.12]; bvh=BVHTree.FromPolygons([tuple(v) for v in P],hf)
    top=P[:,2].max(); hv=P[(P[:,2]>ez)]; C=np.array([0,(hv[:,1].min()+hv[:,1].max())/2,ez+.028]); back=hv[:,1].max()
    line_a=np.radians([0,18,36,52,66,80,92,108,125,150,180]); line_z=ez+np.array([.074,.074,.067,.052,.026,-.004,.018,-.004,-.034,-.066,-.078])
    def surf(d):
        h=bvh.ray_cast(Vector(C+d*.3),Vector(-d),.3); return np.array(h[0]) if h[0] else C+d*.1
    T=np.array([0,back+.012,ez+.022]); td=(T-C)/np.linalg.norm(T-C)
    roots=[]
    while len(roots)<n:
        d=rg.normal(size=3); d/=np.linalg.norm(d); p=surf(d); az=abs(math.atan2(d[0],-d[1]))
        if p[2]>np.interp(az,line_a,line_z)+rg.exponential(.0025)-.001: roots.append((d,p))
    clump=[(rg.normal(size=3)) for _ in range(260)]; cdirs=np.array([c/np.linalg.norm(c) for c in clump]); clift=rg.random(260)
    paths=[]; cache={}
    rootsd=np.array([r[0] for r in roots]); near=np.argmax(rootsd@cdirs.T,1)
    for (d,p),ci in zip(roots,near):
        om=math.acos(np.clip(d@td,-1,1)); k=11; out=[]; lift=.0035+.0085*clift[ci]+rg.random()*.003; r0=np.linalg.norm(p-C)
        side=np.array([d[0],0,0])
        for j in range(k):
            u=j/(k-1); w=u**.92; dd=(math.sin((1-w)*om)*d+math.sin(w*om)*td)/max(math.sin(om),1e-4) if om>1e-3 else d
            dd=dd+np.array([0,0,.10*math.sin(math.pi*u)*(1 if d[2]>-.2 else -.3)]); dd/=np.linalg.norm(dd)
            s=np.linalg.norm(surf(dd)-C)
            rr=s+.0008+lift*math.sin(min(1,u*1.5)*math.pi/2)*(1-u*.25); q=C+dd*rr
            if j==0: q=p-dd*.001
            out.append(q)
        out[-1]=T+rg.normal(size=3)*np.array([.007,.004,.007]); out[-2]=out[-2]*.45+T*.55+rg.normal(size=3)*.004; paths.append(np.array(out))
    mat=hairmat(); o=strands('Cheveux',paths,.000085,mat,col); boneparent(o,L['arm']); L['hair']=o
    # queue de cheval : objet à part, son pivot est l'élastique, pour qu'elle balance
    tail=[]; nc=46; coff=rg.normal(size=(nc,3))*np.array([.012,.010,.006]); cph=rg.random((nc,2))*6.28
    for i in range(nt):
        c=i%nc; ln=.27*(.72+.28*rg.random()); k=16; a=rg.normal(size=3)*np.array([.0045,.0045,.0045]); out=[]
        for j in range(k):
            u=j/(k-1); s=u*ln/.27
            ax=np.array([0,.060*math.sin(min(1,s*1.9)*math.pi/2)+.050*s,.016*math.sin(min(1,s*2.6)*math.pi)-.27*s**1.25])
            sp=.35+1.9*math.sin(min(1,s*1.25)*math.pi*.62)*(1-.42*s); wv=np.array([math.sin(cph[c,0]+s*7),math.sin(cph[c,1]+s*6),0])*.0055*s
            out.append(T+ax+coff[c]*sp+a*(1+1.1*s)+wv+rg.normal(size=3)*.0009*s)
        tail.append(np.array(out))
    o=strands('Queue',tail,.000085,mat,col,T); boneparent(o,L['arm']); L['tail']=(o,o.matrix_basis.copy()); L['tie']=T
    bpy.ops.mesh.primitive_torus_add(location=T+np.array([0,.004,0]),rotation=(math.pi/2,0,0),major_radius=.0135,minor_radius=.0042); e=bpy.context.object; e.name='Elastique'; em=N('Elastique'); em.set(Base_Color=(.02,.02,.03,1),Roughness=.9); e.data.materials.append(em.m); boneparent(e,L['arm'])
    # mèches échappées : une sur le front, deux aux tempes, et un duvet autour du visage
    wis=[]
    def lock(st,pts,m,sp):
        q=np.array(pts)
        for _ in range(m):
            o_=rg.normal(size=3)*sp; k=14; u=np.linspace(0,1,k)[:,None]*(.75+.25*rg.random()); B=((1-u)**3)*q[0]+3*u*(1-u)**2*q[1]+3*u*u*(1-u)*q[2]+u**3*q[3]; wis.append(B+o_*(.25+1.1*u)+rg.normal(size=3)*.0006)
    nz=L['nose']; fy=lambda x,z:(lambda h:h[0][1] if h[0] else nz[1])(bvh.ray_cast(Vector((x,-1,z)),Vector((0,1,0)),2.))
    for sx,m in((1,70),(-1,55)):
        x0=.066*sx; z0=ez+.05; lock(0,[(x0,fy(x0,z0)+.004,z0),(.081*sx,fy(.07*sx,ez)-.006,ez+.02),(.083*sx,fy(.07*sx,ez-.03)-.004,ez-.045),(.072*sx,fy(.055*sx,ez-.07)-.010,ez-.105)],m,.0022)
    # une mèche souple qui part de la raie et borde le visage, en trois petits paquets
    for q,(m,sp) in enumerate(((46,.0028),(30,.0020),(16,.0035))):
        x0=-.030-.006*q; z0=ez+.073-.004*q; lock(0,[(x0,fy(x0,z0)+.002,z0),(-.052-.004*q,fy(-.045,ez+.05)-.012,ez+.060),(-.072-.002*q,fy(-.060,ez+.01)-.010,ez+.012),(-.066+.003*q,fy(-.056,ez-.05)-.012,ez-.050-.014*q)],m,sp)
    for (d,p) in roots[:900]:
        az=abs(math.atan2(d[0],-d[1])); lim=np.interp(az,line_a,line_z)
        if p[2]<lim+.012: dd=d+rg.normal(size=3)*.5+np.array([0,0,.4]); dd/=np.linalg.norm(dd); l=rg.uniform(.008,.03); u=np.linspace(0,1,6)[:,None]; wis.append(p+dd*l*u+np.array([0,.6,-.2])*l*u*u)
    o=strands('Meches',wis,.00006,mat,col); boneparent(o,L['arm']); L['wisps']=o
    # le cuir chevelu prend la couleur des cheveux
    c=conv(L['P'][:13380]); az=np.abs(np.arctan2(c[:,0]-C[0],-(c[:,1]-C[1]))); m_=np.clip((c[:,2]-np.interp(az,line_a,line_z))/.012,0,1); m_[c[:,2]<ez-.1]=0
    a=L['body'].data.attributes.new('scalp','FLOAT','POINT'); a.data.foreach_set('value',m_.astype(np.float32))

# ---------------------------------------------------------------- sweat à capuche
def hoodie(L,col,frames=36):
    P=conv(L['P'][:13380]); J=L['J']; wz=J['spine04____head'][2]-.045 if 'spine04____head' in J else 1.; nk=J['neck01____head']; wr={s:J[f'wrist.{s}____head'] for s in 'LR'}; el={s:J[f'lowerarm01.{s}____head'] for s in 'LR'}
    keep=np.zeros(len(P),bool); names=[b['name'] for b in BONES]
    for i,w in enumerate(BW[:13380]):
        b=names[max(w,key=w.get)]; q=P[i]; ok=b.split('.')[0].rstrip('0123456789') in('spine','breast','clavicle','shoulder','upperarm','lowerarm','pelvis','root','neck','upperleg','wrist')
        if not ok or q[2]<J['upperleg01.L____head'][2]-.012: continue
        if b.startswith('neck') and np.linalg.norm((q-nk)*np.array([1,1,1.]))>.095: continue
        if q[2]>nk[2]+.030-.35*abs(q[1]-nk[1])*(q[1]<nk[1]): continue
        for s in 'LR':
            ax=wr[s]-el[s]; t=(q-el[s])@ax/(ax@ax)
            if (q[0]>0)==(s=='L') and t>.97 and abs(q[0])>.25: ok=False
        keep[i]=ok
    fs=[list(map(int,f)) for f in FACES if max(f)<13380 and keep[f].all()]; used=sorted({v for f in fs for v in f}); mp={v:i for i,v in enumerate(used)}; co=P[used].copy(); fs=[[mp[v] for v in f] for f in fs]
    nb=[set() for _ in used]
    for f in fs:
        for a,b in zip(f,f[1:]+f[:1]): nb[a].add(b); nb[b].add(a)
    nb=[list(x) for x in nb]
    def smooth(c,k,lam=.5):
        for _ in range(k): c=c+lam*(np.array([c[n].mean(0) if n else c[i] for i,n in enumerate(nb)])-c)
        return c
    def normals(c):
        n=np.zeros_like(c)
        for f in fs: v=np.cross(c[f[2]]-c[f[0]],c[f[3]]-c[f[1]]); n[f]+=v
        return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    c=smooth(co,14); tr=np.clip((.20-np.abs(co[:,0]))/.05,0,1)[:,None]; c=c*(1-tr)+smooth(c,60)*tr+np.array([0,-.012,0])*tr*(co[:,1:2]<-.02); c=c+normals(c)*.020; low=np.clip((1.12-co[:,2])/.2,0,1)[:,None]; c=c+normals(c)*.010*low; c=smooth(c,4)
    c=np.where(((c-co)*normals(co)).sum(1,keepdims=True)<.012,co+normals(co)*.017,c)
    # coupe ample : devant, le tissu tombe droit depuis la poitrine au lieu de la mouler
    no=normals(co); fr_=(no[:,1]<.25)&(np.abs(co[:,0])<.19)&(co[:,2]<nk[2]-.05); yy=c[:,1].copy(); tors=P[(np.abs(P[:,0])<.17)&(P[:,2]>.85)&(P[:,2]<nk[2]-.04)]
    for i in np.flatnonzero(fr_):
        k=(np.abs(tors[:,0]-co[i,0])<.095)&(tors[:,2]>co[i,2]-.03)&(tors[:,2]<co[i,2]+.30)
        if k.any(): yy[i]=min(yy[i],(tors[k,1]+.10*np.maximum(0,tors[k,2]-co[i,2])+.35*np.maximum(0,np.abs(tors[k,0]-co[i,0])-.04)).min()-.014)
    c2=c.copy(); c2[:,1]=yy; c2=smooth(c2,10); w_=np.clip((nk[2]-.05-co[:,2])/.05,0,1)*np.clip((.21-np.abs(co[:,0]))/.05,0,1); c=c*(1-w_[:,None])+c2*w_[:,None]
    ob=bpy.data.objects.new('Sweat',bpy.data.meshes.new('Sweat')); ob.data.from_pydata([tuple(v) for v in c],[],fs); col.objects.link(ob); ob.data.polygons.foreach_set('use_smooth',[True]*len(fs))
    W=[BW[v] for v in used]
    # un petit calcul de tissu : la maille est un peu trop grande et retombe, d'où les plis
    bpy.context.view_layer.objects.active=ob; m=ob.modifiers.new('sub','SUBSURF'); m.levels=1; m.render_levels=1; bpy.ops.object.modifier_apply(modifier='sub')
    n0=len(ob.data.vertices); cc=np.zeros(n0*3); ob.data.vertices.foreach_get('co',cc); cc=cc.reshape(-1,3)
    vg=ob.vertex_groups.new(name='epingle'); bd=np.zeros(n0,int); 
    for e in ob.data.edges: pass
    cnt={}
    for q in ob.data.polygons:
        for k in q.edge_keys: cnt[k]=cnt.get(k,0)+1
    edge={v for k,x in cnt.items() if x==1 for v in k}; vg.add(list(edge),1.,'REPLACE')
    body=L['body']; colm=bpy.data.objects.new('collision',bpy.data.meshes.new('collision')); colm.data.from_pydata([tuple(v) for v in P],[],[list(map(int,f)) for f in FACES if max(f)<13380]); col.objects.link(colm); cm=colm.modifiers.new('c','COLLISION'); colm.collision.thickness_outer=.004; colm.collision.cloth_friction=20
    cl=ob.modifiers.new('tissu','CLOTH'); st=cl.settings; st.quality=6; st.mass=.35; st.tension_stiffness=18; st.compression_stiffness=18; st.shear_stiffness=6; st.bending_stiffness=.35; st.shrink_min=-.05; st.vertex_group_mass='epingle'; cl.collision_settings.distance_min=.004; cl.collision_settings.use_self_collision=False; cl.point_cache.frame_end=frames
    sc=bpy.context.scene; f0=sc.frame_current
    for f in range(1,frames+1): sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); ev=ob.evaluated_get(dg).to_mesh(); r=np.zeros(n0*3); ev.vertices.foreach_get('co',r); r=r.reshape(-1,3); sc.frame_set(f0)
    print('tissu : déplacement moyen',np.linalg.norm(r-cc,axis=1).mean(),'max',np.linalg.norm(r-cc,axis=1).max())
    ob.modifiers.remove(cl); bpy.data.objects.remove(colm); ob.vertex_groups.clear()
    # la bande de taille : on prolonge le bas du sweat de 7 cm, en la resserrant
    low_={}; zl=np.percentile(r[:,2],8)+.05
    for (a_,b_),x in cnt.items():
        if x==1 and r[a_,2]<zl and r[b_,2]<zl and abs(r[a_,0])<.24: low_.setdefault(a_,[]).append(b_); low_.setdefault(b_,[]).append(a_)
    fq=[list(q.vertices) for q in ob.data.polygons]
    if low_:
        st_=max(low_,key=lambda v:-r[v,1]); lp=[st_]; pv=None
        while True:
            nx=[v for v in low_[lp[-1]] if v!=pv]; pv=lp[-1]
            if not nx or nx[0]==st_ or len(lp)>3000: break
            lp.append(nx[0])
        q=r[lp].copy()
        for _ in range(60): q=q*.5+(np.roll(q,1,0)+np.roll(q,-1,0))*.25
        r[lp]=q; z0=q[:,2].mean(); c0=q[:,:2].mean(0); rows=7; base=len(r); add_=[]; nl=len(lp); print('taille : bord de',nl,'points, z',z0)
        for k in range(1,rows+1):
            u=k/rows; w=q.copy(); w[:,2]=q[:,2]*(1-u)+(z0-.075)*u; bl=.010*math.sin(u*math.pi)-.012*u; dd=w[:,:2]-c0; dd/=np.linalg.norm(dd,axis=1)[:,None]; w[:,:2]+=dd*bl; add_.append(w)
        r=np.concatenate([r]+add_); cc=np.concatenate([cc]+add_); idx_=lambda k,i:lp[i%nl] if k==0 else base+(k-1)*nl+i%nl; dr_=np.cross(q[1]-q[0],[0,0,-1])@np.append(q[0,:2]-c0,0)
        for k in range(rows):
            for i in range(nl): f=[idx_(k,i),idx_(k,i+1),idx_(k+1,i+1),idx_(k+1,i)]; fq.append(f if dr_>0 else f[::-1])
    n0=len(r); old=ob.data; ob.data=bpy.data.meshes.new('Sweat'); ob.data.from_pydata([tuple(v) for v in r],[],fq); ob.data.polygons.foreach_set('use_smooth',[True]*len(fq)); bpy.data.meshes.remove(old); r0=r; ob.data.update()
    from scipy.spatial import cKDTree
    kd=cKDTree(P[used]); d,ix=kd.query(cc,k=4); W2=[]
    for dd,ii in zip(d,ix):
        w=1/(dd+.004)**2; w/=w.sum(); q={}
        for a,x in zip(ii,w):
            for b,v in W[a].items(): q[b]=q.get(b,0)+v*x
        W2.append(q)
    bind(ob,W2,L['arm']); so=ob.modifiers.new('ep','SOLIDIFY'); so.thickness=.0045; so.offset=-1; m=ob.modifiers.new('Lisse','SUBSURF'); m.levels=0; m.render_levels=1
    ob.data.materials.append(fleece()); L['hoodie']=ob; L['neckring']=nk
    # bords-côtes (poignets, taille), poche ventrale et coutures : des masques peints que la matière transforme en relief
    r=r0.copy(); ang=np.zeros(n0); cote=np.zeros(n0); zb=r[np.abs(r[:,0])<.2][:,2].min(); arms=np.abs(r[:,0])>.24
    hem=np.clip((zb+.062-r[:,2])/.006,0,1)*(~arms); ang=np.arctan2(r[:,1],r[:,0])*.17; cote=np.maximum(cote,hem)
    for s_ in 'LR':
        ax=wr[s_]-el[s_]; ln=np.linalg.norm(ax); ax/=ln; q=r-el[s_]; t=(q@ax)/ln; sd=(r[:,0]>0)==(s_=='L'); u=np.cross(ax,[0,1,0]); u/=np.linalg.norm(u); w_=np.cross(ax,u); a_=np.arctan2(q@w_,q@u)*.036; k=sd&arms&(t>.74); cu_=np.clip((t-.76)/.02,0,1)*k; cote=np.maximum(cote,cu_); ang=np.where(cu_>0,a_,ang)
        rad=q-(q@ax)[:,None]*ax; r-=rad*(.16*cu_)[:,None]
    ctr_=np.array([0,np.median(r[hem>.5][:,1]) if (hem>.5).any() else 0]); r[:,:2]-=(r[:,:2]-ctr_)*(.055*hem)[:,None]
    zz=r[:,2]-(zb+.075); wd=.125-np.clip((zz-.05)/.10,0,1)*.045; sdf=np.minimum(np.minimum(wd-np.abs(r[:,0]),zz),.155-zz); front=(r[:,1]<ctr_[1]-.02)&(~arms); poche=np.where(front,np.clip(sdf/.02,-1,1),-1); r[:,1]-=.0045*np.clip(sdf/.008,0,1)*front
    ob.data.vertices.foreach_set('co',r.ravel()); ob.data.update()
    for n_,v_ in(('cote',cote),('angle',ang),('poche',poche)): a_=ob.data.attributes.new(n_,'FLOAT','POINT'); a_.data.foreach_set('value',v_.astype(np.float32))
    # l'encolure : un vrai bourrelet cousu le long du bord
    adj={}
    for (a_,b_),x in cnt.items():
        if x==1 and r[a_,2]>nk[2]-.14 and r[b_,2]>nk[2]-.14 and abs(r[a_,0])<.16: adj.setdefault(a_,[]).append(b_); adj.setdefault(b_,[]).append(a_)
    if adj:
        st_=next(iter(adj)); loop=[st_]; prev=None
        while True:
            nx=[v for v in adj[loop[-1]] if v!=prev]; prev=loop[-1]
            if not nx or nx[0]==st_ or len(loop)>2000: break
            loop.append(nx[0])
        q=r[loop].copy()
        for _ in range(12): q=q*.5+(np.roll(q,1,0)+np.roll(q,-1,0))*.25
        vs=[]; fs=[]; nl=len(q); c0=q.mean(0); nr=10
        for i in range(nl):
            t=q[(i+1)%nl]-q[i-1]; t/=np.linalg.norm(t)+1e-9; o_=(q[i]-c0)*np.array([1,1,0]); o_/=np.linalg.norm(o_)+1e-9; up=np.cross(t,o_); up/=np.linalg.norm(up)+1e-9; up=up if up[2]>0 else -up
            for j in range(nr): b_=2*math.pi*j/nr; vs.append(q[i]+up*.004+o_*math.cos(b_)*.0052+up*math.sin(b_)*.0098)
        for i in range(nl):
            for j in range(nr): a_,b_=i*nr+j,i*nr+(j+1)%nr; c_,d_=((i+1)%nl)*nr+j,((i+1)%nl)*nr+(j+1)%nr; fs.append((a_,b_,d_,c_))
        co_=bpy.data.objects.new('Encolure',bpy.data.meshes.new('Encolure')); co_.data.from_pydata([tuple(v) for v in vs],[],fs); col.objects.link(co_); co_.data.polygons.foreach_set('use_smooth',[True]*len(fs)); d,ix=kd.query(np.array(vs),k=4); W4=[]
        for dd,ii in zip(d,ix):
            w=1/(dd+.004)**2; w/=w.sum(); m_={}
            for a_,x in zip(ii,w):
                for b_,v in W[a_].items(): m_[b_]=m_.get(b_,0)+v*x
            W4.append(m_)
        bind(co_,W4,L['arm']); co_.data.materials.append(ob.data.materials[0]); L['collar']=co_
    # capuche posée sur les épaules
    vs=[]; fs=[]; na,nr=72,20; nc=np.array([0,nk[1]+.012,nk[2]+.018]); rg=np.random.default_rng(5)
    for i in range(na+1):
        a=math.radians(-158+316*i/na); bk=(1+math.cos(a))/2; fr=1-bk                       # a=0 : nuque
        dx,dy=math.sin(a),math.cos(a); R=.068+.020*bk; cx=nc+np.array([dx*R*1.04,dy*R*.98-.004,-.010-.085*fr**1.6+.012*bk])
        for j in range(nr):
            b=2*math.pi*j/nr; w=.022+.030*bk; h=.020+.022*bk; o_=np.array([dx,dy,0])*math.cos(b)*w+np.array([0,0,1])*math.sin(b)*h
            o_=o_+np.array([dx,dy,0])*.026*bk-np.array([0,0,1])*.030*bk*max(0,math.cos(b)); n_=.0035*math.sin(a*7+b*2)+.0025*math.sin(a*13-b*3+1); o_*=1+n_/.03; vs.append(cx+o_)
    for i in range(na):
        for j in range(nr): a,b=i*nr+j,i*nr+(j+1)%nr; fs.append((a,b,b+nr,a+nr))
    for i in(0,na): c_=len(vs); vs.append(np.mean(vs[i*nr:(i+1)*nr],0)); fs+=[(c_,i*nr+(j+1)%nr,i*nr+j) if i==0 else (c_,i*nr+j,i*nr+(j+1)%nr) for j in range(nr)]
    h=bpy.data.objects.new('Capuche',bpy.data.meshes.new('Capuche')); h.data.from_pydata([tuple(v) for v in vs],[],fs); col.objects.link(h); h.data.polygons.foreach_set('use_smooth',[True]*len(fs)); h.data.update()
    d,ix=kd.query(np.array(vs),k=6); W3=[]
    for dd,ii in zip(d,ix):
        w=1/(dd+.03)**2; w/=w.sum(); q={}
        for a,x in zip(ii,w):
            for b,v in W[a].items(): q[b]=q.get(b,0)+v*x
        W3.append(q)
    bind(h,W3,L['arm']); m=h.modifiers.new('Lisse','SUBSURF'); m.render_levels=1; h.data.materials.append(L['hoodie'].data.materials[0]); L['hood']=h
    # cordons
    cd=N('Cordon'); cd.set(Base_Color=(.62,.60,.56,1),Roughness=.8)
    for sx in(1,-1):
        cu=bpy.data.curves.new('Cordon','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0021; sp=cu.splines.new('BEZIER'); y=vs[0][1] if False else nk[1]-.095
        from mathutils.bvhtree import BVHTree
        hb=BVHTree.FromPolygons([tuple(v) for v in r],[tuple(q.vertices) for q in ob.data.polygons]); sf=lambda x,z,k=.0035:(x,(hb.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))[0] or Vector((0,y,0)))[1]-k,z)
        zc=max(nk[2]-.12+i*.004 for i in range(40) if hb.ray_cast(Vector((.022*sx,-1,nk[2]-.12+i*.004)),Vector((0,1,0)),.95)[0]); pts=[sf(.022*sx,zc-.012,-.004),sf(.023*sx,zc-.020,.004),sf(.026*sx,zc-.060),sf(.031*sx,zc-.110),sf(.029*sx,zc-.165+.014*sx)]; sp.bezier_points.add(len(pts)-1)
        for b,q in zip(sp.bezier_points,pts): b.co=q; b.handle_left_type=b.handle_right_type='AUTO'
        me_=N('Embout'+str(sx)); me_.set(Base_Color=(.55,.55,.53,1),Metallic=1.,Roughness=.3)
        for p_,r_,l_ in((pts[-1],.0029,.013),):
            bpy.ops.mesh.primitive_cylinder_add(radius=r_,depth=l_,location=p_); e_=bpy.context.object; [k_.objects.unlink(e_) for k_ in list(e_.users_collection)]; col.objects.link(e_); e_.data.materials.append(me_.m); boneparent(e_,L['arm'],'spine01')
        bpy.ops.mesh.primitive_torus_add(location=pts[1],rotation=(math.pi/2-.35,0,0),major_radius=.0050,minor_radius=.0013); e_=bpy.context.object; [k_.objects.unlink(e_) for k_ in list(e_.users_collection)]; col.objects.link(e_); e_.data.materials.append(me_.m); boneparent(e_,L['arm'],'spine01')
        o=bpy.data.objects.new('Cordon',cu); col.objects.link(o); cu.materials.append(cd.m); boneparent(o,L['arm'],'spine01')
def fleece(c=(.085,.105,.165)):
    m=N('Molleton'); co=m.n('ShaderNodeTexCoord').outputs['Object']; a=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=900.,i_Detail=2.).outputs[0]; b=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=14.,i_Detail=5.).outputs[0]; wr_=m.n('ShaderNodeTexNoise',i_Vector=m.n('ShaderNodeMapping',i_Vector=co,i_Scale=(1.6,1.6,.7)).outputs[0],i_Scale=9.,i_Detail=3.,i_Distortion=1.2).outputs[0]
    at=lambda n:m.n('ShaderNodeAttribute',attribute_name=n).outputs['Fac']; ct=at('cote'); rib=m.math('MULTIPLY',m.math('SINE',m.math('MULTIPLY',at('angle'),1450.)),ct); seam=m.math('SUBTRACT',1.,m.math('MINIMUM',m.math('MULTIPLY',m.math('ABSOLUTE',m.math('SUBTRACT',at('poche'),.22)),9.),1.)); lim=m.math('MULTIPLY',m.math('MULTIPLY',ct,m.math('SUBTRACT',1.,ct)),4.); line=m.math('MAXIMUM',seam,lim)
    c1=m.mix(b,tuple(x*.8 for x in c),tuple(x*1.25 for x in c)); c1=m.mix(m.math('MULTIPLY',a,.35),c1,(.3,.34,.42)); c1=m.mix(m.math('MULTIPLY',line,.55),c1,tuple(x*.35 for x in c)); c1=m.mix(m.math('MULTIPLY',m.math('MAXIMUM',m.math('MULTIPLY',rib,-1.),0.),.45),c1,tuple(x*.4 for x in c))
    h=m.math('ADD',m.math('ADD',m.math('MULTIPLY',a,.30),b),m.math('SUBTRACT',m.math('MULTIPLY',wr_,1.5),m.math('SUBTRACT',m.math('MULTIPLY',line,1.1),m.math('MULTIPLY',rib,.45)))); m.set(Base_Color=c1,Roughness=.95,Sheen_Weight=.45,Sheen_Roughness=.5,Normal=m.bump(h,.55,.0024)); return m.m
