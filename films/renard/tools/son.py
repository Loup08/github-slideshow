"""Bande-son du renard : boîte à musique, nappe, pas de papier, grillons. Tout est synthétisé.
Usage : node ../studio/tools/render.js --dir . --sons && python tools/son.py"""
import json, os, subprocess
import numpy as np, soundfile as sf
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 48000
S = json.load(open(R + "/sons.json")); D = S["dur"]; N = int(D * SR); JUMP, LAND, NEZ = S["beats"]
rg = np.random.default_rng(4); mus, fx = np.zeros((N + 5 * SR, 2)), np.zeros((N + 5 * SR, 2))
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rg.standard_normal(int(d * SR)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(b, t, x, g=1., pan=0.):
    i = max(0, int(t * SR)); x = x[:len(b) - i]; a = (pan + 1) * np.pi / 4
    b[i:i + len(x), 0] += x * g * np.cos(a) * 1.41; b[i:i + len(x), 1] += x * g * np.sin(a) * 1.41
def filt(x, lo=0, hi=2e4):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = 1 / np.sqrt(1 + (f / hi) ** 6)
    if lo: m = m / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 6)
    return np.fft.irfft(X * m, len(x))
def boite(m, d=2.2):
    t = T(d); f = hz(m); return sum(np.sin(2 * np.pi * f * r * t) * a * np.exp(-t * q) for r, a, q in ((1, 1, 2.6), (2, .22, 5), (3.01, .16, 8), (6.27, .10, 18))) * np.minimum(1, t / .002)
def pizz(m, d=.5): t = T(d); f = hz(m); return sum(np.sin(2 * np.pi * f * k * t) / k ** 1.4 * np.exp(-t * (7 + 4 * k)) for k in range(1, 6))
def nappe(ms, d):
    t = T(d); e = np.minimum(1, t / .7) * np.minimum(1, (d - t) / .9); x = 0
    for m in ms:
        for c in (-.07, .06): x = x + sum(np.sin(2 * np.pi * hz(m + c) * k * t + k) / k ** 1.8 for k in range(1, 6))
    return x * e
def papier(d, lo=1500, hi=9000):
    n = noise(d); t = T(d); g = np.interp(t, np.linspace(0, d, 14), rg.uniform(.1, 1, 14)); return filt(n, lo, hi) * g * np.sin(np.pi * t / d) ** .6

# --- la course : do majeur, noires pointées sur la foulée ; puis la nuit, lente
b = .27; CH = [(48, 64, 67, 71), (45, 60, 64, 67), (41, 60, 65, 69), (43, 59, 62, 67)]
MEL = [76, 0, 79, 0, 83, 81, 79, 0, 76, 0, 72, 74, 76, 0, 0, 0, 77, 0, 81, 0, 84, 83, 81, 0, 79, 0, 74, 76, 79, 0, 0, 0]
for t, x in ((.15, 88), (.45, 84), (.75, 91), (1.05, 88)): put(mus, t, boite(x), .10, .2)
k = 0; t = 1.35
while t < 9.9:
    c = CH[(k // 8) % 4]; muet = JUMP + .1 < t < LAND - .05
    if not muet:
        if k % 4 == 0: put(mus, t, pizz(c[0], .7), .34)
        if k % 2: put(mus, t, pizz(c[1 + (k // 2) % 3]), .13, .35)
        if k % 8 == 0: put(mus, t, nappe(c[1:], 8 * b + .9), .020)
        m = MEL[k % 32]
        if m: put(mus, t, boite(m), .15 * (1 - max(0, t - 9) * .5), -.15)
    k += 1; t += b
for j, m in enumerate((72, 76, 79, 83, 86, 88)): put(mus, JUMP + .12 + j * .23, boite(m, 3), .11, -.5 + j * .2)
for t, ch, d in ((9.9, (45, 57, 64, 67, 71), 2.4), (12, (41, 57, 60, 64, 69), 2.4), (14, (48, 55, 64, 67, 74), 3.2)): put(mus, t, nappe(ch, d + .6), .026)
for t, m in ((10.3, 79), (10.9, 76), (11.6, 83), (12.3, 81), (12.75, 79), (13.2, 76), (NEZ, 84), (NEZ + .55, 88), (NEZ + 1.1, 91), (NEZ + 1.15, 79)): put(mus, t, boite(m, 3.2), .15, .1)

# --- bruitages
for t, k, g in S["sons"]:
    if k == "pas": x = papier(.075, 900, 6500); q = T(.09); put(fx, t, x, .10 * g, rg.uniform(-.15, .15)); put(fx, t, np.sin(2 * np.pi * 95 * q * (1 - q * 2)) * np.exp(-q * 55), .16 * g)
    if k == "papier": put(fx, t, papier(.3), .06 * g, rg.uniform(-.6, .6))
    if k == "elan": q = T(1.5); put(fx, t - .1, filt(noise(1.5), 250, 3200) * np.sin(np.pi * q / 1.5) ** 2, .16); put(fx, t, papier(.2), .14)
    if k == "chute": q = T(.5); put(fx, t, np.sin(2 * np.pi * (52 * q + 3 * (1 - np.exp(-q * 25)))) * np.exp(-q * 11), .5); put(fx, t, papier(.35), .2)
    if k == "monte": put(fx, t, papier(1.3, 700, 5000), .05)
    if k == "lune": q = T(2.6); put(fx, t, filt(noise(2.6), 120, 900) * np.sin(np.pi * q / 2.6) ** 2, .10)
    if k == "etoile": put(fx, t, boite(84 + [0, 3, 7, 10, 12, 15, 19][g % 7], 1.2), .022, -.8 + 1.6 * (g / 16))
    if k == "nez":
        for j in range(5): put(fx, t + j * .05, boite(96 + [0, 4, 7, 11, 14][j], 1), .025, .2)
for t in np.arange(0.2, NEZ - .3, .13):  # ailes de papier
    put(fx, t, papier(.05, 2500, 9000), .018 * (1 if t < 1.6 or t > 11 else .5), .35)
q = np.arange(N) / SR; cri = sum(np.sin(2 * np.pi * f * q) * (np.sin(2 * np.pi * 27 * q + f) > 0) * (np.sin(2 * np.pi * r * q + f) > .35) for f, r in ((4150, 1.1), (4620, .83)))
fx[:N, 0] += filt(cri, 3000, 6500) * np.clip((q - 10) / 2, 0, 1) * .008; fx[:N, 1] += filt(np.roll(cri, 9000), 3000, 6500) * np.clip((q - 10) / 2, 0, 1) * .008
vent = filt(noise(D), 150, 700) * (1 + .6 * np.sin(q * .9)); fx[:N] += (vent * .018)[:, None]

def salle(x, d=2.2):
    L = len(x) + int(d * SR); o = np.zeros_like(x)
    for c in range(2): ir = filt(noise(d) * np.exp(-T(d) * 3.2), 250, 5500); o[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], L) * np.fft.rfft(ir, L), L)[:len(x)]
    return o / 75
m = (mus + salle(mus) * .8 + fx + salle(fx) * .35)[:N]; m = np.tanh(m * 1.2)
m[-int(.9 * SR):] *= np.linspace(1, 0, int(.9 * SR))[:, None] ** .7
sf.write(R + "/brut.wav", m, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/brut.wav", "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", "48000", R + "/son.wav"], check=True); os.remove(R + "/brut.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son.wav", "-b:a", "160k", R + "/son.mp3"], check=True)
