# Boîte à outils de costume : armures moulées sur le corps, manteaux, capes à os, armes, peinture dans l'espace, atlas et export GLB.
import json, math, struct, io, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from vrm import Vrm, fusion
NB = 240
hexa = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
pas = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
METAL, LUEUR, CHEVEU, PEAU = [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]
class M: # un morceau : sommets, poids denses, couleur, effets (métal, lueur, cheveu, peau), largeur du trait
    def __init__(s, P, I, W, UV=None, N=None, col=(1, 1, 1), fx=(0, 0, 0, 0), trait=1., tuile='blanc', morph=None):
        n = len(P); s.P = np.asarray(P, float); s.I = np.asarray(I, int).reshape(-1, 3); s.W = W; s.UV = np.full((n, 2), .5) if UV is None else np.asarray(UV, float)
        s.col = np.broadcast_to(hexa(col) if isinstance(col, str) else col, (n, 3)).astype(float).copy(); s.fx = np.broadcast_to(fx, (n, 4)).astype(float).copy(); s.t = np.full(n, float(trait)); s.tuile = tuile; s.morph = morph or {}
        s.N = normales(s.P, s.I) if N is None else np.asarray(N, float)
def normales(P, I, tol=4):
    I = np.asarray(I, int)
    _, k = np.unique(np.round(P, tol), axis=0, return_inverse=True); k = k.ravel(); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); A = np.zeros((k.max() + 1, 3))
    for c in range(3): np.add.at(A, k[I[:, c]], f)
    return nrm(A)[k]
def poids(rig, n, os, w=None):
    W = np.zeros((n, NB), np.float32); W[:, rig.i(os)] = 1 if w is None else w; return W
class Rig:
    def __init__(s, v, garde=lambda n: True):
        s.nom, s.pos, s.par, s.v = [], [], [], v; s.carte = {}
        for i, n in enumerate(v.noms):
            ok = (n.startswith('J_Bip') and not n.endswith('_end')) or (n.startswith('HairJoint') and garde(n)) or ('Skirt' in n and not n.endswith('_end'))
            if n in ('Root',) or not ok: continue
            p = v.par[i]
            while p >= 0 and p not in s.carte: p = v.par[p]
            s.carte[i] = len(s.nom); s.nom.append(n); s.pos.append(v.pos[i]); s.par.append(s.carte[p] if p >= 0 else -1)
        s.ressorts = [n for n in s.nom if n.startswith('HairJoint') or 'Skirt' in n]
    def i(s, n): return n if isinstance(n, int) else s.nom.index(n if n in s.nom else 'J_Bip_' + n)
    def p(s, n): return s.pos[s.i(n)]
    def ajoute(s, n, par, pos, ressort=True): s.nom.append(n); s.par.append(s.i(par)); s.pos.append(np.array(pos, float)); (s.ressorts.append(n) if ressort else None); return len(s.nom) - 1
    def dense(s, J, W, v=None):
        v = v or s.v; car = {}
        for i in np.unique(J):
            k = i
            while k >= 0 and not (v.noms[k] in s.nom): k = v.par[k]
            car[i] = s.nom.index(v.noms[k]) if k >= 0 else 0
        D = np.zeros((len(J), NB), np.float32); JJ = np.vectorize(car.get)(J)
        for c in range(4): np.add.at(D, (np.arange(len(J)), JJ[:, c]), W[:, c])
        return D
