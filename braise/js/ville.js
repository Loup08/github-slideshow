// Architecture : une dizaine de pièces construites en code, répétées par instances.
import * as THREE from '../lib/three.module.min.js';
import { TAILLE, graine, matiere, U, serre, mel, oct, texImage, ombreur, VUE, REFL, OMB_A, OMB_B } from './commun.js';
import { hauteur, poserHauteur } from './relief.js';
import OCC from './occlusion.js';

// Matières : les huit premières couches de img/mat-*.webp.
const TUILE = 0, BOIS = 1, SHOJI = 2, CREPI = 3, PIERRE = 4, LAQUE = 5, LAITON = 6, PAPIER = 7;

// ---------- petit modeleur ----------
class Modele {
  constructor(fin = 1) { this.fin = fin; this.p = []; this.n = []; this.u = []; this.i = []; }
  som(p, n, u, v, c) { this.p.push(...p); this.n.push(...n); this.u.push(u, v, c); return this.p.length / 3 - 1; }
  quad(a, b, c, d, couche, ech = 4, lum) { // a b c d dans le sens direct
    const e1 = b.map((v, i) => v - a[i]), e2 = d.map((v, i) => v - a[i]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1; n.forEach((v, i) => n[i] = v / l);
    let U = Math.hypot(...e1) / ech, V = Math.hypot(...e2) / ech; if (lum) { U = Math.max(1, Math.round(U)); V = 1; }
    const o = this.som(a, n, 0, 0, couche); this.som(b, n, U, 0, couche); this.som(c, n, U, V, couche); this.som(d, n, 0, V, couche);
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  boite(x, y, z, w, h, d, c, faces = 'xXzZyY', ech) { // y : la base
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, H = y + h, l = c === SHOJI;
    if (faces.includes('Z')) this.quad([a, y, f], [b, y, f], [b, H, f], [a, H, f], c, ech, l);
    if (faces.includes('z')) this.quad([b, y, e], [a, y, e], [a, H, e], [b, H, e], c, ech, l);
    if (faces.includes('X')) this.quad([b, y, f], [b, y, e], [b, H, e], [b, H, f], c, ech, l);
    if (faces.includes('x')) this.quad([a, y, e], [a, y, f], [a, H, f], [a, H, e], c, ech, l);
    if (faces.includes('Y')) this.quad([a, H, f], [b, H, f], [b, H, e], [a, H, e], c, ech);
    if (faces.includes('y')) this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], c, ech);
  }
  tour(x, y, z, prof, c, seg = 10, ech = 4) { // solide de révolution, prof = [[r,y],...]
    const o = this.p.length / 3, m = prof.length;
    prof.forEach(([r, h], j) => { const q = prof[Math.min(j + 1, m - 1)], s = prof[Math.max(j - 1, 0)], dr = q[0] - s[0], dh = q[1] - s[1], l = Math.hypot(dr, dh) || 1;
      for (let i = 0; i <= seg; i++) { const a = i / seg * 6.2832, u = Math.cos(a), v = Math.sin(a); this.som([x + u * r, y + h, z + v * r], [u * dh / l, -dr / l, v * dh / l], i / seg * (c === PAPIER ? 1 : Math.max(1, Math.round(r * 6.28 / ech))), c === PAPIER ? j / (m - 1) : h / ech, c); } });
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < seg; i++) { const a = o + j * (seg + 1) + i, b = a + 1, d = a + seg + 1, e = d + 1; this.i.push(a, d, b, b, d, e); }
  }
  poutre(a, b, e, c) { // section carrée entre deux points
    const t = b.map((v, i) => v - a[i]), l = Math.hypot(...t); t.forEach((v, i) => t[i] /= l);
    let s = Math.abs(t[1]) > .9 ? [1, 0, 0] : [t[2], 0, -t[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl * e / 2);
    const h = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
    const P = (o, i, j) => o.map((v, k) => v + s[k] * i + h[k] * j), co = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) { const A = co[k], B = co[(k + 1) % 4]; this.quad(P(a, ...B), P(a, ...A), P(b, ...A), P(b, ...B), c); }
  }
  toit(x, y, z, w, d, tw, td, h, lev, c = TUILE) { // quatre pans incurvés, coins relevés
    const nu = 8, nv = 4, eave = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    const pt = (k, u, v, ep) => {
      const A = eave[k], B = eave[(k + 1) % 4], ex = mel(A[0], B[0], u), ez = mel(A[1], B[1], u), s = Math.pow(Math.abs(u * 2 - 1), 3);
      return [x + mel(ex * w / 2 * (1 + .03 * s * lev), ex * tw / 2, v), y + h * (v * .42 + v * v * .58) + lev * s * Math.pow(1 - v, 2) - ep, z + mel(ez * d / 2 * (1 + .03 * s * lev), ez * td / 2, v)];
    };
    for (let k = 0; k < 4; k++) for (const ep of [0, .32]) {
      const o = this.p.length / 3, long = (k % 2 ? d : w), haut = Math.hypot(h, (k % 2 ? w - tw : d - td) / 2);
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, a = pt(k, u, v, ep), e = 1e-2, b = pt(k, u + e, Math.min(v, .98), ep), b0 = pt(k, u - e, Math.min(v, .98), ep), q = pt(k, u, v + e, ep), q0 = pt(k, u, v - e, ep);
        const t1 = b.map((m, i) => m - b0[i]), t2 = q.map((m, i) => m - q0[i]); let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]]; const l = Math.hypot(...n) || 1; n = n.map(m => (ep ? -m : m) / l);
        this.som(a, n, (u - .5) * mel(long, k % 2 ? td : tw, v) / 4 , v * haut / 4, ep ? BOIS : c);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, e = a + nu + 1, f = e + 1; ep ? this.i.push(a, e, b, b, e, f) : this.i.push(a, b, e, b, f, e); }
      if (!ep) { // tranche de l'avant-toit et arêtier
        for (let i = 0; i < nu; i++) { const a = pt(k, i / nu, 0, .32), b = pt(k, (i + 1) / nu, 0, .32), e = pt(k, (i + 1) / nu, 0, -.05), f = pt(k, i / nu, 0, -.05); this.quad(a, b, e, f, LAQUE); }
        for (let j = 0; j < nv; j++) this.poutre(pt(k, 0, j / nv, -.12), pt(k, 0, (j + 1) / nv, -.12), .42, TUILE);
      }
    }
    if (this.fin && w > 5) for (let k = 0; k < 4; k++) { const L = k % 2 ? d : w, n = Math.round(L / 1.05); for (let i = 1; i < n; i++) { const u = i / n, q = Math.abs(u - .5) > .42 ? .16 : .40; this.poutre(pt(k, u, .015, .43), pt(k, u, q, .43), .19, BOIS); }
      for (let i = 0; i < nu; i++) this.poutre(pt(k, i / nu, .03, .30), pt(k, (i + 1) / nu, .03, .30), .26, BOIS); // sablière
      const c0 = pt(k, 0, 0, .1), c1 = pt(k, 0, .05, .1); this.poutre([c0[0] + (c0[0] - c1[0]) * .5, c0[1] + .28, c0[2] + (c0[2] - c1[2]) * .5], c1, .5, LAITON); }
    if (tw > .5 && td < .5) { this.boite(x, y + h - .15, z, tw + .9, .75, .6, TUILE); for (const s of [-1, 1]) this.boite(x + s * (tw / 2 + .5), y + h + .1, z, .35, 1.25, .8, LAITON); }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aUV', new THREE.Float32BufferAttribute(this.u, 3)); g.setIndex(this.i); return g; }
}

