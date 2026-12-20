# Le message · bible de la série

Tout ce qu'il faut garder identique d'un épisode à l'autre. À lire avant d'écrire la partie 3.

## Le pitch

Léa, la vingtaine, rentre seule dans la maison familiale un soir d'orage. Le répondeur reçoit des messages **venus de quelques minutes dans le futur**. Quelque chose vit à l'étage. Cette chose **imite les voix** de ceux qu'elle a entendus.

## Les règles du monde

Ne jamais les contredire.

1. Le répondeur annonce l'heure d'enregistrement d'un message. Cette heure est toujours **dans le futur**, de quelques minutes.
2. Un message du futur dit vrai sur ce qui va arriver, mais sans tout dire.
3. La chose imite toutes les voix qu'elle a entendues. Sa vraie voix, c'est celle de Léa, ralentie et très grave.
   Elle ne peut dire **que des phrases déjà entendues**, mot pour mot, avec la même intonation. C'est ce qui la trahit (partie 2).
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
| 23:48 | La lampe revient. Léa est vivante, seule, le combiné à la main. La chose a disparu. |
| 23:48 | On frappe. Derrière la porte, la voix de maman : « Léa ? C'est maman… ». Léa s'approche, se souvient du message et retire sa main. « Ce n'est pas elle. » |
| 23:49 | On refrappe. La même phrase, exactement la même. « Tu as tes clés… Pourquoi tu frappes ? » Silence. |
| 23:50 | Derrière la porte, la voix de Léa elle-même : « Maman ? Tu es rentrée ? » (ses premiers mots de la partie 1). Léa recule. |
| 23:51 | Le téléphone sonne. Le répondeur décroche : maman laisse, en direct, le message de la partie 1. « Message enregistré. » Léa ne lui tourne pas le dos. |
| 23:51 | Les pieds quittent le bas de la porte. Le couloir s'éteint. |
| 23:51 → 23:44 | Tout se rembobine. Le réveil revient à 23:44. « Vous avez un nouveau message. Reçu à 23 h 47. » Léa : « Non… Pas encore. » |
| 23:44 | En haut de l'escalier, deux yeux. « Léa… Viens. Monte. » Noir. À suivre. |

## Les questions ouvertes pour la partie 3

- Léa est dans la boucle, mais elle se souvient. Peut-elle changer ce qui arrive, alors que les messages du futur disent toujours vrai ?
- Qui frappait à la porte ? La chose, qui avait entendu le message de maman sur le répondeur. Mais alors, combien sont-elles ? Une à l'étage, une dehors ?
- Maman est vraiment au téléphone à 23 h 51. Où est-elle ? Elle sait quelque chose (« Ce n'est pas moi »).
- Qui a enregistré le premier message de 23 h 47, au tout premier tour de la boucle ?

Pistes possibles : Léa ne monte pas, et cette fois c'est elle qui enregistre un autre message, pour se prévenir de la porte. Ou bien elle décroche avant que le répondeur ne parte, et parle à maman.

## Les personnages

| Personnage | Apparence | Voix (ElevenLabs via Higgsfield, effets dans `tools/decoupe.py`) |
| --- | --- | --- |
| Léa | Sweat bleu-gris `#59607a`, jean `#3c4766`, queue de cheval brune qui suit chaque mouvement | Elodie, écho léger de petite pièce |
| Le message | (voix seulement) | Voix de Léa, bande téléphone, cassette usée |
| La chose | Silhouette noire très grande et maigre, tête allongée, bras jusqu'aux genoux, doigts longs, yeux pâles | Voix de Léa (Elodie) à 0,62 de la hauteur normale, doublée d'une octave fantôme, écho |
| Le répondeur | Boîtier gris, voyant rouge, compteur vert | Arthur, bande étroite, léger grain numérique |
| Maman | Pas encore montrée à l'écran | Giselle, bande téléphone |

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
- **Caméra.** Une avancée lente pendant la tension, un punch-in sur les révélations, une caméra portée dès que la peur monte. Les coupes se font sur l'action.
- **Son.** Pluie, drone grave qui monte, bruitages synthétisés calés à l'image près. Un silence complet juste avant chaque climax. L'ambiance baisse sous les voix.
- **Polices.** Special Elite pour les titres et la voix de la chose. VT323 pour les chiffres. Inter pour les sous-titres.

## Le format TikTok

- 1080 × 1920, 30 images par seconde, H.264 et AAC, environ −17 LUFS.
- Sous-titres mot par mot, centrés à y ≈ 1505. Rien d'important dans les 250 px du haut, les 400 px du bas, ni contre le bord droit (les boutons).
- On ouvre sur une accroche : le moment le plus fort, au ralenti, puis « Trois minutes plus tôt ».
- On termine sur un cliffhanger et un carton « À suivre · Partie N+1 ».
