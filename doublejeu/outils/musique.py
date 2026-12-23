"""musique de DOUBLE JEU : écrit les projets LMMS (musique/*.mmp, à ouvrir dans LMMS) puis les fait rendre par LMMS couche par couche.
usage : python outils/musique.py [morceau…]     (lmms, ffmpeg, numpy, banque FluidR3_GM.sf2)
Trois couches qui s'additionnent, même longueur, même tempo : calme, soupcon, combat. Écrit assets/son/mus_*.mp3 et js/partitions.js"""
import numpy as np, subprocess, os, sys, json, re, wave
from concurrent.futures import ThreadPoolExecutor
RAC = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); TMP = os.environ.get('TMP_SON', '/tmp'); SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
N, D, S = 48, 24, 12; BAR = 192     # noire, croche, double croche, mesure
PC = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
def midi(s): m = re.match(r'([a-g])([#b]?)(\d)$', s); return PC[m[1]] + (m[2] == '#') - (m[2] == 'b') + 12 * (int(m[3]) + 1)
QUAL = {'m6': (0, 3, 7, 9), 'mM': (0, 3, 7, 11), 'm7': (0, 3, 7, 10), 'm9': (0, 3, 10, 14), '7b9': (0, 4, 10, 13), '7': (0, 4, 7, 10), '13': (0, 4, 10, 21), 'M7': (0, 4, 7, 11), 'h': (0, 3, 6, 10), 'm': (0, 3, 7), '': (0, 4, 7), '5': (0, 7)}
def accord(s): m = re.match(r'([A-G])([#b]?)(.*)$', s); return (PC[m[1].lower()] + (m[2] == '#') - (m[2] == 'b')) % 12, QUAL[m[3]]

class Morceau:
    def __init__(s, nom, bpm, mesures, ton=0, swing=0, boucle=True): s.nom, s.bpm, s.n, s.ton, s.swing, s.boucle = nom, bpm, mesures, ton, swing, boucle; s.p = []; s.r = np.random.default_rng(abs(hash(nom)) % 1 + len(nom) * 77)
    def piste(s, nom, couche, son, vol, notes, pan=0, fx=1, jeu=5, fixe=False):
        """son : numéro GM, ('kit', n) ou nom d'un synthé LMMS ; notes : (départ, durée, midi, force 0-127)"""
        o = []
        for t, d, m, v in notes:
            if s.swing and t % N == D: t += s.swing; d = max(4, d - s.swing)
            t += int(s.r.integers(0, 2)) if jeu and t else 0; o.append((int(t), max(3, int(d)), int(m) + (0 if fixe or isinstance(son, tuple) else s.ton), int(np.clip(v + s.r.integers(-jeu, jeu + 1), 8, 127))))
        s.p.append((nom, couche, son, vol, pan, fx, sorted(o)))
    # --- écriture
    def melo(s, txt, mes, vel=84, oct=0, u=D, leg=.92):
        o = []; t = mes * BAR
        for k in txt.replace('|', ' ').split():
            n, d = k.split(':'); d = float(d) * u
            if n != 'r': o.append((t, d * leg, midi(n) + 12 * oct, vel + (8 if t % BAR == 0 else 0)))
            t += d
        return o
    def bat(s, lignes, mes, vel=(58, 80, 104)):
        """lignes : {note: 'x...o...X...'} une ou plusieurs mesures de 16 ; . rien, o doux, x moyen, X fort"""
        return [(m * BAR + i * S, S, n, vel['oxX'.index(c)]) for m in mes for n, l in lignes.items() for i, c in enumerate(l[(m * 16) % len(l):(m * 16) % len(l) + 16]) if c != '.']

def voicings(prog, bas, haut, nb=4):
    """accords serrés, chaque voix bouge le moins possible"""
    out = []; prec = None
    for a in prog:
        r, q = accord(a); pcs = [(r + i) % 12 for i in q]; pcs = pcs[1:] + pcs[:1] if len(pcs) > nb else pcs; pcs = sorted(pcs[:nb]); best = None
        for inv in range(len(pcs)):
            for b in range(bas, haut):
                if b % 12 != pcs[inv]: continue
                v = [b]; [v.append(next(x for x in range(v[-1] + 1, v[-1] + 13) if x % 12 == p)) for p in pcs[inv + 1:] + pcs[:inv]]
                if v[-1] > haut: continue
                c = sum(abs(x - y) for x, y in zip(v, prec)) if prec else abs(np.mean(v) - (bas + haut) / 2)
                if best is None or c < best[0]: best = (c, v)
        prec = best[1]; out.append(prec)
    return out
def fond(a, bas): r = accord(a)[0]; return next(x for x in range(bas, bas + 12) if x % 12 == r)
def marche(prog, m0, bas=26, vel=88):  # contrebasse qui marche : fondamentale, quinte, tierce, approche chromatique
    o = []
    for i, a in enumerate(prog):
        r = fond(a, bas); q = accord(a)[1]; s = fond(prog[(i + 1) % len(prog)], bas); t3 = r + q[1]; q5 = r + (q[2] if q[2] < 9 else 7); ap = s + (1 if i % 3 == 1 else -1); L = [r, q5 if i % 2 else t3, r + 12 if i % 4 == 2 else q5, ap]
        o += [((m0 + i) * BAR + k * N, N * .9, n, vel + (10 if k == 0 else 0)) for k, n in enumerate(L)]
        if i % 4 == 3: o.append(((m0 + i) * BAR + 3 * N + D, D * .7, ap - 1 if ap < s else ap + 1, vel - 14))
    return o
