"""Photo de profil : le personnage de TERMINUS en 72 x 72 pixels, agrandi 15 fois. Usage : python tools/avatar.py [sortie.png]"""
import sys
import numpy as np
from PIL import Image
n = 72; rg = np.random.default_rng(5); Y, X = np.mgrid[0:n, 0:n].astype(float); cx = 35.5
B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47; B = np.tile(B, (18, 18))
def bruit(p, g):
    v = rg.random((n // p + 2, n // p + 2)); return np.asarray(Image.fromarray((v * 255).astype('uint8')).resize((n, n), 2)) / 255. * g
def rampe(v, P): return np.array(P)[np.clip(np.floor((v + B * .9 / len(P)) * len(P)), 0, len(P) - 1).astype(int)]
ROUGE = [(58, 6, 12), (104, 10, 16), (152, 16, 20), (200, 26, 26), (232, 48, 36)]
TISSU = [(12, 9, 12), (30, 22, 24), (54, 42, 40), (84, 68, 60), (122, 102, 84), (164, 142, 110)]
d = np.hypot(X - cx, Y - 32); im = rampe(1.12 - d / 62 + bruit(6, .22) - .11, ROUGE)
# capuche et épaules : la silhouette
w = np.interp(Y, [6, 9, 14, 22, 34, 46, 53], [0, 9, 17, 22.5, 24, 21, 18]); cap = (np.abs(X - cx) < w) & (Y >= 6) & (Y < 54)
ep = (Y > 49) & (np.abs(X - cx) < np.interp(Y, [49, 54, 60, 72], [16, 25, 31, 36])); s = cap | ep
def decale(m, dx, dy): return np.roll(np.roll(m, dy, 0), dx, 1)
gros = s.copy()
for a in (-1, 0, 1):
    for b in (-1, 0, 1): gros |= decale(s, a, b) & (Y > 2)
im[gros] = (8, 5, 8)
lum = .62 - (Y - 8) / 105 + (cx - X) / 95 + bruit(4, .4) - .2; im[s] = rampe(lum, TISSU)[s]
bord = s & ~decale(s, 1, 1); im[bord & (X < cx + 4)] = (196, 172, 130); bord = s & ~decale(s, -1, 0); im[bord] = (214, 40, 32)
im[s & (np.abs(X - cx) < 1) & (Y < 15)] = (20, 15, 18)
# l'ouverture : du vide
o = ((X - cx) / 17) ** 2 + ((Y - 34) / np.where(Y < 34, 19, 18)) ** 2; im[(o < 1.17) & (Y < 54)] = (30, 20, 22); im[o < 1] = (6, 4, 7)
# les yeux et ce qui en coule
for k, (ex, L) in enumerate(((27, (13, 20, 9)), (44, (17, 10, 24)))):
    h = np.hypot(X - ex, (Y - 32) * 1.05); g = (o < 1) & (h < 10) & (B > (h - 6.4) / 7 - .2); im[g] = (70, 10, 14)
    for j, l in enumerate(L):
        x = ex - 4 + j * 4; im[34:34 + l, x:x + 2] = (236, 222, 180); im[34 + l - 3:34 + l, x:x + 2] = (184, 150, 112); im[34 + l, x] = (120, 84, 66)
    im[h < 5.9] = (255, 250, 226); im[(h < 5.9) & (h > 4.7) & (Y > 32)] = (222, 204, 160); im[31:34, ex - 1:ex + 2] = (176, 14, 20); im[32, ex] = (20, 4, 8)
# usure : pixels morts, une ligne qui décroche
m = rg.random((n, n)) < .012; im[m & (o > 1.2)] = (10, 7, 9)
for y, k in ((18, 3), (19, 3), (57, -4)): im[y] = np.roll(im[y], k, 0)
Image.fromarray(im.astype('uint8')).resize((n * 15, n * 15), 0).save(sys.argv[1] if len(sys.argv) > 1 else 'avatar.png')
