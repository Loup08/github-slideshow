from base import *
"""Bâtiments, tours et objets"""
def text(t, size, depth=.02):
    """texte 3D (police Blender) centré, lisible depuis l'avant (-Y)"""
    cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.size=size; cu.extrude=depth/2; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=2; o=bpy.data.objects.new('t',cu); me=o.to_mesh(); g=G([v.co[:] for v in me.vertices],[p.vertices[:] for p in me.polygons]); o.to_mesh_clear(); bpy.data.objects.remove(o); return g.rot('x',90)
def still(c,extra=None,dur=2.0): c.bake('idle',dur,extra or (lambda u:{}),True)
def bricks(c,w,d,z0,z1,cols,bone='root',bh=.075,bw=.16):
    n=int((z1-z0)/bh); rng=np.random.default_rng(2)
    for r in range(n):
        for s in (-1,1):
            k=int(w/bw)
            for i in range(k+1):
                x=-w/2+(i+(.5 if r%2 else 0))*bw
                if abs(x)<=w/2-.03: c.add(box(bw*.92,.03,bh*.86,.008,1).at(x,s*d/2,z0+(r+.5)*bh),cols[rng.integers(len(cols))],bone,.9)

def ouvre(g):
    v,fs=g.V,g.F; g.F=[f for f in fs if np.mean([v[i][1] for i in f])>-.29 or np.mean([v[i][2] for i in f])<-.44]; return g

@perso
def crepiere():
    c=Char('crepiere'); wo='#c98d4b'; b='root'
    c.add(cyl(.72,.10,.03,24),'#b9b2a6',b); c.parts[-1][0].V[:,2]+=.05; c.add(lathe([(.60,.10),(.62,.16),(.60,.62),(.64,.68),(.64,.74),(.001,.74)],24),'#ffffff',b,.5,team=True); [c.add(box(.10,.03,.46,.012).rot('z',math.degrees(a)+90).at(.615*cos(a),.615*sin(a),.38),'#fff3dc',b) for a in np.linspace(0,2*pi,17)[:-1]]; c.add(torus(.64,.035,28,6).at(0,0,.72),wo,b)
    [c.add(cyl(.028,.86,.006,9).at(.52*cos(a),.52*sin(a),1.16),'#fff3dc',b) for a in (pi/4,3*pi/4,5*pi/4,7*pi/4)]
    c.add(box(.5,.03,.26,.012).at(0,-.645,.42),'#33363f',b); c.add(text('CRÊPES',.13).at(0,-.665,.45),'#fffaf0',b); c.add(text('3€',.08).at(0,-.665,.35),'#ffc22e',b)
    for k in range(12): # auvent rayé
        a0=2*pi*k/12; rg=[np.array([(r*cos(a0+2*pi/12*j/3),r*sin(a0+2*pi/12*j/3),z-(.03*sin(pi*j/3) if z<1.5 else 0)) for j in range(4)]) for r,z in ((.86,1.42),(.84,1.50),(.5,1.68),(.16,1.78))]; c.add(grid(rg,False,False),'#ffffff' if k%2 else '#fff6e6',b,.7,team=bool(k%2)); 
    c.add(sph(.06,seg=9,ring=6).at(0,0,1.80),'#e8b93a',b,.25,.9)
    t=c.bone('tete',b,(0,0,.76)); br=c.bone('bras',t,(0,-.05,.92)); c.add(cyl(.36,.06,.015,24).at(0,.0,.79),'#33363f',t,.4,.7); c.add(cyl(.32,.02,.006,24).at(0,0,.825),'#f0c878',t,.6)
    # biligs lance-crêpes
    c.add(tube([(0,.12,.86),(0,-.02,.95),(0,-.30,1.0)],[.07,.06,.05],9,6),'#c9502e',br,.35); c.add(cyl(.22,.035,.01,22).rot('x',18).at(0,-.42,1.04),'#33363f',br,.35,.75); cr=c.bone('crepe',br,(0,-.42,1.07)); c.add(cyl(.19,.016,.006,20).rot('x',18).at(0,-.42,1.07),'#f0c878',cr,.6,colf=lambda x,y,z:mix('#f0c878','#b5702a',.5+.5*sin(x*46)*cos(y*52)) ); [c.add(cyl(.17-.01*i,.02,.006,16).at(.17,.16,.85+i*.024),['#f0c878','#e0b060'][i%2],t) for i in range(6)]; c.add(lathe([(.001,0),(.05,0),(.06,.10),(.035,.15),(.03,.17),(.001,.17)],12).at(-.18,.16,.83),'#6b3a1c',t,.3)
    c.meta['muzzle']=['bras',0,-.42,1.1]; c.meta['hide']='crepe'
    still(c,lambda u:{'tete':(0,0,14*sin(2*pi*u)),'bras':(3*sin(4*pi*u),0,0)}); c.bake('attack',.8,keys(dict(bras=[(0,(0,0,0)),(.3,(34,0,0)),(.42,(-38,0,0)),(.6,(-10,0,0)),(1,(0,0,0))])),hit=.42); return c

