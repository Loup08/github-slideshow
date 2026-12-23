"""Assemble le décor, Léa et la chose dans un seul fichier Blender (une fois), puis pose et calcule chaque image.
   python film.py construire            → film.blend
   python film.py rendre SORTIE plan1:t,plan2:t…  [--res 608] [--spp 16]
   python film.py plan SORTIE A 0 86     → images 0 à 85 du plan A"""
import sys,os,time,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
W=os.environ.get('FILM3D',os.path.join(os.path.dirname(os.path.abspath(__file__)),'sortie')); FPS=24
def area(name,p,at,s,c,sy=None):
    l=bpy.data.lights.new(name,'AREA'); l.energy=0; l.size=s; l.color=c
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new(name,l); bpy.context.scene.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; return o
def construire():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    import lea, chose, decor
    def coll(n): c=bpy.data.collections.new(n); sc.collection.children.link(c); return c
    c=coll('Decor'); decor.COL=c; M=decor.materials(); S=decor.salon(M); D=decor.door(M)
    for n,x in(('JambeG',-.13),('JambeD',.12)): decor.box(n,(x,-1.95,.4),(.085,.10,.8),M['hole'],.03,3)
    c=coll('Couloir'); decor.COL=c; decor.couloir(M); decor.COL=bpy.data.collections['Decor']; decor.spirale((0,0,0),(1,0,0),mat=M['ivoire'])
    for n in('red','green','hole'): M[n].use_fake_user=True
    c=coll('Lea'); L=lea.build(c); L['tail'][0]['pivot']=list(map(float,L['tie']))
    for s,(o,b,p) in L['eyes'].items(): o.name='OeilLea.'+s; o['base']=[v for r in b for v in r]
    L['arm']['nez']=list(map(float,L['nose'])); L['pupil'].id_data.name if False else None
    c=coll('Chose'); T=chose.build(c)
    for s,(o,b,p) in T['eyes'].items(): o.name='OeilChose.'+s
    area('Lune',(-1.3,-1.15,2.15),(0,-.1,1.45),.55,(.42,.58,1)); area('LuneSalle',(-2.1,1.0,1.9),(0,.5,.8),.9,(.35,.52,1)); area('SousPorte',(0,-3.3,.020),(0,0,.016),.62,(1,.60,.28),.03); area('RasPorte',(0,-1.22,.03),(0,-1.55,.5),.8,(1,.58,.26),.05); area('Fond',(1.5,2.9,1.35),(.45,4.4,1.45),.5,(1,.60,.30)); area('Main',(.42,-.55,1.69),(.15,.0,1.37),.12,(.62,.75,1)); area('Rappel',(.35,-.9,.75),(0,-.1,1.45),.5,(1,.60,.34)); area('Contre',(.75,.75,1.85),(0,-.05,1.55),.22,(1,.58,.28)); area('AppointSerrure',(-.35,-.75,1.45),(.39,-1.52,.98),.35,(1,.62,.33))
    area('Eclair',(-4.6,.3,3.4),(.3,1.6,.6),.25,(.70,.82,1)); area('Palier',(-.85,8.9,4.75),(-.85,5,1.2),.6,(.70,.82,1)); area('NeonA',(0,-3.0,2.33),(0,-3.0,0),.5,(1,.78,.46)); area('NeonB',(0,-5.6,2.33),(0,-5.6,0),.5,(1,.78,.46)); area('Dessous',(.05,-.75,.55),(0,-.05,1.45),.45,(1,.66,.36)); area('Visage',(.55,-.95,1.75),(0,-.1,1.42),.5,(.80,.86,1))
    for n,ty in(('RougeLed','POINT'),('Disque','SPOT')):
        l=bpy.data.lights.new(n,ty); l.energy=0; l.color=(1,.05,.03) if n=='RougeLed' else (1,.80,.55); l.shadow_soft_size=.012 if n=='RougeLed' else .002; o=bpy.data.objects.new(n,l); sc.collection.objects.link(o)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=1); o=bpy.context.object; o.name='Larme'; [k_.objects.unlink(o) for k_ in list(o.users_collection)]; bpy.data.collections['Lea'].objects.link(o); m=lea.N('Larme'); m.set(Base_Color=(1,1,1,1),Roughness=.02,Transmission_Weight=1.); o.data.materials.append(m.m); [setattr(q,'use_smooth',True) for q in o.data.polygons]; o.hide_render=True
    w=bpy.data.worlds.new('Monde'); sc.world=w; w.node_tree.nodes['Background'].inputs[0].default_value=(.010,.014,.028,1)
    k=bpy.data.cameras.new('Camera'); k.sensor_fit='VERTICAL'; k.sensor_height=36; o=bpy.data.objects.new('Camera',k); sc.collection.objects.link(o); sc.camera=o; k.dof.use_dof=True; k.clip_start=.02
    e=bpy.data.objects.new('CibleMain',None); sc.collection.objects.link(e); import rig; q=rig.ik(T['arm'],'lowerarm02.R',e,4); q.name='IK'; q.influence=0
    for s in 'LR':
        A_=L['arm']; m=1 if s=='L' else -1; t=bpy.data.objects.new('CibleLea.'+s,None); sc.collection.objects.link(t); p=bpy.data.objects.new('Coude.'+s,None); sc.collection.objects.link(p); p.parent=A_; p.location=(.75*m,.35,.35)
        for b in('upperarm02','lowerarm02'): A_.pose.bones[f'{b}.{s}'].lock_ik_x=A_.pose.bones[f'{b}.{s}'].lock_ik_y=A_.pose.bones[f'{b}.{s}'].lock_ik_z=True
        q=rig.ik(A_,'lowerarm02.'+s,t,4); q.name='IK'; q.influence=0
    bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=W+'/film.blend')

