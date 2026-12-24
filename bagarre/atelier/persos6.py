from base import *
from persos2 import ow, tr
from persos4 import quad, gait, topple, bl, IDS, GAL
from persos5 import text, still
"""Deuxième fournée : troupes 1 à 7"""
def poulet(add, k=1., g=lambda x:x, corps='#fffaf0', tete=None):
    """petite poule ; add(g, col, partie) avec partie dans corps, tete, ailes"""
    add(sph(1,1,1,16,11).fn(lambda x,y,z:(.15*x*(1+.12*z),.19*y+.01,.15*z+.02*max(0,y)*3)).at(0,0,.26),corps,'corps'); add(tube([(0,-.10,.32),(0,-.15,.42),(0,-.16,.47)],[.10,.075,.07],11,6),corps,'tete'); add(sph(.085,.085,.085,12,9).at(0,-.165,.50),corps,'tete')
    add(tube([(0,-.235,.50),(0,-.30,.485)],[.03,.006],7),'#ffb02e','tete'); [add(sph(.03,.02,.035,8,6).at(s*.014,-.24,.45),'#e0342a','tete') for s in (1,-1)]; [add(sph(.028,.02,.04-.006*i,8,6).at(0,-.20+i*.045,.585-.008*i),'#e0342a','tete') for i in range(3)]
    for s in (1,-1): add(sph(.026,seg=10,ring=7).at(s*.052,-.225,.52),'#ffffff','tete'); add(sph(.015,seg=8,ring=6).at(s*.058,-.243,.522),'#15131a','tete')
    [add(tube([(0,.13,.32),(x*.5,.24,.42),(x,.27,.52)],[.05,.05,.01],7,6,flat=.4),mix(corps,'#c9a070',.25+.2*(i%2)),'corps') for i,x in enumerate((-.09,-.04,.0,.04,.09))]

@perso
def poule():
    c=Char('poule'); b=c.bone('corps','root',(0,0,.24)); hd=c.bone('tete',b,(0,-.12,.36)); M={'corps':b,'tete':hd}; poulet(lambda g,k,p:c.add(g,k,M[p],.8))
    c.add(torus(.088,.02,16,6).rot('x',28).at(0,-.152,.415),'#ffffff',hd,.6,team=True)
    for s in (1,-1):
        a=c.bone(f'aile{s}',b,(s*.135,-.03,.32)); c.add(sph(.03,.13,.085,10,7).at(s*.15,.04,.28),'#f0e2c8',a,.85); [c.add(tube([(s*.16,.02+i*.03,.27-i*.02),(s*.17,.15+i*.015,.24-i*.02)],[.03,.008],6,flat=.4),'#e6d3b0',a) for i in range(3)]
        c.leg(f'P{s}',b,(s*.065,.02,.18),(s*.065,.02,.02),(.026,.016,.014),'#f0a030',pole=(0,1,0),seg=6); [c.add(tube([(s*.065,.02,.018),(s*.065+d*.05,-.06+.012*abs(d),.010)],[.014,.007],5),'#f0a030',f't_P{s}') for d in (-1,0,1)]
    c.meta['muzzle']=['tete',0,-.3,.49]
    def st(u,l): x=u%1; return (0,(-l/2+l*x/.5) if x<.5 else (l/2-l*(x-.5)/.5),0 if x<.5 else .07*sin(pi*(x-.5)/.5),0)
    fl=lambda a:{'aile1':(0,-a,0),'aile-1':(0,a,0)}
    c.bake('idle',1.4,lambda u:{'tete':(8*sin(4*pi*u),12*sin(2*pi*u),18*sin(2*pi*u)),'corps':(3*sin(4*pi*u),0,0),**fl(6+5*sin(4*pi*u))},True)
    c.bake('walk',.30,lambda u:{'f_P1':st(u,.22),'f_P-1':st(u+.5,.22),'corps_p':(0,0,.02*abs(sin(2*pi*u))),'corps':(6,7*sin(2*pi*u),0),'tete':(10*sin(4*pi*u),0,0),'tete_p':(0,-.03*sin(4*pi*u),0),**fl(28+24*sin(4*pi*u))},True,stride=.22/(.5*.30))
    c.bake('attack',.55,lambda u:{'corps':(34*sin(pi*min(1,u/.7))**2,0,0),'tete':(46*max(0,sin(pi*(u-.15)/.45)) if .15<u<.6 else 0,0,0),'corps_p':(0,-.05*sin(pi*u),.04*sin(pi*u)),**fl(40*sin(pi*u)*abs(sin(6*pi*u)))},hit=.38)
    c.bake('dead',.7,lambda u:{'root':(0,96*min(1,u*1.6),0),'rootp':(.0,0,.28*sin(pi*min(1,u*1.4))+.10*min(1,u*2)),'legfree':1,**fl(60*(1-u)*abs(sin(8*pi*u)))}); c.bake('win',.8,lambda u:{'rootp':(0,0,.16*abs(sin(2*pi*u))),'legfree':1,'tete':(-20,0,0),**fl(60*abs(sin(4*pi*u)))},True); return c

