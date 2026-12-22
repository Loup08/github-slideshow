"""Débruite les lumières cuites et les écrit en demi-flottants bruts.  python denoise.py <lm> <assets>"""
import numpy as np, sys, os, glob, json, inspect
from pyoidn.denoise import denoise
L, A = sys.argv[1:3]; os.makedirs(A, exist_ok=True); man = {}
for f in sorted(glob.glob(L + '/lm_*.npy')):
    k = os.path.basename(f)[3:-4]; a = np.ascontiguousarray(np.load(f).astype(np.float32)); a = np.clip(np.nan_to_num(a), 0, 60)
    r = denoise(a, hdr=True, filter_type='RTLightmap') if 'filter_type' in inspect.signature(denoise).parameters else denoise(a, hdr=True)
    r = np.clip(np.asarray(r), 0, 60); n = r.shape[0]; np.dstack([r, np.ones((n, n, 1), np.float32)]).astype(np.float16).tofile(f'{A}/lm_{k}.bin'); man[k] = n; print(k, n, float(r.mean()), flush=True)
json.dump(man, open(A + '/lm.json', 'w'))
