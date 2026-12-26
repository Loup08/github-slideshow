// L'eau et les traces laissées sur le monde.
// 1. Une nappe d'eau posée sur le relief, case par case (1,5 m) : elle coule, remplit les creux, rejoint la mer, s'infiltre. Seuls les carrés agités sont calculés.
// 2. Une carte de traces : brûlé, gelé, mouillé, écume. Le feu y court dans l'herbe, l'eau l'éteint, le givre fond, l'herbe repousse.
// 3. Des rides fines autour de la caméra, calculées sur la carte graphique : pas, gouttes, impacts.
import * as THREE from '../lib/three.module.min.js';
import { U, serre, Carreaux } from './commun.js';
import { NX, X0, VX, haut, liquide, etatSol } from './terrain.js';
import { COMBAT } from './quel.js';

const N2 = NX * NX, C = 32, NC = NX / C, EPS = .004, G = 9.8, PAS = 1 / 30, VMAX = 15, demi = THREE.DataUtils.toHalfFloat;
const P = new Float32Array(N2), VU = new Float32Array(N2), VV = new Float32Array(N2), FU = new Float32Array(N2), FV = new Float32Array(N2), mer = new Uint8Array(N2);
export const T = new Uint8Array(N2 * 4); // 0 brûlé (> 200 : en feu), 1 gel, 2 mouillé, 3 écume
const E16 = new Uint16Array(N2 * 4), eveil = new Float32Array(NC * NC), sale = new Uint8Array(NC * NC), vivant = new Uint8Array(NC * NC); // vivant : traces à faire vieillir
const tex = (d, type) => { const t = new THREE.DataTexture(d, NX, NX, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
const saleE = new Uint8Array(NC * NC).fill(1), sec = new Uint8Array(NC * NC); let tE, tT, cE, cT, limite = 170, reste = 0, tFeu = 0, tVieux = 0, kV = 0; export const actifs = [];
export const stats = { carres: 0, feux: 0, ms: 0 };
const vers = v => (v - X0) / VX, borne = v => v < 0 ? 0 : v > NX - 1 ? NX - 1 : v | 0;

export function preparerEau() {
  for (let q = 0; q < N2; q++) { mer[q] = haut[q] < 0 ? 1 : 0; P[q] = mer[q] ? -haut[q] : 0; }
  tE = tex(E16, THREE.HalfFloatType); tT = tex(T, THREE.UnsignedByteType); cE = new Carreaux(tE, E16, NX, C, 'hf4'); cT = new Carreaux(tT, T, NX, C, 'ub4'); for (let c = 0; c < NC * NC; c++) ecrire(c);
  U.uEau.value = tE; U.uTrace.value = tT; liquide.P = P; liquide.raz = raz; liquide.eveil = (x0, z0, x1, z1) => { for (let k = z0 / C | 0; k <= Math.min(NC - 1, z1 / C | 0); k++) for (let i = x0 / C | 0; i <= Math.min(NC - 1, x1 / C | 0); i++) { const c = k * NC + i; if (mouille(c)) reveiller(c); sale[c] = saleE[c] = 1; } };
}
const mouille = c => { const x0 = c % NC * C, z0 = (c / NC | 0) * C; for (let z = z0; z < z0 + C; z += 2) for (let x = x0; x < x0 + C; x += 2) if (P[z * NX + x] > EPS || haut[z * NX + x] < -.5) return true; return false; };
export function raz() { for (let q = 0; q < N2; q++) { mer[q] = haut[q] < 0 ? 1 : 0; P[q] = mer[q] ? -haut[q] : 0; } for (const a of [VU, VV, FU, FV, T, eveil]) a.fill(0); feux.length = 0; sale.fill(1); saleE.fill(1); sec.fill(0); vivant.fill(0); }
export const reveiller = (c, t = 3) => { if (c >= 0 && c < NC * NC && eveil[c] < t) eveil[c] = t; };

// ---------- ce qu'on demande à l'eau ----------
export function niveau(x, z) { // hauteur de la surface, ou -99 si c'est sec
  const a = vers(x), b = vers(z); if (a < 0 || b < 0 || a >= NX - 1 || b >= NX - 1) return 0; const i = a | 0, k = b | 0, u = a - i, w = b - k; let s = 0, m = 0;
  for (let j = 0; j < 4; j++) { const q = (k + (j >> 1)) * NX + i + (j & 1), p = P[q]; if (p <= EPS * 2) continue; const g = (j & 1 ? u : 1 - u) * (j >> 1 ? w : 1 - w); s += (haut[q] + p) * g; m += g; } return m > .2 ? s / m : -99;
}
const case_ = (x, z) => borne(vers(z) + .5) * NX + borne(vers(x) + .5);
export const profondeur = (x, z) => P[case_(x, z)]; export const courant = (x, z, o) => { const q = case_(x, z); o.x = VU[q]; o.z = VV[q]; return o; };
export const gele = (x, z) => { const q = case_(x, z); return T[q * 4 + 1] > 130 && P[q] > .05; }, trace = (x, z, k) => T[case_(x, z) * 4 + k];

// ---------- agir sur elle ----------
function disque(x, z, r, f) { const a = vers(x), b = vers(z), R = r / VX, x0 = Math.max(1, Math.ceil(a - R)), x1 = Math.min(NX - 2, Math.floor(a + R)), z0 = Math.max(1, Math.ceil(b - R)), z1 = Math.min(NX - 2, Math.floor(b + R)); for (let k = z0; k <= z1; k++) for (let i = x0; i <= x1; i++) { const dx = i - a, dz = k - b, d = Math.sqrt(dx * dx + dz * dz) / R; if (d <= 1) f(k * NX + i, d, dx * VX, dz * VX); } return [x0, z0, x1, z1]; }
const toucher = ([x0, z0, x1, z1], t = 3) => { for (let k = z0 / C | 0; k <= (z1 / C | 0); k++) for (let i = x0 / C | 0; i <= (x1 / C | 0); i++) { const c = k * NC + i; reveiller(c, t); sale[c] = saleE[c] = 1; vivant[c] = 1; } };
export function verser(x, z, r, h, vx = 0, vz = 0, ecume = .5, y = 1e9) { // ajoute h mètres d'eau au centre ; y : hauteur à ne pas dépasser
  if (r < VX * .8) r = VX * .8; toucher(disque(x, z, r, (q, d) => { const k = 1 - d * d, a = Math.min(h * k, Math.max(0, y - haut[q] - P[q])); if (a > 0) { P[q] += a; const w = Math.min(1, a / (P[q] + .01) + .25); VU[q] += (vx - VU[q]) * w * k; VV[q] += (vz - VV[q]) * w * k; } T[q * 4 + 2] = 255; T[q * 4 + 3] = Math.max(T[q * 4 + 3], ecume * 255 * k); if (T[q * 4] > 200) T[q * 4] = 190; T[q * 4 + 1] = T[q * 4 + 1] * .8; }));
}
export function souffler(x, z, r, f, aspire = 0) { // une explosion, un pas, un rocher : l'eau est chassée du centre
  let eau = 0; const b = disque(x, z, Math.max(r, VX), (q, d, dx, dz) => { if (P[q] <= EPS || T[q * 4 + 1] > 130) return; eau = 1; const l = Math.hypot(dx, dz) + .3, k = f * Math.sin(Math.min(1, d + .15) * Math.PI) ; VU[q] += dx / l * k * (aspire ? -1 : 1); VV[q] += dz / l * k * (aspire ? -1 : 1); if (f > 3) { T[q * 4 + 3] = Math.max(T[q * 4 + 3], 230 * (1 - d * d)); if (!aspire) P[q] *= 1 - .5 * Math.min(1, f / 14) * (1 - d); } }); if (eau) toucher(b); return eau;
}
export function pousser(x, z, r, vx, vz) { let e = 0; const b = disque(x, z, r, (q, d) => { if (P[q] > EPS && T[q * 4 + 1] < 130) { e = 1; const k = 1 - d; VU[q] += (vx - VU[q]) * k; VV[q] += (vz - VV[q]) * k; } }); if (e) toucher(b); }
export function secher(x, z, r, h) { let v = 0; toucher(disque(x, z, r, (q, d) => { if (mer[q]) return; const a = Math.min(P[q], h * (1 - d * d)); P[q] -= a; v += a; T[q * 4 + 2] *= .6; })); return v; }
export function geler(x, z, r, k = 1) { toucher(disque(x, z, r, (q, d) => { const g = 255 * Math.min(1, 1.5 * (1 - d)) * k; if (g > T[q * 4 + 1]) T[q * 4 + 1] = g; if (T[q * 4] > 200) T[q * 4] = 190; if (g > 130) { VU[q] = VV[q] = 0; } }), 1); }
export function degeler(x, z, r) { toucher(disque(x, z, r, (q, d) => { const g = T[q * 4 + 1]; if (g > 0) { T[q * 4 + 1] = g * d; T[q * 4 + 2] = Math.max(T[q * 4 + 2], g); if (P[q] < .05 && g > 90) P[q] += .06; } })); }
export function mouiller(x, z, r, k = 1) { toucher(disque(x, z, r, (q, d) => { const m = 255 * k * (1 - d * d); if (m > T[q * 4 + 2]) T[q * 4 + 2] = m; if (T[q * 4] > 200 && k > .4) T[q * 4] = 190; }), .1); }
// ---------- le feu dans l'herbe ----------
export const feux = []; // [case, âge, durée]
const VILLE_G = 4; // en ville rien ne nourrit le feu : il s'étend de quatre pas, puis s'éteint
const prend = (q, g = 0) => { const k = q * 4; if (COMBAT) return g <= VILLE_G && P[q] < .02 && T[k] < 60 && T[k + 1] < 40 && T[k + 2] < 130; const e = etatSol(); return e[k + 3] > 128 && e[k] < 110 && e[k + 2] < 115 && P[q] < .02 && T[k] < 60 && T[k + 1] < 40 && T[k + 2] < 90; };
export function bruler(x, z, r, propage = 1) { let n = 0; toucher(disque(x, z, r, (q, d) => { const k = q * 4; if (P[q] > .02) return; if (T[k + 1] > 0) { T[k + 1] *= d * .5; T[k + 2] = 200; return; } if (T[k + 2] > 150) { T[k + 2] *= .4; return; } if (propage && prend(q) && feux.length < 700 && (d < .55 || Math.random() < .5)) { T[k] = 255; feux.push([q, 0, 3 + Math.random() * 3.6, 0]); n++; } else if (T[k] < 190) T[k] = Math.max(T[k], 190 * Math.min(1, 1.7 * (1 - d))); }), .1); return n; }
function majFeu(dt, vent) {
  for (let i = feux.length - 1; i >= 0; i--) { const f = feux[i], q = f[0], k = q * 4; f[1] += dt; if (P[q] > .02 || T[k + 2] > 200 || T[k] <= 200 || f[1] > f[2]) { T[k] = Math.min(T[k], 190); feux[i] = feux[feux.length - 1]; feux.pop(); sale[carre(q)] = 1; continue; }
    if (f[1] > .5 && feux.length < 900) { const a = Math.random() * 8 | 0, dx = [1, 1, 0, -1, -1, -1, 0, 1][a], dz = [0, 1, 1, 1, 0, -1, -1, -1][a], n = q + dx + dz * NX, w = 1 + (dx * vent.x + dz * vent.z) * .5; if (n > 0 && n < N2 && Math.random() < (COMBAT ? .14 : .175) * w * (dt / .1) && prend(n, (f[3] || 0) + 1)) { T[n * 4] = 255; feux.push([n, 0, 2.8 + Math.random() * 3.2, (f[3] || 0) + 1]); const c = carre(n); sale[c] = vivant[c] = 1; } } }
  stats.feux = feux.length;
}
const carre = q => ((q / NX | 0) / C | 0) * NC + (q % NX / C | 0);
export const position = q => [X0 + q % NX * VX, haut[q], X0 + (q / NX | 0) * VX];

// ---------- l'écoulement ----------
function vitesses(c, dt) {
  const x0 = c % NC * C, z0 = (c / NC | 0) * C, kx = dt / VX, g = G * dt / VX; let agite = 0;
  for (let z = z0; z < z0 + C; z++) for (let x = x0, q = z * NX + x0; x < x0 + C; x++, q++) {
    const p = P[q], h = haut[q], L = h + p, gel = T[q * 4 + 1] > 130;
    for (let s = 0; s < 2; s++) { const A = s ? VV : VU, F = s ? FV : FU, r = q + (s ? NX : 1); if (s ? z >= NX - 1 : x >= NX - 1) { F[q] = 0; continue; }
      const pr = P[r], hr = haut[r], Lr = hr + pr; let v = A[q];
      if (p <= EPS && pr <= EPS || p <= EPS && h >= Lr || pr <= EPS && hr >= L || gel || T[r * 4 + 1] > 130) { A[q] = 0; F[q] = 0; continue; }
      v -= g * (Lr - L); const d = v > 0 ? p : pr; v /= 1 + dt * ((mer[q] ? .45 : .12) + .035 * Math.abs(v) / (d + .03)); if (v > VMAX) v = VMAX; else if (v < -VMAX) v = -VMAX; const dd = d > 14 ? 14 : d; let f = v * dd * kx; const m = dd * .24; if (f > m) f = m; else if (f < -m) f = -m; if (d <= EPS) f = 0; A[q] = v; F[q] = f; const e = (f < 0 ? -f : f) / (1 + 1.5 * dd); if (e > agite) agite = e; // rapporté à la profondeur : au large, une ondulation de deux doigts ne compte pas
      if (e > 5e-4) { if (s ? z === z0 + C - 1 : x === x0 + C - 1) eveilV(c + (s ? NC : 1)); } }
    if (p > EPS) { if (x === x0 && x > 0 && L > haut[q - 1] + P[q - 1] + (mer[q] ? .06 : .015)) eveilV(c - 1); if (z === z0 && z > 0 && L > haut[q - NX] + P[q - NX] + (mer[q] ? .06 : .015)) eveilV(c - NC); }
  } return agite;
}
const ajout = []; const eveilV = c => { if (c < 0 || c >= NC * NC) return; if (eveil[c] <= 0) ajout.push(c); if (eveil[c] < 1) eveil[c] = 1; };
function niveaux_(c, dt) {
  const x0 = c % NC * C, z0 = (c / NC | 0) * C; let agite = 0;
  for (let z = z0; z < z0 + C; z++) for (let x = x0, q = z * NX + x0; x < x0 + C; x++, q++) {
    let p = P[q] + (x ? FU[q - 1] : 0) - FU[q] + (z ? FV[q - NX] : 0) - FV[q]; const h = haut[q], k = q * 4;
    if (h < -.4) { const L = h + p; if (mer[q]) p -= L * (1 - Math.exp(-dt * .5)); else if (L < 0) { p += Math.min(-L, dt * .5); agite = .01; } }
    if (p > 0 && !mer[q]) { p -= dt * (p < .06 ? .016 : p < .3 ? .0016 : .0004); if (p < 0) p = 0; } else if (p < 0) p = 0;
    if (p > .015) T[k + 2] = 255; const s = Math.abs(VU[q]) + Math.abs(VV[q]); if (p > EPS && s > 2.6 && T[k + 3] < 235) T[k + 3] = Math.min(235, T[k + 3] + (s - 2.6) * dt * 90); else if (T[k + 3] > 0) T[k + 3] = Math.max(0, T[k + 3] - (s > 1.5 ? 1 : 3));
    if (Math.abs(p - P[q]) > (mer[q] ? .02 : .0025)) agite = Math.max(agite, .001); P[q] = p;
  } return agite;
}
function ecrire(c) { // vers la carte graphique : niveau en deux morceaux (la précision), courant. Les cases sèches au bord prennent le niveau voisin : la rive se dessine toute seule
  const x0 = c % NC * C, z0 = (c / NC | 0) * C; let eau = false, bas = false; for (let z = Math.max(0, z0 - 2), Z = Math.min(NX, z0 + C + 2); z < Z && !eau; z++) for (let x = Math.max(0, x0 - 2), X = Math.min(NX, x0 + C + 2), q = z * NX + x; x < X; x++, q++) { if (P[q] > EPS) { eau = true; break; } if (haut[q] < 0) bas = true; }
  if (!eau && !bas) { if (sec[c]) return false; sec[c] = 1; for (let z = z0; z < z0 + C; z++) E16.fill(0, (z * NX + x0) * 4, (z * NX + x0 + C) * 4); return true; } sec[c] = 0; // carré sec : rien à calculer
  for (let z = z0; z < z0 + C; z++) { for (let i = 0; i < C + 4; i++) { const X = x0 + i - 2; let m = 0; if (X >= 0 && X < NX) for (let Z = Math.max(0, z - 2), F = Math.min(NX - 1, z + 2); Z <= F; Z++) if (P[Z * NX + X] > EPS) { m = 1; break; } COL[i] = m; } // colonnes où il y a de l'eau tout près
    for (let x = x0, q = z * NX + x0, i = 0; x < x0 + C; x++, q++, i++) { let L = 0, u = 0, v = 0; const p = P[q], h = haut[q];
    if (p > EPS) { L = h + p; u = VU[q]; v = VV[q]; } else { let s = 0, n = 0; if (COL[i] | COL[i + 1] | COL[i + 2] | COL[i + 3] | COL[i + 4]) for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= NX || Z >= NX) continue; const r = Z * NX + X; if (P[r] > EPS && !mer[r]) { const w = 1 / (a * a + b * b); s += (haut[r] + P[r]) * w; n += w; } } L = n ? Math.min(s / n, h + .02) : h < 0 ? h - .6 : 0; }
    const H = Math.round(L * 2) / 2, k = q * 4; E16[k] = demi(H); E16[k + 1] = demi(L - H); E16[k + 2] = demi(u); E16[k + 3] = demi(v); } } return true; }
