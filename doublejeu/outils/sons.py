"""bruitages : goupille, rebonds et armes qui tombent (métal calculé ici), corps : impacts de balle dans la chair, têtes, tôle, chutes (couches calculées ici), cris et râles (voix du projet Freedoom, nettoyées).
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

# ------------------------------------------------------------------ métal : goupille, cuillère, grenade qui rebondit, arme qui tombe ; membre arraché
clic = lambda f, q, d, n=.05: norm(filt(bruit(n_(n)), f, q, 'bp') * env(n_(n), .0002, d), 1)
def metal(F, D, G, n=.3): return norm(modal([f * R.uniform(.985, 1.015) for f in F], D, n_(n), G), 1)
def frotte(d, f, g0, g1):  # deux métaux qui glissent : une suite serrée de petits accrocs irréguliers
    n = n_(d + .02); o = np.zeros(n); t = 0.
    while t < d: pose(o, clic(f * R.uniform(.75, 1.3), 1.1, R.uniform(.0006, .0022), .012), t, (g0 + (g1 - g0) * t / d) * R.uniform(.3, 1)); t += R.uniform(.0012, .0045)
    return o
def goupille(k):
    o = np.zeros(n_(.46)); b = R.uniform(.94, 1.06); pose(o, clic(2600, .8, .003), 0, .30); pose(o, metal([2140 * b, 3710 * b, 5930 * b], [.006, .004, .003], [1, .7, .5], .04), .001, .20)          # le doigt prend l'anneau
    pose(o, frotte(.085, 3300 * b, .25, .8), .035, .75); pose(o, norm(filt(bruit(n_(.1)), 950, .8, 'bp') * env(n_(.1), .03, .03), 1), .035, .22)                                                      # la tige racle dans son trou
    pose(o, clic(2000, .6, .004), .128, 1.); pose(o, metal([870 * b, 1930 * b, 3160 * b, 5240 * b], [.016, .012, .008, .005], [1, .8, .55, .35], .1), .128, .7); pose(o, sourd(230, 120, .011), .128, .6)  # elle sort d'un coup
    for t, g in ((.185, .16), (.232, .10), (.268, .05)): pose(o, metal([3480 * b, 5720 * b, 8650 * b], [.011, .008, .005], [1, .8, .5], .06), t + R.uniform(-.008, .008), g); pose(o, clic(4200, 1, .0015), t, g)
    return norm(np.tanh(norm(o, 1.5)))
def cuillere(k):
    o = np.zeros(n_(.72)); b = R.uniform(.93, 1.07); pose(o, clic(2400, .6, .003), 0, .9); pose(o, sourd(330, 150, .012), 0, .8); pose(o, metal([1130 * b, 2360 * b, 3970 * b, 6100 * b], [.022, .016, .011, .007], [1, .8, .6, .35], .15), 0, .7)
    pose(o, clic(3000, .7, .0025), .017, .8); pose(o, sourd(210, 110, .010), .017, .5); n = n_(.16); pose(o, norm(filt(bruit(n), 2600, .6, 'hp') * env(n, .004, .035), 1), .030, .20)                      # percuteur, puis l'amorce qui fuse
    for t, g in ((R.uniform(.36, .42), .30), (R.uniform(.47, .53), .16), (R.uniform(.56, .60), .08)): pose(o, metal([1390 * b, 2710 * b, 4480 * b, 7020 * b], [.017, .013, .009, .006], [1, .9, .6, .4], .1), t, g); pose(o, clic(2900, .8, .003), t, g)
    return norm(np.tanh(norm(o, 1.5)))
def rebond(k):
    o = np.zeros(n_(.42)); b = R.uniform(.88, 1.14); L = [(0, 1.)] + [(R.uniform(.09, .20), R.uniform(.08, .2)) for _ in range(k % 3)]
    for t, g in L: pose(o, sourd(205 * b, 92 * b, .020), t, 1. * g); pose(o, norm(filt(bruit(n_(.06)), 900, .7) * env(n_(.06), .0004, .010), 1), t, .8 * g); pose(o, clic(2300 * b, .7, .0025), t, .7 * g); pose(o, metal([540 * b, 1210 * b, 2090 * b, 3420 * b, 5310 * b], [.024, .019, .013, .009, .005], [.9, 1, .7, .45, .25], .16), t, .55 * g)
    return norm(np.tanh(norm(o, 1.6)))
def armechute(k):
    o = np.zeros(n_(.62))
    for t, g in ((0, 1.), (R.uniform(.07, .13), .6), (R.uniform(.20, .28), .32), (R.uniform(.34, .40), .14)):
        b = R.uniform(.85, 1.2); pose(o, sourd(250 * b, 120 * b, .013), t, g); pose(o, norm(filt(bruit(n_(.06)), 1700 * b, .7) * env(n_(.06), .0004, .009), 1), t, .8 * g); pose(o, metal([760 * b, 1610 * b, 2740 * b, 4230 * b], [.013, .010, .008, .005], [1, .8, .6, .3], .1), t, .4 * g); pose(o, frotte(.03, 2800, .6, .2), t + .006, .25 * g)
    return norm(np.tanh(norm(o, 1.6)))
def arrache(k):  # la chair cède, l'os casse net, les fibres se déchirent, le sang suit
    o = np.zeros(n_(1.15)); b = R.uniform(.9, 1.12); pose(o, sourd(190 * b, 52, .055), 0, 1.); pose(o, COUP, 0, .6); pose(o, norm(filt(bruit(n_(.2)), 650, .8) * env(n_(.2), .001, .045), 1), 0, .9)
    for t, g in ((.014, 1.), (.030, .55), (.052, .75), (.081, .35)): f = b * R.uniform(.85, 1.2); pose(o, norm(modal([390 * f, 910 * f, 1680 * f, 2870 * f, 4300 * f], [.010, .008, .006, .004, .003], n_(.06)), 1), t, g); pose(o, clic(2700 * f, .6, .0022), t, .9 * g)
    n = n_(.34); h = np.zeros(n); t = 0.
    while t < .30: pose(h, env(n_(.012), .0004, R.uniform(.0012, .004)), t, R.uniform(.25, 1)); t += R.uniform(.002, .011) * (1.6 - 3 * t)
    x = np.linspace(0, 1, n); pose(o, norm((filt(bruit(n), 900, .7, 'bp') * (1 - x) + filt(bruit(n), 2300, .8, 'bp') * x) * h * np.minimum(1, 4 * (1 - x)), 1), .045, .8)
    pose(o, norm(mouille(.45, 60, (260, 1200)), 1), .06, .75); g = GICLE[n_(.05 * k):]; pose(o, norm(g * np.linspace(1, .15, len(g)), 1), .10, .65); return norm(np.tanh(norm(o, 2.)))

if __name__ == '__main__':
    B = dict(mort=MORT, mal=MAL, chair=[chair(k) for k in range(6)], tete=[tete(k) for k in range(4)], tole=[tole(k) for k in range(4)], chute=[chute(k) for k in range(4)], gicle=[norm(GICLE * np.linspace(1, .3, len(GICLE)))],
             goupille=[goupille(k) for k in range(3)], cuillere=[cuillere(k) for k in range(2)], rebond=[rebond(k) for k in range(5)], armechute=[armechute(k) for k in range(4)], arrache=[arrache(k) for k in range(4)])
    o = [np.zeros(n_(.1)), .9 * np.hanning(24), np.zeros(n_(.1) - 24)]; t = .2; J = {}   # un clic repère au début : le décodeur mp3 décale tout de quelques millièmes
    for k, L in B.items():
        J[k] = []
        for x in L:
            i = np.nonzero(np.abs(x) > .004)[0]; x = x[max(0, i[0] - 30):i[-1] + 200]; rms = np.sqrt((x ** 2).mean()); J[k].append([round(t - .1, 4), round(len(x) / FS, 4)]); o += [x, np.zeros(n_(.05))]; t += (len(x) + n_(.05)) / FS; t = sum(map(len, o)) / FS
    s = np.concatenate(o); os.makedirs(f'{RAC}/assets/son', exist_ok=True); tmp = os.path.join(os.environ.get('TMP_SON', '/tmp'), 'corps.wav')
    with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(FS); w.writeframes((np.clip(s, -1, 1) * 32000).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', f'{RAC}/assets/son/corps.mp3'], check=True)
    open(f'{RAC}/js/sons.js', 'w').write("/* DOUBLE JEU — découpe de assets/son/corps.mp3 (départ, durée en secondes après le clic repère). Écrit par outils/sons.py */\nwindow.DJ = window.DJ || {}; DJ.SONS = " + json.dumps(J, separators=(',', ':')) + ';\n'); print({k: len(v) for k, v in J.items()}, round(len(s) / FS, 1), 's', os.path.getsize(f'{RAC}/assets/son/corps.mp3') // 1024, 'ko')
