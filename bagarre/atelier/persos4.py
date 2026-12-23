from base import *
"""Créatures et machines"""
def quad(c, w, l, h, r, col, hoof, foot=.05, seg=9, ids=('AvL','AvR','ArL','ArR'), body='corps', yo=0, pole_b=1):
    for i,id in enumerate(ids):
        s=1 if id[-1]=='L' else -1; av=id[:2]=='Av'; y=(-l if av else l)+yo; c.leg(id,body,(s*w,y,h),(s*w,y,foot),r,col,pole=(0,1 if av else -pole_b,0),seg=seg); hoof(s*w,y,'t_'+id)
def gait(u, ids, stride, lift, st=.5, off={'AvL':0,'ArR':.08,'AvR':.5,'ArL':.58}):
    p={}
    for id in ids:
        x=(u+off[id])%1
        if x<st: f=x/st; y,z,a=-stride/2+stride*f,0,24*max(0,(f-.75)/.25)
        else: f=(x-st)/(1-st); e=f*f*(3-2*f); y,z,a=stride/2-stride*e,lift*sin(pi*f),24-34*e+10*f
        p['f_'+id]=(0,y,z,a)
    return p
IDS=('AvL','AvR','ArL','ArR'); GAL={'AvL':0,'AvR':.12,'ArL':.5,'ArR':.62}
def topple(c,dur=.9,ax='y',h=.0,extra=None): c.bake('dead',dur,keys({**{'root':[(0,(0,0,0)),(.2,(0,-8,0)),(.62,(0,88,0)),(.75,(0,80,0)),(.88,(0,88,0)),(1,(0,88,0))],'rootp':[(0,(0,0,0)),(.35,(0,0,.10+h)),(.62,(-.1,0,h)),(1,(-.1,0,h))],'blink':[(0,0),(.6,1),(1,1)],'legfree':[(0,1),(1,1)]},**(extra or {})}))
def bl(u,a=.3): return max(0,1-abs(u-a)/.04)**.6

@perso
def taureau():
    c=Char('taureau'); fu='#4a2e26'; cr='#e9dcc4'; b=c.bone('corps','root',(0,0,.62)); hd=c.bone('tete',b,(0,-.52,.90)); w=lambda p:(lambda f:[(b,1-f),(hd,f)])(min(1,max(0,(-.42-p[1])/.22)))
    c.add(tube([(0,.62,.72),(0,.42,.74),(0,.1,.72),(0,-.22,.82),(0,-.50,.90),(0,-.66,.92)],[.20,.28,.31,.38,.30,.20],20,18),fu,w,.8); c.add(sph(.30,.28,.22,14,9).at(0,-.20,1.02),mix(fu,'#1a0f0c',.4),b,.95)
    def hoof(x,y,t): c.add(cyl(.085,.10,.02,12,.07).at(x,y-.01,.05),'#1f1a1c',t,.4)
    quad(c,.20,.36,.62,(.15,.105,.075,.07),fu,hoof)
    c.add(loft([(-.24,.14,.12),(-.16,.16,.15),(0,.155,.16),(.16,.20,.19),(.27,.17,.16),(.32,.09,.09)],18,4,2.4).rot('x',-32).at(0,-.80,.88),fu,hd,.75); H=c.parts[-1][0]; c.skin=H; c.meta['skin']=fu
    mz=v3(0,-.965,.69); c.add(sph(.165,.12,.12,16,10).at(mz),'#c98f7e',hd,.45); [c.add(sph(.036,.02,.045,9,6).at(mz+v3(s*.07,-.105,.02)),'#4a201c',hd) for s in (1,-1)]; c.add(torus(.055,.014,16,6,-200,20).rot('x',90).at(mz+v3(0,-.13,-.05)),'#e8b93a',hd,.2,.95)
    for s in (1,-1):
        c.add(tube([(s*.15,-.70,1.12),(s*.34,-.72,1.16),(s*.46,-.80,1.26),(s*.44,-.92,1.42)],[.07,.062,.045,.008],10,12),cr,hd,.35,col2='#cbb998'); c.add(torus(.068,.016,12,5).rot('y',90).at(s*.21,-.705,1.13),'#e8b93a',hd,.25,.95)
        e=c.jiggle('ore'+str(s),hd,(s*.18,-.66,1.04),(s*.22,.03,-.05),120,9,35); c.add(tube([(s*.17,-.66,1.04),(s*.29,-.64,1.03),(s*.40,-.64,.98)],[.03,.065,.01],8,7,flat=.45),fu,e)
    c.eyes(.115,-.905,1.03,.056,'#d8322c',fu,20,bone=hd); brows(c,.12,-.93,1.105,'#241410',.08,.032,24,bone=hd)
    [c.add(sph(.07+.02*(i%3),seg=8,ring=6).at(.10*cos(i*2.4)*(i/9),-.70+.08*sin(i*2.4),1.17+.03*(i%2)),'#2a1712',hd,.95) for i in range(9)]
    # couverture d'équipe et rosette
    rg=[np.array([((.325+.02*k)*cos(a),y,.73+(.33+.035*k+.06*max(0,-(y))/.3)*sin(a)) for a in np.linspace(-.35,pi+.35,q(15))]) for k,y in ((0,.30),(1,.28),(1,.14),(1,0),(1,-.06),(0,-.08))]; c.add(grid(rg,False,False),'#ffffff',b,.8,team=True); g=grid([r*[.95,1,1]-[0,0,.012] for r in rg],False,False); c.add(G(g.V,[f[::-1] for f in g.F]),'#ffffff',b,.8,team=True)
    [c.add(tube([(.365*cos(a),y,.735+.40*sin(a)) for a in np.linspace(-.33,pi+.33,15)],.017,6),'#e8b93a',b,.35,.8) for y in (.285,-.055)]
    t1=c.jiggle('queue1',b,(0,.62,.86),(0,.14,-.26),60,4,50); c.add(tube([(0,.60,.88),(0,.74,.80),(0,.80,.58),(0,.78,.42)],[.04,.03,.024,.02],7,9),fu,t1); c.add(sph(.05,.05,.10,8,7).at(0,.78,.36),'#2a1712',t1,.95)
    c.meta['muzzle']=['tete',0,-1.0,1.0]
    c.bake('idle',2.2,lambda u:{'corps_p':(0,0,.012*sin(2*pi*u)),'corps':(1.0*sin(2*pi*u),0,0),'tete':(6*sin(2*pi*u-.6),0,7*sin(2*pi*u)),'blink':bl(u),'f_AvR':(0,-.10*max(0,sin(6*pi*u))*(u>.5),.07*max(0,cos(6*pi*u))*(u>.5)*0+.05*max(0,sin(6*pi*u))*(u>.5),0),'queue1':(0,18*sin(4*pi*u),0)},True)
    c.bake('walk',.72,lambda u:{**gait(u,IDS,.52,.12),'corps_p':(0,0,-.012+.022*cos(4*pi*u)),'corps':(2*sin(4*pi*u),2*sin(2*pi*u),3*sin(2*pi*u)),'tete':(5+5*sin(4*pi*u+.7),0,-3*sin(2*pi*u))},True,stride=.52/(.5*.72))
    c.bake('spin',.42,lambda u:{**gait(u,IDS,.80,.17,.40,GAL),'corps_p':(0,0,.03+.05*sin(2*pi*u)),'corps':(8*sin(2*pi*u+.8),0,0),'tete':(34+4*sin(2*pi*u),0,0)},True,stride=.80/(.40*.42))
    c.bake('attack',.9,keys(dict(corps=[(0,(0,0,0)),(.3,(9,0,0)),(.46,(-14,0,0)),(.62,(-6,0,0)),(1,(0,0,0))],corps_p=[(0,(0,0,0)),(.3,(0,.10,-.07)),(.46,(0,-.20,.03)),(1,(0,0,0))],tete=[(0,(0,0,0)),(.3,(42,0,0)),(.46,(-30,0,0)),(.62,(-18,0,0)),(1,(0,0,0))],f_AvL=[(0,(0,0,0,0)),(.4,(0,-.12,.10,0)),(.52,(0,-.14,0,0)),(1,(0,0,0,0))])),hit=.44); topple(c); c.bake('win',1.2,lambda u:{'corps':(-16*abs(sin(2*pi*u)),0,0),'corps_p':(0,0,.10*abs(sin(2*pi*u))),'tete':(-14,12*sin(2*pi*u),0),'f_AvL':(0,-.08,.26*abs(sin(2*pi*u)),0),'f_AvR':(0,-.08,.22*abs(sin(2*pi*u)),0)},True); return c

