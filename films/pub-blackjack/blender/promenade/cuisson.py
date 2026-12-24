"""Outils communs : alléger un maillage, cuire matières et lumière de Blender dans ses sommets, écrire le tout pour le navigateur.
Un sommet = position (3 x i16), normale (3 x i8), rugosité, couleur (3 x u8), métal, lumière (3 x u8, racine), éclat propre."""
import bpy, json, os, numpy as np
from mathutils import Matrix
def triangle(me):   # objet -> v, f(tri), matière
    me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); f = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', f); return v.reshape(-1, 3), f.reshape(-1, 3)
def allege(me, k, nom=None):   # simplifie en gardant les attributs
    if k >= 1: return me
    o = bpy.data.objects.new('tmp', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; m.use_collapse_triangulate = True
    r = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); r.name = nom or me.name + '_l'; return r
def subdivise(me, L):   # découpe les grandes faces : la lumière est rangée dans les sommets
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.triangulate(b, faces=b.faces)
    for _ in range(9):
        e = [x for x in b.edges if x.calc_length() > L]
        if not e: break
        bmesh.ops.subdivide_edges(b, edges=e, cuts=1); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3])
    b.to_mesh(me); b.free(); return me
def envers(v, f):   # morceaux fermés dont les faces regardent vers l'intérieur -> triangles à retourner
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, w = np.unique(np.round(v, 5), axis=0, return_inverse=True); g = w.reshape(-1)[f]; n = g.max() + 1; e = np.concatenate([g[:, [0, 1]], g[:, [1, 2]], g[:, [2, 0]]]); lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1]; lf = lab[g[:, 0]]; k = lab.max() + 1
    s = np.sort(e, 1); u, inv, nb = np.unique(s[:, 0].astype('i8') * n + s[:, 1], return_inverse=True, return_counts=True); bord = np.zeros(k); np.add.at(bord, np.tile(lf, 3), nb[inv.reshape(-1)] == 1); tot = np.bincount(np.tile(lf, 3), minlength=k)
    c = np.stack([np.bincount(lf, v[f].mean(1)[:, j], k) for j in range(3)], 1) / np.maximum(np.bincount(lf, minlength=k), 1)[:, None]; a, b, d = (v[f[:, j]] - c[lf] for j in range(3)); vol = np.bincount(lf, np.einsum('ij,ij->i', a, np.cross(b, d)), k); return ((bord <= .02 * tot) & (vol < 0))[lf]
def redresse(me):   # les remet à l'endroit
    v, f = triangle(me); m = envers(v, f)
    if not m.any(): return me
    pi = np.empty(len(me.loop_triangles), 'i4'); me.loop_triangles.foreach_get('polygon_index', pi); import bmesh; b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.reverse_faces(b, faces=[b.faces[i] for i in np.unique(pi[m])]); b.to_mesh(me); b.free(); return me
def unir(L, nom):   # L : (maillage, matrice) -> un seul objet, en mètres du monde
    O = []
    for me, M in L: c = me.copy(); c.transform(Matrix(M)); (c.flip_normals() if Matrix(M).determinant() < 0 else None); redresse(c); o = bpy.data.objects.new(nom, c); bpy.context.scene.collection.objects.link(o); O.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]; (bpy.ops.object.join() if len(O) > 1 else None); return O[0]
# ---------- matières de remplacement : la même arborescence, mais chaque Principled devient une lueur qui montre ce qu'on veut lire
CACHE = {}
def lecture(m, quoi):
    q = (m.name, quoi)
    if q in CACHE: return CACHE[q]
    c = CACHE[q] = m.copy(); t = c.node_tree; L = t.links
    for n in list(t.nodes):
        if n.type not in ('BSDF_PRINCIPLED', 'EMISSION'): continue
        e = t.nodes.new('ShaderNodeEmission'); src = lambda k: (n.inputs[k].links[0].from_socket if n.inputs[k].links else n.inputs[k].default_value)
        def branche(v, s): L.new(v, s) if hasattr(v, 'node') else s.__setattr__('default_value', v)
        if n.type == 'EMISSION':
            if quoi == 'couleur': branche(src('Color'), e.inputs[0]); e.inputs[1].default_value = 1
            else: cc = t.nodes.new('ShaderNodeCombineColor'); cc.inputs[0].default_value = 0; cc.inputs[1].default_value = 1; cc.inputs[2].default_value = 0; branche(src('Strength'), cc.inputs[2]) if quoi == 'reste' else None; L.new(cc.outputs[0], e.inputs[0])
        elif quoi == 'couleur': branche(src('Base Color'), e.inputs[0])
        else:   # métal, rugosité, éclat (celui d'un vernis compte comme une rugosité plus basse)
            cc = t.nodes.new('ShaderNodeCombineColor'); branche(src('Metallic'), cc.inputs[0]); branche(src('Roughness'), cc.inputs[1]); es = src('Emission Strength'); ec = src('Emission Color'); cc.inputs[2].default_value = 0 if hasattr(es, 'node') or es == 0 else es * (max(ec[:3]) if not hasattr(ec, 'node') else 1); L.new(cc.outputs[0], e.inputs[0])
        for o in list(n.outputs):
            for l in list(o.links): L.new(e.outputs[0], l.to_socket)
    return c
