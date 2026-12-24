/* BAGARRE GÉNÉRALE — profil du joueur, progression et récompenses. Tout reste sur l'appareil ; aucune récompense ne rend plus fort. */
import { DECKS, LISTE, PATRONS, HABIT } from './cartes.js';
const CLE = HABIT ? 'bagarre-horreur' : 'bagarre', PATRON1 = Object.keys(PATRONS)[0];   // chaque monde a sa sauvegarde
export const EMOTES = HABIT ? HABIT.EMOTES : [['Oh là là !', 'pleurs'], ['Bien joué !', 'applau'], ['Sacrebleu !', 'colere'], ['Mouahaha !', 'rire'], ['À table !', 'gong'], ['Chaud devant !', 'feu'], ['Merci du cadeau !', 'bonus'], ['Oups…', 'glisse'], ['Même pas mal !', 'boing'], ['Patate !', 'baffe'], ['Attention la marche !', 'klaxon'], ['Encore toi ?', 'taureau'], ['Trop de fromage.', 'splat'], ['Cot cot ?', 'poule'], ['La note, SVP !', 'piece']];
export const COSM = [
  ...EMOTES.slice(5).map((e, i) => ({ id: 'e' + (i + 5), t: 'emote', n: i + 5, nom: e[0], prix: 120 })),
  { id: 'p_confettis', t: 'pose', nom: 'Confettis', prix: 150 }, { id: 'p_coeurs', t: 'pose', nom: 'Cœurs', prix: 150 }, { id: 'p_etoiles', t: 'pose', nom: 'Étoiles', prix: 180 }, { id: 'p_notes', t: 'pose', nom: 'Notes de musique', prix: 180 }, { id: 'p_plumes', t: 'pose', nom: 'Plumes', prix: 200 }, { id: 'p_bulles', t: 'pose', nom: 'Bulles', prix: 200 }, { id: 'p_flammes', t: 'pose', nom: 'Flammes', prix: 260 }, { id: 'p_eclairs', t: 'pose', nom: 'Éclairs', prix: 300 },
  ...[['Goûteur officiel', 100], ['As du camembert', 120], ['Général en pantoufles', 150], ['Cauchemar des colonnes', 180], ['Ministre de la Bagarre', 220], ['Dompteur de teckels', 160], ['Baron du goûter', 160], ['Terreur des moulins', 180], ['Sa Majesté la Baguette', 260], ['Légende du comptoir', 320]].map(([nom, prix], i) => ({ id: 't' + i, t: 'titre', nom, prix })),
];
export const COSMI = Object.fromEntries(COSM.map((c) => [c.id, c]));
export const LIGUES = [['Petit nouveau', 0], ['Habitué du quartier', 100], ['Terreur du marché', 250], ['Champion du canton', 450], ['Vedette régionale', 700], ['Gloire nationale', 1000], ['Monument historique', 1400], ['Patrimoine mondial', 1900]].map(([nom, m]) => ({ nom, m }));
export const ligue = (t) => { let i = 0; while (i + 1 < LIGUES.length && t >= LIGUES[i + 1].m) i++; return i; };

/* ---------- le Tour de France des Bistrots */
const E = (arene, ville, niv, l) => ({ arene, ville, m: l.map(([nom, titre, pat, dk, mode = 'classique', bonus = 0], i) => ({ nom, titre, pat, deck: DECKS[dk].c, mode, niv: Math.min(3, niv + (i === 2 ? 1 : 0)), bonus })) });
export const ETAPES = HABIT ? [] : [
  E('marche', 'Le Marché', 1, [['Ginou', 'Vend des radis', 'germaine', 0], ['Fernand', 'Pèse avec le pouce', 'raymond', 7], ['Madame Poireau', 'Reine des primeurs', 'lulu', 0]]),
  E('cuisine', 'La Cuisine', 1, [['Tonton Miche', 'Mie et croûte', 'germaine', 4], ['Lison', 'Lèche les plats', 'maestro', 8, 'folle'], ['Mamie Rouleau', 'Ne ratez pas le dessert', 'germaine', 4]]),
  E('plage', 'Le Camping', 1, [['Kévin-Marie', 'Emplacement 42', 'lulu', 6], ['Le Grand Bleu', 'Coup de soleil', 'maestro', 5, 'express'], ['Patricia des Flots', 'Gérante à vie', 'raymond', 8]]),
  E('toits', 'Paris', 2, [['Le Ramoneur', 'Noir de suie', 'maestro', 3], ['Chat Botté', 'Neuf vies', 'lulu', 2], ['La Concierge en chef', 'Sait tout sur tous', 'raymond', 3]]),
  E('ski', 'La Glissade', 2, [['Moniteur Jean-Schuss', 'Plante le bâton', 'raymond', 9], ['Tata Fondue', 'Perd son morceau', 'germaine', 4, 'hasard'], ['Grand Givré', 'Froid devant', 'maestro', 9]]),
  E('foire', 'La Foire', 2, [['Bébert Manège', 'Tourne en rond', 'lulu', 6], ['Madame Irma-Louche', 'Avait prévu ta venue', 'maestro', 3, 'folle'], ['Monsieur Loyal', 'Pas toujours', 'raymond', 5]]),
  E('metro', 'Châtelet', 2, [['Ligne 13', 'En retard', 'raymond', 1, 'subite'], ['Le Contrôleur', 'Titre de transport ?', 'maestro', 0], ['Roi des Correspondances', 'Vit sous terre', 'lulu', 1]]),
  E('versailles', 'Versailles', 2, [['Jardinier du Roi', 'Taille au ciseau', 'germaine', 7], ['Marquise de Pompon', 'Très poudrée', 'maestro', 8, 'express'], ['Louis Quatorze-Juillet', 'Le Roi des Fusées', 'lulu', 5, 'classique', 1]]),
  E('volcan', 'L’Auvergne', 3, [['Bougnat', 'Charbon ardent', 'raymond', 1], ['Miss Merguez', 'Bien cuite', 'lulu', 7, 'folle'], ['Vulcain-Marie', 'Tempérament de feu', 'germaine', 4, 'classique', 1]]),
  E('lune', 'La Lune', 3, [['Souris Une', 'Un petit pas', 'maestro', 2], ['Professeur Gruyère', 'Plein de trous', 'germaine', 9, 'subite'], ['Général Bagarre', 'Le patron final', 'raymond', 5, 'folle', 2]]),
];

