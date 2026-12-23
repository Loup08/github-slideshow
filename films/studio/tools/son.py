"""Musique et bruitages synthétisés, puis mixés avec la voix. Aucun échantillon externe.
Usage : node tools/render.js --sons && python tools/son.py   -> son.wav et son.mp3"""
import json, os, subprocess
import numpy as np, soundfile as sf
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 48000
S = json.load(open(R + "/sons.json")); V = json.load(open(R + "/voix.json")); D = S["dur"]; N = int(D * SR)
rg = np.random.default_rng(7)
mus, drm, fx, voi = (np.zeros((N + SR * 4, 2)) for _ in range(4))
T = lambda d: np.arange(int(d * SR)) / SR
def put(b, t, x, g=1., pan=0.):
    i = max(0, int(t * SR)); x = x[:len(b) - i]; a = (pan + 1) * np.pi / 4
    b[i:i + len(x), 0] += x * g * np.cos(a) * 1.41; b[i:i + len(x), 1] += x * g * np.sin(a) * 1.41
def filt(x, lo=0, hi=2e4, axis=0):
    X = np.fft.rfft(x, axis=axis); f = np.fft.rfftfreq(x.shape[axis], 1 / SR)
    m = 1 / np.sqrt(1 + (f / hi) ** 6) * (1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 6) if lo else 1)
    return np.fft.irfft(X * (m if x.ndim == 1 else m[:, None]), x.shape[axis], axis=axis)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
noise = lambda d: rg.standard_normal(int(d * SR))
def saw(f, t): return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 9))

# --- bruitages
def souffle(d, lo, hi, pk=.6):
    t = T(d); e = np.where(t < d * pk, (t / (d * pk)) ** 2.2, np.exp(-(t - d * pk) * 13)); n = noise(d)
    k = np.clip(t / (d * pk), 0, 1); return (filt(n, lo, hi * .4) * (1 - k) + filt(n, lo * 2, hi) * k) * e
def ding(m, d=1.1): t = T(d); return sum(np.sin(2 * np.pi * hz(m) * r * t) * a * np.exp(-t * q) for r, a, q in ((1, 1, 5), (2.76, .35, 9), (5.4, .15, 16)))
def boum(d=.9): t = T(d); return np.sin(2 * np.pi * (44 * t + 95 / 22 * (1 - np.exp(-22 * t)))) * np.exp(-t * 5)
def clic(): t = T(.05); return filt(noise(.05), 1500, 9000) * np.exp(-t * 190) + np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 160) * .5
def one(k, i):
    if k == "souffle": return souffle(.5, 250, 6500), .20, -.3 + .6 * (i % 2), .22
    if k == "boum": return boum(), .5, 0, -.08
    if k == "carte": return souffle(.2, 700, 9000, .35), .14, rg.uniform(-.6, .6), .05
    if k == "glisse": return souffle(.24, 500, 8000, .5), .17, .4 * (-1) ** i, .1
    if k == "rayon": t = T(.55); return np.sin(2 * np.pi * (380 * t + 900 * t ** 2)) * np.sin(np.pi * t / .55) ** 2 * .35 + souffle(.55, 2500, 12000, .7) * .5, .16, 0, 0
    if k == "touche": return clic() * rg.uniform(.6, 1), .11, rg.uniform(-.25, .25), 0
    if k == "clic": return clic(), .38, 0, 0
    if k == "ding": return ding(88), .10, .1, 0
    if k == "coche": return np.concatenate([ding(81, .07), ding(88, .9)]), .10, -.1, 0
    if k == "impact":
        x = boum(1.2) * 1.1; n = noise(1.2) * np.exp(-T(1.2) * 7); return x + filt(n, 300, 7000) * .22, .55, 0, 0
for i, (t, k) in enumerate(S["sons"]):
    x, g, p, avance = one(k, i); put(fx, t - avance, x, g, p)
t0 = [t for t, k in S["sons"] if k == "impact"][0]
r = T(1.1); put(fx, t0 - 1.12, filt(noise(1.1), 900, 9000) * (r / 1.1) ** 3, .16)

