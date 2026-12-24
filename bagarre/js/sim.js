/* BAGARRE GÉNÉRALE — simulation déterministe à 20 images/s.
   Seulement + - * / et racine carrée : même résultat au bit près sur tous les téléphones.
   Équipe 0 : camp z > 0 ; équipe 1 : camp z < 0. L'état est du JSON pur (copiable, envoyable). */
import { CARTES, TOURS, PATRONS } from './cartes.js';
export const HZ = 20, PONT = 5.5, LARG_PONT = 1.15, BORD_X = 9, BORD_Z = 16;
const T = (s) => Math.round(s * HZ);
const abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt;
export const D = (e) => CARTES[e.k] || TOURS[e.k];
export const camp = (eq) => (eq ? -1 : 1);

export function alea(S) { // xorshift 32 bits
  let x = S.g | 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; S.g = x | 0; return (x >>> 0) / 4294967296;
}
export function creer({ graine = 1, joueurs, duree = 180, prolong = 120, arene = '', jus = 1, jus0 = 5, sub = 0, reg = null }) {
  const S = { t: 0, g: (graine | 0) || 7, id: 1, duree: T(duree), prolong: T(prolong), e: [], p: [], z: [], sorts: [], j: [], cour: [0, 0], fin: null, phase: 0, cagette: null, prochaine: T(32), cote: 0, m: jus, sub, ar: arene, sur: null, ps: T(38), lots: [], ape: 0, bru: 0, reg };
  if (reg && reg.sur) S.ps = T(reg.sur * .5);
  joueurs.forEach((q, i) => {
    const pioche = q.deck.slice(); for (let a = pioche.length - 1; a > 0; a--) { const b = Math.floor(alea(S) * (a + 1)); [pioche[a], pioche[b]] = [pioche[b], pioche[a]]; }
    S.j.push({ i, eq: q.eq, nom: q.nom, main: pioche.slice(0, 4), file: pioche.slice(4), jus: jus0, bot: q.bot || 0, pat: PATRONS[q.pat] ? q.pat : Object.keys(PATRONS)[0], pr: T(45) });
  });
  for (const eq of [0, 1]) {
    const c = camp(eq); tour(S, 'bistrot', eq, 0, 13.2 * c); tour(S, 'colonne', eq, -PONT, 9.6 * c); tour(S, 'colonne', eq, PONT, 9.6 * c);
  }
  if (reg) { // épreuves de l'aventure : le camp 1 est celui de l'adversaire
    if (reg.pvt) for (const e of S.e) if (e.eq === 1) e.pv = e.pm = Math.round(e.pm * reg.pvt);
    if (reg.garde) for (const [k, x, z, f] of reg.garde) { const e = ent(S, k, 1, x, -z, S.j.findIndex((q) => q.eq === 1)); e.pv = e.pm = Math.round(e.pm * (f || 1)); e.chef = f > 1 ? 1 : 0; delete e.vie; e.att = T(reg.reveil || 0); }
  }
  S.ev = []; return S;
}
function tour(S, k, eq, x, z) { const e = ent(S, k, eq, x, z, -1); e.tour = 1; e.dep = 0; if (k === 'bistrot') e.dort = 1; }
function ent(S, k, eq, x, z, j) {
  const d = CARTES[k] || TOURS[k];
  const e = { id: S.id++, k, eq, j, x, z, pv: d.pv, pm: d.pv, dep: T(d.t === 'bat' ? 1 : .9), cd: 0, w: -1, cib: 0, dx: 0, dz: -camp(eq), v: 0, st: 0, sl: 0, hs: 0, mq: 0, gel: 0, gr: 0, n: 0, sp: 0 };
  if (d.vie) { e.vie = T(d.vie); e.vm = e.vie; }
  if (d.pond) e.sp = T(1.5); if (d.sirop) e.sp = T(d.sirop); if (d.danse) e.sp = T(2.2);
  if (d.mur) e.mur = d.mur; if (d.controle) e.sp = T(2); if (d.croc) e.sp = T(.8); if (d.furtif) e.inv = 1; if (d.nain) e.sp = T(1.2); if (d.fente) e.sp = T(.6); if (d.poulet) e.sp = T(1.6); if (d.partout) e.dep = T(1.5); if (d.recoud) e.sp = T(1.5); if (d.terrier) e.ter = 1;
  S.e.push(e); return e;
}
let S0 = { t: 0 }; // simulation en cours (lecture seule)
const vol = (e) => D(e).vol ? 1 : 0;
const bat = (e) => D(e).t === 'bat';
const sousEau = (e) => e.ter === 1 || (D(e).plonge && abs(e.z) < 1 && !(abs(abs(e.x) - PONT) < LARG_PONT)); // au fond de l'eau, ou sous terre
const flotte = (e) => D(e).flotte || e.ter === 1 || e.fl > S0.t; // le Passeur fait traverser ceux qui le suivent
/* portée du moment : corbeaux aux yeux, brume du marais */
const portee = (e, d) => { let p = d.portee; if (e.avg > S0.t) p = min(p, max(1.4, p * .45)); if (S0.bru > S0.t) p = min(p, e.tour ? 4.4 : 2.3); return p; };
const poche = (e) => e.av > 0; // avalé par le Croque-Mitaine
export function parId(S, id) { if (!id) return null; for (const e of S.e) if (e.id === id) return e; return null; }
const dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return sqrt(x * x + z * z); };
const ecart = (a, b) => max(0, dist(a, b) - D(a).r - D(b).r);
function visable(a, b) {
  if (b.pv <= 0 || b.eq === a.eq || b.inv || b.lT || b.cou > S0.t || b.cch > S0.t || sousEau(b)) return false;
  const c = D(a).cible; if (c === 'b') return bat(b); if (c === 'a') return !!vol(b); return c === 'sa' || !vol(b);
}

/* ---------- zones de pose */
export function posable(S, eq, k, x, z) {
  const d = CARTES[k]; if (!d) return false;
  if (abs(x) > BORD_X || abs(z) > BORD_Z) return false;
  if (d.t === 'sort') return true;
  if (d.partout) return S.e.every((e) => !(bat(e) && dist(e, { x, z }) < D(e).r + .3));
  const zz = z * camp(eq); let ok = zz >= 1.6;
  if (!ok && zz >= -6.5 && zz <= -1.4) ok = S.e.every((e) => !(e.k === 'colonne' && e.eq !== eq && e.x * x > 0)); // tour adverse tombée : on avance
  if (!ok) return false;
  const m = d.t === 'bat' ? d.r + .1 : .25;
  if (abs(x) > BORD_X - m) return false;
  for (const e of S.e) if (bat(e) && dist(e, { x, z }) < D(e).r + m) return false;
  return true;
}
export function jouable(S, ij, slot) { const j = S.j[ij], k = j && j.main[slot]; return k && j.jus >= CARTES[k].c ? k : null; }

/* ordre : {j, s (emplacement), k (carte), x, z} */
export const pouvoirPret = (S, ij) => S.j[ij] && !S.fin && S.t >= S.j[ij].pr;
function pouvoir(S, o) { // le patron du bistrot s'en mêle
  const j = S.j[o.j]; if (!pouvoirPret(S, o.j)) return; j.pr = S.t + T(PATRONS[j.pat].att); const c = camp(j.eq); S.ev.push({ k: 'patron', j: o.j, eq: j.eq, p: j.pat });
  if (j.pat === 'germaine') { j.jus = min(10, j.jus + 2); for (const e of S.e) if (e.tour && e.eq === j.eq && e.pv > 0 && e.pv < e.pm) { const v = min(130, Math.round(e.pm - e.pv)); e.pv += v; S.ev.push({ k: 'soin', id: e.id, d: v }); } }
  else if (j.pat === 'raymond') S.sorts.push({ k: '_balai', eq: j.eq, j: o.j, x: 0, z: 13 * c, t: 0, vus: [] });
  else if (j.pat === 'lulu') { for (const e of S.e) if (e.eq === j.eq && !bat(e) && e.pv > 0) { e.hs = max(e.hs, S.t + T(4)); const v = min(140, Math.round(min(e.pm * .1, e.pm - e.pv))); if (v > 0) { e.pv += v; S.ev.push({ k: 'soin', id: e.id, d: v }); } } }
  else if (j.pat === 'veuve') poserGroupe(S, 'squelette', j.eq, o.j, 0, 10.3 * c, 3);
  else if (j.pat === 'petite') { for (const e of S.e) if (e.eq === j.eq && !bat(e) && e.pv > 0) e.cch = S.t + T(3.5); for (const e of S.e) if (e.eq !== j.eq) { const b = parId(S, e.cib); if (b && b.cch > S.t) { e.cib = 0; e.w = -1; } } }
  else if (j.pat === 'majordome') for (const x of [-PONT, PONT]) S.z.push({ k: 'grille', eq: j.eq, x, z: 0, r: LARG_PONT, t: T(5.5), s: 0 });
  else if (j.pat === 'fossoyeur') { let m = null, q = 0; const L = S.e.filter((e) => e.eq !== j.eq && !bat(e) && !vol(e) && !e.lT && e.pv > 0 && e.z * c > 1); for (const a of L) { let n = 0; for (const b of L) if (dist(a, b) < 2.2) n += (D(b).c || 1) / (D(b).n || 1) + b.pv / 900; if (n > q) { q = n; m = a; } } S.z.push({ k: 'fosse', eq: j.eq, x: m ? m.x : 0, z: m ? m.z : 6 * c, r: 1.9, t: T(1.9), s: 0 }); }
  else for (const e of S.e) if (e.eq !== j.eq && !bat(e) && e.pv > 0 && e.z * c > -.5) { sonner(S, e, 1.5); e.sil = S.t + T(1.5); }
}
function jouer(S, o) {
  if (o.p) { pouvoir(S, o); return; }
  const j = S.j[o.j]; if (!j || S.fin) return; const k = j.main[o.s];
  if (!k || k !== o.k || j.jus < CARTES[k].c || !posable(S, j.eq, k, o.x, o.z)) { S.ev.push({ k: 'refus', j: o.j, s: o.s }); return; }
  const d = CARTES[k]; j.jus -= d.c; j.main[o.s] = j.file.shift(); j.file.push(k); S.ev.push({ k: 'pose', c: k, j: o.j, eq: j.eq, x: o.x, z: o.z, s: o.s });
  if (d.t === 'sort') { S.sorts.push({ k, eq: j.eq, j: o.j, x: o.x, z: o.z, t: 0 }); return; }
  poserGroupe(S, k, j.eq, o.j, o.x, o.z, d.n);
}
const R2 = [[-.75, 0], [.75, 0]], ROND = [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]], R3 = [[0, -.8], [.8, .5], [-.8, .5]], R4 = [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]];
function poserGroupe(S, k, eq, j, x, z, n) {
  const f = n === 1 ? [[0, 0]] : n === 2 ? R2 : n === 3 ? R3 : n === 4 ? R4 : ROND; const ec = n > 4 ? .62 : .75, li = CARTES[k] && CARTES[k].lien ? S.id : 0;
  for (let i = 0; i < n; i++) {
    const p = f[i % f.length]; const e = ent(S, k, eq, max(-8.8, min(8.8, x + p[0] * ec)), max(-15.8, min(15.8, z + p[1] * ec * camp(eq))), j);
    e.dep += i % 7; if (li) e.li = li; if (!vol(e) && !D(e).flotte) horsEau(e, 1); S.ev.push({ k: 'nait', id: e.id });
  }
}

