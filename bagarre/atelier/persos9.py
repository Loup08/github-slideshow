from base import *
from persos5 import text, still
from math import sqrt
"""La force aérienne : cinq cartes volantes, un dirigeable, ses cornichons et la batterie de champagne"""
def membranes(c,par,x0,y0,z0,ech,dos,peau):
    """ailes de cuir en deux segments, doigts et bord festonné"""
    for _,s in S2:
        P=lambda x,y,z:(s*(x0+x*ech),y0+y*ech,z0+z*ech); a1=c.bone(f'aile{s}',par,P(0,0,0)); a2=c.bone(f'plume{s}',a1,P(.38,.05,.18)); wf=lambda p,s=s:(lambda f:[(a1,1-f),(a2,f)])(min(1,max(0,((abs(p[0])-x0)/ech-.30)/.18)))
        c.add(tube([P(0,0,0),P(.38,.05,.20),P(.92,.10,.24)],[.05*ech,.04*ech,.010],8,12),dos,wf,.8); T=[(.92,.10,.24),(.80,.10,-.12),(.48,.08,-.28),(.16,.05,-.26)]; [c.add(tube([P(.38,.05,.20),P(*t)],[.024*ech,.007],6),dos,wf,.8) for t in T[1:]]; c.add(cone(.02*ech,.09*ech,6).at(P(.38,.03,.26)),'#f2e6c8',wf,.4)
        A=[P(0,0,0),P(.38,.05,.20),P(.92,.10,.24)]; ed=spl([P(*T[0]),P(.80,.10,.04),P(*T[1]),P(.63,.09,-.13),P(*T[2]),P(.32,.07,-.18),P(*T[3])],q(18)); ld=spl(A[::-1],q(18)); g=grid([ld+(ed-ld)*t for t in np.linspace(0,1,q(5))],False,False)
        for dy,fl in ((.005,s>0),(-.005,s<0)): c.add(G(g.V+[0,dy,0],[f[::-1] if fl else f for f in g.F]),peau,wf,.8)
def plumes(c,b,x,z,col,bout,ech=1.,n=9,y=-.02):
    """ailes d'oiseau en deux segments, deux rangs de plumes"""
    for s in (1,-1):
        a1=c.bone(f'aile{s}',b,(s*x,y,z)); a2=c.bone(f'plume{s}',a1,(s*(x+.27*ech),y,z+.02)); wf=lambda p:(lambda f:[(a1,1-f),(a2,f)])(min(1,max(0,(abs(p[0])-x-.21*ech)/(.12*ech)))); X=lambda t:s*(x+t*ech)
        c.add(tube([(X(-.05),y,z-.01),(X(.13),y-.06*ech,z+.02),(X(.29),y-.03*ech,z+.03),(X(.51),y+.06*ech,z+.02),(X(.63),y+.14*ech,z+.01)],[.06*ech,.055*ech,.042*ech,.026*ech,.006],8,14),col,wf)
        for i in range(n): t=.03+i*.60/n; l=(.27+.05*sin(i*.5)+(.09 if i>n*.6 else 0))*ech; c.add(tube([(X(t),y-.03,z+.015),(X(t+.015+i*.006),y+.14*ech,z+.005),(X(t+.03+i*.016),y+l,z)],[.032*ech,.046*ech,.012],6,6,flat=.22),bout if i>n*.52 else mix(col,bout,.10*(i%2)),wf)
        for i in range(n-2): t=.03+i*.58/n; c.add(tube([(X(t),y-.03,z+.035),(X(t+.02),y+.08*ech,z+.03),(X(t+.03),y+.16*ech,z+.022)],[.03*ech,.042*ech,.012],6,5,flat=.25),mix(col,'#ffffff',.25),wf)
def bat_ailes(amp,plis=.75,dev=4):
    def f(u,p):
        a=2*pi*u
        for s in (1,-1): p[f'aile{s}']=(8*sin(a),-s*(amp*cos(a)+dev),s*10*sin(a)); p[f'plume{s}']=(0,-s*(amp*plis*cos(a-1.0)-8),-s*6)
        return p
    return f
def chute(c,fl,dur=.9):
    c.bake('dead',dur,lambda u:{**fl(.25*u),'root':(-60*min(1,u*1.3),30*u,320*u),'rootp':(0,0,.25*(1-u)**2-.25-.2*u*u),'blink':min(1,u*4)})

@perso
def chauvesouris():
    c=Char('chauvesouris'); po='#5a4a78'; cl='#8a72b0'; b=c.bone('corps','root',(0,0,.50)); st=c.meta['skin']=po
    c.add(sph(.27,.24,.27,20,14).at(0,0,.52),po,b,.95); c.add(sph(.20,.10,.20,14,9).at(0,-.165,.47),cl,b,.95); r=np.random.default_rng(4)
    for i in range(26): a=r.random()*2*pi; h=r.random()*1.7-.9; k=sqrt(max(0,1-h*h)); p=v3(.262*k*cos(a),.235*k*sin(a),.52+.262*h); (p[1]<-.12 and p[2]>.42) or c.add(tube([p,p*[1.13,1.13,1]+[0,.015,-.05]],[.035,.004],5,3),mix(po,cl,r.random()*.5),b,.95)
    c.eyes(.098,-.185,.60,.078,'#ffb020',mix(po,'#2a2040',.3),30,bone=b); brows(c,.10,-.235,.70,'#2a2040',.075,.026,20,bone=b)
    c.add(sph(.045,.035,.032,10,7).at(0,-.262,.545),'#e58fa8',b,.5); m=tube([(-.085,-.232,.475),(0,-.258,.445),(.085,-.232,.475)],[.012,.03,.012],8,9); c.add(m,'#4a1428',b,.4); [c.add(cone(.017,.062,7).rot('x',180).at(s*.04,-.268,.452),'#fffaf0',b,.3) for s in (1,-1)]
    for s in (1,-1): e=c.jiggle(f'ore{s}',b,(s*.15,-.02,.72),(s*.06,0,.18),130,8,28); c.add(tube([(s*.13,-.01,.69),(s*.20,0,.83),(s*.235,.01,1.0)],[.07,.085,.006],9,9,flat=.45),po,e,.9); c.add(tube([(s*.137,-.035,.72),(s*.198,-.04,.83),(s*.226,-.02,.95)],[.04,.05,.004],8,8,flat=.3),'#e58fa8',e,.7); c.add(torus(.028,.008,12,5).rot('x',90).at(s*.238,-.015,.86),'#e8b93a',e,.2,.95)
    # crête punk, collier à clous, blouson
    for i,(y,h) in enumerate(((-.10,.15),(-.04,.21),(.03,.24),(.10,.21),(.16,.14))): c.add(tube([(0,y,.74-.02*i*(i>2)),(0,y+.02,.80+h*.4),(0,y+.05,.77+h)],[.04,.036,.004],7,6,flat=1.6),'#ffffff',b,.5,team=True)
    c.add(torus(.235,.030,26,7).sc(1,.92,1).at(0,-.005,.375),'#24222c',b,.4); [c.add(cone(.02,.05,7).rot('x',90).rot('z',math.degrees(a)+90).at(.26*cos(a),.235*sin(a)-.005,.375),'#dfe5ee',b,.2,.95) for a in np.linspace(0,2*pi,13)[:-1]]
    for s in (1,-1): c.leg(f'P{s}',b,(s*.09,.02,.30),(s*.09,.02,.12),(.034,.026,.02),po,pole=(0,1,0),seg=7); [c.add(tube([(s*.09+d_*.022,-.0,.115),(s*.09+d_*.034,-.045,.095),(s*.09+d_*.036,-.05,.06)],[.013,.011,.003],5,5),'#2a2040',f't_P{s}') for d_ in (-1,0,1)]
    membranes(c,b,.21,.05,.56,.86,mix(po,'#2a2040',.35),'#ffffff'); 
    c.meta['muzzle']=['corps',0,-.28,.46]; c.meta['fly']=1; W=bat_ailes(46)
    def fl(t): return lambda u:W(u,{'corps':(t+3*sin(2*pi*u),0,0),'rootp':(0,0,-.05*sin(2*pi*u)),'f_P1':(0,.05,.03+.015*sin(2*pi*u-.8),30),'f_P-1':(0,.05,.03+.015*sin(2*pi*u-1.2),30),'legfree':1,'blink':0})
    c.bake('idle',.46,fl(-4),True); c.bake('walk',.36,fl(20),True,stride=1); f0=fl(-4); K=keys(dict(corps=[(0,(-4,0,0)),(.28,(-34,0,0)),(.44,(36,0,0)),(.6,(24,0,0)),(1,(-4,0,0))],rootp=[(0,(0,0,0)),(.28,(0,.12,.10)),(.44,(0,-.24,-.08)),(1,(0,0,0))]))
    c.bake('attack',.72,lambda u:{**f0((u*2)%1),**K(u)},hit=.44); chute(c,fl(0)); c.bake('win',.92,lambda u:{**f0((u*2)%1),'corps':(-10,16*sin(2*pi*u),0),'root':(0,0,18*sin(2*pi*u))},True); return c

