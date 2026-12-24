# Les objets de magie : ce que les sorts lancent, sculpté pour de vrai.   python magie.py nom…   puis   python magie.py  (assemble js/modeles.js)
from sculpture import *
from scipy.ndimage import map_coordinates
matiere('m','808080','a0a0a0'); matiere('g','ffffff','ffffff',em=True)
S_={}
def objet(f): S_[f.__name__]=f; return f
def sortir(nom,S,relief=None,tris=4000,ao_=.10):
    lo=np.min([p['lo'] for p in S.pr],0)-.06*S.H; hi=np.max([p['hi'] for p in S.pr],0)+.06*S.H; D=None
    mc=globals()['marching_cubes']; garde={}
    def espion(D_,*a,**k):
        if relief is not None:
            G=np.stack(np.meshgrid(*[lo[i]+np.arange(D_.shape[i],dtype=np.float32)*S.vox for i in range(3)],indexing='ij'),-1).reshape(-1,3); n=np.abs(D_.ravel())<.12*S.H; d=D_.ravel().copy(); d[n]-=relief(G[n]); D_=d.reshape(D_.shape)
        from scipy.ndimage import label; l,n_=label(D_<0); 
        if n_>1: g=np.argmax(np.bincount(l.ravel())[1:])+1; D_=np.where((l>0)&(l!=g),S.vox,D_)
        garde['D']=D_; return mc(D_,*a,**k)
    import sculpture; sculpture.marching_cubes=espion; P,F,_=S.champ(); sculpture.marching_cubes=mc; D=garde['D']
    vide(4); o=maille('o',P,F[:,::-1] if False else F); md=o.modifiers.new('d','DECIMATE'); md.ratio=min(1,tris/len(F)); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
    m=o.data; m.calc_loop_triangles(); p=np.zeros(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',p); p=p.reshape(-1,3); f=np.zeros(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('vertices',f); f=f.reshape(-1,3)
    ech=lambda q:map_coordinates(D,((q-lo)/S.vox).T,order=1,mode='nearest'); h=S.vox*1.5; n=np.stack([ech(p+V(*(h if j==i else 0 for j in range(3))))-ech(p-V(*(h if j==i else 0 for j in range(3)))) for i in range(3)],1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    if ((np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])*n[f[:,0]]).sum()<0): f=f[:,::-1]
    ao=np.ones(len(p)); 
    for k in(.25,.5,1.): r=ao_*S.H*k; ao-=.42*np.clip(1-ech(p+n*r)/r,0,1)*k
    U,W,_,_=S.habiller(p); em=W[:,[i for i,q in enumerate(U) if q['m']=='g']].sum(1) if any(q['m']=='g' for q in U) else np.zeros(len(p))
    e=float(np.abs(p).max()); J=dict(e=round(e,5),p=b64(np.round(p/e*32767).astype('<i2')),n=b64(np.round(n*127).astype('i1')),t=b64((np.clip(np.c_[ao,em],0,1)*255).round().astype(np.uint8)),i=b64(f.ravel().astype('<u2'))); json.dump(J,open(f'{TMP}/mg_{nom}.json','w'),separators=(',',':')); print(nom,len(p),'sommets',len(f),'tris',flush=True)
    s=vide(16); s.view_settings.view_transform='Standard'; o=maille('v',p@np.array([[1,0,0],[0,0,1],[0,-1,0]],np.float32),f,np.c_[np.where(em>.5,1,.5*ao),np.where(em>.5,.5,.47*ao),np.where(em>.5,.1,.45*ao)]); mt=bpy.data.materials.new('m'); mt.use_nodes=True; t=mt.node_tree; a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='Col'; t.links.new(a.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']); o.data.materials.append(mt); s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.5,1)
    from mathutils import Vector; c=Vector((0,0,0)); lo2,hi2=p.min(0),p.max(0); c=Vector(((lo2+hi2)[0]/2,-(lo2+hi2)[2]/2,(lo2+hi2)[1]/2)); R=float(np.linalg.norm(hi2-lo2)); l=bpy.data.lights.new('l','SUN'); l.energy=4; ob=bpy.data.objects.new('l',l); ob.rotation_euler=(.7,.3,.6); bpy.context.collection.objects.link(ob)
    cam=bpy.data.cameras.new('c'); cam.lens=55; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); co.location=c+Vector((.75,-1.1,.35))*R*1.05; co.rotation_euler=(c-co.location).to_track_quat('-Z','Y').to_euler(); s.camera=co; s.render.resolution_x=s.render.resolution_y=340; s.render.filepath=f'{TMP}/mg_{nom}.png'; bpy.ops.render.render(write_still=True)
