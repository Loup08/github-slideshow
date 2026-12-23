"""DOUBLE JEU — morts physiques : le personnage est une poupée de corps rigides (enveloppes tirées de sa vraie peau),
l'impact est joué à la main puis Bullet prend le relais.  → assets/morts.bin   usage : morts.py [nom…]"""
import sys, json, struct, gzip, os
from bl import *
import rig as RG
from rig import quat, unq, eul, nz, IX, BONES, PAR, rot
from human import Body
from outfits import SPEC

F = 60; FO = 30                                                     # images/s de la simulation et de la sortie
CORPS = {'bassin': ['pelvis'], 'ventre': ['spine_01', 'spine_02'], 'torse': ['spine_03', 'clavicle_l', 'clavicle_r'], 'tete': ['neck_01', 'head']}
TETE = {'bassin': 'pelvis', 'ventre': 'spine_02', 'torse': 'spine_03', 'tete': 'head'}
MASSE = {'bassin': 13, 'ventre': 11, 'torse': 20, 'tete': 6}
for s_ in 'lr':
    for n_, m_ in (('upperarm', 3), ('lowerarm', 2), ('hand', 1), ('thigh', 9), ('calf', 5), ('foot', 2)):
        k_ = f'{n_}_{s_}'; CORPS[k_] = [k_] + ([f'ball_{s_}'] if n_ == 'foot' else []); TETE[k_] = k_; MASSE[k_] = m_
# articulation : enfant, parent, os-pivot, axe de flexion, (flexion, écart, torsion) en degrés — flexion + = sens naturel
LAT = np.array([1., 0, 0])
JO = [('ventre', 'bassin', 'spine_01', LAT, (-22, 40), (-22, 22), (-22, 22)), ('torse', 'ventre', 'spine_03', LAT, (-18, 32), (-18, 18), (-20, 20)), ('tete', 'torse', 'neck_01', LAT, (-42, 45), (-32, 32), (-50, 50))]
for s_ in 'lr':
    JO += [('upperarm_' + s_, 'torse', 'upperarm_' + s_, None, (-55, 115), (-38, 62), (-45, 45)), ('lowerarm_' + s_, 'upperarm_' + s_, 'lowerarm_' + s_, None, (-4, 128), (-3, 3), (-35, 35)), ('hand_' + s_, 'lowerarm_' + s_, 'hand_' + s_, None, (-35, 45), (-20, 20), (-6, 6)),
           ('thigh_' + s_, 'bassin', 'thigh_' + s_, LAT, (-14, 104), (-20, 42), (-22, 22)), ('calf_' + s_, 'thigh_' + s_, 'calf_' + s_, -LAT, (-2, 132), (-2, 2), (-6, 6)), ('foot_' + s_, 'calf_' + s_, 'foot_' + s_, LAT, (-38, 20), (-14, 14), (-14, 14))]


def mat4(R, p):
    M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p; return Matrix(M.tolist())


def slerp(A, B, u):
    a, b = quat(A), quat(B); b = -b if a @ b < 0 else b; return unq(a * (1 - u) + b * u)


ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))


