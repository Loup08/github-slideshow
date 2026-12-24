"""Les bâtiments : 9 modules réutilisés partout, chacun en version détaillée (…0) et lointaine (…1)."""
from kit import *
PIERRE = mat('#a89c8a', .9); PIERRE2 = mat('#b9ad9a', .9); PIERRE3 = mat('#8f8474', .9)
ZINC = mat('#5a6777', .42, .55); ZINC2 = mat('#465262', .45, .5); FONTE = mat('#1c2129', .45, .5); BOIS = mat('#1d2b33', .4)
CUIV = mat('#4f8f84', .55, .3); BRIQ = mat('#7a4438', .85); TERRE = mat('#96553c', .8); NOIR = mat('#11151c', .5); OR = mat('#d9a33c', .3, .9)
VOL = mat('#5d7f86', .7); BETON = mat('#6d7480', .8); CHAUD = mat('#ffb566', .5, 0, 5)
def mur(m, x0, x1, y0, y1, a, b, c, d, z, r, mt):
    """mur percé d'une baie a..b × c..d, en retrait de r"""
    if a > x0: m.face([(x0,y0,z),(a,y0,z),(a,y1,z),(x0,y1,z)], mt)
    if b < x1: m.face([(b,y0,z),(x1,y0,z),(x1,y1,z),(b,y1,z)], mt)
    if c > y0: m.face([(a,y0,z),(b,y0,z),(b,c,z),(a,c,z)], mt)
    if d < y1: m.face([(a,d,z),(b,d,z),(b,y1,z),(a,y1,z)], mt)
    w = z-r
    m.face([(a,c,z),(a,c,w),(a,d,w),(a,d,z)][::-1], mt); m.face([(b,c,z),(b,c,w),(b,d,w),(b,d,z)], mt)
    m.face([(a,c,z),(b,c,z),(b,c,w),(a,c,w)], mt); m.face([(a,d,z),(b,d,z),(b,d,w),(a,d,w)][::-1], mt)
def corniche(m, x0, x1, y, z, s, mt, denti=False):
    p = [(z, y), (z+.10*s, y+.02*s), (z+.12*s, y+.18*s), (z+.3*s, y+.3*s), (z+.55*s, y+.42*s), (z+.6*s, y+.62*s), (z, y+.72*s)]
    m.profil(p, x0, x1, mt)
    if denti:
        n = int((x1-x0)/.5)
        for i in range(n): m.box(x0+(i+.5)*(x1-x0)/n, y-.22*s, z+.12*s, .2, .24*s, .3*s, mt, bas=True)
def console(m, x, y, z, mt, h=.55, d=.45):
    m.profil([(z+.08, y-h), (z+.14, y-h*.7), (z+d*.6, y-h*.35), (z+d, y-.05), (z+d, y)], x-.1, x+.1, mt)
def store(m, x0, x1, y, z, d=1.3, h=.75):
    """store banne : toile teintée par instance, lambrequin festonné"""
    T = [mat('#ffffff', .75, 0, 0, PEINT), mat('#d8cfc0', .75)]; n = max(4, int((x1-x0)/.42))
    for i in range(n):
        a, b = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n; t = T[i % 2]
        m.face([(a,y,z),(a,y-h,z+d),(b,y-h,z+d),(b,y,z)], t); m.face([(a,y-.03,z),(b,y-.03,z),(b,y-h-.03,z+d),(a,y-h-.03,z+d)], t)
        m.face([(a,y-h,z+d),((a*3+b)/4,y-h-.26,z+d),((a+3*b)/4,y-h-.26,z+d),(b,y-h,z+d)], t)
