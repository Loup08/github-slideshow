# Choisit, pour chaque sort, le vrai mouvement qui va avec ce que fait le sort : on jette, on pousse, on soulève, on abat, on tranche, on ouvre, on tourne, on rassemble, on désigne.
import sys,glob,os,json,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from mouvements import *
from scipy.ndimage import gaussian_filter1d as gf
from scipy.optimize import linear_sum_assignment
S=os.environ['S']; MV=S+'/mvt/'; REP=repos(S+'/lib3d/npm/_v-idol_vidol-agent-sample-c/x/package/model.vrm'); _O=json.load(open(S+'/gestes.json')); OP={o[0]:V(*o[2:5]) for o in _O['os']}; OFF=[OP[o]-(OP[PERE[o]] if PERE[o] else 0) for o in OSJ]; IP=[OSJ.index(PERE[o]) if PERE[o] else -1 for o in OSJ]; HB=OP['bassin'][1]; ix={o:i for i,o in enumerate(OSJ)}
def fk(L):
    F=len(L); W=np.zeros((F,15,4)); P=np.zeros((F,15,3))
    for i in range(15):
        if IP[i]<0: W[:,i]=L[:,i]; continue
        W[:,i]=qm(W[:,IP[i]],L[:,i]); P[:,i]=P[:,IP[i]]+qv(W[:,IP[i]],np.repeat([OFF[i]],F,0))
    return W,P
_c={}
def clip(n):
    if n not in _c:
        C=lire(MV+n+'.vrma',REP); L=C['L']
        if n.startswith('cmu'): L=gf(L,1.0,0); L/=np.linalg.norm(L,axis=-1,keepdims=True)
        _c[n]=(L,C['p']*HB)
    return _c[n]
MIR=[ix[o[:-1]+('D' if o[-1]=='G' else 'G')] if o[-1] in 'GD' and o not in() else ix[o] for o in OSJ]
def miroir(L,p): L=L[:,MIR]*V(1,-1,-1,1); return L,p*V(-1,1,1)
def ry(a): return np.array([0,np.sin(a/2),0,np.cos(a/2)])
def tourner(v,a): c,s=np.cos(a),np.sin(a); return np.stack([c*v[...,0]+s*v[...,2],v[...,1],-s*v[...,0]+c*v[...,2]],-1)
def bout(W,P,k): return P[:,ix['main'+k]]+qv(W[:,ix['main'+k]],np.repeat([V(.02 if k=='G' else -.02,-.10,.02)],len(P),0))
def traits(r,m): # ce que fait un extrait, avant toute orientation
    L,p=clip(r['f']); a,j,b=r['a'],r['j'],r['b']; L=L[a:b+1]; p=p[a:b+1]; 
    if m: L,p=miroir(L,p)
    j-=a; W,P=fk(L); ep=(P[:,ix['brasG']]+P[:,ix['brasD']])/2; H={k:gf(bout(W,P,k)-ep,1,0) for k in 'GD'}; v={k:np.gradient(H[k],1/30,axis=0) for k in 'GD'}; u0,u1=max(0,j-9),max(1,j-1)
    q=dict(H=H,j=j,v={k:v[k][u0:u1+1].mean(0) for k in 'GD'},vs={k:np.linalg.norm(v[k],axis=1) for k in 'GD'}); fw=qv(W[:,1],np.repeat([V(0,0,1)],len(L),0)); q['cap']=float(np.arctan2(fw[j,0],fw[j,2])); q['fwb']=fw; q['chem']=sum(q['vs'][k].sum()/30 for k in 'GD')
    # bras dans le torse ?
    inv=qc(W[:,1]); n=0
    for k in 'GD':
        for pt in(bout(W,P,k),(P[:,ix['main'+k]]+P[:,ix['avant'+k]])/2,P[:,ix['main'+k]]):
            l=qv(inv,pt-P[:,1]); n+=((np.hypot(l[:,0]/.155,l[:,2]/.125)<1)&(l[:,1]>-.30)&(l[:,1]<.40)).sum()
    q['dedans']=n/len(L); pf=np.stack([p+P[:,ix['pied'+k]] for k in 'GD'],1); q['glisse']=float(np.linalg.norm(p[-1][[0,2]]-p[0][[0,2]])); q['bas']=float(p[:,1].min()/HB); q['penche']=float(qv(W[j:j+1,1],V(0,1,0)[None])[0,1]); return q
