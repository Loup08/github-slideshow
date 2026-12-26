"""La salle du bal : architecture, meubles, lumières. python salle.py apercu | cuire <taille carte> <échantillons>"""
import sys; from kit import *
import random; R = random.Random(7)
W, L, HG, HP, CX = 9.0, 13.0, 6.0, 10.4, 5.8
BAIES = [-8.8, -4.4, 0.0, 4.4, 8.8]; COLS = [-11, -6.6, -2.2, 2.2, 6.6, 11]
FL = []           # flammes : x, y, z, taille
INFO = {}
bpy.ops.wm.read_factory_settings(use_empty=True)

def oriente(o, d=None, p=None):
    """retourne les faces si elles tournent le dos à la direction d, ou au point p"""
    m = o.data; s = 0
    for f in m.polygons: s += f.area*(f.normal.dot(Vector(d)) if d else f.normal.dot(Vector(p)-f.center))
    if s < 0: m.flip_normals()
    return o

# ---------- murs ----------
G = lambda u, z, p: (-W-p, u, z)      # mur des fenêtres (p vers l'extérieur)
D = lambda u, z, p: (W+p, u, z)       # mur des miroirs
A = lambda u, z, p: (u, L+p, z)       # mur du grand escalier
B = lambda u, z, p: (u, -L-p, z)      # mur des portes
bas = [(y, 2.3, .35, 3.6) for y in BAIES]; hauts = [(y, 1.6, 7.0, 8.75) for y in BAIES]
def murs(plan, d, percer):
    a = mur_perce(plan, -L, L, 0, HG, bas if percer else [], 'damas', tableau=.4 if percer else 0, mat2='stuc')
    b = mur_perce(plan, -L, L, HG, HP, hauts if percer else [], 'damas', tableau=.4 if percer else 0, mat2='stuc')
    oriente(a, d); oriente(b, d)
murs(G, (1, 0, 0), True); murs(D, (-1, 0, 0), False)
oriente(mur_perce(A, -W, W, 0, HP, [], 'damas'), (0, -1, 0)); oriente(mur_perce(B, -W, W, 0, HP, [], 'damas'), (0, 1, 0))
o = objet('sol', [(-W, -L, 0), (W, -L, 0), (W, L, 0), (-W, L, 0)], [(0, 1, 2, 3)], 'sol', 'carte')
oriente(objet('plafond', [(-W, -L, HP), (W, -L, HP), (W, L, HP), (-W, L, HP)], [(0, 1, 2, 3)], 'plafond', 'carte'), (0, 0, -1))

M_cadre = [(-.02, .0), (-.02, .05), (.03, .07), (.05, .115), (.09, .12), (.12, .075), (.16, .07), (.18, .1), (.215, .09), (.23, 0)]
def cadre(plan, c, l, b, s, d, prof=M_cadre, k=1, mat='or', n=16, pp=0):
    pts = [plan(u, z, pp) for u, z in arc(c, l, b, s, 0, n)]; h = Vector(d); a = Vector(pts[1])-Vector(pts[0])
    if a.cross(h).dot(Vector(plan(c, b, 0))-Vector(plan(c-l/2, b, 0))) > 0: pts = pts[::-1]
    return oriente(profil(pts, [(x*k, y*k) for x, y in prof], mat, haut=d, seuil=50), d)
def rect(plan, u0, u1, z0, z1, d, prof, mat='or', pp=0):
    pts = [plan(u, z, pp) for u, z in ((u0, z0), (u0, z1), (u1, z1), (u1, z0))]; h = Vector(d); a = Vector(pts[1])-Vector(pts[0])
    if a.cross(h).dot(Vector(pts[2])-Vector(pts[1])) > 0: pts = pts[::-1]
    return oriente(profil(pts, prof, mat, ferme=True, haut=d, seuil=50), d)
M2 = [(0, 0), (0, .04), (.03, .06), (.06, .05), (.08, .0)]
FIN = [(0, 0), (.0, .022), (.018, .034), (.036, .022), (.036, 0)]

