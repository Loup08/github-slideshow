"""Génère la voix off (Kokoro, voix française ff_siwis) et le calage mot par mot.
Usage : KOKORO_DIR=/chemin/du/modele python tools/voix.py
Écrit voix/*.wav et voix.js (temps de chaque mot, lu par reel.js)."""
import json, os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.environ.get("KOKORO_DIR", "tts")
k = Kokoro(f"{D}/kokoro-v1.0.int8.onnx", f"{D}/voices-v1.0.bin")
T = json.load(open(f"{R}/texte.json", encoding="utf-8"))
t, out = 0.25, []
for L in T["lignes"]:
    sub = [m if isinstance(m, str) else m[0] for m in L["mots"]]
    say = [m if isinstance(m, str) else m[1] for m in L["mots"]]
    s, sr = k.create(" ".join(say), voice="ff_siwis", speed=T["vitesse"], lang="fr-fr")
    s = np.asarray(s).squeeze()
    on = np.flatnonzero(np.abs(s) > .012)
    s = s[max(0, on[0] - 480):on[-1] + 2400]
    s = s / np.abs(s).max() * .9
    sf.write(f"{R}/voix/{L['id']}.wav", s, sr)
    # durée d'un mot ~ nombre de phonèmes ; une virgule ajoute une pause
    w = [len(k.tokenizer.phonemize(x, "fr-fr").strip()) + .6 + (3 if x.endswith(",") else 0) for x in say]
    dur = len(s) / sr
    c = np.concatenate([[0], np.cumsum(w)]) / sum(w) * (dur - .1)
    out.append({"id": L["id"], "t": round(t, 3), "dur": round(dur, 3),
                "mots": [{"m": m, "t": round(t + float(a), 3)} for m, a in zip(sub, c)]})
    print(L["id"], round(t, 2), round(dur, 2), " ".join(sub))
    t += dur + L["apres"]
json.dump({"dur": round(t, 2), "lignes": out}, open(f"{R}/voix.json", "w"), ensure_ascii=False)
open(f"{R}/voix.js", "w").write("const VOIX=" + json.dumps({"dur": round(t, 2), "lignes": out}, ensure_ascii=False) + ";\n")
print("total", t)
