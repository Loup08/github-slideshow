// Les bâtiments sont solides : murs, planchers, garde-corps et toits, dans le repère de chaque pièce (voir PIECES dans decor.js).
import { batis } from './decor.js';
import { serre } from './commun.js';
import { heurterRoche } from './sousbois.js';
import DEDANS from './interieurs.js';

// Boîte : centre x, z, demi-largeurs, bas, haut. g : 1 plancher où l'on monte tout seul, 2 petit obstacle (la caméra passe au travers).
const bo = (x, z, a, d, y0, y1, g = 0) => ({ x, z, a, d, y0, y1, g });
// Toit : base w × d à la hauteur y, sommet tw × td, hauteur h. Mêmes nombres que Modele.toit.
const toit = (y, w, d, tw, td, h) => ({ x: 0, z: 0, a: w / 2, d: d / 2, y0: y - .3, y1: y + h, g: 0, t: 1, y, h, tw: tw / 2, td: td / 2 });
const mur = (w, d, y, h) => ({ ...bo(0, 0, w / 2 + .15, d / 2 + .15, y - .5, y + h), m: 1 });
export const PORTE = (w) => { const n = Math.round(w / 2.2); let g = 9; for (let i = 0; i <= n; i++) { const x = Math.abs(-w / 2 + i * w / n); if (x > 1.9) g = Math.min(g, x); } return g; }; // demi-ouverture du garde-corps
const garde = (w, d, y, porte = 0) => { const h = y + 1.1, e = .1, g = porte ? PORTE(w) : 0, l = (w / 2 - g) / 2; return [bo(0, -d / 2, w / 2, e, y, h, 2), bo(-w / 2, 0, e, d / 2, y, h, 2), bo(w / 2, 0, e, d / 2, y, h, 2), ...(porte ? [bo(-g - l, d / 2, l, e, y, h, 2), bo(g + l, d / 2, l, e, y, h, 2)] : [bo(0, d / 2, w / 2, e, y, h, 2)])]; };
const bazar = (w, d, y) => [bo(w / 2 + 1.05, d / 2 - 1, .5, 1.1, y, y + 1.1, 2), bo(-w / 2 - .95, d / 2 - 1.5, .5, 1.2, y, y + 1.1, 2)];
const sol = (w, d, y, bas) => bo(0, 0, w / 2, d / 2, bas, y, 1);
const etages = () => { const l = []; let y = 3.2, w = 15; for (let i = 0; i < 5; i++) { l.push(mur(w, w, y, 5.2), toit(y + 4.9, w + 8.5, w + 8.5, i < 4 ? w - 1.5 : .5, i < 4 ? w - 1.5 : .5, i < 4 ? 2.7 : 6)); y += 7.4; w -= 1.7; } return l; };
// Pièces où l'on entre : largeur, profondeur, sol, hauteur, demi-porte, hauteur de porte (mêmes nombres que atelier/interieurs.py).
const cr = (w, d, y, h, porte, haut) => ({ w, d, y, h, porte, haut });
export const CREUX = { maison: cr(10, 8, 2.4, 4, 1.35, 3.3), auberge: cr(14, 10, 2.4, 4.2, 1.35, 3.3), tourelle: cr(8, 8, 2.4, 4, 1.35, 3.3), pagode: cr(15, 15, 3.2, 5.2, 1.9, 3.9), temple: cr(21, 13, 2, 6, 1.9, 3.9) };
const piece = t => { const { w, d, y, h, porte: g, haut } = CREUX[t], a = w / 2, b = d / 2, e = .14, l = (a - g) / 2, m = q => ({ ...q, m: 1 }), bas = y - .5, H = y + h;
  return [m(bo(-a + .02, 0, e, b + .1, bas, H)), m(bo(a - .02, 0, e, b + .1, bas, H)), m(bo(0, -b + .02, a + .1, e, bas, H)), m(bo(-g - l, b - .02, l, e, bas, H)), m(bo(g + l, b - .02, l, e, bas, H)), bo(0, b, g, e, y + haut, H), bo(0, 0, a, b, H - .1, H + .4), ...DEDANS[t].chocs.map(q => bo(...q, 2))]; };
