// Le duel : deux mages, les mêmes sorts, la même île. Ici, les règles : qui touche qui, combien ça fait, les manches, le score.
// L'adversaire est soit l'ordinateur (machine.js), soit un ami en direct (reseau.js). Dans les deux cas, c'est un vrai mage du moteur.
import * as THREE from '../lib/three.module.min.js';
import { X, MAGES, sous, ajouter, retirer, natif } from './mages.js';
import { serre } from './commun.js';
import * as T from './terrain.js';
import * as D from './decor.js';
import * as G from './jeu.js';
import * as S from './sorts.js';
import * as A from './armes.js';
import { mouvement, jouer } from './gestes.js';
import { fx, gerbe, monde, ETOILE } from './effets.js';
import { penser, armer } from './machine.js';
import { TEINTES } from './heros.js';
import { PERSOS, chargerPerso, existe, usage } from './troupe.js';
import * as Bl from './blessures.js';
import { gicler } from './gore.js';
import * as Ul from './ultis.js';
import * as Ev from './eveil.js';
const { J, F, ennemis, allies, duel, corpsMage } = G, V3 = THREE.Vector3, W = new V3, va = (a, b) => a + (b - a) * natif();

// de quoi ne jamais confondre les deux mages
export const TENUES = [{ manteau: [.16, .012, .016], haut: [.05, .045, .05], bas: [.014, .012, .014], eclat: [2.8, .45, .18] }, { manteau: [.42, .40, .36], haut: [.05, .06, .10], bas: [.05, .05, .07], eclat: [2.6, 1.7, .4] }, { manteau: [.05, .018, .11], haut: [.36, .34, .40], bas: [.016, .012, .03], eclat: [1.7, .5, 2.8] }, { manteau: [.018, .075, .055], haut: [.45, .43, .36], bas: [.02, .025, .02], eclat: [.4, 2.4, 1.2] }];
export const R = { on: false, etat: '', t: 0, manche: 0, but: 3, score: [0, 0], paix: false, net: null, moi: null, lui: null, lieu: null, o: null, compte: 0 };
Ul.lien.duel = Ev.lien.duel = R; export const lien = {}; // ce que main.js prête : annonces, son, réglages du deck

// ---------- être touché ----------
const corpsVise = M => ({ mage: 1, M, esp: 'heros', D: { v: 1, k: 1, x: 0, d: 0, po: 2, cd: 9 }, p: new V3, p0: new V3, v: new V3, c: new V3, s: {}, cap: 0, ech: 1, h: 1.8, r: .62, vie: 1, vmax: 1, t: 0, ne: 9, g: .5, camp: 1, niv: 0, mort: 0, coup: 0, air: 0 });
// qui arrête vraiment le temps (vitesse zéro) fige l'autre mage en entier : son corps, ses sorts en l'air, ses éclats. Les coups reçus pendant l'arrêt le projettent quand ça repart.
const arrete = M => { const j = M.i === X.m ? J : M.sacs[X.iJ]; return !!j && j.tempoT > 0 && j.tempoV === 0 && !(j.ko > 0); };
export const fige = i => R.on && R.etat === 'combat' && !!MAGES[i] && !arrete(MAGES[i]) && MAGES.some(M => M.i !== i && arrete(M));
const vide = () => ({ n: 0, f: 0, vx: 0, vy: 0, vz: 0, gel: 0, lent: 0, k: .5, petit: 0, el: '' });
function suivre(e) { e.p.copy(J.p); e.p0.copy(J.p); e.v.set(0, 0, 0); e.ech = J.ech; e.h = 1.8 * J.ech; e.r = .62 * J.ech; e.c.set(J.p.x, J.p.y + 1.05 * J.ech, J.p.z); e.cap = J.cap; e.vie = Math.max(0, J.vie); e.niv = J.niv; e.mort = J.ko > 0 || R.etat === 'fin' ? 1 : 0; e.t = J.t || 0; e.mb = corpsMage.mb; e.mbE = corpsMage.mbE; e.mt = corpsMage.mt; e.perce = J.perce || null; e.perdus = J.perdus | 0; e.abime = J.abime | 0; }
// La force d'un coup ne dépend plus des chiffres énormes du niveau 999 : un sort fort enlève au plus un septième de vie, et une avalanche de petits coups s'émousse.
duel.toucher = (e, d, o = {}) => { if (X.distant || Ul.occupe()) return; const M = e.M, a = M.attente; if (R.paix || R.etat !== 'combat') return; if (e.s.marque > 0) d *= 1.6; d *= (J.buff.degats || 1) * (J.evB?.degats || 1); const q = d / G.base(J.niv), mb = Bl.vise(e), tete = mb?.q.nom === 'tete', f = .15 * q / (q + 15) * serre(1 + (J.niv - M.niv) * .004, .45, 1.8) * (tete ? 1.25 : 1) * (J.abime & 15 ? .9 : 1); if (f > (a.fmb || 0)) { a.fmb = f; a.mb = mb ? mb.q.bit : 0; a.pc = mb ? null : Bl.viseTorse(e); }
  J.ulti = Math.min(1, (J.ulti || 0) + f * 1.15); a.n++; a.f += f; a.x = J.p.x; a.y = J.p.y; a.z = J.p.z; a.el = o.el || a.el; const k = (o.k || 0) * .55; a.vx += (o.kx || 0) * k; a.vz += (o.kz || 0) * k; a.vy += (o.ky ?? .35) * k; if (o.gel) a.gel = Math.max(a.gel, o.gel); if (o.lent) a.lent = Math.max(a.lent, o.lent); if (o.vol) J.vie = Math.min(1, J.vie + f * .3); e.coup = 1; if (M.distant && f > .006) gicler(e.c, o.k ? W.set(o.kx || 0, .3, o.kz || 0) : null, Math.min(26, 3 + f * 170), 4 + f * 40, .04); G.ev.degats?.(e, d, false, o.el); };