@perso
def footballeur():
    """Buteur du Dimanche"""
    c=Char('footballeur'); c.human(.50,1.0,.27,1.07,arm=(.25,.24),hipw=.125); sk=c.meta['skin']='#efb48e'; ha='#5a3418'
    for S,s in S2:
        c.limb(S,'leg',(.105,.088,.085,.062),sk); c.limb(S,'leg',(.093,.092,.075,.072),'#ffffff',t0=.60,t1=.97,team=True); [c.add(torus(.09-.004*i,.012,14,5).at(c.P('shin'+S)[0],0,c.P('shin'+S)[2]-.03-i*.035),'#fffaf0','shin'+S) for i in range(2)]
        c.shoe(S,'#26242c','#ffd23e',.19,.078,.085,rough=.35); p=c.P('foot'+S); [c.add(box(.10,.018,.014,.005).at(p[0],-.10-i*.03,.108-i*.010),'#fffaf0','foot'+S) for i in range(3)]
    c.add(loft([(.36,.20,.165),(.42,.222,.195),(.5,.246,.222,0,-.012),(.555,.250,.226,0,-.02),(.57,.23,.2,0,-.02)],22,3,2.3),'#fffaf0','hips',.7)
    for S,s in S2: c.limb(S,'leg',(.125,.128,.125),'#fffaf0',t0=.0,t1=.42)
    t=torso(c,[(.515,.238,.205,0,-.012),(.60,.262,.25,0,-.045),(.72,.255,.24,0,-.045),(.88,.265,.195),(1.01,.20,.14),(1.08,.095,.09)],'#ffffff',24,rough=.6,team=True)
    c.add(loft([(.625,.256,.246,0,-.043),(.63,.270,.262,0,-.043),(.685,.270,.260,0,-.043),(.69,.256,.244,0,-.043)],26,1),'#fffaf0',lambda p:[('hips',1-min(1,max(0,(p[2]-.50)/.2))),('chest',min(1,max(0,(p[2]-.50)/.2)))],.6); n=text('9',.26,.02); c.add(n.rot('z',180).at(0,.205,.86),'#fffaf0','chest',.6); c.add(torus(.105,.022,18,6).rot('x',8).at(0,-.005,1.06),'#fffaf0','chest')
    sleeves(c,'#ffffff',(.095,.09,.082,.08),.42,team=True); [c.limb(S,'arm',(.068,.066,.058,.05),sk,t0=.36) for S,_ in S2]
    c.hand('R',sk,1.0,.03,open_=True); c.hand('L',sk,1.0,.03,open_=True); M,p,_=c.hframe('L'); c.add(tube([(0,0,.10),(0,0,.035)],[.062,.062],12,cap='flat').m(M).at(p),'#ffd23e','foreL',.6)
    c.head(.25,.24,.262,1.32,sk,.95); c.ear(.247,1.30,sk,.065); c.eyes(.092,-.205,1.345,.062,'#4a7a3a',sk,34); nose(c,-.275,1.275,.056,'#e58f6e',1.1); mustache(c,-.252,1.215,ha,.14,.036,.0); smile(c,0,1.155,.07,.045); brows(c,.095,-.235,1.445,ha,.07,.024,-4); cheeks(c,.155,1.235,.045)
    c.add(sph(.262,.255,.20,20,10,0,88).rot('x',-10).at(0,.012,1.40),ha,'head',.95,grad=.3); c.add(loft([(1.13,.14,.04,0,.225),(1.22,.20,.07,0,.215),(1.34,.235,.10,0,.18),(1.46,.24,.12,0,.14)],16,3),ha,'head',.95,grad=.3); [c.add(sph(.055,seg=9,ring=7).at(-.15+.06*i,-.13-.03*(1-abs(i-2.5)/2.5),1.555-.012*abs(i-2.5)),mix(ha,'#8a5a30',.2*(i%2)),'head',.95) for i in range(6)]
    c.add(torus(.264,.028,26,7).sc(1,.98,1.2).rot('x',-9).at(0,.004,1.455),'#ffffff','head',.8,team=True)
    b=c.bone('ballon','root',(-.14,-.30,.13)); c.add(sph(.13,seg=20,ring=14).at(-.14,-.30,.13),'#fffaf0',b,.35); g=c.parts[-1][0]
    ico=[(0,0,1)]+[(.894*cos(a),.894*sin(a),.447) for a in np.linspace(0,2*pi,6)[:-1]]; ico+=[tuple(-np.array(v)) for v in ico]
    for v in ico: v=nrm(v); c.add(sph(.133,seg=5,ring=2,a1=21).m(Rbetween([0,0,1],v)).at(v3(-.14,-.30,.13)),'#1d1c24',b,.35,grad=0,noise=0)
    c.meta['muzzle']=['ballon',-.14,-.34,.16]; c.meta['hide']='ballon'
    anims(c,dict(hR=(-.40,-.14,-.33),hL=(.40,-.14,-.33),wR=(-10,0,0),wL=(-10,0,0)),walk=.66,stride=.56,lean=8,swing=(.17,.17),run=True,idle_f=lambda u,p:{'fR':(-.14,-.26,.17,8,-4),'hipsp':(.03,0,-.03+.008*sin(2*pi*u)),'ballon':(20*sin(2*pi*u),0,0),'ballon_p':(0,.02*sin(2*pi*u),0)},win=None)
    c.bake('walk',.66,lambda u:{**c.walkf(u),'ballon_p':(.06,-.16-.10*sin(4*pi*u),.02*abs(sin(4*pi*u))),'ballon':(-720*u,0,0)},True,stride=.56/(.46*.66))
    attack(c,.95,.44,{'fR':[(.24,(-.15,.40,.26,62,-8)),(.32,(-.15,.42,.28,62,-8)),(.46,(-.12,-.40,.20,-20,0)),(.58,(-.08,-.56,.44,-34,0)),(.76,(-.14,-.2,.10,0,-8))],'fL':[(.2,(.12,-.16,0,0,10)),(.8,(.12,-.16,0,0,10))],'hipsp':[(.28,(.05,.04,-.05)),(.46,(.05,-.12,-.05)),(.7,(.04,-.08,-.04))],'chest':[(.28,(-6,0,28)),(.46,(14,0,-26)),(.62,(-8,0,-24))],'head':[(.28,(6,0,-22)),(.5,(0,0,20))],'hL':[(.28,(.50,.12,-.10)),(.48,(.34,-.42,-.08)),(.7,(.42,-.3,-.16))],'hR':[(.28,(-.36,-.36,-.10)),(.48,(-.52,.22,-.05)),(.7,(-.48,.1,-.15))],'ballon_p':[(.40,(0,0,0)),(.44,(0,-.1,0))]}); return c

