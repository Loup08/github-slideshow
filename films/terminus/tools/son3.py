"""Bande-son de TERMINUS, partie 3. Usage : python tools/son3.py   (temps lus dans partie-3.js, annonces dans voix/)"""
import os, re, subprocess
import numpy as np, soundfile as sf
import outils
SR = outils.SR; outils.gui, outils.bat, outils.fx = (np.zeros((62 * SR, 2)) for _ in range(3))
from outils import *
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(R + "/partie-3.js").read()
K = {k: float(v) for k, v in re.findall(r"(\w+):([\d.]+)", re.search(r"T3=\{(.*?)\}", src).group(1))}; D = float(re.search(r"D3=([\d.]+)", src).group(1)); N = int(D * SR); t = np.arange(N) / SR
def claire(u, m, g=.15, d=2.6):
    for c, s in ((-.11, -.4), (.09, .4)): x = filt(corde(m + c, d, .9975), 90, 3000, 3); put(gui, u, x * np.clip((d - T(d)) / .4, 0, 1), g, s)
def cloc(f=130): z = T(.3); return (np.sin(2 * np.pi * f * z) + .5 * np.sin(2 * np.pi * f * 2.7 * z)) * np.exp(-z * 22) + filt(noise(.3), 800, 5000) * np.exp(-z * 60) * .5
def montee(u, d, a, b, g): z = T(d); put(gui, u, filt(np.sin(2 * np.pi * np.cumsum(a * (b / a) ** (z / d)) / SR + 3 * np.sin(2 * np.pi * 23 * z)), 80, 3500) * (z / d) ** 2, g)
def cri(u, d, f0, g):
    z = T(d); f = f0 * 2 ** (np.interp(z, [0, .1, .5 * d, d], [-.8, .35, .2, -.4]) + .03 * np.sin(2 * np.pi * 7 * z)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * r + 2 * np.sin(ph * .5)) for r in (1, 1.498, 2.03)) + filt(noise(d), 700, 3500) * .9; x = np.tanh(ampli(x, 6) * 1.6) * np.minimum(1, z / .03) * np.clip((d - z) / .15, 0, 1)
    for s in (-1, 1): put(gui, u + (s > 0) * .011, x, g, .6 * s)
def nappe(u, d, m, g):  # grappe de notes qui frottent, pour l'attente
    z = T(d); e = np.sin(np.pi * np.clip(z / d, 0, 1)) ** .7
    for i, c in enumerate((0, 1.06, 6.1, 12.9)): put(gui, u, filt(np.sign(np.sin(2 * np.pi * hz(m + c) * z + 2 * np.sin(2 * np.pi * (.13 + i * .07) * z))), 60, 420 + i * 130, 3) * e, g / 9, (-1) ** i * .6)
def carillon(u, notes, g=.12):
    for i, m in enumerate(notes): z = T(1.3); put(fx, u + i * .34, (np.sin(2 * np.pi * hz(m) * z) + .3 * np.sin(2 * np.pi * hz(m) * 2.01 * z)) * np.exp(-z * 3.2) * np.minimum(1, z / .004), g)
def annonce(n, u, g=.5, grave=1.):
    x, sr = sf.read(f"{R}/voix/{n}.wav"); L = len(x) / sr * grave; x = np.interp(np.arange(int(L * SR)) / SR / grave, np.arange(len(x)) / sr, x)
    x = np.tanh(filt(x, 380, 3300, 8) * 3.2) * .6 + filt(noise(len(x) / SR + .001)[:len(x)], 800, 3000) * .015; put(voix, u, x, g); put(voix, u + .13, x, g * .22, .6); return L
