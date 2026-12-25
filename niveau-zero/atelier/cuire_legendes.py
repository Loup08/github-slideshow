# Donne à chacun des cent pouvoirs d'après le niveau 200 une prise de vraie capture que rien d'autre n'utilise, et l'ajoute à js/mouvements.js (clé « leg »).
# node -e "…" > $S/leg.json (genre, élan, tenir, nom), puis  S=… python atelier/cuire_legendes.py
import json, os, re, base64, numpy as np
import cuire_mouvements as K
S = os.environ['S']; RAC = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = RAC + '/js/mouvements.js'
txt = open(F).read(); i = txt.index('export default ') + 15; tete = txt[:i]; js = json.loads(txt[i:].rstrip().rstrip(';'))
N0 = len(js.get('avant', js['clips'])) if 'leg' in js else len(js['clips'])
if 'leg' in js: # on refait : on retire les anciens clips de légende
    k = min(g[0] for g in js['leg']); o = js['clips'][k][0]; d = np.frombuffer(base64.b64decode(js['d']), '<i2').reshape(-1, 46)[:o]; js['clips'] = js['clips'][:k]; js['d'] = base64.b64encode(d.tobytes()).decode()
vieux = np.frombuffer(base64.b64decode(js['d']), '<i2').reshape(-1, 46); pris = {(p[1], p[2] // 14) for p in json.load(open(S + '/plan.json'))}
C = [q for q in K.C if (q['r']['f'], q['r']['j'] // 14) not in pris and q['r']['f'] != 'cmu_90_09']; L = json.load(open(S + '/leg.json')); print(len(K.C), 'extraits,', len(C), 'jamais pris')
it = [(l['nom'], .5 + .5 * n / len(L), l['d'], l['d'] + .75) for n, l in enumerate(L)]; cat = [l['cat'] for l in L]
R = K.affecter(it, C, cat, lambda i, q: abs(q['rg'] - (.45 + .5 * i[1])) * .8); a0 = len(K.CL); leg = []
for l, (nom, niv, d, T), (q, th, n) in zip(L, it, R):
    d = max(.18, d); T = d + (.9 if l['cat'] == 'TOURNE' else .75); g = K.geste(q, th, d, T, l['cat'] + ' ' + nom[:18], plus=1 if l['cat'] == 'TOURNE' else 0, vise=K.VISE.get(l['cat'], 0)); u = K.debout(0, g); leg.append(g)
    if u < .45 or n > 2.2: print('à revoir', nom, l['cat'], 'droit', round(u, 2), 'note', round(float(n), 2), q['r']['f'])
b0 = len(js['clips']); f0 = len(vieux); o0 = K.CL[a0][0]; js['clips'] += [[c[0] - o0 + f0, c[1]] for c in K.CL[a0:]]; js['leg'] = [[g[0] - a0 + b0, *[round(float(x), 3) if isinstance(x, float) else x for x in g[1:]]] for g in leg]
js['d'] = base64.b64encode(np.concatenate([vieux] + K.DATA[a0:]).astype('<i2').tobytes()).decode(); D = js.pop('d'); js['d'] = D
open(F, 'w').write(tete + json.dumps(js, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(len(leg), 'gestes,', len(js['clips']), 'clips,', os.path.getsize(F) // 1024, 'Ko')
