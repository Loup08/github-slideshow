# L'arsenal. python armes.py nom…   puis   python armes.py  (assemble js/corps-armes.js)
# Repère d'une arme : la main à l'origine, la lame vers +y, le tranchant vers +x, l'épaisseur en z.
from sculpture import *
import sculpture as SC
def metal(ech,raye=1.):
    def f(P,N): a=fbm(P/ech*V(9,3,9),4); r=fbm(P/ech*V(60,5,60),2); return ech*(a*.0012+r*.0006*raye),.38+a*.5+r*.35*raye+.28*L(.2,.9,np.abs(N[:,0])),0
    return f
def cuir(ech):
    def f(P,N): s=np.sin((P[:,1]/ech*62+np.arctan2(P[:,2],P[:,0])*1.)); a=fbm(P/ech*22,3); return ech*(L(-.75,-.2,s)*.0045+a*.0015),.3+s*.22+a*.5,0
    return f
def braise(ech,taille=.09,larg=.13):
    def f(P,N): w=P+ech*.02*np.stack([bruit(P/ech*14),bruit(P/ech*14+5),bruit(P/ech*14+9)],1); _,b,t=cellules(w,taille*ech,11); m=L(-.25,.12,fbm(P/ech*4+3,3)); c=L(larg,larg*.3,b)*m; a=fbm(P/ech*14,4); return ech*(a*.006-c*.008+(t-.5)*.006),.4+a*.8+(t-.5)*.6,c
    return f
def glace(ech):
    def f(P,N): _,b,t=cellules(P*V(1,.45,1),.05*ech,6); a=fbm(P/ech*10,4); v=L(.06,.0,np.abs(bruit(P/ech*12+a[:,None]*2))); return ech*((t-.5)*.004-v*.002),.25+t*.5+a*.5+.4*L(.3,.9,np.abs(N[:,0])),v*.55
    return f
def runes(base,y0,y1,pas=.062,l=.013,axe=0): # une ligne de signes gravés qui luisent, tous différents
    rg=np.random.default_rng(int(y0*1000)+5); n=int((y1-y0)/pas)+1; T=[[(rg.uniform(-1,1),rg.uniform(-.8,.8),rg.uniform(-1,1),rg.uniform(-.8,.8)) for _ in range(3)]+[(0,-.8,0,.8)] for _ in range(n)]
    def f(P,N):
        h,t,e=base(P,N); e=np.broadcast_to(np.asarray(e,np.float32),len(P)).copy(); q=(P[:,1]-y0)/pas; i=np.floor(q).astype(int); u=P[:,axe]/l; v=(q-i)*2-1; m=np.full(len(P),9.,np.float32)
        for k in range(n):
            s=(i==k)&(np.abs(u)<1.4)
            if not s.any(): continue
            for a,b,c,d in T[k]:
                A,D=V(a,b),V(c-a,d-b); W=np.stack([u[s],v[s]],1)-A; w=np.clip(W@D/max(float(D@D),1e-6),0,1); m[s]=np.minimum(m[s],np.linalg.norm(W-w[:,None]*D,axis=1))
        g=L(.26,.12,m); return h-g*.0022,t,np.maximum(e,g)
    return f
