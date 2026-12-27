// Le son : de vrais enregistrements (sons/, fabriqués par atelier/sons.py), placés dans l'espace, et une musique d'orchestre qui suit la région et le danger.
import { serre } from './commun.js';
const ici = new URL('../sons/', import.meta.url).href, alea = Math.random, va = (a, b) => a + (b - a) * alea();
// nom d'un événement du jeu : [enregistrement, volume, hauteur, délai minimal]
const PLAN = {
  jet: ['siffle-poing', .35, 1.3], saut: ['saut', .55], double: ['double', .6], elan: ['elan', .8], envol: ['envol', .8], cape: ['cape', .4], atterrit: ['atterrit', .7], 'atterrit-l': ['atterrit-l', 1],
  griffe: ['siffle', .55], lourd: ['lourd', .9], pas: ['lourd', .55, 1.15], lame: ['siffle-l', .7], pierre: ['pierre', .95], pics: ['pics', .8], ruine: ['ruine', .95], arbre: ['arbre', .7], batit: ['batit', .9], vent: ['envol', .9, .9], eau: ['vague', 1.1], rayon: ['rayon', .8],
  neant: ['lance-neant', .9], meteore: ['meteore', .9], espace: ['lance-espace', .7], temps: ['lance-temps', .8], soin: ['soin', .8], bouclier: ['bouclier', .75], appel: ['appel', .8], ombre: ['lance-ombre', .8], tonnerre: ['tonnerre', 1], poule: ['poule', .5], clap: ['poing', .8, 1.5],
  mal: ['mal', .7], mort: ['defaite', .9], niveau: ['niveau', .7], rang: ['rang', .9], boss: ['boss', 1], faille: ['faille', .9], vapeur: ['vapeur', .7], gel: ['gel', .75], butin: ['butin', .6],
};
const RAFALE = { boum: .05, pas: .07 };
export class Son {
  constructor() { this.actif = true; this.tampons = new Map; this.vu = {}; this.voix = 0; this.boucles = {}; this.humeur = null; this.danger = 0; this.dernier = {}; }
  demarrer() {
    if (this.c) return this.c.resume();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C({ latencyHint: 'interactive' }), g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.sortie = g(this.actif ? .9 : 0); const lim = c.createDynamicsCompressor(); lim.threshold.value = -11; lim.knee.value = 8; lim.ratio.value = 7; lim.attack.value = .003; lim.release.value = .18; this.eauF = c.createBiquadFilter(); this.eauF.type = 'lowpass'; this.eauF.frequency.value = 20000; this.sortie.connect(this.eauF).connect(lim).connect(c.destination);
    this.mus = g(.55); this.mus.connect(this.sortie); this.fx = g(.95); this.fx.connect(this.sortie); this.amb = g(.8); this.amb.connect(this.sortie);
    const n = c.sampleRate * 1.8 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let b = 0; for (let i = 0; i < n; i++) { const t = i / n; b += (alea() * 2 - 1 - b) * (.7 - .55 * t); d[i] = b * Math.pow(1 - t, 3); } } this.rev = c.createConvolver(); this.rev.buffer = ir; this.revG = g(.22); this.rev.connect(this.revG).connect(this.sortie);
    this.charger();
  }
  async charger() { // la banque arrive en tâche de fond : le jeu n'attend jamais le son
    const lire = async (f, t) => { const r = await fetch(ici + f); if (!r.ok) throw new Error(f); return r[t](); };
    try {
      const [B, M] = await Promise.all([lire('banque.json', 'json'), lire('musique.json', 'json')]); this.pistes = M; const br = await lire('bruits.mp3', 'arrayBuffer'); this.banque = B.s; this.octets = br;
      lire('ambiances.mp3', 'arrayBuffer').then(a => { this.octetsB = a; this.banqueB = B.b; }).catch(() => {});
      const l = Object.entries(B.s).flatMap(([n, v]) => v.map((_, i) => [n, i])), tot = /^(pas-|saut|elan|atterrit|siffle|poing|boum|plouf|lance-(feu|glace|arcane|lumiere|foudre))/; l.sort((a, b) => tot.test(b[0]) - tot.test(a[0])); for (const [n, i] of l) await this.prendre(n, i);
    } catch (e) { console.warn('son', e); }
  }
  decoder(o) { return new Promise((ok, non) => { const p = this.c.decodeAudioData(o, ok, non); p?.then?.(ok, non); }); }
  prendre(n, i) { const k = n + i; let t = this.tampons.get(k); if (!t) { const [o, l] = this.banque[n][i]; t = { b: null, d: 0 }; this.tampons.set(k, t); t.p = this.decoder(this.octets.slice(o, o + l)).then(b => { const x = b.getChannelData(0); let j = 0; while (j < x.length && Math.abs(x[j]) < .004) j++; t.d = Math.max(0, j / b.sampleRate - .001); t.b = b; }).catch(() => {}); } return t.p; }
  couper(v) { this.actif = !v; if (this.c) this.sortie.gain.setTargetAtTime(v ? 0 : .9, this.c.currentTime, .05); }
  pause(v) { if (this.c) v ? this.c.suspend() : this.c.resume(); }
  // un enregistrement : v volume, h hauteur, pan -1 à 1, loin 0 à 1 (assourdi)
  coup(n, v = 1, h = 1, pan = 0, loin = 0, ret = 0) {
    const L = this.banque?.[n]; if (!L || this.voix > 30 || v < .02) return; let i = alea() * L.length | 0; if (L.length > 1 && i === this.dernier[n]) i = (i + 1) % L.length; this.dernier[n] = i; const t = this.tampons.get(n + i); if (!t?.b) { this.prendre(n, i); return; }
    const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = t.b; s.playbackRate.value = h * va(.95, 1.05); g.gain.value = v * va(.9, 1.06); let q = s; if (loin > .12) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 15000 * Math.pow(1 - Math.min(.93, loin), 1.6) + 500; q.connect(f); q = f; } q.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = serre(pan, -.85, .85); g.connect(p); q = p; } else q = g; q.connect(this.fx); const w = c.createGain(); w.gain.value = .3 + loin * .9; q.connect(w).connect(this.rev); this.voix++; s.onended = () => { this.voix--; g.disconnect(); w.disconnect(); q.disconnect(); }; s.start(c.currentTime + ret, t.d); return s;
  }
  baisser(k) { if (!this.c) return; const g = this.mus.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.55 * (1 - k), t, .03); g.setTargetAtTime(.55, t + .35, .7); }
  joue(n, k = 1, v = 1, el, pan = 0, loin = 0) { // tous les bruits du jeu passent ici ; chacun ne peut pas se répéter plus vite que l'oreille
    if (!this.c || this.c.state !== 'running' || v < .05) return; const t = this.c.currentTime, gros = n === 'boum' && k > 7, clef = n + (gros ? '+' : ''); if (t - (this.vu[clef] ?? -9) < (RAFALE[n] ?? .06)) return; this.vu[clef] = t; const K = serre(k || 1, .1, 60);
    if (n === 'boum') { if (gros) { this.baisser(.6); this.coup('boum-l', v * serre(.65 + K * .02, 0, 1.25), serre(1.25 - K * .018, .62, 1.1), pan, loin); } if (K > 2.2 && K < 16) this.coup('boum-m', v * serre(.35 + K * .06, 0, 1), serre(1.25 - K * .03, .75, 1.2), pan, loin); if (K <= 2.6) this.coup('boum-s', v * serre(.3 + K * .2, 0, .8), 1.25 - K * .12, pan, loin); return; }
    if (n.startsWith('el-')) { const e = n.slice(3), m = { sang: 'lance-sang', temps: 'choc-arcane', espace: 'choc-arcane', neant: 'choc-neant' }[e] || 'choc-' + e; return this.coup(m, v * serre(.35 + K * .5, 0, 1), serre(1.22 - K * .28, .75, 1.25), pan, loin); }
    if (n === 'cri') return K > 2 ? (this.coup('rugit', v, serre(1.25 - K * .06, .6, 1.1), pan, loin), this.baisser(.4)) : this.coup('grogne', v * .7, serre(1.2 - K * .15, .7, 1.3), pan, loin); if (n === 'plouf') return this.coup(K > .8 ? 'plouf-l' : 'plouf-s', v * serre(.3 + K * .5, 0, 1), serre(1.2 - K * .2, .8, 1.3), pan, loin);
    if (n === 'grogne' || n === 'blesse' || n === 'creve') return this.coup(n, v * .6, serre(1.25 - K * .22, .5, 1.3), pan, loin);
    const p = PLAN[n]; if (p) return this.coup(p[0], v * p[1] * (n === 'eau' ? serre(.5 + K * .4, 0, 1.2) : 1), (p[2] || 1) * (n === 'eau' ? serre(1.2 - K * .15, .8, 1.2) : 1), pan, loin); this.coup(n, v * serre(K, .15, 1.1), 1, pan, loin);
  }
  // ---------- ambiances : des boucles dont le volume suit le monde
  boucle(n, v, r = 1, k = .6) { v ||= 0; r ||= 1; const b = this.boucles[n]; if (b) { if (b.g) { b.g.gain.setTargetAtTime(v, this.c.currentTime, k); b.s.playbackRate.setTargetAtTime(r, this.c.currentTime, .3); if (v > .003) b.t = this.c.currentTime; else if (this.c.currentTime - b.t > 12) { b.s.stop(); b.g.disconnect(); delete this.boucles[n]; } } return; } if (v < .006 || !this.banqueB?.[n]) return; const q = this.boucles[n] = { t: 0 }, [o, l, d] = this.banqueB[n][0]; this.decoder(this.octetsB.slice(o, o + l)).then(b => { const c = this.c, s = c.createBufferSource(), g = c.createGain(), m = Math.max(.05, (b.duration - d) / 2); s.buffer = b; s.loop = true; s.loopStart = m; s.loopEnd = m + d; g.gain.value = 0; s.connect(g).connect(this.amb); s.start(0, m + alea() * d); q.s = s; q.g = g; q.t = c.currentTime; }).catch(() => { delete this.boucles[n]; }); }
  // ---------- musique : des morceaux de seize secondes qui se recouvrent, pour ne jamais garder un titre entier en mémoire
  choisir(h) { if (this.humeur === h || !this.pistes?.[h]) return; this.humeur = h; const c = this.c, L = this.pistes[h]; const v = this.lecture; if (v) { v.fin = true; v.g.gain.cancelScheduledValues(c.currentTime); v.g.gain.setTargetAtTime(0, c.currentTime, h === 'boss' || h === 'combat' || h === 'victoire' ? .5 : 1.3); setTimeout(() => { v.l.forEach(s => { try { s.stop(); } catch {} }); v.g.disconnect(); }, 7000); } const rang = this.rang ||= {}; rang[h] = rang[h] === undefined ? alea() * L.length | 0 : (rang[h] + 1) % L.length; this.lancer(L[rang[h]], h); }
  async lancer(P, h) { const c = this.c, g = c.createGain(), v = this.lecture = { g, l: [], fin: false, h }; g.gain.value = 0; g.connect(this.mus); this.titre = P.titre;
    try { const cache = this.cacheM ||= new Map; let o = cache.get(P.f); if (!o) { const r = await fetch(ici + `musique-${P.f}.mp3`); if (!r.ok) throw new Error(P.f); o = await r.arrayBuffer(); cache.set(P.f, o); if (cache.size > 5) cache.delete(cache.keys().next().value); }
      let t = 0; for (let i = 0; i < P.i.length && !v.fin; i++) { const [a, l] = P.i[i], b = await this.decoder(o.slice(a, a + l)); if (v.fin) return; if (!i) { t = c.currentTime + .1; g.gain.setTargetAtTime(1, t, h === 'combat' || h === 'boss' ? .35 : 1.6); } const s = c.createBufferSource(), e = c.createGain(), R = .3; s.buffer = b; s.connect(e).connect(g); if (i) { e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .12); } if (i < P.i.length - 1) { e.gain.setValueAtTime(1, t + 16); e.gain.linearRampToValueAtTime(0, t + 16 + .12); } s.start(t); s.stop(t + Math.min(b.duration, 16 + R)); s.onended = () => e.disconnect(); v.l = [...v.l.slice(-2), s]; t += 16; while (!v.fin && t - c.currentTime > 5) await new Promise(r => setTimeout(r, 700)); }
      if (!v.fin) setTimeout(() => { if (!v.fin && this.humeur === h) { this.humeur = null; } }, Math.max(0, (t - c.currentTime + (h === 'combat' || h === 'boss' ? 0 : 14)) * 1000)); // un silence, puis le morceau suivant
    } catch (e) { console.warn('musique', e); } }
  maj(e, dt = .016) { // e : vitesse, vol, pluie, neige, feu, mer, cascade, foret, nuit, village, region, haut, sous, combat, boss
    if (!this.c || this.c.state !== 'running') return; if (e.gel !== this.gel) { this.gel = e.gel; this.amb.gain.setTargetAtTime(e.gel ? .03 : .8, this.c.currentTime, e.gel ? .06 : .4); } if ((this.tA = (this.tA || 0) - dt) > 0) return; this.tA = .12; const c = this.c, vif = e.sous ? .15 : 1, clair = (1 - e.nuit) * (1 - e.pluie * .8) * vif, R = e.region, doux = R === 'volcan' || R === 'givre' || R === 'canyon' || R === 'cristal' ? 0 : 1, bas = serre(1.3 - e.haut / 60, 0, 1);
    this.boucle('jour', .34 * clair * doux * bas * (R === 'lagune' ? 0 : 1)); this.boucle('tropical', R === 'lagune' ? .42 * clair * bas : 0); this.boucle('nuit', .45 * e.nuit * doux * vif * bas); this.boucle('feuilles', .20 * e.foret * vif * bas); this.boucle('village', e.village ? .30 * clair : 0);
    this.boucle('vent', (.12 + serre(e.haut / 90, 0, .4) + (R === 'canyon' ? .3 : 0) + e.vol * .2) * vif, 1 + e.vitesse * .25); this.boucle('tempete', serre(e.vol * e.vitesse * 1.5 - .1, 0, 1.1) * vif, .85 + e.vitesse * .55, .25); this.boucle('neige', R === 'givre' ? .5 * vif : 0); this.boucle('pluie', e.pluie > .15 && R !== 'givre' ? e.pluie * .75 * vif : 0); this.boucle('mer', e.mer * .55 * vif); this.boucle('cascade', e.cascade * .8 * vif, 1, .3); this.boucle('feu', e.feu * vif, 1, .25); this.boucle('lave', R === 'volcan' ? .55 : 0); this.boucle('magie', R === 'cristal' || R === 'celeste' ? .16 : 0); this.boucle('sousleau', e.sous ? .8 : 0, 1, .1); this.eauF.frequency.setTargetAtTime(e.sous ? 700 : e.lent ? 900 : 20000, c.currentTime, .08);
    this.danger = e.combat ? Math.min(9, this.danger + .12 * (this.danger < 1 ? .6 : 3)) : Math.max(0, this.danger - .12); const h = this.fete > c.currentTime ? 'victoire' : e.boss ? 'boss' : this.danger > 1 ? 'combat' : e.village ? 'village' : e.nuit > .6 ? 'nuit' : this.pistes?.[R] ? R : 'valbrume'; this.choisir(h);
  }
  victoire() { if (this.c) { this.fete = this.c.currentTime + 40; this.danger = 0; } }
}
