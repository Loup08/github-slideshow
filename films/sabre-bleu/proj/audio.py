import numpy as np, json
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve
from math import gcd
SR=48000; D=8.0; N=int(SR*D); rng=np.random.default_rng(3)
T_CLICK,T_DRAW,T_HIT,T2,T2H=2.95,4.10,4.33,6.72,6.92
mus=np.zeros((N,2)); sfx=np.zeros((N,2)); vo=np.zeros((N,2))
def add(bus,x,t,g=1.,pan=0.):
    i=int(t*SR); x=x[:max(0,N-i)]; a=(pan+1)*np.pi/4; bus[i:i+len(x),0]+=x*g*np.cos(a)*1.41; bus[i:i+len(x),1]+=x*g*np.sin(a)*1.41
def tt(d): return np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def fade(x,a=.005,b=.02):
    n=int(a*SR); m=int(b*SR); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
def koto(f,d=1.8,br=.5):
    n=int(SR/f); b=lp(rng.uniform(-1,1,n),7000*br+1500); out=np.zeros(int(d*SR)); b=np.concatenate([b,[b[0]]])
    buf=b[:n].copy(); k=0
    while k<len(out):
        m=min(n,len(out)-k); out[k:k+m]=buf[:m]; buf=.996*(.5*buf+.5*np.roll(buf,1)); k+=n
    return fade(out*np.exp(-tt(d)[:len(out)]*1.2),.001,.1)
def taiko(f=62,d=1.1,p=1.):
    t=tt(d); ph=2*np.pi*np.cumsum(f*(1+1.1*np.exp(-t*28)))/SR
    return fade(np.tanh(1.6*np.sin(ph)*np.exp(-t*4.8))+.35*lp(rng.normal(0,1,len(t)),900)*np.exp(-t*45)*p,.001,.05)
def whoosh(d,lo,hi,peak=.6):
    t=tt(d); u=t/d; n=rng.normal(0,1,len(t)); out=np.zeros(len(t)); K=10
    for k in range(K):                         # sweeping band made of overlapping fixed bands
        c=lo*(hi/lo)**(k/(K-1)); w=np.exp(-((u-k/(K-1))/.16)**2); out+=bp(n,c*.75,min(c*1.35,20000))*w
    env=np.where(u<peak,(u/peak)**2,((1-u)/(1-peak))**1.5); return out*env
def ring(fs,d,dec):
    t=tt(d); return fade(sum(a*np.sin(2*np.pi*f*t+i)*np.exp(-t*dec*(1+.25*i)) for i,(f,a) in enumerate(fs)),.001,.05)
# ---- ambience: night wind + crickets
w=lp(rng.normal(0,1,N),420)*(1+.5*np.sin(np.arange(N)/SR*1.7)); add(sfx,w,0,.10,-.3); add(sfx,np.roll(w,9000),0,.10,.3)
t=np.arange(N)/SR; cr=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*31*t)>.2)*((t%.9)<.32); cr[int(T_CLICK*SR):]*=np.exp(-np.arange(N-int(T_CLICK*SR))/SR*6); add(sfx,cr,0,.006,.6)
# ---- music: drone + koto in D "in" scale
dr=sum(np.sin(2*np.pi*f*t+.3*np.sin(t*2+f))*a for f,a in ((73.4,.6),(110,.35),(146.8,.2))); env=np.interp(t,[0,.6,3.7,3.86,4.10,T_HIT,T_HIT+.05,7.2,8],[0,.5,.9,0,0,0,1,.7,0]); add(mus,dr*env,0,.16)
A=440
for tm,f,p in ((.05,293.7,-.4),(.55,311.1,.3),(1.05,440,-.2),(1.55,392,.3),(1.95,311.1,-.3),(2.35,293.7,.2)): add(mus,koto(f),tm,.34,p)
for tm in (.05,1.55): add(mus,taiko(55),tm,.28)
for i,tm in enumerate((2.55,2.95,3.25,3.47,3.63,3.74)): add(mus,taiko(66,.5),tm,.22+.06*i)
beat=.375
for i in range(9):
    tm=T_HIT+.0+i*beat
    if tm<T2-.15 or tm>=T2H-.01: add(mus,taiko(58 if i%2==0 else 74,.9),tm,.50 if i%4==0 else .30)
