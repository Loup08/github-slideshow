"""Tous les plans des deux parties, calés sur les temps des films dessinés (ts = temps de l'histoire).
   python plans.py essai SORTIE P1:12.5,P2:30 [--res 400] [--spp 8]      images d'essai
   python plans.py rendre SORTIE P1 [--res 540] [--spp 6] [--part k/n] [--pas n]  toutes les images d'une partie (reprend où elle s'était arrêtée)
   python plans.py liste SORTIE P1                                        écrit SORTIE/P1.json : quelle image montrer, à quel instant"""
import sys,os,math,json,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bisect import bisect
FPS=24; ICI=os.path.dirname(os.path.abspath(__file__)); VOIX=os.path.join(ICI,'..','le-message','voix')
cl=lambda v,a=0,b=1:max(a,min(b,v))
def sm(a,b,t): u=cl((t-a)/(b-a)); return u*u*(3-2*u)
def out(a,b,t): u=cl((t-a)/(b-a)); return 1-(1-u)**4
mix=lambda a,b,u:a+(b-a)*u
def dr(t,s,f=1.): return (math.sin(t*.7*f+s*4.1)+.6*math.sin(t*1.33*f+s*2.3)+.35*math.sin(t*2.9*f+s*7.7))/1.95
def h1(n): return (math.sin(n*127.1+11.7)*43758.5453)%1
def tr(k,t):                                     # trajectoire à clés, adoucie
    if t<=k[0][0]: return k[0][1]
    for (a,x,*_),(b,y,*e) in zip(k,k[1:]):
        if t<b: return mix(x,y,out(a,b,t) if e else sm(a,b,t))
    return k[-1][1]
def cligne(t,l,d=.10): return max([0]+[1-abs(t-b)/d for b in l if abs(t-b)<d])
def secousse(t,l,f=85): return sum(a*(1-(t-q)/.4)**2*math.sin((t-q)*f) for q,a in l if 0<=t-q<.4)
def eclair(t,l):
    for q,a in l:
        d=t-q
        if 0<=d<.75: return a*(1. if d<.06 else .15 if d<.11 else .85 if d<.18 else .85*(1-(d-.18)/.57)**2)
    return 0.
# ---------------------------------------------------------------- partie 1
class P1:
    OFF,DUR=4.5,98.3; VO=[(4.4,'l01'),(8.4,'l02'),(20.0,'l05'),(49.6,'l10'),(59.6,'l11'),(63.9,'l12')]; DOS='partie-1'
    FL=[(.8,.5),(9.5,.6),(22,.4),(38.05,.9),(46.8,1.25),(67.9,1.3)]; TAPS=[56.75+i*.3 for i in range(6)]; PAS=[3.35,3.95,4.59,5.4,6.35]
    @staticmethod
    def lampe(t):
        if t<10.6 or t>=69: return 0
        v=out(10.6,10.78,t)
        for a,b,d in((47,49.2,.5),(52,56,.38),(60,61,.3),(63,66,.45),(67.4,69,.6)):
            if a<=t<b:
                n=math.floor(t*12)
                if h1(n+a*977)<d: v*=.10+.25*h1(n*7+3)
        if 46.8<=t<47.1: v*=.2
        return v
    @staticmethod
    def heure(t): return '23:44' if t<40 else '23:45' if t<51 else '23:46' if t<59 else '23:47'
    @staticmethod
    def led(t): return 1 if 59.6<=t<69 else int(t%1<.5) if t<11.2 else int(t%.5<.25) if t>=73 else int(t%1<.5) if t>=70.5 else 0
    @staticmethod
    def compte(t): return '1' if t<11.2 or t>=73 else '0'
class P2:
    OFF,DUR=4.8,101.4; VO=[(10.5,'m01'),(20.8,'m02'),(27.2,'m03'),(80.6,'m04')]; DOS='partie-2'
    FL=[(.7,.55),(12.2,.35),(43.1,.6),(89.75,1.3)]; K1=[(6.0,1),(6.45,1),(6.9,1.2)]; K2=[(22.9,1.8),(23.12,1.8),(23.36,2),(23.62,2),(23.9,2.6)]; PAS=[11.23,11.84,12.34,12.94]
    @staticmethod
    def lampe(t):
        if t<1.6: return 0
        v=out(1.6,1.75,t)
        for a,b,d in((1.6,2.5,.6),(22.9,24.1,.25),(64.6,64.95,1),(66.05,66.4,1),(67.4,67.75,1),(69.2,69.9,.5)):
            if a<=t<b:
                n=math.floor(t*12)
                if d==1: v=0
                elif h1(n+a*97)<d: v*=.12+.3*h1(n*7+3)
        return v
    @staticmethod
    def heure(t):
        if t<13: return '23:48'
        if t<28: return '23:49'
        if t<45.9: return '23:50'
        if t<71.3: return '23:51'
        return '23:%d'%(51-min(7,int((t-71.3)/1.2*8))) if t<72.5 else '23:44'
    @staticmethod
    def led(t): return int(t<58.5) if t<60 else 1 if t>=82.9 else int(t%1<.5)
    @staticmethod
    def compte(t): return '1'

