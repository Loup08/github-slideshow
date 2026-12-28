# Musiques originales : écrites en MIDI ici, jouées par FluidSynth (banque FluidR3 GM), encodées en OGG.
import mido,subprocess,os,sys,random
OUT=sys.argv[1];T='/tmp/phare_midi';os.makedirs(T,exist_ok=True);os.makedirs(OUT,exist_ok=True)
N={n:i for i,n in enumerate('C C# D D# E F F# G G# A A# B'.split())};N.update(Bb=10,Eb=3,Ab=8)
def nt(s):
    o=int(s[-1]);return N[s[:-1]]+12*(o+1)
ACC=dict(Dm='D F A',Gm='G Bb D',A='A C# E',Bb='Bb D F',C='C E G',F='F A C',Am='A C E',D='D F# A',G='G B D',Bm='B D F#',Em='E G B',Edim='E G Bb')
class M:
    def __init__(s,bpm): s.e=[];s.bpm=bpm;s.prog={}
    def inst(s,c,p,vol=100,pan=64,rev=60): s.prog[c]=(p,vol,pan,rev)
    def n(s,c,t,d,p,v=80):
        if isinstance(p,str): p=nt(p)
        v=max(1,min(127,int(v+random.randint(-5,5))));t=max(0,t+random.uniform(-.008,.008));s.e+=[(t,1,c,p,v),(t+d*.97,0,c,p,0)]
    def rendre(s,nom,duree,boucle=True,gain=.7):
        mf=mido.MidiFile(ticks_per_beat=480);tr=mido.MidiTrack();mf.tracks.append(tr);tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        for c,(p,v,pa,r) in s.prog.items():
            if c!=9: tr.append(mido.Message('program_change',channel=c,program=p))
            for k,x in((7,v),(10,pa),(91,r)): tr.append(mido.Message('control_change',channel=c,control=k,value=x))
        l=0
        for t,on,c,p,v in sorted(s.e,key=lambda e:(e[0],e[1])):
            k=int(t*480);tr.append(mido.Message('note_on' if on else 'note_off',channel=c,note=p,velocity=v,time=max(0,k-l)));l=max(l,k)
        f=f'{T}/{nom}.mid';mf.save(f);w=f'{T}/{nom}.wav';subprocess.run(['fluidsynth','-ni','-g',str(gain),'-r','44100','-F',w,'/usr/share/sounds/sf2/FluidR3_GM.sf2',f],check=True,capture_output=True)
        sec=duree*60/s.bpm
        # Boucle propre : la queue de réverbération est repliée sur le début.
        fl=f"[0]atrim=0:{sec},asetpts=PTS-STARTPTS[a];[0]atrim={sec}:{sec+3},asetpts=PTS-STARTPTS,afade=t=out:d=3[b];[a][b]amix=inputs=2:duration=first:normalize=0,acompressor=threshold=-16dB:ratio=2.5:makeup=2,alimiter=limit=0.9" if boucle else f"[0]atrim=0:{sec+3},afade=t=out:st={sec+1}:d=2,alimiter=limit=0.9"
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-filter_complex',fl,'-ar','44100','-c:a','libvorbis','-q:a','2.2',f'{OUT}/m_{nom}.ogg'],check=True);print(nom,round(sec,1),'s',os.path.getsize(f'{OUT}/m_{nom}.ogg')//1024,'Ko')
def acc(nom,o): return [N[x]+12*(o+1) for x in ACC[nom].split()]
# Le thème : une complainte de marin en ré mineur (temps, durée, note)
TH=[(0,2,'A4'),(2,1,'D5'),(3,2,'F5'),(5,1,'E5'),(6,2,'D5'),(8,1,'C5'),(9,3,'A4'),(12,2,'Bb4'),(14,1,'D5'),(15,2,'G5'),(17,1,'F5'),(18,2,'E5'),(20,1,'C#5'),(21,3,'D5')]
TH2=[(0,2,'F5'),(2,1,'G5'),(3,2,'A5'),(5,1,'G5'),(6,2,'F5'),(8,1,'E5'),(9,3,'C5'),(12,2,'D5'),(14,1,'F5'),(15,2,'E5'),(17,1,'D5'),(18,2,'C#5'),(20,1,'E5'),(21,3,'D5')]
G1=['Dm','Dm','Bb','F','Gm','Gm','A','Dm'];G2=['F','F','Dm','Am','Bb','Gm','A','Dm']
def titre():
    m=M(88);m.inst(0,21,88,58);m.inst(1,48,82,64,90);m.inst(2,46,92,80,80);m.inst(3,43,90,50);m.inst(4,52,64,64,100);m.inst(5,73,78,76,90)
    for b in range(4):
        g=G1+G2
        for k in range(16) if b in(1,3) else range(0):pass
    t=0
    for bloc,(th,g,mel) in enumerate([(TH,G1,2),(TH,G1,0),(TH2,G2,5),(TH,G1,0)]):
        for k,c in enumerate(g):
            a=acc(c,3);x=t+k*3;m.n(3,x,2.8,a[0]-12,74)
            for q in range(6): m.n(2,x+q*.5,1.2,(a+[a[0]+12,a[1]+12,a[2]+12])[[0,2,3,4,3,2][q]],58)
            for p in a: m.n(1,x,3,p+12,46+bloc*4)
            if bloc>1:
                for p in a: m.n(4,x,3,p+12,52)
        for (x,d,p) in th: m.n(mel,t+x,d,nt(p)+(12 if mel==2 else 0),84 if mel!=2 else 78)
        t+=24
    m.rendre('titre',t)
