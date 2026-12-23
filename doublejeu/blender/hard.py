"""Outils « surfaces dures » : profils extrudés, tours, tubes, cuisson directe (un seul maillage) et export d'objets."""
from chars import *
from glb import *


def prof(pts, w, m, x=0., b=.0, axis='x', holes=(), taper=None):
    """profil 2D (y, z) extrudé en largeur w selon x (ou autre axe) ; b = chanfrein réel"""
    bm = bmesh.new(); mp = {'x': lambda a, b_, c: (c, a, b_), 'y': lambda a, b_, c: (a, c, b_), 'z': lambda a, b_, c: (a, b_, c)}[axis]
    vs = [bm.verts.new(mp(p[0], p[1], x - w / 2)) for p in pts]; f = bm.faces.new(vs)
    e = bmesh.ops.extrude_face_region(bm, geom=[f]); mv = [v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]
    d = Vector(mp(0, 0, w))
    for v in mv:
        v.co += d
    if b:
        ed = [q for q in bm.edges if len(q.link_faces) == 2 and q.calc_face_angle() > .5]; bmesh.ops.bevel(bm, geom=ed, offset=b, segments=1, affect='EDGES', clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ng = [f for f in bm.faces if len(f.verts) > 4]; bmesh.ops.triangulate(bm, faces=ng)
    me = bpy.data.meshes.new('prof'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    return link(bpy.data.objects.new('prof', me))


def turn(pr, m, seg=20, axis='y', c=(0, 0, 0), cap=True, a0=0., sq=None):
    """tour : pr = [(position, rayon)…] le long de l'axe"""
    V, F = [], []; n = len(pr)
    for t, r in pr:
        for k in range(seg):
            a = a0 + k / seg * 2 * math.pi; u, v = math.cos(a) * r, math.sin(a) * r
            V.append({'y': (u, t, v), 'x': (t, u, v), 'z': (u, v, t)}[axis])
    for i in range(n - 1):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg; F.append((a, b, b + seg, a + seg))
    if cap:
        if pr[0][1] > 1e-5:
            F.append(tuple(range(seg)))
        if pr[-1][1] > 1e-5:
            F.append(tuple((n - 1) * seg + k for k in range(seg)))
    bm = bmesh.new(); vs = [bm.verts.new(Vector(v) + Vector(c)) for v in V]; [bm.faces.new([vs[i] for i in f]) for f in F]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('turn'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    return link(bpy.data.objects.new('turn', me))


def box(s, c, m, r=(0, 0, 0), b=0.):
    """boîte (taille, centre, rotation en degrés)"""
    o = rbox(s, c, Euler([math.radians(a) for a in r]).to_matrix(), b, m, 1); return o


def cut(o, *tools):
    for t in tools:
        md = o.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = t; md.solver = 'EXACT'; active(o); bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(t)
    return o


def moved(o, t=(0, 0, 0), r=(0, 0, 0), s=1., piv=(0, 0, 0)):
    M = Matrix.Translation(Vector(t) + Vector(piv)) @ Euler([math.radians(a) for a in r]).to_matrix().to_4x4() @ Matrix.Diagonal((*(s if isinstance(s, tuple) else (s,) * 3), 1)) @ Matrix.Translation(-Vector(piv))
    o.data.transform(M); 
    if M.determinant() < 0:
        o.data.flip_normals()
    return o


def dup(o, t=(0, 0, 0), r=(0, 0, 0), s=1., piv=(0, 0, 0)):
    q = o.copy(); q.data = o.data.copy(); link(q); return moved(q, t, r, s, piv)


def shade(o, ang=35):
    """lissage par angle"""
    active(o); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang)); return o


def bake_self(objs, S=1024, samples=8, passes=('col', 'orm', 'nrm')):
    """cuit les matériaux des objets sur eux-mêmes dans un atlas commun"""
    s = bpy.context.scene; s.cycles.use_denoising = False; out = {}
    for o in s.objects:
        if o.type == 'MESH':
            o.hide_render = False
    mats = {m for o in objs for m in o.data.materials if m}
    for pz in passes:
        set_out({'col': 'O_col', 'orm': 'O_orm', 'nrm': 'O_pbr'}[pz]); im = _i = bpy.data.images.new('b', S, S, alpha=True); im.colorspace_settings.name = 'sRGB' if pz == 'col' else 'Non-Color'
        im.generated_color = (0, 0, 0, 0)
        for m in mats:
            n = m.node_tree.nodes.get('BK') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'BK'; n.image = im; m.node_tree.nodes.active = n
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]; s.cycles.samples = {'col': 4, 'orm': samples, 'nrm': 4}[pz]
        bpy.ops.object.bake(type='NORMAL' if pz == 'nrm' else 'EMIT', use_selected_to_active=False, margin=0, use_clear=True)
        px = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(S, S, 4); M = px[..., 3] > .5
        out[pz] = dilate(px[..., :3], M, 12)[::-1]; out['mask'] = M[::-1]; bpy.data.images.remove(im)
    set_out('O_pbr'); return out


