// Comment chaque ligne de pouvoirs3.js devient un sort : sa forme et ses réglages, son geste, ses couleurs à lui et le signe qu'il trace en partant.
import { POUVOIRS, FAMILLES, ICONES } from './pouvoirs.js';
import { L2 } from './pouvoirs2.js';
import { L3 } from './pouvoirs3.js';
import { EL } from './sorts.js';
import { GOUTTE, ECLAT, ORBE } from './effets.js';
import { VRAIS } from './corps.js';

export const ne = (k, parent, nom, a, b, css, o = {}) => Object.defineProperty(EL, k, { value: { ...EL[parent], nom, a, b, css, vers: parent, cle: k, ...o }, enumerable: false });
ne('nacre', 'lumiere', 'Nacre', [1.9, 1.6, 2.1], [2.8, 2.7, 2.9], '#f3e9ff', { fum: [.82, .78, .86], dur: [.92, .88, .96] });
ne('encre', 'ombre', 'Encre', [.10, .14, .42], [.55, .75, 1.7], '#7f93d8', { fum: [.012, .014, .03], dur: [.03, .03, .06] });
ne('miel', 'nature', 'Miel', [2.7, 1.35, .10], [3.0, 2.4, .8], '#ffbe3c', { p: GOUTTE, fum: [.62, .44, .16], o: { lent: 2.5 }, dur: [.72, .42, .06] });
ne('cristalrose', 'arcane', 'Quartz rose', [2.4, .70, 1.6], [3.0, 1.9, 2.7], '#ff9ed8', { p: ECLAT, fum: [.70, .45, .60], dur: [.92, .46, .72] });
ne('corail', 'feu', 'Corail', [2.8, .62, .48], [3.0, 1.6, 1.25], '#ff8672', { p: ORBE, fum: [.62, .34, .30], o: {}, dur: [.86, .34, .28] });
ne('verre', 'glace', 'Verre', [.55, 1.75, 1.6], [2.2, 2.9, 2.8], '#bff5ec', { fum: [.78, .90, .88], o: {}, dur: [.62, .86, .82] });

