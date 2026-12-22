"""L'ordre des plans et leurs durées (s), partagé par film.py, son.py et montage.py"""
FPS = 24; ORDRE = [('main', 3.5), ('visage', 3.5), ('nef', 4.5), ('leviathan', 3.5), ('gueule', 2.5), ('roue', 2.5), ('final', 6.)]   # durées multiples d'une demi-image près
DEB, t = {}, 0.
for p, d in ORDRE: DEB[p] = t; t += d
DUREE = t
