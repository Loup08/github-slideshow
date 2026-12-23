"""DOUBLE JEU — cartes libres (mode Duel) : constructeur d'architecture + cuisson Cycles (planche de lumière, sondes, ciel).
Tout se décrit en repère de jeu (x, y vers le haut, z) ; Blender reçoit (−x, z, y).
Sortie : assets/duel/<nom>.carte (gzip : en-tête JSON + tableaux), <nom>_lum.webp, <nom>_ciel.webp"""
import os, sys, json, math, struct, gzip, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from mathutils.bvhtree import BVHTree

ICI = os.path.dirname(os.path.abspath(__file__)); OUT = ICI + '/../assets'; SCR = os.environ.get('SCR', os.environ.get('DJ_WORK', '/tmp'))
INF = json.load(open(OUT + '/mat.json')); COUCHES = INF['couches']; PL = INF['planche']
T0 = time.time()
def log(*a): print('[%5.1f]' % (time.time() - T0), *a, flush=True)
def lin(h):
    c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.; return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def norm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
ECH_ = dict(pierre=.55, bois=.55, dalles=.72, quai=.8)  # motif resserré par rapport aux objets
taille = lambda m: INF['mat'][m]['t'] * ECH_.get(m, 1.) if m in INF['mat'] else 1.


class Carte:
    def __init__(s, seed=1):
        s.P = []; s.C = []; s.props = []; s.lampes = []; s.R = np.random.RandomState(seed); s.st = [(1., 0., 0., 0., 0.)]; s.spawns = []; s.pts = []; s.dens = 1.; s.k_t = 1.; s.eaux = []; s.voies = []; s.fin = True

    # ---------------------------------------------------------------- repères emboîtés
    def en(s, x=0., z=0., y=0., ry=0.):
        """with K.en(x, z, y, degrés) : tout ce qui suit est placé dans ce repère"""
        K = s
        class Ctx:
            def __enter__(q):
                a = math.radians(ry); c, n = math.cos(a), math.sin(a); C, N, X, Y, Z = K.st[-1]
                K.st.append((C * c - N * n, N * c + C * n, X + x * C + z * N, Y + y, Z - x * N + z * C))
            def __exit__(q, *a): K.st.pop()
        return Ctx()

    def pt(s, x, y, z): c, n, X, Y, Z = s.st[-1]; return (X + x * c + z * n, Y + y, Z - x * n + z * c)
    def ang(s): c, n = s.st[-1][:2]; return math.atan2(n, c)

    # ---------------------------------------------------------------- pièce générique
    def piece(s, V, N, U, T, mat, tint=0xffffff, L=None, wh=None, dens=1., lum=None):
        """U en mètres (sera divisé par la taille du motif) ; L = coordonnées en mètres dans la planche de lumière (None = détail éclairé au sommet)"""
        V = np.asarray(V, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); T = np.asarray(T, int).reshape(-1, 3); c, n, X, Y, Z = s.st[-1]
        r = lambda a: np.stack([a[:, 0] * c + a[:, 2] * n, a[:, 1], -a[:, 0] * n + a[:, 2] * c], 1)
        W = r(V) + (X, Y, Z); M = norm(r(N)); g = np.cross(W[T[:, 1]] - W[T[:, 0]], W[T[:, 2]] - W[T[:, 0]]); f = (g * M[T].sum(1)).sum(1) < 0; T = T.copy(); T[f] = T[f][:, [0, 2, 1]]
        T = T[np.linalg.norm(g, axis=1) > 1e-9]
        if not len(T): return
        U = np.asarray(U, float).reshape(-1, 2); U = np.stack([U[:, 0], -U[:, 1]], 1) / (taille(mat) * s.k_t) if mat in COUCHES else U
        s.P.append(dict(V=W, N=M, U=U, T=T, m=mat, t=lin(tint) if isinstance(tint, int) else np.array(tint, float), L=None if L is None else np.asarray(L, float).reshape(-1, 2), wh=wh, d=dens * s.dens, lum=lum))

    def col(s, x, y, z, w, h, d, ry=0., y1=None, f=1):
        """volume solide : base y, hauteur h (en z = −d/2) → y1 (en z = +d/2) ; f : 1 tout, 2 déplacements seulement, 3 balles seulement"""
        c, n = s.st[-1][:2]; a = math.radians(ry); X, Y, Z = s.pt(x, y, z); s.C.append([round(q, 3) for q in (X, Z, s.ang() + a, w / 2, d / 2, Y, Y + h, Y + (h if y1 is None else y1))] + [f])

    # ---------------------------------------------------------------- volumes de base
    def B(s, x, y, z, w, h, d, mat, t=0xffffff, b=.02, ry=0., col=1, sauf='', det=False, dens=1., rx=0., rz=0.):
        """pavé chanfreiné : centre (x, z), base y ; sauf = faces cachées parmi 'hbgdac' (haut bas gauche droite avant arrière)"""
        b = 0. if det or not s.fin else min(b, w * .3, h * .3, d * .3); H = np.array([w, h, d]) / 2; Vs, Ns, Us, Ls, Ts, whs = [], [], [], [], [], []
        ca, sa = math.cos(math.radians(ry)), math.sin(math.radians(ry)); Rx = None
        if rx or rz:
            a, q = math.radians(rx), math.radians(rz); Rx = np.array([[math.cos(q), -math.sin(q), 0], [math.sin(q), math.cos(q), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
        def tr(p):
            p = np.asarray(p, float)
            if Rx is not None: p = p @ Rx.T
            return np.stack([p[:, 0] * ca + p[:, 2] * sa, p[:, 1], -p[:, 0] * sa + p[:, 2] * ca], 1)
        o = np.array([x, y + h / 2, z]); F = {}
        for nom, ax, sg, u, v in (('h', 1, 1, 0, 2), ('b', 1, -1, 0, 2), ('g', 0, -1, 2, 1), ('d', 0, 1, 2, 1), ('a', 2, -1, 0, 1), ('c', 2, 1, 0, 1)):
            q = np.zeros((4, 3)); q[:, ax] = sg * H[ax]; e = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]); q[:, u] = e[:, 0] * (H[u] - b); q[:, v] = e[:, 1] * (H[v] - b); n = np.zeros((4, 3)); n[:, ax] = sg; F[nom] = (q, n, u, v)
            if nom in sauf: continue
            uv = np.stack([q[:, u] + o[u], q[:, v] + o[v]], 1); L = np.stack([q[:, u] + H[u], q[:, v] + H[v]], 1) - b
            Vq, Nq, Uq, Lq, Tq = [q], [n], [uv], [L], [[0, 1, 2], [0, 2, 3]]; nv = 4
            if b > .001: # chanfreins : ils prennent la lumière du bord de la face
                for k in range(4):
                    i, j = k, (k + 1) % 4; d_ = (e[i] + e[j]) / 2; ou = u if abs(d_[0]) > .5 else v; so = np.sign(d_[0] if abs(d_[0]) > .5 else d_[1])
                    nb = {(0, -1): 'g', (0, 1): 'd', (1, -1): 'b', (1, 1): 'h', (2, -1): 'a', (2, 1): 'c'}[(ou, int(so))]
                    if (ax > ou) and nb not in sauf: continue
                    p2 = q[[i, j]].copy(); p2[:, ax] = sg * (H[ax] - b); p2[:, ou] = so * H[ou]; n2 = np.zeros((2, 3)); n2[:, ou] = so
                    Vq.append(np.concatenate([q[[i, j]], p2])); Nq.append(np.concatenate([n[[i, j]], n2])); Uq.append(np.concatenate([uv[[i, j]], uv[[i, j]] + d_ * b])); Lq.append(np.concatenate([L[[i, j]], L[[i, j]]])); Tq += [[nv, nv + 1, nv + 3], [nv, nv + 3, nv + 2]]; nv += 4
                if ax == 1:
                    for k in range(4):
                        a_, b_ = q[k].copy(), q[k].copy(); a_[1] = b_[1] = sg * (H[1] - b); a_[0] = e[k][0] * H[0]; b_[2] = e[k][1] * H[2]; c_ = np.array([e[k][0], sg, e[k][1]], float) / 1.732
                        Vq.append(np.array([q[k], a_, b_])); Nq.append(np.tile(c_, (3, 1))); Uq.append(np.tile(uv[k], (3, 1))); Lq.append(np.tile(L[k], (3, 1))); Tq.append([nv, nv + 1, nv + 2]); nv += 3
            V = np.concatenate(Vq); N = np.concatenate(Nq); wh = (2 * (H[u] - b), 2 * (H[v] - b))
            s.piece(tr(V) + o, tr(N), np.concatenate(Uq), Tq, mat, t, None if det else np.concatenate(Lq), wh, dens)
        if col: s.col(x, y, z, w, h, d, ry, f=col if col is not True else 1)

    def grille(s, P, mat, t=0xffffff, det=False, dens=1., lisse=True, uv=None, inv=False):
        """surface réglée : P[i, j] = points ; une seule zone dans la planche"""
        P = np.asarray(P, float); n, m = P.shape[:2]; du = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).max(1))]; dv = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).max(0))]
        gu = np.gradient(P, axis=0) if n > 1 else 0; gv = np.gradient(P, axis=1); N = norm(np.cross(gu, gv)); N = -N if inv else N
        L = np.stack(np.meshgrid(du, dv, indexing='ij'), -1); i = np.arange(n * m).reshape(n, m); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
        s.piece(P, N, L if uv is None else uv, np.r_[np.stack([a, b, c], 1), np.stack([a, c, d], 1)], mat, t, None if det else L, (du[-1], dv[-1]), dens)

    def tour(s, x, z, prof, mat, t=0xffffff, seg=20, det=False, a0=0., a1=360., dens=1., col=0, carre=False):
        """solide de révolution : prof = [(rayon, y)…] de bas en haut"""
        A = np.radians(np.linspace(a0, a1, seg + 1)); p = np.array(prof, float)
        P = np.stack([np.stack([x + r * np.cos(A), np.full(len(A), y), z + r * np.sin(A)], 1) for r, y in p], 1)
        s.grille(P, mat, t, det, dens, inv=True)
        if col:
            r = p[:, 0].max(); y = p[:, 1].min(); h = p[:, 1].max() - y
            for a in (0, 45): s.col(x, y, z, r * 1.85 if a == 0 else r * 1.55, h, r * 1.55 if a == 0 else r * 1.85, a, f=col)

    def tige(s, a, b, r, mat, t=0xffffff, seg=6, det=True):
        """barreau entre deux points"""
        a, b = np.array(a, float), np.array(b, float); d = norm(b - a); u = norm(np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0))); v = np.cross(d, u); A = np.linspace(0, 2 * np.pi, seg + 1)
        o = np.outer(np.cos(A), u) + np.outer(np.sin(A), v); P = np.stack([a + o * r, b + o * r], 1); N = np.stack([o, o], 1); L = np.linalg.norm(b - a); i = np.arange((seg + 1) * 2).reshape(-1, 2)
        U = np.stack(np.meshgrid(A * r, [0, L], indexing='ij'), -1); T = np.r_[np.stack([i[:-1, 0], i[1:, 0], i[1:, 1]], 1), np.stack([i[:-1, 0], i[1:, 1], i[:-1, 1]], 1)]; s.piece(P, N, U, T, mat, t, None if det else U, (A[-1] * r, L))

    def cable(s, a, b, fl, r, mat, t=0x202020, n=10):
        a, b = np.array(a, float), np.array(b, float); q = [a + (b - a) * k / n - np.array([0, fl * 4 * (k / n) * (1 - k / n), 0]) for k in range(n + 1)]
        for i in range(n): s.tige(q[i], q[i + 1], r, mat, t, 4)
        return q

    def poly(s, O, eu, ev, B_, trous, mat, t=0xffffff, det=False, dens=1., n=None):
        """face plane quelconque avec trous (points en mètres dans le repère eu, ev)"""
        eu, ev = np.array(eu, float), np.array(ev, float); O = np.array(O, float); al = [B_] + list(trous); pts = np.array([p for q in al for p in q], float); T = tessellate_polygon([[Vector((p[0], p[1], 0)) for p in q] for q in al])
        V = O + pts[:, :1] * eu + pts[:, 1:] * ev; n_ = np.cross(eu, ev) if n is None else np.array(n, float); lo = pts.min(0); s.piece(V, np.tile(n_, (len(V), 1)), np.stack([V @ np.abs(eu), V @ ev], 1) if abs(eu[1]) < .1 else pts, T, mat, t, None if det else pts - lo, tuple(pts.max(0) - lo), dens)

    # ---------------------------------------------------------------- murs percés
    @staticmethod
    def trou(o):
        """ouverture (s, y, l, h[, 'arc']) → contour"""
        x, y, l, h = o[:4]
        if len(o) > 4 and o[4] == 'arc':
            r = l / 2; return [(x, y), (x + l, y), (x + l, y + h - r)] + [(x + r + r * math.cos(a), y + h - r + r * math.sin(a)) for a in np.linspace(0, np.pi, 13)[1:-1]] + [(x, y + h - r)]
        return [(x, y), (x + l, y), (x + l, y + h), (x, y + h)]

    def mur(s, xa, za, xb, zb, y, h, ep, mat, t=0xffffff, ouv=(), mi=None, ti=None, haut=True, col=1, bouts=True, dens=1., pignon=0., dos=True):
        """mur de (xa, za) à (xb, zb), épaisseur centrée ; face « avant » à droite du sens de marche ; pignon = surélévation triangulaire"""
        l = math.hypot(xb - xa, zb - za); a = -math.degrees(math.atan2(zb - za, xb - xa))
        with s.en(xa, za, y, a):
            al = [s.trou(o) for o in ouv]; B_ = [(0, 0), (l, 0), (l, h)] + ([(l / 2, h + pignon)] if pignon else []) + [(0, h)]
            # une ouverture qui touche le sol fait partie du contour
            bas = sorted([q for q in al if min(p[1] for p in q) < .01], key=lambda q: min(p[0] for p in q)); hauts = [q for q in al if q not in bas]
            if bas:
                c = [(0, 0)]
                for q in bas: k = q[2:]; c += [q[0]] + k[::-1] + [q[1]]
                B_ = c + B_[1:]
            s.poly((0, 0, ep / 2), (1, 0, 0), (0, 1, 0), B_, [q[::-1] for q in hauts], mat, t, dens=dens, n=(0, 0, 1))
            if dos: s.poly((0, 0, -ep / 2), (1, 0, 0), (0, 1, 0), B_, [q[::-1] for q in hauts], mi or mat, ti if ti is not None else t, dens=dens, n=(0, 0, -1))
            for q in al: # tableaux : l'épaisseur du mur se voit
                ouvert = q in bas; Q = np.array(q[1:] + [q[0]] if ouvert else q + [q[0]], float); g = np.stack([np.c_[Q, np.full(len(Q), ep / 2)], np.c_[Q, np.full(len(Q), -ep / 2)]], 1); du = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
                for i in range(len(Q) - 1): # arêtes vives aux angles, douces dans l'arc
                    d = norm(Q[i + 1] - Q[i]); n0 = np.array([-d[1], d[0], 0.]); V = g[i:i + 2].reshape(-1, 3); L = np.array([[0, 0], [0, ep], [du[i + 1] - du[i], 0], [du[i + 1] - du[i], ep]]); s.piece(V, np.tile(n0, (4, 1)), L, [[0, 2, 3], [0, 3, 1]], mat, t, L, (du[i + 1] - du[i], ep), dens)
            if haut and not pignon: s.piece([(0, h, ep / 2), (l, h, ep / 2), (l, h, -ep / 2), (0, h, -ep / 2)], np.tile((0, 1, 0), (4, 1)), [(0, 0), (l, 0), (l, ep), (0, ep)], [[0, 1, 2], [0, 2, 3]], mat, t, [(0, 0), (l, 0), (l, ep), (0, ep)], (l, ep), dens)
            if bouts:
                for x, n in ((0, -1), (l, 1)): s.piece([(x, 0, ep / 2), (x, h, ep / 2), (x, h, -ep / 2), (x, 0, -ep / 2)], np.tile((n, 0, 0), (4, 1)), [(0, 0), (0, h), (ep, h), (ep, 0)], [[0, 1, 2], [0, 2, 3]], mat, t, [(0, 0), (0, h), (ep, h), (ep, 0)], (ep, h), dens)
            if col:
                R = [(o[0], o[1], o[0] + o[2], o[1] + (o[3] - (o[2] * .16 if len(o) > 4 and o[4] == 'arc' else 0))) for o in ouv]; X = sorted({0, l, *[r[0] for r in R], *[r[2] for r in R]}); pr = None; L = []
                for x0, x1 in zip(X, X[1:]):
                    if x1 - x0 < .01: continue
                    m = (x0 + x1) / 2; Y = 0; col_ = []
                    for r in sorted([r for r in R if r[0] < m < r[2]], key=lambda r: r[1]):
                        if r[1] > Y + .01: col_.append((Y, r[1]))
                        Y = r[3]
                    if Y < h - .01: col_.append((Y, h))
                    if pr and pr[2] == col_: pr[1] = x1
                    else: pr = [x0, x1, col_]; L.append(pr)
                for x0, x1, c in L:
                    for y0, y1 in c: s.col((x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, ep)
                if pignon:
                    for k in range(4): w = l * (1 - (k + .5) / 4); s.col(l / 2, h + pignon * k / 4, 0, w, pignon / 4, ep)

    # ---------------------------------------------------------------- menuiseries, toits, escaliers
    def fenetre(s, xa, za, xb, zb, y, o, ep, genre='vitre', volets=None, cadre=0xd8cbb0, lum=0xffb45a):
        """garnit une ouverture du mur (mêmes repères que mur) : vitre, allumee, ouverte, porte, volets clos ; appui + linteau en pierre"""
        a = -math.degrees(math.atan2(zb - za, xb - xa)); x, yb, l, h = o[:4]; arc = len(o) > 4
        with s.en(xa, za, y, a):
            z0 = ep / 2; mil = x + l / 2
            if yb > .05: s.B(mil, yb - .09, z0 + .06, l + .28, .10, .22, 'pierre', cadre, .015, col=0, dens=.7)
            if not arc:
                s.B(mil, yb + h, z0 + .015, l + .26, .16, .07, 'pierre', cadre, .012, col=0, dens=.7, sauf='a')
                for q in (-1, 1): s.B(mil + q * (l / 2 + .065), yb, z0 + .012, .13, h, .06, 'pierre', cadre, .01, col=0, dens=.7, sauf='a')
            zf = -ep / 2 + .10
            if genre in ('vitre', 'allumee'):
                f = 'bois'; c = 0x7a5a40
                for q in (-1, 1): s.B(mil + q * (l / 2 - .03), yb, zf, .06, h, .06, f, c, .006, col=0, det=True)
                s.B(mil, yb, zf, .07, h, .07, f, c, .006, col=0, det=True)
                for q in (0, .36, .68, 1): s.B(mil, yb + q * (h - .05), zf, l, .05, .05, f, c, .005, col=0, det=True)
                P = [(x, yb, zf - .02), (x + l, yb, zf - .02), (x + l, yb + h, zf - .02), (x, yb + h, zf - .02)]
                if genre == 'vitre': s.piece(P, np.tile((0, 0, 1), (4, 1)), [(0, 0)] * 4, [[0, 1, 2], [0, 2, 3]], 'verre_noir', 0x151a20)
                else:
                    s.piece(P, np.tile((0, 0, 1), (4, 1)), [(0, 0)] * 4, [[0, 1, 2], [0, 2, 3]], 'lum', lum)
                s.col(mil, yb, zf, l, h, .1)
            if genre == 'porte':
                n = max(3, round(l / .19)); w = l / n
                for i in range(n): s.B(x + (i + .5) * w, yb, zf, w - .008, h, .07, 'bois', volets or 0x6b4630, .008, col=0, dens=.8, sauf='ab')
                for q in (.18, .5, .82): s.B(mil, yb + h * q, zf + .05, l * .92, .09, .035, 'metal', 0x2a2a2c, .006, col=0, det=True)
                s.tour(x + l * .84, zf + .09, [(.0, yb + 1.0), (.035, yb + 1.02), (.04, yb + 1.05), (.03, yb + 1.08), (0, yb + 1.09)], 'or', 0xc8a050, 8, det=True); s.col(mil, yb, zf, l, h, .14)
            if volets is not None and genre != 'porte':
                w = l / 2; clos = genre == 'volets'
                for q in (-1, 1):
                    with s.en(mil + q * (l / 2 + (0 if clos else .02)), z0 + .035, yb, 0 if clos else q * (4 + 10 * s.R.rand())):
                        cx = -q * w / 2 if clos else q * w / 2
                        for e in (-1, 1): s.B(cx + e * (w / 2 - .035), 0, 0, .07, h, .045, 'bois', volets, .006, col=0, det=True)
                        for e in (0, .5, 1): s.B(cx, e * (h - .09), 0, w - .12, .09, .042, 'bois', volets, .005, col=0, det=True)
                        m = max(4, int(h / (.085 if s.fin else .14))); P = []
                        s.B(cx, .05, -.012, w - .12, h - .1, .012, 'bois', volets, .0, col=0, det=True, sauf='gdhba')
                        for i in range(m): s.B(cx, .09 + (h - .2) * i / m, .006, w - .13, .062, .012, 'bois', volets, 0, col=0, det=True, rx=28, sauf='gdba')
                if clos: s.col(mil, yb, z0, l, h, .1)

    def toit(s, x, z, w, d, y, h, ry=0., mat='tuile', t=0xffffff, deb=.4, ep=.14, col=1, pas=.26, pig=None):
        """toit à deux pentes, faîtage selon x local ; vraies ondes de tuiles canal"""
        with s.en(x, z, y, ry):
            D = d / 2 + deb; W = w / 2 + deb * .6; k = h / (d / 2); yb = -deb * k; n = max(4, round(2 * W / pas)) * 4; X = np.linspace(-W, W, n + 1); on = .045 * np.array([0, 1, 1, 0])[np.arange(n + 1) % 4]; m = 2
            for q in (-1, 1):
                nr = np.array([0, D, q * (h - yb)]); nr = nr / np.linalg.norm(nr); Z = np.linspace(D, 0, m)
                P = np.stack([np.stack([X, yb + (D - zz) * k + ep + on * nr[1], q * zz + on * nr[2]], 1) for zz in Z], 1); s.grille(P, mat, t, inv=q < 0, dens=.9)
                s.piece([(-W, yb, q * D), (W, yb, q * D), (W, h, 0), (-W, h, 0)], np.tile(-nr, (4, 1)), [(-W, 0), (W, 0), (W, D), (-W, D)], [[0, 1, 2], [0, 2, 3]], 'bois', 0x8a6a4a, [(0, 0), (2 * W, 0), (2 * W, D), (0, D)], (2 * W, D), .4) # sous-face
                s.B(0, yb - .02, q * (D - .02), 2 * W, .17, .05, 'bois', 0x5a3c28, .008, col=0, dens=.5)
                for i in range(int(2 * W / (.7 if s.fin else 1.4)) + 1): s.B(-W + .1 + i * (.7 if s.fin else 1.4), yb - .02, q * (D - .30), .09, .12, .5, 'bois', 0x5a3c28, 0, col=0, det=True, sauf='h', rx=q * math.degrees(math.atan(k)))
                for e in (-1, 1):
                    a = (e * (W - .02), yb + ep * .5, q * D); b = (e * (W - .02), h + ep * .5, 0); s.tige(a, b, .085, mat, t, 8)
                if col: s.col(0, -.6 if not col == 9 else 0, q * D / 2, 2 * W, .6 + (yb + ep + .04 if q < 0 else h + ep + .04), D, 0, .6 + (h + ep + .04 if q < 0 else yb + ep + .04))
            r = [(-W + i * .42, h + ep) for i in range(int(2 * W / .42) + 1)]
            for i, (a, b) in enumerate(r): s.tige((a, b - .03, 0), (min(W, a + .46), b + .0, 0), .125, mat, t, 8)

    def escalier(s, x, z, y, w, h, l, ry=0., mat='pierre', t=0xffffff, n=None, joues=True, plein=True):
        """monte de y (en z = −l/2) à y + h (en z = +l/2) ; collision = rampe"""
        n = n or max(2, round(h / .19)); a = h / n; g = l / n
        with s.en(x, z, y, ry):
            for i in range(n):
                y0 = 0 if plein else max(0, i * a - .12); s.B(0, y0 if i else 0, -l / 2 + (i + .5) * g, w, (i + 1) * a - y0, g + .035, mat, t, .015, col=0, sauf='bc' if plein else 'c', dens=.8)
            s.col(0, 0 if plein else 0, 0, w, .02, l, 0, h + .02)

    def garde(s, xa, za, xb, zb, y, h=1.02, mat='metal', t=0x24262a, pas=.13, col=2, style='fer'):
        """garde-corps ajouré : on ne tombe pas, les balles passent"""
        l = math.hypot(xb - xa, zb - za); a = -math.degrees(math.atan2(zb - za, xb - xa))
        with s.en(xa, za, y, a):
            if style == 'fer':
                s.B(l / 2, h - .045, 0, l, .045, .06, mat, t, .01, col=0, det=True); s.B(l / 2, .09, 0, l, .03, .035, mat, t, 0, col=0, det=True)
                for i in range(int(l / pas) + 1): s.B(min(l, i * pas), .09, 0, .016, h - .13, .016, mat, t, 0, col=0, det=True, sauf='hb')
                for i in range(int(l / 1.6) + 2): s.B(min(l, i * 1.6), 0, 0, .045, h, .045, mat, t, .006, col=0, det=True, sauf='b')
            elif style == 'tube':
                for q in (.45, h - .03): s.tige((0, q, 0), (l, q, 0), .025, mat, t, 6)
                for i in range(int(l / 1.5) + 2): x = min(l, i * 1.5); s.tige((x, 0, 0), (x, h - .03, 0), .025, mat, t, 6)
                s.B(l / 2, 0, 0, l, .12, .012, mat, t, 0, col=0, det=True)
            elif style == 'pierre':
                s.B(l / 2, 0, 0, l, .16, .32, mat, t, .02, col=0); s.B(l / 2, h - .13, 0, l, .13, .34, mat, t, .03, col=0)
                n = max(1, int(l / .27))
                for i in range(n): s.tour((i + .5) * l / n, 0, [(.055, .16), (.06, .22), (.042, .30), (.085, .48), (.075, .60), (.04, .78), (.06, .86), (.06, h - .13)], mat, t, 7, det=True)
                for q in (0, l): s.B(q, 0, 0, .36, h + .06, .36, mat, t, .02, col=0)
            s.col(l / 2, 0, 0, l, h, .12 if style != 'pierre' else .32, f=col)

    def pose(s, nom, x, y, z, ry=0., k=1., t=None, col=1, sec=None):
        """objet de la bibliothèque du jeu (assets/objets) ; collision = sa boîte"""
        X, Y, Z = s.pt(x, y, z); s.props.append([nom, round(X, 3), round(Y, 3), round(Z, 3), round(s.ang() + math.radians(ry), 4), k, t])
        if col:
            lo, hi = boite(nom); kk = np.array(k if isinstance(k, (list, tuple)) else (k, k, k)); lo, hi = lo * kk, hi * kk; c = (lo + hi) / 2; e = hi - lo; a = math.radians(ry); r = .92
            s.col(x + c[0] * math.cos(a) + c[2] * math.sin(a), y + max(0, lo[1]), z - c[0] * math.sin(a) + c[2] * math.cos(a), e[0] * r, hi[1] - max(0, lo[1]), e[2] * r, ry, f=col)

    def lampe(s, x, y, z, c=0xffb060, e=60., r=.12, halo=1.):
        X, Y, Z = s.pt(x, y, z); s.lampes.append((X, Y, Z, c, e, r, halo))

    def image(s, case, x, y, z, w, h, ry=0., k='planche', t=0xffffff):
        """panneau imprimé tourné vers +z local"""
        a, b, c, d = PL[case]; e = 1 / 2048
        with s.en(x, z, y, ry): s.piece([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, 0), (-w / 2, h, 0)], np.tile((0, 0, 1), (4, 1)), [(a + e, b + d - e), (a + c - e, b + d - e), (a + c - e, b + e), (a + e, b + e)], [[0, 1, 2], [0, 2, 3]], k, t)