export function encaisser(a) { // dans la peau de celui qui reçoit
  if (J.ko > 0 || R.etat !== 'combat' || Ul.occupe()) return; const libre = J.dash > 0 || J.inv > 0 || J.buff.inv > 0; if (a.f > 0) { const f = a.f * Math.max(0, 1 - (J.recent || 0) / .34); J.mVise = a.mb | 0; J.mTorse = a.pc || null; if (f > .0015) { const v = J.vie; G.blesserMage(f, a.f > .02 ? a.x : undefined, a.y, a.z, a.el || true); J.recent = (J.recent || 0) + Math.max(0, v - J.vie); } }
  if (libre || J.ko > 0) return; Bl.recevoir(a); const l = Math.hypot(a.vx, a.vy, a.vz); if (l > .5) { const k = Math.min(1, 20 / l); J.v.x += a.vx * k; J.v.y += a.vy * k; J.v.z += a.vz * k; if (a.vy > 2) J.sol = false; }
  if (a.gel > 0) { if (!(J.figeR > 0)) { J.fige = Math.min(1.3, .5 + a.gel * .3); J.figeR = 5.5; } else { J.lentT = Math.max(J.lentT || 0, 1); J.lentK = .55; } } if (a.lent > 0) { J.lentT = Math.max(J.lentT || 0, Math.min(2.6, a.lent)); J.lentK = a.k; } if (a.petit) { J.echB = .5; J.buff.tE = Math.max(J.buff.tE || 0, 3.5); } }
// ce que les sorts ont écrit sur le corps visé (gel, aspiration, poule…) devient quelque chose que l'autre ressent
function relever(M) { const e = M.e, a = M.attente, s = e.s; if (s.gel > 0) a.gel = Math.max(a.gel, s.gel); if (s.lent > 0 || s.peur > 0 || s.charme > 0) { a.lent = Math.max(a.lent, 1.4); a.k = .5; } if (s.levite > 0) a.vy += .5; if (s.ecrase > 0) { a.vy -= 1.2; a.ec = 1; } if (s.poule > 0 || s.petit > 0) a.petit = 1; const m = s.marque; e.s = m > 0 ? { marque: m } : {};
  if (!R.paix && R.etat === 'combat') { a.vx += serre(e.v.x + (e.p.x - e.p0.x) * 8, -30, 30) * .4; a.vy += serre(e.v.y + (e.p.y - e.p0.y) * 8, -30, 30) * .3; a.vz += serre(e.v.z + (e.p.z - e.p0.z) * 8, -30, 30) * .4; } }