const COL = new Uint8Array(C + 4);
export function majEau(dt, cx, cz, vent) {
  const t0 = performance.now(); reste = Math.min(reste + dt, PAS * 1.6); // si l'image traîne, l'eau ralentit un peu au lieu d'en rajouter
  while (reste >= PAS) { reste -= PAS; actifs.length = 0; for (let c = 0; c < NC * NC; c++) if (eveil[c] > 0) actifs.push(c);
    if (actifs.length > limite) { const d = c => Math.hypot(X0 + (c % NC + .5) * C * VX - cx, X0 + ((c / NC | 0) + .5) * C * VX - cz); actifs.sort((a, b) => d(a) - d(b)); actifs.length = limite; } const t1 = performance.now();
    ajout.length = 0; const A = new Float32Array(actifs.length); for (let i = 0; i < actifs.length; i++) A[i] = vitesses(actifs[i], PAS); for (let i = 0; i < actifs.length; i++) { const c = actifs[i], a = Math.max(A[i], niveaux_(c, PAS)); eveil[c] -= PAS; if (a > 8e-4) eveil[c] = Math.max(eveil[c], 1); sale[c] = saleE[c] = vivant[c] = 1; if (eveil[c] <= 0) { eveil[c] = 0; endormir(c); } } for (const c of ajout) niveaux_(c, 0); const ms = performance.now() - t1; if (actifs.length >= 40) limite = serre(ms > 2.6 ? limite * .85 | 0 : ms < 1.8 ? limite + 2 : limite, 36, 150); }
  if ((tFeu += dt) > .1) { majFeu(tFeu, vent || { x: 0, z: 0 }); tFeu = 0; } vieillir(dt); stats.carres = actifs.length; stats.ms += (performance.now() - t0 - stats.ms) * .1;
}
function endormir(c) { const x0 = c % NC * C, z0 = (c / NC | 0) * C; for (let z = z0; z < z0 + C; z++) { const q = z * NX + x0; for (const a of [VU, VV, FU, FV]) a.fill(0, q, q + C); } }
function vieillir(dt) { // chaque carré marqué repasse toutes les deux secondes environ
  tVieux += dt; const n = Math.min(NC * NC, Math.ceil(NC * NC * dt / 2)); for (let i = 0; i < n; i++) { kV = (kV + 1) % (NC * NC); if (!vivant[kV]) continue; const x0 = kV % NC * C, z0 = (kV / NC | 0) * C; let reste = 0, change = 0;
    for (let z = z0; z < z0 + C; z++) for (let x = x0, k = (z * NX + x0) * 4; x < x0 + C; x++, k += 4) { const a = T[k], b = T[k + 1], c = T[k + 2]; if (!(a | b | c)) continue; reste = change = 1; if (a && a <= 200) T[k] = a > 4 ? a - 4 : 0; if (b) T[k + 1] = b > 5 ? b - 5 : 0; if (b && b < 60) T[k + 2] = Math.max(c, 120); else if (c && P[k >> 2] < .015) T[k + 2] = c > 7 ? c - 7 : 0; } vivant[kV] = reste; if (change) sale[kV] = 1; }
}

