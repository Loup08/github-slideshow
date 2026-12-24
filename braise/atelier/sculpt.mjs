// Sculpte le dragon (tête, mâchoire, patte) en champs de distance et écrit js/modeles.js.
// Usage : node atelier/sculpt.mjs
import fs from 'fs';
const { hypot, abs, max, min, sin, cos, exp, sqrt } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = hypot(a, b, d), k1 = hypot(a / r[0], b / r[1], d / r[2]); return k1 ? k0 * (k0 - 1) / k1 : -min(...r); };
const cone = (x, y, z, a, b, ra, rb, py = 1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], pY = y - a[1], pz = z - a[2], t = cl((px * bx + pY * by + pz * bz) / (bx * bx + by * by + bz * bz)); return (hypot(px - bx * t, (pY - by * t) / py, pz - bz * t) - mix(ra, rb, t)) * min(1, py); };
// chaque ajout mélange forme et couleur
const ROUGE = [168, 30, 14], SOMBRE = [92, 14, 12], OR = [226, 142, 52], IVOIRE = [240, 214, 168], CREME = [232, 176, 104], GUEULE = [70, 10, 16];
class Forme { constructor() { this.d = 9; this.c = [0, 0, 0]; this.m = 0; }
  plus(d, k, c, m = 0) { const h = cl(.5 + .5 * (this.d - d) / k); this.d = mix(this.d, d, h) - k * h * (1 - h); for (let i = 0; i < 3; i++) this.c[i] = mix(this.c[i], c[i], h); this.m = mix(this.m, m, h); }
  moins(d, k, c) { const h = cl(.5 - .5 * (this.d + d) / k); this.d = mix(this.d, -d, h) + k * h * (1 - h); if (c) for (let i = 0; i < 3; i++) this.c[i] = mix(this.c[i], c[i], h); this.m *= 1 - h; } }

function tete(X, y, z) {
  const x = abs(X), f = new Forme;
  f.plus(ell(x, y, z, [0, .45, -.5], [.95, .82, 1.3]), .01, ROUGE, 1);
  f.plus(ell(x, y, z, [0, .15, -1.6], [1.02, 1.02, 1.0]), .4, ROUGE, 1);
  f.plus(cone(x, y, z, [0, .30, .2], [0, .20, 2.7], .80, .50, .82), .35, ROUGE, .8);
  f.plus(cone(x, y, z, [.44, .0, 2.65], [.82, -.04, .4], .19, .22), .16, CREME, .1);
  f.plus(ell(x, y, z, [0, .50, 2.92], [.54, .36, .44]), .18, ROUGE, .2);
  f.plus(ell(x, y, z, [.31, .62, 3.0], [.25, .22, .32]), .12, SOMBRE, 0);
  f.plus(cone(x, y, z, [0, .98, .3], [0, .80, 2.5], .17, .12), .22, OR, .1);
  f.plus(cone(x, y, z, [.70, .42, 1.25], [1.08, .34, -.5], .22, .34), .25, ROUGE, .8);
  f.plus(cone(x, y, z, [.42, 1.06, 1.28], [1.06, 1.46, -.25], .17, .20), .14, OR, 0);
  f.plus(cone(x, y, z, [1.06, 1.46, -.25], [1.42, 1.92, -1.15], .18, .02), .12, OR, 0);
  f.moins(ell(x, y, z, [.90, .82, .66], [.30, .25, .36]), .10, [30, 6, 6]);
  for (const [a, b, r] of [[[.95, .3, -.7], [1.95, .62, -2.0], .26], [[.9, -.12, -.7], [1.75, -.28, -1.95], .24], [[.85, .8, -.9], [1.62, 1.28, -2.1], .22], [[.7, -.45, -.8], [1.25, -.95, -1.8], .18]]) f.plus(cone(x, y, z, a, b, r, .02), .16, OR, 0);
  f.moins(ell(x, y, z, [.36, .66, 3.27], [.12, .10, .24]), .05, [20, 4, 4]);
  f.moins(ell(x, y, z, [0, -.42, 1.45], [.52, .42, 1.75]), .08, GUEULE);
  // muscles des mâchoires, arcade, sillon nasal, rides du mufle
  f.plus(ell(x, y, z, [.86, .10, -.25], [.34, .42, .62]), .16, ROUGE, .9); f.plus(cone(x, y, z, [.30, .92, .5], [.42, .74, 2.2], .13, .09), .12, ROUGE, .7);
  f.plus(cone(x, y, z, [.62, .62, 1.05], [1.02, .66, .30], .09, .10), .06, ROUGE, .3); f.plus(cone(x, y, z, [.64, 1.06, 1.08], [1.08, 1.02, .28], .10, .11), .06, ROUGE, .3);
  f.d += sin(z * 9.5 + x * 2.5) * .018 * cl((y - .3) * 2) * cl((z - .6) * 2) * cl((2.8 - z) * 3);
  return f;
}
function machoire(X, y, z) {
  const x = abs(X), f = new Forme;
  f.plus(cone(x, y, z, [0, -.46, -.5], [0, -.50, 2.40], .66, .40, .72), .01, CREME, .15);
  f.plus(cone(x, y, z, [.72, -.35, -.3], [.36, -.36, 2.35], .22, .15), .14, ROUGE, .6);
  f.plus(ell(x, y, z, [0, -.66, 2.45], [.26, .24, .34]), .12, OR, 0);
  f.plus(cone(x, y, z, [.5, -.75, .7], [.72, -1.2, .1], .15, .02), .10, OR, 0); f.plus(cone(x, y, z, [.42, -.75, 1.6], [.55, -1.12, 1.05], .12, .02), .10, OR, 0);
  f.moins(ell(x, y, z, [0, -.06, 1.35], [.44, .42, 1.55]), .07, GUEULE);
  f.plus(ell(x, y, z, [0, -.42 + .10 * sin(z * 1.6), 1.2], [.24, .10, 1.15]), .06, [196, 52, 50], 0);
  return f;
}
function patte(x, y, z) { // côté +x, z vers l'avant
  const f = new Forme, C = [1.25, -1.05, -1.0], P = [1.72, -2.0, .15];
  f.plus(ell(x, y, z, [.35, -.15, 0], [.95, .85, 1.25]), .01, ROUGE, 1);
  f.plus(cone(x, y, z, [.55, -.3, 0], C, .68, .40), .35, ROUGE, 1); f.plus(cone(x, y, z, C, P, .40, .24), .16, ROUGE, .9);
  f.plus(cone(x, y, z, C, [1.45, -.75, -1.85], .20, .02), .15, OR, 0); f.plus(ell(x, y, z, [P[0], P[1] - .06, P[2] + .22], [.38, .24, .44]), .16, OR, .1);
  for (const [a, l] of [[-.62, .85], [-.12, 1.05], [.40, .95], [2.6, .6]]) { const s = sin(a), c = cos(a), k = [P[0] + s * l * .55, P[1] + .10, P[2] + .3 + c * l * .55], e = [P[0] + s * l, P[1] - .22, P[2] + .3 + c * l], g = [P[0] + s * (l + .34), P[1] - .74, P[2] + .3 + c * (l + .34)];
    f.plus(cone(x, y, z, [P[0], P[1] - .05, P[2] + .25], k, .16, .15), .08, OR, .1); f.plus(cone(x, y, z, k, e, .15, .14), .05, OR, .1); f.plus(cone(x, y, z, e, g, .13, .015), .035, IVOIRE, 0); }
  return f;
}