# --- musique : 112 BPM, la mineur (Am F C G), la mélodie s'ouvre sur « même la musique »
b = 60 / 112; CH = [(57, 60, 64, 71), (53, 57, 60, 67), (48, 55, 64, 71), (55, 59, 62, 69)]
MEL = [76, 0, 79, 81, 0, 79, 76, 74, 72, 0, 76, 77, 0, 76, 72, 0, 79, 0, 76, 79, 83, 0, 81, 79, 74, 0, 71, 74, 79, 0, 78, 74]
def pluck(m, d=.7, br=7): t = T(d); f = hz(m); return sum(np.sin(2 * np.pi * f * k * t) / k * np.exp(-t * (br + k * 3.2)) for k in range(1, 7))
bt = S["beats"]; mus0, mus1, trou, fin = bt[2], bt[3], t0 - .55, D - 1.35
n = 0
while n * b < D:
    t, bar = n * b, (n // 4) % 4; c = CH[bar]; dead = trou < t < t0 - .05; full = t > bt[1] - .1
    if n % 4 == 0 and t < fin:
        d = 4 * b + .3; q = T(d); env = np.minimum(1, q / .12) * np.minimum(1, (d - q) / .3)
        for j, m in enumerate(c):
            for det in (-.06, .07): put(mus, t, filt(saw(hz(m + det), q), 0, 1100 + 900 * (t > bt[3])) * env, .022, det * 9)
    if not dead and t < fin:
        if full:
            put(drm, t, boum(.35), .42 if n % 2 == 0 or t > bt[3] else .0)
            if n % 2: q = T(.2); put(drm, t, filt(noise(.2), 900, 8500) * np.exp(-q * 24) + np.sin(2 * np.pi * 190 * q) * np.exp(-q * 30) * .5, .13)
            for e in (0, .5, .75): q = T(.05); put(drm, t + e * b, filt(noise(.05), 7000, 15000) * np.exp(-q * 75), .05 + .05 * (e == .5), .3)
        for e in (0, .75, 1.5) if n % 2 == 0 else ():
            q = T(.3); m = c[0] - (24 if c[0] > 52 else 12); put(mus, t + e * b, (np.sin(2 * np.pi * hz(m) * q) + .3 * np.sin(4 * np.pi * hz(m) * q)) * np.exp(-q * 6), .17)
        for e in range(2):
            u = t + e * b / 2; solo = mus0 - .1 < u < mus1 - .1
            put(mus, u, pluck(c[(n * 2 + e) % 4] + 12), .035, .5 * (-1) ** e)
            m = MEL[(n * 2 + e) % 32]
            if m and (solo or u > bt[3]): 
                g = .13 if solo else .05
                for z in range(3): put(mus, u + z * b * .75, pluck(m, .9, 4), g * .42 ** z, [.0, .6, -.6][z])
    n += 1
for j, m in enumerate((57, 64, 69, 72, 76, 83)): put(mus, fin + .04 * j, pluck(m, 2, 2), .10, (j - 2.5) * .2)
put(drm, fin, boum(), .4)

# --- voix, puis la musique s'efface dessous
for l in V["lignes"]:
    s, sr = sf.read(f"{R}/voix/{l['id']}.wav"); s = np.interp(np.arange(int(len(s) * SR / sr)) * sr / SR, np.arange(len(s)), s)
    put(voi, l["t"], filt(s, 85, 13000), .62)
e = np.abs(voi[:, 0]); w = int(.12 * SR); c = np.cumsum(np.concatenate([[0], e])); env = (c[w:] - c[:-w]) / w; env = np.pad(env, (w // 2, len(e) - len(env) - w // 2))
duck = 1 - .68 * np.clip(env / .05, 0, 1); duck = np.convolve(duck[::48], np.ones(120) / 120, "same").repeat(48)[:len(e)]
def rev(x, d=1.3):  # petite salle
    ir = np.stack([filt(noise(d) * np.exp(-T(d) * 5), 300, 6000) for _ in range(2)], 1); L = len(x) + len(ir)
    return np.fft.irfft(np.fft.rfft(x, L, axis=0) * np.fft.rfft(ir, L, axis=0), L, axis=0)[:len(x)] / 90
m = (mus + drm + rev(mus)) * duck[:, None] * 1.0 + fx + rev(fx) * .6 + voi + rev(voi, .7) * .12
m = np.tanh(m[:N] * 1.15); m[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]
sf.write(R + "/brut.wav", m, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/brut.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", "48000", R + "/son.wav"], check=True); os.remove(R + "/brut.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son.wav", "-b:a", "160k", R + "/son.mp3"], check=True)
on = env[:N] > .04
db = lambda x: round(float(20 * np.log10(np.sqrt((x[:N][on] ** 2).mean()) + 1e-9)), 1)
print("quand la voix parle, dB RMS : voix", db(voi), "musique", db((mus + drm) * duck[:, None]), "effets", db(fx))
