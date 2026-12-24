"""Le jet-ski, son livreur et la baleine-dirigeable."""
from kit import *
P = mat('#ffffff', .22, .1, 0, PEINT); COQ = mat('#12161d', .35, .2); CAO = mat('#15181d', .8); GRIP = mat('#22272e', .9); CUIR = mat('#181a20', .55); ALU = mat('#9aa5b2', .25, .9); CARB = mat('#1a1e25', .28, .5)
NEO = mat('#ffffff', .4, 0, 0, NEON); ROUGE = mat('#ff1f2d', .3, 0, 6.5); CYAN = mat('#3fe6ff', .3, 0, 6); BLC = mat('#eaf6ff', .3, 0, 7); FUME = mat('#0a1018', .05, .3, 0, VERRE); BL = mat('#dfe3e6', .35)
def cr(K, z):
    """Catmull-Rom monotone sur la première colonne"""
    K = np.array(K, float); i = min(max(np.searchsorted(K[:,0], z)-1, 0), len(K)-2)
    a, b = K[i], K[i+1]; h = b[0]-a[0]; t = (z-a[0])/h
    ma = (b-K[i-1])/(b[0]-K[i-1][0])*h if i > 0 else b-a; mb = (K[i+2]-a)/(K[i+2][0]-a[0])*h if i+2 < len(K) else b-a
    return a*(2*t**3-3*t*t+1)+ma*(t**3-2*t*t+t)+b*(3*t*t-2*t**3)+mb*(t**3-t*t)
#      z      w    yk    yc    yb    yg    yf    sw    ys    yt
ST = [(-1.62, .55, .06, .15, .31, .43, .41, .22, .43, .43),
      (-1.40, .59, .00, .11, .30, .47, .40, .21, .47, .48),
      (-1.12, .61,-.04, .09, .30, .52, .38, .20, .66, .70),
      (-.75,  .62,-.05, .08, .30, .55, .36, .18, .77, .80),
      (-.25,  .62,-.05, .08, .31, .58, .36, .17, .76, .79),
      (.15,   .615,-.05,.09, .33, .64, .38, .19, .79, .82),
      (.45,   .60,-.03, .12, .36, .72, .55, .25, .94, .98),
      (.78,   .55, .01, .17, .41, .74, .75, .29, .94, .99),
      (1.12,  .45, .08, .25, .47, .70, .76, .25, .83, .87),
      (1.45,  .30, .20, .35, .53, .65, .69, .16, .71, .73),
      (1.70,  .15, .35, .45, .58, .63, .645,.07, .65, .655),
      (1.84,  .03, .50, .54, .60, .62, .625,.012,.63, .63)]
def section(z):
    _, w, yk, yc, yb, yg, yf, sw, ys, yt = cr(ST, z)
    return [(0,yk,z),(w*.5,(yk+yc)/2-.0,z),(w*.93,yc,z),(w*.99,yb-.04,z),(w*1.05,yb-.02,z),(w*1.05,yb+.045,z),(w*.99,yb+.06,z),(w*.93,(yb+yg)/2+.03,z),(w*.80,yg,z),(w*.72,yg-.015,z),(max(w*.64,sw*1.02),yf,z),(sw*1.35,yf,z),(sw,ys-.05,z),(sw*.72,ys,z),(0,yt,z)]
