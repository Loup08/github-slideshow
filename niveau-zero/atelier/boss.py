# Les sept boss : chacun a son corps à lui. « boss.py nom » sculpte et cuit ; « boss.py » assemble js/boss-corps.js
import os; _s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'creatures.py')).read().split('\nTOUS=')[0]; exec(_s)
_Sculpt,_cuire=Sculpt,cuire
def enrichir(base,nom,tris,vox,plus,haut=None): # reprend un corps connu, y ajoute des pièces, le cuit plus finement
    global Sculpt,cuire
    Sculpt=lambda n,h,v,t,tex=1024:_Sculpt(nom,haut or h,vox,tris,2048); cuire=lambda S:(plus(S),_cuire(S)); base(); Sculpt,cuire=_Sculpt,_cuire
def corde(S,c,Rx,Rz,r,bone,mat,n=26,pas=5.,inc=0.): # grosse corde torsadée autour d'une taille
    for q in(0,3.1416):
        p=[]
        for i in range(n+1): a=i/n*6.2832; t=a*pas+q; p.append((c[0]+np.cos(a)*(Rx+np.cos(t)*r*.55),c[1]+np.sin(t)*r*.55+np.sin(a)*inc,c[2]+np.sin(a)*(Rz+np.cos(t)*r*.55)))
        S.crb(p,[r*.62]*(n+1),bone,mat,.004)
def chaine(S,pts,r,bone,mat): # maillons croisés le long d'une ligne
    P=[V(*p) for p in pts]
    for a,b in zip(P[:-1],P[1:]):
        L_=float(np.linalg.norm(b-a)); n=max(1,round(L_/(r*2.3))); d=(b-a)/L_
        for i in range(n): c=a+d*L_*(i+.5)/n; S.ell(c,(r*(1.25 if i%2 else .5),r*1.35,r*(.5 if i%2 else 1.25)),bone,mat,.004)
def crane(S,c,e,bone,mat='os',R=(0,0,0)): # petit crâne ornemental
    M=rot(*R); q=lambda x,y,z:tuple(V(*c)+M@(V(x,y,z)*e)); S.ell(q(0,.1,0),(e*.8,e*.8,e*.9),bone,mat,.02,R); S.boi(q(0,-.62,.35),(e*.42,e*.35,e*.38),bone,mat,.04,R,ar=.03)
    for s in(-1,1): S.ell(q(.33*s,.02,.80),(e*.24,e*.22,e*.26),bone,'noir',.01,R,op=0); S.crb([q(.55*s,.5,-.1),q(1.2*s,1.0,-.1),q(1.35*s,1.7,.2)],[e*.24,e*.15,e*.01],bone,mat,.01)
    S.ell(q(0,-.32,.92),(e*.11,e*.17,e*.2),bone,'noir',.005,R,op=0)

