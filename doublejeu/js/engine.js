/* DOUBLE JEU — moteur : lecture des cartes, chargement des décors, construction des niveaux, collisions, tirs, chemins. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE, MD = DJ.MD, A = DJ.A, LX = DJ.LX;
  const CELL = 2.5;
  DJ.CELL = CELL;
  const E = (DJ.E = { CELL, cam: new T.Vector3() });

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
  /* ------------------------------------------------------------ lumière « de jeu » : sert à la discrétion (être vu ou non) */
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
  /* ------------------------------------------------------------ chargement */
  E.preload = (av) => A.init(av);
  const lumC = new Map();
  const cleLum = (M) => (M.contract ? 'c' + M.contract.seed + '_' + M.contract.tier : M.id === 'siege' ? 'siege' + M.arena : M.id);
  function empreinte(D) { let h = 5381; const a = (v) => { h = ((h * 33) ^ Math.round(v * 64)) >>> 0; }; a(D.W); a(D.H); a(D.h); D.mur.forEach(a); D.plaf.forEach(a); D.faces.forEach(a); D.occ.forEach(a); for (const l of D.lampes) { a(l.x); a(l.y); a(l.z); a(l.i); a(l.r); a(l.cr); a(l.cb); } D.ciel.forEach(a); D.aSol.forEach(a); D.aMur.forEach(a); return h; }
  // tout ce qu'il faut pour un niveau : matières, modèles, lumière
  E.prepare = async function (M, looks, avance) {
    if (M.libre) return DJ.DUEL.prepare(M, looks, avance);
    const av = (k, t) => avance && avance(k, t);
    await A.init((k) => av(k * 0.3, 'Décors'));
    LX.fabrique();
    const st = LX.S[LX.styleDe(M)], sl = [];
    for (const k in st.sol) sl.push(st.sol[k][0]); for (const k in st.plaf) sl.push(st.plaf[k]);
    const L = layout(M); LX.plan(L); L.faces = LX.faces(L);
    const prof = new Set(L.faces.map((f) => LX.profil(L, f))); for (const p of prof) { if (p === 'conteneur') continue; if (p === 'haie' || p === 'roche') sl.push(p); else sl.push(...LX.matsProfil(p)); }
    sl.push('acier'); if (st.facade) sl.push('bossage'); if (st.toit) sl.push('ocre', 'tuile'); if (st.loin === 'colline') sl.push('carrelage'); if (st.loin === 'route') sl.push('route', 'herbe');
    const slots = [...new Set(sl)].filter((s) => s !== 'lum');
    A.libere(slots); let n = 0; const tot = slots.length + 1; const pas = (p) => p.then((r) => { n++; av(0.3 + (0.4 * n) / tot, 'Matières'); return r; });
    const kinds = new Set(looks || []); L.enemies.forEach((e) => kinds.add(e.kind)); JSON.stringify([M.stages, M.reinf, M.type === 'siege' || M.type === 'stand' || M.contract ? 'ghnqwoB' : '', M.type === 'chase' ? 'm' : ''], (k, v) => { if (k === 'kind' && typeof v === 'string') for (const c of v) kinds.add(c); return v; }); if (M.type === 'siege' || M.contract) for (const c of 'ghnqwB') kinds.add(c); if (M.type === 'chase') kinds.add('m');
    await Promise.all([...slots.map((s) => pas(A.charge([s]))), pas(MD.charge([...kinds], (looks || [])[0]))]);
    const key = cleLum(M); if (!lumC.has(key) && M.type !== 'chase') { lumC.clear(); lumC.set(key, await lumiere(L, key, (k) => av(0.7 + 0.28 * k, 'Lumière'))); }
    L.group.clear(); av(1, 'Assemblage');
  };
  E.empreinte = empreinte; E.layout = layout;
  async function lumiere(L, key, av) {
    const D = LX.donnees(L), h = empreinte(D); E._D = D;
    if (!E.brut && !/^(c\d|siege)/.test(key)) try { // seuls les lieux de l'histoire sont précalculés
      const r = await fetch('assets/lum/' + key + '.bin?v=' + h); if (r.ok) {
        const u = T.gunzip(new Uint8Array(await r.arrayBuffer())), n = new DataView(u.buffer, u.byteOffset).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n)));
        if (J.e === h) { const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = 'assets/lum/' + key + '.webp?v=' + h; }); return Object.assign(J, { image: im, sonde: new Uint16Array(u.slice(4 + n).buffer) }); }
        console.warn('lumière périmée', key, J.e, h);
      }
    } catch (e) { console.warn('lumière', key, e.message); }
    const Q = A.q >= 1 ? { px: 6, wx: 6, wy: 9, ray: 40, dir: 3, rebonds: 2 } : { px: 4, wx: 4, wy: 6, ray: 24, dir: 2, rebonds: 2 };
    const r = await new Promise((ok, ko) => {
      let w; try { w = new Worker('js/lumiere.js?v=11'); } catch (e) { ok(DJ.LUM ? DJ.LUM.calcule(D, Q) : null); return; }
      w.onmessage = (e) => { if (e.data.r) { ok(e.data.r); w.terminate(); } else av(e.data.k); }; w.onerror = (e) => { w.terminate(); ko(new Error('lumière : ' + e.message)); }; w.postMessage({ D, Q });
    });
    const s = new Uint16Array(r.sonde.length); for (let i = 0; i < s.length; i++) s[i] = T.DataUtils.toHalfFloat(r.sonde[i]); r.sonde = s; return r;
  }

  /* ------------------------------------------------------------ lecture de la carte */
  function layout(M) {
    const th = M.theme, rows = M.map, H = rows.length, W = rows[0].length, wallH = th.wallH || 3.6;
    const ch = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? '#' : rows[z][x]);
    const L = {
      M, th, W, H, ch, wallH,
      solid: new Float32Array(W * H), ceil: new Uint8Array(W * H), doorCell: new Uint8Array(W * H), thinCell: new Uint8Array(W * H), solC: new Array(W * H).fill(''),
      ents: [], enemies: [], spawns: [[], []], lamps: [], spawners: [], checkpoints: [], byLetter: {},
      group: new T.Group(), anim: [], lasers: [], cams: [], plates: [], zones: {}, barrels: [], lights3: [],
      amb: th.amb || 0.55,
    };
    const S = L.solid;
    const defOf = (L.defOf = (c) => M.legend[c] || GLOBAL[c]);
    const isWallCh = (L.murV = (c) => WALLS.includes(c) || c === 'F' || (defOf(c) || {}).t === 'keypad');
    const isWall = (x, z) => isWallCh(ch(x, z));
    const style = LX.styleDe(M);
    const floorOf = (x, z) => {
      const c = ch(x, z);
      if (FLOORS.includes(c)) return c;
      const cnt = { '.': 0, ',': 0, ':': 0 };
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const n = ch(x + dx, z + dz); if (FLOORS.includes(n)) cnt[n]++; }
      let best = th.out ? ':' : '.', bv = 0;
      for (const k in cnt) if (cnt[k] > bv) { bv = cnt[k]; best = k; }
      return best;
    };
    // herbe : pelouses de la villa, jungle de l'île
    const herbe = (x, z) => {
      if (style === 'island') return M.id === 'island' && z >= 14 && z <= 23;
      if (style !== 'villa') return false;
      if (M.id === 'villa') { if (z < 15 || z > 24 || x < 2 || x > 39 || Math.abs(x - 21) <= 1) return false; if (x >= 12 && x <= 31 && z >= 16 && z <= 22) return false; return true; }
      return Math.hypot(x - W / 2, z - H / 2) > 6 && Math.abs(x - W / 2) > 2 && Math.abs(z - H / 2) > 2;
    };
    L.cx = (x) => (x + 0.5) * CELL;
    L.wallDir = (x, z) => { for (const [dx, dz] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (isWall(x + dx, z + dz)) return [dx, dz]; return [0, -1]; };
    L.openDir = (x, z) => { for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = ch(x + dx, z + dz); if (!WALLS.includes(n)) return [dx, dz]; } return [0, 1]; };
    const lampI = th.lampI || 2.2, lampR = th.lampR || 11, lampC = new T.Color(th.lamp);
    L.addLight = (x, y, z, hex, i, r) => L.lamps.push({ x, y, z, c: new T.Color(hex), i, r });
    const blocks = (L.blocks = []), parCase = new Map();
    L.entDe = (x, z) => parCase.get(z * W + x);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = ch(x, z), i = z * W + x;
      if (isWallCh(c) && c !== 'F' && (defOf(c) || {}).t !== 'keypad') { S[i] = 99; continue; }
      const fl = floorOf(x, z), def = FLOORS.includes(c) ? null : defOf(c);
      if (def && def.void) { S[i] = def.h || 0.05; continue; }
      if (c === '~') { S[i] = 0.25; L.solC[i] = '~'; } else L.solC[i] = fl === ':' && herbe(x, z) ? 'h' : fl;
      if (fl !== ':') L.ceil[i] = 1;
      if (!def) continue;
      const px = L.cx(x), pz = L.cx(z);
      switch (def.t) {
        case 'block': S[i] = def.h; if (def.thin) L.thinCell[i] = 1; blocks.push([def, px, pz]); break;
        case 'water': break;
        case 'lamp': { const out = fl === ':'; L.lamps.push({ x: px, y: out ? 4.3 : wallH - 0.3, z: pz, c: lampC, i: out ? lampI * 1.25 : lampI, r: out ? lampR * 1.25 : lampR, out, fix: true }); break; }
        case 'checkpoint': L.checkpoints.push({ x: px, z: pz }); break;
        case 'spawner': L.spawners.push({ x: px, z: pz }); break;
        case 'spawn': L.spawns[def.p].push({ x: px, z: pz }); break;
        case 'enemy': L.enemies.push({ kind: def.kind, x: px, z: pz, tag: def.tag || null, drop: def.drop || (def.kind === 'B' && M.boss ? M.boss.drop : null) }); break;
        default: {
          const e = Object.assign({}, def, { zone: def.t === 'zone' ? def.id : undefined, id: L.ents.length, ch: c, cx: x, cz: z, x: px, z: pz, open: false, gone: false, on: false, p: 0, cnt: 0, shown: !def.showIf });
          L.ents.push(e); parCase.set(i, e);
          (L.byLetter[c] = L.byLetter[c] || []).push(e);
          if (def.t === 'door') L.doorCell[i] = 1;
        }
      }
    }
    if (!L.spawns[1].length) L.spawns[1] = L.spawns[0].map((s) => ({ x: s.x + 1, z: s.z }));
    for (const e of L.ents) {
      const i = e.cz * W + e.cx;
      if (e.t === 'door' || e.t === 'keypad' || e.t === 'fake') S[i] = 99;
      else if (e.t === 'switch') S[i] = e.model === 'goldslot' ? 1.85 : 1.05;
      else if (e.t === 'term' || (e.t === 'clue' && e.model !== 'painting')) S[i] = 1.05;
      else if (e.container) S[i] = 1.15;
      else if (e.t === 'barrel') S[i] = 1.1;
      else if (e.t === 'supply') S[i] = 0.9;
      if (e.t === 'term') L.addLight(e.x, 1.4, e.z, 0x3a8aff, 0.5, 3.5);
      if (e.t === 'laser') L.addLight(e.x, 1.1, e.z, 0xff2030, 0.35, 3.5);
    }
    for (const l of th.lights || []) L.addLight(l[0], l[1], l[2], l[3], l[4], l[5]);
    return L;
  }

  /* ------------------------------------------------------------ construction du niveau */
  function texLum(R) {
    let t; if (R.image) t = new T.Texture(R.image); else t = new T.DataTexture(new Uint8Array(R.planche.buffer), R.AW, R.AH, T.RGBAFormat);
    t.flipY = false; t.channel = 1; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
  }
  function texSonde(R, L) { const t = new T.DataTexture(R.sonde, L.W * 4, L.H * 2, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }
  function pixels(R) { if (R.planche) return R.planche; const c = document.createElement('canvas'); c.width = R.AW; c.height = R.AH; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(R.image, 0, 0); return x.getImageData(0, 0, R.AW, R.AH).data; }
  // image du plafond (lampes, lumière reçue) vue dans les sols polis
  function carteReflet(L, R) {
    const { W, H, P } = L, k = 16, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const x = c.getContext('2d'), d = pixels(R), px = R.SW / W, ID = x.createImageData(c.width, c.height), al = L.P.st.plaf['.'] ? A.albedo(L.P.st.plaf['.']) : [0.2, 0.2, 0.2], EC = 5;
    const enc = (v) => { v = Math.min(1, v / EC); return 255 * (v < 0.0031 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const q = Math.floor(j / k) * W + Math.floor(i / k), o = (j * c.width + i) * 4; if (!L.ceil[q]) continue; const m = (Math.floor(((j + 0.5) / k) * px) * R.AW + R.SW + Math.floor(((i + 0.5) / k) * px)) * 4; for (let a = 0; a < 3; a++) { let v = d[m + a] / 255; v *= v; ID.data[o + a] = enc((v / (1.004 - v)) * al[a]); } ID.data[o + 3] = 255; }
    x.putImageData(ID, 0, 0);
    for (const l of P.lampes) { if (l.y < L.wallH - 1.2 || !L.ceil[Math.floor(l.z / CELL) * W + Math.floor(l.x / CELL)]) continue; const w = Math.max(0.3, l.a || 0.3) * (k / CELL), hh = Math.max(0.3, l.b2 || 0.3) * (k / CELL), q = new T.Color(l.c), v = Math.min(EC, 1.2 + l.i * 0.28); x.fillStyle = `rgb(${enc(q.r * v)},${enc(q.g * v)},${enc(q.b * v)})`; x.fillRect((l.x / CELL) * k - w / 2, (l.z / CELL) * k - hh / 2, w, hh); }
    const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; A.U.uPlaf.value = t; A.U.uPD.value.set(W, H, L.wallH, EC); return t;
  }
  function buildLevel(M) {
    const L = layout(M), { W, H, th, wallH } = L;
    makeLighting(L);
    LX.plan(L); L.faces = LX.faces(L);
    const st = L.P.st, R = lumC.get(cleLum(M)) || null, U = A.U, jet = (L.jet = []);
    L.matC = (n) => A.surface(n, {}).map;
    U.uGain.value = 1; U.uEcl.value.setRGB(0, 0, 0);
    if (R) {
      const lm = texLum(R), so = texSonde(R, L); jet.push(lm, so); U.uSonde.value = so; U.uSD.value.set(W, H, CELL, wallH); U.uSH.value.set(R.hs[0], R.hs[1]); jet.push(carteReflet(L, R));
      /* sols et plafonds */
      const add = (cells, y, up, n, o) => {
        const b = { p: [], n: [], u: [], l: [], i: [] }, k = A.taille(n);
        for (const [x, z] of cells) { const a = b.p.length / 3; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const px = (x + i) * CELL, pz = (z + j) * CELL; b.p.push(px, y, pz); b.n.push(0, up ? 1 : -1, 0); b.u.push(px / k, -pz / k); b.l.push((px / (W * CELL)) * 0.5 + (up ? 0 : 0.5), ((pz / (H * CELL)) * R.SH) / R.AH); } if (up) b.i.push(a, a + 2, a + 1, a, a + 3, a + 2); else b.i.push(a, a + 1, a + 2, a, a + 2, a + 3); }
        const m = new T.Mesh(LX.geom(b), A.surface(n, Object.assign({ lm, env: DJ.GFX.env }, o))); m.matrixAutoUpdate = false; L.group.add(m); return m;
      };
      const F = {}, Cf = {}, eau = [];
      for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const i = z * W + x, s = L.solC[i]; if (s === '~') { eau.push([x, z]); continue; } if (!s) continue; (F[s] = F[s] || []).push([x, z]); if (L.ceil[i]) { const q = st.plaf[s] || st.plaf['.']; if (q) (Cf[q] = Cf[q] || []).push([x, z]); } }
      for (const s in F) { const d = st.sol[s] || st.sol['.'] || st.sol[':']; add(F[s], 0, true, d[0], d[1]); }
      for (const q in Cf) add(Cf[q], wallH, false, q, { macro: false });
      if (eau.length && !th.sea) L.group.add(DJ.GFX.bassin(L, eau));
      /* murs */
      const mu = LX.murs(L, R), mat = (s) => (s === 'lum' ? new T.MeshBasicMaterial({ vertexColors: true }) : A.surface(s, { lm, vc: true, env: DJ.GFX.env }));
      const ms = {}; L.murG = {};
      for (const s in mu.G) { const m = new T.Mesh(LX.geom(mu.G[s]), (ms[s] = mat(s))); m.matrixAutoUpdate = false; L.group.add(m); }
      L.murEnt = (e) => { const g = new T.Group(), q = mu.EN.get(e); if (q) for (const s in q) { const b = LX.geom(q[s]); b.translate(-e.x, 0, -e.z); g.add(new T.Mesh(b, ms[s] || (ms[s] = mat(s)))); } return g; };
      L.group.add(LX.etages(L));
      L.lmTex = lm; pelouse(L);
      // clarté du lieu à un endroit donné : l'œil s'y adapte
      L.clarte = (x, z) => { const i = (Math.max(0, Math.min(H - 1, Math.floor(z / CELL))) + H) * W * 4 + Math.max(0, Math.min(W - 1, Math.floor(x / CELL))), f = T.DataUtils.fromHalfFloat; return 0.3 * f(R.sonde[i * 4]) + 0.5 * f(R.sonde[i * 4 + 1]) + 0.2 * f(R.sonde[i * 4 + 2]); };
    } else {
      // course-poursuite : éclairage uniforme
      const s = new Uint16Array(4 * 2 * 4), hf = T.DataUtils.toHalfFloat, a = [0.3, 0.27, 0.34], y = [0.2, 0.17, 0.2]; for (let i = 0; i < 8; i++) for (let c = 0; c < 3; c++) s[i * 4 + c] = hf([a[c], 0, y[c], 0][i % 4]);
      const t = new T.DataTexture(s, 4, 2, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; jet.push(t); U.uSonde.value = t; U.uSD.value.set(1, 1, CELL, 3.5); L.murEnt = () => new T.Group(); A.U.uPlaf.value = (A._vp = A._vp || new T.DataTexture(new Uint8Array(4), 1, 1)); A._vp.needsUpdate = true;
    }
    /* mobilier : fusionné par secteur */
    const asm = (L.asm = new A.Assemblage(12.5)); for (const [n, x, y, z, ry, s, te, sec] of L.P.pose) asm.pose(n, x, y, z, ry, s, te, sec);
    L.group.add(asm.finit());
    /* toiles des tableaux */
    if (L.P.tableaux.length) { const b = { p: [], n: [], u: [], i: [] }; for (const [x, y, z, dx, dz, s, i] of L.P.tableaux) toile(b, x + dx * 0.045, y, z + dz * 0.045, dx, dz, s * 0.62, i); const m = new T.Mesh(LX.geom(b), A.matObjet('tableaux')); m.userData.partage = true; L.group.add(m); }
    /* halos de lumière dans l'air */
    cones(L);
    for (const e of L.ents) buildEnt(L, e);
    E.formes(L);
    if (L.feux) L.anim.push((dt) => { for (const f of L.feux) if (Math.random() < dt * 26) DJ.GFX.fxFeu(f); });
    /* visibilité : on ne dessine que les secteurs qu'on peut apercevoir */
    let tv = 0; const dl = [9, 16, 26][A.q] || 16;
    L.anim.push((dt) => { tv -= dt; if (tv <= 0) { tv = 0.18; asm.maj(E.cam.x, E.cam.z, dl); visibles(L, asm); } });
    return L;
  }
  // pelouses : vrais brins d'herbe
  function pelouse(L) {
    const { W, H } = L, p = [], n = [], c = [], N = [26, 70, 130][A.q] || 70; let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { if (L.solC[z * W + x] !== 'h' || L.solid[z * W + x] >= 99) continue;
      for (let i = 0; i < N; i++) { const px = (x + R()) * CELL, pz = (z + R()) * CELL, a = R() * 6.283, h = 0.05 + R() * R() * 0.17, w = 0.008 + R() * 0.007, l = (R() - 0.3) * h * 0.9, ca = Math.cos(a), sa = Math.sin(a), k = 0.6 + R() * 0.7, j = R() * 0.5; p.push(px - ca * w, 0, pz - sa * w, px + ca * w, 0, pz + sa * w, px - sa * l, h, pz + ca * l); for (let q = 0; q < 3; q++) { n.push(ca * 0.2, 0.96, sa * 0.2); const t = q === 2 ? 1 : 0.35; c.push((0.09 + j * 0.10) * k * t, (0.19 + j * 0.05) * k * t, 0.045 * k * t); } } }
    if (!p.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeBoundingSphere();
    const ix = []; for (let i = 0; i < p.length / 3; i += 3) ix.push(i, i + 1, i + 2, i, i + 2, i + 1); g.setIndex(ix); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMap: DJ.GFX.env }); A.patche(m, {}); const q = new T.Mesh(g, m); q.userData.passe = true; L.group.add(q);
  }
  const _vu = new Set();
  function visibles(L, asm) {
    if (!asm.grp || L.th.noCeil) return; _vu.clear(); const { W, H, solid } = L, ox = E.cam.x / CELL, oz = E.cam.z / CELL, k = CELL / asm.pas, dehors = !L.ceil[Math.max(0, Math.min(H - 1, Math.floor(oz))) * W + Math.max(0, Math.min(W - 1, Math.floor(ox)))]; let ciel = dehors;
    const vu = (cx, cz) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) _vu.add(Math.floor((cx + i * 0.9 + 0.5) * k) + '_' + Math.floor((cz + j * 0.9 + 0.5) * k)); };
    for (let a = 0; a < 200; a++) {
      const t = (a / 200) * 6.28319, dx = Math.cos(t), dz = Math.sin(t); let cx = Math.floor(ox), cz = Math.floor(oz); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = Math.abs(1 / (dx || 1e-9)), az = Math.abs(1 / (dz || 1e-9)); let tx = (dx > 0 ? cx + 1 - ox : ox - cx) * ax, tz = (dz > 0 ? cz + 1 - oz : oz - cz) * az;
      for (let n = 0; n < 90; n++) { if (cx < 0 || cz < 0 || cx >= W || cz >= H) break; vu(cx, cz); const i = cz * W + cx; if (!L.ceil[i] && solid[i] < 99) ciel = true; const e = L.entDe(cx, cz); if (solid[i] >= 99 && n && !(e && e.t === 'door' && (e.kind || L.th.door) === 'gate') && L.ch(cx, cz) !== 'W' && L.defOf(L.ch(cx, cz))?.t !== 'block') break; if (tx < tz) { tx += ax; cx += sx; } else { tz += az; cz += sz; } }
    }
    for (const [key, g] of asm.grp) g.visible = key === 'fond' ? ciel : _vu.has(key);
  }
  function toile(b, x, y, z, dx, dz, s, i) { const tx = dz, tz = -dx, u0 = (i % 4) / 4, v0 = (i >> 2) / 2, a = b.p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.p.push(x + tx * u * s, y + v * s, z + tz * u * s); b.n.push(dx, 0, dz); b.u.push(u0 + ((u + 1) / 2) * 0.25, v0 + ((1 - v) / 2) * 0.5); } b.i.push(a, a + 1, a + 2, a, a + 2, a + 3); }
  function cones(L) {
    if (L.th.noCones || A.q < 1) return; const pos = [], col = [], c = new T.Color(), seg = 20;
    const nor = []; for (const l of L.P.lampes) { if (!l.cone) continue; c.setHex(l.c); const g = (c.r + c.g + c.b) / 3; c.setRGB(c.r * 0.55 + g * 0.45, c.g * 0.55 + g * 0.45, c.b * 0.55 + g * 0.45); const e = 0.05 * Math.min(1.4, l.i / 14), h = l.y - 0.02, r = l.cone, t = 0.16, sl = (r - t) / h, nl = Math.hypot(1, sl); for (let k = 0; k < seg; k++) { const a0 = (k / seg) * 6.2832, a1 = ((k + 1) / seg) * 6.2832; for (const [a, q, y, v] of [[a0, t, l.y, 1], [a0, r, l.y - h, 0], [a1, r, l.y - h, 0], [a0, t, l.y, 1], [a1, r, l.y - h, 0], [a1, t, l.y, 1]]) { pos.push(l.x + Math.cos(a) * q, y, l.z + Math.sin(a) * q); col.push(c.r * e, c.g * e, c.b * e); nor.push(Math.cos(a) / nl, v, Math.sin(a) / nl); } } }
    if (!pos.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere();
    // le voile s'efface sur les bords et vers le bas : on voit de l'air éclairé, pas un cône
    const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: 'attribute vec3 color;varying vec3 vC,vN,vP;varying float vF,vH;void main(){vec4 w=modelMatrix*vec4(position,1.);float d=distance(w.xyz,cameraPosition);vF=smoothstep(2.5,8.,d)*(1.-smoothstep(30.,60.,d));vH=normal.y;vN=vec3(normal.x,0.,normal.z);vP=w.xyz;vC=color;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec3 vC,vN,vP;varying float vF,vH;void main(){vec3 v=cameraPosition-vP;v.y=0.;float k=abs(dot(normalize(vN),normalize(v)));gl_FragColor=vec4(vC*vF*pow(vH,1.8)*pow(k,2.2),1.);}', transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 5; L.group.add(m);
  }
  // reflets : le lieu est filmé depuis son propre centre
  E.reflets = function (L, scene) {
    const r = DJ.GFX.r, R = lumC.get(cleLum(L.M)), { W, H } = L; let best = null, bd = 1e9; const out = !!L.th.out || L.style === 'island' || L.style === 'villa';
    for (const l of L.lamps) { if (!l.fix) continue; const c = L.ceil[Math.floor(l.z / CELL) * W + Math.floor(l.x / CELL)]; const d = Math.hypot(l.x - (W * CELL) / 2, l.z - (H * CELL) / 2) + (!!c === out ? 60 : 0); if (d < bd) { bd = d; best = l; } }
    const p = L.pReflet ? L.pReflet.clone() : best ? new T.Vector3(best.x + 1.6, 1.5, best.z + 1.4) : new T.Vector3((W * CELL) / 2, 1.6, (H * CELL) / 2);
    let lum = L.libre ? Math.max(0.12, L.clarte(p.x, p.z, p.y)) : 0.3; if (R) { const i = Math.floor(p.z / CELL) * W * 4 + Math.floor(p.x / CELL), f = T.DataUtils.fromHalfFloat; lum = Math.max(0.12, 0.3 * f(R.sonde[i * 4]) + 0.5 * f(R.sonde[i * 4 + 1]) + 0.2 * f(R.sonde[i * 4 + 2])); }
    const rt = new T.WebGLCubeRenderTarget(256, { type: DJ.GFX.hdr ? T.HalfFloatType : T.UnsignedByteType, generateMipmaps: false }), cam = new T.CubeCamera(0.15, 220, rt); cam.position.copy(p); scene.add(cam); const tm = r.toneMapping; r.toneMapping = T.NoToneMapping; for (const g of L.asm.grp.values()) g.visible = true;
    const fog = scene.fog; A.U.uEnvK.value = 0.4; cam.update(r, scene); scene.fog = fog; r.toneMapping = tm; scene.remove(cam);
    const pm = new T.PMREMGenerator(r), e = pm.fromCubemap(rt.texture); pm.dispose(); rt.dispose(); if (E._env) E._env.dispose(); E._env = e; A.U.uEnvK.value = R || L.libre ? 1 / lum : 0.7;
    L.group.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.userData.partage) o.material.envMap = e.texture; }); A.majEnv(e.texture); MD.majEnv && MD.majEnv(e.texture); r.setRenderTarget(null);
  };
  E.jette = function (L) { L.group.traverse((o) => { if (!o.isMesh || o.userData.partage || o.isSkinnedMesh) return; if (o.geometry && !o.geometry.userData.partage) o.geometry.dispose(); const m = o.material; if (m && !m.userData.partage && m.dispose) m.dispose(); }); for (const t of L.jet || []) t.dispose(); };

  /* ------------------------------------------------------------ entités : portes, consoles, objets… */
  const basic = (r, g, b, o) => new T.MeshBasicMaterial(Object.assign({ color: new T.Color(r, g, b) }, o || {}));
  const ecran = (nom, r, g, b) => { const [x, y, w, h] = A.inf.planche[nom], t = A.pl.clone(); t.repeat.set(w, -h); t.offset.set(x, y + h); t.needsUpdate = true; return basic(r, g, b, { map: t }); };
  function buildEnt(L, e) {
    const th = L.th, wallH = L.wallH, st = L.P.st, g = new T.Group(); g.position.set(e.x, 0, e.z); L.group.add(g); e.mesh = g;
    const [wx, wz] = L.wallDir(e.cx, e.cz), mesh = MD.mesh, BOX = MD.BOX, obj = (n, p = g) => { const o = A.objet(n); p.add(o); return o; };
    const contre = (o, y, off) => { o.position.set(wx * (CELL / 2 - off), y, wz * (CELL / 2 - off)); o.rotation.y = Math.atan2(wx, wz); return o; };
    switch (e.t) {
      case 'door': {
        const ax = (WALLS.includes(L.ch(e.cx - 1, e.cz)) || L.ch(e.cx - 1, e.cz) === e.ch) && (WALLS.includes(L.ch(e.cx + 1, e.cz)) || L.ch(e.cx + 1, e.cz) === e.ch);
        e.axisX = ax; const kind = e.kind || th.door, n = st.porte[kind] || 'porte_metal', ky = wallH / 3.4;
        const p = (e.panel = new T.Group()); g.add(p); const o = obj(n, p); o.rotation.y = ax ? 0 : Math.PI / 2; o.scale.y = n === 'porte_coffre' ? 1 : ky;
        if (n === 'porte_coffre') { const pl = mesh(BOX(2.5, wallH, 0.26), A.surface('acier', { env: DJ.GFX.env }), 0, wallH / 2, 0, p); if (!ax) pl.rotation.y = Math.PI / 2; pl.material.color.setHex(0x8a9098); }
        const ca = obj(n === 'porte_coffre' ? 'cadre_coffre' : n === 'porte_bois' ? 'cadre_bois' : n === 'porte_or' ? 'cadre_or' : 'cadre_metal'); ca.rotation.y = o.rotation.y; ca.scale.y = ky;
        const left = ax ? WALLS.includes(L.ch(e.cx - 1, e.cz)) : WALLS.includes(L.ch(e.cx, e.cz - 1)); e.slide = left ? -1 : 1;
        if (e.sig || e.need || e.flag || e.hack) { const lm = basic(3, 0.2, 0.2); e.lamp = lm; for (const s of [1, -1]) { const d = mesh(BOX(0.34, 0.07, 0.05), lm, ax ? 0 : s * 0.24, 2.62 * ky, ax ? s * 0.24 : 0, g); if (!ax) d.rotation.y = Math.PI / 2; } }
        e.openK = 0; break;
      }
      case 'switch': {
        const [ox, oz] = L.openDir(e.cx, e.cz); g.rotation.y = Math.atan2(-ox, -oz);
        if (e.model === 'goldslot') { obj('machine_or'); e.light = basic(3, 2.4, 0.6); mesh(BOX(0.7, 0.06, 0.05), e.light, -0.05, 2.02, -0.25, g); break; }
        obj('console0'); e.light = basic(3, 0.2, 0.2); mesh(BOX(0.42, 0.05, 0.05), e.light, 0, 0.93, -0.47, g);
        e.lever = new T.Group(); e.lever.position.set(0, 1.0, 0); g.add(e.lever); const ac = A.matObjet('couches'); void ac; mesh(MD.CYL(0.022, 0.028, 0.5, 10), MD.lam(0xb8bec6), 0, 0.25, 0, e.lever); mesh(MD.CYL(0.05, 0.05, 0.16, 12), MD.lam(0xc02018), 0, 0.52, 0, e.lever); e.lever.rotation.x = -0.6; break;
      }
      case 'term': {
        const [ox, oz] = L.openDir(e.cx, e.cz); g.rotation.y = Math.atan2(-ox, -oz); obj('terminal'); e.screen = ecran('pc_code', 0.3, 1, 3); const s = mesh(new T.PlaneGeometry(0.78, 0.54), e.screen, 0, 1.4, -0.17, g); s.rotation.set(0, Math.PI, 0); s.rotation.order = 'YXZ'; s.rotation.x = e.inc || -0.22; break;
      }
      case 'keypad': { const [ox, oz] = L.openDir(e.cx, e.cz), d = obj('digicode'); d.position.set(ox * (CELL / 2 + 0.07), 1.4, oz * (CELL / 2 + 0.07)); d.rotation.y = Math.atan2(-ox, -oz); e.screen = basic(3, 0.2, 0.2); const s = mesh(BOX(0.24, 0.07, 0.02), e.screen, 0, 0.2, -0.065, d); void s; break; }
      case 'clue': {
        if (e.model === 'painting') { const c = contre(new T.Group(), 1.85, 0.06); g.add(c); obj('tableau_cadre', c); const b = { p: [], n: [], u: [], i: [] }; toile(b, 0, 0, -0.045, 0, -1, 0.62, 5); c.add(new T.Mesh(LX.geom(b), A.matObjet('tableaux'))); c.rotation.z = 0.12; }
        else { g.rotation.y = e.ry || 0; obj(e.model === 'pc' ? 'bureau0' : 'bureau0c'); if (e.model !== 'pc') { const p = mesh(new T.PlaneGeometry(0.42, 0.56), ecran('papier', 1.6, 1.5, 1.3), 0.15, 0.82, -0.1, g); p.rotation.set(-Math.PI / 2, 0, 0.3); } else { const p = mesh(new T.PlaneGeometry(0.2, 0.2), ecran('papier', 1.4, 1.3, 0.7), -0.55, 0.82, -0.3, g); p.rotation.set(-Math.PI / 2, 0, -0.4); } }
        break;
      }
      case 'item': case 'egg': case 'cash': case 'med': case 'ammo': case 'loot': {
        if (e.container === 'sarcophagus') { obj('sarcophage'); break; }
        const k = e.t === 'egg' ? (e.silver ? 'sduck' : 'duck') : e.t === 'loot' ? 'bag_' + (e.bag || 'gold') : e.t === 'cash' ? 'cash' : e.t === 'med' ? 'med' : e.t === 'ammo' ? 'ammo' : e.model, m = MD.item(k);
        m.position.y = e.t === 'item' || e.t === 'egg' ? 1.0 : e.t === 'loot' ? 0 : 0.35; g.add(m);
        if (e.t !== 'loot') e.float = m; else m.rotation.y = (e.id * 1.7) % 6;
        if (e.t === 'item' || e.t === 'egg') { const r = mesh(new T.RingGeometry(0.42, 0.47, 40), basic(...(e.t === 'egg' ? [3, 2.4, 0.5] : [0.4, 2.2, 1.3]), { transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }), 0, 0.03, 0, g); r.rotation.x = -Math.PI / 2; }
        if (e.model === 'diamond') { obj('vitrine'); m.scale.setScalar(1); }
        g.visible = e.shown; break;
      }
      case 'barrel': obj('baril').rotation.y = e.id; e.hp = e.hp || 30; L.barrels.push(e); break;
      case 'supply': { const c = obj('caisse_ravit'); c.scale.setScalar(1.35); const m = MD.item(e.kind === 'med' ? 'med' : 'ammo'); m.position.y = 1.25; m.scale.setScalar(1.2); g.add(m); e.float2 = m; break; }
      case 'fake': { g.add(L.murEnt(e)); for (const [q, r] of L.P.cont) if (q === e) { for (const y of [0, 2.62]) { const o = obj('conteneur_porte'); o.rotation.y = r; o.position.y = y; } } break; }
      case 'laser': {
        const ax = WALLS.includes(L.ch(e.cx - 1, e.cz)) && WALLS.includes(L.ch(e.cx + 1, e.cz)), az = WALLS.includes(L.ch(e.cx, e.cz - 1)) && WALLS.includes(L.ch(e.cx, e.cz + 1)), lm = basic(6, 0.35, 0.45, { transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }), beams = new T.Group(); g.add(beams);
        for (const y of [0.35, 0.85, 1.35, 1.85]) { if (!az || ax) mesh(BOX(CELL, 0.016, 0.016), lm, 0, y, 0, beams); if (!ax || az) mesh(BOX(0.016, 0.016, CELL), lm, 0, y + 0.2, 0, beams); }
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (L.murV(L.ch(e.cx + dx, e.cz + dz))) { const o = obj('emetteur'); o.position.set(dx * 1.17, 0, dz * 1.17); o.rotation.y = Math.atan2(dx, dz); }
        e.beams = beams; e.beamM = lm; L.lasers.push(e); break;
      }
      case 'cam': {
        const head = new T.Group(); head.position.set(wx * (CELL / 2 - 0.35), wallH - 0.5, wz * (CELL / 2 - 0.35)); g.add(head); const ob = new T.Group(); head.add(ob); obj('camera', ob);
        e.camLight = basic(4, 0.3, 0.3); mesh(BOX(0.025, 0.025, 0.02), e.camLight, 0.06, 0.1, -0.31, ob);
        const cg = new T.ConeGeometry(2.6, 7, 28, 1, true); cg.translate(0, -3.5, 0); cg.rotateX(Math.PI / 2);
        const cone = new T.Mesh(cg, basic(0.5, 0.04, 0.04, { transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); ob.rotation.x = -0.45; ob.add(cone); ob.rotation.order = 'YXZ'; ob.rotation.y = Math.atan2(wx, wz);
        e.cone = cone; e.head = head; e.baseYaw = Math.atan2(wx, wz); e.yaw = e.baseYaw; L.cams.push(e); break;
      }
      case 'plate': e.light = basic(3, 2, 0.3); obj('plaque_sol'); mesh(new T.RingGeometry(0.5, 0.56, 40), e.light, 0, 0.075, 0, g).rotation.x = -Math.PI / 2; L.plates.push(e); break;
      case 'zone': { (L.zones[e.zone] = L.zones[e.zone] || []).push(e); const r = mesh(new T.CylinderGeometry(CELL * 0.48, CELL * 0.48, 2.4, 32, 1, true), new T.ShaderMaterial({ vertexShader: 'varying float vY;void main(){vY=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vY;void main(){gl_FragColor=vec4(vec3(.15,1.4,.6)*pow(1.-vY,2.2)*.55,1.);}', transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), 0, 1.2, 0, g); g.visible = false; e.ring = r; break; }
      case 'deco': { const c = contre(new T.Group(), 1.9, 0.06); g.add(c); obj('tableau_cadre', c); const b = { p: [], n: [], u: [], i: [] }; toile(b, 0, 0, -0.045, 0, -1, 0.62, (e.cx + e.cz) % 8); c.add(new T.Mesh(LX.geom(b), A.matObjet('tableaux'))); break; }
    }
  }

  /* ------------------------------------------------------------ collisions et rayons */
  function isSolid(L, x, z) {
    if (x < 0 || z < 0 || x >= L.W || z >= L.H) return true;
    return L.solid[z * L.W + x] > 0;
  }
  function collide(L, p, r, fly) {
    if (L.libre) { if (!fly) L.pousse(p, r); return; }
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
    if (L.libre) return L.rayon(ox, oy, oz, dx, dy, dz, maxD);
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
  // Tir et regard : la vraie forme de ce qu'on voit (js/rayon.js). La grille ci-dessus ne sert plus qu'aux déplacements et à la lumière.
  const BLOQUE = new Set(['door', 'switch', 'term', 'keypad', 'clue', 'barrel', 'supply', 'fake', 'cam', 'deco']);
  E.formes = function (L, fixes) {
    const nu = new Set([L.asm && L.asm.grp && L.asm.grp.size ? [...L.asm.grp.values()][0].parent : null, ...L.ents.map((e) => e.mesh)]);
    if (!fixes) { fixes = []; L.group.updateMatrixWorld(true); const va = (o) => { if (nu.has(o)) return; const g = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry, m = o.material; if (g && !o.userData.passe && !m.isShaderMaterial && !m.transparent && m.side !== T.BackSide && m.blending !== T.AdditiveBlending) { const q = g.attributes.position; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius < 400) { let p = q.array; if (!o.matrixWorld.equals(ID4)) { p = new Float32Array(q.count * 3); const v = new T.Vector3(); for (let i = 0; i < q.count; i++) v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).toArray(p, i * 3); } fixes.push({ pos: p, pas: 3, ix: g.index ? g.index.array : Uint32Array.from({ length: q.count }, (_, i) => i) }); } } for (const c of o.children) va(c); }; va(L.group); }
    L.formes = DJ.RAYON.lieu(fixes, L.asm ? L.asm.tout : []); L.asm.tout = []; L.entB = (x, z) => { if (x < 0 || z < 0 || x >= L.W || z >= L.H) return null; const e = L.entDe(x, z); return e && !e.gone && e.mesh && e.mesh.visible && (BLOQUE.has(e.t) || e.container === 'sarcophagus' || e.model === 'diamond') ? e.mesh : null; };
  };
  const ID4 = new T.Matrix4();
  E.tir = function (L, ox, oy, oz, dx, dy, dz, maxD) {
    if (!L.formes) return rayWorld(L, ox, oy, oz, dx, dy, dz, maxD);
    let t = DJ.RAYON.tire(L.formes, ox, oy, oz, dx, dy, dz, maxD, L.libre ? null : L.entB); const h = DJ.RAYON.H;
    if (t < maxD) { hitN.x = h.x; hitN.y = h.y; hitN.z = h.z; } else hitN.x = hitN.y = hitN.z = 0;
    if (!L.libre && dy < -1e-6 && -oy / dy < t) { const u = -oy / dy, i = Math.floor((ox + dx * u) / CELL), j = Math.floor((oz + dz * u) / CELL), c = i < 0 || j < 0 || i >= L.W || j >= L.H ? null : L.defOf(L.ch(i, j)); if (!c || !c.void) { t = u; hitN.x = hitN.z = 0; hitN.y = 1; } }
    return t;
  };
  const vers = (f) => function (L, ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    return f(L, ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.05;
  };
  const los = vers((L, ...a) => (L.feuillage && L.feuillage(...a) ? 0 : E.tir(L, ...a))); // regard
  E.passage = vers(rayWorld); // peut-on marcher tout droit ?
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

  Object.assign(E, { buildLevel, layout, collide, rayWorld, raySphere, los, path, isSolid });
})();
