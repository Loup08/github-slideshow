"""Atelier Blender de BAGARRE GÉNÉRALE : modelage procédural, squelette, pose IK, AO, rendu, export.
Repère Blender : Z en haut, le personnage regarde vers -Y, sa gauche est +X.
Tous les os ont une orientation de repos identité : une rotation de pose est directement un quaternion monde/local."""
import math, json, gzip, struct, os
import numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from scipy.interpolate import PchipInterpolator

Q = 1.0            # facteur de détail (1 = jeu, 2 = illustrations)
def q(n, lo=3): return max(lo, int(round(n * Q)))
sin, cos, pi = math.sin, math.cos, math.pi
def rad(a): return a * pi / 180
def v3(*a): return np.array(a, float)
def nrm(a):
    a = np.asarray(a, float); l = np.linalg.norm(a); return a / l if l > 1e-9 else a
def R(ax, deg):
    a = rad(deg); c, s = cos(a), sin(a)
    if ax == 'x': return np.array([[1,0,0],[0,c,-s],[0,s,c]])
    if ax == 'y': return np.array([[c,0,s],[0,1,0],[-s,0,c]])
    return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def E3(e): return R('z', e[2]) @ R('y', e[1]) @ R('x', e[0])
def Raxis(axis, deg):
    x, y, z = nrm(axis); a = rad(deg); c, s = cos(a), sin(a); C = 1 - c
    return np.array([[c+x*x*C, x*y*C-z*s, x*z*C+y*s],[y*x*C+z*s, c+y*y*C, y*z*C-x*s],[z*x*C-y*s, z*y*C+x*s, c+z*z*C]])
def Rbetween(a, b):
    a, b = nrm(a), nrm(b); d = float(a @ b)
    if d > .999999: return np.eye(3)
    ax = np.cross(a, b)
    if np.linalg.norm(ax) < 1e-6: ax = np.cross(a, [1,0,0] if abs(a[0]) < .9 else [0,1,0])
    return Raxis(ax, math.degrees(math.acos(max(-1, min(1, d)))))
def m2q(m):
    t = np.trace(m)
    if t > 0:
        s = math.sqrt(t+1)*2; return np.array([s/4,(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s])
    i = int(np.argmax(np.diag(m))); j, k = (i+1)%3, (i+2)%3
    s = math.sqrt(max(1e-12, 1+m[i,i]-m[j,j]-m[k,k]))*2; o = np.zeros(4)
    o[0] = (m[k,j]-m[j,k])/s; o[1+i] = s/4; o[1+j] = (m[j,i]+m[i,j])/s; o[1+k] = (m[k,i]+m[i,k])/s
    return o
def lin(h):
    if not isinstance(h, str): return np.array(h, float)
    h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16)/255 for i in (0,2,4)])
    return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
def mix(a, b, t): return lin(a)*(1-t) + lin(b)*t
def spl(pts, n):
    """courbe lisse passant par les points"""
    p = np.array(pts, float)
    if len(p) < 3: return np.array([p[0]+(p[-1]-p[0])*i/(n-1) for i in range(n)])
    d = np.r_[0, np.cumsum(np.maximum(1e-6, np.linalg.norm(np.diff(p, axis=0), axis=1)))]
    from scipy.interpolate import CubicSpline
    return CubicSpline(d, p)(np.linspace(0, d[-1], n))

