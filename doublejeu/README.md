# Double Jeu

FPS coopératif à deux pour téléphone (chacun sur le sien, en mode paysage), jouable aussi seul. Il se lance en ouvrant `index.html` depuis un serveur web.

- `js/` : le jeu (three.js, sans étape de compilation)
- `assets/` : modèles, matières et éclairages chargés par le jeu
- `blender/` : scripts Python Blender qui fabriquent les personnages, armes, objets, véhicules et matières
- `outils/` : calcul de l'éclairage des lieux de l'histoire

## Mode Duel (1 contre 1, lunette)

Trois cartes faites pour ce mode : le village, le port de nuit et la station polaire (`js/duel.js`, `assets/duel/`). Contre un ami ou contre un robot. Pour refaire une carte, son ciel, puis retirer le grain :

```
python blender/duel.py village
python blender/duel.py village ciel
python blender/lisse.py village
```

## Armes originales

- Collection maudite : modèles `blender/maudites.py`, gestes `blender/fpmaudit.py`, effets et sons `js/maudites.js`
- Cabinet de curiosités (Crapaud, Diva, Narval, Sablier, Gramophone, Planétaire) : modèles `blender/curiosites.py`, gestes `blender/fpcurio.py`, effets et sons `js/curiosites.js`
- Atelier impossible (Machine à écrire, Théière, Bonsaï, Bocal) : modèles `blender/inventions.py`, gestes `blender/fpinvent.py`, effets et sons `js/inventions.js`
- Fête foraine (Bandit manchot, Flipper, Chambre noire, Paon) : modèles `blender/foraine.py`, gestes `blender/fpforain.py`, effets et sons `js/foraine.js`
- Musique : `outils/musique.py` écrit les projets LMMS de `musique/` (ils s'ouvrent dans LMMS), `outils/mixage.py` règle les volumes, LMMS rend chaque couche dans `assets/son/mus_*.mp3`
- Bruits des corps (balles dans la chair, têtes, tôle, chutes, cris) : `outils/sons.py` mélange couches calculées et prises de `outils/son_sources/`, écrit `assets/son/corps.mp3` et sa découpe `js/sons.js`
- Vignettes de la boutique : `python blender/vignettes.py <arme>…` ; image du stand de tir : `python blender/affiche.py img/m_stand.jpg 90`

Le stand de tir (`PROC.stand` dans `js/procgen.js`) permet d'essayer toutes les armes sans les acheter.

## Bras en vue subjective

Les gestes sont résolus avec l'anatomie du bras (`blender/bras.py` : poignet dans ses limites réelles) et le contact sur les vrais maillages (`blender/contact.py` : la paume reste hors de l'arme, chaque doigt se ferme jusqu'à toucher). Après avoir changé un geste ou un modèle d'arme :

```
python blender/fpgestes.py calcul nox <arme>…        # puis la même chose avec vega
python blender/fppieces.py                           # pièces mobiles des armes
python blender/fpgestes.py ecrit <arme,arme…|tout> fp_nox fp_nox1 fp_nox2 fp_vega fp_vega1 fp_vega2
```

`fparticule.py` (os des doigts et du poignet) et `fpgants.py` (cuir) ne servent qu'une fois, sur des bras tout juste refaits par `fparms.py`. `reanim.py` refait les animations des personnages vus de l'extérieur sans recuire leurs textures.

## Tirs et regards

`MD.membre` (`js/models.js`) dit quel bras ou quelle jambe une balle touche ; un gros calibre l'arrache (`GORE.arrache`, moignons de `blender/sang.py`), et l'ennemi amputé titube 3,3 s avant de tomber (`blender/blesse.py`). `blender/tenue.py` choisit la prise des mains au repos pour chaque arme et y raccorde le tir et la recharge.

`js/rayon.js` arrête les balles, les projectiles, les grenades et le regard des gardes sur les vrais triangles du décor (`E.tir`, `E.los`). La grille de 2,5 m (`E.rayWorld`) ne sert plus qu'aux déplacements et à la lumière. Les balles traversent les feuillages et les vitres des meubles, pas les grands vitrages.

À chaque publication, augmenter `DJ.VERSION` dans `js/game.js` et tous les `?v=` : deux joueurs dont les versions diffèrent sont prévenus.

## Refabriquer l'éclairage

À refaire si un plan de niveau ou une lampe change (sinon le jeu le recalcule au chargement, en moins fin) :

```
node outils/lumiere_donnees.js <adresse du jeu> <dossier> 0 1 3 4 5 6 7
node outils/lumiere_calcul.js <dossier> assets/lum docks bank casino museum datacenter villa island
python outils/lumiere_webp.py <dossier> assets/lum
```

## Crédits

- Morphologie de base des personnages : données MakeHuman (CC0)
- Rendu : three.js (licence MIT), décompression fflate (licence MIT)
- Réseau : PeerJS (licence MIT)
- Instruments de la musique : banque FluidR3 GM de Frank Wen (licence MIT) et synthétiseurs de LMMS
- Cris et bruits de chair de `assets/son/corps.mp3` : enregistrements du projet Freedoom, retravaillés (licence BSD, texte dans `assets/son/LICENCE.txt`)
