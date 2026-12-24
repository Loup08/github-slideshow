# Matières raccordables : relief calculé, puis pente, occlusion et couleur. Écrit img/mat-c.webp (couleur) et img/mat-n.webp (pente xy, occlusion).
# python matieres.py   (numpy, scipy, pillow)
import numpy as np, os
from scipy.ndimage import gaussian_filter as gf
from scipy.spatial import cKDTree
from PIL import Image
N=512; ICI=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(ICI,'..','..','img'); rng=np.random.default_rng(4)
X,Y=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N); L=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def bruit(f,g=1,fy=None): # perlin raccordable
    fy=fy or f; r=np.random.default_rng(int(f*97+fy*13+g)); a=r.random((fy,f))*6.283; x=X*f; y=Y*fy; i=np.floor(x).astype(int); j=np.floor(y).astype(int); u=x-i; v=y-j
    s=lambda n:n**3*(n*(n*6-15)+10); d=lambda p,q:np.cos(a[(j+q)%fy,(i+p)%f])*(u-p)+np.sin(a[(j+q)%fy,(i+p)%f])*(v-q)
    A=d(0,0)*(1-s(u))+d(1,0)*s(u); B=d(0,1)*(1-s(u))+d(1,1)*s(u); return (A*(1-s(v))+B*s(v))*1.5
