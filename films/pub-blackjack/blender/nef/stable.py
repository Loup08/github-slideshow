"""Calme le scintillement : python stable.py <images> <sortie> plan[_g]:a:b[:coupe,coupe] … [--r 3]
Chaque image est fusionnée avec ses voisines, recalées en suivant le mouvement ; ce qui ne se recale pas (objet caché, reflet qui file) garde l'image d'origine."""
import sys, os, numpy as np, cv2
A = sys.argv[1:]; IM, OUT = A[:2]; opt = lambda n, d: A[A.index(n) + 1] if n in A else d
RAY = int(opt('--r', 3)); PL = [a for a in A[2:] if ':' in a]; os.makedirs(OUT, exist_ok=True); cv2.setNumThreads(int(opt('--fils', 4)))
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setUseSpatialPropagation(True); dis.setFinestScale(1)
def lire(p, i): return cv2.imread(f'{IM}/{p}_{i:04d}.png').astype(np.float32)
fl = lambda x, s: cv2.GaussianBlur(x, (0, 0), s)
gris = lambda x: fl(cv2.cvtColor(np.clip(255 * (x / 255) ** .7, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY), .9)
FL = {}   # flux déjà calculés : (de, vers)
def flux(G, a, b):
    if (a, b) not in FL: FL[a, b] = dis.calc(G[a], G[b], None)
    return FL[a, b]
def stabilise(X, G, k, i0, i1, REF=None):   # REF : images déjà calmées (2e passage), qui servent de repère
    B = X[k]; R_ = REF[k] if REF else B; h, w = B.shape[:2]; gy, gx = np.mgrid[0:h, 0:w].astype(np.float32); Bf = fl(R_, 1.6)
    p0 = .55 if REF else 1.; S = B * p0; P = np.full((h, w, 1), p0, np.float32)
    et = np.sqrt(np.maximum(fl(B * B, 2.) - fl(B, 2.) ** 2, 0)).mean(-1)   # variété locale : tolérance plus large là où il y a du détail
    for j in range(max(i0, k - RAY), min(i1, k + RAY + 1)):
        if j == k: continue
        f = flux(G, k, j); b = flux(G, j, k); mx, my = gx + f[..., 0], gy + f[..., 1]; W = cv2.remap(X[j], mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); W = np.clip(W, 0, 255)
        bb = cv2.remap(b, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); e = np.hypot(*(np.moveaxis(f + bb, -1, 0))); v = np.hypot(f[..., 0], f[..., 1])
        c = np.exp(-(e / (1. + .08 * v)) ** 2); d = np.abs(fl(W, 1.6) - Bf).max(-1); c = c * np.exp(-(d / (11 + .75 * et)) ** 2); c[(mx < 0) | (my < 0) | (mx > w - 1) | (my > h - 1)] = 0
        c = cv2.erode(c, np.ones((3, 3), np.uint8)); c = fl(c, 1.)[..., None] * (1 - .12 * (abs(j - k) - 1)); S += W * c; P += c
    for q in [q for q in FL if min(q) <= k - RAY]: del FL[q]
    return S / P, P
if __name__ == '__main__':
    for x in PL:
        q = x.split(':'); p, a, b = q[0], int(q[1]), int(q[2]); C = [a] + [int(c) for c in q[3].split(',')] * 1 + [b] if len(q) > 3 else [a, b]
        d_, f_ = (int(opt('--de', a)), int(opt('--a', b)))
        for i0, i1 in zip(C, C[1:]):   # deux passages : le second suit le mouvement sur des images déjà calmes
            u0, u1 = max(i0, d_ - RAY), min(i1, f_ + RAY)
            if u0 >= u1 or d_ >= i1 or f_ <= i0: continue
            v0, v1 = max(i0, u0 - RAY), min(i1, u1 + RAY); X = {j: lire(p, j) for j in range(v0, v1)}; G = {j: gris(X[j]) for j in X}
            FL.clear(); Y = {k: stabilise(X, G, k, i0 if i0 > v0 else v0, i1 if i1 < v1 else v1)[0] for k in range(u0, u1)}; FL.clear(); G2 = {j: gris(Y[j]) for j in Y}; XX = {j: X[j] for j in Y}
            for k in range(max(i0, d_), min(i1, f_)): Z, P = stabilise(XX, G2, k, u0, u1, Y); cv2.imwrite(f'{OUT}/{p}_{k:04d}.png', np.clip(Z + .5, 0, 255).astype(np.uint8))
        print(p, d_, f_, C, 'fusion moyenne', round(float(P.mean()), 1), flush=True)
