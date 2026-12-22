# Les plans : durée (s), puis une fonction (temps en s, avancée 0..1) qui place tout. Exécuté dans film.py
def rouler(t, v=1.1): [setattr(o, 'rotation_euler', (0, 0, v * t)) for o in TOURNE]; a = -2.1 * t + 1.; BIL.location = (1.0 * math.cos(a), 1.0 * math.sin(a), .105)
SPIRE = Chemin([(-6.2, 27, 7.5), (-7, 34, 10), (-7.8, 41, 14), (-8.4, 49, 19), (-9, 57, 25), (-6, 65, 31), (2, 67, 32.5), (8.5, 62, 28), (9.2, 53, 19), (8.5, 45, 12), (8, 36, 8)])
def p_nef(t, x):
    rouler(t); vise(lerp((0, -13, 1.5), (0, -6, 2.1), ease(x)), lerp((0, 58, 13.5), (0, 58, 14.5), x), 27); s = .8 * t; leviathan(lambda u: SPIRE(3.5 + u * 2.1 - s), lambda u: (.25, -.2, 1), 2.1, t=t)
PLANS = dict(nef=(4.5, p_nef))