def fbm(f,o=5,g=1,k=.5,fy=None): return sum(bruit(f*2**i,g+i,None if fy is None else fy*2**i)*k**i for i in range(o))
def cellules(n,g=1,etire=1.,dx=0,dy=0): # distances aux deux plus proches germes, identifiant
    r=np.random.default_rng(g); m=int(n**.5); gx,gy=np.meshgrid(np.arange(m),np.arange(m)); p=np.c_[((gx+r.random((m,m)))/m).ravel(),((gy+r.random((m,m)))/m).ravel()]; q=np.concatenate([p+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); s=np.array([1,etire])
    d,i=cKDTree(q*s).query(np.c_[((X+dx)%1).ravel(),((Y+dy)%1).ravel()]*s,k=2); return d[:,0].reshape(N,N)*m,d[:,1].reshape(N,N)*m,(i[:,0]%len(p)).reshape(N,N)
W=lambda h,s:gf(h,s,mode='wrap')
def finir(h,rgb,pente,sale=.35):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*pente; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*pente; k=1/np.sqrt(gx*gx+gy*gy+1)
    ao=np.ones_like(h)
    for s in (2,5,12): ao-=np.clip(W(h,s)-h,0,1)*pente/ s**.5*.22
    ao=np.clip(ao,.12,1); rgb=np.clip(rgb*(1-sale+sale*ao[...,None])**1.0,0,1); return rgb,np.dstack([-gx*k*.5+.5,-gy*k*.5+.5,ao])
col=lambda *c:np.array(c,float)/255
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
M=[]
# 0 tuiles canal : rangs couvrants
x=X*8; y=Y*8; c=np.abs(x%1-.5)*2; dos=np.sqrt(np.clip(1-(c/.62)**2,0,1)); creux=-.35*np.sqrt(np.clip(1-((1-c)/.5)**2,0,1)); f=y%1; h=np.where(c<.62,dos*.9,creux+.12)+.34*(1-f)-.30*L(.93,1,f)+fbm(16,3)*.05; idt=np.random.default_rng(3).random((8,8))[(y.astype(int))%8,(x+.0).astype(int)%8]
M.append(finir(h*.16,mix(np.ones((N,N,3))*col(62,72,84),np.ones((N,N,3))*col(118,130,138),np.clip(idt*.6+fbm(8,4,3)*.7+.1,0,1))*(1-.45*L(.80,.99,f))[...,None],26))
# 1 planches
y=Y*6; f=y%1; k=y.astype(int)%6; dec=np.random.default_rng(5).random(6)[k]; fil=np.zeros((N,N)); b=fbm(3,5,9,.6,fy=48)
fil=b+.5*np.sin((bruit(2,3,8)*3+Y*70)*6.28)*.25; joint=L(0,.07,f)*L(1,.93,f); bout=L(0,.012,np.abs(((X+dec)%1)-.5)); h=joint*bout*.5+fil*.10; t=np.random.default_rng(8).random(6)[k]
M.append(finir(h*.14,mix(np.ones((N,N,3))*col(58,36,24),np.ones((N,N,3))*col(128,86,56),np.clip(.35+fil*.5+t*.35,0,1)),30,.6))
# 2 shoji : croisillons en saillie, papier
gx=lambda n,l:L(l*1.5,l*.6,np.abs(((X*n+.5)%1)-.5)/n); gy=lambda n,l:L(l*1.5,l*.6,np.abs(((Y*n+.5)%1)-.5)/n)
bois=np.maximum.reduce([gx(2,.024),gx(8,.008),gy(6,.009),L(.80,.82,Y),L(.035,.02,Y)]); pap=np.ones((N,N,3))*col(255,226,168)*(.86+.14*fbm(20,3)[...,None]); r=np.hypot(X-.5,(Y-.45)*.8); pap*= (1.05-.5*r)[...,None]
M.append(finir(bois*.10,mix(pap,np.ones((N,N,3))*col(36,20,13),bois),30,.2))
# 3 crépi et colombages
d=np.maximum.reduce([gx(2,.03),L(.045,.03,Y),L(.02,.01,np.abs(Y-.52))]); g_=fbm(8,6,4); h=d*.35+g_*.05*(1-d); M.append(finir(h*.15,mix(np.ones((N,N,3))*col(196,180,150)*(.88+.22*g_[...,None]-.18*L(.6,1,Y)[...,None]),np.ones((N,N,3))*col(66,40,26),d),28,.5))
# 4 pierres appareillées
d1,d2,i=cellules(49,7,1.7); e=L(.02,.22,d2-d1); g_=fbm(12,5,6); t=np.random.default_rng(1).random(60)[i]; h=e*(.5+.25*t)+g_*.10; M.append(finir(h*.22,mix(np.ones((N,N,3))*col(70,74,74),np.ones((N,N,3))*col(142,140,132),np.clip(t*.7+g_*.5+.15,0,1))*(.35+.65*e)[...,None]*np.array([.96,1.02,.96]),30,.6))
# 5 laque : bois peint patiné
g_=fbm(3,5,31,.55,fy=40); u=L(.42,.62,fbm(5,5,12)+.2); M.append(finir((g_*.05-u*.10)*.12,mix(np.ones((N,N,3))*col(198,44,24)*(.9+.2*g_[...,None]),np.ones((N,N,3))*col(112,28,20),u*.75),24,.4))
# 6 laiton martelé
d1,d2,i=cellules(400,5); M.append(finir((1-d1)*.05,np.ones((N,N,3))*col(222,150,58)*(.8+.3*fbm(6,4,2)[...,None]),30,.4))
# 7 papier de lanterne : cerclages
f=(Y*12)%1; h=np.sin(np.pi*f)**.6; g_=fbm(24,3,5); r=np.abs(Y-.5)*2; M.append(finir(h*.10,mix(np.ones((N,N,3))*col(255,238,200),np.ones((N,N,3))*col(226,122,44),np.clip(r**2.2,0,1))*(.55+.45*h+.1*g_)[...,None],24,.1))
# 8 roche : dalles, fissures, grain
wx=fbm(4,4,41)*.09; wy=fbm(4,4,42)*.09; d1,d2,i=cellules(36,11,.55,wx,wy); e=L(0,.16,d2-d1); d3,d4,_=cellules(196,12,.7,wx*1.5,wy*1.5); e2=L(0,.14,d4-d3); t=np.random.default_rng(6).random(64)[i]; g_=fbm(6,7,40,.58); h=e*(.35+.5*t)+e2*.16+g_*.42+(1-np.abs(fbm(5,5,44)))*.18; M.append(finir(h*.30,mix(np.ones((N,N,3))*col(92,88,86),np.ones((N,N,3))*col(182,170,154),np.clip(.28+t*.35+g_*.8,0,1))*(.45+.55*e)[...,None],30,.7))
# 9 herbe rase vue de haut : brins projetés
h=np.zeros((N,N)); c=np.zeros((N,N,3)); r=np.random.default_rng(9)
for z in range(5200):
    x0,y0,a,l=r.random()*N,r.random()*N,r.random()*6.28,10+r.random()*18; s=np.arange(0,l,.6); px=(x0+np.cos(a+s*.03)*s).astype(int)%N; py=(y0+np.sin(a+s*.03)*s).astype(int)%N; v=z/5200*.6+.4*s/l; h[py,px]=v; h[py,(px+1)%N]=v; q=(col(38,62,26)*(1-v)[:,None]+(col(128,158,62) if r.random()<.8 else col(170,160,86))*v[:,None]); c[py,px]=q; c[py,(px+1)%N]=q*.9
c=np.where(c.sum(-1,keepdims=True)<.02,col(30,46,20),c); M.append(finir(gf(h,.6,mode='wrap')*.16,c,24,.5))
# 10 terre et mousse
d1,d2,i=cellules(144,21); g_=fbm(8,6,60,.6); p=L(.36,.18,d1)*(np.random.default_rng(2).random(160)[i]>.62); mo=L(.05,.35,fbm(5,5,61)+.12); h=g_*.3+p*.35+mo*.18*(1+fbm(48,2,3)); c=mix(mix(np.ones((N,N,3))*col(78,60,44)*(1+.5*g_[...,None]),np.ones((N,N,3))*col(132,128,120),p),np.ones((N,N,3))*col(74,98,40)*(1+.5*fbm(40,3,5)[...,None]),mo); M.append(finir(h*.22,c,28,.6))
# 11 galets de rivage
d1,d2,i=cellules(324,23); t=np.random.default_rng(3).random(330)[i]; b=np.sqrt(np.clip(1-(d1/.62)**2,0,1)); M.append(finir((b*(.5+.5*t)+fbm(20,3,8)*.05)*.20,mix(np.ones((N,N,3))*col(84,82,84),np.ones((N,N,3))*col(186,176,162),np.clip(t+.1*fbm(30,3,1),0,1))*(.4+.6*L(0,.5,b))[...,None],28,.6))
# 12 écailles : rangs décalés, carène et stries
hh=np.full((N,N),-1.); cc=np.zeros((N,N)); bb=np.zeros((N,N)); n=8; m=8
for rg in range(-1,m+2):
    for q in range(-1,n+1):
        ox=(q+.5+.5*(rg%2))/n; oy=(rg)/m; r=np.random.default_rng((rg%m)*31+(q%n)); u=(X-ox)*n; v=(Y-oy)*m; dv=np.clip(v-.55,0,9); dist=np.hypot(u*1.02,dv*1.12); IN=(dist<.56)&(v>-.9)&(v<1.2); H=.42+.40*v*0+.62*(v*.5+.5)-(u*1.5)**2*.20+.13*np.exp(-(u*7)**2)*L(1.1,.2,v)-.35*L(.45,.56,dist)+.025*np.sin(u*46+np.sin(v*7))*L(-.4,.5,v)+(r.random()-.5)*.06
        # la rangée suivante passe dessous : on garde le plus haut
        k=IN&(H-.55*0>hh); hh[k]=H[k]; cc[k]=r.random(); bb[k]=L(.36,.54,dist)[k]
hh=np.where(hh<0,0,hh); M.append(finir(hh*.20,np.dstack([.55+.35*cc+.0*X,bb,np.clip(hh,0,1)]),26,0))
# 13 écorce
g_=fbm(10,6,70,.6,fy=3); d=1-np.abs(bruit(14,5,3)+.4*bruit(28,6,6)); M.append(finir((g_*.35+d*.5)*.25,mix(np.ones((N,N,3))*col(42,32,28),np.ones((N,N,3))*col(120,98,84),np.clip(d*.7+g_*.4-.1,0,1)),28,.7))
# 14 ventre : larges plaques
f=(Y*8)%1; h=L(0,.5,f)*(1-L(.86,1,f))+fbm(3,4,80,.5,fy=30)*.05; M.append(finir(h*.16,np.ones((N,N,3))*col(238,190,120)*(.5+.5*L(0,.4,f))[...,None],28,.3))
# 15 eau : vaguelettes croisées
h=sum(np.sin(6.2832*(a*X+b*Y)+p)*w for a,b,p,w in [(int(np.cos(t)*k),int(np.sin(t)*k),r.random()*6.28,1/k**1.15) for t,k in zip(rng.random(70)*6.28,rng.integers(3,34,70)) for r in [np.random.default_rng(int(k*50+t*99))]]); h/=np.abs(h).max(); h=h-.35*np.abs(h); M.append(finir(h*.30,np.dstack([h*.5+.5]*3),20,0))
C=np.zeros((N*4,N*4,3)); Nn=C.copy()
for k,(c,n) in enumerate(M): C[(k//4)*N:(k//4+1)*N,(k%4)*N:(k%4+1)*N]=c; Nn[(k//4)*N:(k//4+1)*N,(k%4)*N:(k%4+1)*N]=n
sv=lambda a,f,q:Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(os.path.join(OUT,f),quality=q,method=5)
sv(C,'mat-c.webp',86); sv(Nn,'mat-n.webp',90); print({f:os.path.getsize(os.path.join(OUT,f)) for f in os.listdir(OUT)})
