# Braise

Jeu 3D en monde ouvert, dans le navigateur : un dragon rallume les neuf brasiers d'une baie plongée dans la nuit. Aucune compilation : servir le dossier et ouvrir `index.html`. Aucune image, aucun modèle et aucun son importés, tout est fabriqué par le code.

- `js/commun.js` : bruit, ciel, brume et éclairage partagés. `js/relief.js` : îles, pics, arches, cascades, grille de hauteurs (collisions, ombres, écume, mini-carte).
- `js/ville.js` : pièces d'architecture, plan de la ville, position des brasiers (`BRASIERS`), nappe de lumière des lanternes. `js/nature.js` : ciel, mer, arbres, pluie, pétales, oiseaux.
- `js/dragon.js` : corps, crinière et animation. La tête et les pattes viennent de `atelier/sculpt.mjs` (`node atelier/sculpt.mjs` réécrit `js/modeles.js`).
- `js/effets.js` : feu, follets, ombres. `js/rendu.js` : reflets, halo, rayons, étalonnage. `js/son.js` : musique et bruitages synthétisés.
- `js/main.js` : vol, règles, caméras, interface, qualité adaptative.

Commandes : pouce gauche, Souffle et Élan au doigt ; flèches ou ZQSD, Espace, Maj, C (vue), V (ciné) et Échap au clavier ; manette acceptée. `index.html?essai` expose l'état du jeu dans `window.B` pour les tests.

Crédits : three.js (MIT, voir `lib/`), polices Kaisei Tokumin et Zen Kaku Gothic New (OFL).