NOMS={'azgarod':('3a0a10','5c0f16','d99a3a'),'morkhaim':('231d22','2c2226','c0702c'),'premier':('1d1a46','4a1740','e0b45c'),'ithuriel':('d8d4ea','8a1a1e','e0b45c')}
def vorn(): # un sanctuaire en ruine qui s'est levé
    S=Sculpt('vorn',6.4,.019,21000,2048); matiere('roche','77706a','383438',fissure(4.4,.07,.13)); EM['roche']=hexa('58d8ff'); matiere('taille','9a9184','4d4744',lambda P,N:(.030*np.minimum(cellules(P,.42)[1]*3,1)+.02*fbm(P*5,4),.4+.8*fbm(P*3,4),0)); matiere('mousse','64813a','2c4320',lambda P,N:(.055*fbm(P*3.2,5),.4+fbm(P*4,4),0)); matiere('cristal','7fe6ff','7fe6ff',em=True); matiere('noir','0c0e14','0c0e14'); matiere('tuile','2f5a63','14282f',lambda P,N:(.035*np.abs(np.sin(P[:,0]*17))+.012*np.sin(P[:,2]*22),.5+.6*fbm(P*4,3),0)); matiere('bois','8a2f22','3c120e',lambda P,N:(.012*bruit(P*V(2,12,12)),.4+.7*fbm(P*V(1,6,6),4),0)); matiere('corde','d2b988','8a6a3c',corne(3.)); matiere('or','d9a848','7a4c18',metal(4.,.08)); matiere('papier','f2ead8','c9b994',etoffe(3.,4))
    S.o('bassin',None,(0,2.1,0)); S.o('buste','bassin',(0,2.5,0)); S.o('coeur','buste',(0,3.4,.55)); S.o('tete','buste',(0,4.5,.55)); S.o('machoire','tete',(0,4.35,.65)); S.o('pagne1','bassin',(0,2.0,.55)); S.o('pagne2','pagne1',(0,1.35,.68)); S.sym=True; S.o('brasG','buste',(1.35,4.05,0)); S.o('avantG','brasG',(2.0,2.75,.05)); S.o('mainG','avantG',(2.2,1.45,.30)); S.o('cuisseG','bassin',(.62,1.95,0)); S.o('tibiaG','cuisseG',(.80,1.08,.12)); S.o('piedG','tibiaG',(.82,.28,0)); S.sym=False; S.o('arme','mainD',(-2.2,1.15,.40))
    # torse : deux moitiés de statue écartées, la lumière dans la faille
    S.boi((.64,3.62,-.05),(.66,.88,.82),'buste','roche',.16,(6,-6,-5),.26); S.boi((-.66,3.55,-.05),(.66,.88,.80),'buste','roche',.16,(6,6,7),.26); S.boi((.10,3.55,-.25),(.34,.95,.45),'buste','cristal',.05,(0,0,4),.05)
    for i in range(9): t=i/8; y=2.85+1.45*t; x=.03+.09*np.sin(i*2.1); d=rot(20+i*7,(i*67)%360,-30+i*13)@V(0,1,0); S.crb([(x,y,.38),tuple(V(x,y,.42)+d*V(.35,.30,.22)+V(0,0,.16))],[.13,.012],'coeur','cristal',.01)
    S.boi((0,2.55,0),(.78,.42,.55),'buste','taille',.22,(0,0,0),.16); S.boi((0,2.08,0),(.92,.32,.60),'bassin','taille',.08,(0,6,0),.12)
    for y,l in((4.05,.98),(3.05,.86)): S.sym=True; S.boi((l*.72,y,.70),(l*.30,.075,.12),'buste','or',.02,(4,10,-3),.03); S.sym=False
    S.sym=True; S.boi((.60,3.55,.76),(.30,.34,.06),'buste','taille',.03,(6,-6,-5),.03); S.boi((.60,3.55,.80),(.17,.17,.05),'buste','or',.02,(6,-6,45),.02); S.boi((.60,3.55,.83),(.09,.09,.05),'buste','roche',.01,(6,-6,45),.02); S.sym=False
    # corde sacrée et bandes de papier
    corde(S,(0,2.30,0),1.02,.72,.17,'bassin','corde',26,5,.05)
    for i in range(5): u=(i-2)/2; [S.boi((u*.72+(.045 if j%2 else -.045),2.02-j*.17,.80-abs(u)*.14),(.095,.095,.018),'pagne1','papier',.004,(4,0,14 if j%2 else -14),.01) for j in range(4)]
    S.cap((0,2.12,.62),(0,1.45,.72),.30,.33,'pagne1','bois',.02,apl=(1,1,.18)); S.cap((0,1.45,.72),(0,.82,.76),.33,.20,'pagne2','bois',.02,apl=(1,1,.18)); S.tor((0,1.62,.80),.17,.035,'pagne1','or',.01)
    # tête de gardien : casque à cornes, crocs, barbe de racines
    S.boi((0,4.62,.50),(.44,.42,.44),'tete','roche',.10,(6,0,0),.14); S.boi((0,4.86,.80),(.50,.11,.22),'tete','taille',.05,(20,0,0),.05); S.boi((0,4.60,.94),(.36,.085,.12),'tete','noir',.02,op=0); S.boi((0,4.52,.98),(.09,.17,.10),'tete','taille',.04,(-10,0,0),.04); S.boi((0,5.04,.45),(.50,.12,.50),'tete','tuile',.03,(4,0,0),.06); S.crb([(0,5.10,.75),(0,5.42,.85),(0,5.62,.72)],[.12,.08,.01],'tete','or',.03); S.boi((0,4.22,.78),(.34,.14,.30),'machoire','roche',.05,(-4,0,0),.07)
    for i in range(7): x=(i-3)*.095; S.arc((x,4.12,1.0-abs(x)*.4),(x*1.5,3.85,1.18),(x*1.3+.05*np.sin(i*3),3.45-.12*(i%3),1.12),.055,.008,'machoire','mousse',.03,6)
    S.sym=True; S.ell((.17,4.60,.90),(.10,.055,.06),'tete','cristal',.006,(0,14,-14)); S.crb([(.22,4.30,1.02),(.25,4.55,1.12),(.24,4.70,1.10)],[.065,.045,.006],'machoire','papier',.01); S.arc((.40,5.0,.45),(1.15,5.1,.55),(1.12,5.95,.75),.17,.015,'tete','roche',.05,12); [S.tor((.60+i*.13,5.02+i*.055+.03*i*i,.50+i*.02),.155-.012*i,.030,'tete','or',.01,(0,72,0)) for i in range(3)]; S.boi((.50,4.62,.55),(.10,.30,.30),'tete','tuile',.02,(0,-10,8),.05); S.sym=False
    S.grossir({'tete','machoire'},(0,3.75,.30),1.42)
    # épaules : deux toits de pagode, mousse, lanternes
    S.sym=True; S.boi((1.46,3.95,0),(.52,.48,.55),'brasG','roche',.10,(0,8,-16),.16)
    for e,(y,w) in enumerate(((4.36,.86),(4.68,.56))): S.boi((1.62+e*.02,y,0),(w,.065,w*.95),'brasG','tuile',.03,(0,0,-14),.04); S.boi((1.62+e*.02,y+.16,0),(w*.55,.15,w*.55),'brasG','bois',.03,(0,0,-14),.03); [S.crb([(1.62+a*w*.85,y-a*w*.22+.02,b*w*.85),(1.62+a*w*1.10,y-a*w*.26+.10,b*w*1.12),(1.62+a*w*1.18,y-a*w*.27+.30,b*w*1.18)],[.075,.06,.01],'brasG','or',.02) for a in(-1,1) for b in(-1,1)]
    S.crb([(1.66,4.92,0),(1.70,5.32,0)],[.07,.01],'brasG','or',.02); S.ell((1.45,4.44,-.35),(.45,.12,.35),'brasG','mousse',.06,(0,0,-14)); chaine(S,[(2.20,4.25,.75),(2.24,3.90,.78)],.045,'brasG','or'); S.boi((2.25,3.72,.78),(.12,.16,.12),'brasG','cristal',.01,ar=.04); S.boi((2.25,3.92,.78),(.19,.035,.19),'brasG','tuile',.01,ar=.02); S.boi((2.25,3.53,.78),(.15,.03,.15),'brasG','bois',.01,ar=.01)
    S.boi((1.82,3.28,.02),(.34,.58,.36),'brasG','roche',.12,(0,0,-22),.13); S.ell((1.98,2.76,.04),(.30,.28,.30),'brasG','taille',.05); S.boi((2.14,2.15,.14),(.48,.62,.48),'avantG','roche',.08,(-8,14,-8),.14)
    for y,q in((2.56,.50),(2.10,.55),(1.70,.52)): S.boi((2.14+(2.56-y)*.06,y,.14),(q,.07,q),'avantG','or',.02,(-8,14,-8),.03)
    S.boi((2.22,1.20,.34),(.42,.34,.42),'mainG','roche',.08,(0,14,0),.13); [(S.boi((2.03+i*.17,.90,.60),(.085,.13,.20),'mainG','taille',.03,(-10,0,0),.05),S.boi((2.03+i*.17,.80,.42),(.08,.12,.10),'mainG','roche',.03,(12,0,0),.04)) for i in range(4)]; S.boi((1.80,1.10,.62),(.10,.10,.24),'mainG','taille',.03,(0,30,0),.05)
    # jambes en piliers de temple
    S.boi((.68,1.62,.04),(.38,.52,.40),'cuisseG','roche',.12,(-6,0,5),.13); S.boi((.70,1.72,.42),(.30,.36,.07),'cuisseG','taille',.02,(-8,8,5),.03); S.ell((.80,1.10,.40),(.26,.26,.16),'tibiaG','or',.03); S.ell((.80,1.10,.50),(.12,.12,.10),'tibiaG','cristal',.01); S.boi((.82,.72,.06),(.40,.46,.42),'tibiaG','taille',.08,(4,10,0),.10); [S.boi((.82,y,.06),(.45,.06,.47),'tibiaG','roche',.02,(4,10,0),.03) for y in(.95,.62)]; S.boi((.84,.20,.18),(.50,.20,.66),'piedG','roche',.06,(0,6,0),.09); [S.boi((.62+i*.22,.12,.82),(.10,.12,.14),'piedG','taille',.02,(0,6,0),.05) for i in range(3)]; S.ell((.86,.42,-.25),(.35,.10,.25),'piedG','mousse',.05); S.sym=False
    # dos : un torii brisé et sa forêt de cristaux
    S.cap((-.62,2.9,-.88),(-.72,5.55,-1.05),.13,.12,'buste','bois',.03); S.cap((.62,2.9,-.88),(.80,4.75,-1.02),.13,.12,'buste','bois',.03); S.boi((-.35,5.42,-1.04),(.95,.10,.13),'buste','bois',.02,(0,0,9),.03); S.boi((-.42,5.70,-1.04),(1.25,.09,.20),'buste','tuile',.02,(0,0,9),.03); S.boi((-.05,4.88,-1.02),(.95,.08,.09),'buste','bois',.02,(0,0,4),.02)
    for x,y,l,a,b in((.0,3.9,1.5,-42,0),(.45,3.6,1.2,-52,-28),(-.5,3.5,1.3,-50,26),(.22,3.0,.9,-66,-10),(-.25,3.1,.95,-64,14)): d=rot(a,0,b)@V(0,1,0); c=V(x,y,-.80)+d*l*.4; S.boi(c,(.15*l**.5,l*.5,.15*l**.5),'buste','cristal',.02,(a,45,b),.03)
    S.ell((0,4.30,-.35),(1.2,.22,.60),'buste','mousse',.10,(8,0,0))
    # marteau : une lanterne de pierre emmanchée sur une poutre
    c=V(-2.2,1.10,.42); S.cap(c-V(0,0,1.0),c+V(0,0,2.5),.10,.11,'arme','bois',.01); [S.tor(c+V(0,0,z),.12,.035,'arme','or',.01) for z in(-.9,-.45,.45,.95,1.45)]; h=c+V(0,0,2.75); S.boi(h,(.42,.62,.42),'arme','roche',.03,(0,0,0),.09); S.boi(h+V(0,0,0),(.30,.48,.47),'arme','cristal',.01,ar=.04)
    for s in(-1,1): S.boi(h+V(0,.72*s,0),(.62,.12,.62),'arme','taille',.03,ar=.05); S.boi(h+V(0,.94*s,0),(.48,.13,.48),'arme','roche',.03,ar=.05); S.boi(h+V(0,1.12*s,0),(.32,.09,.32),'arme','or',.02,ar=.04); [S.crb([h+V(a*.55,.74*s,b*.55),h+V(a*.80,.92*s,b*.80)],[.09,.01],'arme','or',.02) for a in(-1,1) for b in(-1,1)]
    cuire(S)

