# Bagarre Générale

Duel de cartes en temps réel, solo ou en ligne (2 à 4 joueurs). Aucune étape de compilation : servir le dossier et ouvrir `index.html`.

- `js/cartes.js` : toutes les cartes et leurs réglages. `js/sim.js` : règles, déterministes (20 pas par seconde, sans fonction trigonométrique). `js/bot.js` : les bots.
- `js/moteur.js`, `scene.js`, `vue.js` : modèles, éclairage, caméras, effets. `js/partie.js`, `reseau.js` : tempo et échanges en ligne. `js/main.js` : écrans et commandes.
- `atelier/` : sources Blender en Python (`pip install bpy scipy`). `tout.sh` réexporte les modèles, `arenes.py` les arènes, `tcartes.sh` les illustrations, `musique.py` et `bruitages.py` le son.

Crédits : three.js et PeerJS (MIT, voir `lib/`), polices Bowlby One et Bricolage Grotesque (OFL), sons d'instruments FluidR3 GM (MIT).