for plan, d in ((G, (1, 0, 0)), (D, (-1, 0, 0))):
    for c, l, b, s in bas: cadre(plan, c, l, b, s, d)
    if plan is G:
        for c, l, b, s in hauts: cadre(plan, c, l, b, s, d, k=.75)
    for y in COLS:                      # trumeaux : boiserie, panneau de damas bordé d'or
        l = .72 if abs(y) < 11 else .5; y0 = y if abs(y) < 11 else y+math.copysign(.62, y)
        x0, x1 = (-W, -W+.07) if plan is G else (W-.07, W)
        boite(x0, x1, y0-l, y0+l, 0, 1.0, 'bois', sans='g' if plan is G else 'd')
        rect(plan, y0-l+.14, y0+l-.14, .26, .86, d, FIN, pp=-.07); rect(plan, y0-l+.1, y0+l-.1, 1.25, 4.9, d, FIN)
        profil([plan(y0-l, 1.0, 0), plan(y0+l, 1.0, 0)][::1 if plan is D else -1], [(0, 0), (.1, 0), (.11, .035), (.08, .06), (0, .06)], 'or', haut=(0, 0, 1))
# corniche haute et plinthe, tout autour
T = [(-W, -L, 0), (-W, L, 0), (W, L, 0), (W, -L, 0)]
def tourne(z, prof, mat): return profil([(x, y, z) for x, y, _ in T], prof, mat, ferme=True, seuil=40)
tourne(HP-.62, [(0, 0), (.05, .02), (.06, .1), (.14, .14), (.16, .22), (.3, .34), (.34, .42), (.46, .5), (.5, .62)], 'or')
tourne(0, [(.09, 0), (.09, .2), (.05, .24), (.0, .25)], 'bois')

# ---------- fenêtres : croisillons, rideaux ----------
fen = []
for grp, w in ((bas, .05), (hauts, .045)):
    for c, l, b, s in grp:
        fen.append([c, l, b, s]); r = l/2
        for u in (-l/6*1, l/6*1): tube([G(c+u, z, .3) for z in np.linspace(b, s+math.sqrt(r*r-u*u), 7)], w/2, 4, 'fer')
        n = 5 if grp is bas else 3
        for i in range(n+1): z = b+(s-b)*i/n; tube([G(c+u, z, .3) for u in np.linspace(-r, r, 5)], w/2*(1.5 if i in (0, n) else 1), 4, 'fer')
        tube([G(c+r*.5*cos(a), s+r*.5*sin(a), .3) for a in np.linspace(0, pi, 10)], w/2, 4, 'fer')
INFO['fenetres'] = fen
def pan(c, cote):
    """demi-rideau : tringle à 5.15 m, embrasse à 1.55 m"""
    P = []; nt, ns = 20, 34
    for t in np.linspace(0, 1, nt):
        z = 5.12*(1-t)+.015; zt = 1.55; larg_h, larg_t, larg_b = 1.42, .26, .5
        if z > zt: k = ((z-zt)/(5.13-zt)); la = larg_t+(larg_h-larg_t)*k**1.7
        else: k = (zt-z)/zt; la = larg_t+(larg_b-larg_t)*(1-(1-k)**2.2)
        A_ = .035+.05*(1-la/larg_h)+.03*min(1, abs(z-zt)/.35)*(1-la/larg_h); P.append([])
        for s in np.linspace(0, 1, ns):
            f = sin(2*pi*6.0*s+1.3*sin(3.1*s+c)+.5*sin(2.4*t+c)); f = f*(1-.25*f*f)
            P[-1].append((-W+.24+A_*f, c+cote*(1.62-la*s), z-.10*s*(1-k if z > zt else 0)))
    V, F = grille(P); uv = [(j/ns*1.6, i/nt*5) for i in range(nt) for j in range(ns)]
    oriente(objet('rideau', V, F, 'velours', 'sommets', True, uv, None, 180), (1, 0, 0))
    tube([(-W+.24+.17*cos(a), c+cote*(1.49+.17*sin(a)), 1.55+.03*sin(a)) for a in np.linspace(0, 2*pi, 13)], .022, 5)
    tube([(-W+.4, c+cote*1.36, 1.55-.02*i) for i in range(12)], [.012, .012, .03, .034, .02, .026, .03, .034, .037, .04, .042, .043], 6)
