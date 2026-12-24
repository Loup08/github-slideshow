"""Bagarre Funèbre, cinquième lot : ce qui ronge, rampe et bat des ailes"""
from base import *
from chair import *
from persos4 import gait, IDS
from persos9 import plumes, bat_ailes, chute
from persos_h1 import tombe, DIAG
from persos_h2 import OS

@perso
def pesteux():
    """Les Rats Pesteux : la peste sur quatre pattes"""
    c = Char('pesteux'); po = '#5a4c48'; pe = '#a88a80'; no = '#140c10'; ve = '#c8f06a'; sg_ = '#6a1018'
    co = c.bone('corps','root',(0,.16,.24)); bu = c.bone('buste',co,(0,-.02,.27)); te = c.bone('tete',bu,(0,-.23,.29)); ma = c.bone('machoire',te,(0,-.30,.255))
    k = Chair((-.24,-.58,.08),(.24,.42,.52),.0115,.028)
    k.ell((0,.17,.255),(.125,.165,.130),co,po).ell((0,-.02,.285),(.110,.15,.120),bu,po).ell((0,.07,.355),(.075,.15,.05),bu,mix(po,no,.35)).ell((.085,.21,.215),(.060,.095,.085),co,po,sym=True).ell((.075,-.09,.245),(.045,.06,.07),bu,po,sym=True)
    k.cap((0,-.12,.30),(0,-.24,.315),.078,.066,te,po).ell((0,-.27,.320),(.068,.085,.062),te,po).fil([(0,-.32,.310),(0,-.41,.288),(0,-.475,.272)],[.046,.032,.019],te,mix(po,pe,.5),.018).ell((.044,-.30,.300),(.028,.040,.030),te,mix(po,pe,.4),sym=True)
    k.fil([(.034,-.30,.268),(.022,-.37,.245),(0,-.425,.238)],[.020,.017,.013],ma,pe,.012,True).ell((0,-.36,.262),(.026,.075,.012),te,sg_,.008,creux=True).ell((.040,-.345,.338),(.019,.022,.016),te,no,.008,sym=True,creux=True)
    for i in range(4): k.fil([(.03,.02-.045*i,.40),(.090,.0-.045*i,.335),(.098,-.01-.045*i,.25)],[.007]*3,bu,mix(po,no,.6),.010,True,True)
    k.ell((.09,.10,.36),(.05,.06,.04),bu,pe,.014).grain(.005,24); g = k.pose(c,2300,.02,('#3a2e2c',8,.55)); c.skin = g; c.meta['skin'] = po
    braise(c,.0405,-.349,.340,.0115,'#ff3a1e',te); c.add(sph(.016,.014,.013,8,6).at(0,-.492,.275),'#c86a6a',te,.4)
    for s in (1,-1):
        c.add(tube([(s*.010,-.455,.258),(s*.010,-.468,.228),(s*.008,-.460,.196)],[.0085,.0085,.004],5,4,flat=.7),'#e8d89a',te,.3); c.add(tube([(s*.008,-.415,.244),(s*.008,-.432,.262)],[.007,.004],5,3),'#e8d89a',ma,.3)
        e = c.jiggle(f'ore{s}',te,(s*.050,-.235,.368),(s*.03,.02,.06),130,8,25); c.add(sph(.046,.011,.054,12,7).rot('y',s*28).rot('x',-12).at(s*.074,-.228,.402),pe,e,.8); c.add(sph(.030,.010,.037,10,6).rot('y',s*28).rot('x',-12).at(s*.073,-.236,.400),'#7a3a40',e,.8)
        for i in range(4): c.add(tube([(s*.020,-.448,.276-.006*i),(s*(.075+.008*i),-.452+.018*i,.292-.022*i),(s*(.125+.004*i),-.43+.03*i,.300-.034*i)],[.0032,.0024,.0006],3,5),'#d8ccc0',te,sans=True)
    # bubons qui luisent, pelage en bataille
    bv = c.bvh(g); r = np.random.default_rng(4)
    for x,y in ((.05,.12),(-.06,.05),(.03,-.04),(-.04,.21),(.085,.02),(-.09,.15)): h = bv.ray_cast(Vector((x,y,1)),Vector((0,0,-1))); R_ = r.uniform(.016,.027); c.add(sph(R_,seg=9,ring=7).at(np.array(h[0])+np.array(h[1])*R_*.35),ve,co if y>.08 else bu,.15,emit=.75); c.add(torus(R_*.95,R_*.28,10,4).at(np.array(h[0])+v3(0,0,.002)),'#7a3a40',co if y>.08 else bu,.5)
    poils(c,g,74,.062,.013,po,lambda x,y,z:y>-.20 and z>.20,(0,.8,-.25),'#2c2224',.62,3); poils(c,g,16,.075,.013,mix(po,no,.4),lambda x,y,z:abs(x)<.035 and z>.36 and y>-.18,(0,.5,.5),'#2c2224',.35,6)
    # queue nue à anneaux, collier de chiffon
    q0 = co
    for i,(y,z) in enumerate(((.31,.24),(.47,.20),(.63,.15),(.79,.13))): q0 = c.jiggle(f'q{i}',q0,(0,y,z),(0,.15,-.02),70-10*i,4,34)
    W = lambda p: (lambda f,i: [(f'q{i}',1-(f-i)),(f'q{min(3,i+1)}',f-i)])(*(lambda f:(f,int(f)))(min(3,max(0,(p[1]-.34)/.16)))); Q_y = np.linspace(.28,.98,29); c.add(tube([(.014*sin(y*13),y,float(np.interp(y,[.28,.47,.63,.80,.98],[.245,.195,.150,.130,.150]))) for y in Q_y],[(.032-.030*(i/28)**.8)*(1.14 if i%2 else .93) for i in range(29)],7,29),pe,W,.6)
    c.add(loft([(-.022,.080,.076),(0,.094,.090),(.022,.084,.080)],18,2).rot('x',74).at(0,-.165,.300),'#ffffff',bu,.95,team=True); [(lambda j:loque(c,[(x,-.12,.245),(x*1.4,-.13,.18),(x*1.6,-.11,.10)],.038,'#ffffff',j,6,.3,.010,i,team=True))(c.jiggle(f'col{i}',bu,(x,-.13,.24),(0,0,-.12),55,5,45)) for i,x in enumerate((.035,-.04))]
    c.add(loft([(-.03,.128,.134),(0,.137,.143),(.03,.130,.136)],20,2).rot('x',90).at(0,.215,.252),'#ffffff',co,.95,team=True)
    for id,par,hip,but,L,r_,pole in (('AvL',bu,(.075,-.10,.235),(.095,-.16,.03),.25,(.026,.022,.018,.014),(.5,.9,.2)),('AvR',bu,(-.075,-.10,.235),(-.095,-.16,.03),.25,(.026,.022,.018,.014),(-.5,.9,.2)),('ArL',co,(.095,.21,.205),(.125,.20,.03),.27,(.044,.034,.022,.016),(.6,-.9,.1)),('ArR',co,(-.095,.21,.205),(-.125,.20,.03),.27,(.044,.034,.022,.016),(-.6,-.9,.1))):
        f,t = patte(c,id,par,hip,but,L,r_,mix(po,pe,.35),pole); c.add(f(sph(.022,.040,.013,9,6).at(0,-.018,-.016)),pe,t)
        for i in range(4): x = (i-1.5)*.013; c.add(f(tube([(x,-.040,-.014),(x*1.5,-.066,-.010),(x*1.7,-.084,-.022)],[.0065,.0058,.002],5,4)),pe,t)
    c.meta['muzzle'] = ['tete',0,-.46,.26]; N = lambda u: {'machoire':(4+6*sin(8*pi*u),0,0)}
    cuit(c,'idle',1.4,lambda u:{**N(u),'corps_p':(0,0,.006*sin(4*pi*u)),'buste':(-6+4*sin(2*pi*u),0,6*sin(2*pi*u)),'tete':(4+7*sin(6*pi*u),0,13*sin(2*pi*u+.7))},True)
    cuit(c,'walk',.32,lambda u:{**N(u),**gait(u,IDS,.26,.055,.45,{'AvL':0,'AvR':.12,'ArL':.5,'ArR':.62}),'corps_p':(0,0,.022*sin(2*pi*u)),'corps':(8*sin(2*pi*u+.5),0,4*cos(2*pi*u)),'buste':(-9*sin(2*pi*u),0,-6*cos(2*pi*u)),'tete':(3,0,3*cos(2*pi*u))},True,stride=.26/(.45*.32))
    cuit(c,'attack',.5,keys(dict(rootp=[(0,(0,0,0)),(.24,(0,.07,-.02)),(.44,(0,-.17,.10)),(.62,(0,-.08,.01)),(1,(0,0,0))],corps=[(0,(0,0,0)),(.24,(8,0,0)),(.44,(-26,0,0)),(.64,(4,0,0)),(1,(0,0,0))],tete=[(0,(0,0,0)),(.24,(-22,0,0)),(.45,(24,0,0)),(.56,(18,0,16)),(.68,(16,0,-14)),(1,(0,0,0))],machoire=[(0,(4,0,0)),(.28,(38,0,0)),(.42,(36,0,0)),(.48,(-2,0,0)),(1,(4,0,0))],f_AvL=[(0,(0,0,0,0)),(.24,(0,0,0,0)),(.44,(-.02,-.10,.13,-30)),(.64,(0,0,0,0)),(1,(0,0,0,0))],f_AvR=[(0,(0,0,0,0)),(.24,(0,0,0,0)),(.44,(.02,-.10,.12,-30)),(.64,(0,0,0,0)),(1,(0,0,0,0))])),hit=.45)
    tombe(c,.65,.07,-.03,{'machoire':[(0,(4,0,0)),(.3,(34,0,0)),(1,(22,0,0))]})
    cuit(c,'win',.7,lambda u:{'corps':(-40+4*sin(4*pi*u),0,0),'corps_p':(0,.03,.07),'buste':(-12,0,6*sin(2*pi*u)),'tete':(30,0,16*sin(4*pi*u)),**N(u),'f_AvL':(-.03,-.0,.24+.03*sin(8*pi*u),-40),'f_AvR':(.03,.0,.24-.03*sin(8*pi*u),-40)},True); return c

