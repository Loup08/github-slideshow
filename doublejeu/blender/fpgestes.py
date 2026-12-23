"""gestes des bras en vue subjective, calculés avec l'anatomie de bras.py, écrits dans les bras déjà articulés (fp_*.glb)
usage : fpgestes.py calcul <nox|vega> <arme>…     résout les gestes (gardés dans DJ_WORK/gestes)
        fpgestes.py ecrit <arme,arme…|tout> <clé>…  remplace ces gestes dans les bras (clé : fp_nox, fp_vega1…)"""
import sys, re, json, struct, pickle, os
import numpy as np
DOS = os.path.join(os.environ.get('DJ_WORK', '.'), 'gestes'); os.makedirs(DOS, exist_ok=True)
import fpanim as FA
BN = ['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r']; mode = sys.argv[1]

if mode == 'calcul':
    from export_char import *
    import bras
    base = sys.argv[2]; g = RG.Rig(Body(**SPEC[base][1]))
    import contact as ct
    H = {sd: ct.Main(g, sd, 'fp_' + base) for sd in 'lr'}
    for k in sys.argv[3:]:
        O, s = {}, k.ljust(11); A = ct.Arme(k, {p for c in FA.CLIPS[k].values() for p in c[1](0.)[3] if p != 'tour_'} | {p for c in FA.CLIPS[k].values() for p in c[1](.5)[3] if p != 'tour_'})
        for cn, (dur, fn) in FA.CLIPS[k].items():
            if cn == 'repos': continue
            n = FA.NR(k) if cn == 'reload' else 12 if k == 'shotgun' else FA.NT(k); G, M, I = bras.gestes(g, k, cn, fn, n, dur, (ct, A, H)); O[cn] = (dur, n, G, I['doigts'])
            s += ' %s' % cn + ''.join(' | %s flex %2.0f dev %2.0f tors %2.0f rot %4.0f°/s ; paume %2.0f→%2.0f mm (bouge %2.0f) doigts %s' % (sd.upper(), *(abs(M[sd][q]).max() for q in ('flex', 'dev', 'tors')), M[sd]['tourne'], *(1e3 * x for x in I[sd]), ' '.join('%.0f' % (1e3 * x) for x in I['d' + sd])) for sd in 'lr') + ' | manche %2.0f mm à %.2f' % (1e3 * I['manche'].max(), I['manche'].argmax() / n) + ' détour %3.0f' % (1e3 * I.get('detour', 0)) + '\n' + ' ' * 11
        pickle.dump(O, open(f'{DOS}/{base}_{k}.pkl', 'wb')); print(s, flush=True)
else:
    from fpajoute import compacte
    from glb import *
    import rig as RG
    from bl import OUT
    armes = list(FA.CLIPS) if sys.argv[2] == 'tout' else sys.argv[2].split(','); Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]])
    for key in sys.argv[3:]:
        base = re.match(r'fp_([a-zA-Z]+)', key).group(1); p = f'{OUT}/char/{key}.glb'; d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; G = Glb(); G.j = json.loads(d[20:20 + n]); G.b = bytearray(d[28 + n:]); ix = {n.get('name'): i for i, n in enumerate(G.j['nodes'])}; compacte(G, tuple('_' + a for a in armes))
        for k in armes:
            for cn, (dur, n, Os, _) in pickle.load(open(f'{DOS}/{base}_{k}.pkl', 'rb')).items():
                ts = G.acc(np.linspace(0, dur, n + 1).astype(np.float32), mm=True); ch, sm = [], []
                for b in BN:
                    R, X = Os[b]; Q = np.array([RG.quat(Cm @ r @ Cm.T) for r in R])
                    for q in range(1, len(Q)):
                        if Q[q] @ Q[q - 1] < 0: Q[q] *= -1
                    for arr, path in ((Q, 'rotation'), (yup(X), 'translation')): sm.append(dict(input=ts, output=G.acc(arr.astype(np.float32)), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=ix[b], path=path)))
                G.j['animations'].append(dict(name=cn + '_' + k, channels=ch, samplers=sm))
        G.save(p); print(key, 'ok', os.path.getsize(p) // 1024, 'ko', len(G.j['animations']), 'gestes', flush=True)
