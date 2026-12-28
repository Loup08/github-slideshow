# Lecture d'un modèle VRM 0 (VRoid) avec numpy : sommets par matière, os, poids, expressions. Le personnage est retourné vers +Z.
import json, struct, io, numpy as np
from PIL import Image
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class Vrm:
    def __init__(s, f):
        b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = j = json.loads(b[20:20 + n]); s.bin = b[28 + n:]
        s.noms = [x.get('name', '') for x in j['nodes']]; s.par = [-1] * len(s.noms)
        for i, x in enumerate(j['nodes']):
            for c in x.get('children', []): s.par[c] = i
        s.pos = np.zeros((len(s.noms), 3))
        for i in range(len(s.noms)):
            k = i
            while k >= 0: s.pos[i] += j['nodes'][k].get('translation', [0, 0, 0]); k = s.par[k]
        s.pos *= [-1, 1, -1]; s.mats = [m['name'] for m in j['materials']]; s.parts = {}
        for no in j['nodes']:
            if 'mesh' not in no: continue
            sk = j['skins'][no['skin']]['joints']; me = j['meshes'][no['mesh']]
            for p in me['primitives']:
                a = p['attributes']; I = s.acc(p['indices']).reshape(-1, 3).astype(int); u, inv = np.unique(I, return_inverse=True)
                g = lambda k: s.acc(a[k])[u]
                d = dict(P=g('POSITION') * [-1, 1, -1], N=g('NORMAL') * [-1, 1, -1], UV=g('TEXCOORD_0').astype(float), J=np.array(sk)[g('JOINTS_0').astype(int)], W=g('WEIGHTS_0').astype(float), I=inv.reshape(-1, 3), M={})
                if p.get('targets'):
                    tn = (p.get('extras') or me.get('extras'))['targetNames']
                    for t, nm in zip(p['targets'], tn): d['M'][nm.split('Fcl_')[-1]] = s.acc(t['POSITION'])[u] * [-1, 1, -1]
                s.parts.setdefault(s.mats[p['material']], []).append(d)
        s.parts = {k: fusion(v) for k, v in s.parts.items()}
    def acc(s, i):
        a = s.j['accessors'][i]; n = C[a['type']]; t = T[a['componentType']]; out = np.zeros((a['count'], n), t)
        if 'bufferView' in a:
            v = s.j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or n * t().nbytes
            out = np.ndarray((a['count'], n), t, s.bin, o, (st, t().nbytes)).copy()
        if 'sparse' in a:
            q = a['sparse']; vi = s.j['bufferViews'][q['indices']['bufferView']]; vv = s.j['bufferViews'][q['values']['bufferView']]
            k = np.frombuffer(s.bin, T[q['indices']['componentType']], q['count'], vi.get('byteOffset', 0) + q['indices'].get('byteOffset', 0))
            out[k] = np.frombuffer(s.bin, t, q['count'] * n, vv.get('byteOffset', 0) + q['values'].get('byteOffset', 0)).reshape(-1, n)
        return out
    def image(s, mat):
        m = s.j['materials'][s.mats.index(mat)]; t = m['pbrMetallicRoughness'].get('baseColorTexture'); f = m['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1])
        if t is None: return Image.new('RGBA', (8, 8), tuple(int(255 * c) for c in f))
        v = s.j['bufferViews'][s.j['images'][s.j['textures'][t['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0)
        return Image.open(io.BytesIO(s.bin[o:o + v['byteLength']])).convert('RGBA')
    def os(s, nom): return s.noms.index(nom)
def fusion(L):
    if len(L) == 1: return L[0]
    o = np.cumsum([0] + [len(d['P']) for d in L]); r = {k: np.concatenate([d[k] for d in L]) for k in ('P', 'N', 'UV', 'J', 'W')}; r['I'] = np.concatenate([d['I'] + a for d, a in zip(L, o)])
    r['M'] = {k: np.concatenate([d['M'].get(k, np.zeros_like(d['P'])) for d in L]) for k in {k for d in L for k in d['M']}}; return r
