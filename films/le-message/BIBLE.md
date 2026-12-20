# Le message · bible de la série

Tout ce qu'il faut garder identique d'un épisode à l'autre. À lire avant d'écrire la partie 2.

## Le pitch

Léa, la vingtaine, rentre seule dans la maison familiale un soir d'orage. Le répondeur reçoit des messages **venus de quelques minutes dans le futur**. Quelque chose vit à l'étage. Cette chose **imite les voix** de ceux qu'elle a entendus.

## Les règles du monde

Ne jamais les contredire.

1. Le répondeur annonce l'heure d'enregistrement d'un message. Cette heure est toujours **dans le futur**, de quelques minutes.
2. Un message du futur dit vrai sur ce qui va arriver, mais sans tout dire.
3. La chose imite toutes les voix qu'elle a entendues. Sa vraie voix, c'est celle de Léa, ralentie et très grave.
4. On ne voit jamais la chose en pleine lumière. On la devine dans le noir (ses yeux pâles) ou à contre-jour pendant un éclair.
5. Elle n'apparaît pas quand on la regarde en face. Elle avance quand on lui tourne le dos.
6. L'heure compte. Elle s'affiche en rouge sur le réveil, à la minute près.

## Ce qui s'est passé dans la partie 1

| Heure | Événement |
| --- | --- |
| 23:44 | Léa rentre. Le répondeur clignote : un message reçu « à 23 h 47 ». |
| 23:44 | Le message, avec sa propre voix : « Ne monte pas l'escalier. Il connaît ta voix. » |
| 23:45 | Des pas à l'étage. La chose appelle Léa avec sa voix. Un éclair la montre en haut de l'escalier. |
| 23:46 | La chose descend. Léa décroche le téléphone et compose un numéro. |
| 23:47 | Léa enregistre, sans le savoir, le message qu'elle a écouté. La chose est derrière elle : « Trop tard. » Noir. |
| après | « Message enregistré. » Puis un nouveau message, reçu « à 23 h 51 ». La voix de maman : « N'ouvre pas la porte. Ce n'est pas moi. » On frappe trois coups à la porte d'entrée. À suivre. |

## Les questions ouvertes pour la partie 2

- Léa est-elle vivante ? Le noir ne dit rien.
- Qui frappe à la porte : maman, ou la chose avec la voix de maman ?
- Le message de 23 h 51 est-il vraiment de maman ? Ou est-ce la chose, qui connaît sa voix ?
- Le répondeur peut-il recevoir des messages encore plus loin dans le futur ?

Pistes possibles : la partie 2 démarre à 23:47 derrière la porte, du point de vue de maman. Ou bien Léa se réveille à 23:44, dans une boucle, avec ce qu'elle sait.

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