def coque():
    m = M(); N = 46; zs = [-1.62+3.46*i/N for i in range(N+1)]; S = [section(z) for z in zs]
    def f(i, k):
        z = zs[i]
        if k <= 1: return COQ
        if k == 2: return COQ
        if k in (3, 4, 5): return CAO
        if k in (6, 7): return P if not (-1.15 < z < -.62 and k == 7) else CARB
        if k == 8: return P
        if z > .62: return P if k < 12 else (CARB if .7 < z < 1.25 else P)
        if k == 9: return CARB
        if k == 10: return GRIP
        if k == 11: return CARB if z < .3 else P
        return CUIR if -1.2 < z < .28 else (CARB if z > 0 else P)
    d = M(); d.loft(S, f, ferme=False, bouts=(False, False)); m.add(d); m.add(d.tr(sx=-1))
    a = S[0]; m.face([(p[0],p[1],p[2]) for p in a]+[(-p[0],p[1],p[2]) for p in a[::-1]][1:-1][::-1], CARB)
    # arrière : barre lumineuse, tuyère, plaque
    m.box(0, .335, -1.63, 1.0, .055, .05, mat('#3a0a10', .2), .012)
    for i in range(-6, 7):
        if i: m.box(i*.073, .345, -1.66, .058, .034, .02, ROUGE, .006)
    for s in (-1, 1):
        m.add(M().box(0,0,0,.2,.04,.03,ROUGE,.008).tr(s*.47,.36,-1.6,rz=s*.55,ry=s*.25)); m.box(s*.4, .2, -1.64, .16, .1, .05, COQ, .02); 
        for k in range(3): m.box(s*(.34+k*.05), .21, -1.67, .02, .08, .03, ALU)
        m.box(s*.655, .1, -.95, .05, .14, .95, CARB, .02); m.tube([(s*(section(z)[4][0]+.012), section(z)[4][1]+.03, z) for z in [-1.5+i*.2 for i in range(15)]], .011, NEO, 5)
        m.tube([(s*(section(z)[8][0]+.006), section(z)[8][1]+.004, z) for z in [-1.35+i*.17 for i in range(17)]], .011, NEO, 5)   # filet lumineux sur la carène
        # optiques
        m.add(M().box(0,0,0,.26,.035,.05,BLC,.01).tr(s*.24,.615,1.42,ry=s*.75,rz=-s*.12)); m.add(M().box(0,0,0,.2,.018,.04,BLC,.006).tr(s*.26,.57,1.41,ry=s*.75,rz=-s*.12))
        # ouïes
        for k in range(4): m.add(M().box(0,0,0,.15,.02,.05,CAO).tr(s*.4,.735-.0*k,.62+k*.075,ry=-s*.4))
        # rétroviseurs
        m.tube([(s*.26,.92,.72),(s*.4,1.0,.74),(s*.47,1.04,.7)], [.022,.018,.02], CARB, 7); m.box(s*.5, 1.0, .68, .19, .1, .09, P, .03); m.box(s*.5, 1.015, .632, .16, .07, .012, mat('#93a9bd', .04, 1.))
        m.tube([(s*.17,.6,-1.42),(s*.17,.78,-1.38),(s*.1,.82,-1.36),(0,.83,-1.36)], .018, ALU, 7)
    m.tour([(.05,-.1),(.075,-.1),(.092,-.07),(.105,.14)], ALU, 18, 0, .16, -1.66, 'z'); m.tour([(0,-.03),(.07,-.03)], CYAN, 18, 0, .16, -1.72, 'z')
    m.tour([(.098,-.02),(.112,-.015),(.114,.012),(.1,.02)], CYAN, 18, 0, .16, -1.67, 'z')
    m.box(0, .03, -1.6, .36, .25, .2, CARB, .05)
    m.box(0, .44, -1.625, .3, .1, .02, BL, .008); q = [(.14,.447,-1.638),(-.14,.447,-1.638),(-.14,.533,-1.638),(.14,.533,-1.638)]; m.face(q, mat('#ffffff', .4, 0, .35, ENSEIGNE), [(0,0),(1,0),(1,.12),(0,.12)])
    # selle : surpiqûres et dosseret
    m.box(0, .74, -1.02, .32, .12, .1, CUIR, .04)
    for z in (-.7, -.45, -.2, .02): m.box(0, float(cr(ST, z)[9])-.004, z, .22, .012, .02, NEO if z == -.7 else GRIP)
    # console, écran, pare-brise
    m.add(M().box(0,0,0,.4,.05,.26,CARB,.02).tr(0,.985,.5,rx=-.35)); m.add(M().box(0,.05,0,.3,.012,.16,mat('#0f3b46',.2,0,1.2),.004).tr(0,.985,.5,rx=-.35))
    for i in range(9): m.add(M().box(-.12+i*.03,.06,-.01,.018,.006,.02+.09*(i/8)**1.5,mat('#5ff0ff' if i < 6 else '#ff5140',.3,0,4)).tr(0,.985,.5,rx=-.35))
    sec = lambda z, y, w, h: [(-w,y,z),(-w*.8,y+h*.7,z-.02),(-w*.35,y+h,z-.03),(w*.35,y+h,z-.03),(w*.8,y+h*.7,z-.02),(w,y,z)]
    g = M(); g.loft([sec(.98,.9,.2,.02),sec(.86,.95,.25,.13),sec(.72,.98,.27,.24)], FUME, ferme=False, bouts=(False,False)); m.add(g); h = M(); h.f = [(p[::-1],uv,mt) for p,uv,mt in g.f]; m.add(h)
    m.tube([(-.27,.98,.72),(-.216,1.148,.7),(-.095,1.22,.69),(.095,1.22,.69),(.216,1.148,.7),(.27,.98,.72)], .009, NEO, 5)
    # prise d'air du capot
    m.box(0, .845, 1.05, .22, .05, .3, CARB, .02); m.box(0, .86, 1.2, .16, .025, .03, CAO); return m
