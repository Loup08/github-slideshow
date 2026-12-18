/* DOUBLE JEU — moteur : textures, éclairage précalculé (lightmaps), construction des niveaux, collisions, tirs, chemins. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE, MD = DJ.MD;
  const CELL = 2.5;
  DJ.CELL = CELL;
  const E = (DJ.E = { CELL });

  /* ------------------------------------------------------------ textures photo (img/tex) + cartes de relief */
  // échelle = mètres couverts par une répétition de la texture ; mirror = répétition en miroir
  const TEXDEF = {
    asphalt: [4], brick: [2.6], carpet: [2.5, 1], ceiling: [2.5, 1], concrete: [5], container: [2.6, 1], crate: [1, 1], gallery: [3], grate: [2.5, 1], hedge: [2.5],
    marble: [2.5], parquet: [2.5, 1], paving: [2.6, 1], rock: [4], sand: [4], stone: [3.4, 1], stucco: [3], tech: [2.5, 1], wallpaper: [2.2, 1],
  };
  const img = {}, nrm = {};
  E.preload = function () {
    if (E._pre) return E._pre;
    const ld = new T.TextureLoader();
    E._pre = Promise.all(Object.keys(TEXDEF).map((n) => new Promise((res) => {
      ld.load('img/tex/' + n + '.jpg', (t) => {
        t.colorSpace = T.SRGBColorSpace;
        t.wrapS = t.wrapT = TEXDEF[n][1] ? T.MirroredRepeatWrapping : T.RepeatWrapping;
        t.anisotropy = 4;
        img[n] = t;
        nrm[n] = normalFrom(t.image, TEXDEF[n][1]);
        res();
      }, undefined, () => res());
    })));
    return E._pre;
  };
  function normalFrom(im, mirror) {
    const S = 256;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, S, S);
    const d = x.getImageData(0, 0, S, S), p = d.data;
    const h = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) h[i] = (p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11) / 255;
    const at = (i, j) => h[((j + S) % S) * S + ((i + S) % S)];
    const st = 2.2;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const dx = (at(i + 1, j) - at(i - 1, j)) * st, dy = (at(i, j + 1) - at(i, j - 1)) * st;
      const l = Math.hypot(dx, dy, 1);
      const o = (j * S + i) * 4;
      p[o] = (-dx / l * 0.5 + 0.5) * 255; p[o + 1] = (dy / l * 0.5 + 0.5) * 255; p[o + 2] = (1 / l * 0.5 + 0.5) * 255; p[o + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = mirror ? T.MirroredRepeatWrapping : T.RepeatWrapping;
    return t;
  }
  E.hasTex = (n) => !!img[n];
  E.texScale = (n) => (TEXDEF[n] ? TEXDEF[n][0] : CELL);

  /* ------------------------------------------------------------ textures procédurales (portes, écrans, carrelage…) */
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
  function speck(x, s, n, rgb, a) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${rgb},${Math.random() * a})`; const r = 1 + Math.random() * 2.5; x.fillRect(Math.random() * s, Math.random() * s, r, r); } }
  function grid(x, s, n, col, w) { x.fillStyle = col; for (let i = 0; i <= n; i++) { const p = (i * s) / n; x.fillRect(p - w / 2, 0, w, s); x.fillRect(0, p - w / 2, s, w); } }
  const PROC = {
    tiles(x, s) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = (i + j) % 2 ? 40 + Math.random() * 10 : 215 + Math.random() * 15; x.fillStyle = `rgb(${v},${v * 0.98},${v * 0.95})`; x.fillRect(i * s / 4, j * s / 4, s / 4, s / 4); } grid(x, s, 4, 'rgba(60,55,50,.5)', 2); speck(x, s, 900, '0,0,0', 0.06); },
    ceildark(x, s) { x.fillStyle = '#1d1219'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(220,170,60,.5)'; x.lineWidth = 3; x.strokeRect(20, 20, s - 40, s - 40); x.strokeRect(50, 50, s - 100, s - 100); },
    goldwall(x, s) { x.fillStyle = '#6b5420'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 16) { x.fillStyle = 'rgba(255,220,120,.25)'; x.fillRect(i, 0, 2, s); x.fillRect(0, i, s, 2); } },
    redwall(x, s) { x.fillStyle = '#7a1e22'; x.fillRect(0, 0, s, s); speck(x, s, 1200, '0,0,0', 0.12); x.fillStyle = '#3a2416'; x.fillRect(0, s - 22, s, 22); x.fillStyle = 'rgba(230,190,110,.7)'; x.fillRect(0, 30, s, 3); },
    doorwood(x, s) { x.fillStyle = '#5b3a22'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 6) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; x.fillRect(0, i, s, 3); } x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 6; x.strokeRect(30, 20, s - 60, s * 0.4); x.strokeRect(30, s * 0.5, s - 60, s * 0.42); x.fillStyle = '#d8b25a'; x.fillRect(s - 50, s * 0.48, 14, 10); },
    doormetal(x, s) { x.fillStyle = '#596068'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 32) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, i, s, 4); } speck(x, s, 600, '0,0,0', 0.2); x.fillStyle = '#e8b020'; for (let i = -s; i < s; i += 40) { x.save(); x.beginPath(); x.rect(0, s - 30, s, 30); x.clip(); x.translate(i, 0); x.transform(1, 0, -0.8, 1, 0, 0); x.fillRect(0, s - 30, 20, 30); x.restore(); } },
    doorgold(x, s) { x.fillStyle = '#2a1018'; x.fillRect(0, 0, s, s); x.strokeStyle = '#d8a840'; x.lineWidth = 6; x.strokeRect(24, 20, s - 48, s - 40); x.strokeRect(48, 44, s - 96, s - 88); },
    vault(x, s) { const g = x.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2); g.addColorStop(0, '#aab3bd'); g.addColorStop(1, '#4a525b'); x.fillStyle = g; x.fillRect(0, 0, s, s); x.strokeStyle = '#2a3038'; x.lineWidth = 8; x.beginPath(); x.arc(s / 2, s / 2, s * 0.38, 0, 7); x.stroke(); x.lineWidth = 10; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; x.beginPath(); x.moveTo(s / 2, s / 2); x.lineTo(s / 2 + Math.cos(a) * s * 0.22, s / 2 + Math.sin(a) * s * 0.22); x.stroke(); } x.fillStyle = '#2a3038'; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; x.beginPath(); x.arc(s / 2 + Math.cos(a) * s * 0.44, s / 2 + Math.sin(a) * s * 0.44, 5, 0, 7); x.fill(); } },
    gate(x, s) { x.clearRect(0, 0, s, s); x.fillStyle = '#3a3f45'; for (let i = 8; i < s; i += 28) x.fillRect(i, 0, 10, s); x.fillRect(0, 10, s, 14); x.fillRect(0, s - 24, s, 14); x.fillRect(0, s / 2 - 7, s, 14); },
    water(x, s) { x.fillStyle = '#0a2a44'; x.fillRect(0, 0, s, s); speck(x, s, 900, '120,200,255', 0.25); },
    road(x, s) { x.fillStyle = '#26282c'; x.fillRect(0, 0, s, s); speck(x, s, 3000, '0,0,0', 0.3); speck(x, s, 1500, '200,200,210', 0.08); x.fillStyle = 'rgba(240,240,230,.85)'; for (const p of [0.3, 0.62]) x.fillRect(s * p - 3, 0, 6, s * 0.45); x.fillStyle = 'rgba(240,210,60,.85)'; x.fillRect(4, 0, 5, s); x.fillRect(s - 9, 0, 5, s); },
    rail(x, s) { x.fillStyle = '#8a9096'; x.fillRect(0, 0, s, s); x.fillStyle = '#5a6066'; x.fillRect(0, s * 0.3, s, s * 0.1); x.fillRect(0, s * 0.6, s, s * 0.1); for (let i = 0; i < s; i += 64) { x.fillStyle = '#3a3f44'; x.fillRect(i, 0, 10, s); } },
  };
  function tex(name) {
    if (img[name]) return img[name];
    return canvasTex(name, PROC[name] || ((x, s) => { x.fillStyle = '#777'; x.fillRect(0, 0, s, s); speck(x, s, 3000, '0,0,0', 0.2); }));
  }
  E.tex = tex;
  const matC = {};
  // matériau texturé pour les objets (UV de la géométrie)
  E.matTex = function (n, color) {
    const k = n + '_' + (color || 0);
    if (matC[k]) return matC[k];
    const o = { map: tex(n) };
    if (nrm[n]) { o.normalMap = nrm[n]; o.normalScale = new T.Vector2(0.8, 0.8); }
    if (color) o.color = color;
    return (matC[k] = new T.MeshLambertMaterial(o));
  };
  function paintingTex(seed) {
    return canvasTex('paint' + seed, (x, s) => {
      const pal = [['#1d3557', '#e63946', '#f1faee'], ['#264653', '#e9c46a', '#f4a261'], ['#2b2d42', '#8d99ae', '#ef233c'], ['#3d2b1f', '#c49a6c', '#f2e3c6'], ['#0b3d2e', '#f2c14e', '#f78154']][seed % 5];
      x.fillStyle = pal[0]; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 12; i++) { x.fillStyle = pal[i % 3]; x.globalAlpha = 0.6; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 10 + Math.random() * 50, 0, 7); x.fill(); }
      x.globalAlpha = 1; x.strokeStyle = '#c9a23a'; x.lineWidth = 14; x.strokeRect(0, 0, s, s); x.strokeStyle = '#5a4010'; x.lineWidth = 4; x.strokeRect(10, 10, s - 20, s - 20);
    }, 128);
  }
  E.paintingTex = paintingTex;
  E.labelTex = MD.labelTex;

  /* ------------------------------------------------------------ définitions globales des lettres */
  const GLOBAL = {
    d: { t: 'door' }, $: { t: 'cash', v: 250 }, '+': { t: 'med' }, a: { t: 'ammo' },
    c: { t: 'block', h: 1.6, model: 'crate' }, t: { t: 'block', h: 1.05, model: 'desk' }, p: { t: 'block', h: 99, model: 'pillar' },
    s: { t: 'block', h: 2.5, model: 'shelf' }, m: { t: 'block', h: 1.85, model: 'slot' }, v: { t: 'block', h: 1.6, model: 'car' },
    r: { t: 'block', h: 1.0, model: 'roulette' }, y: { t: 'block', h: 99, model: 'palm', thin: true }, u: { t: 'block', h: 2.4, model: 'statue' },
    e: { t: 'block', h: 1.3, model: 'plant' }, i: { t: 'block', h: 0.5, model: 'gold' }, x: { t: 'block', h: 0.9, model: 'sofa' }, z: { t: 'block', h: 1.4, model: 'rock' },
    f: { t: 'deco', model: 'painting' }, '~': { t: 'water' }, '*': { t: 'lamp' }, k: { t: 'checkpoint' }, R: { t: 'spawner' },
    b: { t: 'barrel' }, l: { t: 'loot', bag: 'gold', v: 2500 },
    g: { t: 'enemy', kind: 'g' }, h: { t: 'enemy', kind: 'h' }, n: { t: 'enemy', kind: 'n' }, q: { t: 'enemy', kind: 'q' }, w: { t: 'enemy', kind: 'w' },
    o: { t: 'enemy', kind: 'o' }, j: { t: 'enemy', kind: 'j' }, B: { t: 'enemy', kind: 'B', tag: 'boss' },
    1: { t: 'spawn', p: 0 }, 2: { t: 'spawn', p: 1 }, L: { t: 'laser' },
  };
  E.GLOBAL = GLOBAL;
  const WALLS = '#=W';
  const FLOORS = '.,:';
  E.WALLS = WALLS;

  /* ------------------------------------------------------------ éclairage précalculé */
  const LMAX = 4;
  function makeLighting(L) {
    const th = L.th, W = L.W, H = L.H;
    const lamps = L.lamps;
    // index spatial : lampes touchant chaque case
    const near = Array.from({ length: W * H }, () => []);
    lamps.forEach((l, k) => {
      const r = l.r;
      const x0 = Math.max(0, Math.floor((l.x - r) / CELL)), x1 = Math.min(W - 1, Math.floor((l.x + r) / CELL));
      const z0 = Math.max(0, Math.floor((l.z - r) / CELL)), z1 = Math.min(H - 1, Math.floor((l.z + r) / CELL));
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) near[j * W + i].push(k);
    });
    const moon = th.moon ? { d: new T.Vector3(...th.moon.dir).normalize(), c: new T.Color(th.moon.c), i: th.moon.i } : null;
    const out = [0, 0, 0];
    // éclairage reçu en (p, normale n) — n null = sonde omnidirectionnelle
    L.lightAt = function (px, py, pz, nx, ny, nz, los) {
      out[0] = out[1] = out[2] = 0;
      const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
      if (cx < 0 || cz < 0 || cx >= W || cz >= H) return out;
      const ls = near[cz * W + cx];
      const ox = px + (nx || 0) * 0.06, oy = py + (ny || 0) * 0.06, oz = pz + (nz || 0) * 0.06;
      for (let k = 0; k < ls.length; k++) {
        const l = lamps[ls[k]];
        const vx = l.x - px, vy = l.y - py, vz = l.z - pz;
        const d2 = vx * vx + vy * vy + vz * vz;
        if (d2 > l.r * l.r) continue;
        const d = Math.sqrt(d2) || 0.01;
        let w = 1;
        if (nx != null) { const ndl = (nx * vx + ny * vy + nz * vz) / d; w = Math.max(0, (ndl + 0.2) / 1.2); if (w <= 0) continue; }
        const f = 1 - d2 / (l.r * l.r);
        let a = (f * f * l.i * w) / (1 + d2 * 0.06);
        if (los && a > 0.01) { const t = rayWorld(L, ox, oy, oz, vx / d, vy / d, vz / d, d - 0.35); if (t < d - 0.4) a *= 0.1; }
        out[0] += l.c.r * a; out[1] += l.c.g * a; out[2] += l.c.b * a;
      }
      if (moon && !L.ceil[cz * W + cx]) {
        let w = 1;
        if (nx != null) w = Math.max(0, nx * moon.d.x + ny * moon.d.y + nz * moon.d.z);
        if (w > 0) {
          let vis = 1;
          if (los) { const t = rayWorld(L, ox, oy, oz, moon.d.x, moon.d.y, moon.d.z, 40); if (t < 39) vis = 0.15; }
          out[0] += moon.c.r * moon.i * w * vis; out[1] += moon.c.g * moon.i * w * vis; out[2] += moon.c.b * moon.i * w * vis;
        }
      }
      return out;
    };
    // sonde par case pour les personnages (hauteur 1,2 m)
    const probe = new Float32Array(W * H * 3);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (L.solid[j * W + i] >= 99) continue;
      const v = L.lightAt((i + 0.5) * CELL, 1.2, (j + 0.5) * CELL, null, null, null, true);
      probe.set([v[0], v[1], v[2]], (j * W + i) * 3);
    }
    L.probeAt = function (x, z, outC) {
      const fx = x / CELL - 0.5, fz = z / CELL - 0.5;
      const i0 = Math.max(0, Math.min(W - 1, Math.floor(fx))), j0 = Math.max(0, Math.min(H - 1, Math.floor(fz)));
      const i1 = Math.min(W - 1, i0 + 1), j1 = Math.min(H - 1, j0 + 1);
      const tx = Math.max(0, Math.min(1, fx - i0)), tz = Math.max(0, Math.min(1, fz - j0));
      const s = (i, j, c) => probe[(j * W + i) * 3 + c];
      const amb = L.amb;
      for (let c = 0; c < 3; c++) {
        const v = (s(i0, j0, c) * (1 - tx) + s(i1, j0, c) * tx) * (1 - tz) + (s(i0, j1, c) * (1 - tx) + s(i1, j1, c) * tx) * tz;
        const k = Math.min(2.2, (amb + v * 0.8) / amb);
        if (c === 0) outC.r = k; else if (c === 1) outC.g = k; else outC.b = k;
      }
      return outC;
    };
  }

  // lightmap du sol / plafond : R pixels par case
  function bakeFloor(L, R, ceilMode) {
    const W = L.W, H = L.H, w = W * R, h = H * R;
    const lm = new Float32Array(w * h * 3), ao = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = ((i + 0.5) / R) * CELL, pz = ((j + 0.5) / R) * CELL;
      const cx = Math.floor(i / R), cz = Math.floor(j / R);
      const k = j * w + i;
      const sh = L.solid[cz * W + cx];
      if (sh >= 99 && !L.doorCell[cz * W + cx]) { ao[k] = 1; continue; }
      const v = ceilMode ? L.lightAt(px, L.wallH - 0.02, pz, 0, -1, 0, true) : L.lightAt(px, 0.02, pz, 0, 1, 0, true);
      lm[k * 3] = v[0]; lm[k * 3 + 1] = v[1]; lm[k * 3 + 2] = v[2];
      // occlusion ambiante (murs et objets voisins)
      let occ = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, nz = cz + dz;
        const hh = nx < 0 || nz < 0 || nx >= W || nz >= H ? 99 : L.solid[nz * W + nx];
        if (hh <= 0 || L.doorCell[nz * W + nx]) continue;
        if (L.thinCell[nz * W + nx]) continue;
        const ex = Math.max(nx * CELL - px, 0, px - (nx + 1) * CELL), ez = Math.max(nz * CELL - pz, 0, pz - (nz + 1) * CELL);
        const dd = Math.hypot(ex, ez);
        const s = ceilMode ? (hh >= 99 ? 0.45 : 0) : hh >= 99 ? 0.5 : 0.42 * Math.min(1, hh / 1.2);
        occ += s * Math.exp(-dd * 3.4);
      }
      ao[k] = Math.max(0.3, 1 - occ);
    }
    // petit flou
    const out = new Float32Array(w * h * 3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = i + dx, y = j + dz; if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const k = (y * w + x) * 3; const wt = dx === 0 && dz === 0 ? 2 : 1;
        r += lm[k] * wt; g += lm[k + 1] * wt; b += lm[k + 2] * wt; n += wt;
      }
      const k = (j * w + i) * 3; out[k] = r / n; out[k + 1] = g / n; out[k + 2] = b / n;
    }
    return { lm: toTex(out, w, h, 3), ao: aoTex(ao, w, h), w, h };
  }
  function toTex(arr, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), d = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      d.data[i * 4] = Math.min(255, (arr[i * 3] / LMAX) * 255); d.data[i * 4 + 1] = Math.min(255, (arr[i * 3 + 1] / LMAX) * 255); d.data[i * 4 + 2] = Math.min(255, (arr[i * 3 + 2] / LMAX) * 255); d.data[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    const t = new T.CanvasTexture(c); t.channel = 1; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter; t.flipY = false;
    return t;
  }
  function aoTex(arr, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), d = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = Math.min(255, arr[i] * 255); d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0);
    const t = new T.CanvasTexture(c); t.channel = 1; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.flipY = false;
    return t;
  }

  /* ------------------------------------------------------------ construction du niveau */
  function buildLevel(M) {
    const th = M.theme;
    const rows = M.map;
    const H = rows.length, W = rows[0].length;
    const wallH = th.wallH || 3.6;
    const ch = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? '#' : rows[z][x]);
    const L = {
      M, th, W, H, ch, wallH,
      solid: new Float32Array(W * H), ceil: new Uint8Array(W * H), doorCell: new Uint8Array(W * H), thinCell: new Uint8Array(W * H),
      ents: [], enemies: [], spawns: [[], []], lamps: [], spawners: [], checkpoints: [], byLetter: {},
      group: new T.Group(), anim: [], lasers: [], cams: [], plates: [], zones: {}, barrels: [], lights3: [],
      amb: th.amb || 0.55,
    };
    const S = L.solid;
    const stat = new T.Group();
    const defOf = (c) => M.legend[c] || GLOBAL[c];
    const isWallCh = (c) => WALLS.includes(c) || c === 'F' || (defOf(c) || {}).t === 'keypad';
    const isWall = (x, z) => isWallCh(ch(x, z));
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
    L.wallDir = (x, z) => { for (const [dx, dz] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (isWall(x + dx, z + dz)) return [dx, dz]; return [0, -1]; };
    L.openDir = (x, z) => { for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = ch(x + dx, z + dz); if (!WALLS.includes(n)) return [dx, dz]; } return [0, 1]; };
    const lampI = th.lampI || 2.2, lampR = th.lampR || 11;
    const lampC = new T.Color(th.lamp);
    L.addLight = (x, y, z, hex, i, r) => L.lamps.push({ x, y, z, c: new T.Color(hex), i, r });

    const floors = { '.': [], ',': [], ':': [], '~': [] };
    const blocks = [];
    for (let z = 0; z < H; z++) {
      for (let x = 0; x < W; x++) {
        const c = ch(x, z);
        const i = z * W + x;
        if (isWallCh(c) && c !== 'F' && (defOf(c) || {}).t !== 'keypad') { S[i] = 99; continue; }
        const fl = floorOf(x, z);
        const def = FLOORS.includes(c) ? null : defOf(c);
        if (def && def.void) { S[i] = def.h || 0.05; continue; }
        if (c === '~') { S[i] = 0.25; floors['~'].push([x, z]); } else floors[fl].push([x, z]);
        if (fl !== ':') L.ceil[i] = 1;
        if (!def) continue;
        const px = L.cx(x), pz = L.cx(z);
        switch (def.t) {
          case 'block': S[i] = def.h; if (def.thin) L.thinCell[i] = 1; blocks.push([def, px, pz]); break;
          case 'water': break;
          case 'lamp': {
            const out = fl === ':';
            const y = out ? 4.3 : wallH - 0.3;
            L.lamps.push({ x: px, y, z: pz, c: lampC, i: out ? lampI * 1.25 : lampI, r: out ? lampR * 1.25 : lampR, out, fix: true });
            break;
          }
          case 'checkpoint': L.checkpoints.push({ x: px, z: pz }); break;
          case 'spawner': L.spawners.push({ x: px, z: pz }); break;
          case 'spawn': L.spawns[def.p].push({ x: px, z: pz }); break;
          case 'enemy': L.enemies.push({ kind: def.kind, x: px, z: pz, tag: def.tag || null, drop: def.drop || (def.kind === 'B' && M.boss ? M.boss.drop : null) }); break;
          default: {
            const e = Object.assign({}, def, { zone: def.t === 'zone' ? def.id : undefined, id: L.ents.length, ch: c, cx: x, cz: z, x: px, z: pz, open: false, gone: false, on: false, p: 0, cnt: 0, shown: !def.showIf });
            L.ents.push(e);
            (L.byLetter[c] = L.byLetter[c] || []).push(e);
            if (def.t === 'door') L.doorCell[i] = 1;
          }
        }
      }
    }
    if (!L.spawns[1].length) L.spawns[1] = L.spawns[0].map((s) => ({ x: s.x + 1, z: s.z }));
    // solidité des entités (avant l'éclairage, pour les ombres)
    for (const e of L.ents) {
      const i = e.cz * W + e.cx;
      if (e.t === 'door' || e.t === 'keypad' || e.t === 'fake') S[i] = 99;
      else if (e.t === 'switch') S[i] = e.model === 'goldslot' ? 1.85 : 1.05;
      else if (e.t === 'term' || (e.t === 'clue' && e.model !== 'painting')) S[i] = 1.05;
      else if (e.container) S[i] = 1.15;
      else if (e.t === 'barrel') S[i] = 1.1;
      else if (e.t === 'supply') S[i] = 0.9;
      // petites sources de lumière colorées
      if (e.t === 'term') L.addLight(e.x, 1.4, e.z, 0x3a8aff, 0.5, 3.5);
      if (e.t === 'laser') L.addLight(e.x, 1.1, e.z, 0xff2030, 0.35, 3.5);
    }
    for (const [def, px, pz] of blocks) {
      if (def.model === 'slot') L.addLight(px, 1.3, pz - 0.8, [0xff4fd8, 0x4ff0ff, 0xffe04f][Math.floor(Math.random() * 3)], 0.45, 3.2);
      if (def.model === 'shelf' && th.tech && Math.random() < 0.35) L.addLight(px, 1.3, pz, 0x33ddff, 0.35, 4);
    }
    for (const l of th.lights || []) L.addLight(l[0], l[1], l[2], l[3], l[4], l[5]);
    makeLighting(L);

    /* --- sols, plafonds (une géométrie par matériau, lightmap commune) */
    const R = 6;
    const fl = bakeFloor(L, R, false);
    const cl = bakeFloor(L, R, true);
    const lmI = Math.PI * LMAX;
    const planeGeo = (cells, y, up, scale) => {
      const pos = [], nor = [], uv = [], uv1 = [];
      for (const [x, z] of cells) {
        const x0 = x * CELL, x1 = x0 + CELL, z0 = z * CELL, z1 = z0 + CELL;
        const q = up ? [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]] : [[x0, z0], [x1, z0], [x1, z1], [x0, z0], [x1, z1], [x0, z1]];
        for (const [px, pz] of q) {
          pos.push(px, y, pz); nor.push(0, up ? 1 : -1, 0);
          uv.push(px / scale, -pz / scale);
          uv1.push(px / (W * CELL), pz / (H * CELL));
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setAttribute('uv1', new T.Float32BufferAttribute(uv1, 2));
      g.computeBoundingSphere();
      return g;
    };
    const surfMat = (n, lm, ao, extra) => {
      const o = Object.assign({ map: tex(n), lightMap: lm, lightMapIntensity: lmI, aoMap: ao, aoMapIntensity: 1 }, extra || {});
      if (nrm[n]) { o.normalMap = nrm[n]; o.normalScale = new T.Vector2(0.9, 0.9); }
      return new T.MeshLambertMaterial(o);
    };
    const addFloor = (cells, n, y = 0, extra) => { if (cells.length) L.group.add(new T.Mesh(planeGeo(cells, y, true, E.texScale(n)), surfMat(n, fl.lm, fl.ao, extra))); };
    addFloor(floors['.'], th.floor);
    addFloor(floors[','], th.floor2 || th.floor);
    addFloor(floors[':'], th.floorOut);
    const ceils = [];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (L.ceil[z * W + x] && S[z * W + x] < 99 || (L.ceil[z * W + x] && L.doorCell[z * W + x])) ceils.push([x, z]);
    if (ceils.length && !th.noCeil) L.group.add(new T.Mesh(planeGeo(ceils, wallH, false, E.texScale(th.ceil)), surfMat(th.ceil, cl.lm, cl.ao)));
    if (floors['~'].length) {
      const wt = tex('water');
      const wm = new T.MeshLambertMaterial({ map: wt, emissive: 0x06223a, lightMap: fl.lm, lightMapIntensity: lmI * 0.6 });
      L.group.add(new T.Mesh(planeGeo(floors['~'], -0.15, true, 3), wm));
      L.anim.push((dt) => { wt.offset.x += dt * 0.02; wt.offset.y += dt * 0.01; });
    }

    /* --- murs : seulement les faces visibles, lightmap en atlas */
    const faces = { '#': [], '=': [], W: [] };
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = ch(x, z);
      if (!WALLS.includes(c)) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = ch(x + dx, z + dz);
        if (x + dx < 0 || z + dz < 0 || x + dx >= W || z + dz >= H) continue;
        if (c === 'W') { if (WALLS.includes(n)) continue; }
        else if (isWallCh(n) && n !== 'W') continue;
        faces[c].push([x, z, dx, dz]);
      }
    }
    const all = faces['#'].length + faces['='].length + faces.W.length;
    const TW = 8, TH = 12, COLS = 64;
    const rowsN = Math.ceil(all / COLS);
    const AW = TW * COLS, AH = Math.max(TH, rowsN * TH);
    const alm = new Float32Array(AW * AH * 3), aao = new Float32Array(AW * AH).fill(1);
    let fi = 0;
    const faceGeo = {};
    const tintsOf = (wd) => wd.tints;
    // une couleur par bloc de murs (composante connexe) : chaque conteneur a sa teinte
    const comp = new Int32Array(W * H).fill(-1);
    let ncomp = 0;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      if (comp[z * W + x] >= 0 || ch(x, z) !== '#') continue;
      const st = [[x, z]]; comp[z * W + x] = ncomp;
      while (st.length) {
        const [a, b] = st.pop();
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = a + dx, nz = b + dz;
          if (nx < 0 || nz < 0 || nx >= W || nz >= H || comp[nz * W + nx] >= 0 || ch(nx, nz) !== '#') continue;
          comp[nz * W + nx] = ncomp; st.push([nx, nz]);
        }
      }
      ncomp++;
    }
    L.tintAt = (x, z) => {
      const wd = th.walls['#'];
      if (!wd || !wd.tints) return 0xf0f0f0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx >= 0 && nz >= 0 && nx < W && nz < H && comp[nz * W + nx] >= 0) return wd.tints[(comp[nz * W + nx] * 3 + wd.tints.length - 1) % wd.tints.length]; }
      return wd.tints[wd.tints.length - 1];
    };
    for (const key of ['#', '=', 'W']) {
      const wd = key === 'W' ? { tex: 'glass' } : th.walls[key] || th.walls['#'];
      const scale = E.texScale(wd.tex);
      const pos = [], nor = [], uv = [], uv1 = [], col = [];
      const tints = tintsOf(wd);
      const tc = new T.Color();
      for (const [x, z, dx, dz] of faces[key]) {
        // plan de la face
        const cxw = (x + 0.5) * CELL + dx * CELL / 2, czw = (z + 0.5) * CELL + dz * CELL / 2;
        const tx = -dz, tz = dx; // tangente horizontale
        const ax = cxw - tx * CELL / 2, az = czw - tz * CELL / 2, bx = cxw + tx * CELL / 2, bz = czw + tz * CELL / 2;
        const u0 = (ax * tx + az * tz) / scale, u1 = (bx * tx + bz * tz) / scale;
        const tile = fi++;
        const ox = (tile % COLS) * TW, oy = Math.floor(tile / COLS) * TH;
        // texels de la lightmap de cette face
        for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
          const fu = (i + 0.5) / TW, fv = (j + 0.5) / TH;
          const px = ax + (bx - ax) * fu, pz = az + (bz - az) * fu, py = fv * wallH;
          const v = L.lightAt(px + dx * 0.02, py, pz + dz * 0.02, dx, 0, dz, true);
          const k = (oy + j) * AW + ox + i;
          alm[k * 3] = v[0]; alm[k * 3 + 1] = v[1]; alm[k * 3 + 2] = v[2];
          let a = 1 - 0.38 * Math.exp(-py * 3) - 0.18 * Math.exp(-(wallH - py) * 4);
          // coins rentrants
          const lft = isWall(x + dx - tx, z + dz - tz), rgt = isWall(x + dx + tx, z + dz + tz);
          if (lft) a -= 0.3 * Math.exp(-fu * CELL * 3); if (rgt) a -= 0.3 * Math.exp(-(1 - fu) * CELL * 3);
          aao[k] = Math.max(0.3, a);
        }
        const U0 = (ox + 0.5) / AW, U1 = (ox + TW - 0.5) / AW, V0 = (oy + 0.5) / AH, V1 = (oy + TH - 0.5) / AH;
        const quad = [[ax, 0, az, u0, 0, U0, V0], [bx, 0, bz, u1, 0, U1, V0], [bx, wallH, bz, u1, wallH / scale, U1, V1], [ax, 0, az, u0, 0, U0, V0], [bx, wallH, bz, u1, wallH / scale, U1, V1], [ax, wallH, az, u0, wallH / scale, U0, V1]];
        // orientation : la face regarde (dx,dz) — sens des triangles
        const tri = dx * tz - dz * tx > 0 ? quad : [quad[0], quad[2], quad[1], quad[3], quad[5], quad[4]];
        if (tints) tc.setHex(tints[((comp[z * W + x] >= 0 ? comp[z * W + x] * 3 : x * 7 + z * 13) + tints.length - 1) % tints.length]);
        for (const [px, py, pz, uu, vv, U, V] of tri) {
          pos.push(px, py, pz); nor.push(dx, 0, dz); uv.push(uu, vv); uv1.push(U, V);
          if (tints) col.push(tc.r, tc.g, tc.b);
        }
      }
      if (!pos.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setAttribute('uv1', new T.Float32BufferAttribute(uv1, 2));
      if (tints) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      g.computeBoundingSphere();
      faceGeo[key] = { g, wd, tints: !!tints };
    }
    const wl = { lm: toTex(alm, AW, AH), ao: aoTex(aao, AW, AH) };
    for (const key in faceGeo) {
      const { g, wd, tints } = faceGeo[key];
      let m;
      if (key === 'W') m = new T.MeshLambertMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide, envMap: DJ.GFX.env, reflectivity: 0.6 });
      else m = surfMat(wd.tex, wl.lm, wl.ao, tints ? { vertexColors: true } : null);
      const mesh = new T.Mesh(g, m);
      if (key === 'W') mesh.renderOrder = 4;
      L.group.add(mesh);
    }

    /* --- objets fixes */
    for (const [def, px, pz] of blocks) {
      const m = MD.prop(def.model, th, E);
      m.position.set(px, 0, pz);
      if (def.model !== 'palm' && def.model !== 'pillar') m.rotation.y = def.model === 'car' || def.model === 'van' ? (Math.random() < 0.5 ? 0 : Math.PI) : 0;
      stat.add(m);
    }
    /* --- luminaires visibles + halos */
    const lampM = new T.MeshBasicMaterial({ color: new T.Color(th.lamp).multiplyScalar(3.2) });
    const frameM = MD.lam(0x2a2d33);
    const cones = [];
    for (const l of L.lamps) {
      if (!l.fix) continue;
      if (l.out) {
        MD.mesh(MD.CYL(0.08, 0.11, 4.5, 6), frameM, l.x, 2.25, l.z, stat);
        MD.mesh(MD.BOX(0.8, 0.14, 0.45), frameM, l.x, 4.5, l.z, stat);
        MD.mesh(MD.BOX(0.7, 0.04, 0.38), lampM, l.x, 4.42, l.z, stat);
        cones.push([l.x, 4.4, l.z, 2.6, 4.4]);
      } else {
        MD.mesh(MD.BOX(1.0, 0.08, 1.0), frameM, l.x, wallH - 0.04, l.z, stat);
        MD.mesh(MD.BOX(0.86, 0.03, 0.86), lampM, l.x, wallH - 0.09, l.z, stat);
        cones.push([l.x, wallH - 0.1, l.z, 1.9, wallH - 0.1]);
      }
    }
    if (cones.length && !th.noCones) {
      const pos = [], col = [];
      const lc = new T.Color(th.lamp);
      const seg = 10;
      for (const [x, y, z, r, h] of cones) {
        for (let k = 0; k < seg; k++) {
          const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
          const tr = 0.35;
          const p = [[x + Math.cos(a0) * tr, y, z + Math.sin(a0) * tr, 1], [x + Math.cos(a0) * r, y - h, z + Math.sin(a0) * r, 0], [x + Math.cos(a1) * r, y - h, z + Math.sin(a1) * r, 0], [x + Math.cos(a0) * tr, y, z + Math.sin(a0) * tr, 1], [x + Math.cos(a1) * r, y - h, z + Math.sin(a1) * r, 0], [x + Math.cos(a1) * tr, y, z + Math.sin(a1) * tr, 1]];
          for (const [px, py, pz, a] of p) { pos.push(px, py, pz); col.push((lc.r * 0.55 + 0.45) * 0.055 * a, (lc.g * 0.55 + 0.45) * 0.055 * a, (lc.b * 0.55 + 0.45) * 0.055 * a); }
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      g.computeBoundingSphere();
      const cm = new T.Mesh(g, new T.ShaderMaterial({
        vertexShader: 'attribute vec3 color;varying vec3 vC;varying float vF;void main(){vec4 w=modelMatrix*vec4(position,1.);float d=distance(w.xyz,cameraPosition);vF=smoothstep(2.,7.,d)*(1.-smoothstep(30.,60.,d));vC=color;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: 'varying vec3 vC;varying float vF;void main(){gl_FragColor=vec4(vC*vF,1.);}',
        transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      cm.renderOrder = 5;
      L.group.add(cm);
    }
    /* --- petit bazar au sol (non solide) */
    addClutter(L, stat, isWall);

    /* --- entités */
    for (const e of L.ents) buildEnt(L, e);
    L.group.add(mergeStatic(stat, L));
    return L;
  }

  // vertex colors d'éclairage : couleur = (ambiance + lumière) / ambiance
  function bakeVC(geo, mw, L) {
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    const v = new T.Vector3(), n = new T.Vector3(), nm = mw ? new T.Matrix3().getNormalMatrix(mw) : null;
    const amb = L.amb;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); if (mw) v.applyMatrix4(mw);
      n.fromBufferAttribute(nor, i); if (mw) n.applyMatrix3(nm).normalize();
      const l = L.lightAt(v.x, v.y, v.z, n.x, n.y, n.z, false);
      const ao = Math.max(0.5, Math.min(1, 0.55 + v.y * 0.5));
      col[i * 3] = ((amb + l[0]) / amb) * ao; col[i * 3 + 1] = ((amb + l[1]) / amb) * ao; col[i * 3 + 2] = ((amb + l[2]) / amb) * ao;
    }
    return col;
  }
  const vcMat = new Map();
  function vcVariant(m) {
    if (!m.isMeshLambertMaterial && !m.isMeshStandardMaterial) return m;
    let v = vcMat.get(m);
    if (!v) { v = m.clone(); v.vertexColors = true; vcMat.set(m, v); }
    return v;
  }
  // fusionne le décor fixe : un appel de dessin par matériau
  function mergeStatic(src, L) {
    src.updateMatrixWorld(true);
    const buckets = new Map();
    src.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      const lit = o.material.isMeshLambertMaterial;
      if (lit) {
        const bc = bakeVC(g, null, L), old = g.attributes.color;
        if (old && o.material.vertexColors) for (let i = 0; i < bc.length; i++) bc[i] *= old.array[i];
        g.setAttribute('color', new T.BufferAttribute(bc, 3));
      }
      let b = buckets.get(o.material);
      if (!b) buckets.set(o.material, (b = []));
      b.push(g);
    });
    const out = new T.Group();
    for (const [m, gs] of buckets) {
      const geo = new T.BufferGeometry();
      for (const n of ['position', 'normal', 'uv', 'color']) {
        if (!gs.every((g) => g.attributes[n])) continue;
        let len = 0;
        gs.forEach((g) => (len += g.attributes[n].array.length));
        const arr = new Float32Array(len);
        let off = 0;
        gs.forEach((g) => { arr.set(g.attributes[n].array, off); off += g.attributes[n].array.length; });
        geo.setAttribute(n, new T.BufferAttribute(arr, gs[0].attributes[n].itemSize));
      }
      geo.computeBoundingSphere();
      out.add(new T.Mesh(geo, geo.attributes.color && m.isMeshLambertMaterial ? vcVariant(m) : m));
      gs.forEach((g) => g.dispose());
    }
    return out;
  }
  // éclaire une entité mobile (portes, consoles…) avec des couleurs de sommets
  function lightEntity(g, L) {
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.isMesh || !(o.material.isMeshLambertMaterial) || o.userData.noBake) return;
      if (o.material.transparent) return;
      const geo = o.geometry.clone();
      geo.setAttribute('color', new T.BufferAttribute(bakeVC(geo, o.matrixWorld, L), 3));
      o.geometry = geo;
      o.material = vcVariant(o.material);
    });
  }
  E.lightEntity = lightEntity;

  function addClutter(L, stat, isWall) {
    const th = L.th;
    if (th.clutter === false) return;
    let seed = 0;
    for (const c of L.M.id || 'x') seed = (seed * 31 + c.charCodeAt(0)) | 0;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const kinds = th.clutter || (th.out ? ['box', 'trash', 'pallet'] : ['paper', 'box', 'paper']);
    const paperM = MD.lam(0xe8e2d0), boxM = MD.lam(0x9a7a4a), trashM = MD.lam(0x15171a), palletM = MD.lam(0x8a6a3a), cableM = MD.lam(0x111111);
    for (let z = 1; z < L.H - 1; z++) for (let x = 1; x < L.W - 1; x++) {
      const c = L.ch(x, z);
      if (!FLOORS.includes(c) || c === '~') continue;
      const nearWall = isWall(x + 1, z) || isWall(x - 1, z) || isWall(x, z + 1) || isWall(x, z - 1);
      if (!nearWall || rnd() > 0.16) continue;
      const [wx, wz] = L.wallDir(x, z);
      const px = L.cx(x) + wx * 0.8 + (rnd() - 0.5) * 0.6, pz = L.cx(z) + wz * 0.8 + (rnd() - 0.5) * 0.6;
      const k = kinds[Math.floor(rnd() * kinds.length)];
      if (k === 'paper') for (let i = 0; i < 3; i++) MD.mesh(MD.BOX(0.22, 0.005, 0.3), paperM, px + (rnd() - 0.5) * 0.8, 0.01, pz + (rnd() - 0.5) * 0.8, stat, 0, rnd() * 3);
      else if (k === 'box') { MD.mesh(MD.BOX(0.5, 0.4, 0.5), boxM, px, 0.2, pz, stat, 0, rnd()); if (rnd() < 0.4) MD.mesh(MD.BOX(0.4, 0.3, 0.4), boxM, px + 0.05, 0.55, pz, stat, 0, rnd()); }
      else if (k === 'trash') MD.mesh(MD.SPH(0.32, 7, 5), trashM, px, 0.22, pz, stat).scale.set(1, 0.75, 1);
      else if (k === 'pallet') MD.mesh(MD.BOX(1.1, 0.14, 1.1), palletM, px, 0.07, pz, stat, 0, rnd() * 0.3);
      else if (k === 'cable') MD.mesh(MD.BOX(0.04, 0.03, 2.0), cableM, px, 0.015, pz, stat, 0, rnd() * 3);
    }
  }

  function buildEnt(L, e) {
    const grp = L.group, th = L.th;
    const wallH = L.wallH;
    const g = new T.Group();
    g.position.set(e.x, 0, e.z);
    grp.add(g);
    e.mesh = g;
    const [wx, wz] = L.wallDir(e.cx, e.cz);
    const faceWall = (o, off = CELL / 2 - 0.08) => { o.position.x += wx * off; o.position.z += wz * off; o.rotation.y = Math.atan2(-wx, -wz); };
    const lam = MD.lam, mesh = MD.mesh, BOX = MD.BOX;
    let bake = true;
    switch (e.t) {
      case 'door': {
        const ax = (WALLS.includes(L.ch(e.cx - 1, e.cz)) || L.ch(e.cx - 1, e.cz) === e.ch) && (WALLS.includes(L.ch(e.cx + 1, e.cz)) || L.ch(e.cx + 1, e.cz) === e.ch);
        e.axisX = ax;
        const kind = e.kind || th.door;
        const tk = kind === 'vault' ? 'vault' : kind === 'gate' ? 'gate' : kind === 'gold' ? 'doorgold' : kind === 'metal' ? 'doormetal' : 'doorwood';
        const m = tk === 'gate' ? new T.MeshLambertMaterial({ map: tex(tk), transparent: true, alphaTest: 0.5, side: T.DoubleSide }) : new T.MeshLambertMaterial({ map: tex(tk) });
        const thick = kind === 'vault' ? 0.6 : 0.2;
        const p = mesh(ax ? BOX(CELL, wallH, thick) : BOX(thick, wallH, CELL), m, 0, wallH / 2, 0, g);
        if (tk === 'gate') p.userData.noBake = true;
        e.panel = p;
        // encadrement
        const fm = lam(kind === 'gold' ? 0x8a6a20 : 0x2a2d33);
        if (ax) { mesh(BOX(0.12, wallH, thick + 0.12), fm, -CELL / 2 + 0.06, wallH / 2, 0, g); mesh(BOX(0.12, wallH, thick + 0.12), fm, CELL / 2 - 0.06, wallH / 2, 0, g); }
        else { mesh(BOX(thick + 0.12, wallH, 0.12), fm, 0, wallH / 2, -CELL / 2 + 0.06, g); mesh(BOX(thick + 0.12, wallH, 0.12), fm, 0, wallH / 2, CELL / 2 - 0.06, g); }
        const left = ax ? WALLS.includes(L.ch(e.cx - 1, e.cz)) : WALLS.includes(L.ch(e.cx, e.cz - 1));
        e.slide = left ? -1 : 1;
        const locked = e.sig || e.need || e.flag || e.hack;
        if (locked) {
          const lm = new T.MeshBasicMaterial({ color: new T.Color(3, 0.2, 0.2) });
          e.lamp = lm;
          const d = mesh(BOX(0.14, 0.14, 0.14), lm, 0, 2.3, 0, g);
          if (ax) d.position.z = thick / 2 + 0.08; else d.position.x = thick / 2 + 0.08;
          const d2 = d.clone(); if (ax) d2.position.z *= -1; else d2.position.x *= -1; g.add(d2);
        }
        e.openK = 0;
        break;
      }
      case 'switch': {
        if (e.model === 'goldslot') {
          g.add(MD.prop('goldslot', th, E));
          e.light = new T.MeshBasicMaterial({ color: new T.Color(3, 2.4, 0.6) });
          mesh(BOX(0.3, 0.1, 0.3), e.light, 0, 1.9, 0, g);
          break;
        }
        g.add(MD.prop('console', th, E));
        e.light = new T.MeshBasicMaterial({ color: new T.Color(3, 0.2, 0.2) });
        mesh(BOX(0.5, 0.06, 0.5), e.light, 0, 1.04, 0, g);
        e.lever = new T.Group(); e.lever.position.set(0, 1.0, 0); g.add(e.lever);
        mesh(MD.CYL(0.03, 0.03, 0.6, 6), lam(0xcccccc), 0, 0.3, 0, e.lever);
        mesh(MD.SPH(0.09, 8, 6), lam(0xd02020), 0, 0.6, 0, e.lever);
        e.lever.rotation.x = -0.6;
        break;
      }
      case 'term': {
        g.add(MD.prop('console', th, E));
        e.screen = new T.MeshBasicMaterial({ color: new T.Color(0.3, 1.0, 3) });
        const sc = mesh(BOX(0.8, 0.55, 0.05), e.screen, 0, 1.38, 0.05, g);
        sc.rotation.x = -0.3;
        mesh(BOX(0.86, 0.6, 0.04), lam(0x15171a), 0, 1.38, 0.09, g).rotation.x = -0.3;
        mesh(BOX(0.7, 0.04, 0.3), lam(0x333840), 0, 1.03, -0.2, g);
        const [ox, oz] = L.openDir(e.cx, e.cz);
        g.rotation.y = Math.atan2(-ox, -oz) + Math.PI;
        break;
      }
      case 'keypad': {
        const wd = th.walls['#'];
        const wm = E.matTex(wd.tex, L.tintAt ? L.tintAt(e.cx, e.cz) : undefined);
        mesh(BOX(CELL, wallH, CELL), wm, 0, wallH / 2, 0, g);
        const [ox, oz] = L.openDir(e.cx, e.cz);
        e.screen = new T.MeshBasicMaterial({ color: new T.Color(3, 0.2, 0.2) });
        const pnl = mesh(BOX(0.5, 0.7, 0.08), lam(0x22262c), ox * (CELL / 2 + 0.04), 1.4, oz * (CELL / 2 + 0.04), g);
        pnl.rotation.y = Math.atan2(ox, oz);
        const scr = mesh(BOX(0.36, 0.14, 0.04), e.screen, ox * (CELL / 2 + 0.09), 1.6, oz * (CELL / 2 + 0.09), g);
        scr.rotation.y = pnl.rotation.y;
        break;
      }
      case 'clue': {
        if (e.model === 'painting') {
          const p = mesh(BOX(1.4, 1.0, 0.06), lam(0xffffff), 0, 1.8, 0, g);
          p.material = new T.MeshLambertMaterial({ map: paintingTex(7) });
          faceWall(p); p.rotation.z = 0.08;
        } else {
          g.add(MD.prop('desk', th, E));
          if (e.model === 'pc') {
            mesh(BOX(0.6, 0.42, 0.06), new T.MeshBasicMaterial({ color: new T.Color(0.6, 1.8, 3) }), 0, 1.3, 0, g);
            mesh(BOX(0.12, 0.25, 0.12), lam(0x222222), 0, 1.1, 0.05, g);
          } else {
            const pa = mesh(BOX(0.42, 0.01, 0.55), new T.MeshBasicMaterial({ color: new T.Color(1.4, 1.35, 1.1) }), 0.1, 1.06, 0, g);
            pa.rotation.y = 0.3;
          }
        }
        break;
      }
      case 'item': case 'egg': case 'cash': case 'med': case 'ammo': case 'loot': {
        if (e.container === 'sarcophagus') { g.add(MD.prop('sarcophagus', th, E)); break; }
        const k = e.t === 'egg' ? (e.silver ? 'sduck' : 'duck') : e.t === 'loot' ? 'bag_' + (e.bag || 'gold') : e.t === 'cash' ? 'cash' : e.t === 'med' ? 'med' : e.t === 'ammo' ? 'ammo' : e.model;
        const m = MD.item(k);
        m.position.y = e.t === 'item' || e.t === 'egg' ? 1.0 : e.t === 'loot' ? 0 : 0.35;
        g.add(m);
        if (e.t !== 'loot') e.float = m; else m.rotation.y = Math.random() * 6;
        if (e.t === 'item' || e.t === 'egg') {
          const ring = mesh(new T.RingGeometry(0.35, 0.5, 24), new T.MeshBasicMaterial({ color: e.t === 'egg' ? new T.Color(3, 2.4, 0.5) : new T.Color(0.5, 3, 1.6), transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false }), 0, 0.03, 0, g);
          ring.rotation.x = -Math.PI / 2;
        }
        if (e.model === 'diamond') { mesh(BOX(0.8, 0.8, 0.8), lam(0xd8d4cc), 0, 0.4, 0, g); L.addLight(e.x, 1.2, e.z, 0x66ccff, 0.6, 4); }
        g.visible = e.shown;
        bake = false;
        break;
      }
      case 'barrel': g.add(MD.prop('barrel', th, E)); e.hp = e.hp || 30; L.barrels.push(e); break;
      case 'supply': {
        g.add(MD.item(e.kind === 'med' ? 'med' : 'ammo'));
        g.children[0].position.y = 1.0; g.children[0].scale.setScalar(1.6);
        mesh(BOX(1.1, 0.9, 0.8), lam(0x3a4a2a), 0, 0.45, 0, g);
        mesh(BOX(1.12, 0.1, 0.82), lam(0xd8a020), 0, 0.7, 0, g);
        break;
      }
      case 'fake': {
        const wm = E.matTex(th.walls['#'].tex, L.tintAt ? L.tintAt(e.cx, e.cz) : 0xf0f0f0);
        mesh(BOX(CELL, wallH, CELL), wm, 0, wallH / 2, 0, g);
        break;
      }
      case 'laser': {
        const ax = WALLS.includes(L.ch(e.cx - 1, e.cz)) && WALLS.includes(L.ch(e.cx + 1, e.cz));
        const az = WALLS.includes(L.ch(e.cx, e.cz - 1)) && WALLS.includes(L.ch(e.cx, e.cz + 1));
        const lm = new T.MeshBasicMaterial({ color: new T.Color(5, 0.3, 0.4), transparent: true, opacity: 0.85 });
        const beams = new T.Group(); g.add(beams);
        for (const y of [0.35, 0.85, 1.35, 1.85]) {
          if (!az || ax) mesh(BOX(CELL, 0.025, 0.025), lm, 0, y, 0, beams);
          if (!ax || az) mesh(BOX(0.025, 0.025, CELL), lm, 0, y + 0.2, 0, beams);
        }
        e.beams = beams; e.beamM = lm;
        L.lasers.push(e);
        bake = false;
        break;
      }
      case 'cam': {
        const head = new T.Group();
        head.position.set(wx * (CELL / 2 - 0.25), wallH - 0.45, wz * (CELL / 2 - 0.25));
        g.add(head);
        mesh(BOX(0.25, 0.25, 0.5), lam(0xdddddd), 0, 0, -0.1, head);
        e.camLight = new T.MeshBasicMaterial({ color: new T.Color(4, 0.3, 0.3) });
        mesh(BOX(0.08, 0.08, 0.08), e.camLight, 0, 0.1, -0.36, head);
        const cg = new T.ConeGeometry(2.6, 7, 16, 1, true); cg.translate(0, -3.5, 0); cg.rotateX(Math.PI / 2);
        const cone = new T.Mesh(cg, new T.MeshBasicMaterial({ color: new T.Color(0.6, 0.06, 0.06), transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
        cone.rotation.x = -0.45;
        head.add(cone);
        e.cone = cone; e.head = head;
        e.baseYaw = Math.atan2(wx, wz);
        e.yaw = e.baseYaw;
        L.cams.push(e);
        bake = false;
        break;
      }
      case 'plate': {
        e.light = new T.MeshBasicMaterial({ color: new T.Color(3, 2, 0.3) });
        mesh(new T.CylinderGeometry(0.85, 0.95, 0.08, 24), e.light, 0, 0.04, 0, g);
        mesh(new T.CylinderGeometry(1.0, 1.05, 0.05, 24), lam(0x2a2d33), 0, 0.02, 0, g);
        L.plates.push(e);
        bake = false;
        break;
      }
      case 'zone': {
        (L.zones[e.zone] = L.zones[e.zone] || []).push(e);
        const ring = mesh(new T.CylinderGeometry(CELL * 0.48, CELL * 0.48, 3, 24, 1, true), new T.MeshBasicMaterial({ color: new T.Color(0.3, 2.2, 0.9), transparent: true, opacity: 0.12, side: T.DoubleSide, depthWrite: false }), 0, 1.5, 0, g);
        g.visible = false;
        e.ring = ring;
        bake = false;
        break;
      }
      case 'deco': {
        const p = mesh(BOX(1.3, 0.9, 0.06), new T.MeshLambertMaterial({ map: paintingTex(e.cx + e.cz) }), 0, 1.9, 0, g);
        faceWall(p);
        break;
      }
    }
    if (bake) lightEntity(g, L);
  }

  /* ------------------------------------------------------------ collisions et rayons */
  function isSolid(L, x, z) {
    if (x < 0 || z < 0 || x >= L.W || z >= L.H) return true;
    return L.solid[z * L.W + x] > 0;
  }
  function collide(L, p, r, fly) {
    for (let it = 0; it < 2; it++) {
      const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
      for (let j = cz - 1; j <= cz + 1; j++)
        for (let i = cx - 1; i <= cx + 1; i++) {
          if (fly) { if (!(i < 0 || j < 0 || i >= L.W || j >= L.H) && L.solid[j * L.W + i] < 99) continue; }
          else if (!isSolid(L, i, j)) continue;
          const minx = i * CELL, minz = j * CELL;
          const nx = Math.max(minx, Math.min(p.x, minx + CELL));
          const nz = Math.max(minz, Math.min(p.z, minz + CELL));
          const dx = p.x - nx, dz = p.z - nz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); }
            else {
              const l = p.x - minx, rr = minx + CELL - p.x, t = p.z - minz, b = minz + CELL - p.z;
              const m = Math.min(l, rr, t, b);
              if (m === l) p.x = minx - r; else if (m === rr) p.x = minx + CELL + r; else if (m === t) p.z = minz - r; else p.z = minz + CELL + r;
            }
          }
        }
    }
  }
  // Rayon 3D dans la grille : distance au premier obstacle. E.hitN = normale, E.hitCell = case touchée (-1 : sol/plafond)
  const hitN = { x: 0, y: 1, z: 0 };
  E.hitN = hitN;
  function rayWorld(L, ox, oy, oz, dx, dy, dz, maxD) {
    let tEnd = maxD;
    let endN = 0; // 0 rien, 1 sol, 2 plafond
    if (dy < -1e-6) { const t = -oy / dy; if (t < tEnd) { tEnd = t; endN = 1; } }
    let cx = Math.floor(ox / CELL), cz = Math.floor(oz / CELL);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : Infinity;
    const tdz = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : Infinity;
    let tmx = Math.abs(dx) > 1e-9 ? ((dx > 0 ? (cx + 1) * CELL - ox : ox - cx * CELL) / Math.abs(dx)) : Infinity;
    let tmz = Math.abs(dz) > 1e-9 ? ((dz > 0 ? (cz + 1) * CELL - oz : oz - cz * CELL) / Math.abs(dz)) : Infinity;
    const ceilT = dy > 1e-6 ? (L.wallH - oy) / dy : Infinity;
    E.hitCell = -1;
    // plafond de la case de départ
    if (ceilT < tEnd && cx >= 0 && cz >= 0 && cx < L.W && cz < L.H && L.ceil[cz * L.W + cx] && ceilT < Math.min(tmx, tmz)) { hitN.x = 0; hitN.y = -1; hitN.z = 0; return ceilT; }
    for (let n = 0; n < 200; n++) {
      let tn, axis;
      if (tmx < tmz) { tn = tmx; tmx += tdx; cx += sx; axis = 0; } else { tn = tmz; tmz += tdz; cz += sz; axis = 1; }
      if (tn >= tEnd) break;
      if (cx < 0 || cz < 0 || cx >= L.W || cz >= L.H) { hitN.x = axis === 0 ? -sx : 0; hitN.y = 0; hitN.z = axis === 1 ? -sz : 0; return tn; }
      const i = cz * L.W + cx;
      const h = L.solid[i];
      const tOut = Math.min(tmx, tmz);
      if (h > 0) {
        const yIn = oy + dy * tn;
        const yOut = oy + dy * tOut;
        if (h >= 99 || yIn < h) { hitN.x = axis === 0 ? -sx : 0; hitN.y = 0; hitN.z = axis === 1 ? -sz : 0; E.hitCell = i; return tn; }
        if (yOut < h) { const tt = (h - oy) / dy; hitN.x = 0; hitN.y = 1; hitN.z = 0; E.hitCell = i; return tt; }
      }
      if (ceilT < tEnd && ceilT >= tn && ceilT < tOut && L.ceil[i]) { hitN.x = 0; hitN.y = -1; hitN.z = 0; return ceilT; }
    }
    hitN.x = 0; hitN.y = endN === 1 ? 1 : 0; hitN.z = 0;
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
  // plus court chemin (BFS 8 directions). fly : passe au-dessus des objets bas
  function path(L, sx, sz, tx, tz, maxN = 2200, fly) {
    const W = L.W, H = L.H;
    if (tx < 0 || tz < 0 || tx >= W || tz >= H) return null;
    const start = sz * W + sx, goal = tz * W + tx;
    if (start === goal) return [];
    const prev = new Int32Array(W * H).fill(-1);
    prev[start] = start;
    const q = [start];
    let qi = 0, found = false;
    const free = fly ? (x, z) => x >= 0 && z >= 0 && x < W && z < H && L.solid[z * W + x] < 99 : (x, z) => x >= 0 && z >= 0 && x < W && z < H && L.solid[z * W + x] <= 0;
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

  Object.assign(E, { buildLevel, collide, rayWorld, raySphere, los, path, isSolid, mergeStatic, canvasTex, PROC });
})();
