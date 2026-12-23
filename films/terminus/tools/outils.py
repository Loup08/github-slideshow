"""Instruments et effets communs aux bandes-son de TERMINUS : guitare, ampli, batterie, réverbération de tunnel."""
import numpy as np
SR = 48000
rg = np.random.default_rng(13); gui, bat, fx = (np.zeros((30 * SR, 2)) for _ in range(3))
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rg.standard_normal(int(d * SR)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(b, t, x, g=1., pan=0.):
    i = max(0, int(t * SR)); x = x[:len(b) - i]; a = (pan + 1) * np.pi / 4; b[i:i + len(x), 0] += x * g * np.cos(a) * 1.41; b[i:i + len(x), 1] += x * g * np.sin(a) * 1.41
def filt(x, lo=0, hi=2e4, o=6):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = 1 / np.sqrt(1 + (f / hi) ** o)
    if lo: m = m / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** o)
    return np.fft.irfft(X * m, len(x))
def corde(m, d, am=.996):  # Karplus-Strong, une période à la fois
    p = int(round(SR / hz(m))); n = int(d * SR); b = rg.uniform(-1, 1, p); b = (b + np.roll(b, 1)) / 2; o = np.empty(n + p); i = 0
    while i < n: o[i:i + p] = b; b = am * .5 * (b + np.roll(b, 1)); i += p
    return o[:n]
def ampli(x, g=14):  # saturation asymétrique, puis baffle
    x = filt(x, 90, 6000, 2); y = np.tanh(x * g + .25) - np.tanh(.25); y = np.tanh(filt(y, 80, 5200, 4) * 2.2)
    X = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); X *= (1 + .9 * np.exp(-((f - 2300) / 900) ** 2) - .35 * np.exp(-((f - 500) / 220) ** 2)); return filt(np.fft.irfft(X, len(y)), 75, 4700, 8)
def accord(r, d, mute=False, fe=.04):
    for s in (-1, 1):
        x = sum(corde(r + i + rg.uniform(-.06, .06), d + .1, .96 if mute else .9985) for i in (0, 7, 12)); t = np.arange(len(x)) / SR
        yield s, ampli(x) * np.clip((d - t) / fe, 0, 1)
def gt(t, r, d, g=.2, mute=False):
    for s, x in accord(r, d, mute): put(gui, t + (.007 if s > 0 else 0), x, g, .8 * s)
def kick(): t = T(.4); return np.tanh((np.sin(2 * np.pi * (46 * t + 5.5 * (1 - np.exp(-t * 34)))) * np.exp(-t * 9) + filt(noise(.4), 1800, 6000) * np.exp(-t * 160) * .4) * 2)
def snare(): t = T(.45); return np.tanh((filt(noise(.45), 700, 8500) * np.exp(-t * 13) * .8 + np.sin(2 * np.pi * 178 * t) * np.exp(-t * 20)) * 1.8)
def cym(d=1.8, q=2.4): t = T(d); return filt(noise(d), 3500, 14000) * np.exp(-t * q)
def ferme(): t = T(.09); return filt(noise(.09), 6500, 15000) * np.exp(-t * 45)

def tunnel(x, d=2.6):
    L = len(x) + int(d * SR); o = np.zeros_like(x)
    for c in range(2): ir = filt(noise(d) * np.exp(-T(d) * 2.6), 120, 3200); o[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], L) * np.fft.rfft(ir, L), L)[:len(x)]
    return o / 70