def blanc():
    m = bpy.data.materials.get('blanc_') or bpy.data.materials.new('blanc_'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.35, .35, .35, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; return m
def cuire(o, quoi, spp):   # -> tableau (sommets, 3)
    sc = bpy.context.scene; me = o.data; M0 = list(me.materials); me.color_attributes.new('cu', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = me.color_attributes['cu']; me.attributes.active_color_name = 'cu'
    for i, m in enumerate(M0): me.materials[i] = blanc() if quoi == 'lumiere' else lecture(m, quoi)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; sc.cycles.samples = spp; b = sc.render.bake; b.target = 'VERTEX_COLORS'; b.use_selected_to_active = False; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False
    bpy.ops.object.bake(type='DIFFUSE' if quoi == 'lumiere' else 'EMIT', target='VERTEX_COLORS'); a = np.empty(len(me.vertices) * 4, 'f4'); me.color_attributes['cu'].data.foreach_get('color', a); me.color_attributes.remove(me.color_attributes['cu']); [me.materials.__setitem__(i, m) for i, m in enumerate(M0)]; return a.reshape(-1, 4)[:, :3].copy()
def adoucit(v, f, E, n=2):   # retire le grain : moyenne entre voisins (les gros écarts isolés d'abord)
    from scipy.sparse import coo_matrix; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); N = len(v); A = coo_matrix((np.ones(len(e), 'f4'), (e[:, 0], e[:, 1])), (N, N)).tocsr(); A.data[:] = 1; d = np.maximum(np.asarray(A.sum(1)), 1)
    for k in range(n): m = A @ E / d; E = np.minimum(E, m * 3 + 1e-4) * .5 + m * .5
    return E
def attributs(o, spp=96, lisse=2):   # tout ce qu'il faut pour afficher l'objet
    me = o.data; v, f = triangle(me); C, R, E = cuire(o, 'couleur', 4), cuire(o, 'reste', 4), adoucit(v, f, cuire(o, 'lumiere', spp), lisse)
    cn = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3); lt = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', lt)
    q = np.round(cn[lt] * 127).astype('i1'); vi = f.ravel(); key = np.c_[vi, (q.astype('i4') // 12)]; _, i0, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = vi[i0]; return dict(v=v[vi], n=q[i0], f=inv.reshape(-1, 3).astype('u4'), c=C[vi], r=R[vi], e=E[vi], src=vi)
sr = lambda x: np.round(np.clip(x, 0, 1) ** (1 / 2.2) * 255).astype('u1')
def ecrire(dos, nom, D, ex=None, info=None):   # un .bin et sa fiche dans scene.json ; ex : lumière maximale
    os.makedirs(dos, exist_ok=True); v = D['v']; a, b = v.min(0), v.max(0); s = np.maximum(b - a, 1e-6); n = len(v); ex = float(ex or max(np.percentile(D['e'], 99.8), .05)); P = np.zeros((n, 4), 'u2'); P[:, :3] = np.round((v - a) / s * 65535)
    Nn = np.zeros((n, 4), 'i1'); Nn[:, :3] = D['n']; Nn[:, 3] = np.round(np.clip(D['r'][:, 1], 0, 1) * 127); Cc = np.c_[sr(D['c']), np.round(np.clip(D['r'][:, 0], 0, 1) * 255).astype('u1')]; Ee = np.c_[np.round(np.sqrt(np.clip(D['e'] / ex, 0, 1)) * 255).astype('u1'), np.round(np.clip(D['r'][:, 2] / 12, 0, 1) ** .5 * 255).astype('u1')]
    I = D['f'].astype('u2' if n < 65536 else 'u4').ravel(); B = [P.tobytes(), Nn.tobytes(), Cc.tobytes(), Ee.tobytes(), I.tobytes()]; extra = {}
    if 'uv' in D: B.append(np.round(np.clip(D['uv'], 0, 1) * 65535).astype('u2').tobytes()); extra['uv'] = 1
    open(os.path.join(dos, nom + '.bin'), 'wb').write(b''.join(x + b'\0' * (-len(x) % 4) for x in B)); p = os.path.join(dos, nom + '.json'); json.dump(dict(n=n, k=len(I), i4=int(n >= 65536), min=a.tolist(), ech=s.tolist(), ex=ex, **extra, **(info or {})), open(p, 'w')); print('ecrit', nom, n, len(I) // 3, 'ex', round(ex, 2), flush=True)
