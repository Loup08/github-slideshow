"""Les invités masqués. Chaque silhouette est sculptée d'un bloc dans sa pose : rien ne peut traverser rien.
Le jeu anime l'étoffe (balancement, genoux sous la robe, traîne) avec le poids « souple » de chaque sommet.
python invites.py apercu | export"""
import sys; from kit import *; from cuisson import *
bpy.ops.wm.read_factory_settings(use_empty=True)
IV, OR_, NOIR, PEAU, GANT = (.85, .8, .7), (1.0, .72, .32), (.03, .028, .03), (.72, .5, .38), (.82, .78, .7)
# teinte : rvb + a. a = 1 étoffe à colorer par personnage ; .75 doublure (seconde couleur) ; .5 métal ; 0 couleur telle quelle
def T_(c, a=0): return (*c, a)
ET, DB = T_((1, 1, 1), 1), T_((1, 1, 1), .75)
def liss(a, b, x): t = min(1, max(0, (x-a)/(b-a))); return t*t*(3-2*t)
PARTS = {}
def part(nom, f):
    n = len(OBJ); f(); os_ = [o for o, _, _ in OBJ[n:]]; del OBJ[n:]; PARTS[nom] = fusion(os_, nom); return PARTS[nom]

def plis(a, g, n=11):
    """plis irréguliers : crêtes rondes, creux serrés"""
    p = a*n/2+.7*sin(a*2+g)+.4*sin(a*3+2.1*g); s = abs(cos(p)); return .62*(1-(1-s)**1.6)+.38*(.5+.5*cos(a*n*1.63+g*3))-.55

def robe(prof, g=0, n=84, amp=.06, zsouple=1.0, plat=None, cy=1.0, orne=None, lignes=None, nplis=11, cx=0, dy=0, coul=ET, bords=()):
    """étoffe de révolution : prof = [(z, rayon)…] du haut vers le bas. plat = (direction, distance) : l'étoffe bute contre ce plan."""
    from scipy.interpolate import PchipInterpolator
    ang = [2*pi*k/n for k in range(n)]
    if bords:                              # colonnes de sommets posées pile sur les galons de l'ouverture
        b = [(-pi/2+s*q) % (2*pi) for s in (-1, 1) for q in bords]; ang = sorted([a for a in ang if min(abs(a-x) for x in b) > .022]+b); n = len(ang)
    zs = np.array([p[0] for p in prof]); rs = np.array([p[1] for p in prof]); I = PchipInterpolator(-zs, rs); z0, z1 = zs[0], zs[-1]
    Z = lignes or list(np.linspace(z0, z1, 30)); P, C = [], []
    for z in Z:
        r = float(I(-z)); e = liss(zsouple, z1, z); l, c = [], []
        for k in range(n):
            a = ang[k]; f = plis(a, g, nplis); q = r*(1+amp*(.15+1.9*e)*f); x, y = cx+q*cos(a), dy+q*sin(a)*cy
            if plat:
                d = x*plat[0][0]+y*plat[0][1]
                if d > plat[1]-.05: m = plat[1]-.05*math.exp(-(d-plat[1]+.05)/.05); x -= (d-m)*plat[0][0]; y -= (d-m)*plat[0][1]
            l.append((x, y, z)); t = coul
            if orne: t = orne(a, z, e, f) or t
            c.append(t)
        P.append(l); C += c
    V, F = grille(P, True); F = [f[::-1] for f in F]; nu = max(1, round(prof[-1][1]*2*pi*1.3)); U_ = [q/(2*pi)*nu for q in ang]+[nu+ang[0]/(2*pi)*nu]    # la couture ne se voit pas : chaque coin a sa coordonnée
    uv = [(U_[c+(1 if q else 0)], Z[l+r]*1.3) for l in range(len(Z)-1) for c in range(n) for q, r in ((0, 1), (1, 1), (1, 0), (0, 0))]
    return objet('robe', V, F, 'tissu', 'sommets', True, uv, C, 180)

def membre(pts, r, c, n=10, lis=14):
    """manche ou bras : courbe lisse, sans coude cassé"""
    from scipy.interpolate import CubicSpline
    p = np.array(pts, float); t = np.linspace(0, 1, len(p)); u = np.linspace(0, 1, lis)
    return tube([tuple(q) for q in CubicSpline(t, p)(u)], list(np.interp(u, t, r)), n, 'tissu', coul=c)

