// Haute-Tension : le monde des Combattants. Tout est calculé au chargement, rien n'est téléchargé.
// Une grande île bâtie par des ingénieurs : une ville au milieu, et autour ce qui la fait vivre.
import * as THREE from '../lib/three.module.min.js';
import { bruit, lisse, mel, serre, graine } from './commun.js';
export const TECH = { uTC: { value: null }, uTN: { value: null } }; // les matières de la ville : asphalte, dalles, hexagones, béton, tôles, grille, rideau

// ---------- les lieux ----------
// x, z, rayon ; y : hauteur du sol aménagé
export const LIEUX = {
  ville:      { nom: 'Haute-Tension', x: 0, z: 0, r: 370, y: 9, dit: 'Deux cents immeubles, une seule facture d’électricité.' },
  port:       { nom: 'Port-Aimant', x: 430, z: 392, r: 150, y: 4.5, dit: 'Les grues ne lâchent jamais rien. C’est leur défaut.' },
  spatioport: { nom: 'Quatre-Lunes', x: 462, z: -372, r: 170, y: 16, dit: 'Départs tous les jours. Arrivées, certains jours.' },
  paraboles:  { nom: 'Les Paraboles', x: -40, z: -575, r: 150, y: 14, dit: 'Elles écoutent le ciel. Le ciel ne dit pas grand-chose.' },
  fonderie:   { nom: 'La Coulée', x: -470, z: -420, r: 140, y: 26, dit: 'On y fond tout ce que la ville a cassé la veille.' },
  serveurs:   { nom: 'Les Serveurs', x: -560, z: 50, r: 150, y: 20, dit: 'Un canyon entier qui se souvient de toi.' },
  serres:     { nom: 'La Canopée', x: -400, z: 440, r: 150, y: 18, dit: 'Des jardins sous verre. Interdit de jouer au ballon.' },
  casse:      { nom: 'La Casse', x: 90, z: 540, r: 125, y: 7, dit: 'Les vieux robots viennent s’y asseoir. Ils ne repartent pas.' },
  belvedere:  { nom: 'Le Belvédère', x: 590, z: 20, r: 95, y: 34, dit: 'Le seul endroit d’où la ville a l’air calme.' },
};
const L = LIEUX, PAS = 78, RUE = 18; export const TRAME = { pas: PAS, rue: RUE, demi: 273, large: 351 }; // la ville : îlots de 60 m, rues de 18 m ; sept îlots de côté, plus une rangée sur chaque bord (mais pas aux quatre coins)
export const enVille = (x, z, m = 0) => { x = Math.abs(x); z = Math.abs(z); return x < TRAME.large + m && z < TRAME.demi + m || x < TRAME.demi + m && z < TRAME.large + m; };
// les quartiers de la couronne, et le centre
export const QUARTIERS = { centre: ['Le Transfo', 'Le centre. Tout part d’ici, surtout le courant.'], nord: ['Les Étages', 'On a construit sur les voisins. Les voisins ont fait pareil.'], est: ['Les Arcologies', 'Des pyramides pour vivre, travailler et payer au même endroit.'], sud: ['Néon-Bas', 'Le marché ferme à l’aube. Ici, il n’y a pas d’aube.'], ouest: ['Les Turbines', 'Si ça ronfle, tout va bien. Si ça s’arrête, cours.'] };
export const quartier = (x, z) => !enVille(x, z, 9) ? null : z < -TRAME.demi - 0 ? 'nord' : z > TRAME.demi ? 'sud' : x > TRAME.demi ? 'est' : x < -TRAME.demi ? 'ouest' : 'centre';
// les grandes routes : elles relient tout
export const ROUTES = [
  [[351, 0], [420, 8], [520, 18], [590, 20]], [[0, -351], [-10, -410], [-40, -480], [-40, -575]], [[0, 351], [24, 410], [90, 475], [90, 540]],
  [[-351, 0], [-400, 14], [-450, 42], [-500, 52]], [[351, 195], [380, 250], [398, 330], [410, 392]], [[351, -195], [385, -250], [418, -315], [455, -372]],
  [[-351, 195], [-380, 260], [-392, 350], [-400, 440]], [[-351, -195], [-385, -260], [-430, -345], [-470, -420]],
  [[590, 20], [610, -120], [560, -260], [462, -372]], [[590, 20], [600, 150], [540, 280], [460, 370]], [[-470, -420], [-330, -520], [-200, -575], [-40, -575]], [[462, -372], [330, -500], [150, -570], [-40, -575]],
  [[-400, 440], [-250, 530], [-80, 560], [90, 540]], [[90, 540], [230, 520], [330, 450], [410, 392]], [[-500, 52], [-600, 190], [-540, 340], [-400, 440]], [[-500, 52], [-600, -120], [-560, -290], [-470, -420]],
].map(l => { const o = [], n = l.length - 1; for (let i = 0; i < n; i++) { const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(n, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([q(0), q(1)]); } } o.push(l[n]); return o; });

