"""Bagarre Funèbre, troisième lot : objets hantés et grosses bêtes"""
from base import *
from chair import *
from persos2 import ow
from persos4 import gait, IDS
from persos5 import still, text
from persos9 import membranes, bat_ailes
from persos_h1 import tombe, DIAG
from persos_h2 import OS, squelette
BOIS = '#6a4a34'

def corbeau_(add, ailes=0., k='#1e1c28', oeil='#ff4a22'):
    """corbeau ; ailes=1 : ouvertes. add(geo, couleur, **k)"""
    add(sph(.075,.125,.080,12,9).rot('x',-22).at(0,.0,.09),k); add(sph(.052,.060,.050,11,8).at(0,-.115,.165),k); add(tube([(0,-.150,.165),(0,-.205,.150),(0,-.245,.125)],[.024,.016,.002],7,6),'#3a3434',rough=.4); add(tube([(0,.09,.07),(0,.19,.03),(0,.27,.01)],[.045,.050,.030],6,6,flat=.35),k)
    [add(sph(.010,seg=7,ring=5).at(s*.040,-.140,.178),oeil,rough=.2,emit=1) for s in (1,-1)]; [add(tube([(s*.03,.01,.03),(s*.034,.0,-.02),(s*.036,-.03,-.045)],[.008,.007,.005],5,4),'#4a4038') for s in (1,-1)]
    for s in (1,-1):
        if ailes: [add(tube([(s*.05,-.02+.03*i,.13),(s*(.17+.02*i),-.03+.045*i,.20-.01*i),(s*(.36-.045*i),.03+.055*i,.17-.02*i)],[.030,.036,.005],6,7,flat=.30),mix(k,'#3a3a50',.2*i)) for i in range(4)]
        else: add(sph(.028,.115,.058,9,7).rot('x',-24).at(s*.066,.03,.095),mix(k,'#3a3a50',.35))

@perso
def epouvantail():
    """L'Épouvantail : planté sur un seul pieu, il avance par bonds"""
    c = Char('epouvantail'); to = '#a88f5c'; pa = '#c9a648'; ma_ = '#4e3c3e'; no = '#1a1418'; r = np.random.default_rng(6)
    co = c.bone('corps','root',(0,0,.62)); bu = c.bone('buste',co,(0,0,.92)); te = c.bone('tete',bu,(0,-.01,1.36)); B = {}
    c.add(tube([(0,.02,-.02),(.008,.02,.40),(-.006,.02,.80),(0,.02,1.30)],[.030,.038,.040,.036],8,10),BOIS,co,.95); c.add(tube([(0,.02,.0),(0,.02,.06)],[.050,.046],8,3),'#3a2a20',co)
    for S,s in S2: a = B['a'+S] = c.bone('bras'+S,bu,(s*.15,.0,1.20)); f_ = B['f'+S] = c.bone('av'+S,a,(s*.46,.0,1.22)); m = B['m'+S] = c.bone('main'+S,f_,(s*.74,.0,1.20))
    # veste rapiécée, paille qui dépasse
    W = lambda p:(lambda f:[(co,1-f),(bu,f)])(min(1,max(0,(p[2]-.74)/.22))); g = c.add(dechire(loft([(.44,.225,.180,0,.0),(.60,.205,.165),(.76,.185,.150),(.94,.215,.165,0,-.01),(1.12,.235,.155),(1.24,.170,.120),(1.29,.095,.085)],34,3),.16,None,1,.03),ma_,W,.95,colf=lambda x,y,z:mix(ma_,'#2c2024',.5+.5*sin(z*23+x*11)*sin(x*19)))
    c.decal(g,[(-.055,.055),(.055,.045),(.050,-.055),(-.050,-.050)][::-1],.095,.74,'#ffffff',W,.010,3,team=True); c.decal(g,[(-.06,.06),(.05,.055),(.055,-.05),(-.05,-.06)],-.05,.80,'#ffffff',W,.010,3,side=1,team=True); c.decal(g,[(-.04,.05),(.05,.04),(.04,-.05),(-.05,-.04)][::-1],-.12,1.02,'#7a6a42',W,.010,3); [c.add(tube([(x,-.185+.02*abs(x),z),(x+.012,-.20+.02*abs(x),z+.02)],.004,4,3),no,W) for x,z in ((.04,.79),(.10,.80),(.15,.78),(.045,.69),(.10,.685))]
    for x,y,z,b_ in ((0,-.18,1.02,bu),(0,-.17,.90,bu)): c.add(cyl(.020,.014,.004,9).rot('x',90).at(x,y,z),'#8a6a42',b_)
    def paille(p, d, n, l, os, ec=.35, r0=.0085):
        p, d = v3(*p), nrm(v3(*d))
        for _ in range(n): q_ = nrm(d+r.normal(size=3)*ec); s0 = p+r.normal(size=3)*.022; L = l*r.uniform(.6,1.25); c.add(tube([s0,s0+q_*L*.55,s0+q_*L-v3(0,0,L*.22)],[r0,r0*.85,r0*.25],4,3),mix(pa,'#7a5a26',r.random()*.7),os,.95)
    paille((0,.02,.46),(0,0,-1),26,.24,co,.55,.010); paille((0,-.02,1.28),(0,-.2,1),12,.12,bu,.9)
    for S,s in S2:
        A,F_,M_ = c.P('bras'+S),c.P('av'+S),c.P('main'+S); w = lambda p,s=s,S=S:(lambda f,h:[(bu,h)]+[('bras'+S,(1-h)*(1-f)),('av'+S,(1-h)*f)])(min(1,max(0,(abs(p[0])-.40)/.12)),min(1,max(0,(.20-abs(p[0]))/.10)))
        c.add(tube([(s*.06,0,1.17),(s*.20,0,1.205),(s*.34,0,1.215),(s*.48,0,1.21),(s*.62,0,1.205),(s*.70,0,1.20)],[.075,.092,.078,.074,.080,.090],12,14),ma_,w,.95); c.add(tube([(s*.12,.02,1.21),(s*.80,.02,1.21)],.022,7,8),BOIS,w,.95); paille((s*.70,0,1.20),(s,0,-.15),18,.20,'main'+S,.34,.0095); c.add(tube([(s*.665,0,1.20),(s*.695,0,1.20)],[.096,.094],12,3),'#6a5636','av'+S,.95)
        for i in range(3): x = s*(.24+.17*i); j = c.jiggle(f'lam{i}{S}',('bras' if i<1 else 'av')+S,(x,.0,1.15),(0,.0,-.18),50,4,55); loque(c,[(x,0,1.17),(x+s*.01,.01,1.06),(x-s*.01,.0,.95),(x+s*.02,.01,.84-.05*(i%2))],.072,'#ffffff' if i==1 else ma_,j,7,.25,.012,i+3*(s>0),team=(i==1))
    # faucille de la main droite, corbeau sur l'autre bras
    c.add(tube([(-.80,.0,1.04),(-.80,.0,1.32)],.019,7,5),BOIS,'mainR'); arc = [( -.80-.16*sin(t)*1.0, -.0-.0, 1.32+.16*(1-cos(t))) for t in np.linspace(0,.4,3)]; c.add(tube([(-.80,.0,1.30),(-.80,-.08,1.41),(-.80,-.24,1.47),(-.80,-.40,1.40),(-.80,-.46,1.26)],[.016,.030,.036,.026,.003],6,14,flat=.28),'#aab2ba','mainR',.25,.85)
    cb = c.bone('corbeau',B['fL'],(.56,.0,1.28)); corbeau_(lambda g_,k_,**q_:c.add(g_.sc(1.05).rot('z',20).at(.56,.0,1.325),k_,cb,**q_))
    # tête en toile de jute, cousue
    k = Chair((-.20,-.26,1.18),(.20,.20,1.70),.0125,.03); k.ell((0,.0,1.48),(.142,.140,.150),te,to).ell((0,-.045,1.40),(.118,.105,.095),te,to).fil([(0,.0,1.34),(0,.0,1.28),(0,.0,1.245)],[.062,.048,.075],[te,bu],to,.02); k.cap((.018,-.150,1.525),(.092,-.115,1.560),.018,.014,te,to,.02,True); k.ell((.052,-.150,1.492),(.036,.050,.030),te,no,.010,[('y',16)],True,True); k.fil([(-.090,-.118,1.415),(-.045,-.150,1.385),(.0,-.158,1.378),(.045,-.150,1.385),(.092,-.118,1.420)],[.008,.012,.013,.012,.008],[te]*4,no,.010,creux=True)
    k.grain(.004,28); g = k.pose(c,1900,.02,('#6e5a36',8,.55)); c.skin = g; c.meta['skin'] = to; braise(c,.052,-.128,1.490,.0165,'#ff9a2a',te)
    for i in range(7): x = -.080+.0267*i; z = 1.378+.045*(abs(x)/.09)**2; y = -.172+.045*(abs(x)/.09)**2; c.add(tube([(x-.004,y+.010,z+.030),(x,y-.004,z),(x+.006,y+.010,z-.028)],.0048,4,5),'#2a1c16',te,.8)
    c.trace([(.02,1.60),(.05,1.55),(.045,1.53)],[.003,.005,.003],'#3a2a1c',te); [c.trace([(.03+.011*i,1.592-.018*i),(.052+.008*i,1.602-.018*i)],[.004,.003],'#3a2a1c',te,n=3) for i in range(3)]; c.add(torus(.056,.012,14,5).at(0,.0,1.292),'#6a5030',bu,.95); paille((0,-.03,1.27),(0,-.6,-.6),10,.13,bu,.6)
    # chapeau pointu cassé
    c.add(lathe([(.001,.012),(.12,.010),(.235,-.012),(.245,-.022),(.12,-.014),(.001,-.014)],26).fn(lambda x,y,z:(x,y,z+.030*sin(2*math.atan2(y,x)+.6)*((x*x+y*y)/.06))).rot('x',-9).at(0,.01,1.590),'#2e2630',te,.95); ch = c.jiggle('pointe',te,(0,.05,1.80),(.06,.10,.08),60,5,35); c.add(tube([(0,.015,1.585),(0,.03,1.68),(.01,.055,1.79),(.05,.12,1.88),(.11,.20,1.87)],[.132,.108,.072,.042,.006],14,12),'#2e2630',lambda p:(lambda f:[(te,1-f),(ch,f)])(min(1,max(0,(p[2]-1.76)/.06))),.95); c.add(tube([(0,.015,1.600),(0,.022,1.645)],[.137,.126],18,3),'#ffffff',te,.9,team=True)
    c.meta['muzzle'] = ['mainL',.70,-.10,1.25]; hop = lambda u: max(0,sin(2*pi*u))
    P_ = lambda a,b: {'brasL':(0,8+a,0),'brasR':(0,-8-a,0),'avL':(0,22+b,0),'avR':(0,-22-b,0),'mainR':(0,0,0)}
    c.bake('idle',2.6,lambda u:{**P_(3*sin(2*pi*u),6*sin(2*pi*u+.7)),'corps':(2*sin(2*pi*u),3*sin(2*pi*u),0),'buste':(1.5*sin(4*pi*u),-3*sin(2*pi*u+.4),6*sin(2*pi*u)),'tete':(6*sin(2*pi*u),9*sin(2*pi*u+1),14*sin(4*pi*u)*(u>.5)),'corbeau':(0,0,30*sin(6*pi*u)*(u<.4)),'corbeau_p':(0,0,.02*max(0,sin(12*pi*u))*(u<.35))},True)
    c.bake('walk',.62,lambda u:{**P_(-26*hop(u)+16*hop(u+.5),-20*hop(u-.08)+22*hop(u+.45)),'rootp':(0,0,.26*hop(u)),'corps':(10-9*cos(2*pi*u),0,0),'buste':(8*sin(2*pi*u+.6),0,0),'tete':(-10*sin(2*pi*u+.2),0,8*sin(2*pi*u)),'corbeau_p':(0,0,.10*hop(u-.08))},True,stride=1.15)
    c.bake('attack',1.05,keys({'corps':[(0,(0,0,0)),(.28,(-14,0,0)),(.44,(16,0,0)),(.6,(10,0,0)),(1,(0,0,0))],'buste':[(0,(0,0,0)),(.28,(-8,0,34)),(.44,(10,0,-34)),(.6,(6,0,-28)),(1,(0,0,0))],'tete':[(0,(0,0,0)),(.28,(10,0,-26)),(.44,(-8,0,24)),(1,(0,0,0))],'brasL':[(0,(0,8,0)),(.28,(0,-34,10)),(.44,(0,4,-44)),(1,(0,8,0))],'avL':[(0,(0,22,0)),(.28,(0,-30,0)),(.44,(0,4,-20)),(1,(0,22,0))],'brasR':[(0,(0,-8,0)),(.28,(0,16,0)),(.44,(0,-10,0)),(1,(0,-8,0))],'avR':[(0,(0,-22,0)),(1,(0,-22,0))],'corbeau_p':[(0,(0,0,0)),(.38,(0,0,.0)),(.44,(0,-.20,.10)),(1,(0,0,0))]}),hit=.44); c.meta['hide'] = 'corbeau'
    c.bake('dead',1.0,keys({'root':[(0,(0,0,0)),(.15,(5,0,0)),(.6,(-86,0,20)),(.72,(-80,0,20)),(.84,(-87,0,20)),(1,(-87,0,20))],'rootp':[(0,(0,0,0)),(.6,(0,.0,.10)),(1,(0,.0,.10))],'tete':[(0,(0,0,0)),(.4,(30,0,0)),(.7,(-14,0,40)),(1,(-6,20,46))],'brasL':[(0,(0,8,0)),(.4,(0,-50,0)),(1,(0,-12,0))],'brasR':[(0,(0,-8,0)),(.4,(0,50,0)),(1,(0,20,0))],'avL':[(0,(0,22,0)),(1,(0,-8,0))],'avR':[(0,(0,-22,0)),(1,(0,30,0))]}))
    c.bake('win',1.1,lambda u:{**P_(-40+14*sin(4*pi*u),-34+20*sin(4*pi*u+.5)),'root':(0,0,360*u),'rootp':(0,0,.16*abs(sin(2*pi*u*2))),'tete':(-10,14*sin(4*pi*u),0)},True); return c

