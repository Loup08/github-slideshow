"""python menus.py scene|carte noms... : scènes détourées des menus -> ../img/m/<nom>.webp ; carte de campagne -> ../img/m/route<i>.webp"""
import sys; A=sys.argv[1:]; sys.argv=sys.argv[:1]; from cartes import *; import arenes as ar, math
from mathutils import Euler
os.makedirs('../img/m',exist_ok=True); rnd=np.random.default_rng
def pose(n,cl,u,x,y,yaw,k=1.,z=0.,team='#2f6fe0'):
    c=REG[n](); c.mesh(rays=14); cl=cl if cl in c.clips else 'idle'; u=(c.clips[cl]['hit'] or .3) if u=='hit' else u; o=c.posed(cl,u,team=team); o.rotation_euler=(0,0,rad(yaw)); o.scale=(k,k,k); o.location=(x,y,z); return c.Vp@Rz(yaw).T*k+v3(x,y,z)
def objet(src,n,p,r,k):
    c=REG[src](); c.mesh(rays=10); me=piece(c,n); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); s=k/np.ptp(co,axis=0).max(); co=(co-(co.max(0)+co.min(0))/2)*s
    co=co@np.array(Euler([rad(a) for a in r]).to_matrix()).T+p; me.vertices.foreach_set('co',co.ravel()); me.update(); bpy.context.scene.collection.objects.link(bpy.data.objects.new(n,me)); return co
def decor(f):
    c=Char('decor') if 'name' in Char.__init__.__code__.co_varnames else Char(); f(c); c.mesh(rays=12); o=c.posed(None,0) if not c.clips else c.posed(list(c.clips)[0],0); return c.Vp
S={ # nom : personnages (nom, clip, instant, x, y, lacet, échelle), objets
 'cartes':([('raymond','win',.2,-.95,.35,14,1),('germaine','win',.2,-.2,-.15,6,1.02),('lulu','win',.2,.62,-.1,-10,1),('maestro','win',.2,1.35,.4,-16,1)],[('objets','carte',(-1.75,.1,1.35),(74,18,20),.62),('objets','carte',(2.05,.2,1.15),(74,-20,-25),.62),('objets','carte',(.25,.7,2.15),(74,8,-6),.55)]),
 'boutique':([('fermiere','win',.2,-.75,.1,14,1),('teckel','idle',.2,1.75,-.1,-40,1)],[('objets2','panier',(.35,-.35,.42),(6,0,-20),1.05),('objets2','panier',(1.1,.35,.4),(4,0,24),.85),('objets2','piece',(-1.45,-.4,.3),(0,0,-28),.6),('objets2','piece',(-1.85,0,.24),(0,0,24),.48),('objets2','piece',(1.0,-.75,.2),(0,0,18),.42)]),
 'profil':([('chevalier','win',.2,-1.05,.1,20,1),('coq','win',.2,1.15,.05,-28,1)],[('objets2','coupe',(.05,-.1,.88),(2,0,-10),1.75),('objets2','piece',(.75,-.6,.2),(0,0,20),.42)]),
 'quetes':([('facteur','idle',.3,-.8,0,18,1),('concierge','attack','hit',.95,.1,-20,1)],[('objets','pancarte',(.12,.35,1.35),(0,6,0),1.35),('objets','megaphone',(1.85,-.1,.5),(0,-15,-35),.7)]),
 'solo':([('boucher','attack','hit',-.95,0,46,1),('catcheur','win',.2,.95,0,-26,1)],[('objets','enclume',(0,-.55,.22),(4,0,-24),.75)]),
 'potes':([('yeti','win',.2,.15,.75,0,1),('momie','win',.2,-1.45,.25,20,1),('mousquetaire','idle',.2,1.45,.25,-22,1),('mamie','win',.2,-.65,-.35,12,1),('chef','idle',.3,.8,-.35,-12,1)],[]),
 'regles':([('voyante','attack',.3,-.65,0,16,1),('mime','idle',.3,.7,0,-14,1)],[('objets','megaphone',(1.6,-.2,.55),(0,-15,-35),.75)]),
}
def scene(nom):
    reset(); P_,O=S[nom]; V=[pose(*p[:6],p[6]) for p in P_]+[objet(*o) for o in O]; V=np.concatenate(V); lo,hi=V.min(0),V.max(0); W,H=880,440
    sc,lamp=studio(W,H,28,(.62,.66,.78),transparent=True); sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.look='None'; sc.view_settings.exposure=-.02
    m=(lo+hi)/2; T=tuple(m); lamp('SUN',3.6,(-4,-6,7),T); lamp('SUN',1.,(6,-4,1),T,col=(1,.82,.65)); lamp('SUN',5,(4,6,4),T,col=(1,.93,.7)); lamp('SUN',2.5,(-6,5,1),T,col=(.7,.85,1)); w,h=hi[0]-lo[0],hi[2]-lo[2]
    e=max(w*1.05,h*1.05*W/H); camera((m[0],m[1]-14,m[2]+1.1),T,ortho=e); shoot(f'../img/m/{nom}.webp',88); print(nom,round(w,2),round(h,2),flush=True)
