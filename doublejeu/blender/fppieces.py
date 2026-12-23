"""pistes des pièces mobiles des armes (chargeur, culasse, pompe, barillet) + mouvement de l'arme → assets/fp.json"""
import json, os, pickle
import numpy as np
import fpanim as FA
from rig import quat
Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]]); yup = lambda v: [round(-float(v[0]), 5), round(float(v[2]), 5), round(float(v[1]), 5)]
q_ = lambda R: [round(float(x), 5) for x in quat(Cm @ R @ Cm.T)]
O = {}; DOS = os.path.join(os.environ.get('DJ_WORK', '.'), 'gestes')
def mains(k, cn):
    # ouverture des cinq doigts des deux mains (gauche puis droite, en centièmes), calée sur le vrai maillage par contact.py
    r = {}
    for b in ('nox', 'vega'):
        f = f'{DOS}/{b}_{k}.pkl'
        if os.path.exists(f):
            g = pickle.load(open(f, 'rb')); d = g[cn][3] if cn in g else g['reload'][3][:1]
            if len(d) and len(d[0]) == 10: r[b] = [[round(100 * float(v)) for v in x] for x in d]
    return r
for k in FA.CLIPS:
    O[k] = {}
    for cn, (dur, fn) in FA.CLIPS[k].items():
        n = dict(reload=FA.NR(k), tir=FA.NT(k), repos=48)[cn]; T = {'arme': []}
        for i in range(n + 1):
            Wp, Wr, _, parts = fn(i / n); pv, Rt = parts.pop('tour_', (np.zeros(3), np.eye(3))); Wp = Wp + Wr @ (pv - Rt @ pv); Wr = Wr @ Rt; T['arme'].append(yup(Wp) + q_(Wr))
            for p, (t, R) in parts.items(): T.setdefault(p, []).append(yup(t) + q_(R))
        O[k][cn] = dict(d=dur, n=n, p=T, m=mains(k, cn))
    if k in FA.CACHES: O[k]['caches'] = FA.CACHES[k]
json.dump(O, open(os.path.dirname(os.path.abspath(__file__)) + '/../assets/fp.json', 'w'), separators=(',', ':'))
