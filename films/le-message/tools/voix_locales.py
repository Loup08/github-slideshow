"""Voix faites ici, sans service extérieur (modèle libre Qwen3-TTS, licence Apache 2.0).

Les prises brutes sont dans voix/sources/locales/. Ce script leur donne leur lieu (pièce, téléphone, porte)
et écrit voix/partie-N/*.mp3 + index.json (texte, durée, volume image par image pour les lèvres, instants des mots).
Usage : python tools/voix_locales.py        (numpy, scipy, soundfile, ffmpeg avec rubberband)
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve, lfilter, resample_poly
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.path.join(ROOT, 'voix/sources/locales'); SR = 44100
# id : (prise, lieu, sous-titre, réglages)
P1 = {
 'l01': ('l01', 'lea', 'Maman ? Tu es rentrée ?', {'souffle': .5}), 'l02': ('l02', 'lea', 'Un message…', {}),
 'l05': ('l05', 'lea', '47 ? Mais… il est 44.', {}),
 'l06': ('l06', 'msg', 'Léa. C’est moi… Enfin… c’est toi.', {}), 'l07': ('l07', 'msg', 'Ne monte pas l’escalier. Quoi qu’il arrive, ne monte pas !', {}),
 'l08': ('l08', 'msg', 'Il connaît… ta voix.', {}),
 'l09': ('l09', 'chose', 'Léa… Viens. Monte.', {}), 'l10': ('l10', 'lea', 'Non ! Non, non, non, non… Je monte pas !', {}),
 'l11': ('l06', 'lea', 'Léa. C’est moi… Enfin… c’est toi.', {}),          # la même prise que le message : c'est elle qui l'enregistre
 'l12': ('l07', 'lea', 'Ne monte pas l’escalier…', {'phrase': 1}),
 'l13': ('l13', 'chose', 'Trop tard.', {'tempo': '.64'}),
 'l03': ('l03', 'robot', 'Vous avez un nouveau message.', {}), 'l04': ('l04', 'robot', 'Reçu aujourd’hui, à 23 h 47.', {}),
 'l14': ('l14', 'robot', 'Message enregistré.', {}), 'l16': ('l16', 'robot', 'Reçu aujourd’hui, à 23 h 51.', {}),
 'l17': ('l17', 'maman', 'Léa ? C’est maman…', {}), 'l18': ('l18', 'maman', 'N’ouvre pas la porte ! C’est pas moi.', {}),
}
P2 = {
 'm01': ('m01', 'lea', 'Maman ?', {}), 'm02': ('m02', 'lea', 'C’est pas elle.', {}), 'm03': ('m03', 'lea', 'Tu as tes clés… Pourquoi tu frappes ?', {}), 'm04': ('m04', 'lea', 'Non… Pas encore…', {'souffle': .35}),
 'p01': ('p01', 'porte', 'Léa ? C’est maman…', {}), 'p02': ('p02', 'porte', 'Maman… Tu es rentrée.', {}), 's01': ('l18', 'souvenir', 'N’ouvre pas la porte ! C’est pas moi.', {}),
 't01': ('l17', 'maman', 'Léa ? C’est maman…', {}), 't02': ('l18', 'maman', 'N’ouvre pas la porte ! C’est pas moi.', {}),
 'r01': ('l14', 'robot', 'Message enregistré.', {}), 'r02': ('l03', 'robot', 'Vous avez un nouveau message.', {}), 'r03': ('l04', 'robot', 'Reçu aujourd’hui, à 23 h 47.', {}),
 'c00': ('c00', 'chose', 'Léa…', {'tempo': '.48'}), 'n01': ('n01', 'msg', 'Léa. C’est moi.', {'souffle': .2}), 'n02': ('n02', 'msg', 'Monte… l’escalier.', {}),
}
NIVEAU = dict(lea=-16, msg=-17.5, robot=-18, maman=-17.5, porte=-19, souvenir=-19, chose=-15)
R = np.random.default_rng(5)


def filtre(x, bas=None, haut=None, o=2):
    if bas: x = sosfiltfilt(butter(o, bas, 'high', fs=SR, output='sos'), x)
    if haut: x = sosfiltfilt(butter(o, haut, 'low', fs=SR, output='sos'), x)
    return x
def piece(x, t60, part, pre=.008, haut=6000):
    """Réverbération naturelle : un bruit qui s'éteint, comme une vraie pièce."""
    n = int(t60 * 1.2 * SR); h = R.standard_normal(n) * np.exp(-6.9 * np.arange(n) / SR / t60); h = filtre(h, 180, haut); h /= np.sqrt((h ** 2).sum())
    y = np.concatenate([np.zeros(int(pre * SR)), fftconvolve(x, h)]); s = np.concatenate([x, np.zeros(len(y) - len(x))]); return s + part * y
