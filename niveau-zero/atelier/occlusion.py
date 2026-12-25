"""python occlusion.py dossier : lumière du ciel reçue par chaque sommet des bâtiments de la collection -> js/occlusion2.js"""
import sys, json, glob, os, base64, math
from multiprocessing import Pool
import numpy as np
import bpy  # donne mathutils
from mathutils.bvhtree import BVHTree
from mathutils import Vector
N = 72
def directions():  # demi-sphère, pondérée par le cosinus
    k = np.arange(N) + .5; r = np.sqrt(k / N); a = k * 2.399963; return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)
DIR = directions()
def cuire(f):
    d = json.load(open(f)); p = np.array(d['p']).reshape(-1, 3); n = np.array(d['n']).reshape(-1, 3); t = np.array(d['i']).reshape(-1, 3)
    b = BVHTree.FromPolygons([Vector(v) for v in p.tolist()], t.tolist()); memo = {}; out = bytearray()
    for P, V in zip(p, n):
        c = tuple(np.round(np.concatenate([P, V]), 2));
        if c not in memo:
            s = np.cross(V, [0, 1, 0] if abs(V[1]) < .9 else [1, 0, 0]); s /= np.linalg.norm(s) + 1e-9; q = np.cross(V, s); o = Vector((P + V * .04).tolist()); k = 0.
            for e in DIR:
                w = s * e[0] + q * e[1] + V * e[2]; h = b.ray_cast(o, Vector(w.tolist()), 9.)
                if h[0] is None: k += 1. if w[1] > -.15 else .62  # vers le sol : la lumière qui rebondit
                else: k += min(1., h[3] / 9.) ** 1.2 * .55
            memo[c] = k / N
        out.append(max(0, min(255, int(255 * min(1., .10 + .98 * memo[c])))))
    return os.path.basename(f)[:-5], base64.b64encode(bytes(out)).decode()
if __name__ == '__main__':
    with Pool(4) as pool: r = dict(pool.imap_unordered(cuire, sorted(glob.glob(sys.argv[1] + '/*.json'), key=os.path.getsize, reverse=True)))
    ici = os.path.dirname(os.path.abspath(__file__)); open(ici + '/../js/occlusion2.js', 'w').write('// Écrit par atelier/occlusion.py\nexport default ' + json.dumps(dict(sorted(r.items())), separators=(',', ':')) + ';\n'); print({k: len(v) for k, v in r.items()})