@perso
def fermiere():
    c=Char('fermiere'); c.human(.46,.94,.255,1.01,arm=(.24,.23),hipw=.125); sk=c.meta['skin']='#f3bf9c'; je='#4a72a8'; ha='#c9622a'
    pants(c,je,(.12,.105,.098,.10),.245,.215,'#7a9cc8'); [c.shoe(S,'#4f8a3a','#2f5a24',.2,.09,.15,top='#6cb04a',rough=.35) for S,_ in S2]
    t=torso(c,[(.46,.235,.205),(.58,.25,.225,0,-.02),(.72,.24,.205,0,-.02),(.86,.235,.175,0,-.01),(.96,.17,.125),(1.02,.09,.085)],'#ffffff',24,team=True); [c.decal(t,[(-.012,.16),(.012,.16),(.012,-.14),(-.012,-.14)][::-1],x,.80,'#fffaf0','chest',.007,3) for x in (-.16,.16)]
    c.decal(t,[(-.13,.15),(.13,.15),(.16,-.02),(.19,-.17),(-.19,-.17),(-.16,-.02)][::-1],0,.72,je,'chest',.022,6); c.decal(t,[(-.075,.05),(.075,.05),(.07,-.055),(-.07,-.055)][::-1],0,.76,'#5f8ac2','chest',.036,3); c.add(loft([(.48,.254,.228,0,-.006),(.52,.262,.240,0,-.014),(.64,.264,.242,0,-.022),(.66,.250,.226,0,-.020)],24,2),je,lambda p:[('hips',max(0,min(1,(.68-p[2])/.12))),('chest',1-max(0,min(1,(.68-p[2])/.12)))])
    for _,s in S2: c.add(tube([(s*.115,-.212,.86),(s*.145,-.12,.985),(s*.13,.10,.975),(s*.08,.205,.80),(s*.06,.225,.66)],.028,7,14,flat=.4),je,'chest'); c.add(cyl(.028,.014,.004,12).rot('x',90).at(s*.115,-.226,.855),'#e8b93a','chest',.25,.9)
    sleeves(c,'#ffffff',(.086,.08,.076,.072),.60,team=True); [c.limb(S,'arm',(.064,.06,.052),sk,t0=.55) for S,_ in S2]; [c.add(torus(.076,.016,14,5).m(c.hframe(S)[0]).at(c.P('fore'+S)+(c.P('hand'+S)-c.P('fore'+S))*.22),'#fffaf0','fore'+S) for S,_ in S2]
    c.hand('R',sk,1.05,.045); c.hand('L',sk,1.05,.018)
    # poule brandie par les pattes
    f=c.held('R',.045,1.05); pb=c.bone('mainpoule','handR',tuple(f.pt((0,0,.1)))); poulet(lambda g,k,p:c.add(f(g.sc(.88).rot('z',-90).at(0,0,-.02)),k,pb,.8),1); c.add(f(tube([(0,0,-.10),(0,0,.14)],[.02,.03],7)),'#f0a030',pb); c.meta['muzzle']=['mainpoule',*map(float,f.pt((0,0,.3)))]; c.meta['hide']='mainpoule'
    # panier d'œufs au bras gauche
    f=c.held('L',.018,1.05); pn=c.jiggle('panier','handL',tuple(f.pt((0,0,0))),(0,0,-.25),70,6,30); P0=c.P('panier'); c.add(torus(.13,.016,16,6,0,180).rot('x',90).at(P0+[0,0,-.12]),'#b07a3e',pn); c.add(lathe([(.001,-.24),(.10,-.24),(.15,-.16),(.165,-.10),(.15,-.10),(.13,-.15),(.001,-.16)],18).at(P0),'#c08a4a',pn,.95); [c.add(torus(.13+.016*i,.012,18,5).at(P0+[0,0,-.21+i*.045]),'#8d5b28',pn,.95) for i in range(3)]; [c.add(sph(.042,.042,.055,9,7).at(P0+[.06*cos(a),.06*sin(a),-.115]),'#fff0dc',pn,.5) for a in (0,1.3,2.6,3.9,5.2)]
    c.head(.245,.235,.25,1.25,sk,.93); c.ear(.242,1.23,sk,.06); c.eyes(.09,-.20,1.275,.062,'#3a7ab0',sk,36); nose(c,-.262,1.205,.048,'#eb9a7c',1.0); cheeks(c,.15,1.17,.055,'#ff5a4a'); smile(c,0,1.13,.075,.05); brows(c,.092,-.23,1.37,'#a04a1c',.06,.018,-6); [c.add(sph(.008,.006,.008,5,4).at(s*(.10+.03*(i%2)),-.243+.012*(i%2),1.185+.014*(i%3)),'#c97a4a','head') for i in range(3) for s in (1,-1)]
    c.add(sph(.262,.255,.24,20,11,0,96).rot('x',-20).at(0,.02,1.28),ha,'head',.95,grad=.3)
    for _,s in S2: j=c.jiggle('tresse'+str(s),'head',(s*.22,.03,1.18),(s*.05,-.02,-.28),70,6,32); [c.add(sph(.052-.004*i,.05-.004*i,.045,9,7).at(s*(.235+.012*i),.015-.012*i,1.15-i*.062),mix(ha,'#e88a4a',.25*(i%2)),j,.95) for i in range(5)]; c.add(torus(.036,.014,10,5).at(s*.29,-.035,.865),'#ffffff',j,team=True); c.add(cone(.04,.07,8).rot('x',180).at(s*.293,-.037,.83),ha,j)
    hat='#ecc766'; c.add(lathe([(.001,.20),(.10,.20),(.175,.165),(.20,.04),(.21,.0),(.40,-.035),(.43,-.02),(.41,-.005),(.22,.03)],28).fn(lambda x,y,z:(x,y,z-.10*(y*y)*1.2)).rot('x',-8).at(0,.0,1.465),hat,'head',.95); c.add(torus(.205,.026,24,6).rot('x',-8).at(0,-.002,1.485),'#ffffff','head',.8,team=True); [c.add(sph(.03,.012,.03,8,5).at(-.17+.03*cos(a),-.142,1.50+.03*sin(a)),'#fffaf0','head') for a in np.linspace(0,2*pi,6)[:-1]]; c.add(sph(.02,seg=7,ring=5).at(-.17,-.152,1.50),'#ffc22e','head')
    anims(c,dict(hR=(-.45,-.26,-.24),hL=(.40,-.16,-.24),wR=(6,0,0),wL=(4,0,0)),win=lambda u:{**c.pose0,'hR':(-.52,-.20,.10+.14*abs(sin(2*pi*u))),'hL':(.42,-.18,-.20),'rootp':(0,0,.10*abs(sin(2*pi*u))),'head':(-8,8*sin(2*pi*u),0),'chest':(-3,0,8*sin(2*pi*u))},walk=.76,stride=.42,lean=4,swing=(.04,.06)); ow(c,1.1,.5,hi=(-.36,.06,.26),lo=(-.14,-.46,.08),tw=26,extra={'mainpoule':[(.3,(0,0,20)),(.4,(0,0,-20))]}); return c

