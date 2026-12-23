"""Bande-son de TERMINUS : guitares (cordes pincées simulées + saturation), batterie, métro, néon. Tout est synthétisé.
Usage : python tools/son.py   (les temps sont ceux de l'objet T dans film.js)"""
import os, re, subprocess
import numpy as np, soundfile as sf
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 48000; src = open(R + "/film.js").read()
K = {k: float(v) for k, v in re.findall(r"(\w+):([\d.]+)", re.search(r"const T=\{(.*?)\}", src).group(1))}; D = float(re.search(r"DUR=([\d.]+)", src).group(1)); N = int(D * SR)
rg = np.random.default_rng(13); gui, bat, fx = (np.zeros((N + 4 * SR, 2)) for _ in range(3))
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rg.standard_normal(int(d * SR)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(b, t, x, g=1., pan=0.):
    i = max(0, int(t * SR)); x = x[:len(b) - i]; a = (pan + 1) * np.pi / 4; b[i:i + len(x), 0] += x * g * np.cos(a) * 1.41; b[i:i + len(x), 1] += x * g * np.sin(a) * 1.41
def filt(x, lo=0, hi=2e4, o=6):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = 1 / np.sqrt(1 + (f / hi) ** o)
    if lo: m = m / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** o)
    return np.fft.irfft(X * m, len(x))
def corde(m, d, am=.996):  # Karplus-Strong, une période à la fois
    p = int(round(SR / hz(m))); n = int(d * SR); b = rg.uniform(-1, 1, p); b = (b + np.roll(b, 1)) / 2; o = np.empty(n + p); i = 0
    while i < n: o[i:i + p] = b; b = am * .5 * (b + np.roll(b, 1)); i += p
    return o[:n]
def ampli(x, g=14):  # saturation asymétrique, puis baffle
    x = filt(x, 90, 6000, 2); y = np.tanh(x * g + .25) - np.tanh(.25); y = np.tanh(filt(y, 80, 5200, 4) * 2.2)
    X = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); X *= (1 + .9 * np.exp(-((f - 2300) / 900) ** 2) - .35 * np.exp(-((f - 500) / 220) ** 2)); return filt(np.fft.irfft(X, len(y)), 75, 4700, 8)
def accord(r, d, mute=False, fe=.04):
    for s in (-1, 1):
        x = sum(corde(r + i + rg.uniform(-.06, .06), d + .1, .96 if mute else .9985) for i in (0, 7, 12)); t = np.arange(len(x)) / SR
        yield s, ampli(x) * np.clip((d - t) / fe, 0, 1)
def gt(t, r, d, g=.2, mute=False):
    for s, x in accord(r, d, mute): put(gui, t + (.007 if s > 0 else 0), x, g, .8 * s)
def kick(): t = T(.4); return np.tanh((np.sin(2 * np.pi * (46 * t + 5.5 * (1 - np.exp(-t * 34)))) * np.exp(-t * 9) + filt(noise(.4), 1800, 6000) * np.exp(-t * 160) * .4) * 2)
def snare(): t = T(.45); return np.tanh((filt(noise(.45), 700, 8500) * np.exp(-t * 13) * .8 + np.sin(2 * np.pi * 178 * t) * np.exp(-t * 20)) * 1.8)
def cym(d=1.8, q=2.4): t = T(d); return filt(noise(d), 3500, 14000) * np.exp(-t * q)
def ferme(): t = T(.09); return filt(noise(.09), 6500, 15000) * np.exp(-t * 45)

# --- intro et fin : guitare claire, désaccordée, trop seule
def claire(t, m, g=.15):
    for c, s in ((-.11, -.4), (.09, .4)): x = filt(corde(m + c, 2.6, .9975), 90, 3000, 3); put(gui, t, x * np.clip((2.6 - T(2.6)) / .4, 0, 1), g, s)
b = 60 / 76
for i, m in enumerate((38, 53, 57, 56, 38, 53, 60, 56)): 
    if .25 + i * b / 1.5 < K["entre"] - .2: claire(.25 + i * b / 1.5, m)