def azgarod(): # le duelliste à quatre ailes, harnaché de chaînes et de crânes
    def plus(S):
        S.o('epee2','mainG',(1.66,2.28,.42)); S.o('pagne1','bassin',(0,2.62,.36)); S.o('pagne2','pagne1',(0,1.85,.52)); matiere('tissu','5c0f16','22060a',etoffe(4.,10)); matiere('or','d99a3a','6e3a10',metal(4.,.08))
        S.drap([(0,2.80,.44,.26,-.05),(0,1.85,.56,.34,-.05),(0,.85,.58,.24,-.03)],['pagne1','pagne2'],7,10,5,3,.05,.10,2); S.drap([(0,2.74,-.44,.34,.05),(0,1.75,-.62,.44,.08),(0,.95,-.80,.34,.06)],['pagne1','pagne2'],7,10,5,3,.05,.12,4); crane(S,(0,2.72,.50),.15,'bassin'); corde(S,(0,2.84,0),.52,.42,.055,'bassin','or',24,6)
        for s in(-1,1): crane(S,(1.30*s,4.62,.22),.19,'brasG' if s>0 else 'brasD','os',(0,24*s,-14*s))
        chaine(S,[(.85,4.45,.30),(.45,3.80,.52),(0,3.45,.52),(-.40,3.10,.42)],.040,'buste','fer'); chaine(S,[(-.85,4.45,.30),(-.45,3.80,.52),(0,3.45,.52)],.040,'buste','fer')
        S.sym=True; S.ell((.42,4.16,.44),(.36,.24,.12),'buste','fer',.02,(0,18,10)); S.arc((.12,4.30,.50),(.45,4.52,.50),(.86,4.40,.32),.045,.03,'buste','or',.01,8); S.arc((.14,4.02,.56),(.45,3.86,.58),(.76,4.02,.40),.035,.02,'buste','or',.01,8)
        [S.crb([(1.12+i*.17,4.66-i*.13,-.15),(1.45+i*.26,5.10-i*.20,-.38),(1.55+i*.32,5.45-i*.24,-.36)],[.085,.06,.006],'brasG','fer',.02) for i in range(3)]; S.arc((.12,5.10,.36),(.40,5.55,.62),(.28,6.10,.72),.080,.008,'tete','os',.03,10); S.arc((.24,4.86,.30),(.70,4.90,.42),(.92,4.62,.62),.055,.006,'tete','os',.02,8); [S.tor((.42+i*.09,5.24+i*.06,.25),.105-.01*i,.022,'tete','or',.01,(0,70,30)) for i in range(3)]
        S.ell((.63,1.62,.50),(.17,.22,.12),'tibiaG','fer',.02); S.cap((.62,1.45,.42),(.61,.88,-.10),.19,.13,'tibiaG','fer',.02,.02); S.crb([(.64,1.70,.58),(.68,2.05,.82)],[.07,.005],'tibiaG','or',.02); [S.crb([(1.53,2.95-.14*i,.10+.09*i),(1.80,3.02-.14*i,-.02+.09*i)],[.05,.004],'avantG','or',.01) for i in range(3)]
        [S.ell((1.68+i*.42,5.48+i*.26,-.96-i*.06),(.10,.075,.07),'ailh2G','oeil',.03) for i in range(3)]; [S.crb([(1.65+i*.35,5.50+i*.22,-1.05),(1.60+i*.35,5.82+i*.22,-1.12)],[.06,.005],'ailh2G','os',.02) for i in range(4)]; S.sym=False
        c=V(1.66,2.05,.45); S.cap(c-V(0,0,.55),c+V(0,0,.35),.045,.045,'epee2','noir',.01); S.boi(c+V(0,0,.42),(.05,.30,.08),'epee2','fer',.02,ar=.03); S.boi(c+V(0,0,1.45),(.030,.15,1.0),'epee2','lame',.01,ar=.02); S.boi(c+V(0,0,1.35),(.045,.05,.85),'epee2','fer',.01,ar=.02); S.crb([c+V(0,0,2.4),c+V(0,0,2.95)],[.10,.004],'epee2','lame',.05)
        [S.crb([V(-1.66,2.05+s*.15,.45)+V(0,0,z),V(-1.66,2.05+s*.40,.45)+V(0,0,z+.18)],[.045,.004],'epee','lame',.02) for z in(.9,1.4,1.9,2.4) for s in(-1,1)]
    enrichir(demon,'azgarod',20000,.0175,plus,6.)