@perso
def catcheur():
    """Le Masque de Béthune"""
    c=Char('catcheur'); c.human(.54,1.14,.37,1.22,arm=(.30,.28),hipw=.16); sk=c.meta['skin']='#e8a47c'; go='#ffc53a'
    for S,s in S2:
        c.limb(S,'leg',(.155,.135,.112,.095),'#ffffff',t1=.70,team=True); p=c.P('foot'+S); c.shoe(S,'#fffaf0','#8a2020',.22,.095,.14,rough=.35); k=c.P('shin'+S); c.add(loft([(p[2]+.0,.098,.10),(p[2]+.16,.112,.115),(k[2]-.05,.118,.118)],14,2).at(k[0],0,0),'#fffaf0','shin'+S,.35); [c.add(box(.11,.016,.016,.005).at(k[0],-.112,p[2]+.05+i*.045),'#d8322c','shin'+S) for i in range(4)]
    t=torso(c,[(.50,.245,.21),(.62,.285,.265,0,-.02),(.78,.33,.29,0,-.025),(.95,.385,.285,0,-.02),(1.08,.33,.21),(1.18,.17,.14),(1.24,.11,.10)],sk,26); si=loft([(.50,.262,.228,0,-.002),(.62,.303,.284,0,-.02),(.78,.350,.312,0,-.026),(.88,.386,.316,0,-.024),(.905,.365,.29,0,-.022)],28,3,2.3); c.add(si,'#ffffff',lambda p:[('hips',max(0,min(1,(.72-p[2])/.16))),('chest',1-max(0,min(1,(.72-p[2])/.16)))],.45,team=True)
    for _,s in S2: c.add(tube([(s*.17,-.29,.90),(s*.215,-.235,1.06),(s*.19,-.05,1.165),(s*.17,.13,1.10),(s*.13,.27,.90)],.05,8,14,flat=.35),'#ffffff','chest',.45,team=True); c.add(sph(.13,.06,.10,14,9).at(s*.14,-.232,1.00),sk,'chest')
    c.decal(si,star(.13,.055,5)[::-1],0,.80,go,'chest',.016,4,rough=.3,metal=.7)
    for S,s in S2: c.limb(S,'arm',(.135,.125,.112,.085),sk); epaule(c,S,.155,sk); M,p,_=c.hframe(S); c.add(tube([(0,0,.15),(0,0,.03)],[.094,.088],14,cap='flat').m(M).at(p),'#fffaf0','fore'+S,.7); c.add(torus(.094,.012,14,5).m(M).at(p+M@v3(0,0,.09)),'#d8322c','fore'+S); c.hand(S,sk,1.4,.035,open_=True)
    # ceinture de champion
    c.add(loft([(.535,.285,.25,0,-.004),(.56,.318,.292,0,-.012),(.655,.332,.316,0,-.022),(.68,.31,.29,0,-.02)],28,2,2.2),'#2a2430','hips',.4); c.add(cyl(.125,.035,.012,24).rot('x',90).at(0,-.345,.615),go,'hips',.2,.95); c.add(extr(star(.08,.035),.03,.006).at(0,-.367,.615),'#fff3c0','hips',.2,.9); [c.add(cyl(.055,.03,.01,16).rot('x',90).rot('z',s*36).at(s*.205,-.275,.615),go,'hips',.2,.95) for s in (1,-1)]
    # masque
    c.head(.265,.25,.28,1.47,'#ffffff',.94); g,C,m,W,_=c.parts[-1]; c.parts[-1]=(g,C,(.42,.5),W,True)
    for _,s in S2: c.decal(c.skin,[(.095*cos(a)*(1.0 if cos(a)*s>0 else .8)+s*.012,.078*sin(a)+s*.32*.075*cos(a)*1.0) for a in np.linspace(0,2*pi,18)[:-1]][::-1],s*.105,1.505,'#fffaf0','head',.004,4)
    c.eyes(.105,-.205,1.50,.062,'#3a2a1a','#ffffff',26); [c.parts.__setitem__(i,(*c.parts[i][:4],True)) for i in range(len(c.parts)) if c.parts[i][3][0][0][0]=='lids' and len(c.parts[i][0].V)>80]
    c.decal(c.skin,[(.105*cos(a),.065*sin(a)) for a in np.linspace(0,2*pi,18)[:-1]][::-1],0,1.315,sk,'head',.005,4); smile(c,0,1.325,.072,.042); c.decal(c.skin,[(0,.10),(.045,.0),(0,-.06),(-.045,0)][::-1],0,1.655,go,'head',.008,3,rough=.3,metal=.6); nose(c,-.262,1.415,.04,'#ffffff',.9); [c.parts.__setitem__(i,(*c.parts[i][:4],True)) for i in range(-3,0)]
    c.add(tube([(0,-.10,1.735),(0,.05,1.765),(0,.19,1.70),(0,.262,1.52),(0,.245,1.34)],[.02,.034,.034,.03,.02],8,14),go,'head',.35,.5)
    cb=c.jiggle('cape','chest',(0,.22,1.14),(0,.16,-.5),40,5,42); rows=[np.array([((.27+.15*t)*cos(a),.14+.13*t*t+(.17+.03*t)*sin(a)*(1+.10*cos(a*7)*t),1.17-.74*t) for a in np.linspace(.02,pi-.02,q(17))]) for t in np.linspace(0,1,q(8))]; wf=lambda p:(lambda f:[('chest',1-f),(cb,f)])(min(1,max(0,(1.17-p[2])/.3))); c.add(grid(rows,False,False),go,wf,.6); h=grid([r*[.965,.975,1] for r in rows],False,False); h.F=[x[::-1] for x in h.F]; c.add(h,'#a8322a',wf,.8)
    c.meta['muzzle']=['handR',*map(float,c.hframe('R')[0]@v3(0,0,-.1)+c.P('handR'))]
    anims(c,dict(hR=(-.50,-.22,-.26),hL=(.50,-.22,-.26),wR=(-8,0,0),wL=(-8,0,0),hipsp=(0,0,-.04)),walk=.86,stride=.50,lean=6,swing=(.12,.12),wide=1.15)
    attack(c,1.15,.52,{'hR':[(.14,(-.26,-.52,-.22)),(.22,(-.17,-.54,-.20)),(.44,(-.17,-.16,.46)),(.56,(-.17,.26,.44)),(.74,(-.40,.05,.10))],'hL':[(.14,(.26,-.52,-.22)),(.22,(.17,-.54,-.20)),(.44,(.17,-.16,.46)),(.56,(.17,.26,.44)),(.74,(.40,.05,.10))],'chest':[(.2,(24,0,0)),(.44,(-4,0,0)),(.58,(-26,0,0)),(.78,(-8,0,0))],'hipsp':[(.2,(0,-.05,-.12)),(.44,(0,0,-.01)),(.58,(0,-.07,-.09)),(.8,(0,-.02,-.05))],'head':[(.2,(-10,0,0)),(.5,(-16,0,0)),(.62,(6,0,0))],'blink':[(.4,0),(.5,.6),(.66,.6),(.75,0)]}); return c

