"""Instruments de vieille console, communs aux bandes-son du REFLET."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../terminus/tools"))
import outils
SR = 48000; mus, fx = np.zeros((64 * SR, 2)), np.zeros((64 * SR, 2)); T, noise, hz, put, filt = outils.T, outils.noise, outils.hz, outils.put, outils.filt
def carre(f, d, w=.5, vib=0): z = T(d); ph = np.cumsum(np.broadcast_to(np.asarray(f, float), z.shape) * (1 + vib * np.sin(2 * np.pi * 5.5 * z) * (z > .15))) / SR; return np.where(ph % 1 < w, 1., -1.)
def tri(f, d): ph = np.cumsum(np.broadcast_to(np.asarray(f, float), T(d).shape)) / SR; return np.round((4 * np.abs(ph % 1 - .5) - 1) * 7) / 7
def bruit(d, tenue=6): return np.repeat(outils.rg.uniform(-1, 1, int(d * SR) // tenue + 2), tenue)[:int(d * SR)]
def note(u, m, d, g=.06, w=.25, pan=0., vib=.004): z = T(d); put(mus, u, filt(carre(hz(m), d, w, vib), 0, 7000) * np.minimum(1, z / .004) * np.exp(-z * 2.2 / d) * np.clip((d - z) / .02, 0, 1), g, pan)
def basse(u, m, d, g=.16): z = T(d); put(mus, u, tri(hz(m), d) * np.clip((d - z) / .03, 0, 1), g)
def coup(u, g=.5): z = T(.35); put(fx, u, tri(40 + 160 * np.exp(-z * 26), .35) * np.exp(-z * 9), g)
def choc(u, g=.3, d=.5, tenue=9): z = T(d); put(fx, u, bruit(d, tenue) * np.exp(-z * 5 / d), g); coup(u, g * 1.6)
def monte(u, d, a, b, g=.06): z = T(d); put(fx, u, carre(a * (b / a) ** (z / d), d, .25) * (z / d) ** 1.5, g)
def goutte(u): z = T(.09); put(fx, u, np.sin(2 * np.pi * (700 * z + 5200 * z * z)) * np.exp(-z * 38), .11, .1)
def drone(u, d, m, g=.05):
    z = T(d); e = np.clip(z / .6, 0, 1) * np.clip((d - z) / .15, 0, 1)
    for k, p in ((0, -.5), (.09, .5), (6.02, 0)): put(mus, u, filt(carre(hz(m + k), d, .5), 30, 500, 3) * e, g * .45, p)
def piece(x, d=.9):
    L = len(x) + int(d * SR); o = np.zeros_like(x)
    for c in range(2): ir = filt(noise(d) * np.exp(-T(d) * 7), 250, 4500); o[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], L) * np.fft.rfft(ir, L), L)[:len(x)]
    return o / 60