@perso
def poupee():
    """La Poupée : porcelaine fêlée, elle se relève toujours une fois"""
    c = Char('poupee'); po = '#e6d8cc'; ro = '#c8787a'; no = '#120c10'; c.human(.40,.76,.150,.83,arm=(.19,.18),hipw=.075,foot=.07); c.meta['skin'] = po; P0 = dict(rough=.22)
    t = torso(c,[(.38,.125,.110),(.46,.115,.098),(.58,.142,.112,0,-.01),(.70,.150,.108),(.78,.100,.078),(.82,.055,.052)],'#3c2a3a',22); c.add(loft([(.425,.120,.106),(.44,.132,.116),(.495,.128,.110),(.51,.114,.098)],22,2),'#ffffff','hips',.9,team=True); [c.add(sph(.060,.026,.040,10,7).rot('y',s*-20).at(s*.062,.120,.475),'#ffffff','hips',.9,team=True) for s in (1,-1)]; [(lambda j:loque(c,[(x,.115,.47),(x*1.3,.17,.40),(x*1.6,.24,.30),(x*1.8,.27,.18)],.044,'#ffffff',j,7,.5,.010,i,team=True))(c.jiggle(f'noe{i}','hips',(x,.12,.46),(0,.08,-.16),60,5,45)) for i,x in enumerate((.03,-.03))]
    # robe à volants, tablier taché
    for i,(z0,z1,rx) in enumerate(((.20,.44,.265),(.29,.46,.215))):
        g = skirt(c,[(z0,rx,rx*.94,0,.01),(z0+.05,rx*.93,rx*.87,0,.008),((z0+z1)/2,rx*.72,rx*.66,0,.004),(z1,.122,.106)],'#ffffff',40,.6,team=True); a = np.arctan2(g.V[:,1],g.V[:,0]); f = np.clip((z1-g.V[:,2])/(z1-z0),0,1); g.V[:,:2] *= (1+.085*f*np.sin(a*13))[:,None]; w_ = g.wf
        n = 78; c.add(tube([(rx*(1+.085*sin(t_*13))*cos(t_),.01+rx*.94*(1+.085*sin(t_*13))*sin(t_),z0+.004) for t_ in np.linspace(0,2*pi,n+1)],.013,5,n,flat=1.5),'#d8cbb0',w_,.95)
    g = c.parts[-2][0]; tab = c.decal(g,[(-.085,.10),(.085,.10),(.11,-.055),(.07,-.075),(.0,-.082),(-.07,-.075),(-.11,-.055)][::-1],0,.36,'#d8cbb0',g.wf,.016,5); [c.decal(tab,[(x_*k_,z_*k_) for x_,z_ in circ(.03,9)][::-1],x,z,'#7a1820',g.wf,.006,2) for x,z,k_ in ((.035,.36,1.),(.055,.32,.55),(-.045,.345,.5),(.02,.315,.35))]
    [c.add(tube([(x*.8,-.118+abs(x)*.25,.535),(x,-.128+abs(x)*.25,.62),(x*.9,-.112+abs(x)*.25,.735)],.0075,5,7),'#d8cbb0',t.wf,.9) for x in (-.05,-.025,.025,.05)]; [c.add(sph(.010,seg=7,ring=5).at(0,-.128+.02*abs(i-1.5)/1.5,.555+.050*i),'#a88a3a',t.wf,.3,.8) for i in range(4)]; c.add(torus(.060,.017,18,5).sc(1.15,1,1).at(0,-.002,.80),'#d8cbb0','chest',.95)
    for S,s in S2:
        epaule(c,S,.058,'#ffffff',.9,team=True); A,E,M_ = c.P('arm'+S),c.P('fore'+S),c.P('hand'+S); c.add(sph(.064,.060,.060,12,8).at(A+(E-A)*.22),'#ffffff','arm'+S,.9,team=True); c.limb(S,'arm',(.036,.032,.027,.024,.021,.026,.029,.025,.021),po,n=17,plis=False,rough=.22); c.add(sph(.033,seg=11,ring=8).at(E),'#c9b8a8','arm'+S,.25); c.add(sph(.024,seg=10,ring=7).at(M_+(E-M_)*.10),'#c9b8a8','fore'+S,.25)
        H,K,F_ = c.P('leg'+S),c.P('shin'+S),c.P('foot'+S); c.limb(S,'leg',(.054,.048,.040,.034,.031,.037,.040,.034,.027),po,n=17,plis=False,rough=.22); c.add(sph(.042,seg=11,ring=8).at(K),'#c9b8a8','leg'+S,.25); c.limb(S,'leg',(.040,.043,.038,.032),'#d8cbb0',t0=.60,t1=.98,plis=False); c.shoe(S,no,'#0a080a',.15,.054,.062); c.add(torus(.036,.008,12,5).at(F_[0],F_[1]-.012,F_[2]+.018),no,'foot'+S,.3)
    # tête de porcelaine
    y0,z0 = -.005,1.03; k = Chair((-.20,-.24,.84),(.20,.21,1.25),.0115,.035); k.ell((0,y0+.02,z0+.03),(.142,.140,.138),'head',po).ell((0,y0-.028,z0-.055),(.112,.108,.085),'head',po).ell((.062,y0-.085,z0-.048),(.042,.040,.038),'head',mix(po,ro,.55),sym=True).ell((0,y0-.115,z0-.112),(.026,.026,.020),'head',po,.02).cap((0,y0-.133,z0-.018),(0,y0-.150,z0-.040),.010,.0135,'head',po,.014).cap((0,.0,.93),(0,.0,.84),.036,.040,'head',po,.02)
    k.ell((-.054,y0-.150,z0+.006),(.035,.060,.034),'head',no,.007,creux=True).ell((.054,y0-.146,z0+.006),(.030,.034,.025),'head',mix(po,'#5a4048',.5),.010,creux=True).ell((-.095,y0-.10,z0+.055),(.018,.05,.020),'head',no,.005,[('y',30)],creux=True)
    g = k.pose(c,2300,.016,None,.20,noise=.006); c.skin = g; c.trace([(-.020,z0-.083),(0,z0-.078),(.020,z0-.083)],[.003,.0075,.003],'#9a1a28','head',n=5); c.trace([(-.011,z0-.090),(.011,z0-.090)],[.004,.004],'#9a1a28','head',n=3)
    for pts in ([(-.078,1.045),(-.098,1.075),(-.088,1.105),(-.112,1.135)],[(-.030,1.050),(-.012,1.082),(-.026,1.115),(.004,1.150)],[(-.012,1.082),(.020,1.092),(.038,1.120)],[(-.060,1.005),(-.074,.978),(-.060,.955),(-.072,.925)],[(-.074,.978),(-.096,.965)]): c.trace(pts,[.0032,.0042,.0034,.0012],no,'head',n=8,seg=4)
    c.add(sph(.030,seg=14,ring=9).at(.054,y0-.112,z0+.006),'#f2ece0','head',.1,emit=.25,sans=True); c.add(sph(.0312,seg=12,ring=3,a1=36).rot('x',90).at(.054,y0-.112,z0+.006),'#3a7a9a','head',.1,emit=.2,sans=True); c.add(sph(.0320,seg=10,ring=2,a1=17).rot('x',90).at(.054,y0-.112,z0+.006),no,'head',.1,sans=True); c.add(sph(.0335,seg=14,ring=5,a1=72).rot('x',14).at(.054,y0-.111,z0+.006),mix(po,ro,.35),'head',.3); [c.add(tube([(.054+.028*sin(a),y0-.140+.012*abs(sin(a)),z0+.020-.006*abs(a)),(.054+.040*sin(a),y0-.158+.012*abs(sin(a)),z0+.034-.010*abs(a))],[.0028,.001],4,3),no,'head') for a in (-1.1,-.6,0,.6,1.1)]
    braise(c,-.054,y0-.092,z0+.004,.0125,'#ff3a22','head',False); c.trace([(.022,z0+.052),(.054,z0+.062),(.088,z0+.050)],[.002,.006,.002],'#4a3028','head',n=6)
    # anglaises
    ch = '#7a4a2a'; c.add(sph(.158,.155,.142,20,10,0,100).rot('x',-26).at(0,.022,1.075),ch,'head',.6); r = np.random.default_rng(2)
    for i in range(12):
        a = rad(52+256*i/11); x,y = .148*sin(a),-.146*cos(a)+.018; j = c.jiggle(f'ang{i%4}','head',(0,.03,1.05),(0,.03,-.20),70,6,28) if i<4 else f'ang{i%4}'; l = .24+.05*r.random(); c.add(tube([(x*(1.02+.10*t_)+.020*cos(t_*19+i),y*(1.02+.10*t_)+.020*sin(t_*19+i),1.075-l*t_) for t_ in np.linspace(0,1,18)],[.018]*4+[.024]*9+[.019]*4+[.006],5,26),mix(ch,'#a8743e',r.random()*.7),j,.5)
    for i in range(6): a = -.95+.38*i; c.add(tube([(.03*sin(a),-.02,1.212),(.095*sin(a),-.115*cos(a),1.178),(.125*sin(a),-.142*cos(a)+.0,1.118)],[.014,.026,.012],6,7),mix(ch,'#a8743e',.2*(i%3)),'head',.5)
    for s in (1,-1): c.add(sph(.075,.026,.046,10,7).rot('y',s*-22).at(s*.078,.03,1.232),'#ffffff','head',.8,team=True); j = c.jiggle(f'nd{s}','head',(s*.03,.09,1.20),(s*.04,.06,-.14),60,5,45); loque(c,[(s*.02,.08,1.22),(s*.05,.15,1.14),(s*.07,.18,1.04),(s*.09,.18,.95)],.040,'#ffffff',j,7,.5,.010,s+4,team=True)
    c.add(sph(.030,.026,.030,9,7).at(0,.02,1.225),'#ffffff','head',.8,team=True)
    # ciseaux de couturière
    g_ = .022; c.hand('R',po,.72,g_,rough=.22); longs_doigts(c,'L',po,.060,.0088,4,None,.72,1.2,.5); f = c.held('R',g_,.72); c.meta['gripR'] = (g_,.72); l1 = c.bone('lame1','handR',f.pt((0,0,.18))); l2 = c.bone('lame2','handR',f.pt((0,0,.18)))
    for i,(lb,s) in enumerate(((l1,1),(l2,-1))): c.add(f(extr([(s*-.012,.12),(s*.020,.16),(s*.026,.36),(s*.0,.60),(s*-.012,.40)],.010,.003).at(0,i*.012-.006,0)),'#c2ccd6',lb,.12,.85); c.add(f(tube([(0,0,.15),(s*.018,0,.08),(s*.030,0,.03)],.012,7,6)),'#a88a3a',lb,.3,.85); c.add(f(torus(.036,.011,14,6).rot('x',90).at(s*.040,0,-.030)),'#a88a3a',lb,.3,.85)
    c.add(f(cyl(.016,.034,.003,9).rot('x',90).at(0,0,.18)),'#a88a3a','handR',.3,.85); c.meta['muzzle'] = ['handR',*map(float,f.pt((0,0,.5)))]
    ci = lambda a: {'lame1':(0,a,0),'lame2':(0,-a,0)}; tic = lambda u,n=8: math.floor(u*n)/n+(1/n)*min(1,((u*n)%1)*2.6)   # gestes saccadés d'automate
    c.arme(); anims(c,dict(hR=(-.24,-.22,-.10),hL=(.24,-.10,-.24),sw=(66,-10,6),chest=(2,0,0),head=(0,9,0)),walk=.60,stride=.32,lean=3,swing=(.07,.05),bob=.02,sway=.6,idle_f=lambda u,p:{**ci(9+9*sin(4*pi*u)),'head':(3*sin(2*pi*u),10+8*sin(2*pi*tic(u,4)),22*sin(2*pi*tic(u,4)))})
    w0 = c.walkf; c.bake('walk',.60,lambda u:{**w0(u),**ci(10+10*sin(4*pi*u)),'head':(0,10,14*sin(2*pi*tic(u,4)))},True,stride=.32/(.56*.60))
    ow(c,.72,.44,hi=(-.24,.06,.20),lo=(-.03,-.36,-.02),cock=(-40,0,0),rel=(40,0,0),extra=dict(lame1=[(0,(0,9,0)),(.32,(0,26,0)),(.46,(0,0,0)),(1,(0,9,0))],lame2=[(0,(0,-9,0)),(.32,(0,-26,0)),(.46,(0,0,0)),(1,(0,-9,0))]))
    c.bake('special',1.2,blend(c.pose0,keys({'root':[(0,(-86,0,5)),(.18,(-86,0,5)),(.62,(-8,0,0)),(.72,(3,0,0)),(1,(0,0,0))],'rootp':[(0,(0,.15,.02)),(.62,(0,.02,0)),(1,(0,0,0))],'head':[(0,(-4,12,60)),(.25,(-10,-20,-58)),(.5,(10,30,40)),(.72,(0,-20,-30)),(1,(0,9,0))],'chest':[(0,(0,0,0)),(.4,(34,0,0)),(.75,(6,0,0)),(1,(2,0,0))],'hL':[(0,(.36,0,-.05)),(.4,(.30,-.10,.25)),(1,c.pose0['hL'])]}))); return c