def lucarne(m, x, y, z, w, h, n, d=1.4):
    """lucarne à fronton posée sur le brisis"""
    mur(m, x-w/2-.18, x+w/2+.18, y, y+h+.25, x-w/2, x+w/2, y+.15, y+h, z, .18, PIERRE2)
    m.vitre(x, y+.15, z-.18, w, h-.15, n)
    for s in (-1, 1):
        u = x+s*(w/2+.18); q = [(u,y,z),(u,y,z-d),(u,y+h+.25,z-d),(u,y+h+.25,z)]; m.face(q if s > 0 else q[::-1], ZINC2)
    t = y+h+.25; u = w/2+.34
    m.face([(x-u,t,z+.12),(x+u,t,z+.12),(x,t+.55,z+.12)], PIERRE2)
    for s in (-1, 1):
        q = [(x+s*u,t,z+.12),(x+s*u,t,z-d),(x,t+.55,z-d),(x,t+.55,z+.12)]; m.face(q if s > 0 else q[::-1], ZINC)
    m.face([(x-u,t,z+.12),(x-u,t,z-.1),(x+u,t,z-.1),(x+u,t,z+.12)], PIERRE2)
def toit(m, x0, x1, y, D, lucs, lod, rnd, W, zc=0):
    """combles à la Mansart en zinc, cheminées"""
    a, b, h1, h2 = -.35, -1.5, 3.1, 1.5; zb = -D
    m.face([(x0,y,a),(x1,y,a),(x1,y+h1,b),(x0,y+h1,b)], ZINC)
    m.face([(x0,y+h1,b),(x1,y+h1,b),(x1,y+h1+h2,-D/2),(x0,y+h1+h2,-D/2)], ZINC2)
    m.face([(x0,y+h1+h2,-D/2),(x1,y+h1+h2,-D/2),(x1,y+h1,zb-b),(x0,y+h1,zb-b)], ZINC2)
    m.face([(x1,y,zb),(x0,y,zb),(x0,y+h1,zb-b),(x1,y+h1,zb-b)], ZINC)
    for x, s in ((x0,-1),(x1,1)):
        q = [(x,y,a),(x,y,zb),(x,y+h1,zb-b),(x,y+h1+h2,-D/2),(x,y+h1,b)]; m.face(q if s > 0 else q[::-1], PIERRE3)
    if not lod:
        n = int((x1-x0)/.62)
        for i in range(1, n):   # joints debout
            x = x0+(x1-x0)*i/n; w = .035
            m.face([(x-w,y+.02,a+.05),(x+w,y+.02,a+.05),(x+w,y+h1,b+.05),(x-w,y+h1,b+.05)], ZINC)
            m.face([(x-w,y+h1,b+.05),(x+w,y+h1,b+.05),(x+w,y+h1+h2+.03,-D/2),(x-w,y+h1+h2+.03,-D/2)], ZINC2)
        m.box((x0+x1)/2, y+h1-.06, b+.06, x1-x0, .16, .26, ZINC2)
    for i, x in enumerate(lucs):
        if lod: m.box(x, y+.4, -.75, 1.4, 2.1, .9, ZINC2); m.vitre(x, y+.6, -.28, 1.0, 1.6, i*7+3)
        else: lucarne(m, x, y+.35, -.32, 1.02, 1.75, i*7+3)
    for x in (x0+.45, x1-.45):   # souches de cheminée en mur pignon
        H = h1+h2+1.1+rnd.random()*.8
        m.box(x, y+.5, -D/2-1.5, .75, H, 4.2, BRIQ if rnd.random() < .5 else PIERRE3, 0)
        if not lod:
            m.box(x, y+.5+H, -D/2-1.5, .95, .16, 4.4, PIERRE3)
            for k in range(7): m.tour([(.0,0),(.15,0),(.11,.55),(.15,.6),(.15,.68),(.06,.68)], TERRE, 7, x, y+.66+H, -D/2-3.3+k*.6)
    if not lod:
        x = (x0*.35+x1*.65); Y = y+h1+h2-.1   # antennes
        m.barre((x,Y,-D/2),(x,Y+3.2,-D/2),.05,FONTE)
        for k in range(5): m.barre((x-.55+k*.05,Y+2.3+k*.18,-D/2),(x+.55-k*.05,Y+2.3+k*.18,-D/2),.03,FONTE)
