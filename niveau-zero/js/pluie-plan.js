// Le chemin de pluie : où il est et quelle forme il a. Ne dépend de rien : le relief, les arbres, le sous-bois, le climat et le lieu lui-même (pluie.js) le lisent.
import { COMBAT } from './quel.js';
export const PLAN = { x: -402, y: 8, debut: 24, fin: -101, demi: 2.5, clair: { z: -117, r: 13 }, lisiere: 27, bord: 41 }; // demi : la moitié des pavés ; lisiere : jusqu'où la forêt est la nôtre ; bord : où l'on retrouve l'île
export const PAS = { f: null }; // un pied posé sur le sol trempé : pluie.js y fait un rond dans l'eau
export const LIEU = { w: 0, dedans: false }; // w : 0 dehors, 1 au cœur du lieu ; suivi par pluie.js d'après la caméra
export const axe = z => PLAN.x + 4.2 * Math.sin((z - 24) * .037), AXE = 'float axe(float z){ return -402.+4.2*sin((z-24.)*.037); }';
const lis = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, onde = (x, z) => Math.sin(x * .31 + z * .17) * .5 + Math.sin(x * .13 - z * .23 + 2) * .35 + Math.sin(z * .41 + x * .07) * .15;
// distance à l'allée ; la clairière du bout compte comme une allée très large
export function ecart(x, z) { const c = Math.max(0, Math.hypot(x - axe(PLAN.clair.z), z - PLAN.clair.z) - PLAN.clair.r + PLAN.demi); const a = z > PLAN.debut + 16 ? Math.hypot(x - axe(z), z - PLAN.debut - 16) : z < PLAN.fin ? Math.hypot(x - axe(z), z - PLAN.fin) : Math.abs(x - axe(z)); return Math.min(a, c); }
export const marche = z => PLAN.y + 4.3 * lis(PLAN.debut, PLAN.debut + 15, z); // l'escalier d'entrée remonte à la route
export function pose(x, z) { const a = ecart(x, z), y = marche(z); return y + lis(4.2, 11, a) * (.75 + .55 * onde(x, z)) + lis(11, 25, a) * (1.7 + 1.1 * onde(x * .7, z * .7 + 9)); }
export const poids = (x, z) => COMBAT || x < -460 || x > -344 || z < -175 || z > 70 ? 0 : 1 - lis(PLAN.lisiere, PLAN.bord, ecart(x, z));
export const chezNous = (x, z) => poids(x, z) > .5;
// le relief : une allée plate entre deux talus, taillée dans la matière avant que l'île se dessine
export function tailler(D, { NX, NY, VX, X0, Y0, N2 }) { const i0 = Math.floor((-460 - X0) / VX), i1 = Math.ceil((-344 - X0) / VX), k0 = Math.floor((-175 - X0) / VX), k1 = Math.ceil((70 - X0) / VX); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const x = X0 + i * VX, z = X0 + k * VX, w = poids(x, z); if (w <= 0) continue; const q = k * NX + i; let h = Y0; for (let j = NY - 2; j > 0; j--) { const a = D[j * N2 + q], b = D[(j + 1) * N2 + q]; if (a > 128) { h = Y0 + (j + (a - 128) / Math.max(1, a - b)) * VX; if (h < 40 || w < .02) break; } }
  const H = h + (pose(x, z) - h) * w; for (let j = 0; j < NY; j++) { const d = (H - (Y0 + j * VX)) / VX; if (d > 3 && D[j * N2 + q] > 200) continue; D[j * N2 + q] = Math.min(255, Math.max(0, 128 + d * 32)); } } }
export function depouiller(etat, NX, VX, X0) { for (let k = 0; k < NX; k++) { const z = X0 + k * VX; if (z < -175 || z > 70) continue; for (let i = 0; i < NX; i++) { const x = X0 + i * VX, w = poids(x, z); if (w > 0) { const q = (k * NX + i) * 4; etat[q + 3] *= 1 - w; if (ecart(x, z) < 24) etat[q] *= 1 - w; } } } } // ni herbe rase ni terre battue sous notre sol
