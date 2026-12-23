# Le message · bible de la série

Tout ce qu'il faut garder identique d'un épisode à l'autre. À lire avant d'écrire la partie 3.

## Le pitch

Léa, la vingtaine, rentre seule dans la maison familiale un soir d'orage. Le répondeur reçoit des messages **venus de quelques minutes dans le futur**. Quelque chose vit à l'étage. Cette chose **imite les voix** de ceux qu'elle a entendus.

## Les règles du monde

Ne jamais les contredire.

1. Le répondeur annonce l'heure d'enregistrement d'un message. Cette heure est toujours **dans le futur**, de quelques minutes.
2. Un message du futur dit vrai sur ce qui va arriver, mais sans tout dire.
3. La chose imite toutes les voix qu'elle a entendues. Sa vraie voix, c'est celle de Léa, ralentie et très grave.
   Elle ne peut dire **que des phrases déjà entendues**, avec la même intonation. C'est ce qui la trahit (partie 2). Elle peut couper dans une phrase, jamais inventer un mot.
4. On ne voit jamais la chose en pleine lumière. On la devine dans le noir (ses yeux pâles) ou à contre-jour pendant un éclair.
5. Elle n'apparaît pas quand on la regarde en face. Elle avance quand on lui tourne le dos.
6. L'heure compte. Elle s'affiche en rouge sur le réveil, à la minute près.
7. Le temps boucle. À la fin de la partie 2, le réveil revient de 23:51 à 23:44 et le répondeur reçoit de nouveau le message de 23 h 47. Léa, elle, se souvient de tout.

## Ce qui s'est passé dans la partie 1

| Heure | Événement |
| --- | --- |
| 23:44 | Léa rentre. Le répondeur clignote : un message reçu « à 23 h 47 ». |
| 23:44 | Le message, avec sa propre voix : « Ne monte pas l'escalier. Il connaît ta voix. » |
| 23:45 | Des pas à l'étage. La chose appelle Léa avec sa voix. Un éclair la montre en haut de l'escalier. |
| 23:46 | La chose descend. Léa décroche le téléphone et compose un numéro. |
| 23:47 | Léa enregistre, sans le savoir, le message qu'elle a écouté. La chose est derrière elle : « Trop tard. » Noir. |
| après | « Message enregistré. » Puis un nouveau message, reçu « à 23 h 51 ». La voix de maman : « N'ouvre pas la porte. Ce n'est pas moi. » On frappe trois coups à la porte d'entrée. À suivre. |

## Ce qui s'est passé dans la partie 2 · « La porte »

| Heure | Événement |
| --- | --- |
| 23:48 | La lampe revient. Le combiné pend au bout de son fil. Léa est seule, la chose a disparu. |
| 23:48 | Trois coups. Derrière la porte, la voix de maman : « Léa ? C'est maman… ». Léa tend la main vers la poignée, se souvient du message et la retire. **La poignée tourne toute seule.** La chaîne tient. « Ce n'est pas elle. » |
| 23:49 | On cogne. La même phrase, exactement la même. « Tu as tes clés… Pourquoi tu frappes ? » Silence. |
| 23:50 | Léa regarde par le judas. Une silhouette au fond du couloir. La lumière saute : elle est tout près. Elle parle avec la voix de Léa : « Maman ? Tu es rentrée ? » (ses premiers mots de la partie 1). Noir. Un œil, collé au judas. |
| 23:51 | Le téléphone **décroché** sonne. Le répondeur enregistre maman, en direct : c'est le message de la partie 1. Les pieds quittent la porte, le couloir s'éteint. |
| 23:51 | Léa ferme les yeux, soulagée. À chaque coupure de lampe, la chose est plus près dans son dos. « Léa… » Une main sur son cou. |
| 23:51 → 23:44 | Tout se rembobine. « Vous avez un nouveau message. Reçu aujourd'hui, à 23 h 47. » Léa : « Non… Pas encore. » |
| 23:44 | Même heure, même voix, mais **le message a changé** : « Léa. C'est moi. Monte l'escalier. » Un éclair : la chose attend en haut. Noir. « Tu monterais, toi ? » |

Détail caché, à faire chercher en commentaire : après le rembobinage, le portrait accroché au mur a des yeux. C'est la chose.

## Les questions ouvertes pour la partie 3