def boutique(m, x0, x1, H, lod, rnd, z=0, bistrot=False):
    """devanture : soubassement, vitrines, bandeau"""
    w = x1-x0; y1 = H-1.0
    c = mat(rnd.choice(['#17343a','#3a1a22','#1c2a1f','#22222c','#40281a']), .35)
    m.vitre((x0+x1)/2, .55, z-.12, w-.3, y1-.6, rnd.randrange(200), 1)
    m.box((x0+x1)/2, y1-.05, z+.02, w, .95, .34, c, 0 if lod else .04); m.box((x0+x1)/2, 0, z-.02, w, .55, .26, c)
    if lod: return
    m.box((x0+x1)/2, y1+.86, z+.1, w+.1, .1, .6, c, .03)
    n = max(2, int(w/1.5))
    for i in range(n+1): m.box(x0+.08+(w-.16)*i/n, 0, z+.0, .16, y1, .24, c, .03)
    m.box((x0+x1)/2, y1-.75, z, w, .07, .14, c)
    for i in range(n): m.box(x0+(i+.5)*w/n, .12, z+.12, w/n-.4, .32, .04, c, .02)
def haussmann(W, bays, lod, seed, etages=(4.4,3.0,3.5,3.3,3.1,2.9), balc=(2,5), D=14, volets=False, bow=False, prof=True):
    rnd = random.Random(seed); m = M(); X0, X1 = -W/2, W/2; bw = (W-.6)/bays; y = 0; P = PIERRE if not volets else mat('#9c9184', .9)
    H = sum(etages); n = 0
    m.face([(X0,-1,0),(X1,-1,0),(X1,0,0),(X0,0,0)], PIERRE3)
    for s, x in ((-1,X0),(1,X1)):   # pignons
        q = [(x,-1,0),(x,-1,-D),(x,H,-D),(x,H,0)]; m.face(q if s > 0 else q[::-1], PIERRE3)
    m.face([(X1,-1,-D),(X0,-1,-D),(X0,H,-D),(X1,H,-D)], PIERRE3)
    y = etages[0]   # fenêtres sur cour
    for f in range(1, len(etages)):
        for b in range(max(2, bays-2)): m.vitre(X0+W*(b+.5)/max(2, bays-2), y+.7, -D-.04, 1.1, 1.75, 70+f*5+b, 0, math.pi)
        y += etages[f]
    # rez-de-chaussée : boutiques entre piles
    h = etages[0]; ps = [X0+.35, 0 if bays > 3 else X1-.35, X1-.35]
    if bays > 3:
        for a, b in ((X0+.7, -.35 if W < 14 else -1.1), (.35 if W < 14 else 1.1, X1-.7)): boutique(m, a, b, h, lod, rnd)
        if W >= 14:
            for s in (-.9, .9): m.box(s, 0, -.02, .45, h, .3, P, 0 if lod else .05)
            m.box(0, 0, -.12, 1.4, h-.9, .1, BOIS); m.vitre(0, h-1.6, -.06, 1.2, .7, 5)
            if not lod:
                for s in (-.34, .34): m.box(s, .3, -.06, .56, h-2.2, .06, BOIS, .03)
        else: m.box(0, 0, -.02, .72, h, .3, P, 0 if lod else .05)
    else: boutique(m, X0+.7, X1-.7, h, lod, rnd)
    for x in (X0+.35, X1-.35):
        if lod: m.box(x, 0, 0, .7, h, .3, P)
        else:
            for k in range(8): m.box(x, k*h/8, 0, .7, h/8-.03, .32, P, .05)
    y = h
    if not lod:
        corniche(m, X0, X1, y-.1, .0, .55, PIERRE2)
        if W >= 14 or rnd.random() < .6:
            store(m, X0+.8, (-.45 if W < 14 else -1.2) if bays > 3 else X1-.8, h-1.05, .2)
            if bays > 3 and rnd.random() < .7: store(m, .45 if W < 14 else 1.2, X1-.8, h-1.05, .2)
    else: m.box(0, y-.1, .1, W, .4, .5, PIERRE2)
    for f in range(1, len(etages)):
        h = etages[f]; fz = .0
        for b in range(bays):
            x0, x1 = X0+.3+b*bw, X0+.3+(b+1)*bw; cx = (x0+x1)/2; ww = min(1.2, bw*.46); wy0, wy1 = y+(.12 if f in balc else .75 if f > 1 else .6), y+h-.55
            n += 1
            if lod:
                m.vitre(cx, wy0, .03, ww, wy1-wy0, n); m.box(cx, wy1, .06, ww+.4, .25, .12, PIERRE2, bas=False); continue
            mur(m, x0, x1, y, y+h, cx-ww/2, cx+ww/2, wy0, wy1, 0, .28, P); m.vitre(cx, wy0, -.24, ww, wy1-wy0, n)
            for s in (-1, 1): m.box(cx+s*(ww/2+.1), wy0, .03, .2, wy1-wy0, .1, PIERRE2)
            m.box(cx, wy1, .05, ww+.4, .2, .16, PIERRE2)
            if f == 2:   # étage noble : fronton
                if b % 2: m.tour([(0,0),(ww/2+.3,0),(ww/2+.3,.16),(0,.16)], PIERRE2, 10, cx, wy1+.2, .04, 'z', -math.pi/2, math.pi/2)
                else:
                    u = ww/2+.35; m.face([(cx-u,wy1+.2,.24),(cx+u,wy1+.2,.24),(cx,wy1+.62,.24)], PIERRE2)
                    m.face([(cx+u,wy1+.2,.24),(cx+u,wy1+.2,0),(cx,wy1+.62,0),(cx,wy1+.62,.24)], PIERRE2); m.face([(cx-u,wy1+.2,0),(cx-u,wy1+.2,.24),(cx,wy1+.62,.24),(cx,wy1+.62,0)], PIERRE2)
            else: m.box(cx, wy1-.05, .12, .24, .42, .16, PIERRE2, .03)
            if f not in balc:
                m.box(cx, wy0-.14, .1, ww+.4, .14, .3, PIERRE2); m.fer(cx, wy0, .16, ww+.1, .62)
            if volets:
                for s in (-1, 1):
                    m.box(cx+s*(ww/2+.36), wy0, .06, .55, wy1-wy0, .06, VOL)
                    for k in range(7): m.box(cx+s*(ww/2+.36), wy0+.12+k*(wy1-wy0-.2)/7, .1, .42, .1, .03, VOL, bas=False)
        if lod: m.face([(X0,y,0),(X1,y,0),(X1,y+h,0),(X0,y+h,0)], P)
        else:
            for a, b in ((X0,X0+.3),(X1-.3,X1)): m.face([(a,y,0),(b,y,0),(b,y+h,0),(a,y+h,0)], P)
            if f in balc:
                m.box(0, y-.16, .45, W-.3, .16, .95, PIERRE2, .04); m.fer(0, y, .86, W-.4, .95)
                for s in (-1, 1): m.fer(s*(W/2-.2), y, .43, .86, .95, ry=s*math.pi/2)
                for b in range(bays+1): console(m, X0+.3+b*bw + (.0 if 0 < b < bays else (.25 if b == 0 else -.25)), y-.16, 0, PIERRE2)
            elif f > 1: m.box(0, y-.05, .05, W, .14, .14, PIERRE2)
        if lod and f in balc: m.box(0, y-.16, .42, W-.3, .16, .85, PIERRE2); m.fer(0, y, .82, W-.4, .95)
        y += h
    if bow:   # bow-window métallique
        x, w, d = X0+.3+bw*(bays//2+.5), bw*1.02, .9; y0 = sum(etages[:2]); y1 = H-.2
        c = [(x-w/2,0),(x-w/2+.35,d),(x+w/2-.35,d),(x+w/2,0)]
        for i in range(3):
            (a, za), (b, zb) = c[i], c[i+1]; yy = y0
            m.face([(a,y0-.1,za),(b,y0-.1,zb),(b,y1,zb),(a,y1,za)], mat('#2b4a4c', .4, .3))
            for f in range(2, len(etages)):
                L = math.hypot(b-a, zb-za); ry = -math.atan2(zb-za, b-a)
                m.vitre((a+b)/2+math.sin(ry)*.03, yy+.65, (za+zb)/2+math.cos(ry)*.03, L*.82, etages[f]-1.05, 60+i+f*3, 0, ry); yy += etages[f]
        m.face([(p[0],y1,p[1]) for p in c][::-1], ZINC); m.face([(p[0],y1,p[1]) for p in c], ZINC); m.face([(p[0],y0-.1,p[1]) for p in c][::-1], PIERRE2)
        m.face([(p[0]*1.0,y1,p[1]) for p in c[::-1]], ZINC)
        if not lod: m.box(x, y1-.1, .5, w+.2, .18, 1.1, CUIV, .04); m.box(x, y0-.35, .3, w*.8, .3, .7, PIERRE2, .08)
    if lod: m.box(0, H-.1, .2, W, .55, .7, PIERRE2)
    else: corniche(m, X0, X1, H-.15, 0, 1.0, PIERRE2, True)
    toit(m, X0, X1, H+.45, D, [X0+.3+(b+.5)*bw for b in range(bays) if bays < 6 or b % 5 != 5], lod, rnd, W)
    return m
def coin(lod):
    """immeuble d'angle 14×14, rotonde à dôme de zinc vers (+x,+z)"""
    m = M(); L = 14.; R = 3.6; et = (4.4,3.0,3.5,3.3,3.1,2.9); H = sum(et); rnd = random.Random(8)
    w = L-R; aile = haussmann(w, 4, lod, 21, prof=False, D=9)
    m.add(aile.tr(-R/2, 0, L/2)); m.add(aile.tr(L/2, 0, -R/2, ry=math.pi/2))
    c = L/2-R; n = 8 if lod else 20; a0, a1 = -.35, math.pi/2+.35
    y = 0; nb = 3
    for f, h in enumerate(et):
        if f == 0: m.tour([(R,-1),(R,0),(R,h)], PIERRE, n, c, 0, c, a0=a0, a1=a1)
        else: m.tour([(R,y),(R,y+h)], PIERRE, n, c, 0, c, a0=a0, a1=a1)
        for k in range(nb):
            t = math.pi/2*(k+.5)/nb; q = R+.04; wy = y+(.12 if f in (2,5) else .7)
            m.vitre(c+math.sin(t)*q, wy, c+math.cos(t)*q, 1.15, h-(.7 if f in (2,5) else 1.25), 90+f*3+k, 1 if f == 0 else 0, t)
            if not lod:
                for s in (-1, 1): m.box(0,0,0,.2,h-(.6 if f in (2,5) else 1.15),.16,PIERRE2) if 0 else m.add(M().box(s*.68,wy,q,.2,h-(.7 if f in (2,5) else 1.25),.14,PIERRE2).tr(c,0,c,ry=t))
                m.add(M().box(0,wy+h-(.7 if f in (2,5) else 1.25),q+.03,1.65,.22,.22,PIERRE2,.03).tr(c,0,c,ry=t))
        if f in (1,2,5) and not lod:
            m.tour([(R,y-.2),(R+.15,y-.18),(R+.9 if f != 1 else R+.3,y-.05),(R+.9 if f != 1 else R+.3,y+.06),(R,y+.06)], PIERRE2, n, c, 0, c, a0=a0, a1=a1)
            if f != 1:
                for k in range(6):
                    ta, tb = a0+(a1-a0)*k/6, a0+(a1-a0)*(k+1)/6; t = (ta+tb)/2; q = (R+.85)*math.cos((tb-ta)/2)
                    m.fer(c+math.sin(t)*q, y+.06, c+math.cos(t)*q, 2*(R+.85)*math.sin((tb-ta)/2), .95, ry=t)
        y += h
    m.tour([(R,H-.2),(R+.2,H),(R+.75,H+.35),(R+.8,H+.55),(R-.1,H+.6)], PIERRE2, n, c, 0, c)
    dome = [(R-.1,H+.6),(R-.15,H+2.2),(R-.55,H+3.8),(R-1.3,H+5.2),(R-2.3,H+6.2),(.9,H+6.7),(.8,H+6.9),(.8,H+8.1),(1.0,H+8.2),(.5,H+9.),(.08,H+9.5),(.05,H+11.5),(0,H+11.6)]
    m.tour(dome, ZINC, 10 if lod else 24, c, 0, c)
    if not lod:
        for k in range(12):
            t = k*math.pi/6; m.tube([(c+math.sin(t)*r, h, c+math.cos(t)*r) for r, h in dome[:6]], .07, ZINC2, 4, bouts=False)
        m.tour([(.82,H+7.1),(.84,H+7.12),(.84,H+7.95),(.82,H+7.97)], CHAUD, 12, c, 0, c)
        for k in range(4):
            t = -.0+k*math.pi/6*1; m.add(lucarne2().tr(c+math.sin(t)*(R-.55), H+.9, c+math.cos(t)*(R-.55), ry=t))
    return m
def lucarne2():
    m = M(); lucarne(m, 0, 0, .55, .95, 1.7, 44, 1.2); return m
def club(lod, seed=3):
    """cabaret : marquise à ampoules, façade sombre, enseigne en hauteur"""
    rnd = random.Random(seed); m = M(); W, D, H = 16., 14, 13.; P = mat('#3b2a40', .8); P2 = mat('#523a55', .7)
    m.box(0, -1, -D/2, W, H+1, D, P, bas=False)
    for k in (-1, 1): m.vitre(k*4.6, .3, .04, 5.2, 3.1, 11+k, 1); m.box(k*7.6, 0, .1, .8, H, .5, P2, 0 if lod else .08)
    m.vitre(0, .2, .04, 3.2, 3.2, 31, 1)
    m.box(0, 3.7, 1.3, 15, .9, 2.6, mat('#7a1230', .4), 0 if lod else .1)
    for i in range(5): m.vitre(-5.6+i*2.8, 9.3, .03, 1.4, 2.0, 40+i)
    m.box(0, H, .1, W+.3, .5, .7, P2, 0 if lod else .1)
    m.box(0, H+.5, -D/2, W-1, .8, D-1, ZINC2)
    if not lod:
        for i in range(30):   # ampoules
            m.box(-7.25+i*.5, 3.62, 2.63, .13, .13, .09, mat('#ffd89a', .4, 0, 7), bas=True); m.box(-7.25+i*.5, 4.52, 2.63, .13, .13, .09, mat('#ffd89a', .4, 0, 7))
        for j in range(4):
            for i in range(14): m.box(-6.5+i, 3.66, .4+j*.6, .14, .05, .14, mat('#ffcf8a', .4, 0, 6))
        for s in (-1, 1):
            m.box(s*7.45, 5, .42, .1, 7.6, .1, mat('#ffffff', .4, 0, 0, NEON)); m.box(s*7.8, 5, .42, .1, 7.6, .1, mat('#ff3d6e', .4, 0, 4))
        for i in range(5): m.box(-5.6+i*2.8, 9.12, .1, 1.7, .16, .3, P2); m.fer(-5.6+i*2.8, 9.28, .2, 1.5, .7)
        for i in range(3): m.box(-5+i*4.6, H+1.2, -3-i, 1.6, 1.3, 1.6, ZINC, .06); m.tour([(.5,0),(.5,.12),(.0,.12)], NOIR, 10, -5+i*4.6, H+2.5, -3-i)
    return m
def verre(lod):
    """tour de bureaux 24×24×74"""
    m = M(); W = 24.; et = 20; h = 3.7; A = mat('#232b38', .35, .6); B = mat('#39465a', .35, .6)
    m.box(0, -1, 0, W-.6, et*h+1, W-.6, A, bas=False)
    for q in range(4):
        t = q*math.pi/2; f = M()
        for e in range(et):
            if e % 10 == 9: f.box(0, e*h+.4, W/2, W-2, h-.8, .3, B); continue
            nb = 4
            for i in range(nb): f.vitre(-W/2+W/nb*(i+.5), e*h+.35, W/2-.1, W/nb-.12, h-.45, q*50+e*4+i, 1 if e == 0 else 2)
            if not lod: f.box(0, e*h-.05, W/2+.0, W, .3, .35, B)
        if not lod:
            for i in range(9): f.box(-W/2+W/8*i, 0, W/2+.05, .16, et*h, .4, B)
        for s in (-1,): f.box(s*(W/2+.05), 3.6, W/2+.05, .22, et*h-3, .22, mat('#ffffff', .4, 0, 0, NEON))
        m.add(f.tr(ry=t))
    m.box(0, et*h, 0, W+.4, 1.1, W+.4, B, .1); m.box(2, et*h+1, 1, 10, 4.5, 8, A, .1); m.tube([(2,et*h+5,1),(2,et*h+20,1)], [.3,.05], B, 5)
    m.box(2, et*h+20, 1, .4, .4, .4, mat('#ff2a2a', .5, 0, 8))
    return m
def ronde(lod):
    """tour ronde à anneaux lumineux, 100 m"""
    m = M(); R = 11.5; A = mat('#262f3f', .3, .6); n = 14 if lod else 28; et = 27; h = 3.6
    m.tour([(R-.75,-1),(R-.75,et*h),(R-2,et*h+.1),(R-2,et*h+4),(R-5,et*h+4.1),(R-5,et*h+7),(0,et*h+7.2)], A, n)
    ns = 14
    for e in range(et):
        if e in (8, 17, 26): m.tour([(R+.1,e*h+.9),(R+.25,e*h+1.),(R+.25,e*h+1.35),(R+.1,e*h+1.45)], mat('#ffffff', .4, 0, 0, NEON), n); continue
        for i in range(ns):
            t = 2*math.pi*i/ns; q = R*math.cos(math.pi/ns)+.08; m.vitre(math.sin(t)*q, e*h+.4, math.cos(t)*q, 2*R*math.sin(math.pi/ns)-.15, h-.6, e*9+i, 1 if e == 0 else 2, t)
        if not lod: m.tour([(R-.1,e*h-.1),(R+.35,e*h-.05),(R+.35,e*h+.22),(R-.1,e*h+.28)], A, n)
    for a, y in ((R-1.9, et*h+3.4), (R-4.9, et*h+6.4)): m.tour([(a,y),(a+.2,y+.1),(a+.2,y+.45),(a,y+.5)], mat('#ffffff', .4, 0, 0, NEON), n)
    m.tube([(0,et*h+7,0),(0,et*h+30,0)], [.45,.06], A, 6); m.box(0, et*h+30, 0, .5, .5, .5, mat('#ff2a2a', .5, 0, 8))
    return m
def gradin(lod):
    """immeuble à redents avec jardins suspendus, 28×22×46"""
    m = M(); B = mat('#4d5768', .6); C = mat('#2c3543', .4, .4); y = 0
    for k, (w, d, et) in enumerate(((28,22,5),(23,18,4),(17,14,4))):
        H = et*3.5; m.box(0, y-(1 if k == 0 else 0), 0, w-.4, H+(1 if k == 0 else 0), d-.4, C, bas=False)
        for q, (lw, ld) in enumerate(((w,d),(d,w),(w,d),(d,w))):
            f = M(); nb = max(2, int(lw/5))
            for e in range(et):
                for i in range(nb): f.vitre(-lw/2+lw/nb*(i+.5), y+e*3.5+.45, ld/2-.14, lw/nb-.35, 2.6, q*31+e*7+i+k*50, 1 if (e == 0 and k == 0) else 2 if i % 2 else 0)
                f.box(0, y+e*3.5-.05, ld/2-.05, lw, .42, .5, B, 0 if lod else .05)
            f.box(0, y+H, ld/2-.1, lw, .9, .35, B, 0 if lod else .06)
            f.box(0, y+H+.92, ld/2-.02, lw-.3, .09, .09, mat('#ffffff', .4, 0, 0, NEON))
            if not lod:
                r = random.Random(k*9+q)
                for i in range(int(lw/1.3)): touffe(f, -lw/2+.8+i*1.3, y+H+.8, ld/2-.6, .55+r.random()*.45, r, 7, '#2f7a58' if r.random() < .7 else '#3f9a78')
            m.add(f.tr(ry=q*math.pi/2))
        m.box(0, y+H-.1, 0, w-.5, .15, d-.5, B); y += H
    m.box(0, y, 0, 8, 3, 6, C, .1)
    return m
def touffe(m, x, y, z, r, rnd, n, c):
    mt = mat(c, .7, 0, 0, FEUILLE)
    for i in range(n):
        a, b = rnd.random()*6.283, math.acos(rnd.uniform(-.3, 1)); d = np.array([math.sin(b)*math.cos(a), math.cos(b), math.sin(b)*math.sin(a)])
        p = np.array([x,y,z])+d*r*rnd.uniform(.5,1); u = np.cross(d, [rnd.uniform(-1,1),rnd.uniform(-1,1),rnd.uniform(-1,1)]); u /= np.linalg.norm(u)+1e-6; v = np.cross(d,u); s = r*.55
        m.face([p-u*s, p-v*s*.6, p+u*s, p+v*s*.6], mt, [(0,.5),(.5,0),(1,.5),(.5,1)])
def magasin(lod):
    """grand magasin 32 m, coupole de verre"""
    m = M(); W, D = 32., 20.; et = (5.2, 4.6, 4.4, 4.2); y = 0; n = 0; P = PIERRE2
    m.box(0, -1, -D/2, W-.4, sum(et)+1, D-.4, PIERRE3, bas=False)
    for q, (w, z) in enumerate(((W,0),(D,W/2),(W,D),(D,W/2))):
        f = M(); nb = int(w/5); bw = w/nb; y = 0
        for e, h in enumerate(et):
            for i in range(nb):
                x = -w/2+(i+.5)*bw; f.vitre(x, y+.6, z-.05 if q != 0 else -.05, bw-.9, h-1.2, q*20+n, 1 if e < 2 else 0); n += 1
                if not lod and e:
                    f.box(x, y+.35, z+.1, bw-.7, .25, .5, CUIV, .05)
                    for s in (-.25,.25): f.box(x+s*bw*.62, y+.6, z+.02, .08, h-1.2, .1, CUIV)
            f.box(0, y+h-.35, z+.1, w, .4, .55, P, 0 if lod else .06); y += h
        for i in range(nb+1): f.box(-w/2+i*bw, 0, z+.05, .8, y, .5, P, 0 if lod else .08)
        f.box(0, y, z+.2, w+.6, .7, 1.1, P, 0 if lod else .12)
        t = q*math.pi/2; g = f.tr(ry=t); m.add(g.tr(0,0,-D/2 if q in (1,3) else (0 if q == 0 else 0)) if q != 2 else f.tr(0,0,0,ry=math.pi).tr(0,0,0))
    m.box(0, y+.6, -D/2, W-3, 2.2, D-3, ZINC, .1)
    V = mat('#ffcf8a', .3, 0, 1.2); R = 6.5; Y = y+2.8; pr = [(R*math.cos(a)*1., Y+R*.95*math.sin(a)) for a in [i*math.pi/2/7 for i in range(8)]]
    m.tour([(R+.5,Y-.2),(R+.5,Y+.4),(R,Y+.4)], CUIV, 24, 0, 0, -D/2); m.tour(pr, V, 12 if lod else 24, 0, .3, -D/2)
    if not lod:
        for k in range(24):
            t = k*math.pi/12; m.tube([(math.sin(t)*(r+.05), h+.32, -D/2+math.cos(t)*(r+.05)) for r, h in pr], .09, CUIV, 4, bouts=False)
        for r, h in pr[1:6]: m.tour([(r+.02,h+.2),(r+.16,h+.26),(r+.1,h+.42)], CUIV, 24, 0, 0, -D/2)
    m.tour([(1.2,Y+R*.95+.2),(1.2,Y+R*.95+1.6),(.8,Y+R*.95+2.2),(.06,Y+R*.95+2.6),(.04,Y+R*.95+7),(0,Y+R*.95+7)], CUIV, 10, 0, 0, -D/2)
    return m
MODULES = dict(h16=lambda l: haussmann(16, 6, l, 1), h12=lambda l: haussmann(12, 4, l, 5, bow=True), h8=lambda l: haussmann(8, 3, l, 9, etages=(3.9,2.8,2.8,2.7,2.6), balc=(), volets=True),
               coin=coin, club=club, verre=verre, ronde=ronde, gradin=gradin, magasin=magasin)
if __name__ == '__main__':
    exporter('ville', cuire_tout({k+str(l): (lambda f=f, l=l: f(l), dict(dist=3. if k not in ('verre','ronde','gradin') else 4., rays=32 if l == 0 else 16, sol=-.02))
                                  for k, f in MODULES.items() for l in (0, 1)}), '../modeles')