@perso
def metro():
    c=Char('metro'); gr='#3f7a52'; b='root'; st='#c9c2b4'
    c.add(box(1.7,1.9,.10,.03).at(0,0,.05),st,b); 
    [c.add(box(.12,1.5,.30,.02).at(s*.66,.05,.25),st,b) for s in (1,-1)]; c.add(box(1.44,.12,.30,.02).at(0,.80,.25),st,b)
    [c.add(box(1.16,.24,.05,.012).at(0,-.58+i*.22,.12-.0*i),mix('#8d877b','#15151a',i/5.5),b) for i in range(6)]; c.add(box(1.18,1.42,.02,.004).at(0,.05,.106),'#15151a',b); [c.add(box(1.14,.035,.02,.004).at(0,-.68+i*.22,.150),'#e8b93a',b) for i in range(5)]
    for s in (1,-1): # rambardes végétales
        c.add(tube([(s*.66,-.62,.42),(s*.66,-.2,.78),(s*.66,.8,.78)],.028,7,12),gr,b,.45,.4); c.add(tube([(s*.66,-.62,.40),(s*.66,.8,.42)],.024,6),gr,b,.45,.4)
        for i in range(5): y=-.2+i*.25; c.add(tube([(s*.66,y-.1,.42),(s*.69,y-.02,.56),(s*.64,y+.02,.66),(s*.66,y+.10,.78)],.015,5,7),gr,b,.45,.4); c.add(sph(.045,.02,.06,8,6).rot('z',90).at(s*.67,y,.60),'#ffffff',b,.5,team=True)
        # lampadaires fleurs
        c.add(tube([(s*.72,-.70,.10),(s*.76,-.72,.7),(s*.70,-.74,1.25),(s*.80,-.74,1.62),(s*.66,-.84,1.80),(s*.56,-.92,1.74)],[.07,.045,.04,.035,.03,.03],8,18),gr,b,.45,.4); c.add(tube([(s*.56,-.93,1.74),(s*.54,-.95,1.64),(s*.54,-.95,1.55)],[.035,.085,.05],10,6),'#ffb03a',b,.2,emit=.85); [c.add(tube([(s*.74,-.72,.5+j*.3),(s*(.74+.12),-.72,.62+j*.3),(s*(.74+.10),-.72,.72+j*.3)],[.02,.028,.004],5,5),gr,b,.45,.4) for j in range(3)]
    c.add(extr([(-.60,-.13),(.60,-.13),(.66,0),(.60,.14),(0,.20),(-.60,.14),(-.66,0)],.07,.02).at(0,-.74,1.40),'#f4e6b0',b,.5); c.add(extr([(-.64,-.16),(.64,-.16),(.71,0),(.64,.18),(0,.25),(-.64,.18),(-.71,0)],.05,.02).at(0,-.72,1.40),gr,b,.45,.4); c.add(text('METRO',.27,.03).at(0,-.79,1.39),'#1f5a3a',b); c.add(text('METRO',.24,.03).rot('z',180).at(0,-.685,1.39),'#f4e6b0',b)
    c.add(tube([(.60,.80,.4),(.60,.80,1.5)],.03,7),gr,b,.45,.4); c.add(torus(.17,.035,20,6).rot('x',90).at(.60,.80,1.62),'#ffffff',b,.4,team=True); c.add(text('M',.22,.03).at(.60,.78,1.62),'#ffffff',b,team=True)
    r=c.bone('lueur',b,(0,.3,.2)); c.add(sph(.10,.04,.10,10,7).at(0,.70,.26),'#fff3b0',r,.2,emit=1); c.meta['muzzle']=['root',0,-.8,.3]
    still(c,lambda u:{'lueur_p':(.35*sin(2*pi*u),0,0)},3.0); return c

@perso
def jukebox():
    c=Char('jukebox'); b='root'; co=c.bone('corps',b,(0,0,.12)); wo='#7a3a20'
    c.add(box(1.0,.66,.12,.03).at(0,0,.06),'#33363f',b); 
    def arch(w,z1,n=13): return [(-w,0),(w,0)]+[(w*cos(a),z1+w*sin(a)) for a in np.linspace(0,pi,n)]
    c.add(extr(arch(.46,.95),.50,.04,2).at(0,.02,.12),wo,co,.35); c.add(extr(arch(.38,.93),.05,.015).at(0,-.235,.17),'#ffffff',co,.35,team=True)
    for r,k,e in ((.43,'#ff5a8a',.9),(.385,'#ffc22e',.9),(.34,'#4ad8ff',.9)): P=[(r,-.265,.20),(r,-.265,1.07)]+[(r*cos(a),-.265,1.07+r*sin(a)) for a in np.linspace(.15,pi-.15,14)]+[(-r,-.265,1.07),(-r,-.265,.20)]; c.add(tube(P,.021,7),k,co,.2,emit=e)
    dq=c.bone('disque',co,(0,-.27,1.10)); D=lambda g:g.rot('x',90).at(0,-.275,1.10); c.add(D(cyl(.24,.02,.004,28)),'#17171c',dq,.25); [c.add(D(torus(rr,.004,26,4).at(0,0,.011)),'#3a3a44',dq,.2) for rr in (.12,.16,.20,.225)]; c.add(D(cyl(.085,.024,.004,18)),'#ff5a4a',dq,.5); c.add(D(box(.05,.012,.028,.003).at(.05,0,0)),'#fffaf0',dq)
    hp=c.bone('hp',co,(0,-.27,.45)); c.add(cyl(.19,.03,.01,22).rot('x',90).at(0,-.265,.45),'#33363f',co); c.add(lathe([(.001,.0),(.05,.0),(.155,.05),(.165,.05),(.165,.03)],22).rot('x',90).at(0,-.27,.45),'#8a94a6',hp,.5); c.add(sph(.055,.03,.055,10,6).at(0,-.29,.45),'#e8b93a',hp,.25,.9); c.add(torus(.18,.018,22,6).rot('x',90).at(0,-.285,.45),'#e8b93a',co,.25,.9)
    [c.add(box(.06,.03,.045,.01).at(-.21+i*.07,-.275,.74),['#ff5a4a','#ffc22e','#4ad8ff','#fffaf0','#6cbf4a','#ff8fd0','#ffc22e'][i],co,.3) for i in range(7)]
    for s in (1,-1): a=c.bone(f'ampli{s}',co,(s*.52,.02,.45)); c.add(box(.20,.40,.62,.03).at(s*.60,.02,.44),'#33363f',a,.6); [c.add(cyl(r,.03,.008,16).rot('x',90).at(s*.60,-.19,z),'#8a94a6',a,.4) or None for r,z in ((.075,.30),(.055,.58))]; [c.add(torus(r+.008,.012,16,5).rot('x',90).at(s*.60,-.20,z),'#e8b93a',a,.25,.9) for r,z in ((.075,.30),(.055,.58))]
    n=c.bone('note',co,(0,0,1.60)); c.add(tube([(-.10,0,1.66),(-.10,0,1.92),(.12,0,1.97),(.12,0,1.71)],.02,6),'#e8b93a',n,.25,.9); [c.add(sph(.065,.03,.048,9,6).at(x-.04,0,z),'#e8b93a',n,.25,.9) for x,z in ((-.10,1.66),(.12,1.71))]; c.add(tube([(-.10,0,1.86),(.12,0,1.91)],.022,6),'#e8b93a',n,.25,.9)
    c.meta['muzzle']=['corps',0,-.3,.9]
    def beat(u): k=max(0,1-((u*4)%1)*3); return {'corps':(0,3.5*sin(4*pi*u),0),'corps_p':(0,0,.035*k),'disque':(0,360*u,0),'hp_p':(0,-.03*k,0),'ampli1':(0,6*k,0),'ampli-1':(0,-6*k,0),'note':(0,0,360*u),'note_p':(0,0,.05*k)}
    still(c,beat,2.0); c.bake('attack',.9,lambda u:{**beat(u*.5),'corps_p':(0,0,.16*sin(pi*min(1,u*2.2)) if u<.45 else 0),'corps':(0,10*sin(6*pi*u)*(1-u),0)},hit=.45); return c

