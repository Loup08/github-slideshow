"""Pose du léviathan le long d'une courbe. Courbe : points (K,3) de la tête vers la queue, espacés d'une unité d'échelle."""
import numpy as np
def rot(ax, a): ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
class Lev:
    def __init__(s, d): s.v = d['v'].astype('f4'); s.w = d['w']; s.a = s.w[:, 0].astype(int); s.b = s.w[:, 1].astype(int); s.k = s.w[:, 2:3]; s.SL, s.NS, s.HB = float(d['SL']), int(d['NS']), int(d['HB']); s.L = d['membres']; s.pts = d['pts']; s.vh = np.c_[s.v, np.ones(len(s.v), 'f4')]
    def pose(s, courbe, haut, ech, tete=np.eye(3), t=0., nage=1., plie=0.):
        """courbe(u) → position monde pour u = distance à la tête (unités de la bête) ; haut(u) → direction du dos"""
        n = max(s.HB + 1, int(s.L[:, 2].max() + s.L[:, 3].max())) + 1; M = np.zeros((n, 4, 4), 'f4'); M[:, 3, 3] = 1; u = np.arange(s.NS + 1) * s.SL; C = np.array([courbe(x) for x in u]); Tn = np.gradient(C, axis=0); Tn /= np.linalg.norm(Tn, axis=1, keepdims=True); R = []
        for i in range(s.NS):
            z = np.asarray(haut(u[i]), float); z = z - Tn[i] * (z @ Tn[i]); z /= np.linalg.norm(z); x = np.cross(Tn[i], z); R.append(np.stack([x, Tn[i], z], 1)); M[i, :3, :3] = R[i] * ech; M[i, :3, 3] = C[i] - R[i] @ [0, i * s.SL, 0] * ech
        h = R[0] @ tete; p0 = C[0] + R[0] @ [0, .25, 0] * ech; M[s.HB, :3, :3] = h * ech; M[s.HB, :3, 3] = p0 - h @ [0, .25, 0] * ech; o = 0
        for s0, sd, first, k in s.L:
            k, first = int(k), int(first); pt = s.pts[o:o + k + 1]; o += k + 1; A = M[int(s0 / s.SL)].copy()
            for j in range(k): ph = 2.2 * t - .7 * j - s0 * .5 + (0 if sd > 0 else 1.1); q = rot([0, 0, 1], sd * nage * ([.30, .28, .34][j] * np.sin(ph) + .12) + sd * plie * (j == 0)) @ rot([0, 1, 0], sd * nage * [.26, .22, .3][j] * np.cos(ph)); B = np.eye(4); B[:3, :3] = q; B[:3, 3] = pt[j] - q @ pt[j]; A = A @ B; M[first + j] = A
        va = np.einsum('vij,vj->vi', M[s.a][:, :3], s.vh); vb = np.einsum('vij,vj->vi', M[s.b][:, :3], s.vh); return va * (1 - s.k) + vb * s.k
