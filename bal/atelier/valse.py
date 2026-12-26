"""La valse du bal, composée ici (ré mineur, 3/4) : écrit un MIDI, rendu par FluidSynth, bouclé. python valse.py <dossier de travail>"""
import struct, subprocess, sys, random
T = sys.argv[1]; R = random.Random(3); PPQ = 480; BPM = 150; ev = []
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def m(s):
    a = N[s[0]]; i = 1
    while s[i] in '#b': a += 1 if s[i] == '#' else -1; i += 1
    return a+12*(int(s[i:])+1)
def joue(c, t, d, p, v): t += R.uniform(-.012, .018); ev.append((t, 1, c, p, max(1, min(127, int(v+R.uniform(-5, 5)))))); ev.append((t+d, 0, c, p, 0))
ACC = {'Dm': ('D2', 'A2', ['A3', 'D4', 'F4']), 'Gm': ('G2', 'D2', ['Bb3', 'D4', 'G4']), 'A7': ('A2', 'E2', ['G3', 'C#4', 'E4']), 'Bb': ('Bb2', 'F2', ['Bb3', 'D4', 'F4']), 'F': ('F2', 'C3', ['A3', 'C4', 'F4']), 'C7': ('C2', 'G2', ['Bb3', 'C4', 'E4']), 'Edim': ('E2', 'Bb2', ['G3', 'C#4', 'E4']), 'D7': ('D2', 'A2', ['A3', 'C4', 'F#4']), 'Eb': ('Eb2', 'Bb2', ['G3', 'Bb3', 'Eb4'])}
A_ = 'Dm Dm A7 A7 A7 A7 Dm Dm D7 D7 Gm Gm Dm A7 Dm Dm'.split(); B_ = 'F F C7 C7 C7 C7 F F Bb Bb Gm Eb Dm A7 Dm A7'.split()
MA = 'A4:3 D5:2 E5:1 F5:2 E5:1 C#5:3 A4:3 E5:2 F5:1 G5:2 F5:1 D5:3 A5:3 F#5:2 D5:1 Bb5:2 A5:1 G5:3 F5:2 E5:1 E5:1 G5:1 C#5:1 D5:3 D5:3'
MB = 'C6:3 A5:2 F5:1 E5:2 G5:1 Bb5:3 Bb5:3 G5:2 E5:1 F5:2 A5:1 C6:3 D6:3 Bb5:2 F5:1 G5:2 Bb5:1 G5:2 Eb5:1 F5:2 E5:1 E5:1 F5:1 G5:1 F5:1 E5:1 D5:1 C#5:3'
def lire(s): return [(m(x.split(':')[0]), int(x.split(':')[1])) for x in s.split()]
t0 = 0
for sec, (acc, mel, dens) in enumerate(((A_, MA, 0), (A_, MA, 1), (B_, MB, 1), (A_, MA, 2))):
    for i, a in enumerate(acc):
        t = t0+i*3; b1, b2, ch = ACC[a]; joue(0, t, 1.1, m(b1 if i % 2 == 0 else b2), 74); joue(1, t, 2.8, m(b1)+12, 44)
        for k in (1, 2):
            for p in ch: joue(2, t+k, .42, m(p), 50 if k == 1 else 42); 
            if dens: [joue(3, t+k, .4, m(p)+12, 34) for p in ch[:2]]
        if dens == 2: [joue(5, t+k*.5, .5, m(ch[k % 3])+12*(1+k//3), 40) for k in range(6)]
        for p in ch: joue(1, t, 2.9, m(p), 26+8*dens)
    t = t0
    for p, d in lire(mel):
        if sec == 0: joue(6, t, d*.95, p+12, 66); joue(6, t, d*.95, p, 40)
        else: joue(4, t, d*.97, p, 80); joue(4, t+.01, d*.97, p-12, 52)
        if sec in (2, 3): joue(6, t, d*.6, p+12, 38)
        t += d
    t0 += 48
def vl(x):
    b = [x & 127]
    while x := x >> 7: b.append(x & 127 | 128)
    return bytes(b[::-1])
# deux tours : on garde le second, pour que la résonance de la fin recouvre le début
E = sorted([(max(0, t+k*t0), a, c, p, v) for k in (0, 1) for t, a, c, p, v in ev], key=lambda e: (e[0], e[1])); b = b'\0\xff\x51\x03'+struct.pack('>I', int(6e7/BPM))[1:]
for c, (pr, pan, vol, rev) in enumerate(((43, 64, 92, 60), (48, 64, 70, 90), (45, 44, 88, 70), (6, 84, 66, 60), (48, 52, 104, 90), (46, 90, 74, 80), (10, 74, 84, 95))):
    b += bytes([0, 0xC0 | c, pr, 0, 0xB0 | c, 10, pan, 0, 0xB0 | c, 7, vol, 0, 0xB0 | c, 91, rev])
l = 0
for t, a, c, p, v in E: k = int(t*PPQ); b += vl(k-l)+bytes([(0x90 if a else 0x80) | c, p, v]); l = k
b += b'\0\xff\x2f\0'; open(T+'/v.mid', 'wb').write(b'MThd'+struct.pack('>IHHH', 6, 0, 1, PPQ)+b'MTrk'+struct.pack('>I', len(b))+b)
D = t0*60/BPM; print('durée', D)
subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.55', '-r', '44100', '-o', 'synth.reverb.room-size=.85', '-o', 'synth.reverb.level=.8', '-F', T+'/v.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', T+'/v.mid'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(D), '-t', str(D), '-i', T+'/v.wav', '-af', 'lowpass=f=9500,volume=1.6', '-c:a', 'libmp3lame', '-b:a', '96k', '../sons/valse.mp3'], check=True)
