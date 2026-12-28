"""Convertit les personnages KayKit (CC0) : un maillage fusionné par type, les morceaux pour l'éclatement, les atlas.
usage : python3 perso.py DOSSIER_KAYKIT SORTIE"""
import sys, json, struct, os, io
import numpy as np
from PIL import Image
K, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
SK = f'{K}/KayKit-Character-Pack-Skeletons-1.0/addons/kaykit_character_pack_skeletons'
AV = f'{K}/KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures'
NP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

class Glb:
    def __init__(s, path):
        b = open(path, 'rb').read()
        if path.endswith('.glb'):
            n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20+n]); s.b = b[28+n:]
        else:
            s.j = json.loads(b); s.b = open(os.path.join(os.path.dirname(path), s.j['buffers'][0]['uri']), 'rb').read()
        s.par = {c: i for i, n in enumerate(s.j['nodes']) for c in n.get('children', [])}
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = NP[a['componentType']]; c = NC[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0); sz = np.dtype(t).itemsize * c
        if st and st != sz:
            r = np.stack([np.frombuffer(s.b, t, c, o + k * st) for k in range(a['count'])])
        else: r = np.frombuffer(s.b, t, a['count'] * c, o).reshape(-1, c)
        if a.get('normalized'): r = r / float(np.iinfo(t).max)
        return r
    def local(s, i):
        n = s.j['nodes'][i]
        if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
        x, y, z, w = n.get('rotation', [0, 0, 0, 1]); S = n.get('scale', [1, 1, 1])
        R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
        M = np.eye(4); M[:3, :3] = R * np.array(S); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
    def image(s):
        im = s.j['images'][0]
        if 'uri' in im: raise SystemExit('uri')
        v = s.j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0)
        return Image.open(io.BytesIO(s.b[o:o + v['byteLength']])).convert('RGB')
    def prims(s, m):
        for p in s.j['meshes'][m]['primitives']:
            a = p['attributes']
            yield (s.acc(a['POSITION']).astype(float), s.acc(a['NORMAL']).astype(float), s.acc(a['TEXCOORD_0']).astype(float), s.acc(p['indices']).ravel().astype(np.uint32), a)

def morceau(nom):
    for k, g in (('ArmLeft', 2), ('ArmRight', 3), ('LegLeft', 4), ('LegRight', 5), ('Body', 0), ('Cape', 0), ('Cloak', 0)):
        if k in nom: return g
    return 1

def perso(glb, sortie, garder, armes=()):
    g = Glb(glb); sk = g.j['skins'][0]; J = sk['joints']; ibm = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
    noms = [g.j['nodes'][j]['name'] for j in J]; rang = {j: i for i, j in enumerate(J)}
    P, N, U, C, B, W, I = [], [], [], [], [], [], []; base = 0
    def ajoute(p, n, u, i, b, w, part, oeil):
        nonlocal base
        P.append(p); N.append(n / np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))); U.append(u); B.append(b); W.append(w)
        C.append(np.tile([1. if oeil else 0., part / 8., 0, 1], (len(p), 1))); I.append(i + base); base += len(p)
    def rigide(p, n, u, i, joint, L, part):
        M = np.linalg.inv(ibm[joint]) @ L; q = p @ M[:3, :3].T + M[:3, 3]; m = n @ np.linalg.inv(M[:3, :3])
        b = np.zeros((len(p), 4), int); b[:, 0] = joint; w = np.zeros((len(p), 4)); w[:, 0] = 1; ajoute(q, m, u, i, b, w, part, False)
    for k, n in enumerate(g.j['nodes']):
        if 'mesh' not in n: continue
        nom = n['name']
        if 'skin' in n:
            for p, nn, u, i, a in g.prims(n['mesh']): ajoute(p, nn, u, i, g.acc(a['JOINTS_0']).astype(int), g.acc(a['WEIGHTS_0']).astype(float), morceau(nom), 'Eyes' in nom)
        elif any(x in nom for x in garder):
            L = g.local(k); q = g.par[k]
            while q not in rang: L = g.local(q) @ L; q = g.par[q]
            for p, nn, u, i, a in g.prims(n['mesh']): rigide(p, nn, u, i, rang[q], L, morceau(nom))
    for f, slot in armes:
        h = Glb(f)
        for k, n in enumerate(h.j['nodes']):
            if 'mesh' in n:
                for p, nn, u, i, a in h.prims(n['mesh']): rigide(p, nn, u, i, noms.index(slot), h.local(k), 6)
    P, N, U, C, B, W, I = map(np.concatenate, (P, N, U, C, B, W, I))
    # Os réellement utilisés, dans un ordre commun à tous les personnages.
    garde = ['hips', 'spine', 'chest', 'upperarm.l', 'lowerarm.l', 'wrist.l', 'hand.l', 'handslot.l', 'upperarm.r', 'lowerarm.r', 'wrist.r', 'hand.r', 'handslot.r', 'head', 'upperleg.l', 'lowerleg.l', 'foot.l', 'toes.l', 'upperleg.r', 'lowerleg.r', 'foot.r', 'toes.r', 'root']
    idx = [noms.index(x) for x in garde]; inv = {a: b for b, a in enumerate(idx)}
    B = np.vectorize(lambda v: inv.get(v, 0))(B); W = W / W.sum(1, keepdims=True)
    json.dump({'os': garde, 'ibm': [ibm[i][:3].T.ravel().round(6).tolist() for i in idx], 'n': len(P), 'ni': len(I)}, open(f'{OUT}/{sortie}.json', 'w'))
    with open(f'{OUT}/{sortie}.bin', 'wb') as f:
        for a, t in ((P, 'f4'), (N, 'f4'), (U, 'f4'), (C, 'f4'), (B, 'u1'), (np.round(W * 255), 'u1'), (I, 'u4')): f.write(np.ascontiguousarray(a.astype(t)).tobytes())
    print(sortie, len(P), 'sommets', len(I) // 3, 'triangles', P.min(0).round(2), P.max(0).round(2)); return g, ibm[idx]

A = SK + '/Assets/gltf/'
m, i0 = perso(SK + '/Characters/gltf/Skeleton_Minion.glb', 'noye', [], [(A + 'Skeleton_Axe.gltf', 'handslot.r')])
_, i1 = perso(SK + '/Characters/gltf/Skeleton_Rogue.glb', 'rapide', ['Hood', 'Cape'], [(A + 'Skeleton_Blade.gltf', 'handslot.r'), (A + 'Skeleton_Blade.gltf', 'handslot.l')])
_, i2 = perso(SK + '/Characters/gltf/Skeleton_Warrior.glb', 'brute', ['Helmet'], [(A + 'Skeleton_Axe.gltf', 'handslot.r'), (A + 'Skeleton_Shield_Large_A.gltf', 'handslot.l')])
_, i3 = perso(SK + '/Characters/gltf/Skeleton_Mage.glb', 'mage', ['Hat'], [(A + 'Skeleton_Staff.gltf', 'handslot.r')])
h, i4 = perso(AV + '/Characters/gltf/Rogue_Hooded.glb', 'gardien', ['Cape'])
print('mêmes poses de liaison :', [float(abs(i0 - x).max().round(5)) for x in (i1, i2, i3, i4)])
m.image().resize((512, 512), Image.LANCZOS).save(f'{OUT}/noyes.png'); im = h.image(); im.save(f'{OUT}/gardien_src.png')
