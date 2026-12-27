# TERMINUS

Court film d'horreur grunge en pixel art (18,5 s, 1080 × 1920, 30 i/s). L'image est calculée en 180 × 320, éclairée pixel par pixel, ramenée à 26 couleurs par tramage, puis agrandie 6 fois.

- `film.js` : l'image. L'objet `T` contient tous les temps ; le son les relit.
- `tools/son.py` : guitares, batterie, métro et néon, tous synthétisés.

```bash
python tools/son.py
node ../studio/tools/render.js --dir . --fps 30 --crf 25    # export/terminus.mp4
```

Pour le regarder sans exporter : ouvrir `index.html` et cliquer.

## Partie 2 : ce qu'il y a dans l'étui (19,2 s)

- `partie-2.js` : la suite. Elle réutilise le décor, la lumière et la palette de `film.js` ; ses temps sont dans `T2`, les accords du riff dans `COUPS`.
- `tools/son2.py` : sa bande-son (instruments communs dans `tools/outils.py`).

```bash
python tools/son2.py
node ../studio/tools/render.js --dir . --page partie-2.html --son son-2.wav --nom terminus-2 --fps 30 --crf 25
```

## Partie 3 : où va ce métro (60 s)

- `partie-3.js` : utilise `film.js` et `partie-2.js`. Temps dans `T3`, un plan par fonction (`wagon`, `plan3`, `visage3`, `course`, `couloir`, `cabine`).
- `visages.js` : les visages du personnage, fabriqués par `tools/visages.py` à partir de `../reflet/`. Ils sont rendus sans grain ni tramage.
- `cache-oeil.js` : L'ŒIL (héros de `../quai-zero/oeil.html`) caché parmi les passagers, de 56,9 s à la fin.
- `tools/voix3.py` : les annonces (Kokoro), enregistrées dans `voix/`. `tools/son3.py` : la bande-son.

```bash
python tools/son3.py
node ../studio/tools/render.js --dir . --page partie-3.html --son son-3.wav --nom terminus-3 --fps 30 --crf 29
```