for c in BAIES:
    pan(c, 1); pan(c, -1)
    P = []                               # lambrequin drapé
    for v in np.linspace(0, 1, 7):
        P.append([])
        for u in np.linspace(-1, 1, 37):
            f = abs(sin(1.5*pi*(u+1))); z = 5.36-v*(.34+.34*f); P[-1].append((-W+.36+.06*sin(v*9+f*2)*v+.05*sin(v*pi), c+1.7*u, z))
    V, F = grille(P); oriente(objet('lambrequin', V, F, 'velours', 'sommets', True, None, None, 180), (1, 0, 0))
    tube([(-W+.40+.06*sin(9+abs(sin(1.5*pi*(u+1)))*2), c+1.7*u, 5.36-(.34+.34*abs(sin(1.5*pi*(u+1))))) for u in np.linspace(-1, 1, 37)], .02, 5)
    tube([(-W+.34, c+u, 5.4) for u in np.linspace(-1.75, 1.75, 6)], .04, 8)
    for s in (-1, 1): tour([(0, -.09), (.06, -.07), (.09, 0), (.06, .07), (0, .09)], 10, 'or', (-W+.34, c+s*1.8, 5.4))

# ---------- colonnes, galerie ----------
def feuille(c, a, r, z, h, l):
    P = []
    for t in np.linspace(0, 1, 6):
        P.append([]); e = r+.02+.045*t+.13*max(0, t-.55)**1.4*2.2; zz = z+h*(t-.35*max(0, t-.7)**1.5*4)
        for u in (-1, -.5, 0, .5, 1):
            w = l*(sin(pi*min(1, .25+t*.62)))*u; k = e-.03*abs(u)+.015*(u == 0); P[-1].append((c[0]+k*cos(a)-w*sin(a), c[1]+k*sin(a)+w*cos(a), zz))
    V, F = grille(P); oriente(objet('feuille', V, F, 'or', 'sommets', True, None, None, 180), (cos(a), sin(a), 0))
def colonne(x, y):
    c = (x, y, 0); boite(x-.42, x+.42, y-.42, y+.42, 0, .12, 'stuc', 'sommets', sans='b'); boite(x-.37, x+.37, y-.37, y+.37, .12, .72, 'verde', sans='bh'); boite(x-.42, x+.42, y-.42, y+.42, .72, .8, 'or', 'sommets')
    tour([(.4, .8), (.42, .84), (.4, .89), (.35, .9), (.34, .94), (.36, .97), (.35, 1.0), (.315, 1.02)], 24, 'or', c)
    tour([(.31, 1.0)]+[(.31-.045*(k/12)**1.6, 1.02+3.5*k/12) for k in range(13)], 26, 'verde', c, uvk=(2, 1))
    tour([(.265, 4.5), (.3, 4.53), (.3, 4.57), (.262, 4.6), (.255, 4.7), (.27, 5.0), (.34, 5.2)], 20, 'or', c)
    for k in range(8): feuille(c, 2*pi*k/8, .25, 4.6, .3, .1); feuille(c, 2*pi*(k+.5)/8, .25, 4.75, .4, .1)
    for i in (-1, 1):
        for j in (-1, 1):
            a = math.atan2(j, i); tube([(x+(.33+.105*(1-t)*cos(t*11+.6))*cos(a), y+(.33+.105*(1-t)*cos(t*11+.6))*sin(a), 5.1+.105*(1-t)*sin(t*11+.6)) for t in np.linspace(0, .85, 14)], .024, 5)
    boite(x-.4, x+.4, y-.4, y+.4, 5.2, 5.3, 'or', 'sommets')
for x in (-CX, CX):
    s = math.copysign(1, x)
    for y in COLS: colonne(x, y)
    a, b = sorted((x-s*.36, x+s*.36)); boite(a, b, -L, L, 5.3, 5.62, 'stuc')                  # architrave
    a, b = sorted((x-s*.6, W*s)); oriente(boite(a, b, -L, L, 5.62, HG, 'stuc'))if 0 else boite(a, b, -L, L, 5.62, HG, 'stuc')
    ch = [(x-s*.36, -L, 5.3), (x-s*.36, L, 5.3)]; ch = ch if s < 0 else ch[::-1]
    oriente(profil([(ch[0][0], p, 5.3) for p in np.linspace(ch[0][1], ch[1][1], 40)], [(0, 0), (.03, 0), (.03, .1), (.05, .12), (.05, .22), (.12, .3), (.24, .34), (.27, .42), (.27, .54), (.31, .6), (.31, .7), (.24, .72)], 'or', seuil=40), (-s, 0, 0))
    xb = x-s*.42
    for k in range(int(2*L/.36)):
        y = -L+.2+k*.36
        if min(abs(y-c) for c in COLS) > .2: tour([(.05, 0), (.028, .1), (.062, .27), (.024, .52), (.05, .68)], 6, 'stuc', (xb, y, HG+.06))
    for y in COLS: boite(xb-.12, xb+.12, y-.14, y+.14, HG, HG+.9, 'stuc', 'sommets', sans='b')
    P = [(xb, p, 0) for p in np.linspace(-L, L, 40)]
    for z, r in ((HG+.03, .07), (HG+.79, .075)): oriente(profil([(p[0]+r, p[1], z-.035) for p in P], [(0, 0), (.02, .035), (0, .075), (-r, .09), (-2*r, .075), (-2*r-.02, .035), (-2*r, 0)], 'stuc' if z < 6.5 else 'bois', seuil=60), (0, 0, 1))
