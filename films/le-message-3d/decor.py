"""Le salon, la porte d'entrée et les objets. Léa se tient à l'origine, face à la porte (vers -y). Unités : mètres."""
import bpy, bmesh, math, numpy as np
from mathutils import Vector, Matrix
from lea import N
COL=None
def link(o): (COL or bpy.context.scene.collection).objects.link(o); return o
def box(name,p,s,mat,bev=.004,seg=2,parent=None,rot=None):
    me=bpy.data.meshes.new(name); b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=s,verts=b.verts)
    if bev: bmesh.ops.bevel(b,geom=b.edges[:],offset=min(bev,min(s)*.45),segments=seg,affect='EDGES',profile=.6)
    b.to_mesh(me); b.free(); o=link(bpy.data.objects.new(name,me)); o.location=p; me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=.6)
    if rot: o.rotation_euler=rot
    if parent: o.parent=parent
    return o
def lathe(name,prof,p,mat,seg=48,parent=None,rot=None,cap=True):
    vs=[];fs=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: vs.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(n-1): a=i*n+j; b=((i+1)%seg)*n+j; fs.append((a,b,b+1,a+1))
    if cap:
        for j in(0,n-1):
            if prof[j][0]>1e-4: f=[i*n+j for i in range(seg)]; fs.append(f[::-1] if j==0 else f)
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=.7)
    o=link(bpy.data.objects.new(name,me)); o.location=p
    if rot: o.rotation_euler=rot
    if parent: o.parent=parent
    return o
def tube(name,pts,r,mat,parent=None,cyc=False):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=6; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u=cyc
    for b,q in zip(sp.bezier_points,pts): b.co=q; b.handle_left_type=b.handle_right_type='AUTO'
    cu.materials.append(mat); o=link(bpy.data.objects.new(name,cu))
    if parent: o.parent=parent
    return o

# ---------- matières ----------
def wood(name,a,b,scale=1.,rough=.45,axis='Z',gloss=.2):
    m=N(name); co=m.n('ShaderNodeTexCoord').outputs['Object']; oi=m.n('ShaderNodeObjectInfo').outputs['Random']
    st={'Z':(9,9,.9),'X':(.9,9,9),'Y':(9,.9,9)}[axis]; mp=m.n('ShaderNodeMapping',i_Vector=co,i_Scale=tuple(v*scale for v in st)); m.t.links.new(m.n('ShaderNodeCombineXYZ',i_0=m.math('MULTIPLY',oi,30.),i_1=oi,i_2=m.math('MULTIPLY',oi,7.)).outputs[0],mp.inputs['Location'])
    n1=m.n('ShaderNodeTexNoise',i_Vector=mp.outputs[0],i_Scale=2.2,i_Detail=8.,i_Roughness=.62,i_Distortion=1.1).outputs[0]
    w=m.n('ShaderNodeTexWave',i_Vector=mp.outputs[0],i_Scale=1.1,i_Distortion=7.,i_Detail=4.).outputs[1]; mp2=m.n('ShaderNodeMapping',i_Vector=co,i_Scale=tuple(v*scale*14 for v in st)); pores=m.n('ShaderNodeTexNoise',i_Vector=mp2.outputs[0],i_Scale=3.,i_Detail=3.).outputs[0]
    f=m.math('ADD',m.math('MULTIPLY',n1,.7),m.math('MULTIPLY',w,.3)); c=m.ramp(f,[(.25,a),(.55,tuple((x+y)/2 for x,y in zip(a,b))),(.8,b)]); c=m.mix(m.ramp(pores,[(.32,(.75,.75,.75)),(.45,(0,0,0))]),c,tuple(x*.35 for x in a))
    dirt=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=2.3,i_Detail=6.).outputs[0]; c=m.mix(m.math('MULTIPLY',dirt,.5),c,tuple(x*.5 for x in a),'MULTIPLY')
    m.set(Base_Color=c,Roughness=m.math('ADD',rough-.12,m.math('MULTIPLY',n1,.3)),Coat_Weight=gloss,Coat_Roughness=.25,Normal=m.bump(m.math('ADD',f,m.math('MULTIPLY',pores,.6)),.28,.0015)); return m.m
