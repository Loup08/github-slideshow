"""Corps de monstres sculptés d'un bloc : des masses fondues l'une dans l'autre, chacune avec son os et sa couleur.
Les poids et les teintes se déduisent de la masse la plus proche : pas de raccord, pas de pièce posée sur une autre."""
from kit import *
from skimage.measure import marching_cubes
from visage import smin, smax

def bruit3(P, f, g=0):
    """bruit lisse en volume, entre -1 et 1"""
    q_ = P*f+17.3; i = np.floor(q_).astype(np.int64); t = q_-i; t = t*t*(3-2*t)
    def h(a): n = a[...,0]*374761393+a[...,1]*668265263+a[...,2]*2147483647+g*1274126177; n = (n^(n>>13))*1274126177; return ((n^(n>>16))&0xffff)/65535.
    r = 0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1): r = r+h(i+np.array([dx,dy,dz]))*np.abs(1-dx-t[...,0])*np.abs(1-dy-t[...,1])*np.abs(1-dz-t[...,2])
    return r*2-1

class Chair:
    def __init__(s, lo, hi, pas=.018, k=.03):
        s.X = [np.arange(lo[i], hi[i]+pas, pas) for i in range(3)]; s.P = np.stack(np.meshgrid(*s.X, indexing='ij'), -1); s.pas = pas; s.k = k; s.D = np.full(s.P.shape[:3], 9.); s.L = []
    # -- distances
    @staticmethod
    def _ell(c, r, rot):
        c, r = np.array(c, float), np.array(r if hasattr(r, '__len__') else (r,)*3, float); M = None
        for ax, d in (rot or ()): M = R(ax, d) if M is None else R(ax, d)@M
        def f(P):
            q_ = P-c; q_ = q_@M if M is not None else q_; a = q_/r; k0 = np.linalg.norm(a, axis=-1); return k0*(k0-1)/np.maximum(np.linalg.norm(a/r, axis=-1), 1e-6)
        return f
    @staticmethod
    def _cap(a, b, ra, rb):
        a, b = np.array(a, float), np.array(b, float); ab = b-a; L = max(1e-9, ab@ab)
        def f(P): t = np.clip(((P-a)@ab)/L, 0, 1); return np.linalg.norm(P-(a+t[...,None]*ab), axis=-1)-(ra+(rb-ra)*t)
        return f
    def _pose(s, f, os, col, k, creux):
        d = f(s.P); k = s.k if k is None else k; s.D = smax(s.D, -d, k) if creux else smin(s.D, d, k); s.L.append((f, os, lin(col), creux)); return s
    def _s(s, faire, sym, os):
        for sg, S in ((1,'L'),(-1,'R')) if sym else ((1,''),): faire(sg, os.replace('*', S) if isinstance(os, str) else os)
        return s
    # -- masses (sym=True : la même de l'autre côté ; '*' dans le nom de l'os devient L ou R)
    def ell(s, c, r, os, col, k=None, rot=None, sym=False, creux=False):
        return s._s(lambda sg, o: s._pose(s._ell((c[0]*sg, *c[1:]), r, [(a, d if a == 'x' else d*sg) for a, d in rot] if rot else None), o, col, k, creux), sym, os)
    def cap(s, a, b, ra, rb, os, col, k=None, sym=False, creux=False):
        return s._s(lambda sg, o: s._pose(s._cap((a[0]*sg, *a[1:]), (b[0]*sg, *b[1:]), ra, rb), o, col, k, creux), sym, os)
    def fil(s, pts, rs, os, col, k=None, sym=False, creux=False):
        """suite de boudins ; os : un nom, ou un nom par segment"""
        for i in range(len(pts)-1): s.cap(pts[i], pts[i+1], rs[i], rs[i+1], os[i] if isinstance(os, (list, tuple)) else os, col, k, sym, creux)
        return s
    def grain(s, amp, f, g=0): s.D = s.D+amp*bruit3(s.P, f, g)+amp*.5*bruit3(s.P, f*2.1, g+5); return s
    # -- matière finale
    def _mel(s, V, t):
        plein = [l for l in s.L if not l[3]]; D = np.stack([l[0](V) for l in plein], -1); W = np.exp(-(D-D.min(-1, keepdims=True))/t); W = W/W.sum(-1, keepdims=True); return plein, W
    def pose(s, c, tris=3000, t=.028, taches=None, rough=.8, metal=0, emit=0, grad=.10, noise=.02, lisse=1, teinte=.012):
        V, F, _, _ = marching_cubes(s.D, 0, spacing=(s.pas,)*3); V = V+[x[0] for x in s.X]
        me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], F[:, ::-1].tolist()); me.update(); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = lisse; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris*Q_/len(F)); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        V = np.array([v.co[:] for v in e.vertices]); F = [tuple(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        vol = sum(float(V[f[0]]@np.cross(V[f[1]], V[f[2]])) for f in F)
        if vol < 0: F = [f[::-1] for f in F]
        g = G(V, F); plein, W = s._mel(V, t); C = W@np.array([l[2] for l in plein])
        for f, _, col, cr in s.L:
            if cr: a = np.exp(-(np.maximum(0, np.abs(f(V))-.004)/teinte)**2)[:, None]; C = C*(1-a)+col*a
        if taches: k2, fr, q_ = taches; a = np.clip(bruit3(V, fr, 3)*1.6+.1, 0, 1)[:, None]*q_; C = C*(1-a)+lin(k2)*a
        z = V[:, 2]; h = (z-z.min())/max(1e-6, np.ptp(z)); C = C*(1-grad+grad*h)[:, None]; C = C*(1+np.random.default_rng(len(c.parts)+3).normal(0, noise, len(V)))[:, None]
        def lie(w):
            d = {}
            for (_, os, _, _), x in zip(plein, w):
                if x > .01: d[os] = d.get(os, 0)+x
            return sorted(d.items(), key=lambda a: -a[1])[:2]
        g.wf = lambda p: lie(s._mel(np.asarray(p, float)[None], t)[1][0]); c.parts.append((g, np.clip(C, 0, 1), (rough, .5+emit/2 if emit else metal/2), [lie(w) for w in W], False)); return g
Q_ = 1.
def poils(c, g, n, l, r, col, ok=None, vers=(0,.6,-.5), col2=None, couche=.6, graine=1, bone=None, seg=4, **k):
    """touffes plantées sur une surface : n mèches effilées, couchées dans le sens « vers »"""
    rg = np.random.default_rng(graine); A = np.array([np.linalg.norm(np.cross(g.V[f[1]]-g.V[f[0]], g.V[f[2]]-g.V[f[0]])) for f in g.F]); A /= A.sum(); posees = []; essais = 0
    while len(posees) < n and essais < n*30:
        essais += 1; f = g.F[rg.choice(len(A), p=A)]; a, b, d = [g.V[i] for i in f[:3]]; u, v = rg.random(2); u, v = (1-u, 1-v) if u+v > 1 else (u, v); p = a+(b-a)*u+(d-a)*v
        if ok and not ok(*p): continue
        if posees and min(np.linalg.norm(np.array(posees)-p, axis=1)) < r*.9: continue
        nn = nrm(np.cross(b-a, d-a)); w = v3(*(vers(*p) if callable(vers) else vers)); L = l*rg.uniform(.7, 1.35); dr = nrm(nn*(1-couche)+nrm(w)*couche+rg.normal(size=3)*.12); posees.append(p)
        os = bone or (lambda w_: (lambda q_: w_))(g.wf(p)); c.add(tube([p-nn*r*.4, p+dr*L*.55+nn*L*.10, p+dr*L-v3(0,0,L*.10)], [r, r*.72, r*.06], seg, 3), mix(col, col2, rg.random()) if col2 else col, os, .95, **k)
def dents(c, pts, n, l, r, vers, os, col='#e8dcb0', graine=2, **k):
    """rangée de crocs irréguliers le long d'une courbe"""
    rg = np.random.default_rng(graine); P = spl(pts, n) if len(pts) > 2 else np.linspace(pts[0], pts[1], n); vers = v3(*vers)
    for i, p in enumerate(P): L = l*rg.uniform(.6, 1.3); d = nrm(vers+rg.normal(size=3)*.14); c.add(tube([p-d*r*.8, p+d*L*.5, p+d*L], [r, r*.75, r*.08], 5, 3), mix(col, '#8a6a3a', rg.random()*.45), os, .35, **k)
def griffe(c, p, d, l, r, os, col='#1c1814', courbe=(0,0,-.4)):
    p, d = v3(*p), nrm(v3(*d)); c.add(tube([p, p+d*l*.55, p+nrm(d+v3(*courbe))*l], [r, r*.7, r*.06], 5, 5), col, os, .35)
def braise(c, x, y, z, r, col, os, sym=True):
    """œil qui luit au fond de l'orbite : un cœur blanc, un halo coloré"""
    for s in (1, -1) if sym else (1,): c.add(sph(r, seg=9, ring=7).at(s*x, y, z), col, os, .2, emit=1, grad=0, noise=0, sans=True); c.add(sph(r*.5, seg=7, ring=5).at(s*x, y-r*.62, z), mix(col, '#ffffff', .75), os, .2, emit=1, grad=0, noise=0, sans=True)
def loque(c, pts, w, col, os, n=7, pointe=.35, ep=.012, graine=0, **k):
    """lambeau de tissu : bande qui suit des points, bord du bas déchiré"""
    P = spl([v3(*p) for p in pts], n); rg = np.random.default_rng(graine); W = np.linspace(1, .8, n)*w; W[-1] *= pointe; W = W*(1+rg.uniform(-.12, .12, n)); return c.add(tube([tuple(p) for p in P], list(W), 6, n, flat=ep/w*2.2), col, os, .95, **k)
def patte(c, id, par, hip, but, L, r, col, pole, sens=(0,0,-1), **k):
    """patte plus longue que la distance à couvrir : le genou reste plié. Rend (placer, os du pied)"""
    c.base = getattr(c, 'base', {}); hip = v3(*hip); rest = hip+nrm(v3(*sens))*L; c.leg(id, par, hip, rest, r, col, pole=pole, **k); c.base['f_'+id] = (*(v3(*but)-rest), 0); return (lambda g: g.at(*rest)), 't_'+id
def avec(c, p):
    """pose + position de repos des pattes"""
    o = dict(c.base)
    for k, v in p.items(): o[k] = tuple(a+b for a, b in zip((list(c.base[k])+[0]*4)[:4], (list(v)+[0]*4)[:4])) if k in c.base else v
    return o
def cuit(c, nom, dur, f, *a, **k): return c.bake(nom, dur, lambda u: avec(c, f(u)), *a, **k)
def gueule(c, o, os, ma, pe, k=1., nez=.5, creux=.6, bouche=.3, trou='#120a0e', sg_='#4a0c14', oeil='#d8ff7a', re=.013, tris=1700, dent='#e0d4a8', nd=9, ld=.018, sombre=.5, colm=None, xo=.043):
    """tête de mort-vivant : orbites profondes, pommettes, bouche ouverte sur une mâchoire qui bouge. o : centre, regard vers -Y"""
    o = v3(*o); P = lambda x, y, z: tuple(o+k*v3(x, y, z)); r = lambda *a: tuple(k*x for x in a); b = bouche; q_ = Chair(P(-.17,-.24,-.24-.05*b), P(.17,.20,.21), .0105*k**.8, .022*k); so = mix(pe, trou, sombre)
    q_.ell(P(0,.02,.05), r(.112,.135,.112), os, pe).ell(P(0,-.035,-.045), r(.084,.095,.095), os, pe).cap(P(.018,-.120,.056), P(.084,-.084,.060), .019*k, .015*k, os, pe, .02*k, True).ell(P(.066,-.085,-.024), r(.027,.036,.019), os, pe, sym=True).ell(P(0,-.088,-.070), r(.047,.050,.028), os, pe)
    if nez > 0: q_.cap(P(0,-.124,.035), P(0,-.126-.042*nez,-.034), .012*k, (.012+.009*nez)*k, os, pe, .014*k).ell(P(.010,-.135-.03*nez,-.045), r(.006,.014,.006), os, trou, .006*k, sym=True, creux=True)
    else: q_.ell(P(.009,-.140,-.024), r(.010,.034,.019), os, trou, .008*k, [('y',16)], True, True)
    q_.ell(P(xo,-.130,.022), r(.030,.042,.026), os, trou, .012*k, sym=True, creux=True)
    if creux > 0: q_.ell(P(.092,-.075,-.078), r(.024*creux+.006,.050,.036), os, so, .022*k, sym=True, creux=True)
    q_.fil([P(.074,.0,-.052), P(.060,-.050,-.122-.03*b), P(.020,-.112,-.138-.045*b)], [.022*k,.020*k,.021*k], [ma, ma], pe, .016*k, True)
    q_.ell(P(0,-.135,-.102-.014*b), r(.037,.070,.009+.026*b), os, sg_, .010*k, creux=True); q_.grain(.0024*k, 26/k)
    g = q_.pose(c, tris, .016*k, (so, 9/k, .45)); c.skin = g
    if oeil: braise(c, 0, 0, 0, re*k, oeil, os); [setattr(p[0], 'V', p[0].V+o+k*v3((1 if i < 2 else -1)*xo, -.114, .022)) for i, p in enumerate(c.parts[-4:])]
    if nd: dents(c, [P(-.036,-.112,-.090), P(0,-.140,-.088), P(.036,-.112,-.090)], nd, ld*k, .0058*k, (0,-.05,-1), os, dent); dents(c, [P(-.033,-.108,-.124-.040*b), P(0,-.134,-.126-.044*b), P(.033,-.108,-.124-.040*b)], nd-1, ld*.85*k, .0055*k, (0,-.05,1), ma, dent, 7)
    return g, P
def longs_doigts(c, S, col, l=.16, r=.012, n=4, ongle='#1c1814', z=1., ecart=1., plie=.35):
    """main décharnée : paume étroite, longs doigts à deux articulations, ongles"""
    M, p, sg = c.hframe(S); b = 'hand'+S; f = lambda g: (g if sg > 0 else g.mx()).m(M).at(p); c.add(f(tube([(0,0,.03*z),(0,0,-.02*z),(0,0,-.075*z)], [r*2.0,r*2.9,r*2.7], 9, 5, flat=1.35)), col, b)
    for i in range(n):
        y = (i-(n-1)/2)*.026*z; e = (i-(n-1)/2)*.16*ecart; L = l*(1 if i in (1,2) else .85); a, m, d = v3(0,y,-.07*z), v3(-.02*plie,y+e*L*.5,-.07*z-L*.5), v3(-.32*plie*L,y+e*L,-.07*z-L)
        c.add(f(tube([a, (a+m)/2, m, (m+d)/2, d], [r*1.05,r*.85,r*1.15,r*.8,r*.75], 6, 8)), col, b)
        if ongle: c.add(f(tube([d, d+(d-m)*.22+v3(-.10*L,0,0)*plie, d+(d-m)*.42+v3(-.30*L,0,0)*plie], [r*.75,r*.55,r*.05], 5, 4)), ongle, b, .3)
    a = v3(-.005,-.030*z,-.02*z); m = a+v3(-.02,-.030*z,-.045*z); d = m+v3(-.025,-.004,-.05*z); c.add(f(tube([a, m, d], [r*1.2,r*1.05,r*.7], 6, 6)), col, b)
    if ongle: c.add(f(tube([d, d+(d-m)*.45], [r*.7,r*.06], 5, 3)), ongle, b, .3)
def dechire(g, amp, z0=None, graine=0, h=.02):
    """bord du bas en lambeaux"""
    z0 = g.V[:, 2].min() if z0 is None else z0; a = np.arctan2(g.V[:, 1], g.V[:, 0]); m = g.V[:, 2] < z0+h; r = np.abs(np.sin(a*5.5+graine))*.45+np.abs(np.sin(a*13+graine*2))*.55; g.V[m, 2] += amp*r[m]; return g