/* ---------- dégâts et états */
function blesser(S, e, dg, src, o = {}) { if (e.att > 1) e.att = 1;
  if (!e || e.pv <= 0) return 0;
  if (e.mq > S.t) dg *= 1.3; if (e.cou > S.t || e.pv <= 0) return 0; if (e.coq > S.t) dg *= .25; if (o.sort && e.tour) dg *= .35;
  dg = Math.round(dg); e.pv -= dg; S.ev.push({ k: 'mal', id: e.id, d: dg, s: src ? src.id : 0 });
  if (e.dort) { e.dort = 0; S.ev.push({ k: 'reveil', id: e.id }); }
  if (e.som > S.t && !o.som && !o.lent0) { e.som = 0; e.st = min(e.st, S.t + 5); S.ev.push({ k: 'eveil', id: e.id }); }
  const d = D(e);
  if (d.blink && e.pv > 0 && !(e.bl > S.t) && src && src.id) {
    e.bl = S.t + T(d.blink); let x = e.x - e.dx * 3, z = e.z - e.dz * 3; if (e.z * z < 0 || abs(z) < 1.5) { z = e.z; x = e.x + (e.x > 0 ? -3 : 3); }
    x = max(-8.5, min(8.5, x)); z = max(-15.5, min(15.5, z)); S.ev.push({ k: 'blink', id: e.id, x: e.x, z: e.z, X: x, Z: z }); e.x = x; e.z = z; e.w = -1;
  }
  if (d.coquille && !e.fc && e.pv > 0 && e.pv < e.pm * .5) { e.fc = 1; e.coq = S.t + T(3); e.w = -1; S.ev.push({ k: 'coquille', id: e.id }); }
  if (e.pv <= 0 && d.revient && !e.rev) { e.rev = 1; e.pv = Math.round(e.pm * d.revient); e.cou = S.t + T(2.2); if (d.folle) e.hs = e.cou + T(90); e.st = e.cou; e.pe = 0; e.gel = 0; e.w = -1; e.cib = 0; S.ev.push({ k: 'couche', id: e.id, x: e.x, z: e.z }); return dg; }
  if (e.pv <= 0) mourir(S, e, src);
  return dg;
}
function sonner(S, e, s, gel) { if (e.pv <= 0) return; if (gel) e.gel = max(e.gel, S.t + T(s)); e.st = max(e.st, S.t + T(s)); e.w = -1; e.el = 0; }
/* la peur : on lâche tout et on court vers chez soi */
function effrayer(S, e, s) { if (e.pv <= 0 || bat(e) || e.lT || e.cou > S.t) return; e.pe = max(e.pe || 0, S.t + T(D(e).masse > 11 ? s * .5 : s)); e.w = -1; e.crs = 0; e.pas = 0; e.cib = 0; S.ev.push({ k: 'peur', id: e.id }); }
function recracher(S, e, x, z) { e.av = 0; e.lT = 0; e.x = x; e.z = z; const a = (e.id % 7) * .3 - .9; lancer(S, e, x + a * 1.6, z + camp(e.eq) * 1.5, .55, 1.6, { c: 'crache' }); sonner(S, e, 1.1); }
function pousser(e, dx, dz, f) { if (bat(e) || e.pv <= 0) return; const m = D(e).masse; f *= m > 15 ? .15 : m > 8 ? .6 : 1; e.kx = (e.kx || 0) + dx * f; e.kz = (e.kz || 0) + dz * f; e.crs = 0; }
/* vol plané : prise de catch, baffe, trampoline, pince */
function lancer(S, e, X, Z, s, h, o = {}) {
  if (e.lT || e.pv <= 0) return false; e.lx = e.x; e.lz = e.z; e.lX = max(-8.6, min(8.6, X)); e.lZ = max(-15.6, min(15.6, Z)); e.lt = 0; e.lT = T(s); e.lh = h; e.ld = o.d || 0; e.lr = o.r || 1.4; e.lq = o.eq === undefined ? 2 : o.eq; e.ls = o.s || 0; e.w = -1; e.kx = e.kz = 0; e.crs = 0; e.pas = 0; e.ft = 0;
  S.ev.push({ k: 'lance', id: e.id, c: o.c || '' }); return true;
}
function planer(S, e) {
  const u = min(1, ++e.lt / e.lT); e.x = e.lx + (e.lX - e.lx) * u; e.z = e.lz + (e.lZ - e.lz) * u; if (e.lt < e.lT) return; const { ld, lr, lq, ls } = e; e.lT = 0; e.lt = 0;
  for (const b of S.e) if (bat(b) && b.pv > 0 && !vol(e)) { const l = dist(e, b), R = D(b).r + D(e).r; if (l < R) { const nx = l > .05 ? (e.x - b.x) / l : 1, nz = l > .05 ? (e.z - b.z) / l : 0; e.x = b.x + nx * R; e.z = b.z + nz * R; } }
  if (!vol(e) && !flotte(e) && !D(e).plonge) horsEau(e, 1); S.ev.push({ k: 'atterrit', id: e.id, x: e.x, z: e.z, r: ld ? lr : 0 });
  if (ld) zoneDeg(S, { id: ls, eq: lq, x: e.x, z: e.z }, e.x, e.z, lr, ld, { sol: 1, pousse: .4 });
}
function mourir(S, e, src) {
  if (e.mort) return; e.mort = 1; e.pv = 0; const d = D(e), eq = e.ct ? e.eo : e.eq; S.ev.push({ k: 'mort', id: e.id, c: e.k, eq: e.eq, x: e.x, z: e.z });
  if (d.boum) zoneDeg(S, e, e.x, e.z, 2, d.boum, { pousse: 1, sol: 1 });
  if (d.enclume) S.p.push({ id: S.id++, k: 'enclume', eq: e.eq, x: e.x, z: e.z, X: e.x, Z: e.z, t: 0, T: T(.55), m: 'lob', d: 260, zone: 1.6, s: e.id, h: 3 });
  if (d.mort && !e.ref) poserGroupe(S, d.mort, eq, e.j, e.x, e.z, d.mortN || 1);
  if (d.mort2 && !e.ref) poserGroupe(S, d.mort2, eq, e.j, e.x + (e.x > 0 ? -.8 : .8), e.z, 1);
  if (e.pst > S.t && !bat(e)) contagion(S, e, e.pso);
  if (!bat(e)) for (const o of S.e) if (D(o).boit && o.pv > 0 && o !== e && dist(o, e) < D(o).boit) { o.sp = max(1, o.sp - T(2.5)); S.ev.push({ k: 'boit', id: o.id, x: e.x, z: e.z }); }
  if (!bat(e) && !e.ref) {
    const au = e.li ? S.e.find((o) => o !== e && o.li === e.li && o.pv > 0) : null; let ch = null;
    if (au) { S.z.push({ k: 'lien', eq, x: e.x, z: e.z, r: .5, t: T(d.lien), s: au.id, c: e.k, j: e.j, li: e.li }); S.ev.push({ k: 'lien', id: au.id, x: e.x, z: e.z }); }
    else if (!d.jeton && !d.mort && !e.cs && !e.av) for (const o of S.e) if (!ch && D(o).recoud && o.pv > 0 && o !== e && o.eq === eq && o.sp <= 0 && o.st <= S.t && !(o.pe > S.t) && dist(o, e) < 5.5) ch = o;
    if (ch) { ch.sp = T(D(ch).recoud); ch.st = S.t + T(1.2); ch.w = -1; S.z.push({ k: 'couture', eq, x: e.x, z: e.z, r: .6, t: T(1.3), s: ch.id, c: e.k, j: e.j }); S.ev.push({ k: 'recoud', s: ch.id, x: e.x, z: e.z }); }
    else if (S.reg && S.reg.leve && !d.jeton && !au && !vol(e)) poserGroupe(S, 'squelette', eq, e.j, e.x, e.z, 1);
  }
  if (d.att === 'gobe') for (const o of S.e) if (o.av === e.id && o.pv > 0) recracher(S, o, e.x, e.z);
  if (src && src.k && src.pv > 0 && D(src).fauche && !bat(e) && !d.jeton && !e.ref && src.eq !== e.eq) { poserGroupe(S, D(src).fauche, src.eq, src.j, e.x, e.z, 1); S.ev.push({ k: 'fauche', x: e.x, z: e.z, s: src.id }); }
  if (e.k === 'metro') poserGroupe(S, 'rat', eq, e.j, e.x, e.z, 2);
  if (e.tour) {
    const v = 1 - e.eq; S.ev.push({ k: 'couronne', eq: v, x: e.x, z: e.z, c: e.k }); if (e.k === 'bistrot') { S.cour[v] = 3; finir(S, v); } else { S.cour[v] = min(3, S.cour[v] + 1); const b = S.e.find((q) => q.k === 'bistrot' && q.eq === e.eq); if (b && b.dort) { b.dort = 0; S.ev.push({ k: 'reveil', id: b.id }); } if (S.phase === 2 || S.sub) finir(S, v); }
  }
}
/* la peste saute du mort à ses voisins */
function contagion(S, e, q) { let n = 0; for (const o of S.e) if (n < 3 && o !== e && o.eq === e.eq && o.pv > 0 && !bat(o) && !o.lT && !sousEau(o) && !(o.pst > S.t) && dist(o, e) < 2.4 + D(o).r) { o.pst = S.t + T(4); o.pso = q; n++; } if (n) S.ev.push({ k: 'peste', x: e.x, z: e.z, r: 2.4 }); }
function finir(S, v) { if (!S.fin) { S.fin = { v, t: S.t }; S.ev.push({ k: 'fin', v }); } }
function zoneDeg(S, src, x, z, r, dg, o = {}) {
  let n = 0;
  for (const e of S.e.slice()) {
    if (e.pv <= 0 || e.eq === src.eq || e.lT || sousEau(e) || (o.sol && vol(e)) || (o.air && !vol(e))) continue; const dd = sqrt((e.x - x) * (e.x - x) + (e.z - z) * (e.z - z));
    if (dd > r + D(e).r) continue; n++; blesser(S, e, dg, src, o); if (o.stun) sonner(S, e, o.stun);
    if (o.lent) e.sl = max(e.sl, S.t + T(o.lent)); if (o.marque) e.mq = S.t + T(o.marque);
    if (o.pousse && dd > .01) pousser(e, (e.x - x) / dd, (e.z - z) / dd, o.pousse);
  }
  return n;
}

