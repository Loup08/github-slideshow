// L'adversaire ordinateur : il regarde, il bouge, il esquive et il lance, avec les mêmes sorts et les mêmes règles que toi.
import { hy2, hy3 } from './calc.js';
import { X, MAGES, natif } from './mages.js';
import { serre } from './commun.js';
import { dens, hauteur } from './terrain.js';
import { POUVOIRS } from './pouvoirs.js';
import { tirerDeck, ATTAQUE } from './deck.js';
import * as G from './jeu.js';
import * as S from './sorts.js';
import * as A from './armes.js';
import { elanDe } from './duel.js';
import { forme } from './legendes.js';
import * as Ul from './ultis.js';
import { EVEILS } from './eveil.js';
import * as Ec from './eveil-coups.js';
const { J, ennemis, corpsMage, angle } = G, va = (a, b) => a + (b - a) * natif();
//               écart de visée, vitesse du regard, entre deux sorts, chance d'esquiver, réflexe, rafales
export const FORCES = [
  { nom: 'Tranquille', e: .17, w: 3.2, s: [2.8, 4.4], d: .10, r: .34, b: .25 }, { nom: 'Sérieux', e: .085, w: 5.5, s: [1.7, 2.9], d: .34, r: .22, b: .5 },
  { nom: 'Redoutable', e: .04, w: 9, s: [1.0, 1.9], d: .62, r: .13, b: .75 }, { nom: 'Cauchemar', e: .015, w: 14, s: [.6, 1.2], d: .86, r: .07, b: .95 }];
