// Les pages qui touchent à la magie elle-même : couper un sort, le renvoyer, sceller un grimoire, vider la mana, revenir en arrière, copier, tirer au hasard, alourdir le monde.
import { hy2 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { X, MAGES, sous } from './mages.js';
import { serre } from './commun.js';
import { creuser, BRUT } from './terrain.js';
import { EL, FORMES, act, boum, proche, plat, haz, effacerSorts, retournerSorts } from './sorts.js';
import { fx, gerbe, jet, lueur, eclair, eteindreEffets, ETINCELLE, ORBE, FUMEE, ECLAT, ETOILE } from './effets.js';
import { J, ev, manaMax, ennemis, blesser, onde, centre, main, corpsMage } from './jeu.js';
import { pendant, plus, sonne, terre, cercle } from './legendes.js';
import { POUVOIRS } from './pouvoirs.js';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), TAU = Math.PI * 2, alea = Math.random, va = (a, b) => a + (b - a) * alea(), W = new V3;
const autres = f => { const m = X.m; for (const M of MAGES) if (M.i !== m) sous(M.i, () => f(M)); }; // dans la peau des autres mages
const tient = () => !!J.grB?.anti; // l'anti-magie ne se laisse ni sceller, ni vider, ni figer
const ou = m => { let p = null; sous(m, () => { p = centre(new V3); }); return p; };

// face aux monstres, qui n'ont ni pages ni mana : le sceau les empêche de frapper, la soif leur prend la leur
const proches = (o, R) => ennemis.filter(e => !e.mort && !e.mage && e.c.distanceTo(o) < R).sort((a, b) => a.c.distanceTo(o) - b.c.distanceTo(o)).slice(0, 10);
function sceller(L, c, T) { const E = c.E, k = main(); L.forEach((e, n) => { const t = T * (e.boss ? .4 : 1); e.cd = Math.max(e.cd || 0, t); e.s.lent = Math.max(e.s.lent || 0, t); if (n < 6) { eclair(k, e.c, [.9, .9, 1], .16, .35, .08); for (let i = 0; i < 2; i++) { const q = fx('disque', { p: e.c.clone(), dir: UP, s: .1, mode: [6, 2][i], a: E.a, b: [.05, .05, .06], vie: t, fondu: .1 }); pendant(t, (dt, u, a) => { if (e.mort) { q.mort = 1; return false; } q.p.set(e.c.x, e.c.y + (i ? .5 : -.45) * e.h, e.c.z); q.w += dt * (i ? -1.8 : 1.2); q.s.setScalar((1 + e.r) * Math.min(1, a * 6)); }); } } blesser(e, c.D * .5, { el: E.id }); }); }
function boire(L, c) { const E = c.E; let pris = 0; L.forEach((e, n) => { pris += e.boss ? .25 : .05; if (n < 6) pendant(1.1, () => { const b = centre(); for (let i = 0; i < 2; i++) jet(ORBE, e.c.x + va(-.5, .5), e.c.y + va(-.8, .8), e.c.z + va(-.5, .5), (b.x - e.c.x) * 1.6, (b.y - e.c.y) * 1.6 + 2, (b.z - e.c.z) * 1.6, .6, .45, [.3, .8, 2.8]); }); blesser(e, c.D * .7, { el: E.id }); }); J.mana = Math.min(manaMax(), J.mana + manaMax() * Math.min(.5, .08 + pris)); }