/* ---------- frappes */
function toucher(S, a, b) {
  const d = D(a); a.n++; const dg = a.crs >= 1 && d.charge ? d.deg * 2 : d.deg;
  switch (d.att) {
    case 'melee': {
      if (!b || b.pv <= 0) break;
      if (a.k === 'chevalier' && a.spec) { zoneDeg(S, a, a.x, a.z, 1.9, d.deg * 1.35, { stun: .6, sol: 1 }); S.ev.push({ k: 'onde', x: a.x, z: a.z, r: 1.9, c: 'pain' }); break; }
      if (ecart(a, b) > d.portee + 1.1) break;
      if (d.guet && a.spec === 3) { blesser(S, b, d.deg * d.guet, a); S.ev.push({ k: 'coup', id: b.id, s: a.id, f: 2 }); if (b.pv > 0) sonner(S, b, .8); S.ev.push({ k: 'secousse', f: .3 }); break; }
      if (d.execute && !bat(b) && !b.mur && b.pv - dg <= b.pm * d.execute) { const x = b.x, z = b.z; b.rev = 1; blesser(S, b, b.pv * 4 + 9, a); S.ev.push({ k: 'execute', s: a.id, x, z }); a.cd = min(a.cd, T(.55)); break; }
      if (d.zone) { zoneDeg(S, a, b.x * .6 + a.x * .4, b.z * .6 + a.z * .4, d.zone, dg, { sol: 1 }); S.ev.push({ k: 'onde', x: a.x + a.dx * 1.3, z: a.z + a.dz * 1.3, r: d.zone, c: d.faux ? 'faux' : 'roc', s: a.id }); }
      else { const charge = a.crs >= 1 && d.charge; blesser(S, b, dg, a); if (d.drain && a.pv > 0 && a.pv < a.pm) { a.pv = min(a.pm, a.pv + Math.round(dg * d.drain)); S.ev.push({ k: 'drain', id: a.id, s: b.id }); } S.ev.push({ k: 'coup', id: b.id, s: a.id, f: charge ? 2 : 1 }); if (d.mouille && !bat(b)) b.sl = max(b.sl, S.t + T(d.mouille)); if (d.peste && !bat(b) && b.pv > 0) { b.pst = S.t + T(d.peste); b.pso = a.eq; } if (d.aveugle && !bat(b) && b.pv > 0) { if (!(b.avg > S.t)) S.ev.push({ k: 'aveugle', id: b.id }); b.avg = S.t + T(d.aveugle); } if (d.pousse && b.pv > 0) pousser(b, a.dx, a.dz, d.pousse); if (charge && d.panique) { for (const o of S.e) if (o.eq !== a.eq && o !== b && D(o).masse <= 4 && dist(o, a) < 2.6) effrayer(S, o, d.panique); S.ev.push({ k: 'hurle', id: a.id }); } if (charge) { pousser(b, a.dx, a.dz, 2); sonner(S, b, .3); S.ev.push({ k: 'secousse', f: .5 }); } }
      if (d.vole && b.tour | 1) { const vic = S.j.filter((q) => q.eq !== a.eq); const q = vic[S.t % vic.length], m = S.j[a.j]; if (q && m) { const v = min(d.vole, q.jus); q.jus -= v; m.jus = min(10, m.jus + d.vole); S.ev.push({ k: 'vol', id: a.id, j: a.j }); } }
      a.crs = 0; a.pas = 0; break;
    }
    case 'retour': { if (!b) break; const l = max(.01, dist(a, b)); S.p.push({ id: S.id++, k: d.proj, eq: a.eq, x: a.x, z: a.z, vx: (b.x - a.x) / l * d.pv_ / HZ, vz: (b.z - a.z) / l * d.pv_ / HZ, t: 0, T: T(d.ligne / d.pv_), m: 'ligne', d: dg, s: a.id, c: a.k, vus: [], larg: d.larg, sol: 1, pousse: d.pousse, ret: 1 }); break; }
    case 'prise': {
      if (!b || b.pv <= 0 || ecart(a, b) > d.portee + 1.1) break;
      if (bat(b) || D(b).masse >= 15) { blesser(S, b, dg, a); S.ev.push({ k: 'coup', id: b.id, s: a.id, f: 2 }); break; }
      blesser(S, b, dg, a); if (b.pv > 0) { b.x = a.x + a.dx * .3; b.z = a.z + a.dz * .3; lancer(S, b, a.x - a.dx * 2.7, a.z - a.dz * 2.7, .65, 2.2, { d: 150, r: d.zone, eq: a.eq, s: a.id, c: 'catch' }); sonner(S, b, 1.3); } else zoneDeg(S, a, a.x, a.z, 1.4, 90, { sol: 1 });
      break;
    }
    case 'chant': {
      const V = []; for (const e of S.e) if (e.eq !== a.eq && e.pv > 0 && !bat(e) && !e.inv && !e.lT && !sousEau(e)) { const l = dist(a, e); if (l < d.portee + 1.2) V.push([l, e]); }
      V.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id); V.length = min(6, V.length); for (const [, e] of V) { blesser(S, e, dg, a); if (e.pv > 0 && D(e).masse < 15) { e.chm = S.t + T(d.charme); e.chs = a.id; e.w = -1; e.crs = 0; } }
      if (b && bat(b)) blesser(S, b, dg * 1.4, a); S.ev.push({ k: 'chant', s: a.id, ids: V.map((v) => v[1].id) }); break;
    }
    case 'contre-ut': S.z.push({ k: 'contreut', eq: a.eq, x: a.x, z: a.z, r: .4, t: T(1), s: a.id, d: dg, R: d.zone, vus: [] }); S.ev.push({ k: 'contreut', s: a.id }); break;
    case 'allonge': { for (const e of S.e.slice()) { if (e.eq === a.eq || e.pv <= 0 || vol(e) || e.inv || e.lT || sousEau(e)) continue; const ox = e.x - a.x, oz = e.z - a.z, al = ox * a.dx + oz * a.dz; if (al < -.2 || al > d.ligne + d.r + D(e).r) continue; if (abs(ox * a.dz - oz * a.dx) > d.larg + D(e).r) continue; blesser(S, e, dg, a); S.ev.push({ k: 'coup', id: e.id, s: a.id, f: 1 }); } S.ev.push({ k: 'allonge', s: a.id }); break; }
    case 'aspire': {
      let n = 0; for (const e of S.e.slice()) { if (e.eq === a.eq || e.pv <= 0 || e.inv || e.lT || sousEau(e)) continue; const l = max(.01, dist(a, e)); if (l - D(e).r > d.zone) continue; const c = ((e.x - a.x) * a.dx + (e.z - a.z) * a.dz) / l; if (c < .3 && l > 1.3) continue; n++;
        if (bat(e)) { blesser(S, e, dg * 1.6, a); continue; } const m = D(e).masse; if (m <= 1 && l < 1.5) { const x = e.x, z = e.z; blesser(S, e, e.pv + 1, a); a.pv = min(a.pm, a.pv + 45); S.ev.push({ k: 'avale', s: a.id, x, z }); continue; }
        blesser(S, e, dg, a); pousser(e, (a.x - e.x) / l, (a.z - e.z) / l, m < 3 ? .75 : m < 8 ? .42 : .2); }
      let g = 0; for (const p of S.p) { if (g || p.eq === a.eq || p.fin || p.k === 'enclume' || p.k === 'yetiboule') continue; const l = max(.01, sqrt((p.x - a.x) * (p.x - a.x) + (p.z - a.z) * (p.z - a.z))); if (l > 2.8 || ((p.x - a.x) * a.dx + (p.z - a.z) * a.dz) / l < .1) continue; p.fin = 1; g = 1; S.ev.push({ k: 'avale', s: a.id, x: p.x, z: p.z }); }
      S.ev.push({ k: 'aspire', s: a.id }); break;
    }
    case 'baffe': {
      if (!b || b.pv <= 0) break; const l = max(.01, dist(a, b)), nx = (b.x - a.x) / l, nz = (b.z - a.z) / l; blesser(S, b, dg, a); S.ev.push({ k: 'baffe', id: b.id, s: a.id }); S.ev.push({ k: 'secousse', f: .3 });
      if (b.pv > 0 && !bat(b)) { const m = D(b).masse; if (m <= 8) { sonner(S, b, 1.2); lancer(S, b, b.x + nx * (m < 3 ? 5.5 : 4), b.z + nz * (m < 3 ? 5.5 : 4), .7, 2.4, { c: 'baffe' }); } else pousser(b, nx, nz, 2.4); } break;
    }
    case 'pince': { if (!b || b.pv <= 0 || bat(b) || b.lT) break; blesser(S, b, dg, a); if (b.pv > 0 && D(b).masse < 20) { sonner(S, b, 1.8); const c = camp(b.ct ? b.eo : b.eq); lancer(S, b, b.x, c * 14.4 * (abs(b.x) < 2.4 ? .8 : 1), 1.5, 5, { c: 'pince' }); } S.ev.push({ k: 'pince', s: a.id, id: b.id }); break; }
    case 'cri': { for (const e of S.e.slice()) if (e.eq !== a.eq && e.pv > 0 && !e.inv && !e.lT && !sousEau(e) && ecart(a, e) < d.zone) { blesser(S, e, dg, a); effrayer(S, e, d.peur); } S.ev.push({ k: 'cri', s: a.id }); break; }
    case 'gobe': { // une troupe entière dans le ventre, une seule à la fois
      if (!b || b.pv <= 0 || b.lT || ecart(a, b) > d.portee + 1.1) break;
      if (!a.ven && !bat(b) && !vol(b) && D(b).masse <= 6) { a.ven = b.id; b.av = a.id; b.lT = 1e9; b.lt = 0; b.lh = 0; b.w = -1; b.cib = 0; b.kx = b.kz = 0; b.pe = 0; b.st = 0; S.ev.push({ k: 'gobe', s: a.id, id: b.id, x: b.x, z: b.z }); }
      else { blesser(S, b, dg, a); S.ev.push({ k: 'coup', id: b.id, s: a.id, f: 2 }); pousser(b, a.dx, a.dz, 1); } break;
    }
    case 'toupie': { zoneDeg(S, a, a.x, a.z, d.zone, dg, { sol: 1 }); S.ev.push({ k: 'onde', x: a.x, z: a.z, r: d.zone, c: 'fers', s: a.id }); break; }
    case 'surgit': { const g = a.spec === 2; zoneDeg(S, a, g ? a.x : b ? b.x * .7 + a.x * .3 : a.x, g ? a.z : b ? b.z * .7 + a.z * .3 : a.z, d.zone, g ? dg * 1.15 : dg, { sol: 1, pousse: .5 }); if (g) for (const e of S.e) if (e.eq !== a.eq && e.pv > 0 && !bat(e) && !vol(e) && !e.lT && !sousEau(e) && D(e).masse <= 6 && dist(e, a) < d.zone + D(e).r) { const l = max(.05, dist(e, a)); lancer(S, e, e.x + (e.x - a.x) / l * 1.3, e.z + (e.z - a.z) / l * 1.3, .6, 2, { c: 'ver' }); sonner(S, e, .8); } S.ev.push({ k: g ? 'emerge' : 'onde', x: a.x + (g ? 0 : a.dx * 1.2), z: a.z + (g ? 0 : a.dz * 1.2), r: d.zone, c: 'roc', s: a.id }); break; }
    case 'poudre': { // elle endort ; le premier coup reçu réveille
      const x = b ? b.x : a.x + a.dx, z = b ? b.z : a.z + a.dz; for (const e of S.e.slice()) if (e.eq !== a.eq && e.pv > 0 && !e.lT && !sousEau(e) && sqrt((e.x - x) * (e.x - x) + (e.z - z) * (e.z - z)) < d.zone + D(e).r) { const m = D(e).masse; blesser(S, e, bat(e) ? dg * 1.5 : dg, a, { som: 1 }); if (e.pv > 0 && !bat(e)) { sonner(S, e, m > 11 ? d.dodo * .5 : d.dodo); e.som = e.st; } } S.ev.push({ k: 'poudre', s: a.id, x, z, r: d.zone }); break; }
    case 'tornade': zoneDeg(S, a, a.x, a.z, d.zone, d.deg, { sol: 1 }); break;
    case 'langue': if (b && b.pv > 0 && ecart(a, b) < d.portee + 1) { blesser(S, b, dg, a); S.ev.push({ k: 'langue', s: a.id, id: b.id }); } break;
    case 'bombe': if (b) S.p.push({ id: S.id++, k: d.proj, eq: a.eq, x: a.x, z: a.z, X: a.x, Z: a.z, t: 0, T: T(d.proj === 'enclume' || d.proj === 'stele' ? .5 : .32), m: 'lob', d: d.deg, zone: d.zone, s: a.id, h: 2.2, c: a.k, n: a.n }); break;
    case 'tir': if (b && b.pv > 0) S.p.push({ id: S.id++, k: a.soin ? 'seringue' : d.proj, eq: a.eq, x: a.x, z: a.z, b: b.id, v: d.pv_ / HZ, m: 'suit', d: dg, s: a.id, c: a.k, soin: a.soin ? d.soin : 0, rb: d.rebond || 0, vus: [] }); break;
    case 'lob': if (b) { const l = dist(a, b); S.p.push({ id: S.id++, k: a.k === 'sorciere' ? ['potionr', 'potionb', 'potionv'][a.n % 3] : d.proj, eq: a.eq, x: a.x, z: a.z, X: b.x, Z: b.z, t: 0, T: max(4, T(l / d.pv_)), m: 'lob', d: dg, zone: d.zone, s: a.id, c: a.k, h: min(5, 1 + l * .45) }); } break;
    case 'ligne': { if (!b) break; const l = max(.01, dist(a, b)); S.p.push({ id: S.id++, k: d.proj, eq: a.eq, x: a.x, z: a.z, vx: (b.x - a.x) / l * d.pv_ / HZ, vz: (b.z - a.z) / l * d.pv_ / HZ, t: 0, T: T(d.ligne / d.pv_), m: 'ligne', d: dg, s: a.id, c: a.k, vus: [], larg: d.larg, sol: d.cible === 's' ? 1 : 0, pousse: d.pousse || 0, gro: d.grossit || 0 }); break; }
    case 'cone': {
      for (const e of S.e.slice()) { if (!(e.eq !== a.eq && e.pv > 0) || sousEau(e) || (d.cible === 's' && vol(e))) continue; const l = max(.01, dist(a, e)); if (l - D(e).r > d.portee + .9) continue; const c = ((e.x - a.x) * a.dx + (e.z - a.z) * a.dz) / l; if (c < d.cone && l > D(e).r + D(a).r + .2) continue; blesser(S, e, dg, a); if (d.pousse) pousser(e, (e.x - a.x) / l, (e.z - a.z) / l, d.pousse); }
      if (d.feu) S.z.push({ k: 'feu', eq: a.eq, x: a.x + a.dx * 2, z: a.z + a.dz * 2, r: 1.1, t: T(2), s: a.id }); S.ev.push({ k: 'cone', s: a.id, c: a.k }); break;
    }
    case 'eclair': {
      let cur = b; const vus = [], ch = [a.id]; let dgx = d.deg;
      for (let i = 0; i < d.chaine && cur; i++) { vus.push(cur.id); ch.push(cur.id); blesser(S, cur, dgx, a); sonner(S, cur, .35); dgx *= .85; let best = null, bd = 3.2; for (const e of S.e) { if (vus.includes(e.id) || !visable(a, e)) continue; const l = dist(cur, e) - D(e).r; if (l < bd) { bd = l; best = e; } } cur = best; }
      S.ev.push({ k: 'eclair', ch }); break;
    }
    case 'averse': { zoneDeg(S, a, a.x, a.z, d.zone, dg, { lent: .8 }); S.ev.push({ k: 'averse', s: a.id }); if (a.n % 5 === 0 && b && b.pv > 0 && ecart(a, b) < d.zone) { blesser(S, b, 130, a); if (!bat(b)) sonner(S, b, .5); S.ev.push({ k: 'foudre1', s: a.id, id: b.id }); } break; }
    case 'enleve': { // le rayon soulève une troupe au sol ; un volant ou un bâtiment prend la décharge
      if (!b || b.pv <= 0) break; const leve = !bat(b) && !vol(b) && D(b).masse < 15; S.ev.push({ k: 'enleve', s: a.id, id: b.id, l: leve ? 1 : 0 }); blesser(S, b, leve ? dg * .5 : dg * 1.15, a);
      if (leve && b.pv > 0) { sonner(S, b, 2); lancer(S, b, a.x + a.dx * .4, a.z + a.dz * .4, 1.4, 3.6, { d: dg, r: d.zone, eq: a.eq, s: a.id, c: 'ovni' }); } break;
    }
    case 'rayon': { if (!b || b.pv <= 0) break; if (a.rc !== b.id) { a.rc = b.id; a.rt = 0; } a.rt = min(40, (a.rt || 0) + 1); blesser(S, b, 14 + a.rt * a.rt * .075, a); break; }
    case 'flash': { if (!b || b.pv <= 0) break; const v = D(b).vit || 0; blesser(S, b, d.deg * (.6 + v * .75), a); sonner(S, b, .6); S.ev.push({ k: 'flash', s: a.id, id: b.id, v }); break; }
  }
}
function impact(S, p, b) {
  const a = parId(S, p.s) || { id: 0, eq: p.eq, x: p.x, z: p.z }; const src = { id: p.s, eq: p.eq, x: a.x, z: a.z };
  if (p.soin) { b.pv = min(b.pm, b.pv + p.soin); S.ev.push({ k: 'soin', id: b.id, d: p.soin }); return; }
  if (b.mur > 0 && D(b).mur && !p.ref && b.pv > 0 && p.m === 'suit' && a.pv > 0) { b.mur--; b.mt = S.t; S.ev.push({ k: 'renvoi', id: b.id, x: p.x, z: p.z }); S.p.push({ ...p, id: S.id++, eq: b.eq, b: a.id, s: b.id, ref: 1, rb: 0, vus: [], x: b.x + b.dx * .7, z: b.z + b.dz * .7 }); return; }
  S.ev.push({ k: 'impact', c: p.k, x: b.x, z: b.z, id: b.id });
  if (p.c === 'dragon') { zoneDeg(S, src, b.x, b.z, CARTES.dragon.zone, p.d, { lent: 1.8 }); return; }
  if (p.c === 'peintre') { zoneDeg(S, src, b.x, b.z, CARTES.peintre.zone, p.d, { marque: 3 }); return; }
  if (p.c === 'champagne') { zoneDeg(S, src, b.x, b.z, CARTES.champagne.zone, p.d, { air: 1 }); S.ev.push({ k: 'mousse', id: b.id, x: b.x, z: b.z }); return; }
  blesser(S, b, p.d, src); if (p.c === 'hibou' && b.pv > 0 && !bat(b)) sonner(S, b, CARTES.hibou.puni);
  if (p.k === 'larme' && b.pv > 0) b.mq = S.t + T(CARTES[p.c] ? CARTES[p.c].marque : 2);
  if (p.k === 'pelote' || p.k === 'toile') { b.sl = max(b.sl, S.t + T(1.6)); b.la = (b.la || 0) + 1; if (b.la >= 3 && !bat(b)) { b.la = 0; b.lig = S.t + T(1.4); sonner(S, b, 1.4); S.ev.push({ k: 'ligote', id: b.id }); } }
  if (p.k === 'abeille') S.z.push({ k: 'essaim', eq: p.eq, b: b.id, x: b.x, z: b.z, r: .6, t: T(5), s: p.s });
  if (p.rb > 1) { p.vus.push(b.id); let best = null, bd = 4.2; for (const e of S.e) { if (p.vus.includes(e.id) || e.eq === p.eq || e.pv <= 0 || e.inv || sousEau(e)) continue; const l = dist(b, e); if (l < bd) { bd = l; best = e; } } if (best) S.p.push({ ...p, id: S.id++, x: b.x, z: b.z, b: best.id, rb: p.rb - 1, d: p.d * .8, vus: p.vus.slice() }); }
}

