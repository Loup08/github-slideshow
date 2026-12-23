"""L'ordre des plans et leurs durées (s), partagé par film.py, son.py et montage.py"""
FPS = 24; ORDRE = [('ruban', 3.5), ('jaillit', 3.), ('table', 4.5), ('vingt', 2.5), ('paye', 3.), ('invite', 3.), ('porte', 3.5), ('nef', 3.5), ('roulette', 4.), ('machines', 4.5), ('cartes', 5.5), ('jetons', 3.5), ('fumoir', 4.5), ('billard', 3.5), ('leviathan', 3.), ('gueule', 2.), ('visage', 3.5), ('donne', 5.5), ('mises', 3.5), ('reactions', 4.), ('as', 3.5), ('gain', 3.), ('final', 5.)]   # durées multiples d'une demi-image près
DEB, t = {}, 0.
for p, d in ORDRE: DEB[p] = t; t += d
DUREE = t