def guidon():
    """origine : axe de direction"""
    m = M(); m.box(0, -.02, 0, .16, .09, .14, CARB, .03); m.tube([(-.42,.05,-.1),(-.24,.09,-.03),(-.1,.05,0),(.1,.05,0),(.24,.09,-.03),(.42,.05,-.1)], .018, ALU, 8)
    for s in (-1, 1):
        m.tube([(s*.27,.085,-.04),(s*.43,.047,-.103)], .025, CAO, 10); m.tour([(0,-.012),(.03,-.012),(.03,.012),(0,.012)], P, 10, s*.437, .046, -.105, 'x')
        m.tube([(s*.25,.08,-.0),(s*.3,.075,.05),(s*.41,.05,.02)], .009, ALU, 5); m.box(s*.2, .055, -.03, .07, .06, .07, CARB, .015); m.box(s*.2, .115, -.035, .04, .006, .03, NEO)
        g = mat('#23282f', .7); A = mat('#ffffff', .5, 0, 0, PEINT)      # gants
        m.box(s*.345, .05, -.085, .1, .055, .1, g, .024); m.box(s*.345, .1, -.08, .07, .012, .06, A, .005)
        for k in range(4): m.tube([(s*(.305+k*.027),.09,-.05),(s*(.305+k*.027),.075,-.005),(s*(.306+k*.027),.035,-.015),(s*(.307+k*.027),.025,-.06)], [.014,.014,.013,.011], g, 6)
        m.tube([(s*.29,.06,-.11),(s*.265,.045,-.06),(s*.27,.03,-.03)], [.016,.015,.012], g, 6)
    return m
TEN = mat('#1b212b', .65); TEN2 = mat('#2b3442', .6)
def ell(z, y, w, h, n=16, p=2.4):
    o = []
    for i in range(n):
        a = 2*math.pi*i/n; c, s = math.cos(a), math.sin(a); o.append((w*math.copysign(abs(c)**(2/p), c), y+h*math.copysign(abs(s)**(2/p), s), z))
    return o
def membre(L, r0, r1, r2, mt, bande=False):
    """le long de +Z, de 0 à L"""
    m = M(); R = [(0,.0),(.01,r0*.8),(.15*L,r0*1.05),(.45*L,r1*1.05),(.8*L,r1),(L,r2),(L+.02,r2*.7),(L+.03,0)]
    m.tour([(r,z) for z,r in R], mt, 12, ax='z')
    if bande: m.tour([(r1*1.08,.5*L),(r1*1.12,.51*L),(r1*1.12,.56*L),(r1*1.08,.57*L)], NEO, 12, ax='z')
    return m
