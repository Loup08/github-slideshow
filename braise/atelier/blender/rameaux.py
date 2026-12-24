# Rameaux modélisés pétale par pétale, aiguille par aiguille, puis rendus : img/ram-c.webp (couleur) et img/ram-n.webp (normale xy, transparence).
from commun import *; import sys; from PIL import Image; from math import *
R=np.random.default_rng(12); Ps,Fs,Cs=[],[],[]; nb=0
def ajout(P,F,C):
    global nb; Ps.append(P); Fs.append(np.asarray(F)+nb); Cs.append(np.broadcast_to(C,(len(P),3))); nb+=len(P)
def rot(a,b,c): ca,sa,cb,sb,cc,sc=cos(a),sin(a),cos(b),sin(b),cos(c),sin(c); return np.array([[cc,-sc,0],[sc,cc,0],[0,0,1]])@np.array([[1,0,0],[0,cb,-sb],[0,sb,cb]])@np.array([[ca,-sa,0],[sa,ca,0],[0,0,1]])
def feuille(l,w,creux,notch=0,nu=5,nv=7,pli=0):
    u,v=np.meshgrid(np.linspace(-1,1,nu),np.linspace(0,1,nv)); la=w*np.sin(np.pi*v**.75)**.75; x=u*la; y=v*l*(1-notch*.16*(1-np.abs(u))*(v>.9)); z=creux*(v**2)*l+.35*la*np.abs(u)**1.6*(1 if pli==0 else pli); I=np.arange(nu*nv).reshape(nv,nu); return np.c_[x.ravel(),y.ravel(),z.ravel()],np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4),u.ravel(),v.ravel()
def tige(pts,r,c):
    pts=np.asarray(pts,float); n=len(pts); k=5; P=[]; 
    for i,p in enumerate(pts): a=np.arange(k)/k*6.283; P.append(p+np.c_[np.cos(a),np.sin(a)*.5,np.sin(a)]*r*(1-.6*i/n))
    I=np.arange(n*k).reshape(n,k); J=np.roll(I,-1,1); ajout(np.concatenate(P),np.stack([I[:-1],J[:-1],J[1:],I[1:]],-1).reshape(-1,4),np.array(c))
def fleur(c,M,s,ton):
    for i in range(5): P,F,u,v=feuille(.5,.23,.28+R.random()*.15,1); a=i*1.2566+R.normal()*.06; Q=P@rot(0,.25,a).T@M.T*s+c; t=v[:,None]; ajout(Q,F,(np.array([.62,.10,.22])*(1-t)**1.6+np.array([.98,.62,.72])*ton*(1-(1-t)**1.6))*(.9+.2*R.random()))
    for i in range(7): a=R.random()*6.28; d=np.array([cos(a)*.13,sin(a)*.13,.20])*(.7+.5*R.random()); q=(np.stack([[0,0,0],d*.5,d])@M.T)*s+c; tige(q,.010*s,(.95,.75,.45))
def cerisier(g,n,ray):
    global R; R=np.random.default_rng(g)
    for b in range(5): a=b*1.25+R.random(); t=np.linspace(0,.75,6); tige(np.c_[np.cos(a+t*.6)*t,np.sin(a+t*.6)*t,-.25+t*.1],.025,(.16,.09,.07))
    for i in range(n): a=R.random()*6.283; q=sqrt(R.random())*ray*(.75+.25*sin(a*3+g)+.12*sin(a*7)); z=.28*(1-(q/ray)**2)+R.normal()*.07; fleur(np.array([cos(a)*q,sin(a)*q,z]),rot(R.random()*6,R.normal()*.55+q*.4*0,R.random()*6),.24+R.random()*.10,.82+.22*R.random())
    for i in range(9): a=R.random()*6.283; q=.62+R.random()*.22; P,F,u,v=feuille(.24,.05,.1); ajout(P@rot(0,.3,a-1.57).T+[cos(a)*q,sin(a)*q,.05],F,np.array([.42,.20,.12])*(.7+.6*v[:,None]))
def aiguilles(c,d,n,l,ouv):
    d=np.array(d,float); d/=np.linalg.norm(d)
    for i in range(n):
        e=d+R.normal(size=3)*ouv; e/=np.linalg.norm(e); L=l*(.75+.4*R.random()); w=np.cross(e,[0,0,1.]); w/=np.linalg.norm(w)+1e-6; w*=.0085; b=R.random()*.05; P=np.stack([c-w,c+w,c+e*L*.6+w*.9+[0,0,.02],c+e*L*.6-w*.9+[0,0,.02],c+e*L]); ajout(np.r_[P,P[-1:]],[[0,1,2,3],[3,2,4,5]],np.array([[.05,.10,.05]]*2+[[.16,.30,.12]]*2+[[.42,.52,.22]]*2)*(.65+.6*R.random()))
def pin(g,plat):
    global R; R=np.random.default_rng(g)
    for b in range(9 if plat else 7):
        a=b*6.283/9+R.random()*.4 if plat else 1.57+(b-3)*.42+R.normal()*.08; t=np.linspace(0,.62+R.random()*.2,6); pts=np.c_[np.cos(a+t*.3)*t,np.sin(a+t*.3)*t-(0 if plat else .55),t*0]; tige(pts,.022,(.20,.13,.09))
        for k in(1,2,3,4,5,5): p=pts[k]+np.r_[R.normal(size=2)*.07,.04]; aiguilles(p,[cos(a+R.normal()*.7),sin(a+R.normal()*.7),.9 if plat else .25],58,.27,.55)