class Poupee:
    def __init__(s, key='m'):
        s.g = RG.Rig(Body(**SPEC[key][1])); d = np.load(os.path.join(SCR, f'sk_{key}.npz')); s.P, s.W, s.T, s.U, s.E = [d[k] for k in 'PWTUE']; s.hip = s.g.p0[1][2]
        s.env = {}
        for b, os_ in CORPS.items():
            w = s.W[:, [IX[o] for o in os_]].sum(1); s.env[b] = s.P[w > .62] - s.g.p0[IX[TETE[b]]]

    def pose(s, d):
        P = s.g.pose(); P.t = np.array(d.get('t', (0, 0, 0)), float)
        for b in BONES[1:]:
            v = d.get(b, (0, 0, 0)); sg = -1 if 'arm' in b else 1; P.loc(b, eul(v[0] * sg, v[1], v[2]))
        if 'yaw' in d or 'tilt' in d:
            P.G['pelvis'] = RG.rz(d.get('yaw', 0)) @ RG.lean(d.get('tilt', 0)) @ RG.ry(d.get('roll', 0)) @ P.L['pelvis']
        P.fk()
        for sd, (ref, off, dr, up, pole) in d.get('mains', {}).items():      # main posée sur une plaie
            i = IX[ref]; R = P.R[i]; P.grip(sd, P.P[i] + R @ np.array(off), R @ nz(dr), R @ nz(up), R @ nz(pole)); P.fk()
        return P

    def simule(s, keys, dur, mur=None, tonus=.25, graine=0, elan=.5, sol=True, libre=False):
        """keys : [(t, pose)…] jouées à la main ; après la dernière, physique jusqu'à dur"""
        reset(); sc = bpy.context.scene; g = s.g; sc.render.fps = F; r = np.random.default_rng(graine); bpy.ops.rigidbody.world_add(); w = sc.rigidbody_world; w.collection = bpy.data.collections.new('rb'); w.constraints = bpy.data.collections.new('rc'); w.substeps_per_frame = 12; w.solver_iterations = 60
        T0 = keys[-1][0]; n0 = 3; nT = max(2, int(round(T0 * F))); n = n0 + int(dur * F); w.point_cache.frame_start = 1; w.point_cache.frame_end = n + 2; sc.frame_start = 1; sc.frame_end = n + 2
        def corps(o, typ, forme, masse=1, fr=.9, lin=.06, ang=.3):
            link(o); w.collection.objects.link(o); q = o.rigid_body; q.type = typ; q.collision_shape = forme; q.mass = masse; q.friction = fr; q.restitution = .02; q.linear_damping = lin; q.angular_damping = ang; q.use_margin = True; q.collision_margin = .003; q.use_deactivation = False; q.collision_collections = [True] * 5 + [False] * 15; return q
        def boite(c, d):
            me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))) for v in bm.verts]; bm.to_mesh(me); o = bpy.data.objects.new('b', me); o.location = c; return o
        corps(boite((0, 0, -.5), (12, 12, 1)), 'PASSIVE', 'BOX')
        if mur:
            corps(boite(*mur), 'PASSIVE', 'BOX', fr=.5)
        O = {}
        def interp(t):
            for (t0, a), (t1, b) in zip(keys[:-1], keys[1:]):
                if t0 <= t <= t1 + 1e-9:
                    break
            x = (t - t0) / (t1 - t0); u = ss(x) if t1 < T0 else (3 - elan) * x * x + (elan - 2) * x ** 3; A, B = s.pose(a), s.pose(b); P = g.pose(); P.t = (A.P[1] * (1 - u) + B.P[1] * u) - g.p0[1]
            for i, b_ in enumerate(BONES[1:], 1):
                Ra = A.R[PAR[i]].T @ A.R[i]; Rb = B.R[PAR[i]].T @ B.R[i]; P.loc(b_, slerp(Ra, Rb, u))
            return P.fk()
        TR = [interp(min(T0, i / F)) for i in range(nT + 1)]
        for P in TR:                                                # pieds au sol tant que rien ne pousse
            z = pose_z(s, P).min()
            if sol or z < .004:
                P.t[2] -= z - .004; P.fk()
        for b, V in s.env.items():
            me = bpy.data.meshes.new(b); bm = bmesh.new(); [bm.verts.new(v * .97) for v in V]; bm.verts.ensure_lookup_table(); h = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[e for e in h['geom_interior'] if isinstance(e, bmesh.types.BMVert)], context='VERTS'); bm.to_mesh(me); bm.free()
            o = bpy.data.objects.new(b, me); o.location = g.p0[IX[TETE[b]]]; o.rotation_mode = 'QUATERNION'; q = corps(o, 'ACTIVE', 'CONVEX_HULL', MASSE[b], ang=tonus + .15, fr=.95 if b not in ('bassin', 'torse', 'ventre') else .7); O[b] = o
            bras = libre and b[:5] in ('upper', 'lower', 'hand_'); q.collision_collections = [not bras, bool(bras and b[-1] == 'l'), bool(bras and b[-1] == 'r')] + [False] * 17
            if libre == 'tout' and b[:4] in ('thig', 'calf', 'foot'): q.collision_collections = [False] * 3 + [b[-1] == 'l', b[-1] == 'r'] + [False] * 15
        for e, p, piv, ax, fl, ec, to in JO:
            c = bpy.data.objects.new('c_' + e, None); link(c); w.constraints.objects.link(c); q = c.rigid_body_constraint; q.type = 'GENERIC'; q.object1 = O[p]; q.object2 = O[e]; q.disable_collisions = True
            i = IX[piv]; ch = {'ventre': 'spine_03', 'torse': 'neck_01', 'tete': 'head'}.get(e) or {'upperarm': 'lowerarm', 'lowerarm': 'hand', 'thigh': 'calf', 'calf': 'foot', 'foot': 'ball'}.get(e[:-2]); sd = e[-2:]; k = 1 if e[-1] == 'l' else -1
            if ch and ch in ('lowerarm', 'hand', 'calf', 'foot', 'ball'):
                ch += sd
            d = nz(g.p0[IX[ch]] - g.p0[i]) if ch else nz(g.p0[i] - g.p0[PAR[i]])
            if ax is None:
                ax = nz(np.cross(d, [0, -1., 0]))        # le bras se plie vers l'avant
            z = nz(ax - d * (ax @ d)); y = np.cross(z, d); c.matrix_world = mat4(np.stack([d, y, z], 1), g.p0[i])
            for a, (lo, hi) in (('x', to), ('y', tuple(sorted((-k * ec[0], -k * ec[1]))) if e[-2] == '_' else ec), ('z', fl)):
                setattr(q, f'use_limit_ang_{a}', True); setattr(q, f'limit_ang_{a}_lower', np.radians(lo)); setattr(q, f'limit_ang_{a}_upper', np.radians(hi))
            for a in 'xyz':
                setattr(q, f'use_limit_lin_{a}', True); setattr(q, f'limit_lin_{a}_lower', 0); setattr(q, f'limit_lin_{a}_upper', 0)
        # jeu à la main : corps pilotés, puis relâchés
        for b, o in O.items():
            q = o.rigid_body; i = IX[TETE[b]]; q.kinematic = True; q.keyframe_insert('kinematic', frame=1); q.kinematic = False; 
            o.keyframe_insert('location', frame=1); o.keyframe_insert('rotation_quaternion', frame=1); pq = None
            for f, P in enumerate(TR):
                o.location = P.P[i]; qn = Quaternion(np.roll(quat(P.R[i]), 1)); pq and qn.dot(pq) < 0 and qn.negate(); pq = qn; o.rotation_quaternion = qn; o.keyframe_insert('location', frame=n0 + f); o.keyframe_insert('rotation_quaternion', frame=n0 + f)
            q.kinematic = False; q.keyframe_insert('kinematic', frame=n0 + nT)
        out = []
        for f in range(1, n + 1):
            sc.frame_set(f)
            if f >= n0:
                out.append({b: np.array(o.matrix_world) for b, o in O.items()})
        return s.vers_os(out, nT, TR)

    def vers_os(s, out, nT, TR):
        """matrices des corps → poses du squelette, lissées puis posées au sol"""
        R = []
        for f, M in enumerate(out):
            P = s.g.pose(); G = {}
            for b, os_ in CORPS.items():
                for o in os_: G[o] = M[b][:3, :3]
            G['spine_01'] = slerp(G['pelvis'], G['spine_02'], .6); G['neck_01'] = slerp(G['spine_03'], G['head'], .5)
            for b in os_all: P.G[b] = np.linalg.qr(G[b])[0] * np.sign(np.diag(np.linalg.qr(G[b])[1])) if b in G else None
            P.G = {k: v for k, v in P.G.items() if v is not None}; P.t = M['bassin'][:3, 3] - s.g.p0[1]; P.fk(); R.append(P)
        return R


