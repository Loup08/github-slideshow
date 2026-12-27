# Sabre bleu — test 8 s (1080×1920, 30 i/s)

Persos, décor, musique et bruitages faits par le code ; voix de synthèse Piper (`fr_FR-tom-medium`).

Depuis ce dossier, avec Python 3.13 :

```
pip install bpy numpy scipy pillow
python proj/scene.py out/final 720 1280 8 0 0:240:1   # images (~40 min sur 4 cœurs)
python proj/audio.py                                   # out/son.wav + out/words.json
python proj/post.py out/final sabre-bleu.mp4           # lumière, sous-titres, montage
```

- `scene.py` : modèles, décor, lumières, et `pose(t)` = toute l'animation en fonction du temps
- `audio.py` : musique, bruitages, calage de la voix
- `post.py` : halo, flash, sous-titres mot par mot, export (ffmpeg requis)
