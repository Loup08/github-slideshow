# Le renard de papier

Court film vertical (1080 × 1920, 60 i/s, 16,5 s), en un seul plan : un renard en papier découpé poursuit un papillon, saute un ravin, et la nuit tombe.

- `film.js` : l'image et la liste des sons. Tout dépend du temps `t`.
- `tools/son.py` : musique et bruitages synthétisés.

```bash
node ../studio/tools/render.js --dir . --sons && python tools/son.py
node ../studio/tools/render.js --dir .      # export/renard.mp4
```

Pour le regarder sans exporter : ouvrir `index.html` et cliquer.
