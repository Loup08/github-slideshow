// Ce que les coups font au corps : perdre une main, boiter, ramper, être emporté par une lance, aspiré par un trou noir, écrasé.
// Tout se décide chez celui qui reçoit ; l'autre écran l'apprend par le masque J.perdus.
import * as THREE from '../lib/three.module.min.js';
import { X, natif } from './mages.js';
import { serre } from './commun.js';
import { dens, pente } from './terrain.js';
import { TROUPES } from './troupe.js';
import { J, corpsMage, ennemis, ev, blesserMage } from './jeu.js';
import { fx, gerbe, ETOILE, LOTS } from './effets.js';
import * as Go from './gore.js';
const { MAIN_G, MAIN_D, JAMBE_G, JAMBE_D, TOUT, BIT } = Go, V3 = THREE.Vector3, W = new V3, H = new V3, va = (a, b) => a + (b - a) * natif();
const TRANCHE = new Set(['vent', 'glace', 'neant', 'espace', 'sang', 'arme', 'metal', 'ombre']), SOUFFLE = new Set(['feu', 'terre', 'foudre', 'plasma', 'lumiere']); // ce qui coupe net, ce qui fait éclater
// le membre sous le viseur de ce mage : c'est lui qui prend
const RG = new V3; export const vise = e => { const c = J.cam, k = Math.cos(c.t); return Go.viserMembre(e, c.pos, RG.set(Math.sin(c.l) * k, -Math.sin(c.t), Math.cos(c.l) * k)); };
export const liens = { ranger: null }; // donné par armes.js
export const tete = e => /tete|crane/i.test(vise(e)?.q.nom || '');
export const mains = () => ((J.perdus & MAIN_G) ? 0 : 1) + ((J.perdus & MAIN_D) ? 0 : 1), jambes = () => ((J.perdus & JAMBE_G) ? 0 : 1) + ((J.perdus & JAMBE_D) ? 0 : 1);
export const allant = () => (J.ecr > 0 ? .22 : 1) * (J.cloue > 0 ? 0 : 1) * (J.vol ? 1 : (J.plonge ? [.6, .8, 1] : [.24, .55, 1])[jambes()] * (J.abime & ~J.perdus & 48 ? .85 : 1) * (J.abime & ~J.perdus & 192 ? .85 : 1)); // à quelle allure ce corps avance encore
const coeur = () => new V3(J.p.x, J.p.y + 1.05 * J.ech, J.p.z);

// ---------- un sort à deux mains ? ----------
// les grands gestes demandent les deux mains : appeler le ciel, porter, sculpter, enchaîner des signes ; lancer, trancher, planter ou se soigner se fait d'une seule
const DEUX = new Set(['fusion', 'meteore', 'vague', 'domaine', 'legion', 'souffle', 'relief', 'jugement', 'tambour', 'canon', 'dragon', 'satellite', 'royaume', 'brisure', 'orbital', 'soleil', 'tornade', 'rayon', 'seisme', 'genese', 'fin', 'montagnes', 'climat', 'incantation', 'batir', 'repousser', 'arsenal', 'temps', 'avatar', 'sceaux', 'danse', 'cage', 'croix', 'marteau', 'comete', 'colonne', 'toile', 'echiquier', 'portails', 'trou_noir', 'soulever', 'serieux']);
export const deuxMains = P => DEUX.has(P.f);
export const possible = P => { const n = mains(); return n > 1 || (n ? !deuxMains(P) : P.f === 'trait' && P.i === undefined || P.f === 'soin'); };
let tDit = 0; export function peutLancer(P) { if (!(J.perdus & (MAIN_G | MAIN_D))) return true; const n = mains(), ok = possible(P); if (!ok && !X.m && performance.now() - tDit > 1200) { tDit = performance.now(); ev.dire?.(null, n ? 'Il faut deux mains pour ce sort.' : 'Sans mains, plus de sorts. Soigne-toi ou frappe avec l’étoile.'); } return ok; }

