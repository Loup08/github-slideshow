// Le salon : choisir un duel contre l'ordinateur ou avec un ami, et tout ce que l'écran montre pendant la partie.
import * as Du from './duel.js';
import { Reseau, possible } from './reseau.js';
import { X, MAGES } from './mages.js';
const { R, lien } = Du;
export function brancherSalon(c) {
  const { $, corps, J, G, cases, fixe, garde, POUVOIRS } = c, o = { qui: 'machine', genre: 'duel', force: '1', but: '2', niv: 'tous', ...garde.lire('salon', {}) }; let avant = null, net = null, dep = 'titre';
  const dit = t => { $('d-etat').textContent = t; };
  function peindre() { for (const b of $('d-perso').children) b.setAttribute('aria-pressed', b.dataset.v === c.reglages.perso); for (const k of ['qui', 'genre', 'force', 'but', 'niv']) for (const b of $('d-' + k).children) b.setAttribute('aria-pressed', b.dataset.v === o[k]); for (const e of $('salon').querySelectorAll('[data-pour]')) { const p = e.dataset.pour; e.hidden = p === 'combat' ? o.qui === 'ami' && o.genre === 'balade' : p !== o.qui; } $('salon').classList.toggle('attend', !!net); }
  for (const k of ['qui', 'genre', 'force', 'but', 'niv']) $('d-' + k).onclick = e => { const v = e.target.dataset.v; if (!v) return; if (net) return dit('La partie est déjà créée. Retour pour l’annuler.'); o[k] = v; garde.ecrire('salon', o); dit(''); peindre(); };
  $('d-perso').onclick = e => { const v = e.target.dataset.v; if (!v) return; if (net) return dit('La partie est déjà créée. Retour pour l’annuler.'); $('r-perso').querySelector(`[data-v=${v}]`).click(); peindre(); };
  function ouvrir() { dep = c.mode(); $('titre').hidden = true; $('salon').hidden = false; dit(''); peindre(); if (o.qui === 'ami' && !possible()) dit(HORS); }
  const HORS = 'Pour jouer à deux, ouvre le jeu depuis Claude, connecté à ton compte.';
  function fermer() { net?.finir(); net = null; $('d-code').textContent = ''; $('salon').hidden = true; if (dep === 'titre') $('titre').hidden = false; }
  $('deux').onclick = ouvrir; $('d-fermer').onclick = fermer;
  const partir = p => { $('salon').hidden = true; c.jeu(); avant = { cases: [...cases], fixe: [...fixe] }; Du.entrer({ haut: o.niv === 'tous', but: +o.but, ...p }); };
  $('d-go').onclick = () => partir({ force: +o.force, nom: ['Rival tranquille', 'Rival sérieux', 'Rival redoutable', 'Cauchemar'][o.force] });
  async function relier(code) { if (net) return; c.son.demarrer(); dit('Connexion…'); const n = net = new Reseau({ code, reglages: { but: +o.but, haut: o.niv === 'tous', paix: o.genre === 'balade' }, niv: J.niv, cheveux: J.cheveux, perso: J.perso });
    n.surEtat = t => { if (R.on) c.dire(t, 3); else dit(t); }; n.surDepart = p => { $('d-code').textContent = ''; dit(''); partir({ ...p, net: n, distant: true, nom: 'Ton ami' }); }; n.surFin = t => { net = null; if (R.on && R.net === n) { R.net = null; Du.quitter(); c.dire(t, 4); } else { dit(t); $('d-code').textContent = ''; peindre(); } };
    try { const k = await n.ouvrir(); if (net !== n) return; if (n.hote) { $('d-code').textContent = k; dit('Donne ce code à ton ami. La partie commence dès qu’il arrive.'); } else dit('Partie trouvée ? On attend la réponse…'); } catch (e) { if (net === n) net = null; n.finir(); dit(e.message || HORS); } peindre(); }
  $('d-creer').onclick = () => relier(null); $('d-joindre').onsubmit = e => { e.preventDefault(); const v = $('d-saisie').value.trim().toUpperCase(); if (v.length !== 4) return dit('Le code fait quatre caractères.'); $('d-saisie').blur(); relier(v); };

  // ---------- pendant la partie ----------
  const clef = () => R.o?.haut === false ? 'duel-deck-mien' : 'duel-deck'; const tC = $('compte'), chef = $('chef');
  function garder() { if (R.on) garde.ecrire(clef(), { cases, fixe }); }
  Object.assign(lien, { annonce: (a, b) => c.annonce(a, b),
    compte(t, go) { tC.textContent = t; tC.animate([{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(1)', offset: .22 }, { opacity: 1, transform: 'scale(.97)', offset: .7 }, { opacity: 0, transform: 'scale(.9)' }], { duration: go ? 1000 : 850, easing: 'cubic-bezier(.2,.8,.3,1)' }); c.son.joue(go ? 'rang' : 'niveau', go ? .8 : .4); },
    neuf() { c.attente.clear(); c.pret(); },
    score() { $('score').hidden = R.paix; $('score').children[0].textContent = R.score[0]; $('score').children[2].textContent = R.score[1]; },
    entre() { corps.classList.add('duel'); chef.hidden = false; chef.children[0].textContent = R.lui.nom; $('lacher').hidden = false; $('b-vol').hidden = J.niv < 12; $('niv').children[1].textContent = G.affiche(J.niv); $('rang').textContent = G.rang(J.niv); const d = garde.lire(clef(), null), l = d?.cases?.filter(k => POUVOIRS[k] && c.ouvert(k)) || []; if (l.length > 3) d.cases.forEach((k, i) => { cases[i] = POUVOIRS[k] && c.ouvert(k) ? k : -1; fixe[i] = !!d.fixe?.[i]; }); else if (R.o.haut !== false) c.tirerDeck(POUVOIRS.filter(p => c.ouvert(p.i)), cases.length, []).forEach((p, i) => { cases[i] = p.i; fixe[i] = false; }); c.peindreCases(); c.peindreArme(); lien.score(); if (R.paix) c.annonce('Balade', 'Vous êtes sur la même île'); },
    sorti() { corps.classList.remove('duel'); chef.hidden = true; $('score').hidden = true; $('lacher').hidden = true; $('issue').hidden = true; if (avant) { avant.cases.forEach((k, i) => { cases[i] = k; fixe[i] = avant.fixe[i]; }); avant = null; } $('b-vol').hidden = J.niv < 12; $('niv').children[1].textContent = G.affiche(J.niv); $('rang').textContent = G.rang(J.niv); c.attente.clear(); if (J.arme) c.A.equiper(J.arme); else c.A.ranger(); c.peindreCases(); c.peindreArme(); c.pastille(); c.regler('monstres'); c.pret(); corps.classList.remove('joue'); J.joue = false; c.entrer('titre'); $('titre').hidden = false; net = null; peindre(); },
    fin(gagne) { c.relacher(); document.exitPointerLock?.(); const q = $('issue'); q.querySelector('h2').textContent = gagne ? 'Victoire' : 'Défaite'; q.querySelector('p').textContent = `${R.score[0]} manche${R.score[0] > 1 ? 's' : ''} à ${R.score[1]}. ${gagne ? `${R.lui.nom} ne s’en remettra pas.` : 'Il te lisait un peu trop bien. Change une ou deux choses dans ton deck.'}`; q.hidden = false; corps.classList.remove('joue'); c.entrer('fin'); c.son.joue(gagne ? 'rang' : 'mort', 1); if (gagne) c.son.victoire(); $('i-encore').firstChild.textContent = 'Revanche'; } });
  const reprise = () => { $('issue').hidden = true; corps.classList.add('joue'); c.entrer('jeu'); Du.revanche(); };
  $('i-encore').onclick = () => { if (!R.net) return reprise(); $('i-encore').firstChild.textContent = 'On attend l’autre…'; R.net.encore(); }; $('i-fin').onclick = () => Du.quitter(); lien.reprise = reprise;
  $('lacher').onclick = () => { c.reprendre(); Du.quitter(); };
  const barre = chef.children[1].firstChild; let vu = 1;
  function maj(dt) { const v = MAGES[1] ? Math.max(0, MAGES[1].sacs[X.iJ].vie) : 0; vu += (v - vu) * Math.min(1, dt * 14); barre.style.transform = `scaleX(${vu.toFixed(3)})`; const j = MAGES[1]?.sacs[X.iJ], q = $('cap'); if (!j) return;
    // où est l'autre : une flèche au bord de l'écran dès qu'on le perd de vue, son nom s'il est loin
    const [L, H] = c.vers(), dx = j.p.x - J.p.x, dz = j.p.z - J.p.z, d = Math.hypot(dx, dz, j.p.y - J.p.y), e = c.ecran({ x: j.p.x, y: j.p.y + 2.5 * j.ech, z: j.p.z }), la = e && e[0] > 40 && e[0] < L - 40 && e[1] > 20 && e[1] < H - 30; let x, y, a; if (la) { x = e[0]; y = Math.max(74, e[1] - 16); a = 45; q.style.opacity = d > 22 ? .9 : 0; } else { const r = Math.atan2(dx, dz) - J.cam.l, s = -Math.sin(r), k = Math.cos(r); x = L / 2 + s * (L / 2 - 120); y = H / 2 - k * (H / 2 - 92); a = Math.atan2(-k, s) * 57.3 - 45 + 90; q.style.opacity = 1; } q.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; q.children[0].style.setProperty('--a', a.toFixed(0) + 'deg'); const t = Math.round(d) + ' m'; if (q.children[1].textContent !== t) q.children[1].textContent = t;
    if (c.tactile && !R.paix && R.etat === 'combat' && c.mode() === 'jeu' && J.regT > .7 && !(j.ko > 0) && d > 3) { const k = 1 - Math.exp(-dt * 2.4); J.cam.l = G.angle(J.cam.l, Math.atan2(dx, dz), k); J.cam.t += (Math.max(-1, Math.min(1, -Math.atan2(j.p.y - J.p.y, Math.hypot(dx, dz)) + .06)) - J.cam.t) * k * .7; } }
  return { ouvrir, fermer, partir, garder, maj, relier, get net() { return net; }, o };
}
