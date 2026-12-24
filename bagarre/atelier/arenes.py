"""Décors : python arenes.py nom... -> ../arenes/<nom>.jpg (sol rendu sous Cycles) + ../arenes/<nom>.bin (décor animé)"""
import sys, kit; kit.Q=.38 if {'marche','cimetiere'}&set(sys.argv) else .6; from base import *; from persos5 import text
import persos5
from persos_h4 import tombe_
from persos_h3 import corbeau_
AR={}
def arene(f): AR[f.__name__]=f; return f
b='root'; rnd=np.random.default_rng
def prop(c,g,col,x,y,z=0,rz=0,s=1,bone=b,**k): return c.add(g.sc(s).rot('z',rz).at(x,y,z),col,bone,**k)
def arbre(c,x,y,h=2.6,col='#4f9a3a',s=1.,trunk='#7a5a3e',seed=0):
    r=rnd(seed); bn=c.jiggle(f'a{len(c.order)}',b,(x,y,h*.5),(0,0,h*.4),30,2,4); c.add(tube([(x,y,0),(x+.06,y,h*.35),(x,y+.04,h*.62)],[.20*s,.13*s,.10*s],9,7),trunk,b,.95)
    for i in range(9): a=i*2.4; q_=.62*s*math.sqrt(i/9); c.add(sph((.62-.18*i/9)*s*(.9+.25*r.random()),seg=20,ring=14).at(x+q_*cos(a),y+q_*sin(a),h*(.78+.10*(i%3))+(.35 if i==0 else 0)),mix(col,'#d8e860' if i%2 else '#1f5a2a',.18*r.random()),bn,.95,grad=.35,noise=.05)
def sapin(c,x,y,h=3.,snow=True,seed=0):
    c.add(cyl(.13,h*.25,.01,8).at(x,y,h*.12),'#5a3f2a',b)
    for i in range(4): r=h*.30*(1-i*.2); z=h*(.18+i*.2); n=16; P=[(r*(1 if j%2 else .8)) for j in range(n)]; g=lathe([(.02,z),(r,z),(r*.55,z+h*.13),(.02,z+h*.33)],n); g=g.fn(lambda px,py,pz:(px*(1+.14*sin(8*math.atan2(py,px))),py*(1+.14*sin(8*math.atan2(py,px))),pz)); c.add(g.at(x,y,0),'#2f6a48',b,.95,colf=lambda px,py,pz,z=z,r=r:'#f4f9ff' if snow and math.hypot(px-x,py-y)<r*.62 and pz>z+.02 else '#2f6a48')
def caisse(c,x,y,rz=0,w=.8,d=.5,h=.32,fr='#d8322c',z=0,r_=.10,wood='#c9945a'):
    G_=lambda g:g.rot('z',rz).at(x,y,z); [c.add(G_(box(w,.04,h*.42,.01,1).at(0,s*d/2,h*(.25+.5*i))),wood,b) for s in (1,-1) for i in (0,1)]; [c.add(G_(box(.04,d,h*.42,.01,1).at(s*w/2,0,h*(.25+.5*i))),wood,b) for s in (1,-1) for i in (0,1)]; c.add(G_(box(w,d,.04,.0,1).at(0,0,h*.55)),'#8a5a30',b)
    nx,ny=int(w/(r_*1.9)),int(d/(r_*1.9)); [c.add(G_(sph(r_,seg=8,ring=6).at((i-(nx-1)/2)*r_*2,(j-(ny-1)/2)*r_*2,h*.7+.03*((i+j)%2))),mix(fr,'#ffd76a',.2*((i*7+j*3)%4)/4),b,.35) for i in range(nx) for j in range(ny)]
def etal(c,x,y,rz=0,col='#d8322c',goods=('#d8322c','#f2a030','#6cbf4a'),w=3.):
    G_=lambda g:g.rot('z',rz).at(x,y,0); wo='#a5713c'; c.add(G_(box(w,1.1,.08,.02).at(0,0,.78)),wo,b); [c.add(G_(box(.09,.09,h,.015).at(sx*(w/2-.1),sy*.6,h/2)),wo,b) for sx in (1,-1) for sy,h in ((-1,2.0),(1,2.4))]
    rg=lambda k,n=10:[np.array([(-w/2-.12+(w+.24)/n*(k+j/3),yy,zz-(.05*sin(pi*j/3) if i==0 else 0)) for j in range(4)]) for i,(yy,zz) in enumerate(((-1.12,1.72),(-1.10,1.86),(-.2,2.22),(.72,2.45)))]
    for k in range(10): g=grid(rg(k),False,False); c.add(G_(g),col if k%2 else '#fff6e6',b); c.add(G_(G(g.V-[0,0,.015],[f[::-1] for f in g.F])),mix(col if k%2 else '#fff6e6','#000000',.25),b)
    c.add(G_(box(w,.04,.62,.01).at(0,-.55,.46)),mix(col,'#ffffff',.55),b); n=len(goods)
    for i,g_ in enumerate(goods): ox=(i-(n-1)/2)*(w/n); p=R('z',rz)@v3(ox,-.12,0); caisse(c,x+p[0],y+p[1],rz,w/n-.08,.75,.26,g_,.82,.09)
def lampadaire(c,x,y,h=2.6,s=1): c.add(lathe([(.18,0),(.2,.08),(.10,.18),(.07,.4),(.05,h*.6),(.06,h*.62),(.04,h*.66),(.035,h)],10).at(x,y,0),'#24382f',b,.45,.4); c.add(lathe([(.05,0),(.16,.30),(.18,.34),(.001,.36)],6).at(x,y,h),'#ffe9a0',b,.2,emit=.8); c.add(cone(.23,.2,6).at(x,y,h+.46),'#24382f',b,.45,.4)
def maison(c,x,y,rz=0,w=3.4,d=2.2,h=4.2,col='#e8d3a8',roof='#6a7688',vol='#4a7a9a',seed=0,enseigne=None,ens_col='#2f5a48',lum=.25):
    r=rnd(seed); G_=lambda g:g.rot('z',rz).at(x,y,0); c.add(G_(box(w,d,h,.04).at(0,0,h/2)),col,b,.9); c.add(G_(box(w+.12,d+.12,.16,.03).at(0,0,h)),mix(col,'#ffffff',.4),b); c.add(G_(box(w+.06,d+.06,.10,.02).at(0,0,1.55)),mix(col,'#ffffff',.4),b)
    c.add(G_(loft([(h+.06,w/2,d/2),(h+.55,w/2*.93,d/2*.88),(h+1.1,w/2*.78,d/2*.55),(h+1.16,w/2*.74,d/2*.5)],24,3,7)),roof,b,.6,.2); c.add(G_(box(.35,.35,.7,.03).at(w*.28,.1,h+1.2)),'#b5653a',b); [c.add(G_(cyl(.07,.18,.01,8).at(w*.28+o,.1,h+1.62)),'#c97a4a',b) for o in (-.08,.08)]
    n=max(2,int(w/1.05))
    for fl in range(int((h-1.6)/1.15)):
        for i in range(n):
            wx=(i-(n-1)/2)*(w/n); z=2.25+fl*1.15; L=r.random()<.45; c.add(G_(box(.42,.05,.72,.01).at(wx,-d/2-.005,z)),'#ffd98a' if L else '#5a7a94',b,.15,emit=lum if L else 0); c.add(G_(box(.03,.07,.72,.004).at(wx,-d/2-.01,z)),'#fffaf0',b); c.add(G_(box(.42,.07,.03,.004).at(wx,-d/2-.01,z)),'#fffaf0',b); [c.add(G_(box(.20,.05,.76,.01).at(wx+s*.32,-d/2-.03,z)),vol,b,.7) for s in (1,-1)]; c.add(G_(box(.56,.14,.06,.01).at(wx,-d/2-.07,z-.41)),'#33403c',b,.5,.4)
            if (i+fl)%2: [c.add(G_(sph(.075,seg=7,ring=5).at(wx-.2+j*.1,-d/2-.1,z-.32)),['#ff5a7a','#ffd23e','#5fa03a'][j%3],b) for j in range(5)]
    c.add(G_(box(w*.88,.10,1.15,.03).at(0,-d/2-.02,.72)),ens_col,b,.4); [c.add(G_(box(w*.24,.06,.75,.02).at(ox*w*.28,-d/2-.07,.80)),'#ffd98a',b,.15,emit=lum) for ox in (-1,0,1)]
    if enseigne: c.add(G_(box(w*.88,.12,.26,.02).at(0,-d/2-.06,1.42)),ens_col,b,.4); c.add(G_(text(enseigne,.21,.03).at(0,-d/2-.14,1.42)),'#ffe9a8',b,.3,.3)
def berges(c,col,col2,h=.42,rough=.9,blocks=True,w=.38):
    r=rnd(1)
    for s in (1,-1):
        if blocks:
            x=-15.
            while x<15: l=.7+.5*r.random(); c.add(box(l*.96,w,.16,.04,1).at(x+l/2,s*(1.0+w/2-.06),.02),mix(col,col2,r.random()),b,rough); c.add(box(l*.96,w*.7,h,.03,1).at(x+l/2,s*(1.0+w/2-.05),-.26),mix(col,col2,.3+.7*r.random()),b,rough); x+=l
        else: c.add(box(30,w,.5,.05).at(0,s*(1.0+w/2-.06),-.17),col,b,rough)
def pont_pierre(c,x,col='#b9ab94',col2='#94866f'):
    r=rnd(int(x*10)+99)
    for i in range(9): y=-1.35+i*.3375; z=.10+.10*cos((y)/1.5*pi/2); [c.add(box(.60,.325,.14,.035,1).at(x-.93+j*.62,y,z-.04),mix(col,col2,r.random()),b,.9) for j in range(4)]
    for s in (1,-1): [c.add(box(.26,.42,.34+.10*cos((-1.3+i*.52)/1.5*pi/2),.05,1).at(x+s*1.36,-1.3+i*.52,.24),mix(col,col2,r.random()),b,.9) for i in range(6)]; [c.add(sph(.17,seg=10,ring=7).at(x+s*1.36,yy,.60),col,b,.9) for yy in (-1.45,1.45)]
def pont_bois(c,x,wo='#b07c46',rail=True,rope='#e9dcc0'):
    r=rnd(5)
    for i in range(11): y=-1.4+i*.28; c.add(box(2.5+.08*r.random(),.25,.09,.02,1).rot('z',r.uniform(-1.5,1.5)).at(x,y,.09),mix(wo,'#7a4f28',.6*r.random()),b,.9)
    [c.add(tube([(x+s*1.0,-1.5,-.02),(x+s*1.0,1.5,-.02)],.09,7),'#7a4f28',b) for s in (1,-1)]
    if rail:
        for s in (1,-1): [c.add(cyl(.07,.62,.015,8).at(x+s*1.28,y,.30),'#7a4f28',b) for y in (-1.4,0,1.4)]; c.add(tube([(x+s*1.28,-1.4,.54),(x+s*1.28,-.7,.44),(x+s*1.28,0,.54),(x+s*1.28,.7,.44),(x+s*1.28,1.4,.54)],.028,5,13),rope,b)
def tour_decor(c,f,xs=(-10.9,10.9)): pass

@arene
def marche(c):
    berges(c,'#b9ab94','#8d8069'); [pont_pierre(c,x) for x in (-5.5,5.5)]
    maison(c,-7.4,19.6,0,3.6,2.2,4.4,'#ecd3a0','#6a7688','#4a7a9a',1,'BOULANGERIE','#7a3a2a'); maison(c,-3.7,19.9,0,3.2,2.2,5.4,'#e0a88a','#7a5a5a','#3f7a5a',2,'FROMAGES','#2f5a7a'); maison(c,0,20,0,3.5,2.2,4.5,'#f0e4c8','#5d6b80','#a5463a',3,'LIBRAIRIE','#2f5a48'); maison(c,3.8,19.8,0,3.4,2.2,5.3,'#c9d3b8','#6a7688','#7a5aa0',4,'FLEURISTE','#6a3f7a'); maison(c,7.6,19.6,0,3.6,2.2,4.3,'#f0c890','#7a5a5a','#3a6a8a',5,'PHARMACIE','#2b7a4a')
    for s in (1,-1):
        etal(c,s*11.4,10.6,s*-90,['#d8322c','#2f7ab8'][s>0],('#d8322c','#f2a030','#7ac043')); etal(c,s*11.4,5.4,s*-90,['#3a9a5a','#e8a020'][s>0],('#6a3f94','#ffd23e','#e8607a')); etal(c,s*11.4,-6.2,s*-90,['#e8a020','#d8322c'][s>0],('#f2a030','#7ac043','#c23b2a')); etal(c,s*11.4,-11.6,s*-90,['#6a3f94','#3a9a5a'][s>0],('#ffd23e','#d8322c','#8a5ac0'))
        [arbre(c,s*11.6,y,3.4,['#5aa03e','#6fae3a','#4f9440'][i%3],1.15,'#a08a70',i+int(s*3)+9) for i,y in enumerate((14.6,2.6,-3.0,-16.2))]; [lampadaire(c,s*9.75,y) for y in (13.2,7.9,-8.8,-14.2)]
        [caisse(c,s*(10.0),y,s*80,.7,.5,.30,k) for y,k in ((3.7,'#f2a030'),(-4.4,'#7ac043'),(-9.4,'#d8322c'))]; [c.add(cyl(.30,.62,.06,12).at(s*10.1,y,.31),'#8a5a30',b) or c.add(torus(.31,.022,14,5).at(s*10.1,y,.45),'#4a5060',b,.4,.8) for y in (15.6,-15.4)]
    [(c.add(box(1.9,.42,.08,.02).at(x,-17.7,.46),'#a5713c',b),c.add(box(1.9,.08,.42,.02).at(x,-17.95,.78),'#a5713c',b),[c.add(box(.10,.42,.46,.02).at(x+o,-17.75,.23),'#2f3a36',b,.5,.5) for o in (-.75,.75)]) for x in (-6,6)]; arbre(c,-2.2,-18.4,3.0,'#6fae3a',1.0,'#a08a70',44); arbre(c,2.4,-18.6,3.2,'#5aa03e',1.1,'#a08a70',45)
    for i in range(6): p=c.bone(f'pig{i}',b,(0,0,0)); a=i*60; r_=1; x,y=[(-2,17.3),(1.4,17.5),(9.9,.9+1.2),(-9.9,-1.9),(3.2,-17.2),(-3.8,-17.3)][i]; c.add(sph(.10,.16,.11,9,7).at(x,y,.16),'#8d95a8',p); c.add(sph(.065,seg=8,ring=6).at(x,y-.13,.29),'#6a7a94',p); c.add(cone(.02,.07,5).rot('x',90).at(x,y-.22,.28),'#f0a030',p); c.bones[f'pig{i}']=(b,v3(x,y,.1))
    c.bake('idle',4.0,lambda u:{f'pig{i}':(34*max(0,sin(2*pi*(u*3+i*.23)))**4,0,40*sin(2*pi*u+i)) for i in range(6)}|{},True)

