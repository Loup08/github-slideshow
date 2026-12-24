# Le continent, en matière pleine : un champ de distance de 1024×96×1024 cellules de 1,5 m, que le jeu peut creuser partout.
# Au centre le pays de Valbrume, autour sept régions : givre, canyons, volcan, cristal, forêt, lagune, cité céleste.
# Reprend les falaises sculptées dans Blender ($TMP_HD/fal0-4.npz). Écrit img/monde0-3.webp, img/sol.webp, img/biome.webp, js/monde.js
import numpy as np, os, json; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as gf; from PIL import Image
JEU=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); TMP=os.environ.get('TMP_HD','/tmp')
N,NY,VX,X0,Y0=1024,96,1.5,-768.,-18.; rg=np.random.default_rng(12); L=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
_g=np.random.default_rng(5).random((64,64,64)).astype(np.float32)*2-1
def br(x,y,z):
    i,j,k=np.floor(x).astype(int),np.floor(y).astype(int),np.floor(z).astype(int); u,v,w=x-i,y-j,z-k; u,v,w=[t*t*(3-2*t) for t in(u,v,w)]; r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_g[(i+a)&63,(j+b)&63,(k+c)&63]*(u if a else 1-u)*(v if b else 1-v)*(w if c else 1-w)
    return r
def fb(x,y,z,o=4): return sum(br(x*2.03**i,y*2.03**i,z*2.03**i)*.5**(i+1) for i in range(o))
ax=X0+np.arange(N)*VX; ay=Y0+np.arange(NY)*VX; X,Z=np.meshgrid(ax,ax,indexing='xy') # [z,x]
VILLAGES=[dict(nom='Valbrume',x=0,z=205,r=62,y=7),dict(nom='Haut-Cerisier',x=-225,z=-15,r=52,y=26),dict(nom='Port-Lanterne',x=235,z=120,r=46,y=3.2),
  dict(nom='Givreval',x=-60,z=-455,r=38,y=24),dict(nom='Roc-Rouge',x=455,z=-10,r=38,y=9),dict(nom='Cendrelune',x=400,z=-420,r=36,y=12),dict(nom='Prisme',x=-420,z=-440,r=38,y=12),dict(nom='Racine-Vieille',x=-500,z=60,r=38,y=14),dict(nom='Nacre',x=-430,z=470,r=36,y=3.4),dict(nom='Célestia',x=440,z=450,r=42,y=30)]; ARENE=(20,-292,46,64)