def boule(c, r, col, n=14, m=10, rot=None):
    P = [[(r[0]*sin(pi*i/m)*cos(2*pi*k/n), r[1]*sin(pi*i/m)*sin(2*pi*k/n), r[2]*cos(pi*i/m)) for k in range(n)] for i in range(m+1)]
    V, F = grille(P, True); F = [f[::-1] for f in F]; V = np.array(V)
    if rot is not None: V = V @ np.array(rot).T
    return objet('boule', V+np.array(c), F, 'tissu', 'sommets', True, None, col, 180)

def main(p, dir_, paume, col, ouv=.25, k=1.0):
    """main gantée : dir_ = sens des doigts, paume = normale de la paume"""
    d = np.array(dir_, float); d /= np.linalg.norm(d); q = np.array(paume, float); q -= d*(q@d); q /= np.linalg.norm(q); s = np.cross(d, q); M = np.stack([s, d, q], 1); p = np.array(p, float)
    boule(p+d*.045*k, (.04*k, .055*k, .019*k), col, 12, 8, M)
    for i, u in enumerate((-.028, -.01, .009, .027)):
        b = p+(d*.085+s*u)*k; l = (.068, .078, .074, .058)[i]*k; e = b+d*l*.55+q*l*ouv*.35; f = e+d*l*.42+q*l*ouv*.75
        tube([b-d*.02*k, b, e, f], [.0095*k, .0105*k, .0095*k, .007*k], 7, 'tissu', coul=col)
    b = p+(d*.03-s*.034)*k; tube([b, b-s*.016*k+d*.026*k+q*.012*k, b-s*.012*k+d*.056*k+q*.026*k], [.013*k, .0115*k, .008*k], 7, 'tissu', coul=col)

# ---------- têtes masquées ----------
def visage(motif, nez=1.0, bec=0, bas=-1.0, front=1.0, ep=.006):
    """masque : devant d'une tête, relief sculpté ; motif(u, v) -> couleur. u de -1 à 1 (oreille à oreille), v de -1 (menton) à 1 (front)"""
    n, m = 44, 46; P, C = [], []
    g = lambda x, s: math.exp(-(x/s)**2)
    for i in range(m):
        v = bas+(front-bas)*i/(m-1); l = []
        for j in range(n+1):
            u = -1+2*j/n; a = u*1.42; r = math.sqrt(max(.0, 1-(v*.93)**2)); x = .083*r**.8*sin(a)*(1-.14*max(0, -v)); y = -(.098*r**.62*cos(a)); z = .128*v
            au = abs(u); y -= nez*(.026*g(u, .085+.05*max(0, -v+.05))*liss(.42, -.12, v)*liss(-.3, -.16, v))                    # nez
            y -= .008*g(v-.38, .1)*g(au-.3, .25)-.0135*g(v-.16, .13)*g(au-.33, .17)+.007*g(v+.12, .2)*g(au-.5, .2)               # arcades, orbites, pommettes
            y -= .009*g(v+.44, .07)*g(u, .2)+.007*g(v+.56, .06)*g(u, .16)-.006*g(v+.5, .022)*g(u, .2)+.01*g(v+.82, .13)*g(u, .24)  # bouche, menton
            if bec: k = g(math.hypot(u/.34, (v+.02)/.34), 1); y -= bec*k**1.1; z -= bec*.45*k**2.2; x *= 1-.25*k
            l.append((x, y-ep, z)); C.append(motif(u, v))
        P.append(l)
    V, F = grille(P); return oriente_(objet('masque', V, F, 'tissu', 'sommets', True, None, C, 180), (0, -1, 0))
def oriente_(o, d):
    if sum(f.area*f.normal.dot(Vector(d)) for f in o.data.polygons) < 0: o.data.flip_normals()
    return o
def oeil(u, v, a=.155, b=.062): 
    x = (abs(u)-.34)/a; y = (v-.17-.03*x)/b; return x*x+y*y*(1+.5*max(0, x))
def trait(d, l=.02): return abs(d) < l
def base(u, v, fond, bord=OR_):
    o = oeil(u, v)
    if o < 1: return T_((.004, .004, .005))
    if o < 1.75: return T_(bord, .5)
    return fond