def _oiseau(c,b,hd,col,ch,z,k,wing,beak='#f0a030',iris='#f0602a'):
    """corps d'oiseau en vol : ailes en trois segments"""
    pass

@perso
def pigeon():
    c=Char('pigeon'); gr='#8d95a8'; b=c.bone('corps','root',(0,0,.42)); hd=c.bone('tete',b,(0,-.20,.52)); w=lambda p:(lambda f:[(b,1-f),(hd,f)])(min(1,max(0,(-.16-p[1])/.10)))
    c.add(tube([(0,.36,.42),(0,.2,.41),(0,0,.40),(0,-.16,.46),(0,-.25,.58),(0,-.27,.66)],[.06,.15,.215,.185,.12,.10],16,16),gr,w,colf=lambda x,y,z:mix(gr,'#4a9a7a' if z<.60 else '#7a5ab0',.55) if z>.52 and y<-.12 else gr)
    # veste de survêt'
    v=tube([(0,.17,.41),(0,0,.40),(0,-.13,.445),(0,-.185,.50)],[.178,.232,.215,.175],18,10,cap='open'); c.add(v,'#ffffff',b,.45,team=True); [c.add(tube([(s*.155,.15,.47),(s*.21,0,.48),(s*.185,-.12,.53)],.013,5,8),'#fffaf0',b) for s in (1,-1)]; c.add(tube([(0,-.31,.57),(0,-.34,.46),(0,-.28,.30),(0,-.15,.20)],.009,5,10),'#fffaf0',b)
    c.add(sph(.135,.135,.13,14,10).at(0,-.30,.71),gr,hd); c.skin=c.parts[-1][0]; c.meta['skin']=gr; c.eyes(.07,-.385,.735,.05,'#f0602a',mix(gr,'#3a3f50',.4),16,bone=hd); c.add(tube([(0,-.41,.70),(0,-.50,.68),(0,-.535,.65)],[.042,.03,.008],8,6),'#e8a03a',hd,.4); [c.add(sph(.022,seg=7,ring=5).at(s*.016,-.43,.725),'#fffaf0',hd) for s in (1,-1)]
    c.add(sph(.142,.145,.085,16,7,0,92).at(0,-.285,.77),'#ffffff',hd,.6,team=True); c.add(sph(.11,.11,.014,12,5).rot('x',6).at(0,-.42,.772),'#fffaf0',hd); c.add(torus(.125,.013,18,5).rot('x',55).at(0,-.28,.585),'#e8b93a',b,.2,.95); c.add(cyl(.035,.012,.004,10).rot('x',70).at(0,-.395,.50),'#e8b93a',b,.2,.95)
    for s in (1,-1):
        a1=c.bone(f'aile{s}',b,(s*.17,-.02,.50)); a2=c.bone(f'plume{s}',a1,(s*.44,-.02,.52)); wf=lambda p,s=s:(lambda f:[(a1,1-f),(a2,f)])(min(1,max(0,(abs(p[0])-.38)/.12)))
        c.add(tube([(s*.13,-.02,.49),(s*.30,-.08,.52),(s*.46,-.05,.53),(s*.68,.04,.52),(s*.80,.12,.51)],[.05,.045,.035,.022,.006],8,14),gr,wf)
        for i in range(9): x=.20+i*.066; l=.23+.05*sin(i*.45)+(.06 if i>5 else 0); c.add(tube([(s*x,-.05+.012*i,.515),(s*(x+.015+i*.006),.12+.02*i,.505),(s*(x+.03+i*.014),l+.03*i*.5,.50)],[.03,.042,.012],6,6,flat=.22),mix(gr,'#2f3442',.75 if i>5 else .12*(i%2)+(.4 if i in(2,3) else 0)),wf)
        c.leg(f'P{s}',b,(s*.07,.05,.28),(s*.07,.05,.03),(.03,.018,.015),'#e07a6a',pole=(0,1,0),seg=6); [c.add(tube([(s*.07,.05,.02),(s*.07+d_*.05,.05-.08*(1-abs(d_)*.2),.012)],[.014,.006],5),'#e07a6a',f't_P{s}') for d_ in (-1,0,1)]
    [c.add(tube([(x*.4,.30,.43),(x,.47,.41),(x*1.4,.60,.40)],[.03,.045,.012],6,5,flat=.25),mix(gr,'#2f3442',.6 if i%2 else .3),b) for i,x in enumerate((-.10,-.05,0,.05,.10))]
    c.meta['muzzle']=['corps',0,.10,.2]; c.meta['fly']=1
    def fl(per,amp,tilt):
        def f(u):
            a=2*pi*u; d_=amp*cos(a); p={'corps':(tilt,0,0),'rootp':(0,0,-.045*sin(a)*amp/50),'tete':(-tilt*.8,0,0),'blink':0,'f_P1':(0,.16,.10,40),'f_P-1':(0,.16,.10,40),'legfree':1}
            for s in (1,-1): p[f'aile{s}']=(8*sin(a),-s*(d_+4),s*8*sin(a)); p[f'plume{s}']=(0,-s*(amp*.75*cos(a-1.0)-8),s*-6)
            return p
        return f
    c.bake('idle',.5,fl(1,48,-22),True); c.bake('walk',.40,fl(1,54,4),True,stride=1); f0=fl(1,48,-10)
    c.bake('attack',.8,lambda u:{**f0((u*2)%1),'corps':(-10-22*sin(pi*min(1,u/.45))*(u<.45)+(12*sin(pi*(u-.45)/.55) if u>.45 else 0),0,0),'rootp':(0,0,.10*sin(pi*u))},hit=.45); c.bake('dead',.8,lambda u:{**fl(1,48,0)(0),'root':(0,170*min(1,u*1.3),200*u),'rootp':(0,0,.25*(1-u)**2-.25),'aile1':(0,50*u,0),'aile-1':(0,-50*u,0),'blink':1}); return c

@perso
def grenouille():
    c=Char('grenouille'); gn='#5fb83a'; b=c.bone('corps','root',(0,.05,.24)); ta=c.bone('langue',b,(0,-.26,.33)); 
    c.add(sph(1,1,1,20,13).fn(lambda x,y,z:(.24*x*(1+.10*y),.27*y+.02,.27+.17*z*(1-.25*y)+(-.10*y))),gn,b,.35,colf=lambda x,y,z:mix(gn,'#f0f3b0',min(1,max(0,(.235-z+(.05 if y<-.1 else 0))/.06)))); c.skin=c.parts[-1][0]; c.meta['skin']=gn
    [c.add(sph(r,r,r*.35,8,5).at(x,y,z),'#3a8a2a',b,.35) for x,y,z,r in ((.08,.12,.40,.04),(-.10,.06,.42,.035),(.0,.22,.36,.04),(-.04,-.02,.44,.025))]
    [c.add(sph(.085,seg=12,ring=8).at(s*.115,-.14,.45),gn,b,.35) for s in (1,-1)]; c.eyes(.115,-.175,.47,.072,'#f0b020',gn,38,bone=b,pr=1.05); 
    P=[]; bv=c.bvh(c.skin); 
    for a in np.linspace(-1,1,9): h=bv.ray_cast(Vector((.19*a,-2,.315+.045*a*a)),Vector((0,1,0))); P.append(h[0][:])
    c.add(tube(P,.011,6),'#2a5a1c',b); c.add(tube([(0,-.20,.325),(0,-.27,.33)],[.03,.03],7),'#e8607a',ta,.3); c.add(sph(.045,.05,.03,9,6).at(0,-.30,.33),'#e8607a',ta,.3); c.parts.pop(); c.parts.pop()
    # couronne de papier et cape serviette
    c.add(torus(.105,.02,16,5).at(0,-.02,.475),'#ffffff',b,.5,team=True); [c.add(cone(.028,.075,6).at(.105*cos(a),-.02+.105*sin(a),.52),'#ffffff',b,.5,team=True) for a in np.linspace(0,2*pi,8)[:-1]]
    for s in (1,-1):
        c.leg(f'Av{"L" if s>0 else "R"}',b,(s*.17,-.12,.24),(s*.20,-.17,.03),(.05,.038,.03),gn,pole=(s*.6,.6,0),seg=7); c.leg(f'Ar{"L" if s>0 else "R"}',b,(s*.17,.18,.24),(s*.27,.08,.03),(.085,.07,.032),gn,pole=(s*1.,-.3,.6),seg=8)
        for id,x,y,l in ((f'Av{"L" if s>0 else "R"}',.20,-.17,.09),(f'Ar{"L" if s>0 else "R"}',.27,.08,.15)): [c.add(tube([(s*x,y,.022),(s*x+d_*l*.55,y-l*(1-.2*abs(d_)),.014)],[.022,.014],6),gn,'t_'+id,.35) or None for d_ in (-1,0,1)]; [c.add(sph(.02,.02,.012,7,4).at(s*x+d_*l*.6,y-l*(1.05-.2*abs(d_)),.014),'#a8d860','t_'+id,.35) for d_ in (-1,0,1)]
    c.meta['muzzle']=['corps',0,-.27,.33]
    c.bake('idle',1.4,lambda u:{'corps_p':(0,0,.012*sin(4*pi*u)),'corps':(-2*sin(4*pi*u),0,0),'blink':bl(u)},True)
    def hop(u):
        g=min(1,max(0,(u-.22)/.56)); air=sin(pi*g); cr=max(0,sin(pi*min(1,u/.24)))*(u<.24)+max(0,sin(pi*(u-.78)/.22))*(u>.78)
        return {'rootp':(0,0,.42*air),'corps_p':(0,0,-.07*cr),'corps':(-24*cos(pi*g)*(0<g<1),0,0),'f_ArL':(0,.26*air,-.06*air,60*air),'f_ArR':(0,.26*air,-.06*air,60*air),'f_AvL':(0,.05*air,.03*air,30*air),'f_AvR':(0,.05*air,.03*air,30*air)}
    c.bake('walk',.55,hop,True,stride=1.7)
    c.bake('attack',.6,keys(dict(corps=[(0,(0,0,0)),(.28,(-14,0,0)),(.46,(12,0,0)),(1,(0,0,0))],corps_p=[(0,(0,0,0)),(.28,(0,.06,-.04)),(.46,(0,-.10,.02)),(1,(0,0,0))],blink=[(0,0),(.3,.0),(.46,.9),(.7,0)])),hit=.45); topple(c,.7); c.bake('win',.7,lambda u:{**hop(u),'root':(0,0,360*min(1,max(0,(u-.22)/.56)))},True); return c