const perron = (z, y, n, l = 1.8, p = .9) => Array.from({ length: n }, (_, i) => bo(0, z + (i + .5) * p, l, p / 2, -6, y - .48 * (i + 1), 1));
export const SOLIDES = {
  maison: [sol(14, 12, 2.4, 1.6), ...perron(6, 2.4, 9), ...garde(13.4, 11.4, 2.4, 1), ...piece('maison'), ...bazar(10, 8, 2.4), toit(6.1, 14, 12, 7, 0, 4.4)],
  auberge: [sol(18, 14, 2.4, 1.6), ...perron(7, 2.4, 9), ...garde(17.4, 13.4, 2.4, 1), ...piece('auberge'), ...bazar(14, 10, 2.4), toit(6.3, 18.5, 14.5, 12.4, 8.4, 2), ...garde(13, 9, 8.1), mur(11, 7, 8, 3.8), toit(11.5, 15.5, 11.5, 7.5, 0, 4.4)],
  tourelle: [sol(11, 11, 2.4, 1.6), ...perron(5.5, 2.4, 9), ...piece('tourelle'), ...bazar(8, 8, 2.4), toit(6.1, 12, 12, 7, 7, 1.8), mur(6.6, 6.6, 7.6, 3.8), toit(11.1, 10.6, 10.6, 5.6, 5.6, 1.8), mur(5.2, 5.2, 12.6, 3.6), toit(15.9, 9.4, 9.4, .4, .4, 4.2)],
  pagode: [sol(27, 27, 2, -5), sol(23, 23, 3.2, 1.5), ...perron(13.5, 2, 8, 2.6), ...perron(11.5, 3.2, 2, 2.6, .8), ...garde(22, 22, 3.2, 1), ...piece('pagode'), ...etages().slice(1)],
  temple: [sol(30, 22, 2, -9), ...[0, 1, 2, 3, 4].map(i => bo(0, 13.4 - i * 1.1, 4.5, 1.1, -9, -2 + i, 1)), ...garde(28, 20, 2, 1), ...piece('temple'), ...[0, 1, 2, 3, 4, 5].flatMap(i => [-8, 8].map(z => bo(-11.5 + i * 4.6, z, .42, .42, 2, 8, 2))), toit(7.8, 31, 23, 19, 10, 3.2), toit(12, 23.5, 15, 13, 0, 6.2)],
  torii: [-13, 13].map(x => bo(x, 0, 1.6, 1.6, -8, 26.5)).concat([bo(0, 0, 21, 1.3, 25.2, 28.4), bo(0, 0, 16.5, .65, 18.5, 20.5)]),
  brasier: [sol(13, 13, 1, -10), sol(9.5, 9.5, 2.3, 1), sol(6.5, 6.5, 3.5, 2.3), bo(0, 0, 2.9, 2.9, 3.5, 11), ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => bo(x * 5.4, z * 5.4, .7, .7, 1, 4.6))],
  toro: [bo(0, 0, .8, .8, -1, .5), bo(0, 0, .45, .45, .5, 2.3), bo(0, 0, .8, .8, 2.3, 4.2)],
  barque: [bo(0, 0, 1.05, 4.4, -.5, .2, 1)],
};
for (const t in SOLIDES) SOLIDES[t].R = Math.max(...SOLIDES[t].map(q => Math.hypot(Math.abs(q.x) + q.a, Math.abs(q.z) + q.d)));

// Hauteur du dessus d'une pièce au point local (x, z).
function dessus(q, x, z) { if (!q.t) return q.y1; const t = serre(Math.min((q.a - Math.abs(x - q.x)) / Math.max(q.a - q.tw, .01), (q.d - Math.abs(z - q.z)) / Math.max(q.d - q.td, .01)), 0, 1); return q.y + .1 + q.h * (t * .42 + t * t * .58); }

// Sort un corps (pieds en p, rayon r, taille h) des bâtiments. Rend 0 : rien, 1 : posé dessus, 2 : contre un mur, plus la normale et le bâtiment dans CHOC.
export const CHOC = { x: 0, z: 0, b: null, mur: false, plafond: false, appui: 1 };
export function heurter(p, r, h, vy, dt, monte = true, liste = batis) { let etat = 0; CHOC.b = null; CHOC.mur = CHOC.plafond = false; CHOC.appui = 1;
  for (const b of liste) { const S = SOLIDES[b.t]; if (!S) continue; const s = b.s, D = S.R * s + r, dx = p.x - b.x, dz = p.z - b.z; if (dx > D || dx < -D || dz > D || dz < -D) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry);
    for (const q of S) { const y0 = b.y + q.y0 * b.pousse * s; if (p.y + h <= y0) continue; if (p.y >= b.y + q.y1 * b.pousse * s + .12) continue;
      const ex = p.x - b.x, ez = p.z - b.z, x = (c * ex - n * ez) - q.x * s, z = (n * ex + c * ez) - q.z * s, a = q.a * s, d = q.d * s, ox = a + r - Math.abs(x), oz = d + r - Math.abs(z); if (ox <= 0 || oz <= 0) continue;
      const cx = Math.abs(x) - a, cz = Math.abs(z) - d; if (cx > 0 && cz > 0 && cx * cx + cz * cz >= r * r) continue; // coins arrondis
      const haut = b.y + dessus(q, x / s + q.x, z / s + q.z) * b.pousse * s, sous = haut - p.y; if (sous <= -.12) continue;
      const dedans = q.t || q.g === 1 || cx < r * .85 && cz < r * .85; // assez au-dessus de la pièce pour y tenir
      if (sous <= 0) { if (vy <= 0 && dedans) { p.y = haut; etat |= 1; if (q.g !== 1) CHOC.appui = 0; } continue; }
      if (monte && dedans && vy <= .5 && sous < (q.g === 1 ? .85 : q.t ? .7 : .32) * Math.max(1, h / 1.8)) { p.y += Math.min(sous, dt * 7 + Math.max(0, -vy * dt)); etat |= 1; if (q.g !== 1) CHOC.appui = 0; continue; }
      if (vy > 0 && p.y < y0 && p.y + h - y0 < Math.max(.6, vy * dt * 2)) { p.y = y0 - h; CHOC.plafond = true; continue; }
      let mx = 0, mz = 0; if (cx > 0 && cz > 0) { const l = Math.hypot(cx, cz), k = (r - l) / l; mx = Math.sign(x) * cx * k; mz = Math.sign(z) * cz * k; } else if (ox < oz) mx = (x < 0 ? -1 : 1) * ox; else mz = (z < 0 ? -1 : 1) * oz;
      const l = Math.hypot(mx, mz) || 1, k = Math.min(1, .55 / l); mx *= k; mz *= k; // si une maison pousse sur quelqu'un, il en sort en douceur
      const wx = c * mx + n * mz, wz = -n * mx + c * mz; p.x += wx; p.z += wz; const w = Math.hypot(wx, wz) || 1; CHOC.x = wx / w; CHOC.z = wz / w; CHOC.b = b; CHOC.mur ||= !!q.m; etat |= 2; } }
  if (r < 2.5) etat |= heurterRoche(p, r, h, vy, dt, CHOC); return etat; }

