"""Bagarre Funèbre, quatrième lot : tours, patrons, objets lancés"""
from base import *
from chair import *
from persos2 import ow
from persos5 import still, bricks
from persos_h2 import OS, tete_coupee
from persos_h3 import corbeau_
PI = ['#6a666c','#5a565e','#787078','#4e4a54']; FEU = '#7aff9a'

def gargou(c, t, ca, z, k=1., y=0.):
    """tête de gargouille sur tourelle : elle crache des feux follets"""
    pi_ = '#7c7680'; c.add(lathe([(.34*k,0),(.36*k,.06*k),(.30*k,.13*k),(.24*k,.16*k)],20).at(0,y,z-.42*k),PI[1],t,.9); c.add(cyl(.17*k,.30*k,.03,14).at(0,y,z-.24*k),PI[0],t,.9)
    P = lambda a,b,d: (a*k,y+b*k,z+d*k); r = lambda *a: tuple(q*k for q in a); q_ = Chair(P(-.50,-.98,-.44),P(.50,.55,.72),.026*k,.05*k)
    q_.ell(P(0,.04,.08),r(.30,.34,.28),ca,pi_).cap(P(0,-.14,.10),P(0,-.62,.05),.20*k,.125*k,ca,pi_).cap(P(.08,-.24,.30),P(.24,-.10,.34),.070*k,.055*k,ca,pi_,.04*k,True).ell(P(.115,-.30,.215),r(.060,.075,.045),ca,'#0a0c0c',.02*k,None,True,True).ell(P(.05,-.735,.10),r(.022,.04,.022),ca,'#141416',.012*k,sym=True,creux=True).ell(P(.22,-.05,-.06),r(.10,.18,.13),ca,pi_,sym=True)
    q_.ell(P(0,-.62,-.075),r(.115,.40,.075),ca,'#1c3a26',.03*k,creux=True); q_.fil([P(.17,-.05,-.17),P(.12,-.38,-.22),P(.05,-.62,-.20)],[.065*k,.055*k,.045*k],ca,pi_,.035*k,True).cap(P(0,-.30,-.24),P(0,-.62,-.215),.06*k,.045*k,ca,pi_)
    q_.fil([P(.17,.02,.30),P(.27,.12,.48),P(.25,.22,.64)],[.060*k,.045*k,.012*k],ca,PI[3],.03*k,True); q_.grain(.010*k,9/k); q_.pose(c,2600,.05*k,('#3e4a40',5/k,.6),.95)
    braise(c,0,0,0,.042*k,FEU,ca); [setattr(p[0],'V',p[0].V+v3((.115 if i<2 else -.115)*k,y-.315*k,z+.215*k)) for i,p in enumerate(c.parts[-4:])]
    dents(c,[P(-.095,-.52,-.02),P(-.06,-.70,.0),P(.06,-.70,.0),P(.095,-.52,-.02)],8,.085*k,.022*k,(0,0,-1),ca,'#a8a098',5); dents(c,[P(-.085,-.44,-.18),P(-.04,-.62,-.17),P(.04,-.62,-.17),P(.085,-.44,-.18)],7,.075*k,.020*k,(0,0,1),ca,'#a8a098',6)
    for s in (1,-1): c.add(tube([P(s*.27,.02,.10),P(s*.42,.10,.22),P(s*.50,.20,.34)],r(.09,.075,.006),8,7,flat=.35),PI[0],ca,.95); c.add(tube([P(s*.26,-.02,.0),P(s*.24,.24,-.02),P(s*.12,.44,.05)],r(.05,.045,.01),7,6),'#ffffff',ca,.9,team=True)
    c.add(loft([(-.05*k,.255*k,.265*k),(0,.29*k,.30*k),(.05*k,.255*k,.265*k)],22,2).rot('x',78).at(*P(0,.10,.07)),'#ffffff',ca,.9,team=True)
    bo = c.bone('bouchon',ca,P(0,-.52,-.09)); c.add(sph(.075*k,seg=12,ring=9).at(*P(0,-.52,-.09)),FEU,bo,.1,emit=1); [c.add(tube([P(.05*cos(a),-.52+.05*sin(a),-.07),P(.06*cos(a),-.54+.04*sin(a),.02),P(.02*cos(a),-.55,.07)],r(.030,.022,.003),6,5),FEU,bo,.1,emit=1) for a in (0,2.1,4.2)]
    c.meta['muzzle'] = ['canon',0,y-.95*k,z-.05*k]; c.meta['hide'] = 'bouchon'; c.bake('attack',.8,keys(dict(canon=[(0,(0,0,0)),(.24,(9,0,0)),(.36,(-14,0,0)),(1,(0,0,0))],canon_p=[(0,(0,0,0)),(.24,(0,.06*k,0)),(.36,(0,-.10*k,.02*k)),(.5,(0,.08*k,0)),(1,(0,0,0))],bouchon_p=[(0,(0,0,0)),(.30,(0,-.10*k,0)),(1,(0,0,0))])),hit=.32)
def tordre(c, n0, f):
    for p in c.parts[n0:]: p[0].V = np.array([f(*v) for v in p[0].V])
def tombe_(add, x, y, rz=0., s=1., k=0, pen=0.):
    """stèle : trois modèles"""
    f = lambda g: g.sc(s).rot('y',pen).rot('z',rz).at(x,y,0); m = PI[k%4]
    if k%3 == 0: add(f(extr([(-.24,0),(.24,0),(.25,.52)]+[(.25*cos(a),.52+.24*sin(a)) for a in np.linspace(.3,pi-.3,7)]+[(-.25,.52)],.12,.03)),m)
    elif k%3 == 1: add(f(box(.44,.13,.62,.03).at(0,0,.31)),m); add(f(extr([(-.29,0),(.29,0),(0,.26)],.17,.025).at(0,0,.60)),m)
    else: add(f(extr([(-.06,0),(.06,0),(.045,.95),(0,1.03),(-.045,.95)],.12,.02)),m); add(f(torus(.145,.035,16,6).rot('x',90).at(0,0,.80)),m)
    add(f(box(.62,.26,.09,.025).at(0,0,.045)),PI[(k+1)%4]); [add(f(box(.20-.05*i,.02,.022,.004).at(0,-.068,.44-.075*i)),'#2c2a30') for i in range(3) if k%3 < 2]

