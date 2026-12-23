"""mixage : rend chaque piste seule avec LMMS, mesure sa force pondérée comme l'oreille (courbe A) et écrit outils/mixage.json (gain par piste) pour atteindre les cibles
usage : python outils/mixage.py morceau…   puis python outils/musique.py"""
import sys, os, subprocess, glob, json, re, numpy as np, fcntl
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import musique as X
CIBLE = [('Trompette bouchée|Accordéon|Clarinette|Sifflement|Harmonica|Cordes pont|^Trompettes?$|Cors|Guitare espion', -25), ('Violons en course|Cordes staccato|Arpège|Clavecin', -33), ('^Violons', -27), ('Batterie', -24.5), ('Grosse caisse|Taïkos', -39), ('Impulsion', -45), ('Timbales', -42), ('Cuivres', -27.5), ('Contrebasses', -39), ('Violoncelles', -36), ('Contrebasse|Basse', -32.5), ('Balais|Percussions bossa|Charley|Shaker|Percussions fines', -35.5), ('Congas|Bongos', -31), ('Caisse claire', -32), ('Nappe|^Cordes$|Chœur|Cordes tenues', -36.5), ('Vibraphone|Piano|Guitare nylon|Orgue', -31.5), ('Guitare étouffée', -32), ('^Guitare$', -28), ('Guitare saturée', -31), ('Acide', -31), ('Pizzicati', -30), ('Cordes graves', -35), ('Cordes tremolo', -31.5), ('Cloche', -34)]
def force(x):
    n = 8192; m = x.mean(1); F = [np.abs(np.fft.rfft(m[i:i + n] * np.hanning(n))) ** 2 for i in range(0, len(m) - n, n // 2)]; f = np.fft.rfftfreq(n, 1 / 44100); f2 = f * f
    A = (12194 ** 2 * f2 * f2 / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2) + 1e-9)) * 1.2589; p = np.array([(q * A * A).sum() for q in F]) * 2 / (n * n * .375); a = p > p.max() * .01; return 10 * np.log10(p[a].mean() + 1e-12)
if __name__ == '__main__':
    J = f'{X.RAC}/outils/mixage.json'
    for k in sys.argv[1:]:
        M = X.MORCEAUX[k](); d = f'{X.TMP}/mix_{k}'; subprocess.run(['rm', '-rf', d]); os.makedirs(d); open(d + '.mmp', 'w').write(X.projet(M)); subprocess.run(['lmms', '--allowroot', 'rendertracks', d + '.mmp', '-o', d, '-f', 'wav', '-a', '-x', '1', '-i', 'linear'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, QT_QPA_PLATFORM='offscreen')); F = {int(re.match(r'(\d+)_', os.path.basename(f))[1]): f for f in glob.glob(d + '/*.wav')}; b = min(F); R = {}
        for i, p in enumerate(M.p):
            m = force(X.lit(F[i + b])); c = next(v for e, v in CIBLE if re.search(e, p[0])); R[p[0]] = c - m; print(f'{k:7}{p[1]:8}{p[0]:22} mesuré {m:6.1f} cible {c}')
        with open(J, 'a+') as f:
            fcntl.flock(f, fcntl.LOCK_EX); f.seek(0); t = f.read(); D = json.loads(t) if t else {}; o = D.setdefault(k, {}); [o.__setitem__(n, round(o.get(n, 1) * 10 ** (v / 20), 3)) for n, v in R.items()]; f.seek(0); f.truncate(); json.dump(D, f, ensure_ascii=False, indent=1)