// ---------- les pièces ----------
function corps(M, w, d, y, h, ouvert = 1) { // murs : crépi, fenêtres de papier, poteaux, lisses et consoles
  M.boite(0, y, 0, w, h, d, CREPI, 'xXzZ');
  const f = (axe, L, D) => { const n = Math.max(1, Math.round(L / 3.4)), p = L / n; for (let i = 0; i <= n; i++) { const c = -L / 2 + (i + .5) * p, e = -L / 2 + i * p;
    if (M.fin) for (const s of [-1, 1]) { const pose = (o, Y, w1, h1, d1, m) => axe ? M.boite(s * (D / 2 + d1 / 2 - .02), Y, o, d1, h1, w1, m) : M.boite(o, Y, s * (D / 2 + d1 / 2 - .02), w1, h1, d1, m); pose(e, y, .26, h, .16, BOIS); pose(e, y + h - .62, .55, .24, .62, ouvert > 1 ? LAQUE : BOIS); pose(e, y + h - .36, .95, .26, .95, ouvert > 1 ? LAQUE : BOIS); }
    if (i === n || (i * 7 + (axe ? 1 : 0) + Math.round(w)) % 4 === 3 && ouvert < 2) continue;
    for (const s of [-1, 1]) { axe ? M.boite(s * (D / 2 + .06), y + h * .14, c, .14, h * .66, p * .78, SHOJI, s > 0 ? 'X' : 'x', 3) : M.boite(c, y + h * .14, s * (D / 2 + .06), p * .78, h * .66, .14, SHOJI, s > 0 ? 'Z' : 'z', 3);
      if (M.fin) for (const [Y, H] of [[.10, .18], [.80, .16]]) axe ? M.boite(s * (D / 2 + .13), y + h * Y, c, .30, H, p * .86, BOIS) : M.boite(c, y + h * Y, s * (D / 2 + .13), p * .86, H, .30, BOIS); } } };
  f(0, w, d); f(1, d, w);
  if (M.fin) for (const [Y, H] of [[0, .22], [h * .90, .2]]) for (const s of [-1, 1]) { M.boite(0, y + Y, s * (d / 2 + .09), w + .3, H, .2, BOIS); M.boite(s * (w / 2 + .09), y + Y, 0, .2, H, d + .3, BOIS); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.boite(sx * w / 2, y, sz * d / 2, .42, h, .42, BOIS, 'xXzZ');
}
function bazar(M, w, d, y) { // vie de quartier : tonneaux, caisses, rideau d'entrée, auvent
  if (!M.fin) return; const to = (x, z, r, h) => M.tour(x, y, z, [[r * .82, 0], [r, h * .3], [r, h * .7], [r * .84, h], [.02, h]], BOIS, 9, 2);
  to(w / 2 + 1, d / 2 - .4, .52, 1.2); to(w / 2 + 1.1, d / 2 - 1.6, .46, 1.05); M.boite(-w / 2 - .9, y, d / 2 - .8, 1, .9, 1.1, BOIS); M.boite(-w / 2 - .9, y + .9, d / 2 - .9, .7, .6, .7, BOIS); M.boite(-w / 2 - 1, y, d / 2 - 2.2, .8, .7, .9, BOIS);
  for (const s of [-1, 1]) for (let i = -1; i < 2; i++) M.quad([i * 1.02 - .48, y + 2.0, s * (d / 2 + .46)], [i * 1.02 + .48, y + 2.0, s * (d / 2 + .46)], [i * 1.02 + .48, y + 3.05, s * (d / 2 + .40)], [i * 1.02 - .48, y + 3.05, s * (d / 2 + .40)], LAQUE, 1);
  for (const s of [-1, 1]) M.boite(0, y + 3.05, s * (d / 2 + .42), 3.5, .1, .1, BOIS);
}
function balustrade(M, w, d, y, c = LAQUE) {
  for (const s of [-1, 1]) { M.boite(0, y + .95, s * d / 2, w, .13, .16, c); M.boite(0, y + .5, s * d / 2, w, .09, .1, c); M.boite(s * w / 2, y + .95, 0, .16, .13, d, c); M.boite(s * w / 2, y + .5, 0, .1, .09, d, c);
    for (let i = 0, n = Math.round(w / 2.2); i <= n; i++) M.boite(-w / 2 + i * w / n, y, s * d / 2, .15, 1.15, .15, c, 'xXzZ'); }
}
function socle(M, w, d, y) { // ponton sur pilotis
  M.boite(0, y - .4, 0, w, .4, d, BOIS); for (let i = 0, n = Math.max(1, Math.round(w / 5)); i <= n; i++) for (const s of [-1, 1]) M.boite(-w / 2 + .5 + i * (w - 1) / n, -6, s * (d / 2 - .5), .5, y + 5.7, .5, BOIS, 'xXzZ');
}
export const PIECES = {
  maison(fin) { const M = new Modele(fin); socle(M, 14, 12, 2.4); balustrade(M, 13.4, 11.4, 2.4, BOIS); corps(M, 10, 8, 2.4, 4); bazar(M, 10, 8, 2.4); M.toit(0, 6.1, 0, 14, 12, 7, 0, 4.4, 1); return M; },
  auberge(fin) { const M = new Modele(fin); socle(M, 18, 14, 2.4); balustrade(M, 17.4, 13.4, 2.4); corps(M, 14, 10, 2.4, 4.2); bazar(M, 14, 10, 2.4); M.toit(0, 6.3, 0, 18.5, 14.5, 12.4, 8.4, 2, 1.1); balustrade(M, 13, 9, 8.1); corps(M, 11, 7, 8, 3.8); M.toit(0, 11.5, 0, 15.5, 11.5, 7.5, 0, 4.4, 1.2); return M; },
  tourelle(fin) { const M = new Modele(fin); socle(M, 11, 11, 2.4); corps(M, 8, 8, 2.4, 4); bazar(M, 8, 8, 2.4); M.toit(0, 6.1, 0, 12, 12, 7, 7, 1.8, 1); corps(M, 6.6, 6.6, 7.6, 3.8); M.toit(0, 11.1, 0, 10.6, 10.6, 5.6, 5.6, 1.8, 1); corps(M, 5.2, 5.2, 12.6, 3.6); M.toit(0, 15.9, 0, 9.4, 9.4, .4, .4, 4.2, 1.1); M.tour(0, 20, 0, [[.3, 0], [.5, .5], [.12, 1.1], [.05, 2.6]], LAITON, 6); return M; },
  pagode(fin) { const M = new Modele(fin); M.boite(0, -5, 0, 27, 7, 27, PIERRE); M.boite(0, 2, 0, 23, 1.2, 23, PIERRE); balustrade(M, 22, 22, 3.2); let y = 3.2, w = 15;
    for (let i = 0; i < 5; i++) { corps(M, w, w, y, 5.2, 2); M.toit(0, y + 4.9, 0, w + 8.5, w + 8.5, i < 4 ? w - 1.5 : .5, i < 4 ? w - 1.5 : .5, i < 4 ? 2.7 : 6, 1.7); if (i < 4) balustrade(M, w - .3, w - .3, y + 7.4); y += 7.4; w -= 1.7; }
    M.tour(0, y + 3, 0, [[.55, 0], [.45, 2], [1.1, 2.3], [.3, 2.7], [.95, 3.2], [.28, 3.6], [.8, 4.2], [.25, 4.6], [.65, 5.2], [.2, 5.6], [.5, 6.2], [.15, 6.6], [.08, 10]], LAITON, 10); return M; },
  temple(fin) { const M = new Modele(fin); M.boite(0, -9, 0, 30, 11, 22, PIERRE); for (let i = 0; i < 5; i++) M.boite(0, -3 + i, 13.4 - i * 1.1, 9, 1, 2.2, PIERRE); balustrade(M, 28, 20, 2); corps(M, 21, 13, 2, 6, 2); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) M.tour(-11.5 + i * 4.6, 2, s * 8, [[.42, 0], [.42, 6]], LAQUE, 8); M.toit(0, 7.8, 0, 31, 23, 19, 10, 3.2, 1.9); M.boite(0, 10.4, 0, 17, 2.2, 8, CREPI, 'xXzZ'); M.toit(0, 12, 0, 23.5, 15, 13, 0, 6.2, 1.7); return M; },
  torii(fin) { const M = new Modele(fin); for (const s of [-1, 1]) { M.tour(s * 13, -8, 0, [[2.1, 0], [2.1, 9.5]], PIERRE, 14); M.tour(s * 13, 1.5, 0, [[1.55, 0], [1.25, 25]], LAQUE, 16); M.tour(s * 13, 1.5, 0, [[1.75, 0], [1.75, 1.6], [1.5, 1.8]], TUILE, 16); }
    M.boite(0, 18.5, 0, 33, 2, 1.3, LAQUE); M.boite(0, 20.5, 0, 2.6, 4.6, .9, LAITON); const c = i => [i * 21, 25.2 + Math.pow(Math.abs(i), 3) * 2.6, 0];
    for (let i = -6; i < 6; i++) { const a = c(i / 6), b = c((i + 1) / 6); M.poutre(a, b, 2.3, LAQUE); a[1] += 1.7; b[1] += 1.7; M.poutre(a, b, 2.9, TUILE); }
    for (let i = -5; i <= 5; i++) if (i) M.poutre([i * 2, 18.4, .9], [i * 2 + .3, 16.6 - (i & 1) * .6, .9], .34, CREPI); return M; },
  brasier(fin) { const M = new Modele(fin); M.boite(0, -10, 0, 13, 11, 13, PIERRE); M.boite(0, 1, 0, 9.5, 1.3, 9.5, PIERRE); M.boite(0, 2.3, 0, 6.5, 1.2, 6.5, PIERRE); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) M.poutre([x * 2.6, 3.4, z * 2.6], [x * 1.5, 8.4, z * 1.5], .55, LAITON);
    M.tour(0, 7.4, 0, [[.6, 0], [2.6, .8], [3.7, 2.2], [4, 3.4], [4.3, 3.5], [4.25, 3.9], [3.7, 3.7], [2.9, 2.6], [.1, 2.2]], LAITON, 20); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { M.boite(x * 5.4, 1, z * 5.4, 1, 3.2, 1, PIERRE); M.boite(x * 5.4, 4.2, z * 5.4, 1.7, .4, 1.7, PIERRE); } return M; },
  toro(fin) { const M = new Modele(fin); M.boite(0, -1, 0, 1.6, 1.5, 1.6, PIERRE); M.tour(0, .5, 0, [[.38, 0], [.32, 1.8]], PIERRE, 8); M.boite(0, 2.3, 0, 1.3, .3, 1.3, PIERRE); M.boite(0, 2.6, 0, .86, .9, .86, SHOJI, 'xXzZ', 1); M.toit(0, 3.5, 0, 2.1, 2.1, .2, .2, .8, .22, PIERRE); return M; },
  barque(fin) { const M = new Modele(fin), n = 9, S = i => { const t = i / n * 2 - 1; return { z: t * 5.2, w: 1.25 * Math.pow(1 - Math.pow(Math.abs(t), 2.6), .6) + .08, y: .15 + Math.pow(Math.abs(t), 3) * 1.25 }; };
    for (let i = 0; i < n; i++) { const a = S(i), b = S(i + 1); for (const s of [-1, 1]) { const A = [s * a.w, a.y + .6, a.z], B = [s * b.w, b.y + .6, b.z], C = [s * b.w * .55, b.y - .5, b.z], D = [s * a.w * .55, a.y - .5, a.z]; s > 0 ? (M.quad(B, A, D, C, BOIS), M.quad(A, B, C, D, BOIS)) : (M.quad(A, B, C, D, BOIS), M.quad(B, A, D, C, BOIS)); } M.quad([-a.w * .8, a.y - .05, a.z], [a.w * .8, a.y - .05, a.z].map(v => v), [b.w * .8, b.y - .05, b.z], [-b.w * .8, b.y - .05, b.z], BOIS); M.quad([-b.w * .8, b.y - .05, b.z], [b.w * .8, b.y - .05, b.z], [a.w * .8, a.y - .05, a.z], [-a.w * .8, a.y - .05, a.z], BOIS); }
    M.toit(0, 2.2, -.6, 3.2, 4.4, 2.4, 0, .9, .15, BOIS); for (const x of [-1, 1]) for (const z of [-2.2, 1]) M.boite(x, .5, z, .12, 1.9, .12, BOIS, 'xXzZ'); M.poutre([0, 1.6, 4.3], [0, 4, 5], .12, BOIS); M.tour(0, 2.7, 5, [[.14, 0], [.42, .2], [.5, .55], [.42, .9], [.14, 1.1]], PAPIER, 10); return M; },
  pont(fin) { const M = new Modele(fin), n = 16, L = 27, f = i => { const t = i / n * 2 - 1; return [t * L, 3 + (1 - t * t) * 9, 0]; };
    for (let i = 0; i < n; i++) { const a = f(i), b = f(i + 1); for (const [h, q, inv] of [[0, 3, 0], [-.6, 3, 1]]) { const A = [a[0], a[1] + h, q], B = [b[0], b[1] + h, q], C = [b[0], b[1] + h, -q], D = [a[0], a[1] + h, -q]; inv ? M.quad(D, C, B, A, BOIS) : M.quad(A, B, C, D, BOIS); }
      for (const s of [-1, 1]) { const u = p => [p[0], p[1] - .25, s * 3.05], v = p => [p[0], p[1] + 1.35, s * 3.05]; M.poutre(u(a), u(b), .7, LAQUE); M.poutre(v(a), v(b), .26, LAQUE); M.poutre([a[0], a[1], s * 3.05], v(a), .22, LAQUE); if (i % 4 === 0) { M.boite(a[0], a[1] + 1.3, s * 3.05, .5, .5, .5, LAITON); if (i) M.boite(a[0], -7, s * 2.4, .7, a[1] + 6.6, .7, LAQUE, 'xXzZ'); } } } return M; },
  lampion(fin) { const M = new Modele(fin); M.tour(0, -1.45, 0, [[.30, 0], [.62, .2], [.82, .65], [.62, 1.1], [.30, 1.3]], PAPIER, 10); M.tour(0, -.17, 0, [[.34, 0], [.34, .14], [.05, .17]], LAQUE, 8); M.tour(0, -1.6, 0, [[.05, 0], [.32, .04], [.32, .16]], LAQUE, 8); M.boite(0, -2.35, 0, .12, .8, .12, LAITON, 'xXzZ'); return M; },
  ciel(fin) { const M = new Modele(fin); M.tour(0, 0, 0, [[.75, 0], [1.05, .9], [1.1, 1.9], [.8, 2.5], [.05, 2.7]], PAPIER, 10); return M; },
};