# ---------------------------------------------------------------- la route de campagne : dix régions de 10 unités, vues de haut en biais
L=10.; EL=52.; PX=64; AMP=3.9; ECART=2.; LARG=16 # demi-balancement de la route, décalage des décors vers les bords, unités visibles en largeur
SOLS=['#8fd24a','#f2b35c','#f7dd94','#7fa0dc','#eef7ff','#c98af0','#c9cfda','#5fc84a','#a5586a','#f6cf4a']
def route(t): return AMP*math.sin(t*pi*2*.5+.6)      # x de la route ; t en régions
def teinte(y):
    t=y/L-.5; i=int(math.floor(t)); f=t-i; f=min(1,max(0,(f-.38)/.24)); f=f*f*(3-2*f); g=lambda k:lin(SOLS[max(0,min(9,k))]); return g(i)*(1-f)+g(i+1)*f
def villes(c):
    b='root'; box_=lambda *a,**k:box(*a,**k); add=c.add
    def cote(i,s,d=2.9): # un point du bord, du côté libre de la route
        return s*d
    # 0 marché
    y=0; ar.maison(c,-3.4,7.2,0,2.6,1.8,3.4,'#f2d9a8','#4a6fc0','#d8322c',1); ar.etal(c,3.4,8.2,0,'#d8322c',w=2.4); ar.maison(c,-3.5,3.4,0,2.3,1.7,3.0,'#ffd0b0','#c0504a','#2f8a5a',2); ar.arbre(c,4.3,5.4,2.4,seed=1); ar.arbre(c,-4.4,.9,2.1,seed=2); ar.arbre(c,-1.3,1.4,1.7,seed=5)
    # 1 cuisine : bouteille, cafetière, fromage, sucres
    y=10; add(lathe([(.02,0),(.6,0),(.62,.2),(.62,1.5),(.26,2.1),(.22,2.7),(.28,2.72),(.28,2.85),(.02,2.86)],22).at(-3.6,y+6.6,0),'#2f8a4a',b,.2); add(lathe([(.63,.5),(.64,1.2)],22).at(-3.6,y+6.6,0),'#fff3d0',b); add(lathe([(.02,0),(1.1,0),(1.15,.1),(1.05,.16),(.55,.2),(.02,.2)],26).at(3.3,y+6.9,0),'#ffffff',b,.3); add(lathe([(.02,.15),(.5,.2),(.72,.9),(.66,.9),(.45,.3),(.02,.3)],24).at(3.3,y+6.9,.05),'#ff5a4a',b,.3); add(cyl(.62,.05,.01,22).at(3.3,y+6.9,.75),'#5a2f1a',b,.3)
    [add(box(.5,.5,.5,.07).rot('z',a).at(x_,y+v,.25),'#ffffff',b,.7) for x_,v,a in ((.7,3.4,20),(1.35,3.0,-10),(1.05,4.0,5))]; add(lathe([(.02,0),(.9,0),(.95,.1),(.95,.5),(.9,.6),(.02,.6)],24).at(3.7,y+2.6,0),'#ffd24a',b,.6); add(tube([(-.6,0,0),(0,.1,.1),(.7,0,0)],[.16,.26,.16],12,10).rot('z',30).at(-3.2,y+9.4,.2),'#d8923a',b)
    # 2 camping
    y=20
    for x_,v,co in ((-3.6,6.4,'#ff7a3a'),(-3.7,3.0,'#3aa0ff')): add(extr([(-1,0),(1,0),(0,1.35)],1.9,.03).rot('z',20).at(x_,y+v,0),co,b,.8); 
    for x_,v,co in ((4.3,5.0,'#ff4a7a'),(3.2,8.3,'#2fc0a0'),(-4.2,8.8,'#ffd23e')):
        add(cyl(.05,1.7,.01,8).at(x_,y+v,.85),'#ffffff',b); [add(lathe([(.02,2.0),(.55,1.86),(1.0,1.5)],24).fn(lambda px,py,pz,k=k:(px,py,pz)).at(x_,y+v,0),co,b,.8,colf=lambda px,py,pz,x_=x_,v=v,co=co:co if int((math.atan2(py-y-v,px-x_)+pi)/(pi/4))%2 else '#ffffff') for k in (0,)]
    for x_,v in ((4.5,1.5),(-4.4,.6)):
        add(tube([(x_,y+v,0),(x_+.2,y+v,1.1),(x_+.1,y+v,2.2)],[.17,.12,.09],9,9),'#a5713c',b)
        for a in range(7): t=a*2*pi/7; add(tube([(x_+.1,y+v,2.2),(x_+.1+.6*cos(t),y+v+.6*sin(t),2.45),(x_+.1+1.15*cos(t),y+v+1.15*sin(t),1.95)],[.08,.2,.03],8,8,flat=.25),'#3fae4a',b,.8)
    # 3 Paris : immeubles de nuit
    y=30; ar.maison(c,3.6,y+3.6,0,2.4,1.8,3.4,'#cdd6ee','#39508f','#5a78c0',5,lum=.6); ar.maison(c,3.6,y+7.6,0,2.4,1.7,3.0,'#c4cde8','#39508f','#8a6ac0',6,lum=.6); [ar.lampadaire(c,x_,y+v,1.7) for x_,v in ((.4,1.6),(1.5,5.6),(-4.4,8.9))]
    # 4 ski
    y=40; [ar.sapin(c,x_,y+v,h_,True,i) for i,(x_,v,h_) in enumerate(((-4.1,1.6,2.6),(-3.3,3.0,2.1),(4.2,4.3,2.5),(-1.6,.9,1.7),(-4.3,7.8,2.7),(3.9,9.2,2.2),(-2.7,9.3,1.6)))]; add(extr([(-1.3,1.1),(1.3,1.1),(0,2.3)],2.2,.03).at(3.5,y+6.6,0),'#ffffff',b,.9); add(box(2.1,1.8,1.3,.04).at(3.5,y+6.6,.65),'#a5683a',b); add(box(.5,.1,.8,.02).at(3.5,y+5.66,.4),'#d8322c',b); [add(box(.4,.08,.4,.02).at(3.5+s*.68,y+5.66,.75),'#ffe08a',b,.3,emit=.4) for s in(1,-1)]
    [add(sph(r_,seg=16,ring=11).at(-3.6,y+5.6,z_),'#ffffff',b,.9) for r_,z_ in ((.55,.45),(.4,1.15),(.28,1.65))]; add(cone(.07,.4,8).rot('x',90).at(-3.6,y+5.2,1.65),'#ff8a2a',b)
    # 5 foire : chapiteau et ballons
    y=50; co=lambda x0,y0:(lambda px,py,pz:'#ff3a5a' if int((math.atan2(py-y0,px-x0)+pi)/(pi/8))%2 else '#fff6e0'); add(lathe([(1.25,0),(1.25,1.1),(1.5,1.1),(.8,1.8),(.05,2.6)],32).at(3.2,y+6.7,0),'#ffffff',b,.8,colf=co(3.2,y+6.7)); add(sph(.13,seg=10,ring=8).at(3.2,y+6.7,2.68),'#ffd23e',b,.3,.5)
    for i,(x_,v,k) in enumerate(((1.0,3.4,'#ffd23e'),(.6,3.7,'#3ad0ff'),(1.4,3.9,'#ff5aa0'),(1.0,4.2,'#7ae04a'))): add(sph(.33,.33,.4,16,12).at(x_,y+v,1.7+.25*(i%2)),k,b,.2); add(tube([(1.0,y+3.7,0),(x_,y+v,1.4+.25*(i%2))],.015,5),'#ffffff',b)
    ar.etal(c,-3.3,y+8.0,0,'#7a3ad8',('#ff8ac0','#ffd23e'),2.2)
    # 6 métro
    y=60; [ar.lampadaire(c,x_,y+v,1.9) for x_,v in ((-1.0,1.6),(4.2,8.8),(-2.6,9.1))]; add(box(2.2,1.4,1.5,.12).at(-3.4,y+2.7,.95),'#f4f6fa',b,.4); add(box(2.24,1.44,.4,.1).at(-3.4,y+2.7,.62),'#1f8a5a',b,.4); [add(box(.42,.06,.5,.05).at(-3.4+o*.62,y+1.98,1.2),'#7ac8ff',b,.15,emit=.2) for o in(-1,0,1)]
    # 7 Versailles
    y=70
    for x_,v in ((-4.2,1.8),(4.2,2.4),(-4.2,4.0),(4.2,8.8),(-3.9,8.9)): add(cyl(.09,.5,.01,8).at(x_,y+v,.25),'#6a4a2a',b); [add(sph(r_,seg=18,ring=12).at(x_,y+v,z_),'#2f9a3a',b,.95,noise=.05) for r_,z_ in ((.62,.95),(.44,1.65),(.27,2.15))]
    add(box(3.0,1.3,1.8,.03).at(-3.5,y+6.8,.9),'#fff0cc',b); add(box(3.1,1.4,.14,.03).at(-3.5,y+6.8,1.85),'#e8b93a',b,.3,.6); add(extr([(-.8,0),(.8,0),(0,.6)],.3,.02).at(-3.5,y+6.2,1.9),'#fff0cc',b); [add(cyl(.11,1.7,.02,12).at(-3.5+o*.62,y+6.05,.87),'#ffffff',b) for o in (-2,-1,0,1,2)]; [add(box(.36,.06,.9,.02).at(-3.5+(o+.5)*.62,y+6.13,.85),'#5a8ad0',b,.2) for o in (-2,-1,0,1)]
    # 8 volcan
    y=80; add(lathe([(2.0,0),(1.5,.8),(.95,1.9),(.62,2.6),(.48,2.65),(.4,2.35),(.02,2.3)],24).fn(lambda px,py,pz:(px*(1+.08*sin(5*math.atan2(py,px)+pz)),py*(1+.08*sin(5*math.atan2(py,px)+pz)),pz)).at(-3.0,y+6.9,0),'#6a3040',b,.95,noise=.1); add(cyl(.46,.05,.01,20).at(-3.0,y+6.9,2.5),'#ffb02a',b,.3,emit=.9)
    for a in (-100,-60,-135): t=rad(a); add(tube([(-3.0+.5*cos(t),y+6.9+.5*sin(t),2.62),(-3.0+1.0*cos(t),y+6.9+1.0*sin(t),1.75),(-3.0+1.75*cos(t),y+6.9+1.75*sin(t),.45)],[.1,.13,.2],8,12),'#ff7a1a',b,.3,emit=.8)
    r=rnd(3); [add(sph(.25+.35*r.random(),seg=9,ring=6).at(s*(3.9+.9*r.random()),y+.8+8.4*r.random(),.1),'#5a2a3a',b,.95) for s in (1,1,1,1,1,1)]
    # 9 lune
    y=90; [add(sph(q_,q_,.12,22,8).at(x_,y+v,0),'#d8a82a',b,.9) for x_,v,q_ in ((1.2,1.8,.7),(3.8,3.0,.7),(-3.9,7.6,1.0),(2.2,9.0,.5),(-2.4,9.2,.35))]; add(lathe([(.02,.35),(.4,.35),(.62,.9),(.6,1.9),(.3,2.75),(.02,3.05)],24).at(3.3,y+6.6,0),'#ffffff',b,.3,colf=lambda px,py,pz:'#e8323c' if pz>2.2 or pz<.62 else '#ffffff'); add(sph(.24,seg=14,ring=10).at(3.3,y+6.02,1.6),'#5ac0ff',b,.1); [add(box(.1,.6,.8,.04).rot('z',a).at(3.3+.62*sin(rad(a)),y+6.6-.62*cos(rad(a)),.42),'#e8323c',b,.3) for a in (0,90,-90,180)]
