"""Repose le rouge à lèvres sur les vraies lèvres d'une sculpture déjà faite : la fente de la bouche est là où la mâchoire se sépare du visage.
python maquille.py entree.npz sortie.npz dame|joker|hotesse|geante"""
import sys, numpy as np
from sculpt import ss
E, O, Q = sys.argv[1:4]; d = dict(np.load(E)); a, b = d['tete']; x, y, z = d['v'][a:b].T.astype(float); mj = d['mj']; lv = d['lv']; ax = np.abs(x)
k = (ax < .04) & (np.abs(y - lv[1] + .06) < .08) & (z > lv[2] - .16); fe = (y[k & (mj < .3)].min() + y[k & (mj > .6)].max()) / 2   # hauteur de la fente
c = np.clip(np.stack([(x + .6) / .012, (y - lv[1] + .6) / .012], 1), 0, 99).astype(int); n = c[:, 0] * 100 + c[:, 1]; Z = np.full(10000, -9.); np.maximum.at(Z, n, z); Z = Z.reshape(100, 100); M = np.max([np.roll(Z, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)], 0).ravel()
dedans = (M[n] - z > .055) & (((ax < .34) & (y < fe + np.where(z > lv[2] - .22, .11, .20)) & (y > fe - .30) & (z > lv[2] - .6)) | ((M[n] - z > .16) & (ax < .37) & (y < fe + .40) & (y > fe - .45) & (z < lv[2] - .28) & (z > lv[2] - 1.7)))   # l'intérieur de la bouche, jusqu'au fond
def bord(a_, b_, w, signe):   # la peau la plus éloignée dans une direction, pour chaque sommet : un point au-dehors n'a rien derrière lui
    c = np.clip(np.stack([(a_ - a_.min()) / .03, (b_ - b_.min()) / .03], 1), 0, 199).astype(int); n = c[:, 0] * 200 + c[:, 1]; Z = np.full(40000, -99.); np.maximum.at(Z, n, signe * w); Z = Z.reshape(200, 200); return np.max([np.roll(Z, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)], 0).ravel()[n] - signe * w
clos = (bord(x, y, z, -1) > .15) & (bord(y, z, x, 1) > .13) & (bord(y, z, x, -1) > .13) & (bord(x, z, y, -1) > .14); trop = dedans & ~clos & (z < lv[2] - .28); dedans &= ~trop; d['fuite'] = trop
lar, hu, hl = dict(dame=(.255, .100, .125), hotesse=(.255, .095, .120), geante=(.255, .100, .120), joker=(.30, .115, .150))[Q]; q = np.clip(ax / lar, 0, 1); H = np.where(y > fe, hu * (1 - q ** 2.2) ** .75 * (1 - .16 * np.exp(-(x / .035) ** 2)), hl * (1 - q ** 2.4) ** .75) + 1e-4; lm = (1 - ss(np.abs(y - fe) / H, .90, 1.08)) * (ax < lar * 1.02) * (z > lv[2] - .55)
if Q == 'joker': lg = fe + .02 + .30 * np.clip(ax / .52, 0, 1.2) ** 2; lm = np.maximum(lm, (1 - ss(np.abs(y - lg) / (.085 * np.sqrt(np.clip(1 - (x / .56) ** 2, 0, 1)) + 1e-4), .9, 1.1)) * (ax < .56) * ss(z, lv[2] - .75, lv[2] - .55))
lm[dedans] = 1; d['uv'][a:b, 0] = lm
if Q == 'dame': d['uv'][a:b, 1] *= .74   # fard plus léger : la paupière close se lit
np.savez(O, **d); print(Q, 'fente', round(float(fe - lv[1]), 3), 'dedans', int(dedans.sum()), 'dehors', int(trop.sum()))