const matVille = (mode = 0) => matiere({
  defines: { MODE: mode }, ombre: mode < 2,
  vert: /* glsl */`
    attribute vec3 aUV; attribute float aAO; attribute vec4 aVar; varying vec3 vP,vN,vU; varying float vE,vO,vS; varying vec4 vV;
    void main(){
      vec4 q=vec4(position,1.);
      vec3 org=vec3(instanceMatrix[3]);
      #if MODE==1
        float b=uTemps*.9+aVar.x*40.; float s=sin(b)*.05; q.y+=sin(b*.7)*.22; q.xy=mat2(cos(s),sin(s),-sin(s),cos(s))*q.xy;
      #elif MODE==2
        float b=uTemps*1.3+aVar.x*50.; float s=sin(b)*.10*(1.+uOrage); q.xy=mat2(cos(s),sin(s),-sin(s),cos(s))*q.xy;
      #endif
      vE=eveil(org.xz);
      #if MODE==3
        float cy=fract(aVar.x+uTemps*(.006+.004*aVar.y)); float g=smoothstep(0.,.02,cy)*(1.-smoothstep(.9,1.,cy))*smoothstep(.35,.9,vE);
        q.xyz*=g; vE*=g; vec4 p=instanceMatrix*q;
        p.xyz+=vec3(sin(uTemps*.21+aVar.x*60.)*14.+cy*70.,cy*330.,cos(uTemps*.17+aVar.y*60.)*14.-cy*50.);
      #else
        vec4 p=instanceMatrix*q;
      #endif
      vP=p.xyz; vN=mat3(instanceMatrix)*normal; vU=aUV; vV=aVar; vS=aAO; vO=onde(org.xz);
      gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`
    varying vec3 vP,vN,vU; varying float vE,vO,vS; varying vec4 vV;
    float hz(float x){ return fract(sin(x*91.17)*43758.5453); }
    void main(){
      float dc=distance(vP,cameraPosition);
      #if MODE==0
        if(dc<23.&&grain(gl_FragCoord.xy)>smoothstep(11.,23.,dc)) discard; // rien ne bouche la vue
      #endif
      float L=floor(vU.z+.5); vec2 u=vU.xy; if(L==2.||L==3.) u.y=1.-u.y; vec3 t=texture(uMatC,vec3(u,L)).rgb; float lu=dot(t,vec3(.33)); t*=t; vec3 q=texture(uMatN,vec3(u,L)).xyz;
      vec3 n=normalize(vN),T,B; repere(vP,u,n,T,B); float pres=(1.-smoothstep(140.,460.,dc))*(1.-uSimple); vec3 m=normalize(n+(T*(q.x*2.-1.)+B*(q.y*2.-1.))*pres*1.05); float ao=vS*mix(1.,q.z,.75*pres);
      if(L<.5) t*=mix(vec3(.85,1.,1.15),mix(vec3(.60,1.30,1.15),vec3(1.9,.92,.66),step(.72,vV.y)),step(.45,vV.y))*1.25;
      vec4 sa=texture(uBruit,vP.xz*.045+vP.y*.03); float us=smoothstep(.45,.75,sa.r); if(L!=2.&&L!=7.) t*=mix(1.12,.62,us); // patine, coulures, mousse
      if(L==4.||L<.5) t=mix(t,vec3(.045,.075,.026),smoothstep(.55,.78,sa.r+n.y*.12)*(L<.5?.45:.7));
      vec3 V=normalize(cameraPosition-vP), H=normalize(V+uSoleil); float mou=.22+.78*uOrage, bas=smoothstep(-1.,2.5,vP.y); t*=mix(1.,.80,uOrage)*mix(.5,1.,smoothstep(-.4,1.4,vP.y));
      float so=soleilVu(vP,n), nl=max(dot(m,uSoleil),0.); vec3 am=ambiance(m), la=lampes(vP,vE)*mix(1.,.10,smoothstep(.15,.65,n.y)*step(L,.5)); // les lanternes sont sous les toits
      vec3 col=t*(jourSoleil()*nl*so*1.6+am*1.65*ao*(.55+.45*bas)+la*.85*(.25+.75*ao)+feu(vP,m)*1.2);
      float nv=max(dot(m,V),0.), fr=pow(1.-nv,4.), li=(L<.5||L==5.||L==6.)?1.:L==4.?.4:.22; vec3 R=reflect(-V,m); vec3 en=ciel(vec3(R.x,abs(R.y),R.z)); if(L==6.) en*=vec3(1.5,1.0,.5);
      col+=(jourSoleil()*pow(max(dot(m,H),0.),mix(24.,90.,mou))*1.7*so*step(.001,nl)+en*(fr*.62+(L==6.?.22:.035))*ao+la*(fr*.55+.05))*mou*li;
      if(L==2.||L==7.){
        float vac=.88+.12*sin(uTemps*(5.+vV.x*4.)+vV.x*90.), al=vE*smoothstep(0.,.35,vE-vV.w*.55)*vac; vec3 ch=mix(vec3(1.,.47,.15),vec3(1.,.66,.33),vV.y);
        float pa=smoothstep(.30,.62,lu);
        #if MODE==0
          float id=floor(vU.x)+floor(vP.y/4.4)*7.+vV.x*53.+floor(dot(n.xz,vec2(3.,7.))); ch*=mix(.30,1.,step(.20,hz(id)));
          if(L==2.&&dc<260.&&uSimple<.5){ vec2 w=vec2(fract(vU.x),u.y); float px=.5+.26*sin(uTemps*.23*(hz(id+2.)+.4)+hz(id+4.)*40.), po=.012*sin(uTemps*1.7+id); vec2 e=w-vec2(px,.46+po); // quelqu'un derrière le papier
            float s=min(length(e*vec2(1.,1.15))-.075,max(length((e-vec2(0.,.36))*vec2(1.5,.72))-.20,-(e.y-.06))); ch*=mix(1.,mix(.30,1.,smoothstep(-.012,.05,s)),step(.62,hz(id+9.))); ch*=.72+.5*exp(-dot(w-vec2(.5,.4),w-vec2(.5,.4))*5.); }
        #endif
        col=mix(col,ch*mix(.05,1.,pa)*lu*lu*(L==7.?3.6:3.1),al*mix(.35,1.,pa)); }
      col+=vec3(1.5,.55,.16)*vO*(.2+lu)*1.4;
      gl_FragColor=vec4(brume(col,vP),1.);
    }`,
});
// Enseignes : caissons de papier peint à l'entrée des maisons du canal.
const matEnseigne = tex => matiere({ uniforms: { uEns: { value: tex } }, ombre: true,
  vert: `attribute vec4 aVar; varying vec3 vP,vN; varying vec2 vU; varying vec4 vV; varying float vE; void main(){ vec4 q=vec4(position,1.); float b=sin(uTemps*1.1+aVar.x*40.)*.035*(1.+uOrage); q.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*(q.xy-vec2(0.,2.6))+vec2(0.,2.6); vec4 p=instanceMatrix*q; vP=p.xyz; vN=normalize(mat3(instanceMatrix)*normal); vU=uv; vV=aVar; vE=eveil(p.xz); gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`uniform sampler2D uEns; varying vec3 vP,vN; varying vec2 vU; varying vec4 vV; varying float vE;
    void main(){ float i=floor(vV.x*7.999), lat=step(.5,abs(vU.x-.5)); vec2 u=vec2((clamp(vU.x,.02,.98)+i)/8.,clamp(vU.y,.005,.995)); vec4 t=texture(uEns,u); vec3 n=normalize(vN); vec3 b=t.rgb*t.rgb; if(lat>.5) b=vec3(.02,.012,.01);
      float v=vE*(.93+.07*sin(uTemps*9.+vV.y*50.)*step(.6,vV.y)); vec3 c=b*(jourSoleil()*max(dot(n,uSoleil),0.)*soleilVu(vP,n)+ambiance(n)*1.6+lampes(vP,vE))+b*(1.-lat)*v*2.3; gl_FragColor=vec4(brume(c,vP),1.); }` });

// ---------- plan d'urbanisme ----------
export const BRASIERS = [
  { nom: 'Le quai', x: 0, z: 505 }, { nom: 'La jetée', x: -300, z: 330 }, { nom: 'La vigie', x: 330, z: 560, pic: 1 },
  { nom: 'Les mille torii', x: -470, z: 175 }, { nom: 'Le sanctuaire', x: -800, z: -130 }, { nom: 'La pointe aux cerisiers', x: -700, z: -640 },
  { nom: 'La plage des crocs', x: 650, z: -372 }, { nom: 'Le grand croc', x: 730, z: -330, pic: 1 }, { nom: 'La dernière arche', x: 930, z: -706 },
];
export async function batirVille(scene, monde, souffle) {
  const ens = await texImage('img/ens.webp', 8); await souffle();
  const r = graine(2024), L = {}, lampions = [], cordes = [], lum = [], obstacles = [], toriis = [], enseignes = [];
  const ajout = (t, x, y, z, ry = 0, s = 1) => { (L[t] ||= []).push({ x, y, z, ry, s }); };
  const lampe = (x, y, z, f = 1, ray = 15, c = [1, .52, .2]) => lum.push([x, y, z, f, ray, c]);
  const bati = (t, x, y, z, ry, s, ray, h) => { ajout(t, x, y, z, ry, s); poserHauteur(x, z, ray * s, y + h * s); obstacles.push([x, z, ray * s]); };
  const guirlande = (a, b, fl, n) => { let p; for (let i = 0; i <= 14; i++) { const t = i / 14, q = [mel(a[0], b[0], t), mel(a[1], b[1], t) - fl * 4 * t * (1 - t), mel(a[2], b[2], t)]; if (p) cordes.push(p, q); p = q; }
    for (let i = 1; i < n; i++) { const t = i / n, x = mel(a[0], b[0], t), y = mel(a[1], b[1], t) - fl * 4 * t * (1 - t), z = mel(a[2], b[2], t); lampions.push([x, y, z, 1]); lampe(x, y - 1, z, .5, 13); } };

  // Le grand canal : deux files de maisons, on passe au milieu
  const types = [['maison', 8, 10.4], ['auberge', 9.5, 16], ['tourelle', 6.5, 20], ['maison', 8, 10.4]];
  const file = (x0, z0, x1, z1, cote, dec) => { const D = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / D, uz = (z1 - z0) / D; let d = 0, prec; const bords = [];
    while (d < D) { const [t, ray, h] = types[r() * 4 | 0], s = .95 + r() * .35, lg = (t === 'auberge' ? 19 : t === 'maison' ? 15 : 12) * s; d += lg / 2; const e = dec + r() * 3 + (t === 'auberge' ? 2 : 0), x = x0 + ux * d - uz * cote * e, z = z0 + uz * d + ux * cote * e;
      if (hauteur(x, z) < 5) { const y = Math.max(0, hauteur(x, z) - 1); bati(t, x, y, z, Math.atan2(-ux, -uz) + Math.PI / 2 * 1 + (cote > 0 ? 0 : Math.PI), s, ray, h); const av = e - 7.5 * s; bords.push([x0 + ux * d - uz * cote * av, y + (t === 'tourelle' ? 9 : 7.4) * s, z0 + uz * d + ux * cote * av]);
        for (const q of [-1, 1]) { const X = x0 + ux * (d + q * lg * .33) - uz * cote * (av - .4), Z = z0 + uz * (d + q * lg * .33) + ux * cote * (av - .4); lampions.push([X, y + 5.9 * s, Z, 1]); lampe(X, y + 4, Z, .75, 15); } lampe(x, y + 5, z, .55, 17); const X = x0 + ux * (d + lg * .46) - uz * cote * (av - .9), Z = z0 + uz * (d + lg * .46) + ux * cote * (av - .9); enseignes.push([X, y + 4.6 * s, Z, Math.atan2(-ux, -uz) + (r() - .5) * .12, .95 + r() * .5]); lampe(X, y + 5, Z, .55, 13, [[1, .30, .16], [.25, .85, .75], [1, .62, .22]][r() * 3 | 0]); }
      d += lg / 2 + 1.5 + r() * 5; prec = x; } return bords; };
  const g1 = file(0, 830, 0, 530, 1, 31), d1 = file(0, 830, 0, 530, -1, 31);
  for (let i = 0; i < Math.min(g1.length, d1.length); i++) guirlande(g1[i], d1[i], 3.4, 9);
  file(-62, 770, -62, 540, 1, 12); file(62, 790, 62, 520, -1, 12); await souffle();
  // l'anneau autour de l'île, et la rue de l'ouest
  for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283 + .08, q = 176 + r() * 26, x = Math.cos(a) * q, z = 300 + Math.sin(a) * q; if (Math.abs(x) < 38 && z > 300) continue; if (hauteur(x, z) > 3 || Math.hypot(x + 300, z - 330) < 45) continue; const [t, ray, h] = types[r() * 4 | 0], s = .85 + r() * .4; if (obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + ray * s)) continue; bati(t, x, 0, z, -a + Math.PI / 2, s, ray, h); lampe(x, 5, z, .9, 20); for (const w of [-4, 4]) { const X = x - Math.cos(a) * 7.5 * s - Math.sin(a) * w, Z = z - Math.sin(a) * 7.5 * s + Math.cos(a) * w; lampions.push([X, 5.9 * s, Z, 1]); } }
  // sur l'île : la pagode, le temple, des maisons à flanc
  bati('pagode', 0, hauteur(0, 300) + 1.5, 300, 0, 1.45, 12, 47); lampe(0, hauteur(0, 300) - 10, 300, 1.6, 55);
  bati('temple', -78, hauteur(-78, 345) + 3, 345, .5, 1, 15, 17); lampe(-78, hauteur(-78, 345) - 10, 345, 1.2, 34);
  for (let k = 0, e = 0; k < 34 && e < 700; e++) { const a = r() * 6.283, q = 50 + r() * 105, x = Math.cos(a) * q, z = 300 + Math.sin(a) * q, h = hauteur(x, z); if (h < 3 || Math.abs(x) < 11 && z > 330) continue; const [t, ray, H] = types[r() * 4 | 0], s = .72 + r() * .25; if (obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + ray * s + 1)) continue; bati(t, x, h - 1.5, z, -a + Math.PI / 2 + (r() - .5) * .5, s, ray, H); lampe(x, h + 3, z, 1, 20); k++; }
  for (let i = 0; i < 26; i++) { const z = 470 - i * 5; for (const s of [-1, 1]) { const h = hauteur(s * 7, z); if (h > 1) { ajout('toro', s * 7, h - .1, z, 0, 1); lampe(s * 7, h, z, .4, 9); } } }
  // ponts, barques, lanternes posées sur l'eau
  ajout('pont', 0, 0, 660, 0, 1.12); ajout('pont', 0, 0, 775, 0, 1.12); ajout('pont', -190, 0, 420, .9, 1); ajout('pont', 190, 0, 430, -.9, 1);
  for (let i = 0; i < 70; i++) { const pr = i < 26, x = pr ? (r() - .5) * 30 : (r() - .5) * 760, z = pr ? 520 + r() * 480 : 60 + r() * 900; if (hauteur(x, z) > -5 || obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + 7) || (Math.abs(x) < 7 && i % 3)) continue; ajout('barque', x, .1, z, r() * 6.28, 1 + r() * .35); lampe(x, 2, z, .6, 14); }
  // torii : la porte du large, l'allée des mille torii, la pointe
  const torii = (x, z, a, s, y = 0) => { ajout('torii', x, y, z, a, s); toriis.push({ x, y, z, a, s }); lampe(x, y + 3, z, .45, 24); for (const k of [-1, 1]) { const X = x + Math.cos(a) * 13 * s * k, Z = z - Math.sin(a) * 13 * s * k; for (let h = 0; h < 5; h++) monde.capsules.push({ x: X, y: y + 2 + h * 5 * s, z: Z, r: 2.2 * s }); lampions.push([X * .82 + x * .18, y + 18 * s, Z * .82 + z * .18, 1.9 * s]); lampe(X, y + 12, Z, .8, 24); } for (let k = -4; k <= 4; k++) monde.capsules.push({ x: x + Math.cos(a) * 4 * k * s, y: y + 23.6 * s, z: z - Math.sin(a) * 4 * k * s, r: 2.6 * s }); };
  torii(0, 945, 0, 1.25);
  for (let i = 0; i < 10; i++) { const t = i / 9, x = mel(-318, -580, t) + Math.sin(t * 3.4) * 34, z = mel(300, 60, t) + Math.sin(t * 3.4) * 26; if (Math.hypot(x + 470, z - 175) < 22) continue; const t2 = t + .02, dx = mel(-318, -580, t2) + Math.sin(t2 * 3.4) * 34 - x, dz = mel(300, 60, t2) + Math.sin(t2 * 3.4) * 26 - z; if (i) torii(x, z, Math.atan2(dx, dz), .92); }
  torii(-560, -545, .95, 1.05); torii(-640, -600, .95, 1.05); torii(395, -205, .75 + Math.PI, 1.05); await souffle();
  // le sanctuaire de la colline : allée de petits torii et lanternes
  const by = hauteur(-800, -130);
  bati('temple', -838, hauteur(-838, -160) + 4, -160, 1.1, 1.15, 15, 18); lampe(-838, by, -160, 1.4, 45);
  bati('pagode', -745, hauteur(-745, -195) + 1, -195, .4, .85, 12, 47); lampe(-745, by, -195, 1.2, 38);
  for (let i = 0; i < 46; i++) { const t = i / 45, a = 1.2 - t * 4.4, q = 300 * (1 - t) + 34, x = -800 + Math.cos(a) * q, z = -130 + Math.sin(a) * q, h = hauteur(x, z); if (h < 2) continue; const ta = Math.atan2(-Math.sin(a) * -1, Math.cos(a) * -1); if (i % 2) ajout('torii', x, h - .4, z, ta, .24 + .08 * t); const X = x + Math.cos(a) * 6, Z = z + Math.sin(a) * 6; ajout('toro', X, hauteur(X, Z) - .1, Z, a, 1.25); lampe(x, h + 2, z, 1, 17); }
  for (let k = 0, e = 0; k < 18 && e < 500; e++) { const a = r() * 6.283, q = 200 + r() * 190, x = -800 + Math.cos(a) * q, z = -130 + Math.sin(a) * q, h = hauteur(x, z); if (h < 2 || h > 60) continue; const [t, ray, H] = types[r() * 4 | 0], s = .85 + r() * .25; if (obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + ray * s + 8)) continue; bati(t, x, h - 1.5, z, -a + Math.PI / 2, s, ray, H); lampe(x, h + 3, z, 1.2, 26); k++; }
  // les crocs : ermitages accrochés au sommet des pics, lanternes du défilé
  for (const p of monde.pics) { if (p.h > 250 || p.h < 90 || Math.hypot(p.x, p.z) > 1300 || (p.x === 330) || r() < .45) continue; const x = p.an.at(-1)[0][0], z = p.an.at(-1)[0][2]; ajout(p.R > 40 ? 'temple' : 'tourelle', x, p.haut - 1, z, r() * 6, p.R > 40 ? .8 : 1.05); poserHauteur(x, z, 9, p.haut + 14); lampe(x, p.haut + 4, z, 2, 42); }
  for (let i = 0; i < 130; i++) { const zo = i < 64 ? [650, -430, 380] : [-60, 300, 560], x = zo[0] + (r() - .5) * 2 * zo[2], z = zo[1] + (r() - .5) * 2 * zo[2]; if (hauteur(x, z) > -4 || obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + 3)) continue; lampions.push([x, 2.3, z, 1.35]); lampe(x, 1, z, .8, 18); }
  // brasiers
  for (const b of BRASIERS) { let h = hauteur(b.x, b.z); if (b.pic) { const p = monde.pics.find(q => q.x === b.x && q.z === b.z), c = p.an.at(-1)[0]; b.x = c[0]; b.z = c[2]; h = p.haut; } b.y = b.pic ? h : Math.max(1.5, h); if (b.nom === 'Le sanctuaire') b.y += 1; ajout('brasier', b.x, b.y, b.z, 0, 1.25); lampe(b.x, b.y + 6, b.z, 2.6, 60, [1, .45, .14]); poserHauteur(b.x, b.z, 6, b.y + 6); }
  // ciel
  for (let i = 0; i < 420; i++) { const b = BRASIERS[i % 9], a = r() * 6.283, q = 20 + r() * 210; ajout('ciel', b.x + Math.cos(a) * q, Math.max(4, b.pic ? b.y - 60 : 4), b.z + Math.sin(a) * q, r() * 6, 1.1 + r() * .9); }
  await souffle();

  const mats = [matVille(0), matVille(1), matVille(2), matVille(3)], o = new THREE.Object3D, inst = {};
  L.lampion = lampions.map(([x, y, z, s]) => ({ x, y, z, ry: 0, s }));
  const FINES = ['maison', 'auberge', 'tourelle', 'pagode', 'temple'];
  for (const [t, l] of Object.entries(L)) {
    const deux = FINES.includes(t), mode = t === 'barque' ? 1 : t === 'lampion' ? 2 : t === 'ciel' ? 3 : 0, cases = new Map, cote = deux ? 170 : 420;
    const G = (deux ? [1, 0] : [1]).map(f => { const g = PIECES[t](f).geo(), n = g.attributes.position.count, k = OCC[t + f] && new Uint8Array(oct(OCC[t + f])), a = k && k.length === n ? k : new Uint8Array(n).fill(255); g.setAttribute('aAO', new THREE.BufferAttribute(a, 1, true)); return g; });
    for (const q of l) { const k = t === 'ciel' ? 0 : Math.floor(q.x / cote) * 100 + Math.floor(q.z / cote); (cases.get(k) || cases.set(k, []).get(k)).push(q); } // par quartiers, pour ne dessiner que le visible
    for (const lot of cases.values()) {
      const v = new Float32Array(lot.length * 4), M = []; lot.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.y = q.ry; o.scale.setScalar(q.s); o.updateMatrix(); M.push(o.matrix.clone()); v.set([r(), r(), 1, r()], i * 4); });
      const ms = G.map((g0, f) => { const g = new THREE.BufferGeometry; g.index = g0.index; for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); g.setAttribute('aVar', new THREE.InstancedBufferAttribute(v, 4));
        const m = new THREE.InstancedMesh(g, mats[mode], lot.length); M.forEach((x, i) => m.setMatrixAt(i, x)); m.name = t; m.matrixAutoUpdate = false; m.computeBoundingSphere(); m.boundingSphere.radius += 6; m.frustumCulled = t !== 'ciel'; scene.add(m); (inst[t] ||= []).push(m);
        if (mode < 2) ombreur(m, t === 'toro' || t === 'barque' ? VUE | OMB_A : 1 | OMB_A | OMB_B); else if (t === 'ciel') m.layers.set(1); return m; });
      if (deux) (inst.doubles ||= []).push({ fin: ms[0], gros: ms[1], c: ms[0].boundingSphere }); // de près, la version détaillée ; ailleurs et dans le reflet, la simple
      if (t === 'toro' || t === 'lampion' || t === 'barque') (inst.petits ||= []).push({ m: ms[0], c: ms[0].boundingSphere, d: t === 'toro' ? 380 : t === 'barque' ? 800 : 1000, k: ms[0].layers.mask });
    }
    await souffle();
  }
  { const g = new THREE.BoxGeometry(1.25, 5, .3), u = g.attributes.uv.array; for (let i = 0; i < 24; i++) { const f = i / 4 | 0; if (f < 4) u[i * 2] = 2; else if (f === 5) {} u[i * 2 + 1] = 1 - u[i * 2 + 1]; }
    const m = new THREE.InstancedMesh(g, matEnseigne(ens), enseignes.length), v = new Float32Array(enseignes.length * 4); enseignes.forEach(([x, y, z, a, s], i) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); v.set([r(), r(), 0, 0], i * 4); }); g.setAttribute('aVar', new THREE.InstancedBufferAttribute(v, 4)); m.name = 'enseignes'; m.matrixAutoUpdate = false; m.computeBoundingSphere(); scene.add(ombreur(m, 1 | OMB_A)); }
  // cordes des guirlandes : deux rubans croisés
  { const p = [], ix = []; for (let i = 0; i < cordes.length; i += 2) { const a = cordes[i], b = cordes[i + 1]; for (const [x, y] of [[0, .05], [.05, 0]]) { const k = p.length / 3; p.push(a[0], a[1] - y, a[2] - x, a[0], a[1] + y, a[2] + x, b[0], b[1] - y, b[2] - x, b[0], b[1] + y, b[2] + x); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, matiere({ side: THREE.DoubleSide, vert: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, frag: `varying vec3 vP; void main(){ gl_FragColor=vec4(brume(vec3(.03,.025,.025),vP),1.); }` })); m.layers.set(1); scene.add(m); }
  nappeLumiere(lum);
  const maj = c => { for (const q of inst.doubles) { const d = q.c.center.distanceTo(c) - q.c.radius, p = d < 150; if (q.p === p) continue; q.p = p; q.fin.layers.mask = p ? VUE | OMB_A : 0; q.gros.layers.mask = p ? REFL | OMB_B : 1 | OMB_A | OMB_B; } };
  return { inst, toriis, obstacles, lum, maj };
}