def fil(S,pts,av,ar,ep,mat,k=.003,n=60,op=1,mou=1.): # lame le long d'une courbe du plan xy : av et ar = largeur côté tranchant et côté dos, ep = demi-épaisseur
    p=np.array(pts,np.float32); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; from scipy.interpolate import CubicSpline as CS
    t=np.linspace(0,d[-1],n); c=CS(d,p)(t) if len(p)>2 else np.stack([np.interp(t,d,p[:,i]) for i in(0,1)],1); T=np.gradient(c,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); No=np.stack([T[:,1],-T[:,0]],1); g=lambda f:np.array([f(x) if callable(f) else f for x in np.linspace(0,1,n)],np.float32); A,R,E=g(av),g(ar),g(ep); K=cKDTree(c); lg=d[-1]/(n-1)
    def f(P):
        s=P.shape[:-1]; Q=P.reshape(-1,3); _,i=K.query(Q[:,:2]); w=Q[:,:2]-c[i]; al=(w*T[i]).sum(1); u=(w*No[i]).sum(1); fr=np.clip(i+al/lg,0,n-1); X=lambda B:np.interp(fr,np.arange(n),B); a,r,e=np.maximum(X(A),1e-4),np.maximum(X(R),1e-4),np.maximum(X(E),1e-4); l=np.where(u>0,a,r); z=np.abs(Q[:,2]); q=np.abs(u)/l
        o=((q**mou+z/e)-1)*(l*e/np.hypot(l,e)); bout=np.where((i==0)&(al<0),-al,np.where((i==n-1)&(al>0),al,0)); return np.where(bout>0,np.hypot(np.maximum(o,0),bout)+np.minimum(o,0)*0,o).reshape(s).astype(np.float32)
    m=max(A.max(),R.max())+.01; lo,hi=c.min(0)-m,c.max(0)+m; z=E.max()+.01; S.aj(f,(V(*lo,-z),V(*hi,z)),'arme',mat,k,op)
def anneaux(S,y0,y1,n,r,e,mat): [S.tor((0,mel(y0,y1,i/max(n-1,1)),0),r,e,'arme',mat,.003,(90,0,0),1.3) for i in range(n)]
def neuve(nom,haut,vox=.0052,tris=3600,tex=512):
    S=Sculpt(nom,haut,vox,tris,tex); S.o('arme',None,(0,0,0)); matiere('or','e2b356','7d4d1a',metal(1.)); matiere('cuir','43281a','190f0a',cuir(1.)); matiere('nuit','23202e','0b0a12',metal(1.)); return S
def luit(n,c,c2=None): SC.EM[n]=hexa(c); matiere(n,c,c2 or c,em=True)
pointe=lambda w,a=.72:(lambda t:w*(1 if t<a else max(.02,1-((t-a)/(1-a))**1.6)))

def aube(): # épée longue : le soleil se lève sur la garde
    S=neuve('aube',1.0); SC.EM['lame']=hexa('ffe7a0'); matiere('lame','b7b0a0','77726f',runes(metal(1.,.5),.22,.92)); luit('soleil','ffd56a')
    fil(S,[(0,.10),(0,.6),(0,1.16)],pointe(.040),pointe(.040),pointe(.0125,.6),'lame'); fil(S,[(0,.12),(0,.95)],.011,.011,.02,'lame',.004,op=-1) if 0 else None
    S.cap((0,-.17,0),(0,.08,0),.0165,.0175,'arme','cuir',.004); anneaux(S,-.165,.065,2,.018,.0055,'or')
    S.tor((0,.135,0),.066,.0085,'arme','or',.003); S.ell((0,.135,0),(.026,.026,.026),'arme','soleil',.001)
    for k in range(12): a=k/12*2*np.pi+.13; S.crb([(np.sin(a)*.070,.135+np.cos(a)*.070,0),(np.sin(a+.10)*(.105 if k%2 else .088),.135+np.cos(a+.10)*(.105 if k%2 else .088),0)],[.0085,.0015],'arme','or',.002)
    for s in(-1,1): # deux ailes repliées forment la garde
        for i,(l,h) in enumerate(((.235,.075),(.200,.025),(.155,-.015))): fil(S,[(s*.045,.09-i*.012),(s*l*.6,.085+h*.35-i*.012),(s*l,.10+h)],lambda t:.019*(1-t*.80),lambda t:.012*(1-t*.80),lambda t:.012*(1-t*.6),'or',.004,24)
    S.ell((0,-.205,0),(.024,.030,.024),'arme','or',.004); S.ell((0,-.205,0),(.017,.022,.032),'arme','soleil',.001); S.cap((0,-.235,0),(0,-.265,0),.010,.002,'arme','or',.004); cuire(S)