STATUES=(('eiffel','idle',.2,-3.4,37.6,0,1.35),('montgolfiere','idle',.2,3.7,14.2,-10,.9),('metro','idle',.2,-3.4,65.4,8,1.25),('fontaine','idle',.2,3.6,75.4,0,1.2),('moulin','idle',.2,4.0,85.4,-14,1.2),('jukebox','idle',.2,3.9,51.8,-20,.9))
def garnir(c,occ): # petits décors tirés au sort là où il reste de la place, loin de la route
    r=rnd(12); occ=[tuple(o) for o in occ]; b='root'
    for i in range(10):
        n=0
        for _ in range(400):
            if n>=9: break
            x=-7.7+15.4*r.random(); y=i*L+.4+9.2*r.random(); k=.8+.45*r.random()
            if min(math.hypot(x-route(t/L),y-t) for t in np.arange(y-3,y+3,.3))<1.9 or min(math.hypot(x-a,y-d) for a,d in occ)<1.75: continue
            occ.append((x,y)); n+=1; co=['#ff4a5c','#ffd23e','#3aa0ff','#ff8ac0','#6cd06a'][n%5]
            if i in (0,7): ar.arbre(c,x,y,1.7*k,seed=n) if n%2 else [c.add(sph(.09,seg=8,ring=6).at(x+.35*cos(a*2.1),y+.35*sin(a*2.1),.14),co,b,.6) for a in range(3)]
            elif i==1: c.add(sph(.34*k,seg=16,ring=11).at(x,y,.28*k),'#e8323c' if n%2 else '#5a8a3a',b,.25); c.add(cyl(.03,.16,.01,6).at(x,y,.62*k),'#3a6a2a',b)
            elif i==2: c.add(sph(.34*k,seg=16,ring=11).at(x,y,.3*k),co,b,.3,colf=lambda px,py,pz,x=x,y=y,co=co:co if int((math.atan2(py-y,px-x)+pi)/(pi/3))%2 else '#ffffff') if n%2 else c.add(sph(.3*k,.22*k,.12,12,8).at(x,y,.06),'#e8b98a',b,.8)
            elif i in (3,6): ar.lampadaire(c,x,y,1.7) if n%3==0 else ar.arbre(c,x,y,1.5*k,col='#3f7a6a' if i==3 else '#4f9a5a',seed=n)
            elif i==4: ar.sapin(c,x,y,1.9*k,True,n)
            elif i==5: c.add(sph(.3*k,.3*k,.36*k,14,10).at(x,y,1.1),co,b,.2); c.add(tube([(x,y,0),(x,y,.8)],.02,5),'#ffffff',b)
            elif i==8: c.add(sph(.42*k,seg=9,ring=6).at(x,y,.1),'#5a2a3a',b,.95)
            else: c.add(sph(.55*k,.55*k,.1,20,8).at(x,y,0),'#d8a82a',b,.9)