// ---------- perdre un membre ----------
export function perdre(m, v, f = 5, eclate = false) { const e = corpsMage, E = e.skin && TROUPES[e.skin] || TROUPES.heros, ex = J.perdus | 0, vis = m; m = Go.plein(E, m | ex); if (m === ex) return false; (e.c ||= new V3).copy(coeur()); e.h = 1.8 * J.ech; e.perdus = ex; if (m === TOUT) Go.eclater(e, v, f + 3); else { const i = eclate ? Go.coupes(E).findIndex(q => q.bit & vis) : -1; if (i >= 0) { Go.exploser(e, i); J.eclates = (J.eclates | 0) | m & ~ex; } else Go.detacher(e, m & ~ex, ex, { v, f }); Go.gicler(e.c, null, 14, 5, .05); Go.flaque(e.c, 3, .8); } J.perdus = e.perdus = m; J.saigne = 1; if (m & MAIN_D && J.arme && J.arme !== 'mains') liens.ranger?.(); ev.son?.('creve', .7, J.p.x, J.p.z); if (!X.m) ev.membre?.(m); return true; }
// chez l'autre joueur, le corps suit ce que sa page a décidé
export function refleter(m, s, ab, ec) { const ex = J.perdus | 0; J.sang = s; J.abime = ab; J.saigne = Math.max(0, (J.saigne || 0) - .002); if (m === ex) return; const n = m & ~ex; if (n) { J.perdus = ex & m; perdre(n, J.dV, 5, !!(n & ec)); } J.perdus = corpsMage.perdus = m; }
export function repousser() { const m = J.perdus | 0; if (!m) { if (!J.abime) return false; J.abime = 0; J.us = null; if (!X.m) ev.membre?.(0, true); return true; } const g = [MAIN_D, MAIN_G, JAMBE_G, JAMBE_D].filter(q => m & q); if (!g.length || J.ko > 0) return false; J.perdus = corpsMage.perdus = m & ~g[0]; J.eclates &= J.perdus; J.abime &= ~g[0]; J.saigne = 0; const p = coeur(); gerbe(ETOILE, 16, p.x, p.y, p.z, .5, 2, .9, .3, [.6, 2.2, 1.0]); if (!X.m) ev.membre?.(J.perdus, true); return true; }
export function entier() { J.perdus = corpsMage.perdus = J.abime = J.eclates = 0; J.us = null; J.sang = J.saigne = J.cloue = J.ecr = J.tPousse = 0; J.trou = J.emp = null; if (!X.m) ev.membre?.(0); }
// f : la part de vie que le coup vient d'enlever
export function entamer(f, x, y, z, el, duel) { const p = coeur(), d = x === undefined ? null : p.clone().sub(H.set(x, y, z)).normalize(); J.dEl = el; J.dF = f; if (d) J.dV = d.clone().multiplyScalar(6 + f * 50); J.sang = Math.min(1, (J.sang || 0) + f * (duel ? 1.6 : 1.1)); J.saigne = Math.min(1, (J.saigne || 0) + f * 5); if (f > .006) Go.gicler(p, d, Math.min(34, 3 + f * 190), 3.5 + f * 40, .036 + Math.min(.03, f * .3)); if (f > .05) Go.flaque(p, 2, .7);
  const vu = duel ? J.mVise | 0 : d ? Go.viserMembre(Object.assign(corpsMage, { c: p, h: 1.8 * J.ech }), H.set(x, y, z))?.q.bit | 0 : 0; J.mVise = 0; J.dMb = vu; if (!Go.sang.oui || J.ko > 0 || J.vie <= 0 || J.ech > 3 || !vu || vu >= 256 || J.perdus & vu) return;
  const r = sort(J, vu, f, el, duel ? 2.6 : 1.1, .05); if (!r) return; if (r === 1) { J.abime = (J.abime | 0) | vu; if (!X.m) ev.membre?.(J.perdus | 0, false, true); return; } if ((J.tCoupe || 0) > J.t || mains() + jambes() < 2) return; J.tCoupe = J.t + (duel ? 2.5 : 8); perdre(vu, d ? d.multiplyScalar(4 + f * 40) : null, 5, r === 3); }
