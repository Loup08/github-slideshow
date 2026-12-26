"""Choisit une prise : fabrique temps.js (mots, basses, claps) et son.wav. Usage : python tools/temps.py prise.json [fin en secondes]"""
import sys, json, subprocess, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); d = json.load(open(sys.argv[1])); M = d["mots"]; dur = float(sys.argv[2]) if len(sys.argv) > 2 else d["dur"]
i = 0
while i < len(M):  # un mot que la transcription a raté se place entre ses voisins
    if M[i]["t"]: i += 1; continue
    j = i
    while j < len(M) and not M[j]["t"]: j += 1
    a = M[i - 1]["t"][1] if i else max(0, M[j]["t"][0] - .3 * (j - i)); b = M[j]["t"][0] if j < len(M) else a + .35 * (j - i)
    for k in range(i, j): M[k]["t"] = [a + (b - a) * (k - i) / (j - i), a + (b - a) * (k - i + 1) / (j - i)]
    i = j
for k in range(1, len(M)): M[k]["t"][0] = max(M[k]["t"][0], M[k - 1]["t"][0] + .06)
L = [[dict(m=m["m"], a=round(m["t"][0], 2), b=round(max(m["t"][1], m["t"][0] + .1), 2)) for m in M if m["l"] == l] for l in range(M[-1]["l"] + 1)]
json_ = json.dumps(dict(dur=dur, l=L, coups=[x for x in d["basse"] if x < dur], claps=[x for x in d["caisse"] if x < dur]), ensure_ascii=False)
open(R + "/temps.js", "w").write("const CLIP=" + json_ + ";\n")
f = f"atrim=0:{dur},afade=t=out:st={dur - .8}:d=0.8,loudnorm=I=-14:TP=-2:LRA=9,aresample=48000"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", sys.argv[1][:-5] + ".wav", "-af", f, R + "/son.wav"], check=True); subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R + "/son.wav", "-b:a", "192k", R + "/son.mp3"], check=True)
for l in L: print(l[0]["a"], " ".join(w["m"] for w in l), l[-1]["b"])
