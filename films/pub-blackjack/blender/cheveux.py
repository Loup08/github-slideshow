"""De vrais cheveux : des mèches tracées sur la coiffure, dans le sens du peigné lu dans sa texture.  brins(P, N, T, uv, image) → points attachés à la surface (triangle, barycentriques, écart)."""
import numpy as np
def flou(a, r):
    for ax in (0, 1):
        for _ in range(3): c = np.cumsum(np.concatenate([np.take(a, [0], ax).repeat(r + 1, ax), a, np.take(a, [-1], ax).repeat(r, ax)], ax), ax); n = a.shape[ax]; a = (np.take(c, np.arange(n) + 2 * r + 1, ax) - np.take(c, np.arange(n), ax)) / (2 * r + 1)
    return a
def sens(rgba, n=512):
    """orientation des cheveux dans la texture : vecteur double (cos 2a, sin 2a) ; ligne 0 en bas"""
    g = rgba[..., :3].mean(-1); s = g.shape[0] // n; g = g[:n * s, :n * s].reshape(n, s, n, s).mean((1, 3)); al = rgba[:n * s, :n * s, 3].reshape(n, s, n, s).mean((1, 3)); gy, gx = np.gradient(g); w = al > .5; w = (flou(w.astype(np.float32), 1) > .98); gx, gy = gx * w, gy * w; r = 5
    J = [flou(x, r) for x in (gx * gx, gy * gy, gx * gy)]; c, d = J[0] - J[1], 2 * J[2]; m = np.hypot(c, d) + 1e-9; return np.stack([-c / m, -d / m], -1), al
def brins(P, N, T, uv, rgba, nb=14000, pts=12, lon=(.05, .13), ep=.0055, graine=1):
    g = np.random.default_rng(graine); D, al = sens(rgba); n = D.shape[0]; A, B, C = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; E1, E2 = B - A, C - A; ar = np.linalg.norm(np.cross(E1, E2), axis=1)
    U1, U2 = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]; det = U1[:, 0] * U2[:, 1] - U1[:, 1] * U2[:, 0]; det = np.where(np.abs(det) < 1e-10, 1e-10, det)
    _, w = np.unique(np.round(P * 20000).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); key = {}; nxt = -np.ones((len(T), 3), int)   # voisins : arête opposée au sommet k
    for t in range(len(T)):
        a = w[T[t]]
        for k in range(3):
            e = tuple(sorted((a[(k + 1) % 3], a[(k + 2) % 3])))
            if e in key: q = key.pop(e); nxt[t, k] = q[0]; nxt[q[0], q[1]] = t
            else: key[e] = (t, k)
    t = g.choice(len(T), nb, p=ar / ar.sum()); r = np.sqrt(g.random(nb)); s = g.random(nb); ba = np.stack([1 - r, r * (1 - s), r * s], 1)
    def tex(t, ba): q = (uv[T[t]] * ba[..., None]).sum(1) % 1; i = np.clip((q * n).astype(int), 0, n - 1); return D[i[:, 1], i[:, 0]], al[i[:, 1], i[:, 0]]
    ok = tex(t, ba)[1] > .5; t, ba = t[ok], ba[ok]; m = len(t); L = g.uniform(*lon, m); step = L / (pts - 1); TT = np.zeros((m, pts), int); BB = np.zeros((m, pts, 3)); stop = np.full(m, pts)
    def dir3(t, ba, prev):
        d2 = tex(t, ba)[0]; a = .5 * np.arctan2(d2[:, 1], d2[:, 0]); du, dv = np.cos(a), np.sin(a); b1 = (du * U2[t, 1] - dv * U2[t, 0]) / det[t]; b2 = (U1[t, 0] * dv - U1[t, 1] * du) / det[t]; d = E1[t] * b1[:, None] + E2[t] * b2[:, None]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
        sg = np.sign((d * prev).sum(1)); sg[sg == 0] = 1; return d * sg[:, None]
    pd = np.tile([0, -1., 0], (m, 1)); X = (P[T[t]] * ba[..., None]).sum(1); live = np.ones(m, bool)
    for j in range(pts):
        TT[:, j], BB[:, j] = t, ba
        if j == pts - 1: break
        d = dir3(t, ba, pd); d = d + .6 * pd * (j > 0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12; rest = step.copy(); pd = np.where(live[:, None], d, pd)
        for _ in range(8):
            act = live & (rest > 1e-7)
            if not act.any(): break
            i = np.flatnonzero(act); ti = t[i]; e1, e2, di = E1[ti], E2[ti], pd[i]; a11, a12, a22 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1); p1, p2 = (di * e1).sum(1), (di * e2).sum(1); q = a11 * a22 - a12 * a12 + 1e-18; b1, b2 = (a22 * p1 - a12 * p2) / q, (a11 * p2 - a12 * p1) / q; db = np.stack([-b1 - b2, b1, b2], 1)
            tm = np.where(db < -1e-9, ba[i] / np.maximum(-db, 1e-9), 1e9); k = tm.argmin(1); lim = tm[np.arange(len(i)), k]; go = np.minimum(lim, rest[i]); ba[i] = np.clip(ba[i] + db * go[:, None], 0, 1); ba[i] /= ba[i].sum(1, keepdims=True); rest[i] -= go; cr = lim < rest[i] + go
            c = i[cr]; kk = k[cr]; nt = nxt[t[c], kk]; dead = nt < 0; live[c[dead]] = False; stop[c[dead]] = np.minimum(stop[c[dead]], j + 2); c2, k2, n2 = c[~dead], kk[~dead], nt[~dead]
            if len(c2):
                va = w[T[t[c2]]]; vb = w[T[n2]]; bo = ba[c2]; nb_ = np.zeros((len(c2), 3))
                for x in range(3):
                    for y in range(3): nb_[:, y] += np.where(va[:, x] == vb[:, y], bo[:, x], 0)
                t[c2] = n2; ba[c2] = nb_ / (nb_.sum(1, keepdims=True) + 1e-12)
        X = None
    stop = np.minimum(stop, pts); keep = stop >= 4; s = np.linspace(0, 1, pts); m2 = keep.sum(); base = g.random(m2) ** 1.6 * ep; fly = g.random(m2) < .05; ph = g.random((m2, 2)) * 6.28; w1 = np.sin(ph[:, :1] + s * g.uniform(3, 9, (m2, 1))); off = base[:, None] * (.65 + .35 * w1) + .0010; off[fly] += (s ** 2 * .012)[None] * g.random((fly.sum(), 1))
    lat = (.0012 * np.sin(ph[:, 1:] + s * g.uniform(4, 14, (m2, 1)))); return dict(t=TT[keep], b=BB[keep].astype(np.float32), n=stop[keep], off=off.astype(np.float32), lat=lat.astype(np.float32))
