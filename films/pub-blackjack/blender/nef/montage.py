"""Assemble le film : python montage.py <images> <Cinzel woff dir> <son.wav> <sortie.mp4> [--crf n] [--apercu i,j dossier] [--part k/n sortie_brute]
Étalonnage, halo, passage de l'argile au rendu final (rideau de lumière), titres, grain, 1080x1920 à 24 i/s."""
import sys, os, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from ordre import ORDRE, DUREE, DEB, FPS
A = sys.argv[1:]; IM, FO, SON, OUT = A[:4]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
W, H = 1080, 1920; NT = round(DUREE * FPS); D = dict(ORDRE); cz = lambda z, w=700: ImageFont.truetype(os.path.join(FO, f'cinzel-latin-{w}-normal.woff'), z); sm = lambda x: (lambda y: y * y * (3 - 2 * y))(min(1, max(0, x)))
RIDEAU = {'nef': (.55, 1.55), 'fumoir': (.35, 1.25), 'visage': (.75, 1.65)}   # argile -> final : début et fin du rideau
TITRES = [('porte', 1.1, 3.4, 'Un coin caché', 100, 1700), ('nef', 1.6, 3.4, 'On ne te dira pas où', 88, 1700), ('roulette', .35, 3.7, 'La roulette', 96, 1730), ('machines', .35, 2.8, 'Les machines', 96, 1730), ('cartes', .35, 2.5, 'Les cartes', 96, 1730), ('fumoir', 1.3, 4.2, 'Le fumoir', 96, 1730), ('billard', .3, 3.2, 'Le billard', 96, 1730), ('leviathan', .9, 2.9, 'Bien gardé', 100, 1700), ('visage', 2.1, 3.4, 'Elle t’attend', 100, 1610), ('donne', .4, 3.4, 'Le jeu final', 104, 1740), ('as', 2.25, 3.45, 'Blackjack !', 128, 1700), ('gain', .3, 2.9, 'Payé 3 pour 2', 100, 1640), ('final', 1.0, 9, 'BLACKJACK', 150, 1560), ('final', 1.7, 9, 'Joue maintenant', 64, 1668), ('final', 2.3, 9, 'Jetons fictifs, sans argent réel', 34, 1748)]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); VIG = 1 - .34 * np.clip(((xx / W - .5) ** 2 * 1.1 + (yy / H - .5) ** 2) * 2.1, 0, 1)[..., None]; RNG = np.random.default_rng(3); GR = gaussian_filter(RNG.normal(0, 1, (H + 64, W + 64)).astype(np.float32), .7); GR /= GR.std(); PEN = (xx * .30 + yy) / (W * .30 + H)
def texte(s, z, esp):   # texte doré, lettres espacées ; renvoie alpha et ombre
    f = cz(z); w = [f.getlength(c) for c in s]; L = sum(w) + esp * (len(s) - 1)
    if L > W - 110: k = (W - 110) / L; f = cz(int(z * k)); w = [f.getlength(c) for c in s]; esp *= k; L = sum(w) + esp * (len(s) - 1)
    return f, w, L, esp
def titre(img, s, z, y, p, q):   # p : arrivée 0..1, q : départ 0..1
    a = sm(p) * (1 - sm(q)); 
    if a <= 0: return img
    f, w, L, esp = texte(s, z, z * .10 * (1 + .5 * (1 - sm(p)))); h = int(z * 2.2); y0 = int(y - z * 1.4); m = Image.new('L', (W, h)); d = ImageDraw.Draw(m); x = (W - L) / 2
    for i, c in enumerate(s): d.text((x, z * 1.4), c, font=f, fill=int(255 * sm(p * 2.2 - i / len(s) * 1.0)), anchor='ls'); x += w[i] + esp
    m = np.asarray(m, np.float32) / 255; o = gaussian_filter(m, z * .16); o = np.clip(o * 1.5, 0, 1) * .72 * a; m = m * a; g = np.linspace(0, 1, h)[:, None]; r = .5 + .5 * np.sin(g * 9 - 1.2); col = np.stack([(1.0 - .10 * r), (.86 - .20 * r), (.58 - .30 * r)], -1) * 1.04; S = img[y0:y0 + h]; S *= 1 - o[..., None]; S += (col - S) * m[..., None]; ha = gaussian_filter(m, z * .30)[..., None] * np.array([.55, .34, .12]) * .45; S += ha; return img