def paint(name,c,rough=.5,chip=0.):
    m=N(name); co=m.n('ShaderNodeTexCoord').outputs['Object']; n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=5.,i_Detail=8.,i_Roughness=.65).outputs[0]; k=m.mix(n,tuple(x*.72 for x in c),tuple(min(1,x*1.15) for x in c))
    m.set(Base_Color=k,Roughness=m.math('ADD',rough-.1,m.math('MULTIPLY',n,.25)),Normal=m.bump(n,.12,.002)); return m.m
def metal(name,c,rough=.28):
    m=N(name); co=m.n('ShaderNodeTexCoord').outputs['Object']; n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=28.,i_Detail=9.,i_Roughness=.7).outputs[0]
    m.set(Base_Color=m.mix(m.ramp(n,[(.42,(0,0,0)),(.7,(1,1,1))]),c,tuple(x*.28 for x in c)),Metallic=1.,Roughness=m.math('ADD',rough-.1,m.math('MULTIPLY',n,.42)),Normal=m.bump(n,.12,.0006)); return m.m
def plastic(name,c,rough=.4): m=N(name); co=m.n('ShaderNodeTexCoord').outputs['Object']; n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=260.,i_Detail=2.).outputs[0]; m.set(Base_Color=(*c,1),Roughness=rough,Normal=m.bump(n,.1,.0004)); return m.m
def glow(name,c,e):
    m=N(name); m.set(Base_Color=(*[x*.1 for x in c],1),Emission_Color=(*c,1)); m.p.inputs['Emission Strength'].default_value=e; return m.m
def wallpaper():
    m=N('Papier peint'); co=m.n('ShaderNodeNewGeometry').outputs['Position']; s=m.n('ShaderNodeSeparateXYZ',i_0=co); h=m.math('ADD',s.outputs[0],s.outputs[1])
    st=m.math('PINGPONG',h,.075); st=m.math('DIVIDE',st,.075); stripe=m.math('SMOOTH_MIN',m.math('MULTIPLY',m.math('ABSOLUTE',m.math('SUBTRACT',st,.5)),9.),1.,.3)
    # motif : rosaces décalées
    u=m.math('SUBTRACT',m.math('FRACT',m.math('DIVIDE',h,.15)),.5); row=m.math('DIVIDE',s.outputs[2],.21); v=m.math('SUBTRACT',m.math('FRACT',row),.5); r=m.math('SQRT',m.math('ADD',m.math('MULTIPLY',u,u),m.math('MULTIPLY',v,v))); a=m.math('ARCTAN2',v,u)
    pet=m.math('ADD',.20,m.math('MULTIPLY',.12,m.math('COSINE',m.math('MULTIPLY',a,6.)))); mot=m.math('SMOOTH_MIN',m.math('MULTIPLY',m.math('ABSOLUTE',m.math('SUBTRACT',r,pet)),16.),1.,.2)
    n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=1.6,i_Detail=9.,i_Roughness=.68).outputs[0]; fine=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=300.,i_Detail=2.).outputs[0]
    c=m.mix(stripe,(.17,.19,.16),(.30,.31,.25)); c=m.mix(m.math('MULTIPLY',m.math('SUBTRACT',1.,mot),.75),c,(.44,.39,.25)); c=m.mix(m.ramp(n,[(.38,(1,1,1)),(.62,(0,0,0))]),c,(.10,.075,.045),'MULTIPLY'); c=m.mix(m.math('MULTIPLY',n,.35),c,(.20,.13,.07))
    m.set(Base_Color=c,Roughness=.82,Normal=m.bump(m.math('ADD',m.math('MULTIPLY',mot,.4),m.math('MULTIPLY',fine,.5)),.25,.0008)); return m.m
