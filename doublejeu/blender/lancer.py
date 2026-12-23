"""ajoute le lancer de grenade aux personnages et aux bras déjà cuits : lancer.py clé… (fp_nox, nox, h…)"""
import sys, re, json, struct
from export_char import *
import fpanim as FA


def load(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; G = Glb(); G.j = json.loads(d[20:20 + n]); G.b = bytearray(d[28 + n:]); return G


BN = ['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r']; Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]]); nz = RG.nz
for key in sys.argv[1:]:
    m = re.match(r'(fp_)?([a-zA-Z]+)(\d?)$', key); base = m.group(2); p = f'{OUT}/char/{key}.glb'; G = load(p); ix = {n.get('name'): i for i, n in enumerate(G.j['nodes'])}; g = RG.Rig(Body(**SPEC[base][1]))
    if not m.group(1): anims(G, g, base, [ix[b] for b in RG.BONES], 'u_lance'); G.save(p); print(key, 'ok', flush=True); continue
    cam = np.array([.20, .42, .20]); sh = dict(upperarm_r=cam + [-.20, .02, -.24], upperarm_l=cam + [.17, .02, -.24]); G.j['animations'] = [a for a in G.j['animations'] if not a['name'].endswith('_grenade')]
    def pose(Wp, Wr, lh):
        q = g.pose(); q.A = sh; q.grip('r', Wp, Wr @ nz([.10, -1, -.12]), Wr @ nz([0, .28, 1]), (-.55, .2, -1)); q.grip('l', lh[0], lh[1], lh[2], (.75, .15, -1)); return q
    for cn, (dur, fn) in FA.CLIPS['grenade'].items():
        if cn == 'repos': continue
        n = FA.NR('grenade') if cn == 'reload' else 1; ps = [pose(*fn(i / n)[:3]) for i in range(n + 1)]; ts = G.acc(np.linspace(0, dur, n + 1).astype(np.float32), mm=True); ch, sm = [], []
        for b in BN:
            Q = np.array([RG.quat(Cm @ q.G[b] @ Cm.T) for q in ps]); X = yup(np.array([q.X[b] for q in ps]))
            for q in range(1, len(Q)):
                if Q[q] @ Q[q - 1] < 0: Q[q] *= -1
            for arr, path in ((Q, 'rotation'), (X, 'translation')):
                sm.append(dict(input=ts, output=G.acc(arr.astype(np.float32)), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=ix[b], path=path)))
        G.j['animations'].append(dict(name=cn + '_grenade', channels=ch, samplers=sm))
    G.save(p); print(key, 'ok', flush=True)
