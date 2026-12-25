# Attribue un vrai mouvement à chaque sort, fusion et coup d'arme, puis écrit js/mouvements.js.  python atelier/cuire_mouvements.py [planche.png]
import base64,csv; from collections import Counter,defaultdict; from choix import *
A_POOL=[r for f in glob.glob(S+'/poolarme_?.json') for r in json.load(open(f))]; POUV=json.load(open(S+'/pouv.json')); GE=json.load(open(S+'/gestes.json'))['g']; FUS=json.load(open(S+'/fus.json')); ARM=json.load(open(S+'/coups.json'))['W']
DATA=[]; CL=[]; NOMS=[]; ANK=min(OP['piedG'][1],OP['piedD'][1])
def poser_au_sol(L,p,air=None): # le pied le plus bas touche le sol ; en l'air on garde la hauteur captée
    W,P=fk(L); m=np.minimum(P[:,ix['piedG'],1],P[:,ix['piedD'],1])+p[:,1]; s=np.percentile(m,12); y=p[:,1]-s+ANK; m=m-s+ANK; y=y+np.maximum(0,ANK-m); return y-HB
def ajouter(n,a,b,m=0,th=0,nom='',pas=1,air=False):
    L,p=clip(n); L=L[a:b+1:pas].copy(); p=p[a:b+1:pas].copy()
    if m: L,p=miroir(L,p); L=L.copy()
    L[:,0]=qm(np.repeat([ry(-th)],len(L),0),L[:,0]); dy=(p[:,1]-HB) if air else poser_au_sol(L,p); s=np.where(L[...,3:]<0,-1,1); L=L*s
    D=np.concatenate([np.round(L[...,:3]*32767).reshape(len(L),-1),np.round(np.clip(dy,-3,3)*8000)[:,None]],1).astype('<i2'); o=sum(len(d) for d in DATA); DATA.append(D); CL.append([o,len(L)]); NOMS.append((nom,n,a,b,m)); return len(CL)-1
VISE={'JET':1,'POINTE':1,'POUSSE':2}
def geste(q,th,d,T,nom,vite=1.0,plus=0,vise=0): # d : quand ça part, T : fin
    r=q['r']; w=int(round(d*30*1.55)); a=max(r['a'],r['j']-max(5,w)); n=clip(r['f'])[0].shape[0]; b=min(n-1,max(r['b'],r['j']+int(round((T-d)*30*vite*.95)))); b=min(b,r['j']+34); W0,_=fk(clip(r['f'])[0][r['j']:b+1]); u0=qv(W0[:,1],np.repeat([V(0,1,0)],len(W0),0))[:,1]; bad=np.where(u0<.55)[0]; b=r['j']+int(bad[0])-2 if len(bad) and bad[0]>8 else b; c=ajouter(r['f'],a,b,q['m'],th,nom); return [c,r['j']-a,round(d,3),round(T,3),plus,vise]
