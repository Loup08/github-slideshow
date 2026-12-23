"""ajoute ou remplace, dans les bras déjà cuits (fp_*.glb), les gestes de certaines armes
usage : fpajoute.py <arme,arme…> <clé…>      (clé : fp_nox, fp_vega1…)"""
import sys, re, json, struct
from export_char import *
import fpanim as FA
BN = ['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r']; Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]]); nz = RG.nz


def compacte(G, vire):
    """retire les anciennes animations et les données qu'elles étaient seules à utiliser"""
    J = G.j; J['animations'] = [a for a in J['animations'] if not a['name'].endswith(vire)]; util = set()
    for m in J['meshes']:
        for p in m['primitives']: util.update(p['attributes'].values()); util.add(p['indices'])
    for s in J['skins']: util.add(s['inverseBindMatrices'])
    for a in J['animations']:
        for s in a['samplers']: util.update((s['input'], s['output']))
    na = {a: i for i, a in enumerate(sorted(util))}; vues = sorted({J['accessors'][a]['bufferView'] for a in na} | {im['bufferView'] for im in J.get('images', [])}); nv = {v: i for i, v in enumerate(vues)}; B = bytearray(); BV = []
    for v in vues:
        w = dict(J['bufferViews'][v]); o = w.get('byteOffset', 0)
        while len(B) % 4: B.append(0)
        d = G.b[o:o + w['byteLength']]; w['byteOffset'] = len(B); B += d; BV.append(w)
    J['bufferViews'] = BV; J['accessors'] = [dict(J['accessors'][a], bufferView=nv[J['accessors'][a]['bufferView']]) for a in sorted(util)]
    for im in J.get('images', []): im['bufferView'] = nv[im['bufferView']]
    for m in J['meshes']:
        for p in m['primitives']: p['attributes'] = {k: na[v] for k, v in p['attributes'].items()}; p['indices'] = na[p['indices']]
    for s in J['skins']: s['inverseBindMatrices'] = na[s['inverseBindMatrices']]
    for a in J['animations']:
        for s in a['samplers']: s['input'] = na[s['input']]; s['output'] = na[s['output']]
    G.b = B


if __name__ == '__main__':
    armes = sys.argv[1].split(',')
    for key in sys.argv[2:]:
        m = re.match(r'fp_([a-zA-Z]+)(\d?)$', key); p = f'{OUT}/char/{key}.glb'; d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; G = Glb(); G.j = json.loads(d[20:20 + n]); G.b = bytearray(d[28 + n:]); ix = {n.get('name'): i for i, n in enumerate(G.j['nodes'])}; g = RG.Rig(Body(**SPEC[m.group(1)][1]))
        compacte(G, tuple('_' + a for a in armes)); cam = np.array([.20, .42, .20]); sh = dict(upperarm_r=cam + [-.20, .02, -.24], upperarm_l=cam + [.17, .02, -.24])
        def pose(Wp, Wr, lh):
            q = g.pose(); q.A = sh; q.grip('r', Wp, Wr @ nz([.10, -1, -.12]), Wr @ nz([0, .28, 1]), (-.55, .2, -1)); q.grip('l', lh[0], lh[1], lh[2], (.75, .15, -1)); return q
        for k in armes:
            for cn, (dur, fn) in FA.CLIPS[k].items():
                if cn == 'repos': continue
                n = FA.NR(k) if cn == 'reload' else FA.NT(k); ps = [pose(*fn(i / n)[:3]) for i in range(n + 1)]; ts = G.acc(np.linspace(0, dur, n + 1).astype(np.float32), mm=True); ch, sm = [], []
                for b in BN:
                    Q = np.array([RG.quat(Cm @ q.G[b] @ Cm.T) for q in ps]); X = yup(np.array([q.X[b] for q in ps]))
                    for q in range(1, len(Q)):
                        if Q[q] @ Q[q - 1] < 0: Q[q] *= -1
                    for arr, path in ((Q, 'rotation'), (X, 'translation')): sm.append(dict(input=ts, output=G.acc(arr.astype(np.float32)), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=ix[b], path=path)))
                G.j['animations'].append(dict(name=cn + '_' + k, channels=ch, samplers=sm))
        G.save(p); print(key, 'ok', os.path.getsize(p) // 1024, 'ko', flush=True)