def buisson(g):
    global R; R=np.random.default_rng(g)
    for i in range(210): a=R.random()*6.283; q=sqrt(R.random())*.72*(.8+.2*sin(a*4)); P,F,u,v=feuille(.26+R.random()*.1,.085,.12,nv=6); c=np.array([.07,.15,.06])*(1-v[:,None])+np.array([.22,.38,.13])*v[:,None]; c=c*(.6+.7*R.random())*(1-.25*(np.abs(u)<.1)[:,None]); ajout(P@rot(0,.5+R.normal()*.5,a-1.57+R.normal()*.9).T+[cos(a)*q*.85,sin(a)*q*.85,.3*(1-q)+R.normal()*.06],F,c)
def fougere(g):
    global R; R=np.random.default_rng(g)
    for b in range(9):
        a=1.57+(b-4)*.30+R.normal()*.06; L=1.3+R.random()*.35; t=np.linspace(0,1,22); x=np.cos(a)*L*t*.8; y=-.95+np.sin(a)*L*t*(1.25-.45*t*abs(b-4)/4); z=t*(1-t)*.6+b*.02; pts=np.c_[x,y,z]; tige(pts,.011,(.14,.20,.07))
        for k in range(3,21):
            d=pts[k]-pts[k-1]; an=atan2(d[1],d[0]); l=.24*sin(pi*(k/22)**.8)+.03
            for s in(-1,1): P,F,u,v=feuille(l,l*.16,-.1,nu=3,nv=4); ajout(P@rot(0,.15,an-1.57+s*1.05).T+pts[k],F,(np.array([.07,.17,.06])*(1-v[:,None])+np.array([.26,.44,.13])*v[:,None])*(.7+.5*R.random()))
def herbe(g,n,fl):
    global R; R=np.random.default_rng(g)
    for i in range(n):
        x0=R.normal()*.30; h=(.9+R.random()*.95)*(1-abs(x0)*.55); pen=x0*.9+R.normal()*.28; t=np.linspace(0,1,8); w=(.022+.014*R.random())*(1-t**2.2)+.002; x=x0*.8+pen*t**2; y=-.98+h*t*(1-.10*abs(pen)*t); z=np.full(8,R.random()*.5); P=np.r_[np.c_[x-w,y,z],np.c_[x+w,y,z+.012]]; F=[[k,k+8,k+9,k+1] for k in range(7)]; c=np.array([.05,.09,.03])*(1-t[:,None])+(np.array([.30,.42,.13]) if R.random()<.8 else np.array([.48,.44,.20]))*t[:,None]; ajout(P,F,np.r_[c,c]*(.7+.6*R.random()))
    for i in range(fl): x=R.normal()*.35; y=.1+R.random()*.6; tige([[x*.7,-.95,.55],[x*.9,-.2,.55],[x,y,.55]],.010,(.12,.2,.07)); fleur(np.array([x,y,.58]),rot(R.random()*6,R.normal()*.4,0),.24,1.0)
def rendre(k):
    global nb; Ps.clear(); Fs.clear(); Cs.clear(); nb=0; s=vide(28); s.cycles.max_bounces=0; s.render.film_transparent=True; s.render.resolution_x=s.render.resolution_y=512; s.cycles.pixel_filter_type='BLACKMAN_HARRIS'; s.world.light_settings.distance=.25
    [lambda:cerisier(1,120,.84),lambda:cerisier(2,92,.80),lambda:pin(3,1),lambda:pin(4,0),lambda:buisson(5),lambda:fougere(6),lambda:herbe(7,95,0),lambda:herbe(8,70,7)][k]()
    o=maille('r',np.concatenate(Ps),np.concatenate(Fs),np.concatenate(Cs)); cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=2.02; c=bpy.data.objects.new('c',cd); c.location=(0,0,5); bpy.context.collection.objects.link(c); s.camera=c
    def coul(t,e): a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='Col'; b=t.nodes.new('ShaderNodeAmbientOcclusion'); b.inputs['Distance'].default_value=.22; b.samples=6; t.links.new(a.outputs[0],b.inputs[0]); t.links.new(b.outputs[0],e.inputs[0])
    def norm(t,e): g=t.nodes.new('ShaderNodeNewGeometry'); m=t.nodes.new('ShaderNodeVectorMath'); m.operation='MULTIPLY_ADD'; m.inputs[1].default_value=(.5,.5,.5); m.inputs[2].default_value=(.5,.5,.5); t.links.new(g.outputs['Normal'],m.inputs[0]); t.links.new(m.outputs[0],e.inputs[0])
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    for f,q in((coul,'c'),(norm,'n')): o.data.materials.clear(); o.data.materials.append(mat_emission(f)); s.render.filepath=f'{TMP}/ram{k}{q}.png'; bpy.ops.render.render(write_still=True)
if len(sys.argv)>1: [rendre(int(a)) for a in sys.argv[1:]]
else:
    from scipy.ndimage import distance_transform_edt as edt
    C=np.zeros((1024,2048,3)); N=C.copy()
    for k in range(8):
        a=np.asarray(Image.open(f'{TMP}/ram{k}c.png'),float)/255; n=np.asarray(Image.open(f'{TMP}/ram{k}n.png'),float)/255; al=a[...,3]; i=edt(al<.6,return_distances=False,return_indices=True); y,x=k//4*512,k%4*512; C[y:y+512,x:x+512]=np.clip(a[i[0],i[1],:3],0,1)**(1/2.2); n=n[i[0],i[1],:3]; N[y:y+512,x:x+512]=np.dstack([n[...,0],n[...,1],al])
    for f,a,q in(('ram-c',C,86),('ram-n',N,88)): Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(f'{JEU}/img/{f}.webp',quality=q,method=5); print(f,os.path.getsize(f'{JEU}/img/{f}.webp'))
