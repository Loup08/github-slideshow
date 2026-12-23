"""Étale un saut de lumière entre deux images sur une longue rampe.
python lisse.py <avant> <apres> plan:image:demi-rampe   (image = première image après le saut)"""
import sys, cv2, numpy as np
A, B = sys.argv[1:3]; p, i, n = sys.argv[3].split(':'); i, n = int(i), int(n)
lire = lambda k: cv2.imread(f'{A}/{p}_{k:04d}.png').astype(np.float32)
moy = lambda K: np.mean([lire(k) for k in K], 0)
D = np.clip(moy((i + 1, i + 2)) - moy((i - 3, i - 2)), -30, 30)   # ce que le saut ajoute, sans les détails qui bougent
D = np.stack([cv2.GaussianBlur(cv2.medianBlur(D[..., c].astype(np.float32).clip(-30, 30).__add__(128).astype(np.uint8), 61).astype(np.float32) - 128, (0, 0), 14) for c in range(3)], -1)
g = np.random.default_rng(1)
for k in range(i - n, i + n):
    u = (k - (i - n) + .5) / (2 * n); w = u * u * (3 - 2 * u); I = lire(k)
    I += D * (w if k < i else w - 1); cv2.imwrite(f'{B}/{p}_{k:04d}.png', np.clip(I + g.random(I.shape, np.float32), 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 3])
print(p, i, 'saut', np.abs(D).mean().round(2))