def pilote():
    """bassin, buste, jambes ; origine : celle de la machine"""
    m = M()
    ax = lambda t: (.0, .87+.50*t, -.47+.36*t)   # axe du buste
    secs = []
    for t, w, d in ((-.12,.10,.08),(-.05,.17,.12),(.1,.18,.13),(.35,.165,.12),(.6,.2,.135),(.82,.215,.13),(.95,.17,.11),(1.03,.08,.075),(1.12,.065,.065)):
        x, y, z = ax(t); n = 18; o = []
        for i in range(n):
            a = 2*math.pi*i/n; c, s = math.cos(a), math.sin(a); u, v = w*math.copysign(abs(c)**.85, c), d*math.copysign(abs(s)**.85, s); o.append((u, y-v*.58, z+v*.81))
        secs.append(o)
    m.loft(secs, lambda i,k: TEN2 if i in (3,4,5) else TEN, inv=True)
    # gilet de sauvetage teinté, avec liseré
    g = []
    for t, w, d in ((.2,.185,.145),(.4,.18,.142),(.62,.212,.158),(.8,.2,.15),(.88,.15,.13)):
        x, y, z = ax(t); g.append([(w*math.copysign(abs(math.cos(a))**.8, math.cos(a)), y-d*math.sin(a)*.58, z+d*math.sin(a)*.81) for a in [2*math.pi*i/18 for i in range(18)]])
    m.loft(g, P, inv=True)
    for s in (-1, 1):
        hanche, genou, chev, = (s*.12,.86,-.42), (s*.36,.83,.02), (s*.40,.47,-.2)
        m.tube([hanche, tuple((np.array(hanche)*.5+np.array(genou)*.5)+np.array([0,.03,0])), genou], [.105,.095,.07], TEN, 12); m.tube([genou, tuple(np.array(genou)*.5+np.array(chev)*.5+np.array([s*.015,0,-.02])), chev], [.07,.068,.045], TEN, 12)
        m.box(s*.37, .8, .02, .11, .1, .1, P, .035); m.box(s*.41, .375, -.12, .11, .1, .3, CAO, .035); m.box(s*.41, .37, -.12, .115, .025, .31, BL, .01)
    return m
def casque():
    """origine : centre de la tête"""
    m = M(); m.tour([(0,-.17),(.09,-.165),(.135,-.12),(.152,-.03),(.152,.04),(.13,.11),(.08,.155),(0,.172)], P, 28)
    m = m.tr(sz=1.14)
    V = mat('#0a0f18', .04, .5, 0, VERRE); a = [i*2.3/14-1.15 for i in range(15)]
    m.loft([[(math.sin(t)*r, y, math.cos(t)*r*1.14) for t in a] for y, r in ((-.055,.158),(-.03,.166),(.03,.165),(.065,.15))], V, ferme=False, bouts=(False,False))
    m.box(0, -.125, .15, .13, .07, .07, CARB, .025)
    m.tube([(math.sin(t)*.156, .02+.05*math.cos(t), -math.cos(t)*.156*1.14) for t in [i*2.2/12-1.1 for i in range(13)]], .008, NEO, 5); m.box(0, .03, -.178, .1, .05, .02, ROUGE, .01); return m
def sac():
    """caisse de livraison sur le dos ; origine : centre"""
    m = M(); m.box(0, -.23, 0, .47, .46, .36, P, .045); K = CAO
    for s in (-1,1): m.box(s*.236, -.17, 0, .012, .3, .24, K, .004); m.box(s*.17, -.22, .185, .05, .42, .02, K, .008); m.box(s*.215, -.2, -.176, .018, .4, .012, NEO, .004)
    m.box(0, .212, 0, .43, .02, .32, K, .01); m.box(0, .17, -.182, .36, .022, .008, BL)
    q = [(.165,-.165,-.1825),(-.165,-.165,-.1825),(-.165,.13,-.1825),(.165,.13,-.1825)]; m.face(q, mat('#ffffff', .4, 0, .3, ENSEIGNE), [(0,.12),(1,.12),(1,1),(0,1)])
    return m