# plafond à caissons
for x in (-CX, -CX/3, CX/3, CX): boite(x-.16, x+.16, -L, L, HP-.34, HP, 'stuc', sans='h'); 
for y in COLS: boite(-W, W, y-.16, y+.16, HP-.32, HP, 'stuc', sans='h')
xs = [-W+.4, -CX, -CX/3, CX/3, CX, W-.4]; ys = [-L+.4]+COLS+[L-.4]
for i in range(5):
    for j in range(len(ys)-1):
        a, b, c, d = xs[i]+.16*(i > 0), xs[i+1]-.16*(i < 4), ys[j]+.16*(j > 0), ys[j+1]-.16*(j < 6)
        profil([(a, c, HP-.16), (a, d, HP-.16), (b, d, HP-.16), (b, c, HP-.16)], [(0, 0), (.05, .03), (.06, .08), (.12, .12), (.14, .16)], 'or', ferme=True, seuil=40)

# ---------- grand escalier ----------
N, HM, PR, Y0 = 12, .18, .32, 6.7; YP = Y0+N*PR; ZP = N*HM
def dem(k): return 2.7+1.5*max(0, 1-k/10)**2
def bord(k, u, l=None): return ((l or dem(k))*u, Y0+k*PR-.75*(1-k/N)*(1-((l or dem(k))*u/dem(k))**2))
us = np.linspace(-1, 1, 23)
for k in range(N):
    P = [[(*bord(k, u), k*HM) for u in us], [(*bord(k, u), (k+1)*HM-.03) for u in us]]; V, F = grille(P); objet('contremarche', V, F, 'marbre', 'sommets', True, None, None, 20)
    q = [(bord(k, u)[0], bord(k, u)[1]-.03, (k+1)*HM-.03) for u in us]; P = [q, [(a, b, c+.03) for a, b, c in q], [(bord(k, u)[0], bord(min(k+1, N), u, None)[1]+.1, (k+1)*HM) for u in us]]
    V, F = grille(P); objet('marche', V, F, 'marbre', 'sommets', True, None, None, 20)
    c = 1.35/dem(k); uu = np.linspace(-c, c, 9); e = .012
    q0 = [(bord(k, u)[0], bord(k, u)[1]-.042, k*HM+e) for u in uu]; q1 = [(a, b, (k+1)*HM+e) for a, b, _ in q0]; q2 = [(bord(k, u)[0], Y0+(k+1)*PR+.02-.75*(1-(k+1)/N)*(1-(bord(k, u)[0]/dem(k+1))**2), (k+1)*HM+e) for u in uu]
    V, F = grille([q0, q1, q2]); objet('tapis', V, F, 'tapis', 'sommets', True, [(p[0]/2.7+.5, i*.3+k*.6) for i, l in enumerate((q0, q1, q2)) for p in l], None, 40)