def serael(): # la Roue : un quatrième anneau à dents, douze yeux errants, une troisième paire d'ailes
    def plus(S):
        S.sym=False; R=(40,40,0); M=rot(*R); S.o('r4','corps',(0,0,0)); S.tor((0,0,0),3.55,.12,'r4','or',.02,R,2.6)
        for i in range(24):
            a=i/24*6.283; d=M@V(np.cos(a),np.sin(a),0); n=M@V(0,0,1); S.crb([d*3.62,d*(4.30 if i%2 else 3.98)],[.13,.008],'r4','or',.02)
            if i%2==0:
                for s in(-1,1): S.ell(d*3.55+n*s*.30,(.14,.14,.14),'r4','chair',.03); S.ell(d*3.55+n*s*.36,(.095,.095,.095),'r4','petit',.004)
        for i in range(6): a=i/6*6.283+.3; c=V(np.cos(a)*1.32,np.sin(a)*1.32,.30); S.o(f'y{i}','corps',c); S.ell(c,(.21,.21,.21),f'y{i}','chair',.01); S.ell(c+V(0,0,.05),(.185,.185,.185),f'y{i}','petit',.0); S.ell(c+V(0,0,.20),(.055,.12,.05),f'y{i}','or',.0); S.tor(c+V(0,0,.06),.24,.035,f'y{i}','or',.01)
        S.o('pend1','corps',(0,-1.0,0)); S.o('pend2','pend1',(0,-2.2,0)); chaine(S,[(0,-1.0,0),(0,-2.2,0)],.07,'pend1','or'); S.boi((0,-2.55,0),(.22,.34,.22),'pend2','feu',.01,(0,45,0),.03); [S.tor((0,-2.55+y,0),.27-.05*abs(y)*4,.035,'pend2','or',.01,(90,0,0)) for y in(-.25,0,.25)]; S.crb([(0,-2.9,0),(0,-3.9,0)],[.14,.006],'pend2','or',.02)
        S.tor((0,0,.52),.93,.07,'oeil','or',.02); [S.crb([(np.cos(a)*.95,np.sin(a)*.95,.52),(np.cos(a)*(1.42 if i%2 else 1.22),np.sin(a)*(1.42 if i%2 else 1.22),.36)],[.065,.005],'oeil','or',.01) for i in range(18) for a in[i/18*6.283]]
        S.grossir({'oeil'},(0,0,0),1.38); S.grossir({'r1'},(0,0,0),1.2); S.grossir({f'y{i}' for i in range(6)},(0,0,0),1.36); S.sym=True; S.o('a3G','corps',(.4,.8,-.45)); S.o('a3bG','a3G',(1.05,2.4,-.7)); S.o('a3cG','a3bG',(1.75,3.6,-.75)); S.crb([(.4,.8,-.45),(1.05,2.4,-.7),(1.75,3.6,-.75),(2.05,4.5,-.76)],[.13,.10,.08,.02],['a3G','a3bG','a3cG'],'or',.05); S.aile_plumes((.42,.8,-.5),(1.05,2.4,-.75),(1.75,3.6,-.8),(2.05,4.5,-.81),1.9,('a3G','a3bG','a3cG'),2.,0,(.8,-.6,-.25)); S.sym=False
    enrichir(ophanim,'serael',28000,.025,plus,8.)

def ithuriel(): # l'archange pâle : masque brisé, pavois, éventail d'épées
    def plus(S):
        S.sym=False; matiere('glace','bfe4ff','bfe4ff',em=True); matiere('nuit','0a0c18','0a0c18')
        S.o('pavois','mainG',(1.25,2.5,.45)); c=V(1.32,2.45,.62); S.ell(c,(.46,.86,.13),'pavois','armure',.01,(0,18,0)); S.ell(c+V(.02,0,.05),(.36,.72,.12),'pavois','or',.01,(0,18,0)); S.ell(c+V(.03,0,.09),(.30,.64,.11),'pavois','armure',.01,(0,18,0)); S.ell(c+V(.06,.10,.17),(.12,.17,.09),'pavois','glace',.01,(0,18,0)); [S.crb([c+V(np.cos(a)*.26,np.sin(a)*.46,.10),c+V(np.cos(a)*.60,np.sin(a)*1.10,.02)],[.05,.004],'pavois','or',.01) for a in np.arange(8)/8*6.283]
        for i in range(8): # épées flottantes
            u=(i-3.5)/3.5; a=u*1.15; d=V(np.sin(a),np.cos(a),0); p=V(0,3.9,-1.15)+d*1.9; n=f's{i}'; S.o(n,'buste',p); S.boi(p+d*.85,(.075,.85,.022),n,'glace' if i%2 else 'armure',.01,(0,0,-np.degrees(a)),.015); S.crb([p+d*1.68,p+d*1.98],[.075,.004],n,'glace' if i%2 else 'armure',.02); S.boi(p,(.24,.045,.05),n,'or',.01,(0,0,-np.degrees(a)),.02); S.cap(p,p-d*.36,.035,.03,n,'noir',.01); S.ell(p-d*.42,(.06,.06,.06),n,'or',.01)
        S.ell((-.085,4.53,.235),(.075,.12,.06),'tete','nuit',.004,(0,-14,-8)); S.ell((-.080,4.545,.285),(.036,.022,.022),'tete','glace',.002); S.crb([(-.02,4.72,.25),(-.06,4.62,.28),(-.02,4.50,.29),(-.07,4.40,.26),(-.05,4.30,.22)],[.012]*5,'tete','nuit',.002)
        for i in range(5): a=(i-2)*.42; S.crb([(np.sin(a)*.16,4.72,.10-abs(a)*.05),(np.sin(a)*.30,5.05+.12*(i==2),.02)],[.040,.004],'tete','or',.01)
        S.sym=True; S.o('voile1G','bassin',(.30,2.5,-.15)); S.o('voile2G','voile1G',(.75,1.5,-.55)); S.drap([(.26,2.62,-.16,.14,.02),(.75,1.5,-.62,.34,.06),(1.25,-.10,-1.15,.40,.05)],['voile1G','voile2G'],6,10,6,3,.06,.14,6)
        S.arc((.18,3.98,.33),(.42,4.10,.32),(.60,3.98,.20),.030,.02,'buste','or',.01,7); [S.boi((.17,3.40-.12*i,.27),(.11,.045,.03),'buste','armure',.01,(8,16,-6),.02) for i in range(4)]; S.ell((.82,3.72,0),(.23,.12,.23),'brasG','armure',.01,(0,0,-48)); S.boi((.30,2.45,.20),(.13,.26,.035),'jupe1','armure',.02,(-10,30,8),.02); S.ell((.30,2.40,.235),(.05,.09,.03),'jupe1','glace',.004); S.sym=False
    enrichir(archange,'ithuriel',21000,.016,plus,5.9)