@arene
def cuisine(c):
    def biscuit(x): r=rnd(3); [c.add(box(2.6,.56,.13,.05,2).at(x,-1.2+i*.6,.07),mix('#d9a45a','#b87c36',r.random()),b,.9) for i in range(5)]; [c.add(cyl(.035,.02,.004,7).at(x-1+j*.5,-1.2+i*.6,.137),'#8a5a26',b) for i in range(5) for j in range(5)]; [c.add(sph(.13,.08,.06,8,5).at(x+s*1.32,-1.2+i*.6,.08),'#d9a45a',b) for s in (1,-1) for i in range(5)]
    [biscuit(x) for x in (-5.5,5.5)]
    for s in (1,-1): c.add(tube([(-15+i*.6,s*(1.10+.07*sin(i*1.7)),.03) for i in range(51)],[.11]*51,8,100),'#7a4526',b,.12)
    # cafetière italienne
    x,y=-10.2,18.6; c.add(loft([(0,1.15,1.15),(1.5,.85,.85),(1.6,.9,.9)],8,1),'#c4ccd8',b,.2,.95); c.parts[-1][0].V[:]+=[x,y,0]; c.add(loft([(1.6,.85,.85),(3.1,1.15,1.15),(3.2,1.1,1.1)],8,1).at(x,y,0),'#c4ccd8',b,.2,.95); c.add(cone(1.1,.5,8).at(x,y,3.4),'#c4ccd8',b,.2,.95); c.add(sph(.2,seg=10,ring=7).at(x,y,3.8),'#22222a',b,.3); c.add(tube([(x+1.0,y,3.0),(x+1.8,y,3.0),(x+1.75,y,1.9),(x+1.55,y,1.6)],[.16,.2,.18,.13],8,10),'#22222a',b,.35)
    # confiture
    x,y=9.9,18.3; c.add(lathe([(.001,0),(1.1,0),(1.25,.2),(1.25,1.8),(1.0,2.1),(1.0,2.2),(.001,2.2)],24).at(x,y,0),'#b8143a',b,.08,emit=.08); c.add(lathe([(1.12,2.15),(1.15,2.2),(1.12,2.6),(.9,2.68),(.001,2.68)],24).at(x,y,0),'#ffffff',b,.8,colf=lambda px,py,pz:'#d8322c' if (int((px+20)/.28)+int((py+40)/.28))%2 else '#fff6e6'); c.add(box(1.7,.05,1.0,.03).at(x,y-1.24,1.05),'#fff6e6',b); c.add(text('FRAISE',.40,.03).at(x,y-1.28,1.18),'#b8143a',b); c.add(text('de Mamie',.22,.03).at(x,y-1.28,.82),'#5a3420',b)
    # tasses, sucres, bouteille
    def tasse(x,y,k,s=2.4,liq='#4a2412'): [c.add(g.sc(s).at(x,y,0),cc,b,.18) for g,cc in ((lathe([(.001,.02),(.18,.02),(.30,.10),(.36,.36),(.35,.40),(.32,.38),(.27,.14),(.001,.10)],24),k),(cyl(.325,.02,.004,24).at(0,0,.33),liq),(torus(.12,.035,14,6,-100,100).rot('x',90).at(.36,0,.23),k),(lathe([(.001,0),(.40,.0),(.52,.05),(.50,.06),(.001,.025)],26),k))]
    tasse(-5.2,19.0,'#7ac0d8'); tasse(12.2,3.2,'#ffc22e',2.2,'#e9d0a0'); tasse(-12.0,-9.5,'#ff8fa0',2.3)
    x,y=2.6,19.4; c.add(lathe([(.001,0),(.75,0),(.8,.1),(.8,2.4),(.62,2.9),(.3,3.3),(.27,4.1),(.32,4.15),(.32,4.35),(.001,4.35)],22).at(x,y,0),'#2f6a3a',b,.08); c.add(lathe([(.81,.7),(.815,.72),(.815,2.0),(.81,2.02)],22).at(x,y,0),'#f4e6c8',b); c.add(text('GRENADINE',.24,.03).at(x,y-.84,1.5),'#b8143a',b); 
    [c.add(box(.62,.62,.62,.08,2).rot('z',a).at(x,y,z),'#fffdf6',b,.85) for x,y,z,a in ((-1.4,18.4,.31,10),(-.6,18.7,.31,34),(-1.0,18.5,.92,20),(11.0,-3.2,.31,12),(11.8,-3.6,.31,50),(11.3,-3.3,.92,30),(-11.2,6.4,.31,15))]
    # couverts géants, baguette, fromage, tomates, salière
    def fourch(x,y,rz,s=1): G_=lambda g:g.rot('z',rz).at(x,y,.14); c.add(G_(tube([(0,-3.0,0),(0,-1.5,.03),(0,0,.05),(0,.6,.0)],[.20,.13,.10,.30],8,14,flat=.4)),'#c4ccd8',b,.15,.95); [c.add(G_(tube([(o,.6,.0),(o*1.05,1.2,-.02),(o,2.0,.12)],[.09,.07,.04],6,7)),'#c4ccd8',b,.15,.95) for o in (-.27,-.09,.09,.27)]
    def cuil(x,y,rz): G_=lambda g:g.rot('z',rz).at(x,y,.14); c.add(G_(tube([(0,-3.0,0),(0,-1.5,.03),(0,.2,.05)],[.20,.13,.12],8,12,flat=.4)),'#c4ccd8',b,.15,.95); c.add(G_(sph(.52,.78,.14,18,10).at(0,.9,.03)),'#c4ccd8',b,.12,.95)
    fourch(-10.6,10.5,4); cuil(10.7,10.4,-4); fourch(10.8,-10.5,176); cuil(-10.5,-4.0,178)
    c.add(tube([(-13,3.4,.45),(-11.4,3.0,.5),(-10.2,2.6,.45)],[.3,.5,.3],14,12).at(-.4,.4,0),'#d98a3a',b,.75,col2='#a55a1c'); c.add(extr([(0,0),(3.2,0),(0,1.5)],1.3,.06,2).rot('x',0).rot('z',100).at(12.4,6.0,.05),'#ffd24a',b,.5); [c.add(sph(r_,seg=9,ring=7).at(x,y,z),'#e0a830',b,.6) for x,y,z,r_ in ((11.8,7.0,.5,.2),(11.75,6.6,.9,.14),(11.72,7.7,.35,.16))]
    [(c.add(sph(.62,.62,.52,16,11).at(x,y,.5),'#e0342a',b,.12),[c.add(tube([(x,y,1.0),(x+.3*cos(a),y+.3*sin(a),1.03)],[.05,.01],5),'#4f9a3a',b) for a in np.linspace(0,2*pi,6)[:-1]]) for x,y in ((-11.8,-15.0),(-10.9,-16.2),(11.6,-16.0),(-11.6,14.6))]
    x,y=11.6,14.4; c.add(lathe([(.001,0),(.62,0),(.66,.1),(.5,1.3),(.001,1.3)],16).at(x,y,0),'#eaf4fa',b,.08); c.add(lathe([(.52,1.28),(.54,1.35),(.45,1.75),(.2,1.9),(.001,1.9)],16).at(x,y,0),'#c4ccd8',b,.2,.95); c.add(text('SEL',.34,.03).at(x,y-.60,.7),'#3a6a9a',b)
    [(c.add(sph(.5,.5,.62,14,10).at(x,y,.62),'#e9c9a0',b,.5),c.add(lathe([(.001,0),(.32,0),(.42,.35),(.45,.5),(.40,.5)],16).at(x,y,0),'#7ac0d8',b,.3)) for x,y in ((-6.6,-18.6),(6.8,-18.5))]; c.add(cyl(1.9,.12,.04,34).at(0,-19.6,.06),'#fffaf0',b,.15); c.add(torus(1.75,.05,34,6).at(0,-19.6,.12),'#4a90c8',b,.2)
    va=[c.bone(f'vap{i}',b,(0,0,0)) for i in range(3)]; [c.add(sph(.22,seg=8,ring=6).at(x,y,1.5),'#ffffff',va[i],.9,emit=.1) for i,(x,y) in enumerate(((-5.2,19.0),(12.2,3.2),(-12.0,-9.5)))]
    c.bake('idle',3.0,lambda u:{f'vap{i}_p':(.1*sin(2*pi*u+i),0,.25*sin(2*pi*(u+i/3))) for i in range(3)},True)

def cheminee(c,x,y,h=1.6,n=3,s=1): c.add(box(.55+.42*n,.75,h,.04).at(x,y,h/2),'#a5583c',b,.9); r=rnd(int(x*7+y*3+400)); [c.add(box(.22,.03,.09,.006,1).at(x+r.uniform(-.2-.18*n,.2+.18*n),y-.385,r.uniform(.1,h-.1)),mix('#a5583c',['#7a3a28','#c97a54'][i%2],.7),b,.9) for i in range(10)]; c.add(box(.65+.42*n,.85,.12,.03).at(x,y,h),'#c9b79c',b); [c.add(lathe([(.12,0),(.15,.05),(.11,.12),(.13,.42),(.11,.42)],10).at(x+(i-(n-1)/2)*.42,y,h+.05),'#c97a4a',b) for i in range(n)]
@arene
def toits(c):
    for s in (1,-1): c.add(box(30,.30,.16,.04).at(0,s*1.14,.02),'#8a98ac',b,.4,.7); c.add(box(30,.10,1.6,.02).at(0,s*1.04,-.8),'#c9b79c',b); [c.add(box(.5,.06,.7,.01).at(-14+i*1.4,s*1.0,-.85),'#ffcf70' if (i*7+int(s))%3 else '#2a3550',b,.2,emit=.7 if (i*7+int(s))%3 else 0) for i in range(21)]
    for x in (-5.5,5.5): pont_bois(c,x,'#a57c50',True,'#d8322c')
    for s in (1,-1):
        cheminee(c,s*11.0,12.8,2.0,4); cheminee(c,s*11.6,4.2,1.5,3); cheminee(c,s*11.0,-8.6,1.8,4); cheminee(c,s*11.8,-15.6,1.4,2)
        for y in (8.6,-4.2,-12.6): c.add(box(1.5,1.7,.20,.03).at(s*11.1,y,.16),'#6d7a90',b,.4,.7); c.add(box(1.25,1.45,.10,.02).rot('y',s*-10).at(s*11.1,y,.32),'#ffdf90',b,.12,emit=.55); c.add(box(.05,1.45,.12,.01).rot('y',s*-10).at(s*11.1,y,.33),'#4a5670',b); c.add(box(1.25,.05,.12,.01).rot('y',s*-10).at(s*11.1,y,.33),'#4a5670',b)
        for y,h in ((15.8,2.4),(1.9,2.0),(-1.9,1.8)): c.add(tube([(s*10.6,y,0),(s*10.6,y,h)],.03,5),'#4a5670',b,.4,.8); [c.add(tube([(s*10.6-.5+.1*i,y,h-.18*i),(s*10.6+.5-.1*i,y,h-.18*i)],.016,4),'#4a5670',b,.4,.8) for i in range(4)]
    # maisons du fond, lune, tour Eiffel au loin
    maison(c,-8.6,20.2,0,4.0,2.2,2.9,'#6a7898','#3f4a66','#4a5a80',21,None,'#3a4460',.8); maison(c,8.6,20.4,0,4.2,2.2,3.0,'#74809c','#3f4a66','#4a5a80',22,None,'#3a4460',.8); maison(c,4.2,20.8,0,3.4,2.0,2.9,'#5f6c8c','#465274','#4a5a80',23,None,'#3a4460',.8)
    m=c.bone('lune',b,(-2.6,21.6,6.4)); c.add(sph(1.25,seg=24,ring=16).at(-2.6,21.8,5.2),'#fff3c8',m,.6,emit=.75); [c.add(sph(r_,r_*.4,r_,8,6).at(-2.6+dx,20.62+.1*(dx*dx+dz*dz),5.2+dz),'#f0dda0',m,.7,emit=.5) for dx,dz,r_ in ((-.4,.3,.24),(.35,-.2,.18),(.1,.6,.12),(-.2,-.5,.15))]
    e=persos5.eiffel(); [c.add(G(g.V*1.5+[-1.0,20.6,0],g.F),'#caa46a',b,.5,.3,emit=.18) for g,_,_,_,_ in e.parts[5:120] if len(g.V)<400]
    # chats, linge
    def chat(x,y,rz,k,i): G_=lambda g:g.rot('z',rz).at(x,y,0); t=c.bone(f'chat{i}',b,(x,y,.2)); c.add(G_(loft([(0,.17,.2,0,.02),(.25,.15,.17),(.42,.09,.1,0,-.05)],12,3)),k,b,.9); c.add(G_(sph(.14,.13,.12,12,8).at(0,-.10,.52)),k,b,.9); [c.add(G_(cone(.05,.11,5).at(s*.08,-.09,.66)),k,b) for s in (1,-1)]; [c.add(G_(sph(.028,seg=7,ring=5).at(s*.055,-.215,.55)),'#d8ff5a',b,.1,emit=.9) for s in (1,-1)]; c.add(G_(tube([(0,.18,.05),(.15,.34,.08),(.2,.36,.3),(.12,.33,.5)],[.045,.04,.03],7,10)),k,t,.9)
    chat(10.2,10.6,-60,'#17171f',0); chat(-10.0,-6.0,70,'#c9843a',1); chat(-4.6,17.6,10,'#e9e4dc',2); chat(6.2,-17.5,190,'#17171f',3)
    for y0 in (17.4,-18.2):
        c.add(tube([(-3.2,y0,1.7),(0,y0,1.45),(3.2,y0,1.7)],.014,4,12),'#e9dcc0',b); [c.add(tube([(x,y0,0),(x,y0,1.75)],.04,6),'#4a5670',b) for x in (-3.2,3.2)]
        for i in range(6): x=-2.3+i*.9; j=c.jiggle(f'li{len(c.order)}',b,(x,y0,1.5),(0,.05,-.6),25,1.5,35); c.add(box(.55,.02,.62,.01).at(x,y0,1.16),['#ff8fa0','#fffaf0','#7ac0ff','#ffd76a','#fffaf0','#a8e0a0'][i],j)
    [lampadaire(c,x,17.0,1.6) for x in (-7.6,7.6)]; w=lambda u:{**{f'chat{i}':(0,0,28*sin(2*pi*u+i)) for i in range(4)},**{n:(16*sin(2*pi*u+i*.5)+8*sin(4*pi*u+i),0,0) for i,n in enumerate(c.jig)}}; c.bake('idle',3.0,w,True)