os_all = BONES[1:]


def pose_z(D, P):
    """point le plus bas de la peau dans la pose P"""
    out = np.full(len(D.P), 0.)
    for b in range(len(BONES)):
        k = D.W[:, b] > 0
        out[k] += D.W[k, b] * ((D.P[k] - D.g.p0[b]) @ P.R[b].T[:, 2] + P.P[b][2])
    return out


# ------------------------------------------------------------------ mises en scène
GARDE = dict(t=(0, 0, -.05), pelvis=(2, -10, 0), spine_01=(4, 6, 0), spine_02=(4, 6, 0), head=(-6, 0, 0), upperarm_l=(38, -20, 28), lowerarm_l=(60, 10, 10), upperarm_r=(38, 20, -28), lowerarm_r=(60, -10, -10), thigh_l=(-14, 6, 0), calf_l=(20, 0, 0), foot_l=(-6, 0, 0), thigh_r=(8, -14, 0), calf_r=(18, 0, 0), foot_r=(-10, 0, 0))
def v(b=GARDE, **k):
    d = dict(b); d.update(k); return d


VENTRE = dict(l=('spine_01', (-.02, -.19, .03), (-1, -.25, -.1), (0, -.1, 1), (.9, .3, -.5)), r=('spine_01', (.03, -.19, -.03), (1, -.25, -.1), (0, -.1, 1), (-.9, .3, -.5)))
GORGE = dict(l=('neck_01', (.01, -.13, .0), (-.75, .0, .65), (.6, -.2, .7), (.8, -.1, -.7)))
SCENES = {
    # nom : (durée, clés, mur, sens de la chute, genre)
    'arriere1': (2.1, [(0, GARDE), (.10, v(pelvis=(-4, -10, 0), spine_02=(-14, 0, 0), spine_03=(-10, 0, 0), head=(16, 0, 0), t=(0, .05, -.06))), (.24, v(t=(.02, .25, -.14), pelvis=(-20, -14, 4), spine_01=(-8, 0, 3), spine_02=(-12, 0, 3), spine_03=(-8, 0, 0), head=(-14, 0, 6), upperarm_l=(48, -20, 20), lowerarm_l=(34, 0, 0), upperarm_r=(30, 20, -18), lowerarm_r=(40, 0, 0), thigh_l=(-40, 6, 0), calf_l=(52, 0, 0), thigh_r=(-4, -10, 0), calf_r=(34, 0, 0)))], None),
    'arriere2': (2.2, [(0, GARDE), (.12, v(pelvis=(-4, 26, 0), spine_02=(-8, 24, 0), spine_03=(-6, 16, 0), head=(10, -10, 0), upperarm_l=(10, -40, 44), t=(.0, .06, -.06))), (.32, v(t=(.10, .34, -.17), pelvis=(-20, 74, 10), spine_01=(-6, 10, 4), spine_02=(-10, 14, 4), spine_03=(-6, 6, 0), head=(-8, 16, 8), upperarm_l=(20, -30, 50), lowerarm_l=(30, 0, 0), upperarm_r=(44, 20, -10), lowerarm_r=(30, 0, 0), thigh_l=(-34, 10, 0), calf_l=(60, 0, 0), thigh_r=(-12, -14, 0), calf_r=(48, 0, 0)))], None),
    'avant1': (2.1, [(0, GARDE), (.10, v(pelvis=(8, -6, 0), spine_02=(-6, 0, 0), head=(-18, 0, 0), t=(0, -.05, -.06))), (.30, v(t=(-.02, -.30, -.30), pelvis=(30, 4, -4), spine_01=(8, 4, 0), spine_02=(8, 4, 0), spine_03=(6, 0, 0), head=(22, 0, 0), upperarm_l=(24, -10, 24), lowerarm_l=(40, 0, 0), upperarm_r=(12, 10, -22), lowerarm_r=(36, 0, 0), thigh_l=(-48, 6, 0), calf_l=(86, 0, 0), thigh_r=(-22, -8, 0), calf_r=(80, 0, 0)))], None),
    'ventre': (2.5, [(0, GARDE), (.16, v(t=(0, .10, -.14), pelvis=(18, -10, 0), spine_01=(18, 0, 0), spine_02=(18, 0, 0), spine_03=(10, 0, 0), head=(16, 0, 0), mains=VENTRE, thigh_l=(-30, 6, 0), calf_l=(44, 0, 0), thigh_r=(-22, -8, 0), calf_r=(44, 0, 0))), (.62, v(t=(.03, -.02, -.42), pelvis=(24, -6, 4), spine_01=(20, 0, 4), spine_02=(20, 0, 4), spine_03=(12, 0, 0), head=(24, 0, 0), mains=VENTRE, thigh_l=(-54, 8, 0), calf_l=(112, 0, 0), foot_l=(24, 0, 0), thigh_r=(-36, -8, 0), calf_r=(112, 0, 0), foot_r=(24, 0, 0))), (.86, v(t=(.10, -.12, -.50), pelvis=(40, -4, 16), spine_01=(20, 0, 8), spine_02=(18, 0, 8), spine_03=(10, 0, 0), head=(26, 0, 10), mains=VENTRE, thigh_l=(-50, 8, 0), calf_l=(116, 0, 0), foot_l=(30, 0, 0), thigh_r=(-30, -8, 0), calf_r=(114, 0, 0), foot_r=(30, 0, 0)))], None),
    'gauche': (2.6, [(0, GARDE), (.10, v(pelvis=(2, -10, -4), spine_02=(4, 0, -12), head=(0, 0, 16), t=(.04, 0, -.06))), (.28, v(t=(.22, .05, -.18), pelvis=(4, -14, 26), spine_01=(4, 0, 8), spine_02=(4, 0, 10), head=(10, 0, -20), upperarm_l=(20, -20, 46), lowerarm_l=(30, 0, 0), upperarm_r=(30, 20, -10), lowerarm_r=(40, 0, 0), thigh_l=(-30, 6, -14), calf_l=(66, 0, 0), thigh_r=(-10, -10, -10), calf_r=(40, 0, 0)))], None),
    'droite': (2.1, [(0, GARDE), (.10, v(pelvis=(2, -10, 4), spine_02=(4, 0, 12), head=(0, 0, -16), t=(-.04, 0, -.06))), (.28, v(t=(-.22, .05, -.18), pelvis=(4, -8, -26), spine_01=(4, 0, -8), spine_02=(4, 0, -10), head=(10, 0, 20), upperarm_r=(20, 20, -46), lowerarm_r=(30, 0, 0), upperarm_l=(30, -20, 10), lowerarm_l=(40, 0, 0), thigh_r=(-30, -6, 14), calf_r=(66, 0, 0), thigh_l=(-10, 10, 10), calf_l=(40, 0, 0)))], None),
    'tete1': (2.1, [(0, GARDE), (.07, v(head=(-46, 0, 8), neck_01=(-20, 0, 4), spine_03=(-14, 0, 0), t=(0, .02, -.05))), (.22, v(t=(.0, .22, -.16), pelvis=(-16, -14, 6), spine_01=(-8, 0, 4), spine_02=(-10, 0, 4), spine_03=(-12, 0, 0), neck_01=(-18, 0, 4), head=(-30, 0, 10), upperarm_l=(14, -10, 14), lowerarm_l=(30, 0, 0), upperarm_r=(10, 10, -14), lowerarm_r=(26, 0, 0), thigh_l=(-30, 6, 0), calf_l=(56, 0, 0), thigh_r=(-14, -10, 0), calf_r=(50, 0, 0)))], None),
    'tete2': (2.2, [(0, GARDE), (.07, v(head=(-30, 20, 22), neck_01=(-14, 0, 8), t=(0, .02, -.06))), (.34, v(t=(.04, .02, -.36), pelvis=(6, 0, 8), spine_01=(8, 0, 8), spine_02=(8, 0, 8), spine_03=(6, 0, 4), head=(20, 0, 24), upperarm_l=(8, 0, 8), lowerarm_l=(16, 0, 0), upperarm_r=(8, 0, -8), lowerarm_r=(16, 0, 0), thigh_l=(-54, 8, 0), calf_l=(108, 0, 0), foot_l=(10, 0, 0), thigh_r=(-46, -8, 0), calf_r=(108, 0, 0), foot_r=(10, 0, 0)))], None),
    'vol1': (2.4, [(0, GARDE), (.05, v(t=(0, .06, -.02), pelvis=(6, -10, 0), spine_02=(14, 0, 0), head=(16, 0, 0))), (.26, v(t=(.06, .62, .30), pelvis=(-30, -26, 14), spine_01=(16, 0, 0), spine_02=(16, 0, 0), head=(24, 0, 0), upperarm_l=(74, -10, 34), lowerarm_l=(24, 0, 0), upperarm_r=(66, 10, -40), lowerarm_r=(20, 0, 0), thigh_l=(-56, 12, 0), calf_l=(30, 0, 0), thigh_r=(-34, -14, 0), calf_r=(24, 0, 0)))], None),
    'vol2': (2.4, [(0, GARDE), (.05, v(t=(0, -.06, -.02), pelvis=(-4, -10, 0), spine_02=(-12, 0, 0), head=(-20, 0, 0))), (.26, v(t=(-.06, -.62, .30), pelvis=(38, 24, -12), spine_01=(-10, 0, 0), spine_02=(-10, 0, 0), head=(-20, 0, 0), upperarm_l=(20, -10, 60), lowerarm_l=(24, 0, 0), upperarm_r=(10, 10, -64), lowerarm_r=(20, 0, 0), thigh_l=(10, 12, 0), calf_l=(50, 0, 0), thigh_r=(-20, -14, 0), calf_r=(60, 0, 0)))], None),
    'genoux': (3.0, [(0, GARDE), (.14, v(t=(0, .05, -.10), pelvis=(-4, -8, 0), spine_02=(-6, 0, 0), head=(-10, 0, 0), mains=GORGE, upperarm_r=(20, 10, -10), lowerarm_r=(30, 0, 0))), (.48, v(t=(0, .02, -.46), pelvis=(2, 0, 0), spine_01=(4, 0, 0), spine_02=(4, 0, 0), spine_03=(4, 0, 0), head=(8, 0, 0), mains=GORGE, upperarm_r=(10, 0, -8), lowerarm_r=(20, 0, 0), thigh_l=(-30, 8, 0), calf_l=(108, 0, 0), foot_l=(30, 0, 0), thigh_r=(-22, -8, 0), calf_r=(108, 0, 0), foot_r=(30, 0, 0))), (1.05, v(t=(.02, -.0, -.50), pelvis=(4, 0, 3), spine_01=(8, 0, 3), spine_02=(8, 0, 3), spine_03=(6, 0, 0), head=(22, 0, 10), mains=GORGE, upperarm_r=(4, 0, -6), lowerarm_r=(12, 0, 0), thigh_l=(-32, 8, 0), calf_l=(116, 0, 0), foot_l=(34, 0, 0), thigh_r=(-24, -8, 0), calf_r=(116, 0, 0), foot_r=(34, 0, 0))), (1.36, v(t=(.03, -.14, -.52), pelvis=(26, 0, 6), spine_01=(10, 0, 3), spine_02=(10, 0, 3), spine_03=(8, 0, 0), head=(26, 0, 10), mains=GORGE, upperarm_r=(4, 0, -6), lowerarm_r=(12, 0, 0), thigh_l=(-22, 8, 0), calf_l=(116, 0, 0), foot_l=(34, 0, 0), thigh_r=(-14, -8, 0), calf_r=(116, 0, 0), foot_r=(34, 0, 0)))], None),
    'mur1': (2.3, [(0, GARDE), (.10, v(t=(0, .10, -.05), pelvis=(-6, -10, 0), spine_02=(-6, 0, 0), head=(10, 0, 0))), (.22, v(t=(0, .24, -.12), pelvis=(-6, 0, 0), spine_01=(2, 0, 0), spine_02=(2, 0, 0), head=(-10, 0, 0), upperarm_l=(24, -10, 24), lowerarm_l=(30, 0, 0), upperarm_r=(24, 10, -24), lowerarm_r=(30, 0, 0), thigh_l=(-40, 8, 0), calf_l=(40, 0, 0), thigh_r=(-34, -8, 0), calf_r=(34, 0, 0)))], ((0, .24 + .17 + .5, 1.5), (6, 1, 3))),
    'tas': (2.2, [(0, GARDE), (.08, v(head=(20, 0, -10), spine_03=(10, 0, 0), t=(0, 0, -.08))), (.36, v(t=(-.02, .06, -.44), pelvis=(-6, 10, -6), spine_01=(16, 0, -6), spine_02=(16, 0, -6), spine_03=(10, 0, 0), head=(30, 0, -14), upperarm_l=(10, 0, 8), lowerarm_l=(14, 0, 0), upperarm_r=(12, 0, -8), lowerarm_r=(20, 0, 0), thigh_l=(-80, 14, 0), calf_l=(116, 0, 0), foot_l=(-10, 0, 0), thigh_r=(-64, -16, 0), calf_r=(118, 0, 0), foot_r=(-10, 0, 0)))], None),
}