# -------------------------------------------------------------------- bibliothèque d'objets (pour les ombres et les boîtes)
_OB = None
def objets():
    global _OB
    if _OB is None:
        d = open(OUT + '/objets.glb', 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]; _OB = {}; F = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
        def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return np.frombuffer(B, F[a['componentType']], a['count'] * K[a['type']], v.get('byteOffset', 0)).reshape(a['count'], -1)
        for q in J['nodes']:
            if 'mesh' not in q: continue
            _OB[q['name']] = [(J['materials'][p['material']]['name'], acc(p['attributes']['POSITION']).astype(float), acc(p['indices']).reshape(-1, 3).astype(int), acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else None, (acc(p['attributes']['COLOR_0'])[:, :3] / 255.) ** 2 if 'COLOR_0' in p['attributes'] else None) for p in J['meshes'][q['mesh']]['primitives']]
    return _OB
def boite(n): L = objets()[n]; return np.min([p[1].min(0) for p in L], 0), np.max([p[1].max(0) for p in L], 0)


# -------------------------------------------------------------------- rangement des zones dans la planche
def range_(P, S, marge=2):
    L = [i for i, p in enumerate(P) if p['L'] is not None]; w0 = np.array([P[i]['wh'][0] * P[i]['d'] for i in L]); h0 = np.array([P[i]['wh'][1] * P[i]['d'] for i in L]); tourne = h0 > w0; w_ = np.where(tourne, h0, w0); h_ = np.where(tourne, w0, h0)
    def essai(k, place=False):
        W = np.maximum(2, np.ceil(w_ * k)).astype(int) + marge; H = np.maximum(2, np.ceil(h_ * k)).astype(int) + marge
        if W.max() > S: return None
        o = np.lexsort((-W, -H)); et = []; y = 0; pos = np.zeros((len(L), 2), int) # étagères, dernière place libre dont la hauteur convient
        for i in o:
            for e in et:
                if e[2] >= W[i] and e[1] >= H[i] and e[1] <= H[i] * 1.6 + 6: pos[i] = (S - e[2], e[0]); e[2] -= W[i]; break
            else:
                if y + H[i] > S: return None
                et.append([y, H[i], S - W[i]]); pos[i] = (0, y); y += H[i]
        return pos, W, H
    a, b = 1., 400.
    for _ in range(16):
        m = (a + b) / 2
        if essai(m): a = m
        else: b = m
    pos, W, H = essai(a); log('planche : %.1f texels/m, %d zones' % (a, len(L)))
    for j, i in enumerate(L):
        p = P[i]; l = p['L'][:, ::-1] if tourne[j] else p['L']; wh = np.maximum(1e-6, np.array([w_[j], h_[j]]) / p['d']); n = np.array([W[j], H[j]]) - marge
        p['uv1'] = (pos[j] + marge / 2 + .5 + l / wh * (n - 1)) / S
    return a