@arene
def plage(c):
    for x in (-5.5,5.5): pont_bois(c,x,'#d9b27c',True,'#fffaf0')
    for s in (1,-1): c.add(tube([(-15+i*.75,s*(1.12+.10*sin(i*1.3)),.0) for i in range(41)],[.14]*41,7,90),'#e8cf9a',b,.95)
    def parasol(x,y,k,rz=0,sv=True): 
        t=lambda g:g.rot('y',9).rot('z',rz).at(x,y,0); c.add(t(tube([(0,0,0),(0,0,2.0)],.035,7)),'#fffaf0',b)
        for i in range(10): a0=2*pi*i/10; rg=[np.array([(r*cos(a0+2*pi/10*j/3),r*sin(a0+2*pi/10*j/3),z-(.05*sin(pi*j/3) if r>1.1 else 0)) for j in range(4)]) for r,z in ((1.22,1.62),(1.18,1.72),(.75,1.98),(.02,2.10))]; g=grid(rg,False,False); c.add(t(g),k if i%2 else '#fffaf0',b); c.add(t(G(g.V-[0,0,.012],[f[::-1] for f in g.F])),mix(k if i%2 else '#fffaf0','#000000',.2),b)
        if sv: c.add(box(.8,1.7,.03,.01).rot('z',rz+20).at(x+.7,y-.9,.03),mix(k,'#ffffff',.3),b,.95); [c.add(box(.8,.12,.034,.01).at(0,o,0).rot('z',rz+20).at(x+.7,y-.9,.03),'#fffaf0',b) for o in (-.6,-.2,.2,.6)]
    def palmier(x,y,h=3.6,sd=0): 
        c.add(tube([(x,y,0),(x+.25,y,h*.4),(x+.2,y,h*.75),(x-.1,y,h)],[.2,.15,.12,.11],9,16),'#b08a5a',b,.95); [c.add(torus(.15,.022,10,4).at(x+.22*sin(z/h*2.4),y,z),'#8a6a40',b) for z in np.linspace(.3,h-.2,9)]; j=c.jiggle(f'pal{len(c.order)}',b,(x-.1,y,h),(0,0,.6),20,1.6,8)
        for i in range(9): a=i*2*pi/9+sd; P=[(0,0,0),(.6*cos(a),.6*sin(a),.28),(1.25*cos(a),1.25*sin(a),.12),(1.7*cos(a),1.7*sin(a),-.42)]; c.add(tube([v3(*p)+[x-.1,y,h] for p in P],[.05,.2,.18,.01],6,10,flat=.18),mix('#4faa3e','#b8d850',.25*(i%2)),j,.8)
        [c.add(sph(.13,seg=8,ring=6).at(x-.1+.15*cos(a),y+.15*sin(a),h-.1),'#8a5a30',b) for a in (0,2,4)]
    def tente(x,y,rz,k): G_=lambda g:g.rot('z',rz).at(x,y,0); 
    def tente(x,y,rz,k):
        G_=lambda g:g.rot('z',rz).at(x,y,0); c.add(G_(extr([(-1.1,0),(1.1,0),(.55,1.1),(0,1.5),(-.55,1.1)],2.2,.05,2)),k,b,.8); c.add(G_(extr([(-.55,0),(.55,0),(0,1.15)],.02,.0).at(0,-1.115,0)),'#2a3040',b); [c.add(G_(tube([(s*.75,-1.1,1.0) if False else (s*.7,o,.95),(s*1.9,o*1.3,.0)],.012,4)),'#fffaf0',b) for s in (1,-1) for o in (-1.0,1.0)]; c.add(G_(box(2.3,.12,.10,.02).at(0,-1.12,.03)),'#fffaf0',b)
    def caravane(x,y,rz):
        G_=lambda g:g.rot('z',rz).at(x,y,0); P=[(-1.9,.45),(1.9,.45),(2.05,1.1),(1.85,2.1),(1.5,2.35),(-1.5,2.35),(-1.95,2.0),(-2.05,1.1)]; c.add(G_(extr(P,1.8,.10,3)),'#fff6e6',b,.35); c.add(G_(box(4.12,1.86,.30,.05).at(0,0,1.02)),'#3ab0c8',b,.35); [c.add(G_(box(.85,.05,.55,.04).at(o,-.92,1.60)),'#8fd8f0',b,.08) for o in (-1.05,.0)]; c.add(G_(box(.62,.05,1.45,.04).at(1.15,-.92,1.25)),'#ffc22e',b,.4); c.add(G_(torus(.30,.11,16,7).rot('x',90).at(0,-.80,.32)),'#22222a',b); c.add(G_(cyl(.16,.05,.01,12).rot('x',90).at(0,-.90,.32)),'#cfd6e0',b,.3,.9)
        for i in range(8): rg=[np.array([(-1.6+3.0/8*(i+j/2),yy,zz) for j in range(3)]) for yy,zz in ((-2.0,1.75),(-.95,2.15))]; g=grid(rg,False,False); c.add(G_(g),'#ff6a5a' if i%2 else '#fffaf0',b); c.add(G_(G(g.V-[0,0,.01],[f[::-1] for f in g.F])),'#c95a4a' if i%2 else '#d9d2c4',b)
        [c.add(G_(tube([(o,-1.98,0),(o,-1.98,1.74)],.025,5)),'#cfd6e0',b,.3,.9) for o in (-1.55,1.35)]; [c.add(G_(sph(.06,seg=7,ring=5).at(-1.5+i*.36,-2.0,1.66)),['#ffd23e','#ff6a5a','#7ad0ff'][i%3],b,.2,emit=.7) for i in range(9)]
    caravane(-6.6,19.0,8); caravane(5.4,19.4,-6); parasol(0,18.6,'#ff6a5a',30); palmier(-10.6,17.0,3.8); palmier(10.4,17.2,4.2,1); tente(11.6,10.8,-70,'#ff8f3a'); tente(-11.8,9.6,70,'#4a9ad8'); tente(11.8,-10.6,-110,'#6cbf4a'); tente(-11.6,-12.0,100,'#e8508a')
    for s in (1,-1): parasol(s*11.2,5.2,['#2f9ad8','#ffb02e'][s>0],s*40); parasol(s*11.0,-5.4,['#e8508a','#3ab08a'][s>0],s*-60); palmier(s*11.6,2.0,3.4,s); palmier(s*11.8,-16.0,3.6,s+.5)
    def chateau(x,y,s=1): [c.add(lathe([(.001,0),(r,0),(r*.8,h),(r*.92,h+.02),(r*.92,h+.12),(.001,h+.12)],12).sc(s).at(x+dx*s,y+dy*s,0),'#e0bf80',b,.98) for dx,dy,r,h in ((0,0,.42,.75),(-.6,-.1,.28,.5),(.6,-.1,.28,.5),(0,-.6,.25,.3),(-.45,.45,.24,.45),(.45,.45,.24,.45))]; c.add(tube([(x,y,.8*s),(x,y,1.4*s)],.014,4),'#fffaf0',b); j=c.jiggle(f'fa{len(c.order)}',b,(x,y,1.3*s),(.3,0,0),30,2,40); c.add(extr([(0,-.09),(.32,0),(0,.09)],.015,.002).at(x,y,1.3*s),'#d8322c',j)
    chateau(-10.6,-9.0,1.2); chateau(10.7,13.8,1.1); chateau(-2.8,-18.0,1.2)
    [(c.add(sph(.32,seg=18,ring=12).at(x,y,.32),'#ffffff',b,.4,colf=lambda px,py,pz,x=x,y=y:['#ff6a5a','#fffaf0','#4a9ad8','#ffc22e'][int((math.atan2(py-y,px-x)+pi)/(pi/3))%4])) for x,y in ((10.0,7.6),(-10.2,-2.6),(3.4,17.2))]; [c.add(extr(star(.24,.10),.05,.012).rot('x',90).rot('z',a).at(x,y,.04),'#ff8f5a',b,.9) for x,y,a in ((9.9,-2.4,10),(-10,2.6,50),(-9.9,15.4,20),(3.6,-17.4,70))]; [c.add(sph(.6+.3*r_,.5+.2*r_,.4,10,7).at(x,y,.1),'#a8a094',b,.95) for x,y,r_ in ((13,0,1),(-13.2,.6,1.4),(12.4,-.9,.2))]
    bt=c.bone('bateau',b,(0,0,-.2)); G_=lambda g:g.at(0,0,-.25); c.add(G_(loft([(0,.6,.20),(.18,.75,.27),(.30,.82,.30),(.31,.7,.22),(.16,.6,.15)],18,2)),'#ff8f3a',bt,.5); c.add(G_(tube([(0,0,.1),(0,0,1.3)],.02,5)),'#8a5a30',bt); c.add(G_(extr([(.04,.35),(.60,.35),(.04,1.25)],.015,.002)),'#fffaf0',bt); c.add(G_(extr([(-.04,.35),(-.04,1.1),(-.42,.35)],.015,.002)),'#4a9ad8',bt)
    c.bake('idle',6.0,lambda u:{'bateau_p':(2.2*sin(2*pi*u),0,.05*sin(8*pi*u)),'bateau':(5*sin(6*pi*u),5*sin(4*pi*u),0),**{n:((3 if n[:2]=='pa' else 0)*sin(2*pi*u+i),(3 if n[:2]=='pa' else 0)*cos(4*pi*u+i),(26 if n[:2]=='fa' else 0)*sin(10*pi*u+i)) for i,n in enumerate(c.jig)}},True,fps=15)

