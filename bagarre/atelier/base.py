"""Pièces communes (vêtements, visages) et animations de base des personnages."""
from kit import *
REG = {}
def perso(f): REG[f.__name__] = f; return f
S2 = (('L',1),('R',-1))

def torso(c, prof, col, seg=20, pw=2.3, **k):
    """prof: [(z,rx,ry[,cx,cy])] ; poids doux bassin -> buste"""
    a = c.P('hips')[2]; b = c.P('chest')[2]+.1
    def w(p):
        f = min(1, max(0, (p[2]-a+.02)/(b-a))); f = f*f*(3-2*f); return [('hips',1-f),('chest',f)]
    return c.add(loft(prof, seg, 3, pw), col, w, **k)
def skirt(c, prof, col, seg=22, amt=.75, pw=2.1, **k):
    """jupe / manteau : suit doucement les deux jambes"""
    top = c.P('hips')[2]; z0 = min(p[0] for p in prof); hw = c.d['hipw']
    def w(p):
        f = min(1, max(0, (top-p[2])/(top-z0+1e-6)))**1.2*amt; 
        if p[2] > top: return [('hips',1)]
        s = min(1, max(0, .5+p[0]/(hw*2.4))); return [('legL' if s > .5 else 'legR', f*abs(s-.5)*2), ('hips', 1-f*abs(s-.5)*2)]
    return c.add(loft(prof, seg, 4, pw), col, w, **k)
def buttons(c, g, zs, col, x=0, r=.018, bone='chest', **k):
    b = c.bvh(g)
    for z in zs:
        h = b.ray_cast(Vector((x,-5,z)), Vector((0,1,0)))
        if h[0]: c.add(cyl(r, .014, .005, 10).rot('x',90).at(h[0].x, h[0].y-.004, z), col, bone, .35, **k)
def belt(c, z, rx, ry, col, buckle='#e8b93a', h=.07, bone='hips', pw=2.3):
    c.add(loft([(z-h/2,rx,ry),(z-h/4,rx+.012,ry+.012),(z+h/4,rx+.012,ry+.012),(z+h/2,rx,ry)], 20, 1, pw), col, bone, .5)
    if buckle: c.add(box(.1,.03,h*1.15,.012).at(0,-ry-.014,z), buckle, bone, .25, 1); c.add(box(.06,.03,h*.6,.008).at(0,-ry-.02,z), col, bone, .6)
def brows(c, x, y, z, col, w=.09, t=.022, tilt=12, arch=.02, bone='head'):
    for _, s in S2:
        a = rad(tilt); P = [(s*(x-w*cos(a)*.9), y-.012, z-w*sin(a)), (s*x, y-.028, z+arch), (s*(x+w*cos(a)*.9), y+.02, z+w*sin(a)*.6)]
        c.add(tube(P, [t*.75, t*1.15, t*.5], 7, 6), col, bone, .9)
def nose(c, y, z, r, col, l=1., bone='head'):
    c.add(sph(r, r*l, r*.92, 12, 8).at(0, y, z), col, bone, .55)
    for _, s in S2: c.add(sph(r*.5, r*.6, r*.48, 8, 6).at(s*r*.72, y+r*.35, z-r*.22), col, bone, .6)
def smile(c, x, z, w, h, teeth=True, bone='head', open_=1., tilt=0):
    """bouche ouverte plaquée sur le visage"""
    top = [(w*t, h*.18*(abs(t)**2)*2+tilt*t) for t in np.linspace(-1,1,9)]; bot = [(w*t, -h*open_*(1-abs(t)**2.2)+h*.36*abs(t)**2+tilt*t) for t in np.linspace(1,-1,9)[1:-1]]
    c.decal(c.skin, (top+bot)[::-1], x, z, '#4a1216', bone, .004)
    if teeth: c.decal(c.skin, ([(a*.86, b-h*.06) for a, b in top]+[(a*.84, b-h*.36) for a, b in top[::-1]])[::-1], x, z, '#fffaf0', bone, .011, 1, rough=.25)
    c.decal(c.skin, [(w*.45*sin(a), -h*open_*.72+h*.22*cos(a)) for a in np.linspace(0,2*pi,10)[:-1]], x, z, '#d9565c', bone, .011, 2)
def lipline(c, x, z, w, bend, col='#7a3028', t=.011, bone='head'):
    b = c.bvh(c.skin); P = []
    for u in np.linspace(-1,1,7): h = b.ray_cast(Vector((x+w*u,-5,z+bend*u*u)), Vector((0,1,0))); P.append(h[0][:])
    c.add(tube(P, [t*.5,t,t,t*.5], 6), col, bone, .8)
