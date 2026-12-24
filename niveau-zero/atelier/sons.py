# Fabrique sons/ : de vrais enregistrements libres (0 A.D. et Flare, CC BY-SA 3.0 ; Sonic Pi, CC0), découpés, superposés et retravaillés.
# usage : python sons.py <dossier avec za/, flare-game/, sonic-pi-samples/> <sortie> [bruits|musique]
import numpy as np, subprocess, glob, json, os, sys
from scipy.signal import butter, sosfilt, fftconvolve
from concurrent.futures import ProcessPoolExecutor
D, OUT, QUOI = sys.argv[1], sys.argv[2], (sys.argv[3:] or ['bruits', 'musique'])
F = 44100; rng = np.random.default_rng(7); IDX = {}
for p in glob.glob(D + '/**/*.ogg', recursive=True) + glob.glob(D + '/**/*.flac', recursive=True): IDX.setdefault(os.path.splitext(os.path.basename(p))[0], p)
CA = {}
def lire(n, ch=1):
    if (n, ch) not in CA: CA[n, ch] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', IDX[n], '-ac', str(ch), '-ar', str(F), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64).reshape(-1, ch)
    return CA[n, ch]
def filtre(x, t, f): return sosfilt(butter(2, f, t, fs=F, output='sos'), x)
def rogne(x, s=.02):
    m = np.abs(x) > s * np.abs(x).max(); i = np.argmax(m); return x[max(0, i - 60):len(x) - np.argmax(m[::-1])]
def vite(x, r):  # plus grave et plus lent (r < 1), plus aigu et plus court (r > 1)
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
def env(x, a, d, p=1.):  # montée a, descente d (s)
    n = min(len(x), int((a + d) * F)); y = x[:n].copy(); k = int(a * F); e = np.ones(n); e[:k] = np.linspace(0, 1, k) ** 1.5 if k else 1; e[k:] = np.linspace(1, 0, n - k) ** (1.6 * p); return y * e
def L(n, g=1, r=1, deb=None, dur=None, a=.003, d=None, hp=None, lp=None, ret=0):  # une couche
    x = lire(n)[:, 0]
    x = rogne(x) if deb is None else x[int(deb * F):]
    if dur: x = x[:int(dur * r * F)]
    if r != 1: x = vite(x, r)
    if hp: x = filtre(x, 'high', hp)
    if lp: x = filtre(x, 'low', lp)
    x = x / (np.abs(x).max() + 1e-9) * g; x = env(x, a, d or max(.02, len(x) / F - a), .6 if d is None else 1)
    return np.concatenate([np.zeros(int(ret * F)), x])
