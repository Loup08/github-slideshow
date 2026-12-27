// Le corps du mage joue de vrais mouvements : chaque os garde une rotation (quaternion), et tout se mélange sans casser les bras.
import M from './mouvements.js';
const oct = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const D = new Int16Array(oct(M.d)), NO = M.os.length, PAS = NO * 3 + 1, TAU = Math.PI * 2; M.d = null;
export const VRAIS = M, serre = (v, a, b) => v < a ? a : v > b ? b : v; const doux = u => { u = serre(u, 0, 1); return u * u * (3 - 2 * u); };
// ---------- petits calculs sur les quaternions rangés à la suite ----------
export function versQ(x, y, z, o, i) { const a = Math.cos(x / 2), b = Math.sin(x / 2), c = Math.cos(y / 2), d = Math.sin(y / 2), e = Math.cos(z / 2), f = Math.sin(z / 2); o[i] = c * b * e + d * a * f; o[i + 1] = d * a * e - c * b * f; o[i + 2] = c * a * f - d * b * e; o[i + 3] = c * a * e + d * b * f; } // Y·X·Z, comme euler() de troupe.js
export function fondre(a, i, b, j, w) { let d = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3], s = 1; if (d < 0) { d = -d; s = -1; } let u = 1 - w, v = w; if (d < .995) { const t = Math.acos(d), n = Math.sin(t); u = Math.sin(u * t) / n; v = Math.sin(v * t) / n; } let l = 0; for (let k = 0; k < 4; k++) { const x = a[i + k] * u + b[j + k] * v * s; a[i + k] = x; l += x * x; } l = 1 / Math.sqrt(l); for (let k = 0; k < 4; k++) a[i + k] *= l; }
function fois(a, i, b, j, o, k) { const x = a[i], y = a[i + 1], z = a[i + 2], w = a[i + 3], p = b[j], q = b[j + 1], r = b[j + 2], s = b[j + 3]; o[k] = w * p + x * s + y * r - z * q; o[k + 1] = w * q - x * r + y * s + z * p; o[k + 2] = w * r + x * q - y * p + z * s; o[k + 3] = w * s - x * p - y * q - z * r; }
function inverseFois(a, i, b, j, o, k) { const x = -a[i], y = -a[i + 1], z = -a[i + 2], w = a[i + 3], p = b[j], q = b[j + 1], r = b[j + 2], s = b[j + 3]; o[k] = w * p + x * s + y * r - z * q; o[k + 1] = w * q - x * r + y * s + z * p; o[k + 2] = w * r + x * q - y * p + z * s; o[k + 3] = w * s - x * p - y * q - z * r; }
export function matrice(q, i, m) { const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3]; m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y - z * w); m[2] = 2 * (x * z + y * w); m[3] = 2 * (x * y + z * w); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z - x * w); m[6] = 2 * (x * z - y * w); m[7] = 2 * (y * z + x * w); m[8] = 1 - 2 * (x * x + y * y); }
// ---------- lire une image d'un extrait ; rend la hauteur du bassin ----------
const A = new Float32Array(4), B = new Float32Array(4);
export function image(c, f, o, tourne) { const [d, n] = M.clips[c]; if (tourne) { const m = n - 1; f = ((f % m) + m) % m; } else f = serre(f, 0, n - 1.001); const i = f | 0, u = f - i, p = (d + i) * PAS, q = p + PAS; for (let k = 0; k < NO; k++) { let s = 0, t = 0; for (let r = 0; r < 3; r++) { const x = D[p + k * 3 + r] / 32767, y = D[q + k * 3 + r] / 32767; A[r] = x; B[r] = y; s += x * x; t += y * y; } A[3] = Math.sqrt(Math.max(0, 1 - s)); B[3] = Math.sqrt(Math.max(0, 1 - t)); fondre(A, 0, B, 0, u); o.set(A, k * 4); } return (D[p + PAS - 1] * (1 - u) + D[q + PAS - 1] * u) / 8000; }
const X = new Float32Array(NO * 4), Y = new Float32Array(NO * 4), Z = new Float32Array(NO * 4), t4 = new Float32Array(4), t5 = new Float32Array(4);
const melange = (a, b, w) => { if (w < .002) return; for (let k = 0; k < NO; k++) fondre(a, k * 4, b, k * 4, w); };
export const ORDRE = Object.fromEntries(M.os.map((n, i) => [n, i]));
const O = ORDRE, HAUTS = ['buste', 'tete', 'brasG', 'avantG', 'mainG', 'brasD', 'avantD', 'mainD'].map(n => O[n]), BASS = ['cuisseG', 'tibiaG', 'piedG', 'cuisseD', 'tibiaD', 'piedD'].map(n => O[n]);
const entre = (a, b, x) => doux((x - a) / (b - a)), L = (a, b, k) => a + (b - a) * k;
// ---------- marcher, courir, sauter, nager ----------
export function preparer(e, id) { if (!e.q) { e.q = new Float32Array(NO * 4); e.qi = new Int8Array(64).fill(-1); M.os.forEach((n, i) => { e.qi[id[n]] = i; }); } const o = e.os; for (let k = 0; k < NO; k++) { const i = id[M.os[k]] * 3; versQ(o[i], o[i + 1], o[i + 2], e.q, k * 4); } }
export function allure(e, id) { preparer(e, id); const b = M.boucles, r = 1 - e.air, vo = e.vole || 0, na = e.nage || 0, sp = (e.sprint || 0) * r, a = Math.min(1.1, e.al), f = (n, v) => { const [c, p] = b[n], N = M.clips[c][1] - 1; return image(c, v === undefined ? ((e.pas - Math.PI / 2) / TAU + p) * N : v, n === 'repos' || n === 'garde' || v !== undefined ? Y : Y, true); };
  // au sol : immobile → marche → course → sprint, sur la même foulée
  let h = image(b.repos[0], e.t * 30, X, true); const m = entre(.03, .22, a), t = entre(.36, .66, a); if (m > .002) { const y = f('marche'); melange(X, Y, m); h = L(h, y, m); } if (t > .002) { const y = f('trot'); melange(X, Y, t); h = L(h, y, t); } if (sp > .01) { const y = f('sprint'); melange(X, Y, sp); h = L(h, y, sp); }
  // en l'air : la montée garde l'élan, la descente ouvre les bras
  const sa = e.air * (1 - vo) * (1 - na); if (sa > .01) { const mo = e.monte || 0; f('air', e.t * 30); melange(X, Y, sa * (1 - .35 * Math.max(0, mo))); f('ninja', e.t * 26); melange(X, Y, sa * .75 * Math.max(0, -mo)); h *= 1 - sa; }
  if (na > .01) { const n = Math.min(1, a * 2.2); f('flotte', e.t * 30); Z.set(Y); f('nage', e.t * 40); melange(Z, Y, n); melange(X, Z, na * (1 - vo)); h *= 1 - na; }
  const w = 1 - vo; melange(e.q, X, w); // le vol garde ses poses à lui
  const inc = (k, x, z) => { versQ(x, 0, z, t4, 0); fois(e.q, k * 4, t4, 0, t5, 0); e.q.set(t5, k * 4); }, vi = e.vire || 0, ac = e.acc || 0, g = r * w * (1 - na); if (na > .01 && e.pique) inc(O.bassin, e.pique * na * w, 0); if (g > .01) { inc(O.bassin, (ac * .20 + sp * .08) * g, -vi * .42 * g); inc(O.buste, ac * .06 * g, -vi * .18 * g); inc(O.tete, -sp * .10 * g, vi * .25 * g); }
  return h * w; }