ROSE = (.45, .03, .04)
def bouche(u, v): return (u/.2)**2+((v+.5)/(.075+.02*cos(u*18)))**2 < 1
def volto(u, v):
    if bouche(u, v): return T_(OR_, .5)
    if trait(math.hypot(u, (v-.62)*1.0)-.17, .022) or math.hypot(u, v-.62) < .06 or trait(abs(u)-.62-.1*sin(v*9), .022) and v > -.5 or v > .93: return T_(OR_, .5)
    return base(u, v, T_(IV))
def lune(u, v):
    if bouche(u, v): return T_((.5, .55, .62), .5)
    return base(u, v, T_((.12, .17, .32)) if u+.25*v*v-.12 > 0 else T_((.8, .82, .86), 0), (.8, .85, .95))
def arlequin(u, v):
    a, b = math.floor(u*3+v*2.4), math.floor(u*3-v*2.4); return base(u, v, T_((.55, .03, .05)) if (a+b) % 2 else T_(IV)) if not bouche(u, v) else T_(OR_, .5)
def peste(u, v): return base(u, v, T_((.10, .065, .045)) if abs(u) > .05 or v < .3 else T_(OR_, .5))
def chat(u, v):
    if v < -.18-.12*abs(u): return T_(PEAU) if not bouche(u, v) else T_(ROSE)
    return base(u, v, T_((.025, .022, .03)) if not trait(abs(u)-.6-.3*v, .025) else T_(OR_, .5))
def colombine(u, v):
    b = -.13-.10*math.cos(u*5)
    if v < b: return T_(PEAU) if not bouche(u, v) else T_(ROSE)
    if v < b+.05 or v > .62-.12*math.cos(u*4): return T_(OR_, .5)
    return base(u, v, DB if not trait(math.hypot(abs(u)-.62, v-.3)-.12, .02) else T_(OR_, .5))
def cou(c, bas=-.22): tour([(.075, bas-.05), (.06, bas), (.052, -.12), (.055, -.05)], 14, 'tissu', coul=c)
def crane(c, k=1.0, y=.012): boule((0, y, .012), (.087*k, .098*k, .125*k), c, 20, 14)
def tricorne(c=ET):
    P, C = [], []; 
    for i, (r, z) in enumerate(((.0, .215), (.05, .213), (.082, .195), (.093, .15), (.098, .098), (.102, .085), (.14, .088), (.18, .10), (.205, .125), (.212, .142), (.207, .145), (.17, .112), (.12, .094), (.09, .08))):
        l = []
        for k in range(48):
            a = 2*pi*k/48; e = liss(.1, .2, r); w = .5+.5*cos(3*(a-pi/2)+pi); q = r*(1+.34*e*(1-w))*(1-.30*e*w); zz = z+.105*e*w-.02*e*(1-w)
            l.append((q*cos(a), q*sin(a)*1.02, zz)); C.append(T_(OR_, .5) if i in (8, 9, 10) else c)
        P.append(l)
    V, F = grille(P, True); objet('tricorne', V, F, 'tissu', 'sommets', True, None, C, 180)
def plume(o, d, l, col, larg=.045):
    P, C = [], []; d = np.array(d, float); d /= np.linalg.norm(d); s = np.cross(d, (0, 1, 0)); s /= np.linalg.norm(s); n_ = np.cross(s, d)
    for i in range(13):
        t = i/12; c = np.array(o)+d*l*t+np.array((0, 1, 0))*l*.42*t**2.4-np.array((0, 0, 1))*l*.22*t**3; w = larg*math.sin(pi*min(1, .12+t*.88)**.8)*(1+.13*(-1)**i)
        P.append([tuple(c-s*w-n_*.012*t), tuple(c-s*w*.5+n_*.006), tuple(c+n_*.013), tuple(c+s*w*.5+n_*.006), tuple(c+s*w-n_*.012*t)]); C += [col]*5
    V, F = grille(P); objet('plume', V, F, 'tissu', 'sommets', True, None, C, 180)
def coiffe(c, haut=.12):
    boule((0, .03, .10), (.098, .1, .075+haut*.5), c, 18, 12); boule((0, .055, .13+haut), (.07, .07, .06), c, 16, 10)
    for s in (-1, 1):
        for i in range(3): tube([(s*(.082-.004*i)+.012*cos(t*2.2), .055+.018*i+.012*sin(t*2.2), .06-.024*t) for t in np.linspace(0, 6-i, 20)], .0085, 6, 'tissu', coul=c)