def moissonneuse(): # faux : un œil à l'articulation, la lame en croissant
    S=neuve('moissonneuse',1.6,.0070,4200); SC.EM['lame']=hexa('b45cff'); matiere('lame','3a2f52','0f0a1c',runes(metal(1.4),.0,9,.07,.012)); matiere('lame','4a3d66','140d24',metal(1.5)); luit('fil','b45cff'); luit('oeil','ff3d6e'); matiere('os','d8cdb8','7a6a55',metal(1.3))
    pts=[(0,-1.05,0),(.05,-.55,0),(-.02,0,0),(.03,.55,0),(-.02,1.0,0)]; S.crb(pts,[.018,.020,.021,.021,.026],'arme','nuit',.01); S.cap((-.012,-.14,0),(-.014,.16,0),.026,.026,'arme','cuir',.003); anneaux(S,-.15,.17,2,.026,.007,'or')
    courbe=[(-.06,1.02),(.28,1.20),(.72,1.14),(1.05,.82),(1.16,.48)]; fil(S,courbe,lambda t:.125*(1-t)**.62+.004,lambda t:.040*(1-t)+.002,lambda t:.020*(1-t*.7),'lame',.006,80)
    from scipy.interpolate import CubicSpline as CS
    q=np.array(courbe); d0=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; t=np.linspace(0,1,40); c=CS(d0,q)(t*d0[-1]); T=np.gradient(c,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); bord=c+np.stack([T[:,1],-T[:,0]],1)*(.125*(1-t)**.62*.86)[:,None] # le fil suit exactement le tranchant
    fil(S,[tuple(x) for x in bord[2:38:3]],.011,.011,.0085,'fil',.001,90)
    for i,(t,l) in enumerate(((.16,.17),(.34,.15),(.52,.12),(.70,.09))): # épines du dos
        q=np.array(courbe,np.float32); j=t*(len(q)-1); a=int(j); b=q[a]+(q[a+1]-q[a])*(j-a); d=q[a+1]-q[a]; d/=np.linalg.norm(d); n=V(-d[1],d[0]); S.crb([V(*(b+n*.02),0),V(*(b+n*l*.7+d*.03),0),V(*(b+n*l+d*.10),0)],[.020,.012,.002],'arme','lame',.01)
    S.ell((-.02,1.02,0),(.085,.095,.055),'arme','os',.02); S.ell((-.015,1.035,.038),(.036,.036,.024),'arme','oeil',.001); S.ell((-.015,1.035,-.038),(.036,.036,.024),'arme','oeil',.001); [S.crb([(-.06,1.0+i*.05,0),(-.17,1.02+i*.07,0),(-.24,.98+i*.12,0)],[.024,.014,.002],'arme','os',.01) for i in range(2)]
    for i in range(3): S.crb([(.02*(-1)**i,.88-i*.10,.02),(.05*(-1)**i,.83-i*.10,.04),(.02*(-1)**i,.78-i*.10,.02)],[.012,.010,.004],'arme','os',.004)
    S.crb([(0,-1.04,0),(.05,-1.16,0),(.02,-1.30,0)],[.026,.016,.002],'arme','os',.01); S.tor((0,-1.03,0),.024,.009,'arme','or',.003,(90,0,0)); cuire(S)