// Un coup sur un membre, et le sort décide : 0 rien, 1 amoché, 2 arraché, 3 éclaté. f : part de vie enlevée. Un membre déjà amoché tient deux fois moins bien.
function sort(e, bit, f, el, k, seuil) { const u = e.us ||= {}, abime = (e.abime | 0) & bit; u[bit] = (u[bit] || 0) + f; if (natif() < Math.min(.6, f * k * (abime ? 2 : 1) * (TRANCHE.has(el) ? 1.4 : 1))) return natif() < (SOUFFLE.has(el) ? .6 : TRANCHE.has(el) ? .12 : .35) ? 3 : 2; return !abime && u[bit] > seuil && natif() < .5 ? 1 : 0; }

// au bord du trou noir, c'est ce qui dépasse le plus près du cœur qui lâche
function arracher(t, v) { if (!Go.sang.oui || mains() + jambes() < 3 || J.inv > 0 || J.ech > 3) return; const q = Go.viserMembre(Object.assign(corpsMage, { c: coeur(), h: .01 }), new V3(t.x, t.y, t.z))?.q; if (q && q.bit < 256) perdre(q.bit, v.clone(), 3); }
export function tomber() { // le dernier coup : selon sa force, on s'effondre ou il ne reste rien
  if (!Go.sang.oui) return; const f = J.dF || 0, v = J.dV || W.set(0, 2, 0), m = J.dMb | 0; if (f > .085 || J.ecr > 0 || J.dEl === 'neant') perdre(TOUT, v, 8); else if (m && !(J.perdus & m) && natif() < .75) perdre(m, v, 6, SOUFFLE.has(J.dEl) && natif() < .6); else if (!m && TRANCHE.has(J.dEl) && natif() < .4) perdre(BIT.buste, v, 5); }

// ---------- la lance emporte ce qu'elle touche ----------
export const PLANTE = ['lance', 'epee', 'cristaux', 'pic'];
export function ficher(e, i, p, d, s, a, b, mode, juste) { const n = PLANTE[i]; if (n && LOTS[n]) Go.planter(e, fx(n, { p, s, dir: d, mode, a, b, vie: 6, fondu: .1, entree: .01 }), p, d, 3.2, juste); }
export function empaler(e, q) { const i = PLANTE.indexOf(q.L2); if (i < 0 || q.t < .28 || e.D?.fixe) return; const v = q.w.length() || 1, d = H.copy(q.w).multiplyScalar(1 / v).clone(), s = q.s0.clone(), g = Math.max(s.x, s.y, s.z), c = q.L2 === 'cristaux' ? 1.6 : 1.1; if (g > c) s.multiplyScalar(c / g); const m = !X.distant && vise(e); ficher(e, i, m ? Go.milieu(e, m.i) : q.p, d, s, q.f.a, q.f.b, q.f.mode, !!m); Go.gicler(e.c, d, 16, 9, .045, Go.teinteSang(e), { ouvre: .3 });
  if (e.mage) { if (X.distant || (e.tEmp || 0) > performance.now()) return; e.tEmp = performance.now() + 2200; e.M.attente.em = [d.x, serre(d.y, -.5, .5), d.z, Math.min(30, v * .55), i, g > c ? c : g]; return; } if (e.boss || e.pantin || e.h > 4) return; e.s.traine = { d, v: Math.min(28, v * .55), t: .5 }; }
const mur = (c, d, l) => dens(c.x + d.x * l, c.y + d.y * l, c.z + d.z * l) < .12;
const eclabousser = (c, d, l) => { const x = c.x + d.x * l, y = c.y + d.y * l, z = c.z + d.z * l; pente(x, y, z, H); for (let i = 0; i < 4; i++) Go.tache(x - d.x * .15 + va(-.6, .6), y + va(-.6, .6), z - d.z * .15 + va(-.6, .6), H, va(.4, .9)); };
export function recevoir(a) { // la suite du coup, dans la peau de celui qui reçoit
  if (a.em) { const [x, y, z, v] = a.em; J.ruee = .45; J.rx = x * v; J.ry = y * v + 1; J.rz = z * v; J.emp = { d: new V3(x, y, z), t: .45 }; J.vol = false; } if (a.tr) J.trou = { x: a.tr[0], y: a.tr[1], z: a.tr[2], R: a.tr[3], t: .3 }; if (a.ec) { if (!((J.ecrT || 0) > J.t)) { J.ecrT = J.t + 4; J.ecr = 1.5; J.dV = null; Go.flaque(coeur(), 4, .8); blesserMage(J.vie < .3 ? 1 : .11, undefined, 0, 0, 'neant'); } J.vol = false; } } // broyé sur place ; s'il était déjà mal en point, il n'en reste rien
