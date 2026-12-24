"""Pièces communes (vêtements, visages) et animations de base des personnages."""
from kit import *
import kit
REG = {}
def perso(f):
    """deux passages : le premier relève la place des yeux et du nez, le second sculpte et anime"""
    def deux():
        n = f.__name__; kit.NOTES[n] = None; c = f(); kit.NOTES[c.name] = c.notes; c = f(); return c
    REG[f.__name__] = deux; return f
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
def _rep(c, bone): return c.rep if c.rep and c.rep['bone'] == bone else None
def brows(c, x, y, z, col, w=.09, t=.022, tilt=12, arch=.02, bone='head'):
    r = _rep(c, bone)
    if not r:
        for _, s in S2:
            a = rad(tilt); P = [(s*(x-w*cos(a)*.9), y-.012, z-w*sin(a)), (s*x, y-.028, z+arch), (s*(x+w*cos(a)*.9), y+.02, z+w*sin(a)*.6)]
            c.add(tube(P, [t*.55, t*1.0, t*.16], 6, 6, flat=.7), col, bone, .95)
        return
    # sourcil au pinceau : une touche épaisse côté nez, effilée vers la tempe, et quelques poils qui dépassent
    rng = np.random.default_rng(len(c.name)*7+len(c.parts)); h = r['h']; tl = tilt*.75; t = min(max(t, .014), .034)*r['w']/.25*.92; z0 = r['ez']+h*(.255+.06*r['t']['b'])
    for _, s in S2:
        dz = s*r['ass']+(.022 if r['t']['bouche'] == 'ruse' and s > 0 else 0); x0, x1 = r['w']*.15, r['w']*.74; k = sin(rad(tl))*(x1-x0)
        f = lambda u, o=0: (s*(x0+(x1-x0)*u), z0+dz-k*.62+k*1.0*min(1, u*1.35)+arch*1.2*sin(pi*min(1, u*1.1))-max(0, u-.7)*.10*(1 if tl > -4 else 1.6)+o)
        c.trace([f(0), f(.35), f(.7), f(1)], [t*.62, t*1.05, t*.72, t*.10], col, bone, off=t*.18, n=8, seg=6)
        for i in range(3): u = .02+.15*i+rng.uniform(0, .06); c.trace([f(u, -t*.5), f(u+.12, t*(1.0+rng.uniform(0, .5)))], [t*.26, t*.05], col, bone, off=t*.35, n=4, seg=4)
def nose(c, y, z, r, col, l=1., bone='head'):
    if c.notes: c.notes[-1].setdefault('nez', (y, z, r, l))
    p = _rep(c, bone)
    if not p:   # sans visage sculpté : un petit nez en coin, de la couleur de la peau
        c.add(tube([(0, y+r*1.5, z+r*2.0), (0, y+r*.7, z+r*.9), (0, y+r*.1, z)], [r*.35, r*.5, r*.72], 9, 6), c.meta.get('skin', col), bone, .8)
        for _, s in S2: c.add(sph(r*.4, r*.6, r*.38, 8, 6).at(s*r*.6, y+r*.65, z-r*.12), c.meta.get('skin', col), bone, .8)
        return
    e = mix(c.meta.get('skin', '#e8b090'), '#3c1216', .62); s = 1 if len(c.name) % 2 else -1; n, zt, dv = p['nr'], p['zt'], p['dv']
    c.trace([(dv-n*1.1, zt-n*.30), (dv-n*.55, zt-n*.72), (dv, zt-n*.62), (dv+n*.55, zt-n*.72), (dv+n*1.1, zt-n*.30)], [.0015, .005, .003, .005, .0015], e, bone, n=11)
    c.trace([(dv*.4+s*n*.40, p['ez']+.02*p['h']), (dv*.7+s*n*.52, (p['ez']+zt)/2), (dv+s*n*.95, zt+n*.45)], [.001, .0042, .0012], e, bone, n=9)