@perso
def eiffel():
    c=Char('eiffel'); fe='#8a6242'; b='root'; k=dict(rough=.45,metal=.55); c.add(box(1.5,1.5,.10,.03).at(0,0,.05),'#c9c2b4',b); [c.add(box(.38,.38,.16,.03).at(sx*.52,sy*.52,.14),'#b3ab9b',b) for sx in (1,-1) for sy in (1,-1)]
    pr=[(.52,.20),(.40,.55),(.27,.95),(.175,1.40),(.11,1.95),(.07,2.45)]; P=lambda z:np.interp(z,[q_[1] for q_ in pr],[q_[0] for q_ in pr])
    for sx in (1,-1):
        for sy in (1,-1):
            for o in (.09,-.09): 
                f=lambda z,o=o:(sx*P(z)+(o if z<.95 else o*max(0,1-(z-.95)/.6)),sy*P(z)-(0),z); c.add(tube([f(z) for z in np.linspace(.20,2.45,9)],[.03,.018],5),fe,b,**k); f2=lambda z,o=o:(sx*P(z),sy*P(z)+(o if z<.95 else o*max(0,1-(z-.95)/.6)),z); c.add(tube([f2(z) for z in np.linspace(.20,2.45,9)],[.03,.018],5),fe,b,**k)
    zs=[.20,.38,.56,.86,1.05,1.25,1.45,1.66,1.88,2.10,2.32]
    for z0,z1 in zip(zs,zs[1:]):
        for a in range(4): 
            for d_ in (1,-1): p=lambda z,s:R('z',90*a)@v3(s*P(z),-P(z),z); 
            if z0>=.86: [c.add(tube([p(z0,d_),p(z1,-d_)],.010,4),fe,b,**k) for d_ in (1,-1)]
            else:
                for s in (1,-1): e=lambda z,o:R('z',90*a)@v3(s*P(z)+o,-P(z),z); [c.add(tube([e(z0,o),e(z1,-o)],.010,4),fe,b,**k) for o in (.09,-.09)]
    for a in range(4): c.add(tube([R('z',90*a)@v3(.42*cos(t),-.47+.10*sin(t),.22+.36*sin(t)) for t in np.linspace(0,pi,11)],.020,6),fe,b,**k)
    for z,w,h in ((.60,.98,.08),(1.00,.62,.06),(1.92,.30,.05)): c.add(box(w,w,h,.015).at(0,0,z),mix(fe,'#c9a070',.3),b,**k); c.add(box(w+.05,w+.05,.02,.006).at(0,0,z+h/2),'#e8b93a',b,.3,.9)
    c.add(box(.99,.99,.05,.01).at(0,0,.55),'#ffffff',b,.5,team=True); t=c.bone('tete',b,(0,0,2.45)); c.add(box(.20,.20,.10,.02).at(0,0,2.46),mix(fe,'#c9a070',.3),t,**k); c.add(sph(.10,seg=14,ring=9).at(0,0,2.60),'#ffe9a0',t,.15,emit=1); c.add(torus(.13,.014,18,5).at(0,0,2.60),'#e8b93a',t,.25,.9); c.add(torus(.13,.014,18,5).rot('x',90).at(0,0,2.60),'#e8b93a',t,.25,.9); c.add(tube([(0,0,2.70),(0,0,2.92)],[.014,.005],5),fe,t,**k)
    fl=c.jiggle('fanion','tete',(0,0,2.90),(.26,0,0),30,3,60); c.add(extr([(0,-.06),(.26,-.06),(.26,.07),(0,.07)],.012,.003).at(0,0,2.86),'#ffffff',fl,.8,team=True)
    [c.add(sph(.018,seg=6,ring=4).at(sx*(P(z)+.02),sy*(P(z)+.02),z),'#fff3b0',b,.2,emit=1) for z in (.40,.78,1.2,1.6,2.1) for sx in (1,-1) for sy in (1,-1)]
    c.meta['muzzle']=['tete',0,0,2.6]; still(c,lambda u:{'tete':(0,0,360*u)},4.0); return c

@perso
def fontaine():
    c=Char('fontaine'); gr='#2f6a4a'; b='root'; k=dict(rough=.4,metal=.4); c.add(cyl(.80,.10,.03,28).at(0,0,.05),'#c9c2b4',b); c.add(lathe([(.62,.10),(.70,.14),(.70,.34),(.74,.38),(.74,.42),(.64,.42),(.62,.36),(.62,.26),(.001,.26)],30),'#d6cfc0',b,.7); c.add(cyl(.62,.04,.004,30).at(0,0,.33),'#e0214a',b,.08,emit=.12); [c.add(sph(.04,seg=8,ring=6).at(.72*cos(a),.72*sin(a),.26),'#ffffff',b,.4,team=True) for a in np.linspace(0,2*pi,17)[:-1]]
    c.add(lathe([(.20,.28),(.22,.40),(.14,.50),(.10,.70),(.13,.86),(.24,.92),(.40,1.02),(.42,1.07),(.36,1.07),(.20,1.0),(.001,.99)],20),gr,b,**k); c.add(cyl(.36,.03,.004,24).at(0,0,1.035),'#e0214a',b,.08,emit=.12)
    for i in range(4): a=i*pi/2+pi/4; x,y=.13*cos(a),.13*sin(a); c.add(tube([(x,y,1.04),(x*1.3,y*1.3,1.2),(x*1.0,y*1.0,1.38)],[.055,.05,.032],8,6),gr,b,**k); c.add(sph(.05,seg=9,ring=7).at(x*1.0,y*1.0,1.45),gr,b,**k); c.add(tube([(x*1.1,y*1.1,1.34),(x*1.6,y*1.6,1.46),(x*1.4,y*1.4,1.58)],[.02,.016,.018],6,6),gr,b,**k)
    c.add(lathe([(.26,1.58),(.28,1.62),(.20,1.70),(.12,1.84),(.05,1.92),(.03,2.0),(.001,2.02)],20),gr,b,**k); c.add(torus(.27,.022,22,6).at(0,0,1.60),'#e8b93a',b,.25,.9); c.add(lathe([(.001,0),(.05,.0),(.075,.04),(.07,.20),(.03,.27),(.028,.33),(.001,.33)],14).at(0,0,1.98),'#e0214a',b,.1,emit=.2); c.add(cyl(.032,.04,.008,10).at(0,0,2.32),'#e8b93a',b,.25,.9)
    j=c.bone('jets',b,(0,0,1.0)); [c.add(tube([(.38*cos(a),.38*sin(a),1.05),(.48*cos(a),.48*sin(a),1.0),(.53*cos(a),.53*sin(a),.70),(.54*cos(a),.54*sin(a),.34)],[.022,.024,.02,.03],6,10),'#ff4a6a',j,.08,emit=.25) for a in np.linspace(0,2*pi,9)[:-1]]; v=c.bone('verre',b,(.0,0,1.18)); c.add(lathe([(.001,1.08),(.045,1.08),(.06,1.24),(.05,1.24),(.04,1.10),(.001,1.10)],14),'#ffd0dc',v,.1,emit=.2)
    c.meta['muzzle']=['root',0,0,2.2]; still(c,lambda u:{'jets':(0,0,45*u),'verre_p':(0,0,.02*sin(2*pi*u))}); return c