@perso
def sirene():
    """Sirène en Baignoire"""
    c=Char('sirene'); c.human(.62,1.04,.215,1.11,arm=(.23,.22),hipw=.10); sk=c.meta['skin']='#f2bd9d'; em='#fdfdfb'; go='#e8b93a'; ec='#1fa898'; ha='#ff7a4a'
    # baignoire sabot
    tub=lambda k,z0,z1:[(z0,.30*k,.44*k,0,.02),(z0+.05,.34*k,.50*k,0,.0),((z0+z1)/2+.06,.385*k,.56*k,0,-.02),(z1,.415*k,.61*k,0,-.03)]; o=loft(tub(1,.20,.62),30,3,2.5); o.F=[f for f in o.F if not (len(f)>4 and np.mean([o.V[i][2] for i in f])>.5)]; c.add(o,em,'root',.15); i_=loft(tub(.94,.24,.62),30,3,2.5); i_.F=[f[::-1] for f in i_.F if not (len(f)>4 and np.mean([i_.V[i][2] for i in f])>.5)]; c.add(i_,'#dfeef2','root',.2)
    rim=[(.415*math.copysign(abs(cos(a))**.8,cos(a)),-.03+.61*math.copysign(abs(sin(a))**.8,sin(a)),.625) for a in np.linspace(0,2*pi,41)]; c.add(tube(rim,.035,8),em,'root',.12); c.add(loft([(.395,.392,.572,0,-.015),(.44,.403,.588,0,-.018)],30,1,2.5),'#ffffff','root',.4,team=True)
    wl=[c.bone(f'roue{i}','root',(sx*.29,y,.10)) for i,(sx,y) in enumerate(((1,-.34),(-1,-.34),(1,.34),(-1,.34)))]
    for w in wl: p=c.P(w); c.add(cyl(.10,.06,.018,18).rot('y',90).at(p),'#33363f',w,.5); c.add(cyl(.05,.07,.01,12).rot('y',90).at(p),go,w,.25,.9); c.add(box(.074,.02,.12,.004).at(p),'#fff3c0',w,.3,.8); c.add(tube([p+[0,0,.02],p+[0,0,.09],p*[.9,.95,0]+[0,0,.26]],[.028,.035,.05],8,6),go,'root',.25,.9)
    c.add(cyl(.385,.03,.004,30).sc(1,1.46,1).at(0,-.02,.545),'#5ac8d8','root',.05,emit=.10); [c.add(sph(r,seg=9,ring=7).at(x,y,.565),'#f4fdff','root',.15) for x,y,r in ((.24,-.22,.075),(.30,-.08,.06),(.17,-.34,.055),(-.25,-.25,.07),(-.31,-.10,.055),(-.2,.36,.07),(.22,.34,.075),(.05,.42,.06),(-.30,.12,.05),(.31,.14,.06),(-.12,-.36,.05))]
    # robinet pommeau
    c.add(tube([(0,.50,.58),(0,.54,.86),(0,.44,.98),(0,.36,.94)],.024,8,12),go,'root',.2,.95); c.add(cyl(.05,.05,.01,14).at(0,.35,.915),go,'root',.2,.95); [c.add(tube([(s*.03,.53,.72),(s*.10,.53,.72)],.018,7),go,'root',.2,.95) or c.add(sph(.03,seg=8,ring=6).at(s*.11,.53,.72),['#d8322c','#2f7ab8'][s>0],'root',.3) for s in (1,-1)]
    # queue
    q1=c.bone('queue','root',(0,-.38,.50)); q2=c.jiggle('nageoire',q1,(0,-.70,.92),(0,-.16,.22),70,5,30); wf=lambda p:(lambda f,g:[('root',1-f),(q1,f*(1-g)),(q2,f*g)])(min(1,max(0,(-.30-p[1])/.14)),min(1,max(0,(p[2]-.86)/.12))); c.add(tube([(0,-.12,.50),(0,-.34,.52),(0,-.54,.64),(0,-.66,.82),(0,-.71,.96)],[.17,.16,.125,.085,.05],16,16),ec,lambda p:sorted(wf(p),key=lambda a:-a[1])[:2],.25,colf=lambda x,y,z:mix(ec,'#8af0c8',.5*(sin(x*70)*sin((y+z)*46)>.25)))
    for s in (1,-1): g=tube([(s*.01,-.71,.95),(s*.13,-.75,1.09),(s*.26,-.72,1.16),(s*.34,-.66,1.12)],[.05,.085,.07,.01],9,9,flat=.22); c.add(g,'#3fd0b0',q2,.25,col2=ec)
    # buste : marinière
    t=torso(c,[(.52,.165,.14),(.66,.165,.14),(.80,.195,.17,0,-.015),(.92,.205,.165,0,-.02),(1.02,.165,.115),(1.10,.08,.075)],'#fffaf0',22); 
    for z,r1,r2,y in ((.67,.170,.145,-.001),(.74,.185,.158,-.007),(.81,.203,.178,-.014),(.88,.21,.177,-.018),(.95,.204,.156,-.014)): c.add(loft([(z-.022,r1-.004,r2-.004,0,y),(z-.016,r1+.007,r2+.007,0,y),(z+.016,r1+.007,r2+.007,0,y),(z+.022,r1-.004,r2-.004,0,y)],22,1),'#ffffff','chest',team=True)
    sleeves(c,'#fffaf0',(.074,.07,.064,.058),.55); [c.limb(S,'arm',(.054,.05,.043),sk,t0=.5) for S,_ in S2]; [c.add(torus(.071-.002*i,.009,14,5).m(c.hframe(S)[0]).at(c.P('arm'+S)+(c.P('fore'+S)-c.P('arm'+S))*(.35+.35*i)),'#ffffff','arm'+S,team=True) for S,_ in S2 for i in (0,1,2)]
    c.hand('R',sk,.92,.02); c.hand('L',sk,.92,.03,open_=True); f=c.held('R',.02,.92); c.meta['gripR']=(.02,.92); c.add(f(tube([(0,0,-.12),(0,0,.12)],.02,9)),'#4a4452','handR',.4); c.add(f(sph(.055,.055,.06,12,9).at(0,0,.16)),'#cfd6e0','handR',.25,.9); c.add(f(torus(.05,.012,14,5).at(0,0,.13)),go,'handR',.2,.95); c.meta['muzzle']=['head',0,-.32,1.24]
    c.head(.235,.225,.245,1.34,sk,.9); c.eyes(.088,-.19,1.365,.066,'#1f9a8a',sk,40); nose(c,-.248,1.30,.036,'#ec9f82',1.0); cheeks(c,.145,1.265,.045); smile(c,0,1.225,.062,.05); brows(c,.09,-.22,1.462,'#c04a24',.06,.015,-10); [c.add(tube([(s*.15,-.205,1.40),(s*.185,-.20,1.425)],[.012,.003],5),'#3a2018','head') for _,s in S2]
    c.add(sph(.252,.245,.235,20,11,0,100).rot('x',-24).at(0,.022,1.375),ha,'head',.8,grad=.3)
    for i,(x,y,l) in enumerate(((.20,.06,.42),(-.20,.06,.42),(.10,.17,.52),(-.10,.17,.52),(0,.20,.55))): j=c.jiggle(f'ch{i}','head',(x,y,1.32),(x*.3,.05,-.4),55,5,34); c.add(tube([(x,y,1.40),(x*1.2,y+.045,1.24),(x*1.05,y+.02,1.40-l*.6),(x*1.35,y+.07,1.40-l)],[.09,.095,.075,.012],10,12),mix(ha,'#ffb070',.2*(i%2)),j,.8,grad=.3)
    [c.add(tube([(.15+.0,-.16,1.50),(.15+.05*cos(a),-.185,1.50+.05*sin(a))],[.012,.026],6),'#ffd23e','head') for a in np.linspace(0,2*pi,6)[:-1]]; c.add(sph(.02,seg=8,ring=6).at(.15,-.19,1.50),'#ff8fae','head')
    anims(c,dict(hR=(-.20,-.30,.02),hL=(.38,-.18,-.14),wR=(-30,0,0),wL=(-10,0,0),fL=(.1,0,.1,0,0),fR=(-.1,0,.1,0,0)),walk=1.0,stride=.02,lean=0,swing=(.05,.01),lift=0,bob=.008,sway=.5,idle_f=lambda u,p:{'queue':(5*sin(4*pi*u),0,6*sin(2*pi*u)),'nageoire':(14*sin(4*pi*u+1),0,0),'hipsp':(0,0,.01*sin(2*pi*u))})
    W_=lambda a:{w:(-a,0,0) for w in wl}; c.bake('walk',.8,lambda u:{**c.pose0,'hipsp':(0,.015*sin(2*pi*u),.012*sin(4*pi*u)),'chest':(6,3*sin(2*pi*u),4*sin(2*pi*u)),'head':(-5,0,-3*sin(2*pi*u)),'hL':(.38,-.18+.05*sin(2*pi*u),-.10),'queue':(8*sin(4*pi*u),0,8*sin(2*pi*u)),'nageoire':(18*sin(4*pi*u+1),0,0),'rootp':(0,0,.012*abs(sin(4*pi*u))),'root':(0,1.5*sin(2*pi*u),0),**W_(360*u)},True,stride=.628/.8)
    attack(c,1.5,.45,{'hL':[(.28,(.40,-.24,.18)),(.75,(.42,-.26,.22))],'hR':[(.25,(-.15,-.34,.10)),(.8,(-.15,-.34,.10))],'chest':[(.28,(-10,0,0)),(.45,(-13,0,0)),(.8,(-9,0,0))],'head':[(.3,(-12,8,0)),(.5,(-16,-8,0)),(.75,(-12,8,0))],'blink':[(.2,0),(.32,.95),(.72,.95),(.85,0)],'queue':[(.25,(-10,0,0)),(.5,(16,0,0)),(.75,(-6,0,0))]}); return c

