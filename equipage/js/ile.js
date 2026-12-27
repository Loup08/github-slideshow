// Le monde sans fin : chaque case du ciel tire son île au sort, toujours la même pour un même voyage. Aucune image ici.
const serre = (x, a, b) => Math.min(b, Math.max(a, x)), al = (a, b, t) => a + (b - a) * t, H = Math.hypot;
export const doux = (a, b, x) => { const t = serre((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function hasard(n) { let a = n >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mele = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function bruit(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10); return al(al(mele(i, j, s), mele(i + 1, j, s), a), al(mele(i, j + 1, s), mele(i + 1, j + 1, s), a), b) * 2 - 1; }
export function nuage(x, y, s, n = 4) { let v = 0, a = .5, f = 1; for (let i = 0; i < n; i++) { v += a * bruit(x * f, y * f, s + i * 17); a *= .5; f *= 2.03; } return v; }
export const CASE = 250, LARGE = 16;     // LARGE : du bord du quai à l'axe du vaisseau
const GENRES = ['chenaie', 'cerisaie', 'sapiniere', 'lande'], RUINES = ['cabane', 'epave', 'temple', 'fanal', null];
const A = ['Brume', 'Corne', 'Vieille', 'Haute', 'Pierre', 'Mousse', 'Claire', 'Sourde', 'Grive', 'Cendre'], B = ['du Pendu', 'aux Loirs', 'du Vent', 'des Mousses', 'perdue', 'aux Pies', 'du Guet', 'des Tisserands', 'endormie', 'du Fanal'];
/** fiche d'une île (légère) ; null si la case est vide */
export function fiche(graine, ci, cj) {
  const r = hasard(mele(ci, cj, graine) * 4294967296), depart = ci === 0 && cj === -1; if (!depart && r() > .78) return null; if (ci === 0 && cj === 0) return null;
  const R = depart ? 34 : 25 + r() * 15, m = CASE / 2 - R - 24, genre = depart ? 'chenaie' : GENRES[Math.floor(r() * 4)], base = depart ? 'cabane' : RUINES[Math.floor(r() * 5)];
  return { id: ci + ',' + cj, X: depart ? 30 : (ci + .5) * CASE - CASE / 2 + (r() * 2 - 1) * m, Z: depart ? -205 : (cj + .5) * CASE - CASE / 2 + (r() * 2 - 1) * m, R, genre, base, s: Math.floor(r() * 1e6), nom: `Île ${A[Math.floor(r() * 10)]} ${B[Math.floor(r() * 10)]}`.replace(/Île (Haute|Vieille|Claire|Sourde)/, '$1 île'), a: null, D: R + LARGE };
}
const bord = (i, t) => { const c = i.c, k = doux(.1, .75, Math.abs(Math.atan2(Math.sin(t), Math.cos(t)))); return i.R * (1 + k * (.085 * Math.sin(2 * t + c[0]) + .055 * Math.sin(3 * t + c[1]) + .035 * Math.sin(5 * t + c[2]) + .018 * Math.sin(9 * t + c[3]))); };
export const rayon = bord;
const seg = (x, z, P) => { let m = 1e9, at = 0, L = 0; for (let k = 0; k < P.length - 1; k++) { const [a, b] = P[k], [c, d] = P[k + 1], l = (c - a) ** 2 + (d - b) ** 2, t = serre(((x - a) * (c - a) + (z - b) * (d - b)) / l, 0, 1), q = H(x - a - (c - a) * t, z - b - (d - b) * t); if (q < m) { m = q; at = k + t; } } return [m, at / (P.length - 1)]; };
export const N = 121;
/** relief, chemins, plantes, choses à ramasser. Repère de l'île : le quai est vers +x */
export function former(i) { if (!i.pret) { i.gen ||= etapes(i); for (const _ of i.gen); i.gen = null; } return i; }
export function* etapes(i) {
  const r = hasard(i.s * 7 + 3), sg = r() < .5 ? -1 : 1, R = i.R; i.c = [r() * 6, r() * 6, r() * 6, r() * 6]; const g = i.s % 9999;
  const polar = (a, d) => [Math.cos(a) * d * R, Math.sin(a) * d * R], col = polar(Math.PI - sg * (.5 + r() * .4), .48), cr = R * (.40 + r() * .08), ch = (i.genre === 'lande' ? 8 : 5) + r() * 6, base = i.base ? polar(sg * (1.15 + r() * .25), .47) : polar(sg * 1.2, .45), rb = i.base ? { cabane: 7.5, epave: 7.5, temple: 7.2, fanal: 4.5 }[i.base] : 3, ab = Math.atan2(-base[1], R * .45 - base[0]);
  const mare = r() < .66 || i.genre === 'cerisaie' ? polar(-sg * (1.1 + r() * .3), .50) : null, rm = 4.2 + r() * 1.6, am = mare ? Math.atan2(mare[1], mare[0]) : 0, chemin = [[R - 3, 0], [R * .62, sg * 1.5], [R * .36, sg * R * .14], [base[0] + Math.cos(ab) * (rb - 1.4), base[1] + Math.sin(ab) * (rb - 1.4)]], sentier = [chemin[2], [col[0] * .3 + R * .06, col[1] * .35], [col[0] * .72, col[1] * .72]];
  const brut = (x, z) => { const d = H(x - col[0], z - col[1]) / cr + nuage(x * .09, z * .09, g + 5, 3) * .34, dv = Math.atan2(z - col[1], x - col[0]) - Math.atan2(-col[1], -col[0]), k = Math.max(0, Math.cos(dv)) ** 2, m = 1 - doux(.62 - .55 * k, .98, d); const t = m * ch, p = Math.floor(t / 2.6) * 2.6 + 2.6 * doux(.35, .75, (t % 2.6) / 2.6); return 1.0 + nuage(x * .045, z * .045, g, 4) * 2.4 + al(p, t, .35 + .65 * k); };
  const hb = brut(...base) * .6 + .5, he = mare ? Math.min(brut(...mare), 1.2) - .1 : 0; i.eau = mare ? { x: mare[0], z: mare[1], r: rm, a: am, y: he } : null;
  const haut = (x, z) => {
    let h = brut(x, z); const [dc, tc] = seg(x, z, chemin); h = al(h, al(.15, hb, doux(.1, .95, tc)), 1 - doux(1.2, 5.5, dc)); const [ds] = seg(x, z, sentier); h = al(h, h * .5 + .5 * brut(x * .97, z * .97), 1 - doux(.8, 3, ds)); h = al(hb, h, doux(rb, rb + 5, H(x - base[0], z - base[1]))); h = al(.02, h, doux(3.5, 14, H(x - R, z * .9)));
    if (mare) { const dx = x - mare[0], dz = z - mare[1], u = dx * Math.cos(am) + dz * Math.sin(am), v = -dx * Math.sin(am) + dz * Math.cos(am) + Math.sin(u * .35) * .7, dm = Math.min(H(dx, dz) - rm + nuage(x * .3, z * .3, g + 9, 2) * .9, u > 0 ? Math.abs(v) - 1.25 : 1e9); const dv = dm < 0 ? -.10 - Math.min(.45, -dm * .42) : dm * .35; h = al(he + dv, h, doux(.3, 4.5, dm)); }
    const q = H(x, z) / bord(i, Math.atan2(z, x)); return h - doux(.93, 1.01, q) * (H(x - R, z) < 5 ? .1 : .8);
  };
  const L = R * 1.16, sol = i.sol = new Float32Array(N * N); i.L = L; for (let b = 0; b < N; b++) { if (b % 6 === 5) yield; for (let a = 0; a < N; a++) sol[b * N + a] = haut((a / (N - 1) * 2 - 1) * L, (b / (N - 1) * 2 - 1) * L); } i.chemin = chemin; i.sentier = sentier; i.baseP = { x: base[0], z: base[1], y: hb, r: rb, a: 0 };
  // la façade (côté -y du modèle, donc +z dans le jeu) regarde le chemin
  i.baseP.a = Math.PI / 2 - ab; const pente = (x, z) => H(alt(i, x + .5, z) - alt(i, x - .5, z), alt(i, x, z + .5) - alt(i, x, z - .5));
  // ---------- choses posées ----------
  const G = new Map(), cl = (x, z) => Math.floor(x / 3) + ',' + Math.floor(z / 3), voisin = (x, z, d) => { const a = Math.floor(x / 3), b = Math.floor(z / 3); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const o of G.get((a + u) + ',' + (b + v)) || []) if (H(o[0] - x, o[1] - z) < Math.max(d, o[2])) return true; return false; }, noter = (x, z, d) => { const k = cl(x, z); G.has(k) || G.set(k, []); G.get(k).push([x, z, d]); };
  const place = (d, o = {}) => { for (let t = 0; t < (o.t || 24); t++) { const a = r() * 6.2832, q = Math.sqrt(r()) * (o.q || .90), x = Math.cos(a) * q * R, z = Math.sin(a) * q * R; if (H(x, z) > bord(i, a) * .92 || H(x - R, z) < (o.quai || 7) || H(x - base[0], z - base[1]) < rb + (o.b ?? 1.2) || seg(x, z, chemin)[0] < (o.c ?? 1.7) || seg(x, z, sentier)[0] < (o.c ?? 1.4) * .8 || pente(x, z) > (o.p ?? .75)) continue; if (mare && alt(i, x, z) < he + .12 && H(x - mare[0], z - mare[1]) < R) { const dx = x - mare[0], dz = z - mare[1]; if (H(dx, dz) < rm + 2 || dx * Math.cos(am) + dz * Math.sin(am) > 0) continue; } if (o.si && !o.si(x, z)) continue; if (voisin(x, z, d)) continue; noter(x, z, d); return [x, z]; } return null; };
  i.choses = []; i.decor = []; let n = 0; const chose = (t, x, z, o) => i.choses.push({ i: n++, t, x, z, y: alt(i, x, z), a: r() * 6.28, k: 1, r: .4, ...o });
  const ESS = { chenaie: ['chene', 'chene', 'hetre'], cerisaie: ['cerisier', 'cerisier', 'cerisier', 'hetre'], sapiniere: ['pin', 'pin', 'sapin'], lande: ['mort', 'sapin', 'chene'] }[i.genre], nb = Math.round(R * R * { chenaie: .040, cerisaie: .036, sapiniere: .050, lande: .016 }[i.genre]);
  const coffres = i.base ? { cabane: [[1.9, -1.2], null], epave: [[-.2, -2.35]], temple: [], fanal: [[1.9, 1.6]] }[i.base].filter(Boolean) : []; const tour = (x, z) => { const c = Math.cos(i.baseP.a), s = Math.sin(i.baseP.a); return [base[0] + x * c + z * s, base[1] - x * s + z * c]; }; i.tour = tour;
  for (const [x, z] of coffres) { const [a, b] = tour(x, z); chose('coffre', a, b, { y: hb + (i.base === 'cabane' ? .13 : 0), a: i.baseP.a + (i.base === 'cabane' ? Math.PI : .4), r: .55 }); } if (i.base === 'temple') { const [a, b] = tour(0, 0); chose('coeur', a, b, { y: hb + 2.3, a: 0, r: 1.0 }); } if (i.base === 'fanal') { const [a, b] = tour(0, 2.7); chose('fanal', a, b, { y: hb, r: 0 }); }
  if (i.base === 'cabane') for (const [x, z] of [[4.6, 3.6]]) { const [a, b] = tour(x, z); chose('caisse', a, b, { y: hb, r: .55 }); }
  { const p = place(2, { q: .85, p: .55, c: 2.5 }); if (p && (!i.base || r() < .45)) chose('coffre', ...p, { r: .55 }); const q = place(2, { q: .8, p: .6 }); if (q) chose('caisse', ...q, { r: .55 }); }
  for (let k = 0; k < 3 + (i.genre === 'lande' ? 3 : 0); k++) { const p = place(2.4, { p: .9 }); if (p) chose('minerai', ...p, { r: .95, k: .85 + r() * .3 }); } for (let k = 0; k < 3; k++) { const p = place(2.4, { p: .9 }); if (p) chose('houille', ...p, { r: .85, k: .9 + r() * .3 }); } for (let k = 0; k < 1 + (i.genre === 'lande' ? 2 : r() * 2 | 0); k++) { const p = place(2.4, { p: 1.2, si: (x, z) => alt(i, x, z) > 2.2 }); if (p) chose('cristal', ...p, { r: .7, k: .8 + r() * .5 }); }
  for (let k = 0; k < nb; k++) { const p = place(2.6 + r() * 1.6, { quai: 13, b: 2.6, c: 2.1, t: 16 }); if (k % 12 === 0) yield; if (p) chose('arbre', ...p, { e: ESS[r() * ESS.length | 0], k: .72 + r() * .55, r: .34 }); }
  const dec = (t, nn, d, o, k0, k1, ray = 0) => { for (let k = 0; k < nn; k++) { const p = place(d, o); if (p) i.decor.push({ t, x: p[0], z: p[1], y: alt(i, ...p), a: r() * 6.28, k: k0 + r() * (k1 - k0), r: ray, g: r() }); } };
  for (let k = 0; k < 3; k++) dec('rocher' + k, 4, 1.9, { p: 1.6, quai: 8 }, .5, 1.5, .8); dec(i.genre === 'cerisaie' ? 'rosier' : 'buisson', 26, 1.1, { p: .9, c: 1.5 }, .7, 1.5); dec('fougere', 46, .8, { p: 1.0, c: 1.3 }, .6, 1.25);
  yield; // obstacles, rangés par cases de 3 m
  i.obst = new Map(); const obs = (x, z, q, o) => { const a = Math.floor((x - q) / 3), b = Math.floor((x + q) / 3), c = Math.floor((z - q) / 3), d = Math.floor((z + q) / 3); for (let u = a; u <= b; u++) for (let v = c; v <= d; v++) { const k = u + ',' + v; i.obst.has(k) || i.obst.set(k, []); i.obst.get(k).push([x, z, q, o]); } };
  for (const o of i.choses) if (o.r) obs(o.x, o.z, o.r * (o.t === 'arbre' ? 1 : o.k), o); for (const o of i.decor) if (o.r) obs(o.x, o.z, o.r * o.k, o); const mur = (a, b, c, d) => { const l = H(c - a, d - b), k = Math.ceil(l / .3); for (let q = 0; q <= k; q++) obs(...tour(a + (c - a) * q / k, b + (d - b) * q / k), .14, null); };
  if (i.base === 'cabane') { mur(-3, 2.5, -.75, 2.5); mur(.75, 2.5, 3, 2.5); mur(-3, -2.5, 3, -2.5); mur(-3, -2.5, -3, 2.5); mur(3, -2.5, 3, 2.5); for (const [x, z, q] of [[2.35, -1.95, .55], [-2.5, -1.65, .5], [-1.8, -1.65, .5], [-1.2, 5.2, .75], [3.9, -1.2, .5], [3.75, -2.35, .35], [4.35, -2.15, .35], [3.8, 1.5, .55], [4.8, .2, .55], [-3.5, -.2, .45], [-3.1, 5.6, .5], [-2.6, 6.8, .4]]) obs(...tour(x, z), q, null); }
  if (i.base === 'epave') { for (let q = -4.4; q < 4.5; q += .8) obs(...tour(q, 0), 1.75 * (1 - Math.abs(q / 5.2) ** 2.6) + .15, null); for (const [x, z, q] of [[-1.6, 3.4, .5], [1.4, -3.1, .5], [3.2, 2.9, .4], [5.6, -.2, .8]]) obs(...tour(x, z), q, null); }
  if (i.base === 'temple') for (let k = 0; k < 9; k++) { const a = k * 2 * Math.PI / 9 + .35; obs(...tour(4.1 * Math.cos(a), -4.1 * Math.sin(a)), .5, null); } if (i.base === 'fanal') obs(...tour(0, 0), 2.1, null);
  // ombre douce au pied des choses, pour le sol
  i.ombres = [...i.choses.filter(o => o.t === 'arbre').map(o => [o.x, o.z, 2.6 * o.k, .42]), ...i.choses.filter(o => o.r > .5).map(o => [o.x, o.z, 1.4 * o.k, .5]), ...i.decor.filter(o => o.r).map(o => [o.x, o.z, 1.5 * o.k, .5]), ...i.decor.filter(o => !o.r).map(o => [o.x, o.z, .9 * o.k, .35])]; i.haut = haut; i.pret = true;
}
/** hauteur du terrain (interpolée dans la grille, donc identique au maillage) */
export function alt(i, x, z) { const u = serre((x / i.L * .5 + .5) * (N - 1), 0, N - 1.001), v = serre((z / i.L * .5 + .5) * (N - 1), 0, N - 1.001), a = u | 0, b = v | 0, s = u - a, t = v - b, S = i.sol, k = b * N + a; return al(al(S[k], S[k + 1], s), al(S[k + N], S[k + N + 1], s), t); }
/** hauteur où l'on marche sur l'île, ou null */
export function marche(i, x, z) {
  if (Math.abs(z) < 1.12 && x > i.R - 3.2 && x < i.R + 5.05) return Math.max(.04, x < i.R - 1 ? alt(i, x, z) : 0); if (H(x, z) > bord(i, Math.atan2(z, x)) * .955) return null; let h = alt(i, x, z); const b = i.baseP, dx = x - b.x, dz = z - b.z;
  if (i.base === 'temple') { const d = H(dx, dz); if (d < 6.3) h = Math.max(h, b.y + (d < 5.1 ? .62 : d < 5.7 ? .44 : .22)); } else if (i.base === 'cabane') { const c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < 3 && Math.abs(v) < 2.55) h = Math.max(h, b.y + .13); }
  return h;
}
export function bute(i, x, z, r) { for (const o of i.obst.get(Math.floor(x / 3) + ',' + Math.floor(z / 3)) || []) if (!(o[3]?.pris) && (o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + r) ** 2) return true; return false; }