def _bouche(c, x, col, bone):
    r = _rep(c, bone)
    if not r or r.get('b'): return
    r['b'] = 1; w, z, b, ti = r['bw'], r['bz'], r['bc'], r['bt']; e = mix(c.meta.get('skin', '#e8b090'), '#2e0c12', .80); u = [-1, -.55, -.12, .12, .55, 1]
    c.trace([(x+w*a, z+b*abs(a)**1.7+ti*a-(.004 if abs(a) < .2 else 0)) for a in u], [.0025, .0065, .0055, .0055, .0065, .0025], e, bone, n=13)
    for _, s in S2: c.trace([(x+s*w*1.02, z+b+ti*s+.008), (x+s*w*1.10, z+b+ti*s-.004), (x+s*w*1.04, z+b+ti*s-.016)], [.001, .0035, .001], e, bone, n=5)
    c.trace([(x-w*.42, z-.030*r['h']/.25), (x, z-.038*r['h']/.25), (x+w*.42, z-.030*r['h']/.25)], [.001, .0045, .001], mix(e, c.meta.get('skin', '#e8b090'), .45), bone, n=6)
def smile(c, x, z, w, h, teeth=True, bone='head', open_=1., tilt=0):
    if _rep(c, bone) or (c.rep is None and c.notes): return _bouche(c, x*.4, None, bone)
    b = c.bvh(c.skin)   # gueules des bêtes : un simple trait
    c.trace([(x+w*t, z-h*.45+h*.9*abs(t)**1.8+tilt*t) for t in (-1, -.5, 0, .5, 1)], [w*.02, w*.09, w*.07, w*.09, w*.02], '#2a1014', bone, n=9)
def lipline(c, x, z, w, bend, col='#7a3028', t=.011, bone='head'):
    if _rep(c, bone) or (c.rep is None and c.notes): return _bouche(c, x*.4, col, bone)
    b = c.bvh(c.skin); P = []
    for u in np.linspace(-1,1,7): h = b.ray_cast(Vector((x+w*u,-5,z+bend*u*u)), Vector((0,1,0))); P.append(h[0][:])
    c.add(tube(P, [t*.5,t,t,t*.5], 6), col, bone, .8)
def mustache(c, y, z, col, w=.15, t=.04, curl=.05, bone='head', droop=.03):
    r = _rep(c, bone)
    if r:   # mèches au pinceau, du nez vers les pointes
        z = r['zt']-r['nr']*.95; b = c.bvh(c.skin); hh = b.ray_cast(Vector((r['dv'], -5, z)), Vector((0, 1, 0))); y = (hh[0].y if hh[0] else y)-t*.10; w = w*.86; t = t*.80
    for _, s in S2:
        for i, (a, e) in enumerate(((0, 1.), (.55, .86), (-.55, .92), (1.05, .62), (-1.0, .66))):
            zz = z+t*.42*a; P = [(s*.006+(r['dv'] if r else 0), y-t*.25*(1-abs(a)*.5), zz), (s*w*.45*e, y-t*.42*(1-abs(a)*.4)+.006, zz-droop*(1-.25*a)), (s*w*.92*e, y+.045*e, zz-droop*.35+curl*.25*(1+.4*a)), (s*w*1.12*e, y+.075*e, zz+curl*(.95+.35*a))]
            c.add(tube(P, [t*.42, t*.50, t*.30, t*.05], 6, 8), col if i % 2 == 0 else mix(col, '#ffffff' if lin(col).max() < .5 else '#000000', .10), bone, .9)
def cheeks(c, x, z, r, col='#ff6b5a', bone='head'): return   # le rose est peint dans la peau
def blob(c, pts, r, col, bone, **k):
    for p in pts: c.add(sph(r*(p[3] if len(p) > 3 else 1), seg=9, ring=6).at(p[0],p[1],p[2]), col, bone, .9, **k)
