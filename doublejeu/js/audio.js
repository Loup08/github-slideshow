/* DOUBLE JEU — sons : armes, explosions, pas, interface (synthétisés) ; corps touchés, chutes et cris (assets/son/corps.mp3),
   et la musique (LMMS), dont les couches montent avec la tension. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const AU = (DJ.AU = { c: null, vol: 1, musV: 1, tension: 0, alarm: false });

  AU.init = function () {
    if (this.c) { if (this.c.state !== 'running') this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = (this.c = new C());
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.ratio.value = 4; this.comp.attack.value = 0.003; this.comp.release.value = 0.2;
    this.comp.connect(c.destination);
    this.m = c.createGain(); this.m.gain.value = 0.85 * this.vol; this.m.connect(this.comp);
    this.sfx = c.createGain(); this.sfx.connect(this.m);
    this.mus = c.createGain(); this.mus.gain.value = 0.28 * this.musV; this.mus.connect(this.m);
    // réverbération courte (réponse impulsionnelle générée)
    this.rev = c.createConvolver();
    const len = c.sampleRate * 1.4, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.rev.buffer = ir;
    this.revG = c.createGain(); this.revG.gain.value = 0.22;
    this.rev.connect(this.revG); this.revG.connect(this.m);
    const n = c.sampleRate * 2;
    this.nb = c.createBuffer(1, n, c.sampleRate);
    const d = this.nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // bruit brun (grondements)
    this.bb = c.createBuffer(1, n, c.sampleRate);
    const b = this.bb.getChannelData(0); let last = 0;
    for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    this.charge(); this.musicOn('titre');
    document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else c.resume(); });
  };
  AU.setVol = function (v) { this.vol = v; if (this.m) this.m.gain.value = 0.85 * v; };
  AU.setMusic = function (v) { this.musV = v; if (this.mus) this.mus.gain.value = 0.28 * v; if (this.c && v && this.veut && !mor) this.musicOn(this.veut); };

  // source de bruit filtrée avec enveloppe ; pan -1..1 ; rv = part envoyée à la réverbération
  AU.noise = function (dur, f, q, vol, type = 'bandpass', delay = 0, o = {}) {
    if (!this.c || vol < 0.003) return;
    const c = this.c, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = o.brown ? this.bb : this.nb;
    if (o.rate) s.playbackRate.value = o.rate;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.att || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g);
    let out = g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p; }
    out.connect(o.dest || this.sfx);
    if (o.rv) { const r = c.createGain(); r.gain.value = o.rv; out.connect(r); r.connect(this.rev); }
    s.start(t, Math.random() * 1.2); s.stop(t + dur + 0.05);
  };
  AU.tone = function (f, dur, vol, type = 'sine', f2, delay = 0, dest, o = {}) {
    if (!this.c || vol < 0.003) return;
    const c = this.c, t = c.currentTime + delay;
    const osc = c.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f, t);
    if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    let out = g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); out = p; }
    out.connect(dest || this.sfx);
    if (o.rv) { const r = c.createGain(); r.gain.value = o.rv; out.connect(r); r.connect(this.rev); }
    osc.start(t); osc.stop(t + dur + 0.05);
  };

  /* ---------------------------------------------------------------- armes */
  const GUN = {
    pistol: (k, o) => { AU.noise(0.07, 3200, 1.4, 0.22 * k, 'bandpass', 0, o); AU.noise(0.05, 900, 0.8, 0.12 * k, 'lowpass', 0, o); AU.tone(1800, 0.03, 0.04 * k, 'square', 600, 0, null, o); },
    smg: (k, o) => { AU.noise(0.09, 1700, 0.7, 0.38 * k, 'bandpass', 0, o); AU.tone(150, 0.06, 0.18 * k, 'triangle', 55, 0, null, o); AU.noise(0.25, 500, 0.5, 0.06 * k, 'lowpass', 0.02, o); },
    shotgun: (k, o) => { AU.noise(0.45, 900, 0.4, 0.7 * k, 'lowpass', 0, Object.assign({ f2: 180 }, o)); AU.tone(80, 0.28, 0.45 * k, 'sine', 32, 0, null, o); AU.noise(0.06, 3000, 1, 0.2 * k, 'highpass', 0, o); AU.noise(0.12, 1800, 2, 0.08 * k, 'bandpass', 0.45, o); },
    rifle: (k, o) => { AU.noise(0.13, 1300, 0.6, 0.5 * k, 'bandpass', 0, o); AU.tone(120, 0.1, 0.28 * k, 'triangle', 45, 0, null, o); AU.noise(0.4, 380, 0.4, 0.1 * k, 'lowpass', 0.03, o); },
    magnum: (k, o) => { AU.noise(0.3, 1100, 0.5, 0.75 * k, 'lowpass', 0, Object.assign({ f2: 250 }, o)); AU.tone(95, 0.22, 0.5 * k, 'sine', 35, 0, null, o); AU.noise(0.05, 4000, 1, 0.25 * k, 'highpass', 0, o); },
    lmg: (k, o) => { AU.noise(0.12, 1100, 0.6, 0.48 * k, 'bandpass', 0, o); AU.tone(100, 0.09, 0.3 * k, 'triangle', 40, 0, null, o); },
    launcher: (k, o) => { AU.noise(0.25, 400, 0.6, 0.45 * k, 'lowpass', 0, o); AU.tone(220, 0.18, 0.18 * k, 'sine', 90, 0, null, o); },
    enemy: (k, o) => { AU.noise(0.11, 1400, 0.7, 0.42 * k, 'bandpass', 0, o); AU.tone(140, 0.06, 0.14 * k, 'square', 60, 0, null, o); },
    sniper: (k, o) => { AU.noise(0.5, 1200, 0.5, 0.8 * k, 'lowpass', 0, Object.assign({ f2: 200 }, o)); AU.tone(70, 0.35, 0.4 * k, 'sine', 30, 0, null, o); AU.noise(0.9, 300, 0.3, 0.15 * k, 'lowpass', 0.08, o); },
    turret: (k, o) => { AU.noise(0.06, 2200, 1, 0.3 * k, 'bandpass', 0, o); AU.tone(300, 0.04, 0.08 * k, 'square', 120, 0, null, o); },
  };
  // d : distance ; pan : position stéréo
  AU.GUN = GUN;
  // gain par arme, réglé en mesurant chaque tir hors ligne (force sur 0,1 s) : elles sortaient avec 35 dB d'écart
  const GAIN = { pistol: 7, turret: 8, horloger: 6.5, cyclope: 6, smg: 6, enemy: 7, sablier: 4.5, machine: 4.8, lmg: 5.2, rifle: 4.8, launcher: 4, gramophone: 2.4, murene: 2.4, ruche: 2.2, crapaud: 2.1, gloire: 2.1, theiere: 2, bocal: 1.8, bonsai: 1.5, magnum: 2.2, narval: 1.6, shotgun: 2, sniper: 1.9, veuve: 1.6, kraken: 1.5, planetaire: 0.6, paon: 2.3, flipper: 1.9, bandit: 1.3, chambre: 1.1 };
  AU.shot = function (w, d = 0, pan = 0) {
    if (!this.c) return;
    const k = (d <= 0 ? 1 : 1 / (1 + d * 0.09)) * (GAIN[w] || (GUN[w] ? 1 : GAIN.enemy));
    (GUN[w] || GUN.enemy)(k, { pan, rv: d > 0 ? 0.6 : 0.25 });
  };
  AU.boom = function (d = 0, big) {
    const k = 1 / (1 + d * 0.05);
    this.noise(big ? 2.4 : 1.6, 600, 0.4, 0.9 * k, 'lowpass', 0, { brown: false, f2: 60, rv: 0.8 });
    this.noise(big ? 3 : 2, 120, 0.3, 0.9 * k, 'lowpass', 0, { brown: true, rv: 0.5 });
    this.tone(55, 0.8, 0.6 * k, 'sine', 25);
    this.noise(0.08, 3000, 0.6, 0.3 * k, 'highpass');
  };
  AU.hurt = function () { this.noise(0.18, 400, 0.8, 0.45, 'lowpass'); this.tone(90, 0.15, 0.2, 'sine', 50); };
  AU.armorHit = function () { if (this.joue('tole', { vol: 1.5, rate: 0.62, lp: 2600 })) return; this.noise(0.09, 1500, 1, 0.25); this.noise(0.14, 300, 0.8, 0.3, 'lowpass'); };
  AU.ricochet = function (d = 0) { const k = 1 / (1 + d * 0.2); this.joue('tole', { vol: 1.3 * k, rate: 0.8, rv: 0.12 }); this.noise(0.16, 3400 + Math.random() * 1200, 7, 0.5 * k, 'bandpass', 0.015, { f2: 1300 }); };
  AU.impact = function (d = 0, metal) { const k = 1 / (1 + d * 0.25); if (metal) { this.joue('tole', { vol: 0.8 * k, rate: 1.1 }); return; } this.noise(0.05, 1800, 1, 0.08 * k); };
  AU.door = function () { this.noise(0.6, 260, 0.6, 0.22, 'lowpass', 0, { rv: 0.3 }); this.tone(80, 0.5, 0.12, 'sawtooth', 50); };
  AU.pick = function () { this.tone(880, 0.08, 0.13, 'triangle'); this.tone(1320, 0.14, 0.13, 'triangle', null, 0.07); };
  AU.cash = function () { [1320, 1760, 2093].forEach((f, i) => this.tone(f, 0.09, 0.08, 'triangle', null, i * 0.05)); this.noise(0.15, 5000, 2, 0.05, 'bandpass', 0.05); };
  AU.beep = function (ok) { this.tone(ok ? 1200 : 300, 0.1, 0.12, 'square'); };
  AU.duck = function () { [660, 880, 990, 1320, 1760].forEach((f, i) => this.tone(f, 0.25, 0.14, 'triangle', null, i * 0.09)); };
  AU.click = function () { this.tone(2000, 0.02, 0.08, 'square'); };
  AU.empty = function () { this.noise(0.012, 5200, 1.6, 0.2); this.noise(0.03, 1500, 2.5, 0.16, 'bandpass', 0.004); this.noise(0.03, 420, 1.2, 0.12, 'lowpass', 0.004); };
  AU.reload = function (t = 1) { this.noise(0.05, 3000, 2, 0.15); this.noise(0.06, 2000, 2, 0.16, 'bandpass', t * 0.45); this.noise(0.014, 4600, 1.6, 0.14, 'bandpass', t * 0.8); this.noise(0.05, 900, 1.6, 0.16, 'bandpass', t * 0.8 + 0.006); };
  AU.swap = function () { this.noise(0.08, 2500, 1.5, 0.1); };
  AU.thunder = function () { this.noise(3, 90, 0.4, 0.8, 'lowpass', 0, { brown: true, rv: 0.6 }); this.noise(0.4, 1500, 0.5, 0.3, 'lowpass', 0, { f2: 100 }); };
  AU.step = function (run, surf) {
    if (surf === 'neige') { const k = run ? 1.5 : 1; this.noise(0.13, 1500 * (0.8 + Math.random() * 0.4), 0.9, 0.05 * k, 'bandpass', 0, { f2: 700, att: 0.03 }); for (let i = 0; i < 4; i++) this.noise(0.025, 2600 + Math.random() * 1800, 3, 0.03 * k, 'bandpass', 0.02 + i * 0.026 + Math.random() * 0.01); return; }
    if (surf === 'dur') { this.noise(0.045, 1700 * (0.85 + Math.random() * 0.3), 1.6, run ? 0.06 : 0.035, 'bandpass'); this.tone(190 + Math.random() * 40, 0.035, run ? 0.05 : 0.025, 'triangle', 90); return; }
    const f = surf === 'metal' ? 2600 : surf === 'soft' ? 500 : 1100;
    this.noise(run ? 0.07 : 0.05, f * (0.85 + Math.random() * 0.3), 1.2, run ? 0.05 : 0.03, 'bandpass');
    if (surf === 'metal') this.tone(400 + Math.random() * 120, 0.05, 0.015, 'triangle');
  };
  AU.takedown = function () { this.noise(0.15, 300, 1, 0.3, 'lowpass'); this.tone(120, 0.12, 0.2, 'sine', 50); this.joue('chair', { vol: 0.35, rate: 0.8, lp: 1800 }); this.joue('mal', { vol: 0.3, rate: 0.88, lp: 900, delay: 0.05 }); };
  AU.alert = function () { this.tone(880, 0.09, 0.09, 'square'); this.tone(1320, 0.14, 0.09, 'square', null, 0.09); };
  AU.sus = function () { this.tone(520, 0.12, 0.05, 'triangle', 620); };
  // grenade : vrais bruits de métal (outils/sons.py), plus un seul bip
  AU.nadeBounce = function (d, v = 5) { const k = 1 / (1 + d * 0.13); this.joue('rebond', { vol: 0.75 * k * Math.min(1, 0.25 + v * 0.11), rate: 0.94 + Math.random() * 0.12, d, rv: 0.2 }); };
  AU.lance = function () { this.noise(0.20, 700, 0.9, 0.17, 'bandpass', 0, { f2: 1500, att: 0.07 }); this.noise(0.10, 380, 0.7, 0.12, 'lowpass', 0.02, { att: 0.03 }); };
  AU.pin = function () { this.joue('goupille', { vol: 0.62, rv: 0.05 }); };
  AU.cuillere = function (d = 0) { this.joue('cuillere', { vol: 0.5 / (1 + d * 0.16), d, rv: 0.12 }); };
  AU.arrache = function (d) { const k = loin(d * 0.7); this.joue('arrache', { vol: 1.0 * k, d: d * 0.7, rv: 0.2 }); this.joue('gicle', { vol: 0.4 * k, rate: 0.9, d, delay: 0.25 }); };
  AU.hurle = function (e, o) { const k = loin(o.d * 0.5), q = { pan: o.pan, d: o.d * 0.6, rv: 0.25 }; if (this.c) voixT = this.c.currentTime; this.joue('mort', Object.assign({ vol: 0.95 * k, n: 0, rate: timbre(e) * 1.08, delay: 0.12 }, q)); for (const t of [1.55, 2.3]) this.joue('mal', Object.assign({ vol: 0.5 * k, rate: timbre(e) * 0.95, delay: t }, q)); };
  // corps, tôles et voix : un seul fichier découpé (js/sons.js), écrit par outils/sons.py
  AU.charge = function () {
    if (this.att || !DJ.SONS) return; this.att = true;
    fetch('assets/son/corps.mp3?v=11').then((r) => { if (!r.ok) throw new Error('sons ' + r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, ko) => { const q = this.c.decodeAudioData(b, ok, ko); if (q && q.catch) q.catch(ko); })).then((b) => {
      // clic repère : chaque décodeur mp3 ajoute son propre silence au début
      const x = b.getChannelData(0), n = Math.min(x.length, b.sampleRate * 0.3); let m = 0, i0 = 0; for (let i = 0; i < n; i++) if (Math.abs(x[i]) > m) { m = Math.abs(x[i]); i0 = i; }
      this.cal = i0 / b.sampleRate - 12 / 44100; this.corpsB = b;
    }).catch(() => { this.att = false; });
  };
  const der = {}; let voixT = -9;
  // o : vol, rate, pan, d (mètres : l'air mange les aigus), lp, rv, delay, n (numéro imposé)
  AU.joue = function (k, o = {}) {
    if (!this.c || !this.corpsB) return false; if (o.vol < 0.004) return true;
    const L = DJ.SONS[k], c = this.c; let i = o.n != null ? o.n % L.length : Math.floor(Math.random() * L.length); if (o.n == null && L.length > 1 && i === der[k]) i = (i + 1) % L.length; der[k] = i;
    const t = c.currentTime + (o.delay || 0), s = c.createBufferSource(), g = c.createGain(), r = (o.rate || 1) * (0.96 + Math.random() * 0.08); s.buffer = this.corpsB; s.playbackRate.value = r; g.gain.value = o.vol == null ? 1 : o.vol; let out = s;
    const lp = Math.min(o.lp || 2e4, o.d ? 16000 / (1 + o.d * 0.09) : 2e4); if (lp < 15000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.5; out.connect(f); out = f; }
    out.connect(g); out = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); out.connect(p); out = p; }
    out.connect(this.sfx); if (o.rv) { const v = c.createGain(); v.gain.value = o.rv; out.connect(v); v.connect(this.rev); }
    s.start(t, L[i][0] + this.cal, L[i][1]); return true;
  };
  // ma balle touche : m = 'chair' | 'metal', tete ; o : d, pan. Toujours audible, même de loin
  AU.touche = function (m, tete, o = {}) {
    const k = Math.max(0.5, loin((o.d || 0) * 0.45)), q = { d: (o.d || 0) * 0.35, pan: (o.pan || 0) * 0.6, rv: 0.08 };
    if (!this.corpsB) { this.noise(0.07, m === 'metal' ? 3200 : 700, 0.8, 0.35 * k, m === 'metal' ? 'bandpass' : 'lowpass'); return; }
    if (m === 'metal') this.joue('tole', Object.assign({ vol: 1.7 * k }, q));
    else if (tete) this.joue('tete', Object.assign({ vol: 0.85 * k }, q));
    else this.joue('chair', Object.assign({ vol: 0.62 * k }, q));
  };
  // voix d'un ennemi : la même personne garde toujours la même hauteur
  const timbre = (e) => (e.K.boss ? 0.76 : e.kind === 'h' ? 0.82 : 0.92 + ((e.id * 37) % 23) / 100);
  AU.mal = function (e, o) { const t = this.c ? this.c.currentTime : 0; if (t - voixT < 0.35 || t - (e.malT == null ? -9 : e.malT) < 1.1 || Math.random() < 0.25) return; e.malT = voixT = t; this.joue('mal', { vol: 0.62 * loin(o.d * 0.7), rate: timbre(e), d: o.d, pan: o.pan, rv: 0.18, delay: 0.05 }); };
  // mort : cri (jamais si la tête est touchée), sang ; moi : c'est moi qui l'ai eu
  AU.mort = function (e, c, moi, o) {
    const k = loin(o.d * 0.6), q = { d: o.d * 0.7, pan: o.pan, rv: 0.22 };
    if (moi) { this.noise(0.2, 170, 0.7, 0.34, 'lowpass', 0, { f2: 55 }); this.joue('gicle', { vol: 0.34, rate: 1.05, lp: 5000, delay: 0.02 }); }
    if (c && c.tete) { this.joue('tete', Object.assign({ vol: (moi || c.fort ? 0.4 : 0.8) * k }, q, { rate: 0.85 })); return; }
    this.joue('chair', Object.assign({ vol: (moi ? 0.3 : 0.65) * k }, q, { rate: 0.85 })); if (this.c) voixT = this.c.currentTime;
    this.joue('mort', Object.assign({ vol: 0.8 * k }, q, { rate: timbre(e), delay: 0.06 }));
  };
  // machine détruite : tôle froissée, moteur qui s'éteint, courts-circuits
  AU.casse = function (o) { const k = loin(o.d * 0.6), p = { pan: o.pan, rv: 0.2 }; for (let i = 0; i < 3; i++) this.joue('tole', { vol: (2 - i * 0.5) * k, rate: 0.7 + i * 0.12, d: o.d, pan: o.pan, rv: 0.2, delay: i * 0.09 }); this.noise(0.7, 900, 3, 0.9 * k, 'bandpass', 0.05, Object.assign({ f2: 90 }, p)); for (let i = 0; i < 5; i++) this.noise(0.03, 4200, 1.5, 0.45 * k, 'bandpass', 0.1 + Math.random() * 0.6, p); };
  // sang et corps
  const loin = (d) => 1 / (1 + d * 0.16);
  AU.chair = function (d) { const k = loin(d); if (this.joue('chair', { vol: 0.4 * k, rate: 0.85, d })) return; this.noise(0.09, 500 + Math.random() * 400, 0.8, 0.13 * k, 'lowpass'); this.tone(170 + Math.random() * 60, 0.06, 0.06 * k, 'sine', 60); };
  AU.corps = function (d) { const k = loin(d); if (this.joue('chute', { vol: 0.95 * k, d, rv: 0.25 })) return; this.noise(0.22, 260, 0.6, 0.5 * k, 'lowpass', 0, { f2: 70 }); this.tone(75, 0.16, 0.32 * k, 'sine', 36); this.noise(0.08, 1500, 1, 0.05 * k, 'bandpass', 0.05); };
  AU.eclate = function (d) { const k = loin(d); this.joue('gicle', { vol: 0.75 * k, d, rv: 0.2 }); if (this.joue('tete', { vol: 0.9 * k, rate: 0.8, d })) return; this.noise(0.12, 900, 0.5, 0.6 * k, 'lowpass', 0, { f2: 180 }); this.noise(0.35, 1500, 1.5, 0.16 * k, 'bandpass', 0.03, { f2: 300 }); this.tone(110, 0.12, 0.3 * k, 'triangle', 40); };
  AU.metalChute = function (d) { const k = loin(d); if (this.joue('armechute', { vol: 0.5 * k, d, rv: 0.15 })) return; this.tone(1500 + Math.random() * 500, 0.05, 0.05 * k, 'square', 700); this.noise(0.07, 2600, 2, 0.14 * k, 'bandpass'); this.tone(320, 0.07, 0.07 * k, 'triangle', 160); };
  AU.scan = function () { this.tone(400, 0.6, 0.12, 'sine', 1600, 0, null, { att: 0.05 }); this.tone(800, 0.6, 0.06, 'sine', 3200, 0.05); };
  AU.rage = function () { this.noise(0.6, 200, 0.5, 0.4, 'lowpass', 0, { brown: true }); this.tone(60, 0.6, 0.4, 'sawtooth', 120); };
  AU.ping = function () { this.tone(1500, 0.12, 0.1, 'sine'); this.tone(2000, 0.15, 0.08, 'sine', null, 0.08); };
  AU.heart = function () { this.tone(60, 0.12, 0.25, 'sine', 40); this.tone(55, 0.12, 0.2, 'sine', 38, 0.18); };
  AU.laser = function () { this.tone(1200, 0.4, 0.06, 'sawtooth', 1150); };
  AU.jam = function () { this.tone(200, 0.3, 0.15, 'sawtooth', 80); this.noise(0.3, 800, 1, 0.15); };
  AU.engine = null;
  // grondement continu (camion de la course-poursuite, rotor)
  AU.loop = function (id, on, f, vol) {
    if (!this.c) return;
    this.loops = this.loops || {};
    let L = this.loops[id];
    if (on && !L) {
      const c = this.c, s = c.createBufferSource(); s.buffer = this.bb; s.loop = true;
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f;
      const g = c.createGain(); g.gain.value = vol;
      s.connect(fl); fl.connect(g); g.connect(this.sfx); s.start();
      this.loops[id] = L = { s, fl, g };
    } else if (!on && L) { try { L.s.stop(); } catch (e) {} delete this.loops[id]; }
    else if (on && L) { L.fl.frequency.value = f; L.g.gain.value = vol; }
  };
  AU.siren = function (on) {
    if (!this.c) return;
    if (on && !this.sir) {
      const c = this.c, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = 'square'; o.frequency.value = 700; l.frequency.value = 1.2; lg.gain.value = 220;
      l.connect(lg); lg.connect(o.frequency); g.gain.value = 0.025; o.connect(g); g.connect(this.sfx);
      o.start(); l.start(); this.sir = { o, l };
    } else if (!on && this.sir) { try { this.sir.o.stop(); this.sir.l.stop(); } catch (e) {} this.sir = null; }
  };
  AU.stopAll = function () { this.siren(false); for (const k in this.loops || {}) this.loop(k, false); };

  /* ------------------------------------------------------------ musique */
  // morceaux composés et rendus avec LMMS (musique/*.mmp, outils/musique.py). Trois couches de même longueur lancées ensemble,
  // toujours calées : calme joue sans arrêt, soupçon et combat montent par-dessus selon AU.tension (0, 1, 2).
  const NIV = { calme: [1, 0.95, 0.6], soupcon: [0, 1.35, 0.8], combat: [0, 0, 0.9] }, FORCE = { titre: 1.6, duel: 0.8, pulse: 1.25 };
  let mor = null; const tampons = {};
  AU.LIEUX = { docks: 'noir', bank: 'noir', chase: 'cavale', casino: 'mirage', museum: 'mirage', datacenter: 'pulse', villa: 'mirage', island: 'pulse' };
  function prendre(f) { // un morceau à la fois en mémoire, à 24 kHz sur téléphone
    if (tampons[f]) return tampons[f];
    const p = fetch('assets/son/mus_' + f + '.mp3?v=11').then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }).then((b) => {
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = (c, b) => new Promise((ok, ko) => { const q = c.decodeAudioData(b, ok, ko); if (q && q.catch) q.catch(ko); });
      let c = AU.c; try { c = new O(1, 1, matchMedia('(pointer:coarse)').matches ? 24000 : 32000); } catch (e) { /* vieux navigateur : taille normale */ }
      return dec(c, b.slice(0)).catch(() => dec(AU.c, b));
    }).then((b) => { const x = b.getChannelData(0), n = b.sampleRate * 0.16; let m = 0, k = 0; for (let i = 0; i < n; i++) if (Math.abs(x[i]) > m) { m = Math.abs(x[i]); k = i; } return { b, deb: k / b.sampleRate + 0.05 + 12 / 44100 }; }); // clic repère 50 ms avant la première note
    tampons[f] = p; p.catch(() => { delete tampons[f]; }); return p;
  }
  AU.musicOn = function (nom) {
    const D = DJ.MUS && DJ.MUS[nom]; if (!this.c || !D || (mor && mor.nom === nom)) return; this.musicOff(1.2);
    if (!this.musV) { this.veut = nom; return; } this.veut = nom;
    for (const f in tampons) if (!f.startsWith(nom + '_')) delete tampons[f];
    const c = this.c, m = mor = { nom, d: D.d, t0: 0, g: c.createGain(), couches: {} }; m.g.gain.value = FORCE[nom] || 1; m.g.connect(this.mus);
    const pose = async (k) => { const T = await prendre(nom + '_' + k); if (mor !== m) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = T.b; g.gain.value = 0; s.connect(g); g.connect(m.g); s.loop = true; s.loopStart = T.deb; s.loopEnd = T.deb + m.d; const t = c.currentTime + 0.06; if (!m.t0) m.t0 = t; s.start(t, T.deb + ((t - m.t0) % m.d)); m.couches[k] = { s, g, v: -1 }; this.musicT(0); };
    (async () => { for (const k of D.c) await pose(k); })().catch(() => {});
  };
  // à chaque image : le combat retombe après 7 s de calme, pour ne pas hacher la musique
  AU.musicT = function (dt) {
    if (!mor || !this.c) return; const m = mor, v = this.tension; if (v >= (m.n || 0)) { m.n = v; m.att = 7; } else if ((m.att -= dt) <= 0) { m.n = v; m.att = 7; }
    for (const k in m.couches) { const C = m.couches[k], q = NIV[k][m.n || 0]; if (q !== C.v) { C.g.gain.setTargetAtTime(q, this.c.currentTime, q > C.v ? (C.v < 0 ? 0.5 : 0.25) : 1.3); C.v = q; } }
  };
  AU.musicOff = function (f = 0.8) { this.veut = null; const m = mor; mor = null; if (!m) return; const t = this.c.currentTime; m.g.gain.setTargetAtTime(0, t, f / 3); for (const k in m.couches) { try { m.couches[k].s.stop(t + f * 1.6); } catch (e) { /* pas encore parti */ } } };
  // courte fanfare de fin (mission gagnée ou ratée), puis le thème du menu
  AU.fin = function (ok) {
    if (!this.c || !this.musV) return; this.musicOff(0.5); const n = ok ? 'gagne' : 'perdu', c = this.c; this.veut = n;
    prendre(n + '_calme').then((T) => { if (this.veut !== n) return; const s = c.createBufferSource(); s.buffer = T.b; s.connect(this.mus); s.start(c.currentTime + 0.05, T.deb); s.onended = () => { if (this.veut === n) this.musicOn('titre'); }; }).catch(() => {});
  };
  AU.enFin = function () { return this.veut === 'gagne' || this.veut === 'perdu'; };
  AU.etatMus = () => mor && { nom: mor.nom, n: mor.n || 0, c: Object.fromEntries(Object.entries(mor.couches).map(([k, C]) => [k, C.v])) };
})();