const JAMAIS = new Set(['soulever', 'genese', 'batir', 'fin', 'climat', 'drole', 'teleport', 'relief', 'pont', 'mur', 'zero', 'satellite', 'serieux']);
export function armer(M, o = {}) { if (o.livre) o = { ...o, deck: o.livre.pages.filter(i => !JAMAIS.has(POUVOIRS[i].f)), arme: o.livre.arme, style: natif() < .45 ? 'pres' : 'loin' }; const L = o.deck ? o.deck.map(i => POUVOIRS[i]).filter(Boolean) : tirerDeck(POUVOIRS.filter(p => p.niv <= M.niv && !p.gri && !p.fus && !p.sec && !JAMAIS.has(p.f)), 9, [], natif); M.deck = L; M.cd = new Map; J.mana = G.manaMax(); const w = o.arme ?? A.ARMES[natif() * A.ARMES.length | 0].id; J.evC = natif() < .7 ? 'accord' : EVEILS[natif() * EVEILS.length | 0].id; if (o.fiche) J.tr = o.fiche.tr; M.arme = w; M.style = o.style ?? (natif() < .4 ? 'pres' : 'loin'); A.chargerArme(w); M.pret = () => { M.cd.clear(); Object.assign(M, { tS: va(.6, 1.4), tP: 0, tB: 0, tE: 0, tErr: 0, ex: 0, ey: 0, px: 0, pz: 0, dv: 16, mele: 0, coince: 0, fuite: -1, elanAv: 0 }); }; M.pret(); }
export function penser(M, dt) { const N = FORCES[M.force] || FORCES[1], c = J.cam, q = ennemis.find(e => e.mage && !e.mort); if (J.relance) { J.relance = 0; for (const k of M.cd.keys()) if (POUVOIRS[k].f !== 'relance') M.cd.set(k, 0); } for (const [k, t] of M.cd) if (t > 0) M.cd.set(k, t - dt * (J.buff.cd ? 30 : J.rg?.cd || 1)); if (!q || J.ko > 0) { J.mx = J.mz = 0; return; }
  // regarder : vers là où l'autre sera, avec un peu d'erreur
  const v = MAGES[q.M.i].sacs[X.iJ]?.v, y = J.p.y + 1.7 * J.ech, dx0 = q.c.x - J.p.x, dz0 = q.c.z - J.p.z, D = hy3(dx0, dz0, q.c.y - y), av = Math.min(.5, D / 60); if ((M.tErr -= dt) < 0) { M.tErr = va(.3, .8); M.ex = va(-N.e, N.e); M.ey = va(-N.e, N.e) * .6; }
  const dx = dx0 + (v?.x || 0) * av, dz = dz0 + (v?.z || 0) * av, dy = q.c.y + (v?.y || 0) * av * .5 - y, k = 1 - Math.exp(-dt * N.w); c.l = angle(c.l, Math.atan2(dx, dz) + M.ex, k); c.t += (serre(-Math.atan2(dy, hy2(dx, dz)) + M.ey, -1.15, 1.25) - c.t) * k;
  // bouger : garder sa distance, tourner autour, ne pas rester coincé
  const mele = M.mele > 0 || M.style === 'pres' && D < 26; if (M.mele > 0) M.mele -= dt; else if (J.mana < G.manaMax() * .14 && !(J.perdus & 12)) M.mele = 4; // à sec : il vient se battre à l'arme
   if ((M.tP -= dt) < 0) { M.tP = va(.45, 1.5); M.dv = mele ? 2.4 : va(9, 24); M.cote = natif() < .5 ? -1 : 1; M.px = M.cote * va(.3, 1) * (mele && D < 9 ? .5 : 1); if (natif() < .16) J.veutSaut = true; if (M.style === 'loin' && natif() < .14) M.mele = va(2.5, 5); if (J.vol && q.c.y - J.p.y < 4 && natif() < .5) J.vol = false; }
  const loin = hy2(dx0, dz0); let mz = loin > M.dv * 1.2 ? 1 : loin < M.dv * .55 ? -1 : 0, mx = loin > 45 ? M.px * .3 : M.px; const l = hy2(mx, mz) || 1; J.mx = mx / Math.max(1, l); J.mz = mz / Math.max(1, l); const h = hy2(J.v.x, J.v.z);
  if ((J.mx || J.mz) && h < 1.2 && !(J.fige > 0) && !(J.attT > 0)) { if ((M.coince += dt) > .35) { if (M.coince > 1 && J.niv >= 12) { J.vol = true; J.v.y = Math.max(J.v.y, 8); M.coince = 0; } else J.veutSaut = J.sol; } } else M.coince = Math.max(0, M.coince - dt);
  if (J.niv >= 12 && !J.vol && (q.c.y - J.p.y > 7 || J.eau || J.plonge || loin > 70 || J.v.y < -14)) { J.vol = true; J.v.y = Math.max(J.v.y, 7); J.sol = false; } J.haut = J.plonge; J.monte = J.vol ? serre((q.c.y + 1.5 - J.p.y) * .25, -1, 1) : 0; if (J.vol && J.p.y < hauteur(J.p.x, J.p.z) + 2 && loin > 12) J.monte = 1;
  // esquiver : quand l'autre arme son geste, parfois trop tôt, parfois trop tard
  const autre = MAGES[q.M.i].sacs[X.iC], el = autre ? autre.elan > 0 || autre.ge?.g.arme && loin < 7 ? 1 : 0 : 0; if (el && !M.elanAv && natif() < N.d) M.fuite = N.r + va(0, .25); M.elanAv = el; if (M.fuite > 0 && (M.fuite -= dt) <= 0) { J.mx = M.cote; J.mz = 0; elanDe(); }
  if (J.fige > 0 || J.arret || J.lentT > 0 && J.lentK < .3) return;
  // au corps à corps
  if (mele && loin < 5.5 + J.ech && Math.abs(q.c.y - J.p.y) < 4) { if (J.arme !== M.arme) A.equiper(M.arme); if ((M.tB -= dt) < 0) { M.tB = va(.02, .16) + N.r * .4; A.frapper(); } } else if (J.arme && loin > 14 && !(corpsMage.ge?.g.arme)) A.ranger();
  if (Ec.pret() && D < 24 && (M.tV = (M.tV ?? va(.8, 2.4)) - dt) < 0) { M.tV = va(.6, 3); if (Ec.lancer(S.lancer)) return; } // éveillé, il a aussi son coup spécial
  // l'ulti : dès que la jauge est pleine et que l'autre est à portée ; les plus forts attendent qu'il soit occupé
  if (J.amorce) return; if (Ul.pleine() && D < 17 && !corpsMage.ge?.g.arme && (M.tU = (M.tU ?? va(.4, 1.6)) - dt) < 0) { M.tU = va(1.2, 4) * (el || M.force < 2 ? 1 : .6); if (Ul.lancer(Ul.ULTIS.find(u => u.id === (J.gri?.ulti || M.fiche?.ulti)) || Ul.ULTIS[natif() * Ul.ULTIS.length | 0])) return; }
  // lancer
  if ((M.tS -= dt) < 0 && !corpsMage.ge?.g.arme && D < 95 && !(J.scelle > 0)) { const p = choisir(M, D); if (p) { if (S.lancer(p) !== false) { M.cd.set(p.i, p.cd * .9 * (J.grB?.cd || 1)); if (!J.grB?.anti) J.mana = Math.max(0, J.mana - p.m); } M.tS = va(...N.s); return; } M.tS = .3; }
  if (!J.arme && D < 60 && (M.tE -= dt) < 0) { if (J.eveil || natif() < N.b) { const P = S.traitDeBase(); S.lancer(P); M.tE = P.att ? P.att + va(.04, .3) : va(.28, .5); } else M.tE = va(.5, 1.6); } }
function choisir(M, D) { const L = M.deck.filter(p => !(M.cd.get(p.i) > 0) && (p.m <= J.mana || J.grB?.anti)), un = f => { const l = L.filter(f); return l[l.length * natif() | 0]; }; if (J.gri) { const p = S.menace(J.p, 16) && natif() < .35 + M.force * .15 && un(p => p.f === 'contre' || p.f === 'renvoi') || J.vie < .4 && un(p => p.f === 'rembobine') || natif() < .22 && un(p => p.f === 'silence' || p.f === 'tarir' || p.f === 'temps') || [...M.cd.values()].filter(t => t > 1).length > 6 && un(p => p.f === 'relance'); if (p) return p; } if (J.vie < .45) { const p = un(p => p.f === 'soin' || p.f === 'siphon' || p.f === 'renaissance'); if (p) return p; } if (!(J.bouclier > 0)) { const p = un(p => p.f === 'armure'); if (p && natif() < .5) return p; } if (J.vie < .75 && !(J.bouclier > 0)) { const p = un(p => p.f === 'bouclier'); if (p && natif() < .7) return p; } if (!forme.on) { const p = un(p => p.f === 'forme' || p.f === 'avatar' || p.f === 'buff'); if (p && natif() < .6) return p; } return un(p => ATTAQUE.has(p.f)) || un(p => p.f !== 'soin' && p.f !== 'bouclier' && p.f !== 'forme' && p.f !== 'armure'); }
