"""Mobilier, bateaux, arbres, passants, ponts et monuments."""
from ville import *
BLANC = mat('#e8e4da', .5); BOISC = mat('#6b4e38', .75); BOISF = mat('#49362a', .8); VERTP = mat('#1f4a3a', .4, .2); ROUGE = mat('#b3202c', .4); JAUNE = mat('#f2b81e', .4)
TEINTE = mat('#ffffff', .4, 0, 0, PEINT); TUBE = mat('#ffffff', .4, 0, 0, NEON); LAMPE = mat('#ffd9a0', .4, 0, 7); GRIS = mat('#59636f', .6); CAOUT = mat('#14171c', .85); ACIER = mat('#8b96a3', .3, .8)
def ponton(lod=0):
    """8 m de trottoir flottant, 3,4 m de large, liseré lumineux"""
    m = M(); r = random.Random(2)
    n = 1 if lod else 20
    for i in range(n):
        c = [BOISC, BOISF, mat('#5b4433', .7)][r.randrange(3)]
        m.box(-4+8/n*(i+.5), .18, 0, 8/n-.035, .16, 3.4, c, 0, bas=False)
    m.box(0, -.35, 1.62, 8, .5, .18, GRIS, 0 if lod else .04); m.box(0, .1, 1.74, 7.9, .07, .07, TUBE)
    if not lod:
        for x in (-2, 2): m.cyl(x, -.35, .9, .42, .5, mat('#2a4a63', .5), 10); m.cyl(x, -1, 1.85, .13, 1.75, BOISF, 8); m.cyl(x, .75, 1.85, .15, .1, BLANC, 8)
    return m
def dalle():
    """plancher de place, sans poteaux ni liseré"""
    m = M(); r = random.Random(6)
    for i in range(10): m.box(-4+.8*(i+.5), .18, 0, .775, .16, 3.38, [BOISC, BOISF, mat('#5b4433', .7)][r.randrange(3)], 0, bas=False)
    return m
def garde(lod=0):
    m = M()
    for x in (-3.9, 0): m.box(x, .3, 1.5, .08, 1.0, .08, FONTE, .015)
    for y in (.75, 1.25): m.tube([(-4,y,1.5),(4,y,1.5)], .03, FONTE, 5)
    return m
def lampadaire():
    """candélabre parisien, version lumineuse"""
    m = M()
    m.tour([(.34,-1),(.34,.5),(.27,.62),(.3,.8),(.2,1.0),(.13,1.3),(.1,1.5),(.075,4.9),(.13,5.0),(.13,5.12),(.06,5.2),(.05,5.6)], VERTP, 12)
    m.box(0, 1.7, .11, .045, 2.7, .045, TUBE)
    for s in (-1, 1):
        m.tube([(0,4.95,0),(s*.3,4.85,0),(s*.62,4.95,0),(s*.78,5.2,0),(s*.72,5.42,0)], .035, VERTP, 6)
        lant(m, s*.72, 5.42)
    lant(m, 0, 5.75); return m
def lant(m, x, y):
    m.tour([(0,0),(.09,0),(.16,.08)], VERTP, 8, x, y); m.tour([(.15,.08),(.23,.52),(.23,.54),(0,.55)], LAMPE, 8, x, y)
    m.tour([(.27,.53),(.27,.57),(.12,.75),(.05,.8),(.03,.95),(0,.95)], VERTP, 8, x, y)
def arbre(c1, c2, seed, H=8.):
    r = random.Random(seed); m = M(); B = mat('#3a2c2a', .85); bout = []
    m.tour([(1.3,-1),(1.3,.55),(1.15,.62),(1.15,.45),(0,.45)], mat('#565f6b', .7), 14); m.tour([(1.32,.3),(1.36,.32),(1.36,.38),(1.32,.4)], TUBE, 14)
    def br(p, d, L, e, k):
        pts = [np.array(p)]; q = np.array(d, float)
        for i in range(3): q = q+np.array([r.uniform(-.25,.25), r.uniform(-.02,.22), r.uniform(-.25,.25)]); q /= np.linalg.norm(q); pts.append(pts[-1]+q*L/3)
        m.tube(pts, [e, e*.85, e*.7, e*.55], B, 6 if k < 2 else 4, bouts=False)
        if k >= 2: bout.append(pts[-1]); bout.append(pts[-2]); return
        for i in range(3 if k == 0 else 3):
            a = 6.283*(i/3+r.random()*.2); br(pts[-1], q*.6+np.array([math.cos(a)*.8, .35, math.sin(a)*.8]), L*.68, e*.55, k+1)
    br((0,.4,0), (0.05,1,0), H*.36, .24, 0)
    for i, p in enumerate(bout):
        touffe2(m, p, 1.15+r.random()*.35, r, 30, c1 if r.random() < .6 else c2)
    return m
def touffe2(m, p, R, r, n, c):
    mt = mat(c, .75, 0, 0, FEUILLE)
    for i in range(n):
        a, b = r.random()*6.283, math.acos(r.uniform(-1, 1)); d = np.array([math.sin(b)*math.cos(a), math.cos(b)*.7, math.sin(b)*math.sin(a)])
        q = np.array(p)+d*R*(r.random()**.45); u = np.cross(d, [r.uniform(-1,1),r.uniform(-1,1),r.uniform(-1,1)]); u /= np.linalg.norm(u)+1e-6; v = np.cross(d/np.linalg.norm(d), u); s = r.uniform(.24,.4)
        m.face([q-u*s, q-v*s*.62-d*.04, q+u*s, q+v*s*.62-d*.04], mt, [(0,.5),(.5,0),(1,.5),(.5,1)])
