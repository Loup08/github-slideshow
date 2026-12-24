"""Bagarre Funèbre, deuxième lot : les revenants sur deux jambes"""
from base import *
from chair import *
from persos2 import ow
OS = '#cfc6a4'

def os_long(c, S, kind, r, col=OS, **k):
    """os d'un membre : fin au milieu, renflé aux articulations"""
    c.limb(S, kind, (r*1.55,r*1.2,r*.78,r*.72,r*.95,r*1.5,r*1.25,r*.72,r*.66,r*.80,r*1.25), col, n=21, seg=8, plis=False, **k)
def cage(c, z0, z1, rx, ry, col=OS, n=6, yb=.0, r=.014):
    """colonne et côtes"""
    hz = c.P('hips')[2]; W = lambda p: (lambda f: [('hips',1-f),('chest',f)])(min(1,max(0,(p[2]-hz-.02)/.12)))
    for i, z in enumerate(np.arange(hz+.02, z1+.10, .042)): y = yb+ry*.62+.02*sin((z-hz)*7); c.add(sph(.026,.030,.019,9,6).at(0,y,z), col, W); c.add(tube([(0,y+.02,z),(0,y+.055,z-.012)],[.011,.003],5,3), col, W)
    for i in range(n):
        f = i/(n-1); z = z0+(z1-z0)*f; kx = rx*(.80+.30*sin(pi*min(1,.25+.55*f))-(.22*max(0,f-.6)/.4)); ky = ry*(.90+.12*sin(pi*f))
        for s in (1,-1): c.add(tube([(s*.015,yb+ky*.70,z+.045),(s*kx*.72,yb+ky*.72,z+.035),(s*kx,yb,z),(s*kx*.72,yb-ky*.80,z-.035),(s*.022,yb-ky*.98,z-.030 if f>.3 else z-.045)],[r*.8,r,r,r*.95,r*.7],6,12), col, 'chest')
    c.add(tube([(0,yb-ry*.98,z0+(z1-z0)*.30),(0,yb-ry*1.0,z0+(z1-z0)*.6),(0,yb-ry*.92,z1)],[.014,.021,.026],7,7,flat=.6), col, 'chest')
    for s in (1,-1): p = c.P('arm'+('L' if s>0 else 'R')); c.add(tube([(s*.02,yb-ry*.85,z1+.02),(p[0]*.55,yb-ry*.55,z1+.045),(p[0]*.95,0,p[2]+.03)],[.014,.013,.017],6,8), col, 'chest'); c.add(extr([(-.05,.07),(.06,.06),(.02,-.09)],.018,.006).rot('y',s*8).at(s*rx*.62,yb+ry*.80,z1-.06), col, 'chest')

