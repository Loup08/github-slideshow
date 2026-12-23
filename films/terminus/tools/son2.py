"""Bande-son de TERMINUS, partie 2. Usage : python tools/son2.py   (temps lus dans partie-2.js)"""
import os, re, subprocess
import numpy as np, soundfile as sf
from outils import *
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(R + "/partie-2.js").read()
K = {k: float(v) for k, v in re.findall(r"(\w+):([\d.]+)", re.search(r"T2=\{(.*?)\}", src).group(1))}; D = float(re.search(r"D2=([\d.]+)", src).group(1)); N = int(D * SR)
C = [float(x) for x in re.search(r"COUPS=\[(.*?)\]", src).group(1).split(",")]; POSES = [float(x) for x in re.findall(r"\[(\d+\.\d+),\[\d", re.search(r"POSES=(.*?);", src).group(1))]
def claire(t, m, g=.2):
    for c, s in ((-.11, -.4), (.09, .4)): x = filt(corde(m + c, 2.6, .9975), 90, 3000, 3); put(gui, t, x * np.clip((2.6 - T(2.6)) / .4, 0, 1), g, s)
def os_(t, g=.3):  # articulation qui craque : une rafale de petits claquements
    for k in range(7): z = T(.03); put(fx, t + k * .021 + rg.uniform(0, .012), filt(noise(.03), 700, 6000) * np.exp(-z * 190) + np.sin(2 * np.pi * rg.uniform(500, 1400) * z) * np.exp(-z * 160) * .7, g * rg.uniform(.4, 1), rg.uniform(-.3, .3))
def cloc(f=130): z = T(.3); return (np.sin(2 * np.pi * f * z) + .5 * np.sin(2 * np.pi * f * 2.7 * z)) * np.exp(-z * 22) + filt(noise(.3), 800, 5000) * np.exp(-z * 60) * .5
def grince(t, d, a, b, g): z = T(d); put(fx, t, filt(np.sign(np.sin(2 * np.pi * np.cumsum(a + (b - a) * z / d + 9 * np.sin(z * 31)) / SR)), 300, 2600) * np.sin(np.pi * z / d), g)
# --- dans l'étui : souffle, puis les mains
for u in (.15, 1.0): z = T(.7); put(fx, u, filt(noise(.7), 350, 1700) * np.sin(np.pi * z / .7) ** 2, .16)
for i in range(4): put(fx, 1.3 + i * .035, cloc(420), .10, -.4)
for u in (K["bras1"], K["bras2"]): os_(u, .35); os_(u + .3, .25); put(fx, u + .6, cloc(85), .5, -.5 if u < 2 else .5); claire(u + .6, 38 if u < 2 else 39, .15)
grince(1.6, 1.4, 40, 95, .09)
# --- la créature se déplie ; une corde grave monte d'un cran à chaque pose
for i, u in enumerate(POSES):
    os_(u, .4); os_(u + .12, .3); put(fx, u + .1, cloc(70), .3 + i * .05, rg.uniform(-.4, .4))
    x = np.tanh(corde(26 + i, 1.1, .999) * 5); put(gui, u + .1, filt(x, 40, 900, 4) * np.clip((1.1 - T(1.1)) / .3, 0, 1), .16)
put(bat, 6.05, kick(), .4)
# --- le visage : les mécaniques tournent, puis le cri
z = T(1.7); put(gui, 5.8, filt(np.sin(2 * np.pi * np.cumsum(90 * 2 ** (z / 1.7 * 1.6)) / SR + 3 * np.sin(2 * np.pi * 23 * z)), 80, 3000) * (z / 1.7) ** 2, .10)
for k in range(10): put(fx, K["visage"] + .03 + k * .062, filt(noise(.02), 1800, 7000) * np.exp(-T(.02) * 220), .16, (-1) ** k * .5)
d = 1.25; z = T(d); f = 330 * 2 ** (np.interp(z, [0, .12, .5, d], [-.8, .35, .2, -.35]) + .03 * np.sin(2 * np.pi * 7 * z) * (z > .2)); ph = 2 * np.pi * np.cumsum(f) / SR
cri = sum(np.sin(ph * r + 2 * np.sin(ph * .5)) for r in (1, 1.498, 2.03)) + filt(noise(d), 700, 3500) * .9; cri = np.tanh(ampli(cri, 6) * 1.6) * np.minimum(1, z / .03) * np.clip((d - z) / .12, 0, 1)
for s in (-1, 1): put(gui, K["bouche"] + .03 + (s > 0) * .011, cri, .24, .6 * s)
put(bat, K["bouche"], kick(), .7); put(bat, K["bouche"], cym(1.6), .14)
for j in range(3): put(bat, C[0] - .3 + j * .1, snare(), .16 + j * .06)
# --- le riff : un accord par coup visible à l'image
for i, c in enumerate(C):
    fin = C[i + 1] if i + 1 < len(C) else K["corde"]; n = (26, 26, 26, 29, 32, 31, 32, 26, 26, 26, 34)[i]; mute = fin - c < .2; d = min(fin - c, 1.0)
    gt(c, n, d, .2, mute); put(bat, c, filt(np.tanh(corde(n, d + .05, .998) * 4), 30, 420, 4), .24); put(bat, c, kick(), .55)
    if i in (0, 4, 7, 10): put(bat, c, cym(1.5), .16, .3)
