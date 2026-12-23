# TERMINUS

Court film d'horreur grunge en pixel art (18,5 s, 1080 × 1920, 30 i/s). L'image est calculée en 180 × 320, éclairée pixel par pixel, ramenée à 26 couleurs par tramage, puis agrandie 6 fois.

- `film.js` : l'image. L'objet `T` contient tous les temps ; le son les relit.
- `tools/son.py` : guitares, batterie, métro et néon, tous synthétisés.

```bash
python tools/son.py
node ../studio/tools/render.js --dir . --fps 30 --crf 25    # export/terminus.mp4
```

Pour le regarder sans exporter : ouvrir `index.html` et cliquer.
