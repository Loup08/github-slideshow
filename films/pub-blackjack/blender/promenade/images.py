"""Marbre qui se répète, lumière du sol et reflets, rangés en images pour le navigateur : python images.py <cuit> <sortie>"""
import sys, os, numpy as np
from PIL import Image
import cv2
A, B = sys.argv[1:3]; N = 1024; g = np.random.default_rng(4); os.makedirs(B, exist_ok=True)
def bruit(p, n=6, s=0):   # bruit périodique : somme d'ondes filtrées
    r = np.random.default_rng(s); f = np.fft.fftfreq(N) * N; k = np.hypot(*np.meshgrid(f, f)); a = np.where((k >= p) & (k < p * 2 ** n), 1 / np.maximum(k, 1) ** 1.9, 0); z = np.fft.ifft2(a * np.exp(2j * np.pi * r.random((N, N)))).real; return z / z.std()
y, x = np.mgrid[0:N, 0:N]; d1, d2 = bruit(1, 5, 1), bruit(1, 5, 2)
def veine(s, l, force): q = bruit(2, 3, s); q = cv2.remap(q.astype('f4'), ((x + 26 * d1) % N).astype('f4'), ((y + 26 * d2) % N).astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); return np.exp(-(np.abs(q) / l) ** .9) * force * np.clip(.5 + .5 * bruit(1, 2, s + 9), 0, 1.4)
v1, v2 = veine(11, .035, 1.), veine(12, .012, .8); n = bruit(3, 6, 20) * .5 + .5; b = np.array([.010, .012, .018]) * (1 + .8 * np.clip(n, 0, 2))[..., None]; im = b + v1[..., None] * np.array([.20, .17, .13]) + v2[..., None] * np.array([.42, .27, .10])
Image.fromarray((np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype('u1')).save(os.path.join(B, 'marbre.webp'), quality=88)
if os.path.exists(os.path.join(A, 'sol.npy')):
    E = np.load(os.path.join(A, 'sol.npy')); ex = float(np.percentile(E, 99.9)); E = cv2.GaussianBlur(E, (0, 0), .8); Image.fromarray((np.sqrt(np.clip(E / ex, 0, 1)) * 255).astype('u1')).save(os.path.join(B, 'sol.png')); open(os.path.join(B, 'sol.json'), 'w').write('{"ex":%.4f}' % ex); print('sol', E.shape, ex)
for k in ('salle', 'fond', 'entree'):   # reflets : 8 bits, racine carrée, plafond 24
    p = os.path.join(A, f'env_{k}.hdr')
    if os.path.exists(p): e = cv2.imread(p, -1)[..., ::-1]; e = cv2.resize(e, (1024, 512), interpolation=cv2.INTER_AREA); Image.fromarray((np.sqrt(np.clip(e / 24, 0, 1)) * 255 + .5).astype('u1')).save(os.path.join(B, f'env_{k}.webp'), quality=96); print(k, e.mean((0, 1)), e.max())