@perso
def squelette():
    """jeton : soldat relevé d'entre les morts"""
    c = Char('squelette'); c.human(.52,1.00,.205,1.10,arm=(.25,.24),hipw=.095); c.meta['skin'] = OS; ma = c.bone('machoire','head',(0,-.02,1.27))
    k = Chair((-.22,-.16,.40),(.22,.20,.66),.014,.022); k.ell((.085,.02,.55),(.075,.035,.075),'hips',OS,rot=[('y',24)],sym=True).ell((0,.06,.55),(.045,.03,.06),'hips',OS).fil([(.09,-.02,.49),(.04,-.055,.465),(0,-.06,.47)],[.018,.017,.018],'hips',OS,sym=True).ell((.085,-.02,.545),(.032,.10,.030),'hips','#4a3e34',.012,sym=True,creux=True); k.pose(c,900,.02,('#8a7a58',9,.5))
    cage(c,.72,1.0,.165,.115); [os_long(c,S,'arm',.021) for S,_ in S2]; [os_long(c,S,'leg',.026) for S,_ in S2]
    c.add(tube([(0,.03,1.06),(0,.025,1.14),(0,.02,1.22)],[.024,.022,.026],8,6),OS,'head')
    g,P = gueule(c,(0,-.01,1.36),'head',ma,OS,1.12,nez=0,creux=1.,bouche=.35,oeil='#8affc0',re=.015,sombre=.55)
    for S,s in S2:
        c.shoe(S,'#4a3428','#1c1410',.17,.066,.075) if s>0 else (lambda p:[c.add(tube([(p[0]+d*.018,p[1]+.02,p[2]-.05),(p[0]+d*.028,p[1]-.07,p[2]-.045),(p[0]+d*.034,p[1]-.16,p[2]-.066)],[.014,.011,.008],6,6),OS,'foot'+S) for d in (-1,0,1)]+[c.add(sph(.032,.05,.03,8,6).at(p[0],p[1]+.025,p[2]-.045),OS,'foot'+S)])(c.P('foot'+S))
    longs_doigts(c,'L',OS,.10,.010,4,None,1.,1.3,.5); g_ = .018; c.hand('R',OS,.92,g_); f = c.held('R',g_,.92); c.meta['gripR'] = (g_,.92)
    c.add(f(tube([(0,0,-.09),(0,0,.10)],g_,8)),'#3a2418','handR'); c.add(f(box(.17,.034,.026,.008).at(0,0,.11)),'#8a5a34','handR',.5,.7); c.add(f(sph(.026,seg=8,ring=6).at(0,0,-.10)),'#8a5a34','handR',.5,.7)
    la = [(-.034,.12),(.034,.12),(.036,.42),(.024,.47),(.034,.52),(.030,.70),(.0,.84),(-.020,.72),(-.034,.66),(-.026,.60),(-.036,.55)]; c.add(f(extr(la,.013,.004).rot('x',0)),'#9a8478','handR',.45,.8,colf=lambda x,y,z:mix('#b0a49a','#7a3a1e',.5+.5*sin(x*61+z*47)))
    # écharpe d'équipe, ceinturon, vieux casque cabossé
    c.add(loft([(1.035,.135,.115,0,.005),(1.065,.150,.130,0,.0),(1.10,.140,.120,0,.0),(1.125,.105,.095,0,.0)],20,2),'#ffffff','chest',.95,team=True); [(lambda j:loque(c,[(x,.10,1.05),(x*1.2,.145,.93),(x*1.4,.15,.78),(x*1.5,.14,.60+.08*i)],.062,'#ffffff',j,graine=i,team=True))(c.jiggle(f'ech{i}','chest',(x,.11,1.03),(0,.04,-.25),50,5,50)) for i,x in enumerate((.03,-.05))]
    c.add(loft([(.565,.150,.105,0,.01),(.60,.158,.112,0,.01),(.625,.150,.105,0,.01)],20,1),'#3a2418','hips',.8); c.add(box(.05,.02,.05,.008).at(0,-.108,.595),'#9a7a3a','hips',.4,.8); [(lambda j:loque(c,[(x,y,.58),(x*1.15,y*1.2,.48),(x*1.2,y*1.25,.34+.04*i)],.060,'#ffffff',j,graine=5+i,team=True))(c.jiggle(f'pag{i}','hips',(x,y,.57),(0,.01,-.20),55,5,45)) for i,(x,y) in enumerate(((.05,-.10),(-.06,-.10),(.0,.11)))]
    c.add(lathe([(.142,-.02),(.136,.06),(.105,.12),(.05,.150),(.001,.155)],16).rot('y',9).at(0,.012,1.425),'#6a5448','head',.5,.7,colf=lambda x,y,z:mix('#7a6a60','#6a3018',.5+.5*sin(x*33+y*27+z*40))); c.add(torus(.150,.011,18,5).sc(1,1.02,1).rot('y',9).at(0,.012,1.405),'#7a5a48','head',.5,.7); c.add(box(.022,.02,.085,.006).at(.004,-.146,1.385),'#7a5a48','head',.5,.7)
    c.meta['muzzle'] = ['handR',*map(float,f.pt((0,0,.7)))]
    J = lambda u: {'machoire':(4+4*sin(6*pi*u),0,0)}
    c.arme(); anims(c,dict(hR=(-.42,-.18,-.30),hL=(.32,-.16,-.30),sw=(58,-14,4),chest=(8,0,-6),head=(-4,0,0)),walk=.78,stride=.44,lean=7,swing=(.12,.08),idle_f=lambda u,p:J(u))
    ow(c,.80,.44,hi=(-.32,.08,.28),lo=(-.02,-.44,-.12),cock=(-54,0,0),rel=(50,0,0),extra=dict(machoire=[(0,(4,0,0)),(.3,(26,0,0)),(.5,(0,0,0)),(1,(4,0,0))])); os_au_sol(c)
    c.bake('special',.9,blend(c.pose0,keys({'rootp':[(0,(0,0,-1.45)),(.25,(0,0,-1.0)),(.65,(0,0,.03)),(1,(0,0,0))],'hR':[(0,(-.20,-.22,.38)),(.45,(-.26,-.26,.32)),(1,c.pose0['hR'])],'sw':[(0,(112,-10,0)),(.45,(122,-10,0)),(1,c.pose0['sw'])],'hL':[(0,(.20,-.05,.44)),(.45,(.34,-.20,.05)),(1,c.pose0['hL'])],'root':[(0,(0,0,-40)),(.65,(0,0,6)),(1,(0,0,0))],'head':[(0,(-30,0,0)),(1,c.pose0['head'])]}))); return c
def os_au_sol(c):
    """le squelette se démonte : il tombe sur place, genoux d'abord, la tête roule"""
    b = c.pose0; H = c.d['hip']; c.bake('dead',.85,blend(b,keys({'hipsp':[(0,b.get('hipsp',(0,0,0))),(.2,(0,0,.04)),(.55,(0,.05,-H*.70)),(1,(0,.08,-H*.74))],'chest':[(0,b['chest']),(.2,(-16,0,10)),(.55,(38,0,-14)),(.75,(62,0,-18)),(1,(68,0,-18))],'head':[(0,b['head']),(.3,(-20,0,30)),(.7,(30,28,-40)),(1,(34,30,-46))],'hR':[(0,b['hR']),(.4,(-.5,-.2,.1)),(.8,(-.44,-.30,-.32)),(1,(-.44,-.30,-.34))],'hL':[(0,b['hL']),(.4,(.5,-.2,.1)),(.8,(.46,-.26,-.34)),(1,(.46,-.26,-.36))],'fL':[(0,b['fL']),(.6,(.20,-.16,0,0,30)),(1,(.22,-.2,0,-20,40))],'fR':[(0,b['fR']),(.6,(-.20,.18,.02,40,-20)),(1,(-.22,.22,.03,60,-30))]})))

