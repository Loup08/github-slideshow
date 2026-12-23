"""bruitages des corps : impacts de balle dans la chair, têtes, tôle, chutes (couches calculées ici), cris et râles (voix du projet Freedoom, nettoyées).
usage : python outils/sons.py            (numpy et ffmpeg ; écrit assets/son/corps.mp3 et js/sons.js)"""
import numpy as np, subprocess, os, sys, json, wave
FS = 44100; R = np.random.default_rng(7); RAC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
n_ = lambda s: int(s * FS)
def biq(x, b, a):  # filtre d'ordre 2 à coefficients fixes
    y = np.zeros(len(x)); x1 = x2 = y1 = y2 = 0.; b0, b1, b2 = b; a1, a2 = a; X = x.tolist(); o = [0.] * len(X)
    for i, s in enumerate(X): v = b0 * s + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = s; y2 = y1; y1 = v; o[i] = v
    return np.array(o)
def filt(x, f, q=.707, t='lp'):
    w = 2 * np.pi * min(f, FS * .45) / FS; c = np.cos(w); al = np.sin(w) / 2 / q; a0 = 1 + al
    b = dict(lp=((1 - c) / 2, 1 - c, (1 - c) / 2), hp=((1 + c) / 2, -1 - c, (1 + c) / 2), bp=(al, 0, -al))[t]; return biq(x, [v / a0 for v in b], [-2 * c / a0, (1 - al) / a0])
bruit = lambda n: R.standard_normal(n)
def env(n, att, dec): t = np.arange(n) / FS; return np.minimum(1, t / max(att, 1e-5)) * np.exp(-np.maximum(0, t - att) / dec)
def pose(o, x, t, g=1.):
    i = n_(t); m = min(len(x), len(o) - i)
    if m > 0: o[i:i + m] += x[:m] * g
norm = lambda x, p=.9: x * (p / (np.abs(x).max() + 1e-9))

# ------------------------------------------------------------------ voix enregistrées (Freedoom, licence BSD : outils/son_sources/LICENCE.txt)
def brut(nom):
    w = wave.open(f'{RAC}/outils/son_sources/DS{nom}.wav'); r = w.getframerate(); x = (np.frombuffer(w.readframes(w.getnframes()), np.uint8) - 128.) / 128; n = int(len(x) * FS / r); X = np.fft.rfft(x); Y = np.zeros(n // 2 + 1, complex); m = min(len(X), len(Y)); Y[:m] = X[:m]; return np.fft.irfft(Y, n) * n / len(x)
def voix(nom, a=0., b=None, grave=0., haut=7000):
    """a, b : passage gardé ; grave : rondeur ajoutée ; le souffle des 8 bits est effacé dans les silences"""
    x = brut(nom); x = x[n_(a):n_(b) if b else None]; x = filt(filt(x, 100, .7, 'hp'), haut, .7); k = n_(.02); e = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, 'same')); e /= e.max(); x = x * np.clip((e - .012) / .05, 0, 1)
    if grave: x = x + grave * filt(x, 260, .8)
    x = np.tanh(norm(x, 1.35)); k = n_(.09); x[-k:] *= np.linspace(1, 0, k) ** 1.5; x[:60] *= np.linspace(0, 1, 60); return norm(x)
def bulle(f, d): n = n_(d); t = np.arange(n) / FS; return np.sin(2 * np.pi * (f * t + f * 1.1 * t * t / d / 2)) * np.exp(-t / d * 4) * np.minimum(1, t / .0015)
MORT = [voix('PODTH1', 0, 1.35, .3), voix('PODTH2', 0, None, .3), voix('PODTH3', 0, None, .3), voix('PLDETH', .02, None, .5), voix('PODTH1', 0, .55, .5), voix('MANDTH', .02, .30, .4)]
MAL = [voix('POPAIN', 0, .36, .3), voix('PLPAIN', 0, .34, .4), voix('OUCH', 0, .42, .3), voix('NOWAY', 0, .26, .4)]

# ------------------------------------------------------------------ chair, os, tôle, chutes
def sourd(f1, f2, d): n = n_(d * 5); t = np.arange(n) / FS; f = f2 + (f1 - f2) * np.exp(-t / d * 2.2); return np.sin(2 * np.pi * np.cumsum(f) / FS) * env(n, .0012, d)
def mouille(d, k, f=(380, 1500)):  # la matière qui s'écarte : bulles et petits arrachements
    o = np.zeros(n_(d + .06))
    for _ in range(k): t = d * R.random() ** 1.7; pose(o, bulle(R.uniform(*f), R.uniform(.006, .022)), t, R.uniform(.25, 1) * (1 - .6 * t / d))
    m = len(o); h = np.interp(np.arange(m), np.arange(0, m, 260), R.uniform(0, 1, len(range(0, m, 260))) ** 2.2); return norm(o, 1) + .9 * norm(filt(bruit(m), 1300, .8, 'bp') * h * env(m, .003, d * .45), 1)
