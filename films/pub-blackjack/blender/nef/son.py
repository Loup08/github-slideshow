"""Musique et bruitages du film, synthétisés. python son.py <sortie.wav> ; les coupes viennent de montage.py"""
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
def jet(d=.10): n = int(d * R); t = np.arange(n) / R; f = g.uniform(2300, 4200); return (np.sin(6.283 * f * t) * .6 + np.sin(6.283 * f * 1.52 * t) * .4) * np.exp(-t * 75) + filt(g.normal(0, 1, n), (1500, 6500), 'band') * np.exp(-t * 130) * .8   # jeton d'argile
def pieces(t, d, k, v): [met(cloche(g.uniform(92, 104), .5)[:int(.5 * R)], t + q, v * g.uniform(.3, 1), g.uniform(-.8, .8), .35) for q in np.sort(g.uniform(0, d, k))]
def choc(d=.09, f=1500): n = int(d * R); t = np.arange(n) / R; return np.sin(6.283 * f * t) * np.exp(-t * 90) + filt(g.normal(0, 1, n), (900, 5000), 'band') * np.exp(-t * 160) * .7
def pluck(m, d=.9): n = int(d * R); t = np.arange(n) / R; return sum(np.sin(6.283 * hz(m) * k * t) * np.exp(-t * (3 + 2.4 * k)) / k for k in range(1, 7)) * np.minimum(1, t * 400)
D = DEB; TON = dict(porte=(38, (50, 57)), nef=(34, (46, 53, 58, 62, 65)), roulette=(38, (50, 57, 60, 65)), machines=(43, (50, 55, 59, 65)), cartes=(36, (48, 55, 58, 63)), jetons=(41, (48, 53, 57, 60)), fumoir=(38, (53, 57, 60, 64)), billard=(43, (50, 55, 58, 62)), leviathan=(31, (43, 50, 58, 62)), gueule=(33, (45, 52, 57, 61)), visage=(38, (50, 57, 62, 65)), donne=(34, (46, 53, 58, 62, 65)), mises=(36, (48, 55, 60, 63)), reactions=(33, (45, 52, 57, 61)), final=(38, (50, 57, 62, 66, 69, 74)))
TON.update(ruban=(38, (50, 57, 60, 65)), jaillit=(38, (50, 57, 60, 64)), table=(36, (48, 55, 58, 63)), vingt=(41, (48, 53, 57, 60)), paye=(36, (48, 55, 58, 62)), invite=(33, (45, 52, 57))); TON['as'] = (31, (43, 50, 55, 58, 62)); TON['gain'] = (38, (50, 57, 62, 66, 69)); FORT = dict(porte=.45, nef=1.2, roulette=.40, machines=.40, cartes=.32, jetons=.36, fumoir=.30, billard=.38, leviathan=.95, gueule=.85, visage=.6, donne=1., mises=.9, reactions=.6, gain=1.25, final=1.3); FORT.update(ruban=.24, jaillit=.26, table=.28, vingt=.42, paye=.30, invite=.36); FORT['as'] = 1.0; VISITE = ('ruban', 'jaillit', 'table', 'vingt', 'paye', 'roulette', 'machines', 'cartes', 'jetons', 'fumoir', 'billard'); GRAND = ('nef', 'leviathan', 'gueule', 'donne', 'mises', 'as', 'gain')
for p, d in ORDRE:
    t, (b, A) = D[p], TON[p]; f_ = FORT[p]; q = 1.8 if p == 'final' else .35; dx = p in VISITE
    [met(corde(m, d + q, .10 if p in GRAND else .5, 1.2 if p == 'final' else .4, 900 + 1500 * f_), t, .085 * f_, (i - 2) * .28, .55) for i, m in enumerate(A)]
    if not dx: met(corde(b, d + q, .05, .4, 700), t, .20 * f_, 0, .2); met(corde(b - 12, d + q, .05, .4, 260), t, .22 * f_, 0, .1)
    if p in ('nef', 'gain', 'final', 'donne'): [met(cuivre(m, min(d, 3.4), .10, 1.2), t + .02, .060 * f_, (i - 1) * .4, .6) for i, m in enumerate((b, b + 7, b + 12, b + 16))]
    if p not in ('porte', 'invite') + VISITE: met(taiko(2.2, 48), t, .75 * f_, 0, .45); met(grave(), t, .40 * f_, 0, .1); met(souffle(1.1, 300, 7000), t - 1.1, .16, 0, .4)
    elif dx: met(taiko(1.2, 58), t, .22, 0, .3); met(souffle(.6, 500, 5000), t - .6, .07, .3, .3)