REG = {'vol1': dict(elan=1., sol=False), 'vol2': dict(elan=1., sol=False), 'arriere1': dict(elan=.8), 'gauche': dict(elan=.8), 'droite': dict(elan=.8), 'genoux': dict(elan=.7, libre=True), 'ventre': dict(libre='tout'), 'tas': dict(libre='tout')}


def note(D, R):
    """qualité de la pose finale : mains et tête au sol, corps calme"""
    P = R[-1]; z = pose_z(D, P); mains = max(P.P[IX['hand_l']][2], P.P[IX['hand_r']][2]); coudes = max(P.P[IX['lowerarm_l']][2], P.P[IX['lowerarm_r']][2]); bouge = max(np.linalg.norm(R[-1].P - R[-8].P, axis=1))
    return dict(mains=round(float(mains), 2), coudes=round(float(coudes), 2), tete=round(float(P.P[IX['head']][2]), 2), bas=round(float(z.min()), 3), bouge=round(float(bouge), 3), sec=round(secousse(R), 2), leve=round(remonte(R), 2), pieds=round(float(max(max(P.P[IX['foot_l']][2], P.P[IX['foot_r']][2]) for P in R[int(len(R) * .28):])), 2), long=round(float(np.linalg.norm(P.P[IX['head']] - (P.P[IX['foot_l']] + P.P[IX['foot_r']]) / 2)), 2), dx=[round(float(x), 2) for x in P.P[1]])


