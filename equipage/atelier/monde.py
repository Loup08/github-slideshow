"""Équipage, bêtes du ciel, îles et phare : couleurs et occlusion aux sommets.
python monde.py apercu | export   (SORTIE=dossier). Repère Blender : les personnages regardent vers -y ; dans le jeu ils regardent +z."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix, noise
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
rng = np.random.default_rng(5); G = {}; smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
# alpha de la teinte : 1 = matière ordinaire, .9 = couleur de l'équipier (rgb = nuance), .5 = laiton, .2 = lumineux
def pi_(nom, f):
    n = len(OBJ); f(); L = [o for o, _, _ in OBJ[n:]]; del OBJ[n:]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    L[0].name = nom; G[nom] = L[0]
CU, CO, LA = (.16, .085, .045, 1), (1, 1, 1, .9), (1, 1, 1, .5); NO = (.035, .032, .035, 1)
def boule(c, r, col, k=(1, 1, 1), sub=3, f=None, cr=None):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); V = np.array([v.co for v in bm.verts]); F = [[v.index for v in q.verts] for q in bm.faces]; bm.free(); V = V*np.array(k)*r
    if f: V = f(V)
    return objet('boule', V+np.array(c), F, 'x', 'sommets', True, None, col if cr is None else cr(V), 60)
T = lambda prof, n, c=(0, 0, 0), col=CO, **k: tour(prof, n, 'x', c, coul=col, **k)

# ---------- équipier : 1,25 m, ciré ample, grosses bottes, moufles ; les membres sont tendus par le jeu ----------
def corps():
    pli = lambda a, r, z: r*(1+.035*cos(a*9+z*3)*max(0, (.62-z)/.4))*(1-.10*abs(sin(a)))
    T([(.0, .30), (.17, .29), (.235, .27), (.245, .275), (.240, .30), (.215, .42), (.19, .55), (.182, .66), (.185, .74), (.17, .82), (.13, .875), (.085, .90), (.0, .905)], 40, cannel=pli)
    T([(.205, .488), (.214, .492), (.214, .545), (.205, .549)], 40, col=CU, cannel=lambda a, r, z: r*(1-.10*abs(sin(a)))); bo_((0, -.192, .519), (.085, .03, .075), LA)
    for z in (.62, .71, .80): T([(0, .012), (.013, .008), (.016, 0)], 8, col=LA).data.transform(Matrix.Translation((.035, -.178+.018*(z > .75), z)) @ Matrix.Rotation(pi/2, 4, 'X'))
    objet('pat', *grille([[(x, -.187-.004*(1-(x/.02)**2)+.02*smooth(.74, .85, z), z) for x in (-.02, 0, .02)] for z in np.linspace(.3, .85, 9)]), 'x', 'sommets', True, None, (.72, .72, .72, .9))
    P = [[(x*.085*(1-.25*(z < .36)), .175+.045*(1-x*x), z) for x in np.linspace(-1.35, 1.35, 7)] for z in np.linspace(.46, .72, 5)]; 
    boule((0, .19, .62), 1, (.30, .20, .11, 1), (.115, .075, .125), 3, lambda V: np.sign(V)*np.abs(V)**.8*np.array([.115, .075, .125])**.2); 
    for s in (-1, 1): tube([(s*.07, .16, .74), (s*.10, .05, .865), (s*.115, -.08, .82), (s*.11, -.165, .70), (s*.10, -.12, .56)], .013, 6, 'x', coul=CU)
    tube([(-.11, .21, .77), (.11, .21, .77)], .045, 10, 'x', coul=(.55, .47, .33, 1))
def bo_(c, d, col, rz=0, ch=.006):
    h = np.array(d)/2; V = [[sx*(h[0]-(0 if a == 0 else ch)), sy*(h[1]-(0 if a == 1 else ch)), sz*(h[2]-(0 if a == 2 else ch))] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1) for a in range(3)]; bm = bmesh.new(); [bm.verts.new(v) for v in V]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); m = bpy.data.meshes.new('t'); bm.to_mesh(m); bm.free(); return objet('b', [Matrix.Rotation(rz, 3, 'Z') @ v.co+Vector(c) for v in m.vertices], [tuple(p.vertices) for p in m.polygons], 'x', 'sommets', False, None, col)
PE = (.62, .36, .23, 1)
def visage():       # tête : centre à l'origine, écharpe qui couvre la bouche, lunettes de vol
    boule((0, 0, 0), .165, PE, (1, .96, 1.04), 4); boule((0, -.168, -.012), .026, (.66, .34, .22, 1), (1, .9, .85), 2)
    pl = lambda a, r, z: r+.008*sin(a*7+z*40); T([(.10, -.215), (.155, -.205), (.19, -.165), (.185, -.12), (.176, -.085), (.17, -.055), (.150, -.05)], 36, cannel=pl, col=(.95, .88, .72, 1)); T([(.09, -.25), (.16, -.24), (.175, -.205), (.15, -.18)], 32, cannel=pl, col=(.86, .79, .64, 1))
    T([(.150, .010), (.174, .012), (.174, .045), (.150, .047)], 36, col=CU)
    for s in (-1, 1):
        o = T([(.030, .0), (.058, 0), (.062, .012), (.058, .034), (.047, .038), (.045, .028)], 20, col=LA); q = T([(0, .031), (.03, .029), (.047, .024)], 16, col=(.05, .16, .17, 1))
        for w in (o, q): w.data.transform(Matrix.Translation((s*.064, -.137, .028)) @ Matrix.Rotation(s*.30, 4, 'Z') @ Matrix.Rotation(pi/2, 4, 'X'))
def tete0():        # capitaine : tricorne
    visage(); T([(.17, .055), (.175, .09), (.165, .16), (.13, .205), (.07, .225), (0, .23)], 32); P = []
    for k in np.linspace(0, 1, 6): P.append([((.165+.135*k)*cos(a)*1.02, (.165+.135*k)*sin(a), .065+k*k*(.085+.075*(-cos(3*(a+pi/2))))) for a in np.linspace(0, 2*pi, 49)])
    V, F = grille(P); objet('bord', V, F, 'x', 'sommets', True, None, CO); tube(P[-1], .009, 6, 'x', coul=LA, bouts=False); boule((.13, -.16, .15), .03, (.75, .62, .35, 1), (1, .5, 1), 2)
def tete1():        # mécano : bonnet d'aviateur
    visage(); boule((0, .008, .018), .178, CO, (1, .98, 1.02), 4, lambda V: np.where((V[:, 2:3] < .02) & (V[:, 1:2] < -.02), V*.93, V)); 
    for s in (-1, 1): boule((s*.165, .015, -.045), 1, CO, (.028, .062, .085), 3); T([(0, .012), (.03, .01), (.034, 0)], 14, col=LA).data.transform(Matrix.Translation((s*.192, .015, -.035)) @ Matrix.Rotation(s*pi/2, 4, 'Y'))
    tube([(0, -.16, .09), (0, -.12, .15), (0, 0, .203), (0, .12, .15), (0, .175, .03)], .010, 6, 'x', coul=CU); boule((0, 0, .215), .022, LA, (1, 1, .6), 2)
def tete2():        # canonnière : foulard noué et tresse
    visage(); boule((0, .012, .03), .177, CO, (1, .98, .98), 4, lambda V: np.where(V[:, 2:3] < .035, V*.94, V)); T([(.168, .055), (.186, .058), (.19, .08), (.172, .10)], 32, col=(.78, .78, .78, .9))
    boule((.03, .19, .05), .036, CO, (1.2, .8, .9), 2); 
    for s, l in ((.0, .15), (.06, .12)): objet('pan', *grille([[(s+.03+q*(.022+.02*t), .20+.05*t+.01*sin(q*3), .045-l*t) for q in (-1, 0, 1)] for t in np.linspace(0, 1, 5)]), 'x', 'sommets', True, None, CO)
    P = [(-.04, .165, -.03), (-.05, .195, -.10), (-.05, .19, -.18), (-.05, .175, -.26), (-.05, .175, -.32)]
    for i in range(9): t = i/8*4; j = min(3, int(t)); p = np.array(P[j])+(np.array(P[j+1])-P[j])*(t-j); boule(p+[(.008 if i % 2 else -.008), 0, 0], .030-.0014*i, (.20, .085, .035, 1), (1.05, .9, .85), 2)
def tete3():        # charpentier : chapeau melon et moustache
    visage(); T([(.165, .06), (.235, .055), (.25, .07), (.24, .08), (.175, .085), (.175, .15), (.15, .205), (.09, .235), (0, .24)], 36); T([(.176, .086), (.182, .088), (.182, .118), (.175, .12)], 36, col=(.45, .45, .45, .9))
    for s in (-1, 1): tube([(s*.004, -.182, -.050), (s*.04, -.186, -.062), (s*.08, -.172, -.052), (s*.105, -.158, -.026)], [.019, .021, .013, .004], 8, 'x', coul=(.24, .11, .05, 1))
def main():         # moufle : poignet à l'origine, doigts vers -y
    boule((0, -.062, 0), 1, CU, (.050, .068, .040), 3); boule((.043, -.045, .010), 1, CU, (.020, .040, .022), 2); T([(.036, 0), (.050, 0), (.054, .022), (.050, .042), (.040, .044)], 16, col=(.42, .27, .14, 1)).data.transform(Matrix.Rotation(pi/2, 4, 'X') @ Matrix.Translation((0, 0, -.022)))
def botte():        # cheville à l'origine (z = .13 au-dessus du sol)
    boule((0, -.055, -.078), 1, NO, (.068, .128, .060), 4, lambda V: np.column_stack([V[:, 0], V[:, 1], np.maximum(V[:, 2], -.035)])); T([(.062, -.10), (.066, -.02), (.064, .05), (.074, .08), (.078, .115), (.068, .118), (.058, .10)], 20, col=(.075, .045, .03, 1))
    boule((0, -.055, -.112), 1, (.20, .13, .08, 1), (.075, .136, .018), 3); bo_((0, -.066, .02), (.05, .014, .03), LA)
for n, f in (('corps', corps), ('tete0', tete0), ('tete1', tete1), ('tete2', tete2), ('tete3', tete3), ('main', main), ('botte', botte)): pi_(n, f)
def charbon():
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); V = np.array([v.co for v in bm.verts]); F = [[v.index for v in q.verts] for q in bm.faces]; bm.free(); V = V*(1+rng.uniform(-.16, .14, (len(V), 1)))*[.15, .13, .12]; objet('c', V, F, 'x', 'sommets', False, None, (.03, .03, .036, 1))
def marteau(): tube([(0, 0, -.10), (0, 0, .30)], .016, 8, 'x', coul=(.42, .26, .14, 1)); bo_((0, -.01, .31), (.07, .19, .08), (.16, .16, .17, 1), 0, .012); bo_((0, -.095, .31), (.085, .03, .095), LA)
def seau():
    T([(0, .015), (.085, .015), (.125, .22), (.135, .22), (.135, .235), (.118, .235), (.08, .03), (0, .03)], 18, (0, 0, -.13), (.36, .22, .12, 1)); T([(0, .185), (.112, .185)], 18, (0, 0, -.13), (.10, .22, .26, 1))
    for z in (.05, .17): T([(.09+.17*z, z), (.098+.17*z, z), (.098+.17*z, z+.022), (.09+.17*z, z+.022)], 18, (0, 0, -.13), (.16, .16, .17, 1))
def harpon():
    tube([(0, .75, 0), (0, -.55, 0)], .018, 8, 'x', coul=(.42, .26, .14, 1)); T([(0, .34), (.045, .10), (.02, .06), (.026, 0), (0, 0)], 6, col=LA).data.transform(Matrix.Translation((0, -.5, 0)) @ Matrix.Rotation(pi/2, 4, 'X'))
    for a in (0, pi/2, pi, 3*pi/2): objet('e', [(0, .45, 0), (.075*cos(a), .70, .075*sin(a)), (.075*cos(a), .80, .075*sin(a)), (0, .76, 0)], [(0, 1, 2, 3)], 'x', 'sommets', coul=(.60, .075, .035, 1))
pi_('charbon', charbon); pi_('marteau', marteau); pi_('seau', seau); pi_('harpon', harpon)

# ---------- raie des nuages : 7 m d'envergure ; les ailes battent dans le jeu (x = distance au corps) ----------
def raie():
    U = np.linspace(-1, 1, 49); K = np.linspace(0, 1, 27); H, B, CH, CB = [], [], [], []
    for u in U:
        a = abs(u); av = -1.55+2.05*a**1.5; ar = 1.15-.75*a**.7+.16*a**4; av = min(av, ar-.015); e = .34*(1-a)**1.7+.05*(1-a**3); h, b, c1, c2 = [], [], [], []
        for k in K:
            y = av+(ar-av)*k; g = sin(pi*k**.62)**.9 if 0 < k < 1 else 0; z = .10*a**2; x = u*3.5; h.append((x, y, z+e*g)); b.append((x, y, z-e*.45*g))
            r = np.linalg.norm([x, y]); t = noise.noise(Vector((x*2.1, y*2.1, 3))); ra = max(0, 1-abs((k*7) % 1-.5)*2.2)*smooth(.25, .5, a)*.5
            c1.append((*(np.array([.045, .055, .11])*(1+.5*t)+np.array([.03, .10, .12])*ra*.6), 1)); c2.append((*(np.array([.42, .40, .44])*(1-.35*a)*(1+.15*t)), 1))
        H.append(h); B.append(b); CH.append(c1); CB.append(c2)
    V, F = grille(H); objet('h', V, F, 'x', 'sommets', True, None, np.array(CH).reshape(-1, 4)); V, F = grille(B[::-1]); objet('b', V, F, 'x', 'sommets', True, None, np.array(CB[::-1]).reshape(-1, 4))
    P = [(0, 1.0+q*3.6, .06+.10*sin(q*4)) for q in np.linspace(0, 1, 16)]; tube(P, list(np.linspace(.10, .012, 16)), 8, 'x', coul=(.05, .06, .11, 1))
    for s in (-1, 1):
        tube([(s*.38, -1.42, .02), (s*.44, -1.72, .0), (s*.36, -2.0, -.06), (s*.24, -2.12, -.10)], [.10, .085, .06, .02], 8, 'x', coul=(.05, .06, .11, 1)); boule((s*.50, -1.28, .17), .075, (1, .62, .18, .2), (.8, 1.1, .8), 3); boule((s*.49, -1.26, .165), .10, (.02, .025, .05, 1), (.72, 1.1, .72), 3)
        for i in range(6): boule((s*(.75+.38*i), -.62+.17*i+.02*i*i, .30-.035*i), .035, (.35, .95, 1, .2), (1.6, 1, .5), 2)
pi_('raie', raie)

# ---------- aiguilles rocheuses et îles : herbe sur les replats, arbres, ruines ----------
def fbm(p, o=5): return noise.fractal(Vector(p), .9, 2.1, o)
def roche(nom, H, R, prof, g, arbres, extra=None):
    def f():
        n, m = 72, 58; P, C = [], []
        for i in range(m):
            t = i/(m-1); z = -H+H*t*1.0; l = []; c = []
            for j in range(n):
                a = 2*pi*j/n; ca, sa = cos(a), sin(a); r0 = R*prof(t); q = (ca*r0*.09+g*7, sa*r0*.09, z*.045); st = fbm((ca*1.6+g, sa*1.6, z*.05))*.34+fbm((ca*4+g, sa*4, z*.16), 4)*.17; lit = .055*(((z*.42+fbm(q)*1.3) % 1) > .5)
                r = r0*(1+st+lit)*(1 if i < m-1 else 0); l.append((r*ca, r*sa, z+(fbm((ca*r*.16+g*3, sa*r*.16, 9))*1.5*smooth(.80, 1, t)))); b = .5+.5*fbm((ca*5, sa*5, z*.3+g)); c.append((.21+.10*b, .165+.075*b, .145+.055*b, 1))
            P.append(l+[l[0]]); C.append(c+[c[0]])
        P = np.array(P); nor = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); nor /= np.maximum(np.linalg.norm(nor, axis=-1, keepdims=True), 1e-9); nz = nor[..., 2]*np.sign(np.median((nor*P*[1, 1, 0]).sum(-1))); C = np.array(C); he = (smooth(.42, .68, np.abs(nz))*smooth(-H*.5, -H*.12, P[..., 2]))[..., None]
        ve = np.array([.075, .125, .035]); C[..., :3] = C[..., :3]*(1-he)+ve*he*(1+.5*np.array([[fbm((p[0]*.4, p[1]*.4, p[2]*.4)) for p in l] for l in P])[..., None]); V, F = grille(P); objet('r', V, F, 'x', 'sommets', True, None, C.reshape(-1, 4), 50)
        haut = P[(P[..., 2] > -H*.30) & (np.abs(nz) > .62)]; haut = haut if len(haut) else P[-3]; N = 0
        for _ in range(arbres*6):
            if N >= arbres: break
            p = haut[rng.integers(len(haut))]
            if np.hypot(p[0], p[1]) < (R*.30 if extra else 0): continue
            N += 1; h = rng.uniform(2.0, 4.4); w = h*rng.uniform(.17, .24); k = rng.uniform(.75, 1.25); x, y = p[:2]+rng.normal(0, .5, 2); tube([(x, y, p[2]-.5), (x, y, p[2]+h*.3)], .13, 5, 'x', coul=(.12, .07, .04, 1))
            for e in range(3): z0 = p[2]+h*(.16+.25*e); rr = w*(1.25-.32*e); tour([(rr, 0), (rr*1.02, h*.03), (rr*.55, h*.24), (0, h*.44)], 9, 'x', (x, y, z0), coul=(.035*k, .085*k, .045*k, 1), cannel=lambda a, r, z: r*(1+.16*sin(a*5+x*9)), seuil=70)
        if extra: extra()
    pi_(nom, f)
fut = lambda t: .30+.10*np.sin(t*3)+.62*smooth(.55, .93, t)*(1-smooth(.95, 1.0, t))-.02
def ruine():
    for k in range(5): a = k*1.05-.6; x, y = 3.3*cos(a), 3.3*sin(a); h = [3.4, 3.4, 1.5, 3.4, .9][k]; T([(.42, -.8), (.42, .2), (.34, .3), (.29, h), (.40, h+.12), (.40, h+.35), (0, h+.35)], 14, (x, y, .9), (.52, .46, .38, 1))
    A = [(3.3*cos(a), 3.3*sin(a), 4.75) for a in np.linspace(-.6, .45, 7)]; tube(A, .34, 4, 'x', coul=(.52, .46, .38, 1))
roche('ile0', 62, 9.5, lambda t: .34+.12*sin(t*4)+.75*smooth(.62, .92, t)*(1-smooth(.95, 1.0, t)), 1, 11, ruine)
roche('ile1', 78, 7.0, lambda t: .95-.55*t+.22*sin(t*9)*(1-t)+.10*smooth(.8, .92, t)-.34*smooth(.95, 1, t), 2, 7)
roche('ile2', 54, 11, lambda t: .62-.10*sin(t*5)+.50*smooth(.70, .90, t)*(1-smooth(.95, 1, t)), 3, 14)
def phare():
    bl, rg = (.78, .74, .66, 1), (.60, .075, .035, 1); r = lambda z: 2.5-1.1*z/15
    for i in range(5): T([(r(3*i), 3*i), (r(3*i+3), 3*i+3)], 32, (0, 0, .3), rg if i % 2 else bl)
    T([(1.4, 15), (2.2, 15.1), (2.3, 15.35), (2.2, 15.5), (0, 15.5)], 32, (0, 0, .3), bl); T([(1.25, 15.5), (1.25, 15.9), (1.1, 15.9)], 24, (0, 0, .3), rg); T([(.0, 16), (.55, 16.1), (.75, 16.9), (.55, 17.7), (0, 17.8)], 20, (0, 0, .3), (1, .80, .42, .2)); T([(1.55, 18.0), (1.5, 18.2), (.9, 19.0), (.2, 19.7), (.12, 20.6), (0, 20.7)], 24, (0, 0, .3), rg)
    for a in np.arange(8)*pi/4: tube([(1.15*cos(a), 1.15*sin(a), 15.8), (1.15*cos(a), 1.15*sin(a), 18.4)], .06, 5, 'x', coul=NO); tube([(2.1*cos(a), 2.1*sin(a), 15.8), (2.1*cos(a), 2.1*sin(a), 16.7)], .05, 5, 'x', coul=NO)
    tube([(2.1*cos(a), 2.1*sin(a), 16.7) for a in np.linspace(0, 2*pi, 33)], .06, 5, 'x', coul=NO)
    for x, y, l in ((4.6, -2.4, 3.2), (-4.4, 2.6, 2.6)):
        bo_((x, y, 1.3), (l, 2.6, 3.0), bl, .3, .05); c, s = cos(.3), sin(.3); q = lambda a, b, z: (x+a*c-b*s, y+a*s+b*c, z); L = l/2+.25; V = [q(-L, -1.6, 2.7), q(L, -1.6, 2.7), q(L, 1.6, 2.7), q(-L, 1.6, 2.7), q(-L, 0, 4.2), q(L, 0, 4.2)]; objet('t', V, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], 'x', 'sommets', coul=rg); bo_(q(0, -1.31, 1.5), (.6, .06, .8), (1, .62, .25, .2), .3)
roche('ile_phare', 66, 15, lambda t: .50+.12*sin(t*5)+.62*smooth(.66, .92, t)*(1-smooth(.96, 1, t)), 6, 9, phare)
print({k: sum(len(p.vertices)-2 for p in o.data.polygons) for k, o in G.items()})

S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; m = bpy.data.materials.new('m'); m.use_nodes = True
for o in G.values(): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons)); o.hide_render = True
if sys.argv[1] == 'apercu':
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'teinte'; oi = nt.nodes.new('ShaderNodeObjectInfo'); c = nt.nodes.new('ShaderNodeMath'); c.operation = 'COMPARE'; c.inputs[1].default_value = .9; c.inputs[2].default_value = .04; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; me = nt.nodes.new('ShaderNodeMath'); me.operation = 'COMPARE'; me.inputs[1].default_value = .5; me.inputs[2].default_value = .04; or_ = nt.nodes.new('ShaderNodeMix'); or_.data_type = 'RGBA'; or_.inputs[7].default_value = (.7, .47, .2, 1)
    L = nt.links.new; L(a.outputs[1], c.inputs[0]); L(c.outputs[0], mx.inputs[0]); L(a.outputs[0], mx.inputs[6]); L(a.outputs[0], mu.inputs[6]); L(oi.outputs['Color'], mu.inputs[7]); L(mu.outputs[2], mx.inputs[7]); L(a.outputs[1], me.inputs[0]); L(me.outputs[0], or_.inputs[0]); L(mx.outputs[2], or_.inputs[6]); L(or_.outputs[2], b.inputs['Base Color']); L(me.outputs[0], b.inputs['Metallic']); b.inputs['Roughness'].default_value = .5
    def met(n, loc, rz=0, col=(1, 1, 1, 1), rx=0): o = bpy.data.objects.new(n, G[n].data); S.collection.objects.link(o); o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X'); o.color = col
    CL = [(.62, .33, .035, 1), (.50, .055, .03, 1), (.03, .24, .22, 1), (.16, .06, .22, 1)]
    for i in range(4):
        x = -1.35+.9*i; met('corps', (x, 0, 0), .25, CL[i]); met('tete%d' % i, (x, 0, 1.08), .25, CL[i])
        for s in (-1, 1): met('botte', (x+s*.09, 0, .13), .25); met('main', (x+s*.30, -.03, .52), .25, CL[i], pi/2)
    met('raie', (0, 40, 0), .5); met('marteau', (2.2, 0, .5)); met('harpon', (2.6, 0, .5), 1.2)
    for i, n in enumerate(('ile0', 'ile1', 'ile2', 'ile_phare')): met(n, (-60+40*i, 200, 0))
    w.node_tree.nodes['Background'].inputs[0].default_value = (.36, .42, .6, 1); l = bpy.data.lights.new('l', 'SUN'); l.energy = 4; l.color = (1, .75, .5); o = bpy.data.objects.new('l', l); o.rotation_euler = Vector((.7, .6, -.6)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera = c; S.cycles.samples = 14; S.cycles.use_denoising = True; c.data.clip_end = 900
    for i, (p, q, f, wh) in enumerate((((.3, -5, 1.2), (.3, 0, .66), 42, (1000, 420)), ((-4, 33, 4), (0, 40, 0), 38, (600, 420)), ((0, 40, 14), (0, 200, -14), 36, (1000, 480)))): S.render.resolution_x, S.render.resolution_y = wh; c.data.lens = f; c.location = p; c.rotation_euler = (Vector(q)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = os.environ['SORTIE']+f'/m{i}.png'; bpy.ops.render.render(write_still=True)
else:
    import cuisson; from cuisson import u8, n8, axe, q16; S.cycles.samples = 64; F = {'personnages': {}, 'decor': {}}
    for n, o in G.items():
        gros = n.startswith('ile'); w.light_settings.distance = 14 if gros else 2 if n == 'raie' else .4; o.hide_render = False; at = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); o.hide_render = True; F['decor' if gros else 'personnages'][n] = cuisson.lire(o)
    for f, H in F.items():
        P = np.vstack([axe(D['p']) for D in H.values()]); lo, hi = P.min(0), P.max(0); X = {}
        for n, D in H.items(): t = D['c_teinte'].copy(); t[:, :3] = np.sqrt(np.clip(t[:, :3], 0, 1)); X[n] = dict(position=q16(axe(D['p']), lo, hi), normal=n8(axe(D['n'])), teinte=u8(t), ao=u8(np.tile(D['c_ao'][:, :1], (1, 4))))
        cuisson.ecrire(os.environ['SORTIE']+f'/{f}.bin', X, dict(lo=lo.tolist(), hi=hi.tolist(), max=[1, 1]))