@perso
def lanterne():
    """tour latérale : la lanterne des morts"""
    c = Char('lanterne'); b = 'root'; r = np.random.default_rng(5); c.add(lathe([(1.12,0),(1.14,.05),(1.12,.15),(.98,.17),(.96,.30),(.84,.32),(.001,.32)],28),PI[3],b,.95)
    for j in range(12):
        R_ = .70-.012*j; n = 13
        for i in range(n):
            a = 2*pi*(i+(j%2)*.5)/n+r.normal()*.01; z = .40+.150*j
            if any(abs((math.degrees(a)-a0+180)%360-180) < 15 for a0 in (0,90,180,270)) and 4 <= j <= 8: continue
            c.add(box(2*R_*math.tan(pi/n)*.98,.20,.150,.022,2).at(0,-R_+.05,z).rot('z',math.degrees(a)),mix(PI[r.integers(4)],'#3e4a3a',.5*r.random()*(j<4)),b,.95)
    c.add(cyl(.50,1.75,.01,18).at(0,0,1.22),'#0f0d12',b)
    for a0 in (0,90,180,270):   # niches et flamme
        f = lambda g: g.rot('z',a0); c.add(f(cyl(.10,.34,.01,10).at(0,-.52,1.22)),'#c8ffd0',b,.1,emit=1); [c.add(f(tube([(d*.05,-.55,1.36),(d*.07,-.57,1.50),(d*.02,-.56,1.66)],[.06,.045,.006],7,6)),FEU,b,.1,emit=1) for d in (-1,0,1)]; c.add(f(extr([(-.20,-.42),(-.15,-.42),(-.15,.26),(0,.42),(.15,.26),(.15,-.42),(.20,-.42),(.20,.29),(0,.52),(-.20,.29)],.16,.02).at(0,-.66,1.30)),PI[2],b,.95); [c.add(f(tube([(x,-.66,.90),(x,-.66,1.60)],.013,5,3)),'#2a2428',b,.4,.7) for x in (-.06,.06)]; c.add(f(sph(.10,.07,.11,12,8).at(0,-.76,1.98)),OS,b,.7); [c.add(f(sph(.030,.02,.034,8,6).at(s*.038,-.815,1.985)),'#0f0a0e',b) for s in (1,-1)]; [c.add(f(box(.012,.02,.035,.003).at(x,-.812,1.905)),'#0f0a0e',b) for x in (-.03,0,.03)]
    c.add(lathe([(.62,2.18),(.80,2.24),(.86,2.33),(.86,2.42),(.72,2.47),(.55,2.62),(.001,2.64)],28),PI[1],b,.9); [c.add(tube([(.84*cos(a),.84*sin(a),2.36),(.94*cos(a),.94*sin(a),2.46),(.90*cos(a),.90*sin(a),2.60)],[.05,.045,.006],6,6),PI[3],b,.9) for a in np.linspace(0,2*pi,9)[:-1]]
    c.add(lathe([(.79,2.05),(.815,2.07),(.815,2.15),(.79,2.17)],28),'#ffffff',b,.8,team=True)
    for i,a in enumerate((45,135,225,315)): f = lambda g: g.rot('z',a); p = v3(*(R('z',a)@v3(0,-.80,2.06))); d = R('z',a)@v3(0,-1,0); j = c.jiggle(f'ban{i}',b,tuple(p),tuple(d*.03+v3(0,0,-.5)),30,3,30); c.add(f(dechire(box(.34,.022,1.15,.006,3).at(0,-.80,1.48),.16,None,i,.06)),'#ffffff',j,.95,team=True); c.add(f(tube([(-.20,-.80,2.06),(.20,-.80,2.06)],.018,6,3)),'#2a2428',b,.4,.7)
    [tombe_(lambda g,k_: c.add(g,k_,b,.95),1.18*cos(a),1.18*sin(a),math.degrees(a)+90,.62,i,r.uniform(-9,9)) for i,a in enumerate((.6,1.9,3.5,4.4,5.6))]
    n0 = len(c.parts); [c.add(sph(.07+.05*r.random(),seg=8,ring=5).sc(1.3,1,.5).at(1.10*cos(a),1.10*sin(a),.03),mix('#4a5a3a',PI[1],r.random()),b,.95) for a in r.uniform(0,2*pi,12)]
    t = c.bone('tete',b,(0,0,2.62)); ca = c.bone('canon',t,(0,0,3.10)); gargou(c,t,ca,3.08,1.08); still(c,lambda u:{'tete':(0,0,14*sin(2*pi*u)),'canon':(3*sin(4*pi*u),0,0),'bouchon_p':(0,0,.02*sin(8*pi*u))},4.0); return c