def perceciel(): # lance : un éclair figé dans le métal
    S=neuve('perceciel',1.8,.0070,4000); SC.EM['lame']=hexa('7fd8ff'); matiere('lame','93a9c0','44596f',runes(metal(1.4,.6),1.12,1.55,.066,.012)); luit('foudre','8fe0ff'); matiere('bleu','27406e','0e1a35',metal(1.2))
    S.cap((0,-1.0,0),(0,.95,0),.0175,.0195,'arme','bleu',.004); S.cap((0,-.16,0),(0,.18,0),.024,.024,'arme','cuir',.003); anneaux(S,-.17,.19,2,.024,.0065,'or'); anneaux(S,.40,.86,3,.022,.0075,'or')
    fil(S,[(0,.98),(0,1.35),(0,1.74)],lambda t:.013+.062*np.sin(np.pi*min(1,t*1.02+.08)**.75)*(1-t**3),lambda t:.013+.062*np.sin(np.pi*min(1,t*1.02+.08)**.75)*(1-t**3),lambda t:.018*(1-t*.75),'lame',.005)
    for s in(-1,1):
        S.crb([(s*.02,.92,0),(s*.115,1.06,0),(s*.075,1.13,0),(s*.185,1.30,0),(s*.150,1.34,0),(s*.215,1.56,0)],[.017,.017,.014,.014,.010,.002],'arme','or',.004); S.crb([(s*.03,.93,.012),(s*.115,1.06,.014),(s*.075,1.13,.014),(s*.185,1.30,.012)],[.006,.008,.008,.004],'arme','foudre',.001); S.crb([(s*.03,.93,-.012),(s*.115,1.06,-.014),(s*.075,1.13,-.014),(s*.185,1.30,-.012)],[.006,.008,.008,.004],'arme','foudre',.001)
        S.crb([(s*.015,-.93,0),(s*.07,-1.0,0),(s*.04,-1.04,0),(s*.085,-1.16,0)],[.013,.011,.009,.002],'arme','or',.004)
    S.tor((0,.96,0),.050,.010,'arme','or',.004); S.ell((0,.96,0),(.030,.030,.030),'arme','foudre',.001); fil(S,[(0,-.98),(0,-1.24)],pointe(.026,.2),pointe(.026,.2),.012,'lame',.004,20); cuire(S)
def croc(): # espadon taillé dans une dent de volcan
    S=neuve('croc',1.6,.0070,4600); SC.EM['roche']=hexa('ff7a1e'); matiere('roche','3b2a26','120c0c',braise(1.7)); luit('coulee','ff8a24'); matiere('fer','5a4a44','1f1715',metal(1.6))
    fil(S,[(0,.14),(.02,.7),(-.03,1.62)],lambda t:.125*(1-.12*np.sin(t*9))*(1 if t<.78 else max(.04,1-((t-.78)/.22)**1.4)),lambda t:.090*(1 if t<.62 else max(.04,1-((t-.62)/.38)**1.2)),lambda t:.040*(1-t*.55),'roche',.01,80,mou=1.35)
    for i in range(6): y=.36+i*.175; S.crb([(.10,y,0),(.165-.006*i,y+.045,0),(.180-.012*i,y+.115,0)],[.034,.020,.003],'arme','roche',.02) # dents
    for y in(.34,.62,.90): S.ell((-.10,y,0),(.045,.070,.10),'arme','roche',.012,op=-1)
    S.crb([(-.01,.22,.031),(.015,.45,.034),(-.015,.68,.031),(.012,.95,.026),(-.01,1.22,.020)],[.013,.011,.012,.009,.003],'arme','coulee',.002); S.crb([(-.01,.22,-.031),(.015,.45,-.034),(-.015,.68,-.031),(.012,.95,-.026),(-.01,1.22,-.020)],[.013,.011,.012,.009,.003],'arme','coulee',.002)
    S.cap((0,-.36,0),(0,.12,0),.022,.024,'arme','cuir',.004); anneaux(S,-.36,.02,3,.025,.0075,'fer')
    for s in(-1,1): S.crb([(0,.13,0),(s*.14,.10,0),(s*.225,.17,0),(s*.215,.30,0)],[.040,.036,.026,.003],'arme','fer',.02); S.crb([(s*.12,.09,0),(s*.17,.0,0)],[.022,.002],'arme','fer',.01)
    S.boi((0,.135,0),(.075,.050,.050),'arme','fer',.015,ar=.02); S.ell((0,.135,.046),(.026,.030,.014),'arme','coulee',.001); S.ell((0,.135,-.046),(.026,.030,.014),'arme','coulee',.001); S.crb([(0,-.36,0),(.03,-.43,0),(.0,-.52,0)],[.036,.030,.003],'arme','roche',.01); cuire(S)