def tete_h(m, **k): cou(T_(IV)); crane(T_(NOIR)); visage(m, **k)
def capuche(c=ET):
    P = []
    for i in range(16):
        t = i/15; a = -.15+2.0*t; l = []; R_ = .118+.012*sin(pi*t)
        for j in range(25):
            b = pi*(j/24)*1.36-pi*.18; x = -cos(b)*(R_-.02)*(1-.3*max(0, t-.72)); z = sin(b)*(R_+.045); y = -.115+.255*t-.02*sin(b)*(1-t); k = 1-.55*max(0, t-.55)**1.3*2; l.append((x*k, y+.012*sin(b*7)*t, z*(1-.35*max(0, t-.6)) -.02*t+.01))
        P.append(l)
    V, F = grille(P); oriente_(objet('capuche', V, F, 'tissu', 'sommets', True, None, [c if i > 0 else T_(OR_, .5) for i in range(16) for _ in range(25)], 180), (0, 0, 1)); fermer(P[-1], c)
def fermer(l, c): V = list(l)+[tuple(np.mean(l, 0)+np.array((0, .02, 0)))]; oriente_(objet('fond', V, [(i, i+1, len(l)) for i in range(len(l)-1)], 'tissu', 'sommets', True, None, c, 180), (0, 1, 0))
GRIS, BRUN, BLOND = T_((.78, .74, .68)), T_((.07, .035, .02)), T_((.42, .24, .09))
part('tete_volto', lambda: (tete_h(volto), tricorne()))
part('tete_lune', lambda: (tete_h(lune), capuche()))
part('tete_peste', lambda: (tete_h(peste, nez=0, bec=.23), tricorne(T_(NOIR))))
part('tete_arlequin', lambda: (tete_h(arlequin), tricorne(), plume((.10, .04, .12), (.3, .5, .8), .3, T_(IV))))
part('tete_chat', lambda: (cou(T_(PEAU)), crane(BRUN), visage(chat, nez=.8), coiffe(BRUN), [tour([(.036, 0), (.02, .045), (0, .085)], 9, 'tissu', (s*.055, -.055, .105), coul=T_(NOIR)) for s in (-1, 1)]))
part('tete_colombine', lambda: (cou(T_(PEAU)), crane(GRIS), visage(colombine, nez=.9), coiffe(GRIS, .16), [plume((.07*s, -.045, .115), (s*(.35+.3*i), .1, 1), .27-.05*i, DB if i else T_(IV)) for i in range(2) for s in (1,)], boule((.075, -.062, .115), (.018, .012, .018), T_(OR_, .5))))

# ---------- corps ----------
def croise(objs, permis=()):
    """compte les triangles qui se traversent entre membres et étoffes"""
    from mathutils.bvhtree import BVHTree
    B = [(o, BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices for p in o.data.polygons])) for o in objs]
    return [(a.name, b.name, len(x)) for i, (a, p) in enumerate(B) for b, q in B[i+1:] for x in [p.overlap(q)] if x]
def galon(z0, z1, z): return z1 < z < z0
def domino(plat=None, bras='joints', g=.6):
    """grand manteau vénitien, ouvert devant sur un gilet brodé, mantelet sur les épaules"""
    def orne(a, z, e, f):
        d = abs(math.atan2(math.sin(a+pi/2), math.cos(a+pi/2)))        # 0 devant
        if .045 < z < .075 or .299 < d < .351: return T_(OR_, .5)
        if d < .3: return DB
    robe([(1.47, .085), (1.44, .15), (1.38, .19), (1.2, .2), (1.02, .19), (.85, .215), (.5, .285), (.2, .345), (.02, .385)], g, 92, .16, 1.12, plat, .86, orne, list(np.linspace(1.47, 1.3, 6))+list(np.linspace(1.24, .1, 20))+[.077, .073, .046, .042, .02], 13, bords=(.29, .3, .35, .36))
    if bras: robe([(1.485, .07), (1.47, .12), (1.43, .185), (1.36, .232), (1.26, .285), (1.17, .315), (1.1, .335)], g+2, 72, .05, 1.4, plat, .82, lambda a, z, e, f: T_(OR_, .5) if z < 1.128 or z > 1.478 else None, [1.485, 1.478, 1.45, 1.41, 1.36, 1.3, 1.24, 1.18, 1.13, 1.127, 1.1], 9)
    robe([(1.545, .07), (1.53, .085), (1.5, .098), (1.475, .115), (1.45, .15)], .3, 48, .16, 1.55, None, 1, None, None, 22, coul=T_(IV))   # fraise de dentelle
    if bras == 'joints':
        for s in (-1, 1):
            membre([(s*.15, 0, 1.33), (s*.225, -.01, 1.12), (s*.19, -.17, 1.005), (s*.085, -.275, 1.02)], [.05, .05, .05, .055], ET, 12)
            tour([(.05, 0), (.064, .012), (.058, .03)], 14, 'tissu', (0, 0, 0), coul=T_(IV)); o = OBJ[-1][0]; o.data.transform(Matrix.Translation((s*.088, -.272, 1.02)) @ Matrix.Rotation(-s*pi/2, 4, 'Y') @ Matrix.Rotation(0, 4, 'X'))
        main((.075, -.29, 1.025), (-1, -.12, -.12), (0, 1, .15), T_(GANT), .5); main((-.07, -.318, 1.012), (1, -.05, -.06), (0, 1, .1), T_(GANT), .45)