def rythme(prog, m0, motif, voix, vel=70, tenue=None):  # motif : 16 caractères par mesure (o x X), même accord joué dessus
    o = []
    for i, v in enumerate(voix):
        l = motif[(i * 16) % len(motif):(i * 16) % len(motif) + 16]; P = [k for k, c in enumerate(l) if c != '.']
        for j, k in enumerate(P): d = tenue or ((P[j + 1] if j + 1 < len(P) else 16) - k) * S * .9; o += [((m0 + i) * BAR + k * S, d, n, vel * (.72, .9, 1.12)['oxX'.index(l[k])]) for n in v]
    return o
def arpege(voix, m0, ordre, u=S, vel=66, leg=.8, oct=0):
    return [((m0 + i) * BAR + k * u, u * leg, (v + [v[0] + 12, v[1] + 12])[ordre[k % len(ordre)] % (len(v) + 2)] + 12 * oct, vel + (12 if k % 4 == 0 else 0)) for i, v in enumerate(voix) for k in range(BAR // u)]
def nappe(voix, m0, vel=50): return [((m0 + i) * BAR, BAR * .98, n, vel) for i, v in enumerate(voix) for n in v]
def trans(L, d): return [(t + d, l, n, v) for t, l, n, v in L]

# ------------------------------------------------------------------ le thème du braquage (en ré mineur, transposé selon le lieu)
THEME = "r:1 d5:1 f5:1 a5:1 g#5:3 a5:1 | f5:2 e5:1 d5:1 c#5:4 | r:1 d5:1 g5:1 bb5:1 a5:3 g5:1 | e5:2 g5:1 f5:1 e5:2 c#5:2 | r:1 d5:1 f5:1 a5:1 d6:3 c6:1 | bb5:2 a5:1 g5:1 f5:4 | e5:2 g5:1 bb5:1 a5:2 g5:1 e5:1 | d5:6 r:2"
PONT = "a5:3 bb5:1 d6:4 | a5:3 g5:1 e5:4 | g5:3 a5:1 c6:4 | f5:3 g5:1 a5:4 | g5:2 bb5:2 d6:2 bb5:2 | c#6:4 a5:2 g5:2 | f5:6 e5:2 | c#5:6 r:2"
PA = ['Dm6', 'DmM', 'Gm6', 'A7b9', 'Dm6', 'BbM7', 'Eh', 'Dm6']; PB = ['Gm9', 'C13', 'FM7', 'BbM7', 'Eh', 'A7b9', 'Dm6', 'A7b9']

def noir():  # docks, banque : jazz de film noir
    M = Morceau('noir', 96, 24, 0, swing=7); P = PA + PB + PA; V = voicings(P, 53, 72); T = range(24)
    M.piste('Contrebasse', 'calme', 32, 1.0, marche(P, 0))
    M.piste('Balais', 'calme', ('kit', 40), .55, M.bat({42: '....o.......o.o.', 38: 'o...x...o...x..o', 36: 'x.........o.....', 37: '................' * 3 + '............x...'}, T))
    M.piste('Vibraphone', 'calme', 11, .55, rythme(P, 0, '......x.........' + '...x......o.....', V, 66, tenue=N * 1.6), pan=-22, fx=2)
    M.piste('Trompette bouchée', 'calme', 59, .60, M.melo(THEME, 0, 74) + M.melo(THEME, 16, 80), pan=14, fx=2)
    M.piste('Cordes pont', 'calme', 48, .45, M.melo(PONT, 8, 62, leg=1), pan=-8, fx=2)
    M.piste('Nappe', 'calme', 49, .28, nappe(voicings(P, 50, 67, 3), 0, 44), fx=2)
    M.piste('Pizzicati', 'soupcon', 45, .75, arpege(V, 0, (0, 2, 1, 3, 2, 1, 3, 2), D, 72), pan=26, fx=2)
    M.piste('Cordes tremolo', 'soupcon', 44, .42, nappe([[v[0] - 12, v[2] - 12] for v in V], 0, 58), pan=-20, fx=2)
    M.piste('Shaker et bongos', 'soupcon', ('kit', 0), .55, M.bat({70: 'x.o.x.o.x.o.x.oo', 60: '......x...o.....' + '......x..x....o.', 61: '..........x...x.'}, T), pan=-12)
    M.piste('Timbales', 'soupcon', 47, .7, [(b * BAR + q * N, N, fond(P[b], 38), v) for b in range(0, 24, 2) for q, v in ((0, 92), (3.5, 64))], fx=2)
    M.piste('Batterie', 'combat', ('kit', 8), .95, M.bat({36: 'X..x..x.X.x...x.', 38: '....X..o.o..X..o', 42: 'x.x.x.x.x.x.x...', 46: '..............x.', 49: 'X...............' + '................' * 7}, T))
    M.piste('Basse au médiator', 'combat', 34, .85, [(i * BAR + k * D, D * .8, fond(a, 28) + (0, 0, 12, 0, 7, 0, 10 if '7' in a else 7, 12)[k], 98 if k % 2 == 0 else 82) for i, a in enumerate(P) for k in range(8)])
    M.piste('Cuivres', 'combat', 61, .62, rythme(P, 0, 'X..x......x.....' + 'X......x..X..x..', voicings(P, 58, 77), 96, tenue=D), pan=10, fx=2)
    M.piste('Guitare espion', 'combat', 27, .62, M.melo(THEME, 0, 96, -1) + M.melo(PONT, 8, 92, -1) + M.melo(THEME, 16, 100, -1), pan=-28, fx=3)
    M.piste('Cordes staccato', 'combat', 48, .50, arpege(voicings(P, 62, 81), 0, (0, 1, 2, 3, 2, 1, 2, 1), S, 74, .7), pan=20, fx=2)
    return M

def mirage():  # casino, musée, villa : bossa de la Riviera, puis montuno
    M = Morceau('mirage', 124, 32, 5); P = PA + PB + PA + PB[:4] + ['Eh', 'A7b9', 'Dm6', 'Dm6']; V = voicings(P, 48, 67); T = range(32)
    M.piste('Basse bossa', 'calme', 32, .95, [(i * BAR + t, d, n, v) for i, a in enumerate(P) for t, d, n, v in ((0, N * 1.4, fond(a, 24), 92), (N * 1.5, D * .8, fond(a, 24) + (6 if a == 'Eh' else 7), 74), (N * 2, N * 1.4, fond(a, 24) + (6 if a == 'Eh' else 7), 88), (N * 3.5, D * .8, fond(P[(i + 1) % 32], 24), 74))])
    M.piste('Guitare nylon', 'calme', 24, .8, rythme(P, 0, 'x..o..x...x..o..' + '..x...x..o..x...', V, 74, tenue=N * .8), pan=-24, fx=1)
    M.piste('Percussions bossa', 'calme', ('kit', 40), .5, M.bat({37: 'x..x..x...x..x..', 42: 'o.o.o.o.o.o.o.o.', 36: 'o.....oo......oo'}, T), pan=8)
    M.piste('Accordéon', 'calme', 21, .42, M.melo(THEME, 0, 74) + M.melo(THEME, 16, 78), pan=18, fx=2)
    M.piste('Clarinette', 'calme', 71, .50, M.melo(PONT, 8, 72) + M.melo(PONT.split('|')[0] + '|'.join(PONT.split('|')[1:4]), 24, 72), pan=-10, fx=2)
    M.piste('Cordes', 'calme', 48, .28, nappe(voicings(P, 55, 72, 3), 0, 46), fx=2)
    M.piste('Pizzicati', 'soupcon', 45, .7, rythme(P, 0, 'x.x..x..x..x.x..', [[v[1] + 12, v[3] + 12] for v in V], 74, tenue=S), pan=22, fx=2)
    M.piste('Congas', 'soupcon', ('kit', 0), .62, M.bat({62: '..x...x...x...x.', 63: '....o..x....x..x', 64: 'x.......x.......', 70: 'xoxoxoxoxoxoxoxo'}, T), pan=-18)
    M.piste('Clavecin', 'soupcon', 6, .34, arpege([[n + 12 for n in v] for v in V], 0, (0, 1, 2, 3, 2, 3, 1, 2), D, 62), pan=30, fx=2)
    M.piste('Violoncelles', 'soupcon', 42, .42, [(i * BAR, BAR * .95, fond(a, 36), 70) for i, a in enumerate(P)], fx=2)
    M.piste('Batterie', 'combat', ('kit', 0), .9, M.bat({36: 'X..x..X...x.X...', 38: '....X..o.o..X.o.', 51: 'x.x.x.x.x.x.x.x.', 56: 'x...x.x.x...x.x.', 65: '................' * 3 + '..........x.xxxx', 49: 'X...............' + '................' * 7}, T))
    M.piste('Piano montuno', 'combat', 0, .62, rythme(P, 0, 'x.xx.xx.x.xx.xx.', [[v[0] + 12, v[2] + 12, v[0] + 24] for v in V], 92, tenue=S), pan=-16, fx=1)
    M.piste('Trompettes', 'combat', 56, .52, rythme(P, 0, 'X.....x.x.......' + '......X...x.x...', voicings(P, 62, 79, 3), 96, tenue=D), pan=14, fx=2)
    M.piste('Basse électrique', 'combat', 33, .8, [(i * BAR + k * S, D * .9, fond(a, 28) + d, v) for i, a in enumerate(P) for k, d, v in ((0, 0, 100), (3, 0, 80), (6, 12, 92), (8, 0, 88), (11, 6 if a == 'Eh' else 7, 84), (14, 12, 92))])
    M.piste('Violons', 'combat', 48, .50, M.melo(THEME, 0, 92, 0) + M.melo(PONT, 8, 90) + M.melo(THEME, 16, 96, 0), pan=6, fx=2)
    return M

def cavale():  # fuite, siège : funk de poursuite
    M = Morceau('cavale', 132, 32, 2); P = ['Dm7'] * 4 + ['Gm9'] * 2 + ['Dm7', 'A7b9'] + PA + ['Dm7'] * 4 + ['BbM7', 'C13', 'Dm7', 'A7b9'] + PB; V = voicings(P, 53, 72); T = range(32)
    RB = ((0, 0, 104), (3, 0, 78), (4, 12, 92), (7, 10, 84), (8, 0, 98), (10, 0, 76), (11, 7, 86), (14, 10, 90), (15, 12, 78))
    M.piste('Basse slap', 'calme', 36, .8, [(i * BAR + k * S, S * 1.1, fond(a, 28) + (d if d != 10 or 'M' not in a else 9), v) for i, a in enumerate(P) for k, d, v in RB])
    M.piste('Guitare étouffée', 'calme', 28, .66, [(i * BAR + k * S, S * .6, V[i][-1] if k % 4 else V[i][-2], v) for i in T for k, v in enumerate((92, 0, 60, 78, 0, 70, 88, 0, 60, 84, 0, 72, 90, 0, 64, 76)) if v], pan=-26)
    M.piste('Charley', 'calme', ('kit', 0), .5, M.bat({42: 'x.oxx.oxx.oxx.ox', 36: 'x.........x.....', 37: '....x.......x...'}, T), pan=8)
    M.piste('Piano électrique', 'calme', 4, .5, rythme(P, 0, 'x..x............' + '......x..x......', V, 76, tenue=N), pan=20, fx=1)
    M.piste('Bongos', 'soupcon', ('kit', 0), .62, M.bat({60: 'x..x..x.x..x..xx', 61: '..x..x...x..x...', 54: '....x.......x...', 69: 'oxoxoxoxoxoxoxox'}, T), pan=-14)
    M.piste('Cordes tenues', 'soupcon', 48, .42, nappe([[v[-1] + 12, v[-2] + 12] for v in V], 0, 66), pan=10, fx=2)
    M.piste('Orgue', 'soupcon', 17, .42, rythme(P, 0, '..x..x....x..x..', V, 78, tenue=S * 1.4), pan=24, fx=1)
    M.piste('Batterie', 'combat', ('kit', 16), .95, M.bat({36: 'X.X...x...X..x..', 38: '....X..o.o..X..o', 42: 'x.xxx.x.x.xxx.x.', 46: '......x.........', 49: 'X...............' + '................' * 7, 47: '................' * 7 + '........x.x.....', 43: '................' * 7 + '............x.xx'}, T))
    M.piste('Cuivres', 'combat', 61, .64, rythme(P, 0, 'X..X......x..x..' + '................' + 'X..X......x..x..' + '....X.x.X.......', voicings(P, 58, 77), 104, tenue=S * 1.6), pan=6, fx=2)
    M.piste('Guitare saturée', 'combat', 29, .40, M.melo(THEME, 8, 100, -1) + [(i * BAR + k * S, l * S, fond(a, 40) + d, v) for i, a in enumerate(P) if i < 8 or 16 <= i < 24 for k, l, d, v in ((0, 3, 0, 104), (3, 3, 0, 92), (6, 2, 3 if 'm' in a else 4, 96), (8, 6, 0, 100))], pan=-22, fx=1)
    M.piste('Violons en course', 'combat', 48, .52, arpege([[n + 12 for n in v] for v in V], 0, (0, 1, 2, 3, 2, 1, 2, 3), S, 80, .75), pan=18, fx=2)
    M.piste('Trompette', 'combat', 56, .55, M.melo(THEME, 8, 100) + M.melo(PONT, 24, 98), fx=2)
    return M

def pulse():  # centre de données, île : électronique et tambours
    M = Morceau('pulse', 112, 24, -2); P = ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'A'] + ['Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A'] + ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'C', 'A', 'Dm']; V = voicings(P, 53, 70, 3); T = range(24)
    M.piste('Basse synthé', 'calme', 'basse', .55, [(i * BAR + k * D, D * .7, fond(a, 33) + (12 if k in (3, 6) else 0), 92 if k % 4 == 0 else 70) for i, a in enumerate(P) for k in range(8)], fixe=False)
    M.piste('Arpège', 'calme', 'cristal', .34, arpege([[n + 12 for n in v] for v in V], 0, (0, 1, 2, 3, 4, 3, 2, 1), S, 66, .7), pan=22, fx=3)
    M.piste('Nappe synthé', 'calme', 'nappe', .30, nappe(V, 0, 62), pan=-10, fx=2)
    M.piste('Chœur', 'calme', 52, .36, [(m * BAR, d * BAR * .97, midi(n), 60) for m, d, n in ((0, 2, 'a4'), (2, 2, 'bb4'), (4, 2, 'c5'), (6, 1, 'g4'), (7, 1, 'a4'), (8, 2, 'bb4'), (10, 2, 'a4'), (12, 1, 'f4'), (13, 1, 'g4'), (14, 2, 'a4'), (16, 2, 'd5'), (18, 2, 'bb4'), (20, 1, 'a4'), (21, 1, 'g4'), (22, 1, 'e4'), (23, 1, 'd4'))], fx=2)
    M.piste('Impulsion', 'calme', 'grosse caisse', .5, [(i * BAR + k, N, 45, 80) for i in T for k in (0, N * 2.5)], fixe=True)
    M.piste('Percussions fines', 'soupcon', ('kit', 25), .55, M.bat({42: 'xoxxxoxxxoxxxoxx', 37: '......x.....x...', 39: '................' * 3 + '....x.......x.x.'}, T), pan=10)
    M.piste('Cordes graves', 'soupcon', 48, .55, [(i * BAR + k * D, D * .55, fond(a, 38) + d, v) for i, a in enumerate(P) for k, d, v in ((0, 0, 98), (1, 0, 70), (2, 0, 74), (3, 0, 92), (4, 0, 72), (5, 0, 74), (6, 12, 94), (7, 0, 72))], pan=-14, fx=2)
    M.piste('Cloches', 'soupcon', 14, .36, [(m * BAR, BAR, fond(P[m], 60), 74) for m in range(0, 24, 2)], pan=24, fx=2)
    M.piste('Grosse caisse', 'combat', 'grosse caisse', .85, [(i * BAR + k * N, N, 45, 112) for i in T for k in range(4)], fixe=True)
    M.piste('Batterie', 'combat', ('kit', 25), .8, M.bat({38: '....X.......X..o', 46: '..x...x...x...x.', 39: '....x.......x...', 49: 'X...............' + '................' * 7}, T))
    M.piste('Taïkos', 'combat', 116, .72, [(i * BAR + k * S, N, 45 + d, v) for i in T for k, d, v in ((0, 0, 118), (3, 0, 84), (6, 5, 96), (8, 0, 108), (11, 0, 84), (14, 5, 98), (15, 5, 80))], fixe=True, fx=2)
    M.piste('Acide', 'combat', 'acide', .42, [(i * BAR + k * S, S * (1.6 if k in (3, 11) else .8), fond(a, 33) + (0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 7, 0, 0, 12, 7)[k], 100 if k % 4 == 0 else 80) for i, a in enumerate(P) for k in range(16)], pan=-8, fx=1)
    M.piste('Violons', 'combat', 48, .55, rythme(P, 0, 'X..x..x.X..x..x.', [[v[0] + 12, v[2] + 12] for v in V], 98, tenue=S * 1.5), pan=16, fx=2)
    L = "d5:4 f5:2 a5:2 | g#5:4 a5:4 | bb5:4 a5:2 g5:2 | f5:8 | a5:4 g5:2 f5:2 | c6:6 a5:2 | g5:4 e5:4 | e5:4 c#5:4"; L2 = "g5:4 bb5:4 | d6:6 bb5:2 | a5:8 | f5:4 e5:2 d5:2 | f5:4 bb5:4 | g5:4 c6:4 | c#6:8 | e6:4 c#6:4"; L3 = "d6:4 a5:4 | f5:4 a5:4 | bb5:4 d6:4 | f6:4 d6:4 | c6:4 a5:4 | g5:4 e5:4 | c#5:4 e5:4 | d5:8"
    M.piste('Cors', 'combat', 60, .85, M.melo(L, 0, 104, -1) + M.melo(L2, 8, 104, -1) + M.melo(L3, 16, 108, -1), fx=2)
    return M

