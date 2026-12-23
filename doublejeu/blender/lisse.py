"""lisse.py nom… : retire le grain de cuisson des planches de lumière (filtre bilatéral, les bords d'ombre restent nets)"""
import sys, os
import numpy as np
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)) + '/../assets/duel/'


def bilateral(L, a, masque, R=4, ss=2.4, sr=.30):
    """L : log-luminance guide ; a : couleurs linéaires"""
    P = np.zeros_like(a); T = np.zeros_like(L)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            if dx * dx + dy * dy > R * R + 1: continue
            q = np.roll(L, (dy, dx), (0, 1)); w = np.exp(-(dx * dx + dy * dy) / (2 * ss * ss) - (q - L) ** 2 / (2 * sr * sr)) * np.roll(masque, (dy, dx), (0, 1)); P += np.roll(a, (dy, dx), (0, 1)) * w[..., None]; T += w
    return P / np.maximum(T, 1e-6)[..., None]


def lisse(nom, entree=None):
    from scipy.ndimage import gaussian_filter
    b = np.asarray(Image.open(entree or A + nom + '_lum.webp').convert('RGB')).astype(np.float32) / 255; a = b * b / (1.004 - b * b); lu = a.mean(2); m = (lu > .0008).astype(np.float32)
    from scipy.ndimage import uniform_filter, median_filter
    for _ in range(3): # points noirs isolés à l'intérieur d'un mur : rebouchés par la moyenne de leurs voisins éclairés
        n9 = uniform_filter(m, 3) * 9; t = (m < .5) & (n9 > 4.5); v = np.stack([uniform_filter(a[..., c] * m, 3) * 9 / np.maximum(n9, 1) for c in range(3)], 2); a = np.where(t[..., None], v, a); m = np.where(t, 1, m).astype(np.float32)
    lu = a.mean(2)
    g = lambda x, s: gaussian_filter(x * m, s) / np.maximum(gaussian_filter(m, s), 1e-4)
    L = np.log(lu + .004); G = g(L, 1.1) # guide légèrement flou : le grain ne se protège pas lui-même
    r = bilateral(G, a, m); L2 = np.log(r.mean(2) + .004); r = bilateral(L2, a * .15 + r * .85, m, 5, 3.0, .16); k = m[..., None]; r = r * k + a * (1 - k)
    # seul ce qui est sombre et chaud (pièces éclairées à la lampe, sous-bois) a vraiment du grain : fondu selon la luminance
    f = np.clip((.55 - lu_ (r)) / .35, 0, 1)[..., None]; r = r * f + a * (1 - f); d = (np.random.RandomState(0).rand(*lu.shape, 1) - .5) / 255
    return np.clip(np.sqrt(np.clip(1.004 * r / (1 + r), 0, 1)) + d, 0, 1), b


lu_ = lambda x: x.mean(2)
if __name__ == '__main__':
    for n in sys.argv[1:]:
        r, b = lisse(n); Image.fromarray((r * 255 + .5).astype(np.uint8)).save(A + n + '_lum.webp', quality=90, method=6); print(n, os.path.getsize(A + n + '_lum.webp') // 1024, 'ko')
