"""DOUBLE JEU — vêtements : tissu simulé (plis réels), bottes, gants, pièces rigides posées sur le corps."""
from bl import *
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree


class Wear:
    def __init__(s, B):
        s.B = B
        s.names, s.WM = B.weights()
        ids = sorted(set(i for f in B.faces('body', 'helper-tights') for i in B.F[f]))
        s.kd = KDTree(len(ids))
        for i in ids:
            s.kd.insert(B.V[i], i)
        s.kd.balance()
        s.dom = np.array(s.names)[s.WM.argmax(1)]
        bf = [B.F[i] for i in B.faces('body')]
        s.bvh = BVHTree.FromPolygons([tuple(v) for v in B.V], bf)
        s.tvh = BVHTree.FromPolygons([tuple(v) for v in B.V], [B.F[i] for i in B.faces('helper-tights')])
        s.pieces = []

    def J(s, n, tail=False):
        return Vector(s.B.J[n][1 if tail else 0])

    # extrait des faces d'un groupe avec leurs UV
    def cut(s, name, group, keep):
        B = s.B
        fi = [i for i in B.faces(group) if keep(np.array([B.V[v] for v in B.F[i]]).mean(0), [s.dom[v] for v in B.F[i]])]
        used = sorted(set(v for i in fi for v in B.F[i])); mp = {v: k for k, v in enumerate(used)}
        V = B.V[used]; F = [[mp[v] for v in B.F[i]] for i in fi]
        uv = [B.VT[t] for i in fi for t in B.FT[i]]
        o = mesh_obj(name, V, F, uv=uv)
        o['src'] = 1
        return o

    def weights(s, o, only=None, k=4):
        """recopie les poids du corps (moyenne des voisins) ; only = {os: poids} pour une pièce rigide"""
        o.vertex_groups.clear()
        n = len(o.data.vertices)
        if only:
            for b, w in only.items():
                g = o.vertex_groups.new(name=b); g.add(range(n), w, 'REPLACE')
            return o
        V = verts(o); M = np.zeros((n, len(s.names)), np.float32)
        for i in range(n):
            for co, j, d in s.kd.find_n(V[i], k):
                M[i] += s.WM[j] / (d + 1e-3)
        M /= M.sum(1, keepdims=True)
        # 4 os max
        ix = np.argsort(-M, 1)[:, 4:]
        np.put_along_axis(M, ix, 0, 1); M /= M.sum(1, keepdims=True)
        for j, b in enumerate(s.names):
            nz = np.nonzero(M[:, j] > .01)[0]
            if len(nz):
                g = o.vertex_groups.new(name=b)
                for i in nz:
                    g.add([int(i)], float(M[i, j]), 'REPLACE')
        return o


def boundary_loops(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    es = [e for e in bm.edges if e.is_boundary]
    loops = []; seen = set()
    for e in es:
        if e.index in seen:
            continue
        lp = []; st = [e]
        while st:
            c = st.pop()
            if c.index in seen:
                continue
            seen.add(c.index); lp.append(c)
            for v in c.verts:
                st += [q for q in v.link_edges if q.is_boundary and q.index not in seen]
        loops.append(sorted({v.index for q in lp for v in q.verts}))
    bm.free()
    return loops


def smooth_np(o, it, f=.5, pin=None):
    """lissage laplacien"""
    n = len(o.data.vertices)
    e = np.array([x.vertices[:] for x in o.data.edges]); V = verts(o)
    deg = np.bincount(e.ravel(), minlength=n)[:, None]
    for _ in range(it):
        S = np.zeros_like(V); np.add.at(S, e[:, 0], V[e[:, 1]]); np.add.at(S, e[:, 1], V[e[:, 0]])
        N = V + f * (S / np.maximum(deg, 1) - V)
        if pin is not None:
            N[pin] = V[pin]
        V = N
    set_verts(o, V)
    return o


def normals(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertex_normals.foreach_get('vector', a)
    return a.reshape(-1, 3)


def inflate(o, d):
    set_verts(o, verts(o) + normals(o) * (d if np.isscalar(d) else np.asarray(d)[:, None]))
    return o


def cloth(o, collider, pin, frames=24, grow=.06, sub=1, stiff=8, mass=.25, grav=1.0, press=0.0):
    """simulation de tissu : o = patron, pin(co)->poids d'attache 0..1, grow = excès de tissu (plis)"""
    s = bpy.context.scene
    s.gravity = (0, 0, -9.81 * grav)
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = m.render_levels = sub; m.subdivision_type = 'CATMULL_CLARK'
    apply_mods(o)
    V = verts(o)
    g = o.vertex_groups.new(name='pin')
    for i, w in enumerate(np.clip([pin(v) for v in V], 0, 1)):
        g.add([i], float(w), 'REPLACE')
    cm = collider.modifiers.new('col', 'COLLISION')
    collider.collision.thickness_outer = .004; collider.collision.thickness_inner = .02; collider.collision.cloth_friction = 12
    c = o.modifiers.new('cloth', 'CLOTH'); st = c.settings
    st.quality = 4; st.mass = mass; st.tension_stiffness = st.compression_stiffness = stiff; st.shear_stiffness = stiff * .6
    st.bending_stiffness = .12; st.vertex_group_mass = 'pin'; st.shrink_min = -grow; st.shrink_max = -grow
    st.air_damping = 3; st.tension_damping = st.compression_damping = 10
    if press:
        st.use_pressure = True; st.uniform_pressure_force = press
    c.collision_settings.distance_min = .004; c.collision_settings.collision_quality = 2
    c.collision_settings.use_self_collision = False
    s.frame_start = 1; s.frame_end = frames; c.point_cache.frame_start = 1; c.point_cache.frame_end = frames
    for f in range(1, frames + 1):
        s.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    e = o.evaluated_get(dg).data
    a = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', a)
    o.modifiers.clear(); collider.modifiers.remove(cm)
    s.frame_set(1)
    set_verts(o, a.reshape(-1, 3))
    o.vertex_groups.remove(g)
    return o
