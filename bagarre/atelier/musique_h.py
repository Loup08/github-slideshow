"""Musiques de la Bagarre Funèbre (compositions originales, fluidsynth + FluidR3) -> ../audio/*_h.mp3 : python3 musique_h.py menu|combat|final|jingles"""
import sys; exec(open('musique.py').read().rsplit('\n{',1)[0])
def pad(p,ch,b,d,c,v,o=60):
    r,q=acc(c); [p.n(ch,b,d,o+(r+i)%12,v) for i in q[:3]]
def bas(c,o=38): r,q=acc(c); x=o+(r-2)%12; return x-12 if x>45 else x
def combat_h(): # valse macabre en sol mineur : violon seul, clavecin, xylophone comme des os
    p=P_(176); p.prog(0,40,112,72,65); p.prog(1,6,78,40,40); p.prog(2,45,92,88,45); p.prog(3,CTB,122,64,25); p.prog(4,19,66,54,70); p.prog(5,52,72,74,80); p.prog(6,XYL,92,96,45); p.prog(7,44,62,34,70); p.prog(8,14,84,64,90); p.prog(10,47,112,60,60); p.prog(9,0,84,64,40)
    A=['Gm','Gm','D7','D7','D7','D7','Gm','Gm','Cm','Cm','Gm','Gm','Ab','Ab','D7','Gm']; B=['Eb','Eb','Bb','Bb','D7','D7','Gm','G7','Cm','F7','Bb','Eb','Cm','D7','Gm','D7']; F=A+A+B+A
    a="G4:.5 Bb4:.5 D5:1 C#5:1 D5:2 Bb4:1 C5:.5 A4:.5 F#4:1 A4:1 Eb5:2 D5:1 F#5:.5 Eb5:.5 C5:1 A4:1 C5:.5 Bb4:.5 A4:1 F#4:1 G4:.5 D5:.5 G5:1 F#5:1 G5:2 -:1 Eb5:.5 G5:.5 C6:1 B5:1 C6:1 G5:1 Eb5:1 D5:.5 G5:.5 Bb5:1 A5:1 Bb5:1 G5:1 D5:1 C5:.5 Eb5:.5 Ab5:1 G5:1 Ab5:1 Eb5:1 C5:1 F#5:.5 A5:.5 Eb5:.5 D5:.5 C5:.5 A4:.5 G4:2 -:1 "
    b="Bb4:1 Eb5:1 G5:1 F5:.5 G5:.5 F5:.5 Eb5:.5 Bb4:1 D5:1 F5:1 Bb5:1 A5:.5 Bb5:.5 A5:.5 F5:.5 D5:1 F#5:1.5 G5:.5 A5:1 C6:1 A5:1 F#5:1 Bb5:1.5 A5:.5 G5:1 F5:1 D5:1 B4:1 C5:.5 Eb5:.5 G5:1 C5:1 A4:.5 C5:.5 Eb5:1 A4:1 Bb4:.5 D5:.5 F5:1 Bb4:1 G4:.5 Bb4:.5 Eb5:1 G4:1 C5:1 D5:.5 Eb5:.5 F5:.5 G5:.5 A5:1 F#5:1 D5:1 Bb5:1 G5:1 D5:1 Eb5:.5 D5:.5 C#5:.5 C5:.5 A4:.5 F#4:.5 "
    for i,c in enumerate(F):
        t=i*3; r,q=acc(c); x=bas(c); s=i//16; p.n(3,t,.9,x,112)
        if i%2: p.n(3,t+2,.7,x+q[2]-(12 if x+q[2]>50 else 0),84)
        vo=sorted(55+(r+k-7)%12 for k in q[:3])
        for k in (1,2): [p.n(2,t+k,.35,v,82) for v in vo]; [p.n(1,t+k,.3,v+12,62) for v in vo]
        if s: [p.n(1,t+j/2,.3,v,50) for j,v in enumerate((vo+vo[::-1]))]
        if s!=2 or i%2==0: pad(p,7,t,2.95,c,44 if s else 34,67)
        if s in(2,3): pad(p,5,t,2.9,c,58,60); pad(p,4,t,2.9,c,48,55)
        if i%4==0: p.n(10,t,1,43-(0 if r==7 else 5),92)
        if i%8==7: [p.n(10,t+1+k/4,.2,38,48+k*7) for k in range(8)]
        if i%16==0: p.n(8,t,5,55,96); p.n(9,t,1,49,50)
        p.n(9,t+1,.2,37,34); p.n(9,t+2,.2,37,26)
    x=mel(p,0,0,a,98); y=mel(p,0,x,a,104,octv=0); mel(p,6,x,a,76,octv=0); z=mel(p,4,y,b,92); mel(p,0,y,b,90); mel(p,6,y,b,50); mel(p,0,z,a,112); mel(p,5,z,a,66); mel(p,6,z,a,84,octv=0); assert abs(z+48-len(F)*3)<.01,(x,y,z)
    p.rendre('combat_h',len(F)*3,br='80k')