def seg(P,Q): (ax_,az),(bx,bz)=P,Q; dx,dz=bx-ax_,bz-az; t=np.clip(((X-ax_)*dx+(Z-az)*dz)/(dx*dx+dz*dz),0,1); return np.hypot(X-ax_-dx*t,Z-az-dz*t)
def chemin(pts): return np.min([seg(a,b) for a,b in zip(pts,pts[1:])],0)
# ---- régions : un poids de 0 à 1 chacune
REG=dict(givre=(0,-545,255),canyon=(555,-60,240),volcan=(535,-510,235),cristal=(-535,-530,235),foret=(-565,40,245),lagune=(-500,510,245),celeste=(520,500,235))
REPAIRES=dict(givre=(70,-600,34,58),canyon=(610,-110,32,30),volcan=(560,-540,30,62),cristal=(-585,-590,32,34),foret=(-640,60,32,30),lagune=(-580,560,32,9),celeste=(590,560,34,46))
bw=fb(X*.007,Z*.007,X*0+55,4)*90; bv=fb(X*.007,Z*.007,X*0+77,4)*90
P={k:L(1.12,.62,np.hypot(X+bw-x,Z+bv-z)/q) for k,(x,z,q) in REG.items()}
# ---- relief de base
wx,wz=X+fb(X*.012,Z*.012,X*0+1)*50,Z+fb(X*.012,Z*.012,X*0+9)*50; d=np.hypot(wx*.97,(wz-5)*1.02)/338
def smax(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.maximum(a,b)+h*h*k*.25
centre=1-d; isle=centre.copy()
for k,(x,z,q) in REG.items(): isle=smax(isle,1-np.hypot(wx-x,wz-z)/q,.30)
bout=np.maximum(np.abs(X),np.abs(Z)); isle=np.minimum(isle,(752-bout)/230) # la mer borde le monde
n=fb(X*.006,Z*.006,X*0+3,5); H=-14+L(-.08,.10,isle)*19+n*9*L(.0,.2,isle)
C0=L(.0,.12,centre)
H+=C0*(L(.02,.5,1-np.hypot(X+235,Z+20)/150)*24+L(0,1,1-np.hypot(X+60,Z-20)/110)*5) # colline aux cerisiers
rid=1-np.abs(fb(X*.011,Z*.011,X*0+20,4))*3.2; nord=L(-90,-240,Z)*L(.02,.22,centre); H+=nord*(12+26*np.clip(rid,0,1)**2)
terre=L(.0,.16,isle); r1=np.clip(1-np.abs(fb(X*.008,Z*.008,X*0+40,5))*3.0,0,1); r2=np.clip(1-np.abs(fb(X*.013+5,Z*.013,X*0+61,4))*2.6,0,1); bn=fb(X*.010,Z*.010,X*0+90,4)
def vers_(k,cible,f=1.): global H; w=P[k]*terre*f; H=H+(cible-H)*w
vers_('givre',18+44*r1**2+16*r2**2+n*14)                                    # crêtes enneigées
me=L(-.02,.05,bn)*.62+L(.12,.17,bn)*.38; vers_('canyon',6+34*me+n*4)          # mesas à deux étages
vx,vz,_,_=REPAIRES['volcan']; dv=np.hypot(X-vx,Z-vz)*(1+fb(X*.02,Z*.02,X*0+13,4)*.35); cone=np.clip(1-dv/205,0,1)**1.55*92; crat=L(40,24,dv); vers_('volcan',7+cone+r2*7*L(60,120,dv)+n*5)
vers_('cristal',9+n*16+16*L(.0,.28,bn)); vers_('foret',11+n*22+13*L(.05,.3,bn))
at=fb(X*.017,Z*.017,X*0+71,4); vers_('lagune',np.clip(-6+at*42,-9,6.5)); cz=np.hypot(X-520,Z-500); vers_('celeste',14+16*L(150,120,cz+bn*60)+15*L(85,62,cz+bn*40)+n*4)
lac=np.hypot((X-95)*.8,(Z-60)); H=H+(np.minimum(H,-5.5)-H)*L(46,26,lac+fb(X*.03,Z*.03,X*0+5)*14)
riv=np.minimum(chemin([(95,60),(70,110),(95,150),(130,215),(120,300),(140,380),(150,520)]),np.minimum(chemin([(-330,-330),(-300,-240),(-340,-130),(-330,0),(-370,140),(-330,260),(-340,400)]),chemin([(330,-360),(300,-240),(345,-150),(320,20),(350,150),(330,300),(300,420)]))); H=H+(np.minimum(H,-4.5)-H)*L(17,7,riv+fb(X*.05,Z*.05,X*0+7)*6)
for v in VILLAGES: q=np.hypot(X-v['x'],Z-v['z'])+fb(X*.03,Z*.03,X*0+2)*12; k=L(v['r']*1.35,v['r']*.75,q); H=H+(v['y']+fb(X*.02,Z*.02,X*0+4)*2.2-H)*k
CH=[[(0,300),(0,205),(-20,120),(-90,60),(-160,30),(-225,-15)],[(0,205),(45,170),(60,135)],[(-20,120),(10,20),(10,-70),(20,-150)],[(60,135),(150,170),(200,140),(235,120)],[(150,170),(185,60),(150,-20),(10,-70)],[(-225,-15),(-200,-90),(-120,-130),(20,-150)],[(20,-150),(-110,-190),(-175,-290),(-120,-390),(-60,-455),(10,-520),(50,-575)],[(235,120),(300,70),(380,20),(455,-10),(530,-60),(590,-100)],[(455,-10),(440,-120),(420,-260),(400,-420),(470,-470)],[(-60,-455),(-200,-440),(-320,-450),(-420,-440),(-500,-510),(-565,-570)],[(-225,-15),(-320,30),(-410,50),(-500,60),(-600,60)],[(0,300),(-120,330),(-240,380),(-330,420),(-430,470),(-520,520)],[(0,300),(90,350),(200,390),(320,420),(440,450),(530,510)],[(-60,-455),(120,-440),(270,-430),(400,-420)]]
ch=np.min([chemin(c) for c in CH],0)+fb(X*.06,Z*.06,X*0+8)*3.5; H=np.where((ch<9)&(H<1.6)&(lac>40)&(isle>.03),H+(1.8-H)*L(9,4,ch),H); H=gf(H,.7)
for k,(x,z,R,y) in REPAIRES.items(): # l'antre de chaque gardien : une esplanade, rebord brisé
    if k=='volcan': continue
    q=np.hypot(X-x,Z-z)+fb(X*.04,Z*.04,X*0+6)*9; H=H+(y-H)*L(R*1.45,R*.92,q)
q=np.hypot(X-vx,Z-vz)+fb(X*.05,Z*.05,X*0+6)*7; H=H+(REPAIRES['volcan'][3]-H)*L(42,29,q)
gz,gx=np.gradient(H,VX); pente=np.sqrt(1+gx**2+gz**2); D=np.empty((NY,N,N),np.float32)
for j,y in enumerate(ay): D[j]=(y-H)/pente
# ---- ponts de pierre, là où une route franchit l'eau : tablier en dos d'âne, arches, parapets
for c in CH:
    for (x0,z0),(x1,z1) in zip(c,c[1:]):
        L_=np.hypot(x1-x0,z1-z0); n_=int(L_/1.5); t=np.linspace(0,1,n_+1); xs,zs=x0+(x1-x0)*t,z0+(z1-z0)*t; hs=np.array([H[int((z-X0)/VX),int((x-X0)/VX)] for x,z in zip(xs,zs)]); i=0
        while i<n_:
            if hs[i]>1.9: i+=1; continue
            j_=i
            while j_<n_ and (hs[j_]<1.9 or hs[min(n_,j_+3)]<1.9): j_+=1
            a_,b_=max(0,i-5),min(n_,j_+5); i=j_+1
            if (b_-a_)*1.5<18: continue
            A,B=(xs[a_],zs[a_]),(xs[b_],zs[b_]); l=np.hypot(B[0]-A[0],B[1]-A[1]); ux,uz=(B[0]-A[0])/l,(B[1]-A[1])/l; ha,hb=max(hs[a_],1.6),max(hs[b_],1.6); m0,m1=int((min(A[0],B[0])-8-X0)/VX),int((max(A[0],B[0])+8-X0)/VX); q0,q1=int((min(A[1],B[1])-8-X0)/VX),int((max(A[1],B[1])+8-X0)/VX)
            sx=X[q0:q1,m0:m1]-A[0]; sz=Z[q0:q1,m0:m1]-A[1]; s_=sx*ux+sz*uz; w=np.abs(sx*uz-sz*ux); v=np.clip(s_/l,0,1); nb=max(1,round(l/17)); pas_=l/nb; dos=ha+(hb-ha)*v+min(4.2,l*.05)*np.sin(np.pi*v)+.3; ar_=np.abs((s_%pas_)-pas_/2)
            for k_,y in enumerate(ay[:34]):
                e=np.maximum.reduce([w-3.4,y-dos,-s_-2,s_-l-2]); vide_=np.maximum(np.hypot(ar_,np.maximum(y+4-0,0)*(pas_*.42)/np.maximum(dos+4-1.6,1))-pas_*.42,0*w-50); e=np.maximum(e,-vide_); par=np.maximum.reduce([np.abs(w-3.0)-.75,y-dos-1.1,dos-y-1,-s_-2,s_-l-2]); e=np.minimum(e,par); D[k_,q0:q1,m0:m1]=np.minimum(D[k_,q0:q1,m0:m1],e.astype(np.float32))
            print('pont',round(l),end=' ')
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def boite(lo,hi): i0=[max(0,int((l-o)/VX)) for l,o in zip(lo,(X0,Y0,X0))]; i1=[min(m,int((h-o)/VX)+2) for h,o,m in zip(hi,(X0,Y0,X0),(N,NY,N))]; return i0,i1
def grille(i0,i1): y,z,x=np.meshgrid(ay[i0[1]:i1[1]],ax[i0[2]:i1[2]],ax[i0[0]:i1[0]],indexing='ij'); return x,y,z,(slice(i0[1],i1[1]),slice(i0[2],i1[2]),slice(i0[0],i1[0]))
# ---- falaises de Blender
F=[]
for q in range(5): z=np.load(f'{TMP}/fal{q}.npz'); F.append((z['p'][::2,::2].reshape(-1,3),z['n'][::2,::2].reshape(-1,3)*2-1))
ASP=[4.3,3.2,5.6,2.3,3.7]; PICS=[]
def pic(x,z,R,h,q,a,base=None):
    p,n=F[q]; yb=(base if base is not None else float(H[int((z-X0)/VX)%N,int((x-X0)/VX)%N]))-10; c,s=np.cos(a),np.sin(a); hh=h+10; P=np.c_[x+R*(c*p[:,0]-s*p[:,2]),yb+hh*p[:,1],z+R*(s*p[:,0]+c*p[:,2])]
    m=n*[1,ASP[q]*R/hh,1]; M=np.c_[c*m[:,0]-s*m[:,2],m[:,1],s*m[:,0]+c*m[:,2]]; M/=np.linalg.norm(M,axis=1,keepdims=True)+1e-9; i0,i1=boite(P.min(0)-7,P.max(0)+7); x_,y_,z_,sl=grille(i0,i1); Q=np.stack([x_,y_,z_],-1).reshape(-1,3); proche=D[sl].ravel()>-6; e=np.full(len(Q),9.,np.float32)
    dd,ii=cKDTree(P).query(Q[proche],k=4,workers=3,distance_upper_bound=1e9); g=((Q[proche][:,None]-P[ii])*M[ii]).sum(2).mean(1); e[proche]=np.where(np.abs(g)<3,g,np.sign(g)*np.maximum(dd[:,0],3)); D[sl]=smin(D[sl],e.reshape(x_.shape).astype(np.float32),3.); PICS.append((x,z,R,yb+hh))
r=lambda a,b:float(a+(b-a)*rg.random())
for x,z,R,h,q in((-95,-205,34,74,1),(-150,-235,30,92,4),(100,-215,36,82,3),(150,-250,30,98,0),(205,-190,27,72,2),(-40,-250,27,66,4),(-205,-190,26,58,0),(75,-300,28,70,1),(-100,-300,30,84,2),(-20,-190,16,34,3),(235,-120,24,80,2),(285,-60,22,66,0),(250,-10,17,50,4),(310,30,20,72,2),(290,110,15,44,1),(-320,110,22,62,0),(-290,170,17,48,2),(-330,-60,18,56,4),(-130,250,14,34,3),(-200,235,20,56,1),(205,240,19,58,4),(255,205,13,36,2),(-60,-100,11,22,3),(160,20,12,30,1),(60,300,12,30,2),(-70,318,14,40,0),
 (-60,-610,38,98,0),(-130,-560,34,90,1),(150,-560,34,96,4),(190,-640,30,84,3),(-10,-690,30,76,2),(120,-680,36,92,0),(-180,-660,28,74,4),(110,-480,22,58,1),(-130,-480,20,50,3),(20,-640,22,86,2),
 (520,-170,24,46,1),(680,-60,26,52,3),(640,10,20,44,0),(500,60,17,40,2),(560,-20,12,36,4),(480,-90,13,40,1),(610,80,18,42,3),(690,-160,18,44,1),(420,-60,11,30,0),
 (660,-440,22,50,4),(640,-640,20,54,2),(440,-560,18,46,0),(480,-400,14,34,3),
 (-640,-480,18,48,2),(-470,-620,20,52,4),(-600,-680,18,44,1),(-400,-560,16,46,0),
 (-560,140,20,58,3),(-660,-30,24,66,1),(-520,-60,18,54,0),(-690,120,20,56,4),(-600,-110,20,50,2),(-450,130,14,42,3),(-560,20,10,46,1),(-430,-30,12,38,4),
 (-560,430,13,34,1),(-650,520,15,38,0),(-480,600,12,32,3),(-400,560,10,28,2),(-540,640,14,36,4),(-620,620,9,26,1),
 (640,460,20,58,0),(460,600,18,52,3),(600,640,20,60,1),(400,540,14,40,4),(660,580,15,50,2)): pic(x,z,R,h,q,r(0,6.28)); print('.',end='',flush=True)
# ---- l'arène du trône : mesa au nord
i0,i1=boite((ARENE[0]-62,-18,ARENE[1]-62),(ARENE[0]+62,ARENE[3]+8,ARENE[1]+62)); x,y,z,sl=grille(i0,i1); rr=np.hypot(x-ARENE[0],z-ARENE[1]); an=np.arctan2(z-ARENE[1],x-ARENE[0]); no=fb(np.cos(an)*3,y*.05,np.sin(an)*3,4); R=ARENE[2]*(1+.30*L(60,0,y))*(1+no*.35); stra=np.sin(y*.55+no*6)*.9; e=np.maximum(rr-R-stra,y-ARENE[3]-fb(x*.06,y*0,z*.06,3)*1.6); bord=np.maximum(np.abs(rr-ARENE[2]*.86)-2.4,y-ARENE[3]-2.2); D[sl]=smin(D[sl],np.minimum(e,bord+np.where(np.abs(an-1.57)<.35,9,0)).astype(np.float32),2.5)
# ---- arches
for ax_,az,ang,Lg,Hh,Rr in((-15,-60,.5,40,34,7.5),(255,55,1.9,30,30,6),(-265,75,.9,28,26,6),(540,-110,.3,34,30,7),(630,-10,1.4,30,28,6),(500,20,2.3,24,24,5),(470,-140,.9,28,26,6),(-520,560,.4,24,18,4.5),(-460,520,1.7,20,15,4),(-600,480,2.6,26,20,5),(0,-560,.2,36,34,8),(-600,0,1.1,34,30,7)):
    i0,i1=boite((ax_-Lg-14,-18,az-Lg-14),(ax_+Lg+14,Hh+30,az+Lg+14)); x,y,z,sl=grille(i0,i1); b=float(H[int((az-X0)/VX),int((ax_-X0)/VX)])-3; u=(x-ax_)*np.cos(ang)+(z-az)*np.sin(ang); w=-(x-ax_)*np.sin(ang)+(z-az)*np.cos(ang); v=y-b; t=np.arctan2(np.maximum(v,0)/Hh,u/Lg); cu,cv=np.cos(t)*Lg,np.sin(t)*Hh; e=np.sqrt((u-cu)**2+(v-cv)**2+w*w)-Rr*(1+.55*np.abs(np.cos(t))**2)*(1+fb(x*.07,y*.07,z*.07,4)*.9); D[sl]=smin(D[sl],e.astype(np.float32),4)
# ---- rugosité, puis grottes
for j,y in enumerate(ay): m=np.abs(D[j])<7; D[j][m]+=(fb(X[m]*.09,X[m]*0+y*.13,Z[m]*.09,3)*2.1*L(6,26,y-H[m]*.0-L(120,60,np.abs(Z[m]))*0)).astype(np.float32)*np.maximum(L(-60,-120,Z[m])*(P['lagune'][m]<.1),np.maximum(P['givre'][m],P['volcan'][m])).astype(np.float32)
def tunnel(pts,R):
    for (a,b) in zip(pts,pts[1:]):
        a,b=np.array(a,float),np.array(b,float); i0,i1=boite(np.minimum(a,b)-R-5,np.maximum(a,b)+R+5); x,y,z,sl=grille(i0,i1); q=b-a; t=np.clip(((x-a[0])*q[0]+(y-a[1])*q[1]+(z-a[2])*q[2])/(q@q),0,1); e=np.sqrt((x-a[0]-q[0]*t)**2+((y-a[1]-q[1]*t)*1.15)**2+(z-a[2]-q[2]*t)**2)-R*(1+fb(x*.06,y*.06,z*.06,3)*.6); D[sl]=np.maximum(D[sl],-e).astype(np.float32)
h=lambda x,z:float(H[int((z-X0)/VX),int((x-X0)/VX)]); tunnel([(20,h(20,-140)+4,-140),(-10,20,-185),(-20,17,-222)],7); tunnel([(-20,20,-222),(-20,22,-236)],21); tunnel([(-20,17,-222),(-70,24,-255),(-150,h(-160,-160)+5,-160)],6.5)
# ---- aiguilles de cristal : de la matière, taillée à facettes
NATURES=[]
def aiguille(x,z,h,R,a,inc,S0):
    y=S0-3; d_=np.array([np.cos(a)*np.sin(inc),np.cos(inc),np.sin(a)*np.sin(inc)]); t_=np.array([-np.sin(a),0,np.cos(a)]); u_=np.cross(d_,t_); b=np.array([x,y,z]); f=b+d_*(h+3); i0,i1=boite(np.minimum(b,f)-R-4,np.maximum(b,f)+R+4); X_,Y_,Z_,sl=grille(i0,i1); px,py,pz=X_-x,Y_-y,Z_-z; l=px*d_[0]+py*d_[1]+pz*d_[2]; u=px*t_[0]+py*t_[1]+pz*t_[2]; v=px*u_[0]+py*u_[1]+pz*u_[2]
    e=np.max([u*np.cos(k*1.0472+a)+v*np.sin(k*1.0472+a) for k in range(6)],0)-R*np.clip((h+3-l)/(h*.42),0,1)*(.72+.28*np.clip(l/(h*.4),0,1)); e=np.maximum(e,-l-2); D[sl]=np.minimum(D[sl],e.astype(np.float32)); n_=max(2,int(h/ max(R*1.1,2)))
    for k in range(n_+1): q=b+d_*(h+3)*k/n_; NATURES.append([round(float(q[0]),1),round(float(q[1]),1),round(float(q[2]),1),round(R*1.35+1.5,1),4])
def gerbe_(x,z,n_,h,R):
    k,l=int((z-X0)/VX),int((x-X0)/VX); S0=float(H[k,l])
    for i in range(n_): c=i/max(1,n_-1); aiguille(x+r(-1,1)*R*c*1.6,z+r(-1,1)*R*c*1.6,h*(1-.55*c)*r(.85,1.15),R*(1-.4*c),r(0,6.28),r(.0,.12) if i==0 else r(.25,.75),S0)
for x,z,n_,h,R in((-585,-640,5,46,5.5),(-640,-560,5,40,5),(-520,-590,4,34,4.5),(-560,-500,4,30,4),(-480,-500,4,26,3.5),(-620,-430,4,34,4.5),(-450,-560,3,24,3.5),(-690,-600,4,36,5),(-500,-680,4,30,4),(-540,-440,3,22,3.2),(-380,-500,3,20,3),(-470,-400,3,18,3),(-660,-500,3,26,3.6),(-600,-520,3,20,3),(-430,-620,3,26,3.4),(-360,-420,2,14,2.5),(130,-610,3,22,3),(-40,-540,3,18,2.8),(590,600,3,26,3.4),(520,440,2,18,2.8)): gerbe_(x,z,n_,h,R)
def surface():
    S=np.full((N,N),-18.,np.float32); 
    for j in range(NY-1): a,b=D[j],D[j+1]; m=(a<=0)&(b>0); S[m]=(ay[j]+VX*a/(a-b))[m]
    return S
SOL=surface()
# ---- îles suspendues, retenues par un cristal
ANCRES=[]
for x,y,z,R in((75,70,-120,26),(135,88,-85,17),(20,96,-55,13),(-85,82,-110,20),(-150,100,-160,14),(200,96,-150,15),(-20,74,150,12),(170,80,70,19),(-150,84,120,16),(520,62,500,24),(585,74,470,20),(460,80,520,18),(560,88,600,22),(620,94,540,17),(480,96,580,14),(660,80,500,16),(420,70,580,15),(540,104,540,13),(380,86,480,14),(-560,78,-560,18),(-460,86,-500,15),(-620,92,-620,14),(40,100,-560,13),(-560,82,40,17),(610,84,-60,16),(-520,72,520,15),(-600,80,440,12)):
    i0,i1=boite((x-R*1.5,y-R*1.7,z-R*1.5),(x+R*1.5,y+9,z+R*1.5)); a,b,c,sl=grille(i0,i1); q=np.hypot(a-x,c-z); an=np.arctan2(c-z,a-x); k=q/(R*(1+fb(np.cos(an)*1.6+x,np.sin(an)*1.6,a*0+z,3)*.55)); haut=fb(a*.05,c*.05,a*0+x,3)*3.5+1.5; bas=-R*1.25*np.clip(1-k**1.7,0,1)**.75*(.75+.6*np.abs(fb(a*.11,b*.03,c*.11,4)))-1.2; e=np.maximum(np.maximum(b-y-haut,(y+bas-b)*.75),(k-1)*R*.8); D[sl]=smin(D[sl],e.astype(np.float32),2); ANCRES.append([x,round(y-R*.35,1),z,R])
TOP=surface()
# ---- matière du sol : R chemin, V culture et fleurs, B sable
gz,gx=np.gradient(SOL,VX); pe=np.sqrt(gx**2+gz**2); chem=L(3.6,1.8,ch)*(isle>0)
for v in VILLAGES: chem=np.maximum(chem,L(9,6,np.hypot(X-v['x'],Z-v['z'])+fb(X*.1,Z*.1,X*0+2)*4))
CHAMPS=[(-62,232,.3,26,17),(-72,196,.25,24,16),(62,238,-.2,20,18),(-50,268,.35,22,14),(-285,-20,.6,20,14)]; cult=np.zeros_like(H)
for x,z,a,w,l in CHAMPS: u=(X-x)*np.cos(a)+(Z-z)*np.sin(a); v=-(X-x)*np.sin(a)+(Z-z)*np.cos(a); cult=np.maximum(cult,(np.abs(u)<w)*(np.abs(v)<l)*(.55+.45*(np.sin(v*2.6)>0)))
fleur=L(.10,.32,fb(X*.022,Z*.022,X*0+31,3))*.45; cult=np.where(cult>0,cult,fleur*(chem<.1)); sab=L(3.4,1.6,SOL)*(pe<.7); sab=np.maximum(sab,P['lagune']*L(6.5,4,SOL)*(pe<.9))
sec=np.maximum.reduce([P['givre'],P['canyon'],P['volcan']]); cult=np.where((cult<.5)&(sec>.3),0,cult)
LAVES=[[vx,round(REPAIRES['volcan'][3]-1.2,1),vz,0]]
# ---- plan des villages
MA=[];AR=[];occ=[]
def hs(x,z,S=SOL): i,j=(x-X0)/VX,(z-X0)/VX; a,b=int(i),int(j); u,v=i-a,j-b; return float((S[b,a]*(1-u)+S[b,a+1]*u)*(1-v)+(S[b+1,a]*(1-u)+S[b+1,a+1]*u)*v)
def libre(x,z,R): return all(np.hypot(x-a,z-b)>R+c for a,b,c in occ)
RAY=dict(maison=7,auberge=9,tourelle=6,pagode=11,temple=14)
def poser(t,x,z,ry,s,dy=0): h=min(hs(x+a,z+b) for a in(-3,0,3) for b in(-3,0,3)); MA.append([t,round(x,2),round(h+dy,2),round(z,2),round(ry,3),round(s,3)]); occ.append((x,z,RAY.get(t,2)*s))
poser('pagode',-232,-34,.3,.62,-.6); poser('temple',-28,222,1.57,.62,-.5); poser('pagode',262,132,0,.40,-.5)
for v,nb in zip(VILLAGES,(24,18,17,11,11,10,11,11,10,13)):
    e=0;k=0
    while k<nb and e<4000:
        e+=1; a=r(0,6.283); q=r(13,v['r']*1.02); x,z=v['x']+np.cos(a)*q,v['z']+np.sin(a)*q; t=('maison','maison','auberge','tourelle')[int(rg.integers(4))]; s=r(.56,.66); R=RAY[t]*s
        if not libre(x,z,R+1.6) or ch[int((z-X0)/VX),int((x-X0)/VX)]<R+2 or pe[int((z-X0)/VX),int((x-X0)/VX)]>.42 or hs(x,z)<-1.5 or cult[int((z-X0)/VX),int((x-X0)/VX)]>.5: continue
        poser(t,x,z,np.arctan2(v['x']-x,v['z']-z)+r(-.25,.25),s,-1.1); k+=1
    print(v['nom'],k,'maisons')
for v,nb in zip([],[]): pass
poser('temple',590,585,3.5,.7,-.6); poser('pagode',470,430,.5,.72,-.6); poser('pagode',545,470,-.4,.5,-.6); poser('temple',-90,-470,.8,.5,-.6); poser('pagode',-525,85,1.2,.5,-.6)
for x,z,ry,s in((0,262,0,.42),(0,292,0,.42),(-150,34,1.9,.36),(-178,20,1.9,.36),(200,142,2.2,.36),(16,-138,0,.46),(530,540,.9,.6),(500,490,.9,.6),(40,-565,.6,.6),(575,-92,1.2,.55),(500,-490,.8,.55),(-545,-555,.8,.55),(-610,60,1.57,.55),(-545,540,.8,.5),(-300,20,1.7,.4),(300,72,1.5,.4),(-150,340,1.2,.4),(110,356,1.2,.4),(-150,-330,.6,.45)): poser('torii',x,z,ry,s,.6)
for c in CH:
    for (a,b),(p,q) in zip(c,c[1:]):
        D_=np.hypot(p-a,q-b); m=int(D_/17)
        for i in range(m):
            t=(i+.5)/m; x,z=a+(p-a)*t,b+(q-b)*t; nx,nz=-(q-b)/D_,(p-a)/D_; s=1 if i%2 else -1; x+=nx*4.6*s; z+=nz*4.6*s
            if hs(x,z)>1 and libre(x,z,.8): poser('toro',x,z,0,.62,.3)
for i in range(70): # barques
    x,z=r(-740,740),r(-740,740)
    if SOL[int((z-X0)/VX),int((x-X0)/VX)]<-4: MA.append(['barque',round(x,1),.05,round(z,1),round(r(0,6.28),2),.8])
# ---- arbres
def planter(n,f,esp,s0,s1,S=SOL,pm=.9,cx=0,cz=0,q=365):
    k=e=0
    while k<n and e<n*40:
        e+=1; x,z=cx+r(-q,q),cz+r(-q,q)
        if max(abs(x),abs(z))>740 or rg.random()>f(x,z): continue
        i,j=int((x-X0)/VX),int((z-X0)/VX); h=S[j,i]
        if h<2.2 or np.hypot(*np.gradient(S[j-1:j+2,i-1:i+2])[0:2])[1,1]/VX>pm or not libre(x,z,2.2) or ch[j,i]<4.5 or cult[j,i]>.5: continue
        s=r(s0,s1); AR.append([esp,round(x,2),round(hs(x,z,S)-.25,2),round(z,2),round(s,2)]); occ.append((x,z,1.5*s)); k+=1
bos=lambda x,z:float(L(-.02,.22,fb(np.array(x*.018),np.array(z*.018),np.array(3.),3)))
planter(210,lambda x,z:float(np.hypot(x+235,z+10)<120)*(.3+.7*bos(x,z)),0,.65,1.05); planter(24,lambda x,z:float(np.hypot(x,z-205)<75)*.6,0,.6,.85); planter(170,lambda x,z:bos(x,z)*float(z>-110)*.8,2,.8,1.3); planter(200,lambda x,z:bos(x,z+50)*float(z<-20)*.9,1,.8,1.4,SOL,1.2); poids=lambda k:(lambda x,z:float(P[k][int((z-X0)/VX),int((x-X0)/VX)]))
def reg(k,n_,f,esp,a,b,pm=.9): g=poids(k); planter(n_,lambda x,z:g(x,z)*f(x,z),esp,a,b,SOL,pm,REG[k][0],REG[k][1],235)
reg('foret',300,lambda x,z:.25+.75*bos(x,z),1,1.5,2.7,1.1); reg('foret',110,lambda x,z:.2+.6*bos(x,z),2,1.4,2.2)
reg('givre',150,lambda x,z:.2+.8*bos(x,z),1,.8,1.5,1.0); reg('cristal',70,lambda x,z:bos(x,z),0,.8,1.3); reg('cristal',40,lambda x,z:bos(x,z),2,.8,1.2); reg('celeste',150,lambda x,z:.2+.8*bos(x,z),0,.8,1.4); reg('lagune',110,lambda x,z:.25+.75*bos(x,z),2,.6,1.05); reg('canyon',26,lambda x,z:.4,2,.5,.8); reg('volcan',20,lambda x,z:.3*float(np.hypot(x-vx,z-vz)>130),1,.7,1.1)
planter(230,lambda x,z:bos(x,z)*float(np.hypot(x,z)>330)*float(sec[int((z-X0)/VX),int((x-X0)/VX)]<.3)*.8,2,.8,1.3,SOL,.9,0,0,700)
planter(110,lambda x,z:float(abs(TOP[int((z-X0)/VX),int((x-X0)/VX)]-SOL[int((z-X0)/VX),int((x-X0)/VX)])>15),0,.55,.9,TOP,.9,0,0,680)
print(len(MA),'bâtis',len(AR),'arbres','sommet',TOP.max())
# ---- cascades : du bord des îles et des falaises vers le vide
CHU=[]
for x,y,z,R in ANCRES[:4]+[ANCRES[7]]+ANCRES[9:14]+[ANCRES[19],ANCRES[23],ANCRES[25]]:
    a=r(0,6.28); q=R*1.3
    while q>2 and TOP[int((z+np.sin(a)*q-X0)/VX),int((x+np.cos(a)*q-X0)/VX)]<y-6: q-=.75
    CHU.append([round(x+np.cos(a)*(q+.3),1),round(hs(x+np.cos(a)*(q-1.5),z+np.sin(a)*(q-1.5),TOP),1),round(z+np.sin(a)*(q+.3),1),round(float(np.cos(a)),3),round(float(np.sin(a)),3),round(R*.10+.8,2)])
# ---- écriture
for x,z,R in((vx,vz,30),(470,-600,11),(610,-430,9),(640,-560,10),(440,-480,8)): # lacs de lave
    q=np.hypot(X-x,Z-z)<R*1.2; LAVES.append([x,round(float(np.quantile(SOL[q],.35)) if x!=vx else 0,1),z,R])
LAVES=[l for l in LAVES[2:]]
Q=np.clip(np.round(128-D/VX*32),0,255).astype(np.uint8); Q[0]=255
for q in range(4):
    a,b=q%2*512,q//2*512; im=np.zeros((2048,4096,3),np.uint8)
    for s_ in range(NY): t,c=divmod(s_,3); im[t//8*512:t//8*512+512,t%8*512:t%8*512+512,c]=Q[s_][b:b+512,a:a+512]
    Image.fromarray(im).save(f'{JEU}/img/monde{q}.webp',lossless=True,quality=70,method=3)
Image.fromarray((np.clip(np.dstack([chem,cult,sab]),0,1)*255).astype(np.uint8)).save(f'{JEU}/img/sol.webp',lossless=True)
bi=[P[k]*terre for k in('givre','canyon','volcan','cristal','foret','lagune')]; bi=[gf(b,3)[2::4,2::4] for b in bi]; Image.fromarray((np.clip(np.hstack([np.dstack(bi[:3]),np.dstack(bi[3:])]),0,1)*255).astype(np.uint8)).save(f'{JEU}/img/biome.webp',lossless=True)
json_=dict(villages=VILLAGES,arene=ARENE,regions={k:list(v) for k,v in REG.items()},repaires={k:list(v) for k,v in REPAIRES.items()},laves=LAVES,natures=NATURES,ancres=ANCRES,chutes=CHU,batis=MA,arbres=AR,chemins=CH); open(f'{JEU}/js/monde.js','w').write('// Écrit par atelier/monde.py\nexport default '+json.dumps(json_,separators=(',',':'),ensure_ascii=False)+';\n'); print([os.path.getsize(f'{JEU}/{f}') for f in('img/monde0.webp','img/monde1.webp','img/monde2.webp','img/monde3.webp','img/sol.webp','img/biome.webp','js/monde.js')])
gz,gx=np.gradient(TOP,VX); s=np.clip((.55-gx*.4-gz*.4)/np.sqrt(1+gx**2+gz**2),0,1); tn=np.dstack([90+cult*120,120+0*s,60+0*s])+chem[...,None]*60
for k,co in dict(givre=(225,235,245),canyon=(200,110,60),volcan=(60,50,55),cristal=(150,110,200),foret=(40,85,45),lagune=(225,215,170),celeste=(190,200,150)).items(): tn=tn+(np.array(co)-tn)*(P[k]*(chem<.4))[...,None]*.8
c=np.where(TOP[...,None]>0,tn,[40,80,130])*(.35+s[...,None]); I=Image.fromarray(np.clip(c,0,255).astype(np.uint8)); I=I.resize((1024,1024))
from PIL import ImageDraw; g=ImageDraw.Draw(I); f=lambda x,z:((x-X0)/VX,(z-X0)/VX)
for a in AR: x,y=f(a[1],a[3]); g.ellipse((x-2,y-2,x+2,y+2),fill=[(255,150,190),(20,70,40),(120,170,50)][a[0]])
for m in MA: x,y=f(m[1],m[3]); k=RAY.get(m[0],2)*m[5]*1.3; g.rectangle((x-k,y-k,x+k,y+k),fill=(200,60,40))
I.save(f'{TMP}/plan.jpg')
I.save(f'{JEU}/img/carte.jpg',quality=80)