// un hasard qui donne toujours la même chose : le même sort sur tous les appareils
let g = 7; export const h = () => { g = (g * 1103515245 + 12345) & 0x7fffffff; return g / 0x7fffffff; };
const BETES = [['molosse', 2, 2.4], ['colosse', 1, 1.3], ['demon', 1, 1.5], ['molosse', 5, 1.3], ['veilleur', 3, 1.4], ['colosse', 2, 1], ['ophanim', 1, 1.2], ['molosse', 1, 4.5], ['demon', 2, 1.1], ['veilleur', 6, .9], ['archange', 1, 1.3], ['colosse', 1, 2], ['demon', 3, 1.3]];
// le bon objet pour la bonne matière
export const NATIFS = {}; // l'objet lancé par une magie (grimoires.js)
const vif = E => NATIFS[E]?.[0] || ({ terre: 'roche', sable: 'roche', glace: 'pic', verre: 'pic', cristalrose: 'pic', argent: 'epee', or: 'epee', rouille: 'lance', magma: 'roche', nacre: 'trait', encre: 'trait' })[E] || 'orbe';
// chaque moule rend [forme, réglages, attente, force, genre du geste, élan]. u : 0 au niveau 201, 1 au niveau 998 ; de(a) : la variante suivante ; r(a, b) : de plus en plus grand
export const M = {
  // les attaques de formes4.js
  cov: (E, { de, r, n }) => ['convoi', { n: n(4, 7), s: r(2, 3.2), v: de([44, 56, 36]), tete: ['ombre', 'os', 'fauve', 'noirrouge'].includes(E) ? 'crane' : 0 }, 8, 1.2, 'POUSSE', .30],
  dmn: (E, { r, n }) => ['dominos', { n: n(7, 11), h: r(.85, 1.15) }, 7.5, 1.25, 'POUSSE', .26],
  eta: (E, { de, r }) => ['etau', { s: r(4, 6), n: de([2, 3, 1]) }, 7, 1.2, 'OUVRE', .28],
  fue: (E, { de, r }) => ['fouet', { n: de([3, 2, 4]), r: r(2.6, 3.8), l: r(24, 34) }, 4.5, 1.1, 'TRANCHE', .18],
  grp: (E, { k, r }) => ['grappin', { moi: k % 2, look: vif(E) === 'orbe' ? 'lance' : vif(E), r: r(4.4, 6.4) }, 6, 1.15, 'JET', .18],
  bul: (E, { de, r }) => ['bulle', { R: r(9, 14), h: r(5, 8), dur: de([1.7, 2.1]) }, 9, 1.05, 'LEVE', .26],
  rou: (E, { r }) => ['rouleau', { s: r(2.4, 3.8), look: { or: 'piece', rouille: 'engrenage', aimant: 'engrenage', hasard: 'de', os: 'crane', temps: 'engrenage' }[E] || 'meteorite', dur: r(3.4, 4.6) }, 8, 1.2, 'POUSSE', .28],
  tou2: (E, { de, r }) => ['tourelle', { look: vif(E), n: de([1, 2, 1]), dur: r(6.5, 9) }, 13, 1.15, 'LEVE', .30],
  plo: (E, { r }) => ['plongeon', { h: r(16, 24), r: r(7.5, 11) }, 6.5, 1.25, 'LEVE', .12],
  ail: (E, { de, r }) => ['aileron', { n: de([1, 2, 1]), s: r(2.1, 3) }, 6.5, 1.15, 'ABAT', .24],
  ecl: (E, { de, r }) => ['encercler', { R: r(8, 11), n: de([13, 16, 10]), look: vif(E) === 'orbe' ? 'lance' : vif(E), r: r(5, 7) }, 7, 1.15, 'TOURNE', .22],
  gpe: (E, { de, r }) => ['grappe', { n: de([7, 9, 6]), look: vif(E), t: r(1.1, 1.6), r: r(3.6, 5) }, 6, 1.1, 'JET', .24],
  rid: (E, { de, r }) => ['rideau', { rangs: de([7, 6, 8]), n: de([9, 8, 11]), w: r(9, 13), look: vif(E) === 'orbe' ? 'lance' : vif(E) }, 7.5, 1.15, 'HAUT', .28],
  mrq: (E, { de, r }) => ['marque', { n: de([4, 3, 5]), pas: de([.42, .55, .3]), r: r(7, 10) }, 7.5, 1.2, 'POINTE', .22],
  org: (E, { de, r }) => ['orgue', { n: de([9, 7, 11]), look: vif(E), h: r(.85, 1.15) }, 7, 1.15, 'LEVE', .28],
  mng: (E, { de, r }) => ['manege', { R: r(10, 14), n: de([6, 5, 8]), look: vif(E), t: r(.9, 1.3) }, 8.5, 1.15, 'TOURNE', .26],
  bil: (E, { de, r }) => ['billard', { n: de([5, 4, 7]), fois: de([2, 3, 1]), r: r(4.2, 6) }, 4.5, 1.1, 'POINTE', .18],
  asc: (E, { r }) => ['ascenseur', { r: r(3.8, 5.4), h: r(10, 16) }, 7.5, 1.25, 'LEVE', .24],
  arm: () => ['armure', {}, 26, 1.1, 'RAMASSE', .34],
  sem: (E, { de, r }) => ['semis', { n: de([8, 10, 7]), R: r(7, 11), look: vif(E), r: r(2.8, 3.8) }, 6.5, 1.1, 'JET', .22],
  reb: (E, { u, de, r, n }) => ['rebond', { n: n(4, 8), r: r(3.6, 5.4), t: r(.8, 1.5), look: de([vif(E), 'astre', 'orbe', 'croissant', 'roche']), gonfle: de([.16, .28, .05]), trou: de([.4, .55]) }, 4.5, 1.05, 'JET', .24],
  jai: (E, { de, r, n }) => ['jaillir', { n: n(20, 38), R: r(9, 17), look: de([vif(E), 'lance', 'pic', 'epee', 'trait']), t: r(.9, 1.4), v: de([58, 44, 78]), dur: de([1.2, .7, 1.8]), fin: de([0, 2.4, 0]) }, 5.5, 1.1, 'LEVE', .28],
  vag: (E, { u, de, r }) => ['vague', { r: r(18, 40), l: r(70, 150), h: r(6, 12), k: r(20, 30), v: de([34, 46, 28]), trou: u > .5 ? 3 : 0 }, 7.5, 1.05, 'POUSSE', .30],
  met: (E, { u, de, r }) => { const n = de([1, 1, 3, 1, 5]); return ['meteore', { r: r(9, 17) / Math.pow(n, .42), n, R: 22, look: de(['roche', 'monde', 'astre', 'lune']), trou: .55, v: de([62, 80, 50]) }, 8.5, 1.25 / Math.sqrt(n), 'HAUT', .32]; },
  tam: (E, { u, de, r }) => ['tambour', { n: de([4, 3, 6, 5]), R: r(7, 11), pas: de([.34, .5, .2]), trou: u > .35 }, 6, 1.0, 'ABAT', .22],
  env: (E, { de, r, n }) => ['envol', { n: n(6, 12), dur: r(4, 6.5), s: de([1.2, 1.8, .85]), fin: de([0, 3, 3.6]) }, 7, 1.1, 'OUVRE', .26],
  plu: (E, { de, r, n }) => ['pluie', { n: n(22, 44), R: r(14, 28), r: r(3, 4.4), look: de([vif(E), 'lance', 'astre', 'epee', 'roche', 'pic', 'croissant']), t: r(.8, 1.3), trou: .45, dur: de([2.2, 1.4, 3.2]), haut: de([38, 26]) }, 7, 1.15, 'HAUT', .28],
  sou: (E, { de, r }) => ['souffle', { dur: r(1.9, 2.8), l: r(32, 52) }, 7.5, 1.1, 'POUSSE', .26, 1],
  gue: (E, { u, de, r }) => ['gueule', { r: r(6, 11) * de([1, .8, 1.15]), n: de([1, 4, 1, 7]), trou: .6 }, 6, 1.15, 'ABAT', .26],
  sce: (E, { de, r, n }) => ['sceaux', { n: n(6, 12), R: r(26, 44), r: r(2.8, 4.2), dur: de([.16, .09, .24]), trou: de([.35, 0, .5]) }, 7, 1.1, 'POINTE', .24],
  cas: (E, { u, de, r, n }) => ['cascade', { n: n(7, 13), l: r(38, 72), r: r(3, 4.6), gonfle: de([1, 1.5, .5]), zigzag: de([0, 4, 0, 0, 6]), fourche: de([0, 0, 16, 0]), haut: de([0, 1]), pas: de([.11, .07, .16]), trou: .45 }, 6, 1.1, 'ABAT', .24],
  ech: (E, { u, de, r }) => ['echiquier', { n: de([6, 8, 5]), c: r(3.4, 4.6), h: r(6, 13) }, 7, 1.1, 'RAMASSE', .28],
  spi: (E, { u, de, r, n }) => ['spirale', { bras: de([3, 2, 4, 5, 1]), n: n(28, 48), dur: de([1.4, .9, 2]), tours: de([1.2, 2.2, .6]), look: de([vif(E), 'croissant', 'orbe', 'trait', 'pic']), t: r(.7, 1.1), r: 2.8, suit: de([0, 1]), monte: de([0, 0, 1]), trou: u > .4 ? .3 : 0 }, 5.5, 1.1, 'TOURNE', .24],
  nov: (E, { u, de, r }) => ['nova', { r: r(18, 34), k: r(24, 38), trou: u > .3 ? de([0, .16, .22]) : 0 }, 6, 1.1, 'OUVRE', .28],
  leg: (E, { de, r, n }) => ['legion', { n: n(12, 24), teinte: EL[E].a.map(v => v * .8), fin: de([['nova', { r: r(12, 20), d: .7 }], ['jaillir', { n: 22, R: 9, d: .8 }], ['tambour', { n: 3, R: 8, d: .8 }], ['fleur', { r: 8, d: .8 }], ['croix', { d: .8, l: 14, dur: 1.4 }]]) }, 10, 1.1, 'RAMASSE', .30],
  poi: (E, { de, r }) => ['poigne', { s: r(6, 10) * de([1, .85, 1.15]) }, 6.5, 1.35, 'LEVE', .28],
  fle: (E, { u, de, r }) => ['fleur', { n: de([9, 6, 12, 7]), r: r(6.5, 11), etages: de([2, 3, 1]), dur: de([1.9, 1.4, 2.4]), trou: .4 }, 6.5, 1.15, 'OUVRE', .28],
  inv: (E, { u, k }) => { const [esp, n, ech] = BETES[k % BETES.length]; return ['invocation', { esp, n, ech, f: 4 + u * 12, dur: 32, teinte: EL[E].a.map(v => Math.min(2.4, v * .8 + .04)) }, 22, 1, 'LEVE', .36]; },
  cro: (E, { de, r }) => ['croix', { n: de([4, 2, 6, 3, 5]), l: r(14, 24), w: de([.5, .9, .32]), dur: r(2.2, 3.4), vit: de([1.6, 2.8, 1]), sens: de([1, -1]), incl: de([0, .5, 0, 1]), trou: de([1, 0]), r: r(4, 7) }, 7, 1.1, 'TOURNE', .26],
  per: (E, { u, de, r }) => ['percee', { l: r(34, 54), n: de([1, 4, 1, 7, 2]), w: r(1, 1.6), sillon: de([1.4, 0, 2.2]) }, 4.5, 1.1, 'TRANCHE', .24],
  iai: (E, { de, r }) => ['iai', { l: r(46, 84), traits: de([1, 3, 1, 7, 2]), incl: de([.1, -.9, 1.5, .5]), charge: de([.85, .6, 1.1]) }, 6, 1.25, 'TRANCHE', .28],
  jug: (E, { u, de, r }) => { const n = de([1, 4, 1, 8]); return ['jugement', { s: r(10, 18) / (n > 1 ? 1.7 : 1), n, look: de(['epee', 'lance', 'pic']), trou: .5, seisme: n < 2, lave: u > .6 && n < 2 }, 8.5, 1.35, 'HAUT', .32]; },
  ten: (E, { de, r, n }) => ['tenaille', { n: n(9, 15), R: r(16, 28), h: de([6, 2, 14]), look: de([vif(E), 'lance', 'croissant', 'epee', 'astre']), t: r(.8, 1.2), v: de([70, 95]), trou: .3 }, 6, 1.1, 'OUVRE', .24],
  pen: (E, { de, r }) => ['pendule', { n: de([4, 6, 3]), r: r(16, 28), s: r(6, 10), pas: de([.62, .45, .8]), travers: de([0, 1]), look: de([0, 'meteorite', 0, 0]) }, 7, 1.2, 'TRANCHE', .30],
  zon: (E, { de, r }) => ['zone', { R: r(12, 26), dur: r(8, 12), eff: de([{ lent: 2 }, { brule: 1 }, { poison: 1 }]) }, 8, 1.0, 'RAMASSE', .26],
  gar: (E, { u, de, r }) => ['gardien', { ech: r(3.8, 7) * de([1, .85, 1.1]), dur: r(18, 28), aura: de([0, 1]), trou: u > .5 ? .3 : 0 }, 26, 1.05, 'LEVE', .42],
  cni: (E, { de, r, n }) => ['chaines', { n: n(4, 10), dur: r(3, 4.4), R: r(20, 34) }, 9, 1.05, 'LEVE', .30],
  dan: (E, { de, r, n }) => ['danse', { n: n(6, 13), R: r(22, 34), retour: de([0, 1]), incl: de([0, .8]), fin: de([0, ['nova', { r: 14, d: .7 }], 0, ['jaillir', { n: 20, R: 9, d: .8 }]]) }, 6.5, 1.15, 'TRANCHE', .22],
  toi: (E, { de, r }) => ['toile', { n: de([8, 6, 11, 3]), R: r(11, 20), dur: r(2.2, 3.4), h: de([3, 6]), r: r(5, 8) }, 7.5, 1.1, 'OUVRE', .28],
  cta: (E, { r, n }) => ['compte', { n: n(10, 26), R: r(30, 60), dur: r(2.2, 3) }, 14, 1.3, 'POINTE', .34],
  mar: (E, { u, de, r }) => ['marteau', { s: r(4.4, 8) * de([1, .7, 1.1]), n: de([1, 3, 1]), ondes: de([3, 4, 5]) }, 7, 1.3, 'ABAT', .30],
  moi: (E, { de, r }) => ['moisson', { r: r(12, 20), n: de([1, 2, 3]), dur: de([.5, .4, .34]), incl: de([.12, .5, 0]), onde: de([0, 1]) }, 4.5, 1.15, 'TOURNE', .22],
  raf: (E, { de, r, n }) => ['rafale', { n: n(30, 56), dur: r(1.6, 2.4), look: de(['poing', 'paume', 'poing', 'lance']), spectre: de([0, 1]), r: r(5, 9) }, 7, 1.15, 'JET', .22, 1],
  boc: (E, { u, de, r }) => ['bouclier', { f: r(.6, 1.4), dur: r(10, 16) }, 14, 1, 'RAMASSE', .24],
  fon: (E, { de, r, n }) => ['fontaine', { n: n(16, 30), R: r(12, 22), look: de([vif(E), 'orbe', 'astre', 'pic', 'croissant']), t: r(.7, 1.2), r: r(2.8, 3.8), trou: .3 }, 6.5, 1.1, 'LEVE', .26],
  tra: (E, { de, r, n }) => { const c = de([1, 20, 5, 3, 1, 9]); return ['trait', { look: de([vif(E), 'lance', 'croissant', 'astre', 'crane', 'trait']), n: c, t: r(1, 1.8) / Math.pow(c, .3), r: r(4, 7) / Math.pow(c, .35), v: de([90, 70, 130]), trou: c > 5 ? .25 : .55, perce: de([0, 0, 1]) }, 1.6, .8, 'JET', .18]; },
  sip: (E, { r }) => ['siphon', { R: r(24, 40), dur: r(2.2, 3) }, 9.5, 1.1, 'RAMASSE', .28, 1],
  cag: (E, { r }) => ['cage', { R: r(16, 28), dur: r(4, 5.4) }, 11, 1.1, 'LEVE', .30],
  gel: (E, { de, r }) => ['controle', { t: de(['gel', 'cristal', 'levite', 'gel', 'peur', 'ecrase', 'petit']), R: r(16, 34), dur: r(4, 6.5) }, 10, .9, 'HAUT', .26],
  fro: (E, { u, de, r, n }) => ['fronde', { n: n(5, 11), R: de([3, 4.4, 2.2]), look: de([vif(E), 'epee', 'croissant', 'astre', 'lance', 'orbe']), t: r(.7, 1.1), r: r(2.8, 4.2), charge: de([.7, .45, 1]), pas: de([.12, .06, .2]), trou: .3 }, 4.5, 1.05, 'TOURNE', .22],
  lan: (E, { de, r }) => ['trait', { look: de(['lance', 'epee', 'pic']), t: r(1.8, 3.4), r: r(6, 9), v: de([150, 200, 115]), suit: 5, trou: .5, perce: de([0, 1]) }, 3, 1.05, 'JET', .26],
  nue: (E, { u, de, r, n }) => ['nuee', { n: n(120, 200), dur: r(5, 7.5), R: r(3.6, 6), fin: de([0, 1]), creuse: u > .5 }, 9, 1.1, 'TRANCHE', .26],
  dom: (E, { u, de, r }) => ['domaine', { R: r(26, 50), dur: r(6, 8), trou: u > .5 ? 5 : 0 }, 13, 1.05, 'OUVRE', .36],
  soi: (E, { r }) => ['soin', { f: r(.55, 1), R: 1 }, 14, 1, 'RAMASSE', .26],
  sat: (E, { r, n }) => ['satellite', { R: r(15, 27), n: n(10, 16) }, 14, 1.4, 'HAUT', .34],
  vri: (E, { de, r }) => ['vrille', { r: r(4.6, 8), t: r(.5, .9), lames: de([0, 1]), jet: de([0, 0, 1]), l: r(46, 60) }, 4.5, 1.2, 'RAMASSE', .22],
  tel: (E, { de, r }) => ['teleport', { l: r(60, 130), d: 1 }, 2.5, .6, 'POINTE', .12],
  ann: (E, { de, r }) => ['anneaux', { n: de([6, 8, 4, 10]), w: r(.5, .85), coups: de([3, 1, 5]), look: de(['trait', 'lance', 'astre', 'poing']), r: r(5, 8.5), ecart: de([2.6, 2, 3.4]) }, 6, 1.15, 'POUSSE', .26],
  bri: (E, { u, de, r }) => ['brisure', { R: r(28, 44), s: r(6, 9), seisme: u > .3 ? r(18, 32) : 0, vague: de([0, 0, 1]) }, 10, 1.3, 'JET', .30],
  com: (E, { de, r }) => ['comete', { look: de(['astre', 'lune', 'orbe', 'roche']), t: r(1.2, 2.2), R: r(11, 18), vit: de([6, 9, 4.5]), dur: r(2, 3), sens: de([1, -1]), r: r(6, 10) }, 7, 1.15, 'TOURNE', .24],
  orn: (E, { de, r, n }) => ['orbite', { look: de(['epee', 'orbe', 'croissant', 'epee']), n: n(8, 16), R: r(3.4, 5.4), dur: r(13, 20), t: de([1.2, .5, 1.5, 1.8]), vit: de([4, 6, 3]) }, 15, 1.1, 'TOURNE', .28],
  por: (E, { de, r, n }) => ['portails', { n: n(7, 13), dur: r(2.2, 3), R: r(12, 18), look: de(['lance', 0, 'epee', 'croissant']), salves: de([2, 1, 3]) }, 8.5, 1.15, 'OUVRE', .28],
  tou: (E, { de, r }) => ['toupie', { r: r(3.4, 6), dur: r(4, 6.5), n: de([1, 3, 1, 2]), lames: de([1, 0]) }, 8, 1.05, 'TOURNE', .26],
  tot: (E, { u, de, r }) => ['totem', de([{ cad: .32 - u * .12 }, { cad: .22, n: 3 }, { mine: 1, n: 7, r: r(5, 8), trou: .5 }]), 10, 1, 'ABAT', .26],
  ast: (E, { r }) => ['soleil', { dur: r(11, 17), R: r(18, 30), s: r(1.6, 2.8) }, 17, 1.1, 'HAUT', .36],
  mir: (E, { r }) => ['miroirs', { R: r(8, 13), dur: r(3, 4.2) }, 10, 1.1, 'OUVRE', .30],
  roy: (E, { k, r }) => ['royaume', { m: [6, 2, 4, 7, 1, 0, 3, 5][k % 8], R: r(28, 42), dur: r(6.5, 9) }, 22, 1.2, 'RAMASSE', .44, 1],
  ray: (E, { de, r }) => ['canon', { w: r(1.3, 2.6), charge: de([.8, 1.2, .5]), dur: de([1.6, 2.2, 1.1]), double: de([0, 0, 1]) }, 8, 1.2, 'POUSSE', .28, 1],
  col: (E, { de, r, n }) => ['colonne', { n: n(5, 14), R: r(12, 26), r: r(2.2, 3.6), trou: .6 }, 7, 1.1, 'LEVE', .26],
  cha: (E, { r, n }) => ['chaine', { n: n(9, 18), R: r(18, 30) }, 3.2, 1, 'POINTE', .20],
  lam: (E, { u, de, r }) => ['lame', { l: r(80, 220), n: de([1, 3, 2]), ang: .4, ep: r(.7, 1.6), incl: de([.1, .8, -.8]), vert: de([0, 0, 0, 1]) }, 7, 1.15, 'TRANCHE', .26],
  vol: (E, { r }) => ['volonte', { R: r(40, 62) }, 13, 1, 'OUVRE', .24],
  oei: (E, { k, r }) => ['oeil', { m: k % 3, e: ['plie', 'brule', 'fige', 'folie'][k % 4], R: r(24, 38), s: r(7, 11) }, 12, 1.1, 'POINTE', .32],
  pic: (E, { u, de, r, n }) => ['pics', { cercle: de([1, 0]), n: n(28, 46), R: r(16, 30), h: r(4.5, 8.5) }, 6, 1.1, 'ABAT', .26],
  orb: (E, { r }) => ['orbital', { r: r(6, 11), dur: r(3.4, 5) }, 11, 1.3, 'HAUT', .32],
  nua: (E, { r }) => ['nuage', { dur: r(22, 34), vit: r(2.2, 2.9) }, 14, .2, 'HAUT', .16],
  dra: (E, { de, r }) => ['dragon', { t: r(1.6, 2.8), dur: r(5, 7.5), n: de([1, 2, 1, 3]), creuse: de([1, 0]) }, 11, 1.2, 'SERPENT', .32],
  tro: (E, { de, r }) => ['trou_noir', { r: r(8, 12), n: de([1, 3]), R: 26, dur: r(3, 4) }, 10, 1.05, 'POINTE', .28],
  buf: (E, { k, r }) => ['buff', [{ vit: 2.2, cd: 1, dur: r(12, 20) }, { degats: r(2, 3.2), dur: r(14, 22) }, { mana: 1, cd: 1, dur: 16 }, { inv: 1, vit: 1.8, dur: r(7, 12) }, { degats: 2.6, vit: 2, cd: 1, dur: r(12, 20) }][k % 5], 24, 1, 'OUVRE', .28],
  cst: (E, { r, n }) => ['constellation', { n: n(14, 24), R: r(30, 50) }, 10, 1.1, 'HAUT', .32],
  sus: (E, { de, r, n }) => ['suspens', { n: n(36, 60), dur: r(1.8, 2.5), R: r(20, 32), look: de([0, 'lance', 'croissant', 'pic']) || undefined }, 11, 1.25, 'OUVRE', .28],
  enc: (E, { n }) => ['encre', { n: n(6, 12) }, 9, 1.2, 'HAUT', .30],
  mue: (E, { u, de, r }) => ['forme', { chev: EL[E].b.map((v, i) => v * .5 + EL[E].a[i] * .5), degats: r(2.4, 3.8), vit: r(1.7, 2.3), dur: r(20, 28), aura: de([1, 0, 3]), haut: de([1.2, 1.4, 1]), arcs: de([0, 1.2, .8]), pouls: de([[.9, 'ame'], [.8, 'image'], [.7, 'foudre'], [.6, 'lame']]), cratere: 1 }, 34, 1.2, 'OUVRE', .5, 1],
  tor: (E, { r }) => ['tornade', { r: r(8, 13), dur: r(6, 9) }, 10, 1.05, 'TOURNE', .30],
  mur: (E, { r }) => ['mur', { l: r(26, 60), h: r(9, 18), e: r(3, 5) }, 6, 1, 'LEVE', .24],
  pgt: (E, { r }) => ['poing', { n: 1, r: r(12, 18) }, 10, 1.3, 'ABAT', .34],
  epe: (E, { de, r, n }) => ['arsenal', { n: n(30, 70), look: de(['epee', 'lance']), r: 3, trou: .35 }, 7, 1.15, 'HAUT', .28],
  fou: (E, { r, n }) => ['foudre', { n: n(18, 36), R: r(18, 34), r: 4, trou: .35 }, 6, 1.1, 'HAUT', .28],
  sei: (E, { u, r, n }) => ['seisme', { R: r(28, 50), n: n(6, 9), w: r(2, 3), prof: r(7, 12), lave: E === 'magma' ? 1 : 0 }, 10, 1.1, 'ABAT', .30],
  mon: (E, { r }) => ['montagnes', { n: 4, r: r(8, 11), R: r(30, 46) }, 15, 1.3, 'LEVE', .38],
  rel: (E, { u, n }) => ['relever', { n: n(18, 32), f: 5 + u * 7 }, 18, 1, 'LEVE', .36],
  can: () => ['canon', { w: 1.8, charge: .4, dur: .8 }, 5, 1.1, 'POUSSE', .22, 1],
  sol: (E, { r }) => ['incantation', { r: r(16, 26), charge: 1.6, trou: .55 }, 18, 1.5, 'HAUT', .36, 1],
  rup: (E, { r }) => ['ruptures', { R: r(30, 50), n: 6 }, 14, 1.2, 'JET', .32],
};