@perso
def momie():
    """Momie du Louvre"""
    c=Char('momie'); c.human(.52,1.05,.275,1.12,arm=(.27,.27),hipw=.125); ba='#ece0c0'; ba2='#c9b78c'; sk=c.meta['skin']='#6f8a5a'
    pants(c,ba,(.11,.095,.085,.08),.215,.175); t=torso(c,[(.48,.20,.165),(.60,.215,.18),(.76,.24,.20,0,-.01),(.92,.262,.195,0,-.01),(1.05,.21,.145),(1.13,.10,.095)],ba,24); sleeves(c,ba,(.09,.08,.072,.066),1.0)
    rng=np.random.default_rng(3)
    for i in range(9):
        z=.52+i*.062; rx=np.interp(z,[.48,.60,.76,.92,1.05],[.20,.215,.24,.262,.21])+.006; ry=np.interp(z,[.48,.60,.76,.92,1.05],[.165,.18,.205,.20,.145])+.006; bn=lambda p:[('hips',max(0,min(1,(.72-p[2])/.16))),('chest',1-max(0,min(1,(.72-p[2])/.16)))]
        c.add(loft([(-.030,rx*.985,ry*.985),(-.02,rx+.006,ry+.006),(.02,rx+.006,ry+.006),(.030,rx*.985,ry*.985)],22,1).rot('y',rng.uniform(-13,13)).rot('x',rng.uniform(-6,6)).at(0,-.006,z),mix(ba,ba2,rng.random()*.7),bn,.95)
    for S,s in S2:
        for kind,(a,m,e),n,r0,r1 in (('arm',('arm','fore','hand'),7,.090,.070),('leg',('leg','shin','foot'),7,.110,.086)):
            A,M_,E=c.P(a+S),c.P(m+S),c.P(e+S)
            for i in range(n): u=.06+.86*i/(n-1); p=A+(E-A)*u; bo=(a if u<.5 else m)+S; r=r0+(r1-r0)*u; g=lathe([(r*.97,-.026),(r+.007,-.016),(r+.007,.016),(r*.97,.026)],14).rot('y',rng.uniform(-16,16)); c.add((g.m(c.hframe(S)[0]) if kind=='arm' else g).at(p),mix(ba,ba2,rng.random()*.75),bo,.95)
        c.shoe(S,ba,ba2,.18,.082,.085); c.hand(S,sk,1.1,.03,open_=True); M,p,_=c.hframe(S); [c.add(torus(.058,.016,12,5).sc(1,1.25,1).m(M).at(p+M@v3(0,0,-.03-.035*i)),mix(ba,ba2,.3*i),'hand'+S,.95) for i in range(2)]
        j=c.jiggle('bande'+S,'fore'+S,c.P('hand'+S)*.6+c.P('fore'+S)*.4,(s*.02,.06,-.32),45,4,55); P=c.P('bande'+S); c.add(tube([P,P+[s*.03,.05,-.12],P+[s*.01,.07,-.24],P+[s*.05,.10,-.36]],[.03,.036,.036,.03],6,10,flat=.18),ba2,j,.95)
    # collier pectoral
    c.add(loft([(.985,.245,.178,0,-.012),(1.03,.225,.165,0,-.008),(1.075,.165,.13,0,-.004)],26,2),'#e8b93a','chest',.3,.8); [c.add(sph(.022,seg=8,ring=6).at(.232*cos(a),-.01+.170*sin(a),1.015),'#ffffff','chest',.3,team=True) for a in np.linspace(pi+.2,2*pi-.2,9)]; c.add(extr([(0,.05),(.05,0),(0,-.06),(-.05,0)],.03,.008).at(0,-.20,.95),'#2fb0c8','chest',.15,.3)
    c.head(.245,.235,.265,1.38,ba,.94)
    for i in range(7): z=-.20+i*.066; k=math.sqrt(max(.05,1-(z/.27)**2)); c.add(loft([(-.03,.245*k*1.0,.235*k),(-.018,.257*k,.247*k),(.018,.257*k,.247*k),(.03,.245*k,.235*k)],24,1).rot('y',rng.uniform(-14,14)).rot('x',-6+rng.uniform(-6,6)).at(0,0,1.38+z),mix(ba,ba2,rng.random()*.6),'head',.95) if i not in (3,4) else None
    fa=c.skin; c.decal(fa,[(.20*cos(a),.085*sin(a)+.01*cos(2*a)) for a in np.linspace(0,2*pi,22)[:-1]][::-1],0,1.415,'#3a4a30','head',.004,4); c.eyes(.088,-.20,1.415,.062,'#e8a020',sk,32,white='#f6ffb8'); c.decal(fa,[(-.09,.02),(.09,.02),(.075,-.022),(-.08,-.02)][::-1],0,1.255,'#2a3020','head',.018,2); [c.add(box(.026,.014,.026,.005).at(x,-.243,1.262),'#f0e8c0','head',.4) for x in (-.05,.0,.05)]
    nb=c.jiggle('noeud','head',(.02,.20,1.52),(.06,.16,.10),60,5,45); c.add(tube([(0,.22,1.50),(.05,.32,1.58),(.06,.44,1.56),(.12,.52,1.62)],[.03,.036,.034,.03],6,9,flat=.2),ba2,nb,.95); c.add(loft([(-.035,.236,.228),(-.026,.252,.244),(.026,.240,.232),(.035,.222,.214)],26,1).rot('x',-8).at(0,0,1.505),'#ffffff','head',.7,team=True)
    c.meta['muzzle']=['handR',*map(float,c.hframe('R')[0]@v3(0,0,-.12)+c.P('handR'))]
    anims(c,dict(hR=(-.20,-.46,-.05),hL=(.20,-.46,.01),wR=(-26,0,0),wL=(-22,0,0),head=(0,8,0),chest=(4,0,0)),walk=1.05,stride=.42,lean=3,swing=(.03,.03),bob=.035,sway=1.6,lift=.09)
    attack(c,1.05,.48,{'hR':[(.28,(-.36,.05,.30)),(.36,(-.36,.05,.30)),(.50,(-.05,-.50,-.02)),(.66,(.08,-.42,-.20))],'hL':[(.28,(.36,-.10,.22)),(.36,(.36,-.10,.22)),(.54,(.02,-.50,-.02)),(.68,(-.06,-.42,-.18))],'wR':[(.34,(30,0,0)),(.5,(-38,0,0))],'wL':[(.34,(30,0,0)),(.54,(-38,0,0))],'chest':[(.34,(-12,0,-10)),(.52,(20,0,8)),(.68,(16,0,6))],'head':[(.34,(-8,-10,0)),(.52,(-10,8,0))],'hipsp':[(.34,(0,.04,-.02)),(.52,(0,-.08,-.07))]})
    c.bake('special',1.2,blend(c.pose0,keys({'root':[(0,(-86,0,0)),(.25,(-86,0,0)),(.72,(4,0,0)),(1,(0,0,0))],'rootp':[(0,(0,-.1,.12)),(.25,(0,-.1,.12)),(.72,(0,0,0)),(1,(0,0,0))],'hR':[(0,(-.14,-.20,-.08)),(.3,(-.14,-.20,-.08)),(.72,(-.2,-.5,.0)),(1,c.pose0['hR'])],'hL':[(0,(.14,-.20,-.08)),(.3,(.14,-.20,-.08)),(.72,(.2,-.5,.05)),(1,c.pose0['hL'])],'blink':[(0,1),(.3,1),(.5,0),(1,0)]}))); return c