def mustache(c, y, z, col, w=.15, t=.04, curl=.05, bone='head', droop=.03):
    for _, s in S2:
        P = [(s*.008,y,z), (s*w*.5,y-.012,z-droop), (s*w*.95,y+.03,z-droop*.4), (s*w*1.12,y+.05,z+curl)]
        c.add(tube(P, [t*.85,t,t*.6,t*.16], 8, 9), col, bone, .85)
        for k in (.35,.62): c.add(tube([(s*.02,y-t*.86,z-.004),(s*w*.5,y-.012-t*k*1.2,z-droop-t*(k-.55)*1.4),(s*w*.9,y+.03-t*.45,z-droop*.4)], [t*.08,t*.16,t*.05], 5, 6), mix(col,'#ffffff',.18), bone, .9)
def cheeks(c, x, z, r, col='#ff6b5a', bone='head'):
    for _, s in S2: c.decal(c.skin, circ(r,12,r*.75), s*x, z, mix(c.meta.get('skin','#f0b893'), col, .38), bone, .003, 2)
def blob(c, pts, r, col, bone, **k):
    for p in pts: c.add(sph(r*(p[3] if len(p) > 3 else 1), seg=9, ring=6).at(p[0],p[1],p[2]), col, bone, .9, **k)
def pants(c, col, r=(.115,.1,.085,.085), hiprx=.2, hipry=.155, cuffs=None, seg=10, top=.09, **k):
    h = c.d['hip']
    c.add(loft([(h-.12,hiprx*.72,hipry*.8),(h-.06,hiprx*.98,hipry),(h+.02,hiprx*1.02,hipry*1.02),(h+top,hiprx*.95,hipry*.95)], 18, 3, 2.3), col, 'hips', **k)
    for S, s in S2:
        c.limb(S, 'leg', r, col, seg=seg, t1=.98, **k)
        if cuffs: p = c.P('foot'+S); c.add(torus(r[-1]*1.0, .022, 14, 6).sc(1,1,1.3).at(p[0],p[1],p[2]+.05), cuffs, 'shin'+S)
def sleeves(c, col, r=(.088,.08,.072,.068), t1=.93, **k):
    for S, s in S2: c.limb(S, 'arm', r, col, t1=t1, **k); c.add(sph(r[0]*1.12, seg=12, ring=8).at(c.P('arm'+S)), col, 'arm'+S, **k)