def floor():
    m=N('Parquet'); co=m.n('ShaderNodeNewGeometry').outputs['Position']; mp=m.n('ShaderNodeMapping',i_Vector=co,i_Rotation=(0,0,math.pi/2)).outputs[0]
    b=m.n('ShaderNodeTexBrick',i_Vector=mp,i_Scale=1.,i_Color1=(0,0,0,1),i_Color2=(1,1,1,1),i_Mortar=(.5,.5,.5,1)); b.offset=.37; b.inputs['Mortar Size'].default_value=.0016; b.inputs['Brick Width'].default_value=1.35; b.inputs['Row Height'].default_value=.115; b.inputs['Mortar Smooth'].default_value=.2
    rid=b.outputs[0]; of=m.n('ShaderNodeVectorMath',operation='ADD',i_0=co); m.t.links.new(m.n('ShaderNodeCombineXYZ',i_0=m.math('MULTIPLY',rid,13.),i_1=m.math('MULTIPLY',rid,5.)).outputs[0],of.inputs[1])
    g=m.n('ShaderNodeMapping',i_Vector=of.outputs[0],i_Scale=(26,1.6,1)).outputs[0]; n=m.n('ShaderNodeTexNoise',i_Vector=g,i_Scale=1.4,i_Detail=9.,i_Roughness=.66,i_Distortion=.8).outputs[0]
    c=m.ramp(n,[(.28,(.045,.020,.010)),(.52,(.125,.058,.026)),(.75,(.21,.105,.048))]); c=m.mix(m.math('MULTIPLY',rid,.55),c,(.09,.04,.02),'MULTIPLY'); c=m.mix(b.outputs[1],c,(.006,.004,.003)); d=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=2.1,i_Detail=8.).outputs[0]; sc=m.n('ShaderNodeTexNoise',i_Vector=m.n('ShaderNodeMapping',i_Vector=co,i_Scale=(40,4,1),i_Rotation=(0,0,.5)).outputs[0],i_Scale=3.,i_Detail=4.).outputs[0]
    m.set(Base_Color=c,Roughness=m.math('ADD',.16,m.math('ADD',m.math('MULTIPLY',d,.36),m.math('MULTIPLY',sc,.14))),Normal=m.bump(m.math('SUBTRACT',m.math('MULTIPLY',n,.35),m.math('MULTIPLY',b.outputs[1],1.6)),.35,.002)); return m.m
def rug():
    m=N('Tapis'); co=m.n('ShaderNodeTexCoord').outputs['Object']; s=m.n('ShaderNodeSeparateXYZ',i_0=co); r=m.math('SQRT',m.math('ADD',m.math('MULTIPLY',s.outputs[0],s.outputs[0]),m.math('MULTIPLY',s.outputs[1],s.outputs[1]))); n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=140.,i_Detail=3.).outputs[0]
    c=m.ramp(m.math('ADD',r,m.math('MULTIPLY',n,.03)),[(.0,(.16,.02,.018)),(.45,(.13,.016,.016)),(.62,(.30,.20,.10)),(.66,(.12,.014,.014)),(.90,(.10,.012,.012)),(.93,(.28,.19,.10))]); c=m.mix(m.math('MULTIPLY',n,.5),c,(.03,.008,.008)); m.set(Base_Color=c,Roughness=1.,Sheen_Weight=.05,Normal=m.bump(n,.8,.006)); return m.m

def wall(M,x0,y0,x1,y1,H=2.65):
    """Un pan de mur : papier peint, lambris à panneaux, plinthe, cimaise, corniche. L'intérieur est à gauche du sens de marche."""
    L=math.hypot(x1-x0,y1-y0); root=link(bpy.data.objects.new('Mur',None)); root.location=(x0,y0,0); root.rotation_euler.z=math.atan2(y1-y0,x1-x0)
    box('Mur',(L/2,-.05,H/2),(L,.1,H),M['wall'],0,parent=root); box('Plinthe',(L/2,.012,.07),(L,.024,.14),M['trim'],.006,parent=root); box('Cimaise',(L/2,.018,.98),(L,.036,.05),M['trim'],.012,3,parent=root); box('Corniche',(L/2,.035,H-.05),(L,.07,.10),M['trim'],.03,4,parent=root); box('Lambris',(L/2,.004,.55),(L,.012,.82),M['trim'],.0,parent=root)
    n=max(1,round(L/.52)); w=L/n
    for i in range(n):
        cx=(i+.5)*w; a,b=w-.12,.62
        for p,s in(((cx,.014,.24),(a,.018,.022)),((cx,.014,.24+b),(a,.018,.022)),((cx-a/2,.014,.24+b/2),(.022,.018,b)),((cx+a/2,.014,.24+b/2),(.022,.018,b))): box('Moulure',p,s,M['trim'],.007,3,parent=root)
    return root

