"""Bruitages de la Bagarre Funèbre, synthétisés -> ../audio/sons_h.mp3 + ../js/sons_h.js"""
exec(open('bruitages.py').read().split("\nS['pose']")[0]); T=T.replace('sons.wav','sons_h.wav'); R=np.random.default_rng(11)
def salle(x,d=.9,k=5,m=.35): # réverbération de crypte
    n=int(d*SR); h=R.normal(0,1,n)*np.exp(-np.arange(n)/SR*k); h=f(h,180,4200); h/=np.sqrt((h**2).sum()); L=len(x)+n; y=np.fft.irfft(np.fft.rfft(x,L)*np.fft.rfft(h,L),L); y[:len(x)]+=x*(1/m-1)*.6; return y*np.minimum(1,(L-np.arange(L))/(.05*SR))
def cloche(fr,d,k=1.6): u=t(d); return sum(g*np.sin(2*np.pi*fr*r_*u+i)*np.exp(-u*k*q) for i,(r_,g,q) in enumerate(((.5,.55,.6),(1,.9,1),(1.19,.55,1.3),(1.5,.35,1.7),(2,.5,2),(2.51,.3,2.8),(3.01,.22,3.6),(4.1,.14,5))))*np.minimum(1,u/.004)
def grogne(d,a,b,r_=27,g=1): u=t(d); x=voix(d,[a,(a+b)/2*1.15,b],[(260,2),(620,1.3),(1500,.5)],br_=.55,vib=3); return np.tanh(x*2.4*g*(1+.7*np.sign(np.sin(2*np.pi*(r_+4*np.sin(5*u))*u))*.6))
def souffle(d,forms,hi=5200): x=sum(g*sosfilt(butter(1,[q*.8,q*1.25],'band',fs=SR,output='sos'),br(d)) for q,g in forms); return x*np.sin(np.pi*t(d)/d)**.8
box=lambda x,d=.7: fm(d,x,3.01,.5,9)*np.exp(-t(d)*5)*.5
clac=lambda x=900: env(f(br(.03),x,x*5),k=80)+.6*env(gl(.03,x*1.3,x),k=70)[:int(.03*SR)]
S={}
S['pose']=add((0,bump(.35,130,38,10)),(.02,.5*env(f(br(.22),200,2600),.01,14)),(.06,.22*env(fm(.5,220,1.5,2),k=9)))
S['coup']=add((0,.9*bump(.16,200,60,20)),(0,.5*env(f(br(.09),300,3500),k=42)),(.01,.3*env(f(br(.05),1500,6000),k=70)))
S['coup2']=add((0,.9*bump(.2,150,48,18)),(0,.7*env(f(br(.12),200,2200),k=34)))
S['goule']=grogne(.42,260,190,41); S['grogne']=salle(grogne(.8,88,62,24),.5,7,.25); S['hurle']=salle(voix(1.5,[210,300,430,470,455,440,330,240],[(480,2),(900,1.2),(1700,.3)],vib=5,br_=.12)*2,1.0,4,.45)
S['tranche']=add((0,.6*env(f(br(.16),900,6500),.02,18)),(.07,.8*env(f(br(.12),200,1600),k=26)),(.07,.5*bump(.14,220,70,24)))
S['corbeau']=add(*[(o,np.tanh(voix(d,[620,700,560],[(1150,2),(1900,1.5),(3100,.7)],br_=.6,vib=60)*3.4)*.8) for o,d in ((0,.2),(.27,.26))])
S['pattes']=add(*[(i*.035+R.uniform(0,.015),R.uniform(.4,1)*clac(1400+R.uniform(0,900))) for i in range(13)])
S['cri']=salle(add((0,np.tanh(voix(1.15,[640,980,1260,1310,1240,1100,760],[(1100,2),(2300,1.6),(3500,1)],br_=.35,vib=9)*2.6)*.8),(.02,.35*voix(1.1,[655,1010,1330,1370,1290,1130,800],[(1500,1.6),(2900,1)],br_=.5,vib=13))),.9,5,.4)
S['boitier']=salle(add(*[(i*.16,box(x)) for i,x in enumerate((1319,1760,1319,1175,1047,988))]),.7,5,.35)
S['danse']=S['boitier']
S['oeil']=add((0,.7*env(f(br(.12),300,2400),.02,20)),(.04,.6*env(gl(.12,300,900,1.4),.01,16)),(.12,.5*env(gl(.07,700,300),k=26)))
S['grince']=(lambda d:f(np.tanh(3*(((np.cumsum(np.interp(t(d),[0,.2,.45,.7,d],[190,330,270,420,250])*(1+.05*np.sin(2*np.pi*31*t(d))))/SR)%1)*2-1))*(np.sin(2*np.pi*np.cumsum(np.interp(t(d),[0,.4,d],[19,37,16]))/SR)>-.2),350,3200)*np.sin(np.pi*t(d)/d)**.5*.6)(.95)
S['faux']=add((0,.7*f(br(.32),700,5200)*np.sin(np.pi*t(.32)/.32)**2),(.16,.32*env(fm(.8,2350,1.41,1.6),k=6)),(.2,.5*env(f(br(.1),300,2000),k=30)))
S['follet']=add((0,.6*env(f(br(.35),250,2400),.02,9)),(0,.3*env(gl(.35,900,300,.6),.02,8)),(.02,.25*env(fm(.35,640,1.5,1),k=10)))
S['toile']=add((0,.6*env(f(br(.18),1500,7000)*np.linspace(.2,1,int(.18*SR)),.03,10)),(.1,.6*env(f(br(.1),250,1600),k=30)))
S['ciseaux']=add(*[(o,add((0,.6*env(f(br(.05),3000,11000),.008,40)),(.05,.6*env(fm(.14,3100,1.41,1.4),k=26)))) for o in (0,.13)])
S['os']=add(*[(o,g*(clac(1000+R.uniform(0,900))+0)) for o,g in ((0,1),(.05,.7),(.09,.9),(.16,.6),(.21,.8),(.30,.5),(.42,.4))],*[(o,.4*env(fm(.09,R.uniform(700,1300),1.7,1),k=40)) for o in (0,.09,.21)])
S['peur']=souffle(.42,((900,2),(1900,1.5),(3200,1)))*np.linspace(.4,1.3,int(.42*SR))
S['gobe']=add((0,.7*grogne(.25,120,80,30)),(.2,.9*env(gl(.2,320,90,.6),.02,8)),(.33,.8*env(gl(.16,240,70,.6),.01,12)),(.3,.4*env(f(br(.2),200,900),.02,10)))
S['rot']=np.tanh(voix(.75,[95,120,82,70],[(330,2),(700,1.3),(1300,.4)],br_=.5,vib=34)*3.2)
S['mains']=add((0,.9*env(f(br(1.2),30,240),.15,1.8)),(0,.5*bump(.7,70,32,4)),*[(R.uniform(0,.9),.5*env(f(br(.12),300,2600),k=26)) for _ in range(12)],(.15,.5*souffle(.8,((500,2),(1300,1.4)))))
S['glas']=salle(add((0,.9*cloche(196,2.6,1.3)),(0,.4*env(f(br(.04),800,5000),k=70)),(0,.5*bump(.4,110,60,6))),1.0,4,.3)
S['minuit']=salle(add(*[(o,.8*cloche(147,2.0,1.6)) for o in (0,1.0,2.0)],(0,.35*f(br(3.6),200,900)*np.sin(np.pi*t(3.6)/3.6))),.8,4,.3)
S['orgue']=salle(np.sum([np.pad(sum(g*np.sin(2*np.pi*x*r_*t(1.1)+r_) for r_,g in ((1,1),(2,.6),(3,.35),(4,.3),(6,.14),(8,.1))),0) for x in (98,147,196,233,277)],0)*np.minimum(1,t(1.1)/.02)*np.minimum(1,(1.1-t(1.1))/.08)*.14,1.0,4,.35)
S['pelle']=add((0,.8*env(f(br(.22),900,5200),.02,16)),(.05,.3*env(fm(.3,1250,1.41,1),k=16)),(.32,.9*bump(.3,120,45,10)),(.32,.8*env(f(br(.4),200,2200),.01,10)))
S['stele']=add((0,1.1*bump(.6,120,30,6)),(0,.8*env(f(br(.3),200,2600),k=13)),*[(.05+R.uniform(0,.35),.4*env(f(br(.06),700,4200),k=44)) for _ in range(9)])
S['mort']=salle(souffle(.55,((420,2.2),(850,1.6),(2100,.5)))*np.linspace(1.2,.3,int(.55*SR)),.5,7,.4)
S['fantome']=salle(voix(1.0,[300,410,520,480,330],[(520,1.8),(980,1.1)],br_=.7,vib=5)*1.6,.9,4,.55)
S['rire']=salle(add(*[(i*.17,np.tanh(voix(.14,[210-i*9,160-i*8],[(650,1.9),(1150,1.2),(2400,.4)],br_=.35,vib=20)*2.6)) for i in range(6)]),.8,5,.35)
S['tonnerre']=add((.25,1.0*env(f(br(2.4),None,420),.12,1.6)*(1+.5*np.sin(2*np.pi*5*t(2.4)))),(.2,.7*bump(1.2,70,26,3)))
S['clic']=add((0,.7*clac(700)),(0,.4*bump(.06,240,120,40))); S['refus']=add((0,.6*env(gl(.18,130,95,1,'q'),k=10)),(0,.4*clac(500)))
S['bonus']=salle(add(*[(i*.09,box(x)) for i,x in enumerate((880,1047,1319,1661))]),.6,6,.35); S['bip']=add((0,.8*bump(.16,75,42,16)),(.17,.6*bump(.16,68,38,18)))
S['gong']=salle(cloche(131,2.2,1.5),.8,5,.3); S['couronne']=salle(add((0,.9*cloche(147,1.8,1.6)),(0,.8*bump(.7,90,30,5)),*[(.1+i*.12,box(x)*.7) for i,x in enumerate((1175,1109,880,698))]),.7,5,.3)
S['charge']=grogne(.5,70,130,30); S['toupie']=S['faux']
out=[np.zeros(int(.1*SR))]; pos={}; p=.1; vu={}
for k,x in S.items():
    if id(x) in vu: pos[k]=pos[vu[id(x)]]; continue
    vu[id(x)]=k; x=x/max(1e-6,np.abs(x).max())*{'clic':.35,'bip':.8,'gong':.7,'glas':.95,'couronne':.9,'minuit':.85,'peur':.5,'pattes':.6,'tonnerre':.85}.get(k,.75); d=len(x)/SR; pos[k]=[round(p,4),round(d,4)]; g=np.zeros(int(.12*SR)); out+=[x,g]; p+=d+len(g)/SR
y=np.concatenate(out); assert np.isfinite(y).all(); wavfile.write(T,SR,(y*32000).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',T,'-ac','1','-b:a','80k','../audio/sons_h.mp3'],check=True)
open('../js/sons_h.js','w').write('export const SONSH='+json.dumps(pos,separators=(',',':'))+';\n'); print(len(S),'sons',round(p,1),'s')