@perso
def hommecanon():
    """L'Homme-Canon"""
    c=Char('hommecanon'); c.human(.44,.92,.27,.99,arm=(.24,.23),hipw=.12); sk=c.meta['skin']='#f0b48c'; go='#ffc53a'; wh='#fffaf0'
    for S,s in S2: c.limb(S,'leg',(.115,.10,.09,.075),wh,rough=.5,t1=.80); c.shoe(S,'#d8322c','#7a1818',.2,.088,.13,top=go,rough=.3)
    t=torso(c,[(.42,.235,.20),(.54,.265,.25,0,-.02),(.68,.27,.26,0,-.03),(.82,.265,.21,0,-.01),(.93,.20,.14),(1.0,.10,.09)],'#ffffff',26,rough=.45,team=True); [c.decal(t,[(-.02,.20),(.02,.20),(.02,-.24),(-.02,-.24)][::-1],x,.70,wh,'chest',.006,5) for x in (-.15,.15)]; c.decal(t,star(.10,.045)[::-1],0,.76,go,'chest',.016,3,metal=.7,rough=.3); belt(c,.485,.255,.225,go,'#d8322c',.07)
    c.add(loft([(.955,.17,.14),(1.0,.21,.18),(1.05,.225,.20)],20,2),go,'chest',.4,.5); [c.add(extr([(0,0),(.09,.03),(.09,-.03)],.02,.004).rot('z',-90+math.degrees(a)*0).at(.0,0,0),go,'chest') for a in ()]
    sleeves(c,'#ffffff',(.09,.084,.076,.072),.9,rough=.45,team=True); [c.hand(S,wh,1.15,.03,cuff=go) for S,_ in S2]
    c.head(.245,.235,.25,1.22,sk,.95); c.eyes(.09,-.20,1.235,.064,'#3a5a9a',sk,40); nose(c,-.265,1.165,.055,'#e88a6a',1.1); mustache(c,-.245,1.105,'#2a1c14',.16,.03,.09,droop=.0); smile(c,0,1.055,.055,.04); cheeks(c,.15,1.13,.05)
    c.add(sph(.272,.268,.27,24,13,0,90).at(0,.014,1.265),'#d8322c','head',.18); c.add(torus(.272,.024,28,7).at(0,.012,1.272),go,'head',.25,.9); c.add(tube([(0,-.262,1.30),(0,-.13,1.50),(0,.05,1.538),(0,.24,1.40)],[.045,.05,.05,.04],9,12,flat=.25),wh,'head',.25); [c.add(extr(star(.075,.032),.02,.004).rot('z',s*62).at(s*.232,-.125,1.40),wh,'head',.3) for _,s in S2]; [c.add(tube([(s*.262,.0,1.25),(s*.235,-.06,1.12),(s*.12,-.16,.985)],.016,6,8),'#5a3420','head') for _,s in S2]
    # lunettes relevées sur le casque
    for _,s in S2: c.add(torus(.062,.018,18,6).rot('x',72).at(s*.075,-.245,1.375),'#33363f','head',.3,.6); c.add(cyl(.056,.014,.004,18).rot('x',72).at(s*.075,-.247,1.375),'#7ad0ff','head',.05,emit=.1)
    cb=c.jiggle('cape','chest',(0,.17,.93),(0,.14,-.4),45,5,46); rows=[np.array([((.17+.16*u)*cos(a),.09+.12*u*u+(.11+.05*u)*sin(a)*(1+.1*cos(a*7)*u),.96-.56*u) for a in np.linspace(.02,pi-.02,q(15))]) for u in np.linspace(0,1,q(7))]; wf=lambda p:(lambda f:[('chest',1-f),(cb,f)])(min(1,max(0,(.96-p[2])/.25))); c.add(grid(rows,False,False),go,wf,.6); h=grid([r*[.96,.97,1] for r in rows],False,False); h.F=[x[::-1] for x in h.F]; c.add(h,'#d8322c',wf,.8)
    c.meta['muzzle']=['handR',*map(float,c.P('handR'))]
    anims(c,dict(hR=(-.36,-.28,-.10),hL=(.36,-.28,-.10),wR=(0,0,-20),wL=(0,0,-20)),walk=.66,stride=.46,lean=8,swing=(.12,.12),run=True)
    attack(c,.8,.42,{'hR':[(.26,(-.40,.10,-.02)),(.42,(-.06,-.50,.04)),(.54,(-.06,-.50,.04)),(.75,(-.32,-.3,-.1))],'hL':[(.26,(.24,-.42,.02)),(.42,(.40,-.05,-.14))],'chest':[(.26,(-4,0,-32)),(.42,(12,0,30)),(.56,(10,0,28))],'head':[(.26,(0,0,24)),(.44,(-4,0,-24))],'hipsp':[(.26,(0,.03,-.04)),(.44,(0,-.10,-.06))],'fL':[(.3,(.13,-.12,.05,0,10)),(.42,(.13,-.24,0,0,10)),(.7,(.13,-.2,0,0,10))]})
    c.bake('spin',.6,lambda u:{**c.pose0,'root':(82,0,360*0),'rootp':(0,.45,.45),'hR':(-.14,-.10,.44),'hL':(.14,-.10,.44),'wR':(0,0,0),'head':(-28,0,0),'fL':(.10,.0,.0,40,0),'fR':(-.10,.0,.0,40,0),'hips':(0,8*sin(2*pi*u),0)},True); return c