def titre():  # menu : le thème en entier
    M = Morceau('titre', 100, 24, 0, swing=6); P = PA + PB + PA; V = voicings(P, 53, 72); T = range(24)
    M.piste('Contrebasse', 'calme', 32, .95, marche(P, 0)); M.piste('Balais', 'calme', ('kit', 40), .6, M.bat({51: 'x...x.x.x...x.x.', 38: 'o...x...o...x..o', 36: 'x.......o.o.....', 44: '....x.......x...'}, T))
    M.piste('Piano', 'calme', 0, .55, rythme(P, 0, '..x..x..........' + 'x.....x.........', V, 72, tenue=N), pan=-22, fx=1); M.piste('Trompette bouchée', 'calme', 59, .64, M.melo(THEME, 0, 84), pan=12, fx=2)
    M.piste('Violons', 'calme', 48, .56, M.melo(PONT, 8, 82, leg=1) + M.melo(THEME, 16, 84), pan=-6, fx=2); M.piste('Trompettes', 'calme', 56, .5, M.melo(THEME, 16, 92), pan=14, fx=2); M.piste('Pizzicati', 'calme', 45, .55, trans(arpege(V[8:], 0, (0, 2, 1, 3, 2, 1, 3, 2), D, 66), 8 * BAR), pan=26, fx=2)
    M.piste('Cuivres', 'calme', 61, .46, rythme(P[16:], 16, 'X..x............' + '......x..x......', voicings(P[16:], 56, 74), 90, tenue=D), pan=8, fx=2); M.piste('Nappe', 'calme', 49, .26, nappe(voicings(P, 50, 67, 3), 0, 46), fx=2)
    return M

