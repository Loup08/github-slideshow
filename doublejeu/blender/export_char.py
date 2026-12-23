"""personnage → assets/char/<clé>.glb  (atlas cuit, squelette 23 os, 2 niveaux de détail, animations).  usage : export_char.py nox|vega1|g… [taille]"""
import re
from outfits import *
from glb import *
import rig as RG, bras

GUN = {'nox': 'pistol', 'vega': 'pistol', 'g': 'pistol', 'h': 'rifle', 'n': 'rifle', 'q': 'pistol', 'w': 'baton', 'm': 'rifle', 'k': 'pistol', 'B': 'rifle'}


def bone_map(names):
    B = make.c.B; out = []
    for b in names:
        x = b
        while x not in RG.IX:
            x = B.J[x][3] if B.J[x][3] else 'pelvis'
            x = 'pelvis' if x in ('Root', 'root', None, '') else x
        out.append(RG.IX[x])
    return out


def lowpoly(c, g):
    """tableaux finaux d'un ensemble d'objets « low » + poids sur 4 os"""
    names, _ = c.B.weights()
    P, Nn, U, T, W, E = [], [], [], [], [], []; off = 0
    for l, hs in c.pairs:
        p, n, u, t, mi, vi = mesh_arrays(l)
        gn = [q.name for q in l.vertex_groups]; Wf = np.zeros((len(l.data.vertices), len(gn)), np.float32)
        for v in l.data.vertices:
            for q in v.groups:
                Wf[v.index, q.group] = q.weight
        Wf /= Wf.sum(1, keepdims=True) + 1e-9; Wf = Wf[vi]
        if l.name.startswith('hands') or 'gant' in l.name:
            for sd in 'lr':
                k = p[:, 0] * (1 if sd == 'l' else -1) > 0
                two = c.key[0] in 'hnmB' or sd == 'l'
                q = g.finger_pose(p[k], gn, Wf[k], sd, RG.OPEN if sd == 'l' else RG.GRIP, RG.OPENT if sd == 'l' else RG.GRIPT); p[k] = q
            # normales recalculées
            fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); acc = np.zeros_like(p); 
            r = np.round(p * 20000).astype(np.int64); _, inv = np.unique(r, axis=0, return_inverse=True); inv = inv.ravel(); A = np.zeros((inv.max() + 1, 3))
            for j in range(3):
                np.add.at(A, inv[t[:, j]], fn)
            n = A[inv]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        M = np.zeros((len(p), len(RG.BONES)), np.float32)
        for j, b in enumerate(bone_map(gn)):
            M[:, b] += Wf[:, j]
        em = all(m and m.get('emit') for h in hs for m in h.data.materials)
        P.append(p); Nn.append(n); U.append(u); T.append(t + off); W.append(M); E.append(np.full(len(t), em)); off += len(p)
    return [np.concatenate(x) for x in (P, Nn, U, T, W, E)]


def four(M):
    ix = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, ix, 1); w /= w.sum(1, keepdims=True); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    return ix.astype(np.uint8), w8.astype(np.uint8)


def skin_np(P, M, pose, g):
    pose.fk(); out = np.zeros_like(P)
    for b in range(len(RG.BONES)):
        k = M[:, b] > 0
        out[k] += M[k, b:b + 1] * ((P[k] - g.p0[b]) @ pose.R[b].T + pose.P[b])
    return out


def to_mesh(name, P, U, T, mat):
    o = mesh_obj(name, P.tolist(), T.tolist(), [mat]); uv = o.data.uv_layers.new(name='uv'); li = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', li); uv.data.foreach_set('uv', U[li].astype(np.float32).ravel()); return o


LANCE = ('nox', 'vega', 'h', 'B')
def anims(G, g, base, nodes, seul=None):
    Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]])
    # animations
    arme = next((i for i, n in enumerate(G.j['nodes']) if n.get('name') == 'arme'), None); cl = RG.clips(g); keep = lambda n: True
    if seul: cl = {n: c for n, c in cl.items() if n.startswith(seul)}; G.j['animations'] = [a for a in G.j['animations'] if not a['name'].startswith(seul)]
    else: G.j['animations'] = []
    gk = GUN[base]
    use = {'pistol': ('_pistol',), 'rifle': ('_rifle',), 'baton': ('_baton', 'u_run_pistol')}[gk]
    for n_, (bones, dur, loop, poses) in cl.items():
        if n_.startswith('u_lance') and base not in LANCE: continue
        if n_.startswith('u_') and base not in ('nox', 'vega'):
            if not any(n_.endswith(u) for u in use) and not (n_ == 'u_melee' and base in 'wB') and not (n_ == 'u_shield' and base == 'q'):
                continue
        if n_ in ('u_shield',) and base != 'q' or n_.endswith('_baton') and base != 'w' or n_ in ('u_carry', 'down') and base not in ('nox', 'vega'):
            continue
        ar = bras.corps(g, poses, dur, loop) if n_.startswith('u_') else None; ts = G.acc(np.linspace(0, dur, len(poses)).astype(np.float32), mm=True); LQ = [p.local() for p in poses]; ch, sm = [], []
        for b in bones:
            i = RG.IX[b]; Q = np.array([RG.quat(Cm @ RG.unq(l[0][i]) @ Cm.T) for l in LQ])
            for k in range(1, len(Q)):
                if Q[k] @ Q[k - 1] < 0:
                    Q[k] *= -1
            sm.append(dict(input=ts, output=G.acc(Q.astype(np.float32)), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=nodes[i], path='rotation')))
            if b == 'pelvis':
                sm.append(dict(input=ts, output=G.acc(yup(np.array([l[1] for l in LQ])).astype(np.float32)), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=nodes[i], path='translation')))
        if ar is not None and arme is not None: # l'arme garde sa visée quand la main se place autrement
            Q = np.array([RG.quat(Cm @ x @ Cm.T) for x in ar])
            for k in range(1, len(Q)):
                if Q[k] @ Q[k - 1] < 0: Q[k] *= -1
            sm.append(dict(input=ts, output=G.acc(Q.astype(np.float32)), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=arme, path='rotation')))
        G.j['animations'].append(dict(name=n_, channels=ch, samplers=sm))
    return cl