# plans : (début, fin, nom, options). « fige » : l'image ne dépend que d'une clé ; le zoom et le bougé sont faits au montage.
def bobine(E,t,v=1.): return '%d%d'%(E.led(t),int(t*8*v)%4)
S1=[(-4.5,-1.9,'final',dict(ts=lambda t:67.45+(t+4.5)*(1.15/2.6))),
 (0,4.35,'entree',{}),(4.35,8.0,'voix_entree',{}),(8.0,9.6,'voit',{}),(9.6,11.55,'bouton',{}),
 (11.55,14.0,'machine',dict(fige=lambda E,t:bobine(E,t),zoom=(1.02,1.12))),(14.0,19.0,'ecoute',{}),
 (19.0,20.6,'reveil',dict(fige=lambda E,t:E.heure(t),zoom=(1.0,1.10))),(20.6,24.3,'ecoute',{}),
 (24.3,27.2,'machine2',dict(fige=lambda E,t:'1%d'%(int(t*8)%4),zoom=(1.0,1.10))),(27.2,30.5,'ecoute',{}),
 (30.5,33.0,'escalier',dict(fige=lambda E,t:'noir',zoom=(1.0,1.12))),(33.0,35.4,'ecoute',{}),(35.4,38.0,'machine',dict(fige=lambda E,t:'1%d'%(int(t*8)%4),zoom=(1.10,1.22))),
 (38.0,41.1,'leve',{}),(41.1,47.75,'escalier',dict(fige=lambda E,t:'noir' if t<46.8 else 'yeux' if t>=47.25 else 'e%d'%round(eclair(t,E.FL)*5),zoom=(1.0,1.30))),
 (47.75,52.95,'recule',{}),(52.95,56.0,'descend',dict(fige=lambda E,t:('a' if t<54.4 else 'b' if t<55.6 else 'c')+'%d'%round(E.lampe(t)*5)+('m' if t<53.08 or 54.4<=t<54.5 or 55.6<=t<55.7 else ''),zoom=(1.0,1.08))),
 (56.0,58.6,'compose',{}),(58.6,59.65,'reveil',dict(fige=lambda E,t:E.heure(t),zoom=(1.05,1.12))),(59.65,69.0,'final',{}),
 (69.9,75.9,'nuit',dict(fige=lambda E,t:'%d%s'%(E.led(t),E.compte(t)),zoom=(1.0,1.10))),(75.9,79.7,'reveil_nuit',dict(fige=lambda E,t:E.heure(t),zoom=(1.0,1.10))),
 (79.7,82.9,'nuit',dict(fige=lambda E,t:'%d%s'%(E.led(t),E.compte(t)),zoom=(1.12,1.24))),(82.9,85.65,'pendu_nuit',dict(fige=lambda E,t:'%d%d'%(E.led(t),round(8*math.sin(t*2.1))),zoom=(1.0,1.06))),
 (85.7,87.4,'porte_nuit',dict(fige=lambda E,t:'%d'%(0 if t<85.8 else 1 if t<85.95 else 2),zoom=(1.0,1.05),coups=[(86.0,1),(86.4,1),(86.8,1.4)]))]
