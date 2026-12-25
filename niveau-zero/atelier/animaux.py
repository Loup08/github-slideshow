# Les bêtes du monde : cerf, renard, cheval, sanglier, mouton, vache. Corps sculptés et robes peintes ici ; foulées tirées d'animations libres (Quaternius, domaine public).
# python animaux.py cerf …   puis   python animaux.py <cheval.glb>  → js/betes.js
import sys; from sculpture import *
def melc(a,b,t): return a+(b-a)*np.clip(t,0,1)[:,None]
def h3(*l): return [hexa(x) for x in l]
def poil(P,N,ech=1.): # relief de pelage couché vers l'arrière et le bas
    q=P/ech; g=bruit(q*V(120,46,46)+fbm(q*7,3)[:,None]*2.2); b=bruit(q*V(230,90,90)); return ech*(g*.0016+b*.0009+fbm(q*9,3)*.004),g*.5+b*.3
def quad(nom,H,vox,tris,tex,d,robe,ech=1.):
    S=Sculpt(nom,H,vox,tris,tex); S.net=.0035; matiere('robe','808080','808080',robe); matiere('noir','0c0a0a','141010'); matiere('oeil','0a0706','1a0f08'); matiere('corne','4a4038','1f1a16',lambda P,N:(.0012*np.sin(P[:,1]*160+fbm(P*30,2)*3),.4+fbm(P*26,3),0)); matiere('bois','b79a74','5d4530',lambda P,N:(.002*fbm(P*V(90,30,90),3),.5-(P[:,1]-H*1.2)*1.2+fbm(P*24,3)*.7,0)); matiere('ivoire','cfc3a4','a8966c'); matiere('chair','c08a7c','8d5b50')
    b=d['corps']; S.o('corps',None,(0,b[len(b)//2][1],0)); c0,c1=d['cou']; S.o('cou','corps',c0); S.o('tete','cou',c1); S.o('queue1','corps',d['queue'][0]); S.o('queue2','queue1',d['queue'][1])
    if d.get('bois'): S.o('bois','tete',d['bois'])
    ja,jr=d['av'],d['ar']; S.sym=True; S.o('orG','tete',d['oreille'][0]); S.o('avG','corps',ja[0]); S.o('avbG','avG',ja[2]); S.o('avpG','avbG',ja[3]); S.o('arG','corps',jr[0]); S.o('arbG','arG',jr[2]); S.o('arpG','arbG',jr[3]); S.sym=False
    for (z,y,r,ax),(z2,y2,r2,ax2) in zip(b,b[1:]): S.cap((0,y,z),(0,y2,z2),r,r2,'corps','robe',.06*ech,apl=((ax+ax2)/2,1,1))
    for a in d.get('masses',[]): S.ell(a[0],a[1],a[2],'robe',a[3] if len(a)>3 else .05*ech,a[4] if len(a)>4 else (0,0,0))
    r0,r1=d['rcou']; m=mel(V(*c0),V(*c1),.5)+V(0,-.02*ech,.0); S.cap(c0,m,r0,(r0+r1)*.5,'cou','robe',.07*ech,apl=(.78,1,1)); S.cap(m,c1,(r0+r1)*.5,r1,'cou','robe',.03*ech,apl=(.82,1,1))
    for a in d['tete']: # crâne, joues, museau
        if a[0]=='e': S.ell(a[1],a[2],'tete','robe',a[3],a[4] if len(a)>4 else (0,0,0))
        else: S.cap(a[1],a[2],a[3],a[4],'tete','robe',a[5],apl=a[6] if len(a)>6 else (1,1,1))
    S.ell(d['truffe'][0],d['truffe'][1],'tete',d.get('nez','noir'),.004*ech)
    q=d['queue']; rq=d['rqueue']; mq=d.get('mqueue','robe'); S.arc(q[0],mel(V(*q[0]),V(*q[1]),.5)+V(0,.01,-.01),q[1],rq[0],rq[1],'queue1',mq,.025*ech,5); S.arc(q[1],q[2],q[3],rq[1],rq[2],'queue2',mq,.01*ech,7)
    S.sym=True; e,re=d['oeil']; S.ell(e,(re*.8,re,re*1.15),'tete','oeil',.002*ech); S.ell((e[0]-re*.25,e[1]+re*.72,e[2]),(re*.95,re*.42,re*1.5),'tete','robe',.004*ech)
    o,p,lo,R=d['oreille']; S.ell(p,(lo[0],lo[1],lo[2]),'orG','robe',.012*ech,R); S.ell(tuple(V(*p)+rot(*R)@V(0,.0,lo[2]*.9)),(lo[0]*.62,lo[1]*.78,lo[2]*.75),'orG','robe',.004*ech,R,op=0)
    for L_,n in((ja,'av'),(jr,'ar')):
        k=L_[4]; S.cap(L_[0],L_[1],k[0],k[1],n+'G','robe',.05*ech,.012*ech,apl=(.72,1,1)); S.cap(L_[1],L_[2],k[1],k[2],n+'G','robe',.022*ech,.004*ech); S.ell(L_[2],(k[2]*1.12,k[2]*1.35,k[2]*1.2),n+'G','robe',.012*ech); S.cap(L_[2],L_[3],k[2]*.86,k[3],n+'bG','robe',.010*ech); S.ell(L_[3],(k[3]*1.2,)*3,n+'pG','robe',.008*ech)
        f=V(*L_[3]); 
        if d.get('patte'): S.ell((f[0],f[1]*.55,f[2]+k[3]*.9),(k[3]*1.25,f[1]*.6,k[3]*2.0),n+'pG','robe',.010*ech); [S.crb([(f[0]+x*k[3],f[1]*.35,f[2]+k[3]*2.6),(f[0]+x*k[3]*1.1,.004,f[2]+k[3]*3.2)],[.004*ech,.001],n+'pG','noir',.002) for x in(-.7,0,.7)]
        else:
            q=V(f[0],f[1]*.45,f[2]+k[3]*.75); S.cap(f,q,k[3]*.95,k[3]*1.0,n+'pG','robe',.008*ech)
            for x in ((0,) if d.get('sabot') else (-.42,.42)): S.cap((q[0]+x*k[3],f[1]*.42,q[2]+k[3]*.15),(q[0]+x*k[3]*1.15,f[1]*.06,q[2]+k[3]*.75),k[3]*(.95 if x==0 else .62),k[3]*(1.2 if x==0 else .74),n+'pG','corne',.004*ech)
    S.sym=False; return S
def flancs(P,y0,y1): return L(y0,y1,P[:,1])
def cerf():
    B,C,D,W,K,O=h3('8a5230','c98a52','4a2a1a','ece0c6','241a16','f2e8d4')
    def robe(P,N):
        r,t=poil(P,N); x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; bl=fbm(P*5,3); c=melc(C,B,L(.80,1.02,y)+bl*.3); c=melc(c,D,L(.045,.0,x)*L(1.00,1.05,y)*(z<.45)*.8); f1,b,te=cellules(P*V(.6,1,1)+3,.088,4); ta=L(.27,.17,f1)*L(.80,.86,y)*L(1.045,1.0,y)*(z<.36)*(z>-.52); c=melc(c,O,ta*.92)
        c=melc(c,W,L(.845,.775,y)*L(.10,.0,np.abs(z)-.30)*L(.0,-.45,N[:,1])); c=melc(c,O,L(-.47,-.54,z)*L(.16,.09,np.hypot(x,(y-.90)*.8))) # ventre et miroir blancs
        c=melc(c,D,L(.62,.30,y)*.35); te_=L(.60,.72,z)*L(1.16,1.26,y); c=melc(c,O,te_*L(1.325,1.285,y+bl*.02)*.75+te_*L(.028,.015,np.hypot(x-.052,(y-1.405)*1.2)+np.abs(z-.80)*.3)*.5); c=melc(c,D,te_*L(.03,.0,x)*L(.80,.90,z)*.7); c=melc(c,W,L(.075,.02,x)*L(.42,.52,z)*L(-.1,.5,N[:,2])*L(1.24,1.12,y)*.7); return r,np.clip(c*(1+t[:,None]*.20),0,1),0
    d=dict(corps=[(-.44,.95,.135,.86),(-.20,.925,.148,.92),(.08,.915,.160,.90),(.36,.945,.150,.80)],masses=[((0,.99,.33),(.075,.13,.15),'corps'),((0,.985,-.42),(.10,.105,.13),'corps')],cou=[(0,1.00,.42),(0,1.315,.655)],rcou=(.118,.064),
      tete=[('e',(0,1.375,.725),(.060,.068,.088),.03),('c',(0,1.355,.76),(0,1.300,.925),.049,.027,.03,(.92,1,1)),('e',(0,1.32,.75),(.045,.05,.07),.03)],truffe=((0,1.308,.948),(.019,.015,.014)),oeil=((.050,1.388,.775),.0145),oreille=((.045,1.42,.685),(.112,1.468,.665),(.030,.078,.016),(-18,28,-58)),bois=(.0,1.43,.71),
      av=[(.085,.92,.34),(.105,.66,.30),(.100,.43,.33),(.100,.095,.335),(.082,.052,.030,.021)],ar=[(.085,.95,-.36),(.112,.68,-.27),(.105,.475,-.52),(.105,.095,-.47),(.120,.066,.031,.022)],queue=[(0,.985,-.545),(0,.94,-.60),(0,.90,-.625),(0,.86,-.625)],rqueue=(.034,.030,.010))
    S=quad('cerf',1.75,.0062,2600,1024,d,robe); S.sym=True
    S.arc((.030,1.425,.715),(.135,1.50,.56),(.235,1.70,.52),.0155,.011,'bois','bois',.008,7); S.arc((.235,1.70,.52),(.285,1.84,.54),(.215,1.985,.64),.011,.003,'bois','bois',.004,6); S.arc((.050,1.455,.690),(.070,1.52,.80),(.085,1.63,.865),.011,.003,'bois','bois',.006,5); S.arc((.190,1.605,.525),(.225,1.70,.63),(.235,1.80,.685),.010,.003,'bois','bois',.005,5); S.arc((.262,1.80,.545),(.30,1.87,.47),(.325,1.95,.44),.008,.002,'bois','bois',.004,5); S.sym=False; cuire(S)
def renard():
    B,C,D,W=h3('c4581c','e08a34','2a1a16','efe6d6')
    def robe(P,N):
        r,t=poil(P,N,.6); x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; bl=fbm(P*11,3); c=melc(C,B,L(.32,.44,y)+bl*.4); c=melc(c,D,L(.20,.13,y+bl*.02)*(np.abs(z)<.34)); c=melc(c,W,L(.325,.285,y)*L(.05,-.5,N[:,1])*(np.abs(z)<.26)); c=melc(c,W,(z>.17)*L(.06,.02,x)*L(.46,.36,y)*L(-.1,.4,N[:,2])); te=(z>.36)&(y>.40); c=melc(c,W,te*(L(.505,.480,y)*L(.012,.030,x)+L(.485,.465,y))); c=melc(c,D,te*L(.592,.635,y)*.9*(N[:,2]<.35)); c=melc(c,D,te*L(.020,.012,np.hypot(x-.038,(y-.532)*1.4)+np.abs(z-.475)*.25)*.6); c=melc(c,W,(z<-.52)*L(-.69,-.76,z)); c=melc(c,D,(z<-.34)*L(-.62,-.70,z)*L(-.76,-.70,z)*.5); return r,np.clip(c*(1+t[:,None]*.22),0,1),0
    d=dict(corps=[(-.20,.365,.070,.86),(-.02,.355,.074,.90),(.16,.365,.080,.82)],masses=[((0,.38,.17),(.055,.075,.075),'corps',.03)],cou=[(0,.395,.215),(0,.480,.355)],rcou=(.074,.056),
      tete=[('e',(0,.520,.415),(.066,.054,.062),.02),('c',(0,.503,.450),(0,.474,.578),.034,.0125,.030,(1,.9,1)),('e',(.0,.470,.395),(.072,.046,.050),.03),('e',(.0,.492,.425),(.066,.038,.045),.02)],truffe=((0,.480,.591),(.0095,.008,.008)),oeil=((.0365,.531,.462),.0088),oreille=((.036,.560,.392),(.046,.578,.390),(.030,.026,.013),(-8,18,-16)),patte=1,
      av=[(.045,.35,.165),(.052,.25,.150),(.048,.165,.165),(.048,.040,.165),(.046,.028,.0185,.0145)],ar=[(.045,.365,-.165),(.060,.265,-.115),(.054,.180,-.225),(.054,.040,-.205),(.062,.038,.0175,.0145)],queue=[(0,.385,-.255),(0,.340,-.40),(0,.27,-.58),(0,.285,-.78)],rqueue=(.030,.058,.010))
    S=quad('renard',.66,.0030,2300,1024,d,robe,.5); S.sym=True; [S.cap((.046+k*.016,.575,.390),(.056,.648,.384),.0135,.0025,'orG','robe',.010,apl=(1,1,.62)) for k in(-1,0,1)]; S.sym=False; S.ell((0,.300,-.545),(.058,.060,.125),'queue2','robe',.03,(12,0,0)); cuire(S)
def cheval():
    B,C,D,W=h3('6e3a1e','94582e','140e0c','e8dcc8')
    def robe(P,N):
        r,t=poil(P,N,1.2); x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; bl=fbm(P*3,3); c=melc(B,C,L(1.15,1.5,y)*.5+bl*.8+.3); c=melc(c,D,L(.62,.34,y)*(np.abs(z)<.95)*.95); te=(z>.98)&(y>1.4); c=melc(c,D,te*L(1.60,1.50,y)*L(1.22,1.32,z)*.8); c=melc(c,W,te*L(.030,.016,x+bl*.01)*L(1.60,1.66,y)*L(1.93,1.84,y)*L(-.1,.4,N[:,2]+N[:,1]*.4)); c=melc(c,D,(x<.062)*L(-.2,-.6,N[:,2])*0); return r*.6,np.clip(c*(1+t[:,None]*.10),0,1),0
    d=dict(corps=[(-.60,1.20,.235,.92),(-.25,1.15,.235,1.0),(.12,1.13,.250,.96),(.50,1.19,.225,.84)],masses=[((0,1.33,.48),(.10,.17,.20),'corps',.08),((0,1.27,-.56),(.20,.17,.22),'corps',.08),((0,1.16,.68),(.15,.17,.12),'corps',.06)],cou=[(0,1.30,.60),(0,1.77,.985)],rcou=(.205,.105),
      tete=[('e',(0,1.80,1.07),(.085,.115,.125),.05),('c',(0,1.76,1.10),(0,1.545,1.335),.088,.054,.05,(.86,1,1)),('e',(0,1.70,1.09),(.062,.105,.115),.05),('e',(0,1.530,1.345),(.054,.056,.056),.03)],truffe=((0,1.522,1.385),(.030,.026,.018)),nez='robe',oeil=((.073,1.79,1.145),.021),oreille=((.045,1.90,1.02),(.052,1.965,1.015),(.026,.072,.018),(-8,10,-8)),sabot=1,
      av=[(.14,1.15,.50),(.165,.82,.47),(.155,.53,.50),(.155,.125,.50),(.150,.082,.050,.036)],ar=[(.14,1.22,-.56),(.175,.86,-.45),(.165,.58,-.74),(.165,.125,-.68),(.205,.108,.052,.038)],queue=[(0,1.32,-.80),(0,1.10,-.93),(0,.80,-1.00),(0,.52,-.96)],rqueue=(.050,.075,.020),mqueue='crin')
    matiere('crin','1c1210','0a0706',lambda P,N:(.004*np.sin(P[:,2]*220+P[:,1]*60+fbm(P*8,3)*8),.5+fbm(P*V(60,6,60),3),0)); S=quad('cheval',2.05,.0088,2800,1024,d,robe,1.4)
    for i in range(11): # crinière : mèches tombant d'un côté
        t=i/10; p=mel(V(0,1.50,.56),V(0,1.925,.985),t); s=1 if i%4 else -1; S.arc(p+V(0,.01,0),p+V(.10*s,.03,-.03),p+V(.115*s,-.20-.05*np.sin(i*2.3),-.02+.03*np.sin(i)),.034,.008,'cou' if t<.85 else 'tete','crin',.012,6)
    S.arc((0,1.925,1.03),(.01,1.94,1.12),(.015,1.80,1.185),.032,.008,'tete','crin',.010,6); S.sym=True; S.ell((.030,1.555,1.385),(.011,.015,.012),'tete','noir',.004,op=1); S.sym=False; cuire(S)
def sanglier():
    B,C,D=h3('3a2c24','6e5844','191210')
    def robe(P,N):
        r,t=poil(P,N,1.1); x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; bl=fbm(P*6,3); c=melc(B,C,.35+bl*.9+t*.5); c=melc(c,D,L(.06,.0,x)*L(.72,.80,y)*.8+L(.34,.20,y)*.85); c=melc(c,C*1.15,(z>.50)*L(.50,.44,y)*L(.70,.6,z)*.6); return r*2.2,np.clip(c*(1+t[:,None]*.35),0,1),0
    d=dict(corps=[(-.36,.56,.165,.84),(-.12,.57,.190,.86),(.16,.61,.215,.80),(.34,.61,.185,.78)],masses=[((0,.74,.16),(.08,.13,.24),'corps',.08)],cou=[(0,.62,.34),(0,.575,.52)],rcou=(.180,.130),
      tete=[('e',(0,.575,.55),(.100,.115,.130),.05),('c',(0,.545,.62),(0,.430,.870),.082,.043,.05,(.86,1,1)),('e',(0,.48,.66),(.060,.060,.12),.04)],truffe=((0,.424,.895),(.044,.040,.016)),nez='chair',oeil=((.068,.585,.655),.0115),oreille=((.065,.665,.535),(.098,.715,.520),(.042,.070,.018),(-14,10,-30)),
      av=[(.10,.56,.28),(.115,.40,.26),(.105,.24,.28),(.105,.070,.28),(.100,.058,.034,.026)],ar=[(.10,.58,-.30),(.125,.41,-.24),(.115,.27,-.42),(.115,.070,-.385),(.130,.074,.034,.026)],queue=[(0,.66,-.515),(0,.58,-.555),(0,.52,-.565),(0,.45,-.560)],rqueue=(.018,.012,.018))
    S=quad('sanglier',1.0,.0052,2300,1024,d,robe); S.sym=True; S.arc((.050,.440,.80),(.090,.440,.83),(.078,.515,.835),.013,.002,'tete','ivoire',.004,6); S.ell((.016,.426,.910),(.008,.011,.005),'tete','noir',.001); S.sym=False
    for i in range(12): t=i/11; z=.46-.80*t; S.crb([(0,.80-.10*abs(t-.35)-.06*t,z),(0,.885-.10*abs(t-.35)-.09*t,z-.075)],[.022,.002],'corps' if t>.12 else 'cou','robe',.012)
    cuire(S)
def mouton():
    W,G,K,F=h3('d9cfb8','a89c82','2a211d','4a3a32')
    def robe(P,N):
        x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; nu=((y<.36)|((z>.555)&(y<.93)&(y>.5)))|((y<.44)&(z>.0)&(N[:,1]<-.9)); f1,b,te=cellules(P+.02*np.stack([bruit(P*30),bruit(P*30+9),bruit(P*30+5)],1),.024,5); q=fbm(P*22,3); la=.010*(1-f1)+.008*q; c=melc(W,G,(1-L(0,.35,b))*.18+(te-.5)*.25+q*.6+L(.62,.45,y)*.35+.12); r,t=poil(P,N,.7); k=melc(K,F,.4+t); return np.where(nu,r*.5,la),np.where(nu[:,None],k,c),0
    d=dict(corps=[(-.30,.60,.205,.94),(-.05,.60,.222,.98),(.22,.61,.205,.92)],masses=[((0,.72,-.02),(.17,.12,.32),'corps',.08)],cou=[(0,.68,.30),(0,.825,.485)],rcou=(.158,.112),
      tete=[('e',(0,.845,.535),(.068,.075,.085),.02),('c',(0,.825,.575),(0,.735,.705),.057,.036,.04,(.85,1,1)),('e',(0,.905,.480),(.080,.050,.070),.02)],truffe=((0,.727,.735),(.017,.013,.010)),oeil=((.057,.848,.600),.0125),oreille=((.065,.865,.530),(.130,.845,.525),(.020,.066,.013),(0,8,-104)),
      av=[(.095,.56,.24),(.105,.42,.22),(.100,.25,.235),(.100,.065,.235),(.090,.048,.029,.022)],ar=[(.095,.58,-.26),(.115,.41,-.20),(.108,.27,-.35),(.108,.065,-.32),(.110,.058,.029,.022)],queue=[(0,.68,-.47),(0,.60,-.505),(0,.54,-.515),(0,.48,-.505)],rqueue=(.040,.040,.022))
    S=quad('mouton',.98,.0050,2300,1024,d,robe,.8); cuire(S)
def vache():
    W,K,P_,G=h3('ddd4c4','1a1412','c79488','8d8272')
    def robe(P,N):
        r,t=poil(P,N,1.2); x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]; q=P*V(1.9,2.1,2.1)+V(np.sign(1),0,0)+np.sign(P[:,:1])*V(1.7,0,.9)*L(.0,.12,x)[:,None]; m=fbm(q,2); ta=L(.02,.06,m+.05); c=melc(W,K,ta); c=melc(c,W,L(.62,.50,y)); c=melc(c,G,L(.22,.10,y)*.5); te=(z>.88)&(y>1.0); c=np.where(te[:,None],melc(np.broadcast_to(K,c.shape),W,L(.045,.030,x+fbm(P*9,2)*.02)+L(1.13,1.08,y)),c); c=melc(c,P_,te*L(1.085,1.055,y)*L(1.17,1.22,z)); return r*.6,np.clip(c*(1+t[:,None]*.12),0,1),0
    d=dict(corps=[(-.62,1.08,.245,.98),(-.25,1.02,.290,1.04),(.15,1.00,.290,1.0),(.52,1.06,.240,.84)],masses=[((0,1.24,-.60),(.21,.12,.20),'corps',.08),((0,1.24,.45),(.11,.13,.22),'corps',.08),((0,.92,.66),(.09,.17,.12),'corps',.07)],cou=[(0,1.18,.60),(0,1.33,.93)],rcou=(.195,.135),
      tete=[('e',(0,1.355,1.00),(.110,.110,.115),.05),('c',(0,1.31,1.06),(0,1.115,1.255),.094,.070,.05,(.92,1,1)),('e',(0,1.105,1.265),(.075,.060,.055),.03)],truffe=((0,1.115,1.312),(.050,.032,.014)),nez='chair',oeil=((.096,1.345,1.090),.0205),oreille=((.10,1.385,.965),(.205,1.375,.950),(.045,.105,.018),(0,10,-98)),
      av=[(.15,1.02,.48),(.175,.76,.45),(.165,.46,.48),(.165,.110,.48),(.145,.086,.056,.043)],ar=[(.16,1.10,-.58),(.19,.78,-.48),(.175,.54,-.75),(.175,.110,-.70),(.190,.104,.056,.044)],queue=[(0,1.26,-.84),(0,.95,-.90),(0,.70,-.915),(0,.42,-.905)],rqueue=(.030,.018,.030))
    S=quad('vache',1.5,.0088,2700,1024,d,robe,1.4); S.sym=True; S.arc((.080,1.455,.965),(.205,1.465,.955),(.225,1.585,1.02),.026,.004,'tete','ivoire',.012,7); S.ell((.028,1.120,1.322),(.011,.012,.006),'tete','noir',.002); S.cap((.045,.72,-.38),(.050,.665,-.375),.017,.010,'corps','chair',.02); S.sym=False; S.ell((0,.775,-.42),(.115,.085,.14),'corps','chair',.04); cuire(S)
BETES=['cerf','renard','cheval','sanglier','mouton','vache']
def foulees(f): # angles des pattes sur un cycle, lus sur le squelette animé
    import struct; b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); d=b[28+n:]; T={5126:(np.float32,4)}; NC={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}
    def acc(k): a=g['accessors'][k]; v=g['bufferViews'][a['bufferView']]; c=NC[a['type']]; return np.frombuffer(d,np.float32,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
    N=g['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}; nom={x.get('name'):i for i,x in enumerate(N)}; sk=g['skins'][0]; IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); rep={N[j]['name']:np.linalg.inv(m)[:3,3] for j,m in zip(sk['joints'],IB)}
    def mat(t,q,s): x,y,z,w=q; R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*np.array(s); M=np.eye(4); M[:3,:3]=R; M[:3,3]=t; return M
    ang=lambda v:np.arctan2(v[2],v[1]); R={}; J_=['BackUpLeg','BackLowLeg','BackFoot','FrontUpLeg','FrontLowLeg','FrontFoot']
    for cl,no in(('WalkSlow','pas'),('Walk','marche'),('Run','galop'),('Idle','repos')):
        a=[x for x in g['animations'] if x['name']==cl][0]; ch={}
        for c in a['channels']: s=a['samplers'][c['sampler']]; ch[(c['target']['node'],c['target']['path'])]=(acc(s['input'])[:,0],acc(s['output']))
        T_=max(t.max() for t,_ in ch.values()); K=24; O=[]
        for k in range(K):
            t=T_*k/K
            def val(i,p,de):
                if (i,p) not in ch: return np.array(N[i].get(p,de),float)
                ti,v=ch[(i,p)]; v=v[::3] if False else v; j=int(np.clip(np.searchsorted(ti,t)-1,0,len(ti)-2)) if len(ti)>1 else 0; j2=min(j+1,len(ti)-1); u=np.clip((t-ti[j])/max(ti[j2]-ti[j],1e-6),0,1); A,B=v[j],v[j2]; B=-B if p=='rotation' and A@B<0 else B; r=A+(B-A)*u; return r/np.linalg.norm(r) if p=='rotation' else r
            M={}
            def gl(i):
                if i not in M: m=mat(val(i,'translation',[0,0,0]),val(i,'rotation',[0,0,0,1]),val(i,'scale',[1,1,1])); M[i]=gl(par[i])@m if i in par and N[par[i]].get('name')!='Armature' else m
                return M[i]
            P={x:gl(nom[x])[:3,3] for x in rep}; l=[]
            for c in 'LR':
                for A in('Front','Back'):
                    u=ang(P[f'{A}LowLeg.{c}']-P[f'{A}UpLeg.{c}'])-ang(rep[f'{A}LowLeg.{c}']-rep[f'{A}UpLeg.{c}']); w=ang(P[f'{A}Foot.{c}']-P[f'{A}LowLeg.{c}'])-ang(rep[f'{A}Foot.{c}']-rep[f'{A}LowLeg.{c}']); w_=lambda x:(x+np.pi)%(2*np.pi)-np.pi; u,w=w_(u),w_(w); l+=[u,w_(w-u),(P[f'{A}Foot.{c}'][1]-rep[f'{A}Foot.{c}'][1])/7]
            po=lambda a,b_:ang(P[a]-P[b_])-ang(rep[a]-rep[b_]); l+=[(P['Body'][1]-rep['Body'][1])/7,po('Shoulders','Hips'),po('Neck','Shoulders'),po('Head','Neck')]; O.append(l)
        R[no]={'T':round(float(T_),3),'c':np.round(np.array(O),3).tolist()}; print(no,T_,'\n',np.round(np.array(O)[::4],2))
    return R
if __name__=='__main__':
    if sys.argv[1].endswith('.glb'):
        F_=foulees(sys.argv[1]); open(f'{JEU}/js/betes.js','w').write('// Écrit par atelier/animaux.py\nexport const FOULEES='+json.dumps(F_,separators=(',',':'))+';\nexport default {'+',\n'.join(n+':'+open(f'{TMP}/{n}.json').read() for n in BETES if os.path.exists(f'{TMP}/{n}.json'))+'};\n'); print(os.path.getsize(f'{JEU}/js/betes.js')//1024,'ko')
    else:
        for n in sys.argv[1:]: globals()[n]()