@perso
def rat():
    c=Char('rat'); gr='#7a6a64'; b=c.bone('corps','root',(0,0,.20)); hd=c.bone('tete',b,(0,-.20,.26)); pk='#e8a0a0'
    c.add(tube([(0,.24,.20),(0,.12,.215),(0,-.06,.215),(0,-.20,.25)],[.08,.145,.13,.085],14,12),gr,lambda p:(lambda f:[(b,1-f),(hd,f)])(min(1,max(0,(-.12-p[1])/.1)))); c.add(tube([(0,-.17,.27),(0,-.28,.275),(0,-.40,.24),(0,-.45,.225)],[.10,.105,.055,.03],13,11),gr,hd); c.skin=c.parts[-1][0]; c.meta['skin']=gr
    c.add(sph(.026,seg=8,ring=6).at(0,-.475,.23),pk,hd,.3); c.eyes(.06,-.325,.325,.04,'#d8322c','#5a4c48',18,bone=hd); [c.add(box(.017,.012,.04,.003).at(s*.010,-.445,.185),'#fffaf0',hd,.3) for s in (1,-1)]
    for s in (1,-1):
        c.add(sph(.075,.02,.075,11,8).rot('z',s*18).at(s*.10,-.19,.385),gr,hd); c.add(sph(.052,.02,.052,10,7).rot('z',s*18).at(s*.103,-.20,.385),pk,hd); [c.add(tube([(s*.03,-.44,.23+j*.01),(s*.14,-.46,.24+j*.035)],[.004,.002],4),'#e9e4dc',hd) for j in (-1,0,1)]
    # masque de chantier et sac
    c.add(sph(.112,.11,.075,14,6,0,92).at(0,-.265,.325),'#ffffff',hd,.4,team=True); c.add(torus(.112,.012,16,5).at(0,-.265,.325),'#ffffff',hd,.4,team=True); c.add(sph(.10,.10,.075,11,8).at(0,.05,.335),'#c9a06a',b,.9); [c.add(tube([(s*.10,.0,.33),(s*.135,-.03,.23),(s*.09,-.05,.13)],.013,5,6),'#5a3420',b) for s in (1,-1)]; c.add(extr([(0,-.05),(.09,-.02),(.09,.045),(-.0,.045)],.05,.006).rot('z',90).at(0,.06,.43),'#ffd23e',b,.6)
    quad(c,.085,.12,.17,(.045,.03,.022),gr,lambda x,y,t:c.add(sph(.032,.05,.018,8,5).at(x,y-.02,.02),pk,t),foot=.025,seg=6)
    t1=c.jiggle('q1',b,(0,.26,.20),(0,.2,.0),60,5,45); t2=c.jiggle('q2',t1,(0,.44,.19),(0,.2,.04),45,4,55); c.add(tube([(0,.24,.20),(0,.40,.18),(0,.55,.20),(0,.68,.28)],[.028,.02,.014,.005],6,12),pk,lambda p:(lambda f:[(t1,1-f),(t2,f)])(min(1,max(0,(p[1]-.38)/.12))))
    c.meta['muzzle']=['tete',0,-.45,.23]
    c.bake('idle',1.2,lambda u:{'tete':(8*sin(4*pi*u),0,16*sin(2*pi*u)),'corps_p':(0,0,.006*sin(4*pi*u)),'blink':bl(u),'q1':(0,0,25*sin(2*pi*u))},True)
    c.bake('walk',.30,lambda u:{**gait(u,IDS,.26,.05,.45,GAL),'corps_p':(0,0,.02*sin(2*pi*u)),'corps':(9*sin(2*pi*u+.8),0,0),'q1':(0,0,18*sin(2*pi*u))},True,stride=.26/(.45*.30))
    c.bake('attack',.55,keys(dict(rootp=[(0,(0,0,0)),(.25,(0,.06,0)),(.45,(0,-.16,.09)),(.7,(0,0,0)),(1,(0,0,0))],corps=[(0,(0,0,0)),(.25,(10,0,0)),(.45,(-18,0,0)),(.7,(0,0,0)),(1,(0,0,0))],tete=[(0,(0,0,0)),(.25,(-16,0,0)),(.45,(22,0,0)),(1,(0,0,0))])),hit=.44); topple(c,.6); c.bake('win',.6,lambda u:{'corps':(-38+6*sin(2*pi*u),0,0),'corps_p':(0,0,.07),'f_AvL':(0,-.05,.22+.05*sin(4*pi*u),0),'f_AvR':(0,-.05,.22-.05*sin(4*pi*u),0),'tete':(20,0,10*sin(2*pi*u))},True); return c

