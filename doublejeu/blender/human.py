"""DOUBLE JEU — corps humain de base (MakeHuman hm08, CC0) : cibles de morphologie, squelette, poids.
Les données viennent du dépôt mpfb2 (makehumancommunity/mpfb2, ressources CC0) ; chemin dans MPFB."""
import os, json, gzip
import numpy as np

MPFB = os.environ.get('MPFB', '/tmp/claude-0/s/367447213975/scratchpad/ext/mpfb2/src/mpfb/data')
_cache = {}


def _base():
    if 'base' in _cache:
        return _cache['base']
    V, VT, F, FT, G = [], [], [], [], []
    g = ''
    for ln in open(MPFB + '/3dobjs/base.obj'):
        p = ln.split()
        if not p:
            continue
        if p[0] == 'v':
            V.append([float(p[1]), -float(p[3]), float(p[2])])
        elif p[0] == 'vt':
            VT.append([float(p[1]), float(p[2])])
        elif p[0] == 'g':
            g = p[1]
        elif p[0] == 'f':
            ix = [q.split('/') for q in p[1:]]
            F.append([int(i[0]) - 1 for i in ix]); FT.append([int(i[1]) - 1 for i in ix]); G.append(g)
    grp = {k: [i for a, b in v for i in range(a, b + 1)] for k, v in json.load(open(MPFB + '/mesh_metadata/basemesh_vertex_groups.json')).items()}
    _cache['base'] = (np.array(V) * 0.1, np.array(VT), F, FT, G, grp)
    return _cache['base']


def target(name, w, V):
    f = MPFB + '/targets/' + name + '.target.gz'
    d = _cache.get(f)
    if d is None:
        ix, dv = [], []
        for ln in gzip.open(f, 'rt'):
            p = ln.split()
            if len(p) != 4 or p[0].startswith('#'):
                continue
            ix.append(int(p[0])); dv.append([float(p[1]), -float(p[3]), float(p[2])])
        d = _cache[f] = (np.array(ix, int), np.array(dv).reshape(-1, 3) * 0.1)
    if len(d[0]):
        V[d[0]] += d[1] * w


class Body:
    """V : sommets (m, Z haut, regarde vers -Y) ; F/FT/G : faces ; J : articulations ; W : poids par os."""

    def __init__(s, muscle=0.6, weight=0.5, height=0.55, race='caucasian', old=0.0, extra=()):
        base, VT, F, FT, G, grp = _base()
        V = base.copy()
        for age, wa in (('young', 1 - old), ('old', old)):
            if wa <= 0:
                continue
            target(f'macrodetails/{race}-male-{age}', wa, V)
            ms = [('minmuscle', max(0, 1 - muscle * 2)), ('averagemuscle', 1 - abs(muscle - .5) * 2), ('maxmuscle', max(0, muscle * 2 - 1))]
            ws = [('minweight', max(0, 1 - weight * 2)), ('averageweight', 1 - abs(weight - .5) * 2), ('maxweight', max(0, weight * 2 - 1))]
            for mn, mw in ms:
                for wn, ww in ws:
                    k = wa * mw * ww
                    if k <= 0:
                        continue
                    target(f'macrodetails/universal-male-{age}-{mn}-{wn}', k, V)
                    if height > .5:
                        target(f'macrodetails/height/male-{age}-{mn}-{wn}-maxheight', k * (height - .5) * 2, V)
                    elif height < .5:
                        target(f'macrodetails/height/male-{age}-{mn}-{wn}-minheight', k * (.5 - height) * 2, V)
                    target(f'macrodetails/proportions/male-{age}-{mn}-{wn}-idealproportions', k * .8, V)
        for n, w in extra:
            target(n, w, V)
        V[:, 2] -= V[grp['joint-ground'], 2].mean()
        s.V, s.VT, s.F, s.FT, s.G, s.grp = V, VT, F, FT, G, grp
        s.rig = json.load(open(MPFB + '/rigs/standard/rig.game_engine.json'))
        s.W = json.load(open(MPFB + '/rigs/standard/weights.game_engine.json'))['weights']
        s.J = {}
        for b, d in s.rig.items():
            s.J[b] = (s._pt(d['head']), s._pt(d['tail']), d['roll'], d['parent'])

    def _pt(s, d):
        if d['strategy'] == 'CUBE':
            return s.V[s.grp[d['cube_name']]].mean(0)
        if d['strategy'] == 'VERTEX':
            return s.V[d['vertex_index']].copy()
        if d['strategy'] == 'MEAN':
            return s.V[d['vertex_indices']].mean(0)
        return np.array(d['default_position'])

    def weights(s):
        """matrice (sommets × os) normalisée"""
        names = list(s.rig.keys())
        M = np.zeros((len(s.V), len(names)), np.float32)
        for j, b in enumerate(names):
            for i, w in s.W.get(b, []):
                M[i, j] = w
        t = M.sum(1, keepdims=True); t[t == 0] = 1
        return names, M / t

    def faces(s, *groups):
        return [i for i, g in enumerate(s.G) if g in groups]