for i,f in enumerate((587.3,622.3,880,784,587.3,880)): add(mus,koto(f,1.4,.9),T_HIT+beat*(i+.5),.30,(-1)**i*.35)
add(mus,koto(293.7,1.1,1),T2H,.55); add(mus,koto(440,1.1,1),T2H+.03,.45,.3); add(mus,koto(587.3,1.1,1),T2H+.06,.45,-.3); add(mus,taiko(50,1.08),T2H,.8)
# ---- sfx
cl=ring([(2900,.6),(4700,.5),(7300,.3)],.35,22); add(sfx,cl,T_CLICK,.35,.15); add(sfx,bp(rng.normal(0,1,int(.03*SR)),1500,9000)*np.linspace(1,0,int(.03*SR)),T_CLICK,.3)
d=3.86-T_CLICK; t_=tt(d); u=t_/d; f=180*2**(u*2.6); hum=np.sin(2*np.pi*np.cumsum(f)/SR)*.5+np.sin(2*np.pi*np.cumsum(f*1.505)/SR)*.3; add(sfx,fade(hum*u**1.6*(1+.4*np.sin(2*np.pi*(8+18*u)*t_)),.01,.015),T_CLICK,.26)
rs=whoosh(d,500,9000,.97); add(sfx,rs,T_CLICK,.30)
blade=[(2350,.5),(3170,.45),(4480,.4),(5930,.3),(7700,.25),(9800,.15)]
add(sfx,whoosh(.36,700,11000,.62),T_DRAW-.02,1.0,-.2); add(sfx,ring(blade,1.9,2.6),T_DRAW+.06,.20,-.2)
def boom(d=1.8): t=tt(d); return fade(np.tanh(2*np.sin(2*np.pi*np.cumsum(38+70*np.exp(-t*16))/SR)*np.exp(-t*2.6)),.001,.1)
add(sfx,boom(),T_HIT,.85); nz=rng.normal(0,1,int(1.2*SR)); add(sfx,lp(nz,2600)*np.exp(-tt(1.2)*6),T_HIT,.35)
for i in range(16): add(sfx,ring([(rng.uniform(2500,6500),1)],.5,12),T_HIT+.12+rng.uniform(0,1.6),.022,rng.uniform(-.8,.8))
i0=int(T_HIT*SR); tq=t[i0:]-T_HIT; hm=(np.sin(2*np.pi*146.8*tq)+.5*np.sin(2*np.pi*220.3*tq)+.25*np.sin(2*np.pi*441*tq))*(1+.35*np.sin(2*np.pi*6.5/6.28*tq)); add(sfx,hm*np.interp(tq,[0,.3,3.2,3.67],[0,1,.8,0]),T_HIT,.045)
add(sfx,whoosh(.34,600,10000,.62),T2-.03,.95,.2); add(sfx,ring(blade,1.05,3.2),T2H-.04,.16,.25); add(sfx,boom(1.05),T2H,.5)
# ---- voice
def load(p):
    sr,x=wavfile.read(p); x=x.astype(float)/32768; g=gcd(sr,SR); x=resample_poly(x,SR//g,sr//g); e=np.abs(x)>.02; i=np.argmax(e); j=len(x)-np.argmax(e[::-1]); return x[max(0,i-400):j+1500]
L=[('voix/tom1.wav',.22,"Ce sabre dort depuis mille ans."),('voix/tom2.wav',2.60,"Mais cette nuit…"),('voix/tom3.wav',5.12,"Il s'est réveillé !")]; words=[]; duck=np.ones(N)
for p,at,txt in L:
    x=load(p); x=x/np.sqrt(np.mean(x**2))*.13; x=np.tanh(x*1.3)/1.15; add(vo,fade(x,.004,.02),at,1.25); d=len(x)/SR
    i,j=int((at-.08)*SR),int((at+d+.1)*SR); duck[i:j]=.42
    toks=txt.replace(' !','\u00a0!').split(' '); wt=np.array([len(k.strip('.…!\u00a0'))+1.2 for k in toks]); c=np.concatenate([[0],np.cumsum(wt)/wt.sum()])*(d-.05); words.append([(k,round(at+c[n],3),round(at+c[n+1],3)) for n,k in enumerate(toks)])
    # silences inside the line, to sanity check the word split
    en=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); print(txt,'%.2f-%.2f'%(at,at+d),[round(at+k/50,2) for k in range(1,int(d*50)-1) if en[k*960]<.02])
k=int(.06*SR); duck=np.convolve(np.pad(duck,(k//2,k//2),'edge'),np.ones(k)/k,'same')[k//2:k//2+N]
ir=rng.normal(0,1,(int(1.5*SR),2))*np.exp(-tt(1.5)*4.2)[:,None]; ir=np.stack([lp(ir[:,c],5000) for c in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
def rev(b,g): return b+g*np.stack([fftconvolve(b[:,c],ir[:,c])[:N] for c in (0,1)],1)
mix=rev(mus,.22)*duck[:,None]*.75+rev(sfx,.16)*(.45+.55*duck[:,None])+rev(vo,.05)
q0,q1=int(3.88*SR),int((T_DRAW-.02)*SR); g=np.ones(N); g[q0:q1]=.10; k=int(.03*SR); g=np.convolve(np.pad(g,(k//2,k//2),'edge'),np.ones(k)/k,'same')[k//2:k//2+N]; mix*=g[:,None]
mix=np.tanh(mix*1.15); mix*=.89/np.abs(mix).max(); mix[-2400:]*=np.linspace(1,0,2400)[:,None]
wavfile.write('out/son.wav',SR,(mix*32767).astype(np.int16)); json.dump(words,open('out/words.json','w'),ensure_ascii=False); print(words)
for a in np.arange(0,8,.5): s=mix[int(a*SR):int((a+.5)*SR)]; print('%.1f:%.0f'%(a,20*np.log10(np.sqrt((s**2).mean())+1e-9)),end=' ')
