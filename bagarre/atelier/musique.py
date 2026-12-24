"""Musique : swing manouche et valse musette écrits en MIDI, joués par fluidsynth (FluidR3, licence MIT) -> ../audio/*.mp3"""
import mido, subprocess, sys, os, random
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'; TMP='/tmp/claude-0/s/864889581358/scratchpad'; PPQ=480
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nt(s):
    a=N[s[0]]; i=1
    while s[i] in '#b': a+=1 if s[i]=='#' else -1; i+=1
    return a+12*(int(s[i:])+1)
def acc(s):
    r=N[s[0]]; i=1
    if len(s)>1 and s[1] in '#b': r+=1 if s[1]=='#' else -1; i=2
    q=s[i:]; return r%12,{'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'m7':[0,3,7,10],'m6':[0,3,7,9],'6':[0,4,7,9],'d':[0,3,6,9],'M7':[0,4,7,11]}[q]
class P_:
    def __init__(s,bpm,swing=.0): s.ev=[]; s.bpm=bpm; s.sw=swing; s.rng=random.Random(4)
    def prog(s,ch,p,vol=100,pan=64,rev=45): s.ev+=[(0,mido.Message('program_change',channel=ch,program=p)),(0,mido.Message('control_change',channel=ch,control=7,value=vol)),(0,mido.Message('control_change',channel=ch,control=10,value=pan)),(0,mido.Message('control_change',channel=ch,control=91,value=rev))]
    def t(s,b):
        f=b%1; e=int(b)
        if s.sw: f=f/.5*(.5+s.sw) if f<=.5 else (.5+s.sw)+(f-.5)/.5*(.5-s.sw)
        return (e+f)*PPQ
    def n(s,ch,b,d,p,v):
        h=s.rng.uniform(-6,6); a=max(0,int(s.t(b)+h)); z=max(a+20,int(s.t(b+d)-8)); v=max(1,min(127,int(v+s.rng.uniform(-6,6))))
        s.ev+=[(a,mido.Message('note_on',channel=ch,note=p,velocity=v)),(z,mido.Message('note_off',channel=ch,note=p,velocity=0))]
    def rendre(s,nom,beats,boucle=True,gain=.7,br='96k'):
        m=mido.MidiFile(ticks_per_beat=PPQ); tr=mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        k=0
        for a,e in sorted(s.ev,key=lambda x:(x[0],x[1].type!='note_off')): tr.append(e.copy(time=a-k)); k=a
        f=f'{TMP}/{nom}'; m.save(f+'.mid'); subprocess.run(['fluidsynth','-ni','-g',str(gain),'-r','44100','-F',f+'.wav',SF,f+'.mid'],check=True,capture_output=True)
        import numpy as np; from scipy.io import wavfile
        sr,x=wavfile.read(f+'.wav'); x=x.astype(float)/32768; L=int(beats*60/s.bpm*sr)
        if boucle: # la queue de réverbération revient sur le début : boucle sans couture
            q=x[L:L+sr*3]; x=x[:L].copy(); x[:len(q)]+=q
        else: x=x[:L+int(sr*1.6)]; x[-sr:]*=np.linspace(1,0,sr)[:,None]
        x=np.tanh(x/np.abs(x).max()*1.25)*.86; wavfile.write(f+'.wav',sr,(x*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f+'.wav','-b:a',br,f'../audio/{nom}.mp3'],check=True); print(nom,round(len(x)/sr,1),'s',os.path.getsize(f'../audio/{nom}.mp3')//1024,'Ko')
ACC,GTR,CTB,VIO,CLA,XYL,PNO,TBA,TPT=21,24,32,40,71,13,0,58,56
def mel(p,ch,b0,txt,v=95,tr=0,octv=0):
    """'A4:1 -:.5 C5+E5:.5' """
    b=b0
    for w in txt.split():
        q,d=w.split(':'); d=float(d)
        if q!='-':
            for x in q.split('+'): p.n(ch,b,d*.94,nt(x)+tr+12*octv,v+(5 if b%2==0 else 0))
        b+=d
    return b
def pompe(p,b,ch_,force=1,basse=True,g2=True):
    r,q=acc(ch_); base=40+(r-4)%12
    voix=[52+(r+i-4)%12 for i in q]+[64+(r+q[1]-4)%12,64+(r+q[2]-4)%12]
    for k in range(4):
        l=.28 if k%2 else .5
        for i,v in enumerate(sorted(set(voix))): p.n(1,b+k+i*.008,l,v,(82 if k%2 else 60)*force)
        if g2 and k%2:
            for v in sorted(set(voix))[1:]: p.n(2,b+k+.01,.2,v,58*force)
    if basse:
        p.n(3,b,.9,base-12 if base>44 else base,100); p.n(3,b+2,.9,(base-12 if base>44 else base)+q[2],92)
def valse(p,b,ch_):
    r,q=acc(ch_); base=40+(r-4)%12; vo=sorted(52+(r+i-4)%12 for i in q[:3])
    p.n(3,b,.95,base-12 if base>45 else base,98)
    for k in (1,2):
        for v in vo: p.n(1,b+k,.45,v,66); p.n(2,b+k,.4,v+12,38)
def bal(p,b,f=1,fin=False):
    for k in range(4):
        p.n(9,b+k,.2,44 if k%2 else 42,40*f)
        if k%2: p.n(9,b+k,.2,37,70*f); 
        p.n(9,b+k+.5,.2,42,28*f)
    p.n(9,b,.2,36,84*f); p.n(9,b+2,.2,36,72*f)
    if fin:
        for i in range(6): p.n(9,b+2+i/3,.2,38 if i%2 else 40,55+i*9)
def combat(nom,bpm,final=False):
    p=P_(bpm,.12); p.prog(0,ACC,104,52,50); p.prog(1,GTR,92,34,30); p.prog(2,25,70,96,30); p.prog(3,CTB,118,64,18); p.prog(4,VIO,92,84,60); p.prog(5,CLA,88,40,50); p.prog(6,XYL,74,90,40); p.prog(9,0,92,64,25); p.prog(7,TBA,92,64,30)
    A=['Am6','Am6','E7','E7','E7','E7','Am6','A7','Dm6','Dm6','Am6','Am6','B7','B7','E7','E7']; A2=A[:8]+['Dm6','Dm6','Am6','F7','B7','E7','Am6','Am6']
    B=['C6','C6','G7','G7','G7','G7','C6','C6','E7','E7','Am6','Am6','B7','B7','E7','E7']; F=(A+A2+B+A2) if not final else (A2+B)
    m1="A4:.5 C5:.5 E5:.5 A5:.5 G#5:.5 A5:.5 E5:1 F5:.5 E5:.5 D#5:.5 E5:.5 C5:1 A4:1 B4:.5 D5:.5 E5:.5 G#5:.5 B5:.5 G#5:.5 E5:1 D5:.5 C5:.5 B4:.5 A4:.5 G#4:2 "
    m2="E4:.5 G#4:.5 B4:.5 D5:.5 F5:.5 E5:.5 D5:.5 B4:.5 G#4:1 B4:.5 E5:.5 D5:1 B4:1 C5:.5 E5:.5 A5:.5 C6:.5 B5:.5 A5:.5 E5:1 G5:.5 F#5:.5 G5:.5 E5:.5 C#5:1 A4:1 "
    m3="D5:.5 F5:.5 A5:.5 D6:.5 C6:.5 A5:.5 F5:1 E5:.5 F5:.5 E5:.5 D5:.5 B4:1 D5:1 C5:.5 E5:.5 A5:.5 E5:.5 C5:.5 E5:.5 A4:1 E5:.5 D#5:.5 E5:.5 F5:.5 E5:2 "
    m4a="D#5:.5 F#5:.5 A5:.5 B5:.5 A5:.5 F#5:.5 D#5:1 B4:.5 C5:.5 C#5:.5 D#5:.5 F#5:2 E5:.5 G#5:.5 B5:.5 D6:.5 C6:.5 B5:.5 G#5:.5 E5:.5 E6:1 D6:.5 B5:.5 G#5:1 E5:1 "
    m4b="D5:.5 F5:.5 A5:.5 D6:.5 C6:.5 A5:.5 F5:1 E5:.5 F5:.5 E5:.5 D5:.5 B4:1 D5:1 C5:.5 E5:.5 A5:.5 C6:.5 B5:.5 A5:.5 E5:1 D#5:.5 A5:.5 C6:.5 A5:.5 F5:1 D#5:1 "
    m4c="D#5:.5 F#5:.5 A5:.5 F#5:.5 B5:.5 A5:.5 F#5:1 G#5:.5 F5:.5 E5:.5 D5:.5 B4:.5 G#4:.5 E4:1 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 G#5:.5 A5:1 E6:.5 -:.5 A5:.5 -:.5 A5+C6+E6:1 -:1 "
    b1="G5:1.5 A5:.5 G5:.5 E5:.5 C5:1 D5:.5 E5:.5 G5:.5 A5:.5 C6:2 B5:1.5 C6:.5 B5:.5 G5:.5 F5:1 D5:.5 F5:.5 G5:.5 B5:.5 D6:2 F6:.5 E6:.5 D6:.5 B5:.5 G5:.5 F5:.5 D5:1 B4:.5 D5:.5 F5:.5 G5:.5 B5:2 C6:.5 B5:.5 A5:.5 G5:.5 E5:.5 G5:.5 C6:1 E6:2 C6:1 G5:1 "
    b2="G#5:.5 B5:.5 E6:.5 B5:.5 G#5:.5 B5:.5 E5:1 D6:.5 C6:.5 B5:.5 G#5:.5 E5:2 C6:.5 B5:.5 A5:.5 E5:.5 C5:.5 E5:.5 A5:1 E6:1 C6:1 A5:2 B5:.5 A5:.5 F#5:.5 D#5:.5 B4:.5 D#5:.5 F#5:1 A5:.5 B5:.5 A5:.5 F#5:.5 D#5:2 E5:.5 F5:.5 F#5:.5 G5:.5 G#5:.5 A5:.5 A#5:.5 B5:.5 C6:.5 B5:.5 G#5:.5 F5:.5 E5:2 "
    for i,c in enumerate(F): pompe(p,i*4,c,1); bal(p,i*4,1.15 if final else 1,i%8==7)
    TR=0
    if not final:
        x=mel(p,0,0,m1+m2+m3+m4a,94); x=mel(p,4,x,m1+m2+m4b+m4c,88); 
        for i in range(16): # contre-chant à la clarinette
            r,q=acc(F[16+i]); 
            if i%2==0: p.n(5,64+i*4,3.6,60+(r+q[1])%12,60)
            else: p.n(5,64+i*4,1.8,60+(r+q[2])%12,60); p.n(5,64+i*4+2,1.6,60+(r+q[1])%12,60)
        x=mel(p,5,x,b1+b2,94); mel(p,6,128,b1+b2,52,octv=0); x=mel(p,0,x,m1+m2+m4b+m4c,96); mel(p,4,192,m1+m2+m4b+m4c,72,octv=0)
        for i in range(16):
            for k in (1,3): 
                r,q=acc(F[48+i]); p.n(7,192+i*4+k,.3,53+(r+q[1]-5)%12,56)
    else:
        x=mel(p,0,0,m1+m2+m4b+m4c,100); mel(p,4,0,m1+m2+m4b+m4c,84,octv=0); mel(p,6,0,m1+m2+m4b+m4c,56,octv=0); y=x; x=mel(p,5,x,b1+b2,98); mel(p,0,y,b1+b2,86)
        for i in range(len(F)):
            r,q=acc(F[i])
            for k in (0,1.5,3): p.n(7,i*4+k,.35,53+(r+q[1]-5)%12,70); p.n(7,i*4+k,.35,53+(r+q[2]-5)%12,70)
            for k in range(8): p.n(9,i*4+k/2,.1,70,34+(k%2)*10)
    p.rendre(nom,len(F)*4)
def menu():
    p=P_(168); p.prog(0,ACC,108,58,60); p.prog(1,GTR,84,36,35); p.prog(2,23,40,92,40); p.prog(3,CTB,112,64,20); p.prog(4,VIO,76,84,65); p.prog(6,XYL,58,96,45); p.prog(9,0,64,64,25)
    A=['Dm','Dm','Gm','Gm','A7','A7','Dm','A7','Dm','D7','Gm','Gm','Dm','A7','Dm','Dm']; B=['F','F','C7','C7','C7','C7','F','A7','Dm','D7','Gm','Bb','Dm','A7','Dm','Dm']; F=A+B+A
    a="A4:.5 D5:.5 F5:1 E5:.5 D5:.5 A5:2 G#5:1 Bb5:.5 A5:.5 G5:1 D5:1 G5:2 F5:1 E5:.5 F5:.5 G5:1 E5:1 C#5:2 A4:1 F5:.5 E5:.5 D5:1 A4:1 C#5:.5 D5:.5 E5:1 G5:1 F5:.5 G5:.5 A5:1 D6:1 C6:.5 Bb5:.5 A5:1 F#5:1 G5:.5 A5:.5 Bb5:1 D6:1 D6:.5 C6:.5 Bb5:1 G5:1 A5:1 F5:1 D5:1 E5:.5 F5:.5 E5:1 C#5:1 D5:.5 A4:.5 F4:.5 A4:.5 D5:1 D5:2 -:1 "
    b="C5:.5 F5:.5 A5:2 C6:1 A5:1 F5:1 Bb5:2 G5:1 E5:1 G5:1 C5:1 E5:.5 G5:.5 Bb5:2 D6:1 Bb5:1 G5:1 A5:2 F5:1 C#5:1 E5:1 G5:1 F5:.5 A5:.5 D6:2 C6:1 A5:1 F#5:1 Bb5:.5 A5:.5 G5:1 D5:1 D6:1 Bb5:1 F5:1 A5:2 F5:1 E5:.5 F5:.5 G5:.5 E5:.5 C#5:1 D5:3 -:3 "
    for i,c in enumerate(F):
        valse(p,i*3,c); p.n(9,i*3,.2,36,54); p.n(9,i*3+1,.2,42,34); p.n(9,i*3+2,.2,42,30)
    x=mel(p,0,0,a,92); print('mesures A',x/3); y=mel(p,0,x,b,92); print('B',(y-x)/3); mel(p,0,y,a,96); mel(p,6,y,a,54,octv=0)
    for i in range(16,48):
        r,q=acc(F[i]); p.n(4,i*3,2.9,60+(r+q[1])%12,58); p.n(4,i*3,2.9,60+(r+q[2])%12,50)
    p.rendre('menu',len(F)*3)
def jingles():
    p=P_(150,.12)
    for c,i,v in ((0,ACC,110),(1,GTR,90),(3,CTB,110),(4,TPT,96),(7,TBA,96)): p.prog(c,i,v)
    p.prog(9,0,96); mel(p,0,0,"G4:.5 C5:.5 E5:.5 G5:.5 A5:.5 G5:.5 E5:1 F5:.5 A5:.5 C6:.5 A5:.5 G5:.5 B5:.5 D6:1 E6+C6+G5:.5 -:.5 E6+C6+G5:.5 -:.5 C5+E5+G5+C6:3",104); mel(p,4,0,"-:4 A4:1 C5:1 B4:1 D5:1 G5+E5:.5 -:.5 G5+E5:.5 -:.5 E5+G5+C6:3",86)
    for i,c in enumerate(['C6','F6']): pompe(p,i*4,c); bal(p,i*4,1,i==1)
    p.n(3,8,.5,36,110); p.n(3,9,.5,36,110); p.n(3,10,3,36,115); [p.n(9,b,.5,x,105) for b in (8,9,10) for x in (36,49)]; p.rendre('victoire',13,False,br='112k')
    p=P_(92); p.prog(0,ACC,104); p.prog(7,57,104); p.prog(3,CTB,108); p.prog(4,VIO,80)
    mel(p,0,0,"E5:.75 D#5:.25 D5:1 C5:.75 B4:.25 A4:1 G#4:.5 A4:.5 B4:.5 G#4:.5 E4+A4+C5:3",96); mel(p,7,4,"E4:.5 D#4:.5 D4:.5 C#4:.5 A3+C4:3",90); mel(p,3,0,"A2:1 G#2:1 A2:1 F2:1 E2:1 E2:1 A1:3",100); mel(p,4,0,"C5+E5:2 A4+C5:2 G#4+B4:2 A4+E5:3",60); p.rendre('defaite',9,False,br='112k')
# ---- deux autres thèmes de combat : un motif rythmique posé sur la grille, qui suit les notes de l'accord
def gamme(c,mode):
    r,q=acc(c); ech={'m':[0,2,3,5,7,8,11],'M':[0,2,4,5,7,9,11]}[mode[1]]; t=N[mode[0]]; return [(t+x)%12 for x in ech],[(r+x)%12 for x in q]
def phrase(p,ch,b0,grille,motifs,mode,v=92,bas=69,haut=88,octv=0):
    """motif : liste de (durée, pas) ; pas 'c' = note d'accord la plus proche, entier = degrés de gamme depuis la note d'avant, 'r' = silence"""
    x=76
    for i,c in enumerate(grille):
        g,a=gamme(c,mode); ga=sorted(k for k in range(bas-5,haut+6) if k%12 in set(g)|set(a) and not(k%12 not in a and ((k-1)%12 in a and (k-1)%12 not in g))); m=motifs[i%len(motifs)]; b=b0+i*4
        for d,s in m:
            if s=='r': b+=d; continue
            if isinstance(s,str): cible=x+{'c':0,'h':5,'b':-5}[s]; cible=max(bas,min(haut,cible)); x=min((k for k in range(bas-5,haut+6) if k%12 in a),key=lambda k:(abs(k-cible),k))
            else: j=min(range(len(ga)),key=lambda j:abs(ga[j]-x)); x=ga[max(0,min(len(ga)-1,j+s))]
            p.n(ch,b,d*.92,x+12*octv,v+(6 if b%2==0 else 0)); b+=d
def tango():
    p=P_(142); p.prog(0,ACC,106,54,55); p.prog(1,PNO,92,34,35); p.prog(2,48,70,92,60); p.prog(3,CTB,120,64,18); p.prog(4,VIO,98,84,60); p.prog(5,CLA,84,40,50); p.prog(7,TBA,90,70,30); p.prog(9,0,96,64,25)
    A=['Dm','Dm','A7','A7','A7','A7','Dm','D7','Gm','Gm','Dm','Dm','E7','E7','A7','A7']; B=['F','F','C7','C7','Gm','Gm','A7','A7','Dm','D7','Gm','Bb','Dm','A7','Dm','A7']; F=A+B+A+B
    for i,c in enumerate(F):
        b=i*4; r,q=acc(c); ba=38+(r-2)%12; ba-=12 if ba>45 else 0; vo=sorted(52+(r+x-4)%12 for x in q)
        for k,d in ((0,1.4),(1.5,.45),(2,.9),(3,.9)): p.n(3,b+k,d,ba+(q[2] if k==3 else 0),108 if k in(0,1.5) else 92)
        for k,v in ((0,92),(1.5,84),(2,66),(3,78)):
            for n_ in vo: p.n(1,b+k,.32,n_,v-14); p.n(1,b+k,.32,n_+12,v-26)
        p.n(9,b,.2,36,104); p.n(9,b+1.5,.2,36,84); p.n(9,b+3,.2,38,84); p.n(9,b+2,.2,37,60)
        for k in range(8): p.n(9,b+k/2,.1,42,46 if k%2==0 else 30)
        if i%8==7:
            for k in range(8): p.n(9,b+2+k/4,.12,38,50+k*8)
        if i%16==0: p.n(9,b,.5,49,92)
        for n_ in vo[:3]: p.n(2,b,3.9,n_+12,46)
    mA=[[(.5,'r'),(.5,'c'),(.5,1),(.5,1),(1.5,'c'),(.5,-1)],[(.75,'c'),(.25,1),(.5,-1),(.5,-1),(2,'c')],[(.5,'r'),(.5,'c'),(.5,'h'),(.5,-1),(1,'c'),(.5,-1),(.5,-1)],[(1,'c'),(.5,-1),(.5,-1),(1.5,'b'),(.5,'r')]]
    mB=[[(1.5,'h'),(.5,-1),(1,'c'),(1,-1)],[(.5,'c'),(.5,1),(.5,-1),(.5,-1),(2,'c')],[(1.5,'c'),(.5,1),(1,'h'),(1,-1)],[(.25,'c'),(.25,1),(.25,-1),(.25,-1),(1,'c'),(1.5,'b'),(.5,'r')]]
    phrase(p,0,0,A,mA,'Dm',98); phrase(p,4,64,B,mB,'Dm',96); phrase(p,4,128,A,mA,'Dm',92,octv=0); phrase(p,0,128,A,mA,'Dm',84,octv=-1); phrase(p,0,192,B,mB,'Dm',98); phrase(p,5,192,B,mB,'Dm',74,octv=0)
    for i in range(32,64):
        r,q=acc(F[i]); [p.n(7,i*4+k,.4,50+(r+q[1]-2)%12,66) for k in (0,1.5,3)]
    p.rendre('combat2',len(F)*4)
def polka():
    p=P_(232,.06); p.prog(0,ACC,108,54,50); p.prog(1,GTR,90,34,30); p.prog(2,25,66,96,30); p.prog(3,58,104,64,20); p.prog(4,TPT,84,84,50); p.prog(5,CLA,96,40,50); p.prog(6,XYL,84,92,40); p.prog(7,105,70,98,30); p.prog(9,0,94,64,25)
    A=['F','F','F','C7','C7','C7','C7','F','F','F7','Bb','Bb','F','C7','F','F']; B=['Dm','Dm','A7','A7','A7','A7','Dm','Dm','Bb','Bb','F','F','G7','G7','C7','C7']; F=A+B+A+A
    for i,c in enumerate(F):
        b=i*4; pompe(p,b,c,.95,basse=False); r,q=acc(c); ba=41+(r-5)%12; ba-=12 if ba>46 else 0
        p.n(3,b,.7,ba,104); p.n(3,b+2,.7,ba+q[2]-(12 if ba+q[2]>50 else 0),94); bal(p,b,1.1,i%8==7)
        for k in (1,3): p.n(9,b+k,.2,39,44)
        if i%16==0: p.n(9,b,.5,49,90)
    mA=[[(.5,'c'),(.5,1),(.5,'c'),(.5,1),(1,'h'),(1,'c')],[(.5,'c'),(.5,-1),(.5,-1),(.5,-1),(1,'c'),(1,'r')],[(.5,'c'),(.5,'c'),(1,'h'),(.5,-1),(.5,-1),(1,'c')],[(.5,'c'),(.5,-1),(.5,'c'),(.5,-1),(1.5,'b'),(.5,'r')]]
    mB=[[(1.5,'c'),(.5,1),(1,'h'),(1,'c')],[(.5,'c'),(.5,-1),(.5,-1),(.5,1),(2,'c')],[(.5,'r'),(.5,'c'),(.5,1),(.5,1),(1,'h'),(1,-1)],[(1,'c'),(.5,-1),(.5,-1),(1.5,'b'),(.5,'r')]]
    phrase(p,0,0,A,mA,'FM',98); phrase(p,5,64,B,mB,'FM',98); phrase(p,4,128,A,mA,'FM',88,bas=65,haut=81); phrase(p,6,128,A,mA,'FM',64,octv=0); phrase(p,0,192,A,mA,'FM',100); phrase(p,5,192,A,mA,'FM',70)
    for i in range(16,32):
        r,q=acc(F[i]); p.n(4,i*4+2,1.6,60+(r+q[1])%12,54)
    p.rendre('combat3',len(F)*4)
{'combat':lambda:combat('combat',208),'final':lambda:combat('final',246,True),'tango':tango,'polka':polka,'menu':menu,'jingles':jingles}[sys.argv[1]]()
