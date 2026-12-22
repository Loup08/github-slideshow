/* La bande-son, entièrement synthétisée. Dépend des repères de temps de film.js. */
/* ================= sound (synthesised; same code live and offline) ================= */
function makeSound(ac) {
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0), nr = rng(99); for (let i = 0; i < nd.length; i++) nd[i] = nr() * 2 - 1;
  const env = (gn, at, a, p, r) => { gn.gain.setValueAtTime(.0001, at); gn.gain.exponentialRampToValueAtTime(p, at + a); gn.gain.exponentialRampToValueAtTime(.0001, at + a + r); };
  const osc = (out, at, type, f0, f1, d, v, a = .004) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + d); env(gn, at, a, v, d); o.connect(gn).connect(out); o.start(at); o.stop(at + a + d + .05); };
  const noise = (out, at, d, type, f0, f1, v, a = .003, q = 1) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, at); if (f1) b.frequency.exponentialRampToValueAtTime(f1, at + a + d); env(gn, at, a, v, d); s.connect(b).connect(gn).connect(out); s.start(at, (at * 7.3) % 1.5); s.stop(at + a + d + .05); };
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  return {
    kick: (o, at, v = .7) => osc(o, at, 'sine', 140, 42, .32, v),
    hat: (o, at, v = .12) => noise(o, at, .04, 'highpass', 8000, 0, v),
    bass: (o, at, n, d = .4) => { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(o); osc(lp, at, 'sawtooth', hz(n), 0, d, .22, .01); },
    pad: (o, at, notes, d, v = .06) => notes.forEach((n, i) => { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(o);
      [-6, 6].forEach(det => { const s = ac.createOscillator(), gn = ac.createGain(); s.type = 'sawtooth'; s.frequency.value = hz(n); s.detune.value = det; gn.gain.setValueAtTime(.0001, at); gn.gain.exponentialRampToValueAtTime(v, at + .35); gn.gain.setValueAtTime(v, at + d - .3); gn.gain.exponentialRampToValueAtTime(.0001, at + d + .4); s.connect(gn).connect(lp); s.start(at); s.stop(at + d + .5); }); }),
    boom: (o, at) => { osc(o, at, 'sine', 90, 30, 1.6, .9, .01); noise(o, at, .6, 'lowpass', 600, 80, .25); },
    whoosh: (o, at, d = .6, f0 = 400, f1 = 2600, v = .35) => noise(o, at, d * .45, 'bandpass', f0, f1, v, d * .55, 1.4),
    flick: (o, at) => { noise(o, at, .07, 'bandpass', 3200, 1800, .35, .002, 2); noise(o, at + .03, .05, 'highpass', 5000, 0, .12); },
    thud: (o, at, v = .9) => { osc(o, at, 'sine', 160, 45, .45, v); noise(o, at, .12, 'lowpass', 700, 0, .35); },
    clack: (o, at, v = .18) => { osc(o, at, 'triangle', 2500 + (at * 977 % 600), 0, .05, v); osc(o, at + .02, 'triangle', 3300, 0, .05, v * .7); noise(o, at, .03, 'highpass', 4000, 0, v * .6); },
    click: (o, at) => osc(o, at, 'triangle', 1500, 900, .05, .16),
    pop: (o, at) => osc(o, at, 'sine', 520, 1040, .12, .32),
    tick: (o, at) => osc(o, at, 'square', 2300, 0, .03, .04),
    riser: (o, at, d) => { noise(o, at, .02, 'highpass', 200, 7000, .3, d); osc(o, at, 'sawtooth', 110, 660, .02, .07, d); },
    impact: (o, at) => { osc(o, at, 'sine', 120, 28, 1.4, .7, .002); noise(o, at, 1.4, 'lowpass', 5000, 300, .42, .002); noise(o, at, 2.2, 'highpass', 3000, 0, .18, .01); },
    air: (o, at, d) => noise(o, at, d * .5, 'bandpass', 1400, 2600, .07, d * .5, 5),
    creak: (o, at) => { osc(o, at, 'sawtooth', 70, 52, .7, .05, .05); noise(o, at, .6, 'bandpass', 300, 600, .08, .05, 8); },
    snap: (o, at) => noise(o, at, .07, 'bandpass', 2200, 0, .22, .002, 1.2),
    roll: (o, at, d) => noise(o, at, .3, 'bandpass', 900, 400, .1, d, 2),
    coin: (o, at) => { const f = 2600 + (at * 7919 % 1) * 1800; osc(o, at, 'triangle', f, 0, .14, .05); osc(o, at + .01, 'sine', f * 1.5, 0, .1, .03); },
    strike: (o, at) => { osc(o, at, 'triangle', 1900, 0, .06, .3); noise(o, at, .05, 'highpass', 3000, 0, .3); },
    blip: (o, at, f) => { osc(o, at, 'sine', f, 0, .12, .2); osc(o, at, 'triangle', f * 2, 0, .06, .05); },
    chime: (o, at) => [880, 1318.5, 1760, 2637].forEach((f, i) => osc(o, at + i * .05, 'sine', f, 0, 1.6, .07, .01))
  };
}
function score(S, out, from, base) {
  const ac = out.context, mus = ac.createGain(); mus.gain.value = .55; mus.connect(out);
  const ev = [], at = (t, f) => ev.push([t, f]);
  // music: 120 bpm, A minor; silence 12.2-12.6 before the climax
  const BARS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], ROOT = [45, 41, 36, 43];
  at(0, x => S.pad(mus, x, [57, 64, 69], 2.4, .05));
  const M = t => t + OFF;   // original ending, moved after the added shots
  for (let b = 0; ; b++) { const t0 = 2.4 + b * 2, end = TT - .1; if (t0 >= end) break; const d = Math.min(2, end - t0); at(t0, x => S.pad(mus, x, BARS[b % 4], d, .045)); }
  for (let t = 2.5; t < TT - .2; t += .5) { const r = ROOT[Math.floor((t - 2.4) / 2) % 4]; at(t, x => S.kick(mus, x, .55)); at(t, x => S.bass(mus, x, r, .35)); if (t > 5.2) at(t + .25, x => S.hat(mus, x)); if (t > 17.9) { at(t + .125, x => S.hat(mus, x, .05)); at(t + .375, x => S.hat(mus, x, .05)); } }
  at(M(12.6), x => S.pad(mus, x, [45, 57, 60, 64, 71], 2.7, .055)); for (let t = 13.6; t < 15.3; t += 1) at(M(t), x => S.kick(mus, x, .45));
  at(M(15.35), x => S.pad(mus, x, [48, 60, 64, 67, 72], 3.0, .06));
  // sound effects, each on the frame of its hit
  at(0, x => S.boom(out, x)); at(2.15, x => S.whoosh(out, x, .55)); at(2.5, x => S.flick(out, x)); at(2.66, x => S.flick(out, x));
  at(3.05, x => S.thud(out, x, .8)); at(3.21, x => S.thud(out, x, .55)); burst.forEach((_, i) => at(3.22 + i * .035, x => S.clack(out, x, .14)));
  at(5.0, x => S.whoosh(out, x, .9, 250, 1800, .45)); at(5.8, x => S.whoosh(out, x, .6, 600, 3000, .3));
  [6.4, 6.7, 7.0].forEach(t => at(t, x => S.flick(out, x))); at(7.5, x => S.pop(out, x));
  [9.0, 9.18, 9.36].forEach(t => at(t + .1, x => S.click(out, x))); at(9.6, x => S.whoosh(out, x, .4, 1200, 4000, .18));
  for (let i = 0; i < 9; i++) at(10 + i * .1, x => S.tick(out, x));
  // added shots: the set splits, cards counted one by one, then the shared table
  at(P, x => S.whoosh(out, x, .6, 300, 2400, .4));
  COUNT.forEach((c, i) => { at(CC0 + i * CCs, x => S.flick(out, x)); at(tagAt(i), x => S.blip(out, x, c[2] > 0 ? 1320 : c[2] < 0 ? 660 : 990)); });
  at(15.45, x => S.pop(out, x)); at(16.9, x => S.whoosh(out, x, .7, 500, 3000, .3));
  at(17.0, x => S.whoosh(out, x, .9, 200, 1500, .42));
  SEATS.forEach((_, i) => { at(17.9 + i * .14, x => S.pop(out, x)); at(18.65 + i * .1, x => S.click(out, x)); });
  seatChips.forEach(c => at(c.at + .22, x => S.clack(out, x, .09))); seatCards.forEach(c => at(c.at, x => S.flick(out, x)));
  at(20.72, x => S.chime(out, x));
  // act 3: the hidden lounge
  at(TT - .3, x => S.whoosh(out, x, .8, 900, 200, .25)); at(TT + .2, x => S.pad(mus, x, [33, 40, 45], 3.6, .05));
  for (const hb of [23.0, 23.22, 23.9, 24.12, 24.8, 25.02]) at(hb, x => S.thud(out, x, .38));
  at(23.2, x => S.air(out, x, 1.4)); at(24.5, x => S.air(out, x, 1.2));
  at(25.2, x => S.riser(out, x, .75)); at(25.9, x => S.creak(out, x)); at(26.0, x => S.boom(out, x)); at(26.02, x => S.whoosh(out, x, 1.1, 200, 2600, .5)); at(26.25, x => S.chime(out, x));
  const LB = [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 61, 64, 67]], LR = [38, 43, 36, 45];   // lounge groove, D minor, swung
  for (let b = 0; ; b++) { const t0 = 26.4 + b * 2, end = Te - .5; if (t0 >= end) break; at(t0, x => S.pad(mus, x, LB[b % 4], Math.min(2, end - t0), .035)); }
  for (let t = 26.4, n = 0; t < Te - .6; t += .5, n++) { const r = LR[Math.floor((t - 26.4) / 2) % 4] + [0, 7, 12, 10][n % 4], kk = n % 2 === 0;
    at(t, x => S.bass(mus, x, r, .3)); at(t, kk ? x => S.kick(mus, x, .45) : x => S.snap(mus, x)); at(t, x => S.hat(mus, x, .07)); at(t + .333, x => S.hat(mus, x, .05)); }
  // the 3D visit: a soft glide to each game, a click when it lands, a tick when the finger swipes
  VA.forEach((a, i) => { if (i) at(a - VG, x => S.whoosh(out, x, .8, 300, 1800, .2)); at(a - .02, x => S.click(out, x)); }); [1, 2].forEach(i => at(VA[i] - VG - .04, x => S.tick(out, x)));
  // what happens on the way: the ball drops, the reels stop on three diamonds, the break
  [28.95, 29.05, 29.13].forEach(t => at(t, x => S.clack(out, x, .09))); [31.62, 31.80, 31.98].forEach(t => at(t, x => S.click(out, x))); at(32.0, x => S.chime(out, x)); for (let i = 0; i < 8; i++) at(32.04 + i * .055, x => S.coin(out, x));
  at(SIM0, x => S.strike(out, x)); let lh = 0; sim.events.forEach(e => { if (e.t > .9 || e.t - lh < .03) return; lh = e.t; at(SIM0 + e.t, x => S.clack(out, x, Math.min(.2, .05 + (e.s || 1) * .03))); });
  at(VA[7] + .9, x => S.whoosh(out, x, 1.2, 200, 1400, .22));
  for (let j = 0; j < 8; j++) at(REC + .4 + j * .08, x => S.click(out, x)); at(REC + .05, x => S.pop(out, x));
  at(Tb - 1.1, x => S.riser(out, x, 1.1)); at(M(12.6), x => S.impact(out, x)); boom.forEach((_, i) => at(M(12.64 + i * .03), x => S.clack(out, x, .1)));
  at(M(14.15), x => S.chime(out, x)); at(M(14.8), x => S.thud(out, x, .7)); at(M(14.82), x => S.clack(out, x, .22)); at(M(15.4), x => S.pop(out, x));
  ev.forEach(([t, f]) => { if (t >= from - .001) f(base + t - from); });
}
