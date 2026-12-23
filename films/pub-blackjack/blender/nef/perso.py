"""Le corps sculpté et ce qui le rend vivant : visage musclé à la main, bras et doigts articulés. Unités : décimètres, y en haut, z devant.
Tous les mouvements sont écrits ici : paupières qui glissent sur le globe, mâchoire sur sa charnière, muscles des lèvres, des joues et des sourcils, rides qui se creusent."""
import sys, os, numpy as np
from scipy.spatial import cKDTree
from sculpt import *
HERE = os.path.dirname(os.path.abspath(__file__)); _B = {}
def base(MH):   # données d'anatomie MakeHuman (CC0) : formes de corps, articulations, attaches
    if not _B: a = sys.argv; sys.argv = ['people.py', MH]; s = open(os.path.join(HERE, '..', 'people.py')).read(); exec(compile(s[:s.index('# ---------- écriture')], 'people.py', 'exec'), _B); sys.argv = a
    return _B
def rot(ax, a): ax = np.asarray(ax, float); ax = ax / (np.linalg.norm(ax) + 1e-12); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
nz = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)
DOIGTS = [f'd{k}{j}' for k in range(1, 6) for j in range(1, 4)]
OS = ['bas', 'buste', 'cou', 'tete', 'oeil.L', 'oeil.R'] + [f'{n}.{s}' for s in 'LR' for n in ['clav', 'bras', 'av1', 'av2', 'main'] + DOIGTS]; OI = {n: i for i, n in enumerate(OS)}
def fusion(n):   # os de l'anatomie -> os du film
    s = n[-2:] if n[-2:] in ('.L', '.R') else ''; q = n[:-2] if s else n
    if q.startswith('finger'): return f'd{q[6]}{q[8]}' + s
    if q == 'wrist' or q.startswith('metacarpal'): return 'main' + s
    if q.startswith('lowerarm'): return ('av1' if q.endswith('1') else 'av2') + s
    if q.startswith('upperarm'): return 'bras' + s
    if q in ('clavicle', 'shoulder01'): return 'clav' + s
    if q.startswith('neck'): return 'cou'
    if q in ('spine01', 'spine02', 'spine03', 'breast'): return 'buste'
    if q in ('spine04', 'spine05', 'root', 'pelvis') or 'leg' in q or 'toe' in q or 'foot' in q: return 'bas'
    return 'tete'