def morris():
    m = M(); m.tour([(.85,-1),(.85,.5),(.75,.6),(.68,.75)], VERTP, 20); m.tour([(.95,3.4),(1.05,3.5),(1.05,3.75),(.8,3.9)], VERTP, 20); m.tour([(1.06,3.55),(1.09,3.57),(1.09,3.66),(1.06,3.68)], LAMPE, 20)
    m.tour([(.8,3.9),(.75,4.2),(.5,4.6),(.15,4.85),(.1,5.2),(0,5.4)], CUIV, 20)
    n = 20
    for i in range(n):
        a, b = 6.283185*i/n, 6.283185*(i+1)/n
        m.face([(math.sin(a)*.68,.75,math.cos(a)*.68),(math.sin(b)*.68,.75,math.cos(b)*.68),(math.sin(b)*.68,3.4,math.cos(b)*.68),(math.sin(a)*.68,3.4,math.cos(a)*.68)], mat('#ffffff', .4, 0, .9, ENSEIGNE), [(i*4/n%1 if i*4%n or 1 else 0,0),((i*4/n%1)+4/n,0),((i*4/n%1)+4/n,1),(i*4/n%1,1)])
    return m
def kiosque():
    m = M(); m.box(0, 0, 0, 3.2, .5, 2.2, VERTP, .06); m.box(0, .5, -.9, 3.2, 2.2, .3, VERTP, .05)
    for x in (-1.5, 1.5): m.box(x, .5, 0, .16, 2.2, 2.0, VERTP, .03)
    m.vitre(0, 1.15, .95, 2.8, 1.5, 7, 1); m.box(0, .95, 1.15, 3.0, .12, .5, BOISC, .03); m.box(0, 2.65, .1, 3.9, .3, 3.0, VERTP, .1)
    m.box(0, 2.72, 1.62, 3.4, .12, .05, TUBE); m.tour([(1.75,2.95),(1.4,3.4),(.6,3.8),(.1,3.95),(.08,4.5),(0,4.5)], CUIV, 12)
    for i in range(8): m.box(-1.2+i*.34, 1.07, 1.2, .28, .03, .36, mat(['#c33','#dd9','#39b','#eee'][i%4] if 0 else ['#cc3333','#ddcc99','#3399bb','#eeeeee'][i%4], .6))
    return m
def metro():
    """bouche de métro art nouveau, dont l'escalier descend sous l'eau"""
    m = M(); V = CUIV
    for s in (-1, 1):
        m.box(s*1.7, -.3, -1.2, .16, 1.25, 4.2, V, .05)
        m.tube([(s*1.7,.3,.95),(s*1.75,1.7,1.0),(s*1.62,2.9,1.1),(s*1.25,3.7,1.25),(s*.95,3.9,1.55),(s*.95,3.6,1.8)], [.12,.09,.08,.07,.05,.04], V, 7)
        m.tour([(0,-.34),(.14,-.24),(.19,0),(.12,.2),(0,.26)], mat('#ff8a2a', .35, 0, 6), 10, s*.95, 3.42, 1.82)
        m.tour([(.08,.18),(.2,.24),(.05,.34)], V, 8, s*.95, 3.42, 1.82)
        for k in range(4): m.box(s*1.7, .95, -2.8+k*1.05, .1, .5, .7, V, .05)
    m.tube([(-1.62,2.75,1.1),(0,3.1,1.12),(1.62,2.75,1.1)], .06, V, 6); m.box(0, 2.35, 1.1, 2.7, .62, .1, mat('#1d4a3c', .5), .05); m.box(0,-.6,-1.2,3.2,.7,4.2,GRIS)
    return m
def bouee(): 
    m = M(); m.tour([(0,-.5),(.5,-.45),(.62,-.1),(.62,.15),(.45,.4)], TEINTE, 14); m.tour([(.45,.4),(.2,1.3),(.24,1.35),(.24,1.42),(0,1.42)], mat('#e8e4da', .4), 10); m.tour([(.12,1.42),(.2,1.5),(.2,1.72),(0,1.8)], TUBE, 10); return m
def parasol():
    m = M(); m.cyl(0,.32,0,.3,.06,FONTE,12); m.cyl(0,.35,0,.035,2.6,BLANC,6); n = 10
    for i in range(n):
        a, b = 6.283185*i/n, 6.283185*(i+1)/n; t = TEINTE if i % 2 else BLANC
        P = lambda r, y, u: (math.sin(u)*r, y, math.cos(u)*r)
        m.face([P(1.5,2.45,a),P(1.5,2.45,b),(0,3.05,0)], t); m.face([P(1.5,2.44,b),P(1.5,2.44,a),(0,3.0,0)], t); m.face([P(1.5,2.27,a),P(1.5,2.27,b),P(1.5,2.45,b),P(1.5,2.45,a)], t)
    m.tour([(0,1.05),(.55,1.05),(.55,1.1),(0,1.1)], BOISF, 14); m.tour([(0,0),(.06,0),(.09,.1),(.05,.17),(0,.18)], mat('#ffb04a', .4, 0, 7), 8, .1, 1.1, .1)
    for a in (0.4, 2.5, 4.6): chaise(m, math.sin(a)*1.0, math.cos(a)*1.0, a)
    return m
