// Tout le son est synthétisé : vent, pluie, souffle, koto (corde pincée), taiko, flûte, nappe.
const GAMME = [0, 2, 3, 7, 8], RE = 146.83; // hirajoshi de ré
const note = d => RE * Math.pow(2, (GAMME[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12);
export class Son {
  constructor() { this.actif = true; this.lus = 0; this.pas = 0; this.phrase = 0; }
  demarrer() {
    if (this.c) return this.c.resume();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C({ latencyHint: 'interactive' });
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.sortie = g(this.actif ? .72 : 0); const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; this.sortie.connect(lim).connect(c.destination);
    const n = c.sampleRate * 3.4 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let b = 0; for (let i = 0; i < n; i++) { const t = i / n; b += (Math.random() * 2 - 1 - b) * (.75 - .6 * t); d[i] = b * Math.pow(1 - t, 2.6); } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = g(.55); this.rev.connect(rg).connect(this.sortie);
    this.mus = g(.8); this.mus.connect(this.sortie); this.mus.connect(this.rev); this.fx = g(1); this.fx.connect(this.sortie); const fr = g(.35); this.fx.connect(fr).connect(this.rev);
    const m = c.sampleRate * 3, bb = this.bb = c.createBuffer(1, m, c.sampleRate), d = bb.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1;
    const boucle = (type, f, q) => { const s = c.createBufferSource(); s.buffer = bb; s.loop = true; s.loopStart = Math.random(); const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const v = g(0); s.connect(fl).connect(v).connect(this.fx); s.start(); return { f: fl.frequency, g: v.gain }; };
    this.vent = boucle('bandpass', 400, .7); this.pluie = boucle('highpass', 3800, .3); this.gronde = boucle('lowpass', 260, .8); this.crepite = boucle('bandpass', 1500, .5); this.eau = boucle('bandpass', 2200, .6);
    // corde pincée (Karplus-Strong), calculée une fois à 220 Hz
    const P = Math.round(c.sampleRate / 220), L = c.sampleRate * 2.6 | 0; this.corde = c.createBuffer(1, L, c.sampleRate); const y = this.corde.getChannelData(0); for (let i = 0; i < P; i++) y[i] = (Math.random() * 2 - 1) * (i < P * .5 ? 1 : .55); for (let i = P; i < L; i++) y[i] = (y[i - P] * .5 + y[i - P + (i > P ? -1 : 0) + (i > P ? 0 : 0)] * .5) * .9965; this.f0 = c.sampleRate / P;
    this.nappe = g(0); const lp = this.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(this.nappe).connect(this.mus);
    this.osc = [0, 3, 5, 7].map((k, i) => [-5, 5].map(de => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = note(k - 5); o.detune.value = de + i; const v = g(.05); o.connect(v).connect(lp); o.start(); return o; }));
    this.t = c.currentTime + .3;
  }
  couper(v) { this.actif = !v; if (this.c) this.sortie.gain.setTargetAtTime(v ? 0 : .72, this.c.currentTime, .05); }
  pause(v) { if (this.c) v ? this.c.suspend() : this.c.resume(); }
  pince(d, v = .5, t = this.c?.currentTime, bus = this.mus) { if (!this.c) return; const s = this.c.createBufferSource(); s.buffer = this.corde; s.playbackRate.value = note(d) / this.f0; const g = this.c.createGain(); g.gain.value = v; s.connect(g).connect(bus); s.start(t); }
  taiko(v = 1, t = this.c?.currentTime, f = 62) { if (!this.c) return; const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 2.3, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.connect(g).connect(this.mus); o.start(t); o.stop(t + 1); const s = c.createBufferSource(), h = c.createGain(), l = c.createBiquadFilter(); s.buffer = this.bb; l.type = 'lowpass'; l.frequency.value = 900; h.gain.setValueAtTime(v * .5, t); h.gain.exponentialRampToValueAtTime(.001, t + .08); s.connect(l).connect(h).connect(this.mus); s.start(t, Math.random()); s.stop(t + .1); }
  flute(d, dur, v, t) { const c = this.c, o = c.createOscillator(), g = c.createGain(), vb = c.createOscillator(), vg = c.createGain(), f = note(d); o.type = 'triangle'; o.frequency.setValueAtTime(f * .97, t); o.frequency.exponentialRampToValueAtTime(f, t + .14); vb.frequency.value = 4.8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .012, t + dur * .7); vb.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .16); g.gain.setTargetAtTime(0, t + dur, .22); o.connect(g).connect(this.mus); o.start(t); vb.start(t); o.stop(t + dur + 1.4); vb.stop(t + dur + 1.4); }
  bruite(f0, f1, dur, v, type = 'bandpass') { if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.bb; s.loop = true; l.type = type; l.Q.value = .8; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .12); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(l).connect(g).connect(this.fx); s.start(t, Math.random()); s.stop(t + dur); }
  follet(n) { this.pince(5 + Math.min(n, 12), .55, undefined, this.fx); }
  embrase() { if (!this.c) return; const t = this.c.currentTime; this.taiko(1.5, t, 46); this.taiko(1.1, t + .32, 52); this.taiko(1.4, t + .64, 46); this.bruite(120, 2600, 2.6, .9); [0, 3, 5, 7, 8, 10, 12, 15].forEach((d, i) => this.pince(d, .55, t + .6 + i * .085)); }
  torii(n) { if (!this.c) return; const t = this.c.currentTime; [0, 2, 5].forEach((d, i) => this.pince(d + 5 + Math.min(n, 6), .5, t + i * .06, this.fx)); this.bruite(600, 2400, .5, .3); }
  choc() { this.taiko(1.1, undefined, 40); this.bruite(900, 120, .5, .8, 'lowpass'); }
  tonnerre() { this.bruite(260, 45, 4.5, 1.1, 'lowpass'); }
  ombre() { this.bruite(2400, 180, .9, .6); if (this.c) this.flute(-3, .5, .12, this.c.currentTime); }
  maj(e) { // e : vitesse 0-1, pluie, feu, eau, proche, allumes, calme
    if (!this.c || this.c.state !== 'running') return; const c = this.c, t = c.currentTime, S = (p, v, k = .12) => p.setTargetAtTime(v, t, k);
    S(this.vent.f, 260 + e.vitesse * 950); S(this.vent.g, .10 + e.vitesse * .34 + e.proche * .22); S(this.pluie.g, e.pluie * .075); S(this.gronde.g, e.feu * 1.1, .05); S(this.crepite.g, e.feu * .30, .05); S(this.eau.g, e.eau * .30, .08);
    const n = e.allumes, bpm = 66 + n * 3, pas = 60 / bpm / 2; S(this.nappe.gain, Math.min(.75, .22 + n * .06), 1.5); S(this.lp.frequency, 340 + n * 130, 1.5);
    while (this.t < t + .25) { // séquenceur : une mesure de 16 croches
      const p = this.pas++ % 16, m = this.pas / 16 | 0, T = this.t; this.t += pas; if (T < t) continue; const r = Math.random();
      if (p === 0) { const ac = [[0, 3, 5, 7], [-1, 2, 5, 6], [-2, 1, 3, 6], [0, 3, 4, 7]][m % 4]; this.osc.forEach((o, i) => o.forEach(q => q.frequency.setTargetAtTime(note(ac[i] - 5), T, .5))); this.pince(ac[0] - 5, .5, T); this.dernier = 5; }
      if (p % 2 === 0 && r < .30 + n * .045) { this.dernier = Math.max(1, Math.min(12, (this.dernier ?? 5) + (Math.random() * 5 | 0) - 2)); this.pince(this.dernier, .24 + Math.random() * .16, T + Math.random() * .012); if (Math.random() < .16) this.pince(this.dernier + 1, .18, T + pas * .5); }
      if (n >= 2 && (p === 0 || p === 10 && n >= 4 || p === 6 && n >= 6)) this.taiko(p ? .42 : .7, T, p ? 74 : 56); if (n >= 5 && p === 14 && m % 2) { this.taiko(.3, T, 90); this.taiko(.34, T + pas * .5, 90); }
      if (n >= 3 && m % 4 >= 2 && (p === 0 || p === 6 || p === 10)) this.flute([[7, 8, 5], [10, 8, 7]][m % 4 - 2][p === 0 ? 0 : p === 6 ? 1 : 2] + (n === 9 ? 2 : 0), pas * (p === 10 ? 5 : 3.4), .075 + n * .006, T);
    }
  }
}
