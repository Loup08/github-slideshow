/* DOUBLE JEU — moteur : textures procédurales, modèles, construction des niveaux, collisions, tirs. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE;
  const CELL = 2.5;
  DJ.CELL = CELL;

  /* ------------------------------------------------------------ textures */
  const texCache = {};
  function canvasTex(key, draw, size = 256) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    draw(x, size);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    texCache[key] = t;
    return t;
  }
  function speck(x, s, n, rgb, a) {
    for (let i = 0; i < n; i++) {
      x.fillStyle = `rgba(${rgb},${Math.random() * a})`;
      const r = 1 + Math.random() * 2.5;
      x.fillRect(Math.random() * s, Math.random() * s, r, r);
    }
  }
  function grid(x, s, n, col, w) {
    x.fillStyle = col;
    for (let i = 0; i <= n; i++) {
      const p = (i * s) / n;
      x.fillRect(p - w / 2, 0, w, s);
      x.fillRect(0, p - w / 2, s, w);
    }
  }
  const TEX = {
    asphalt(x, s) { x.fillStyle = '#2a2c30'; x.fillRect(0, 0, s, s); speck(x, s, 2500, '0,0,0', 0.35); speck(x, s, 1200, '200,200,210', 0.12); x.fillStyle = 'rgba(230,200,60,.28)'; x.fillRect(s / 2 - 3, 0, 6, s * 0.4); },
    concrete(x, s) { x.fillStyle = '#77787a'; x.fillRect(0, 0, s, s); speck(x, s, 3000, '0,0,0', 0.18); speck(x, s, 1500, '255,255,255', 0.1); grid(x, s, 2, 'rgba(0,0,0,.25)', 3); },
    container(x, s) { x.fillStyle = '#d9d9d9'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 21) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(i, 0, 7, s); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(i + 9, 0, 4, s); } x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, s, 10); x.fillRect(0, s - 10, s, 10); speck(x, s, 700, '120,60,20', 0.35); },
    brick(x, s) { x.fillStyle = '#5a5248'; x.fillRect(0, 0, s, s); const bh = s / 8, bw = s / 4; for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const o = r % 2 ? bw / 2 : 0; const v = 120 + Math.random() * 50; x.fillStyle = `rgb(${v + 30},${v * 0.55},${v * 0.42})`; x.fillRect(c * bw + o + 2, r * bh + 2, bw - 4, bh - 4); } speck(x, s, 1200, '0,0,0', 0.2); },
    tiles(x, s) { x.fillStyle = '#cfc6b4'; x.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = '#8f7f68'; x.fillRect(i * s / 4, j * s / 4, s / 4, s / 4); } grid(x, s, 4, 'rgba(40,30,20,.5)', 2); speck(x, s, 800, '0,0,0', 0.08); },
    marble(x, s) { x.fillStyle = '#e9e5dc'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(120,110,100,.35)'; for (let i = 0; i < 9; i++) { x.lineWidth = Math.random() * 2 + 0.5; x.beginPath(); let px = Math.random() * s, py = 0; x.moveTo(px, py); while (py < s) { px += (Math.random() - 0.5) * 40; py += 20; x.lineTo(px, py); } x.stroke(); } grid(x, s, 2, 'rgba(90,80,70,.35)', 2); },
    stone(x, s) { x.fillStyle = '#c8b898'; x.fillRect(0, 0, s, s); const bh = s / 4; for (let r = 0; r < 4; r++) { const o = r % 2 ? s / 4 : 0; for (let c = -1; c < 3; c++) { const v = Math.random() * 18; x.fillStyle = `rgb(${196 + v},${180 + v},${150 + v})`; x.fillRect(c * s / 2 + o + 2, r * bh + 2, s / 2 - 4, bh - 4); } } speck(x, s, 1500, '90,70,40', 0.15); x.fillStyle = 'rgba(80,60,30,.35)'; x.fillRect(0, s - 26, s, 26); },
    plaster(x, s) { x.fillStyle = '#e4dfd2'; x.fillRect(0, 0, s, s); speck(x, s, 1200, '0,0,0', 0.05); grid(x, s, 1, 'rgba(0,0,0,.18)', 4); },
    ceilmetal(x, s) { x.fillStyle = '#3a3e44'; x.fillRect(0, 0, s, s); grid(x, s, 4, 'rgba(0,0,0,.5)', 3); speck(x, s, 800, '255,255,255', 0.05); },
    ceildark(x, s) { x.fillStyle = '#1d1219'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(220,170,60,.5)'; x.lineWidth = 3; x.strokeRect(20, 20, s - 40, s - 40); x.strokeRect(50, 50, s - 100, s - 100); },
    wood(x, s) { for (let i = 0; i < 8; i++) { const v = 70 + Math.random() * 25; x.fillStyle = `rgb(${v + 30},${v * 0.6},${v * 0.35})`; x.fillRect(0, i * s / 8, s, s / 8); } speck(x, s, 1500, '0,0,0', 0.15); grid(x, s, 8, 'rgba(0,0,0,.3)', 1); },
    parquet(x, s) { const n = 8; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 120 + Math.random() * 40; x.fillStyle = `rgb(${v + 40},${v * 0.7},${v * 0.4})`; if ((i + j) % 2) x.fillRect(i * s / n, j * s / n, s / n, s / n / 2), x.fillRect(i * s / n, j * s / n + s / n / 2, s / n, s / n / 2); else x.fillRect(i * s / n, j * s / n, s / n, s / n); } grid(x, s, n, 'rgba(40,20,10,.35)', 1.5); },
    carpet(x, s) { x.fillStyle = '#7a0f22'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(230,180,70,.6)'; x.lineWidth = 3; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const cx = i * s / 2 + s / 4, cy = j * s / 2 + s / 4; x.beginPath(); x.moveTo(cx, cy - 40); x.lineTo(cx + 40, cy); x.lineTo(cx, cy + 40); x.lineTo(cx - 40, cy); x.closePath(); x.stroke(); x.fillStyle = 'rgba(20,0,10,.6)'; x.fillRect(cx - 6, cy - 6, 12, 12); } speck(x, s, 2500, '0,0,0', 0.2); },
    wallpaper(x, s) { x.fillStyle = '#3c0d1e'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 32) { x.fillStyle = 'rgba(210,160,60,.35)'; x.fillRect(i, 0, 4, s); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i + 12, 0, 10, s); } x.fillStyle = '#1a0610'; x.fillRect(0, s - 50, s, 50); x.fillStyle = 'rgba(220,170,70,.8)'; x.fillRect(0, s - 54, s, 4); },
    goldwall(x, s) { x.fillStyle = '#6b5420'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 16) { x.fillStyle = 'rgba(255,220,120,.25)'; x.fillRect(i, 0, 2, s); x.fillRect(0, i, s, 2); } },
    gallery(x, s) { x.fillStyle = '#ece7dc'; x.fillRect(0, 0, s, s); speck(x, s, 600, '0,0,0', 0.05); x.fillStyle = '#5d4630'; x.fillRect(0, s - 22, s, 22); x.fillStyle = '#b9a98c'; x.fillRect(0, 30, s, 3); },
    redwall(x, s) { x.fillStyle = '#7a1e22'; x.fillRect(0, 0, s, s); speck(x, s, 1200, '0,0,0', 0.12); x.fillStyle = '#3a2416'; x.fillRect(0, s - 22, s, 22); x.fillStyle = 'rgba(230,190,110,.7)'; x.fillRect(0, 30, s, 3); },
    tech(x, s) { x.fillStyle = '#20262e'; x.fillRect(0, 0, s, s); grid(x, s, 2, 'rgba(0,0,0,.6)', 4); for (let i = 0; i < 14; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(60,200,255,.8)' : 'rgba(80,255,160,.7)'; x.fillRect(Math.random() * s, Math.random() * s, 4, 2); } x.fillStyle = 'rgba(60,200,255,.35)'; x.fillRect(0, s * 0.62, s, 3); },
    grate(x, s) { x.fillStyle = '#2d3238'; x.fillRect(0, 0, s, s); x.fillStyle = '#151a1f'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) x.fillRect(i * 16 + 3, j * 16 + 3, 10, 10); grid(x, s, 2, 'rgba(255,255,255,.08)', 4); },
    stucco(x, s) { x.fillStyle = '#e3d2b0'; x.fillRect(0, 0, s, s); speck(x, s, 3000, '120,90,50', 0.1); x.fillStyle = '#9a7a52'; x.fillRect(0, s - 18, s, 18); },
    hedge(x, s) { x.fillStyle = '#1f4a22'; x.fillRect(0, 0, s, s); for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(${40 + Math.random() * 40},${100 + Math.random() * 70},${40},.7)`; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 0, 7); x.fill(); } },
    paving(x, s) { x.fillStyle = '#8c8577'; x.fillRect(0, 0, s, s); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const v = Math.random() * 25; x.fillStyle = `rgb(${130 + v},${124 + v},${110 + v})`; x.fillRect(i * s / 6 + 2, j * s / 6 + 2, s / 6 - 4, s / 6 - 4); } speck(x, s, 800, '0,0,0', 0.2); },
    crate(x, s) { x.fillStyle = '#8a6237'; x.fillRect(0, 0, s, s); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, i * s / 6, s, 3); } x.strokeStyle = '#5a3c1e'; x.lineWidth = 16; x.strokeRect(8, 8, s - 16, s - 16); x.beginPath(); x.moveTo(8, 8); x.lineTo(s - 8, s - 8); x.stroke(); },
    vault(x, s) { const g = x.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2); g.addColorStop(0, '#9aa3ad'); g.addColorStop(1, '#4a525b'); x.fillStyle = g; x.fillRect(0, 0, s, s); x.strokeStyle = '#2a3038'; x.lineWidth = 8; x.beginPath(); x.arc(s / 2, s / 2, s * 0.38, 0, 7); x.stroke(); x.lineWidth = 10; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; x.beginPath(); x.moveTo(s / 2, s / 2); x.lineTo(s / 2 + Math.cos(a) * s * 0.22, s / 2 + Math.sin(a) * s * 0.22); x.stroke(); } },
    doorwood(x, s) { x.fillStyle = '#5b3a22'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 6; x.strokeRect(30, 20, s - 60, s * 0.4); x.strokeRect(30, s * 0.5, s - 60, s * 0.42); x.fillStyle = '#d8b25a'; x.fillRect(s - 50, s * 0.48, 14, 10); },
    doormetal(x, s) { x.fillStyle = '#596068'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 32) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, i, s, 4); } x.fillStyle = '#e8b020'; for (let i = -s; i < s; i += 40) { x.save(); x.beginPath(); x.rect(0, s - 30, s, 30); x.clip(); x.fillRect(i, s - 30, 20, 30); x.restore(); } },
    doorgold(x, s) { x.fillStyle = '#2a1018'; x.fillRect(0, 0, s, s); x.strokeStyle = '#d8a840'; x.lineWidth = 6; x.strokeRect(24, 20, s - 48, s - 40); x.strokeRect(48, 44, s - 96, s - 88); },
    gate(x, s) { x.clearRect(0, 0, s, s); x.fillStyle = '#3a3f45'; for (let i = 8; i < s; i += 28) x.fillRect(i, 0, 10, s); x.fillRect(0, 10, s, 14); x.fillRect(0, s - 24, s, 14); x.fillRect(0, s / 2 - 7, s, 14); },
  };
  function tex(name) { return canvasTex(name, TEX[name] || TEX.concrete); }

  const matCache = {};
  function mat(key, make) { return matCache[key] || (matCache[key] = make()); }
  const lam = (o) => new T.MeshLambertMaterial(o);
  const col = (c, e) => mat('c' + c + '_' + (e || 0), () => lam({ color: c, emissive: e || 0 }));
  const glow = (c) => mat('g' + c, () => new T.MeshBasicMaterial({ color: c }));
  const box = (w, h, d) => mat('box' + w + '_' + h + '_' + d, () => new T.BoxGeometry(w, h, d));

  function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    if (parent) parent.add(o);
    return o;
  }

  /* ------------------------------------------------------------ petites images (tableaux, étiquettes) */
  function paintingTex(seed) {
    return canvasTex('paint' + seed, (x, s) => {
      const pal = [['#1d3557', '#e63946', '#f1faee'], ['#264653', '#e9c46a', '#f4a261'], ['#2b2d42', '#8d99ae', '#ef233c'], ['#3d2b1f', '#c49a6c', '#f2e3c6']][seed % 4];
      x.fillStyle = pal[0]; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 9; i++) { x.fillStyle = pal[i % 3]; x.globalAlpha = 0.7; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 20 + Math.random() * 60, 0, 7); x.fill(); }
      x.globalAlpha = 1; x.strokeStyle = '#c9a23a'; x.lineWidth = 18; x.strokeRect(0, 0, s, s);
    }, 128);
  }
  function labelTex(text, color) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.font = '700 38px "Archivo Black", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 8; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(text, 128, 34); x.fillStyle = color; x.fillText(text, 128, 34);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  /* ------------------------------------------------------------ personnages */
  const LOOKS = {
    nox: { body: 0xb3261e, legs: 0x1c1c22, head: 0xc99778, hat: 0x7a1a14, mask: 0x111111, hood: true },
    vega: { body: 0x1f5fbf, legs: 0x23262e, head: 0xb98466, hat: 0x111111, cap: true, goggles: true },
    g: { body: 0x2a3550, legs: 0x1a1f2c, head: 0xc49274, hat: 0x1a2238, cap: true },
    h: { body: 0x1b1d20, legs: 0x15171a, head: 0x2a2d31, hat: 0x2a2d31, helmet: true, big: 1.12 },
    B: { body: 0xeeeadf, legs: 0xdcd6c8, head: 0xd2a284, hat: 0xc0c0c0, hair: true, big: 1.18 },
  };
  function makeHuman(lookKey) {
    const L = LOOKS[lookKey];
    const g = new T.Group();
    const s = L.big || 1;
    const bodyM = lam({ color: L.body });
    const legM = col(L.legs), headM = col(L.head), hatM = col(L.hat);
    const legs = [];
    for (const sx of [-0.13, 0.13]) {
      const hip = new T.Group(); hip.position.set(sx * s, 0.82 * s, 0); g.add(hip);
      mesh(box(0.2 * s, 0.82 * s, 0.24 * s), legM, 0, -0.41 * s, 0, hip);
      legs.push(hip);
    }
    const torso = mesh(box(0.52 * s, 0.62 * s, 0.3 * s), bodyM, 0, 1.13 * s, 0, g);
    const head = mesh(box(0.3 * s, 0.32 * s, 0.3 * s), headM, 0, 1.62 * s, 0, g);
    if (L.hood) { mesh(box(0.36 * s, 0.2 * s, 0.36 * s), bodyM, 0, 1.76 * s, 0.02, g); mesh(box(0.31 * s, 0.13 * s, 0.05), col(L.mask), 0, 1.56 * s, -0.16 * s, g); }
    if (L.cap) { mesh(box(0.33 * s, 0.1 * s, 0.33 * s), hatM, 0, 1.8 * s, 0, g); mesh(box(0.3 * s, 0.04 * s, 0.18 * s), hatM, 0, 1.77 * s, -0.2 * s, g); }
    if (L.goggles) mesh(box(0.32 * s, 0.07 * s, 0.05), glow(0x33e0ff), 0, 1.66 * s, -0.16 * s, g);
    if (L.helmet) { mesh(box(0.36 * s, 0.16 * s, 0.36 * s), hatM, 0, 1.8 * s, 0, g); mesh(box(0.3 * s, 0.08 * s, 0.05), glow(0xff3030), 0, 1.65 * s, -0.16 * s, g); }
    if (L.hair) { mesh(box(0.32 * s, 0.08 * s, 0.32 * s), hatM, 0, 1.8 * s, 0.01, g); mesh(box(0.06, 0.06, 0.06), glow(0xffd24a), 0.12 * s, 1.2 * s, -0.16 * s, g); }
    const arms = new T.Group(); arms.position.set(0, 1.32 * s, 0); g.add(arms);
    mesh(box(0.14 * s, 0.14 * s, 0.5 * s), bodyM, -0.2 * s, -0.08, -0.22 * s, arms);
    mesh(box(0.14 * s, 0.14 * s, 0.5 * s), bodyM, 0.2 * s, -0.08, -0.22 * s, arms);
    mesh(box(0.08, 0.14, 0.5), col(0x111111), 0.06 * s, -0.04, -0.52 * s, arms);
    const flash = mesh(box(0.16, 0.16, 0.16), glow(0xffd060), 0.06 * s, -0.02, -0.82 * s, arms);
    flash.visible = false;
    // ombre
    const sh = mesh(mat('shadowG', () => new T.CircleGeometry(0.45, 12)), mat('shadowM', () => new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false })), 0, 0.02, 0, g);
    sh.rotation.x = -Math.PI / 2;
    g.userData = { legs, torso, head, arms, flash, bodyM, phase: 0, flashT: 0, hurtT: 0 };
    return g;
  }
  function animHuman(g, dt, moving, dead, deadT) {
    const u = g.userData;
    if (dead) {
      const k = Math.min(1, deadT * 3);
      g.rotation.x = -k * Math.PI / 2 * 0.98;
      g.position.y = -k * 0.1 + 0.15 * k;
      return;
    }
    u.phase += dt * (moving ? 9 : 0);
    const sw = moving ? Math.sin(u.phase) * 0.6 : 0;
    u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
    u.arms.rotation.x = moving ? Math.sin(u.phase * 2) * 0.03 : 0;
    if (u.flashT > 0) { u.flashT -= dt; u.flash.visible = true; } else u.flash.visible = false;
    if (u.hurtT > 0) { u.hurtT -= dt; u.bodyM.emissive.setHex(0x880000); } else u.bodyM.emissive.setHex(0);
  }

  /* ------------------------------------------------------------ modèles d'objets */
  function model(kind, th) {
    const g = new T.Group();
    switch (kind) {
      case 'crate': {
        const t = mat('crateM', () => lam({ map: tex('crate') }));
        mesh(box(CELL * 0.92, 1.6, CELL * 0.92), t, 0, 0.8, 0, g);
        break;
      }
      case 'desk':
        mesh(box(CELL * 0.95, 0.12, CELL * 0.7), col(0x5a3a20), 0, 0.95, 0, g);
        mesh(box(CELL * 0.9, 0.9, CELL * 0.6), col(0x3b2616), 0, 0.45, 0, g);
        break;
      case 'pillar':
        mesh(mat('pillG', () => new T.CylinderGeometry(0.55, 0.6, 6, 12)), mat('pillM', () => lam({ map: tex('marble') })), 0, 3, 0, g);
        break;
      case 'shelf':
        if (th && th.walls['#'].tex === 'tech') {
          mesh(box(CELL * 0.95, 2.4, CELL * 0.8), col(0x15191e), 0, 1.2, 0, g);
          for (let i = 0; i < 6; i++) mesh(box(CELL * 0.9, 0.05, 0.02), glow(i % 2 ? 0x33ddff : 0x44ff99), 0, 0.3 + i * 0.36, -CELL * 0.41, g);
          for (let i = 0; i < 6; i++) mesh(box(CELL * 0.9, 0.05, 0.02), glow(i % 2 ? 0x44ff99 : 0x33ddff), 0, 0.3 + i * 0.36, CELL * 0.41, g);
        } else {
          mesh(box(CELL * 0.95, 2.4, CELL * 0.6), col(0x4a3826), 0, 1.2, 0, g);
          for (let i = 0; i < 4; i++) mesh(box(CELL * 0.9, 0.35, CELL * 0.62), col([0x8a4a3a, 0x3a5a8a, 0xb09a6a, 0x5a7a4a][i]), 0, 0.35 + i * 0.55, 0, g);
        }
        break;
      case 'slot':
      case 'goldslot': {
        const gold = kind === 'goldslot';
        mesh(box(1.1, 1.8, 1.0), col(gold ? 0xc9a227 : 0x5a1030, gold ? 0x3a2a00 : 0), 0, 0.9, 0, g);
        mesh(box(0.8, 0.6, 0.05), glow(gold ? 0xfff0a0 : [0xff4fd8, 0x4ff0ff, 0xffe04f][Math.floor(Math.random() * 3)]), 0, 1.3, -0.52, g);
        mesh(box(0.08, 0.5, 0.08), col(0xdddddd), 0.62, 1.2, 0, g);
        break;
      }
      case 'roulette':
        mesh(box(CELL * 0.98, 0.9, CELL * 0.9), col(0x2c1a10), 0, 0.45, 0, g);
        mesh(box(CELL * 0.9, 0.06, CELL * 0.82), col(0x0f6a35), 0, 0.92, 0, g);
        mesh(mat('roulG', () => new T.CylinderGeometry(0.45, 0.45, 0.1, 16)), col(0x8a5a20), 0, 1.0, 0, g);
        break;
      case 'car': {
        const c = [0x8a1c1c, 0x1c3a8a, 0x222222, 0xcfcfcf][Math.floor(Math.random() * 4)];
        mesh(box(CELL * 0.95, 0.8, CELL * 0.95), col(c), 0, 0.55, 0, g);
        mesh(box(CELL * 0.75, 0.55, CELL * 0.6), col(0x223040), 0, 1.2, 0, g);
        break;
      }
      case 'van':
        mesh(box(CELL * 0.98, 2.3, CELL * 0.98), col(0xdedede), 0, 1.2, 0, g);
        mesh(box(CELL * 0.99, 0.5, CELL * 0.3), col(0x223040), 0, 1.7, 0, g);
        break;
      case 'palm': {
        mesh(mat('trunkG', () => new T.CylinderGeometry(0.18, 0.28, 5, 7)), col(0x6b4a2a), 0, 2.5, 0, g);
        for (let i = 0; i < 6; i++) { const l = mesh(box(0.5, 0.08, 2.2), col(0x2f7a32), 0, 5, 0, g); l.rotation.y = (i * Math.PI) / 3; l.rotation.x = 0.35; l.translateZ(1); }
        break;
      }
      case 'statue':
        mesh(box(0.9, 0.8, 0.9), col(0xd8d4cc), 0, 0.4, 0, g);
        mesh(box(0.5, 1.2, 0.4), col(0xe8e4dc), 0, 1.4, 0, g);
        mesh(box(0.32, 0.32, 0.32), col(0xe8e4dc), 0, 2.15, 0, g);
        break;
      case 'sarcophagus':
        mesh(box(CELL * 0.6, 1.1, CELL * 0.95), col(0xc9a23a, 0x201500), 0, 0.55, 0, g);
        mesh(box(CELL * 0.5, 0.1, CELL * 0.85), col(0x1a4a8a), 0, 1.12, 0, g);
        break;
      case 'console':
        mesh(box(1.0, 1.0, 0.8), col(0x2a2f36), 0, 0.5, 0, g);
        break;
      default:
        mesh(box(1, 1, 1), col(0x888888), 0, 0.5, 0, g);
    }
    return g;
  }

  function itemModel(kind) {
    const g = new T.Group();
    switch (kind) {
      case 'card': mesh(box(0.5, 0.04, 0.32), col(0x2f8fff, 0x0a3070), 0, 0, 0, g); break;
      case 'book': mesh(box(0.5, 0.14, 0.38), col(0x5a2a10), 0, 0, 0, g); mesh(box(0.2, 0.15, 0.2), col(0xd8a838, 0x402800), 0, 0, 0, g); break;
      case 'chip': mesh(mat('chipG', () => new T.CylinderGeometry(0.22, 0.22, 0.06, 16)), col(0x111111, 0x101010), 0, 0, 0, g); mesh(mat('chipG2', () => new T.CylinderGeometry(0.12, 0.12, 0.07, 12)), col(0xd8a838, 0x302000), 0, 0, 0, g); break;
      case 'diamond': mesh(mat('diaG', () => new T.OctahedronGeometry(0.32)), mat('diaM', () => new T.MeshLambertMaterial({ color: 0x66ccff, emissive: 0x1a5aaa })), 0, 0, 0, g); break;
      case 'key': mesh(box(0.5, 0.08, 0.1), col(0xe0b030, 0x503800), 0, 0, 0, g); mesh(mat('ringG', () => new T.TorusGeometry(0.12, 0.04, 6, 12)), col(0xe0b030, 0x503800), -0.3, 0, 0, g); break;
      case 'duck': {
        const gm = mat('duckM', () => new T.MeshLambertMaterial({ color: 0xffc928, emissive: 0x7a4a00 }));
        mesh(mat('duckB', () => new T.SphereGeometry(0.26, 12, 8)), gm, 0, 0, 0, g).scale.set(1, 0.8, 1.25);
        mesh(mat('duckH', () => new T.SphereGeometry(0.16, 10, 8)), gm, 0, 0.24, -0.2, g);
        mesh(box(0.12, 0.05, 0.14), col(0xff7a00), 0, 0.22, -0.38, g);
        break;
      }
      case 'crate': mesh(box(0.8, 0.5, 0.5), col(0x3a4a2a), 0, 0, 0, g); mesh(box(0.82, 0.08, 0.52), col(0xd8b030), 0, 0.12, 0, g); break;
      case 'cash': mesh(box(0.42, 0.18, 0.26), col(0x3f9a4a, 0x0a2a0a), 0, 0, 0, g); mesh(box(0.1, 0.19, 0.27), col(0xe8e0c0), 0, 0, 0, g); break;
      case 'med': mesh(box(0.42, 0.3, 0.3), col(0xeeeeee), 0, 0, 0, g); mesh(box(0.3, 0.08, 0.31), glow(0xe02020), 0, 0, 0, g); mesh(box(0.08, 0.3, 0.31), glow(0xe02020), 0, 0, 0, g); break;
      case 'ammo': mesh(box(0.4, 0.26, 0.26), col(0x4a5a2a), 0, 0, 0, g); mesh(box(0.42, 0.06, 0.27), col(0xd8a020), 0, 0.06, 0, g); break;
      default: mesh(box(0.4, 0.4, 0.4), col(0xffffff), 0, 0, 0, g);
    }
    return g;
  }

  /* ------------------------------------------------------------ définitions globales des lettres */
  const GLOBAL = {
    d: { t: 'door' },
    $: { t: 'cash', v: 250 },
    '+': { t: 'med' },
    a: { t: 'ammo' },
    c: { t: 'block', h: 1.6, model: 'crate' },
    t: { t: 'block', h: 1.05, model: 'desk' },
    p: { t: 'block', h: 99, model: 'pillar' },
    s: { t: 'block', h: 2.4, model: 'shelf' },
    m: { t: 'block', h: 1.8, model: 'slot' },
    v: { t: 'block', h: 1.6, model: 'car' },
    r: { t: 'block', h: 1.0, model: 'roulette' },
    y: { t: 'block', h: 99, model: 'palm', thin: true },
    u: { t: 'block', h: 2.4, model: 'statue' },
    f: { t: 'deco', model: 'painting' },
    '~': { t: 'water' },
    '*': { t: 'lamp' },
    k: { t: 'checkpoint' },
    R: { t: 'spawner' },
    g: { t: 'enemy', kind: 'g' },
    h: { t: 'enemy', kind: 'h' },
    B: { t: 'enemy', kind: 'B', tag: 'boss' },
    1: { t: 'spawn', p: 0 },
    2: { t: 'spawn', p: 1 },
    L: { t: 'laser' },
  };
  const WALLS = '#=W';
  const FLOORS = '.,:';

  /* ------------------------------------------------------------ construction du niveau */
  function buildLevel(mi) {
    const M = DJ.MISSIONS[mi];
    const th = M.theme;
    const rows = M.map;
    const H = rows.length, W = rows[0].length;
    const wallH = th.wallH || 3.6;
    const ch = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? '#' : rows[z][x]);
    const L = {
      M, mi, th, W, H, ch, wallH,
      solid: new Float32Array(W * H),
      ents: [], enemies: [], spawns: [[], []], lamps: [], spawners: [], checkpoints: [], byLetter: {},
      group: new T.Group(), anim: [], lasers: [], cams: [], plates: [], zones: {},
    };
    const S = L.solid;
    const grp = L.group;
    const stat = new T.Group();
    const wallCells = { '#': [], '=': [], W: [], fake: [] };
    const floors = { '.': [], ',': [], ':': [] };
    const ceils = [];
    const isWall = (x, z) => WALLS.includes(ch(x, z)) || ch(x, z) === 'F' || ((M.legend[ch(x, z)] || {}).t === 'keypad');
    const floorOf = (x, z) => {
      const c = ch(x, z);
      if (FLOORS.includes(c)) return c;
      const cnt = { '.': 0, ',': 0, ':': 0 };
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const n = ch(x + dx, z + dz); if (FLOORS.includes(n)) cnt[n]++; }
      let best = th.out ? ':' : '.', bv = 0;
      for (const k in cnt) if (cnt[k] > bv) { bv = cnt[k]; best = k; }
      return best;
    };
    L.cx = (x) => (x + 0.5) * CELL;
    // direction d'un mur voisin (pour accrocher tableaux, caméras, claviers)
    L.wallDir = (x, z) => {
      for (const [dx, dz] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (isWall(x + dx, z + dz)) return [dx, dz];
      return [0, -1];
    };
    L.openDir = (x, z) => {
      for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = ch(x + dx, z + dz); if (!WALLS.includes(n)) return [dx, dz]; }
      return [0, 1];
    };

    for (let z = 0; z < H; z++) {
      for (let x = 0; x < W; x++) {
        const c = ch(x, z);
        const i = z * W + x;
        if (WALLS.includes(c)) { wallCells[c].push([x, z]); S[i] = 99; continue; }
        const fl = floorOf(x, z);
        if (c === '~') { S[i] = 0.25; } else floors[fl].push([x, z]);
        if (fl !== ':') ceils.push([x, z]);
        if (FLOORS.includes(c)) continue;
        const def = M.legend[c] || GLOBAL[c];
        if (!def) continue;
        const px = L.cx(x), pz = L.cx(z);
        switch (def.t) {
          case 'block': {
            S[i] = def.h;
            const m = model(def.model, th);
            m.position.set(px, 0, pz);
            stat.add(m);
            break;
          }
          case 'water': break;
          case 'lamp': L.lamps.push({ x: px, z: pz, y: fl === ':' ? 4.2 : wallH - 0.25, out: fl === ':' }); break;
          case 'checkpoint': L.checkpoints.push({ x: px, z: pz }); break;
          case 'spawner': L.spawners.push({ x: px, z: pz }); break;
          case 'spawn': L.spawns[def.p].push({ x: px, z: pz }); break;
          case 'enemy': L.enemies.push({ kind: def.kind, x: px, z: pz, tag: def.tag || null, drop: def.drop || (def.kind === 'B' && M.boss ? M.boss.drop : null) }); break;
          default: {
            const e = Object.assign({}, def, { zone: def.t === 'zone' ? def.id : undefined, id: L.ents.length, ch: c, cx: x, cz: z, x: px, z: pz, open: false, gone: false, on: false, p: 0, cnt: 0, shown: !def.showIf });
            L.ents.push(e);
            (L.byLetter[c] = L.byLetter[c] || []).push(e);
          }
        }
      }
    }
    // départs manquants
    if (!L.spawns[1].length) L.spawns[1] = L.spawns[0].map((s) => ({ x: s.x + 1, z: s.z }));

    /* --- murs (instanciés) */
    const addWalls = (cells, m, tints) => {
      if (!cells.length) return;
      const im = new T.InstancedMesh(box(CELL, wallH, CELL), m, cells.length);
      const o = new T.Object3D();
      const c = new T.Color();
      cells.forEach(([x, z], k) => {
        o.position.set(L.cx(x), wallH / 2, L.cx(z));
        o.updateMatrix();
        im.setMatrixAt(k, o.matrix);
        if (tints) { c.setHex(tints[(x * 7 + z * 13 + ((x / 4) | 0)) % tints.length]); im.setColorAt(k, c); }
      });
      grp.add(im);
    };
    const wd = th.walls['#'], wd2 = th.walls['='] || wd;
    addWalls(wallCells['#'], lam({ map: tex(wd.tex) }), wd.tints);
    addWalls(wallCells['='], lam({ map: tex(wd2.tex) }), wd2.tints);
    if (wallCells.W.length) {
      const gm = new T.MeshLambertMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.22, depthWrite: false });
      addWalls(wallCells.W, gm);
    }
    /* --- sols et plafonds */
    const addPlanes = (cells, m, y, up) => {
      if (!cells.length) return;
      const g = mat('plane', () => new T.PlaneGeometry(CELL, CELL));
      const im = new T.InstancedMesh(g, m, cells.length);
      const o = new T.Object3D();
      cells.forEach(([x, z], k) => {
        o.position.set(L.cx(x), y, L.cx(z));
        o.rotation.set(up ? -Math.PI / 2 : Math.PI / 2, 0, 0);
        o.updateMatrix();
        im.setMatrixAt(k, o.matrix);
      });
      grp.add(im);
    };
    addPlanes(floors['.'], lam({ map: tex(th.floor) }), 0, true);
    addPlanes(floors[','], lam({ map: tex(th.floor2) }), 0, true);
    addPlanes(floors[':'], lam({ map: tex(th.floorOut) }), 0, true);
    addPlanes(ceils, lam({ map: tex(th.ceil) }), wallH, false);
    // eau
    const water = [];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (ch(x, z) === '~') water.push([x, z]);
    if (water.length) {
      const wt = canvasTex('water', (x, s) => { x.fillStyle = '#0a2a44'; x.fillRect(0, 0, s, s); speck(x, s, 900, '120,200,255', 0.25); });
      const wm = new T.MeshLambertMaterial({ map: wt, emissive: 0x041828 });
      addPlanes(water, wm, -0.15, true);
      L.anim.push((dt) => { wt.offset.x += dt * 0.02; wt.offset.y += dt * 0.01; });
    }
    /* --- lampes (visuel) */
    const lampM = glow(th.lamp);
    for (const l of L.lamps) {
      if (l.out) {
        mesh(mat('poleG', () => new T.CylinderGeometry(0.08, 0.1, 4.4, 6)), col(0x30343a), l.x, 2.2, l.z, stat);
        mesh(box(0.7, 0.15, 0.4), lampM, l.x, 4.4, l.z, stat);
      } else mesh(box(0.9, 0.08, 0.9), lampM, l.x, wallH - 0.04, l.z, stat);
    }

    /* --- entités */
    for (const e of L.ents) buildEnt(L, e);
    grp.add(mergeStatic(stat));
    return L;
  }

  // fusionne tout le décor fixe : un seul appel de dessin par matériau (indispensable sur téléphone)
  function mergeStatic(src) {
    src.updateMatrixWorld(true);
    const buckets = new Map();
    src.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      let b = buckets.get(o.material);
      if (!b) buckets.set(o.material, (b = []));
      b.push(g);
    });
    const out = new T.Group();
    for (const [m, gs] of buckets) {
      const geo = new T.BufferGeometry();
      for (const n of ['position', 'normal', 'uv']) {
        if (!gs.every((g) => g.attributes[n])) continue;
        let len = 0;
        gs.forEach((g) => (len += g.attributes[n].array.length));
        const arr = new Float32Array(len);
        let off = 0;
        gs.forEach((g) => { arr.set(g.attributes[n].array, off); off += g.attributes[n].array.length; });
        geo.setAttribute(n, new T.BufferAttribute(arr, gs[0].attributes[n].itemSize));
      }
      geo.computeBoundingSphere();
      out.add(new T.Mesh(geo, m));
      gs.forEach((g) => g.dispose());
    }
    return out;
  }

  function buildEnt(L, e) {
    const grp = L.group, th = L.th, S = L.solid, W = L.W;
    const i = e.cz * W + e.cx;
    const wallH = L.wallH;
    const g = new T.Group();
    g.position.set(e.x, 0, e.z);
    grp.add(g);
    e.mesh = g;
    const [wx, wz] = L.wallDir(e.cx, e.cz);
    const faceWall = (o, off = CELL / 2 - 0.08) => { o.position.x += wx * off; o.position.z += wz * off; o.rotation.y = Math.atan2(-wx, -wz); };
    switch (e.t) {
      case 'door': {
        const ax = (WALLS.includes(L.ch(e.cx - 1, e.cz)) || L.ch(e.cx - 1, e.cz) === e.ch) && (WALLS.includes(L.ch(e.cx + 1, e.cz)) || L.ch(e.cx + 1, e.cz) === e.ch);
        e.axisX = ax;
        const kind = e.kind || th.door;
        const tk = kind === 'vault' ? 'vault' : kind === 'gate' ? 'gate' : kind === 'gold' ? 'doorgold' : kind === 'metal' ? 'doormetal' : 'doorwood';
        const m = mat('door' + tk, () => (tk === 'gate' ? lam({ map: tex(tk), transparent: true, alphaTest: 0.5, side: T.DoubleSide }) : lam({ map: tex(tk) })));
        const thick = kind === 'vault' ? 0.6 : 0.2;
        const p = mesh(ax ? box(CELL, wallH, thick) : box(thick, wallH, CELL), m, 0, wallH / 2, 0, g);
        e.panel = p;
        // sens d'ouverture : vers le mur voisin
        const left = ax ? WALLS.includes(L.ch(e.cx - 1, e.cz)) : WALLS.includes(L.ch(e.cx, e.cz - 1));
        e.slide = left ? -1 : 1;
        const locked = e.sig || e.need || e.flag || e.hack;
        if (locked) {
          const lm = new T.MeshBasicMaterial({ color: 0xff3030 });
          e.lamp = lm;
          const d = mesh(box(0.15, 0.15, 0.15), lm, 0, 2.3, 0, g);
          if (ax) d.position.z = thick / 2 + 0.06; else d.position.x = thick / 2 + 0.06;
          const d2 = d.clone(); if (ax) d2.position.z *= -1; else d2.position.x *= -1; g.add(d2);
          e.lampMeshes = [d, d2];
        }
        S[i] = 99;
        e.openK = 0;
        break;
      }
      case 'switch': {
        if (e.model === 'goldslot') {
          g.add(model('goldslot', th));
          S[i] = 1.8;
          e.light = new T.MeshBasicMaterial({ color: 0xffd040 });
          mesh(box(0.3, 0.1, 0.3), e.light, 0, 1.85, 0, g);
          break;
        }
        g.add(model('console', th));
        e.light = new T.MeshBasicMaterial({ color: 0xff3030 });
        mesh(box(0.5, 0.12, 0.5), e.light, 0, 1.06, 0, g);
        e.lever = new T.Group(); e.lever.position.set(0, 1.0, 0); g.add(e.lever);
        mesh(box(0.08, 0.6, 0.08), col(0xcccccc), 0, 0.3, 0, e.lever);
        mesh(box(0.18, 0.18, 0.18), col(0xd02020), 0, 0.6, 0, e.lever);
        e.lever.rotation.x = -0.6;
        S[i] = 1.05;
        break;
      }
      case 'term': {
        g.add(model('console', th));
        e.screen = new T.MeshBasicMaterial({ color: 0x1a6aff });
        const sc = mesh(box(0.8, 0.55, 0.06), e.screen, 0, 1.35, 0, g);
        sc.rotation.x = -0.3;
        const [ox, oz] = L.openDir(e.cx, e.cz);
        g.rotation.y = Math.atan2(-ox, -oz) + Math.PI;
        S[i] = 1.05;
        break;
      }
      case 'keypad': {
        const wm = lam({ map: tex(th.walls['#'].tex) });
        mesh(box(CELL, wallH, CELL), wm, 0, wallH / 2, 0, g);
        const [ox, oz] = L.openDir(e.cx, e.cz);
        e.screen = new T.MeshBasicMaterial({ color: 0xff3030 });
        const pnl = mesh(box(0.5, 0.7, 0.08), col(0x22262c), ox * (CELL / 2 + 0.04), 1.4, oz * (CELL / 2 + 0.04), g);
        pnl.rotation.y = Math.atan2(ox, oz);
        const scr = mesh(box(0.36, 0.14, 0.04), e.screen, ox * (CELL / 2 + 0.09), 1.6, oz * (CELL / 2 + 0.09), g);
        scr.rotation.y = pnl.rotation.y;
        S[i] = 99;
        break;
      }
      case 'clue': {
        if (e.model === 'painting') {
          const p = mesh(box(1.4, 1.0, 0.06), lam({ map: paintingTex(7) }), 0, 1.8, 0, g);
          faceWall(p); p.rotation.z = 0.08;
        } else {
          g.add(model('desk', th));
          if (e.model === 'pc') {
            mesh(box(0.6, 0.42, 0.06), new T.MeshBasicMaterial({ color: 0x5ad0ff }), 0, 1.3, 0, g);
            mesh(box(0.12, 0.25, 0.12), col(0x222222), 0, 1.1, 0.05, g);
          } else {
            const pa = mesh(box(0.42, 0.01, 0.55), new T.MeshBasicMaterial({ color: 0xfff6d0 }), 0.1, 1.03, 0, g);
            pa.rotation.y = 0.3;
          }
          S[i] = 1.05;
        }
        break;
      }
      case 'item':
      case 'egg':
      case 'cash':
      case 'med':
      case 'ammo': {
        if (e.container === 'sarcophagus') { g.add(model('sarcophagus', th)); S[i] = 1.15; break; }
        const k = e.t === 'egg' ? 'duck' : e.t === 'cash' ? 'cash' : e.t === 'med' ? 'med' : e.t === 'ammo' ? 'ammo' : e.model;
        const m = itemModel(k);
        m.position.y = e.t === 'item' || e.t === 'egg' ? 1.0 : 0.35;
        g.add(m);
        e.float = m;
        if (e.t === 'item' || e.t === 'egg') {
          const ring = mesh(mat('ringG2', () => new T.RingGeometry(0.35, 0.5, 20)), new T.MeshBasicMaterial({ color: e.t === 'egg' ? 0xffd040 : 0x40ffb0, transparent: true, opacity: 0.6, side: T.DoubleSide }), 0, 0.03, 0, g);
          ring.rotation.x = -Math.PI / 2;
        }
        if (e.model === 'diamond') mesh(box(0.8, 0.8, 0.8), col(0xd8d4cc), 0, 0.4, 0, g);
        g.visible = e.shown;
        break;
      }
      case 'fake': {
        const wm = mat('fakeM' + th.walls['#'].tex, () => lam({ map: tex(th.walls['#'].tex), color: 0xf2f2f2 }));
        mesh(box(CELL, wallH, CELL), wm, 0, wallH / 2, 0, g);
        S[i] = 99;
        break;
      }
      case 'laser': {
        const ax = WALLS.includes(L.ch(e.cx - 1, e.cz)) && WALLS.includes(L.ch(e.cx + 1, e.cz));
        const az = WALLS.includes(L.ch(e.cx, e.cz - 1)) && WALLS.includes(L.ch(e.cx, e.cz + 1));
        const lm = mat('laserM', () => new T.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0.85 }));
        const beams = new T.Group(); g.add(beams);
        for (const y of [0.35, 0.85, 1.35, 1.85]) {
          if (!az || ax) mesh(box(CELL, 0.03, 0.03), lm, 0, y, 0, beams);
          if (!ax || az) mesh(box(0.03, 0.03, CELL), lm, 0, y + 0.2, 0, beams);
        }
        e.beams = beams;
        L.lasers.push(e);
        break;
      }
      case 'cam': {
        const head = new T.Group();
        head.position.set(wx * (CELL / 2 - 0.25), wallH - 0.45, wz * (CELL / 2 - 0.25));
        g.add(head);
        mesh(box(0.25, 0.25, 0.5), col(0xdddddd), 0, 0, -0.1, head);
        e.camLight = new T.MeshBasicMaterial({ color: 0xff2020 });
        mesh(box(0.08, 0.08, 0.08), e.camLight, 0, 0.1, -0.36, head);
        const cone = new T.Mesh(mat('coneG', () => { const c = new T.ConeGeometry(2.6, 7, 16, 1, true); c.translate(0, -3.5, 0); c.rotateX(Math.PI / 2); return c; }), new T.MeshBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.08, depthWrite: false, side: T.DoubleSide }));
        cone.rotation.x = -0.45;
        head.add(cone);
        e.cone = cone;
        e.head = head;
        e.baseYaw = Math.atan2(wx, wz);
        e.yaw = e.baseYaw;
        L.cams.push(e);
        break;
      }
      case 'plate': {
        e.light = new T.MeshBasicMaterial({ color: 0xffc020 });
        const d = mesh(mat('plateG', () => new T.CylinderGeometry(0.85, 0.95, 0.08, 20)), e.light, 0, 0.04, 0, g);
        L.plates.push(e);
        break;
      }
      case 'zone': {
        (L.zones[e.zone] = L.zones[e.zone] || []).push(e);
        const ring = mesh(mat('zoneG', () => new T.CylinderGeometry(CELL * 0.48, CELL * 0.48, 3, 20, 1, true)), mat('zoneM', () => new T.MeshBasicMaterial({ color: 0x30ff90, transparent: true, opacity: 0.12, side: T.DoubleSide, depthWrite: false })), 0, 1.5, 0, g);
        g.visible = false;
        e.ring = ring;
        break;
      }
      case 'deco': {
        const p = mesh(box(1.3, 0.9, 0.06), lam({ map: paintingTex(e.cx + e.cz) }), 0, 1.9, 0, g);
        faceWall(p);
        break;
      }
    }
  }

  /* ------------------------------------------------------------ collisions et rayons */
  function isSolid(L, x, z) {
    if (x < 0 || z < 0 || x >= L.W || z >= L.H) return true;
    return L.solid[z * L.W + x] > 0;
  }
  function collide(L, p, r) {
    for (let it = 0; it < 2; it++) {
      const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
      for (let j = cz - 1; j <= cz + 1; j++)
        for (let i = cx - 1; i <= cx + 1; i++) {
          if (!isSolid(L, i, j)) continue;
          const minx = i * CELL, minz = j * CELL;
          const nx = Math.max(minx, Math.min(p.x, minx + CELL));
          const nz = Math.max(minz, Math.min(p.z, minz + CELL));
          const dx = p.x - nx, dz = p.z - nz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); }
            else {
              // à l'intérieur de la case : sortir par le côté le plus proche
              const l = p.x - minx, rr = minx + CELL - p.x, t = p.z - minz, b = minz + CELL - p.z;
              const m = Math.min(l, rr, t, b);
              if (m === l) p.x = minx - r; else if (m === rr) p.x = minx + CELL + r; else if (m === t) p.z = minz - r; else p.z = minz + CELL + r;
            }
          }
        }
    }
  }
  // Rayon 3D dans la grille : renvoie la distance au premier obstacle (murs, objets plus hauts que le rayon, sol)
  function rayWorld(L, ox, oy, oz, dx, dy, dz, maxD) {
    let tEnd = maxD;
    if (dy < -1e-6) tEnd = Math.min(tEnd, -oy / dy);
    let cx = Math.floor(ox / CELL), cz = Math.floor(oz / CELL);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : Infinity;
    const tdz = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : Infinity;
    let tmx = Math.abs(dx) > 1e-9 ? ((dx > 0 ? (cx + 1) * CELL - ox : ox - cx * CELL) / Math.abs(dx)) : Infinity;
    let tmz = Math.abs(dz) > 1e-9 ? ((dz > 0 ? (cz + 1) * CELL - oz : oz - cz * CELL) / Math.abs(dz)) : Infinity;
    let t = 0;
    for (let n = 0; n < 200; n++) {
      let tn;
      if (tmx < tmz) { tn = tmx; tmx += tdx; cx += sx; } else { tn = tmz; tmz += tdz; cz += sz; }
      if (tn >= tEnd) return tEnd;
      t = tn;
      if (cx < 0 || cz < 0 || cx >= L.W || cz >= L.H) return t;
      const h = L.solid[cz * L.W + cx];
      if (h > 0) {
        const yIn = oy + dy * t;
        const tOut = Math.min(tmx, tmz);
        const yOut = oy + dy * tOut;
        if (h >= 99 || Math.min(yIn, yOut) < h) return t;
      }
    }
    return tEnd;
  }
  function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
    const lx = cx - ox, ly = cy - oy, lz = cz - oz;
    const tca = lx * dx + ly * dy + lz * dz;
    if (tca < 0) return -1;
    const d2 = lx * lx + ly * ly + lz * lz - tca * tca;
    if (d2 > r * r) return -1;
    return tca - Math.sqrt(r * r - d2);
  }
  function los(L, ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    return rayWorld(L, ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.05;
  }
  // chemin le plus court (BFS 8 directions) entre deux cases
  function path(L, sx, sz, tx, tz, maxN = 1800) {
    const W = L.W, H = L.H;
    if (tx < 0 || tz < 0 || tx >= W || tz >= H) return null;
    const start = sz * W + sx, goal = tz * W + tx;
    if (start === goal) return [];
    const prev = new Int32Array(W * H).fill(-1);
    prev[start] = start;
    const q = [start];
    let qi = 0, found = false;
    const free = (x, z) => x >= 0 && z >= 0 && x < W && z < H && L.solid[z * W + x] <= 0;
    while (qi < q.length && qi < maxN) {
      const c = q[qi++];
      if (c === goal) { found = true; break; }
      const x = c % W, z = (c / W) | 0;
      for (let k = 0; k < 8; k++) {
        const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dz = [0, 0, 1, -1, 1, -1, 1, -1][k];
        const nx = x + dx, nz = z + dz;
        const n = nz * W + nx;
        if (!free(nx, nz) && n !== goal) continue;
        if (k >= 4 && (!free(x + dx, z) || !free(x, z + dz))) continue;
        if (prev[n] !== -1) continue;
        prev[n] = c;
        q.push(n);
      }
    }
    if (!found && prev[goal] === -1) return null;
    const out = [];
    let c = goal;
    while (c !== start) { out.push(c); c = prev[c]; }
    out.reverse();
    return out.map((c) => [c % W, (c / W) | 0]);
  }

  DJ.E = { buildLevel, makeHuman, animHuman, itemModel, labelTex, collide, rayWorld, raySphere, los, path, isSolid, tex, col, glow, box, mesh, LOOKS, GLOBAL };
})();