def combat2_h(): # tango détraqué pour l'asile et le théâtre : basson, accordéon essoufflé, piano jouet
    p=P_(138); p.prog(0,70,112,58,55); p.prog(1,21,64,78,55); p.prog(2,45,92,44,45); p.prog(3,CTB,122,64,25); p.prog(4,8,84,88,70); p.prog(5,52,74,70,80); p.prog(6,59,82,40,60); p.prog(7,44,60,34,70); p.prog(8,14,80,64,90); p.prog(10,47,104,64,60)
    A=['Cm','Cm','Fm','Cm','Ab','G7','Cm','G7','Cm','Cm','Fm','Cm','Db','G7','Cm','Cm']; B=['Fm','Fm','Cm','Cm','Db','Db','G7','G7']; F=A+B+A[8:]
    d="C5:1.5 Eb5:.5 G5:1 Eb5:1 D5:.5 C5:.5 B4:.5 C5:.5 G4:2 F5:1.5 Ab5:.5 C6:1 Ab5:1 G5:.5 F#5:.5 G5:.5 Ab5:.5 G5:2 "
    a1=d+"Ab5:1 G5:.5 F5:.5 Eb5:1 C5:1 D5:.5 F5:.5 B4:1 G4:2 C5:.5 D5:.5 Eb5:.5 F5:.5 G5:1 Eb5:1 D5:1 B4:1 G4:2 "
    a2=d+"Ab5:1 F5:1 Db5:1 F5:1 G5:.5 F5:.5 D5:.5 B4:.5 G4:1 B4:1 C5:1.5 G4:.5 Eb4:1 G4:1 C5:3 -:1 "
    b="F5:2 Ab5:1 C6:1 B5:.5 C6:.5 B5:.5 C6:.5 Ab5:2 G5:2 Eb5:1 C5:1 F#5:.5 G5:.5 F#5:.5 G5:.5 Eb5:2 F5:1 Ab5:1 Db6:2 C6:.5 Db6:.5 C6:.5 Ab5:.5 F5:2 D5:1 F5:1 G5:1 B5:1 D6:2 B5:1 G5:1 "
    for i,c in enumerate(F):
        t=i*4; r,q=acc(c); x=bas(c); vo=sorted(55+(r+k-7)%12 for k in q[:3]); s=i//8; cinq=x+q[2]-(12 if x+q[2]>50 else 0)
        for k,n,v in ((0,x,114),(1.5,x,84),(2,cinq,104),(3,x+(12 if x<38 else 0),84)): p.n(3,t+k,.42 if k!=0 else 1.2,n,v)
        for k in ((1,3) if i%2 else (1,2.5,3)): [p.n(2,t+k,.3,v,80) for v in vo]; [p.n(1,t+k,.35,v+12,64) for v in vo]
        if s: pad(p,7,t,3.9,c,40 if s<3 else 50,67)
        if s==2: pad(p,5,t,3.9,c,70,60); [p.n(4,t+k/2,.3,(vo+vo[::-1])[k%6]+24,56) for k in range(8)]
        p.n(9,t,.2,36,84); p.n(9,t+2,.2,36,66); p.n(9,t+1,.2,37,46); p.n(9,t+3,.2,37,52); p.n(9,t+3.5,.2,38,40)
        if i%4==3: [p.n(9,t+2+k/4,.15,38,30+k*7) for k in range(8)]
        if i%8==0: p.n(8,t,5,48,100); p.n(9,t,1,49,46); p.n(10,t,1,36,96)
    x=mel(p,0,0,a1,108,octv=-1); mel(p,4,0,a1,62); y=mel(p,0,x,a2,110,octv=-1); mel(p,1,x,a2,88); z=mel(p,6,y,b,98); mel(p,0,y,b,78,octv=-1); mel(p,1,z,a2.replace(d,d),104); mel(p,0,z,a2,108,octv=-1); w=mel(p,4,z,a2,84,octv=1); print(x,y,z,w)
    p.rendre('combat2_h',128,br='80k')