P_=lambda x:max(0.,x); D_=lambda x,a,b:max(0.,a-x,x-b)
def note(c,q): # plus c'est petit, mieux ça va ; rend aussi l'angle vers lequel le corps doit être tourné
    j=q['j']; H,v,vs=q['H'],q['v'],q['vs']; R,G=H['D'][j],H['G'][j]; R0,G0=H['D'][0],H['G'][0]
    if c in('JET','TRANCHE','POINTE'): th=np.arctan2(R[0],R[2])
    elif c in('POUSSE',): m=R+G; th=np.arctan2(m[0],m[2])
    else: th=q['cap']
    t=lambda x:tourner(x,-th); r,g,r0,g0,vr,vg=[t(x) for x in(R,G,R0,G0,v['D'],v['G'])]; dc=abs(np.arctan2(np.sin(q['cap']-th),np.cos(q['cap']-th))); n=P_(dc-1.0)*2; k=q['spin']
    if c!='TOURNE': n+=P_(k-1.6)*.9
    fin=vs['D'][min(len(vs['D'])-1,j+5):].mean()
    if c=='JET': n+=P_(.46-r[2])*7+D_(r[1],-.22,.22)*4+P_(3-vr[2])*.5+P_(r0[2]-.15)*2+P_(vs['G'][j]-vs['D'].max()*.9)*.3
    elif c=='POUSSE': n+=P_(.42-r[2])*7+P_(.42-g[2])*7+D_(r[1],-.25,.2)*4+D_(g[1],-.25,.2)*4+P_(1.4-vr[2])*.7+P_(1.4-vg[2])*.7+abs(r[1]-g[1])*2
    elif c=='LEVE': n+=P_(.12-r[1])*5+P_(.12-g[1])*5+P_(1.6-vr[1])*.8+P_(1.6-vg[1])*.8+P_(r0[1]+.15)*2+P_(g0[1]+.15)*2+P_(.0-r[2])*2+P_(.0-g[2])*2
    elif c=='HAUT': n+=P_(.42-r[1])*7+P_(1.8-vr[1])*.8+P_(r0[1]-.0)*2+P_(-.12-r[2])*3
    elif c=='ABAT': n+=P_(r[1]+.12)*5+P_(1.8+vr[1])*.9+P_(.12-r0[1])*4+P_(.12-r[2])*4+P_(g[1]+.05)*1.2+P_(.6+vg[1])*.4
    elif c=='TRANCHE': n+=P_(3.2-np.hypot(vr[0],vr[1]*.6))*.8+P_(.40-np.hypot(r[0],r[2]))*6+D_(r[1],-.35,.35)*3
    elif c=='OUVRE': n+=P_(1.0-(g[0]-r[0]))*6+P_(1.2-(vg[0]-vr[0]))*.7+P_(-.30-r[1])*3+P_(-.30-g[1])*3+abs(r[1]-g[1])*1.5+P_((g0[0]-r0[0])-.6)*2
    elif c=='TOURNE': n+=abs(min(k,7.5)-6.1)*1.3+P_(.7-(g[0]-r[0]))*2+P_(-.35-r[1])*2
    elif c=='RAMASSE': n+=P_(np.linalg.norm(r-g)-.22)*6+D_(r[1],-.40,.15)*4+P_(.14-r[2])*5+P_(.5-np.linalg.norm(r0-g0))*3+fin*.15
    elif c=='POINTE': n+=P_(.50-r[2])*7+D_(r[1],-.10,.30)*4+fin*.7+P_(g[1]+.10)*2+P_(1.5-vr[2])*.4
    elif c=='SERPENT': n+=P_(3.0-q['chem'])*1.4+P_(1.2-vs['G'].mean())*1.5+P_(1.2-vs['D'].mean())*1.5+P_(.25-r[2])*3+P_(-.35-r[1])*3
    n+=q['dedans']*3.5+P_(q['glisse']-.45)*2.2+P_(.75-q['penche'])*4+P_(.62-q['bas'])*3+P_(q['jerk']-.10)*6+P_(q['air']-.22)*4; return n,th
F={'trait':'JET','nova':'OUVRE','orbite':'TOURNE','vague':'POUSSE','chaine':'JET','soin':'RAMASSE','controle':'POINTE','mur':'LEVE','teleport':'RAMASSE','batir':'LEVE','soulever':'LEVE','pics':'ABAT','lame':'TRANCHE','drole':'OUVRE','foudre':'ABAT','invocation':'LEVE','pluie':'ABAT','rayon':'POUSSE','relief':'LEVE','tornade':'TOURNE','zone':'ABAT','foret':'LEVE','totem':'ABAT','trou_noir':'RAMASSE','relever':'LEVE','temps':'OUVRE','meteore':'ABAT','bouclier':'OUVRE','colonne':'LEVE','arsenal':'HAUT','seisme':'ABAT','buff':'RAMASSE','dragon':'SERPENT','domaine':'OUVRE','avatar':'OUVRE','execution':'POINTE','orbital':'HAUT','climat':'HAUT','ruptures':'TRANCHE','combo':'SERPENT','montagnes':'ABAT','fin':'HAUT','genese':'OUVRE','aura':'OUVRE'}
def candidats():
    C=[]
    for f in glob.glob(S+'/pool_?.json'): C+=json.load(open(f))
    C=[r for r in C if r['h']>.55 and not re.search('Zombie|Pistol|kaykit.*(1H|2H|Dual|Melee|Unarmed)',r['f'])]; out=[]
    for r in C:
        for m in(0,1):
            q=traits(r,m); q['spin']=abs(r['dcap']); q['jerk']=r['jerk']; q['air']=r['air']; q['r']=r; q['m']=m; q['amp']=max(r['vG'],r['vD'])+q['chem']; out.append(q)
    return out
