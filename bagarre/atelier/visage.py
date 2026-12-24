"""Visages sculptés d'un seul bloc : crâne, pommettes, mâchoire, nez, lèvres et orbites sont fondus dans la même matière.
Chaque visage a ses propres traits (table TRAITS), volontairement pas symétriques."""
import numpy as np, math, zlib
import bpy
from skimage.measure import marching_cubes

# nez : (longueur de l'arête, saillie, largeur des ailes, bosse, pointe relevée)
NEZ = {'droit':(1,.95,.95,0,0), 'aquilin':(1.12,1.25,.9,.55,-.55), 'retrousse':(.82,.85,.95,-.35,.7), 'camus':(.85,.75,1.4,0,.15), 'long':(1.35,1.3,.85,.2,-.35), 'casse':(1.05,1.05,1.2,.8,-.1), 'fin':(1.05,1.0,.68,.05,.1), 'fort':(1.1,1.2,1.35,.3,-.3), 'bec':(1.45,1.75,.8,.7,-1.0)}
# j mâchoire (largeur), m menton (avancée), p pommettes, a âge (creux, plis), l longueur du bas du visage, c joues pleines (+) ou creuses (-), b arcade, o ouverture des yeux, y taille des yeux, i inclinaison des yeux
D0 = dict(nez='droit', j=1., m=.4, p=.5, a=.2, l=1., c=0., b=.5, o=1., y=1., i=0., dx=0., bouche='pli')
TRAITS = {
 'chevalier':dict(nez='aquilin',j=1.05,m=.7,p=.5,a=.45,l=1.08,b=.9,o=.8), 'mamie':dict(nez='fin',j=.9,m=.8,p=.75,a=1.,l=.96,c=.15,b=.2,o=.75,bouche='rire'),
 'plombier':dict(nez='fort',j=1.15,m=.2,p=.4,a=.5,c=.35,b=.8,o=.7), 'boucher':dict(nez='casse',j=1.3,m=.65,p=.3,a=.45,l=1.02,c=.45,b=1.15,o=.62),
 'facteur':dict(nez='long',j=.86,m=.45,p=.8,a=.3,l=1.12,c=-.35,b=.35,o=1.,bouche='rire'), 'mime':dict(nez='fin',j=.8,m=.4,p=.85,a=.25,l=1.18,c=-.55,b=.45,o=1.05,bouche='triste'),
 'accordeon':dict(nez='fort',j=1.05,m=.35,p=.6,a=.75,c=.25,b=.6,o=.72,bouche='rire'), 'chef':dict(nez='retrousse',j=1.12,m=.25,p=.55,a=.3,c=.6,b=.45,o=.8,bouche='rire'),
 'marionnettiste':dict(nez='bec',j=.76,m=1.,p=.95,a=.8,l=1.2,c=-.75,b=.8,o=.72,i=.12,bouche='ruse'), 'magicienne':dict(nez='fin',j=.84,m=.35,p=.65,a=.05,l=1.03,b=.15,o=1.05,i=.16,bouche='ruse'),
 'petanqueur':dict(nez='camus',j=1.12,m=.45,p=.5,a=.95,c=.2,b=.7,o=.6), 'concierge':dict(nez='aquilin',j=.95,m=.75,p=.65,a=.7,l=1.05,c=-.15,b=.6,o=.65,bouche='triste'),
 'scaphandrier':dict(nez='fort',j=1.1,m=.4,p=.5,a=.6,c=.2,b=.7,o=.75), 'docteur':dict(nez='long',j=.82,m=.4,p=.8,a=.4,l=1.1,c=-.4,b=.6,o=1.),
 'pickpocket':dict(nez='retrousse',j=.82,m=.35,p=.55,a=.0,l=.98,c=-.05,b=.35,o=.95,i=.1,bouche='ruse'), 'apiculteur':dict(nez='droit',j=1.,m=.3,p=.6,a=.7,c=.15,b=.4,o=.75,bouche='rire'),
 'peintre':dict(nez='long',j=.84,m=.55,p=.9,a=.35,l=1.14,c=-.5,b=.5,o=.85,bouche='ruse'), 'golem':dict(nez='camus',j=1.3,m=.9,p=.6,a=.6,c=-.2,b=1.4,o=.6),
 'gargouille':dict(nez='camus',j=1.05,m=.9,p=1.,a=.9,c=-.6,b=1.3,o=.7,i=.25,bouche='ruse'), 'montgolfiere':dict(nez='droit',j=.95,m=.4,p=.5,a=.3,o=.9,bouche='rire'),
 'footballeur':dict(nez='droit',j=1.02,m=.65,p=.6,a=.0,l=1.05,c=-.1,b=.7,o=.85,bouche='ruse'), 'fermiere':dict(nez='camus',j=1.06,m=.35,p=.8,a=.25,c=.45,b=.3,o=.85,bouche='rire'),
 'catcheur':dict(nez='casse',j=1.3,m=.9,p=.5,a=.3,l=1.05,c=.1,b=1.2,o=.7), 'sirene':dict(nez='fin',j=.8,m=.3,p=.7,a=.0,l=1.05,c=-.05,b=.1,o=1.05,i=.18,bouche='ruse'),
 'momie':dict(nez='camus',j=.92,m=.5,p=1.,a=1.,l=1.12,c=-1.,b=1.,o=1.1), 'hommecanon':dict(nez='aquilin',j=1.12,m=.95,p=.55,a=.2,l=1.08,b=.7,o=.85,bouche='ruse'),
 'jardinier':dict(nez='fort',j=1.,m=.4,p=.65,a=.8,c=.1,b=.6,o=.78,bouche='rire'), 'diva':dict(nez='droit',j=1.08,m=.4,p=.75,a=.15,c=.65,b=.15,o=.7,i=.12,bouche='pli'),
 'mousquetaire':dict(nez='long',j=.86,m=.7,p=.7,a=.2,l=1.12,c=-.15,b=.55,o=.85,bouche='ruse'), 'voyante':dict(nez='aquilin',j=.88,m=.6,p=.95,a=.75,l=1.05,c=-.45,b=.5,o=.9,i=.14,bouche='ruse'),
 'yeti':dict(nez='camus',j=1.15,m=.4,p=.4,a=.4,b=1.1,o=.8), 'aviatrice':dict(nez='droit',j=.86,m=.45,p=.65,a=.05,l=1.03,b=.25,o=.95,bouche='rire'),
 'germaine':dict(nez='camus',j=1.12,m=.7,p=.7,a=.7,c=.5,b=.7,o=.68,bouche='ruse'), 'raymond':dict(nez='casse',j=1.32,m=.85,p=.5,a=.7,l=1.06,c=.25,b=1.2,o=.55),
 'lulu':dict(nez='retrousse',j=.84,m=.4,p=.65,a=.0,l=1.,c=0.,b=.25,o=1.05,i=.12,bouche='ruse'), 'maestro':dict(nez='aquilin',j=.88,m=.75,p=.85,a=1.,l=1.14,c=-.65,b=.9,o=.75,bouche='triste'),
 'sorciere':dict(nez='bec',j=.82,m=1.2,p=1.05,a=1.,l=1.1,c=-.7,b=.8,o=.85,i=.2,bouche='ruse'), 'soucoupe':dict(nez='camus',j=.7,m=.2,p=.6,a=.0,l=1.05,c=-.5,b=.2,o=1.2,y=1.4,i=.35),
}
TRAITS.update({
 'veuve':dict(nez='fin',j=.80,m=.55,p=1.0,a=.55,l=1.14,c=-.85,b=.45,o=.95,i=.14,bouche='triste'), 'fossoyeur':dict(nez='casse',j=1.12,m=.95,p=.95,a=1.,l=1.12,c=-.6,b=1.2,o=.62,bouche='ruse'),
})
def traits(nom): return {**D0, **TRAITS.get(nom, {})}

