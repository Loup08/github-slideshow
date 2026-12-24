"""controle.py nom… : mesure les gestes. Par clip : plus grand saut de la main et de l'outil entre deux images (degrés à 30 i/s), poignet le plus plié, outil qui traverse le corps, outil sous le sol"""
import sys, glob, importlib; from kit import *; from base import REG
for m in sorted(glob.glob('persos*.py')): importlib.import_module(m[:-3])
def ang(A, B): return math.degrees(math.acos(max(-1, min(1, (np.trace(A.T@B)-1)/2))))
def dseg(p, a, b): d = b-a; t = max(0, min(1, (p-a)@d/(d@d+1e-9))); return np.linalg.norm(p-a-d*t)
def outil(c):
    """points le long du manche, au repos : l'axe de la prise de la main droite, dans la partie occupée par la matière"""
    b = 'arme' if 'arme' in c.bones else 'handR'
    if 'gripR' not in c.meta: return b, []
    hr = c.held('R', *c.meta['gripR']); o = hr.pt((0,0,0)); z = nrm(hr.pt((0,0,1))-o); V = np.vstack([g.V for g, _, _, w, _ in c.parts if all(x[0][0] == b for x in w)]); q = (V-o)@z; r = np.linalg.norm(V-o-np.outer(q, z), axis=1); q = q[r < .06]
    return b, [o+z*t for t in np.linspace(q.min(), q.max(), 15)]
def mesure(n, clips=('attack','special','walk','idle')):
    reset(); c = REG[n](); hum = 'handR' in c.bones and 'foreR' in c.bones; out = []
    if not hum: return
    b, T = outil(c); M = {S: c.hframe(S)[0] for S in 'LR'}
    for cl in clips:
        fr = c.clips.get(cl, {}).get('fr')
        if not fr: continue
        saut = {}; pli = 0; cor = 0; sol = 0; tc = ts = 0; N = len(fr); po = None
        for i, (W, X, L, P) in enumerate(fr):
            for S in 'LR':
                pli = max(pli, ang(W['fore'+S], W['hand'+S]))
                if i: s = ang(fr[i-1][0]['hand'+S], W['hand'+S]); saut[S] = max(saut.get(S, (0, 0)), (s, i/(N-1)))
            Q = [X[b]+W[b]@(p-c.P(b)) for p in T]; m = lambda k, o: X[k]+W[k]@(np.array(o)*1.)
            if Q:
                if po is not None: a = nrm(Q[-1]-Q[0]); s = math.degrees(math.acos(max(-1, min(1, a@po)))); saut['outil'] = max(saut.get('outil', (0, 0)), (s, i/(N-1)))
                po = nrm(Q[-1]-Q[0]); hd = X['head']+W['head']@v3(0, 0, .15); cou = X['head']
                for p in Q:
                    d = .13-dseg(p, X['hips'], cou); e = .11-np.linalg.norm(p-hd); f = max(d, e)
                    if f > cor: cor, tc = f, i/(N-1)
                    if -p[2] > sol: sol, ts = -p[2], i/(N-1)
        out.append(f"{cl}: " + ' '.join(f'{k} {v[0]:.0f}°@{v[1]:.2f}' for k, v in saut.items()) + f' poignet {pli:.0f}°' + (f' DANS LE CORPS {cor*100:.0f}cm@{tc:.2f}' if cor > .02 else '') + (f' SOUS LE SOL {sol*100:.0f}cm@{ts:.2f}' if sol > .03 else ''))
    print(n, '|', ' | '.join(out), flush=True)
if __name__ == '__main__':
    for n in sys.argv[1:]:
        try: mesure(n)
        except Exception as e: print(n, 'ERREUR', repr(e)[:200], flush=True)