@perso
def nuage():
    """Nuage Grincheux : une averse sur pattes, sans pattes"""
    c=Char('nuage'); g0='#8e9ab8'; g1='#5a6488'; cl='#dfe6f4'; b=c.bone('corps','root',(0,0,.55)); c.meta['skin']=g0; co=lambda x,y,z:mix(g1,cl,min(1,max(0,(z-.30)/.55)))
    A=c.add(sph(.40,.34,.32,24,16).at(0,0,.60),g0,b,.95,colf=co)
    B=[(.36,.02,.50,.24),(-.37,.03,.50,.23),(.25,.05,.76,.24),(-.22,.06,.78,.23),(.03,.08,.88,.24),(.16,.22,.60,.25),(-.17,.22,.60,.25),(.54,.03,.44,.15),(-.55,.04,.44,.14),(0,.14,.42,.26),(.22,-.06,.40,.20),(-.22,-.06,.40,.20)]
    for i,(x,y,z,r) in enumerate(B): j=c.jiggle(f'b{i}',b,(x*.6,y*.6,.55+(z-.55)*.6),(x*.6,y*.6,(z-.55)*.6+.02),110,7,14) if i<5 else b; c.add(sph(r,r*.95,r*.92,16,11).at(x,y,z),g0,j,.95,colf=co)
    c.eyes(.125,-.300,.66,.088,'#3a7ae0',g1,16,bone=b); brows(c,.13,-.375,.765,'#38405e',.12,.042,26,bone=b); [c.add(sph(.07,.02,.045,10,6).rot('z',s*18).at(s*.245,-.305,.555),'#e58fa8',b,.9) for s in (1,-1)]
    c.add(tube([(-.085,-.348,.505),(-.04,-.366,.535),(.04,-.366,.535),(.085,-.348,.505)],[.012,.018,.018,.012],7,10),'#2a2f48',b,.5)
    # chapeau de pluie à l'équipe
    h=c.jiggle('chapeau',b,(0,.02,.98),(0,0,.14),90,7,10); c.add(lathe([(.34,0),(.36,.015),(.26,.06),(.205,.09),(.195,.20),(.15,.27),(.001,.29)],26).rot('x',-8).at(0,.0,.985),'#ffffff',h,.35,team=True); c.add(torus(.205,.02,24,6).rot('x',-8).at(0,-.012,1.085),'#fffaf0',h,.5)
    # éclair suspendu et gouttes
    e=c.bone('foudre',b,(0,0,.34)); c.add(extr([(.02,.16),(-.09,-.02),(-.01,-.02),(-.05,-.20),(.10,.03),(.02,.03),(.08,.16)],.05,.012).at(0,-.03,.17),'#ffd23e',e,.2,emit=.9)
    for i,(x,y) in enumerate(((.28,-.08),(-.28,-.05),(.16,.14),(-.15,.15),(.42,.02),(-.42,.05))): d_=c.bone(f'g{i}',b,(x,y,.22)); c.add(lathe([(.001,-.045),(.03,-.02),(.028,.01),(.012,.045),(.001,.075)],9).at(x,y,.22),'#5ab4ff',d_,.08,emit=.12)
    c.meta['muzzle']=['foudre',0,-.03,.1]; c.meta['fly']=1
    def fl(t,k=1):
        def f(u):
            a=2*pi*u; p={'corps':(t+2*sin(a),3*sin(a-.7),0),'corps_p':(0,0,.05*sin(a)),'foudre':(0,10*sin(2*a),0),'blink':bl(u,.4)}
            for i in range(6): v=(u*3+i*.37)%1; p[f'g{i}_p']=(0,0,.10-.34*v*v)
            return p
        return f
    bl=lambda u,a:max(0,1-abs(u-a)/.04)**.6; c.bake('idle',2.1,fl(0),True); c.bake('walk',1.5,fl(13),True,stride=1)
    c.bake('attack',.6,keys({'corps':[(0,(0,0,0)),(.25,(-10,0,0)),(.42,(16,0,0)),(1,(0,0,0))],'corps_p':[(0,(0,0,0)),(.25,(0,0,.12)),(.42,(0,0,-.10)),(.6,(0,0,.03)),(1,(0,0,0))],'foudre_p':[(0,(0,0,0)),(.25,(0,0,.10)),(.42,(0,0,-.22)),(1,(0,0,0))],'foudre':[(0,(0,0,0)),(.42,(0,24,0)),(1,(0,0,0))],'blink':[(0,0),(.3,.7),(.5,0),(1,0)]}),hit=.42)
    f0=fl(0); c.bake('dead',.8,lambda u:{**f0(0),'corps':(20*u,0,50*u),'corps_p':(0,0,-.3*u*u),'chapeau_p':(0,.05*u,.35*sin(pi*u*.7)),'chapeau':(-60*u,20*u,0),'blink':min(1,u*4)}); c.bake('win',1.1,lambda u:{**f0(u),'corps':(-6,14*sin(2*pi*u),16*sin(2*pi*u)),'corps_p':(0,0,.10*abs(sin(2*pi*u)))},True); return c

