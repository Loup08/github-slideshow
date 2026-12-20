# Le message

Série de courts-métrages d'horreur animés, au format vertical pour TikTok. Ils sont dessinés en canvas et rendus image par image.

| Fichier | Rôle |
| --- | --- |
| `BIBLE.md` | L'univers, les règles, les personnages et le style. À lire avant chaque nouvel épisode. |
| `engine.js` | Le moteur commun : décor, Léa, la chose, lumière, sous-titres, bibliothèque de sons, lecteur, export. |
| `partie-1.js` | L'épisode : pistes de temps, caméra, sons, répliques. |
| `partie-1.voix.json` | Le texte des répliques. Le signe « \| » découpe une réplique avec une pause. |
| `voix/partie-1/` | Les voix générées (MP3) et leurs durées (`index.json`). |
| `index.html` | Le lecteur de la partie 1. |
| `tools/voices.py` | Génère les voix avec Kokoro (voix française `ff_siwis`) et ffmpeg. |
| `tools/render.js` | Exporte le MP4 TikTok : 1080 × 1920, 30 i/s, son mixé. |

## Commandes

```bash
# 1. Les voix (il faut kokoro-onnx, soundfile, ffmpeg et les fichiers du modèle dans ./tts)
pip install kokoro-onnx soundfile
mkdir -p tts && cd tts
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd .. && python tools/voices.py partie-1

# 2. Regarder : servir le dossier, puis ouvrir index.html
npx serve .

# 3. Exporter la vidéo (il faut playwright et ffmpeg) : export/le-message-partie-1.mp4
node tools/render.js index.html export/le-message-partie-1.mp4

# Vérifier quelques images sans tout exporter
node tools/render.js index.html export/test.mp4 --frames 5,30,70
```

## Faire la partie 2

Le plus simple : demander à Claude « Fais la partie 2 du Message », dans une session qui a accès à ce dépôt. Tout ce qu'il faut est dans `BIBLE.md` et dans ces fichiers.

À la main :

1. Copier `partie-1.voix.json` en `partie-2.voix.json`, et y écrire les nouvelles répliques.
2. Lancer `python tools/voices.py partie-2`. Les durées s'affichent : elles fixent le montage.
3. Copier `partie-1.js` en `partie-2.js`. Garder la structure (répliques, lumière, Léa, la chose, caméra, `frame`, `sound`), changer les temps et l'histoire. Mettre `voices:'voix/partie-2/'`.
4. Copier `index.html` en `partie-2.html`, et charger `partie-2.js` à la place de `partie-1.js`.
5. Lancer `node tools/render.js partie-2.html export/le-message-partie-2.mp4`.

Un nouveau décor ou un nouveau personnage se dessine dans `engine.js`, pour que les épisodes suivants en profitent aussi.
