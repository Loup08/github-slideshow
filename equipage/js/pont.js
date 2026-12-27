// Où l'on marche : pont, coupées, plancher ajouté, passerelle, quai et île. Repère du vaisseau : proue vers -z, tribord vers +x.
import { marche, bute, LARGE } from './ile.js';
const YS = [-10.2, -8.5, -6, -3, 0, 3, 5.5, 7.5, 9, 10.2, 10.9], WS = [2.45, 2.85, 3.25, 3.55, 3.65, 3.5, 3.05, 2.35, 1.55, .72, .10], H = Math.hypot;
export function largeur(z) { const y = -z; if (y <= YS[0] || y >= YS[10]) return 0; let i = 0; while (y > YS[i + 1]) i++; return WS[i] + (WS[i + 1] - WS[i]) * (y - YS[i]) / (YS[i + 1] - YS[i]); }
const RONDS = [[0, 4.35, 1.02], [0, 6.42, .33], [.62, 6.35, .24], [0, -7.9, .46], [2.75, -3.95, .44], [2.05, -4.35, .42], [-2.5, 8.9, .44], [2.55, 8.8, .44], [1.9, 9.45, .44], [2.95, -3.2, .2], [2.72, -2.98, .2], [-1.45, 3.75, .24], [-2.95, 2.3, .3], [-2.9, -1.35, .2], [1.3, -9, .28], [-2.6, 7.4, .26]];
const BOITES = [[-2.85, -1.27, -3.18, -1.82], [-3.05, -2.4, -4.8, -3.6], [2.5, 3.2, 1.2, 2.0], [-2.1, -1.5, 8.75, 9.95], [1.67, 1.77, 3.2, 5.1], [-1.77, -1.67, 3.2, 5.1], [2.62, 3.3, -2.62, -1.08]];
const ESC = x => Math.abs(Math.abs(x) - 2.35) < .60;
export const DALLE = 1.6, BX = 3.75, NC = 4, ET = 2;        // ce qu'on bâtit : côté s (±1), colonne c (0…3), rang r (-3…2), un étage tous les 2 m
export const monde = { quai: null, dalles: new Set(), hauts: new Set(), toits: new Set(), esc: new Map(), murs: [], bords: new Set(), objets: [] };     // rempli par les règles
export const cleBord = (x, z, n) => Math.round(x * 10) + ',' + Math.round(z * 10) + ',' + n;
export const tuile = (x, z) => { const a = Math.abs(x); return a < BX - .02 || a > BX + NC * DALLE + .02 ? null : cle(Math.sign(x), Math.min(NC - 1, Math.max(0, Math.floor((a - BX) / DALLE))), Math.floor(z / DALLE + .5)); };
export const cle = (s, c, r) => s + ',' + c + ',' + r, centre = (s, c, r) => [s * (BX + (c + .5) * DALLE), r * DALLE];
export const avancee = s => { let c = 0; while (monde.dalles.has(cle(s, c, 0))) c++; return BX + c * DALLE; };    // bord du plancher au droit de la coupée
export const versIle = (x, z) => { const { ile, s } = monde.quai; return s > 0 ? [ile.D - x, -z] : [ile.D + x, z]; };
export const depuisIle = (lx, lz) => { const { ile, s } = monde.quai; return s > 0 ? [ile.D - lx, -lz] : [lx - ile.D, lz]; };
function bord(x, z) { if (z >= 5.02) return 1.5; if (ESC(x) && z > 3.35) return Math.min(1.5, (z - 3.35) / 1.6 * 1.5); if (z <= -5.02) return .78; if (Math.abs(x) < .85 && z < -4.25) return Math.min(.78, (-4.25 - z) / .75 * .78); return .03; }
/** hauteur sous un point, null s'il n'y a rien */
export function sol(x, z, h = 0) {
  const a = Math.abs(x); if (z < 9.95 && z > -9.6 && a < largeur(z) - .28) return bord(x, z); if (Math.abs(z) < .92 && a < BX + .02) return .03; const s = Math.sign(x);
  const k = tuile(x, z); if (k) { const e = monde.esc.get(k); if (e) return .03 + ET * Math.min(1, Math.max(0, ((x - e.x) * e.dx + (z - e.z) * e.dz) / (2 * DALLE) + .5)); if (h > ET - .8 && monde.hauts.has(k)) return ET + .03; if (monde.dalles.has(k)) return .03; }
  const q = monde.quai; if (q) { if (s === q.s && Math.abs(z) < .56 && a > BX - .1 && a < LARGE - 4.6) return .035; const [u, v] = versIle(x, z); return marche(q.ile, u, v); } return null;
}
export const hauteur = (x, z, h = 0) => sol(x, z, h) ?? .03;
/** le sol, ou le dessus d'un meuble bas sur lequel on est monté */
export function appui(x, z, h) { let m = sol(x, z, h); if (m === null) return null; for (const o of monde.objets) if (o.H && (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + .06) ** 2) { const t = o.h + o.H; if (t <= h + .14 && t > m) m = t; } return m; }
export const plafond = (x, z, h) => { const k = tuile(x, z); return k && h < ET - .8 && (monde.hauts.has(k) || monde.toits.has(k)) ? ET - .1 : 99; };
export const abri = (x, z, h) => plafond(x, z, h) < 9;
const coque = (x, z, r) => {
  if (z > 9.95 - r || z < -9.6) return false; if (Math.abs(z - 5) < .12 + r * .6 && !ESC(x)) return false; if (Math.abs(z + 5) < .12 + r * .6 && Math.abs(x) > .85) return false;
  for (const [a, b, q] of RONDS) if ((x - a) ** 2 + (z - b) ** 2 < (q + r) ** 2) return false; for (const [a, b, c, d] of BOITES) if (x > a - r && x < b + r && z > c - r && z < d + r) return false; return true;
};
export const aBord = (x, z) => Math.abs(x) < largeur(z) || Math.abs(x) < BX + NC * DALLE && Math.abs(z) < 5 && !(monde.quai && Math.sign(x) === monde.quai.s && Math.abs(x) > avancee(monde.quai.s));
export function libre(x, z, r = .24, nu = false, y = 0) {
  const a = Math.abs(x), h = sol(x, z, y); if (h === null) return false;
  if (a < largeur(z) - .28 - r) { if (!coque(x, z, r)) return false; }
  else if (a < 13) { if (a < largeur(z) && !coque(x, z, r)) return false; for (let k = 0; k < 8; k++) if (sol(x + Math.sin(k * .7854) * r, z + Math.cos(k * .7854) * r, y) === null) return false; }
  if (!nu) for (const o of monde.objets) { if (o.H && o.h + o.H <= y + .14 || o.h > y + 1.2 || y > o.h + 2) continue; if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + r) ** 2) return false; }
  if (a > 3) for (const m of monde.murs) { if (y + 1.1 < m.h0 || y > m.h1 - .1) continue; const p = Math.abs(m.ax ? x - m.x : z - m.z), l = Math.abs(m.ax ? z - m.z : x - m.x); if (p < r * .8 + .05 && l < m.l + r * .3 && !(m.porte && l < .5 - r * .55)) return false; }
  if (monde.quai && a > 11) { const [u, v] = versIle(x, z); if (bute(monde.quai.ile, u, v, r * .8)) return false; } return true;
}
export const POSTES = { barre: { x: 0, z: 7.18, cap: Math.PI }, canon: { x: 0, z: -6.62, cap: Math.PI }, foyer: { x: 0, z: 2.95, cap: 0 }, charbon: { x: -.92, z: -2.5, cap: -Math.PI / 2 }, etabli: { x: 2.25, z: -1.85, cap: Math.PI / 2 } };
export const FRAGILES = [[1.7, -.2], [-1.5, .3], [1.2, -3.3], [-.4, -1.2], [1.6, 2.1], [-2.0, 2.4], [.3, 1.2], [-1.2, -6.2], [1.3, -6.4], [-1.5, 7.6], [1.7, 7.4], [1.5, -1.6]];
export const NOEUDS = [[0, 7.7], [-2.35, 5.6], [2.35, 5.6], [-2.2, 2.9], [2.2, 2.9], [0, 2.7], [0, 0], [-.7, -2.5], [0, -3.7], [0, -5.7], [-1.0, -7.0], [1.0, -7.0], [1.6, .6], [-1.6, .9], [-1.2, 6.6], [1.4, 6.9], [1.4, -1.8], [-1.2, 5.75], [1.2, 5.75], [2.9, 0], [-2.9, 0]];
const passe = (a, b) => { const n = Math.ceil(H(a[0] - b[0], a[1] - b[1]) / .15); for (let i = 0; i <= n; i++) { const t = n ? i / n : 0, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (Math.abs(x) > 3.1 || !libre(x, z, .2, true)) return false; } return true; };
const LIENS = NOEUDS.map((a, i) => NOEUDS.map((b, j) => i !== j && passe(a, b) ? H(a[0] - b[0], a[1] - b[1]) : 0)); export const reseau = { LIENS, passe };
function interne(a, b) {
  if (passe(a, b)) return [b]; const n = NOEUDS.length, D = Array(n).fill(1e9), P = Array(n).fill(-1), F = Array(n).fill(0); NOEUDS.forEach((q, i) => { if (passe(a, q)) D[i] = H(a[0] - q[0], a[1] - q[1]); }); if (D.every(d => d > 1e8)) { let k = 0; NOEUDS.forEach((q, i) => { if (H(a[0] - q[0], a[1] - q[1]) < H(a[0] - NOEUDS[k][0], a[1] - NOEUDS[k][1])) k = i; }); D[k] = 0; }
  for (; ;) { let k = -1; for (let i = 0; i < n; i++) if (!F[i] && D[i] < 1e8 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; F[k] = 1; for (let j = 0; j < n; j++) if (LIENS[k][j] && D[k] + LIENS[k][j] < D[j]) { D[j] = D[k] + LIENS[k][j]; P[j] = k; } }
  let f = -1, m = 1e9; NOEUDS.forEach((q, i) => { const d = D[i] + H(b[0] - q[0], b[1] - q[1]); if (D[i] < 1e8 && d < m && passe(q, b)) { m = d; f = i; } }); if (f < 0) return [b]; const L = [b]; while (f >= 0) { L.unshift(NOEUDS[f]); f = P[f]; } return L;
}
/** points à suivre pour aller de a à b, y compris du pont à l'île et retour */
export function chemin(a, b) {
  const da = Math.abs(a[0]) < 3.2, db = Math.abs(b[0]) < 3.2; if (da && db) return interne(a, b); const s = Math.sign(da ? b[0] : a[0]), T = [[s * 2.9, 0], [s * 4.2, 0], [s * 11.2, 0], [s * 16, 0], [s * 20, 0]], loin = q => Math.abs(q[0]) > 13;
  if (!da && !db) { const c = s * a[0], d = s * b[0]; if (loin(a) === loin(b)) return [b]; return d > c ? [...T.filter(q => s * q[0] > c + .3 && s * q[0] < d - .5), b] : [...T.filter(q => s * q[0] < c - .3 && s * q[0] > d + .5).reverse(), b]; }
  if (da) return [...interne(a, T[0]), ...T.filter((q, i) => i && s * q[0] < s * b[0] - .5), b]; const L = T.filter(q => s * q[0] < s * a[0] - .3).reverse(); return [...(L.length ? L : [T[0]]), ...interne(T[0], b)];
}