// surface nets, puis recalage sur l'isosurface ; normales et occlusion tirées du champ
function mailler(fn, mn, mx, h) {
  const N = mn.map((v, i) => Math.ceil((mx[i] - v) / h) + 1), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = fn(mn[0] + i * h, mn[1] + j * h, mn[2] + k * h).d;
  const V = [], ix = [], M = new Int32Array(F.length).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = [0, 0, 0], n = 0; const v = (a, b, c) => F[id(i + a, j + b, k + c)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (const [p, q] of [[[0, a, b], [1, a, b]], [[a, 0, b], [a, 1, b]], [[a, b, 0], [a, b, 1]]]) { const u = v(...p), w = v(...q); if (u < 0 !== w < 0) { const t = u / (u - w); for (let c = 0; c < 3; c++) s[c] += mix(p[c], q[c], t); n++; } }
    if (n) { M[id(i, j, k)] = V.length; V.push([mn[0] + (i + s[0] / n) * h, mn[1] + (j + s[1] / n) * h, mn[2] + (k + s[2] / n) * h]); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[id(i, j, k)] < 0;
    const q = (A, B, C, D, s) => { const r = [M[A], M[B], M[C], M[D]]; if (r.some(v => v < 0)) return; s ? ix.push(r[0], r[1], r[2], r[0], r[2], r[3]) : ix.push(r[0], r[2], r[1], r[0], r[3], r[2]); };
    if (a !== F[id(i + 1, j, k)] < 0) q(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), a);
    if (a !== F[id(i, j + 1, k)] < 0) q(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), a);
    if (a !== F[id(i, j, k + 1)] < 0) q(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), a); }
  const pos = [], nor = [], col = [];
  for (const p of V) { const e = .012, g = () => { const n = [0, 1, 2].map(c => { const a = [...p], b = [...p]; a[c] += e; b[c] -= e; return fn(...a).d - fn(...b).d; }), l = hypot(...n) || 1; return n.map(v => v / l); };
    let n = g(); const d = fn(...p).d; for (let c = 0; c < 3; c++) p[c] -= n[c] * cl(d, -h, h) * .9; n = g(); let ao = 1; for (const r of [.08, .18, .38, .7]) ao -= cl((r - fn(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r).d) / r) * .24;
    const f = fn(...p); pos.push(...p); nor.push(...n, cl(f.m)); col.push(...f.c.map(v => cl(v / 255)), cl(ao, .12)); }
  return { pos, nor, col, ix };
}
const HDseg = true;
function tube(S, pts, rs, col, seg = 8, anneau = 0) { // cornes, crocs
  const n = pts.length, o = S.pos.length / 3; let prev = [1, 0, 0];
  for (let i = 0; i < n; i++) { const a = pts[max(i - 1, 0)], b = pts[min(i + 1, n - 1)], t = b.map((v, k) => v - a[k]), l = hypot(...t); t.forEach((v, k) => t[k] /= l); const dp = prev[0] * t[0] + prev[1] * t[1] + prev[2] * t[2]; let u = prev.map((v, k) => v - t[k] * dp); const m = hypot(...u); u = u.map(v => v / m); prev = u; const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], r = rs[i] * (1 + anneau * sin(i * (HDseg ? 1.3 : 2.6))), c = col(i / (n - 1));
    for (let j = 0; j < seg; j++) { const q = j / seg * 6.2832, N = u.map((v, k) => v * cos(q) + w[k] * sin(q)); S.pos.push(...pts[i].map((v, k) => v + N[k] * r)); S.nor.push(...N, 0); S.col.push(...c.map(v => v / 255), .75 + .25 * i / n); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * seg + j, b = o + i * seg + (j + 1) % seg; S.ix.push(a, b, a + seg, b, b + seg, a + seg); }
}
const courbe = (P, n) => [...Array(n)].map((_, i) => { const t = i / (n - 1) * (P.length - 1), k = min(t | 0, P.length - 2), u = t - k, g = j => P[cl(j, 0, P.length - 1)]; return [0, 1, 2].map(c => { const a = g(k - 1)[c], b = g(k)[c], d = g(k + 1)[c], e = g(k + 2)[c]; return .5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u); }); });
const corne = t => [0, 1, 2].map(c => mix([120, 62, 30][c], [250, 226, 184][c], Math.pow(t, .6)));

