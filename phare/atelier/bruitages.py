# Bruitages synthétisés, un fichier OGG chacun.
import numpy as np,subprocess,sys,os
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;OUT=sys.argv[1];R=np.random.default_rng(7)
def t(d): return np.arange(int(d*SR))/SR
def bruit(d): return R.standard_normal(int(d*SR))
def f(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo: s=butter(o,lo,'high',fs=SR,output='sos')
    else: s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x)
def env(d,a=.003,k=6.): x=t(d);return np.minimum(1,x/a)*np.exp(-k*x)
def sw(d,f0,f1,c=3.): x=t(d);fr=f1+(f0-f1)*np.exp(-c*x/d*3);return np.sin(2*np.pi*np.cumsum(fr)/SR)
def mix(*l):
    n=max(int(o*SR)+len(x) for o,x in l);r=np.zeros(n)
    for o,x in l: i=int(o*SR);r[i:i+len(x)]+=x
    return r
def rev(x,d=1.2,w=.3,hi=5000):
    ir=f(bruit(d),None,hi)*np.exp(-5*t(d)/d);ir/=np.sqrt((ir**2).sum());y=np.concatenate([x,np.zeros(int(d*SR*.8))]);return y+w*fftconvolve(y,ir)[:len(y)]
def sat(x,g=2): return np.tanh(x*g)/np.tanh(g)
def cloche(fr,d,k=5,p=((1,1),(2.76,.5),(5.4,.25),(8.9,.12))): x=t(d);return sum(a*np.sin(2*np.pi*fr*m*x)*np.exp(-k*(1+.5*i)*x) for i,(m,a) in enumerate(p))
def ecrire(n,x,g=.85):
    x=x/np.abs(x).max()*g;k=min(300,len(x)//4);x[-k:]*=np.linspace(1,0,k);w=(x*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libvorbis','-q:a','3',f'{OUT}/{n}.ogg'],input=w,check=True)
S={}
S['tir']=(rev(mix((0,sat(sw(.22,1900,260)*env(.22,.001,18),2)),(0,f(bruit(.12),1500,9000)*env(.12,.001,38)*.6),(0,sw(.18,190,60)*env(.18,.001,16)*.9)),.5,.16),.7)
S['fanal']=(rev(mix((0,sat(sw(.16,2600,700)*env(.16,.001,22),1.6)),(0,f(bruit(.06),3000,9000)*env(.06,.001,50)*.4)),.35,.14),.5)
S['touche']=(mix((0,cloche(1900,.09,38)),(0,f(bruit(.03),2500,9000)*env(.03,.001,80))),.45)
def os_():
    l=[]
    for i in range(11): o=R.uniform(0,.34);fr=R.uniform(700,2300);l.append((o,cloche(fr,.09,45,((1,1),(1.83,.6),(3.1,.3)))*R.uniform(.4,1)+f(bruit(.09),900,5000)*env(.09,.001,60)*.4))
    return mix((0,f(bruit(.14),300,2400)*env(.14,.001,24)*1.3),*l)
S['os']=(rev(os_(),.4,.15),.75)
def boum(g=1.): return rev(sat(mix((0,sw(1.1,150,32)*env(1.1,.002,4.2)*1.5),(0,f(bruit(1.3),None,900)*env(1.3,.002,4.5)*2.6),(0,f(bruit(.3),1200,8000)*env(.3,.001,14)*.7),(.12,f(bruit(1.2),90,500)*env(1.2,.05,3.4)*1.3)),2.2),1.8,.35,2500)
S['boum']=(boum(),.95)
S['pioche']=(mix((0,cloche(1250,.12,34,((1,.8),(2.4,.5)))),(0,f(bruit(.16),200,2600)*env(.16,.001,24)*1.6),(.04,f(bruit(.25),600,3500)*env(.25,.02,14)*.5)),.6)
S['tinte']=(rev(cloche(2100,.4,11),.4,.12),.5)
S['cristal']=(rev(mix(*[(i*.055,cloche(fr,.9,5,((1,1),(2.01,.4),(3.0,.2)))*.7) for i,fr in enumerate((1046,1318,1568,2093,2637))]),1.6,.35,9000),.7)
S['piece']=(rev(mix((0,cloche(1568,.16,20,((1,1),(2,.3)))),(.045,cloche(2349,.28,14,((1,1),(2,.3))))),.4,.12),.45)
S['pas']=(mix((0,f(bruit(.09),150,1500)*env(.09,.004,36)),(.03,f(bruit(.08),1500,6000)*env(.08,.01,40)*.35)),.45)
S['saut']=(f(bruit(.2),500,3000)*np.sin(np.pi*t(.2)/.2)**2,.35)
def voix(d,f0,f1,k=8,fm=((700,1),(1150,.6),(2500,.25))):
    x=t(d);fr=f1+(f0-f1)*np.exp(-5*x/d);ph=np.cumsum(fr*(1+.02*np.sin(2*np.pi*24*x)))/SR;s=2*(ph%1)-1+.25*bruit(d);return sum(a*f(s,c*.85,c*1.15) for c,a in fm)*env(d,.012,k)
S['aie']=(voix(.32,260,170,9),.6)
S['bois']=(rev(mix((0,cloche(240,.18,24,((1,1),(1.6,.7),(2.9,.4)))),(0,f(bruit(.1),300,2500)*env(.1,.001,34))),.35,.12),.6)
S['casse']=(rev(mix(*[(R.uniform(0,.22),cloche(R.uniform(180,620),.2,22,((1,1),(1.7,.6),(3.3,.4)))+f(bruit(.2),500,5000)*env(.2,.001,28)) for _ in range(8)]),.6,.2),.8)
S['meche']=(f(bruit(.9),2500,9000)*(np.minimum(1,t(.9)/.04))*(.6+.4*R.random(int(.9*SR)))*np.exp(-1.2*t(.9)),.35)
S['rempart']=(rev(mix((0,f(bruit(.9),60,700)*np.sin(np.pi*t(.9)/.9)**.6*1.6),(.1,sw(.6,60,95)*env(.6,.05,4))),.6,.2,1500),.8)
S['non']=(mix((0,sat(np.sin(2*np.pi*185*t(.1)),3)*env(.1,.004,14)),(.11,sat(np.sin(2*np.pi*139*t(.16)),3)*env(.16,.004,12))),.35)
def corne():
    x=t(3.4);e=np.minimum(1,x/.35)*np.minimum(1,(3.4-x)/.9);v=1+.004*np.sin(2*np.pi*4.2*x);s=sum(np.sin(2*np.pi*73.4*k*np.cumsum(v)/SR+k)*a for k,a in((1,1),(2,.85),(3,.7),(4,.45),(5,.3),(6,.2),(8,.1)));s+=.5*sum(np.sin(2*np.pi*55*k*x)*a for k,a in((1,1),(2,.7),(3,.5)));return rev(sat(s*e,.7),3,.5,1800)
S['corne']=(corne(),.85)
S['sort']=(rev(mix((0,sw(.45,320,900,1)*env(.45,.06,6)*(1+.5*np.sin(2*np.pi*31*t(.45)))),(0,f(bruit(.4),900,5000)*env(.4,.05,8)*.5)),1,.35),.6)
S['rugit']=(rev(sat(voix(1.8,130,58,1.6,((320,1.2),(700,1),(1300,.5)))*4+f(bruit(1.8),60,300)*env(1.8,.1,1.6)*1.5,1.5),2.2,.45,2500),.95)
S['pierre']=(rev(mix((0,f(bruit(.22),120,1300)*env(.22,.001,18)*1.6),(0,sw(.2,130,60)*env(.2,.001,16))),.7,.25,2500),.75)
S['projecteur']=(rev(mix((0,sat(sw(.5,60,220,.5)*env(.5,.1,2)*1.2,2)),(.25,sum(np.sin(2*np.pi*fr*t(1.6))*a for fr,a in((293.7,1),(440,.8),(587.3,.7),(880,.4)))*env(1.6,.02,2.4)*.7),(.25,f(bruit(.7),2000,10000)*env(.7,.01,7)*.5)),2,.4,7000),.8)
S['aube']=(rev(mix(*[(i*.16,cloche(fr,1.8,2.4,((1,1),(2,.35),(3,.15)))) for i,fr in enumerate((587.3,740,880,1174.7))]),2.4,.4,7000),.7)
S['eteint']=(rev(mix((0,f(bruit(1.6),400,4000)*env(1.6,.02,3)),(0,sw(2.2,220,48,1.2)*env(2.2,.02,1.6)*1.3)),2.5,.5,2500),.85)
S['prend']=(rev(mix(*[(i*.06,cloche(fr,.6,7,((1,1),(2,.4)))) for i,fr in enumerate((587.3,880,1174.7))]),1,.3),.6)
S['foudre']=(rev(sat(mix((0,f(bruit(.25),1500,12000)*env(.25,.001,14)*2),(.03,f(bruit(1.6),None,600)*env(1.6,.01,2.6)*3)),2),2.4,.4,2500),.9)
def mer():
    d=12;x=t(d);v=sum(f(bruit(d),lo,hi)*(.35+.65*np.sin(np.pi*(x/p+o))**4)*a for lo,hi,p,o,a in((150,900,6,0,1.4),(600,3500,4,.35,.7),(2000,8000,6,.12,.4)));n=int(1.5*SR);h=v[-n:].copy();v=v[:-n];r=np.linspace(0,1,n);v[:n]=v[:n]*r+h*(1-r);return v
S['mer']=(mer(),.6)
for n,(x,g) in S.items(): ecrire(n,x,g)
print(len(S),'sons')