boite(-CX+.3, CX-.3, YP, L, 0, ZP, 'marbre', sans='bg d'); objet('tapis2', [(-1.35, YP-.05, ZP+.013), (1.35, YP-.05, ZP+.013), (1.35, L-.02, ZP+.013), (-1.35, L-.02, ZP+.013)], [(0, 1, 2, 3)], 'tapis', 'carte', uv=[(0, 0), (1, 0), (1, 1.6), (0, 1.6)])
def limon(s):
    b = [(s*(dem(k)+.1), bord(k, 1)[1]) for k in np.linspace(-.3, N, 25)]; z = [max(0, k)*HM for k in np.linspace(-.3, N, 25)]
    for i in range(24):
        for j in (0, .5):
            x, y, h = b[i][0]*(1-j)+b[i+1][0]*j, b[i][1]*(1-j)+b[i+1][1]*j, z[i]*(1-j)+z[i+1]*j
            if (2*i+(j > 0)) % 2 == 0 or i < 0: tour([(.05, 0), (.028, .1), (.06, .27), (.024, .52), (.05, .7)], 6, 'or', (x, y, h+.1))
    P = [[(x-s*.17, y, 0) for (x, y) in b], [(x-s*.17, y, h+.15) for (x, y), h in zip(b, z)], [(x+s*.12, y, h+.15) for (x, y), h in zip(b, z)], [(x+s*.12, y, 0) for (x, y) in b]]
    V, F = grille(P); oriente(objet('limon', V, F, 'marbre', 'sommets', True, None, None, 30), (s, 0, .5))
    tube([(x, y, h+.84) for (x, y), h in zip(b, z)], .055, 8, 'bois')
    x, y = b[0]; boite(x-.24, x+.24, y-.42, y+.06, 0, 1.02, 'marbre', 'sommets', sans='b'); boite(x-.28, x+.28, y-.46, y+.1, 1.02, 1.1, 'or', 'sommets')
    xs = np.arange(dem(N)+.35, CX-.5, .3)
    for q in xs: tour([(.05, 0), (.028, .1), (.06, .27), (.024, .52), (.05, .7)], 6, 'or', (s*q, YP+.12, ZP))
    tube([(s*q, YP+.12, ZP+.74) for q in (dem(N)+.05, 3.6, 4.4, CX-.35)], .055, 8, 'bois'); return (x, y-.18, 1.1)
PIL = [limon(-1), limon(1)]
for s in (-1, 1): cadre(lambda u, z, p: (u, YP+p, z), s*4.1, 1.1, .2, 1.25, (0, -1, 0), k=.55)

# ---------- portes ----------
def porte(plan, d, l, h, z0):
    e = [plan(u, z, -.05) for u, z in ((-l/2, z0), (l/2, z0), (l/2, z0+h), (-l/2, z0+h))]; oriente(objet('porte', e, [(0, 1, 2, 3)], 'bois', 'carte'), d)
    rect(plan, -l/2, l/2, z0-.0, z0+h, d, [(x*1.3, y*1.3) for x, y in M_cadre])
    for s in (-1, 1):
        a, b = sorted((s*.09, s*(l/2-.12)))
        for q0, q1 in ((.12, .3), (.34, .66), (.7, .95)): rect(plan, a, b, z0+h*q0, z0+h*q1, d, [(x*1.5, y*1.3) for x, y in FIN], pp=-.05)
        p = plan(s*.05, z0+1.05, -.12); tour([(0, -.05), (.035, -.035), (.05, 0), (.035, .035), (0, .05)], 10, 'or', p)
    tube([plan(0, z0+z, -.055) for z in np.linspace(0, h, 9)], .02, 4)
    pts = [plan(u, z0+h+.3, 0) for u in np.linspace(-l/2-.35, l/2+.35, 9)]; oriente(profil(pts, [(0, 0), (.1, .02), (.12, .1), (.24, .16), (.26, .24), (0, .26)], 'or'), d)
porte(A, (0, -1, 0), 2.2, 3.3, ZP); porte(B, (0, 1, 0), 2.8, 4.2, 0)
for plan, d, trous in ((A, (0, -1, 0), 1.75), (B, (0, 1, 0), 0)):      # corniche et panneaux des murs du fond
    for a, b in (((-CX+.3, -trous), (trous, CX-.3)) if trous else ((-CX+.3, CX-.3),)):
        q = [plan(u, 5.62, 0) for u in np.linspace(a, b, 14)]; q = q if d[1] > 0 else q
        o = profil(q if d[1] < 0 else q[::-1], [(0, 0), (.05, 0), (.06, .1), (.14, .18), (.2, .22), (.22, .32), (.12, .38), (0, .38)], 'or', seuil=40); oriente(o, d)
    for a, b in ((-8.6, -6.3), (-5.2, -2.1), (2.1, 5.2), (6.3, 8.6)): rect(plan, a, b, 6.5, 9.4, d, M2); rect(plan, a+.14, b-.14, 6.64, 9.26, d, FIN)
    if plan is B: rect(plan, -1.6, 1.6, 6.5, 9.4, d, M2); rect(plan, -1.46, 1.46, 6.64, 9.26, d, FIN)
    for s in (-1, 1): rect(plan, *sorted((s*2.05, s*5.35)), (2.45 if plan is A else 1.0), 5.35, d, FIN)