/* ---------- déplacement */
function horsEau(e, dur) {
  if (abs(e.z) >= 1.12) return; const px = e.x > 0 ? PONT : -PONT, h = LARG_PONT - .1;
  if (abs(e.x - px) <= h) return;
  if (dur) { e.z = e.z >= 0 ? 1.2 : -1.2; return; }
  const bx = abs(e.x - px) - h, bz = 1.12 - abs(e.z); if (bx < bz) e.x = px + (e.x > px ? h : -h); else e.z = e.z >= 0 ? 1.12 : -1.12;
}
function but(e, tx, tz) { // prochain point de passage
  const d = D(e); if (d.vol || d.saut || flotte(e) || d.plonge || S0.ape > S0.t) return [tx, tz];
  const c = e.z >= 0 ? 1 : -1; if (tz * c > .6 && abs(e.z) > 1.12) return [tx, tz];
  if (abs(e.z) <= 1.35 && abs(abs(e.x) - PONT) < LARG_PONT + .1) { const px = e.x > 0 ? PONT : -PONT; if ((tz > 0) === (e.z > 0) && abs(tz) > 1) return [tx, tz]; return [px, tz > e.z ? 1.9 : -1.9]; }
  const m = e.x * .55 + tx * .45, px = m >= 0 ? PONT : -PONT; return [px, c * 1.25];
}
function bouger(S, e, tx, tz, vit) {
  let [bx, bz] = but(e, tx, tz); let dx = bx - e.x, dz = bz - e.z; let l = sqrt(dx * dx + dz * dz); if (l < .02) { e.v = 0; return; } dx /= l; dz /= l;
  if (!vol(e)) for (const o of S.e) { // contournement des bâtiments
    if (o === e || !bat(o) || o.id === e.cib || o.pv <= 0) continue; const ox = o.x - e.x, oz = o.z - e.z, R = D(o).r + D(e).r + .25, along = ox * dx + oz * dz; if (along < 0 || along > R + 1.4) continue; const lat = ox * dz - oz * dx; if (abs(lat) >= R) continue;
    const s = lat > 0 || (lat === 0 && e.id % 2) ? -1 : 1, k = (1 - abs(lat) / R) * 1.5; const nx = dx + dz * s * k, nz = dz - dx * s * k, n = sqrt(nx * nx + nz * nz); dx = nx / n; dz = nz / n;
  }
  const f = .28; let fx = e.dx * (1 - f) + dx * f, fz = e.dz * (1 - f) + dz * f, n = sqrt(fx * fx + fz * fz); if (n > .05) { e.dx = fx / n; e.dz = fz / n; } else { e.dx = dx; e.dz = dz; }
  const s = min(vit / HZ, l); e.x += dx * s; e.z += dz * s; e.v = vit; e.pas = (e.pas || 0) + s;
}
function regarder(e, b) { const l = dist(e, b); if (l < .01) return; const dx = (b.x - e.x) / l, dz = (b.z - e.z) / l; let fx = e.dx * .55 + dx * .45, fz = e.dz * .55 + dz * .45; const n = sqrt(fx * fx + fz * fz); if (n > .05) { e.dx = fx / n; e.dz = fz / n; } else { e.dx = dx; e.dz = dz; } }