def duel():  # un contre un : western nocturne, très clairsemé pour laisser entendre les pas
    M = Morceau('duel', 84, 16, 2); P = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'A', 'Dm'] + ['F', 'C', 'Dm', 'A', 'Bb', 'Gm', 'A', 'Dm']; V = voicings(P, 50, 67, 3)
    M.piste('Guitare', 'calme', 25, .75, [(i * BAR + k * D, N * 1.3, [v[0], v[1], v[2], v[0] + 12, v[2], v[1]][j], 82 - 4 * j) for i, v in enumerate(V) for j, k in enumerate((0, 1, 2, 3, 5, 6))], pan=-18, fx=3)
    M.piste('Sifflement', 'calme', 78, .34, M.melo("r:2 d5:1 a5:5 | g#5:1 a5:1 f5:2 d5:4 | r:2 d5:1 f5:1 bb5:4 | a5:3 g5:1 e5:4 | r:2 d5:1 a5:5 | bb5:1 a5:1 g5:2 d5:4 | c#5:2 e5:2 g5:2 e5:2 | d5:8", 0, 72), pan=10, fx=2)
    M.piste('Cloche', 'calme', 14, .4, [(b * BAR, BAR * 2, midi('d4') if P[b] != 'A' else midi('a3'), 70) for b in (0, 4, 8, 12)], pan=20, fx=2); M.piste('Contrebasses', 'calme', 43, .5, [(i * BAR, BAR * .95, fond(a, 26), 66) for i, a in enumerate(P)], fx=2)
    M.piste('Harmonica', 'calme', 22, .30, M.melo("a5:6 g5:2 | e5:6 r:2 | f5:4 d5:4 | c#5:6 r:2 | d5:4 f5:4 | g5:4 bb5:4 | a5:4 e5:4 | d5:8", 8, 70), pan=-8, fx=2)
    M.piste('Caisse claire', 'combat', ('kit', 48), .62, M.bat({38: 'x..ox.oox..oxoxo', 36: 'X.......x.......'}, range(16)), fx=2); M.piste('Timbales', 'combat', 47, .75, [(i * BAR + k * N, N, fond(a, 38), v) for i, a in enumerate(P) for k, v in ((0, 104), (2.5, 70), (3, 88))], fx=2)
    M.piste('Cordes', 'combat', 48, .55, rythme(P, 0, 'X.xxX.xxX.xxX.xx', [[v[0], v[2]] for v in V], 88, tenue=S * .8), pan=-12, fx=2); M.piste('Trompette', 'combat', 56, .55, M.melo("d5:3 e5:1 f5:4 | a5:6 g5:1 f5:1 | f5:3 g5:1 bb5:4 | a5:6 r:2 | d5:3 e5:1 f5:4 | bb5:6 a5:1 g5:1 | a5:4 c#6:4 | d6:8 | c6:3 bb5:1 a5:4 | g5:6 e5:2 | f5:3 e5:1 d5:4 | c#5:4 e5:4 | d5:2 f5:2 bb5:4 | g5:2 bb5:2 d6:4 | c#6:4 a5:4 | d6:8", 0, 98), pan=8, fx=2)
    M.piste('Chœur', 'combat', 52, .42, nappe([[n + 12 for n in v] for v in V], 0, 74), fx=2)
    return M