def door(M):
    """La porte d'entrée, dans le mur y=-1.55, vue depuis +y. Gond à droite de l'image, poignée à gauche."""
    D=link(bpy.data.objects.new('Porte',None)); D.location=(0,-1.55,0); W_,H_=.90,2.06; gap=.026
    st=.115; mid=.92
    def slab(x0,x1,z0,z1,mat=None,d=.044,y=0): return box('Bois',((x0+x1)/2,y,(z0+z1)/2),(x1-x0,d,z1-z0),mat or M['door'],.003,2,parent=D)
    slab(-W_/2,-W_/2+st,gap,H_); slab(W_/2-st,W_/2,gap,H_); slab(-.05,.05,gap,H_)
    for z0,z1 in((gap,gap+.21),(mid-.07,mid+.09),(H_-.13,H_)):
        for a,b in((-W_/2+st,-.05),(.05,W_/2-st)): slab(a,b,z0,z1,M['doorx'])
    for a,b in((-W_/2+st,-.05),(.05,W_/2-st)):
        for z0,z1 in((gap+.21,mid-.07),(mid+.09,H_-.13)):
            slab(a-.01,b+.01,z0-.01,z1+.01,d=.014); o=box('Panneau',((a+b)/2,.012,(z0+z1)/2),(b-a-.05,.020,z1-z0-.05),M['door'],.016,4,parent=D)
            for p,s in((((a+b)/2,.017,z0+.008),(b-a,.016,.016)),(((a+b)/2,.017,z1-.008),(b-a,.016,.016)),((a+.008,.017,(z0+z1)/2),(.016,.016,z1-z0)),((b-.008,.017,(z0+z1)/2),(.016,.016,z1-z0))): box('Moulure',p,s,M['door'],.007,3,parent=D)
    # encadrement
    for sx in(-1,1): box('Montant',(sx*(W_/2+.065),.0,1.05),(.12,.13,2.13),M['trim'],.012,3,parent=D); box('Butee',(sx*(W_/2+.004),-.03,1.03),(.012,.03,2.06),M['trim'],.002,parent=D)
    box('Linteau',(0,0,H_+.075),(W_+.25,.13,.13),M['trim'],.012,3,parent=D);
    # quincaillerie, côté gauche de l'image (x<0)... la caméra regarde vers -y : la gauche de l'image est +x
    hx=W_/2-.062; hz=1.0; br=M['brass']
    box('Platine',(hx,.026,hz-.035),(.046,.007,.235),br,.003,3,parent=D); lathe('Rosace',[(0,0),(.019,0),(.019,.004),(.012,.009),(.011,.024),(0,.024)],(hx,.028,hz),br,parent=D,rot=(-math.pi/2,0,0))
    piv=link(bpy.data.objects.new('Poignee',None)); piv.parent=D; piv.location=(hx,.052,hz)
    lv=tube('Bequille',[(0,-.012,0),(0,.006,0),(-.012,.013,0),(-.05,.014,.002),(-.100,.012,-.002),(-.126,.006,.001)],.0088,br,piv); lv.data.use_fill_caps=True; lathe('Bout',[(.0089*math.sin(i*math.pi/16),-.0089*math.cos(i*math.pi/16)) for i in range(17)],(-.126,.006,.001),br,32,piv)
    k=M['hole']; lathe('Serrure',[(0,0),(.0052,0),(.0052,.0012),(0,.0012)],(hx,.0296,hz-.088),k,24,D,(-math.pi/2,0,0)); box('Serrure',(hx,.0302,hz-.100),(.0048,.0012,.02),k,0,parent=D)
    for z in(hz+.068,hz-.138): lathe('Vis',[(0,0),(.0046,0),(.0036,.002),(0,.0023)],(hx,.029,z),M['steel'],20,D,(-math.pi/2,0,0)); box('Fente',(hx,.0312,z),(.0072,.0006,.0011),k,0,parent=D,rot=(0,.6,0))
    # judas, chaîne
    lathe('Judas',[(0,.0),(.0155,0),(.0155,.003),(.0125,.0062),(.0085,.0062),(.0078,.0028),(0,.0022)],(0,.022,1.52),br,40,D,(-math.pi/2,0,0)); lathe('Lentille',[(0,.0042),(.0035,.0038),(.0076,.0020)],(0,.0225,1.52),M['glass'],32,D,(-math.pi/2,0,0),False)
    cz=hz+.19; box('Rail',(hx-.030,.026,cz),(.13,.008,.019),br,.003,3,parent=D); box('RailFente',(hx-.030,.0305,cz),(.108,.0012,.006),k,.0005,parent=D); box('Butoir',(W_/2+.05,.071,cz),(.034,.012,.045),br,.004,3,parent=D)
    A_=Vector((hx-.012,.037,cz)); B_=Vector((W_/2+.045,.082,cz)); n=17; sag=.040; f=lambda u:A_.lerp(B_,u)+Vector((0,.010*math.sin(math.pi*u),-4*sag*u*(1-u)))
    from mathutils import Quaternion
    for i in range(n):
        u=(i+.5)/n; p=f(u); t=(f(min(1,u+.02))-f(max(0,u-.02))).normalized(); bpy.ops.mesh.primitive_torus_add(major_radius=.0042,minor_radius=.00115,major_segments=20,minor_segments=8); o=bpy.context.object; o.name='Maillon'
        for c in list(o.users_collection): c.objects.unlink(o)
        link(o); o.data.materials.append(br); o.scale=(1.5,.9,1); o.parent=D; o.location=p; o.rotation_mode='QUATERNION'; o.rotation_quaternion=t.to_track_quat('X','Z')@Quaternion((1,0,0),math.pi/2*(i%2)+.4)
        for q in o.data.polygons: q.use_smooth=True
    return dict(door=D,handle=piv)

