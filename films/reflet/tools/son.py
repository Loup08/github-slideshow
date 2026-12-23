"""Bande-son du REFLET, façon vieille console : ondes carrées, triangle, bruit, bips de texte. Usage : python tools/son.py
Les temps (T) et les dialogues (DIT) sont lus dans film.js."""
import os, re, subprocess, sys
import numpy as np, soundfile as sf
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(R, "../terminus/tools"))
import outils
SR = 48000; mus, fx = np.zeros((64 * SR, 2)), np.zeros((64 * SR, 2)); T, noise, hz, put, filt = outils.T, outils.noise, outils.hz, outils.put, outils.filt
src = open(R + "/film.js").read(); K = {k: float(v) for k, v in re.findall(r"(\w+):([\d.]+)", re.search(r"T=\{(.*?)\}", src).group(1))}; D = float(re.search(r"const D=([\d.]+)", src).group(1)); N = int(D * SR); VIT = float(re.search(r"VIT=(\d+)", src).group(1))
DIT = [(float(a), float(b), [x.replace("\\'", "'") for x in re.findall(r"'((?:\\'|[^'])*)'", l)]) for a, b, l in re.findall(r"\[([\d.]+),([\d.]+),\[((?:'(?:\\'|[^'])*',?)+)\]\]", re.search(r"DIT=(.*?);\n", src).group(1))]
def carre(f, d, w=.5, vib=0): z = T(d); ph = np.cumsum(np.broadcast_to(np.asarray(f, float), z.shape) * (1 + vib * np.sin(2 * np.pi * 5.5 * z) * (z > .15))) / SR; return np.where(ph % 1 < w, 1., -1.)
def tri(f, d): ph = np.cumsum(np.broadcast_to(np.asarray(f, float), T(d).shape)) / SR; return np.round((4 * np.abs(ph % 1 - .5) - 1) * 7) / 7
def bruit(d, tenue=6): return np.repeat(outils.rg.uniform(-1, 1, int(d * SR) // tenue + 2), tenue)[:int(d * SR)]
def note(u, m, d, g=.06, w=.25, pan=0., vib=.004): z = T(d); put(mus, u, filt(carre(hz(m), d, w, vib), 0, 7000) * np.minimum(1, z / .004) * np.exp(-z * 2.2 / d) * np.clip((d - z) / .02, 0, 1), g, pan)
def basse(u, m, d, g=.16): z = T(d); put(mus, u, tri(hz(m), d) * np.clip((d - z) / .03, 0, 1), g)
def coup(u, g=.5): z = T(.35); put(fx, u, tri(40 + 160 * np.exp(-z * 26), .35) * np.exp(-z * 9), g)
def choc(u, g=.3, d=.5, tenue=9): z = T(d); put(fx, u, bruit(d, tenue) * np.exp(-z * 5 / d), g); coup(u, g * 1.6)
def monte(u, d, a, b, g=.06): z = T(d); put(fx, u, carre(a * (b / a) ** (z / d), d, .25) * (z / d) ** 1.5, g)
# --- bips de texte : une voix par humeur
for a, b, L in DIT:
    s = "".join(L); f = 330 if "LUI" in s or "REFLET" in s or "TOUCHE" in s else 520
    for i, ch in enumerate(s):
        u = a + .12 + (i + 1) / VIT
        if ch not in " .,'" and i % 2 == 0 and u < b: z = T(.035); put(fx, u, carre(f * (1 + .06 * (ord(ch) % 5)), .035, .5) * np.exp(-z * 30), .075)
    z = T(.05); put(fx, a, carre(880, .05, .25) * np.exp(-z * 40), .06)
for a, s, c in ((K["sourit"] + .45, "IL RIT", 200), (K["pastoi"], "PAS TOI", 300)):
    for i in range(len(s)): z = T(.06); put(fx, a + (i + 1) / 16, carre(c, .06) * np.exp(-z * 22), .13)
# --- boîte à musique : une berceuse, juste au début, qui se détraque
b = .5; M = (69, 72, 76, 74, 72, 71, 72, 69, 65, 69, 72, 71, 69, 68, 64, 68); BA = (45, 45, 41, 40)
for i in range(int((K["duo"] - .2) / b)):
    u = .2 + i * b; det = 0 if u < K["suit1"] else .35 * np.sin(i * 1.7)
    if u > K["tilt3"] + .3: break
    note(u, M[i % 16] + det, .48, .065, .25, .25); note(u + .012, M[i % 16] + 12 + det * 1.5, .3, .02, .5, -.4)
    if i % 4 == 0: basse(u, BA[(i // 4) % 4], 1.9, .13)
note(K["regarde"], 87, .5, .05, .125); note(K["regarde"], 88, .5, .05, .125)
z = T(K["releve"] - K["eau"]); put(fx, K["eau"], filt(bruit(len(z) / SR + .001, 3)[:len(z)], 900, 6000) * np.clip(z / .1, 0, 1) * np.clip((z[-1] - z) / .2, 0, 1), .06)
def goutte(u): z = T(.09); put(fx, u, np.sin(2 * np.pi * (700 * z + 5200 * z * z)) * np.exp(-z * 38), .11, .1)
for u in np.arange(1.45, 3.3, 1.1): goutte(u)
for u in (6.95, *np.arange(22.35, 35.5, 1.1)): goutte(float(u))
# --- le retard : le reflet bouge avec un son à lui ; puis plus de musique du tout
for u in (K["tilt1"], K["tilt2"], K["tilt3"]): z = T(.14); put(fx, u, filt(bruit(.14, 2), 500, 3000) * np.sin(np.pi * z / .14), .09)
for u in (K["suit1"], K["suit2"]): note(u, 50, .3, .09, .125); note(u, 56, .3, .06, .125)
choc(K["tilt3"] + .35, .10, .4)
# --- il rit
u = K["sourit"] + .33; choc(u, .34, .7); d = K["coupe"] - u; z = T(d)
for m, w in ((37, .5), (43, .25), (49.4, .125)): put(mus, u, filt(carre(hz(m), d, w, .012), 40, 3800) * np.clip((d - z) / .05, 0, 1) * (.75 + .25 * np.sign(np.sin(2 * np.pi * 8 * z))), .07)
for i in range(22):
    if u + .12 + i * .15 < K["coupe"]: note(u + .1 + i * .15, (73, 72, 70, 67)[i % 4] + (i // 8), .1, .06, .5, (-1) ** i * .4)
# --- le noir, le miroir vide
z = T(.5); put(fx, K["coupe"], carre(300 * np.exp(-z * 7) + 30, .5, .5) * np.exp(-z * 6), .22); choc(K["vide"], .16, .3)
def drone(u, d, m, g=.05):
    z = T(d); e = np.clip(z / .6, 0, 1) * np.clip((d - z) / .15, 0, 1)
    for k, p in ((0, -.5), (.09, .5), (6.02, 0)): put(mus, u, filt(carre(hz(m + k), d, .5), 30, 500, 3) * e, g * .45, p)
drone(K["vide"], K["saisit"] - K["vide"], 33, .09)
for i, m in enumerate((69, 72, 76, 75)): note(23 + i * .9, m, .8, .04, .125)
for i in range(9): coup(K["bras"] + i * .5, .16 + .02 * i); coup(K["bras"] + .16 + i * .5, .08 + .012 * i)
u = K["touche"]
for i, m in enumerate((81, 88, 93, 100)): note(u + i * .07, m, .7, .05, .5, (-1) ** i * .5)
monte(30.0, 1.0, 110, 880, .07)
# --- saisi, tiré : poursuite en croches
choc(K["saisit"], .42, .8); k = 0; pas = .125
while K["saisit"] + .1 + k * pas < K["avale"]:
    u = K["saisit"] + .1 + k * pas; note(u, (45, 45, 57, 45, 48, 45, 51, 50)[k % 8] + (k // 16), .11, .085, .25, (-1) ** k * .3); 
    if k % 2 == 0: basse(u, (33, 33, 36, 39)[(k // 4) % 4], .11, .17)
    if k % 4 == 0: coup(u, .42)
    if k % 4 == 2: z = T(.12); put(fx, u, bruit(.12, 4) * np.exp(-z * 28), .16)
    k += 1
monte(K["tire"] + .2, K["avale"] - K["tire"] - .2, 120, 1400, .07); choc(K["avale"], .35, .5)
for i, m in enumerate((88, 81, 76, 69, 57)): note(K["avale"] + .06 + i * .07, m, .3, .05, .5)
# --- enfermé : tout est étouffé, les poings tapent
drone(K["dedans"], K["fin"] - K["dedans"], 30, .10)
for i in range(int((K["autre"] - K["dedans"]) * 5)): coup(np.ceil(K["dedans"] * 5) / 5 + i * .2, .34)
z = T(1.45)
for u in (38.0, 39.9, 41.8): put(fx, u, filt(carre(520 * 2 ** (.25 * np.sin(2 * np.pi * 7 * z) - z * .3), 1.45, .25) + bruit(1.45, 5) * .4, 100, 700, 4) * np.sin(np.pi * z / 1.45) ** .5, .16)
for i in range(6): note(K["autre"] + .2 + i * b, M[i], .48, .045, .25)
choc(K["rouge"], .3, .6)
for i in range(18): note(K["rouge"] + .1 + i * .15, (73, 72, 70, 67)[i % 4] - 12, .1, .045, .5, (-1) ** i * .4)
# --- fin : sa berceuse, une octave plus bas ; clic
for i in range(3): basse(K["fin"] + i * .6, (57, 60, 64)[i], .55, .14)
for i in range(int((K["noir"] - K["fin"]) * 6)): coup(K["fin"] + i / 6, .06)
choc(K["tourne"] + .1, .26, .5); z = T(.03); put(fx, K["clic"], bruit(.03, 2) * np.exp(-z * 120), .5); put(fx, K["clic"] + .05, bruit(.03, 3) * np.exp(-z * 120), .3)
for i, m in enumerate((69, 72, 76, 75, 72, 71, 68)): note(55.0 + i * .55, m, .54, .04, .125)
drone(K["toi"], K["claque"] - K["toi"], 30, .12); monte(K["toi"], K["claque"] - K["toi"] - .03, 60, 1200, .06); choc(K["claque"], .9, .9); d = K["coupe2"] - K["claque"]; z = T(d)
for m, w in ((31, .5), (37, .25), (43.4, .125), (85, .125), (86, .125)): put(mus, K["claque"], filt(carre(hz(m), d, w, .02), 40, 5000), .10)
def piece(x, d=.9):
    L = len(x) + int(d * SR); o = np.zeros_like(x)
    for c in range(2): ir = filt(noise(d) * np.exp(-T(d) * 7), 250, 4500); o[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], L) * np.fft.rfft(ir, L), L)[:len(x)]
    return o / 60
m = (mus * .9 + fx + piece(mus + fx) * .5)[:N]; t = np.arange(N) / SR; m += (filt(np.sign(np.sin(2 * np.pi * 100 * t)), 90, 2500) * .006 * ((t < K["coupe"]) | (t > K["vide"]) & (t < K["dedans"]) | (t > K["autre"]) & (t < K["clic"])))[:, None]
m = np.tanh(m * 2.1); m[int(K["coupe2"] * SR):] *= np.exp(-np.arange(N - int(K["coupe2"] * SR)) / SR * 22)[:, None]
r = lambda a, c: round(float(20 * np.log10(np.sqrt((m[int(a * SR):int(c * SR)] ** 2).mean()) + 1e-9)), 1)
print(len(DIT), "dialogues |", *(f"{n} {r(a, c)}" for n, a, c in (("berceuse", 0, 10), ("vide pré-rire", 14.8, 17), ("rire", 17.7, 21), ("miroir vide", 22, 28), ("tiré", 31, 35.7), ("silence", 36.4, 37.3), ("dedans", 37.5, 43), ("chez lui", 46.3, 49), ("noir", 55, 58.9), ("claque", 60.2, 61.5))))
sf.write(R + "/brut.wav", m, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/brut.wav", "-af", "volume=-1.5dB,alimiter=limit=0.52:attack=3:release=60:level=false", "-ar", "48000", R + "/son.wav"], check=True); os.remove(R + "/brut.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son.wav", "-b:a", "160k", R + "/son.mp3"], check=True)
