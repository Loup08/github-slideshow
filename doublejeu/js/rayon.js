/* DOUBLE JEU — tirs exacts : un rayon s'arrête sur la vraie forme des murs et des objets (celle qu'on voit), pas sur leur case.
   Chaque maillage reçoit une hiérarchie de boîtes (une fois pour toutes, partagée entre les lieux) ; le lieu range ses objets dans une grille. */
(() => {
  'use strict';
  const DJ = (window.DJ = window.DJ || {}), T = window.THREE, C = 2.5, PASSE = new Set(['feuilles', 'verre']);
  const X = (DJ.RAYON = {}), H = { t: 0, x: 0, y: 1, z: 0 }; X.H = H;

  /* ------------------------------------------------------------ hiérarchie de boîtes */
  // p : positions (pas s), ix : indices. Feuilles de 4 triangles au plus.
  X.arbre = function (p, s, ix) {
    const n = (ix.length / 3) | 0, o = new Uint32Array(n), c = new Float32Array(n * 3), b = new Float32Array(n * 6); if (!n) return null;
    for (let i = 0; i < n; i++) { o[i] = i; const A = ix[i * 3] * s, B = ix[i * 3 + 1] * s, D = ix[i * 3 + 2] * s; for (let k = 0; k < 3; k++) { const x = p[A + k], y = p[B + k], z = p[D + k], lo = x < y ? (x < z ? x : z) : y < z ? y : z, hi = x > y ? (x > z ? x : z) : y > z ? y : z; b[i * 6 + k] = lo; b[i * 6 + 3 + k] = hi; c[i * 3 + k] = lo + hi; } }
    const M = Math.max(1, Math.ceil(n / 2) * 2 + 1), N = new Float32Array(M * 6), G = new Int32Array(M * 2); let nn = 1; const pile = [0, 0, n];
    while (pile.length) {
      const fin = pile.pop(), deb = pile.pop(), q = pile.pop(); let ax = 1e30, ay = 1e30, az = 1e30, bx = -1e30, by = -1e30, bz = -1e30, cx0 = 1e30, cy0 = 1e30, cz0 = 1e30, cx1 = -1e30, cy1 = -1e30, cz1 = -1e30;
      for (let j = deb; j < fin; j++) { const i = o[j], e = i * 6, f = i * 3; if (b[e] < ax) ax = b[e]; if (b[e + 1] < ay) ay = b[e + 1]; if (b[e + 2] < az) az = b[e + 2]; if (b[e + 3] > bx) bx = b[e + 3]; if (b[e + 4] > by) by = b[e + 4]; if (b[e + 5] > bz) bz = b[e + 5]; if (c[f] < cx0) cx0 = c[f]; if (c[f] > cx1) cx1 = c[f]; if (c[f + 1] < cy0) cy0 = c[f + 1]; if (c[f + 1] > cy1) cy1 = c[f + 1]; if (c[f + 2] < cz0) cz0 = c[f + 2]; if (c[f + 2] > cz1) cz1 = c[f + 2]; }
      N[q * 6] = ax; N[q * 6 + 1] = ay; N[q * 6 + 2] = az; N[q * 6 + 3] = bx; N[q * 6 + 4] = by; N[q * 6 + 5] = bz; const nb = fin - deb;
      if (nb <= 4 || nn + 2 > M) { G[q * 2] = deb; G[q * 2 + 1] = nb; continue; }
      const dx = cx1 - cx0, dy = cy1 - cy0, dz = cz1 - cz0, k = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2, mi = (k === 0 ? cx0 + cx1 : k === 1 ? cy0 + cy1 : cz0 + cz1) / 2; let i = deb, j = fin - 1;
      while (i <= j) { if (c[o[i] * 3 + k] < mi) i++; else { const u = o[i]; o[i] = o[j]; o[j] = u; j--; } } if (i === deb || i === fin) i = (deb + fin) >> 1;
      if (Math.min(i - deb, fin - i) < nb * 0.02 && nb > 60) { const S = Array.from(o.subarray(deb, fin)).sort((u, v) => c[u * 3 + k] - c[v * 3 + k]); o.set(S, deb); i = (deb + fin) >> 1; }
      G[q * 2] = nn; G[q * 2 + 1] = -1; pile.push(nn, deb, i, nn + 1, i, fin); nn += 2;
    }
    const I = new Uint32Array(n * 3); for (let i = 0; i < n; i++) { const e = o[i] * 3; I[i * 3] = ix[e] * s; I[i * 3 + 1] = ix[e + 1] * s; I[i * 3 + 2] = ix[e + 2] * s; }
    return { p, I, N: N.slice(0, nn * 6), G: G.slice(0, nn * 2) };
  };
  const P = new Int32Array(128), Pt = new Float32Array(128);
  // plus proche triangle avant max (les deux faces comptent) ; la normale locale est laissée dans nx, ny, nz
  let nx = 0, ny = 0, nz = 0, dos = 0; // dos : ±1 = ignorer les faces vues de dos (décor du fond, qui n'est pas dessiné de ce côté)
  X.perce = function (a, ox, oy, oz, dx, dy, dz, max) {
    const { p, I, N, G } = a, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let best = max, sp = 0;
    const boite = (q) => { q *= 6; let a0 = (N[q] - ox) * ix, a1 = (N[q + 3] - ox) * ix, u; if (a0 > a1) { u = a0; a0 = a1; a1 = u; } let b0 = (N[q + 1] - oy) * iy, b1 = (N[q + 4] - oy) * iy; if (b0 > b1) { u = b0; b0 = b1; b1 = u; } if (b0 > a0) a0 = b0; if (b1 < a1) a1 = b1; b0 = (N[q + 2] - oz) * iz; b1 = (N[q + 5] - oz) * iz; if (b0 > b1) { u = b0; b0 = b1; b1 = u; } if (b0 > a0) a0 = b0; if (b1 < a1) a1 = b1; return a1 >= (a0 > 0 ? a0 : 0) ? (a0 > 0 ? a0 : 0) : 1e30; };
    let q = 0, t0 = boite(0); if (t0 >= best) return max;
    for (;;) {
      const g = G[q * 2], nb = G[q * 2 + 1];
      if (nb < 0) { const u = boite(g), v = boite(g + 1), pr = u <= v ? g : g + 1, lo = u <= v ? v : u, c0 = u <= v ? u : v; if (lo < best) { P[sp] = pr === g ? g + 1 : g; Pt[sp++] = lo; } if (c0 < best) { q = pr; continue; } }
      else for (let j = g; j < g + nb; j++) {
        const A = I[j * 3], B = I[j * 3 + 1], D = I[j * 3 + 2], x0 = p[A], y0 = p[A + 1], z0 = p[A + 2], e1x = p[B] - x0, e1y = p[B + 1] - y0, e1z = p[B + 2] - z0, e2x = p[D] - x0, e2y = p[D + 1] - y0, e2z = p[D + 2] - z0, hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, de = e1x * hx + e1y * hy + e1z * hz; if (de === 0 || de * dos < 0) continue;
        const f = 1 / de, sx = ox - x0, sy = oy - y0, sz = oz - z0, u = f * (sx * hx + sy * hy + sz * hz); if (u < -1e-5 || u > 1.00001) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < -1e-5 || u + v > 1.00001) continue;
        const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t > 1e-3 && t < best) { best = t; nx = e1y * e2z - e1z * e2y; ny = e1z * e2x - e1x * e2z; nz = e1x * e2y - e1y * e2x; }
      }
      do { if (!sp) return best; q = P[--sp]; } while (Pt[sp] >= best);
    }
  };

  /* ------------------------------------------------------------ le lieu */
  const objs = new Map(); // nom d'objet → arbres (un par matière)
  function arbres(n) { let a = objs.get(n); if (a) return a; const o = DJ.A.OBJ[n]; a = []; if (o) for (const k in o.b) if (!PASSE.has(k) || (n === 'vitrage' && k === 'verre')) { const t = X.arbre(o.b[k].p, 3, o.b[k].i); if (t) a.push(t); } objs.set(n, a); return a; }
  // fixes : [{pos, pas, ix, o:[x,y,z], k}] ; poses : [nom, x, y, z, ry, échelle]. Les balles traversent les feuilles et les vitres des meubles, pas les grands vitrages
  X.lieu = function (fixes, poses) {
    const S = { F: [], G: new Map(), m: 1 };
    for (const f of fixes) { const a = X.arbre(f.pos, f.pas, f.ix); if (a) S.F.push({ a, o: f.o || [0, 0, 0], k: f.k || 1 }); }
    for (const [n, x, y, z, ry = 0, s = 1, fond] of poses) {
      const L = arbres(n); if (!L.length) continue; const E = Array.isArray(s) ? s : [s, s, s], c = Math.cos(ry), q = Math.sin(ry), it = { L, x, y, z, c, s: q, sx: E[0], sy: E[1], sz: E[2], f: fond ? Math.sign(E[0] * E[1] * E[2]) : 0, m: 0 }; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const a of L) for (const u of [0, 3]) for (const v of [2, 5]) { const px = a.N[u] * E[0], pz = a.N[v] * E[2], wx = x + px * c + pz * q, wz = z - px * q + pz * c; x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz); }
      for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) { const k = (j + 512) * 4096 + i + 512; let l = S.G.get(k); if (!l) S.G.set(k, (l = [])); l.push(it); }
    }
    return S;
  };
  const pose = (x, y, z, dx, dy, dz) => { let l = Math.hypot(x, y, z) || 1; if (x * dx + y * dy + z * dz > 0) l = -l; H.x = x / l; H.y = y / l; H.z = z / l; };
  const mi = new T.Matrix4(), vo = new T.Vector3(), vd = new T.Vector3(), nm = new T.Matrix3(), vn = new T.Vector3();
  // porte, console, caisse… : maillages mobiles, lus à leur place du moment
  function mobile(g, ox, oy, oz, dx, dy, dz, best) {
    const va = (o) => {
      if (!o.visible) return; const G = o.isMesh && o.geometry, m = o.material;
      if (G && G.attributes.position && !m.transparent && !m.isShaderMaterial && m.blending !== T.AdditiveBlending && !o.userData.passe) {
        let a = G.userData.arbre; if (a === undefined) { const q = G.attributes.position, ix = G.index ? G.index.array : Uint32Array.from({ length: q.count }, (_, i) => i); a = G.userData.arbre = q.isInterleavedBufferAttribute ? null : X.arbre(q.array, q.itemSize, ix); }
        if (a) { o.updateWorldMatrix(true, false); mi.copy(o.matrixWorld).invert(); vo.set(ox, oy, oz).applyMatrix4(mi); vd.set(ox + dx, oy + dy, oz + dz).applyMatrix4(mi).sub(vo); const t = X.perce(a, vo.x, vo.y, vo.z, vd.x, vd.y, vd.z, best); if (t < best) { best = t; nm.getNormalMatrix(o.matrixWorld); vn.set(nx, ny, nz).applyMatrix3(nm); pose(vn.x, vn.y, vn.z, dx, dy, dz); } }
      }
      for (const c of o.children) va(c);
    }; va(g); return best;
  }
  // distance au premier obstacle visible, avant max ; ent(case x, case z) rend le groupe d'un élément mobile solide
  X.tire = function (S, ox, oy, oz, dx, dy, dz, max, ent) {
    let best = max; const mk = ++S.m;
    for (const f of S.F) { const k = f.k, t = X.perce(f.a, (ox - f.o[0]) * k, (oy - f.o[1]) * k, (oz - f.o[2]) * k, dx * k, dy * k, dz * k, best); if (t < best) { best = t; pose(nx, ny, nz, dx, dy, dz); } }
    let cx = Math.floor(ox / C), cz = Math.floor(oz / C); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = Math.abs(dx) > 1e-9 ? C / Math.abs(dx) : 1e9, az = Math.abs(dz) > 1e-9 ? C / Math.abs(dz) : 1e9; let tx = Math.abs(dx) > 1e-9 ? (dx > 0 ? (cx + 1) * C - ox : ox - cx * C) / Math.abs(dx) : 1e9, tz = Math.abs(dz) > 1e-9 ? (dz > 0 ? (cz + 1) * C - oz : oz - cz * C) / Math.abs(dz) : 1e9;
    for (let n = 0; n < 240; n++) {
      const l = S.G.get((cz + 512) * 4096 + cx + 512);
      if (l) for (const it of l) { if (it.m === mk) continue; it.m = mk; const px = ox - it.x, pz = oz - it.z, X0 = (px * it.c - pz * it.s) / it.sx, Y0 = (oy - it.y) / it.sy, Z0 = (px * it.s + pz * it.c) / it.sz, DX = (dx * it.c - dz * it.s) / it.sx, DY = dy / it.sy, DZ = (dx * it.s + dz * it.c) / it.sz; dos = it.f; for (const a of it.L) { const t = X.perce(a, X0, Y0, Z0, DX, DY, DZ, best); if (t < best) { best = t; const u = nx / it.sx, w = nz / it.sz; pose(u * it.c + w * it.s, ny / it.sy, -u * it.s + w * it.c, dx, dy, dz); } } dos = 0; }
      if (ent) { const g = ent(cx, cz); if (g) best = mobile(g, ox, oy, oz, dx, dy, dz, best); }
      const te = Math.min(tx, tz); if (best <= te || te > max) break; if (tx < tz) { tx += ax; cx += sx; } else { tz += az; cz += sz; }
    }
    return (H.t = best);
  };
})();