@perso
def ver():
    """Le Ver des Tombes : il passe dessous, il sort au milieu"""
    c = Char('ver'); pe = '#a87a78'; cl = '#d0a89a'; no = '#120a0c'; sg_ = '#6a0e18'; N = 7; H = 1.86; Z = [i*H/N for i in range(N)]; b = 'root'; rad_ = lambda z: float(np.interp(z,[-.5,0,.3,.8,1.3,1.62,1.86],[.21,.235,.255,.262,.250,.262,.225]))
    for i in range(N): b = c.bone(f's{i}',b,(0,0,Z[i]))
    def W(p): f = min(N-1,max(0,p[2]/(H/N)-.5)); i = int(f); t = f-i; t = t*t*(3-2*t); return [(f's{i}',1-t),(f's{min(N-1,i+1)}',t)]
    n = 121; zz = np.linspace(-.46,H,n); an = lambda z: 1+.050*abs(sin(z*pi/.098))**.7-.02
    def col(x,y,z): f = abs(sin(z*pi/.098)); return mix(mix(mix('#5a3a40',pe,f**.6),cl,.75*max(0,-y/rad_(z)-.25)),'#4a2a34',.55*max(0,sin(x*19+z*7)*sin(z*11+y*9)))
    g = tube([(.012*sin(z*9),.010*cos(z*7),z) for z in zz],[rad_(z)*an(z) for z in zz],22,n,cap='flat'); c.add(g,pe,W,.35,colf=col); c.skin = g; c.meta['skin'] = pe; te = f's{N-1}'
    # soies noires sur les flancs, veines
    r = np.random.default_rng(5)
    for z in np.arange(.10,1.66,.098):
        for s in (1,-1):
            for a in (62,96): a_ = rad(a)*s; R_ = rad_(z); p = v3(R_*sin(a_),-R_*cos(a_),z+.049); c.add(tube([p,p+v3(sin(a_),-cos(a_),-.3)*.05,p+v3(sin(a_)*.8,-cos(a_)*.8,-.9)*.10],[.012,.008,.001],4,4),'#2a161c',W,.4)
    # gueule : quatre lèvres, trois couronnes de dents, une lueur au fond
    c.add(lathe([(.225,H-.02),(.205,H+.02),(.150,H-.04),(.105,H-.16),(.05,H-.30),(.001,H-.36)],26),sg_,te,.2,colf=lambda x,y,z:mix(sg_,'#2a0408',min(1,max(0,(H-.02-z)*3.5)))); c.add(sph(.052,seg=10,ring=7).at(0,0,H-.31),'#ffb04a',te,.1,emit=1)
    for R_,z,m,l in ((.178,H-.005,17,.080),(.128,H-.075,14,.066),(.090,H-.165,11,.052)):
        for i in range(m): a = 2*pi*i/m+R_*9; L = l*r.uniform(.75,1.25); c.add(tube([(R_*cos(a),R_*sin(a),z),(R_*.80*cos(a),R_*.80*sin(a),z+L*.42),(R_*.52*cos(a),R_*.52*sin(a),z+L*.50)],[.0155,.011,.001],5,4),mix('#e8d8a8','#8a6a3a',r.random()*.5),te,.3)
    ND = 9; AD = [360*i/ND+(7 if i%2 else -5) for i in range(ND)]; mo_ = '#b4a294'   # des doigts, tout autour de la bouche
    c.add(torus(.214,.034,30,9).at(0,0,H+.004),mix(pe,'#5a3a40',.35),te,.35)
    for i,a in enumerate(AD):
        L = c.bone(f'lev{i}',te,(.212*sin(rad(a)),-.212*cos(rad(a)),H)); q_ = lambda G_: G_.rot('z',a); l = (.40,.45,.37,.43,.34,.46,.38,.42,.36)[i]; y0 = -.212
        c.add(q_(tube([(0,y0,H-.05),(0,y0-.006,H+l*.10),(0,y0-.028,H+l*.28),(0,y0-.050,H+l*.40),(0,y0-.050,H+l*.56),(0,y0-.040,H+l*.70),(0,y0-.008,H+l*.86),(0,y0+.036,H+l*.97),(0,y0+.052,H+l)],[.046,.041,.036,.042,.034,.038,.031,.027,.012],10,19)),mo_,L,.5,colf=lambda x,y,z,l=l:mix(mix(mo_,'#6a4a4a',.55*max(0,1-abs(z-H-l*.40)/.035)+.55*max(0,1-abs(z-H-l*.70)/.03)),pe,max(0,1-(z-H)/.10)))
        [c.add(q_(tube([(-.026,y0-.075+dz*.6,H+l*f+dz),(0,y0-.090+dz*.6,H+l*f+dz),(.026,y0-.075+dz*.6,H+l*f+dz)],[.001,.0045,.001],4,5)),'#4a2e30',L,.9,sans=True) for f in (.40,.69) for dz in (-.012,.012)]
        c.add(q_(tube([(0,y0-.024,H+l*.88),(0,y0+.018,H+l*.985),(0,y0+.075,H+l*1.045)],[.020,.021,.004],7,6,flat=.45)),'#1c1414',L,.3)
    # couronne mortuaire coincée autour du cou, ruban
    R_ = .300; z0 = 1.34; wt = f's{N-2}'; c.add(torus(R_-.008,.050,32,9).at(0,0,z0),'#1e2a1e',wt,.95)
    for i in range(54): a = 2*pi*i/54+r.uniform(-.05,.05); e = r.uniform(-1,1); p = v3((R_+.03)*cos(a),(R_+.03)*sin(a),z0+.034*e); d = nrm(v3(cos(a+.5*(1 if i%2 else -1)),sin(a+.5*(1 if i%2 else -1)),.9*e)); c.add(tube([p,p+d*.045,p+d*.088],[.006,.021,.002],5,4,flat=.35),mix('#2c4030','#5a5a34',r.random()),wt,.9)
    for i in range(11):
        a = 2*pi*i/11; p = v3((R_+.052)*cos(a),(R_+.052)*sin(a),z0+.012*(-1)**i); c.add(sph(.045,.045,.035,10,6).at(p),'#ffffff',wt,.8,team=True); [c.add(tube([p+v3(cos(a),sin(a),0)*.02+v3(-sin(a)*cos(t),cos(a)*cos(t),sin(t))*.012,p+v3(cos(a),sin(a),0)*.042+v3(-sin(a)*cos(t),cos(a)*cos(t),sin(t))*.040],[.012,.016],5,3,flat=.5),'#ffffff',wt,.8,team=True) for t in np.linspace(0,2*pi,6)[:-1]]
    for i,(x,l) in enumerate(((.075,.52),(-.06,.44))): j = c.jiggle(f'rub{i}',wt,(x,-R_-.05,z0-.03),(0,-.02,-.30),50,5,45); loque(c,[(x*.6,-R_-.055,z0),(x,-R_-.075,z0-.14),(x*1.4,-R_-.065,z0-.30),(x*1.6,-R_-.07,z0-l)],.062,'#ffffff',j,8,.7,.012,i,team=True)
    # la terre qu'il soulève
    mo = c.bone('motte','root',(0,0,0))
    for i in range(24): a = 2*pi*i/24+r.uniform(-.1,.1); R_ = r.uniform(.24,.46); s_ = r.uniform(.07,.13)*(1.25-R_); c.add(sph(s_*1.3,s_*1.2,s_,8,6).fn(lambda x,y,z,q_=i:(x*(1+.18*sin(q_+z*40)),y,z)).at(R_*cos(a),R_*sin(a),.02+.10*(.5-R_)),mix('#4a3a30','#241a18',r.random()),mo,.95)
    c.add(sph(.33,.40,.15,16,7,0,90),'#3a2c26',mo,.95,colf=lambda x,y,z:mix('#4a3a30','#201614',.5+.5*sin(x*31+y*23)*sin(y*37))); [c.add(tube([(x,y,.06),(x*1.2,y*1.1,.16),(x*1.35,y*1.2,.24)],[.018,.013,.002],5,4),mix('#6a5a44','#3a4a30',r.random()),mo) for x,y in ((.16,.10),(-.14,.18),(-.2,-.12),(.1,-.22))]
    c.meta['muzzle'] = [te,0,0,H+.1]
    S = lambda a,b=0.: {f's{i}':(a[i],b*(1 if i%2 else -1)*(i>1),0) for i in range(N)}; LV = lambda o: {f'lev{i}':(((o+(o>20)*7*sin(i*2.4))*cos(rad(a))),((o+(o>20)*7*sin(i*2.4))*sin(rad(a))),0) for i,a in enumerate(AD)}
    base = [-10,-14,-8,6,20,30,34]
    def idle(u): s = sin(2*pi*u); return {**{f's{i}':(base[i]+3*sin(2*pi*u-i*.55),5*sin(2*pi*u-i*.7),3*sin(2*pi*u)) for i in range(N)},**{k_:tuple(q_+4*sin(6*pi*u+int(k_[3:])*1.7)*(n_<2) for n_,q_ in enumerate(v)) for k_,v in LV(-12+22*max(0,sin(2*pi*u))).items()}}
    c.bake('idle',2.4,idle,True)
    c.bake('walk',.7,lambda u:{**S([40,30,20,10,10,10,10]),'rootp':(0,0,-1.75),'s0_p':(0,0,-.35),**LV(-34),'motte_p':(0,.04*sin(2*pi*u),1.75+.035*sin(4*pi*u)),'motte':(4*sin(4*pi*u),7*sin(2*pi*u),5*sin(2*pi*u))},True,stride=1.4)
    K_ = keys(dict(s0=[(0,(-10,0,0)),(.34,(-22,0,0)),(.47,(22,0,0)),(.62,(20,0,0)),(1,(-10,0,0))],s1=[(0,(-14,0,0)),(.34,(-22,0,0)),(.47,(24,0,0)),(.62,(22,0,0)),(1,(-14,0,0))],s2=[(0,(-8,0,0)),(.34,(-20,0,0)),(.47,(26,0,0)),(.62,(24,0,0)),(1,(-8,0,0))],s3=[(0,(6,0,0)),(.34,(-10,0,0)),(.48,(24,0,0)),(.62,(20,0,0)),(1,(6,0,0))],s4=[(0,(20,0,0)),(.34,(14,0,0)),(.48,(16,0,0)),(1,(20,0,0))],s5=[(0,(30,0,0)),(.34,(34,0,0)),(.48,(6,0,0)),(1,(30,0,0))],s6=[(0,(34,0,0)),(.34,(40,0,0)),(.48,(0,0,0)),(.7,(0,0,0)),(1,(34,0,0))],o=[(0,(-8,)),(.34,(64,)),(.44,(62,)),(.50,(-30,)),(.7,(-26,)),(1,(-8,))]))
    val = lambda v: v[0] if hasattr(v,'__len__') else v; c.bake('attack',1.05,lambda u:(lambda k_:{**{n_:v for n_,v in k_.items() if n_ != 'o'},**LV(val(k_['o']))})(K_(u)),hit=.47)
    so = keys(dict(rootp=[(0,(0,0,-1.9)),(.42,(0,0,.16)),(.56,(0,0,0)),(1,(0,0,0))],o=[(0,(-24,)),(.25,(-20,)),(.42,(66,)),(.70,(58,)),(1,(-4,))],m=[(0,(1.75,)),(.42,(0,)),(1,(0,))]))
    def sort_(u): k_ = so(u); e = min(1,u/.42); f = max(0,(u-.55)/.45); f = f*f*(3-2*f); return {**{f's{i}':((base[i])*f-5*(1-f)*e,0,0) for i in range(N)},'rootp':k_['rootp'],**LV(val(k_['o'])),'motte_p':(0,0,val(k_['m']))}
    c.bake('special',.85,sort_)
    c.bake('dead',1.2,lambda u:(lambda e,f:{**{f's{i}':(base[i]*(1-e)+(24+3*i)*e-6*sin(14*u+i)*(1-u),(10*sin(20*u+i))*(1-u),0) for i in range(N)},**LV(50*(1-e)-10*e),'rootp':(0,0,-1.0*f),'motte_p':(0,0,1.0*f)})(min(1,u/.6)**1.6,max(0,(u-.68)/.32)**2))
    c.bake('win',1.4,lambda u:{**{f's{i}':(-9+8*sin(2*pi*u-i*.5),12*sin(2*pi*u-i*.6),0) for i in range(N)},**LV(34+26*sin(4*pi*u)),'rootp':(0,0,.06)},True); return c

