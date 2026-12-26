"""Atelier du Bal des Masques : outils de modelage, cuisson de la lumière aux sommets ou en carte, export.
Repère Blender : x à droite, y vers le grand escalier, z en haut. Dans le jeu : (x, z, -y)."""
import bpy, math, os, json
import numpy as np
from mathutils import Vector, Matrix
sin, cos, pi = math.sin, math.cos, math.pi
PH = os.environ.get('PH', '/tmp/ph')
OBJ = []          # objets de la scène à exporter : (objet, matière, 'carte' | 'sommets')

def objet(nom, V, F, mat, mode, lisse=False, uv=None, coul=None, seuil=35):
    m = bpy.data.meshes.new(nom); m.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); m.update()
    o = bpy.data.objects.new(nom, m); bpy.context.scene.collection.objects.link(o)
    li = np.zeros(len(m.loops), int); m.loops.foreach_get('vertex_index', li)
    if uv is not None:
        l = m.uv_layers.new(name='uv'); uv = np.asarray(uv, float); l.data.foreach_set('uv', (uv[li] if len(uv) == len(V) else uv).ravel())
    else: cube_uv(o)
    if coul is not None:
        a = m.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT'); c = np.asarray(coul, float)
        if c.ndim == 1: c = np.tile(c, (len(V), 1))
        a.data.foreach_set('color', c.ravel())
    if lisse: lisser(o, seuil)
    if mat: OBJ.append((o, mat, mode)); o['mat'] = mat
    return o

def lisser(o, seuil=35):
    m = o.data; m.polygons.foreach_set('use_smooth', [True]*len(m.polygons))
    m.set_sharp_from_angle(angle=math.radians(seuil))

def cube_uv(o, k=1.0):
    """un mètre = une unité, projeté selon la face"""
    m = o.data; l = m.uv_layers.get('uv') or m.uv_layers.new(name='uv')
    for p in m.polygons:
        n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for i in p.loop_indices:
            v = m.vertices[m.loops[i].vertex_index].co
            l.data[i].uv = ((v.y, v.z) if a == 0 else (v.x, v.z) if a == 1 else (v.x, v.y))

def boite(x0, x1, y0, y1, z0, z1, mat, mode='carte', nom='boite', sans=''):
    V = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    F = {'b': (0, 2, 3, 1), 'h': (4, 5, 7, 6), 'v': (0, 1, 5, 4), 'r': (2, 6, 7, 3), 'g': (0, 4, 6, 2), 'd': (1, 3, 7, 5)}
    return objet(nom, V, [f for k, f in F.items() if k not in sans], mat, mode)

def grille(P, bou=False, bouv=False):
    """P[i][j] points -> sommets et faces"""
    P = np.asarray(P, float); n, m = P.shape[:2]; F = []
    for i in range(n - (0 if bouv else 1)):
        for j in range(m - (0 if bou else 1)):
            F.append((i*m+j, i*m+(j+1) % m, ((i+1) % n)*m+(j+1) % m, ((i+1) % n)*m+j))
    return P.reshape(-1, 3), F

def tour(prof, n, mat, c=(0, 0, 0), mode='sommets', cannel=None, seuil=35, uvk=(1, 1), coul=None):
    """révolution d'un profil [(r, z)…] ; cannel(a, r, z) -> r"""
    P = [[(c[0]+(cannel(a, r, z) if cannel else r)*cos(a), c[1]+(cannel(a, r, z) if cannel else r)*sin(a), c[2]+z) for a in [2*pi*k/n for k in range(n+1)]] for r, z in prof]
    V, F = grille(P); uv = [(j/n*uvk[0], prof[i][1]*uvk[1]) for i in range(len(prof)) for j in range(n+1)]
    return objet('tour', V, F, mat, mode, True, uv, coul, seuil)

def tube(pts, r, n=8, mat='or', mode='sommets', coul=None, bouts=True):
    pts = [Vector(p) for p in pts]; R = r if hasattr(r, '__len__') else [r]*len(pts); P = []; u = None
    for i, p in enumerate(pts):
        t = (pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]).normalized()
        u = (u-t*u.dot(t)).normalized() if u else t.orthogonal().normalized(); w = t.cross(u)
        P.append([p+(u*cos(a)+w*sin(a))*R[i] for a in [2*pi*k/n for k in range(n)]])
    V, F = grille([[tuple(q) for q in l] for l in P], True)
    if bouts: F = F+[tuple(range(n))[::-1], tuple(range(len(V)-n, len(V)))]
    return objet('tube', V, F, mat, mode, True, None, coul, 50)