class Corps:
    """formes de départ, articulations et masques du visage"""
    def __init__(s, MH, spec, extra={}):
        B = s.B = base(MH); BO, BI, BM, WD = B['BONES'], B['BI'], B['BM'], B['WD']; s.P = P = B['body'](**spec, extra={k: v for k, v in extra.items() if k in B['TM']['targets']}); s.FV = B['BA']['faceVerts'].reshape(-1, 4); s.WD = WD
        J = s.J = lambda n, e='head': P[BM['joints'][next(b for b in BO if b['name'] == n)[e]]].mean(0)
        s.W = np.zeros((len(P), len(OS)), np.float32); [np.add.at(s.W, (slice(None), OI[fusion(b['name'])]), WD[:, i]) for i, b in enumerate(BO)]; s.W /= s.W.sum(1, keepdims=True) + 1e-9
        _, _, EY, _ = B['fit']('eyes', 'high-poly', P); s.EY = [EY[EY[:, 0] > 0], EY[EY[:, 0] < 0]]; s.OR = (s.EY[0][:, 1].max() - s.EY[0][:, 1].min()) / 2; s.OE = [np.r_[((e.max(0) + e.min(0)) / 2)[:2], e[:, 2].max() - s.OR * 1.07] for e in s.EY]
        dl = lambda *k: sum(WD[:, BI[q]] for q in k if q in BI); s.mj = np.clip(dl('jaw', 'oris01', 'oris02', 'oris07.L', 'oris07.R', 'oris06.L', 'oris06.R', 'tongue00', 'tongue01', 'tongue02', 'tongue03', 'tongue04') + .5 * dl('levator05.L', 'levator05.R'), 0, 1)
        s.jo = {'bas': J('root'), 'buste': J('spine03'), 'cou': J('neck01'), 'tete': J('head'), 'oeil.L': s.OE[0], 'oeil.R': s.OE[1]}
        for c in 'LR':
            s.jo['clav.' + c] = J('clavicle.' + c); s.jo['bras.' + c] = J('upperarm01.' + c); s.jo['av1.' + c] = s.jo['av2.' + c] = J('lowerarm01.' + c); s.jo['main.' + c] = J('wrist.' + c)
            for k in range(1, 6):
                for j in range(1, 4): s.jo[f'd{k}{j}.{c}'] = J(f'finger{k}-{j}.{c}')
                s.jo[f'b{k}.{c}'] = J(f'finger{k}-3.{c}', 'tail')
        s.CH = np.array([0, J('jaw')[1] - .02, J('jaw')[2] - .35]); s.NK = J('neck02'); s.lv = J('oris05', 'tail')
    def morceau(s, garde, n, P=None, ferme=None):   # partie du corps lissée, avec ses attaches et le masque de la mâchoire
        P = s.P if P is None else P; f0 = s.FV[garde]; u, inv = np.unique(f0, return_inverse=True); F0 = inv.reshape(-1, 4); v, f = subdiv(P[u], F0, n); ext = np.c_[s.W[u], s.mj[u]]; ks = [k for k in range(ext.shape[1]) if ext[:, k].max() > 0]; A = np.zeros((len(v), ext.shape[1]))
        for i in range(0, len(ks), 3):   # même lissage pour les poids que pour la forme
            q = np.zeros((len(u), 3)); [q.__setitem__((slice(None), j), ext[:, k]) for j, k in enumerate(ks[i:i + 3])]; r = subdiv(P[u] + q * 1e-3, F0, n)[0]; r = (r - v) * 1e3; [A.__setitem__((slice(None), k), np.clip(r[:, j], 0, 1)) for j, k in enumerate(ks[i:i + 3])]
        nn = vnorm(v, f); vol = np.einsum('ij,ij->i', v[f[:, 0]] - v.mean(0), np.cross(v[f[:, 1]] - v.mean(0), v[f[:, 2]] - v.mean(0))).sum()
        if vol < 0: f, nn = f[:, ::-1], -nn
        W = A[:, :-1]; W[W < .02] = 0; return v, f, nn, W / (W.sum(1, keepdims=True) + 1e-9), A[:, -1]