def gagne():
    M = Morceau('gagne', 112, 4, 0, boucle=False); P = ['Bb', 'C', 'D', 'D']; V = voicings(P, 58, 77, 3)
    M.piste('Cuivres', 'calme', 61, .8, rythme(P[:3], 0, 'X..x..X.....x.x.' + 'X..x..X...x.x.x.' + 'X...............', V[:3], 108), fx=2); M.piste('Trompettes', 'calme', 56, .7, M.melo("d5:1 f5:1 bb5:4 a5:1 bb5:1 | c6:3 bb5:1 c6:2 e6:2 | f#6:7 r:1", 0, 108), pan=10, fx=2)
    M.piste('Batterie', 'calme', ('kit', 16), .8, M.bat({36: 'X..x..X...x.x...', 38: '....X..o..o.X.xx', 42: 'x.x.x.x.x.x.x.x.'}, (0, 1)) + M.bat({36: 'X...............', 49: 'X...............'}, (2,))); M.piste('Basse', 'calme', 34, .8, [(i * BAR + k * D, D * .8, fond(a, 28), 100) for i, a in enumerate(P[:2]) for k in range(8)] + [(2 * BAR, BAR * .9, 26, 104)])
    M.piste('Cordes', 'calme', 48, .6, nappe([[n + 12 for n in v] for v in V[:3]], 0, 92), fx=2); return M