/* ---------- l'aventure du monde horreur : treize nuits, trois clous par cercueil */
export const NUITS = HABIT ? HABIT.NUITS : [], clous = (i) => +P.etoiles['n' + i] || 0, nuitOuverte = (i) => i === 0 || clous(i - 1) > 0;
if (HABIT) { const c = { id: 't_veille', t: 'titre', nom: 'A veillé treize nuits', prix: 1e9 }; COSM.push(c); COSMI[c.id] = c; }

/* ---------- quêtes du jour */
const QUETES = [['victoires', 2, 'Gagne 2 parties'], ['parties', 3, 'Joue 3 parties'], ['tours', 3, 'Fais tomber 3 tours'], ['troupe', 25, 'Pose 25 troupes'], ['sort', 8, 'Lance 8 sorts'], ['bat', 6, 'Construis 6 bâtiments'], ['pouvoir', 4, 'Appelle ton patron 4 fois'], ['etoiles', 2, 'Gagne 2 étoiles sur le Tour'], ['jus', 150, 'Dépense 150 grenadines'], ['potes', 1, 'Joue une partie avec un pote'], ['modes', 2, 'Joue 2 parties dans un mode spécial']];
const jour = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };

const NEUF = () => ({ nom: '', deck: DECKS[0].c.slice(), decks: [null, null, null], slot: 0, patron: PATRON1, mus: true, bruit: true, secousse: true, sursaut: true, parties: 0, victoires: 0, vu: 0, tuto: 0, troph: 0, record: 0, pieces: 100, paniers: 1, etoiles: {}, cos: [], pose: '', titre: '', emo: [0, 1, 2, 3, 4], quetes: { j: 0, l: [], tout: 0 }, serie: 0, serieMax: 0, tours: 0, cartes: {} });
export const P = NEUF();
export const deckOk = (d) => Array.isArray(d) && d.length === 8 && new Set(d).size === 8 && d.every((k) => LISTE.includes(k));
export const sauve = () => { P.decks[P.slot] = P.deck.slice(); try { localStorage.setItem(CLE, JSON.stringify(P)); } catch (e) {} };
{ // lecture prudente : un vieux profil ou un profil abîmé ne doit jamais bloquer le jeu
  let q = {}; try { q = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) {} const N = NEUF(); for (const k of Object.keys(N)) if (q[k] !== undefined && q[k] !== null && typeof q[k] === typeof N[k] && Array.isArray(q[k]) === Array.isArray(N[k])) P[k] = q[k];
  const net = (d) => [...new Set(d)].filter((k) => LISTE.includes(k)).slice(0, 8); P.deck = net(P.deck); P.decks = [0, 1, 2].map((i) => (Array.isArray(P.decks[i]) ? net(P.decks[i]) : null)); if (![0, 1, 2].includes(P.slot)) P.slot = 0; if (!PATRONS[P.patron]) P.patron = PATRON1; for (const k of ['troph', 'pieces', 'paniers', 'parties', 'victoires', 'serie', 'tours']) P[k] = Math.max(0, Math.floor(+P[k] || 0)); P.cos = P.cos.filter((c) => COSMI[c]); P.emo = [...new Set(P.emo)].filter((n) => EMOTES[n] && (n < 5 || P.cos.includes('e' + n))).slice(0, 5); if (!P.emo.length) P.emo = [0, 1, 2, 3, 4]; if (P.pose && !P.cos.includes(P.pose)) P.pose = ''; if (P.titre && !P.cos.includes(P.titre)) P.titre = ''; if (!Array.isArray(P.quetes.l)) P.quetes = { j: 0, l: [], tout: 0 };
}
export function quetes() { // trois quêtes par jour, tirées de la date
  const j = jour(); if (P.quetes.j !== j || P.quetes.l.length !== 3) { let g = j * 7919 % 99991; const t = QUETES.map((_, i) => i), l = []; while (l.length < 3) { g = (g * 1103 + 12345) % 99991; l.push(t.splice(g % t.length, 1)[0]); } P.quetes = { j, l: l.map((i) => ({ i, n: 0, pris: 0 })), tout: 0 }; sauve(); }
  return P.quetes.l.map((q) => { const [k, but, txt] = QUETES[q.i] || QUETES[0]; return { q, k, but, txt, fini: q.n >= but }; });
}
export const aPrendre = () => quetes().filter((x) => x.fini && !x.q.pris).length + (P.quetes.tout === 0 && P.quetes.l.every((q) => q.pris) ? 1 : 0);
export function prendre(x) { if (x.q.pris || !x.fini) return 0; x.q.pris = 1; P.pieces += 60; sauve(); return 60; }
export function prendreTout() { if (P.quetes.tout || !P.quetes.l.every((q) => q.pris)) return false; P.quetes.tout = 1; P.paniers++; sauve(); return true; }