voix = np.zeros((62 * SR, 2))
# --- le wagon
carillon(.12, (76, 72)); l0 = annonce("terminus", .85); b = 60 / 76
for i, m in enumerate((38, 53, 57, 56, 38, 53, 60, 56, 38, 53, 57)): claire(.3 + i * b, m, .11)
z = T(.5); put(fx, K["reveil"], filt(noise(.5), 500, 2400) * np.sin(np.pi * z / .5) ** 2, .22); put(bat, K["reveil"], kick(), .3)
# --- le plan : un tic par gare, puis le trait qui se gratte tout seul
for u in (K["plan"], 9.9, K["term"]): put(fx, u, np.sin(2 * np.pi * 880 * T(.12)) * np.exp(-T(.12) * 30), .16); put(fx, u, cloc(240), .16)
nappe(K["term"], 7.4, 26, .16); z = T(2.45); e = np.repeat(rg.random(int(2.45 * 22) + 1), SR // 22)[:len(z)] ** .6; put(fx, K["suite"], filt(noise(2.45), 1700, 7500) * filt(e, 0, 60) * np.minimum(1, z / .05), .26, .1); grz = np.sin(2 * np.pi * np.cumsum(1900 + 500 * filt(e, 0, 30)) / SR) * filt(e, 0, 40); put(fx, K["suite"], grz, .035, -.2)
for i in range(9): z = T(.14); put(fx, K["nom"] + i * .122, filt(noise(.14), 1300, 6500) * np.sin(np.pi * z / .14), .34, -.4 + i * .1)
put(bat, K["nom"] + 1.1, kick(), .7); gt(K["nom"] + 1.1, 26, 1.3, .13)
# --- les coupures : le courant tombe, silence, puis un coup quand la lumière revient
CP = [(float(K[a]), float(d)) for a, d in re.findall(r"\[T3\.(n\d),([.\d]+)\]", re.search(r"COUPURES=(.*?);", src).group(1))]
for i, (u, d) in enumerate(CP):
    z = T(.3); put(fx, u, np.sin(2 * np.pi * np.cumsum(180 * np.exp(-z * 9)) / SR) * np.exp(-z * 8), .4); put(fx, u, cloc(70), .3); put(bat, u + d, kick(), .55 + .1 * i); put(fx, u + d, filt(noise(.03), 2000, 9000) * np.exp(-T(.03) * 120), .2); put(gui, u + d, filt(np.tanh(corde(26 + i, 2, .999) * 5), 40, 700 + 150 * i, 4) * np.clip((2 - T(2)) / .5, 0, 1), .16 + .02 * i); claire(u + d, (57, 56, 63, 62)[i], .12)
nappe(K["n2"], 7.6, 27, .2)
u = K["n1"]; k = 0  # un cœur, de plus en plus vite
while u < K["course"] - .3: put(bat, u, kick(), .13 + .009 * (u - K["n1"])); put(bat, u + .17, kick(), .08 + .006 * (u - K["n1"])); u += np.interp(u, [18, 31], [1.05, .46])
for i in range(6): z = T(.5); put(fx, K["yeux"] + i * .22, (np.sin(2 * np.pi * hz(86 + i) * z) + np.sin(2 * np.pi * hz(86.7 + i) * z)) * np.exp(-z * 7), .035, (-1) ** i * .6)
# --- l'oreille : un souffle, un murmure, puis plus rien avant le départ
for i in range(4): z = T(.55); put(fx, K["visage"] + .1 + i * .52, filt(noise(.55), 500, 2300) * np.sin(np.pi * z / .55) ** 2, .16 + .03 * i, -.2)
z = T(2.0); put(fx, 28.7, filt(noise(2.0), 1800, 6000) * np.abs(filt(rg.standard_normal(len(z)), 0, 9)) * 26 * (z / 2), .09, .8)
montee(29.2, 1.0, 70, 520, .10); put(bat, 30.1, kick(), .8); put(bat, 30.1, cym(1.0), .12); cri(30.12, .75, 420, .10)
for j in range(4): put(bat, K["course"] - .42 + j * .105, snare(), .16 + j * .06)
# --- la course : rapide, sale, en ré grave
b = 60 / 168; k = 0; motif = (26, 26, 26, 29, 26, 26, 32, 31); fin = K["cabine"]
put(bat, K["course"], cym(), .2)
while K["course"] + k * b / 2 < fin - .05:
    u = K["course"] + k * b / 2; mes = k // 16; h = 0 if u < K["face"] else 3 if u < K["course2"] else 1
    if k % 2 == 0: 
        n = motif[(k // 2) % 8] + h; tenu = (k // 2) % 8 in (3, 6, 7); d = min(b * (1 if tenu else .55), fin - u); gt(u, n, max(d, .08), .17, not tenu); put(bat, u, filt(np.tanh(corde(n, b + .05, .998) * 4), 30, 420, 4), .22)
    if k % 4 != 3: put(bat, u, kick(), .40)
    if k % 4 == 2: put(bat, u, snare(), .32, .05)
    put(bat, u, ferme() if k % 16 else cym(1.2, 4), .11 if k % 16 else .15, -.35); k += 1
for u in (K["face"], K["course2"]): put(bat, u, cym(1.6), .2, .3); cri(u + .05, .9, 300 if u < 37 else 360, .13)
for i in range(int((K["porte"] - K["course"]) / .273)): u = K["course"] + i * .273; z = T(.09); put(fx, u, filt(noise(.09), 200, 2400) * np.exp(-z * 45), .26, .2)
for i in range(4): put(fx, K["porte"] + .1 + i * .2, cloc(90), .55)
# --- la cabine : tout se suspend, puis la gueule
put(fx, K["cabine"], cloc(55), .8); nappe(K["cabine"], 5.0, 23, .7)
for i in range(9): put(gui, K["cabine"] + .5 + i * .5, filt(np.tanh(corde(26 + (i % 3 == 2), 1.0, .998) * 4), 40, 900, 4) * np.clip((1 - T(1.)) / .3, 0, 1), .10 + .008 * i, (-1) ** i * .4)
montee(K["cotes"], K["gueule"] - K["cotes"], 60, 300, .14); d = K["avale"] - K["gueule"]; put(bat, K["gueule"], kick(), .8)
i = 0; u = K["gueule"]
while u < K["avale"] - .3: gt(u, 24 + (i % 2), min(.9, K["avale"] - u), .12 + .02 * i); put(bat, u, kick(), .7); put(bat, u, cym(1.0), .12); u += .62; i += 1
z = T(d); x = filt(noise(d), 60, 900) * (z / d) ** 2; put(fx, K["gueule"], x, .9); cri(K["avale"] - 2.3, 2.25, 150, .2)
u = K["avale"]; put(fx, u - .05, cloc(48), 1.1); put(bat, u - .05, kick(), .9)
# --- quai zéro
carillon(K["ding"], (69, 63), .13); z = T(1.0); put(fx, K["lumiere"], filt(noise(1.0), 60, 400) * np.sin(np.pi * z) ** 2, .1); claire(K["lumiere"] + .2, 38)
annonce("prochain", K["lumiere"] + 1.0, .5, 1.06); claire(K["lumiere"] + 1.8, 53); claire(K["leve"], 57); put(bat, K["leve"], kick(), .6); put(gui, K["leve"], filt(np.tanh(corde(26, 2.8, .9992) * 5), 40, 900, 4) * np.clip((2.8 - T(2.8)) / .6, 0, 1), .22)
annonce("chez-toi", K["leve"] + 1.05, .55, 1.22); claire(K["leve"] + 1.3, 56); nappe(K["leve"], 3.3, 26, .2)
put(fx, K["noir"], cloc(60), .6); put(bat, K["noir"], kick(), .5); put(fx, 59.3, cloc(200), .25)
# --- le lieu : roulement, joints de rail, néon
I = np.ones(N); 
for u, d in CP: I[(t > u) & (t < u + d)] = 0
I[(t > K["plan"]) & (t < K["retour"])] = .5; I[(t > K["avale"]) & (t < K["lumiere"])] = 0; I[t > K["noir"]] = 0
rl = np.interp(t, [0, .3, 3.4, 4.1, 5, 17, 31, 32, 42, 46, 49.9, 50, 60], [.5, .7, .55, .32, .8, .8, .9, 1.1, 1.1, 1.2, 1.6, 0, 0]); v = np.interp(t, [0, 3.4, 4.1, 5, 31, 32, 50, 60], [2.6, 1.8, 1.1, 2.6, 2.8, 4, 6, 0]); cl = np.maximum(0, np.sin(2 * np.pi * np.cumsum(v) / SR)) ** 14
fx[:N] += ((filt(noise(D), 28, 150) * .55 + filt(noise(D), 250, 1900) * cl * .30) * rl * .34)[:, None]
fx[:N] += (filt(np.sign(np.sin(2 * np.pi * 100 * t)) * .5 + np.sin(2 * np.pi * 200 * t) + noise(D) * .12, 90, 4200) * I * .022)[:, None]; fx[:N] += (filt(noise(D), 40, 260) * .03 * (t < 59.5))[:, None]
z = T(1.6); put(fx, 3.0, np.sin(2 * np.pi * np.cumsum(2100 - 500 * z) / SR + 2 * np.sin(z * 60)) * np.sin(np.pi * z / 1.6) ** 2, .03, .5)
gui *= .62; bat *= 1.5; m = (gui + tunnel(gui) * .35 + bat + tunnel(bat) * .3 + fx + tunnel(fx) * .8)[:N]
v = (voix + tunnel(voix) * 1.0)[:N]; duck = np.ones(N)
for a, c in ((.8, .9 + l0), (53.9, 55.2), (56.5, 58.2)): duck -= .45 * np.clip((t - a) / .1, 0, 1) * np.clip((c - t) / .25, 0, 1)
m = np.tanh((m * duck[:, None] + v) * 1.5) * np.interp(t, [0, 30, 31.2, 42.1, 42.4, 46, 46.4, 50, 51, D], [1.55, 1.45, 1, 1, 1.3, 1.2, 1, 1, 1.7, 1.7])[:, None]; m += np.stack([filt(noise(D), 1000, 9000)] * 2, 1) * .0025
q = int((D - .25) * SR); m[q:] *= np.linspace(1, 0, N - q)[:, None]; r = lambda a, c: round(float(20 * np.log10(np.sqrt((m[int(a * SR):int(c * SR)] ** 2).mean()) + 1e-9)), 1)
rv = lambda x, a, c: round(float(20 * np.log10(np.sqrt((x[int(a * SR):int(c * SR)] ** 2).mean()) + 1e-9)), 1)
print("wagon", r(5, 9), "plan", r(9, 17), "ombres", r(18, 28), "oreille", r(28, 30), "course", r(31.3, 42), "cabine", r(42.3, 46), "gueule", r(46.2, 49.9), "silence", r(50.6, 51.5), "fin", r(53, 58.5), "| voix/fond", [(rv(v, a, c), rv(m, a, c)) for a, c in ((1, 2.8), (54, 55), (56.7, 57.6))])
sf.write(R + "/brut.wav", m, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/brut.wav", "-af", "volume=-6.5dB,alimiter=limit=0.60:attack=3:release=60:level=false", "-ar", "48000", R + "/son-3.wav"], check=True); os.remove(R + "/brut.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son-3.wav", "-b:a", "160k", R + "/son-3.mp3"], check=True)