for t, m in ((15.75, 38), (16.1, 53), (16.62, 56), (17.0, 50)): claire(t, m, .15)
# --- le riff : accordage de ré, lourd, traînant
def riff(t0, t1):
    P = [(0, 26, 1.4, 0), (1.5, 26, .2, 1), (1.75, 26, .2, 1), (2, 29, .9, 0), (3, 32, .45, 0), (3.5, 31, .45, 0), (4, 26, 1.4, 0), (5.5, 26, .2, 1), (5.75, 26, .2, 1), (6, 34, .9, 0), (7, 32, .9, 0)]; k = 0; put(bat, t0, cym(), .16, .3)
    while t0 + k * b / 2 < t1:
        t = t0 + k * b / 2; q = (k * .5) % 8
        for a, r, d, m in P:
            if a == q or a == q + .25: 
                u = t0 + (k // 16) * 8 * b + a * b
                if u < t1: gt(u, r, min(d * b, t1 - u), .17, bool(m)); put(bat, u, filt(np.tanh(corde(r, d * b + .05, .998) * 4), 30, 420, 4), .22)
        if q % 4 in (0, 1.5, 2.5): put(bat, t, kick(), .5)
        if q % 2 == 1: put(bat, t, snare(), .34, .05)
        put(bat, t, ferme() if k % 4 else cym(.5, 9), .10, -.35); k += 1
riff(K["entre"] + .05, K["arret"] - .75); riff(K["gp2f"], K["vide"] - .35)
gt(K["yeux"], 27, 2.0, .2); put(bat, K["yeux"], kick(), .7); put(bat, K["yeux"], cym(2.4), .2)
gt(K["regard"], 26, .85, .24); put(bat, K["regard"], kick(), .8); put(bat, K["regard"], snare(), .3); put(bat, K["regard"], cym(1.2), .2)
for j in range(4): put(bat, K["gp2f"] - .4 + j * .1, snare(), .16 + j * .05)
q = T(1.1); put(gui, K["yeux"] + .1, np.tanh(np.sin(2 * np.pi * 1174 * q + 2 * np.sin(2 * np.pi * 5.2 * q)) * 2) * (q / 1.1) ** 2.2, .045)  # larsen

# --- le lieu
t = np.arange(N) / SR; I = np.interp(t, np.arange(90) * .2, [1.0] * 90); coupe = (t < K["noir"]).astype(float)
for a, c in ((.55, .68), (2.95, 3.1), (3.7, 3.85), (4.25, 4.6), (8.3, 8.42), (15.75, 16.05), (16.8, 16.95)): I[(t > a) & (t < c)] = .15; put(fx, c, filt(noise(.03), 2000, 9000) * np.exp(-T(.03) * 120), .14)
neon = filt(np.sign(np.sin(2 * np.pi * 100 * t)) * .5 + np.sin(2 * np.pi * 200 * t) + noise(D) * .12, 90, 4200); fx[:N] += (neon * I * coupe * .03)[:, None]
fx[:N] += (filt(noise(D), 40, 260) * .05)[:, None]
g = np.interp(t, [0, K["gronde"], K["entre"], 5.6, 7, K["arret"], K["arret"] + .1, K["part"], 14.7, K["vide"], 16.3], [0, 0, .5, 1, .8, .15, 0, 0, .8, .35, 0])
v = np.interp(t, [0, K["entre"], 6, K["arret"], K["part"], K["vide"]], [9, 13, 10, 1, 1, 15]); cl = np.maximum(0, np.sin(2 * np.pi * np.cumsum(v) / SR)) ** 6
fx[:N] += ((filt(noise(D), 28, 170) * 1.1 + filt(noise(D), 300, 2600) * cl * .35) * g * .55)[:, None]
q = T(1.55); f = 2300 - 500 * q; e = np.minimum(1, q / .3) * np.clip((1.55 - q) / .12, 0, 1); ph = 2 * np.pi * np.cumsum(f) / SR
put(fx, K["arret"] - 1.5, (np.sin(ph) + .6 * np.sin(ph * 1.51 + 3 * np.sin(q * 60)) + filt(noise(1.55), 1800, 6000) * .5) * e, .055, -.2)
def souffle(d, lo, hi): z = T(d); return filt(noise(d), lo, hi) * np.exp(-z * 5 / d) * np.minimum(1, z / .01)
def cloc(f=130): z = T(.3); return (np.sin(2 * np.pi * f * z) + .5 * np.sin(2 * np.pi * f * 2.7 * z)) * np.exp(-z * 22) + filt(noise(.3), 800, 5000) * np.exp(-z * 60) * .5
put(fx, K["arret"], cloc(70), .5); put(fx, K["arret"] + .08, souffle(.6, 1500, 9000), .16); put(fx, K["ouvre"], souffle(.7, 900, 7000), .2); put(fx, K["ouvre"] + .45, cloc(), .25); put(fx, K["ferme"], souffle(.4, 900, 7000), .15); put(fx, K["ferme"] + .33, cloc(90), .5)
for k in range(7): put(fx, 12 + k * .17, cloc(95), .10)
for k in range(12): put(fx, K["rat"] + .1 + k * .12, filt(noise(.03), 2500, 9000) * np.exp(-T(.03) * 150), .07, -.8 + k * .14)
for k in range(3): z = T(.07); put(fx, 1.72 + k * .11, np.sin(2 * np.pi * (3300 * z + 5000 * z * z)) * np.sin(np.pi * z / .07), .035, .3)
for u in (.9, 2.1, 3.3, 8.6, 9.3, 15.9, 16.45, 17.75): z = T(.18); put(fx, u, np.sin(2 * np.pi * (900 * z + 2600 * z * z)) * np.exp(-z * 34), .07, rg.uniform(-.7, .7))
for u, a in ((16.55, .3), (16.62, .2)): put(fx, u, filt(noise(.05), 1500, 8000) * np.exp(-T(.05) * 110) + np.sin(2 * np.pi * 1300 * T(.05)) * np.exp(-T(.05) * 90) * .6, a)
z = T(.55); put(fx, 16.92, filt(np.sign(np.sin(2 * np.pi * np.cumsum(38 + 60 * z + 9 * np.sin(z * 31)) / SR)), 300, 2600) * np.sin(np.pi * z / .55), .07)
put(fx, K["noir"], cloc(60), .5); put(fx, K["noir"], filt(noise(.08), 1500, 9000) * np.exp(-T(.08) * 60), .3)
z = T(.9); put(fx, 17.3, filt(noise(.9), 400, 1900) * np.sin(np.pi * z / .9) ** 2, .05); put(fx, 18.0, kick(), .35)

def tunnel(x, d=2.6):
    L = len(x) + int(d * SR); o = np.zeros_like(x)
    for c in range(2): ir = filt(noise(d) * np.exp(-T(d) * 2.6), 120, 3200); o[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], L) * np.fft.rfft(ir, L), L)[:len(x)]
    return o / 70