b = (C[7] - C[0]) / 4
for k in range(int((K["corde"] - C[0]) / b * 2) + 1):
    t = C[0] + k * b / 2
    if t < K["corde"] - .05:
        put(bat, t, ferme(), .10, -.35)
        if k % 4 == 2: put(bat, t, snare(), .36, .05)
# --- la corde casse : un claquement, un sifflement qui tombe, puis presque rien
c = K["corde"]; z = T(.7); put(gui, c, np.sin(2 * np.pi * np.cumsum(2600 * np.exp(-z * 4) + 90) / SR) * np.exp(-z * 6), .3); put(fx, c, filt(noise(.06), 1500, 11000) * np.exp(-T(.06) * 90), .6)
for u in (13.45, 13.75): os_(u, .35); put(fx, u + .1, cloc(60), .4)
z = T(.6); put(fx, K["enfile"], filt(noise(.6), 200, 2200) * (z / .6) ** 1.5 * np.clip((.6 - z) / .05, 0, 1), .4); put(bat, K["enfile"] + .58, kick(), .5)
for u, s in ((K["trait1"], -.5), (K["trait2"], .5)):  # la croix : deux coups de fouet
    z = T(.16); put(fx, u - .06, filt(noise(.16), 900, 9000) * (z / .16) ** 2, .25, s); put(fx, u + .09, filt(noise(.12), 300, 5000) * np.exp(-T(.12) * 40), .6, -s); put(bat, u + .09, snare(), .3); x = filt(corde(50 if s < 0 else 49, 1.2, .997), 90, 3000, 3); put(gui, u + .09, x * np.clip((1.2 - T(1.2)) / .3, 0, 1), .25, s)
# --- retour à la première image de la partie 1 : le même motif
for u, m in zip((16.35, 16.88, 17.41, 17.94), (38, 53, 57, 56)): claire(u, m)
grince(K["clac"] - .4, .38, 95, 45, .08); put(fx, K["clac"], cloc(110), .5)
# --- le lieu
t = np.arange(N) / SR; I = np.where(t < K["allume"], 0., 1.); f0 = lambda s: [(float(a), float(b)) for a, b in re.findall(r"\[(\.?[\d.]+),([\d.]+)\]", s)]
for a, c in f0(re.search(r"for\(const\[a,b\]of\[(.*?)\]\)if", src).group(1)): I[(t > a) & (t < c)] = .15; put(fx, c, filt(noise(.03), 2000, 9000) * np.exp(-T(.03) * 120), .14)
fin = (t < 18.95).astype(float); fx[:N] += ((filt(np.sign(np.sin(2 * np.pi * 100 * t)) * .5 + np.sin(2 * np.pi * 200 * t) + noise(D) * .12, 90, 4200) * I * .03 + filt(noise(D), 40, 260) * .05) * fin)[:, None]
fx[:N] += (filt(noise(D), 28, 170) * np.clip((t - K["gronde"]) / 1.4, 0, 1) ** 1.5 * fin * .6)[:, None]
put(fx, 18.95, cloc(60), .5)
for u in (.6, 3.6, 13.6, 14.95, 16.6, 18.4): z = T(.18); put(fx, u, np.sin(2 * np.pi * (900 * z + 2600 * z * z)) * np.exp(-z * 34), .07, rg.uniform(-.7, .7))
gui *= .62; bat *= 1.55; m = (gui + tunnel(gui) * .35 + bat + tunnel(bat) * .3 + fx + tunnel(fx) * .8)[:N]
m = np.tanh(m * 1.5) * np.interp(t, [0, 7.4, 7.55, 13.2, 13.5, D], [1.8, 1.8, 1, 1, 1.7, 1.7])[:, None]; m += np.stack([filt(noise(D), 1000, 9000)] * 2, 1) * .0025
q = int((D - .12) * SR); m[q:] *= np.linspace(1, 0, N - q)[:, None]
r = lambda a, c: round(float(20 * np.log10(np.sqrt((m[int(a * SR):int(c * SR)] ** 2).mean()) + 1e-9)), 1)
print("étui", r(.2, 3.3), "dépliage", r(3.4, 6.8), "cri", r(7.6, 8.7), "riff", r(8.9, 13), "croix", r(14.7, 16.1), "fin", r(16.2, 18.9), "| poses", POSES)
sf.write(R + "/brut.wav", m, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/brut.wav", "-af", "volume=-5dB,alimiter=limit=0.70:attack=3:release=60:level=false", "-ar", "48000", R + "/son-2.wav"], check=True); os.remove(R + "/brut.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son-2.wav", "-b:a", "160k", R + "/son-2.mp3"], check=True)