@perso
def noye():
    """jeton : ce qui sort du puits"""
    c = Char('noye'); pe = '#7fa39a'; c.human(.50,1.0,.235,1.10,arm=(.27,.26),hipw=.115); c.meta['skin'] = pe; ma = c.bone('machoire','head',(0,-.02,1.28))
    k = Chair((-.34,-.30,.40),(.34,.28,1.24),.019,.05); k.ell((0,.0,.56),(.165,.125,.11),'hips',pe).ell((0,-.055,.70),(.185,.165,.15),'hips',pe).ell((0,.0,.90),(.195,.135,.15),'chest',pe).cap((.05,.0,1.02),(.215,.0,1.0),.075,.070,'chest',pe,sym=True).cap((0,.0,1.03),(0,-.01,1.20),.062,.056,'head',pe); [k.fil([(.03,-.17+.02*i,.90-.055*i),(.12,-.13,.88-.055*i),(.18,-.05,.89-.055*i)],[.008]*3,'chest','#3e5a58',.012,True,True) for i in range(3)]
    k.grain(.006,12); g = k.pose(c,1700,.03,('#3e6660',6,.6))
    for S,s in S2: c.limb(S,'arm',(.066,.052,.044,.048,.040,.034),pe,plis=False,colf=lambda x,y,z:mix(pe,'#4a706a',.5+.5*sin(z*27+x*13))); c.limb(S,'leg',(.092,.076,.058,.056,.050,.040),'#2c3a3c',plis=False); longs_doigts(c,S,pe,.105,.013,4,'#2a3a34',1.05,1.3,.7); p = c.P('foot'+S); c.add(sph(.050,.105,.034,10,7).at(p[0],p[1]-.045,p[2]-.055),pe,'foot'+S)
    # chemise trempée, déchirée
    c.add(dechire(loft([(.52,.208,.180,0,-.02),(.66,.216,.200,0,-.035),(.86,.222,.165,0,-.005),(.99,.205,.128),(1.06,.12,.095)],30,3),.20,None,2,.03),'#a9ab98',g.wf,.6,colf=lambda x,y,z:mix('#b4b5a2','#5a6a60',max(0,min(1,(.75-z)*2.2))+.15*sin(x*31+z*17))); epaule(c,'L',.085,'#a9ab98',.6); c.limb('L','arm',(.080,.070,.066),'#a9ab98',t1=.42,plis=False)
    PR = [[.52,.66,.86,.99,1.06],[.208,.216,.222,.205,.12],[.180,.200,.165,.128,.095],[-.02,-.035,-.005,0,0]]
    for z in np.arange(.60,1.03,.082): rx,ry,cy = [float(np.interp(z,PR[0],PR[i])) for i in (1,2,3)]; c.add(loft([(z-.019,rx+.001,ry+.001,0,cy),(z-.012,rx+.010,ry+.010,0,cy),(z+.012,rx+.010,ry+.010,0,cy),(z+.019,rx+.001,ry+.001,0,cy)],26,1),'#ffffff',g.wf,.6,team=True)
    gueule(c,(0,-.02,1.37),'head',ma,pe,1.10,nez=.35,creux=.35,bouche=.9,oeil='#e8fff0',re=.017,sombre=.35,dent='#a8a070',nd=7,ld=.013)
    # cheveux mouillés plaqués, algues, bernacles
    r = np.random.default_rng(3)
    c.add(sph(.128,.148,.124,18,9,0,90).rot('x',-32).at(0,.018,1.415),'#1c2624','head',.4)
    for i in range(22): a = -pi+2*pi*i/22; j = c.jiggle(f'mec{i%4}','head',(0,.02,1.46),(0,.02,-.20),45,6,30) if i<4 else f'mec{i%4}'; l = .30+.12*r.random(); fr = abs(a)<.45; c.add(tube([(.05*sin(a),.0,1.50),(.118*sin(a),-.01-.118*cos(a),1.455),(.135*sin(a),-.02-.142*cos(a),1.36),(.142*sin(a),-.01-.135*cos(a),1.50-l*(.72 if fr else 1.1))],[.022,.028,.022,.004],5,8,flat=.5),mix('#16201e','#2c3a34',r.random()),j,.4)
    for i,(x,y,z,b_) in enumerate(((.16,-.10,.97,'chest'),(-.18,-.06,1.0,'chest'),(-.10,-.17,.62,'hips'),(.13,.12,.66,'hips'))): j = c.jiggle(f'alg{i}',b_,(x,y,z),(0,0,-.22),50,5,50); [c.add(tube([(x+d*.03,y,z),(x+d*.05,y-.02,z-.12),(x+d*.03,y-.0,z-.22),(x+d*.06,y-.02,z-.32)],[.018,.026,.022,.004],5,8,flat=.3),mix('#3a6a34','#7a8a2a',r.random()),j,.5) for d in (-1,.4)]
    c.meta['muzzle'] = ['handR',*map(float,c.hframe('R')[0]@v3(0,0,-.12)+c.P('handR'))]
    anims(c,dict(hR=(-.20,-.44,-.06),hL=(.22,-.46,.02),wR=(-20,0,0),wL=(-28,0,0),head=(4,10,0),chest=(6,0,4)),walk=1.25,stride=.36,lean=5,swing=(.03,.03),bob=.03,sway=1.9,lift=.07,idle_f=lambda u,p:{'machoire':(6*sin(2*pi*u),0,0)})
    attack(c,1.0,.46,{'hR':[(.28,(-.34,.02,.28)),(.36,(-.34,.02,.28)),(.48,(-.06,-.52,-.02)),(.66,(.06,-.42,-.18))],'hL':[(.28,(.36,-.05,.24)),(.36,(.36,-.05,.24)),(.52,(.04,-.52,-.02)),(.68,(-.04,-.42,-.16))],'chest':[(.34,(-12,0,-8)),(.50,(24,0,6)),(.68,(16,0,4))],'head':[(.34,(-14,-10,0)),(.50,(-6,10,0))],'machoire':[(.34,(16,0,0)),(.55,(-6,0,0))],'hipsp':[(.34,(0,.04,-.02)),(.50,(0,-.08,-.07))]})
    c.bake('special',1.1,blend(c.pose0,keys({'rootp':[(0,(0,0,-1.35)),(.3,(0,0,-.85)),(.8,(0,0,.02)),(1,(0,0,0))],'chest':[(0,(30,0,0)),(.5,(34,0,-10)),(1,c.pose0['chest'])],'hR':[(0,(-.2,-.2,.4)),(.5,(-.24,-.44,.10)),(1,c.pose0['hR'])],'hL':[(0,(.2,-.2,.4)),(.4,(.24,-.44,.16)),(1,c.pose0['hL'])]}))); return c

