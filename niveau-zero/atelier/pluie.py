# Les matières du chemin de pluie (Poly Haven, CC0) et ses rameaux d'érable. python pluie.py <dossier des cartes 1k : nom_Diffuse, nom_nor_dx, nom_AO, nom_Displacement>
# img/pluie-s-c/n.webp : le sol, 3 cases de 1024 (pavés, feuilles mortes, mousse) ; img/pluie-m-c/n.webp : 4 x 2 cases de 512 ; img/pluie-f-c/n.webp : rameaux d'érable, feuilles seules (n.b : la découpe)
import sys,glob,os; import numpy as np; from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter
D=sys.argv[1]; J=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/img/'
def lire(n,k,T,mode='RGB'):
    f=glob.glob(f'{D}/{n}_{k}.*'); 
    if not f: return np.ones((T,T)) if mode=='L' else np.ones((T,T,3))*.5
    im=Image.open(f[0])
    if im.mode.startswith('I'): im=Image.fromarray((np.asarray(im,np.float32)/257).astype(np.uint8))
    return np.asarray(im.convert(mode).resize((T,T),Image.LANCZOS),np.float32)/255
plat=lambda a,s: a-np.stack([gaussian_filter(a[...,i],s,mode='wrap') for i in range(3)],-1)+a.mean((0,1))
def case(n,T,ton=(1,1,1),ao=.6,relief=1.,adoucir=0,haut=None):
    c=lire(n,'Diffuse',T); c=plat(c,adoucir) if adoucir else c; a=lire(n,'AO',T,'L'); m=lire(n,'nor_dx',T)*2-1; h=lire(n,'Displacement',T,'L'); lo,hi=np.percentile(h,1),np.percentile(h,99); h=np.clip((h-lo)/max(hi-lo,1e-3),0,1)
    c=c*np.array(ton)*(1-ao+ao*a[...,None]); return np.clip(c,0,1),np.stack([np.clip(m[...,0]*relief*.5+.5,0,1),np.clip(m[...,1]*relief*.5+.5,0,1),h],-1)