ecailles=lambda e,a:(lambda P:a*(L(0,.30,cellules(P*V(1,1,.72),e,8)[1])-.5))
@objet
def dragon(): # tête, museau vers +Z
    S=Sculpt('dragon',1,.013,1); S.o('a',None,(0,0,0)); c=lambda *a,**k:S.cap(*a,'a','m',**k)
    c((0,0,-.55),(0,.02,.05),.30,.27,k=.1); S.ell((0,.05,.10),(.27,.22,.30),'a','m',.08); c((0,.02,.25),(0,-.02,.78),.19,.115,k=.10,apl=(1.1,.8,1)); S.ell((0,.03,.80),(.115,.085,.10),'a','m',.05)
    c((0,-.17,.0),(0,-.27,.62),.13,.075,k=.05,apl=(1.25,.7,1)); S.ell((0,-.12,.45),(.13,.035,.36),'a','m',.02,(6,0,0),op=0); c((0,.18,.16),(0,.10,.72),.035,.02,k=.05); c((0,-.15,.15),(0,-.17,.56),.05,.03,k=.02)
    S.sym=True; S.ell((.17,.15,.22),(.10,.06,.16),'a','m',.05,(0,20,20)); S.ell((.195,.085,.27),(.045,.045,.07),'a','m',.02,op=0); S.ell((.185,.085,.27),(.040,.036,.058),'a','g',.003); S.ell((.05,.09,.86),(.022,.02,.03),'a','m',.02,op=0)
    S.arc((.13,.20,.0),(.30,.46,-.25),(.24,.62,-.72),.062,.010,'a','m',.03,9); S.arc((.21,.08,-.05),(.44,.16,-.30),(.42,.14,-.66),.045,.008,'a','m',.03,7); S.arc((.20,-.10,-.02),(.38,-.16,-.22),(.36,-.26,-.46),.036,.006,'a','m',.03,6); S.arc((.10,-.27,.30),(.16,-.42,.18),(.12,-.50,-.02),.026,.004,'a','m',.02,5)
    for i in range(6): z=.34+i*.075; S.arc((.115-.008*i,-.075,z),(.125-.008*i,-.13,z+.01),(.115-.008*i,-.165,z+.005),.016,.003,'a','m',.004,3); S.arc((.095-.007*i,-.21,z-.03),(.105-.007*i,-.17,z-.03),(.10-.007*i,-.125,z-.025),.014,.003,'a','m',.004,3)
    S.arc((.075,-.05,.80),(.085,-.17,.83),(.07,-.24,.80),.024,.003,'a','m',.005,4); S.arc((.09,-.02,.72),(.40,-.05,.80),(.55,.18,.40),.018,.004,'a','m',.02,10); S.sym=False
    for i in range(5): z=-.05-i*.12; S.arc((0,.24,z),(0,.40,z-.03),(0,.50-.02*i,z-.17),.045,.006,'a','m',.03,5)
    sortir('dragon',S,ecailles(.075,.018),5200)
