# Clips à paroles

Même ambiance que `../reflet` et `../terminus`, montée sur une musique. `outils-clip.js` : la typo et les plans communs.

- `rechute.html` / `rechute.js` : JOUR ZÉRO, edit de 24 s calé sur 130 bpm. Le morceau est protégé, il n'est pas dans le dépôt : on exporte la vidéo sans son et on ajoute le titre officiel dans TikTok (passage 1:26,35 → 1:50,81).
- `os.html` / `os.js` : CHAQUE LUNDI, nouvelle animation sur le même passage, avec le squelette au bonnet rouge. Même son, même minutage (`rechute-temps.js`) ; export avec `--page os.html --nom chaque-lundi`.
- `ombre.html` / `ombre.js` : L'OMBRE, 24 s, même passage, avec un humain dont l'ombre continue de fumer ; export avec `--page ombre.html --son rechute.wav --nom l-ombre`.
- `fil.html` / `fil.js` : LE FIL, 24 s, même passage, à l'encre et sans le moteur pixel : chaque trait se transforme en un trait du plan suivant ; export avec `--page fil.html --son rechute.wav --nom le-fil --crf 21`.
- `ombre-2.html` et `fil-2.html` : les deux mêmes films sur le début du morceau (0:00 → 0:22,6). Rythme : `python tools/rechute.py morceau.wav debut 6.5016 14 35` ; export avec `--son debut.wav` et `--nom l-ombre-debut` ou `--nom le-fil-debut`. Les plans communs restent dans `ombre.js` et `fil.js`.
- `tele.html` / `tele.js` : TÊTE DE TÉLÉ, 22,6 s, début du morceau (`debut-temps.js`), dessin animé vectoriel sans le moteur pixel ; export avec `--page tele.html --son debut.wav --nom tete-de-tele --crf 20`. Le haut de l'image reste libre pour les sous-titres.
- `oeil.html` / `oeil.js` : L'ŒIL, même passage et mêmes outils que `tele.js` (chargé avant), avec un œil géant en doudoune, seul œil du film : ses potes et sa copine sont Braise, Démon et Cagoule (`trio.js`, `QUI='oeil'`) ; export avec `--page oeil.html --son debut.wav --nom oeil --crf 20`.
- `enfer.html` / `enfer.js` : ENFER, 23,9 s, 123 bpm, avec L'ŒIL (chargé après `trio.js`), sur un autre morceau, protégé lui aussi (0:24,5 → 0:48,4). Rythme : `python tools/rechute.py morceau.wav enfer 31.31 14 35 123` ; export avec `--page enfer.html --son enfer.wav --nom enfer --crf 21`.
- `enfer-long.html` / `enfer-long.js` : ENFER, version longue, 46,8 s (0:15,7 → 1:02,5), chargée après `enfer.js` : 11 plans en plus et le personnage de Maman. Rythme : `python tools/rechute.py morceau.wav enfer-long 31.31 32 64 123` ; export avec `--page enfer-long.html --son enfer-long.wav --nom enfer-long --crf 23`.
- `hades.html` / `hades.js` : HADÈS, 40 s à 120 bpm (0:24,4 → 1:04,4), chargée après `enfer.js` et `enfer-long.js`. Rythme : `python tools/rechute.py morceau.wav hades 32.41 16 64 120` ; export avec `--page hades.html --son hades.wav --nom hades --crf 23`.
- `persos.html` : planche des six personnages proposés.
- `braise.html`, `cagoule.html`, `demon.html` : même passage que `oeil.html`, un personnage par page ; tout est dans `trio.js` (chargé après `tele.js` et `oeil.js`, personnage choisi par `window.QUI`). Export : `--page braise.html --son debut.wav --nom braise --crf 21`.
- `papillon.html` / `papillon.js` : LA LUMIÈRE, 24 s, même passage et même rythme que `os.html` (`rechute-temps.js`), avec un papillon de nuit ; export avec `--page papillon.html --son rechute.wav --nom la-lumiere`.
- `graal.html` / `graal.js` : LE GRAAL, 22 s, un autre passage du même morceau (0:27,73 → 0:49,88). Rythme : `python tools/rechute.py morceau.wav graal 36.96 20 28` ; export avec `--page graal.html --son graal.wav --nom le-graal`.
- `outils-anim.js` : montage et aplats communs à `os.js` et `graal.js`.
- `index.html` / `clip.js` : QUAI ZÉRO, paroles originales. Il manque la voix (`tools/chanson.py`), le minutage est provisoire.

```bash
python tools/rechute.py morceau.wav
node ../studio/tools/render.js --dir . --page rechute.html --son rechute.wav --nom jour-zero --fps 30 --crf 24
```
