# LE REFLET

Court film d'horreur en pixel art (62 s, 1080 × 1920). Les scènes sont dessinées en 108 × 192 pixels, puis `sale.js` leur donne l'ambiance de TERMINUS : matière, rouille, lumière, grain et palette, en 216 × 384. Les visages et les mains restent nets. Sans `sale.js`, on obtient la version propre.

- `pixel.js` : le moteur (rampes de couleur, contours automatiques) et `portrait()`, le visage et ses expressions.
- `film.js` : les scènes. Les temps sont dans `T`, les dialogues dans `DIT`.
- `tools/son.py` : musique et bruitages façon vieille console ; relit `T` et `DIT`, et utilise `../terminus/tools/outils.py`.

```bash
python tools/son.py
node ../studio/tools/render.js --dir . --fps 30 --crf 27    # export/reflet.mp4
```

Pour le regarder sans exporter : ouvrir `index.html` et cliquer.

## Aussi dans ce dossier

- `court.js` / `court.html` : version courte (20 s, en boucle), un remontage de `film.js`. Son : `tools/son_court.py`.
- `cache-oeil.js` : L'ŒIL caché dans la version courte, dans le miroir « vide » (de 9,7 s à 10,9 s).
- `terminus-3.js` / `terminus-3.html` : TERMINUS, partie 3, redessinée avec ce moteur. Son : `../terminus/tools/son3.py`, sans changement.

```bash
python tools/son_court.py
node ../studio/tools/render.js --dir . --page court.html --son son-court.wav --nom reflet-court --fps 30 --crf 25
node ../studio/tools/render.js --dir . --page terminus-3.html --son ../terminus/son-3.wav --nom terminus-3 --fps 30 --crf 16
```
