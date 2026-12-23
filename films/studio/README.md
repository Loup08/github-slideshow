# Studio

Reel vertical (1080 × 1920, 60 i/s, 23,5 s) : neuf tableaux animés, un style chacun, tout dessiné en canvas.

| Fichier | Rôle |
| --- | --- |
| `texte.json` | Le texte de la voix off. `apres` : silence après la ligne, en secondes. |
| `scenes.js` | Les neuf tableaux. Chacun est une fonction `(g, t)`. |
| `reel.js` | Le montage : cartes, mots, fenêtres, caméra, liste des bruitages. Tout est calé sur la voix. |
| `tools/voix.py` | Voix (Kokoro, `ff_siwis`) et calage estimé mot par mot. |
| `tools/son.py` | Musique et bruitages synthétisés, puis mixage avec la voix. |
| `tools/render.js` | Export du MP4, ou de quelques images avec `--frames 2,8.3`. |
| `planche.html` | Les neuf tableaux côte à côte. |

```bash
pip install kokoro-onnx soundfile      # modèle : voir films/le-message/README.md
KOKORO_DIR=/chemin/du/modele python tools/voix.py
node tools/render.js --sons && python tools/son.py
node tools/render.js                   # export/studio.mp4
```

Pour le regarder sans exporter : ouvrir `index.html` et cliquer.

Les blocs de `reel.js` suivent les neuf lignes de `texte.json` et visent certains mots par leur position : si le nombre de mots d'une ligne change, vérifier les appels à `w_(ligne, mot)`.

Polices : Inter et JetBrains Mono (licence SIL OFL).