def dame(plat=None, bras='joints', g=1.4):
    """robe de bal : corsage, jupe à la française, dentelles"""
    def orne(a, z, e, f):
        d = abs(math.atan2(math.sin(a+pi/2), math.cos(a+pi/2)))
        if .05 < z < .085 or .459 < d < .511: return T_(OR_, .5)
        if d < .46: return T_(IV) if z < .05 else DB
    robe([(1.335, .148), (1.30, .16), (1.22, .152), (1.1, .118), (1.04, .114), (.99, .15), (.92, .235), (.8, .335), (.6, .43), (.35, .51), (.15, .56), (.02, .59)], g, 108, .13, 1.0, plat, .93, orne, [1.335, 1.31, 1.28, 1.24, 1.2, 1.16, 1.12, 1.08, 1.05, 1.02, .995, .97, .94, .91, .87, .82, .76, .69, .62, .55, .48, .41, .34, .27, .2, .14, .087, .083, .052, .048, .02], 15, bords=(.45, .46, .51, .52))
    robe([(1.50, .058), (1.46, .066), (1.42, .10), (1.385, .155), (1.35, .168), (1.32, .16), (1.27, .13)], 0, 40, .0, 9, None, .8, coul=T_(PEAU)); robe([(1.372, .172), (1.35, .176), (1.325, .172), (1.30, .163)], 1, 56, .12, 1.4, None, .86, None, None, 24, coul=T_(IV))
    tour([(.064, -.008), (.069, 0), (.064, .008)], 20, 'tissu', (0, .0, 1.465), coul=T_(OR_, .5)); boule((0, -.075, 1.44), (.013, .008, .018), T_((.5, .02, .03), .5), 8, 6)
    if bras == 'joints':
        for s in (-1, 1):
            membre([(s*.168, .0, 1.345), (s*.225, .015, 1.2), (s*.21, -.09, 1.09), (s*.13, -.205, 1.05), (s*.07, -.25, 1.045)], [.058, .062, .043, .03, .026], T_(PEAU), 11); 
            membre([(s*.150, .0, 1.355), (s*.215, .008, 1.26), (s*.234, .0, 1.15), (s*.222, -.06, 1.10)], [.066, .083, .07, .062], ET, 13)
            robe([(1.12, .058), (1.08, .075), (1.03, .098)], s, 32, .13, 1.1, None, 1, None, [1.12, 1.09, 1.06, 1.03], 13, cx=s*.224, dy=-.055, coul=T_(IV))
        main((.07, -.25, 1.045), (-1, -.1, -.1), (0, 1, .2), T_(PEAU), .5, .92); main((-.066, -.272, 1.034), (1, -.05, -.08), (0, 1, .15), T_(PEAU), .45, .92)
n = len(OBJ); domino(); print('cape et manches :', [c for c in croise([o for o, _, _ in OBJ[n:]]) if c[0].startswith('robe') and c[1].startswith('tube')], [(o.name, len(o.data.vertices)) for o, _, _ in OBJ[n:n+3]]); [bpy.data.objects.remove(o) for o, _, _ in OBJ[n:]]; del OBJ[n:]
part('domino', domino); part('dame', dame)

