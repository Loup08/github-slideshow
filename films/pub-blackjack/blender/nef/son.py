"""Musique et bruitages du film « Léviathan », synthétisés. python son.py <sortie.wav> ; les coupes viennent de montage.py"""
import sys, os, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from ordre import ORDRE, DUREE, DEB
R = 48000; NN = int(DUREE * R); g = np.random.default_rng(7); SEC = np.zeros((NN + R * 6, 2)); REV = np.zeros_like(SEC)
env = lambda n, a, r: np.minimum(1, np.arange(n) / R / max(a, 1e-4)) * np.minimum(1, (n - np.arange(n)) / R / max(r, 1e-4))
filt = lambda x, f, k: sosfilt(butter(2, np.clip(np.array(f) / (R / 2), 1e-4, .98), k, output='sos'), x)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def met(x, t, v=1., pan=0., rev=.3):
    i = int(t * R)
    if i < 0: x, i = x[-i:], 0
    x = x[:len(SEC) - i]; p = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414; y = x[:, None] * p * v; SEC[i:i + len(x)] += y; REV[i:i + len(x)] += y * rev
def corde(m, d, a=.4, r=.8, br=1400, trem=0):   # pupitre de cordes : scies désaccordées, archet
    n = int(d * R); t = np.arange(n) / R; x = 0
    for k in range(6): f = hz(m) * (1 + g.normal(0, .0028)); ph = np.cumsum(f * (1 + .0022 * np.sin(6.283 * (5 + g.uniform(-.6, .6)) * t + g.uniform(0, 6)))) / R + g.uniform(); x = x + 2 * (ph % 1) - 1
    x = filt(x / 6, br, 'low'); return x * env(n, a, r) * (1 - trem * .5 * (1 + np.sin(6.283 * 11 * t)))
def cuivre(m, d, a=.12, r=.5):
    n = int(d * R); t = np.arange(n) / R; e = env(n, a, r); f = hz(m); x = sum(np.sin(6.283 * f * k * t + g.uniform(0, 6)) / k * np.clip(e * 1.7 - k * .055, 0, 1) for k in range(1, 22)); return np.tanh(x * 1.5) * e * .6
def taiko(d=1.6, f=52, v=1.): n = int(d * R); t = np.arange(n) / R; return (np.sin(6.283 * (f * t + 26 * (1 - np.exp(-t * 26)) / 26 * 1.6)) * np.exp(-t * 3.6) + filt(g.normal(0, 1, n), 900, 'low') * np.exp(-t * 34) * .9) * v
def grave(d=2.6): n = int(d * R); t = np.arange(n) / R; return np.tanh(2.2 * np.sin(6.283 * (31 * t + 5.5 * (1 - np.exp(-t * 5))))) * np.exp(-t * 1.5)
def souffle(d, f0, f1, haut=1.):   # montée : bruit dont le filtre s'ouvre
    n = int(d * R); x = g.normal(0, 1, n); o = np.zeros(n); B = 24
    for i in range(B): s = slice(max(0, int((i - 1) * n / B)), min(n, int((i + 2) * n / B))); c = np.arange(s.start, s.stop) / n * B - i - .5; f = f0 * (f1 / f0) ** ((i + .5) / B); o[s] += filt(x[s], (f * .6, f * 1.6), 'band') * np.clip(1 - np.abs(c), 0, 1)
    return o * (np.arange(n) / n) ** 2 * haut
def cloche(m, d=3.): n = int(d * R); t = np.arange(n) / R; return sum(a * np.sin(6.283 * hz(m) * k * t) * np.exp(-t * q) for k, a, q in ((1, 1, 1.4), (2.76, .5, 2.6), (5.4, .28, 4.5), (8.9, .14, 8)))
def carte(): n = int(.12 * R); t = np.arange(n) / R; return filt(g.normal(0, 1, n), (900, 7500), 'band') * np.exp(-t * 60) + np.sin(6.283 * 170 * t) * np.exp(-t * 55) * .7
def rugit(d=2.4):   # le léviathan : voix grave granuleuse
    n = int(d * R); t = np.arange(n) / R; f = 46 + 34 * np.exp(-((t - .5) / .5) ** 2) - 6 * t; ph = np.cumsum(f * (1 + .10 * filt(g.normal(0, 1, n), 30, 'low') * 12)) / R; x = np.tanh(3 * (2 * (ph % 1) - 1)) * (1 + .6 * np.sin(6.283 * 27 * t)); y = sum(filt(x, (c * .8, c * 1.25), 'band') * a for c, a in ((130, 1.2), (330, 1), (720, .7), (1500, .35))) + filt(g.normal(0, 1, n), (400, 2600), 'band') * .30; return y * env(n, .16, 1.2)