@perso
def croque():
    """Le Croque-Mitaine : une gueule avec des bras"""
    c = Char('croque'); fo = '#4a3c56'; ve = '#7a5e72'; no = '#0e080c'; sg_ = '#7a1420'; co = c.bone('corps','root',(0,.14,.58)); bu = c.bone('buste',co,(0,.12,.86)); ma = c.bone('machoire',co,(0,.06,.70)); la = c.jiggle('langue',ma,(0,-.22,.58),(0,-.26,-.05),70,6,34)
    k = Chair((-.62,-.72,.10),(.62,.66,1.50),.030,.06); k.ell((0,.10,.92),(.42,.36,.42),bu,fo).ell((0,.02,1.18),(.27,.25,.21),bu,fo).ell((.34,.04,1.02),(.17,.19,.20),bu,fo,sym=True).ell((0,.12,.52),(.40,.36,.28),co,fo).ell((.20,.20,.40),(.17,.20,.20),co,fo,sym=True).ell((0,.36,.96),(.28,.16,.32),bu,mix(fo,no,.35))
    k.fil([(-.36,-.12,.84),(-.22,-.33,.905),(0,-.39,.925),(.22,-.33,.905),(.36,-.12,.84)],[.050,.060,.062,.060,.050],[bu]*4,ve,.03).fil([(-.36,-.10,.60),(-.23,-.36,.44),(0,-.44,.40),(.23,-.36,.44),(.36,-.10,.60)],[.055,.066,.070,.066,.055],[ma]*4,ve,.035).ell((0,-.22,.42),(.27,.20,.13),ma,ve,.05)
    k.ell((0,-.30,.665),(.315,.40,.165),bu,'#3a0a12',.02,creux=True); k.cap((.05,-.215,1.20),(.17,-.165,1.225),.036,.028,bu,fo,.03,True); k.ell((.095,-.245,1.155),(.040,.045,.032),bu,no,.014,sym=True,creux=True)
    k.grain(.012,8); g = k.pose(c,5200,.05,('#2a2032',3.5,.5),teinte=.05); c.skin = g; c.meta['skin'] = fo; braise(c,.095,-.222,1.152,.024,'#ffe04a',bu); braise(c,.0,-.258,1.245,.013,'#ffe04a',bu,False)
    c.add(tube([(0,.04,.56),(0,-.18,.56),(0,-.36,.55),(.03,-.52,.50),(.05,-.60,.42)],[.12,.135,.125,.10,.05],12,14,flat=.45),'#a8323e',lambda p:(lambda f:[(ma,1-f),(la,f)])(min(1,max(0,(-.12-p[1])/.16))),.25); c.add(tube([(0,-.0,.605),(0,-.30,.600),(.03,-.50,.545)],[.012,.016,.006],5,8),'#6a1420',la,.3)
    dents(c,[(-.31,-.14,.82),(-.21,-.32,.865),(0,-.405,.88),(.21,-.32,.865),(.31,-.14,.82)],13,.135,.030,(0,-.10,-1),bu,'#e6d8ac',3); dents(c,[(-.30,-.14,.60),(-.21,-.36,.485),(0,-.45,.45),(.21,-.36,.485),(.30,-.14,.60)],12,.120,.029,(0,-.06,1),ma,'#e6d8ac',9); dents(c,[(-.22,-.18,.80),(0,-.26,.83),(.22,-.18,.80)],8,.075,.020,(0,-.05,-1),bu,'#c9b98a',12)
    poils(c,g,150,.17,.034,fo,lambda x,y,z:y>-.10 or z>1.28,(0,.45,-.85),'#2c2236',.62,3); poils(c,g,36,.12,.028,ve,lambda x,y,z:y<-.10 and (z>1.0 or z<.34) and not (abs(abs(x)-.095)<.08 and 1.08<z<1.22),(0,-.1,-1),'#3a2c44',.6,8)
    for s in (1,-1): e = c.jiggle(f'ore{s}',bu,(s*.22,.02,1.32),(s*.12,.02,.06),110,8,25); c.add(tube([(s*.20,.02,1.29),(s*.32,.01,1.36),(s*.42,.03,1.35)],[.050,.060,.006],8,7,flat=.4),ve,e,.95)
    # bonnet de nuit, écharpe, chapelet de souliers
    b1 = c.jiggle('bon1',bu,(.02,.08,1.50),(.10,.14,-.02),45,5,45); b2 = c.jiggle('bon2',b1,(.14,.24,1.48),(.10,.10,-.16),38,4,55); wb = lambda p:(lambda a,b_:[(bu,1-a),(b1,a*(1-b_)),(b2,a*b_)])(min(1,max(0,(p[2]-1.42)/.08)) if p[1]<.18 else 1,min(1,max(0,(p[1]-.20)/.08)))
    ax = spl([(0,.04,1.32),(0,.05,1.42),(.04,.12,1.51),(.13,.24,1.49),(.22,.33,1.36),(.27,.38,1.20)],33); ry_ = np.interp(np.linspace(0,1,33),np.linspace(0,1,6),[.205,.180,.135,.095,.062,.024]); c.add(tube([tuple(p) for p in ax],list(ry_),16,33),'#9c9484',wb,.95,colf=lambda x,y,z:mix('#a89f8c','#5a5048',.5+.5*sin(x*37+z*29)*sin(y*31)))
    [c.add(tube([tuple(p) for p in ax[i:i+4]],[float(q_)+.007 for q_ in ry_[i:i+4]],16,4,cap='flat'),'#ffffff',wb,.95,team=True) for i in range(2,30,6)]
    c.add(torus(.208,.030,24,6).sc(1,.98,1).at(0,.035,1.318),'#ffffff',bu,.95,team=True); [c.add(tube([(.272,.382,1.21),(.272+.03*cos(t_),.385+.03*sin(t_),1.13),(.272+.045*cos(t_),.385+.04*sin(t_),1.05)],[.012,.010,.003],4,4),'#6a6052',b2,.95) for t_ in np.linspace(0,2*pi,8)[:-1]]
    co_ = [(.40*sin(a),.10+.40*cos(a),.66+.02*sin(3*a)) for a in np.linspace(-1.9,1.9,20)]; c.add(tube(co_,.014,5,30),'#8a6a42',co,.9)
    for i,a in enumerate((-1.55,-.95,-.35,.30,.90,1.5)): x,y = .42*sin(a),.10+.42*cos(a); j = c.jiggle(f'sou{i}',co,(x,y,.66),(0,.02,-.14),55,4,50); k2 = ['#7a4a2a','#3a3a4a','#8a2a2a','#5a5a3a','#2a2a30','#6a4a5a'][i]; q_ = lambda g_:g_.rot('z',-math.degrees(a)+90*(i%2)).at(x,y,.50); c.add(tube([(x,y,.655),(x,y,.57)],.006,4,3),'#8a6a42',j); c.add(q_(loft([(0,.034,.072,0,-.015),(.03,.034,.070,0,-.012),(.055,.028,.045,0,.012),(.085,.026,.030,0,.022)],12,2)),k2,j,.6)
    c.add(loft([(.955,.455,.390,0,.10),(.985,.475,.410,0,.10),(1.045,.470,.405,0,.10),(1.075,.44,.375,0,.10)],34,2).rot('x',0).fn(lambda x,y,z:(x,y,z+.10*max(0,(y+.1))-.02)),'#ffffff',bu,.95,team=True) if False else None
    for id,par,hip,but,L,r,pole in (('AvL',bu,(.40,-.0,1.06),(.62,-.34,.14),1.28,(.15,.125,.100,.105,.098,.085),(.9,.8,.2)),('AvR',bu,(-.40,-.0,1.06),(-.62,-.34,.14),1.28,(.15,.125,.100,.105,.098,.085),(-.9,.8,.2)),('ArL',co,(.21,.20,.40),(.26,.20,.13),.42,(.16,.14,.115,.10),(.4,-1,0)),('ArR',co,(-.21,.20,.40),(-.26,.20,.13),.42,(.16,.14,.115,.10),(-.4,-1,0))):
        f,t = patte(c,id,par,hip,but,L,r,fo,pole,seg=12,colf=lambda x,y,z:mix(fo,'#2a2032',.4+.35*sin(z*17+x*9))); s = 1 if id[-1]=='L' else -1; gp = c.parts[-1][0]; poils(c,gp,26 if id[1]=='v' else 10,.13,.028,fo,None,(0,.2,-1),'#2c2236',.7,4+s)
        if id[1] == 'v':
            c.add(f(sph(.105,.120,.085,13,9).at(0,-.02,-.05)),ve,t,.9)
            for i in range(4): x = -.075+.05*i; c.add(f(tube([(x,-.09,-.03),(x*1.25,-.165,-.055),(x*1.3,-.155,-.115)],[.034,.032,.026],8,7)),ve,t,.9); griffe(c,f(G(np.array([[x*1.3,-.16,-.112]]),[])).V[0],(0,-.8,-.25),.085,.017,t,'#d8c89a')
            c.add(f(tube([(s*-.085,-.02,-.02),(s*-.135,-.08,-.06),(s*-.12,-.13,-.11)],[.034,.030,.022],8,6)),ve,t,.9)
        else: c.add(f(sph(.115,.165,.070,13,8).at(0,-.05,-.065)),ve,t,.9); [griffe(c,f(G(np.array([[x,-.195,-.085]]),[])).V[0],(0,-1,-.1),.06,.018,t,'#d8c89a') for x in (-.06,0,.06)]
    c.meta['muzzle'] = ['corps',0,-.50,.62]; G_ = lambda u,st,li: gait(u,IDS,st,li,.55,DIAG)
    cuit(c,'idle',2.4,lambda u:{'corps_p':(0,0,.018*sin(2*pi*u)),'buste':(2.5*sin(2*pi*u),0,3*sin(2*pi*u+.5)),'machoire':(-3+5*sin(2*pi*u),0,0),'langue':(6*sin(4*pi*u),0,14*sin(2*pi*u))},True)
    cuit(c,'walk',.95,lambda u:{**G_(u,.62,.17),'corps_p':(0,0,.035*sin(4*pi*u)),'corps':(5,5*sin(2*pi*u),6*cos(2*pi*u)),'buste':(3*sin(4*pi*u),0,-8*cos(2*pi*u)),'machoire':(3+6*sin(4*pi*u),0,0)},True,stride=.62/(.55*.95))
    cuit(c,'attack',1.15,keys(dict(corps=[(0,(0,0,0)),(.30,(-20,0,0)),(.46,(20,0,0)),(.62,(12,0,0)),(1,(0,0,0))],corps_p=[(0,(0,0,0)),(.30,(0,.16,.10)),(.46,(0,-.34,.02)),(.62,(0,-.22,-.02)),(1,(0,0,0))],buste=[(0,(0,0,0)),(.30,(-16,0,0)),(.46,(12,0,0)),(1,(0,0,0))],machoire=[(0,(0,0,0)),(.30,(34,0,0)),(.43,(36,0,0)),(.50,(-13,0,0)),(.58,(4,0,0)),(.66,(-12,0,0)),(.75,(2,0,0)),(.82,(-10,0,0)),(1,(0,0,0))],f_AvL=[(0,(0,0,0,0)),(.30,(.05,-.10,.62,-30)),(.46,(-.18,-.34,.18,0)),(.60,(-.10,-.10,0,0)),(1,(0,0,0,0))],f_AvR=[(0,(0,0,0,0)),(.30,(-.05,-.10,.62,-30)),(.46,(.18,-.34,.18,0)),(.60,(.10,-.10,0,0)),(1,(0,0,0,0))])),hit=.47)
    cuit(c,'dead',1.1,keys({'corps':[(0,(0,0,0)),(.2,(-14,0,0)),(.6,(-74,0,10)),(.72,(-68,0,10)),(1,(-76,0,10))],'corps_p':[(0,(0,0,0)),(.2,(0,.04,.10)),(.6,(0,.10,-.16)),(1,(0,.10,-.18))],'machoire':[(0,(0,0,0)),(.3,(30,0,0)),(1,(20,0,0))],'f_AvL':[(0,(0,0,0,0)),(.3,(.1,-.1,.7,0)),(.7,(.25,.30,.02,0)),(1,(.25,.30,0,0))],'f_AvR':[(0,(0,0,0,0)),(.3,(-.1,-.1,.7,0)),(.75,(-.25,.30,.02,0)),(1,(-.25,.30,0,0))],'f_ArL':[(0,(0,0,0,0)),(.6,(.05,-.22,.16,-50)),(1,(.05,-.22,.12,-50))],'f_ArR':[(0,(0,0,0,0)),(.6,(-.05,-.22,.16,-50)),(1,(-.05,-.22,.12,-50))]}))
    cuit(c,'win',1.2,lambda u:{'corps':(-16,6*sin(2*pi*u),0),'corps_p':(0,.05,.06+.05*abs(sin(2*pi*u))),'machoire':(20+16*sin(4*pi*u),0,0),'f_AvL':(-.05,-.05,.78+.16*sin(4*pi*u),-30),'f_AvR':(.05,-.05,.78-.16*sin(4*pi*u),-30)},True); return c

