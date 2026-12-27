"""Découpe le passage et relève le rythme pour rechute.js. Le morceau n'est pas dans le dépôt : il est protégé.
Usage : python tools/rechute.py morceau.wav [nom drop avant après]   -> nom-temps.js, nom.wav (pour l'aperçu seulement)
  un cinquième nombre change le tempo (130 par défaut) ; pour ENFER : enfer 31.31 14 35 123
  drop en secondes, avant et après en temps ; sans rien : rechute 96.04 21 32 ; pour le Graal : graal 36.96 20 28"""
import sys, os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, find_peaks
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = 60 / (float(sys.argv[6]) if len(sys.argv) > 6 else 130)
NOM, DROP, AV, AP = (sys.argv[2:6] + ['rechute', 96.04, 21, 32][len(sys.argv[2:6]):])[:4]; A = float(DROP) - float(AV) * B; Z = float(DROP) + float(AP) * B
x, sr = sf.read(sys.argv[1]); m = x.mean(1) if x.ndim > 1 else x
def pics(a, b, h):
    e = sosfilt(butter(3, [a, b], "band", fs=sr, output="sos"), m); e = np.sqrt(np.convolve(e * e, np.ones(480) / 480, "same")[::240]); d = np.maximum(0, e - np.roll(e, 4)) / np.percentile(e, 99)
    return [round(float(p / 200 - A), 2) for p in find_peaks(d, height=h, distance=50)[0] if A <= p / 200 < Z]
open(R + f"/{NOM}-temps.js", "w").write("const CLIP=" + json.dumps(dict(dur=round(Z - A, 3), l=[], coups=pics(35, 130, .18), claps=pics(1500, 5000, .45))) + ";\n")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{A:.3f}", "-t", f"{Z - A:.3f}", "-i", sys.argv[1], "-af", f"afade=t=in:d=0.02,afade=t=out:st={Z - A - .05:.3f}:d=0.05", R + f"/{NOM}.wav"], check=True); print(f"passage {A:.2f} -> {Z:.2f} s")