def chaise(m, x, z, a):
    c = M(); R = mat('#9c5a34', .6); c.box(0,.75,0,.44,.05,.42,R,.015); c.box(0,.8,.2,.42,.5,.04,R,.015)
    for u in (-.18,.18):
        for v in (-.17,.17): c.box(u,.33,v,.035,.43,.035,R)
    m.add(c.tr(x,0,z,ry=a))
PEAU = ['#d9a383','#8c5a3c','#c98f6b','#5d3b2a']
def passant(k):
    r = random.Random(k); m = M(); man = TEINTE; pant = mat(['#2a3140','#3a2f2a','#20242c','#40464f'][k%4], .8); pe = mat(PEAU[k%4], .6)
    for s in (-1,1): m.tour([(.0,0),(.09,0),(.075,.45),(.1,.85)], pant, 7, s*.1, .02, 0); m.box(s*.1, 0, .05, .12, .09, .28, CAOUT, .03)
    m.tour([(.24,.62) if k%2 else (.2,.75),(.21,.95),(.2,1.15),(.235,1.38),(.12,1.5),(.06,1.52)], man, 10)
    m.tour([(0,1.5),(.06,1.5),(.11,1.6),(.125,1.7),(.1,1.8),(0,1.84)], pe, 10); m.tour([(.13,1.68),(.14,1.76),(.1,1.86),(0,1.89)], mat(['#1a1412','#5b3a20','#caa46a','#88282a'][k%4], .8), 10, 0, 0, -.02)
    par = k != 3
    if par:
        m.tube([(.24,1.36,0),(.33,1.12,.1),(.2,1.25,.26)], [.065,.055,.045], man, 6); m.cyl(.2,1.2,.26,.012,1.0,ACIER,5); n = 8
        for i in range(n):
            a, b = 6.283185*i/n, 6.283185*(i+1)/n; P = lambda q, y, u: (.2+math.sin(u)*q, y, .2+math.cos(u)*q)
            t = mat(['#1d2230','#b3202c','#e8e4da','#f2b81e'][(k)%4], .5) if k != 1 else mat('#bfe8ff', .15, 0, .25)
            for (q0,y0),(q1,y1) in (((.62,1.98),(.42,2.14)),((.42,2.14),(.0,2.22))):
                f = [P(q0,y0,a),P(q0,y0,b),P(q1,y1,b),P(q1,y1,a)]; f = f if q1 else f[:3]; m.face(f, t); m.face(f[::-1], t)
    else: m.tube([(.24,1.36,0),(.4,1.55,.05),(.38,1.85,.1)], [.065,.055,.045], man, 6)
    m.tube([(-.24,1.36,0),(-.31,1.1,.02),(-.24,.88,.1)], [.065,.055,.045], man, 6); return m
def coque(L, W, H, mt, flanc=None, pont=None, n=14, etrave=.35, tableau=.8, creux=0.):
    """coque de bateau : sections le long de Z, étrave vers +Z"""
    secs = []
    for i in range(n+1):
        t = i/n; z = -L/2+L*t; w = W/2*(tableau+(1-tableau)*min(1,t*3))*(1-max(0,(t-.55)/.45)**2.2*.97); y0 = -.35*H*(1-max(0,(t-.7)/.3)**2*1.6); y1 = H*(.75+etrave*t**3)
        secs.append([(0,y0,z),(w*.62,y0+.12*H,z),(w*.9,y0+.45*H,z),(w,y1-.18,z),(w*1.03,y1-.16,z),(w*1.03,y1,z),(w*.9,y1,z),(w*.88,y1-creux,z),(0,y1-creux,z)])
    m = M()
    def f(i,k): return (mt, mt, flanc or mt, BLANC, BLANC, BLANC, pont or BOISC, pont or BOISC)[k]
    m.loft(secs, f, ferme=False, bouts=(False,False))
    a = secs[0]; m.face(([(p[0],p[1],p[2]) for p in a]+[(-p[0],p[1],p[2]) for p in a[::-1]][1:-1])[::-1], flanc or mt)
    b = M(); b.f = list(m.f[:-1]); m.add(b.tr(sx=-1)); return m
def taxi():
    """bateau-taxi 7,5 m"""
    m = coque(7.5, 2.5, 1.1, mat('#20262f', .3), TEINTE, creux=.12)
    m.box(0, .85, -.3, 1.95, .5, 3.6, TEINTE, .12); V = mat('#0d141d', .06, .2, 0, VERRE)
    m.loft([[(-.9,1.35,-2),(.9,1.35,-2),(.8,2.05,-1.7),(-.8,2.05,-1.7)],[(-.95,1.35,-.3),(.95,1.35,-.3),(.86,2.15,-.3),(-.86,2.15,-.3)],[(-.9,1.35,1.9),(.9,1.35,1.9),(.8,2.1,.9),(-.8,2.1,.9)]], V)
    m.box(0, 2.08, -.4, 1.85, .12, 2.9, BLANC, .05); m.box(0, 2.2, -.3, .9, .3, .3, mat('#ffd35a', .4, 0, 5), .05)
    for s in (-1,1): m.box(s*.55, .62, 3.0, .28, .13, .3, mat('#e8f4ff', .3, 0, 8), .03); m.box(s*.8, .5, -3.76, .5, .12, .05, mat('#ff2a30', .4, 0, 7)); m.box(s*1.27, .42, -.6, .05, .06, 5.2, TUBE)
    m.box(0, .3, -3.9, .5, .9, .4, CAOUT, .08); return m