# ---------------------------------------------------------------- la baleine
def baleine():
    m = M(); L = 46.
    D = mat('#2b3a4d', .3, .65); D2 = mat('#3e536b', .28, .65); V = mat('#c9d4da', .35, .4); B = mat('#8f9faa', .35, .5); INT = mat('#ff6a3c', .4, 0, 2.6); INT2 = mat('#37e0e6', .4, 0, 4); C = mat('#141b26', .4, .6)
    #      z     demi-l  haut   bas    y
    K = [(-23., .35, .42, .42, 1.6), (-19., .75, .95, .9, 1.2), (-14.,1.6,1.9,1.7,.6), (-8.,3.0,3.1,3.0,.15), (-1.,4.3,3.9,4.2,0), (6.,4.75,4.0,4.7,0), (12.,4.4,3.6,4.6,0), (17.,3.4,2.8,3.9,-.1), (20.5,2.2,1.9,2.7,-.3), (22.6,.95,.9,1.3,-.5), (23.4,.12,.15,.2,-.55)]
    N = 24
    def sec(z, k=1.):
        _, w, h, b, y = cr(K, z); o = []
        for i in range(N+1):
            a = math.pi*i/N; c, s = math.cos(a), math.sin(a)   # 0 = haut, pi = bas, côté +X
            o.append((s**.9*w*k if s > 0 else 0, y+(h if c > 0 else b)*c*k, z))
        return o
    # cœur lumineux
    d = M(); zs = [-22+44.5*i/40 for i in range(41)]
    d.loft([sec(z,.935) for z in zs], lambda i,k: C if zs[i] > 18.6 or zs[i] < -20 else INT if 12 <= k <= 20 and i % 2 or i % 4 == 0 else C, ferme=False, bouts=(False,False), inv=True)
    # plaques de blindage : anneaux × secteurs, avec jours
    cut = [-21.5+44.6*(i/19)**.97 for i in range(20)]; sect = [(0,4),(4,8),(8,11),(11,13),(13,17),(17,21),(21,24)]
    for i in range(19):
        a, b = cut[i], cut[i+1]; g = .13*(b-a)
        for j, (p, q) in enumerate(sect):
            if j >= 3 and i > 7: continue
            dec = .35 if j % 2 else 0; za, zb = a+dec+g*.35, b+dec-g*.35
            r = [(za, .955), (za+.12, 1.012), (zb-.35, 1.0), (zb-.08, 1.03), (zb, .96)]; ss = []
            for z, k in r:
                S = sec(min(z, 23.2), k); T = S[p:q+1]; u = .10
                A, Z = np.array(T[0]), np.array(T[-1]); 
                if p > 0: T[0] = tuple(A*(1-u)+np.array(T[1])*u)
                T[-1] = tuple(Z*(1-u)+np.array(T[-2])*u); ss.append(T)
            mt = (D, D2, D, V, B, V, B)[j] if (i+j) % 5 else (D2, D, D2, B, V, B, V)[j]
            d.loft(ss, mt, ferme=False, bouts=(False,False), inv=True)
            # petits détails : évents, rivets lumineux
            if j == 1 and i % 2 == 0 and 3 < i < 17:
                P0 = np.array(sec((za+zb)/2, 1.03)[6]); d.box(P0[0], P0[1]-.1, P0[2], .25, .2, .9, INT2, .04)
    # ventre strié : sillons clairs séparés par des filets de lumière
    zb = [-3+25.6*i/22 for i in range(23)]
    for k in range(6):
        t0, t1 = 13+k*1.83, 13+k*1.83+1.35
        def pt(z, t, f): S = sec(z, f); i = min(int(t), N-1); u = t-i; return tuple(np.array(S[i])*(1-u)+np.array(S[i+1])*u)
        d.loft([[pt(z,t0,.95),pt(z,t0+.15,1.02),pt(z,(t0+t1)/2,1.05),pt(z,t1-.15,1.02),pt(z,t1,.95)] for z in zb], V if k % 2 else B, ferme=False, bouts=(False,False), inv=True)
    # bouche et œil
    bou = [tuple(np.array(sec(z,1.035)[int(round(9+2.*max(0,(z-13)/9)))])) for z in [22.4-i*.9 for i in range(12)]]; d.tube(bou, .1, INT, 5)
    e = np.array(sec(12.6,1.02)[10]); d.tour([(1.05,-.1),(1.0,.22),(.72,.3)], V, 20, e[0]-.12, e[1], e[2], 'x'); d.tour([(.72,.28),(.6,.12),(0,.12)], C, 20, e[0]-.12, e[1], e[2], 'x'); d.tour([(.56,.2),(.42,.26),(.36,.2)], INT2, 20, e[0]-.12, e[1], e[2], 'x'); d.tour([(.2,.2),(0,.3)], mat('#fff0c0',.3,0,8), 14, e[0]-.12, e[1], e[2], 'x')
    # nageoire pectorale en lames
    ra = np.array([4.0,-2.4,8.5]); di = np.array([.72,-.42,-.55]); di /= np.linalg.norm(di); tr = np.array([.45,.05,.9])
    for i in range(9):
        t = i/9; c0 = ra+di*13*t+np.array([0,1.6*t*t,-2.2*t*t]); c1 = ra+di*13*(t+.1)+np.array([0,1.6*(t+.1)**2,-2.2*(t+.1)**2]); w0 = 2.3*(1-t)**.6*(.75+.6*math.sin(min(1,t*2)*1.6))+.2; w1 = 2.3*(1-min(1,t+.1))**.6*(.75+.6*math.sin(min(1,(t+.1)*2)*1.6))+.1
        f = lambda c, w, h: [tuple(c+tr*w*.55), tuple(c+np.array([0,h,0])), tuple(c-tr*w*.75), tuple(c-np.array([0,h,0]))]
        d.loft([f(c0,w0,.34*(1-t)+.08), f(c0*.12+c1*.88,w1,.3*(1-t)+.06)], D2 if i % 2 else D, inv=True); d.loft([f(c0*.13+c1*.87,w1*.8,.12), f(c1,w1*.8,.12)], INT, inv=True)
    d.tour([(1.35,-.5),(1.6,-.3),(1.5,.4),(1.2,.5)], V, 20, 4.2, -2.2, 8.6, 'x')
    # queue
    for i in range(7):
        t = i/7; u = (i+1)/7; f = lambda t: (np.array([.2+7.4*t, 1.6+.9*t*t, -21.6-1.0*t-2.6*t*t]), 2.5*(1-t)**.8*(1+.5*math.sin(t*2.4))+.15)
        (c0,w0),(c1,w1) = f(t), f(u); s = lambda c,w,h: [tuple(c+np.array([0,0,w*.6])), tuple(c+np.array([0,h,0])), tuple(c-np.array([0,0,w*.65])), tuple(c-np.array([0,h,0]))]
        d.loft([s(c0,w0,.32*(1-t)+.06), s(c0*.1+c1*.9,w0*.1+w1*.9,.32*(1-u)+.06)], D2 if i % 2 else D, inv=True); d.loft([s(c0*.1+c1*.9,w1*.85,.1), s(c1,w1*.85,.1)], INT, inv=True)
    # turbine latérale
    d.tour([(1.05,-1.2),(1.25,-1.),(1.3,.8),(1.1,1.3),(.95,1.2),(.95,-1.0)], V, 22, 5.1, 1.2, -3.5, 'z'); d.tour([(0,.1),(.95,.1)][::-1], INT2, 22, 5.1, 1.2, -3.5, 'z'); d.tour([(0,-.6),(.95,-.6)], INT, 22, 5.1, 1.2, -3.5, 'z'); d.barre((3.6,.9,-3.5),(4.3,1.1,-3.5),.5,C)
    for k in range(8): d.barre((5.1,1.2,-4.15),(5.1+.95*math.cos(k*math.pi/4),1.2+.95*math.sin(k*math.pi/4),-4.15),.12,C)
    m.add(d); m.add(d.tr(sx=-1))
    # aileron et feux
    m.loft([[(-.35,3.0,-9),(.35,3.0,-9),(.35,2.6,-13),(-.35,2.6,-13)],[(-.06,4.7,-11.8),(.06,4.7,-11.8),(.06,4.6,-13.2),(-.06,4.6,-13.2)]], D2)
    m.box(0, 4.7, -12.5, .3, .3, .3, mat('#ff2a2a',.4,0,8)); return m
H = dict(dist=.5, rays=40, ang=38)
J = dict(coque=(coque,H), guidon=(guidon,dict(dist=.25,rays=24)), pilote=(pilote,dict(dist=.4,rays=32,ang=60)), casque=(casque,dict(dist=.2,rays=24,ang=50)), sac=(sac,dict(dist=.3,rays=24)),
         bras=(lambda: membre(.30,.062,.056,.047,TEN),dict(dist=0,ang=60)), avant=(lambda: membre(.29,.05,.046,.034,TEN2,True),dict(dist=0,ang=60)))
if __name__ == '__main__':
    exporter('jetski', cuire_tout(J), '../modeles'); exporter('baleine', cuire_tout(dict(baleine=(baleine,dict(dist=2.,rays=24,ang=35)))), '../modeles')
