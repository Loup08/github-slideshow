# Le héros : un jeune homme simple et bien habillé. Visage sur points anatomiques, cheveux mèche à mèche, vêtements en vrai tissu simulé.
# python heros.py tete|habits (aperçu)   puis   python heros.py (tout, cuisson et assemblage)
from sculpture import *; from sculpture import _g
from scipy.interpolate import RBFInterpolator; from scipy.ndimage import map_coordinates, gaussian_filter1d, gaussian_filter
import time; T0=time.time()
def dit(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k); smax=lambda a,b,k:-smin(-a,-b,k)
def grille(lo,hi,vx,f): # surface d'un champ, évaluée par tranches
    lo,hi=V(*lo),V(*hi); n=np.ceil((hi-lo)/vx).astype(int); ax=[lo[i]+np.arange(n[i],dtype=np.float32)*vx for i in range(3)]; D=np.empty(n,np.float32)
    for i in range(0,n[0],24): G=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1); D[i:i+24]=f(G)
    for i in range(3): np.moveaxis(D,i,0)[[0,-1]]=vx
    v,F,_,_=marching_cubes(D,0.,spacing=(vx,)*3); return (v+lo).astype(np.float32),F.astype(np.int32)
def seg(P,a,b,ra,rb,A=(1,1,1)): a,b,A=V(*a),V(*b),V(*A); ab=b-a; t=np.clip((P-a)@ab/max(float(ab@ab),1e-9),0,1); return np.linalg.norm((P-a-t[...,None]*ab)/A,axis=-1)-(ra+(rb-ra)*t)
def ell(P,c,r,R=(0,0,0)): q=(P-V(*c))@rot(*R); r=V(*r); a=np.linalg.norm(q/r,axis=-1); b=np.linalg.norm(q/(r*r),axis=-1); return a*(a-1)/np.maximum(b,1e-6)
def poly(x,y,pg): # distance signée à un contour fermé
    pg=np.asarray(pg,np.float32); d=np.full(x.shape,1e9,np.float32); s=np.ones(x.shape,np.float32)
    for i in range(len(pg)):
        a,b=pg[i],pg[i-1]; ex,ey=b-a; wx,wy=x-a[0],y-a[1]; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12),0,1); d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2); c1=y>=a[1]; c2=y<b[1]; c3=ex*wy>ey*wx; s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
    return s*np.sqrt(d)
def ligne(x,y,pg): # distance à une ligne ouverte, et abscisse
    pg=np.asarray(pg,np.float32); d=np.full(x.shape,1e9,np.float32); u=np.zeros(x.shape,np.float32); n=len(pg)-1
    for i in range(n): a,b=pg[i],pg[i+1]; e=b-a; t=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e+1e-12),0,1); q=np.hypot(x-a[0]-e[0]*t,y-a[1]-e[1]*t); u=np.where(q<d,(i+t)/n,u); d=np.minimum(d,q)
    return d,u
def lisser(pg,n=6,ferme=True): # contour arrondi (Catmull-Rom)
    p=np.asarray(pg,float); m=len(p); o=[]
    for i in range(m if ferme else m-1):
        g=lambda k:p[k%m] if ferme else p[min(max(k,0),m-1)]
        for t in np.arange(n)/n: a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not ferme: o.append(p[-1])
    return np.array(o)
# ---------- le visage ----------
OV=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
OEIL=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7]; HAUT=OEIL[:9]; BAS=[33,7,163,144,145,153,154,155,133]; PLI=[130,247,30,29,27,28,56,190,243]
LEVE=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]; FENTE=[78,95,88,178,87,14,317,402,318,324,308]; SOUR=[70,63,105,66,107]
KH=.170; Y0=1.548
def visage():
    P=np.array(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'visage.json')))['p'],np.float64); x,y,z=P.T
    t=np.clip((.52-y)/.52,0,1); x=x*(1-.235*t**1.15); t2=np.exp(-((y-.42)/.13)**2)*(abs(x)>.16); x=x*(1-.050*t2) # mâchoire affinée, joues creusées
    z=z-.030*np.exp(-((abs(x)-.225)/.07)**2-((y-.36)/.10)**2)+.012*np.exp(-((abs(x)-.25)/.06)**2-((y-.56)/.05)**2) # sous la pommette
    nz=np.exp(-(x/.125)**4-((y-.47)/.12)**2); x=x*(1-.25*nz); z=z-.040*np.exp(-(x/.07)**2-((y-.465)/.075)**2)+.010*np.exp(-(x/.05)**2-((y-.60)/.07)**2)-.012*np.exp(-((abs(x)-.13)/.05)**2-((y-.41)/.05)**2)
    lv=np.exp(-(x/.15)**4-((y-.275)/.075)**4); x=x*(1-.15*lv); y=y+.012*lv; y=y-(y-.283)*.16*lv
    for s in(-1,1):
        cx,cy=s*.186,.683; w=np.exp(-((x-cx)/.13)**4-((y-cy)/.075)**4); x=x+(x-cx)*.13*w; y=y+(y-cy)*.62*w; y=y+.030*w*np.clip((s*x-.18)/.08,-1,1)*.35 # yeux plus grands, légèrement relevés
    y=np.where(y<.24,y+(.24-y)*.13,y); y=np.where(abs(x)<.12,y+.012*np.exp(-((y-.33)/.05)**2),y); return np.c_[x*KH*1.0,Y0+y*KH,z*KH*.96+.0995]
def tete():
    M=visage(); M2=lambda ids:M[ids][:,:2]; g=RBFInterpolator(M[:,:2],M[:,2],kernel='thin_plate_spline',smoothing=2e-9); pas=.0008; gx=np.arange(-.088,.0881,pas); gy=np.arange(1.525,1.745,pas); XX,YY=np.meshgrid(gx,gy,indexing='ij'); Z=g(np.c_[XX.ravel(),YY.ravel()]).reshape(XX.shape); Z=(Z+Z[::-1])/2; Zl=gaussian_filter(Z,7); Zm=gaussian_filter(Z,2.2); k_=L(.026,.046,np.abs(XX)); Z=Zm*(1-k_)+Zl*k_; k_=np.exp(-(XX/.020)**4-((YY-1.622)/.030)**4); Z=Z*(1-k_)+gaussian_filter(Z,.8)*k_
    f=lambda x,y:map_coordinates(Z,[(x-gx[0])/pas,(y-gy[0])/pas],order=1,mode='nearest').astype(np.float32)
    ov=lisser(M2(OV)); fe=[lisser(np.r_[M2(HAUT),M2(BAS)[::-1][1:-1]],5)*[s,1] for s in(1,-1)]; ce=[]
    for s in(1,-1): c=M2(OEIL).mean(0)*[s,1]; ce.append((c[0]*1.02,c[1]+.0004,float(f(np.array([c[0]]),np.array([c[1]]))[0])-.0128))
    R=.0134; plan=lambda q:(lambda G:lambda x,y:map_coordinates(G,[(x-gx[0])/pas,(y-gy[0])/pas],order=1,mode='nearest').astype(np.float32))(poly(XX.astype(np.float32),YY.astype(np.float32),q)); dov=plan(ov); dfe=[plan(q) for q in fe]
    def champ(P):
        x,y,z=P[...,0],P[...,1],P[...,2]; fz=f(x,y); a=np.maximum((z-fz)*.62,dov(x,y)+.0012); yj=1.5495+np.clip(.072-z,0,.2)*.44; a=smax(a,(yj-y)*.9,.018); a=smax(a,-.030-z,.01)
        d=ell(P,(0,1.690,-.010),(.0725,.0915,.0935)); d=smin(d,ell(P,(0,1.640,-.030),(.066,.070,.060)),.03); d=np.where(z>.055,np.maximum(d,(z-fz+.0015)),d); d=smin(a,d,.012)
        c=seg(P,(0,1.43,-.026),(0,1.60,-.022),.0480,.0455,(1,1,.98)); ax=np.abs(x); Q=np.stack([ax,y,z],-1); c=smin(c,seg(Q,(.050,1.60,-.030),(.012,1.452,.026),.0115,.0085),.018); c=smin(c,ell(P,(0,1.520,.024),(.008,.011,.006)),.016); c=smin(c,seg(Q,(.03,1.50,-.03),(.13,1.425,-.02),.036,.030),.03); d=smin(d,c,.014)
        o=ell(Q,(.0745,1.634,-.012),(.0085,.0300,.0185),(8,-20,-6)); h=ell(Q,(.0830,1.637,-.010),(.0065,.0215,.0115),(8,-20,-6)); o=smax(o,-h,.005); o=smin(o,ell(Q,(.0775,1.636,-.015),(.004,.0125,.006),(8,-20,-6)),.004); o=smin(o,ell(Q,(.0735,1.611,-.004),(.005,.0075,.006)),.004); d=smin(d,o,.007) # oreille : pavillon, conque, lobe
        for s,q,k in zip((1,-1),dfe,ce): e=q(x,y); d=smax(d,-np.maximum(e-.0002,(k[2]+.004-z)),.0016); d=np.minimum(d,np.linalg.norm(P-V(*k),axis=-1)-R)
        n=ell(Q,(.0068,1.6245,.1015),(.0036,.0026,.0060),(0,18,12)); d=smax(d,-n,.002) # narines
        return d
    P,F=grille((-.15,1.40,-.12),(.15,1.80,.14),.00135,champ); dit('tête',len(P)); P0,F0=P,F
    for ou in(lambda c:(c[:,2]>.03)&(c[:,1]>1.54)&(c[:,1]<1.71),lambda c:(np.abs(np.abs(c[:,0])-.0325)<.028)&(np.abs(c[:,1]-1.668)<.026)&(c[:,2]>.045)): P,F=affiner(P,F,ou)
    return P0,F0,P,F,peindre(P,M,fe,ce,R,f),(M,f,champ)
