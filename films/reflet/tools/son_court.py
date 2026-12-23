"""Bande-son de la version courte. Usage : python tools/son_court.py   (montage lu dans court.js)"""
import os, re, subprocess
import numpy as np, soundfile as sf
from console import *
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(R + "/court.js").read()
CO = [tuple(map(float, x)) for x in re.findall(r"\[([\d.]+),([\d.]+),([\d.]+)\]", re.search(r"COUPE=\[(.*?)\];", src).group(1))]
DEB = np.cumsum([0] + [(b - a) / v for a, b, v in CO]); D = float(DEB[-1]); N = int(D * SR)
def S(u):  # temps du film long -> temps du montage
    for (a, b, v), d in zip(CO, DEB):
        if a <= u < b: return float(d + (u - a) / v)
    raise ValueError(u)
DIT = [(float(a), [x.replace("\\'", "'") for x in re.findall(r"'((?:\\'|[^'])*)'", l)]) for a, _, l in re.findall(r"\[([\d.]+),([\d.]+),\[((?:'(?:\\'|[^'])*',?)+)\]\]", re.search(r"DITC=(.*?);\n", src).group(1))]
for a, L in DIT:
    s = "".join(L); u0 = S(a); f = 330 if "LUI" in s else 520
    for i, ch in enumerate(s):
        if ch not in " .,'" and i % 2 == 0: z = T(.035); put(fx, u0 + .12 + (i + 1) / 22, carre(f * (1 + .06 * (ord(ch) % 5)), .035, .5) * np.exp(-z * 30), .075)
def rire(u, d, g=1.):
    z = T(d)
    for m, w in ((37, .5), (43, .25), (49.4, .125)): put(mus, u, filt(carre(hz(m), d, w, .012), 40, 3800) * np.clip((d - z) / .04, 0, 1) * (.75 + .25 * np.sign(np.sin(2 * np.pi * 8 * z))), .07 * g)
    for i in range(int(d / .15)): note(u + i * .15, (73, 72, 70, 67)[i % 4] + i // 8, .1, .06 * g, .5, (-1) ** i * .4)
choc(0, .3, .6); rire(.02, DEB[1] - .04)
M = (69, 72, 76, 74, 72, 71, 72, 69, 65, 69, 72, 71); u = float(DEB[1]) + .05; i = 0  # la berceuse, qui se fausse quand il prend du retard
while u < DEB[3] + .3: x = 0 if u < S(11.1) else .4 * np.sin(i * 1.7); note(u, M[i % 12] + x, .4, .075, .25, .25); note(u + .012, M[i % 12] + 12 + x, .25, .022, .5, -.4); i % 4 or basse(u, (45, 41, 40)[(i // 4) % 3], 1.6, .14); u += .42; i += 1
note(S(4.7), 87, .5, .06, .125); note(S(4.7), 88, .5, .06, .125); note(S(11.1), 50, .3, .1, .125); note(S(11.1), 56, .3, .07, .125); choc(S(14.65), .14, .4)
choc(S(17.63), .36, .6); rire(S(17.63), float(DEB[6]) - S(17.63)); choc(S(21.9), .2, .3); drone(S(21.9), S(31.0) - S(21.9), 33, .12); [goutte(S(x)) for x in (22.35, 23.3)]
for j in range(9): coup(S(22.0) + j * .36, .14 + .03 * j)
for j, m in enumerate((81, 88, 93, 100)): note(S(29.4) + j * .06, m, .5, .05, .5, (-1) ** j * .5)
choc(S(31.0), .45, .8); k = 0; u = S(31.1); fin = float(DEB[10])
while u < fin - .05:
    note(u, (45, 45, 57, 45, 48, 45, 51, 50)[k % 8] + k // 12, .11, .09, .25, (-1) ** k * .3); k % 2 or basse(u, (33, 33, 36, 39)[(k // 4) % 4], .11, .17); k % 4 or coup(u, .42)
    if k % 4 == 2: z = T(.12); put(fx, u, bruit(.12, 4) * np.exp(-z * 28), .16)
    u += .125; k += 1
monte(S(33.4), S(35.7) - S(33.4), 120, 1400, .08); choc(fin, .35, .5); z = T(1.45); put(fx, fin, filt(carre(520 * 2 ** (.25 * np.sin(2 * np.pi * 7 * z) - z * .3), 1.45, .25) + bruit(1.45, 5) * .4, 100, 700, 4) * np.sin(np.pi * z / 1.45) ** .5, .2); drone(fin, float(DEB[11]) - fin, 30, .1)
for j in range(9): coup(S(38.0) + j * .2, .3)
choc(S(46.2), .32, .5)
for j in range(10): note(S(46.3) + j * .15, (73, 72, 70, 67)[j % 4] - 12, .1, .05, .5, (-1) ** j * .4)
a = float(DEB[12]); drone(a, S(60.2) - a, 30, .12); monte(a, S(60.2) - a - .03, 60, 1200, .07); choc(S(60.2), .8, .9); rire(S(60.2), D - S(60.2), 1.2)
m = np.tanh((mus * .9 + fx + piece(mus + fx) * .5)[:N] * 2.1); q = int(.02 * SR); m[-q:] *= np.linspace(1, 0, q)[:, None]
print("durée", round(D, 2), "plans", [round(float(x), 2) for x in DEB])
sf.write(R + "/brut.wav", m, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/brut.wav", "-af", "volume=-1.5dB,alimiter=limit=0.56:attack=3:release=60:level=false", "-ar", "48000", R + "/son-court.wav"], check=True); os.remove(R + "/brut.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son-court.wav", "-b:a", "160k", R + "/son-court.mp3"], check=True)