function choisir(S, e) {
  const d = D(e); let best = null, bd = 1e9; const p0 = portee(e, d), vue = p0 < d.portee ? max(p0, min(d.vue, 2.6)) : max(d.vue, d.portee);
  for (const o of S.e) { if (!visable(e, o)) continue; const l = ecart(e, o); if (d.porteeMin && l < d.porteeMin) continue; if (l <= vue && l < bd) { bd = l; best = o; } }
  if (best || d.t === 'bat') return best;
  // sinon : la tour ennemie de son couloir, puis le bistrot
  const v = e.eq ? 1 : -1; let t = null, tb = null, td = 1e9;
  for (const o of S.e) { if (!o.tour || o.eq === e.eq || o.pv <= 0) continue; if (o.k === 'bistrot') { tb = o; continue; } const l = abs(o.x - e.x) + abs(o.z - e.z) * .2; if (o.x * e.x >= 0 || abs(e.x) < .4) { if (l < td) { td = l; t = o; } } }
  return t || tb;
}
function raser(S, e, d, b, l, m) { // L'Aviatrice ne s'arrête jamais
  if (e.pa > 0) { e.pa--; if (e.pa % 4 === 0) { const x = e.x + e.dx * .9, z = e.z + e.dz * .9; zoneDeg(S, e, x, z, d.zone, d.deg, {}); S.ev.push({ k: 'rafale', s: e.id, x, z }); } if (!e.pa) { e.cd = T(d.cad); e.vr = (e.id + e.n++) % 2 ? 1 : -1; } }
  else { const q = max(.01, dist(e, b)), tx = (b.x - e.x) / q, tz = (b.z - e.z) / q, c = tx * e.dx + tz * e.dz, cr = e.dx * tz - e.dz * tx;
    if (e.cd <= 0 && l <= d.portee && c > .94) { e.pa = 24; S.ev.push({ k: 'rase', id: e.id }); }
    else { const loin = e.cd > T(d.cad) * .55, k = loin ? (e.vr || 1) * .12 : cr > 0 || (abs(cr) < .02 && c < 0) ? .15 : -.15, kk = !loin && abs(cr) < .15 && c > 0 ? cr : k; const x = e.dx - e.dz * kk, z = e.dz + e.dx * kk, n = sqrt(x * x + z * z); e.dx = x / n; e.dz = z / n; } }
  const v = d.vit * m * (e.pa > 0 ? 1.25 : 1); e.x += e.dx * v / HZ; e.z += e.dz * v / HZ; e.v = v;
  if (abs(e.x) > 8.6 || abs(e.z) > 15.4) { const q = max(.01, sqrt(e.x * e.x + (e.z - b.z) * (e.z - b.z))), x = e.dx - e.x / q * .25, z = e.dz + (b.z - e.z) / q * .25, n = max(.05, sqrt(x * x + z * z)); e.dx = x / n; e.dz = z / n; }
}
function agir(S, e) {
  const d = D(e); if (e.ct && S.t >= e.ct) { e.eq = e.eo; e.ct = 0; e.cib = 0; e.w = -1; S.ev.push({ k: 'libre', id: e.id }); }
  if (e.pt && S.t >= e.pt) { e.k = e.k0; e.pt = 0; e.w = -1; e.cib = 0; e.cd = 0; S.ev.push({ k: 'depoule', id: e.id }); return; }
  if (poche(e)) { // digestion
    const a = parId(S, e.av); if (!a || a.pv <= 0) { recracher(S, e, e.x, e.z); return; } e.x = a.x; e.z = a.z; if (e.vie !== undefined) e.vie--;
    if (S.t % 10 === 0) { const v = max(28, Math.round(e.pm * .075)); e.pv -= v; a.pv = min(a.pm, a.pv + Math.round(v * .5)); if (e.pv <= 0) { e.av = 0; e.lT = 0; a.ven = 0; S.ev.push({ k: 'digere', s: a.id, id: e.id }); mourir(S, e, null); } } return;
  }
  if (e.lT) { planer(S, e); return; }
  if (e.kx || e.kz) { const kx = e.kx * .28, kz = e.kz * .28; e.x += kx; e.z += kz; e.kx -= kx; e.kz -= kz; if (abs(e.kx) + abs(e.kz) < .03) e.kx = e.kz = 0; }
  if (e.dep > 0) { e.dep--; if (!e.dep && d.impact) { zoneDeg(S, e, e.x, e.z, 2.1, d.impact, { pousse: 1.2, sol: 1, sort: 1 }); S.ev.push({ k: 'onde', x: e.x, z: e.z, r: 2.1, c: 'roc' }); S.ev.push({ k: 'secousse', f: .6 }); } return; }
  if (e.vie !== undefined) { e.vie--; e.pv -= e.pm / e.vm; if (e.vie <= 0 || e.pv <= 0) { mourir(S, e, null); return; } }
  if (e.pst > S.t && S.t % 10 === e.id % 10) { blesser(S, e, 13, { id: 0, eq: e.pso }, { lent0: 1 }); if (e.pv <= 0) return; }
  if (e.att > 0) { e.att--; e.v = 0; if (!e.att && e.chef) S.ev.push({ k: 'gardien', id: e.id }); return; } // gardien de l'aventure, pas encore réveillé
  if (e.hm > S.t) { e.w = -1; if (!bat(e)) { e.dx = -e.dx; e.dz = -e.dz; bouger(S, e, e.x, 15.2 * camp(e.ct ? e.eo : e.eq), min(1.7, (d.vit || 1) * 1.05)); e.dx = -e.dx; e.dz = -e.dz; e.crs = 0; e.pas = 0; } else e.v = 0; return; }
  e.v = 0; if (e.st > S.t || e.dort) return;
  if (e.ft > 0) { // fente de la Mousquetaire
    e.ft--; e.x += e.dx * .62; e.z += e.dz * .62; e.v = 9; for (const o of S.e.slice()) if (o.eq !== e.eq && o.pv > 0 && !vol(o) && !o.inv && !o.lT && !sousEau(o) && !e.fv.includes(o.id) && dist(o, e) < D(o).r + .75) { e.fv.push(o.id); blesser(S, o, d.deg * 1.15, e); S.ev.push({ k: 'coup', id: o.id, s: e.id, f: 2 }); if (bat(o)) e.ft = 0; } return;
  }
  if (e.chm > S.t) { const a = parId(S, e.chs); if (a && a.pv > 0) { if (ecart(e, a) > .3) bouger(S, e, a.x, a.z, max(.9, (d.vit || 1) * .8)); return; } e.chm = 0; }
  if (e.pe > S.t) { bouger(S, e, e.x, 15.4 * camp(e.ct ? e.eo : e.eq), max(1.6, (d.vit || 1) * 1.25)); return; }
  if (e.coq > S.t) { e.pv = min(e.pm, e.pv + 7); return; }
  const po = portee(e, d); if (d.passe && S.t % 4 === 0) for (const o of S.e) if (o.eq === e.eq && o !== e && !bat(o) && !vol(o) && dist(o, e) < d.passe) o.fl = S.t + 14;
  const hate = e.hs > S.t ? 1.4 : e.au > S.t ? 1.18 : 1, lent = e.sl > S.t ? .62 : 1;
  // bâtiments spéciaux
  if (d.pond && --e.sp <= 0) { e.sp = T(d.pond); const a = alea(S), k = d.pondK ? [d.pondK, 1] : a < .36 ? ['rat', 2] : a < .64 ? ['grenouille', 1] : a < .88 ? ['pave', 1] : ['pickpocket', 1]; const n0 = S.e.length; poserGroupe(S, k[0], e.eq, e.j, e.x, e.z - camp(e.eq) * 1.4, k[1]); for (let i = n0; i < S.e.length; i++) S.e[i].dep = 8; return; }
  if (d.sirop && --e.sp <= 0) { e.sp = T(d.sirop); const j = S.j[e.j]; if (j) { j.jus = min(10, j.jus + 1); S.ev.push({ k: 'sirop', id: e.id, j: e.j }); } }
  if (d.cache && !e.inv && e.w < 0 && !e.cib && S.t - (e.ia || 0) > T(d.furtif)) { e.inv = 1; S.ev.push({ k: 'referme', id: e.id }); }
  if (d.danse && --e.sp <= 0) { e.sp = T(d.danse); let n = 0; for (const o of S.e) if (o.eq !== e.eq && o.pv > 0 && !bat(o) && ecart(e, o) < d.zone && !sousEau(o)) { sonner(S, o, 1.3); o.da = S.t + T(1.3); n++; } S.ev.push({ k: 'danse', id: e.id, r: d.zone, n }); }
  if (d.moulin && S.t % 10 === 0) for (const o of S.e) { if (o === e || o.pv <= 0 || dist(o, e) > d.moulin + D(o).r) continue; if (o.eq === e.eq) { if (!o.tour && o.pv < o.pm && !(bat(o))) { o.pv = min(o.pm, o.pv + 26); if (S.t % 30 === 0) S.ev.push({ k: 'soin', id: o.id, d: 78 }); } } else if (!bat(o)) o.sl = max(o.sl, S.t + 13); }
  if (d.largue && (e.lg = (e.lg === undefined ? T(2.2) : e.lg) - 1) <= 0) { e.lg = T(d.largue); const n0 = S.e.length; poserGroupe(S, d.jette, e.eq, e.j, e.x, e.z, 2); for (let i = n0; i < S.e.length; i++) S.e[i].dep = 18; S.ev.push({ k: 'largue', s: e.id }); }
  if (!d.att) return;
  if (d.mur && e.mur < d.mur && S.t - (e.mt || 0) > T(2.2)) { e.mur++; e.mt = S.t; }
  if (d.aura && S.t % 8 === 0) for (const o of S.e) if (o.eq === e.eq && o !== e && !bat(o) && dist(o, e) < d.aura) o.au = S.t + 12;
  if (d.bave && S.t % 9 === 0 && e.pas > .3) { e.pas = 0; S.z.push({ k: 'bave', eq: e.eq, x: e.x - e.dx * .6, z: e.z - e.dz * .6, r: .95, t: T(4), s: e.id }); }
  if (d.nain && e.sp <= 0 && e.w < 0 && abs(e.z) > 1.6) { let n = 0; for (const z of S.z) if (z.k === 'nain' && z.s === e.id) n++; if (n < 4) { e.sp = T(d.nain); e.st = S.t + T(.75); S.z.push({ k: 'nain', eq: e.eq, x: e.x + e.dx * .7, z: e.z + e.dz * .7, r: .55, t: T(28), a: T(1.1), s: e.id }); S.ev.push({ k: 'plante', id: e.id }); return; } }
  if (e.sp > 0) e.sp--;
  if (d.effroi && e.sp <= 0 && S.t % 4 === 0) { let n = 0; for (const o of S.e) if (o.eq !== e.eq && o.pv > 0 && !bat(o) && !o.lT && !o.inv && !(o.pe > S.t) && ecart(e, o) < d.effR) { effrayer(S, o, d.peur); n++; } if (n) { e.sp = T(d.effroi); S.ev.push({ k: 'effroi', id: e.id, r: d.effR }); } }
  if (e.cd > 0) e.cd -= hate * (lent < 1 ? .75 : 1);
  if (e.w >= 0) { // geste en cours : la frappe tombe pile sur l'image du coup
    const b = parId(S, e.cib); if (b && !(d.att === 'tornade')) regarder(e, b);
    if (d.att === 'tornade' && b && b.pv > 0 && ecart(e, b) > .15) bouger(S, e, b.x, b.z, d.vit * .8 * hate * lent);
    e.w -= hate * (lent < 1 ? .75 : 1); if (e.w <= 0) { e.w = -1; toucher(S, e, b); e.spec = 0; if (e.inv === 0) e.ia = S.t; } return;
  }
  let b = parId(S, e.cib); if (b && (b.pv <= 0 || (!e.soin && !visable(e, b)))) { b = null; e.cib = 0; }
  // soigneuse
  if (d.soin && (S.t + e.id) % 5 === 0) { let m = null, f = .93; for (const o of S.e) if (o.eq === e.eq && o !== e && o.pv > 0 && !bat(o) && dist(o, e) < 6.5) { const q = o.pv / o.pm; if (q < f) { f = q; m = o; } } if (m) { e.cib = m.id; b = m; e.soin = 1; } else if (e.soin) { e.soin = 0; e.cib = 0; b = null; } }
  if (e.soin && b && b.pv >= b.pm) { e.soin = 0; e.cib = 0; b = null; }
  if (!e.soin && (!b || (S.t + e.id) % 6 === 0)) { const c = choisir(S, e); if (c && (!b || ecart(e, b) > po + .05)) { b = c; e.cib = c.id; } }
  if (!b) { if (e.ter === 1 && d.t !== 'bat') bouger(S, e, e.x, -13 * camp(e.eq), d.vit); return; }
  const l = ecart(e, b);
  // le Ver : dessous pour avancer, dehors pour mordre
  if (d.terrier) {
    if (e.ter === 1 && l <= d.portee + .25 && abs(e.z) > 1.2) { e.ter = 0; e.tt = S.t; e.cd = T(d.cad); e.w = T(.36); e.spec = 2; regarder(e, b); S.ev.push({ k: 'att', id: e.id, b: b.id, sp: 2, h: 1 }); return; }
    if (e.ter === 0 && l > d.portee + .6 && S.t - e.tt > T(1.4)) { e.ter = 1; e.kx = e.kz = 0; S.ev.push({ k: 'plonge', id: e.id, x: e.x, z: e.z }); }
  }
  // pouvoirs à recharge
  if (d.fente && e.sp <= 0 && l > 1.7 && l < 4.4) { const q = dist(e, b); e.sp = T(d.fente); e.dx = (b.x - e.x) / q; e.dz = (b.z - e.z) / q; e.ft = 8; e.fv = []; e.w = -1; S.ev.push({ k: 'fente', id: e.id }); return; }
  if (d.poulet && e.sp <= 0) { let m = null, q = 0; for (const o of S.e) if (o.eq !== e.eq && !bat(o) && o.pv > 0 && !o.pt && !o.inv && !o.lT && !o.ct && o.dep <= 0 && o.k !== 'poule' && !(o.cou > S.t) && dist(o, e) < 6) { const v = (D(o).c || 1) * 100 + o.pv / 100; if (v > q) { q = v; m = o; } } if (m && (D(m).c || 0) > 2) { e.sp = T(d.poulet); e.st = S.t + T(.9); m.k0 = m.k; m.k = 'poule'; m.pt = S.t + T(4); m.cib = 0; m.w = -1; m.cd = T(.5); m.coq = 0; m.crs = 0; m.soin = 0; m.ft = 0; S.ev.push({ k: 'poulet', s: e.id, id: m.id }); return; } }
  if (d.att === 'rase') { raser(S, e, d, b, l, hate * lent); return; }
  if (d.croc && e.sp <= 0 && !bat(b) && l > 1.6 && l < d.croc && D(b).masse < 15) { e.sp = T(d.crocCd); e.st = S.t + T(.7); regarder(e, b); e.dx = (b.x - e.x) / dist(e, b); e.dz = (b.z - e.z) / dist(e, b); sonner(S, b, .9); b.kx = (e.x + e.dx * 1.1 - b.x); b.kz = (e.z + e.dz * 1.1 - b.z); b.trc = S.t + T(.8); S.ev.push({ k: 'croc', s: e.id, id: b.id, x: b.x, z: b.z }); return; }
  if (d.controle && e.sp <= 0) { let m = null, q = 0; for (const o of S.e) if (o.eq !== e.eq && !bat(o) && o.pv > 0 && !o.ct && !o.inv && o.dep <= 0 && dist(o, e) < 6) { const v = D(o).c || 1; if (v * 100 + o.pv / 100 > q) { q = v * 100 + o.pv / 100; m = o; } } if (m) { e.sp = T(d.controle); m.eo = m.eq; m.eq = e.eq; m.ct = S.t + T(4); m.cib = 0; m.w = -1; m.inv = 0; e.st = S.t + T(.8); S.ev.push({ k: 'controle', s: e.id, id: m.id }); return; } }
  if (d.hante && e.sp <= 0 && !bat(b) && l > 1.5 && l < 6.5) { const q = D(b).r + d.r + .3, X = max(-8.5, min(8.5, b.x - b.dx * q)), Z = max(-15.5, min(15.5, b.z - b.dz * q)); e.sp = T(d.hante); S.ev.push({ k: 'hante', id: e.id, x: e.x, z: e.z, X, Z }); e.x = X; e.z = Z; e.dx = b.dx; e.dz = b.dz; e.st = S.t + T(.35); return; }
  if (d.furtif && !d.cache && !e.inv && S.t - (e.ia || 0) > T(d.furtif) && l > d.portee + 1) { e.inv = 1; S.ev.push({ k: 'furtif', id: e.id }); }
  if (l <= po && e.ter !== 1 && !(d.porteeMin && l < d.porteeMin - .5)) {
    regarder(e, b);
    if (e.cd <= 0 && !(D(e).plonge && sousEau(e) && false)) {
      e.cd = T(d.cad); e.w = T(d.arme); e.spec = e.k === 'chevalier' && e.n % 3 === 2 ? 1 : d.guet && e.inv ? 3 : 0; if (e.inv) { e.inv = 0; e.ia = S.t; if (d.cache) S.ev.push({ k: 'ouvre', id: e.id }); }
      S.ev.push({ k: 'att', id: e.id, b: b.id, sp: e.spec, h: hate * (lent < 1 ? .75 : 1) });
      if (e.w <= 0) { e.w = -1; toucher(S, e, b); }
    }
    return;
  }
  if (!d.vit) return;
  if (e.rc) e.rc = 0;
  let vit = d.vit * hate * lent;
  if (d.charge) { if ((e.pas || 0) > d.charge && !e.crs) { e.crs = 1; S.ev.push({ k: 'charge', id: e.id }); } if (e.crs) vit *= 2; }
  bouger(S, e, b.x, b.z, vit);
}