def fixn(A):
    """normales aberrantes (rayon de cuisson passé à travers un pli) → remplacées par leurs voisines"""
    from mat import dilate
    m = A.max(-1) > .02; bad = m & (A[..., 2] < .70); k = bad.copy()
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        k |= np.roll(bad, d, (0, 1))
    k &= m; B_ = dilate(A * (~k)[..., None], m & ~k, 40); B_[~m] = A[~m]; z = k & (B_.max(-1) < .02); B_[z] = (.5, .5, 1); return B_


def run(key, S=1024, preview=True):
    m = re.match(r'([a-zA-Z]+)(\d?)$', key); base, sk = m.group(1), m.group(2)
    bpy.context.scene.render.threads_mode = 'FIXED'
    c = make(base, int(sk) if sk else None); make.c = c; c.key = base; g = RG.Rig(c.B)
    bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 1
    lows = [l for l, _ in c.pairs]; pack(lows); log('uv')
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH' and o not in lows and not any(o in h for _, h in c.pairs):
            bpy.data.objects.remove(o)
    A = bake(c.pairs, S); log('cuit')
    fp = os.path.join(SCR, 'ch_' + key); F = {k: f'{fp}_{k}.webp' for k in ('col', 'orm', 'nrm')}
    A['col'] = A['col'] * (.72 + .28 * A['orm'][..., :1])      # un peu d'occlusion dans la couleur
    A['orm'][..., 0] = A['orm'][..., 0] ** .8
    A['nrm'] = fixn(A['nrm']); gk = GUN[base]
    for k, q in (('col', 84), ('orm', 78), ('nrm', 86)):
        save_img(A[k], F[k], q)
    P, Nn, U, T, W, E = lowpoly(c, g)
    U = np.stack([U[:, 0], 1 - U[:, 1]], 1)
    log('tris', len(T), 'sommets', len(P), 'px couverts %.2f' % A['mask'].mean())
    # niveau de détail léger
    o = to_mesh('lod', P, U, T, None) if False else mesh_obj('lod', P.tolist(), T.tolist(), []); uv = o.data.uv_layers.new(name='uv'); li = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', li); uv.data.foreach_set('uv', U[li].astype(np.float32).ravel())
    for b in range(len(RG.BONES)):
        vg = o.vertex_groups.new(name=RG.BONES[b])
        for i in np.nonzero(W[:, b] > .01)[0]:
            vg.add([int(i)], float(W[i, b]), 'REPLACE')
    o.data.polygons.foreach_set('material_index', E.astype(np.int32)); 
    for _ in range(2):
        o.data.materials.append(bpy.data.materials.new('x'))
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00005); bm.to_mesh(o.data); bm.free()
    mod(o, 'DECIMATE', ratio=.27, use_collapse_triangulate=True)
    p1, n1, u1, t1, e1, v1 = mesh_arrays(o); W1 = np.zeros((len(o.data.vertices), len(RG.BONES)), np.float32)
    for v in o.data.vertices:
        for q in v.groups:
            W1[v.index, q.group] = q.weight
    W1 = W1[v1]; W1 /= W1.sum(1, keepdims=True) + 1e-9
    G = Glb(); tx = {k: G.image(F[k]) for k in F}
    mat = G.material('corps', tx['col'], tx['orm'], tx['nrm']); 
    glow = [m.get('emit') and m for l, hs in c.pairs for h in hs for m in h.data.materials if m and m.get('emit')]
    ecol = (0, 0, 0)
    if glow:
        for nd in glow[0].node_tree.nodes:
            if nd.type == 'BSDF_PRINCIPLED':
                ecol = tuple(nd.inputs['Emission Color'].default_value[:3])
    mg = G.material('lueur', base=(*[x * .3 for x in ecol], 1), rough=.3, metal=0, emit=ecol) if glow else None
    def prims(P, Nn, U, T, W, E):
        out = []; J, w = four(W)
        for flag, mm in ((False, mat), (True, mg)):
            t = T[E == flag]
            if len(t) and mm is not None:
                ids, inv = np.unique(t, return_inverse=True)
                at = dict(POSITION=yup(P[ids]).astype(np.float32), NORMAL=yup(Nn[ids]).astype(np.float32), JOINTS_0=J[ids], WEIGHTS_0=w[ids])
                if not flag:
                    at['TEXCOORD_0'] = U[ids].astype(np.float32)
                out.append((at, inv.reshape(-1, 3), mm))
        return out
    me0 = G.mesh('lod0', prims(P, Nn, U, T, W, E)); me1 = G.mesh('lod1', prims(p1, n1, u1, t1, W1, e1.astype(bool)))
    root = G.node('perso'); nodes = []
    for i, b in enumerate(RG.BONES):
        par = RG.PAR[i]; t = g.p0[i] - (g.p0[par] if par >= 0 else 0); nodes.append(G.node(b, root if par < 0 else nodes[par], translation=yup(t).tolist()))
    # repères : arme (main droite), bouclier (avant-bras gauche), sac (dos), tête
    Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]])            # Blender → jeu
    h = g.hand['r']; Rg = RG.frame(np.array([.10, -1, -.12]), np.array([0, .28, 1])) @ h['F'].T; q = RG.quat(Cm @ Rg.T @ Cm.T)
    G.node('arme', nodes[RG.IX['hand_r']], translation=yup(h['c']).tolist(), rotation=q.tolist())
    inv = np.array([np.r_[np.c_[np.eye(3), -yup(p)], [[0, 0, 0, 1]]].T.ravel() for p in g.p0], np.float32)
    G.j['skins'] = [dict(joints=nodes, inverseBindMatrices=G.acc(inv), skeleton=nodes[0])]
    G.node('lod0', root, mesh=me0, skin=0); G.node('lod1', root, mesh=me1, skin=0)
    cl = anims(G, g, base, nodes)
    os.makedirs(OUT + '/char', exist_ok=True); path = f'{OUT}/char/{key}.glb'; G.save(path); log('glb %d ko' % (os.path.getsize(path) // 1024))
    np.savez_compressed(os.path.join(SCR, 'sk_' + key + '.npz'), P=P, U=U, T=T, W=W, E=E)
    if preview:
        for o in list(bpy.context.scene.objects):
            bpy.data.objects.remove(o)
        studio(); tm = tex_mat('t', F); gm = smart('arme_t', 0x202226, rough=.4, metal=.6); glm = smart('lum', 0, emit=0x20c0ff) if glow else None
        kk = {'pistol': 'pistol', 'rifle': 'rifle', 'baton': 'baton'}[gk]
        show = [('u_aim_' + kk, 0, 'l_idle'), ('u_low_' + kk, 0, 'l_idle'), ('u_run_' + ('pistol' if kk == 'baton' else kk), .3, 'l_run'), ('u_shield' if base == 'q' else 'u_melee' if base in 'wB' else 'u_reload_' + kk if kk != 'baton' else 'u_melee', .45, 'l_walk'), ('death1', 1, None), ('death2', 1, None)]
        for i, (a, f, lw) in enumerate(show):
            ps = cl[a][3]; p = ps[int(f * (len(ps) - 1))]; p.fk()
            if lw:
                q = cl[lw][3]; q = q[int(f * (len(q) - 1))]; q.fk(); r = RG.Pose(g); r.t = q.t; loc = {}
                for b in RG.BONES[1:]:
                    s_ = q if b in RG.LOWER else p; j = RG.IX[b]; loc[b] = s_.R[RG.PAR[j]].T @ s_.R[j]
                r.L = loc; p = r
            Q = skin_np(P, W, p, g); X = np.array([(i % 6) * 1.35 - 3.4, 0, 0])
            o = to_mesh('p%d' % i, Q + X, np.stack([U[:, 0], 1 - U[:, 1]], 1), T, tm); 
            if glm:
                o.data.materials.append(glm); o.data.polygons.foreach_set('material_index', E.astype(np.int32))
            if i < 4:
                hr = RG.IX['hand_r']; Wr = p.R[hr] @ Rg.T; oo = p.P[hr] + p.R[hr] @ h['c'] + X
                L = .62 if gk == 'rifle' else .2 if gk == 'pistol' else .5
                rbox((.035, L, .05), oo + Wr @ np.array([0, -L / 2 + .06 + (.0 if gk != 'rifle' else .02), .055]), Matrix(Wr.tolist()), .006, gm); rbox((.028, .04, .10), oo, Matrix(Wr.tolist()), .006, gm)
        for l in bpy.data.lights:
            l.energy *= 3
        fl = rbox((12, 8, .02), (0, 0, -.012), None, 0, smart('sol', 0x3a3d42, rough=.8)); 
        shot(SCR + f'/x_{key}.png', (-1.2, -9.5, 2.0), (.05, 0, .92), lens=44, res=(1500, 480), samples=8); log('aperçu')


if __name__ == '__main__':
    run(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024)
