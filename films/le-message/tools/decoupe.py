"""Découpe des prises de voix enregistrées (ElevenLabs, ou ta propre voix) en répliques,
et applique à chacune la chaîne d'effets de son personnage.

Usage : python tools/decoupe.py partie-1    # lit partie-1.decoupe.json, écrit voix/partie-1/*.mp3 + index.json
Il faut seulement ffmpeg (rubberband inclus). Les temps start/end sont en secondes dans la prise source.
"""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Les voix sources sont déjà naturelles : les effets restent légers, sauf pour la chose.
CHAINS = {
    "lea":   "highpass=f=80,aecho=0.8:0.35:30:0.08,loudnorm=I=-16:TP=-1.5:LRA=9",
    "msg":   "highpass=f=330,lowpass=f=3300,acrusher=bits=10:mix=0.25:mode=log,aecho=0.8:0.3:22:0.1,loudnorm=I=-18:TP=-1.5:LRA=9",
    "robot": "highpass=f=200,lowpass=f=4200,acrusher=bits=9:mix=0.15:mode=lin,loudnorm=I=-18:TP=-1.5:LRA=9",
    "maman": "highpass=f=320,lowpass=f=3300,acrusher=bits=10:mix=0.2:mode=log,loudnorm=I=-18:TP=-1.5:LRA=9",
    # une voix entendue à travers la porte d'entrée : étouffée, avec la résonance du couloir
    "porte": "highpass=f=140,lowpass=f=950,aecho=0.8:0.5:19|41:0.32|0.2,volume=1.4,loudnorm=I=-19:TP=-1.5:LRA=9",
    # un message qui revient en mémoire : bande téléphone et long écho
    "souvenir": "highpass=f=320,lowpass=f=3300,acrusher=bits=10:mix=0.2:mode=log,aecho=0.8:0.7:240|500:0.45|0.28,loudnorm=I=-19:TP=-1.5:LRA=9",
    # la voix de Léa, très descendue, doublée d'une octave fantôme, avec écho
    "chose": "[0:a]aresample=24000,asplit=2[a][b];[a]asetrate=24000*0.62,aresample=24000[low];"
             "[b]asetrate=24000*0.62,aresample=24000,rubberband=pitch=2.4,volume=0.2[hi];"
             "[low][hi]amix=inputs=2:normalize=0,aecho=0.8:0.8:140|290:0.32|0.18,lowpass=f=5200,loudnorm=I=-15:TP=-1.5:LRA=9",
}


def main(ep):
    spec = json.load(open(os.path.join(ROOT, f"{ep}.decoupe.json"), encoding="utf-8"))
    out_dir = os.path.join(ROOT, "voix", ep)
    os.makedirs(out_dir, exist_ok=True)
    index = {}
    for cut in spec["cuts"]:
        src = os.path.join(ROOT, spec["sources"][cut["src"]])
        out = os.path.join(out_dir, cut["id"] + ".mp3")
        chain = CHAINS[cut["role"]]
        fade = f"afade=t=in:d=0.03,afade=t=out:st={max(0, cut['end'] - cut['start'] - 0.06):.2f}:d=0.06"
        if cut["role"] == "chose":
            flt = ["-filter_complex", chain.replace("[0:a]", f"[0:a]{fade},")]
        else:
            flt = ["-af", f"{fade},{chain},apad=pad_dur=0.12"]
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(cut["start"]), "-to", str(cut["end"]), "-i", src,
                        *flt, "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "160k", out], check=True)
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).decode())
        index[cut["id"]] = {"role": cut["role"], "sub": cut["sub"], "dur": round(dur, 2)}
        print(f'{cut["id"]:4} {cut["role"]:6} {dur:5.2f}s  {cut["sub"]}')
    json.dump(index, open(os.path.join(out_dir, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "partie-1")