def mouche():
    """bateau-restaurant 26 m"""
    m = coque(26, 5.6, 1.7, mat('#1a2a3a', .35), mat('#e8e4da', .4), n=18, etrave=.3, tableau=.9, creux=.1); n = 10
    m.box(0, 1.25, -1.5, 4.7, .5, 19.5, BLANC, .08)
    for i in range(n):
        for s in (-1,1): m.vitre(s*2.3, 1.75, -10.2+i*1.92, 1.8, 1.75, i*3+s, 1, s*math.pi/2)
    for i in range(n+1):
        for s in (-1,1): m.box(s*2.32, 1.7, -11.15+i*1.92, .1, 1.9, .12, BLANC)
    m.vitre(0, 1.75, 8.12, 4.4, 1.75, 50, 1); m.box(0, 1.7, -1.5, 4.55, 1.8, 19.0, mat('#1b1a20', .6)) ; m.box(0, 3.5, -1.5, 5.1, .22, 20.2, BLANC, .08)
    for s in (-1,1): m.box(s*2.6, 3.56, -1.5, .06, .09, 19.6, TUBE); m.box(s*2.86, .95, -1, .05, .07, 20, TUBE)
    for i in range(6): m.box(0, 3.72, -9+i*3, .5, .1, .5, LAMPE)
    m.box(0, 3.7, 5.5, 2.6, 1.5, 2.4, BLANC, .15); m.box(0, 4.2, 6.72, 2.2, .7, .05, mat('#0d141d', .06, .2, 0, VERRE)); m.tube([(0,5.2,5),(0,7.4,5)], .05, ACIER, 5); return m
def barque():
    m = coque(3.8, 1.35, .62, TEINTE, None, BOISF, 10, .4, .75, .3)
    for z in (-1.0, .2): m.box(0, .32, z, 1.1, .06, .3, BOISC, .02)
    return m
def auto():
    """petite voiture noyée jusqu'aux vitres : le toit dépasse"""
    m = M(); V = mat('#0c121a', .08, .2, 0, VERRE); T = TEINTE
    S = [(-1.75,.62,.1),(-1.6,.7,.3),(-1.1,.72,.42),(-.75,.62,.95),(-.2,.58,1.08),(.35,.56,1.02),(.8,.62,.45),(1.4,.66,.32),(1.75,.55,.05)]
    sec = [[(-w*1.08,-.5,z),(w*1.08,-.5,z),(w*1.1,min(h,.35),z),(w*.86,h-.05,z),(w*.7,h,z),(-w*.7,h,z),(-w*.86,h-.05,z),(-w*1.1,min(h,.35),z)] for z,w,h in S]
    m.loft(sec, lambda i,k: V if (k in (2,6) and 2 <= i <= 5) or (k == 4 and i in (2,5)) or (k in (3,5) and i in (2,5)) else T)
    m.box(0, 1.06, -.05, 1.0, .05, .9, ACIER, .02); m.box(.05, 1.11, -.05, .75, .32, .5, mat('#7a3b24', .6), .05); return m
def rampe():
    """tremplin de bois et d'acier, 9 m, liserés"""
    m = M(); L, W, H = 9., 5., 2.1; n = 14
    for i in range(n):
        a, b = i/n, (i+.94)/n; f = lambda t: -.25+(H+.25)*t**1.5; c = [BOISC, BOISF][i % 2]
        m.loft([[(-W/2,f(a)-.12,-L/2+L*a),(W/2,f(a)-.12,-L/2+L*a),(W/2,f(a),-L/2+L*a),(-W/2,f(a),-L/2+L*a)],[(-W/2,f(b)-.12,-L/2+L*b),(W/2,f(b)-.12,-L/2+L*b),(W/2,f(b),-L/2+L*b),(-W/2,f(b),-L/2+L*b)]], c)
    pts = [(-.25+(H+.25)*(i/10)**1.5, -L/2+L*i/10) for i in range(11)]
    for s in (-1,1):
        m.tube([(s*(W/2+.08),y+.05,z) for y,z in pts], .09, TEINTE, 6); m.tube([(s*(W/2+.02),y+.17,z) for y,z in pts], .045, TUBE, 5)
        for z,h in ((.8,.9),(3.,1.5),(4.4,2.05)): m.barre((s*W/2*.92,-1,z),(s*W/2*.92,h,z),.16,ACIER)
        m.barre((s*W/2*.92,-.3,1),(s*W/2*.92,1.8,4.2),.1,ACIER)
    for k in range(3):   # chevrons
        z = -1.6+k*2.; t = (z+L/2)/L; y = -.25+(H+.25)*t**1.5+.03; t2 = (z+.9+L/2)/L; y2 = -.25+(H+.25)*t2**1.5+.03; q = mat('#ffffff', .4, 0, 0, NEON)
        m.face([(-1.5,y,z),(-1.5+.0,y+.0,z-.45) if 0 else (-1.5,y-.12,z-.4),(0,y2-.12,z+.5),(0,y2,z+.9)][::-1], q); m.face([(1.5,y,z),(1.5,y-.12,z-.4),(0,y2-.12,z+.5),(0,y2,z+.9)], q)
    return m