@perso
def veilleur():
    """Les Veilleurs : des yeux qui volent"""
    c = Char('veilleur'); ch = '#8a4450'; so = '#4a1e2c'; b = c.bone('oeil','root',(0,0,.50)); O = (0,-.02,.50); R_ = .225
    c.add(sph(R_,seg=26,ring=18).at(*O),'#e6dcc4',b,.12,colf=lambda x,y,z:mix('#e8dfc8','#b8564e',max(0,min(1,(y+.10)*4.5)))); r = np.random.default_rng(7)
    c.add(sph(R_*1.012,seg=24,ring=5,a1=33).rot('x',90).at(*O),'#ffffff',b,.1,emit=.55,team=True); c.add(sph(R_*1.020,seg=24,ring=2,a1=35.5).rot('x',90).at(O[0],O[1]+.004,O[2]),'#1a1016',b,.2); pu = c.bone('pupille',b,(0,-.25,.50)); c.add(sph(R_*1.034,seg=16,ring=3,a1=17).sc(.42,1.35,1).rot('x',90).at(*O),'#0a0608',pu,.1); c.add(sph(.020,seg=7,ring=5).at(.060,-.232,.575),'#ffffff',b,.1,emit=1)
    for i in range(16):   # veines
        a = 2*pi*i/16+r.uniform(-.15,.15); th = np.linspace(rad(78),rad(41),7); w = np.cumsum(r.normal(size=7))*.07; P = [(O[0]+R_*1.004*sin(t)*cos(a+q_),O[1]-R_*1.004*cos(t),O[2]+R_*1.004*sin(t)*sin(a+q_)) for t,q_ in zip(th,w)]; c.add(tube(P,[.0065,.006,.005,.0045,.0035,.0025,.001],4,9),'#a8242a',b,.3)
    k = Chair((-.34,-.16,.16),(.34,.62,.84),.019,.035); k.ell((0,.06,.50),(.236,.200,.236),b,ch); k.ell((0,-.06,.50),(.232,.300,.232),b,so,.01,creux=True) if False else None; k.fil([(0,.16,.50),(0,.28,.49),(0,.40,.45)],[.115,.070,.045],[b,b],ch); [k.fil([(.15*cos(a),.02,.50+.15*sin(a)),(.10*cos(a+.4),.17,.50+.10*sin(a+.4)),(.03*cos(a+.7),.30,.48+.03*sin(a+.7))],[.034,.030,.020],[b,b],so,.018) for a in np.linspace(0,2*pi,8)[:-1]]
    k.grain(.006,16); g = k.pose(c,1500,.03,(so,9,.6),.35)
    # paupières de viande, cils
    ph = c.bone('pauH',b,O); pb = c.bone('pauB',b,O); c.add(sph(R_*1.085,seg=24,ring=8,a1=78).at(*O),ch,ph,.45,colf=lambda x,y,z:mix(ch,so,.5+.5*sin(x*40+y*22))); c.add(sph(R_*1.075,seg=24,ring=7,a1=62).rot('x',180).at(*O),ch,pb,.45,colf=lambda x,y,z:mix(ch,so,.5+.5*sin(x*37+y*25)))
    for i in range(9): a = rad(-66+16.5*i); d = v3(sin(a),-cos(a),0)*.2+v3(0,0,.045); p = v3(*O)+nrm(d)*R_*1.08; c.add(tube([p,p+nrm(d)*.05+v3(0,0,.035),p+nrm(d)*.085+v3(0,0,.095)],[.010,.008,.001],5,5),'#1c1016',ph,.4)
    # nerfs qui traînent
    for i,(x,z,l) in enumerate(((0,-.02,.52),(.07,.03,.40),(-.07,.02,.44),(.04,-.07,.34),(-.045,-.07,.36))): j1 = c.jiggle(f'n1{i}',b,(x*.6,.36,.45+z*.5),(x*.5,.20,-.06),40,4,45); j2 = c.jiggle(f'n2{i}',j1,(x*1.1,.36+l*.45,.42+z),(x*.4,.18,-.10),32,3.5,55); Y = .36+l*.45; c.add(tube([(x*.5,.33,.455+z*.4),(x*.9,.36+l*.3,.43+z),(x*1.3,.36+l*.62,.39+z),(x*1.6,.36+l,.30+z)],[.024,.018,.013,.003],6,12),so if i%2 else '#a8323e',lambda p,j1=j1,j2=j2,Y=Y:(lambda f:[(j1,1-f),(j2,f)])(min(1,max(0,(p[1]-Y+.06)/.12))),.35)
    membranes(c,b,.17,.10,.58,.52,so,'#6a3040'); c.meta['muzzle'] = ['oeil',0,-.28,.50]; c.meta['fly'] = 1; W_ = bat_ailes(42); pa = lambda f: {'pauH':(16-62*f,0,0) if False else (-24+46*f,0,0),'pauB':(18-34*f,0,0)}; cl = lambda u,a=.3: max(0,1-abs(u-a)/.07)**.6
    fl = lambda t,sac=0: lambda u: W_(u,{'oeil':(t+3*sin(2*pi*u),0,0),'rootp':(0,0,-.04*sin(2*pi*u))})
    def vol(t,n,av=0.): f = fl(t); return lambda u:{**f((u*n)%1),**pa(cl(u,.55)),'oeil':(t+3*sin(2*pi*u*n),4*sin(2*pi*u),14*sin(2*pi*u) if not av else 0),'pupille':(0,0,0),'pupille_p':(.012*sin(6*pi*u)*(not av),0,0)}
    c.bake('idle',1.6,vol(-2,4),True); c.bake('walk',.8,vol(16,2,1),True,stride=1); f0 = fl(-2); K_ = keys(dict(oeil=[(0,(-2,0,0)),(.34,(-16,0,0)),(.46,(12,0,0)),(1,(-2,0,0))],rootp=[(0,(0,0,0)),(.34,(0,.10,.05)),(.46,(0,.18,.0)),(1,(0,0,0))],pauH=[(0,(-24,0,0)),(.20,(6,0,0)),(.36,(-40,0,0)),(.6,(-40,0,0)),(1,(-24,0,0))],pauB=[(0,(18,0,0)),(.20,(0,0,0)),(.36,(30,0,0)),(.6,(30,0,0)),(1,(18,0,0))]))
    c.bake('attack',.9,lambda u:{**f0((u*2)%1),**K_(u)},hit=.42); c.bake('dead',.8,lambda u:{**f0(.25*u),'root':(-70*min(1,u*1.3),40*u,260*u),'rootp':(0,0,.2*(1-u)**2-.2-.2*u*u),**pa(min(1,u*3))}); c.bake('win',1.0,lambda u:{**f0((u*3)%1),**pa(.55),'root':(0,0,360*u),'oeil':(-10,14*sin(2*pi*u),0)},True); return c