# ---------- outils de temps ----------
cl=lambda v,a=0,b=1:max(a,min(b,v))
def sm(a,b,t): u=cl((t-a)/(b-a)); return u*u*(3-2*u)
def out(a,b,t): u=cl((t-a)/(b-a)); return 1-(1-u)**4
mix=lambda a,b,u:a+(b-a)*u
def dr(t,s,f=1.): return (math.sin(t*.7*f+s*4.1)+.6*math.sin(t*1.33*f+s*2.3)+.35*math.sin(t*2.9*f+s*7.7))/1.95
def h1(n): return (math.sin(n*127.1+11.7)*43758.5453)%1

class Film:
    def __init__(s):
        import rig; s.rig=rig; bpy.ops.wm.open_mainfile(filepath=W+'/film.blend'); O=bpy.data.objects; s.O=O; s.sc=bpy.context.scene; s.dz=O['Lea'].data.bones['eye.L'].head_local.z-1.550; print('hauteur des yeux',round(s.dz+1.55,3)); s.lea=O['Lea']; s.ch=O['Chose']; s.cam=O['Camera']
        s.face=[o for o in bpy.data.collections['Lea'].objects if o.type=='MESH' and o.data.shape_keys]
        s.hand=[c for c in O if c.name.startswith('Poignee')][0]
        s.eyL=[(O['OeilLea.'+k],O['OeilLea.'+k].matrix_basis.copy(),None) for k in 'LR']; s.eyC=[(O['OeilChose.'+k],O['OeilChose.'+k].matrix_basis.copy(),None) for k in 'LR']
        s.bulb=bpy.data.materials['Ampoule'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; s.lamp=O['LumiereLampe'].data
        s.pup=O['OeilLea.L'].data.materials[0].node_tree.nodes['pupille'].outputs[0]
        s.hairs={}
        for n,bone,arm in(('Queue','head',s.lea),('CheveuxChose','head',s.ch)):
            o=O[n]; mw=o.matrix_world.copy(); d=o.data; k=len(d.points); a=np.zeros(k*3,np.float32); d.attributes['position'].data.foreach_get('vector',a); a=a.reshape(-1,3); a=a@np.array(mw.to_3x3()).T+np.array(mw.translation)
            nb=len(d.curves[0].points); a=a.reshape(-1,nb,3); s.hairs[n]=(o,a,arm,arm.data.bones['head'].matrix_local.copy()); o.parent=None; o.matrix_world=Matrix()
    def hang(s,n,k0=.03,k1=.20,sway=(0,0),clamp=None):
        """Les cheveux suivent la tête à la racine, puis pendent à la verticale."""
        o,a,arm,B0=s.hairs[n]; D=arm.matrix_world@arm.pose.bones['head'].matrix@B0.inverted(); R=np.array(D.to_3x3()); T=np.array(D.translation); yaw=np.array(Euler((0,0,D.to_euler().z)).to_matrix())
        root=a[:,:1]@R.T+T; rel=a-a[:,:1]; seg=np.linalg.norm(np.diff(a,axis=1),axis=2); L=np.concatenate([np.zeros((len(a),1)),np.cumsum(seg,1)],1); w=np.clip((L-k0)/(k1-k0),0,1); w=(w*w*(3-2*w))[:,:,None]
        p=root+(rel@R.T)*(1-w)+(rel@yaw.T)*w; p[:,:,0]+=sway[0]*(L**1.5)*3; p[:,:,1]+=sway[1]*(L**1.5)*3
        if clamp is not None: m=(p[:,:,1]<clamp)&(p[:,:,2]<1.50)&(p[:,:,2]<root[:,:,2]-.12); p[:,:,1][m]=clamp+(p[:,:,1][m]-clamp)*.12
        o.data.attributes['position'].data.foreach_set('vector',p.astype(np.float32).ravel()); o.data.update_tag()
    def light(s,**k):
        for n in('Lune','LuneSalle','SousPorte','RasPorte','Rappel','Contre','AppointSerrure','Fond','Main'): s.O[n].data.energy=k.get(n,0); s.O[n].hide_render=k.get(n,0)<=0
        l=k.get('lampe',1); s.lamp.energy=60*l; s.bulb.default_value=60*l
    def camera(s,p,at,lens,focus,f=2.8,roll=0):
        q=(Vector(at)-Vector(p)).to_track_quat('-Z','Y'); s.cam.rotation_mode='QUATERNION'; s.cam.location=p; s.cam.rotation_quaternion=q@Quaternion((0,0,1),math.radians(roll)); s.cam.data.lens=lens; s.cam.data.dof.focus_distance=(Vector(focus)-Vector(p)).length; s.cam.data.dof.aperture_fstop=f
    def show(s,lea,ch,decor=True):
        for n,v in(('Lea',lea),('Chose',ch)): bpy.data.collections[n].hide_render=not v
    def pose_lea(s,t,yaw=0,pitch=0,roll=0,E=None,gx=0,gy=0,lid=0.,pupil=.17,br=0.,sway=(0,0)):
        a=s.lea; g=s.rig; g.reset(a)
        for k,m in(('L',1),('R',-1)): g.rot(a,'clavicle.'+k,y=(-1.5*br)*m); g.rot(a,'upperarm01.'+k,y=41*m,x=4); g.rot(a,'lowerarm01.'+k,x=-10)
        g.rot(a,'spine02',x=-.8*br); g.rot(a,'spine01',x=-.6*br)
        for b,f in(('neck01',.25),('neck02',.25),('head',.5)): g.rot(a,b,x=pitch*f,y=roll*f,z=yaw*f)
        e=dict(E or {}); e['eye-left-closure']=e['eye-right-closure']=cl(.13+lid*.95+max(0,-gy)*.008,0,1.05); l=e['eye-left-closure']; e['eye-left-mid']=e['eye-right-mid']=max(0,4*l*(1-l)) if l>.2 else 4*l*(1-l)*l*5; g.express(s.face,e); g.gaze(s.eyL,gx,gy,1-.06*min(1,lid*1.6)); s.pup.default_value=pupil; bpy.context.view_layer.update(); s.hang('Queue',.02,.10,sway)
    # ---------------------------------------------------------------- plans
    def A(s,t):
        """La porte. Deux ombres de jambes dans la lumière du couloir. On frappe."""
        s.show(0,0); k=sum((.0045*math.exp(-(t-q)*22)*math.sin((t-q)*150) if t>=q else 0) for q in KNOCK); d=s.O['Porte']; d.location=(k,-1.55-abs(k)*.8,0); s.hand.rotation_euler.y=0
        for n,x,p in(('JambeG',-.13,0),('JambeD',.12,1.7)): s.O[n].location.x=x+.006*dr(t,p,2)
        s.light(SousPorte=170,RasPorte=1.7,LuneSalle=24,lampe=.30*(1-.25*(any(0<=t-q<.09 for q in KNOCK))))
        u=sm(0,4.4,t); s.camera((.02+.006*dr(t,1),mix(1.55,.95,u),mix(1.02,1.0,u)+.006*dr(t,2)),(.01,-1.55,mix(.92,.90,u)),32,(0,-1.52,.9),4)
    def B(s,t):
        """La poignée tourne toute seule."""
        s.show(0,0); s.O['Porte'].location=(0,-1.55,0)
        a=34*sm(.45,1.75,t); a+=(1.1*math.sin(t*61)+.8*math.sin(t*83))*sm(1.55,1.7,t)*(t<2.12)
        if t>=2.12: a=34*math.exp(-(t-2.12)*17)*math.cos((t-2.12)*46)
        s.hand.rotation_euler.y=-math.radians(a); s.light(SousPorte=140,RasPorte=1.0,LuneSalle=7,AppointSerrure=6.5,lampe=.25)
        u=t/2.9; s.camera((.30+.003*dr(t,3),mix(-1.02,-1.10,u),1.045+.003*dr(t,4)),(.335,-1.5,1.03),44,(.36,-1.485,1.0),3.2)
    def C(s,t):
        """Derrière elle."""
        s.show(1,1); off=lambda a,b:a<=t<b; dark=off(2.45,2.80) or off(4.25,4.62) or off(5.75,6.15); fl=1.
        for a in(2.30,2.80,4.10,4.62,5.6,6.15):
            if a<=t<a+.17: fl=.25+.6*h1(math.floor(t*FPS)+a)
        l=0 if dark else fl*(.98+.02*math.sin(t*40)); st=0 if t<2.6 else 1 if t<4.4 else 2 if t<5.95 else 3
        hn0=out(7.15,7.95,t)
        s.light(Lune=7.5,LuneSalle=9,Contre=9*l,Rappel=1.1*l,Main=.85*hn0,Fond=20*l,lampe=.8*l)
        # --- la chose
        s.ch.hide_render=False; T=s.ch; g=s.rig; import chose; g.reset(T); chose.stretch(T); 
        if st==0: bpy.data.collections['Chose'].hide_render=True
        P={0:(.40,3.4,0),1:(.40,3.35,.04),2:(.36,1.62,.06),3:(.205,.33,.10+s.dz*.75)}[st]; T.location=P; near=sm(6.3,8.6,t) if st==3 else 0
        for k,m in(('L',1),('R',-1)): g.rot(T,'upperarm01.'+k,y=38*m)
        tl={0:0,1:4,2:15,3:mix(17,27,near)}[st]+1.2*dr(t,5,1.5); g.rot(T,'spine03',x=[0,4,8,mix(7,12,near)][st]); g.rot(T,'neck01',x=10); g.rot(T,'head',y=-tl,x=[0,0,2,mix(-6,-2,near)][st],z=[0,0,-6,-14][st])
        c=T.pose.bones['lowerarm02.R'].constraints['IK']; hn=out(7.15,7.95,t) if st==3 else 0; c.influence=1 if hn>0 else 0
        if hn>0:
            s.O['CibleMain'].location=(Vector((.26,.30,1.15)).lerp(Vector((.158,.070,1.418)),hn)+Vector((0,0,s.dz))); bpy.context.view_layer.update()
            w=T.pose.bones['wrist.R']; A=T.data.bones; f=(A['finger3-1.R'].head_local-A['wrist.R'].head_local).normalized(); k=(A['finger2-1.R'].head_local-A['finger5-1.R'].head_local).normalized(); n=f.cross(k).normalized(); k=n.cross(f)
            F_=Vector((-.30,-1,mix(.35,-.12,hn))).normalized(); K_=Vector((-1,.3,.05)); N_=F_.cross(K_).normalized(); K_=N_.cross(F_); R=Matrix((F_,K_,N_)).transposed()@Matrix((f,k,n)); M=(T.matrix_world.inverted().to_3x3()@R).to_4x4()@w.bone.matrix_local; loc=w.matrix.translation.copy(); M=M.to_3x3().to_4x4(); M.translation=loc; w.matrix=M
            ty=out(7.75,8.5,t)
            for i,fz in enumerate(range(2,6)):
                b=mix(-16,17,cl(ty*1.3-i*.08))
                for q,kk in((1,1.),(2,1.5),(3,1.2)): g.rot2(T,f'finger{fz}-{q}.R',b*kk+3*math.sin(t*5+i)*(1-ty))
        bpy.context.view_layer.update(); g.gaze(s.eyC,-10,-4); s.hang('CheveuxChose',.05,.20,clamp=.155 if st==3 else None)
        # --- Léa : la peur retombe, elle ferme les yeux, puis elle entend son nom
        lid=sm(.95,1.45,t)*(1-out(7.72,7.84,t)); 
        if .42<=t<.62: lid=max(lid,math.sin((t-.42)/.2*math.pi))
        wide=out(7.74,7.95,t); rel=sm(1.0,1.9,t)*(1-sm(5.9,6.6,t)); fear=1-sm(.2,1.4,t); aw=sm(6.45,7.0,t)*(1-wide)
        E={'eyebrows-left-inner-up':.75*fear+.35*rel+1.1*wide+.3*aw,'eyebrows-right-inner-up':.7*fear+.35*rel+1.1*wide+.3*aw,'eyebrows-left-up':.45*wide,'eyebrows-right-up':.45*wide,'eye-left-opened-up':.35*fear+1.15*wide,'eye-right-opened-up':.35*fear+1.15*wide,
           'mouth-open':.10*fear+.17*rel*(.5+.5*math.sin(t*1.9))+.30*wide,'mouth-parling':.12,'mouth-depression':.25*fear+.35*wide,'neck-platysma':.2*fear+.65*wide,'nose-left-dilatation':.3*fear+.8*wide,'nose-right-dilatation':.3*fear+.8*wide,'mouth-retraction':.35*wide,'eye-left-slit':.35*aw,'eye-right-slit':.35*aw}
        gx=11*out(8.35,8.5,t)*1.9; bra=math.sin(t*1.9-.6) if t<7.7 else .9+.12*math.sin(t*21)
        s.pose_lea(t,yaw=1.2*dr(t,6)+3*wide*sm(8.4,9.3,t),pitch=2.2*rel+1.0*dr(t,7)-2.5*wide,roll=-2.2*rel+.8*dr(t,8),E=E,gx=gx+1.0*dr(t,9,2)*(1-lid),gy=0,lid=lid,pupil=mix(.19,.10,wide),br=bra,sway=(.03*dr(t,10),.02*dr(t,11)))
        u=sm(0,9.3,t); s.camera((.052+.004*dr(t,12),mix(-.98,-.86,u),1.560+s.dz+.004*dr(t,13)),(.088,0,1.522+s.dz),54,(.0,-.150,1.55+s.dz),mix(2.4,3.6,sm(5.8,6.8,t)),roll=.35*dr(t,14))
KNOCK=(.55,.95,1.35)
DUR={'A':4.4,'B':2.9,'C':9.35}
def config(res=608,spp=16):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=3; c.transparent_max_bounces=12; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=3; c.use_light_tree=True
    sc.render.resolution_x=res; sc.render.resolution_y=round(res*16/9/2)*2; sc.render.resolution_percentage=100; sc.render.use_persistent_data=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=1.0; sc.render.image_settings.file_format='PNG'; sc.render.threads_mode='AUTO'
if __name__=='__main__':
    a=sys.argv[1:]; opt=lambda n,d:(lambda i:(a.pop(i),int(a.pop(i)))[1] if i>=0 else d)(a.index(n) if n in a else -1)
    crop=(lambda i:(a.pop(i),[float(v) for v in a.pop(i).split(',')])[1] if i>=0 else None)(a.index('--crop') if '--crop' in a else -1)
    res,spp=opt('--res',608),opt('--spp',16)
    if a[0]=='construire': construire()
    else:
        F=Film(); config(res,spp)
        if crop: r=bpy.context.scene.render; r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=crop
        L=[(x.split(':')[0],float(x.split(':')[1]),x.replace(':','_')) for x in a[2].split(',')] if a[0]=='rendre' else [(a[2],i/FPS,f'{a[2]}_{i:04d}') for i in range(int(a[3]),int(a[4]))]
        os.makedirs(a[1],exist_ok=True)
        for pl,t,n in L:
            f=os.path.join(a[1],n+'.png')
            if a[0]=='plan' and os.path.exists(f): continue
            t0=time.time(); getattr(F,pl)(t); bpy.context.scene.cycles.seed=7; bpy.context.scene.render.filepath=f; bpy.ops.render.render(write_still=True); print('image',n,round(time.time()-t0,1),flush=True)