def peindre(P,M,fe,ce,R,f):
    x,y,z=P.T; dev=L(.02,.05,z); n1,n2,n3=fbm(P*22,3),fbm(P*70,3),fbm(P*260,2); M2=lambda ids:M[ids][:,:2]; ax=np.abs(x); C=np.empty((len(P),3),np.float32); H=n3*.00004
    c=mel(hexa('e0b091'),hexa('cf9a7c'),np.clip(.35+n1*.8+n2*.35,0,1)[:,None])*(1+.05*n3[:,None])
    g=lambda cx,cy,rx,ry:np.exp(-((ax-cx)/rx)**2-((y-cy)/ry)**2)*dev; rose=.40*g(.038,1.632,.016,.013)+.45*g(0,1.630,.012,.010)+.25*g(0,1.558,.014,.008); c=mel(c,hexa('d08872'),np.clip(rose,0,.7)[:,None]); c=mel(c,hexa('c98d70'),(L(.074,.082,ax)*(z<.02)*.55)[:,None]); c=mel(c,hexa('c79a80'),np.clip(.55*g(0,1.560,.035,.012)*(1+n3*2),0,.5)[:,None]) # joues, nez, menton, oreilles, ombre de barbe
    lv=poly(x,y,lisser(M2(LEVE),4)); fd,fu=ligne(x,y,lisser(M2(FENTE),4,False)); lm=L(.0009,-.0012,lv)*dev; st=fbm(P*V(420,40,40),2); haut=y>1.548+.275*KH; cl=mel(hexa('c47f70'),hexa('b26a5e'),np.clip(.4+st*1.1+haut*.35,0,1)[:,None]); c=mel(c,cl,(lm*.82)[:,None]); c=mel(c,hexa('6e3430'),(L(.0014,.0003,fd)*dev*(.95-.35*np.abs(fu*2-1)))[:,None]); H-=L(.0022,.0,fd)*dev*.0010
    for s,q,k in zip((1,-1),fe,ce): # œil : blanc, iris, pupille, reflet, cils
        cote=(x*s<0); e=poly(x,y,q); dedans_=cote&(np.abs(np.linalg.norm(P-V(*k),axis=1)-R)<.0007)&(e<.0014); hi=lisser(M2(HAUT)*[s,1],5,False); ba=lisser(M2(BAS)*[s,1],5,False); pl=lisser(M2(PLI)*[s,1],5,False); dh,uh=ligne(x,y,hi); db,ub=ligne(x,y,ba); dp,up=ligne(x,y,pl)
        c=mel(c,hexa('b8785f'),(np.clip(L(.0060,.0,e)*cote*dev*.42,0,1))[:,None]); c=mel(c,hexa('8d5444'),(L(.0013,.0002,dp)*np.clip(np.sin(np.pi*np.clip(up,0,1)),0,1)**.5*cote*dev*.55)[:,None]); H-=L(.0020,.0,dp)*cote*dev*.0006*np.sin(np.pi*np.clip(up,0,1))
        rx,ry=x-k[0]+s*.0006,y-k[1]-.0004; r=np.hypot(rx,ry); an=np.arctan2(ry,rx); ri=.00665; b=mel(hexa('d9d6d2'),hexa('b9a6a2'),(np.clip(L(.006,.014,np.abs(rx))*.8+L(.0022,.0,dh)*.7,0,1))[:,None]); ray=.5+.5*np.sin(an*31+fbm(np.stack([np.cos(an)*3,np.sin(an)*3,r*300],1),3)*7); ir=mel(hexa('7d93a4'),hexa('2c3e50'),np.clip(.30+.55*(1-ray)*1.0+.45*L(ri*.2,-ri,-ry-ri*.2),0,1)[:,None]); ir=mel(ir,hexa('9fc0d6'),(L(ri*.72,ri*.42,r)*.35)[:,None]); ir=mel(ir,hexa('0f1722'),(L(ri*.80,ri*.97,r))[:,None]); b=mel(b,ir,L(ri*1.05,ri*.97,r)[:,None]); b=mel(b,hexa('07080b'),L(.0027,.0022,r)[:,None]); b=b*(1-.45*L(.0030,.0,dh)[:,None]); b=mel(b,hexa('dcdcdc'),np.maximum(L(.0013,.0009,np.hypot(rx-.0021,ry-.0024)),.6*L(.0008,.0005,np.hypot(rx+.0022,ry+.0024)))[:,None]); c=np.where(dedans_[:,None],b,c)
        cil=L(.0017+.0010*np.clip(1-uh,0,1),.0006,dh)*cote*dev*(e>-.0016); c=mel(c,hexa('15100f'),(cil*.96)[:,None]); H+=cil*.0007; pk=.5+.5*np.sin(uh*95); lo=np.where(y>np.interp(x*s,(M2(HAUT)[:,0])[np.argsort(M2(HAUT)[:,0])],M2(HAUT)[:,1][np.argsort(M2(HAUT)[:,0])]),1,0); c=mel(c,hexa('1d1512'),(L(.0040*pk*(1.35-uh)+.0008,.0004,dh)*lo*cote*dev*.55)[:,None]); c=mel(c,hexa('5a352b'),(L(.0010,.0002,db)*cote*dev*(e>-.0004)*.60)[:,None])
        so=lisser(M2(SOUR)*[s,1]+[0,-.0012],6,False); ds,us=ligne(x,y,so); ep=.0041*np.clip(np.sin(np.pi*np.clip(us*.80+.03,0,1)),0,1)**.7+.0006; poil=.5+.5*np.sin((x*s*1.5+y*(1.1-us*1.6))*2300+n2*6); br=L(ep*1.25,ep*.45,ds+(1-poil)*.0014)*cote*dev; c=mel(c,hexa('8c128c')*.62,(br*.92)[:,None]); H+=br*poil*.0005
    H+=dev*0-L(.0,.6,np.abs(n2))*.00006; return c.astype(np.float32),H.astype(np.float32)
# ---------- les cheveux ----------
CR=V(0,1.690,-.012); RR=V(.0785,.0985,.1010)
def meches():
    r=np.random.default_rng(23); L_=[]
    def m(ra,rb,le,w,ep,tw=0.): L_.append((V(*ra),V(*rb),le,w,ep,tw))
    pt=lambda a,h,e:CR+V(np.sin(a)*np.cos(h),np.sin(h),np.cos(a)*np.cos(h))*RR*(1+e) # a : 0 devant, h : hauteur
    for k in range(17): # nuque
        a=1.75+k/16*(6.2832-3.5)+r.normal()*.04; m(pt(a,.55,.02),pt(a+r.normal()*.10,-.86+.10*r.random(),.02+.05*r.random())+V(0,-.004,-.004),.020,.034,.012)
    for k in range(20): # côtés et derrière, second rang
        a=1.08+k/19*(6.2832-2.16)+r.normal()*.05; m(pt(a,.95,.04),pt(a+r.normal()*.16,-.36+.20*r.random()-.12*(np.cos(a)<0),.12+.06*r.random()),.034,.038,.013,r.normal()*.3)
    for k in range(18): # couronne
        a=k/18*6.2832+r.normal()*.08; m(pt(a+.5,1.36,.05),pt(a+r.normal()*.22,.18+.26*r.random(),.12+.07*r.random()),.022,.042,.014,r.normal()*.3)
    for k in range(11): # épis du dessus, poussés vers l'arrière et le côté
        a=r.uniform(-2.8,2.8); m(pt(a+.4,1.38,.08),pt(a+r.normal()*.3,.62+.30*r.random(),.17+.08*r.random()),.016,.032,.011,r.normal()*.4)
    for (x0,x1,y1,w,z1) in((-.030,-.060,1.640,.030,.070),(-.026,-.046,1.660,.030,.088),(-.020,-.029,1.671,.026,.098),(-.012,-.010,1.6835,.024,.105),(-.006,.013,1.672,.028,.106),(.004,.030,1.656,.030,.100),(.014,.045,1.664,.028,.092),(.024,.060,1.640,.030,.074),(-.018,-.018,1.690,.022,.103),(.000,.021,1.690,.024,.104),(.034,.069,1.624,.026,.052),(-.040,-.069,1.624,.026,.052)): m((x0,1.782-abs(x0)*.35,.028),(x1,y1,z1),.042,w,.011,.15) # frange
    return L_