@perso
def decapite():
    """Le Décapité : lance sa propre tête, qui revient en mordant"""
    c = Char('decapite'); pe = '#a8a898'; c.human(.60,1.14,.255,1.24,arm=(.28,.27),hipw=.115); c.meta['skin'] = pe; lin_ = '#d6ccb0'; no = '#26202a'; or_ = '#a8823a'
    ve = '#51394e'; bro = lambda x,y,z: mix(ve,'#7a5a62',.55*max(0,sin(x*34+4*sin(z*19))*sin(z*31+3*cos(x*17)))**.8)
    pants(c,'#3a3440',(.092,.080,.066,.058),.185,.148); t = torso(c,[(.54,.205,.165),(.68,.19,.155,0,-.01),(.86,.225,.175,0,-.02),(1.02,.250,.170,0,-.01),(1.13,.215,.135),(1.20,.115,.095)],ve,26,colf=bro)
    j_ = dechire(skirt(c,[(.30,.335,.315,0,.02),(.42,.300,.280,0,.015),(.54,.245,.215,0,.005),(.63,.215,.178)],ve,32,.7,colf=bro),.14,None,1,.03); c.add(loft([(.585,.222,.186,0,.0),(.605,.236,.198,0,.0),(.665,.226,.188,0,-.004),(.685,.200,.166,0,-.008)],26,2),'#ffffff',t.wf,.9,team=True)
    ech = [(.20,-.075,1.135),(.10,-.165,1.03),(.0,-.215,.92),(-.12,-.195,.80),(-.215,-.08,.68),(-.225,.03,.655),(-.16,.135,.74),(-.02,.185,.88),(.12,.165,1.02),(.21,.06,1.125),(.20,-.075,1.135)]; c.add(tube(ech,.052,6,30,flat=.32),'#ffffff',t.wf,.9,team=True)
    c.decal(t,[(-.052,.26),(.052,.26),(.075,-.26),(-.075,-.26)][::-1],0,.90,lin_,'chest',.012,5); [c.add(sph(.014,seg=7,ring=5).at(s*.082,-.185-.004*i,1.06-i*.062),or_,'chest',.3,.9) for i in range(6) for s in (1,-1)]
    for i in range(4): c.add(loft([(-.028,.052+.012*i,.020),(0,.064+.012*i,.032),(.030,.046+.008*i,.018)],14,1).at(0,-.165-.012*i,1.135-i*.052),mix(lin_,'#7a1a1c',.55-.13*i),'chest',.95)
    # col arraché, cou tranché
    c.add(tube([(0,.0,1.12),(0,.0,1.20),(0,-.004,1.245)],[.080,.066,.068],16,6,cap='flat'),pe,'chest'); c.add(cyl(.062,.014,.003,16).at(0,-.004,1.250),'#7a1018','chest',.25); c.add(cyl(.024,.04,.006,10).at(0,.018,1.262),'#d8ceac','chest',.6); c.add(sph(.011,seg=7,ring=5).at(0,.018,1.280),'#6a2a24','chest'); [c.add(cyl(.011,.020,.003,8).at(x,y,1.258),'#3a060c','chest',.2) for x,y in ((-.024,-.022),(.022,-.026))]
    r = np.random.default_rng(4); [c.add(tube([(.066*cos(a),.066*sin(a),1.244),(.074*cos(a),.074*sin(a),1.20),(.074*cos(a),.072*sin(a),1.20-.03-.10*r.random())],[.010,.011,.004],5,5),'#8a1420','chest',.2) for a in np.linspace(0,2*pi,12)[:-1]]
    c.add(loft([(1.115,.135,.115),(1.17,.150,.132,0,.012),(1.225,.165,.150,0,.03),(1.232,.155,.140,0,.03)],24,2),'#ffffff','chest',.9,team=True)
    sleeves(c,ve,(.082,.074,.066,.064),.90,colf=bro)
    for S,s in S2:
        M,p,_ = c.hframe(S); [c.add((lathe([(.052,.0),(.078,-.018),(.086,-.045),(.060,-.040),(.050,-.01)],16).at(0,0,.055-.03*i)).m(M).at(p),lin_,'hand'+S,.95) for i in range(2)]; c.add(tube([(0,0,.115),(0,0,.075),(0,0,.045)],[.080,.088,.080],16,4).m(M).at(p),'#ffffff','fore'+S,.9,team=True); c.shoe(S,no,'#141014',.21,.072,.085); q_ = c.P('foot'+S); c.add(box(.05,.02,.04,.006).at(q_[0],q_[1]-.115,q_[2]+.0),or_,'foot'+S,.3,.9); c.limb(S,'leg',(.066,.064,.062),lin_,t0=.60,t1=.96,plis=False)
    longs_doigts(c,'L',pe,.085,.0135,4,None,1.,1.2,.5); g_ = .030; c.hand('R',pe,1.0,g_); f = c.held('R',g_,1.0); c.meta['gripR'] = (g_,1.0)
    # la tête, tenue par la perruque
    tc = c.bone('tetec','handR',f.pt((0,0,0))); m0 = c.bone('machoire',tc,(0,0,0)); n0 = len(c.parts); tete_coupee(c,tc,m0,pe); o = v3(*f.pt((0,0,0))); B = Rbetween([0,0,1],nrm(np.array(f.pt((0,0,1)))-o)) if False else np.eye(3)
    dz = v3(0,-.02,-.225)
    for i in range(n0,len(c.parts)): c.parts[i][0].V = c.parts[i][0].V+o+dz
    c.bones['machoire'] = (tc,o+dz+v3(0,-.01,-.03)); c.hang = [tc] ; c.meta['hide'] = 'tetec'; c.meta['muzzle'] = ['tetec',*map(float,o+dz)]
    J = lambda u: {'machoire':(8+8*sin(6*pi*u),0,0)}
    anims(c,dict(hR=(-.44,-.30,-.14),hL=(.34,-.10,-.42),wL=(6,0,0),chest=(-2,0,6),head=(0,0,0)),walk=.98,stride=.56,lean=3,swing=(.12,.04),idle_f=lambda u,p:J(u))
    w0 = c.walkf; c.bake('walk',.98,lambda u:{**w0(u),**J(u)},True,stride=.56/(.56*.98))
    ow(c,1.0,.44,hi=(-.40,.24,.26),lo=(-.10,-.52,.04),cock=(-40,0,0),rel=(48,0,0),tw=38,extra=dict(machoire=[(0,(8,0,0)),(.3,(30,0,0)),(1,(8,0,0))],hL=[(0,(.34,-.10,-.42)),(.3,(.30,-.46,.05)),(.5,(.44,.06,-.20)),(1,(.34,-.10,-.42))])); return c