Object.assign(FORMES, {
  // une lame noire : devant elle, ou tout autour si c'est la grande, plus aucun sort ne tient
  contre(P, c) { const E = c.E, moi = X.m, R = P.R || 24, d = plat(c.d), l = new V3(d.z, 0, -d.x), tout = !!P.tout, T = tout ? .85 : .42; let n = 0; J.choc = Math.max(J.choc, tout ? 1 : .6); J.gris = Math.max(J.gris || 0, tout ? .5 : .22); sonne('tranche', 1); sonne('lame', 1.6); if (tout) sonne('neant', 1.6);
    // une épée noire, plus grande que lui, balaie l'air ; un fil blanc la suit
    const L = (tout ? 3.4 : 2.5) * J.ech, cap = Math.atan2(d.x, d.z), dir = new V3, pose = u => { const k = u * u * (3 - 2 * u), a = tout ? cap + 2.4 - k * 11 : cap + 1.9 - k * 3.9, h = tout ? .05 + Math.sin(u * 6.3) * .22 : .42 - k * .75; return dir.set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)); };
    fx('epee', { p: centre(), s: L, mode: 4, a: [1.1, 1.1, 1.2], b: [.7, .7, .8], vie: T + .12, fondu: .12, entree: .01, f: (o, dt, u) => { const q = pose(Math.min(1, u * 1.08)); centre(o.p).addScaledVector(q, 1 + L * .95); o.q.setFromUnitVectors(UP, q); for (let i = 0; i < 4; i++) { const r = 1.5 + alea() * L * 1.8, z = centre(W); jet(i ? FUMEE : ETINCELLE, z.x + q.x * r, z.y + q.y * r, z.z + q.z * r, 0, .4, 0, i ? .5 : .3, i ? .9 : .25, i ? [.012, .012, .016] : E.a); } } });
    for (let i = 0; i < (tout ? 4 : 2); i++) plus(.05 + i * T * .22, () => { const u0 = Math.min(1, (.05 + i * T * .22) / T + .25); fx('croissant', { p: centre(), s: .1, a: E.a, b: [2.4, 2.4, 2.6], vie: .32, f: (o, dt, u) => { centre(o.p); const q = pose(u0); o.q.setFromEuler(new THREE.Euler(0, Math.atan2(q.x, q.z), tout ? .1 : -.35, 'YXZ')); o.s.setScalar(L * (1.5 + u * .8)); } }); });
    if (tout) { cercle([J.p.x, J.p.y + .3, J.p.z], R * .7, E, T + .5, 6); onde(J.p.x, J.p.y, J.p.z, R * 1.3, E, .7); }
    pendant(T, (dt, u) => { const o = centre(), coupe = (p, e) => { gerbe(ECLAT, 9, p.x, p.y, p.z, .5, 11, .6, .2, e.a); gerbe(FUMEE, 4, p.x, p.y, p.z, .4, 2, .8, .7, [.02, .02, .03]); eclair(o, p, E.a, .10, .16); }; if (!tout) o.addScaledVector(d, R * .5 * Math.min(1, u * 1.6)); for (const M of MAGES) if (M.i !== moi) n += effacerSorts(M.i, o, tout ? R : R * .55, tout, coupe); if (!J.duel) n += effacerSorts(-1, o, tout ? R : R * .55, false, coupe); for (let i = 0; i < 3; i++) { const a = alea() * TAU, r = R * .4 * Math.sqrt(alea()); jet(ETINCELLE, o.x + Math.sin(a) * r, o.y + va(-1.5, 2), o.z + Math.cos(a) * r, d.x * 14, va(-2, 3), d.z * 14, .4, .22, E.a); } });
    const o1 = centre(); for (const e of ennemis) if (!e.mort) { W.copy(e.c).sub(o1); const L = W.length(); if (L > R + e.r) continue; if (tout || W.dot(d) > L * .45 || L < 3) { if (e.mage) sous(e.M.i, () => { if (tient()) return; J.bouclier = 0; J.buff.inv = 0; if (tout) { J.buff.degats = J.buff.vit = 1; J.buff.cd = J.buff.mana = 0; J.tempoT = Math.min(J.tempoT, 0); } }); blesser(e, c.D * (tout ? .8 : 1), { el: E.id, kx: W.x / (L || 1), kz: W.z / (L || 1), k: tout ? 12 : 7 }); } }
    if (tout) for (const M of MAGES) if (M.i !== moi) eteindreEffets(M.i); plus(T + .02, () => { if (n) { ev.annule?.(n, moi); sonne('verre', 1); } }); },

  // un miroir devant soi : ce qui arrive repart
  renvoi(P, c) { const E = c.E, moi = X.m, T = P.dur || 4, R = 4.6; sonne('gel', 1); const m = [0, 1, 2, 3, 4].map(i => fx('miroir', { p: centre(), s: .1, a: E.a, b: E.b, vie: T, fondu: .08 })); let n = 0;
    pendant(T, (dt, u, t) => { const o = centre(), k = Math.min(1, t * 5) * J.ech; m.forEach((q, i) => { const a = J.cap + t * 1.4 + i / 5 * TAU; q.p.set(o.x + Math.sin(a) * 1.75 * k, o.y + Math.sin(t * 2 + i) * .12, o.z + Math.cos(a) * 1.75 * k); q.q.setFromEuler(new THREE.Euler(0, a, 0)); q.s.set(.55 * k, .92 * k, .55 * k); });
      for (const m of J.duel ? MAGES.map(M => M.i).filter(i => i !== moi) : [-1]) { const r = retournerSorts(m, o, R * J.ech, q => { cercle(q.p.clone(), 1.6, E, .35, 5, 1, q.w.clone().normalize()); gerbe(ECLAT, 8, q.p.x, q.p.y, q.p.z, .3, 8, .5, .16, E.b); }); if (r) { n += r; sonne('verre', .8); J.inv = Math.max(J.inv, .25); } } if (!J.duel) { J.bouclier = Math.max(J.bouclier, .10); J.bT = .3; } J.renvoi = .2; }); },

  // trois secondes sans pages
  silence(P, c) { const E = c.E, T = P.dur || 3, R = P.R || 60, o = centre(); sonne('neant', 1.4); sonne('metal', 1); if (!J.duel) return sceller(proches(o, R * .6), c, T); autres(M => { const p = centre(new V3); if (p.distanceTo(o) > R) return; if (tient()) return ev.rate?.(M.i); J.scelle = Math.max(J.scelle || 0, T); }); for (const M of MAGES) if (M.i !== X.m) { const p = ou(M.i); if (p.distanceTo(o) > R) continue; eclair(main(), p, [.9, .9, 1], .16, .35, .08); for (let i = 0; i < 2; i++) { const q = fx('disque', { p: p.clone(), dir: UP, s: .1, mode: [6, 2][i], a: E.a, b: [.05, .05, .06], vie: T, fondu: .1 }); pendant(T, (dt, u, t) => { const z = ou(M.i); q.p.set(z.x, z.y + (i ? 1.25 : -.85), z.z); q.w += dt * (i ? -1.8 : 1.2); q.s.setScalar(1.7 * Math.min(1, t * 6)); }); } blesser(M.e || { mort: 1 }, c.D * .5, { el: E.id }); } },

  // la mana de l'autre s'en va
  tarir(P, c) { const E = c.E, R = P.R || 60, o = centre(); sonne('ombre', 1.4); if (!J.duel) return boire(proches(o, R * .6), c); let pris = 0; autres(M => { const p = centre(new V3); if (p.distanceTo(o) > R || tient()) return; pris += J.mana * .65; J.mana *= .35; }); for (const M of MAGES) if (M.i !== X.m) { const e = M.e; if (!e || e.c.distanceTo(o) > R) continue; blesser(e, c.D * .7, { el: E.id }); pendant(1.1, (dt, u) => { const a = ou(M.i), b = centre(); for (let i = 0; i < 4; i++) { const k = alea(); jet(ORBE, a.x + (b.x - a.x) * k * .3 + va(-.5, .5), a.y + va(-.8, .8), a.z + (b.z - a.z) * k * .3 + va(-.5, .5), (b.x - a.x) * 1.6, (b.y - a.y) * 1.6 + 2, (b.z - a.z) * 1.6, .55, .45, [.3, .8, 2.8]); } }); } J.mana += pris * .6; },

  // il y a quatre secondes : même place, même vie si elle était meilleure
  rembobine(P, c) { const E = c.E; J.gris = Math.max(J.gris || 0, .5); sonne('temps', 1.4); const a = centre(); for (let i = 0; i < 7; i++) plus(i * .03, () => cercle(a.clone(), 2.6 - i * .3, E, .7, 1, 1, new V3(va(-.4, .4), 1, va(-.4, .4)))); FORMES.teleport({ t: 'retour' }, c); gerbe(ETOILE, 30, J.p.x, J.p.y + 1, J.p.z, .8, 6, .8, .3, E.a); eclair(a, centre(), E.a, .2, .4, .1); },
  // toutes les pages sont prêtes
  relance(P, c) { const E = c.E; J.relance = 1; sonne('temps', 1); sonne('rang', .5); for (let i = 0; i < 12; i++) plus(i * .035, () => { const a = i / 12 * TAU - Math.PI / 2, o = centre(), s = Math.sin(J.cap), k = Math.cos(J.cap); lueur(o.x, o.y, o.z, 5, E.a, .5, .1); fx('lance', { p: o.clone().add(new V3(Math.cos(a) * 1.7 * k, -Math.sin(a) * 1.7 + .2, -Math.cos(a) * 1.7 * s)), s: .32, dir: new V3(-Math.cos(a) * k, Math.sin(a), Math.cos(a) * s), mode: 3, a: E.a, b: E.b, vie: .8 }); }); },

  // le dernier sort de l'autre, avec ses mots à soi
  copie(P, c) { let q = J.duel ? null : J.dernierSort; autres(() => { q ||= J.dernierSort; }); const o = main(); fx('page', { p: o.clone().add(new V3(0, .5, 0)), s: .1, mode: 0, a: [1.5, 1.45, 1.3], b: c.E.a, vie: .7, f: (u, dt, t) => { u.s.setScalar(.9 * Math.min(1, t * 4)); u.q.setFromEuler(new THREE.Euler(0, J.cap, 0)); } }); if (!q) { ev.copie?.(null, X.m); return FORMES.trait({ look: 'page', n: 5, r: 2, t: .6, d: .5 }, { ...c, D: c.D * .3 }); } ev.copie?.(q.nom, X.m); sonne('page', 1); FORMES[q.f](q.p, { ...c, E: { ...(q.E || EL[q.el]), b: c.E.b }, D: c.D / (c.P.D || 1) * q.D * (P.k || 1), P: q }); },
  // n'importe quelle page de n'importe quel livre
  auhasard(P, c) { const L = tirage.l; if (!L.length) return; const q = POUVOIRS[L[alea() * L.length | 0]]; ev.copie?.(q.nom, X.m); sonne('page', 1); const o = main(); for (let i = 0; i < 5; i++) fx('carte', { p: o.clone(), s: .5, mode: 0, a: [1.3, 1.25, 1.2], b: c.E.a, vie: .6, f: (u, dt, t) => { const a = i / 5 * TAU + t * 7; u.p.set(o.x + Math.sin(a) * t * 1.6, o.y + .3 + Math.cos(a) * t * 1.2, o.z + Math.cos(a + 1) * t * 1.2); u.q.setFromEuler(new THREE.Euler(t * 9, a, 0)); } }); plus(.18, () => FORMES[q.f](q.p, { ...c, E: q.E || EL[q.el], D: c.D / (c.P.D || 1) * q.D * 1.12, P: q })); },

  // dans ce cercle, tout pèse dix fois plus
  pesanteur(P, c) { const E = c.E, R = P.R || 18, T = P.dur || 5, p = c.cib ? c.cib.p.clone() : c.pt.clone(); p.y = terre(p.x, p.z); sonne('neant', 1.6); sonne('pierre', 1.4); const a = cercle([p.x, p.y + .4, p.z], R, E, T, 6), b = cercle([p.x, p.y + 26, p.z], R * .8, E, T, 5, .8); void a; void b; let tC = 0, tE = 0, k = 0;
    pendant(T, (dt, u) => { for (let i = 0; i < 5; i++) { const [x, z] = haz(R); jet(i ? ORBE : ETINCELLE, p.x + x, p.y + va(10, 24), p.z + z, 0, -46, 0, .42, .30, i % 2 ? E.a : E.b); } for (const e of ennemis) if (!e.mort && hy2(e.p.x - p.x, e.p.z - p.z) < R && e.p.y < p.y + 40) { e.v.y -= 60 * dt * (e.mage ? .8 : 1); e.v.x *= 1 - dt * 3; e.v.z *= 1 - dt * 3; e.s.lent = Math.max(e.s.lent || 0, .35); }
      if ((tE -= dt) < 0) { tE = .5; for (const e of ennemis) if (!e.mort && hy2(e.p.x - p.x, e.p.z - p.z) < R && e.p.y < p.y + 40) blesser(e, c.D * .16, { el: E.id, ky: -1.2, k: 5 }); J.choc = Math.max(J.choc, .25); } if ((tC -= dt) < 0) { tC = .8; k++; creuser(p.x, p.y + R * 1.55 - k * .5, p.z, R * 1.6, BRUT); const t0 = fx('tube', { p: [p.x, p.y, p.z], s: [R * .9, 40, R * .9], mode: 1, a: E.a, b: E.b, vie: .7, k: .35 }); void t0; } }); },
});
export const tirage = { l: [] }; // les pages parmi lesquelles le hasard choisit (grimoires.js)
void act; void boum; void proche; void serre; void corpsMage;