def perdu():
    M = Morceau('perdu', 76, 3, 0, boucle=False)
    M.piste('Trompette bouchée', 'calme', 59, .8, M.melo("a5:1 g#5:1 g5:1 f5:1 e5:2 c#5:2 | d5:6 r:2", 0, 92), fx=2); M.piste('Contrebasse', 'calme', 32, 1., [(k * N, N * .9, n, 96) for k, n in enumerate((38, 36, 34, 33))] + [(BAR, BAR * .9, 26, 104)]); M.piste('Cordes', 'calme', 48, .6, nappe(voicings(['Gm6', 'DmM'], 50, 69), 0, 74), fx=2)
    M.piste('Timbales', 'calme', 47, .9, [(BAR, N * 2, 38, 104), (0, N, 43, 80)], fx=2); M.piste('Piano', 'calme', 0, .6, [(BAR + N * 2, N * 2, n, 60) for n in (62, 65, 69, 73)], fx=2); return M

# ------------------------------------------------------------------ LMMS
ENV = lambda n, a=0, d=.5, s=.5, r=.1, amt=0: f'<{n} att="{a}" pdel="0" hold="{.5 if not amt else 0}" dec="{d}" sustain="{s}" rel="{r}" amt="{amt}" lpdel="0" latt="0" lspd="0.1" lshp="0" lamt="0" ctlenvamt="0" x100="0" userwavefile="" syncmode="0" lspd_numerator="4" lspd_denominator="4"/>'
def osc(l): return '<tripleoscillator ' + ' '.join(f'vol{i}="{v}" pan{i}="{p}" coarse{i}="{c}" finel{i}="{f}" finer{i}="{-f}" phoffset{i}="0" stphdetun{i}="0" wavetype{i}="{w}" modalgo{i + 1}="2" userwavefile{i}=""' for i, (w, v, c, f, p) in enumerate(l)) + '/>'
SYN = {  # onde (0 sinus 1 triangle 2 scie 3 carré), volume, demi-tons, désaccord, panoramique ; filtre ; enveloppes
    'basse': ('tripleoscillator', osc([(2, 40, 0, 6, 0), (3, 30, -12, 0, 0), (0, 40, -12, 0, 0)]), (420, 1.4), ENV('elvol', 0, .35, .55, .06, 1) + ENV('elcut', 0, .28, .15, .1, .45)),
    'cristal': ('tripleoscillator', osc([(1, 45, 0, 5, -40), (3, 12, 12, 7, 40), (0, 25, 12, 0, 0)]), (3800, .8), ENV('elvol', 0, .3, .1, .16, 1) + ENV('elcut', 0, .2, .2, .1, .2)),
    'nappe': ('tripleoscillator', osc([(2, 28, 0, 9, -60), (2, 28, 0, -11, 60), (1, 34, -12, 3, 0)]), (900, .7), ENV('elvol', .35, .5, .8, .4, 1) + ENV('elcut', .5, .5, .6, .3, .25)),
    'grosse caisse': ('kicker', '<kicker startfreq="170" endfreq="44" decay="300" decay_syncmode="0" dist="0.4" distend="0.2" gain="1" env="0.16" noise="0" click="0.35" slope="0.07" startnote="0" endnote="0" version="1"/>', None, ''),
    'acide': ('lb302', '<lb302 vcf_cut="0.42" vcf_res="0.62" vcf_mod="0.38" vcf_dec="0.24" shape="0" dist="0.2" slide_dec="0.6" slide="0" dead="0" db24="1"/>', None, '')}