def lampe(M,p):
    R=link(bpy.data.objects.new('Lampe',None)); R.location=p
    lathe('Pied',[(0,0),(.075,0),(.078,.008),(.070,.018),(.030,.028),(.022,.045),(.036,.085),(.055,.130),(.050,.180),(.024,.225),(.014,.245),(.013,.29),(0,.29)],(0,0,0),M['ceram'],64,R)
    s=lathe('AbatJour',[(.160,.27),(.105,.47)],(0,0,0),M['shade'],72,R,cap=False); s.modifiers.new('e','SOLIDIFY').thickness=.0015
    for r,z in((.160,.27),(.105,.47)): bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.0028,major_segments=72,minor_segments=8); o=bpy.context.object; o.location=(0,0,z); [c.objects.unlink(o) for c in list(o.users_collection)]; link(o); o.parent=R; o.data.materials.append(M['trimcloth'])
    b=lathe('Ampoule',[(0,.30),(.013,.30),(.016,.32),(.030,.355),(.028,.378),(.012,.394),(0,.396)],(0,0,0),M['bulb'],32,R); b.visible_shadow=False
    l=bpy.data.lights.new('LumiereLampe','POINT'); l.energy=60; l.color=(1,.62,.30); l.shadow_soft_size=.035; o=link(bpy.data.objects.new('LumiereLampe',l)); o.parent=R; o.location=(0,0,.36); return l