def tete_coupee(c, os, ma, pe):
    """tête poudrée, centrée à l'origine : visage, perruque à rouleaux, catogan, cou tranché"""
    pr = '#c8c2ba'; gueule(c,(0,0,0),os,ma,pe,1.0,nez=.9,creux=.5,bouche=.55,oeil='#ff7a2a',re=.0135,sombre=.42,nd=9,ld=.015)
    c.add(sph(.128,.140,.115,18,10,0,98).rot('x',-20).at(0,.028,.068),pr,os,.95); r = np.random.default_rng(1)
    for i in range(9): a = -1.15+2.3*i/8; c.add(tube([(.05*sin(a),.035,.166),(.108*sin(a),-.080*cos(a),.152),(.124*sin(a),-.118*cos(a)+.0,.105)],[.010,.024,.012],6,6),mix(pr,'#7a7068',r.random()*.5),os,.95)
    for s in (1,-1): [c.add(cyl(.024,.105,.008,10).rot('x',90).at(s*(.132-.004*i),.022,.032-i*.046),mix(pr,'#8a8078',.3*i),os,.95) for i in range(3)]
    c.add(tube([(0,.13,.10),(0,.19,.04),(0,.20,-.05),(0,.17,-.13)],[.045,.040,.034,.010],9,8),pr,os,.95); [c.add(sph(.045,.018,.030,8,6).rot('y',s*20).at(s*.042,.175,.055),'#16121a',os,.6) for s in (1,-1)]
    c.add(tube([(0,.035,-.09),(0,.03,-.15),(0,.028,-.178)],[.052,.050,.054],12,5,cap='flat'),pe,os); c.add(cyl(.048,.010,.002,12).at(0,.028,-.182),'#7a1018',os,.2); [c.add(tube([(x,y,-.17),(x*1.05,y,-.205),(x*1.05,y,-.23-.03*r.random())],[.008,.008,.002],5,4),'#8a1420',os,.2) for x,y in ((.035,.0),(-.03,.02),(.0,.07),(.012,-.02))]
@perso
def crane():
    """objet lancé : la tête du Décapité"""
    c = Char('crane'); b = c.bone('t','root',(0,0,0)); m = c.bone('m',b,(0,-.01,-.03)); tete_coupee(c,b,m,'#a8a898'); c.bake('idle',.36,lambda u:{'m':(10+16*sin(2*pi*u),0,0)},True); return c