gui *= .62; bat *= 1.55; r = lambda x, a, c: round(float(20 * np.log10(np.sqrt((x[int(a * SR):int(c * SR)] ** 2).mean()) + 1e-9)), 1)
m = (gui + tunnel(gui) * .35 + bat + tunnel(bat) * .3 + fx + tunnel(fx) * .8)[:N]; m = np.tanh(m * 1.5) * np.interp(np.arange(N) / SR, [0, 4.3, 4.5, 15.6, 16, D], [1.9, 1.9, 1, 1, 1.6, 1.6])[:, None]; m += np.stack([filt(noise(D), 1000, 9000)] * 2, 1) * .0025
m[int(18.35 * SR):] *= np.linspace(1, 0, N - int(18.35 * SR))[:, None]
print('riff : guitare', r(gui, 12, 15), 'batterie', r(bat, 12, 15), '| mix : intro', r(m, .3, 2.6), 'riff', r(m, 12, 15), 'silence', r(m, 9, 9.7), 'choc', r(m, 11, 11.5))
sf.write(R + "/brut.wav", m, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/brut.wav", "-af", "volume=-6dB,alimiter=limit=0.70:attack=3:release=60:level=false", "-ar", "48000", R + "/son.wav"], check=True); os.remove(R + "/brut.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son.wav", "-b:a", "160k", R + "/son.mp3"], check=True)