@perso
def radar():
    c=Char('radar'); b='root'; ga='#6d7482'; c.add(box(.80,.80,.12,.03).at(0,0,.06),'#b9b2a6',b); [c.add(box(.15,.81,.03,.004).rot('z',0).at(-.3+i*.3,0,.115),'#ffc22e',b) for i in range(3)]; c.add(cyl(.10,.55,.02,14).at(0,0,.38),ga,b,.35,.8); [c.add(cyl(.105,.06,.004,14).at(0,0,.22+i*.14),'#d8322c' if i%2 else '#fffaf0',b,.4) for i in range(3)]
    t=c.bone('tete',b,(0,0,.66)); c.add(box(.62,.50,.86,.06,3).at(0,0,1.10),'#4a5160',t,.4,.6); c.add(box(.66,.54,.10,.03).at(0,0,1.56),'#ffffff',t,.4,team=True); c.add(box(.54,.03,.30,.02).at(0,-.25,1.34),'#17171c',t,.12); c.add(cyl(.105,.07,.012,20).rot('x',90).at(-.12,-.28,1.34),'#33363f',t,.3,.7); c.add(sph(.08,.04,.08,14,8).at(-.12,-.315,1.34),'#4a7ad8',t,.05,.2); c.add(sph(.02,.01,.02,7,5).at(-.145,-.352,1.37),'#ffffff',t,.1,emit=1); fl=c.bone('flash',t,(.13,-.27,1.34)); c.add(box(.17,.03,.17,.02).at(.13,-.275,1.34),'#fff6d0',fl,.1,emit=.6)
    c.add(box(.50,.03,.22,.015).at(0,-.25,1.04),'#17171c',t,.2); c.add(text('130',.17,.02).at(0,-.27,1.04),'#ff5a2a',t,emit=1); c.add(cyl(.15,.02,.006,24).rot('x',90).at(0,-.255,.80),'#fffaf0',t); c.add(torus(.135,.022,24,6).rot('x',90).at(0,-.268,.80),'#d8322c',t); c.add(text('50',.13,.02).at(0,-.272,.80),'#17171c',t)
    # yeux malicieux : volets
    [c.add(box(.24,.05,.05,.012).rot('y',s*-14).at(s*.13,-.28,1.485),'#33363f',t) for s in (1,-1)]; [c.add(tube([(s*.31,.0,1.2),(s*.42,-.05,1.12),(s*.46,-.12,.98)],[.03,.028,.03],7,6),ga,t,.35,.8) for s in (1,-1)]; g=c.bone('gyro',t,(0,0,1.66)); c.add(cyl(.07,.03,.008,14).at(0,0,1.62),'#33363f',t); c.add(sph(.06,.06,.08,12,7,0,95).at(0,0,1.635),'#4aa8ff',g,.1,emit=.9); c.add(box(.05,.02,.06,.004).at(0,-.055,1.66),'#ffffff',g,.1,emit=1)
    c.meta['muzzle']=['tete',.13,-.3,1.34]; still(c,lambda u:{'tete':(0,0,32*sin(2*pi*u)),'gyro':(0,0,720*u)},3.0); c.bake('attack',.9,keys(dict(tete=[(0,(0,0,0)),(.35,(7,0,0)),(.45,(-10,0,0)),(1,(0,0,0))],gyro=[(0,(0,0,0)),(1,(0,0,720))])),hit=.42); return c

def _canon(c,t,ca,z,k=1.):
    """canon-bouteille de champagne sur tourelle"""
    A=lambda g:g.rot('x',90).at(0,0,z); c.add(cyl(.30*k,.14,.03,20).at(0,0,z-.34*k),'#6d7482',t,.35,.8); [c.add(box(.07*k,.30*k,.40*k,.02).at(s*.21*k,0,z-.12*k),'#e8b93a',t,.3,.85) for s in (1,-1)]; c.add(cyl(.05*k,.52*k,.01,12).rot('y',90).at(0,0,z),'#6d7482',ca,.3,.85)
    c.add(A(lathe([(.001,-.42*k),(.15*k,-.42*k),(.175*k,-.38*k),(.175*k,.18*k),(.14*k,.34*k),(.075*k,.50*k),(.065*k,.72*k),(.082*k,.73*k),(.082*k,.80*k),(.055*k,.80*k),(.05*k,.70*k),(.001,.70*k)],20)),'#1f6a3a',ca,.12,col2='#174f2c'); c.add(A(lathe([(.178*k,-.26*k),(.18*k,-.25*k),(.18*k,.08*k),(.178*k,.09*k)],20)),'#ffffff',ca,.6,team=True); c.add(A(lathe([(.148*k,.32*k),(.085*k,.49*k),(.073*k,.72*k)],18)),'#e8b93a',ca,.3,.9); bo=c.bone('bouchon',ca,(0,-.78*k,z)); c.add(A(tube([(0,0,.70*k),(0,0,.80*k),(0,0,.90*k)],[.052*k,.06*k,.085*k],10)),'#d9a86a',bo,.9)
    c.meta['muzzle']=['canon',0,-.9*k,z]; c.meta['hide']='bouchon'; c.bake('attack',.8,keys(dict(canon=[(0,(0,0,0)),(.28,(4,0,0)),(.38,(-9,0,0)),(1,(0,0,0))],canon_p=[(0,(0,0,0)),(.28,(0,-.02,0)),(.38,(0,.16*k,0)),(1,(0,0,0))])),hit=.32)

