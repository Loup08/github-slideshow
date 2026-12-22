"""Textures sans dessin : bois, marbre, cuir et feutre (relief), tranche des jetons ; et la police en TTF.  python noise.py <textures> <node_modules>"""
import numpy as np, sys, os
from PIL import Image
T, L = sys.argv[1:3]; rs = np.random.RandomState(2)
def fbm(n, oct=6, fx=4, fy=4, p=.5):
    out = np.zeros((n, n)); a = 1
    for o in range(oct):
        gx, gy = fx * 2 ** o, fy * 2 ** o; g = rs.rand(gy, gx); y = np.arange(n) / n * gy; x = np.arange(n) / n * gx; yi = y.astype(int); xi = x.astype(int); fy_ = y - yi; fx_ = x - xi; fy_ = fy_ * fy_ * (3 - 2 * fy_); fx_ = fx_ * fx_ * (3 - 2 * fx_)
        a00 = g[yi % gy][:, xi % gx]; a01 = g[yi % gy][:, (xi + 1) % gx]; a10 = g[(yi + 1) % gy][:, xi % gx]; a11 = g[(yi + 1) % gy][:, (xi + 1) % gx]
        out += a * ((a00 * (1 - fx_) + a01 * fx_) * (1 - fy_[:, None]) + (a10 * (1 - fx_) + a11 * fx_) * fy_[:, None]); a *= p
    return (out - out.min()) / np.ptp(out)
def save(n, a): Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(os.path.join(T, n + '.png'))
def lerp(c0, c1, t): return np.array(c0) * (1 - t[..., None]) + np.array(c1) * t[..., None]
def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * 127.5 + 127.5
N = 1024
g = fbm(N, 4, 1, 3); fine = fbm(N, 5, 3, 96); ring = .5 + .5 * np.sin(g * 46 + np.arange(N)[:, None] / N * 2 * np.pi * 2); t = np.clip(.5 * ring + .5 * fine, 0, 1); save('wood', lerp((30, 12, 6), (92, 44, 22), t ** 1.4) * (.82 + .18 * fine[..., None]))
m = fbm(N, 7, 3, 3, .55); v = np.clip(1 - np.abs(m - .5) * 26, 0, 1) ** 2 ; v2 = np.clip(1 - np.abs(fbm(N, 7, 5, 5, .6) - .5) * 34, 0, 1) ** 3; b = lerp((8, 14, 13), (22, 40, 35), fbm(N, 6, 2, 2)); b = b * (1 - v[..., None] * .55) + np.array((176, 150, 104)) * v[..., None] * .55; save('marble', b + v2[..., None] * 38)
# leather: cells
P = rs.rand(1500, 2) * 512; yy, xx = np.mgrid[0:512, 0:512]; d1 = np.full((512, 512), 1e9); d2 = d1.copy()
for px, py in P:
    dx = np.abs(xx - px); dx = np.minimum(dx, 512 - dx); dy = np.abs(yy - py); dy = np.minimum(dy, 512 - dy); d = dx * dx + dy * dy; d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
save('leather_n', normal(np.clip((np.sqrt(d2) - np.sqrt(d1)) / 5, 0, 1), 1.6)); save('felt_n', normal(fbm(512, 3, 128, 128, .7), 2.2))
for k, c in dict(red='a3121e', blue='123f8f', green='0c6a3a', black='141416', violet='4d1a7a').items():   # edge: spots aligned with the face
    c = np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)]); a = np.linspace(0, 8, 1024, endpoint=False); f = np.abs(((a + .5) % 1) - .5) * 2 * np.pi / 8; row = np.where(((f < .19) & (f > .045))[:, None], np.array((239, 230, 210)), c); save('chipedge-' + k, np.repeat(row[None], 32, 0))
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
f = TTFont(os.path.join(L, '@fontsource/cinzel/files/cinzel-latin-700-normal.woff2')); f.flavor = None; f.save(os.path.join(T, 'Cinzel.ttf'))
