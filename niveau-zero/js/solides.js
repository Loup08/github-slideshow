// Les volumes solides de chaque bâtiment, dans son propre repère (voir pieces.js).
import { hy2 } from './calc.js';
import DEDANS from './interieurs.js';

// Boîte : centre x, z, demi-largeurs, bas, haut. g : 1 plancher où l'on monte tout seul, 2 petit obstacle (la caméra passe au travers).
export const bo = (x, z, a, d, y0, y1, g = 0) => ({ x, z, a, d, y0, y1, g });
// Toit : base w × d à la hauteur y, sommet tw × td, hauteur h. Mêmes nombres que Modele.toit.
export const toit = (y, w, d, tw, td, h) => ({ x: 0, z: 0, a: w / 2, d: d / 2, y0: y - .3, y1: y + h, g: 0, t: 1, y, h, tw: tw / 2, td: td / 2 });
export const mur = (w, d, y, h) => ({ ...bo(0, 0, w / 2 + .15, d / 2 + .15, y - .5, y + h), m: 1 });
export const PORTE = (w) => { const n = Math.round(w / 2.2); let g = 9; for (let i = 0; i <= n; i++) { const x = Math.abs(-w / 2 + i * w / n); if (x > 1.9) g = Math.min(g, x); } return g; }; // demi-ouverture du garde-corps
export const garde = (w, d, y, porte = 0) => { const h = y + 1.1, e = .1, g = porte ? PORTE(w) : 0, l = (w / 2 - g) / 2; return [bo(0, -d / 2, w / 2, e, y, h, 2), bo(-w / 2, 0, e, d / 2, y, h, 2), bo(w / 2, 0, e, d / 2, y, h, 2), ...(porte ? [bo(-g - l, d / 2, l, e, y, h, 2), bo(g + l, d / 2, l, e, y, h, 2)] : [bo(0, d / 2, w / 2, e, y, h, 2)])]; };
export const vrac = (w, d, y) => [bo(w / 2 + 1.05, d / 2 - 1, .5, 1.1, y, y + 1.1, 2), bo(-w / 2 - .95, d / 2 - 1.5, .5, 1.2, y, y + 1.1, 2)];
export const sol = (w, d, y, bas) => bo(0, 0, w / 2, d / 2, bas, y, 1);
const etages = () => { const l = []; let y = 3.2, w = 15; for (let i = 0; i < 5; i++) { l.push(mur(w, w, y, 5.2), toit(y + 4.9, w + 8.5, w + 8.5, i < 4 ? w - 1.5 : .5, i < 4 ? w - 1.5 : .5, i < 4 ? 2.7 : 6)); y += 7.4; w -= 1.7; } return l; };
// Pièces où l'on entre : largeur, profondeur, sol, hauteur, demi-porte, hauteur de porte (mêmes nombres que atelier/interieurs.py).
const cr = (w, d, y, h, porte, haut) => ({ w, d, y, h, porte, haut });
export const CREUX = { maison: cr(10, 8, 2.4, 4, 1.35, 3.3), auberge: cr(14, 10, 2.4, 4.2, 1.35, 3.3), tourelle: cr(8, 8, 2.4, 4, 1.35, 3.3), pagode: cr(15, 15, 3.2, 5.2, 1.9, 3.9), temple: cr(21, 13, 2, 6, 1.9, 3.9) };
export const piece = t => { const { w, d, y, h, porte: g, haut } = CREUX[t], a = w / 2, b = d / 2, e = .14, l = (a - g) / 2, m = q => ({ ...q, m: 1 }), bas = y - .5, H = y + h;
  return [m(bo(-a + .02, 0, e, b + .1, bas, H)), m(bo(a - .02, 0, e, b + .1, bas, H)), m(bo(0, -b + .02, a + .1, e, bas, H)), m(bo(-g - l, b - .02, l, e, bas, H)), m(bo(g + l, b - .02, l, e, bas, H)), bo(0, b, g, e, y + haut, H), bo(0, 0, a, b, H - .1, H + .4), ...DEDANS[t].chocs.map(q => bo(...q, 2))]; };