def givre(): # lames jumelles : une dans chaque main
    S=neuve('jumelles',.8,.0046,3000); SC.EM['glace']=hexa('a8f0ff'); matiere('glace','bfe6f6','4f8fb8',glace(.9)); luit('gel','a8f0ff'); matiere('argent','d5dde6','6d7c90',metal(1.))
    fil(S,[(0,.09),(.03,.32),(-.02,.56),(-.15,.80)],lambda t:.050*(1-t)**.55+.002,lambda t:.018*(1-t)+.002,lambda t:.015*(1-t*.7),'glace',.004)
    for i,(y,l,a) in enumerate(((.17,.10,.5),(.25,.13,.35),(.34,.10,.55),(.43,.085,.4),(.53,.06,.5))): x=.01-.30*max(0,y-.42)**1.5; S.crb([(x-.004,y,0),(x-.02-l*np.sin(a),y+l*np.cos(a),.012*(-1)**i)],[.017,.001],'arme','glace',.004)
    S.cap((0,-.14,0),(0,.07,0),.0155,.0165,'arme','cuir',.004); S.crb([(.0,.08,0),(.075,.075,0),(.095,.0,0),(.070,-.10,0),(.02,-.15,0)],[.018,.014,.012,.010,.012],'arme','argent',.008); S.crb([(0,.08,0),(-.07,.10,0),(-.10,.17,0)],[.018,.012,.002],'arme','argent',.008)
    S.ell((0,.085,0),(.022,.026,.024),'arme','gel',.001); S.tor((0,.085,0),.030,.0065,'arme','argent',.002); S.crb([(0,-.15,0),(.01,-.21,0)],[.018,.002],'arme','glace',.005); cuire(S)
def marteau(): # un bout du temple de Vorn, avec son cœur
    S=neuve('marteau',1.3,.0070,4200); SC.EM['pierre']=hexa('ffc14a'); matiere('pierre','8b8378','3c3732',braise(1.9,.10,.09)); luit('coeur','ffc14a'); matiere('bronze','a8743a','4a2d16',metal(1.5))
    S.cap((0,-.62,0),(0,.80,0),.021,.025,'arme','nuit',.005); S.cap((0,-.18,0),(0,.16,0),.028,.028,'arme','cuir',.003); anneaux(S,-.19,.17,2,.028,.0075,'bronze'); anneaux(S,.38,.56,3,.028,.009,'bronze')
    S.boi((0,.86,0),(.30,.155,.150),'arme','pierre',.02,ar=.035); [S.boi((s*.30,.86,0),(.040,.185,.180),'arme','bronze',.01,ar=.025) for s in(-1,1)]; [S.boi((s*.345,.86,0),(.030,.13,.125),'arme','pierre',.01,ar=.02) for s in(-1,1)]
    S.boi((0,.86,0),(.075,.185,.180),'arme','bronze',.008,ar=.02); [S.tor((0,.86,s*.172),.072,.013,'arme','bronze',.004) for s in(-1,1)]; [S.ell((0,.86,s*.165),(.060,.060,.034),'arme','coeur',.001) for s in(-1,1)]
    for s in(-1,1):
        for z in(-1,1): S.crb([(s*.17,1.0,z*.10),(s*.20,1.09,z*.13),(s*.17,1.17,z*.12)],[.030,.020,.003],'arme','bronze',.01); S.boi((s*.17,.86,z*.152),(.020,.10,.012),'arme','coeur',.001,(0,0,20*s),ar=.004)
    S.crb([(0,1.03,0),(0,1.14,0),(0,1.30,0)],[.050,.036,.003],'arme','bronze',.02); S.boi((0,-.66,0),(.042,.055,.042),'arme','pierre',.01,ar=.012); S.cap((0,-.70,0),(0,-.80,0),.024,.002,'arme','bronze',.006); cuire(S)