SEG={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg'}
def digits(txt,p,h,on,off,parent,rot=None):
    R=link(bpy.data.objects.new('Heure',None)); R.parent=parent; R.location=p; w=h*.55; t=h*.12; x=0
    if rot: R.rotation_euler=rot
    for ch in txt:
        if ch==':':
            for z in(h*.3,h*.7): box('pt',(x+t*.6,0,z),(t,.0012,t),on,.0002,1,R)
            x+=t*2.6; continue
        q={'a':(w/2,h,1),'g':(w/2,h/2,1),'d':(w/2,0,1),'f':(0,h*.75,0),'b':(w,h*.75,0),'e':(0,h*.25,0),'c':(w,h*.25,0)}
        for k,(a,z,hz) in q.items(): box('seg',(x+a,0 if k in SEG[ch] else .0004,z),((w-t*1.2) if hz else t,.0012,t if hz else (h/2-t*1.2)),on if k in SEG[ch] else off,.0004,1,R)
        x+=w+t*2.2
    return R
def objets(M,z):
    """Répondeur, réveil, téléphone, sur la table (face vers -y)."""
    T=link(bpy.data.objects.new('Table',None))
    A_=link(bpy.data.objects.new('Repondeur',None)); A_.parent=T; A_.location=(.06,-.02,z); g=M['grey']; box('Boitier',(0,0,.026),(.235,.165,.052),g,.007,3,A_); box('Trappe',(-.03,.012,.0535),(.12,.075,.004),M['smoke'],.0015,2,A_)
    for i in range(7): box('Grille',(-.085+i*.008,-.083,.026),(.0032,.002,.028),M['hole'],.0004,1,A_)
    box('Fenetre',(.022,-.0832,.030),(.040,.002,.024),M['hole'],.001,1,A_); digits('1',(.026,-.0848,.0225),.015,M['green'],M['hole'],A_)
    led=lathe('Voyant',[(0,0),(.0042,0),(.0042,.0018),(.003,.0038),(0,.0045)],(.072,-.0825,.034),M['led'],24,A_,(math.pi/2,0,0)); [box('Touche',(.035+i*.019,-.0835,.013),(.015,.004,.008),M['key'],.001,2,A_) for i in range(4)]
    C=link(bpy.data.objects.new('Reveil',None)); C.parent=T; C.location=(.34,-.05,z); C.rotation_euler.z=.22; box('Boitier',(0,0,.034),(.165,.075,.068),M['black'],.010,4,C); box('Vitre',(0,-.0372,.036),(.145,.003,.048),M['smoke'],.0012,2,C); digits('23:51',(-.058,-.0395,.0185),.034,M['red'],M['hole'],C)
    return T
def table(M,p):
    T=objets(M,.742); T.location=p; w=M['wood']; box('Plateau',(.06,0,.726),(1.12,.46,.032),M['woodx'],.007,4,T); box('Ceinture',(.06,-.19,.665),(.98,.018,.09),M['woodx'],.003,2,T); box('Ceinture',(.06,.19,.665),(.98,.018,.09),M['woodx'],.003,2,T); box('Tiroir',(.06,-.200,.665),(.40,.012,.066),M['woodx'],.004,3,T); lathe('Bouton',[(0,0),(.006,0),(.006,.010),(.013,.016),(.012,.024),(0,.027)],(.06,-.205,.665),M['brass'],32,T,(math.pi/2,0,0))
    for x in(-.44,.56):
        for y in(-.18,.18): lathe('Pied',[(0,0),(.013,0),(.016,.03),(.014,.05),(.020,.30),(.026,.50),(.018,.53),(.027,.56),(.027,.62)],(x,y,0),w,28,T); box('Pied',(x,y,.665),(.05,.05,.09),w,.004,2,T)
    return T
def materials():
    M={}; M['wall']=wallpaper(); M['trim']=paint('Boiserie',(.235,.225,.195),.42); M['floor']=floor(); M['ceil']=paint('Plafond',(.075,.072,.066),.9); M['door']=wood('Porte',(.045,.017,.008),(.17,.072,.030),1.,.42); M['doorx']=wood('PorteX',(.045,.017,.008),(.17,.072,.030),1.,.42,'X')
    M['wood']=wood('Noyer',(.035,.014,.007),(.13,.055,.024),1.4,.36); M['woodx']=wood('NoyerX',(.035,.014,.007),(.13,.055,.024),1.4,.32,'X',.4); M['brass']=metal('Laiton',(.78,.50,.20)); M['steel']=metal('Acier',(.6,.6,.58)); M['hole']=plastic('Noir',(.003,.003,.003),.7); M['black']=plastic('PlastiqueNoir',(.012,.012,.014),.32); M['grey']=plastic('PlastiqueGris',(.16,.155,.145),.42); M['key']=plastic('Touches',(.42,.40,.36),.45)
    m=N('Fumee'); m.set(Base_Color=(.004,.004,.005,1),Roughness=.08,Coat_Weight=1.); M['smoke']=m.m; m=N('Verre'); m.set(Base_Color=(.02,.03,.03,1),Roughness=.03,Coat_Weight=1.); M['glass']=m.m
    M['ceram']=(lambda m:(m.set(Base_Color=(.05,.085,.075,1),Roughness=.16,Coat_Weight=.8),m.m)[1])(N('Ceramique')); M['red']=glow('Chiffres',(1,.03,.015),9.); M['led']=glow('Voyant',(1,.02,.01),30.); M['green']=glow('Compteur',(.35,1,.25),2.); M['bulb']=glow('Ampoule',(1,.60,.28),60.); M['trimcloth']=plastic('Galon',(.30,.20,.10),.9)
    m=N('AbatJour'); co=m.n('ShaderNodeTexCoord').outputs['Object']; n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=240.,i_Detail=2.).outputs[0]; tr=m.n('ShaderNodeBsdfTranslucent',i_Color=(.62,.30,.11,1)); mx=m.n('ShaderNodeMixShader',i_0=.62); m.set(Base_Color=m.mix(n,(.50,.33,.17),(.62,.43,.23)),Roughness=.9); m.t.links.new(m.p.outputs[0],mx.inputs[1]); m.t.links.new(tr.outputs[0],mx.inputs[2]); m.t.links.new(mx.outputs[0],m.out.inputs[0]); M['shade']=m.m; M['rug']=rug(); return M