@perso
def freux():
    """Les Freux : crâne nu, plumes de charbon"""
    c = Char('freux'); no = '#24202c'; bl = '#4a4660'; b = c.bone('corps','root',(0,.02,.40)); te = c.bone('tete',b,(0,-.15,.47)); be = c.bone('bec',te,(0,-.24,.475)); qu = c.bone('queue',b,(0,.22,.40))
    k = Chair((-.20,-.30,.20),(.20,.42,.62),.0125,.03); k.ell((0,.04,.40),(.105,.19,.100),b,no).ell((0,-.07,.41),(.100,.115,.098),b,no).cap((0,-.10,.44),(0,-.17,.485),.072,.054,te,no).cap((0,.18,.40),(0,.27,.385),.058,.035,qu,no); k.grain(.006,20); g = k.pose(c,1300,.02,(bl,8,.5)); c.skin = g; c.meta['skin'] = no
    poils(c,g,64,.085,.019,no,lambda x,y,z:y>-.17,(0,.95,-.15),bl,.72,3); poils(c,g,18,.075,.015,no,lambda x,y,z:y<-.05 and z>.40,(0,.55,.10),bl,.45,5)
    # tête d'os
    q_ = Chair((-.10,-.50,.38),(.10,-.10,.60),.0085,.015); q_.ell((0,-.205,.505),(.050,.062,.048),te,OS).fil([(0,-.25,.500),(0,-.33,.490),(0,-.40,.470),(0,-.450,.436)],[.032,.023,.016,.006],te,OS,.014).ell((.036,-.228,.512),(.018,.021,.018),te,'#120a0e',.007,sym=True,creux=True).ell((.014,-.300,.504),(.006,.020,.006),te,'#120a0e',.004,sym=True,creux=True); q_.grain(.0016,40); q_.pose(c,700,.012,('#8a7a58',14,.5)); braise(c,.036,-.224,.512,.0095,'#ff4a22',te)
    c.add(tube([(0,-.235,.470),(0,-.33,.462),(0,-.405,.446)],[.022,.016,.003],7,6,flat=.8),mix(OS,'#8a7a58',.3),be,.7)
    for s in (1,-1): c.add(tube([(s*.035,.03,.32),(s*.040,.10,.27),(s*.042,.17,.25)],[.013,.009,.008],6,5),'#3a3434',b); [c.add(tube([(s*.042,.17,.25),(s*.042+d*.018,.215,.235),(s*.042+d*.022,.235,.205)],[.007,.006,.001],5,4),'#3a3434',b) for d in (-1,0,1)]
    for i in range(7): a = (i-3)*9; c.add(tube([(.010*(i-3),.25,.39),(.028*(i-3),.38,.375-.004*abs(i-3)),(.040*(i-3),.52-.018*abs(i-3),.36)],[.016,.028,.006],6,6,flat=.22),mix(no,bl,.25*(i%2)),qu)
    plumes(c,b,.075,.44,no,bl,.62,9,-.03)
    c.add(loft([(-.022,.068,.066),(0,.078,.076),(.022,.072,.070)],18,2).rot('x',52).at(0,-.135,.460),'#ffffff',b,.95,team=True); [(lambda j:loque(c,[(x,-.12,.40),(x*1.2,-.13,.31),(x*1.5,-.08,.22),(x*1.7,-.05,.14+.04*i)],.036,'#ffffff',j,7,.3,.010,i,team=True))(c.jiggle(f'rub{i}',b,(x,-.12,.40),(0,.06,-.16),45,4,55)) for i,x in enumerate((.03,-.035))]
    c.meta['muzzle'] = ['tete',0,-.44,.45]; c.meta['fly'] = 1; W_ = bat_ailes(48); fl = lambda t: lambda u: W_(u,{'corps':(t,0,0),'corps_p':(0,0,-.035*sin(2*pi*u)),'tete':(-t*.6+4*sin(2*pi*u),0,0),'queue':(8*sin(2*pi*u+.6),0,0)})
    c.bake('idle',1.5,lambda u:{**fl(-16)((u*4)%1),'tete':(8,0,18*sin(2*pi*u)),'bec':(max(0,sin(4*pi*u))*16,0,0)},True); c.bake('walk',.42,lambda u:{**fl(6)(u),'corps':(6,4*sin(2*pi*u),0)},True,stride=1); f0 = fl(-6)
    c.bake('attack',.6,lambda u:{**f0((u*2)%1),**keys(dict(rootp=[(0,(0,0,0)),(.26,(0,.12,.12)),(.46,(0,-.24,-.12)),(.62,(0,-.10,.02)),(1,(0,0,0))],corps=[(0,(-6,0,0)),(.26,(-30,0,0)),(.46,(34,0,0)),(.66,(0,0,0)),(1,(-6,0,0))],tete=[(0,(4,0,0)),(.26,(-20,0,0)),(.46,(26,0,0)),(.56,(0,0,0)),(.64,(20,0,0)),(1,(4,0,0))],bec=[(0,(0,0,0)),(.28,(26,0,0)),(.44,(22,0,0)),(.48,(0,0,0)),(1,(0,0,0))]))(u)},hit=.46)
    chute(c,fl(0),.8); c.bake('win',.9,lambda u:{**fl(-24)((u*3)%1),'root':(0,0,360*u),'bec':(20*max(0,sin(6*pi*u)),0,0)},True); return c