@perso
def manoir():
    """tour principale : le manoir"""
    c = Char('manoir'); b = 'root'; mu = '#4c4452'; bo = '#33262c'; r = np.random.default_rng(9); vit = '#ffb84a'; vv = '#8affa0'
    c.add(box(3.7,3.5,.14,.04).at(0,0,.07),PI[3],b,.95)
    # murs en planches disjointes
    c.add(box(2.66,2.36,1.92,.03).at(0,.15,1.08),'#2a222c',b,.95)
    for s in (-1,1):
        for i in range(17): x = -1.32+.165*i; c.add(box(.155,.06,1.92-.05*r.random(),.012,1).rot('y',r.normal()*.7).at(x,.15+s*1.20,1.10),mix(mu,['#5e5460','#3c3642','#56505c'][r.integers(3)],r.random()),b,.95)
        for i in range(15): y = -1.02+.165*i; c.add(box(.06,.155,1.92-.05*r.random(),.012,1).rot('x',r.normal()*.7).at(s*1.35,y,1.10),mix(mu,['#5e5460','#3c3642','#56505c'][r.integers(3)],r.random()),b,.95)
    [c.add(box(.17,.17,2.0,.03).at(x,y,1.08),bo,b,.9) for x in (-1.36,1.36) for y in (-1.06,1.36)]; [c.add(box(2.86,.10,.12,.02).at(0,y,z),bo,b,.9) for y in (-1.08,1.38) for z in (.24,2.02)]; [c.add(box(.10,2.56,.12,.02).at(x,.15,z),bo,b,.9) for x in (-1.38,1.38) for z in (.24,2.02)]
    def fen(f,x,z,w=.46,h=.66,k=vit,pl=True):
        c.add(f(box(w,.05,h,.015).at(x,0,z)),k,b,.1,emit=.85); c.add(f(extr([(-w/2-.05,-h/2-.05),(w/2+.05,-h/2-.05),(w/2+.05,h/2),(0,h/2+.24),(-w/2-.05,h/2)],.05,.01).at(x,.03,z)),bo,b,.9); c.add(f(box(.035,.05,h,.006).at(x,-.03,z)),bo,b); c.add(f(box(w,.05,.035,.006).at(x,-.03,z+.06)),bo,b)
        [c.add(f(box(.12,.04,h*.98,.01).rot('y',s*r.uniform(2,9)).at(x+s*(w/2+.11),-.03,z-.02)),'#ffffff',b,.9,team=True) for s in (1,-1)]
        if pl: c.add(f(box(w*1.25,.03,.10,.01).rot('y',r.uniform(-20,20)).at(x,-.07,z-.10)),'#5a4636',b,.95)
    av = lambda g: g.at(0,-1.10,0); ar = lambda g: g.rot('z',180).at(0,1.40,0)
    for f in (av,ar): fen(f,-.88,1.36,k=vit); fen(f,.88,1.36,k=vv,pl=f is ar)
    for s in (1,-1): f = lambda g,s=s: g.rot('z',s*90).at(s*1.38,.15,0); fen(f,-.55,1.34,k=vv if s>0 else vit); fen(f,.55,1.34,k=vit)
    # porche en gueule : dents, marches, porte entrouverte
    c.add(box(.74,.10,1.24,.02).at(0,-1.10,.76),'#0c080c',b); c.add(box(.30,.06,1.16,.02).rot('z',-26).at(-.20,-1.20,.74),'#5a2630',b,.7); c.add(sph(.03,seg=8,ring=6).at(-.10,-1.27,.72),'#b08a3e',b,.3,.8); [c.add(sph(.035,seg=8,ring=6).at(.10+s*.060,-1.14,1.02),'#ff4a22',b,.1,emit=1) for s in (1,-1)]
    c.add(extr([(-.62,0),(-.42,0),(-.42,.74),(-.24,1.06),(0,1.18),(.24,1.06),(.42,.74),(.42,0),(.62,0),(.62,.84),(.34,1.26),(0,1.46),(-.34,1.26),(-.62,.84)],.16,.03).at(0,-1.17,.14),bo,b,.9); dents(c,[(-.40,-1.20,.92),(-.22,-1.22,1.20),(0,-1.22,1.31),(.22,-1.22,1.20),(.40,-1.20,.92)],9,.17,.045,(0,-.05,-1),b,'#b8ae98',3); [c.add(sph(.055,.03,.045,10,7).at(s*.24,-1.27,1.42),vv,b,.1,emit=1) for s in (1,-1)]
    [c.add(box(1.24-.16*i,.30,.10,.02).at(0,-1.60+.20*i,.12+.09*i),PI[i],b,.95) for i in range(3)]; c.add(box(.52,.03,.86,.015).at(0,1.42,.62),'#5a2630',b,.7); [c.add(box(.66,.03,.09,.01).rot('y',a).at(0,1.46,z),'#6a5442',b,.95) for a,z in ((14,.86),(-17,.52))]
    # toits pointus, bardeaux
    n1 = len(c.parts); c.add(loft([(2.04,1.62,1.46,0,.15),(2.12,1.60,1.44,0,.15),(2.55,1.16,1.02,0,.15),(2.90,.90,.78,0,.15),(2.94,.88,.76,0,.15)],28,3,6),'#2e2a3a',b,.8,.1)
    for i in range(5):
        z = 2.14+.155*i; k = float(np.interp(z,[2.12,2.55,2.90],[1.60,1.16,.90])); ky = float(np.interp(z,[2.12,2.55,2.90],[1.44,1.02,.78]))
        for s in (1,-1):
            for x in np.arange(-k+.10,k-.05,.20): (r.random() > .10) and c.add(box(.185,.035,.21,.008,1).rot('x',s*-(42 if z<2.5 else 36)).rot('y',r.normal()*3).at(x+.06*(i%2),.15+s*(ky+.005),z+.03),mix('#3e384c','#565066',r.random()),b,.85)
            for y in np.arange(-ky+.10,ky-.05,.20): (r.random() > .10) and c.add(box(.035,.185,.21,.008,1).rot('y',s*(42 if z<2.5 else 36)).rot('x',r.normal()*3).at(s*(k+.005),.15+y+.06*(i%2),z+.03),mix('#3e384c','#565066',r.random()),b,.85)
    c.add(loft([(2.90,.95,.83,0,.15),(2.96,.97,.85,0,.15),(3.02,.92,.80,0,.15)],28,1,6),'#ffffff',b,.7,team=True)
    # tourelle à gauche, cheminée à droite
    for sx,sy,hh in ((-1.36,-.86,3.1),(1.36,1.14,2.9)): c.add(cyl(.40,1.95,.02,10).at(sx,sy,1.62),mu,b,.95); c.add(cyl(.47,.10,.02,10).at(sx,sy,2.62),bo,b,.9); c.add(cyl(.44,.10,.02,10).at(sx,sy,.72),bo,b,.9); c.add(cone(.40,.42,10).rot('x',180).at(sx,sy,.50),mu,b,.95); c.add(tube([(sx,sy,2.64),(sx,sy,3.0),(sx+.03,sy,3.5),(sx+.10,sy,4.02)],[.56,.34,.15,.012],10,8),'#2e2a3a',b,.8); c.add(torus(.50,.03,10,5).at(sx,sy,2.70),'#ffffff',b,.7,team=True); [c.add(box(.17,.05,.42,.015).at(0,-.40,2.0).rot('z',a).at(sx,sy,0),vit if a%180 else vv,b,.1,emit=.9) for a in (0,90,180,270)]; [c.add(box(.24,.04,.05,.01).at(0,-.41,z).rot('z',a).at(sx,sy,0),bo,b) for a in (0,90,180,270) for z in (1.76,2.24)]
    c.add(box(.34,.34,.86,.03).at(1.02,-.46,2.76),PI[1],b,.95); c.add(box(.42,.42,.10,.02).at(1.02,-.46,3.18),PI[3],b,.95); c.add(tube([(-1.02,.78,2.6),(-1.02,.78,3.5)],.018,5,4),'#2a2428',b,.4,.8); c.add(extr([(-.20,.0),(-.08,.05),(.10,.05),(.18,.10),(.10,-.02),(-.08,-.02)],.015,.003).at(-1.02,.78,3.42),'#2a2428',b,.4,.8)
    # bannières, lierre mort, corbeaux
    for i,(x,y,a) in enumerate(((-.42,-1.30,0),(.42,-1.30,0),(-.42,1.52,180),(.42,1.52,180))):
        j = c.jiggle(f'ban{i}',b,(x,y,2.0),(0,(-1 if a==0 else 1)*.03,-.6),28,3,24); c.add(dechire(box(.26,.022,1.05,.006,3).at(0,0,1.46),.18,None,i,.06).at(x,y,0),'#ffffff',j,.95,team=True) if a else c.add(dechire(box(.24,.022,.58,.006,3).at(0,0,1.72),.10,None,i,.05).at(x*1.0,y+.02,0),'#ffffff',j,.95,team=True); c.add(tube([(x-.17,y,1.99),(x+.17,y,1.99)],.018,6,3),'#2a2428',b,.4,.7)
    for x0,y0,sx in ((1.42,-.95,1),(-1.42,1.1,-1)):
        for i in range(4): P_ = [(x0,y0+.12*i,.14)]; [P_.append((P_[-1][0]+r.normal()*.015,P_[-1][1]+r.normal()*.12,P_[-1][2]+.36)) for _ in range(5)]; c.add(tube(P_,[.030,.026,.022,.017,.012,.004],5,12),'#3a2e28',b,.95); [c.add(sph(.05,.014,.055,6,4).rot('z',90).rot('x',r.uniform(0,90)).at(P_[1+q%5][0]+sx*.02,P_[1+q%5][1]+r.normal()*.08,P_[1+q%5][2]),mix('#4a5a32','#6a4a2a',r.random()),b,.95) for q in range(6)]
    for i,(x,y,z,a) in enumerate(((.62,-.62,3.02,20),(1.02,-.46,3.23,-30))): co = c.bone(f'corb{i}',b,(x,y,z)); corbeau_(lambda g_,k_,**q_:c.add(g_.sc(1.25).rot('z',a).at(x,y,z+.05),k_,co,**q_))
    tordre(c,1,lambda x,y,z:(x+.075*sin(z*1.7)*min(1,z/1.5)+.02*z*y*.3,y+.03*sin(z*2.1+1)*min(1,z/1.5),z+.022*sin(x*2.2)*min(1,z)))
    [tombe_(lambda g,k_: c.add(g,k_,b,.95),x,y,a,.8,i,p_) for i,(x,y,a,p_) in enumerate(((-1.52,-1.48,12,7),(1.50,-1.46,-14,-8),(1.02,-1.56,4,5),(-1.30,1.58,186,-6),(1.45,1.62,170,8)))]; [c.add(sph(.16,.10,.05,9,5).at(x,y,.15),'#3a4030',b,.95) for x,y in ((-1.5,-1.62),(1.48,-1.62),(-1.3,1.66))]
    t = c.bone('tete',b,(0,.1,3.02)); ca = c.bone('canon',t,(0,.1,3.52)); gargou(c,t,ca,3.50,1.28,.1); still(c,lambda u:{'tete':(0,0,11*sin(2*pi*u)),'canon':(2.5*sin(4*pi*u),0,0),'corb0':(0,0,24*sin(4*pi*u)),'corb1':(0,0,-20*sin(6*pi*u)),'bouchon_p':(0,0,.02*sin(8*pi*u))},5.0); return c