// ---------- le relief ----------
const cote = (x, z) => { const r = Math.hypot(x / 735, z / 735), a = Math.atan2(z, x); return r + .045 * Math.sin(a * 3 + 1.1) + .03 * Math.sin(a * 7 + .4) + bruit(x * .012, 4.4, z * .012) * .035; }; // 1 : la rive
const gorge = (x, z) => { const u = (x + 560) / 150, m = 50 + Math.sin(u * 2.6) * 34; return Math.abs(z - m) / (1 + Math.abs(Math.cos(u * 2.6)) * .35); }; // distance à l'axe du canyon
export function hauteurs(H, NX, VX, X0) {
  for (let k = 0; k < NX; k++) for (let i = 0; i < NX; i++) { const x = X0 + i * VX, z = X0 + k * VX, c = cote(x, z); if (c > 1.09) { H[k * NX + i] = -99; continue; }
    const g = bruit(x * .0052, 1.1, z * .0052), m = bruit(x * .017, 8.2, z * .017), f = bruit(x * .06, 2.7, z * .06); let h = 15 + g * 17 + m * 5 + f * .9;
    const ouest = lisse(330, 640, -x + z * .15) + lisse(420, 680, -z - Math.abs(x + 260) * .35) * .8; if (ouest > 0) { const cr = 1 - Math.abs(bruit(x * .0075, 6.1, z * .0075)) * 2.1; h += ouest * (24 + 46 * Math.max(0, cr) ** 1.6 + m * 9); } // la chaîne de l'ouest et du nord
    { const d = Math.hypot(x - L.serveurs.x, (z - L.serveurs.z) * 1.05), w = 1 - lisse(120, 205, d); if (w > 0) { const T = 62 + g * 8, p = Math.floor((T + m * 4) / 7) * 7 + Math.min(1, ((T + m * 4) / 7 % 1) * 5) * 7; h = mel(h, p, w); const a = gorge(x, z) + f * 2.5; h = mel(mel(20, 44, lisse(13, 15.5, a)), h, lisse(21, 24, a)); } } // le canyon, à gradins
    { const d = Math.hypot(x - L.paraboles.x, z - L.paraboles.z), w = 1 - lisse(130, 215, d); if (w > 0) { const du = Math.abs(Math.sin((x * .028 + z * .046) + bruit(x * .01, 3, z * .01) * 2.4)); h = mel(h, 13 + (1 - du) * 6.5 * lisse(40, 110, d) + m * 1.2, w); } } // des dunes autour des paraboles
    for (const [n, r0, r1] of [['spatioport', 128, 190], ['fonderie', 104, 160], ['casse', 84, 140], ['port', 118, 172]]) { const q = L[n], d = Math.hypot(x - q.x, z - q.z); if (d < r1) h = mel(q.y + (n === 'casse' ? f * 1.1 + Math.max(0, m) * 5 * lisse(20, 70, d) : 0), h, lisse(r0, r1, d)); }
    { const q = L.serres, d = Math.hypot(x - q.x, z - q.z); if (d < 190) { const t = q.y + Math.floor(serre((d - 34) / 23, 0, 4.99)) * 3.2; h = mel(t, h, lisse(140, 190, d)); } } // les terrasses des serres
    { const q = L.belvedere, d = Math.hypot(x - q.x, z - q.z); if (d < 150) h = mel(q.y + (1 - lisse(0, 95, d)) * 2, h, lisse(70, 150, d)); }
    { const e = Math.max(Math.abs(x), Math.abs(z)), b = (u, v) => Math.hypot(Math.max(0, Math.abs(x) - u), Math.max(0, Math.abs(z) - v)), r = Math.min(b(318, 240), b(240, 318)); if (e < 470) h = mel(L.ville.y, h, lisse(46, 112, r)); } // le socle de la ville, tout plat
    h = mel(h, -16, lisse(.955, 1.045, c)); { const X = x - 535, Z = z - 505, d = Math.max(Math.abs(X * .82 + Z * .57) - 178, Math.abs(-X * .57 + Z * .82) - 82); h = mel(-15, h, lisse(-1.2, 1.2, d)); } // le bassin du port, à bords droits
    H[k * NX + i] = h; }
  // les routes : on aplanit une bande en suivant leur pente
  for (const l of ROUTES) { const y = l.map(([x, z]) => H[serre(Math.round((z - X0) / VX), 0, NX - 1) * NX + serre(Math.round((x - X0) / VX), 0, NX - 1)]); for (let t = 0; t < 14; t++) for (let i = 1; i < y.length - 1; i++) y[i] = y[i] * .4 + (y[i - 1] + y[i + 1]) * .3; for (let i = 0; i < y.length; i++) y[i] = Math.max(y[i], 3.4); l.y = y; }
  for (const l of ROUTES) for (let s = 0; s < l.length - 1; s++) { const [ax, az] = l[s], [bx, bz] = l[s + 1], R = 26, i0 = Math.floor((Math.min(ax, bx) - R - X0) / VX), i1 = Math.ceil((Math.max(ax, bx) + R - X0) / VX), k0 = Math.floor((Math.min(az, bz) - R - X0) / VX), k1 = Math.ceil((Math.max(az, bz) + R - X0) / VX), dx = bx - ax, dz = bz - az, n = dx * dx + dz * dz;
    for (let k = Math.max(0, k0); k <= Math.min(NX - 1, k1); k++) for (let i = Math.max(0, i0); i <= Math.min(NX - 1, i1); i++) { const x = X0 + i * VX, z = X0 + k * VX, t = serre(((x - ax) * dx + (z - az) * dz) / n, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d > R || enVille(x, z, 12)) continue; const q = k * NX + i, e = mel(l.y[s], l.y[s + 1], t) - .1, w = 1 - lisse(8.5, R, d); if (H[q] < -50) continue; H[q] = d < 8.5 ? e : mel(H[q], e, w); } }
}
// Le plan du sol, une case par colonne. R : distance à la route la plus proche (0 à 32 m). V : sa direction. B : quel revêtement. A : verdure.
export const SOLS = { rien: 0, ville: 1, dalle: 2, piste: 3, grille: 4, sable: 5, scorie: 6, terrasse: 7 };
export function plan(P, H, NX, VX, X0) {
  P.fill(0); for (let q = 0; q < NX * NX; q++) P[q * 4] = 255;
  for (const l of ROUTES) for (let s = 0; s < l.length - 1; s++) { const [ax, az] = l[s], [bx, bz] = l[s + 1], R = 32, dx = bx - ax, dz = bz - az, n = dx * dx + dz * dz, dir = Math.round(((Math.atan2(dz, dx) + Math.PI) % Math.PI) / Math.PI * 255); for (let k = Math.max(0, Math.floor((Math.min(az, bz) - R - X0) / VX)); k <= Math.min(NX - 1, Math.ceil((Math.max(az, bz) + R - X0) / VX)); k++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - R - X0) / VX)); i <= Math.min(NX - 1, Math.ceil((Math.max(ax, bx) + R - X0) / VX)); i++) { const x = X0 + i * VX, z = X0 + k * VX, t = serre(((x - ax) * dx + (z - az) * dz) / n, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t) * 8, q = (k * NX + i) * 4; if (d < P[q]) { P[q] = d; P[q + 1] = dir; } } }
  for (let k = 0; k < NX; k++) for (let i = 0; i < NX; i++) { const x = X0 + i * VX, z = X0 + k * VX, q = (k * NX + i) * 4, h = H[k * NX + i]; if (h < -5) continue; const dans = (n, r) => Math.hypot(x - L[n].x, z - L[n].z) < r; let t = 0;
    if (enVille(x, z, 12)) t = SOLS.ville; else if (dans('port', 122) || dans('spatioport', 60)) t = SOLS.dalle; else if (dans('spatioport', 132)) t = SOLS.piste; else if (dans('fonderie', 82)) t = SOLS.grille; else if (dans('paraboles', 205)) t = SOLS.sable; else if (dans('fonderie', 170)) t = SOLS.scorie; else if (dans('serres', 146)) t = SOLS.terrasse; else if (dans('belvedere', 44)) t = SOLS.dalle; else if (dans('casse', 110)) t = SOLS.scorie;
    P[q + 2] = t * 32; const v = serre(.62 + bruit(x * .021, 5.5, z * .021) * .9 - (dans('serveurs', 190) ? .5 : 0), 0, 1); P[q + 3] = t && t !== SOLS.terrasse ? 0 : P[q] < 100 ? 0 : v * 255; }
}