def pants(c, col, r=(.115,.1,.085,.085), hiprx=.2, hipry=.155, cuffs=None, seg=10, top=.09, **k):
    h = c.d['hip']
    c.add(loft([(h-.12,hiprx*.72,hipry*.8),(h-.06,hiprx*.98,hipry),(h+.02,hiprx*1.02,hipry*1.02),(h+top,hiprx*.95,hipry*.95)], 18, 3, 2.3), col, 'hips', **k)
    for S, s in S2:
        c.limb(S, 'leg', r, col, seg=seg, t1=.98, **k)
        if cuffs: p = c.P('foot'+S); c.add(torus(r[-1]*1.0, .022, 14, 6).sc(1,1,1.3).at(p[0],p[1],p[2]+.05), cuffs, 'shin'+S)
def epaule(c, S, R, col, *a, **k):
    """épaule d'une seule pièce avec le buste : part de sous le col, tourne sur l'épaule et descend dans la manche"""
    p = c.P('arm'+S); sg = 1 if p[0] > 0 else -1; d = nrm(c.P('fore'+S)-p); i = np.array([-sg, 0, .42]); i = i/np.linalg.norm(i)
    P = [p+i*R*1.75, p+i*R*1.05+np.array([0,0,R*.06]), p+i*R*.35+np.array([0,0,R*.05]), p+d*R*.45, p+d*R*1.35]
    def w(q):
        f = min(1, max(0, .5+((q-p)@i)/(R*1.5))); f = f*f*(3-2*f); return [('arm'+S, 1-f), ('chest', f)]
    return c.add(tube(P, [R*.42, R*.74, R*.93, R*.97, R*.86], 14, 11), col, w, *a, **k)
def sleeves(c, col, r=(.088,.08,.072,.068), t1=.93, **k):
    for S, s in S2: c.limb(S, 'arm', r, col, t1=t1, **k); epaule(c, S, r[0]*1.12, col, **k)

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
        if 'sw' in base: p['sw'] = ad(base['sw'],(1.6*sin(2*pi*u-.6),0,1.2*s))+tuple(base['sw'][3:])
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
        if 'sw' in base: p['sw'] = ad(base['sw'],(4*cos(a-.5)+2*cos(2*a),0,3*sin(a)))+tuple(base['sw'][3:])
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
    b = {k:v for k,v in c.pose0.items() if k not in drop}; b.update(base or {}); [b.setdefault(k,((1 if k == 'eL' else -1)*.55,.8,-.35)) for k in ('eL','eR') if k in tr]
    for k in tr:
        if k in b:
            if tr[k][0][0] > 0: tr[k] = [(0, b[k])]+tr[k]
            if tr[k][-1][0] < 1: tr[k] = tr[k]+[(1, b[k])]
        else:
            z = np.zeros_like(np.atleast_1d(tr[k][0][1]), float)
            if tr[k][0][0] > 0: tr[k] = [(0, z)]+tr[k]
            if tr[k][-1][0] < 1: tr[k] = tr[k]+[(1, z)]
    A = {k: arc(tr.pop(k), (1 if k == 'hL' else -1)*c.d['shw0' if c.k else 'shw']) for k in ('hL','hR') if k in tr and 'hip' in c.d and not b.get('w_'+k)}
    for S in 'LR':
        if 'hip' in c.d and 'e'+S not in tr: tr['coude'+S] = [(0,0.),(.18,1.),(max(.6,hit+.12),1.),(1,0.)]
    f = keys(tr); c.bake(name, dur, blend(b, lambda u: {**f(u), **{k: a(u) for k, a in A.items()}}), False, hit=hit, fps=60 if 'hip' in c.d else 30)
def gestes(c, tr, hit):
    """comme keys(), avec les mains qui tournent autour de l'épaule et les coudes qui suivent"""
    A = {k: arc(tr.pop(k), (1 if k == 'hL' else -1)*c.d['shw0' if c.k else 'shw']) for k in ('hL','hR') if k in tr}; tr.update({'coude'+S: [(0,0.),(.18,1.),(max(.6,hit+.12),1.),(1,0.)] for S in 'LR'}); f = keys(tr); return lambda u: {**f(u), **{k: a(u) for k, a in A.items()}}