class Visage:
    """les muscles du visage, calculés sur la peau fine. e : {'machoire':0..1, 'sourire.L':..., ...}"""
    G = staticmethod(lambda v, c, r: np.exp(-(((v - np.asarray(c)) / np.asarray(r)) ** 2).sum(1)))
    def __init__(s, C, v, n, mj, ride=1.):
        s.C, s.v = C, v; G = s.G; x, y, z = v.T; ex, ey = C.OE[0][0], C.OE[0][1]; m = C.lv; av = ss(z, m[2] - .75, m[2] - .35); s.F = F = {}; dev = n[:, 2] > -.35
        s.mj = mj = mj * ss(z, .1, .75) + 0 * z; pli = lambda d, l: -np.exp(-(d / l) ** 2) + .55 * np.exp(-((d - 2.0 * l) / (1.2 * l)) ** 2) + .55 * np.exp(-((d + 2.0 * l) / (1.2 * l)) ** 2)
        cx, cy, cz = .27, m[1] - .03, m[2] - .16; s.bas = bas = ss(m[1] - y, -.03, .03); hau = 1 - bas; milieu = lambda sg: ss(sg * x, -.10, .10)
        for c, sg in (('L', 1), ('R', -1)):
            X = np.stack([sg * x, y, z], 1); co = G(X, (cx, cy, cz), (.17, .17, .30)) * av; jo = G(X, (.46, m[1] + .33, m[2] - .33), (.24, .20, .40)) * av; V = lambda a, b, d: np.array([a * sg, b, d])
            q = np.clip((m[1] + .30 - y) / .52, 0, 1); lx = .19 + .27 * q ** .8; sill = pli(sg * x - lx, .030) * np.exp(-((q - .52) / .40) ** 4) * av * (sg * x > .08) * (y < m[1] + .55) * ss(y, m[1] - .42, m[1] - .15)   # sillon du nez à la bouche
            D = co[:, None] * V(.085, .115, -.070) + (G(X, (.13, cy, cz + .1), (.13, .10, .3)) * av)[:, None] * V(.018, .010, -.03) + jo[:, None] * V(.030, .060, .055) + n * (.020 * ride * sill)[:, None]
            D += (G(X, (ex, ey - .21, 1.6), (.26, .07, .4)) * av)[:, None] * V(0, .045, .012); an = np.arctan2(y - ey + .01, sg * x - ex - .26); rr = np.hypot(sg * x - ex - .20, y - ey + .01); D += n * (-.012 * ride * np.clip(np.cos(an * 9.), 0, 1) ** 2 * np.exp(-((rr - .17) / .085) ** 2) * (np.abs(an) < .95) * dev)[:, None]; F['sourire.' + c] = D
            F['triste.' + c] = co[:, None] * V(.02, -.105, -.02) + n * (.014 * ride * pli(sg * x - (cx + .05 + .35 * np.clip(m[1] - y, 0, 1)), .026) * np.exp(-((y - m[1] + .16) / .12) ** 2) * av)[:, None]
            F['coin.' + c] = co[:, None] * V(.10, .015, -.07) + jo[:, None] * V(.02, .01, .02)
            F['levre.' + c] = ((G(X, (.15, m[1] + .06, m[2] - .05), (.14, .11, .3)) * av * hau)[:, None] * V(0, .10, .015) + (G(X, (.17, m[1] + .33, m[2] - .02), (.10, .12, .3)) * av)[:, None] * V(.012, .045, .02)) + n * (.012 * ride * sill)[:, None]
            by = ey + .275; bi = G(X, (.13, by, 1.55), (.15, .15, .5)) * av; be = G(X, (ex + .16, by - .01, 1.4), (.19, .16, .5)) * av; fr = np.exp(-((y - ey - .60) / .24) ** 4) * ss(z, .5, 1.) * (y > ey + .30)
            on = .5 + .5 * np.cos((y - ey + .055 * np.sin(5.2 * x + 1.1) + .03 * np.cos(9 * x)) * 2 * np.pi / .135); rf = -.020 * ride * on ** 6 * fr * (.6 + .4 * np.sin(7 * x + 3)); 
            F['sourcil_int.' + c] = bi[:, None] * V(-.01, .125, .005) + n * (rf * np.exp(-((sg * x - .12) / .30) ** 2))[:, None]; F['sourcil_ext.' + c] = be[:, None] * V(0, .135, -.02) + n * (rf * np.exp(-((sg * x - .46) / .27) ** 2))[:, None]
            gl = pli(sg * x - .055 - .10 * (y - by), .016) * np.exp(-((y - by - .02) / .13) ** 2) * av; F['fronce.' + c] = bi[:, None] * V(-.060, -.085, .025) + be[:, None] * V(-.015, -.040, .015) + n * (.024 * ride * gl)[:, None]
            nx = pli((y - ey + .08 + .35 * (sg * x)) % .075 - .037, .014) * G(X, (.09, ey - .10, 1.75), (.10, .13, .35)) * av; F['nez.' + c] = (G(X, (.16, m[1] + .36, m[2] - .02), (.12, .13, .3)) * av)[:, None] * V(.02, .075, .02) + n * (.012 * ride * nx)[:, None]
            F['joue.' + c] = (G(X, (.46, m[1] + .06, m[2] - .35), (.26, .27, .45)) * av)[:, None] * V(.13, 0, .06)
            F['bas.' + c] = (G(X, (.13, m[1] - .07, m[2] - .05), (.14, .09, .3)) * av * bas)[:, None] * V(.01, -.085, .02)
        F['rond'] = sum((G(np.stack([sg * x, y, z], 1), (cx - .04, m[1], cz), (.17, .17, .30)) * av)[:, None] * np.array([-.115 * sg, 0, .05]) for sg in (1, -1)) + (G(v, (0, m[1], m[2]), (.20, .15, .3)) * av)[:, None] * [0, 0, .075] + n * (-.008 * ride * np.clip(np.cos(np.arctan2(y - m[1], x) * 16), 0, 1) * np.exp(-((np.hypot(x, (y - m[1]) * 1.3) - .20) / .06) ** 2) * av)[:, None]
        F['serre'] = (G(v, (0, m[1] + .07, m[2]), (.26, .06, .3)) * av * hau)[:, None] * [0, -.030, -.035] + (G(v, (0, m[1] - .08, m[2]), (.24, .07, .3)) * av * bas)[:, None] * [0, .035, -.035]
        F['menton'] = (G(v, (0, m[1] - .32, m[2] - .1), (.20, .15, .4)) * av)[:, None] * [0, .055, .02] + n * (.006 * ride * perlin(v * 17) * G(v, (0, m[1] - .32, m[2] - .1), (.20, .13, .4)))[:, None]
        s.act = {k: np.flatnonzero(np.abs(D).max(1) > 2e-4) for k, D in F.items()}; s.F = {k: D[s.act[k]].astype('f4') for k, D in F.items()}
        s.LI = []   # paupières : angle de chaque bord selon la largeur de l'œil
        for i, c in enumerate(C.OE):
            R = C.OR; p = v - c; th = np.arctan2(p[:, 0], np.maximum(p[:, 2], 1e-3)); rh = np.hypot(p[:, 1], p[:, 2]); ph = np.arctan2(p[:, 1], p[:, 2]); d = np.linalg.norm(p, axis=1); pr = (d < R * 1.30) & (p[:, 2] > 0) & (np.abs(p[:, 0]) < R * 1.25); T_ = np.linspace(-R * 1.05, R * 1.05, 25); hu, lo = [], []
            for t in T_:
                k = pr & (np.abs(p[:, 0] - t) < R * .10); a = ph[k]; u_ = a[a > -.10]; l_ = a[a < -.10]; g = np.sort(a)
                if len(g) > 3: e = np.diff(g); j = np.argmax(np.where((g[:-1] > -1.0) & (g[1:] < 1.1), e, 0)); (hu.append(g[j + 1]), lo.append(g[j])) if e[j] > .06 else (hu.append(np.nan), lo.append(np.nan))
                else: hu.append(np.nan); lo.append(np.nan)
            hu, lo = np.array(hu), np.array(lo); ok = ~np.isnan(hu); hu = np.interp(T_, T_[ok], hu[ok]); lo = np.interp(T_, T_[ok], lo[ok]); ker = np.array([1, 2, 1]) / 4; hu, lo = (np.convolve(np.pad(q, 1, 'edge'), ker, 'valid') for q in (hu, lo)); H, L = np.interp(p[:, 0], T_, hu), np.interp(p[:, 0], T_, lo); mi = (H + L) / 2; larg = (1 - ss(np.abs(p[:, 0]), R * .80, R * 1.28)) * ss(p[:, 2], -.02, .10) * (1 - ss(d, R * 1.45, R * 1.95))
            up = (ph > mi); wu = larg * up * (1 - ss(ph - H, .02, .50)); wl = larg * (~up) * (1 - ss(L - ph, .02, .60)); k = np.flatnonzero((wu + wl) > 1e-3); s.LI.append((k, wu[k], wl[k], H[k], L[k], c)); print('paupières', c.round(2), np.degrees(hu[4:-4:4]).round(), np.degrees(lo[4:-4:4]).round())
    def paupieres(s, v, i, ferme, bas=0.):   # ferme 1 = clos, <0 = écarquillé
        k, wu, wl, H, L, c = s.LI[i]; p = v[k] - c; joint = L + .04 * (H - L); a = wu * ((joint - H) * ferme) + wl * ((joint - L) * max(ferme, 0) + bas * .22 * (H - L)); ca, sa = np.cos(a), np.sin(a); q = np.stack([p[:, 0], p[:, 1] * ca + p[:, 2] * sa, p[:, 2] * ca - p[:, 1] * sa], 1); r = np.linalg.norm(q, axis=1); r0 = np.linalg.norm(p, axis=1); pe = ss(r0, s.C.OR * .88, s.C.OR * .97) * np.clip(np.abs(a) * 6, 0, 1); g = r + np.maximum(0, s.C.OR * 1.03 - r) * pe; v[k] = c + q * (g / r)[:, None]
    def anime(s, e, v=None):
        v = (s.v if v is None else v).copy()
        for k, a in e.items():
            K = [k] if (k in s.F or '.' in k) else [k + '.L', k + '.R']
            for q in K:
                if q in s.F and a: v[s.act[q]] += s.F[q] * a
        a = e.get('machoire', 0) * .36
        if a: R = lambda t: (np.cos(t), np.sin(t)); p = v - s.C.CH; t = a * s.mj; c_, s_ = R(t); g = np.abs(t) > 1e-4; v[g] = (s.C.CH + np.stack([p[:, 0], p[:, 1] * c_ - p[:, 2] * s_, p[:, 2] * c_ + p[:, 1] * s_], 1) + np.outer(s.mj, [0, 0, .06 * a]))[g]
        for i, c in enumerate('LR'): f = e.get('clos', 0) + e.get('clos.' + c, 0); b = e.get('plisse', 0) + e.get('plisse.' + c, 0) + .30 * (e.get('sourire', 0) + e.get('sourire.' + c, 0)); (s.paupieres(v, i, f, b) if f or b else None)
        return v
    def dents(s, T, a): a *= .36; p = T - s.C.CH; return s.C.CH + np.stack([p[:, 0], p[:, 1] * np.cos(a) - p[:, 2] * np.sin(a), p[:, 2] * np.cos(a) + p[:, 1] * np.sin(a)], 1) + [0, 0, .06 * a]