export function sur(e, n, x, y, z, w) { versQ(x, y, z, t4, 0); fondre(e.q, O[n] * 4, t4, 0, w); }
export function ajouter(e, n, x, y, z) { versQ(x, y, z, t4, 0); fois(e.q, O[n] * 4, t4, 0, t5, 0); e.q.set(t5, O[n] * 4); } // une rotation de plus, par-dessus le mouvement
export function regarder(e, x, y, z, w) { fois(e.q, O.bassin * 4, e.q, O.buste * 4, t4, 0); versQ(x, y, z, F2, 0); inverseFois(t4, 0, F2, 0, t5, 0); fondre(e.q, O.tete * 4, t5, 0, w); } // la tête garde un cap à elle, quoi que fasse le dos
export function garde(e, w) { image(M.boucles.garde[0], e.t * 30, Y, true); for (const k of [O.bassin, ...HAUTS.slice(0, 2), ...BASS]) fondre(e.q, k * 4, Y, k * 4, w); }
// ---------- un geste : l'image du mouvement à l'instant t ----------
const F1 = new Float32Array(NO * 4), F2 = new Float32Array(4), RIEN = new Float32Array([0, 0, 0, 1]);
const MIR = M.os.map(n => { const k = n.endsWith('G') ? M.os.indexOf(n.slice(0, -1) + 'D') : n.endsWith('D') ? M.os.indexOf(n.slice(0, -1) + 'G') : -1; return k < 0 ? M.os.indexOf(n) : k; }), FM = new Float32Array(NO * 4);
const retourner = q => { FM.set(q); for (let k = 0; k < NO; k++) { const i = MIR[k] * 4, o = k * 4; q[o] = FM[i]; q[o + 1] = -FM[i + 1]; q[o + 2] = -FM[i + 2]; q[o + 3] = FM[i + 3]; } }; // le même mouvement, vu dans une glace
export function gesteVrai(e, a, w) { const [c, j, d, T, plus] = a.g.vrai, N = M.clips[c][1], t = a.t; let f = t < d ? j * Math.pow(t / d, 1.22) : j + (N - 1 - j) * (u => .55 * u + .45 * (1 - (1 - u) * (1 - u)))(Math.min(1, (t - d) / Math.max(.1, T - d))); if (a.tenu > 0 && t <= d + .02) f = j + 1.5 + 1.5 * Math.sin(a.tenu * 5.2); const h = image(c, f, F1, false); if (a.g.vrai[6]) retourner(F1);
  if (a.deQ) { const u = Math.min(1, t / Math.min(.12, d * .8)); if (u < 1) for (let k = 0; k < NO; k++) { F2.set(a.deQ.subarray(k * 4, k * 4 + 4)); fondre(F2, 0, F1, k * 4, doux(u)); F1.set(F2, k * 4); } }
  // au départ du sort, le bras se tend pour de bon vers la cible (dans le repère du mage, quel que soit le mouvement du torse)
  const vise = a.g.vrai[5]; if (vise) { const v = t < d ? doux(1 - (d - t) / (d * .55)) : doux(1 - (t - d - .07) / .20) + (a.tenu > 0 ? 1 : 0), k = Math.min(1, v) * .88; if (k > .01) { fois(F1, O.bassin * 4, F1, O.buste * 4, t4, 0); for (const [c, g] of vise === 2 ? [['D', 1], ['G', -1]] : [['D', 0]]) { const s = c === 'D' ? 1 : -1; versQ(-1.52 + (e.pente || 0), s * (vise === 2 ? .10 : -.06), 0, F2, 0); inverseFois(t4, 0, F2, 0, t5, 0); fondre(F1, O['bras' + c] * 4, t5, 0, k); versQ(-.14, 0, 0, F2, 0); fondre(F1, O['avant' + c] * 4, F2, 0, k); versQ(vise > 2 ? -.05 : -1.0, 0, 0, F2, 0); fondre(F1, O['main' + c] * 4, F2, 0, k * .85); } } }
  // la tête regarde la cible, même quand le corps tourne
  { fois(F1, O.bassin * 4, F1, O.buste * 4, t4, 0); inverseFois(t4, 0, RIEN, 0, t5, 0); if (plus < 1) fondre(F1, O.tete * 4, t5, 0, .55); borner(F1, O.tete * 4, .95); }
  // en courant, les jambes continuent de courir et le haut du corps fait le geste
  const libre = a.g.libre || plus > 0, lw = libre ? w : w * (1 - Math.min(1, e.al * 1.6) * (1 - e.air) * .92), q = e.q; if (lw < w - .01) { fois(F1, O.bassin * 4, F1, O.buste * 4, t4, 0); const l = Math.min(1, 1.5 / Math.max(.01, 2 * Math.acos(Math.min(1, Math.abs(t4[3]))))); if (l < 1) { F2.set(RIEN); fondre(F2, 0, t4, 0, l); t4.set(F2); } fondre(q, O.bassin * 4, F1, O.bassin * 4, lw); inverseFois(q, O.bassin * 4, t4, 0, t5, 0); fondre(q, O.buste * 4, t5, 0, w); } else { fondre(q, O.bassin * 4, F1, O.bassin * 4, lw); fondre(q, O.buste * 4, F1, O.buste * 4, w); }
  for (let i = 1; i < HAUTS.length; i++) fondre(q, HAUTS[i] * 4, F1, HAUTS[i] * 4, w); for (const k of BASS) fondre(q, k * 4, F1, k * 4, lw);
  return [h, lw]; }
const borner = (q, i, max) => { const a = 2 * Math.acos(Math.min(1, Math.abs(q[i + 3]))); if (a > max) { F2.set(RIEN); fondre(F2, 0, q, i, max / a); q.set(F2, i); } }; // un cou ne tourne pas à l'envers
// torsion d'un avant-bras, pour que l'épaule en prenne sa part
export const torsion = (e, n) => { const i = O[n] * 4; let t = 2 * Math.atan2(e.q[i + 1], e.q[i + 3]); if (t > Math.PI) t -= TAU; if (t < -Math.PI) t += TAU; return serre(t, -1.3, 1.3); };