# ---------- couple qui valse : elle en (0, -DP), lui en (0, +DP), face à face ----------
def bouge(objs, M):
    for o in objs: o.data.transform(M)
def couple():
    YF, YH = -.30, .20                 # centres ; plan de contact y = 0 pour les étoffes basses
    n = len(OBJ); dame(((0, -1), .285), None, 1.4); bouge([o for o, _, _ in OBJ[n:]], Matrix.Translation((0, YF, 0)) @ Matrix.Rotation(pi, 4, 'Z'))
    n = len(OBJ); domino(((0, -1), .185), None, .6); bouge([o for o, _, _ in OBJ[n:]], Matrix.Translation((0, YH, 0)))
    # lui : bras droit (x < 0) dans son dos à elle, bras gauche (x > 0) tendu ; elle : main sur l'épaule, l'autre dans la sienne
    h0 = n
    membre([(-.165, YH, 1.37), (-.285, YH-.06, 1.25), (-.285, YF+.10, 1.2), (-.20, YF-.10, 1.215), (-.13, YF-.155, 1.22)], [.064, .056, .048, .043, .038], ET, 12, 18)
    main((-.135, YF-.158, 1.22), (1, -.1, .12), (-.1, 1, 0), T_(GANT), .12)
    m = (.56, -.05, 1.36)
    membre([(.165, YH, 1.375), (.33, YH+.02, 1.30), (.47, YH-.12, 1.31), (m[0]-.02, m[1]+.06, 1.335)], [.064, .056, .047, .04], ET, 12, 18); main((m[0]-.025, m[1]+.065, 1.335), (.35, -.8, .35), (-.5, -.3, .5), T_(GANT), .55)
    for o, _, _ in OBJ[h0:]:               # son manteau à lui : troisième couleur
        for c in o.data.color_attributes['teinte'].data:
            if c.color[3] > .99: c.color = (*c.color[:3], .88)
    membre([(.155, YF, 1.345), (.30, YF-.02, 1.27), (.44, YF+.08, 1.29), (m[0]-.03, m[1]-.055, 1.36)], [.055, .043, .034, .025], T_(PEAU), 11, 16); main((m[0]-.032, m[1]-.05, 1.362), (.25, .85, .2), (.35, -.1, -.8), T_(PEAU), .45, .92)
    membre([(-.155, YF, 1.35), (-.262, YF+.03, 1.36), (-.27, YF+.23, 1.44), (-.19, YH-.03, 1.478)], [.055, .043, .034, .026], T_(PEAU), 11, 16); main((-.195, YH-.035, 1.478), (.55, .8, -.05), (.1, 0, -1), T_(PEAU), .3, .92)
    membre([(.145, YF, 1.355), (.21, YF-.01, 1.33), (.27, YF-.018, 1.29)], [.064, .08, .062], ET, 13); membre([(-.145, YF, 1.355), (-.2, YF+.005, 1.365), (-.25, YF+.03, 1.362)], [.064, .078, .06], ET, 13)
part('couple', couple)
print({k: sum(len(p.vertices)-2 for p in o.data.polygons) for k, o in PARTS.items()})
HT = {'domino': (0, 0, 1.665), 'dame': (0, -.01, 1.60)}      # centre de la tête
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'