@objet
def vertebre(): # un tronçon du corps, axe Z, rayon 1
    S=Sculpt('vertebre',2,.045,1); S.o('a',None,(0,0,0)); S.cap((0,0,-.75),(0,0,.75),.80,.80,'a','m',.1,.12); S.boi((0,-.78,0),(.46,.16,.75),'a','m',.12,ar=.08)
    S.arc((0,.75,.35),(0,1.35,.15),(0,1.55,-.75),.20,.02,'a','m',.10,6); S.sym=True; S.arc((.62,.45,.2),(1.0,.72,.0),(1.12,.75,-.6),.12,.015,'a','m',.08,5); S.sym=False
    for i in range(3): S.tor((0,-.05,-.5+i*.5),.86,.035,'a','g',.02,apl=1.2) if i==1 else None
    sortir('vertebre',S,ecailles(.34,.075),1100)
@objet
def crane():
    S=Sculpt('crane',1,.014,1); S.o('a',None,(0,0,0)); S.ell((0,.14,-.06),(.36,.36,.42),'a','m',.05); S.ell((0,-.08,.20),(.22,.24,.18),'a','m',.08); S.boi((0,-.36,.17),(.19,.055,.17),'a','m',.05,(12,0,0),.04); S.ell((0,-.27,.22),(.18,.035,.24),'a','m',.02,(10,0,0),op=0)
    S.sym=True; S.ell((.135,.05,.33),(.105,.095,.16),'a','m',.03,(0,0,-14),op=0); S.ell((.13,.05,.22),(.06,.055,.05),'a','g',.004); S.cap((.03,.18,.36),(.24,.155,.27),.045,.04,'a','m',.05); S.cap((.20,-.07,.28),(.33,-.02,.02),.045,.03,'a','m',.04); S.cap((.22,-.10,-.02),(.18,-.36,.08),.05,.055,'a','m',.05); S.arc((.20,.36,.0),(.42,.56,-.05),(.50,.86,.12),.085,.008,'a','m',.04,9)
    for i in range(4): x=.025+i*.044; z=.385-.02*i*i*.5; S.ell((x,-.225,z),(.020,.05,.020),'a','m',.006); S.ell((x,-.315,z-.01),(.019,.045,.019),'a','m',.006)
    S.sym=False; S.ell((0,-.06,.39),(.035,.06,.09),'a','m',.02,op=0)
    sortir('crane',S,lambda P:.010*fbm(P*9,3)-.012*L(.05,.0,np.abs(bruit(P*4.3))),3600)
def main_(nom,ferme):
    S=Sculpt(nom,1,.013,1); S.o('a',None,(0,0,0)); S.cap((0,-1.0,0),(0,-.42,0),.20,.15,'a','m',.08,apl=(1.15,1,.9)); S.boi((0,-.14,0),(.25,.26,.115),'a','m',.10,ar=.09)
    for r in(-.95,-.62): S.tor((0,r,0),.205-.03*(r>-.9),.035,'a','g' if r<-.9 else 'm',.01,(90,0,0),1.6)
    for i in range(4):
        x=-.19+i*.127; l=(.86,.98,.92,.72)[i]; r=(.066,.07,.067,.057)[i]
        pts=[(x,.08,0),(x*1.05,.24,.10),(x*1.05,.14,.27),(x*1.02,-.02,.22)] if ferme else [(x,.08,0),(x*1.28,.08+.28*l,.045),(x*1.5,.08+.50*l,.10),(x*1.62,.08+.68*l,.20)]
        S.crb(pts,[r,r*.95,r*.86,r*.62],'a','m',.03); [S.ell(pts[k],(r*1.18,r*1.12,r*1.18),'a','m',.02) for k in(0,1,2)]
        if not ferme: S.arc(pts[3],(x*1.68,.08+.78*l,.27),(x*1.66,.08+.80*l,.36),r*.55,.006,'a','g',.008,4)
    S.crb([(.20,-.24,.06),(.36,-.04,.16),(.22,.10,.30),(.06,.12,.33)] if ferme else [(.20,-.24,.04),(.42,-.06,.12),(.52,.14,.22)],[.085,.078,.066,.05],'a','m',.05)
    sortir(nom,S,lambda P:.016*(L(0,.16,cellules(P,.16,8)[1])-.6)+.010*fbm(P*8,3),3600)