def pont():
    """pont de pierre enjambant la Seine : 74 m le long de Z, 3 arches, 11 m de large"""
    m = M(); L, W = 74., 11.; P = PIERRE2; na = 3; pil = 4.; ou = (L-pil*(na+1))/na; hc = 5.6; hs = 1.2
    def y_int(z):
        u = z+L/2
        for i in range(na):
            a = pil+i*(ou+pil)
            if a <= u <= a+ou: t = (u-a)/ou*2-1; return hs+(hc-hs)*math.sqrt(max(0,1-t*t))
        return -1.
    zs = [-L/2]
    for i in range(na):
        a = -L/2+pil+i*(ou+pil); zs += [a+1e-4]+[a+ou*(1-math.cos(math.pi*k/16))/2 for k in range(1,16)]+[a+ou-1e-4, a+ou]
        zs[-18] = a+1e-4; zs.insert(-17-0, a) if 0 else None
    zs.append(L/2); zs = sorted(set(zs)); top = 7.2
    for s in (-1,1):
        x = s*W/2
        for a, b in zip(zs, zs[1:]):
            ya, yb = y_int(a+1e-5), y_int(b-1e-5); q = [(x,ya,a),(x,yb,b),(x,top,b),(x,top,a)]; m.face(q[::-1] if s > 0 else q, P)
            if ya > 0: # intrados + archivolte
                if s > 0: m.face([(-x,ya,a),(x,ya,a),(x,yb,b),(-x,yb,b)][::-1], PIERRE3)
                e = .5; ox = x+s*.14; m.face(([(ox,ya,a),(ox,yb,b),(ox,yb+e,b),(ox,ya+e,a)][::-1] if s > 0 else [(ox,ya,a),(ox,yb,b),(ox,yb+e,b),(ox,ya+e,a)]), PIERRE)
        m.box(x+s*.1, top-.1, 0, .7, .45, L, P, .08); m.box(x, top+1.35, 0, .4, .18, L, P, .05); m.box(x+s*.42, top+.0, 0, .06, .08, L-1, TUBE)
        n = 74
        for i in range(n): m.box(x, top+.35, -L/2+L*(i+.5)/n, .22, 1.0, .3, P)
        for i in range(na+1):
            z = -L/2+pil/2+i*(ou+pil)
            m.tour([(1.9,-1.2),(1.9,2.6),(1.5,3.2),(1.2,3.4)], P, 10, x, 0, z); m.box(x, top+.3, z, 1.0, 1.5, 1.6, P, .08); m.add(lampadaire().tr(x, top+1.2, z, sy=.62, sx=.8, sz=.8))
    for i in range(na+1): 
        z = -L/2+pil/2+i*(ou+pil); 
        for s in (-1,1): q=[(-W/2,-1,z+s*pil/2),(W/2,-1,z+s*pil/2),(W/2,1.3,z+s*pil/2),(-W/2,1.3,z+s*pil/2)]; m.face(q if s > 0 else q[::-1], PIERRE3)
    m.face([(-W/2,top,-L/2),(-W/2,top,L/2),(W/2,top,L/2),(W/2,top,-L/2)], mat('#3d444e', .5)); return m
def passerelle(l=24.):
    """passerelle de fonte en arc au-dessus d'un canal : 24 m le long de X"""
    m = M(); n = 16; f = lambda x: 4.6+1.7*(1-(2*x/l)**2); xs = [-l/2+l*i/n for i in range(n+1)]
    for s in (-1,1):
        m.tube([(x,f(x)-.9-.9*(2*x/l)**2,s*1.35) for x in xs], .13, VERTP, 6); m.tube([(x,f(x)+1.05,s*1.4) for x in xs], .06, VERTP, 5); m.tube([(x,f(x)-.05,s*1.5) for x in xs], .05, TUBE, 5)
        for i in range(n):
            a, b = xs[i], xs[i+1]; m.face([(a,f(a),s*1.4),(b,f(b),s*1.4),(b,f(b)+1,s*1.4),(a,f(a)+1,s*1.4)], mat('#1b1f26',.5,.3,0,FER), [(i*1.5,0),(i*1.5+1.5,0),(i*1.5+1.5,1),(i*1.5,1)])
            m.barre((a,f(a),s*1.35),(b,f(b)-.9-.9*(2*b/l)**2,s*1.35),.07,VERTP)
        for u in (-1,1): m.add(lampadaire().tr(u*(l/2-.4), 3.4, s*1.4, sx=.7, sy=.5, sz=.7))
    m.loft([[(x,f(x)-.18,-1.5),(x,f(x),-1.5),(x,f(x),1.5),(x,f(x)-.18,1.5)] for x in xs], BOISF)
    for u in (-1,1): m.box(u*(l/2+.9), -1, 0, 2.2, 5.6, 3.6, PIERRE2, .1)
    return m
def viaduc():
    """métro aérien : travée de 20 m le long de Z, tablier à 9 m"""
    m = M(); L = 20.; V = mat('#3b5a5e', .45, .4); top = 9.
    for s in (-1,1):
        x = s*2.6
        m.tour([(1.0,-1.2),(1.0,1.2),(.8,1.4),(.55,1.6),(.45,2.),(.38,7.2),(.62,7.4),(.7,7.7),(.5,7.75)], PIERRE2, 12, x, 0, 0); m.tour([(.47,2.3),(.5,2.32),(.5,2.5),(.47,2.52)], TUBE, 12, x)
        for y in (7.75, 9.35): m.box(s*3.7, y, 0, .35, .22, L, V)
        n = 10
        for i in range(n):
            a, b = -L/2+L*i/n, -L/2+L*(i+1)/n; m.barre((s*3.7,7.9,a),(s*3.7,9.4,b),.12,V); m.barre((s*3.7,9.4,a),(s*3.7,7.9,b),.12,V); m.box(s*3.7, 7.9, a, .2, 1.5, .16, V)
        m.fer(s*3.75, 9.57, 0, L, 1.0, ry=s*math.pi/2); m.box(s*3.92, 7.8, 0, .06, .1, L, TUBE)
        for x2 in (-.72,.72): m.box(s*1.7+x2, 9.1, 0, .08, .14, L, ACIER)
        m.box(s*3.2, 7.6, 0, .9, .16, .5, V)
    m.box(0, 7.7, 0, 6.4, .35, 1.0, V, .05); m.box(0, 8.85, 0, 7.2, .25, L, mat('#30363f', .7)); 
    for i in range(6): m.box(0, 8.4, -L/2+L*(i+.5)/6, 7.2, .4, .2, V)
    return m