def secousse(R):
    """plus grande rotation d'un os en 1/30 s (radians) : un membre qui « claque » se voit tout de suite"""
    S = R[::F // FO]; return max(float(np.arccos(np.clip((np.trace(a.R[PAR[i]].T @ a.R[i] @ (b.R[PAR[i]].T @ b.R[i]).T) - 1) / 2, -1, 1))) for a, b in zip(S[:-1], S[1:]) for i in range(1, len(BONES)))


def remonte(R):
    """le buste ne doit jamais se redresser après être descendu"""
    z = np.array([P.P[IX['spine_03']][2] for P in R]); k = int(z.argmax()); z = z[k:]; return float((z - np.minimum.accumulate(z)).max())


def lance(nom, essais=1):
    dur, keys, mur = SCENES[nom]; D = Poupee(); best = None
    for g in range(int(os.environ.get('G0', 0)), int(os.environ.get('G0', 0)) + essais):
        K = keys
        if g:
            r = np.random.default_rng(g); t, d = keys[-1]; d = {k: tuple(np.array(x) + r.normal(0, .02 if k == 't' else 6, 3)) if k not in ('yaw', 'mains') else x for k, x in d.items()}; K = keys[:-1] + [(t, d)]
        R = D.simule(K, dur, mur, graine=g, **REG.get(nom, {})); q = note(D, R); s_ = max(q['mains'], q['coudes']) * 2 + q['bouge'] * 6 + (0 if mur else q['tete']) + max(0, q['sec'] - .9) * 1.5 + max(0, q['leve'] - .12) * 6 + (0 if nom[:3] == 'vol' or mur else max(0, q['pieds'] - .45) * 4 + max(0, 1.05 - q['long']) * 5); print(nom, g, round(s_, 2), q, flush=True)
        if best is None or s_ < best[0]: best = (s_, R)
    R = best[1]
    # sortie à 30 images/s, posée au sol
    S = R[::F // FO]; Q = np.zeros((len(S), len(BONES) - 1, 4)); H = np.zeros((len(S), 3))
    zs = np.array([pose_z(D, P).min() for P in S]); 
    for f, P in enumerate(S):
        for i in range(1, len(BONES)): Q[f, i - 1] = quat(P.R[PAR[i]].T @ P.R[i])
        H[f] = P.P[1]
    for f in range(1, len(S)):
        k = (Q[f] * Q[f - 1]).sum(1) < 0; Q[f][k] *= -1
    for _ in range(2):
        q = np.pad(Q, ((1, 1), (0, 0), (0, 0)), 'edge'); q = q[:-2] * .25 + q[1:-1] * .5 + q[2:] * .25; q[0] = Q[0]; Q = q / np.linalg.norm(q, axis=2, keepdims=True)
    dz = np.maximum(0, -zs); fin = -zs[-1]; u = ss((np.arange(len(S)) / len(S) - .6) / .3); H[:, 2] += np.maximum(dz, u * fin)
    pts = np.array([S[-1].P[IX[b]] for b in ('head', 'spine_03', 'foot_l', 'foot_r', 'hand_l', 'hand_r')]); np.savez(os.path.join(SCR, 'mort_' + nom + '.npz'), Q=Q, H=H, pts=pts); return D, S, H


def apercu(nom, D, S, H):
    from export_char import to_mesh, skin_np
    from hard import smart
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)
    bpy.context.scene.frame_set(1); studio(); m = smart('peau', 0x9aa4b4, rough=.6); fr = [0, 6, 14, 22, 27, 32, 40, len(S) - 1]
    for i, f in enumerate(fr):
        P = S[f]; X = np.array([i * 1.5 - 4.5, -P.P[1][1] * .5, H[f][2] - P.P[1][2]]); V = skin_np(D.P, D.W, _fige(P), D.g) + X; mesh_obj('p%d' % i, V.tolist(), D.T.tolist(), [m])
    for l in bpy.data.lights: l.energy *= 3
    mesh_obj('sol', [(-9, -6, 0), (9, -6, 0), (9, 6, 0), (-9, 6, 0)], [(0, 1, 2, 3)], [smart('s', 0x3a3d42, rough=.8)])
    shot(SCR + f'/mort_{nom}.png', (-1, -9.5, 3.6), (0, .1, .55), lens=30, res=(1500, 480), samples=6)


class _fige:
    def __init__(s, P): s.R, s.P = P.R, P.P
    def fk(s): return s


def PT(d, D):
    if 'pts' in d: return d['pts']
    P = D.g.pose(); P.t = d['H'][-1] - D.g.p0[1]        # cinématique directe de la dernière image
    for i in range(1, len(BONES)): P.loc(BONES[i], unq(d['Q'][-1][i - 1]))
    P.fk(); return np.array([P.P[IX[b]] for b in ('head', 'spine_03', 'foot_l', 'foot_r', 'hand_l', 'hand_r')])


def assemble():
    J = dict(fps=FO, os=BONES[1:], clips={}); b = bytearray(); D = Poupee(); J['h'] = round(float(D.hip), 4)
    for nom in SCENES:
        d = np.load(os.path.join(SCR, 'mort_' + nom + '.npz')); Q, H = d['Q'], d['H'].copy()
        if not nom.startswith('vol'):                          # le corps reste collé au sol pendant toute la chute
            z = []
            for q0, h in zip(Q, H):
                P = D.g.pose(); P.t = h - D.g.p0[1]; [P.loc(BONES[i], unq(q0[i - 1])) for i in range(1, len(BONES))]; P.fk(); z.append(max(0, pose_z(D, P).min() - .008))
            z = np.array(z); [z.__setitem__(slice(1, -1), (z[:-2] + z[1:-1] * 2 + z[2:]) / 4) for _ in range(2)]; H[:, 2] -= z
        C = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0.]])
        q = np.stack([-Q[..., 0], Q[..., 2], Q[..., 1], Q[..., 3]], -1); p = H @ C.T
        J['clips'][nom] = dict(n=len(Q), o=len(b), fin=[round(float(x), 2) for x in p[-1]], pts=[[round(float(a[0]), 2), round(float(a[2]), 2)] for a in PT(d, D) @ C.T]); b += np.round(q * 32767).astype('<i2').tobytes() + np.round(p * 4096).astype('<i2').tobytes()
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); z = gzip.compress(struct.pack('<I', len(j)) + j + bytes(b), 9, mtime=0); open(OUT + '/morts.bin', 'wb').write(z); print('morts.bin', len(z) // 1024, 'ko')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'assemble': assemble()
    else:
        n = int(a.pop(0)) if a and a[0].isdigit() else 1
        for nom in a or SCENES: apercu(nom, *lance(nom, n))