def morkhaim(): # le roi des cendres
    S=Sculpt('morkhaim',6.9,.0185,24000,2048); matiere('fer','3c3a40','141218',metal(3.4,.10)); matiere('lave','6a2a18','160a0a',fissure(4.,.10,.17)); EM['lave']=hexa('ff6a18'); matiere('os','cdbb98','4e3222',corne(4.)); matiere('feu','ffa53a','ffa53a',em=True); matiere('noir','070406','120a0a'); matiere('or','c98a34','5a2c0c',metal(3.6,.08)); matiere('cendre','4a4448','141014',etoffe(3.4,13)); matiere('lame','ff7420','ff7420',em=True)
    S.o('bassin',None,(0,2.8,0)); S.o('buste','bassin',(0,3.2,0)); S.o('tete','buste',(0,4.95,.35)); S.o('machoire','tete',(0,4.95,.45)); S.o('couronne','tete',(0,5.62,.30)); S.o('pagne1','bassin',(0,2.65,.45)); S.o('pagne2','pagne1',(0,1.75,.62)); S.o('cape1','buste',(0,4.75,-.60)); S.o('cape2','cape1',(0,3.55,-.95)); S.o('cape3','cape2',(0,2.2,-1.30)); S.o('cape4','cape3',(0,1.0,-1.75)); S.sym=True; S.o('brasG','buste',(1.25,4.60,0)); S.o('avantG','brasG',(1.75,3.45,0)); S.o('mainG','avantG',(1.92,2.45,.38)); S.o('cuisseG','bassin',(.50,2.65,0)); S.o('tibiaG','cuisseG',(.68,1.50,.22)); S.o('piedG','tibiaG',(.70,.35,-.05)); S.sym=False; S.o('arme','mainD',(-1.95,2.20,.45))
    S.cap((0,2.9,0),(0,3.7,.02),.55,.68,'buste','lave',.20,apl=(1.12,1,.85)); S.ell((0,4.30,.0),(1.12,.72,.70),'buste','lave',.25); S.ell((0,2.75,0),(.66,.42,.50),'bassin','lave',.12); S.cap((0,4.70,.10),(0,5.05,.28),.34,.24,'tete','lave',.12)
    # cuirasse ouverte sur la fournaise
    S.sym=True; S.ell((.56,4.42,.42),(.56,.42,.34),'buste','fer',.03,(6,18,8)); S.ell((.42,3.72,.44),(.36,.34,.26),'buste','fer',.03,(0,18,6)); S.ell((.34,3.20,.42),(.32,.26,.22),'buste','fer',.03,(0,18,6)); S.arc((.10,4.72,.70),(.55,4.98,.62),(1.05,4.72,.38),.055,.04,'buste','or',.01,9); S.arc((.16,4.15,.78),(.55,3.98,.78),(.98,4.20,.52),.045,.03,'buste','or',.01,9); S.arc((.12,3.52,.70),(.42,3.42,.70),(.72,3.56,.42),.035,.02,'buste','or',.01,8); S.sym=False
    S.ell((0,4.02,.55),(.22,.55,.30),'buste','noir',.05,op=0); S.ell((0,4.02,.38),(.30,.60,.28),'buste','feu',.02); [S.arc((-.20*s,4.45-i*.22,.62),(0,4.40-i*.22,.86),(.20*s,4.45-i*.22,.62),.035,.035,'buste','os',.01,6) for i in range(5) for s in(1,)]
    # tête : crâne couronné, barbe de braise
    S.ell((0,5.22,.36),(.32,.38,.37),'tete','os',.05); S.boi((0,5.36,.62),(.30,.06,.10),'tete','os',.05,(14,0,0),.03); S.ell((0,5.02,.68),(.05,.09,.08),'tete','noir',.01,op=0); S.boi((0,4.84,.52),(.20,.12,.20),'machoire','os',.05,(-4,0,0),.05); S.ell((0,4.93,.52),(.17,.05,.20),'tete','feu',.004); [S.crb([((i-3.5)*.050,4.97,.73-abs(i-3.5)*.022),((i-3.5)*.052,4.87,.74-abs(i-3.5)*.022)],[.024,.012],'tete','os',.003) for i in range(8)]
    for i in range(9): x=(i-4)*.065; S.arc((x,4.76,.68-abs(x)*.5),(x*1.6,4.40,.92),(x*1.4+.05*np.sin(i*2.7),3.95-.10*(i%3),.86),.060,.008,'machoire','feu' if i%2 else 'lave',.02,6)
    S.sym=True; S.ell((.135,5.18,.66),(.095,.075,.10),'tete','noir',.01,(0,14,-14),op=0); S.ell((.130,5.18,.58),(.060,.045,.05),'tete','feu',.003); S.arc((.26,5.25,.25),(.95,5.35,.15),(1.05,6.05,.45),.135,.012,'tete','os',.04,12); S.arc((.28,5.05,.25),(.80,4.85,.30),(.85,4.80,.85),.085,.008,'tete','os',.03,9); [S.tor((.45+i*.10,5.29+i*.025+.01*i*i,.21),.135-.01*i,.026,'tete','or',.01,(0,80,10)) for i in range(4)]; S.sym=False
    S.tor((0,5.66,.30),.44,.055,'couronne','or',.01,(82,0,0),1.6)
    for i in range(9): a=i/9*6.283; l=.95 if i%3==0 else .55; b=V(np.sin(a)*.45,5.70,.30+np.cos(a)*.45); t=V(np.sin(a)*.66,5.70+l,.30+np.cos(a)*.66); S.crb([b,(b+t)/2+V(np.sin(a)*.05,0,np.cos(a)*.05),t],[.075,.065,.004],'couronne','noir' if i%3 else 'feu',.02); S.ell(V(np.sin(a+.35)*.50,5.67,.30+np.cos(a+.35)*.50),(.05,.05,.05),'couronne','feu',.004)
    # épaulières en gueules de fournaise
    S.sym=True; S.ell((1.32,4.68,-.02),(.62,.42,.58),'brasG','fer',.05,(0,0,-18)); S.ell((1.52,4.40,-.02),(.58,.30,.52),'brasG','fer',.02,(0,0,-40)); S.ell((1.62,4.10,-.02),(.50,.22,.46),'brasG','fer',.02,(0,0,-54)); S.ell((1.36,4.70,.46),(.27,.17,.20),'brasG','noir',.03,(0,10,-14),op=0); S.ell((1.36,4.70,.36),(.25,.14,.16),'brasG','feu',.01); [S.crb([(1.18+i*.12,4.86-i*.03,.54),(1.19+i*.12,4.68-i*.03,.60)],[.035,.004],'brasG','os',.01) for i in range(4)]; [S.crb([(1.22+i*.12,4.56-i*.03,.54),(1.22+i*.12,4.70-i*.03,.58)],[.030,.004],'brasG','os',.01) for i in range(3)]
    [S.crb([(1.15+i*.24,5.0-i*.13,-.08),(1.40+i*.38,5.55-i*.20,-.20),(1.40+i*.46,6.00-i*.26,-.10)],[.13,.09,.008],'brasG','fer' if i%2 else 'os',.03) for i in range(4)]; S.arc((.85,4.92,.30),(1.40,5.20,.50),(1.92,4.62,.30),.05,.04,'brasG','or',.01,9)
    S.cap((1.28,4.50,0),(1.75,3.48,0),.34,.25,'brasG','lave',.10,.06); S.ell((1.76,3.45,-.06),(.28,.28,.28),'avantG','fer',.03); S.crb([(1.80,3.45,-.2),(1.98,3.70,-.72)],[.11,.006],'avantG','os',.03); S.cap((1.76,3.40,.02),(1.90,2.62,.32),.29,.23,'avantG','fer',.03,.05); [S.tor((1.79+i*.045,3.18-i*.22,.10+i*.085),.30-.02*i,.035,'avantG','or',.01,(68,0,8)) for i in range(3)]; S.ell((1.94,2.32,.46),(.19,.24,.22),'mainG','fer',.04)
    for i in range(4): z=.30+i*.10; S.crb([(1.98,2.20,z),(2.06,1.96,z+.03),(1.93,1.80,z+.07)],[.070,.062,.050],'mainG','fer',.02); S.crb([(1.93,1.80,z+.07),(1.80,1.66,z+.10)],[.048,.004],'mainG','os',.01)
    S.crb([(1.84,2.32,.62),(1.76,2.08,.74),(1.78,1.88,.78)],[.07,.06,.008],'mainG','fer',.02)
    # jambes, jupe de mailles
    S.cap((.48,2.70,.0),(.68,1.52,.22),.40,.27,'cuisseG','lave',.14,.05); [S.boi((.62+.05*i,2.42-.30*i,.36-.02*i),(.34-.02*i,.22,.06),'cuisseG','fer',.02,(-10,16,6),.05) for i in range(3)]; S.boi((.98,2.25,.05),(.07,.42,.34),'cuisseG','fer',.02,(0,8,10),.04); crane(S,(.70,1.52,.46),.17,'tibiaG'); S.cap((.68,1.45,.20),(.70,.42,-.02),.27,.20,'tibiaG','fer',.04,.06); S.arc((.68,1.30,.50),(.70,.90,.46),(.70,.50,.24),.045,.03,'tibiaG','or',.01,6); [S.crb([(.92,1.25-.25*i,.05),(1.12,1.36-.25*i,-.08)],[.055,.004],'tibiaG','fer',.02) for i in range(3)]; S.ell((.72,.22,.16),(.26,.22,.48),'piedG','fer',.04); [S.crb([(.56+i*.15,.12,.52),(.55+i*.17,.06,.78)],[.085,.010],'piedG','os',.02) for i in range(3)]; S.sym=False
    corde(S,(0,2.86,0),.72,.56,.075,'bassin','or',26,7); crane(S,(0,2.84,.68),.20,'bassin'); S.drap([(0,2.74,.60,.34,-.06),(0,1.75,.70,.42,-.05),(0,.62,.74,.34,-.04)],['pagne1','pagne2'],7,10,5,3,.05,.10,8)
    # cape de cendre
    S.drap([(0,4.95,-.52,.62,.10),(0,3.55,-1.02,1.25,.30),(0,2.2,-1.42,1.62,.38),(0,1.0,-1.90,1.95,.40),(0,.05,-2.45,2.15,.36)],['cape1','cape2','cape3','cape4'],7,22,5,7,.13,.07,3)
    S.sym=True; S.arc((.55,4.86,-.35),(1.0,5.0,-.45),(1.35,4.75,-.30),.14,.10,'cape1','cendre',.05,7); S.sym=False
    S.grossir({'tete','machoire','couronne'},(0,4.9,.25),1.32)
    # espadon : une dalle de fer noir, le cœur en fusion
    c=V(-1.95,1.98,.52); S.cap(c-V(0,0,1.05),c+V(0,0,.55),.060,.065,'arme','noir',.01); [S.tor(c+V(0,0,z),.075,.022,'arme','or',.005) for z in(-.8,-.5,-.2,.1,.4)]; crane(S,c-V(0,0,1.18),.14,'arme','os',(0,180,0)); S.boi(c+V(0,0,.66),(.10,.62,.12),'arme','fer',.03,ar=.05); [S.crb([c+V(0,s*.55,.66),c+V(0,s*.85,.80),c+V(0,s*.92,1.12)],[.10,.08,.006],'arme','fer',.02) for s in(-1,1)]; S.ell(c+V(0,0,.70),(.14,.16,.14),'arme','feu',.01)
    S.boi(c+V(0,0,2.55),(.060,.36,1.85),'arme','fer',.02,ar=.03); S.boi(c+V(0,0,2.45),(.075,.10,1.60),'arme','lame',.01,ar=.03); [S.boi(c+V(0,s*.40,2.55),(.022,.09,1.75),'arme','lame',.02,ar=.015) for s in(-1,1)]; S.boi(c+V(0,.10,4.45),(.055,.30,.30),'arme','fer',.03,(45,0,0),.03); S.crb([c+V(0,.05,4.4),c+V(0,.12,5.05)],[.20,.006],'arme','lame',.05); [S.crb([c+V(0,s*.36,1.1+i*.62),c+V(0,s*.66,1.35+i*.62)],[.10,.006],'arme','fer',.03) for i in range(5) for s in(-1,1)]
    cuire(S)