@perso
def colonne():
    """tour latérale : colonne Morris"""
    c=Char('colonne'); b='root'; gr='#24543c'; c.add(lathe([(1.12,0),(1.14,.05),(1.12,.14),(1.0,.16),(.001,.16)],32),'#c9c2b4',b,.85); c.add(lathe([(.86,.16),(.90,.22),(.86,.34),(.80,.42),(.76,.50)],28),gr,b,.4,.3); c.add(cyl(.72,1.75,.01,32).at(0,0,1.36),'#f0e6cc',b,.8)
    aff=[('#d8322c','BAL'),('#2f7ab8','JAZZ'),('#ffc22e','CIRQUE'),('#6a3f94','OPÉRA'),('#2b8a4a','VÉLO'),('#ff8fae','CANCAN')]
    for i,(k,t) in enumerate(aff):
        a=i*60; f=lambda g:g.rot('z',a); W=.62; rg=[np.array([(.735*sin(x),-.735*cos(x),z) for x in np.linspace(-.42,.42,8)]) for z in np.linspace(.72,1.98,3)]; c.add(f(grid(rg,False,False)),k,b,.6)
        tx=text(t,.17 if len(t)>4 else .24,.012); tx=G([( .752*sin(p[0]/.735),-.752*cos(p[0]/.735)+(p[1]),p[2]) for p in tx.V],tx.F); c.add(f(tx.at(0,0,1.80)),'#fffaf0',b,.5); 
        bend=lambda g,r=.752:G([(r*sin(p[0]/.735),-r*cos(p[0]/.735)+p[1],p[2]) for p in g.V],g.F); motif=[extr(star(.20,.09),.012,.002),extr(circ(.18,16),.012,.002),extr([(-.18,-.15),(.18,-.15),(0,.20)],.012,.002),extr(star(.21,.15,9),.012,.002),torus(.13,.025,18,5).rot('x',90),extr([(0,-.19),(.18,.03),(.10,.15),(0,.07),(-.10,.15),(-.18,.03)],.012,.002)][i]; c.add(f(bend(motif).at(0,0,1.42)),mix(k,'#ffffff',.65),b,.5); [c.add(f(bend(box(.42-.1*j,.012,.045,.003)).at(0,0,1.10-j*.09)),'#fffaf0',b) for j in range(3)]
        c.add(box(.05,.05,1.70,.012).rot('z',30).at(.745*sin(rad(a+30)),-.745*cos(rad(a+30)),1.36),gr,b,.4,.3)
    c.add(lathe([(.74,2.20),(.88,2.26),(.92,2.36),(.92,2.48),(1.0,2.52),(1.0,2.58),(.72,2.62),(.001,2.62)],32),gr,b,.4,.3); c.add(torus(.93,.035,32,6).at(0,0,2.42),'#ffffff',b,.4,team=True); [c.add(tube([(1.0*cos(a),1.0*sin(a),2.56),(1.08*cos(a),1.08*sin(a),2.68),(1.0*cos(a),1.0*sin(a),2.78)],[.05,.045,.008],6,6),'#e8b93a',b,.3,.85) for a in np.linspace(0,2*pi,13)[:-1]]; [c.add(sph(.06,seg=9,ring=7).at(.93*cos(a),.93*sin(a),2.32),'#fff3b0',b,.2,emit=.9) for a in np.linspace(0,2*pi,9)[:-1]]
    t=c.bone('tete',b,(0,0,2.62)); ca=c.bone('canon',t,(0,0,3.10)); _canon(c,t,ca,3.10,1.1); still(c,lambda u:{'tete':(0,0,10*sin(2*pi*u)),'canon':(2*sin(2*pi*u),0,0)},4.0); return c