def jour():
    m=M(116);m.inst(0,21,78,50);m.inst(1,45,92,72,60);m.inst(2,32,92,60,30);m.inst(3,24,80,84);m.inst(4,9,60,90,90);m.inst(5,48,60,64,90);m.inst(9,0,72)
    maj=['F','C','Dm','Bb','F','C','Gm','C'];maj2=['Bb','F','C','Dm','Bb','F','C','F']
    mel=[(0,1.5,'A4'),(1.5,.5,'C5'),(2,1,'F5'),(3,1,'E5'),(4,1.5,'G4'),(5.5,.5,'C5'),(6,2,'E5'),(8,1,'D5'),(9,1,'F5'),(10,1,'A5'),(11,1,'G5'),(12,3,'F5'),(15,1,'D5'),(16,1.5,'C5'),(17.5,.5,'A4'),(18,1,'F5'),(19,1,'A5'),(20,2,'G5'),(22,2,'E5'),(24,1.5,'D5'),(25.5,.5,'Bb4'),(26,1,'G4'),(27,1,'Bb4'),(28,4,'C5')]
    t=0
    for bl in range(4):
        g=[maj,maj,maj2,maj][bl]
        for k,c in enumerate(g):
            a=acc(c,3);x=t+k*4;m.n(2,x,1.4,a[0]-12,86);m.n(2,x+2,1,a[2]-12,76);m.n(2,x+3.5,.4,a[0]-12,66)
            for q in range(8):
                if q%2 or bl>1: m.n(1,x+q*.5,.3,(a+[a[0]+12])[q%4]+12,62+(q%4==1)*10)
            for q in(1,3): 
                for p in a: m.n(3,x+q,.6,p+12,56)
            if bl: 
                for q in range(4): m.n(9,x+q+.5,.2,70,46)
                m.n(9,x,.2,41,58);m.n(9,x+2,.2,77,50)
            if bl>1:
                for p in a: m.n(5,x,4,p+12,50)
        if bl in(1,3):
            for x,d,p in mel: m.n(0,t+x,d,p,78);
        if bl in(2,3):
            for x,d,p in mel[::2]: m.n(4,t+x,1,nt(p)+12,58)
        t+=32
    m.rendre('jour',t)