const HD = process.argv[2], K = .42; if (!HD) throw 'usage : node sculpt.mjs dossier   (puis blender/dragon.py)';
const T = mailler(tete, [-2.05, -1.1, -2.7], [2.05, 2.05, 3.5], .068 * K), J = mailler(machoire, [-1.05, -1.35, -1.3], [1.05, .05, 2.95], .062 * K), L = mailler(patte, [-.8, -2.95, -2.0], [2.9, .85, 1.7], .075 * K);
for (const s of [-1, 1]) {
  const m = P => P.map(p => [p[0] * s, p[1], p[2]]);
  const bois = courbe(m([[.46, 1.05, -.7], [.78, 1.95, -1.5], [1.18, 2.55, -2.7], [1.12, 3.25, -4.0], [.80, 4.05, -4.9]]), 26); tube(T, bois, bois.map((_, i) => .25 * Math.pow(1 - i / 25, .75) + .012), corne, 10, .05);
  const b1 = courbe([bois[7], ...m([[1.25, 3.05, -1.55], [1.32, 3.75, -1.35]])], 10); tube(T, b1, b1.map((_, i) => .14 * Math.pow(1 - i / 9, .8) + .01), corne, 7, .05);
  const b2 = courbe([bois[14], ...m([[1.75, 3.15, -3.3], [2.1, 3.75, -3.7]])], 9); tube(T, b2, b2.map((_, i) => .11 * Math.pow(1 - i / 8, .8) + .01), corne, 7, .05);
  const oreille = courbe(m([[.88, .98, -.75], [1.45, 1.2, -1.2], [2.0, 1.15, -2.0]]), 9); tube(T, oreille, oreille.map((_, i) => .24 * sin(Math.PI * (.18 + .82 * i / 8)) + .01), () => ROUGE, 7);
  const dent = (S, x, y, z, h, r) => { const p = courbe([[x * s, y, z], [x * 1.04 * s, y + h * .55, z + .02], [x * .98 * s, y + h, z - .07]], 5); tube(S, p, p.map((_, i) => r * (1 - i / 4.2)), () => IVOIRE, 6); };
  dent(T, .40, .02, 2.78, -.62, .105); dent(T, .17, .0, 2.98, -.28, .06); for (let i = 0; i < 7; i++) dent(T, .50 + i * .035, -.02, 2.42 - i * .26, -.22 - (i % 2) * .05, .065);
  dent(J, .33, -.40, 2.40, .56, .09); for (let i = 0; i < 7; i++) dent(J, .36 + i * .05, -.36, 2.1 - i * .26, .20 + (i % 2) * .05, .06);
}
if (HD) { // haute définition brute pour Blender
  for (const [n, S] of Object.entries({ tete: T, machoire: J, patte: L })) { fs.writeFileSync(`${HD}/${n}.bin`, Buffer.concat([Buffer.from(Uint32Array.from([S.pos.length / 3, S.ix.length / 3]).buffer), Buffer.from(Float32Array.from(S.pos).buffer), Buffer.from(Float32Array.from(S.nor).buffer), Buffer.from(Float32Array.from(S.col).buffer), Buffer.from(Uint32Array.from(S.ix).buffer)])); console.log(n, S.pos.length / 3); }
}