def _aile(c, par, os, s, pts_a, pts_f, dos, motif, y0):
    """aile de papillon : du bord d'attaque au bord de fuite, deux faces, nervures"""
    a = spl([v3(s*x,y,z) for x,y,z in pts_a],15); f = spl([v3(s*x,y,z) for x,y,z in pts_f],15); rows = [a+(f-a)*t+v3(0,0,1)*np.array([.022*sin(pi*t)*sin(pi*u) for u in np.linspace(0,1,15)])[:,None] for t in np.linspace(0,1,10)]; g = grid(rows,False,False); q_ = g.F[0]; nn = np.cross(g.V[q_[1]]-g.V[q_[0]],g.V[q_[2]]-g.V[q_[0]]); up = [x if nn[2] > 0 else x[::-1] for x in g.F]
    c.add(G(g.V+[0,0,.006],up),dos,os,.95,colf=motif); c.add(G(g.V-[0,0,.006],[x[::-1] for x in up]),mix(dos,'#1a1418',.35),os,.95,colf=lambda *p:mix(motif(*p),'#1a1418',.35))
    c.add(tube([tuple(p) for p in a],[.030,.024,.017,.006],7,15),'#2c2224',os,.9); [c.add(tube([tuple(rows[0][1]),tuple(rows[4][min(14,i+1)]+[0,0,.012]),tuple(rows[9][i]+[0,0,.008])],[.010,.007,.002],4,8),'#2c2224',os,.9) for i in (3,6,9,12)]; return rows