b0 = .30; LIG = (0, 3, 5, 7, 10, 7, 5, 3)   # la visite : contrebasse qui marche, balais, accords feutrés
for p in VISITE:
    r_ = TON[p][0]
    for i in range(int(dict(ORDRE)[p] / b0)):
        t = D[p] + i * b0; met(pluck(r_ + LIG[i % 8] * (i % 2 == 0) + (LIG[(i + 1) % 8] - 1) * (i % 2), .7), t, .34, -.1, .15); met(filt(g.normal(0, 1, int(.09 * R)), (3500, 11000), 'band') * np.exp(-np.arange(int(.09 * R)) / R * 45), t + (.0 if i % 2 else .02), .05 + .05 * (i % 2), .4, .2)
        if i % 4 == 3: [met(pluck(m + 12, .8), t, .055, (k - 1.5) * .3, .5) for k, m in enumerate(TON[p][1])]
OST = (0, 7, 12, 7, 15, 12, 7, 12)
for p, d in ORDRE:
    if p in ('nef', 'leviathan', 'gueule', 'donne', 'mises', 'reactions', 'as', 'gain'):
        s = .15; b = TON[p][0] + 24; [met(corde(b + OST[i % 8], .17, .006, .09, 2600), D[p] + i * s, .08 + .05 * (i % 4 == 0), .35 if i % 2 else -.35, .25) for i in range(int(d / s))]
        for i in range(int(d / .6)): met(taiko(.8, 62), D[p] + i * .6, .28, -.2, .3); met(taiko(.5, 84), D[p] + i * .6 + .45, .15, .3, .3)
