/* DOUBLE JEU — la Collection maudite : sept armes vivantes, leurs effets, leurs sons.
   Modèles et animations : blender/maudites.py et blender/fpmaudit.py. */
(() => {
  const DJ = (window.DJ = window.DJ || {}), T = window.THREE, M = (DJ.MAU = {}), R = Math.random;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  M.ORDRE = ['murene', 'kraken', 'horloger', 'cyclope', 'ruche', 'gloire', 'veuve'];
  M.WEAP = {
    murene: { name: 'La Murène', dmg: 60, rpm: 150, mag: 8, res: 48, spread: 0, reload: 2.3, noise: 20, pellets: 1, kick: 0.016, price: 9000, arc: true, col: 0x50b8ff, unite: 'V' },
    kraken: { name: 'Le Kraken', dmg: 15, rpm: 118, mag: 2, res: 28, spread: 0.078, reload: 2.4, noise: 30, pellets: 12, kick: 0.085, price: 11000, chute: 20, recul: 1.7, coup: true },
    horloger: { name: "L'Horloger", dmg: 17, rpm: 480, mag: 40, res: 200, spread: 0.021, reload: 2.5, noise: 20, pellets: 1, kick: 0.006, price: 9500, monte: 2.3 },
    cyclope: { name: 'Le Cyclope', dmg: 9.5, rpm: 900, mag: 60, res: 240, spread: 0, reload: 2.6, noise: 14, pellets: 1, kick: 0.0012, price: 13000, pierce: 4, rayon: true, col: 0xff4020, slow: 0.92 },
    ruche: { name: 'La Ruche', dmg: 24, rpm: 105, mag: 6, res: 30, spread: 0, reload: 2.8, noise: 12, pellets: 1, kick: 0.02, price: 12000, proj: 'guepe', n: 4, col: 0xffb030 },
    gloire: { name: 'La Main de gloire', dmg: 85, rpm: 120, mag: 5, res: 30, spread: 0, reload: 2.7, noise: 18, pellets: 1, kick: 0.024, price: 14000, proj: 'feu', col: 0xff8a28 },
    veuve: { name: 'La Veuve', dmg: 230, rpm: 46, mag: 5, res: 30, spread: 0.06, reload: 3.0, noise: 34, pellets: 1, kick: 0.075, price: 16000, pierce: 3, lunette: true, slow: 0.9, coup: true },
  };
  M.VISE = { murene: [58, 0.34], kraken: [60, 0.36], horloger: [54, 0.33], cyclope: [52, 0.33], ruche: [58, 0.34], gloire: [60, 0.44], veuve: [17, 0.22] };
  M.GROS = { kraken: 1, veuve: 1, gloire: 1 };
  M.DESC = {
    murene: "Une anguille vivante : l'éclair saute d'ennemi en ennemi et les paralyse. On la recharge avec un poisson.",
    kraken: "Double canon habité. Le recul projette les ennemis, et c'est la tentacule qui recharge.",
    horloger: 'Mécanique affolée : plus on tire, plus la cadence monte. On remonte la clé, le coucou sonne.',
    cyclope: "Un œil géant qui brûle tout sur sa ligne de mire. Quand il fatigue, on change l'œil.",
    ruche: 'Quatre guêpes par tir, elles trouvent leur cible seules. On change le rayon de miel.',
    gloire: 'Cinq doigts, cinq flammes : boules de feu et sol en flammes. On rallume les doigts au briquet.',
    veuve: 'Fusil de précision à lunette. Les pattes de l’araignée manœuvrent la culasse et chargent la balle.',
  };
  const pistolet = { pistol: 1, magnum: 1, gloire: 1 }; M.type = (w) => (pistolet[w] ? 'pistol' : 'rifle');

  /* ------------------------------------------------------------ pièces vivantes de l'arme en vue subjective */
  // a : munitions restantes, m : capacité, rel : avancement du rechargement
  M.anime = function (g, w, a, m, rel, dt, viseK) {
    const u = g.userData; if (!u.sup) {
      u.sup = {}; for (const n of ['aiguille', 'flamme0', 'flamme1', 'flamme2', 'flamme3', 'flamme4']) { const o = DJ.MD.noeud(g, n); if (o) u.sup[n] = o; }
      for (let i = 0; i < 5; i++) { const f = u.sup['flamme' + i], d = u.pi && u.pi['doigt' + i]; if (f && d) d.attach(f); }
      u.v = null;
    }
    const f = a / m, s = u.sup, t = performance.now() / 1000;
    if (s.aiguille) {
      const c = w === 'horloger' ? (rel ? -6.2832 * cl((rel - 0.17) / 0.5, f, 1) : -6.2832 * f) : (w === 'murene' ? 1.75 - 3.5 * (rel ? cl((rel - 0.5) / 0.2, f, 1) : f) : 1.9 - 3.8 * (1 - (rel > 0.74 ? 1 : f))) + Math.sin(t * 31) * 0.02;
      u.v = u.v == null ? c : u.v + (c - u.v) * Math.min(1, dt * 14); s.aiguille.rotation.z = -u.v * (w === 'horloger' ? -1 : 1);
    }
    for (let i = 0; i < 5; i++) { const o = s['flamme' + i]; if (!o) continue; const ord = [4, 3, 2, 1, 0][i], on = i < a || (rel && rel > 0.43 + i * 0.09); const k = (o.userData.k = (o.userData.k || 0) + ((on ? 1 : 0) - (o.userData.k || 0)) * Math.min(1, dt * 16)); o.visible = k > 0.03; const z = 1 + 0.16 * Math.sin(t * 17 + ord * 2) + 0.1 * Math.sin(t * 29 + ord); o.scale.set(k * (1.05 - 0.1 * z), k * z, k * (1.05 - 0.1 * z)); }
  };

  /* ------------------------------------------------------------ sons : tirs et rechargements calés sur les gestes */
  M.sons = function (AU, GUN) {
    const N = (...a) => AU.noise(...a), S = (...a) => AU.tone(...a);
    GUN.murene = (k, o) => { N(0.22, 5200, 1.2, 0.4 * k, 'bandpass', 0, Object.assign({ f2: 1400 }, o)); for (let i = 0; i < 5; i++) N(0.025, 3500 + R() * 4000, 3, 0.3 * k, 'bandpass', 0.02 + i * 0.03 + R() * 0.015, o); S(95, 0.3, 0.25 * k, 'sawtooth', 48, 0, null, o); S(1900, 0.12, 0.06 * k, 'square', 300, 0, null, o); };
    GUN.kraken = (k, o) => { GUN.shotgun(k * 1.05, o); S(62, 0.5, 0.35 * k, 'sawtooth', 38, 0.05, null, o); N(0.35, 420, 3, 0.2 * k, 'bandpass', 0.16, Object.assign({ f2: 180 }, o)); };
    GUN.horloger = (k, o) => { N(0.07, 1900, 0.8, 0.32 * k, 'bandpass', 0, o); S(170, 0.05, 0.14 * k, 'triangle', 70, 0, null, o); S(2350 + R() * 250, 0.05, 0.05 * k, 'triangle', 2200, 0.02, null, o); };
    GUN.cyclope = (k, o) => { S(196 + R() * 6, 0.12, 0.09 * k, 'sawtooth', 188, 0, null, Object.assign({ att: 0.02 }, o)); S(784 + R() * 20, 0.11, 0.035 * k, 'sine', 770, 0, null, Object.assign({ att: 0.02 }, o)); N(0.1, 2600, 2, 0.05 * k, 'bandpass', 0, Object.assign({ att: 0.02 }, o)); };
    GUN.ruche = (k, o) => { N(0.12, 500, 0.8, 0.3 * k, 'lowpass', 0, o); for (let i = 0; i < 4; i++) S(205 + i * 17, 0.7, 0.05 * k, 'sawtooth', 255 + i * 21, 0.03 * i, null, Object.assign({ att: 0.06 }, o)); };
    GUN.gloire = (k, o) => { N(0.45, 380, 0.7, 0.5 * k, 'bandpass', 0, Object.assign({ f2: 1700, att: 0.04 }, o)); S(130, 0.3, 0.2 * k, 'sine', 60, 0, null, o); };
    GUN.veuve = (k, o) => { GUN.sniper(k * 1.1, o); S(1240, 0.7, 0.03 * k, 'sine', 1180, 0.05, null, o); };
    const clac = (d, v = 0.2, f = 2400) => { N(0.04, f, 2.5, v, 'bandpass', d); S(f * 0.32, 0.03, v * 0.3, 'square', null, d); };
    const chair = (d, v = 0.22) => { N(0.13, 480, 2, v, 'bandpass', d, { f2: 190 }); N(0.05, 1400, 1.5, v * 0.5, 'bandpass', d + 0.02); };
    M.REL = {
      murene: [[0.13, (d) => chair(d, 0.15)], [0.24, (d) => N(0.4, 700, 3, 0.1, 'bandpass', d, { f2: 1200, att: 0.1 })], [0.47, (d) => { chair(d, 0.34); clac(d, 0.2, 1700); }], [0.58, (d) => { S(70, 0.5, 0.25, 'sawtooth', 130, d); for (let i = 0; i < 9; i++) N(0.02, 3000 + R() * 5000, 3, 0.16, 'bandpass', d + i * 0.045); }], [0.62, (d) => chair(d, 0.24)], [0.70, (d) => chair(d, 0.2)], [0.76, (d) => S(300, 0.35, 0.06, 'sine', 1200, d)]],
      kraken: [[0.13, (d) => clac(d, 0.24, 1500)], [0.17, (d) => { S(2600, 0.06, 0.05, 'triangle', null, d + 0.18); S(2300, 0.06, 0.05, 'triangle', null, d + 0.25); }], [0.24, (d) => N(0.5, 300, 3, 0.16, 'bandpass', d, { f2: 520, att: 0.15 })], [0.42, (d) => chair(d, 0.2)], [0.58, (d) => { chair(d, 0.2); clac(d + 0.05, 0.2, 1900); }], [0.75, (d) => { clac(d, 0.36, 1200); N(0.1, 300, 1, 0.3, 'lowpass', d); }], [0.80, (d) => S(58, 0.35, 0.16, 'sawtooth', 74, d)]],
      horloger: [0, 1, 2].map((i) => [0.17 + i * 0.167, (d) => { for (let j = 0; j < 9; j++) clac(d + j * 0.027, 0.13, 2900 + j * 130); }]).concat([[0.80, (d) => clac(d, 0.18, 2100)], [0.825, (d) => { for (const o of [0, 0.17]) { S(784, 0.13, 0.13, 'triangle', null, d + o * 1.0); S(622, 0.17, 0.13, 'triangle', null, d + o + 0.085); } }], [0.95, (d) => clac(d, 0.16, 1500)]]),
      cyclope: [[0.15, (d) => chair(d, 0.14)], [0.225, (d) => { chair(d, 0.4); N(0.05, 1100, 2, 0.3, 'bandpass', d + 0.02); }], [0.45, (d) => chair(d + 0.12, 0.16)], [0.66, (d) => N(0.18, 500, 3, 0.14, 'bandpass', d, { f2: 900 })], [0.735, (d) => { chair(d, 0.4); }], [0.80, (d) => N(0.04, 700, 3, 0.12, 'bandpass', d)], [0.86, (d) => { N(0.04, 700, 3, 0.12, 'bandpass', d); S(180, 0.3, 0.07, 'sawtooth', 210, d); }]],
      ruche: [[0.10, (d) => { clac(d, 0.16, 900); for (let i = 0; i < 4; i++) S(200 + i * 13, 1.9, 0.03, 'sawtooth', 236 + i * 9, d, null, { att: 0.3 }); }], [0.23, (d) => N(0.12, 900, 2, 0.14, 'bandpass', d)], [0.28, (d) => N(0.3, 600, 2, 0.1, 'bandpass', d, { f2: 1000 })], [0.70, (d) => N(0.16, 1000, 2, 0.12, 'bandpass', d, { f2: 500 })], [0.735, (d) => clac(d, 0.26, 800)], [0.82, (d) => { clac(d, 0.34, 600); N(0.08, 240, 1, 0.3, 'lowpass', d); }]],
      gloire: [[0.25, (d) => { S(3100, 0.09, 0.12, 'triangle', 2900, d); clac(d, 0.16, 3400); }], [0.31, (d) => { N(0.05, 5200, 2, 0.22, 'bandpass', d); N(0.3, 700, 0.8, 0.1, 'bandpass', d + 0.03); }]].concat([0, 1, 2, 3, 4].map((i) => [0.425 + i * 0.09, (d) => { N(0.24, 420, 0.8, 0.22, 'bandpass', d, { f2: 1200, att: 0.03 }); S(196 * Math.pow(2, [0, 3, 7, 10, 12][i] / 12), 0.4, 0.07, 'sine', null, d); }]), [[0.875, (d) => clac(d, 0.24, 3000)]]),
      veuve: [[0.15, (d) => clac(d, 0.18, 2700)], [0.22, (d) => { clac(d, 0.2, 1700); N(0.1, 2600, 2, 0.1, 'bandpass', d); }], [0.30, (d) => { for (let i = 0; i < 7; i++) N(0.015, 4200, 4, 0.1, 'bandpass', d + i * 0.05 + R() * 0.02); }], [0.36, (d) => S(1500, 0.6, 0.02, 'sine', 2300, d)], [0.65, (d) => clac(d, 0.22, 2000)], [0.72, (d) => { clac(d, 0.24, 1500); }], [0.79, (d) => clac(d, 0.28, 2500)]],
      smg: [[0.14, (d) => clac(d, 0.2, 2000)], [0.30, (d) => N(0.12, 1500, 2, 0.12, 'bandpass', d, { f2: 2600 })], [0.645, (d) => clac(d, 0.3, 1500)], [0.865, (d) => { clac(d, 0.32, 2400); N(0.06, 500, 1, 0.2, 'lowpass', d); }]],
    };
    // canal à part : le bruit s'arrête net si l'on change d'arme en plein rechargement
    const base = AU.reload; let canal = null;
    AU.reload = function (t = 1, w) { const L = M.REL[w]; if (!this.c) return; this.coupe(); if (!L) return base.call(this, t); const s = this.sfx; canal = this.c.createGain(); canal.connect(s); this.sfx = canal; try { for (const [f, fn] of L) fn(f * t); } finally { this.sfx = s; } };
    AU.coupe = function () { if (canal) { canal.gain.setTargetAtTime(0, this.c.currentTime, 0.02); canal = null; } };
    AU.guepe = (d) => { const k = 0.05 / (1 + d * 0.25); S(230 + R() * 40, 0.25, k, 'sawtooth', 250, 0, null, { att: 0.08 }); };
    AU.brasier = (d) => { const k = 1 / (1 + d * 0.1); N(0.7, 420, 0.6, 0.6 * k, 'lowpass', 0, { f2: 120, rv: 0.4 }); N(0.5, 1300, 0.7, 0.25 * k, 'bandpass', 0.02, { f2: 400 }); };
    AU.elec = (d) => { const k = 1 / (1 + d * 0.15); for (let i = 0; i < 4; i++) N(0.02, 3000 + R() * 5000, 3, 0.18 * k, 'bandpass', i * 0.03 + R() * 0.02); };
    AU.tic = () => N(0.02, 3800, 4, 0.05, 'bandpass');
  };

  /* ------------------------------------------------------------ éclairs, rayon, projectiles, flammes au sol */
  let sc = null, X = null, arcM = null; const arcs = [], ray = [], projs = [], feux = [], NA = 260;
  const o3 = new T.Object3D(), a_ = new T.Vector3(), b_ = new T.Vector3(), c_ = new T.Vector3(), d_ = new T.Vector3();
  let rayT = null, gM = null, gN = 0;
  const degr = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,40,10,0)'); g.addColorStop(0.36, 'rgba(255,60,20,.55)'); g.addColorStop(0.46, 'rgba(255,210,190,1)'); g.addColorStop(0.54, 'rgba(255,210,190,1)'); g.addColorStop(0.64, 'rgba(255,60,20,.55)'); g.addColorStop(1, 'rgba(255,40,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 4); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  M.lie = (x) => { X = x; };
  M.attache = function (scene) {
    sc = scene; M.vide();
    if (!arcM) { arcM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }), NA); arcM.frustumCulled = false; arcM.renderOrder = 4; arcM.count = 0; arcM.setColorAt(0, new T.Color(1, 1, 1)); rayT = degr(); for (let i = 0; i < 2; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), new T.MeshBasicMaterial({ map: rayT, color: new T.Color(3, 2.2, 2), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; m.renderOrder = 4; ray.push({ m, t: 0, a: new T.Vector3(), b: new T.Vector3() }); } }
    sc.add(arcM, ray[0].m, ray[1].m); if (gM) { sc.remove(gM); gM = null; }
  };
  M.vide = () => { arcs.length = projs.length = feux.length = 0; for (const r of ray) { r.t = 0; r.m.visible = false; } if (arcM) arcM.count = 0; };
  M.eclair = (pts, w = 1) => { for (let i = 0; i + 5 < pts.length; i += 3) arcs.push({ a: new T.Vector3(pts[i], pts[i + 1], pts[i + 2]), b: new T.Vector3(pts[i + 3], pts[i + 4], pts[i + 5]), t: 0.2, w }); };
  M.rayon = (i, a, b) => { const r = ray[i]; if (!r) return; r.a.copy(a); r.b.copy(b); r.t = 0.12; };
  const cT = new T.Color(); let nI = 0;
  function seg(p, q, w, k) { if (nI >= NA) return; o3.position.copy(p); o3.lookAt(q); const l = p.distanceTo(q); o3.scale.set(w, w, l); o3.updateMatrix(); arcM.setMatrixAt(nI, o3.matrix); arcM.setColorAt(nI, cT.setRGB(1.2 * k, 3.2 * k, 6 * k)); nI++; }
  function trace(p, q, w, k, br) {
    const l = p.distanceTo(q), n = Math.round(cl(l * 1.5, 4, 13)); let u = p.clone(); const am = Math.min(0.3, l * 0.06);
    for (let i = 1; i <= n; i++) { const v = p.clone().lerp(q, i / n); if (i < n) v.add(d_.set((R() - 0.5) * am * 2, (R() - 0.5) * am * 2, (R() - 0.5) * am * 2)); seg(u, v, w * (0.6 + R() * 0.8), k); if (br && i < n && R() < 0.35) trace(v, d_.copy(v).add(c_.set((R() - 0.5) * 1.1, (R() - 0.5) * 0.9, (R() - 0.5) * 1.1)).clone(), w * 0.5, k * 0.7, false); u = v; }
  }
  const pA = () => DJ.GFX.fx && DJ.GFX.fx.add, pL = () => DJ.GFX.fx && DJ.GFX.fx.alpha;
  const flamme = (x, y, z, s, vy = 1.6) => { const F = DJ.GFX.fx && DJ.GFX.fx.feu; if (F) { const f = Math.floor(R() * 8); F.emit(0, x, y + s * 0.42, z, s * 0.85, s * 1.15, 0.3 + R() * 0.22, { vy: vy * 0.35, f0: f, f1: f + 7, rot: (R() - 0.5) * 0.25, c: [1.25, 0.95, 0.75], ent: 0.22 }); } };
  const braise = (x, y, z) => { const F = pA(); if (F) F.emit(x, y, z, (R() - 0.5) * 1.2, 1.5 + R() * 2, (R() - 0.5) * 1.2, 0.5 + R() * 0.6, 0.028, 0.008, 4, 1.6, 0.4, 1, 0.8, -0.8); };
  const fumee = (x, y, z, s) => { const F = DJ.GFX.fx && DJ.GFX.fx.feu; if (F) F.emit(2, x, y, z, s, s * 2.4, 1.3 + R() * 0.7, { vy: 0.9, rot: R() * 6.28, c: [0.2, 0.18, 0.17], a: 0.42, ent: 0.25 }); };

  M.projectile = function (m) { // guêpes ou boule de feu, identiques sur les deux téléphones ; seul l'hôte décide des touches
    if (m.g === 'feu') projs.push({ id: m.id, g: 'feu', p: new T.Vector3(...m.p), v: new T.Vector3(...m.v), t: 0, by: m.by, d: m.d });
    else for (let i = 0; i < m.n; i++) { const a = i * 1.7 + m.id, e = 0.26; projs.push({ id: m.id, i, g: 'guepe', p: new T.Vector3(...m.p), v: new T.Vector3(m.v[0] + Math.cos(a) * e * 9, m.v[1] + Math.sin(a) * e * 7 + 1, m.v[2] + Math.sin(a * 1.3) * e * 9), t: 0, by: m.by, d: m.d, ph: a * 3, yaw: 0 }); }
  };
  M.finProj = (id, i) => { const k = projs.findIndex((p) => p.id === id && (i == null || p.i === i)); if (k >= 0) projs.splice(k, 1); };
  M.brasier = function (m) {
    const P = X.P(), d = Math.hypot(P.x - m.x, P.z - m.z), F = pA(); M.finProj(m.id); feux.push({ x: m.x, y: m.y, z: m.z, t: 0, d: 4.2, by: m.by, tk: 0, r: 2, s: m.sol });
DJ.GFX.fx.feu.emit(1, m.x, m.h + 0.35, m.z, 1.7, 3.4, 0.7, { rot: R() * 6.28, vy: 0.6, c: [2.8, 2.3, 2], ent: 0.02 }); if (F) for (let i = 0; i < 26; i++) { const a = R() * 6.28, v = 3 + R() * 6; F.emit(m.x, m.h, m.z, Math.cos(a) * v, R() * 6, Math.sin(a) * v, 0.4 + R() * 0.5, 0.05, 0.01, 4, 1.8, 0.5, 1, 1, 8); } for (let i = 0; i < 3; i++) fumee(m.x + (R() - 0.5), m.h + 0.4, m.z + (R() - 0.5), 1.2);
    DJ.GFX.flash(a_.set(m.x, m.h + 0.4, m.z), 0xff8020, 70, 13, 0.4); if (m.sol) DJ.GFX.scorchAt(a_.set(m.x, m.y + 0.03, m.z)); DJ.GFX.shake(cl(0.7 - d / 12, 0, 0.6)); DJ.AU.brasier(d);
  };
  function cible(p, vise) { let b = null, bd = 1e9; for (const e of X.ennemis()) { if (e.dead || e.friendly) continue; const v = X.volumes(e)[0], y = e.K.veh || e.K.fly ? v[0] : 1.25 * e.s, dx = e.x - p.x, dy = y - p.y, dz = e.z - p.z, d = Math.hypot(dx, dy, dz); if (d > 24) continue; const c = (dx * vise.x + dy * vise.y + dz * vise.z) / (d * (vise.length() || 1)); const s = d * (1.7 - c); if (s < bd && X.voit(p.x, p.y, p.z, e.x, y, e.z)) { bd = s; b = { e, y }; } } return b; }
  function simProjs(dt) {
    let n = 0;
    for (let k = projs.length - 1; k >= 0; k--) {
      const q = projs[k]; q.t += dt; let fin = false;
      if (q.g === 'feu') {
        const s = 2; for (let j = 0; j < s && !fin; j++) {
          const h = dt / s; q.v.y -= 5 * h; const l = q.v.length() * h; c_.copy(q.v).normalize(); const w = X.rayon(q.p.x, q.p.y, q.p.z, c_.x, c_.y, c_.z, l + 0.1);
          if (w < l + 0.08) { q.p.addScaledVector(c_, Math.max(0, w - 0.06)); fin = true; } else q.p.addScaledVector(q.v, h); if (q.p.y < 0.08 && !X.libre()) { q.p.y = 0.08; fin = true; }
          for (const e of X.ennemis()) if (!e.dead && !e.friendly) for (const v of X.volumes(e)) if (Math.hypot(e.x - q.p.x, v[0] - q.p.y, e.z - q.p.z) < v[1] + 0.22) { fin = true; q.e = e; }
        }
        { const F = DJ.GFX.fx.feu; F.emit(1, q.p.x, q.p.y, q.p.z, 0.62, 0.3, 0.17, { rot: R() * 6.28, f0: 1, f1: 7, c: [3, 2.5, 2.2], ent: 0.01 }); if (R() < dt * 60) braise(q.p.x, q.p.y, q.p.z); } if (R() < dt * 25) fumee(q.p.x, q.p.y, q.p.z, 0.3);
        q.lt = (q.lt || 0) - dt; if (q.lt <= 0) { q.lt = 0.08; DJ.GFX.flash(q.p, 0xff8020, 26, 8, 0.14); }
        if (fin || q.t > 4) { if (X.hote()) X.impactFeu(q); if (X.hote() || q.t > 1.2 + 4 * !fin) projs.splice(k, 1); else q.v.set(0, 0, 0); }
        continue;
      }
      // guêpe : vol en zigzag vers la cible la plus proche de sa route
      q.ct = (q.ct || 0) - dt; if (q.ct <= 0 || !q.c || q.c.e.dead) { q.c = cible(q.p, q.v); q.ct = 0.25; }
      const vmax = 11.5; if (q.c) { const e = q.c.e; c_.set(e.x - q.p.x, q.c.y - q.p.y, e.z - q.p.z); const D = c_.length(); c_.normalize().multiplyScalar(vmax); q.v.lerp(c_, Math.min(1, dt * (q.t < 0.18 ? 1 : D < 3 ? 11 : 5))); if (D < 0.55) { fin = true; if (X.hote()) X.piqure(q, e); DJ.GORE && DJ.GORE.touche(q.p, c_.normalize(), 0.2, false); } } else q.v.multiplyScalar(1 - dt * 0.6);
      const zz = Math.min(1, q.t * 3) * 2.4; a_.set(Math.sin(q.t * 23 + q.ph) * zz, Math.sin(q.t * 29 + q.ph * 2) * zz * 0.8, Math.cos(q.t * 21 + q.ph) * zz).add(q.v); const l = a_.length() * dt; c_.copy(a_).normalize(); const w = X.rayon(q.p.x, q.p.y, q.p.z, c_.x, c_.y, c_.z, l + 0.2); if (w < l + 0.12) { const N = X.normale(); const r = q.v.x * N.x + q.v.y * N.y + q.v.z * N.z; q.v.x -= 1.7 * r * N.x; q.v.y -= 1.7 * r * N.y; q.v.z -= 1.7 * r * N.z; } else q.p.addScaledVector(a_, dt); if (q.p.y < 0.15 && !X.libre()) { q.p.y = 0.15; q.v.y = Math.abs(q.v.y); }
      q.bz = (q.bz || R() * 0.2) - dt; if (q.bz <= 0) { q.bz = 0.2; const P = X.P(), d = Math.hypot(P.x - q.p.x, P.z - q.p.z); if (d < 9) DJ.AU.guepe(d); }
      if (fin || q.t > 3.6) { projs.splice(k, 1); continue; }
      const g = guepes(); if (g && n < 40) { o3.position.copy(q.p); o3.lookAt(c_.copy(q.p).sub(q.v)); o3.scale.setScalar(2.4); o3.rotateZ(Math.sin(q.t * 30 + q.ph) * 0.35); o3.updateMatrix(); g.setMatrixAt(n++, o3.matrix); }
      const F = pA(); if (F && R() < dt * 30) F.emit(q.p.x, q.p.y, q.p.z, 0, 0, 0, 0.22, 0.07, 0.01, 1.8, 1.1, 0.15, 0.7, 1, 0);
    }
    if (gM) { gM.count = n; gM.instanceMatrix.needsUpdate = true; }
  }
  function guepes() { if (gM) return gM; const o = DJ.MD.piece && DJ.MD.piece('ruche', 'guepe1'); if (!o) return null; const g = o.geometry.clone(), m = DJ.MD.matiere(o.material); gM = new T.InstancedMesh(g, m, 40); gM.frustumCulled = false; gM.count = 0; sc.add(gM); return gM; }
  function simFeux(dt) {
    for (let k = feux.length - 1; k >= 0; k--) {
      const f = feux[k]; f.t += dt; const v = cl((f.d - f.t) / 1.2, 0, 1); if (f.t > f.d) { feux.splice(k, 1); continue; }
      const nb = v * dt * 40; for (let i = 0; i < Math.floor(nb + R()); i++) { const a = R() * 6.28, r = Math.sqrt(R()) * f.r * 0.85; flamme(f.x + Math.cos(a) * r, f.y + 0.05, f.z + Math.sin(a) * r, (1.25 - r * 0.28) * (0.5 + v * 0.5), 1.2); } if (R() < dt * 14) braise(f.x + (R() - 0.5) * 2, f.y + 0.4, f.z + (R() - 0.5) * 2); if (R() < dt * 6) fumee(f.x + (R() - 0.5) * 2, f.y + 1.1, f.z + (R() - 0.5) * 2, 0.9);
      f.lt = (f.lt || 0) - dt; if (f.lt <= 0 && v > 0.2) { f.lt = 0.12; DJ.GFX.flash(a_.set(f.x, f.y + 0.7, f.z), 0xff7a20, (20 + R() * 9) * v, 9, 0.2); }
      f.tk -= dt; if (f.tk <= 0 && X.hote()) { f.tk = 0.3; X.brule(f); }
    }
  }
  M.etats = function (e, dt) { // ennemi en feu ou électrisé : effets visibles chez les deux joueurs
    if (e.feuT > 0) { e.feuT -= dt; const n = dt * 13; for (let i = 0; i < Math.floor(n + R()); i++) { const a = R() * 6.28; flamme(e.x + Math.cos(a) * 0.24, (e.dead ? 0.02 : 0.1) + R() * 1.1 * (e.dead ? 0.1 : 1), e.z + Math.sin(a) * 0.24, e.dead ? 0.6 : 0.85, 1.2); } }
    if (e.chocT > 0) { e.chocT -= dt; if (R() < dt * 26) { a_.set(e.x + (R() - 0.5) * 0.5, 0.4 + R() * 1.2, e.z + (R() - 0.5) * 0.5); b_.set(e.x + (R() - 0.5) * 0.7, 0.3 + R() * 1.4, e.z + (R() - 0.5) * 0.7); if (e.dead) a_.y = b_.y = 0.15 + R() * 0.2; arcs.push({ a: a_.clone(), b: b_.clone(), t: 0.06, w: 0.5 }); } }
  };
  M.maj = function (dt, camera) {
    if (!sc) return; simProjs(dt); simFeux(dt); nI = 0;
    for (let k = arcs.length - 1; k >= 0; k--) { const a = arcs[k]; a.t -= dt; if (a.t <= 0) { arcs.splice(k, 1); continue; } trace(a.a, a.b, 0.018 * a.w, cl(a.t / 0.12, 0.15, 1), a.w >= 1); if (a.w >= 1) trace(a.a, a.b, 0.009, 0.6, false); }
    arcM.count = nI; if (nI) { arcM.instanceMatrix.needsUpdate = true; arcM.instanceColor.needsUpdate = true; }
    for (const r of ray) { r.t -= dt; const on = r.t > 0; r.m.visible = on; if (!on) continue; a_.subVectors(r.b, r.a); const l = a_.length(); a_.normalize(); b_.subVectors(camera.position, r.a); c_.crossVectors(a_, b_).normalize(); const w = 0.13 + 0.035 * Math.sin(performance.now() / 23) + R() * 0.02; b_.crossVectors(c_, a_); r.m.matrix.makeBasis(c_.multiplyScalar(w), a_.multiplyScalar(l), b_).setPosition(r.a); r.m.matrixWorldNeedsUpdate = true; r.m.material.opacity = cl(r.t / 0.06, 0, 1); }
  };
  M.brulure = (p, n) => { const F = pA(); if (F) for (let i = 0; i < 3; i++) F.emit(p.x, p.y, p.z, n.x * 1.5 + (R() - 0.5) * 2.4, n.y * 1.5 + R() * 2, n.z * 1.5 + (R() - 0.5) * 2.4, 0.18 + R() * 0.2, 0.09, 0.01, 3, 0.7, 0.2, 1, 1, 5); if (R() < 0.3) fumee(p.x, p.y, p.z, 0.18); };
  if (DJ.AU) M.sons(DJ.AU, DJ.AU.GUN);
})();