def projet(M, couche=None, tours=1):
    L = M.n * BAR; X = []; mj = f'{RAC}/outils/mixage.json'; MX = json.load(open(mj)).get(M.nom, {}) if os.path.exists(mj) and os.path.getsize(mj) else {}
    for nom, c, son, vol, pan, fx, notes in M.p:
        k = .32 * MX.get(nom, 3.); g = 1.
        if isinstance(son, str): vol = min(2, vol * k)
        else: g = min(5, k)
        if isinstance(son, str): plug, ins, fil, env = SYN[son]
        else: b, p = (128, son[1]) if isinstance(son, tuple) else (0, son); plug, ins, fil, env = 'sf2player', f'<sf2player src="{SF2}" bank="{b}" patch="{p}" gain="{g:.3f}" reverbOn="0" chorusOn="0" reverbRoomSize="0.2" reverbDamping="0" reverbWidth="0.5" reverbLevel="0.9" chorusNum="3" chorusLevel="2" chorusSpeed="0.3" chorusDepth="8"/>', None, ''
        nn = ''.join(f'<note pos="{t + k * L}" len="{d}" key="{m - 12}" vol="{round(v / 127 * (200 if plug == "sf2player" else 100))}" pan="0"/>' for k in range(tours) for t, d, m, v in notes); el = f'<eldata fcut="{fil[0] if fil else 14000}" fres="{fil[1] if fil else .5}" ftype="{0}" fwet="{1 if fil else 0}">{env or ENV("elvol")}{"" if "elcut" in env else ENV("elcut")}{ENV("elres")}</eldata>'
        X.append(f'<track name="{c} - {nom}" type="0" muted="{int(couche is not None and c != couche)}" solo="0"><instrumenttrack vol="{vol * 100:.0f}" pan="{pan}" fxch="{fx}" pitch="0" pitchrange="1" basenote="57" usemasterpitch="1"><instrument name="{plug}">{ins}</instrument>{el}<chordcreator chord-enabled="0" chord="0" chordrange="1"/><arpeggiator arp-enabled="0" arp="0" arprange="1" arptime="100" arpgate="100" arpdir="0" arpmode="0" syncmode="0"/><fxchain enabled="0" numofeffects="0"/></instrumenttrack><pattern type="1" pos="0" len="{L * tours}" steps="16" muted="0" name="{nom}">{nn}</pattern></track>')
    rev = lambda wet, size, col: f'<effect name="reverbsc" on="1" wet="{wet}" autoquit="1000" gate="0"><ReverbSCControls input_gain="0" size="{size}" color="{col}" output_gain="0"/><key/></effect>'
    dly = f'<effect name="delay" on="1" wet="1" autoquit="1000" gate="0"><Delay DelayTimeSamples="{60 / M.bpm * .75:.4f}" FeebackAmount="0.32" LfoFrequency="0.1" LfoAmount="0" OutGain="-9"/><key/></effect>'
    ch = lambda i, n, v, e: f'<fxchannel num="{i}" name="{n}" volume="{v}" muted="0" soloed="0"><fxchain enabled="{int(bool(e))}" numofeffects="{e.count("<effect ")}">{e}</fxchain>' + ('<send channel="0" amount="1"/>' if i else '') + '</fxchannel>'
    return f'<?xml version="1.0"?>\n<!DOCTYPE lmms-project>\n<lmms-project version="1.0" creator="LMMS" creatorversion="1.2.2" type="song"><head bpm="{M.bpm}" timesig_numerator="4" timesig_denominator="4" mastervol="100" masterpitch="0"/><song><trackcontainer type="song" visible="1" x="5" y="5" width="1200" height="600" minimized="0" maximized="0">' + '\n'.join(X) + '</trackcontainer><fxmixer visible="1" x="5" y="620" width="600" height="330" minimized="0" maximized="0">' + ch(0, 'Master', .5, '') + ch(1, 'Proche', 1, rev(.08, .55, 7000)) + ch(2, 'Salle', 1, rev(.24, .80, 6500)) + ch(3, 'Echo', 1, rev(.16, .7, 7000)) + f'</fxmixer><timeline lp0pos="0" lp1pos="{L}" lpstate="0"/></song></lmms-project>\n'
