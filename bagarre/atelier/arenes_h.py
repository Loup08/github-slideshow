"""Lieux de Bagarre Funèbre : python arenes_h.py asile marais theatre -> ../arenes/<nom>.bin (les sols viennent de sols.js)"""
import sys; from arenes import *; import kit; kit.Q=.40; from arenes import AR
CO=lambda c,G_:(lambda g,k,bn=b,ro=.9,me=0,**kw:c.add(G_(g),k,bn,ro,me,**kw))
def ici(x,y,z=0,rz=0,s=1,incl=0): return lambda g:g.sc(s).rot('y',incl).rot('z',rz).at(x,y,z)
def gens(c,faire,seed=8,ecart=1.12,cotes=True):
    """le public, sur quatre os : faire(ajoute, rng, i) dessine une personne tournée vers -y"""
    r=rnd(seed); B=[c.bone(f'pub{i}',b,(0,0,0)) for i in range(4)]; P=[(x,17.95,0) for x in np.arange(-8.6,8.8,ecart)]+[(x,-17.95,180) for x in np.arange(-8.6,8.8,ecart)]+([(s*10.5,y,s*-90) for s in (1,-1) for y in (12.2,9.0,4.2,-5.6,-10.8)] if cotes else [])
    for i,(x,y,rz) in enumerate(P):
        G_=ici(x+r.uniform(-.14,.14),y+r.uniform(-.1,.1),0,rz+r.uniform(-9,9),.95+.25*r.random()); bn=B[(i*7+i//3)%4]; faire(lambda g,k,ro=.9,me=0,**kw:c.add(G_(g),k,bn,ro,me,**kw),r,i)
    return lambda u,k=4,a=.05:{f'pub{i}_p':(0,0,a*sin(2*pi*(u*k/2+i/4))) for i in range(4)}|{f'pub{i}':(0,0,0) for i in range(4)}

# ------------------------------------------------------------------ L'ASILE
def lit(c,x,y,rz=0,corps=0,seed=0,s=1.25):
    r=rnd(seed+70); A=CO(c,ici(x,y,0,rz,s)); fe='#9aa29c'
    for sy,h in ((1,.95),(-1,.70)):
        A(tube([(-.42,sy*.95,0),(-.42,sy*.95,h*.8),(-.30,sy*.95,h),(.30,sy*.95,h),(.42,sy*.95,h*.8),(.42,sy*.95,0)],.032,6,16),fe,b,.4,.7); [A(cyl(.016,h*.62,.002,5).at(o,sy*.95,h*.62),fe,b,.4,.7) for o in (-.22,0,.22)]
    [A(box(.05,1.9,.05,.01,1).at(s_*.42,0,.36),fe,b,.4,.7) for s_ in (1,-1)]; A(box(.80,1.8,.16,.05).at(0,0,.46),'#c9c6b4',b,.95,noise=.06); A(box(.52,.34,.11,.05).at(0,.68,.58),'#dcd9c8',b,.95)
    if corps:   # quelqu'un sous le drap
        A(loft([(.94,.02,.02,0,.60),(.80,.15,.15,0,.63),(.62,.17,.15,0,.63),(.46,.26,.15,0,.60),(.05,.27,.19,0,.61),(-.35,.22,.14,0,.60),(-.72,.16,.13,0,.60),(-.90,.17,.20,0,.63),(-.96,.02,.02,0,.62)],16,3).fn(lambda px,py,pz:(px,pz,py)),'#e6e3d6',b,.95,noise=.05)
        [A(tube([(s_*.09,-.92,.62),(s_*.11,-1.06,.66),(s_*.12,-1.07,.80)],[.055,.05,.028],7,6),'#8f9a88',b,.8) for s_ in (1,-1)]; A(sph(.13,.17,.03,10,6).at(.05,.10,.795),'#7a1a1c',b,.6)
    else: A(sph(.22,.30,.02,11,6).at(-.05,-.1,.545),'#6a2a22',b,.8)
    for y_ in (.32,-.42): A(box(.90,.09,.20 if corps else .035,.015,1).at(0,y_,.62 if corps else .555),'#5a3a26',b,.7); A(box(.10,.11,.03,.005,1).at(.18,y_,.74 if corps else .585),'#c9b060',b,.3,.8)
def asile(c):
    r=rnd(31); fe='#7d8680'; br1,br2='#7a5a50','#573e38'
    berges(c,'#9aa29a','#747c74',w=.42)
    for i in range(16): x=-14+1.9*i; (abs(abs(x)-5.5)>1.8) and [c.add(cyl(.10,.34,.01,9).rot('x',90).at(x,s*1.02,-.10),'#2b302c',b,.6,.4) for s in (1,-1)]      # évacuations
    for x in (-5.5,5.5):   # ponts : quatre portes de cellule posées en travers
        for q_,z_ in ((-.67,.09),(.67,.13)):
            G_=ici(x+q_,0,z_,r.uniform(-2.2,2.2)); A=CO(c,G_); A(box(1.27,2.95,.12,.03),mix('#8c9a90','#66726a',r.random()),b,.6,.3,noise=.05); [A(box(1.29,.13,.05,.01,1).at(0,y,.075),'#4c5650',b,.5,.6) for y in (-1.15,0,1.15)]; [A(sph(.035,seg=6,ring=4).at(o,y,.105),'#aab2aa',b,.4,.7) for y in (-1.15,0,1.15) for o in (-.5,-.17,.17,.5)]
            A(box(.56,.36,.04,.01,1).at(0,.62,.065),'#0d0f0e',b); [A(cyl(.022,.36,.003,5).rot('x',90).at(o,.62,.10),'#aab2aa',b,.4,.7) for o in (-.18,-.06,.06,.18)]; A(tube([(.44,-.45,.07),(.46,-.45,.16),(.46,-.22,.16),(.44,-.22,.07)],.022,5,8),'#c0c4ba',b,.35,.8); [A(box(.018,.44,.012,.002,1).rot('z',k).at(-.28+j*.09,-.62,.066),'#d8d4c0',b) for j,k in enumerate((4,-3,5,-2,58))]
        for s in (1,-1):
            c.add(tube([(x+s*1.42,-1.5,.56),(x+s*1.42,0,.53),(x+s*1.42,1.5,.56)],.035,6,8),fe,b,.4,.7); c.add(tube([(x+s*1.42,-1.5,.30),(x+s*1.42,1.5,.30)],.028,6,4),fe,b,.4,.7)
            for y in (-1.5,1.5): c.add(cyl(.05,.75,.01,7).at(x+s*1.42,y,.34),fe,b,.4,.7); c.add(cyl(.11,.05,.01,8).at(x+s*1.42,y,.72),'#4c5650',b,.5,.6); c.add(sph(.10,.10,.13,9,7).at(x+s*1.42,y,.84),'#e8ffd0',b,.1,emit=.95)
    def cage(x,y,z): c.add(cyl(.17,.08,.01,8).at(x,y,z+.02),'#4c5650',b,.5,.6); c.add(sph(.12,.12,.16,9,7).at(x,y,z+.22),'#eaffd8',b,.1,emit=1); [c.add(tube([(x+.15*cos(a),y+.15*sin(a),z+.04),(x+.17*cos(a),y+.17*sin(a),z+.24),(x+.02*cos(a),y+.02*sin(a),z+.46)],.014,4,5),'#4c5650',b,.5,.6) for a in np.linspace(0,2*pi,7)[:-1]]
    muret(c,br1,br2,'#8f8c80',.46,.95,1.12,orn=cage)
    def barbele(x0,y0,x1,y1,sd):      # poteaux penchés vers l'intérieur, deux fils et leurs piquants
        q=rnd(sd); L=math.hypot(x1-x0,y1-y0); d=((x1-x0)/L,(y1-y0)/L); n=max(2,round(L/2.1)); P=lambda t,z,e=0:(x0+d[0]*t-d[1]*e,y0+d[1]*t+d[0]*e,z)
        for i in range(1,n): c.add(tube([P(L*i/n,.5),P(L*i/n+q.normal()*.03,.98)],.032,5,3),fe,b,.5,.6)
        for z in (.72,.94):
            m=n*2+1; pts=[P(L*i/(m-1),z-(.05 if i%3 else 0)+q.normal()*.012) for i in range(m)]; c.add(tube(pts,.015,3,m),'#aab2aa',b,.4,.7)
            for i in range(int(L/.60)): t=.2+.60*i; a=q.uniform(0,90); [c.add(tube([(-.085,0,0),(.085,0,0)],.011,3,2,'flat').rot('y',a+k).rot('z',math.degrees(math.atan2(d[1],d[0]))+35).at(*P(t,z-.03)),'#c8cec4',b,.4,.7) for k in (0,90)]
    for sx in (1,-1):
        for sy in (1,-1): barbele(sx*9.52,sy*2.1,sx*9.52,sy*16.5,int(5+sx+2*sy))
    barbele(-9.0,16.95,9.0,16.95,3); barbele(-9.0,-16.95,9.0,-16.95,4)
    # lits, potences, fauteuil qui roule tout seul
    for i,(x,y,rz,k) in enumerate(((12.4,14.6,84,1),(-12.3,13.4,-96,0),(12.5,9.6,97,1),(-12.5,6.2,-82,1),(-12.4,-4.4,-93,0),(12.5,-7.8,80,1),(-12.4,-12.6,-85,0))): lit(c,x,y,rz,k,i)
    for x,y in ((11.2,12.6),(-11.1,8.3),(11.3,-6.2),(-11.0,-12.4)): A=CO(c,ici(x,y,0,0,1.25)); A(cyl(.022,1.7,.003,6).at(0,0,.85),fe,b,.4,.7); [A(tube([(0,0,.06),(.26*cos(a),.26*sin(a),.03)],.022,5,3),fe,b,.4,.7) for a in (0,2.1,4.2)]; A(tube([(-.18,0,1.66),(0,0,1.72),(.18,0,1.66)],.018,5,6),fe,b,.4,.7); A(loft([(1.28,.07,.03,.17),(1.34,.09,.04,.17),(1.56,.08,.04,.17),(1.62,.02,.02,.17)],10,2),'#b8202a',b,.2,emit=.35); A(tube([(.17,0,1.28),(.20,.02,.9),(.05,.05,.62),(.22,-.10,.30)],.010,4,10),'#8a1a20',b,.3)
    fr=c.bone('roule',b,(-11.2,2.9,0)); A=CO(c,ici(-11.2,2.9,0,62,1.3)); wo='#4a3428'
    for s in (1,-1): A(torus(.36,.026,20,5).rot('y',90).at(s*.33,.08,.38),fe,fr,.4,.7); [A(tube([(s*.33,.08,.38),(s*.33,.08+.35*cos(a),.38+.35*sin(a))],.009,4,2),fe,fr,.4,.7) for a in np.linspace(0,2*pi,9)[:-1]]; A(torus(.10,.022,10,5).rot('y',90).at(s*.24,-.42,.12),fe,fr,.4,.7); A(tube([(s*.27,.30,1.12),(s*.27,.24,1.02),(s*.27,.20,.48),(s*.27,-.30,.46),(s*.24,-.44,.14)],.022,5,12),fe,fr,.4,.7); A(box(.05,.42,.04,.01,1).at(s*.30,-.04,.72),wo,fr,.7)
    A(box(.50,.50,.06,.02,1).at(0,-.05,.48),wo,fr,.8); A(box(.50,.05,.52,.02,1).rot('x',-6).at(0,.24,.80),wo,fr,.8); [A(box(.52,.08,.05,.01,1).at(0,.18,z),'#a89a70',fr,.7) for z in (.70,.92)]
    # deux bobines à étincelles
    for s in (1,-1):
        A=CO(c,ici(s*12.0,.0+s*7.8,0,0,1.2)); A(cyl(.55,.30,.04,10).at(0,0,.15),'#4c5650',b,.5,.6); [A(torus(.34-.03*i,.06,16,5).at(0,0,.42+.20*i),'#c8b48a' if i%2 else '#8a4a2a',b,.3,.3) for i in range(7)]; A(cyl(.20,1.5,.02,9).at(0,0,1.0),'#2f3632',b,.5,.6); A(torus(.34,.10,18,7).at(0,0,1.86),'#c4ccc4',b,.2,.9); A(sph(.15,seg=10,ring=8).at(0,0,2.06),'#d8f4ff',b,.1,emit=1)
    # le bâtiment, au fond : deux rangs de fenêtres à barreaux, une horloge arrêtée
    X,Y=0,21.4; mu,mu2='#5e4a44','#463733'; c.add(box(19.5,2.4,4.7,.05).at(X,Y,2.35),mu,b,.95,noise=.04); c.add(box(19.9,2.7,.24,.03).at(X,Y,4.75),'#8f8c80',b,.9); c.add(box(19.7,2.5,.16,.02).at(X,Y,2.45),'#8f8c80',b,.9)
    c.add(extr([(-9.9,0),(9.9,0),(9.0,1.25),(-9.0,1.25)],2.5,.04).at(X,Y,4.86),'#33383c',b,.8); [c.add(box(.62,.62,1.5,.03).at(o,Y+.3,6.2),mu2,b,.95) for o in (-7.4,-3.9,3.9,7.4)]
    for i in range(8):
        for j in range(2):
            x=(-8.3,-6.3,-4.3,-2.5,2.5,4.3,6.3,8.3)[i]; z=1.38+j*2.15; on=(i*3+j*5)%7 in(0,2,3); c.add(box(1.10,.10,1.42,.03).at(x,Y-1.20,z),'#8f8c80',b,.9); c.add(box(.86,.06,1.18,.01,1).at(x,Y-1.25,z),'#e4ff9c' if on else '#101412',b,.3,emit=.85 if on else 0); [c.add(cyl(.026,1.2,.003,5).at(x+o,Y-1.36,z),'#20262a',b,.5,.6) for o in (-.30,-.10,.10,.30)]; c.add(box(.92,.05,.05,.005,1).at(x,Y-1.36,z+.02),'#20262a',b,.5,.6)
            if on:     # quelqu'un regarde
                bn=c.bone(f'om{i}{j}',b,(x,Y-1.30,z-.6)); c.add(loft([(z-.58,.30,.012),(z-.20,.26,.012),(z-.08,.10,.012),(z+.06,.15,.012),(z+.24,.13,.012),(z+.32,.02,.004)],12,3).at(x,Y-1.305,0),'#07090a',bn); [c.add(tube([(x+s*.24,Y-1.31,z-.3),(x+s*.34,Y-1.40,z+.02),(x+s*.30,Y-1.42,z+.22)],[.05,.04,.045],6,6),'#8f9a88' if (i+j)%2 else '#07090a',bn,.8) for s in (1,-1)]
    c.add(box(3.1,2.9,6.0,.05).at(X,Y-.15,3.0),mu2,b,.95,noise=.04); c.add(extr([(-1.8,0),(1.8,0),(0,1.7)],3.0,.05).at(X,Y-.15,6.0),'#33383c',b,.8); arc=[(-.75,0),(.75,0),(.75,1.35),(.44,1.85),(0,2.05),(-.44,1.85),(-.75,1.35)]; c.add(extr([(x*1.22,z*1.08) for x,z in arc],.18,.03).at(X,Y-1.62,0),'#8f8c80',b,.9); c.add(extr(arc,.10,.02).at(X,Y-1.74,0),'#0b0e0d',b,.8)
    c.add(torus(.66,.09,24,6).rot('x',90).at(X,Y-1.64,5.05),'#8f8c80',b,.8); c.add(cyl(.62,.05,.005,24).rot('x',90).at(X,Y-1.62,5.05),'#f0ffd0',b,.2,emit=.9); [c.add(box(.035,.03,.14,.003,1).rot('y',30*a).at(X+.50*sin(pi*a/6),Y-1.67,5.05+.50*cos(pi*a/6)),'#14181a',b) for a in range(12)]; tr=c.bone('trot',b,(X,Y-1.70,5.05)); c.add(box(.05,.03,.36,.004,1).rot('y',-50).at(X-.12,Y-1.69,5.15),'#14181a',b); c.add(box(.035,.03,.48,.004,1).at(X,Y-1.71,5.27),'#a01820',tr)
    c.add(box(2.7,.10,.44,.02).at(X,Y-1.66,3.05),'#c9c4b0',b,.8); c.add(text('SAINT-ANGE',.34,.03).at(X,Y-1.74,3.05),'#1a1614',b)
    [arbremort(c,*a) for a in ((-13.6,17.4,4.2,1.2,1,'#4a4046',1),(13.4,17.8,3.8,1.1,2,'#4a4046',0),(13.6,-3.0,3.4,1.,3,'#4a4046',0),(-13.8,-12.0,3.6,1.,5,'#4a4046',1))]
    def malade(A,r,i):     # chemise de nuit, cheveux devant la figure, ou camisole
        k=['#dad8c8','#c8ccbc','#d4cbb4'][i%3]; pe='#9ba692'; cam=i%3==1; A(loft([(0,.26,.22),(.30,.24,.19),(.62,.19,.14),(.78,.20,.13),(.90,.09,.08),(.96,.05,.05)],12,2),k,.95,noise=.05); A(sph(.125,.135,.155,11,8).at(0,-.02,1.06),pe,.8)
        if cam: A(tube([(-.21,0,.80),(-.26,-.14,.62),(-.02,-.22,.58),(.20,-.12,.60)],[.075,.07,.06,.05],7,10),k,.95); A(tube([(.21,0,.80),(.26,-.15,.60),(.02,-.24,.52),(-.20,-.12,.55)],[.075,.07,.06,.05],7,10),k,.95); [A(box(.44,.04,.04,.006,1).at(0,-.17,z),'#5a3a26',.7) for z in (.42,.70)]
        else: [A(tube([(s*.19,0,.80),(s*.25,-.04,.55),(s*.22,-.16,.36)],[.065,.055,.04],7,8),pe if s>0 else k,.9) for s in (1,-1)]
        if i%4!=2: [A(tube([(.10*cos(a),-.02+.11*sin(a),1.19),(.155*cos(a),-.02+.165*sin(a),1.06),(.15*cos(a),-.03+.16*sin(a),.74+.10*(j%3))],[.035,.032,.008],5,7),'#2a2622',.6) for j,a in enumerate(np.linspace(-1.05*pi,.05*pi,7)) if not(i%2 and j in(2,3,4))]
        if i%2 or i%4==2: [A(sph(.024,.012,.024,7,5).at(s*.05,-.150,1.08),'#f4ffe0',.1,emit=1) for s in (1,-1)]; A(sph(.030,.012,.045,7,5).at(0,-.142,.985),'#0c0a0a')
    w=gens(c,malade,5); om=[n for n in c.bones if n.startswith('om')]
    c.bake('idle',6.0,lambda u:{**w(u),'roule_p':(.42*sin(2*pi*u),.22*sin(2*pi*u),0),'trot':(0,6*round(6*(u*4%1))/6-(6 if u>.5 else 0)*0,0),**{n:(0,5*sin(2*pi*(u+i*.21)),0) for i,n in enumerate(om)},**{n:(1.6*sin(2*pi*u+i),1.6*sin(4*pi*u+i*2),0) for i,n in enumerate(c.jig)}},True,fps=12)

# ------------------------------------------------------------------ LE MARAIS
def marais(c):
    r=rnd(52); bo,bo2='#a8926c','#6e5e48'; vase='#4a4638'; os_='#d2c8a8'; roseau='#8a8a5c'
    for s in (1,-1):    # berge de vase, racines et crânes de bêtes
        for i in range(34): x=-15+.92*i+r.uniform(-.2,.2); c.add(sph(.62+.25*r.random(),.34,.20,10,6).at(x,s*(1.22+.1*r.random()),-.06),mix(vase,'#33302a',r.random()),b,.98,noise=.06)
        for i in range(13): x=-13.5+2.2*i+r.uniform(-.5,.5); (abs(abs(x)-5.5)>1.9) and c.add(tube([(x-.4,s*1.7,.04),(x-.1,s*1.35,.20),(x+.2,s*1.08,.02),(x+.35,s*.92,-.30)],[.09,.085,.065,.03],6,9),bo2,b,.95)
    for x in (-5.5,5.5):   # ponts : troncs liés à la corde
        for i in range(6): q_=-1.10+.44*i; g=tube([(q_+r.uniform(-.04,.04),-1.62-.15*r.random(),.02),(q_,-.5,.08+.03*r.random()),(q_+r.uniform(-.03,.03),.6,.07),(q_,1.62+.15*r.random(),.02)],[.205,.22,.215,.19],9,9); c.add(g.at(x,0,0),mix(bo,bo2,r.random()),b,.95,noise=.05); [c.add(cyl(.15,.02,.003,9).rot('x',90).at(x+q_,s*1.72,.02),'#a08a64',b,.9) for s in (1,-1)]
        for y in (-1.05,1.05): [c.add(tube([(x-1.36,y+o,.02),(x-1.1,y+o,.26),(x,y+o,.30),(x+1.1,y+o,.26),(x+1.36,y+o,.02)],.032,5,14),'#b8a878',b,.95) for o in (-.06,.03)]
        for s in (1,-1):
            c.add(tube([(x+s*1.46,-1.5,.62),(x+s*1.46,-.75,.46),(x+s*1.46,0,.60),(x+s*1.46,.75,.44),(x+s*1.46,1.5,.62)],.026,5,14),'#b8a878',b,.95)
            for j,y in enumerate((-1.5,0,1.5)): c.add(tube([(x+s*1.46,y,-.1),(x+s*1.47,y,.4),(x+s*1.45,y,.78)],[.075,.07,.055],7,4),bo2,b,.95); (y!=0) and (c.add(tube([(x+s*1.46,y,.72),(x+s*1.60,y,.76),(x+s*1.66,y,.68)],.018,4,5),bo2,b),c.add(cyl(.09,.20,.01,7).at(x+s*1.66,y,.54),'#b4ffd0',b,.1,emit=1),c.add(cone(.12,.10,7).at(x+s*1.66,y,.69),'#2f3230',b,.6,.4))
    # palissade : pieux taillés, inégaux, un lien de corde
    def totem(x,y,z):    # tête de bête sur le poteau d'angle
        c.add(sph(.16,.20,.13,10,7).at(x,y,z+.16),os_,b,.8); sy=-1 if y>0 else 1; c.add(loft([(0,.11,.09),(.20,.08,.06),(.34,.05,.04),(.36,.01,.01)],9,2).rot('x',90*(1 if sy<0 else -1)).at(x,y+sy*.10,z+.10),os_,b,.8); [c.add(sph(.045,.03,.045,7,5).at(x+s*.09,y+sy*.16,z+.19),'#9affc8',b,.1,emit=1) for s in (1,-1)]; [c.add(tube([(x+s*.12,y,z+.24),(x+s*.34,y-sy*.05,z+.34),(x+s*.40,y+sy*.02,z+.60),(x+s*.30,y+sy*.10,z+.72)],[.05,.045,.03,.006],6,9),'#8a7a5c',b,.7) for s in (1,-1)]
    def pieux(x0,y0,x1,y1,sd):
        q=rnd(sd); L=math.hypot(x1-x0,y1-y0); n=int(L/.40)
        for i in range(n+1):
            if q.random()<.05: continue
            t=i/n; h=q.uniform(.55,.95); x=x0+(x1-x0)*t+q.uniform(-.05,.05); y=y0+(y1-y0)*t+q.uniform(-.05,.05); rr=q.uniform(.13,.18); k=mix(bo,bo2,q.random()); a=(q.uniform(-.09,.09),q.uniform(-.09,.09)); c.add(tube([(x,y,-.08),(x+a[0]*.5,y+a[1]*.5,h*.5),(x+a[0],y+a[1],h),(x+a[0]*1.2,y+a[1]*1.2,h+.26)],[rr,rr*.98,rr*.92,.012],7,5,'flat'),k,b,.95)
        [c.add(tube([(x0+(x1-x0)*j/8+(q.uniform(-.16,.16) if y0!=y1 else 0),y0+(y1-y0)*j/8+(q.uniform(-.16,.16) if x0!=x1 else 0),.44+q.uniform(-.05,.05)) for j in range(9)],.035,5,26),'#b8a878',b,.95) for _ in (0,1)]
    for sx in (1,-1):
        for sy in (1,-1): pieux(sx*9.52,sy*2.0,sx*9.52,sy*16.6,int(9+sx+2*sy))
    for sy in (1,-1): pieux(-9.1,sy*16.95,9.1,sy*16.95,21+sy)
    for sx in (1,-1):
        for y in (16.95,1.62,-1.62,-16.95): c.add(tube([(sx*9.52,y,-.1),(sx*9.50,y,.5),(sx*9.54,y,1.06)],[.27,.24,.22],9,5),bo2,b,.95); [c.add(torus(.25,.028,12,4).at(sx*9.52,y,z),'#b8a878',b,.95) for z in (.62,.70)]; totem(sx*9.52,y,1.04)
    # roseaux, nénuphars, mares, racines
    def roseaux(x,y,n=9,h=1.5):
        bn=c.jiggle(f'ros{len(c.order)}',b,(x,y,0),(0,0,h*.7),24,2,4)
        for i in range(n): a=r.uniform(0,6.3); d=.42*r.random(); hh=h*r.uniform(.6,1.1); px,py=x+d*cos(a),y+d*sin(a); q_=(.28*cos(a)*hh*.5,.28*sin(a)*hh*.5); c.add(tube([(px,py,0),(px+q_[0]*.4,py+q_[1]*.4,hh*.55),(px+q_[0],py+q_[1],hh)],[.030,.026,.005],4,5),mix(roseau,'#4c5036',r.random()),bn,.9); (i%3==0) and c.add(loft([(hh*.80,.01,.01),(hh*.84,.055,.055),(hh*1.02,.05,.05),(hh*1.05,.008,.008)],7,1).at(px+q_[0]*.9,py+q_[1]*.9,0),'#5a4028',bn,.95)
    for x,y in ((10.9,14.2),(-11.0,11.2),(11.2,8.4),(-10.8,4.6),(10.9,2.7),(-10.9,-3.0),(11.1,-4.8),(-11.3,-7.8),(10.8,-9.6),(-10.9,-13.8),(11.4,-15.4),(12.9,11.2),(-13.0,8.0),(13.2,-1.9),(-12.9,-11.0),(-8.2,18.9),(8.5,19.0),(4.9,18.7)): roseaux(x,y)
    for x,y,a in ((12.7,6.0,1.7),(-12.6,14.2,1.8),(-12.8,1.8,1.5),(12.6,-12.4,1.7),(-12.4,-5.4,1.6)):   # mares : quelqu'un y est
        c.add(cyl(a*.75,.05,.01,22).sc(1,1.3,1).at(x,y,.015),'#121a18',b,.1); [c.add(cyl(.26+.12*r.random(),.02,.004,10).at(x+a*.55*cos(k*2.1),y+a*.7*sin(k*2.1),.055),'#5f7a4a',b,.7) for k in range(4)]; A=CO(c,ici(x,y,.02,180*r.random(),1.5)); A(sph(.15,.17,.17,11,8).at(0,0,.07),'#8a9a8c',b,.6); [A(tube([(0,.05,.24),(.13*cos(t),.04+.15*sin(t),.14),(.34*cos(t),.04+.40*sin(t),.015)],[.03,.03,.012],5,7),'#1c221e',b,.4) for t in np.linspace(.1,pi-.1,7)]; [A(sph(.028,.02,.028,6,5).at(s*.06,-.155,.10),'#c8ffe0',b,.1,emit=1) for s in (1,-1)]
    for x,y,h,s,sd in ((-12.6,17.6,5.2,1.6,1),(12.9,16.0,4.8,1.5,2),(-13.2,5.2,4.6,1.4,3),(13.3,1.0,4.2,1.3,4),(13.0,-6.8,4.4,1.4,6),(-13.2,-8.9,4.4,1.4,7),(-12.6,-16.4,3.8,1.2,8),(12.6,-17.6,3.8,1.2,9)):
        arbremort(c,x,y,h,s,sd,'#4a463e',sd%2); [c.add(tube([(x,y,.55),(x+.5*cos(a),y+.5*sin(a),.42),(x+1.05*cos(a),y+1.05*sin(a),-.05)],[.13*s,.09*s,.04],6,7),'#4a463e',b,.95) for a in np.linspace(0,2*pi,7)[:-1]]; [c.add(tube([(x+o,y-.35,h*.72),(x+o+.04,y-.38,h*.52),(x+o-.02,y-.36,h*(.30+.1*r.random()))],[.05,.045,.006],5,6,flat=.5),'#7a8262',b,.95) for o in (-.8,-.5,.35,.75)]
    # feux follets
    F=[(10.9,11.4),(-11.2,9.0),(11.6,4.4),(-11.4,-1.2),(11.2,-11.2),(-11.2,-15.6),(-3.4,19.2),(3.0,19.6)]
    for i,(x,y) in enumerate(F): f=c.bone(f'fol{i}',b,(x,y,1.1)); c.add(loft([(-.12,.02,.02),(-.05,.12,.12),(.05,.11,.11),(.22,.05,.05),(.42,.006,.006)],9,2).at(x,y,1.1),'#a8ffd4',f,.1,emit=1)
    # la cabane sur pilotis
    X,Y=-3.9,21.6; A=CO(c,ici(X,Y,0,7,1.1)); [A(tube([(px,py,-.1),(px*.96,py*.96,1.5)],[.12,.10],7,3),bo2,b,.95) for px in (-1.6,-.2,1.5) for py in (-.9,.9)]; A(box(3.7,2.4,.14,.02).at(0,0,1.5),bo,b,.95)
    for i in range(12): A(box(.29,.07,1.72+.1*r.random(),.01,1).rot('y',r.uniform(-2,2)).at(-1.6+.29*i,-.98,2.42),mix(bo,bo2,r.random()),b,.95)
    A(box(3.2,1.8,1.7,.02).at(0,.02,2.4),'#2c2620',b,.95); A(box(.62,.06,.72,.01).at(.75,-1.03,2.5),'#ffe08a',b,.2,emit=1); [A(box(.66 if k else .05,.05,.05 if k else .76,.004,1).at(.75,-1.08,2.5),bo2,b) for k in (0,1)]; A(box(.78,.06,1.35,.01).at(-.65,-1.03,2.25),'#0c0b0a',b); [A(sph(.045,.03,.045,7,5).at(-.65+o,-1.07,2.62),'#ffe08a',b,.1,emit=1) for o in (-.10,.10)]
    for s in (1,-1): A(grid([np.array([(-2.05+.45*k,s*(-1.45+1.45*j/3)*1.0,3.10+1.35*(j/3)+.05*((k*7+j*3)%3)) for k in range(10)][::s]) for j in range(4)],False,False),'#6c6244',b,.98)
    [A(tube([(-1.9+.2*i,-1.45,3.12),(-1.88+.2*i,-1.56,2.86+.1*((i*5)%3))],[.035,.006],4,3),'#8a7e58',b,.98) for i in range(20)]; [A(tube([(-1.75+j*.03,-1.25,1.5),(-1.95+j*.03,-1.95,0)] if 0 else [(-.95+j*.6,-1.2,1.5),(-1.05+j*.6,-2.1,-.05)],.045,5,3),bo2,b,.95) for j in (0,1)]; [A(box(.62,.06,.06,.01,1).at(-.68-.02*i,-1.32-.18*i,1.28-.31*i),bo,b,.95) for i in range(4)]
    for i,o in enumerate((-1.75,.15,1.75)): bn=c.bone(f'pend{i}',b,tuple(ici(X,Y,0,7,1.1)(G(np.array([[o,-1.40,3.05]],float),[])).V[0])); A(tube([(o,-1.40,3.05),(o,-1.40,2.62)],.012,4,2),'#b8a878',bn); A(sph(.11,.13,.12,9,7).at(o,-1.40,2.54),os_,bn,.8); A(box(.12,.12,.07,.01,1).at(o,-1.45,2.43),os_,bn,.8); [A(sph(.032,.02,.032,6,5).at(o+q_*.045,-1.525,2.55),'#0c0a0a',bn) for q_ in (1,-1)]
    # le clocher englouti
    A=CO(c,ici(4.6,21.2,-.5,-14,1.15,13)); mu='#6e6a66'; A(box(2.0,2.0,3.8,.05).at(0,0,1.9),mu,b,.95,noise=.06); [A(box(2.16,2.16,.18,.03).at(0,0,z),'#8a8680',b,.9) for z in (1.7,3.75)]
    for k,rz in enumerate((0,90)): arc=[(-.42,0),(.42,0),(.42,.85),(.24,1.18),(0,1.30),(-.24,1.18),(-.42,.85)]; A(extr(arc,2.06,.01).rot('z',rz).at(0,0,2.1),'#0b0d0c',b)
    cl=c.bone('cloche',b,tuple(ici(4.6,21.2,-.5,-14,1.15,13)(G(np.array([[0,-.55,3.45]],float),[])).V[0])); A(lathe([(.001,0),(.12,-.02),(.18,-.24),(.31,-.55),(.34,-.62),(.001,-.58)],16).at(0,-.72,3.35),'#b08a3e',cl,.3,.85); A(sph(.07,seg=7,ring=5).at(0,-.72,2.70),'#2c2834',cl)
    A(lathe([(1.45,3.84),(.95,4.5),(.42,5.7),(.03,7.0)],4).rot('z',45),'#3c4044',b,.8); A(box(.07,.07,.8,.01).at(0,0,7.3),'#8a8680',b,.4,.7); A(box(.42,.07,.07,.01).at(0,0,7.42),'#8a8680',b,.4,.7); [c.add(sph(.9+.4*r.random(),.5,.24,12,6).at(4.6+1.5*cos(t),21.0+1.4*sin(t),.02),vase,b,.98) for t in np.linspace(0,2*pi,9)[:-1]]
    # une barque pourrie
    A=CO(c,ici(11.9,12.9,.10,25,1.2,18)); A(loft([(-1.5,.02,.02,0,.42),(-1.2,.26,.20,0,.30),(-.5,.42,.30,0,.24),(.4,.42,.30,0,.24),(1.2,.24,.20,0,.30),(1.5,.02,.02,0,.42)],14,3).fn(lambda px,py,pz:(px,pz,min(py,.36))),bo2,b,.95); A(sph(.34,1.05,.02,14,6).at(0,0,.37),'#14100c',b); [A(box(.74,.14,.04,.01,1).at(0,y,.38),bo,b,.95) for y in (-.5,.35)]
    def noye(A,r,i):      # sortis de la vase jusqu'à la poitrine
        pe=['#8a9a8c','#7e8e86','#9aa090'][i%3]; A(loft([(-.05,.24,.18),(.24,.27,.17),(.40,.25,.14),(.50,.09,.08),(.60,.06,.06)],12,2),pe if i%2 else '#5c5a48',.7,noise=.05); A(sph(.14,.15,.175,12,9).at(0,-.02,.72),pe,.6); [A(sph(.034,.02,.034,7,5).at(s*.055,-.155,.74),'#c8ffe0',.1,emit=1) for s in (1,-1)]; A(sph(.042,.02,.055,8,6).at(0,-.145,.625),'#0a0c0b')
        [A(tube([(.10*cos(a),.02+.10*sin(a),.87),(.165*cos(a),.01+.17*sin(a),.72),(.17*cos(a),-.02+.19*sin(a),.38+.12*(j%2))],[.036,.032,.007],5,7),'#1c221e',.4) for j,a in enumerate(np.linspace(-.15*pi,1.15*pi,8))]
        if i%3==0: A(tube([(.24,0,.40),(.34,-.14,.30),(.26,-.34,.36)],[.06,.05,.035],7,8),pe,.7); [A(tube([(.26+o*.03,-.34,.36),(.26+o*.055,-.43,.38),(.26+o*.06,-.48,.33)],[.016,.013,.006],4,5),pe,.7) for o in (-1.4,-.5,.5,1.4)]
    w=gens(c,noye,6)
    c.bake('idle',6.0,lambda u:{**w(u,4,.09),'cloche':(0,20*sin(2*pi*u*2),0),**{f'fol{i}_p':(.45*sin(2*pi*(u+i*.17)),.35*sin(2*pi*(2*u+i*.3)),.30*sin(2*pi*(u*2+i*.23))) for i in range(len(F))},**{f'fol{i}':(0,0,0) for i in range(len(F))},**{f'pend{i}':(0,9*sin(2*pi*(2*u+i*.3)),0) for i in range(3)},**{n:(2.2*sin(2*pi*u+i),2.2*sin(4*pi*u+i*2),0) for i,n in enumerate(c.jig)}},True,fps=12)

# ------------------------------------------------------------------ LE THÉÂTRE
def masque(A,x,y,z,k,s=1.,ye=1):
    """un masque de théâtre : k=0 il rit, k=1 il pleure, k=2 il crie"""
    A(sph(.135*s,.09*s,.175*s,12,9).at(x,y,z),'#ece6d4',.4); [A(sph(.036*s,.03*s,.022*s if k==0 else .030*s,7,5).rot('y',q_*(-18 if k==1 else 14)).at(x+q_*.055*s,y-.078*s,z+.035*s),'#ffd890' if ye else '#0c0808',.1,emit=1 if ye else 0) for q_ in (1,-1)]
    P=[(-.065,.0),(-.03,-.028),(.03,-.028),(.065,.0)] if k==0 else [(-.06,-.035),(-.025,.0),(.025,.0),(.06,-.035)]
    A(tube([(x+a*s,y-.075*s,z+(-.075+q_)*s) for a,q_ in P],.017*s,5,8),'#0c0808') if k<2 else A(sph(.04*s,.03*s,.055*s,8,6).at(x,y-.068*s,z-.085*s),'#0c0808')
def rideau(c,x0,x1,y,z0,z1,plis,col,col2,bn=b,amp=.13,ouvre=0,trous=()):
    n=plis*4; m=7; R_=[]
    for j in range(m+1):
        t=j/m; z=z0+(z1-z0)*t; serre=ouvre*sin(pi*min(1,t*1.15))**1.4*.5 if ouvre else 0; R_.append(np.array([(x0+(x1-x0)*(i/n)*(1-abs(serre)) if ouvre>=0 else x1+(x0-x1)*(1-i/n)*(1-abs(serre)),y-amp*(1.15-.5*t)*sin(2*pi*plis*i/n)-.04*sin(5*i+3*j),z+(.10*sin(i*1.9)*(j==0)+.06*sin(i*.7)*(j==0))) for i in range(n+1)]))
    g=grid(R_,False,False); c.add(g,col,bn,.9,colf=lambda px,py,pz:mix(col,col2,min(1,max(0,(py-y)/amp*.5+.5)))); c.add(G(g.V+[0,.02,0],[f[::-1] for f in g.F]),col2,bn,.95)
def theatre(c):
    r=rnd(77); ro,ro2='#8a1a22','#3c0a10'; do='#c39a48'; bo,bo2='#5a3828','#36201a'
    for s in (1,-1):    # la fosse : rebord doré et rampe de lumières
        c.add(box(30,.34,.40,.05).at(0,s*1.24,-.12),bo2,b,.7); c.add(box(30,.42,.08,.02).at(0,s*1.22,.10),do,b,.35,.7)
        for i in range(26): x=-14.4+1.15*i; (abs(abs(x)-5.5)>1.75) and (c.add(lathe([(.001,.0),(.17,.0),(.20,.12),(.13,.24),(.02,.28)],9).at(x,s*1.24,.12),do,b,.35,.8),c.add(sph(.10,.09,.10,8,6).at(x,s*1.08,.24),'#ffdc90',b,.1,emit=1))
    for x in (-5.5,5.5):   # ponts : praticables de scène et tapis usé
        for i in range(9): c.add(box(2.72+.05*r.random(),.33,.10,.015,1).at(x+r.uniform(-.02,.02),-1.44+.36*i,.08),mix(bo,bo2,r.random()),b,.85,noise=.05)
        c.add(box(1.5,3.2,.04,.01,1).at(x,0,.145),ro,b,.95,noise=.08); [c.add(box(.10,3.2,.045,.005,1).at(x+s*.68,0,.148),do,b,.5,.5) for s in (1,-1)]
        for s in (1,-1):
            for y in (-1.45,1.45): c.add(lathe([(.17,0),(.18,.05),(.05,.10),(.045,.60),(.09,.64),(.09,.72),(.03,.80)],11).at(x+s*1.40,y,.06),do,b,.3,.85); c.add(sph(.075,seg=9,ring=7).at(x+s*1.40,y,.90),do,b,.3,.85)
            c.add(tube([(x+s*1.40,-1.42,.72),(x+s*1.40,-.7,.44),(x+s*1.40,0,.36),(x+s*1.40,.7,.44),(x+s*1.40,1.42,.72)],.055,8,16),ro,b,.9)
    def globe(x,y,z): c.add(lathe([(.18,0),(.20,.05),(.07,.10),(.06,.20),(.12,.24)],10).at(x,y,z),do,b,.3,.85); c.add(sph(.16,seg=11,ring=9).at(x,y,z+.38),'#ffe2a0',b,.1,emit=1)
    muret(c,'#5c2a28','#43201f',do,.40,.6,1.12,orn=globe)
    for sx in (1,-1):    # guirlande de stuc sur les murets
        for y in [q_*s for s in (1,-1) for q_ in np.arange(3.0,16.4,1.9)]: c.add(tube([(sx*9.25,y-.7,.40),(sx*9.22,y-.35,.24),(sx*9.22,y,.19),(sx*9.22,y+.35,.24),(sx*9.25,y+.7,.40)],[.03,.06,.075,.06,.03],6,12),do,b,.35,.75); c.add(sph(.08,.05,.08,8,6).at(sx*9.24,y+.95,.40),do,b,.35,.75)
    # loges de côté, avec leurs habitués
    n=0
    for sx in (1,-1):
        for y in (14.0,10.2,6.0,-4.4,-8.6,-12.8):
            G_=ici(sx*12.3,y,0,sx*-90); A=CO(c,G_); n+=1; A(box(3.3,2.2,.5,.04).at(0,.1,.25),bo2,b,.8); A(loft([(.48,1.62,.55,0,-.85),(.60,1.70,.62,0,-.85),(.95,1.62,.52,0,-.85),(1.14,1.72,.64,0,-.85),(1.22,1.66,.58,0,-.85)],26,2),'#5c2a28',b,.6); A(loft([(1.14,1.74,.66,0,-.85),(1.20,1.77,.69,0,-.85),(1.25,1.72,.64,0,-.85)],26,1),do,b,.3,.8); [A(sph(.10,.05,.14,8,6).at(1.45*sin(a),-.85-.56*cos(a),.84),do,b,.3,.8) for a in (-1.1,-.55,0,.55,1.1)]
            [A(tube([(s*1.55,-.35,0),(s*1.55,-.35,3.0)],[.12,.10],9,3),do,b,.35,.75) for s in (1,-1)]; A(box(3.5,.5,.24,.04).at(0,-.35,3.05),do,b,.35,.75); A(box(3.3,.1,2.9,.02).at(0,.75,1.5),'#170a0c',b)
            for s in (1,-1): A(tube([(s*1.42,-.42,2.95),(s*1.30,-.46,2.2),(s*1.44,-.44,1.5),(s*1.40,-.40,1.15)],[.34,.24,.10,.20],10,12,flat=.6),ro,b,.95); A(torus(.12,.035,10,5).at(s*1.44,-.44,1.5),do,b,.4,.7)
            A(tube([(-1.45,-.44,2.98),(-.75,-.52,2.62),(0,-.50,2.86),(.75,-.52,2.62),(1.45,-.44,2.98)],[.10,.22,.10,.22,.10],8,20),ro,b,.95)
            for q_ in (-.62,.62):
                if (n*3+int(q_>0))%5==0: continue
                bn=c.bone(f'log{len(c.order)}',b,tuple(G_(G(np.array([[q_,-.55,.9]],float),[])).V[0])); A(loft([(.7,.30,.22,q_,-.50),(1.25,.27,.20,q_,-.52),(1.48,.22,.15,q_,-.54),(1.60,.08,.08,q_,-.56)],12,2),'#15101a',bn,.8); A(box(.12,.03,.26,.01,1).at(q_,-.73,1.36),'#e8e2d2',bn,.8); A(sph(.15,.16,.18,11,8).at(q_,-.50,1.80),'#17110f',bn,.5); masque(lambda g,k,ro_=.9,me=0,bn=bn,**kw:A(g,k,bn,ro_,me,**kw),q_,-.60,1.80,(n+int(q_>0))%3)
    # le cadre de scène, le rideau, et ce qui tient les ficelles
    X,Y=0,20.4
    for s in (1,-1): c.add(lathe([(.62,0),(.66,.30),(.48,.42),(.44,.60),(.40,5.0),(.52,5.15),(.60,5.45)],16).at(s*7.4,Y-.3,0),'#6a4438',b,.6); c.add(tube([(s*7.4+.47*cos(a),Y-.3+.47*sin(a),.6+a*.155) for a in np.linspace(0,9*pi,46)],.06,5,120),do,b,.3,.8); c.add(sph(.62,.55,.30,12,8).at(s*7.4,Y-.3,5.5),do,b,.3,.8); c.add(box(1.5,1.6,5.9,.05).at(s*8.9,Y+.1,2.95),'#43201f',b,.7)
    c.add(box(18.8,1.2,1.1,.06).at(X,Y,6.25),'#5c2a28',b,.6); c.add(box(19.2,1.5,.22,.04).at(X,Y,6.85),do,b,.3,.8); c.add(box(18.9,1.3,.14,.03).at(X,Y,5.72),do,b,.3,.8); [c.add(tube([(o-.8,Y-.64,6.5),(o,Y-.70,6.12),(o+.8,Y-.64,6.5)],[.03,.09,.03],6,10),do,b,.3,.8) for o in np.arange(-7.2,7.4,1.8)]
    A=CO(c,ici(X,Y-.72,0)); L=lambda g,k,ro_=.9,me=0,**kw:A(g,k,b,ro_,me,**kw); masque(L,-.52,-.05,6.72,0,4.2); masque(L,.62,.02,6.62,1,4.2)
    c.add(box(14.4,.2,5.8,.02).at(X,Y+1.9,2.9),'#0c0608',b); c.add(box(14.4,2.6,.30,.03).at(X,Y+.7,.15),bo,b,.8)
    rg=c.bone('rg',b,(-6.8,Y,5.7)); rd_=c.bone('rd',b,(6.8,Y,5.7)); rideau(c,-6.9,-1.5,Y+.15,.32,5.75,9,ro,ro2,rg,.16,.55); rideau(c,1.5,6.9,Y+.15,.32,5.75,9,ro,ro2,rd_,.16,-.55); rideau(c,-7.0,7.0,Y-.18,4.75,5.75,18,ro,ro2,b,.12); [c.add(tube([(o,Y-.30,4.78),(o,Y-.30,4.52)],[.035,.012],5,3),do,b,.4,.7) for o in np.arange(-6.8,7.0,.40)]
    # la main du marionnettiste, trop grande, dans l'ouverture
    P=c.bone('mainM',b,(0,Y+.6,5.6)); pe='#d8d0bc'; mz=3.9; c.add(tube([(.15,Y+1.2,6.0),(.05,Y+.9,5.3),(0,Y+.55,4.75)],[.62,.50,.40],12,8),'#15101a',P,.9); c.add(torus(.44,.09,14,6).at(0,Y+.62,4.86),'#ece6d4',P,.9); c.add(loft([(-.55,.52,.20),(-.30,.62,.25),(.10,.58,.27),(.50,.42,.25),(.85,.30,.22)],16,3).rot('x',-14).at(0,Y+.35,mz+.25),pe,P,.6,noise=.03)
    D=[]
    for i,(o,l) in enumerate(((-.54,.95),(-.20,1.12),(.17,1.14),(.50,.98),(.80,.62))):
        th=i==4; z0=mz-.22 if not th else mz+.22; B1=c.bone(f'd{i}a',P,(o*(.98 if not th else .78),Y+.30,z0)); p0=v3(o*(.98 if not th else .74),Y+.30,z0); p1=p0+v3(o*.16+(.34 if th else 0),-.34,-.42*l); p2=p1+v3(o*.05,-.10,-.52*l); B2=c.bone(f'd{i}b',f'd{i}a',tuple(p1)); D.append((i,p2)); c.add(tube([p0+v3(0,.02,.22),p0,p1],[.15,.155,.125],10,8),pe,B1,.6); c.add(sph(.135,seg=10,ring=8).at(*p1),pe,B2,.6); c.add(tube([p1,p1*.5+p2*.5+v3(0,-.02,0),p2],[.125,.115,.075],10,8),pe,B2,.6); c.add(loft([(0,.075,.03),(-.16,.06,.022),(-.28,.012,.006)],9,2).rot('x',-8).at(p2[0],p2[1]-.055,p2[2]+.05),'#2a1a1a',B2,.3)
        if i in(0,3): # une petite marionnette au bout de deux doigts
            q_=p2+v3(0,0,-.05); m=c.bone(f'mar{i}',f'd{i}b',tuple(q_)); c.add(tube([q_,q_-v3(0,0,.62)],.012,4,2),'#ece6d4',m); z=q_[2]-.62; mm=lambda g,k,ro_=.9,me=0,m=m,**kw:c.add(g.at(q_[0],q_[1],z),k,m,ro_,me,**kw); mm(loft([(-.62,.17,.13),(-.30,.10,.09),(-.16,.13,.09),(-.10,.04,.04)],10,2),['#8a1a22','#3a4a6a'][i>0],.9); masque(mm,0,-.02,.02,i//3,.95,0); [mm(tube([(s*.12,0,-.16),(s*.22,-.02,-.30),(s*.17,-.06,-.44)],[.035,.030,.025],6,6),'#c8a878',.7) for s in (1,-1)]; [mm(tube([(s*.06,0,-.60),(s*.07,-.02,-.86)],[.035,.03],6,3),'#c8a878',.7) for s in (1,-1)]
    # lustre tombé, sacs de sable, cordes, partitions
    A=CO(c,ici(-11.8,1.9,.35,20,1.15,24)); [A(torus(R_,.05,22,6).at(0,0,z),do,b,.3,.85) for R_,z in ((.85,.10),(.52,.50),(.22,.82))]; [A(tube([(.22*cos(a),.22*sin(a),.82),(.52*cos(a),.52*sin(a),.50),(.85*cos(a),.85*sin(a),.10)],.03,5,6),do,b,.3,.85) for a in np.linspace(0,2*pi,9)[:-1]]; [(A(cyl(.045,.22,.006,7).at(.85*cos(a),.85*sin(a),.26),'#ece6d4',b,.7),A(lathe([(.001,-.24),(.04,-.14),(.001,-.02)],5).at(.85*cos(a),.85*sin(a),.04),'#dfe8f0',b,.1)) for a in np.linspace(0,2*pi,9)[:-1]]
    for x,y in ((11.2,2.6),(11.6,3.3),(-10.9,-2.4),(11.0,-2.6)): c.add(loft([(0,.30,.24),(.18,.36,.28),(.40,.28,.22),(.52,.10,.09),(.58,.13,.12),(.64,.02,.02)],12,3).at(x,y,0),'#8a7a5c',b,.95,noise=.06)
    for s in (1,-1): [c.add(tube([(s*13.6,y,5.5),(s*13.5,y,2.5),(s*13.4,y+.1,.02)],.04,5,6),'#b8a878',b,.95) for y in (15.6,3.9,-2.4,-15.2)]
    # rangées de fauteuils au premier plan
    for j,y in enumerate((-19.2,-20.7)):
        for i in range(13): x=-8.4+1.4*i+.35*(j%2); G_=ici(x,y,0,180); A=CO(c,G_); A(box(1.05,.16,1.05,.10).at(0,.36,.72),ro,b,.9); A(box(1.05,.62,.18,.06).at(0,0,.46),ro,b,.9); A(tube([(-.52,.36,.6),(-.50,.36,1.18),(0,.36,1.34),(.50,.36,1.18),(.52,.36,.6)],.05,6,14),do,b,.35,.75)
    def spect(A,r,i):     # smoking noir, masque blanc, mains gantées qui applaudissent
        A(loft([(-.02,.26,.20),(.40,.25,.18),(.68,.24,.15),(.80,.17,.12),(.90,.07,.07)],12,2),['#17131c','#241318','#141a20'][i%3],.8); A(box(.13,.03,.28,.01,1).at(0,-.165,.62),'#e8e2d2',.8); A(sph(.14,.15,.17,11,8).at(0,.02,1.04),'#1a1412',.5); masque(A,0,-.075,1.04,i%3); (i%3==1) and (A(cyl(.16,.26,.01,11).at(0,.02,1.32),'#141014',.4),A(cyl(.25,.03,.005,12).at(0,.02,1.19),'#141014',.4))
        [A(tube([(s*.23,0,.74),(s*.28,-.14,.58),(s*.06,-.30,.66)],[.075,.065,.05],7,8),'#17131c',.8) for s in (1,-1)]; [A(sph(.055,.035,.08,8,6).rot('y',s*14).at(s*.045,-.33,.72),'#ece6d4',.7) for s in (1,-1)]
    w=gens(c,spect,7); lo=[n for n in c.bones if n.startswith('log')]
    def f(u):
        o={**w(u,6,.06),'rg':(2.2*sin(2*pi*u),0,0),'rd':(2.2*sin(2*pi*u+1.4),0,0),'mainM':(3*sin(2*pi*u),4*sin(2*pi*u+.8),0),**{n:(3*sin(2*pi*(u+i*.13)),4*sin(2*pi*(u*2+i*.29)),0) for i,n in enumerate(lo)}}
        for i in range(5): a=14*max(0,sin(2*pi*(2*u+i*.21)))**2; o[f'd{i}a']=(-a,0,0); o[f'd{i}b']=(-a*1.2,0,0)
        for i in (0,3): o[f'mar{i}']=(9*sin(2*pi*(2*u+i*.2)),12*sin(2*pi*(u+i*.3)),0)
        return o
    c.bake('idle',6.0,f,True,fps=12)
if __name__=='__main__':
    for n in sys.argv[1:]: reset(); c=Char(n); globals()[n](c); c.mesh(rays=14); print(n,c.export(f'../arenes/{n}.bin'),flush=True)