def bruit(dur, f0, f1, g=1, a=.01, q=1.3, ret=0):  # souffle dont la hauteur glisse
    n = int(dur * F); X = np.zeros(n); N = 1024; w = np.hanning(N)
    for i in range(0, n - N, N // 4):
        u = i / n; f = f0 * (f1 / f0) ** u; S_ = np.fft.rfft(rng.standard_normal(N) * w); fr = np.fft.rfftfreq(N, 1 / F) + 1; X[i:i + N] += np.fft.irfft(S_ * np.exp(-(np.log(fr / f) * q) ** 2)) * w
    X = X / (np.abs(X).max() + 1e-9) * g; return np.concatenate([np.zeros(int(ret * F)), env(X, a, dur - a)])
def ton(dur, f0, f1, g=1, a=.004, ret=0, h=(1,), dec=1.):  # corps grave ou cristallin
    t = np.arange(int(dur * F)) / F; f = f0 * (f1 / f0) ** np.minimum(1, t / dur * 1.6); ph = 2 * np.pi * np.cumsum(f) / F; x = sum(np.sin(ph * k) / (i + 1) for i, k in enumerate(h)); x *= g / np.abs(x).max(); return np.concatenate([np.zeros(int(ret * F)), env(x, a, dur - a, dec)])
def cloche(f, dur, g=1, ret=0):  # verre, cristal
    t = np.arange(int(dur * F)) / F; x = sum(np.sin(2 * np.pi * f * k * t + k) * np.exp(-t * (3 + 2.2 * i) / dur * 1.6) / (i + 1) for i, k in enumerate([1, 2.76, 5.4, 8.93, 13.3]) if f * k < 18000); return np.concatenate([np.zeros(int(ret * F)), x / np.abs(x).max() * g])
def bulles(dur, n, g=1, f=(300, 1400)):
    y = np.zeros(int((dur + .2) * F))
    for _ in range(n):
        d = rng.uniform(.02, .07); t = np.arange(int(d * F)) / F; f0 = rng.uniform(*f); x = np.sin(2 * np.pi * (f0 * t + f0 * 3 * t * t)) * np.exp(-t / d * 4) * rng.uniform(.3, 1); i = int(rng.uniform(0, dur) ** 1. * F); y[i:i + len(x)] += x
    return y / np.abs(y).max() * g
def mix(*c, rev=0, sat=1.2, taille=1.6):
    n = max(map(len, c)); y = np.zeros(n)
    for x in c: y[:len(x)] += x
    if rev:
        m = int(taille * F); t = np.arange(m) / F; ir = filtre(rng.standard_normal(m), 'low', 5200) * np.exp(-t * 6.9 / taille); ir[:300] *= np.linspace(0, 1, 300); ir /= np.sqrt((ir ** 2).sum()); w = fftconvolve(y, ir); y = np.concatenate([y, np.zeros(len(w) - n)]) + w * rev
    y = np.tanh(y * sat); y = y / (np.abs(y).max() + 1e-9) * .92; k = min(len(y), 900); y[-k:] *= np.linspace(1, 0, k); m = np.abs(y) > .003; return y[:len(y) - np.argmax(m[::-1])]
def boucle(n, dur, g=1, deb=1., fondu=2.5, hp=None, lp=None, r=1):  # stéréo, raccord invisible
    x = lire(n, 2).copy();
    if r != 1: x = np.stack([vite(x[:, c], r) for c in (0, 1)], 1)
    for c in (0, 1):
        if hp: x[:, c] = filtre(x[:, c], 'high', hp)
        if lp: x[:, c] = filtre(x[:, c], 'low', lp)
    a, k = int(deb * F), int(fondu * F); m = min(int(dur * F), len(x) - a - k - 10); y = x[a:a + m + k].copy(); u = np.linspace(0, 1, k)[:, None]; y[:k] = y[:k] * np.sqrt(u) + y[m:m + k] * np.sqrt(1 - u); y = y[:m]; y *= g * .16 / (np.sqrt((y ** 2).mean()) + 1e-9); y = np.tanh(y * 1.1); b = int(.2 * F); return np.concatenate([y[-b:], y, y[:b]])
def mp3(x, k):  # vers mp3
    x = x if x.ndim == 2 else x[:, None]; return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(F), '-ac', str(x.shape[1]), '-i', '-', '-b:a', k, '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stdout

def bruits():
    R = {}
    def s(n, *v): R[n] = list(v)
    for m, src in dict(herbe='grass', pierre='rock', sable='sand', gravier='gravel').items(): s('pas-' + m, *[mix(L(f'fs_{src}{i}', 1), L(f'step_leather{i % 4 + 1}', .35)) for i in (1, 3, 4, 6, 8)])
    s('pas-neige', *[mix(L(f'fs_snow_{i}', 1), L('fs_sand2', .2)) for i in (11, 13, 15, 17)]); s('pas-bois', *[mix(L(f'fs_wood{i}', 1), L(f'step_leather{i}', .4)) for i in (1, 2, 3, 4)])
    s('pas-eau', *[mix(L('wavecrash_21', .7, 1.5 + i * .13, deb=2 + i * 2.7, dur=.4, a=.02, d=.32, hp=500), bulles(.22, 9, .5), L(f'fs_sand{i + 1}', .3)) for i in range(4)])
    s('plouf-s', *[mix(L('wavecrash_21', 1, 1.25, deb=3 + i * 3.1, dur=.8, a=.012, d=.7, hp=250), bulles(.5, 22, .55), ton(.18, 190, 70, .5)) for i in range(3)])
    s('plouf-l', *[mix(L('wavecrash_21', 1, .8, deb=4 + i * 5, dur=2.2, a=.02, d=2), L('waterfall_31', .6, .8, deb=3, dur=1.6, a=.05, d=1.4), bulles(1.4, 60, .5, (160, 900)), ton(.6, 95, 34, 1.1), rev=.15) for i in range(2)])
    s('vague', mix(L('river_raging_21', 1, .72, deb=2, dur=4.5, a=1.1, d=3.3), L('wavecrash_21', 1, .62, deb=2, dur=4, a=.9, d=3), L('waterfall_31', .6, .6, deb=5, dur=4, a=1, d=3), ton(4, 44, 32, .9, a=.9), sat=1.8, rev=.15))
    s('vapeur', mix(L('sz12', 1, .8, a=.05, d=1.7, hp=900), bruit(1.6, 6500, 2600, .5, .08)), mix(L('sz14', 1, .7, a=.04, d=1.9, hp=700), bruit(1.8, 5200, 2200, .5, .05)))
    s('saut', *[mix(bruit(.22, 380, 1500, .6, .06), L(f'step_cloth{i}', .8, .9), L('inventory_cloth', .5, 1.1 + i * .06)) for i in (1, 2, 3)])
    s('double', mix(bruit(.4, 500, 2600, .8, .05), L('perc_swoosh', .7, 1.2), cloche(1180, .5, .16, .05), L('inventory_cloth', .5)))
    s('atterrit', *[mix(L(f'fs_gravel{i}', .8, .8), ton(.2, 110, 44, 1), L(f'step_leather{i}', .5, .8), bruit(.25, 700, 250, .3)) for i in (1, 2, 4)])
    s('atterrit-l', mix(L('siegeprojectilehit_01', 1, .8), ton(.7, 80, 28, 1.3), L('falling_rocks', .5, .9), rev=.25))
    s('elan', mix(bruit(.42, 300, 2300, 1, .10), L('ambi_swoosh', .8, 1.5, a=.02, d=.5), L('windgust_11', .7, 2.4, a=.05, d=.5), ton(.25, 120, 60, .5)), mix(bruit(.4, 420, 2700, 1, .09), L('perc_swash', .6, .9), ton(.25, 130, 60, .5)))
    s('envol', mix(L('windgust_11', 1, 1.4, a=.12, d=1.4), L('ambi_dark_woosh', .8, 1.3, a=.05, d=1.4), ton(.6, 90, 40, .9), L('inventory_cloth', .5, .8), rev=.2))
    s('cape', *[mix(L('inventory_cloth', 1, .7 + i * .12), bruit(.3, 260, 700, .4, .08)) for i in range(3)])
    # ---- lancer un sort : le geste, puis la matière
    s('lance-feu', *[mix(L('fireball', 1, r), L('open_fire', .5, 1.2, a=.04, d=.6), bruit(.45, 400, 1500, .6, .04), L(f'sz1{i}', .5, 1.1, a=.02, d=.4)) for i, r in ((1, 1), (2, .86), (3, 1.12))])
    s('lance-glace', *[mix(L('freeze', .9, r), cloche(1870 * r, .8, .35), cloche(2790 * r, .6, .25, .05), bruit(.35, 5200, 2600, .4, .03), rev=.2) for r in (1, 1.15, .9)])
    s('lance-foudre', *[mix(L('shock', 1, r), bruit(.12, 7000, 2500, .8, .002), ton(.16, 1400, 90, .5, h=(1, 2, 3, 5)), rev=.15) for r in (1, 1.2, .85)])
    s('lance-eau', *[mix(L('wavecrash_21', .9, 1.4, deb=3 + i * 2, dur=.7, a=.05, d=.6, hp=300), bulles(.45, 26, .7), bruit(.4, 500, 1400, .4, .06)) for i in range(3)])
    s('lance-vent', *[mix(L('windgust_11', 1, 1.8 + i * .3, a=.08, d=.8), bruit(.55, 420, 1900, .8, .12, 2.4), L('perc_swoosh', .5, .9)) for i in range(3)])
    s('lance-terre', *[mix(L('stone_open', .8, .85 + i * .12, a=.02, d=.9), L(f'mine_stone_0{i + 2}', .7, .7), ton(.4, 75, 40, .9), L('falling_rocks', .4, 1.1, a=.05, d=.9)) for i in range(3)])
    s('lance-nature', *[mix(L(f'leaves_0{i + 2}', 1, .8), L('windleaves_10', .7, 1.2, a=.06, d=.9), L('lumber_treeexpire_01', .35, 1.4, a=.02, d=.5), cloche(620, .5, .15)) for i in range(3)])
    s('lance-lumiere', *[mix(L('heal', .8, r), L('ambi_choir', .55, 1.5 * r, a=.08, d=1), cloche(1318 * r, 1.1, .3), cloche(1976 * r, 1, .22, .07), rev=.35) for r in (1, 1.122)])
    s('lance-ombre', *[mix(L('ambi_dark_woosh', 1, r, a=.03, d=1.1), L('zombie_ment', .35, .55, a=.05, d=.9), ton(.7, 70, 42, .7), bruit(.6, 900, 220, .4, .1), rev=.3) for r in (1.4, 1.15)])
    s('lance-arcane', *[mix(L('teleport', .8, r), cloche(880 * r, .9, .3), L('ambi_glass_rub', .4, 1.4 * r, a=.05, d=.7), bruit(.3, 900, 3400, .4, .05), rev=.25) for r in (1, 1.2)])
    s('lance-sang', mix(L('gather_meat_03', 1, .8), L('burn', .5, .8, a=.03, d=.7), ton(.5, 85, 45, .7), L('heartbeat', .7, 1)), mix(L('gather_meat_07', 1, .75), L('fleshstab_01', .7, .8), ton(.5, 80, 42, .7)))
    s('lance-temps', mix(L('timestop', .9, 1.6, a=.02, d=1.5), cloche(740, 1.2, .3), cloche(740, 1, .2, .18), cloche(740, .8, .12, .36), rev=.3))
    s('lance-neant', mix(L('ambi_haunted_hum', .7, .8, a=.1, d=1.2), ton(1.1, 62, 24, 1.1, a=.03), bruit(.8, 2600, 160, .6, .15), L('teleporter', .5, .55, a=.05, d=1.2), rev=.35))
    s('lance-espace', mix(L('teleporter', 1, 1.1, a=.01, d=1.2), L('ambi_lunar_land', .4, 1.6, a=.05, d=.9), ton(.3, 240, 1700, .3), cloche(1560, .8, .22, .12), rev=.3))
    # ---- arrivée du sort
    s('choc-feu', *[mix(L('burn', .9, r, a=.004, d=1), L(f'c_1{i}', .6, 1), ton(.35, 100, 38, 1), bruit(.5, 1400, 260, .7, .006)) for i, r in ((1, 1), (3, .85), (5, 1.15))])
    s('choc-glace', *[mix(L('perc_impact1', .5, 1.3), *[cloche(rng.uniform(1900, 5200), rng.uniform(.15, .5), rng.uniform(.2, .5), rng.uniform(0, .22)) for _ in range(9)], bruit(.25, 6200, 3000, .7, .002), L('sling_stone_03', .5, 1.4), rev=.2) for _ in range(3)])
    s('choc-foudre', *[mix(bruit(.09, 8000, 3000, 1.1, .001), L('shock', .8, r), L('thunder', .7, 1.3 * r, a=.004, d=1.1), ton(.3, 130, 36, 1), sat=1.8, rev=.2) for r in (1, 1.2, .85)])
    s('choc-eau', *[mix(L('wavecrash_21', 1, 1.1, deb=2 + i * 4, dur=1, a=.006, d=.9), bulles(.6, 30, .5), ton(.25, 130, 50, .8)) for i in range(3)])
    s('choc-vent', *[mix(L('windgust_11', .9, 1.5 + .3 * i, a=.02, d=.8), bruit(.4, 1500, 330, .9, .01, 2), ton(.25, 100, 45, .6)) for i in range(2)])
    s('choc-terre', *[mix(L(f'siegeprojectilehit_0{i}', 1, .85), L('falling_rocks', .6, 1, a=.01, d=1.4), ton(.5, 82, 30, 1.2)) for i in (1, 2, 3)])
    s('choc-nature', *[mix(L(f'lumber_treeexpire_0{i}', .8, .9, a=.002, d=1), L(f'leaves_0{i + 3}', .8), ton(.25, 120, 52, .8)) for i in (2, 3)])
    s('choc-lumiere', *[mix(cloche(1046 * r, 1.4, .5), cloche(1568 * r, 1.2, .35), bruit(.4, 5200, 1800, .6, .002), ton(.4, 120, 45, .8), L('ambi_choir', .35, 1.3 * r, a=.03, d=1), rev=.35) for r in (1, 1.122)])
    s('choc-ombre', *[mix(L('ambi_dark_woosh', .8, 1.6 * r, a=.004, d=.9), ton(.7, 95, 27, 1.2), L('zombie_hit', .5, .6), bruit(.5, 1100, 130, .6, .004), rev=.25) for r in (1, .85)])
    s('choc-arcane', *[mix(L('mage' if 0 else 'spikes', .7, 1.2 * r), cloche(1320 * r, .9, .35), ton(.35, 130, 44, .9), bruit(.3, 3600, 900, .6, .002), rev=.25) for r in (1, 1.18)])
    s('choc-neant', mix(ton(1.4, 110, 22, 1.4), L('ambi_haunted_hum', .5, .6, a=.01, d=1.3), bruit(1, 3000, 90, .8, .003), L('perc_impact2', .7, .6), rev=.4, sat=1.7))
    # ---- explosions
    s('boum-s', *[mix(L(f'siegeprojectilehit_0{i}', .8, 1.15), bruit(.35, 1700, 220, .9, .002), ton(.3, 125, 42, 1)) for i in (1, 3, 4)])
    s('boum-m', *[mix(L('explode_debris_20', 1, r, a=.002, d=2.4), bruit(.8, 1400, 110, .9, .002), ton(.8, 96, 28, 1.3), L('siegeprojectilehit_02', .6, .8), sat=1.8, rev=.15) for r in (1.15, 1, .9)])
    s('boum-l', *[mix(L('explode_debris_20', 1, .62, a=.002, d=4.6), L('thunder_10', .8, .8, a=.05, d=5), ton(2.2, 74, 19, 1.7), bruit(1.6, 1000, 60, 1, .002), L(f'building_collapse_large_0{i}', .7, .8, a=.3, d=4.5), sat=2.2, rev=.3, taille=3) for i in (1, 2)])
    s('tonnerre', mix(bruit(.18, 7500, 1500, 1, .001), L('thunder_10', 1, 1, d=8), ton(1.2, 70, 26, .8), sat=1.6), mix(bruit(.15, 8000, 1800, 1, .001), L('thunder_11', 1, 1, d=8), sat=1.6))
    s('ruine', *[mix(L(f'building_collapse_large_0{i}', 1, 1, d=5), L('lumber_treeexpire_02', .6, .7), ton(.6, 80, 32, .8)) for i in (1, 2)])
    s('arbre', *[mix(L(f'lumber_treeexpire_0{i}', 1, .8), L('leaves_06', .6, .7, ret=.4), L('siegeprojectilehit_03', .5, .7, ret=1.0)) for i in (1, 3, 4)])
    s('pierre', *[mix(L('falling_rocks', 1, r, a=.005, d=2.4), L('stone_open', .6, .7), ton(.6, 66, 30, .9)) for r in (.8, .95)])
    s('pics', mix(L('spikes', 1, .8), L('stone_open', .6, 1.4, a=.005, d=.5), ton(.25, 90, 40, .7)), mix(L('mine_stone_04', 1, .7), L('spikes', .7, .7), ton(.25, 85, 40, .7)))
    s('batit', mix(L('con_stone_02', 1), L('con_wood_05', .8, ret=.18), L('con_wood_09', .8, ret=.36), L('stone_open', .6, 1.2), L('level_up', .25, 1.2, ret=.3)))
    s('rayon', mix(L('ambi_lunar_land', .8, 1.5, a=.05, d=1.8), bruit(1.8, 1500, 2600, .6, .1, 2.6), ton(1.8, 92, 84, .5, a=.05, h=(1, 2, 3, 4, 5)), L('open_fire_loop', .4, 1.3, a=.05, d=1.6), rev=.25))
    s('meteore', mix(L('minecart', .5, .5, a=.6, d=2.4, lp=900), bruit(2.4, 3200, 260, 1, 1.2, 2), ton(2.4, 300, 62, .5, a=.8, h=(1, 2, 3)), L('open_fire', .5, .7, a=.5, d=2), rev=.2))
    s('gel', *[mix(L('freeze', 1, .7 * r), *[cloche(rng.uniform(1500, 4600), .25, .3, rng.uniform(0, .8)) for _ in range(16)], L('con_wood_03', .4, 1.8), L('ambi_glass_rub', .4, 1, a=.1, d=1.2), rev=.25) for r in (1, 1.2)])
    s('soin', mix(L('heal', 1), cloche(1046, 1.4, .25, .05), cloche(1318, 1.3, .2, .16), cloche(1568, 1.3, .2, .28), L('ambi_choir', .4, 1.2, a=.2, d=1.2), rev=.35))
    s('bouclier', mix(L('shield', .8, .8), cloche(523, 1.3, .4), L('ambi_glass_hum', .6, 1.5, a=.03, d=1.1), bruit(.5, 600, 2200, .4, .1), rev=.3)); s('pare', *[mix(L(f'shield_metal_0{i}', 1), L('block', .7), cloche(1480, .4, .15)) for i in (1, 4, 7)])
    s('appel', mix(L('warcry', .45, .7), L('drum_tom_lo_hard', 1, .7), L('ambi_dark_woosh', .7, .9, a=.05, d=1.8), L('ambi_choir', .5, .75, a=.2, d=1.7), rev=.4, taille=2.4))
    # ---- corps à corps
    s('siffle', *[mix(L(f'sword_attack_{i:02d}', 1), bruit(.24, 900, 3200, .6, .07, 2)) for i in (1, 3, 5, 8, 11)]); s('siffle-l', *[mix(L('melee_attack', 1, .62), bruit(.42, 380, 1700, 1, .16, 2), L('windgust_11', .4, 2.4, a=.05, d=.4)) for _ in range(3)])
    s('siffle-poing', *[mix(bruit(.16, 500, 1500, 1, .05, 1.8), L(f'step_cloth{i}', .5, 1.2)) for i in (1, 2, 4)])
    s('poing', *[mix(L(f'fleshimp_1{i}', 1, .85), ton(.16, 150, 52, 1.1), bruit(.08, 2400, 700, .5, .001)) for i in (0, 1, 2)]); s('poing-l', *[mix(L(f'fleshimp_1{i}', 1, .62), ton(.45, 105, 32, 1.5), L('siegeprojectilehit_02', .5, 1), bruit(.2, 1900, 300, .6, .001), sat=1.8) for i in (0, 2)])
    s('tranche', *[mix(L(f'fleshstab_0{i}', 1), L(f'swordhit_1{i + 1}', .55), ton(.12, 130, 60, .6)) for i in (1, 2, 3)]); s('metal', *[mix(L(f'swordhit_1{i}', 1), cloche(2100 + i * 130, .5, .12)) for i in (0, 2, 4, 6, 8)])
    s('degaine', mix(L('inventory_metal', .8, 1.1), bruit(.3, 2600, 6400, .6, .1, 2.4), cloche(3150, .8, .2, .08))); s('lourd', *[mix(L(f'siegeprojectilehit_0{i}', 1, .7), ton(.5, 74, 28, 1.4), L('falling_rocks', .3, 1.2, a=.02, d=.7)) for i in (2, 4)])
    # ---- monstres
    s('grogne', *[mix(L('minotaur_phys', 1, .9)), mix(L('goblin_ment', 1, .7)), mix(L('zombie_phys', 1, .85)), mix(L('lion_attack1', 1, .9)), mix(L('wyvern_phys', 1, .8))] if 0 else [mix(L(n, 1, r)) for n, r in (('minotaur_phys', .9), ('goblin_ment', .7), ('zombie_phys', .85), ('lion_attack1', .9), ('wyvern_phys', .8))])
    s('blesse', *[mix(L(n, 1, r)) for n, r in (('goblin_hit', .8), ('minotaur_hit', 1), ('zombie_hit', .9), ('wyvern_hit', .85), ('antlion_hit', .8))]); s('creve', *[mix(L(n, 1, r), bruit(.6, 900, 200, .3, .05), rev=.2) for n, r in (('goblin_die', .75), ('minotaur_die', .85), ('zombie_die', .8), ('wyvern_die', .8), ('antlion_die', .75))])
    s('rugit', mix(L('lion_attack1', 1, .5, d=3), L('elephant_attack1', .6, .5, d=3), L('minotaur_critdie', .7, .5), ton(2.4, 58, 30, .9, a=.1, h=(1, 2, 3)), rev=.5, taille=3, sat=2), mix(L('lion_attack2', 1, .45, d=3), L('elephant_attack3', .6, .45, d=3), L('wyvern_ment', .6, .5), ton(2.6, 52, 28, .9, a=.1, h=(1, 2, 3)), rev=.5, taille=3, sat=2))
    s('mal', *[mix(L(n, .9, 1), L('fleshimp_10', .6), ton(.14, 120, 55, .6)) for n in ('male_hit', 'male_death_09')]); s('coeur', mix(L('heartbeat', 1))); s('poule', *[mix(L(f'chicken_1{i}', 1)) for i in (0, 1, 2, 3)])
    # ---- carnet, menus, récompenses
    s('envol-oiseaux', *[mix(*[mix(L('inventory_cloth', rng.uniform(.4, 1), rng.uniform(1.5, 2.1), ret=k * .07 + rng.uniform(0, .04))) for k in range(14)], bruit(.9, 900, 2200, .25, .1)) for _ in range(2)]); s('page', mix(L('inventory_page', 1), L('inventory_book', .4))); s('clic', mix(L('inventory_gem', .8, 1.3), cloche(1760, .25, .2))); s('pose', mix(L('inventory_gem', 1), cloche(1318, .5, .3), cloche(1976, .5, .2, .06))); s('retire', mix(L('inventory_cloth', .8), cloche(988, .3, .2))); s('refus', mix(L('no_mana', 1)))
    s('niveau', mix(L('level_up', 1), L('ambi_choir', .4, 1.5, a=.1, d=1.4), *[cloche(f, 1.5, .22, i * .07) for i, f in enumerate((784, 988, 1175, 1568))], rev=.4)); s('rang', mix(L('level_up', .8, .75), L('drum_tom_lo_hard', 1, .6), L('drum_tom_lo_hard', .8, .6, ret=.35), L('ambi_choir', .8, 1, a=.1, d=1.6), L('drum_cymbal_soft', .5, .9), *[cloche(f, 2, .2, .3 + i * .09) for i, f in enumerate((587, 784, 988, 1175, 1568))], rev=.5, taille=3))
    s('butin', mix(L('flying_loot', .8), L('inventory_coins', .6), cloche(1568, .7, .25, .08))); s('defaite', mix(L('ambi_piano', .8, .7), L('ambi_dark_woosh', .7, .6, a=.1, d=2.4), ton(2, 62, 40, .5, a=.2), rev=.5, taille=3)); s('boss', mix(L('misc_cineboom', 1, .9), L('elephant_attack2', .5, .4, ret=.3), L('ambi_choir', .6, .5, a=.4, d=3), L('drum_tom_lo_hard', .8, .5, ret=.5), L('drum_tom_lo_hard', .9, .5, ret=1.0), rev=.5, taille=3.5, sat=2))
    s('faille', mix(L('ambi_dark_woosh', 1, .7, a=.1, d=2.4), L('teleporter', .7, .6), ton(1.6, 48, 110, .6, a=.3, h=(1, 2, 3)), rev=.4)); s('fusion', mix(L('ambi_swoosh', .8, .8, a=.3, d=1.6), L('teleporter', .5, .8), L('misc_cineboom', .8, 1.3, ret=.55), L('ambi_choir', .6, 1.1, a=.3, d=1.4), *[cloche(f, 1.6, .2, .55 + i * .05) for i, f in enumerate((880, 1318, 1760))], rev=.45, taille=2.6)); s('secret', mix(L('ambi_choir', 1, .75, a=.4, d=2), L('ambi_glass_hum', .6, .8, a=.3, d=2.5), *[cloche(f, 2.6, .28, .2 + i * .17) for i, f in enumerate((659, 740, 988, 1318, 1480, 1976))], L('misc_cineboom', .5, .8, ret=1.1), rev=.6, taille=3.5))
    B = dict(jour=boucle('day_temperate_gen_01', 40, 1), jour2=boucle('day_temperate_gen_03', 40, 1, 20), tropical=boucle('day_tropical_10', 26, 1), feuilles=boucle('windleaves_10', 3, 1, .2, 1), nuit=boucle('forest_owl_loop', 9, .8, .2, 1.5), vent=boucle('wind_11', 40, 1), tempete=boucle('windstorm_11', 40, 1), neige=boucle('snowstorm_11', 40, 1), pluie=boucle('rain_11', 30, 1), mer=boucle('wave_21', 24, 1), riviere=boucle('river_med_21', 20, 1), cascade=boucle('waterfall_31', 20, 1), torrent=boucle('river_raging_21', 20, 1), grotte=boucle('cave_wind_loop', 18, 1, .3), feu=boucle('sp_12', 3.4, 1, .3, 1.), village=boucle('amb_trade_11', 16, .8), lave=boucle('cave_wind_loop', 24, 1, .3, r=.6), sousleau=boucle('river_slow_21', 24, 1, r=.6, lp=420), magie=boucle('ambi_lunar_land', 5, .8, .3, 1.8, r=.7) if len(lire('ambi_lunar_land')) > 9 * F * .7 else boucle('ambi_glass_hum', 5, .8, .2, 1.5, r=.6))
    os.makedirs(OUT, exist_ok=True); J, T = {}, [('s', n, i, x) for n, v in R.items() for i, x in enumerate(v)] + [('b', n, 0, x) for n, x in B.items()]
    with ProcessPoolExecutor(4) as e: M = list(e.map(mp3, [t[3] for t in T], ['112k' if t[0] == 'b' else '96k' for t in T]))
    for g, f in (('s', 'bruits.mp3'), ('b', 'ambiances.mp3')):
        o = 0; J[g] = {}
        with open(f'{OUT}/{f}', 'wb') as h:
            for t, m in zip(T, M):
                if t[0] != g: continue
                h.write(m); J[g].setdefault(t[1], []).append([o, len(m)] + ([round((len(t[3]) - int(.4 * F)) / F, 4)] if g == 'b' else [])); o += len(m)
        print(f, o // 1024, 'Ko', len(J[g]), 'noms')
    json.dump(J, open(f'{OUT}/banque.json', 'w'), separators=(',', ':'))

PISTES = dict(titre=['Sunrise'], valbrume=['Highland_Mist', 'As_Seasons_Change', 'Eastern_Dreams'], village=['Tavern_in_the_Mist', 'Mountain_Idyll'], foret=['forest_theme'], givre=['Midwinter'], canyon=['Sands_of_Time'], volcan=['Peaks_of_Atlas'], cristal=['magical_theme'], lagune=["Water's_Edge"], celeste=['Elysian_Fields'], nuit=['Albian_Nocturne'], combat=['Taiko_1', 'Taiko_2', 'battle_theme'], boss=['boss_theme', 'Hill_of_Sorrows'], victoire=['You_are_Victorious!'])
def piste(a):  # en morceaux de 16 s qui se recouvrent de 0,3 s : jamais plus de deux en mémoire
    n, p, k = a; x = lire(p, 2); r = np.sqrt((x ** 2).mean()); x = np.tanh(x * .13 / r * 1.05); m = np.abs(x).max(1) > .004; x = x[np.argmax(m):len(x) - np.argmax(m[::-1])]; x = x[:210 * F]; q = int(4 * F); 
    if len(x) == 210 * F: x[-q:] *= np.linspace(1, 0, q)[:, None]
    nom = f'{n}{k}'; o = 0; I = []; P, R = 16 * F, int(.3 * F)
    with open(f'{OUT}/musique-{nom}.mp3', 'wb') as h:
        for i in range(0, len(x), P): m = mp3(x[i:i + P + R], '96k'); h.write(m); I.append([o, len(m)]); o += len(m)
    return n, nom, p, round(len(x) / F, 2), I, o
def musique():
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor(4) as e: R = list(e.map(piste, [(n, p, k) for n, v in PISTES.items() for k, p in enumerate(v)]))
    J = {}; [J.setdefault(n, []).append(dict(f=nom, titre=p, d=d, i=I)) for n, nom, p, d, I, o in R]; json.dump(J, open(f'{OUT}/musique.json', 'w'), separators=(',', ':')); print('musique', sum(r[5] for r in R) // 1048576, 'Mo')
if 'bruits' in QUOI: bruits()
if 'musique' in QUOI: musique()