// l'attraction : plus on est près, moins on lui échappe
export function attirer(dt) { const t = J.trou; if (!t) return; if ((t.t -= dt) <= 0) { J.trou = null; return; } W.set(t.x - J.p.x, t.y - J.p.y - J.ech, t.z - J.p.z); const d = W.length() + .01; if (d < t.R * .6 && J.ko <= 0) { J.tTrou = (J.tTrou || 0) + dt; if (natif() < dt * 14) Go.gicler(coeur(), W, 2, 5, .04); if (J.tTrou > 1.1) { J.tTrou = 0; if (natif() < .6) arracher(t, H.copy(W).multiplyScalar(4 / d)); } } const u = serre(1 - d / (t.R * 3.4), 0, 1); if (u <= 0 || J.dash > 0 && d > t.R * 1.3) return; W.multiplyScalar(1 / d); const v = d < t.R * .35 ? d * 6 : 11 + 26 * u, tx = -W.z, tz = W.x, k = 1 - Math.exp(-dt * (5 + 18 * u)); J.v.x += (W.x * v + tx * 9 * u - J.v.x) * k; J.v.y += (W.y * v + 1.5 - J.v.y) * k; J.v.z += (W.z * v + tz * 9 * u - J.v.z) * k; J.sol = false; }

// ---------- à chaque pas ----------
export function majCorps(dt) { // dans la peau de chaque mage calculé ici
  J.saigne = Math.max(0, (J.saigne || 0) - dt * (J.perdus ? .10 : .35)); J.sang = Math.max(0, (J.sang || 0) - dt * .012); if (J.eau || J.plonge) J.sang = Math.max(0, J.sang - dt * .5); if (J.ecr > 0) { J.ecr -= dt; if (!J.sol) J.v.y = Math.min(J.v.y, -14); }
  if (J.cloue > 0) { J.cloue -= dt; J.v.set(0, 0, 0); } if (J.emp) { J.emp.t -= dt; const c = coeur(); if (mur(c, J.emp.d, 1.0 * J.ech)) { J.ruee = 0; J.v.set(0, 0, 0); J.cloue = 1.0; eclabousser(c, J.emp.d, 1.0); J.choc = Math.max(J.choc, .5); J.emp = null; } else if (J.emp.t <= 0) J.emp = null; }
  if (J.perdus && J.ko <= 0) { J.tPousse = (J.tPousse || 0) + (J.dernier > 5 ? dt : dt * .25); if (J.tPousse > (J.duel ? 35 : 14)) { J.tPousse = 0; repousser(); } } else J.tPousse = 0; if (J.perdus && J.sol && J.saigne > .2 && natif() < dt * 5 && Math.hypot(J.v.x, J.v.z) > .5) Go.flaque(J.p, 1, .5); }
export function montrer() { const e = corpsMage; e.perdus = J.perdus | 0; e.sang = J.sang || 0; e.saigne = J.saigne || 0; e.rampe = (jambes() === 0 || J.ecr > 0) && !J.vol && !J.plonge && !(J.ko > 0); }