export function resoudre(dt) { // à la fin de chaque pas : on relève les coups et chacun prend les siens
  if (!R.on) return; const [A0, B0] = MAGES; for (const M of MAGES) { const e = M.e; relever(M); if (e.s.marque > 0) e.s.marque -= dt; e.coup = Math.max(0, e.coup - dt * 6); }
  for (const [de, a] of [[A0, B0], [B0, A0]]) if (!de.distant) { const lent = sous(de.i, () => J.tempo < .55 && J.tempoT > 0 && J.tempoV > 0); if (lent) { a.attente.lent = Math.max(a.attente.lent, .3); a.attente.k = .16; } } // qui arrête le temps l'arrête pour l'autre
  for (const M of MAGES) { const a = M.attente, plein = a.n || a.gel || a.lent || a.petit || a.em || a.tr || a.ec || Math.abs(a.vx) + Math.abs(a.vy) + Math.abs(a.vz) > .3; if (M.distant) { if ((M.tE = (M.tE || 0) - dt) < 0 && plein) { M.tE = .10; R.net?.coup(a); M.attente = vide(); } } else { if (plein) { M.attente = vide(); sous(M.i, () => encaisser(a)); } sous(M.i, () => { if (!monde.fige[M.i]) J.recent = (J.recent || 0) * Math.exp(-dt / 2.3); /* figé, le corps ne récupère pas : un arrêt du temps coûte au plus un tiers de la vie */ suivre(M.e); }); continue; } sous(M.i, () => suivre(M.e)); } }

// ---------- la partie des autres mages, à chaque pas ----------
export function majScene(dt) { if (!R.on) return; for (const M of MAGES) if (M.attente) M.attente = vide(); R.net?.lireEtat(); R.net?.envoyer(dt); } // pendant un ulti, tout le reste attend
export function maj(dt) { if (!R.on) return; for (let i = 1; i < MAGES.length; i++) { const M = MAGES[i], h = monde.fige[i] ? 0 : dt; sous(i, () => { if (M.distant) R.net?.jouer(M, h); else if (!h) { J.mx = J.mz = 0; return; } else { if (R.etat === 'combat' || R.etat === 'ko') penser(M, dt); else { J.mx = J.mz = 0; } G.majMage(dt); const c = J.cam, d = G.regard(W), k = 5 * J.ech; c.pos.set(J.p.x - d.x * k, J.p.y + 1.75 * J.ech - d.y * k, J.p.z - d.z * k); } G.majEtres(h); A.majArmes(h); }); } resoudre(dt); regler(dt); R.net?.envoyer(dt); }

// ---------- le terrain du duel ----------
export function trouverLieu(h = natif) { let m = null, s = 1e9; for (let i = 0; i < 260; i++) { const x = (h() * 2 - 1) * 600, z = (h() * 2 - 1) * 600, y = T.hauteur(x, z); if (y < 1.5 || y > 90) continue; const a = h() * 6.283, sx = Math.sin(a) * 13, sz = Math.cos(a) * 13; let p = 0; for (const k of [-1.2, -1, -.5, .5, 1, 1.2]) { const q = T.hauteur(x + sx * k, z + sz * k); if (q < 1) p += 50; p += Math.abs(q - y); } for (const k of [-1, 1]) for (const b of D.batis) if (Math.hypot(b.x - x - sx * k, b.z - z - sz * k) < b.r + 3) p += 40; for (const k of [-1, 1]) for (const q of D.arbres) if (Math.abs(q.x - x - sx * k) < 3 && Math.abs(q.z - z - sz * k) < 3) p += 6; if (p < s) { s = p; m = { x, z, a }; if (p < 3) break; } } return m; }
const poste = (L, k) => { const x = L.x + Math.sin(L.a) * 13 * k, z = L.z + Math.cos(L.a) * 13 * k; return new V3(x, Math.max(T.hauteur(x, z), 0) + .3, z); };
function placer(M, k) { sous(M.i, () => { const p = poste(R.lieu, k); J.p.copy(p); J.v.set(0, 0, 0); J.cap = J.cam.l = R.lieu.a + (k > 0 ? Math.PI : 0); J.cam.t = .10; J.cam.r = undefined; J.cam.p.copy(p); Object.assign(J, { vie: 1, mana: G.manaMax(), ko: 0, inv: 1, fige: 0, figeR: 0, lentT: 0, recent: 0, bouclier: 0, vol: false, plonge: false, renait: 0, dash: 0, dashT: 0, ruee: 0, amorce: null, tempoT: 0, tempo: 1, ech: 1, echB: 1, tenu: null }); for (const c of ['tD', 'tV', 'tM', 'tC', 'tI', 'tE']) J.buff[c] = 0; Object.assign(J.buff, { degats: 1, vit: 1, mana: 0, cd: 0, inv: 0 }); corpsMage.ge = null; Ev.raz(); Bl.entier(); if (M.e) { suivre(M.e); M.e.s = {}; } M.attente = vide(); M.pret?.(); }); }