def cheveux(champ,nu,nv,fin):
    PP=[];FF=[];UU=[];n0=0; r=np.random.default_rng(5)
    for a,b,le,w,ep,tw in meches():
        t=np.linspace(0,1,31); mi=(a+b)/2; dv=(mi-CR)/RR; dv/=np.linalg.norm(dv); c=CR+dv*RR+dv*le*1.15; c=c+(c-mi)*.55; l=((1-t)**2)[:,None]*a+(2*t*(1-t))[:,None]*c+(t*t)[:,None]*b; no=(l-CR)/RR**2; no/=np.linalg.norm(no,axis=1,keepdims=True)
        for _ in range(3): d=champ(l[None])[0]; l=l+no*np.maximum(.0040+ep*.35*np.sin(np.pi*np.clip(t*.9+.05,0,1))-d,0)[:,None]*(1-.0*t)[:,None]
        l[1:-1]=gaussian_filter1d(l,1.5,axis=0,mode='nearest')[1:-1]
        tg=np.gradient(l,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True)+1e-9; no=(l-CR)/RR**2; no-=tg*(no*tg).sum(1,keepdims=True); no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-9; bi=np.cross(tg,no); an=tw*t; no,bi=no*np.cos(an)[:,None]+bi*np.sin(an)[:,None],bi*np.cos(an)[:,None]-no*np.sin(an)[:,None]
        k=np.linspace(0,30,nu).round().astype(int); t,l,no,bi=t[k],l[k],no[k],bi[k]
        la=w*.5*np.interp(t,[0,.12,.45,.72,.9,1],[.55,.85,1.,.74,.36,.03]); hh=ep*.5*np.interp(t,[0,.2,.6,1],[.8,1,.8,.05]); q=np.linspace(0,2*np.pi,nv,endpoint=False)+.0; cx,cy=np.cos(q),np.sin(q); ph=r.random()*9; s=np.sin(q*1.0)
        gr=0 if not fin else (np.sin(cx*17+ph+t[:,None]*2)*.0009+np.sin(cx*41+ph*2+t[:,None]*3)*.0004)*np.interp(t,[0,.1,.85,1],[.4,1,1,.2])[:,None]
        p=l[:,None]+bi[:,None]*(cx*la[:,None])[...,None]+no[:,None]*((cy*hh[:,None]*(1.15-.35*cx**2)-(cx**2)*la[:,None]*.32+gr)[...,None]); PP.append(p.reshape(-1,3)); i,j=np.mgrid[0:nu-1,0:nv]; k=(i*nv+j).ravel(); k1=(i*nv+(j+1)%nv).ravel(); FF.append(np.r_[np.c_[k,k1,k+nv],np.c_[k1,k1+nv,k+nv]]+n0); UU.append(np.c_[np.repeat(t,nv),np.tile(np.arange(nv)/nv,nu),np.full(nu*nv,ph),np.tile(cx,nu)]); n0+=nu*nv
    return np.concatenate(PP).astype(np.float32),np.concatenate(FF).astype(np.int32),np.concatenate(UU).astype(np.float32)
def col_cheveux(U): t,q,ph,cx=U.T; s=.5+.5*np.sin(cx*23+ph*3+t*2); s2=.5+.5*np.sin(cx*61+ph*5+t*4); v=.40+.22*s+.16*s2+.22*np.clip(t,0,1)*(.5+.5*np.sin(ph*7)); v*=np.interp(t,[0,.15,1],[.55,.9,1.]); return hexa('ff20ff')*np.clip(v,0,.82)[:,None]
def calotte(champ): # le cuir chevelu, couleur cheveux, sous les mèches
    def f(P):
        x,y,z=P[...,0],P[...,1],P[...,2]; d=ell(P,CR,RR*V(.955,.975,.955)); li=np.where(z>.0,1.690+.012*np.cos(x*30)-np.maximum(np.abs(x)-.045,0)*1.0+(z<.045)*0,1.690-(.0-z)*1.55); li=np.maximum(li,1.565+np.abs(x)*.10); return np.maximum(d,(li-y)*.7)
    return grille((-.10,1.54,-.13),(.10,1.81,.11),.0030,f)
def apercu(objs,nom,vues,lum=1.): # (P,F,C) rendus vite fait
    s=vide(20); s.view_settings.view_transform='Standard'; s.render.resolution_x,s.render.resolution_y=560,640; vec=__import__('mathutils').Vector
    for i,(P,F,C) in enumerate(objs):
        o=maille('o',np.c_[P[:,0],-P[:,2],P[:,1]],F,np.clip(C,0,1)**2.2); m=bpy.data.materials.new('m'); m.use_nodes=True; t=m.node_tree; a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='Col'; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.55; b.inputs['Subsurface Weight'].default_value=.0; t.links.new(a.outputs[0],b.inputs['Base Color']); o.data.materials.append(m)
    s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.45,.52,.62,1); s.world.node_tree.nodes['Background'].inputs[1].default_value=.75
    l=bpy.data.lights.new('l','SUN'); l.energy=3.2*lum; l.angle=.12; ob=bpy.data.objects.new('l',l); ob.rotation_euler=(.85,.10,.65); bpy.context.collection.objects.link(ob); ims=[]
    for k,(a,c,d,h) in enumerate(vues): cam=bpy.data.cameras.new('c'); cam.lens=70; cam.clip_start=.01; co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); co.location=(c[0]+np.sin(a)*d,-c[2]-np.cos(a)*d,c[1]+h); co.rotation_euler=(vec((c[0],-c[2],c[1]))-co.location).to_track_quat('-Z','Y').to_euler(); s.camera=co; s.render.filepath=f'{TMP}/h_{k}.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(s.render.filepath).convert('RGB'))
    w,h=ims[0].size; o=Image.new('RGB',(w*len(ims),h)); [o.paste(i,(k*w,0)) for k,i in enumerate(ims)]; o.save(f'{TMP}/{nom}.jpg',quality=92); dit('aperçu',nom)
# ---------- le corps et les vêtements ----------
AX=lambda P:np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
def corps(P): # le mannequin sous les habits
    Q=AX(P); d=seg(P,(0,1.04,.0),(0,1.17,.004),.120,.114,(1.10,1,.80)); d=smin(d,seg(P,(0,1.19,.004),(0,1.335,-.004),.120,.132,(1.18,1,.80)),.05); d=smin(d,seg(Q,(.02,1.425,-.026),(.165,1.400,-.012),.058,.047),.05); d=smin(d,seg(P,(0,1.40,-.022),(0,1.53,-.02),.056,.050),.03); d=smin(d,ell(Q,(.062,1.315,.070),(.068,.050,.036)),.03); d=smin(d,ell(Q,(.055,.965,-.035),(.085,.088,.088)),.05); d=smin(d,seg(P,(0,.99,.0),(0,1.05,.0),.118,.118,(1.18,1,.85)),.04)
    b=ell(Q,(.192,1.394,-.008),(.053,.053,.053)); b=smin(b,seg(Q,(.200,1.40,-.004),(.355,1.205,-.010),.047,.038),.02); b=smin(b,ell(Q,(.272,1.315,.006),(.030,.075,.045),(0,0,38)),.02); b=smin(b,seg(Q,(.36,1.20,-.01),(.485,1.012,.043),.040,.0265),.015); d=smin(d,b,.03)
    j=seg(Q,(.088,.945,0),(.112,.56,.012),.087,.056); j=smin(j,seg(Q,(.112,.56,.012),(.119,.12,-.012),.053,.036),.02); j=smin(j,ell(Q,(.116,.385,-.018),(.046,.120,.050)),.03); return smin(d,j,.03)
def tissu(P,F,fixe,agr,im=34,raide=4.,ep=.004,vent=0.,masse=.35,obst=None,tend=30.,amorti=6.): # on lâche l'étoffe sur le mannequin et on attend qu'elle tombe
    s=vide(1); s.gravity=(0,-9.81,0); o=maille('t',P,F); g=o.vertex_groups.new(name='f')
    for w in np.unique(np.round(fixe,1)):
        if w>0: g.add(np.where(np.round(fixe,1)==w)[0].tolist(),float(w),'REPLACE')
    m=o.modifiers.new('c','CLOTH'); c=m.settings; c.quality=5; c.mass=masse; c.tension_stiffness=c.compression_stiffness=tend; c.shear_stiffness=tend*.6; c.bending_stiffness=raide; c.tension_damping=c.compression_damping=c.shear_damping=amorti; c.air_damping=2.; c.vertex_group_mass='f'; c.pin_stiffness=1.; c.shrink_min=-agr; k=m.collision_settings; k.collision_quality=2; k.distance_min=ep; k.use_self_collision=False
    for (p,f) in obst: q=maille('q',p,f); q.modifiers.new('x','COLLISION'); q.collision.thickness_outer=.003; q.collision.cloth_friction=8
    for i in range(1,im+1): s.frame_set(i)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; R=np.empty(len(P)*3,np.float32); e.vertices.foreach_get('co',R); return R.reshape(-1,3)