D = DEB; C = [38, 41, 45]; TON = {'main': (38, (50, 57)), 'visage': (38, (50, 57, 62, 65)), 'nef': (34, (46, 53, 58, 62, 65)), 'leviathan': (31, (43, 50, 58, 62)), 'gueule': (33, (45, 52, 57, 61)), 'roue': (34, (46, 53, 58, 62)), 'final': (38, (50, 57, 62, 66, 69, 74))}
for p, d in ORDRE:
    t, (b, A) = D[p], TON[p]; fort = dict(main=.35, visage=.6, nef=1.15, leviathan=.9, gueule=.8, roue=1., final=1.35)[p]; q = 1.8 if p == 'final' else .35
    [met(corde(m, d + q, .5 if p in ('main', 'visage') else .10, 1.2 if p == 'final' else .4, 900 + 1500 * fort), t, .085 * fort, (i - 2) * .28, .55) for i, m in enumerate(A)]; met(corde(b, d + q, .05, .4, 700), t, .20 * fort, 0, .2); met(corde(b - 12, d + q, .05, .4, 260), t, .22 * fort, 0, .1)
    if p in ('nef', 'final', 'roue'): [met(cuivre(m, min(d, 3.4), .10, 1.2), t + .02, .060 * fort, (i - 1) * .4, .6) for i, m in enumerate((b, b + 7, b + 12, b + 16))]
    if p != 'main': met(taiko(2.2, 48), t, .75 * fort, 0, .45); met(grave(), t, .40 * fort, 0, .1); met(souffle(1.1, 300, 7000), t - 1.1, .16, 0, .4)
OST = (0, 7, 12, 7, 15, 12, 7, 12)   # battement de cordes qui presse, à partir de la nef
for p, d in ORDRE:
    if p in ('nef', 'leviathan', 'gueule', 'roue'):
        s = .15; b = TON[p][0] + 24
        for i in range(int(d / s)): met(corde(b + OST[i % 8], .17, .006, .09, 2600), D[p] + i * s, .10 + .05 * (i % 4 == 0), .35 if i % 2 else -.35, .25)
        for i in range(int(d / .6)): met(taiko(.8, 62), D[p] + i * .6, .30, -.2, .3); met(taiko(.5, 84), D[p] + i * .6 + .45, .16, .3, .3)
t = D['main']; met(souffle(.9, 700, 3500), t + .1, .05, .2); met(carte(), t + .95, .60, 0, .35); met(cloche(74), t + .97, .05, .1, .8); met(souffle(.5, 900, 6000), t + 1.80, .08, .4); met(carte(), t + 2.30, .75, .1, .4); met(cloche(81), t + 2.32, .06, .2, .9); met(cloche(86), t + 2.40, .05, -.2, .9); met(grave(1.4), t + 2.30, .28)
t = D['visage']; met(cloche(62), t + 1.9, .07, 0, .9); met(cloche(69), t + 2.02, .06, 0, .9); met(taiko(1.4, 44), t + 2.0, .5, 0, .5)
met(rugit(2.6), D['leviathan'] + .25, .16, .3, .6); met(rugit(2.2), D['gueule'] + .25, .30, 0, .5); met(souffle(1.6, 200, 1200), D['leviathan'] + .6, .12, -.4, .5)
t = D['roue']; k = 0.
while k < 2.4: met(filt(g.normal(0, 1, 900), (1800, 6000), 'band') * np.exp(-np.arange(900) / 130), t + k, .10, np.sin(k * 5) * .7, .3); k += .055 + .02 * k
t = D['final']; [met(cloche(m, 4), t + .05 + i * .09, .05, (i - 2) * .35, .9) for i, m in enumerate((74, 78, 81, 86, 90))]; met(taiko(3, 40), t + 1.55, .9, 0, .6); met(grave(3.4), t + 1.55, .5)
n = int(3.2 * R); ir = g.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / R * 2.1)[:, None]; ir = np.stack([filt(ir[:, c], 5200, 'low') for c in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0)); m = SEC + .55 * np.stack([fftconvolve(REV[:, c], ir[:, c])[:len(SEC)] for c in (0, 1)], 1); m = m[:NN]
m = np.stack([filt(m[:, c], 26, 'high') for c in (0, 1)], 1); m *= (np.minimum(1, (NN - np.arange(NN)) / R / 1.1) * np.minimum(1, np.arange(NN) / R / .05))[:, None]; m = np.tanh(m / np.percentile(np.abs(m), 99.7) * .75); wavfile.write(sys.argv[1], R, (m * .9 * 32767).astype(np.int16)); print('son', NN / R, 'crête', abs(m).max().round(2))
