# La bande-son d'une vidéo de scène, avec les enregistrements du jeu (sons/). python3 mixer.py evenements.json sortie.wav
# {"duree": s, "coups": [[t, nom, volume, panoramique, hauteur?, numéro?]], "boucles": [[nom, [[t, volume], …]]], "musique": [fichier, début dans le morceau, [[t, volume], …]]}
import json,sys,subprocess,os; import numpy as np
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/sons/'; SR=44100; E=json.load(open(sys.argv[1])); N=int(E['duree']*SR); B=json.load(open(R+'banque.json')); br=open(R+'bruits.mp3','rb').read(); am=open(R+'ambiances.mp3','rb').read(); rng=np.random.default_rng(3)
def dec(b,h=1.0): 
    a=['ffmpeg','-v','error','-i','pipe:0','-ac','2','-ar',str(int(SR/h)),'-f','f32le','pipe:1']; return np.frombuffer(subprocess.run(a,input=b,capture_output=True).stdout,np.float32).reshape(-1,2)
def courbe(P,n=N): x=np.arange(n)/SR; return np.interp(x,[p[0] for p in P],[p[1] for p in P])[:,None]
M=np.zeros((N+SR*4,2)); cache={}
for c in E['coups']:
    t,nom,v,pan=c[:4]; h=c[4] if len(c)>4 and c[4] else 1.0; L=B['s'][nom]; i=c[5] if len(c)>5 else int(rng.integers(len(L))); k=(nom,i,round(h*rng.uniform(.97,1.03),2)); s=cache.get(k)
    if s is None: s=cache[k]=dec(br[L[i][0]:L[i][0]+L[i][1]],k[2]); 
    j=np.argmax(np.abs(s[:,0])>.004); s=s[j:]; o=int(t*SR); n=min(len(s),len(M)-o)
    if o<0 or n<=0: continue
    M[o:o+n]+=s[:n]*v*np.array([min(1,1-pan),min(1,1+pan)])
rev=np.zeros_like(M); 
for d,g in ((.031,.20),(.047,.17),(.071,.13),(.113,.10),(.171,.075),(.257,.05),(.389,.03)): k=int(d*SR); rev[k:]+=M[:-k]*g # l'allée résonne un peu
M+=rev*.55
for nom,P in E.get('boucles',[]):
    o,l=B['b'][nom][0][:2]; s=dec(am[o:o+l]); s=np.concatenate([s]*(N//len(s)+2)); f=int(.02*SR); M[:N]+=s[f:f+N]*courbe(P)
mus=E.get('musique') or []; mus=[mus] if mus and isinstance(mus[0],str) else mus # un morceau, ou plusieurs qui se relaient : [fichier, début dans le morceau, courbe, début dans la scène]
for m in mus:
    d=m[3] if len(m)>3 else 0; s=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(m[1]),'-t',str(E['duree']+1-d),'-i',R+m[0],'-ac','2','-ar',str(SR),'-f','f32le','pipe:1'],capture_output=True).stdout,np.float32).reshape(-1,2); o=int(d*SR); n=min(N-o,len(s)); M[o:o+n]+=s[:n]*courbe(m[2])[o:o+n]
if E.get('etouffe'): # au ralenti, le son passe sous l'eau : [[t, part], …]
    from scipy.signal import butter,sosfiltfilt; k=courbe(E['etouffe'],len(M)); M=M*(1-k)+sosfiltfilt(butter(2,420/(SR/2),output='sos'),M,axis=0)*k*1.35
if E.get('maitre'): M*=courbe(E['maitre'],len(M)) # volume de tout ce qui précède : pour un vrai silence
for c in E.get('devant',[]): # des coups qui restent nets par-dessus
    t,nom,v,pan=c[:4]; h=c[4] if len(c)>4 and c[4] else 1.0; L=B['s'][nom]; i=c[5] if len(c)>5 else 0; s=dec(br[L[i][0]:L[i][0]+L[i][1]],h); j=np.argmax(np.abs(s[:,0])>.004); s=s[j:]; o=int(t*SR); n=min(len(s),len(M)-o); M[o:o+n]+=s[:n]*v*np.array([min(1,1-pan),min(1,1+pan)])
M=M[:N]; p=np.abs(M).max(); M=np.tanh(M/max(p,.6)*1.5)/np.tanh(1.5)*.93; f=int(.6*SR); M[-f:]*=np.linspace(1,0,f)[:,None]
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',sys.argv[2]],input=M.astype(np.float32).tobytes()); print('crête',round(float(p),2))
