/* DOUBLE JEU — la Fête foraine : bandit manchot, flipper, chambre noire, paon.
   Modèles et animations : blender/foraine.py et blender/fpforain.py. S'ajoute à inventions.js. */
(() => {
  'use strict';
  const DJ = (window.DJ = window.DJ || {}), T = window.THREE, M = DJ.MAU, R = Math.random, PI = Math.PI;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (x) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, rs = () => R() - 0.5;

  M.FORAINS = ['bandit', 'flipper', 'chambre', 'paon'];
  M.ORDRE.push(...M.FORAINS);
  const groupe0 = M.groupe; M.groupe = (w) => (M.FORAINS.includes(w) ? 'Fête foraine' : groupe0(w));
  Object.assign(M.WEAP, {
    bandit: { name: 'Le Bandit manchot', dmg: 14, rpm: 112, mag: 7, res: 42, spread: 0.062, reload: 2.9, noise: 24, pellets: 7, kick: 0.036, price: 16000, chute: 24, coup: true, col: 0xffc850, fl: 26 },
    paon: { name: 'Le Paon', dmg: 46, rpm: 165, mag: 7, res: 42, spread: 0, reload: 3.1, noise: 12, pellets: 1, kick: 0.014, price: 16500, proj: 'plume', col: 0x40ffd0, fl: 7 },
    flipper: { name: 'Le Flipper', dmg: 44, rpm: 100, mag: 6, res: 36, spread: 0, reload: 3.1, noise: 18, pellets: 1, kick: 0.026, price: 18000, proj: 'bille', col: 0xff60c0, fl: 9 },
    chambre: { name: 'La Chambre noire', dmg: 92, rpm: 50, mag: 4, res: 24, spread: 0, reload: 3.2, noise: 10, pellets: 1, kick: 0.016, price: 18500, onde: true, portee: 15, angle: [0.33, 0.21], st: 'photo', recul: 0, col: 0xf4f8ff, fl: 120 },
  });
  Object.assign(M.VISE, { bandit: [56, 0.34], flipper: [56, 0.34], chambre: [56, 0.34], paon: [56, 0.36] });
  Object.assign(M.GROS, { bandit: 1 });
  Object.assign(M.DESC, {
    bandit: 'On tire son bras pour recharger, et les rouleaux choisissent les munitions : pièces, cerises explosives, cloches qui assomment… ou le gros lot.',
    flipper: 'Une bille d’acier qui rebondit partout : plus elle rebondit, plus elle frappe fort. Au troisième choc, multibille !',
    chambre: 'Un éclair au magnésium qui fige tout le monde. Ceux qu’il tue finissent en photo sépia, et la photo tombe par terre.',
    paon: 'Des plumes qui cherchent leur cible et y ouvrent un œil : l’ennemi marqué se voit à travers les murs et prend plus de dégâts. Il se recharge en picorant ton cornet de pop-corn.',
  });
  Object.assign(M.VPROJ, { bille: [25, 0.3], plume: [19, 0.4] }); Object.assign(M.BPROJ, { bille: 18, plume: 9 });

  /* ------------------------------------------------------------ le tirage du bandit manchot */
  const SYM = ['sept', 'cerise', 'cloche', 'citron', 'barre', 'cerise', 'cloche', 'citron'];
  const MODES = [
    { k: 0, d: 1 },
    { k: 1, d: 0.8, boum: 58, txt: 'CERISES : balles explosives !' },
    { k: 2, d: 0.95, st: 'son', txt: 'CLOCHES : elles assomment !' },
    { k: 3, d: 2.3, perce: 3, sp: 0.6, txt: '7 7 7 — GROS LOT !' },
  ];
  const BD = { m: 0, suite: null, sec: 0, k: [0, 0, 0] }; M.tm = 0;
  function tirage() { // les rouleaux s'arrêtent sur trois symboles ; jamais plus de cinq tirages sans gros lot
    const x = R(), g = BD.sec >= 5 || x < 0.13 ? 3 : x < 0.38 ? 1 : x < 0.63 ? 2 : 0; BD.sec = g === 3 ? 0 : BD.sec + 1; let k;
    if (g === 3) k = [0, 0, 0]; else if (g === 1) k = [0, 1, 2].map(() => (R() < 0.5 ? 1 : 5)); else if (g === 2) k = [0, 1, 2].map(() => (R() < 0.5 ? 2 : 6)); else do k = [0, 1, 2].map(() => Math.floor(R() * 8)); while (SYM[k[0]] === SYM[k[1]] && SYM[k[1]] === SYM[k[2]]);
    return { g, k };
  }
  M.mode = (w) => (M.tm = w === 'bandit' ? BD.m : 0) || w === 'bandit' ? MODES[BD.m] : null;
  M.tirage = (g) => { BD.force = g; }; // essais

  /* ------------------------------------------------------------ pièces vivantes en vue subjective */
  const O_ = M.outils, doux = O_.doux, suite = (n, p) => Array.from({ length: n }, (_, i) => p + i);
  Object.assign(O_.PIECES, {
    bandit: { n: ['roul0', 'roul1', 'roul2', 'tas', 'lampe', 'gros', 'ampA', 'ampB'], sur: {} },
    flipper: { n: ['vitre_v', 'jeu', 'ecran', 'cap0', 'cap1', 'cap2', 'ampA', 'ampB', ...suite(6, 'bille')], sur: {} },
    chambre: { n: ['depoli', 'ampoule'], sur: {} }, paon: { n: suite(7, 'plume'), sur: {} },
  });
  const STOP = [0.60, 0.69, 0.78], AX = new T.Vector3(1, 0, 0), AY = new T.Vector3(0, 1, 0), AZ = new T.Vector3(0, 0, 1), qE = new T.Quaternion();
  function lampe(o) { if (!o) return null; const L = []; o.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); L.push([q.material, q.material.color.clone()]); } }); return (k) => { for (const [m, c] of L) m.color.copy(c).multiplyScalar(k); }; }
  // écran des scores du flipper
  const EC = { c: null, t: null, s: 0, v: 0, msg: '', mt: 0, d: 0 };
  function ecran() {
    if (!EC.c) { EC.c = document.createElement('canvas'); EC.c.width = 256; EC.c.height = 96; EC.t = new T.CanvasTexture(EC.c); EC.t.colorSpace = T.SRGBColorSpace; EC.t.generateMipmaps = false; EC.t.minFilter = T.LinearFilter; }
    const x = EC.c.getContext('2d'); x.fillStyle = '#12060e'; x.fillRect(0, 0, 256, 96); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ff9a28'; x.shadowColor = '#ff5a10'; x.shadowBlur = 7;
    if (EC.mt > 0) { x.font = 'bold 34px Impact,Arial Black,sans-serif'; x.fillText(EC.msg, 128, 50, 240); } else { x.font = 'bold 17px "Courier New",monospace'; x.fillText('JOUEUR 1', 128, 17); x.font = 'bold 50px "Courier New",Courier,monospace'; x.fillText(String(Math.round(EC.v)).padStart(7, '0'), 128, 58, 244); }
    x.shadowBlur = 0; x.fillStyle = 'rgba(8,2,6,.42)'; for (let i = 0; i < 96; i += 4) x.fillRect(0, i, 256, 1); for (let i = 0; i < 256; i += 4) x.fillRect(i, 0, 1, 96); EC.t.needsUpdate = true;
  }
  const points = (n, msg) => { EC.s += n; if (msg) { EC.msg = msg; EC.mt = 1.1; } };
  const planche = (o, w, h, tex, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, color: 0xffffff })); m.position.z = z; m.renderOrder = 1; o.add(m); return m; };
  const anime0 = M.anime;
  M.anime = function (g, w, a, m, rel, dt, viseK) {
    if (!M.FORAINS.includes(w)) return anime0(g, w, a, m, rel, dt, viseK);
    const u = g.userData; if (!u.sup) { O_.prepare(u, g, w); u.lu = {}; for (const n of ['lampe', 'gros', 'ampA', 'ampB', 'cap0', 'cap1', 'cap2', 'ampoule']) { const f = lampe(u.sup[n]); if (f) u.lu[n] = f; } }
    const s = u.sup, L = u.lu, t = performance.now() / 1000, tt = u.t, ts = !rel && tt < 0.6 ? tt : 9;
    if (w === 'bandit') {
      if (rel && !BD.suite && rel < 0.55) lance(); if (rel) BD.rel = rel;
      if (!rel && BD.suite && performance.now() - BD.t > 400) { if (BD.rel > 0.9) { BD.m = BD.suite.g; BD.k = BD.suite.k; const q = MODES[BD.m]; if (q.txt && X && X.dit) X.dit(q.txt); } BD.suite = null; } // rechargement interrompu : le tirage est perdu
      for (let i = 0; i < 3; i++) {
        const o = s['roul' + i]; if (!o) continue; let k = BD.k[i];
        if (rel && BD.suite) { const p = cl((rel - 0.385) / (STOP[i] - 0.385), 0, 1), n = 24 + i * 8, k1 = BD.k0[i] + n + ((BD.suite.k[i] - BD.k0[i] + 8) % 8), e = 1 - Math.pow(1 - p, 1.55); k = BD.k0[i] + (k1 - BD.k0[i]) * e + (p >= 1 ? 0.16 * Math.exp(-(rel - STOP[i]) * 60) * Math.cos((rel - STOP[i]) * 230) : 0); }
        o.quaternion.setFromAxisAngle(AX, k * PI / 4);
      }
      const gagne = BD.m > 0 || (rel > 0.79 && BD.suite && BD.suite.g > 0), sept = BD.m === 3 || (rel > 0.79 && BD.suite && BD.suite.g === 3), tourne = rel > 0.37 && rel < 0.79, v = sept ? 14 : tourne ? 9 : gagne ? 4 : 1.2, c = Math.floor(t * v) % 2;
      if (L.ampA) { L.ampA(c ? 1.25 : 0.16); L.ampB(c ? 0.16 : 1.25); } if (L.lampe) L.lampe(tourne ? 0.3 + 1.1 * R() : gagne ? 0.6 + 0.6 * Math.abs(Math.sin(t * v * 1.6)) : 0.5); if (L.gros) L.gros(sept ? 0.7 + 1.3 * Math.abs(Math.sin(t * 13)) : 0.12);
      if (s.tas) { const k = doux(u, 'tas', rel > 0.8 ? 1 : a / m, dt, 8); s.tas.scale.set(0.35 + 0.65 * k, 0.12 + 0.88 * k, 0.35 + 0.65 * k); s.tas.visible = k > 0.02; }
    } else if (w === 'flipper') flipper(u, s, L, a, m, rel, dt, t, ts);
    else if (w === 'chambre') {
      if (s.depoli && !u.photo) { u.photo = planche(s.depoli, 0.0885, 0.0805, null, 0.00086); u.photo.visible = false; } if (u.photo) { const p = PH.derniere; if (p && u.photo.material.map !== p) { u.photo.material.map = p; u.photo.material.needsUpdate = true; u.phT = 0; } u.photo.visible = !!p; u.phT = (u.phT || 0) + dt; const k = ss(u.phT / 0.9); u.photo.material.color.setRGB(k * 0.62, k * 0.61, k * 0.58); }
      if (L.ampoule) L.ampoule(ts < 0.35 ? 0.1 + 14 * Math.exp(-ts * 16) : rel ? 0.1 + 0.5 * ss((rel - 0.86) / 0.1) : 0.6);
      const P = u.pi.poire; if (P) { const k = rel ? Math.max(0, 1 - Math.abs(rel - 0.792) / 0.022, 1 - Math.abs(rel - 0.862) / 0.022) : 0; P.scale.set(1 - 0.34 * k, 1 - 0.34 * k, 1 + 0.14 * k); }
    } else { // paon : une grande plume par coup restant ; elles repoussent des bords vers le centre
      const n = Math.ceil((a / m) * 7 - 1e-4), agi = (ts < 0.4 ? 0.10 * (1 - ts / 0.4) : 0) + (rel > 0.68 && rel < 0.9 ? 0.07 : 0) + 0.012;
      for (let i = 0; i < 7; i++) { const o = s['plume' + i]; if (!o) continue; const on = i >= 7 - n || rel > 0.70 + i * 0.018, k = doux(u, 'q' + i, on ? 1 : 0, dt, on ? 13 : 40); o.visible = k > 0.04; const e = k * (1 + 0.35 * Math.sin(PI * k)); o.scale.set(0.45 * k + 0.55 * e, Math.max(0.03, e), 0.45 * k + 0.55 * e); o.quaternion.setFromAxisAngle(AZ, agi * Math.sin(t * (ts < 9 || rel ? 47 : 2.1) + i * 1.9)); }
    }
  };
  function lance() { BD.suite = BD.force != null ? forcer(BD.force) : tirage(); BD.k0 = BD.k.slice(); BD.t = performance.now(); BD.rel = 0; }
  const forcer = (g) => { let q; do { BD.sec = 0; q = tirage(); } while (q.g !== g); return q; };
  // la petite partie de flipper qui se joue sur l'arme
  const BU = [[-0.017, -0.158], [0.017, -0.158], [0, -0.190]], PJ = { x: 0.01, y: -0.12, vx: 0.05, vy: -0.2, l: [0, 0, 0], bg: 0, bd: 0 };
  let VIT = null; // vitre du plateau : à peine un reflet, pour voir la bille
  const vitreJeu = () => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 vN,vV;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-abs(dot(n,v)),4.);vec3 h=normalize(v+normalize(vec3(-.45,.8,.5)));float s=pow(max(dot(n*sign(dot(n,v)),h),0.),90.);gl_FragColor=vec4(vec3(.55,.68,.80)*(.4+f)+vec3(1.2)*s,.03+f*.26+s*.8);}' }); m.userData.partage = true; return m; };
  function flipper(u, s, L, a, m, rel, dt, t, ts) {
    if (s.vitre_v && !u.vit) { u.vit = 1; s.vitre_v.traverse((q) => { if (q.isMesh) { q.material = VIT || (VIT = vitreJeu()); q.renderOrder = 6; } }); }
    if (s.ecran && !u.ec) { ecran(); u.ec = planche(s.ecran, 0.0985, 0.0355, EC.t, 0.0007); }
    EC.mt -= dt; EC.d -= dt; const v = EC.v + (EC.s - EC.v) * Math.min(1, dt * 7); if (EC.d <= 0 && (Math.abs(v - EC.aff) > 0.5 || (EC.mt > 0) !== EC.am || EC.msg !== EC.ma)) { EC.d = 0.07; EC.aff = v; EC.am = EC.mt > 0; EC.ma = EC.msg; ecran(); } EC.v = v;
    const fou = rel > 0.77 || ts < 0.5, q = PJ; if (fou && !q.fou) { q.x = 0.034; q.y = -0.05; q.vx = -0.05; q.vy = -1.1; } q.fou = fou;
    for (let i = 0, h = Math.min(0.05, dt) / 3; i < 3; i++) {
      q.vy += 0.55 * h; q.x += q.vx * h; q.y += q.vy * h; if (q.x > 0.037) { q.x = 0.037; q.vx = -Math.abs(q.vx) * 0.85; } if (q.x < -0.047) { q.x = -0.047; q.vx = Math.abs(q.vx) * 0.85; } if (q.y < -0.226) { q.y = -0.226; q.vy = Math.abs(q.vy) * 0.8; q.vx += rs() * 0.2; }
      BU.forEach(([bx, by], j) => { const dx = q.x - bx, dy = q.y - by, d = Math.hypot(dx, dy); if (d < 0.0150 && d > 1e-5) { const n = fou ? 0.75 : 0.32; q.vx = (dx / d) * n; q.vy = (dy / d) * n; q.x = bx + (dx / d) * 0.0151; q.y = by + (dy / d) * 0.0151; q.l[j] = 1; } });
      if (q.y > -0.053) { q.y = -0.053; q.vy = -(0.34 + R() * 0.16) * (fou ? 1.8 : 1); q.vx = -q.x * 3 + rs() * 0.35; if (q.x > 0) q.bg = 1; else q.bd = 1; } const sp = Math.hypot(q.vx, q.vy), mx = fou ? 1.2 : 0.6; if (sp > mx) { q.vx *= mx / sp; q.vy *= mx / sp; }
    }
    const o = s.jeu; if (o) { if (!o.userData.p0) o.userData.p0 = o.position.clone(); const p = o.userData.p0; o.position.set(p.x - (q.x - 0.01), p.y - 0.1165 * (q.y + 0.12), p.z + (q.y + 0.12)); }
    for (const [n, k, sg] of [['batg', 'bg', 1], ['batd', 'bd', -1]]) { q[k] = Math.max(0, q[k] - dt * 7); const e = u.pi[n]; if (e && q[k] > 0) e.quaternion.multiply(qE.setFromAxisAngle(AY, sg * 0.8 * ss(q[k] * 1.6))); }
    for (let j = 0; j < 3; j++) { q.l[j] = Math.max(0, q.l[j] - dt * 5); if (L['cap' + j]) L['cap' + j](0.32 + 2.2 * q.l[j]); }
    const c = Math.floor(t * (fou ? 13 : 1.6)) % 2; if (L.ampA) { L.ampA(c ? 1.15 : 0.18); L.ampB(c ? 0.18 : 1.15); }
    const n = Math.ceil((a / m) * 6 - 1e-4); for (let i = 0; i < 6; i++) { const b = s['bille' + i]; if (!b) continue; const on = i < n || rel > 0.795 + i * 0.02; b.visible = on; }
  }

  /* ------------------------------------------------------------ sons */
  const sons0 = M.sons;
  function sonsForains(AU, GUN) {
    const N = (...a) => AU.noise(...a), S = (...a) => AU.tone(...a), clac = (d, v = 0.2, f = 2400) => { N(0.035, f, 2.5, v, 'bandpass', d); S(f * 0.32, 0.03, v * 0.3, 'square', null, d); };
    const piece = (d, v, f = 1, o) => { const b = (2900 + R() * 900) * f; S(b, 0.22, v, 'sine', null, d, null, o); S(b * 1.47, 0.13, v * 0.6, 'sine', null, d, null, o); S(b * 2.09, 0.06, v * 0.35, 'sine', null, d, null, o); N(0.008, 6800, 2, v * 0.7, 'bandpass', d, o); };
    const cloche = (d, f, v, l = 0.9, o) => { S(f, l, v, 'sine', null, d, null, Object.assign({ rv: 0.4 }, o)); S(f * 2.76, l * 0.45, v * 0.4, 'sine', null, d, null, o); S(f * 5.4, l * 0.18, v * 0.22, 'sine', null, d, null, o); N(0.01, f * 3, 2, v * 0.8, 'bandpass', d, o); };
    const plumes = (d, v, l = 0.2, f = 3000) => { for (let i = 0; i < 6; i++) N(0.03, f * (0.7 + R() * 0.7), 1.2, v, 'bandpass', d + i * l / 6, { att: 0.008 }); };
    const cri = (d, v, o) => { for (const [a, b, l, q] of [[520, 1120, 0.13, 0], [1120, 760, 0.30, 0.13]]) { S(a, l, v, 'sawtooth', b, d + q, null, Object.assign({ att: 0.02, rv: 0.5 }, o)); S(a * 2.01, l, v * 0.4, 'square', b * 2.01, d + q, null, Object.assign({ att: 0.02 }, o)); } N(0.4, 1900, 2.2, v * 0.5, 'bandpass', d + 0.02, Object.assign({ f2: 1300, att: 0.04 }, o)); };
    GUN.bandit = (k, o) => { const m = M.tm; N(0.13, 1100, 0.6, 0.8 * k, 'lowpass', 0, Object.assign({ f2: 220 }, o)); S(120, 0.12, 0.42 * k, 'triangle', 48, 0, null, o); N(0.05, 3300, 1.4, 0.3 * k, 'bandpass', 0, o); for (let i = 0; i < 5; i++) piece(0.02 + i * 0.03 + R() * 0.02, 0.075 * k, 1, o); if (m === 1) { S(700, 0.10, 0.12 * k, 'sine', 180, 0.01, null, o); } else if (m === 2) cloche(0.02, 880, 0.14 * k, 0.8, o); else if (m === 3) [1047, 1319, 1568, 2093].forEach((f, i) => S(f, 0.16, 0.09 * k, 'square', null, 0.03 + i * 0.045, null, o)); };
    GUN.flipper = (k, o) => { N(0.03, 1700, 1.6, 0.55 * k, 'bandpass', 0, o); S(210, 0.09, 0.4 * k, 'triangle', 70, 0, null, o); N(0.14, 3800, 3, 0.28 * k, 'bandpass', 0.01, Object.assign({ f2: 1500 }, o)); S(620, 0.18, 0.12 * k, 'square', 1480, 0.03, null, o); S(930, 0.10, 0.07 * k, 'square', null, 0.10, null, o); };
    GUN.chambre = (k, o) => { clac(0, 0.5 * k, 2100); N(0.34, 1300, 0.5, 0.95 * k, 'lowpass', 0.015, Object.assign({ f2: 180 }, o)); N(0.12, 6200, 0.7, 0.4 * k, 'highpass', 0.012, o); S(88, 0.2, 0.4 * k, 'sine', 40, 0.015, null, o); S(1500, 0.9, 0.035 * k, 'sine', 7200, 0.16, null, Object.assign({ att: 0.2 }, o)); N(0.7, 5200, 1, 0.08 * k, 'bandpass', 0.1, Object.assign({ att: 0.06 }, o)); };
    GUN.paon = (k, o) => { N(0.13, 1500, 0.9, 0.55 * k, 'bandpass', 0, Object.assign({ f2: 4200 }, o)); S(360, 0.08, 0.26 * k, 'triangle', 860, 0, null, o); N(0.02, 700, 1.5, 0.5 * k, 'bandpass', 0, o); [1175, 1480, 1760].forEach((f, i) => S(f * (1 + rs() * 0.01), 0.22, 0.055 * k, 'sine', f * 1.02, 0.02 + i * 0.022, null, Object.assign({ rv: 0.5 }, o))); if (R() < 0.3) S(760, 0.12, 0.07 * k, 'sawtooth', 540, 0.03, null, o); };
    Object.assign(M.REL, {
      bandit: [[0.165, (d) => { lance(); clac(d, 0.14, 1500); }], [0.21, (d) => { for (let i = 0; i < 11; i++) clac(d + i * 0.033, 0.15, 1100 + i * 90); S(140, 0.38, 0.12, 'sawtooth', 220, d); }], [0.345, (d) => { clac(d, 0.36, 700); N(0.08, 260, 1, 0.3, 'lowpass', d); }], [0.385, (d) => { N(0.12, 1800, 1.2, 0.18, 'bandpass', d, { f2: 700 }); S(320, 0.22, 0.12, 'triangle', 120, d); for (let i = 0; i < 30; i++) { const q = i * 0.021 * (1 + i * 0.022); N(0.014, 2300 + (i % 3) * 400, 3, 0.12, 'bandpass', d + q); } }]]
        .concat(STOP.map((f, i) => [f, (d) => { clac(d, 0.36, 1250 + i * 180); cloche(d + 0.01, [1047, 1319, 1568][i], 0.10, 0.5); }]), [[0.815, (d) => { const g = BD.suite ? BD.suite.g : 0; if (g === 3) { [1047, 1319, 1568, 2093, 1568, 2093, 2637].forEach((f, i) => { S(f, 0.13, 0.12, 'square', null, d + i * 0.065); }); for (let i = 0; i < 26; i++) piece(d + i * 0.028, 0.09); } else if (g) { [784, 1047, 1319].forEach((f, i) => S(f, 0.16, 0.12, 'square', null, d + i * 0.08)); for (let i = 0; i < 9; i++) piece(d + 0.05 + i * 0.04, 0.09); } else for (let i = 0; i < 8; i++) piece(d + i * 0.045, 0.08); }]]),
      flipper: [[0.17, (d) => { for (let i = 0; i < 4; i++) S(3100 + R() * 700, 0.05, 0.06, 'sine', null, d + i * 0.05); }]].concat([0.425, 0.460, 0.495].map((f, i) => [f, (d) => { S(2600 + i * 200, 0.10, 0.14, 'sine', null, d); N(0.02, 4200, 3, 0.24, 'bandpass', d); N(0.24, 900 + i * 120, 4, 0.16, 'bandpass', d + 0.03, { f2: 500 }); clac(d + 0.24, 0.13, 1300); }]), [[0.645, (d) => { for (let i = 0; i < 9; i++) N(0.02, 1500 + i * 130, 4, 0.13, 'bandpass', d + i * 0.032); S(230, 0.3, 0.06, 'sawtooth', 420, d); }], [0.772, (d) => { clac(d, 0.42, 900); S(180, 0.12, 0.3, 'triangle', 60, d); N(0.16, 1500, 1.2, 0.2, 'bandpass', d, { f2: 4200 }); }]], [0.80, 0.815, 0.835, 0.85, 0.872, 0.885, 0.915, 0.94].map((f, i) => [f, (d) => { cloche(d, [1319, 1568, 1319, 1760, 1568, 2093, 1760, 2637][i], 0.085, 0.35); S(660 + i * 90, 0.05, 0.07, 'square', null, d); }])),
      chambre: [[0.155, (d) => clac(d, 0.16, 1700)], [0.18, (d) => { N(0.26, 900, 1.1, 0.24, 'bandpass', d, { f2: 1700, att: 0.03 }); clac(d + 0.02, 0.2, 800); }], [0.275, (d) => { N(0.5, 4800, 0.7, 0.09, 'highpass', d, { att: 0.05 }); }], [0.36, (d) => { N(0.05, 1300, 1.4, 0.2, 'bandpass', d); S(210, 0.07, 0.12, 'square', 120, d); }], [0.555, (d) => { N(0.30, 1500, 1.1, 0.22, 'bandpass', d, { f2: 800, att: 0.03 }); }], [0.655, (d) => { clac(d, 0.42, 900); S(170, 0.07, 0.24, 'square', 90, d); clac(d + 0.03, 0.2, 2500); }]].concat([0.787, 0.857].map((f) => [f, (d) => { N(0.10, 700, 1.4, 0.32, 'bandpass', d, { f2: 1900 }); clac(d + 0.03, 0.26, 2700); N(0.18, 420, 1.2, 0.16, 'bandpass', d + 0.05, { f2: 260, att: 0.04 }); }]), [[0.90, (d) => S(900, 0.5, 0.04, 'sine', 5200, d, null, { att: 0.1 })]]),
      paon: [[0.17, (d) => { for (let i = 0; i < 9; i++) N(0.015, 3600 + R() * 2600, 3, 0.10, 'bandpass', d + R() * 0.28); }]].concat([0.410, 0.476, 0.542, 0.608].map((f, i) => [f, (d) => { for (const q of [0, 0.045]) { N(0.018, 2300 + i * 140, 3, 0.32, 'bandpass', d + q); S(980 + i * 60, 0.02, 0.10, 'square', 600, d + q); } for (let j = 0; j < 3; j++) N(0.012, 5200, 3, 0.07, 'bandpass', d + 0.06 + j * 0.02); if (i === 1 || i === 3) S(430, 0.09, 0.07, 'triangle', 360, d + 0.10, null, { att: 0.02 }); }]), [[0.70, (d) => { plumes(d, 0.22, 0.42, 2600); plumes(d + 0.1, 0.16, 0.34, 4200); N(0.4, 900, 0.8, 0.14, 'bandpass', d, { f2: 1900, att: 0.1 }); }], [0.825, (d) => cri(d, 0.13)]]),
    });
    const k_ = (d, a = 0.13) => 1 / (1 + d * a);
    AU.pieces = (d) => { const k = k_(d); for (let i = 0; i < 3; i++) piece(i * 0.05 + R() * 0.05, 0.05 * k); };
    AU.cerise = (d) => { const k = k_(d, 0.08); N(0.5, 700, 0.6, 0.8 * k, 'lowpass', 0, { f2: 110, rv: 0.3 }); N(0.14, 2100, 0.8, 0.35 * k, 'bandpass', 0, { f2: 700 }); S(90, 0.25, 0.35 * k, 'sine', 40); };
    AU.carillon = (d) => { const k = k_(d); cloche(0, 660 + R() * 220, 0.17 * k, 1.0); };
    AU.bumper = (d, n) => { const k = k_(d, 0.1), f = 660 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(8, n)] / 12); cloche(0, f, 0.16 * k, 0.45); S(f / 2, 0.08, 0.14 * k, 'square', f / 1.4); N(0.02, 2600, 2, 0.32 * k, 'bandpass'); };
    AU.multi = (d) => { const k = k_(d, 0.1); [784, 988, 1175, 1568, 1976].forEach((f, i) => { S(f, 0.12, 0.10 * k, 'square', null, i * 0.05); }); };
    AU.tirage = (d) => { const k = k_(d); N(0.35, 2600, 0.8, 0.22 * k, 'bandpass', 0, { f2: 1200, att: 0.03 }); N(0.08, 420, 1, 0.4 * k, 'lowpass', 0.42); };
    AU.carton = (d) => { const k = k_(d); N(0.09, 520, 1, 0.6 * k, 'lowpass'); N(0.12, 1700, 1, 0.2 * k, 'bandpass', 0.01, { f2: 900 }); };
    AU.oeil = (d) => { const k = k_(d); N(0.03, 1100, 1.5, 0.4 * k, 'bandpass'); S(587, 0.45, 0.10 * k, 'sine', 1175, 0.02, null, { rv: 0.5, att: 0.03 }); S(880, 0.45, 0.05 * k, 'triangle', 1760, 0.05, null, { rv: 0.5, att: 0.03 }); };
  }
  M.sons = (AU, GUN) => { sons0(AU, GUN); sonsForains(AU, GUN); }; if (DJ.AU) sonsForains(DJ.AU, DJ.AU.GUN);

  /* ------------------------------------------------------------ matières des effets */
  let sc = null, X = null, B = null; const o3 = new T.Object3D(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), cT = new T.Color(), Z = new T.Vector3(0, 0, 1), HAUT = new T.Vector3(0, 1, 0), NUL = new T.Vector3(), m4 = new T.Matrix4(), uT = { value: 0 }, camQ = new T.Quaternion(), camP = new T.Vector3();
  function inst(geo, mat, n, ordre) { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.renderOrder = ordre; m.setColorAt(0, new T.Color(1, 1, 1)); m.userData.max = n; mat.userData.partage = true; geo.userData.partage = true; return m; }
  const sh = (v, f, o = {}) => new T.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, uniforms: { uT }, vertexShader: v, fragmentShader: f }, o));
  const PLAN = 'varying vec2 vU;varying vec3 vC;void main(){vU=uv*2.-1.;vC=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}';
  const CORPS = 'varying vec3 vN,vV,vC;void main(){vC=instanceColor;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=-q.xyz;gl_Position=projectionMatrix*q;}';
  const METAL = 'varying vec3 vN,vV,vC;void main(){vec3 n=normalize(vN),v=normalize(vV),r=reflect(-v,n);float e=.30+.55*smoothstep(-.4,.9,r.y)+.10*sin(r.x*4.+r.y*3.);float s=pow(max(dot(r,normalize(vec3(.35,.8,.45))),0.),22.);gl_FragColor=vec4(vC*e*1.15+s*(vC*1.4+.5),1.);}';
  const SCORES = ['100', '250', '500', '750', '1000', '2000', 'x3', 'MULTI'];
  function texScores() { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.font = 'bold 66px Impact,Arial Black,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; SCORES.forEach((s, i) => { const a = (i % 4) * 128 + 64, b = Math.floor(i / 4) * 128 + 64; x.strokeStyle = '#f00'; x.lineWidth = 12; x.strokeText(s, a, b, 108); x.fillStyle = '#ff0'; x.fillText(s, a, b, 108); }); return new T.CanvasTexture(c); }
  function monte() {
    const pl = new T.PlaneGeometry(2, 2); B = {};
    const cy = new T.CylinderGeometry(1, 1, 0.20, 16).rotateX(PI / 2); B.piece = inst(cy, sh(CORPS, METAL, { depthWrite: true, transparent: false }), 170, 0);
    B.boule = inst(new T.IcosahedronGeometry(1, 2), sh(CORPS, METAL, { depthWrite: true, transparent: false }), 90, 0);
    B.cloche = inst(new T.LatheGeometry([[0, 1], [0.35, 0.92], [0.52, 0.6], [0.6, 0], [0.78, -0.55], [1, -0.85], [0.94, -0.95], [0, -0.7]].map(([a, b]) => new T.Vector2(a, b)), 14), sh(CORPS, METAL, { depthWrite: true, transparent: false, side: T.DoubleSide }), 40, 0);
    const s7 = new T.Shape(); [[-0.7, 0.9], [0.8, 0.9], [0.8, 0.45], [0.1, -1], [-0.45, -1], [0.18, 0.4], [-0.7, 0.4]].forEach(([a, b], i) => (i ? s7.lineTo(a, b) : s7.moveTo(a, b))); B.sept = inst(new T.ExtrudeGeometry(s7, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15), sh(CORPS, METAL.replace('vC*e*1.15', 'vC*(e*1.2+.45)'), { depthWrite: true, transparent: false }), 40, 0);
    B.anneau = inst(pl, sh(PLAN, 'varying vec2 vU;varying vec3 vC;void main(){float r=length(vU),a=smoothstep(1.,.93,r)*smoothstep(.62,.90,r)+smoothstep(.70,.0,r)*.16;if(a<.01)discard;gl_FragColor=vec4(vC*a,a);}', { blending: T.AdditiveBlending, side: T.DoubleSide }), 60, 4);
    B.score = inst(pl, sh('varying vec2 vU;varying vec3 vC;void main(){vC=instanceColor;float i=floor(vC.r*8.+.5);vU=vec2((mod(i,4.)+uv.x)/4.,1.-(floor(i/4.)+1.-uv.y)/2.);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', 'uniform sampler2D tL;varying vec2 vU;varying vec3 vC;void main(){vec4 t=texture2D(tL,vU);if(t.a<.05)discard;gl_FragColor=vec4(mix(vec3(.45,.02,.30),vec3(2.4,1.7,.35),t.g/max(t.r,.01)),t.a*vC.g);}', { uniforms: { uT, tL: { value: texScores() } }, depthTest: false }), 40, 9);
    // l'œil du paon : il s'ouvre au-dessus de l'ennemi marqué, visible à travers les murs
    B.oeil = inst(pl, sh(PLAN, 'uniform float uT;varying vec2 vU;varying vec3 vC;void main(){vec2 p=vU*1.12;float a=atan(p.y,p.x),l=length(p*vec2(1.,1.12)),o=vC.r;float w=1.-p.x*p.x*1.25;float pa=smoothstep(.0,.07,o*.80*max(w,0.)-abs(p.y));float barbe=smoothstep(.55,.62,l)*smoothstep(1.05,.70,l)*smoothstep(.15,.55,abs(sin(a*13.+l*5.)))*o;vec3 c=vec3(.42,.24,.06);c=mix(c,vec3(1.1,.80,.16),smoothstep(.64,.60,l));c=mix(c,vec3(.05,.95,.80),smoothstep(.50,.46,l));c=mix(c,vec3(.02,.05,.55),smoothstep(.29+.02*sin(uT*7.),.25,l));c+=vec3(1.6)*smoothstep(.09,.04,length(p-vec2(-.10,.11)));vec3 b=mix(vec3(.10,.55,.25),vec3(.75,.60,.10),smoothstep(.6,1.,l));float al=max(pa*smoothstep(.74,.68,l),barbe*.8);if(al<.02)discard;gl_FragColor=vec4(mix(b,c,pa*smoothstep(.74,.68,l))*(1.+vC.b),al*vC.g);}', { depthTest: false }), 40, 8);
    B.eclair = inst(pl, sh(PLAN, 'varying vec2 vU;varying vec3 vC;void main(){float r=length(vU),a=atan(vU.y,vU.x);float s=pow(max(0.,1.-r),2.2)+.8*pow(max(0.,1.-r),1.2)*pow(abs(cos(a*3.+vC.b*9.)),26.);gl_FragColor=vec4(vec3(2.6,2.8,3.2)*s*vC.r,s*vC.r);}', { blending: T.AdditiveBlending }), 8, 5);
    const co = new T.ConeGeometry(1, 1, 28, 1, true).rotateX(-PI / 2).translate(0, 0, 0.5); // sommet à l'origine, ouvert vers +Z
    B.cone = inst(co, sh('varying float vL;varying vec3 vC;void main(){vL=position.z;vC=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', 'varying float vL;varying vec3 vC;void main(){float a=pow(1.-clamp(vL,0.,1.),1.4)*vC.r;gl_FragColor=vec4(vec3(1.,1.05,1.2)*a,a);}', { blending: T.AdditiveBlending, side: T.DoubleSide }), 8, 4);
    B.plume = null;
  }
  const depart = {};
  function pose(n, p, s, r = 1, g = 1, b = 1, q) { const m = B[n]; if (!m) return; const i = depart[n]; if (i >= m.userData.max) return; o3.position.copy(p); if (q) o3.quaternion.copy(q); else o3.quaternion.identity(); if (s.isVector3) o3.scale.copy(s); else o3.scale.setScalar(s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.setColorAt(i, cT.setRGB(r, g, b)); depart[n] = i + 1; }

  /* ------------------------------------------------------------ photographies : prises sur l'image du jeu, juste après son dessin */
  const PH = { derniere: null, att: [], tex: [], i: 0, cartes: [], petites: [] };
  function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return { c, t }; }
  function sepia(c, bord) { // vire l'image au sépia, vignettage, marge blanche
    const x = c.getContext('2d'), w = c.width, h = c.height; x.globalCompositeOperation = 'color'; x.fillStyle = '#a07c48'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(150,120,80,.14)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56); g.addColorStop(0, '#fff'); g.addColorStop(1, '#5e4426'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
    x.fillStyle = 'rgba(255,240,210,.18)'; for (let i = 0; i < 26; i++) x.fillRect(R() * w, R() * h, 1 + R(), R() < 0.2 ? 14 : 1); if (bord) { x.strokeStyle = '#efe4c8'; x.lineWidth = bord * 2; x.strokeRect(0, 0, w, h); }
  }
  function silhouette(c) { const x = c.getContext('2d'), w = c.width, h = c.height, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d8c49a'); g.addColorStop(1, '#8a6c40'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#2a1c0e'; const b = (px, py, rx, ry) => { x.beginPath(); x.ellipse(px * w, py * h, rx * w, ry * h, 0, 0, 7); x.fill(); }; b(0.5, 0.15, 0.13, 0.065); b(0.5, 0.36, 0.24, 0.15); b(0.31, 0.42, 0.07, 0.16); b(0.69, 0.42, 0.07, 0.16); b(0.41, 0.73, 0.09, 0.22); b(0.59, 0.73, 0.09, 0.22); sepia(c, 6); }
  const colle = (x, cvs, sx, sy, sw, sh_, w, h) => { const a = Math.max(0, sx), b = Math.max(0, sy), c = Math.min(cvs.width, sx + sw), d = Math.min(cvs.height, sy + sh_); x.fillStyle = '#5a4426'; x.fillRect(0, 0, w, h); if (c - a < 2 || d - b < 2) return; x.drawImage(cvs, a, b, c - a, d - b, ((a - sx) / sw) * w, ((b - sy) / sh_) * h, ((c - a) / sw) * w, ((d - b) / sh_) * h); };
  M.apresRendu = function (cvs, cam) {
    if (!PH.att.length) return; const L = []; for (let i = 0; i < PH.att.length && L.length < 3; i++) if (PH.att[i].del <= 0) L.push(PH.att.splice(i--, 1)[0]); for (const q of L) try {
      if (q.e) { // portrait en pied de l'ennemi
        const e = q.e, y0 = q.y; v1.set(e.x, y0 - 0.05, e.z).project(cam); v2.set(e.x, y0 + 1.95 * e.s, e.z).project(cam); const hp = ((v2.y - v1.y) / 2) * cvs.height; if (v1.z < 1 && hp > 30 && Math.abs(v1.x) < 0.95) { const cx = ((v1.x + v2.x) / 4 + 0.5) * cvs.width, cy = (0.5 - (v1.y + v2.y) / 4) * cvs.height; colle(q.c.getContext('2d'), cvs, cx - hp * 0.29, cy - hp * 0.54, hp * 0.58, hp * 1.08, q.c.width, q.c.height); sepia(q.c, 6); } else silhouette(q.c);
      } else { const s = cvs.height * 0.74; colle(q.c.getContext('2d'), cvs, cvs.width / 2 - s * 0.55, cvs.height * 0.45 - s / 2, s * 1.1, s, q.c.width, q.c.height); sepia(q.c, 0); PH.derniere = q.t; }
      q.t.needsUpdate = true; q.ok = 1;
    } catch (err) { if (q.e) { silhouette(q.c); q.t.needsUpdate = true; q.ok = 1; } }
  };
  const tirees = () => { if (!PH.tex.length) for (let i = 0; i < 3; i++) PH.tex.push(toile(200, 182)); return PH.tex[PH.i++ % 3]; };
  function carton(w, h, t) { const g = new T.Group(), a = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, color: 0x9c9c9c })), b = new T.Mesh(a.geometry, new T.MeshBasicMaterial({ color: 0x8a7a5c })); b.rotation.y = PI; b.position.z = -0.004; g.add(a, b); g.userData.jette = () => { a.geometry.dispose(); a.material.dispose(); b.material.dispose(); }; return g; }
  // l'ennemi photographié à mort devient sa propre photo, grandeur nature, qui bascule et tombe
  M.portrait = function (e) {
    const u = e.model.userData; if (!u.ecl || !u.os) return false; u.statue = true; u.gelV = 1; u.photoV = 9; u.hurtT = 0; const y = e.y > 0.01 && !e.K.fly ? e.y : 0, q = toile(144, 268); const at = { e, y, c: q.c, t: q.t, del: 0.2 }; PH.att.push(at);
    const g = carton(1.02 * e.s, 1.90 * e.s, q.t); g.visible = false; if (sc) sc.add(g); PH.cartes.push({ g, e, t: 0, y, h: 0.95 * e.s, at, a: Math.atan2(camP.x - e.x, camP.z - e.z), b: 0, w: 0, tx: q.t }); while (PH.cartes.length > 9) oterCarte(PH.cartes.shift()); return true;
  };
  function oterCarte(c) { if (c.g.parent) c.g.parent.remove(c.g); c.g.userData.jette(); if (c.tx) c.tx.dispose(); }

  /* ------------------------------------------------------------ listes vivantes */
  const pj = [], jets = [], sols = [], anneaux = [], scores = [], plantees = [], eclairs = [], L_ = [pj, jets, sols, anneaux, scores, plantees, eclairs];
  const pA = () => DJ.GFX.fx && DJ.GFX.fx.add, pL = () => DJ.GFX.fx && DJ.GFX.fx.alpha, dJ = (x, z) => { const P = X.P(); return Math.hypot(P.x - x, P.z - z); };
  const lie0 = M.lie, att0 = M.attache, vide0 = M.vide, proj0 = M.projectile, maj0 = M.maj, etats0 = M.etats, trait0 = M.trait, impact0 = M.impact, evt0 = M.evt, pe0 = M.poseEtat, actif0 = M.actif, onde0 = M.onde;
  M.lie = (x) => { X = x; lie0(x); };
  M.vide = () => { vide0(); for (const L of L_) L.length = 0; for (const c of PH.cartes.concat(PH.petites)) oterCarte(c); PH.cartes.length = PH.petites.length = PH.att.length = 0; BD.m = 0; BD.suite = null; EC.s = EC.v = 0; if (B) for (const k in B) if (B[k]) B[k].count = 0; };
  M.attache = (scene) => { att0(scene); sc = scene; if (!B) monte(); if (B.plume && !DJ.MD.piece('paon', 'plume6')) B.plume = null; for (const k in B) if (B[k]) sc.add(B[k]); };
  const haut = (e) => (e.K.veh || e.K.fly ? X.volumes(e)[0][0] : (X.libre() && e.y > 0.01 ? e.y : 0) + 1.25 * e.s);
  const etinc = (x, y, z, n, v, c, vie = 0.35) => { const G = pA(); if (G) for (let i = 0; i < n; i++) G.emit(x, y, z, rs() * v, R() * v * 0.7, rs() * v, vie * (0.5 + R() * 0.8), 0.05, 0.012, c[0], c[1], c[2], 1, 1.2, 7); };
  const fumee = (x, y, z, n, s, c, a = 0.3) => { const F = pL(); if (F) for (let i = 0; i < n; i++) F.emit(x + rs() * 0.15, y + rs() * 0.1, z + rs() * 0.15, rs() * 0.7, 0.5 + R() * 0.6, rs() * 0.7, 0.9 + R() * 0.9, s, s * 6, c[0], c[1], c[2], a, 1.4, -0.2); };
  const axe = () => new T.Vector3(rs(), rs(), rs()).normalize();
  const CO = { piece: [1.0, 0.70, 0.20], cerise: [0.95, 0.03, 0.06], cloche: [1.0, 0.76, 0.26], sept: [1.0, 0.80, 0.25] }, SORTE = ['piece', 'cerise', 'cloche', 'sept'];
  const tombe = (k, p, v, vie = 4) => { if (sols.length > 130) sols.shift(); sols.push({ k, p: p.clone(), v: v.clone(), q: new T.Quaternion().setFromAxisAngle(axe(), R() * 6), w: axe(), vw: 8 + R() * 18, t: 0, d: vie * (0.7 + R() * 0.6) }); };
  const anneau = (p, n, r, c, d = 0.4) => { if (anneaux.length < 55) anneaux.push({ p: p.clone(), q: new T.Quaternion().setFromUnitVectors(Z, v4.copy(n).normalize()), r, c, t: 0, d }); };
  const score = (p, i) => { if (scores.length < 30) scores.push({ p: p.clone(), i, t: 0 }); };

  /* ------------------------------------------------------------ bandit : pièces, cerises, cloches, gros lot */
  M.trait = function (w, k, a, b) {
    if (w !== 'bandit') return trait0(w, k, a, b);
    const m = M.tm || 0, loin = b.distanceTo(a), n = k === 0 && M.distant ? 6 : 1; // l'autre joueur n'envoie qu'un trait : on redessine la gerbe
    for (let i = 0; i < n; i++) { const d = v1.subVectors(b, a).normalize().clone(); if (i) d.add(v2.set(rs() * 0.1, rs() * 0.1, rs() * 0.1)).normalize(); const s = m && (k + i) % (m === 3 ? 2 : 3) === 0 ? SORTE[m] : 'piece'; if (jets.length < 90) jets.push({ k: s, m, a: a.clone(), d, l: loin, t: -R() * 0.012, w: axe(), vw: 20 + R() * 30, q0: R() * 6 }); }
    if (k === 0) { etinc(a.x, a.y, a.z, 8, 4, m === 1 ? [3, 0.5, 0.4] : [3, 2, 0.6], 0.2); if (m === 3) { DJ.GFX.tracer(a, b, 0xffd050, 3); anneau(v4.copy(a).lerp(b, Math.min(0.5, 1.2 / loin)), v3.subVectors(b, a), 0.34, [1.5, 1.0, 0.2], 0.24); } if (m === 2) anneau(v4.copy(a).lerp(b, Math.min(0.5, 1.2 / loin)), v3.subVectors(b, a), 0.42, [1.0, 0.7, 0.22], 0.3); }
    return true;
  };
  M.impact = function (w, p, n) {
    if (w !== 'bandit') return impact0(w, p, n);
    const m = M.tm || 0, k = m && R() < 0.4 ? SORTE[m] : 'piece'; tombe(k, v1.copy(p).addScaledVector(n, 0.05), v2.set(n.x * 2.4 + rs() * 2.4, n.y * 2 + 1 + R() * 1.6, n.z * 2.4 + rs() * 2.4)); etinc(p.x, p.y, p.z, 4, 3.5, [3, 2, 0.6], 0.2); DJ.GFX.hole(p, n); if (R() < 0.35) DJ.AU.pieces(dJ(p.x, p.z)); if (m === 2 && R() < 0.4) { anneau(p, n, 0.8, [1.5, 1.05, 0.35]); DJ.AU.carillon(dJ(p.x, p.z)); } if (m === 3) etinc(p.x, p.y, p.z, 6, 6, [4, 2.6, 0.5], 0.5); return true;
  };
  // demandes à l'hôte : la cerise explose au point d'impact
  M.demande = function (m, by) {
    if (m.a !== 'cerise' || !Array.isArray(m.p)) return; const [x, h, z] = m.p.map(Number); if (![x, h, z].every(Number.isFinite)) return; const T_ = [];
    for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const y = haut(e), d = Math.hypot(e.x - x, (y - h) * 0.6, e.z - z); if (d < 2.5 && X.voit(x, h + 0.05, z, e.x, y, e.z)) T_.push([e, d]); }
    X.emit({ k: 'cur', a: 'cerise', x: +x.toFixed(2), y: +h.toFixed(2), z: +z.toFixed(2), h: T_.length, by }); const D = cl(+m.d || 0, 0, 200); for (const [e, d] of T_) X.blesse(e, D * (1 - d / 3.4) * (e.K.veh ? 1.2 : 1), by, { x, z }, { dx: +((e.x - x) || 0.01).toFixed(2), dz: +((e.z - z) || 0.01).toFixed(2), boum: 1, pres: 0, fort: 1 }); X.barils(x, z, 1.6, by, 60);
  };

  /* ------------------------------------------------------------ chambre noire : l'éclair au magnésium */
  M.onde = function (a, dir, w) {
    if (w !== 'chambre') return onde0(a, dir, w);
    const loc = !M.distant; eclairs.push({ p: a.clone(), d: dir.clone(), t: 0, g: R(), loc }); DJ.GFX.flash(v1.copy(a).addScaledVector(dir, 1.2), 0xf0f6ff, 230, 18, 0.2); fumee(a.x, a.y + 0.08, a.z, 5, 0.07, [0.80, 0.80, 0.78], 0.20); etinc(a.x, a.y + 0.06, a.z, 12, 5, [3, 3.1, 3.4], 0.25);
    if (loc) { const q = tirees(); PH.att.push({ c: q.c, t: q.t, del: 0.2 }); } // la photo sort de l'appareil et s'envole
    const t = loc ? PH.att[PH.att.length - 1].t : PH.neutre || (PH.neutre = (() => { const q = toile(200, 182); silhouette(q.c); return q.t; })()), g = carton(0.24, 0.20, t); if (sc) sc.add(g); v2.crossVectors(dir, HAUT).normalize(); g.position.copy(a).addScaledVector(dir, loc ? 0.15 : 0).addScaledVector(v2, 0.10); g.visible = false; PH.petites.push({ g, t: -0.12, v: new T.Vector3().copy(dir).multiplyScalar(1.6).addScaledVector(v2, 0.9 + R() * 0.5).add(v3.set(0, 1.5, 0)), w: axe(), y: null }); while (PH.petites.length > 7) oterCarte(PH.petites.shift());
  };

  /* ------------------------------------------------------------ projectiles : l'hôte décide, tout le monde voit */
  M.projectile = function (m) {
    if (m.g !== 'bille' && m.g !== 'plume') return proj0(m);
    const v = new T.Vector3(...m.v); pj.push({ id: m.id, g: m.g, p: new T.Vector3(...m.p), prec: new T.Vector3(...m.p), v, dir: v.clone().normalize(), t: 0, n: 0, by: m.by, d: m.d, vu: new Map(), a: R() * 6 }); if (m.g === 'bille' && m.by === X.moi()) points(50);
  };
  const r2 = (v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], NEON = [[2.4, 0.4, 1.4], [0.4, 1.4, 2.6], [2.6, 1.7, 0.3], [0.5, 2.4, 0.8]];
  M.evt = function (m) {
    const k = pj.findIndex((q) => q.id === m.id && (q.g === 'bille' || q.g === 'plume')), q = k >= 0 ? pj[k] : null;
    if (m.a === 'bil') { // choc d'une bille : décor (h 0) ou ennemi (1 corps, 2 tête)
      if (q && !X.hote()) { q.p.set(...m.p); q.v.set(...m.v); q.n = m.n; } if (q) q.eclat = 1; v1.set(...m.p); const d = dJ(m.p[0], m.p[2]), c = NEON[m.n % 4], moi = m.by === X.moi(); v2.set(...m.o); anneau(v1, v2, m.h ? 0.85 : 0.55, c); etinc(m.p[0], m.p[1], m.p[2], m.h ? 12 : 7, 6, c); DJ.GFX.flash(v1, new T.Color(c[0] / 2.6, c[1] / 2.6, c[2] / 2.6).getHex(), 16, 6, 0.14); DJ.AU.bumper(d, m.n); const i = m.h === 2 ? 5 : m.h ? Math.min(4, 1 + m.n) : 0; if (m.h || m.n < 5) score(v3.set(m.p[0] + rs() * 0.2, m.p[1] + 0.25, m.p[2] + rs() * 0.2), i);
      if (moi) { points([100, 250, 500, 750, 1000, 2000][i] * (m.h ? 1 : 0.5), m.h === 2 ? 'JACKPOT !' : m.n === 5 ? 'SUPER COMBO' : ''); if (m.h) X.marque(); } if (m.h && !m.m) DJ.GORE.touche(v1, v2.set(...m.v).normalize().negate(), 0.8, m.h === 2);
      if (m.f && k >= 0) { pj.splice(k, 1); etinc(m.p[0], m.p[1], m.p[2], 16, 5, [2.4, 2.4, 2.8], 0.5); }
    } else if (m.a === 'mult') { v1.set(...m.p); if (q) { const f = { ...q, id: m.i2, fils: 1, p: v1.clone(), prec: v1.clone(), v: new T.Vector3(...m.v), dir: q.dir.clone(), vu: new Map(q.vu) }; pj.push(f); q.fils = 1; } score(v2.copy(v1).add(v3.set(0, 0.45, 0)), 7); DJ.AU.multi(dJ(m.p[0], m.p[2])); if (m.by === X.moi()) points(500, 'MULTIBILLE !'); }
    else if (m.a === 'plu') { // plume plantée dans un ennemi ou dans le décor
      if (k >= 0) pj.splice(k, 1); v1.set(...m.p); v2.set(...m.d).normalize(); const e = m.e != null ? X.ennemis().find((x) => x.id === m.e) : null; if (plantees.length > 26) plantees.shift(); plantees.push({ p: v1.clone(), d: v2.clone(), e: e || null, o: e ? new T.Vector3(m.p[0] - e.x, m.p[1] - (e.y || 0), m.p[2] - e.z) : null, yaw: e ? e.model.rotation.y : 0, t: 0, dur: e ? 6 : 4.5, g: R() }); const d = dJ(m.p[0], m.p[2]); etinc(m.p[0], m.p[1], m.p[2], 9, 4, [0.4, 2.2, 1.7]); DJ.AU.oeil(e ? d : d + 6); if (e) { if (m.by === X.moi()) X.marque(); anneau(v1, v3.copy(v2).negate(), 0.6, [0.3, 1.7, 1.4]); if (!m.m) DJ.GORE.touche(v1, v2, 0.35, false); }
    } else if (m.a === 'cerise') { v1.set(m.x, m.y, m.z); const d = dJ(m.x, m.z), G = pA(), F = pL(); DJ.AU.cerise(d); DJ.GFX.flash(v1, 0xff5040, 90, 9, 0.22); if (d < 9) DJ.GFX.shake(0.25 * (1 - d / 9)); anneau(v1, HAUT, 2.1, [2.4, 0.5, 0.35], 0.32); if (G) for (let i = 0; i < 22; i++) { const a = R() * 6.28, s = 3 + R() * 6; G.emit(m.x, m.y, m.z, Math.cos(a) * s, R() * 5, Math.sin(a) * s, 0.25 + R() * 0.3, 0.12, 0.02, 3, 0.7 + R() * 0.8, 0.2, 1, 1.5, 5); } if (F) for (let i = 0; i < 22; i++) { const a = R() * 6.28, s = 1.5 + R() * 4; F.emit(m.x, m.y, m.z, Math.cos(a) * s, 1 + R() * 3.5, Math.sin(a) * s, 0.5 + R() * 0.4, 0.07, 0.03, 0.55, 0.01, 0.05, 0.95, 0.8, 11); } fumee(m.x, m.y, m.z, 4, 0.2, [0.35, 0.22, 0.2], 0.3); if (m.by === X.moi() && m.h) X.marque(); }
    else evt0(m);
  };
  function touche(q, r) { for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const vu = q.vu.get(e.id); if (vu != null && q.t - vu < 0.4) continue; for (const v of X.volumes(e)) if (Math.hypot(e.x - q.p.x, v[0] - q.p.y, e.z - q.p.z) < v[1] + r) return [e, v[2]]; } return null; }
  // après un choc, la bille penche vers un ennemi si le rebond part déjà à peu près vers lui
  function aimant(q) { let b = null, bs = 0.35; const l = q.v.length(); for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const vu = q.vu.get(e.id); if (vu != null && q.t - vu < 0.7) continue; const y = haut(e); v3.set(e.x - q.p.x, y - q.p.y, e.z - q.p.z); const d = v3.length(); if (d > 16 || d < 0.5) continue; const c = v3.dot(q.v) / (d * l) + 0.6 * (1 - d / 16); if (c > bs && X.voit(q.p.x, q.p.y, q.p.z, e.x, y, e.z)) { bs = c; b = v3.clone().divideScalar(d); } } if (b) q.v.copy(b).multiplyScalar(l); else { q.v.y = q.v.y * 0.6 + rs() * 1.2; q.v.normalize().multiplyScalar(l); } }
  function cible(q) { let b = null, bd = 26; for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const y = haut(e); v3.set(e.x - q.p.x, y - q.p.y, e.z - q.p.z); const d = v3.length(), al = v3.dot(q.dir) / (d || 1), c = d * (2 - al) + (e.oeilT > 0.5 ? 2 : 0) - (e === q.but ? 1.5 : 0); if (al > 0.55 && c < bd && X.voit(q.p.x, q.p.y, q.p.z, e.x, y, e.z)) { bd = c; b = e; } } return b; }
  function choc(q, h, e, tete, metal, n) { // seulement chez l'hôte
    const f = q.n >= 9 || q.t > 4.2 ? 1 : 0; X.emit({ k: 'cur', a: 'bil', id: q.id, p: r2(q.p), v: r2(q.v), o: r2(n), n: q.n, h, m: metal ? 1 : 0, by: q.by, f }); if (!f && q.n === 3 && !q.fils) { v4.copy(q.v).applyAxisAngle(HAUT, 0.7); X.emit({ k: 'cur', a: 'mult', id: q.id, i2: q.id + 0.5, p: r2(q.p), v: r2(v4), by: q.by }); }
  }
  function simPj(dt) {
    const H = X.hote();
    for (let k = pj.length - 1; k >= 0; k--) {
      const q = pj[k]; q.t += dt; q.eclat = Math.max(0, (q.eclat || 0) - dt * 5); if (q.t > 6) { pj.splice(k, 1); continue; } if (q.att) { if ((q.att -= dt) <= 0) pj.splice(k, 1); continue; } q.prec.copy(q.p);
      if (q.g === 'bille') {
        q.v.y -= 2.2 * dt; const l = q.v.length() * dt; v1.copy(q.v).normalize(); let w = X.rayon(q.p.x, q.p.y, q.p.z, v1.x, v1.y, v1.z, l + 0.16); const N0 = X.normale(), nx = N0.x, ny = N0.y, nz = N0.z; const lib = w < l + 0.12 ? Math.max(0, w - 0.12) : l; let c = null; if (H) { const n = Math.max(1, Math.ceil(lib / 0.3)), p0 = q.p.clone(); for (let j = 1; j <= n && !c; j++) { q.p.copy(p0).addScaledVector(v1, (lib * j) / n); c = touche(q, 0.13); } if (!c) q.p.copy(p0); }
        if (c) { const [e, zone] = c, tete = zone === 'head', metal = e.K.veh || e.K.fly || e.K.turret, vx = v1.x, vz = v1.z, dg = q.d * (1 + 0.28 * Math.min(6, q.n)) * (tete ? 1.9 : 1) * (e.K.veh ? 0.6 : e.K.armor && !tete ? e.K.armor : 1) * (e.st !== 'combat' && !e.K.boss && !e.K.veh ? 1.4 : 1); q.vu.set(e.id, q.t); q.n++; v2.set(q.p.x - e.x, 0.12, q.p.z - e.z).normalize(); const r = q.v.dot(v2); if (r < 0) q.v.addScaledVector(v2, -2 * r); const n = v2.clone(); aimant(q); choc(q, tete ? 2 : 1, e, tete, metal, n); X.blesse(e, dg, q.by, { x: q.p.x, z: q.p.z }, { dx: +vx.toFixed(2), dz: +vz.toFixed(2), tete: tete ? 1 : 0, fort: q.n > 2 ? 1 : 0, pres: 0 }); X.barils(q.p.x, q.p.z, 0.9, q.by, q.d); }
        else if (w < l + 0.12) { q.p.addScaledVector(v1, lib); v2.set(nx, ny, nz); q.v.addScaledVector(v2, -2 * q.v.dot(v2)); q.n++; if (H) { const n = v2.clone(); aimant(q); if (q.v.dot(n) < 0.5) q.v.addScaledVector(n, 1.5 - q.v.dot(n)); X.barils(q.p.x, q.p.z, 0.9, q.by, q.d); choc(q, 0, null, 0, 0, n); } }
        else q.p.addScaledVector(v1, l);
        const G = pA(); if (G) { const c_ = NEON[q.n % 4]; for (let j = 0; j < 3; j++) { v3.copy(q.prec).lerp(q.p, j / 3); G.emit(v3.x, v3.y, v3.z, 0, 0, 0, 0.26, 0.10, 0.02, c_[0], c_[1], c_[2], 0.8, 0, 0); } }
      } else { // plume : elle ondule, puis se plante
        const b = q.t > 0.06 ? (q.but = cible(q)) : null, sp = 19; if (b) { v2.set(b.x - q.p.x, haut(b) - q.p.y, b.z - q.p.z).normalize().multiplyScalar(sp); q.v.lerp(v2, Math.min(1, dt * 6.5)); } else q.v.y -= 2.5 * dt; q.dir.copy(q.v).normalize(); const l = q.v.length() * dt, w = X.rayon(q.p.x, q.p.y, q.p.z, q.dir.x, q.dir.y, q.dir.z, l + 0.1), lib = Math.min(l, w); let c = null; const n = Math.max(1, Math.ceil(lib / 0.3)), p0 = q.p.clone(); for (let j = 1; j <= n && !c; j++) { q.p.copy(p0).addScaledVector(q.dir, (lib * j) / n); c = touche(q, 0.12); }
        const G = pA(); if (G && R() < dt * 60) G.emit(q.p.x, q.p.y, q.p.z, rs() * 0.4, rs() * 0.4, rs() * 0.4, 0.4 + R() * 0.3, 0.045, 0.01, 0.4, 1.9, 1.5, 0.9, 1, 0.5);
        if (c || w < l + 0.05) {
          if (!H) { q.att = 0.8; continue; } const e = c && c[0], tete = c && c[1] === 'head', metal = e && (e.K.veh || e.K.fly || e.K.turret); if (e) v1.set(e.x - q.p.x, 0, e.z - q.p.z), q.p.addScaledVector(v1, 0.35); q.att = 0.01; X.emit({ k: 'cur', a: 'plu', id: q.id, p: r2(q.p), d: r2(q.dir), e: e ? e.id : undefined, m: metal ? 1 : 0, by: q.by });
          if (e) { const dg = q.d * (tete ? 2 : 1) * (e.K.veh ? 0.6 : e.K.armor && !tete ? e.K.armor : 1) * (e.st !== 'combat' && !e.K.boss && !e.K.veh ? 1.5 : 1); X.blesse(e, dg, q.by, { x: q.p.x, z: q.p.z }, { dx: +q.dir.x.toFixed(2), dz: +q.dir.z.toFixed(2), tete: tete ? 1 : 0, fort: 0, pres: 0 }); if (!e.dead) X.etat(e, 'oeil', 6, q.by); } else X.barils(q.p.x, q.p.z, 0.8, q.by, q.d);
        }
      }
    }
  }
  const qa = new T.Quaternion(), qb = new T.Quaternion(), solY = (p) => (X.libre() ? X.sol(p.x, p.y + 0.3, p.z) : 0);
  // plume plantée ou en vol : le tuyau devant, l'œil derrière
  function plumeQ(d, roul, q) { return q.setFromUnitVectors(HAUT, v4.copy(d).negate()).multiply(qb.setFromAxisAngle(HAUT, roul)); }
  function dessine(dt) {
    for (const q of PH.att) q.del -= dt;
    for (const k in B) depart[k] = 0; if (depart.plume == null) depart.plume = 0;
    if (!B.plume && (plantees.length || pj.some((q) => q.g === 'plume'))) { const o = DJ.MD.piece('paon', 'plume6'); if (o) { const g = o.geometry.clone(); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); B.plume = inst(g, DJ.MD.matiere(o.material), 40, 0); sc.add(B.plume); } }
    for (const q of pj) { if (q.att) continue; if (q.g === 'bille') { pose('boule', q.p, 0.075 + 0.05 * q.eclat, 0.80, 0.84, 0.92); const c = NEON[q.n % 4]; pose('anneau', q.p, 0.17 + 0.2 * q.eclat, c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, camQ); } else { plumeQ(q.dir, q.t * 16, qa); pose('plume', v2.copy(q.p).addScaledVector(q.dir, -0.02), 3.2 * Math.min(1, 0.35 + q.t * 5), 1, 1, 1, qa); } }
    for (let k = plantees.length - 1; k >= 0; k--) { const f = plantees[k]; f.t += dt; if (f.t > f.dur || (f.e && (f.e.dead || !X.ennemis().includes(f.e)))) { etinc(f.p.x, f.p.y, f.p.z, 6, 2, [0.4, 2.0, 1.5], 0.6); plantees.splice(k, 1); continue; } v3.copy(f.d); if (f.e) { const a = f.e.model.rotation.y - f.yaw; v1.copy(f.o).applyAxisAngle(HAUT, a); f.p.set(f.e.x + v1.x, (f.e.y || 0) + v1.y, f.e.z + v1.z); v3.applyAxisAngle(HAUT, a); } v3.y -= 0.12 * Math.exp(-f.t * 5) * Math.sin(f.t * 60); v3.normalize(); plumeQ(v3, f.g * 6, qa); pose('plume', v2.copy(f.p).addScaledVector(v3, 0.05), 3.2 * cl((f.dur - f.t) / 0.3, 0.02, 1), 1, 1, 1, qa); }
    for (let k = jets.length - 1; k >= 0; k--) { const f = jets[k]; f.t += dt; if (f.t < 0) continue; const x = 0.12 + f.t * 58; if (x > f.l) { if (R() < 0.35) tombe(f.k, v1.copy(f.a).addScaledVector(f.d, Math.max(0, f.l - 0.2)), v2.copy(f.d).multiplyScalar(-1.2).add(v3.set(rs() * 2, 1.2 + R(), rs() * 2)), 2.6); jets.splice(k, 1); continue; } qa.setFromAxisAngle(f.w, f.q0 + f.t * f.vw); const c = CO[f.k]; v1.copy(f.a).addScaledVector(f.d, x); dessineUn(f.k, v1, qa, Math.min(1, 0.4 + x * 0.25) * (f.m === 3 ? 1.35 : 1)); }
    for (let k = sols.length - 1; k >= 0; k--) { const f = sols[k]; f.t += dt; if (f.t > f.d) { sols.splice(k, 1); continue; } if (!f.pose) { f.v.y -= 11 * dt; f.p.addScaledVector(f.v, dt); if (f.y0 == null || R() < 0.08) f.y0 = solY(f.p); const y = f.y0 + 0.018; if (f.p.y < y) { f.p.y = y; if (Math.abs(f.v.y) < 0.8) { f.pose = 1; f.q.setFromUnitVectors(f.k === 'piece' ? Z : v3.set(0.3, 1, 0.1).normalize(), HAUT); } else if (!f.son) { f.son = 1; if (R() < 0.25) DJ.AU.pieces(dJ(f.p.x, f.p.z) + 3); } f.v.y *= -0.45; f.v.x *= 0.6; f.v.z *= 0.6; f.vw *= 0.6; } qa.setFromAxisAngle(f.w, f.vw * dt); f.q.premultiply(qa); } dessineUn(f.k, f.p, f.q, cl((f.d - f.t) / 0.4, 0.02, 1)); }
    for (let k = anneaux.length - 1; k >= 0; k--) { const f = anneaux[k]; f.t += dt; if (f.t > f.d) { anneaux.splice(k, 1); continue; } const x = f.t / f.d, i = (1 - x) * (1 - x); pose('anneau', f.p, f.r * (0.2 + 0.8 * (1 - Math.pow(1 - x, 2.5))), f.c[0] * i, f.c[1] * i, f.c[2] * i, f.q); }
    for (let k = scores.length - 1; k >= 0; k--) { const f = scores[k]; f.t += dt; if (f.t > 0.95) { scores.splice(k, 1); continue; } f.p.y += dt * 0.7; const d = f.p.distanceTo(camP), s = (0.13 + 0.038 * d) * (0.5 + 0.5 * ss(f.t * 8) + 0.35 * Math.exp(-f.t * 12)) * (f.i === 7 ? 1.7 : 1); pose('score', f.p, s, f.i / 8, cl((0.95 - f.t) / 0.35, 0, 1), 1, camQ); }
    for (const e of X.ennemis()) { if (e.dead || !(e.oeilT > 0)) continue; const o = e.oeilA = Math.min(1, (e.oeilA || 0) + dt * 5), f = cl(e.oeilT / 0.4, 0, 1), cli = Math.sin(uT.value * 2.3 + e.id) > 0.985 ? 0.1 : 1; v1.set(e.x, (e.K.veh || e.K.fly ? X.volumes(e)[0][0] + 0.9 : (X.libre() && e.y > 0.01 ? e.y : 0) + 2.12 * e.s), e.z); const d = v1.distanceTo(camP); pose('oeil', v1, (0.17 + 0.014 * d) * (1 + 0.6 * (1 - o)), Math.max(0.02, ss(o) * f * cli), f * 0.95, 0.5 * (1 - o), camQ); }
    for (let k = eclairs.length - 1; k >= 0; k--) { const f = eclairs[k]; f.t += dt; if (f.t > 0.20) { eclairs.splice(k, 1); continue; } const i = Math.pow(1 - f.t / 0.20, 2); pose('eclair', v1.copy(f.p).addScaledVector(f.d, f.loc ? 0.5 : 0.1), (f.loc ? 0.5 : 1.1) * (0.7 + 0.5 * i), i * (f.loc ? 0.8 : 1), 1, f.g, camQ); if (!f.loc) { qa.setFromUnitVectors(Z, f.d); pose('cone', f.p, v2.set(4.6, 4.6, 13), i * 0.22, 1, 1, qa); } }
    for (let k = PH.petites.length - 1; k >= 0; k--) { const c = PH.petites[k]; c.t += dt; if (c.t < 0) continue; c.g.visible = true; if (c.t > 7) { oterCarte(c); PH.petites.splice(k, 1); continue; } const p = c.g.position; if (!c.pose) { c.v.y -= 3.2 * dt; c.v.multiplyScalar(1 - Math.min(0.9, dt * 1.6)); p.addScaledVector(c.v, dt); p.x += Math.sin(c.t * 6) * dt * 0.5; if (c.t < 0.5) { c.g.quaternion.slerp(camQ, Math.min(1, dt * 14)); } else { qa.setFromAxisAngle(AX, dt * 2.6 * Math.cos(c.t * 5)); c.g.quaternion.multiply(qa); } if (c.y == null || R() < 0.1) c.y = solY(p); if (p.y < c.y + 0.02) { p.y = c.y + 0.02; c.pose = 1; c.g.rotation.set(-PI / 2, 0, R() * 6); } } if (c.t > 6.3) c.g.scale.setScalar(Math.max(0.01, (7 - c.t) / 0.7)); }
    for (let k = PH.cartes.length - 1; k >= 0; k--) {
      const c = PH.cartes[k], g = c.g; if (!c.at.ok && c.t < 1) { c.t = Math.min(0.15, c.t + dt); if ((c.att = (c.att || 0) + dt) < 0.6) continue; } c.t += dt; if (!g.visible) { g.visible = true; c.e.model.visible = false; DJ.AU.tirage(dJ(c.e.x, c.e.z)); etinc(c.e.x, c.y + 1.1, c.e.z, 16, 3, [2.6, 2.4, 2.0], 0.4); fumee(c.e.x, c.y + 0.9, c.e.z, 3, 0.18, [0.9, 0.88, 0.8], 0.2); }
      if (c.t > 0.62 && !c.sol) { c.w += (0.8 + 9 * Math.sin(c.b)) * dt; c.b += c.w * dt; if (c.b >= PI / 2 - 0.02) { c.b = PI / 2 - 0.02; if (c.w > 1.4) { c.w *= -0.22; DJ.AU.carton(dJ(c.e.x, c.e.z)); fumee(c.e.x, c.y + 0.08, c.e.z, 4, 0.16, [0.5, 0.46, 0.4], 0.16); } else c.sol = 1; } } // bascule en arrière autour du bord du bas
      qa.setFromAxisAngle(HAUT, c.a); qb.setFromAxisAngle(AX, -c.b); g.quaternion.copy(qa).multiply(qb); v1.set(0, c.h, 0).applyQuaternion(g.quaternion); const f = cl((13 - c.t) / 0.8, 0.01, 1), n = c.t < 0.36 ? 1 + 0.12 * Math.sin((c.t - 0.16) / 0.2 * PI) : 1; g.scale.setScalar(f * n); g.position.set(c.e.x + v1.x, c.y + 0.03 + v1.y, c.e.z + v1.z); if (c.t > 13) { oterCarte(c); PH.cartes.splice(k, 1); }
    }
    for (const k in B) { const m = B[k]; if (!m) continue; m.count = depart[k]; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  }
  function dessineUn(k, p, q, s) { const c = CO[k]; if (k === 'piece') pose('piece', p, 0.036 * s, c[0], c[1], c[2], q); else if (k === 'cerise') { v3.set(0.030 * s, 0, 0).applyQuaternion(q); pose('boule', v4.copy(p).add(v3), 0.040 * s, c[0], c[1], c[2], q); pose('boule', v4.copy(p).sub(v3), 0.040 * s, c[0], c[1], c[2], q); } else if (k === 'cloche') pose('cloche', p, 0.060 * s, c[0], c[1], c[2], q); else pose('sept', p, 0.062 * s, 1.0, 0.72, 0.18, q); }
  M.maj = function (dt, camera) { maj0(dt, camera); if (!sc || !B || !X) return; uT.value = (uT.value + dt) % 600; if (camera) { camera.getWorldQuaternion(camQ); camera.getWorldPosition(camP); } simPj(dt); dessine(dt); };

  /* ------------------------------------------------------------ états : figé par la photo, marqué par l'œil */
  M.poseEtat = function (e, m) { if (m.s === 'photo') { if (!(e.photoT > 0)) e.photoA = 0; e.photoT = m.d; return true; } if (m.s === 'oeil') { if (!(e.oeilT > 0)) e.oeilA = 0; e.oeilT = m.d; return true; } return pe0(e, m); };
  M.etats = function (e, dt) { etats0(e, dt); const u = e.model.userData; if (e.photoT > 0) { e.photoT -= dt; e.photoA += dt; } if (e.oeilT > 0) e.oeilT -= dt; if (!u.statue) { u.photoV = e.photoT > 0 ? 0.001 + ss((e.photoA - 0.25) / 0.5) : 0; if (u.photoV) u.gelV = 1; } };
  M.actif = (e) => e.photoT > 0 || e.oeilT > 0 || (e.model.userData.photoV && !e.model.userData.statue) || actif0(e);
  M.faible = (e) => (e.oeilT > 0 ? 1.4 : 1);
  M.debugForain = { tirage, SYM, BD, PH, pj, plantees, sols, EC, jets };
})();