@perso
def veuve():
    """La Veuve"""
    c = Char('veuve'); no = '#2a2430'; vi = '#4a3a5a'; pe = '#cfc6c0'; c.human(.60,1.10,.235,1.20,arm=(.28,.27),hipw=.12); c.meta['skin'] = pe
    t = torso(c,[(.58,.165,.135),(.68,.150,.120),(.84,.195,.150,0,-.018),(.98,.215,.150,0,-.012),(1.08,.18,.115),(1.17,.075,.068),(1.24,.068,.064)],no,24,colf=lambda x,y,z:mix(no,vi,.6*max(0,sin(x*40)*sin(z*36))**.6))
    g = skirt(c,[(.02,.58,.56,0,.05),(.10,.57,.55,0,.05),(.30,.47,.45,0,.04),(.48,.31,.29,0,.02),(.60,.18,.155),(.68,.155,.125)],no,52,.45); a = np.arctan2(g.V[:,1],g.V[:,0]); f = np.clip((.62-g.V[:,2])/.6,0,1); g.V[:,:2] *= (1+.06*f*np.sin(a*12))[:,None]
    for z0,R_ in ((.10,.585),(.28,.495),(.42,.385)): n = 72; c.add(tube([(R_*(1+.055*sin(q*12))*cos(q),.045+R_*.965*(1+.055*sin(q*12))*sin(q),z0+.030*sin(q*12)) for q in np.linspace(0,2*pi,n+1)],.024,5,n,flat=1.5),'#ffffff' if z0==.28 else vi,g.wf,.9,team=(z0==.28))
    c.add(loft([(.625,.170,.140),(.655,.178,.146),(.705,.172,.142,0,-.004),(.725,.156,.128)],24,2),'#ffffff',t.wf,.7,team=True); [c.add(sph(.012,seg=7,ring=5).at(0,-.165-.004*i+.012*max(0,i-3),.80+.052*i),'#8a7a9a',t.wf,.2,.6) for i in range(6)]
    c.add(sph(.105,.036,.070,11,8).rot('y',22).at(.095,.150,.66),'#ffffff','hips',.8,team=True); c.add(sph(.105,.036,.070,11,8).rot('y',-22).at(-.095,.150,.66),'#ffffff','hips',.8,team=True)
    sleeves(c,no,(.082,.070,.052,.044),.95); [c.add(lathe([(.044,0),(.070,-.030),(.066,-.036),(.040,-.010)],16).m(c.hframe(S)[0]).at(c.P('hand'+S)*.92+c.P('fore'+S)*.08),vi,'fore'+S,.9) for S,_ in S2]
    longs_doigts(c,'L','#3a3044',.095,.012,4,None,.95,1.2,.5); g_ = .020; c.hand('R','#3a3044',.95,g_); f = c.held('R',g_,.95); c.meta['gripR'] = (g_,.95)
    for S,s in S2: c.shoe(S,'#141018','#0a080c',.17,.060,.07)
    # chandelier à trois flammes vertes
    ar = '#a8a4b4'; c.add(f(tube([(0,0,-.10),(0,0,.0),(0,0,.16),(0,0,.24)],[g_*1.8,g_,g_,g_*1.5],8,8)),ar,'handR',.25,.85); c.add(f(cyl(.07,.02,.006,14).at(0,0,-.11)),ar,'handR',.25,.85)
    for d in (-1,0,1):
        z = .30 if d else .34; d and c.add(f(tube([(0,0,.14),(d*.07,0,.12),(d*.12,0,.18),(d*.12,0,.26)],.011,6,9)),ar,'handR',.25,.85); c.add(f(cyl(.032,.016,.004,10).at(d*.12,0,z-.02)),ar,'handR',.25,.85); c.add(f(cyl(.018,.11,.004,8).at(d*.12,0,z+.045)),'#d8ceb0','handR',.6); c.add(f(tube([(d*.12,0,z+.10),(d*.12,0,z+.145),(d*.12+.006,0,z+.205)],[.014,.024,.002],7,6)),FEU,'handR',.1,emit=1)
    c.head(.215,.205,.24,1.42,pe,.92); c.eyes(.082,-.17,1.44,.058,'#7aff9a',mix(pe,'#3a2a44',.55),30,white='#e6f0dc'); nose(c,-.225,1.365,.036,pe,1.2); brows(c,.084,-.20,1.535,'#2a2230',.058,.015,-14); lipline(c,0,1.290,.060,'#5a1a2a') if False else smile(c,0,1.290,.055,.04)
    for s in (1,-1): c.trace([(s*.080,1.405),(s*.086,1.35),(s*.080,1.30),(s*.088,1.25)],[.006,.0065,.005,.001],'#14101a','head',n=8)
    # chignon, voile de dentelle, roses noires
    ch = '#3c3444'; c.add(sph(.232,.235,.205,20,10,0,98).rot('x',-24).at(0,.035,1.475),ch,'head',.6); c.add(sph(.115,.105,.10,14,9).at(0,.185,1.56),ch,'head',.6); [c.add(tube([(s*.03,-.165,1.665),(s*.14,-.155,1.60),(s*.205,-.06,1.47),(s*.20,.0,1.35)],[.018,.036,.032,.008],7,10),mix(ch,'#6a6078',.3),'head',.6) for s in (1,-1)]
    v1 = c.jiggle('voi1','head',(0,.18,1.58),(0,.12,-.30),36,5,38); v2 = c.jiggle('voi2',v1,(0,.30,1.22),(0,.10,-.34),30,4,48); W = lambda p:(lambda a_,b_:[('head',1-a_),(v1,a_*(1-b_)),(v2,a_*b_)])(min(1,max(0,(1.60-p[2])/.12))*(p[1]>.06),min(1,max(0,(1.26-p[2])/.16)))
    rows = [np.array([(R_*sin(q),cy-R_*.92*cos(q) if False else cy+R_*.92*cos(q),z+.012*sin(q*9)*(i>1)) for q in np.linspace(-1.75,1.75,q_n)]) for q_n in (22,) for i,(R_,cy,z) in enumerate(((.05,.03,1.735),(.18,.03,1.70),(.262,.04,1.58),(.285,.06,1.40),(.31,.10,1.18),(.345,.15,.94),(.385,.20,.70),(.42,.24,.50)))]; g = grid(rows,False,False)
    for d,fl in ((.004,False),(-.004,True)): c.add(G(g.V*[1+d,1+d,1],[f_[::-1] if fl else f_ for f_ in g.F]),'#3a3246',W,.95,colf=lambda x,y,z:mix('#2e2838','#6a5e7e',.75*max(0,sin(x*52)*sin(z*44))**.5))
    r = np.random.default_rng(3)
    for i in range(9): a = rad(-100+25*i); x,y,z = .205*sin(a),-.175*cos(a)+.02,1.665-.02*abs(sin(a)); [c.add(sph(.040-.009*j,.040-.009*j,.022,9,5).rot('y',j*30).at(x+.006*r.normal(),y,z+.012*j),'#ffffff' if i%2 else '#241c2a','head',.8,team=bool(i%2)) for j in range(3)]
    c.meta['muzzle'] = ['handR',*map(float,f.pt((0,0,.5)))]
    fl = lambda u,p: {}
    anims(c,dict(hR=(-.45,-.27,-.10),hL=(.24,-.26,-.24),wR=(-4,0,-66),wL=(-18,0,0),chest=(0,0,-4),head=(2,5,6)),walk=1.2,stride=.30,lean=2,swing=(.03,.02),bob=.012,sway=.6)
    ow(c,1.2,.48,hi=(-.36,-.10,.42),lo=(-.14,-.50,.18),cock=(-10,0,-66),rel=(6,0,-66),tw=16,step=False,extra=dict(hL=[(0,(.24,-.26,-.24)),(.3,(.40,-.10,.30)),(.5,(.30,-.46,.16)),(.8,(.30,-.46,.12)),(1,(.24,-.26,-.24))])); return c

