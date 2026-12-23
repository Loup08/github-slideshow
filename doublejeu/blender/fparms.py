"""bras en vue subjective (gants + manches) avec leurs animations par arme → assets/char/fp_<clé>.glb"""
import re
from outfits import *
from glb import *
import rig as RG, fpanim as FA
from export_char import skin_np, four, to_mesh, bone_map
import export_char as EC

BN = ['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r']


def crop(o, f):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[q for q in bm.faces if not f(q.calc_center_median())], context='FACES'); bm.to_mesh(o.data); bm.free(); return o


def run(key, S=1024):
    m = re.match(r'([a-z]+)(\d?)$', key); base, sk = m.group(1), m.group(2)
    c = make(base, int(sk) if sk else None); make.c = c; g = RG.Rig(c.B); xs = abs(c.W.J('upperarm_l').x) + .05
    pr = []
    for l, hs in c.pairs:
        if l.name.startswith('hands'):
            # version plus fine des mains
            o = c.W.cut('hands2', 'body', lambda q, d: any(x.startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')) for x in d) or (abs(q[0]) > .47 and q[2] > .9)); inflate(o, .003); smooth_np(o, 1, .3); c.W.weights(o); o['cage'] = .012; pr.append((o, hs))
        elif l.name.startswith('jacket'):
            crop(l, lambda q: abs(q.x) > xs); pr.append((l, hs))
        elif base == 'vega' and l.name.startswith('rig') and np.array([v.co for v in l.data.vertices])[:, 0].min() > .3:
            pr.append((l, hs))
    c.pairs = pr; lows = [l for l, _ in pr]
    for l in lows:
        l['dens'] = 1.5 if 'hands' in l.name else 1.
    pack(lows); keep = {o for l, hs in pr for o in (l, *hs)}
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH' and o not in keep:
            bpy.data.objects.remove(o)
    bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 1
    A = bake(pr, S); log('cuit'); from hard import write_tex; F = write_tex(A, 'fp_' + key)

    c.key = base; P, Nn, U, T, W, E = EC.lowpoly(c, g); U = np.stack([U[:, 0], 1 - U[:, 1]], 1)
    ix = [RG.IX[b] for b in BN]; W = W[:, ix]; W /= W.sum(1, keepdims=True) + 1e-9
    G = Glb(); tx = {k: G.image(F[k]) for k in F}; mat = G.material('bras', tx['col'], tx['orm'], tx['nrm']); mg = None
    if E.any():
        ec = (.03, .75, 1.) if key == 'vega' else (1, .06, .5) if key == 'vega1' else (.05, 1, .28); mg = G.material('lueur', base=(*[x * .3 for x in ec], 1), rough=.3, metal=0, emit=ec)
    J, w = four(W); prims = []
    for flag, mm in ((False, mat), (True, mg)):
        t = T[E == flag]
        if len(t):
            ids, inv = np.unique(t, return_inverse=True); prims.append((dict(POSITION=yup(P[ids]).astype(np.float32), NORMAL=yup(Nn[ids]).astype(np.float32), TEXCOORD_0=U[ids].astype(np.float32), JOINTS_0=J[ids], WEIGHTS_0=w[ids]), inv.reshape(-1, 3), mm))
    me = G.mesh('bras', prims); root = G.node('fp'); nodes = [G.node(b, root, translation=yup(g.p0[i]).tolist()) for b, i in zip(BN, ix)]
    G.j['skins'] = [dict(joints=nodes, inverseBindMatrices=G.acc(np.array([np.r_[np.c_[np.eye(3), -yup(g.p0[i])], [[0, 0, 0, 1]]].T.ravel() for i in ix], np.float32)))]
    G.node('mesh', root, mesh=me, skin=0); G.j['animations'] = []; Cm = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]]); prev = {}
    cam = np.array([.20, .42, .20]); sh = dict(upperarm_r=cam + [-.20, .02, -.24], upperarm_l=cam + [.17, .02, -.24])
    def pose(Wp, Wr, lh):
        p = g.pose(); p.A = sh; p.grip('r', Wp, Wr @ nz_([.10, -1, -.12]), Wr @ nz_([0, .28, 1]), (-.55, .2, -1)); p.grip('l', lh[0], lh[1], lh[2], (.75, .15, -1)); return p
    nz_ = RG.nz
    for k in FA.CLIPS:
        for cn, (dur, fn) in FA.CLIPS[k].items():
            if cn == 'repos': continue
            n = FA.NR(k) if cn == 'reload' else 12 if k == 'shotgun' else FA.NT(k) if k in ('kraken', 'gloire', 'veuve', 'murene') else 1; ps = [pose(*fn(i / n)[:3]) for i in range(n + 1)]
            if cn == 'reload':
                prev[k] = [ps[0], ps[int(n * .55)]]
            ts = G.acc(np.linspace(0, dur, n + 1).astype(np.float32), mm=True); ch, sm = [], []
            for j, b in enumerate(BN):
                Q = np.array([RG.quat(Cm @ p.G[b] @ Cm.T) for p in ps]); X = yup(np.array([p.X[b] for p in ps]))
                for q in range(1, len(Q)):
                    if Q[q] @ Q[q - 1] < 0:
                        Q[q] *= -1
                for arr, path in ((Q, 'rotation'), (X, 'translation')):
                    sm.append(dict(input=ts, output=G.acc(arr.astype(np.float32)), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=nodes[j], path=path)))
            G.j['animations'].append(dict(name=cn + '_' + k, channels=ch, samplers=sm))
    G.save(f'{OUT}/char/fp_{key}.glb'); log('fp %d ko, tris %d' % (os.path.getsize(f'{OUT}/char/fp_{key}.glb') // 1024, len(T)))
    # aperçu depuis l'œil du joueur
    for o in list(bpy.context.scene.objects):
        bpy.data.objects.remove(o)
    tm = tex_mat('t', F); gm = smart('arme_t', 0x202226, rough=.4, metal=.6); studio(.6)
    for i, (k, f) in enumerate((('pistol', 0), ('rifle', 0), ('smg', 0), ('rifle', 1), ('magnum', 1), ('shotgun', 1))):
        p = prev[k][f]; Q = np.zeros_like(P); off = np.array([i * 3., 0, 0])
        for j, b in enumerate(BN):
            Q += W[:, j:j + 1] * ((P - g.p0[ix[j]]) @ p.G[b].T + p.X[b])
        o = to_mesh('p', Q + off, np.stack([U[:, 0], 1 - U[:, 1]], 1), T, tm)
        gl = os.path.join(OUT, 'arme', k + '.glb')
        if os.path.exists(gl):
            b0 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=gl); nw = [q for q in bpy.data.objects if q not in b0]
            for q in nw:
                if q.name.startswith('loin'):
                    q.hide_render = True
            r = [q for q in nw if q.name.startswith('arme')][0]; Wp, Wr = FA.CLIPS[k]['reload'][1](0. if not f else .55)[:2]
            r.rotation_mode = 'QUATERNION'; r.matrix_world = Matrix.Translation(Vector(off + Wp)) @ Matrix(Wr.tolist()).to_4x4() @ Matrix.Rotation(math.pi, 4, 'Z')
        cm = cam + off
        for l in bpy.data.objects:
            if l.type == 'LIGHT':
                l.location.x = {'key': -3, 'fill': 4, 'rim': 1.5}.get(l.name, 0) + off[0]
        shot(SCR + f'/f_{i}.png', tuple(cm), tuple(cm + np.array([0, -1, 0])), lens=26, res=(640, 360), samples=12)
    log('ok')


if __name__ == '__main__':
    run(sys.argv[1])