def patron(champ,lo,hi,vx,coupes,supprime): # surface, coupée net par des plans, triangles réguliers
    import bmesh; P,F=grille(lo,hi,vx*.55,champ); vide(1); o=maille('p',P,F); bpy.context.view_layer.objects.active=o; m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vx; m.use_smooth_shade=True; bpy.ops.object.modifier_apply(modifier='r'); sm=o.modifiers.new('s','SMOOTH'); sm.iterations=3; sm.factor=.4; bpy.ops.object.modifier_apply(modifier='s'); b=bmesh.new(); b.from_mesh(o.data)
    for co,no,ou in coupes: g=[f for f in b.faces if ou(f.calc_center_median())]; E=set(e for f in g for e in f.edges); X=set(v for f in g for v in f.verts); bmesh.ops.bisect_plane(b,geom=list(X)+list(E)+g,dist=vx*.18,plane_co=co,plane_no=no)
    bmesh.ops.delete(b,geom=[f for f in b.faces if supprime(f.calc_center_median())],context='FACES'); bmesh.ops.triangulate(b,faces=b.faces); bmesh.ops.remove_doubles(b,verts=b.verts,dist=vx*.12); b.to_mesh(o.data); n=len(o.data.vertices); R=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',R); f=np.empty(len(o.data.polygons)*3,np.int32); o.data.polygons.foreach_get('vertices',f); return R.reshape(-1,3),f.reshape(-1,3)
def subdiviser(P,F,A,n): # lissage de Loop par Blender, les attributs suivent
    for _ in range(n):
        import bmesh; b=bmesh.new(); vide(1); o=maille('s',P,F); at=o.data.attributes.new('a','FLOAT_VECTOR','POINT'); at.data.foreach_set('vector',A.astype(np.float32).ravel()); m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=1; m.boundary_smooth='PRESERVE_CORNERS'; q=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q.calc_loop_triangles(); P=np.empty(len(q.vertices)*3,np.float32); q.vertices.foreach_get('co',P); P=P.reshape(-1,3); F=np.empty(len(q.loop_triangles)*3,np.int32); q.loop_triangles.foreach_get('vertices',F); F=F.reshape(-1,3); A=np.empty(len(P)*3,np.float32); q.attributes['a'].data.foreach_get('vector',A); A=A.reshape(-1,3)
    return P,F,A
def epaissir(P,F,A,e): # une étoffe a deux faces et une tranche
    N=normales(P,F); n=len(P); E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); O=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); _,i,c=np.unique(E,axis=0,return_index=True,return_counts=True); B=O[i[c==1]]
    return np.concatenate([P,P-N*e]),np.concatenate([F,F[:,::-1]+n,np.c_[B[:,1],B[:,0],B[:,0]+n],np.c_[B[:,1],B[:,0]+n,B[:,1]+n]]),np.concatenate([A,A])
def bords(P,F,n=5): # les bords coupés redeviennent des lignes nettes
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,c=np.unique(E,axis=0,return_counts=True); B=u[c==1]; P=P.copy()
    for _ in range(n): A=np.zeros_like(P); k=np.zeros(len(P)); [(np.add.at(A,B[:,i],P[B[:,1-i]]),np.add.at(k,B[:,i],1)) for i in(0,1)]; q=k>=2; P[q]=P[q]*.5+A[q]/k[q,None]*.5
    return P
OUV=.036; HEM=.475; COL_=1.488
def manteau(mann):
    def f(P):
        Q=AX(P); y=P[...,1]; t=np.clip((1.06-y)/.60,0,1); d=corps(P)-.017; d=np.where(y<1.12,smin(d,seg(P,(0,1.10,-.002),(0,.35,-.018),.133,.235,(1.10,1,.86)),.03),d); d=smin(d,seg(Q,(.200,1.380,-.004),(.358,1.205,-.010),.056,.053),.02); return smin(d,seg(Q,(.358,1.205,-.010),(.53,.945,.062),.054,.047),.02)
    pc=V(.478,1.022,.041); pn=V(.125,-.188,.053); pn=pn/np.linalg.norm(pn); ma=lambda c:abs(c.x)>.20 and c.y<1.30 and c.y>.80 and abs(c.x)>.33+(1.2-c.y)*.45; dv=lambda c:c.z>0 and abs(c.x)<.16
    cp=[((0,HEM,0),(0,1,0),lambda c:c.y<.60),((0,COL_,-.02),(0,1,.35),lambda c:c.y>1.36 and abs(c.x)<.16),((OUV,0,0),(1,0,0),lambda c:dv(c) and c.x>0),((-OUV,0,0),(1,0,0),lambda c:dv(c) and c.x<0)]+[((s*pc[0],pc[1],pc[2]),(s*pn[0],pn[1],pn[2]),(lambda s:lambda c:ma(c) and c.x*s>0)(s)) for s in(1,-1)]
    def su(c): q=np.array([abs(c.x),c.y,c.z]); return c.y<HEM or ((c.y-COL_)+.35*(c.z+.02)>0 and abs(c.x)<.13 and c.y>1.36) or (abs(c.x)<OUV and c.z>0) or (ma(c) and (q-pc)@pn>0)
    P,F=patron(f,(-.62,.40,-.34),(.62,1.60,.34),.0125,cp,su); P0=P.copy(); x,y,z=P.T; ax=np.abs(x)
    fx=L(1.385,1.425,y)*L(.26,.16,ax); fx=np.maximum(fx,.9*L(.012,.002,np.abs(ax-OUV))*(z>0)*L(1.10,1.16,y)); q=((np.c_[ax,y,z]-pc)@pn); fx=np.maximum(fx,L(-.022,-.006,q)*(ax>.33)*(y<1.2)); dit('patron manteau',len(P)); R=tissu(P,F,fx,.055,34,6.,.005,obst=[mann]); return bords(R,F),F,P0
def pantalon(mann):
    def f(P): Q=AX(P); d=corps(P)-.008; j=seg(Q,(.092,.93,0),(.114,.52,.012),.090,.067); j=smin(j,seg(Q,(.114,.52,.012),(.121,.05,-.006),.067,.058),.02); return smin(np.maximum(d,P[...,1]-1.06),j,.02)
    cp=[((0,1.035,0),(0,1,0),lambda c:c.y>1.0),((0,.112,0),(0,1,0),lambda c:c.y<.2)]; P,F=patron(f,(-.25,.03,-.2),(.25,1.10,.2),.0115,cp,lambda c:c.y>1.035 or c.y<.112); P0=P.copy(); fx=L(1.0,1.02,P[:,1]); fx=np.maximum(fx,L(.150,.118,P[:,1])); dit('patron pantalon',len(P)); return bords(tissu(P,F,fx,.040,30,3.,.004,obst=[mann]),F),F,P0
def pull(mann):
    def f(P): d=corps(P)-.007-.003*L(1.09,1.02,P[...,1]); return smin(d,seg(P,(0,1.45,-.022),(0,1.535,-.013),.062,.057),.012)
    cp=[((0,1.527,0),(0,1,-.10),lambda c:c.y>1.48),((0,.985,0),(0,1,0),lambda c:c.y<1.02)]; P,F=patron(f,(-.24,.95,-.2),(.24,1.58,.2),.0105,cp,lambda c:(c.y-1.527)-.10*c.z>0 or c.y<.985 or abs(c.x)>.20); P0=P.copy(); fx=np.maximum(L(1.40,1.45,P[:,1]),L(1.02,.995,P[:,1])); dit('patron pull',len(P)); return bords(tissu(P,F,fx,.045,24,.6,.003,obst=[mann]),F),F,P0
def habits():
    mann=grille((-.60,-.02,-.22),(.60,1.60,.22),.012,corps); m2=grille((-.60,-.02,-.24),(.60,1.60,.24),.012,lambda P:(lambda Q:smin(corps(P)-.012,smin(seg(Q,(.092,.93,0),(.114,.52,.012),.094,.071),seg(Q,(.114,.52,.012),(.121,.05,-.006),.071,.062),.02),.03))(AX(P))); dit('mannequin',len(mann[0])); return manteau(m2),pantalon(mann),pull(mann)
def doublure(T): # la doublure du manteau : un ciel étoilé qu'on ne voit que quand il s'ouvre
    h=T-int(T*.75); y,x=np.mgrid[0:h,0:T].astype(np.float32); U=x/T; W=y/h; P=np.stack([W*9,U*6,U*0],-1); n=fbm(P*1.2,4)
    D=mel(hexa('1a2450'),hexa('0a0d22'),np.clip(U*.8+n*.6,0,1)[...,None]); D=mel(D,hexa('43265e'),(L(.0,.55,fbm(P*.7+9,4))*.6)[...,None]); X=W*1.5; Y=U*.70; rg=np.random.default_rng(7); et=0*X
    pts=np.c_[rg.uniform(.04,1.46,70),rg.uniform(.05,.66,70)]
    for m,(px,py) in enumerate(pts):
        q=np.hypot(X-px,Y-py); R0=.005+.007*rg.random()**2; et=np.maximum(et,L(R0,.0,q)); et=np.maximum(et,L(.0016,.0,np.abs(X-px)*np.abs(Y-py)*60)*L(R0*3.4,0,q))
        if m%2: o=np.argsort(np.hypot(pts[:,0]-px,pts[:,1]-py))[1]; A=V(px,py); B=pts[o]-A; t=np.clip(((X-px)*B[0]+(Y-py)*B[1])/(B@B),0,1); et=np.maximum(et,.5*L(.0026,.0008,np.hypot(X-px-t*B[0],Y-py-t*B[1])))
    D=mel(np.clip(D,0,.5),hexa('8fe0ff'),np.clip(et,0,1)[...,None]); return D.astype(np.float32)