@perso
def escargot():
    c=Char('escargot'); sk='#d9b98a'; b=c.bone('corps','root',(0,0,.0)); q_=[c.bone(f'pied{i}','root' if i==0 else 'root',(0,y,0)) for i,y in enumerate((.62,.2,-.2))]; hd=c.bone('tete',b,(0,-.52,.34)); sh=c.bone('coquille',b,(0,.12,.30))
    c.add(tube([(0,.88,.05),(0,.60,.11),(0,.2,.17),(0,-.2,.18),(0,-.50,.24),(0,-.66,.46),(0,-.70,.66)],[.03,.17,.26,.255,.20,.17,.15],18,24,flat=1).fn(lambda x,y,z:(x*1.12,y,max(.0,z))),sk,lambda p:(lambda f:[('corps',1-f),(hd,f)])(min(1,max(0,(p[2]-.26)/.18))) if p[1]<-.42 else [('corps',1)],.35,colf=lambda x,y,z:mix(sk,'#8a6238',.5*(.5+.5*sin(y*46)) if z<.10 else .12*(.5+.5*sin(y*60+x*50))))
    c.add(sph(.19,.18,.18,16,11).at(0,-.73,.70),sk,hd,.35); c.skin=c.parts[-1][0]; c.meta['skin']=sk; smile(c,0,.645,.09,.05,bone=hd); cheeks(c,.12,.68,.04,bone=hd); [c.add(tube([(s*.05,-.86,.60),(s*.07,-.95,.57)],[.022,.03],7),sk,hd,.35) for s in (1,-1)]
    st=c.jiggle('tiges',hd,(0,-.70,.84),(0,-.03,.36),90,6,30); [c.add(tube([(s*.075,-.70,.82),(s*.115,-.72,1.0),(s*.125,-.74,1.12)],[.045,.034,.04],8,8),sk,st,.35) for s in (1,-1)]; c.eyes(.125,-.755,1.20,.088,'#5a8a3a',sk,30,bone=st); [c.add(sph(.095,seg=11,ring=8).at(s*.125,-.715,1.19),sk,st,.35) for s in (1,-1)]
    # coquille spirale blindée
    n=q(76); P=[]; R_=[]
    for i in range(n): t=i/(n-1); a=t*2*pi*2.6-.9; r=.44*math.exp(-1.35*t); P.append((.24*t*0,.16+r*cos(a)*.98,.62+r*sin(a)*-.98)); R_.append(.30*math.exp(-1.15*t)+.02)
    for s in (1,-1): c.add(tube([(p[0]+s*(.02+.21*i/n),p[1],p[2]) for i,p in enumerate(P)],R_,12),'#7a8496',sh,.35,.8,colf=lambda x,y,z:mix('#8a94a8','#5a6274',.5+.5*sin(16*math.atan2(z-.62,y-.16)+18*math.hypot(y-.16,z-.62))))
    [c.add(sph(.035,seg=8,ring=6).at(s*(.20),.16+.50*cos(a),.62+.50*sin(a)),'#e8b93a',sh,.25,.95) for s in (1,-1) for a in np.linspace(0,2*pi,13)[:-1]]; [c.add(cone(.07,.20,9).rot('x',-(a*180/pi)+90 if False else 0).at(0,0,.10).rot('x',90-math.degrees(a)).at(0,.16+.66*cos(a),.62+.66*sin(a)),'#cfd6e0',sh,.2,.95) for a in (.5,1.05,1.6,2.15,2.7)]
    c.add(box(.10,.30,.30,.03).at(.36,.16,.62) if False else cyl(.17,.03,.01,22).rot('y',90).at(.335,.16,.62),'#ffffff',sh,.4,team=True); c.add(cyl(.17,.03,.01,22).rot('y',90).at(-.335,.16,.62),'#ffffff',sh,.4,team=True); [c.add(extr(star(.11,.05),.02,.004).rot('z',90).at(s*.356,.16,.62),'#ffe9a8',sh,.3,.5) for s in (1,-1)]
    # tourelle de char
    c.add(cyl(.17,.12,.03,16).at(0,.10,1.22),'#5a6274',sh,.35,.8); c.add(sph(.13,.13,.10,14,7,0,95).at(0,.10,1.28),'#8a94a8',sh,.3,.85); c.add(tube([(0,.04,1.29),(0,-.42,1.33)],[.05,.045],10),'#5a6274',sh,.3,.85); c.add(tube([(0,-.36,1.325),(0,-.46,1.333)],.065,10,cap='flat'),'#3a4050',sh,.3,.85)
    c.meta['muzzle']=['coquille',0,-.48,1.33]; ret=dict(tete_p=(0,.50,-.05),corps_p=(0,0,0))
    c.bake('idle',2.6,lambda u:{'tete':(3*sin(2*pi*u),0,8*sin(2*pi*u)),'coquille':(0,1.5*sin(2*pi*u),0),'coquille_p':(0,0,.012*sin(4*pi*u)),'blink':bl(u)},True)
    c.bake('walk',1.2,lambda u:{'corps_p':(0,-.035*sin(2*pi*u),0),'tete_p':(0,-.05*sin(2*pi*u+.8),.015*sin(4*pi*u)),'tete':(4*sin(2*pi*u),0,4*sin(2*pi*u)),'coquille':(2.5*sin(2*pi*u),2*sin(2*pi*u),0)},True,stride=.75)
    c.bake('attack',1.1,keys(dict(coquille=[(0,(0,0,0)),(.35,(3,0,0)),(.45,(-13,0,0)),(.6,(3,0,0)),(1,(0,0,0))],coquille_p=[(0,(0,0,0)),(.45,(0,.10,.02)),(.62,(0,0,0)),(1,(0,0,0))],tete=[(0,(0,0,0)),(.35,(12,0,0)),(.45,(-12,0,0)),(1,(0,0,0))],blink=[(0,0),(.35,.8),(.6,.8),(.75,0)])),hit=.42)
    c.bake('special',1.0,lambda u:{'tete_p':(0,.42+.01*sin(4*pi*u),-.20),'tete':(20,0,0),'blink':1,'coquille_p':(0,0,-.10+.008*sin(4*pi*u))},True); topple(c,1.0,extra=dict(rootp=[(0,(0,0,0)),(.6,(-.2,0,.35)),(1,(-.2,0,.35))])); return c

@perso
def coq():
    c=Char('coq'); rd='#d8322c'; or_='#e8963a'; b=c.bone('corps','root',(0,.04,.48)); hd=c.bone('tete',b,(0,-.16,.72)); w=lambda p:(lambda f:[(b,1-f),(hd,f)])(min(1,max(0,(p[2]-.64)/.16)) if p[1]<0 else 0)
    c.add(tube([(0,.32,.62),(0,.18,.54),(0,.0,.50),(0,-.13,.60),(0,-.18,.78),(0,-.19,.96)],[.08,.19,.235,.19,.125,.10],18,20),or_,w,colf=lambda x,y,z:mix('#8a2a1a','#f2b040',min(1,max(0,(z-.45)/.4)))); 
    for r_,z,n in ((.17,.74,11),(.145,.82,10),(.12,.90,9)): [c.add(tube([(r_*.75*cos(a),-.17+r_*.75*sin(a),z+.05),(r_*1.15*cos(a),-.17+r_*1.15*sin(a),z-.06),(r_*1.25*cos(a),-.17+r_*1.25*sin(a),z-.16)],[.025,.032,.006],5,5,flat=.5),'#ffc84a' if i%2 else '#f2a030',w,.7) for i,a in enumerate(np.linspace(0,2*pi,n+1)[:-1])]
    c.add(sph(.115,.12,.115,14,10).at(0,-.20,1.0),'#f2b040',hd); c.skin=c.parts[-1][0]; c.meta['skin']='#f2b040'; c.eyes(.062,-.27,1.03,.048,'#3a8ad8','#d8322c',20,bone=hd); c.add(tube([(0,-.29,.99),(0,-.38,.985),(0,-.43,.95)],[.042,.032,.006],8,6),'#ffd23e',hd,.35); [c.add(sph(.03,.02,.055,8,6).at(s*.028,-.30,.89),rd,hd,.5) for s in (1,-1)]
    cb=c.jiggle('crete',hd,(0,-.18,1.09),(0,.06,.16),150,9,25); [c.add(sph(.03,.055,.075,8,6).at(0,-.27+i*.062,1.12+.04*sin(i*.9)),rd,cb,.5) for i in range(5)]
    c.add(tube([(0,-.05,.95),(0,-.0,1.02)],.012,5),'#cfd6e0',hd) if False else None
    # batterie et bobines Tesla
    c.add(box(.24,.20,.16,.02).at(0,.12,.76),'#ffffff',b,.35,team=True); c.add(box(.25,.21,.04,.01).at(0,.12,.80),'#33363f',b); 
    for s in (1,-1): c.add(cyl(.022,.18,.004,9).at(s*.07,.12,.92),'#33363f',b); [c.add(torus(.034,.010,12,5).at(s*.07,.12,.86+i*.028),'#d8763a',b,.25,.95) for i in range(5)]; c.add(sph(.042,seg=12,ring=8).at(s*.07,.12,1.03),'#8fe8ff',b,.1,emit=.9)
    c.add(torus(.205,.018,20,5).rot('x',30).at(0,.02,.62),'#5a3420',b)
    for i,x in enumerate((-.12,-.06,0,.06,.12)): tb=c.jiggle(f'q{i}',b,(x*.4,.30,.66),(x,.20,.18),70,6,35) if i%2==0 else f'q{i-1}'; c.add(tube([(x*.3,.26,.62),(x*.8,.42,.92),(x*1.2,.62,.98),(x*1.5,.76,.80),(x*1.5,.80,.62)],[.03,.05,.05,.04,.008],7,11,flat=.4),['#1f6a5a','#2a8a8a','#1f4a7a','#2a8a8a','#1f6a5a'][i],tb,.35)
    for s in (1,-1):
        a1=c.bone(f'aile{s}',b,(s*.18,-.02,.64)); c.add(sph(.05,.17,.13,10,8).rot('x',12).at(s*.215,.08,.58),'#b5451f',a1); [c.add(tube([(s*.235,.0+i*.03,.60-i*.02),(s*.245,.14+i*.03,.54-i*.03),(s*.235,.26+i*.02,.50-i*.03)],[.03,.035,.008],5,5,flat=.4),'#8a2a1a' if i%2 else '#1f6a5a',a1) for i in range(4)]
        c.leg(f'P{s}',b,(s*.10,.05,.38),(s*.10,.0,.05),(.075,.035,.025),'#ffc84a',pole=(0,1,0),seg=8); [c.add(tube([(s*.10,.0,.03),(s*.10+d_*.07,-.12+.03*abs(d_),.018)],[.024,.008],6),'#ffc84a',f't_P{s}') for d_ in (-1,0,1)]; c.add(tube([(s*.10,.0,.04),(s*.10,.08,.02)],[.022,.006],5),'#ffc84a',f't_P{s}')
    c.meta['muzzle']=['tete',0,-.42,1.0]
    def wk(u): p={}; p.update({f'f_P{s}':gait(u,(k,),.40,.13,.52)['f_'+k] for s,k in ((1,'AvL'),(-1,'AvR'))}); a=4*pi*u; return {**p,'corps_p':(.02*sin(2*pi*u),0,.018*cos(a)),'corps':(4,3*sin(2*pi*u),4*sin(2*pi*u)),'tete_p':(0,-.05*sin(a),0),'tete':(-4+8*sin(a),0,0),'aile1':(0,-6-5*sin(a),0),'aile-1':(0,6+5*sin(a),0)}
    c.bake('idle',2.0,lambda u:{'tete':(6*sin(4*pi*u),14*sin(2*pi*u),24*(1/(1+math.exp(-14*sin(2*pi*u)))-.5)),'corps_p':(0,0,.01*sin(4*pi*u)),'blink':bl(u)},True); c.bake('walk',.62,wk,True,stride=.40/(.52*.62))
    c.bake('attack',1.1,keys(dict(corps=[(0,(0,0,0)),(.32,(14,0,0)),(.48,(-30,0,0)),(.74,(-28,0,0)),(1,(0,0,0))],tete=[(0,(0,0,0)),(.32,(26,0,0)),(.48,(-34,0,0)),(.74,(-30,0,0)),(1,(0,0,0))],aile1=[(0,(0,0,0)),(.32,(0,0,0)),(.48,(0,-85,20)),(.6,(0,-60,20)),(.72,(0,-85,20)),(1,(0,0,0))],**{'aile-1':[(0,(0,0,0)),(.32,(0,0,0)),(.48,(0,85,-20)),(.6,(0,60,-20)),(.72,(0,85,-20)),(1,(0,0,0))]},corps_p=[(0,(0,0,0)),(.32,(0,.02,-.07)),(.48,(0,.0,.05)),(.74,(0,0,.04)),(1,(0,0,0))],blink=[(0,0),(.32,0),(.46,1),(.76,1),(.86,0)])),hit=.48); topple(c,.8); return c

