"""Fait dire une nouvelle phrase à un personnage du « Message » (modèle libre Qwen3-TTS, sur l'ordinateur, sans GPU).

Usage : python tools/prises.py lea "Il y a quelqu'un ?" l20        # 6 essais dans prises/l20_0.wav … l20_5.wav
Il faut : pip install qwen-tts soundfile, et le modèle Qwen/Qwen3-TTS-12Hz-1.7B-Base (dossier dans QWEN_TTS, sinon téléchargé).
Écouter les essais, garder le meilleur dans voix/sources/locales/l20.flac, puis l'ajouter dans tools/voix_locales.py.
"""
import json, os, sys
import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = os.path.join(ROOT, 'voix/sources/timbres')
if __name__ == '__main__':
    qui, texte, nom = sys.argv[1:4]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 6; os.makedirs('prises', exist_ok=True)
    m = Qwen3TTSModel.from_pretrained(os.environ.get('QWEN_TTS', 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'), device_map='cpu', dtype=torch.bfloat16); torch.manual_seed(1)
    p = m.create_voice_clone_prompt(ref_audio=f'{T}/{qui}.flac', ref_text=json.load(open(T + '/textes.json', encoding='utf-8'))[qui])
    w, sr = m.generate_voice_clone(text=[texte] * n, language=['French'] * n, voice_clone_prompt=p * n if isinstance(p, list) else p, max_new_tokens=130)
    for j, q in enumerate(w): sf.write(f'prises/{nom}_{j}.wav', q, sr)