# ------------------------------------------------------------------ géométrie
class G:
    def __init__(s, V, F): s.V = np.asarray(V, float).reshape(-1, 3); s.F = [tuple(int(i) for i in f) for f in F]
    def at(s, x=0, y=0, z=0):
        if hasattr(x, '__len__'): x, y, z = x
        return G(s.V + [x, y, z], s.F)
    def rot(s, ax, d): return G(s.V @ R(ax, d).T, s.F)
    def m(s, M): return G(s.V @ np.asarray(M).T, s.F)
    def sc(s, x, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z
        F = s.F if x*y*z > 0 else [f[::-1] for f in s.F]
        return G(s.V * [x, y, z], F)
    def mx(s): return s.sc(-1, 1, 1)
    def fn(s, f): return G(np.array([f(*p) for p in s.V]), s.F)
    def __add__(s, o): n = len(s.V); return G(np.vstack([s.V, o.V]), s.F + [tuple(i+n for i in f) for f in o.F])
def join(gs):
    r = gs[0]
    for g in gs[1:]: r = r + g
    return r
def grid(rings, closed_ends=True, wrap=True):
    """relie des anneaux de même taille"""
    n = len(rings[0]); V = np.vstack(rings); F = []
    for i in range(len(rings)-1):
        for j in range(n if wrap else n-1):
            k = (j+1) % n; F.append((i*n+j, i*n+k, (i+1)*n+k, (i+1)*n+j))
    if closed_ends:
        F.append(tuple(range(n))[::-1]); F.append(tuple((len(rings)-1)*n+j for j in range(n)))
    return G(V, F)
def sph(rx=1, ry=None, rz=None, seg=14, ring=9, a0=0, a1=180):
    """ellipsoïde ; a0..a1 = portion d'angle polaire depuis +Z"""
    ry = rx if ry is None else ry; rz = rx if rz is None else rz
    seg, ring = q(seg, 5), q(ring, 3); V, F = [], []; full0, full1 = a0 <= 0, a1 >= 180
    if full0: V.append((0,0,rz))
    st = len(V); rows = []
    for i in range(1 if full0 else 0, ring if full1 else ring+1):
        t = rad(a0 + (a1-a0)*i/ring); rows.append(len(V))
        for j in range(seg):
            p = 2*pi*j/seg; V.append((rx*sin(t)*cos(p), ry*sin(t)*sin(p), rz*cos(t)))
    for a, b in zip(rows, rows[1:]):
        for j in range(seg): k = (j+1)%seg; F.append((a+j, b+j, b+k, a+k))
    if full0:
        for j in range(seg): F.append((0, rows[0]+j, rows[0]+(j+1)%seg))
    if full1:
        V.append((0,0,-rz)); e = len(V)-1
        for j in range(seg): F.append((e, rows[-1]+(j+1)%seg, rows[-1]+j))
    return G(V, F)
def tube(pts, rad_, seg=8, n=None, cap='round', flat=1.0, up=None):
    """tube le long d'une courbe ; rad_ = rayon ou liste de rayons"""
    P = np.array(pts, float)
    if n: P = spl(P, q(n, 3))
    m = len(P); r = np.interp(np.linspace(0,1,m), np.linspace(0,1,len(rad_)), rad_) if hasattr(rad_, '__len__') else np.full(m, float(rad_))
    seg = q(seg, 4); T = np.gradient(P, axis=0); T = np.array([nrm(t) for t in T])
    u = nrm(np.cross(T[0], up)) if up is not None else nrm(np.cross(T[0], [0,0,1] if abs(T[0][2]) < .9 else [0,1,0]))
    rings = []
    def ring(c, u, w, r): return [c + r*(cos(2*pi*j/seg)*u + flat*sin(2*pi*j/seg)*w) for j in range(seg)]
    if cap == 'round':
        w = np.cross(T[0], u)
        for a in (15, 50): rings.append(ring(P[0]-T[0]*r[0]*cos(rad(a))*.95, u, w, r[0]*sin(rad(a))))
    for i in range(m):
        u = nrm(u - T[i]*(u@T[i])); w = np.cross(T[i], u); rings.append(ring(P[i], u, w, r[i]))
    if cap == 'round':
        for a in (50, 15): rings.append(ring(P[-1]+T[-1]*r[-1]*cos(rad(a))*.95, u, w, r[-1]*sin(rad(a))))
    return grid(rings, cap != 'open')
def loft(secs, seg=18, sub=3, pw=2.0, cap=True):
    """empilement de sections (z, rx, ry, cx=0, cy=0) lissé ; pw>2 = plus carré"""
    S = np.array([list(s)+[0]*(5-len(s)) for s in secs], float); n = q((len(S)-1)*sub, 2)+1
    t = np.linspace(0, 1, len(S)); T = np.linspace(0, 1, n); S = np.array([PchipInterpolator(t, S[:,k])(T) for k in range(5)]).T
    seg = q(seg, 6); rings = []
    for z, rx, ry, cx, cy in S:
        r = []
        for j in range(seg):
            a = 2*pi*j/seg; c, s = cos(a), sin(a)
            r.append((cx+rx*math.copysign(abs(c)**(2/pw), c), cy+ry*math.copysign(abs(s)**(2/pw), s), z))
        rings.append(np.array(r))
    return grid(rings, cap)
def lathe(prof, seg=18, sm=0):
    p = np.array(prof, float)
    if sm: p = spl(p, q(sm))
    seg = q(seg, 6); return grid([np.array([(max(r,1e-4)*cos(2*pi*j/seg), max(r,1e-4)*sin(2*pi*j/seg), z) for j in range(seg)]) for r, z in p])
def _bev(bm, w, seg):
    if w > 0: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=w, segments=q(seg, 1), profile=.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update()
    g = G([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free(); return g
def box(w, d, h, b=.02, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = (v.co.x*w, v.co.y*d, v.co.z*h)
    return _bev(bm, min(b, .49*min(w, d, h)), seg)
def extr(poly, th, b=.01, seg=1):
    """polygone (x,z) épaissi selon Y"""
    bm = bmesh.new(); a = [bm.verts.new((x, -th/2, z)) for x, z in poly]; c = [bm.verts.new((x, th/2, z)) for x, z in poly]; n = len(poly)
    f1, f2 = bm.faces.new(a), bm.faces.new(c[::-1])
    for i in range(n): bm.faces.new((a[(i+1)%n], a[i], c[i], c[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ed = [e for e in bm.edges if (e.verts[0].co.y - e.verts[1].co.y) == 0]
    if b > 0: bmesh.ops.bevel(bm, geom=ed, offset=b, segments=q(seg, 1), profile=.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return _bev(bm, 0, 1)
def torus(r, r2, seg=18, s2=7, a0=0, a1=360):
    """anneau dans le plan XY"""
    full = abs(a1-a0) >= 359.9; n = q(seg, 6)
    P = [(r*cos(rad(a0+(a1-a0)*i/n)), r*sin(rad(a0+(a1-a0)*i/n)), 0) for i in range(n+(0 if full else 1))]
    if not full: return tube(P, r2, s2)
    s2 = q(s2, 4); rings = [np.array([((r+r2*cos(2*pi*j/s2))*x/r, (r+r2*cos(2*pi*j/s2))*y/r, r2*sin(2*pi*j/s2)) for j in range(s2)]) for x, y, _ in P]
    V = np.vstack(rings); F = [(i*s2+j, ((i+1)%n)*s2+j, ((i+1)%n)*s2+(j+1)%s2, i*s2+(j+1)%s2) for i in range(n) for j in range(s2)]
    return G(V, F)
def cyl(r, h, b=.01, seg=16, r2=None):
    r2 = r if r2 is None else r2; b = min(b, h*.45, r*.9)
    return lathe([(r*.01,-h/2),(r-b,-h/2),(r,-h/2+b),(r2,h/2-b),(r2-b,h/2),(r2*.01,h/2)], seg)
def cone(r, h, seg=14): return cyl(r, h, .004, seg, r2=max(.006, r*.04))
def star(r1, r2, n=5): return [((r1 if i%2==0 else r2)*sin(pi*i/n), (r1 if i%2==0 else r2)*cos(pi*i/n)) for i in range(2*n)]
def circ(r, n=12, rz=None): return [(r*sin(2*pi*i/n), (rz or r)*cos(2*pi*i/n)) for i in range(n)]

# ------------------------------------------------------------------ personnage
NOTES = {}   # traits relevés au premier passage (position des yeux et du nez)
A0 = 38   # écart des bras au repos (degrés)
class Char:
    def __init__(s, name):
        s.name = name; s.parts = []; s.bones = {}; s.order = []; s.jig = {}; s.clips = {}; s.meta = {}; s.d = {}; s.notes = []; s.rep = None; s.skin = None; s.k = None
        s.bone('root', None, (0,0,0))
    def bone(s, n, parent, pos): s.bones[n] = (parent, v3(*pos)); s.order.append(n); return n
    def jiggle(s, n, parent, pos, tip, k=90, damp=7, lim=35):
        """os à inertie : la pointe suit avec retard et rebondit"""
        s.bone(n, parent, pos); s.jig[n] = (v3(*tip), k, damp, lim); return n
    def add(s, g, col, bone='root', rough=.75, metal=0, emit=0, team=False, grad=.12, noise=.02, col2=None, colf=None, sans=False):
        """bone: nom, ou fonction (p)->[(os,poids),...] ; sans=True : pas de trait d'encre autour (c'est déjà un trait)"""
        if sans: g.sans = True
        n = len(g.V); C = np.tile(lin(col), (n, 1))
        if colf: C = np.array([lin(colf(*p)) for p in g.V])
        if team: C = np.tile((C.mean(1)*.35+.33)[:,None], (1,3))
        z = g.V[:,2]; h = (z-z.min())/max(1e-6, z.max()-z.min())
        if col2: C = C*h[:,None] + lin(col2)*(1-h[:,None])
        C = C*(1-grad+grad*h)[:,None]; rng = np.random.default_rng(len(s.parts)+7); C = C*(1+rng.normal(0, noise, n))[:,None]
        W = [[(bone, 1.)] if isinstance(bone, str) else [(b, w) for b, w in bone(p) if w > .004] for p in g.V]
        g.wf = bone; s.parts.append((g, np.clip(C, 0, 1), (rough, .5+emit/2 if emit else metal/2), W, team)); return g
    # -- surfaces
    def bvh(s, idx=-1): g = s.parts[idx][0] if isinstance(idx, int) else idx; return BVHTree.FromPolygons([tuple(p) for p in g.V], g.F)
    def decal(s, g, poly, x, z, col, bone, off=.012, rings=5, side=-1, **k):
        """motif plaqué sur la surface d'une pièce (projeté de face ; side=1 : de dos)"""
        b = s.bvh(g); P = np.array(poly, float); rings = q(rings, 2)
        if len(P) < 9:   # longs bords : points ajoutés pour épouser la rondeur
            P = np.array([P[i]+(P[(i+1)%len(P)]-P[i])*t for i in range(len(P)) for t in np.linspace(0, 1, max(1, int(np.linalg.norm(P[(i+1)%len(P)]-P[i])/.05))+1)[:-1]])
        if bone in ('chest', 'hips') and callable(getattr(g, 'wf', None)): bone = g.wf   # le motif se plie comme le tissu qu'il recouvre
        V = []; n = len(P); ok = True
        def hit(px, pz, o):
            h = b.ray_cast(Vector((px, 5*side, pz)), Vector((0, -side, 0)))
            if h[0] is None: h = b.find_nearest(Vector((px, side*.3, pz)))
            return np.array(h[0]) + np.array(h[1])*o
        c = P.mean(0); V.append(hit(x+c[0], z+c[1], off))
        for i in range(1, rings+1):
            for p in P: r = c+(p-c)*i/rings; V.append(hit(x+r[0], z+r[1], off))
        for p in P: r = c+(p-c)*1.03; V.append(hit(x+r[0], z+r[1], -off))
        F = [(0, 1+j, 1+(j+1)%n) for j in range(n)] + [(1+i*n+j, 1+(i+1)*n+j, 1+(i+1)*n+(j+1)%n, 1+i*n+(j+1)%n) for i in range(rings) for j in range(n)]
        V = np.array(V); f = F[0]; nn = np.cross(V[f[1]]-V[f[0]], V[f[2]]-V[f[0]])
        if nn[1]*side < 0: F = [t[::-1] for t in F]
        return s.add(G(V, F), col, bone, grad=0, **k)

    # -- humanoïde
    def human(s, hip=.55, sh=1.02, shw=.27, neck=1.12, arm=(.25,.24), hipw=.13, foot=.09):
        """squelette bipède ; renvoie les repères"""
        d = s.d = dict(hip=hip, sh=sh, shw=shw, neck=neck, arm=arm, hipw=hipw, foot=foot, L=(hip-foot)/2)
        s.bone('hips','root',(0,0,hip)); s.bone('chest','hips',(0,0,hip+(sh-hip)*.35)); s.bone('head','chest',(0,0,neck))
        for S, sg in (('L',1),('R',-1)):
            dr = v3(sg*sin(rad(A0)), 0, -cos(rad(A0))); p = v3(sg*shw, 0, sh)
            s.bone('arm'+S,'chest',p); s.bone('fore'+S,'arm'+S,p+dr*arm[0]); s.bone('hand'+S,'fore'+S,p+dr*(arm[0]+arm[1]))
            s.bone('leg'+S,'hips',(sg*hipw,0,hip)); s.bone('shin'+S,'leg'+S,(sg*hipw,0,hip-d['L'])); s.bone('foot'+S,'shin'+S,(sg*hipw,0,foot))
        return d
    def P(s, n): return s.bones[n][1]
    def limb(s, S, kind, r, col, n=11, seg=10, t0=0, t1=1, plis=True, **k):
        """manche / jambe : r = rayons le long du membre, poids doux au coude ou au genou"""
        a, b, c = [s.P(x+S) for x in (('arm','fore','hand') if kind == 'arm' else ('leg','shin','foot'))]
        l1, l2 = np.linalg.norm(b-a), np.linalg.norm(c-b); L = l1+l2; ts = np.linspace(t0, t1, q(n)); pts = [a+(c-a)*t for t in ts]
        n1, n2 = ('arm'+S,'fore'+S) if kind == 'arm' else ('leg'+S,'shin'+S); wd = .30*min(l1, l2)*1.6; dr = nrm(c-a)
        def w(p):
            x = ((p-a)@dr - l1)/wd; f = min(1, max(0, .5+x*.5)); f = f*f*(3-2*f); return [(n1,1-f),(n2,f)]
        g = s.add(tube(pts, r, seg), col, w, **k)
        if plis and not k.get('team') and k.get('metal', 0) < .3 and not (isinstance(col, str) and col == s.meta.get('skin')) and t1 > .8: s.plis(a, dr, l1, L, r, w, col, kind, S)
        return g
    def plis(s, a, dr, l1, L, r, w, col, kind, S):
        """plis de tissu tracés au pinceau au coude ou au genou, et près du poignet ou de la cheville"""
        rng = np.random.default_rng(len(s.parts)); u = nrm(np.cross(dr, [0, 1, 0])); v = np.cross(dr, u); r = r if hasattr(r, '__len__') else (r, r); R_ = lambda t: float(np.interp(t, np.linspace(0, 1, len(r)), r)); av = -1 if kind == 'arm' else 1
        enc = mix(col, '#120c14', .62) if lin(col).mean() > .05 else mix(col, '#ffffff', .22)
        for t, da, l in ((.44, -30, 95), (.52, 10, 110), (.60, 50, 80), (.90, -60, 100)):
            t += rng.uniform(-.02, .02); a0 = (90 if av > 0 else -90)+da+rng.uniform(-15, 15); P = []
            for i in range(7): f = i/6; an = rad(a0+(f-.5)*l); tt = t+.045*(f-.5)*(1 if da > 0 else -1)+.03*sin(pi*f)*(1 if t < .5 else -1); P.append(a+dr*L*tt+(u*cos(an)+v*sin(an))*R_(tt)*1.0)
            e = R_(t)*.075; s.add(tube(P, [e*.2, e, e*.8, e*.1], 4), enc, w, .95, grad=0, noise=0, sans=True)
    def hframe(s, S):
        """(M, p) : repère canonique de la main (doigts -Z, pouce -Y, paume vers le corps) -> repos"""
        sg = 1 if S == 'L' else -1; return R('y', -sg*A0), s.P('hand'+S), sg
    def hand(s, S, col, size=1., grip=.03, open_=False, cuff=None, glove=None, spread=1, **k):
        """main fermée exactement autour d'un manche de rayon grip, ou main ouverte"""
        M, p, sg = s.hframe(S); z = size; col = glove or col; b = 'hand'+S; rf = .026*z; parts = []
        def put(g, c=col, **kk): s.add((g if sg > 0 else g.mx()).m(M).at(p), c, b, **{**k, **kk}).main = True
        gx, gz = s.gc(grip, z)
        if open_:
            parts.append(sph(.048*z, .068*z, .07*z, 10, 7).at(0, 0, -.055*z))
            for i, y in enumerate((-.048, 0, .048)):
                l = (.085, .095, .08)[i]*z; y *= z
                parts.append(tube([(0,y,-.09*z),(-.006*z,y*1.25*spread,-.09*z-l*.5),(-.024*z,y*1.4*spread,-.09*z-l)], [rf*1.12, rf*1.1, rf*.95], 7, 5))
            parts.append(tube([(-.008*z,-.045*z,-.035*z),(-.022*z,-.088*z,-.062*z),(-.03*z,-.1*z,-.1*z)], [rf*1.25, rf*1.15, rf], 7, 5))
        else:
            parts.append(box(.062*z, .15*z, .11*z, .03*z, 3).at(gx+grip+.030*z, 0, gz+.018*z))
            rr = grip+rf*.92
            for y in (-.05, 0, .05):
                parts.append(tube([(gx+rr*cos(rad(a)), y*z, gz+rr*sin(rad(a))) for a in np.linspace(-5, -205, q(8))], [rf*1.1, rf*1.08, rf*.98], 7))
            parts.append(tube([(gx+(rr+.004*z)*cos(rad(a)), (-.058-.03*i/6)*z, gz+(rr+.004*z)*sin(rad(a))) for i, a in enumerate(np.linspace(35, 175, 7))], [rf*1.25, rf*1.2, rf*1.02], 7))
        put(join(parts))
        if cuff: put(tube([(0,0,.05*z),(0,0,.0),(0,0,-.022*z)], [.062*z,.07*z,.066*z], 10), cuff)
    def gc(s, grip, z=1.): return -.02*z-grip*.5, -.06*z-grip*.6
    def held(s, S, grip=.03, size=1.):
        """transforme un objet (manche le long de +Z, pointe en haut, avant = -X local) vers le poing au repos"""
        M, p, sg = s.hframe(S); gx, gz = s.gc(grip, size); B = R('x', 90)
        # +Z local -> -Y canonique (côté pouce), -Y local -> -Z canonique (doigts)
        def f(g): h = g.m(B).at(gx, 0, gz); return (h if sg > 0 else h.mx()).m(M).at(p)
        def pt(v): o = B@np.asarray(v, float)+[gx, 0, gz]; o[0] *= sg; return M@o+p
        f.pt = pt; return f
    def trace(s, pts, r, col, bone='head', off=0., n=9, seg=5, g=None, side=-1, **k):
        """coup de pinceau posé sur une surface : pts = [(x,z)], r = rayons ; à moitié enfoncé, il suit la forme"""
        b = s.bvh(g or s.skin); P = spl([(x, 0, z) for x, z in pts], q(n)) if len(pts) > 2 else np.linspace((pts[0][0],0,pts[0][1]), (pts[1][0],0,pts[1][1]), q(n)); V = []
        for x, _, z in P:
            h = b.ray_cast(Vector((x, 5*side, z)), Vector((0, -side, 0)))
            if h[0] is None: h = b.find_nearest(Vector((x, side*.3, z)))
            V.append(np.array(h[0])+np.array(h[1])*off)
        return s.add(tube(V, r, seg), col, bone, k.pop('rough', .95), grad=0, noise=0, sans=True, **k)
    def eyes(s, x, y, z, r=.085, iris='#5a3a1c', lid='#e8b48c', open_=38, look=(0,0), pr=1., white='#efe7d8', bone='head', squash=1.):
        """yeux en amande : un globe enfoncé dans l'orbite, vu entre deux paupières qui se rejoignent aux coins"""
        s.notes[-1].setdefault('oeil', (x, z, r)) if s.notes else None
        rep = s.rep if s.rep and s.rep['bone'] == bone else None; inc = 0; brillant = white not in ('#efe7d8', '#fbfaf5')
        if rep:
            t = rep['t']; r = min(max(r*.86, .215*rep['w']), .262*rep['w'])*t['y']; z = rep['ez']; x = rep['ex']; inc = t['i']; up, lo = (9+.44*open_)*t['o'], 15*t['o']
        else: r = r*.92; up, lo = 10+.62*open_, 24
        lb = s.bone('lids', bone, (0, y, z)); fm = 66.; bv = s.bvh(s.skin) if rep else None
        def dirc(f, t): return np.array([sin(rad(f)), -cos(rad(f))*cos(rad(t)), cos(rad(f))*sin(rad(t))])
        for sg in (1, -1):
            c = v3(sg*x, y, z)
            if rep:
                h = bv.ray_cast(Vector((c[0], -5, z)), Vector((0, 1, 0))); c[1] = h[0].y+r*.60
            M = R('y', -sg*inc*57); fin = lambda g: g.m(M).at(c); lat = 0 if rep else sg*0
            o = lambda g, a=0, b=0: g.rot('x', 90+a).rot('z', b).at(c)
            s.add(sph(r, seg=14, ring=9).at(c), white, bone, .3, emit=.3, grad=.05, noise=0, sans=True)
            s.add(o(sph(r*1.02, seg=12, ring=3, a1=33*pr), look[1]-2, look[0]-sg*4), iris if brillant else mix(iris, '#1a1010', .30), bone, .3, grad=.3, noise=0, sans=True)
            s.add(o(sph(r*1.036, seg=10, ring=2, a1=18*pr), look[1]-2, look[0]-sg*4), '#0b0a10', bone, .2, grad=0, noise=0, sans=True)
            s.add(o(sph(r*1.052, seg=6, ring=2, a1=7), look[1]-14, look[0]-sg*4+12), '#ffffff', bone, .1, emit=.6, grad=0, noise=0, sans=True)
            fo = lambda f: max(0., 1-(abs(f)/fm)**2.2)**.8
            def paup(rr, sens, e, m=q(11), k=q(4)):
                rows = [np.array([dirc(f, sens*(e*fo(f)+(104-e*fo(f))*v))*rr for f in np.linspace(-84, 84, m)]) for v in np.linspace(0, 1, k)]
                g = grid(rows, False, False); g.F = [x_[::-1] for x_ in g.F] if sens > 0 else g.F; return g
            s.add(fin(paup(r*1.10, 1, up)), lid, lb, .8, grad=0, noise=0, sans=True); s.add(fin(paup(r*1.065, -1, lo)), lid, bone, .8, grad=0, noise=0, sans=True)
            cils = [dirc(sg*f, up*fo(f))*r*1.115 for f in np.linspace(-56, 70, 10)]; s.add(fin(G(*(lambda g: (g.V, g.F))(tube(cils, [r*.03, r*.085, r*.115, r*.12, r*.03], 5)))), '#1a1013', lb, .95, grad=0, noise=0, sans=True)
            bas = [dirc(sg*f, -lo*fo(f))*r*1.075 for f in np.linspace(-30, 58, 8)]; s.add(fin(tube(bas, [r*.015, r*.04, r*.045, r*.015], 4)), mix(lid, '#2a1014', .62), bone, .95, grad=0, noise=0, sans=True)
        s.meta['lid'] = up+lo+3
        if rep:   # cerne et pli de paupière, plus marqués avec l'âge
            t = rep['t']; sk = s.meta.get('skin', lid)
            for sg in (1, -1):
                if t['a'] > .35: s.trace([(sg*(x-r*.7), z-r*.86), (sg*x, z-r*1.12), (sg*(x+r*.8), z-r*.72)], [.001, .0045*t['a']+.001, .001], mix(sk, '#4a1c20', .55), bone)
                if t['a'] > .6:
                    for q_ in (.35, -.25): s.trace([(sg*(x+r*1.25), z+r*q_*.6), (sg*(x+r*1.8), z+r*q_*1.5)], [.004, .001], mix(sk, '#4a1c20', .5), bone, n=4)
    def head(s, w, d, h, z, col, jaw=.86, bone='head', y=0, pw=2.25, chin=0):
        k = len(s.notes); s.notes.append(dict(w=w)); s.d['headz'] = z
        if NOTES.get(s.name) is None:   # premier passage : on relève seulement où sont les yeux et le nez
            g = sph(1,1,1,16,10).fn(lambda x, Y, Z: (w*x, d*Y+y, h*Z+z)); s.skin = g; return s.add(g, col, bone, .62)
        import visage; n = NOTES[s.name][k] if k < len(NOTES[s.name]) else {}
        nom = s.name if k == 0 else s.name+str(k); V, F, rep = visage.sculpte(w, d, h, z, y, jaw, chin, nom, n.get('oeil'), n.get('nez'), tris=2100 if w > .16 else 1100)
        rep['bone'] = bone; s.rep = rep; g = s.skin = G(V, F); t = rep['t']; sk = lin(col); rouge = mix(col, '#c23a2c', .5); creux = mix(col, '#4a2430', .5); ras = mix(col, '#3c4450', .5); cl = sk.max() < .16
        def teint(px, py, pz):
            f = max(0, min(1, (y-py)/d)); c = sk.copy(); g_ = lambda cx, cz, r_: math.exp(-(((abs(px) if cx > 0 else px)-cx)**2+(pz-cz)**2)/(r_*r_))
            if f > .3:
                nz_ = g_(rep['dv'], rep['zt'], rep['nr']*1.25)*max(0, min(1, (rep['yt']+rep['nr']*1.7-py)/(rep['nr']*1.7))); c += (rouge-c)*(.30*nz_+.22*g_(w*.60, z-.22*h, w*.27)); c += (creux-c)*(.30*g_(rep['ex'], rep['ez'], w*.23)); c += (mix(col, '#a03a36', .55)-c)*.42*math.exp(-((px/(rep['bw']*.85))**4+((pz-rep['bz']+.012)/.022)**2))
            if t.get('ras'): c += (ras-c)*t['ras']*max(0, min(1, (rep['zt']-pz)/(h*.35)))*max(0, min(1, (y+.25*d-py)/(d*.4)))*(1-.75*math.exp(-((px/rep['bw'])**4+((pz-rep['bz'])/.03)**2)))
            return c
        s.add(g, col, bone, .8, colf=teint, grad=.06, noise=.012)
        if bone == 'head' and s.d.get('neck'):
            n0 = s.d['neck']; W0 = lambda p: (lambda f: [('chest', 1-f), ('head', f)])(min(1, max(0, (p[2]-n0+.02)/.10))); s.add(tube([(0, 0, n0-.13), (0, .012, n0), (0, y+.02*1, z-.30*h)], [w*.50, w*.45*(.7+.3*t['j']), w*.46], 14, 6, cap='flat').fn(lambda a_, b_, c_: (a_, b_*(.58+.42*min(1, max(0, (c_-n0+.13)/.19))), c_)), mix(col, '#5a2a26', .16), W0, .8)
        if t['a'] > .4 and not s.meta.get('lisse'):
            for sg in (1, -1): s.trace([(rep['dv']+sg*rep['nr']*1.35, rep['zt']+.012), (sg*rep['bw']*1.12, (rep['zt']+rep['bz'])/2), (sg*rep['bw']*1.30, rep['bz']-.018)], [.0015, .0055*t['a']+.001, .001], mix(col, '#4a1c20', .5), bone, n=7)
        return g
    def ear(s, x, z, col, r=.075, y=.01, bone='head'):
        rep = s.rep if s.rep and s.rep['bone'] == bone else None; bv = s.bvh(s.skin) if s.skin else None
        for sg in (1, -1):
            if rep: zz = rep['ez']-.10*rep['h']; h = bv.ray_cast(Vector((sg*5, rep['y']+.08*rep['d'], zz)), Vector((-sg, 0, 0))); p0 = v3(h[0].x if h[0] else sg*x, rep['y']+.08*rep['d'], zz)
            else: p0 = v3(sg*x, y, z)
            M = R('z', -sg*24); r_ = r*.95; pt = lambda a, k=1.: M@v3(sg*r_*(.20+.10*sin(rad(a))), -r_*.62*k*cos(rad(a)), r_*k*sin(rad(a))*(1.0 if sin(rad(a)) > 0 else 1.05))+p0
            s.add(sph(r_*.20, r_*.62, r_*.95, 9, 7).m(M).at(p0), col, bone, .8); s.add(tube([pt(a) for a in np.linspace(-20, 265, q(11))], [r_*.10, r_*.17, r_*.18, r_*.15, r_*.20], 6), col, bone, .8)
            s.add(sph(r_*.10, r_*.30, r_*.44, 7, 5).m(M).at(p0+M@v3(sg*r_*.17, -r_*.12, 0)), mix(col, '#5a2020', .5), bone)
    def shoe(s, S, col, sole='#2a2320', l=.2, w=.085, h=.1, top=None, **k):
        p = s.P('foot'+S); b = 'foot'+S; f = s.d['foot']
        s.add(loft([(-.0,w,l*.62,0,-l*.28),(h*.5,w*.98,l*.6,0,-l*.27),(h*.95,w*.8,l*.42,0,-l*.12),(h*1.35,w*.66,w*.7,0,.0)], 16, 3, 2.3).at(p[0],p[1],p[2]-f+.028), col, b, **k)
        s.add(loft([(0,w*1.06,l*.65,0,-l*.28),(.034,w*1.1,l*.67,0,-l*.28)], 16, 2, 2.4).at(p[0],p[1],p[2]-f), sole, b, .9)
        if top: s.add(torus(w*.72, .02, 12, 6).at(p[0],p[1],p[2]+h*.62), top, b)

    def leg(s, id, parent, hip, foot, r, col, fr=None, pole=(0,-1,0), seg=9, **k):
        """patte à deux os pilotée par IK ; pose 'f_<id>' = décalage (x,y,z,tangage) du pied"""
        a, b = v3(*hip), v3(*foot); m = (a+b)/2; s.legs = getattr(s,'legs',{}); s.bone('u_'+id, parent, a); s.bone('l_'+id, 'u_'+id, m); s.bone('t_'+id, 'l_'+id, b)
        s.legs['u_'+id] = (id, v3(*pole)); L = np.linalg.norm(b-a); dr = nrm(b-a)
        def w(p): x = ((p-m)@dr)/(L*.3); f = min(1,max(0,.5+x*.5)); f = f*f*(3-2*f); return [('u_'+id,1-f),('l_'+id,f)]
        s.add(tube([a+(b-a)*t for t in np.linspace(0,1,q(9))], r, seg), col, w, **k)
    # ---------------- proportions
    def proportionne(s):
        """déforme le corps au repos os par os (jambes, bras, buste, tête) avant d'animer : silhouettes d'adultes, toutes différentes"""
        import proportions as pp
        if s.k is not None or 'hip' not in s.d: return
        k = s.k = {**pp.D0, **pp.PROP.get(s.name, {})}; d = s.d; I = np.eye(3); P0 = {b: s.bones[b][1].copy() for b in s.order}; S = {}
        bu = np.diag([k['l'], k['l']*k['e'], k['h']]); ja = np.diag([k['g'], k['g'], k['j']])
        for b in s.order:
            par = s.bones[b][0]
            if b == 'root': S[b] = I
            elif b in ('hips', 'chest'): S[b] = bu
            elif b == 'head': S[b] = I*k['t']
            elif b[:-1] in ('arm', 'fore') and b[-1] in 'LR': M = R('y', -(1 if b[-1] == 'L' else -1)*A0); S[b] = M@np.diag([k['f'], k['f'], k['b']])@M.T
            elif b in ('handL', 'handR', 'arme'): S[b] = I*k['m']
            elif b[:-1] in ('leg', 'shin') and b[-1] in 'LR': S[b] = ja
            elif b in ('footL', 'footR'): S[b] = I*k['p']
            else: S[b] = S[par]
        N = {'root': P0['root']}; hip = d['foot']*k['p']+2*d['L']*k['j']
        for b in s.order[1:]:
            par = s.bones[b][0]; o = P0[b]-P0[par]; N[b] = N[par]+S[par]@o
            if b == 'hips': N[b] = v3(0, 0, hip)
            if b == 'head': N[b] = N[b]+v3(0, -k['v'], k['c'])
            if b in ('footL', 'footR'): N[b][2] = d['foot']*k['p']
        bas = np.diag([k['l'], k['l']*k['e'], k['j']])
        for g, C, m, W, t in s.parts:
            V = g.V; U = np.zeros_like(V); by = {}
            for i, w in enumerate(W):
                tt = sum(a for _, a in w)
                for b, a in w: by.setdefault(b, []).append((i, a/tt))
            for b, l in by.items():
                ix = np.array([i for i, _ in l]); a = np.array([x for _, x in l])[:, None]; o = V[ix]-P0[b]; Y = o@S[b].T
                if b == 'hips': dn = o[:, 2] < 0; Y[dn] = o[dn]@bas.T
                np.add.at(U, ix, (N[b]+Y)*a)
            g.V = U
        mz = s.meta.get('muzzle')
        if mz: s.meta['muzzle'] = [mz[0], *map(float, N[mz[0]]+S[mz[0]]@(v3(*mz[1:])-P0[mz[0]]))]
        for b in s.order: s.bones[b] = (s.bones[b][0], N[b])
        for b, (tip, *r_) in list(s.jig.items()): s.jig[b] = (S[b]@tip, *r_)
        d.update(hip=hip, sh=N['armL'][2], shw=N['armL'][0], neck=N['head'][2], arm=(d['arm'][0]*k['b'], d['arm'][1]*k['b']), hipw=N['legL'][0], foot=d['foot']*k['p'], L=d['L']*k['j'], shw0=d['shw'], sh0=d['sh'])
    def _ech(s, ps):
        """les poses sont écrites pour le corps d'origine : on les ramène aux nouvelles longueurs"""
        k, d = s.k, s.d; o = dict(ps)
        for S, sg in (('L', 1), ('R', -1)):
            t = ps.get('h'+S)
            if t is not None:
                if ps.get('w_h'+S): o['h'+S] = (t[0]*k['b'], t[1]*k['b'], t[2]*d['sh']/d['sh0'])
                else: o['h'+S] = (sg*d['shw']+(t[0]-sg*d['shw0'])*k['b'], t[1]*k['b'], t[2]*k['b'])
            f = ps.get('f'+S)
            if f is not None: o['f'+S] = (f[0]*(k['l']+k['g'])/2, f[1]*k['j'], f[2]*k['j'], *f[3:])
        if 'hipsp' in ps: a = ps['hipsp']; o['hipsp'] = (a[0]*k['l'], a[1]*k['j'], a[2]*k['j'])
        a = ps.get('chest', (0, 0, 0)); o['chest'] = (a[0]+k['w'], *a[1:]); a = ps.get('head', (0, 0, 0)); o['head'] = (a[0]-k['w']*.8, *a[1:]); return o
    # ---------------- pose
    def solve(s, ps):
        """pose -> rotations locales + positions locales"""
        if s.k: ps = s._ech(ps)
        W, X = {}, {}   # rotations monde, positions monde
        L, Pp = {}, {}
        d = s.d; g = ps.get; clampv = lambda e, l: [max(-m, min(m, x)) for x, m in zip(e, l)]
        def put(n, Rw, Xw=None):
            par, p = s.bones[n]
            if par is None: W[n] = Rw; X[n] = np.zeros(3)+ (Xw if Xw is not None else 0); L[n] = Rw; Pp[n] = X[n]; return
            base = p - s.bones[par][1]; X[n] = X[par]+W[par]@base if Xw is None else Xw
            W[n] = Rw; L[n] = W[par].T@Rw; Pp[n] = W[par].T@(X[n]-X[par])
        put('root', E3(g('root',(0,0,0))), v3(*g('rootp',(0,0,0))))
        if 'hips' in s.bones:
            put('hips', W['root']@E3(g('hips',(0,0,0))), X['root']+W['root']@(s.P('hips')+v3(*g('hipsp',(0,0,0)))))
            put('chest', W['hips']@E3(g('chest',(0,0,0)))); put('head', W['chest']@E3(clampv(g('head',(0,0,0)),(38,32,60))))
            for S, sg in (('L',1),('R',-1)):
                fp = v3(*g('f'+S,(sg*d['hipw'],0,0,0))[:3]); fe = (list(g('f'+S,(0,0,0,0)))+[0,0])
                Rf = W['root']@R('z', fe[4])@R('x', fe[3]); ank = X['root']+W['root']@(fp+v3(0,0,d['foot']))
                hipX = X['hips']+W['hips']@(s.P('leg'+S)-s.P('hips'))
                up, lo = s._ik(hipX, ank, d['L'], d['L'], W['root']@v3(sg*.15,-1,0), v3(0,0,-1), v3(0,-1,0))
                put('leg'+S, up); put('shin'+S, lo); put('foot'+S, Rf)
            for S, sg in (('R',-1),('L',1)):
                shX = X['chest']+W['chest']@(s.P('arm'+S)-s.P('chest')); M, _, _ = s.hframe(S)
                dr = M@v3(0,0,-1); pole = W['chest']@v3(*g('e'+S,(sg*.55,.8,-.35)))
                w = clampv(g('w'+S,(0,0,0)), (58,34,85)); two = g('two') if S == 'L' else None
                def coude(tgt, p0=pole, S=S, sg=sg, shX=shX):
                    """en plein geste, le coude suit la main : vers le bas quand elle est devant, vers l'avant quand elle est en l'air. Un axe fixe le ferait se retourner d'un coup"""
                    m = g('coude'+S, 0)
                    if not m: return p0
                    f = nrm(v3(sg*.55,-.65,-.55)); e = v3(sg*.45,.45,-.75); e = nrm(e-f*(e@f)); return nrm(p0)*(1-m)+W['chest']@(Rbetween(f, W['chest'].T@nrm(tgt-shX))@e)*m
                def arm(tgt):
                    up, lo = s._ik(shX, tgt, d['arm'][0], d['arm'][1], coude(tgt), dr, v3(0,1,0))
                    lo = lo@Raxis(dr, sg*w[2]); return up, lo
                def prise(but, ax, la, lg):
                    """pose le milieu du poing sur le point 'but' du manche d'axe ax : l'avant-bras se tourne d'abord, le poignet ne fait que le reste"""
                    t = but.copy()
                    for _ in range(12):
                        up, lo = s._ik(shX, t, d['arm'][0], d['arm'][1], coude(t), dr, v3(0,1,0)); f_ = lo@dr; u_ = lo@la; u_ = u_-f_*(u_@f_); p_ = ax-f_*(ax@f_); w_ = min(1, np.linalg.norm(p_)/.5); w_ = w_*w_*(3-2*w_)
                        if w_ > 1e-3: a_ = math.degrees(math.atan2(np.cross(u_, p_)@f_, u_@p_)); a_ = a_ if abs(a_) < 105 else math.copysign(105*(180-abs(a_))/75, a_); lo = Raxis(f_, w_*a_)@lo   # au-delà de ce qu'un avant-bras sait faire, il revient sans à-coup
                        Rr = Rbetween(lo@la, ax)@lo; t = but - Rr@lg
                    return up, lo, Rr
                if two is not None:
                    hr = s.held('R', *s.meta['gripR']); gl = s.held('L', *s.meta['gripL'])
                    RW, RX = W['handR'], X['handR']; mh = s.k['m'] if s.k else 1; f = lambda v: RX+RW@(np.asarray(v)-s.P('handR'))*mh
                    ax = nrm(f(hr.pt((0,0,1)))-f(hr.pt((0,0,0)))); gp = f(hr.pt((0,0,two)))
                    if 'arme' in W: ax = W['arme']@nrm(hr.pt((0,0,1))-hr.pt((0,0,0))); gp = X['arme']+ax*two*mh
                    lg = (gl.pt((0,0,0))-s.P('handL'))*mh; la = nrm(gl.pt((0,0,1))-gl.pt((0,0,0))); t = gp.copy()
                    if 'arme' in W: up, lo, Rr = prise(gp, ax*g('twodir',1), la, lg)
                    else:
                        for _ in range(8):
                            up, lo = arm(t); Rr = Rbetween(lo@la, ax*g('twodir',1))@lo; t = gp - Rr@lg
                    put('armL', up); put('foreL', lo); put('handL', Rr); continue
                t = g('h'+S, (sg*(d['shw']+.05),-.1,-.32*(s.k or {'b':1})['b'])); tg = X['chest']+W['chest']@(v3(*t)+v3(0,0,d['sh'])-s.P('chest'))
                if g('w_h'+S): tg = X['root']+W['root']@v3(*t)
                if S == 'R' and g('sw') is not None:   # c'est l'arme qui mène : la main vient se poser sur le manche, le poignet suit
                    A = s.balance(g('sw'), W['root']); hr = s.held('R', *s.meta['gripR']); mh = s.k['m'] if s.k else 1; o0 = hr.pt((0,0,0)); la = nrm(hr.pt((0,0,1))-o0); lg = (o0-s.P('handR'))*mh; ax = A[:,2]; up, lo, Rr = prise(tg, ax, la, lg)
                    put('armR', up); put('foreR', lo); put('handR', Rr); G_ = X['handR']+Rr@lg; RA = A@s.balance0().T; put('arme', RA, G_+ax*g('gl',0)*mh); continue
                up, lo = arm(tg); put('arm'+S, up); put('fore'+S, lo)
                put('hand'+S, lo@M@E3((w[0], 0, 0))@R('y', w[1])@M.T)
        for n in s.order:
            if n in getattr(s,'legs',{}):
                id, pole = s.legs[n]; par, a0 = s.bones[n]; m0, b0 = s.P('l_'+id), s.P('t_'+id); a = X[par]+W[par]@(a0-s.P(par)); o = (list(g('f_'+id,(0,0,0,0)))+[0])[:4]
                rr = X['root']; rw = W['root']; t = (X[par]+W[par]@(b0-s.P(par)) if g('legfree') else rr+rw@b0)+rw@v3(*o[:3]); l = np.linalg.norm(m0-a0)
                up, lo = s._ik(a, t, l, l, rw@pole, nrm(b0-a0), pole); put(n, up); put('l_'+id, lo); put('t_'+id, rw@R('x', o[3])); continue
            if n in getattr(s,'hang',()):
                par, p = s.bones[n]; put(n, W['root'], X[par]+W[par]@(p-s.P(par))); continue
            if n not in W:
                par, p = s.bones[n]; e = g(n,(0,0,0)); o = g(n+'_p',(0,0,0))
                if n == 'lids': e = (g('blink',0)*s.meta['lid'],0,0)
                put(n, W[par]@E3(e), X[par]+W[par]@(p-s.P(par)+v3(*o)))
        return W, X, L, Pp
    def arme(s, S='R'):
        """l'os de l'outil : enfant de la main, pivot au milieu du poing, il peut tourner et glisser dans la main"""
        h = 'hand'+S; s.bone('arme', h, tuple(s.held(S, *s.meta['grip'+S]).pt((0,0,0)))); s.order.remove('arme'); s.order.insert(s.order.index(h)+1, 'arme')
        for p in s.parts:   # tout ce que la main tient passe sur cet os, sauf la main elle-même
            if not getattr(p[0], 'main', False): p[3][:] = [[('arme', a) if b == h else (b, a) for b, a in w] for w in p[3]]
        for b, (par, x) in list(s.bones.items()):
            if par == h and b != 'arme': s.bones[b] = ('arme', x)
        if s.meta.get('muzzle', [''])[0] == h: s.meta['muzzle'][0] = 'arme'
        return 'arme'
    def balance0(s):
        hr = s.held('R', *s.meta['gripR']); o = hr.pt((0,0,0)); z = nrm(hr.pt((0,0,1))-o); x = nrm(hr.pt((-1,0,0))-o); return np.array([np.cross(x, z), x, z]).T
    def balance(s, sw, Rw=None):
        """sw = (angle, inclinaison, cap[, roulis]) : l'arme tourne dans un plan. angle 0 = devant, 90 = en l'air, 130 = derrière ; inclinaison du plan : 0 = coup vertical, 90 = coup à plat. Colonnes : côté, tranchant, manche"""
        th, ti, ca, ro = (tuple(sw)+(0.,))[:4]; P = R('z', ca)@R('y', ti); z = P@v3(0,-cos(rad(th)),sin(rad(th))); x = P@v3(0,-sin(rad(th)),-cos(rad(th))); M = np.array([np.cross(x, z), x, z]).T
        if ro: M = Raxis(z, ro)@M
        return M if Rw is None else Rw@M
    def _ik(s, a, t, l1, l2, pole, rest, restpole):
        dv = t-a; L = np.linalg.norm(dv); L2 = min(max(L, abs(l1-l2)+.03), (l1+l2)*.995); dn = nrm(dv)
        pp = pole - dn*(pole@dn); pp = nrm(pp); c = (l1*l1+L2*L2-l2*l2)/(2*l1*L2); c = max(-1,min(1,c)); si = math.sqrt(1-c*c)
        el = a+dn*c*l1+pp*si*l1; e2 = a+dn*L2; n = np.cross(dn, pp); rn = nrm(np.cross(rest, restpole))
        B0 = np.array([rest, rn, np.cross(rest, rn)]).T
        def fr(x): x = nrm(x); return np.array([x, n, np.cross(x, n)]).T@B0.T
        return fr(el-a), fr(e2-el)
    def bake(s, name, dur, f, loop=False, hit=None, stride=None, fps=30):
        """échantillonne f(t in 0..1)->pose, simule les os à inertie"""
        if NOTES.get(s.name, 0) is None: s.clips[name] = dict(dur=dur, loop=loop, hit=hit, stride=stride); return s
        s.proportionne()
        if stride and s.k: stride *= s.k['j']
        n = max(2, int(round(dur*fps))); N = n+1; res = []; sub = 4
        def sample(u): return s.solve(f(u % 1 if loop else min(1, max(0, u))))
        fr = [sample(i/n if not (loop and i == n) else 0) for i in range(N)]
        if s.jig:
            st = {}; order = [b for b in s.order if b in s.jig]; loops = 3 if loop else 1
            for lp in range(loops):
                for i in range(n if loop else N):
                    W, X, L, Pp = fr[i]
                    for b in order:
                        par = s.bones[b][0]; tip, k, dm, lim = s.jig[b]; ln = np.linalg.norm(tip); base = X[par]+W[par]@(s.P(b)-s.P(par)); own = W[par]@L[b] if (b,'o') not in st else W[par]@st[b,'o'][i]
                        st.setdefault((b,'o'), [x[2][b].copy() for x in fr]); own = W[par]@st[b,'o'][i]
                        goal = base+own@tip
                        if b not in st: st[b] = [goal.copy(), np.zeros(3)]
                        p, v = st[b]; dt = 1/fps/sub
                        for _ in range(sub):
                            v += ((goal-p)*k - v*dm)*dt; p = p+v*dt
                        p = base+nrm(p-base)*ln; st[b] = [p, v]
                        ang = math.degrees(math.acos(max(-1,min(1,float(nrm(goal-base)@nrm(p-base)))))); q_ = Rbetween(goal-base, p-base)
                        if ang > lim: q_ = Raxis(np.cross(goal-base, p-base), lim)
                        W[b] = q_@own; X[b] = base; L[b] = W[par].T@W[b]
                        for c in s.order:   # enfants directs hors inertie
                            if s.bones[c][0] == b: X[c] = X[b]+W[b]@(s.P(c)-s.P(b)); W[c] = W[b]@L[c]
            if loop: fr[n] = fr[0]
        s.clips[name] = dict(dur=dur, loop=loop, hit=hit, stride=stride, fr=fr); return s

    # ---------------- maillage final
    def mesh(s, ao=True, rays=20, ground=True):
        V, F, C, M, W, T = [], [], [], [], [], []; Zt = []; o = 0; bi = {b:i for i,b in enumerate(s.order)}
        for g, c, m, w, t in s.parts:
            V.append(g.V); F += [tuple(i+o for i in f) for f in g.F]; o += len(g.V); C.append(c); M.append(np.tile(m,(len(g.V),1))); T += [t]*len(g.V); Zt += [127 if getattr(g, 'sans', False) else 0]*len(g.V)
            for x in w:
                x = sorted(x, key=lambda a:-a[1])[:2]; x = x+[(x[0][0],0)]*(2-len(x)); tt = x[0][1]+x[1][1]; W.append((bi[x[0][0]], bi[x[1][0]], x[0][1]/tt))
        V = np.vstack(V); C = np.vstack(C); M = np.vstack(M); W = np.array(W); T = np.array(T)
        me = bpy.data.meshes.new(s.name); me.from_pydata(V.tolist(), [], F); me.validate(); me.update()
        me.shade_smooth(); me.set_sharp_from_angle(angle=rad(42))
        if ao:
            bv = BVHTree.FromPolygons([tuple(p) for p in V], F); nv = np.zeros((len(V),3)); me.vertices.foreach_get('normal', nv.ravel()) if False else None
            nv = np.array([v.normal[:] for v in me.vertices]); rng = np.random.default_rng(1); D = rng.normal(size=(rays,3)); D /= np.linalg.norm(D,axis=1)[:,None]
            size = np.ptp(V[:,2]); far = size*.45; A = np.ones(len(V))
            for i in range(len(V)):
                nn = nv[i]; p = Vector(V[i]+nn*.006*size); h = 0
                for r in D:
                    dv = nrm(nn*1.02+r); hit = bv.ray_cast(p, Vector(dv), far)
                    if hit[0] is not None: h += 1-(hit[3]/far)**.6*.9
                A[i] = 1-h/rays
            A = np.clip(A,0,1)**1.15; C = C*(.30+.70*A)[:,None]*np.where(A[:,None]<.6, [[1.05,.96,.97]], [[1,1,1]]); 
        s.Z = np.array(Zt); s.V, s.C, s.M, s.W, s.T, s.me = V, np.clip(C,0,1), M, W, T, me; return s
    def caches(s, t, lim=.06):
        """triangles cachés sous une autre pièce qui bouge pareil (chemise sous la veste…) : inutiles, et ils perceraient une fois le modèle allégé"""
        nb = len(s.order); D = np.zeros((len(s.V), nb)); r = np.arange(len(s.V)); np.add.at(D, (r, s.W[:,0].astype(int)), s.W[:,2]); np.add.at(D, (r, s.W[:,1].astype(int)), 1-s.W[:,2])
        P = np.repeat(np.arange(len(s.parts)), [len(g[0].V) for g in s.parts]); bv = BVHTree.FromPolygons([tuple(p) for p in s.V], t.tolist()); nv = np.array([v.normal[:] for v in s.me.vertices])
        def sous(p, n, i):
            h = bv.ray_cast(Vector(p+n*2e-4), Vector(n), lim)
            if h[0] is None or np.dot(h[1], n) < .2: return False
            j = t[h[2]][0]; return P[j] != P[i] and np.minimum(D[i], D[j]).sum() > .7
        S_ = np.zeros(len(s.V), bool)
        for i in np.unique(t): S_[i] = sous(s.V[i], nv[i], i)
        R_ = S_[t].all(1)
        for k in np.nonzero(R_)[0]: a, b, c = s.V[t[k]]; n = np.cross(b-a, c-a); R_[k] = np.linalg.norm(n) < 1e-12 or sous((a+b+c)/3, n/np.linalg.norm(n), t[k][0])
        return R_
    def posed(s, clip=None, u=0, pose=None, team='#1f6fe8'):
        """objet Blender dans une pose donnée"""
        if pose is not None: Wm, X, _, _ = s.solve(pose)
        elif clip: fr = s.clips[clip]['fr']; Wm, X, _, _ = fr[min(len(fr)-1, int(round(u*(len(fr)-1))))]
        else: Wm, X = {b:np.eye(3) for b in s.order}, {b:s.P(b) for b in s.order}
        RR = np.array([Wm[b] for b in s.order]); XX = np.array([X[b] for b in s.order]); P0 = np.array([s.P(b) for b in s.order])
        i0, i1, w = s.W[:,0].astype(int), s.W[:,1].astype(int), s.W[:,2][:,None]
        f = lambda i: np.einsum('nij,nj->ni', RR[i], s.V-P0[i])+XX[i]
        V = f(i0)*w+f(i1)*(1-w); me = s.me.copy(); me.vertices.foreach_set('co', V.ravel()); me.update()
        C = np.where(s.T[:,None], s.C*lin(team)/.5, s.C); paint(me, np.clip(C,0,1), s.M)
        ob = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat()); s.Vp = V; return ob
    def export(s, path):
        me = s.me; me.calc_loop_triangles(); nl = len(me.loops); lv = np.zeros(nl,int); me.loops.foreach_get('vertex_index', lv)
        ln = np.zeros(nl*3); me.corner_normals.foreach_get('vector', ln); ln = ln.reshape(-1,3)
        key = np.c_[lv, np.round(ln*24)].astype(int); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
        vi = lv[idx]; N = ln[idx]; tl = np.array([t.loops[:] for t in me.loop_triangles]); tri = inv[tl]
        area = np.array([t.area for t in me.loop_triangles]); garde = area > 1e-9
        if 'chest' in s.bones: garde &= ~s.caches(lv[tl])
        tri = tri[garde]; util, tri = np.unique(tri, return_inverse=True); tri = tri.reshape(-1, 3); vi, N = vi[util], N[util]
        tw = lambda a: np.c_[a[:,0], a[:,2], -a[:,1]]
        V = tw(s.V[vi]); lo, hi = V.min(0), V.max(0); sc = float((hi-lo).max()/65535)
        pos = np.round((V-lo)/sc).astype('<u2'); nor = np.round(tw(N)*127).astype('i1'); C = np.clip(np.sqrt(s.C[vi])*255,0,255).round().astype('u1')
        col = np.c_[C, np.where(s.T[vi],0,255).astype('u1')]; mt = np.round(s.M[vi]*255).astype('u1'); w = s.W[vi]
        sk = np.c_[w[:,0], w[:,1], np.round(w[:,2]*255), np.zeros(len(w))].astype('u1')
        buf = [pos.tobytes()+b'\0'*((-len(pos)*6)%4), np.c_[nor, s.Z[vi]].astype('i1').tobytes(), col.tobytes(), mt.tobytes()+b'\0'*((-len(mt)*2)%4), sk.tobytes(), (tri.astype('<u4').tobytes() if len(vi)>65535 else tri.astype('<u2').tobytes()+b'\0'*((-tri.size*2)%4))]
        cl = {}
        for n, c in s.clips.items():
            qs = np.array([[m2q(f[2][b]) for b in s.order] for f in c['fr']]); 
            for i in range(1, len(qs)): sg = np.sign((qs[i]*qs[i-1]).sum(1)); sg[sg==0] = 1; qs[i] *= sg[:,None]
            qs = np.stack([qs[...,1], qs[...,3], -qs[...,2], qs[...,0]], -1)
            pp = np.array([[f[3][b] for b in s.order] for f in c['fr']]); pp = np.stack([pp[...,0], pp[...,2], -pp[...,1]], -1)
            rest = np.array([s.P(b)-(s.P(s.bones[b][0]) if s.bones[b][0] else 0) for b in s.order]); rest = np.c_[rest[:,0],rest[:,2],-rest[:,1]]
            mv = [i for i in range(len(s.order)) if np.abs(pp[:,i]-rest[i]).max() > 1e-3]
            kp = round(min(3000., 32000/max(1e-6, float(np.abs(pp[:,mv]).max()) if mv else 1.)), 3); a = np.round(qs*32767).astype('<i2').tobytes(); b = np.round(pp[:,mv]*kp).astype('<i2').tobytes(); b += b'\0'*((-len(b))%4)
            cl[n] = dict(n=len(qs), dur=c['dur'], loop=c['loop'], hit=c['hit'], stride=c['stride'], mv=mv, **({'kp':round(kp,3)} if kp<3000 else {})); buf += [a, b]
        bn = [dict(p=s.order.index(s.bones[b][0]) if s.bones[b][0] else -1, x=[round(float(t),4) for t in (s.P(b)[0], s.P(b)[2], -s.P(b)[1])], n=b) for b in s.order]
        hd = json.dumps(dict(g32=int(len(vi)>65535), nv=len(vi), nt=len(tri), lo=[float(x) for x in lo], sc=sc, bones=bn, clips=cl, h=float(hi[1]), meta={k:v for k,v in s.meta.items() if k not in ('gripR','gripL')}), separators=(',',':')).encode(); hd += b' '*((-len(hd))%4)
        with open(path,'wb') as f: f.write(gzip.compress(struct.pack('<I',len(hd))+hd+b''.join(buf), 9, mtime=0))
        return len(vi), len(tri), os.path.getsize(path)

def paint(me, C, M):
    a = me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel())
    b = me.attributes.new('mt','FLOAT_VECTOR','POINT'); r = M[:,0]; e = np.clip((M[:,1]-.5)*2,0,1)*(M[:,1]>.5); m = np.where(M[:,1]<=.5, M[:,1]*2, 0)
    b.data.foreach_set('vector', np.c_[r, m, e].astype('f4').ravel())
def mat():
    if 'M' in bpy.data.materials: return bpy.data.materials['M']
    m = bpy.data.materials.new('M'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new; K = nt.links.new
    a = N('ShaderNodeAttribute'); a.attribute_name = 'Col'; c = N('ShaderNodeAttribute'); c.attribute_name = 'mt'; x = N('ShaderNodeSeparateXYZ'); K(c.outputs['Vector'], x.inputs[0])
    K(a.outputs['Color'], b.inputs['Base Color']); K(x.outputs[0], b.inputs['Roughness']); K(x.outputs[1], b.inputs['Metallic'])
    K(a.outputs['Color'], b.inputs['Emission Color']); mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 3; K(x.outputs[2], mu.inputs[0]); K(mu.outputs[0], b.inputs['Emission Strength'])
    b.inputs['Subsurface Weight'].default_value = .06; b.inputs['Subsurface Radius'].default_value = (.1,.04,.02); return m

# ------------------------------------------------------------------ clés d'animation
def keys(tracks, loop=False):
    """tracks: {param: [(t, valeur), ...]} -> f(t) lissée sans dépassement"""
    I = {}
    for k, ks in tracks.items():
        t = [a for a, _ in ks]; v = np.array([np.atleast_1d(b) for _, b in ks], float)
        if loop and t[-1] < 1: t = t+[1.]; v = np.vstack([v, v[0]])
        if len(t) == 1: I[k] = (lambda c: (lambda u: c))(v[0]); continue
        I[k] = (lambda p, a, b: (lambda u: p(min(b, max(a, u)))))(PchipInterpolator(t, v), t[0], t[-1])
    def f(u): return {k: (tuple(i(u)) if len(i(u)) > 1 else float(i(u)[0])) for k, i in I.items()}
    return f
def blend(base, f): return lambda u: {**base, **f(u)}
def arc(ks, sg):
    """trajet de la main autour de l'épaule (l'origine) : elle tourne au lieu de couper tout droit à travers le corps. Une main qui repart en arrière s'arrête, une main qui continue garde son élan"""
    t = [a for a, _ in ks]; P = [v3(*b[:3]) for _, b in ks]; o = v3(sg, 0, 0); seg = []
    for a, b in zip(P, P[1:]):
        a, b = a-o, b-o; ra, rb = np.linalg.norm(a), np.linalg.norm(b); da, db = nrm(a), nrm(b); th = math.degrees(math.acos(max(-1, min(1, float(da@db))))); pts = [da, db]
        if th > 75: pts = [da, nrm(da+db+v3(sg*.9, -1.3, .15)*((th-75)/105)**1.2), db]   # presque à l'opposé : on passe par devant, du côté du bras
        an = [math.acos(max(-1, min(1, float(x@y)))) for x, y in zip(pts, pts[1:])]; L = max(sum(an)*(ra+rb)/2, abs(ra-rb), 1e-4)
        def f(s, pts=pts, an=an, ra=ra, rb=rb):
            q_ = s*sum(an); i = 0
            while i < len(an)-1 and q_ > an[i]: q_ -= an[i]; i += 1
            w = an[i]; k = q_/w if w > 1e-5 else 0; d = pts[i] if w < 1e-5 else (pts[i]*sin((1-k)*w)+pts[i+1]*sin(k*w))/sin(w); return o+nrm(d)*(ra+(rb-ra)*s)
        seg.append((f, L))
    tg = [(nrm(f(.02)-f(0)) if L > 1e-3 else v3(0,0,0), nrm(f(1)-f(.98)) if L > 1e-3 else v3(0,0,0)) for f, L in seg]; vit = [0.]
    for i in range(1, len(seg)): h0, h1 = t[i]-t[i-1], t[i+1]-t[i]; v0, v1 = seg[i-1][1]/h0, seg[i][1]/h1; vit.append(max(0, float(tg[i-1][1]@tg[i][0]))*2*v0*v1/(v0+v1+1e-9))
    vit.append(0.)
    def g(u):
        u = min(t[-1], max(t[0], u)); i = max(0, min(len(seg)-1, next((j for j in range(len(seg)) if u <= t[j+1]), len(seg)-1))); h = t[i+1]-t[i]; x = (u-t[i])/h; f, L = seg[i]; m0, m1 = min(3, vit[i]*h/L), min(3, vit[i+1]*h/L)
        s = x*x*(3-2*x)+m0*(x-2*x*x+x**3)+m1*(x**3-x*x); return tuple(f(min(1, max(0, s))))
    return g

# ------------------------------------------------------------------ studio
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def studio(w, h, samples=24, bg=(.05,.05,.07), sun=3.2, fill=.7, transparent=False):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.film_transparent = transparent
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy' if True else 'None'; sc.view_settings.exposure = .5
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (*bg,1); wd.node_tree.nodes['Background'].inputs[1].default_value = 1
    def lamp(t, e, loc, tgt, size=2, col=(1,1,1)):
        l = bpy.data.lights.new('l', t); l.energy = e; l.color = col
        if t == 'AREA': l.size = size
        if t == 'SUN': l.angle = .15
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
    return sc, lamp
def camera(loc, tgt, lens=50, ortho=None):
    c = bpy.data.cameras.new('c'); c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    o = bpy.data.objects.new('c', c); sc = bpy.context.scene; sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.camera = o; return o
def shoot(path, q_=92):
    sc = bpy.context.scene; sc.render.filepath = path; ext = path.rsplit('.',1)[1]; sc.render.image_settings.file_format = {'png':'PNG','jpg':'JPEG','webp':'WEBP'}[ext]
    if ext != 'png': sc.render.image_settings.quality = q_
    bpy.ops.render.render(write_still=True)
