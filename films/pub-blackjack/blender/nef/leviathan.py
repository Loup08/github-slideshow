"""Le léviathan : bête sculptée par le calcul (tête en marching cubes, plaques, cornes, quatre bras, nageoires), repris de la première version grise et passé en obsidienne et or.
python leviathan.py <sortie.npz>   repère : x à droite, y vers la queue, z en haut ; la tête regarde vers -y. Poids : (os a, os b, part de b)"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sculpt import *; from skimage.measure import marching_cubes
OUT = sys.argv[1]; rng = np.random.default_rng(7); grid = (lambda g: lambda n, m: g(n, m))(grid)
# ---------- accumulateur de geometrie : sommets, faces, teinte, poids ----------
V=[];F=[];C=[];W=[];G=[];M=[];nv=0      # W : (bone a, bone b, wb)
def add(v,f,col,wt,g=0.,mat=2):
    global nv
    v=np.asarray(v,float); G.append(np.broadcast_to(np.asarray(g,float),len(v))); M.append(np.full(len(f),mat)); V.append(v); F.append(np.asarray(f)+nv); C.append(np.broadcast_to(col,len(v)).astype(float))
    W.append(np.stack([np.broadcast_to(x,len(v)).astype(float) for x in wt],1)); nv+=len(v)
def grid(n,m):
    a=np.arange(n-1)[:,None]*m+np.arange(m)[None]; b=np.arange(n-1)[:,None]*m+(np.arange(m)[None]+1)%m
    return np.stack([a,b,b+m,a+m],-1).reshape(-1,4)
SL=.5; NS=36      # colonne : 36 os de 0.5
def spw(y):
    x=np.clip(np.asarray(y,float)/SL-.5,0,NS-1.001); a=np.floor(x); return a,a+1,ss(x-a,0,1)
OR=lambda t: ss(t,.42,.72)   # la pointe des cornes est en or
def horn(base,d,L,r,bend=(0,0,0),flat=1.,side=None,n=22,m=12,prof=None,col=.75,wt=None,rough=.06,edge=False):
    """corne / lame balayee : direction d, courbure bend, aplatissement flat"""
    base=np.asarray(base,float); d=np.asarray(d,float); d=d/np.linalg.norm(d); bend=np.asarray(bend,float)
    t=np.linspace(0,1,n)[:,None]; c=base+L*(d*t+bend*t*t); T=np.gradient(c,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    s=np.asarray(side if side is not None else (np.cross(d,[.13,.2,1]) ),float); s=s-T*(T@s)[:,None]; s/=np.linalg.norm(s,axis=1)[:,None]; b=np.cross(T,s)
    R=(r*(1-t[:,0])**.8*(1+.25*np.exp(-t[:,0]*9)) if prof is None else r*prof(t[:,0]))+1e-4
    th=np.linspace(0,2*np.pi,m,endpoint=False); 
    v=c[:,None]+R[:,None,None]*(np.cos(th)[None,:,None]*s[:,None]+flat*np.sin(th)[None,:,None]*b[:,None])
    nn=perlin(v*(3/max(r,.05)*.35)+base*3)[...,None]; v=v+(v-c[:,None])*nn*rough*6
    if edge: # bord dechiquete
        e=perlin(np.concatenate([c*2.2+5,],1))[:,None,None]; v=v+(v-c[:,None])*e*.35
    f=grid(n,m)
    add(v.reshape(-1,3),f,col,wt(v.reshape(-1,3)) if callable(wt) else wt, np.repeat(OR(t[:,0]),m), 0 if np.max(col)>.9 else 6 if np.max(col)<.1 else 2)
leaf=lambda k=.45:(lambda t:np.sin(np.pi*np.clip(t,0,1)**k)**.8*(1-.15*t)+.12*(1-t))
# ---------- CORPS ----------
BL=15.
def rad(s):
    return np.interp(s,[0,.5,1.2,2.4,3.6,5,7,9.5,12,14,15],[.62,.78,1.0,1.2,1.14,.95,.72,.52,.36,.24,.12])
from numpy import interp
n,m=1250,300
s=np.linspace(0,BL,n); a=np.linspace(-np.pi,np.pi,m,endpoint=False)
S,A=np.meshgrid(s,a,indexing='ij'); R=rad(S)
P=np.stack([np.sin(A)*R*1.08,S,np.cos(A)*R*.9],-1)
dors=ss(np.cos(A),-.45,.1)
u=S/(.38+.32*np.clip(rad(S),0,1))+.55*fbm(P*1.1,3)-.35*np.abs(A)**1.3
fr=u-np.floor(u); saw=fr**1.3*(1-ss(fr,.93,1.))
q=np.stack([np.sin(A)*2.4,S*.62/np.sqrt(np.maximum(R,.25)),np.cos(A)*2.4],-1)*1.25; q=q+.3*np.stack([fbm(P*2,2),fbm(P*2+9,2),fbm(P*2+23,2)],-1)
F1,F2,ID=worley(q); crack=(1-ss(F2-F1,.0,.09))*ss(ID+.5*perlin(P*1.3),.25,.6); tilt=ID*.5+.5*(1-F1)
h=dors*(.30*saw+.10*tilt-.08*crack+.09*fbm(P*[2.6,1.2,2.6],4)+.10*(ridged(P*[4,1.3,4],3)-.5))
belly=(1-dors)*(.025*np.sin(S*20+4*fbm(P*1.5,2))+.05*fbm(P*2.2,4))
keel=.12*np.exp(-(A/.16)**2)*(.6+.6*saw)
D=(h+belly+keel)*np.maximum(R,.2)
N=np.stack([np.sin(A),-.0*A,np.cos(A)],-1); P=P+N*D[...,None]; P[...,1]+=(dors*saw*.22*R)
add(P.reshape(-1,3),grid(n,m),(.5+.12*dors*tilt-.25*crack*dors-.18*(1-dors)).ravel(),spw(S.ravel()),(ss(crack,.35,.8)*dors*ss(perlin(P*.55+3),-.15,.2)+ss(saw,.86,.95)*dors*.9*(1-ss(saw,.985,1))).ravel())
def onbody(s,a,o=.92):
    r=rad(s); return np.array([np.sin(a)*r*1.08*o,s,np.cos(a)*r*.9*o])
# epines dorsales, groupees comme des cretes
def bw(s0): 
    A_,B_,c_=spw(s0); return (A_,B_,c_)
for s0 in np.concatenate([np.arange(1.,14.2,.42)]):
    r=rad(s0); big=(1 if int(s0*2.38)%5 in(1,2) else .42)*(.75+.5*rng.random())
    for sd in (-1,1):
        k=big*(.8+.4*rng.random()); L=(.5+.75*r)*k
        horn(onbody(s0,sd*(.13+.1*rng.random())),(sd*.22,.55,1),L,.13*L+.03,(sd*.05,.55,-.12),.6,(0,1,0),26,14,wt=bw(s0),col=.72)
    for _ in range(9): # petites ecailles pointues
        s1=s0+rng.uniform(-.2,.2); aa=rng.choice([-1,1])*rng.uniform(.3,1.7); L=(.13+.2*rng.random())*(.35+.8*r)
        horn(onbody(s1,aa,.97),(np.sin(aa)*.7,1.3,np.cos(aa)*.7),L*1.5,L*.33,(0,.2,.1*np.cos(aa)),.4,(np.cos(aa),0,-np.sin(aa)),12,8,wt=bw(s1),col=.66)
# lames laterales qui se recouvrent
for s0 in np.arange(1.0,14.,.46):
    r=rad(s0)
    for sd in (-1,1):
        L=(.55+.9*r)*(.8+.45*rng.random()); aa=sd*(1.62+rng.uniform(-.14,.14))
        horn(onbody(s0,aa,.85),(sd*.75,1.05,-.22+rng.uniform(-.1,.1)),L,.17*L+.03,(-sd*.22,.35,.12),.22,(0,.5,1),30,16,leaf(.5),wt=lambda v:spw(v[:,1]),col=.62,edge=True)
# nageoires caudales articulees
for (ang,L,wd,s0) in [(.0,3.4,.62,13.8),(2.5,2.9,.5,13.6),(-2.5,2.9,.5,13.6),(1.3,1.7,.26,12.7),(-1.3,1.7,.26,12.7),(.7,1.4,.2,12.1),(-.7,1.4,.2,12.1)]:
    d=np.array([np.sin(ang)*.42,1,np.cos(ang)*.42]); sdv=np.array([np.sin(ang),0,np.cos(ang)]) if abs(ang)<2 else np.array([np.cos(ang)*.8,0,.6*np.sin(ang)])
    def pf(t,k=leaf(.62)):
        x=t*5; g=x-np.floor(x); return k(t)*(1+.16*g-.22*(1-ss(np.minimum(g,1-g),0,.05)))*(1-ss(t,.9,1)*.5)
    horn([np.sin(ang)*.12,s0,np.cos(ang)*.12],d,L,wd,(np.sin(ang)*.12,0,np.cos(ang)*.12),.1,sdv,110,40,pf,wt=lambda v:spw(v[:,1]),col=.66,rough=.03,edge=True)
# ---------- TETE (SDF -> marching cubes) ----------
HB=100  # indice os tete
g=.0145; ax=[np.arange(-1.15,1.15,g),np.arange(-1.15,1.15,g),np.arange(-1.25,1.2,g)]
X,Y,Z=np.meshgrid(*ax,indexing='ij'); X=X.astype('f4');Y=Y.astype('f4');Z=Z.astype('f4'); AX=np.sqrt(X*X+1e-4)
def ell(x,y,z,c,r):
    k=np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2); return (k-1)*min(r)
def cap(x,y,z,p,q,ra,rb):
    p=np.array(p);d=np.array(q)-p; t=np.clip(((x-p[0])*d[0]+(y-p[1])*d[1]+(z-p[2])*d[2])/(d@d),0,1)
    return np.sqrt((x-p[0]-t*d[0])**2+(y-p[1]-t*d[1])**2+(z-p[2]-t*d[2])**2)-(ra+(rb-ra)*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
d=ell(X,Y,Z,(0,.3,.22),(.62,.75,.52))
d=smin(d,ell(X,Y,Z,(0,-.2,.36),(.31,.52,.45)),.05)             # lobe central
d=smin(d,ell(AX,Y,Z,(.46,-.08,.27),(.31,.5,.36)),.045)          # lobes lateraux
d=smin(d,ell(X,Y,Z,(0,-.42,-.08),(.40,.38,.26)),.08)            # face
d=smin(d,cap(AX,Y,Z,(.62,-.12,.02),(.12,-.78,-.02),.09,.07),.05)# arcade
d=smin(d,cap(AX,Y,Z,(.2,-.6,-.12),(.05,-.84,-.36),.13,.07),.06) # machoire sup.
d=smin(d,ell(X,Y,Z,(0,-.2,-.42),(.36,.45,.34)),.1)              # gorge
d=smin(d,cap(AX,Y,Z,(.66,-.1,-.12),(.36,-.56,-.42),.15,.12),.05)# mandibules
d=smin(d,cap(AX,Y,Z,(.36,-.56,-.42),(.07,-.86,-.98),.12,.045),.04)
d=np.maximum(d,-ell(X,Y,Z,(0,-.84,-.58),(.17,.42,.27)))           # gueule
d=np.maximum(d,-ell(AX,Y,Z,(.3,-.78,-.1),(.12,.1,.05)))         # orbites
v,f,_,_=marching_cubes(d,0,spacing=(g,)*3); v+=[ax[0][0],ax[1][0],ax[2][0]]
def vnorm(v,f):
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); o=np.zeros_like(v)
    for k in range(3): np.add.at(o,f[:,k],fn)
    return o/np.maximum(np.linalg.norm(o,axis=1),1e-9)[:,None]
nn=vnorm(v,f)
if (nn*(v-v.mean(0))).sum()<0: f=f[:,::-1]; nn=-nn
sv=v*[1,1,1]; sv[:,0]=np.abs(sv[:,0])   # symetrie
dome=ss(v[:,2],-.02,.2); low=1-dome
warp=sv+.12*np.stack([fbm(sv*3,3),fbm(sv*3+7,3),fbm(sv*3+13,3)],1)
vein=ridged(warp*[5.5,1.3,1.5],2)               # sillons longitudinaux du crane
F1,F2,ID=worley(warp*8); ck=1-ss(F2-F1,0,.12)
dp=dome*(.075*(vein-.6)+.006*fbm(sv*14,3))+low*(.05*(ridged(warp*[4,4,9],3)-.5)+.016*fbm(sv*12,3))
dp+=.05*np.exp(-(v[:,0]/.035)**2)*dome*(.7+.5*np.sin(v[:,2]*45+v[:,1]*30))
back=ss(v[:,1],.1,.5); dp+=back*.07*((1-F1)-ck*.7)
v=v+nn*dp[:,None]
gul=np.exp(-(((v[:,0])/.2)**2+((v[:,1]+.7)/.3)**2+((v[:,2]+.58)/.25)**2)*1.2)
orb=np.exp(-(((sv[:,0]-.3)/.13)**2+((v[:,2]+.1)/.06)**2)*1.5)*(v[:,1]<-.4)
hc=.55+.1*dome-.2*low*(1-ridged(warp*[4,4,9],3))-.5*gul-.45*orb; HS=1.22; HO=np.array([0,-.35,.12])
bvh=BVHTree.FromPolygons(v.tolist(),f.tolist()); hw=(HB,HB,0)
hv=lambda p:np.asarray(p)*HS+HO
add(hv(v),np.c_[f,f[:,2]],np.clip(hc,.02,1),hw,np.clip(ss(vein,.80,.95)*dome*.9+back*ss(ck,.4,.8)+np.exp(-(v[:,0]/.03)**2)*dome,0,1))
def hhorn(p,d,L,r,**k):
    loc,nr,_,_=bvh.find_nearest(Vector(p)); horn(hv(np.array(loc)-(.02+.45*r)*np.array(nr)),d,L*HS,r*HS,wt=hw,**k)
hhorn((0,-.12,.85),(0,.12,1),.62,.13,bend=(0,.25,0),col=.68,prof=lambda t:(1-t)**1.7*1.0+.0,n=40,m=20)
hhorn((0,.12,.85),(0,.35,1),.4,.09,bend=(0,.3,0),col=.66,prof=lambda t:(1-t)**1.6,n=30,m=16)
for i in range(9): z=i/8; hhorn((0,-.75+.1*i,.45+.05*i),(0,-.5+.1*i,.8),.07+.05*rng.random(),.025,col=.7,n=10,m=8)
for sd in(-1,1):
    for i in range(34): # couronne
        t=i/33; an=t*2.3; p=np.array([sd*(.12+.72*np.sin(an)),.12+.1*rng.random()-.1*t,.12+.72*np.cos(an)])
        hhorn(p,(sd*np.sin(an)*1.,.45+rng.uniform(-.2,.3),np.cos(an)+.15),.16+.24*rng.random()**2,.028+.012*rng.random(),bend=(0,.25,.12),col=.7,n=14,m=8)
    for i in range(38): # eventail de joues
        t=rng.random(); b=np.array([.74,-.12,-.1])*(1-t)+np.array([.13,-.84,-.9])*t; b[0]*=sd
        L=(.16+.4*rng.random())*(1.15-.6*t)
        hhorn(b+rng.normal(0,.035,3),(sd*(1.-.55*t),-.35+rng.uniform(-.25,.3),-.05+rng.uniform(-.5,.4)-.4*t),L,.03,bend=(0,-.05,.3),flat=.6,col=.95,n=14,m=8)
    for i in range(17): # dents mandibule
        t=i/16; b=np.array([sd*(.27*(1-t)+.07*t),-.72*(1-t)-.9*t,-.45*(1-t)-.97*t])
        hhorn(b,(-sd*.6,-.55,.55),.075+.07*rng.random(),.016,bend=(0,.1,.2),col=.95,n=10,m=7)
    for i in range(11): # crocs superieurs
        t=i/10; hhorn((sd*(.02+.24*t),-.9+.14*t,-.36+.08*t),(sd*.12,-.3,-1),.08+.08*rng.random()+(.08 if i in(2,3) else 0),.017,bend=(0,.12,0),col=.95,n=10,m=7)
    for i in range(12): # arcade epineuse
        t=i/11; hhorn((sd*(.12+.5*t),-.85+.65*t,.03),(sd*.6,-.7,.5+.4*rng.random()),.07+.07*rng.random(),.022,bend=(0,.3,.2),col=.72,n=10,m=7)
    hhorn((sd*.72,.25,.05),(sd*1,.5,-.1),.6,.12,bend=(0,.35,.12),flat=.25,side=(0,.6,1),col=.62,prof=leaf(.5),n=28,m=14)
    hhorn((sd*.6,.35,-.2),(sd*.9,.6,-.45),.55,.12,bend=(0,.35,.1),flat=.25,side=(0,.6,1),col=.58,prof=leaf(.5),n=28,m=14)
for i in range(75): # barbe
    x=rng.uniform(-.42,.42); y=rng.uniform(-.55,.15)
    hhorn((x,y,-.75),(x*1.3,-.15+rng.uniform(-.3,.4),-1),.28+.4*rng.random(),.024,bend=(x*.5,.4,.1),col=.33,n=16,m=7)
# yeux
for sd in(-1,1):
    horn(hv((sd*.3,-.70,-.1)),(0,-1,0),.05,.045,prof=lambda t:np.sqrt(1-t*t*.98),col=.06,wt=hw,n=8,m=14,rough=0)
# ---------- MEMBRES ----------
LIMBS=[] # (os colonne, points repos, index premier os)
bi=HB+1
def limb(s0,sd,pts,rr,nf,cl):
    global bi
    pts=np.array(pts,float)*[sd,1,1]; k=len(pts)-1; first=bi; LIMBS.append((s0,sd,pts,first)); bi+=k
    seg=np.linalg.norm(np.diff(pts,axis=0),axis=1); cum=np.r_[0,np.cumsum(seg)]; Lt=cum[k-1]+seg[-1]*.35
    n,m=420,110; s=np.linspace(0,Lt,n); c=np.stack([interp(s,cum,pts[:,j]) for j in range(3)],1)
    ker=np.hanning(41);ker/=ker.sum(); cp=np.pad(c,((20,20),(0,0)),mode='reflect',reflect_type='odd'); c=np.stack([np.convolve(cp[:,j],ker,'valid') for j in range(3)],1)
    T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]; side=np.array([0,1.,0])-T*T[:,1:2]; side/=np.linalg.norm(side,axis=1)[:,None]; b=np.cross(side,T)*sd
    th=np.linspace(0,2*np.pi,m,endpoint=False); S,A=np.meshgrid(s,th,indexing='ij'); R=interp(S/Lt,np.linspace(0,1,len(rr)),rr)
    N=np.cos(A)[...,None]*side[:,None]+np.sin(A)[...,None]*b[:,None]; q=c[:,None]+N*R[...,None]
    u=S/.3+.6*fbm(q*2,3)+.3*np.cos(A); fr=u-np.floor(u); saw=fr**1.4*(1-ss(fr,.92,1))
    F1,F2,ID=worley(q*[2.2,3.6,2.2]+.4*fbm(q*3,2)[...,None]); ck=1-ss(F2-F1,0,.12)
    D=.5*saw+.2*ID-.14*ck+.2*fbm(q*5,3); q=q+N*(D*R*.75)[...,None]
    def wl(sv):
        x=np.asarray(sv,float); i=np.clip(np.searchsorted(cum,x,'right')-1,0,k-1)
        near=np.clip(np.round(interp(x,cum,np.arange(k+1))),1,k-1).astype(int); w=ss(x-cum[near],-.16,.16); return first+near-1,first+near,w
    add(q.reshape(-1,3),grid(n,m),(.5+.15*ID-.25*ck).ravel(),wl(S.ravel()),(ss(ck,.4,.8)+ss(saw,.84,.94)*.9).ravel())
    hd=pts[-1]-pts[-2]; hd/=np.linalg.norm(hd); last=(first+k-1,first+k-1,0); w0=c[-1]
    for i in range(nf): # doigts griffus
        o=(i-(nf-1)/2)/max(nf-1,1); dd=hd+np.array([0,1,0])*o*1.1; 
        horn(w0-hd*.06+np.array([0,o*rr[-1]*1.6,0]),dd,cl*(1-.35*abs(o)),rr[-1]*.55,(-sd*.15,0,-.35),.75,(0,1,0),34,14,lambda t:(1-t)**.65*(1+.28*np.sin(t*20)*(1-t)),wt=last,col=.62)
        horn(w0+dd*cl*.12+np.array([0,o*rr[-1]*1.6,.03]),dd+[0,0,.35],cl*.35,rr[-1]*.3,(0,0,-.1),.6,(0,1,0),14,9,wt=last,col=.75)
    for x in np.arange(.25,Lt-.1,.17): # lames le long du bras
        j=int(x/Lt*(n-1)); L=(.28+.6*interp(x/Lt,[0,.3,1],[.6,1,.3]))*(.6+.6*rng.random())*rr[0]*3.3
        horn(c[j]+side[j]*interp(x/Lt,np.linspace(0,1,len(rr)),rr)*.7,T[j]*.9+side[j]*.75+b[j]*rng.uniform(-.1,.5),L,L*.17,(0,.2,.05),.25,b[j]*.3+T[j]*-.6+side[j]*.6,22,12,leaf(.5),wt=wl(np.array([x]*1).repeat(22*12)),col=.64,edge=True)
        horn(c[j]+b[j]*interp(x/Lt,np.linspace(0,1,len(rr)),rr)*.8,T[j]+b[j]*.6,L*.45,L*.08,(0,0,.1),.5,side[j],12,8,wt=wl(np.array([x]).repeat(96)),col=.72)
for sd in(-1,1):
    limb(1.5,sd,[(.55,1.5,-.15),(1.75,1.9,-.55),(3.1,1.35,-1.55),(3.85,1.15,-2.3)],[.42,.36,.24,.27,.2,.15,.13],4,1.1)
    limb(3.7,sd,[(.6,3.7,-.35),(1.45,4.1,-.85),(2.3,3.9,-1.6),(2.75,3.8,-2.15)],[.3,.24,.16,.17,.12,.1],3,.8)

v=np.concatenate(V); f=np.concatenate(F); print('léviathan', len(v), len(f))
np.savez(OUT, v=v.astype('f4'), f=f.astype('i4'), g=np.concatenate(G).astype('f4'), c=np.concatenate(C).astype('f4'), m=np.concatenate(M).astype('i1'), uv=np.zeros((len(v),2),'f4'), w=np.concatenate(W).astype('f4'), membres=np.array([[s0,sd,first,len(p)-1] for s0,sd,p,first in LIMBS]), pts=np.concatenate([p for _,_,p,_ in LIMBS]), SL=SL, NS=NS, HB=HB)
