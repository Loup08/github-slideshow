/* DOUBLE JEU — les lieux : style de chaque endroit, murs moulurés, façades, mobilier, lampes, décors lointains. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE, C = 2.5, PI = Math.PI;
  const LX = (DJ.LX = {});
  const rng = (s) => { let a = (s * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
  LX.rng = rng;
  const face = (dx, dz) => Math.atan2(-dx, -dz); // l'objet regarde (dx,dz)

  /* ---------------------------------------------------------------- profils de murs : suites [matière, teinte, points [hauteur, saillie]…] ; hauteurs négatives = depuis le plafond */
  const B = (s, t, ...p) => ({ s, t, p });
  const PROFILS = {
    banque: [B('marbre_vert', 0xffffff, [0, 0.05], [0.24, 0.05], [0.28, 0.02]), B('bossage', 0xffffff, [0.28, 0.02], [1.12, 0.02]), B('pierre', 0xfff4e0, [1.12, 0.02], [1.14, 0.055], [1.2, 0.055], [1.23, 0]), B('pierre', 0xffffff, [1.23, 0], [-0.52, 0]), B('or', 0xffffff, [-0.52, 0], [-0.51, 0.02], [-0.47, 0.02], [-0.46, 0]), B('platre', 0xfff6e6, [-0.46, 0], [-0.32, 0.02], [-0.22, 0.09], [-0.1, 0.12], [0, 0.17])],
    bureau: [B('placage', 0x6a4a34, [0, 0.03], [0.12, 0.03], [0.14, 0]), B('platre', 0xe8dcc4, [0.14, 0], [-0.12, 0]), B('platre', 0xffffff, [-0.12, 0], [-0.1, 0.03], [0, 0.07])],
    casino: [B('placage', 0x3a1a14, [0, 0.05], [0.16, 0.05], [0.19, 0.03]), B('lambris', 0xffffff, [0.19, 0.03], [1.05, 0.03]), B('or', 0xffffff, [1.05, 0.03], [1.06, 0.06], [1.11, 0.06], [1.13, 0]), B('tenture', 0xffffff, [1.13, 0], [-0.44, 0]), B('or', 0xffffff, [-0.44, 0], [-0.42, 0.03], [-0.36, 0.03], [-0.34, 0.01]), B('platre', 0x5a2a34, [-0.34, 0.01], [-0.2, 0.08], [-0.08, 0.13]), B('or', 0xffffff, [-0.08, 0.13], [-0.04, 0.16], [0, 0.16])],
    casino_or: [B('marbre_vert', 0xffffff, [0, 0.05], [0.3, 0.05], [0.33, 0]), B('or_mur', 0xffffff, [0.33, 0], [-0.3, 0]), B('or', 0xffffff, [-0.3, 0], [-0.2, 0.05], [0, 0.12])],
    musee: [B('placage', 0x2c1c14, [0, 0.025], [0.2, 0.025], [0.22, 0]), B('platre', 0xf2efe8, [0.22, 0], [-0.62, 0]), B('placage', 0x2c1c14, [-0.62, 0], [-0.61, 0.025], [-0.57, 0.025], [-0.56, 0]), B('platre', 0xffffff, [-0.56, 0], [-0.3, 0], [-0.24, 0.05], [-0.1, 0.1], [0, 0.16])],
    musee_rouge: [B('placage', 0x3a2014, [0, 0.04], [0.2, 0.04], [0.23, 0.02]), B('lambris', 0xffffff, [0.23, 0.02], [0.95, 0.02]), B('or', 0xffffff, [0.95, 0.02], [0.96, 0.05], [1, 0.05], [1.02, 0]), B('rouge_musee', 0xffffff, [1.02, 0], [-0.5, 0]), B('or', 0xffffff, [-0.5, 0], [-0.48, 0.03], [-0.44, 0.03], [-0.42, 0]), B('platre', 0xfff2de, [-0.42, 0], [-0.26, 0.05], [-0.1, 0.12], [0, 0.17])],
    tech: [B('metal', 0x24282e, [0, 0.04], [0.18, 0.04], [0.2, 0]), B('tech', 0xffffff, [0.2, 0], [-0.62, 0]), B('metal', 0x30363e, [-0.62, 0], [-0.61, 0.05], [-0.56, 0.05]), B('lum', 0x1a90ff, [-0.56, 0.05], [-0.53, 0.05]), B('metal', 0x30363e, [-0.53, 0.05], [-0.46, 0.05], [-0.45, 0]), B('tech', 0xc0c8d0, [-0.45, 0], [0, 0])],
    villa: [B('marbre', 0xffffff, [0, 0.03], [0.22, 0.03], [0.25, 0]), B('platre', 0xf0e4cc, [0.25, 0], [1.0, 0]), B('platre', 0xffffff, [1.0, 0], [1.02, 0.035], [1.08, 0.035], [1.1, 0]), B('enduit', 0xfff0dc, [1.1, 0], [-0.46, 0]), B('or', 0xffffff, [-0.46, 0], [-0.45, 0.015], [-0.42, 0.015], [-0.41, 0]), B('platre', 0xffffff, [-0.41, 0], [-0.28, 0.04], [-0.1, 0.12], [0, 0.17])],
    villa_ext: [B('pierre', 0xffffff, [0, 0.1], [0.75, 0.1], [0.85, 0]), B('ocre', 0xffffff, [0.85, 0], [-0.4, 0]), B('pierre', 0xffffff, [-0.4, 0], [-0.38, 0.05], [-0.2, 0.05], [-0.1, 0.12], [0, 0.12])],
    brique: [B('beton', 0xc0bcb4, [0, 0.06], [0.55, 0.06], [0.62, 0]), B('brique', 0xffffff, [0.62, 0], [-0.4, 0]), B('acier', 0x8a8a8a, [-0.4, 0], [-0.39, 0.05], [-0.2, 0.05], [-0.19, 0]), B('brique', 0xffffff, [-0.19, 0], [0, 0])],
    bunker: [B('beton_sombre', 0x909088, [0, 0.05], [0.3, 0.05], [0.33, 0]), B('beton', 0xb4b6a8, [0.33, 0], [1.2, 0]), B('beton', 0x5a6a4a, [1.2, 0], [1.34, 0]), B('beton', 0xc8c8bc, [1.34, 0], [0, 0])],
    ville: [B('pierre', 0xa8a49a, [0, 0.12], [0.5, 0.12], [0.6, 0.05]), B('bossage', 0xd8d0c0, [0.6, 0.05], [-0.35, 0.05]), B('pierre', 0xe8e0d0, [-0.35, 0.05], [-0.3, 0.14], [-0.12, 0.18], [0, 0.18])],
    ville_beton: [B('beton_sombre', 0xb0b0b0, [0, 0.05], [0.4, 0.05], [0.45, 0]), B('brique', 0xd0c0b0, [0.45, 0], [-0.3, 0]), B('beton', 0xffffff, [-0.3, 0], [-0.26, 0.1], [0, 0.1])],
  };

  LX.matsProfil = (n) => PROFILS[n].map((b) => b.s);

  /* ---------------------------------------------------------------- styles */
  const S = (LX.S = {
    docks: { sol: { '.': ['beton'], ':': ['asphalte', { mouille: 0.95 }] }, plaf: { '.': 'tole' }, mur: { '=': ['brique', 'brique'] }, conteneurs: true, lampe: { n: 'suspension', c: 0xffc890, i: 15 }, ext: { c: 0xffa85a, i: 26 }, appoint: 0,
      ciel: [0.028, 0.038, 0.062], lune: 0.16, fond: 0.004, porte: { metal: 'porte_metal', gate: 'porte_grille' }, etagere: 'etagere1', bureau: ['bureau0'], pilier: 'pilier_beton', bazar: ['palette', 'cartons', 'cables', 'poubelle'], loin: 'port', expo: 1.25 },
    bank: { sol: { '.': ['granito', { reflet: 1 }], ',': ['damier', { reflet: 1 }], ':': ['asphalte', { mouille: 0.6 }] }, plaf: { '.': 'faux_plafond', ',': 'caissons' }, mur: { '#': ['banque', 'ville'], '=': ['banque', 'ville'] }, murB: 'bureau', lampe: { n: 'lustre', c: 0xffd8a8, i: 11 }, lampeB: { n: 'plafonnier', c: 0xfff0dc, i: 10 }, ext: { c: 0xffb468, i: 24 }, appoint: 1,
      ciel: [0.03, 0.036, 0.055], lune: 0.1, fond: 0.006, porte: { wood: 'porte_bois', vault: 'porte_coffre', gate: 'porte_grille', metal: 'porte_metal', gold: 'porte_or' }, etagere: 'etagere0', comptoir: true, bureau: ['bureau0', 'bureau0b'], pilier: 'colonne', bazar: ['plante', 'papiers', 'poubelle'], deco: { tableau: 0.16, applique: 0.2 }, facade: 'pierre', loin: 'ville', expo: 1.0 },
    casino: { sol: { '.': ['parquet', { reflet: 1 }], ',': ['moquette'], ':': ['asphalte', { mouille: 0.8 }] }, plaf: { '.': 'plafond_nuit', ',': 'plafond_nuit' }, mur: { '#': ['casino', 'ville'], '=': ['casino_or', 'ville'] }, lampe: { n: 'lustre', c: 0xffb070, i: 17 }, ext: { c: 0xff9ad0, i: 22 }, appoint: 1,
      ciel: [0.045, 0.026, 0.06], lune: 0.08, fond: 0.006, porte: { gold: 'porte_or', vault: 'porte_coffre', gate: 'porte_grille', metal: 'porte_metal', wood: 'porte_bois' }, etagere: 'etagere1', comptoir: true, bureau: ['bureau0c'], pilier: 'colonne', bazar: ['plante', 'poubelle', 'cartons'], deco: { tableau: 0.1, applique: 0.32 }, facade: 'pierre', loin: 'ville', expo: 1.05 },
    museum: { sol: { '.': ['parquet', { reflet: 1 }], ',': ['parquet', { reflet: 1 }], ':': ['asphalte', { mouille: 0.5 }] }, plaf: { '.': 'platre', ',': 'platre' }, mur: { '#': ['musee', 'ville'], '=': ['musee_rouge', 'ville'] }, lampe: { n: 'plafonnier', c: 0xeef0ff, i: 15 }, ext: { c: 0xffc890, i: 22 }, appoint: 1,
      ciel: [0.026, 0.036, 0.062], lune: 0.12, fond: 0.006, porte: { wood: 'porte_bois', gate: 'porte_grille', vault: 'porte_coffre', metal: 'porte_metal', gold: 'porte_or' }, etagere: 'etagere1', bureau: ['bureau0'], pilier: 'colonne', bazar: ['plante', 'cartons'], deco: { tableau: 0.62, applique: 0 }, facade: 'pierre', loin: 'ville', expo: 0.95 },
    datacenter: { sol: { '.': ['dalle_tech', { reflet: 1 }], ',': ['caillebotis'], ':': ['asphalte', { mouille: 0.5 }] }, plaf: { '.': 'beton_sombre' }, mur: { '#': ['tech', 'ville_beton'], '=': ['tech', 'ville_beton'] }, lampe: { n: 'plafonnier', c: 0xa8d8ff, i: 17 }, ext: { c: 0xc0dcff, i: 20 }, appoint: 0.7,
      ciel: [0.02, 0.028, 0.045], lune: 0.08, fond: 0.006, porte: { metal: 'porte_metal', vault: 'porte_coffre', gate: 'porte_grille', wood: 'porte_metal', gold: 'porte_or' }, etagere: 'serveurs', bureau: ['bureau2'], pilier: 'pilier_beton', bazar: ['cables', 'cables', 'cartons'], deco: {}, facade: 'beton', loin: 'ville', chemins: true, expo: 1.2 },
    villa: { sol: { '.': ['marbre', { reflet: 1 }], ',': ['damier', { reflet: 1 }], ':': ['dalles', { mouille: 1 }], h: ['herbe'] }, plaf: { '.': 'caissons', ',': 'caissons' }, mur: { '#': ['villa', 'villa_ext'], '=': ['haie', 'haie'] }, lampe: { n: 'lustre', c: 0xffd09a, i: 9 }, ext: { c: 0xffb060, i: 22 }, appoint: 0.8, haieH: 2.7,
      ciel: [0.045, 0.055, 0.085], lune: 0.12, fond: 0.005, porte: { wood: 'porte_bois', vault: 'porte_coffre', gate: 'porte_grille', metal: 'porte_metal', gold: 'porte_or' }, etagere: 'etagere0', bureau: ['bureau0'], pilier: 'colonne', bazar: ['plante'], deco: { tableau: 0.3, applique: 0.2 }, dehors: ['applique'], toit: 'tuile', loin: 'colline', expo: 1.1 },
    island: { sol: { '.': ['beton', { mouille: 0.35 }], ':': ['sable'], h: ['herbe'] }, plaf: { '.': 'beton_sombre' }, mur: { '#': ['bunker', 'roche'], '=': ['haie', 'haie'] }, lampe: { n: 'plafonnier', c: 0xffd8a0, i: 11 }, ext: { c: 0xffa858, i: 20 }, appoint: 0.6, haieH: 3.0,
      ciel: [0.075, 0.075, 0.12], lune: 0.3, fond: 0.005, porte: { metal: 'porte_metal', vault: 'porte_coffre', gate: 'porte_grille', wood: 'porte_metal', gold: 'porte_or' }, etagere: 'etagere1', bureau: ['bureau0c'], pilier: 'pilier_beton', bazar: ['caisse_ravit', 'cartons', 'cables'], deco: {}, loin: 'mer', expo: 1.15 },
    chase: { sol: {}, plaf: {}, mur: {}, lampe: { n: 'plafonnier', c: 0xffffff, i: 1 }, ext: { c: 0xffffff, i: 1 }, ciel: [0.05, 0.045, 0.08], lune: 0.15, fond: 0.02, porte: {}, bureau: ['bureau0'], etagere: 'etagere1', pilier: 'pilier_beton', bazar: [], deco: {}, loin: 'route', expo: 1.2 },
  });
  LX.styleDe = (M) => { for (const k in DJ.THEMES) if (DJ.THEMES[k] === M.theme || DJ.THEMES[k].walls === M.theme.walls) return k; return 'bank'; };

  /* ---------------------------------------------------------------- petites pièces fabriquées par le code (cadres, poutres, rebords) */
  let fabOK = false;
  function fabrique() {
    if (fabOK) return; fabOK = true;
    const A = DJ.A;
    const fab = (n, L) => {
      const b = {};
      for (const [w, h, d, x, y, z, slot, te = 0xffffff] of L) {
        const k = slot === 'lum' || slot === 'verre' ? slot : 'couches', g = new T.BoxGeometry(w, h, d), r = (b[k] = b[k] || { p: [], n: [], u: [], c: [], k: [], i: [], nv: 0 }), c = new T.Color(te); if (k === 'lum') c.multiplyScalar(2);
        const P = g.attributes.position, N = g.attributes.normal, t = k !== 'couches' ? 1 : A.taille(slot), co = A.inf.couches.indexOf(slot);
        for (let i = 0; i < P.count; i++) { const px = P.getX(i) + x, py = P.getY(i) + y, pz = P.getZ(i) + z, nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); r.p.push(px, py, pz); r.n.push(nx, ny, nz); r.c.push(c.r, c.g, c.b); r.k.push(co < 0 ? 0 : co); if (Math.abs(ny) > 0.5) r.u.push(px / t, pz / t); else if (Math.abs(nx) > 0.5) r.u.push(pz / t, py / t); else r.u.push(px / t, py / t); }
        for (const q of g.index.array) r.i.push(q + r.nv); r.nv += P.count;
      }
      for (const k in b) { const r = b[k]; b[k] = { p: new Float32Array(r.p), n: new Float32Array(r.n), u: new Float32Array(r.u), c: new Float32Array(r.c), k: new Float32Array(r.k), i: new Uint32Array(r.i), nv: r.nv }; }
      A.OBJ[n] = { b };
    };
    const cadre = (n, s, t, e) => fab(n, [[0.13, 3.4, e, -1.2, 1.7, 0, s, t], [0.13, 3.4, e, 1.2, 1.7, 0, s, t], [2.5, 0.13, e, 0, 3.34, 0, s, t], [0.2, 0.22, e + 0.04, -1.17, 0.11, 0, s, t], [0.2, 0.22, e + 0.04, 1.17, 0.11, 0, s, t]]);
    cadre('cadre_bois', 'placage', 0x5a3520, 0.34); cadre('cadre_metal', 'metal', 0x4a5058, 0.32); cadre('cadre_or', 'or', 0xffffff, 0.4);
    fab('vitrage', [[2.5, 0.12, 0.1, 0, 0.06, 0, 'metal', 0x3a3a40], [2.5, 0.1, 0.1, 0, 3.35, 0, 'metal', 0x3a3a40], [0.05, 3.2, 0.08, -1.22, 1.7, 0, 'metal', 0x3a3a40], [2.5, 0.05, 0.08, 0, 1.05, 0, 'metal', 0x3a3a40], [2.5, 3.3, 0.02, 0, 1.7, 0, 'verre', 0xbfe4ea]]);
    fab('poutre', [[2.5, 0.03, 0.2, 0, -0.02, 0, 'metal', 0x6a5a50], [2.5, 0.22, 0.03, 0, -0.14, 0, 'metal', 0x6a5a50], [2.5, 0.03, 0.2, 0, -0.26, 0, 'metal', 0x6a5a50]]);
    fab('chemin', [[2.5, 0.02, 0.5, 0, 0, 0, 'caillebotis', 0xb0b8c0], [2.5, 0.1, 0.02, 0, 0.04, 0.25, 'metal', 0x5a626a], [2.5, 0.1, 0.02, 0, 0.04, -0.25, 'metal', 0x5a626a], [2.5, 0.05, 0.09, 0, 0.04, 0.1, 'plastique', 0x20262e], [2.5, 0.05, 0.12, 0, 0.04, -0.07, 'plastique', 0x1c4a7a], [0.03, 0.6, 0.03, 0.9, 0.3, 0.24, 'metal', 0x5a626a], [0.03, 0.6, 0.03, 0.9, 0.3, -0.24, 'metal', 0x5a626a]]);
    fab('caisson_lum', [[2.5, 0.03, 0.12, 0, -0.05, 0, 'lum', 0x8ad0ff], [2.5, 0.06, 0.2, 0, -0.02, 0, 'metal', 0x30363e]]);
    fab('spot', [[0.2, 0.03, 0.2, 0, -0.015, 0, 'metal', 0x9a958c], [0.12, 0.012, 0.12, 0, -0.034, 0, 'lum', 0xffe2b4]]);
    fab('spot_froid', [[1.2, 0.05, 0.16, 0, -0.025, 0, 'metal', 0x9aa0a8], [1.12, 0.014, 0.1, 0, -0.055, 0, 'lum', 0xd8ecff]]);
    fab('bordure', [[2.5, 0.09, 0.16, 0, 0.045, 0, 'beton', 0xb8b4ac]]);
    fab('margelle', [[2.5, 0.1, 0.42, 0, 0.02, 0, 'pierre', 0xfff4e4]]);
    fab('bastingage', [[2.5, 0.05, 0.05, 0, 1.05, 0, 'metal', 0xc8a020], [2.5, 0.05, 0.05, 0, 0.6, 0, 'metal', 0xc8a020], [0.06, 1.05, 0.06, 0, 0.52, 0, 'metal', 0xc8a020]]);
  }
  LX.fabrique = fabrique;

  /* ---------------------------------------------------------------- plan du lieu : tout ce qui est posé, avant l'éclairage */
  LX.plan = function (L) {
    const { W, H, ch, M } = L, st = S[(L.style = LX.styleDe(M))], id = M.id || 'x';
    let sd = 7; for (const c of id + (M.contract ? M.contract.seed : '')) sd = (sd * 31 + c.charCodeAt(0)) & 0xffffff;
    const R = rng(sd), h = L.wallH, WL = '#=W', def = L.defOf, mur = L.murV;
    const P = (L.P = { st, pose: [], lampes: [], tableaux: [], ecl: [], cont: [] }), A = DJ.A;
    const pose = (n, x, y, z, ry = 0, s = 1, te = null, sec) => P.pose.push([n, x, y, z, ry, s, te, sec]);
    const at = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? '#' : ch(x, z));
    const bloc = (x, z) => { const c = at(x, z), d = def(c); return d && d.t === 'block' && !d.void ? d.model : null; };
    const estMur = (x, z) => mur(at(x, z));
    const plaf = (x, z) => x >= 0 && z >= 0 && x < W && z < H && L.ceil[z * W + x];
    const cen = (x) => (x + 0.5) * C;
    const occ = (L.occ = new Float32Array(W * H * 6));
    const pleine = (x, z, x0, x1, z0, z1, y1) => { const k = (z * W + x) * 6; if (occ[k + 5] && occ[k + 4] > y1) return; occ.set([Math.max(x * C + 0.01, x0), Math.min((x + 1) * C - 0.01, x1), Math.max(z * C + 0.01, z0), Math.min((z + 1) * C - 0.01, z1), y1, 1], k); };
    const occupe = (n, px, pz, ry, s = 1, red = 0.92) => { // empreinte de l'objet dans les cases (ombres)
      const b = A.boite(n), c = Math.abs(Math.cos(ry)) > 0.7; let hx = ((b.max.x - b.min.x) / 2) * s * red, hz = ((b.max.z - b.min.z) / 2) * s * red, ox = ((b.max.x + b.min.x) / 2) * s, oz = ((b.max.z + b.min.z) / 2) * s;
      const cs = Math.cos(ry), sn = Math.sin(ry), wx = px + ox * cs + oz * sn, wz = pz - ox * sn + oz * cs; if (!c) { const t = hx; hx = hz; hz = t; }
      for (let z = Math.floor((wz - hz) / C); z <= Math.floor((wz + hz) / C); z++) for (let x = Math.floor((wx - hx) / C); x <= Math.floor((wx + hx) / C); x++) if (x >= 0 && z >= 0 && x < W && z < H) pleine(x, z, wx - hx, wx + hx, wz - hz, wz + hz, Math.min(h - 0.05, b.max.y * s));
    };
    L.occupe = occupe;
    const vois = [[0, -1], [-1, 0], [1, 0], [0, 1]];
    const faceMur = (x, z) => { for (const [dx, dz] of vois) if (estMur(x + dx, z + dz)) return [dx, dz]; return null; };
    const libre = (x, z) => '.,:'.includes(at(x, z));

    /* mobilier */
    const fait = new Uint8Array(W * H);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const m = bloc(x, z); if (!m || fait[z * W + x]) continue;
      const px = cen(x), pz = cen(z), w = faceMur(x, z); let ry = w ? face(-w[0], -w[1]) : 0;
      const met = (n, dx = 0, dz = 0, r = ry, s = 1, te = null) => { pose(n, px + dx, 0, pz + dz, r, s, te); occupe(n, px + dx, pz + dz, r, Array.isArray(s) ? s[0] : s); };
      if (m === 'crate') {
        const t = R();
        if (id === 'chase' || t < 0.4) met('caisse0', 0, 0, (R() - 0.5) * 0.12); else if (t < 0.6) met('caisse0b', 0, 0, (R() - 0.5) * 0.1); else met('caisse1', 0, 0, R() < 0.5 ? 0 : PI / 2);
      } else if (m === 'desk') {
        let n = 1; while (bloc(x + n, z) === 'desk') n++; let v = 1; while (bloc(x, z + v) === 'desk') v++;
        if (st.comptoir && (n >= 3 || v >= 3)) {
          const hor = n >= 3, k = hor ? n : v; let haut = 0, bas = 0; for (let i = 0; i < k; i++) { for (let q = 1; q < 5; q++) { if (hor ? libre(x + i, z - q) : libre(x - q, z + i)) haut++; if (hor ? libre(x + i, z + q) : libre(x + q, z + i)) bas++; } }
          const r = hor ? (bas >= haut ? face(0, 1) : 0) : bas >= haut ? face(1, 0) : face(-1, 0);
          for (let i = 0; i < k; i++) { const X = hor ? x + i : x, Z = hor ? z : z + i; fait[Z * W + X] = 1; pose('bureau1', cen(X), 0, cen(Z), r); occupe('bureau1', cen(X), cen(Z), r, 1, 1); pleine(X, Z, X * C, (X + 1) * C, Z * C, (Z + 1) * C, 1.05); }
        } else { const n0 = st.bureau[Math.floor(R() * st.bureau.length)]; met(n0, w ? w[0] * -0.0 : 0, 0, ry); if (!st.comptoir || R() < 0.6) { /* fauteuil implicite */ } }
      } else if (m === 'pillar') { met(st.pilier, 0, 0, 0, [st.pilier === 'colonne' ? 1.15 : 1.25, h / 4, st.pilier === 'colonne' ? 1.15 : 1.25]); }
      else if (m === 'shelf') { const lat = bloc(x, z - 1) === 'shelf' || bloc(x, z + 1) === 'shelf'; const hor = bloc(x - 1, z) === 'shelf' || bloc(x + 1, z) === 'shelf'; met(st.etagere, 0, 0, lat && !hor ? PI / 2 : R() < 0.5 ? 0 : PI); }
      else if (m === 'slot') { const s = bloc(x, z + 1) || estMur(x, z + 1) ? 0 : R() < 0.5 && !estMur(x, z - 1) ? PI : 0; const k = Math.floor(R() * 4); for (const d of [-0.56, 0.56]) { pose('machine' + ((k + (d > 0)) % 4), px + d, 0, pz, s); } pleine(x, z, x * C + 0.1, (x + 1) * C - 0.1, pz - 0.5, pz + 0.5, 1.95); P.lampes.push({ x: px, y: 1.45, z: pz + (s ? 0.9 : -0.9), c: [0xff5fd0, 0x5fd8ff, 0xffc850, 0x9dff70][k], i: 0.55, r: 5, mou: 0.5 }); }
      else if (m === 'roulette') { const rt = bloc(x + 1, z) === 'roulette' && !fait[z * W + x + 1]; if (rt) { fait[z * W + x + 1] = 1; pose('roulette', px, 0, pz, 0); occupe('roulette', px, pz, 0); pose('blackjack', px + C, 0, pz, 0); occupe('blackjack', px + C, pz, 0); } else met(R() < 0.5 ? 'blackjack' : 'roulette', 0, 0, 0); }
      else if (m === 'car') {
        let v = 1; while (bloc(x, z + v) === 'car' && v < 2) v++; let n = 1; while (bloc(x + n, z) === 'car' && n < 2) n++;
        const b = 'berline' + Math.floor(R() * 3);
        if (v === 2) { fait[(z + 1) * W + x] = 1; pose(b, px, 0, pz + C / 2, R() < 0.5 ? 0 : PI); occupe(b, px, pz + C / 2, 0); }
        else if (n === 2) { fait[z * W + x + 1] = 1; pose(b, px + C / 2, 0, pz, R() < 0.5 ? PI / 2 : -PI / 2); occupe(b, px + C / 2, pz, PI / 2); }
        else { pose('moto', px - 0.45, 0, pz, 0.25); pose('moto', px + 0.5, 0, pz, 0.32); occupe('moto', px, pz, 0, 1.4); }
      } else if (m === 'van') {
        for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) if (bloc(x + a, z + b) === 'van') fait[(z + b) * W + x + a] = 1;
        const two = bloc(x + 1, z) === 'van', tall = bloc(x, z + 1) === 'van';
        if (two && tall) { pose('fourgon', px + 0.08, 0, pz + C / 2, 0, 0.96); occupe('fourgon', px, pz + C / 2, 0); pose('berline2', px + C + 0.02, 0, pz + C / 2 + 0.05, PI, 1); occupe('berline2', px + C, pz + C / 2, 0); }
        else { const r = two ? PI / 2 : 0; pose('fourgon', px + (two ? C / 2 : 0), 0, pz + (tall ? C / 2 : 0), r, 0.92); occupe('fourgon', px + (two ? C / 2 : 0), pz + (tall ? C / 2 : 0), r); }
      } else if (m === 'palm') { pose('palmier', px, 0, pz, R() * 6.28, 0.85 + R() * 0.35); pleine(x, z, px - 0.2, px + 0.2, pz - 0.2, pz + 0.2, h); for (let i = 0; i < 2; i++) pose('buisson', px + (R() - 0.5) * 1.4, 0, pz + (R() - 0.5) * 1.4, R() * 6.28, 0.7 + R() * 0.6); }
      else if (m === 'statue') { met('statue' + (R() < 0.5 ? 0 : 1), 0, 0, w ? ry : R() < 0.5 ? 0 : PI); if (st === S.museum) { const o = L.openDir(x, z); pose('cordon', px + o[0] * 1.15, 0, pz + o[1] * 1.15, face(o[0], o[1])); P.ecl.push([px + o[0] * 1.2, pz + o[1] * 1.2, px, 1.5, pz]); } }
      else if (m === 'plant') met('plante', 0, 0, R() * 6, 1.05);
      else if (m === 'gold') met('or_palette', 0, 0, R() * 0.3, 1.1);
      else if (m === 'sofa') met('canape');
      else if (m === 'rock') { met('rocher1', 0, 0, R() * 6, 1.25); pose('rocher0', px + 0.6, 0, pz - 0.5, R() * 6, 0.8); }
      else met('caisse0');
    }
    // entités solides
    for (const e of L.ents) { const o = { switch: [0.45, 1.0], term: [0.42, 1.0], supply: [0.6, 0.76], barrel: [0.34, 1.05] }[e.t]; if (o) pleine(e.cx, e.cz, e.x - o[0], e.x + o[0], e.z - o[0], e.z + o[0], o[1]); else if (e.t === 'clue' && e.model !== 'painting') { const w = faceMur(e.cx, e.cz); e.ry = w ? face(-w[0], -w[1]) : 0; occupe('table_mission', e.x, e.z, e.ry); } else if (e.container) occupe('sarcophage', e.x, e.z, 0); }

    /* conteneurs (murs des quais) */
    L.mer = (x, z) => false;
    const bord = (x, z) => x === 0 || z === 0 || x === W - 1 || z === H - 1;
    if (L.th.sea) L.mer = (x, z) => bord(x, z) && at(x, z) === '#' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && z + b >= 0 && x + a < W && z + b < H && at(x + a, z + b) === '~' && (b !== 0 || true)) && (z === 0 || z === H - 1);
    if (st.conteneurs) {
      const TE = [0xb8503c, 0x3c6ea8, 0x4a8a58, 0xc89030, 0x8a9098, 0x9a3a54, 0x2f7f8a], pris = new Uint8Array(W * H), c0 = (x, z) => x >= 0 && z >= 0 && x < W && z < H && at(x, z) === '#' && !pris[z * W + x] && !L.mer(x, z);
      const cont = (x, z, n, hor) => { // un conteneur de n cases, et un second dessus
        for (let e = 0; e < 2; e++) {
          if (e && R() < 0.22 && !bord(x, z)) continue;
          const te = TE[Math.floor(R() * TE.length)], inv = R() < 0.5;
          for (let i = 0; i < n; i++) {
            const X = hor ? x + i : x, Z = hor ? z : z + i; pris[Z * W + X] = 1;
            const deb = i === 0, fin = i === n - 1; let nm = 'conteneur_milieu', r = hor ? 0 : PI / 2;
            // le modèle est couché le long de x, extrémité fermée vers -x
            if (n === 1) { nm = 'conteneur_porte'; const o = L.openDir(X, Z); r = Math.atan2(o[1], -o[0]); pose('conteneur_bout', cen(X), e * 2.62, cen(Z), r + PI, [0.98, 0.999, 0.998], te); }
            else if (deb || fin) { nm = (deb ? !inv : inv) ? 'conteneur_porte' : 'conteneur_bout'; r = hor ? (deb ? 0 : PI) : deb ? -PI / 2 : PI / 2; }
            pose(nm, cen(X), e * 2.62, cen(Z), r, [nm === 'conteneur_milieu' ? 1.02 : 1.005, 1, 1], te);
          }
        }
      };
      for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (c0(x, z)) {
        let a = 1, b = 1; while (c0(x + a, z) && a < 5) a++; while (c0(x, z + b) && b < 5) b++;
        const lib = (n, hor) => n; if (a >= b) cont(x, z, lib(a), true); else cont(x, z, lib(b), false);
      }
      for (const e of L.ents) if (e.t === 'fake') { const o = L.openDir(e.cx, e.cz); P.cont.push([e, Math.atan2(o[1], -o[0])]); }
    }

    /* lampes */
    const lmp = (n, x, y, z, ry, s) => pose(n, x, y, z, ry, s);
    const col = (c) => new T.Color(c);
    const zone = (x, z) => { const c = L.solC[z * W + x]; return c; };
    const mis = [];
    for (const l of L.lamps) {
      if (!l.fix) continue; const cx = Math.floor(l.x / C), cz = Math.floor(l.z / C);
      if (l.out) {
        // réverbère : la crosse part vers le côté le plus dégagé
        let r = 0, b = -1; for (const [dx, dz] of vois) { let n = 0; while (n < 6 && !estMur(cx + dx * (n + 1), cz + dz * (n + 1))) n++; if (n > b) { b = n; r = face(dx, dz); } }
        lmp('reverbere', l.x, 0, l.z, r); const o = [-Math.sin(r), -Math.cos(r)]; P.lampes.push({ x: l.x + o[0] * 1.0, y: 4.55, z: l.z + o[1] * 1.0, c: st.ext.c, i: st.ext.i, r: 17, a: 0.3, b2: 0.2, bas: 1, halo: 0.1, mou: 0.4, cone: 3.2 });
      } else {
        const f = st.lampeB && zone(cx, cz) !== ',' ? st.lampeB : st.lampe, nm = f.n; mis.push([cx, cz]);
        const dy = nm === 'lustre' ? 0.62 : nm === 'suspension' ? 0.7 : 0.09; lmp(nm, l.x, h, l.z, 0, nm === 'lustre' ? 1.25 : nm === 'plafonnier' ? 1.3 : 1.2);
        P.lampes.push({ x: l.x, y: h - dy, z: l.z, c: f.c, i: f.i, r: 15, a: nm === 'plafonnier' ? 1.3 : 0.5, b2: nm === 'plafonnier' ? 0.7 : 0.5, bas: nm === 'lustre' ? 0 : 1, halo: nm === 'suspension' ? 0.02 : 0.12, mou: 0.35, cone: nm === 'lustre' ? 0 : 1.8 });
      }
    }
    // éclairage d'appoint : petits spots encastrés dans les zones sans lampe
    if (st.appoint) for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (!plaf(x, z) || estMur(x, z) || (x + z) % 2 || at(x, z) === 'd') continue; const D = def(at(x, z)); if (D && (D.t === 'door' || (D.t === 'block' && D.h > 2.4))) continue;
      if (mis.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) continue; mis.push([x, z]);
      const fr = st === S.datacenter || st === S.museum || (st.lampeB && zone(x, z) !== ','); lmp(fr ? 'spot_froid' : 'spot', cen(x), h, cen(z), 0, 1); P.lampes.push({ x: cen(x), y: h - 0.07, z: cen(z), c: fr ? (st.lampeB || st.lampe).c : st.lampe.c, i: st.lampe.i * 0.3 * st.appoint, r: 10, a: fr ? 1 : 0.1, b2: 0.1, bas: 1, halo: 0, mou: 0.3 });
    }
    // lueurs : terminaux, serveurs, lasers, diamant
    for (const e of L.ents) { if (e.t === 'term') P.lampes.push({ x: e.x, y: 1.5, z: e.z, c: 0x4a9cff, i: 0.5, r: 4, mou: 0.3 }); if (e.t === 'laser') P.lampes.push({ x: e.x, y: 1.1, z: e.z, c: 0xff2030, i: 0.3, r: 4, mou: 0.4 }); if (e.model === 'diamond') { P.lampes.push({ x: e.x, y: h - 0.1, z: e.z, c: 0xbfe4ff, i: 24, r: 8, mou: 0.2, bas: 1, cone: 0.9 }); pose('spot', e.x, h, e.z, 0, 1.6); } }
    if (st.etagere === 'serveurs') for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (bloc(x, z) === 'shelf' && (x + z) % 2 === 0) P.lampes.push({ x: cen(x), y: 1.5, z: cen(z) + (R() < 0.5 ? 1.1 : -1.1), c: R() < 0.8 ? 0x30b0ff : 0x40ffb0, i: 0.55, r: 5, mou: 0.6 });

    /* habillage des murs */
    const pris = new Uint8Array(W * H * 4), dI = (dx, dz) => (dx > 0 ? 0 : dx < 0 ? 1 : dz > 0 ? 2 : 3);
    const surMur = (n, x, z, dx, dz, y, off = 0.01, s = 1, te) => pose(n, cen(x) - dx * (C / 2 - off), y, cen(z) - dz * (C / 2 - off), face(dx, dz), s, te); // case libre (x,z), mur du côté -d
    for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
      const c = at(x, z), D = def(c); if (estMur(x, z) || (D && ['door', 'fake', 'keypad'].includes(D.t))) continue; const int = plaf(x, z), bl = bloc(x, z);
      for (const [dx, dz] of vois) {
        const q = at(x - dx, z - dz); if (q !== '#' && q !== '=') continue; if (st.conteneurs && q === '#') continue;
        const k = (z * W + x) * 4 + dI(dx, dz), ax = dx ? 0 : 1, lisse = estMur(x - dx + ax, z - dz + (1 - ax)) && estMur(x - dx - ax, z - dz - (1 - ax)), r = R();
        const pf = st.mur[q] || st.mur['#']; if (!pf || pf[int ? 0 : 1] === 'haie' || pf[int ? 0 : 1] === 'roche') continue;
        if (int) {
          const dec = st.deco || {};
          if (dec.tableau && lisse && !(bl === 'shelf') && !(c === 'f') && r < dec.tableau && (x + z) % 2 === 0) {
            if (D && D.t === 'clue') continue; const i = Math.floor(R() * 8), sx = 0.95 + R() * 0.45, y = Math.min(h - 1.35, 1.95), of = 0.05;
            surMur('tableau_cadre', x, z, dx, dz, y, of, sx); P.tableaux.push([cen(x) - dx * (C / 2 - of - 0.02), y, cen(z) - dz * (C / 2 - of - 0.02), dx, dz, sx, i]); pris[k] = 1;
            if (st === S.museum) P.ecl.push([cen(x) + dx * 0.2, cen(z) + dz * 0.2, cen(x) - dx * 1.2, y, cen(z) - dz * 1.2]);
          } else if (dec.applique && r > 1 - dec.applique && lisse && (x * 3 + z) % 3 === 0 && bl !== 'shelf') { surMur('applique', x, z, dx, dz, 2.15, 0.02, 1.2); P.lampes.push({ x: cen(x) - dx * 0.95, y: 2.35, z: cen(z) - dz * 0.95, c: st.lampe.c, i: 1.5, r: 6, mou: 0.12 }); pris[k] = 1; }
          else if (st.chemins && lisse && r < 0.12) surMur('clim', x, z, dx, dz, 0, 0.6, 0.8);
        } else {
          if ((st.dehors || st.facade) && lisse && (x * (dz ? 1 : 0) + z * (dx ? 1 : 0)) % 5 === 2) { surMur('applique', x, z, dx, dz, 2.5, 0.1, 1.4); P.lampes.push({ x: cen(x) - dx * 0.8, y: 2.7, z: cen(z) - dz * 0.8, c: st.ext.c, i: 2.4, r: 8, mou: 0.15 }); }
          else if (st.facade && lisse && r < 0.1 && !bl) surMur('poubelle', x, z, dx, dz, 0, 0.65);
        }
      }
    }
    for (const e of P.ecl) P.lampes.push({ x: e[0], y: h - 0.08, z: e[1], c: 0xffe6c4, i: 3.2, r: 7, a: 0.1, b2: 0.1, bas: 1, mou: 0.3 }), pose('spot', e[0], h, e[1], 0, 0.9);

    /* petit bazar non solide, contre les murs */
    if (L.th.clutter !== false && st.bazar.length) for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (!libre(x, z)) continue; const w = faceMur(x, z); if (!w || R() > 0.13) continue; const k = st.bazar[Math.floor(R() * st.bazar.length)], o = k === 'plante' ? 0.75 : 0.62; if (!plaf(x, z) && ['plante', 'papiers'].includes(k)) continue;
      const px = cen(x) + w[0] * o, pz = cen(z) + w[1] * o; pose(k, px, 0, pz, k === 'cables' ? face(w[0], w[1]) : R() * 6.28, k === 'plante' ? 0.85 : 1); if (k === 'palette' && R() < 0.6) pose('cartons', px, 0.15, pz, R() * 6);
    }
    /* vitrages */
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (at(x, z) === 'W') { const hor = at(x - 1, z) === 'W' || at(x + 1, z) === 'W' || estMur(x - 1, z); pose('vitrage', cen(x), 0, cen(z), hor ? 0 : PI / 2, [1, h / 3.4, 1]); }
    /* plafonds techniques */
    if (st.chemins) for (let z = 2; z < H - 2; z += 3) for (let x = 1; x < W - 1; x++) if (plaf(x, z) && !estMur(x, z) && at(x, z) !== 'd') { pose('chemin', cen(x), h - 0.62, cen(z), 0); }
    if (st.conteneurs) for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (plaf(x, z) && !estMur(x, z) && z % 2 === 0) pose('poutre', cen(x), h, cen(z), 0);

    LX.exterieur(L, P, pose, R, { at, estMur, plaf, cen, libre, bord, bloc });
    return P;
  };

  /* ---------------------------------------------------------------- dehors et décors lointains */
  LX.exterieur = function (L, P, pose, R, F) {
    const { W, H } = L, st = P.st, X = W * C, Z = H * C, { at, cen, libre, plaf, estMur } = F, loin = (n, x, y, z, r, s, t) => pose(n, x, y, z, r, s, t, 'fond');
    if (st.loin === 'port') {
      for (let x = 1; x < W - 1; x++) if (at(x, 1) === '~') { if (x % 6 !== 3) pose('gardecorps', cen(x), 0, 2 * C + 0.16, 0, [0.965, 1, 1]); else pose('bitte', cen(x), 0, 2 * C + 0.45, 0, 1.1); }
      if (L.M.id === 'siege') return void loin('grue', X + 16, 0, Z * 0.4, 0, 1);
      loin('grue', -14, -0.2, 14, 0, 1); loin('grue', X + 14, -0.2, 14, 0, 1); loin('grue', X * 0.62, -0.2, Z + 28, PI, 1); loin('cargo', X * 0.42, -1.4, -26, PI / 2, 1); loin('phare', X * 1.15, -1, -115, 0, 1.2); loin('yacht', X * 0.08, -0.6, -16, 1.2, 1);
    } else if (st.loin === 'colline') {
      for (let x = -2; x < W + 2; x += 1.6) { if (R() < 0.75) loin('cypres', x * C, 0, -3 - R() * 6, R() * 6, 0.8 + R() * 0.5); if (R() < 0.6) loin(R() < 0.5 ? 'cypres' : 'pin', x * C, 0, Z + 3 + R() * 6, R() * 6, 0.8 + R() * 0.5); }
      for (let z = 0; z < H; z += 1.8) for (const s of [-1, 1]) if (R() < 0.8) loin(R() < 0.6 ? 'cypres' : 'pin', s < 0 ? -3 - R() * 5 : X + 3 + R() * 5, 0, z * C, R() * 6, 0.8 + R() * 0.55);
      loin('maison', -48, 7, -40, 0.7, 1.2); loin('maison', X + 52, 10, Z * 0.7, -1.3, 1.1); loin('maison', X * 0.3, 9, Z + 75, 2.8, 1.2);
      for (let z = 14; z < H; z++) for (let x = 1; x < W - 1; x++) if (at(x, z) === '~') { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + a, z + b) !== '~') pose('margelle', cen(x) + a * (C / 2 + 0.05), 0, cen(z) + b * (C / 2 + 0.05), a ? PI / 2 : 0); }
      for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (at(x, z) === '~' && (x + z * 2) % 4 === 0) P.lampes.push({ x: cen(x), y: 0.25, z: cen(z), c: 0x38c8f0, i: 1.7, r: 9, mou: 1.2 });
      if (L.M.id === 'villa') { for (let i = 0; i < 7; i++) { pose('transat', (15 + i * 2.1) * C, 0, 22.45 * C, PI, 1); if (i % 2 === 0) pose('parasol', (15.55 + i * 2.1) * C, 0, 22.5 * C, 0, 1); } for (const [x, z] of [[14, 16.6], [30, 16.6], [14, 22.4], [30, 22.4]]) { pose('brasero', x * C, 0, z * C); P.lampes.push({ x: x * C, y: 1.35, z: z * C, c: 0xff8a30, i: 5, r: 9, a: 0.4, b2: 0.4, mou: 0.2 }); (L.feux = L.feux || []).push([x * C, 1.0, z * C]); } }
    } else if (st.loin === 'mer') {
      loin('yacht', X * 0.42, -0.6, Z + 9, 1.4, 1.1); loin('phare', X * 1.5, -2, Z + 70, 0, 1.5); loin('cargo', -60, -1.4, Z + 130, 1.2, 1);
      for (let x = 0; x < W; x += 0.9) { if (R() < 0.7) loin('pin', x * C, 3.4, R() * 4 - 1, R() * 6, 0.8 + R() * 0.5); } for (let z = 0; z < H - 3; z += 0.9) { if (R() < 0.6) loin(R() < 0.6 ? 'pin' : 'palmier', -1 - R() * 3, 3.2, z * C, R() * 6, 0.8 + R() * 0.6); if (R() < 0.6) loin(R() < 0.6 ? 'pin' : 'palmier', X + 1 + R() * 3, 3.2, z * C, R() * 6, 0.8 + R() * 0.6); }
      for (let z = 13; z < H - 2; z++) for (let x = 1; x < W - 1; x++) if (libre(x, z) && !plaf(x, z)) { const j = L.solC[z * W + x] === 'h'; if (R() < (j ? 0.34 : 0.05)) pose('buisson', cen(x) + (R() - 0.5) * 2, 0, cen(z) + (R() - 0.5) * 2, R() * 6, 0.5 + R() * 0.8); if (R() < 0.05) pose(R() < 0.5 ? 'rocher0' : 'rocher1', cen(x) + (R() - 0.5) * 1.6, -0.1, cen(z) + (R() - 0.5) * 1.6, R() * 6, 0.25 + R() * 0.3); if (estMur(x + 1, z) || estMur(x - 1, z) || estMur(x, z + 1) || estMur(x, z - 1)) if (R() < 0.5) pose('buisson', cen(x) + (R() - 0.5), 0, cen(z) + (R() - 0.5), R() * 6, 0.8 + R() * 0.8); }
      if (L.M.id === 'island') pose('tresor', 40.3 * C, 0, 5.3 * C, -0.6, 1);
    } else if (st.loin === 'ville') {
      for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) if (libre(x, z) && !plaf(x, z)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (estMur(x + a, z + b) && at(x + a, z + b) !== 'W') pose('bordure', cen(x) + a * 0.35, 0, cen(z) + b * 0.35, a ? PI / 2 : 0);
    }
  };

  /* ---------------------------------------------------------------- faces de murs */
  LX.faces = function (L) {
    const { W, H, ch } = L, F = [], mur = (x, z) => { const c = ch(x, z); return L.murV(c) && c !== 'W'; };
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = ch(x, z); if (!L.murV(c) || c === 'W') continue; const e = L.entDe(x, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = z + dz; if (a < 0 || b < 0 || a >= W || b >= H) continue; const n = ch(a, b); if (L.murV(n) && n !== 'W' && !(L.entDe(a, b) && L.entDe(a, b).t === 'fake')) continue; F.push({ x, z, dx, dz, e: e && e.t === 'fake' ? e : null }); }
    }
    void mur; return F;
  };

  /* ---------------------------------------------------------------- données pour le calcul de lumière */
  LX.donnees = function (L) {
    const { W, H, ch, P } = L, st = P.st, A = DJ.A, mur = new Uint8Array(W * H), aSol = new Float32Array(W * H * 3), F = (L.faces = L.faces || LX.faces(L));
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const i = z * W + x, c = ch(x, z), d = L.defOf(c); mur[i] = L.murV(c) ? (c === 'W' ? 2 : L.mer(x, z) ? 0 : 1) : d && d.t === 'door' && !((d.kind || L.th.door) === 'gate') ? 1 : 0; const s = c === '~' ? null : st.sol[L.solC[i]]; aSol.set(s ? A.albedo(s[0]) : [0.02, 0.04, 0.05], i * 3); }
    const aMur = new Float32Array(F.length * 3), fs = new Int16Array(F.length * 4);
    F.forEach((f, i) => { fs.set([f.x, f.z, f.dx, f.dz], i * 4); const p = LX.profil(L, f), b = p === 'conteneur' ? [0.2, 0.12, 0.1] : A.albedo(p === 'haie' ? 'haie' : p === 'roche' ? 'roche' : PROFILS[p].reduce((m, q) => (Math.abs((q.p[q.p.length - 1][0] <= 0 ? L.wallH : 0) + q.p[q.p.length - 1][0] - q.p[0][0]) > 1.4 ? q.s : m), PROFILS[p][0].s)); aMur.set(b, i * 3); });
    const pl = st.plaf['.'] ? A.albedo(st.plaf['.']) : [0.3, 0.3, 0.3], lampes = P.lampes.map((l) => { const c = new T.Color(l.c), m = Math.max(c.r, c.g, c.b), g = 0.3 * c.r + 0.5 * c.g + 0.2 * c.b; return { x: l.x, y: l.y, z: l.z, cr: (c.r * 0.6 + g * 0.4) / m, cg: (c.g * 0.6 + g * 0.4) / m, cb: (c.b * 0.6 + g * 0.4) / m, i: l.i * 1.35, r: l.r, a: l.a || 0, b2: l.b2 || 0, bas: l.bas || 0, halo: l.halo || 0, mou: l.mou || 0.3 }; });
    const m = L.th.moon, md = m ? new T.Vector3(...m.dir).normalize() : null, mc = m ? new T.Color(m.c) : null;
    return { W, H, C, h: L.wallH, mur, plaf: L.ceil, occ: L.occ, faces: fs, lampes, aSol, aPlaf: pl, aMur, ciel: st.ciel.map((v) => v * 4), lune: m ? { d: md.toArray(), c: [mc.r * st.lune * 1.8, mc.g * st.lune * 1.8, mc.b * st.lune * 1.8] } : null, fond: [st.fond * 4, st.fond * 4, st.fond * 4.6] };
  };
  LX.profil = function (L, f) {
    const st = L.P.st, c = L.ch(f.x, f.z), k = c === '=' ? '=' : '#', int = L.ceil[(f.z + f.dz) * L.W + f.x + f.dx], p = st.mur[k];
    if (!p) return 'conteneur'; if (int && st.murB && L.solC[(f.z + f.dz) * L.W + f.x + f.dx] !== ',') return st.murB; return p[int ? 0 : 1];
  };

  /* ---------------------------------------------------------------- géométrie des murs */
  const br = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const bruit = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t; return m(m(m(br(i, j, k), br(i + 1, j, k), u), m(br(i, j + 1, k), br(i + 1, j + 1, k), u), v), m(m(br(i, j, k + 1), br(i + 1, j, k + 1), u), m(br(i, j + 1, k + 1), br(i + 1, j + 1, k + 1), u), v), w); };
  LX.murs = function (L, lm) {
    const { W, H, ch } = L, h = L.wallH, A = DJ.A, G = {}, EN = new Map();
    const bac = (R, s) => R[s] || (R[s] = { p: [], n: [], u: [], l: [], c: [], i: [] });
    const mur = (x, z) => { const c = ch(x, z); return L.murV(c) && c !== 'W'; };
    L.faces.forEach((f, fi) => {
      if (L.mer(f.x, f.z)) return;
      const nm = LX.profil(L, f); if (nm === 'conteneur') return;
      const { x, z, dx, dz } = f, tx = dx ? 0 : 1, tz = dx ? 1 : 0; // tangente : +z pour les faces x, +x pour les faces z
      const px = (x + 0.5) * C + (dx * C) / 2, pz = (z + 0.5) * C + (dz * C) / 2, ax = dx ? px : x * C, az = dx ? z * C : pz;
      const coin = (s) => { const a = x + tx * s, b = z + tz * s; if (mur(a + dx, b + dz)) return -1; if (mur(a, b)) return 0; return 1; }; // -1 angle rentrant, +1 angle saillant
      const c0 = coin(-1), c1 = coin(1), ox = (fi % lm.col) * lm.wx, oy = lm.SH + Math.floor(fi / lm.col) * lm.wy;
      const R = f.e ? EN.get(f.e) || (EN.set(f.e, {}), EN.get(f.e)) : G;
      const flip = dx ? dx < 0 : dz > 0; // sens des triangles
      const som = (b, t, y, o, n, te, k) => { // t : 0→1 le long de la face
        const e = t * C + (t < 0.5 ? -c0 * o * (1 - 2 * t) : c1 * o * (2 * t - 1)); const X = ax + tx * e + dx * o, Zz = az + tz * e + dz * o;
        b.p.push(X, y, Zz); b.n.push(n[0], n[1], n[2]); b.u.push((dx ? Zz * -dx : X * dz) / k, y / k); const v = Math.max(0, Math.min(1, y / h)); b.l.push((ox + 0.5 + Math.max(0, Math.min(1, e / C)) * (lm.wx - 1)) / lm.AW, (oy + 0.5 + v * (lm.wy - 1)) / lm.AH); b.c.push(te.r, te.g, te.b);
      };
      const quad = (b, i0, i1, i2, i3) => { if (flip) b.i.push(i0, i1, i2, i0, i2, i3); else b.i.push(i0, i2, i1, i0, i3, i2); };
      if (nm === 'haie' || nm === 'roche') {
        const ha = nm === 'haie', hh = ha ? L.P.st.haieH || h : h, b = bac(R, nm), NX = ha ? 5 : 6, NY = ha ? 6 : 7, k = A.taille(nm), te = new T.Color(1, 1, 1), n0 = b.p.length / 3;
        const O = (t, y) => { const X = ax + tx * t * C, Zz = az + tz * t * C; return ha ? 0.02 + 0.13 * bruit(X * 1.6, y * 1.6, Zz * 1.6) - Math.max(0, y - hh + 0.3) * 0.35 : 0.04 + 0.62 * Math.pow(bruit(X * 0.55 + 3, y * 0.7, Zz * 0.55), 1.4) + 0.16 * bruit(X * 1.9, y * 1.9, Zz * 1.9) - 0.1 * (y / h); };
        for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const t = i / NX, y = (j / NY) * hh, o = O(t, y), e = 0.12, gt = (O(Math.min(1, t + e / C), y) - O(Math.max(0, t - e / C), y)) / (2 * e), gy = (O(t, y + e) - O(t, Math.max(0, y - e))) / (2 * e); const n = [dx - tx * gt, -gy, dz - tz * gt], l = Math.hypot(...n); som(b, t, y, o, n.map((q) => q / l), te, k); }
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = n0 + j * (NX + 1) + i; quad(b, a, a + 1, a + NX + 2, a + NX + 1); }
        return;
      }
      for (const seg of PROFILS[nm]) {
        const b = bac(R, seg.s), k = seg.s === 'lum' ? 1 : A.taille(seg.s), te = new T.Color(seg.t);
        if (seg.s === 'lum') te.multiplyScalar(1.7);
        for (let q = 0; q < seg.p.length - 1; q++) {
          let [y0, o0] = seg.p[q], [y1, o1] = seg.p[q + 1]; if (y0 < 0) y0 += h; if (y1 <= 0) y1 += h; if (y1 - y0 < 1e-4 && Math.abs(o1 - o0) < 1e-4) continue;
          const l = Math.hypot(y1 - y0, o1 - o0) || 1, nn = [(dx * (y1 - y0)) / l, -(o1 - o0) / l, (dz * (y1 - y0)) / l], a = b.p.length / 3;
          som(b, 0, y0, o0, nn, te, k); som(b, 1, y0, o0, nn, te, k); som(b, 1, y1, o1, nn, te, k); som(b, 0, y1, o1, nn, te, k); quad(b, a, a + 1, a + 2, a + 3);
        }
      }
    });
    return { G, EN };
  };
  const geom = (b) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); if (b.u.length) g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); if (b.l && b.l.length) g.setAttribute('uv1', new T.Float32BufferAttribute(b.l, 2)); if (b.c && b.c.length) g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeBoundingSphere(); return g; };
  LX.geom = geom;

  // étages au-dessus des murs extérieurs : façades éclairées, toits, corniches
  LX.etages = function (L) {
    const st = L.P.st, h = L.wallH, A = DJ.A, W = L.W, H = L.H, R = rng(99), g = new T.Group(); if (!st.facade && !st.toit) return g;
    const mu = { p: [], n: [], u: [], c: [], i: [] }, fe = { p: [], n: [], u: [], c: [], i: [] }, to = { p: [], n: [], u: [], c: [], i: [] }, cas = A.inf.planche.fenetre_nuit, slot = st.facade ? 'bossage' : 'ocre', k = A.taille(slot);
    const q = (b, P0, n, uv, c) => { const a = b.p.length / 3; for (let i = 0; i < 4; i++) { b.p.push(...P0[i]); b.n.push(...n); b.u.push(...uv[i]); b.c.push(...c); } b.i.push(a, a + 1, a + 2, a, a + 2, a + 3); };
    const dedans = (x, z, dx, dz) => { for (let i = 1; i < 5; i++) { const a = x - dx * i, b = z - dz * i; if (a >= 0 && b >= 0 && a < W && b < H && L.ceil[b * W + a]) return true; } return false; };
    // les portes et passages percés dans une façade ont aussi un étage au-dessus d'eux
    const VU = new Set(L.faces.map((f) => [f.x, f.z, f.dx, f.dz].join())), sup = [], libre = (x, z) => x >= 0 && z >= 0 && x < W && z < H && !L.ceil[z * W + x] && !(L.murV(L.ch(x, z)) && L.ch(x, z) !== 'W');
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (VU.has([x, z, dx, dz].join()) || !libre(x + dx, z + dz)) continue;
      let bord = 0; for (const s of [1, -1]) for (let k = 1; k < 5; k++) { const a = x + dz * k * s, b = z + dx * k * s; if (VU.has([a, b, dx, dz].join())) { bord++; break; } if (!libre(a + dx, b + dz)) break; }
      if (bord === 2) sup.push({ x, z, dx, dz });
    }
    for (const f of L.faces.concat(sup)) {
      const { x, z, dx, dz } = f; if (L.ceil[(z + dz) * W + x + dx] || L.ch(x, z) === '=' || L.mer(x, z)) continue;
      const bat = dedans(x, z, dx, dz); if (st.toit && !bat) continue;
      const hs = ((x * 7 + z * 13) >> 3) % 3, N = st.toit ? 1 : bat ? 3 : 3 + hs, eh = 3.3, y1 = h + N * eh, tx = dz ? dz : 0, tz = dx ? -dx : 0; // tangente orientée pour que (t, y, n) soit direct
      const cx = (x + 0.5) * C + (dx * C) / 2, cz = (z + 0.5) * C + (dz * C) / 2, a = [cx - (tx * C) / 2, cz - (tz * C) / 2], b = [cx + (tx * C) / 2, cz + (tz * C) / 2], sh = 0.05;
      const te = st.toit ? [0.05, 0.05, 0.055] : bat ? [0.055, 0.055, 0.06] : [0.04, 0.042, 0.05];
      q(mu, [[a[0], h, a[1]], [b[0], h, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [dx, 0, dz], [[0, h / k], [C / k, h / k], [C / k, y1 / k], [0, y1 / k]], te);
      for (let e = 0; e < N; e++) {
        const al = R() < (st.toit ? 0.6 : 0.3), y = h + e * eh + 0.55, ww = 1.15, hh = 2.1, i = al ? 0.55 + R() * 0.9 : 0.035, ch = al ? (R() < 0.75 ? [i * 1.25, i, i * 0.7] : [i * 0.8, i, i * 1.2]) : [i * 0.9, i, i * 1.3];
        const u0 = cas[0], v0 = cas[1], u1 = cas[0] + cas[2], v1 = cas[1] + cas[3], o = 0.03, m = [cx + dx * o, cz + dz * o];
        q(fe, [[m[0] - (tx * ww) / 2, y, m[1] - (tz * ww) / 2], [m[0] + (tx * ww) / 2, y, m[1] + (tz * ww) / 2], [m[0] + (tx * ww) / 2, y + hh, m[1] + (tz * ww) / 2], [m[0] - (tx * ww) / 2, y + hh, m[1] - (tz * ww) / 2]], [dx, 0, dz], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], ch);
        // appui et corniche d'étage
        const cor = (yy, d, e2) => { const pa = [a[0] + dx * d, a[1] + dz * d], pb = [b[0] + dx * d, b[1] + dz * d], c = te.map((v) => v * 1.7); q(mu, [[pa[0], yy, pa[1]], [pb[0], yy, pb[1]], [pb[0], yy + e2, pb[1]], [pa[0], yy + e2, pa[1]]], [dx, 0, dz], [[0, 0], [C / k, 0], [C / k, e2 / k], [0, e2 / k]], c); q(mu, [[a[0], yy, a[1]], [b[0], yy, b[1]], [pb[0], yy, pb[1]], [pa[0], yy, pa[1]]], [0, -1, 0], [[0, 0], [C / k, 0], [C / k, 0.1], [0, 0.1]], c.map((v) => v * 0.5)); };
        cor(h + (e + 1) * eh - 0.2, e === N - 1 ? 0.35 : 0.14, 0.2);
      }
      if (st.toit) { const o = 0.6, p = 2.6, y = y1; q(to, [[a[0] + dx * o, y - 0.15, a[1] + dz * o], [b[0] + dx * o, y - 0.15, b[1] + dz * o], [b[0] - dx * p, y + 1.3, b[1] - dz * p], [a[0] - dx * p, y + 1.3, a[1] - dz * p]], [dx * 0.4, 0.9, dz * 0.4], [[0, 0], [C / 2, 0], [C / 2, 1.8], [0, 1.8]], [0.16, 0.17, 0.2]); }
      void sh;
    }
    const mk = (b, map, em) => { if (!b.p.length) return; const m = new T.Mesh(geom(b), new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })); m.material.color.setScalar(em); g.add(m); };
    const tx = L.matC; mk(mu, tx(slot), 1.5); mk(fe, A.pl, 1.5); if (st.toit) mk(to, tx('tuile'), 1.2); return g;
  };
  void PI;
})();