def menu_h(): # berceuse de boîte à musique, un peu trop lente
    p=P_(96); p.prog(0,10,118,70,80); p.prog(1,10,76,44,80); p.prog(3,CTB,84,64,50); p.prog(4,52,64,60,95); p.prog(5,44,52,84,90); p.prog(6,40,70,48,85); p.prog(8,14,62,64,100); p.prog(10,47,92,64,80)
    A=['Am','Am','Dm','Am','F','Dm','E7','E7','Am','Am','Dm','Am','F','Dm','E7','Am']; B=['F','F','C','C','Dm','Am','E7','E7','F','F','C','C','Bb','E7','Am','Am']; F=A+B
    a="E5:1 A5:1 E5:1 D5:.5 E5:.5 C5:2 D5:1 F5:1 D5:1 C5:.5 D5:.5 A4:2 C5:1 A4:1 F5:1 E5:.5 F5:.5 D5:2 B4:1 E5:1 G#5:1 B5:3 E5:1 A5:1 E5:1 D5:.5 E5:.5 C5:2 D5:1 F5:1 A5:1 G#5:.5 A5:.5 E5:2 C5:1 F5:1 A5:1 G#5:1 F5:1 D5:1 C5:1 B4:1 G#4:1 A4:3 "
    b="A5:1.5 G5:.5 F5:1 C5:2 F5:1 G5:1.5 F5:.5 E5:1 C5:3 F5:1 E5:.5 D5:.5 F5:1 E5:1 C5:1 A4:1 B4:1 D5:1 F5:1 E5:3 A5:1.5 G5:.5 F5:1 C6:2 A5:1 G5:1.5 F5:.5 E5:1 C6:3 Bb5:1 A5:1 F5:1 E5:1 D5:1 G#4:1 A4:3 -:3 "
    for i,c in enumerate(F):
        t=i*3; r,q=acc(c); vo=sorted(57+(r+k-9)%12 for k in q[:3]); [p.n(1,t+k,1.4,v+(12 if k else 0),62) for k,v in enumerate((vo[0],vo[1],vo[2]))]; p.n(3,t,2.6,bas(c),66)
        if i>7: pad(p,5,t,2.95,c,40,60)
        if i>15: pad(p,4,t,2.95,c,52,57)
        if i%8==0: p.n(8,t,6,57,60)
        if i%2==0: p.n(10,t,.6,33,58); p.n(10,t+.45,.6,33,42)
    x=mel(p,0,0,a,100,octv=1); y=mel(p,0,x,b,92,octv=1); mel(p,6,x,b,70); assert abs(y-96)<.01,(x,y)
    p.rendre('menu_h',96,br='80k')