t = D['ruban']; [met(carte(), t + .28 + .85 * i / 37, .16, -.6 + 1.2 * i / 37, .2) for i in range(38)]; [met(carte(), t + 1.55 + 1.45 * i / 37, .20 + .10 * (i % 3 == 0), -.6 + 1.2 * i / 37, .25) for i in range(38)]; met(souffle(1.4, 900, 7000), t + 1.55, .05, 0, .3); met(cloche(81, 2), t + 3.0, .05, .3, .8)
t = D['jaillit']; [met(carte(), t + .45 + 1.6 * i / 43 + .40, .15 + .06 * (i % 4 == 0), -.4 + .8 * i / 43, .2) for i in range(44)]; met(carte(), t + 2.62, .5, .1, .4); met(cloche(86, 2), t + 2.66, .05, 0, .8)
[(met(souffle(.25, 1500, 6000), D['table'] + a + .12, .05, .2), met(carte(), D['table'] + a + .55, .6, q, .3)) for a, q in ((.30, -.2), (1.28, -.2), (2.26, .2), (3.24, .2))]
t = D['vingt']; met(taiko(1.4, 50), t + .02, .5, 0, .4); [met(cloche(m, 2.6), t + .25 + .07 * i, .06, (i - 2) * .3, .9) for i, m in enumerate((72, 76, 79, 84, 88))]
t = D['invite']; met(souffle(1.6, 140, 900), t + .4, .14, .1, .5); met(cloche(69), t + .7, .05, .2, .9); met(taiko(1.6, 42), t + .55, .40, 0, .5); met(cloche(76), t + 2.3, .05, -.2, .9)
t = D['porte']; met(choc(.2, 380), t + .5, .5, 0, .6); met(taiko(1.8, 40), t + .55, .5, 0, .5); met(souffle(2.2, 110, 900), t + .5, .20, 0, .5); met(cloche(74), t + 1.2, .05, .2, .9); met(cloche(81), t + 1.35, .04, -.2, .9); met(souffle(1.3, 400, 8000), t + 2.2, .16, 0, .5)
t = D['roulette']; k = .5
while k < 3.5: met(choc(.05, 2600), t + k, .10 + .05 * (k > 2.5), np.sin(k * 5) * .7, .3); k += .045 + .012 * k * k
met(choc(.09, 1900), t + 3.55, .3, .1, .5)
t = D['machines']; met(choc(.2, 320), t + .60, .45, .3, .3); met(choc(.25, 240), t + 1.13, .55, .3, .3); k = 1.05
while k < 2.9: met(choc(.03, 2100), t + k, .09, .2 * np.sin(k * 40), .1); k += .042
for i in range(3): met(choc(.12, 700), t + 2.15 + .38 * i, .45, (i - 1) * .4, .3); met(cloche(79 + 4 * i, 1.6), t + 2.15 + .38 * i, .10, (i - 1) * .4, .6)
[met(cloche(m, 1.4), t + 2.96 + .07 * i, .09, (i % 3 - 1) * .5, .6) for i, m in enumerate((79, 83, 86, 91, 95, 91, 95, 98))]; pieces(t + 3.0, 1.5, 70, .05)
[met(carte(), D['cartes'] + .35 + .74 * i + .41, .55, (-.4, 0, .4)[i % 3], .3) for i in range(6)]; [met(souffle(.22, 1500, 6000), D['cartes'] + .35 + .74 * i + .10, .05, .2) for i in range(6)]
def tas(t, v, pan, k=9): [met(jet(), t + q, v * g.uniform(.4, 1), pan + g.uniform(-.15, .15), .25) for q in np.sort(g.uniform(0, .22, k))]
for a, d_, pn in ((.15, 1.15, .4), (.75, 1.15, -.4), (1.55, 1.15, .4), (2.1, 1.05, -.4)): tas(D['jetons'] + a + .12 * d_, .16, pn, 6); met(filt(g.normal(0, 1, int(.5 * R)), (700, 2600), 'band') * env(int(.5 * R), .1, .2), D['jetons'] + a + .3 * d_, .05, pn); tas(D['jetons'] + a + .66 * d_, .30, pn)
for a, pn in ((.20, .3), (.55, -.3)): tas(D['paye'] + a + .12 * 1.7, .16, pn, 6); met(filt(g.normal(0, 1, int(.8 * R)), (700, 2600), 'band') * env(int(.8 * R), .15, .3), D['paye'] + a + .30, .05, pn); tas(D['paye'] + a + .66 * 1.7, .32, pn)
t = D['fumoir']; [met(choc(.02, 3200) * g.uniform(.3, 1), t + 1.0 + q, .05, .1) for q in np.sort(g.uniform(0, .9, 40))]; met(filt(g.normal(0, 1, int(.9 * R)), (900, 2800), 'band') * env(int(.9 * R), .5, .3), t + 1.0, .035, 0, .2); met(filt(g.normal(0, 1, int(1.3 * R)), (350, 1700), 'band') * env(int(1.3 * R), .15, .9), t + 2.4, .09, 0, .3)
t = D['billard']; met(choc(.12, 900), t + 1.30, .6, -.2, .3); met(choc(.16, 1300), t + 1.52, .9, .2, .5); [met(choc(.07, g.uniform(1300, 2100)), t + 1.52 + q, .30 * np.exp(-q * 1.2) * g.uniform(.4, 1), g.uniform(-.6, .6), .4) for q in np.sort(g.exponential(.45, 26)) if q < 1.8]
met(rugit(2.6), D['leviathan'] + .25, .17, .3, .6); met(souffle(1.6, 200, 1200), D['leviathan'] + .5, .12, -.4, .5); met(rugit(2.0), D['gueule'] + .15, .30, 0, .5)
t = D['visage']; met(souffle(1.7, 180, 1500), t + .1, .20, 0, .5); met(cloche(62), t + 1.9, .07, 0, .9); met(cloche(69), t + 2.02, .06, 0, .9); met(taiko(1.4, 44), t + 2.0, .6, 0, .5)
for i in range(4): t = D['donne'] + .45 + 1.15 * i; met(souffle(.7, 200, 2200), t + .15, .13, (i - 1.5) * .4, .4); met(taiko(1.3, 46), t + .98, .55, (i - 1.5) * .4, .5); met(carte(), t + .98, .45, (i - 1.5) * .4, .5)
for a, d_, pn in ((.10, 1.5, -.3), (.75, 1.5, .3), (1.85, 1.4, -.5), (2.4, 1.4, .5)): t = D['mises'] + a; tas(t + .12 * d_, .2, pn, 8); tas(t + .66 * d_, .42, pn, 14); met(taiko(.9, 50), t + .66 * d_, .4, pn, .4)
for i, m in enumerate((57, 60, 64, 69)): t = D['reactions'] + i; met(taiko(1., 56), t, .5, 0, .4); met(cloche(m + 12, 1.5), t + .3, .07, (i - 1.5) * .4, .8); met(souffle(.4, 800, 6000), t + .6, .06)
t = D['as']; [(met(taiko(1.4, 44), t + a, .7, 0, .5), met(carte(), t + a, .6, 0, .5)) for a in (.65, 1.9)]; [met(cloche(m, 3), t + 2.05 + .06 * i, .07, (i - 2) * .3, .9) for i, m in enumerate((74, 78, 81, 86, 90))]
pieces(D['gain'], 2.9, 130, .05); tas(D['gain'] + .3, .25, .3, 20); tas(D['gain'] + 1.2, .25, -.3, 20); [met(cloche(m, 2), D['gain'] + .15 * i, .06, (i % 3 - 1) * .4, .7) for i, m in enumerate((74, 78, 81, 86, 90, 93, 98))]
t = D['final']; [met(cloche(m, 4), t + .05 + i * .09, .05, (i - 2) * .35, .9) for i, m in enumerate((74, 78, 81, 86, 90))]; met(taiko(3, 40), t + 1.0, .9, 0, .6); met(grave(3.4), t + 1.0, .5)
n = int(3.2 * R); ir = g.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / R * 2.1)[:, None]; ir = np.stack([filt(ir[:, c], 5200, 'low') for c in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0)); m = SEC + .55 * np.stack([fftconvolve(REV[:, c], ir[:, c])[:len(SEC)] for c in (0, 1)], 1); m = m[:NN]
m = np.stack([filt(m[:, c], 26, 'high') for c in (0, 1)], 1); m *= (np.minimum(1, (NN - np.arange(NN)) / R / 1.1) * np.minimum(1, np.arange(NN) / R / .05))[:, None]; m = np.tanh(m / np.percentile(np.abs(m), 99.7) * .75); wavfile.write(sys.argv[1], R, (m * .9 * 32767).astype(np.int16)); print('son', NN / R, 'crête', abs(m).max().round(2))
