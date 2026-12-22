/* Le film « bande-annonce » : des plans courts, rendus image par image par Cycles (cine.py).  Ici, on ne fait que jouer la scène et noter où est chaque chose. */
const FPSC = 24, L7 = (x, y, z) => [...S2H(7, x, y), .16 + z], Li = (i, x, y, z) => [...S2H(i, x, y), z], mx3 = (a, b, q) => a.map((v, i) => mix(v, b[i], q));
/* n nom · d durée · T instant de la visite joué [début, fin] · a/b caméra au début et à la fin : p position, t point visé, f champ vertical · foc point net · ap ouverture (m) · g groupes éclairés pour de vrai */
const PLANS = [
  {n: 'as', d: 2.2, T: [46.20, 46.84], a: {p: L7(-.20, -.40, HT + .085), t: L7(-.02, -.02, HT + .045), f: 38}, b: {p: L7(-.17, -.36, HT + .115), t: L7(-.055, -.07, HT + .004), f: 34}, foc: L7(-.06, -.085, HT), ap: .0045, g: ['st7', 'apse']},
  {n: 'donne', d: 1.7, T: [46.76, 47.40], a: {p: L7(.52, -.92, HT + .50), t: L7(-.02, .45, HT + .26), f: 44}, b: {p: L7(.44, -.86, HT + .46), t: L7(-.02, .42, HT + .22), f: 42}, foc: L7(0, .75, HT + .40), ap: .005, g: ['st7', 'apse']},
  {n: 'roi', d: 2.0, T: [47.28, 48.0], a: {p: L7(.16, -.52, HT + .30), t: L7(.0, -.05, HT), f: 30}, b: {p: L7(.12, -.48, HT + .26), t: L7(-.0, -.07, HT), f: 27}, foc: L7(0, -.07, HT), ap: .007, g: ['st7', 'apse']},
  {n: 'jetons', d: 2.0, T: [48.62, 49.55], a: {p: L7(.30, -.68, HT + .10), t: L7(.02, -.22, HT + .05), f: 32}, b: {p: L7(.27, -.66, HT + .11), t: L7(.05, -.28, HT + .045), f: 30}, foc: L7(.08, -.38, HT + .03), ap: .0065, g: ['st7', 'apse']},
  {n: 'croupiere', d: 1.8, T: [43.0, 44.6], a: {p: L7(.20, -.55, 1.44), t: L7(0, .95, 1.50), f: 23}, b: {p: L7(.14, -.45, 1.45), t: L7(0, .95, 1.505), f: 21}, foc: L7(0, .84, 1.55), ap: .012, g: ['st7', 'apse']},
  {n: 'portes', d: 3.4, T: [4.0, 7.4], visite: 1, ap: .004, g: ['hall', 'steps']},
  {n: 'allee', d: 3.0, T: [9.0, 12.0], a: {p: [.55, 4.9, .62], t: [-.15, 16, 1.7], f: 62}, b: {p: [.5, 6.6, .70], t: [-.1, 17, 1.75], f: 60}, ap: .004, foc: [0, 11.5, 1.2], g: ['floor']},
  {n: 'couple', d: 1.8, T: [12.6, 14.2], a: {p: [.15, 6.6, 1.55], t: [.92, 13, 1.50], f: 23}, b: {p: [.05, 6.7, 1.55], t: [1.05, 11.5, 1.50], f: 23}, ap: .016, foc: 'fd', g: ['floor']},
  {n: 'jackpot', d: 2.3, T: [15.5, 17.8], a: {p: [-1.75, 9.55, 1.42], t: [-3.7, 10.32, 1.24], f: 40}, b: {p: [-1.95, 9.62, 1.40], t: [-3.7, 10.28, 1.27], f: 38}, ap: .009, foc: [-3.5, 10.2, 1.25], g: ['slotL', 'floor']},
  {n: 'bille', d: 2.3, T: [20.9, 23.0], suit: 'd0_rball', a: {p: Li(0, -1.06, -.62, HT + .46), t: Li(0, -.68, .0, HT + .02), f: 40}, b: {p: Li(0, -.98, -.52, HT + .34), t: Li(0, -.68, .0, HT + .02), f: 36}, ap: .004, foc: 'd0_rball', g: ['st0']},
  {n: 'joie', d: 1.7, T: [22.75, 24.4], a: {p: Li(0, -.30, .72, 1.50), t: Li(0, .42, -1.0, 1.44), f: 36}, b: {p: Li(0, -.26, .62, 1.50), t: Li(0, .42, -1.0, 1.48), f: 33}, ap: .012, foc: Li(0, .42, -.95, 1.5), g: ['st0']},
  {n: 'casse', d: 2.4, T: [37.85, 39.7], a: {p: Li(6, .95, -.22, HT + .13), t: Li(6, -1.2, .16, HT + .20), f: 38}, b: {p: Li(6, .98, -.24, HT + .14), t: Li(6, -1.1, .14, HT + .17), f: 38}, ap: .0028, foc: Li(6, -.9, .1, HT + .1), g: ['st6']},
  {n: 'enseigne', d: 4.6, T: [50.9, 55.5], a: {p: [0, 37.6, 1.70], t: [0, 42.6, 2.05], f: 50}, b: {p: [0, 38.1, 1.66], t: [0, 42.6, 2.08], f: 47}, ap: .006, foc: [0, 41.9, 1.6], g: ['st7', 'apse']}];
{ let t = 0; for (const p of PLANS) { p.t0 = t; p.i0 = Math.round(t * FPSC); t += p.d; p.i1 = Math.round(t * FPSC); } }
const DURC = PLANS[PLANS.length - 1].t0 + PLANS[PLANS.length - 1].d;
const b64 = f => { const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
function planAt(i) { const P = PLANS.find(p => i < p.i1) || PLANS[PLANS.length - 1], q = clamp((i - P.i0) / (P.i1 - P.i0), 0, 1); return {P, q}; }
/* tout ce qui bouge à l'image i */
function dump(i) {
  const {P, q} = planAt(i), T = mix(P.T[0], P.T[1], q); CAMX = null; const e = E.sine(q) * .35 + q * .65;
  if (!P.visite) { const p = mx3(P.a.p, P.b.p, e), t = mx3(P.a.t, P.b.t, e), h = P.main || .6, w = i / FPSC; const sway = [.004, .004, .003].map((a, k_) => a * h * nz(w * .9, k_ * 7 + P.i0)); CAMX = {p: HW3(...p.map((v, k_) => v + sway[k_])), t: HW3(...t.map((v, k_) => v + 1.5 * sway[(k_ + 1) % 3])), fov: mix(P.a.f, P.b.f, e), roll: .004 * nz(w * .6, 3), h: p}; }
  let RL = null; if (P.n === 'jackpot') { pose2(T - .5); RL = reels.map(r => r.m.map.offset.y); }   // les rouleaux s'arrêtent juste avant le gain
  pose2(T); if (P.suit) { sc3.updateMatrixWorld(true); const b = V3().setFromMatrixPosition(dyn[P.suit].matrixWorld); CAMX = {...CAMX, t: CAMX.t.clone().lerp(b, .14)}; pose2(T); } sc3.updateMatrixWorld(true); cam.updateMatrixWorld(true); const o = {plan: P.n, i, T, g: P.g, ap: P.ap || .005, fov: cam.fov, cam: cam.matrixWorld.elements.slice(), people: [], dyn: {}, cards: [], chips: [], balls: [], glasses: [], reels: reels.map((r, j) => [r.c, r.r, RL ? RL[j] : r.m.map.offset.y])};
  o.foc = P.foc ? dyn[P.foc] ? cam.position.distanceTo(V3().setFromMatrixPosition(dyn[P.foc].matrixWorld)) : Array.isArray(P.foc) ? cam.position.distanceTo(HW3(...P.foc)) : (() => { const a = ACT.filter(a => a.cast === P.foc || a.P.cast === P.foc).sort((a, b) => cam.position.distanceTo(HW3(a.x, a.y, 1.5)) - cam.position.distanceTo(HW3(b.x, b.y, 1.5)))[0]; return cam.position.distanceTo(HW3(a.x, a.y, a.z + 1.5)); })() : shot2.focus;
  const add = (A, id) => { const M = A.sk.boneMatrices, f = new Float32Array(A.n * 12); for (let b = 0; b < A.n; b++) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) f[b * 12 + r * 4 + c] = M[b * 16 + c * 4 + r]; A.g.updateMatrixWorld(true); o.people.push({id, c: A.cast, m: A.g.matrixWorld.elements.slice(), B: b64(f), k: A.lids ? A.lids[0].morphTargetInfluences[0] : 0, tint: A.mats.map(m => m.color.toArray())}); };
  ACT.forEach((a, j) => { if (!a.P.g.visible) return; add(a.P, j); if (a.gl) o.glasses.push(a.gl.matrixWorld.elements.slice()); }); if (POV.P.g.visible) add(POV.P, 999);
  for (const n in dyn) if (!/^(hinge|d9_)/.test(n)) o.dyn[n] = dyn[n].matrixWorld.elements.slice();
  sc3.traverse(x => { const u = x.userData; if (!u.card && !u.chip) return; for (let y = x; y; y = y.parent) if (!y.visible) return; (u.card ? o.cards : o.chips).push([u.card || u.chip, x.matrixWorld.elements.slice(), u.r || 1]); });
  pb.forEach((m, n) => m.visible && o.balls.push([n, m.matrixWorld.elements.slice()])); o.ballNo = [0, 1, 9, 2, 10, 8, 3, 11, 7, 14, 4, 5, 13, 15, 6, 12]; return JSON.stringify(o);
}
window.CINE = {dur: DURC, n: PLANS[PLANS.length - 1].i1, plans: PLANS.map(p => [p.n, p.i0, p.i1])};