# ---------- pièces cousues : revers, col, pattes, boutons ----------
def toile(nu,nv,f): # f(u,v) : nappe régulière
    v,u=np.meshgrid(np.linspace(0,1,nv),np.linspace(0,1,nu),indexing='ij'); P=f(u,v).reshape(-1,3).astype(np.float32); i,j=np.mgrid[0:nv-1,0:nu-1]; k=(i*nu+j).ravel(); return P,np.r_[np.c_[k,k+1,k+nu],np.c_[k+1,k+nu+1,k+nu]].astype(np.int32),np.c_[u.ravel(),v.ravel(),0*u.ravel()].astype(np.float32)
def pieces(R,F,P0,fin):
    from mathutils.bvhtree import BVHTree; from mathutils import Vector as X; T_=BVHTree.FromPolygons(R.tolist(),F.tolist()); k=2 if fin else 1; O=[]
    def tir(o,d,sec): h=T_.ray_cast(X(o),X(d)); return (np.array(h[0]),np.array(h[1])) if h[0] is not None else (np.array(sec),-np.array(d))
    def vers_dehors(P,F): N=normales(P,F); return F if (N@V(0,0,0)).sum()==0 and True else F
    b=(np.abs(np.abs(P0[:,0])-OUV)<.0016)&(P0[:,2]>0)&(P0[:,1]>1.03)
    for s in(1,-1): # revers à cran
        q=b&(P0[:,0]*s>0); o=np.argsort(P0[q,1]); Y=P0[q,1][o]; E=gaussian_filter1d(R[q][o],2,axis=0); ed=lambda y:np.stack([np.interp(y,Y,E[:,i]) for i in range(3)],-1)
        def f(u,v):
            e=ed(1.115+.300*v); w=np.interp(v,[0,.10,.5,.84,1],[.001,.013,.040,.064,.069]); P=np.empty(u.shape+(3,))
            for i in np.ndindex(u.shape):
                x=e[i][0]+s*(u[i]*w[i]-.0005); y=e[i][1]+u[i]*w[i]*.34*(v[i]**2); h,_=tir((x,y,.5),(0,0,-1),e[i]); P[i]=(x,y,h[2]+.0052+.0085*np.exp(-u[i]*w[i]/.010)*min(1,v[i]*5)-.0035*np.exp(-u[i]*w[i]/.0025))
            return P
        P,G,A=toile(8*k,22*k,f); P=P.reshape(22*k,8*k,3); P=gaussian_filter1d(gaussian_filter1d(P,.8*k,axis=0,mode='nearest'),.4*k,axis=1,mode='nearest').reshape(-1,3); O.append((P,G if s>0 else G[:,::-1],A,'revers',.0035))
    pr=np.array([(0,-.012),(.001,.010),(.004,.030),(.011,.0415),(.021,.036),(.032,.018),(.043,-.002),(.050,-.017)])
    def col(u,v): # col rabattu
        th=(u*2-1)*2.74; s=v*7; r=np.interp(s,range(8),pr[:,0]); h=np.interp(s,range(8),pr[:,1]); c,q=np.sin(th),np.cos(th); av=L(1.5,2.74,np.abs(th)); x=c*(.082+r*(1+.25*av))+np.sign(c)*.012*av; z=-.020-q*(.076+r)+.022*av; y=1.476-.066*av+h*(1-.25*av)-r*.10; P=np.stack([x,y,z],-1)
        ra=np.stack([c,0*c,-q],-1)
        for _ in range(6): P=P+ra*np.maximum(.019+.001*s-corps(P.astype(np.float32)),0)[...,None]*.9
        for i in np.ndindex(u.shape):
            if s[i]>3: g,_=tir((P[i][0],P[i][1]+.12,P[i][2]),(0,-1,0),(0,-9,0)); P[i][1]=max(P[i][1],g[1]+.0065) if g[1]>1.2 else P[i][1]
        return P
    P,G,A=toile(26*k,9*k,col); P=P.reshape(9*k,26*k,3); P=gaussian_filter1d(gaussian_filter1d(P,.7*k,axis=0,mode='nearest'),.7*k,axis=1,mode='nearest').reshape(-1,3); O.append((P,G[:,::-1],A,'revers',.0035))
    def patte(t0,t1,y0,y1,pen,nu,nv,ep=.0062): # t : angle autour du corps, 0 devant
        def f(u,v):
            P=np.empty(u.shape+(3,))
            for i in np.ndindex(u.shape): t=t0+(t1-t0)*u[i]; y=y0+(y1-y0)*v[i]+pen*(u[i]-.5); d=np.array([np.sin(t),0,np.cos(t)]); h,_=tir(d*.6+[0,y,0],-d,d*.15+[0,y,0]); m=min(u[i],1-u[i],v[i],1-v[i]); P[i]=h+d*(ep*min(1.,m*9+.25))
            return P
        P,G,A=toile(nu*k,nv*k,f); O.append((P,G,A,'revers',.003))
    for s in(1,-1): patte(s*(.52 if s>0 else 1.22),s*(1.22 if s>0 else .52),1.000,1.044,.010*s,9,4)
    patte(np.pi-.62,np.pi+.62,1.108,1.146,0,14,4)
    pos=[((OUV+.024),y,1) for y in(1.085,.985,.885)]; bt=[]
    for x,y,s in pos: h,n=tir((x,y,.5),(0,0,-1),(x,y,.15)); bt.append((h,V(0,0,1)))
    for a in(-.50,.50): d=np.array([np.sin(np.pi+a),0,np.cos(np.pi+a)]); h,n=tir(d*.6+[0,1.127,0],-d,d*.15); bt.append((h+d*.0050,d))
    for h,n in bt:
        n=n/np.linalg.norm(n); t1=np.cross(n,[0,1,0]); t1/=np.linalg.norm(t1); t2=np.cross(n,t1); m=24 if fin else 8; rr=[(0,.0042),(.0070,.0042),(.0085,.0058),(.0105,.0052),(.0112,.0030),(.0112,-.002)] if fin else [(0,.0052),(.0095,.0056),(.0112,.0030),(.0112,-.002)]; P=[h+n*rr[0][1]]; 
        for r,z in rr[1:]: P+=[h+n*z+(t1*np.cos(a)+t2*np.sin(a))*r for a in np.arange(m)/m*2*np.pi]
        G=[(0,1+i,1+(i+1)%m) for i in range(m)]+[t for l in range(len(rr)-2) for i in range(m) for t in((1+l*m+i,1+(l+1)*m+i,1+l*m+(i+1)%m),(1+l*m+(i+1)%m,1+(l+1)*m+i,1+(l+1)*m+(i+1)%m))]; P=np.array(P,np.float32); G=np.array(G,np.int32); G=G if (normales(P,G)[0]@n)>0 else G[:,::-1]; O.append((P,G,np.zeros((len(P),3),np.float32),'bouton',0))
    return O
def main_(P,cote=1): # la main gauche, doigts à demi fermés
    W=V(.486,1.010,.0445); e1=V(.44,-.89,.12); e1/=np.linalg.norm(e1); e3=V(0,.13,1)-e1*(V(0,.13,1)@e1); e3/=np.linalg.norm(e3); e2=np.cross(e3,e1); e2*=np.sign(e2[0]); M=np.stack([e1,e2,e3],1); q=(P-W)@M; el=lambda c,r:(lambda k:(lambda a,b:a*(a-1)/np.maximum(b,1e-6))(np.linalg.norm(k/V(*r),axis=-1),np.linalg.norm(k/(V(*r)**2),axis=-1)))(q-V(*c))
    d=seg(q,(-.07,0,0),(.012,0,0),.0275,.0235,(1,.80,1.06)); d=smin(d,el((.052,.001,.0),(.052,.0145,.0385)),.016); d=smin(d,el((.040,-.008,.022),(.032,.013,.016)),.010); d=smin(d,el((.060,-.008,-.022),(.034,.011,.014)),.010); on=[]
    for z,l,dz in((.0290,.076,.05),(.0098,.086,.0),(-.0098,.080,-.04),(-.0280,.062,-.09)):
        p=np.array([.086-abs(z-.005)*.25,.001,z]); a=.0; f=None
        for i,(fr,b,ra,rb) in enumerate(((.46,.42,.0098,.0088),(.30,.72,.0088,.0078),(.24,.50,.0078,.0066))): a+=b; n=p+np.array([np.cos(a),-np.sin(a),dz])*l*fr; s=seg(q,p,n,ra,rb); f=s if f is None else smin(f,s,.003); f=smin(f,el(p+[0,.0012,0],(.0095,.0095,.0092)),.003); p=n
        on.append((p+np.array([-np.sin(a),-np.cos(a),0])*-.0050-np.array([np.cos(a),-np.sin(a),0])*.004)); d=smin(d,f,.0055)
    p=np.array([.022,-.004,.026]); 
    for n,ra,rb in((np.array([.052,-.012,.052]),.0135,.0108),(np.array([.080,-.022,.056]),.0105,.0092),(np.array([.100,-.034,.050]),.0092,.0074)): d=smin(d,seg(q,p,n,ra,rb),.008); p=n
    on.append(p+np.array([.0,.003,.006])); return d,q,on