/* fin de partie : b = { type:'rapide'|'tour'|'libre'|'potes', gagne, nul, niv, etape, match, perdues, bistrot, mode, troupe, sort, bat, pouvoir, tours, jus, cartes:Set } -> ce qu'on affiche */
export function bilan(b) {
  const r = { troph: 0, pieces: 0, panier: 0, etoiles: 0, neuves: 0, monte: null }; P.parties++; if (b.gagne) { P.victoires++; P.serie++; P.serieMax = Math.max(P.serieMax, P.serie); } else if (!b.nul) P.serie = 0; P.tours += b.tours;
  for (const k of b.cartes) { const c = (P.cartes[k] ||= [0, 0]); c[0]++; if (b.gagne) c[1]++; }
  if (b.type === 'rapide' || b.type === 'potes') { const l0 = ligue(P.troph), av = P.troph; if (b.gagne) P.troph += b.type === 'potes' ? 25 : 22 + 4 * b.niv; else if (!b.nul) P.troph = Math.max(LIGUES[l0].m, P.troph - 14); r.troph = P.troph - av; const l1 = ligue(P.troph); if (P.troph > P.record) { if (ligue(P.record) < l1) { r.monte = LIGUES[l1].nom; P.paniers++; r.panier++; } P.record = P.troph; } }
  if (b.type === 'tour') { const e = b.gagne ? 1 + (b.perdues === 0 ? 1 : 0) + (b.bistrot ? 1 : 0) : 0, k = `${b.etape}-${b.match}`, av = P.etoiles[k] || 0; r.etoiles = e; r.neuves = Math.max(0, e - av); if (e > av) P.etoiles[k] = e; r.pieces += r.neuves * 25; if (b.match === 2 && b.gagne && !av) { P.paniers++; r.panier++; } }
  if (b.type === 'nuit') { const e = b.gagne ? 1 + (b.perdues === 0 ? 1 : 0) + (b.bistrot ? 1 : 0) : 0; r.etoiles = e; if (e > clous(b.nuit)) P.etoiles['n' + b.nuit] = e; if (b.gagne && b.nuit === NUITS.length - 1 && !P.cos.includes('t_veille')) { P.cos.push('t_veille'); P.titre = 't_veille'; } }
  r.pieces += b.gagne ? 20 : b.nul ? 12 : 8; P.pieces += r.pieces; if (b.gagne && P.victoires % 4 === 0) { P.paniers++; r.panier++; }
  const g = { victoires: b.gagne ? 1 : 0, parties: 1, tours: b.tours, troupe: b.troupe, sort: b.sort, bat: b.bat, pouvoir: b.pouvoir, etoiles: r.neuves, jus: b.jus, potes: b.type === 'potes' ? 1 : 0, modes: b.mode !== 'classique' ? 1 : 0 }; for (const x of quetes()) x.q.n = Math.min(x.but, x.q.n + (g[x.k] || 0)); sauve(); return r;
}
export const ouverte = (i) => i === 0 || [0, 1, 2].every((m) => P.etoiles[`${i - 1}-${m}`]);
export const nbEtoiles = () => Object.values(P.etoiles).reduce((a, b) => a + (+b || 0), 0);
export function ouvrePanier() { // des pièces, et une surprise pas encore possédée une fois sur deux
  if (P.paniers < 1) return null; P.paniers--; const l = [{ t: 'pieces', n: 40 + (Math.random() * 9 | 0) * 10 }]; const reste = COSM.filter((c) => !P.cos.includes(c.id)); if (reste.length && Math.random() < .55) { const c = reste[Math.random() * reste.length | 0]; P.cos.push(c.id); l.push({ t: 'cos', c }); } else l.push({ t: 'pieces', n: 30 }); for (const x of l) if (x.t === 'pieces') P.pieces += x.n; sauve(); return l;
}
export function achete(c) { if (P.cos.includes(c.id) || P.pieces < c.prix) return false; P.pieces -= c.prix; P.cos.push(c.id); sauve(); return true; }
