"""Le vaisseau. Repère Blender : y vers la proue, x à tribord, z en haut ; pont principal à z = 0. Dans le jeu : (x, z, -y).
python vaisseau.py apercu | cuire <taille de carte> <échantillons>     (PH=accessoires Poly Haven, SORTIE=dossier)"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bpy, numpy as np
from mathutils import Vector, Matrix
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
rng = np.random.default_rng(3); smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
VERNI, SOMBRE, CLAIR, SARCELLE = (.62, .40, .23, 1), (.30, .19, .12, 1), (.86, .62, .38, 1), (.030, .165, .185, 1)
OR, IVOIRE, VERMILLON = (1, 1, 1, 1), (.80, .70, .54, 1), (.60, .075, .035, 1)
YS = np.array([-10.2, -8.5, -6, -3, 0, 3, 5.5, 7.5, 9, 10.2, 10.9]); WS = np.array([2.45, 2.85, 3.25, 3.55, 3.65, 3.5, 3.05, 2.35, 1.55, .72, .10])
from scipy.interpolate import PchipInterpolator as PI_
larg = PI_(YS, WS); OUV = .95                           # demi-largeur des deux coupées ouvertes au milieu du pavois
lisse0 = lambda y: .95+1.55*smooth(-4.2, -6.4, y)*1.0+.85*smooth(3.9, 6.2, y)+.55*smooth(7.5, 10.9, y)      # hauteur de la lisse
lisse = lambda y: np.where(np.abs(y) < OUV, .0, lisse0(y))
def pontz(y): return 1.5 if y < -5 else .75 if y > 5 else 0.0
fond = lambda y: -3.0+2.5*smooth(3.5, 10.9, y)**1.5+1.35*smooth(-4.5, -10.2, y)
def flanc(y, t):
    """t : 0 lisse, 1 quille"""
    w, zr, zf = float(larg(y)), float(lisse0(y)), float(fond(y)); z = zr+(zf-zr)*t; u = t
    k = 1+.05*sin(min(u/.45, 1)*pi)-.03*(1-min(u/.3, 1)); k *= (1-max(0, (u-.42)/.58)**2.4*.965); return w*k, z
def bo(cx, cy, cz, lx, ly, lz, mat='bois', c=VERNI, mode='sommets', sens='y', ch=.018, rz=0, rx=0, ry=0):
    """poutre aux arêtes adoucies ; le fil du bois suit « sens »"""
    h = np.array([lx, ly, lz])/2; V = []; e = min(ch, *(h*.45))
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for a in range(3): p = h.copy(); p[a] -= 0; q = np.array([h[i]-(0 if i == a else e) for i in range(3)]); V.append(q*[sx, sy, sz])
    m = bpy.data.meshes.new('b'); import bmesh; bm = bmesh.new(); [bm.verts.new(v) for v in V]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.dissolve_limit(bm, angle_limit=.02, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    P = np.array([v.co for v in m.vertices]); F = [tuple(p.vertices) for p in m.polygons]; o = objet('poutre', P, F, mat, mode, False, None, c); l = o.data.uv_layers['uv']; d = rng.uniform(0, 9, 2); g = 'xyz'.index(sens)
    for p in o.data.polygons:
        n = max(range(3), key=lambda i: abs(p.normal[i])); r = [i for i in range(3) if i not in (g, n)] or [[i for i in range(3) if i != g][0]]
        for i in p.loop_indices: v = o.data.vertices[o.data.loops[i].vertex_index].co; l.data[i].uv = ((v[g] if n != g else v[(g+1) % 3])*.42+d[0], v[r[0]]*.42+d[1])
    o.data.transform(Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')); return o
def nappe(P, mat, c, mode='carte', uv=None, ep=0, lisse_=True, seuil=40):
    P = np.asarray(P, float); V, F = grille(P)
    if uv is None: a = np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1); b = np.linalg.norm(np.diff(P, axis=1), axis=-1).mean(0); u = np.r_[0, np.cumsum(a)]; v = np.r_[0, np.cumsum(b)]; uv = [(x*.42, y*.42) for x in u for y in v]
    return objet('nappe', V, F, mat, mode, lisse_, uv, c, seuil)
def vers(o, f):
    """retourne la surface si elle ne regarde pas du bon côté : f(centre) donne la direction voulue"""
    if sum(p.area*p.normal.dot(Vector(f(p.center))) for p in o.data.polygons) < 0: o.data.flip_normals()
    return o
def corde(a, b, r=.022, mou=0., n=7, c=(.52, .40, .25, 1)):
    a, b = Vector(a), Vector(b); tube([a.lerp(b, t)-Vector((0, 0, mou*4*t*(1-t))) for t in np.linspace(0, 1, n if mou else 2)], r, 5, 'corde', coul=c)
def courbe(pts, n=18):
    P = np.array(pts, float); q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; from scipy.interpolate import CubicSpline; return [tuple(v) for v in CubicSpline(q, P)(np.linspace(0, q[-1], n))]
def clou(x, y, z, r=.03): tour([(0, .018), (r*.7, .014), (r, 0)], 8, 'laiton', (x, y, z), coul=OR)

# ---------- coque ----------
Y = np.sort(np.r_[np.linspace(-10.2, 10.9, 74), [e*OUV+d for e in (-1, 1) for d in (-.002, .002)]]); coupe = lambda p: (p[0], p[1], min(p[2], .0)) if abs(p[1]) < OUV else p; T = np.r_[np.linspace(0, .42, 9), np.linspace(.5, 1, 9)]; bande = lambda t: SARCELLE if t < .34 else VERNI
for s in (-1, 1):
    for a, b, c in ((0, .34, SARCELLE), (.34, 1.0, (.50, .30, .17, 1))):
        TT = np.linspace(a, b, 8 if a == 0 else 11); P = [[coupe((s*flanc(y, t)[0], y, flanc(y, t)[1])) for t in TT] for y in Y]; vers(nappe(P, 'peint' if a == 0 else 'bois', c), lambda q: (s, 0, -.3))
    for t, r, m, c in ((.335, .07, 'laiton', OR), (.10, .035, 'laiton', OR), (.56, .06, 'bois', SOMBRE), (.78, .05, 'bois', SOMBRE)): [tube([(s*(flanc(y, t)[0]+.01), y, flanc(y, t)[1]) for y in yy], r, 6, m, coul=c) for yy in ((np.linspace(-10, -OUV, 18), np.linspace(OUV, 10.5, 18)) if t == .10 else (Y[1:-1:2],))]
    # pavois côté pont, lisse, montants
    Z0 = [pontz(y)-.05 for y in Y]; vers(nappe([[(s*max(larg(y)-.13, .02), y, z) for z in np.linspace(z0, lisse(y), 4)] for y, z0 in zip(Y[1:-1], Z0[1:-1])], 'bois', (.50, .31, .18, 1)), lambda q: (-s, 0, 0))
    P = [[(s*(larg(y)+dx), y, lisse(y)+dz) for dx, dz in ((-.2, 0), (-.2, .07), (-.16, .1), (.08, .1), (.12, .07), (.12, 0), (-.2, 0))] for y in Y[:-2]]; vers(nappe(P, 'bois', CLAIR, 'carte', None, 0, True, 30), lambda q: (q.x-s*(larg(q.y)-.04), 0, q.z-lisse(q.y)-.05))
    for y in [v for v in np.arange(-9.4, 9.2, 1.15) if abs(v) > 1.3]+[-1.03, 1.03]:
        z0 = pontz(y); bo(s*(larg(y)-.19), y, (z0+lisse(y))/2, .1, .16, lisse(y)-z0, c=SOMBRE, sens='z'); clou(s*(larg(y)-.05), y, lisse(y)+.1)
nappe([[(x, -10.2, z) for z in np.linspace(lisse(-10.2), fond(-10.2)+.05, 12)] for x in (0,)]*2, 'bois', SOMBRE) if 0 else None
P = [[(k*flanc(-10.2, t)[0], -10.2-.12*(1-k*k), flanc(-10.2, t)[1]) for k in np.linspace(-1, 1, 9)] for t in np.linspace(0, 1, 12)]; vers(nappe(P, 'peint', SARCELLE), lambda q: (0, -1, 0))
P = [[(k*(larg(-10.2)-.1), -10.05, z) for k in np.linspace(-1, 1, 5)] for z in np.linspace(1.45, lisse(-10.2), 4)]; vers(nappe(P, 'bois', (.50, .31, .18, 1)), lambda q: (0, 1, 0)); bo(0, -10.14, lisse(-10.2)+.05, 2*larg(-10.2)+.2, .3, .1, c=CLAIR, sens='x')
for x in (-1.5, -.5, .5, 1.5):       # fenêtres de poupe, éclairées de l'intérieur
    bo(x, -10.36, .55, .72, .08, 1.0, 'laiton', OR); objet('vitre', [(x-.29, -10.41, .12), (x+.29, -10.41, .12), (x+.29, -10.41, .98), (x-.29, -10.41, .98)], [(0, 1, 2, 3)], 'lueur', 'sommets', coul=(1, .55, .2, 1)); bo(x, -10.42, .55, .04, .04, .9, 'laiton', OR); bo(x, -10.42, .55, .6, .04, .04, 'laiton', OR)
tube([(0, y, fond(y)-.06) for y in Y], .13, 8, 'bois', coul=SOMBRE); tube([(0, 10.75, fond(10.9)-.2), (0, 11.0, 1.0), (0, 11.25, 2.3), (0, 11.7, 3.0)], [.16, .16, .14, .1], 8, 'bois', coul=SOMBRE)

# ---------- ponts ----------
def pont(y0, y1, z, n=14):
    Q = np.linspace(y0, y1, n); K = np.linspace(-1, 1, 9); P = [[(k*(larg(y)-.12), y, z+.03*(1-k*k)) for k in K] for y in Q]; uv = [(p[1]*.42, p[0]*.42) for l in P for p in l]; vers(nappe(P, 'bois', CLAIR, 'carte', uv), lambda q: (0, 0, 1))
pont(-5.05, 5.05, 0, 22); pont(-10.1, -5, 1.5, 12); pont(5, 10.6, .75, 14)
def cloison(y, z0, z1, c, dirn):
    w = larg(y)-.12; P = [[(x, y, z) for x in np.linspace(-w, w, 13)] for z in np.linspace(z0, z1, 4)]; vers(nappe(P, 'bois', c, 'carte', [(p[2]*.42, p[0]*.42) for l in P for p in l]), lambda q: (0, dirn, 0)); bo(0, y+.03*dirn, z1-.02, 2*w, .16, .13, c=SOMBRE, sens='x')
cloison(-5, 0, 1.5, (.50, .31, .18, 1), 1); cloison(5, 0, .75, (.50, .31, .18, 1), -1)
for s in (-1, 1):                   # deux escaliers vers la dunette (6 marches), garde-corps
    for i in range(6): bo(s*2.35, -4.86+.27*i, 1.25-.25*i+.0, 1.15, .32, .07, c=CLAIR, sens='x'); bo(s*2.35, -4.98+.27*i, 1.12-.25*i, 1.1, .04, .22, c=SOMBRE, sens='x')
    for q in (-.6, .6): bo(s*2.35+q, -4.15, .66, .06, 2.15, .26, c=SOMBRE, rx=-math.atan(1.5/1.62))
    tube([(s*1.72, -5.1, 2.4), (s*1.72, -4.9, 2.38), (s*1.72, -3.3, .95)], .035, 8, 'laiton', coul=OR); bo(s*1.72, -3.3, .47, .09, .09, .96, c=SOMBRE, sens='z')
    P = [(s*1.72, -5.1, 2.4), (s*.0, -5.1, 2.4)]; tube(P, .035, 8, 'laiton', coul=OR)
    for x in np.linspace(.35, 1.72, 4): tube([(s*x, -5.1, 1.5), (s*x, -5.1, 1.75), (s*x, -5.1, 2.0), (s*x, -5.1, 2.38)], [.022, .034, .02, .022], 7, 'laiton', coul=OR)
for i in range(3): bo(0, 4.96-.27*i, .56-.25*i, 1.7, .32, .07, c=CLAIR, sens='x'); bo(0, 5.06-.27*i, .43-.25*i, 1.66, .04, .22, c=SOMBRE, sens='x')
for s in (-1, 1):
    tube([(s*.95, 5.1, 1.62), (s*(larg(5.1)-.2), 5.1, 1.62)], .032, 8, 'laiton', coul=OR)
    for x in np.linspace(.95, 2.6, 4): tube([(s*x, 5.1, .75), (s*x, 5.1, 1.62)], .02, 7, 'laiton', coul=OR)

# ---------- chaudière : le cœur du vaisseau ----------
CY = -4.35
tour([(.0, 0), (.98, 0), (.98, .10), (.86, .16), (.86, .24), (.92, .27), (.92, .33), (.86, .36), (.86, 1.22), (.92, 1.25), (.92, 1.32), (.84, 1.36), (.74, 1.56), (.52, 1.76), (.26, 1.86), (.24, 1.96), (.32, 2.0), (.32, 2.06), (0, 2.08)], 36, 'laiton', (0, CY, 0), coul=OR)
for a in np.linspace(0, 2*pi, 25)[:-1]:
    for z in (.30, 1.285): tour([(0, .035), (.024, .022), (.03, 0)], 6, 'laiton', (.93*cos(a), CY+.93*sin(a), z-.01), coul=OR)
# gueule du foyer, tournée vers l'avant
n = 26; A = [2*pi*k/n for k in range(n)]; R0, R1 = .40, .54; ay = lambda r, a: CY+math.sqrt(max(.0, .90**2-(r*cos(a))**2))
P = [[(r*cos(a), ay(r, a)+d, .74+r*sin(a)) for a in A] for r, d in ((R1+.05, -.05), (R1+.05, .05), (R1, .11), (R0+.04, .11), (R0, .06), (R0-.02, -.25))]; V, F = grille(P, True); objet('gueule', V, F, 'fer', 'sommets', True, None, (.10, .09, .09, 1), 40)
V = [(R0*cos(a), CY+.66, .74+R0*sin(a)) for a in A]; objet('braises', V, [tuple(range(n))[::-1]], 'braises', 'sommets', uv=[(.5+.5*cos(a), .5+.5*sin(a)) for a in A], coul=(1, .35, .06, 1))
for k in range(8): a = 2*pi*k/8; tour([(0, .04), (.03, .025), (.036, 0)], 6, 'laiton', ((R1-.03)*cos(a), ay(R1, a)+.1, .74+(R1-.03)*sin(a)), coul=OR)
for s in (-1, 1):                   # tuyaux vers les ballons, cadrans
    tube(courbe([(s*.45, CY-.1, 1.7), (s*.62, CY-.12, 2.1), (s*1.0, CY-.12, 2.42), (s*1.9, CY-.1, 2.75), (s*3.6, CY+.1, 3.35), (s*5.2, CY+.5, 4.3), (s*6.2, CY+.9, 5.0)], 26), .135, 12, 'laiton', coul=OR)
    for p, q in (((s*1.0, CY-.12, 2.42), .19), ((s*3.6, CY+.1, 3.35), .19)): tour([(.12, -.05), (q, -.05), (q, .05), (.12, .05)], 14, 'laiton', p, coul=OR)
    c = (s*.62, CY+.55, 1.58); tour([(0, .05), (.15, .05), (.17, .03), (.17, -.02)], 18, 'laiton', c, coul=OR)

# ---------- barre, habitacle ----------
bo(0, -6.42, 1.95, .34, .26, .92, c=SOMBRE, sens='z'); bo(0, -6.42, 2.44, .42, .34, .08, c=CLAIR); bo(0, -6.42, 1.56, .5, .42, .12, c=CLAIR)
tour([(0, 0), (.16, 0), (.16, .05), (.13, .08), (.12, .16), (.15, .19), (.15, .24), (.06, .30), (0, .31)], 18, 'laiton', (.62, -6.35, 2.42), coul=OR); bo(.62, -6.35, 1.96, .22, .22, .92, c=SOMBRE, sens='z')
# ---------- soute à charbon, outils ----------
SX, SY = -2.05, 2.5
for x, l, y in ((SX, 1.5, SY-.62), (SX, 1.5, SY+.62)): bo(x, y, .36, l, .08, .72, c=VERNI, sens='x')
for x in (SX-.72, SX+.72): bo(x, SY, .36, .08, 1.24, .72, c=VERNI)
for x in (-.72, .72):
    for y in (-.62, .62): bo(SX+x, SY+y, .4, .13, .13, .82, 'laiton' if 0 else 'bois', SOMBRE, sens='z')
import bmesh
def caillou(p, r, c, mat='charbon', g=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); V = np.array([v.co for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); q = np.random.default_rng(g+int(abs(p[0]*977+p[1]*7919+p[2]*31))); V = V*(1+q.uniform(-.24, .2, (len(V), 1)))*q.uniform(.75, 1.2, 3)*r; return objet('caillou', V+np.array(p), F, mat, 'sommets', False, None, c)
for i in range(64): x, y = rng.uniform(-.6, .6), rng.uniform(-.5, .5); caillou((SX+x, SY+y, .50+.24*(1-(x/.62)**2)*(1-(y/.55)**2)+rng.uniform(-.05, .05)), rng.uniform(.10, .17), (.035, .035, .042, 1), g=i)
for i in range(7): caillou((SX+rng.uniform(.3, 1.15), SY+rng.choice([-1, 1])*rng.uniform(.75, .95), .05), rng.uniform(.04, .075), (.035, .035, .042, 1), g=90+i)

# ---------- lanternes ----------
LC, LM = [], []
def lampe(p, e, r=.06, c=(1, .55, .22), L=None, t='POINT'):
    l = bpy.data.lights.new('l', t); l.energy = e; l.color = c
    if t == 'POINT': l.shadow_soft_size = r
    o = bpy.data.objects.new('l', l); o.location = p; bpy.context.scene.collection.objects.link(o); (LC if L is None else L).append(o); return o
def lanterne(x, y, z, k=1., e=34):
    f = lambda q: [(a*k, b*k) for a, b in q]; tour(f([(0, 0), (.13, 0), (.15, .03), (.12, .06), (.11, .08)]), 8, 'laiton', (x, y, z), coul=OR); tour(f([(.12, .40), (.17, .42), (.13, .49), (.06, .55), (.05, .6), (0, .62)]), 8, 'laiton', (x, y, z), coul=OR)
    for a in np.arange(8)*pi/4+pi/8: tube([(x+.118*k*cos(a), y+.118*k*sin(a), z+.06*k), (x+.128*k*cos(a), y+.128*k*sin(a), z+.42*k)], .009*k, 4, 'laiton', coul=OR)
    tour(f([(.0, .09), (.045, .10), (.062, .17), (.05, .25), (.02, .33), (0, .36)]), 10, 'lueur', (x, y, z), coul=(1, .62, .26, 1)); lampe((x, y, z+.22*k), e, .09*k)
for s in (-1, 1):
    x = s*(larg(-9.6)-.1); tube([(x, -9.6, 2.5), (x, -9.62, 3.5), (x+s*.02, -9.72, 3.95), (x, -9.95, 4.1), (x, -10.2, 4.0)], .035, 7, 'fer', coul=(.09, .085, .08, 1)); lanterne(x, -10.2, 3.33, 1.05, 48)
    x = s*(larg(1.2)-.08); tube([(x, 1.2, 1.0), (x, 1.2, 2.15), (x-s*.1, 1.2, 2.35), (x-s*.32, 1.2, 2.38)], .028, 7, 'fer', coul=(.09, .085, .08, 1)); lanterne(x-s*.32, 1.2, 1.77, .92, 34)
lanterne(0, 11.72, 2.92, 1.35, 60)
lampe((0, CY+1.25, .8), 85, .3, (1, .36, .08))

# ---------- ballons, membrures, cordages ----------
BX, BZ, BL, BR = 7.5, 6.3, 10.2, 2.35; by = np.sort(np.r_[np.linspace(-1, 1, 39), [e*k+d for e in (-1, 1) for k in (.16, .34, .80) for d in (-.0012, .0012)]]); rb = lambda u: BR*(1-abs(u)**2.6)**.62
for s in (-1, 1):
    N = 12; A = np.linspace(0, 2*pi, N*6+1); P = [[(s*BX+rb(u)*(1+.05*abs(sin(a*N/2))**.8)*cos(a), u*BL, BZ+rb(u)*(1+.05*abs(sin(a*N/2))**.8)*sin(a)) for a in A] for u in by]
    V, F = grille(P); C = np.array([VERMILLON if (abs(u) > .80 or .16 < abs(u) < .34) else IVOIRE for u in by for a in A]); vers(objet('ballon', V, F, 'toile', 'carte', True, [(u*BL*.3, a*BR*.3) for u in by for a in A], C, 60), lambda q: (q.x-s*BX, 0, q.z-BZ))
    for e in (-1, 1): tour([(0, 1.5), (.03, 1.42), (.05, 1.15), (.13, .98), (.34, .80), (.62, .50), (.86, .10), (.90, .06), (.92, 0), (.88, -.05), (.7, -.05)], 24, 'laiton', (0, 0, 0), coul=OR).data.transform(Matrix.Translation((s*BX, e*BL*.93, BZ)) @ Matrix.Rotation(-e*pi/2, 4, 'X'))
    for u in (-.72, -.40, -.13, .13, .40, .72): r = rb(u)*1.03+.02; tube([(s*BX+r*cos(a), u*BL, BZ+r*sin(a)) for a in np.linspace(0, 2*pi, 41)], .035, 5, 'corde', coul=(.50, .38, .24, 1))
    for y in (-6.6, -2.4, 4.0):     # membrures : de la coque au ballon
        x0, z0 = flanc(y, .33); u = y/BL; r = rb(u)
        tube(courbe([(s*(x0-.05), y, z0), (s*(x0+1.3), y, z0+.02), (s*(BX-1.1), y, z0+.95), (s*(BX-.2), y, BZ-r-.8), (s*BX, y, BZ-r-.05)]), list(np.linspace(.16, .11, 18)), 8, 'bois', coul=SOMBRE)
        tube([(s*BX+(r+.06)*cos(a), y, BZ+(r+.06)*sin(a)) for a in np.linspace(pi*1.1, pi*1.9, 16)], .09, 7, 'bois', coul=SOMBRE); corde((s*larg(y), y, lisse(y)+.05), (s*(BX-r*.93), y, BZ-.6), .022); y1 = y+1.4*(-1 if y == -2.4 else 1); corde((s*larg(y1), y1, lisse(y1)+.05), (s*(BX-r*.8), y, BZ-1.3), .018)
    for e in (0, 1, 2):             # empennages en toile
        a = (pi/2, -pi/6 if s > 0 else pi+pi/6, -pi/2)[e]; d = np.array([cos(a), 0, sin(a)]); P = []
        for t in np.linspace(0, 1, 7): y0, y1 = -BL*.60-.5*t-1.9*t*.55, -BL*.93-1.35*t+.5*t*t; r = 1.55*(1-.2*t)*(1-t)*.9+t*(3.25); P.append([np.array([s*BX, y0+(y1-y0)*q, BZ])+d*(r-(.55*(1-t))*q) for q in np.linspace(0, 1, 5)])
        nappe(P, 'toile', VERMILLON); tube([p[0] for p in P], .045, 6, 'laiton', coul=OR); tube([p[-1] for p in P], .035, 6, 'laiton', coul=OR); tube(P[-1], .035, 6, 'laiton', coul=OR)
# gouvernail
P = [[(0, -10.35-q*(1.7-.5*abs(t-.5)), -2.4+4.6*t+.25*q) for q in np.linspace(0, 1, 5)] for t in np.linspace(0, 1, 9)]; nappe(P, 'toile', VERMILLON)
for p in (P[0], P[4], P[-1], [l[-1] for l in P], [l[0] for l in P]): tube(p, .05, 6, 'laiton', coul=OR)

# ---------- accessoires ----------
b = importe('wine_barrel_01', 'tonneau', 1500); k = importe('wooden_crate_02', 'caisse', 900); se = importe('wooden_bucket_01', 'seau', 700); print('tailles', [list(o['taille']) for o in (b, k, se)])
for x, y, z, r in ((2.75, 3.95, 0, .3), (2.05, 4.35, 0, 1.2), (-2.5, -8.9, 1.5, 0), (2.55, -8.8, 1.5, 2), (1.9, -9.45, 1.5, 1)): pose(b, 'tonneau', (x, y, z), r, .86/b['taille'][2])
for x, y, z, r, h in ((-2.72, 4.2, 0, .2, .7), (2.85, -1.6, 0, 1.4, .62), (-1.8, -9.35, 1.5, .5, .6)): pose(k, 'caisse', (x, y, z), r, h/k['taille'][2])
for x, y, z in ((2.95, 3.2, 0), (2.72, 2.98, 0), (-1.45, -3.75, 0)): pose(se, 'seau', (x, y, z), x, .36/se['taille'][2])
for o in (b, k, se): bpy.data.objects.remove(o)
def rouleau(x, y, z, r=.26, n=4):
    for j in range(n): tube([(x+(r-.03*(j % 2))*cos(a), y+(r-.03*(j % 2))*sin(a), z+.03+.052*j) for a in np.linspace(0, 2*pi, 19)], .03, 5, 'corde', coul=(.55, .42, .26, 1))
rouleau(-2.95, -2.3, 0, .3, 3); rouleau(-2.9, 1.35, 0, .2, 4); rouleau(1.3, 9.0, .75, .24); rouleau(-2.6, -7.4, 1.5, .22, 5)

# ---------- pièces mobiles : exportées à part, autour de leur axe ----------
MOB = {}
def mobile(nom, f):
    n = len(OBJ); f(); L = OBJ[n:]; del OBJ[n:]; MOB[nom] = L
def roue():
    tube([(.40*cos(a), 0, .40*sin(a)) for a in np.linspace(0, 2*pi, 33)], .032, 8, 'bois', coul=VERNI); tube([(.34*cos(a), .0, .34*sin(a)) for a in np.linspace(0, 2*pi, 33)], .014, 6, 'laiton', coul=OR)
    for a in np.arange(8)*pi/4: tube([(r*cos(a), 0, r*sin(a)) for r in (.05, .2, .36, .43, .52, .60)], [.016, .024, .018, .017, .026, .014], 7, 'bois', coul=VERNI)
    o = tour([(0, -.09), (.06, -.085), (.09, -.04), (.09, .04), (.06, .085), (0, .09)], 16, 'laiton', coul=OR); o.data.transform(Matrix.Rotation(pi/2, 4, 'X'))
def helice():
    o = tour([(0, .34), (.10, .26), (.17, .1), (.17, -.12), (.0, -.14)], 16, 'laiton', coul=OR); o.data.transform(Matrix.Rotation(pi/2, 4, 'X'))
    for a in np.arange(3)*2*pi/3:
        P = []
        for t in np.linspace(0, 1, 9): r = .12+1.75*t; l = .20+.32*sin(pi*min(1, t*1.05))**.8*(1-.25*t); tw = .95-.62*t; P.append([Vector((r, -q*l*sin(tw), q*l*cos(tw))) for q in np.linspace(-1, 1, 5)])
        P = [[tuple(Matrix.Rotation(-a, 3, 'Y') @ v) for v in l] for l in P]; nappe(P, 'bois', VERNI, 'sommets')
def canon():                         # l'axe de tir est +y, pivot à l'origine
    o = tour([(0, -.62), (.07, -.60), (.10, -.55), (.07, -.50), (.17, -.44), (.21, -.38), (.21, -.10), (.235, -.08), (.235, .0), (.185, .03), (.165, .62), (.19, .65), (.19, .72), (.15, .75), (.135, 1.28), (.18, 1.36), (.20, 1.44), (.17, 1.47), (.10, 1.45), (.095, 1.0)], 24, 'laiton', coul=OR); o.data.transform(Matrix.Rotation(-pi/2, 4, 'X'))
    for s in (-1, 1): tube([(s*.10, -.50, -.05), (s*.22, -.72, -.02), (s*.24, -.92, .05)], [.022, .022, .03], 7, 'bois', coul=VERNI); bo(s*.27, .0, -.12, .07, .3, .5, 'fer', (.10, .095, .09, 1))
    tour([(.03, .19), (.03, .30), (.055, .30), (.055, .33), (.03, .33)], 10, 'laiton', coul=OR)
def affut(): tour([(0, 0), (.42, 0), (.42, .07), (.30, .13), (.17, .22), (.14, .55), (.20, .62), (.34, .66), (.34, .72), (0, .72)], 24, 'laiton', coul=OR)
mobile('roue', roue); mobile('helice', helice); mobile('canon', canon); mobile('affut', affut)

COUL = dict(bois=(.36, .20, .10), peint=(.04, .16, .18), laiton=(.62, .42, .18), fer=(.1, .1, .1), toile=(.62, .45, .32), corde=(.5, .38, .24), charbon=(.03, .03, .03), lueur=(.8, .5, .2), braises=(.8, .3, .1), tonneau=(.3, .17, .09), caisse=(.36, .24, .13), seau=(.33, .22, .13))
MAT = {}
def matiere(n):
    if n in MAT: return MAT[n]
    m = MAT[n] = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8 if n not in ('laiton',) else .35; b.inputs['Base Color'].default_value = (*COUL[n], 1); b.inputs['Metallic'].default_value = 1 if APERCU and n == 'laiton' else 0
    if n in ('lueur', 'braises'): b.inputs['Emission Color'].default_value = (1, .5, .15, 1); b.inputs['Emission Strength'].default_value = 6 if APERCU else 0
    if n in ('peint', 'toile', 'bois'):
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'teinte'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (.62, .55, .48, 1) if n == 'bois' else (1, 1, 1, 1); nt.links.new(a.outputs[0], mx.inputs[6]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m
APERCU = sys.argv[1] == 'apercu'
for o, m, _ in OBJ+[q for l in MOB.values() for q in l]: o.data.materials.clear(); o.data.materials.append(matiere(m)); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons))
print('triangles', {k: sum(len(p.vertices)-2 for o, _, m in OBJ if m == k for p in o.data.polygons) for k in ('carte', 'sommets')}, 'mobiles', {n: sum(len(p.vertices)-2 for o, _, _ in l for p in o.data.polygons) for n, l in MOB.items()})
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.max_bounces = 4
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
if APERCU:
    for n, l in MOB.items():
        T_ = {'roue': [Matrix.Translation((0, -6.65, 2.5))], 'helice': [Matrix.Translation((s*BX, -BL-1.1, BZ)) for s in (-1, 1)], 'canon': [Matrix.Translation((0, 7.9, 1.72))], 'affut': [Matrix.Translation((0, 7.9, .75))]}[n]
        for t in T_:
            for o, _, _ in l: q = bpy.data.objects.new('m', o.data); q.matrix_world = t; S.collection.objects.link(q)
        for o, _, _ in l: o.hide_render = True
    bg.inputs[0].default_value = (.36, .42, .62, 1); bg.inputs[1].default_value = .7; s = lampe((0, 0, 30), 4.5, .02, (1, .66, .38), LM, 'SUN'); s.rotation_euler = Vector((-.75, -.5, -.5)).to_track_quat('-Z', 'Y').to_euler()
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera = c; S.cycles.samples = 14; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 800, 450
    V = (((22, 16, 9), (0, 0, 2.5), 32), ((.9, -9.6, 4.0), (0, 4, 1.5), 22), ((1.2, 5.9, 2.7), (-.3, -4, .8), 22), ((-1.8, 1.2, 1.9), (.5, 9, 1.4), 22))
    for i in ([int(sys.argv[2])] if len(sys.argv) > 2 else range(4)): p, q, f = V[i]; c.data.lens = f; c.location = p; c.rotation_euler = (Vector(q)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = os.environ['SORTIE']+f'/v{i}.png'; bpy.ops.render.render(write_still=True)
else:
    import cuisson, json
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1
    for l in MOB.values():
        for o, _, _ in l: o.hide_render = True
    # le ciel est une lumière « froide » : on l'éteint pendant la cuisson des lanternes
    g0 = cuisson.groupe
    def groupe(l, vis): g0(l, vis); bg.inputs[1].default_value = 1.0 if (l is LM and vis) else 0.0 if (l is LM) else bg.inputs[1].default_value
    cuisson.groupe = groupe; cuisson.cuire(OBJ, LC, LM, int(sys.argv[2]), int(sys.argv[3]), COUL)
    G = {}                           # mobiles : occlusion propre
    w.light_settings.distance = .8; S.cycles.samples = 64
    for o in S.objects: o.hide_render = True
    for n, l in MOB.items():
        o = cuisson.fusion([q for q, _, _ in l], n); o.hide_render = False; at = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); D = cuisson.lire(o); o.hide_render = True
        for i, mt in enumerate(o.data.materials):
            s = D['m'] == i
            if s.any(): G[n+'.'+mt.name.split('.')[0]] = {k: v[s] for k, v in D.items()}
    P = np.vstack([cuisson.axe(D['p']) for D in G.values()]); lo, hi = P.min(0), P.max(0); u8, n8 = cuisson.u8, cuisson.n8
    H = {n: dict(position=cuisson.q16(cuisson.axe(D['p']), lo, hi), normal=n8(cuisson.axe(D['n'])), uv=np.clip(np.round(D['uv_uv']*1024), -32768, 32767).astype(np.int16), teinte=u8(D['c_teinte']*[.25, .25, .2, 1]), cuit=u8(np.sqrt(np.clip(np.hstack([D['c_ao'][:, :3]*0, D['c_ao'][:, :1]]), 0, 1)))) for n, D in G.items()}
    cuisson.ecrire(cuisson.SORTIE+'/mobiles.bin', H, dict(lo=lo.tolist(), hi=hi.tolist(), max=[1, 1]))