def lune(): # disque de lune : il part et revient
    S=neuve('lune',.95,.0052,4000); SC.EM['lame']=hexa('bcd2ff'); matiere('lame','aab4cc','505c80',metal(1.,.8)); luit('clair','c9dbff'); matiere('indigo','2c2f66','0f1030',metal(1.))
    for k in range(3): # trois croissants en ronde
        a0=k/3*2*np.pi; pt=[((.30+.17*t)*np.sin(a0+t*2.35),(.30+.17*t)*np.cos(a0+t*2.35)) for t in np.linspace(0,1,7)]; fil(S,pt,lambda t:.012*(1-t)+.002,lambda t:.075*np.sin(np.pi*min(1,t+.12)**.8)*(1-t*.55)+.004,lambda t:.015*(1-t*.6),'lame',.004,70)
        fil(S,[(x*.955,y*.955) for x,y in pt[:6]],.005,.005,.017,'clair',.001,60); a=a0+.2; S.ell((np.sin(a)*.30,np.cos(a)*.30,0),(.030,.030,.026),'arme','or',.006); S.ell((np.sin(a)*.30,np.cos(a)*.30,0),(.017,.017,.031),'arme','clair',.001)
    S.tor((0,0,0),.255,.0165,'arme','indigo',.004); S.tor((0,0,0),.255,.0065,'arme','or',.002,apl=3.4); S.cap((0,-.25,0),(0,.25,0),.0165,.0165,'arme','cuir',.004); anneaux(S,-.10,.10,2,.018,.006,'or'); [S.ell((0,s*.235,0),(.035,.024,.024),'arme','or',.006) for s in(-1,1)]; cuire(S)
def maree(): # trident : l'eau tourne dans la conque
    S=neuve('maree',1.7,.0070,4600); SC.EM['nacre']=hexa('4fffe0'); matiere('nacre','cfe9e2','4e8f94',glace(1.4)); luit('onde','46f0ff'); matiere('corail','e0705a','7a2a34',metal(1.4,.4)); matiere('vert','2f6f73','0f2c33',metal(1.3))
    S.crb([(0,-1.05,0),(.02,-.5,0),(0,0,0),(-.02,.5,0),(0,.96,0)],[.015,.019,.020,.020,.024],'arme','vert',.01); S.cap((0,-.15,0),(0,.16,0),.025,.025,'arme','cuir',.003); anneaux(S,-.16,.17,2,.025,.007,'or')
    for i in range(26): a=i*.62; y=.22+i*.027; S.ell((np.sin(a)*.021,y,np.cos(a)*.021),(.011,.013,.011),'arme','corail',.008)
    fil(S,[(0,1.02),(0,1.30),(0,1.66)],lambda t:.012+.034*(1-t)*L(.0,.35,t)+.012*(1-t),lambda t:.012+.034*(1-t)*L(.0,.35,t)+.012*(1-t),lambda t:.017*(1-t*.8),'nacre',.004)
    for s in(-1,1): fil(S,[(s*.02,.98),(s*.17,1.05),(s*.205,1.24),(s*.13,1.52)],lambda t:.026*(1-t)+.003,lambda t:.026*(1-t)+.003,lambda t:.017*(1-t*.7),'nacre',.006); S.crb([(s*.20,1.22,0),(s*.27,1.20,0),(s*.30,1.27,0)],[.013,.010,.001],'arme','corail',.006); S.crb([(s*.12,1.03,0),(s*.17,.94,0),(s*.13,.86,0)],[.014,.011,.001],'arme','corail',.006)
    S.ell((0,1.0,0),(.070,.062,.052),'arme','or',.012); [S.tor((0,1.0,z*.050),.036,.009,'arme','or',.003) for z in(-1,1)]; [S.ell((0,1.0,z*.050),(.031,.031,.016),'arme','onde',.001) for z in(-1,1)]; S.crb([(0,-1.04,0),(.025,-1.13,0),(-.01,-1.24,0)],[.024,.018,.002],'arme','nacre',.01); cuire(S)