/* ---------- sorts et zones */
function sort(S, s) {
  const d = CARTES[s.k]; s.t++; const t = s.t, src = { id: 0, eq: s.eq, x: s.x, z: s.z };
  const dans = (e, r) => e.pv > 0 && sqrt((e.x - s.x) * (e.x - s.x) + (e.z - s.z) * (e.z - s.z)) < r + D(e).r;
  switch (s.k) {
    case 'baguettes': if (t === 14 || t === 20 || t === 26) { zoneDeg(S, src, s.x, s.z, d.rayon, d.deg, { sort: 1 }); S.ev.push({ k: 'secousse', f: .15 }); } return t < 30;
    case 'mistral': if (t > 6 && t < 50) { for (const e of S.e) if (e.eq !== s.eq && !bat(e) && dans(e, d.rayon + .4)) { const m = D(e).masse, f = (vol(e) ? .16 : .105) * (m > 15 ? .35 : m > 8 ? .7 : 1); e.z -= camp(s.eq) * f; e.crs = 0; e.pas = 0; e.vent = S.t + 3; if (t % 12 === 0) blesser(S, e, 18, src, { sort: 1 }); } } return t < 52;
    case 'fondue': if (t === 14) S.z.push({ k: 'fondue', eq: s.eq, x: s.x, z: s.z, r: d.rayon, t: T(6), s: 0, sort: 1 }); return t < 15;
    case 'neige': if (t === 13) { for (const e of S.e) if (e.eq !== s.eq && dans(e, d.rayon)) { blesser(S, e, 95, src, { sort: 1 }); sonner(S, e, 3.5, 1); } S.ev.push({ k: 'onde', x: s.x, z: s.z, r: d.rayon, c: 'gel' }); } return t < 14;
    case 'feu14': if (t > 12 && (t - 13) % 5 === 0 && t < 58) { let x, z; do { x = alea(S) * 2 - 1; z = alea(S) * 2 - 1; } while (x * x + z * z > 1); x = s.x + x * d.rayon * .85; z = s.z + z * d.rayon * .85; zoneDeg(S, src, x, z, 1.5, 188, { sort: 1, pousse: .4 }); S.ev.push({ k: 'fusee', x, z, n: (t - 13) / 5 }); } return t < 60;
    case 'greve': if (t === 12) { for (const e of S.e) if (e.eq !== s.eq && bat(e) && dans(e, d.rayon)) { e.st = max(e.st, S.t + T(5)); e.grv = S.t + T(5); e.w = -1; } S.ev.push({ k: 'greve', x: s.x, z: s.z }); } return t < 13;
    case 'banane': if (t === 12) { const P = [[0, 0], [1.4, .9], [-1.4, .9], [.9, -1.4], [-.9, -1.4]]; for (const p of P) { const x = max(-8.7, min(8.7, s.x + p[0])), z = s.z + p[1]; if (abs(z) < 1.2 && abs(abs(x) - PONT) > LARG_PONT) continue; S.z.push({ k: 'banane', eq: s.eq, x, z, r: .5, t: T(16), s: 0, a: 6 }); } } return t < 13;
    case 'camion': { if (t === 1) { s.dir = s.x >= 0 ? -1 : 1; s.vus = []; } if (t < 16) return true; const x = s.dir * (-12 + (t - 16) * .5); s.cx = x; for (const e of S.e.slice()) if (e.eq !== s.eq && e.pv > 0 && !vol(e) && !e.lT && !sousEau(e) && !s.vus.includes(e.id) && abs(e.x - x) < 1.4 + D(e).r * .5 && abs(e.z - s.z) < 1.15 + D(e).r) { s.vus.push(e.id); blesser(S, e, 470, src, { sort: 1 }); S.ev.push({ k: 'coup', id: e.id, s: 0, f: 2 }); if (e.pv > 0 && !bat(e)) { if (D(e).masse <= 8) { sonner(S, e, 1); lancer(S, e, e.x + s.dir * 2, e.z - camp(s.eq) * 2, .6, 1.8, { c: 'camion' }); } else pousser(e, s.dir, 0, 1); } } return t < 66; }
    case 'trampoline': if (t >= 12) for (const e of S.e) if (e.eq === s.eq && !bat(e) && !vol(e) && e.dep <= 0 && !e.lT && !(e.trp > S.t) && dans(e, d.rayon - .5)) { e.trp = S.t + T(4); lancer(S, e, e.x + (s.x - e.x) * -.3, e.z - camp(s.eq) * 6.5, 1, 3.6, { d: 95, r: 1.4, eq: s.eq, s: e.id, c: 'trampo' }); } return t < 72;
    case '_balai': { // un coup de balai recule les troupes au sol de trois cases et demie, jamais les volants
      const c = camp(s.eq), F = 16 - t * .5; s.F = F; s.o ||= []; for (const e of S.e.slice()) { if (e.eq === s.eq || bat(e) || vol(e) || e.pv <= 0 || e.lT || e.z * c <= F) continue;
        let i = s.vus.indexOf(e.id); if (i < 0) { i = s.vus.push(e.id) - 1; s.o[i] = e.z; blesser(S, e, 50, src); e.w = -1; if (e.pv <= 0) continue; } const m = D(e).masse, R = (m > 15 ? 1.2 : m > 8 ? 2.4 : 3.5) - (s.o[i] - e.z) * c; if (R <= 0) continue;
        e.z -= c * min(.7, R, e.z * c - F); e.crs = 0; e.pas = 0; e.vent = S.t + 3; e.trc = S.t + 3; } return F > -1.6; }
    case 'mains': if (t === 12) S.z.push({ k: 'mains', eq: s.eq, x: s.x, z: s.z, r: d.rayon, t: T(2.9), s: 0 }); return t < 13;
    case 'sang': if (t === 12) S.z.push({ k: 'sang', eq: s.eq, x: s.x, z: s.z, r: d.rayon, t: T(5), s: 0 }); return t < 13;
    case 'glas': if (t === 16) { for (const e of S.e.slice()) if (e.eq !== s.eq && !e.lT && !sousEau(e) && dans(e, d.rayon)) { blesser(S, e, 70, src, { sort: 1 }); effrayer(S, e, 2.4); } S.ev.push({ k: 'glas', x: s.x, z: s.z, r: d.rayon }); } return t < 17;
    case 'reflet': if (t === 16) { let m = null, q = 0; for (const e of S.e) if (e.eq !== s.eq && !bat(e) && !e.lT && !sousEau(e) && dans(e, d.rayon)) { const v = (D(e).jeton ? 0 : 5000) + (D(e).c || 0) * 100 / (D(e).n || 1) + e.pm; if (v > q) { q = v; m = e; } }
      if (m) { const k = m.k0 && m.pt ? m.k0 : m.k, z = max(-15, min(15, m.z + camp(s.eq) * 1.6)), e = ent(S, k, s.eq, m.x, z, s.j); e.pv = Math.round(e.pm * .7); e.ref = 1; e.vie = T(13); e.vm = T(26); e.dep = 6; if (!vol(e) && !D(e).flotte) horsEau(e, 1); S.ev.push({ k: 'nait', id: e.id }); S.ev.push({ k: 'reflet', id: e.id, s: m.id, x: s.x, z: s.z }); } else S.ev.push({ k: 'reflet', id: 0, x: s.x, z: s.z }); } return t < 17;
    case 'train': { if (t === 1) s.vus = []; if (t < 18) return true; const z = camp(s.eq) * (18 - (t - 18) * .62); s.cz = z; for (const e of S.e.slice()) if (e.eq !== s.eq && e.pv > 0 && !vol(e) && !e.lT && !sousEau(e) && !s.vus.includes(e.id) && abs(e.z - z) < 1.3 + D(e).r * .5 && abs(e.x - s.x) < d.rayon + D(e).r * .8) { s.vus.push(e.id); blesser(S, e, d.deg, src, { sort: 1 }); S.ev.push({ k: 'coup', id: e.id, s: 0, f: 2 }); if (e.pv > 0 && !bat(e)) { pousser(e, e.x >= s.x ? 1 : -1, 0, 1.2); effrayer(S, e, 1.5); } } return t < 78; }
    case 'heure': if (t === 14) { for (const e of S.e) if (e.eq !== s.eq && !e.lT && !sousEau(e) && dans(e, d.rayon)) { e.hm = S.t + T(4); e.w = -1; e.pe = 0; e.som = 0; if (bat(e)) e.st = max(e.st, e.hm); } S.ev.push({ k: 'heure', x: s.x, z: s.z, r: d.rayon }); } return t < 15;
    case 'pieges': if (t === 12) for (const p of [[0, -1.1], [1.15, .8], [-1.15, .8]]) { const x = max(-8.5, min(8.5, s.x + p[0])), z = s.z + p[1] * camp(s.eq); if (abs(z) < 1.3 && abs(abs(x) - PONT) > LARG_PONT) continue; S.z.push({ k: 'piege', eq: s.eq, x, z, r: .5, t: T(22), s: 0, a: 8 }); } return t < 13;
    case 'cafe': if (t === 10) { for (const e of S.e) if (e.eq === s.eq && !bat(e) && dans(e, d.rayon)) e.hs = S.t + T(6); S.ev.push({ k: 'onde', x: s.x, z: s.z, r: d.rayon, c: 'cafe' }); } return t < 11;
  }
  return false;
}
function zone(S, z) {
  z.t--; const src = { id: z.s, eq: z.eq, x: z.x, z: z.z };
  if (z.k === 'essaim') {
    let b = parId(S, z.b); if (!b || b.pv <= 0) { let best = null, bd = 3.6; for (const e of S.e) if (e.eq !== z.eq && e.pv > 0 && !e.inv && !sousEau(e)) { const l = sqrt((e.x - z.x) * (e.x - z.x) + (e.z - z.z) * (e.z - z.z)); if (l < bd) { bd = l; best = e; } } if (!best) return false; z.b = best.id; b = best; }
    z.x += (b.x - z.x) * .25; z.z += (b.z - z.z) * .25; if (z.t % 10 === 0) blesser(S, b, CARTES.apiculteur.essaim / 2, src); return z.t > 0;
  }
  if (z.k === 'contreut') { z.r += .3; for (const e of S.e.slice()) { if (e.eq === z.eq || e.pv <= 0 || e.lT || sousEau(e) || z.vus.includes(e.id)) continue; const l = sqrt((e.x - z.x) * (e.x - z.x) + (e.z - z.z) * (e.z - z.z)); if (l > z.r + D(e).r) continue; z.vus.push(e.id); blesser(S, e, z.d, src); if (e.pv > 0 && !e.tour) { sonner(S, e, .4); e.crs = 0; if (l > .05) pousser(e, (e.x - z.x) / l, (e.z - z.z) / l, .5); } } return z.r < z.R; }
  if (z.k === 'grille') { for (const e of S.e) if (e.eq !== z.eq && e.pv > 0 && !vol(e) && !bat(e) && !e.lT && !flotte(e) && !D(e).saut && !D(e).plonge && abs(e.x - z.x) < LARG_PONT + .6 && abs(e.z) < 1.5) { e.z = e.z >= 0 ? 1.5 : -1.5; e.kz = 0; e.crs = 0; } return z.t > 0; }
  if (z.k === 'lien') { const o = parId(S, z.s); if (!o || o.pv <= 0) return false; if (z.t > 0) return true; const e = ent(S, z.c, z.eq, z.x, z.z, z.j); e.li = z.li; e.pv = Math.round(e.pm * .6); e.dep = T(.8); S.ev.push({ k: 'nait', id: e.id }); S.ev.push({ k: 'leve', id: e.id, x: z.x, z: z.z }); return false; }
  if (z.k === 'couture') { const o = parId(S, z.s); if (!o || o.pv <= 0) return false; if (z.t > 0) return true; const e = ent(S, z.c, z.eq, z.x, z.z, z.j); e.cs = 1; e.pv = Math.round(e.pm * .5); e.dep = T(.5); if (!vol(e) && !D(e).flotte) horsEau(e, 1); S.ev.push({ k: 'nait', id: e.id }); S.ev.push({ k: 'recousu', id: e.id, x: z.x, z: z.z }); return false; }
  if (z.k === 'nain' || z.k === 'banane' || z.k === 'piege') {
    if (z.a > 0) { z.a--; return true; } for (const e of S.e) { if (e.eq === z.eq || e.pv <= 0 || bat(e) || vol(e) || e.lT || flotte(e) || sousEau(e) || e.dep > 0) continue; const l = sqrt((e.x - z.x) * (e.x - z.x) + (e.z - z.z) * (e.z - z.z)); if (l > z.r + D(e).r) continue;
      if (z.k === 'piege') { blesser(S, e, 165, src, { sort: 1 }); if (e.pv > 0) { sonner(S, e, D(e).masse > 11 ? 1.4 : 2.6); e.tenu = e.st; e.kx = e.kz = 0; e.x = e.x * .4 + z.x * .6; e.z = e.z * .4 + z.z * .6; } S.ev.push({ k: 'piege', id: e.pv > 0 ? e.id : 0, x: z.x, z: z.z }); }
      else if (z.k === 'nain') { zoneDeg(S, src, z.x, z.z, 1.7, 175, { sol: 1, pousse: .8 }); S.ev.push({ k: 'boum', c: 'nain', x: z.x, z: z.z, r: 1.7 }); }
      else { blesser(S, e, 80, src, { sort: 1 }); sonner(S, e, 1.3); e.gli = S.t + T(1.2); pousser(e, e.dx, e.dz, 1.1); S.ev.push({ k: 'glisse', id: e.id, x: z.x, z: z.z }); } return false; }
    return z.t > 0;
  }
  if (z.k === 'sang') { if (z.t % 10 === 0) for (const e of S.e.slice()) { if (e.pv <= 0 || e.lT || sousEau(e) || sqrt((e.x - z.x) * (e.x - z.x) + (e.z - z.z) * (e.z - z.z)) > z.r + D(e).r * .5) continue; if (e.eq !== z.eq) blesser(S, e, 54, src, { sort: 1 }); else if (!e.tour && !bat(e) && e.pv < e.pm && !(e.cou > S.t)) { e.pv = min(e.pm, e.pv + 40); if (z.t % 20 === 0) S.ev.push({ k: 'soin', id: e.id, d: 68 }); } } return z.t > 0; }
  if (z.t % 5 === 0) for (const e of S.e.slice()) {
    if (e.eq === z.eq || e.pv <= 0 || vol(e) || sousEau(e)) continue; if (sqrt((e.x - z.x) * (e.x - z.x) + (e.z - z.z) * (e.z - z.z)) > z.r + D(e).r * .5) continue;
    if (z.k === 'mains' || z.k === 'fosse') { if (e.lT) continue; if (!bat(e) && !flotte(e)) { e.st = max(e.st, S.t + 7); e.tenu = S.t + 7; e.w = -1; } if (z.t % 10 === 0) blesser(S, e, z.k === 'mains' ? 42 : 30, src, { sort: 1 }); } else if (z.k === 'bave') e.sl = max(e.sl, S.t + 9); else if (z.k === 'feu' || z.k === 'lave') { if (z.t % 10 === 0) blesser(S, e, 22, src); } else if (z.k === 'nuage') { if (z.t % 10 === 0) blesser(S, e, 26, src); } else if (z.k === 'fondue') { e.sl = max(e.sl, S.t + 9); if (z.t % 10 === 0) blesser(S, e, 50, src, { sort: 1 }); }
  }
  return z.t > 0;
}