for y in COLS[1:-1]: rect(D, y-.55, y+.55, 6.45, 9.4, (-1, 0, 0), FIN); rect(G, y-.9, y+.9, 6.45, 9.4, (1, 0, 0), FIN)
# horloge
ZH, RH = 8.05, 1.3; tour([(RH-.03, -.0), (RH-.03, .1), (RH+.05, .16), (RH+.1, .22), (RH+.2, .2), (RH+.24, .12), (RH+.3, .12), (RH+.34, 0)], 48, 'or', (0, 0, 0)); o = OBJ[-1][0]; o.data.transform(Matrix.Translation((0, L, ZH)) @ Matrix.Rotation(pi/2, 4, 'X')); INFO['horloge'] = [0, L-.03, ZH, RH]
for k in range(16): a = 2*pi*k/16; tube([(q*cos(a), L-.06, ZH+q*sin(a)) for q in (RH+.3, RH+(.5 if k % 2 else .72))], [.06, .004], 6)

# ---------- meubles ----------
lus = importe('Chandelier_03', 'or', 5200); bra = importe('brass_candleholders', 'or', 2600, noeuds=['holder_03']); cou = importe('brass_goblets', 'or', 170, noeuds=['goblet_01'])
bus = importe('marble_bust_01', 'marbre', 2000); cad = importe('fancy_picture_frame_02', 'or', 1300); fau = importe('ArmChair_01', 'fauteuil', 2000); vas = importe('brass_vase_01', 'or', 900)
HL = lus['taille'][2]
import collections
def pointes(o, z0, r):
    P = np.array([v.co for v in o.data.vertices]); P = P[P[:, 2] > z0]; C = []
    for p in P[np.argsort(-P[:, 2])]:
        if all(np.hypot(*(p[:2]-c[:2])) > r for c in C): C.append(p)
    return C
# bougies du lustre, relevées sur le modèle d'origine (base à -1.041) : 6 en haut, 12 autour
pl = [(x, y, z+1.041+.08) for z, l in ((-.662, ((.107, -.204), (-.114, .195), (.228, -.011), (-.228, -.001), (-.107, -.204), (.113, .195))), (-.739, ((.071, -.342), (.241, -.252), (-.082, .334), (-.249, .239), (.329, -.112), (.337, .08), (-.332, .096), (-.334, -.096), (-.242, -.251), (-.072, -.342), (.249, .238), (.083, .335)))) for x, y in l]
pb = pointes(bra, .6, .05)
def ivoire(o, C, h, r=.02):
    a = o.data.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT')
    for v in o.data.vertices:
        k = any(math.hypot(v.co.x-c[0], v.co.y-c[1]) < r and v.co.z > c[2]-h for c in C); a.data[v.index].color = (2.2, 2.6, 4.2, 0) if k else (1, 1, 1, 1)
ivoire(lus, pl, .15); ivoire(bra, pb, .24)
LUS = [(0, -8.2, 6.2, 2.9), (0, -1.6, 5.7, 3.7), (0, 4.6, 6.4, 2.9)]
for x, y, z, k in LUS:
    pose(lus, 'or', (x, y, z), .2, k); c, s = cos(.2), sin(.2); FL += [[x+k*(p[0]*c-p[1]*s), y+k*(p[0]*s+p[1]*c), z+k*p[2]-.01, .16] for p in pl]
    tube([(x, y, q) for q in np.linspace(z+k*HL-.02, HP, 8)], .025, 6)
def chandelier(x, y, z, k=1.0, rz=0):
    pose(bra, 'or', (x, y, z), rz, k); FL.extend([[x+k*(p[0]*cos(rz)-p[1]*sin(rz)), y+k*(p[0]*sin(rz)+p[1]*cos(rz)), z+k*p[2]-.015, .075*k**.5] for p in pb])
for p in PIL: chandelier(*p, 1.35, .3)
def bougie(x, y, z):
    tour([(.05, -.03), (.055, 0), (.02, .005)], 8, 'or', (x, y, z)); tour([(.018, 0), (.017, .16), (.004, .165)], 7, 'or', (x, y, z), coul=(2.2, 2.6, 4.2, 0)); FL.append([x, y, z+.165, .09])
