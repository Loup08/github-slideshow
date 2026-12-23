# Le message

Série de courts-métrages d'horreur animés, au format vertical pour TikTok. Ils sont dessinés en canvas et rendus image par image.

| Fichier | Rôle |
| --- | --- |
| `BIBLE.md` | L'univers, les règles, les personnages et le style. À lire avant chaque nouvel épisode. |
| `engine.js` | Le moteur commun : décor, Léa, la chose, lumière, sous-titres, bibliothèque de sons, lecteur, export. |
| `cine.js` | Les gros plans, depuis la partie 2 : visage de Léa, œil, main, porte, poignée, judas, combiné, réveil, répondeur, escalier en perspective, grain et halo de pellicule. |
| `partie-1.js` | L'épisode : pistes de temps, caméra, sons, répliques. |
| `partie-1.voix.json` | Le texte des répliques (il sert aussi aux sous-titres). Le signe « \| » marque une pause. |
| `voix/sources/locales/` | Les prises retenues, une par réplique, faites en local avec Qwen3-TTS (modèle libre). |
| `voix/sources/timbres/` | La voix de référence de chaque personnage : elle garde le même timbre d'un épisode à l'autre. |
| `tools/voix_locales.py` | Le texte, le lieu et les effets de chaque réplique. Écrit les MP3 et `index.json`. |
| `tools/prises.py` | Fait dire une nouvelle phrase à un personnage. |
| `voix/partie-1/` | Les répliques finales (MP3) et leurs durées (`index.json`). |
| `index.html` | Le lecteur de la partie 1. |
| `partie-2.js`, `partie-2.html`, `voix/partie-2/` | La partie 2, « La porte ». La chose répète ce qu'elle a entendu. |
| `tools/decoupe.py`, `partie-N.decoupe.json`, `voix/sources/partie-N/` | Anciennes voix (ElevenLabs), gardées en secours. |
| `tools/voices.py` | Ancienne méthode, gardée en secours : voix Kokoro générées en local (moins naturelles). |
| `tools/render.js` | Exporte le MP4 TikTok : 1080 × 1920, 30 i/s, son mixé et limité. Plusieurs tronçons sont rendus en même temps. |

## Commandes

```bash
# 1. Les voix : placer les prises dans leur lieu et mesurer leurs durées
python tools/voix_locales.py

# Faire dire une nouvelle phrase à Léa (6 essais)
python tools/prises.py lea "Il y a quelqu'un ?" l20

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
2. Pour chaque phrase nouvelle, lancer `python tools/prises.py lea "…" l20` (ou `maman`, `porte`, `robot`), écouter les essais et garder le meilleur. La chose et le message n'ont pas de voix à eux : ce sont des prises de Léa, transformées par `voix_locales.py`.
3. Ranger les prises dans `voix/sources/locales/`, ajouter un tableau `P3` dans `tools/voix_locales.py` sur le modèle de `P2`, puis le lancer. Les durées s'affichent : elles fixent le montage.
4. Copier `partie-2.js` en `partie-3.js`. Garder la structure (répliques `VO`, lumière, liste des plans `SHOTS`, textes, `sound`), changer les temps et l'histoire. Mettre `voices:'voix/partie-3/'`.
5. Copier `partie-2.html` en `partie-3.html`, charger `partie-3.js` (après `engine.js` et `cine.js`), et réécrire le texte et la fiche de réalisation.
6. Lancer `node tools/render.js partie-3.html export/le-message-partie-3.mp4`.

Rôles des voix dans `voix_locales.py` : `lea`, `msg` (message du futur), `chose`, `robot` (répondeur), `maman` (au téléphone), `porte` (à travers la porte d'entrée), `souvenir` (une phrase qui revient en mémoire).

Réglages d'une réplique : `souffle` allonge le silence entre deux phrases, `phrase` ne garde que la première, `tempo` ralentit la chose. `index.json` contient aussi le volume image par image (`env`, pour les lèvres) et l'instant de chaque mot (`mots`, pour les sous-titres).

Un nouveau décor ou un nouveau personnage se dessine dans `engine.js` (plans larges) ou `cine.js` (gros plans), pour que les épisodes suivants en profitent aussi.