@perso
def cigogne():
    """Cigogne d'Alsace : livre des baluchons surprise"""
    c=Char('cigogne'); bl_='#fbf8f0'; no='#2a2a34'; ro='#e8502a'; b=c.bone('corps','root',(0,0,.55)); co=c.bone('cou',b,(0,-.20,.60)); hd=c.bone('tete',co,(0,-.40,.90)); c.meta['skin']=bl_
    w=lambda p:(lambda f,g:[(b,(1-f)),(co,f*(1-g)),(hd,f*g)])(min(1,max(0,(-.14-p[1])/.12)),min(1,max(0,(p[2]-.80)/.10)))
    c.add(tube([(0,.38,.55),(0,.2,.54),(0,0,.53),(0,-.16,.58),(0,-.27,.68),(0,-.34,.80),(0,-.40,.92)],[.06,.17,.225,.17,.105,.085,.09],16,20),bl_,w,.9); c.add(sph(.145,.155,.14,18,12).at(0,-.43,.97),bl_,hd,.9)
    c.eyes(.078,-.52,.995,.056,'#7a4a20',bl_,26,bone=hd); [c.add(sph(.074,.03,.062,12,7).rot('z',s*24).at(s*.082,-.515,.995),no,hd,.6) for s in (1,-1)]; brows(c,.08,-.575,1.075,no,.055,.018,-8,bone=hd)
    c.add(tube([(0,-.545,.955),(0,-.70,.915),(0,-.93,.845)],[.046,.036,.007],10,10),ro,hd,.35); c.add(tube([(0,-.55,.925),(0,-.69,.885),(0,-.88,.835)],[.034,.026,.005],9,8),mix(ro,'#8a2010',.35),hd,.35)
    # grand nœud alsacien, gilet
    n=c.jiggle('noeud',hd,(0,-.40,1.10),(0,.04,.12),120,8,20); [c.add(sph(.17,.035,.10,14,9).rot('y',s*-24).at(s*.15,-.385,1.16),no,n,.6) for s in (1,-1)]; c.add(sph(.05,.045,.05,10,7).at(0,-.40,1.12),'#ffffff',n,.4,team=True); [c.add(tube([(s*.03,-.36,1.11),(s*.08,-.28,1.02),(s*.09,-.25,.90)],[.03,.04,.03],7,8,flat=.25),no,n,.6) for s in (1,-1)]
    c.add(tube([(0,.17,.54),(0,0,.53),(0,-.13,.57),(0,-.185,.60)],[.188,.238,.198,.165],20,10,cap='open'),'#ffffff',b,.55,team=True); [c.add(torus(rr,.013,24,5).rot('x',90+t).at(0,y,z),'#e8b93a',b,.3,.8) for rr,y,z,t in ((.192,.17,.54,0),(.172,-.18,.598,-30))]
    # facteur : sacoche, casquette remplacée par le nœud ; baluchon au bec
    ba=c.jiggle('baluchon',hd,(0,-.78,.87),(0,0,-.26),70,5,34); c.add(tube([(0,-.78,.885),(0,-.78,.76)],[.012,.03],7),'#fff3dc',ba,.9); c.add(sph(.155,.15,.14,18,12).fn(lambda x,y,z:(x*(1+.04*sin(9*z+4*x)),y*(1+.04*cos(8*x)),z)).at(0,-.78,.63),'#fff3dc',ba,.95); [c.add(sph(.026,.012,.026,8,5).at(.150*sin(a)*cos(e),-.78-.146*cos(a)*cos(e),.63+.135*sin(e)),'#ff7a9a',ba,.9) for a in (-1.1,-.4,.3,1.0) for e in (-.4,.25)]; [c.add(tube([(0,-.78,.775),(s*.05,-.78,.83),(s*.10,-.80,.80)],[.016,.03,.012],6,6,flat=.4),'#fff3dc',ba,.9) for s in (1,-1)]
    plumes(c,b,.17,.62,bl_,no,1.18,10); [c.add(tube([(x*.4,.33,.55),(x,.50,.53),(x*1.4,.62,.52)],[.035,.05,.012],6,6,flat=.25),no if i%2 else bl_,b) for i,x in enumerate((-.10,-.05,0,.05,.10))]
    for s in (1,-1): c.leg(f'P{s}',b,(s*.08,.14,.42),(s*.08,.14,.04),(.032,.020,.016),ro,pole=(0,1,0),seg=6); [c.add(tube([(s*.08,.14,.03),(s*.08+d_*.05,.14-.09*(1-abs(d_)*.2),.018)],[.014,.006],5),ro,f't_P{s}') for d_ in (-1,0,1)]
    c.meta['muzzle']=['baluchon',0,-.78,.6]; c.meta['hide']='baluchon'; c.meta['fly']=1; W=bat_ailes(40)
    def fl(t): return lambda u:W(u,{'corps':(t,0,0),'cou':(-t*.4+4*sin(2*pi*u),0,0),'tete':(-t*.4-5*sin(2*pi*u),0,0),'rootp':(0,0,-.06*sin(2*pi*u)),'f_P1':(0,.44,.20+.02*sin(2*pi*u-1),70),'f_P-1':(0,.44,.18+.02*sin(2*pi*u-1.4),70),'legfree':1,'blink':0})
    c.bake('idle',.86,fl(-8),True); c.bake('walk',.72,fl(4),True,stride=1); f0=fl(-8); K=keys(dict(cou=[(0,(3,0,0)),(.28,(-26,0,0)),(.44,(38,0,0)),(1,(3,0,0))],tete=[(0,(3,0,0)),(.28,(-14,0,0)),(.44,(26,0,0)),(1,(3,0,0))]))
    c.bake('attack',.86,lambda u:{**f0(u),**K(u)},hit=.44); chute(c,fl(0)); c.bake('win',.86,lambda u:{**f0(u),'cou':(-20,0,20*sin(2*pi*u)),'tete':(-10,0,14*sin(2*pi*u))},True); return c