// ---------- manches ----------
export function manche() { Ul.abandonner(); S.nettoyer(); ennemis.length = allies.length = 0; if (R.manche) { T.refaire(); D.refaireDecor(); } R.manche++; R.etat = R.paix ? 'combat' : 'prep'; R.t = 3.4; R.compte = 4; placer(MAGES[0], R.moi === 0 ? -1 : 1); placer(MAGES[1], R.moi === 0 ? 1 : -1); for (const M of MAGES) ennemis.includes(M.e) || M.i && ennemis.push(M.e); if (R.manche > 1 || R.net?.on) R.net?.serie(); lien.neuf?.(); if (!R.paix) lien.annonce(`Manche ${R.manche}`, `Premier à ${R.but}`); }
function regler(dt) { for (const M of MAGES) sous(M.i, () => { J.arret = R.etat === 'prep' || !!monde.fige[M.i]; });
  if (R.etat === 'prep') { R.t -= dt; const n = Math.ceil(R.t - .4); if (n < R.compte && n > 0 && n < 4) { R.compte = n; lien.compte(String(n)); } if (R.t <= .4) { R.etat = 'combat'; R.debut = 1; lien.compte('Combat !', true); } }
  else if (R.etat === 'ko') { R.t -= dt; if (R.t <= 0) { if (Math.max(...R.score) >= R.but) { R.etat = 'fin'; lien.fin(R.score[0] > R.score[1]); } else if (!R.net || R.net.hote) { R.net?.manche(); manche(); } } } }
export function ko(perdant) { // perdant : 0 moi, 1 l'autre
  if (R.etat !== 'combat' || R.paix) return; J.ko = 9; if (R.net && !R.net.hote) return; // c'est l'hôte qui tranche : il voit que je suis tombé
  verdict(perdant);  }
export function verdict(perdant) { if (R.etat !== 'combat') return; R.etat = 'ko'; R.t = 3.2; R.score[1 - perdant]++; lien.score(); lien.annonce(perdant ? 'K.-O.' : 'Tu es tombé', `${R.score[0]} à ${R.score[1]}`); }