// ---------- chargement ----------
export async function batirRelief(D, haut, { NX, NY, VX, X0, Y0, N2 }, souffle) { const H = new Float32Array(N2), C = new Uint8ClampedArray(D.buffer); hauteurs(H, NX, VX, X0); await souffle();
  for (let y = 0; y < NY; y++) { const Y = Y0 + y * VX, b = y * N2; for (let q = 0; q < N2; q++) C[b + q] = 128 + (H[q] - Y) * (32 / VX); if (y % 12 === 11) await souffle(); } haut.set(H); }
let PL = null, NP = 0; export const nu = (x, z) => { if (!PL) return false; const o = (Math.round((z + 768) / 1.5) * NP + Math.round((x + 768) / 1.5)) * 4, t = Math.round(PL[o + 2] / 32); return PL[o] < 76 || t > 0 && t < 5; }; // ni herbe ni cailloux ici
const dist = (n, x, z) => Math.hypot(x - L[n].x, z - L[n].z);
export function region(x, z) { return dist('serres', x, z) < 205 ? 'foret' : dist('paraboles', x, z) < 215 || dist('serveurs', x, z) < 205 ? 'canyon' : dist('fonderie', x, z) < 175 ? 'volcan' : 'valbrume'; }
export function surfaces(H, NX, VX, X0) { const P = new Uint8Array(NX * NX * 4), E = new Uint8Array(NX * NX * 4), B = new Uint8Array(512 * 256 * 4); plan(P, H, NX, VX, X0);
  for (let q = 0; q < NX * NX; q++) { const t = Math.round(P[q * 4 + 2] / 32), h = H[q], o = q * 4; E[o] = P[o] < 66 ? 255 : 0; E[o + 2] = t === SOLS.sable || h < 3.2 ? 255 : 0; E[o + 3] = h < 2.6 || t && t !== SOLS.terrasse ? 0 : P[o + 3]; }
  for (let k = 0; k < 256; k++) for (let i = 0; i < 256; i++) { const x = (i / 256 - .5) * NX * VX, z = (k / 256 - .5) * NX * VX, o = (k * 512 + i) * 4, w = (n, a, b) => 255 * (1 - lisse(a, b, dist(n, x, z))); B[o + 1] = Math.max(w('serveurs', 150, 225), w('paraboles', 190, 235) * .55); B[o + 2] = w('fonderie', 110, 190); B[o + 1024 + 1] = w('serres', 150, 220); B[o + 3] = B[o + 1027] = 255; }
  PL = P; NP = NX; const p = new THREE.DataTexture(P, NX, NX); p.minFilter = p.magFilter = THREE.LinearFilter; p.needsUpdate = true; return { etat: E, biome: B, plan: p }; }
const cercle = ({ x, z, r }) => [x, z, r];
export default { villages: [], arene: { x: 0, z: 0, r: 60 }, regions: { celeste: cercle(L.belvedere) }, repaires: {}, laves: [[-508, 26, -452, 13], [-436, 26, -470, 9]], natures: [], ancres: [], arbres: [], batis: [], batir: true };
void graine;