def smin(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(P, c, r):
    q = (P-np.array(c))/np.array(r); k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q/np.array(r), axis=-1); return k0*(k0-1)/np.maximum(k1, 1e-6)
def cap(P, a, b, ra, rb=None):
    a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb; ab = b-a; t = np.clip(((P-a)@ab)/max(1e-9, ab@ab), 0, 1); return np.linalg.norm(P-(a+t[...,None]*ab), axis=-1)-(ra+(rb-ra)*t)

def sculpte(w, d, h, z, y, jaw, chin, nom, oeil=None, nez=None, tris=2100, pas=None):
    """renvoie (sommets, faces, repères). Le visage regarde vers -Y."""
    t = traits(nom); rng = np.random.default_rng(zlib.crc32(nom.encode())); J = t['j']*(.55+.5*jaw); a = t['a']; L = t['l']
    ex, ez, er = oeil if oeil else (.37*w, z+.03*h, .26*w); ex0 = ex; ez = ez-.01*h
    pas = pas or max(w, h)/27; hb = h*1.12*L
    X = np.arange(-w*1.25, w*1.25+pas, pas); Y = np.arange(y-d*1.95, y+d*1.22+pas, pas); Z = np.arange(z-hb*1.25, z+h*1.12+pas, pas)
    P = np.stack(np.meshgrid(X, Y, Z, indexing='ij'), -1); f = -1.; S = np.array([1., 1, 1]); Pa = P*np.array([1, 1, 1]); Pa = np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1)
    # crâne puis masque : le bas du visage est plus étroit et plus plat que le crâne
    D = ell(P, (0, y+.05*d, z+.20*h), (w*.97, d*.97, h*.80))
    D = smin(D, ell(P, (0, y-.10*d, z-.22*hb), (w*(.76+.06*J), d*.80, hb*.74)), .06*w/.25)
    D = smin(D, ell(P, (0, y-.20*d, z-.60*hb), (w*.66*J, d*.64, hb*.36)), .07*w/.25)
    D = smin(D, ell(Pa, (w*.50*J, y+.02*d, z-.50*hb), (w*.17, d*.40, hb*.20)), .09*w/.25)                         # angle de la mâchoire
    D = smin(D, ell(P, (rng.normal()*.012*w, y-(.66+.13*t['m'])*d, z-.86*hb), (w*(.20+.10*J), d*.20, hb*.155)), .055*w/.25)     # menton
    if t['c'] > 0: D = smin(D, ell(Pa, (w*.48, y-.48*d, z-.42*hb), (w*(.26+.12*t['c']), d*.32, hb*(.20+.06*t['c']))), .06*w/.25)
    D = smin(D, ell(Pa, (w*.60, y-.56*d, z-.15*h), (w*.25, d*.22, h*.105)), .05*w/.25*(1.1-.4*t['p']))                  # pommette
    if t['c'] < 0: D = smax(D, -ell(Pa, (w*.80, y-.72*d, z-.46*hb), (w*.24, d*.36, hb*.20)), .10*w/.25*max(.35, 1+.4*t['c']))
    # arcade, un sourcil plus haut que l'autre
    fy = y-.90*d; ass = rng.normal()*.012*h
    D = smin(D, cap(Pa, (.06*w, fy+.02*d, ez+.20*h), (.62*w, y-.66*d, ez+.235*h), h*(.045+.028*t['b'])), .05*w/.25)
    for s in (1, -1): D = smax(D, -ell(P, (s*ex, y-d*1.02, ez+.01*h), (w*.27, d*.20, h*.125)), .05*w/.25)
    # nez : une arête, une pointe, deux ailes, deux narines
    ny, nz, nr, nl = nez if nez else (y-d*1.05, z-.18*h, .18*w, 1.); lo, sa, la, bo, re = NEZ[t['nez']]; nr = min(max(nr, .15*w), .26*w)*.92
    zr, zt = ez+.13*h, nz-.05*h-(lo-1)*.18*h; dv = rng.normal()*.03*w+t['dx']*w; yr = y-.86*d; yt = y-d*(.93+.20*sa*(.65+.35*nl)); mz = (zr+zt)/2+.03*h; my = yr+(yt-yr)*.55-bo*.10*d
    nk = .022*w/.25
    D = smin(D, cap(P, (0, yr, zr), (dv*.5, my, mz), nr*.34, nr*.46), nk*1.5); D = smin(D, cap(P, (dv*.5, my, mz), (dv, yt+nr*.52, zt+re*.05*h), nr*.44, nr*.60), nk*1.1)
    D = smin(D, ell(P, (dv, yt+nr*.56, zt+re*.05*h), (nr*.62*la**.4, nr*.62, nr*.56)), nk*.6)
    for s in (1, -1):
        D = smin(D, ell(P, (dv+s*nr*.72*la, yt+nr*1.32, zt-.012*h), (nr*.44*la, nr*.72, nr*.44)), nk*.7)
        D = smax(D, -ell(P, (dv+s*nr*.40*la, yt+nr*.98, zt-nr*.62-.004*h), (nr*.24*la, nr*.42, nr*.26)), nk*.35)
    # bouche : museau, lèvres, pli
    mz_ = zt-nr*.6-(.155*hb); mw = w*.33
    D = smin(D, ell(P, (0, y-.70*d, mz_+.02*h), (w*.38, d*.26, hb*.17)), .06*w/.25)
    b = {'pli':0, 'rire':.030, 'triste':-.028, 'ruse':.012}[t['bouche']]*h/.25; tilt = (.022*h/.25 if t['bouche'] == 'ruse' else rng.normal()*.006)
    # plis du nez à la bouche, poches et joues marquées avec l'âge
    if a > .15:
        for s in (1, -1): D = smax(D, -cap(P, (dv+s*nr*1.15*la, y-.93*d, zt+.02*h), (s*mw*1.18, y-.80*d, mz_-.03*h), .012*w/.25*a+.002), .03*w/.25)
    V, F, _, _ = marching_cubes(D, 0, spacing=(pas,)*3); V = V+[X[0], Y[0], Z[0]]
    me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], F[:, ::-1].tolist()); me.update(); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 1; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris/len(F)); dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh()
    V = np.array([v.co[:] for v in e.vertices]); F = [tuple(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    # sens des faces : vers l'extérieur
    c = V.mean(0); s = sum(float(np.dot(np.cross(V[f[1]]-V[f[0]], V[f[2]]-V[f[0]]), V[f[0]]-c)) for f in F[::17])
    if s < 0: F = [f[::-1] for f in F]
    return V, F, dict(ex=ex, ez=ez, zt=zt, yt=yt, nr=nr*la, dv=dv, bz=mz_, bw=mw, bc=b, bt=tilt, ass=ass, t=t, hb=hb, w=w, d=d, h=h, z=z, y=y)