class Perso(Sculpt):
    """une sculpture articulée : chaque morceau sait à quoi il tient (s.att : poids, 'os:nom', 'peau', 'dents' ou 'auto')"""
    def __init__(s, C): super().__init__(); s.CC = s.C; s.C = C; s.os = []; s.att = 'auto'; s.tete = None
    def add(s, v, f, mat, g=0., c=.6, uv=None, w=None):
        k = s.C; s.C = s.CC; super().add(v, f, mat, g, c, uv, None); s.C = k; s.os.append(s.att)
    def visage(s, v, f, n, W, mj, mat, disp=0., g=0., c=.6, uv=None): s.att = W; a = s.n; s.add(v + n * np.broadcast_to(disp, len(v))[:, None], f, mat, g, c, uv); s.tete = (a, s.n); s.mj = mj; s.att = 'auto'; s.surf = Surface(v, f); s.tv, s.tf = v, f
    def rayon(s, d, o=None, loin=5.):   # point de la peau de la tête dans la direction d
        o = s.CR if o is None else np.asarray(o, float); d = nz(d); p, k = s.surf.ray(o + d * loin, -d); return p
    def sauve(s, OUT):
        V = np.concatenate(s.V); n = len(V); idx = np.zeros((n, 4), 'u1'); wt = np.zeros((n, 4), 'f4'); suit = np.full(n, -1, 'i4'); dents = np.zeros(n, bool); a = 0; peau = []; PW = []
        for v, o in zip(s.V, s.os):
            if isinstance(o, np.ndarray): peau.append(np.arange(a, a + len(v))); PW.append(o)
            a += len(v)
        peau = np.concatenate(peau); PW = np.concatenate(PW); T = cKDTree(V[peau]); th = cKDTree(V[s.tete[0]:s.tete[1]]); a = 0
        def met(q, W): t = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, t, 1); idx[q] = t; wt[q] = w / (w.sum(1, keepdims=True) + 1e-9)
        for v, o in zip(s.V, s.os):
            q = slice(a, a + len(v)); a += len(v)
            if isinstance(o, np.ndarray): met(q, o)
            elif o == 'peau': met(q, PW[T.query(v)[1]]); suit[q] = th.query(v)[1]
            elif o == 'dents': idx[q, 0] = OI['tete']; wt[q, 0] = 1; dents[q] = True
            elif o.startswith('os:'): idx[q, 0] = OI[o[3:]]; wt[q, 0] = 1
            else: met(q, np.repeat(PW[T.query(v[::max(1, len(v) // 60)])[1]].mean(0, keepdims=True), len(v), 0))
        J = np.array([s.C.jo[k] for k in OS]); B = np.array([[s.C.jo[f'b{k}.{c}'] for k in range(1, 6)] for c in 'LR']); nrm = vnorm(s.tv, s.tf)
        np.savez(OUT, v=V.astype('f4'), f=np.concatenate(s.F).astype('i4'), g=np.concatenate(s.G).astype('f4'), c=np.concatenate(s.CC).astype('f4'), m=np.concatenate(s.M).astype('i1'), uv=np.concatenate(s.U).astype('f4'), wi=idx, ww=wt, suit=suit, dents=dents, J=J, bouts=B, tete=np.array(s.tete), mj=s.mj.astype('f4'), tn=nrm.astype('f4'), OE=np.array(s.C.OE), OR=s.C.OR, lv=s.C.lv, CH=s.C.CH, ride=getattr(s, 'ride', 1.), extra=np.array(getattr(s, 'extra', [])), noms=np.array(getattr(s, 'noms', []))); print('sculpture', os.path.basename(OUT), n, sum(len(f) for f in s.F))
FLEX = dict(ouverte=[(.05, .1, .1), (.05, .12, .10), (.05, .14, .12), (.08, .18, .14), (.14, .22, .18)], pince=[(.25, .30, .25), (.70, .55, .25), (.78, .60, .30), (.95, .85, .5), (1.1, 1., .6)], repos=[(.2, .25, .2), (.35, .45, .25), (.42, .5, .3), (.5, .55, .35), (.6, .6, .4)], poing=[(.5, .6, .6), (1.35, 1.5, .9), (1.4, 1.5, .9), (1.4, 1.5, .9), (1.4, 1.5, .9)], griffe=[(.1, .3, .3), (.05, .6, .5), (.05, .65, .5), (.08, .65, .5), (.12, .7, .5)], index=[(.4, .5, .4), (.05, .08, .05), (1.3, 1.4, .8), (1.35, 1.4, .8), (1.4, 1.4, .8)], cigare=[(.30, .30, .2), (.45, .50, .2), (.50, .55, .25), (.95, .9, .4), (1.1, .95, .5)], prise=[(.45, .35, .3), (.75, .8, .45), (.78, .85, .45), (.8, .85, .45), (.85, .85, .45)])
mele = lambda a, b, t: np.asarray(FLEX[a] if isinstance(a, str) else a, float) * (1 - t) + np.asarray(FLEX[b] if isinstance(b, str) else b, float) * t
class Vivant:
    """charge une sculpture articulée et la met en mouvement"""
    def __init__(s, f):
        from types import SimpleNamespace as NS
        d = s.d = dict(np.load(f)); s.v = d['v'].astype(float); s.jo = {k: d['J'][i] for i, k in enumerate(OS)}; a, b = d['tete']; s.a, s.b = int(a), int(b); s.C = NS(OE=[*d['OE']], OR=float(d['OR']), lv=d['lv'], CH=d['CH']); s.vis = Visage(s.C, s.v[a:b], d['tn'], d['mj'], float(d['ride']) if 'ride' in d else 1.); s.su = np.flatnonzero(d['suit'] >= 0); s.sk = d['suit'][s.su]; s.de = np.flatnonzero(d['dents']); s.wi, s.ww = d['wi'].astype(int), d['ww'].astype(float); s.H = {}
        if 'geante' in os.path.basename(f):   # ses griffes dépassent la pulpe : elle tient les cartes et les jetons du bout des ongles
            dom = d['wi'][np.arange(len(s.v)), d['ww'].argmax(1)]; d['bouts'] = d['bouts'].copy()
            for i, c in enumerate('LR'):
                for k in range(1, 6): q = s.v[dom == OI[f'd{k}3.{c}']]; u = nz(d['bouts'][i][k - 1] - s.jo[f'd{k}3.{c}']); h = (q - s.jo[f'd{k}3.{c}']) @ u; d['bouts'][i][k - 1] = q[h > h.max() - .04].mean(0)
        for i, c in enumerate('LR'):
            j = s.jo; W0 = j['main.' + c]; z = nz(j['d31.' + c] - W0); x = j['d51.' + c] - j['d21.' + c]; x = nz(x - z * (x @ z)); y = np.cross(z, x); y = -y if y @ (d['bouts'][i][0] - W0) > 0 else y; s.H[c] = np.stack([x, y, z]); s.H['s' + c] = np.sign(np.cross(y, z) @ x)
        s._cils()
    def _cils(s):   # cils : ils tournent avec la paupière du haut au lieu de glisser
        from scipy.sparse.csgraph import connected_components; from scipy.sparse import coo_matrix
        s.CIL = []; f = s.d['f'][s.d['m'] == MAT['laque']]; su = np.zeros(len(s.v), bool); su[s.su] = True; f = f[su[f].all(1)]
        if not len(f): return
        u, inv = np.unique(f, return_inverse=True); g = inv.reshape(f.shape); lab = connected_components(coo_matrix((np.ones(len(g) * 3), (np.r_[g[:, 0], g[:, 1], g[:, 2]], np.r_[g[:, 1], g[:, 2], g[:, -1]])), shape=(len(u), len(u))))[1]
        for i, c in enumerate(s.C.OE):
            k, wu, _, H, L, _ = s.vis.LI[i]; r = np.linalg.norm(s.v[u] - c, axis=1); n = lab.max() + 1; mi = np.full(n, 9.); np.minimum.at(mi, lab, r); ma = np.zeros(n); np.maximum.at(ma, lab, r); bon = (mi < s.C.OR * 1.12) & (ma < s.C.OR + .30); q = np.flatnonzero(bon[lab]); bord = k[wu > .9]; Hk, Lk = H[wu > .9], L[wu > .9]
            if not len(q) or not len(bord): continue
            hm, lm_ = np.zeros(n), np.zeros(n)
            for j in np.unique(lab[q]): w = np.flatnonzero(lab == j); b = u[w[np.argmin(r[w])]]; t = np.argmin(np.abs(s.v[s.a:s.b][bord][:, 0] - s.v[b, 0])); hm[j], lm_[j] = Hk[t], Lk[t]
            s.CIL.append((u[q], c, hm[lab[q]], lm_[lab[q]]))
    def doigts(s, c, flex, ec=0.):   # transformations locales des phalanges, dans le repère de repos
        flex = np.asarray(FLEX[flex] if isinstance(flex, str) else flex, float); B = s.H[c]; G = {}; i = 'LR'.index(c)
        for k in range(1, 6):
            M = np.eye(4)
            for j in range(1, 4):
                n = f'd{k}{j}.{c}'; p = s.jo[n]; q = s.jo[f'd{k}{j + 1}.{c}'] if j < 3 else s.d['bouts'][i][k - 1]; d = nz(q - p); vers_ = -B[1] if k > 1 else nz(B.T @ [.80, -.42, .1]); R = rot(np.cross(d, vers_), flex[k - 1][j - 1])
                if j == 1 and k > 1: R = R @ rot(np.cross(B[2], B[0]), (k - 3) * ec)
                A = np.eye(4); A[:3, :3] = R; A[:3, 3] = p - R @ p; M = M @ A; G[n] = M
        return G
    def bout(s, c, flex, k=2, ec=0., G=None): G = G or s.doigts(c, flex, ec); return s.H[c] @ ((G[f'd{k}3.{c}'] @ np.r_[s.d['bouts']['LR'.index(c)][k - 1], 1])[:3] - s.jo['main.' + c])   # bout du doigt k, repère de la main
    def repere(s, c, z, y): z = nz(z); y = np.asarray(y, float); y = nz(y - z * (y @ z)); return np.stack([np.cross(y, z) * s.H['s' + c], y, z])
    def pincer(s, c, p, z, y, flex='pince', ec=0.):   # la main qui tient le point p entre le pouce et l'index
        G = s.doigts(c, flex, ec); t = (s.bout(c, flex, 1, ec, G) + s.bout(c, flex, 2, ec, G)) / 2; F = s.repere(c, z, y); return dict(p=np.asarray(p, float) - t @ F, z=z, y=y, f=flex, e=ec)
    def pose(s, e={}, regard=(0, 0), bas=None, buste=None, cou=None, tete=None, clav={}, mains={}):
        T = lambda j, R, G: G @ np.block([[R, (j - R @ j)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); I = np.eye(3); r = lambda x: I if x is None else x; j = s.jo; M = {}; M['bas'] = T(j['bas'], r(bas), np.eye(4)); M['buste'] = T(j['buste'], r(buste), M['bas']); M['cou'] = T(j['cou'], r(cou), M['buste']); M['tete'] = T(j['tete'], r(tete), M['cou'])
        for c in 'LR': M['oeil.' + c] = T(j['oeil.' + c], rot([0, 1, 0], regard[0]) @ rot([1, 0, 0], -regard[1]), M['tete'])
        ap = lambda A, p: A[:3, :3] @ p + A[:3, 3]; s.poignet = {}
        for c, sg in (('L', 1), ('R', -1)):
            K = M['clav.' + c] = T(j['clav.' + c], r(clav.get(c)), M['buste']); S0, E0, W0 = j['bras.' + c], j['av1.' + c], j['main.' + c]; S1 = ap(K, S0); L1, L2 = np.linalg.norm(E0 - S0), np.linalg.norm(W0 - E0); m = mains.get(c) or dict(p=ap(M['buste'], j['bas'] + [sg * 3.0, .3, 1.2]), z=(sg * .1, -1, .35), y=(sg, 0, 0), f='repos')
            W = np.asarray(m['p'], float); d = W - S1; D = np.linalg.norm(d); 
            if D > (L1 + L2) * .995: d *= (L1 + L2) * .995 / D; D = np.linalg.norm(d); W = S1 + d
            u = d / D; ca = np.clip((L1 ** 2 + D ** 2 - L2 ** 2) / (2 * L1 * D), -1, 1); po = np.asarray(m.get('coude', (sg * .75, -1, -.45)), float); po = nz(po - u * (po @ u)) if 'psi' not in m else (lambda a_: np.cos(m['psi']) * a_ + np.sin(m['psi']) * sg * np.cross(u, a_))(nz(np.array([0, -1., 0]) + u * u[1])); E = S1 + L1 * (ca * u + np.sqrt(1 - ca * ca) * po); fr = lambda b1, b2: (lambda h: np.stack([nz(b1), h, np.cross(nz(b1), h)]))(nz(np.cross(b1, b2)))
            Fr = fr(E0 - S0, W0 - E0); Ft = fr(E - S1, W - E); Rb = Ft.T @ Fr; hr, ht = Fr[1], Ft[1]; g = lambda b, h: np.stack([nz(b), h, np.cross(nz(b), h)]); Ra = g(W - E, ht).T @ g(W0 - E0, hr); A = lambda R, a, b: np.block([[R, (b - R @ a)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); M['bras.' + c] = A(Rb, S0, S1)
            Rm = s.repere(c, m['z'], m['y']).T @ s.H[c]; q = Rm @ Ra.T; ax = nz(W - E); w4 = np.sqrt(max(0, 1 + np.trace(q))) / 2; vv = np.array([q[2, 1] - q[1, 2], q[0, 2] - q[2, 0], q[1, 0] - q[0, 1]]) @ ax; th = 2 * np.arctan2(vv / max(4 * w4, 1e-6), w4) if w4 > 1e-3 else np.pi; th = (th + np.pi) % (2 * np.pi) - np.pi; M['av1.' + c] = A(rot(ax, th * .22) @ Ra, E0, E); M['av2.' + c] = A(rot(ax, th * .72) @ Ra, E0, E); H = M['main.' + c] = A(Rm, W0, W); s.poignet[c] = (W, Rm)
            for k, G in s.doigts(c, m.get('f', 'repos'), m.get('e', 0.)).items(): M[k] = H @ G
        v = s.v.copy(); h = v[s.a:s.b]; vis = s.vis.anime(e, h) if e else h; (v.__setitem__(s.su, v[s.su] + (vis - h)[s.sk]) if e else None); v[s.a:s.b] = vis
        for i, (q, c, H, L) in enumerate(s.CIL if e else []):
            fe = e.get('clos', 0) + e.get('clos.' + 'LR'[i], 0)
            if fe: a = (L + .04 * (H - L) - H) * fe; p = s.v[q] - c; ca, sa = np.cos(a), np.sin(a); v[q] = c + np.stack([p[:, 0], p[:, 1] * ca + p[:, 2] * sa, p[:, 2] * ca - p[:, 1] * sa], 1)
        if e.get('machoire') and len(s.de): v[s.de] = s.vis.dents(v[s.de], e['machoire'])
        A = np.stack([M[k][:3] for k in OS]); s.M = M; out = np.zeros_like(v); seul = s.ww[:, 0] > .995; k = np.flatnonzero(seul); B = A[s.wi[k, 0]]; out[k] = np.einsum('vij,vj->vi', B[:, :, :3], v[k]) + B[:, :, 3]; k = np.flatnonzero(~seul); B = np.einsum('vb,vbij->vij', s.ww[k], A[s.wi[k]]); out[k] = np.einsum('vij,vj->vi', B[:, :, :3], v[k]) + B[:, :, 3]; return out