@perso
def hibou():
    """Hibou Maître d'École : lance des livres, punit les bavards"""
    c=Char('hibou'); br='#8a5a34'; cl='#e8cfa0'; fo='#54351c'; b=c.bone('corps','root',(0,0,.50)); hd=c.bone('tete',b,(0,-.02,.74)); c.meta['skin']=br
    t=tube([(0,.03,.20),(0,.01,.30),(0,0,.46),(0,0,.62),(0,0,.74)],[.10,.215,.275,.262,.215],20,16); c.add(t,br,b,.95); c.add(sph(.20,.10,.24,16,11).at(0,-.195,.45),cl,b,.95); [c.add(tube([(x,-.292+.55*x*x+(.05 if z<.36 else 0),z+.03),(x,-.305+.55*x*x+(.05 if z<.36 else 0),z-.02)],[.028,.004],6,4),fo,b,.9) for z,xs in ((.36,(-.09,0,.09)),(.44,(-.13,-.045,.045,.13)),(.52,(-.09,0,.09))) for x in xs]
    c.head(.285,.245,.225,.86,br,.95,bone=hd); [c.add(sph(.135,.05,.135,16,9).rot('z',s*12).at(s*.115,-.205,.88),cl,hd,.95) for s in (1,-1)]; c.eyes(.112,-.215,.885,.092,'#ff9a20',fo,40,bone=hd)
    c.add(tube([(0,-.265,.85),(0,-.335,.81),(0,-.325,.75)],[.042,.032,.005],9,8),'#e8a03a',hd,.35); [c.add(tube([(s*.10,-.05,1.02),(s*.20,-.03,1.12),(s*.275,.0,1.24)],[.07,.06,.004],7,7,flat=.6),fo,hd,.9) for s in (1,-1)]; brows(c,.115,-.29,1.005,fo,.10,.030,18,bone=hd)
    # lunettes rondes, toque, nœud papillon
    [c.add(torus(.108,.012,24,6).rot('x',90).at(s*.112,-.318,.885),'#e8b93a',hd,.2,.95) for s in (1,-1)]; c.add(tube([(-.012,-.322,.90),(0,-.328,.91),(.012,-.322,.90)],.010,5,5),'#e8b93a',hd,.2,.95)
    c.add(lathe([(.19,0),(.20,.03),(.185,.10),(.001,.105)],20).at(0,.0,1.045),'#24222c',hd,.6); c.add(box(.46,.46,.030,.008).rot('z',45).at(0,.0,1.165),'#ffffff',hd,.5,team=True); c.add(sph(.022,seg=8,ring=6).at(0,0,1.19),'#e8b93a',hd,.2,.95); po=c.jiggle('pompon',hd,(.24,-.08,1.18),(0,0,-.16),90,5,45); c.add(tube([(0,0,1.186),(.13,-.045,1.188),(.24,-.08,1.18),(.245,-.08,1.06)],.008,5,9),'#e8b93a',po,.4); c.add(tube([(.245,-.08,1.07),(.245,-.08,.98)],[.016,.026],7),'#e8b93a',po,.5)
    [c.add(tube([(s*.01,-.262,.675),(s*.10,-.262,.70)],[.02,.055],8,5,flat=.5),'#ffffff',b,.4,team=True) for s in (1,-1)]; c.add(sph(.028,seg=8,ring=6).at(0,-.272,.677),'#e8b93a',b,.3,.9)
    plumes(c,b,.20,.60,br,fo,1.0,9,.02); [c.add(tube([(x*.4,.12,.30),(x,.22,.20),(x*1.3,.27,.08)],[.035,.05,.012],6,6,flat=.3),fo if i%2 else br,b) for i,x in enumerate((-.09,-.045,0,.045,.09))]
    for s in (1,-1):
        c.leg(f'P{s}',b,(s*.10,-.02,.27),(s*.10,-.04,.10),(.05,.036,.03),cl,pole=(0,1,0),seg=7); [c.add(tube([(s*.10+d_*.024,-.05,.095),(s*.10+d_*.04,-.11,.08),(s*.10+d_*.042,-.125,.04)],[.02,.017,.004],6,5),'#e8a03a',f't_P{s}') for d_ in (-1,0,1)]
    # livre tenu dans les serres
    l=c.bone('livre',b,(0,-.12,.03)); c.add(box(.30,.21,.075,.008).at(0,-.10,.0),'#fff6dc',l,.9); [c.add(box(.325,.235,.016,.005).at(0,-.10,z),'#c8302a',l,.5) for z in (.042,-.042)]; c.add(box(.016,.235,.09,.005).at(-.158,-.10,0),'#c8302a',l,.5); c.add(box(.12,.07,.004,.001).at(0,-.10,.052),'#e8b93a',l,.3,.9)
    c.meta['muzzle']=['livre',0,-.2,0]; c.meta['hide']='livre'; c.meta['fly']=1; W=bat_ailes(44)
    def fl(t): return lambda u:W(u,{'corps':(t,0,0),'tete':(-t*.8,0,0),'rootp':(0,0,-.055*sin(2*pi*u)),'f_P1':(0,-.02,.02,0),'f_P-1':(0,-.02,.02,0),'legfree':1,'blink':0})
    c.bake('idle',.64,lambda u:{**fl(-6)(u)},True); c.bake('walk',.56,fl(18),True,stride=1); f0=fl(-6)
    K=keys(dict(corps=[(0,(-6,0,0)),(.28,(30,0,0)),(.44,(-46,0,0)),(.6,(-24,0,0)),(1,(-6,0,0))],tete=[(0,(5,0,0)),(.28,(-24,0,0)),(.44,(34,0,0)),(1,(5,0,0))],livre_p=[(0,(0,0,0)),(1,(0,0,0))]))
    c.bake('attack',.8,lambda u:{**f0((u*1.25)%1),**K(u)},hit=.44); chute(c,fl(0)); c.bake('win',1.28,lambda u:{**f0((u*2)%1),'tete':(0,0,58*sin(2*pi*u))},True); return c

