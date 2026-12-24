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
  ton(type, f0, f1, dur, v, t = this.c.currentTime) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(this.fx); o.start(t); o.stop(t + dur + .05); }
  boum(k, v) { const c = this.c, t = c.currentTime, d = .35 + k * .05; this.bruite(1400 + 500 / (k + 1), 60, d + .3, Math.min(1.3, .35 + k * .06) * v, 'lowpass'); this.ton('sine', 130, 30, d, Math.min(1.2, .4 + k * .05) * v, t); }
  // tous les bruits du jeu passent ici ; chacun ne peut pas se répéter plus vite que l'oreille
  joue(n, k = 1, v = 1, el) { if (!this.c || this.c.state !== 'running' || v < .06) return; const t = this.c.currentTime, d = this.vu ||= {}, clef = n + (n === 'boum' && k > 8 ? '+' : ''); if (t - (d[clef] || -9) < (n === 'boum' ? .055 : n.startsWith('el-') ? .07 : .045)) return; d[clef] = t; const r = .92 + Math.random() * .16, b = (...a) => this.bruite(...a), o = (...a) => this.ton(...a);
    switch (n) {
      case 'boum': return this.boum(Math.min(k, 40), v * .9);
      case 'jet': o('triangle', 900 * r, 260, .14, .16 * v); return b(2600 * r, 700, .16, .22 * v);
      case 'saut': return b(500, 1700, .18, .22 * v); case 'elan': return b(900, 3600, .22, .4 * v);
      case 'cri': this.ton('sawtooth', 120 / Math.sqrt(k || 1), 46, 1.6, .5 * v); this.ton('sawtooth', 176 / Math.sqrt(k || 1), 58, 1.3, .3 * v); this.ton('sine', 60, 30, 1.8, .8 * v); return b(700, 160, 1.5, .7 * v, 'bandpass'); case 'griffe': return b(3200 * r, 900, .12, .35 * v); case 'lourd': this.ton('sine', 90 * r, 34, .35, .8 * v); return b(500, 90, .3, .5 * v, 'lowpass'); case 'pas': return this.ton('sine', 70, 32, .22, .45 * v);
      case 'lame': b(1200 * r, 6500, .22, .5 * v); return o('sawtooth', 2100 * r, 3400, .16, .05 * v);
      case 'pierre': b(420 * r, 70, .9 + k * .3, .9 * v, 'lowpass'); return b(1500, 300, .5, .3 * v); case 'pics': return b(700, 2600, .25, .4 * v);
      case 'ruine': b(900 * r, 110, .8, .7 * v, 'lowpass'); return b(2600, 600, .4, .35 * v); case 'batit': [0, .09, .18].forEach((q, i) => this.pince(i * 2, .4 * v, t + q, this.fx)); return this.ton('sine', 160, 70, .25, .5 * v);
      case 'vent': return b(300, 1100, 1.6, .45 * v); case 'eau': b(700, 260, 1.5, .6 * v, 'lowpass'); return b(3000, 1200, 1.1, .3 * v); case 'rayon': o('sawtooth', 110 * r, 82, 1.3, .16 * v); return b(1800, 3400, 1.2, .25 * v);
      case 'neant': o('sine', 54, 26, 2, .8 * v); return o('sawtooth', 420, 40, 1.6, .07 * v); case 'meteore': o('sawtooth', 760, 90, 1.5, .07 * v); return b(4200, 240, 1.6, .4 * v);
      case 'espace': o('sine', 300, 1900, .16, .25 * v); return o('sine', 1900, 500, .3, .18 * v); case 'temps': [12, 10, 8, 7, 5].forEach((q, i) => this.pince(q, .4 * v, t + i * .12, this.fx)); return o('sine', 400, 60, 1.4, .3 * v);
      case 'soin': return [5, 7, 9, 12].forEach((q, i) => this.pince(q, .4 * v, t + i * .07, this.fx)); case 'bouclier': o('sine', 520, 780, .5, .2 * v); return o('sine', 780, 1170, .5, .12 * v);
      case 'appel': this.taiko(.8 * v, t, 50); return this.flute(0, .5, .10 * v, t); case 'ombre': return this.ombre(); case 'tonnerre': b(7000, 900, .12, .9 * v); return b(300, 45, 1.6, .9 * v, 'lowpass');
      case 'poule': [0, .1, .24].forEach((q, i) => this.ton('square', 620 * r + i * 120, 420, .09, .10 * v, t + q)); return; case 'clap': return b(1800, 1300, .06, .8);
      case 'el-foudre': return b(5200 * r, 1400, .10, .4 * v); case 'el-glace': return this.pince(13 + (Math.random() * 4 | 0), .35 * v, t, this.fx); case 'el-feu': return b(500, 1500, .35, .35 * v * Math.min(1.4, k + .4)); case 'el-eau': return b(1300, 420, .3, .35 * v, 'lowpass'); case 'el-lumiere': return this.pince(10 + (Math.random() * 4 | 0), .3 * v, t, this.fx); case 'el-neant': return o('sine', 90, 30, .5, .4 * v); case 'el-vent': return b(700, 2400, .25, .25 * v);
      case 'mal': o('sawtooth', 190, 80, .18, .2); return b(800, 200, .15, .5, 'lowpass'); case 'mort': [5, 3, 2, 0].forEach((q, i) => this.pince(q, .5, t + i * .22)); return;
      case 'niveau': return [5, 7, 10].forEach((q, i) => this.pince(q, .5, t + i * .06)); case 'rang': return this.embrase(); case 'boss': this.taiko(1.4, t, 40); this.taiko(1.2, t + .5, 40); this.taiko(1.5, t + 1, 36); return b(90, 60, 2.6, 1, 'lowpass'); case 'faille': o('sawtooth', 60, 190, 1, .10 * v); return b(200, 1600, 1.1, .4 * v);
    } }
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