/* ---------- surprises d'arène : annoncées 3 s avant, toujours symétriques */
function surprise(S) {
  if (!S.sur) { if (!S.ar || S.t < S.ps) return; S.sur = { k: S.ar, t: 0, P: [], vus: [] }; S.ps = S.t + T(S.reg && S.reg.sur || 52); S.ev.push({ k: 'alerte', c: S.ar }); return; }
  const s = S.sur, t = ++s.t - T(3), N = { id: 0, eq: 2, x: 0, z: 0 }; let fin = t > 100; if (t === 0) S.ev.push({ k: 'surprise', c: s.k });
  const chacun = (x, z) => { s.P.push([x, z, t]); S.ev.push({ k: 'cible', c: s.k, x, z }); };
  switch (s.k) {
    case 'marche': { if (t < 0) break; const x = -12 + t * .42; s.x = x; for (const e of S.e.slice()) if (e.pv > 0 && !vol(e) && !bat(e) && !e.lT && !sousEau(e) && !s.vus.includes(e.id) && abs(e.x - x) < 1.6 && abs(e.z) < 1.25 + D(e).r) { s.vus.push(e.id); blesser(S, e, 180, N); if (e.pv > 0 && D(e).masse < 15) { const c = e.z === 0 ? (e.eq ? -1 : 1) : e.z > 0 ? 1 : -1; sonner(S, e, .9); lancer(S, e, e.x, c * 3.6, .6, 2, { c: 'camion' }); } } fin = x > 12; break; }
    case 'cuisine': { if (t < 0) break; const z = 1.4 + t * .2; s.x = z; for (const e of S.e.slice()) if (e.pv > 0 && !vol(e) && !bat(e) && !e.lT && !s.vus.includes(e.id) && abs(e.x) < 2.4 && abs(abs(e.z) - z) < .5 + D(e).r) { s.vus.push(e.id); blesser(S, e, 150, N); sonner(S, e, .8); pousser(e, 0, e.z > 0 ? 1 : -1, 1.2); e.gli = S.t + 16; } fin = z > 9; break; }
    case 'toits': case 'asile': case 'volcan': { const g = s.k === 'volcan'; if (t >= -4 && t < 80 && (t + 4) % (g ? 14 : 18) === 0) { const x = alea(S) * 15 - 7.5, z = 2 + alea(S) * 6.5; chacun(x, z); chacun(-x, -z); } for (const p of s.P) if (t - p[2] === 18) { zoneDeg(S, N, p[0], p[1], g ? 1.5 : 1.3, g ? 120 : 170, g ? { sort: 1 } : { sort: 1, stun: .6 }); S.ev.push({ k: g ? 'bombe' : 'foudre', x: p[0], z: p[1] }); if (g) S.z.push({ k: 'lave', eq: 2, x: p[0], z: p[1], r: 1.3, t: T(3.5), s: 0 }); } break; }
    case 'plage': if (t >= 0) for (const e of S.e) if (e.pv > 0 && !bat(e) && !vol(e) && !e.lT && abs(e.z) < 4 && !D(e).plonge && !D(e).flotte) { e.sl = max(e.sl, S.t + 5); if (abs(e.z) > 1.2) e.z += (e.z > 0 ? 1 : -1) * (D(e).masse > 15 ? .015 : .05); } break;
    case 'foire': if (t === 0) S.lots.push({ x: 0, z: 6, t: S.t }, { x: 0, z: -6, t: S.t }); fin = t > 0; break;
    case 'ski': if (t >= 0) for (const e of S.e) if (e.pv > 0 && !bat(e)) e.sl = max(e.sl, S.t + 5); break;
    case 'metro': if (t === 0) { const a = alea(S), k = a < .4 ? ['rat', 4] : a < .7 ? ['pave', 2] : ['grenouille', 3], x = alea(S) < .5 ? PONT : -PONT; for (const eq of [0, 1]) { const j = S.j.findIndex((q) => q.eq === eq); poserGroupe(S, k[0], eq, j, eq ? -x : x, 4.6 * camp(eq), k[1]); } } fin = t > 40; break;
    case 'versailles': if (t >= 0 && t % 10 === 0) for (const e of S.e) if (e.pv > 0 && !bat(e) && e.pv < e.pm && abs(abs(e.x) - 2.8) < 1.7 + D(e).r && abs(abs(e.z) - 5) < 1.7 + D(e).r) { const v = Math.round(min(60, e.pm - e.pv)); e.pv += v; S.ev.push({ k: 'soin', id: e.id, d: v }); } fin = t > 130; break;
    case 'cimetiere': if (t === 0) for (const eq of [0, 1]) { const j = S.j.findIndex((q) => q.eq === eq), c = camp(eq); for (const x of [-PONT, PONT]) poserGroupe(S, 'squelette', eq, j, x, 5 * c, 1); } fin = t > 110; break;
    case 'marais': if (t >= 0) S.bru = S.t + 3; break;
    case 'theatre': { if (t >= -6 && t < 74 && (t + 6) % 20 === 0) { const x = alea(S) * 14 - 7, z = 2.4 + alea(S) * 6; chacun(x, z); chacun(-x, -z); }
      for (const p of s.P) if (t - p[2] === 24) { S.ev.push({ k: 'trappe', x: p[0], z: p[1] }); for (const e of S.e) if (e.pv > 0 && !bat(e) && !vol(e) && !flotte(e) && !e.lT && !sousEau(e) && sqrt((e.x - p[0]) * (e.x - p[0]) + (e.z - p[1]) * (e.z - p[1])) < 1.25) { if (D(e).masse > 13) { sonner(S, e, 1.4); continue; } const X = e.x, Z = e.z; e.z = 13.4 * camp(e.ct ? e.eo : e.eq) + (e.id % 3) * .4 - .4; e.x = max(-7, min(7, e.x)); if (abs(e.x) < 2.6) e.x += e.x >= 0 ? 2.4 : -2.4; e.crs = 0; e.pas = 0; sonner(S, e, 1.1); S.ev.push({ k: 'tombe', id: e.id, x: X, z: Z, X: e.x, Z: e.z }); } } break; }
    case 'lune': if (t >= 0) S.ape = S.t + 3; break;
    default: fin = true;
  }
  if (fin) S.sur = null;
}