// ---------- les gestes : trois cents prises de capture, rangées par ce qu'elles racontent, dans les deux sens ----------
const GENRE = { trait: 'JET', rayon: 'POUSSE', nova: 'OUVRE', pluie: 'HAUT', chaine: 'POINTE', foudre: 'HAUT', pics: 'ABAT', zone: 'RAMASSE', tornade: 'TOURNE', trou_noir: 'POINTE', mur: 'LEVE', meteore: 'HAUT', lame: 'TRANCHE', bouclier: 'RAMASSE', soin: 'RAMASSE', teleport: 'POINTE', invocation: 'LEVE', relever: 'LEVE', temps: 'OUVRE', avatar: 'OUVRE', orbite: 'TOURNE', totem: 'ABAT', seisme: 'ABAT', vague: 'POUSSE', foret: 'LEVE', relief: 'LEVE', domaine: 'OUVRE', execution: 'POINTE', buff: 'OUVRE', controle: 'POINTE', orbital: 'HAUT', dragon: 'SERPENT', climat: 'HAUT', montagnes: 'LEVE', ruptures: 'JET', combo: 'TRANCHE', arsenal: 'HAUT', colonne: 'LEVE', batir: 'LEVE', genese: 'OUVRE', fin: 'OUVRE' };
const VOISIN = { SERPENT: ['TOURNE', 'POINTE'], POINTE: ['JET'], JET: ['POINTE'], POUSSE: ['JET', 'OUVRE'], ABAT: ['TRANCHE', 'HAUT'], TRANCHE: ['ABAT'], TOURNE: ['TRANCHE', 'OUVRE'], RAMASSE: ['LEVE'], LEVE: ['RAMASSE', 'HAUT'], HAUT: ['LEVE'], OUVRE: ['HAUT'] };
const BAC = {}; const met = (n, v) => { if (n && v) (BAC[n] ||= []).push(v); };
VRAIS.leg?.forEach((v, i) => met(L2[i]?.[6][0], v)); VRAIS.sorts?.forEach((v, i) => { if (v?.[3] < 1.5) met(GENRE[POUVOIRS[i]?.f], v); });
const PRISES = {}, tourG = {}; for (const n in BAC) { const l = [...BAC[n]]; for (const v of VOISIN[n] || []) l.push(...(BAC[v] || []).filter((_, i) => i % 3 === 0)); PRISES[n] = l; }
export const prise = (n, el) => { const l = PRISES[n], k = tourG[n] = (tourG[n] ?? -1) + 1, i = k % l.length, t = k / l.length | 0, [c, j, d, T, plus, vise] = l[i], f = Math.max(.72, Math.min(1.35, el / d)) * (1 + .05 * ((t % 3) - 1)); return [c, j, +(d * f).toFixed(3), +(d * f + (T - d) * (.94 + .12 * h())).toFixed(3), plus, vise, (t + i) % 2]; };