@perso
def dragon():
    c=Char('dragon'); ye='#f4c04a'; ru='#d98a2e'; b=c.bone('corps','root',(0,.1,.75)); hd=c.bone('tete',b,(0,-.52,1.02)); jw=c.bone('machoire',hd,(0,-.62,1.08))
    w=lambda p:(lambda f:[(b,1-f),(hd,f)])(min(1,max(0,(-.34-p[1])/.22)))
    c.add(tube([(0,.48,.62),(0,.30,.66),(0,.05,.68),(0,-.22,.78),(0,-.42,.96),(0,-.54,1.10)],[.14,.27,.33,.27,.175,.15],20,22),ye,w,.4,colf=lambda x,y,z:mix(ye,'#fff0c0',min(1,max(0,(.62-z+max(0,-y)*.55)/.10)))); 
    [c.add(sph(r,r*.8,r,9,7).at(x,y,z),'#e8a838',b,.4) for x,y,z,r in ((.26,.1,.82,.05),(.29,-.05,.72,.04),(-.27,.12,.80,.055),(-.30,-.02,.70,.035),(.2,.32,.78,.04),(-.2,.34,.76,.04))]
    c.add(sph(.215,.22,.19,18,12).at(0,-.66,1.20),ye,hd,.4); c.skin=c.parts[-1][0]; c.meta['skin']=ye; c.add(tube([(0,-.74,1.17),(0,-.90,1.15),(0,-1.0,1.135)],[.16,.135,.115],14,7),ye,hd,.4); [c.add(sph(.03,.025,.03,8,6).at(s*.055,-1.095,1.19),'#8a4a1a',hd) for s in (1,-1)]; c.add(tube([(0,-.70,1.055),(0,-.88,1.02),(0,-.99,1.01)],[.12,.11,.085],12,7,flat=.55),mix(ye,'#fff0c0',.5),jw,.4); [c.add(cone(.02,.05,6).at(s*.075,-.93-.05*i,1.075),'#fffaf0',jw,.3) for s in (1,-1) for i in range(2)]
    c.eyes(.10,-.80,1.29,.066,'#c23b2a',ru,30,bone=hd); brows(c,.105,-.835,1.375,ru,.07,.026,16,bone=hd); [c.add(tube([(s*.10,-.56,1.34),(s*.16,-.48,1.47),(s*.15,-.36,1.55)],[.045,.035,.006],8,7),'#fff0c8',hd,.35) for s in (1,-1)]
    # épis dorsaux : pics à raclette
    [c.add(extr([(0,0),(.13,0),(.05,.14)],.05,.012).rot('z',90).at(0,y,z),'#fff0c0',bb,.5) for y,z,bb in ((-.36,1.12,b),(-.20,1.02,b),(-.03,.98,b),(.14,.95,b),(.30,.87,b))]
    c.add(torus(.185,.05,18,7).rot('x',-52).at(0,-.45,.985),'#ffffff',b,.9,team=True); sc_=c.jiggle('foulard',b,(.08,-.36,1.05),(.06,.22,-.06),50,4,50); c.add(tube([(.08,-.38,1.04),(.14,-.22,1.10),(.16,-.04,1.06),(.18,.10,1.10)],[.03,.055,.06,.05],8,9,flat=.35),'#ffffff',sc_,.9,team=True)
    t1=c.jiggle('q1',b,(0,.46,.62),(0,.30,-.02),60,5,40); t2=c.jiggle('q2',t1,(0,.76,.60),(0,.3,.06),45,4,50); c.add(tube([(0,.40,.62),(0,.66,.56),(0,.92,.62),(0,1.14,.76)],[.17,.11,.065,.03],13,16),ye,lambda p:(lambda f:[(t1,1-f),(t2,f)])(min(1,max(0,(p[1]-.66)/.2))),.4); c.add(sph(.07,.10,.12,9,7).at(0,1.18,.80),ru,t2,.4)
    for s in (1,-1):
        a1=c.bone(f'aile{s}',b,(s*.22,.0,.92)); a2=c.bone(f'plume{s}',a1,(s*.62,-.06,1.02)); wf=lambda p:(lambda f:[(a1,1-f),(a2,f)])(min(1,max(0,(abs(p[0])-.52)/.2)))
        A=[(.20,.02,.92),(.62,-.10,1.03),(1.18,.04,.98)]; c.add(tube([(s*x,y,z) for x,y,z in A],[.06,.045,.012],8,14),ru,wf,.45); T=[(1.18,.04,.98),(1.06,.42,.93),(.76,.58,.90),(.46,.55,.88),(.22,.36,.86)]
        [c.add(tube([(s*.62,-.10,1.03),(s*(.62+x)/2,(-.10+y)/2-.01,(1.03+z)/2+.02),(s*x,y,z)],[.026,.02,.007],6,7),ru,wf,.45) for x,y,z in T[1:4]]
        edge=spl([T[0],(1.10,.22,.95),T[1],(.90,.45,.92),T[2],(.61,.50,.90),T[3],(.33,.42,.88),T[4]],q(20)); lead=spl(A[::-1],q(20)); n=len(edge); rg=[lead+(edge-lead)*t+[0,0,1]*np.array([[.04*sin(pi*t)]]) for t in np.linspace(0,1,q(6))]; g=grid([r*[s,1,1] for r in rg],False,False); 
        for dz,fl in ((.006,s>0),(-.006,s<0)): c.add(G(g.V+[0,0,dz],[f[::-1] if fl else f for f in g.F]),'#ffe08a',wf,.5,colf=lambda x,y,z:mix('#ffe08a','#e88a3a',min(1,max(0,(y+.05)*1.3))))
        c.leg(f'P{s}',b,(s*.17,.22,.50),(s*.17,.20,.22),(.10,.06,.05),ye,pole=(0,-1,0),seg=8); [c.add(cone(.022,.07,6).rot('x',70).at(s*.17+d_*.04,.12,.20),'#fff0c8',f't_P{s}') for d_ in (-1,0,1)]
        c.add(tube([(s*.17,-.26,.80),(s*.24,-.42,.70),(s*.19,-.52,.72)],[.05,.04,.03],7,7),ye,b,.4); [c.add(cone(.014,.045,5).rot('x',80).at(s*.19+d_*.02,-.56,.72),'#fff0c8',b) for d_ in (-1,0,1)]
    c.add(sph(.05,.05,.07,9,7).at(0,-.93,1.065),'#ffd23e',jw,.2,emit=.4) ; c.meta['muzzle']=['tete',0,-1.0,1.08]; c.meta['fly']=1
    def fl(amp,tilt):
        def f(u):
            a=2*pi*u; p={'corps':(tilt+3*sin(a),0,0),'rootp':(0,0,-.09*sin(a)),'tete':(-tilt*.7+4*sin(a-.8),0,0),'f_P1':(0,.10,.02,40),'f_P-1':(0,.10,.02,40),'legfree':1,'blink':0,'machoire':(3,0,0)}
            for s in (1,-1): p[f'aile{s}']=(6*sin(a),-s*(amp*cos(a)+6),0); p[f'plume{s}']=(0,-s*(amp*.8*cos(a-1.1)-6),0)
            return p
        return f
    c.bake('idle',1.0,fl(34,-6),True); c.bake('walk',.85,fl(38,6),True,stride=1); f0=fl(34,-6); K=keys(dict(tete=[(0,(0,0,0)),(.3,(-34,0,0)),(.45,(26,0,0)),(.7,(22,0,0)),(1,(0,0,0))],machoire=[(0,(3,0,0)),(.3,(4,0,0)),(.43,(34,0,0)),(.7,(32,0,0)),(.85,(3,0,0)),(1,(3,0,0))],corps=[(0,(-6,0,0)),(.3,(-20,0,0)),(.45,(6,0,0)),(1,(-6,0,0))])); c.bake('attack',1.1,lambda u:{**f0(u),**K(u)},hit=.45)
    c.bake('dead',.9,lambda u:{**f0(0),'root':(0,160*min(1,u*1.2),120*u),'rootp':(0,0,-.5*u*u),'aile1':(0,55*u,0),'aile-1':(0,-55*u,0),'blink':1}); return c