@perso
def fossoyeur():
    """Le Fossoyeur"""
    c = Char('fossoyeur'); ma = '#4e4438'; no = '#26201e'; pe = '#a89a8c'; c.human(.58,1.08,.275,1.17,arm=(.28,.27),hipw=.125); c.meta['skin'] = pe
    pants(c,'#3a3636',(.115,.10,.086,.078),.22,.175); t = torso(c,[(.52,.225,.18),(.66,.23,.19,0,-.01),(.84,.25,.205,0,-.015),(.98,.265,.19,0,-.005),(1.09,.21,.145),(1.16,.10,.09)],ma,24,colf=lambda x,y,z:mix(ma,'#2e2824',.5+.5*sin(x*21+z*13)*sin(z*17)))
    dechire(skirt(c,[(.20,.335,.31,0,.03),(.36,.30,.265,0,.02),(.52,.25,.205),(.62,.235,.19)],ma,34,.7,colf=lambda x,y,z:mix(ma,'#2e2824',.5+.5*sin(x*21+z*13))),.12,None,2,.03)
    c.add(loft([(.60,.243,.200),(.63,.256,.210),(.69,.254,.208),(.72,.240,.198)],24,1),'#ffffff',t.wf,.8,team=True); c.add(box(.10,.03,.10,.012).at(0,-.215,.655),'#a08040','hips',.3,.85); buttons(c,t,(.80,.90,1.0),'#a08040',.09,.017,t.wf)
    c.add(loft([(1.03,.225,.175,0,.0),(1.08,.215,.175,0,.0),(1.14,.170,.145,0,.0),(1.18,.140,.125,0,.0),(1.20,.115,.105,0,0)],24,2),'#ffffff','chest',.95,team=True); [(lambda j:loque(c,[(x,.15,1.10),(x*1.2,.225,.98),(x*1.3,.25,.80),(x*1.5,.24,.58+.07*i)],.080,'#ffffff',j,8,.4,.014,i,team=True))(c.jiggle(f'ec{i}','chest',(x,.16,1.08),(0,.05,-.28),50,5,45)) for i,x in enumerate((.05,-.06))]
    sleeves(c,ma,(.098,.088,.080,.076),.93); [c.shoe(S,no,'#120e0c',.23,.092,.11,'#5a4a3a') for S,_ in S2]
    g_ = .027; [c.hand(S,'#5a4636',1.12,g_,cuff='#3a2e26') for S,_ in S2]; c.meta['gripR'] = c.meta['gripL'] = (g_,1.12); f = c.held('R',g_,1.12)
    c.add(f(tube([(0,0,-.50),(.01,0,0),(0,0,.62)],g_,9,8)),'#7a5a3a','handR',.7); c.add(f(tube([(0,-.11,-.52),(0,.11,-.52)],g_*1.1,8,3)),'#7a5a3a','handR',.7); c.add(f(extr([(-.15,.60),(-.03,.56),(.03,.56),(.15,.60),(.155,.86),(.09,.99),(0,1.04),(-.09,.99),(-.155,.86)],.024,.007).rot('z',90)),'#8a8a92','handR',.35,.8,colf=lambda x,y,z:mix('#9a9aa2','#5a3a28',.5+.5*sin(x*23+y*19+z*31))); c.add(f(tube([(-.0,0,.58),(-.016,0,.86)],[.030,.012],7,4)),'#6a6a72','handR',.4,.8)
    # lanterne à la ceinture, clés
    la = c.jiggle('lant','hips',(.27,-.06,.60),(.02,-.01,-.20),50,3.5,45); c.add(tube([(.27,-.06,.62),(.30,-.07,.54)],.008,5,3),'#2a2428',la); c.add(cyl(.060,.022,.005,8).at(.30,-.07,.53),'#2a2428',la,.4,.7); c.add(cyl(.044,.12,.004,8).at(.30,-.07,.46),'#ffc05a',la,.1,emit=1); c.add(cyl(.060,.022,.005,8).at(.30,-.07,.39),'#2a2428',la,.4,.7); [c.add(tube([(.30+.052*cos(a),-.07+.052*sin(a),.52),(.30+.052*cos(a),-.07+.052*sin(a),.40)],.006,4,3),'#2a2428',la) for a in np.linspace(0,2*pi,5)[:-1]]
    c.head(.235,.225,.25,1.38,pe,1.05); c.eyes(.090,-.185,1.41,.060,'#c8b04a',mix(pe,'#4a3a3a',.4),24,white='#e6dcb8'); nose(c,-.25,1.33,.050,pe,1.3); brows(c,.092,-.215,1.50,'#5a5450',.070,.030,16); smile(c,0,1.245,.075,.05,tilt=0); [c.ear(.235,1.36,.055,pe) if False else c.add(sph(.03,.045,.06,8,6).at(s*.205,.02,1.37),pe,'head',.8) for s in (1,-1)]
    r = np.random.default_rng(4); [c.add(tube([(.185*sin(a),-.165*cos(a),1.265),(.205*sin(a),-.215*cos(a),1.19),(.17*sin(a),-.225*cos(a)-.01,1.10-.05*r.random())],[.030,.032,.004],5,6),mix('#6a645e','#3a3634',r.random()),'head',.95) for a in np.linspace(-1.35,1.35,13)]; [c.add(tube([(.195*sin(a),.03-.17*cos(a),1.50),(.225*sin(a),.05-.19*cos(a),1.38),(.23*sin(a),.06-.19*cos(a),1.24-.05*r.random())],[.030,.032,.004],5,6),mix('#6a645e','#3a3634',r.random()),'head',.95) for a in np.linspace(1.5,2*pi-1.5,12)]
    # haut-de-forme cabossé
    ha = lambda g: g.fn(lambda x,y,z:(x+.10*max(0,z)**1.5+.012*sin(z*22),y+.05*max(0,z),z-.03*max(0,z)*sin(6*math.atan2(y,x)))).rot('x',-9).rot('y',5).at(0,.02,1.565); c.add(ha(lathe([(.001,.36),(.185,.355),(.205,.335),(.190,.18),(.196,.03),(.21,.012),(.315,.0),(.325,-.012),(.21,-.014),(.001,-.014)],26)),no,'head',.8); c.add(ha(lathe([(.200,.035),(.206,.045),(.203,.115),(.197,.12)],26)),'#ffffff','head',.9,team=True); c.add(tube([(.12,-.215,1.60),(.17,-.24,1.78),(.24,-.20,1.90)],[.012,.030,.003],6,8,flat=.3),'#1c1a26','head',.8)
    c.meta['muzzle'] = ['handR',*map(float,f.pt((0,0,.9)))]
    anims(c,dict(hR=(-.26,-.36,-.26),wR=(4,0,0),two=-.38,eL=(.9,.2,-.4),chest=(4,0,-10),head=(-2,0,8)),walk=1.15,stride=.46,lean=5,swing=(.03,.03))
    ow(c,1.15,.50,hi=(-.36,.06,.26),lo=(-.02,-.48,-.16),cock=(-40,0,0),rel=(52,0,0),drop=('two',),extra=dict(hL=[(0,(.12,-.36,-.42)),(.32,(.14,-.24,.06)),(.52,(.10,-.50,-.36)),(1,(.12,-.36,-.42))])); return c

