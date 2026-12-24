# Bagarre Funèbre, et Bagarre Générale

Duels de cartes en temps réel, solo ou en ligne (2 à 4 joueurs). Aucune étape de compilation : servir le dossier et ouvrir `index.html`. Trois versions, au choix en bas de l'accueil :

- « Bagarre Funèbre » (`?style=horreur`, par défaut) : 34 cartes de monstres, 4 patrons, 4 lieux avec chacun son mauvais moment, l'aventure « Treize nuits », ses musiques, sa sauvegarde et ses parties en ligne. Tout y est gravé comme une carte à gratter : `js/horreur.js` (cartes, patrons, règles, nuits), `js/vue3.js` (effets), `css/grave.css`, images dans `img/horreur/` (`atelier/images_h.mjs`), monstres dans `atelier/persos_h*.py`, lieux dans `atelier/arenes_h.py`.
- « Bagarre Générale », à l'encre de Chine (`?style=encre`) ou en pixel sombre (`?style=pixel`) : 70 cartes, 4 patrons, 10 arènes à surprise, 5 modes, une campagne de 30 duels, des quêtes et une boutique (pièces gagnées en jouant, rien ne rend plus fort).

Où trouver quoi :

- `js/cartes.js` : toutes les cartes et leurs réglages. `js/sim.js` : règles, déterministes (20 pas par seconde, sans fonction trigonométrique). `js/bot.js` : les bots.
- `js/moteur.js`, `scene.js`, `vue.js` : modèles, éclairage, caméras, effets. `js/partie.js`, `reseau.js` : tempo et échanges en ligne. `js/main.js` : écrans et commandes. `js/profil.js` : progression, gardée dans le navigateur.
- `js/style.js` choisit la version, `js/moteur.js` et `js/scene.js` contiennent les trois rendus, `css/jeu.css` la mise en page commune, `css/encre.css` et `css/pixel.css` le reste ;
- `atelier/` : sources Blender en Python (`pip install bpy scipy`). `exporte.py` réexporte les modèles, `controle.py nom…` mesure les gestes (sauts des mains et de l'arme, poignets, arme dans le corps), `arenes.py` les arènes, `lod.mjs` fabrique leurs versions légères, `sols.js` peint les sols, `visage.py` sculpte les têtes d'une seule pièce, `images.js` dessine les cartes, les portraits, la carte du Tour, les logos et les icônes des deux habillages (serveur local requis), `musique.py`, `bruitages.py`, `musique_h.py` et `bruitages_h.py` le son.

Crédits : three.js et PeerJS (MIT, voir `lib/`), polices Protest Revolution, Zen Antique, Jacquard 12, Jersey 10, Jersey 20, New Rocker, Pirata One et IM Fell DW Pica (OFL), sons d'instruments FluidR3 GM (MIT).