S2=[(-4.8,-1.45,'oeil_accroche',{}),
 (0,3.4,'pendu',dict(fige=lambda E,t:'%d%d%d'%(round(E.lampe(t)*4),round(eclair(t,E.FL)*4),round(10*math.sin(t*2.1+.6)*math.exp(-t*.12))),zoom=(1.0,1.07))),
 (3.4,6.47,'regarde',{}),(6.47,10.2,'porte',dict(fige=lambda E,t:'p%d'%(int(t*2)%2),zoom=(1.0,1.12),coups='K1')),(10.2,13.4,'marche',{}),(13.4,20.3,'poignee',{}),
 (20.3,22.85,'pas_elle',{}),(22.85,26.2,'porte',dict(fige=lambda E,t:'q%d%d'%(round(E.lampe(t)*4),int(t*2)%2),zoom=(1.12,1.26),coups='K2')),(26.2,30.7,'tes_cles',{}),(30.7,33.2,'oeil',{}),
 (33.2,36.5,'judas_loin',dict(fige=lambda E,t:'n' if t>=36 else 'f' if t>35.2 and h1(math.floor(t*12))<.4 else 'l')),(36.5,41.2,'judas_pres',{}),(41.2,42.3,'judas_oeil',{}),
 (42.3,43.55,'bond',{}),(43.55,45.0,'panique',{}),(45.0,46.9,'reveil',dict(fige=lambda E,t:E.heure(t),zoom=(1.0,1.10))),
 (46.9,50.6,'pendu',dict(fige=lambda E,t:'v%d%d'%(round(3*math.sin(t*2.1)),int(t*24)%2 if any(q<=t<q+1.2 for q in(46.4,48.4)) else 0),zoom=(1.12,1.22))),
 (50.6,53.6,'machine',dict(fige=lambda E,t:bobine(E,t),zoom=(1.02,1.12))),(53.6,56.6,'larme',{}),(56.6,58.8,'machine',dict(fige=lambda E,t:bobine(E,min(t,58.4)),zoom=(1.12,1.18))),
 (58.8,62.4,'pieds',dict(fige=lambda E,t:'d%d'%round(24*cl((t-59.3)/1.6)) if t<61.4 else 'x%d'%(1 if t<61.7 and h1(math.floor(t*24))<.5 else 0),zoom=(1.0,1.05))),
 (62.4,69.9,'derriere',{}),(69.9,71.3,'rembobine',{}),(71.3,73.2,'reveil',dict(fige=lambda E,t:E.heure(t),zoom=(1.0,1.08))),
 (73.2,77.7,'salon',{}),(77.7,82.6,'pas_encore',{}),(82.6,85.7,'machine',dict(fige=lambda E,t:bobine(E,t),zoom=(1.0,1.14))),
 (85.7,90.3,'escalier',dict(fige=lambda E,t:'noir' if t<89.75 else 'e%d'%round(eclair(t,E.FL)*5),zoom=(1.0,1.28)))]
PARTIES={'P1':(P1,S1),'P2':(P2,S2)}
def plan(p,t):
    """Plan à l'instant t du film : (E, ts, nom, options, u) ou None (noir ou carton)."""
    E,S=PARTIES[p]; ts=t-E.OFF
    for a,b,n,o in S:
        if a-1e-6<=ts<b-1e-6: return E,(o['ts'](ts) if 'ts' in o else ts),n,o,(ts-a)/(b-a),a
    return None
def fichier(p,t):
    q=plan(p,t)
    if not q or q[2]=='rembobine': return None
    E,ts,n,o,u,a=q; return f'{p}_{n}_{o["fige"](E,ts)}' if 'fige' in o else f'{p}_i{round(t*FPS):04d}'
def nimages(p): return math.floor(PARTIES[p][0].DUR*FPS)
def liste(p,dos):
    L=[]; E,S=PARTIES[p]; prec=[]
    for i in range(nimages(p)):
        t=i/FPS; q=plan(p,t); f=fichier(p,t); z=1.; dx=dy=0.
        if q:
            _,ts,n,o,u,a=q
            if 'zoom' in o: z=mix(*o['zoom'],u*u*(3-2*u)*.5+u*.5)+.004*dr(t,3); dx=.0035*dr(t,1); dy=.0035*dr(t,2)
            c=o.get('coups'); c=getattr(E,c) if isinstance(c,str) else c or []; k=secousse(ts,c); dx+=.006*k; dy+=.004*k
            if n=='rembobine': k=(ts-a)/1.4; b=(1-k)**2.2; f=prec[max(0,int(b*(len(prec)-1)))]['f'] if prec else None
        L.append(dict(f=f,z=round(z,4),x=round(dx,5),y=round(dy,5),n=q[2] if q else None))
        if f and not(q and q[2]=='rembobine'): prec.append(L[-1])
    json.dump(L,open(os.path.join(dos,p+'.json'),'w'),separators=(',',':')); return L

if __name__=='__main__' and sys.argv[1]=='liste':
    L=liste(sys.argv[3],sys.argv[2]); f={x['f'] for x in L if x['f']}; print(sys.argv[3],len(L),'images,',len(f),'à calculer,',sum('_i' in x for x in f),'animées'); sys.exit()
if __name__=='__main__': from scene import main; main(sys.argv[1:])