def rubber(x, *f):
    with tempfile.TemporaryDirectory() as d:
        sf.write(d + '/a.wav', x / (abs(x).max() + 1e-9) * .8, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/a.wav', '-af', 'rubberband=' + ':'.join(f), d + '/b.wav'], check=True); return sf.read(d + '/b.wav')[0]
def chuchote(x):
    """La même phrase, en chuchoté : le timbre de la bouche est gardé, les cordes vocales sont remplacées par du souffle."""
    y = resample_poly(x, 160, 441); fs = 16000; n, h, p = 480, 120, 18; w = np.hanning(n); o = np.zeros(len(y) + n)
    for i in range(0, len(y) - n, h):
        s = y[i:i + n] * w; r = np.correlate(s, s, 'full')[n - 1:n + p]
        if r[0] < 1e-7: continue
        r[0] *= 1.0005; M = r[abs(np.subtract.outer(range(p), range(p)))]; a = np.linalg.solve(M, r[1:]); g = np.sqrt(max(r[0] - a @ r[1:], 1e-12) / n)
        o[i:i + n] += lfilter([1], np.r_[1, -a], R.standard_normal(n) * g) * w
    return filtre(resample_poly(o, 441, 160)[:len(x)], 500)
def telephone(x, sale=1.):
    y = filtre(x, 220, 4200, 3); y = np.tanh(1.1 * y / (abs(y).max() + 1e-9)); t = np.arange(len(y)) / SR
    k = np.arange(len(y)) + SR * .00012 * np.sin(2 * np.pi * .9 * t); y = np.interp(k, np.arange(len(y)), y)      # bande qui flotte un peu
    return y + sale * .0015 * filtre(R.standard_normal(len(y)), 500, 3500)
def lieu(x, r, tp='.84'):
    x = x / (abs(x).max() + 1e-9)
    if r == 'lea': return piece(filtre(x, 75), .38, .09)
    if r == 'msg': return telephone(piece(x + .08 * chuchote(x), .3, .05))
    if r == 'maman': return telephone(x)
    if r == 'robot': return telephone(x, .5)
    if r == 'souvenir': return piece(telephone(x, .3), 1.4, .30, .03, 3000)
    if r == 'porte': return piece(filtre(x, 110, 2400, 1), .8, .22, .015, 2200)
    if r == 'chose':
        g = rubber(x, 'pitch=.72', 'tempo='+tp, 'formant=shifted'); s = rubber(chuchote(x), 'pitch=.86', 'tempo='+tp); n = min(len(g), len(s)); g, s = g[:n], s[:n]; b = rubber(x, 'pitch=.36', 'tempo='+tp, 'formant=shifted')[:n]; b = np.pad(b, (0, n - len(b)))
        N = lambda v: v / (np.sqrt((v ** 2).mean()) + 1e-9); return piece(N(g) + .45 * N(s) + .30 * filtre(N(b), None, 500), 1.3, .26, .02, 4500)
def coupe(x, seuil=.018):
    e = np.sqrt(np.convolve(x ** 2, np.ones(882) / 882, 'same')); k = np.flatnonzero(e > seuil * e.max()); a, b = max(0, k[0] - int(.04 * SR)), min(len(x), k[-1] + int(.12 * SR)); x = x[a:b].copy(); n = int(.02 * SR); x[:n] *= np.linspace(0, 1, n); x[-3 * n:] *= np.linspace(1, 0, 3 * n); return x
def phrase1(x):
    """Garde ce qui précède le premier vrai silence."""
    e = np.sqrt(np.convolve(x ** 2, np.ones(1764) / 1764, 'same')); m = e < .05 * e.max(); c = 0
    for i in range(int(.7 * SR), len(x)):
        c = c + 1 if m[i] else 0
        if c > .11 * SR: return x[:i]
    return x
def mots(x, sub):
    """Instant de chaque mot : les syllabes se partagent les moments où la voix parle vraiment."""
    e = np.sqrt(np.convolve(x ** 2, np.ones(1323) / 1323, 'same'))[::441]; a = e > .07 * e.max(); W = sub.split(' '); lire = {'47': 'quarantesept', '44.': 'quarantequatre', '23\u00a0h\u00a047.': 'vingttroiseuresquarantesept', '23\u00a0h\u00a051.': 'vingttroiseurescinquanteetune'}
    syl = lambda w: max(1, len(re.findall('[aeiouyéèêàôûîù]+', re.sub('[qg]u', 'q', lire.get(w, w.lower())))) - (len(w) > 5 and w.rstrip('.,…\u00a0?!').endswith('e')))
    G = [[]]; [(G[-1].append(w), w[-1] in '.,…?!' and G.append([])) for w in W]; G = [g for g in G if g]
    k = np.flatnonzero(a); A, B = k[0], k[-1] + 1; trous = []; d = None                           # les plus longs silences séparent les phrases
    for q in range(A, B + 1):
        if q < B and not a[q]: d = q if d is None else d
        elif d is not None: trous.append((q - d, d, q)); d = None
    T = sorted(sorted(trous)[::-1][:len(G) - 1], key=lambda v: v[1])
    if len(T) < len(G) - 1: G, T = [W], []
    D = [A] + [v[2] for v in T]; F = [v[1] for v in T] + [B]; M = []
    for g, d, f in zip(G, D, F): p = np.r_[0, np.cumsum([syl(w) for w in g])]; M += [round(float(d + (f - d) * q / p[-1]) / 100, 2) for q in p[:-1]]
    return M
def souffle(x, sec):
    """Allonge le plus long silence de la phrase."""
    e = np.sqrt(np.convolve(x ** 2, np.ones(1323) / 1323, 'same')); a = e > .05 * e.max(); b = d = None
    for q in range(np.flatnonzero(a)[0], np.flatnonzero(a)[-1] + 1):
        if not a[q]: d = q if d is None else d
        elif d is not None: b = (q - d, d) if b is None or q - d > b[0] else b; d = None
    m = b[1] + b[0] // 2; n = int(.01 * SR); u, v = x[:m].copy(), x[m:].copy(); u[-n:] *= np.linspace(1, 0, n); v[:n] *= np.linspace(0, 1, n); return np.r_[u, np.zeros(int(sec * SR)), v]
def main():
    for ep, T in (('partie-1', P1), ('partie-2', P2)):
        out = os.path.join(ROOT, 'voix', ep); ix = {}
        for i, (src, r, sub, o) in T.items():
            x, fs = sf.read(os.path.join(SRC, src + '.flac')); x = coupe(resample_poly(x, SR // 300, fs // 300))
            if o.get('phrase'): x = coupe(phrase1(x))
            if o.get('souffle'): x = souffle(x, o['souffle'])
            sec = rubber(x, 'pitch=1', 'tempo='+o.get('tempo', '.84')) if r == 'chose' else x; y = lieu(x, r, o.get('tempo', '.80')); f = os.path.join(out, i + '.mp3')
            with tempfile.TemporaryDirectory() as d:
                sf.write(d + '/a.wav', y / abs(y).max() * .9, SR); k = f'loudnorm=I={NIVEAU[r]}:TP=-1.5:LRA=11'
                p = subprocess.run(['ffmpeg', '-hide_banner', '-i', d + '/a.wav', '-af', 'apad=whole_dur=4,' + k + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; m = json.loads(p[p.rindex('{'):])
                g = min(NIVEAU[r] - float(m['input_i']), 14); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/a.wav', '-af', f'volume={g:.2f}dB,alimiter=limit=.84:level=false', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '192k', f], check=True)
            n = SR // 30; e = np.array([np.sqrt((sec[j:j + n] ** 2).mean()) for j in range(0, len(sec), n)]); e = np.minimum(1, e / e.max() * 1.15)
            ix[i] = dict(role=r, sub=sub, dur=round(len(sec) / SR, 2), env=[round(float(v), 2) for v in e], mots=mots(sec, sub)); print(ep, i, r, ix[i]['dur'], sub, ix[i]['mots'])
        json.dump(ix, open(os.path.join(out, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__': main()