def salon(M):
    """x -2.3..2.5, y -1.5..4.4"""
    X0,X1,Y0,Y1,H=-2.3,2.5,-1.5,4.4,2.65
    box('Sol',((X0+X1)/2,(Y0+Y1)/2-.3,-.05),(X1-X0+.4,Y1-Y0+1.2,.1),M['floor'],0); box('Plafond',((X0+X1)/2,(Y0+Y1)/2,H+.05),(X1-X0+.3,Y1-Y0+.3,.1),M['ceil'],0)
    wall(M,X1,Y1,-.35,Y1); wall(M,X1,Y0,X1,Y1); wall(M,X0,Y1,X0,1.6) if False else None
    wall(M,X0,2.35,X0,.95) if False else None
    # mur de gauche, avec la fenêtre
    wall(M,X0,Y1+.0,X0,Y0)
    # mur de la porte
    wall(M,X0,Y0,-.57,Y0); wall(M,.57,Y0,X1,Y0); box('Dessus',(0,Y0-.05,2.42),(1.16,.1,.48),M['wall'],0)
    # fond à gauche : l'embrasure noire de l'escalier
    wall(M,-1.35,Y1,X0,Y1); box('Dessus',(-.85,Y1+.05,2.40),(1.02,.1,.52),M['wall'],0)
    for x in(-1.38,-.32): box('Montant',(x,Y1+.03,1.07),(.09,.14,2.14),M['trim'],.01,3)
    box('Linteau',(-.85,Y1+.03,2.17),(1.16,.14,.09),M['trim'],.01,3)
    for i in range(12): box('Marche',(-.85,Y1+.35+i*.25,.09+i*.18),(1.0,.27,.18),M['wood'],.008,3)
    for x in(-1.42,-.28): box('Cage',(x,Y1+1.7,1.6),(.1,3.4,4.),M['wall'],0)
    box('CageHaut',(-.85,Y1+1.6,3.4),(1.4,3.6,.1),M['ceil'],0); box('CageFond',(-.85,Y1+3.4,2.),(1.4,.1,4.),M['wall'],0)
    r=box('Tapis',(.15,1.55,.006),(2.3,1.7,.012),M['rug'],.004)
    # cadre au portrait
    P=link(bpy.data.objects.new('Portrait',None)); P.location=(1.02,Y1-.035,1.62)
    for p,s in(((0,0,.30),(.52,.04,.05)),((0,0,-.30),(.52,.04,.05)),((-.235,0,0),(.05,.04,.62)),((.235,0,0),(.05,.04,.62))): box('Cadre',p,s,M['brass'],.014,4,P)
    m=N('Toile'); co=m.n('ShaderNodeTexCoord').outputs['Object']; s=m.n('ShaderNodeSeparateXYZ',i_0=co); 
    def el(cx,cz,rx,rz): return m.math('ADD',m.math('POWER',m.math('DIVIDE',m.math('SUBTRACT',s.outputs[0],cx),rx),2.),m.math('POWER',m.math('DIVIDE',m.math('SUBTRACT',s.outputs[2],cz),rz),2.))
    n=m.n('ShaderNodeTexNoise',i_Vector=co,i_Scale=9.,i_Detail=8.).outputs[0]; c=m.mix(n,(.05,.045,.03),(.11,.085,.05)); c=m.mix(m.ramp(el(0,-.26,.17,.20),[(.8,(1,1,1)),(1.1,(0,0,0))]),c,(.03,.022,.02)); c=m.mix(m.ramp(el(0,.02,.075,.105),[(.7,(1,1,1)),(1.15,(0,0,0))]),c,(.20,.13,.08)); c=m.mix(m.ramp(el(0,.075,.09,.085),[(.75,(1,1,1)),(1.1,(0,0,0))]),c,(.02,.013,.01)); m.set(Base_Color=c,Roughness=.4,Coat_Weight=.5,Normal=m.bump(n,.3,.002)); box('Toile',(0,.008,0),(.44,.01,.58),m.m,0,parent=P)
    T=table(M,(1.05,2.35,0)); lamp=lampe(M,(.86,2.38,.742)); return dict(lamp=lamp,table=T)
