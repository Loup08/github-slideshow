"""Bruitages synthétisés -> ../audio/sons.mp3 + ../js/sons.js (positions)"""
import numpy as np, subprocess, json; from scipy.signal import butter, sosfilt; from scipy.io import wavfile
SR=44100; R=np.random.default_rng(5); T='/tmp/claude-0/s/864889581358/scratchpad/sons.wav'
t=lambda d: np.arange(int(d*SR))/SR
def env(x,a=.003,k=8): u=np.arange(len(x))/SR; return x*np.minimum(1,u/a)*np.exp(-u*k)*np.minimum(1,(len(x)-np.arange(len(x)))/(.008*SR))
def f(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    return x
br=lambda d: R.uniform(-1,1,int(d*SR))
def gl(d,a,b,k=1,w='s'):
    u=t(d)/d; ph=2*np.pi*np.cumsum(a+(b-a)*u**k)/SR
    return {'s':np.sin(ph),'t':2/np.pi*np.arcsin(np.sin(ph)),'q':np.tanh(3*np.sin(ph)),'z':((ph/np.pi)%2-1)}[w]
def add(*xs):
    n=max(int(o*SR)+len(x) for o,x in xs); y=np.zeros(n)
    for o,x in xs: i=int(o*SR); y[i:i+len(x)]+=x
    return y
def fm(d,fr,ra,ix,k=6): u=t(d); return np.sin(2*np.pi*fr*u+ix*np.exp(-u*k)*np.sin(2*np.pi*fr*ra*u))
def voix(d,fs,form,k=0,br_=0.05,vib=6):
    u=t(d); f0=np.interp(u/d,np.linspace(0,1,len(fs)),fs)*(1+.012*np.sin(2*np.pi*vib*u)); s=((np.cumsum(f0)/SR)%1)*2-1+br(d)[:len(u)]*br_; y=np.zeros(len(u))
    for q,(fo,g) in enumerate(form): y+=g*sosfilt(butter(1,[fo*.86,fo*1.16],'band',fs=SR,output='sos'),s)
    return y*np.minimum(1,u/.02)*np.minimum(1,(d-u)/.06)
bump=lambda d=.25,a=150,b=45,k=14: env(gl(d,a,b,.4),k=k)
S={}
S['pose']=add((0,bump(.3,190,55,12)),(0,.4*env(f(br(.12),800,5000),k=40)),(.07,.25*env(fm(.25,520,2,1.5),k=16)))
S['coup']=add((0,.9*bump(.16,240,70,22)),(0,.6*env(f(br(.08),500,6000),k=55)))
S['coup2']=add((0,.8*bump(.2,170,60,20)),(0,.7*env(f(br(.1),250,2600),k=40)))
S['epee']=add((0,.6*env(f(br(.12),2500,9000),k=30)),(0,.35*env(fm(.35,1900,1.41,2),k=14)),(.0,.4*bump(.12,200,80,25)))
S['pain']=add((0,.8*env(f(br(.09),900,4000),k=45)),(.012,.6*env(f(br(.06),1500,7000),k=60)),(0,.5*bump(.1,320,140,30)))
S['casse']=add((0,bump(.5,120,35,7)),*[(R.uniform(0,.3),.5*env(f(br(.12),300+R.uniform(0,1500),7000),k=30)) for _ in range(9)])
S['boum']=add((0,1.1*bump(.8,130,30,5)),(0,.8*env(f(br(.7),None,1400),k=7)),(0,.4*env(f(br(.15),1500,8000),k=28)))
S['gros']=add((0,1.2*bump(1.3,110,25,3)),(0,1.0*env(f(br(1.4),None,900),k=3.4)),*[(R.uniform(.05,.8),.35*env(f(br(.2),400,5000),k=18)) for _ in range(12)])
S['tir']=add((0,.5*env(gl(.12,700,240,.5),k=25)),(0,.35*env(f(br(.1),900,5000),k=35)))
S['bouchon']=add((0,.9*env(gl(.09,380,900,.6),k=28)),(0,.3*env(f(br(.05),1500,8000),k=60)))
S['laine']=env(f(br(.2),300,1800)*np.linspace(.2,1,int(.2*SR)),.05,8)*.7
S['ventouse']=add((0,.7*env(gl(.16,240,700,1.5),.02,8)),(.15,.9*env(gl(.1,900,250,.4),k=25)))
S['plop']=env(gl(.13,260,820,1.4),.008,14)
S['splat']=add((0,.8*env(f(br(.22),200,1700),k=18)),(0,.5*bump(.15,300,90,22)),(.05,.4*env(gl(.1,500,200),k=25)))
S['vent']=(lambda n:f(br(n),250,1500)*np.sin(np.pi*t(n)/n)**1.5*(1+.4*np.sin(2*np.pi*3*t(n))))(2.2)*1.1
S['feu']=(lambda n:f(br(n),150,2600)*np.sin(np.pi*np.minimum(1,t(n)/n))**.6*(.7+.3*np.sign(np.sin(2*np.pi*23*t(n)))))(.7)
S['eclair']=add((0,.7*env(f(np.sign(np.sin(2*np.pi*np.cumsum(R.uniform(60,2200,int(.35*SR)))/SR))*br(.35),500),k=9)),(0,.5*env(gl(.3,2400,300,.4,'z'),k=12)))
S['coq']=voix(1.0,[520,560,500,820,860,840,790,620],[(700,1.4),(1300,1.1),(2600,.6)],vib=9)*2.4
S['taureau']=voix(.8,[95,120,125,110,85],[(350,2),(720,1),(1900,.3)],br_=.25)*2.6
S['rat']=add(*[(i*.09,.5*env(gl(.07,2300+R.uniform(-300,500),3100,.5,'t'),k=20)) for i in range(4)])
S['pigeon']=voix(.7,[330,390,360,410,370,340],[(420,2),(800,.6)],vib=22,br_=.1)*2
S['grenouille']=add(*[(o,voix(.17,[150,190,170],[(500,2),(1100,1.3),(2300,.4)],vib=30)*2) for o in (0,.2)])
S['langue']=add((0,.5*env(gl(.08,300,1200,1.2),k=14)),(.07,.6*env(f(br(.05),700,4000),k=50)))
S['moteur']=(lambda d:f(np.tanh(2.5*(((np.cumsum(np.interp(t(d),[0,.3,.6,d],[60,95,150,210]))/SR)%1)*2-1)),70,1500)*np.minimum(1,(d-t(d))/.1)*.6)(.9)
S['accordeon']=add(*[(0,.28*env(f(gl(.55,x*s,x*s,1,'z'),200,4500),.03,3.2)) for x in (440,523.3,659.3) for s in (1,1.006)])
S['boule']=add((0,.8*env(fm(.4,1150,2.76,1.2),k=14)),(0,.6*bump(.14,260,90,24)))
S['roule']=f(br(.7),80,500)*np.sin(np.pi*t(.7)/.7)*(1+.6*np.sin(2*np.pi*14*t(.7)))*1.4
S['harpon']=add((0,.7*env(f(br(.18),1200,7000),k=20)),(0,.4*env(gl(.25,900,180,.5,'t'),k=12)))
S['bulle']=add(*[(i*.06+R.uniform(0,.03),.5*env(gl(.07,300+R.uniform(0,500),900+R.uniform(0,500),1.3),.01,14)) for i in range(6)])
S['abeille']=(lambda d:f(gl(d,205,235,1,'z')*(1+.5*np.sin(2*np.pi*17*t(d)))+gl(d,223,207,1,'z'),180,3000)*np.sin(np.pi*t(d)/d)*.35)(.9)
S['soin']=add(*[(i*.07,.4*env(fm(.45,x,3,.7),k=8)) for i,x in enumerate((659,784,988,1319))])
S['magie']=add(*[(i*.045,.33*env(fm(.35,x,2.01,1.2),k=10)) for i,x in enumerate((784,988,1175,1480,1760,2349))])
S['controle']=add((0,.5*gl(.7,300,620,1)*np.sin(np.pi*t(.7)/.7)*(1+.6*np.sin(2*np.pi*11*t(.7)))),(.0,.3*gl(.7,452,930,1)*np.sin(np.pi*t(.7)/.7)))
S['fantome']=voix(1.0,[420,520,610,540,400],[(500,1.6),(900,1)],br_=.3,vib=5)*1.5
S['mur']=add((0,.6*env(fm(.4,880,1.5,.8),k=10)),(0,.5*env(gl(.12,200,500),k=20)))
S['enclume']=add((0,.7*env(fm(.9,620,1.47,3),k=5)),(0,.9*bump(.3,140,50,10)),(0,.4*env(f(br(.06),2000),k=60)))
S['flash']=add((0,.7*env(f(br(.05),2000),k=60)),(.04,.35*gl(.35,1200,5200,1)*np.exp(-t(.35)*7)))
S['rayon']=(lambda d:.4*gl(d,520,760,1,'t')*np.sin(np.pi*t(d)/d)*(1+.4*np.sin(2*np.pi*28*t(d))))(.35)
S['gel']=add((0,.6*env(f(br(.5),3000),k=8)),*[(R.uniform(0,.35),.3*env(fm(.4,R.uniform(1800,4200),2.7,1),k=14)) for _ in range(10)])
S['sirop']=add((0,.5*env(gl(.1,400,880,1.2),k=14)),(.08,.5*env(gl(.14,600,1250,1.2),k=12)))
S['voleur']=add((0,.45*env(fm(.2,1568,2,1),k=14)),(.07,.45*env(fm(.35,2093,2,1),k=11)))
S['bonus']=add(*[(i*.08,.45*env(fm(.5,x,2,1.2),k=7)) for i,x in enumerate((523,659,784,1047))])
S['fusee']=add((0,.35*gl(.45,700,2600,1.2)*np.minimum(1,t(.45)/.05)*np.exp(-t(.45)*1.5)),(.45,bump(.6,150,40,7)),(.45,.7*env(f(br(.6),300,5000),k=8)),*[(.55+R.uniform(0,.4),.2*env(f(br(.04),2500),k=60)) for _ in range(14)])
S['sifflet']=add(*[(o,.4*(gl(d,2350,2380,1)+.5*gl(d,2500,2520,1))*(1+.5*np.sin(2*np.pi*38*t(d)))*np.minimum(1,(d-t(d))/.03)) for o,d in ((0,.13),(.18,.45))])
S['cafe']=add((0,.5*env(f(br(.5),1500,6000),.1,5)),*[(.1+i*.09,.35*env(gl(.09,500+i*90,800+i*110,1.2),.01,12)) for i in range(4)])
S['danse']=add(*[(i*.13,.5*env(gl(.12,x,x,1,'q'),k=14)*.5) for i,x in enumerate((392,494,587,784,587,784))])
S['mort']=add((0,.6*env(gl(.28,420,90,.6,'t'),k=9)),(.05,.4*env(f(br(.2),200,1500),k=16)))
S['couronne']=add(*[(i*.1,.35*env(f(gl(.6,x,x,1,'z'),200,4000),.01,5)) for i,x in enumerate((392,523,659,784))],*[(.4,.35*env(f(gl(1.0,x,x,1,'z'),200,4000),.01,3)) for x in (523,659,784,1047)])
S['clic']=add((0,.5*env(gl(.05,700,1100),k=40)),(0,.2*env(f(br(.02),3000),k=90)))
S['carte']=.6*env(f(br(.09),1200,7000)*np.linspace(.3,1,int(.09*SR)),.02,18)
S['refus']=add((0,.45*env(gl(.12,220,200,1,'q'),k=12)),(.13,.45*env(gl(.16,170,150,1,'q'),k=10)))
S['bip']=.5*env(fm(.25,880,1,.4),k=12); S['gong']=add((0,.7*env(fm(1.8,196,1.41,4,2),k=2.4)),(0,.4*env(fm(1.8,392,2.76,2,3),k=3)))
S['toupie']=(lambda d:f(br(d),300,3000)*np.sin(np.pi*t(d)/d)*(1+.8*np.sin(2*np.pi*10*t(d)))*.9)(.55)
S['saut']=env(gl(.22,240,760,1.1,'t'),.02,8)*.7
S['encre']=add((0,.6*env(f(br(.16),400,3000),k=20)),(.03,.5*env(gl(.12,700,260),k=20)))
S['rire']=add(*[(i*.13,voix(.1,[330-i*14,290-i*12],[(750,1.8),(1250,1.2),(2600,.5)])*1.8) for i in range(6)])
S['pleurs']=add(*[(i*.27,voix(.24,[520-i*30,430-i*25],[(420,1.6),(2100,.7)],br_=.2)*1.8) for i in range(4)])
S['colere']=voix(.7,[150,190,210,180,120],[(600,1.8),(1100,1.3),(2500,.7)],br_=.5,vib=26)*2.2
S['applau']=np.sum([np.pad(env(f(br(.05),900,5000),k=60),(int(o*SR),int((1.7-o)*SR)))[:int(1.7*SR)]*R.uniform(.2,.6) for o in np.sort(R.uniform(0,1.5,130))],0)
S['ballon']=add((0,.9*bump(.18,190,75,20)),(0,.5*env(f(br(.06),600,3500),k=55)),(.0,.25*env(fm(.2,300,1.5,1),k=20)))
S['poule']=add(*[(o,voix(d,v,[(900,1.6),(1700,1.1),(2900,.5)],vib=30,br_=.12)*1.9) for o,d,v in ((0,.09,[520,600]),(.14,.09,[540,610]),(.28,.09,[530,600]),(.42,.32,[600,860,900,700]))])
S['chant']=add((0,voix(1.0,[523,659,784,659,880,784],[(650,1.6),(1100,1.2),(2700,.5)],vib=6,br_=.08)*1.7),(.04,voix(.95,[392,523,587,523,659,587],[(600,1.4),(1000,1),(2500,.4)],vib=5,br_=.08)*.9))
S['contreut']=add((0,voix(1.2,[700,1046,1046,1052,1046,1046],[(1050,2),(2100,1.1),(3200,.6)],vib=6.5,br_=.05)*2),(.18,.18*env(fm(.9,2093,1.5,.5),k=4)))
S['aboie']=add(*[(o,voix(.13,[420,560,330],[(700,2),(1300,1.4),(2700,.5)],br_=.35,vib=0)*2.3) for o in (0,.2)])
S['aspi']=(lambda d:(f(br(d),500,4200)*.7+f(gl(d,175,240,1,'z'),150,2500)*.35)*np.sin(np.pi*t(d)/d)**.6)(.75)
S['avion']=(lambda d:f(np.tanh(2*(((np.cumsum(np.interp(t(d),[0,.5,d],[88,118,74]))/SR)%1)*2-1)),60,1700)*np.sin(np.pi*t(d)/d)*(.75+.25*np.sin(2*np.pi*27*t(d)))*.75)(1.25)
S['baffe']=add((0,1.0*env(f(br(.12),700,6500),k=38)),(0,.8*bump(.2,260,80,18)),(.03,.5*env(gl(.35,300,900,1.2),.01,9)))
S['pince']=add(*[(i*.09,.28*env(gl(.08,520+i*45,520+i*45,1,'q'),k=10)) for i in range(7)],(.66,.5*env(gl(.3,900,1500,1,'t'),.01,8)))
S['klaxon']=add(*[(o,.26*(gl(d,392,392,1,'q')+gl(d,494,494,1,'q'))*np.minimum(1,t(d)/.01)*np.minimum(1,(d-t(d))/.03)) for o,d in ((0,.16),(.24,.5))],(.0,f(br(.75),80,500)*.5))
S['boing']=(lambda d:gl(d,150,420,1.4,'t')*(1+.6*np.sin(2*np.pi*(24-14*t(d)/d)*t(d)))*np.exp(-t(d)*4)*.8)(.7)
S['glisse']=add((0,.45*gl(.45,500,1900,1.3)*np.sin(np.pi*t(.45)/.45)**.5),(.45,.8*bump(.25,160,50,14)),(.45,.5*env(f(br(.12),300,3000),k=30)))
S['tonnerre']=add((0,.9*env(f(br(.12),1200,9000),k=30)),(.03,1.1*env(f(br(1.5),None,600),.01,2.6)*(1+.5*np.sin(2*np.pi*9*t(1.5)))),(.02,.9*bump(.9,95,28,4)))
S['vague']=(lambda d:f(br(d),200,3600)*np.sin(np.pi*(t(d)/d)**.6)**1.4*(.8+.2*np.sin(2*np.pi*.9*t(d)))*1.1)(2.2)
S['alerte']=add(*[(i*.2,.3*env(gl(.17,x,x,1,'q'),.005,5)) for i,x in enumerate((740,988,740,988))])
S['guitare']=add(*[(o,.34*np.tanh(5*np.sum([gl(d,x*r_,x*r_,1,'z') for r_ in (1,1.498,2)],0)*np.exp(-t(d)*k))*np.minimum(1,(d-t(d))/.05)) for o,d,x,k in ((0,.18,110,3),(.2,.18,131,3),(.4,.2,147,3),(.62,.9,165,1.6))]); S['guitare']=f(S['guitare'],90,4200)
S['silence']=add((0,.55*env(f(br(.9),2500,9500),.08,2.6)),(0,.55*env(fm(1.5,131,1.41,3,2),k=2.6)),(.0,.4*bump(.4,120,45,7)))
S['tchin']=add(*[(o,.4*env(fm(.8,x,2.76,1.4),k=7)) for o,x in ((0,2093),(.05,2637),(.32,2349),(.37,3136))],*[(.6+i*.09,.35*env(gl(.09,400+i*110,800+i*120,1.2),.01,12)) for i in range(5)])
S['coffre']=add(*[(i*.07,.3*env(fm(.4,x,2,1.4),k=8)) for i,x in enumerate((523,587,659,698,784,880,988,1047))],(.6,.5*env(fm(1.0,1568,2,1.5),k=4)),(.6,.4*env(fm(1.0,2093,2,1.5),k=4)))
S['piece']=add((0,.4*env(fm(.3,1976,2,1),k=14)),(.06,.4*env(fm(.4,2637,2,1),k=10)))
S['chauve']=add(*[(o,.4*env(gl(.09,x,x*.7,1,'s'),k=18)) for o,x in ((0,3900),(.08,4600),(.17,4100),(.25,5000))],*[(i*.09,.35*env(f(br(.06),200,1500),.01,30)) for i in range(4)])
S['averse']=add((0,.35*env(f(br(.5),1800,8000),.05,5)),*[(R.uniform(0,.4),.3*env(gl(.05,1200+R.uniform(0,900),2300,1),k=40)) for _ in range(9)])
S['cigogne']=add(*[(i*.055,.5*env(f(br(.03),900,4200),k=70)) for i in range(9)],*[(i*.055,.3*env(gl(.03,900,600),k=60)) for i in range(9)])
S['hibou']=add((0,.5*env(gl(.22,390,360,1,'t'),.03,6)),(.30,.6*env(gl(.5,410,340,1,'t'),.05,4)))
S['ovni']=(lambda d:.5*np.sin(2*np.pi*np.cumsum(520+160*np.sin(2*np.pi*7*t(d))+300*t(d)/d)/SR)*np.sin(np.pi*t(d)/d)**.6)(1.1)
S['champagne']=add((0,.9*env(f(br(.05),400,5000),k=50)),(0,.7*bump(.12,420,120,24)),(.03,.3*env(f(br(.4),4000,None),.02,7)))
S['potion']=add((0,.6*env(f(br(.14),2500,9500),k=24)),(.0,.35*env(fm(.4,2400,1.7,2),k=12)),*[(.06+i*.05,.35*env(gl(.09,300+i*90,700+i*90),k=16)) for i in range(5)])
S['livre']=add((0,.7*bump(.14,300,90,22)),(0,.4*env(f(br(.16),700,4200),.01,18)))
out=[np.zeros(int(.1*SR))]; pos={}; p=.1
for k,x in S.items():
    x=x/max(1e-6,np.abs(x).max())*{'clic':.4,'carte':.4,'gros':.98,'boum':.9,'abeille':.5,'moteur':.55,'vent':.7}.get(k,.75); d=len(x)/SR; pos[k]=[round(p,4),round(d,4)]; g=np.zeros(int(.12*SR)); out+=[x,g]; p+=d+len(g)/SR
wavfile.write(T,SR,(np.concatenate(out)*32000).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',T,'-ac','1','-b:a','80k','../audio/sons.mp3'],check=True)
open('../js/sons.js','w').write('export const SONS='+json.dumps(pos,separators=(',',':'))+';\n'); print(len(S),'sons',round(p,1),'s',np.isfinite(np.concatenate(out)).all())
