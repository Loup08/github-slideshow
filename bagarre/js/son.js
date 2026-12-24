/* BAGARRE GÉNÉRALE — musique et bruitages (Web Audio). */
import { SONS } from './sons.js'; import { SONSH } from './sons_h.js'; import { HORREUR } from './style.js';
const AIRS = { menu: 'menu_h', combat: 'combat_h', combat2: 'combat2_h', combat3: 'combat_h', final: 'final_h', victoire: 'victoire_h', defaite: 'defaite_h' }; // le cimetière a sa propre musique
export const son = {
  c: null, buf: {}, vm: .55, ve: .9, der: {}, att: null,
  regle(m, e) { this.vm = m; this.ve = e; if (this.c) { this.gm.gain.value = m; this.ge.gain.value = e; } },
  reveil() { // à appeler depuis un geste
    if (!this.c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = (this.c = new A()); this.gm = c.createGain(); this.ge = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.gm.connect(k); this.ge.connect(k); k.connect(c.destination); this.regle(this.vm, this.ve); this.charge('sons'); if (HORREUR) this.charge('sons_h'); if (this.att) { const a = this.att; this.att = null; this.musique(a); } }
    if (this.c.state !== 'running') this.c.resume().catch(() => {});
  },
  charge(n) { return (this.buf[n] ||= fetch(`audio/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => new Promise((o, k) => this.c.decodeAudioData(b, o, k))).then((b) => (this.buf['_' + n] = b)).catch(() => { delete this.buf[n]; })); },
  joue(n, x = 0, v = 1) { const c = this.c, hh = HORREUR && SONSH[n], b = hh ? this.buf._sons_h : this.buf._sons, s = hh || SONS[n]; if (!c || !b || !s || c.state !== 'running') return; const t = c.currentTime; if (t - (this.der[n] || -9) < .05) return; this.der[n] = t; const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; q.playbackRate.value = .94 + Math.random() * .12; g.gain.value = v * .7; let o = g; if (c.createStereoPanner && x) { const p = c.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, x / 14 * (this.cote || 1))); g.connect(p); o = p; } q.connect(g); o.connect(this.ge); q.start(0, s[0] - .008, s[1] + .05); },
  async musique(n, boucle = true) {
    if (HORREUR && AIRS[n]) n = AIRS[n];
    if (this.nom === n && boucle) return; this.nom = n; if (!this.c) { this.att = n; return; } const c = this.c, v = this.src; if (v) { v.g.gain.setTargetAtTime(0, c.currentTime, boucle ? .35 : .08); try { v.s.stop(c.currentTime + 1.6); } catch (e) {} this.src = null; } if (!n) return; await this.charge(n); if (this.nom !== n || !this.buf['_' + n]) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf['_' + n]; s.loop = boucle; const D = { menu: 51.4286, combat: 73.8462, combat2: 108.169, combat3: 66.2069, final: 31.2195, menu_h: 60, combat_h: 65.4545, combat2_h: 55.6522, final_h: 32.3596 }[n]; if (boucle && D && s.buffer.duration > D + .02) { const d = (s.buffer.duration - D) > .06 ? .026 : 0; s.loopStart = d; s.loopEnd = d + D; } g.gain.value = 1; s.connect(g); g.connect(this.gm); s.start(); this.src = { s, g };
  },
};