PLAN=[]
def affecter(items,C,cat,prix,uniq=True):
    M=np.zeros((len(items),len(C)))+50; TH={}
    N={}
    for c in set(cat): N[c]=[note(c,q) for q in C]
    for i,it in enumerate(items):
        for k,q in enumerate(C): M[i,k]=N[cat[i]][k][0]+prix(it,q)
    if uniq: # une même prise ne sert qu'une fois : on regroupe par instant
        G={}; gi=[]; 
        for q in C: r=q['r']; g=(r['f'],r['j']//14); gi.append(G.setdefault(g,len(G)))
        gi=np.array(gi); B=np.full((len(items),len(G)),99.); K=np.zeros((len(items),len(G)),int)
        for g in range(len(G)): ks=np.where(gi==g)[0]; z=M[:,ks]; a=z.argmin(1); B[:,g]=z[np.arange(len(items)),a]; K[:,g]=ks[a]
        # pas dix sorts sur la même prise : on renchérit les fichiers trop servis, puis on redistribue
        fg=[None]*len(G)
        for (f,_),g in G.items(): fg[g]=f
        fg=np.array(fg); X=np.zeros(len(G)); ca=np.array(cat)
        for tour in range(14):
            I,Jx=linear_sum_assignment(B+X[None]); u=Counter((ca[i],fg[g]) for i,g in zip(I,Jx)); tot=Counter(fg[g] for g in Jx); trop=[f for f in tot if tot[f]>(9 if tot[f] else 0) or max(u[(c,f)] for c in set(cat))>4]
            if not trop: break
            for f in trop: X[fg==f]+=.12
        print('prises différentes',len(tot),'max par prise',max(tot.values())); return [(C[K[i,g]],N[cat[i]][K[i,g]][1],B[i,g]) for i,g in zip(I,Jx)]
    return [(C[k],N[cat[i]][k][1],M[i,k]) for i,k in enumerate(M.argmin(1))]
C=candidats(); am=np.array([q['amp'] for q in C]); rg=am.argsort().argsort()/len(C)
for q,x in zip(C,rg): q['rg']=x
# --- sorts et fusions
def cat_fus(l):
    v='v1' in l or 'v2' in l; s=[x for x in l.split('|') if '*' in x][0].split(); D,B_=s[1],s[3]
    return 'TOURNE' if v else 'HAUT' if D in('ha','ep','dc','cl') else 'ABAT' if B_ in 'Po' or D in('so','q8') else 'POUSSE' if D in('pa','av') else 'RAMASSE' if D in('cr','pr','fl') else 'OUVRE'
SP={9:'JET',28:'ABAT',101:'POUSSE',0:'JET',192:'JET',194:'RAMASSE',17:'HAUT',110:'HAUT',97:'TRANCHE',106:'OUVRE',38:'LEVE',61:'ABAT',134:'LEVE',84:'RAMASSE',129:'OUVRE',152:'OUVRE',119:'RAMASSE',56:'RAMASSE',30:'POINTE',93:'JET',11:'HAUT',79:'ABAT',132:'TOURNE',49:'RAMASSE',78:'ABAT',135:'TRANCHE',130:'TRANCHE',168:'TRANCHE',87:'ABAT',82:'ABAT',125:'HAUT',148:'HAUT',170:'HAUT',195:'HAUT',140:'HAUT',139:'HAUT',121:'HAUT',178:'HAUT'}
it=[(p['nom'],p['niv']/100,GE[p['i']]['d'],GE[p['i']]['T']) for p in POUV]; cat=[SP.get(p['i'],F.get(p['f'],'OUVRE')) for p in POUV]
for l in FUS:
    x=[s.split() for s in l.split('|')]; t=0; d=0
    for s in x:
        t+=float(s[0])
        if '*' in s: d=t
    it.append((l,.6,d,t)); cat.append(cat_fus(l))
R=affecter(it,C,cat,lambda i,q:abs(q['rg']-(.25+.7*i[1]))*.9)
# un plongeon au sol ne va pas à un sort lancé debout : on reprend, en miroir, une prise du même genre
_n=[i[0] for i in it]; _a,_b=_n.index('Les quatre'),_n.index('Seigneur des ombres'); _q=dict(R[_b][0]); _q['m']=1-_q['m']; R[_a]=(_q,-R[_b][1],R[_b][2])
SORTS=[]; DSL={}
def debout(k,g): # redressement du buste pendant le geste (1 = droit)
    o,n=CL[g[0]]; D=np.concatenate(DATA)[o:o+n,:-1].reshape(n,-1,3)/32767.; q=np.concatenate([D[:,0],np.sqrt(np.clip(1-(D[:,0]**2).sum(1),0,1))[:,None]],1); u=qv(q,np.repeat([V(0,1,0)],n,0))[:,1]; return float(u[max(0,g[1]-8):].min())
for k,((nom,niv,d,T),(q,th,n)) in enumerate(zip(it,R)):
    d=max(d,.16); T=max(d+.45,min(T,d+1.15)); g=geste(q,th,d,T,cat[k]+' '+nom[:18],plus=1 if cat[k]=='TOURNE' else 0,vise=VISE.get(cat[k],0)); PLAN.append((cat[k]+' '+nom[:16],q,th,n))
    u=debout(k,g)
    if u<.45: print('couché',nom,cat[k],round(u,2),q['r']['f'])
    if k<len(POUV): SORTS.append(g)
    else: DSL[nom]=g
# --- armes
VI={'mains s0':1,'mains s1':1,'mains f1paume':2}
CA=[]
for r in A_POOL:
    for m in(0,1):
        if m and not re.search('2H|Punch|Hook|Chop|Unarmed|02_0',r['f']): continue
        q=traits(r,m); q.update(spin=abs(r['dcap']),jerk=r['jerk']*.3,air=r['air'],r=r,m=m,amp=0,arme=1,bonus=0); CA.append(q)
for q in C:
    if q['amp']>np.percentile(am,72) and q['m']==0: z=dict(q); z['bonus']=.9; z['arme']=0; CA.append(z)
from collections import defaultdict,Counter
use=Counter(); Y={'q1':-1.75,'q2':1.15,'q3':-.55,'q4':.75,'q5':-.75,'q6':.85}
MAINS={'s0':('quaternius_ual1_Punch_Jab',0),'s1':('quaternius_ual1_Punch_Cross',0),'s2':('quaternius_ual2_Melee_Hook',0)}
def pic(n,m=0,pied=False,sens=1):
    L,p=clip(n); 
    if m: L,p=miroir(L,p)
    W,P=fk(L); k=('pied' if pied else 'main'); Z=[P[:,ix[k+c]]-(P[:,ix['bras'+c]] if not pied else 0) for c in 'GD']; D=[np.linalg.norm(z[:,[0,2]],axis=1)+(z[:,1]*.5 if pied else 0) for z in Z]; c=int(D[1].max()>D[0].max()); j=int(D[c].argmax()); th=float(np.arctan2(Z[c][j,0],Z[c][j,2])); F_=len(L); return dict(r=dict(f=n,a=max(0,j-22),j=j,b=min(F_-1,j+22),vm=0),m=m),th
byw=defaultdict(list)
for w,t,l in ARM: byw[w].append((t,l))
NA=lambda *k:next(os.path.basename(f)[:-5] for f in sorted(glob.glob(MV+'*.vrma')) if all(x in f for x in k))
for w,L in byw.items():
    IT=[];CT=[]
    for t,l in L:
        x=[s.split() for s in l.split('|')]; T=0; d=0; pv='re'; se=0; hit=None
        for s in x:
            T+=max(float(s[0])*1.12,.10); 
            if '*' in s and hit is None: d=T; hit=s; se=Y.get(s[1],0)-Y.get(pv,0)
            pv=s[1]
        v=any(re.fullmatch(r'v[1-3]',o) for s in x for o in s); D=hit[1]; c='ABAT' if D in('q8',) or hit[3] in 'P' and D!='ar' else 'JET' if D in('q0','av') else 'HAUT' if D in('ha','ep') else 'TRANCHE'; IT.append((t,l,d,T,se,w,v)); CT.append(c)
    def prix(i,q):
        f=q['r']['f']; x=q['bonus']+use[(f,q['r']['j'])]*.35; vx=tourner(q['v']['D'],-q['cap'])[0]; 
        if i[4] and q['arme']: x+=P_(-np.sign(i[4])*vx+.5)*.35
        if i[5]=='jumelles': x-=.6*('Dual' in f)
        elif i[5] in('marteau','croc','moissonneuse','maree','perceciel'): x-=.5*('2H' in f or 'Chop' in f)
        else: x-=.4*('Sword' in f or '1H' in f or 'cmu_02' in f)
        return x+(3 if re.search('Kick|Punch|Hook',f) and i[5]!='mains' else 0)
    if w=='mains': RR=[]; 
    else: RR=affecter(IT,CA,CT,prix)
    if w=='mains':
        sp=affecter(IT,CA,[{'f0uppercut':'HAUT','f1paume':'POUSSE','air':'ABAT','f2toupie':'TOURNE'}.get(t,'JET') for t,*_ in IT],lambda i,q:q['bonus']*.3)
        for i,(t,l,*_) in enumerate(IT):
            if t in MAINS: q,th=pic(MAINS[t][0]); RR.append((q,th,0))
            elif t=='s3': q,th=pic(NA('cmu_135_07') if os.path.exists(MV+'cmu_135_07.vrma') else NA('cmu_144_05'),0,True); RR.append((q,th,0))
            elif t=='course': q,th=pic(NA('cmu_144_05'),0,True); RR.append((q,th,0))
            else: RR.append(sp[i])
    for (t,l,d,T,se,_,v),c,(q,th,n) in zip(IT,CT,RR):
        use[(q['r']['f'],q['r']['j'])]+=1; d=max(d,.13); T=max(T,d+.24); DSL[l]=geste(q,th,d,T,w+' '+t,1.25,3 if v and w!='mains' else 1 if v else 0,VI.get(w+' '+t,3 if c=='JET' and w!='mains' else 0)); PLAN.append((w+' '+t+' '+c,q,th,n))
VI_={'x':1,'mains s1':1,'mains f1paume':2}
# --- attaques de base : courtes, une main devant, tournées vers la cible
bb=affecter([(0,)]*8,[q for q in C if q['m']==0 or 1],['JET']*5+['POUSSE','JET','TRANCHE'],lambda i,q:P_(4.2-q['vs']['D'].max())*.5+P_(q['glisse']-.2)*3+P_(q['spin']-.7)*2+(-.5 if re.search('quat|kaykit',q['r']['f']) else 0))
BASE=[]
bb=[x for x in bb if not x[0]['r']['f'].startswith(('quat','kaykit'))][:3]; CH=[(Q,0) for Q in('quaternius_ual1_Spell_Simple_Shoot','quaternius_ual1_Punch_Cross','kaykit_medium_Ranged_Magic_Shoot','quaternius_ual2_OverhandThrow','quaternius_ual1_Punch_Jab')]
bb=[x for p in zip([(*pic(n,m),0) for n,m in CH],bb+[None]*5) for x in p if x]
for i,(q,th,n) in enumerate(bb): BASE.append(geste(q,th,.13,.46,'base',1.3,vise=2 if i==4 else 1)); PLAN.append((f'BASE {i}',q,th,n))
def devant(n,j): f=qv(clip(n)[0][j:j+1,0],V(0,0,1)[None])[0]; return float(np.arctan2(f[0],f[2]))
def simple(n,a,b,j,d,T,m=0,th=0,plus=0,air=False,pas=1): N=len(clip(n)[0]); b=min(b,N-1); th=devant(n,j) if n.startswith('cmu') else th; return [ajouter(n,a,b,m,th,n[-14:],1,air),j-a,d,T,plus]
Q1,Q2='quaternius_ual1_','quaternius_ual2_'
MVT=dict(
 elan=[simple(Q1+'Roll',2,34,14,.22,.62,0,0,2),simple(Q1+'Roll',2,34,14,.22,.62,1,0,2)],
 double=[simple(Q1+'Roll',4,30,16,.26,.55,0,0,2,True),simple(Q1+'Roll',4,30,16,.26,.55,1,0,2,True)],
 saut=[simple(Q1+'Jump_Start',14,39,24,.12,.42),simple(Q2+'NinjaJump_Start',4,28,14,.12,.42)],
 chute=[simple(Q1+'Jump_Land',0,30,4,.08,.60),simple(Q2+'NinjaJump_Land',0,30,4,.08,.60)],
 repos=[simple(Q2+'Idle_FoldArms_Loop',0,74,20,.7,2.6),simple('cmu_141_13' if os.path.exists(MV+'cmu_141_13.vrma') else 'cmu_111_32',0,88,40,1.3,2.9),simple(Q2+'Yes',0,74,20,.7,2.5),simple(Q1+'Idle_Talking_Loop',0,87,20,.7,2.9)],
 touche=[simple(Q1+'Hit_Chest',0,10,3,.08,.32),simple(Q1+'Hit_Head',0,13,4,.08,.36)])
def boucle(n,nom,ph=False):
    L,p=clip(n); k=ajouter(n,0,len(L)-1,0,0,nom); f=0
    if ph: W,P=fk(L); z=P[:-1,ix['piedG'],2]-P[:-1,ix['piedD'],2]; X=np.exp(-2j*np.pi*np.arange(len(z))/len(z)); f=float(np.angle((z*X).sum()))/(2*np.pi) # phase où le pied gauche est le plus en avant
    return [k,round(-f,4) if ph else 0]
BO=dict(repos=boucle(Q1+'Idle_Loop','repos'),marche=boucle(Q1+'Walk_Loop','marche',True),trot=boucle(Q1+'Jog_Fwd_Loop','trot',True),sprint=boucle(Q1+'Sprint_Loop','sprint',True),nage=boucle(Q1+'Swim_Fwd_Loop','nage'),flotte=boucle(Q1+'Swim_Idle_Loop','flotte'),air=boucle(Q1+'Jump_Loop','air'),ninja=boucle(Q2+'NinjaJump_Idle_Loop','ninja'),garde=boucle(Q1+'Sword_Idle','garde'))
if __name__=='__main__':
    D=np.concatenate(DATA); js=dict(os=OSJ,clips=CL,sorts=SORTS,dsl=DSL,base=BASE,mvt=MVT,boucles=BO,d=base64.b64encode(D.tobytes()).decode()); r=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')); open(os.path.dirname(os.path.abspath(__file__))+'/../js/mouvements.js','w').write('// Écrit par atelier/cuire_mouvements.py : vrais mouvements (CMU mocap, Quaternius, KayKit)\nexport default '+r(js)+';\n'); print(len(CL),'extraits',len(D),'images',len(js['d'])//1024,'ko'); print('phases',BO); print('pires',sorted([(round(float(n),1),t) for t,_,_,n in PLAN],reverse=True)[:25]); print('tournées',[t for t,q,_,_ in PLAN if t.startswith('TOURNE')][:12]); import pickle; pickle.dump(PLAN,open(S+'/plan.pkl','wb')); json.dump([[t,q['r']['f'],q['r']['j'],q['m']] for t,q,_,_ in PLAN],open(S+'/plan.json','w'))