def lis(p, i, g=''):
    f = os.path.join(IM, f'{p}{g}_{i:04d}.png'); im = Image.open(f).convert('RGB'); im = im.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 55, 2)); return np.asarray(im, np.float32) / 255
def etalonne(x, argile=False):
    l = x.mean(-1, keepdims=True)
    if argile: x = np.clip((x - .10) / .78, 0, 1) ** 1.12 * np.array([.93, .955, 1.])
    else: x = l + (x - l) * 1.10; x = np.clip(x, 0, 1); x = x * (1 - .16) + .16 * (x * x * (3 - 2 * x)); x = x + (1 - x) * np.array([.000, .004, .010])
    s = np.asarray(Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).resize((W // 6, H // 6), Image.BILINEAR), np.float32) / 255; s = np.clip(s - .55, 0, 1) * 1.6; b = gaussian_filter(s, (7, 7, 0)) + .5 * gaussian_filter(s, (20, 20, 0)); b = np.asarray(Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255; return 1 - (1 - np.clip(x, 0, 1)) * (1 - b * (.10 if argile else .42))
def image(n):
    t = n / FPS; p = next(q for q, d in ORDRE if t < DEB[q] + d - 1e-6); u = t - DEB[p]; i = min(round(u * FPS), round(D[p] * FPS) - 1); R = RIDEAU.get(p)
    if R and u < R[0]: x = etalonne(lis(p, i, '_g'), True)
    elif R and u < R[1]:
        k = sm((u - R[0]) / (R[1] - R[0])) * 1.16 - .08; a = etalonne(lis(p, i, '_g'), True); b = etalonne(lis(p, i)); m = np.clip((k - PEN) / .012 + .5, 0, 1)[..., None]; x = a * (1 - m) + b * m; e = np.exp(-np.abs(PEN - k) / .006)[..., None] + .42 * np.exp(-np.abs(PEN - k) / .045)[..., None]; x = 1 - (1 - np.clip(x, 0, 1)) * (1 - np.clip(e * np.array([1, .74, .38]) * .9, 0, 1))
    else: x = etalonne(lis(p, i))
    x = (x * VIG).astype(np.float32)
    if p == 'final': x *= 1 - (.72 * sm((u - .7) / .9) * np.clip((yy / H - .66) / .20, 0, 1) ** 1.2)[..., None]
    for q, a, b, s, z, y in TITRES:
        if q == p: x = titre(x, s, z, y, (u - a) / .7, (u - b + .25) / .25)
    if n > 9 and u < .12: x = x + (1 - x) * .30 * (1 - u / .12) * np.array([1, .86, .66])   # éclat à la coupe
    if t < .35: x = x * sm(t / .35)
    if t > DUREE - .7: x = x * sm((DUREE - t) / .6)
    a, b = np.random.default_rng(n).integers(0, 64, 2); x = x + GR[a:a + H, b:b + W, None] * .011; return (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)
if opt('--apercu'):
    d = opt('--apercu').split(','); o = A[A.index('--apercu') + 2]; os.makedirs(o, exist_ok=True); [Image.fromarray(image(int(n))).save(os.path.join(o, f'a{int(n):04d}.png')) for n in d]; sys.exit()
a, b = (map(int, opt('--de').split(','))) if opt('--de') else (0, NT)
f = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-'] + (['-i', SON, '-c:a', 'aac', '-b:a', '256k'] if not opt('--de') else []) + ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', opt('--preset', 'medium'), '-crf', opt('--crf', '16'), '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
for n in range(a, b): f.stdin.write(image(n).tobytes())
f.stdin.close(); print('film', b - a, 'images', f.wait())
