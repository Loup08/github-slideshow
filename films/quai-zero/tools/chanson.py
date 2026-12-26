"""La chanson QUAI ZERO (paroles originales), chantée par ACE-Step 1.5 XL turbo (licence MIT).
Usage : python tools/chanson.py DOSSIER graine [graine...]   (pip install torch diffusers transformers accelerate soundfile)"""
import sys, time, torch, soundfile as sf
from diffusers import AceStepPipeline
STYLE = "melancholic french cloud rap, sad emo trap, intimate autotuned male vocal, clear french diction, dark ambient pads, lo-fi detuned piano, deep 808 bass, crisp hi-hats, night subway atmosphere, emotional catchy chorus"
PAROLES = """[Verse]
Dernier métro, y a plus personne
Ton nom s'allume, mon cœur résonne
J'ai dormi trois stations trop loin
Dans la vitre on me tient la main

[Chorus]
Ramène-moi au quai zéro
Là où la nuit connaît ma peau
J'ai beau courir, j'ai beau changer
Mon reflet veut pas me lâcher"""
if __name__ == "__main__":
    torch.set_num_threads(4); p = AceStepPipeline.from_pretrained("ACE-Music/acestep-v15-xl-turbo-diffusers", torch_dtype=torch.bfloat16, low_cpu_mem_usage=True)
    for g in sys.argv[2:]:
        t = time.time(); a = p(prompt=STYLE, lyrics=PAROLES, audio_duration=34., vocal_language="fr", num_inference_steps=8, bpm=140, keyscale="F minor", timesignature="4", generator=torch.Generator().manual_seed(int(g))).audios[0]
        sf.write(f"{sys.argv[1]}/prise-{g}.wav", a.float().cpu().numpy().T, 48000); print(g, tuple(a.shape), round(time.time() - t), "s", flush=True)