def profil(chemin, prof, mat, mode='sommets', ferme=False, haut=(0, 0, 1), seuil=30, coul=None):
    """moulure : prof = [(dehors, haut)…] balayé le long d'un chemin plan, onglets justes. « dehors » est à droite du chemin."""
    C = [Vector(p) for p in chemin]; H = Vector(haut); n = len(C); P = []
    for i, p in enumerate(C):
        a = (p-C[i-1]).normalized() if (i or ferme) else None; b = (C[(i+1) % n]-p).normalized() if (i < n-1 or ferme) else None
        a = a or b; b = b or a; na, nb = a.cross(H), b.cross(H); m = (na+nb); m = m/max(.2, m.dot(na)) if m.length > 1e-6 else na
        P.append([tuple(p+m*d+H*h) for d, h in prof])
    V, F = grille(P, False, ferme); F = [f[::-1] for f in F]
    return objet('profil', V, F, mat, mode, True, None, coul, seuil)

def arc(x, l, z0, zs, y, n=14):
    """contour d'une baie en plein cintre dans le plan (u, z), u centré sur x ; renvoie [(u, z)…] de gauche à droite"""
    r = l/2; return [(x-r, z0)]+[(x-r*cos(pi*k/n), zs+r*sin(pi*k/n)) for k in range(n+1)]+[(x+r, z0)]

def mur_perce(plan, u0, u1, z0, z1, baies, mat, mode='carte', tableau=0.0, mat2=None):
    """mur plan percé d'arcs. plan(u, z, p) -> xyz (p : profondeur vers l'extérieur). baies = [(centre, largeur, bas, naissance)…]"""
    V, F = [], []
    def q(*p): i = len(V); V.extend(plan(u, z, 0) for u, z in p); F.append(tuple(range(i, i+len(p))))
    B = sorted(baies); u = u0
    for c, l, b, s in B:
        g, d = c-l/2, c+l/2; q((u, z0), (g, z0), (g, z1), (u, z1)); u = d
        if b > z0: q((g, z0), (d, z0), (d, b), (g, b))
        A = arc(c, l, b, s, 0)[1:-1]
        q((g, b), (g, b))if 0 else None
        for k in range(len(A)-1): q(A[k], A[k+1], (A[k+1][0], z1), (A[k][0], z1))
    q((u, z0), (u1, z0), (u1, z1), (u, z1)); o = objet('mur', V, F, mat, mode)
    if tableau:
        for c, l, b, s in B:
            A = arc(c, l, b, s, 0); P = [[plan(a, z, 0) for a, z in A], [plan(a, z, tableau) for a, z in A]]
            V2, F2 = grille(P); objet('tableau', V2, F2, mat2 or mat, 'sommets', True, None, None, 40)
    return o

def importe(nom, mat, faces, mode='sommets', noeuds=None):
    """modèle Poly Haven : fusionné, posé à l'origine (base au sol), allégé. mat = nom ou {matière d'origine: nom}"""
    av = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/{nom}/m.gltf'); new = [o for o in bpy.data.objects if o not in av]
    bpy.context.view_layer.update(); ms = [o for o in new if o.type == 'MESH' and (not noeuds or any(k in o.name for k in noeuds))]; res = []
    for o in ms:
        me = o.data.copy(); me.transform(o.matrix_world); c = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(c); res.append(c)
    for o in new: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in res: o.select_set(True)
    bpy.context.view_layer.objects.active = res[0]
    if len(res) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.data.uv_layers[0].name = 'uv'
    P = np.array([v.co for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); o.data.transform(Matrix.Translation((-(lo[0]+hi[0])/2, -(lo[1]+hi[1])/2, -lo[2])))
    t = sum(len(p.vertices)-2 for p in o.data.polygons)
    if t > faces:
        w = o.modifiers.new('w', 'WELD'); w.merge_threshold = 1e-4; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = faces/t
        bpy.ops.object.modifier_apply(modifier='w'); bpy.ops.object.modifier_apply(modifier='d')
    o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); o['taille'] = [float(x) for x in hi-lo]
    return o

def pose(src, mat, loc, rz=0, k=1.0, mode='sommets', rx=0):
    o = bpy.data.objects.new(src.name, src.data.copy()); bpy.context.scene.collection.objects.link(o)
    o.data.transform(Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Scale(k, 4)); o.data.update()
    OBJ.append((o, mat, mode)); o['mat'] = mat; return o