def rame():
    """voiture de métro, 14 m"""
    m = M(); C = mat('#1f7a6a', .3); V = mat('#ffe2b0', .3, 0, 2.2); L = 14.
    s = lambda z, k=1.: [(-1.1*k,.55,z),(1.1*k,.55,z),(1.2*k,1.6,z),(1.15*k,2.8,z),(.8*k,3.3,z),(-.8*k,3.3,z),(-1.15*k,2.8,z),(-1.2*k,1.6,z)]
    m.loft([s(-L/2,.92),s(-L/2+.4),s(L/2-.4),s(L/2,.92)], lambda i,k: BLANC if k in (3,4,5) else C, inv=False)
    for u in (-1,1):
        for i in range(7): m.box(u*1.17, 1.7, -5.7+i*1.9, .1, .95, 1.45, V, .02)
        m.box(u*1.2, 1.35, 0, .06, .1, L-1, BLANC); m.box(0, 1.7, u*(L/2-.02), 1.7, 1., .08, V)
        for x in (-.75,.75): m.box(x, .85, u*(L/2), .3, .2, .1, mat('#fff2d0' if u > 0 else '#ff2a30', .4, 0, 8))
    for z in (-4.6, 4.6): m.box(0, .1, z, 1.8, .5, 2.6, CAOUT, .1)
    return m
def moulin():
    """le moulin de Pigalle-sur-Mer"""
    m = M(); R = mat('#a3182c', .5); R2 = mat('#c4243a', .4)
    m.tour([(5.2,-1),(5.2,4.6),(5.6,4.8),(5.6,5.3),(4.4,5.4)], mat('#5a2430', .7), 16); m.tour([(4.0,5.4),(2.7,15.2),(3.1,15.4),(3.1,15.8),(2.7,15.9)], R, 16); m.tour([(3.0,15.9),(2.6,17.4),(1.5,18.8),(0,19.4)], R2, 16)
    for k in range(16):
        a = k*math.pi/8; m.tube([(math.sin(a)*4.05,5.5,math.cos(a)*4.05),(math.sin(a)*2.76,15.1,math.cos(a)*2.76)], .07, mat('#ff5a3c', .4, 0, 5), 4)
    for y, r in ((4.95,5.65),(15.55,3.15)): m.tour([(r,y),(r+.1,y+.04),(r+.1,y+.18),(r,y+.22)], mat('#ffc46a', .4, 0, 6), 24)
    for k in range(5):
        a = -1.1+k*.55; q = 5.24; m.vitre(math.sin(a)*q, .4, math.cos(a)*q, 1.9, 3.2, k+3, 1, a)
    for k, y in enumerate((7.5, 11.)): m.vitre(0, y, 4.0-(y-5.4)*.133+.12, 1.0, 1.6, 60+k, 0)
    m.tube([(0,16.2,1),(0,16.2,4.4)], .35, FONTE, 8); return m
def ailes():
    m = M(); m.cyl(0, 0, -.3, .7, .9, OR, 12, 'z'); W = mat('#ffd08a', .4, 0, 6); B = mat('#6d1f2a', .6)
    for k in range(4):
        a = M(); a.box(0, .3, 0, .22, 9.4, .22, B)
        for i in range(8): a.box(.75, 1.5+i*1.08, 0, 1.6, .1, .08, B)
        a.box(1.55, 1.3, 0, .12, 8.2, .1, B); a.face([(.1,1.4,-.05),(1.5,1.4,-.05),(1.5,9.4,-.05),(.1,9.4,-.05)], mat('#8f2436', .8)); a.face([(.1,1.4,-.06),(1.5,1.4,-.06),(1.5,9.4,-.06),(.1,9.4,-.06)][::-1], mat('#8f2436', .8))
        for i in range(13): a.box(1.6, 1.5+i*.66, .1, .15, .15, .1, W); a.box(0, 1.5+i*.66, .16, .15, .15, .1, W)
        m.add(a.tr(rz=k*math.pi/2))
    return m
