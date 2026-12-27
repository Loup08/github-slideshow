"""Arbres, plantes, rochers, bases abandonnées, objets de l'établi : géométrie, couleurs et occlusion aux sommets.
PH=… SORTIE=… python nature.py [apercu]      Repère Blender : z en haut. Dans le jeu : (x, z, -y)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bpy, bmesh, numpy as np, cuisson
from mathutils import Vector, Matrix, noise
from cuisson import u8, n8, axe, q16
SO = os.environ['SORTIE']; rng = np.random.default_rng(8)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
i16 = lambda u: np.clip(np.round(u*1024), -32768, 32767).astype(np.int16)
def sortir(nom, X):
    P = np.vstack([axe(D['p']) for D in X.values()]); lo, hi = P.min(0), P.max(0)
    cuisson.ecrire(f'{SO}/{nom}.bin', {n: dict(position=q16(axe(D['p']), lo, hi), normal=n8(axe(D['n'])), uv=i16(D['uv']), teinte=u8(np.hstack([np.sqrt(np.clip(D['t'][:, :3], 0, 1)), D['t'][:, 3:]])), ao=u8(D['ao'])) for n, D in X.items()}, dict(lo=lo.tolist(), hi=hi.tolist(), max=[1, 1]))
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# ================= végétation : écrite directement en triangles =================
class Mail:                          # ao = (occlusion, souplesse au vent, phase, -)
    def __init__(s): s.p, s.n, s.uv, s.t, s.ao = [], [], [], [], []
    def quad(s, P, N, U, T, A):      # 4 coins
        i = [0, 1, 2, 0, 2, 3]; s.p.append(np.asarray(P, float)[i]); s.n.append(np.asarray(N, float)[i]); s.uv.append(np.asarray(U, float)[i]); s.t.append(np.asarray(T, float)[i]); s.ao.append(np.asarray(A, float)[i])
    def d(s): return dict(p=np.vstack(s.p), n=unit(np.vstack(s.n)), uv=np.vstack(s.uv), t=np.vstack(s.t), ao=np.clip(np.vstack(s.ao), 0, 1))
def branche(M, pts, R, n, vent, t=(1, 1, 1, 1), ao=(.55, 1.)):
    pts = [np.array(p, float) for p in pts]; u = None; A = []; L = 0
    for i, p in enumerate(pts):
        d = unit(pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]); u = unit(np.cross(d, [.13, .97, .2])) if u is None else unit(u-d*(u@d)); w = np.cross(d, u); L += np.linalg.norm(p-pts[i-1]) if i else 0
        A.append([(p+(u*cos(a)+w*sin(a))*R[i], u*cos(a)+w*sin(a), (k/n*max(1, round(R[0]*7)), L*.55)) for k in range(n+1) for a in [2*pi*k/n]])
    for i in range(len(pts)-1):
        for k in range(n):
            q = (A[i][k], A[i][k+1], A[i+1][k+1], A[i+1][k]); v = (vent[i], vent[i], vent[i+1], vent[i+1]); o = [ao[0]+(ao[1]-ao[0])*min(1, x[0][2]/1.2) for x in q]; M.quad([x[0] for x in q], [x[1] for x in q], [x[2] for x in q], [t]*4, [(o[j], v[j], .5, 1) for j in range(4)])
def carte(M, c, n, up, s, case, N, T, A):
    n = unit(np.asarray(n, float)); r = unit(np.cross(up, n)+1e-6); h = np.cross(n, r); u0, v0 = (case % 2)*.5, .5-(case//2)*.5; e = .006
    P = [c+(-r-h)*s, c+(r-h)*s, c+(r+h)*s, c+(-r+h)*s]; M.quad(P, [N(p) for p in P], [(u0+e, v0+e), (u0+.5-e, v0+e), (u0+.5-e, v0+.5-e), (u0+e, v0+.5-e)], [T]*4, [A(p) for p in P])
def houppe(M, c, r, n, s, case, C, H, pied=0.0, plat=.8):
    """boule de feuillage : cartes tournées dans tous les sens, normales de la grande boule → lumière douce"""
    for i in range(n):
        d = unit(rng.normal(size=3)); d[2] = abs(d[2])*.9-.25 if rng.random() < .75 else d[2]; d = unit(d); q = r*rng.uniform(.62, 1.0); p = np.array(c)+d*q*[1, 1, plat]; nn = unit(d*.7+rng.normal(size=3)*.55); g = rng.uniform(.80, 1.14); ph = rng.random()
        N = lambda x: unit((x-np.array(c))*[1, 1, 1/plat]*.75+(x-C)*.45+np.array([0, 0, .35])); oc = lambda x: np.clip(.42+.36*(x[2]-c[2])/r+.38*np.linalg.norm((x-C)/H)-.05, .22, 1)
        carte(M, p, nn, unit(rng.normal(size=3)), s*rng.uniform(.8, 1.2), case, N, (min(1, g*.86), min(1, g*.86), min(1, g*.80), 1), lambda x: (oc(x), .55+.45*min(1, np.linalg.norm(x-np.array(c))/r), ph, 1))
G = {}
def feuillu(nom, h, seed, nb, case, etale=1.0, penche=.3, dens=44, tc=.62):
    global rng; rng = np.random.default_rng(seed); Tr, Fe, Lo = Mail(), Mail(), Mail(); a0 = rng.uniform(0, 6); x = lambda t: np.array([penche*sin(t*2.2)*cos(a0), penche*sin(t*2.2)*sin(a0), h*.62*t]); T = np.linspace(0, 1, 8)
    branche(Tr, [x(t)-np.array([0, 0, .5*(t == 0)]) for t in T], [.34*h/6*(1-.62*t)+(.20*h/6 if t == 0 else 0) for t in T], 9, [.10*t*t for t in T])
    for k in range(5): a = a0+k*1.257+.3; branche(Tr, [(cos(a)*.18, sin(a)*.18, .42), (cos(a)*.42*h/6, sin(a)*.42*h/6, .10), (cos(a)*.85*h/6, sin(a)*.85*h/6, -.18)], [.13*h/6, .10*h/6, .03], 5, [0, 0, 0])
    C = x(1)+np.array([0, 0, h*.12]); H = np.array([h*.40*etale, h*.40*etale, h*.30]); B = [(C+np.array([0, 0, h*.13]), h*.21)]
    for k in range(nb): a = a0+k*2*pi/nb+rng.uniform(-.3, .3); z = rng.uniform(-.10, .13)*h; e = h*(.27+.05*rng.random())*etale; B.append((C+np.array([cos(a)*e, sin(a)*e, z]), h*rng.uniform(.145, .19)))
    for k, (c, r) in enumerate(B):
        t0 = .55+.4*rng.random() if k else 1; p0 = x(t0); m = p0*.45+c*.55-np.array([0, 0, .10*h*.5]); branche(Tr, [p0, p0*.75+m*.25, m, c], [.12*h/6, .095*h/6, .07*h/6, .02], 5, [.10, .14, .25, .5]); etat = rng.bit_generator.state
        houppe(Fe, c, r, dens, h*.093, case, C, H, plat=.82); rng.bit_generator.state = etat; houppe(Lo, c, r, max(6, dens//4), h*.15, case, C, H, plat=.82)
    G[nom+'.tronc'], G[nom+'.feuilles'], G[nom+'.loin'] = Tr.d(), Fe.d(), Lo.d()
feuillu('chene', 6.6, 3, 7, 0); feuillu('hetre', 7.8, 12, 6, 0, .82, .2); feuillu('cerisier', 5.4, 21, 7, 1, 1.18, .55, 46)
def pin(nom, h, seed, et):
    global rng; rng = np.random.default_rng(seed); Tr, Fe, Lo = Mail(), Mail(), Mail(); T = np.linspace(0, 1, 7); branche(Tr, [(.12*sin(t*3), .1*sin(t*2+1), h*t-.4*(t == 0)) for t in T], [.25*h/8*(1-.92*t)+.12*(t == 0) for t in T], 8, [.35*t*t for t in T])
    for e in range(et):
        t = e/(et-1); z = h*(.20+.77*t); L = h*.255*(1-t)**.85+.35; n = int(10-5*t)
        for k in range(n):
            a = k*2*pi/n+e*1.1+rng.uniform(-.2, .2); d = np.array([cos(a), sin(a), 0]); ch = .32+.30*(1-t)+rng.uniform(-.08, .08); ax = unit(d-np.array([0, 0, ch])); w = np.array([-sin(a), cos(a), 0]); c0 = np.array([.12*sin(t*3), .1*sin(t*2+1), z+rng.uniform(-.12, .12)*h/8]); g = rng.uniform(.74, .92); ph = rng.random(); l = L*rng.uniform(.88, 1.1)
            for M, q, ok in ((Fe, .46, True), (Lo, .62, k % 2 == 0)):
                if not ok: continue
                P = [c0-w*l*q*.5, c0+w*l*q*.5, c0+ax*l+w*l*q, c0+ax*l-w*l*q]; P[2][2] -= .10*l; P[3][2] -= .10*l; u0, v0, e_ = 0, 0, .006; N = [unit(d*.45+np.array([0, 0, .85])+s*w*.35) for s in (-1, 1, 1, -1)]
                M.quad(P, N, [(u0+.13, v0+e_), (u0+.37, v0+e_), (u0+.5-e_, v0+.5-e_), (u0+e_, v0+.5-e_)], [(g, g, g*.95, 1)]*4, [(.34+.2*t, .3*t, ph, 1)]*2+[(.92, .35+.3*t, ph, 1)]*2)
    G[nom+'.tronc'], G[nom+'.feuilles'], G[nom+'.loin'] = Tr.d(), Fe.d(), Lo.d()
pin('pin', 9.0, 5, 13); pin('sapin', 6.2, 6, 10)
def mort():
    global rng; rng = np.random.default_rng(9); Tr = Mail(); T = np.linspace(0, 1, 8); f = lambda t: np.array([.5*sin(t*2.4), .3*sin(t*3.1), 4.6*t]); branche(Tr, [f(t)-np.array([0, 0, .4*(t == 0)]) for t in T], [.26*(1-.85*t)+.1*(t == 0) for t in T], 8, [0]*8)
    for k in range(9): t = .35+.6*k/9; a = k*2.4; p = f(t); L = 1.7*(1.15-t); d = np.array([cos(a), sin(a), .7]); branche(Tr, [p, p+d*L*.4+[0, 0, .05], p+d*L+[rng.uniform(-.2, .2), rng.uniform(-.2, .2), .3]], [.09*(1.1-t), .06*(1.1-t), .012], 5, [0, 0, 0])
    G['mort.tronc'] = Tr.d()
mort()
def buisson(nom, seed, case, r=.62):
    global rng; rng = np.random.default_rng(seed); M = Mail(); C = np.array([0, 0, r*.4])
    for k in range(4): a = k*1.6; houppe(M, np.array([cos(a)*r*.5*(k > 0), sin(a)*r*.5*(k > 0), r*(.55-.12*(k > 0))]), r*.62, 17, r*.42, case, C, np.array([r*1.2]*2+[r]), plat=.8)
    G[nom+'.feuilles'] = M.d()
buisson('buisson', 31, 0); buisson('rosier', 32, 1, .5)
def fougere():
    global rng; rng = np.random.default_rng(7); M = Mail()
    for k in range(9):
        a = k*2*pi/9+rng.uniform(-.2, .2); d, w = np.array([cos(a), sin(a), 0]), np.array([-sin(a), cos(a), 0]); L = rng.uniform(.62, .9); n = 5; e = rng.uniform(.55, .95); f = lambda t: d*L*t*(.55+.35*t)+np.array([0, 0, L*(e*t*1.5-1.35*t*t*e)+.02]); g = rng.uniform(.75, 1); ph = rng.random()
        for i in range(n):
            t0, t1 = i/n, (i+1)/n; P = [f(t0)-w*.17, f(t0)+w*.17, f(t1)+w*.17, f(t1)-w*.17]; M.quad(P, [d*.25+np.array([0, 0, 1])]*4, [(.506, .004+.49*t0), (.994, .004+.49*t0), (.994, .004+.49*t1), (.506, .004+.49*t1)], [(g, g, g*.9, 1)]*4, [(.35+.65*t0, t0*.8, ph, 1)]*2+[(.35+.65*t1, t1*.8, ph, 1)]*2)
    G['fougere.feuilles'] = M.d()
fougere()
print({k: len(v['p'])//3 for k, v in G.items()}, flush=True); sortir('flore', G)

# ================= objets : modelés dans Blender, ombre propre cuite =================
rng = np.random.default_rng(3); H = {}; PLAN = {}
# alpha de la teinte : 1 = mat, .75 = bois veiné, .65 = pierre moussue, .5 = laiton, .4 = toile, .2 = lumineux. Groupes « .scan » : planche photographique
B1, B2, B3, GR = (.62, .40, .23, .75), (.30, .19, .12, .75), (.86, .62, .38, .75), (.42, .37, .32, .75); LA, NO, ST, FE = (1, 1, 1, .5), (.05, .05, .055, 1), (.62, .58, .50, .65), (.26, .17, .12, 1)
def bo(cx, cy, cz, lx, ly, lz, c=B1, sens='y', ch=.012, rz=0, rx=0, ry=0):
    h = np.array([lx, ly, lz])/2; e = min(ch, *(h*.45)); V = [np.array([h[i]-(0 if i == a else e) for i in range(3)])*[sx, sy, sz] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1) for a in range(3)]
    m = bpy.data.meshes.new('b'); bm = bmesh.new(); [bm.verts.new(v) for v in V]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.dissolve_limit(bm, angle_limit=.02, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    k = rng.uniform(.82, 1.12); o = objet('p', [v.co for v in m.vertices], [tuple(p.vertices) for p in m.polygons], 'x', 'sommets', False, None, (min(1, c[0]*k), min(1, c[1]*k), min(1, c[2]*k), c[3])); l = o.data.uv_layers['uv']; d = rng.uniform(0, 9, 2); g = 'xyz'.index(sens)
    for p in o.data.polygons:
        n = max(range(3), key=lambda i: abs(p.normal[i])); r = [i for i in range(3) if i not in (g, n)] or [[i for i in range(3) if i != g][0]]
        for i in p.loop_indices: v = o.data.vertices[o.data.loops[i].vertex_index].co; l.data[i].uv = ((v[g] if n != g else v[(g+1) % 3])*.42+d[0], v[r[0]]*.42+d[1])
    o.data.transform(Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')); return o
T = lambda prof, n, c=(0, 0, 0), col=LA, **k: tour(prof, n, 'x', c, coul=col, **k)
tu = lambda pts, r, col=LA, n=7, **k: tube(pts, r, n, 'x', coul=col, **k)
def drap(P, col, seuil=60): return objet('d', *grille(P), 'x', 'sommets', True, None, col, seuil)
def caillou(c, r, col=ST, k=(1, 1, 1), g=0, sub=3, dur=.32):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); V = np.array([v.co for v in bm.verts]); F = [[v.index for v in q.verts] for q in bm.faces]; bm.free()
    for i, v in enumerate(V):
        q = Vector(v)*1.1+Vector((g*7.3, g*3.1, 0)); V[i] = v*(1+dur*noise.noise(q)+dur*.5*noise.noise(q*2.7)+.04*noise.noise(q*7))
    q = np.random.default_rng(g)
    for _ in range(7): n = unit(q.normal(size=3)); s = V@n; m = s > .74; V[m] -= np.outer(s[m]-.74, n)*.88      # facettes cassées
    return objet('c', V*np.array(k)*r+np.array(c), F, 'x', 'sommets', True, None, col, 38)
def lanterne(x, y, z, k=1.):
    f = lambda q: [(a*k, b*k) for a, b in q]; T(f([(0, 0), (.13, 0), (.15, .03), (.12, .06), (.11, .08)]), 8, (x, y, z)); T(f([(.12, .40), (.17, .42), (.13, .49), (.06, .55), (.05, .6), (0, .62)]), 8, (x, y, z))
    for a in np.arange(8)*pi/4+pi/8: tu([(x+.118*k*cos(a), y+.118*k*sin(a), z+.06*k), (x+.128*k*cos(a), y+.128*k*sin(a), z+.42*k)], .009*k, n=4)
    T(f([(.0, .09), (.045, .10), (.062, .17), (.05, .25), (.02, .33), (0, .36)]), 10, (x, y, z), (1, .62, .26, .2))
TUI = {}
def scan(nom, tris, loc=(0, 0, 0), rz=0, k=1., rx=0, noeuds=None, src=None):      # modèle photographié, uv déplacées dans la planche
    o = importe(nom, 'x', tris, noeuds=noeuds) if src is None else src
    if src is None:
        i = TUI.setdefault(nom, len(TUI)); l = o.data.uv_layers['uv']; n = len(l.data); a = np.zeros(n*2); l.data.foreach_get('uv', a); a = a.reshape(-1, 2) % 1.0; a = a*.246+.002+np.array([i % 4, 3-i//4])*.25; l.data.foreach_set('uv', a.ravel())
        for c in list(o.data.color_attributes): o.data.color_attributes.remove(c)
        c = o.data.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.tile([1, 1, 1, .85], len(o.data.vertices)))
    pose(o, 'x', loc, rz, k, rx=rx); return o
def piece(nom, f, dist=.8):
    n = len(OBJ); f(); L = [o for o, _, _ in OBJ[n:]]; del OBJ[n:]; H[nom] = (cuisson.fusion(L, nom), dist); return H[nom]

# --- à bord ---
PLK = 1.6
def plancher():
    for i in range(5): bo(-.64+.32*i, 0, -.03, .312, 1.59, .06, B3 if i % 2 else (.78, .55, .33, .75))
    for y in (-.6, .6): bo(0, y, -.14, 1.58, .12, .16, B2, 'x')
    for x in (-.66, .66):
        for y in (-.6, .6): T([(0, .012), (.02, .008), (.024, 0)], 7, (x, y, 0))
def barriere():                      # le long de x, au bord y = +.8
    for x in (-.74, 0, .74): bo(x, .74, .5, .09, .09, 1.0, B2, 'z')
    bo(0, .74, 1.02, 1.6, .13, .07, B3, 'x'); tu([(-.8, .74, .62), (0, .74, .60), (.8, .74, .62)], .018, (.62, .47, .28, 1), 6); tu([(-.8, .74, .32), (0, .74, .30), (.8, .74, .32)], .018, (.62, .47, .28, 1), 6)
def etabli():                        # 1,5 m le long de x, on se place en y négatif
    for x in (-.66, .66):
        for y in (-.24, .24): bo(x, y, .40, .10, .10, .80, B2, 'z')
    for i in range(3): bo(0, -.24+.24*i, .84, 1.56, .232, .08, (B3, B1, B3)[i], 'x')
    bo(0, 0, .26, 1.36, .5, .05, B1, 'x'); bo(0, .33, 1.30, 1.5, .04, .86, B1, 'x')
    for x in (-.71, .71): bo(x, .33, 1.32, .08, .08, .98, B2, 'z')
    scan('bench_vice_01', 900, (-.52, -.14, .88), 0, .9, noeuds=('bench_vice_frame', 'bench_vice_clamp', 'bench_vice_dial', 'bench_vice_bar')); scan('metal_toolbox', 700, (.45, -.02, .285), .2); h = scan('cross_pein_hammer', 260, (.18, -.12, .90), 1.2, 1.2, pi/2); scan('hatchet', 260, (.30, .29, 1.18), 0, 1.35); scan('picke_dirty_01', 380, (-.42, .29, .93), 0, .72)
    tu([(.02, .30, 1.62), (.02, .24, 1.62), (.02, .22, 1.52)], .010, NO, 5); lanterne(.62, .20, 1.36, .62); tu([(.62, .32, 1.80), (.62, .20, 1.80), (.62, .20, 1.74)], .012, NO, 5)
    drap([[(-.02+q*.24, -.02+t*.30, .885+.004*sin(q*5+t*7)) for q in np.linspace(-1, 1, 7)] for t in np.linspace(-.6, .6, 5)], (.80, .70, .50, 1))
    for q in (-.10, .02, .12): bo(q, 0, .892, .008, .28, .004, (.10, .22, .30, 1))
def coffre_bas(): scan('treasure_chest', 900, (0, 0, 0), 0, 1, noeuds=('bottom', 'handle', 'lock'))
def coffre_haut(): scan('treasure_chest', 600, (0, 0, 0), 0, 1, noeuds=('lid',))
def lampadaire(): bo(0, 0, .9, .10, .10, 1.8, B2, 'z'); T([(.0, 0), (.16, 0), (.14, .06), (.07, .10)], 12); tu([(0, 0, 1.72), (0, -.05, 1.98), (0, -.24, 2.06), (0, -.34, 1.98)], .022, NO, 6); lanterne(0, -.34, 1.34, 1.0)
def filet():                         # au bord y = +.8, tendu vers l'extérieur
    for x in (-.7, .7): bo(x, .75, .45, .10, .10, .9, B2, 'z'); tu([(x, .75, .85), (x*1.15, 1.7, 1.15), (x*1.25, 2.6, 1.05)], .035, B2, 6)
    P = [[(x*(1+.25*t), .8+1.8*t, .75+.35*t-.95*sin(pi*t)**.8*(1-.55*x*x)) for x in np.linspace(-.72, .72, 9)] for t in np.linspace(0, 1, 11)]
    for l in P: tu(l, .011, (.72, .58, .36, 1), 4)
    for k in range(9): tu([l[k] for l in P], .011, (.72, .58, .36, 1), 4)
def mat_eol():
    T([(0, 0), (.26, 0), (.24, .08), (.12, .14)], 14); bo(0, 0, 1.45, .16, .16, 2.9, B2, 'z', .03)
    for a in (0, pi/2, pi, 3*pi/2): tu([(cos(a)*.08, sin(a)*.08, .7), (cos(a)*.42, sin(a)*.42, .04)], .03, B1, 6)
    bo(0, 0, 2.95, .26, .62, .24, B1); T([(0, -.05), (.05, -.04), (.05, .1)], 10, (0, -.31, 2.95)); drap([[(0, .30+.62*t, 2.95+q*(.10+.24*t)) for q in (-1, 0, 1)] for t in np.linspace(0, 1, 4)], (.60, .075, .035, .4))
def pale_eol():                      # tourne autour de y
    o = T([(0, .12), (.07, .08), (.09, 0), (.0, -.03)], 12); o.data.transform(Matrix.Rotation(pi/2, 4, 'X'))
    for k in range(6):
        a = k*pi/3; R = Matrix.Rotation(-a, 3, 'Y'); tu([R @ Vector((0, 0, z)) for z in (.05, .6, 1.08)], .018, B2, 5); drap([[R @ Vector((.03+.30*(.35+.65*t)*q, -.10*q, .22+.84*t)) for q in np.linspace(0, 1, 4)] for t in np.linspace(0, 1, 5)], (.86, .76, .58, .4) if k % 2 else (.60, .075, .035, .4))
def voile():                         # mât et voile triangulaire gonflée vers -y (l'avant du jeu est +y)
    T([(0, 0), (.24, 0), (.2, .08), (.1, .13)], 14); tu([(0, 0, 0), (0, 0, 1.7), (0, 0, 3.35)], [.075, .065, .04], B2, 9); tu([(-.72, 0, .85), (.72, 0, .85)], .035, B2, 7)
    drap([[((-.70+1.4*q)*(1-t*.93), .55*sin(pi*q)*sin(pi*min(1, t*1.05+.06))**.7*(1-t*.4), .92+2.3*t) for q in np.linspace(0, 1, 9)] for t in np.linspace(0, 1, 11)], (.86, .76, .58, .4)); 
    for s in (-1, 1): tu([(s*.70, 0, .92), (s*.03, 0, 3.25)], .012, (.62, .47, .28, 1), 4); tu([(s*.72, 0, .85), (s*.6, -.3, .02)], .010, (.62, .47, .28, 1), 4)
def jardin():
    scan('planter_box_01', 500, (0, 0, 0), 0, 1.35); bo(0, 0, .50, 1.05, .42, .04, (.07, .045, .03, 1))
def hamac():
    for s in (-1, 1): bo(s*.74, 0, .62, .10, .10, 1.24, B2, 'z', ry=s*.10)
    drap([[(-.72+1.44*t, (q-.5)*.72*(1-.55*abs(2*t-1)**2.2), 1.08-.62*(1-(2*t-1)**2)+.32*(2*q-1)**2*(1-(2*t-1)**2)) for q in np.linspace(0, 1, 9)] for t in np.linspace(0, 1, 15)], (.72, .22, .10, .4))
    for s in (-1, 1):
        for q in (-.12, 0, .12): tu([(s*.70, q*1.2, 1.08), (s*.79, 0, 1.16)], .008, (.62, .47, .28, 1), 4)
def table_(): T([(0, 0), (.30, 0), (.27, .05), (.07, .10), (.06, .62), (.16, .68)], 16, col=B2); T([(0, .74), (.16, .74), (.30, .74), (.42, .74), (.50, .74), (.52, .72), (.52, .69), (0, .68)], 26, col=(.60, .40, .22, 1)); lanterne(.16, .1, .74, .45); T([(0, .01), (.05, .01), (.055, .10), (.045, .10), (.04, .03), (0, .03)], 12, (-.2, -.1, .74)); [T([(0, 0), (.17, 0), (.15, .04), (.06, .08), (.06, .36), (.17, .40), (.18, .44), (0, .45)], 14, (x, y, 0), B1) for x, y in ((-.62, .25), (.55, -.42))]
def drapeau(): T([(0, 0), (.2, 0), (.17, .06), (.08, .1)], 12); tu([(0, 0, 0), (0, 0, 2.9)], [.045, .025], B2, 8); T([(0, .12), (.04, .08), (.05, 0), (0, -.03)], 10, (0, 0, 2.95))
def passerelle():                    # un mètre le long de x
    for s in (-1, 1): bo(0, s*.52, -.05, 1.0, .08, .12, B2, 'x')
    for i in range(4): bo(-.375+.25*i, 0, .02, .238, 1.12, .045, B3, 'y')
def ponton():                        # x de 0 (mer) à -8 (terre)
    for i in range(26): bo(-.16-.315*i, rng.uniform(-.03, .03), 0, .30, 2.5*rng.uniform(.96, 1.03), .07, GR if i % 3 else (.50, .43, .36, .75), 'y', rz=rng.uniform(-.015, .015))
    for y in (-.9, .9): bo(-4.1, y, -.12, 8.2, .16, .18, B2, 'x')
    for x in (-.35, -3.0, -5.6):
        for s in (-1, 1): tu([(x, s*1.32, -2.6), (x, s*1.32, .95 if x > -1 else .55)], .11, B2, 9); tu([(x, s*1.3, -.5), (x-2.2, s*.9, -2.4)], .07, B2, 6)
        for z in (.30, .38, .46): tu([(x+.13*cos(a), 1.32+.13*sin(a), z) for a in np.linspace(0, 2*pi, 13)], .035, (.62, .47, .28, 1), 5)
    tu([(-.35, 1.32, .95), (-.35, 1.32, 2.1), (-.35, 1.1, 2.25)], .05, B2, 7); lanterne(-.35, 1.0, 1.62, .9)
def epavette():                      # caisse qui flotte sous un petit ballon
    k = importe('wooden_crate_02', 'x', 700); bpy.data.objects.remove(k)
    bo(0, 0, -.02, .62, .62, .06, B2, 'x'); [bo(0, s*.29, .24, .62, .05, .46, B1, 'x') for s in (-1, 1)]; [bo(s*.29, 0, .24, .05, .54, .46, B1, 'y') for s in (-1, 1)]; [bo(-.2+.2*i, 0, .49, .19, .64, .04, B3, 'y') for i in range(3)]
    for x in (-1, 1):
        for y in (-1, 1): bo(x*.30, y*.30, .24, .07, .07, .54, B2, 'z'); tu([(x*.28, y*.28, .5), (x*.17, y*.17, 1.15), (x*.30, y*.30, 1.62)], .010, (.62, .47, .28, 1), 4)
    N = 8; A = np.linspace(0, 2*pi, 41); P = [[(r*(1+.05*abs(sin(a*N/2)))*cos(a), r*(1+.05*abs(sin(a*N/2)))*sin(a), z) for a in A] for r, z in ((.05, 1.10), (.16, 1.16), (.40, 1.48), (.55, 1.86), (.52, 2.22), (.32, 2.50), (.10, 2.60), (.0, 2.61))]
    C = np.array([(.60, .075, .035, .4) if int(a/(2*pi)*N) % 2 else (.86, .76, .58, .4) for _ in P for a in A]); objet('b', *grille(P), 'x', 'sommets', True, None, C, 60)
def grappin():                       # pointe vers +y
    tu([(0, -.25, 0), (0, .12, 0)], .022, NO, 7)
    for a in np.arange(4)*pi/2: d = np.array([cos(a), 0, sin(a)]); tu([tuple(np.array([0, .08, 0])), tuple(d*.10+[0, .20, 0]), tuple(d*.19+[0, .10, 0]), tuple(d*.20+[0, -.02, 0])], [.018, .017, .013, .004], NO, 6)
def hache(): scan('hatchet', 420, (0, 0, -.10), pi/2, 1.7)
def pioche(): scan('picke_dirty_01', 520, (0, 0, -.22), pi/2, .62)
# --- à terre ---
def rocher(g, k): return lambda: caillou((0, 0, .32), 1, ST, k, g, 4)
def cristal():
    caillou((0, 0, .05), .62, ST, (1.2, 1, .5), 6)
    for k, (x, y, h, r, a) in enumerate(((0, 0, 1.35, .17, .08), (.24, .1, .95, .13, .42), (-.22, .14, .85, .12, -.45), (.06, -.26, .7, .11, .3), (-.16, -.2, .5, .09, -.5))): o = T([(r*.7, 0), (r, h*.35), (r*.85, h*.78), (0, h)], 6, (0, 0, 0), (.10, .62, .72, .2), seuil=20); o.data.transform(Matrix.Translation((x, y, .12)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(a*.6, 4, 'X'))
def minerai():
    caillou((0, 0, .34), .78, (.40, .36, .33, .65), (1.1, 1, .9), 11, 4)
    q = np.random.default_rng(2)
    for i in range(13): d = unit(q.normal(size=3)); d[2] = abs(d[2])*.9+.05; d = unit(d); caillou(tuple(d*[.80, .72, .62]+[0, 0, .34]), q.uniform(.08, .17), (.80, .42, .20, .5), (1, 1, 1), 20+i, 1)
def houille():
    caillou((0, 0, .26), .66, (.30, .28, .27, .65), (1.2, 1, .8), 13, 3); q = np.random.default_rng(5)
    for i in range(16): d = unit(q.normal(size=3)); d[2] = abs(d[2]); d = unit(d); caillou(tuple(d*[.74, .62, .50]+[0, 0, .24]), q.uniform(.10, .20), (.028, .028, .034, 1), (1, 1, 1), 40+i, 1, .5)
def souche(): scan('tree_stump_01', 800, (0, 0, -.06), 0, .62)
def cabane():                        # 6 × 5, porte au milieu du côté -y
    L, W, h = 6., 5., 2.45
    for i in range(20): bo(-L/2+.15+.3*i, 0, .10, .29, W, .06, GR, 'y')
    for x in (-L/2, 0, L/2):
        for y in (-W/2, W/2):
            if not (x == 0 and y < 0): bo(x, y, h/2, .17, .17, h+.1, B2, 'z')
    for s in (-1, 1): bo(s*.72, -W/2, h/2, .14, .16, h, B2, 'z')
    bo(0, -W/2, 2.18, 1.6, .15, .16, B2, 'x'); [bo(0, y, h+.04, L+.3, .18, .18, B2, 'x') for y in (-W/2, W/2)]; [bo(x, 0, h+.04, .18, W+.2, .18, B2, 'y') for x in (-L/2, 0, L/2)]
    def mur(p0, p1, trou):           # planches verticales, une sur dix manque ou penche
        p0, p1 = np.array(p0), np.array(p1); D = np.linalg.norm(p1-p0); n = int(D/.24); a = math.atan2(*(p1-p0)[::-1])
        for i in range(n):
            u = (i+.5)/n*D; q = p0+(p1-p0)*u/D; s = rng.random(); z1 = h*(1 if s > .16 else rng.uniform(.45, .92)); f = trou(u)
            if s < .05 or f == 'non': continue
            for a0, a1 in (((.05, z1),) if not f else ((.05, f[0]), (f[1], z1))):
                if a1-a0 > .1: bo(q[0], q[1], (a0+a1)/2, .232, .045, a1-a0, GR if rng.random() < .6 else (.50, .36, .25, .75), 'z', rz=a, ry=rng.uniform(-.012, .012))
    fen = lambda a, b: lambda u: (.95, 1.75) if a < u < b else None
    mur((-L/2, W/2), (L/2, W/2), fen(3.6, 4.8)); mur((-L/2, -W/2), (-.72, -W/2), fen(.7, 1.6)); mur((.72, -W/2), (L/2, -W/2), lambda u: None); mur((-L/2, -W/2), (-L/2, W/2), lambda u: None); mur((L/2, -W/2), (L/2, W/2), fen(1.7, 3.1))
    for s in (-1, 1):                # toit à deux pentes, crevé par endroits
        for i in range(24):
            x = -L/2-.25+.27*i+.12; r = rng.random(); t0, t1 = (0, 1) if r > .22 else (rng.uniform(.3, .6), 1) if r > .10 else (0, rng.uniform(.25, .5))
            if (s > 0 and 14 <= i <= 17) or r < .03: continue
            l = 3.22; c = (t0+t1)/2; y0, z0 = s*(.0+c*2.85), 3.95-c*1.42; bo(x, y0, z0, .262, l*(t1-t0), .045, (.36, .23, .17, .75) if i % 2 else (.44, .29, .20, .75), 'y', rx=-s*.462, rz=rng.uniform(-.02, .02))
        for x in (-L/2, 0, L/2): bo(x, s*1.36, 3.18, .12, 3.0, .14, B2, 'y', rx=-s*.462)
    bo(0, 0, 3.88, L+.4, .15, .16, B2, 'x')
    for s in (-1, 1):                # pignons
        for i in range(11): y = -2.2+.44*i; z1 = 3.80-abs(y)*.50; bo(s*L/2, y, (2.5+z1)/2, .045, .42, z1-2.5, GR, 'z')
    bo(2.35, 1.95, .62, .95, .7, .06, B1); [bo(2.35+a, 1.95+b, .32, .07, .07, .6, B2, 'z') for a in (-.4, .4) for b in (-.28, .28)]; scan('wicker_basket_01', 400, (2.4, 2.0, .65)); scan('metal_toolbox', 500, (2.05, 1.85, .65), .7)
    bo(-2.15, 1.65, .38, 1.5, .95, .08, B2, 'x'); drap([[(-2.86+1.42*t, 1.22+.86*q, .47+.03*sin(t*9)*sin(q*7)-.10*(q < .05)) for q in np.linspace(0, 1, 7)] for t in np.linspace(0, 1, 9)], (.10, .24, .26, .4)); [bo(-2.15+a, 1.65+b, .18, .08, .08, .34, B2, 'z') for a in (-.68, .68) for b in (-.4, .4)]
    for z in (1.2, 1.7): bo(.2, 2.28, z, 1.7, .28, .04, B1, 'x')
    for i in range(6): T([(0, 0), (.05, 0), (.055, .10), (.03, .14), (.03, .18), (0, .18)], 10, (-.45+.26*i, 2.27, 1.22), [(.10, .30, .28, 1), (.62, .20, .08, 1), LA][i % 3])
    lanterne(0, 0, 1.75, .8); tu([(0, 0, 2.5), (0, 0, 2.24)], .008, NO, 4)
def camp():                          # autour de la cabane : foyer, générateur, antenne
    scan('stone_fire_pit', 1100, (-1.2, -5.2, 0)); [tu([(-1.2-2.2*cos(a)-.5*sin(a), -5.2+1.9*sin(a)-.5*cos(a), .17), (-1.2-2.2*cos(a)+.5*sin(a), -5.2+1.9*sin(a)+.5*cos(a), .17)], .17, (.34, .25, .18, .75), 9) for a in (.5, 2.6)]
    for k in range(5): a = k*1.257; tu([(-1.2+.42*cos(a), -5.2+.42*sin(a), .10), (-1.2+.04*cos(a), -5.2+.04*sin(a), .42)], .05, (.06, .045, .04, 1), 6)
    scan('portable_generator', 1100, (3.9, 1.2, 0), 1.4, 1.15); scan('Barrel_02', 420, (3.75, 2.35, 0), .4, 1.05); scan('Barrel_02', 420, (4.35, 2.15, 0), 2.4, 1.05); scan('old_military_crate', 800, (3.8, -1.5, 0), 1.7); scan('wooden_ladder_02', 420, (-3.55, .2, 0), pi/2, 1.35)
    X, Y = 4.8, -.2; N = 9                # pylône en treillis
    for i in range(N):
        a, b = .42*(1-i/N*.75), .42*(1-(i+1)/N*.75); z0, z1 = i*1.15, (i+1)*1.15; c = [(X+cos(q)*a, Y+sin(q)*a, z0) for q in (0, 2.09, 4.19)]; d = [(X+cos(q)*b, Y+sin(q)*b, z1) for q in (0, 2.09, 4.19)]
        for k in range(3): tu([c[k], d[k]], .028, FE, 5); tu([c[k], d[(k+1) % 3]], .014, FE, 4); tu([d[k], d[(k+1) % 3]], .014, FE, 4)
    tu([(X, Y, 10.3), (X, Y, 12.4)], .02, FE, 5); T([(0, .1), (.09, .06), (.09, -.06), (0, -.1)], 10, (X, Y, 10.45), (1, .10, .04, .2)); o = T([(0, 0), (.3, .03), (.62, .14), (.80, .28), (.79, .29), (.6, .17), (0, .04)], 22, (0, 0, 0), (.62, .60, .55, 1)); o.data.transform(Matrix.Translation((X-.2, Y-.3, 7.6)) @ Matrix.Rotation(1.15, 4, 'X')); tu([(X, Y, 7.6), (X-.2, Y-.3, 7.6)], .04, FE, 5)
    tu([(X, Y, 5.2), (4.2, .4, 3.2), (3.95, 1.0, 1.0), (3.9, 1.2, .5)], .016, NO, 5)
def epave():                         # petit dirigeable échoué, le long de x
    for i in range(11):              # couples brisés
        x = -4.2+.84*i; w = 1.75*(1-(abs(x)/5.2)**2.6)+.12; f0 = -.15 if i % 4 else .25+.3*rng.random(); f1 = pi+.15 if i % 3 else pi*.72; tu([(x, w*cos(a), 1.25-1.45*sin(a)+.5*(w < .9)) for a in np.linspace(f0, f1, 12)], .055, B2, 6)
    for k, a in enumerate(np.linspace(.12, pi-.12, 13)):
        c0 = 1.0 if rng.random() > .3 else rng.uniform(.3, .75); X = np.linspace(-4.7, -4.7+9.4*c0, 14); drap([[(x, (1.80*(1-(abs(x)/5.2)**2.6)+.12)*cos(a+q), 1.25-1.5*sin(a+q)+.5*smooth_(x)) for q in (-.105, .105)] for x in X], (.05, .20, .22, 1) if k in (0, 1, 11, 12) else (.46, .29, .18, .75), 50)
    for i in range(9): bo(-3.4+.8*i, 0, .42, .74, 1.5-.09*abs(i-4), .05, GR, 'y', rz=rng.uniform(-.05, .05))
    for i, x in enumerate(np.linspace(-6.4, 5.2, 8)):  # squelette du ballon, affaissé
        r = 2.5*(1-(abs(x+.6)/7.4)**2.2)**.6; tu([(x+.35*sin(a), r*cos(a)*1.05-.9, max(.05, 3.3+r*.80*sin(a)-.10*x)) for a in np.linspace(-.35 if i % 2 else .4, pi+(.5 if i % 3 else -.5), 18)], .05, B2 if i % 2 else LA, 6)
    def toile(x0, x1, a0, a1, c):
        P = [[(x+.35*sin(a), 2.5*(1-(abs(x+.6)/7.4)**2.2)**.6*1.06*cos(a)*1.05-.9, max(.06, 3.3+2.5*(1-(abs(x+.6)/7.4)**2.2)**.6*.84*sin(a)-.10*x-.16*sin((x-x0)/(x1-x0)*pi*2)**2)) for a in np.linspace(a0, a1+.12*sin(x*5), 12)] for x in np.linspace(x0, x1, 10)]; drap(P, c)
    toile(-6.2, -3.2, .5, 2.9, (.60, .075, .035, .4)); toile(-3.1, -.2, 1.3, 3.3, (.86, .76, .58, .4)); toile(1.6, 4.8, .3, 1.9, (.60, .075, .035, .4)); toile(-.1, 1.5, 2.2, 3.4, (.86, .76, .58, .4))
    for k in range(3): a = k*2.09+.4; drap([[(5.6+.12*q, .2+(.15+1.2*t)*cos(a)-q*.16*sin(a), 1.5+(.15+1.2*t)*sin(a)+q*.16*cos(a)) for q in (-1, 0, 1)] for t in np.linspace(0, 1 if k else .55, 6)], B1)
    T([(0, .3), (.12, .2), (.2, 0), (0, -.1)], 14).data.transform(Matrix.Translation((5.6, .2, 1.5)) @ Matrix.Rotation(pi/2, 4, 'Y'))
    scan('old_military_crate', 700, (-1.6, -3.4, 0), .5); scan('Barrel_02', 420, (1.4, 3.1, .22), .4, 1.05, pi/2); scan('lifebuoy', 500, (3.2, -2.9, 0), .8, 1.1, pi/2); scan('metal_toolbox', 500, (.4, -3.1, 0), 1.9)
def smooth_(x): t = min(1, max(0, (abs(x)-2.8)/2.2)); return t*t*(3-2*t)
def temple():
    for r, z in ((6.3, .0), (5.7, .22), (5.1, .44)):
        n = 26
        for i in range(n):
            a = 2*pi*i/n; d = .55; 
            if rng.random() < .07 and z < .4: continue
            bo((r-d/2)*cos(a), (r-d/2)*sin(a), z+.0, d, 2*pi*(r-d/2)/n*.985, .44, ST, 'y', .035, rz=a+rng.uniform(-.015, .015), rx=rng.uniform(-.012, .012))
    T([(0, .60)]+[(r, .60) for r in (.9, 1.3, 2.0, 2.7, 3.2, 3.6, 4.1, 4.4, 4.62)]+[(4.62, .3)], 72, col=ST); T([(2.0, .615), (2.12, .635), (2.24, .615)], 40, col=(.80, .56, .28, .5)); T([(3.6, .615), (3.68, .63), (3.76, .615)], 48, col=(.80, .56, .28, .5))
    for k in range(9):
        a = k*2*pi/9+.35; x, y = 4.1*cos(a), 4.1*sin(a); h = (4.2, 4.2, 4.2, 1.5, 4.2, 4.2, .8, 4.2, 2.6)[k]; can = lambda a_, r, z: r*(1-.045*abs(sin(a_*8))); bo(x, y, .74, 1.05, 1.05, .30, ST, 'x', .04, rz=a); T([(.44, .88), (.47, .95), (.40, 1.05)], 28, (x, y, 0), ST); nz = max(2, int(h/.7))
        for i in range(nz): z0, z1 = 1.05+h*i/nz, 1.05+h*(i+1)/nz-.012; r = .37-.05*i/nz; T([(0, z0), (r-.02, z0), (r, z0+.03), (r-.008, z1-.03), (r-.03, z1), (0, z1)], 32, (x+rng.uniform(-.012, .012), y+rng.uniform(-.012, .012), 0), ST, cannel=can)
        if h > 4: T([(.33, 5.25), (.36, 5.30), (.50, 5.52), (.52, 5.60), (0, 5.60)], 28, (x, y, 0), ST); bo(x, y, 5.70, 1.0, 1.0, .20, ST, 'x', .04, rz=a)
    for k in (0, 1, 4, 7):              # architraves encore debout
        a0, a1 = k*2*pi/9+.35, (k+1)*2*pi/9+.35
        P = [[(r*cos(a), r*sin(a), z) for r, z in ((3.72, 5.80), (4.5, 5.80), (4.5, 6.35), (4.62, 6.42), (4.62, 6.55), (3.62, 6.55), (3.62, 6.42), (3.72, 6.35), (3.72, 5.80))] for a in np.linspace(a0-.09, a1+.09, 9)]; V, F = grille(P); n = 9; objet('arc', V, F+[tuple(range(n-1))[::-1], tuple(range(len(V)-n, len(V)-1))], 'x', 'sommets', True, None, ST, 35)
    bo(6.6, 3.2, .25, .9, .9, 1.9, ST, 'z', .05, rz=.4, rx=1.5); caillou((-5.9, 3.3, .2), .6, ST, (1.2, .9, .7), 33, 3); caillou((-4.9, -5.2, .15), .45, ST, (1, 1.2, .7), 34, 3)
    T([(0, .6), (.95, .6), (.95, .78), (.80, .82), (.62, 1.0), (.55, 1.45), (.66, 1.58), (.78, 1.64), (.78, 1.74), (.5, 1.76), (.44, 1.70), (0, 1.70)], 32, col=ST); T([(.56, 1.18), (.60, 1.20), (.60, 1.26), (.56, 1.28)], 32)
def coeur(): T([(0, -.55), (.26, 0), (.20, .30), (0, .62)], 6, col=(.12, .75, .80, .2), seuil=15)
def fanal():                         # vieux phare à rallumer
    bl, rg = (.72, .68, .60, 1), (.50, .07, .035, 1); r = lambda z: 1.9-.75*z/11
    T([(0, 0), (2.5, 0), (2.5, .35), (2.3, .42), (0, .42)], 36, col=ST)
    for i in range(5): T([(r(2.2*i), .4+2.2*i), (r(2.2*i+1.1)-.0, .4+2.2*i+1.1), (r(2.2*i+2.2), .4+2.2*i+2.2)], 36, col=rg if i % 2 else bl)
    T([(1.1, 11.4), (1.8, 11.5), (1.9, 11.7), (1.8, 11.8), (0, 11.8)], 32, col=bl); T([(1.0, 11.8), (1.0, 12.2), (.88, 12.2)], 24, col=rg); T([(1.25, 13.9), (1.2, 14.05), (.7, 14.7), (.15, 15.2), (.1, 16.0), (0, 16.05)], 24, col=rg)
    for a in np.arange(8)*pi/4: tu([(.95*cos(a), .95*sin(a), 12.1), (.95*cos(a), .95*sin(a), 14.0)], .045, NO, 5); tu([(1.7*cos(a), 1.7*sin(a), 11.8), (1.7*cos(a), 1.7*sin(a), 12.6)], .035, NO, 5)
    tu([(1.7*cos(a), 1.7*sin(a), 12.6) for a in np.linspace(0, 2*pi, 33)], .04, NO, 5); bo(0, -1.86, 1.45, 1.05, .16, 2.1, B2, 'z'); bo(0, -1.92, 1.42, .86, .12, 1.9, (.05, .20, .22, 1), 'z'); [bo(0, -2.45-.32*i, .28-.14*i, 1.4, .34, .16, ST, 'x') for i in range(2)]
    [bo(-.35+0*z, -r(z)-.02, z+.4, .5, .1, .8, (.05, .06, .07, 1), 'z') for z in (4.6, 8.2)]
def lampe_fanal(): T([(.0, 12.3), (.42, 12.4), (.58, 13.0), (.42, 13.6), (0, 13.7)], 20, col=(1, .80, .42, .2))
def caisse(): scan('old_military_crate', 700)
def baril(): scan('Barrel_02', 420, (0, 0, 0), 0, 1.05)
P_ = [('plancher', plancher), ('barriere', barriere), ('etabli', etabli), ('coffre', coffre_bas), ('couvercle', coffre_haut), ('lampadaire', lampadaire), ('filet', filet), ('mat_eol', mat_eol), ('pale_eol', pale_eol), ('voile', voile), ('jardin', jardin), ('hamac', hamac), ('table', table_), ('drapeau', drapeau), ('passerelle', passerelle), ('ponton', ponton), ('epavette', epavette), ('grappin', grappin), ('hache', hache), ('pioche', pioche),
      ('rocher0', rocher(1, (1.25, 1, .85))), ('rocher1', rocher(2, (1, 1.1, 1.15))), ('rocher2', rocher(3, (1.5, 1, .6))), ('cristal', cristal), ('minerai', minerai), ('houille', houille), ('souche', souche), ('cabane', cabane), ('camp', camp), ('epave', epave), ('temple', temple), ('coeur', coeur), ('fanal', fanal), ('lampe_fanal', lampe_fanal), ('caisse', caisse), ('baril', baril)]
for n, f in P_: piece(n, f, 2.2 if n in ('cabane', 'camp', 'epave', 'temple', 'fanal') else .7)
# le couvercle du coffre s'ouvre autour de sa charnière arrière
from PIL import Image
im = Image.new('RGB', (2048, 2048), (90, 80, 70))
for n, i in TUI.items():
    f = [x for x in os.listdir(f'{PH}/{n}/textures') if '_diff' in x and 'glass' not in x][0]; im.paste(Image.open(f'{PH}/{n}/textures/{f}').convert('RGB').resize((512, 512), Image.LANCZOS), ((i % 4)*512, (i//4)*512))
im.save(f'{SO}/planche.jpg', quality=84); print('planche', TUI)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 48; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; m = bpy.data.materials.new('m'); m.use_nodes = True
for o in bpy.data.objects: o.hide_render = True
X = {}
for n, (o, dist) in H.items():
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons)); w.light_settings.distance = dist; o.hide_render = False; at = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); o.hide_render = True; D = cuisson.lire(o)
    t = D['c_teinte']; s = np.abs(t[:, 3]-.85) < .03; ao = np.tile(D['c_ao'][:, :1], (1, 4)); ao = np.sqrt(np.clip(ao, 0, 1))
    for suf, q in (('', ~s), ('.scan', s)):
        if q.any(): X[n+suf] = dict(p=D['p'][q], n=D['n'][q], uv=D['uv_uv'][q], t=t[q], ao=ao[q])
o = H['couvercle'][0]; print('couvercle', np.array([v.co for v in o.data.vertices]).min(0), np.array([v.co for v in o.data.vertices]).max(0), 'coffre', H['coffre'][0].dimensions[:])
print({k: len(v['p'])//3 for k, v in X.items()}, flush=True); sortir('objets', X)