def chaussure(P):
    d=smin(ell(P,(.121,.066,.010),(.0415,.052,.078)),ell(P,(.122,.044,.100),(.0425,.034,.066)),.035); d=smin(d,seg(P,(.120,.21,-.012),(.120,.09,-.010),.044,.043),.025); d=np.maximum(d,.0165-P[...,1]); d=smax(d,-ell(P,(.12,.24,-.012),(.036,.09,.036)),.004)
    x,y,z=P[...,0],P[...,1],P[...,2]; w=.0375+.0050*np.sin((z+.06)*17)-.010*L(.115,.165,z); s=np.maximum(np.hypot(np.maximum(np.abs(x-.1215)-w+.02,0),np.maximum(np.abs(z-.044)-.122+.02,0))-.02,np.abs(y-.0095)-.0095); s=np.maximum(s,-np.maximum(np.maximum(.0075-y,0)*0+(y-.0065),np.abs(z-.012)-.014)); d=smin(d,s,.002); 
    for i,(yy,zz) in enumerate(((.082,.074),(.100,.058),(.119,.046),(.139,.038),(.159,.034))): d=np.minimum(d,seg(P,(.108,yy,zz),(.134,yy+.004,zz),.0026,.0026)); d=np.minimum(d,seg(P,(.134,yy,zz),(.108,yy+.004,zz),.0026,.0026)) if i<4 else d
    return d
def symetrie(P,F,A): n=len(P); return np.concatenate([P,P*V(-1,1,1)]),np.concatenate([F,F[:,::-1]+n]),np.concatenate([A,A])
# ---------- les os, les poids ----------
OS=[('bassin',None,(0,1.0,0)),('buste','bassin',(0,1.16,0)),('tete','buste',(0,1.53,.01))]
for s,c in((1,'G'),(-1,'D')): OS+=[(a+c,b if b in('buste','bassin') else b+c,(s*p[0],p[1],p[2])) for a,b,p in(('bras','buste',(.205,1.43,0)),('avant','bras',(.36,1.20,-.01)),('main','avant',(.50,.99,.05)),('cuisse','bassin',(.10,.96,0)),('tibia','cuisse',(.115,.52,.01)),('pied','tibia',(.12,.10,-.01)))]
OS+=[('cape1','bassin',(0,1.05,-.11)),('cape2','cape1',(0,.90,-.15)),('cape3','cape2',(0,.74,-.18)),('cape4','cape3',(0,.58,-.20))]; ID={o[0]:i for i,o in enumerate(OS)}; PA={o[0]:o[1] for o in OS}
def poids(P,genre):
    n=len(P); B=np.zeros((n,len(OS)),np.float32); x,y,z=P.T
    if genre=='tete': w=L(1.485,1.545,y); B[:,ID['tete']]=w; B[:,ID['buste']]=1-w
    else:
        S_=[('buste',(0,1.19,0),(0,1.40,-.01),.125),('bassin',(0,.94,0),(0,1.07,0),.125)]
        for s,c in((1,'G'),(-1,'D')): S_+=[(b+c,(s*a[0],a[1],a[2]),(s*e[0],e[1],e[2]),r) for b,a,e,r in(('bras',(.215,1.395,0),(.350,1.215,-.01),.048),('avant',(.368,1.19,-.01),(.478,1.024,.041),.042),('main',(.500,.985,.05),(.53,.93,.055),.03),('cuisse',(.10,.88,0),(.114,.54,.01),.075),('tibia',(.115,.50,.01),(.119,.14,-.01),.055),('pied',(.12,.06,.0),(.12,.04,.12),.04))]
        D=np.stack([seg(P,a,b,r,r) for _,a,b,r in S_],1); W=np.exp(-(D-D.min(1,keepdims=True))/.017); m=[S_[i][0] for i in D.argmin(1)]
        for j,(b,*_) in enumerate(S_): ok=np.array([b==q or PA[b]==q or PA[q]==b for q in m]); B[:,ID[b]]=W[:,j]*ok
        if genre=='manteau':
            th=np.abs(np.arctan2(x,-z)); k=L(1.09,.985,y); k=np.where(np.abs(x)>.30,0,k); do=L(1.95,1.25,th); ys=[1.05,.90,.74,.58]; J=np.zeros_like(B); q=np.interp(y,[.50,.66,.82,.975,1.05],[3,2,1,0,-1]); av=.88*L(1.02,.78,y)
            for i in range(4): J[:,ID[f'cape{i+1}']]=np.clip(1-np.abs(q-i),0,1)*do
            J[:,ID['bassin']]=np.clip(-q,0,1)*do+(1-do)*(1-av); lat=.42*do*L(.35,1.2,th)*av; J*=(1-lat)[:,None]
            for s,c in((1,'G'),(-1,'D')): J[:,ID['cuisse'+c]]+=((1-do)*av+lat)*(x*s>0)
            B/=B.sum(1,keepdims=True); D_=B.copy() # devant et côtés : exactement ce que fait la cuisse dessous, sinon elle traverse
            for c in 'GD': D_[:,ID['cuisse'+c]]+=D_[:,ID['tibia'+c]]+D_[:,ID['pied'+c]]; D_[:,ID['tibia'+c]]=D_[:,ID['pied'+c]]=0
            dv=L(1.35,1.9,th)*k; B=B*(1-k)[:,None]+J*k[:,None]; B=B*(1-dv)[:,None]+D_*dv[:,None]
    o=np.argsort(-B,1)[:,:4]; w=np.take_along_axis(B,o,1); w/=w.sum(1,keepdims=True); w=np.where(w<.04,0,w); w/=w.sum(1,keepdims=True); return o.astype(np.uint8),w
def tissage(P,A,a,b,H0,twill=1.): n=fbm(P*7,4); n2=fbm(P*120,2); t=np.sin((A[:,0]+A[:,1])*1500)*.5+np.sin((A[:,1]-A[:,0]+A[:,2])*1500)*.5; return mel(hexa(a),hexa(b),np.clip(.42+n*.7+n2*.5+t*.10*twill,0,1)[:,None]),H0+t*.00010*twill+n2*.00012
def cout(d,l=.0011): return L(l,l*.3,np.abs(d))
def reduire(P,F,tris):
    vide(1); o=maille('r',P,F); bpy.context.view_layer.objects.active=o; o.select_set(True); w=o.modifiers.new('w','WELD'); w.merge_threshold=.0004; bpy.ops.object.modifier_apply(modifier='w'); d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,tris/len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); m=o.data; m.calc_loop_triangles(); p=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',p); f=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('vertices',f); return p.reshape(-1,3),f.reshape(-1,3)