def ouroth(): # une lune fendue, un œil dedans, et ce qui pend dessous
    S=Sculpt('ouroth',8.,.026,26000,2048); matiere('oeil','dfe6ff','2a1450',iris((0,0,1),.70)); EM['oeil']=hexa('b070ff'); matiere('lune','8d8a9a','3a3648',lambda P,N:(lambda h:(.05*fbm(P*2.6,5)-.10*L(.34,.22,h[0])+.05*L(.44,.36,h[0])*L(.24,.34,h[0]),.45+fbm(P*2,4)*.9,L(.03,.0,np.abs(fbm(P*1.1+3,4)))*.95))(cellules(P,.85))); EM['lune']=hexa('a05cff'); matiere('chair','4a2458','170a24',peau(2.6,1.2,.012)); matiere('vent','d6b8ff','d6b8ff',em=True); matiere('noir','07040c','07040c'); matiere('obs','241c34','0a0812',lambda P,N:(.02*bruit(P*4),.5+.5*fbm(P*3,3),0)); matiere('dent','d9d2e6','6a5a80',corne(3.))
    S.o('corps',None,(0,0,0)); S.o('oeil','corps',(0,0,0)); S.o('paupH','corps',(0,0,0)); S.o('paupB','corps',(0,0,0)); S.o('ceint','corps',(0,0,0))
    S.ell((0,0,0),(1.25,1.25,1.25),'oeil','oeil',.0); S.ell((0,0,-.30),(1.42,1.40,1.30),'corps','chair',.004); S.ell((0,0,1.15),(1.12,.86,1.0),'corps','noir',.06,op=0); S.ell((0,0,0),(1.25,1.25,1.25),'oeil','oeil',.0); S.tor((0,0,.72),1.16,.17,'corps','chair',.08)
    S.arc((-1.05,.30,.78),(0,1.55,1.20),(1.05,.30,.78),.17,.17,'paupH','chair',.06,13); S.arc((-1.02,-.26,.78),(0,-1.32,1.18),(1.02,-.26,.78),.14,.14,'paupB','chair',.06,13)
    for i in range(13): u=(i-6)/6; S.arc((u*.95,.86-.50*u*u,1.12-.32*u*u),(u*1.2,1.25-.5*u*u,1.52-.35*u*u),(u*1.35,1.62-.55*u*u,1.42-.35*u*u),.055,.006,'paupH','dent',.02,6); S.arc((u*.92,-.74+.42*u*u,1.10-.3*u*u),(u*1.05,-1.02+.45*u*u,1.40-.3*u*u),(u*1.15,-1.25+.5*u*u,1.32-.3*u*u),.045,.005,'paupB','dent',.02,6)
    # coquille lunaire en huit éclats qui s'ouvrent
    k=0
    for j,(la,n) in enumerate(((40,3),(-40,3))):
        for i in range(n):
            a=1.62+i*1.52+j*.0; d=V(np.sin(a)*np.cos(np.radians(la)),np.sin(np.radians(la)),np.cos(a)*np.cos(np.radians(la))); c=d*V(1.75,1.75,1.75); nm=f'c{k}'; S.o(nm,'corps',d*1.3); R=(-la,np.degrees(a),0)
            S.boi(c,(.98,.88,.34),nm,'lune',.05,R,.20); S.ell(c+d*.18,(.92,.80,.34),nm,'lune',.10,R); S.ell(c-d*.30,(.80,.70,.10),nm,'chair',.04,R)
            rg=np.random.default_rng(k+3)
            for q in range(4): t=rg.normal(size=3)*.55; e=c+rot(*R)@V(t[0]*.9,t[1]*.8,.30); dd=d+V(*t)*.35; dd/=np.linalg.norm(dd); l=.45+rg.random()*.75; S.crb([e,e+dd*l],[.17*l**.5,.010],nm,'obs' if q%2 else 'vent',.02)
            k+=1
    for i in range(10): # petits yeux sur la couronne
        a=i/10*6.283+.314; c=V(np.cos(a)*1.50,np.sin(a)*1.42,.42); S.ell(c,(.20,.20,.18),'corps','chair',.06); S.ell(c+V(np.cos(a)*.03,np.sin(a)*.03,.10),(.115,.085,.10),'corps','vent',.004,(0,0,np.degrees(a)))
    # ceinture de débris
    R=(74,0,12); M=rot(*R); S.tor((0,0,0),3.05,.055,'ceint','vent',.01,R); S.tor((0,0,0),3.22,.045,'ceint','obs',.01,R,3.)
    for i in range(22): rg=np.random.default_rng(50+i); a=i/22*6.283; e=.16+.20*rg.random(); S.boi(M@V(np.cos(a)*(3.12+.22*rg.normal()*.6),np.sin(a)*3.12,rg.normal()*.10),(e,e*.7,e*.85),'ceint','lune' if i%3 else 'obs',.02,tuple(rg.random(3)*360),.05)
    # neuf tentacules de trois segments
    for i in range(9):
        a=i/9*6.283+.35; x,z=np.cos(a),np.sin(a); g=.9+.2*np.sin(i*2.3); p=[V(x*.70,-1.05,z*.70-.15),V(x*1.25,-2.25*g,z*1.15-.2),V(x*1.30,-3.55*g,z*1.2-.25),V(x*1.75,-4.75*g,z*1.6-.3)]; ns=[f't{i}',f'u{i}',f'v{i}']; S.o(ns[0],'corps',p[0]); S.o(ns[1],ns[0],p[1]); S.o(ns[2],ns[1],p[2])
        for s,(rA,rB) in enumerate(((.30,.21),(.21,.13),(.13,.016))): S.arc(p[s],(p[s]+p[s+1])/2+V(x*.22*(1-s),0,z*.22*(1-s)),p[s+1],rA,rB,ns[s],'chair',.05,8)
        for s in range(3):
            for q in range(4): t=(q+.5)/4; c=mel(p[s],p[s+1],t); r=mel((.30,.21,.13)[s],(.21,.13,.03)[s],t); S.ell(c+V(-x*r*.85,0,-z*r*.85),(r*.42,r*.42,r*.42),ns[s],'vent' if (q+s)%2 else 'dent',.01)
        S.crb([p[1]+V(x*.15,.1,z*.15),p[1]+V(x*.55,.30,z*.55)],[.10,.006],ns[1],'obs',.03)
    cuire(S)