// ---------- les créatures ----------
let budget = 6; const JAMBE = /cuisse|tibia|jambe|pied|pat|genou/i;
export function blessure(e, d, o) { if (e.vmax <= 0) return; const r = d / e.vmax, k = serre(e.h / 1.8, .6, 3); e.dern = { r, el: o.el, kx: o.kx || 0, kz: o.kz || 0, k: o.k || 0 }; e.sang = Math.min(.8, (e.sang || 0) + Math.min(.4, r * .7)); if (r > .015 && e.p.distanceTo(J.p) < 70) Go.gicler(e.c, o.k ? W.set(o.kx || 0, .3, o.kz || 0) : null, Math.min(16, 2 + r * 26), 3 + Math.min(6, r * 9), .035 * Math.sqrt(k), Go.teinteSang(e));
  // l'endroit visé prend ; si le viseur est ailleurs, c'est le membre le plus près de l'explosion
  e.dMb = null; if (!Go.sang.oui || e.D.fixe || !e.mb || e.pantin || e.pouleD || o.px === undefined && o.k === undefined) return; const m = vise(e) || (o.px !== undefined ? Go.viserMembre(e, H.set(o.px, o.py, o.pz)) : null); if (!m) return; e.dMb = m; const bit = m.q.bit, tete = /tete|crane|cou$/i.test(m.q.nom); if (tete || e.vie <= 0) return;
  const s = sort(e, bit, r, o.el, e.boss ? 1.6 : .9, e.boss ? .05 : .14); if (!s) return; const jambe = JAMBE.test(m.q.nom); if (s === 1) { e.abime = (e.abime | 0) | bit; if (jambe) e.boite = Math.min(e.boite || 1, .78); else e.faible = Math.min(e.faible || 1, .82); return; } if ((e.tCoupe || 0) > J.t) return; e.tCoupe = J.t + .8; couper(e, m, s === 3, 5); if (jambe) e.boite = e.boss ? .8 : .45; else e.faible = Math.min(e.faible || 1, e.boss ? .8 : .55); }
function couper(e, m, eclate, f) { const E = e.mbE, ex = e.perdus | 0, n = Go.plein(E, ex | m.q.bit), k = serre(e.h / 1.8, .6, 4), c = Go.teinteSang(e); if (eclate) Go.exploser(e, m.i); else { Go.detacher(e, n & ~ex, ex, { v: W.set(e.dern.kx * 6, 2, e.dern.kz * 6), f }); Go.gicler(Go.milieu(e, m.i), null, 18, 6, .05 * Math.sqrt(k), c); } Go.flaque(e.c, 2, .8 * k, c); e.perdus = n; e.saigne = 1; ev.son?.('blesse', serre(e.h / 2.4, .4, 2.6), e.p.x, e.p.z); }
export function achever(e) { if (!Go.sang.oui || e.maitre || e.pouleD) return; const o = e.dern, E = TROUPES[e.esp]; if (!o || e.p.distanceTo(J.p) > 95) return; const v = new V3(o.kx * (4 + o.k * .7), 1.5, o.kz * (4 + o.k * .7)), c = Go.teinteSang(e), k = serre(e.h / 1.8, .5, 3.5); if (!E?.jumeau || !e.os || budget < 1) { Go.gicler(e.c, v, 14, 7, .05 * Math.sqrt(k), c); Go.flaque(e.c, 1, .8 * k, c); return; } budget--;
  if (o.r > .9 && !e.boss || e.s.ecrase > 0 || o.el === 'neant') { Go.eclater(e, v, 5 + Math.min(8, o.r * 2)); e.perdus = Go.coupes(E).reduce((s, q) => s | q.bit, 1 << 20); } else { const m = e.dMb; if (m && !((e.perdus | 0) & m.q.bit) && natif() < .75) couper(e, m, SOUFFLE.has(o.el) && natif() < .55, 6); Go.gicler(e.c, v, 26, 8, .055 * Math.sqrt(k), c); Go.flaque(e.c, 4, k, c); } }
export function majBlessures(dt) { if (!X.m) { budget = Math.min(6, budget + dt * 5); for (const e of ennemis) { if (e.mage || e.mort) continue; const s = e.s; if (e.saigne > 0) e.saigne -= dt * .15; if (s.traine) { const t = s.traine; t.t -= dt; e.v.copy(t.d).multiplyScalar(t.v); if (e.v.y < 1) e.v.y = 1; s.pause = .1; if (mur(e.c, t.d, e.r + .5)) { eclabousser(e.c, t.d, e.r + .5); s.traine = null; s.cloue = 2.2; s.ou = e.p.clone(); } else if (t.t <= 0) s.traine = null; } if (s.cloue > 0) { s.cloue -= dt; e.v.set(0, 0, 0); e.p.copy(s.ou); s.pause = .2; } } } }