def piece(rig, v, mat, **k): d = v.parts[mat]; return M(d['P'], d['I'], rig.dense(d['J'], d['W'], v), d['UV'], d['N'], morph=d['M'], **k)
def souder(m, tol=4):
    _, u, k = np.unique(np.round(m.P, tol), axis=0, return_index=True, return_inverse=True); k = k.ravel(); I = k[m.I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; return M(m.P[u], I, m.W[u], m.UV[u])
def lisser(m, n=6, l=.5):
    E = np.unique(np.sort(np.concatenate([m.I[:, [0, 1]], m.I[:, [1, 2]], m.I[:, [2, 0]]]), 1), axis=0); d = np.zeros(len(m.P)); np.add.at(d, E.ravel(), 1)
    for _ in range(n):
        A = np.zeros_like(m.P); np.add.at(A, E[:, 0], m.P[E[:, 1]]); np.add.at(A, E[:, 1], m.P[E[:, 0]]); m.P += l * (A / np.maximum(d, 1)[:, None] - m.P)
    m.N = normales(m.P, m.I); return m
def sous(m, garde): # ne garde que les triangles utiles
    I = m.I[garde]; u, k = np.unique(I, return_inverse=True); r = M(m.P[u], k.reshape(-1, 3), m.W[u], m.UV[u], m.N[u], m.col[u], m.fx[u], 1, m.tuile, {a: b[u] for a, b in m.morph.items()}); r.t = m.t[u]; return r
def couper(m, f): # garde f > 0 avec un bord net
    s = f > 0; q = s[m.I].sum(1); I = list(m.I[q == 3]); P, W, UV, new = [], [], [], {}; n0 = len(m.P)
    def e(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: t = f[a] / (f[a] - f[b]); new[k] = n0 + len(P); P.append(m.P[a] + t * (m.P[b] - m.P[a])); W.append(m.W[a] + t * (m.W[b] - m.W[a])); UV.append(m.UV[a] + t * (m.UV[b] - m.UV[a]))
        return new[k]
    for tri in m.I[(q == 1) | (q == 2)]:
        k = s[tri]
        if k.sum() == 1: j = int(np.argmax(k)); a, b, c = tri[j], tri[(j + 1) % 3], tri[(j + 2) % 3]; I.append([a, e(a, b), e(a, c)])
        else: j = int(np.argmin(k)); a, b, c = tri[j], tri[(j + 1) % 3], tri[(j + 2) % 3]; x, y = e(b, a), e(c, a); I += [[b, c, x], [c, y, x]]
    if P: r = M(np.vstack([m.P, P]), I, np.vstack([m.W, W]), np.vstack([m.UV, UV]))
    else: r = M(m.P, I, m.W, m.UV)
    return sous(r, np.ones(len(r.I), bool))
def bords(I):
    d = {}
    for t in I:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): d[(a, b)] = 1
    s = {}
    for (a, b) in d:
        if (b, a) not in d: s.setdefault(a, []).append(b)
    L = []
    while s:
        a = next(iter(s)); l = [a]
        while l[-1] in s:
            b = s[l[-1]].pop(); 
            if not s[l[-1]]: del s[l[-1]]
            if b == l[0]: break
            l.append(b)
        if len(l) > 5: L.append(l)
    return L
def tube(P, W, r, ferme=False, cotes=6, plat=1., N=None, **k): # plat < 1 : ruban aplati contre la surface (N)
    P = np.asarray(P, float); n = len(P); r = np.broadcast_to(r, n); T = nrm((np.roll(P, -1, 0) - np.roll(P, 1, 0)) if ferme else np.gradient(P, axis=0)); 
    if N is None:
        a = np.array([0, 1, 0]) if abs(T[0][1]) < .9 else np.array([1, 0, 0]); N = np.zeros((n, 3)); x = nrm(np.cross(T[0], a)); 
        for i in range(n): x = nrm(x - T[i] * (x @ T[i])); N[i] = x
    B = nrm(np.cross(T, N)); V, UV, WW = [], [], []; a = np.arange(cotes) * 2 * np.pi / cotes
    for i in range(n): V.append(P[i] + r[i] * (np.cos(a)[:, None] * B[i] + plat * np.sin(a)[:, None] * N[i])); WW.append(np.repeat(W[i:i + 1], cotes, 0))
    I = []; m = n if ferme else n - 1
    for i in range(m):
        for j in range(cotes): a0, b0, c0, d0 = i * cotes + j, i * cotes + (j + 1) % cotes, (i + 1) % n * cotes + j, (i + 1) % n * cotes + (j + 1) % cotes; I += [[a0, b0, c0], [b0, d0, c0]]
    if not ferme:
        for i, s in ((0, 1), (n - 1, -1)):
            for j in range(1, cotes - 1): t = [i * cotes, i * cotes + j, i * cotes + j + 1]; I.append(t[::-1] if s > 0 else t)
    m = M(np.vstack(V), I, np.vstack(WW), **k); return oriente(m) if not ferme or True else m
def oriente(m): # retourne si les faces regardent vers l'intérieur
    v = np.einsum('ij,ij->i', m.P[m.I[:, 0]] - m.P.mean(0), np.cross(m.P[m.I[:, 1]] - m.P.mean(0), m.P[m.I[:, 2]] - m.P.mean(0))).sum()
    if v < 0: m.I = m.I[:, ::-1]
    m.N = normales(m.P, m.I); return m
def reechantillonne(P, W, pasm, ferme=True):
    Q = np.vstack([P, P[:1]]) if ferme else P; WW = np.vstack([W, W[:1]]) if ferme else W; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = max(6, int(d[-1] / pasm)); t = np.linspace(0, d[-1], n, endpoint=not ferme); i = np.clip(np.searchsorted(d, t, 'right') - 1, 0, len(d) - 2); a = ((t - d[i]) / np.maximum(d[i + 1] - d[i], 1e-9))[:, None]
    return Q[i] * (1 - a) + Q[i + 1] * a, WW[i] * (1 - a) + WW[i + 1] * a
def coque(src, champ, ecart=.012, lisse=4, epais=.012, col='#888888', fx=(0,) * 4, lisere=None, tuile=None, decim=None, trait=1.): # une plaque ou un vêtement moulé sur src
    m = souder(src); m = lisser(m, lisse) if lisse else m; m.N = normales(m.P, m.I); f = champ(m.P); m = couper(m, f); N = normales(m.P, m.I); e = ecart(m.P) if callable(ecart) else ecart; m.P = m.P + N * (e[:, None] if np.ndim(e) else e); m.N = normales(m.P, m.I)
    out = []; r = M(m.P, m.I, m.W, N=m.N, col=col, fx=fx, trait=trait); r.tuile = tuile or 'blanc'
    if tuile: r = projeter(r)
    out.append(r)
    for l in bords(m.I):
        P, W, NN = m.P[l], m.W[l], m.N[l]; n = len(l); k = np.arange(n); I = np.vstack([np.c_[k, k + n, (k + 1) % n], np.c_[(k + 1) % n, k + n, (k + 1) % n + n]]); c = (hexa(col) if isinstance(col, str) else np.array(col)) * .45; out.append(M(np.vstack([P, P - NN * epais]), I, np.vstack([W, W]), col=c, fx=fx, trait=0))
        if lisere:
            Q, w = reechantillonne(P, W, lisere.get('pas', .014)); q = np.array([NN[np.argmin(((P - x) ** 2).sum(1))] for x in Q]); 
            for _ in range(2): Q = (np.roll(Q, 1, 0) + 2 * Q + np.roll(Q, -1, 0)) / 4
            out.append(tube(Q, w, lisere['r'], True, 5, .7, q, col=lisere.get('col', '#e8b04a'), fx=lisere.get('fx', METAL), trait=0))
    return out
ECH, TUILES = 1.95, ('avant', 'arriere')
def projeter(m): # la peinture de face et de dos
    f = np.cross(m.P[m.I[:, 1]] - m.P[m.I[:, 0]], m.P[m.I[:, 2]] - m.P[m.I[:, 0]])[:, 2] < 0; r = []
    for k in (0, 1):
        if (f == k).any(): s = sous(m, f == k); s.UV = np.c_[s.P[:, 0] / ECH + .5, 1 - s.P[:, 1] / ECH]; s.tuile = TUILES[k]; r.append(s)
    return assemble(r) if len(r) > 1 else r[0]
def assemble(L): # garde la tuile par sommet
    o = np.cumsum([0] + [len(m.P) for m in L]); r = M(np.vstack([m.P for m in L]), np.vstack([m.I + a for m, a in zip(L, o)]), np.vstack([m.W for m in L]), np.vstack([m.UV for m in L]), np.vstack([m.N for m in L])); r.col = np.vstack([m.col for m in L]); r.fx = np.vstack([m.fx for m in L]); r.t = np.concatenate([m.t for m in L])
    r.tuile = np.concatenate([np.broadcast_to(np.array(m.tuile, dtype=object), len(m.P)) for m in L]); cles = {k for m in L for k in m.morph}; r.morph = {k: np.vstack([m.morph.get(k, np.zeros_like(m.P)) for m in L]) for k in cles}; return r
class Toile: # on dessine en mètres, vu de face
    def __init__(s, T=1024, fond='#ffffff', w=ECH, h=ECH, u0=None, S=2): s.S, s.T, s.w, s.h = S, T, w, h; s.u0 = -w / 2 if u0 is None else u0; s.im = Image.new('RGB', (int(T * S), int(T * S * h / w)), fond); s.d = ImageDraw.Draw(s.im); s.k = T * S / w
    def xy(s, P): return [((x - s.u0) * s.k, (s.h - y) * s.k) for x, y in P]
    def poly(s, P, c, sym=False): s.d.polygon(s.xy(P), fill=c); (s.d.polygon(s.xy([(-x, y) for x, y in P]), fill=c) if sym else None)
    def trait(s, P, c, l=.006, sym=False):
        for Q in ([P, [(-x, y) for x, y in P]] if sym else [P]):
            q = s.xy(Q); s.d.line(q, fill=c, width=max(1, int(l * s.k)), joint='curve'); r = l * s.k / 2
            for x, y in (q[0], q[-1]): s.d.ellipse([x - r, y - r, x + r, y + r], fill=c)
    def rond(s, x, y, r, c): (a, b), = s.xy([(x, y)]); r *= s.k; s.d.ellipse([a - r, b - r, a + r, b + r], fill=c)
    def degrade(s, y0, y1, c0, c1, x0=None, x1=None): # vertical, multiplié
        A = np.asarray(s.im, float) / 255; h, w = A.shape[:2]; y = s.h - (np.arange(h) + .5) / s.k; t = pas(y0, y1, y)[:, None, None] if y0 < y1 else 1 - pas(y1, y0, y)[:, None, None]; s.pose(A * (hexa(c0) * (1 - t) + hexa(c1) * t))
    def pose(s, A): s.im = Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8)); s.d = ImageDraw.Draw(s.im)
    def flou(s, dessin, r): # superpose un dessin flouté en multiplication : plis, ombres douces
        t = Toile(s.T, '#ffffff', s.w, s.h, s.u0, s.S); dessin(t); b = np.asarray(t.im.filter(ImageFilter.GaussianBlur(r * s.k)), float) / 255; s.pose(np.asarray(s.im, float) / 255 * b)
    def fin(s): return s.im.resize((int(s.T), int(s.T * s.h / s.w)), Image.LANCZOS)
