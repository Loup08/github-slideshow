# LE REFLET

Court film d'horreur en pixel art (62 s, 1080 × 1920). L'image fait 108 × 192 pixels, chacun agrandi 10 fois : pas de grain, pas de dégradé, pas de flou.

- `pixel.js` : le moteur (rampes de couleur, contours automatiques) et `portrait()`, le visage et ses expressions.
- `film.js` : les scènes. Les temps sont dans `T`, les dialogues dans `DIT`.
- `tools/son.py` : musique et bruitages façon vieille console ; relit `T` et `DIT`, et utilise `../terminus/tools/outils.py`.

```bash
python tools/son.py
node ../studio/tools/render.js --dir . --fps 30 --crf 16    # export/reflet.mp4
```

Pour le regarder sans exporter : ouvrir `index.html` et cliquer.

## Aussi dans ce dossier

- `court.js` / `court.html` : version courte (20 s, en boucle), un remontage de `film.js`. Son : `tools/son_court.py`.
- `terminus-3.js` / `terminus-3.html` : TERMINUS, partie 3, redessinée avec ce moteur. Son : `../terminus/tools/son3.py`, sans changement.

```bash
python tools/son_court.py
node ../studio/tools/render.js --dir . --page court.html --son son-court.wav --nom reflet-court --fps 30 --crf 16
node ../studio/tools/render.js --dir . --page terminus-3.html --son ../terminus/son-3.wav --nom terminus-3 --fps 30 --crf 16
```