@perso
def gargouille():
    c=Char('gargouille'); c.human(.42,.86,.27,.92,arm=(.24,.23),hipw=.13,foot=.08); st='#7d8794'; dk='#5a6370'; ps=dict(rough=.85,noise=.05); c.meta['skin']=st
    pants(c,st,(.125,.10,.075,.07),.21,.175,**ps); t=torso(c,[(.38,.20,.17),(.5,.235,.2,0,-.02),(.66,.28,.22,0,-.02),(.80,.28,.19),(.90,.19,.14),(.96,.12,.11)],st,18,**ps); [c.decal(t,[(.07*sin(a),.05*cos(a)) for a in np.linspace(0,2*pi,10)[:-1]],s*.09,.74,'#98a2b0','chest',.018,3) for s in (1,-1)]
    for S,s in S2: c.limb(S,'arm',(.09,.082,.075,.06),st,**ps); c.add(sph(.105,seg=10,ring=7).at(c.P('arm'+S)),st,'arm'+S,.85); c.hand(S,dk,1.25,open_=True,rough=.85); M,p,_=c.hframe(S); [c.add(cone(.018,.06,6).rot('x',180).at(-.024*1.25*s,y,-.24).m(M).at(p),'#e6dcc0','hand'+S) for y in (-.085,0,.085)]; a=c.P('foot'+S); c.add(sph(.09,.13,.06,10,6).at(a[0],-.05,.055),dk,'foot'+S,.85); [c.add(cone(.022,.08,6).rot('x',95).at(a[0]+d_*.05,-.19,.04),'#e6dcc0','foot'+S) for d_ in (-1,0,1)]
    c.head(.23,.215,.21,1.12,st,.92); c.eyes(.09,-.18,1.15,.058,'#ff8a20',dk,16,white='#ffe07a'); c.add(tube([(0,-.17,1.07),(0,-.26,1.05)],[.13,.10],12,5),st,'head',.85); smile(c,0,1.0,.09,.05); [c.add(cone(.02,.06,6).at(s*.06,-.345,1.055),'#e6dcc0','head',.4) for s in (1,-1)]; brows(c,.09,-.205,1.225,dk,.08,.036,26)
    [c.add(sph(.024,.015,.018,7,5).at(s*.035,-.355,1.10),'#2f3540','head') for s in (1,-1)]
    for _,s in S2: c.add(tube([(s*.12,-.02,1.27),(s*.21,0,1.38),(s*.17,-.05,1.52)],[.055,.045,.008],8,8),dk,'head',.8); c.add(tube([(s*.2,.02,1.14),(s*.33,.05,1.21),(s*.40,.06,1.27)],[.05,.05,.006],7,6,flat=.4),st,'head',.85)
    c.add(torus(.17,.035,18,6).rot('x',12).at(0,-.01,.95),'#ffffff','chest',.6,team=True); c.add(sph(.05,seg=10,ring=7).at(0,-.19,.89),'#e8b93a','chest',.25,.95); blob(c,[(.22,.02,.95,1),(.27,.08,.90,.8),(-.12,.18,.80,.9)],.05,'#6a9a3a','chest')
    t1=c.jiggle('q1','hips',(0,.14,.42),(0,.26,-.12),60,5,40); c.add(tube([(0,.12,.44),(0,.32,.32),(0,.52,.36),(0,.62,.52)],[.07,.045,.03,.02],8,11),st,t1,.85); c.add(extr([(0,-.03),(.08,.03),(0,.13),(-.08,.03)],.04,.01).at(0,.62,.55),dk,t1)
    for _,s in S2:
        a1=c.bone(f'aile{s}','chest',(s*.10,.14,.84)); a2=c.bone(f'plume{s}',a1,(s*.46,.20,1.02)); wf=lambda p:(lambda f:[(a1,1-f),(a2,f)])(min(1,max(0,(abs(p[0])-.38)/.18)))
        A=[(.08,.14,.84),(.46,.20,1.05),(.98,.26,1.12)]; T=[(.98,.26,1.12),(.86,.26,.74),(.56,.24,.56),(.26,.20,.56)]; c.add(tube([(s*x,y,z) for x,y,z in A],[.05,.042,.012],8,12),dk,wf,.85); [c.add(tube([(s*.46,.20,1.05),(s*x,y,z)],[.026,.008],6),dk,wf,.85) for x,y,z in T[1:]]
        edge=spl([T[0],(.88,.26,.92),T[1],(.70,.25,.70),T[2],(.41,.22,.61),T[3]],q(16)); lead=spl(A[::-1],q(16)); g=grid([(lead+(edge-lead)*t)*[s,1,1] for t in np.linspace(0,1,q(5))],False,False)
        for dy,fl in ((.006,s<0),(-.006,s>0)): c.add(G(g.V+[0,dy,0],[f[::-1] if fl else f for f in g.F]),'#8b95a4',wf,.85)
    c.meta['muzzle']=['handR',0,0,0]; c.meta['fly']=1
    B=dict(hR=(-.34,-.24,-.16),hL=(.34,-.24,-.16),wR=(-20,0,0),wL=(-20,0,0),fL=(.16,.10,.10,40,8),fR=(-.16,.16,.06,44,-8),head=(0,0,0)); anims(c,B); c.pose0=B
    def fl(amp,tilt):
        def f(u):
            a=2*pi*u; p={**B,'rootp':(0,0,-.08*sin(a)),'chest':(tilt,0,0),'head':(-tilt*.8+3*sin(a-.8),0,0),'blink':0,'hR':(-.36,-.22,-.16+.02*sin(a-.6)),'hL':(.36,-.22,-.16+.02*sin(a-.6)),'fL':(.16,.10,.10+.03*sin(a-.8),40,8),'fR':(-.16,.16,.06+.03*sin(a-.8),44,-8)}
            for s in (1,-1): p[f'aile{s}']=(0,-s*(amp*cos(a)+4),s*(20*sin(a)+14)); p[f'plume{s}']=(0,-s*(amp*.7*cos(a-1.1)-6),s*10*sin(a-.8))
            return p
        return f
    c.bake('idle',.9,fl(36,8),True); c.bake('walk',.75,fl(42,26),True,stride=1); f0=fl(36,8); K=keys(dict(hR=[(0,(-.36,-.22,-.16)),(.3,(-.42,.02,.26)),(.46,(.0,-.46,-.10)),(.62,(.08,-.40,-.22)),(1,(-.36,-.22,-.16))],hL=[(0,(.36,-.22,-.16)),(.3,(.42,.02,.26)),(.46,(-.0,-.42,-.16)),(.62,(-.06,-.38,-.26)),(1,(.36,-.22,-.16))],chest=[(0,(8,0,0)),(.3,(-16,0,0)),(.46,(34,0,0)),(1,(8,0,0))],rootp=[(0,(0,0,0)),(.3,(0,.10,.12)),(.46,(0,-.24,-.12)),(1,(0,0,0))],head=[(0,(-6,0,0)),(.46,(-28,0,0)),(1,(-6,0,0))])); c.bake('attack',.9,lambda u:{**f0(u),**K(u)},hit=.45); c.bake('dead',.8,lambda u:{**f0(.25),'root':(-90*min(1,u*1.4),0,60*u),'rootp':(0,0,-.3*u*u),'blink':1}); return c