def neantine(): # sabre secret : la pointe s'est brisée et flotte encore
    S=neuve('neantine',1.05,.0050,3400); SC.EM['lame']=hexa('e6d8ff'); matiere('lame','1a1526','07060c',metal(1.,.7)); luit('faille','d9b8ff'); matiere('blanc','e9e4f2','8d86a8',metal(1.))
    ax=lambda y:-.10*(y/1.25)**2.2; w=.034
    def bout(a,b,dx=0,dy=0,p=False): pt=[(ax(y)+dx,y+dy) for y in np.linspace(a,b,4)]; fil(S,pt,(lambda t:w*(1-t*.9)) if p else w,(lambda t:.013*(1-t*.8)) if p else .013,.0105,'lame',.001,30); fil(S,[(x+w*(.86 if not p else .5),y) for x,y in pt[:-1]] if p else [(x+w*.86,y) for x,y in pt],.0065,.0045,.0052,'faille',.0005,30)
    bout(.09,.72); bout(.745,.86,.022,.012); bout(.885,.965,-.016,.026); bout(.99,1.05,.026,.045); bout(1.07,1.22,-.004,.065,True); [S.ell((ax(y)+x,y,z),(r,r*1.7,r*.6),'arme','lame',.001,(0,0,a)) for y,x,z,r,a in((.80,-.045,.02,.010,20),(.93,.07,-.02,.009,-30),(1.02,-.05,.015,.008,50),(1.13,.055,.0,.007,10))]
    S.cap((0,-.25,0),(0,.075,0),.0150,.0165,'arme','blanc',.003); [S.boi((0,-.225+i*.040,0),(.0135,.0135,.0185),'arme','nuit',.002,(0,0,45),ar=.003) for i in range(7)]
    S.tor((0,.083,0),.052,.0095,'arme','blanc',.003,(90,0,0)); [S.crb([(np.sin(a)*.05,.083,np.cos(a)*.05),(np.sin(a+.5)*.085,.083,np.cos(a+.5)*.085)],[.009,.0015],'arme','blanc',.003) for a in np.arange(6)*np.pi/3]; S.ell((0,.083,0),(.030,.009,.030),'arme','faille',.001); S.ell((0,-.262,0),(.019,.014,.019),'arme','blanc',.004); cuire(S)
