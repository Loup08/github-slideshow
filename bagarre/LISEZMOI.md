# Bagarre Générale

Duel de cartes en temps réel, solo ou en ligne (2 à 4 joueurs). 70 cartes, 4 patrons à pouvoir, 10 arènes à surprise, 5 modes, une campagne de 30 duels, des quêtes et une boutique (pièces gagnées en jouant, rien ne rend plus fort). Aucune étape de compilation : servir le dossier et ouvrir `index.html`.

- `js/cartes.js` : toutes les cartes et leurs réglages. `js/sim.js` : règles, déterministes (20 pas par seconde, sans fonction trigonométrique). `js/bot.js` : les bots.
- `js/moteur.js`, `scene.js`, `vue.js` : modèles, éclairage, caméras, effets. `js/partie.js`, `reseau.js` : tempo et échanges en ligne. `js/main.js` : écrans et commandes. `js/profil.js` : progression, gardée dans le navigateur.
- `css/jeu.css` : l'interface, en papier découpé. Une couleur par écran, le moins d'éléments possible.
- `atelier/` : sources Blender en Python (`pip install bpy scipy`). `exporte.py` réexporte les modèles, `arenes.py` les arènes, `lod.mjs` fabrique leurs versions légères, `sols.js` peint les sols, `images.js` dessine les cartes, les portraits, la carte du Tour et les icônes (serveur local requis), `logo.py` le logo, `musique.py` et `bruitages.py` le son.

Crédits : three.js et PeerJS (MIT, voir `lib/`), polices Londrina Solid et Grandstander (OFL), sons d'instruments FluidR3 GM (MIT).