def eiffel(lod=0):
    """la Dame de fer, 150 m, pieds dans l'eau"""
    m = M(); F = mat('#8a5a34', .5, .4, .55); F2 = mat('#a06c3c', .5, .4, .8); S = mat('#fff2cf', .4, 0, 5, SCINT); O = mat('#ffb04a', .4, 0, 4)
    H = 150.; y1, y2 = 28.5, 57.5
    def demi(y):  # demi-largeur extérieure
        t = y/H; return 31*math.exp(-3.35*t)+ .9*(1-t)
    def ep(y): return 11.5*(1-y/y1*.38) if y < y1 else 7.0-(y-y1)/(y2-y1)*2.2 if y < y2 else None
    for sx in (-1,1):
        for sz in (-1,1):
            for (ya, yb, n) in ((-1.5,y1,5),(y1,y2,5)):
                ys = [ya+(yb-ya)*i/n for i in range(n+1)]
                def C(y, a, b):
                    d = demi(max(y,0)); e = ep(y if y < yb else yb-1e-3); return (sx*(d-e*a), y, sz*(d-e*b))
                co = ((0,0),(1,0),(1,1),(0,1))
                for a, b in co: m.tube([C(y,a,b) for y in ys], .52, F2, 4, bouts=False)
                for i in range(n):
                    for k in range(4):
                        p, q = co[k], co[(k+1)%4]; A, B, D, E_ = C(ys[i],*p), C(ys[i],*q), C(ys[i+1],*p), C(ys[i+1],*q)
                        m.barre(D, E_, .42, F); m.barre(A, E_, .34, F); m.barre(B, D, .34, F)
                        if not lod:
                            mi = lambda u, v: tuple((np.array(u)+np.array(v))/2); c = mi(A,E_)
                            for u, v in ((A,B),(A,D),(B,E_),(D,E_)): m.barre(c, mi(u,v), .2, F)
                    p = C((ys[i]+ys[i+1])/2, 0, 0); m.box(p[0], p[1], p[2], .5, .5, .5, S)
            m.box(sx*26.5, -1.5, sz*26.5, 15, 3.1, 15, PIERRE2, .4); m.box(sx*26.5, 1.45, sz*26.5, 15.2, .14, 15.2, TUBE)
    n = 15; ys = [y2+(H*.9-y2)*(i/n) for i in range(n+1)]   # flèche
    for i in range(n):
        a, b = ys[i], ys[i+1]; u, v = demi(a), demi(b); c = ((1,1),(1,-1),(-1,-1),(-1,1))
        for k in range(4):
            p, q = c[k], c[(k+1)%4]; A, B, D, E_ = (p[0]*u,a,p[1]*u), (q[0]*u,a,q[1]*u), (p[0]*v,b,p[1]*v), (q[0]*v,b,q[1]*v)
            m.barre(A, D, .62-.25*i/n, F2); m.barre(D, E_, .3, F); m.barre(A, E_, .26, F); m.barre(B, D, .26, F)
            if i % 2 == k % 2: m.box(D[0], D[1], D[2], .45, .45, .45, S)
            for h in (.5,): M_ = tuple((np.array(A)+np.array(B))/2); N_ = tuple((np.array(D)+np.array(E_))/2); m.barre(M_, N_, .3, F)
    for y, e, h in ((y1,3.2,2.6),(y2,2.0,2.)):    # étages
        d = demi(y)+1.2; m.tour([(d*1.414-e*2,y),(d*1.414,y),(d*1.414+.6,y+h*.5),(d*1.414+.6,y+h),(d*1.414-e*2,y+h)], F2, 4, a0=math.pi/4, a1=math.pi*2+math.pi/4)
        m.tour([(d*1.414+.5,y+h*.55),(d*1.414+.95,y+h*.6),(d*1.414+.95,y+h*.85),(d*1.414+.5,y+h*.9)], O, 4, a0=math.pi/4, a1=math.pi*2+math.pi/4)
        for q in range(4): m.add(M().fer(0, y+h, d+.4, 2*d+.6, 1.6, '#c98a4a').tr(ry=q*math.pi/2))
    for q in range(4):   # arches
        f = M(); d = demi(6)-1; r0 = 17.5; pts = lambda r: [(r*math.cos(t), 5+r*1.12*math.sin(t), d-(5+r*1.12*math.sin(t))*.42+2.0) for t in [math.pi*i/24 for i in range(25)]]
        a, b = pts(r0), pts(r0+2.2); f.tube(a, .4, F2, 4); f.tube(b, .4, F2, 4)
        for i in range(24): f.barre(a[i], b[i+1], .2, F); f.barre(b[i], a[i+1], .2, F)
        for i in range(2, 23, 2): f.box(a[i][0], a[i][1]-.3, a[i][2]+.3, .4, .4, .4, S)
        m.add(f.tr(ry=q*math.pi/2))
    u = demi(H*.9)
    m.box(0, H*.9, 0, u*2+2.4, 1.2, u*2+2.4, F2, .3); m.box(0, H*.9+1.2, 0, u*2+.8, 2.6, u*2+.8, O, .3); m.tour([(u+1,H*.9+3.8),(u*.8,H*.9+5.5),(.5,H*.9+7),(.4,H-1),(.1,H+6),(0,H+6)], F2, 8); m.box(0,H+6,0,.7,.7,.7,mat('#ff2a2a',.4,0,8))
    return m
def basilique():
    """silhouette blanche sur la butte, au loin"""
    m = M(); B = mat('#cfc9bd', .7, 0, .25); G = mat('#39584a', .9)
    m.tour([(75,-2),(60,9),(42,17),(26,22),(0,23)], G, 18); m.box(0,20,0,30,16,24,B,.5); m.box(0,20,16,22,11,8,B,.4)
    def dome(x,z,y,r,h): m.tour([(r,y),(r,y+h*.45),(r*1.08,y+h*.47),(r*1.02,y+h*.6),(r*.8,y+h*.85),(r*.4,y+h*1.05),(r*.16,y+h*1.12),(r*.16,y+h*1.3),(0,y+h*1.42)], B, 16, x, 0, z)
    dome(0,0,36,7,22)
    for x in (-1,1):
        for z in (-1,1): dome(x*10.5,z*8,33,3.3,12)
    m.box(0,20,-18,8,38,8,B,.5); dome(0,-18,58,3.6,10)
    for i in range(3): m.vitre(-6+i*6, 21, 20.1, 3.6, 6.5, i, 1)
    return m
