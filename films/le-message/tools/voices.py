"""Génère les voix d'un épisode du « Message » avec Kokoro (voix française ff_siwis).

Usage :
    python tools/voices.py partie-1        # lit partie-1.voix.json, écrit voix/partie-1/*.mp3 + index.json

Il faut : pip install kokoro-onnx soundfile, ffmpeg, et les fichiers du modèle
kokoro-v1.0.int8.onnx et voices-v1.0.bin (releases GitHub de thewh1teagle/kokoro-onnx),
dans le dossier indiqué par KOKORO_DIR (par défaut : ./tts).

Chaque personnage part de la même voix de base, puis passe par sa propre chaîne d'effets.
C'est voulu : dans l'histoire, la chose imite les voix.
"""
import json, os, subprocess, sys, tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# vitesse Kokoro et chaîne ffmpeg par personnage
ROLES = {
    # Léa : voix nette, petite pièce
    "lea":   (0.96, "highpass=f=90,aecho=0.8:0.4:35:0.10,loudnorm=I=-16:TP=-1.5:LRA=7"),
    # le message du répondeur : bande téléphone, cassette usée
    "msg":   (0.86, "highpass=f=330,lowpass=f=3300,acrusher=bits=9:mix=0.3:mode=log,aecho=0.8:0.3:22:0.12,loudnorm=I=-18:TP=-1.5:LRA=7"),
    # le répondeur : plus grave, formants décalés, numérique
    "robot": (1.00, "rubberband=pitch=0.80:formant=shifted,highpass=f=220,lowpass=f=3900,acrusher=bits=8:mix=0.22:mode=lin,loudnorm=I=-18:TP=-1.5:LRA=7"),
    # maman : un peu plus grave, au téléphone
    "maman": (0.94, "rubberband=pitch=0.90:formant=shifted,highpass=f=320,lowpass=f=3300,acrusher=bits=10:mix=0.25:mode=log,loudnorm=I=-18:TP=-1.5:LRA=7"),
}
# la chose : la voix de Léa, très descendue, doublée d'une octave fantôme, avec écho
CHOSE = (0.88, "[0:a]asplit=2[a][b];"
               "[a]asetrate=24000*0.60,aresample=24000[low];"
               "[b]asetrate=24000*0.60,aresample=24000,rubberband=pitch=2.4,volume=0.22[hi];"
               "[low][hi]amix=inputs=2:normalize=0,aecho=0.8:0.8:140|290:0.32|0.18,lowpass=f=5200,loudnorm=I=-15:TP=-1.5:LRA=9")


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def main(ep):
    spec = json.load(open(os.path.join(ROOT, f"{ep}.voix.json"), encoding="utf-8"))
    out_dir = os.path.join(ROOT, "voix", ep)
    os.makedirs(out_dir, exist_ok=True)
    kdir = os.environ.get("KOKORO_DIR", "tts")
    k = Kokoro(os.path.join(kdir, "kokoro-v1.0.int8.onnx"), os.path.join(kdir, "voices-v1.0.bin"))
    index = {}
    for line in spec["lines"]:
        role = line["role"]
        speed, chain = CHOSE if role == "chose" else ROLES[role]
        speed = line.get("speed", speed)
        # « | » découpe la réplique : chaque morceau est dit séparément, avec une pause entre les deux
        import numpy as np
        parts, sr = [], 24000
        for i, piece in enumerate(line["say"].split("|")):
            s, sr = k.create(piece.strip(), voice="ff_siwis", speed=speed, lang="fr-fr")
            if i:
                parts.append(np.zeros(int(sr * line.get("pause", 0.4)), dtype=s.dtype))
            parts.append(s)
        samples = np.concatenate(parts)
        with tempfile.TemporaryDirectory() as tmp:
            raw = os.path.join(tmp, "raw.wav")
            sf.write(raw, samples, sr)
            out = os.path.join(out_dir, line["id"] + ".mp3")
            flt = ["-filter_complex", chain] if role == "chose" else ["-af", chain]
            # 0,25 s de silence avant/après pour que les échos ne soient pas coupés
            run(["ffmpeg", "-y", "-i", raw, *flt, "-ar", "44100", "-ac", "1",
                 "-c:a", "libmp3lame", "-b:a", "128k", os.path.join(tmp, "fx.mp3")])
            run(["ffmpeg", "-y", "-i", os.path.join(tmp, "fx.mp3"), "-af",
                 "areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
                 "silenceremove=start_periods=1:start_threshold=-50dB,apad=pad_dur=0.15",
                 "-c:a", "libmp3lame", "-b:a", "128k", out])
        dur = float(subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).decode().strip())
        index[line["id"]] = {"role": role, "sub": line["sub"], "dur": round(dur, 2)}
        print(f'{line["id"]:4} {role:6} {dur:5.2f}s  {line["sub"]}')
    json.dump(index, open(os.path.join(out_dir, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "partie-1")
