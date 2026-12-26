"""Écoute une prise : retrouve chaque mot chanté, le tempo et les coups de basse. Usage : python tools/ecoute.py prise.wav [...]  -> prise.json"""
import sys, json, re, unicodedata, difflib, numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly, butter, sosfilt, find_peaks
from transformers import pipeline
from chanson import PAROLES
net = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode())
LIG = [l.split() for l in PAROLES.split("\n") if l and l[0] != "["]; MOTS = [(i, w) for i, l in enumerate(LIG) for w in l if net(w)]
asr = pipeline("automatic-speech-recognition", "openai/whisper-large-v3-turbo", dtype=torch.float32)
def energie(m, sr, a, b, h=480):
    e = sosfilt(butter(4, [a, b], "band", fs=sr, output="sos"), m); e = np.sqrt(np.convolve(e * e, np.ones(960) / 960, "same")[::h]); return e / (e.max() + 1e-9)
for f in sys.argv[1:]:
    x, sr = sf.read(f); m = x.mean(1); y = resample_poly(m, 16000, sr).astype(np.float32)
    r = asr({"raw": y, "sampling_rate": 16000}, return_timestamps="word", generate_kwargs={"language": "french", "task": "transcribe"}); H = [(net(c["text"]), *c["timestamp"]) for c in r["chunks"] if net(c["text"])]
    A = [net(w) for _, w in MOTS]; s = difflib.SequenceMatcher(None, A, [h[0] for h in H], False); T = [None] * len(A)
    for a, b, n in s.get_matching_blocks():
        for k in range(n): T[a + k] = H[b + k][1:]
    grave, aigu = energie(m, sr, 35, 120), energie(m, sr, 2500, 9000); d = lambda e: np.maximum(0, np.diff(e, prepend=0, n=1)); od = d(grave) + .6 * d(aigu); od -= od.mean()
    ac = [(sum(od[:-L * k] @ od[L * k:] for k in (1, 2, 4)), 6000 / L) for L in range(33, 72)]; bpm = max(ac)[1]
    pk = lambda e, h: [round(i / 100, 2) for i in find_peaks(d(np.convolve(e, np.ones(3) / 3, "same")), height=h, distance=14)[0]]
    ok = sum(t is not None for t in T); json.dump(dict(texte=r["text"], bpm=bpm, dur=len(m) / sr, mots=[dict(l=i, m=w, t=t) for (i, w), t in zip(MOTS, T)], basse=pk(grave, .05), caisse=pk(aigu, .05), graves=[round(float(v), 2) for v in grave[::5]]), open(f[:-4] + ".json", "w"), ensure_ascii=False)
    print(f"{f} : {ok}/{len(A)} mots, ~{bpm:.0f} bpm\n  {r['text']}\n  " + " ".join(f"{h[0]}@{h[1]}" for h in H), flush=True)