def enseigne():
    """caisson lumineux 1×1 (étiré par instance), image sur les deux faces"""
    m = M(); C = mat('#161b24', .4, .5); m.box(0, 0, 0, 1, 1, 1, C)
    for s in (-1,1):
        q = [(-.47*s,.03,.505*s),(.47*s,.03,.505*s),(.47*s,.97,.505*s),(-.47*s,.97,.505*s)]; m.face(q, mat('#ffffff', .3, 0, 1, ENSEIGNE), [(0,0),(1,0),(1,1),(0,1)])
    return m
def lettres():
    m = M()
    for s in (1,-1): q = [(-.5*s,0,.0),(.5*s,0,.0),(.5*s,1,.0),(-.5*s,1,.0)]; m.face(q, mat('#ffffff', .3, 0, 1.2, ENSEIGNE), [(0,0),(1,0),(1,1),(0,1)])
    return m
def guirlande():
    """fil d'ampoules, 1 m de portée normalisée sur X"""
    m = M(); n = 14; f = lambda t: -.9*(1-(2*t-1)**2); p = [(-.5+i/n, f(i/n), 0) for i in range(n+1)]
    m.tube([(x,y,0) for x,y,z in p], .012, FONTE, 3); return m
def ampoule(): return M().tour([(0,-.16),(.1,-.1),(.12,0),(.05,.1),(0,.1)], mat('#ffffff', .4, 0, 0, NEON), 8)
def canard():
    m = M(); J = mat('#ffcb1f', .25, 0, .35); m.tour([(0,-.32),(.5,-.28),(.72,.05),(.6,.35),(.3,.5),(0,.52)], J, 16)
    m = m.tr(sz=1.25); m.tour([(0,-.42),(.28,-.34),(.42,0),(.3,.33),(0,.42)], J, 14, 0, .88, .42); m.box(0,.76,.9,.34,.1,.3,mat('#ff6a1f',.3),.04); m.tube([(0,.3,-.7),(0,.5,-1.),(0,.72,-1.12)],[.3,.18,.03],J,8)
    for s in (-1,1): m.tour([(0,-.06),(.07,0),(0,.06)], NOIR, 8, s*.22, 1.0, .77); m.tube([(s*.6,.15,.3),(s*.74,.2,-.2),(s*.6,.38,-.65)],[.1,.16,.02],J,6)
    return m
def mouette():
    m = M(); m.tour([(0,-.32),(.08,-.2),(.11,0),(.07,.2),(0,.34)], BLANC, 8, ax='z'); 
    for s in (-1,1):
        q = [(0,.03,.1),(s*.5,.16,.12),(s*1.0,.06,-.06),(s*.5,.14,-.12),(0,.03,-.12)]; m.face(q, BLANC); m.face(q[::-1], mat('#9aa4b0',.6))
    return m
def caisse():
    """le colis à livrer"""
    m = M(); m.box(0,0,0,.9,.7,.7,mat('#b98a54',.7),.05); m.box(0,.7,0,.16,.012,.72,mat('#e8d9a8',.4)); m.box(0,.25,.355,.4,.25,.01,BLANC); return m
def cascade():
    """pan d'eau qui tombe : u le long, v vers le bas"""
    m = M(); n = 8
    for i in range(n):
        a, b = i/n, (i+1)/n; z = lambda t: .9*t*(1-t*.3); m.face([(-.5,1-b,z(b)),(.5,1-b,z(b)),(.5,1-a,z(a)),(-.5,1-a,z(a))], mat('#9fd6e6',.2,0,.35,ENSEIGNE), [(0,b),(1,b),(1,a),(0,a)])
    return m
P = dict(dist=1.2, rays=32, sol=-.05); G = dict(dist=6., rays=20)
J = dict(dalle0=(dalle,dict(dist=0)), ponton0=(ponton,P), ponton1=(lambda: ponton(1),dict(dist=0)), garde0=(garde,dict(dist=0)), lampadaire0=(lampadaire,dict(dist=.6,rays=16)), arbre0=(lambda: arbre('#c2485a','#e0687a',5),dict(dist=1.6,rays=12,force=.75)), arbre2=(lambda: arbre('#2e7d64','#3f9a72',11,7.),dict(dist=1.6,rays=12,force=.75)),
  morris0=(morris,P), kiosque0=(kiosque,P), metro0=(metro,P), bouee0=(bouee,dict(dist=.6,rays=16)), parasol0=(parasol,P), taxi0=(taxi,P), mouche0=(mouche,dict(dist=2.,rays=24)), barque0=(barque,P), auto0=(auto,P), rampe0=(rampe,P),
  pont0=(pont,dict(dist=4.,rays=24,sol=0)), passerelle0=(passerelle,dict(dist=2.,rays=16)), viaduc0=(viaduc,dict(dist=3.,rays=20,sol=0)), rame0=(rame,P), moulin0=(moulin,dict(dist=3.,rays=24,sol=0)), ailes0=(ailes,dict(dist=0)),
  eiffel0=(eiffel,dict(dist=0,ang=30)), basilique0=(basilique,G), enseigne0=(enseigne,dict(dist=0)), lettres0=(lettres,dict(dist=0)), guirlande0=(guirlande,dict(dist=0)), ampoule0=(ampoule,dict(dist=0)), canard0=(canard,P), mouette0=(mouette,dict(dist=0)), caisse0=(caisse,P), cascade0=(cascade,dict(dist=0)),
  **{f'passant{k}': ((lambda k=k: passant(k)), dict(dist=.6, rays=16)) for k in range(4)})
if __name__ == '__main__': exporter('objets', cuire_tout(J), '../modeles')