@perso
def sorciere():
    """Sorcière du Balai-Brosse : trois potions à tour de rôle"""
    c=Char('sorciere'); c.human(.62,1.06,.225,1.13,arm=(.235,.225),hipw=.10,foot=.09); sk=c.meta['skin']='#a8c878'; vi='#4a2a6e'; go='#e8b93a'
    for S,s in S2: c.shoe(S,'#24222c','#100f14',.22,.07,.09,rough=.35); a=c.P('foot'+S); c.add(tube([(a[0],-.20,.05),(a[0],-.27,.08),(a[0],-.27,.13)],[.05,.03,.006],7,6),'#24222c','foot'+S,.35); c.add(box(.07,.02,.05,.008).at(a[0],-.09,.135),go,'foot'+S,.25,.95)
    pants(c,'#ffffff',(.082,.07,.062,.058),.17,.15,team=True)
    for S,_ in S2:
        p=c.P('leg'+S); [c.add(torus(.077-.004*i,.012,12,5).at(p[0],0,.44-.085*i),'#fffaf0',('leg' if i<1 else 'shin')+S,.8) for i in range(4)]
    torso(c,[(.58,.19,.165),(.68,.185,.16),(.82,.215,.19,0,-.02),(.95,.215,.165,0,-.01),(1.06,.155,.115),(1.13,.08,.075)],vi,22)
    c.add(loft([(.52,.235,.215,0,.01),(.60,.215,.20),(.68,.19,.17)],24,4,cap=False) if 'cap' in loft.__code__.co_varnames else loft([(.52,.235,.215,0,.01),(.60,.215,.20),(.68,.19,.17)],24,4),vi,'hips',.8); c.add(torus(.186,.022,24,6).sc(1,.86,1).at(0,0,.69),go,'hips',.3,.9); c.add(box(.075,.03,.065,.01).at(0,-.165,.69),'#ffffff','hips',.3,team=True)
    sleeves(c,vi,(.075,.078,.085,.105),.90); c.hand('L',sk,.98,.030); c.hand('R',sk,.98,.030,open_=True)
    c.head(.235,.225,.25,1.37,sk,.86,chin=.02); c.ear(.232,1.35,sk,.06); c.eyes(.09,-.19,1.40,.070,'#c840e0',sk,34); c.add(tube([(0,-.21,1.40),(0,-.33,1.34),(0,-.37,1.27),(0,-.345,1.245)],[.032,.042,.030,.008],9,10),mix(sk,'#7a9a4a',.35),'head',.7); c.add(sph(.018,seg=7,ring=5).at(.03,-.345,1.34),'#6a4a2a','head'); smile(c,-.01,1.23,.085,.05); brows(c,.09,-.225,1.495,'#3a2050',.08,.022,16); cheeks(c,.145,1.29,.04)
    for _,s in S2: e=c.jiggle(f'meche{s}','head',(s*.20,.03,1.42),(s*.05,.10,-.32),70,5,40); c.add(tube([(s*.18,.02,1.48),(s*.26,.04,1.32),(s*.25,.10,1.12),(s*.31,.16,.98)],[.065,.075,.05,.006],9,12),'#ff7a2a',e,.8)
    c.add(loft([(1.18,.16,.05,0,.19),(1.28,.22,.09,0,.16),(1.42,.235,.12,0,.12),(1.52,.22,.12,0,.10)],16,3),'#ff7a2a','head',.8)
    h=c.jiggle('pointe','head',(0,.04,1.78),(0,.12,.22),70,5,35); c.add(lathe([(.36,0),(.37,.014),(.235,.035),(.225,.05)],28).rot('x',-9).at(0,.0,1.525),'#2e1a48','head',.7); c.add(tube([(0,.0,1.53),(0,.02,1.66),(0,.05,1.80)],[.226,.165,.112],20,8),'#2e1a48','head',.7); c.add(tube([(0,.045,1.78),(0,.10,1.92),(0,.20,1.99),(0,.29,1.94)],[.116,.075,.045,.008],14,9),'#2e1a48',h,.7); c.add(torus(.222,.026,26,6).sc(1,1,1.3).rot('x',-7).at(0,.0,1.575),'#ffffff','head',.4,team=True); c.add(box(.085,.02,.075,.01).at(0,-.238,1.60),go,'head',.2,.95)
    # à cheval sur le balai : la main gauche reste fixée au manche
    P=dict(chest=(16,0,0),head=(-14,0,0),hipsp=(0,.10,0),hips=(6,0,0),fL=(.15,.30,.20,40,10),fR=(-.15,.36,.24,44,-10),hL=(.05,-.42,-.40),w_hL=1,hR=(-.34,-.20,-.14),wL=(-52,0,0),eL=(1,.5,.1),wR=(-15,0,0)); P['hL']=(.045,-.27,.66); c.pose0=P
    gl=c.held('L',.030,.98); best=None
    for wx in range(-56,58,8):
        for tw in range(-80,81,16):
            for wy in (-30,0,30):
                P['wL']=(wx,wy,tw); Wd,X,_,_=c.solve(P); q_=nrm(Wd['handL']@(np.asarray(gl.pt((0,0,1)))-np.asarray(gl.pt((0,0,0))))); q_=q_ if q_[1]<0 else -q_; e_=float(q_@nrm(v3(0,-1,.07)))-abs(tw)*.0002; best=(e_,(wx,wy,tw)) if best is None or e_>best[0] else best
    print('prise',best); P['wL']=best[1]; Wd,X,_,_=c.solve(P); m=lambda v:X['handL']+Wd['handL']@(np.asarray(v)-c.P('handL')); g0=m(gl.pt((0,0,0))); ax=nrm(m(gl.pt((0,0,1)))-g0); ax=ax if ax[1]<0 else -ax; print('manche',np.round(g0,3),np.round(ax,3)); b=c.bone('balai','root',(0,0,.5))
    av=g0+ax*.42; ar=g0-ax*.70; c.add(tube([av,g0+ax*.2,g0,g0-ax*.35,ar],[.024,.028,.0285,.0285,.030],9,14),'#9a6434',b,.6); c.add(sph(.04,seg=10,ring=7).at(av),'#e8b93a',b,.25,.95)
    fr=lambda t,a,r:ar-ax*t+r*(cos(a)*nrm(np.cross(ax,[1,0,0]))+sin(a)*v3(1,0,0)); rg=np.random.default_rng(6)
    for i in range(44): a=i*2.4; k=sqrt((i+.5)/44); c.add(tube([fr(0,a,.028*k),fr(.16,a,.10*k),fr(.44+.05*rg.random(),a+.1,.135*k)],[.012,.018,.007],5,6),mix('#d8a84a','#a87a2e',rg.random()),b,.95)
    [c.add(torus(rr,.012,16,5).m(Rbetween([0,0,1],ax)).at(fr(t,0,0)),'#ffffff',b,.4,team=True) for t,rr in ((.03,.045),(.08,.068))]; la=fr(-1.02,0,0); lt=c.jiggle('lanterne',b,tuple(la),(0,0,-.16),80,5,40); c.add(tube([la,la-[0,0,.07]],.006,5),'#33323c',lt); c.add(cyl(.045,.09,.012,12).at(la-[0,0,.12]),'#ffd23e',lt,.1,emit=.8); [c.add(cyl(.054,.016,.004,12).at(la-[0,0,z]),'#33323c',lt,.4,.7) for z in (.07,.17)]
    # potion dans la main droite
    M,p,_=c.hframe('R'); po=c.bone('fiole','handR',c.P('handR')); f=lambda g:g.m(M).at(p+M@v3(.055,-.02,-.12)); c.add(f(lathe([(.001,-.085),(.05,-.075),(.075,-.02),(.055,.035),(.024,.06),(.024,.10),(.032,.105),(.001,.105)],14)),'#c840e0',po,.08,emit=.25); c.add(f(cyl(.022,.04,.006,8).at(0,0,.12)),'#c98d4b',po)
    c.meta['muzzle']=['handR',*[float(x) for x in (p+M@v3(.03,0,-.12)-c.P('handR'))*0]]; c.meta['hide']='fiole'; c.meta['fly']=1
    def fl(k,t):
        def f(u): a=2*pi*u; return {**P,'root':(t+2.5*sin(a)*k,3*sin(a-.5)*k,0),'rootp':(0,0,.05*sin(a)*k),'head':(-14-t*.7-2*sin(a-.6),0,5*sin(a)),'fL':(.15,.30,.20+.02*sin(a-.9),40,10),'fR':(-.15,.36,.24+.02*sin(a-1.3),44,-10),'hR':(-.34,-.20,-.14+.02*sin(a-.6)),'blink':max(0,1-abs(u-.3)/.04)**.6}
        return f
    c.bake('idle',2.0,fl(1,0),True); c.bake('walk',1.1,fl(1,12),True,stride=1); f0=fl(.0,0)
    K=keys(dict(hR=[(0,(-.34,-.20,-.14)),(.28,(-.36,.16,.26)),(.44,(-.16,-.44,.04)),(.6,(-.10,-.40,-.16)),(1,(-.34,-.20,-.14))],wR=[(0,(-15,0,0)),(.28,(-40,0,0)),(.44,(30,0,0)),(1,(-15,0,0))],chest=[(0,(16,0,0)),(.28,(8,0,-16)),(.44,(20,0,16)),(1,(16,0,0))]))
    c.bake('attack',.9,lambda u:{**f0(0),**K(u),'blink':0},hit=.44); c.bake('dead',.95,lambda u:{**f0(0),'root':(-50*min(1,u*1.4),40*u,300*u),'rootp':(0,0,-.45*u*u),'hR':(-.44,-.05,.14),'blink':min(1,u*4)}); c.bake('win',1.2,lambda u:{**f0(0),'root':(-14,10*sin(2*pi*u),0),'rootp':(0,0,.09*sin(4*pi*u)),'hR':(-.44,-.10,.14+.05*sin(4*pi*u)),'wR':(0,0,0),'head':(-10,8*sin(2*pi*u),0)},True); return c