- Le premier message disait « Ne monte pas l'escalier ». Celui-ci dit « Monte l'escalier ». Un message du futur dit toujours vrai (règle 2) : alors est-ce vraiment Léa qui parle ? La chose peut composer cet ordre avec des mots déjà entendus.
- Si c'est bien Léa, qu'a-t-elle appris à 23 h 47 qui vaille la peine de monter ?
- Combien sont-elles ? Une dehors, une à l'étage ? Ou une seule, qui est passée de la porte au salon en quelques secondes ?
- Maman est vraiment au téléphone à 23 h 51. Où est-elle ? Elle sait quelque chose (« Ce n'est pas moi »).
- Qui est sur le portrait ?

Pistes possibles : Léa monte, et l'étage est le salon vu d'en haut, avec elle-même en bas. Ou bien elle décroche avant le répondeur et parle enfin à maman.

## Les personnages

| Personnage | Apparence | Voix (Qwen3-TTS en local, effets dans `tools/voix_locales.py`) |
| --- | --- | --- |
| Léa | Sweat bleu-gris `#59607a`, jean `#3c4766`, queue de cheval brune qui suit chaque mouvement | Timbre `lea`, très légère réverbération de pièce |
| Le message | (voix seulement) | Voix de Léa, bande téléphone, cassette usée |
| La chose | Silhouette noire très grande et maigre, tête allongée, bras jusqu'aux genoux, doigts longs, yeux pâles | Voix de Léa à 0,72 de la hauteur normale, mêlée à un chuchotement et une octave grave, écho |
| Le répondeur | Boîtier gris, voyant rouge, compteur vert | Timbre `robot`, bande téléphone |
| Maman | Pas encore montrée à l'écran | Timbre `maman`, bande téléphone (`porte` : trop gentille, derrière la porte) |

Le visage de Léa (gros plans) est dans `cine.js`, fonction `face` : yeux noisette, taches de rousseur, mèche sur le front, sweat à capuche. Ses lèvres suivent le volume de la voix.

Pour montrer maman à l'image, ajouter une fonction `drawMaman` dans `engine.js`, sur le modèle de `drawLea`.

## Le décor : le salon

Coordonnées du monde, avec le sol à `y = 260` :

- À droite, la porte d'entrée (x 760 à 920), qui donne sur un couloir à la lumière chaude.
- Au centre gauche, la table (x −420 à −20), avec la lampe à abat-jour, le répondeur et le réveil.
- Au centre droit, la fenêtre (x 230 à 510), avec la pluie et des arbres en parallaxe.
- À gauche, l'escalier : il part du bas en x −480 et monte jusqu'au palier en x −960, y −330. En haut, une embrasure sombre.
- Dans le salon aussi : un cadre au portrait flou, une horloge murale, un plafonnier éteint, un tapis rouge, et un fauteuil au premier plan (parallaxe × 1,3).

## Le style, réglé par le skill Director

- **Lumière.** La lampe est la seule source chaude. Les éclairs sont froids et révèlent la chose. Le rouge est réservé au réveil et au voyant. La scène est peinte « éclairée » puis multipliée par une carte de lumière.
- **Mouvement.** Rien en linéaire. Anticipation avant chaque geste. La queue de cheval de Léa et les doigts de la chose ont du follow-through.
- **Plans.** Depuis la partie 2, un plan large ne sert qu'à situer. L'histoire se raconte en gros plans : visage, œil, main, poignée, réveil, répondeur. Jamais deux fois de suite la même valeur de plan sur le même sujet.
- **Caméra.** Une avancée lente pendant la tension, un punch-in sur les révélations, une caméra portée dès que la peur monte. Les coupes se font sur l'action.
- **Son.** Pluie, drone grave qui monte, bruitages synthétisés calés à l'image près. Un silence complet juste avant chaque climax. L'ambiance baisse sous les voix.
- **Polices.** Special Elite pour les titres et la voix de la chose. VT323 pour les chiffres. Inter pour les sous-titres.

## Le format TikTok

- 1080 × 1920, 30 images par seconde, H.264 et AAC, environ −17 LUFS.
- Sous-titres mot par mot, centrés à y ≈ 1505. Rien d'important dans les 250 px du haut, les 400 px du bas, ni contre le bord droit (les boutons).
- On ouvre sur une accroche : le moment le plus fort, au ralenti, puis « Trois minutes plus tôt ».
- On termine sur un cliffhanger et un carton « À suivre · Partie N+1 ».