@objet
def poing(): main_('poing',True)
@objet
def paume(): main_('paume',False)
@objet
def meteorite():
    S=Sculpt('meteorite',2,.034,1); S.o('a',None,(0,0,0)); S.ell((0,0,0),(1,.88,.92),'a','m'); rg=np.random.default_rng(4); d=rg.normal(size=(26,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); R=rg.uniform(.10,.42,26)**1.2
    def rel(P):
        h=.20*fbm(P*1.5,5)+.05*(L(0,.2,cellules(P,.34,9)[1])-.5); u=P/np.maximum(np.linalg.norm(P,axis=1,keepdims=True),1e-6)
        for c,r in zip(d,R): a=np.linalg.norm(u-c,axis=1)/r; h=h-r*.42*L(1.,.45,a)+r*.16*np.exp(-((a-1.08)/.18)**2)
        return h
    sortir('meteorite',S,rel,5200,.16)
@objet
def epee(): # pointe vers +Y, longueur ~2
    S=Sculpt('epee',2,.011,1); S.o('a',None,(0,0,0)); S.H=1.
    def lame(P): w=.105*np.clip((1.02-P[...,1])/.34,0,1)**.7*(1+.10*np.cos(P[...,1]*5)); e=.026*(1-np.abs(P[...,0])/np.maximum(w,.004)); return np.maximum(np.maximum(np.abs(P[...,2])-e,np.abs(P[...,0])-w),np.maximum(-.62-P[...,1],P[...,1]-1.02))*.8
    S.aj(lame,((-.13,-.62,-.04),(.13,1.03,.04)),'a','m',.004,1); S.boi((0,.05,0),(.016,.55,.05),'a','g',.002,ar=.004); S.boi((0,.05,.03),(.022,.55,.012),'a','m',.004,ar=.004,op=0); S.boi((0,.05,-.03),(.022,.55,.012),'a','m',.004,ar=.004,op=0); S.boi((0,.05,0),(.013,.52,.013),'a','g',.001,ar=.003)
    S.sym=True; S.arc((0,-.62,0),(.18,-.62,0),(.34,-.44,0),.050,.012,'a','m',.02,7); S.arc((.03,-.64,0),(.15,-.72,0),(.22,-.84,0),.03,.006,'a','m',.01,5); S.sym=False; S.cap((0,-.64,0),(0,-.94,0),.034,.030,'a','m',.01,.008); [S.tor((0,-.70-.055*i,0),.036,.009,'a','m',.003,(90,0,0)) for i in range(5)]; S.ell((0,-1.0,0),(.060,.068,.050),'a','m',.01); S.ell((0,-.61,0),(.050,.065,.052),'a','g',.004)
    sortir('epee',S,None,1700,.05)
@objet
def lance(): # pointe vers +Y
    S=Sculpt('lance',2,.011,1); S.o('a',None,(0,0,0)); S.H=1.
    def fer(P): y=P[...,1]; w=np.where(y>.45,.13*np.clip((1.06-y)/.61,0,1)**.8,.13*np.clip((y-.18)/.27,0,1)); r=np.maximum(np.abs(P[...,0]),np.abs(P[...,2])*3.2)+.3*np.minimum(np.abs(P[...,0]),np.abs(P[...,2])*3.2); return (r-w)*.35
    S.aj(fer,((-.15,.15,-.06),(.15,1.07,.06)),'a','m',.004,1); S.cap((0,.25,0),(0,-.95,0),.028,.020,'a','m',.02); S.cap((0,-.92,0),(0,-1.05,0),.035,.004,'a','g',.01); S.tor((0,.20,0),.15,.016,'a','g',.006,(0,0,0)); S.sym=True; S.arc((.02,.12,0),(.26,.16,0),(.24,.52,0),.030,.005,'a','m',.02,7); S.arc((.02,.06,0),(.22,.0,0),(.30,-.22,0),.022,.004,'a','m',.02,6); S.sym=False
    for y in(-.1,-.35,-.6): S.tor((0,y,0),.03,.012,'a','g',.004,(90,0,0),1.4)
    sortir('lance',S,None,1700,.05)
@objet
def roc(): # gerbe de pics de roche, base au sol, hauteur 1
    S=Sculpt('roc',1,.012,1); S.o('a',None,(0,0,0)); rg=np.random.default_rng(6)
    for i in range(6):
        a=i*2.1; h=1. if i==0 else rg.uniform(.35,.72); d=V(np.cos(a)*.5,1,np.sin(a)*.5)*(1 if i else 0)+V(0,1,0)*(0 if i else 1); d=d/np.linalg.norm(d); r=.17*h+.05; b=V(np.cos(a),0,np.sin(a))*(.10 if i else 0)-V(0,.12,0)
        def f(P,b=b,d=d,h=h,r=r,a=a): q=P-b; l=q@d; e=q-l[...,None]*d; t=np.array([-np.sin(a),0,np.cos(a)]); u=np.cross(d,t); x,y=e@t,e@u; k=np.max([x*np.cos(j*1.2566+i)+y*np.sin(j*1.2566+i) for j in range(5)],0); return np.maximum((k-r*np.clip(1-l/(h+.12),0,1)**.8)*.8,-l)
        S.aj(f,(b-r-V(0,.0,0),b+d*(h+.15)+r),'a','m',.02,1)
    sortir('roc',S,lambda P:.022*fbm(P*7,4)+.012*(L(0,.2,cellules(P,.14,9)[1])-.5),2200)
@objet
def ronce(): # tige épineuse torsadée, base au sol, hauteur 1
    S=Sculpt('ronce',1,.011,1); S.o('a',None,(0,0,0))
    for k in range(3):
        p=[V(np.cos(t*7+k*2.09)*(.13*(1-t)+.02),-.08+t*1.12*(1-.12*k),np.sin(t*7+k*2.09)*(.13*(1-t)+.02)) for t in np.linspace(0,1,15)]; S.crb(p,[.068*(1-i/14)**.8+.004 for i in range(15)],'a','m',.03)
        for i in range(1,13): o=p[i]*V(1,0,1); o=o/max(np.linalg.norm(o),1e-6); o=o@rot(0,40*np.sin(i*2.),0); S.cap(p[i],p[i]+o*(.16-.007*i)+V(0,.05,0),.026*(1-i/18),.002,'a','g' if i%4==0 else 'm',.012)
    sortir('ronce',S,None,2600)
@objet
def cristaux(): # gerbe de cristaux taillés, base au sol, hauteur 1
    S=Sculpt('cristaux',1,.0105,1); S.o('a',None,(0,0,0)); rg=np.random.default_rng(2)
    for i in range(9):
        a=i*2.4; h=1. if i==0 else rg.uniform(.30,.78); inc=0 if i==0 else rg.uniform(.35,.85); d=V(np.cos(a)*np.sin(inc),np.cos(inc),np.sin(a)*np.sin(inc)); r=.115*h**.6; b=-d*.10
        def f(P,b=b,d=d,h=h,r=r,a=a,i=i): q=P-b; l=q@d; t=np.array([-np.sin(a),0,np.cos(a)]); u=np.cross(d,t); x,y=q@t,q@u; k=np.max([x*np.cos(j*1.0472+i)+y*np.sin(j*1.0472+i) for j in range(6)],0); return np.maximum((k-r*np.clip((h+.1-l)/(h*.34),0,1)*(.7+.3*np.clip(l/(h*.5),0,1)))*.9,-l)
        S.aj(f,(b-r,b+d*(h+.12)+r),'a','m',.0005,1)
    sortir('cristaux',S,None,1500)
if __name__=='__main__':
    n=sys.argv[1:]
    if n: [S_[k]() for k in n]
    else: open(f'{JEU}/js/modeles.js','w').write('// Écrit par atelier/magie.py. Objets de magie : positions, normales, occlusion et braise par sommet.\nexport default {\n'+',\n'.join(k+':'+open(f'{TMP}/mg_{k}.json').read() for k in S_)+'\n};\n'); print(os.path.getsize(f'{JEU}/js/modeles.js')//1024,'Ko')