@perso
def cercueil():
    """Le Cercueil Volant : ses rameurs n'ont plus que les os"""
    c = Char('cercueil'); bo = '#5c4030'; fo_ = '#2e2024'; or_ = '#a8843e'; b = c.bone('caisse','root',(0,0,.62)); hx = [(-.20,-.98),(.20,-.98),(.42,.42),(.27,1.0),(-.27,1.0),(-.42,.42)]; k = lambda q_,s=1.: [(x*s,(y-.06)*(s if s<1 else 1+(s-1)*.6)+.06) for x,y in q_]
    pl = lambda poly,z0,h,b_=.012: extr(poly,h,b_).rot('x',-90).fn(lambda x,y,z:(x,-y,z)).at(0,0,z0)
    def dalle(poly,z0,h): n = len(poly); V = [(x,y,z0) for x,y in poly]+[(x,y,z0+h) for x,y in poly]; return G(V,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
    veine = lambda x,y,z: mix(bo,'#3a2620',.5+.5*sin(x*34+2*sin(y*5))*sin(y*3+x*9))
    def cote(sc_,z0,z1,ep,col,os,**kk):
        A = k(hx,sc_); I = k(hx,sc_-ep); n = 6
        for i in range(n): j = (i+1)%n; m = 9; L = [np.array([v3(*A[i],z)+(v3(*A[j],z)-v3(*A[i],z))*t for t in np.linspace(0,1,m)]) for z in (z0,z1)]; Q2 = [np.array([v3(*I[i],z)+(v3(*I[j],z)-v3(*I[i],z))*t for t in np.linspace(0,1,m)]) for z in (z1,z0)]; g = grid([L[0],L[1],Q2[0],Q2[1]],False,False); vo = v3(*(np.array(A[i])+A[j])/2,0)-v3(0,.06,0); f = g.F[0]; nn = np.cross(g.V[f[1]]-g.V[f[0]],g.V[f[2]]-g.V[f[0]]); g.F = [x[::-1] for x in g.F] if nn@vo < 0 else g.F; c.add(g,col,os,.8,**kk)
    c.add(dalle(k(hx),.40,.05),fo_,b,.9); cote(1.,.42,.80,.09,bo,b,colf=veine); cote(1.045,.42,.48,.06,or_,b,metal=.8); cote(1.045,.755,.815,.06,or_,b,metal=.8); c.add(dalle(k(hx,.90),.60,.03),'#ffffff',b,.95,team=True)
    for x,y in hx: c.add(cyl(.040,.42,.012,8).at(x*1.02,y*1.01,.61),or_,b,.35,.8)
    # couvercle articulé, plaque et drap à la couleur de l'équipe
    cv = c.bone('couvercle',b,(.40,.42,.81)); c.add(dalle(k(hx,1.06),.815,.045),bo,cv,.8,colf=veine); c.add(dalle(k(hx,.86),.86,.05),mix(bo,fo_,.35),cv,.8,colf=veine); c.add(dalle([(-.115,-.98),(.115,-.98),(.115,1.02),(-.115,1.02)],.908,.014),'#ffffff',cv,.95,team=True); c.add(sph(.11,.13,.05,14,8).at(0,.40,.925),or_,cv,.3,.85); [c.add(sph(.028,.030,.02,8,6).at(s*.04,.375,.970),'#140c10',cv) for s in (1,-1)]; [c.add(sph(.016,seg=7,ring=5).at(x*.92,y*.94,.875),or_,cv,.3,.85) for x,y in hx+[(.31,-.28),(-.31,-.28)]]
    j = c.jiggle('drap',cv,(0,1.0,.90),(0,.30,-.16),36,4,45); j2 = c.jiggle('drap2',j,(0,1.30,.76),(0,.22,-.22),30,3.5,55); W = lambda p:(lambda a,b_:[(cv,1-a),(j,a*(1-b_)),(j2,a*b_)])(min(1,max(0,(p[1]-.98)/.08)),min(1,max(0,(p[1]-1.24)/.14))); loque(c,[(0,.92,.918),(0,1.04,.90),(0,1.24,.80),(0,1.42,.66),(0,1.56,.48)],.150,'#ffffff',W,14,.55,.018,3,team=True)
    # occupant : crâne et main au bord
    cr = c.bone('crane',b,(-.05,-.50,.70)); mc = c.bone('mach',cr,(-.05,-.52,.70)); n0 = len(c.parts); gueule(c,(0,0,0),cr,mc,OS,.95,nez=0,creux=1.,bouche=.4,oeil='#8affc0',re=.017,tris=1200); [setattr(p[0],'V',p[0].rot('x',-14).at(-.05,-.56,.80).V) for p in c.parts[n0:]]; c.bones['mach'] = (cr,v3(-.05,-.55,.77))
    [c.add(tube([(-.33+.0*i,-.36+.038*i,.76),(-.375,-.37+.040*i,.835),(-.43,-.38+.044*i,.815),(-.445,-.38+.046*i,.755)],[.015,.014,.013,.009],6,8),OS,b) for i in range(4)]
    # rameurs : bras d'os qui battent l'air
    for i,y in enumerate((-.52,-.06,.40)):
        for S,s in S2:
            w_ = float(np.interp(y,[-.98,.42,1.0],[.20,.42,.27])); r1 = c.bone(f'rame{i}{S}',b,(s*w_,y,.62)); r2 = c.bone(f'coude{i}{S}',r1,(s*(w_+.30),y,.60)); c.add(cyl(.062,.03,.006,12).rot('y',90).at(s*(w_+.01),y,.62),fo_,b); c.add(tube([(s*w_,y,.62),(s*(w_+.05),y,.62),(s*(w_+.15),y,.61),(s*(w_+.26),y,.60),(s*(w_+.31),y,.60)],[.030,.024,.017,.022,.032],8,12),OS,r1); [c.add(tube([(s*(w_+.31),y+d*.014,.60),(s*(w_+.44),y+d*.026,.58),(s*(w_+.58),y+d*.012,.55)],[.017,.011,.016],6,8),OS,r2) for d in (-1,1)]
            c.add(sph(.036,.040,.018,9,6).at(s*(w_+.62),y,.545),OS,r2); [c.add(tube([(s*(w_+.63),y+d*.016,.545),(s*(w_+.71),y+d*.034,.53),(s*(w_+.77),y+d*.045,.49)],[.012,.010,.005],5,7),OS,r2) for d in (-1.5,-.5,.5,1.5)]
    # lanternes, chaînes
    for i,(x,y) in enumerate(((.17,-.98),(-.17,-.98))): j = c.jiggle(f'lan{i}',b,(x,y-.03,.46),(0,0,-.24),45,3,45); c.add(tube([(x,y-.03,.47),(x,y-.03,.36)],.007,5,3),'#3a3434',j); c.add(cyl(.050,.020,.004,8).at(x,y-.03,.355),'#3a3434',j,.4,.7); c.add(cyl(.036,.11,.004,8).at(x,y-.03,.290),'#9affb0',j,.1,emit=1); c.add(cyl(.050,.020,.004,8).at(x,y-.03,.230),'#3a3434',j,.4,.7); [c.add(tube([(x+.045*cos(a),y-.03+.045*sin(a),.35),(x+.045*cos(a),y-.03+.045*sin(a),.235)],.005,4,3),'#3a3434',j) for a in (0,1.57,3.14,4.71)]
    for i,(x,y) in enumerate(((.24,.90),(-.24,.90),(.36,.30))): j = c.jiggle(f'cha{i}',b,(x,y,.42),(0,.04,-.26),40,3,55); [c.add(torus(.026,.008,9,4).sc(1,1,1).rot('x' if q_%2 else 'y',90).at(x,y+.004*q_,.40-q_*.040),'#6a5a54',j,.4,.8) for q_ in range(8)]
    c.meta['muzzle'] = ['caisse',0,-.10,.34]; c.meta['fly'] = 1
    def ram(u,a=1.): return {k_:v for i in range(3) for S,s in S2 for k_,v in ((f'rame{i}{S}',(0,-s*a*(8+26*cos(2*pi*u-i*.5)),s*a*24*sin(2*pi*u-i*.5))),(f'coude{i}{S}',(0,s*a*(12+18*sin(2*pi*u-i*.5)),0)))}
    vo = lambda t,n: lambda u:{**ram(u*n),'caisse':(t+2*sin(2*pi*u),2.4*cos(2*pi*u),0),'caisse_p':(0,0,.045*sin(2*pi*u*n)),'couvercle':(0,14+6*sin(2*pi*u),0),'crane':(4*sin(2*pi*u),0,20*sin(2*pi*u)),'mach':(6+8*sin(8*pi*u),0,0)}
    c.bake('idle',2.4,vo(-2,2),True); c.bake('walk',1.6,vo(5,2),True,stride=1); f0 = vo(-2,1)
    c.bake('attack',1.1,lambda u:{**f0(u),**keys(dict(caisse=[(0,(-2,2.4,0)),(.28,(-13,0,0)),(.44,(9,0,0)),(1,(-2,2.4,0))],couvercle=[(0,(0,14,0)),(.28,(0,64,0)),(.44,(0,82,0)),(.60,(0,20,0)),(.68,(0,30,0)),(1,(0,14,0))],crane=[(0,(0,0,0)),(.40,(-22,0,0)),(1,(0,0,0))],mach=[(0,(6,0,0)),(.35,(28,0,0)),(.6,(0,0,0)),(1,(6,0,0))]))(u)},hit=.42)
    c.bake('dead',1.0,lambda u:{**ram(.25,1-u),'caisse':(30*u,20*u,60*u),'caisse_p':(0,0,-.5*u*u),'couvercle':(0,14+120*u,0),'mach':(26,0,0)}); c.bake('win',1.8,lambda u:{**vo(-10,2)(u),'caisse':(-10+4*sin(4*pi*u),10*sin(2*pi*u),0),'couvercle':(0,34+26*sin(4*pi*u),0)},True); return c

@perso
def puits():
    """Le Puits"""
    c = Char('puits'); b = 'root'; r = np.random.default_rng(3); P = ['#7d7a78','#6a686a','#8c8780','#5c5a60']
    for j in range(5):
        for i in range(13): a = 2*pi*(i+(j%2)*.5)/13+r.normal()*.012; R_ = .64+r.normal()*.010-.012*j*0; c.add(box(.315,.20,.155,.028,2).fn(lambda x,y,z:(x*(1+.0*z),y,z)).at(0,-R_,.085+j*.150).rot('z',math.degrees(a)),mix(P[r.integers(4)],'#3e4a3a',.45*r.random()*(j<2)),b,.95)
    c.add(cyl(.56,.70,.01,24).at(0,0,.35),'#1a1618',b); c.add(cyl(.545,.02,.004,30).at(0,0,.70),'#5af07a',b,.08,emit=.7,colf=lambda x,y,z:mix('#2ac85a','#c8ffb0',.5+.5*sin(12*math.hypot(x-.08,y+.05)-1)))
    for i in range(13): a = 2*pi*(i+.25)/13; c.add(box(.335,.27,.075,.022,2).at(0,-.645,.825).rot('z',math.degrees(a)),mix(P[i%4],'#9a948a',.4),b,.95)
    for s in (1,-1): c.add(box(.10,.12,1.35,.02).fn(lambda x,y,z:(x+.02*sin(z*3),y,z)).at(s*.68,.06,1.32),BOIS,b,.95); c.add(tube([(s*.68,.06,1.55),(s*.40,.06,1.92)],.032,6,4),BOIS,b,.95)
    c.add(tube([(-.80,.06,1.42),(.80,.06,1.42)],.062,10,6),'#7a5638',b,.95); c.add(tube([(.80,.06,1.42),(.90,.06,1.42),(.90,-.14,1.42),(1.00,-.14,1.42)],.022,7,6),'#5a4a44',b,.4,.7); [c.add(torus(.068,.017,12,5).rot('y',90).at(-.12+i*.034,.06,1.42),'#a08a5c',b,.95) for i in range(8)]
    se = c.jiggle('seau',b,(.02,-.01,1.36),(0,0,-.42),30,2,40); c.add(tube([(.02,-.01,1.40),(.02,-.01,1.10)],.012,5,4),'#a08a5c',se); c.add(lathe([(.001,0),(.095,0),(.125,.20),(.112,.20),(.085,.02),(.001,.02)],16).at(.02,-.01,.86),'#5a4030',se,.8); [c.add(torus(q_,.010,16,4).at(.02,-.01,z),'#6a5a54',se,.4,.8) for q_,z in ((.104,.91),(.121,1.02))]; c.add(tube([(.02-.12,-.01,1.05),(.02,-.01,1.14),(.02+.12,-.01,1.05)],.007,5,8),'#6a5a54',se,.4,.8)
    # toit de bardeaux de guingois, faîtage et fanion d'équipe
    for sy in (1,-1):
        for i in range(4):
            for n in range(9): x = -.86+.215*n+(.10 if i%2 else 0); c.add(box(.205,.26,.028,.006,1).rot('x',-sy*(43+r.normal()*2.5)).rot('z',r.normal()*2).at(x*.96,.06+sy*(.62-.150*i),1.80+.135*i),mix('#4a3a40',['#2c2430','#6a5250','#3a4438'][r.integers(3)],r.random()*.8),b,.95) if r.random() > .06 else None
    c.add(tube([(-.92,.06,2.335),(.90,.06,2.35)],.045,8,6),'#ffffff',b,.8,team=True); [c.add(tube([(s*.90,.06,2.35),(s*.98,.06,2.46),(s*.95,.06,2.56)],[.030,.024,.004],6,6),'#2c2430',b) for s in (1,-1)]
    for i,s in enumerate((1,-1)): j = c.jiggle(f'fan{i}',b,(s*.70,-.03,1.62),(s*.02,-.02,-.30),40,3,45); loque(c,[(s*.70,-.02,1.64),(s*.72,-.05,1.48),(s*.70,-.05,1.30),(s*.74,-.07,1.12)],.085,'#ffffff',j,8,.35,.014,i,team=True)
    # mains qui s'agrippent, cheveux qui remontent
    pe = '#7fa39a'
    for i,(a,l) in enumerate(((-24,1.),(22,.95),(150,1.),(196,.9),(95,.85))):
        mb = c.bone(f'main{i}',b,(.52*sin(rad(a)),-.52*cos(rad(a)),.84)); q_ = lambda g_: g_.rot('z',a).at(0,0,0); c.add(q_(tube([(0,-.44,.70),(0,-.50,.86),(0,-.56,.905)],[.040,.034,.038],8,6)),pe,mb,.4); c.add(q_(sph(.058,.062,.028,10,7).at(0,-.60,.900)),pe,mb,.4)
        for d in range(4): x = -.045+.030*d; c.add(q_(tube([(x,-.63,.900),(x*1.3,-.72,.905),(x*1.45,-.795,.870),(x*1.5,-.805,.79)],[.016,.0145,.014,.009],6,9)),pe,mb,.4); c.add(q_(tube([(x*1.5,-.806,.80),(x*1.5,-.816,.755)],[.009,.002],5,3)),'#2a3a34',mb)
    [c.add(tube([(.50*sin(a),-.50*cos(a),.78),(.60*sin(a),-.60*cos(a),.885),(.80*sin(a),-.80*cos(a),.84),(.82*sin(a+.05),-.82*cos(a+.05),.55-.15*r.random())],[.020,.022,.020,.003],5,10,flat=.5),'#16201e',b,.35) for a in np.r_[np.linspace(.85,1.35,5),np.linspace(3.9,4.4,5)]]
    [c.add(tube([(.75*sin(a),-.75*cos(a),.80),(.765*sin(a),-.765*cos(a),.62),(.77*sin(a),-.77*cos(a),.50-.2*r.random())],[.022,.018,.004],6,5),'#4af07a',b,.1,emit=.35) for a in r.uniform(0,2*pi,9)]; [c.add(sph(.05+.04*r.random(),seg=8,ring=5).sc(1.4,1,.5).at(.86*sin(a),-.86*cos(a),.02),mix('#4a5a3a','#6a686a',r.random()),b,.95) for a in r.uniform(0,2*pi,16)]
    c.meta['muzzle'] = ['root',0,-.8,.9]; still(c,lambda u:{'seau':(6*sin(2*pi*u),4*sin(2*pi*u+1),20*sin(2*pi*u)),**{f'main{i}':(4*sin(2*pi*u*2+i*1.3),0,3*sin(2*pi*u+i)) for i in range(5)},**{f'main{i}_p':(0,0,.02*max(0,sin(2*pi*u+i*1.25))) for i in range(5)}},3.0); return c

@perso
def boite():
    """La Boîte à Musique : sa ballerine n'a plus que les os"""
    c = Char('boite'); b = 'root'; la = '#4a2434'; or_ = '#b08a3e'; c.add(box(1.36,1.16,.66,.05,2).at(0,0,.45),la,b,.3,colf=lambda x,y,z:mix(la,'#7a3a4a',.5+.5*sin(x*21+3*sin(z*9)))); [c.add(box(1.44,1.24,.075,.025).at(0,0,z),or_,b,.3,.8) for z in (.115,.785)]; [c.add(cyl(.060,.72,.012,10).at(x,y,.45),or_,b,.3,.8) for x in (-.68,.68) for y in (-.58,.58)]
    for x in (-.62,.62):
        for y in (-.52,.52): c.add(tube([(x,y,.10),(x*1.06,y*1.06,.05),(x*1.13,y*1.13,.02)],[.07,.055,.035],9,6),or_,b,.3,.8)
    c.add(box(.70,.05,.36,.02).at(0,-.585,.45),'#1a1014',b,.5); cy = c.bone('cylindre',b,(0,-.56,.45)); c.add(cyl(.125,.60,.01,20).rot('y',90).at(0,-.56,.45),'#c8a04a',cy,.25,.85); r = np.random.default_rng(3); [c.add(sph(.012,seg=5,ring=4).at(x,-.56-.128*cos(a),.45+.128*sin(a)),'#fff0c0',cy,.2,.6) for x,a in zip(r.uniform(-.28,.28,46),r.uniform(0,2*pi,46))]; [c.add(box(.034,.05,.012,.002,1).at(-.28+.040*i,-.655,.325),'#d0d6dc',b,.2,.9) for i in range(15)]
    for s in (1,-1): c.add(extr([(0,.14),(.12,0),(0,-.14),(-.12,0)],.02,.006).rot('z',90).at(s*.685,0,.45),'#ffffff',b,.5,team=True)
    c.add(extr([(0,.16),(.20,0),(0,-.16),(-.20,0)],.02,.006).at(0,.585,.45),'#ffffff',b,.5,team=True); c.add(box(1.20,1.0,.02,.004).at(0,0,.825),'#ffffff',b,.95,team=True)
    # couvercle ouvert, miroir fêlé
    q_ = lambda g_: g_.rot('x',-14).at(0,.60,.80); c.add(q_(box(1.40,.10,1.10,.035).at(0,.03,.56)),la,b,.3); c.add(q_(box(1.10,.02,.82,.01).at(0,-.030,.56)),'#9ab8c0',b,.05,.6,colf=lambda x,y,z:mix('#5a7a88','#cfe4e8',.5+.5*sin((x+z)*6))); [c.add(q_(box(*w_,.02).at(*p)),or_,b,.3,.8) for w_,p in (((1.22,.05,.06),(0,-.03,.99)),((1.22,.05,.06),(0,-.03,.13)),((.06,.05,.90),(.58,-.03,.56)),((.06,.05,.90),(-.58,-.03,.56)))]
    for P_ in ([(.05,.60),(.20,.74),(.30,.94)],[(.05,.60),(-.16,.70),(-.40,.72)],[(.05,.60),(-.02,.38),(.10,.18)],[(.05,.60),(.28,.50),(.52,.52)],[(.20,.74),(.40,.72)]): c.add(q_(tube([(x,-.043,z) for x,z in P_],[.006,.007,.003][:len(P_)] if len(P_)>2 else [.006,.003],4,6)),'#1a1a22',b)
    c.add(q_(tube([(-.30,-.02,1.08),(0,-.02,1.24),(.30,-.02,1.08)],[.05,.075,.05],8,9,flat=.6)),'#ffffff',b,.6,team=True); cl = c.bone('cle',b,(.74,.18,.50)); c.add(tube([(.68,.18,.50),(.86,.18,.50)],.026,8,3),or_,cl,.3,.8); [c.add(torus(.075,.022,14,6).sc(1,1,1).rot('y',90).at(.87,.18+s*.075,.50),or_,cl,.3,.8) for s in (1,-1)]
    [c.add(q_(box(*w_,.012).at(*p)),or_,b,.3,.8) for w_,p in (((1.18,.03,.05),(0,.09,.98)),((1.18,.03,.05),(0,.09,.14)),((.05,.03,.88),(.565,.09,.56)),((.05,.03,.88),(-.565,.09,.56)))]; c.add(q_(sph(.20,.045,.19,16,10).at(0,.085,.62)),'#ffffff',b,.5,team=True); c.add(q_(sph(.125,.04,.085,14,8).at(0,.085,.43)),'#ffffff',b,.5,team=True); [c.add(q_(sph(.058,.03,.062,11,8).at(s*.080,.118,.60)),'#14080e',b) for s in (1,-1)]; c.add(q_(extr([(0,.04),(.026,-.028),(-.026,-.028)],.02,.004).at(0,.130,.51)),'#14080e',b); [c.add(q_(box(.012,.02,.075,.003).at(x,.122,.405)),'#14080e',b) for x in (-.06,-.03,0,.03,.06)]
    # la ballerine
    da = c.bone('danse',b,(0,-.02,.83)); c.add(cyl(.20,.05,.012,24).at(0,-.02,.855),or_,da,.3,.8); o = lambda g_: g_.at(0,-.02,.88); lg = lambda pts,q_=.017: c.add(o(tube(pts,[q_*1.5,q_,q_*.8,q_*1.3,q_*.8,q_*1.2][:max(len(pts),2)] if len(pts)<=6 else q_,7,14)),OS,da)
    lg([(0,0,.0),(0,.0,.12),(0,-.005,.26),(.0,-.012,.30),(.0,.0,.42),(0,.0,.54)]); c.add(o(tube([(0,.01,.10),(0,.0,.05),(0,-.02,-.01)],[.024,.030,.012],7,5)),'#ffffff',da,.5,team=True); lg([(0,.02,.54),(0,.16,.58),(.0,.28,.61),(0,.31,.615),(0,.44,.68),(0,.56,.74)]); c.add(o(tube([(0,.54,.735),(0,.60,.755),(0,.68,.785)],[.022,.028,.008],7,5)),'#ffffff',da,.5,team=True)
    [c.add(o(sph(.018,.022,.014,8,5).at(0,.02-.0*i,.60+.032*i)),OS,da) for i in range(8)]; [c.add(o(tube([(s*.01,.02,.74+.036*i),(s*(.062+.006*i),.0,.73+.036*i),(s*.040,-.050,.715+.036*i),(s*.006,-.058,.715+.036*i)],.0085,5,9)),OS,da) for i in range(4) for s in (1,-1)]; c.add(o(sph(.055,.045,.04,10,7).at(0,.01,.555)),OS,da)
    for i,(R_,z) in enumerate(((.34,.575),(.30,.605),(.25,.63))): n = 60; g = lathe([(.05,0),(R_*.6,.012),(R_,-.012),(R_*.98,-.022),(R_*.5,-.006),(.05,-.012)],44); a = np.arctan2(g.V[:,1],g.V[:,0]); f = np.hypot(g.V[:,0],g.V[:,1])/R_; g.V[:,2] += .034*f**2*np.sin(a*11+i)-.05*f**3; c.add(o(g.at(0,.01,z)),'#ffffff' if i==1 else '#d6c8b4',da,.95,team=(i==1))
    for s in (1,-1): lg([(s*.075,.0,.865),(s*.17,-.02,.94),(s*.225,-.035,1.02),(s*.225,-.035,1.05),(s*.16,-.045,1.17),(s*.06,-.05,1.25)],.0135); [c.add(o(tube([(s*.06,-.05,1.25),(s*(.035-.012*d),-.055-.012*d,1.285),(s*(.012-.010*d),-.06-.014*d,1.30)],[.008,.007,.003],5,5)),OS,da) for d in (-1,0,1)]
    c.add(o(tube([(0,.02,.86),(0,.015,.93)],.015,6,3)),OS,da); mc = c.bone('mach',da,(0,-.03,1.86)); n0 = len(c.parts); gueule(c,(0,0,0),da,mc,OS,.72,nez=0,creux=1.,bouche=.3,oeil='#ff8ac0',re=.017,tris=1100); [setattr(p[0],'V',p[0].at(0,-.03,1.895).V) for p in c.parts[n0:]]; c.add(sph(.040,seg=9,ring=7).at(0,.055,2.005),'#3a2a2a',da,.6); [c.add(sph(.022,seg=7,ring=5).at(.062*cos(a),.010+.05*sin(a),1.988),'#ffffff',da,.6,team=True) for a in np.linspace(0,2*pi,8)[:-1]]
    c.meta['muzzle'] = ['danse',0,0,1.6]; still(c,lambda u:{'danse':(3*sin(4*pi*u),3*cos(4*pi*u),-360*u),'cylindre':(720*u,0,0),'cle':(-360*u,0,0),'mach':(5+5*sin(8*pi*u),0,0)},4.0); return c