def bezier(*p, n=14):
    p = [np.array(q, float) for q in p]; r = []
    for t in np.linspace(0, 1, n):
        q = p
        while len(q) > 1: q = [a * (1 - t) + b * t for a, b in zip(q, q[1:])]
        r.append(q[0])
    return np.array(r)
def carte_position(m, T): # où se trouve chaque point de la texture sur le corps
    Pm = np.zeros((T, T, 3)); Nm = np.zeros((T, T, 3)); ok = np.zeros((T, T), bool); U = m.UV * T
    for t in m.I:
        a, b, c = U[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 2; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2; x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, T), min(y1, T); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; l2 = 1 - l0 - l1; e = 1.6 / math.sqrt(abs(d)); k = (l0 > -e) & (l1 > -e) & (l2 > -e); k &= ~ok[y0:y1, x0:x1] | ((l0 >= 0) & (l1 >= 0) & (l2 >= 0))
        L = np.stack([l0, l1, l2], -1)[k]; Pm[y0:y1, x0:x1][k] = L @ m.P[t]; Nm[y0:y1, x0:x1][k] = L @ m.N[t]; ok[y0:y1, x0:x1][k] = True
    return Pm, Nm, ok
def nappe(rig, nom, os, f, nu, nv, cu, cv, tuile, dos, ep=.006, ferme=False, lisere=None, col=(1, 1, 1), W0=None, bas=None): # tissu à os : f(u, v) -> point ; cu colonnes et cv rangs d'os
    g = lambda u, v: np.array(f(u, v), float); ib = [[rig.ajoute(f'{nom}_{c}_{r}', os if r == 0 else f'{nom}_{c}_{r - 1}', g(.5 if cu == 1 else c / cu if ferme else c / (cu - 1), r / cv)) for r in range(cv)] for c in range(cu)]
    P, UV, W = [], [], np.zeros(((nu + 1) * (nv + 1), NB), np.float32); k = 0
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv; P.append(g(u, v)); UV.append((u, v)); a = u * (cu - 1 if not ferme else cu); c0 = min(int(a), cu - 1); c1 = (c0 + 1) % cu if ferme else min(c0 + 1, cu - 1); fu = a - c0; b = v * cv - .5; r0 = int(np.floor(b)); fv = b - r0
            for c, wc in ((c0, 1 - fu), (c1, fu)):
                for r, wr in ((r0, 1 - fv), (r0 + 1, fv)):
                    if r < 0: W[k, rig.i(os)] += wc * wr
                    else: W[k, ib[c][min(r, cv - 1)]] += wc * wr
            k += 1
    P = np.array(P); UV = np.array(UV); I = []
    for j in range(nv):
        for i in range(nu): a = j * (nu + 1) + i; I += [[a, a + 1, a + nu + 1], [a + 1, a + nu + 2, a + nu + 1]]
    I = np.array(I); N = normales(P, I); 
    ext = M(P + N * ep / 2, I, W, UV, N, col, trait=.8, tuile=tuile); inn = M(P - N * ep / 2, I[:, ::-1], W, UV, -N, col, trait=0, tuile=dos); L = [ext, inn]
    b = bas(P, UV) if bas else None; B = [i for i in range(nu + 1)] ; bord = ([] if ferme else [j * (nu + 1) for j in range(nv + 1)][::-1]) ; tour = [j * (nu + 1) for j in range(nv + 1)] + [nv * (nu + 1) + i for i in range(1, nu + 1)] + [j * (nu + 1) + nu for j in range(nv - 1, -1, -1)] if not ferme else [nv * (nu + 1) + i for i in range(nu + 1)]
    if lisere: L.append(tube(P[tour], W[tour], lisere['r'], False, 5, .8, col=lisere.get('col', '#e8b04a'), fx=lisere.get('fx', METAL), trait=0))
    return L