/* ---------- un pas de simulation */
export function pas(S, ordres) {
  S.ev = []; if (S.fin && S.t > S.fin.t + T(6)) return S; S.t++; S0 = S;
  if (ordres) for (const o of ordres) jouer(S, o);
  if (!S.fin) {
    const m = S.phase === 0 ? 1 : S.phase === 1 ? 2 : 3; for (const j of S.j) j.jus = min(10, j.jus + S.m * m / (2.8 * HZ) * (S.j.length > 2 ? .82 : 1) * (S.reg && S.reg.sang && j.eq === 1 ? S.reg.sang : 1));
    if (S.phase === 0 && S.t >= S.duree - T(60)) { S.phase = 1; S.ev.push({ k: 'phase', n: 1 }); }
    if (S.phase === 1 && S.t >= S.duree) { if (S.cour[0] !== S.cour[1]) finir(S, S.cour[0] > S.cour[1] ? 0 : 1); else { S.phase = 2; S.ev.push({ k: 'phase', n: 2 }); } }
    if (S.phase === 2 && !S.fin && S.t >= S.duree + S.prolong) { const f = [1, 1]; for (const e of S.e) if (e.tour) f[e.eq] = min(f[e.eq], e.pv / e.pm); finir(S, f[0] === f[1] ? 2 : f[0] > f[1] ? 0 : 1); }
    if (!S.cagette && S.t >= S.prochaine) { S.cagette = { x: S.cote ? PONT : -PONT, z: 0, t: S.t }; S.cote = 1 - S.cote; S.ev.push({ k: 'cagette', x: S.cagette.x }); }
    if (S.cagette && S.t - S.cagette.t > 12) for (const e of S.e) if (e.pv > 0 && !bat(e) && e.dep <= 0 && dist(e, S.cagette) < 1.15 + D(e).r) { const j = S.j[e.j]; if (j) { j.jus = min(10, j.jus + 2); S.ev.push({ k: 'bonus', j: e.j, eq: e.eq, x: S.cagette.x, z: 0 }); } S.cagette = null; S.prochaine = S.t + T(38); break; }
  }
  if (!S.fin) {
    surprise(S); if (S.reg && S.reg.brume) S.bru = S.t + 3;
    for (const c of S.lots) if (S.t - c.t > 12) for (const e of S.e) if (e.pv > 0 && !bat(e) && !e.lT && e.dep <= 0 && dist(e, c) < 1.1 + D(e).r) { const j = S.j[e.j]; if (j) { j.jus = min(10, j.jus + 2); S.ev.push({ k: 'bonus', j: e.j, eq: e.eq, x: c.x, z: c.z }); } c.pris = 1; break; }
    if (S.lots.length) S.lots = S.lots.filter((c) => !c.pris && S.t - c.t < T(20));
    S.sorts = S.sorts.filter((s) => sort(S, s));
    for (const e of S.e.slice()) if (e.pv > 0) agir(S, e);
    // projectiles
    for (const p of S.p.slice()) {
      if (p.m === 'suit') { const b = parId(S, p.b); if (!b || b.pv <= 0) { p.fin = 1; continue; } const l = sqrt((b.x - p.x) * (b.x - p.x) + (b.z - p.z) * (b.z - p.z)); if (l <= p.v + D(b).r * .55) { p.fin = 1; impact(S, p, b); } else { p.x += (b.x - p.x) / l * p.v; p.z += (b.z - p.z) / l * p.v; } }
      else if (p.m === 'lob') { if (++p.t >= p.T) { p.fin = 1; const src = { id: p.s, eq: p.eq, x: p.X, z: p.Z }; const co = CARTES[p.c]; zoneDeg(S, src, p.X, p.Z, p.zone, p.k === 'potionr' ? p.d * 1.35 : p.k === 'potionb' || p.k === 'potionv' ? p.d * .75 : p.d, { sol: co && co.cible === 'sa' ? 0 : 1, pousse: p.k === 'enclume' || p.k === 'stele' ? .5 : 0, stun: p.k === 'potionb' ? .5 : 0, lent: p.k === 'potionb' ? 3 : 0 }); if (p.k === 'potionv') for (const e of S.e) if (e.eq === p.eq && !e.tour && !bat(e) && e.pv > 0 && e.pv < e.pm && dist(e, src) < p.zone + .8) { e.pv = min(e.pm, e.pv + 130); S.ev.push({ k: 'soin', id: e.id, d: 130 }); } if (p.k === 'baluchon' && p.n % 2 === 0) { const n0 = S.e.length, o = parId(S, p.s); poserGroupe(S, 'cornichon', p.eq, o ? o.j : -1, p.X, p.Z, 1); for (let i = n0; i < S.e.length; i++) S.e[i].dep = 6; } S.ev.push({ k: 'boum', c: p.k, x: p.X, z: p.Z, r: p.zone }); if (p.k === 'volaille') { const n0 = S.e.length, o = parId(S, p.s); poserGroupe(S, 'poule', p.eq, o ? o.j : -1, p.X, p.Z, 1); for (let i = n0; i < S.e.length; i++) S.e[i].dep = 6; } if (p.k === 'camembert') S.z.push({ k: 'nuage', eq: p.eq, x: p.X, z: p.Z, r: 1.9, t: T(3.2), s: p.s }); } }
      else { p.t++; if (p.ret === 2) { const o = parId(S, p.s), l = o ? max(.01, dist(o, p)) : 0; if (!o || o.pv <= 0 || l < .8) { p.fin = 1; continue; } const v = CARTES[p.c].pv_ / HZ; p.vx = (o.x - p.x) / l * v; p.vz = (o.z - p.z) / l * v; } if (p.gro) p.larg = .5 + p.t / p.T * .7; p.x += p.vx; p.z += p.vz; const src = { id: p.s, eq: p.eq, x: p.x, z: p.z }; for (const e of S.e.slice()) if (e.pv > 0 && e.eq !== p.eq && !p.vus.includes(e.id) && !(p.sol && vol(e)) && !sousEau(e) && !e.inv && !e.lT && sqrt((e.x - p.x) * (e.x - p.x) + (e.z - p.z) * (e.z - p.z)) < D(e).r + p.larg) { p.vus.push(e.id); blesser(S, e, p.gro ? p.d * (1 + p.t / p.T * p.gro) : p.d, src); S.ev.push({ k: 'impact', c: p.k, x: e.x, z: e.z, id: e.id }); if (p.pousse) { const l = p.pv_ || sqrt(p.vx * p.vx + p.vz * p.vz); pousser(e, p.vx / l, p.vz / l, p.pousse); } } if (p.ret === 1 && p.t >= p.T) { p.ret = 2; p.vus = []; p.t = 0; } else if (p.ret === 2 ? p.t > 60 : p.t >= p.T || abs(p.x) > 10 || abs(p.z) > 17) p.fin = 1; }
    }
    S.p = S.p.filter((p) => !p.fin); S.z = S.z.filter((z) => zone(S, z)); S.e = S.e.filter((e) => !e.mort);
    // séparation des corps
    const E = S.e; for (let i = 0; i < E.length; i++) { const a = E[i], da = D(a); if (a.lT || a.ter === 1) continue; for (let k = i + 1; k < E.length; k++) { const b = E[k], db = D(b); if (b.lT || b.ter === 1) continue; if ((da.vol ? 1 : 0) !== (db.vol ? 1 : 0)) continue; const dx = b.x - a.x, dz = b.z - a.z, R = (da.r + db.r) * (da.t === 'bat' || db.t === 'bat' ? 1 : .86); const q = dx * dx + dz * dz; if (q >= R * R) continue; let l = sqrt(q), nx, nz; if (l < .001) { nx = (a.id % 2) ? 1 : -1; nz = .1; l = 0; } else { nx = dx / l; nz = dz / l; } const o = (R - l); const fa = da.t === 'bat' ? 0 : db.t === 'bat' ? 1 : db.masse / (da.masse + db.masse), fb = db.t === 'bat' ? 0 : da.t === 'bat' ? 1 : 1 - db.masse / (da.masse + db.masse), s = da.t === 'bat' || db.t === 'bat' ? .9 : .32; a.x -= nx * o * fa * s; a.z -= nz * o * fa * s; b.x += nx * o * fb * s; b.z += nz * o * fb * s; } }
    for (const e of S.e) { if (bat(e) || e.lT) continue; e.x = max(-8.9, min(8.9, e.x)); e.z = max(-15.9, min(15.9, e.z)); const d = D(e); if (!d.vol && !d.saut && !flotte(e) && !d.plonge && !(e.trc > S.t) && !(S.ape > S.t)) horsEau(e); }
  }
  return S;
}
export function resume(S) { // empreinte pour détecter une divergence entre téléphones
  let h = 2166136261; const m = (v) => { h ^= Math.round(v * 1000) | 0; h = (h * 16777619) | 0; }; m(S.t); m(S.g); for (const e of S.e) { m(e.id); m(e.x); m(e.z); m(e.pv); } for (const j of S.j) m(j.jus); return h;
}
export const copie = (S) => { const { ev, ...r } = S; const c = JSON.parse(JSON.stringify(r)); c.ev = []; return c; };
