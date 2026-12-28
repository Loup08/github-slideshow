// Les grimoires du duel : cinquante livres, une seule magie par livre. Les livres et leurs pages : grimoires1.js et grimoires2.js ; ici on les relie : couleurs, pages, dons, tirage au sort.
import { POUVOIRS, FAMILLES, ICONES } from './pouvoirs.js';
import { M, NATIFS, ne, mouler, prise, teinte, h } from './pouvoirs4.js';
import { EL } from './sorts.js';
import { EVEILS, ACCORDS } from './eveil.js';
import { parer } from './parures.js';
import { LIVRES1 } from './grimoires1.js';
import { LIVRES2 } from './grimoires2.js';
import { BLASONS } from './blasons.js';
import { PETALE, GOUTTE, ECLAT, ORBE, FUMEE, ETINCELLE } from './effets.js';
import { tirage } from './contre.js';
import { natif } from './mages.js';

// ---------- les magies qui n'existaient pas ; corps : la couleur propre des objets qu'on lance ----------
ne('papier', 'vent', 'Papier', [1.5, 1.25, .85], [2.4, 2.2, 1.8], '#f1e2c0', { p: PETALE, fum: [.80, .76, .66], o: {}, corps: [1.75, 1.62, 1.32], mo: 0 });
ne('sel', 'glace', 'Sel', [1.5, 1.55, 1.7], [2.8, 2.8, 2.9], '#eef3fb', { fum: [.86, .87, .90], o: { lent: 1.2 }, dur: [.86, .88, .92], corps: [1.6, 1.65, 1.75] });
ne('epice', 'feu', 'Cuisine', [2.8, .62, .16], [3, 2, .7], '#ff7448', { fum: [.42, .22, .14], corps: [.78, .05, .02] });
ne('spore', 'nature', 'Champignons', [1.7, .75, 1.35], [2.6, 1.8, 2.3], '#dc9fd0', { fum: [.42, .32, .42], corps: [.72, .12, .10] });
ne('fil', 'sang', 'Fil', [2.3, .55, .95], [3, 1.7, 2], '#ff86a6', { p: ETINCELLE, fum: [.46, .22, .28], o: {}, dur: [.60, .16, .28] });
ne('os', 'terre', 'Os', [1.6, 1.35, .95], [2.4, 2.2, 1.7], '#eadfc4', { fum: [.58, .53, .44], dur: [.74, .68, .54], corps: [1.55, 1.42, 1.12] });
ne('venin', 'nature', 'Venin', [1.0, 2.5, .08], [2.3, 3, .6], '#b9f53c', { p: GOUTTE, fum: [.18, .30, .05], dur: [.20, .34, .05] });
ne('aimant', 'foudre', 'Magnétisme', [2.6, .36, .34], [.55, 1.2, 3], '#ff7078', { fum: [.09, .09, .11], dur: [.20, .20, .23], mo: 1 });
ne('son', 'vent', 'Musique', [1.9, 2.1, .30], [2.9, 3, 1.4], '#e4ee6a', { p: ETINCELLE, fum: [.42, .42, .24], corps: [.05, .05, .06], mo: 0 });
ne('miroir', 'glace', 'Miroir', [1.1, 1.35, 1.65], [2.7, 2.9, 3.1], '#d8e8f6', { p: ECLAT, fum: [.70, .76, .82], o: {}, dur: [.78, .84, .92], mo: 1 });
ne('fauve', 'terre', 'Bêtes', [2.3, 1.05, .28], [2.9, 1.9, .8], '#eda860', { fum: [.36, .25, .15], dur: [.42, .24, .10] });
ne('ecaille', 'feu', 'Dragons', [.18, 1.9, 1.5], [2.2, 3, 2.3], '#4fe4cc', { fum: [.05, .11, .11], o: { feu: 1 }, dur: [.05, .26, .24] });
ne('gravite', 'neant', 'Gravité', [.45, .32, 1.8], [2.9, 1.5, .5], '#9183f5', { fum: [.05, .04, .09], dur: [.10, .08, .22] });
ne('hasard', 'lumiere', 'Hasard', [2.5, .36, 1.1], [.6, 2.6, 2.2], '#ff66ac', { p: ETINCELLE, fum: [.36, .14, .28], corps: [1.75, 1.70, 1.62], mo: 0 });
ne('anti', 'ombre', 'Anti-magie', [1.5, 1.5, 1.6], [.02, .02, .03], '#cdd2dc', { fum: [.015, .015, .02], dur: [.03, .03, .035] });
ne('blanc', 'lumiere', 'Copie', [2.1, 2.1, 2.2], [3, 3, 3], '#ffffff', { p: PETALE, fum: [.82, .82, .84], corps: [1.85, 1.85, 1.88], mo: 0 });
EL.cerise.corps = [1.7, .55, .85]; EL.nature.corps = [.34, .62, .10]; EL.encre.corps = [.06, .07, .16];
// les objets que chaque magie lance : le premier le plus souvent
Object.assign(NATIFS, { papier: ['page', 'grue'], sel: ['pic'], epice: ['piment'], spore: ['champignon'], fil: ['aiguille'], os: ['os', 'crane'], venin: ['orbe', 'lance'], aimant: ['engrenage', 'epee', 'lance'], son: ['note'], miroir: ['pic', 'lance'], fauve: ['croissant', 'crane'], ecaille: ['orbe', 'croissant'], gravite: ['roche', 'astre'], hasard: ['de', 'carte'], anti: ['epee'], blanc: ['page', 'plume'], feu: ['orbe'], eau: ['orbe'], vent: ['croissant'], terre: ['roche'], glace: ['pic'], foudre: ['trait'], nature: ['feuille', 'ronce'], sable: ['roche', 'orbe'], rouille: ['engrenage', 'epee'], vapeur: ['orbe'], verre: ['pic', 'lance'], miel: ['orbe'], lumiere: ['trait', 'epee'], ombre: ['crane', 'croissant'], sang: ['lance', 'orbe'], argent: ['epee', 'lance'], or: ['piece', 'epee'], magma: ['roche'], encre: ['plume', 'orbe'], cerise: ['feuille'], corail: ['pic', 'orbe'], tempete: ['trait', 'croissant'], plasma: ['orbe', 'trait'], cristalrose: ['pic'], abysse: ['orbe', 'lance'], aurore: ['croissant', 'trait'], songe: ['lune', 'plume'], etoile: ['astre', 'trait'], flammenoire: ['crane', 'orbe'], noirrouge: ['lance', 'epee'], eclipse: ['lune', 'croissant'], espace: ['lance', 'orbe'], neant: ['orbe', 'astre'], temps: ['engrenage', 'aiguille'] });
// ce qui tombe du ciel d'une seule pièce doit être un vrai objet
const CHUTE = { terre: 'roc', magma: 'roc', gravite: 'roc', sable: 'roc', glace: 'lance', papier: 'page', os: 'os', son: 'note', hasard: 'de', or: 'piece', temps: 'engrenage', spore: 'champignon', epice: 'piment', nature: 'ronce', blanc: 'page', songe: 'plume', cerise: 'feuille', fil: 'aiguille', encre: 'plume', aimant: 'epee', sel: 'roc', miel: 'roc' };
// les moules des pages spéciales (formes : contre.js)
Object.assign(M, {
  cot: (E, { k }) => k % 2 ? ['contre', { R: 38, tout: 1, d: 1 }, 15, 1.1, 'OUVRE', .28] : ['contre', { R: 26 }, 4.5, 1.15, 'TRANCHE', .18],
  rnv: () => ['renvoi', { dur: 4 }, 15, .6, 'POUSSE', .2], sil: () => ['silence', { dur: 3 }, 18, .8, 'POINTE', .30], sec: () => ['tarir', {}, 14, .8, 'RAMASSE', .30],
  rem: () => ['rembobine', {}, 18, .1, 'OUVRE', .18], rlc: () => ['relance', {}, 26, .1, 'OUVRE', .30], cop: () => ['copie', {}, 5, 1.1, 'OUVRE', .24], has: () => ['auhasard', {}, 4.5, 1.1, 'JET', .24],
  gra: (E, { k }) => ['pesanteur', { R: k % 2 ? 24 : 15, dur: k % 2 ? 6 : 4.5 }, k % 2 ? 15 : 9, 1.1, 'ABAT', .30],
});
Object.assign(FAMILLES, { contre: 'Coupe-sort', renvoi: 'Renvoi', silence: 'Sceau', tarir: 'Mana', rembobine: 'Retour', relance: 'Relance', copie: 'Copie', auhasard: 'Hasard', pesanteur: 'Pesanteur' });
Object.assign(ICONES, { contre: 'M4 20L20 4M20 4v5M20 4h-5M4 12a8 8 0 0 1 4-7M20 12a8 8 0 0 1-4 7', renvoi: 'M20 5v14M3 8h12l-4-4M15 16H7l4 4', silence: 'M6 11V8a6 6 0 0 1 12 0v3M4 11h16v10H4zM12 15v3', tarir: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11M4 4l16 16', rembobine: 'M4 12a8 8 0 1 0 3-6M7 2v4h4M12 8v5l-3 2', relance: 'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2M19 3l2 3-3 1', copie: 'M8 8h12v13H8zM4 16V3h12', auhasard: 'M4 4h16v16H4zM8 8v.1M16 8v.1M12 12v.1M8 16v.1M16 16v.1', pesanteur: 'M12 2v13M8 11l4 4 4-4M3 20h18M6 17h12' });

// ---------- relier ----------
export const RARETES = [{ nom: 'Commun', part: .38, css: '#c9b99a' }, { nom: 'Rare', part: .30, css: '#8fc1ff' }, { nom: 'Épique', part: .20, css: '#c99bff' }, { nom: 'Légendaire', part: .09, css: '#ffc34d' }, { nom: 'Mythique', part: .03, css: '#ff5a5a' }];
const parNom = new Map(POUVOIRS.map(p => [p.nom, p.i])), lire = t => Object.fromEntries(t.split(',').map(x => x.split(':')).map(([k, v]) => [k, +v]));
export const GRIMOIRES = []; let G = null;
const page = (l, rang) => { const [nom, moule, dit, plus] = l.split('|'), e = G.el, u = .25 + .7 * Math.min(1, rang / 11); if (!M[moule]) throw Error('page illisible : ' + l); const [f, p, cd, force, genre, elan, tenir] = mouler(moule, e, u);
  if (p.look && f !== 'rafale') p.look = f === 'jugement' ? CHUTE[e] || 'epee' : NATIFS[e][0]; if (plus) for (const x of plus.split(';')) { const [k, v] = x.split('='); p[k] = isNaN(+v) ? v : +v; }
  const k = u * 98, i = POUVOIRS.length; POUVOIRS.push({ i, nom, el: e, f, p, dit, niv: 500, rg: 7, cd, m: Math.round(26 + k * .55 + cd * .6), D: (3 + k * .09) * force * 2.2, leg: 2000 + i, gri: G.id, ge: [genre, elan, +(h() * .5).toFixed(2), tenir], prise: prise(genre, elan), E: teinte(EL[e], [h() * .24 - .12, h() * .24 - .12, h() * .24 - .12, h() * .4 - .1]), signe: [i % 11, (i * 7 + (i / 11 | 0)) % 11, 1 + i % 3, i % 5] }); return i; };
for (const l of (LIVRES1 + LIVRES2).split('\n')) { if (!l) continue;
  if (l[0] === '#') { const [id, nom, nature, el, rar, arme, ulti, base, ailes, tete, mue, don, donDit, dit] = l.slice(2).split('|'), E = EL[el], b = EVEILS.find(q => q.id === base); if (!E || !b) throw Error('livre illisible : ' + l); const m = Math.max(...E.a, 1);
    G = { id, n: GRIMOIRES.length, nom, nature, el, rarete: +rar, arme, ulti, don: lire(don), donDit, dit, css: E.css, blason: BLASONS[id], a: E.a, b: E.b, pages: [], tr: { ...b, id, base, el, nom: mue, genre: nature, ailes, tete, a: E.a, b: ailes === 'lumiere' ? E.b : E.a.map(v => v / m * (el === 'anti' ? .03 : .22)), chev: E.a.map(v => .06 + v / m * .55), niv: 0, cri: dit } }; ACCORDS[el] ||= parer(G.tr, el, E); GRIMOIRES.push(G); }
  else if (l[0] === '+') for (const n of l.slice(2).split(', ')) { const i = parNom.get(n); if (i === undefined) throw Error('sort inconnu : ' + n); G.pages.push(i); }
  else G.pages.push(page(l, G.pages.length)); }
// les magies qui n'ont pas de livre ont aussi leur forme d'éveil
for (const [el, base, mue, cri] of [['arcane', 'astral', 'Grand cercle', 'Les signes se tracent tout seuls.'], ['pourpre', 'demon', 'Mains de trop', 'Il y a deux mains de plus que tout à l’heure.'], ['azur', 'astral', 'Source vive', 'La mana déborde et tu la laisses faire.'], ['jade', 'sylve', 'Vieux jade', 'Ce qui est vert ne plie plus.'], ['braise2', 'dragon', 'Dernière braise', 'Elle n’était pas éteinte. Elle attendait.'], ['nacre', 'ange', 'Coquillage', 'On entend la mer, et ce n’est pas toi.'], ['seve', 'sylve', 'Printemps forcé', 'Tout pousse, y compris ce qu’on ne voulait pas.']]) if (EL[el] && !ACCORDS[el]) { const E = EL[el], m = Math.max(...E.a, 1), b = EVEILS.find(q => q.id === base); ACCORDS[el] = parer({ ...b, id: 'accord-' + el, base, el, nom: mue, genre: E.nom, a: E.a, b: E.a.map(v => v / m * .22), chev: E.a.map(v => .06 + v / m * .55), niv: 0, cri }, el, E); }
// l'ordre dans le livre : la première page donne les huit sorts de tous les jours, la seconde le reste ; dans chacune, du plus vif au plus lourd
const ROLE = { trait: 0, rayon: 1, chaine: 1, contre: 0, percee: 1, lame: 1, iai: 1 }; for (const g of GRIMOIRES) { const neufs = g.pages.filter(i => POUVOIRS[i].gri), vieux = g.pages.filter(i => !POUVOIRS[i].gri), d = i => (ROLE[POUVOIRS[i].f] ?? 2) * 4 + POUVOIRS[i].cd, p1 = [], reste = [...neufs]; const vus = new Set, tot = i => POUVOIRS[i].f === 'armure' ? -1 : d(i); /* l'armure du livre est toujours sur la première page */ for (const i of [...neufs].sort((a, b) => tot(a) - tot(b))) if (p1.length < 8 && !vus.has(POUVOIRS[i].f)) { vus.add(POUVOIRS[i].f); p1.push(i); reste.splice(reste.indexOf(i), 1); } g.pages = [...p1.sort((a, b) => POUVOIRS[a].cd - POUVOIRS[b].cd), ...[...reste, ...vieux].slice(0, 8).sort((a, b) => POUVOIRS[a].cd - POUVOIRS[b].cd)]; }
export const trouver = id => GRIMOIRES.find(g => g.id === id) || null;
const JAMAIS = new Set(['copie', 'auhasard', 'rembobine', 'relance', 'temps', 'soulever', 'genese', 'fin', 'climat', 'relief', 'batir']); tirage.l = GRIMOIRES.flatMap(g => g.pages).filter(i => !JAMAIS.has(POUVOIRS[i].f));
// tirer un livre : d'abord sa rareté, puis lui ; jamais celui de l'autre
export function tirer(h = natif, sauf = null) { let x = h(), r = 0; while (r < 4 && (x -= RARETES[r].part) > 0) r++; const L = GRIMOIRES.filter(g => g.rarete === r && g.id !== sauf); return L[Math.min(L.length - 1, h() * L.length | 0)]; }
// en solo : un livre qu'on n'a pas encore. La rareté se tire parmi celles où il reste quelque chose.
export function tirerNeuf(pris = {}, h = natif) { const R = RARETES.map((r, n) => [GRIMOIRES.filter(g => g.rarete === n && !pris[g.id]), r.part]).filter(q => q[0].length); if (!R.length) return null; let x = h() * R.reduce((s, q) => s + q[1], 0); const L = (R.find(q => (x -= q[1]) <= 0) || R[0])[0]; return L[Math.min(L.length - 1, h() * L.length | 0)]; }
void ORBE; void FUMEE;
