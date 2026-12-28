// Les ultis : une jauge, un coup d'amorce qu'on peut esquiver, et, s'il touche, une scène filmée de près.
// Une scène met deux corps en place : A, celui qui lance, et V, celui qui prend (un mage, un monstre ou un gardien). Celui qui lance prend la taille de sa proie : les mêmes gestes valent pour tous.
// À deux, l'attaquant dit que ça touche ; les deux pages jouent la même scène ; la victime applique le résultat (duel.js, reseau.js).
import { hy2 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { X, MAGES, sous, natif } from './mages.js';
import { serre, mel, U } from './commun.js';
import * as T from './terrain.js';
import { dansBati, rayonBati } from './murs.js';
import * as G from './jeu.js';
import * as Bl from './blessures.js';
import * as Go from './gore.js';
import * as Ci from './cine.js';
import * as Ev from './eveil.js';
import * as A from './armes.js';
import { TROUPES } from './troupe.js';
import { jouer, lire } from './gestes.js';
import { EL } from './sorts.js';
import { LOTS, fx, gerbe, jet, lueur, ETINCELLE, ORBE, ETOILE } from './effets.js';
import { lacherOrgane } from './organes.js';
import { ULTIS } from './ultis-scenes.js';
export { ULTIS };
const { J, corpsMage, ennemis, ev, SUSPENDU } = G, V3 = THREE.Vector3, Qt = THREE.Quaternion, TAU = Math.PI * 2, W = new V3, H = new V3, M1 = new V3, M2 = new V3, UP = new V3(0, 1, 0), va = (a, b) => a + (b - a) * natif(), doux = u => { u = serre(u, 0, 1); return u * u * (3 - 2 * u); };
export const lien = { net: null, dire: null, duel: null, garde: null }; // branchés par main.js : l'envoi à l'autre page, les mots à l'écran, l'état du duel
export let S = null; // la scène en cours
let attend = null;
const corps = i => X.m === i ? corpsMage : MAGES[i].sacs[X.iC], etat = i => X.m === i ? J : MAGES[i].sacs[X.iJ];

// ---------- lesquelles, et la jauge ----------
export const ouvertes = () => ULTIS.filter(u => J.toutes || J.niv >= u.niv);
export const choisie = () => { const L = ouvertes(); if (J.gri && L.length && J.ultiC === J.gri.ulti) return ULTIS.find(u => u.id === J.ultiC); return L.find(u => u.id === J.ultiC) || L[L.length - 1] || null; };
export const charger = v => { if (!S) J.ulti = Math.min(1, (J.ulti || 0) + v); };
export const pleine = () => (J.ulti || 0) >= .999;

// ---------- l'amorce : on se ramasse, on bondit ; un pas de côté suffit à l'éviter ----------
const ELAN = .34, BOND = .42;
export function lancer(u = choisie()) { if (!u || S || attend || J.amorce || J.ko > 0 || J.arret || J.fige > 0 || J.plonge || J.tenu || !pleine()) return false; if (!Bl.mains()) { if (!X.m) ev.dire?.(null, 'Sans mains, pas d’ulti.'); return false; } amorcer(u); if (!X.m) lien.net?.({ q: 0, n: ULTIS.indexOf(u) }); return true; }
function amorcer(u, faux) { J.amorce = { u, t: 0, ph: 0, faux }; const E = EL[u.el]; jouer(corpsMage, { ...lire(`${ELAN * .5} lo ds P l|${ELAN} lo ds P l|.3 av av P f|.3 av av p f`), libre: true }); corpsMage.elan = ELAN; corpsMage.elt = E; ev.son?.('faille', .6, J.p.x, J.p.z); ev.son?.('el-' + (E.vers || E.id), 1, J.p.x, J.p.z); fx('disque', { p: [J.p.x, J.p.y + .15, J.p.z], dir: UP, s: .1, mode: 7, a: E.a, b: E.b, vie: .7, f: (o, dt, u) => { o.s.setScalar(2.6 * J.ech * Math.sqrt(u)); o.w += dt * 6; } }); if (X.m) lien.dire?.('Ulti ! Esquive !', 1); }
function avancer(dt) { const a = J.amorce; if (!a) return; if (J.ko > 0 || J.fige > 0 || S) { J.amorce = null; return; } const E = EL[a.u.el], c = G.centre(W); a.t += dt; J.attT = Math.max(J.attT, .1);
  for (let i = natif() + dt * 70; i > 1; i--) { const an = natif() * TAU, r = va(1, 2) * J.ech; if (a.ph) jet(natif() < .5 ? ORBE : ETINCELLE, c.x + va(-.5, .5), c.y + va(-.8, .8), c.z + va(-.5, .5), 0, va(0, 1), 0, .5, .3 * J.ech, natif() < .5 ? E.a : E.b); else jet(ETOILE, c.x + Math.sin(an) * r, c.y + va(-1, 1), c.z + Math.cos(an) * r, -Math.sin(an) * r / .3, 0, -Math.cos(an) * r / .3, .3, .22, E.b, .001, 0); } lueur(c.x, c.y, c.z, 9, E.a, 1, .08);
  if (!a.ph) { const q = a.cib = cible(); const d = q ? H.copy(q.c).sub(c) : G.regard(H); J.capV = Math.atan2(d.x, d.z); if (a.t < ELAN) return; a.ph = 1; const l = d.length() || 1, L = q ? l : 20; if (J.vol || q && Math.abs(d.y) > 1) J.ry = d.y / l * 46 + (d.y > 0 ? 3 : 0); else J.ry = 1.2; J.ruee = a.faux ? 0 : Math.min(BOND, L / 46 + .14); a.fin = a.t + (a.faux ? BOND : J.ruee) + .05; J.rx = d.x / l * 46; J.rz = d.z / l * 46; J.sol = false; ev.son?.('elan', 1, J.p.x, J.p.z); ev.son?.('siffle-l', 1, J.p.x, J.p.z); return; }
  if (!a.faux && a.cib && !a.cib.mort && J.ruee > 0) { const d = H.copy(a.cib.c).sub(c), l = d.length() || 1; J.ry = d.y / l * 46 + (Math.abs(d.y) < 1.5 ? 2 : 0); let da = Math.atan2(d.x, d.z) - Math.atan2(J.rx, J.rz); da = Math.atan2(Math.sin(da), Math.cos(da)); const m = 1.6 * dt; if (Math.abs(da) < 1.2) { const q = Math.atan2(J.rx, J.rz) + serre(da, -m, m), h = Math.max(20, hy2(d.x, d.z) / l * 46); J.rx = Math.sin(q) * h; J.rz = Math.cos(q) * h; } } // il suit un peu sa proie, pas assez pour rattraper une esquive
  if (!a.faux) for (const e of ennemis) if (prenable(e) && e.c.distanceTo(c) < e.r * 1.05 + 1.5 * J.ech + .3) { J.amorce = null; J.ruee = 0; J.v.set(0, 0, 0); J.ulti = 0; return toucher(a.u, e); }
  if (a.t > a.fin) { J.amorce = null; if (!a.faux) { J.ulti = .5; if (!X.m) ev.dire?.(null, 'Raté. La jauge retombe à moitié.'); } } }
G.crochet.amorce = avancer;
const D = () => lien.duel || {}; // l'état du duel (duel.js)
function prenable(e) { if (e.mort || e.D.fixe || e.pantin || e.guide || e.pouleD || e.ne < .8) return false; if (!e.mage) return true; const j = etat(e.M.i); return !D().paix && D().etat === 'combat' && !(j.ko > 0 || j.dash > 0 || j.inv > 0 || j.buff.inv > 0 || j.plonge); }
function cible() { if (!X.m) { const v = G.viser(26).cib; if (v && !v.D.fixe) return v; } let m = null, s = 26; for (const e of ennemis) if (!e.mort && !e.D.fixe && !e.pantin) { const d = e.c.distanceTo(J.p) - e.r; if (d < s) { s = d; m = e; } } return m; }

// ---------- ça touche ----------
const solEn = (x, y, z, k) => { const s = Math.max(T.sol(x, y + 1.2 * k, z, 5 * k + 4), T.hauteur(x, z) < 0 ? 0 : -1e9); return y - s > 3 * k + 2 ? y : s; };
function toucher(u, e) { const k = tailleDe(e), y = solEn(e.p.x, e.mage ? e.p.y : e.c.y - e.h * .5, e.p.z, k), c0 = Math.atan2(e.p.x - J.p.x, e.p.z - J.p.z); // le côté le plus dégagé, le plus près possible de celui d'où l'on vient
  let cap = c0, m = 1e9; for (let i = 0; i < 16; i++) { const d = (i + 1 >> 1) * (i & 1 ? 1 : -1) * TAU / 16, a = c0 + d, s = Math.sin(a), q = Math.cos(a); let v = Math.abs(d) * .7; for (const r of [-3, -1.5, 1.5, 3]) { const x = e.p.x + s * r * k, z = e.p.z + q * r * k; v += Math.min(4, Math.abs(solEn(x, y, z, k) - y) / k) * (Math.abs(r) < 2 ? 3 : 1); if (dansBati(x, y + k, z, .3)) v += 4; } if (v < m) { m = v; cap = a; } }
  const mortel = e.mage ? etat(e.M.i).vie <= .6 : !e.boss || e.vie / e.vmax <= .24; attend = { u, a: X.m, e, O: new V3(e.p.x, y, e.p.z), cap, mortel, k }; if (!X.m) lien.net?.({ q: 1, n: ULTIS.indexOf(u), p: [e.p.x, y, e.p.z].map(v => Math.round(v * 100) / 100), c: Math.round(cap * 1000) / 1000, m: mortel ? 1 : 0, v: e.mage ? 1 : 0 }); }
// ce qui arrive de l'autre page
export function recevoir(d) { const u = ULTIS[d.n | 0], f = Number.isFinite; if (!u || !MAGES[1]?.distant) return; if (d.q === 0) return sous(1, () => { if (!J.amorce && !S) amorcer(u, true); }); if (d.q !== 1 || D().etat !== 'combat' || D().paix || !Array.isArray(d.p) || !d.p.every(f) || !f(d.c)) return; if (S || attend) { if (D().net?.hote) return; abandonner(); } // les deux en même temps : l'hôte l'emporte
  const p = d.p; sous(1, () => { J.amorce = null; }); attend = { u, a: 1, e: MAGES[0].e, O: new V3(serre(p[0], -760, 760), serre(p[1], -60, 400), serre(p[2], -760, 760)), cap: d.c, mortel: !!d.m, k: tailleDe(MAGES[0].e) }; }
export function forcer(u, e, mortel) { toucher(u, e); if (attend && mortel !== undefined) attend.mortel = mortel; preparer(); return S; } // pour les essais et la version d'essai
const tailleDe = e => serre((e.mage ? 1.85 * (etat(e.M.i).ech || 1) : e.h) / 1.85, .95, 8.5);
export const occupe = () => !!(S || attend || Ev.film);

// ---------- la scène ----------
export function preparer() { if (!attend || S) return; if (Ev.film) Ci.arreter(); const p = attend; attend = null; if (p.e.mort || p.e.mage && etat(p.e.M.i).ko > 0) return; S = new Scene(p); S.debut(); }
class Acteur { constructor(s, i, e) { this.s = s; this.i = i; this.e = e; this.mage = i >= 0; this.pos = { f: 0, r: 0, h: 0, c: 0, t: 0, z: 0 }; this.tw = null; this.ech = 1; this.spasme = 0; this.gele = false; this.mains = {}; }
  get c() { return this.mage ? corps(this.i) : this.e; } get j() { return this.mage ? etat(this.i) : null; } get E() { const c = this.c; return c.skin && TROUPES[c.skin] || TROUPES[c.esp]; }
  dans(f) { return this.mage ? sous(this.i, () => f(corpsMage, this.E, J)) : f(this.e, this.E, null); }
  // aller quelque part : f devant, r à droite, h en hauteur, c tourner, t se pencher (négatif : en arrière), z sur le côté
  va(b, d = .2, vif = 0) { this.tw = { de: { ...this.pos }, b, t: 0, d: Math.max(d, .001), vif }; if (d <= 0) { Object.assign(this.pos, b); this.tw = null; } return this; }
  pose(l, d = .16) { if (!this.mage) return this; this.dans(c => { jouer(c, { ...lire(`${d} ${l}|9 ${l}`), libre: true }); }); return this; }
  main(c, f, d = .15) { const m = this.mains[c]; if (!f) { if (m) m.but = 0, m.v = 1 / d; return this; } this.mains[c] = { f, w: m?.w || 0, but: 1, v: 1 / d }; return this; }
  poing(d, g = d) { this.c.poing = { D: d, G: g }; return this; }
  bouger(dt) { const s = this.s, p = this.pos, w = this.tw; if (w) { w.t += dt; const u = Math.min(1, w.t / w.d), k = w.vif ? 1 - (1 - u) ** 3 : doux(u); for (const n in w.b) p[n] = mel(w.de[n], w.b[n], k); if (u >= 1) this.tw = null; }
    const e = this.c, z = this.spasme * .035, q = s.P(p.f + (this.dec || 0), p.r, 0, new V3), k = s.k, cap = s.cap + p.c + va(-z, z) * 2; let y = s.O.y; const g = solEn(q.x, s.O.y, q.z, k); if (Math.abs(g - y) < .9 * k) y = g; q.y = y + p.h * k; q.x += va(-z, z) * k; q.z += va(-z, z) * k;
    for (const c in this.mains) { const m = this.mains[c]; m.w = m.but > m.w ? Math.min(1, m.w + dt * m.v) : Math.max(0, m.w - dt * m.v); if (!m.w && !m.but) delete this.mains[c]; } e.mains = this.mains; e.incl = [p.t + va(-z, z), p.z];
    if (this.mage) this.dans((c, E, j) => { const d = this.gele ? 0 : dt; j.t = (j.t || 0) + dt; j.p.copy(q); j.v.set(0, 0, 0); j.sol = true; j.vol = j.eau = j.plonge = false; j.attT = -1; j.cap = cap; j.ech = this.ech; j.mx = j.mz = 0; j.ecr = 0; j.fige = 0; G.allure(d); c.cap = cap; c.ech = this.ech; c.rampe = false; c.coup = Math.max(0, (c.coup || 0) - dt * 6); (c.c ||= new V3).set(q.x, q.y + 1.05 * this.ech, q.z); c.h = 1.8 * this.ech; if (this.teinte) c.teinte = this.teinte; });
    else { const h = SUSPENDU[e.esp] ? e.h * .5 : 0; e.t += this.gele ? 0 : dt * (1 + this.spasme); e.p.copy(q); e.p.y += h; e.v.set(0, 0, 0); e.cap = cap; e.al *= Math.exp(-dt * 8); e.air = SUSPENDU[e.esp] ? 1 : (e.air || 0) * Math.exp(-dt * 5); e.anim = 0; e.att = 0; e.geste = null; e.coup = Math.max(0, e.coup - dt * 6); e.c.set(q.x, q.y + (h || e.h * .55), q.z); if (this.teinte) e.teinte = this.teinte; } }
  // où est une partie du corps, à la dernière image
  part(n, o = new V3) { const c = this.c, E = this.E, i = this.quel(n); if (n === 'torse' || i === null || !c.mb || c.mbE !== E) { if (c.mt && Go.torse(E)) return Go.pointTorse(c, E, 0, 0)(o); return o.copy(c.c || c.p); } if (n === 'tete' && this.mage) { const u = i * 6; return o.set(c.mb[u], c.mb[u + 1], c.mb[u + 2]).multiplyScalar(.45).add(W.set(c.mb[u + 3], c.mb[u + 4], c.mb[u + 5]).multiplyScalar(.55)).add(c.p); } return Go.milieu(c, i, o); }
  attache(n, o = new V3) { const c = this.c, i = this.quel(n); if (i === null || !c.mb) return this.part(n, o); return o.set(c.mb[i * 6], c.mb[i * 6 + 1], c.mb[i * 6 + 2]).add(c.p); }
  bout(n, o = new V3) { const c = this.c, i = this.quel(n); if (i === null || !c.mb) return this.part(n, o); return o.set(c.mb[i * 6 + 3], c.mb[i * 6 + 4], c.mb[i * 6 + 5]).add(c.p); }
  // le bon morceau pour ce corps : un bras, une aile, une patte, selon ce qu'il a et ce qu'il lui reste
  quel(n) { const L = Go.coupes(this.E), cle = n + (this.c.perdus | 0), m = this.memo ||= {}; if (cle in m) return m[cle]; const re = GENRE[n]; let r = null; if (re) for (const x of re) { const i = L.findIndex(q => x.test(q.nom) && !((this.c.perdus | 0) & q.bit)); if (i >= 0) { r = i; break; } } if (r === null && !this.mage && n !== 'buste') { const i = L.findIndex(q => !((this.c.perdus | 0) & q.bit)); if (i >= 0) r = i; } return m[cle] = r; }
  // perdre un morceau. o : v l'élan, f la force, eclate : il n'en reste rien, tenu : la main qui le garde
  oter(n, o = {}) { if (!Go.sang.oui) return null; const p = this.attache(n, new V3), r = this.dans((e, E, j) => { const i = this.quel(n); if (i === null) return null; const q = Go.coupes(E)[i], ex = e.perdus | 0, m = Go.plein(E, ex | q.bit); if (m === ex) return null; let l = null; if (o.eclate) Go.exploser(e, i); else l = Go.detacher(e, m & ~ex, ex, { v: o.v || new V3, f: o.f ?? 3 }); if (j) { j.perdus = e.perdus = m; j.saigne = 1; if (o.eclate) j.eclates = (j.eclates | 0) | m & ~ex; } else { e.perdus = m; e.saigne = 1; } return l?.[0] || null; });
    const k = this.s.k, c = Go.teinteSang(this.c), R = Math.sqrt(k); Go.gicler(p, o.dir || null, 30, 6 * R, .05 * R, c, { ouvre: .6 }); Go.gicler(p, UP, 14, 5 * R, .06 * R, c, { ouvre: .7 }); Go.flaque(p, 4, .9 * k, c); ev.son?.('creve', 1, p.x, p.z); ev.son?.('tranche', 1, p.x, p.z); if (r && o.tenu) { Go.tenir(r, o.tenu, o.prise); r.pmax = (n === 'tete' ? .15 : .34) * k; } return r; }
  percer(u, v, d, org = '') { if (!Go.sang.oui) return; this.dans((e, E, j) => { if (!Go.percer(e, E, u, v, d, org)) return; if (j) { j.perce = e.perce; j.saigne = 1; j.coeur = org === 'coeur' ? 1 : 0; } }); ev.son?.('creve', 1); }
  eclater(v = new V3, f = 8) { const p = this.part('torse', new V3); if (Go.sang.oui) this.dans((e, E, j) => { e.dern ||= {}; Go.eclater(e, v, f); e.perdus = this.mage ? Go.TOUT : Go.coupes(E).reduce((s, q) => s | q.bit, 1 << 20); if (j) { j.perdus = e.perdus; j.perce = e.perce = null; } }); else if (!this.mage) this.c.fonte = 1; ev.son?.('creve', 1); ev.son?.('boum', 5, p.x, p.z); return p; }
  saigner(n, k = 8, dir = null, f = 3) { this.attache(n, H); const K = Math.sqrt(this.s.k); Go.gicler(H, dir, k, f * K, .04 * K, Go.teinteSang(this.c), { ouvre: .35 }); }
}
const GENRE = { tete: [/^tete$|^crane$/, /^cou$|^gueule$|^oeil$|paup|machoire/], buste: [/^buste$/], bras1: [/^brasG$/, /^av?G$|^avG$/, /^aile1G$|^w0G$|^a1G$|^b1G$|^ailhG$/, /^c0$/, /^avant/], bras2: [/^brasD$/, /^avD$/, /^aile1D$|^w0D$|^a1D$|^b1D$|^ailhD$/, /^c1$/, /^avant/], jambe1: [/^cuisseG$/, /^arG$/, /^aile2G$|^w2G$|^a2G$|^b2G$/, /^c3$|^t\d$/, /^tibia/], jambe2: [/^cuisseD$/, /^arD$/, /^aile2D$|^w2D$|^a2D$|^b2D$/, /^c5$|^t\d$/, /^tibia/] };

class Scene { constructor(p) { Object.assign(this, p); this.t = 0; this.E = EL[p.u.el]; const s = Math.sin(p.cap), c = Math.cos(p.cap); this.f = new V3(s, 0, c); this.r = new V3(-c, 0, s); this.A = new Acteur(this, p.a, null); this.V = new Acteur(this, p.e.mage ? p.e.M.i : -1, p.e); this.d = p.u.d; this.v = 1; this.fils = [...p.u.T].sort((a, b) => a[0] - b[0]); this.iT = 0; this.md = etat(p.a).perdus & 12 ? 'G' : 'D'; this.mg = this.md === 'D' ? 'G' : 'D'; this.ct = null; this.cote = 1; this.choses = []; }
  P(f, r = 0, h = 0, o = new V3) { const k = this.k; return o.copy(this.O).addScaledVector(this.f, f * k).addScaledVector(this.r, r * k).setY(this.O.y + h * k); }
  debut() { const { A: a, V: v } = this, k = this.k; for (const q of [a, v]) { q.c.scene = 1; q.c.poing = null; if (q.mage) { const j = q.j; j.scene = 1; j.amorce = null; j.ruee = 0; j.fige = 0; j.trou = j.emp = null; q.arme = j.arme; q.dans(() => { A.ranger(); }); } else { q.e.s.gel = q.e.s.levite = 0; q.e.scene = 1; } } a.ech = this.k; v.ech = v.mage ? v.j.ech : v.e.ech; if (v.mage && v.ech > .9 && v.ech < 1.12) a.ech = v.ech;
    { const E = v.E, B = E.boite ||= (() => { const g = E.m.geometry; g.computeBoundingBox(); return g.boundingBox; })(); this.dec = v.mage ? 0 : serre(B.max.z * v.e.ech / k - .18, 0, 1.1); } a.dec = -this.dec; // une bête au long museau : on se tient un peu plus loin
    v.pos.c = Math.PI; a.pos.f = -1.5; Object.assign(a.pos, this.u.A0); Object.assign(v.pos, this.u.V0); v.tord = 0; if (!v.mage) v.e.tord = (e, E) => { const z = v.spasme * .16; if (z < .01) return; for (const [n, i] of Object.entries(E.id)) if (/^(tete|cou|bras|avant|buste|gueule|machoire|av|queue1|aile)/.test(n)) for (let c = 0; c < 3; c++) e.os[i * 3 + c] += Math.sin(this.t * (31 + i * 7 + c * 5) + i) * z; };
    a.pose(this.u.pose || 'pr re r f', .1); Go.sang.fin = .36; U.uPresF.value = 3.4 / k * 1.2; for (const n in LOTS) if (n !== 'aura') for (const o of LOTS[n].l) o.vie = Math.min(o.vie, o.t + .3); // les sorts en cours laissent voir la scène
    v.pose('fl re R d', .12); const p = this.P(0, 0, .5); G.casser(p.x, p.y, p.z, Math.min(9, 2.6 * k + 1), 10, 0); for (const c of [1, -1]) { let l = 0; for (const f of [-1, 0, 1]) { this.P(f, 0, 1.2, M1); M2.copy(this.r).multiplyScalar(c); l += Math.min(T.rayon(M1.x, M1.y, M1.z, M2.x, M2.y, M2.z, 5 * k), rayonBati(M1.x, M1.y, M1.z, M2.x, M2.y, M2.z, 5 * k)); } if (c > 0) this.libre = l; else if (l > this.libre * 1.25) this.cote = -1; }
    const E = this.E; this.cercle = fx('disque', { p: this.P(0, 0, .06), dir: UP, s: .1, mode: E.cer ?? 7, a: E.a, b: E.b, vie: this.d + .5, k: .5, fondu: .1, f: (o, dt) => { o.w += dt * .5; o.s.setScalar(Math.min(3 * k, o.s.x + dt * 9 * k)); } }); G.onde(this.O.x, this.O.y, this.O.z, 9 * k, E, .7); J.choc = .6; J.eclat = .35; ev.son?.('boss', .8); ev.son?.('boum', 6, this.O.x, this.O.z);
    a.bouger(0); v.bouger(0); const cine = document.getElementById('cine-nom'); Ci.filmer([{ d: 1e3, mage: true, fondu: false, ras: .12, vue: (_, __, dt) => this.vue(dt) }], { genre: 'ulti', fin: () => this.fin() }); cine.innerHTML = '<b></b><span></span>'; cine.children[0].textContent = this.u.nom; cine.children[1].textContent = this.a ? 'L’ulti de ' + (MAGES[1].nom || 'l’autre') : 'Ulti'; cine.className = 'on'; }
  maj(dt) { // dt : le temps vrai ; la scène a le sien, qui ralentit quand ça lâche
    this.v = this.t < (this.ral || 0) ? this.vit : mel(this.v, 1, 1 - Math.exp(-dt * 7)); const h = dt * this.v; this.t += h; J.choc = Math.max(0, J.choc - dt * 1.6); if (this.A.mage) this.A.dans((c, E, j) => { j.inv = 1; }); if (this.V.mage) this.V.j.inv = 1;
    while (this.iT < this.fils.length && this.fils[this.iT][0] <= this.t) this.agir(this.fils[this.iT++]); for (const c of this.u.C || []) if (this.t >= c[0] && this.t < c[1]) c[2](this, (this.t - c[0]) / (c[1] - c[0]), h); this.A.bouger(h); this.V.bouger(h); if (this.t >= this.d) Ci.arreter(); }
  agir([, f]) { try { f(this); } catch (e) { console.error(e); } }
  ralentir(v, d) { this.vit = this.v = v; this.ral = this.t + d * v; } // d : en secondes vraies
  son(n, k = 1) { ev.son?.(n, k, this.O.x, this.O.z); } choc(k, e = 0) { J.choc = Math.max(J.choc, k); if (e) J.eclat = Math.max(J.eclat || 0, e); } gris(t) { J.gris = t; }
  impact(p, k = 1, e = .8) { const K = this.k, E = this.E; fx('sphere', { p, s: .1, mode: 0, a: E.a, b: E.b, vie: .16, k: e, f: (o, dt, u) => { o.s.setScalar(.42 * k * K * Math.sqrt(u)); } }); gerbe(ETINCELLE, 12 * k, p.x, p.y, p.z, .1 * K, 9 * Math.sqrt(K) * k, .4, .09 * Math.sqrt(K), E.b); lueur(p.x, p.y, p.z, 5 * K, E.a, .5 * e, .12); this.son('poing', 1); if (k > 1) this.son('poing-l', 1); this.choc(.25 * k); }
  // la main d'un des deux, à la dernière image : c'est là qu'on accroche ce qu'il tient
  tient(q, c, o = 0) { const e = this[q].i, S0 = this; return (p, r) => { sous(e, () => { G.lieuMage('doigts' + c, p); }); p.y += o * S0.k; if (r) r.setFromAxisAngle(UP, S0[q].pos.c - S0[q].cap0 || 0); }; }
  organe(n, p, o = {}) { if (!Go.sang.oui) return null; const c = Go.teinteSang(this.V.c), r = c[0] < .3 && c[2] < .01; return lacherOrgane(n, p, { k: this.k, c: r ? null : c, tache: (p, H, s) => Go.tache(p.x, p.y, p.z, H, s, c), ...o }); }
  // ---------- la caméra : a l'angle (0 derrière A, π derrière V), d la distance, h la hauteur, c ce qu'on regarde ; ce qui finit par 2 est l'arrivée
  viseur(n, o) { const { A: a, V: v } = this; if (n === 'mi') return o.copy(a.part('torse', M1)).lerp(v.part('torse', M2), .5).addScaledVector(UP, .1 * this.k); if (typeof n === 'function') return o.copy(n(this) || this.O); const q = n[0] === 'A' ? a : v, p = n.slice(1); if (p[0] === 'm') { this.tient(n[0], p[1])(o); return o; } return p ? q.part(p, o) : q.part('torse', o); }
  vue(dt) { const L = this.u.P; let i = 0; while (i < L.length - 1 && L[i + 1][0] <= this.t) i++; const p = L[i][1], t0 = L[i][0], t1 = L[i + 1]?.[0] ?? this.d, u = serre((this.t - t0) / (t1 - t0), 0, 1), w = p.vif ? 1 - (1 - u) ** 3 : doux(u), g = n => mel(p[n], p[n + '2'] ?? p[n], w), k = this.k; const c = this.viseur(p.c || 'mi', H.set(0, 0, 0)); if (p.dh) c.y += p.dh * k; c.y = Math.max(c.y, solEn(c.x, c.y, c.z, k) + .38 * k); if (this.iP !== i || !this.ct || this.ct.distanceTo(c) > 6 * k) { this.iP = i; this.ct = c.clone(); } else this.ct.lerp(c, 1 - Math.exp(-dt * (p.suit || 9)));
    let a = g('a'); if (this.V.e?.boss && !this.V.mage && a > 1.7 && a < 4 && typeof p.c === 'string' && p.c[0] === 'V') a = 1.25 + (a - 1.7) * .1; a *= this.cote; const d = g('d') * k + (p.long ? this.dec * k : 0), q = M1.copy(this.ct).addScaledVector(this.f, -Math.cos(a) * d).addScaledVector(this.r, Math.sin(a) * d); q.y += g('h') * k; M2.copy(q).sub(this.ct); const l = M2.length(); M2.divideScalar(l); const m = Math.min(T.rayon(this.ct.x, this.ct.y, this.ct.z, M2.x, M2.y, M2.z, l + .5) - .4, rayonBati(this.ct.x, this.ct.y, this.ct.z, M2.x, M2.y, M2.z, l + .5) - .4); if (m < l) q.copy(this.ct).addScaledVector(M2, Math.max(m, l * .35)); { const h = solEn(q.x, q.y, q.z, k) + .42 * k; if (q.y < h && h - q.y < 2 * k) q.y = h; } Ci.poser(q, this.ct, p.f ? g('f') : 38, p.tr ?? 1.2, (p.z || 0) * this.cote); Ci.C.net = l; Ci.C.flou = p.flou ?? .7; }
  // ---------- la fin : chacun reprend sa vie, ou pas ----------
  fin() { if (S !== this) return; Go.sang.fin = 1; U.uPresF.value = 1; const { A: a, V: v, mortel } = this; if (!this.perdu) while (this.iT < this.fils.length) this.agir(this.fils[this.iT++]); S = null; if (this.cercle) this.cercle.vie = Math.min(this.cercle.vie, this.cercle.t + .4); for (const o of this.choses) o.mort = 1;
    for (const q of [a, v]) { const c = q.c; if (!c) continue; c.scene = c.mains = c.poing = c.tord = c.Tvu = null; c.incl = null; if (q.teinte) c.teinte = null; if (q.mage) { const j = q.j; j.scene = 0; j.v.set(0, 0, 0); j.cam.p.copy(j.p); j.cam.r = undefined; j.attT = 0; q.dans((c, E, j) => { if (c.ge) c.ge.t = Math.max(c.ge.t, c.ge.g.T - .05); if (q.arme && !(j.perdus & 12)) A.equiper(q.arme); }); } } a.j.cam.l = a.j.cap; a.j.cam.t = .08; a.j.echB = Math.min(a.j.echB || 1, 3); a.j.inv = 1; if (v.mage && !v.i) { v.j.cam.l = v.j.cap; v.j.cam.t = .08; }
    if (this.perdu) { if (!v.mage) v.e.s.pause = 1; return; }
    if (v.mage) { if (!MAGES[v.i].distant) v.dans((c, E, j) => { j.fait = 1; j.inv = j.dash = j.bouclier = j.buff.inv = 0; j.dernier = 0; if (mortel) j.vie = Math.min(j.vie, .5); G.blesserMage(mortel ? 1 : .52, undefined, 0, 0, 'ulti'); j.fait = 0; if (!mortel) { j.inv = 1.2; if (j.vie <= .01) j.vie = .04; } if (!v.i) ev.membre?.(j.perdus | 0, false, j.perce ? 'torse' : 0, j.perce?.o); }); return; }
    const e = v.e; e.s.pause = 1.6; e.fait = 1; e.dern = { r: .5, el: this.u.el, kx: this.f.x, kz: this.f.z, k: 2 }; if (mortel) { e.vie = 0; if (e.perdus >= 1 << 20) e.fonte = 1; G.tuer(e, { kx: 0, kz: 0 }); } else { e.vie -= e.vmax * .22; e.faible = Math.min(e.faible || 1, .8); if (e.vie <= 0) G.tuer(e, {}); else { e.fait = 0; e.cd = Math.max(e.cd, 1.4); } } J.stop = 0; } }
export function maj(dt) { S?.maj(dt); }
export const vitesse = () => S ? S.v : 1;
export function passer() { if (Ev.film) { if (Ev.film.t > .4 && !D().net) { Ci.arreter(); return true; } return false; } if (S && S.t > .4 && !D().net) { Ci.arreter(); return true; } return false; }
export function abandonner() { attend = null; Ev.couper(); if (S) { S.perdu = 1; Ci.arreter(); } }