def lit(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', '44100', '-'], capture_output=True, check=True).stdout; return np.frombuffer(r, '<f4').reshape(-1, 2).astype(float)
def rend(M, c):
    f = f'{TMP}/mus_{M.nom}_{c}'; open(f + '.mmp', 'w').write(projet(M, c, 2 if M.boucle else 1)); n = round(M.n * 240 / M.bpm * 44100)
    for essai in range(4):  # plusieurs LMMS à la fois : il arrive qu'une banque se charge mal et que le rendu soit muet
        subprocess.run(['lmms', '--allowroot', 'render', f + '.mmp', '-o', f + '.wav', '-f', 'wav', '-a', '-s', '44100', '-x', '1', '-i', 'sincfastest'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, QT_QPA_PLATFORM='offscreen')); x = lit(f + '.wav')
        if all(np.abs(q).max() > .01 for q in np.array_split(x[:n], 6)): break
    else: raise SystemExit(f'{M.nom} {c} : rendu muet')
    return x[n:2 * n] if M.boucle else x   # deuxième tour : la fin résonne déjà dans le début, la boucle ne s'entend pas
MORCEAUX = dict(noir=noir, mirage=mirage, cavale=cavale, pulse=pulse, titre=titre, duel=duel, gagne=gagne, perdu=perdu)

if __name__ == '__main__':
    os.makedirs(f'{RAC}/musique', exist_ok=True); jp = f'{RAC}/js/partitions.js'; J = json.loads(re.search(r'= (\{.*\});', open(jp).read())[1]) if os.path.exists(jp) else {}; Q = []
    for k in sys.argv[1:] or MORCEAUX: M = MORCEAUX[k](); open(f'{RAC}/musique/{k}.mmp', 'w').write(projet(M)); Q += [(M, c) for c in dict.fromkeys(p[1] for p in M.p)]
    with ThreadPoolExecutor(4) as ex: R = list(ex.map(lambda q: rend(*q), Q))
    for k in dict.fromkeys(M.nom for M, c in Q):  # même gain pour toutes les couches d'un morceau : l'équilibre reste celui du projet LMMS
        I = [i for i, (M, c) in enumerate(Q) if M.nom == k]; M = Q[I[0]][0]; som = sum(R[i][:min(len(R[j]) for j in I)] for i in I); g = .82 / np.sort(np.abs(som).max(1))[-200]; J[k] = dict(d=round(M.n * 240 / M.bpm, 5) if M.boucle else 0, c=[Q[i][1] for i in I])
        for i in I:
            x = np.tanh(R[i] * g * 1.02); q = round(.1 * 44100); tete = np.zeros((q, 2)); tete[-2205 - 24:-2205] = .9 * np.hanning(24)[:, None]; y = np.concatenate([tete, x, x[:4410] if M.boucle else np.zeros((4410, 2))])   # clic repère 50 ms avant le début
            w = f'{TMP}/mus.wav'; W_ = wave.open(w, 'wb'); W_.setnchannels(2); W_.setsampwidth(2); W_.setframerate(44100); W_.writeframes((np.clip(y, -1, 1) * 32600).astype('<i2').tobytes()); W_.close(); o = f'{RAC}/assets/son/mus_{k}_{Q[i][1]}.mp3'; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', o], check=True); print(k, Q[i][1], f'{len(x) / 44100:.1f} s', f'pic {np.abs(R[i]).max():.2f}', f'force {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9):.1f} dB', os.path.getsize(o) // 1024, 'ko')
    open(jp, 'w').write("/* DOUBLE JEU — morceaux rendus par LMMS (musique/*.mmp) : durée de la boucle en secondes, couches. Écrit par outils/musique.py */\nwindow.DJ = window.DJ || {}; DJ.MUS = " + json.dumps(J, separators=(',', ':')) + ';\n')