def write_tex(A, tag, orm_half=True, q=(84, 78, 86)):
    from PIL import Image
    F = {k: os.path.join(SCR, f'{tag}_{k}.webp') for k in ('col', 'orm', 'nrm')}
    c = A['col'] * (.70 + .30 * A['orm'][..., :1]); save_img(c, F['col'], q[0]); save_img(A['nrm'], F['nrm'], q[2])
    o = A['orm']
    if orm_half:
        S = o.shape[0] // 2; o = o.reshape(S, 2, S, 2, 3).mean((1, 3))
    save_img(o, F['orm'], q[1]); return F


def ecol_of(m):
    for nd in m.node_tree.nodes:
        if nd.type == 'BSDF_PRINCIPLED':
            return tuple(nd.inputs['Emission Color'].default_value[:3])


def emit_split(o):
    """liste (couleur émissive ou None) par emplacement de matériau"""
    return [ecol_of(m) if m and m.get('emit') else None for m in o.data.materials]


class Pack:
    """un .glb contenant plusieurs objets nommés partageant un atlas ; nœuds enfants pour les pièces mobiles"""
    def __init__(s, F=None, name='atlas'):
        s.G = Glb(); s.mats = {}
        s.mat = None
        if F:
            tx = {k: s.G.image(F[k]) for k in F}; s.mat = s.G.material(name, tx['col'], tx['orm'], tx['nrm'])

    def glow(s, c, name=None):
        k = (name or 'lueur') + '_%02x%02x%02x' % tuple(int(255 * min(1, x)) for x in c)
        if k not in s.mats:
            s.mats[k] = s.G.material(k, base=(*[x * .3 for x in c], 1), rough=.3, metal=0, emit=[min(1, x) for x in c])
        return s.mats[k]

    def extra(s, name, **kw):
        if name not in s.mats:
            s.mats[name] = s.G.material(name, **kw)
        return s.mats[name]

    def obj(s, name, o, parent=None, piv=(0, 0, 0), matmap=None, **kw):
        """ajoute l'objet (repère Blender → jeu), pivot = origine du nœud"""
        P, N_, U, T, mi, _ = mesh_arrays(o); P = P - np.array(piv, np.float32); em = emit_split(o); prims = []; groups = {}
        for j in range(max(1, len(o.data.materials))):
            m = o.data.materials[j] if len(o.data.materials) else None; nm = m.get('slot') if m else None
            if matmap and m and m.name in matmap:
                key = matmap[m.name]
            elif nm:
                key = s.extra(nm, rough=.8, metal=0)
            elif em and em[j] is not None:
                key = s.glow(em[j], m.get('lum'))
            else:
                key = s.mat
            groups.setdefault(key, []).append(j)
        for key, js in groups.items():
            t = T[np.isin(mi, js)]
            if not len(t):
                continue
            ids, inv = np.unique(t, return_inverse=True); at = dict(POSITION=yup(P[ids]).astype(np.float32), NORMAL=yup(N_[ids]).astype(np.float32), TEXCOORD_0=np.stack([U[ids, 0], 1 - U[ids, 1]], 1).astype(np.float32))
            if o.data.color_attributes.get('teinte'):
                pass
            prims.append((at, inv.reshape(-1, 3), key))
        me = s.G.mesh(name, prims); return s.G.node(name, parent, mesh=me, translation=yup(np.array(piv, float)).tolist(), **kw)

    def empty(s, name, parent=None, p=(0, 0, 0)):
        return s.G.node(name, parent, translation=yup(np.array(p, float)).tolist())

    def save(s, path):
        s.G.save(path); log(os.path.basename(path), '%d ko' % (os.path.getsize(path) // 1024))