@perso
def phalene():
    """La Phalène : une tête de mort sur le dos, de la poudre plein les ailes"""
    c = Char('phalene'); br = '#6a5644'; cl = '#c8b08a'; no = '#2a2022'; Z = .60; b = c.bone('corps','root',(0,0,Z)); ab = c.bone('abdo',b,(0,.14,Z-.01)); te = c.bone('tete',b,(0,-.19,Z+.01))
    k = Chair((-.24,-.44,Z-.24),(.24,.76,Z+.24),.0165,.035); k.ell((0,-.02,Z),(.155,.195,.145),b,br).ell((0,-.25,Z+.005),(.088,.080,.082),te,mix(br,no,.4))
    for i in range(6): k.ell((0,.20+.075*i,Z-.010-.006*i),(.112-.013*i,.052,.100-.012*i),ab,br if i%2 else cl,.012)
    k.grain(.006,20); g = k.pose(c,2300,.02,(no,8,.35)); c.skin = g; c.meta['skin'] = br
    poils(c,g,120,.10,.019,br,lambda x,y,z:-.20<y<.15 and not (z>Z+.10 and abs(x)<.085),(0,.7,-.1),cl,.45,3); poils(c,g,16,.10,.016,no,lambda x,y,z:y>.60,(0,1,0),br,.7,4)
    # la tête de mort du thorax : plaque d'os aux couleurs de l'équipe
    bv = c.bvh(g); top = lambda x,y,o=0.: (lambda h: np.array(h[0])+np.array(h[1])*o)(bv.ray_cast(Vector((x,y,3)),Vector((0,0,-1)))); PT = [(0,-.135),(.058,-.120),(.082,-.065),(.076,-.005),(.048,.030),(.044,.075),(0,.085)]; P = PT+[(-x,y) for x,y in PT[-2:0:-1]]
    n = len(P); V = [top(0,-.03,.022)]+[top(x*t,-.03+(y+.03)*t,.020) for t in (.5,.98) for x,y in P]+[top(x*1.05,-.03+(y+.03)*1.05,-.01) for x,y in P]; F = [(0,1+(j+1)%n,1+j) for j in range(n)]+[(1+i*n+j,1+i*n+(j+1)%n,1+(i+1)*n+(j+1)%n,1+(i+1)*n+j) for i in range(2) for j in range(n)]; G_ = G(np.array(V),F); q_ = G_.F[0]; G_.F = G_.F if np.cross(G_.V[q_[1]]-G_.V[q_[0]],G_.V[q_[2]]-G_.V[q_[0]])[2] > 0 else [x[::-1] for x in G_.F]; c.add(G_,'#ffffff',b,.8,team=True,grad=0)
    for s in (1,-1): c.add(sph(.023,.028,.010,10,6).at(top(s*.036,-.055,.026)),'#0c0608',b); c.add(sph(.007,.013,.006,7,5).at(top(s*.010,-.005,.026)),'#0c0608',b)
    [c.add(tube([tuple(top(x,.028,.026)),tuple(top(x,.075,.026))],.0036,4,3),'#0c0608',b) for x in (-.026,-.009,.009,.026)]
    # yeux à facettes, trompe, antennes en plume, pattes
    for s in (1,-1):
        c.add(sph(.052,.050,.056,13,10).at(s*.066,-.292,Z+.018),'#ff8a2a',te,.15,emit=.75,colf=lambda x,y,z:mix('#ffb040','#a8240a',.5+.5*sin(x*170)*sin(z*170)))
        an = c.jiggle(f'ant{s}',te,(s*.040,-.285,Z+.075),(s*.12,-.14,.16),70,5,30); A = spl([(s*.036,-.285,Z+.068),(s*.10,-.36,Z+.17),(s*.22,-.42,Z+.23),(s*.33,-.41,Z+.23)],15); c.add(tube([tuple(p) for p in A],[.009,.007,.003],5,15),no,an)
        for i in range(2,15): t = i/14; l = .075*sin(pi*(.12+.8*t)); d = nrm(A[min(14,i+1)]-A[i-1]); [c.add(tube([A[i],A[i]+d*l*.55+v3(0,0,o*l)+v3(0,-.2*l,0)],[.0050,.0012],4,3),cl,an) for o in (1,-1)]
        for i,(y,dy) in enumerate(((-.12,-.12),(-.02,.02),(.07,.13))): p = c.jiggle(f'pat{i}{s}',b,(s*.085,y,Z-.10),(s*.05,dy*.4,-.16),60,5,30); c.add(tube([(s*.08,y,Z-.10),(s*.19,y+dy*.4,Z-.12),(s*.23,y+dy,Z-.26),(s*.27,y+dy*1.2,Z-.33)],[.016,.013,.009,.003],6,9),no,p); 
    c.add(tube([(0,-.31,Z-.03),(0,-.37,Z-.07),(0,-.375,Z-.13),(0,-.335,Z-.15),(0,-.315,Z-.12)],[.012,.010,.009,.008,.006],6,12),no,te)
    # deux paires d'ailes : ocelles d'équipe
    def mot(cx,cy,R_):
        def f(x,y,z): d = math.hypot(abs(x)-cx,y-cy)/R_; w = .5+.5*sin(abs(x)*30+4*sin(y*13)); return mix(mix(br,cl,.75*w**2),no,.75*(abs(d-1.32)<.22)+.45*max(0,sin(y*31+abs(x)*9))**3*(d>1.6))
        return f
    for s in (1,-1):
        h_ = c.bone(f'aile{s}',b,(s*.10,-.08,Z+.05)); e_ = c.bone(f'bas{s}',b,(s*.10,.06,Z+.03)); zz = Z+.05
        c1 = (.62,-.02); r1 = _aile(c,b,h_,s,[(.10,-.09,zz),(.42,-.32,zz+.03),(.78,-.42,zz+.05),(1.04,-.36,zz+.04)],[(.10,.04,zz),(.36,.18,zz+.01),(.66,.25,zz+.02),(1.04,-.36+.12,zz+.04)],br,mot(.60,-.08,.105),0)
        r2 = _aile(c,b,e_,s,[(.09,.03,zz-.02),(.34,.10,zz-.02),(.60,.24,zz-.01),(.68,.42,zz-.02)],[(.08,.12,zz-.02),(.18,.44,zz-.03),(.40,.60,zz-.03),(.68,.46,zz-.02)],mix(br,'#8a4a34',.4),mot(.42,.34,.085),0)
        wa,wb = [BVHTree.FromPolygons([tuple(p) for p in np.vstack(r_)],[(i_*15+j_,i_*15+j_+1,(i_+1)*15+j_+1,(i_+1)*15+j_) for i_ in range(9) for j_ in range(14)]) for r_ in (r1,r2)]; surf = lambda x,y,o: (lambda h:h[0].z)((wa if o==h_ else wb).ray_cast(Vector((x,y,3)),Vector((0,0,-1))))+.004
        oc = lambda cx,cy,R_,os,z,k_: [c.add(cyl(R_*q_,.010+.004*i,.002,18).fn(lambda x,y,z:(s*cx+x,cy+y,z+surf(s*cx+x,cy+y,os))),'#ffffff' if t_ else no,os,.7,team=t_) for i,(q_,t_) in enumerate(((1.12,False),(1.0,True),(.52,False)))]; oc(.60,-.08,.105,h_,zz+.045,0); oc(.42,.34,.085,e_,zz+.018,0); c.add(sph(.022,.022,.010,8,5).at(s*.60-.02,-.10,surf(s*.6-.02,-.10,h_)+.014),'#fff4d8',h_,emit=1); c.add(sph(.018,.018,.010,8,5).at(s*.42-.018,.32,surf(s*.42-.018,.32,e_)+.014),'#fff4d8',e_,emit=1)
        for i in range(8): x,y = .30+.095*i,float(np.interp(.30+.095*i,[.30,.66,1.0],[.17,.25,-.20])); c.add(tube([(s*x,y-.02,zz+.015),(s*(x+.02),y+.045,zz+.01),(s*(x+.025),y+.085+.03*(i%2),zz)],[.014,.011,.002],4,4,flat=.4),cl if i%2 else br,h_)
    c.meta['muzzle'] = ['corps',0,0,Z-.2]; c.meta['fly'] = 1
    def B(u,a=44,m=10): t = 2*pi*u; return {**{f'aile{s}':(0,-s*(a*cos(t)+m),s*6*sin(t)) for s in (1,-1)},**{f'bas{s}':(0,-s*(a*.85*cos(t-.45)+m-3),0) for s in (1,-1)},'corps_p':(0,0,-.055*sin(t)),'abdo':(7*sin(t+.5),0,0)}
    c.bake('idle',1.6,lambda u:{**B((u*4)%1),'corps':(-8+3*sin(2*pi*u),6*sin(2*pi*u),0),'tete':(0,0,10*sin(2*pi*u))},True); c.bake('walk',.8,lambda u:{**B((u*2)%1,50),'corps':(9,7*sin(2*pi*u),4*sin(2*pi*u))},True,stride=1)
    K_ = keys(dict(corps=[(0,(-8,0,0)),(.30,(-30,0,0)),(.44,(-4,0,0)),(1,(-8,0,0))],rootp=[(0,(0,0,0)),(.30,(0,.05,.16)),(.44,(0,0,.02)),(1,(0,0,0))]))
    c.bake('attack',.9,lambda u:{**B(min(1,u/.30)*.5+3*max(0,(u-.30)/.70) if u>.30 else u/.30*1.0,62,6),**K_(u)},hit=.42)
    c.bake('dead',1.0,lambda u:{**B(.1+u*1.5,40*(1-u),40*u),'root':(-50*min(1,u*1.2),30*sin(5*u),300*u),'rootp':(0,0,.2*(1-u)**2-.2-.30*u*u)}); c.bake('win',1.2,lambda u:{**B((u*4)%1,60),'root':(0,0,360*u),'corps':(-20,0,0)},True); return c
