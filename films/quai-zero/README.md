# Clips à paroles

Même ambiance que `../reflet` et `../terminus`, montée sur une musique. `outils-clip.js` : la typo et les plans communs.

- `rechute.html` / `rechute.js` : JOUR ZÉRO, edit de 24 s calé sur 130 bpm. Le morceau est protégé, il n'est pas dans le dépôt : on exporte la vidéo sans son et on ajoute le titre officiel dans TikTok (passage 1:26,35 → 1:50,81).
- `index.html` / `clip.js` : QUAI ZÉRO, paroles originales. Il manque la voix (`tools/chanson.py`), le minutage est provisoire.

```bash
python tools/rechute.py morceau.wav
node ../studio/tools/render.js --dir . --page rechute.html --son rechute.wav --nom jour-zero --fps 30 --crf 24
```