def garder(P,F,ok): F=F[ok(P[F].mean(1))]; u,i=np.unique(F,return_inverse=True); return P[u],i.reshape(-1,3).astype(np.int32),u
def garder3(P,F,C,ok): p,f,u=garder(P,F,ok); return p,f,C[u]
def garder2(P,F,Z,ok): p,f,u=garder(P,F,ok); return p,f,Z[u]
def tout():
    Q=[] # nom, fin (P,F,C), léger (P,F), genre de poids, place sur la planche, cage
    if os.path.exists(TMP+'/etoffes.npz') and 'refaire' not in sys.argv: z=np.load(TMP+'/etoffes.npz'); H_=[tuple(z[f'{i}{c}'] for c in 'RFP') for i in range(3)]
    else: H_=habits(); np.savez(TMP+'/etoffes.npz',**{f'{i}{c}':a for i,h in enumerate(H_) for c,a in zip('RFP',h)})
    dit('étoffes'); P0,F0,P,F,(C,H),(M,f,champ)=tete(); N=normales(P,F); P=P+N*H[:,None]; dit('visage peint')
    av=lambda c:(c[:,2]>.034+np.maximum(1.60-c[:,1],0)*0)&(c[:,1]>1.535); lp,lf,_=garder(P0,F0,lambda c:c[:,1]>1.485); a,b,_=garder(lp,lf,av); a,b=reduire(a,b,2900); Q.append(('visage',garder3(P,F,C,lambda c:(c[:,2]>.02)&(c[:,1]>1.52)),(a,b),'tete',2.2,.006)); a,b,_=garder(lp,lf,lambda c:~av(c)); a,b=reduire(a,b,1300); Q.append(('crane',garder3(P,F,C,lambda c:c[:,2]<.05),(a,b),'tete',.8,.006))
    hp,hf,hu=cheveux(champ,31,34,True); bp,bf,bu=cheveux(champ,7,6,False); kp,kf=calotte(champ); ck=np.tile(hexa('ff20ff')*.30,(len(kp),1)); kl=reduire(kp,kf,420); Q.append(('cheveux',(hp,hf,col_cheveux(hu)),(bp,bf),'tete',1.15,.009,bu)); Q.append(('calotte',(kp,kf,ck),kl,'tete',.4,.006)); dit('cheveux')
    # manteau
    R,F,Z=H_[0]; p,f_,a=subdiviser(R,F,Z,2); ax=np.abs(a[:,0]); y,z=a[:,1],a[:,2]; pn=V(.125,-.188,.053); pn/=np.linalg.norm(pn); qm=(np.c_[ax,y,z]-V(.478,1.022,.041))@pn; h=0*y; dv=(z>0)&(ax<.2)
    co=np.maximum.reduce([cout(ax-OUV-.007)*dv,cout(y-HEM-.022)*(ax<.4),cout(qm+.014)*(ax>.33),cout(a[:,0],.0014)*(z<0)*(ax<.05),cout(ax-.168-.02*L(1.2,1.4,y)+.05*np.maximum(1.36-y,0)*0,.0014)*(y>1.24)*(y<1.47)*1.,cout(z+.004,.0014)*(y<1.24)*(ax<.30)*(y>HEM)]); tr=cout(ax-OUV-.024,.0007)*0
    c,h=tissage(p,a,'413f42','28272b',h-co*.0010); c=c*(1-.38*co)[:,None]; us=L(.004,.0,np.abs(y-HEM))*.25; c=mel(c,hexa('504e52'),us[:,None]); n=normales(p,f_); p=p+n*h[:,None]; a2=np.c_[c]; pe,fe_,ce=p,f_,a2; lp,lf=reduire(R,F,5600); Q.append(('manteau',(pe,fe_,ce),(lp,lf),'manteau',1.0,.007))
    hi=pieces(R,F,Z,True); lo=pieces(R,F,Z,False); A=[[],[],[]]; B=[[],[]]; na=nb=0
    for (p,f_,a,g,e),(p2,f2,a2,_,e2) in zip(hi,lo):
        if g=='revers': m=np.minimum(np.minimum(a[:,0],1-a[:,0])*.07,np.minimum(a[:,1],1-a[:,1])*.10); k=cout(m-.0075,.0011) if len(p)>900 else cout(np.minimum(np.minimum(a[:,0],1-a[:,0])*.10,np.minimum(a[:,1],1-a[:,1])*.045)-.0050,.0010); c,h=tissage(p,p,'373539','212024',-k*.0007); c=c*(1-.35*k)[:,None]; p=p+normales(p,f_)*h[:,None]; p,f_,c=epaissir(p,f_,c,e); p2,f2,_=epaissir(p2,f2,a2,e2)
        else: c=np.tile(hexa('1b1715'),(len(p),1))*(1+.8*fbm(p*300,2))[:,None]
        A[0].append(p); A[1].append(f_+na); A[2].append(c); na+=len(p); B[0].append(p2); B[1].append(f2+nb); nb+=len(p2)
    Q.append(('pièces',tuple(map(np.concatenate,A)),tuple(map(np.concatenate,B)),'manteau',1.35,.0035)); dit('manteau')
    R,F,Z=H_[1]; p,f_,a=subdiviser(R,F,Z,1); ax=np.abs(a[:,0]); y,z=a[:,1],a[:,2]; pli=cout(ax-.112,.0022)*(np.abs(z)>.02)*(y<.85); co=np.maximum(cout(y-.112-.020),cout(z,.0012)*(y<.95)); c,h=tissage(p,a,'2b2d35','17181d',-co*.0007+pli*.0009); c=c*(1-.3*co+.18*pli)[:,None]; p=p+normales(p,f_)*h[:,None]; pe,fe_,ce=epaissir(p,f_,c,.003); lp,lf,_=garder(R,F,lambda c:c[:,1]<1.02); lp,lf=reduire(lp,lf,2600); Q.append(('pantalon',(pe,fe_,ce),(lp,lf),'corps',.72,.007))
    R,F,Z=H_[2]; p,f_,a=subdiviser(*garder2(R,F,Z,lambda c:(c[:,2]>-.02)&(np.abs(c[:,0])<.15)|(c[:,1]>1.41)),2); y,z=a[:,1],a[:,2]; an=np.arctan2(a[:,0],z*1.3); ry=np.sin(an*62); bas=np.maximum(L(1.012,1.006,y),L(1.478,1.486,y)); mail=np.abs(np.sin(y*620+np.abs(np.sin(an*62))*1.2)); torsade=0; n=fbm(p*8,3); c=mel(hexa('d8d2c5'),hexa('a69d8c'),np.clip(.30-ry*.26*(1+bas*.5)+n*.5-mail*.12,0,1)[:,None]); h=ry*.0007*(1+bas*.7)+mail*.00022-L(.003,.0,np.abs(y-1.012))*.0010; p=p+normales(p,f_)*h[:,None]; pe,fe_,ce=epaissir(p,f_,c,.004); vu=lambda c:(c[:,2]>.0)&(np.abs(c[:,0])<.125)|(c[:,1]>1.43)&(np.abs(c[:,0])<.12); lp,lf,_=garder(R,F,vu); lp,lf=reduire(lp,lf,1500); lp[:,1]=np.where(lp[:,1]<1.003,.985,lp[:,1]); Q.append(('pull',(pe,fe_,ce),(lp,lf),'corps',1.05,.006)); dit('pantalon, pull')
    p,f_=grille((.42,.84,-.03),(.60,1.10,.14),.0016,lambda P:main_(P)[0]); d,q,on=main_(p); n=fbm(p*30,3); n3=fbm(p*260,2); c=mel(hexa('dfae8f'),hexa('c98f72'),np.clip(.35+n*.9+n3*.3,0,1)[:,None])
    for o in on: r=np.linalg.norm((q-o)*V(.9,1.2,1.),axis=1); c=mel(c,hexa('e6bba6'),(L(.0062,.0045,r)*.85)[:,None]); c=mel(c,hexa('a86a52'),(L(.0014,.0,np.abs(r-.0062))*.5)[:,None])
    p2=p+normales(p,f_)*(n3*.00005)[:,None]; lo=garder(p,f_,lambda c:(c-V(.470,1.034,.039))@V(.54,-.81,.23)>0)[:2]; lo=reduire(lo[0],lo[1],1050); hh=symetrie(p2,f_,c); ll=symetrie(lo[0],lo[1],lo[0]); Q.append(('mains',hh,ll[:2],'corps',1.25,.004))
    p,f_=grille((.06,-.005,-.10),(.19,.23,.19),.0022,chaussure); y,z=p[:,1],p[:,2]; n=fbm(p*16,4); n3=fbm(p*200,2); c=mel(hexa('352a26'),hexa('17110f'),np.clip(.35+n*.8+n3*.3,0,1)[:,None]); se=L(.0200,.0180,y); c=mel(c,hexa('16130f'),se[:,None]); lc=np.zeros(len(p)); bout=cout(z-.108-.5*(p[:,0]-.121)**2*20,.0012)*(y>.02); c=c*(1-.4*bout)[:,None]
    for (yy,zz) in((.082,.074),(.100,.058),(.119,.046),(.139,.038),(.159,.034)): lc=np.maximum(lc,L(.0034,.0027,np.minimum(seg(p,(.108,yy,zz),(.134,yy+.004,zz),0,0),seg(p,(.134,yy,zz),(.108,yy+.004,zz),0,0))))
    c=mel(c,hexa('0d0c0c'),(lc*.9)[:,None]); wel=L(.0016,.0,np.abs(y-.0195)); c=mel(c,hexa('6b4a30'),(wel*.55)[:,None]); p2=p+normales(p,f_)*(n3*.00015-bout*.0006)[:,None]; lo=garder(p,f_,lambda c:c[:,1]<.175)[:2]; lo=reduire(lo[0],lo[1],1000); Q.append(('bottines',symetrie(p2,f_,c),symetrie(lo[0],lo[1],lo[0])[:2],'corps',.9,.005)); dit('mains, bottines'); return Q