def carte_route(noms):
    reset(); kit.Q=1.2
    # sol en grille colorée, chemin peint dedans
    nx,ny=130,900; x0,x1,y0,y1=-10.5,10.5,-4,108; r=rnd(1); xs=np.linspace(x0,x1,nx); ys=np.linspace(y0,y1,ny); V=[]; C=[]
    for y in ys:
        base=teinte(y); rx=route(y/L)
        for x in xs:
            d=abs(x-rx)/math.sqrt(1+(AMP*pi/L*math.cos(y/L*pi+.6))**2); dam=1.06 if (math.floor(x/1.25)+math.floor(y/1.25))%2 else .95; q=base*dam; z=.16*math.sin(x*1.3+y*.7)*math.cos(y*.9-x*.4)*min(1,max(0,(d-1.0)/1.2))+max(0,abs(x)-7.7)**2*.10
            V.append((x,y,z)); C.append(q)
    F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]; me=bpy.data.meshes.new('sol'); me.from_pydata(V,[],F); me.polygons.foreach_set('use_smooth',[True]*len(F)); C=np.clip(np.array(C),0,1); paint(me,C,np.tile([.95,0],(len(C),1)).astype(float)); me.materials.append(mat()); bpy.context.scene.collection.objects.link(bpy.data.objects.new('sol',me))
    def f(c):
        # dalles de la route
        t=-.3
        while t<10.6:
            y=t*L; x=route(t); a=math.degrees(math.atan(AMP*pi/L*math.cos(t*pi+.6))); i=int(max(0,min(9,t))); p=['#ffe2a8','#fff3dc','#e0b070','#c0c8e8','#a8d8f8','#ffd23e','#f8d84a','#fff0cc','#e8a060','#fff8dc'][i]
            for j in range(3): c.add(box(.50,.44,.16,.06,2).at((j-1)*.54+(.12 if int(t*20)%2 else -.12),0,.04).rot('z',-a).at(x,y,0),mix(p,'#8a6a4a',.22*r.random()),'root',.85)
            t+=.0475*math.cos(rad(a))
        n0=len(c.parts); villes(c)
        for p in c.parts[n0:]: V_=np.array(p[0].V,float); V_[:,0]+=ECART*(1 if V_[:,0].mean()>0 else -1); p[0].V=V_
        garnir(c,[p[0].V.mean(0)[:2] for p in c.parts[n0:]]+[(x+ECART*(1 if x>0 else -1),y) for _,_,_,x,y,_,_ in STATUES])
    decor(f)
    for n,cl,u,x,y,yaw,k in STATUES: pose(n,cl,u,x+ECART*(1 if x>0 else -1),y,yaw,k)
    W=LARG*PX; H=980; HB=384; se,ce=math.sin(rad(EL)),math.cos(rad(EL)); hv=H/PX; tot=100*se; sc,lamp=studio(W,H,14,(.60,.68,.86)); sc.cycles.max_bounces=2; sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.look='None'; sc.view_settings.exposure=-.1; lamp('SUN',3.9,(-5,-5,8),(0,0,0),col=(1,.95,.85))
    for i in range(6): # le dernier morceau, plus bas, donne de l'air au-dessus de la Lune
        if noms and str(i) not in noms: continue
        h=hv if i<5 else HB/PX; sc.render.resolution_y=H if i<5 else HB; v=(i+.5)*hv if i<5 else 5*hv+h/2; y=v/se; T=v3(0,y,0); D=60; o=camera((0,y-D*ce,D*se),(0,y,0),ortho=h); o.data.sensor_fit='VERTICAL'; o.data.clip_end=300; shoot(f'../img/m/route{i}.webp',80); print('route',i,flush=True)
    print('total',5*hv+HB/PX,'unités écran ; région',L*se)
if __name__=='__main__':
    if A[0]=='scene': [scene(n) for n in (A[1:] or S)]
    else: carte_route(A[1:])