if sys.argv[1] == 'apercu':
    m = bpy.data.materials.new('t'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .55; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'teinte'; oi = nt.nodes.new('ShaderNodeObjectInfo')
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .7; me = nt.nodes.new('ShaderNodeMath'); me.operation = 'COMPARE'; me.inputs[1].default_value = .5; me.inputs[2].default_value = .1
    nt.links.new(at.outputs['Alpha'], gt.inputs[0]); nt.links.new(at.outputs['Alpha'], me.inputs[0]); nt.links.new(gt.outputs[0], mx.inputs[0]); nt.links.new(at.outputs['Color'], mx.inputs[6]); nt.links.new(oi.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color']); nt.links.new(me.outputs[0], b.inputs['Metallic'])
    for o in PARTS.values(): o.data.materials.clear(); o.data.materials.append(m); o.hide_render = True
    def met(n, loc, rz=0, col=(.3, .02, .04, 1), dz=0, dy=0):
        o = bpy.data.objects.new(n, PARTS[n].data); S.collection.objects.link(o); o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Translation((0, dy, dz)); o.color = col
    L = [('domino', 'tete_volto', (.05, .06, .1, 1)), ('dame', 'tete_colombine', (.35, .03, .06, 1)), ('domino', 'tete_peste', (.03, .03, .035, 1)), ('dame', 'tete_chat', (.03, .16, .13, 1)), ('domino', 'tete_lune', (.05, .08, .22, 1)), ('domino', 'tete_arlequin', (.3, .02, .03, 1))]
    for i, (c, t, k) in enumerate(L): x = -3.4+i*1.25; h = HT[c]; met(c, (x, 0, 0), .35, k); met(t, (x, 0, 0), .35, k, h[2], h[1])
    for x, a in ((4.5, 0), (6.3, pi/2)):
        met('couple', (x, 0, 0), a, (.12, .02, .16, 1)); M = lambda y, z, r: Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, y, z)) @ Matrix.Rotation(r, 4, 'Z')
        for t, y, z, r in (('tete_colombine', -.29, 1.60, pi-.35), ('tete_volto', .20, 1.68, -.3)): o = bpy.data.objects.new(t, PARTS[t].data); S.collection.objects.link(o); o.matrix_world = M(y, z, r); o.color = (.12, .02, .16, 1)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .37, .42, 1)
    l = bpy.data.lights.new('l', 'AREA'); l.energy = 700; l.size = 3; l.color = (1, .8, .6); o = bpy.data.objects.new('l', l); o.location = (-2, -5, 5); o.rotation_euler = (Vector((2, 5, -4))).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera = c; S.cycles.samples = 16; S.cycles.use_denoising = True; c.data.type = 'ORTHO'
    for i, (p, k, rx, ry) in enumerate((((1.45, -9, .95), 11, 1500, 300), ((-2.0, -9, 1.3), 3.8, 1500, 430), ((5.4, -9, 1.2), 3.2, 1500, 500))):
        c.location = p; c.rotation_euler = (pi/2, 0, 0); c.data.ortho_scale = k; S.render.resolution_x, S.render.resolution_y = rx, ry; S.render.filepath = os.environ['SORTIE']+f'/inv{i}.png'; bpy.ops.render.render(write_still=True)
else:
    G = {}; m = bpy.data.materials.new('ao')
    w = bpy.data.worlds.new('w'); S.world = w; w.light_settings.distance = .6; S.cycles.samples = 160
    for n, o in list(PARTS.items()):       # versions légères pour le lointain
        q = bpy.data.objects.new(n+'_loin', o.data.copy()); S.collection.objects.link(q); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = .2 if n in ('domino', 'dame', 'couple') else .17
        bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.modifier_apply(modifier='d'); PARTS[q.name] = q
    for n, o in PARTS.items():
        o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons))
        for q in PARTS.values(): q.hide_render = q is not o
        at = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
        a = np.zeros(4*len(o.data.vertices)); at.data.foreach_get('color', a); a = a.reshape(-1, 4)[:, 0]; ar = np.zeros(2*len(o.data.edges), int); o.data.edges.foreach_get('vertices', ar); ar = ar.reshape(-1, 2)
        for _ in range(6 if not n.endswith('loin') else 2):     # lissage de proche en proche : pas de taches sur l'étoffe
            so = np.bincount(ar[:, 0], a[ar[:, 1]], len(a))+np.bincount(ar[:, 1], a[ar[:, 0]], len(a)); nb = np.bincount(ar.ravel(), minlength=len(a)); a = .4*a+.6*so/np.maximum(nb, 1)
        at.data.foreach_set('color', np.repeat(a[:, None], 4, 1).ravel()); D = lire(o); G[n] = D
    lo, hi = np.array([-1.2, -.3, -1.2]), np.array([1.2, 2.1, 1.2]); H = {}
    for n, D in G.items():
        t = D['c_teinte'].copy(); t[:, :3] = np.sqrt(np.clip(t[:, :3], 0, 1))
        H[n] = dict(position=q16(axe(D['p']), lo, hi), normal=n8(axe(D['n'])), uv=np.clip(np.round(D['uv_uv']*1024), -32768, 32767).astype(np.int16), teinte=u8(t), ao=u8(np.tile(D['c_ao'][:, :1], (1, 4))))
    ecrire(os.environ['SORTIE']+'/invites.bin', H, dict(lo=lo.tolist(), hi=hi.tolist(), max=[1, 1]))