// Des centaines de lanternes, une seule texture : l'éclairage du sol est peint une fois pour toutes.
function nappeLumiere(lum) {
  const N = 1024, a = new Float32Array(N * N * 3), hy = new Float32Array(N * N), po = new Float32Array(N * N), k = N / TAILLE;
  for (const [x, y, z, f, ray, c] of lum) {
    const cx = (x + TAILLE / 2) * k, cz = (z + TAILLE / 2) * k, R = Math.ceil(ray * k * 1.6);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const X = Math.round(cx) + i, Z = Math.round(cz) + j; if (X < 0 || Z < 0 || X >= N || Z >= N) continue;
      const d = Math.hypot(X - cx + .5, Z - cz + .5) / k / ray, w = f * Math.pow(Math.max(0, 1 - d / 1.6), 2.4); if (w <= 0) continue;
      const q = Z * N + X; a[q * 3] += w * c[0]; a[q * 3 + 1] += w * c[1]; a[q * 3 + 2] += w * c[2]; hy[q] += w * y; po[q] += w;
    }
  }
  const d = new Uint8Array(N * N * 4);
  for (let q = 0; q < N * N; q++) { for (let c = 0; c < 3; c++) d[q * 4 + c] = Math.min(255, Math.sqrt(a[q * 3 + c] / 2.4) * 255); d[q * 4 + 3] = po[q] ? serre(hy[q] / po[q] / 420, 0, 1) * 255 : 0; }
  const t = new THREE.DataTexture(d, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uLampes.value = t;
}
