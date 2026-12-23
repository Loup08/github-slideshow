"""prolonge la manche gauche des bras en vue subjective jusqu'à l'épaule, hors de l'écran : quand la main va loin, on ne voit plus le bout coupé
usage : fpmanche.py assets/char/fp_*.glb (à passer une fois, après fparms.py)"""
import gzip, json, os, struct, sys
import numpy as np
TY = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}; CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}


def rot(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def traite(f):
    b = open(f, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + l]); B = bytearray(b[28 + l:])
    if any(n.get('name') == 'epaule_l' for n in J['nodes']): print(f, 'déjà fait'); return
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; n = TY[a['type']]; t = CT[a['componentType']]; return np.frombuffer(bytes(B), t, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    def met(x, modele, idx=False):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(x.tobytes()); v = dict(buffer=0, byteOffset=o, byteLength=x.nbytes); v.update({k: q for k, q in J['bufferViews'][J['accessors'][modele]['bufferView']].items() if k == 'target'}); J['bufferViews'].append(v); a = dict(J['accessors'][modele]); a.update(bufferView=len(J['bufferViews']) - 1, byteOffset=0, count=len(x)); a['componentType'] = {v_: k for k, v_ in CT.items()}[x.dtype.type]
        if 'min' in a: a['min'] = x.min(0).tolist(); a['max'] = x.max(0).tolist()
        J['accessors'].append(a); return len(J['accessors']) - 1
    sk = J['skins'][0]; noms = [J['nodes'][n]['name'] for n in sk['joints']]; ju = noms.index('upperarm_l'); P0 = J['nodes'][sk['joints'][ju]]['translation']
    an = next(a for a in J['animations'] if a['name'] == 'reload_rifle'); q0 = next(acc(an['samplers'][c['sampler']]['output'])[0] for c in an['channels'] if J['nodes'][c['target']['node']]['name'] == 'upperarm_l' and c['target']['path'] == 'rotation'); Rk = rot(q0)
    p = J['meshes'][0]['primitives'][0]; at = p['attributes']; P, N, U, Jo, We = (acc(at[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')); I = acc(p['indices']).reshape(-1, 3).astype(int)
    _, so = np.unique(np.round(P, 5), axis=0, return_inverse=True); so = so.ravel(); E = {}
    for t in I:
        for a, c in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E.setdefault((min(so[a], so[c]), max(so[a], so[c])), []).append((a, c))
    pw = np.array([We[i][Jo[i] == ju].sum() for i in range(len(P))]); bord = [e[0] for e in E.values() if len(e) == 1 and pw[e[0][0]] > .55 and pw[e[0][1]] > .55]
    s = np.sign(P0[0]); xm = np.array([P[a][0] for e in bord for a in e]) * s; lim = np.percentile(xm, 5) + .06; bord = [e for e in bord if max(P[e[0]][0] * s, P[e[1]][0] * s) < lim]
    ce = P[[a for e in bord for a in e]].mean(0); r = np.linalg.norm((P[[a for e in bord for a in e]] - ce)[:, 1:], axis=1); print(os.path.basename(f), 'bord', len(bord), 'centre', ce.round(3), 'rayon %.3f–%.3f' % (r.min(), r.max()))
    nj = len(noms); J['nodes'].append(dict(name='epaule_l', translation=[-.39, -.12, .50], rotation=[float(x) for x in q0])); k = len(J['nodes']) - 1; sk['joints'].append(k); J['nodes'][next(i for i, n in enumerate(J['nodes']) if n.get('name') == 'fp')]['children'].append(k)
    ib = acc(sk['inverseBindMatrices']); m = np.eye(4, dtype=np.float32); m[3, :3] = -ce; sk['inverseBindMatrices'] = met(np.r_[ib, m.ravel()[None]].astype(np.float32), sk['inverseBindMatrices'])
    V2, N2, U2, J2, W2, T2 = [], [], [], [], [], []; b0 = len(P)
    for a, c in bord: # quadrilatère : bord → même bord porté par l'épaule
        i = b0 + len(V2)
        for v, e in ((a, 0), (c, 0), (c, 1), (a, 1)):
            q = P[v].copy(); V2.append(q if not e else np.array([ce[0], q[1], q[2]])); n = q - ce; n[0] = 0; N2.append(n / (np.linalg.norm(n) + 1e-9)); U2.append(U[v])
            if e: J2.append([nj, 0, 0, 0]); W2.append([1, 0, 0, 0])
            else: J2.append(Jo[v]); W2.append(We[v])
        T2 += [[i + 1, i, i + 3], [i + 1, i + 3, i + 2]]
    if np.issubdtype(We.dtype, np.integer): W2 = np.array(W2, float); W2[np.array(J2)[:, 0] == nj] *= np.iinfo(We.dtype).max
    f_ = lambda a, z: np.r_[a, np.array(z).astype(a.dtype)]
    for k_, a, z in (('POSITION', P, V2), ('NORMAL', N, N2), ('TEXCOORD_0', U, U2), ('JOINTS_0', Jo, J2), ('WEIGHTS_0', We, W2)): at[k_] = met(f_(a, z), at[k_])
    if len(J['meshes'][0]['primitives']) > 1: pass
    I2 = np.r_[I, np.array(T2)].ravel(); p['indices'] = met(I2.astype(np.uint16 if I2.max() < 65535 else np.uint32).reshape(-1, 1), p['indices'])
    while len(B) % 4: B.append(0)
    J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); o = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(j) + 8 + len(B)) + struct.pack('<I', len(j)) + b'JSON' + j + struct.pack('<I', len(B)) + b'BIN\0' + bytes(B); open(f, 'wb').write(o)


for f in sys.argv[1:]: traite(f)