def ecrire(nom,L,col,q=(82,86)):
    T=L[0][0].shape[0]; li=(len(L)+col-1)//col
    for k,s in ((0,'c'),(1,'n')):
        P=np.zeros((li*T,col*T,3)); 
        for i,x in enumerate(L): P[i//col*T:i//col*T+T,i%col*T:i%col*T+T]=x[k]
        Image.fromarray((np.clip(P,0,1)*255).round().astype(np.uint8)).save(f'{J}pluie-{nom}-{s}.webp',quality=q[k],method=6); print(nom,s,os.path.getsize(f'{J}pluie-{nom}-{s}.webp')//1024,'Ko')
if 'f' not in sys.argv[2:]: ecrire('s',[case('grey_stone_path',1024,(1,1,1.03),.75,1.15,160),case('forest_leaves_03',1024,(1.15,1.,.9),.7,1.,120),case('forrest_ground_01',1024,(.62,.80,.50),.6,1.,120)],3,(80,84))
if 'f' not in sys.argv[2:]: ecrire('m',[case('japanese_cedar_bark',512,(1.05,1,.95),.7,1.3),case('rough_wood',512,(1,1,1),.7,1.1),case('weathered_planks',512,(1,1,1),.6,1.),case('rock_boulder_dry',512,(.80,.82,.84),.5,1.1,60),case('thatch_roof_angled',512,(1.15,1.05,.9),.6,1.2),case('rough_linen',512,(1,1,1),.3,1.4),case('bark_platanus',512,(.75,.72,.70),.6,1.1,60),case('grey_roof_tiles_02',512,(.85,.88,.95),.7,1.1)],4)
# ---------- les érables : chaque feuille est une vraie feuille à sept lobes, avec ses nervures ----------
R=np.random.default_rng(4)
def feuille(t,teinte): # une feuille de t points, pointe vers le haut
    S=4; n=int(t*S); im=Image.new('RGBA',(n,n),(0,0,0,0)); d=ImageDraw.Draw(im); C=np.array([n*.5,n*.66]); LB=[(-128,.40),(-82,.62),(-40,.86),(0,1.),(40,.86),(82,.62),(128,.40)]; pts=[]; f=lambda a,r:(C[0]+np.sin(np.radians(a))*r*n*.62,C[1]-np.cos(np.radians(a))*r*n*.62)
    for i,(a,l) in enumerate(LB):
        a+=R.uniform(-4,4); l*=R.uniform(.92,1.06)
        if i==0: pts.append(f(-172,.08))
        for q in np.linspace(0,1,14): w=.19*(1-q)**.62*(1+.13*np.sin(q*52)); pts.append(f(a-np.degrees(np.arctan2(w,.30+q*.70)),l*(.30+.70*q)))
        for q in np.linspace(1,0,14)[1:]: w=.19*(1-q)**.62*(1+.13*np.sin(q*52)); pts.append(f(a+np.degrees(np.arctan2(w,.30+q*.70)),l*(.30+.70*q)))
        if i==6: pts.append(f(172,.08))
    base=np.array(teinte); d.polygon(pts,fill=tuple(int(v) for v in base)+(255,)); cl=tuple(int(min(255,v*1.22+8)) for v in base)
    for a,l in LB: d.line([tuple(C),f(a,l*.94)],fill=cl+(255,),width=max(1,n//110))
    d.line([tuple(C),(C[0]+n*.02,n*.985)],fill=tuple(int(v*.6) for v in base)+(255,),width=max(1,n//50))
    g=np.asarray(im,np.float32).copy(); yy,xx=np.mgrid[0:n,0:n]/n; b=gaussian_filter(R.normal(size=(n,n)),n*.05); b/=np.abs(b).max(); g[...,:3]*=(1+.28*b+.25*(.5-yy))[...,None]; im=Image.fromarray(np.clip(g,0,255).astype(np.uint8)); return im.resize((int(t),int(t)),Image.LANCZOS)
TT=[(128,22,20),(150,32,22),(102,15,18),(166,52,26),(118,18,26),(84,13,17),(154,40,20)]
def rameau(T,graine_,nb): # des brindilles en éventail, chargées de feuilles
    global R; R=np.random.default_rng(graine_); im=Image.new('RGBA',(T,T),(0,0,0,0)); d=ImageDraw.Draw(im); P=[]
    def brin(x,y,a,l,k):
        if l<18 or k>3: return
        q=[]; 
        for i in range(8): x+=np.sin(a)*l/8; y-=np.cos(a)*l/8; a+=R.uniform(-.12,.12); q.append((x,y)); P.append((x,y,a,k))
        d.line([q[0]]+q,fill=(44,30,26,255),width=max(1,5-k*2)); 
        for i in (2,4,6): brin(*q[i],a+R.choice([-1,1])*R.uniform(.5,1.0),l*R.uniform(.45,.62),k+1)
    brin(T*.5,T*.98,0,T*.62,0); brin(T*.5,T*.80,-.95,T*.50,1); brin(T*.5,T*.78,.95,T*.50,1); brin(T*.5,T*.6,-.5,T*.42,1); brin(T*.5,T*.55,.55,T*.42,1); P=[p for p in P if p[1]<T*.90]; R.shuffle(P)
    for i in range(nb):
        x,y,a,k=P[i%len(P)]; t=int(T*R.uniform(.105,.150)); f=feuille(t,TT[R.integers(len(TT))]); o=(.45+.55*i/nb); f=Image.fromarray((np.asarray(f,np.float32)*np.array([o,o,o,1])).astype(np.uint8)); f=f.rotate(-np.degrees(a)+R.uniform(-75,75)+R.choice([0,0,180])*.3,expand=True,resample=Image.BICUBIC); im.alpha_composite(f,(int(np.clip(x-f.width/2+R.uniform(-26,26),0,T-f.width)),int(np.clip(y-f.height/2+R.uniform(-20,26),0,T-f.height))))
    return im
def cuire(im): # couleur étalée hors de la découpe, relief tiré des feuilles
    a=np.asarray(im,np.float32)/255; al=a[...,3]; c=a[...,:3]; w=al.copy(); acc=c*w[...,None]; 
    for s in (1,2,4,8,16,40): b=np.stack([gaussian_filter(c[...,i]*al,s) for i in range(3)],-1)/np.maximum(gaussian_filter(al,s),1e-4)[...,None]; m=(w<.02)[...,None]; acc=np.where(m,b,acc); w=np.maximum(w,(gaussian_filter(al,s)>.02)*.03)
    c=np.where(al[...,None]>.5,c,acc if True else c); l=gaussian_filter(c.mean(-1)*al,1.2); gx=np.gradient(l,axis=1)*9; gy=np.gradient(l,axis=0)*9; return np.clip(c,0,1),np.stack([np.clip(.5-gx*.5,0,1),np.clip(.5-gy*.5,0,1),al],-1)
F=[rameau(512,11,250),rameau(512,29,270)]; seule=Image.new('RGBA',(512,512),(0,0,0,0)); R=np.random.default_rng(8)
for i in range(4): f=feuille(232,TT[[1,3,0,6][i]]); seule.alpha_composite(f,(i%2*256+12,i//2*256+12))
ecrire('f',[cuire(x) for x in F+[seule]],3,(86,88))
