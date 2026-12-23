"""pistes des pièces mobiles des armes (chargeur, culasse, pompe, barillet) + mouvement de l'arme → assets/fp.json"""
import json, os
import numpy as np
import fpanim as FA
from rig import quat
Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]]); yup = lambda v: [round(-float(v[0]), 5), round(float(v[2]), 5), round(float(v[1]), 5)]
q_ = lambda R: [round(float(x), 5) for x in quat(Cm @ R @ Cm.T)]
O = {}
for k in FA.CLIPS:
    O[k] = {}
    for cn, (dur, fn) in FA.CLIPS[k].items():
        n = dict(reload=FA.NR(k), tir=FA.NT(k), repos=48)[cn]; T = {'arme': []}
        for i in range(n + 1):
            Wp, Wr, _, parts = fn(i / n); pv, Rt = parts.pop('tour_', (np.zeros(3), np.eye(3))); Wp = Wp + Wr @ (pv - Rt @ pv); Wr = Wr @ Rt; T['arme'].append(yup(Wp) + q_(Wr))
            for p, (t, R) in parts.items(): T.setdefault(p, []).append(yup(t) + q_(R))
        O[k][cn] = dict(d=dur, n=n, p=T)
    if k in FA.CACHES: O[k]['caches'] = FA.CACHES[k]
json.dump(O, open(os.path.dirname(os.path.abspath(__file__)) + '/../assets/fp.json', 'w'), separators=(',', ':'))
