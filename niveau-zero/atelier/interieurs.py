# Les intérieurs : pièces creuses, meubles scannés Poly Haven (domaine public), lumière des lanternes et du jour cuite sommet par sommet.
# python atelier/interieurs.py <dossier des gltf>  →  js/interieurs.js, img/meubles-c.webp, img/meubles-n.webp
import sys,json,os,base64,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scans import *
from mathutils.bvhtree import BVHTree
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter
SRC=sys.argv[1]; ICI=os.path.dirname(os.path.abspath(__file__))+'/..'; rng=np.random.default_rng(5); K=1/.58
BOIS,SHOJI,CREPI,PIERRE,LAQUE,LAITON,PAPIER,PL=1,2,3,4,5,6,7,20
# ---------- la planche des meubles ----------
W,H=4096,2048; PC=np.zeros((H,W,3),np.uint8); PN=np.full((H//2,W//2,3),(128,128,255),np.uint8); CASE={}
def poser_image(nom,x,y,t,c,n=None):
    PC[y:y+t,x:x+t]=np.asarray(Image.fromarray(np.clip(c,0,255).astype(np.uint8)).resize((t,t),Image.LANCZOS)); h=t//2
    if n is not None: PN[y//2:y//2+h,x//2:x//2+h]=np.asarray(Image.fromarray(n).resize((h,h),Image.LANCZOS))
    CASE[nom]=(x,y,t)
def scan(nom,x,y,t,lum=1,rvb=(1,1,1),mot='_diff'):
    d=f'{SRC}/{nom}/textures'; f=lambda m:np.asarray(Image.open(f'{d}/'+sorted(q for q in os.listdir(d) if m in q)[0]).convert('RGB')); poser_image(nom,x,y,t,f(mot).astype(float)*lum*np.array(rvb),f('_nor_gl'))
GR=['chinese_cabinet','chinese_commode','chinese_console_table','chinese_screen_panels','chinese_armchair','chinese_stool','chinese_tea_table','wooden_bookshelf_worn','treasure_chest','lion_head','concrete_cat_statue','tatami_mat','wine_barrel_01','horse_statue_01','book_encyclopedia_set_01','barrel_stove','wooden_table_02','wooden_bucket_02','wicker_basket_02','tea_set_01']
TON={'horse_statue_01':(1.0,(.62,.70,.60)),'chinese_cabinet':(1.35,),'chinese_commode':(1.35,),'chinese_console_table':(1.35,),'chinese_armchair':(1.35,),'chinese_stool':(1.3,),'chinese_tea_table':(1.3,),'wooden_bookshelf_worn':(.80,(1,.80,.62)),'lion_head':(1.6,(1.25,1,.62)),'tatami_mat':(1.1,)}
for k,n in enumerate(GR): scan(n,k%8*512,k//8*512,512,*TON.get(n,(1.1,)))
PT=['brass_pot_01','brass_vase_04','ceramic_vase_01','ceramic_vase_03','jug_01','katana_stand_01','potted_plant_04','wooden_bowl_02','wooden_candlestick']
TP={'ceramic_vase_01':(1,(.45,.62,.80)),'ceramic_vase_03':(1,(.80,.42,.32)),'brass_pot_01':(1.5,),'brass_vase_04':(1.5,)}
for k,n in enumerate(PT): scan(n,2048+k%8*256,1024+k//8*256,256,*TP.get(n,(1.1,)))
# tissus et papier peints ici
g=np.mgrid[0:512,0:512]/512; vv,uu=g
def fil(a=.10): b=rng.standard_normal((512,512)); return 1+a*(gaussian_filter(b,(0,3))*2+gaussian_filter(b.T,(3,0))*2)
def vagues(fond,trait,n=8): # seigaiha
    r=np.zeros((512,512)); 
    for j in range(2*n+2):
        cy=j/(2*n); X=(uu*n+(.5 if j%2 else 0))%1-.5; Y=(vv-cy)*n; d=np.hypot(X,Y); m=(d<.5)&(Y<=0); f=np.abs(((d*8)%1)-.5)<.17; r=np.where(m,np.where(f,1,0),r)
    r=gaussian_filter(r,.8)[...,None]; return (np.array(fond)*(1-r)+np.array(trait)*r)*fil()[...,None]
def bord(c,coul,l=.05): m=(np.minimum(np.minimum(uu,1-uu),np.minimum(vv,1-vv))<l)[...,None]; return np.where(m,np.array(coul)*fil()[...,None],c)
def tapis():
    c=np.ones((512,512,3))*np.array([120,26,24]); im=Image.fromarray(c.astype(np.uint8)); d=ImageDraw.Draw(im); o=(206,160,84); e=(36,40,66)
    for k,(m,co,l) in enumerate([(14,e,26),(44,o,5),(56,e,3),(74,o,2)]): d.rectangle([m,m,511-m,511-m],outline=co,width=l)
    for r,co,l in[(150,o,5),(138,e,12),(112,o,3)]: d.ellipse([256-r,256-r,256+r,256+r],outline=co,width=l)
    for a in range(12): t=a*np.pi/6; x,y=256+76*np.cos(t),256+76*np.sin(t); d.ellipse([x-26,y-26,x+26,y+26],outline=o,width=3)
    d.ellipse([236,236,276,276],fill=o)
    for x in(100,411):
        for y in(100,411): d.regular_polygon((x,y,24),6,fill=o); d.regular_polygon((x,y,15),6,fill=e)
    return np.asarray(im).astype(float)*fil(.16)[...,None]
def rouleau(): # montagne à l'encre, soleil rouge
    c=np.ones((512,512,3))*np.array([222,208,178])*(1+.05*gaussian_filter(rng.standard_normal((512,512)),6)[...,None]*6); s=np.hypot((uu-.66)*.55,(vv-.27))<.062; c[s]=[176,42,30]
    for k,(b,am,en) in enumerate([(.50,.20,.34),(.62,.16,.55),(.76,.12,.85)]):
        x=np.linspace(0,1,512); q=gaussian_filter(rng.standard_normal(512),26); q/=np.abs(q).max(); q2=gaussian_filter(rng.standard_normal(512),5); q2/=np.abs(q2).max(); l=b-am*(q*.6+.4*np.exp(-((x-(.32+.2*k))/.13)**2)*1.6)+q2*.012; d=vv-l[None]; a=np.where(d>0,np.exp(-d*(9-k*1.5)),0)*en; a*=1+.25*gaussian_filter(rng.standard_normal((512,512)),(7,2))*6; a=np.clip(a,0,1)[...,None]; c=c*(1-a)+np.array([34,32,38])*a
    im=Image.fromarray(np.clip(c,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); d.rectangle([440,440,474,476],fill=(170,34,26)); return np.asarray(im).astype(float)
def fleurs(): # tenture de la couette : pétales clairs sur indigo
    im=Image.new('RGB',(512,512),(40,52,96)); d=ImageDraw.Draw(im)
    for _ in range(46):
        x,y,r=rng.uniform(0,512),rng.uniform(0,512),rng.uniform(10,20)
        for a in range(5): t=a*1.2566+r; d.ellipse([x+r*np.cos(t)-r*.7,y+r*np.sin(t)-r*.7,x+r*np.cos(t)+r*.7,y+r*np.sin(t)+r*.7],fill=(236,186,196) if r>14 else (226,222,214))
        d.ellipse([x-r*.3,y-r*.3,x+r*.3,y+r*.3],fill=(214,120,120))
    return np.asarray(im).astype(float)*fil(.12)[...,None]
for k,(n,c) in enumerate([('indigo',bord(vagues((34,48,88),(150,166,196)),(26,34,64))),('rouge',bord(vagues((134,30,28),(196,120,72),6),(92,18,20))),('couette',fleurs()),('rouleau',rouleau()),('tapis',tapis()),('lin',np.ones((512,512,3))*np.array([214,204,184])*fil(.16)[...,None])]): poser_image(n,k*512,1536,512,c)
# ---------- les meubles, à l'échelle du monde (mètres) ----------
CIBLE={'chinese_cabinet':1500,'chinese_commode':900,'chinese_console_table':700,'chinese_screen_panels':500,'chinese_armchair':900,'chinese_stool':420,'chinese_tea_table':700,'wooden_bookshelf_worn':420,'treasure_chest':1100,'lion_head':1500,'concrete_cat_statue':1100,'wine_barrel_01':420,'horse_statue_01':1600,'book_encyclopedia_set_01':320,'barrel_stove':420,'wooden_table_02':196,'wooden_bucket_02':360,'wicker_basket_02':500,'tea_set_01':900,'brass_pot_01':320,'brass_vase_04':260,'ceramic_vase_01':260,'ceramic_vase_03':160,'jug_01':300,'katana_stand_01':260,'potted_plant_04':420,'wooden_bowl_02':200,'wooden_candlestick':240}
M={}
for n,c in CIBLE.items():
    L_=[o[:3] for o in lire(SRC,n)]; tot=sum(len(o[1]) for o in L_); o=joindre([alleger(q,max(12,int(c*len(q[1])/tot))) for q in L_] if tot>c else L_); P,F,U=o; ab=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1); F=F[ab>1e-10]; P=P-V((P[:,0].min()+P[:,0].max())/2,P[:,1].min(),(P[:,2].min()+P[:,2].max())/2)
    if n=='chinese_commode': P=P*.38
    x,y,t=CASE[n]; u=np.where((U<-.001)|(U>1.001),U%1,U); u=(np.clip(u,.002,.998)*t+[x,y])/[W,H]; M[n]=(P,F,u,normales(P,F),np.full(len(P),PL)); 
print({n:len(m[1]) for n,m in M.items()})
def tuile(nom,u): x,y,t=CASE[nom]; return (np.clip(u,.004,.996)*t+[x,y])/[W,H]
def coussin(tis,l,h,p,n=7): # carreau de tissu rebondi
    a=np.linspace(-1,1,n); X,Z=np.meshgrid(a,a,indexing='ij'); f=(1-np.abs(X)**5)*(1-np.abs(Z)**5); f=np.maximum(f,0)**.5; G=[]
    for s in(1,-1): Q=np.stack([X*l/2,h/2+s*h/2*f,Z*p/2],-1).reshape(-1,3); I=np.arange(n*n).reshape(n,n); q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4); F=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); G.append((Q,F if s>0 else F[:,::-1],np.stack([X/2+.5,Z/2+.5],-1).reshape(-1,2)))
    P,F,U=joindre(G); return (P,F,tuile(tis,U),normales(P,F),np.full(len(P),PL))
class Piece:
    def __init__(s,w,d,y,h,ouvert): s.w,s.d,s.y,s.h=w,d,y,h; s.a,s.b=w/2-.17,d/2-.17; s.ouvert=ouvert; s.G=[]; s.lampes=[]; s.chocs=[]; s.lieux={}
    def add(s,P,F,U,N,L,opaque=1): s.G.append((np.asarray(P,float),np.asarray(F,int),np.asarray(U,float),np.asarray(N,float),np.asarray(L,float),opaque))
    def pan(s,o,u,v,lu,lv,couche,pas=.85,trous=(),ech=4,opaque=1,tis=None,uv=None): # rectangle quadrillé, trous=[(u0,u1,v0,v1)] ignorés par la lumière
        nu,nv=max(1,int(np.ceil(lu/pas))),max(1,int(np.ceil(lv/pas))); o,u,v=map(lambda q:np.array(q,float),(o,u,v)); a,b=np.meshgrid(np.linspace(0,lu,nu+1),np.linspace(0,lv,nv+1),indexing='ij'); P=o+a[...,None]*u+b[...,None]*v; I=np.arange((nu+1)*(nv+1)).reshape(nu+1,nv+1); q=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); F=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); n=np.cross(u,v)
        U=np.stack([a,b],-1).reshape(-1,2)/ech if uv is None else np.stack([a/lu*uv[0],b/lv*uv[1]],-1).reshape(-1,2); 
        if tis: U=tuile(tis,U)
        s.add(P.reshape(-1,3),F,U,np.tile(n,(P.shape[0]*P.shape[1],1)),np.full(P.shape[0]*P.shape[1],PL if tis else couche),opaque if not trous else ('t',trous,np.stack([a,b],-1).reshape(-1,2)))
    def boite(s,x,y,z,w,h,d,c,pas=1.4,faces='xXzZY',tis=None,ech=4):
        a,b,e,f=x-w/2,x+w/2,z-d/2,z+d/2; q=lambda o,u,v,lu,lv:s.pan(o,u,v,lu,lv,c,pas,ech=ech,tis=tis,uv=(1,1) if tis else None)
        if 'Z' in faces: q((a,y,f),(1,0,0),(0,1,0),w,h)
        if 'z' in faces: q((b,y,e),(-1,0,0),(0,1,0),w,h)
        if 'X' in faces: q((b,y,f),(0,0,-1),(0,1,0),d,h)
        if 'x' in faces: q((a,y,e),(0,0,1),(0,1,0),d,h)
        if 'Y' in faces: q((a,y+h,f),(1,0,0),(0,0,-1),w,d)
        if 'y' in faces: q((a,y,e),(1,0,0),(0,0,1),w,d)
    def tour(s,x,y,z,prof,c,seg=12,opaque=1):
        P,N,U=[],[],[]; m=len(prof)
        for j,(r,h) in enumerate(prof):
            q,p=prof[min(j+1,m-1)],prof[max(j-1,0)]; dr,dh=q[0]-p[0],q[1]-p[1]; l=np.hypot(dr,dh) or 1
            for i in range(seg+1): a=i/seg*2*np.pi; P.append([x+np.cos(a)*r,y+h,z+np.sin(a)*r]); N.append([np.cos(a)*dh/l,-dr/l,np.sin(a)*dh/l]); U.append([i/seg*(1 if c==PAPIER else max(1,round(r*6.28/4))),j/(m-1) if c==PAPIER else h/4])
        F=[t for j in range(m-1) for i in range(seg) for A in[j*(seg+1)+i] for t in([A,A+seg+1,A+1],[A+1,A+seg+1,A+seg+2])]; s.add(P,F,U,N,np.full(len(P),c),opaque)
    def sur(s): return s.y+.03
    def met(s,m,x,z,ry=0,y=0,e=1,dur=0): # un meuble : x, z en unités de la maison, y et taille en mètres
        P,F,U,N,L=M[m] if isinstance(m,str) else m; a=np.radians(ry); c,q=np.cos(a),np.sin(a); R=np.array([[c,0,q],[0,1,0],[-q,0,c]]); Q=P*e*K@R.T+V(x,s.sur()+y*K,z); s.add(Q,F,U,N@R.T,L)
        if dur: lo,hi=Q.min(0),Q.max(0); s.chocs.append([round(float(t),2) for t in((lo[0]+hi[0])/2,(lo[2]+hi[2])/2,(hi[0]-lo[0])/2*.94,(hi[2]-lo[2])/2*.94,s.y,hi[1])])
        return Q
    def lanterne(s,x,z,bas,r=.55,k=1.): # suspendue au plafond, son bas à « bas » unités du sol
        y=s.y+bas; s.tour(x,y,z,[(r*.45,0),(r*.88,r*.30),(r,r*.85),(r*.88,r*1.42),(r*.45,r*1.72)],PAPIER,14,0); s.tour(x,y-.05,z,[(.02,0),(r*.48,.01),(r*.48,.09)],LAQUE,12,0); s.tour(x,y+r*1.70,z,[(r*.48,0),(r*.48,.09),(.04,.14),(.03,s.h-bas-r*1.7)],LAQUE,12,0); s.lampes.append((x,y+r*.8,z,k,r*.7))
    def bougie(s,x,z,y,k=.10): yy=s.sur()+y*K; s.tour(x,yy,z,[(.055,0),(.055,.26),(.01,.27)],PAPIER,7,0); s.lampes.append((x,yy+.42,z,k,.05))
    def coque(s,tatami=None,porte=1.35,hp=3.3):
        a,b,y,h=s.a,s.b,s.sur(),s.h-.08; H_=h
        s.pan((-a,y,b),(1,0,0),(0,0,-1),2*a,2*b,BOIS); s.pan((-a,y+H_,-b),(1,0,0),(0,0,1),2*a,2*b,BOIS,1.1)
        def fen(axe,L,face): # mêmes fenêtres que la façade (decor.js, corps)
            n=max(1,round(L/3.4+1e-9)); p=L/n; r=[]
            for i in range(n):
                if (i*7+axe+round(s.w))%4==3 and s.ouvert<2: continue
                c=-L/2+(i+.5)*p; l=p*.39; u0,u1=c-l,c+l
                if face=='Z' and u1>-porte-.3 and u0<porte+.3:
                    if c<-.1: u1=-porte-.3
                    elif c>.1: u0=porte+.3
                    else: continue
                    if u1-u0<.7: continue
                r.append((u0,u1))
            return r,[-L/2+i*p for i in range(n+1)]
        for face,axe,L,D,l in(('z',0,s.w,b,a),('Z',0,s.w,b,a),('x',1,s.d,a,b),('X',1,s.d,a,b)):
            F_,E=fen(axe,L,face); sg=1 if face in 'ZX' else -1
            # repère du mur vu de l'intérieur : u horizontal, normale vers la pièce
            if axe==0: og=lambda t,e:(t,0,sg*(D-e)); u=(-sg,0,0)
            else: og=lambda t,e:(sg*(D-e),0,t); u=(0,0,sg)
            sens=u[0] if axe==0 else u[2]
            def pan(t0,t1,y0,y1,e,c,**k): q=np.array(og(t0 if sens>0 else t1,e),float); q[1]=y0; s.pan(q,u,(0,1,0),t1-t0,y1-y0,c,**k)
            tr=lambda t0,t1,y0:[((c0-t0,c1-t0,s.y+s.h*.14-y0,s.y+s.h*.80-y0) if sens>0 else (t1-c1,t1-c0,s.y+s.h*.14-y0,s.y+s.h*.80-y0)) for c0,c1 in F_]
            if face=='Z':
                for t0,t1 in((-l,-porte),(porte,l)): pan(t0,t1,y,y+H_,0,CREPI,trous=tr(t0,t1,y),pas=.7)
                pan(-porte,porte,s.y+hp,y+H_,0,CREPI,pas=.7)
            else: pan(-l,l,y,y+H_,0,CREPI,trous=tr(-l,l,y),pas=.7)
            for c0,c1 in F_: pan(c0,c1,s.y+s.h*.14,s.y+s.h*.80,.05,SHOJI,pas=1.2,opaque=0,uv=(max(1,round((c1-c0)/1.6)),1))
            def lisse(t0,t1,y0,h0,ep,c): q=og((t0+t1)/2,ep/2); s.boite(q[0],y0,q[2],t1-t0 if axe==0 else ep,h0,ep if axe==0 else t1-t0,c,1.6)
            for t0,t1 in(((-l,-porte),(porte,l)) if face=='Z' else ((-l,l),)): lisse(t0,t1,y,.34,.10,BOIS)
            lisse(-l,l,s.y+s.h*.83,.22,.16,BOIS); lisse(-l,l,s.y+s.h-.36,.28,.22,LAQUE if s.ouvert>1 else BOIS)
            for t in E:
                if face=='Z' and abs(t)<porte+.2: continue
                t=float(np.clip(t,-l+.14,l-.14)); lisse(t-.14,t+.14,y,H_,.17,LAQUE if s.ouvert>1 else BOIS)
            for c0,c1 in F_:
                for t in(c0,c1): lisse(t-.06,t+.06,s.y+s.h*.14,s.h*.66,.12,BOIS)
                for yy in(.13,.79): lisse(c0-.06,c1+.06,s.y+s.h*yy,.12,.13,BOIS)
        for x in(-porte-.11,porte+.11): s.boite(x,s.y,s.d/2,.22,hp+.1,.62,LAQUE,2)
        s.boite(0,s.y+hp,s.d/2,2*porte+.7,.22,.66,LAQUE,2,'xXzZyY')
        for x in np.arange(-a+1.4,a-.6,2.35): s.boite(x,s.y+s.h-.34,0,.26,.30,2*b,LAQUE if s.ouvert>1 else BOIS,1.6,'xXy')
        for z in(-b*.45,b*.45): s.boite(0,s.y+s.h-.48,z,2*a,.22,.22,LAQUE if s.ouvert>1 else BOIS,1.6,'zZy')
        if tatami:
            x0,z0,nx,nz=tatami; 
            for i in range(nx):
                for j in range(nz): s.pan((x0+i*3.1,y+.05,z0+j*3.1+3.1),(1,0,0),(0,0,-1),3.1,3.1,PL,.8,tis='tatami_mat',uv=(1,1))
            s.boite(x0+nx*1.55,s.y,z0+nz*1.55,nx*3.1+.16,.075,nz*3.1+.16,BOIS,1.6)
    def tapis(s,x,z,l,p,tis='tapis'): s.pan((x-l/2,s.sur()+.10,z+p/2),(1,0,0),(0,0,-1),l,p,PL,.7,tis=tis,uv=(1,1)); s.boite(x,s.y,z,l,.12,p,LAQUE,2,'xXzZ')
    def rouleau(s,x,z,ry,h=2.5,l=1.15,y=1.0,tis='rouleau'): # peinture suspendue
        a=np.radians(ry); u=V(np.cos(a),0,-np.sin(a)); n=V(np.sin(a),0,np.cos(a)); o=V(x,s.y+y,z)-u*l/2+n*.03; s.pan(o,u,(0,1,0),l,h,PL,.6,tis='indigo',uv=(.5,1)); s.pan(o+n*.02+u*.09+V(0,h*.14,0),u,(0,1,0),l-.18,h*.70,PL,.6,tis=tis,uv=(1,-1) if 0 else (1,1))
        for yy in(0,h): q=V(x,s.y+y+yy-.05,z)+n*.05; s.boite(q[0],q[1],q[2],(l+.2) if abs(u[0])>.5 else .09,.09,.09 if abs(u[0])>.5 else (l+.2),LAQUE,3,'xXzZyY')
    def futon(s,x,z,ry=0): 
        s.met(coussin('lin',1.02,.15,2.0),x,z,ry,.03); a=np.radians(ry); q=V(np.sin(a),0,np.cos(a)); c=V(x,0,z)+q*.28*K; s.met(coussin('couette',1.12,.17,1.42,9),c[0],c[2],ry,.10); t=V(x,0,z)-q*.74*K; s.met(coussin('rouge',.52,.17,.32),t[0],t[2],ry,.15); s.lieux['lit']=[round(float(x),2),round(float(z),2)]
    def coffre(s,x,z,ry): s.met('treasure_chest',x,z,ry,dur=1); s.lieux['coffre']=[round(x,2),round(z,2)]
    def livres(s,x,z,ry,n=4,vide=()): # rayonnage garni
        s.met('wooden_bookshelf_worn',x,z,ry,dur=1,e=1.0); a=np.radians(ry); u=V(np.cos(a),0,-np.sin(a)); f=V(np.sin(a),0,np.cos(a))
        P=M['wooden_bookshelf_worn'][0]; 
        for k,(yy,m,t,e) in enumerate(RAYONS[:n+2]):
            if k in vide: continue
            q=V(x,0,z)+u*t*K+f*.02*K; s.met(m,q[0],q[2],ry,yy,e)
RAYONS=[(1.555,'book_encyclopedia_set_01',-.28,1),(1.555,'ceramic_vase_01',.36,.6),(1.255,'wicker_basket_02',-.30,.75),(1.255,'book_encyclopedia_set_01',.28,1),(.955,'book_encyclopedia_set_01',-.27,1),(.955,'jug_01',.38,.9)]
P=M['wooden_bookshelf_worn'][0]; F=M['wooden_bookshelf_worn'][1]; nn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); ho=(nn[:,1]>0)&(np.abs(nn[:,1])>.95*np.linalg.norm(nn,axis=1)); hy=np.round(P[F[ho]][:,:,1].mean(1),2); niv=sorted({float(h) for h in hy if np.abs(nn[ho][hy==h][:,1]).sum()>.3}); print('étagères',niv)
et=[h for i,h in enumerate(niv) if i==0 or h-niv[i-1]>.1]; ha=[h for h in et if h<1.9][::-1]; RAYONS=[(ha[min(k//2,len(ha)-1)],)+r[1:] for k,r in enumerate(RAYONS)]
def table(s,x,z,n=4,qui='the',e=1.): # table basse, coussins, service
    s.met('chinese_tea_table',x,z,0,0,1.15*e,dur=1); y=.5*1.15*e
    for k in range(n): a=k*2*np.pi/n+np.pi/2*(n==2); s.met(coussin('rouge' if k%2 else 'indigo',.56,.12,.56),x+np.cos(a)*1.42*e,z+np.sin(a)*1.42*e,rng.uniform(-9,9)+(0 if n!=3 else k*60),.02)
    if qui=='the': s.met('tea_set_01',x,z,0,y,.92*e)
    else: s.met('jug_01',x-.25,z-.2,30,y); s.met('wooden_bowl_02',x+.4,z+.1,0,y,1.3); s.met('wooden_bowl_02',x-.3,z+.42,70,y,1.3)
def haute(s,x,z,ry=0): # table d'auberge et tabourets
    s.met('wooden_table_02',x,z,ry,0,1,dur=1); a=np.radians(ry); u=V(np.cos(a),0,-np.sin(a)); f=V(np.sin(a),0,np.cos(a))
    for su,sf in((-.30,.62),(.32,.60),(-.28,-.62),(.30,-.60)): q=V(x,0,z)+(u*su+f*sf)*K; s.met('chinese_stool',q[0],q[2],ry+rng.uniform(-12,12),0,.72)
    s.met('jug_01',x+u[0]*.2,z+u[2]*.2,rng.uniform(0,360),.8); 
    for t in(-.35,.36): q=V(x,0,z)+(u*t+f*rng.uniform(-.12,.12))*K; s.met('wooden_bowl_02',q[0],q[2],0,.8,1.25)
    q=V(x,0,z)-u*.05*K; s.met('wooden_candlestick',q[0],q[2],0,.8); s.bougie(q[0],q[2],.8+.215,.10)
# ---------- les cinq bâtiments ----------
T={}
s=T['maison']=Piece(10,8,2.4,4,1); a,b=s.a,s.b; s.coque((-4.72,-3.72,3,1)); s.tapis(1.0,.75,3.0,2.3)
table(s,1.0,-1.7,4); s.met('chinese_cabinet',4.0,-3.25,0,0,.72,dur=1); s.met('chinese_commode',1.0,-3.35,0,0,.95,dur=1); s.met('katana_stand_01',1.45,-3.35,0,.73,1.5); s.met('ceramic_vase_01',.25,-3.35,0,.73,.8); s.rouleau(1.0,-b+.02,0,1.75,1.0,1.75); s.futon(-3.55,-1.95); s.met('chinese_screen_panels',-1.75,-2.7,90,0,.92,dur=1); s.livres(4.35,.35,-90,4); s.coffre(-4.2,1.35,90); s.met('barrel_stove',-4.1,3.1,20,dur=1); s.met('brass_pot_01',-4.1,3.1,20,.80); s.met('wine_barrel_01',4.1,2.95,40,0,.82,dur=1); s.met('wooden_bucket_02',2.9,3.2,0,0,.8,dur=1); s.met('wicker_basket_02',-2.6,3.2,30); s.lanterne(1.0,-1.0,2.35,.52,1.0); s.lanterne(-3.0,1.2,2.75,.34,.35)
s=T['auberge']=Piece(14,10,2.4,4.2,1); a,b=s.a,s.b; s.coque()
s.boite(-3.6,s.y,-1.2,.95,1.75,5.4,LAQUE,.9,'xXzZ'); s.boite(-3.6,s.y+1.75,-1.2,1.25,.14,5.7,BOIS,.9,'xXzZYy'); s.chocs.append([-3.6,-1.2,.55,2.75,s.y,s.y+1.9]); s.met('concrete_cat_statue',-3.6,.9,70,1.10,1.5); s.met('tea_set_01',-3.6,-1.2,90,1.10,.9); s.met('jug_01',-3.6,-3.2,10,1.10,1.1); s.met('brass_vase_04',-3.6,.1,0,1.10,1.5)
for z,k in((-3.9,0),(-2.45,1),(-1.0,0)): s.met('wine_barrel_01',-6.1,z,90*k,0,.88,dur=1)
s.met('jug_01',-6.1,-3.9,0,.78,1.2); s.met('ceramic_vase_01',-6.1,-2.45,0,.78); s.met('wooden_bowl_02',-6.1,-1.0,0,.78,1.6); s.livres(-6.25,1.25,90,4,(2,)); s.met('barrel_stove',-6.1,3.9,0,0,1.05,dur=1); s.met('brass_pot_01',-6.1,3.9,0,.91,1.2); s.met('wooden_bucket_02',-4.9,4.2,0,0,.8,dur=1)
haute(s,.9,-2.9,0); haute(s,4.7,-.1,90); haute(s,1.0,.7,8); s.futon(5.75,-3.0); s.met('chinese_screen_panels',4.05,-3.7,90,0,1,dur=1); s.met('chinese_commode',5.4,4.3,180,0,.95,dur=1); s.met('potted_plant_04',4.9,4.3,0,.73,1.5); s.met('wooden_candlestick',5.9,4.3,0,.73,1.2); s.bougie(5.9,4.3,.73+.258,.12); s.rouleau(1.0,-b+.02,0,2.1,1.2,1.5); s.rouleau(6.83,1.9,-90,1.9,1.1,1.6)
for x,z,k in((-3.6,-2.6,.55),(-3.6,.3,.55),(1.0,-1.1,.9),(4.7,-.2,.7),(1.4,3.0,.5)): s.lanterne(x,z,2.75,.46,k)
s=T['tourelle']=Piece(8,8,2.4,4,1); a,b=s.a,s.b; s.coque(); s.tapis(0,-.2,3.6,3.6)
s.met('wooden_table_02',0,-1.0,0,0,1.15,dur=1); s.met('chinese_armchair',0,-2.35,0,0,.88,dur=1); s.met('book_encyclopedia_set_01',-.55,-1.15,8,.92,.9); s.met('wooden_candlestick',.75,-1.2,0,.92,1.2); s.bougie(.75,-1.2,.92+.258,.14); s.met('jug_01',.35,-.75,40,.92,.7); s.livres(-3.3,-1.0,90,4); s.livres(-3.3,1.55,90,4,(1,)); s.livres(3.3,-1.2,-90,4,(3,)); s.met('chinese_console_table',2.4,-3.45,0,0,.85,dur=1); s.met('concrete_cat_statue',2.4,-3.45,20,.56,1.3); s.met('brass_vase_04',1.6,-3.45,0,.56,1.3); s.met('ceramic_vase_03',-2.6,-3.3,20,0,1.7,dur=1); s.coffre(3.2,1.45,-90); s.met('wicker_basket_02',2.9,3.1,0); s.rouleau(-1.0,-b+.02,0,1.9,1.05,1.7); s.lanterne(0,.3,2.5,.50,.95)
s=T['pagode']=Piece(15,15,3.2,5.2,2); a,b=s.a,s.b; s.coque(None,1.9,3.9); s.tapis(0,.6,5.2,5.2)
for x in(-4.3,4.3):
    for z in(-3.6,3.6): s.tour(x,s.y,z,[(.62,0),(.62,.35),(.44,.42),(.42,s.h-.7),(.7,s.h-.45),(.7,s.h)],LAQUE,14); s.chocs.append([x,z,.45,.45,s.y,s.y+s.h])
for w,h,d,c in((6.6,.5,3.0,PIERRE),(5.2,1.0,2.2,LAQUE)): s.boite(0,s.y,-5.6,w,h,d,c,.9)
s.chocs+= [[0,-5.6,3.3,1.5,s.y,s.y+.5],[0,-5.6,2.6,1.1,s.y,s.y+1.]]; s.met('concrete_cat_statue',0,-5.7,0,.565,5.2,dur=1); s.met('brass_pot_01',0,-4.75,0,.565,.9)
for x in(-1.9,1.9): s.met('wooden_candlestick',x,-4.9,0,.565,2); s.bougie(x,-4.9,.565+.43,.18); s.met('ceramic_vase_01',x*1.15,-5.8,0,.565,1.5)
for x in(-6.0,6.0): s.boite(x,s.y,-5.8,1.3,1.5,1.3,PIERRE,.8); s.chocs.append([x,-5.8,.65,.65,s.y,s.y+1.5]); s.met('lion_head',x,-5.8,-20*np.sign(x),.87,2.1)
for x in(-1.4,0,1.4):
    for z in(-.6,1.0): s.met(coussin('rouge' if x else 'indigo',.62,.14,.62),x,z,0,.06)
s.livres(-6.75,.2,90,4); s.coffre(6.5,.2,-90); s.met('chinese_screen_panels',6.2,4.6,-120,0,1.2,dur=1); s.met('chinese_armchair',-6.3,5.2,120,dur=1); s.met('wine_barrel_01',-6.4,3.0,0,dur=1)
for x in(-1.9,0,1.9): s.rouleau(x*2.55,-b+.02,0,2.9,1.45,1.6) if x else None
for x,z,k in((-2.6,-2.0,.9),(2.6,-2.0,.9),(-2.6,3.2,.7),(2.6,3.2,.7),(0,-4.4,.6)): s.lanterne(x,z,3.4,.62,k)
s=T['temple']=Piece(21,13,2,6,2); a,b=s.a,s.b; s.coque(None,1.9,3.9); s.tapis(0,1.0,4.2,8.4)
for x in(-6.6,-2.9,2.9,6.6):
    for z in(-2.2,2.6): s.tour(x,s.y,z,[(.66,0),(.66,.4),(.46,.48),(.44,s.h-.8),(.75,s.h-.5),(.75,s.h)],LAQUE,14); s.chocs.append([x,z,.47,.47,s.y,s.y+s.h])
for w,h,d,c in((8.4,.5,2.9,PIERRE),(7.0,1.1,2.1,LAQUE)): s.boite(0,s.y,-4.9,w,h,d,c,.9)
s.chocs+= [[0,-4.9,4.2,1.45,s.y,s.y+.5],[0,-4.9,3.5,1.05,s.y,s.y+1.1]]
for x in(-1.9,1.9): s.met('horse_statue_01',x,-5.0,-90+90*np.sign(x) if 0 else (0 if x<0 else 180),.62,6.2,dur=1)
s.met('lion_head',0,-5.0,0,.62,2.6,dur=1); s.met('brass_pot_01',0,-4.15,0,.62)
for x in(-3.1,3.1): s.met('wooden_candlestick',x,-4.4,0,.62,2); s.bougie(x,-4.4,.62+.43,.2)
for x in(-5.0,5.0): s.met('brass_vase_04',x,-5.4,0,0,7,dur=1); s.rouleau(x*1.02,-b+.02,0,3.4,1.7,1.7)
for x in(-5.2,-4.0,4.0,5.2):
    for z in(-.6,.8): s.met(coussin('rouge' if abs(x)<5 else 'indigo',.62,.14,.62),x,z,0,.02)
s.livres(-9.7,-3.3,90,4); s.livres(-9.7,-.7,90,4,(1,)); s.coffre(9.5,-3.4,-90); s.met('chinese_console_table',9.8,.6,-90,0,1.1,dur=1); s.met('ceramic_vase_01',9.8,.0,0,.73,1.2); s.met('potted_plant_04',9.8,1.3,0,.73,1.5); s.met('chinese_screen_panels',-8.7,4.9,60,0,1.3,dur=1); s.met('chinese_armchair',8.8,4.9,-140,dur=1)
for x,z,k in((-4.8,-3.2,.9),(4.8,-3.2,.9),(-4.8,.4,.8),(4.8,.4,.8),(0,-2.2,.9),(0,3.4,.7),(-8.6,.6,.6),(8.6,.6,.6)): s.lanterne(x,z,3.9,.66,k)
# ---------- cuisson de la lumière ----------
def direction(n,k): # cosinus autour de la normale
    u,v=rng.random((2,k)); r=np.sqrt(u); f=2*np.pi*v; t=np.cross(n,(0,1,0) if abs(n[1])<.9 else (1,0,0)); t/=np.linalg.norm(t); b=np.cross(n,t); return (r*np.cos(f))[:,None]*t+(r*np.sin(f))[:,None]*b+np.sqrt(1-u)[:,None]*n
SORTIE={}; NR=int(os.environ.get('NR','56')); 
seul=os.environ.get('SEUL')
for nom,s in T.items():
    if seul and nom!=seul: continue
    P,F,U,N,L,Fo=[],[],[],[],[],[]; n=0
    for p,f,u,no,l,op in s.G:
        if op==1: Fo.append(f+n)
        elif isinstance(op,tuple): c=op[2][f].mean(1); g=np.ones(len(f),bool); [g.__iand__(~((c[:,0]>q[0])&(c[:,0]<q[1])&(c[:,1]>q[2])&(c[:,1]<q[3]))) for q in op[1]]; Fo.append(f[g]+n)
        P.append(p); F.append(f+n); U.append(u); N.append(no); L.append(l); n+=len(p)
    P,F,U,N,L,Fo=map(np.concatenate,(P,F,U,N,L,Fo)); arbre=BVHTree.FromPolygons(P.tolist(),Fo.tolist(),all_triangles=True); cle={}; J=np.zeros(n); A=np.zeros(n); E=np.zeros(n); la=[(V(x,y,z),k,r) for x,y,z,k,r in s.lampes]; rc=arbre.ray_cast
    for i in range(n):
        q=(round(P[i,0]*12),round(P[i,1]*12),round(P[i,2]*12),*np.round(N[i]*3).astype(int)); 
        if q in cle: J[i],A[i],E[i]=cle[q]; continue
        o=P[i]+N[i]*.035; j=ao=0
        for d in direction(N[i],NR):
            h=rc(o,d)[3]
            if h is None: j+=1; ao+=1
            else: ao+=min(1,h/2.6)
        e=0
        for lp,k,r in la:
            for w in range(3):
                d=lp+rng.standard_normal(3)*r*.55-o; di=np.linalg.norm(d); d/=di; c=d@N[i]
                if c<=0 or di>14: continue
                if rc(o,d,di-.02)[3] is None: e+=k*c/(1+di*di*.16)/3
        J[i],A[i],E[i]=j/NR,ao/NR,e; cle[q]=(J[i],A[i],E[i])
    # la lumière rebondit une fois : moyenne de la pièce, tamisée par l'occlusion
    E=E+A*(.10+.35*E[L!=PAPIER].mean()); J=J*2.2+A*.10; e=np.abs(P).max(); b=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); C=np.stack([L,np.clip(A,0,1)*255,np.clip(J,0,1)*255,np.clip(E/1.6,0,1)*255],1)
    SORTIE[nom]={'e':round(float(e),4),'p':b(np.round(P/e*32767).astype(np.int16)),'n':b(np.round(N*127).astype(np.int8)),'u':b(np.where((L==PL)[:,None],U*32767,U*2048).round().astype(np.int16)),'c':b(np.round(C).astype(np.uint8)),'i':b(F.astype(np.uint16)),'chocs':s.chocs,'lieux':s.lieux,'lampe':[round(float(t),2) for t in s.lampes[0][:3]]}; print(nom,len(F),'triangles',n,'sommets',len(cle),'cuits, lampe',np.round(np.percentile(E,[5,50,95]),2),'jour',np.round(np.percentile(J,[5,50,95]),2),flush=True)
if seul: json.dump(SORTIE,open(sys.argv[2],'w')); sys.exit()
json.dump(None,open('/dev/null','w'))
def ecrire(D): open(f'{ICI}/js/interieurs.js','w').write('// Fabriqué par atelier/interieurs.py (meubles scannés Poly Haven, domaine public) : ne pas modifier à la main.\nexport default '+json.dumps(D,separators=(',',':'))+';\n')
ecrire(SORTIE); Image.fromarray(PC).save(f'{ICI}/img/meubles-c.webp',quality=82,method=6); Image.fromarray(PN).save(f'{ICI}/img/meubles-n.webp',quality=84,method=6); print([os.path.getsize(f'{ICI}/{f}')>>10 for f in('js/interieurs.js','img/meubles-c.webp','img/meubles-n.webp')],'ko')