def premier(): # le Premier Mage : six bras, un visage de vide, un livre ouvert
    S=Sculpt('premier',6.8,.0175,32000,2048); matiere('robe','2a2350','0c0a1e',etoffe(3.4,19)); matiere('dedans','6a1f58','240a2a',etoffe(4.,13)); matiere('or','e8c06a','7a4a18',metal(3.6,.07)); matiere('peau','b9b4c8','56506e',peau(3.,.9,.006)); matiere('vide','040308','040308'); matiere('astre','c9a8ff','c9a8ff',em=True); matiere('blanc','fff2d0','fff2d0',em=True); matiere('os','d8d0c0','6a5c58',corne(4.)); matiere('page','efe4c8','b79c68',lambda P,N:(.006*np.sin(P[:,1]*90),.3+.4*fbm(P*6,3),L(.80,.9,np.sin(P[:,0]*60)*np.sin(P[:,1]*34)+.2*bruit(P*20))*.0))
    S.o('bassin',None,(0,2.9,0)); S.o('buste','bassin',(0,3.3,0)); S.o('tete','buste',(0,5.0,.20)); S.o('halo','buste',(0,4.9,-.75)); S.o('halo2','buste',(0,4.9,-.75)); S.o('jupe1','bassin',(0,2.6,0)); S.o('jupe2','jupe1',(0,1.45,-.10)); S.o('jupe3','jupe2',(0,.35,-.30)); S.o('cape1','buste',(0,4.6,-.42)); S.o('cape2','cape1',(0,3.2,-.85)); S.o('cape3','cape2',(0,1.7,-1.25)); S.o('livre','bassin',(0,3.05,1.35))
    S.o('livG','livre',(0,3.05,1.35)); S.o('livD','livre',(0,3.05,1.35)); S.sym=True
    B=(('b0',(.72,4.62,.02),(1.55,4.05,.18),(2.05,4.75,.75)),('b1',(.70,4.22,.0),(1.62,3.42,.10),(2.35,3.20,.80)),('b2',(.60,3.82,.02),(1.22,2.95,.25),(1.18,2.62,1.05)))
    for n,a,b,c in B: S.o(n+'G','buste',a); S.o(n+'bG',n+'G',b); S.o(n+'cG',n+'bG',c)
    S.sym=False; S.o('baton','b1cD',(-2.42,3.15,.92))
    S.cap((0,2.95,0),(0,3.75,0),.40,.50,'buste','robe',.12,apl=(1.1,1,.8)); S.ell((0,4.28,.0),(.78,.56,.48),'buste','robe',.12); S.cap((0,4.6,.02),(0,5.0,.16),.18,.15,'tete','vide',.05)
    # capuche et visage : trois yeux dans le noir, masque d'or fendu
    S.ell((0,5.32,.14),(.46,.58,.52),'tete','robe',.05); S.crb([(0,5.75,.0),(0,6.10,-.25),(0,6.20,-.62)],[.30,.17,.02],'tete','robe',.10); S.ell((0,5.22,.55),(.31,.46,.42),'tete','vide',.05,op=0); S.ell((0,5.25,.24),(.33,.44,.30),'tete','vide',.01); S.tor((0,5.24,.44),.40,.045,'tete','or',.01,(-6,0,0),1.); S.ell((0,5.42,.545),(.045,.09,.03),'tete','blanc',.002)
    S.boi((0,5.02,.56),(.20,.16,.03),'tete','or',.02,(-8,0,0),.02); [S.boi((x,5.0,.60),(.012,.11,.012),'tete','vide',.004,(-8,0,0),.004) for x in(-.12,-.06,0,.06,.12)]; [S.crb([((i-3)*.10,5.72-abs(i-3)*.045,.40-abs(i-3)*.05),((i-3)*.17,6.18-abs(i-3)*.11,.42-abs(i-3)*.07)],[.045,.005],'tete','or',.01) for i in range(7)]
    S.sym=True; S.ell((.125,5.27,.525),(.072,.030,.03),'tete','blanc',.002,(0,14,-14)); S.arc((.30,5.60,.18),(.85,5.90,.10),(.80,6.55,-.10),.085,.008,'tete','os',.03,10)
    # col, étole, épaulières de lune
    S.arc((.10,4.62,.38),(.55,4.98,.40),(.62,5.62,-.10),.13,.05,'buste','dedans',.05,8); S.arc((.62,5.62,-.10),(.70,5.1,-.35),(.25,4.8,-.45),.05,.12,'buste','dedans',.05,8); S.arc((.10,4.60,.44),(.60,4.96,.47),(.68,5.68,-.08),.035,.02,'buste','or',.01,9); S.cap((.20,4.50,.45),(.17,3.0,.42),.10,.12,'buste','dedans',.02,apl=(1,1,.3)); [S.tor((.19,4.25-.32*i,.52),.055,.014,'buste','or',.004) for i in range(4)]
    S.ell((.80,4.74,.0),(.42,.22,.40),'buste','or',.02,(0,0,-20)); S.arc((.70,4.90,.0),(1.35,5.25,.0),(1.42,5.85,.0),.07,.008,'buste','or',.02,9); S.ell((.98,4.82,.30),(.08,.08,.06),'buste','astre',.004)
    for k,(n,a,b,c) in enumerate(B): # manches évasées, mains longues, astre dans chaque paume
        a,b,c=V(*a),V(*b),V(*c); S.cap(a,b,.21,.17,n+'G','robe',.08,.04); S.cap(b,mel(b,c,.80),.17,.30,n+'bG','robe',.04); S.cap(mel(b,c,.70),mel(b,c,.84),.24,.27,n+'bG','dedans',.01); d=(c-b)/np.linalg.norm(c-b); S.cap(mel(b,c,.5),c,.085,.065,n+'bG','peau',.01); S.tor(mel(b,c,.80),.29,.030,n+'bG','or',.01,(-np.degrees(np.arcsin(d[1])),np.degrees(np.arctan2(d[0],d[2])),0)); up=V(0,1,0); l=np.cross(d,up); l/=np.linalg.norm(l); u=np.cross(l,d); S.ell(c+d*.08,(.10,.085,.11),n+'cG','peau',.03)
        for i in range(4): w=(i-1.5)*.052; p=c+d*.14+l*w; S.crb([p,p+d*.17+l*w*.8+u*.02,p+d*.29+l*w*1.3+u*.10],[.028,.023,.018],n+'cG','peau',.01); S.crb([p+d*.29+l*w*1.3+u*.10,p+d*.36+l*w*1.4+u*.19],[.018,.002],n+'cG','or',.004)
        S.crb([c+d*.05-l*.09,c+d*.14-l*.19+u*.06,c+d*.20-l*.20+u*.15],[.030,.024,.006],n+'cG','peau',.01)
        if k!=1: S.ell(c+d*.20+u*.24,(.095,.095,.095),n+'cG','astre',.0); S.tor(c+d*.20+u*.24,.16,.014,n+'cG','or',.002,(70,k*30,0))
    S.sym=False
    # robe en trois étages, dessous fendu
    S.cap((0,2.85,0),(0,1.5,-.05),.44,.86,'jupe1','robe',.10); S.cap((0,1.5,-.05),(0,.35,-.28),.86,.98,'jupe2','robe',.08); S.cap((0,2.80,.32),(0,1.35,.76),.12,.26,'jupe1','dedans',.02,apl=(1,1,.3)); S.cap((0,1.35,.76),(0,.10,.70),.26,.18,'jupe2','dedans',.02,apl=(1,1,.3))
    for i in range(12): a=i/12*6.283; x,z=np.sin(a),np.cos(a); S.crb([(x*.82,.42,z*.74-.28),(x*1.02,-.35,z*.92-.50),(x*.95,-1.25-.35*(i%2),z*.86-1.0)],[.27,.18,.012],'jupe3','robe' if i%2 else 'dedans',.05)
    [S.tor((0,y,-.02-.06*i),r,.035,b,'or',.01,(90,0,0)) for i,(y,r,b) in enumerate(((2.35,.62,'jupe1'),(1.55,.88,'jupe1'),(.55,.99,'jupe2')))]; S.tor((0,2.92,0),.47,.07,'bassin','or',.02,(90,0,0)); S.ell((0,2.92,.46),(.13,.15,.07),'bassin','astre',.004); [S.ell((np.sin(a)*.76,1.95,np.cos(a)*.74-.03),(.05,.05,.04),'jupe1','astre',.003) for a in np.arange(9)/9*6.283]
    S.drap([(0,4.85,-.40,.60,.06),(0,3.2,-.95,1.35,.30),(0,1.7,-1.40,1.85,.42),(0,.2,-2.05,2.25,.44),(0,-.9,-2.75,2.4,.36)],['cape1','cape2','cape3'],6,24,5,8,.14,.07,5)
    # double halo : cadran d'or, soleils et lunes
    c=V(0,4.9,-.75); S.tor(c,1.55,.055,'halo','or',.01); S.tor(c,1.32,.022,'halo','astre',.004)
    for i in range(24): a=i/24*6.283; d=V(np.cos(a),np.sin(a),0); S.cap(c+d*1.55,c+d*(2.10 if i%3==0 else 1.76),.050,.005,'halo','or' if i%2 else 'astre',.01,apl=(1,1,.6))
    S.tor(c+V(0,0,-.16),2.38,.04,'halo2','or',.01)
    for i in range(8): a=i/8*6.283; p=c+V(np.cos(a)*2.38,np.sin(a)*2.38,-.16); S.ell(p,(.19,.19,.12),'halo2','astre' if i%2 else 'or',.01); S.tor(p,.26,.022,'halo2','or',.004); S.ell(p+V(.07,.03,.08),(.13,.13,.10),'halo2','vide',.005) if i%4==0 else None
    # livre ouvert devant lui
    b=V(0,3.05,1.35)
    for s,n in((1,'livG'),(-1,'livD')): R=(-52,0,8*s); M=rot(*R); S.boi(b+M@V(.36*s,.0,-.02),(.37,.50,.030),n,'dedans',.01,R,.02); S.boi(b+M@V(.34*s,.0,.045),(.32,.45,.045),n,'page',.01,R,.02); [S.tor(b+M@V(.34*s,.0,.09),r,.010,n,'astre',.002,R) for r in(.20,.12)]; [S.boi(b+M@V(.68*s,y,.0),(.05,.06,.05),n,'or',.01,R,.02) for y in(-.45,.45)]
    # bâton : croissant et astre noir
    p=V(-2.42,3.15,.92); u=V(0,.985,-.17); u/=np.linalg.norm(u); S.cap(p-u*2.9,p+u*2.1,.040,.055,'baton','os',.01); [S.tor(p+u*z,.07,.020,'baton','or',.005,(80,0,0)) for z in(-2.2,-1.1,.5,1.3,1.9)]; h=p+u*2.75; S.crb([h+V(np.sin(a)*.62,-np.cos(a)*.62,0) for a in np.linspace(-2.5,2.5,17)],[.012+.10*np.cos(a/2.5*1.4) for a in np.linspace(-2.5,2.5,17)],'baton','or',.02); S.ell(h,(.26,.26,.26),'baton','vide',.0); S.tor(h,.33,.028,'baton','astre',.003,(20,30,0)); S.tor(h,.42,.018,'baton','astre',.003,(75,10,0)); S.crb([p-u*2.9,p-u*3.4],[.07,.004],'baton','or',.02)
    cuire(S)
TOUS=['vorn','azgarod','serael','morkhaim','ithuriel','ouroth','premier']
if len(sys.argv)>1:
    import sculpture
    for n in sys.argv[1:]: sculpture.ETOFFES[:]=NOMS.get(n,sculpture.ETOFFES); globals()[n]()
else:
    for n in TOUS: open(f'{JEU}/js/corps-{n}.js','w').write('// Écrit par atelier/boss.py\nexport default '+open(f'{TMP}/{n}.json').read()+';\n'); print(n,os.path.getsize(f'{JEU}/js/corps-{n}.js'))