// ---------- et les voilà ----------
export const teinte = (E, a) => { const v = (c, s) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((x, i) => Math.max(.03, (m + (x - m) * (1 + a[3] * .5)) * (1 + a[i] * s))); }; return { ...E, a: v(E.a, 1), b: v(E.b, .6) }; };
const tour = {}, vides = [], pris = new Set(POUVOIRS.filter(p => p.leg).map(p => Math.round(p.niv * 2))); for (let n = 200; n < 999; n++) if (!pris.has(n)) vides.push(n);
const lignes = L3.filter(l => l && l[0] !== '#'), extra = lignes.length - vides.length;
export function mouler(m, E, u) { const k = tour[m] = (tour[m] ?? -1) + 1; let q = 0; return M[m](E, { u, k, de: a => a[(k + (q++ && (k / a.length | 0))) % a.length], r: (a, b) => +((a + (b - a) * u) * (.93 + h() * .14)).toFixed(2), n: (a, b) => Math.round((a + (b - a) * u) * (.92 + h() * .16)) }); }
lignes.forEach((l, j) => {
  const [nom, els, moules, dit] = l.split('|'), [e1, e2] = els.split('/'), [m1, m2] = moules.split('+'), v = j - Math.floor(j * extra / lignes.length), n = vides[Math.min(v, vides.length - 1)], u = (n - 200) / 798, k = (n - 208) / 8;
  if (!EL[e1] || e2 && !EL[e2] || !M[m1] || m2 && !M[m2]) throw Error('sort illisible : ' + l);
  let [f, p, cd, force, genre, elan, tenir] = mouler(m1, e1, u);
  if (m2) { const b = mouler(m2, e2 || e1, u); p = { fixe: 1, de: [EL[e1].vers || e1, EL[e2 || e1].vers || e2 || e1], l: [[f, { ...p, d: .85 }, 0, e1], [b[0], { ...b[1], d: .7 }, m1 === 'fle' || m1 === 'sat' || m1 === 'mon' ? 1.6 : .7, e2 || e1]] }; f = 'fusion'; force = Math.max(force, b[3]) * 1.15; cd = Math.max(cd, b[2]) + 4; elan = Math.max(elan, .32); }
  const D = (3 + Math.max(0, k) * .09) * force * 2.2, E = teinte(EL[e1], [h() * .3 - .15, h() * .3 - .15, h() * .3 - .15, h() * .5 - .15]);
  POUVOIRS.push({ i: POUVOIRS.length, nom, el: e1, f, p, dit, niv: n / 2, rg: 7, cd, m: Math.round(26 + Math.max(0, k) * .55 + cd * .6), D, leg: 101 + j, ge: [genre, elan, +(h() * .5).toFixed(2), tenir], prise: prise(genre, elan), E, signe: [j % 11, (j * 7 + (j / 11 | 0)) % 11, 1 + j % 3, j % 5] });
});
Object.assign(FAMILLES, { convoi: 'Convoi', dominos: 'Dominos', etau: 'Étau', fouet: 'Fouet', grappin: 'Grappin', bulle: 'Bulle', rouleau: 'Rouleau', tourelle: 'Tourelle', plongeon: 'Plongeon', aileron: 'Aileron', encercler: 'Encerclement', grappe: 'Grappe', rideau: 'Rideau', marque: 'Compte à rebours', orgue: 'Orgue', manege: 'Manège', billard: 'Billard', ascenseur: 'Ascenseur', semis: 'Semis' });
Object.assign(ICONES, { convoi: 'M2 15V8h7v7zM11 15V8h5l4 4v3zM5 18a1.500 1.500 0 1 0 .1 0M15 18a1.500 1.500 0 1 0 .1 0M1 21h22', dominos: 'M3 5h3v15H3zM9 8l3-1 5 13-3 1zM14 14l2-3 7 5-2 3z', etau: 'M2 4h5v16H2zM17 4h5v16h-5zM7 9l3 3-3 3M17 9l-3 3 3 3', fouet: 'M3 21l5-7M8 14c3-5 11 1 11-5 0-4-7-4-6 0M13 9l-2 2', grappin: 'M3 21L14 10M14 10V5M14 10h5M14 5c3-3 8 2 5 5M14 5l-2 2M19 10l-2 2', bulle: 'M12 3a8 8 0 1 0 .1 0M8 9c0-2 1-3 3-3M12 12a2 2 0 1 0 .1 0M4 22h16', rouleau: 'M13 4a7 7 0 1 0 .1 0M13 11l4-4M13 11l-5 2M1 21h22M2 9h3M1 13h3', tourelle: 'M9 21l2-9h2l2 9zM12 6a3 3 0 1 0 .1 0M15 8h7M18 5l4 3-4 3', plongeon: 'M12 2v13M7 10l5 6 5-6M3 20c3-3 15-3 18 0M7 22h10', aileron: 'M5 17C6 9 11 5 17 4c-2 4-1 9 1 13M2 17c2-2 4 2 6 0s4 2 6 0 4 2 8 0M4 21h16', encercler: 'M12 9a3 3 0 1 0 .1 0M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M20 4l-3 3M4 20l3-3M20 20l-3-3', grappe: 'M12 3a4 4 0 1 0 .1 0M5 14a2.500 2.500 0 1 0 .1 0M12 16a2.500 2.500 0 1 0 .1 0M19 14a2.500 2.500 0 1 0 .1 0M9 10l-3 3M12 11v4M15 10l3 3', rideau: 'M2 3h20M5 3v10l-1 3M9 3v14l-1 3M13 3v10l-1 3M17 3v14l-1 3M21 3v10l-1 3', marque: 'M12 5a8 8 0 1 0 .1 0M12 9v4l3 2M9 2h6M19 5l2 2', orgue: 'M3 21V11h3v10zM8 21V6h3v15zM13 21V3h3v18zM18 21V9h3v12zM1 21h22', manege: 'M12 2L3 8h18zM12 2v20M5 8v7M19 8v7M5 15a1.500 1.500 0 1 0 .1 0M19 15a1.500 1.500 0 1 0 .1 0M6 22h12', billard: 'M2 20L8 4l6 15 5-11M19 4a2 2 0 1 0 .1 0M2 2h20M2 22h20', ascenseur: 'M6 22V10h12v12zM12 8V1M8 5l4-4 4 4M9 14h6M9 18h6', semis: 'M4 19a2 2 0 1 0 .1 0M12 19a2 2 0 1 0 .1 0M20 19a2 2 0 1 0 .1 0M3 14c2-8 8-11 9-3M12 11c2-7 7-6 8 3' });
Object.assign(FAMILLES, { fronde: 'Fronde', rebond: 'Rebond', moisson: 'Faux', fontaine: 'Gerbe', croix: 'Rayons tournants', cascade: 'Déflagrations', toile: 'Toile', fleur: 'Fleur', pendule: 'Balancier', jaillir: 'Jaillissement', anneaux: 'Anneaux', echiquier: 'Damier', toupie: 'Toupie', envol: 'Envol', marteau: 'Marteau', spirale: 'Spirale', tambour: 'Tambour', comete: 'Comète', poing: 'Poing', constellation: 'Constellation', encre: 'Encre', sceaux: 'Sceaux', tenaille: 'Tenaille' });
Object.assign(ICONES, { poing: 'M6 10V7a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v6c0 4-2 6-6 6s-7-2-7-6v-2a1.500 1.500 0 0 1 3 0M3 22h18', constellation: 'M4 18L9 8l6 5 5-9M4 17a1.500 1.500 0 1 0 .1 0M9 6.500a1.500 1.500 0 1 0 .1 0M15 11.500a1.500 1.500 0 1 0 .1 0M20 2.500a1.500 1.500 0 1 0 .1 0', encre: 'M20 3C12 4 6 10 5 19M5 19l-2 2M20 3c0 6-4 11-12 12M9 21h12', fronde: 'M12 10a2 2 0 1 0 .1 0M12 2a2 2 0 1 0 .1 0M4 14a2 2 0 1 0 .1 0M20 14a2 2 0 1 0 .1 0M7 6a8 8 0 0 0-3 5M17 6l5-4M9 20a8 8 0 0 0 6 0', rebond: 'M2 8c2-5 5-5 6 11M8 19c1-9 5-9 6 0M14 19c1-6 4-6 5-1M20 14a2 2 0 1 0 .1 0M2 21h20', moisson: 'M4 20A11 11 0 1 1 20 8 9 9 0 1 0 4 20zM12 12l9 9', fontaine: 'M12 21V9M12 9c0-7-8-7-8 2M12 9c0-7 8-7 8 2M12 9c0-5-4-5-4 5M12 9c0-5 4-5 4 5M7 21h10', croix: 'M12 9a3 3 0 1 0 .1 0M12 2v7M12 15v7M2 12h7M15 12h7M18 4a9 9 0 0 1 2 4M6 20a9 9 0 0 1-2-4', cascade: 'M4 17a2 2 0 1 0 .1 0M9 12a3 3 0 1 0 .1 0M17 4a5 5 0 1 0 .1 0M2 22h20', toile: 'M12 2v20M3 7l18 10M21 7L3 17M12 6l5 3v6l-5 3-5-3V9zM12 2l9 5v10l-9 5-9-5V7z', fleur: 'M12 10a2 2 0 1 0 .1 0M12 10c-3-3-3-8 0-8s3 5 0 8M14 12c3-3 8-3 8 0s-5 3-8 0M12 14c3 3 3 8 0 8s-3-5 0-8M10 12c-3 3-8 3-8 0s5-3 8 0', pendule: 'M12 2L6 15M4 2h16M1 14a7 7 0 0 0 11 5 9 9 0 0 1-11-5M20 12a12 12 0 0 1-3 6', jaillir: 'M5 20L7 9l2 11M10 20l3-17 3 17M16 20l2-8 2 8M2 21h20', anneaux: 'M5 8a2 4 0 1 0 .1 0M11 6a2.500 6 0 1 0 .1 0M18 3a3 9 0 1 0 .1 0M1 12h22', echiquier: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18M4 4l4 4M10 10l4 4M16 16l4 4', toupie: 'M4 7c0-3 16-3 16 0s-16 3-16 0M4 7l8 14 8-14M12 1v3M7 13h10', envol: 'M2 9c4-3 7-1 7 3 0-4 4-6 8-3M8 18c3-3 6-1 6 2 0-3 4-5 7-2', marteau: 'M4 4h11v7H4zM15 6h3v3h-3M9 11l0 11M4 22h12M20 16l2-2M20 20h2', spirale: 'M12 12c2-3 5 0 3 3s-8 2-8-3 7-9 12-4 3 14-5 14', tambour: 'M4 9c0-4 16-4 16 0s-16 4-16 0M4 9v8c0 4 16 4 16 0V9M2 2l6 5M22 2l-6 5', comete: 'M16 4a4 4 0 1 0 .1 0M13 10L3 21M12 7L2 14M17 12l-7 10', sceaux: 'M6 3a3 3 0 1 0 .1 0M18 5a3 3 0 1 0 .1 0M11 15a3 3 0 1 0 .1 0M8 8l3 7M15 10l-3 5M9 6l6 1', tenaille: 'M1 6l8 6-8 6M23 6l-8 6 8 6M12 9a3 3 0 1 0 .1 0' });
