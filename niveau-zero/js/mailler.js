// Du champ de distance aux triangles. Aucun lien avec le reste : ce fichier tourne aussi bien dans la page que chez l'ouvrier (ouvrier.js), à côté de l'image.
const BRUT = 1, BRULE = 2, GLACE = 3, CRISTAL = 4, OR = 5, serre = (v, a, b) => v < a ? a : v > b ? b : v;
// ---------- maillage : une cellule, un sommet (surface nets) ----------
const MB = 38, tampon = new Uint8Array(MB ** 3), lien = new Int32Array(MB ** 3), PO = new Int16Array(4 * 30000), NO = new Int8Array(4 * 30000), MO = new Uint8Array(4 * 30000), IX = new Uint16Array(6 * 60000), IL = new Uint16Array(6 * 60000), GR = new Uint16Array(30000), CA = new Int32Array(24 * 24 * 24);
const COIN = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], AR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
// al : la nature des parois { d, x, y, z, sx, sy, sz } ; leger : ajoute une liste de triangles réduite, pour les reflets
// n cellules par côté, pas en cellules du champ, lire(x,y,z) en coordonnées du champ ; origine ox,oy,oz ; marge : débord qui cache les raccords
export function mailler(src, sx, sy, sz, ox, oy, oz, nx, ny, nz, pas, marge, plein, libre, al, leger) {
  const m0 = 1 + marge, W = nx + 2 + 2 * marge, H = ny + 2 + 2 * marge, P = nz + 2 + 2 * marge, WH = W * H; let mn = 255, mx = 0;
  for (let k = 0; k < P; k++) { const z = oz + (k - m0) * pas; for (let j = 0; j < H; j++) { const y = Math.max(plein ? 0 : -9, oy + (j - m0) * pas); let o = k * WH + j * W; // sous la première couche, la roche des îles continue et la mer reste ouverte
    if (y < 0 || y >= sy || z < 0 || z >= sz) { tampon.fill(0, o, o + W); mn = 0; continue; }
    const b = y * sx * sz + z * sx; for (let i = 0; i < W; i++) { const x = ox + (i - m0) * pas, v = x < 0 || x >= sx ? 0 : src[b + x]; tampon[o++] = v; if (v < mn) mn = v; if (v > mx) mx = v; } } }
  if (mx <= 128 || mn > 128) return null;
  if (leger) CA.fill(-1); let nv = 0, ni = 0; const v8 = [0, 0, 0, 0, 0, 0, 0, 0], ech = 1.5 * Math.min(pas, 2) * 512 / (pas > 2 ? 2 : 1);
  for (let k = 0; k < P - 1; k++) for (let j = 0; j < H - 1; j++) { let o = k * WH + j * W; for (let i = 0; i < W - 1; i++, o++) {
    const a = tampon[o], b = tampon[o + 1], c = tampon[o + W], d = tampon[o + W + 1], e = tampon[o + WH], f = tampon[o + WH + 1], g = tampon[o + WH + W], h = tampon[o + WH + W + 1];
    const ma = (a > 128) + (b > 128) + (c > 128) + (d > 128) + (e > 128) + (f > 128) + (g > 128) + (h > 128); if (ma === 0 || ma === 8) { lien[o] = -1; continue; }
    v8[0] = a; v8[1] = b; v8[2] = c; v8[3] = d; v8[4] = e; v8[5] = f; v8[6] = g; v8[7] = h; let px = 0, py = 0, pz = 0, n = 0;
    for (let q = 0; q < 12; q++) { const A = AR[q], p = v8[A[0]], r = v8[A[1]]; if ((p > 128) === (r > 128)) continue; const t = (128.001 - p) / (r - p), s = COIN[A[0]], u = COIN[A[1]]; px += s[0] + (u[0] - s[0]) * t; py += s[1] + (u[1] - s[1]) * t; pz += s[2] + (u[2] - s[2]) * t; n++; }
    px /= n; py /= n; pz /= n; let gx = a + c + e + g - b - d - f - h, gy = a + b + e + f - c - d - g - h, gz = a + b + c + d - e - f - g - h; const l = 1 / (Math.sqrt(gx * gx + gy * gy + gz * gz) || 1); gx *= l; gy *= l; gz *= l;
    if (nv >= 29990) { lien[o] = -1; continue; } lien[o] = nv; const X = i - m0 + px, Y = j - m0 + py, Z = k - m0 + pz, q = nv * 4; PO[q] = X * ech; PO[q + 1] = Y * ech; PO[q + 2] = Z * ech; PO[q + 3] = 0; NO[q] = gx * 127; NO[q + 1] = gy * 127; NO[q + 2] = gz * 127;
    // occlusion : la roche voisine cache-t-elle le ciel ?
    const wx = ox + X * pas, wy = oy + Y * pas, wz = oz + Z * pas; let ao = 1; if (!libre) { const s = (d, e) => { const x = wx + gx * d | 0, y = wy + gy * d + e | 0, z = wz + gz * d | 0; return x < 0 || z < 0 || y < 0 || x >= sx || z >= sz || y >= sy ? 0 : src[y * sx * sz + z * sx + x]; };
      ao -= .28 * serre((s(1.7, 0) - 74) / 90, 0, 1) + .30 * serre((s(3.4, 0) - 26) / 110, 0, 1) + .16 * serre((s(3, 4) - 20) / 110, 0, 1) + .14 * serre((s(5, 9) - 10) / 110, 0, 1); }
    NO[q + 3] = serre(ao, .08, 1) * 127; let ty = 0; if (libre) ty = libre; else { const x = (wx - gx * .8 >> 1) - al.x, y = (wy - gy * .8 >> 1) - al.y, z = (wz - gz * .8 >> 1) - al.z; if (x >= 0 && z >= 0 && y >= 0 && x < al.sx && z < al.sz && y < al.sy) ty = al.d[y * al.sx * al.sz + z * al.sx + x]; }
    MO[q] = ty === BRUT || ty === BRULE ? 255 : 0; MO[q + 1] = ty === BRULE ? 255 : 0; MO[q + 2] = ty === GLACE ? 255 : 0; MO[q + 3] = ty === CRISTAL ? 255 : 0; if (ty === OR) PO[q + 3] = 32000; if (leger) { if (i <= m0 || j <= m0 || k <= m0 || i >= W - m0 - 2 || j >= H - m0 - 2 || k >= P - m0 - 2) GR[nv] = nv; else { const c = ((k >> 1) * 24 + (j >> 1)) * 24 + (i >> 1); GR[nv] = CA[c] >= 0 ? CA[c] : CA[c] = nv; } } nv++;
  } lien[k * WH + j * W + W - 1] = -1; }
  const f = (a, b, c, d, inv) => { a = lien[a]; b = lien[b]; c = lien[c]; d = lien[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) { IX[ni++] = a; IX[ni++] = c; IX[ni++] = b; IX[ni++] = b; IX[ni++] = c; IX[ni++] = d; } else { IX[ni++] = a; IX[ni++] = b; IX[ni++] = c; IX[ni++] = b; IX[ni++] = d; IX[ni++] = c; } };
  for (let k = 1; k < P - 1; k++) for (let j = 1; j < H - 1; j++) { let o = k * WH + j * W + 1; for (let i = 1; i < W - 1; i++, o++) { const s = tampon[o] > 128;
    if (s !== tampon[o + 1] > 128) f(o - W - WH, o - WH, o - W, o, !s); if (s !== tampon[o + W] > 128) f(o - 1 - WH, o - 1, o - WH, o, !s); if (s !== tampon[o + WH] > 128) f(o - 1 - W, o - W, o - 1, o, !s); if (ni > 359000) break; } }
  if (!ni) return null; let nl = 0; if (leger) for (let q = 0; q < ni; q += 3) { const a = GR[IX[q]], b = GR[IX[q + 1]], c = GR[IX[q + 2]]; if (a !== b && b !== c && a !== c) { IL[nl++] = a; IL[nl++] = b; IL[nl++] = c; } }
  return { p: PO.slice(0, nv * 4), n: NO.slice(0, nv * 4), m: MO.slice(0, nv * 4), i: IX.slice(0, ni), l: leger ? IL.slice(0, nl) : null };
}