# --- solides : construits dans un repère (a, b, c) puis attachés à un os
def place(m, O, a, b, c): m.P = O + m.P @ np.array([a, b, c], float); return oriente(m)
def tour(prof, n=12, **k): # profil [(rayon, hauteur le long de a)]
    P, I = [], []; q = len(prof)
    for r, h in prof:
        for j in range(n): t = 2 * math.pi * j / n; P.append((h, r * math.cos(t), r * math.sin(t)))
    for i in range(q - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; I += [[a, b, a + n], [b, b + n, a + n]]
    return M(P, I, np.zeros((len(P), NB), np.float32), **k)
def lame(prof, ep, arete=1., **k): # prof [(t, demi-largeur haut, demi-largeur bas)] ; section en losange, tranchant clair
    P, I = [], []
    for t, h, b in prof: e = ep * arete if h + b > .004 else ep * .1; c, d = (h - b) / 2, (h + b) / 2 * .62; P += [(t, h, 0), (t, c + d, e), (t, c - d, e), (t, -b, 0), (t, c - d, -e), (t, c + d, -e)]
    n = len(prof)
    for i in range(n - 1):
        for j in range(6): a, b = i * 6 + j, i * 6 + (j + 1) % 6; I += [[a, b, a + 6], [b, b + 6, a + 6]]
    for i in (0, n - 1):
        for j in range(1, 5): t = [i * 6, i * 6 + j, i * 6 + j + 1]; I.append(t if i else t[::-1])
    P = np.array(P); J = np.array(I); m = M(P[J].reshape(-1, 3), np.arange(len(J) * 3), np.zeros((len(J) * 3, NB), np.float32), **k); f = np.cross(P[J[:, 1]] - P[J[:, 0]], P[J[:, 2]] - P[J[:, 0]]); m.plat = True; return m
def extrude(poly, ep, chanfrein=.3, **k): # plaque découpée dans le plan (a, b)
    import mapbox_earcut as ec
    raise NotImplementedError
def cristal(r, h, n=6, **k): m = tour([(1e-4, -h * .45), (r, 0), (r * .8, h * .2), (1e-4, h)], n, **k); return m
def facettes(m): # arêtes vives
    J = m.I; r = M(m.P[J].reshape(-1, 3), np.arange(len(J) * 3), m.W[J].reshape(-1, NB), m.UV[J].reshape(-1, 2)); f = nrm(np.cross(m.P[J[:, 1]] - m.P[J[:, 0]], m.P[J[:, 2]] - m.P[J[:, 0]])); r.N = np.repeat(f, 3, 0); r.col = m.col[J].reshape(-1, 3); r.fx = m.fx[J].reshape(-1, 4); r.t = m.t[J].reshape(-1); r.tuile = m.tuile; r.vif = True; return r
def attache(rig, m, os): m.W = poids(rig, len(m.P), os); return m
def fourrure(rig, P, W, D, n, l, r, col, graine=1): # touffes effilées le long d'une ligne ; D : direction de chute
    a = np.random.RandomState(graine); L = []; Q, w = reechantillonne(P, W, 1, False) if False else (P, W)
    for i in range(n):
        t = (i + a.rand()) / n * (len(Q) - 1); k = int(t); f = t - k; o = Q[k] * (1 - f) + Q[min(k + 1, len(Q) - 1)] * f; ww = w[k:k + 1] * (1 - f) + w[min(k + 1, len(Q) - 1)][None] * f; d = nrm(D[k] + a.randn(3) * .38); L0 = l * (.7 + .6 * a.rand()); s = nrm(np.cross(d, a.randn(3))); pts = np.array([o + d * L0 * q + s * L0 * .25 * q * q - np.array([0, L0 * .35 * q * q, 0]) for q in (0, .3, .65, 1)]); c = hexa(col) * (.82 + .25 * a.rand()); L.append(tube(pts, np.repeat(ww, 4, 0), np.array([r * .7, r, r * .62, .0008]), False, 5, .6, col=np.clip(c, 0, 1), trait=.6))
    return L
def simplifier(m, cible): # bpy : réduit les cheveux en gardant leur dessin
    if len(m.I) <= cible: return m
    import bpy; me = bpy.data.meshes.new('h'); me.from_pydata(m.P.tolist(), [], m.I.tolist()); u = me.uv_layers.new(); u.data.foreach_set('uv', m.UV[np.array([l.vertex_index for l in me.loops])].ravel()); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = cible / len(m.I); d.use_collapse_triangulate = True; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); n = len(e.vertices); P = np.zeros(n * 3); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); T = np.zeros(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('loops', T); lv = np.array([l.vertex_index for l in e.loops]); uv = np.zeros(len(e.loops) * 2); e.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    c = np.c_[lv[T], np.round(uv[T], 3)]; _, a, b = np.unique(c, axis=0, return_index=True, return_inverse=True); b = b.ravel(); V = lv[T][a]
    from mathutils import kdtree; kd = kdtree.KDTree(len(m.P)); [kd.insert(p, i) for i, p in enumerate(m.P)]; kd.balance(); k = np.array([kd.find(p)[1] for p in P]); r = M(P[V], b.reshape(-1, 3), m.W[k[V]], uv[T][a], m.N[k[V]], tuile=m.tuile); r.col = m.col[k[V]]; r.fx = m.fx[k[V]]; r.t = m.t[k[V]]; bpy.data.objects.remove(o); return r
def occlusion(m, d=.16, n=30, force=.62): # ombre de contact par sommet
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector; b = BVHTree.FromPolygons(m.P.tolist(), m.I.tolist()); a = np.random.RandomState(3).randn(n, 3); a = nrm(a); u, k = np.unique(np.round(np.c_[m.P, m.N], 3), axis=0, return_inverse=True); k = k.ravel(); r = np.zeros(len(u))
    for i, q in enumerate(u):
        N = q[3:]; o = Vector(q[:3] + N * .004); t = 0
        for v in a: x = nrm(v + N * 1.05); h = b.ray_cast(o, Vector(x), d); t += 0 if h[0] is None else 1 - h[3] / d
        r[i] = t / n
    r = r[k]; _, q = np.unique(np.round(m.P, 3), axis=0, return_inverse=True); q = q.ravel(); g = q.max() + 1; E = np.unique(np.sort(np.concatenate([q[m.I[:, [0, 1]]], q[m.I[:, [1, 2]]], q[m.I[:, [2, 0]]]]), 1), axis=0); s = np.bincount(q, r, g) / np.bincount(q, minlength=g); d = np.bincount(E.ravel(), minlength=g)
    for _ in range(4): s = .5 * s + .5 * (np.bincount(E[:, 0], s[E[:, 1]], g) + np.bincount(E[:, 1], s[E[:, 0]], g)) / np.maximum(d, 1)
    return 1 - force * np.clip(s[q] * 1.2, 0, 1)
class Atlas:
    def __init__(s, T): s.T = T; s.L = {}
    def pose(s, nom, im): s.L[nom] = im.convert('RGBA')
    def fait(s, sortie, q=88):
        A = Image.new('RGBA', (s.T, s.T), (255, 255, 255, 255)); s.r = {}; libre = [(0, 0, s.T, s.T)]
        for n, im in sorted(s.L.items(), key=lambda e: -max(e[1].size) * 4096 - min(e[1].size)): # rectangles maximaux
            w, k = im.size; c = [(min(W - w, H - k), y, x) for x, y, W, H in libre if W >= w and H >= k]
            if not c: raise SystemExit(f'atlas trop petit : {n}')
            _, y, x = min(c); A.paste(im, (x, y)); s.r[n] = (x, y, w, k); L = []
            for X, Y, W, H in libre:
                if x >= X + W or x + w <= X or y >= Y + H or y + k <= Y: L.append((X, Y, W, H)); continue
                if x > X: L.append((X, Y, x - X, H))
                if x + w < X + W: L.append((x + w, Y, X + W - x - w, H))
                if y > Y: L.append((X, Y, W, y - Y))
                if y + k < Y + H: L.append((X, y + k, W, Y + H - y - k))
            libre = [r for i, r in enumerate(L) if not any(j != i and q[0] <= r[0] and q[1] <= r[1] and q[0] + q[2] >= r[0] + r[2] and q[1] + q[3] >= r[1] + r[3] and (q != r or j < i) for j, q in enumerate(L))]
        b = io.BytesIO(); A.save(b, 'WEBP', quality=q, alpha_quality=90, method=5); s.im = A; return b.getvalue()
    def uv(s, m):
        U = np.zeros_like(m.UV); t = np.broadcast_to(np.array(m.tuile, dtype=object), len(m.P))
        for n in set(t): x, y, w, h = s.r[n]; k = t == n; u = np.clip(m.UV[k], 0, 1); e = 1.5; U[k] = np.c_[x + e + u[:, 0] * (w - 2 * e), y + e + u[:, 1] * (h - 2 * e)] / s.T
        return U
def exporter(f, rig, corps, visage, atlas, meta, q=88):
    img = atlas.fait(f, q); used = np.zeros(len(rig.nom), bool)
    bin, views, acc = b'', [], []
    def ajoute(A, typ, norm=False, cible=None, mm=False):
        nonlocal bin; A = np.ascontiguousarray(A); 
        if len(bin) % 4: bin += b'\0' * (4 - len(bin) % 4)
        ct = {np.int8: 5120, np.uint8: 5121, np.int16: 5122, np.uint16: 5123, np.uint32: 5125, np.float32: 5126}[A.dtype.type]; v = dict(buffer=0, byteOffset=len(bin), byteLength=A.nbytes); 
        if cible: v['target'] = cible
        if cible == 34962: v['byteStride'] = A.itemsize * A.shape[1]
        bin += A.tobytes(); views.append(v); a = dict(bufferView=len(views) - 1, componentType=ct, count=len(A), type=typ)
        if norm: a['normalized'] = True
        acc.append(a); return len(acc) - 1
    ptout = np.vstack([corps.P, visage.P]); c0 = (ptout.max(0) + ptout.min(0)) / 2; e = (ptout.max(0) - ptout.min(0)).max() / 2 * 1.001
    pad = lambda A, v=0: np.c_[A, np.full(len(A), v, A.dtype)]; i16 = lambda P: pad(np.round((P - c0) / e * 32767).astype(np.int16))
    prims = []; ntr = []
    for m in (corps, visage):
        k = m.t[m.I].max(1) > 0; m.I = np.vstack([m.I[k], m.I[~k]]); ntr.append(int(k.sum()) * 3)
        W = m.W; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); o = np.where(wi > 0, o, 0); used[np.unique(o)] = True
        lis = nrm(normales_lisses(m)) * np.clip(m.t, 0, 1.27)[:, None] * 100 / 127; at = dict(POSITION=ajoute(i16(m.P), 'VEC3', True, 34962), NORMAL=ajoute(pad(np.round(m.N * 127).astype(np.int8)), 'VEC3', True, 34962), _LISSE=ajoute(pad(np.round(np.clip(lis, -1, 1) * 127).astype(np.int8)), 'VEC3', True, 34962), TEXCOORD_0=ajoute(np.round(atlas.uv(m) * 65535).astype(np.uint16), 'VEC2', True, 34962), COLOR_0=ajoute(pad(np.round(np.clip(m.col, 0, 1) * 255).astype(np.uint8), 255), 'VEC4', True, 34962), _FX=ajoute(np.round(np.clip(m.fx, 0, 1) * 255).astype(np.uint8), 'VEC4', True, 34962), JOINTS_0=ajoute(o.astype(np.uint8), 'VEC4', False, 34962), WEIGHTS_0=ajoute(wi.astype(np.uint8), 'VEC4', True, 34962))
        acc[at['POSITION']].update(min=[-1, -1, -1], max=[1, 1, 1]); p = dict(attributes=at, indices=ajoute(m.I.ravel().astype(np.uint16 if len(m.P) < 65536 else np.uint32), 'SCALAR', False, 34963), material=0)
        if m.morph: p['targets'] = [dict(POSITION=ajoute(pad(np.round(m.morph[k] / e * 32767).astype(np.int16)), 'VEC3', True, 34962)) for k in sorted(m.morph)]
        prims.append(p)
    # la quantification est rattrapée dans les matrices de liaison
    ib = []
    for p in rig.pos: ib.append([e, 0, 0, 0, 0, e, 0, 0, 0, 0, e, 0, *(c0 - p), 1])
    ibm = ajoute(np.array(ib, np.float32), 'MAT4'); n = len(rig.nom); nodes = [dict(name=rig.nom[i], translation=[float(x) for x in (rig.pos[i] - (rig.pos[rig.par[i]] if rig.par[i] >= 0 else 0))]) for i in range(n)]
    for i in range(n):
        if rig.par[i] >= 0: nodes[rig.par[i]].setdefault('children', []).append(i)
    rac = [i for i in range(n) if rig.par[i] < 0]; nodes += [dict(name='corps', mesh=0, skin=0), dict(name='visage', mesh=1, skin=0)]
    while len(bin) % 4: bin += b'\0'
    views.append(dict(buffer=0, byteOffset=len(bin), byteLength=len(img))); bin += img
    while len(bin) % 4: bin += b'\0'
    noms = sorted(visage.morph); j = dict(asset=dict(version='2.0', generator='couture.py'), extensionsUsed=['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired=['EXT_texture_webp', 'KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=rac + [n, n + 1])], nodes=nodes, meshes=[dict(name='corps', primitives=[prims[0]]), dict(name='visage', primitives=[prims[1]], **(dict(weights=[0] * len(noms), extras=dict(targetNames=noms)) if noms else {}))], skins=[dict(joints=list(range(n)), inverseBindMatrices=ibm, skeleton=rac[0])], materials=[dict(name='atlas', alphaMode='MASK', alphaCutoff=.5, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0))], textures=[dict(extensions=dict(EXT_texture_webp=dict(source=0)), sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], images=[dict(mimeType='image/webp', bufferView=len(views) - 1)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin))])
    j['scenes'][0]['extras'] = dict(meta, traits=ntr, ressorts=rig.ressorts, echelle=float(e)); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(bin)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(bin), 0x004E4942) + bin)
    print(f.split('/')[-1], 'sommets', len(corps.P) + len(visage.P), 'triangles', len(corps.I) + len(visage.I), 'os', n, 'image', len(img) >> 10, 'Ko, total', (len(t) + len(bin)) >> 10, 'Ko')
def normales_lisses(m):
    _, k = np.unique(np.round(m.P, 3), axis=0, return_inverse=True); k = k.ravel(); A = np.zeros((k.max() + 1, 3)); np.add.at(A, k, m.N); return A[k]
