"""cuir des gants en vue subjective : ton éclairci, usure sur les reliefs, creux foncés, grain dans le relief.  usage : fpgants.py fp_nox … (une fois par fichier)"""
import sys, json, struct, io, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, zoom, binary_erosion, binary_opening
from glb import Glb
from bl import OUT
from reanim import remplace


def cellules(n, pas, rg):
    """grain de cuir : distance aux bords de cellules irrégulières (image carrée raccordable)"""
    from scipy.spatial import cKDTree
    m = n // pas; g = np.stack(np.meshgrid(np.arange(m), np.arange(m), indexing='ij'), -1).reshape(-1, 2) * pas + rg.uniform(0, pas, (m * m, 2)); P = np.concatenate([g + [i * n, j * n] for i in (-1, 0, 1) for j in (-1, 0, 1)]); X = np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing='ij'), -1).reshape(-1, 2); d, _ = cKDTree(P).query(X, k=2); return np.clip((d[:, 1] - d[:, 0]) / pas * 2.2, 0, 1).reshape(n, n)


if __name__ == '__main__':
    for key in sys.argv[1:]:
        p = f'{OUT}/char/{key}.glb'; d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; G = Glb(); G.j = json.loads(d[20:20 + n]); G.b = bytearray(d[28 + n:]); J = G.j
        if J['asset'].get('extras', {}).get('gants'): print(key, 'gants déjà faits'); continue
        def im(i): v = J['bufferViews'][J['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return np.asarray(Image.open(io.BytesIO(bytes(G.b[o:o + v['byteLength']]))).convert('RGB')).astype(float) / 255
        mt = J['materials'][0]; src = lambda t: (lambda q: q['extensions']['EXT_texture_webp']['source'] if 'extensions' in q else q['source'])(J['textures'][t['index']]); ic, io_, in_ = src(mt['pbrMetallicRoughness']['baseColorTexture']), src(mt['pbrMetallicRoughness']['metallicRoughnessTexture']), src(mt['normalTexture'])
        C, O, N = im(ic), im(io_), im(in_); S = C.shape[0]; O1 = zoom(O, (S / O.shape[0],) * 2 + (1,), order=1); mx = C.max(-1); M = binary_opening((mx > .02) & (mx < .24) & (C.max(-1) - C.min(-1) < .10), iterations=2)
        rg = np.random.default_rng(7); g1, g2 = cellules(S, 8, rg), cellules(S, 4, rg); gros = gf(rg.standard_normal((S, S)), 26, mode='wrap'); gros /= gros.std(); fin = gf(rg.standard_normal((S, S)), 5, mode='wrap'); fin /= fin.std()
        ao = O1[..., 0]; lo, hi = np.percentile(ao[M], [5, 90]); a = np.clip((ao - lo) / (hi - lo + 1e-6), 0, 1); relief = a ** 1.3
        ton = C / (gf(mx, 6)[..., None] + 1e-6); ton = ton / (ton.max(-1, keepdims=True) + 1e-6); chaud = np.array([1., .95, .90]) if C[M][:, 0].mean() >= C[M][:, 2].mean() * .93 else np.array([.88, .95, 1.]); L = .150 + .175 * relief + .016 * gros + .014 * fin + .035 * (g1 - .5) + .05 * np.clip(fin - 1.1, 0, 1) * relief
        B = (np.clip(ton, .7, 1) * .4 + .6) * chaud * np.clip(L, .07, .5)[..., None]; w = gf(M.astype(float), 1.2)[..., None] * M[..., None]; C2 = C * (1 - w) + B * w
        h = gf(.62 * g1 + .38 * g2, .7, mode='wrap'); dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; v = N * 2 - 1; k = .55 * w[..., 0]; v[..., 0] -= dx * k; v[..., 1] += dy * k; v /= np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9; N2 = np.where((N.max(-1) > .02)[..., None], v * .5 + .5, N)
        r = zoom(np.clip(.50 + .16 * (1 - relief) - .10 * (g1 - .5) + .03 * gros, .3, .85), O.shape[0] / S, order=1); mo = zoom(w[..., 0], O.shape[0] / S, order=1); O2 = O.copy(); O2[..., 1] = O[..., 1] * (1 - mo) + r * mo; O2[..., 2] *= 1 - mo
        for i, A, q in ((ic, C2, 88), (io_, O2, 82), (in_, N2, 88)):
            f = io.BytesIO(); Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype(np.uint8)).save(f, 'webp', quality=q, method=6); remplace(G, J['images'][i]['bufferView'], f.getvalue())
        J['asset'].setdefault('extras', {})['gants'] = 1; G.save(p); print(key, 'gants %.0f %% de la texture' % (100 * M.mean()), os.path.getsize(p) // 1024, 'ko', flush=True)