@perso
def bistrot():
    """tour principale : le bistrot"""
    c=Char('bistrot'); b='root'; cr='#efe2c6'; bo='#7a2a2a'; c.add(box(3.7,3.5,.14,.04).at(0,0,.07),'#c9c2b4',b); c.add(box(2.9,2.6,1.7,.05).at(0,.15,.98),cr,b,.85); bricks(c,2.9,0,1.05,1.80,['#d9b48a','#cfa67a','#e0c09a']) if False else None
    c.add(box(2.98,2.68,.14,.03).at(0,.15,1.80),'#d6c49c',b); [c.add(box(.18,.18,1.66,.03).at(x,y,.97),'#d6c49c',b) for x in (-1.4,1.4) for y in (-1.10,1.40)]
    # devanture
    c.add(box(2.5,.10,1.10,.03).at(0,-1.18,.72),bo,b,.35); [c.add(box(.62,.06,.72,.02).at(x,-1.225,.80),'#ffd98a',b,.12,emit=.45) for x in (-.84,.84)]; [c.add(box(.64,.07,.04,.008).at(x,-1.23,z),bo,b,.35) for x in (-.84,.84) for z in (.80,)]; [c.add(box(.04,.07,.74,.008).at(x,-1.23,.80),bo,b,.35) for x in (-.84,.84)]
    c.add(box(.60,.08,1.02,.02).at(0,-1.215,.66),'#5a1c1c',b,.3); c.add(box(.42,.05,.60,.02).at(0,-1.25,.80),'#ffd98a',b,.12,emit=.45); c.add(sph(.035,seg=8,ring=6).at(.22,-1.28,.58),'#e8b93a',b,.2,.95); c.add(box(2.6,.12,.24,.02).at(0,-1.21,1.38),bo,b,.35); c.add(text('BISTROT',.22,.03).at(0,-1.29,1.375),'#ffd76a',b,.3,.6)
    n=10
    for k in range(n): x0=-1.30+2.6*k/n; rg=[np.array([(x0+2.6/n*j/3,y,z-(.035*sin(pi*j/3) if i==0 else 0)) for j in range(4)]) for i,(y,z) in enumerate(((-1.86,1.18),(-1.84,1.28),(-1.55,1.44),(-1.22,1.56)))]; g=grid(rg,False,False); c.add(g,'#ffffff' if k%2 else '#fff6e6',b,.75,team=bool(k%2)); c.add(G(g.V-[0,0,.012],[f[::-1] for f in g.F]),'#e6d8c0',b)
    # fenêtres latérales, volets, jardinières
    for s in (1,-1):
        for y in (-.45,.75): c.add(box(.06,.56,.72,.02).at(s*1.46,y,1.05),'#8fd0ff' if False else '#ffd98a',b,.12,emit=.35); c.add(box(.08,.64,.05,.01).at(s*1.47,y,1.05),cr,b); c.add(box(.08,.05,.76,.01).at(s*1.47,y,1.05),cr,b); [c.add(box(.05,.24,.76,.015).at(s*1.49,y+d_*.44,1.05),'#ffffff',b,.5,team=True) for d_ in (1,-1)]; c.add(box(.18,.66,.14,.02).at(s*1.56,y,.62),'#a5562a',b); blob(c,[(s*1.56,y-.24+i*.12,.74+.03*(i%2),1) for i in range(5)],.075,'#4f9a3a',b); blob(c,[(s*1.60,y-.24+i*.12,.80,1) for i in range(5)],.036,'#ff5a7a',b)
    # façade arrière (vue par son propriétaire)
    for x in (-.85,.85): c.add(box(.62,.06,.72,.02).at(x,1.46,1.05),'#ffd98a',b,.12,emit=.35); c.add(box(.66,.08,.05,.01).at(x,1.47,1.05),cr,b); c.add(box(.05,.08,.76,.01).at(x,1.47,1.05),cr,b); [c.add(box(.24,.05,.76,.015).at(x+d_*.44,1.49,1.05),'#ffffff',b,.5,team=True) for d_ in (1,-1)]; c.add(box(.70,.18,.14,.02).at(x,1.56,.62),'#a5562a',b); blob(c,[(x-.26+i*.13,1.58,.75,1) for i in range(5)],.075,'#4f9a3a',b); blob(c,[(x-.26+i*.13,1.64,.80,1) for i in range(5)],.036,'#ffd23e',b)
    c.add(box(.52,.06,1.0,.02).at(0,1.46,.62),'#5a1c1c',b,.35); c.add(box(.30,.05,.34,.02).at(0,1.49,.86),'#ffd98a',b,.12,emit=.4); c.add(text('BAGARRE',.17,.03).rot('z',180).at(0,1.475,1.42),'#7a2a2a',b)
    for x in (-.62,.62): c.add(box(.44,.36,.50,.03).at(x,1.30,2.20),cr,b); c.add(box(.28,.04,.32,.015).at(x,1.485,2.20),'#ffd98a',b,.12,emit=.45); c.add(extr([(-.30,0),(.30,0),(0,.20)],.44,.02).at(x,1.30,2.44),'#5d6b80',b,.5,.3)
    # toit mansardé
    c.add(loft([(1.86,1.50,1.36,0,.15),(2.10,1.42,1.28,0,.15),(2.55,1.18,1.05,0,.15),(2.62,1.16,1.03,0,.15)],28,3,5),'#5d6b80',b,.55,.3); c.add(loft([(1.84,1.56,1.42,0,.15),(1.92,1.56,1.42,0,.15)],28,1,5),'#d6c49c',b); c.add(loft([(2.60,1.22,1.09,0,.15),(2.68,1.22,1.09,0,.15)],28,1,5),'#ffffff',b,.5,team=True); [c.add(torus(1.0,.012,28,4).sc(1.45-.27*(z-2.0)*1.6,1.31-.27*(z-2.0)*1.5,1).at(0,.15,z),'#4a576a',b) for z in ()]
    for x in (-.62,.62): c.add(box(.44,.36,.50,.03).at(x,-1.02,2.20),cr,b); c.add(box(.28,.04,.32,.015).at(x,-1.205,2.20),'#ffd98a',b,.12,emit=.45); c.add(extr([(-.30,0),(.30,0),(0,.20)],.44,.02).at(x,-1.02,2.44),'#5d6b80',b,.5,.3)
    c.add(box(.30,.30,.55,.02).at(.98,.85,2.55),'#b5653a',b); [c.add(cyl(.07,.16,.01,10).at(.98+d_,.85,2.90),'#c97a4a',b) for d_ in (-.08,.08)]
    # terrasse
    for x in (-1.45,1.45):
        c.add(cyl(.26,.035,.01,18).at(x,-1.50,.60),'#fffaf0',b,.3); c.add(cyl(.03,.46,.006,8).at(x,-1.50,.36),'#33363f',b,.4,.6); c.add(cyl(.15,.03,.01,12).at(x,-1.50,.155),'#33363f',b,.4,.6); c.add(cyl(.05,.09,.008,10).at(x+.08,-1.52,.66),'#fffaf0',b,.3); c.add(tube([(x-.12,-1.46,.63),(x+.0,-1.42,.65),(x+.08,-1.38,.63)],[.02,.045,.02],7,6),'#d98a3a',b)
        s=1 if x>0 else -1; cx=x-s*.02; cy=-1.18; c.add(cyl(.15,.03,.01,14).at(cx,cy+.0,.40),'#c9a060',b); [c.add(tube([(cx+.10*cos(a),cy+.10*sin(a),.14),(cx+.09*cos(a),cy+.09*sin(a),.40)],.013,5),'#8a5a30',b) for a in np.linspace(.4,2*pi+.4,5)[:-1]]
    c.add(box(.40,.05,.56,.015).rot('x',-10).at(.55,-1.66,.42) if False else box(.36,.05,.50,.015).rot('x',-10).at(-.72,-1.64,.38),'#33363f',b); c.add(text('MENU',.10,.02).rot('x',-10).at(-.72,-1.685,.52),'#fffaf0',b); [c.add(box(.22-.04*i,.02,.02,.003).rot('x',-10).at(-.72,-1.68+.012*i,.42-.07*i),['#ffc22e','#fffaf0','#ff8fae'][i],b) for i in range(3)]
    [(c.add(cyl(.13,.20,.02,12,.16).at(x,-1.45,.24),'#a5562a',b),c.add(sph(.20,seg=12,ring=8).at(x,-1.45,.52),'#4f9a3a',b,.95),blob(c,[(x+.17*cos(a),-1.45+.17*sin(a),.55+.08*sin(3*a),1) for a in np.linspace(0,6,8)],.03,'#fff0a0',b)) for x in (-.42,.42)]
    t=c.bone('tete',b,(0,.1,2.68)); ca=c.bone('canon',t,(0,.1,3.25)); _canon_at(c,t,ca,3.25,1.45,.1); still(c,lambda u:{'tete':(0,0,8*sin(2*pi*u)),'canon':(2*sin(2*pi*u),0,0)},5.0); return c