def nuit(nom,bpm,dur):
    m=M(bpm);m.inst(0,48,96,64,70);m.inst(1,43,104,50,50);m.inst(2,52,84,64,100);m.inst(3,57,88,80,70);m.inst(4,47,112,64,70);m.inst(5,45,80,86,50);m.inst(6,60,86,40,80);m.inst(7,19,58,64,90);m.inst(9,48 if False else 0,100,64,60)
    g=['Dm','Dm','Bb','Bb','Gm','Gm','A','A'];g2=['Dm','F','C','Gm','Bb','F','Edim','A'];t=0
    for bl in range(dur):
        h=g2 if bl in(2,5) else g
        for k,c in enumerate(h):
            a=acc(c,2);x=t+k*4
            for q in range(8 if bpm<140 else 16):
                s=.5 if bpm<140 else .25;m.n(1,x+q*s,s*.8,a[0]+(12 if q%4==3 else (7 if q%8==6 else 0)),82+(q%4==0)*16)
            if bl>0:
                for p in a: m.n(0,x,3.9,p+24,64+bl*3)
            for q,v in((0,112),(1.5,80),(2,96),(3.5,84)): m.n(4,x+q,.5,nt('D2') if q!=2 else nt('A1'),v)
            if bl>1:
                for q in range(8): m.n(9,x+q*.5,.2,42,48+(q%2)*14)
                for q in(1,3): m.n(9,x+q,.2,38 if bpm>140 else 40,82)
                for q in(0,2.5): m.n(9,x+q,.2,36,102)
            if k==0: m.n(9,x,2,49,86)
            if bl in(2,4,5):
                for p in a: m.n(2,x,3.9,p+24,78)
            if bl in(3,5) or (bpm>140 and bl%2):
                for q in(0,.75,1.5): m.n(3,x+q,.45,a[0]+24,96);m.n(6,x+q,.45,a[2]+12,88)
            if bpm>140:
                for p in a: m.n(7,x,3.9,p+24,60)
            for q in range(4):
                if bl%2==0: m.n(5,x+q+.5,.3,a[(q*2)%3]+24,64)
        th=TH if bl in(1,3) else TH2
        if bl in(1,3,4):
            for x,d,p in th: m.n(6 if bl!=4 else 0,t+x*4/3,d*4/3,nt(p)-(12 if bl!=4 else 0),92)
        t+=32
    m.rendre(nom,t,gain=.62)
def victoire():
    m=M(100);m.inst(0,56,100,60,80);m.inst(1,48,96,64,90);m.inst(2,46,90,84,80);m.inst(3,43,96,50);m.inst(4,47,110,64,70);m.inst(5,52,84,64,100);m.inst(6,60,96,40,80);t=0
    mel=[(0,1,'A4'),(1,1,'D5'),(2,1.5,'F#5'),(3.5,.5,'E5'),(4,2,'D5'),(6,2,'B4'),(8,1,'A4'),(9,1,'D5'),(10,1.5,'A5'),(11.5,.5,'G5'),(12,4,'F#5'),(16,1,'G5'),(17,1,'F#5'),(18,1,'E5'),(19,1,'D5'),(20,2,'C#5'),(22,2,'E5'),(24,6,'D5')]
    for k,c in enumerate(['D','G','D','Bm','G','A','D','D']):
        a=acc(c,3);x=k*4;m.n(3,x,3.8,a[0]-12,88)
        for p in a: m.n(1,x,3.9,p+12,78);m.n(5,x,3.9,p+12,70)
        for q in range(8): m.n(2,x+q*.5,1,(a+[a[0]+12,a[1]+12,a[2]+12])[q%6]+12,66)
        for q in(0,2,3): m.n(4,x+q,.6,nt('D2'),92)
    for x,d,p in mel: m.n(0,x,d,p,94);m.n(6,x,d,nt(p)-12,84)
    m.rendre('victoire',32,False)
random.seed(5);W=dict(titre=titre,jour=jour,nuit=lambda:nuit('nuit',120,6),boss=lambda:nuit('boss',148,6),victoire=victoire)
for k in sys.argv[2:] or W: W[k]()