@arene
def foire(c):
    berges(c,'#d8508a','#a8306a'); 
    for x in (-5.5,5.5):
        for i in range(11): c.add(box(2.5,.25,.09,.02,1).at(x,-1.4+i*.28,.09),['#fff3dc','#e0445a'][i%2],b,.6)
        for s in (1,-1): c.add(tube([(x+s*1.3,-1.45,.1),(x+s*1.3,-1.3,.65),(x+s*1.3,0,.85),(x+s*1.3,1.3,.65),(x+s*1.3,1.45,.1)],.05,7,16),'#ffc22e',b,.3,.6); [c.add(sph(.075,seg=8,ring=6).at(x+s*1.3,y,.76+.16*cos(y*1.1)),['#ff5a7a','#7ad0ff','#fff3b0'][i%3],b,.2,emit=.9) for i,y in enumerate(np.linspace(-1.2,1.2,7))]
    # grande roue
    X,Y,Z=-4.6,20.6,4.3; rr=3.5; w=c.bone('roue',b,(X,Y,Z)); [c.add(torus(r_,.06,40,6).rot('x',90).at(X,Y+o,Z),k,w,.35,.4) for r_,k in ((rr,'#e0445a'),(rr*.72,'#ffc22e')) for o in (-.35,.35)]; [c.add(tube([(X,Y+o,Z),(X+rr*cos(a),Y+o,Z+rr*sin(a))],.03,5),'#fff3dc',w) for a in np.linspace(0,2*pi,11)[:-1] for o in (-.35,.35)]; [c.add(sph(.09,seg=7,ring=5).at(X+rr*cos(a),Y-.42,Z+rr*sin(a)),['#fff3b0','#ff8fd0','#7ad0ff'][i%3],w,.2,emit=1) for i,a in enumerate(np.linspace(0,2*pi,31)[:-1])]
    [c.add(tube([(X+s*1.9,Y+o,0),(X,Y+o,Z)],[.14,.09],8),'#4a5aa0',b,.4,.4) for s in (1,-1) for o in (-.6,.6)]; c.add(cyl(.28,1.4,.05,16).rot('x',90).at(X,Y,Z),'#ffc22e',w,.3,.8); c.add(extr(star(.6,.27),.1,.02).at(X,Y-.72,Z),'#fff3b0',w,.3,emit=.7)
    na=[]
    for i in range(10): a=2*pi*i/10; p=v3(X+rr*cos(a),Y,Z+rr*sin(a)); n=c.bone(f'nac{i}','roue',p); na.append(n); k=['#ff5a7a','#4a9ad8','#ffc22e','#6cbf4a','#a86ad8'][i%5]; c.add(lathe([(.001,-.72),(.26,-.72),(.40,-.55),(.42,-.32),(.38,-.32),(.36,-.5),(.001,-.55)],14).at(p),k,n,.4); c.add(lathe([(.46,-.02),(.44,.04),(.2,.16),(.001,.18)],14).at(p),k,n,.4); [c.add(tube([p+v3(sx*.3,sy*.25,-.35),p+v3(sx*.3,sy*.25,.0)],.016,4),'#fff3dc',n) for sx in (1,-1) for sy in (1,-1)]
    # manège
    X2,Y2=5.0,20.0; m=c.bone('manege',b,(X2,Y2,0)); c.add(cyl(2.3,.22,.05,32).at(X2,Y2,.11),'#e0445a',b); c.add(cyl(2.15,.08,.02,32).at(X2,Y2,.26),'#fff3dc',m); c.add(cyl(.42,2.4,.04,16).at(X2,Y2,1.4),'#fff3dc',m); [c.add(tube([(X2+.43*cos(a+z*1.2),Y2+.43*sin(a+z*1.2),.3+z) for z in np.linspace(0,2.2,12)],.05,5),'#e8b93a',m,.3,.8) for a in (0,pi/2,pi,3*pi/2)]
    for k in range(16): a0=2*pi*k/16; rg=[np.array([(X2+r*cos(a0+2*pi/16*j/2),Y2+r*sin(a0+2*pi/16*j/2),z) for j in range(3)]) for r,z in ((2.45,2.35),(2.5,2.65),(1.3,3.35),(.02,3.8))]; c.add(grid(rg,False,False),'#4a5aa0' if k%2 else '#fff3dc',m,.6); c.add(sph(.08,seg=7,ring=5).at(X2+2.5*cos(a0),Y2+2.5*sin(a0),2.5),'#fff3b0',m,.2,emit=1)
    c.add(sph(.16,seg=9,ring=7).at(X2,Y2,3.9),'#e8b93a',m,.2,.9); ch=[]
    for i in range(6):
        a=2*pi*i/6; hx,hy=X2+1.6*cos(a),Y2+1.6*sin(a); h=c.bone(f'che{i}','manege',(hx,hy,1.0)); ch.append(h); G_=lambda g:g.rot('z',math.degrees(a)+180).at(hx,hy,1.0); c.add(tube([(hx,hy,.3),(hx,hy,2.4)],.03,6),'#e8b93a',m,.2,.95); k=['#fffaf0','#c98a5a','#8a8a9a'][i%3]; c.add(G_(tube([(0,.38,0),(0,0,-.03),(0,-.30,.05),(0,-.42,.32)],[.15,.19,.17,.10],10,9)),k,h,.35); c.add(G_(tube([(0,-.40,.36),(0,-.62,.22)],[.11,.06],8)),k,h,.35); c.add(G_(tube([(0,-.28,.42),(0,-.22,.22),(0,-.12,.12)],[.05,.07,.03],6)),'#7a3a2a',h); c.add(G_(box(.34,.28,.08,.03).at(0,0,.17)),['#e0445a','#4a9ad8','#ffc22e'][i%3],h); [c.add(G_(tube([(sx*.09,sy*.27,-.1),(sx*.10,sy*.27-.12,-.32),(sx*.10,sy*.27-.02,-.52)],[.055,.04,.03],6)),k,h,.35) for sx in (1,-1) for sy in (1,-1)]
    # baraques et guirlandes
    for s in (1,-1): etal(c,s*11.6,9.6,s*-90,['#4a9ad8','#ff8f3a'][s>0],('#ff8fd0','#ffd23e','#7ad0ff'),3.6); etal(c,s*11.6,-9.0,s*-90,['#a86ad8','#e0445a'][s>0],('#ff5a5a','#fffaf0','#ffb02e'),3.6)
    for s in (1,-1):
        ys=(16.2,12.4,6.6,2.4,-2.4,-6.0,-12.4,-16.2); [c.add(lathe([(.16,0),(.18,.1),(.07,.2),(.06,2.9),(.10,2.95),(.001,3.05)],8).at(s*9.9,y,0),['#fff3dc','#e0445a'][i%2],b) for i,y in enumerate(ys)]
        for y0,y1 in zip(ys,ys[1:]): 
            P=[(s*9.9,y0+(y1-y0)*t,2.9-1.0*sin(pi*t)*(abs(y1-y0)/6)) for t in np.linspace(0,1,10)]; c.add(tube(P,.014,4),'#2a2440',b); [c.add(sph(.075,seg=7,ring=5).at(p[0],p[1],p[2]-.08),['#fff3b0','#ff8fa8','#8fe0ff','#b8f08a'][j%4],b,.2,emit=1) for j,p in enumerate(P[1:-1])]
    bl_=[]; 
    for i in range(12): x,y=[(10.8,4.6),(-10.8,4.6),(10.9,-14.6),(-10.9,-14.6)][i//3]; j=c.jiggle(f'bal{i}',b,(x,y,.3),(.0,.0,1.6),14,1.2,14); dx,dy,dz=[(-.3,0,0),(.3,.1,.1),(0,-.2,.45)][i%3]; k=['#ff5a7a','#ffd23e','#5ab8ff','#8ad84a'][(i*5)%4]; c.add(sph(.30,.30,.36,14,10).at(x+dx,y+dy,1.95+dz),k,j,.12); c.add(tube([(x+dx,y+dy,1.6+dz),(x,y,.35)],.008,4),'#fffaf0',j)
    [(c.add(lathe([(.001,0),(.35,0),(.55,.12),(.5,.2),(.001,.2)],14).at(x,-18.4,.0),'#4a5aa0',b),c.add(sph(.5,seg=16,ring=11).at(x,-18.4,.65),'#ff8fd0',b,.95,noise=.06)) for x in (-6,6)]; etal(c,0,-19.0,180,'#ffc22e',('#ff8fd0','#fffaf0','#ff8fd0'),4.0)
    c.bake('idle',12.0,lambda u:{'roue':(0,360*u,0),**{n:(0,-360*u+4*sin(8*pi*u+i),0) for i,n in enumerate(na)},'manege':(0,0,720*u),**{h:(0,0,0) for h in ch},**{h+'_p':(0,0,.22*sin(16*pi*u+i*pi*.66)) for i,h in enumerate(ch)},**{f'bal{i}':(6*sin(6*pi*u+i),6*cos(4*pi*u+i),0) for i in range(12)}},True,fps=12)

@arene
def ski(c):
    r=rnd(8)
    for s in (1,-1): [c.add(sph(.55+.35*r.random(),.36,.22+.12*r.random(),10,7).at(x,s*(1.22+.1*r.random()),-.02),'#f4f9ff',b,.9,grad=.2) for x in np.arange(-15,15.1,.72)]; c.add(box(30,.3,.6,.05).at(0,s*1.2,-.33),'#a8d0ea',b,.2)
    for x in (-5.5,5.5):
        for i in range(8): c.add(tube([(x-1.3,-1.36+i*.39,.06),(x+1.3,-1.36+i*.39,.06)],.19,9),mix('#8a5a34','#a8764a',r.random()),b,.95); [c.add(cyl(.15,.02,.004,10).rot('y',90).at(x+s*1.49,-1.36+i*.39,.06),'#e0b880',b) for s in (1,-1)]
        for s in (1,-1): c.add(tube([(x+s*1.35,-1.5,.0),(x+s*1.35,-1.5,.75)],.09,7),'#6a4426',b); c.add(tube([(x+s*1.35,1.5,.0),(x+s*1.35,1.5,.75)],.09,7),'#6a4426',b); c.add(tube([(x+s*1.35,-1.5,.62),(x+s*1.35,1.5,.62)],.06,7),'#8a5a34',b); c.add(tube([(x+s*1.35,-1.45,.70),(x+s*1.35,1.45,.70)],.05,6),'#f4f9ff',b)
    def chalet(x,y,rz,s=1.,k='#a8643a',nom=None):
        G_=lambda g:g.sc(s).rot('z',rz).at(x,y,0); c.add(G_(box(3.4,2.6,.6,.05).at(0,0,.3)),'#a8a29a',b); [c.add(G_(tube([(-1.72,o*1.28,.72+i*.24),(1.72,o*1.28,.72+i*.24)],.14,7)),mix(k,'#7a4526',r.random()*.6),b,.95) for i in range(6) for o in (1,-1)]; [c.add(G_(tube([(o*1.62,-1.36,.72+i*.24),(o*1.62,1.36,.72+i*.24)],.14,7)),mix(k,'#7a4526',r.random()*.6),b,.95) for i in range(6) for o in (1,-1)]; c.add(G_(box(3.3,2.5,1.5,.02).at(0,0,1.3)),mix(k,'#5a3420',.5),b); c.add(G_(extr([(-1.7,2.0),(1.7,2.0),(0,3.1)],2.5,.02)),k,b)
        for o in (1,-1): c.add(G_(box(2.45,3.3,.12,.03).rot('y',o*33).at(o*1.05,0,2.62)),'#6a4426',b); c.add(G_(box(2.5,3.36,.24,.10,3).rot('y',o*33).at(o*1.08,0,2.80)),'#f7fbff',b,.95,grad=.1)
        c.add(G_(box(.62,.06,1.25,.02).at(0,-1.44,.95)),'#c23b2a',b); [c.add(G_(box(.62,.06,.55,.02).at(o*.98,-1.44,1.25)),'#ffd98a',b,.2,emit=.6) for o in (1,-1)]; [c.add(G_(box(.18,.05,.6,.015).at(o*.98+q_*.42,-1.47,1.25)),'#c23b2a',b) for o in (1,-1) for q_ in (1,-1)]; c.add(G_(box(.5,.06,.42,.02).at(0,-1.30,2.45)),'#ffd98a',b,.2,emit=.6); c.add(G_(box(.42,.42,.9,.03).at(.9,.5,3.0)),'#a8a29a',b); c.add(G_(sph(.28,.28,.10,10,6).at(.9,.5,3.46)),'#f7fbff',b); [c.add(G_(tube([(-1.75+i*.35,-1.72,2.02),(-1.75+i*.35,-1.72,1.80-.08*(i%3))],[.035,.004],5)),'#dff2ff',b,.05) for i in range(0)]
        if nom: c.add(G_(box(1.9,.06,.34,.03).at(0,-1.50,1.86)),'#6a4426',b); c.add(G_(text(nom,.22,.03).at(0,-1.55,1.86)),'#fff3d0',b)
    chalet(-6.0,19.4,6,1.05,'#a8643a','LA RACLETTE'); chalet(2.2,19.8,-3,1.1,'#b5743f','VIN CHAUD'); chalet(8.6,19.4,-8,.95,'#9a5a34','ESF')
    for s in (1,-1): [sapin(c,s*x,y,h,True,i) for i,(x,y,h) in enumerate(((11.0,15.2,3.4),(12.4,12.0,4.2),(10.8,8.6,3.0),(12.0,4.6,3.8),(11.0,-3.2,3.2),(12.3,-6.8,4.0),(10.9,-10.6,3.0),(12.0,-14.2,3.7),(10.6,-17.6,3.2)))]
    sapin(c,-10.6,20.6,4.2); sapin(c,-1.6,21.2,4.6); sapin(c,5.6,21.4,4.4); sapin(c,-3.2,-18.8,2.6); sapin(c,3.4,-19.0,2.8)
    def bonh(x,y,rz,k): G_=lambda g:g.rot('z',rz).at(x,y,0); [c.add(G_(sph(q_,seg=14,ring=10).at(0,0,z)),'#fbfdff',b,.95) for q_,z in ((.55,.45),(.42,1.15),(.30,1.68))]; c.add(G_(cone(.06,.34,8).rot('x',90).at(0,-.44,1.68)),'#ff8a2a',b); [c.add(G_(sph(.035,seg=6,ring=5).at(o*.10,-.28,1.78)),'#17171c',b,.3) for o in (1,-1)]; [c.add(G_(sph(.04,seg=6,ring=5).at(0,-.42+.03*i,1.05+.17*i)),'#17171c',b,.3) for i in range(3)]; c.add(G_(torus(.28,.08,16,7).at(0,0,1.45)),k,b,.95); c.add(G_(tube([(.15,-.25,1.42),(.2,-.42,1.1)],.07,6,flat=.4)),k,b); c.add(G_(cyl(.32,.04,.01,16).at(0,0,1.92)),'#22222a',b); c.add(G_(cyl(.21,.34,.02,16).at(0,0,2.10)),'#22222a',b); [c.add(G_(tube([(o*.38,0,1.25),(o*.8,-.05,1.55)],[.03,.018],5)),'#6a4426',b) for o in (1,-1)]
    bonh(10.0,2.4,-60,'#d8322c'); bonh(-10.0,-7.0,70,'#2f7ab8'); bonh(-10.0,11.4,60,'#3a9a5a'); [c.add(box(.12,1.7,.05,.02).rot('x',82).rot('z',a).at(x,y,.8),k,b,.3) for x,y,a,k in ((10.0,12.4,5,'#ffc22e'),(10.25,12.4,-6,'#ffc22e'),(-10.0,6.2,8,'#e0445a'),(-10.25,6.2,-4,'#e0445a'))]
    # télécabine animée
    [(c.add(tube([(s*13.2,y,0),(s*13.2,y,5.2)],[.2,.14],9),'#6d7a90',b,.4,.6),c.add(box(2.6,.2,.2,.03).at(s*13.2,y,5.2),'#6d7a90',b,.4,.6)) for s in (1,) for y in (18.4,-18)]; [c.add(tube([(x,-22,5.25),(x,22,5.25)],.03,5),'#33363f',b) for x in (12.1,14.3)]; ca=[]
    for i in range(4): n=c.bone(f'cab{i}',b,(12.1,0,5.2)); ca.append(n); G_=lambda g:g.at(12.1,0,0); c.add(G_(tube([(0,0,5.3),(0,0,4.5)],.04,5)),'#33363f',n); c.add(G_(box(1.1,1.3,1.1,.2,3).at(0,0,3.9)),['#e0445a','#ffc22e','#4a9ad8','#6cbf4a'][i],n,.35); [c.add(G_(box(1.12,.9,.42,.05).at(0,0,4.05)),'#cfeaff',n,.06)]; c.add(G_(box(.8,1.32,.42,.05).at(0,0,4.05)),'#cfeaff',n,.06)
    c.bake('idle',14.0,lambda u:{**{f'cab{i}_p':(0,-21+42*((u+i/4)%1),0) for i in range(4)},**{f'cab{i}':(3*sin(16*pi*u+i),0,0) for i in range(4)}},True,fps=10)


# ------------------------------------------------------------------ murets, public et nouveaux lieux
def muret(c,k1,k2,cap=None,h=.52,rough=.8,seg=1.12,orn=None,okol='#ffc22e',metal=0,rond=False):
    """petit mur trapu tout autour du terrain, interrompu à la rivière"""
    r=rnd(3); X,Y=9.52,16.95; pts=[]
    def bloc(x,y,l,lon):
        k=mix(k1,k2,r.random()); hh=h*(.93+.12*r.random()); g=box(*( (.46,l*.965,hh) if lon else (l*.965,.46,hh)),.09,2)
        c.add(g.at(x,y,hh/2-.02),k,b,rough,metal,grad=.18)
        if cap: c.add(box(*((.58,l*.99,.13) if lon else (l*.99,.58,.13)),.045,1).at(x,y,hh+.03),mix(cap,k1,.12*r.random()),b,rough*.8,metal)
    for sx in (1,-1):
        for sy in (1,-1):
            n=round((Y-1.75)/seg); l=(Y-1.75)/n; [bloc(sx*X,sy*(1.75+l*(i+.5)),l,True) for i in range(n)]
    for sy in (1,-1): n=round(2*X/seg); l=2*X/n; [bloc(-X+l*(i+.5),sy*Y,l,False) for i in range(n)]
    for sx in (1,-1):
        for y in (Y,1.62,-1.62,-Y):
            c.add(box(.82,.82,h+.42,.12,2).at(sx*X,y,(h+.42)/2-.02),k1,b,rough,metal,grad=.15); c.add(box(.96,.96,.16,.06,1).at(sx*X,y,h+.44),cap or k2,b,rough*.8,metal)
            if orn: orn(sx*X,y,h+.52)
            else: c.add(sph(.27,seg=14,ring=10).at(sx*X,y,h+.72),okol,b,.25,.6)
def public(c,habits,peaux=('#f2c199','#d99a6c','#8a5a3c','#f7d3b0'),y0=17.75,xs=None,seed=4,extra=None):
    """des spectateurs qui sautillent derrière le mur du fond et le long des côtés"""
    r=rnd(seed); B=[c.bone(f'pub{i}',b,(0,0,0)) for i in range(4)]; P=[(x,y0,0) for x in np.arange(-8.7,8.8,.98)]+[(x,-y0,180) for x in np.arange(-8.7,8.8,1.02)]+[(s*10.25,y,s*-90) for s in (1,-1) for y in (xs or (9.2,8.3,6.9,-5.2,-7.4,-8.2,-10.4,-13.0))]
    for i,(x,y,rz) in enumerate(P):
        x+=r.uniform(-.12,.12); y+=r.uniform(-.08,.12); bn=B[(i*7+i//3)%4]; k=habits[int(r.integers(len(habits)))]; pe=peaux[int(r.integers(len(peaux)))]; sc_=.92+.2*r.random(); G_=lambda g:g.sc(sc_).rot('z',rz).at(x,y,0)
        c.add(G_(loft([(0,.24,.20),(.35,.27,.22),(.62,.20,.16),(.68,.10,.09)],10,2)),k,bn,.85); c.add(G_(sph(.23,.22,.24,11,8).at(0,0,.90)),pe,bn,.6); [c.add(G_(sph(.036,seg=6,ring=5).at(s*.085,-.205,.94)),'#1a1418',bn,.2) for s in (1,-1)]; c.add(G_(sph(.05,.03,.035,6,4).at(0,-.215,.82)),'#7a2a2a',bn)
        t=int(r.integers(5)); hc=['#3a2418','#c98a3a','#1c1a22','#8a4a22','#d8d4cc'][int(r.integers(5))]
        c.add(G_(sph(.245,.24,.17,10,6).at(0,.03,1.02)),hc,bn,.9)
        if t==0: c.add(G_(cyl(.27,.09,.03,12).at(.03,0,1.14)),'#2b3350',bn); c.add(G_(sph(.03,seg=5,ring=4).at(.03,0,1.21)),'#2b3350',bn)
        if t==1: c.add(G_(cone(.17,.38,9).at(0,0,1.28)),['#ff5a7a','#ffd23e','#4ac0ff'][i%3],bn,.6)
        up=r.random()<.55
        for s in (1,-1): c.add(G_(tube([(s*.21,0,.56),(s*.36,-.08,.72 if up else .45),(s*.40,-.12,.98 if up else .30)],[.075,.065,.06],6,6)),k,bn,.85); c.add(G_(sph(.075,seg=6,ring=5).at(s*.40,-.12,1.03 if up else .26)),pe,bn)
        if t==2 and up: c.add(G_(tube([(.40,-.12,1.0),(.42,-.12,1.62)],.018,4)),'#fffaf0',bn); c.add(G_(box(.42,.02,.28,.01).at(.63,-.12,1.48)),['#2f6ae0','#e0343a','#ffd23e'][i%3],bn)
    return lambda u,n=6:{f'pub{i}_p':(0,0,.17*abs(sin(pi*(n*u+i*.27)))) for i in range(4)}
HAB=('#e0445a','#3a8ae0','#ffc22e','#4ab85a','#a86ad8','#ff8f3a','#f4f0e8','#2ab8b0')
_bake=Char.bake

@arene
def volcan(c):
    r=rnd(12); ro,rc='#4a3444','#6b4a58'
    for s in (1,-1): [c.add(sph(.5+.3*r.random(),.34,.26+.14*r.random(),8,6).at(x,s*(1.24+.08*r.random()),-.04),mix(ro,rc,r.random()),b,.95) for x in np.arange(-15,15.1,.66)]; c.add(box(30,.12,.9,.02).at(0,s*1.10,-.4),'#ff7a1e',b,.8,emit=.7)
    for x in (-5.5,5.5):
        for i in range(6): c.add(box(2.6,.46,.24,.08,2).rot('z',r.uniform(-3,3)).at(x+r.uniform(-.06,.06),-1.25+i*.5,.06),mix('#7a5a68','#9a7480',r.random()),b,.9)
        for s in (1,-1): [c.add(sph(.2+.1*r.random(),seg=8,ring=6).at(x+s*1.35,y,.12),ro,b,.95) for y in (-1.3,-.4,.5,1.35)]
    # le volcan du fond
    X,Y=0,24.5; g=lathe([(7.4,0),(6.2,1.2),(4.6,3.0),(3.0,5.2),(2.1,6.8),(1.9,7.3),(1.5,7.2),(1.3,6.6),(.001,6.5)],40); g=g.fn(lambda x,y,z:(x*(1+.07*sin(7*math.atan2(y,x)+z)),y*(1+.07*sin(7*math.atan2(y,x)+z)),z)); c.add(g.at(X,Y,0),'#5a3c48',b,.95,noise=.10,colf=lambda x,y,z:'#7a5262' if z<2.4 else '#4d333f'); c.add(cyl(1.4,.1,.02,24).at(X,Y,6.75),'#ffb02e',b,.8,emit=1)
    for a,l in ((-1.75,1),(-1.35,.8),(-1.1,.55),(-2.1,.65)): P=[(X+q*cos(a+.12*sin(q*3)),Y+q*sin(a+.12*sin(q*3)),z+.10) for q,z in ((1.7,7.3),(2.1,6.8),(3.0,5.2),(4.6,3.0),(6.2,1.2))]; P=P[:max(3,int(5*l+.5))]; c.add(tube(P,[.30,.34,.30,.34,.20][:len(P)],8,14,flat=.5),'#ff8a1e',b,.8,emit=.9)
    fu=[c.bone(f'fum{i}',b,(X,Y,8)) for i in range(4)]; [c.add(sph(1.25-.15*i,1.25-.15*i,.95-.1*i,14,10).at(X+[-.7,.8,0,.3][i],Y,[8.0,8.2,9.2,10][i]),mix('#fff0ea','#ffd0b8',.2*i),fu[i],.95,noise=.12) for i in range(4)]
    # rochers, cristaux, geysers, marmites, dents
    for s in (1,-1):
        for i,(y,q_) in enumerate(((15.0,1.1),(11.4,.8),(4.6,1.2),(-3.2,.9),(-9.4,1.2),(-14.6,1.0))):
            g=sph(q_,q_*.8,q_*1.1,10,8); c.add(g.fn(lambda x,y_,z:(x*(1+.16*sin(z*5+i)),y_*(1+.12*sin(x*6)),z)).at(s*(11.6+.4*(i%2)),y,q_*.5),mix(ro,rc,r.random()),b,.95,noise=.08)
            for j in range(4): a=j*1.7+i; c.add(cone(.16+.06*(j%2),.9+.4*(j%3),5).rot('x',18*sin(a)).rot('y',18*cos(a)).at(s*(10.55)+.28*cos(a),y-1.35+.28*sin(a),.42),['#ff5a8a','#ffb02e','#a86aff'][i%3],b,.15,emit=.35)
        for y in (7.6,-6.3): c.add(lathe([(.8,0),(.55,.35),(.32,.8),(.26,.8),(.30,.4),(.001,.35)],14).at(s*11.0,y,0),rc,b,.95); c.add(sph(.28,.28,.12,10,6).at(s*11.0,y,.68),'#ffb02e',b,.8,emit=1)
    # un marchand de merguez sur la lave
    etal(c,-7.2,19.4,8,'#e0343a',('#a83a2a','#ffc22e','#7a2a1e'),3.2); c.add(box(2.6,.10,.5,.03).at(-7.2,18.5,2.55),'#ffc22e',b,.4); c.add(text('MERGUEZ',.34,.04).at(-7.2,18.42,2.55),'#7a1a12',b); c.add(box(1.7,.7,.7,.05).at(7.2,19.0,.35),'#2a2430',b,.4,.6); c.add(box(1.6,.6,.06,.01).at(7.2,19.0,.73),'#ff6a1e',b,.8,emit=.9); [c.add(tube([(6.6+.24*i,18.75,.84),(6.6+.24*i+.03,19.25,.84)],.06,7),'#a83a2a',b,.4) for i in range(6)]
    muret(c,'#6a4a5c','#8a6478','#a87a80',okol='#ff9a2e'); w=public(c,HAB)
    c.bake('idle',8.0,lambda u:{**w(u,16),**{f'fum{i}_p':(.6*sin(2*pi*u+i),0,2.6*abs(sin(2*pi*u+i*pi/4))) for i in range(4)}},True,fps=10)

@arene
def metro(c):
    r=rnd(6)
    for s in (1,-1): c.add(box(30,.34,.16,.03).at(0,s*1.22,.02),'#f4f0e4',b,.5); c.add(box(30,.12,.17,.01).at(0,s*1.34,.03),'#ffc814',b,.5); c.add(box(30,.08,.9,.01).at(0,s*1.08,-.45),'#8a8f9c',b,.8); [c.add(box(.9,.05,.34,.01).at(-14+i*2.0,s*1.03,-.35),'#e8ecf2' if i%3 else '#3a6ad0',b,.3) for i in range(15)]
    for x in (-5.5,5.5):
        [c.add(box(2.6,.29,.12,.02,1).at(x,-1.35+i*.3,.08),['#ffd23e','#2a2c36'][i%2],b,.5) for i in range(10)]
        for s in (1,-1): c.add(tube([(x+s*1.32,-1.5,.0),(x+s*1.32,-1.45,.72),(x+s*1.32,1.45,.72),(x+s*1.32,1.5,.0)],.07,8,14),'#d8dde6',b,.2,.95)
    # voûte carrelée du fond, nom de station, bouche de métro
    for sy in (1,):
        P=[(-13,0),(-12.6,2.6),(-10.6,4.6),(-7,5.7),(0,6.2),(7,5.7),(10.6,4.6),(12.6,2.6),(13,0)]; Y=21.2
        c.add(box(26,.4,3.6,.05).at(0,Y,1.8),'#f6f3ea',b,.18); [c.add(box(.84,.06,.34,.03,1).at(-12.4+i*.9+(.45 if j%2 else 0),Y-.22,.35+j*.4),mix('#ffffff','#e2e8ee',r.random()),b,.08) for i in range(28) for j in range(8)]
        c.add(box(26,.5,.22,.05).at(0,Y,3.7),'#2f8a5a',b,.3); c.add(box(26,.5,.16,.04).at(0,Y-.05,.10),'#2f8a5a',b,.3)
        c.add(box(7.4,.12,1.1,.05).at(0,Y-.32,2.35),'#1f4fc0',b,.3); c.add(box(7.7,.10,1.3,.05).at(0,Y-.28,2.35),'#fffdf4',b,.3); c.add(text('CHÂTELET',.78,.05).at(0,Y-.40,2.35),'#ffffff',b,.3,.0)
        for x,k,t1,t2 in ((-9.2,'#e0445a','FROMAGE','deux pour un'),(9.2,'#ffc22e','VACANCES','à Palavas')): c.add(box(3.4,.1,2.0,.04).at(x,Y-.32,2.2),'#8a6a2a',b,.3,.8); c.add(box(3.1,.1,1.75,.02).at(x,Y-.36,2.2),k,b,.4); c.add(text(t1,.44,.03).at(x,Y-.43,2.55),'#ffffff',b); c.add(text(t2,.28,.03).at(x,Y-.43,1.9),'#2a1a20',b)
    # rame à quai derrière
    # piliers verts, bancs, distributeurs, tourniquets, plans
    for s in (1,-1):
        for y in (14.4,5.0,-4.4,-13.8): c.add(lathe([(.34,0),(.36,.2),(.22,.4),(.17,2.6),(.30,2.9),(.42,3.1),(.001,3.15)],12).at(s*11.2,y,0),'#2f8a5a',b,.35,.4); c.add(torus(.24,.05,14,6).at(s*11.2,y,.5),'#ffc22e',b,.3,.8); c.add(sph(.26,seg=12,ring=9).at(s*11.2,y,3.4),'#fff3c0',b,.2,emit=.9)
        for y in (11.4,1.9+.9,-10.6): [c.add(g.rot('z',s*-90).at(s*11.4,y+o,0),k,b,.3) for o in (-.62,0,.62) for g,k in ((loft([(.42,.25,.25),(.5,.28,.27),(.56,.24,.23)],10,2),'#ff7a1e'),(box(.5,.09,.5,.05).at(0,.25,.78),'#ff7a1e'),(cyl(.05,.45,.01,6).at(0,0,.2),'#8a8f9c'))]
        for y,k in ((8.4,'#e0343a'),(-7.4,'#3a6ad0'),(-16.6,'#2ab87a')): G_=lambda g:g.rot('z',s*-90).at(s*11.5,y,0); c.add(G_(box(1.1,.8,2.1,.07,2).at(0,0,1.05)),k,b,.3); c.add(G_(box(.62,.05,1.1,.03).at(-.12,-.41,1.3)),'#cfeaff',b,.08,emit=.35); [c.add(G_(cyl(.06,.10,.01,7).at(-.32+.13*q_,-.44,.92+.34*z)),['#ffd23e','#ff5a7a','#4ab85a'][(q_+z)%3],b,.3) for q_ in range(4) for z in range(3)]; c.add(G_(box(.62,.05,.16,.02).at(-.12,-.42,.42)),'#1a1c24',b)
    for x in (-6.0,-3.0,3.0,6.0): c.add(box(.5,1.0,1.0,.10,2).at(x,-19.0,.5),'#d8dde6',b,.25,.8); [c.add(tube([(x+.25,-19.0,.75),(x+.25+.55*cos(a),-19.0,.75+.55*sin(a)*.6)],.035,6),'#ffc22e',b,.3,.8) for a in (-.5,1.6,3.7)]
    muret(c,'#f4f6f8','#dfe6ee','#2f8a5a',okol='#fff3c0',rough=.18); w=public(c,HAB,seed=9)
    # souris du métro et panneau qui tourne
    m=c.bone('souris',b,(10.2,0,0)); c.add(sph(.14,.24,.13,10,7).at(10.2,2.2,.13),'#8a8a98',m); [c.add(sph(.07,.03,.07,7,5).at(10.2+s*.08,2.02,.27),'#ffb0b8',m) for s in (1,-1)]; c.add(tube([(10.2,2.4,.1),(10.25,2.7,.08),(10.15,2.95,.12)],.018,5),'#ffb0b8',m)
    c.bake('idle',8.0,lambda u:{**w(u,16),'souris_p':(0,2.2*sin(2*pi*u),.03*abs(sin(40*pi*u)))},True,fps=10)

@arene
def versailles(c):
    r=rnd(2); ha='#3f8f42'; hb='#5aa84a'; st='#f3ead6'
    berges(c,'#fbf4e2','#e2d6ba',.42,.5,False,.42); 
    for x in (-5.5,5.5):
        [c.add(box(.62,.37,.14,.03,1).at(x-.93+j*.62,-1.3+i*.37,.10+.08*cos((-1.3+i*.37)/1.5*pi/2)),mix(st,'#e4d3b0',r.random()),b,.6) for i in range(8) for j in range(4)]
        for s in (1,-1): c.add(box(.26,3.0,.12,.04).at(x+s*1.36,0,.62),'#ffffff',b,.4); [c.add(lathe([(.05,0),(.09,.1),(.05,.22),(.08,.34),(.05,.42)],8).at(x+s*1.36,-1.3+i*.37,.16),'#ffffff',b,.4) for i in range(8)]; [c.add(lathe([(.001,0),(.13,0),(.09,.1),(.22,.28),(.24,.34),(.001,.34)],12).at(x+s*1.36,yy,.68),'#e8b93a',b,.2,.95) or c.add(sph(.2,seg=9,ring=7).at(x+s*1.36,yy,1.1),['#ff5a8a','#ff8fd0'][yy>0],b,.9,noise=.1) for yy in (-1.45,1.45)]
    # le château
    Y=22.6; c.add(box(21,2.4,3.5,.05).at(0,Y,1.75),'#f6dfae',b,.8); c.add(box(6.0,3.0,4.5,.05).at(0,Y-.3,2.25),'#fbe8bf',b,.8); c.add(box(21.3,2.6,.2,.04).at(0,Y,3.55),'#ffffff',b); c.add(box(6.3,3.2,.22,.04).at(0,Y-.3,4.55),'#ffffff',b); c.add(loft([(3.6,10.4,1.2),(4.5,10.0,.55)],8,4).at(0,Y,0),'#5a78a8',b,.5,.2); c.add(extr([(-3.1,4.65),(3.1,4.65),(0,6.1)],2.6,.05).at(0,Y-.3,0),'#fbe8bf',b); c.add(extr([(-2.4,4.82),(2.4,4.82),(0,5.9)],.1,.02).at(0,Y-1.65,0),'#5a78a8',b)
    c.add(sph(.42,.10,.42,16,10).at(0,Y-1.74,5.25),'#ffc22e',b,.2,.9); [c.add(extr([(-.05,.45),(.05,.45),(0,.78)],.05,.0).rot('y',a).at(0,Y-1.74,5.25),'#ffc22e',b,.2,.9) for a in range(0,360,30)]
    for i in range(16):
        x=-9.6+i*1.28
        if abs(x)<3: continue
        for z in (1.35,2.75): c.add(box(.62,.06,.98 if z<2 else .7,.02).at(x,Y-1.22,z),'#8fc8f0',b,.08); c.add(box(.76,.05,1.12 if z<2 else .84,.02).at(x,Y-1.20,z),'#ffffff',b); c.add(box(.04,.08,.9 if z<2 else .66,.005).at(x,Y-1.23,z),'#ffffff',b)
    for x in (-2.2,-1.1,0,1.1,2.2): c.add(box(.66,.06,1.5,.02).at(x,Y-1.82,1.5),'#8fc8f0',b,.08); c.add(extr([(-.33,0),(.33,0),(.2,.25),(0,.33),(-.2,.25)],.06,.0).at(x,Y-1.82,2.25),'#8fc8f0',b,.08); c.add(box(.5,.06,.8,.02).at(x,Y-1.82,3.6),'#8fc8f0',b,.08)
    [c.add(lathe([(.16,0),(.13,.2),(.11,2.6),(.17,2.8),(.001,2.8)],10).at(x,Y-1.95,.5),'#ffffff',b,.5) for x in (-2.75,-1.65,-.55,.55,1.65,2.75)]; [c.add(lathe([(.001,0),(.12,0),(.08,.12),(.2,.3),(.1,.5),(.001,.6)],10).at(-9.9+i*2.2,Y-1.1,3.65),'#e8b93a',b,.2,.95) for i in range(10) if abs(-9.9+i*2.2)>3.2]
    # topiaires, orangers, statues
    def topi(x,y,t,s=1.): 
        bn=c.jiggle(f'to{len(c.order)}',b,(x,y,.6),(0,0,.8),40,2,2) if len(c.order)<20 else b; c.add(cyl(.09,.5,.02,7).at(x,y,.2),'#7a5a3e',b)
        if t==0: [c.add(sph(q_*s,seg=14,ring=10).at(x,y,z*s),mix(ha,hb,r.random()),bn,.95,noise=.04) for q_,z in ((.62,.8),(.44,1.62),(.28,2.22))]
        elif t==1: c.add(cone(.66*s,2.7*s,14).at(x,y,1.65*s),mix(ha,hb,.4),bn,.95,noise=.05)
        else: [c.add(torus(.55*s*(1-.24*i),.20*s,16,8).at(x,y,(.6+.55*i)*s),mix(ha,hb,.3*i),bn,.95) for i in range(4)]; c.add(cone(.42*s,2.5*s,10).at(x,y,1.4*s),ha,bn,.95)
    def oranger(x,y): c.add(box(.9,.9,.8,.05).at(x,y,.4),'#ffffff',b,.6); [c.add(box(.12,.12,.95,.03).at(x+sx*.42,y+sy*.42,.47),'#3f8f5a',b) for sx in (1,-1) for sy in (1,-1)]; c.add(cyl(.08,1.0,.01,7).at(x,y,1.2),'#7a5a3e',b); c.add(sph(.72,seg=16,ring=11).at(x,y,2.0),ha,b,.95,noise=.06); [c.add(sph(.11,seg=7,ring=5).at(x+.68*cos(a)*cos(e),y+.68*sin(a)*cos(e),2.0+.68*sin(e)),'#ff8f1e',b,.4) for a,e in ((0,.2),(1,.6),(2.1,-.1),(3,.4),(4.2,.1),(5.1,.7),(5.7,-.3))]
    for s in (1,-1): [topi(s*x,y,t) for x,y,t in ((11.2,14.6,1),(11.4,8.0,2),(11.2,-4.4,0),(11.4,-9.6,1),(11.2,-15.4,2))]; [oranger(s*11.2,y) for y in (11.4,4.4,-7.0,-12.6)]
    for x in (-7.4,7.4): c.add(box(1.0,1.0,1.0,.06).at(x,19.6,.5),'#ffffff',b,.5); c.add(loft([(1.0,.42,.36),(1.7,.34,.26),(2.1,.46,.28),(2.3,.16,.14)],14,2).at(x,19.6,0),'#e8b93a',b,.2,.95); c.add(sph(.26,seg=12,ring=9).at(x,19.6,2.6),'#e8b93a',b,.2,.95); [c.add(sph(.17,seg=8,ring=6).at(x+.25*cos(a),19.65+.12*sin(a),2.72+.05*sin(3*a)),'#e8b93a',b,.2,.95) for a in np.linspace(0,2*pi,9)[:-1]]; c.add(tube([(x+.42,19.5,2.0),(x+.7,19.3,2.4),(x+.62,19.2,2.95)],[.12,.1,.08],8),'#e8b93a',b,.2,.95)
    muret(c,'#4a9a44','#63b14e',None,h=.66,rough=.95,orn=lambda x,y,z:(c.add(lathe([(.001,0),(.2,0),(.14,.12),(.34,.42),(.38,.5),(.001,.5)],14).at(x,y,z-.05),'#e8b93a',b,.2,.95),c.add(sph(.34,seg=12,ring=8).at(x,y,z+.62),'#ff6a9a',b,.95,noise=.12))); w=public(c,('#f4c8d8','#a8c8f0','#ffd98a','#c8a8e8','#fffaf0','#8fd8b0'),seed=5)
    # paon
    p=c.bone('paon',b,(9.0,18.6,0)); q=c.bone('roue2','paon',(9.0,18.7,.5)); c.add(sph(.22,.34,.24,12,9).at(9.0,18.5,.5),'#1f5ad8',p,.4); c.add(tube([(9.0,18.3,.6),(9.0,18.15,.95),(9.0,18.05,1.15)],[.12,.08,.09],8),'#1f5ad8',p,.4); c.add(cone(.04,.12,5).rot('x',90).at(9.0,17.92,1.15),'#ffc22e',p)
    for i in range(13): a=rad(-78+i*13); c.add(tube([(9.0,18.7,.5),(9.0+.7*sin(a),18.75,.5+.7*cos(a)),(9.0+1.25*sin(a),18.8,.5+1.25*cos(a))],[.03,.10,.15],6,7,flat=.3),'#2fa86a',q,.6); c.add(sph(.11,.04,.11,8,6).at(9.0+1.2*sin(a),18.72,.5+1.2*cos(a)),'#3a5ae0',q,.3); c.add(sph(.06,.05,.06,7,5).at(9.0+1.2*sin(a),18.69,.5+1.2*cos(a)),'#ffc22e',q,.3)
    c.bake('idle',8.0,lambda u:{**w(u,14),'paon':(0,0,14*sin(2*pi*u)),'roue2':(0,5*sin(14*pi*u),0),**{n:(2*sin(4*pi*u+i),2*cos(4*pi*u+i),0) for i,n in enumerate(c.jig)}},True,fps=10)

@arene
def lune(c):
    r=rnd(4); f1,f2='#ffd24a','#f0b52e'
    for s in (1,-1): c.add(tube([(-15+i*.6,s*(1.14+.09*sin(i*1.9)),.0) for i in range(51)],[.17]*51,8,100),'#ffdf6a',b,.5); c.add(box(30,.1,.9,.02).at(0,s*1.08,-.45),'#e09a1e',b,.6)
    for x in (-5.5,5.5):
        for i in range(5): c.add(extr([(-1.35,0),(1.35,0),(1.35,.16),(-1.35,.16)],.54,.05,2).rot('x',0).at(x,-1.2+i*.6,.02),mix('#fff0b0','#ffe07a',r.random()),b,.5); c.add(cyl(.12+.05*(i%2),.02,.004,12).at(x-.7+.35*i,-1.2+i*.6,.185),'#e09a1e',b)
        for s in (1,-1): c.add(tube([(x+s*1.36,-1.5,.05),(x+s*1.36,-1.4,.7),(x+s*1.36,1.4,.7),(x+s*1.36,1.5,.05)],.06,7,14),'#dfe6f2',b,.2,.9); [c.add(sph(.09,seg=8,ring=6).at(x+s*1.36,y,.72),['#ff5a7a','#5ad8ff'][i%2],b,.2,emit=.9) for i,y in enumerate((-1.2,-.4,.4,1.2))]
    # la Terre, fusée, drapeau, module
    t=c.bone('terre',b,(4.8,27,7.4)); c.add(sph(2.5,seg=36,ring=24).at(4.8,27,7.4),'#3a8ae8',t,.5,emit=.25,colf=lambda x,y,z:'#5ac05a' if sin(1.7*(x-4.8)+1)*cos(1.9*(z-7.4))+.6*sin(2.3*(y-27)+z)>.35 else ('#ffffff' if abs(z-7.4)>2.15 else '#3a8ae8'))
    fx,fy=-5.4,20.6; c.add(lathe([(.001,.7),(.7,.7),(1.05,1.6),(1.12,3.0),(.95,4.4),(.5,5.6),(.001,6.3)],24).at(fx,fy,0),'#ffffff',b,.25,colf=lambda x,y,z:'#e0343a' if (z>4.5 or 1.5<z<1.9) else '#ffffff'); c.add(torus(.42,.09,20,8).rot('x',90).at(fx,fy-1.02,3.3),'#ffc22e',b,.25,.8); c.add(sph(.38,.14,.38,14,9).at(fx,fy-1.0,3.3),'#8fe0ff',b,.05,emit=.3)
    for a in (-90,30,150): c.add(extr([(.8,0),(1.7,-.05),(1.75,.5),(1.05,2.0),(.9,1.9)],.16,.04).rot('z',a).at(fx,fy,0),'#e0343a',b,.3)
    c.add(lathe([(.45,.7),(.62,.35),(.5,.35)],14).at(fx,fy,0),'#4a5060',b,.4,.7)
    dr=c.jiggle('drap',b,(1.2,19.6,3.0),(-.8,0,0),24,1.6,20); c.add(tube([(1.2,19.6,0),(1.2,19.6,3.5)],.05,6),'#dfe6f2',b,.2,.9); [c.add(box(.62,.04,1.15,.01).at(1.2-.33-.62*i,19.6,2.85),k,dr) for i,k in enumerate(('#e0343a','#ffffff','#2f5ae0'))]
    # montagnes de gruyère, trous, antennes, soucoupe-camembert
    def gru(x,y,s=1,rz=0): 
        G_=lambda g:g.sc(s).rot('z',rz).at(x,y,0); c.add(G_(extr([(-1.4,0),(1.4,0),(1.3,.55),(-1.2,1.5)],1.6,.12,3)),mix(f1,f2,r.random()),b,.45); [c.add(G_(sph(q_,.10,q_,12,8).at(px,-.80,pz)),'#c9841a',b,.7) for px,pz,q_ in ((-.8,.85,.24),(-.2,.4,.18),(.5,.35,.22),(-.95,.3,.15),(-.35,.95,.12))]
    for s in (1,-1): [gru(s*11.7,y,z,s*(-90+a)) for y,z,a in ((14.4,1.15,8),(9.9,.85,-14),(4.6,1.1,10),(-4.6,.95,-8),(-9.8,1.15,12),(-15.0,.9,-6))]
    for s in (1,-1):
        for y in (12.2,2.6,-7.2,-12.6): c.add(tube([(s*10.9,y,0),(s*10.9,y,1.6)],.05,6),'#dfe6f2',b,.2,.9); c.add(sph(.18,seg=10,ring=8).at(s*10.9,y,1.72),'#5ad8ff' if s>0 else '#ff6a9a',b,.2,emit=1)
    so=c.bone('souc',b,(7.6,20.0,4.2)); c.add(lathe([(.001,-.25),(1.1,-.22),(1.35,0),(1.1,.22),(.001,.28)],26).at(7.6,20.0,4.2),'#fff3dc',so,.6); c.add(sph(.62,.62,.5,18,11).at(7.6,20.0,4.42),'#8fe0ff',so,.05,emit=.2); c.add(sph(.24,seg=10,ring=8).at(7.6,19.9,4.62),'#7ae05a',so,.4); [c.add(sph(.05,seg=6,ring=5).at(7.6+o*.1,19.68,4.68),'#17171f',so,.1) for o in (1,-1)]; [c.add(sph(.10,seg=8,ring=6).at(7.6+1.25*cos(a),20+1.25*sin(a),4.12),['#ff5a7a','#ffd23e'][i%2],so,.2,emit=1) for i,a in enumerate(np.linspace(0,2*pi,11)[:-1])]
    muret(c,'#ffd95e','#f3be3a','#fff0b0',okol='#5ad8ff',rough=.45); w=public(c,('#ffffff','#dfe6f2','#ff8a3a','#7ae05a'),('#7ae05a','#5ad8b0','#f2c199','#b88aff'),seed=7)
    c.bake('idle',10.0,lambda u:{**w(u,8),'terre':(0,0,360*u),'souc_p':(1.2*sin(2*pi*u),0,.5*sin(4*pi*u)),'souc':(0,8*cos(2*pi*u),0),**{n:(0,0,10*sin(4*pi*u)) for n in c.jig}},True,fps=12)

# habille les six premières arènes : muret trapu + public
MUR={'marche':('#cdbb9a','#a8967a','#e9d9b4','#e0343a'),'cuisine':('#fff4e0','#ffe2c0','#ff6a5a','#ffc22e'),'toits':('#6a86c8','#5570ae','#f0c060','#ffdf80'),'plage':('#f2d08a','#e0b768','#3ab8d0','#ff6a5a'),'foire':('#e8508a','#ffc22e','#fff3dc','#7ad0ff'),'ski':('#bfe0f8','#e8f6ff','#ffffff','#e0445a')}
def arbremort(c,x,y,h=3.2,s=1.,seed=0,col='#4a4046',corb=0):
    """arbre mort tordu, avec corbeaux"""
    r=rnd(seed); bn=c.jiggle(f'am{len(c.order)}',b,(x,y,h*.45),(0,0,h*.4),26,2,3); T=[(x,y,-.05),(x+.10*s,y,.35*h),(x-.06*s,y+.05,.62*h),(x+.12*s,y,.86*h)]; c.add(tube(T,[.30*s,.19*s,.14*s,.07*s],9,12),col,b,.95,colf=lambda X,Y,Z:mix(col,'#2a2228',.5+.5*sin(Z*9+3*math.atan2(Y-y,X-x)))); [c.add(tube([(x+.20*s*cos(a),y+.20*s*sin(a),.16),(x+.46*s*cos(a),y+.46*s*sin(a),.05),(x+.74*s*cos(a+.3),y+.74*s*sin(a+.3),-.04)],[.11*s,.08*s,.02*s],6,6),col,b,.95) for a in r.uniform(0,6.3,1)+np.linspace(0,2*pi,6)[:-1]]
    def br(p,d,l,q,n):
        m=p+d*l*.5+v3(*(r.normal(size=3)*.10*l)); e=p+d*l+v3(0,0,.12*l); c.add(tube([tuple(p),tuple(m),tuple(e)],[q,q*.72,q*.42 if n else q*.08],[3,4,5][n],[3,4,5][n],cap='round' if n>1 else 'flat'),col,bn,.95)
        if n: [br(m if j==0 else e,(lambda w:w/np.linalg.norm(w))(d+v3(*(r.normal(size=3)*.75))+v3(0,0,.12)),l*(.72 if j else .5),q*.45,n-1) for j in range(3 if n>1 else 2)]
    for i in range(6): a=i*2.4+r.random(); z=h*(.50+.075*i); p=v3(x+.03*s,y+.02,z); br(p,(lambda w:w/np.linalg.norm(w))(v3(cos(a),sin(a),.55+.12*i)),h*.30,.085*s,2)
    for i in range(corb): a=i*2.4+.8; corbeau_(lambda g_,k_,**q_:c.add(g_.sc(1.1).rot('z',r.uniform(-60,60)).at(x+.42*s*cos(a),y+.42*s*sin(a),h*(.66+.1*i)),k_,bn,**q_))
def pique(a,m,e,f,r=.020):
    """barreau à quatre pans terminé en fer de lance"""
    R_=[(p,q_) for p,q_ in ((a,r),(e,r),(v3(*e)*.8+v3(*f)*.2,r*2.6),(f,0))]; V=[]; F=[]
    for p,q_ in R_[:-1]: V+=[(p[0]+x*q_,p[1]+y*q_,p[2]) for x,y in ((1,1),(-1,1),(-1,-1),(1,-1))]
    V.append(tuple(f)); n=len(R_)-1
    for i in range(n-1): F+=[(4*i+j,4*i+(j+1)%4,4*i+4+(j+1)%4,4*i+4+j) for j in range(4)]
    F+=[(4*n-4+j,4*n-4+(j+1)%4,4*n) for j in range(4)]; return G(np.array(V,float),F)
def grille(c,x0,y0,x1,y1,h=1.15,col='#3a3640',seed=0):
    """grille en fer forgé, un peu tordue, entre deux points"""
    r=rnd(seed+40); d=v3(x1-x0,y1-y0,0); L=np.linalg.norm(d); d/=L; n=int(L/.40); q=lambda t,z:(x0+d[0]*t,y0+d[1]*t,z)
    [c.add(tube([q(0,z),q(L/2,z+r.normal()*.03),q(L,z)],.028,5,5),col,b,.45,.7) for z in (.62,h-.16)]
    for i in range(1,n):
        if r.random()<.07: continue
        t=L*i/n; k=r.normal()*.03+(r.random()<.10)*r.uniform(-.2,.2); hh=h+.10*(i%2); c.add(pique(q(t,.40),q(t+k*.4,h*.75),q(t+k,hh-.02),q(t+k*1.1,hh+.15)),col,b,.45,.7)
def capuches(c,seed=8):
    """le public : des ombres encapuchonnées, deux yeux et une chandelle"""
    r=rnd(seed); B=[c.bone(f'pub{i}',b,(0,0,0)) for i in range(4)]; P=[(x,17.9,0) for x in np.arange(-8.6,8.8,1.12)]+[(x,-17.9,180) for x in np.arange(-8.6,8.8,1.12)]+[(s*10.45,y,s*-90) for s in (1,-1) for y in (9.0,7.6,-5.6,-7.2,-10.8,-12.4)]
    for i,(x,y,rz) in enumerate(P):
        x+=r.uniform(-.14,.14); y+=r.uniform(-.10,.10); bn=B[(i*7+i//3)%4]; k=['#3c3444','#2c2834','#443438','#30383a'][int(r.integers(4))]; sc_=.95+.28*r.random(); G_=lambda g:g.sc(sc_).rot('z',rz).at(x,y,0); ye=['#ffb03a','#ff5a30','#9affa0'][int(r.integers(3))]
        c.add(G_(loft([(-.1,.30,.26),(.35,.28,.24),(.66,.22,.18),(.80,.17,.15),(.95,.19,.19,0,.01),(1.10,.17,.18,0,.03),(1.24,.07,.09,0,.08),(1.29,.01,.02,0,.12)],9,1)),k,bn,.95); c.add(G_(sph(.125,.07,.15,10,7).at(0,-.135,.97)),'#08060a',bn); [c.add(G_(sph(.022,seg=6,ring=5).at(s*.045,-.200,.99)),ye,bn,.1,emit=1) for s in (1,-1)]
        if i%3==0: c.add(G_(tube([(.20,-.06,.66),(.24,-.22,.58),(.12,-.30,.60)],[.08,.07,.05],6,5)),k,bn,.95); c.add(G_(cyl(.032,.20,.004,7).at(.10,-.33,.72)),'#d8ceb0',bn,.6); c.add(G_(tube([(.10,-.33,.82),(.10,-.33,.88),(.105,-.33,.95)],[.012,.026,.002],6,5)),'#ffc050',bn,.1,emit=1)
    return lambda u,k=4:{f'pub{i}_p':(0,0,.05*sin(2*pi*(u*2+i/4))) for i in range(4)}|{f'pub{i}':(0,0,0) for i in range(4)}
@arene
def cimetiere(c):
    r=rnd(12); pi1,pi2='#7c7684','#5a5562'; fe='#3a3640'; os_='#cfc4a4'
    berges(c,'#6a6470','#4a4450')
    for s in (1,-1):   # crânes et os pris dans la berge
        for i in range(9): x=-13.6+3.35*i+r.uniform(-.5,.5); (abs(abs(x)-5.5)>1.9) and (c.add(sph(.15,.16,.15,10,7).at(x,s*1.06,.10),os_,b,.8),[c.add(sph(.042,seg=6,ring=5).at(x+o*.055,s*.93,.11),'#140e14',b) for o in (1,-1)],c.add(tube([(x+.28,s*1.1,.06),(x+.62,s*1.02,.10)],[.035,.035],6,3),os_,b,.8))
    for x in (-5.5,5.5):   # ponts : planches et couvercles de cercueil
        for i in range(10): y=-1.4+i*.31; c.add(box(2.62+.14*r.random(),.27,.09,.02,1).rot('z',r.uniform(-2.5,2.5)).rot('x',r.uniform(-2,2)).at(x+r.uniform(-.05,.05),y,.09),mix('#6e5244','#463238',r.random()),b,.95)
        for q_,k_ in ((-.62,8),(.60,-10)): c.add(extr([(-.30,-.95),(.30,-.95),(.44,.38),(.24,.98),(-.24,.98),(-.44,.38)],.07,.02).rot('x',-90).rot('z',k_).at(x+q_,.02,.175),'#5a3630',b,.8); c.add(box(.07,1.15,.03,.006).rot('z',k_).at(x+q_,.0,.22),'#a8884a',b,.4,.7); c.add(box(.38,.07,.03,.006).rot('z',k_).at(x+q_-.02,.30,.22),'#a8884a',b,.4,.7)
        for s in (1,-1):
            c.add(tube([(x+s*1.38,-1.45,.52),(x+s*1.38,-.7,.42),(x+s*1.38,0,.50),(x+s*1.38,.7,.40),(x+s*1.38,1.45,.52)],.035,6,12),os_,b,.8)
            for y in (-1.45,0,1.45): c.add(cyl(.075,.62,.015,7).at(x+s*1.38,y,.30),'#4a3630',b,.95); (y!=0) and (c.add(sph(.15,.155,.155,11,8).at(x+s*1.38,y,.74),os_,b,.8),c.add(box(.13,.12,.08,.02).at(x+s*1.38,y+(.03 if y>0 else -.03),.62),os_,b,.8),[c.add(sph(.042,.03,.045,7,5).at(x+s*1.38+o*.055,y+(.135 if y>0 else -.135),.75),'#ffb04a',b,.1,emit=.9) for o in (1,-1)])
    # mur bas, grille, piliers à lanterne
    def pil(x,y,z): c.add(cyl(.17,.06,.01,8).at(x,y,z+.02),fe,b,.5,.6); c.add(cyl(.12,.32,.01,6).at(x,y,z+.20),'#ffb850',b,.1,emit=1); [c.add(tube([(x+.14*cos(a),y+.14*sin(a),z+.03),(x+.14*cos(a),y+.14*sin(a),z+.37)],.014,4,3),fe,b,.5,.6) for a in np.linspace(0,2*pi,7)[:-1]]; c.add(cone(.22,.24,6).at(x,y,z+.48),fe,b,.5,.6)
    muret(c,'#6e6876','#57525e','#837d8a',.42,.95,1.12,orn=pil)
    X,Y=9.52,16.95
    for sx in (1,-1):
        for sy in (1,-1): grille(c,sx*X,sy*2.1,sx*X,sy*16.5,1.12,seed=int(3+sx+2*sy))
    for sy in (1,-1): grille(c,-9.0,sy*Y,9.0,sy*Y,1.12 if sy>0 else .95,seed=9+sy)
    # tombes autour, cierges, tombe ouverte
    def cierge(x,y,z=0,h=.24): c.add(cyl(.045,h,.006,7).at(x,y,z+h/2),'#d8ceb0',b,.6); c.add(tube([(x,y,z+h),(x,y,z+h+.07),(x+.006,y,z+h+.16)],[.014,.030,.003],6,5),'#ffb040',b,.1,emit=1)
    k=0
    for s in (1,-1):
        for y in (14.6,12.4,10.6,5.6,3.4,-3.2,-4.6,-8.9,-14.4,-16.2):
            for q_ in (0,1):
                x=s*(11.3+1.75*q_+r.uniform(-.25,.25)); yy=y+r.uniform(-.35,.35); tombe_(lambda g,k_:c.add(g,k_,b,.95),x,yy,s*-90+r.uniform(-16,16),1.45+.3*r.random(),k,r.uniform(-11,11)); k+=1; (k%3==0) and cierge(x-s*.42,yy+.36,0,.18+.16*r.random()); (k%4==1) and c.add(sph(.55,.95,.16,12,6).rot('z',90).at(x-s*.75,yy,.0),'#5a4a3c',b,.95)
    for x,y in ((-6.9,19.4),(-4.4,19.9),(4.8,19.5),(7.4,19.9),(-7.4,-19.5),(-3.4,-20.0),(2.6,-19.6),(6.6,-19.9),(9.4,-19.2),(-10.4,19.0),(10.6,19.2)): tombe_(lambda g,k_:c.add(g,k_,b,.95),x,y,(0 if y>0 else 180)+r.uniform(-16,16),1.6,k,r.uniform(-11,11)); k+=1; (k%2) and cierge(x+.5,y-(.4 if y>0 else -.4))
    [arbremort(c,*a) for a in ((-12.0,8.0,4.2,1.25,1,'#4a4046',2),(12.2,1.7,3.8,1.1,2,'#4a4046',1),(-11.8,-6.8,3.6,1.1,3,'#4a4046',1),(12.0,-11.8,4.0,1.2,4,'#4a4046',2),(-9.6,21.6,4.4,1.3,5,'#4a4046',1),(11.6,16.9,3.4,1.0,6,'#4a4046',0))]
    # mains qui sortent de terre
    for i,(x,y) in enumerate(((10.75,7.0),(-10.8,1.9),(-10.85,-9.9),(10.8,-6.4),(-2.0,18.9))):
        j=c.bone(f'main{i}',b,(x,y,.05)); a0=r.uniform(-60,60); G_=lambda g:g.sc(1.15).rot('z',a0).at(x,y,0); pe='#8a9a86'; c.add(sph(.36,.32,.12,10,6).at(x,y,.0),'#4a3c30',b,.95); c.add(G_(tube([(0,0,-.1),(0,.01,.22),(0,-.01,.42)],[.095,.070,.075],8,6)),pe,j,.7); c.add(G_(sph(.12,.06,.13,10,7).at(0,-.01,.52)),pe,j,.7)
        [c.add(G_(tube([(o*.08,-.01,.58),(o*.13,-.04,.74),(o*.15,-.12,.84)],[.034,.028,.012],6,6)),pe,j,.7) for o in (-1.1,-.4,.35,1.05)]; c.add(G_(tube([(.09,-.02,.46),(.20,-.06,.54),(.22,-.12,.63)],[.036,.030,.012],6,6)),pe,j,.7)
    # chapelle au fond, rosace rouge, cloche
    cx,cy=0,21.0; mu='#57515f'; c.add(box(4.2,2.6,2.9,.04).at(cx,cy,1.45),mu,b,.95); [c.add(box(.42,.5,3.3 if abs(s_)>1 else 0.01,.04).at(cx+s_*1.06,cy-1.3,1.6),pi2,b,.95) for s_ in (-2,2)]; c.add(extr([(-2.35,0),(2.35,0),(0,2.1)],2.8,.05).at(cx,cy,2.9),'#3a3546',b,.8)
    c.add(torus(.62,.10,26,7).rot('x',90).at(cx,cy-1.42,3.35),pi1,b,.9); c.add(cyl(.60,.05,.005,26).rot('x',90).at(cx,cy-1.41,3.35),'#d8202c',b,.1,emit=.95); [c.add(box(.05,.06,1.2,.008).rot('y',a).at(cx,cy-1.45,3.35),'#2c2834',b) for a in (0,45,90,135)]; c.add(torus(.24,.035,18,5).rot('x',90).at(cx,cy-1.46,3.35),'#2c2834',b)
    arc=[(-.62,0),(.62,0),(.62,1.15),(.34,1.62),(0,1.82),(-.34,1.62),(-.62,1.15)]; c.add(extr([(x*1.28,z*1.12) for x,z in arc],.18,.03).at(cx,cy-1.38,0),pi1,b,.95); c.add(extr(arc,.10,.02).at(cx,cy-1.47,0),'#3a2028',b,.8); [c.add(box(.05,.04,1.5,.006).at(cx+o,cy-1.53,.72),'#241418',b) for o in (-.3,0,.3)]; [c.add(sph(.05,seg=7,ring=5).at(cx+o,cy-1.56,.80),'#a8884a',b,.3,.8) for o in (-.08,.08)]
    for s in (1,-1): c.add(extr([(-.20,0),(.20,0),(.20,.9),(0,1.2),(-.20,.9)],.06,.01).at(cx+s*1.36,cy-1.33,.9),'#ffb850',b,.1,emit=.9); [c.add(box(.03,.05,1.05,.004).at(cx+s*1.36+o,cy-1.38,1.4),'#2c2834',b) for o in (-.07,.07)]
    c.add(box(1.25,1.25,1.7,.04).at(cx,cy+.35,4.6),mu,b,.95); [c.add(box(.75,.08,.95,.02).rot('z',a).at(cx+(.60 if a==90 else 0),cy+.35-(.60 if a==0 else 0),4.75),'#0e0a10',b) for a in (0,90)]; cl=c.bone('glas',b,(cx,cy-.28,5.15)); c.add(lathe([(.001,0),(.10,-.02),(.15,-.20),(.26,-.44),(.28,-.50),(.001,-.46)],16).at(cx,cy-.34,5.15),'#b08a3e',cl,.3,.85); c.add(sph(.06,seg=7,ring=5).at(cx,cy-.34,4.62),'#2c2834',cl); c.add(tube([(cx,cy+.35,5.4),(cx,cy+.35,5.9),(cx+.04,cy+.35,6.7),(cx+.12,cy+.35,7.6)],[1.02,.62,.26,.02],8,8),'#3a3546',b,.8); c.add(box(.06,.06,.7,.01).at(cx+.12,cy+.35,7.8),fe,b,.4,.8); c.add(box(.40,.06,.06,.01).at(cx+.12,cy+.35,7.92),fe,b,.4,.8)
    # caveaux et ange brisé
    for x,k_ in ((-6.0,1.1),(6.6,1.0)): c.add(box(2.3,1.7,1.7,.04).at(x,21.4,.85),pi2,b,.95); c.add(extr([(-1.35,0),(1.35,0),(0,.75)],1.95,.04).at(x,21.4,1.7),mix(pi2,pi1,.5),b,.95); c.add(box(.75,.08,1.25,.02).at(x,20.52,.66),'#14100f',b); [c.add(box(.04,.06,1.25,.006).at(x+o,20.46,.66),fe,b,.45,.7) for o in (-.27,-.09,.09,.27)]; [c.add(sph(.045,seg=7,ring=5).at(x+o,20.52,.92),'#8affa0',b,.1,emit=1) for o in (-.09,.09)]; [c.add(cyl(.13,1.6,.02,10).at(x+o,20.45,.8),pi1,b,.95) for o in (-.9,.9)]
    for s in (1,-1):
        x,y=s*11.7,-1.9 if s>0 else 3.0; G_=lambda g:g.rot('z',s*-90).at(x,y,0); c.add(G_(box(1.1,1.1,.75,.04).at(0,0,.37)),pi2,b,.95); c.add(G_(loft([(.75,.40,.36,0,.05),(1.1,.34,.30,0,.04),(1.6,.24,.19,0,.0),(1.95,.27,.18,0,-.02),(2.15,.12,.10,0,-.03)],18,3)),pi1,b,.95); c.add(G_(sph(.17,.18,.21,12,9).at(0,-.08,2.36)),pi1,b,.95) if s>0 else None; [c.add(G_(tube([(o*.24,-.02,1.98),(o*.36,-.18,1.66),(o*.06,-.34,1.84),(o*.03,-.34,2.10)],[.085,.075,.055,.04],7,9)),pi1,b,.95) for o in (1,-1)]
        for o in (1,-1):
            for f_ in range(6): (s>0 or o>0 or f_<2) and c.add(G_(tube([(o*.10,.17,1.85-.05*f_),(o*(.55+.07*f_),.34,2.35-.16*f_),(o*(.72+.05*f_),.36,1.9-.24*f_)],[.075,.085,.015],6,6,flat=.4)),mix(pi1,'#9a949e',.3),b,.95)
    w=capuches(c); c.bake('idle',6.0,lambda u:{**w(u),'glas':(0,24*sin(6*pi*u),0),**{f'main{i}':(16*sin(2*pi*(2*u+i*.31)),12*sin(2*pi*(u+i*.2)),20*sin(2*pi*(u+i*.17))) for i in range(5)},**{n:(1.6*sin(2*pi*u+i),1.6*sin(4*pi*u+i*2),0) for i,n in enumerate(c.jig)}},True,fps=12)
def habille(n,f):
    def g(c):
        bk=c.bake; k=MUR[n]
        def bake(nom,d,fn,*a,**kw):
            muret(c,k[0],k[1],k[2],okol=k[3],rough=.6); w=public(c,HAB,seed=len(n),xs=(12.0,9.0,-1.95,-6.9,-10.0) if n in('marche','ski') else (12.2,8.0,-8.0,-14.8)); m=max(2,round(d*2)); return bk(nom,d,lambda u:{**fn(u),**w(u,m)},*a,**kw)
        c.bake=bake; f(c)
    return g
for n in MUR: AR[n]=habille(n,AR[n])

# ------------------------------------------------------------------ sols rendus
# (dalle claire, dalle foncée, allée 1, allée 2, joint, type d'allée, dehors 1, dehors 2, socle, liseré)
SOL={'marche':('#8ecb4e','#76b53c','#f3dfae','#e2c78c','#b39458','pave','#86a860','#a8b878','#e8dcc0','#c9a868'),
 'cuisine':('#fff6e4','#f2685a','#ffe6bc','#f6d298','#c98f50','planche','#c98a4a','#b0713a','#fffaf0','#4a90d8'),
 'toits':('#7391dc','#5f7bc6','#e08a64','#c9704e','#7a3a34','tuile','#4a5f9c','#5570ae','#c9d4ec','#f0c060'),
 'plage':('#ffe3a0','#f8d080','#d9a668','#c48c50','#8a5a30','planche','#ffe6ae','#f6d494','#fff6e0','#3ab8d0'),
 'foire':('#a274e0','#8b5ccc','#ffd06a','#f2b448','#a86a2a','planche','#6a4a9a','#7a58ac','#ffe9b8','#ff5a8a'),
 'ski':('#f6fcff','#b8d8f5','#a8d2f2','#8fc0e8','#5f98c8','pave','#eaf5fd','#ffffff','#fffaf0','#e0445a'),
 'volcan':('#9c7086','#78516a','#e2a26c','#cc8450','#7a4030','pave','#5a3c4c','#6e4c5c','#c8a0a0','#ff8a2e'),
 'metro':('#f2f6fb','#b9cbe6','#ffcf4a','#f4b92a','#a87a14','lisse','#b8c0cc','#a4adbc','#ffffff','#2f8a5a'),
 'versailles':('#86cf5c','#69b944','#fbeac0','#f0d8a0','#d0ac68','gravier','#6ab04a','#82c45c','#ffffff','#e8b93a'),
 'lune':('#fff0b4','#ffdf86','#f4f0ff','#e2dcf8','#a89ad0','lisse','#ffe08a','#ffeaa8','#dfe6f2','#5ab8ff')}
def sol(nom, path, c):
    m=bpy.data.materials.new('sol'); m.use_nodes=True; nt=m.node_tree; N=lambda t,**k:(lambda n:([setattr(n,a,v) for a,v in k.items()],n)[1])(nt.nodes.new('ShaderNode'+t)); L=nt.links.new; bs=nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=.95; bs.inputs['Specular IOR Level'].default_value=.1
    tc=N('TexCoord'); sep=N('SeparateXYZ'); L(tc.outputs['Object'],sep.inputs[0])
    def M(op,a,b_=None,c_=None):
        n=N('Math',operation=op)
        for i,v in enumerate((a,b_,c_)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L(v,n.inputs[i])
        return n.outputs[0]
    mul=lambda a,b_:M('MULTIPLY',a,b_); inv=lambda a:M('SUBTRACT',1.,a); mx=lambda a,b_:M('MAXIMUM',a,b_)
    def noise(sc,det=4,stretch=None):
        n=N('TexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; v=tc.outputs['Object']
        if stretch: mp=N('Mapping'); mp.inputs['Scale'].default_value=stretch; L(v,mp.inputs[0]); v=mp.outputs[0]
        L(v,n.inputs['Vector']); return n.outputs[0]
    def mixc(f,a,b_):
        n=N('Mix',data_type='RGBA'); [(s.__setattr__('default_value',(*lin(v),1)) if isinstance(v,str) else L(v,s)) for s,v in ((n.inputs[6],a),(n.inputs[7],b_))]; (L(f,n.inputs[0]) if not isinstance(f,(int,float)) else n.inputs[0].__setattr__('default_value',f)); return n.outputs[2]
    def ramp(f,lo,hi): n=N('MapRange'); n.inputs[1].default_value=lo; n.inputs[2].default_value=hi; n.interpolation_type='SMOOTHSTEP'; L(f,n.inputs[0]); return n.outputs[0]
    def brick(w,h,mort,rot=0,off=.5):
        n=N('TexBrick'); n.inputs['Scale'].default_value=1; n.inputs['Brick Width'].default_value=w; n.inputs['Row Height'].default_value=h; n.inputs['Mortar Size'].default_value=mort; n.inputs['Mortar Smooth'].default_value=.6; n.offset=off; mp=N('Mapping'); mp.inputs['Rotation'].default_value=(0,0,rad(rot)); L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],n.inputs['Vector']); n.inputs['Color1'].default_value=(0,0,0,1); n.inputs['Color2'].default_value=(1,1,1,1); n.inputs['Mortar'].default_value=(.5,.5,.5,1); s_=N('SeparateColor'); L(n.outputs[0],s_.inputs[0]); return s_.outputs[0],n.outputs['Fac']
    def points(sc,seuil,ray):
        a=N('TexVoronoi',feature='F1'); a.inputs['Scale'].default_value=sc; L(tc.outputs['Object'],a.inputs['Vector']); s_=N('SeparateColor'); L(a.outputs['Color'],s_.inputs[0]); return mul(M('GREATER_THAN',s_.outputs[0],seuil),inv(ramp(a.outputs['Distance'],ray*.75,ray))),s_.outputs[1],a.outputs['Distance']
    d1,d2,l1,l2,jo,ty,o1,o2,soc,lis=SOL[nom]; X,Y=sep.outputs[0],sep.outputs[1]; ax=M('ABSOLUTE',X); ay=M('ABSOLUTE',Y); ns=noise(1.4,5); fin_=noise(9,4); wob=mul(M('SUBTRACT',ns,.5),.22)
    # allées
    dl=M('ADD',M('ABSOLUTE',M('SUBTRACT',ax,5.5)),wob); cr=M('ADD',M('ABSOLUTE',M('SUBTRACT',ay,9.6)),wob); bord=inv(ramp(ax,5.45,5.6)); bout=inv(ramp(ay,11.0,11.25))
    def allee(a,b_): return mul(mx(inv(ramp(dl,a,b_)),mul(inv(ramp(cr,a,b_)),bord)),bout)
    lane=allee(1.22,1.3); large=allee(1.40,1.52)
    fx=M('ABSOLUTE',M('SUBTRACT',M('FRACT',X),.5)); fy=M('ABSOLUTE',M('SUBTRACT',M('FRACT',Y),.5)); joint=ramp(mx(fx,fy),.43,.5); chk=N('TexChecker'); chk.inputs['Scale'].default_value=1.; L(tc.outputs['Object'],chk.inputs[0])
    dal=mixc(chk.outputs['Fac'],d1,d2); dal=mixc(mul(ramp(ns,.35,.7),.16),dal,'#ffffff'); dal=mixc(mul(ramp(fin_,.45,.75),.10),dal,'#000000'); dal=mixc(mul(joint,.13),dal,'#1a1030'); H=mul(joint,-.6)
    if ty=='pave': r2,e2=brick(.86,.58,.045)
    elif ty=='tuile': r2,e2=brick(.62,.36,.03)
    elif ty=='planche': r2,e2=brick(2.6,.42,.03,0,.37)
    elif ty=='gravier': r2=noise(16,3); e2=mul(ramp(noise(30,2),.6,.7),.35)
    else: r2,e2=brick(1.,1.,.03,0,0.)
    al=mixc(r2,l1,l2)
    if ty=='planche': al=mixc(mul(ramp(noise(4,6,(.15,1,1)),.4,.7),.35),al,jo)
    al=mixc(e2,al,jo); bordure=mul(large,inv(lane)); col=mixc(bordure,dal,mixc(.45,jo,l2)); col=mixc(lane,col,al); H=M('ADD',mul(H,inv(large)),M('ADD',mul(lane,mul(inv(e2),.9)),mul(bordure,1.6)))
    # socles sous les tours
    def socle(d,a): return inv(ramp(d,a-.05,a+.03))
    s1=mx(M('ABSOLUTE',M('SUBTRACT',ax,5.5)),M('ABSOLUTE',M('SUBTRACT',ay,9.6))); s2=mx(mul(ax,.86),M('ABSOLUTE',M('SUBTRACT',ay,13.4))); so=mx(socle(s1,1.52),socle(s2,2.12)); so1=mx(socle(s1,1.40),socle(s2,1.98)); so2=mx(socle(s1,1.18),socle(s2,1.74)); so3=mx(socle(s1,1.08),socle(s2,1.62))
    col=mixc(so,col,mixc(.55,soc,'#4a3a30')); col=mixc(so1,col,soc); col=mixc(mul(so2,inv(so3)),col,lis); H=M('ADD',mul(H,inv(so)),mul(so1,2.2))
    # détails propres à chaque lieu
    libre=mul(inv(large),inv(so))
    if nom in('marche','versailles'):
        p,q_,_=points(1.5,.62,.11); col=mixc(mul(p,libre),col,mixc(M('GREATER_THAN',q_,.5),'#ffffff','#ffd23e')); p,q_,_=points(1.1,.72,.12); col=mixc(mul(p,libre),col,mixc(M('GREATER_THAN',q_,.5),'#ff7a9a','#b88aff')); h_,_,_=points(6,.55,.05); col=mixc(mul(mul(h_,.5),libre),col,'#3f7a2a')
    if nom=='foire' or nom=='versailles':
        rr=M('SQRT',M('ADD',mul(X,X),M('POWER',M('SUBTRACT',ay,5.2),2.))); an=M('ARCTAN2',M('SUBTRACT',ay,5.2),X); st=M('ADD',1.55 if nom=='foire' else 1.35,mul(M('SINE',mul(an,5. if nom=='foire' else 12.)),.5 if nom=='foire' else .3)); et=inv(ramp(M('SUBTRACT',rr,st),-.03,.05)); an_=mul(ramp(rr,2.35,2.4),inv(ramp(rr,2.6,2.65))); col=mixc(mul(mul(mx(et,an_),libre),.62),col,'#ffd85a')
    if nom=='foire': p,q_,_=points(1.6,.55,.10); col=mixc(mul(p,libre),col,mixc(M('GREATER_THAN',q_,.5),'#ff8fd0','#8fe0ff'))
    if nom=='plage': p,q_,_=points(1.3,.66,.10); col=mixc(mul(p,libre),col,mixc(M('GREATER_THAN',q_,.5),'#ffffff','#ff9a7a')); eau_=inv(ramp(M('ADD',ay,wob),1.35,1.9)); col=mixc(mul(eau_,.6),col,'#c99a58')
    if nom=='lune' or nom=='volcan':
        _,q_,d_=points(.42,2,1); a=N('TexVoronoi',feature='F1'); a.inputs['Scale'].default_value=.42; L(tc.outputs['Object'],a.inputs['Vector']); s_=N('SeparateColor'); L(a.outputs['Color'],s_.inputs[0]); R_=M('ADD',.10,mul(s_.outputs[0],.16)); t_=M('DIVIDE',a.outputs['Distance'],R_)
        if nom=='lune': trou=inv(ramp(t_,.80,.95)); an2=mul(ramp(t_,.9,1.0),inv(ramp(t_,1.15,1.35))); col=mixc(mul(trou,mul(libre,.8)),col,'#e8a22a'); col=mixc(mul(an2,mul(libre,.7)),col,'#fff6cc'); H=M('ADD',H,mul(mul(trou,-2.),libre))
        else:
            v=N('TexVoronoi',feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value=.21; L(tc.outputs['Object'],v.inputs['Vector']); fi=inv(ramp(M('ADD',v.outputs['Distance'],mul(M('SUBTRACT',fin_,.5),.08)),.004,.016)); ha=inv(ramp(v.outputs['Distance'],.0,.09)); cou=ramp(noise(.5,2),.48,.58); col=mixc(mul(mul(mul(ha,.4),cou),libre),col,'#ff5a1e'); col=mixc(mul(mul(fi,cou),libre),col,'#ffa03a')
    if nom=='metro': li=mul(ramp(ay,1.62,1.66),inv(ramp(ay,1.92,1.96))); col=mixc(li,col,'#ffffff'); p2=M('GREATER_THAN',M('SINE',mul(X,20.)),0.); li2=mul(ramp(ay,1.28,1.30),inv(ramp(ay,1.56,1.58))); col=mixc(mul(li2,mixc(p2,'#ffffff','#000000') and 1.),col,'#ffc814')
    if nom=='ski': w=N('TexWave',wave_type='BANDS',bands_direction='X'); w.inputs['Scale'].default_value=1.6; w.inputs['Distortion'].default_value=1.2; L(tc.outputs['Object'],w.inputs['Vector']); col=mixc(mul(mul(ramp(w.outputs['Fac'],.7,.95),lane),.4),col,'#ffffff')
    if nom=='toits': r3,e3=brick(1,1,.02,0,0); p,_,_=points(4,2,1); riv=inv(ramp(M('SQRT',M('ADD',M('POWER',M('SUBTRACT',fx,.38),2.),M('POWER',M('SUBTRACT',fy,.38),2.))),.03,.05)); col=mixc(mul(mul(riv,.55),libre),col,'#dfe8ff')
    out=mixc(ramp(noise(.6,4),.38,.62),o1,o2); out=mixc(mul(ramp(fin_,.5,.7),.12),out,'#000000')
    inside=mul(inv(ramp(ax,9.3,9.36)),inv(ramp(ay,16.7,16.76))); fin=mixc(inside,out,col); L(fin,bs.inputs['Base Color']); bp=N('Bump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.06; L(mul(H,inside),bp.inputs['Height']); L(bp.outputs[0],bs.inputs['Normal'])
    me=bpy.data.meshes.new('s'); me.from_pydata([(-15,-22,0),(15,-22,0),(15,22,0),(-15,22,0)],[],[(0,1,2,3)]); o=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    pr=c.posed(); pr.visible_camera=False
    sc,lamp=studio(1050,1540,10,(.8,.84,.9)); sc.cycles.max_bounces=1; sc.cycles.diffuse_bounces=1; sc.cycles.adaptive_threshold=.05; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=0; lamp('SUN',1.15,(-5,-4,9),(0,0,0),col=(1,.97,.92)); camera((0,0,30),(0,.0001,0),ortho=44); shoot(path,86)
def vue(nom,path,c):
    im=bpy.data.images.load(os.path.abspath(f'../arenes/{nom}.jpg')); reset(); im=bpy.data.images.load(os.path.abspath(f'../arenes/{nom}.jpg')); m=bpy.data.materials.new('v'); m.use_nodes=True; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.links.new(t.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs[0]); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.95
    me=bpy.data.meshes.new('s'); me.from_pydata([(-15,-22,0),(15,-22,0),(15,-1.1,0),(-15,-1.1,0),(-15,1.1,0),(15,1.1,0),(15,22,0),(-15,22,0)],[],[(0,1,2,3),(4,5,6,7)]); uv=me.uv_layers.new(); [uv.data[i].uv.__setitem__(slice(0,2),((v[0]+15)/30,(v[1]+22)/44)) for i,v in enumerate([(-15,-22),(15,-22),(15,-1.1),(-15,-1.1),(-15,1.1),(15,1.1),(15,22),(-15,22)])]; o=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
if __name__=='__main__':
    for n in sys.argv[1:]:
        reset(); c=Char(n); AR[n](c); c.mesh(rays=14); print(n,c.export(f'../arenes/{n}.bin'),flush=True); sol(n,f'../arenes/{n}.jpg',c)
        # aperçu
        for o in list(bpy.data.objects): 
            if o.type in('CAMERA','LIGHT'): bpy.data.objects.remove(o)
            elif o.type=='MESH': o.visible_camera=True
        s=bpy.data.objects.get('s'); im=bpy.data.images.load(os.path.abspath(f'../arenes/{n}.jpg')); sc,lamp=studio(520,820,10,(.5,.6,.75)); lamp('SUN',3,(-5,-6,9),(0,0,0)); camera((0,-27,27),(0,-1.5,0),40); shoot(sys.path[0]+f'/../../../../../tmp/claude-0/s/864889581358/scratchpad/ar_{n}.png' if False else f'/tmp/claude-0/s/864889581358/scratchpad/ar_{n}.png')