def modal(F, D, n, G=None): t = np.arange(n) / FS; return sum((G[i] if G else 1) * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * np.exp(-t / d) for i, (f, d) in enumerate(zip(F, D)))
def chair(k):
    o = np.zeros(n_(.34)); b = R.uniform(.88, 1.14); pose(o, norm(filt(bruit(n_(.05)), 2300 * b, .7, 'bp') * env(n_(.05), .0004, .0065), 1), 0, .75); pose(o, norm(filt(bruit(n_(.16)), 520 * b, .8) * env(n_(.16), .001, .028), 1), .001, 1.); pose(o, sourd(210 * b, 72 * b, .034), .001, .95); pose(o, norm(mouille(.13, 15 + k * 3), 1), .010, .45); a = n_(.06 + .15 * k); g = GICLE[a:a + n_(.15)]; pose(o, norm(g * np.linspace(1, 0, len(g)), 1), .006, .5); pose(o, COUP, 0, .55); return norm(np.tanh(norm(o, 1.7)))
GICLE, COUP = norm(filt(brut('SLOP'), 6500), 1), norm(brut('PUNCH'), 1)
def tete(k):
    o = np.zeros(n_(.70)); a = n_((.0, .22, .45, .62)[k]); g = GICLE[a:a + n_(.42)]; pose(o, norm(g * np.minimum(1, np.linspace(6, 0, len(g))), 1), .012, .8); pose(o, norm(filt(bruit(n_(.05)), 3000, .6, 'bp') * env(n_(.05), .0003, .008), 1), 0, .8)
    for j in range(6): f = R.uniform(.85, 1.2); pose(o, norm(modal([820 * f, 1540 * f, 2650 * f, 3900 * f], [.007, .005, .004, .003], n_(.05)), 1), .002 + .045 * (j / 6) ** 1.4 + R.uniform(0, .004), R.uniform(.35, .85))  # l'os cède
    pose(o, sourd(170, 58, .05), .001, 1.); pose(o, norm(filt(bruit(n_(.2)), 700, .8) * env(n_(.2), .001, .04), 1), .002, .9); pose(o, norm(mouille(.30, 40, (300, 1300)), 1), .02, .75); return norm(np.tanh(norm(o, 1.8)))
def tole(k):
    n = n_(.40); b = R.uniform(.85, 1.2); F = [b * f for f in (410, 973, 1690, 2380, 3270, 4460, 5900)]; o = modal(F, [.055, .045, .034, .028, .020, .014, .010], n, [.8, 1, .8, .7, .55, .45, .3]); o = norm(o, .6); pose(o, norm(filt(bruit(n_(.04)), 3600, .6, 'bp') * env(n_(.04), .0002, .005), 1), 0, 1.); pose(o, sourd(260, 120, .02), 0, .5); return norm(np.tanh(norm(o, 1.4)))
def chute(k):
    o = np.zeros(n_(.75))
    for t, g, f in ((0, 1., 1.), (R.uniform(.11, .19), .55, 1.25), (R.uniform(.26, .36), .30, 1.5)):
        pose(o, sourd(120 * f, 46 * f, .055), t, g); pose(o, norm(filt(bruit(n_(.22)), 330 * f, .7) * env(n_(.22), .003, .045), 1), t, .8 * g); pose(o, norm(filt(bruit(n_(.12)), 1700, .8, 'bp') * env(n_(.12), .006, .025), 1), t + .004, .20 * g)  # tissu
        for _ in range(3): f2 = R.uniform(1400, 3600); pose(o, norm(modal([f2, f2 * 1.52, f2 * 2.3], [.014, .010, .006], n_(.09)), 1), t + R.uniform(.004, .06), .07 * g)  # boucles, chargeurs
    return norm(np.tanh(norm(o, 1.6)))

if __name__ == '__main__':
    B = dict(mort=MORT, mal=MAL, chair=[chair(k) for k in range(6)], tete=[tete(k) for k in range(4)], tole=[tole(k) for k in range(4)], chute=[chute(k) for k in range(4)], gicle=[norm(GICLE * np.linspace(1, .3, len(GICLE)))])
    o = [np.zeros(n_(.1)), .9 * np.hanning(24), np.zeros(n_(.1) - 24)]; t = .2; J = {}   # un clic repère au début : le décodeur mp3 décale tout de quelques millièmes
    for k, L in B.items():
        J[k] = []
        for x in L:
            i = np.nonzero(np.abs(x) > .004)[0]; x = x[max(0, i[0] - 30):i[-1] + 200]; rms = np.sqrt((x ** 2).mean()); J[k].append([round(t - .1, 4), round(len(x) / FS, 4)]); o += [x, np.zeros(n_(.05))]; t += (len(x) + n_(.05)) / FS; t = sum(map(len, o)) / FS
    s = np.concatenate(o); os.makedirs(f'{RAC}/assets/son', exist_ok=True); tmp = os.path.join(os.environ.get('TMP_SON', '/tmp'), 'corps.wav')
    with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(FS); w.writeframes((np.clip(s, -1, 1) * 32000).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', f'{RAC}/assets/son/corps.mp3'], check=True)
    open(f'{RAC}/js/sons.js', 'w').write("/* DOUBLE JEU — découpe de assets/son/corps.mp3 (départ, durée en secondes après le clic repère). Écrit par outils/sons.py */\nwindow.DJ = window.DJ || {}; DJ.SONS = " + json.dumps(J, separators=(',', ':')) + ';\n'); print({k: len(v) for k, v in J.items()}, round(len(s) / FS, 1), 's', os.path.getsize(f'{RAC}/assets/son/corps.mp3') // 1024, 'ko')