@perso
def ankou():
    """L'Ankou, valet de la mort"""
    c = Char('ankou'); no = '#2a2632'; gr = '#57506a'; c.human(.68,1.28,.235,1.40,arm=(.32,.31),hipw=.11); c.meta['skin'] = OS; ma = c.bone('machoire','head',(0,-.03,1.60))
    t = torso(c,[(.62,.21,.17),(.80,.20,.165,0,-.005),(1.0,.225,.175,0,-.01),(1.17,.245,.165),(1.29,.20,.13),(1.36,.105,.09)],no,26,rough=.95)
    k_ = lambda p: (lambda f,s: [('hips',1-f*.8),('legL' if s>0 else 'legR',f*.8)])(min(1,max(0,(.60-p[2])/.55)),p[0]); c.add(dechire(loft([(.04,.36,.33,0,.05),(.20,.33,.29,0,.04),(.42,.275,.235,0,.02),(.62,.225,.185),(.74,.21,.172)],36,3),.20,None,3,.03),no,k_,.95,col2='#15121a')
    # cape en lambeaux
    for i in range(7):
        a = -66+22*i; x,y = .235*sin(rad(a)),.150*cos(rad(a)); j1 = c.jiggle(f'cap{i}','chest',(x*.8,y,1.24),(x*.25,.10,-.42),38,5,34); j2 = c.jiggle(f'cape{i}',j1,(x*1.15,y+.06,.82),(x*.2,.10,-.40),32,4,45); W = lambda p,j1=j1,j2=j2:(lambda f:[(j1,1-f),(j2,f)])(min(1,max(0,(.88-p[2])/.16)))
        loque(c,[(x*.75,y*.9,1.32),(x*1.0,y*1.1+.02,1.10),(x*1.2,y*1.3+.05,.82),(x*1.35,y*1.4+.09,.50),(x*1.4,y*1.5+.10,.20+.09*(i%3))],.100,no if i%2 else gr,W,10,.28,.016,i)
    c.add(loft([(1.25,.225,.165,0,.01),(1.32,.215,.165,0,.0),(1.395,.150,.130,0,-.005),(1.41,.135,.118,0,-.005)],26,3),'#ffffff','chest',.95,team=True); c.add(sph(.036,.018,.036,10,7).at(0,-.165,1.345),'#8a7a5a','chest',.4,.8); [(lambda j:loque(c,[(x,-.165,1.30),(x*1.2,-.195,1.12),(x*1.2,-.20,.92),(x*1.4,-.19,.74+.06*i)],.066,'#ffffff',j,8,.3,.013,i+20,team=True))(c.jiggle(f'eto{i}','chest',(x,-.165,1.28),(0,-.02,-.30),45,5,40)) for i,x in enumerate((.06,-.06))]
    for S,s in S2: c.limb(S,'arm',(.080,.078,.078,.092,.105),no,t1=.80,plis=False,rough=.95); epaule(c,S,.090,no,.95); os_long(c,S,'arm',.020); p = c.P('foot'+S); c.add(sph(.060,.12,.045,10,7).at(p[0],p[1]-.05,p[2]-.045),'#1a161e','foot'+S)
    c.add(tube([(0,.03,1.33),(0,.02,1.42),(0,.01,1.52)],[.028,.025,.030],8,6),OS,'head'); g,P = gueule(c,(0,-.02,1.68),'head',ma,OS,1.18,nez=0,creux=1.1,bouche=.25,oeil='#7ad8ff',re=.0145,sombre=.6)
    # grand chapeau breton, rubans, longs cheveux blancs
    c.add(lathe([(.001,.150),(.112,.146),(.128,.120),(.134,.02),(.150,.0),(.30,-.022),(.345,-.030),(.350,-.040),(.30,-.040),(.12,-.018),(.001,-.018)],34).fn(lambda x,y,z:(x,y,z-.10*(x*x)*2.0+.035*sin(3*math.atan2(y,x))*min(1,(x*x+y*y)/.1))).rot('x',-9).at(0,.02,1.775),'#1c1822','head',.95); c.add(lathe([(.136,.018),(.140,.03),(.137,.062),(.132,.064)],26).rot('x',-9).at(0,.02,1.775),'#ffffff','head',.9,team=True)
    r = np.random.default_rng(2)
    for i in range(16): a = rad(78+204*i/15); j = c.jiggle(f'che{i%4}','head',(0,.05,1.72),(0,.05,-.30),42,5,34) if i<4 else f'che{i%4}'; x,y = cos(a),-sin(a)*-1; c.add(tube([(.12*sin(a),-.10*cos(a)+.02,1.755),(.150*sin(a),-.135*cos(a)+.03,1.62),(.158*sin(a),-.140*cos(a)+.05,1.42),(.165*sin(a)+.02*r.normal(),-.13*cos(a)+.06,1.24-.14*r.random())],[.016,.022,.017,.003],5,8,flat=.6),mix('#d8d4c8','#8a8890',r.random()),j,.9)
    # la faux, lame retournée vers l'avant
    g_ = .021; c.hand('R',OS,1.02,g_); c.hand('L',OS,1.02,g_); c.meta['gripR'] = c.meta['gripL'] = (g_,1.02); f = c.held('R',g_,1.02)
    c.add(f(tube([(0,0,-.72),(.03,0,-.25),(-.015,0,.30),(.02,0,.98)],[g_*1.1,g_,g_,g_*1.15],9,14)),'#5a4028','handR',.8); la = spl([(.04,0,1.00),(-.18,0,1.10),(-.42,0,1.06),(-.66,0,.86)],14); lb = spl([(.04,0,.90),(-.16,0,.985),(-.40,0,.95),(-.66,0,.86)],14); n = len(la); V = []; [V.extend([tuple(la[i]+v3(0,.013,0)),tuple(la[i]-v3(0,.013,0)),tuple(lb[i])]) for i in range(n)]
    F = []; [F.extend([(3*i,3*i+3,3*i+4,3*i+1),(3*i+1,3*i+4,3*i+5,3*i+2),(3*i+2,3*i+5,3*i+3,3*i)]) for i in range(n-1)]; F += [(0,1,2)]; gl = G(V,F); vo = sum(float(gl.V[q_[0]]@np.cross(gl.V[q_[1]],gl.V[q_[2]])) for q_ in F); gl.F = [q_[::-1] for q_ in F] if vo < 0 else F; c.add(f(gl),'#d2dae2','handR',.18,.75,emit=0); c.add(f(box(.09,.05,.14,.012).at(.02,0,.94)),'#4a3a34','handR',.5,.7); [c.add(f(torus(.026,.008,10,4).at(.01,0,z)),'#8a7a5a','handR',.4,.8) for z in (.42,.70,-.55)]
    c.meta['muzzle'] = ['handR',*map(float,f.pt((-.4,0,1.0)))]
    c.arme(); P_ = dict(hR=(-.30,-.36,-.06),sw=(84,-34,-6),gl=0.,two=-.42,eR=(-.8,.4,-.5),eL=(.9,.2,-.4),chest=(7,0,-8),head=(-2,0,6)); J = lambda u:{'machoire':(3+3*sin(4*pi*u),0,0)}
    anims(c,P_,walk=1.25,stride=.55,lean=5,swing=(.03,.03),bob=.02,sway=.8,idle_f=lambda u,p:J(u))
    fauche(c,1.15,.50,(108,124,2,-34),-46,.20,-.56,dict(hR=[(.28,(-.26,-.26,.20)),(.37,(-.27,-.22,.24)),(.52,(-.08,-.56,-.06)),(.68,(-.14,-.56,-.18))],chest=[(.36,(2,0,-34)),(.52,(13,0,8)),(.68,(14,0,16))],head=[(.36,(0,0,32)),(.52,(-6,0,-8)),(.68,(-4,0,-22))],eL=[(.28,(.9,-.3,.35)),(.38,(.9,-.3,.35)),(.52,(1,.0,-.25)),(.80,(1,.1,-.2))],machoire=[(0,(3,0,0)),(.36,(20,0,0)),(.6,(0,0,0)),(1,(3,0,0))])); return c

