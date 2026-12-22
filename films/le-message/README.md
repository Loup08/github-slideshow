# Le message

Série de courts-métrages d'horreur animés, au format vertical pour TikTok. Ils sont dessinés en canvas et rendus image par image.

| Fichier | Rôle |
| --- | --- |
| `BIBLE.md` | L'univers, les règles, les personnages et le style. À lire avant chaque nouvel épisode. |
| `engine.js` | Le moteur commun : décor, Léa, la chose, lumière, sous-titres, bibliothèque de sons, lecteur, export. |
| `cine.js` | Les gros plans, depuis la partie 2 : visage de Léa, œil, main, porte, poignée, judas, combiné, réveil, répondeur, escalier en perspective, grain et halo de pellicule. |
| `partie-1.js` | L'épisode : pistes de temps, caméra, sons, répliques. |
| `partie-1.voix.json` | Le texte des répliques (il sert aussi aux sous-titres). Le signe « \| » marque une pause. |
| `voix/sources/partie-1/` | Les prises brutes : une par voix (Léa, répondeur, maman), générées avec ElevenLabs via Higgsfield. |
| `partie-1.decoupe.json` | Où commence et finit chaque réplique dans les prises brutes, et quel personnage la dit. |
| `voix/partie-1/` | Les répliques finales (MP3) et leurs durées (`index.json`). |
| `index.html` | Le lecteur de la partie 1. |
| `partie-2.js`, `partie-2.html`, `partie-2.decoupe.json`, `voix/partie-2/` | La partie 2, « La porte ». Elle reprend des prises de la partie 1 : la chose répète ce qu'elle a entendu. |
| `tools/decoupe.py` | Découpe les prises brutes en répliques et applique les effets de chaque personnage (ffmpeg seul). |
| `tools/voices.py` | Ancienne méthode, gardée en secours : voix Kokoro générées en local (moins naturelles). |
| `tools/render.js` | Exporte le MP4 TikTok : 1080 × 1920, 30 i/s, son mixé et limité. Plusieurs tronçons sont rendus en même temps. |

## Commandes

```bash
# 1. Les voix : découper les prises brutes en répliques (il faut seulement ffmpeg)
python tools/decoupe.py partie-1

# Pour trouver les temps de coupe d'une nouvelle prise : les silences entre les phrases
ffmpeg -i voix/sources/partie-1/lea.mp3 -af silencedetect=n=-35dB:d=0.3 -f null - 2>&1 | grep silence_

# 2. Regarder : servir le dossier, puis ouvrir index.html
npx serve .

# 3. Exporter la vidéo (il faut playwright et ffmpeg) : export/le-message-partie-1.mp4
node tools/render.js index.html export/le-message-partie-1.mp4
node tools/render.js partie-2.html export/le-message-partie-2.mp4

# Écouter le mixage seul (quelques secondes de calcul)
node tools/render.js partie-2.html export/mix.wav --audio

# Vérifier quelques images sans tout exporter
node tools/render.js index.html export/test.mp4 --frames 5,30,70
```

## Faire la partie suivante

Le plus simple : demander à Claude « Fais la partie 3 du Message », dans une session qui a accès à ce dépôt. Tout ce qu'il faut est dans `BIBLE.md` et dans ces fichiers.

À la main :

Exemple pour la partie 3 (partir de la partie 2, la plus récente) :

1. Écrire les nouvelles répliques. Réutiliser ce qui existe dès que l'histoire le permet : la chose ne dit que des phrases déjà entendues, donc ses répliques sont des découpes des prises existantes.
2. Générer une prise par voix avec ElevenLabs sur Higgsfield (Elodie pour Léa, Arthur pour le répondeur, Giselle pour maman) : toutes les répliques d'un personnage dans un seul texte, séparées par des points de suspension. Une prise par voix coûte moins cher et garde le même ton. La chose et le message n'ont pas de prise : ce sont des répliques de Léa, transformées par `decoupe.py`. On peut aussi enregistrer sa propre voix.
3. Ranger les prises dans `voix/sources/partie-3/`, écrire `partie-3.decoupe.json` sur le modèle de `partie-2.decoupe.json` (une découpe peut venir de n'importe quelle prise), puis lancer `python tools/decoupe.py partie-3`. Les durées s'affichent : elles fixent le montage.
4. Copier `partie-2.js` en `partie-3.js`. Garder la structure (répliques `VO`, lumière, liste des plans `SHOTS`, textes, `sound`), changer les temps et l'histoire. Mettre `voices:'voix/partie-3/'`.
5. Copier `partie-2.html` en `partie-3.html`, charger `partie-3.js` (après `engine.js` et `cine.js`), et réécrire le texte et la fiche de réalisation.
6. Lancer `node tools/render.js partie-3.html export/le-message-partie-3.mp4`.

Rôles des voix dans `decoupe.py` : `lea`, `msg` (message du futur), `chose`, `robot` (répondeur), `maman` (au téléphone), `porte` (à travers la porte d'entrée), `souvenir` (une phrase qui revient en mémoire).

Dans `partie-N.decoupe.json`, `parts` colle plusieurs morceaux d'une prise en une réplique (c'est ainsi que « Monte l'escalier. » est tiré de « Ne monte pas l'escalier. ») et `tempo` la ralentit. `decoupe.py` écrit aussi le volume de chaque voix, image par image, pour faire bouger les lèvres.

Un nouveau décor ou un nouveau personnage se dessine dans `engine.js` (plans larges) ou `cine.js` (gros plans), pour que les épisodes suivants en profitent aussi.