@perso
def soucoupe():
    """Soucoupe Volante du Terroir : pilotée par un Martien à béret"""
    c=Char('soucoupe'); b=c.bone('corps','root',(0,0,.45)); d_=c.bone('disque',b,(0,0,.45)); me='#b8c2d2'; ve='#7ad84a'; c.meta['skin']=ve
    c.add(lathe([(.001,.17),(.20,.18),(.26,.22),(.50,.33),(.74,.42),(.80,.455),(.80,.485),(.74,.52),(.50,.60),(.36,.64),(.34,.62),(.001,.58)],36),me,d_,.22,.85); c.add(torus(.795,.036,40,8).at(0,0,.47),'#ffffff',d_,.3,team=True)
    for i in range(12): a=i*pi/6; c.add(sph(.040,.040,.028,10,7).at(.635*cos(a),.635*sin(a),.565),['#ffd23e','#ff5aa0','#4ad8ff'][i%3],d_,.1,emit=.9); c.add(box(.012,.20,.012,.003).rot('x',22).rot('z',math.degrees(a)+90).at(.48*cos(a+.26),.48*sin(a+.26),.606),'#6d7890',d_,.4,.7)
    c.add(lathe([(.001,.10),(.10,.105),(.17,.13),(.19,.185),(.001,.20)],24),'#5a647c',b,.3,.8); c.add(lathe([(.001,.09),(.085,.092),(.09,.11),(.001,.115)],20),'#9affc0',b,.1,emit=1)
    for a in (pi/2,pi/2+2.09,pi/2+4.19): c.add(tube([(.40*cos(a),.40*sin(a),.28),(.50*cos(a),.50*sin(a),.12)],[.022,.016],7),'#6d7890',b,.3,.8); c.add(sph(.045,.045,.03,10,7).at(.50*cos(a),.50*sin(a),.105),'#ffd23e',b,.4)
    # cockpit : pare-brise, pilote
    c.add(torus(.335,.030,32,8).at(0,0,.645),'#e8b93a',b,.25,.9); n=q(12); rg=[np.array([(r*sin(a),-r*cos(a),z) for a in np.linspace(-1.15,1.15,n)]) for r,z in ((.335,.655),(.330,.75),(.300,.83))]
    c.add(tube([(.300*sin(a),-.300*cos(a),.835) for a in np.linspace(-1.15,1.15,13)],.013,6),'#e8b93a',b,.25,.9); [c.add(tube([(.335*sin(a),-.335*cos(a),.65),(.300*sin(a),-.300*cos(a),.835)],.010,5),'#e8b93a',b,.25,.9) for a in (-1.15,1.15)]
    p=c.bone('pilote',b,(0,.02,.66)); c.add(tube([(0,.02,.56),(0,.02,.70),(0,.02,.82)],[.17,.17,.10],16,8),'#ffffff',p,.6,team=True); hd=c.bone('tete',p,(0,.02,.86)); c.head(.215,.20,.205,1.03,ve,.72,bone=hd,y=.02); c.eyes(.088,-.135,1.06,.075,'#17171c',ve,42,bone=hd,pr=1.25)
    m=sph(.045,.02,.02,9,6); [c.add(tube([(0,-.20,.965),(s*.07,-.205,.955),(s*.13,-.165,.985)],[.024,.022,.004],7,7),'#2a2320',hd,.8) for s in (1,-1)]; c.add(tube([(-.04,-.182,.92),(0,-.19,.91),(.04,-.182,.92)],.010,5,6),'#2a5a18',hd)
    for s in (1,-1): an=c.jiggle(f'ant{s}',hd,(s*.09,.03,1.22),(s*.05,0,.16),120,5,35); c.add(tube([(s*.08,.03,1.18),(s*.12,.03,1.29),(s*.16,.02,1.38)],[.014,.010,.008],6,7),ve,an); c.add(sph(.033,seg=10,ring=7).at(s*.16,.02,1.39),'#ff5aa0',an,.2,emit=.5)
    c.add(sph(.20,.19,.055,18,8).rot('y',10).rot('x',-8).at(.02,.035,1.225),'#2a3f78',hd,.85); c.add(cyl(.010,.045,.003,6).at(.03,.04,1.295),'#2a3f78',hd); [c.add(tube([(s*.15,.0,.77),(s*.20,-.12,.72),(s*.12,-.235,.735)],[.040,.034,.030],8,8),'#ffffff',p,.6,team=True) for s in (1,-1)]; [c.add(sph(.045,.045,.04,10,7).at(s*.11,-.25,.745),ve,p) for s in (1,-1)]; c.add(torus(.10,.014,20,6).rot('x',55).at(0,-.265,.745),'#33323c',b,.5)
    c.meta['muzzle']=['corps',0,0,.1]; c.meta['fly']=1
    def fl(t,n_=1): return lambda u:{'corps':(t+2.5*sin(2*pi*u),4*cos(2*pi*u),0),'disque':(0,0,60*n_*u),'corps_p':(0,0,.05*sin(2*pi*u)),'pilote':(0,0,6*sin(2*pi*u)),'tete':(-t*.7,4*sin(2*pi*u),10*sin(2*pi*u-.5)),'blink':max(0,1-abs(u-.3)/.04)**.6}
    c.bake('idle',2.0,fl(0,2),True); c.bake('walk',1.2,fl(14,2),True,stride=1); f0=fl(0,2)
    c.bake('attack',1.2,lambda u:{**f0(0),'disque':(0,0,360*u),**keys(dict(corps=[(0,(0,4,0)),(.2,(-8,0,0)),(.38,(5,0,0)),(.7,(3,0,0)),(1,(0,4,0))],corps_p=[(0,(0,0,0)),(.2,(0,0,-.08)),(.38,(0,0,.10)),(.7,(0,0,.08)),(1,(0,0,0))],tete=[(0,(0,0,0)),(.3,(26,0,0)),(.7,(24,0,0)),(1,(0,0,0))]))(u),'blink':0},hit=.36)
    c.bake('dead',.9,lambda u:{**f0(0),'corps':(24*sin(9*u),26*u+12*sin(12*u),0),'disque':(0,0,900*u),'corps_p':(0,0,-.35*u*u),'blink':min(1,u*4)}); c.bake('win',1.2,lambda u:{**f0(u),'corps':(12*sin(2*pi*u),12*cos(2*pi*u),0),'disque':(0,0,360*u),'corps_p':(0,0,.08*sin(4*pi*u))},True); return c

@perso
def cornichon():
    """Cornichon parachutiste, cure-dent au poing"""
    c=Char('cornichon'); c.human(.26,.60,.17,.66,arm=(.14,.13),hipw=.09,foot=.055); ve='#6a9a34'; fo='#48742a'; c.meta['skin']=ve
    w=lambda p:(lambda f:[('hips',1-f),('chest',f)])(min(1,max(0,(p[2]-.34)/.14))); t=c.add(tube([(0,.0,.17),(0,0,.24),(0,0,.42),(0,-.01,.62),(0,0,.82),(0,.02,.95),(0,.03,1.0)],[.07,.155,.195,.20,.185,.12,.04],18,18),ve,w,.45); r=np.random.default_rng(5)
    for i in range(34): a=i*2.4; z=.24+.68*i/34; k=.19*sqrt(max(.1,1-((z-.58)/.46)**4)); (sin(a)<-.45 and z>.52) or c.add(sph(.022+.012*r.random(),seg=7,ring=5).at(k*cos(a),k*sin(a),z),mix(ve,fo,.6),w,.45)
    for S,s in S2: c.limb(S,'arm',(.042,.038,.034,.032),ve,rough=.45); c.limb(S,'leg',(.052,.045,.04,.04),ve,rough=.45); c.shoe(S,'#33323c','#17171c',.14,.055,.07); c.hand(S,'#fffaf0',.72,.016)
    c.eyes(.078,-.150,.72,.064,'#5a3a1c',fo,30,bone='chest'); brows(c,.08,-.20,.805,'#2a4a18',.065,.02,22,bone='chest'); c.add(tube([(-.05,-.196,.575),(0,-.206,.555),(.05,-.196,.575)],[.008,.018,.008],7,7),'#3a1a14','chest')
    c.add(sph(.175,.175,.13,18,9,0,96).at(0,.012,.875),'#ffffff','chest',.45,team=True); c.add(torus(.172,.016,24,6).at(0,.012,.872),'#fffaf0','chest'); [c.add(sph(.05,.022,.04,10,6).at(s*.055,-.165,.925),'#8ad0ff','chest',.1) for s in (1,-1)]; [c.add(tube([(s*.168,-.02,.86),(s*.165,-.09,.68),(s*.06,-.19,.50),(0,-.2,.485)],.011,5,9),'#7a4a24','chest') for s in (1,-1)]
    c.add(box(.24,.12,.24,.05,2).at(0,.215,.55),'#c98d4b','chest',.9); c.add(box(.05,.125,.245,.02).at(0,.216,.55),'#7a4a24','chest')
    h=c.held('R',.016,.72); c.meta['gripR']=(.016,.72); c.add(h(tube([(0,0,-.20),(0,0,.42),(0,0,.52)],[.016,.016,.003],7,8)),'#f0d8a0','handR',.8); c.add(h(sph(.045,seg=12,ring=8).at(0,0,.36)),'#3a7a2a','handR',.3); c.add(h(sph(.018,.05,.018,7,5).at(0,-.03,.36)),'#d8322c','handR',.3)
    c.meta['muzzle']=['handR',0,0,0]; B=dict(hR=(-.27,-.07,-.12),hL=(.22,-.10,-.14),wR=(14,26,0)); anims(c,B,.5,.30,9,(.07,.03),.08,.022,run=True); attack(c,.7,.44,dict(hR=[(.26,(-.26,.08,-.02)),(.44,(-.06,-.26,-.04)),(.58,(-.08,-.25,-.05))],wR=[(.26,(10,0,0)),(.44,(42,0,0)),(.58,(40,0,0))],chest=[(.26,(-8,0,-24)),(.44,(14,0,22)),(.58,(12,0,18))])); return c

