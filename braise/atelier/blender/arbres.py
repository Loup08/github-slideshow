# Arbres : squelette ramifié, tubes, cartes de rameaux. Écrit js/arbres.js (3 niveaux de détail par arbre).
import numpy as np, json, base64, os; from math import *
JEU=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); b64=lambda a:base64.b64encode(a.tobytes()).decode(); U=lambda v:v/(np.linalg.norm(v)+1e-9)
class Arbre:
    def __init__(s): s.p,s.n,s.u,s.f,s.i=[],[],[],[],[]
    def tube(s,P,r0,r1,k):
        P=np.array(P); n=len(P); b=len(s.p); L=0; e=U(np.cross(P[1]-P[0],[.3,.1,1.]))
        for j in range(n):
            t=U(P[min(j+1,n-1)]-P[max(j-1,0)]); e=U(e-t*(e@t)); w=np.cross(t,e); r=r0+(r1-r0)*(j/(n-1))**.8; L+=np.linalg.norm(P[j]-P[j-1]) if j else 0
            for q in range(k+1): a=q/k*2*pi; N=e*cos(a)+w*sin(a); s.p.append(P[j]+N*r); s.n.append(N); s.u.append([-1-q/k*max(1,round(r0*3)),L*.45]); s.f.append([0,.85,min(1,P[j][1]*.05)])
        for j in range(n-1):
            for q in range(k): a=b+j*(k+1)+q; s.i+=[a,a+k+1,a+1,a+1,a+k+1,a+k+2]
    def carte(s,c,t,cadre,rng,cen,incl,ao,ht=1.):
        a=rng.random()*2*pi; el=incl[0]+(incl[1]-incl[0])*rng.random(); f=np.array([sin(a)*cos(el),sin(el),cos(a)*cos(el)]); r=U(np.cross([0,1,0.],f)); h=np.cross(f,r); ro=(rng.random()-.5)*(6.28 if ht==1. else .6); r,h=r*cos(ro)+h*sin(ro),h*cos(ro)-r*sin(ro); N=U((c-cen)*[1,1.25,1]); b=len(s.p); fl=1 if rng.random()<.5 else -1; te=rng.random()
        for x,y in((-1,-1),(1,-1),(1,1),(-1,1)): q=c+r*x*t+h*y*t*ht; s.p.append(q); s.n.append(U(N+U(q-c)*.35)); s.u.append([(cadre%4+(x*fl*.496+.5))/4,(cadre//4+(.5-y*.496))/2]); s.f.append([1,ao,te])
        s.i+=[b,b+1,b+2,b,b+2,b+3]
    def dico(s): p=np.array(s.p); m=float(np.abs(p).max()); return {'e':m,'p':b64((p/m*32767).round().astype('<i2')),'n':b64((np.array(s.n)*127).round().astype('i1')),'u':b64(np.array(s.u,'<f4')),'f':b64((np.array(s.f)*255).round().clip(0,255).astype('u1')),'i':b64(np.array(s.i,'<u2')),'t':len(s.i)//3}
def pousser(sp,g):
    rng=np.random.default_rng(g); B=[]; bouts=[]
    def br(o,d,l,r,niv):
        n=5 if niv<2 else 4; P=[o]; d=U(np.array(d,float))
        for k in range(n):
            d=U(d+rng.normal(size=3)*sp['tors'][niv]+np.array([0,sp['leve'][niv],0])); P.append(P[-1]+d*l/n)
        r1=r*(.62 if niv<sp['niv'] else .25); B.append((niv,P,r,r1))
        if niv==sp['niv']: bouts.append((P[-1],d)); return
        m=sp['nb'][niv]; a0=rng.random()*6.28
        for k in range(m):
            a=a0+k*2.4; j=min(n,int(n*(sp['bas'][niv]+(1-sp['bas'][niv])*(k+1)/m)+.5)); e=U(np.cross(d,[.2,1,.3])); w=np.cross(d,e); ou=sp['ouv'][niv]*(.8+.4*rng.random()); br(P[j],d*cos(ou)+(e*cos(a)+w*sin(a))*sin(ou),l*sp['reduc'][niv]*(.8+.4*rng.random()),r1*.78+(r-r1)*(1-j/n)*.4,niv+1)
    br(np.array([0,-1.2,0.]),[.12,1,.05],sp['tronc'],sp['r'],0); return B,bouts,rng
SP={'cerisier':dict(niv=3,tronc=3.6,r=.46,nb=[4,3,2],bas=[.62,.4,.4],ouv=[.85,.62,.7],reduc=[1.0,.66,.62],tors=[.14,.16,.18,.22],leve=[.05,.06,.02,-.02],cad=[0,1],inc=(-.5,1.3),amas=1.25,t=1.18,n=6),
 'feuillu':dict(niv=3,tronc=4.6,r=.44,nb=[4,3,2],bas=[.5,.4,.4],ouv=[.70,.60,.7],reduc=[.86,.68,.62],tors=[.08,.15,.18,.2],leve=[.05,.12,.08,.02],cad=[4],inc=(-.3,1.4),amas=1.3,t=1.12,n=6),
 'pin':dict(niv=2,tronc=6.4,r=.40,nb=[7,4],bas=[.34,.45],ouv=[1.25,.65],reduc=[.52,.55],tors=[.20,.20,.2],leve=[.0,-.02,.02],cad=[2,2,3],inc=(.95,1.5),amas=.85,t=1.10,n=4)}
def faire(nom,g):
    sp=SP[nom]; B,E,rng=pousser(sp,g); E0=np.array([e[0] for e in E]); cen=E0.mean(0)-[0,1.8 if nom!='pin' else 0,0]; out=[]; R=np.linalg.norm((E0-cen)*[1,1.2,1],axis=1).max()+1
    for niv in range(3):
        A=Arbre(); r=np.random.default_rng(g+niv)
        for n,P,a,b in B:
            if n<=[3,1,0][niv]: Q=P if niv==0 else P[::2]+([P[-1]] if len(P)%2==0 else []); A.tube(Q,a,b,[[9,6,4,3],[6,3],[4]][niv][n])
        if niv==0: L=[(p,sp['n'],sp['t'],sp['amas']) for p in E0]
        else:
            k=min(len(E0),[0,17,6][niv]); c=E0[r.choice(len(E0),k,replace=False)]
            for _ in range(6): d=((E0[:,None]-c[None])**2).sum(2).argmin(1); c=np.array([E0[d==q].mean(0) if (d==q).any() else c[q] for q in range(k)])
            L=[(p,[0,4,3][niv],[0,1.75,2.75][niv],[0,1.35,1.7][niv]) for p in c]
        for p,n,t,am in L:
            for q in range(n):
                v=U(r.normal(size=3))*r.random()**.4*am*[1,.72 if nom!='pin' else .20,1]; c=p+v+[0,.25,0]; ce=cen if nom!='pin' else p-[0,1.3,0]; pro=np.linalg.norm((c-cen)*[1,1.2,1])/R; ao=.34+.66*min(1,pro**1.5)*(.62+.38*max(-.2,U(c-cen)[1])); A.carte(c,t*(.82+.36*r.random()),sp['cad'][r.integers(len(sp['cad']))],r,ce,sp['inc'],min(1,ao if nom!='pin' else .55+.45*(v[1]>-.02)))
        out.append(A.dico())
    print(nom,g,[o['t'] for o in out],'haut',round(max(p[1] for p in E0),1),'large',round(np.abs(E0[:,[0,2]]).max(),1)); return out
def touffe(cad,n,t,ht):
    A=Arbre(); r=np.random.default_rng(cad)
    for q in range(n): a=q/n*pi*2; A.carte(np.array([cos(a)*t*.30,t*ht*.86,sin(a)*t*.30]),t*(.85+.3*r.random()),cad,r,np.array([0,-1.5,0]),(-.15,.45),.85,.99*ht)
    return [A.dico()]
J={'cerisier':[faire('cerisier',11),faire('cerisier',29)],'pin':[faire('pin',5),faire('pin',17)],'feuillu':[faire('feuillu',8)],'buisson':[touffe(4,6,1.0,.8)],'fougere':[touffe(5,4,1.0,.8)],'roseau':[touffe(6,3,1.1,1.0)]}
open(os.path.join(JEU,'js','arbres.js'),'w').write('// Écrit par atelier/blender/arbres.py\nexport default '+json.dumps(J,separators=(',',':'))+';\n'); print(os.path.getsize(os.path.join(JEU,'js','arbres.js')))
