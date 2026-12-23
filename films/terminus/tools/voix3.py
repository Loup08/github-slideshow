"""Annonces de la partie 3 (Kokoro, voix ff_siwis). Usage : KOKORO_DIR=/chemin/du/modele python tools/voix3.py"""
import os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.environ.get("KOKORO_DIR", "tts"); k = Kokoro(f"{D}/kokoro-v1.0.int8.onnx", f"{D}/voices-v1.0.bin")
for n, x, v in (("terminus", "Terminus. Tout le monde descend.", .74), ("prochain", "Prochain arrêt.", .85), ("chez-toi", "Chez toi.", .7)):
    s, sr = k.create(x, voice="ff_siwis", speed=v, lang="fr-fr"); s = np.asarray(s).squeeze(); on = np.flatnonzero(np.abs(s) > .012); s = s[max(0, on[0] - 480):on[-1] + 2400]; sf.write(f"{R}/voix/{n}.wav", s / np.abs(s).max() * .9, sr); print(n, sr, round(len(s) / sr, 2))