// ---------- rides fines ----------
const NR = 256, RL = 48, rides = { a: null, b: null, x: 0, z: 0, l: [], t: 0 }; const VS = `varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const ride = (x, z, r, f) => { if (rides.l.length < 60) rides.l.push([x, z, r, f]); };
let quad, mPas, mGoutte, gouttes, camQ;
function preparerRides() { const t = () => new THREE.WebGLRenderTarget(NR, NR, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rides.a = t(); rides.b = t(); camQ = new THREE.Camera;
  mPas = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: null }, dec: { value: new THREE.Vector2 } }, vertexShader: VS, fragmentShader: `varying vec2 v; uniform sampler2D a; uniform vec2 dec; void main(){ vec2 u=v+dec; float e=${(1 / NR).toFixed(6)}; vec4 c=texture2D(a,u); float m=(texture2D(a,u+vec2(e,0.)).r+texture2D(a,u-vec2(e,0.)).r+texture2D(a,u+vec2(0.,e)).r+texture2D(a,u-vec2(0.,e)).r)*.25; float w=c.g+(m-c.r)*.30; w*=.986; float h=(c.r+w)*.997; vec2 b=abs(v-.5)*2.; float f=1.-smoothstep(.86,.99,max(b.x,b.y)); if(max(abs(u.x-.5),abs(u.y-.5))>.5) f=0.; gl_FragColor=vec4(h*f,w*f,0.,1.); }` });
  quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mPas); quad.frustumCulled = false;
  const g = new THREE.InstancedBufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new THREE.InstancedBufferAttribute(new Float32Array(240), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aG', at); g.instanceCount = 0;
  mGoutte = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `attribute vec4 aG; varying vec2 v; varying float f; void main(){ v=position.xy; f=aG.w; gl_Position=vec4(aG.xy+position.xy*aG.z,0.,1.); }`, fragmentShader: `varying vec2 v; varying float f; void main(){ float r=dot(v,v); gl_FragColor=vec4(f*(1.-r*2.6)*exp(-r*3.2)*step(r,1.),0.,0.,0.); }` }); gouttes = new THREE.Mesh(g, mGoutte); gouttes.frustumCulled = false; }
export function chaufferRides(r) { if (!rides.a) preparerRides(); ride(0, 0, 1, 0); r.setRenderTarget(rides.b); quad.material = mPas; mPas.uniforms.a.value = rides.a.texture; r.render(quad, camQ); gouttes.geometry.instanceCount = 1; r.render(gouttes, camQ); rides.l.length = 0; } // compiler avant de jouer
export function versCarte(r, cam, dt) { // une fois par image, avant le rendu
  let n = 0; const cx = vers(cam.x) / C, cz = vers(cam.z) / C, l = []; for (let c = 0; c < NC * NC; c++) if (sale[c]) l.push([c, Math.hypot(c % NC + .5 - cx, (c / NC | 0) + .5 - cz) - sale[c] * .02]); if (l.length > 26) l.sort((a, b) => a[1] - b[1]);
  if (l.length && cT.debut(r)) { const E = [], t0 = performance.now(); for (const [c] of l) { if (n++ >= 26 || performance.now() - t0 > 2.5) { if (sale[c] < 250) sale[c]++; continue; } sale[c] = 0; cT.poser(c); if (saleE[c]) { saleE[c] = 0; if (ecrire(c)) E.push(c); } } if (E.length && cE.debut(r)) for (const c of E) cE.poser(c); }
  if (!rides.a) preparerRides(); rides.t = Math.min(rides.t + dt, 1 / 30); const cel = RL / NR; let fait = false;
  while (rides.t >= 1 / 62 || !fait && rides.l.length) { rides.t -= 1 / 60; const X = Math.round(cam.x / cel) * cel, Z = Math.round(cam.z / cel) * cel; mPas.uniforms.a.value = rides.a.texture; mPas.uniforms.dec.value.set((X - rides.x) / RL, (Z - rides.z) / RL); rides.x = X; rides.z = Z; quad.material = mPas; r.setRenderTarget(rides.b); r.render(quad, camQ);
    if (!fait && rides.l.length) { const at = gouttes.geometry.attributes.aG, a = at.array; rides.l.forEach(([x, z, R, f], i) => { a[i * 4] = (x - X) / RL * 2; a[i * 4 + 1] = (z - Z) / RL * 2; a[i * 4 + 2] = R / RL * 2; a[i * 4 + 3] = f; }); at.needsUpdate = true; gouttes.geometry.instanceCount = rides.l.length; rides.l.length = 0; r.render(gouttes, camQ); } fait = true; [rides.a, rides.b] = [rides.b, rides.a]; if (rides.t < 0) rides.t = 0; }
  U.uRides.value = rides.a.texture; U.uRidesO.value.set(rides.x, rides.z, RL);
}

export function guerir(x, z, r) { toucher(disque(x, z, r, (q, d) => { const k = q * 4; if (T[k] > 0) T[k] *= d * .6; if (T[k + 1] > 0) T[k + 1] *= d; T[k + 2] = Math.max(T[k + 2], 90 * (1 - d)); }), .1); } // l'herbe repousse
