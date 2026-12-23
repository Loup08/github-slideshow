/* DOUBLE JEU — lumière : lancer de rayons sur la grille du niveau (lampes surfaciques, ombres douces, deux rebonds, occlusion).
   Fonctionne dans la page, dans un Worker et dans node. Entrée : grille + lampes ; sortie : une planche de lumière (sol, plafond, murs) et des sondes. */
(function (root) {
  'use strict';
  const PI = Math.PI;

  /* D : { W, H, C, h (hauteur des murs), mur: Uint8 (0 vide, 1 mur, 2 vitre, 3 ouverture ajourée), plaf: Uint8, occ: Float32[7*W*H] (x0,x1,z0,z1,y1,actif), boites
          faces: Int16 [x,z,dx,dz,…], lampes: [{x,y,z,r,g,b,a,b2,…}], aSol: Float32[3*WH], aPlaf:[3], aMur: Float32[3*nFaces], ciel:[r,g,b], lune:{d:[3],c:[3]}|null, fond:[r,g,b] }
     Q : { px (texels par case au sol), wx, wy (texels par face de mur), ray (rayons du calcul final), dir (échantillons d'ombre) } */
  function calcule(D, Q, avance) {
    const { W, H, C, h } = D, WH = W * H;
    const mur = D.mur, plaf = D.plaf, occ = D.occ;
    const nF = D.faces.length / 4;
    // face de mur touchée → indice
    const fIdx = new Int32Array(WH * 4).fill(-1);
    const dirI = (dx, dz) => (dx > 0 ? 0 : dx < 0 ? 1 : dz > 0 ? 2 : 3);
    for (let i = 0; i < nF; i++) fIdx[(D.faces[i * 4 + 1] * W + D.faces[i * 4]) * 4 + dirI(D.faces[i * 4 + 2], D.faces[i * 4 + 3])] = i;

    /* ---------------- rayon : renvoie la distance ; type dans hT (0 ciel, 1 sol, 2 plafond, 3 mur, 4 objet), indice dans hI, coordonnées hU hV */
    let hT = 0, hI = 0, hU = 0, hV = 0;
    function rayon(ox, oy, oz, dx, dy, dz, tmax, saute) {
      let cx = Math.floor(ox / C), cz = Math.floor(oz / C);
      const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
      const ax = Math.abs(dx) < 1e-7 ? 1e7 : 1 / Math.abs(dx), az = Math.abs(dz) < 1e-7 ? 1e7 : 1 / Math.abs(dz);
      let tx = (dx > 0 ? (cx + 1) * C - ox : ox - cx * C) * ax, tz = (dz > 0 ? (cz + 1) * C - oz : oz - cz * C) * az;
      const tdx = C * ax, tdz = C * az;
      const tSol = dy < -1e-7 ? -oy / dy : 1e9, tPl = dy > 1e-7 ? (h - oy) / dy : 1e9;
      let t0 = 0;
      for (let n = 0; n < 160; n++) {
        if (cx < 0 || cz < 0 || cx >= W || cz >= H) { hT = 0; return tmax; }
        const i = cz * W + cx, t1 = tx < tz ? tx : tz;
        if (occ[i * 6 + 5] > 0 && i !== saute) {
          // boîte de l'objet
          const k = i * 6;
          let a = t0, b = t1, hit = true;
          let ta = (occ[k] - ox) / (dx || 1e-9), tb = (occ[k + 1] - ox) / (dx || 1e-9);
          if (ta > tb) { const q = ta; ta = tb; tb = q; }
          if (ta > a) a = ta; if (tb < b) b = tb;
          ta = (occ[k + 2] - oz) / (dz || 1e-9); tb = (occ[k + 3] - oz) / (dz || 1e-9);
          if (ta > tb) { const q = ta; ta = tb; tb = q; }
          if (ta > a) a = ta; if (tb < b) b = tb;
          if (a >= b) hit = false;
          else {
            const y1 = occ[k + 4];
            const ya = oy + dy * a;
            if (ya >= y1) { if (dy < -1e-7) { const t = (y1 - oy) / dy; if (t < b) a = t; else hit = false; } else hit = false; }
          }
          if (hit && a < tmax) { if (a < 0.002) a = 0.002; hT = 4; hI = i; return a; }
        }
        if (tSol <= t1) { if (tSol > tmax) { hT = 0; return tmax; } hT = 1; hI = i; hU = (ox + dx * tSol) / C; hV = (oz + dz * tSol) / C; return tSol; }
        if (tPl <= t1) {
          if (tPl > tmax) { hT = 0; return tmax; }
          if (plaf[i]) { hT = 2; hI = i; hU = (ox + dx * tPl) / C; hV = (oz + dz * tPl) / C; return tPl; }
          hT = 0; return tmax; // au-dessus des murs : le ciel
        }
        if (t1 >= tmax) { hT = 0; return tmax; }
        t0 = t1;
        let ax_;
        if (tx < tz) { cx += sx; tx += tdx; ax_ = 0; } else { cz += sz; tz += tdz; ax_ = 1; }
        if (cx >= 0 && cz >= 0 && cx < W && cz < H) {
          const j = cz * W + cx;
          if (mur[j] === 1 && j !== saute) {
            hT = 3; hI = fIdx[j * 4 + (ax_ === 0 ? (sx > 0 ? 1 : 0) : sz > 0 ? 3 : 2)];
            hU = ax_ === 0 ? (oz + dz * t1) / C - cz : (ox + dx * t1) / C - cx; hV = (oy + dy * t1) / h; return t1;
          }
        }
      }
      hT = 0; return tmax;
    }

    /* ---------------- suites d'échantillons (motif 4×4 entrelacé) */
    const halt = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    const NS = Math.max(Q.ray, 64);
    const pats = [];
    for (let p = 0; p < 16; p++) {
      const a = new Float32Array(NS * 3);
      for (let i = 0; i < NS; i++) {
        const u = (halt(i + 1, 2) + p * 0.381966) % 1, v = (halt(i + 1, 3) + p * 0.7548777) % 1;
        const r = Math.sqrt(u), f = 2 * PI * v; a[i * 3] = r * Math.cos(f); a[i * 3 + 1] = r * Math.sin(f); a[i * 3 + 2] = Math.sqrt(Math.max(0, 1 - u));
      }
      pats.push(a);
    }
    /* ---------------- lampes : index par case */
    const L = D.lampes, near = Array.from({ length: WH }, () => []);
    L.forEach((l, k) => {
      const r = l.r;
      for (let j = Math.max(0, Math.floor((l.z - r) / C)); j <= Math.min(H - 1, Math.floor((l.z + r) / C)); j++) for (let i = Math.max(0, Math.floor((l.x - r) / C)); i <= Math.min(W - 1, Math.floor((l.x + r) / C)); i++) near[j * W + i].push(k);
    });
    const lune = D.lune, o = [0, 0, 0];
    // éclairement direct /π au point p de normale n (n nulle : lumière totale + direction dans g)
    function direct(px, py, pz, nx, ny, nz, S, pat, saute, g) {
      let R = 0, G = 0, B = 0;
      const cx = Math.floor(px / C), cz = Math.floor(pz / C);
      if (cx < 0 || cz < 0 || cx >= W || cz >= H) { o[0] = o[1] = o[2] = 0; return; }
      const ls = near[cz * W + cx], P = pats[pat];
      for (let k = 0; k < ls.length; k++) {
        const l = L[ls[k]];
        let s = 0, gx = 0, gy = 0, gz = 0;
        const n = l.a > 0 ? S : 1;
        for (let q = 0; q < n; q++) {
          let vx = l.x - px, vy = l.y - py, vz = l.z - pz;
          if (l.a > 0) { const u = (q + 0.5 + P[q * 3] * 0.3) / n - 0.5, w = ((q * 0.618034 + pat * 0.31) % 1) - 0.5; vx += u * l.a; vz += w * l.b2; }
          const d2 = vx * vx + vy * vy + vz * vz;
          if (d2 > l.r * l.r) continue;
          const d = Math.sqrt(d2) || 0.01, id = 1 / d;
          let c = 1;
          if (g === undefined) { c = (nx * vx + ny * vy + nz * vz) * id; if (c <= 0.001) continue; }
          let e = l.bas ? Math.max(0, vy * id) * 0.88 + (l.halo || 0) : 1; // panneau tourné vers le bas
          const f = 1 - d2 / (l.r * l.r);
          e *= (c * l.i * f * f) / (d2 + l.mou);
          if (e < 0.0008) continue;
          const D_ = d - 0.12;
          if (D_ > 0.05 && rayon(px, py, pz, vx * id, vy * id, vz * id, D_, saute) < D_) continue;
          s += e;
          if (g) { gx += vx * id * e; gy += vy * id * e; gz += vz * id * e; }
        }
        if (s > 0) {
          s /= n; R += l.cr * s; G += l.cg * s; B += l.cb * s;
          if (g) { g[0] += (l.cr * gx) / n; g[1] += (l.cg * gx) / n; g[2] += (l.cb * gx) / n; g[3] += (l.cr * gy) / n; g[4] += (l.cg * gy) / n; g[5] += (l.cb * gy) / n; g[6] += (l.cr * gz) / n; g[7] += (l.cg * gz) / n; g[8] += (l.cb * gz) / n; }
        }
      }
      if (lune && !plaf[cz * W + cx]) {
        const c = g ? 1 : nx * lune.d[0] + ny * lune.d[1] + nz * lune.d[2];
        if (c > 0) {
          const q = P[3] * 0.03, w = P[4] * 0.03; const t = rayon(px, py, pz, lune.d[0] + q, lune.d[1], lune.d[2] + w, 400, saute);
          if (t >= 400) { R += lune.c[0] * c; G += lune.c[1] * c; B += lune.c[2] * c; if (g) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) g[a * 3 + b] += lune.c[b] * lune.d[a]; }
        }
      }
      o[0] = R; o[1] = G; o[2] = B;
    }

    /* ---------------- rebonds : éléments grossiers (2×2 par case, 2×2 par face) */
    const K = 2, nS = WH * K * K, nP = nS, nM = nF * K * K, N = nS + nP + nM;
    const Bo = new Float32Array(N * 3), Di = new Float32Array(N * 3), pos = new Float32Array(N * 6), ok = new Uint8Array(N), alb = new Float32Array(N * 3), objB = new Float32Array(WH * 3);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) {
      const i = z * W + x, s = ((z * K + b) * W * K + x * K + a);
      if (mur[i] === 1) continue;
      pos.set([(x + (a + 0.5) / K) * C, 0.01, (z + (b + 0.5) / K) * C, 0, 1, 0], s * 6); ok[s] = 1; alb.set([D.aSol[i * 3], D.aSol[i * 3 + 1], D.aSol[i * 3 + 2]], s * 3);
      if (plaf[i]) { const q = nS + s; pos.set([(x + (a + 0.5) / K) * C, h - 0.01, (z + (b + 0.5) / K) * C, 0, -1, 0], q * 6); ok[q] = 1; alb.set(D.aPlaf, q * 3); }
    }
    for (let f = 0; f < nF; f++) for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) {
      const x = D.faces[f * 4], z = D.faces[f * 4 + 1], dx = D.faces[f * 4 + 2], dz = D.faces[f * 4 + 3], s = nS + nP + f * 4 + b * K + a, u = (a + 0.5) / K, y = ((b + 0.5) / K) * h;
      const px = dx ? (dx > 0 ? (x + 1) * C + 0.01 : x * C - 0.01) : (x + u) * C, pz = dz ? (dz > 0 ? (z + 1) * C + 0.01 : z * C - 0.01) : (z + u) * C;
      pos.set([px, y, pz, dx, 0, dz], s * 6); ok[s] = 1; alb.set([D.aMur[f * 3], D.aMur[f * 3 + 1], D.aMur[f * 3 + 2]], s * 3);
    }
    const ciel = D.ciel, fond = D.fond;
    // lumière sortant du point touché par le dernier rayon
    function sortant(dy) {
      if (hT === 0) { const k = 0.45 + 0.55 * Math.max(0, dy); o[0] = ciel[0] * k; o[1] = ciel[1] * k; o[2] = ciel[2] * k; return; }
      if (hT === 4) { o[0] = objB[hI * 3]; o[1] = objB[hI * 3 + 1]; o[2] = objB[hI * 3 + 2]; return; }
      let s;
      if (hT === 3) { if (hI < 0) { o[0] = o[1] = o[2] = 0; return; } s = nS + nP + hI * 4 + (hV >= 0.5 ? 2 : 0) + (hU >= 0.5 ? 1 : 0); }
      else { const a = Math.min(W * K - 1, Math.floor(hU * K)), b = Math.min(H * K - 1, Math.floor(hV * K)); s = (hT === 2 ? nS : 0) + b * W * K + a; }
      o[0] = Bo[s * 3]; o[1] = Bo[s * 3 + 1]; o[2] = Bo[s * 3 + 2];
    }
    function indirect(px, py, pz, nx, ny, nz, S, pat, saute) {
      const P = pats[pat]; let R = 0, G = 0, B = 0;
      // base orthonormée
      let ux, uy, uz; if (Math.abs(ny) > 0.9) { ux = 1; uy = 0; uz = 0; } else { ux = nz; uy = 0; uz = -nx; }
      const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
      for (let i = 0; i < S; i++) {
        const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2] + 0.02, dy = uy * a + vy * b + ny * c;
        rayon(px, py, pz, ux * a + vx * b + nx * c, dy, uz * a + vz * b + nz * c, 400, saute); sortant(dy); R += o[0]; G += o[1]; B += o[2];
      }
      o[0] = R / S; o[1] = G / S; o[2] = B / S;
    }
    const majObj = (E) => { // les objets renvoient une part de la lumière de leur case
      for (let i = 0; i < WH; i++) { const x = i % W, z = (i / W) | 0; let r = 0, g = 0, b = 0, n = 0; for (let q = -1; q < 2 * K - 1; q++) for (let p = -1; p < 2 * K - 1; p++) { const a = x * K + p, c = z * K + q; if (a < 0 || c < 0 || a >= W * K || c >= H * K) continue; const s = c * W * K + a; if (!ok[s]) continue; r += E[s * 3]; g += E[s * 3 + 1]; b += E[s * 3 + 2]; n++; } if (n) { objB[i * 3] = (r / n) * 0.16; objB[i * 3 + 1] = (g / n) * 0.16; objB[i * 3 + 2] = (b / n) * 0.16; } }
    };
    const E = new Float32Array(N * 3), rb = Math.max(24, Math.min(96, Q.ray));
    for (let s = 0; s < N; s++) if (ok[s]) { const p = s * 6; direct(pos[p], pos[p + 1], pos[p + 2], pos[p + 3], pos[p + 4], pos[p + 5], 3, s & 15, -1); Di[s * 3] = o[0]; Di[s * 3 + 1] = o[1]; Di[s * 3 + 2] = o[2]; }
    E.set(Di);
    for (let t = 0; t < (Q.rebonds || 3); t++) {
      for (let s = 0; s < N * 3; s++) Bo[s] = E[s] * alb[s];
      majObj(E); avance && avance(0.1 + t * 0.08);
      if (t === (Q.rebonds || 3) - 1) break;
      for (let s = 0; s < N; s++) if (ok[s]) { const p = s * 6; indirect(pos[p], pos[p + 1], pos[p + 2], pos[p + 3], pos[p + 4], pos[p + 5], rb, s & 15, -1); for (let c = 0; c < 3; c++) E[s * 3 + c] = Di[s * 3 + c] + o[c]; }
    }

    /* ---------------- calcul final */
    const px = Q.px, SW = W * px, SH = H * px, wx = Q.wx, wy = Q.wy, AW = SW * 2, col = Math.floor(AW / wx), AH = SH + Math.max(1, Math.ceil(nF / col)) * wy;
    const T = new Float32Array(AW * AH * 3), M = new Uint8Array(AW * AH);
    const eps = 0.012;
    const pose = (i, x, y, z, nx, ny, nz, pat, saute) => {
      direct(x, y, z, nx, ny, nz, Q.dir, pat, saute); const r = o[0], g = o[1], b = o[2];
      indirect(x, y, z, nx, ny, nz, Q.ray, pat, saute);
      T[i * 3] = r + o[0] + fond[0]; T[i * 3 + 1] = g + o[1] + fond[1]; T[i * 3 + 2] = b + o[2] + fond[2]; M[i] = 1;
    };
    for (let j = 0; j < SH; j++) {
      for (let i = 0; i < SW; i++) {
        const c = Math.floor(j / px) * W + Math.floor(i / px); if (mur[c] === 1) continue;
        const x = ((i + 0.5) / px) * C, z = ((j + 0.5) / px) * C, pat = (j & 3) * 4 + (i & 3);
        // sous un objet : on calcule quand même (bord des ombres), l'objet étant ignoré
        const k = c * 6, dedans = occ[k + 5] > 0 && x > occ[k] && x < occ[k + 1] && z > occ[k + 2] && z < occ[k + 3];
        if (dedans) { M[j * AW + i] = 2; } else pose(j * AW + i, x, eps, z, 0, 1, 0, pat, -1);
        if (plaf[c]) pose(j * AW + SW + i, x, h - eps, z, 0, -1, 0, pat, -1);
      }
      if (avance && (j & 15) === 0) avance(0.3 + (0.5 * j) / SH);
    }
    for (let f = 0; f < nF; f++) {
      const x = D.faces[f * 4], z = D.faces[f * 4 + 1], dx = D.faces[f * 4 + 2], dz = D.faces[f * 4 + 3], ox = (f % col) * wx, oy = SH + Math.floor(f / col) * wy;
      for (let b = 0; b < wy; b++) for (let a = 0; a < wx; a++) {
        const u = a / (wx - 1) * 0.98 + 0.01, y = Math.max(0.03, Math.min(h - 0.03, (b / (wy - 1)) * h));
        const X = dx ? (dx > 0 ? (x + 1) * C + eps : x * C - eps) : (x + u) * C, Z = dz ? (dz > 0 ? (z + 1) * C + eps : z * C - eps) : (z + u) * C;
        pose((oy + b) * AW + ox + a, X, y, Z, dx, 0, dz, (b & 3) * 4 + (a & 3), -1);
      }
      if (avance && (f & 63) === 0) avance(0.8 + (0.1 * f) / nF);
    }
    /* débruitage : moyenne 4×4 (motif entrelacé) sans traverser les bords */
    const F = new Float32Array(T.length);
    const bloc = (x0, y0, w, h_, r) => {
      for (let j = 0; j < h_; j++) for (let i = 0; i < w; i++) {
        const k = (y0 + j) * AW + x0 + i; if (M[k] !== 1) continue;
        let R = 0, G = 0, B = 0, n = 0; const l0 = T[k * 3] + T[k * 3 + 1] + T[k * 3 + 2];
        for (let b = -r; b <= r + 1; b++) for (let a = -r; a <= r + 1; a++) {
          const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= w || q >= h_) continue;
          const m = (y0 + q) * AW + x0 + p; if (M[m] !== 1) continue;
          const l = T[m * 3] + T[m * 3 + 1] + T[m * 3 + 2], e = 1 / (0.04 + Math.abs(l - l0) / (l0 + l + 0.05)); R += T[m * 3] * e; G += T[m * 3 + 1] * e; B += T[m * 3 + 2] * e; n += e;
        }
        F[k * 3] = R / n; F[k * 3 + 1] = G / n; F[k * 3 + 2] = B / n;
      }
    };
    bloc(0, 0, SW, SH, 1); bloc(SW, 0, SW, SH, 1);
    for (let f = 0; f < nF; f++) bloc((f % col) * wx, SH + Math.floor(f / col) * wy, wx, wy, 1);
    // raccord entre deux panneaux voisins du même mur
    for (let f = 0; f < nF; f++) {
      const x = D.faces[f * 4], z = D.faces[f * 4 + 1], dx = D.faces[f * 4 + 2], dz = D.faces[f * 4 + 3], X = x + (dx ? 0 : 1), Z = z + (dx ? 1 : 0); if (X >= W || Z >= H) continue; const g = fIdx[(Z * W + X) * 4 + dirI(dx, dz)]; if (g < 0) continue;
      const lu = (q, a, b, c) => ((SH + Math.floor(q / col) * wy + b) * AW + (q % col) * wx + a) * 3 + c, n = Math.floor(wx / 2);
      for (let b = 0; b < wy; b++) for (let c = 0; c < 3; c++) { const d = (F[lu(g, 0, b, c)] - F[lu(f, wx - 1, b, c)]) / 2; for (let a = 0; a < n; a++) { const k = 1 - a / n, p = lu(f, wx - 1 - a, b, c), q = lu(g, a, b, c); F[p] = Math.max(0, F[p] + d * k); F[q] = Math.max(0, F[q] - d * k); } }
    }
    // étend les valeurs dans les murs et sous les objets (interpolation propre aux bords)
    const etend = (x0, it) => {
      for (let t = 0; t < it; t++) { const add = []; for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const k = j * AW + x0 + i; if (M[k] === 1) continue; let R = 0, G = 0, B = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= SW || q >= SH) continue; const m = q * AW + x0 + p; if (M[m] !== 1) continue; R += F[m * 3]; G += F[m * 3 + 1]; B += F[m * 3 + 2]; n++; } if (n) add.push(k, R / n, G / n, B / n, M[k]); } if (!add.length) break; for (let q = 0; q < add.length; q += 5) { const k = add[q], s = add[q + 4] === 2 ? 0.72 : 1; F[k * 3] = add[q + 1] * s; F[k * 3 + 1] = add[q + 2] * s; F[k * 3 + 2] = add[q + 3] * s; M[k] = 1; } }
    };
    etend(0, px); etend(SW, 3);
    const planche = new Uint8ClampedArray(AW * AH * 4);
    for (let i = 0; i < AW * AH; i++) { for (let c = 0; c < 3; c++) { const v = F[i * 3 + c]; planche[i * 4 + c] = 255 * Math.sqrt((v * 1.004) / (1 + v)) + ((i * 7 + c * 5) % 11) / 11 - 0.5; } planche[i * 4 + 3] = 255; }

    /* ---------------- sondes (harmoniques d'ordre 1) : deux hauteurs par case → 4 tuiles × 2 */
    const hs = [0.75, Math.min(2.1, h * 0.6)], sonde = new Float32Array(W * 4 * H * 2 * 4), vu = new Uint8Array(WH), g = new Float32Array(9), RS = Math.max(48, Q.ray);
    const sph = []; for (let i = 0; i < RS; i++) { const y = 1 - (2 * (i + 0.5)) / RS, r = Math.sqrt(1 - y * y), f = i * 2.399963; sph.push(r * Math.cos(f), y, r * Math.sin(f)); }
    for (let i = 0; i < WH; i++) {
      if (mur[i] === 1) continue; vu[i] = 1; const x = ((i % W) + 0.5) * C, z = (((i / W) | 0) + 0.5) * C;
      for (let q = 0; q < 2; q++) {
        g.fill(0); direct(x, hs[q], z, 0, 0, 0, Math.max(3, Q.dir), 0, i, g);
        const A = [o[0] * 0.25 + fond[0], o[1] * 0.25 + fond[1], o[2] * 0.25 + fond[2]], G = Array.from(g, (v) => v * 0.5);
        for (let k = 0; k < RS; k++) { const dx = sph[k * 3], dy = sph[k * 3 + 1], dz = sph[k * 3 + 2]; rayon(x, hs[q], z, dx, dy, dz, 400, i); sortant(dy); for (let c = 0; c < 3; c++) { const v = o[c] / RS; A[c] += v; G[c] += v * dx * 2; G[3 + c] += v * dy * 2; G[6 + c] += v * dz * 2; } }
        for (let t = 0; t < 4; t++) { const k = ((((i / W) | 0) + q * H) * W * 4 + (i % W) + t * W) * 4; for (let c = 0; c < 3; c++) sonde[k + c] = t === 0 ? A[c] : G[(t - 1) * 3 + c]; sonde[k + 3] = 1; }
      }
    }
    for (let t = 0; t < 3; t++) { // cases pleines : moyenne des voisines
      const n0 = vu.slice();
      for (let i = 0; i < WH; i++) { if (n0[i]) continue; const x = i % W, z = (i / W) | 0, v = []; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = x + a, q = z + b; if (p >= 0 && q >= 0 && p < W && q < H && n0[q * W + p]) v.push(q * W + p); } if (!v.length) continue; vu[i] = 1; for (let q = 0; q < 2; q++) for (let s = 0; s < 4; s++) for (let c = 0; c < 4; c++) { let m = 0; for (const j of v) m += sonde[((((j / W) | 0) + q * H) * W * 4 + (j % W) + s * W) * 4 + c]; sonde[((z + q * H) * W * 4 + x + s * W) * 4 + c] = m / v.length; } }
    }
    avance && avance(1);
    return { AW, AH, SW, SH, wx, wy, col, planche, sonde, hs };
  }

  root.LUM = { calcule };
  if (typeof module !== 'undefined') module.exports = root.LUM;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = (e) => { let d = 0; const r = calcule(e.data.D, e.data.Q, (k) => { if (k - d > 0.05) { d = k; root.postMessage({ k }); } }); root.postMessage({ r }, [r.planche.buffer, r.sonde.buffer]); };
  }
})(typeof self !== 'undefined' ? self : globalThis);
