"""Décors : python arenes.py nom... -> ../arenes/<nom>.jpg (sol rendu sous Cycles) + ../arenes/<nom>.bin (décor animé)"""
import sys; from base import *; from persos5 import text
import persos5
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

# ------------------------------------------------------------------ sols rendus
def sol(nom, path, c):
    m=bpy.data.materials.new('sol'); m.use_nodes=True; nt=m.node_tree; N=lambda t,**k:(lambda n:([setattr(n,a,v) for a,v in k.items()],n)[1])(nt.nodes.new('ShaderNode'+t)); L=nt.links.new; bs=nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=.95; bs.inputs['Specular IOR Level'].default_value=.1
    tc=N('TexCoord'); sep=N('SeparateXYZ'); L(tc.outputs['Object'],sep.inputs[0])
    def math_(op,a,b_=None,c_=None):
        n=N('Math',operation=op)
        for i,v in enumerate((a,b_,c_)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L(v,n.inputs[i])
        return n.outputs[0]
    def noise(sc,det=4,src=None,stretch=None):
        n=N('TexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; v=src or tc.outputs['Object']
        if stretch: mp=N('Mapping'); mp.inputs['Scale'].default_value=stretch; L(v,mp.inputs[0]); v=mp.outputs[0]
        L(v,n.inputs['Vector']); return n.outputs[0]
    def mixc(f,a,b_):
        n=N('Mix',data_type='RGBA'); [(s.__setattr__('default_value',(*lin(v),1)) if isinstance(v,str) else L(v,s)) for s,v in ((n.inputs[6],a),(n.inputs[7],b_))]; (L(f,n.inputs[0]) if not isinstance(f,(int,float)) else n.inputs[0].__setattr__('default_value',f)); return n.outputs[2]
    def ramp(f,lo,hi): n=N('MapRange'); n.inputs[1].default_value=lo; n.inputs[2].default_value=hi; n.interpolation_type='SMOOTHSTEP'; L(f,n.inputs[0]); return n.outputs[0]
    ns=noise(1.4,5); ax=math_('ABSOLUTE',sep.outputs[0]); ay=math_('ABSOLUTE',sep.outputs[1]); wob=math_('MULTIPLY',math_('SUBTRACT',ns,.5),.55); dl=math_('ADD',math_('ABSOLUTE',math_('SUBTRACT',ax,5.5)),wob); lane=math_('SUBTRACT',1.,ramp(dl,1.15,1.4)); cr=math_('ADD',math_('ABSOLUTE',math_('SUBTRACT',ay,9.5)),wob); lane=math_('MAXIMUM',lane,math_('MULTIPLY',math_('SUBTRACT',1.,ramp(cr,1.15,1.4)),math_('SUBTRACT',1.,ramp(ax,5.4,5.6)))); lane=math_('MULTIPLY',lane,math_('SUBTRACT',1.,ramp(ay,12.2,12.8)))
    inside=math_('MULTIPLY',math_('SUBTRACT',1.,ramp(ax,9.0,9.25)),math_('SUBTRACT',1.,ramp(ay,16.2,16.5))); chk=N('TexChecker'); chk.inputs['Scale'].default_value=1.; L(tc.outputs['Object'],chk.inputs[0]); H=None
    def voro(sc,rough=0): 
        a=N('TexVoronoi',feature='F1'); d_=N('TexVoronoi',feature='DISTANCE_TO_EDGE'); 
        for n in (a,d_): n.inputs['Scale'].default_value=sc; n.inputs['Randomness'].default_value=.72; L(tc.outputs['Object'],n.inputs['Vector'])
        s_=N('SeparateColor'); L(a.outputs['Color'],s_.inputs[0]); return s_.outputs[0],d_.outputs['Distance']
    def brick(w,h,mort,rot=0,off=.5):
        n=N('TexBrick'); n.inputs['Scale'].default_value=1; n.inputs['Brick Width'].default_value=w; n.inputs['Row Height'].default_value=h; n.inputs['Mortar Size'].default_value=mort; n.inputs['Mortar Smooth'].default_value=.6; n.offset=off; mp=N('Mapping'); mp.inputs['Rotation'].default_value=(0,0,rad(rot)); L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],n.inputs['Vector']); n.inputs['Color1'].default_value=(0,0,0,1); n.inputs['Color2'].default_value=(1,1,1,1); n.inputs['Mortar'].default_value=(.5,.5,.5,1); s_=N('SeparateColor'); L(n.outputs[0],s_.inputs[0]); return s_.outputs[0],n.outputs['Fac']
    if nom=='marche':
        r1,e1=voro(2.3); r2,e2=brick(.95,.62,.035); a=mixc(r1,'#a89878','#c9b996'); a=mixc(ramp(noise(.35,3),.42,.62),a,mixc(r1,'#8fa05a','#b0b070')); a=mixc(ramp(e1,.0,.07),'#7a7a4a',a); c2=mixc(r2,'#dcc8a4','#eedcb8'); c2=mixc(e2,c2,'#9a8a68'); col=mixc(lane,a,c2); H=math_('ADD',math_('MULTIPLY',ramp(e1,0,.12),math_('SUBTRACT',1.,lane)),math_('MULTIPLY',math_('SUBTRACT',1.,e2),lane)); out=mixc(r1,'#94886e','#ada084'); out=mixc(ramp(e1,0,.07),'#5a5a44',out); chkf=.07
    elif nom=='cuisine':
        cx=math_('GREATER_THAN',math_('FRACT',math_('MULTIPLY',sep.outputs[0],.5)),.5); cy=math_('GREATER_THAN',math_('FRACT',math_('MULTIPLY',sep.outputs[1],.5)),.5); s_=math_('MULTIPLY',math_('ADD',cx,cy),.5); a=mixc(s_,'#fbf4e6','#d8514a'); w1=N('TexWave',wave_type='BANDS',bands_direction='X'); w2=N('TexWave',wave_type='BANDS',bands_direction='Y'); [(n.inputs['Scale'].__setattr__('default_value',6.),L(tc.outputs['Object'],n.inputs['Vector'])) for n in (w1,w2)]; H=math_('MULTIPLY',math_('ADD',w1.outputs['Fac'],w2.outputs['Fac']),.35); r2,e2=brick(9,.42,.02,90,.3); gr=noise(3,6,None,(1,.12,1)); wd=mixc(gr,'#d9a866','#a8703a'); wd=mixc(r2,wd,mixc(gr,'#e8bb7c','#b8803f')); wd=mixc(e2,wd,'#6a4020'); col=mixc(math_('MULTIPLY',lane,.0),a,wd); col=mixc(math_('MULTIPLY',lane,.55),col,'#fff3dc'); out=wd; chkf=.0
    elif nom=='toits':
        r2,e2=brick(5.2,1.25,.045,90,.5); a=mixc(r2,'#74849e','#8696b0'); a=mixc(math_('MULTIPLY',ramp(noise(.9,5),.45,.7),.35),a,'#5a7a88'); a=mixc(e2,a,'#3f4a62'); r3,e3=brick(.62,.30,.02,0,.5); tl=mixc(r3,'#a8604a','#c47a5c'); tl=mixc(e3,tl,'#5a3428'); col=mixc(lane,a,tl); H=math_('ADD',math_('MULTIPLY',e2,math_('SUBTRACT',1.2,lane)),math_('MULTIPLY',math_('SUBTRACT',1.,e3),lane)); out=mixc(r2,'#5c6a84','#6a7892'); out=mixc(e2,out,'#343e54'); chkf=.05
    elif nom=='plage':
        w=N('TexWave',wave_type='BANDS',bands_direction='Y'); w.inputs['Scale'].default_value=1.1; w.inputs['Distortion'].default_value=5; w.inputs['Detail Scale'].default_value=1.2; L(tc.outputs['Object'],w.inputs['Vector']); a=mixc(ns,'#ecd29a','#f6e4b8'); a=mixc(math_('MULTIPLY',w.outputs['Fac'],.35),a,'#d8b878'); a=mixc(math_('MULTIPLY',ramp(noise(28,2),.66,.72),.6),a,'#fffaf0'); a=mixc(math_('SUBTRACT',1.,ramp(math_('ADD',ay,wob),1.3,2.3)),a,'#c4a064'); r2,e2=brick(2.4,.36,.02,0,.37); gr=noise(4,6,None,(.15,1,1)); wd=mixc(gr,'#d9b888','#b08a58'); wd=mixc(r2,wd,'#e4cba0'); wd=mixc(e2,wd,'#7a5a34'); col=mixc(lane,a,wd); H=math_('ADD',math_('MULTIPLY',w.outputs['Fac'],.5),math_('MULTIPLY',math_('SUBTRACT',1.,e2),lane)); out=a; chkf=.05
    elif nom=='foire':
        r2,e2=brick(3.2,.44,.022,0,.37); gr=noise(4,6,None,(.15,1,1)); wd=mixc(gr,'#7a5a86','#5f4470'); wd=mixc(r2,wd,'#8a6a98'); wd=mixc(e2,wd,'#38284a'); rr_=math_('SQRT',math_('ADD',math_('MULTIPLY',sep.outputs[0],sep.outputs[0]),math_('POWER',math_('SUBTRACT',ay,9.5),2.))); an=math_('ARCTAN2',math_('SUBTRACT',ay,9.5),sep.outputs[0]); st=math_('ADD',2.6,math_('MULTIPLY',math_('SINE',math_('MULTIPLY',an,5.)),.75)); star_=math_('SUBTRACT',1.,ramp(math_('SUBTRACT',rr_,st),-.03,.05)); ring=math_('MULTIPLY',ramp(rr_,3.75,3.8),math_('SUBTRACT',1.,ramp(rr_,4.0,4.05))); ln=mixc(gr,'#f0c878','#d8a450'); ln=mixc(r2,ln,'#f8d890'); ln=mixc(e2,ln,'#8a5a30'); col=mixc(math_('MULTIPLY',ramp(math_('FRACT',math_('MULTIPLY',math_('ADD',sep.outputs[0],sep.outputs[1]),.25)),.49,.51),.18),wd,'#d86a9a'); col=mixc(lane,col,ln); col=mixc(math_('MULTIPLY',math_('MAXIMUM',star_,ring),.72),col,'#ffd85a'); H=math_('SUBTRACT',1.,e2); out=mixc(e2,mixc(gr,'#4a3a5c','#5a4870'),'#2a2038'); chkf=.04
    else:
        a=mixc(ns,'#dfeefa','#fbfdff'); a=mixc(math_('MULTIPLY',ramp(noise(.5,3),.45,.65),.5),a,'#c4dcf0'); w=N('TexWave',wave_type='BANDS',bands_direction='X'); w.inputs['Scale'].default_value=2.2; w.inputs['Distortion'].default_value=.6; L(tc.outputs['Object'],w.inputs['Vector']); tr_=mixc(w.outputs['Fac'],'#a8c4de','#e4f0fa'); col=mixc(math_('MULTIPLY',lane,.8),a,tr_); H=math_('ADD',math_('MULTIPLY',ns,1.5),math_('MULTIPLY',math_('MULTIPLY',w.outputs['Fac'],lane),.8)); out=mixc(ns,'#e8f4fc','#ffffff'); chkf=.06
    if chkf: col=mixc(math_('MULTIPLY',chk.outputs['Fac'],chkf),col,'#ffffff')
    edge=math_('MULTIPLY',inside,1.); fin=mixc(edge,out,col); L(fin,bs.inputs['Base Color']); bp=N('Bump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.06; L(H,bp.inputs['Height']); L(bp.outputs[0],bs.inputs['Normal'])
    me=bpy.data.meshes.new('s'); me.from_pydata([(-15,-22,0),(15,-22,0),(15,22,0),(-15,22,0)],[],[(0,1,2,3)]); o=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    pr=c.posed(); pr.visible_camera=False
    sc,lamp=studio(1050,1540,40,(.8,.84,.9)); sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=0; lamp('SUN',1.15,(-5,-4,9),(0,0,0),col=(1,.95,.88)); camera((0,0,30),(0,.0001,0),ortho=44); shoot(path,84)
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