@perso
def montgolfiere():
    c=Char('montgolfiere'); b=c.bone('nacelle','root',(0,0,1.0)); en=c.bone('ballon','root',(0,0,1.5)); 
    prof=[(.10,1.02),(.16,1.10),(.40,1.35),(.60,1.65),(.66,1.92),(.58,2.22),(.38,2.43),(.12,2.52),(.001,2.525)]; n=q(24); P=spl(prof,q(18)); cols=None
    for k in range(12):
        a0=2*pi*k/12; rg=[np.array([(max(r,.001)*(1+.045*sin(pi*j/4))*cos(a0+2*pi/12*j/4),max(r,.001)*(1+.045*sin(pi*j/4))*sin(a0+2*pi/12*j/4),z) for j in range(5)]) for r,z in P]; g=grid(rg,False,False); c.add(G(g.V,[f[::-1] for f in g.F] if False else g.F),'#ffffff' if k%2 else '#fff3dc',en,.5,team=bool(k%2))
    c.add(torus(.665,.03,30,6).at(0,0,1.90),'#e8b93a',en,.35,.8); [c.add(tube([(.68*cos(a),.68*sin(a),1.88),(.70*cos(a+.13),.70*sin(a+.13),1.78),(.68*cos(a+.26),.68*sin(a+.26),1.88)],.02,5,6),'#e8b93a',en,.35,.8) for a in np.linspace(0,2*pi,25)[:-1]]; c.add(sph(.05,seg=8,ring=6).at(0,0,2.55),'#e8b93a',en,.3,.9)
    # visage peint sur l'enveloppe
    c.add(sph(.10,.05,.10,12,8).at(0,0,0),'#ffffff',en) if False else None
    c.add(torus(.105,.02,16,5).at(0,0,1.03),'#5a3420',en)
    c.add(loft([(.42,.17,.17),(.46,.20,.20),(.60,.225,.225),(.72,.235,.235)],20,3,3.4),'#b07a3e',b,.95); [c.add(loft([(z-.016,.20+.05*(z-.42),.20+.05*(z-.42)),(z,.225+.06*(z-.42),.225+.06*(z-.42)),(z+.016,.20+.05*(z-.42),.20+.05*(z-.42))],20,1,3.4),'#8d5b28',b,.95) for z in (.48,.54,.60,.66)]; c.add(loft([(.705,.235,.235),(.73,.262,.262),(.755,.235,.235)],20,2,3.4),'#6b3f22',b,.6)
    [c.add(tube([(sx*.19,sy*.19,.72),(sx*.09,sy*.09,1.04)],.011,5),'#e9dcc0',b) for sx in (1,-1) for sy in (1,-1)]; c.add(cyl(.05,.10,.012,12).at(0,.0,.99),'#6d7482',b,.3,.9); fb=c.bone('feu',b,(0,0,1.03)); c.add(tube([(0,0,1.02),(0,0,1.12),(0,0,1.24)],[.05,.04,.004],8,7),'#ffb52e',fb,.4,emit=1)
    [c.add(sph(.05,.05,.075,9,7).at(sx*.25,sy*.12,.52),'#c9a06a',b,.95) for sx in (1,-1) for sy in (1,-1)]
    # aviateur : buste dans la nacelle
    pi_=c.bone('pilote',b,(0,0,.70)); hd=c.bone('tete',pi_,(0,-.02,.90)); c.add(loft([(.62,.12,.10),(.76,.135,.115),(.86,.10,.085),(.90,.05,.05)],14,3),'#6b3f22',pi_,.5); c.head(.125,.12,.125,1.0,'#f0b893',.9,bone=hd,y=-.03); c.meta['skin']='#f0b893'; c.eyes(.048,-.125,1.005,.034,'#3a6ea8','#f0b893',38,bone=hd); nose(c,-.17,.97,.024,'#e88a66',bone=hd); mustache(c,-.155,.94,'#3a2418',.07,.018,.03,bone=hd); c.add(sph(.133,.13,.13,16,8,0,88).at(0,-.02,1.015),'#6b3f22',hd,.5); [c.add(torus(.034,.012,12,5).rot('x',75).at(s*.045,-.125,1.085),'#e8b93a',hd,.25,.9) for s in (1,-1)]; [c.add(tube([(s*.12,-.02,.83),(s*.19,-.10,.76),(s*.20,-.20,.755)],[.035,.032,.03],7,6),'#6b3f22',pi_,.5) for s in (1,-1)]; [c.add(sph(.036,seg=8,ring=6).at(s*.20,-.235,.765),'#5a3420',pi_) for s in (1,-1)]
    ec=c.jiggle('echarpe',pi_,(0,.06,.88),(.03,.24,-.02),45,4,50); c.add(torus(.065,.025,12,6).at(0,-.01,.885),'#d8322c',pi_); c.add(tube([(0,.05,.885),(.03,.18,.90),(.05,.30,.86)],[.02,.035,.03],6,6,flat=.4),'#d8322c',ec)
    en2=c.bone('enclume',b,(0,0,.34)); e=lambda g:g.at(0,0,.22); c.add(e(box(.16,.12,.05,.012)),'#4a5060',en2,.4,.85); c.add(e(box(.09,.08,.08,.012).at(0,0,.055)),'#4a5060',en2,.4,.85); c.add(e(box(.24,.13,.07,.015).at(0,0,.12)),'#5a6274',en2,.35,.9); c.add(e(cone(.05,.13,10).rot('y',90).at(.18,0,.125)),'#5a6274',en2,.35,.9); c.add(tube([(0,0,.38),(0,0,.44)],.014,5),'#e9dcc0',en2)
    c.meta['muzzle']=['nacelle',0,0,.25]; c.meta['fly']=1
    fl=lambda k:lambda u:{'rootp':(0,0,.05*sin(2*pi*u)),'ballon':(2*sin(2*pi*u),2*cos(2*pi*u),0),'nacelle':(4*k*sin(2*pi*u-.6),3*cos(2*pi*u-.6),0),'tete':(4*sin(2*pi*u),0,18*sin(2*pi*u)),'feu':(0,0,360*u),'feu_p':(0,0,.02*sin(8*pi*u)),'blink':bl(u)}
    c.bake('idle',2.4,fl(1),True); c.bake('walk',2.0,lambda u:{**fl(1.3)(u),'root':(4,0,0)},True,stride=1); f0=fl(1); K=keys(dict(enclume_p=[(0,(0,0,0)),(.3,(0,0,.03)),(.40,(0,0,-.10)),(.41,(0,0,.18)),(.85,(0,0,.18)),(1,(0,0,0))],pilote=[(0,(0,0,0)),(.38,(24,0,0)),(.7,(18,0,0)),(1,(0,0,0))],nacelle_p=[(0,(0,0,0)),(.45,(0,0,.07)),(.7,(0,0,-.02)),(1,(0,0,0))])); c.bake('attack',1.2,lambda u:{**f0(u),**K(u)},hit=.40); c.bake('dead',1.0,lambda u:{'root':(20*u,30*u,140*u),'rootp':(0,0,-.5*u*u),'ballon':(20*u,20*u,0),'blink':1}); return c