# -------------------------------------------------------------------- scène Blender
yb = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], 1)
def maille(nom, V, T, mi, mats, uvs=()):
    me = bpy.data.meshes.new(nom); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(len(T) * 3); me.loops.foreach_set('vertex_index', T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, len(T) * 3, 3, dtype=np.int32))
    for n, U in uvs: l = me.uv_layers.new(name=n); l.data.foreach_set('uv', U[T.ravel()].astype(np.float32).ravel())
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set('material_index', mi.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.update(); me.validate(); o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); return o
def normales(o, N): o.data.normals_split_custom_set_from_vertices(yb(N).astype(np.float32).tolist())

_mt = {}
def matiere(slot, t=(1, 1, 1), tex=False):
    """couleur moyenne (cuisson) ou vraie texture (aperçu)"""
    k = (slot, tuple(np.round(t, 2)), tex)
    if k in _mt: return _mt[k]
    m = _mt[k] = bpy.data.materials.new(slot); m.use_nodes = True; N = m.node_tree; b = N.nodes['Principled BSDF']; t = np.array(t); b.inputs['Roughness'].default_value = .8
    if slot in ('lum',): b.inputs['Emission Color'].default_value = (*t, 1); b.inputs['Emission Strength'].default_value = 2.; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    elif slot in INF['mat']:
        a = np.array(INF['mat'][slot]['a']) * t; b.inputs['Base Color'].default_value = (*a, 1)
        if tex: q = N.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(f'{OUT}/mat/{slot}_c.webp', check_existing=True); x = N.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*t, 1); N.links.new(q.outputs[0], x.inputs[6]); N.links.new(x.outputs[2], b.inputs['Base Color'])
    elif slot in ('feuilles', 'planche', 'tableaux', 'ecran'):
        q = N.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(f'{OUT}/mat/{"planche" if slot == "ecran" else slot}.webp', check_existing=True); N.links.new(q.outputs[0], b.inputs['Base Color'])
        if slot == 'feuilles': N.links.new(q.outputs[1], b.inputs['Alpha'])
        if slot == 'ecran': N.links.new(q.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.5
    elif slot == 'verre': b.inputs['Alpha'].default_value = .2
    else: b.inputs['Base Color'].default_value = (*(t * .6), 1); b.inputs['Roughness'].default_value = .2
    return m


def assemble(P):
    n = np.cumsum([0] + [len(p['V']) for p in P]); V = np.concatenate([p['V'] for p in P]); N = np.concatenate([p['N'] for p in P]); T = np.concatenate([p['T'] + n[i] for i, p in enumerate(P)]); ip = np.repeat(np.arange(len(P)), [len(p['T']) for p in P]); return V, N, T, ip, n


class Scene:
    def __init__(s, K, monde, soleil=None, tex=False, cpu=4):
        bpy.ops.wm.read_factory_settings(use_empty=True); _mt.clear(); s.K = K; sc = s.sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.max_bounces = 4; c.diffuse_bounces = 4; c.glossy_bounces = 1; c.transparent_max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; sc.render.threads_mode = 'FIXED'; sc.render.threads = cpu; sc.view_settings.view_transform = 'AgX'
        lm = [p for p in K.P if p['L'] is not None]; de = [p for p in K.P if p['L'] is None]; s.lm, s.de = lm, de
        def pose_(nom, P, uv1):
            V, N, T, ip, n = assemble(P); ml = []; idx = {}; mi = np.zeros(len(P), int)
            for i, p in enumerate(P):
                k = (p['m'], tuple(np.round(p['t'], 2)))
                if k not in idx: idx[k] = len(ml); ml.append(matiere(p['m'], p['t'], tex))
                mi[i] = idx[k]
            U = np.concatenate([p['U'] for p in P]); U = np.stack([U[:, 0], 1 - U[:, 1]], 1); uvs = [('UVMap', U)]
            if uv1: uvs.append(('lum', np.concatenate([p['uv1'] for p in P])))
            o = maille(nom, yb(V), T, mi[ip], ml, uvs); normales(o, N); return o
        s.olm = pose_('lm', lm, 'uv1' in lm[0]); s.ode = pose_('detail', de, False) if de else None
        s.obj = []; md = {}
        for nom, x, y, z, ry, k, t in K.props: # objets : ombres portées et rebonds
            if nom not in md:
                L = objets()[nom]; P = [dict(V=p[1], N=p[1] * 0 + (0, 1, 0), T=p[2]) for p in L]; V, _, T, ip, n = assemble(P); U = np.concatenate([p[3] if p[3] is not None else np.zeros((len(p[1]), 2)) for p in L]); ml = [matiere('lum', lin(int(p[0][4:], 16))) if p[0].startswith('lum_') else matiere(p[0], p[4].mean(0) if p[4] is not None else (1, 1, 1), tex) for p in L]
                q = maille(nom, yb(V), T, ip, ml, [('UVMap', np.stack([U[:, 0], 1 - U[:, 1]], 1))]); md[nom] = q.data; bpy.data.objects.remove(q)
            q = bpy.data.objects.new(nom, md[nom]); sc.collection.objects.link(q); q.location = (-x, z, y); q.rotation_euler = (0, 0, ry); kk = k if isinstance(k, (list, tuple)) else (k,) * 3; q.scale = (kk[0], kk[2], kk[1]); s.obj.append(q)
        for x, y, z, c, e, r, _ in K.lampes:
            l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = lin(c); l.shadow_soft_size = r; q = bpy.data.objects.new('l', l); q.location = (-x, z, y); sc.collection.objects.link(q)
        w = sc.world = bpy.data.worlds.new('ciel'); w.use_nodes = True; monde(w.node_tree)
        if soleil:
            (dx, dy, dz), c, e, a = soleil; l = bpy.data.lights.new('soleil', 'SUN'); l.energy = e; l.color = c if not isinstance(c, int) else lin(c); l.angle = math.radians(a); q = bpy.data.objects.new('soleil', l); q.rotation_euler = Vector((-dx, dz, dy)).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(q)

    def cam(s, p, vers, fov=74, pano=False):
        if not getattr(s, 'c', None): s.c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.sc.collection.objects.link(s.c); s.sc.camera = s.c
        s.c.location = (-p[0], p[2], p[1]); v = Vector((-vers[0], vers[2], vers[1])) - Vector(s.c.location); s.c.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler(); s.c.data.sensor_fit = 'VERTICAL'; s.c.data.angle = math.radians(fov); s.c.data.clip_end = 5000

    def vue(s, f, p, vers, fov=74, res=(960, 540), ech=12, expo=0.):
        s.cam(p, vers, fov); r = s.sc.render; r.resolution_x, r.resolution_y = res; r.resolution_percentage = 100; s.sc.cycles.samples = ech; s.sc.cycles.use_denoising = True; s.sc.view_settings.exposure = expo; r.filepath = f; r.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)

    # ------------------------------------------------------------ cuissons
    def cuit(s, o, S, ech, genre='DIFFUSE', nom='b', cible='IMAGE_TEXTURES'):
        for q in bpy.context.selected_objects: q.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o; s.sc.cycles.samples = ech; s.sc.cycles.use_denoising = False; b = s.sc.render.bake; b.target = cible; b.margin = 2; b.margin_type = 'EXTEND'; b.use_clear = True
        if cible == 'IMAGE_TEXTURES':
            im = bpy.data.images.new(nom, S[0], S[1], float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
            for m in o.data.materials:
                q = m.node_tree.nodes.get('cuit') or m.node_tree.nodes.new('ShaderNodeTexImage'); q.name = 'cuit'; q.image = im; m.node_tree.nodes.active = q
            o.data.uv_layers.active = o.data.uv_layers['lum']
        kw = dict(type=genre, target=cible)
        if genre == 'DIFFUSE': kw['pass_filter'] = {'DIRECT', 'INDIRECT'}
        bpy.ops.object.bake(**kw)
        if cible == 'IMAGE_TEXTURES': a = np.empty(S[0] * S[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(S[1], S[0], 4)

    def bvh(s):
        P = s.K.P; V, N, T, ip, n = assemble([p for p in P if p['m'] not in ('verre', 'lum')]); return BVHTree.FromPolygons(V.tolist(), T.tolist())


def crasse(tree_mat, force=1., bas=(.55, .5, .42), mousse=(.42, .47, .30), neige=False):
    """matière d'usure cuite à part : coulures, salissures au pied des murs, mousse sur le dessus"""
    m = bpy.data.materials.new('crasse'); m.use_nodes = True; N = m.node_tree; N.nodes.clear(); L = N.links; n = N.nodes.new
    out = n('ShaderNodeOutputMaterial'); em = n('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0]); g = n('ShaderNodeNewGeometry'); sp = n('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], sp.inputs[0]); sn = n('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sn.inputs[0])
    def bruit(sc, det=5, ech=(1, 1, 1), rug=.6):
        mp = n('ShaderNodeVectorMath'); mp.operation = 'MULTIPLY'; L.new(g.outputs['Position'], mp.inputs[0]); mp.inputs[1].default_value = ech; q = n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc; q.inputs['Detail'].default_value = det; q.inputs['Roughness'].default_value = rug; L.new(mp.outputs[0], q.inputs['Vector']); return q.outputs[0]
    def rampe(v, a, b, y0=0., y1=1.): q = n('ShaderNodeMapRange'); q.inputs[1].default_value = a; q.inputs[2].default_value = b; q.inputs[3].default_value = y0; q.inputs[4].default_value = y1; L.new(v, q.inputs[0]); return q.outputs[0]
    def op(o, a, b): q = n('ShaderNodeMath'); q.operation = o; [L.new(x, q.inputs[i]) if hasattr(x, 'links') else setattr(q.inputs[i], 'default_value', x) for i, x in enumerate((a, b))]; return q.outputs[0]
    def mel(f, a, b):
        q = n('ShaderNodeMix'); q.data_type = 'RGBA'; L.new(f, q.inputs[0])
        for i, x in ((6, a), (7, b)):
            if hasattr(x, 'links'): L.new(x, q.inputs[i])
            else: q.inputs[i].default_value = (*x, 1)
        return q.outputs[2]
    vert = rampe(op('ABSOLUTE', sn.outputs[2], 0), .3, .7, 1, 0); gros = bruit(.35, 6); fin = bruit(3.2, 6); coul = bruit(2.4, 4, (1, 1, .09), .7); dessus = rampe(sn.outputs[2], .55, .9)
    c = mel(rampe(gros, .35, .7), (1, 1, 1), (.80, .78, .75)); c = mel(op('MULTIPLY', op('MULTIPLY', rampe(coul, .52, .72), vert), .55 * force), c, bas)
    pied = op('MULTIPLY', op('MULTIPLY', rampe(op('ADD', sp.outputs[2], op('MULTIPLY', fin, -1.1)), .55, -.4), vert), .75 * force); c = mel(pied, c, bas)
    if mousse: c = mel(op('MULTIPLY', op('MULTIPLY', rampe(bruit(.8, 7), .54, .68), rampe(fin, .4, .6)), op('MULTIPLY', dessus, .6 * force)), c, mousse)
    ao = n('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .5; ao.samples = 8; c = mel(op('MULTIPLY', rampe(ao.outputs[1], .75, .25), .45 * force), c, tuple(x * .7 for x in bas)); L.new(c, em.inputs[0]); return m


def code(x): return np.sqrt(np.clip(1.004 * x / (1 + x), 0, 1)) # inverse de irr² / (1,004 − irr²)


def exporte(nom, K, monde, soleil, theme, S=2048, ech=128, cell=1.5, hs=(1.3, 8.), sale=None, cpu=4, rapide=False):
    from PIL import Image
    json.dumps([K.props, K.C, K.lampes, K.spawns, K.pts, K.eaux], default=lambda v: v.item()) # échoue tout de suite plutôt qu'après la cuisson
    for p in K.P: assert np.abs(p['V'] - p['V'].mean(0)).max() < 55, ('pièce trop grande', p['m'], p['V'].min(0), p['V'].max(0))
    V = np.concatenate([p['V'] for p in K.P]); dedans = theme.get('zone'); x0, z0, x1, z1 = dedans; W = math.ceil((x1 - x0) / cell); H = math.ceil((z1 - z0) / cell); range_(K.P, S); sc = Scene(K, monde, soleil, cpu=cpu); log('scène', len(V), 'sommets', len(K.props), 'objets')
    # --- sondes : six petites facettes par point
    dirs = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float); nz = 2; pts = np.array([[x0 + (i + .5) * cell, h, z0 + (j + .5) * cell] for h in hs for j in range(H) for i in range(W)]); t = sc.bvh(); ok = np.ones(len(pts), bool)
    for i, p in enumerate(pts): # un point enfermé dans un mur voit des faces arrière
        k = 0
        for d in dirs[[0, 1, 4, 5, 2]]:
            hit = t.ray_cast(Vector(p), Vector(d), 60)
            if hit[0] is not None and Vector(d).dot(hit[1]) > 0: k += 1
        ok[i] = k < 2
    e = .012; Q = []; UVq = []; Tq = []; PW = 256; n = len(pts) * 6; PH = math.ceil(n / PW)
    a = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]], float); idx = np.arange(n); base = np.repeat(pts, 6, 0); D = np.tile(dirs, (len(pts), 1)); u = np.where(np.abs(D[:, 1:2]) > .5, [[1., 0, 0]], [[0., 1, 0]]); v = np.cross(D, u)
    vs = (base + D * .015)[:, None] + a[None, :, :1] * e * u[:, None] + a[None, :, 1:] * e * v[:, None]; uv = (np.stack([idx % PW, idx // PW], 1)[:, None] + .5 + a[None] * .55) / (PW, PH); tq = np.array([[0, 1, 2], [0, 2, 3]])[None] + idx[:, None, None] * 4
    # orientation des facettes
    g = np.cross(vs[:, 1] - vs[:, 0], vs[:, 2] - vs[:, 0]); f = (g * D).sum(1) < 0; tq[f] = tq[f][:, :, [0, 2, 1]]; os_ = maille('sondes', yb(vs.reshape(-1, 3)), tq.reshape(-1, 3), np.zeros(n * 2, int), [matiere('platre', (1.001, 1, 1))], [('lum', uv.reshape(-1, 2))])
    for q in ('visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission'): setattr(os_, q, False)
    R = sc.cuit(os_, (PW, PH), 64 if rapide else 384)[..., :3].reshape(-1, 3)[:n].reshape(len(pts), 6, 3).astype(float); log('sondes', len(pts), 'dont murées', int((~ok).sum())); bpy.data.objects.remove(os_)
    sh = np.zeros((len(pts), 4, 3)); sh[:, 0] = R.mean(1); sh[:, 1] = (R[:, 0] - R[:, 1]) / 2; sh[:, 2] = (R[:, 2] - R[:, 3]) / 2; sh[:, 3] = (R[:, 4] - R[:, 5]) / 2
    G = sh.reshape(nz, H, W, 4, 3); O = ok.reshape(nz, H, W)
    from scipy.ndimage import distance_transform_edt as edt
    for l in range(nz):
        if not O[l].all(): i = edt(~O[l], return_distances=False, return_indices=True); G[l] = G[l][i[0], i[1]]
    son = np.zeros((nz * H, 4 * W, 4), np.float16)
    for l in range(nz):
        for k in range(4): son[l * H:(l + 1) * H, k * W:(k + 1) * W, :3] = G[l, :, :, k]
    def sonde(p, nn):
        fx = np.clip((p[:, 0] - x0) / cell - .5, 0, W - 1.001); fz = np.clip((p[:, 2] - z0) / cell - .5, 0, H - 1.001); i, j = fx.astype(int), fz.astype(int); a, b = (fx - i)[:, None, None], (fz - j)[:, None, None]; k = np.clip((p[:, 1] - hs[0]) / (hs[1] - hs[0]), 0, 1)[:, None, None]; i1 = np.minimum(i + 1, W - 1); j1 = np.minimum(j + 1, H - 1)
        q = lambda l: (G[l, j, i] * (1 - a) + G[l, j, i1] * a) * (1 - b) + (G[l, j1, i] * (1 - a) + G[l, j1, i1] * a) * b; s = q(0) * (1 - k) + q(1) * k; return np.maximum(s[:, 0] + nn[:, :1] * s[:, 1] + nn[:, 1:2] * s[:, 2] + nn[:, 2:] * s[:, 3], s[:, 0] * .16)
    # --- détails : lumière au sommet, rapportée à la sonde
    if sc.ode:
        me = sc.ode.data; ca = me.color_attributes.new('cuit', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ca; me.attributes.active_color = ca; sc.cuit(sc.ode, None, 24 if rapide else 160, cible='VERTEX_COLORS'); a = np.empty(len(me.loops) * 4, np.float32); ca.data.foreach_get('color', a); a = a.reshape(-1, 4)[:, :3]; li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
        nv = len(me.vertices); E_ = np.stack([np.bincount(li, a[:, c], nv) for c in range(3)], 1) / np.maximum(1, np.bincount(li, minlength=nv))[:, None]; Vd, Nd = np.concatenate([p['V'] for p in sc.de]), np.concatenate([p['N'] for p in sc.de]); k = np.clip(E_ / np.maximum(sonde(Vd, Nd), 1e-3), .12, 1.6); o = 0
        for p in sc.de: p['e'] = k[o:o + len(p['V'])]; o += len(p['V'])
        log('détails', nv)
    # --- planche de lumière, puis usure
    im = sc.cuit(sc.olm, (S, S), 8 if rapide else ech); log('planche cuite'); cr = crasse(None, **(sale or {})); sc.olm.data.materials.clear(); sc.olm.data.materials.append(cr); sc.olm.data.polygons.foreach_set('material_index', np.zeros(len(sc.olm.data.polygons), np.int32)); us = sc.cuit(sc.olm, (S, S), 8 if rapide else 24, 'EMIT'); log('usure cuite')
    a = im[..., :3].astype(float); from scipy.ndimage import median_filter
    lu = a.mean(2); md = median_filter(lu, 3); f = np.abs(lu - md) > .5 * md + .02; k = np.where(f, md / np.maximum(lu, 1e-5), 1); a *= k[..., None] # points brûlés
    a *= np.where(us[..., 3:] > .5, us[..., :3], 1); a = np.maximum(a, 0); dit = (np.random.RandomState(0).rand(S, S, 1) - .5) / 255
    os.makedirs(OUT + '/duel', exist_ok=True); b = np.clip(code(a) + dit, 0, 1); Image.fromarray((b * 255 + .5).astype(np.uint8)).save(f'{OUT}/duel/{nom}_lum.webp', quality=88, method=6)
    ecrit(nom, K, dict(W=W, H=H, cell=cell, hs=hs, sonde=son), theme); log('écrit', os.path.getsize(f'{OUT}/duel/{nom}.carte') // 1024, 'Ko +', os.path.getsize(f'{OUT}/duel/{nom}_lum.webp') // 1024, 'Ko'); return sc


def ecrit(nom, K, S, th):
    """en-tête + maillages rangés par matière et par carré de 24 m, décalés pour que la zone commence en (0, 0)"""
    x0, z0, x1, z1 = th['zone']; dec = np.array([-x0, 0, -z0]); B = bytearray(); J = dict(nom=nom, mail=[], W=S['W'], H=S['H'], cell=S['cell'], hs=list(S['hs']), zone=[x1 - x0, z1 - z0], objets=[], col=[], theme={k: v for k, v in th.items() if k != 'zone'})
    def met(a):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(np.ascontiguousarray(a).tobytes()); return [o, int(a.size)]
    J['sonde'] = met(S['sonde']); G = {}
    for p in K.P:
        c = p['V'].mean(0) + dec; k = 'lm' if p['L'] is not None else ('lum' if p['m'] == 'lum' else p['m'] if p['m'] in ('planche', 'ecran', 'tableaux', 'feuilles', 'verre') else 'couches'); G.setdefault((k, int(c[0] // 24), int(c[2] // 24)), []).append(p)
    nt = 0
    for (k, i, j), L in sorted(G.items()):
        V, N, T, ip, n = assemble(L); V = V + dec; o = np.array([(i + .5) * 24, 0, (j + .5) * 24]); q = np.round((V - o) * 400); nv = len(V); m = dict(k=k, o=[float(v) for v in o], nv=nv)
        assert np.abs(q).max() < 32767, (k, i, j, np.abs(q).max() / 400)
        P4 = np.zeros((nv, 4), np.int16); P4[:, :3] = q; N4 = np.zeros((nv, 4), np.int8); N4[:, :3] = np.round(norm(N) * 127); U = np.concatenate([p['U'] - np.floor(p['U'].min(0)) if p['m'] in COUCHES else p['U'] for p in L]); m['p'] = met(P4); m['n'] = met(N4); m['u'] = met((np.round(U * 2048) / 2048).astype(np.float32))
        co = np.concatenate([np.full(len(p['V']), COUCHES.index(p['m']) if p['m'] in COUCHES else len(COUCHES), np.uint8) for p in L]); C = np.concatenate([np.tile(p['t'], (len(p['V']), 1)) * p.get('e', 1.) for p in L])
        if k == 'lum': C = C * 2.
        m['c'] = met(np.concatenate([C, np.ones((nv, 1))], 1).astype(np.float32) if k == 'lum' else (np.clip(np.c_[C, np.ones(nv)], 0, 1) * 255 + .5).astype(np.uint8)); m['i'] = met(T.astype(np.uint16 if nv < 65536 else np.uint32).ravel()); m['g'] = 0 if nv < 65536 else 1; nt += len(T)
        if k in ('lm', 'couches'): m['k2'] = met(co)
        if k == 'lm': l = np.concatenate([p['uv1'] for p in L]); m['l'] = met(np.round(np.clip(l, 0, 1) * 65535).astype(np.uint16))
        J['mail'].append(m)
    for o in K.props: J['objets'].append([o[0], round(o[1] + dec[0], 3), o[2], round(o[3] + dec[2], 3), *o[4:]])
    for c in K.C: J['col'].append([round(c[0] + dec[0], 3), round(c[1] + dec[2], 3), *c[2:]])
    J['lampes'] = [[round(l[0] + dec[0], 2), round(l[1], 2), round(l[2] + dec[2], 2), l[3], l[6]] for l in K.lampes]; J['departs'] = [[[round(q[0] + dec[0], 2), round(q[1], 2), round(q[2] + dec[2], 2), round(q[3], 3)] for q in s] for s in K.spawns]; J['postes'] = [[round(q[0] + dec[0], 2), round(q[1], 2), round(q[2] + dec[2], 2), *q[3:]] for q in K.pts]; J['voies'] = [[[round(q[0] + dec[0], 2), round(q[1], 2), round(q[2] + dec[2], 2)] for q in v] for v in K.voies]; J['eaux'] = [[round(e[0] + dec[0], 2), e[1], round(e[2] + dec[2], 2), *e[3:]] for e in K.eaux]
    if getattr(K, 'relief', None): X, Z = np.meshgrid(np.arange(x0, x1 + .5), np.arange(z0, z1 + .5)); J['relief'] = dict(h=met(np.round(K.relief(X, Z) * 200).astype(np.int16)), nx=X.shape[1], nz=X.shape[0])
    j = json.dumps(J, separators=(',', ':'), default=lambda v: v.item()).encode(); j += b' ' * (-len(j) % 4); os.makedirs(OUT + '/duel', exist_ok=True); open(f'{OUT}/duel/{nom}.carte', 'wb').write(gzip.compress(struct.pack('<I', len(j)) + j + bytes(B), 9)); log('triangles', nt, 'volumes', len(K.C), 'maillages', len(J['mail']))


def ciel(nom, monde, decor, S=4096, bas=-12., haut=78., ech=48, expo=1., cpu=4, soleil=None):
    """panorama lointain : ciel + paysage modélisé, vu du centre de la carte ; bandes verticales de bas à haut (degrés)"""
    from PIL import Image
    K = Carte(); K.B(0, -400, 0, .1, .1, .1, 'beton', col=0); s = Scene.__new__(Scene); bpy.ops.wm.read_factory_settings(use_empty=True); _mt.clear(); sc = s.sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = cpu; sc.cycles.max_bounces = 3; w = sc.world = bpy.data.worlds.new('c'); w.use_nodes = True; monde(w.node_tree); decor()
    if soleil:
        (dx, dy, dz), c, e, a = soleil; l = bpy.data.lights.new('soleil', 'SUN'); l.energy = e; l.color = lin(c); l.angle = math.radians(a); q = bpy.data.objects.new('soleil', l); q.rotation_euler = Vector((-dx, dz, dy)).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(q)
    c = bpy.data.cameras.new('pano'); o = bpy.data.objects.new('pano', c); sc.collection.objects.link(o); sc.camera = o; c.type = 'PANO'; c.clip_end = 20000; c.panorama_type = 'EQUIRECTANGULAR'; c.latitude_min = math.radians(bas); c.latitude_max = math.radians(haut); c.longitude_min = -math.pi; c.longitude_max = math.pi
    o.location = (0, 0, 6); o.rotation_euler = (math.radians(90), 0, 0); r = sc.render; r.resolution_x = S; r.resolution_y = round(S * (haut - bas) / 360); r.resolution_percentage = 100; sc.cycles.samples = ech; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Raw'; r.image_settings.file_format = 'OPEN_EXR'; f = SCR + '/ciel_' + nom + '.exr'; r.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3] * expo; b = np.clip(code(np.maximum(a, 0)) + (np.random.RandomState(1).rand(*a.shape[:2], 1) - .5) / 255, 0, 1); Image.fromarray((b * 255 + .5).astype(np.uint8)).save(f'{OUT}/duel/{nom}_ciel.webp', quality=86, method=6); log('ciel', a.shape, float(a.mean()), os.path.getsize(f'{OUT}/duel/{nom}_ciel.webp') // 1024, 'Ko')