@perso
def dirigeable():
    """Dirigeable Saucisson : largue des cornichons parachutistes"""
    c=Char('dirigeable'); b=c.bone('ballon','root',(0,0,1.15)); na=c.jiggle('nacelle',b,(0,0,.78),(0,0,-.45),60,5,16); sa='#b8483a'; co=lambda x,y,z:mix(sa,'#e8b8a0',max(0,sin(x*19+3*sin(y*7))*sin(y*13+2*cos(z*9))*sin(z*17))**1.2*.75)
    c.add(tube([(0,.98,1.17),(0,.90,1.17),(0,.72,1.17),(0,.30,1.16),(0,-.20,1.16),(0,-.68,1.16),(0,-.90,1.16),(0,-.98,1.16)],[.05,.16,.32,.40,.41,.33,.18,.05],24,26),sa,b,.45,colf=co)
    gv=c.parts[-1][0].V; PR=lambda y:(lambda k:np.hypot(gv[k,0],gv[k,2]-1.165).max())(np.argsort(np.abs(gv[:,1]-y))[:24])
    for y in (-.62,-.32,-.02,.28,.58): r=float(PR(y)); c.add(torus(r+.004,.016,30,6).rot('x',90).at(0,y,1.162),'#fff3dc',b,.9)
    for a in np.linspace(0,2*pi,9)[:-1]: c.add(tube([(float(PR(y)+.004)*cos(a),y,1.162+float(PR(y)+.004)*sin(a)) for y in np.linspace(-.92,.90,15)],.012,5,18),'#fff3dc',b,.9)
    for y,s in ((-1.0,-1),(1.0,1)): c.add(tube([(0,y-.03*s,1.16),(0,y+.05*s,1.16)],[.05,.028],9,4),'#fff3dc',b,.9); c.add(tube([(0,y+.04*s,1.16),(0,y+.12*s,1.21)],[.03,.055],8,4,flat=.5),sa,b)
    c.eyes(.17,-.82,1.27,.095,'#3a5ad8',sa,30,bone=b); brows(c,.17,-.88,1.40,'#4a1a14',.13,.04,20,bone=b); [c.add(tube([(0,-1.0,1.13),(s*.12,-.97,1.09),(s*.24,-.88,1.13),(s*.29,-.84,1.20)],[.045,.045,.03,.006],8,9),'#3a2018',b,.8) for s in (1,-1)]
    for a in (0,90,180,270): g=extr([(-.10,.06),(.20,.02),(.26,.34),(.10,.36)],.035,.01).rot('z',90).at(0,.68,.30); c.add(g.rot('y',a).at(0,0,1.165),'#ffffff',b,.5,team=True)
    # nacelle d'osier, hublots, canon à moutarde
    c.add(loft([(.38,.17,.36),(.44,.215,.42),(.62,.235,.45),(.70,.24,.46)],22,5,3.0),'#c98d4b',na,.95,colf=lambda x,y,z:mix('#c98d4b','#8a5a2a',.5+.5*sin(z*95)*sin((x+y)*42))); c.add(tube([(.245*cos(a),.465*sin(a),.705) for a in np.linspace(0,2*pi,25)],.026,7),'#7a4a24',na); [c.add(tube([(s*.19,y,.70),(s*.23,y*1.1,.90)],.012,5),'#fff3dc',na) for s in (1,-1) for y in (-.34,0,.34)]
    c.add(tube([(.246*cos(a),.468*sin(a),.60) for a in np.linspace(0,2*pi,25)],.030,7,flat=1.6),'#ffffff',na,.6,team=True)
    # équipage : deux cornichons
    for x,y in ((.0,-.18),(.02,.20)): c.add(tube([(x,y,.60),(x,y,.78),(x,y,.87)],[.09,.095,.05],12,7),'#6a9a34',na,.45); c.add(sph(.092,.092,.07,14,7,0,95).at(x,y,.835),'#33323c',na,.5); [c.add(sph(.03,.02,.03,9,6).at(x+s*.036,y-.082,.79),'#fbfaf5',na,.2) for s in (1,-1)]; [c.add(sph(.015,.012,.015,7,5).at(x+s*.036,y-.098,.79),'#17171c',na,.1) for s in (1,-1)]
    ca=c.bone('canon',na,(0,-.40,.56)); c.add(sph(.085,seg=14,ring=10).at(0,-.46,.55),'#e8b93a',ca,.25,.9); c.add(tube([(0,-.47,.55),(0,-.66,.55),(0,-.72,.55)],[.055,.05,.068],14,6),'#ffd23e',ca,.35); c.add(sph(.045,.02,.045,10,6).at(0,-.722,.55),'#4a3a10',ca)
    he=c.bone('helice',na,(0,.50,.56)); c.add(cyl(.045,.14,.01,12).rot('x',90).at(0,.48,.56),'#5a647c',na,.3,.8); c.add(sph(.045,.06,.045,10,7).at(0,.56,.56),'#e8b93a',he,.25,.95); [c.add(sph(.055,.012,.17,10,8).rot('z',18).at(0,0,.17).rot('y',a).at(0,.565,.56),'#fff3dc',he,.5) for a in (0,120,240)]; [c.add(sph(.075,.075,.10,10,8).at(s*.29,.12,.50),'#e8d9a0',na,.95) for s in (1,-1)]
    c.meta['muzzle']=['canon',0,-.72,.55]; c.meta['fly']=1
    def fl(t,n): return lambda u:{'ballon':(t+1.8*sin(2*pi*u),2.2*cos(2*pi*u),0),'ballon_p':(0,0,.045*sin(2*pi*u)),'helice':(0,360*n*u,0),'blink':max(0,1-abs(u-.3)/.03)**.6}
    c.bake('idle',2.4,fl(0,5),True); c.bake('walk',1.8,fl(4,6),True,stride=1); f0=fl(0,3)
    c.bake('attack',1.0,lambda u:{**f0(0),'helice':(0,1080*u,0),**keys(dict(canon=[(0,(0,0,0)),(.3,(12,0,0)),(.42,(-22,0,0)),(1,(0,0,0))],canon_p=[(0,(0,0,0)),(.38,(0,0,0)),(.44,(0,.10,0)),(1,(0,0,0))],ballon=[(0,(0,2.2,0)),(.3,(3,0,0)),(.44,(-5,0,0)),(1,(0,2.2,0))]))(u),'blink':0},hit=.42)
    c.bake('dead',1.0,lambda u:{**f0(0),'ballon':(34*u,24*u,70*u),'ballon_p':(0,0,-.4*u*u),'helice':(0,300*u,0),'blink':min(1,u*4)}); c.bake('win',1.8,lambda u:{**fl(-8,6)(u),'ballon':(-8+4*sin(4*pi*u),8*sin(2*pi*u),0)},True); return c