@perso
def catapulte():
    c=Char('catapulte'); wo='#a5713c'; dk='#7a4f28'; b=c.bone('chassis','root',(0,0,.30)); ar=c.bone('bras',b,(0,.05,.72)); ro=[]
    for i,(x,y) in enumerate(((.42,-.42),(-.42,-.42),(.42,.46),(-.42,.46))):
        w=c.bone(f'roue{i}',b,(x,y,.24)); ro.append(w); g=lambda m,x=x,y=y:m.rot('y',90).at(x,y,.24); c.add(g(lathe([(.001,-.04),(.05,-.05),(.05,.05),(.001,.05)],12)),'#4a5060',w,.4,.8); c.add(g(torus(.20,.042,24,7)),dk,w); c.add(g(torus(.236,.014,24,5)),'#4a5060',w,.4,.8); [c.add(g(tube([(0,0,0),(.19*cos(a),.19*sin(a),0)],.024,6)),wo,w) for a in np.linspace(0,2*pi,7)[:-1]]
    for s in (1,-1): c.add(box(.10,1.24,.13,.02).at(s*.29,.02,.30),wo,b); c.add(box(.10,.11,.56,.02).rot('x',-20).at(s*.29,-.05,.56),wo,b); c.add(box(.10,.11,.56,.02).rot('x',20).at(s*.29,.15,.56),dk,b); c.add(cyl(.075,.05,.01,14).rot('y',90).at(s*.355,.05,.72),'#4a5060',b,.35,.85); [c.add(sph(.022,seg=7,ring=5).at(s*.345,y,.30),'#4a5060',b,.35,.85) for y in (-.5,-.2,.15,.5)]
    [c.add(box(.62,.10,.10,.02).at(0,y,.30),dk,b) for y in (-.52,.0,.56)]; c.add(cyl(.05,.62,.01,12).rot('y',90).at(0,.05,.72),'#4a5060',ar,.35,.85); c.add(box(.60,.09,.09,.02).at(0,-.20,.86),dk,b) if False else None; [c.add(torus(.062,.02,12,5).rot('y',90).at(x,.05,.72),'#e9dcc0',ar) for x in np.linspace(-.18,.18,7)]
    c.add(tube([(0,-.10,.70),(0,.05,.72),(0,.70,.78)],[.045,.06,.045],9,9),wo,ar); c.add(lathe([(.001,-.05),(.16,-.02),(.22,.07),(.20,.075),(.14,.0),(.001,-.02)],20).at(0,.86,.82),dk,ar); ch=c.bone('fromage',ar,(0,.86,.88)); c.add(cyl(.17,.10,.025,22).at(0,.86,.88),'#f6ecd2',ch,.8); c.add(cyl(.12,.012,.004,20).at(0,.86,.932),'#ffffff',ch,.5,team=True); c.add(box(.05,.36,.03,.008).at(0,.86,.90),'#e8b93a',ch) if False else None
    [c.add(cyl(.15,.09,.02,18).at(x,y,z),'#f6ecd2',b,.8) or c.add(cyl(.155,.03,.008,18).at(x,y,z),'#b98242',b,.7) for x,y,z in ()]; [c.add(cyl(.13,.075,.018,18).at(.0,-.36,.40+i*.078),'#f6ecd2' if i%2 else '#f0c060',b,.8) for i in range(3)]
    p=c.jiggle('fanion',b,(.29,.60,.90),(0,.24,-.02),45,3,50); c.add(tube([(.29,.58,.34),(.29,.60,1.10)],.016,6),dk,b); c.add(extr([(0,0),(.30,.07),(0,.16)],.02,.004).rot('z',90).at(.29,.60,.92),'#ffffff',p,.8,team=True)
    # rat artilleur
    rb=c.bone('rat',b,(-.0,.36,.40)); 
    c.meta['muzzle']=['bras',0,.86,.95]
    c.bake('idle',2.0,lambda u:{'bras':(1.5*sin(2*pi*u),0,0),'chassis_p':(0,0,.004*sin(4*pi*u))},True); c.bake('walk',1.2,lambda u:{**{r:(360*u,0,0) for r in ro},'chassis_p':(0,0,.012*abs(sin(6*pi*u))),'chassis':(1.2*sin(6*pi*u),1.5*sin(4*pi*u),0),'bras':(2*sin(6*pi*u),0,0)},True,stride=2*pi*.25/1.2)
    c.bake('attack',1.5,keys(dict(bras=[(0,(0,0,0)),(.26,(-9,0,0)),(.32,(-9,0,0)),(.40,(108,0,0)),(.46,(98,0,0)),(.52,(103,0,0)),(.92,(0,0,0)),(1,(0,0,0))],chassis=[(0,(0,0,0)),(.32,(-2,0,0)),(.41,(7,0,0)),(.52,(-2,0,0)),(.6,(0,0,0)),(1,(0,0,0))],chassis_p=[(0,(0,0,0)),(.41,(0,-.08,.02)),(.6,(0,0,0)),(1,(0,0,0))],fromage_p=[(0,(0,0,0)),(.385,(0,0,0)),(.39,(0,-.6,-.3)),(.88,(0,-.6,-.3)),(.96,(0,0,0)),(1,(0,0,0))])),hit=.385); c.meta['hide']='fromage'; topple(c,.9,h=.2); return c

@perso
def pave():
    c=Char('pave'); st='#8b8a90'; b=c.bone('corps','root',(0,0,.28)); c.add(box(.40,.34,.36,.07,3).at(0,0,.36),st,b,.88,noise=.04); c.skin=c.parts[-1][0]; c.meta['skin']=st; c.add(box(.42,.36,.07,.03,2).at(0,0,.50),'#7b7c86',b,.9)
    c.eyes(.085,-.165,.41,.05,'#ffb020','#6f7078',18,bone=b,white='#ffe9a0'); [c.add(box(.05,.03,.045,.01).at(x,-.17,.285),'#e9e4d8',b,.6) for x in (-.085,-.03,.03,.085)]; c.add(torus(.215,.02,4,5).rot('z',45).at(0,0,.2),'#ffffff',b,team=True) if False else c.add(box(.415,.355,.05,.02).at(0,0,.22),'#ffffff',b,.6,team=True); c.add(sph(.06,.06,.03,9,6).at(.08,.04,.54),'#5fa03a',b,.95)
    for s in (1,-1): c.leg(f'P{s}',b,(s*.11,0,.22),(s*.11,0,.05),(.045,.04),'#5a5b64',seg=7); c.add(box(.13,.18,.08,.025,2).at(s*.11,-.03,.04),'#6f7078',f't_P{s}',.9); a=c.bone(f'b{s}',b,(s*.21,0,.36)); c.add(tube([(s*.20,0,.36),(s*.29,-.03,.26)],.035,7),'#5a5b64',a); c.add(box(.12,.13,.12,.03,2).at(s*.31,-.05,.21),st,a,.9)
    c.meta['muzzle']=['b-1',0,0,0]; c.bake('idle',1.4,lambda u:{'corps_p':(0,0,.012*sin(2*pi*u)),'b1':(8*sin(2*pi*u),0,0),'b-1':(-8*sin(2*pi*u),0,0),'blink':bl(u)},True)
    def wk(u): return {**{f'f_P{s}':gait(u,(k,),.28,.10,.52)['f_'+k] for s,k in ((1,'AvL'),(-1,'AvR'))},'corps_p':(0,0,.02*cos(4*pi*u)),'corps':(5,7*sin(2*pi*u),0),'b1':(35*sin(2*pi*u),0,0),'b-1':(-35*sin(2*pi*u),0,0)}
    c.bake('walk',.42,wk,True,stride=.28/(.52*.42)); c.bake('attack',.7,keys(dict(corps=[(0,(0,0,0)),(.28,(-20,0,0)),(.45,(34,0,0)),(1,(0,0,0))],rootp=[(0,(0,0,0)),(.28,(0,.05,0)),(.45,(0,-.16,.06)),(.62,(0,0,0)),(1,(0,0,0))],b1=[(0,(0,0,0)),(.28,(60,0,0)),(.45,(-110,0,0)),(1,(0,0,0))],**{'b-1':[(0,(0,0,0)),(.28,(60,0,0)),(.45,(-110,0,0)),(1,(0,0,0))]})),hit=.44); topple(c,.7); return c