def cuisson(Q):
    T=2048; part=.75; ph=int(T*part); s=vide(8); LO=[];HA=[]
    for nom,(P,F,C),(p,f),g,ec,cage,*r in Q:
        o=maille('bas_'+nom,p,f); LO.append(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        if r: # cheveux : chaque mèche est un ruban déroulé
            t,q,ph_,_=r[0].T; uv=o.data.uv_layers.new(name='u').data; lv=np.empty(len(o.data.loops),np.int32); o.data.loops.foreach_get('vertex_index',lv); lv=lv.reshape(-1,3); k=np.arange(len(p))//42; u=q[lv]; tour=(u.max(1)-u.min(1))>.5; u=np.where(tour[:,None]&(u<.4),u+1,u); X=np.stack([u*.075+k[lv]*.09,t[lv]*.13],-1); uv.foreach_set('uv',X.astype(np.float32).ravel())
        else: bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.22,island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
        P=P.astype(np.float32); m=maille('haut_'+nom,P,F,np.clip(C,0,.86)); m.data.materials.append(mat_emission(lambda t,e:t.links.new((lambda a:(setattr(a,'layer_name','Col'),a)[1])(t.nodes.new('ShaderNodeVertexColor')).outputs[0],e.inputs[0]))); HA.append(m)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in LO]; bpy.context.view_layer.objects.active=LO[0]
    for o in LO: o.data.uv_layers.active.name='u'
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o,q in zip(LO,Q): a=np.empty(len(o.data.loops)*2,np.float32); u=o.data.uv_layers.active.data; u.foreach_get('uv',a); u.foreach_set('uv',a*q[4])
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,margin=.0022); bpy.ops.object.mode_set(mode='OBJECT'); dit('planche')
    if 'poids' in sys.argv: pass # on ne refait que les attaches aux os : la cuisson déjà faite reste bonne
    im=bpy.data.images.new('i',T,T,float_buffer=True); mb=bpy.data.materials.new('b'); mb.use_nodes=True; nd=mb.node_tree.nodes.new('ShaderNodeTexImage'); nd.image=im; mb.node_tree.nodes.active=nd; bk=s.render.bake; bk.use_selected_to_active=True; bk.margin=5; s.world.light_settings.distance=.10; R={}
    for o in LO: o.data.materials.append(mb); o.hide_render=True
    for ty,ec,kw in () if 'poids' in sys.argv else (('NORMAL',1,dict(normal_space='OBJECT')),('EMIT',1,{}),('AO',12,{})):
        s.cycles.samples=ec; bk.use_clear=False; im.pixels.foreach_set(np.zeros(T*T*4,np.float32))
        for o,h,q in zip(LO,HA,Q):
            for k in HA: k.hide_render=ty!='AO' and k is not h
            o.hide_render=False; bpy.ops.object.select_all(action='DESELECT'); h.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bk.cage_extrusion=q[5]; bk.max_ray_distance=q[5]*3; bpy.ops.object.bake(type=ty,margin=5,use_clear=False,**kw); o.hide_render=True
        R[ty]=np.array(im.pixels[:],np.float32).reshape(T,T,4)[...,:3]; dit('cuit',ty)
    red=lambda a:np.asarray(Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)).resize((T,ph),Image.LANCZOS),np.float32)/255
    from scipy.ndimage import distance_transform_edt, median_filter
    if not R: R={k:np.ones((T,T,3),np.float32) for k in('NORMAL','EMIT','AO')}
    vu=R['EMIT'].sum(-1)>.012; ij=distance_transform_edt(~vu,return_distances=False,return_indices=True); R={k:a[ij[0],ij[1]] for k,a in R.items()} # un trou prend la couleur du point cuit le plus proche
    A1=median_filter(R['AO'][...,0],7); A1=gaussian_filter(A1,1.2)[...,None]; E_=R['EMIT']; pe_=(E_[...,:1]>.62)&(E_[...,2:]<E_[...,:1]*.86); ch_=(E_[...,:1]>E_[...,1:2]*2.)&(E_[...,2:]>E_[...,1:2]*2.); ao=np.clip(A1,.16,1)**np.where(pe_|ch_,.45,.75); NI=np.full((T,T,3),.5,np.float32); CI=np.zeros((T,T,3),np.float32); NI[:ph]=red(R['NORMAL']); CI[:ph]=red(R['EMIT']*(.12+.88*ao)); CI[ph:]=doublure(T); ep,en,eu,ei,eb,ew=[],[],[],[],[],[]; base=0
    def ajoute(p,n,u,f,b,w): nonlocal base; ep.append(p); en.append(n); eu.append(u); ei.append((f+base).ravel()); eb.append(b); ew.append(np.round(w*255).astype(np.uint8)); base+=len(p)
    for o,q in zip(LO,Q):
        m=o.data; m.calc_loop_triangles(); g=lambda col,at,n,ty:(lambda a:(col.foreach_get(at,a),a)[1])(np.empty(n,ty)); uv=g(m.uv_layers.active.data,'uv',len(m.loops)*2,np.float32).reshape(-1,2); lv=g(m.loops,'vertex_index',len(m.loops),np.int32); lt=g(m.loop_triangles,'loops',len(m.loop_triangles)*3,np.int32); p=g(m.vertices,'co',len(m.vertices)*3,np.float32).reshape(-1,3); no=normales(p,lv[lt].reshape(-1,3))
        if q[0]=='pantalon': k=L(.60,.68,p[:,1])*L(1.06,.98,p[:,1])*.10; p=p.copy(); p[:,0]-=(p[:,0]-np.sign(p[:,0])*.105)*k; p[:,2]-=p[:,2]*k # un peu plus étroit sous le manteau
        _,pr,inv=np.unique(np.c_[lv,np.round(uv*8192).astype(int)],axis=0,return_index=True,return_inverse=True); b,w=poids(p,q[3]); k=lv[pr]; ajoute(p[k],no[k],uv[pr]*[1,part],inv.ravel()[lt].reshape(-1,3),b[k],w[k]); print('  ',q[0],len(lt)//3,'tris')
        if q[0]=='manteau': # la doublure et sa tranche
            f=lv[lt].reshape(-1,3); p2=p-no*.0055; E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); _,i,c=np.unique(np.sort(E,1),axis=0,return_index=True,return_counts=True); B=E[i[c==1]]; f2=f[np.abs(p[f].mean(1)[:,0])<.215][:,::-1]; th=np.abs(np.arctan2(p[:,0],-p[:,2]))/np.pi; u2=np.c_[.02+.96*np.clip((1.50-p[:,1])/1.05,0,1),part+.004+(.992*th)*(1-part)]; ajoute(p2,-no,u2,f2,b,w)
            pos=np.zeros(len(p),int); pos[k]=np.arange(len(k)); d0=base; u3=uv[pr][pos]*[1,part]; ajoute(np.concatenate([p,p2]),np.concatenate([no,-no]),np.concatenate([u3,u3]),np.r_[np.c_[B[:,1],B[:,0],B[:,0]+len(p)],np.c_[B[:,1],B[:,0]+len(p),B[:,1]+len(p)]],np.concatenate([b,b]),np.concatenate([w,w]))
    p,n,u,ix,bi,bw=map(np.concatenate,(ep,en,eu,ei,eb,ew)); assert len(p)<65536; e=float(np.abs(p).max()); J={'t':part,'e':round(e,5),'h':1.85,'p':b64(np.round(p/e*32767).astype('<i2')),'n':b64(np.round(n*127).astype('i1')),'u':b64(np.round(np.clip(u,0,1)*65535).astype('<u2')),'b':b64(bi),'w':b64(bw),'i':b64(ix.astype('<u2')),'os':[[a,ID[b] if b else -1,*[round(float(x),4) for x in c]] for a,b,c in OS]}
    json.dump(J,open(f'{TMP}/heros.json','w'),separators=(',',':'))
    for f,a,q in () if 'poids' in sys.argv else (('n',NI,90),('c',CI,92)): Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(f'{JEU}/img/heros-{f}.webp',quality=q,method=4)
    dit('heros',len(p),'sommets',len(ix)//3,'tris')
if __name__=='__main__' and 'habits' in sys.argv:
    H=habits(); dit('étoffes'); o=[]
    for (R,F,P0),h,e in zip(H,('4a4f5a','2a2c34','d5d0c4'),(.004,.002,.002)): p,f,a=subdiviser(R,F,P0,1); p,f,a=epaissir(p,f,a,e); o.append((p,f,np.tile(hexa(h),(len(p),1))))
    apercu(o,'habits',[(.0,(0,.95,0),3.6,.2),(.7,(0,.95,0),3.6,.2),(1.57,(0,.95,0),3.6,.2),(3.0,(0,.95,0),3.6,.2),(.35,(.1,1.2,0),1.7,.1)])
if __name__=='__main__' and 'tete' in sys.argv:
    P0,F0,P,F,(C,H),(M,f,champ)=tete(); N=normales(P,F); hp,hf,hu=cheveux(champ,26,28,True); kp,kf=calotte(champ); Ck=np.tile(hexa('ff20ff')*.30,(len(kp),1)); vrai=lambda c:np.c_[c[:,0]*.44,c[:,0]*.29,c[:,0]*.20] # châtain pour l'aperçu
    mg=((C[:,0]-C[:,1])>.12)&(C[:,2]>C[:,1]*1.3); C=np.where(mg[:,None],vrai(C),C); dit('cheveux',len(hp),len(meches())); apercu([(P+N*H[:,None],F,C),(hp,hf,vrai(col_cheveux(hu))),(kp,kf,vrai(Ck))],'tete',[(.0,(0,1.655,0),.80,0),(.35,(0,1.640,.03),.42,.0),(.62,(0,1.655,0),.80,.03),(1.57,(0,1.655,0),.80,.0),(2.9,(0,1.655,0),.80,.05)])
if __name__=='__main__' and not {'tete','habits'}&set(sys.argv):
    import pickle; pk=TMP+'/heros.pkl'
    if {'cuire','poids'}&set(sys.argv): Q=[(*q[:5],.0035,*q[6:]) if q[0]=='pièces' else q for q in pickle.load(open(pk,'rb'))]
    else: Q=tout(); pickle.dump(Q,open(pk,'wb'),4); dit('gardé')
    cuisson(Q)