def cognee(c, dur, hit, k=1., two=-.36, extra=None):
    """coup de haut en bas à deux mains (hache, pelle) : l'outil monte derrière l'épaule, la main droite glisse vers le fer, puis redescend le long du manche pendant le coup"""
    h = hit; p = lambda *v: tuple(x*k for x in v); hw = c.d['hipw']; T = {'hR':[(h*.54,p(-.20,-.06,.40)),(h*.73,p(-.18,.0,.42)),(h*1.02,p(-.10,-.52,-.16)),(h*1.38,p(-.10,-.50,-.22))],'sw':[(h*.54,(126,-14,-4)),(h*.73,(142,-14,-4)),(h*1.02,(-6,-6,0)),(h*1.15,(-20,-6,0)),(h*1.38,(-18,-6,0))],'gl':[(h*.58,-.20),(h*.73,-.20),(h,.04),(h*1.38,.04)],'two':[(h*.58,two),(h*1.38,two)],
        'eR':[(h*.54,(-.9,-.35,-.25)),(h*.77,(-.9,-.40,-.20)),(h*1.04,(-.8,.35,-.5)),(h*1.38,(-.8,.35,-.5))],'eL':[(h*.54,(.9,-.35,-.35)),(h*.77,(.9,-.40,-.30)),(h*1.04,(.8,.35,-.5)),(h*1.38,(.8,.35,-.5))],
        'chest':[(h*.54,(-14,0,-12)),(h*.73,(-20,0,-14)),(h*1.04,(34,0,6)),(h*1.38,(31,0,5))],'head':[(h*.73,(12,0,10)),(h*1.04,(-18,0,-2)),(h*1.38,(-16,0,-2))],'hipsp':[(h*.73,(0,.06,.02)),(h*1.04,(0,-.10,-.14)),(h*1.38,(0,-.10,-.13))],'fL':[(h*.65,(hw*1.2,-.14,.10,-10,10)),(h*.96,(hw*1.2,-.24,0,0,10)),(h*1.5,(hw*1.2,-.24,0,0,10))]}
    T.update(extra or {}); attack(c, dur, hit, T)
def fauche(c, dur, hit, th, ti, gl, two, extra=None, z=0.):
    """balayage à plat, de l'arrière droit vers la gauche ; th = angles de l'outil (armé, plus armé, coup, suite)"""
    h = hit; T = {'hR':[(h*.56,(-.30,-.40,z-.10)),(h*.74,(-.32,-.39,z-.08)),(h*1.04,(-.06,-.56,z-.06)),(h*1.36,(.10,-.50,z-.08))],'sw':[(h*(.56,.74,1.04,1.36)[i],(a,ti,0)) for i,a in enumerate(th)],'gl':[(h*.58,gl),(h*1.42,gl)],'two':[(h*.58,two),(h*1.42,two)],
        'eR':[(h*.6,(-.6,.6,-.3)),(h*1.04,(-.8,.1,-.5)),(h*1.38,(-.7,-.1,-.6))],'eL':[(h*.6,(.6,-.3,-.7)),(h*1.04,(.9,.2,-.4)),(h*1.38,(.9,.4,-.3))],
        'chest':[(h*.72,(2,0,-40)),(h*1.04,(12,0,12)),(h*1.38,(9,0,46))],'head':[(h*.72,(0,0,32)),(h*1.04,(-6,0,-8)),(h*1.38,(-4,0,-34))],'hips':[(h*.72,(0,0,-12)),(h*1.2,(0,0,14))],'hipsp':[(h*.72,(0,.05,-.05)),(h*1.08,(0,-.06,-.10))]}
    T.update(extra or {}); attack(c, dur, hit, T)