export const perron = (z, y, n, l = 1.8, p = .9) => Array.from({ length: n }, (_, i) => bo(0, z + (i + .5) * p, l, p / 2, -6, y - .48 * (i + 1), 1));
export const SOLIDES = {
  maison: [sol(14, 12, 2.4, 1.6), ...perron(6, 2.4, 9), ...garde(13.4, 11.4, 2.4, 1), ...piece('maison'), ...vrac(10, 8, 2.4), toit(6.1, 14, 12, 7, 0, 4.4)],
  auberge: [sol(18, 14, 2.4, 1.6), ...perron(7, 2.4, 9), ...garde(17.4, 13.4, 2.4, 1), ...piece('auberge'), ...vrac(14, 10, 2.4), toit(6.3, 18.5, 14.5, 12.4, 8.4, 2), ...garde(13, 9, 8.1), mur(11, 7, 8, 3.8), toit(11.5, 15.5, 11.5, 7.5, 0, 4.4)],
  tourelle: [sol(11, 11, 2.4, 1.6), ...perron(5.5, 2.4, 9), ...piece('tourelle'), ...vrac(8, 8, 2.4), toit(6.1, 12, 12, 7, 7, 1.8), mur(6.6, 6.6, 7.6, 3.8), toit(11.1, 10.6, 10.6, 5.6, 5.6, 1.8), mur(5.2, 5.2, 12.6, 3.6), toit(15.9, 9.4, 9.4, .4, .4, 4.2)],
  pagode: [sol(27, 27, 2, -5), sol(23, 23, 3.2, 1.5), ...perron(13.5, 2, 8, 2.6), ...perron(11.5, 3.2, 2, 2.6, .8), ...garde(22, 22, 3.2, 1), ...piece('pagode'), ...etages().slice(1)],
  temple: [sol(30, 22, 2, -9), ...[0, 1, 2, 3, 4].map(i => bo(0, 13.4 - i * 1.1, 4.5, 1.1, -9, -2 + i, 1)), ...garde(28, 20, 2, 1), ...piece('temple'), ...[0, 1, 2, 3, 4, 5].flatMap(i => [-8, 8].map(z => bo(-11.5 + i * 4.6, z, .42, .42, 2, 8, 2))), toit(7.8, 31, 23, 19, 10, 3.2), toit(12, 23.5, 15, 13, 0, 6.2)],
  torii: [-13, 13].map(x => bo(x, 0, 1.6, 1.6, -8, 26.5)).concat([bo(0, 0, 21, 1.3, 25.2, 28.4), bo(0, 0, 16.5, .65, 18.5, 20.5)]),
  brasier: [sol(13, 13, 1, -10), sol(9.5, 9.5, 2.3, 1), sol(6.5, 6.5, 3.5, 2.3), bo(0, 0, 2.9, 2.9, 3.5, 11), ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => bo(x * 5.4, z * 5.4, .7, .7, 1, 4.6))],
  toro: [bo(0, 0, .8, .8, -1, .5), bo(0, 0, .45, .45, .5, 2.3), bo(0, 0, .8, .8, 2.3, 4.2)],
  cloture: [bo(0, 0, 2.1, .12, -1, 1.35, 2)], table: [bo(0, 0, 1.8, 1.5, -1, .06, 1), bo(0, 0, .85, .55, .06, .52)], guirlande: [bo(-4, 0, .14, .14, -1, 3.6), bo(4, 0, .14, .14, -1, 3.6)], banniere: [bo(0, 0, .14, .14, -1, 5.7)], foyer: [bo(0, 0, .8, .8, -1, .35)],
  stele: [bo(0, 0, 1.3, 1.3, -1.6, .3), bo(0, 0, 1.1, 1.1, .3, 1.16)], puits: [bo(0, 0, 1.15, 1.15, -1, 1.1)], etal: [bo(0, .05, 1.9, .75, -1, .9), bo(-1.75, -.7, .1, .1, 0, 3), bo(1.75, -.7, .1, .1, 0, 3), bo(-1.75, .85, .1, .1, 0, 2.5), bo(1.75, .85, .1, .1, 0, 2.5)],
  barque: [bo(0, 0, 1.05, 4.4, -.5, .2, 1)],
};
for (const t in SOLIDES) SOLIDES[t].R = Math.max(...SOLIDES[t].map(q => hy2(Math.abs(q.x) + q.a, Math.abs(q.z) + q.d)));
