/* BAGARRE GÉNÉRALE — déroulé d'une partie : maître du tempo (solo ou hôte) ou suiveur. */
import { creer, pas, resume, copie, HZ } from './sim.js'; import { creerBot } from './bot.js';
export class Partie {
  constructor({ joueurs, graine, maitre, net, monJ, niveau = 2, surPas, regles = {} }) {
    this.S = creer({ joueurs, graine, ...regles }); this.maitre = maitre; this.net = net; this.monJ = monJ; this.surPas = surPas; this.joueurs = joueurs; this.niv = niveau; this.acc = 0; this.a = 0; this.attente = []; this.hist = []; this.par = new Map(); this.Tmax = 0; this.Tr = 0; this.emp = new Map(); this.bots = new Map(); this.dem = 0; this.vit = 1;
    if (maitre) joueurs.forEach((j, i) => j.bot && this.bots.set(i, creerBot(i, niveau)));
  }
  ordre(o) { if (this.maitre) this.attente.push(o); else if (this.net) { const N = this.net, m = { t: 'ordre', o, n: Math.random().toString(36).slice(2, 9) }; N.dire(m); if (N.r) for (const d of [200, 550]) setTimeout(() => this.net === N && !N.clos && N.dire(m), d); } }
  devientBot(i) { if (this.maitre && !this.bots.has(i)) this.bots.set(i, creerBot(i, this.niv)); }
  devientMaitre() { if (this.maitre) return; this.maitre = true; this.net = null; this.joueurs.forEach((_, i) => i !== this.monJ && this.bots.set(i, creerBot(i, 2))); }
  un(o) { pas(this.S, o); if (this.S.t % 100 === 0) this.emp.set(this.S.t, resume(this.S)); this.surPas(this.S); }
  avance(dt) {
    this.acc += Math.min(dt, 3) * HZ * this.vit; if (this.maitre) {
      while (this.acc >= 1) { this.acc--; const o = this.attente.splice(0); for (const b of this.bots.values()) { const q = b(this.S); if (q) o.push(q); } const T = this.S.t + 1; if (o.length) this.hist.push([T, o]); this.un(o); if (this.net && T % 3 === 0) { this.hist = this.hist.filter((h) => h[0] > T - 45); this.net.dire({ t: 'k', T, F: T - 45, o: this.hist, h: T % 100 < 3 ? [T - T % 100, this.emp.get(T - T % 100)] : undefined }); } }
    } else {
      const reste = this.Tmax - this.S.t; this.vit = reste > 60 ? 6 : 1 + Math.max(-.35, Math.min(1.5, (reste - 4) * .06)); while (this.acc >= 1) { if (this.S.t >= this.Tmax || this.dem) { this.acc = Math.min(this.acc, 1); break; } this.acc--; const T = this.S.t + 1; this.un(this.par.get(T)); this.par.delete(T); }
    } this.a = Math.min(1, this.acc);
  }
  recu(m) { // suiveur
    if (m.t === 'k') { if (m.F > this.Tr && this.S.t < m.F && this.Tr < m.F) this.demande(); for (const [T, o] of m.o) if (T > this.S.t) this.par.set(T, o); this.Tr = Math.max(this.Tr, m.T); this.Tmax = Math.max(this.Tmax, m.T); if (m.h) { const [T, h] = m.h; const v = this.emp.get(T); if (v !== undefined && v !== h) this.demande(); } if (this.dem && Date.now() - this.dem > 2500) { this.dem = 0; this.demande(); } }
    else if (m.t === 'etat') { this.S = m.S; this.S.ev = []; this.dem = 0; this.emp.clear(); this.Tr = Math.max(this.Tr, m.S.t); for (const T of [...this.par.keys()]) if (T <= m.S.t) this.par.delete(T); this.recale = (this.recale || 0) + 1; }
  }
  demande() { if (this.dem) return; this.dem = Date.now(); this.net.dire({ t: 'etat?' }); }
  etat() { return { t: 'etat', S: copie(this.S) }; }
}