def applique(x, y, z, d):
    n = (d[0], d[1]); t = (-d[1], d[0]); tour([(0, 0), (.02, .0), (.075, .06), (.08, .16), (.05, .26), (.02, .32), (0, .36)], 10, 'or', (x, y, z-.12))
    for u in (-1, 0, 1):
        q = lambda r, w, h: (x+n[0]*r+t[0]*w*u, y+n[1]*r+t[1]*w*u, z+h)
        tube([q(.04, .02, 0), q(.1, .08, -.07), q(.18, .15, -.07), q(.23, .19, .0), q(.23, .19, .09)], [.02, .017, .016, .015, .014], 6); bougie(*q(.23, .19, .11))
for x in (-CX, CX):
    s = math.copysign(1, x)
    for y in COLS: applique(x-s*.29, y, 2.75, (-s, 0))
for y in COLS[1:-1]: applique(W-.03, y, 2.6, (-1, 0))
for x in (-2.6, 2.6): applique(x, -L+.02, 2.7, (0, 1)); applique(x*.8, L-.02, ZP+2.4, (0, -1))
def buffet(x, y, l):
    for i in range(1):
        P = []; per = []; w = .48
        n = 34; 
        for k in range(120):
            t = k/120; a = 2*pi*t; e = 5; cx = math.copysign(abs(cos(a))**(2/e), cos(a)); sy = math.copysign(abs(sin(a))**(2/e), sin(a)); per.append((cx, sy, a))
        for z, g in ((.86, .97), (.875, .99), (.85, 1.0), (.6, 1.0), (.3, 1.0), (.012, 1.0)):
            f = (0.86-z)*.075; P.append([(x+cx*(l/2+f*(1+sin(k*pi/3+sin(k*.7)))*1.0)*g, y+sy*(w+f*(1+sin(k*pi/3+sin(k*.7))))*g, z) for k, (cx, sy, a) in enumerate(per)])
        V, F = grille(P, True); V = np.vstack([V, [[x, y, .86]]]); F = [f[::-1] for f in F]+[(k, (k+1) % 120, len(V)-1) for k in range(120)]
        objet('nappe', V, F, 'nappe', 'sommets', True, None, None, 50)
    chandelier(x, y, .87, .95, R.random())
    for u in (-1.15, 1.15):
        pose(vas, 'or', (x+u, y+.05, .87), 0, .55)
        for q in range(26):
            a = q*2.4; r = .2*math.sqrt(q/26); z = .87+.36+.17*math.sqrt(max(0, 1-(r/.21)**2)); tour([(0, -.05), (.04, -.03), (.055, .005), (.045, .03), (.03, .022), (.022, .04), (0, .035)], 7, 'fleur', (x+u+r*cos(a), y+.05+r*sin(a), z), coul=(*[R.uniform(.6, 1.25)]*3, 1))
    for u in np.arange(-l/2+.25, l/2-.2, .21):
        for v in (-.28, .28):
            if min(abs(u-1.15), abs(u+1.15)) > .16 and abs(u) > .24 and R.random() < .8: pose(cou, 'or', (x+u+R.uniform(-.03, .03), y+v+R.uniform(-.05, .05), .87), R.random()*6, .62)
buffet(-4.6, -L+1.0, 3.4); buffet(4.6, -L+1.0, 3.4)
for y in COLS[1:-1]:
    for u in (-.0,): pose(fau, 'fauteuil', (W-.62, y, 0), pi/2 if 0 else -pi/2, 1.02)
    x = -W+.42; tour([(.27, 0), (.27, .1), (.22, .14), (.2, .2), (.17, .24), (.16, .9), (.19, .96), (.23, 1.0), (.23, 1.06), (0, 1.06)], 20, 'verde', (x, y, 0)); pose(bus, 'marbre', (x, y, 1.06), pi/2, 1.25)
toi = []
def tableau(plan, u, z, k, d, rz, n):
    x, y, zz = plan(u, z, -.045*k); pose(cad, 'cadre', (x, y, z), rz, k); toi.append([x, y, z, k, rz, n])
