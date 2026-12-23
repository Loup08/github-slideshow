"""Relève les gestes de chaque plan (sans rendu) et le relief des tables, pour collision.py. python collision_releve.py <sculptures> <assets> <jeu> <dossier> --plan nom"""
import sys, os, pickle, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film; from mathutils import Vector; from mathutils.bvhtree import BVHTree
P = film.opt('--plan'); D, f = film.PLANS[P]; n = int(round(D * film.FPS)); film.BRAS.clear(); cour = {}
def joue(s, cle=None, **k):
    cour[next(n_ for n_, a in film.ACT.items() if a is s)] = dict(k=k, loc=np.array(s.R.location), ang=s.ang, ech=s.ech); return s
film.Act.joue = joue; L = []; H = None; X = np.arange(-9.5, 9.5, .05); Z = np.arange(0, 11., .05)
for i in range(n):
    film.vide(); cour = {}; f(i / film.FPS, i / max(1, n - 1)); L.append(cour)
    if i == 0:
        film.bpy.context.view_layer.update(); maitre = 'geante' if 'geante' in cour else 'hotesse'; a = film.ACT[maitre]; inv = a.R.matrix_world.inverted(); H = np.full((len(X), len(Z)), np.nan)
        for o in list(film.bpy.data.objects):
            if o.type != 'MESH' or o.hide_render or o.name.split('.')[0] not in ('tr', 'rf', 'tc', 'tg', 'ti', 'sb', 'p', 'pv'): continue
            m = inv @ o.matrix_world; v = [m @ q.co for q in o.data.vertices]; T = BVHTree.FromPolygons(v, [tuple(dict.fromkeys(q.vertices)) for q in o.data.polygons]); c = 0
            for ix, x in enumerate(X):
                for iz, z in enumerate(Z):
                    h = T.ray_cast(Vector((x, -z, film.TY + 6)), Vector((0, 0, -1)))[0]
                    if h is not None and h.z > film.TY - .12: H[ix, iz] = np.nanmax([H[ix, iz], h.z]); c += 1
            print(o.name, len(v), c, flush=True)
pickle.dump(dict(L=L, H=H, X=X, Z=Z, maitre=maitre), open(os.path.join(film.OUT, P + '.pkl'), 'wb')); print('releve', P, n, 'relief', np.isfinite(H).sum())
