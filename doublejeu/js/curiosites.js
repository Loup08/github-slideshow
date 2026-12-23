/* DOUBLE JEU — le Cabinet de curiosités : six armes originales, leurs projectiles, leurs effets, leurs sons.
   Modèles et animations : blender/curiosites.py et blender/fpcurio.py. S'ajoute à la Collection maudite (maudites.js). */
(() => {
  'use strict';
  const DJ = (window.DJ = window.DJ || {}), T = window.THREE, M = DJ.MAU, R = Math.random, PI = Math.PI;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (x) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, rs = () => R() - 0.5;

  M.CURIEUX = ['crapaud', 'sablier', 'diva', 'gramophone', 'narval', 'planetaire'];
  M.ORDRE.push(...M.CURIEUX);
  Object.assign(M.WEAP, {
    crapaud: { name: 'Le Crapaud', dmg: 66, rpm: 92, mag: 5, res: 30, spread: 0, reload: 2.9, noise: 13, pellets: 1, kick: 0.026, price: 9500, proj: 'bulle', col: 0x9cff20, fl: 12 },
    sablier: { name: 'Le Sablier', dmg: 13, rpm: 660, mag: 45, res: 225, spread: 0.02, reload: 2.2, noise: 14, pellets: 1, kick: 0.0036, price: 12000, st: 'lent', col: 0xffc040, fl: 7 },
    diva: { name: 'La Diva', dmg: 82, rpm: 78, mag: 6, res: 36, spread: 0, reload: 2.6, noise: 40, pellets: 1, kick: 0.045, price: 12500, onde: true, recul: 2.6, col: 0xffb060, fl: 12 },
    gramophone: { name: 'Le Gramophone', dmg: 74, rpm: 125, mag: 8, res: 48, spread: 0, reload: 3.0, noise: 20, pellets: 1, kick: 0.02, price: 14500, proj: 'disque', col: 0xffd890, fl: 9 },
    narval: { name: 'Le Narval', dmg: 235, rpm: 44, mag: 4, res: 28, spread: 0.06, reload: 3.3, noise: 24, pellets: 1, kick: 0.06, price: 18000, pierce: 4, lunette: true, slow: 0.9, st: 'gel', gel: true, col: 0x80d8ff, fl: 18 },
    planetaire: { name: 'Le Planétaire', dmg: 190, rpm: 50, mag: 3, res: 12, spread: 0, reload: 3.1, noise: 26, pellets: 1, kick: 0.05, price: 22000, proj: 'trou', slow: 0.94, col: 0xc080ff, fl: 14 },
  });
  Object.assign(M.VISE, { crapaud: [58, 0.40], sablier: [56, 0.33], diva: [58, 0.36], gramophone: [58, 0.35], narval: [17, 0.24], planetaire: [58, 0.36] });
  Object.assign(M.GROS, { diva: 1, narval: 1, planetaire: 1 });
  Object.assign(M.DESC, {
    crapaud: "Il crache des bulles d'acide qui rebondissent partout avant d'éclater. On le nourrit de lucioles.",
    sablier: 'Un jet de sable d’or qui ralentit le temps autour des ennemis. On le retourne, et tout recommence.',
    diva: 'Son contre-ut balaie toute une pièce et repousse les gardes. On la recharge en actionnant le soufflet.',
    gramophone: 'Des disques coupants qui ricochent d’un ennemi à l’autre. Nouvelle pile, manivelle, aiguille.',
    narval: 'Fusil de précision à lunette. La défense tire de la glace : la cible gèle puis vole en éclats.',
    planetaire: 'Un trou noir de poche : il aspire tout le monde, puis s’effondre. On replace une étoile au centre.',
  });
  // vitesse de départ et poussée vers le haut des projectiles
  M.VPROJ = { feu: [23, 1.2], guepe: [8, 0.6], bulle: [12.5, 2.4], disque: [24, 0], trou: [11, 0.5] };
  M.BPROJ = { feu: 18, bulle: 10, disque: 16, trou: 20 };

  /* ------------------------------------------------------------ pièces vivantes en vue subjective */
  const PIECES = {
    crapaud: { n: ['gorge', 'pust0', 'pust1', 'pust2', 'pust3', 'pust4'], sur: {} },
    diva: { n: ['amp0', 'amp1', 'amp2', 'amp3', 'amp4', 'amp5'], sur: {} },
    narval: { n: ['cris0', 'cris1', 'cris2', 'cris3'], sur: {} },
    sablier: { n: ['vitre_v', 'sable_h', 'sable_b', 'filet'], sur: { vitre_v: 'verre', sable_h: 'verre', sable_b: 'verre', filet: 'verre' } },
    gramophone: { n: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 'disque' + i), sur: {} },
    planetaire: { n: ['an0', 'an1', 'an2', 'orbite0', 'orbite1', 'orbite2', 'astre0', 'astre1', 'astre2'], sur: { astre0: 'orbite0', astre1: 'orbite1', astre2: 'orbite2' } },
  };
  for (let i = 0; i < 8; i++) PIECES.gramophone.sur['disque' + i] = 'plateau';
  const verreM = () => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {}, vertexShader: 'varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 vN,vV;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-abs(dot(n,v)),2.6);vec3 h=normalize(v+normalize(vec3(-.45,.8,.5)));float s=pow(max(dot(n*sign(dot(n,v)),h),0.),70.);gl_FragColor=vec4(vec3(.62,.72,.70)*f+vec3(1.4)*s,.05+f*.55+s);}' }); m.userData.partage = true; return m; };
  let vM = null;
  const reposer = (o) => { if (o.userData.b0) o.position.copy(o.userData.b0); o.quaternion.identity(); };
  function prepare(u, g, w) {
    const s = (u.sup = {}), D = PIECES[w]; for (const n of D.n) { const o = DJ.MD.noeud(g, n); if (o) { s[n] = o; o.userData.s0 = o.scale.clone(); } }
    for (const o of Object.values(u.pi)) reposer(o); g.updateMatrixWorld(true); for (const n in D.sur) { const p = u.pi[D.sur[n]] || s[D.sur[n]]; if (s[n] && p) p.attach(s[n]); }
    for (const n of ['vitre_v', 'vitre_b', 'vitre_s']) { const o = s[n] || u.pi[n]; if (o) o.traverse((q) => { if (q.isMesh) { q.material = vM || (vM = verreM()); q.renderOrder = 6; } }); }
    u.k = {}; u.an = [0.3, 1.2, 2.2]; u.om = 1; u.orb = 0;
  }
  const doux = (u, n, c, dt, v = 14) => (u.k[n] = u.k[n] == null ? c : u.k[n] + (c - u.k[n]) * Math.min(1, dt * v));
  M.outils = { PIECES, prepare, doux };
  const anime0 = M.anime;
  M.anime = function (g, w, a, m, rel, dt, viseK) {
    if (!PIECES[w]) return anime0(g, w, a, m, rel, dt, viseK);
    const u = g.userData; if (!u.sup) prepare(u, g, w); const s = u.sup, t = performance.now() / 1000, tt = u.t, ts = !rel && tt < 0.6 ? tt : 9;
    const temoins = (n, nb, plein) => { for (let i = 0; i < nb; i++) { const o = s[n + i]; if (!o) continue; const on = i < Math.ceil((a / m) * nb - 1e-4) || (rel && rel > plein + i * 0.02), k = doux(u, n + i, on ? 1 : 0, dt, 12); o.visible = k > 0.04; o.scale.setScalar(k * (1 + 0.07 * Math.sin(t * 5 + i * 1.7))); } };
    if (w === 'crapaud') {
      temoins('pust', 5, 0.66); const G = s.gorge, av = rel ? ss((rel - 0.52) / 0.05) * (1 - ss((rel - 0.68) / 0.08)) : 0; if (G) { let k = 1 + 0.07 * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 11); if (ts < 0.42) k = ts < 0.08 ? 0.62 : 0.62 + 0.5 * ss((ts - 0.08) / 0.34); k += av * (0.34 + 0.12 * Math.sin(t * 30)); const q = doux(u, 'g', k, dt, 22); G.scale.set(0.9 + 0.1 * q, q, 0.95 + 0.05 * q); }
    } else if (w === 'diva') { temoins('amp', 6, 0.42); } else if (w === 'narval') { temoins('cris', 4, 0.86); } else if (w === 'sablier') {
      const f = a / m, k = rel ? ss((rel - 0.27) / 0.33) : 0, h = doux(u, 'h', rel ? f * (1 - k) : f, dt, rel ? 30 : 16), b = doux(u, 'b', rel ? (1 - f) * (1 - k) + k : 1 - f, dt, rel ? 30 : 16);
      if (u.rel1 && !rel) { u.k.h = 1; u.k.b = 0; } u.rel1 = !!rel; if (s.sable_h) { const c = Math.cbrt(Math.max(0, u.k.h)); s.sable_h.visible = c > 0.05; s.sable_h.scale.setScalar(Math.max(0.01, c)); } if (s.sable_b) { s.sable_b.visible = u.k.b > 0.02; s.sable_b.scale.set(1, Math.max(0.01, u.k.b), 1); } if (s.filet) s.filet.visible = !rel && ts < 0.16 && a > 0;
    } else if (w === 'gramophone') { for (let i = 0; i < 8; i++) { const o = s['disque' + i]; if (o) o.visible = i < Math.ceil((a / m) * 8 - 1e-4) && !(rel > 0.5); } } else if (w === 'planetaire') {
      const c = rel ? (rel < 0.12 ? 0.4 : rel < 0.70 ? 0.02 : 17) : ts < 0.5 ? 9 : a ? 1 : 0.15; u.om += (c - u.om) * Math.min(1, dt * (rel > 0.7 ? 14 : 3)); const V = [1.3, -1.9, 2.7], AX = [[1, 0, 0.2], [0.2, 1, 0], [0.5, 0.2, 1]];
      for (let i = 0; i < 3; i++) { const o = s['an' + i]; if (!o) continue; u.an[i] += dt * V[i] * u.om; const d = (o.userData.ax = o.userData.ax || new T.Vector3(...AX[i]).normalize()); o.quaternion.setFromAxisAngle(d, u.an[i]); }
      u.orb += dt * (0.8 + u.om * 0.5); for (let i = 0; i < 3; i++) { const o = s['orbite' + i]; if (!o) continue; const on = i < Math.ceil((a / m) * 3 - 1e-4) || rel > 0.74 + i * 0.03, k = doux(u, 'o' + i, on ? 1 : 0, dt, 10); o.visible = k > 0.04; o.scale.setScalar(Math.max(0.02, k)); o.rotation.y = u.orb * [1.7, -1.1, 0.7][i] + i * 2; }
      const n = u.pi.noyau, n2 = u.pi.noyau2; if (n) { const k = doux(u, 'n', rel ? (rel > 0.6 ? 0 : a ? 1 - ss((rel - 0.12) / 0.1) : 0) : a ? 1 : 0, dt, rel ? 20 : ts < 0.2 ? 40 : 6); if (u.r1 && !rel) u.k.n = 1; u.r1 = !!rel; n.visible = u.k.n > 0.03; n.scale.setScalar(Math.max(0.02, u.k.n) * (1 + 0.05 * Math.sin(t * 9))); n.rotateY(t * 1.5); } if (n2) n2.scale.setScalar(1 + 0.06 * Math.sin(t * 13));
    }
  };

  /* ------------------------------------------------------------ sons */
  const sons0 = M.sons, ARIA = [523.3, 659.3, 784, 1046.5, 987.8, 784], RAG = [[392, 494], [440, 523], [494, 587], [523, 659], [587, 740], [523, 659], [440, 587], [392, 494]]; let iA = 0, iR = 0;
  function sonsCurieux(AU, GUN) {
    const N = (...a) => AU.noise(...a), S = (...a) => AU.tone(...a);
    // voix chantée : deux scies désaccordées, vibrato, formants d'une voyelle
    AU.voix = function (f, d, vol, o = {}, del = 0, F = [[820, 1, 7], [1180, 0.55, 8], [2850, 0.32, 9]]) {
      if (!this.c || vol < 0.003) return; const c = this.c, t = c.currentTime + del, g = c.createGain(), v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.022, t + Math.min(0.25, d * 0.5)); v.connect(vg);
      for (const dt of [-5, 6]) { const os = c.createOscillator(); os.type = 'sawtooth'; os.detune.value = dt; os.frequency.setValueAtTime(f * 0.94, t); os.frequency.exponentialRampToValueAtTime(f, t + 0.06); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + d); vg.connect(os.frequency); for (const [ff, a, q] of F) { const b = c.createBiquadFilter(), k = c.createGain(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; k.gain.value = a; os.connect(b); b.connect(k); k.connect(g); } os.start(t); os.stop(t + d + 0.1); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.att || 0.03)); g.gain.setValueAtTime(vol, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d); let out = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = cl(o.pan, -1, 1); g.connect(p); out = p; } out.connect(this.sfx); if (o.rv) { const r = c.createGain(); r.gain.value = o.rv; out.connect(r); r.connect(this.rev); } v.start(t); v.stop(t + d + 0.1);
    };
    // croassement : scie grave hachée
    AU.croa = function (f, d, vol, o = {}, del = 0) { if (!this.c || vol < 0.003) return; const c = this.c, t = c.currentTime + del, os = c.createOscillator(), am = c.createOscillator(), ag = c.createGain(), b = c.createBiquadFilter(), g = c.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f, t); os.frequency.linearRampToValueAtTime(f * 1.35, t + d * 0.4); os.frequency.linearRampToValueAtTime(f * 0.8, t + d); am.type = 'square'; am.frequency.setValueAtTime(34, t); am.frequency.linearRampToValueAtTime(52, t + d); ag.gain.value = 0.5; const h = c.createGain(); h.gain.value = 0.5; am.connect(ag); ag.connect(h.gain); b.type = 'bandpass'; b.Q.value = 2.2; b.frequency.setValueAtTime(420, t); b.frequency.linearRampToValueAtTime(980, t + d * 0.45); b.frequency.linearRampToValueAtTime(480, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); os.connect(h); h.connect(b); b.connect(g); g.connect(this.sfx); if (o.rv) { const r = c.createGain(); r.gain.value = o.rv; g.connect(r); r.connect(this.rev); } for (const x of [os, am]) { x.start(t); x.stop(t + d + 0.05); } };
    // chant de baleine : sinus qui glisse
    AU.chant = (f, d, vol, o = {}, del = 0) => { S(f, d * 0.55, vol, 'sine', f * 1.9, del, null, Object.assign({ att: d * 0.2, rv: 0.7 }, o)); S(f * 1.9, d * 0.6, vol * 0.8, 'sine', f * 0.8, del + d * 0.42, null, Object.assign({ att: 0.08, rv: 0.7 }, o)); S(f * 2.01, d * 0.7, vol * 0.25, 'triangle', f * 3.1, del + 0.05, null, Object.assign({ att: d * 0.3, rv: 0.8 }, o)); };
    const glace = (d, v, o) => { for (let i = 0; i < 6; i++) { N(0.03 + R() * 0.03, 4200 + R() * 5200, 6, v * (0.5 + R() * 0.5), 'bandpass', d + i * 0.018 * (1 + R()), o); if (i % 2) S(2600 + R() * 3400, 0.09, v * 0.16, 'sine', null, d + i * 0.025, null, o); } };
    GUN.crapaud = (k, o) => { AU.croa(96 + R() * 14, 0.24, 0.6 * k, o); N(0.10, 700, 1.4, 0.34 * k, 'bandpass', 0.02, Object.assign({ f2: 240 }, o)); S(150, 0.14, 0.24 * k, 'sine', 420, 0.03, null, o); };
    GUN.sablier = (k, o) => { N(0.13, 5200, 0.8, 0.17 * k, 'highpass', 0, Object.assign({ f2: 7800, att: 0.008 }, o)); N(0.07, 1500, 1.6, 0.2 * k, 'bandpass', 0, o); S(1568 + (R() < 0.5 ? 0 : 392), 0.035, 0.035 * k, 'triangle', null, 0, null, o); S(120, 0.05, 0.12 * k, 'sine', 70, 0, null, o); };
    GUN.diva = (k, o) => { const f = ARIA[iA++ % 6]; AU.voix(f, 0.62, 0.62 * k, Object.assign({}, o, { rv: 0.6 })); AU.voix(f * 0.75, 0.5, 0.2 * k, o, 0.01); N(0.32, 700, 0.6, 0.34 * k, 'lowpass', 0, Object.assign({ f2: 120 }, o)); S(66, 0.3, 0.3 * k, 'sine', 34, 0, null, o); for (const h of [0.5, 0.63, 0.75]) S(f * h, 0.28, 0.035 * k, 'square', null, 0, null, o); };
    GUN.gramophone = (k, o) => { const [a, b] = RAG[iR++ % 8]; N(0.05, 2600, 2.5, 0.3 * k, 'bandpass', 0, o); N(0.2, 3600, 5, 0.14 * k, 'bandpass', 0.01, Object.assign({ f2: 1300 }, o)); for (const [f, d] of [[a, 0], [b, 0.012], [a * 2, 0.10], [a / 2, 0]]) { S(f, 0.22, 0.07 * k, 'square', null, d, null, o); S(f * 2, 0.10, 0.03 * k, 'triangle', null, d, null, o); } S(130, 0.08, 0.2 * k, 'triangle', 60, 0, null, o); for (let i = 0; i < 4; i++) N(0.008, 5000, 3, 0.07 * k, 'bandpass', R() * 0.25, o); };
    GUN.narval = (k, o) => { N(0.42, 1500, 0.5, 0.62 * k, 'lowpass', 0, Object.assign({ f2: 240 }, o)); S(88, 0.3, 0.34 * k, 'sine', 34, 0, null, o); glace(0, 0.34 * k, o); AU.chant(540, 0.95, 0.085 * k, o, 0.06); };
    GUN.planetaire = (k, o) => { S(38, 0.55, 0.5 * k, 'sine', 190, 0, null, Object.assign({ att: 0.12 }, o)); S(880, 0.5, 0.06 * k, 'sine', 110, 0.02, null, Object.assign({ rv: 0.7 }, o)); S(1320, 0.42, 0.04 * k, 'triangle', 165, 0.02, null, Object.assign({ rv: 0.7 }, o)); N(0.5, 260, 0.7, 0.4 * k, 'bandpass', 0, Object.assign({ f2: 1400, att: 0.1 }, o)); };
    const clac = (d, v = 0.2, f = 2400) => { N(0.04, f, 2.5, v, 'bandpass', d); S(f * 0.32, 0.03, v * 0.3, 'square', null, d); }, mou = (d, v = 0.22) => { N(0.13, 480, 2, v, 'bandpass', d, { f2: 190 }); N(0.05, 1400, 1.5, v * 0.5, 'bandpass', d + 0.02); }, air = (d, l, a, b, v = 0.16) => N(l, a, 1.1, v, 'bandpass', d, { f2: b, att: l * 0.35 });
    Object.assign(M.REL, {
      crapaud: [[0.20, (d) => { S(3100, 0.05, 0.05, 'sine', null, d); S(2700, 0.05, 0.04, 'sine', null, d + 0.08); }], [0.36, (d) => { for (let i = 0; i < 5; i++) S(1900 + R() * 900, 0.04, 0.03, 'sine', null, d + i * 0.07); }], [0.43, (d) => mou(d, 0.16)], [0.455, (d) => { S(220, 0.09, 0.22, 'sine', 900, d); N(0.06, 1800, 2, 0.2, 'bandpass', d); }], [0.48, (d) => { mou(d, 0.3); S(1300, 0.06, 0.1, 'triangle', 500, d); }], [0.53, (d) => mou(d, 0.36)], [0.585, (d) => S(210, 0.16, 0.26, 'sine', 90, d)], [0.655, (d) => { S(190, 0.18, 0.24, 'sine', 70, d); }], [0.80, (d) => AU.croa(88, 0.34, 0.36, {}, d)]],
      sablier: [[0.125, (d) => clac(d, 0.2, 1900)], [0.18, (d) => air(d, 0.2, 500, 1500, 0.16)], [0.27, (d) => { for (let i = 0; i < 9; i++) { const t = d + 0.85 * (1 - Math.pow(1 - i / 9, 0.55)); clac(t, 0.13 - i * 0.004, 3000 - i * 80); } N(0.8, 5200, 0.7, 0.1, 'highpass', d, { att: 0.2 }); }], [0.635, (d) => { clac(d, 0.34, 1400); S(196, 0.9, 0.16, 'sine', null, d, null, { rv: 0.6 }); S(392.5, 0.7, 0.08, 'sine', null, d, null, { rv: 0.6 }); }], [0.72, (d) => N(0.55, 6200, 0.8, 0.07, 'highpass', d, { att: 0.12 })]],
      diva: [[0.13, (d) => { air(d, 0.42, 500, 1900, 0.2); for (const f of [220, 277, 330]) S(f, 0.40, 0.045, 'square', null, d, null, { att: 0.12 }); }], [0.30, (d) => { air(d, 0.3, 1600, 420, 0.24); for (const f of [247, 311, 370]) S(f, 0.28, 0.06, 'square', null, d, null, { att: 0.03 }); }], [0.44, (d) => { air(d, 0.4, 500, 2100, 0.2); for (const f of [262, 330, 392]) S(f, 0.38, 0.045, 'square', null, d, null, { att: 0.12 }); }], [0.59, (d) => { air(d, 0.32, 1700, 420, 0.24); for (const f of [294, 370, 440]) S(f, 0.30, 0.06, 'square', null, d, null, { att: 0.03 }); }], [0.75, (d) => { AU.voix(587, 0.14, 0.24, {}, d); AU.voix(740, 0.14, 0.26, {}, d + 0.12); AU.voix(880, 0.42, 0.34, { rv: 0.6 }, d + 0.24); }]],
      gramophone: [[0.095, (d) => { clac(d, 0.12, 3000); N(0.2, 3200, 6, 0.16, 'bandpass', d, { f2: 900 }); }], [0.30, (d) => N(0.22, 2400, 1.2, 0.09, 'bandpass', d, { f2: 4200 })], [0.505, (d) => { clac(d, 0.32, 1100); N(0.09, 300, 1, 0.3, 'lowpass', d); }]].concat([0, 1, 2].map((i) => [0.60 + i * 0.072, (d) => { for (let j = 0; j < 6; j++) clac(d + j * 0.034, 0.10, 2100 + j * 90); }]), [[0.865, (d) => { clac(d, 0.14, 3400); for (let i = 0; i < 14; i++) N(0.008, 4500 + R() * 2000, 3, 0.08, 'bandpass', d + R() * 0.45); for (const [f, t] of [[523, 0.05], [659, 0.13], [784, 0.21], [1047, 0.32]]) S(f, 0.12, 0.05, 'square', null, d + t); }]]),
      narval: [[0.12, (d) => mou(d, 0.12)], [0.155, (d) => { glace(d, 0.3); N(0.2, 900, 3, 0.2, 'bandpass', d, { f2: 1700 }); }], [0.225, (d) => { glace(d, 0.36); N(0.25, 500, 1, 0.24, 'bandpass', d, { f2: 1500 }); }], [0.37, (d) => air(d, 0.3, 900, 400, 0.14)], [0.53, (d) => air(d, 0.3, 400, 1200, 0.1)], [0.695, (d) => { mou(d, 0.26); clac(d, 0.26, 1500); }], [0.72, (d) => N(0.16, 1500, 4, 0.18, 'bandpass', d, { f2: 2500 })], [0.795, (d) => N(0.16, 1600, 4, 0.18, 'bandpass', d, { f2: 2800 })], [0.855, (d) => { clac(d, 0.24, 2100); N(0.45, 2600, 0.7, 0.22, 'highpass', d + 0.05, { att: 0.03 }); AU.chant(430, 0.7, 0.06, {}, d + 0.08); }]],
      planetaire: [[0.10, (d) => clac(d, 0.22, 1500)], [0.14, (d) => S(420, 0.6, 0.08, 'sine', 90, d)], [0.33, (d) => { S(1760, 1.0, 0.022, 'sine', 1980, d, null, { att: 0.3, rv: 0.6 }); }], [0.565, (d) => { S(92, 0.6, 0.34, 'sine', 46, d); for (const f of [660, 990, 1485]) S(f, 0.9, 0.05, 'sine', null, d, null, { rv: 0.7 }); }], [0.72, (d) => { for (let i = 0; i < 12; i++) clac(d + 0.55 * Math.pow(i / 12, 1.7), 0.10, 2300 + (i % 3) * 300); air(d, 0.7, 300, 2200, 0.16); }], [0.90, (d) => clac(d, 0.18, 1900)]],
    });
    AU.ploc = (d, h = 1) => { const k = 1 / (1 + d * 0.14); S(260 * h, 0.10, 0.22 * k, 'sine', 700 * h, 0, null, { rv: 0.3 }); N(0.06, 900, 1.6, 0.2 * k, 'bandpass', 0); };
    AU.splash = (d) => { const k = 1 / (1 + d * 0.1); N(0.35, 900, 0.8, 0.5 * k, 'bandpass', 0, { f2: 260 }); S(180, 0.22, 0.26 * k, 'sine', 60); N(1.4, 5200, 0.8, 0.12 * k, 'highpass', 0.08, { att: 0.05 }); };
    AU.lame = (d, chair) => { const k = 1 / (1 + d * 0.12); S(2100 + R() * 300, 0.3, 0.09 * k, 'triangle', 1900, 0, null, { rv: 0.4 }); S(3340, 0.22, 0.05 * k, 'sine', null, 0, null, { rv: 0.4 }); N(0.05, chair ? 700 : 3600, 2, 0.3 * k, 'bandpass'); };
    AU.brise = (d) => { const k = 1 / (1 + d * 0.1); N(0.12, 2600, 0.8, 0.5 * k, 'bandpass'); glace(0, 0.45 * k); glace(0.09, 0.3 * k); S(110, 0.16, 0.25 * k, 'sine', 50); };
    AU.trouNoir = (d) => { const k = 1 / (1 + d * 0.07); S(52, 2.5, 0.5 * k, 'sine', 84, 0, null, { att: 0.35 }); S(78, 2.5, 0.16 * k, 'sawtooth', 128, 0, null, { att: 0.5 }); N(2.5, 240, 1.2, 0.5 * k, 'bandpass', 0, { f2: 900, att: 0.6, brown: true }); };
    AU.implose = (d) => { const k = 1 / (1 + d * 0.06); S(900, 0.16, 0.3 * k, 'sine', 40); N(0.18, 3000, 0.6, 0.4 * k, 'bandpass', 0, { f2: 200 }); S(60, 0.9, 0.7 * k, 'sine', 24, 0.13, null, { rv: 0.4 }); N(0.9, 500, 0.5, 0.7 * k, 'lowpass', 0.13, { f2: 90, rv: 0.5 }); };
  }
  M.sons = (AU, GUN) => { sons0(AU, GUN); sonsCurieux(AU, GUN); }; if (DJ.AU) sonsCurieux(DJ.AU, DJ.AU.GUN);

  /* ------------------------------------------------------------ matières des effets */
  let sc = null, X = null, B = null; const o3 = new T.Object3D(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), cT = new T.Color(), Z = new T.Vector3(0, 0, 1), HAUT = new T.Vector3(0, 1, 0);
  const BRUIT = 'float h_(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}';
  const uT = { value: 0 };
  function inst(geo, mat, n, ordre) { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.renderOrder = ordre; m.setColorAt(0, new T.Color(1, 1, 1)); m.userData.max = n; mat.userData.partage = true; geo.userData.partage = true; return m; }
  const sh = (v, f, o = {}) => new T.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, uniforms: { uT }, vertexShader: v, fragmentShader: f }, o));
  const PLAN = 'varying vec2 vU;varying vec3 vC;void main(){vU=uv*2.-1.;vC=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}';
  const FACE = 'varying vec2 vU;varying vec3 vC;void main(){vU=uv*2.-1.;vC=instanceColor;float s=length(instanceMatrix[0].xyz);vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}';
  function texNotes() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 5; const tete = (a, b) => { x.save(); x.translate(a, b); x.rotate(-0.4); x.beginPath(); x.ellipse(0, 0, 9.5, 7, 0, 0, 7); x.fill(); x.restore(); }; tete(22, 50); x.beginPath(); x.moveTo(30, 48); x.lineTo(30, 10); x.quadraticCurveTo(33, 24, 48, 30); x.stroke(); tete(80, 50); tete(110, 45); x.beginPath(); x.moveTo(88, 48); x.lineTo(88, 14); x.lineTo(118, 9); x.lineTo(118, 43); x.stroke(); x.lineWidth = 8; x.beginPath(); x.moveTo(88, 17); x.lineTo(118, 12); x.stroke(); return new T.CanvasTexture(c); }
  function texCadran() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); x.strokeStyle = x.fillStyle = '#fff'; for (const [r, l] of [[120, 5], [96, 2], [58, 2]]) { x.lineWidth = l; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } const RO = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; x.font = 'bold 19px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { x.save(); x.rotate((i * PI) / 6); x.fillText(RO[i], 0, -108); x.restore(); } for (let i = 0; i < 60; i++) { x.save(); x.rotate((i * PI) / 30); x.fillRect(-1, -94, 2, i % 5 ? 6 : 13); x.restore(); } return new T.CanvasTexture(c); }
  function monte() {
    const pl = new T.PlaneGeometry(2, 2), sph = new T.IcosahedronGeometry(1, 3), cr = new T.CylinderGeometry(0.62, 0.8, 1, 5, 1).translate(0, 0.5, 0), po = new T.ConeGeometry(0.62, 0.7, 5, 1).translate(0, 1.35, 0); B = {};
    const cg = new T.BufferGeometry(); { const P = [], N = []; for (const g of [cr, po]) { const q = g.toNonIndexed(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } cg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); cg.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); }
    // bulle d'acide : peau qui tremble, reflet, liseré
    B.bulle = inst(sph, sh('uniform float uT;varying vec3 vN,vV,vP;varying vec3 vC;void main(){vC=instanceColor;vec3 p=position;float w=.07*sin(p.x*4.+uT*11.+vC.r*9.)+.06*sin(p.y*5.-uT*13.)+.05*sin(p.z*4.5+uT*9.);p*=1.+w;vP=p;vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=-q.xyz;gl_Position=projectionMatrix*q;}', BRUIT + 'uniform float uT;varying vec3 vN,vV,vP;varying vec3 vC;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-max(dot(n,v),0.),1.7),s=pow(max(dot(reflect(-v,n),normalize(vec3(.4,.85,.3))),0.),38.);float b=smoothstep(.62,.78,n_(vP.xy*5.+uT*.8)*.6+n_(vP.yz*7.-uT)*.5);vec3 c=mix(vec3(.10,.42,.01),vec3(.85,1.9,.12),f)+b*vec3(.5,.9,.1);gl_FragColor=vec4(c*vC.g+s*2.2,min(1.,.62+f*.5+s+b*.2));}'), 24, 3);
    // onde de choc sonore : anneaux fins
    B.onde = inst(pl, sh(PLAN, BRUIT + 'uniform float uT;varying vec2 vU;varying vec3 vC;void main(){float r=length(vU);if(r>1.)discard;float a=atan(vU.y,vU.x),w=.012*sin(a*18.+uT*40.);float e=exp(-pow((r-.9+w)*22.,2.))+.45*exp(-pow((r-.76-w)*30.,2.))+.10*smoothstep(.2,.9,r);gl_FragColor=vec4(vC*e,1.);}', { blending: T.AdditiveBlending, side: T.DoubleSide }), 48, 5);
    B.note = inst(new T.PlaneGeometry(1, 1), sh('varying vec2 vU;varying vec3 vC;void main(){vC=instanceColor;vU=vec2((uv.x+step(.5,fract(vC.b*7.)))*.5,uv.y);float s=length(instanceMatrix[0].xyz);vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}', 'uniform sampler2D tN;varying vec2 vU;varying vec3 vC;void main(){float a=texture2D(tN,vU).a;if(a<.02)discard;gl_FragColor=vec4(mix(vec3(2.6,1.5,.35),vec3(2.4,.5,.9),fract(vC.b*3.)),a*vC.r);}', { uniforms: { uT, tN: { value: texNotes() } } }), 60, 6);
    // cristaux de glace à facettes
    B.glace = inst(cg, sh('varying vec3 vN,vV,vC;varying float vH;void main(){vC=instanceColor;vH=position.y;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=-q.xyz;gl_Position=projectionMatrix*q;}', 'varying vec3 vN,vV,vC;varying float vH;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-abs(dot(n,v)),1.6),d=.5+.5*dot(n,normalize(vec3(.3,.8,.4))),s=pow(max(dot(reflect(-v,n),normalize(vec3(.4,.8,.4))),0.),16.);vec3 c=mix(vec3(.05,.24,.52),vec3(.42,.86,1.15),d*.7+f*.5)+s*1.3+vH*.05;c=mix(c,c*vec3(1.6,.18,.16),step(.5,vC.g));gl_FragColor=vec4(c,min(1.,.72+f*.4+s)*vC.r);}', { depthWrite: true }), 420, 2);
    B.cadran = inst(pl, new T.MeshBasicMaterial({ map: texCadran(), color: new T.Color(2.4, 1.6, 0.5), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), 40, 3);
    // trou noir : disque d'ombre, anneau de photons, matière en spirale
    B.trou = inst(pl, sh(FACE, BRUIT + 'uniform float uT;varying vec2 vU;varying vec3 vC;void main(){vec2 p=vU;p.y+=p.x*.18;float r=length(vU);if(r>1.)discard;vec2 q=vec2(p.x,p.y*2.7);float R=length(q),a=atan(q.y,q.x);float sp=n_(vec2(a*3.+9.*R-uT*7.,R*9.))*.6+n_(vec2(a*7.-uT*11.+14.*R,R*21.))*.5;float d=smoothstep(.34,.46,R)*smoothstep(1.02,.55,R)*(.35+1.6*sp*sp);float rim=exp(-pow((r-.335)*26.,2.))*1.6+exp(-pow((r-.40)*14.,2.))*.35;float ar=exp(-pow((r-.47)*16.,2.))*(.5+.5*n_(vec2(a*4.-uT*5.,3.)));vec3 c=mix(vec3(.30,.07,.52),vec3(1.0,.42,.14),smoothstep(.9,.4,R))*d+vec3(.75,.42,1.1)*rim+vec3(.30,.13,.52)*ar*.6;float devant=step(vU.y,0.);float o=smoothstep(.345,.315,r);c*=1.-o*(1.-devant*smoothstep(.36,.5,R));float al=max(o,smoothstep(1.,.5,r)*.38);c*=vC.r;gl_FragColor=vec4(c*smoothstep(1.,.8,r),min(1.,al*1.5)*vC.r);}', { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), 8, 7);
    // flaque d'acide
    B.mare = inst(pl, sh(PLAN, BRUIT + 'uniform float uT;varying vec2 vU;varying vec3 vC;void main(){float r=length(vU),a=atan(vU.y,vU.x);float e=r+.22*(n_(vec2(a*2.+vC.b*40.,2.))-.5)+.12*(n_(vU*5.+vC.b*20.)-.5);float al=smoothstep(.86,.78,e);if(al<.01)discard;float b=0.;for(int i=0;i<3;i++){float k=float(i);vec2 g=vU*(4.+k*2.)+vC.b*30.+k*7.;vec2 c=floor(g);float h=h_(c),t=fract(uT*(.5+h)+h*9.);float d=length(fract(g)-.5);b+=smoothstep(.05,.0,abs(d-t*.38))*(1.-t)*step(.45,h);}float br=smoothstep(.62,.84,e);vec3 c=mix(vec3(.018,.075,.002),vec3(.12,.36,.012),br*.8+n_(vU*3.+uT*.4)*.3)+b*vec3(.22,.5,.06);gl_FragColor=vec4(c,al*vC.r*.86);}', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 12, 1);
    B.disque = null;
  }
  const depart = {}; // compteurs d'instances de l'image en cours
  function pose(n, p, s, r, g = 1, b = 1, q) { const m = B[n]; if (!m) return; const i = depart[n]; if (i >= m.userData.max) return; o3.position.copy(p); if (q) o3.quaternion.copy(q); else o3.quaternion.identity(); if (s.isVector3) o3.scale.copy(s); else o3.scale.setScalar(s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.setColorAt(i, cT.setRGB(r, g, b)); depart[n] = i + 1; }

  /* ------------------------------------------------------------ listes vivantes */
  const pj = [], ondes = [], notes = [], cris = [], mares = [], trous = [], eclats = [], figes = [];
  const pA = () => DJ.GFX.fx && DJ.GFX.fx.add, pL = () => DJ.GFX.fx && DJ.GFX.fx.alpha, dJ = (x, z) => { const P = X.P(); return Math.hypot(P.x - x, P.z - z); };
  const lie0 = M.lie, att0 = M.attache, vide0 = M.vide, proj0 = M.projectile, maj0 = M.maj, etats0 = M.etats;
  M.lie = (x) => { X = x; lie0(x); };
  M.vide = () => { vide0(); for (const L of [pj, ondes, notes, cris, mares, trous, eclats, figes]) L.length = 0; if (B) for (const k in B) if (B[k]) B[k].count = 0; };
  M.attache = (scene) => { att0(scene); sc = scene; if (!B) monte(); if (B.disque && !DJ.MD.piece('gramophone', 'disque0')) { B.disque = null; } for (const k in B) if (B[k]) sc.add(B[k]); };
  const note = (p, v, s, vie = 0.9) => { if (notes.length < 60) notes.push({ p: p.clone(), v: v.clone(), s, t: 0, d: vie, g: R(), a: R() * 6 }); };
  const goutte = (x, y, z, n, v, s = 0.09) => { const F = pL(), G = pA(); if (F) for (let i = 0; i < n; i++) { const a = R() * 6.28, q = v * (0.4 + R() * 0.7); F.emit(x, y, z, Math.cos(a) * q, R() * v * 0.9, Math.sin(a) * q, 0.45 + R() * 0.4, s, s * 0.4, 0.34, 0.75, 0.05, 0.95, 0.8, 11); if (G && i % 3 === 0) G.emit(x, y, z, Math.cos(a) * q, R() * v, Math.sin(a) * q, 0.3 + R() * 0.3, 0.05, 0.01, 0.7, 1.8, 0.2, 1, 1, 9); } };
  const sable = (x, y, z, n, v, dx = 0, dy = 0, dz = 0, vie = 0.5) => { const G = pA(), F = pL(); for (let i = 0; i < n; i++) { if (G && i % 2) G.emit(x, y, z, dx + rs() * v, dy + rs() * v, dz + rs() * v, vie * (0.5 + R() * 0.6), 0.05, 0.02, 1.5, 0.85, 0.16, 1, 1.6, 3); else if (F) F.emit(x, y, z, dx + rs() * v, dy + rs() * v, dz + rs() * v, vie * (0.5 + R() * 0.7), 0.04, 0.10, 0.80, 0.58, 0.24, 0.55, 2.2, 2.4); } };
  const cristal = (p, d, L, r, vie, o = {}) => { if (cris.length < 380) cris.push(Object.assign({ p: p.clone(), q: new T.Quaternion().setFromUnitVectors(HAUT, v3.copy(d).normalize()), L, r, t: -(o.del || 0), d: vie }, o)); };
  const glaces = (p, n, v, k = 1, rouge) => { for (let i = 0; i < n; i++) if (eclats.length < 170) eclats.push({ p: p.clone().add(v2.set(rs() * 0.3, rs() * 0.3, rs() * 0.3)), v: new T.Vector3(rs() * v, R() * v * 0.7 + 0.6, rs() * v), q: new T.Quaternion().setFromAxisAngle(v3.set(rs(), rs(), rs()).normalize(), R() * 6), w: new T.Vector3(rs(), rs(), rs()).normalize(), vw: rs() * 22, s: (0.03 + R() * 0.06) * k, t: 0, d: 1.6 + R() * 1.4, g: rouge && R() < 0.4 ? 1 : 0 }); };

  // l'onde de la Diva : anneaux qui s'élargissent en avançant, notes emportées
  M.onde = function (a, dir) {
    for (let i = 0; i < 5; i++) ondes.push({ p: a.clone(), d: dir.clone(), t: -i * 0.045, k: 1 - i * 0.13 }); const F = pL(); v1.crossVectors(dir, HAUT).normalize();
    for (let i = 0; i < 9; i++) note(v2.copy(a).addScaledVector(dir, 0.4 + R()), v3.copy(dir).multiplyScalar(6 + R() * 7).addScaledVector(v1, rs() * 6).add(o3.position.set(0, R() * 2.6, 0)), 0.16 + R() * 0.14, 0.7 + R() * 0.5);
    if (F) for (let i = 0; i < 14; i++) { const s = 4 + R() * 9; F.emit(a.x + dir.x, a.y + dir.y, a.z + dir.z, dir.x * s + rs() * 3, dir.y * s + rs() * 2, dir.z * s + rs() * 3, 0.35 + R() * 0.3, 0.14, 0.7, 0.34, 0.29, 0.25, 0.12, 2.6, 0); }
  };
  // trajectoire visible des tirs directs ; renvoie vrai si l'arme a son propre dessin
  M.trait = function (w, k, a, b) {
    if (w === 'sablier') { v1.subVectors(b, a); const l = v1.length(); v1.normalize(); const G = pA(), F = pL(), n = Math.min(22, 8 + Math.floor(l * 1.4)); for (let i = 0; i < n; i++) { const t = R() * Math.min(l, 14), s = 6 + R() * 16; if (i % 3 && G) G.emit(a.x + v1.x * t, a.y + v1.y * t, a.z + v1.z * t, v1.x * s + rs() * 0.7, v1.y * s + rs() * 0.7, v1.z * s + rs() * 0.7, 0.18 + R() * 0.24, 0.055, 0.02, 1.5, 0.85, 0.16, 1, 1.5, 2.5); else if (F) F.emit(a.x + v1.x * t, a.y + v1.y * t, a.z + v1.z * t, v1.x * 3 + rs(), v1.y * 3 + rs() * 0.6, v1.z * 3 + rs(), 0.4 + R() * 0.4, 0.06, 0.24, 0.62, 0.42, 0.14, 0.34, 2.4, 0.5); } DJ.GFX.tracer(a, b, 0xffc850, 0.9); return true; }
    if (w === 'narval') {
      v1.subVectors(b, a); const l = v1.length(); v1.normalize(); DJ.GFX.tracer(a, b, 0x9fe4ff, 3.2); DJ.GFX.tracer(a, b, 0x60b8ff, 1.4); const n = Math.min(64, Math.floor(l * 2.6)), u = v2.crossVectors(v1, HAUT).normalize().clone(), h = new T.Vector3().crossVectors(u, v1), G = pA(), F = pL();
      for (let i = 0; i < n; i++) { const t = 0.7 + ((l - 0.8) * i) / n, g = i * 0.9, r = 0.035 + 0.02 * Math.sin(i), p = new T.Vector3().copy(a).addScaledVector(v1, t).addScaledVector(u, Math.cos(g) * r).addScaledVector(h, Math.sin(g) * r), d = new T.Vector3().addScaledVector(u, Math.cos(g)).addScaledVector(h, Math.sin(g)).addScaledVector(v1, 0.5 * rs()); cristal(p, d, 0.05 + R() * 0.09, 0.012 + R() * 0.012, 0.9 + R() * 0.7, { del: t * 0.004, tombe: 1 }); if (F && i % 2) F.emit(p.x, p.y, p.z, rs() * 0.5, 0.15 + R() * 0.2, rs() * 0.5, 0.8 + R() * 0.6, 0.05, 0.30, 0.24, 0.32, 0.40, 0.16, 1.5, -0.05); if (G && i % 3 === 0) G.emit(p.x, p.y, p.z, rs(), rs(), rs(), 0.5 + R() * 0.5, 0.03, 0.01, 0.8, 1.6, 2.4, 1, 2, 2); }
      return true;
    }
    return false;
  };
  // point d'impact dans le décor
  M.impact = function (w, p, n) {
    if (w === 'sablier') { sable(p.x, p.y, p.z, 7, 2.6, n.x * 1.6, n.y * 1.6 + 0.6, n.z * 1.6, 0.6); return true; }
    if (w === 'narval') { for (let i = 0; i < 13; i++) cristal(v2.set(p.x + rs() * 0.16, p.y + rs() * 0.16, p.z + rs() * 0.16).clone(), v1.set(n.x + rs() * 1.5, n.y + rs() * 1.5, n.z + rs() * 1.5), 0.10 + R() * 0.24, 0.02 + R() * 0.026, 5 + R() * 2); glaces(v2.set(p.x + n.x * 0.1, p.y + n.y * 0.1, p.z + n.z * 0.1), 9, 4, 0.7); DJ.AU.brise(dJ(p.x, p.z) + 2); return true; }
    return false;
  };
  const OS = ['head', 'spine_03', 'spine_02', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'], vo = new T.Vector3();
  function givre(e, n, vie, L, o) { const u = e.model.userData; if (!u.os || !u.os.pelvis) return; e.model.updateMatrixWorld(true); const pv = u.os.pelvis.getWorldPosition(new T.Vector3()); for (let i = 0; i < n; i++) { const b = u.os[OS[i % OS.length]]; if (!b) continue; b.getWorldPosition(vo); const a = R() * 6.28; v1.set(vo.x - pv.x, 0, vo.z - pv.z).multiplyScalar(1.5).add(v3.set(Math.cos(a), 0.25 + R() * 0.9, Math.sin(a))); vo.x += Math.cos(a) * 0.07 * e.s; vo.z += Math.sin(a) * 0.07 * e.s; vo.y += rs() * 0.16; cristal(vo, v1, L * (0.55 + R() * 0.9), L * (0.14 + R() * 0.12), vie, o); } }
  // ennemi tué par la glace : il reste figé, puis vole en éclats
  M.fige = function (e) { const u = e.model.userData; if (!u.ecl || !u.os) return false; u.statue = true; u.gelV = 1; u.hurtT = 0; const y0 = e.y > 0.01 && !e.K.fly ? e.y : 0; givre(e, 48, 0.78, 0.24, { sec: 1 }); figes.push({ e, t: 0.78, y: y0 }); return true; };
  function brise(f) {
    const e = f.e, p = new T.Vector3(); e.model.visible = false; for (const h of [0.3, 0.8, 1.2, 1.6]) glaces(p.set(e.x, f.y + h * e.s, e.z), 14, 6, 1.5, DJ.GORE && DJ.GORE.niveau); const F = pL(); if (F) for (let i = 0; i < 16; i++) F.emit(e.x + rs() * 0.5, f.y + R() * 1.7, e.z + rs() * 0.5, rs() * 2, R(), rs() * 2, 0.8 + R() * 0.6, 0.2, 0.8, 0.20, 0.26, 0.31, 0.16, 2, 0); DJ.AU.brise(dJ(e.x, e.z)); if (dJ(e.x, e.z) < 6) DJ.GFX.shake(0.25);
  }

  /* ------------------------------------------------------------ projectiles : l'hôte décide, tout le monde voit */
  M.projectile = function (m) {
    if (m.g !== 'bulle' && m.g !== 'disque' && m.g !== 'trou') return proj0(m);
    pj.push({ id: m.id, g: m.g, p: new T.Vector3(...m.p), v: new T.Vector3(...m.v), t: 0, n: 0, h: 0, by: m.by, d: m.d, vu: new Map(), sq: 0, rot: R() * 6, prec: new T.Vector3(...m.p) });
    if (m.g === 'disque') for (let i = 0; i < 3; i++) note(v1.set(...m.p), v2.set(...m.v).multiplyScalar(0.2 + R() * 0.15).add(v3.set(rs() * 2, 0.8 + R(), rs() * 2)), 0.1 + R() * 0.08, 0.7);
  };
  const r2 = (v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];
  M.evt = function (m) { // évènements de l'hôte
    const k = pj.findIndex((q) => q.id === m.id), q = k >= 0 ? pj[k] : null;
    if (m.a === 'dq') { // rebond ou touche d'un disque
      if (q && !X.hote()) { q.p.set(...m.p); q.v.set(...m.v); q.n = m.n; } if (m.by === X.moi() && m.h) X.marque(); const d = dJ(m.p[0], m.p[2]); DJ.AU.lame(d, m.h); v1.set(...m.p); if (m.h && !m.m) DJ.GORE.touche(v1, v2.set(...m.v).normalize(), 0.9, m.h === 2); else { const G = pA(); if (G) for (let i = 0; i < 10; i++) G.emit(m.p[0], m.p[1], m.p[2], rs() * 7, rs() * 5 + 1, rs() * 7, 0.15 + R() * 0.25, 0.05, 0.01, 3, 2, 0.7, 1, 1, 8); }
      if (m.f) { if (k >= 0) pj.splice(k, 1); const F = pL(); if (F) for (let i = 0; i < 16; i++) F.emit(m.p[0], m.p[1], m.p[2], rs() * 7, R() * 4, rs() * 7, 0.6 + R() * 0.4, 0.06, 0.04, 0.02, 0.02, 0.025, 1, 0.6, 10); }
    } else if (m.a === 'bulle') {
      if (k >= 0) pj.splice(k, 1); if (m.by === X.moi() && m.h) X.marque(); goutte(m.x, m.h2, m.z, 26, 4.4, 0.10); if (m.s) mares.push({ x: m.x, y: m.y, z: m.z, t: 0, d: 4.2, r: 1.75, s: 0, by: m.by, tk: 0, st: 'acide', g: R() }); DJ.GFX.flash(v1.set(m.x, m.h2, m.z), 0x90ff20, 14, 6, 0.25); DJ.AU.splash(dJ(m.x, m.z));
    } else if (m.a === 'trou') { if (k >= 0) pj.splice(k, 1); trous.push({ id: m.id, p: new T.Vector3(m.x, m.y, m.z), t: 0, d: 2.5, by: m.by, dm: m.d, tk: 0 }); DJ.AU.trouNoir(dJ(m.x, m.z)); DJ.GFX.flash(v1.set(m.x, m.y, m.z), 0xa050ff, 18, 9, 0.4); }
    else if (m.a === 'implose') {
      const j = trous.findIndex((h) => h.id === m.id); if (j >= 0) trous.splice(j, 1); if (m.by === X.moi() && m.h) X.marque(); const d = dJ(m.x, m.z), G = pA(); v1.set(m.x, m.y, m.z); DJ.AU.implose(d); DJ.GFX.shake(cl(0.9 - d / 16, 0, 0.8)); DJ.GFX.flash(v1, 0xd0a0ff, 120, 16, 0.5);
      for (const [dx, dy, dz] of [[0, 1, 0], [0.8, 0.3, 0.5], [-0.5, 0.4, 0.8]]) ondes.push({ p: v1.clone(), d: new T.Vector3(dx, dy, dz).normalize(), t: -0.10, k: 1.5, fixe: 1, c: [0.6, 0.3, 1.1], r: 4.6 }); if (G) for (let i = 0; i < 46; i++) { const a = R() * 6.28, e = Math.acos(2 * R() - 1), s = 5 + R() * 10; G.emit(m.x, m.y, m.z, Math.sin(e) * Math.cos(a) * s, Math.cos(e) * s, Math.sin(e) * Math.sin(a) * s, 0.35 + R() * 0.5, 0.08, 0.015, 2 + R(), 1.1, 3, 1, 1.6, 2); }
    }
  };
  function touche(q, r) { for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const vu = q.vu.get(e.id); if (vu && q.t - vu < 0.45) continue; for (const v of X.volumes(e)) if (Math.hypot(e.x - q.p.x, v[0] - q.p.y, e.z - q.p.z) < v[1] + r) return [e, v[2]]; } return null; }
  function prochain(q, moins) { let b = null, bd = 17; for (const e of X.ennemis()) { if (e.dead || e.friendly || e === moins) continue; const vu = q.vu.get(e.id); if (vu && q.t - vu < 0.9) continue; const V = X.volumes(e), y = e.K.veh || e.K.fly ? V[0][0] : 1.35 * e.s, d = Math.hypot(e.x - q.p.x, e.z - q.p.z); if (d < bd && d > 0.4 && X.voit(q.p.x, q.p.y, q.p.z, e.x, y, e.z)) { bd = d; b = v3.set(e.x - q.p.x, y - q.p.y, e.z - q.p.z).normalize().clone(); } } return b; }
  function simPj(dt) {
    const H = X.hote();
    for (let k = pj.length - 1; k >= 0; k--) {
      const q = pj[k]; q.t += dt; q.sq = Math.max(0, q.sq - dt * 4); q.prec.copy(q.p); if (q.t > 6) { pj.splice(k, 1); continue; } if (q.att) { if ((q.att -= dt) <= 0) pj.splice(k, 1); continue; }
      if (q.g === 'bulle') {
        let fin = null; for (let j = 0; j < 2 && !fin; j++) {
          const h = dt / 2; q.v.y -= 11 * h; const l = q.v.length() * h; v1.copy(q.v).normalize(); const w = X.rayon(q.p.x, q.p.y, q.p.z, v1.x, v1.y, v1.z, l + 0.2); if (w < l + 0.17) { const N = X.normale(); v2.set(N.x, N.y, N.z); q.p.addScaledVector(v1, Math.max(0, w - 0.17)); const r = q.v.dot(v2); q.v.addScaledVector(v2, -1.78 * r); q.v.multiplyScalar(0.9); if (v2.y > 0.5 && q.v.y < 3.2) q.v.y = 3.2; q.n++; q.sq = 1; goutte(q.p.x, q.p.y - 0.1, q.p.z, 5, 1.8, 0.06); DJ.AU.ploc(dJ(q.p.x, q.p.z), 1 + q.n * 0.14); if (q.n > 3) fin = [null]; } else q.p.addScaledVector(q.v, h);
          const c = touche(q, 0.26); if (c) fin = c;
        }
        if (q.t > 3) fin = fin || [null]; if (R() < dt * 26) goutte(q.p.x, q.p.y - 0.12, q.p.z, 1, 0.5, 0.05);
        if (fin) { if (H) eclateBulle(q, fin[0]); else q.att = 0.8; }
      } else if (q.g === 'disque') {
        q.rot += dt * 34; const l = q.v.length() * dt; v1.copy(q.v).normalize(); let c = null; if (H) { const n = Math.ceil(l / 0.35), p0 = q.p.clone(); for (let j = 1; j <= n && !c; j++) { q.p.copy(p0).addScaledVector(v1, (l * j) / n); c = touche(q, 0.14); } q.p.copy(p0); if (c) { const [e] = c; const w0 = X.rayon(p0.x, p0.y, p0.z, v1.x, v1.y, v1.z, l + 0.1), de = Math.hypot(e.x - p0.x, e.z - p0.z) - 0.4; if (de > w0) c = null; else q.p.addScaledVector(v1, Math.min(l, Math.max(0, de))); } }
        if (c) {
          const [e, zone] = c, tete = zone === 'head', metal = e.K.veh || e.K.fly || e.K.turret; q.vu.set(e.id, q.t); q.n++; const dg = q.d * Math.pow(0.86, q.h) * (tete ? 2.2 : 1) * (e.K.veh ? 0.55 : e.K.armor && !tete ? e.K.armor : 1) * (e.st !== 'combat' && !e.K.boss && !e.K.veh ? 1.4 : 1); q.h++; const vx = v1.x, vz = v1.z; const d = prochain(q, e); if (d) q.v.copy(d).multiplyScalar(24); const f = q.n > 6 ? 1 : 0; X.emit({ k: 'cur', a: 'dq', id: q.id, p: r2(q.p), v: r2(q.v), n: q.n, h: tete ? 2 : 1, m: metal ? 1 : 0, by: q.by, f }); X.blesse(e, dg, q.by, { x: q.p.x, z: q.p.z }, { dx: +vx.toFixed(2), dz: +vz.toFixed(2), tete: tete ? 1 : 0, fort: 1, pres: 0 }); X.barils(q.p.x, q.p.z, 0.9, q.by, q.d);
        } else {
          const w = X.rayon(q.p.x, q.p.y, q.p.z, v1.x, v1.y, v1.z, l + 0.12); if (w < l + 0.1) { const N = X.normale(); v2.set(N.x, N.y, N.z); q.p.addScaledVector(v1, Math.max(0, w - 0.1)); q.v.addScaledVector(v2, -2 * q.v.dot(v2)); q.v.y *= 0.5; q.n++; if (H) { const d = prochain(q, null); if (d) q.v.copy(d).multiplyScalar(24); const f = q.n > 6 || q.t > 3.2 ? 1 : 0; X.barils(q.p.x, q.p.z, 0.9, q.by, q.d); X.emit({ k: 'cur', a: 'dq', id: q.id, p: r2(q.p), v: r2(q.v), n: q.n, h: 0, by: q.by, f }); } } else q.p.addScaledVector(v1, l);
        }
        const G = pA(); if (G) { v2.copy(q.prec); for (let j = 0; j < 3; j++) { v3.copy(q.prec).lerp(q.p, j / 3); const a = q.rot * 1.3 + j * 2; G.emit(v3.x + Math.cos(a) * 0.12, v3.y, v3.z + Math.sin(a) * 0.12, 0, 0, 0, 0.20, 0.035, 0.01, 1.0, 0.55, 0.2, 0.8, 1, 0); } } if (q.t > 4.5) { if (H) X.emit({ k: 'cur', a: 'dq', id: q.id, p: r2(q.p), v: r2(q.v), n: 9, h: 0, by: q.by, f: 1 }); else pj.splice(k, 1); }
      } else { // étoile qui va s'effondrer
        const l = q.v.length() * dt; q.v.y -= 1.2 * dt; v1.copy(q.v).normalize(); const w = X.rayon(q.p.x, q.p.y, q.p.z, v1.x, v1.y, v1.z, l + 0.4); let fin = q.t > 1.15; if (w < l + 0.35) { q.p.addScaledVector(v1, Math.max(0, w - 0.35)); fin = true; } else q.p.addScaledVector(q.v, dt); if (touche(q, 0.5)) fin = true;
        const G = pA(); if (G) for (let j = 0; j < 3; j++) { const a = R() * 6.28, r = 0.4; G.emit(q.p.x + Math.cos(a) * r, q.p.y + rs() * 0.4, q.p.z + Math.sin(a) * r, -Math.cos(a) * 1.6 - Math.sin(a) * 2, rs(), -Math.sin(a) * 1.6 + Math.cos(a) * 2, 0.24, 0.05, 0.01, 2, 0.9, 2.8, 1, 1, 0); } q.lt = (q.lt || 0) - dt; if (q.lt <= 0) { q.lt = 0.1; DJ.GFX.flash(q.p, 0xa050ff, 9, 7, 0.16); }
        if (fin) { if (H) { const y = X.libre() ? Math.max(q.p.y, X.sol(q.p.x, q.p.y, q.p.z) + 1.15) : cl(q.p.y, 1.15, 2.2); q.att = 0.01; X.emit({ k: 'cur', a: 'trou', id: q.id, x: +q.p.x.toFixed(2), y: +y.toFixed(2), z: +q.p.z.toFixed(2), by: q.by, d: q.d }); } else q.att = 0.8; }
      }
    }
  }
  function eclateBulle(q, e0) {
    const x = q.p.x, h = Math.max(0.15, q.p.y), z = q.p.z, y = X.libre() ? X.sol(x, h, z) : 0; let nb = 0; const T_ = [];
    for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const ey = e.K.veh || e.K.fly ? X.volumes(e)[0][0] : 1.1, d = Math.hypot(e.x - x, (ey - h) * 0.6, e.z - z); if (d > 2.5 || (e !== e0 && !X.voit(x, h + 0.1, z, e.x, ey, e.z))) continue; nb++; T_.push([e, d]); }
    q.att = 0.01; X.emit({ k: 'cur', a: 'bulle', id: q.id, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), h2: +h.toFixed(2), s: h - y < 2 ? 1 : 0, h: nb, by: q.by }); for (const [e, d] of T_) { X.etat(e, 'acide', 2.7, q.by); X.blesse(e, q.d * (e === e0 ? 1 : 1 - d / 3.6) * (e.K.veh ? 1.2 : 1), q.by, { x, z }, { dx: +((e.x - x) || 0.01).toFixed(2), dz: +((e.z - z) || 0.01).toFixed(2), fort: 0, pres: 0 }); } X.barils(x, z, 1.7, q.by, 99);
  }
  function simTrous(dt) {
    const H = X.hote(), G = pA(), F = pL();
    for (let k = trous.length - 1; k >= 0; k--) {
      const h = trous[k]; h.t += dt; const v = ss(h.t / 0.35), p = h.p; if (h.t > h.d + 1) { trous.splice(k, 1); continue; }
      const n = Math.floor(dt * 110 * v + R()); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = 1.4 + R() * 3.2, y = p.y + rs() * 1.6, s = 2.2 + r * 0.9, tg = 2.6; if (i % 3 && G) G.emit(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r, -Math.cos(a) * s - Math.sin(a) * tg, (p.y - y) * 1.1, -Math.sin(a) * s + Math.cos(a) * tg, r / s * 0.85, 0.05, 0.02, 1.6 + R(), 0.8, 2.6, 0.9, 0, 0); else if (F) F.emit(p.x + Math.cos(a) * r, X.libre() ? y : 0.1 + R() * 0.4, p.z + Math.sin(a) * r, -Math.cos(a) * s - Math.sin(a) * tg, 1.4, -Math.sin(a) * s + Math.cos(a) * tg, r / s * 0.8, 0.10, 0.04, 0.25, 0.2, 0.3, 0.5, 0, 0); }
      h.lt = (h.lt || 0) - dt; if (h.lt <= 0) { h.lt = 0.11; DJ.GFX.flash(p, 0x9040ff, 9 + R() * 4, 8, 0.2); } const d = dJ(p.x, p.z); if (d < 9) DJ.GFX.shake(0.10 * v * (1 - d / 9)); if (!H) continue; h.tk -= dt; const tic = h.tk <= 0; if (tic) h.tk = 0.25;
      for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const dx = p.x - e.x, dz = p.z - e.z, r = Math.hypot(dx, dz) || 0.01; if (r > 6.6 || !X.voit(p.x, p.y, p.z, e.x, e.K.fly || e.K.veh ? e.y || 1.2 : 1.2, e.z)) continue; if (!e.K.veh && !e.K.turret) { const f = (e.K.boss ? 0.8 : 5.4) * v * Math.min(1, r / 0.7) * (0.55 + 0.45 * (1 - r / 6.6)), tg = r > 0.8 ? 0.35 : 0.1; e.rx = (dx / r) * f - (dz / r) * f * tg; e.rz = (dz / r) * f + (dx / r) * f * tg; e.cool = Math.max(e.cool || 0, 0.3); if (!e.K.boss) e.happe = 0.3; } if (tic && r < 2.6) X.blesse(e, h.dm * 0.06, h.by, { x: p.x, z: p.z }, { dx: dx / r, dz: dz / r, fort: 0, pres: 0 }); }
      if (h.t >= h.d && !h.fin) { h.fin = 1; let nb = 0; const L = []; for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const r = Math.hypot(e.x - p.x, e.z - p.z); if (r < 3.7) { nb++; L.push([e, r]); } } X.emit({ k: 'cur', a: 'implose', id: h.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), by: h.by, h: nb }); for (const [e, r] of L) X.blesse(e, h.dm * (1 - r / 6.2), h.by, { x: p.x, z: p.z }, { dx: +((e.x - p.x) || 0.01).toFixed(2), dz: +((e.z - p.z) || 0.01).toFixed(2), boum: 1, pres: r < 1.6 ? 1 : 0, fort: 1 }); X.barils(p.x, p.z, 3.4, h.by, 99); X.bruit(p.x, p.z, 26, h.by); }
    }
  }
  function dessine(dt) {
    for (const k in B) depart[k] = 0; const c = performance.now() / 1000;
    if (!B.disque && DJ.MD.piece) { const o = DJ.MD.piece('gramophone', 'disque0'); if (o && pj.some((q) => q.g === 'disque')) { const g = o.geometry.clone(); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2); B.disque = inst(g, DJ.MD.matiere(o.material), 12, 0); sc.add(B.disque); } } if (depart.disque == null) depart.disque = 0;
    for (const q of pj) { if (q.att) continue; if (q.g === 'bulle') { const s = 0.2 * Math.min(1, 0.4 + q.t * 6); pose('bulle', q.p, v1.set(s * (1 + q.sq * 0.35), s * (1 - q.sq * 0.4), s * (1 + q.sq * 0.35)), (q.id % 7) / 7, 1, 0); } else if (q.g === 'disque') { o3.rotation.set(0.12 * Math.sin(q.rot * 0.3), q.rot, 0.12 * Math.cos(q.rot * 0.3)); const qt = o3.quaternion.clone(); if (B.disque) pose('disque', q.p, 2.5, 1, 1, 1, qt); } else pose('trou', q.p, 0.55 + 0.05 * Math.sin(c * 20), 1); }
    for (const h of trous) { const a = ss(h.t / 0.35), f = h.t > h.d - 0.16 ? Math.max(0.03, 1 - (h.t - h.d + 0.16) / 0.16) : 1; pose('trou', h.p, (1.65 + 0.08 * Math.sin(c * 17)) * a * f, 1); }
    for (let k = ondes.length - 1; k >= 0; k--) { const o = ondes[k]; o.t += dt; if (o.t < 0) continue; const D = o.fixe ? 0.45 : 0.55; if (o.t > D) { ondes.splice(k, 1); continue; } const f = o.t / D, e = 1 - Math.pow(1 - f, 2.2); v1.copy(o.p); if (!o.fixe) v1.addScaledVector(o.d, 0.3 + e * 10); const s = o.fixe ? 0.2 + e * o.r : 0.10 + e * 3.7, i = o.k * (1 - f) * (1 - f) * (o.fixe ? 1.6 : 1.5), C = o.c || [0.85, 0.42, 0.12]; o3.quaternion.setFromUnitVectors(Z, o.d); const qt = o3.quaternion.clone(); pose('onde', v1, s, C[0] * i, C[1] * i, C[2] * i, qt); }
    for (let k = notes.length - 1; k >= 0; k--) { const n = notes[k]; n.t += dt; if (n.t > n.d) { notes.splice(k, 1); continue; } n.v.multiplyScalar(1 - Math.min(0.9, dt * 2.4)); n.v.y += dt * 1.1; n.p.addScaledVector(n.v, dt); v1.copy(n.p); v1.y += Math.sin(n.t * 9 + n.a) * 0.03; const f = n.t / n.d; pose('note', v1, n.s * Math.min(1, n.t * 12), (1 - f) * (1 - f * 0.3), 1, n.g); }
    for (let k = cris.length - 1; k >= 0; k--) { const g = cris[k]; g.t += dt; if (g.t < 0) continue; if (g.t > g.d) { cris.splice(k, 1); continue; } const a = Math.min(1, g.t * 14), f = g.sec ? 1 : cl((g.d - g.t) / 0.45, 0, 1); if (g.tombe && g.t > g.d - 0.45) g.p.y -= dt * (g.t - g.d + 0.45) * 3; pose('glace', g.p, v1.set(g.r * (0.4 + 0.6 * a) * f, g.L * 0.6 * a * f, g.r * (0.4 + 0.6 * a) * f), 1, 0, 0, g.q); }
    for (let k = eclats.length - 1; k >= 0; k--) { const g = eclats[k]; g.t += dt; if (g.t > g.d) { eclats.splice(k, 1); continue; } g.v.y -= 11 * dt; g.p.addScaledVector(g.v, dt); const y0 = X.libre() ? (g.y0 = g.y0 == null || R() < 0.05 ? X.sol(g.p.x, g.p.y + 0.3, g.p.z) : g.y0) : 0; if (g.p.y < y0 + 0.02) { g.p.y = y0 + 0.02; g.v.y *= -0.35; g.v.x *= 0.6; g.v.z *= 0.6; g.vw *= 0.5; } o3.quaternion.setFromAxisAngle(g.w, g.vw * dt); g.q.premultiply(o3.quaternion); const f = cl((g.d - g.t) / 0.5, 0, 1); pose('glace', g.p, v1.set(g.s * 0.5 * f, g.s * f, g.s * 0.35 * f), 1, g.g, 0, g.q); }
    o3.quaternion.setFromUnitVectors(Z, HAUT); const plat = o3.quaternion.clone();
    for (let k = mares.length - 1; k >= 0; k--) { const f = mares[k]; f.t += dt; if (f.t > f.d) { mares.splice(k, 1); continue; } const v = cl((f.d - f.t) / 1.2, 0, 1), s = f.r * 1.2 * (0.35 + 0.65 * ss(f.t / 0.25)); pose('mare', v1.set(f.x, f.y + 0.025, f.z), s, v, 1, f.g, plat); if (R() < dt * 9 * v) goutte(f.x + rs() * f.r * 1.3, f.y + 0.05, f.z + rs() * f.r * 1.3, 1, 0.9, 0.05); const F = pL(); if (F && R() < dt * 8 * v) F.emit(f.x + rs() * f.r, f.y + 0.1, f.z + rs() * f.r, 0, 0.5, 0, 1.1, 0.15, 0.55, 0.5, 0.75, 0.2, 0.16, 1, -0.2); f.lt = (f.lt || 0) - dt; if (f.lt <= 0 && v > 0.3) { f.lt = 0.25; DJ.GFX.flash(v1.set(f.x, f.y + 0.4, f.z), 0x80ff20, 4 * v, 4, 0.32); } f.tk -= dt; if (f.tk <= 0 && X.hote()) { f.tk = 0.3; X.brule(f); } }
    for (const e of X.ennemis()) { if (e.dead) continue; if (e.lentV > 0) { const a = Math.min(1, e.lentV * 3); v1.set(e.x, (e.y > 0.01 && !e.K.fly ? e.y : 0) + 0.05, e.z); o3.quaternion.setFromAxisAngle(HAUT, -c * 0.7).multiply(plat); pose('cadran', v1, 0.75 * e.s, a, a, a, o3.quaternion.clone()); v1.y += 1.05 * e.s; o3.quaternion.setFromAxisAngle(HAUT, c * 1.1).multiply(plat); pose('cadran', v1, 0.52 * e.s, a * 0.6, a * 0.6, a * 0.6, o3.quaternion.clone()); } }
    for (let k = figes.length - 1; k >= 0; k--) { const f = figes[k]; f.t -= dt; if (f.t <= 0) { brise(f); figes.splice(k, 1); } }
    for (const k in B) { const m = B[k]; if (!m) continue; m.count = depart[k]; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  }
  M.maj = function (dt, camera) { maj0(dt, camera); if (!sc || !B || !X) return; uT.value = (uT.value + dt) % 600; simPj(dt); simTrous(dt); dessine(dt); };
  // états visibles des ennemis : acide, gel, temps ralenti, assourdi
  M.poseEtat = function (e, m) { if (m.s === 'acide') e.acT = m.d + 0.2; else if (m.s === 'gel') { e.gelT = m.d; if (e.model.userData.ecl) givre(e, 18, m.d, 0.15); } else if (m.s === 'lent') e.lentV = m.d; else if (m.s === 'son') { e.sonV = m.d; for (let i = 0; i < 3; i++) note(v1.set(e.x, 1.9 * e.s, e.z), v2.set(rs() * 2, 1, rs() * 2), 0.14, 0.9); } else return false; return true; };
  M.etats = function (e, dt) {
    etats0(e, dt); const u = e.model.userData;
    if (e.acT > 0) { e.acT -= dt; if (R() < dt * 22) goutte(e.x + rs() * 0.5, 0.4 + R() * 1.1, e.z + rs() * 0.5, 1, 0.8, 0.06); const F = pL(); if (F && R() < dt * 9) F.emit(e.x + rs() * 0.4, 0.8 + R() * 0.8, e.z + rs() * 0.4, 0, 0.7, 0, 0.9, 0.12, 0.45, 0.5, 0.8, 0.2, 0.25, 1, -0.3); }
    if (e.lentV > 0) { e.lentV -= dt; if (R() < dt * 26) { const a = R() * 6.28; sable(e.x + Math.cos(a) * 0.45, 0.2 + R() * 1.5, e.z + Math.sin(a) * 0.45, 1, 0.4, -Math.sin(a) * 1.3, 0.2, Math.cos(a) * 1.3, 0.8); } }
    if (e.gelT > 0) e.gelT -= dt; if (e.sonV > 0) e.sonV -= dt; u.acV = e.acT > 0 ? 1 : 0; u.lentV = e.lentV > 0 ? 1 : 0; if (!u.statue) u.gelV = e.gelT > 0 ? 1 : 0;
  };
  M.actif = (e) => e.acT > 0 || e.lentV > 0 || e.gelT > 0 || e.sonV > 0 || e.model.userData.acV || e.model.userData.lentV || (e.model.userData.gelV && !e.model.userData.statue);
})();