// ---------- entrer, sortir ----------
const GARDE = ['niv', 'xp', 'toutes', 'arme', 'armeG', 'rel', 'secrets', 'fus', 'mai', 'exploits', 'calme', 'morts', 'tues', 'casse', 'ulti'];
// prendre l'apparence et la transformation d'un combattant
const peau = f => f.corps === 'zero' ? null : f.corps, chevDe = f => new V3(...f.chev);
usage.qui = () => MAGES.map(M => X.m === M.i ? corpsMage.skin : M.sacs[X.iC]?.skin);
function enfiler(f) { J.tr = f.tr; J.ultiC = f.ulti; J.armeG = f.arme; Object.assign(corpsMage, { skin: peau(f), chev: chevDe(f), base: f.chev, pal: f.pal }); }
export function entrer(o) { // o : { paix, but, hautNiveau, nom, niv, distant, net, hote, lieu, moi, force, chev, pal }
  if (R.on) quitter(true); const av = {}; for (const k of GARDE) av[k] = J[k]; av.p = J.p.clone(); av.cap = J.cap; av.tenue = { skin: corpsMage.skin, chev: corpsMage.chev, pal: corpsMage.pal, base: corpsMage.base }; av.ultiC = J.ultiC; av.tr = J.tr; av.F = { boss: F.boss, calme: F.calme, attente: F.attente }; R.avant = av; S.nettoyer(); G.fermer(); ennemis.length = allies.length = G.depouilles.length = 0; F.faille = F.actuel = null; J.exploits = { ...(J.exploits || {}) }; J.secrets = { ...(J.secrets || {}) }; J.fus = { ...(J.fus || {}) };
  T.refaire(); D.refaireDecor(); G.peupler(); Object.assign(R, { on: true, o, paix: !!o.paix, but: o.but || 3, score: [0, 0], manche: 0, net: o.net || null, moi: o.moi ?? 0, lieu: o.lieu || trouverLieu() }); J.duel = 1; J.ulti = 0; J.calme = true; if (o.haut !== false) { J.toutes = true; J.niv = G.NMAX; J.rel = {}; } J.reveil = () => { if (R.paix) J.p.copy(poste(R.lieu, 1)); };
  const autres = Object.keys(PERSOS).filter(k => k !== J.perso), fi = o.lui, perso = fi ? fi.corps : existe(o.perso) ? o.perso : autres[natif() * autres.length | 0], pareil = perso === J.perso; chargerPerso(perso);
  if (o.moiF) { chargerPerso(o.moiF.corps); enfiler(o.moiF); A.ranger(); }
  const M = ajouter({ equipe: 1, fiche: fi || null, niv: o.haut !== false ? G.NMAX : o.niv, distant: !!o.distant, nom: fi && !o.distant ? fi.nom : o.nom || 'Rival', chev: fi ? chevDe(fi) : new V3(...(TEINTES[o.cheveux] || TEINTES[['blanc', 'roux', 'blond', 'noir'][natif() * 4 | 0]])), base: fi ? fi.chev : TEINTES[o.cheveux], skin: perso === 'zero' ? null : perso, pal: fi ? fi.pal : o.pal || (o.distant && !pareil ? null : TENUES[o.distant ? 0 : natif() * 4 | 0]), force: o.force ?? 1 }); MAGES[0].niv = J.niv; for (const m of MAGES) { m.e = corpsVise(m); m.attente = vide(); } M.surKo = () => ko(1); sous(1, () => { J.reveil = () => { if (R.paix) J.p.copy(poste(R.lieu, -1)); }; J.ex = 0; if (fi) { J.tr = fi.tr; J.ultiC = fi.ulti; } if (!o.distant) armer(M, fi ? { ...o, fiche: fi, deck: fi.deck, arme: fi.arme, style: fi.style } : o); }); R.lui = M; manche(); lien.entre(); }
export function quitter(muet) { if (!R.on) return; monde.fige.fill(false); Ul.abandonner(); const n = R.net; R.on = false; R.net = null; R.etat = ''; S.nettoyer(); ennemis.length = allies.length = 0; retirer(); MAGES[0].e = null; const a = R.avant; for (const k of GARDE) J[k] = a[k]; Object.assign(F, a.F); J.duel = 0; Bl.entier(); J.reveil = null; J.arret = false; J.fige = J.lentT = 0; J.vie = 1; J.ko = 0; J.mana = G.manaMax(); J.p.copy(a.p); J.v.set(0, 0, 0); J.cap = a.cap; J.tr = a.tr; J.ultiC = a.ultiC; Object.assign(corpsMage, a.tenue); T.refaire(); D.refaireDecor(); G.peupler(); Ev.raz(); n?.finir?.(); if (!muet) lien.sorti(); }
export const revanche = () => { R.score = [0, 0]; R.manche = 0; T.refaire(); D.refaireDecor(); manche(); lien.score(); };
export const elanDe = () => { if (J.dashT > 0 || J.ko > 0) return false; A.esquiver(); J.dashT = .75; J.dash = .2; J.inv = Math.max(J.inv, .32); jouer(corpsMage, mouvement(J.vol ? 'vol' : 'elan')); G.ev.son?.('elan', 1); return true; };