@perso
def dame():
    """La Dame Blanche"""
    c = Char('dame'); bl = '#dfe6ee'; b2 = '#a9b8cc'; pe = '#c4ccd6'; c.human(.60,1.10,.185,1.20,arm=(.30,.30),hipw=.07); c.meta['skin'] = pe; ma = c.bone('machoire','head',(0,-.02,1.40)); K = dict(rough=.9,emit=.20)
    t1 = c.jiggle('tr1','hips',(0,.02,.54),(0,.10,-.24),40,5,42); t2 = c.jiggle('tr2',t1,(0,.10,.30),(0,.18,-.20),34,4,52)
    def w(p):
        if p[2] > .56: f = min(1,max(0,(p[2]-.62)/.22)); return [('hips',1-f),('chest',f)]
        f = min(1,max(0,(.56-p[2])/.16)); g = min(1,max(0,(.34-p[2])/.14)); return [('hips',1-f),(t1,f)] if g <= 0 else [(t1,1-g),(t2,g)]
    c.add(dechire(loft([(-.02,.27,.20,0,.40),(.12,.275,.235,0,.24),(.30,.255,.225,0,.10),(.48,.205,.185,0,.03),(.66,.150,.125,0,.0),(.80,.150,.125,0,-.015),(.95,.172,.135,0,-.015),(1.08,.150,.105),(1.15,.070,.062)],40,4),.24,None,4,.04),bl,w,col2='#7f93ae',**K)
    for i in range(9): a = rad(i*40+8); j = t2; c.add(tube([(.20*cos(a),.03+.18*sin(a),.46),(.27*cos(a),.12+.235*sin(a),.24),(.27*cos(a),.30+.2*sin(a),.04),(.20*cos(a),.50+.14*sin(a),-.06+.05*(i%3))],[.016,.032,.026,.003],5,9,flat=.35),b2 if i%2 else bl,w,**K)
    # ceinture et couronne de fleurs fanées à la couleur de l'équipe
    c.add(loft([(.665,.158,.132),(.70,.166,.140,0,-.004),(.735,.160,.134,0,-.008)],24,1),'#ffffff',w,.8,team=True); [(lambda j:loque(c,[(x,.13,.70),(x*1.4,.19,.54),(x*1.6,.26,.36),(x*2.0,.32,.16+.08*i)],.062,'#ffffff',j,8,.3,.012,i,team=True))(c.jiggle(f'rub{i}','hips',(x,.13,.69),(0,.10,-.24),45,4,55)) for i,x in enumerate((.045,-.05))]
    for S,s in S2:
        c.limb(S,'arm',(.052,.047,.050,.062,.074),bl,t1=.72,plis=False,emit=.2,rough=.9); epaule(c,S,.060,bl,.9,emit=.2); c.limb(S,'arm',(.030,.026,.022,.025,.021,.018),pe,plis=False,emit=.12); longs_doigts(c,S,pe,.175,.0105,4,'#2a3040',1.,1.5,.55)
        p = c.P('fore'+S)*.45+c.P('hand'+S)*.55; j = c.jiggle('man'+S,'fore'+S,p,(0,.05,-.24),40,4,50); loque(c,[p+v3(0,0,.03),p+v3(s*.01,.03,-.12),p+v3(s*.0,.05,-.26),p+v3(s*.03,.07,-.40)],.075,b2,j,8,.25,.012,s+3,emit=.2)
    c.add(tube([(0,.0,1.12),(0,.0,1.20),(0,-.01,1.30)],[.040,.032,.038],10,6),pe,lambda p:(lambda f:[('chest',1-f),('head',f)])(min(1,max(0,(p[2]-1.16)/.08))),emit=.12)
    gueule(c,(0,-.02,1.44),'head',ma,pe,1.02,nez=.3,creux=.9,bouche=1.5,oeil='#ffffff',re=.0085,sombre=.5,sg_='#0c0810',nd=0,trou='#0a0a12')
    r = np.random.default_rng(5)
    for i in range(30):
        a = rad(-150+300*i/29); g_ = i%6; j = c.jiggle(f'chv{g_}','head',(.06*(g_-2.5)/2.5,.03,1.50),(0,.10,-.30),30,4,48) if i<6 else f'chv{g_}'; fr = abs(a) < .75
        c.add(tube([(.03*sin(a),.02,1.585),(.114*sin(a),.01-.112*cos(a),1.535),(.128*sin(a),.02-.130*cos(a),1.43),(.140*sin(a)+.01*r.normal(),.05-.120*cos(a),1.24),(.150*sin(a)+.03*r.normal(),.11-.09*cos(a),(1.10 if fr else .86)-.12*r.random())],[.016,.024,.022,.018,.003],5,10,flat=.55),mix('#14141c','#2e3040',r.random()),j,.55) if not abs(a) < .34 else None
    for i in range(11): a = 2*pi*i/11; x,y = .122*sin(a),.012-.132*cos(a); c.add(sph(.026,.026,.020,8,6).at(x,y,1.545+.012*sin(3*a)),'#ffffff','head',.7,team=True); c.add(tube([(x,y,1.55),(x*1.2,y*1.2,1.575+.02*(i%2))],[.010,.002],4,4),'#4a5a3a','head')
    c.meta['muzzle'] = ['head',0,-.16,1.34]
    fl = lambda u: {'rootp':(0,0,.16+.05*sin(2*pi*u))}
    P_ = dict(hR=(-.26,-.42,-.10),hL=(.26,-.44,-.02),wR=(-24,0,0),wL=(-30,0,0),head=(6,8,0),chest=(8,0,0)); anims(c,P_,walk=1.2,stride=.3,lean=10,swing=(.02,.02),idledur=2.8,idle_f=lambda u,p:{**fl(u),'machoire':(-8+6*sin(2*pi*u),0,0),'hR':(-.26,-.42+.02*sin(2*pi*u),-.10+.03*sin(2*pi*u+1)),'hL':(.26,-.44,-.02+.03*sin(2*pi*u+2))})
    f0 = c.idlef; c.bake('walk',1.5,lambda u:{**f0(u),'chest':(26,3*sin(2*pi*u),0),'head':(-14,6*sin(2*pi*u),0),'root':(0,2*sin(2*pi*u),0)},True,stride=1.0)
    attack(c,1.05,.42,{'hR':[(.26,(-.13,-.32,.06)),(.42,(-.60,-.32,.16)),(.72,(-.62,-.24,.12))],'hL':[(.26,(.13,-.34,.09)),(.42,(.60,-.32,.18)),(.72,(.62,-.24,.14))],'eR':[(.26,(-.9,.2,-.5)),(.42,(-.4,.5,-.8)),(.72,(-.4,.5,-.8))],'eL':[(.26,(.9,.2,-.5)),(.42,(.4,.5,-.8)),(.72,(.4,.5,-.8))],'wR':[(.26,(-20,0,0)),(.42,(24,0,0)),(.72,(18,0,0))],'wL':[(.26,(-20,0,0)),(.42,(24,0,0)),(.72,(18,0,0))],'chest':[(.26,(26,0,0)),(.42,(-12,0,0)),(.72,(-9,0,0))],'head':[(.26,(20,0,0)),(.42,(-16,0,0)),(.55,(-14,0,7)),(.63,(-14,0,-7)),(.72,(-12,0,4))],'machoire':[(.26,(-10,0,0)),(.40,(30,0,0)),(.72,(28,0,0)),(1,(-8,0,0))],'rootp':[(0,(0,0,.16)),(.26,(0,.05,.10)),(.42,(0,-.10,.26)),(.72,(0,-.08,.26)),(1,(0,0,.16))]})
    c.bake('dead',1.1,lambda u:{**f0(0),'rootp':(0,.2*u,.16+.35*u),'chest':(8-40*u,0,30*u),'head':(6-30*u,20*u,0),'hR':(-.26-.2*u,-.42+.3*u,-.1+.4*u),'hL':(.26+.2*u,-.44+.3*u,-.02+.36*u),'machoire':(26*min(1,3*u),0,0),'root':(0,0,140*u*u)})
    c.bake('win',2.0,lambda u:{**f0(u),'root':(0,0,360*(u*u*(3-2*u))),'hR':(-.5,-.1,.22+.05*sin(4*pi*u)),'hL':(.5,-.1,.22-.05*sin(4*pi*u)),'head':(-14,0,0),'chest':(-6,0,0),'machoire':(18+8*sin(8*pi*u),0,0),'rootp':(0,0,.26+.05*sin(2*pi*u))},True); return c
