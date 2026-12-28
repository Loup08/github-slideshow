# Montage

| Dossier | Contenu |
| --- | --- |
| `rushes/` | les vidéos à monter (jamais modifiées) |
| `rushes/edit/` | créé par video-use : transcriptions, coupes, essais |
| `references/` | les vidéos dont on veut noter le style |
| `bruitages/` | les sons créés avec ElevenLabs |
| `rendus/` | les vidéos finies |

Ce dépôt est public : le contenu de ces dossiers est ignoré par git et ne part pas sur GitHub.
Il disparaît aussi quand la session cloud est supprimée : récupère tes rendus avant.

## Les outils

| Étape | Outil | Notes |
| --- | --- | --- |
| Noter un style | claude-video (skill `watch`) | en local : `--engine local` |
| Couper les blancs et les « euh » | video-use | demande la clé ElevenLabs |
| Sous-titres mot à mot | WhisperX | `--model large-v3-turbo --language fr --device cpu --compute_type int8 --align_model jonatasgrosman/wav2vec2-large-xlsr-53-french` |
| Animations et assemblage | HyperFrames | `hyperframes lint`, puis `hyperframes render` |
| Bruitages | ElevenLabs (skill `sound-effects`) | `elevenlabs text-to-sound-effects convert` |

- WhisperX se lance **après** la coupe, sur la vidéo coupée : les temps des mots tombent juste.
- La fin d'un mot suivi d'une virgule ou d'un point peut déborder sur le blanc : se fier au début des mots.

## La clé ElevenLabs

Elle est rangée dans les secrets réseau de l'environnement cloud, pas dans ce dossier.
Les outils refusent de démarrer sans variable : mettre `ELEVENLABS_API_KEY=proxy-injected`
devant la commande. Ce n'est pas la clé, la vraie est ajoutée en chemin.