def _canon_at(c,t,ca,z,k,y):
    n=len(c.parts); _canon(c,t,ca,z,k)
    for i in range(n,len(c.parts)): c.parts[i][0].V[:,1]+=y
    c.bones['bouchon']=(c.bones['bouchon'][0],c.bones['bouchon'][1]+v3(0,y,0)); c.meta['muzzle'][2]+=y

@perso
def objets():
    """projectiles et objets de sorts : un os par objet"""
    c=Char('objets'); B=lambda n:c.bone(n,'root',(0,0,0))
    b=B('pelote'); c.add(sph(.16,seg=16,ring=11),'#e0443e',b,.95); [c.add(torus(.163,.012,20,4).rot('x',i*37).rot('z',i*61),mix('#e0443e','#ffffff',.25),b,.95) for i in range(6)]
    b=B('ventouse'); c.add(lathe([(.001,.08),(.02,.14),(.15,.20),(.165,.18),(.15,.08),(.105,-.02),(.05,-.06),(.034,-.10),(.001,-.10)],20).rot('x',90),'#d8402f',b,.4); c.add(tube([(0,.08,0),(0,.42,0)],.027,8),'#c98d4b',b)
    b=B('colis'); c.add(box(.30,.24,.24,.015),'#c08a52',b,.9); c.add(box(.306,.05,.246,.012),'#e8d9a0',b); c.add(box(.05,.246,.246,.012),'#d8322c',b)
    b=B('camembert'); c.add(cyl(.20,.12,.03,22),'#f6ecd2',b,.8); c.add(cyl(.14,.012,.004,20).at(0,0,.064),'#d8322c',b)
    b=B('carte'); c.add(box(.20,.30,.012,.004,1),'#fffaf0',b,.4); [c.add(extr(star(.07,.03,4),.004,.0).rot('x',90).at(0,0,s*.009),'#d8322c',b) for s in (1,-1)]
    b=B('boule'); c.add(sph(.13,seg=18,ring=12),'#c4ccd8',b,.15,.95); [c.add(torus(.131,.006,22,4).rot('x',a),'#7d8798',b,.3,.9) for a in (0,60,120)]
    b=B('bouchon'); c.add(tube([(0,.14,0),(0,0,0),(0,-.14,0)],[.075,.085,.125],12),'#d9a86a',b,.9)
    b=B('harpon'); c.add(tube([(0,.45,0),(0,-.30,0)],.02,7),'#cfd6e0',b,.2,.95); c.add(cone(.06,.18,8).rot('x',90).at(0,-.38,0),'#cfd6e0',b,.15,.95); [c.add(tube([(0,-.36,0),(s*.08,-.26,0)],[.018,.004],5),'#cfd6e0',b,.15,.95) for s in (1,-1)]
    b=B('crepe'); c.add(cyl(.26,.025,.01,24),'#f0c878',b,.6,colf=lambda x,y,z:mix('#f0c878','#a5642a',.5+.5*sin(x*40)*cos(y*46)))
    b=B('goutte'); c.add(sph(.15,.19,.15,12,9),'#ffd23e',b,.2,emit=.3); c.add(sph(.07,seg=8,ring=6).at(0,.20,.02),'#ffd23e',b,.2,emit=.3)
    b=B('fiente'); c.add(sph(.07,.07,.09,9,7),'#fffaf0',b,.3); c.add(sph(.04,seg=7,ring=5).at(0,0,.09),'#8d95a8',b,.3)
    b=B('seringue'); c.add(cyl(.05,.30,.01,12).rot('x',90),'#ff5f8a',b,.1,emit=.3); c.add(tube([(0,-.15,0),(0,-.34,0)],[.012,.003],6),'#cfd6e0',b,.15,.9); c.add(cyl(.07,.02,.005,12).rot('x',90).at(0,.17,0),'#fffaf0',b)
    b=B('abeille'); c.add(sph(.06,.085,.06,11,9),'#ffc22e',b,.5,colf=lambda x,y,z:'#2a1a10' if int((y+.085)/.034)%2 else '#ffc22e'); [c.add(sph(.05,.034,.008,8,5).rot('y',s*-25).at(s*.055,0,.06),'#eaf6ff',b,.1) for s in (1,-1)]; [c.add(sph(.015,seg=6,ring=5).at(s*.028,-.075,.015),'#17171c',b,.1) for s in (1,-1)]
    b=B('peinture'); c.add(sph(.14,.16,.13,12,9),'#ff4fa0',b,.15,emit=.2); [c.add(sph(r,seg=7,ring=5).at(x,y,z),'#ff4fa0',b,.15,emit=.2) for x,y,z,r in ((.10,.14,.05,.05),(-.08,.2,-.02,.04),(.02,.27,.04,.03))]
    b=B('enclume'); e=lambda g:g.sc(1.5); c.add(e(box(.16,.12,.05,.012)),'#4a5060',b,.4,.85); c.add(e(box(.09,.08,.08,.012).at(0,0,.055)),'#4a5060',b,.4,.85); c.add(e(box(.24,.13,.07,.015).at(0,0,.12)),'#5a6274',b,.35,.9); c.add(e(cone(.05,.13,10).rot('y',90).at(.18,0,.125)),'#5a6274',b,.35,.9)
    b=B('baguette'); c.add(tube([(0,0,-.50),(0,-.01,-.2),(0,-.01,.2),(0,0,.50)],[.045,.085,.085,.045],12,12),'#d98a3a',b,.72,col2='#b5641f'); [c.add(sph(.024,.018,.075,9,6).rot('y',38).at(0,-.086,z),'#f5cf8e',b,.9) for z in np.linspace(-.36,.36,6)]
    b=B('neige'); c.add(ouvre(sph(.52,seg=36,ring=24)).at(0,0,.55),'#9fd4f5',b,.03,.0,emit=.10); c.add(torus(.435,.022,30,6).rot('x',90).at(0,-.29,.60),'#ffffff',b,.1); c.add(sph(.44,.40,.16,20,8).at(0,.02,.22),'#ffffff',b,.8); c.add(box(.24,.2,.2,.02).at(-.10,-.05,.42),'#c4623a',b); c.add(extr([(-.17,0),(.17,0),(0,.17)],.26,.02).at(-.10,-.05,.52),'#ffffff',b,.8); c.add(box(.07,.02,.10,.005).at(-.10,-.16,.38),'#5a3020',b); [c.add(cone(.13-i*.03,.0,.16).at(.18,-.05,.36+i*.10),'#2f8f5a',b) for i in range(3)]; c.add(lathe([(.001,0),(.46,0),(.48,.06),(.40,.20),(.36,.24),(.001,.24)],24),'#8a3a20',b,.4); c.add(torus(.40,.03,24,6).at(0,0,.20),'#e8b93a',b,.25,.9); [c.add(sph(.03,seg=6,ring=5).at(.44*cos(i*2.4)*math.sqrt(1-((i/14)*1.2-.3)**2),.44*sin(i*2.4)*math.sqrt(1-((i/14)*1.2-.3)**2),.55+.44*((i/14)*1.2-.3)),'#ffffff',b,.9) for i in range(14)]
    b=B('tasse'); c.add(lathe([(.001,.02),(.18,.02),(.30,.10),(.36,.36),(.35,.40),(.32,.38),(.27,.14),(.001,.10)],24),'#fffaf0',b,.2); c.add(cyl(.325,.02,.004,24).at(0,0,.33),'#4a2412',b,.1); c.add(torus(.12,.03,16,6,-100,100).rot('x',90).at(.36,0,.23),'#fffaf0',b,.2); c.add(lathe([(.001,0),(.40,.0),(.52,.05),(.50,.06),(.001,.025)],26),'#fffaf0',b,.2); c.add(torus(.352,.015,24,5).at(0,0,.36),'#d8322c',b); c.add(sph(.12,.07,.012,12,5).at(.02,-.05,.343),'#c98a4a',b,.3)
    b=B('marmite'); c.add(lathe([(.001,.04),(.34,.04),(.50,.16),(.54,.40),(.52,.44),(.46,.42),(.44,.2),(.001,.16)],26),'#d8322c',b,.25); c.add(cyl(.47,.03,.004,26).at(0,0,.38),'#ffd23e',b,.2,emit=.2); c.add(tube([(.50,0,.32),(.70,0,.36),(.92,0,.40)],[.045,.04,.05],8,6),'#6b3f22',b); [c.add(tube([(.2*cos(a),.2*sin(a),.38),(.42*cos(a),.42*sin(a),.78)],[.012,.016],6),k_,b,.4) for a,k_ in ((.8,'#2f7ab8'),(2.6,'#4f9a3a'),(4.4,'#ffc22e'))]; [c.add(sph(.05,seg=8,ring=6).at(.3*cos(a),.3*sin(a),.41),'#ffe27a',b,.2) for a in (0,1.7,3.3,5)]
    b=B('fusee'); c.add(tube([(0,0,-.30),(0,0,.28)],.10,12,cap='flat'),'#d8322c',b,.4); [c.add(torus(.102,.016,14,5).at(0,0,z),'#ffc22e',b,.4) for z in (-.2,0,.2)]; c.add(cone(.14,.24,14).at(0,0,.40),'#2f62b8',b,.4); c.add(tube([(.09,0,-.2),(.09,0,-.95)],.016,5),'#c98d4b',b); [c.add(extr([(0,0),(.12,-.06),(.12,-.16),(0,-.10)],.02,.004).at(.09,0,-.15).rot('z',i*120),'#2f62b8',b) for i in range(3)]
    b=B('megaphone'); c.add(lathe([(.07,0),(.09,.08),(.14,.36),(.30,.62),(.32,.62),(.32,.66),(.28,.65),(.12,.38),(.06,.1),(.001,.1)],22).rot('x',90),'#d8322c',b,.35); c.add(torus(.31,.022,24,6).rot('x',90).at(0,-.64,0),'#fffaf0',b); c.add(cyl(.085,.14,.02,14).rot('x',90).at(0,.05,0),'#fffaf0',b,.35); c.add(tube([(0,-.08,-.08),(0,-.02,-.30)],[.035,.03],8),'#33363f',b)
    b=B('ventilo'); c.add(torus(.42,.03,28,6).rot('x',90),'#4a90c8',b,.35); [c.add(sph(.16,.03,.075,10,6).at(.20,0,0).rot('y',i*120).rot('x',0),'#dff2ff',b,.2) for i in range(3)]; c.add(sph(.07,seg=10,ring=7),'#e8b93a',b,.25,.9); [c.add(tube([(0,-.05,0),(.40*cos(a),-.05,.40*sin(a))],.008,4),'#cfd6e0',b,.2,.9) for a in np.linspace(0,2*pi,13)[:-1]]; c.add(cyl(.05,.40,.01,10).at(0,.02,-.60),'#4a90c8',b); c.add(cyl(.24,.05,.02,18).at(0,.02,-.80),'#4a90c8',b)
    b=B('pancarte'); c.add(tube([(0,0,-.55),(0,0,.45)],.025,7),'#c98d4b',b); c.add(box(.86,.04,.52,.012).at(0,-.02,.50),'#fffaf0',b); c.add(text('GRÈVE',.22,.02).at(0,-.045,.55),'#d8322c',b); c.add(box(.56,.02,.03,.004).at(0,-.045,.36),'#17171c',b)
    b=B('caisse'); c.add(box(.56,.56,.46,.02).at(0,0,.25),'#c98d4b',b); [c.add(box(.60,.60,.07,.012).at(0,0,z),'#8a5a30',b) for z in (.05,.45)]; [c.add(box(.08,.59,.40,.01).at(x,0,.25),'#8a5a30',b) for x in (-.2,.2)]; [c.add(lathe([(.001,0),(.05,0),(.05,.20),(.02,.28),(.02,.36),(.001,.36)],10).at(x,y,.40),'#e0214a',b,.1,emit=.25) for x,y in ((-.12,-.12),(.12,-.1),(0,.12))]
    b=B('note'); c.add(tube([(0,0,0),(0,0,.36),(.14,0,.28),(.16,0,.18)],[.018,.018,.03,.008],6,10),'#fffaf0',b,.3,emit=.4); c.add(sph(.085,.04,.06,10,6).at(-.05,0,0),'#fffaf0',b,.3,emit=.4)
    b=B('etoile'); c.add(extr(star(.5,.24),.16,.05,2),'#ffc22e',b,.25,.6,emit=0); 
    still(c); return c