// Le point est-il dans un bâtiment (marge r) ? Les planchers comptent si plancher est vrai.
export function dansBati(px, py, pz, r = 0, plancher = false) { for (const b of batis) { const S = SOLIDES[b.t]; if (!S) continue; const s = b.s, D = S.R * s + r, ex = px - b.x, ez = pz - b.z; if (ex > D || ex < -D || ez > D || ez < -D) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry), x = (c * ex - n * ez) / s, z = (n * ex + c * ez) / s, y = (py - b.y) / s, m = r / s;
    for (const q of S) if ((plancher || q.g !== 1) && Math.abs(x - q.x) < q.a + m && Math.abs(z - q.z) < q.d + m && y > q.y0 - m && y < dessus(q, x, z) + m) return b; } return null; }

// Dans quelle pièce est ce point ? (le bâtiment, ou rien)
// la pièce la plus proche, pour l'herbe et la vue en coupe
export function pieceProche(p, v, w) { let m = 40, b = null; for (const a of batis) if (CREUX[a.t]) { const d = Math.hypot(a.x - p.x, a.z - p.z) - a.r; if (d < m) { m = d; b = a; } } if (!b) { v.set(-1, 0, 0, 0); return; } const q = CREUX[b.t]; v.set(b.a, b.y + (q.y + q.h - .12) * b.s, (q.w / 2 + 1.6) * b.s, (q.d / 2 + 1.6) * b.s); w.set(b.x, b.z, Math.cos(b.ry), Math.sin(b.ry)); }
export function dansPiece(p) { for (const b of batis) { const q = CREUX[b.t]; if (!q || b.pousse < 1) continue; const s = b.s, ex = p.x - b.x, ez = p.z - b.z; if (Math.abs(ex) > 13 || Math.abs(ez) > 13) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry), y = (p.y - b.y) / s; if (y > q.y - .6 && y < q.y + q.h && Math.abs(c * ex - n * ez) / s < q.w / 2 && Math.abs(n * ex + c * ez) / s < q.d / 2) return b; } return null; }

// Première rencontre d'un rayon (direction unitaire) avec un mur ou un toit ; max s'il n'y en a pas.
export function rayonBati(ox, oy, oz, dx, dy, dz, max, sauf) { let m = max; for (const b of batis) { const S = SOLIDES[b.t]; if (!S || b === sauf) continue; const s = b.s, ex = ox - b.x, ez = oz - b.z, R = S.R * s, w = -(ex * dx + ez * dz), D2 = ex * ex + ez * ez; if (D2 > (m + R) * (m + R) || w < -R) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry), O = [(c * ex - n * ez) / s, (oy - b.y) / s, (n * ex + c * ez) / s], V = [(c * dx - n * dz) / s, dy / s, (n * dx + c * dz) / s];
    for (const q of S) for (let f = q.t ? 1 : 0; f >= 0; f--) { if (q.g) break; const a = f ? (q.a + q.tw) / 2 : q.a, d = f ? (q.d + q.td) / 2 : q.d, L = [q.x - a, q.y0, q.z - d], H = [q.x + a, q.t ? q.y + q.h * (f ? .6 : .2) : q.y1, q.z + d]; let t0 = -1e9, t1 = 1e9; for (let i = 0; i < 3; i++) { if (Math.abs(V[i]) < 1e-7) { if (O[i] < L[i] || O[i] > H[i]) { t0 = 1e9; break; } continue; } const u = (L[i] - O[i]) / V[i], v = (H[i] - O[i]) / V[i]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 > 0 && t0 < t1 && t0 < m) m = t0; } } return m; }