def final_h(): # la fin de partie : galop de timbales, orgue et chœur
    p=P_(178); p.prog(0,40,104,72,60); p.prog(1,48,100,40,55); p.prog(3,CTB,118,64,25); p.prog(4,19,88,54,70); p.prog(5,52,92,74,80); p.prog(6,XYL,84,96,45); p.prog(7,57,86,40,55); p.prog(8,14,92,64,90); p.prog(10,47,118,60,55); p.prog(9,0,94,64,35)
    F=['Dm','Dm','Bb','A7','Dm','Dm','Gm','A7','Dm','Dm','Bb','A7','Gm','Dm','A7','Dm','Bb','C','Dm','Dm','Gm','Dm','Eb','A7']
    m="D5:.5 F5:.5 A5:.5 D6:.5 C#6:.5 A5:.5 F5:1 E5:.5 F5:.5 E5:.5 D5:.5 A4:2 D5:.5 F5:.5 Bb5:.5 F5:.5 D6:1 Bb5:1 C#6:.5 Bb5:.5 A5:.5 G5:.5 E5:1 C#5:1 D5:.5 F5:.5 A5:.5 D6:.5 E6:.5 D6:.5 A5:1 F5:.5 A5:.5 F5:.5 E5:.5 D5:2 G5:.5 Bb5:.5 D6:.5 Bb5:.5 G5:1 D5:1 E5:.5 G5:.5 Bb5:.5 G5:.5 C#6:1 A5:1 "
    m2="D5:.5 F5:.5 A5:.5 D6:.5 C#6:.5 A5:.5 F5:1 E5:.5 F5:.5 E5:.5 D5:.5 A4:2 D5:.5 F5:.5 Bb5:.5 F5:.5 D6:1 Bb5:1 C#6:.5 Bb5:.5 A5:.5 G5:.5 E5:1 C#5:1 G5:.5 A5:.5 Bb5:1 D6:1 G5:1 F5:.5 G5:.5 A5:1 D6:1 F5:1 E5:.5 F5:.5 G5:.5 Bb5:.5 A5:.5 G5:.5 E5:.5 C#5:.5 D5:3 -:1 "
    m3="Bb5:1.5 A5:.5 F5:2 G5:1.5 E5:.5 C5:2 A5:1.5 F5:.5 D5:1 F5:1 A5:4 Bb5:1.5 A5:.5 G5:1 D5:1 A5:1.5 G5:.5 F5:1 D5:1 Bb5:1 G5:1 Eb5:1 G5:1 A5:.5 G5:.5 E5:.5 C#5:.5 A4:2 "
    for i,c in enumerate(F):
        t=i*4; r,q=acc(c); x=bas(c); [p.n(1,t+k/2,.4,50+(r-2)%12+(0,0,1,0,q[1],0,1,0)[k],92 if k%2==0 else 72) for k in range(8)]
        [p.n(3,t+k,.45,x,110) for k in (0,1.5,2,3.5)]; [p.n(10,t+k,.3,x if x<46 else x-12,v) for k,v in ((0,112),(.5,64),(.75,72),(1,92),(2,104),(2.5,64),(2.75,72),(3,92))]; pad(p,4,t,3.8,c,64,55); pad(p,5,t,3.8,c,78,60)
        p.n(9,t,.2,36,96); p.n(9,t+2,.2,36,88); p.n(9,t+1,.2,38,58); p.n(9,t+3,.2,38,66)
        if i%8==0: p.n(8,t,4,50,110); p.n(9,t,1,49,84)
        if i%8==7: [p.n(10,t+2+k/4,.2,45,54+k*8) for k in range(8)]
    x=mel(p,0,0,m,104); mel(p,6,0,m,70); y=mel(p,0,x,m2,108); mel(p,6,x,m2,76); mel(p,7,x,m2,60,octv=-1); z=mel(p,7,y,m3,100,octv=-1); mel(p,0,y,m3,96); assert abs(z-96)<.01,(x,y,z)
    p.rendre('final_h',96,br='80k')
def jingles_h():
    p=P_(104); p.prog(4,19,104,60,75); p.prog(5,52,96,70,85); p.prog(8,14,100,64,90); p.prog(0,40,92,76,60); p.prog(10,47,112,64,60)
    mel(p,4,0,"G4+Bb4+D5:1 G4+Bb4+D5:.5 A4+C5+Eb5:.5 Bb4+D5+G5:2 C5+Eb5+Ab5:1 D5+F#5+A5:1 G4+D5+G5+B5:4",100); mel(p,0,0,"D5:1 D5:.5 Eb5:.5 G5:2 Ab5:1 A5:1 B5:4",92); mel(p,4,0,"G2:4 Ab2:1 D2:1 G2:4",104); mel(p,5,6,"G4+B4+D5:4",80); [p.n(8,b,3,x,104) for b,x in ((0,55),(2,58),(6,55),(7,59),(8,62))]; [p.n(10,5+k/8,.2,38,60+k*7) for k in range(8)]; p.n(10,6,2,43,115); p.rendre('victoire_h',10,False,br='96k')
    p=P_(72); p.prog(8,14,108,64,95); p.prog(5,52,84,70,90); p.prog(6,10,96,72,80); p.prog(3,CTB,108,64,50); p.prog(10,47,100,64,70)
    [p.n(8,b,3,50,104) for b in (0,2,4)]; mel(p,6,0,"A5:.5 F5:.5 D5:.5 E5:.5 C#5:.5 Bb4:.5 A4:1 G#4:.5 A4:.5 D4:2",92,octv=1); mel(p,5,0,"D4+F4+A4:2 C#4+E4+Bb4:2 D4+F4+A4:3",70); mel(p,3,0,"D2:2 A1:2 D2:3",96); p.n(10,4,2,38,90); p.rendre('defaite_h',7,False,br='96k')
{'combat':combat_h,'combat2':combat2_h,'menu':menu_h,'final':final_h,'jingles':jingles_h}[sys.argv[1]]()