@perso
def objetsh():
    """projectiles et objets de sorts"""
    c = Char('objetsh'); B = lambda n: c.bone(n,'root',(0,0,0)); r = np.random.default_rng(1)
    b = B('crane'); m = c.bone('machc',b,(0,0,0)); tete_coupee(c,b,b,'#a8a898'); c.meta['skin'] = OS
    b = B('corbeau'); corbeau_(lambda g_,k_,**q_:c.add(g_.sc(1.3).at(0,0,-.12),k_,b,**q_),1.)
    b = B('toile'); c.add(sph(.13,seg=14,ring=10),'#e6e2d2',b,.95); [c.add(torus(.134,.008,18,4).rot('x',i*41).rot('z',i*67),'#ffffff',b,.95) for i in range(6)]; [c.add(tube([(0,.10,0),(d*.05,.24,.04*d),(d*.09,.40,.02)],[.020,.010,.002],4,5),'#e6e2d2',b,.95) for d in (-1,0,1)]
    b = B('stele'); tombe_(lambda g,k_: c.add(g.at(0,0,-.40),k_,b,.95),0,0,0,1.05,0)
    b = B('os'); c.add(tube([(0,-.17,0),(0,-.10,0),(0,.10,0),(0,.17,0)],[.030,.020,.020,.030],8,8),OS,b); [c.add(sph(.032,seg=8,ring=6).at(sx*.024,sy*.185,0),OS,b) for sx in (1,-1) for sy in (1,-1)]
    b = B('mainmort'); pe = '#8a9a86'; q_ = Chair((-.40,-.24,-.30),(.42,.26,1.34),.024,.045); q_.fil([(0,.02,-.28),(.01,.01,.02),(.0,.0,.28),(-.01,-.01,.46)],[.120,.095,.080,.095],b,pe).ell((0,-.01,.60),(.165,.080,.175),b,pe)
    for i,(x,a,l) in enumerate(((-.125,-15,.40),(-.045,-4,.48),(.040,6,.46),(.120,17,.38))): d = v3(sin(rad(a)),0,cos(rad(a))); p0 = v3(x,-.01,.70); p1 = p0+d*l*.45+v3(0,-.02,0); p2 = p0+d*l*.78+v3(0,-.09,0); p3 = p0+d*l+v3(0,-.20,-.03); q_.fil([tuple(p) for p in (p0,p1,p2,p3)],[.050,.043,.037,.024],b,pe,.02); griffe(c,tuple(p3),(d[0]*.6,-.8,.1),.10,.024,b,'#1c1814')
    q_.fil([(.12,-.02,.50),(.24,-.07,.60),(.28,-.15,.72)],[.055,.045,.028],b,pe,.03); griffe(c,(.28,-.155,.725),(.1,-.6,.7),.09,.022,b,'#1c1814'); [q_.cap((x,.07,.42),(x*1.7,.065,.70),.012,.014,b,'#c0c4a4',.012) for x in (-.07,-.02,.03,.08)]; q_.grain(.006,13); q_.pose(c,2400,.03,('#4a5a48',6,.6)); c.add(loft([(-.30,.21,.20),(-.12,.19,.18),(-.06,.15,.14)],16,2),'#4a3a2c',b,.95); [c.add(sph(.05+.03*r.random(),seg=7,ring=5).at(.20*cos(a),.18*sin(a),-.12+.03*r.normal()),mix('#4a3a2c','#2c221c',r.random()),b,.95) for a in np.linspace(0,2*pi,11)[:-1]]
    b = B('cloche'); br = '#9a7a3a'; c.add(lathe([(.001,1.10),(.10,1.09),(.20,1.02),(.25,.86),(.28,.60),(.36,.34),(.50,.16),(.52,.06),(.48,.04),(.40,.14),(.30,.36),(.001,.40)],34),br,b,.28,.85,colf=lambda x,y,z:mix(br,'#3e5a46',.75*max(0,sin(x*13+z*9)*sin(y*15+z*5)))); [c.add(lathe([(R_,z-.018),(R_+.022,z),(R_,z+.018)],34),'#c09a4a',b,.28,.85) for R_,z in ((.272,.66),(.263,.76),(.42,.24))]; c.add(tube([(0,0,.62),(0,0,.12)],[.022,.03],7,4),'#3a3034',b,.4,.7); c.add(sph(.085,seg=12,ring=9).at(0,0,.05),'#3a3034',b,.35,.8); c.add(torus(.095,.032,14,7).rot('x',90).at(0,0,1.19),br,b,.28,.85); [c.add(sph(.075,.03,.085,11,8).at(.0+s*0,-.285,.88) if s==0 else sph(.020,.02,.024,7,5).at(s*.028,-.312,.885),OS if s==0 else '#140c10',b,.6) for s in (0,1,-1)]; c.add(box(.16,.16,.90,.02).rot('y',90).at(0,0,1.33),BOIS_,b,.95)
    b = B('nuee'); q_ = Chair((-.75,-.50,.35),(.75,.50,1.25),.040,.10); [q_.ell((x,y,z),(a_,a_*.85,a_*.72),b,'#5a2430') for x,y,z,a_ in ((0,0,.80,.34),(.32,.03,.76,.26),(-.33,.0,.77,.27),(.16,-.12,.92,.24),(-.17,.10,.93,.25),(.52,.0,.72,.16),(-.54,.02,.72,.15))]; q_.grain(.03,5); q_.pose(c,1700,.10,('#1e0e18',4,.7)); [c.add(tube([(x,y,z),(x,y,z-.10),(x,y,z-.17)],[.004,.024,.018],7,5),'#d8202c',b,.1,emit=.35) for x,y,z in zip(r.uniform(-.5,.5,15),r.uniform(-.25,.25,15),r.uniform(.05,.52,15))]
    b = B('follet'); c.add(tube([(0,.34,.03),(0,.18,.0),(0,.02,0),(0,-.12,0)],[.006,.075,.125,.05],9,12),FEU,b,.1,emit=1); c.add(sph(.075,seg=10,ring=8).at(0,-.02,.0),'#f0fff0',b,.1,emit=1); [c.add(tube([(.07*cos(a),.05,.07*sin(a)),(.11*cos(a),.20,.11*sin(a)),(.05*cos(a),.32,.06*sin(a))],[.045,.035,.004],6,6),'#3ad06a',b,.1,emit=1) for a in (.4,2.5,4.6)]; [c.add(sph(.022,seg=6,ring=5).at(o*.045,-.115,.02),'#0c1a10',b) for o in (1,-1)]
    b = B('larme'); c.add(tube([(0,.24,0),(0,.10,0),(0,-.02,0),(0,-.10,0)],[.004,.050,.092,.05],9,10),'#c8141e',b,.1,emit=.35)
    b = B('coeur'); q_ = Chair((-.45,-.36,-.05),(.48,.36,1.0),.026,.06); q_.ell((.12,0,.55),(.20,.17,.22),b,'#8a1620').ell((-.12,0,.55),(.19,.16,.21),b,'#8a1620').cap((0,0,.46),(.03,-.02,.16),.22,.05,b,'#8a1620',.08).fil([(.05,.02,.66),(.10,.03,.82),(.24,.03,.86)],[.075,.065,.055],b,'#a83a34',.03).fil([(-.08,.02,.68),(-.10,.03,.88)],[.065,.055],b,'#5a3a5e',.03).fil([(-.02,-.02,.70),(-.0,-.02,.84)],[.05,.042],b,'#a83a34',.03); [q_.fil([(x,-.15,.62),(x*.7,-.18,.44),(x*.3,-.13,.28)],[.014,.013,.008],b,'#5a3a5e',.014) for x in (-.16,.02,.17)]; q_.pose(c,1500,.04,('#4a0a14',7,.6)); [c.add(cyl(.045,.02,.004,10).rot('y',90 if i==0 else 0).at(*p),'#3a0810',b) for i,p in enumerate(((.265,.03,.86),(-.10,.03,.91)))]
    b = B('dent'); c.add(tube([(0,.10,0),(0,0,0),(0,-.16,.02)],[.05,.045,.004],7,6),'#e6d8ac',b,.35)
    c.bake('idle',1.,lambda u:{},True); return c
BOIS_ = '#5a4030'