def zero(): # l'arme du niveau 200 : une aiguille du temps, anneaux et lame ajourée
    S=neuve('zero',1.45,.0062,5200); SC.EM['lame']=hexa('fff2c8'); matiere('lame','bdb5a0','86714c',runes(metal(1.,.5),.52,1.02,.07,.013)); luit('zero','fff0b8'); matiere('or','f0c268','8a561c',metal(1.))
    fil(S,[(0,.42),(0,.85),(0,1.52)],lambda t:.030+.050*np.sin(np.pi*min(1,t*1.3))*(t<.77)+.0*(t),lambda t:.030+.050*np.sin(np.pi*min(1,t*1.3))*(t<.77),lambda t:.017*(1-t*.75),'lame',.006); fil(S,[(0,1.04),(0,1.62)],pointe(.036,.1),pointe(.036,.1),pointe(.013,.2),'lame',.010)
    S.tor((0,.29,0),.140,.0135,'arme','or',.004); S.tor((0,.29,0),.140,.0052,'arme','zero',.001,apl=3.3); S.tor((0,.29,0),.102,.0085,'arme','lame',.003,(60,0,20)); S.tor((0,.29,0),.068,.0070,'arme','or',.003,(-50,0,-30)); S.ell((0,.29,0),(.033,.033,.033),'arme','zero',.001)
    for k in range(12): a=k*np.pi/6; S.crb([(np.sin(a)*.148,.29+np.cos(a)*.148,0),(np.sin(a)*(.205 if k%3==0 else .175),.29+np.cos(a)*(.205 if k%3==0 else .175),0)],[.011,.002],'arme','or',.003)
    for s in(-1,1): fil(S,[(s*.10,.40),(s*.155,.60),(s*.090,.92)],lambda t:.018*(1-t)+.002,lambda t:.018*(1-t)+.002,lambda t:.012*(1-t*.6),'or',.004,40); fil(S,[(s*.13,.22),(s*.29,.23),(s*.40,.36)],lambda t:.024*(1-t)+.002,lambda t:.016*(1-t)+.002,.011,'or',.006,30)
    S.cap((0,-.27,0),(0,.145,0),.0170,.0185,'arme','cuir',.004); anneaux(S,-.27,.13,3,.0195,.006,'or'); S.tor((0,-.325,0),.036,.0085,'arme','or',.004); S.ell((0,-.325,0),(.017,.017,.017),'arme','zero',.001); S.cap((0,-.365,0),(0,-.43,0),.010,.001,'arme','or',.004); cuire(S)
def icone(nom): # vignette pour l'arsenal, l'arme en diagonale sur fond transparent
    import mathutils, math; s=bpy.context.scene; o=[x for x in s.objects if x.type=='MESH'][0]; co=np.array([v.co[:] for v in o.data.vertices]); a=math.radians(38); u=np.array([math.cos(a),0,-math.sin(a)]); v=np.array([math.sin(a),0,math.cos(a)]); X,Y=co@u,co@v; cx,cy=(X.max()+X.min())/2,(Y.max()+Y.min())/2; c=u*cx+v*cy; e=max(np.ptp(X),np.ptp(Y))*1.04
    cam=bpy.data.cameras.new('i'); cam.type='ORTHO'; cam.ortho_scale=e; k=bpy.data.objects.new('i',cam); s.collection.objects.link(k); k.matrix_world=mathutils.Matrix(((u[0],v[0],0,c[0]),(0,0,-1,-6),(u[2],v[2],0,c[2]),(0,0,0,1))); s.camera=k; s.render.film_transparent=True; s.render.resolution_x=s.render.resolution_y=288; s.render.image_settings.color_mode='RGBA'; s.render.filepath=f'{TMP}/ic_{nom}.png'; bpy.ops.render.render(write_still=True); Image.open(s.render.filepath).save(f'{JEU}/img/icone-{nom}.webp',quality=86)
_voir=SC.voir
def voir(S,*a): _voir(S,*a); icone(S.nom)
SC.voir=voir
TOUS=['aube','moissonneuse','perceciel','croc','jumelles','marteau','lune','maree','neantine','zero']; jumelles=givre
if len(sys.argv)>1:
    for n in sys.argv[1:]: globals()[n]()
else:
    for n in TOUS: # le moteur lit quatre os par sommet : on complète avec des zéros
        d=json.load(open(f'{TMP}/{n}.json')); nv=len(base64.b64decode(d['p']))//6
        for k in 'bw':
            a=np.frombuffer(base64.b64decode(d[k]),np.uint8).reshape(nv,-1)
            if a.shape[1]<4: d[k]=b64(np.pad(a,((0,0),(0,4-a.shape[1]))))
        json.dump(d,open(f'{TMP}/{n}.json','w'),separators=(',',':'))
    open(f'{JEU}/js/corps-armes.js','w').write('// Écrit par atelier/armes.py\nexport default {'+',\n'.join(n+':'+open(f'{TMP}/{n}.json').read() for n in TOUS)+'};\n'); print(os.path.getsize(f'{JEU}/js/corps-armes.js'))