@perso
def champagne():
    """Batterie de Champagne : quatre bouteilles braquées vers le ciel"""
    c=Char('champagne'); b='root'; wo='#c98d4b'; c.add(cyl(.70,.10,.03,28).at(0,0,.05),'#b9b2a6',b); c.add(cyl(.56,.10,.03,28).at(0,0,.14),'#8f8a84',b)
    for i in range(10): a=i*2*pi/10; c.add(tube([(.62*cos(a),.62*sin(a),.10),(.62*cos(a),.62*sin(a),.21)],[.05,.045],9,5),wo if i%2 else '#e8d9b8',b)
    t=c.bone('tete',b,(0,0,.20)); c.add(cyl(.42,.10,.02,26).at(0,0,.24),'#5a647c',t,.3,.85); [c.add(box(.07,.34,.46,.03).at(s*.40,.02,.50),'#ffffff',t,.45,team=True) for s in (1,-1)]; [c.add(cyl(.085,.035,.01,16).rot('y',90).at(s*.445,.02,.62),'#e8b93a',t,.2,.95) for s in (1,-1)]
    f=c.bone('fut',t,(0,.02,.62)); J=lambda g:g.rot('x',34).at(0,.02,.62)
    # seau à glace argenté braqué vers le haut
    c.add(J(lathe([(.001,-.26),(.25,-.26),(.27,-.22),(.325,.10),(.345,.12),(.345,.15),(.31,.15),(.295,.08),(.001,.08)],28)),'#dfe5ee',f,.16,.95); c.add(J(torus(.302,.026,30,7).at(0,0,-.05)),'#ffffff',f,.4,team=True); r=np.random.default_rng(3); [c.add(J(box(.085,.085,.085,.018).rot('x',r.random()*80).rot('z',r.random()*80).at(.25*sqrt(r.random())*cos(i*2.4),.25*sqrt(r.random())*sin(i*2.4),.10)),'#d8f0ff',f,.05) for i in range(16)]
    for i,(x,y) in enumerate(((.13,.12),(-.13,.12),(.13,-.12),(-.13,-.12))):
        bo=c.bone(f'b{i}',f,(x,0,.62)); K=lambda g,x=x,y=y:J(g.at(x,y,0)); c.add(K(lathe([(.001,-.14),(.10,-.14),(.105,.16),(.095,.26),(.050,.38),(.042,.46)],18)),'#1f5a34',bo,.10); c.add(K(lathe([(.056,.34),(.050,.40),(.047,.50),(.052,.505),(.052,.535),(.001,.535)],16)),'#e8b93a',bo,.25,.9); c.add(K(sph(.032,.032,.04,10,7).at(0,0,.555)),'#d8a868',bo,.9); c.add(K(lathe([(.1075,.06),(.1085,.08),(.1085,.18),(.1065,.20)],18)),'#fff6dc',bo,.7); c.add(K(sph(.028,.012,.028,8,6).at(0,-.106,.13)),'#c8302a',bo,.4)
    # viseur et servant : une coupe qui rit
    c.add(tube([(.40,.0,.70),(.50,-.06,.86),(.50,-.10,.95)],.014,6,7),'#e8b93a',t,.2,.95); c.add(torus(.075,.010,20,5).rot('x',90).at(.50,-.10,1.03),'#e8b93a',t,.2,.95); c.add(tube([(.43,-.10,1.03),(.57,-.10,1.03)],.005,4),'#d8322c',t); c.add(tube([(.50,-.10,.96),(.50,-.10,1.10)],.005,4),'#d8322c',t); c.add(box(.42,.03,.17,.02).at(0,-.42,.31),'#33363f',t); c.add(text('BRUT',.13).at(0,-.44,.31),'#ffd23e',t,.3)
    c.meta['muzzle']=['fut',0,-.30,1.08]
    still(c,lambda u:{'tete':(0,0,26*sin(2*pi*u)),'fut':(4*sin(4*pi*u),0,0)},3.2); c.bake('attack',.8,keys(dict(fut=[(0,(0,0,0)),(.3,(6,0,0)),(.42,(-13,0,0)),(.6,(3,0,0)),(1,(0,0,0))],b0_p=[(0,(0,0,0)),(.38,(0,0,0)),(.44,(0,.05,-.08)),(1,(0,0,0))],b1_p=[(0,(0,0,0)),(.42,(0,0,0)),(.5,(0,.05,-.08)),(1,(0,0,0))])),hit=.42); return c

@perso
def objets3():
    c=Char('objets3'); B=lambda n:c.bone(n,'root',(0,0,0))
    b=B('baluchon'); c.add(sph(.155,.15,.14,16,11),'#fff3dc',b,.95); [c.add(sph(.026,.012,.026,8,5).at(.150*sin(a),-.146*cos(a),.02),'#ff7a9a',b,.9) for a in (-1.1,-.4,.3,1.0,2,3,4)]; [c.add(tube([(0,0,.12),(s*.06,0,.19),(s*.12,-.02,.16)],[.02,.034,.012],6,6,flat=.4),'#fff3dc',b,.9) for s in (1,-1)]
    b=B('livre'); c.add(box(.30,.21,.075,.008),'#fff6dc',b,.9); [c.add(box(.325,.235,.016,.005).at(0,0,z),'#c8302a',b,.5) for z in (.042,-.042)]; c.add(box(.016,.235,.09,.005).at(-.158,0,0),'#c8302a',b,.5); c.add(box(.12,.07,.004,.001).at(0,0,.052),'#e8b93a',b,.3,.9)
    for n,k in (('potionr','#ff4a2a'),('potionb','#3ab4ff'),('potionv','#5ae04a')): b=B(n); c.add(lathe([(.001,-.10),(.06,-.09),(.095,-.02),(.07,.045),(.03,.075),(.03,.12),(.04,.125),(.001,.125)],14),k,b,.08,emit=.3); c.add(cyl(.028,.05,.006,8).at(0,0,.145),'#c98d4b',b); c.add(sph(.02,seg=6,ring=5).at(-.035,-.065,.02),'#ffffff',b,.05,emit=.7)
    b=B('moutarde'); c.add(sph(.14,seg=14,ring=10).fn(lambda x,y,z:(x*(1+.12*sin(20*z)),y*(1+.12*cos(18*x)),z*1.1)),'#f0b818',b,.25); c.add(cone(.05,.12,8).at(0,0,.16),'#f0b818',b,.25)
    c.bake('idle',1.,lambda u:{},True); return c