# ------------------------------------------------------------------ animations de base
def anims(c, base, walk=.8, stride=.5, lean=6, swing=(.11,.11), lift=.13, bob=.03, run=False, idle_f=None, dead='back', win=None, wide=1., idledur=2.4, armz=.03, sway=1.):
    d = c.d; hw = d['hipw']; feet0 = {'fL':(hw*1.15*wide,-.03,0,0,14),'fR':(-hw*1.15*wide,.05,0,0,-14)}
    base = {**feet0, **base}; c.pose0 = base; g = lambda k, dv: base.get(k, dv)
    hL, hR = g('hL',(.38,-.08,-.36)), g('hR',(-.38,-.08,-.36)); ch, hd = g('chest',(0,0,0)), g('head',(0,0,0)); hz = g('hipsp',(0,0,-.015)); hr = g('hips',(0,0,0))
    ad = lambda a, b: tuple(x+y for x, y in zip(a, b))
    def blinkf(u, at=(.22,.78)):
        return max([max(0, 1-abs(u-a)/.035) for a in at])**.6
    def idle(u):
        s, k = sin(2*pi*u), cos(2*pi*u); p = {**base, 'hipsp':ad(hz,(.012*sway*s,0,-.010*(1-k))), 'hips':ad(hr,(0,1.2*s,0)), 'chest':ad(ch,(1.8*k,-1.2*s,1.5*s)), 'head':ad(hd,(-1.5*cos(2*pi*u-.7),1.5*s,5*sin(2*pi*u-.4))),
             'hL':ad(hL,(0,0,.012*cos(2*pi*u-.6))), 'hR':ad(hR,(0,0,.012*cos(2*pi*u-.9))), 'blink':blinkf(u)}
        return {**p, **(idle_f(u, p) if idle_f else {})}
    c.bake('idle', idledur, idle, True)
    st = .46 if run else .56
    def foot(u):
        u %= 1
        if u < st:
            f = u/st; return -stride/2+stride*f, 0, (-14*max(0,1-f*5)+ (38*max(0,(f-.72)/.28)**1.5))
        f = (u-st)/(1-st); e = f*f*(3-2*f); return stride/2-stride*e, lift*sin(pi*f)**1.0*(1.15-.3*f), 38+(-14-38)*e
    def walkf(u):
        p = dict(base)
        for S, sg, o in (('L',1,0),('R',-1,.5)):
            y, z, a = foot(u+o); p['f'+S] = (sg*hw*.9, y, z+max(0,sin(rad(a)))*.15, a, sg*5)
        a = 2*pi*(u-st*.12); p['hipsp'] = ad(hz,(.02*sin(2*pi*u)*sway, 0, -.02-bob*cos(4*pi*(u-.06)))); p['hips'] = ad(hr,(lean*.4, -3*sin(2*pi*u)*sway, -9*cos(a))); p['chest'] = ad(ch,(lean*.6+1.5*cos(4*pi*u),3*sin(2*pi*u)*sway,15*cos(a)))
        p['head'] = ad(hd,(-lean*.6-2*cos(4*pi*u-.6),0,-6*cos(a))); sl, sr = swing
        p['hL'] = ad(hL,(0, sl*cos(a), armz*abs(cos(a)))); p['hR'] = ad(hR,(0,-sr*cos(a), armz*abs(cos(a)))); p['blink'] = blinkf(u,(.5,)) if walk > .9 else 0
        return p
    c.bake('walk', walk, walkf, True, stride=stride/(st*walk)*(1.0))
    c.walkf, c.idlef = walkf, idle
    # mort : perte d'équilibre, chute, petit rebond
    sg = 1 if dead == 'back' else -1; H = d['hip']
    c.bake('dead', .95, blend(base, keys({'rootp':[(0,(0,0,0)),(.25,(0,.02,.04)),(.62,(0,.12*sg,.0)),(.75,(0,.14*sg,.05)),(.88,(0,.15*sg,0)),(1,(0,.15*sg,0))], 'root':[(0,(0,0,0)),(.18,(6*sg,0,0)),(.62,(-84*sg,0,5)),(.75,(-78*sg,0,5)),(.88,(-86*sg,0,5)),(1,(-86*sg,0,5))],
        'hipsp':[(0,hz),(.2,(0,0,-.08)),(.6,(0,.03,-H*.18)),(1,(0,.03,-H*.2))], 'chest':[(0,ch),(.25,(-14*sg,0,8)),(.7,(8*sg,0,0)),(1,(0,0,0))], 'head':[(0,hd),(.25,(-18*sg,0,-10)),(.66,(20*sg,0,0)),(1,(-4,12,10))], 'blink':[(0,0),(.4,.2),(.6,1),(1,1)],
        'hL':[(0,hL),(.3,(.52,-.12,.18)),(.7,(.56,-.06,.10)),(1,(.55,.0,-.06))], 'hR':[(0,hR),(.3,(-.52,-.12,.18)),(.7,(-.56,-.06,.10)),(1,(-.55,.0,-.06))], 'fL':[(0,base['fL']),(.3,(hw*1.6,-.12,.12,-10,12)),(.7,(hw*1.7,-.05,.10,-10,20)),(1,(hw*1.7,0,.0,-10,25))], 'fR':[(0,base['fR']),(.35,(-hw*1.6,-.05,.05,-10,-12)),(1,(-hw*1.7,0,.0,-10,-25))]})) if 'two' not in base else blend({k:v for k,v in base.items() if k != 'two'}, keys({'rootp':[(0,(0,0,0)),(.62,(0,.12*sg,0)),(.75,(0,.14*sg,.05)),(1,(0,.15*sg,0))], 'root':[(0,(0,0,0)),(.18,(6*sg,0,0)),(.62,(-84*sg,0,5)),(.75,(-78*sg,0,5)),(1,(-86*sg,0,5))],'blink':[(0,0),(.6,1),(1,1)],
        'hL':[(0,hL),(.3,(.5,-.12,.15)),(1,(.55,0,-.05))],'hR':[(0,hR),(.3,(-.5,-.12,.15)),(1,(-.55,0,-.05))],'hipsp':[(0,hz),(.6,(0,.03,-H*.18)),(1,(0,.03,-H*.2))]})))
    # victoire : saut de joie
    def joy(u):
        a = 4*pi*u; j = max(0, sin(a)); w = {**base}; w.pop('two', None); up = .5+.5*sin(a-.5)
        w.update({'rootp':(0,0,.16*j), 'hipsp':ad(hz,(0,0,-.07*max(0,-sin(a)))), 'chest':(-6*j,0,10*sin(2*pi*u)), 'head':(-12*j,8*sin(2*pi*u),0), 'hL':(.42,-.10,.05+.27*up), 'hR':(-.42,-.10,.05+.27*up), 'fL':(hw*1.3,-.03,0,24*j,14), 'fR':(-hw*1.3,.03,0,24*j,-14), 'blink':.55*j}); return w
    c.bake('win', 1.3, win or joy, True)
def attack(c, dur, hit, tr, base=None, name='attack', drop=()):
    b = {k:v for k,v in c.pose0.items() if k not in drop}; b.update(base or {})
    for k in tr:
        if k in b:
            if tr[k][0][0] > 0: tr[k] = [(0, b[k])]+tr[k]
            if tr[k][-1][0] < 1: tr[k] = tr[k]+[(1, b[k])]
        else:
            z = np.zeros_like(np.atleast_1d(tr[k][0][1]), float)
            if tr[k][0][0] > 0: tr[k] = [(0, z)]+tr[k]
            if tr[k][-1][0] < 1: tr[k] = tr[k]+[(1, z)]
    c.bake(name, dur, blend(b, keys(tr)), False, hit=hit)
