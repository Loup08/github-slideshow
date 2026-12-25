"""Modèles libres (Kenney, Quaternius : CC0) → js/kit.js : sommets, normales, une couleur par sommet. Usage : python kit.py sortie.js nom=fichier.glb[:taille[:axe]] …
taille : plus grande dimension en mètres ; axe : rotation autour de Y en degrés pour que l'avant regarde +Z."""
import sys, json, struct, base64, io, numpy as np
from PIL import Image
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NB = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def lire(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bi = b[20 + n + 8:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = T[a['componentType']]; k = NB[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', 0); z = np.dtype(t).itemsize * k
        r = np.frombuffer(bi, np.uint8, a['count'] * z, o).reshape(-1, z) if not s or s == z else np.stack([np.frombuffer(bi, np.uint8, z, o + q * s) for q in range(a['count'])]); r = np.frombuffer(r.tobytes(), t).reshape(-1, k).astype(np.float64)
        return r / np.iinfo(t).max if a.get('normalized') else r
    im = {}
    def image(i):
        if i not in im:
            q = j['images'][j['textures'][i]['source']]
            if 'bufferView' in q: v = j['bufferViews'][q['bufferView']]; d = bi[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]; im[i] = np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(float) / 255
            else:
                try: import os; im[i] = np.asarray(Image.open(os.path.join(os.path.dirname(f), q['uri'])).convert('RGB')).astype(float) / 255
                except Exception: im[i] = None
        return im[i]
    P, N, C, I = [], [], [], []; nv = 0
    def mat(n):
        if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
        M = np.eye(4); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); M[:3, :3] = R * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
    def aller(i, M):
        nonlocal nv; n = j['nodes'][i]; M = M @ mat(n)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                A = p['attributes']; v = acc(A['POSITION']); v = (M @ np.c_[v, np.ones(len(v))].T).T[:, :3]; m = np.linalg.inv(M[:3, :3]).T; nn = (m @ acc(A['NORMAL']).T).T if 'NORMAL' in A else np.zeros_like(v); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
                g = j['materials'][p['material']] if 'material' in p else {}; q = g.get('pbrMetallicRoughness', {}); c = np.tile(np.array(q.get('baseColorFactor', [1, 1, 1, 1])[:3], float), (len(v), 1)); t = q.get('baseColorTexture')
                if t is not None and 'TEXCOORD_0' in A and image(t['index']) is not None: X = image(t['index']); uv = acc(A['TEXCOORD_0']) % 1; c *= X[np.clip((uv[:, 1] * X.shape[0]).astype(int), 0, X.shape[0] - 1), np.clip((uv[:, 0] * X.shape[1]).astype(int), 0, X.shape[1] - 1)] ** 2.2
                if 'COLOR_0' in A: c *= acc(A['COLOR_0'])[:, :3]
                e = np.array(g.get('emissiveFactor', [0, 0, 0]), float).max(); k = acc(p['indices']).astype(int).ravel() if 'indices' in p else np.arange(len(v))
                if np.linalg.det(M[:3, :3]) < 0: k = k.reshape(-1, 3)[:, ::-1].ravel()
                P.append(v); N.append(nn); C.append(np.c_[np.clip(c, 0, 1) ** (1 / 2.2), np.full(len(v), min(1, e))]); I.append(k + nv); nv += len(v)
        for q in n.get('children', []): aller(q, M)
    s = j['scenes'][j.get('scene', 0)]
    for i in s['nodes']: aller(i, np.eye(4))
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(I)
def cuire(f, taille, axe):
    P, N, C, I = lire(f); a = np.radians(axe); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); P = P @ R.T; N = N @ R.T; lo, hi = P.min(0), P.max(0); P -= [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; P *= taille / (hi - lo).max()
    q = np.c_[np.round(P * 500), np.round(N * 100), np.round(C * 255)].astype(np.int64); u, inv = np.unique(q, axis=0, return_inverse=True); I = inv.ravel()[I]; t = I.reshape(-1, 3); I = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])].ravel(); e = np.abs(u[:, :3]).max() / 500; b = lambda x: base64.b64encode(x.tobytes()).decode()
    return {'e': round(float(e), 4), 'd': [round(float(v), 2) for v in (P.max(0) - P.min(0))], 'p': b((u[:, :3] / 500 / e * 32767).astype(np.int16)), 'n': b((u[:, 3:6] / 100 * 127).astype(np.int8)), 'c': b(u[:, 6:].astype(np.uint8)), 'i': b(I.astype(np.uint16))}, len(I) // 3, len(u)
if __name__ == '__main__':
    S = {}; tot = 0
    for a in sys.argv[2:]:
        nom, r = a.split('=', 1); q = r.split(':'); d, t, v = cuire(q[0], float(q[1]) if len(q) > 1 else 5, float(q[2]) if len(q) > 2 else 0); assert v < 65536; S[nom] = d; tot += t; print(nom, d['d'], t, 'triangles', v, 'sommets')
    s = '// Écrit par atelier/kit.py à partir de modèles CC0 de Kenney et Quaternius.\nexport default ' + json.dumps(S, separators=(',', ':')) + ';\n'; open(sys.argv[1], 'w').write(s); print(tot, 'triangles', len(s) // 1024, 'Ko')