i = 0
for y in BAIES: tableau(D, y, 6.95, 2.5, None, -pi/2, i); i += 1
for x in (-6.6, -4.1, 4.1, 6.6): tableau(B, x, 2.1, 2.3, None, pi, i); i += 1
for x in (-3.9, 3.9): tableau(A, x, 3.4, 2.4, None, 0, i); i += 1
for o in (lus, bra, cou, bus, cad, fau, vas): bpy.data.objects.remove(o)
INFO['flammes'] = [[round(v, 3) for v in f] for f in FL]; INFO['lustres'] = LUS; INFO['miroirs'] = [[c, l, b, s] for c, l, b, s in bas]; INFO['colonnes'] = [[x, y] for x in (-CX, CX) for y in COLS]
INFO['escalier'] = dict(N=N, HM=HM, PR=PR, Y0=Y0, YP=YP, ZP=ZP); print('flammes', len(FL))

# ---------- matières de cuisson (pour les rebonds de lumière) ----------
COUL = dict(damas=(.30, .035, .04), stuc=(.62, .55, .44), or_=(.62, .42, .16), bois=(.09, .045, .025), sol=(.33, .3, .26), plafond=(.05, .07, .13), marbre=(.62, .58, .52), verde=(.05, .09, .07), velours=(.24, .015, .025), tapis=(.28, .02, .03), nappe=(.7, .66, .58), fer=(.05, .04, .03), fauteuil=(.2, .05, .05), fleur=(.4, .02, .04), cadre=(.5, .34, .13))
IMG = None
def matiere(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*COUL['or_' if n == 'or' else n], 1); b.inputs['Roughness'].default_value = .6; return m
MAT = {n: matiere(n) for n in {o[1] for o in OBJ}}
for o, n, _ in OBJ: o.data.materials.clear(); o.data.materials.append(MAT[n]); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons))
tris = collections.Counter()
for o, n, _ in OBJ: tris[n] += sum(len(p.vertices)-2 for p in o.data.polygons)
print('triangles', sum(tris.values()), dict(tris))

# ---------- lumières ----------
LC, LM = [], []
def lampe(p, e, r, c, grp, typ='POINT'):
    l = bpy.data.lights.new('l', typ); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; bpy.context.scene.collection.objects.link(o); grp.append(o); return o
CH = (1, .56, .26)
for x, y, z, k in LUS:
    for a in range(6): lampe((x+k*.3*cos(a*pi/3), y+k*.3*sin(a*pi/3), z+k*.36), 62*(k/2.9)**2, .16, CH, LC)
g = {}
for f in FL[len(pl)*3:]: g.setdefault((round(f[0]/.7), round(f[1]/.7), round(f[2]/.7)), []).append(f)
for l in g.values(): q = np.mean(l, 0); lampe((q[0], q[1], q[2]+.05), 5.5*len(l), .07, CH, LC)
s = lampe((-30, 0, 20), 5.5, .012, (.55, .72, 1), LM, 'SUN'); s.data.angle = .02; s.rotation_euler = Vector((1, .20, -.72)).to_track_quat('-Z', 'Y').to_euler()
for c, l, b, h in bas+hauts:
    a = bpy.data.lights.new('ciel', 'AREA'); a.shape = 'RECTANGLE'; a.size = l; a.size_y = h+l/2-b; a.energy = 26*a.size*a.size_y; a.color = (.4, .58, 1); o = bpy.data.objects.new('ciel', a); o.location = (-W-.45, c, (b+h+l/2)/2); o.rotation_euler = (pi/2, 0, -pi/2); bpy.context.scene.collection.objects.link(o); LM.append(o)
lampe((0, L-.6, ZH), 30, .5, (.4, .58, 1), LM)

S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'AUTO'
S.cycles.max_bounces = 5; S.cycles.diffuse_bounces = 4; S.cycles.sample_clamp_indirect = 6; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False
json.dump(dict(INFO, tableaux=toi), open(os.environ.get('SORTIE', '.')+'/info.json', 'w'), default=float)
if sys.argv[1] == 'apercu':
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera = c; S.cycles.samples = 12; S.cycles.use_denoising = True
    S.render.resolution_x, S.render.resolution_y = 640, 360; c.data.lens = 21
    for i, (p, q) in enumerate((((-1.5, -10.5, 1.9), (.6, 6, 3.4)), ((3.5, 5, 2.2), (-6, -5, 3)), ((-4.5, -5, 2.5), (8, -1, 3.2)))):
        c.location = p; c.rotation_euler = (Vector(q)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = os.environ['SORTIE']+f'/apercu{i}.png'; bpy.ops.render.render(write_still=True)
else:
    from cuisson import cuire; cuire(OBJ, LC, LM, int(sys.argv[2]), int(sys.argv[3]), COUL)
