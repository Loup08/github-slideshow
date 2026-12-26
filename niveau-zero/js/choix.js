// Haute-Tension : l'accueil et le choix des combattants. Les deux sont debout dans la rue, pour de vrai ; la file de portraits se parcourt du doigt.
import { COMBATTANTS, trouver } from './combattants.js';
import { LIEUX } from './monde2.js';
import { hauteur } from './terrain.js';
import * as A from './armes.js';
import * as Ul from './ultis.js';
import * as Du from './duel.js';
import { POUVOIRS, ICONES } from './pouvoirs.js';
import { lueur } from './effets.js';
import { REGLES } from './regles.js';
import { J as JOUEUR, regles } from './jeu.js';
import { MAGES, X } from './mages.js';
const FORCES = ['Tranquille', 'Sérieux', 'Redoutable', 'Cauchemar'], css = f => { const m = Math.max(...f.tr.a, 1), g = v => Math.round(255 * Math.pow(Math.min(1, .16 + v / m * .84), .8)); return `rgb(${f.tr.a.map(g)})`; };
export function brancherChoix(c) {
  const { $, J, garde, son, cam } = c, o = { moi: 'soren', lui: 'nine', force: 1, but: 2, ...garde.lire('ht-choix', {}) }; let etape = 0, ouvert = false, tv = 0, seul = false;
  $('titre').querySelector('.pied').innerHTML = '<h1><span>Haute</span><span>Tension</span></h1><div id="ht-menu"><button id="ht-combat">Combat<small>contre l’ordinateur</small></button><button id="ht-ami">Versus<small>un ami, en direct</small></button><button id="ht-ville">La ville<small>se promener, tout casser</small></button></div>';
  const b = document.createElement('section'); b.id = 'choix'; b.className = 'ecran'; b.hidden = true; b.innerHTML = `<header><h2></h2><button id="ch-force">Force<b></b></button><button id="ch-but">Manches<b></b></button><button id="ch-retour">Retour</button></header><div class="carte g"></div><div class="carte d"></div><button id="ch-go"><span></span></button><div id="file" style="--n:${COMBATTANTS.length};--col:${Math.ceil(COMBATTANTS.length / 2)}">${COMBATTANTS.map((f, i) => `<button data-f="${f.id}" aria-label="${f.nom}" style="--c:${css(f)}"><i style="background-position:${(i / (COMBATTANTS.length - 1) * 100).toFixed(2)}% 30%"></i></button>`).join('')}</div>`; $('jeu').append(b);
  const [g, d] = b.querySelectorAll('.carte'), file = b.querySelector('#file'), ico = p => `<svg viewBox="0 0 24 24"><path d="${p}"/></svg>`;
  const carte = (el, f, pale) => { const w = A.parId(f.arme), u = Ul.ULTIS.find(q => q.id === f.ulti); el.style.setProperty('--c', css(f)); el.classList.toggle('pale', !!pale); if (el.f === f.id) return; el.f = f.id; el.innerHTML = `<h3>${f.nom}</h3><p class="t">${f.titre}</p><p class="d1">${f.dit}</p><div class="rg"><b>${REGLES[f.id].nom}</b><p>${REGLES[f.id].dit}</p></div><ul>${f.deck.slice(0, 2).map(i => `<li>${ico(ICONES[POUVOIRS[i].f])}${POUVOIRS[i].nom}</li>`).join('')}</ul><div class="k"><span>${ico(ICONES[POUVOIRS[f.deck[0]]?.f] || ICONES.trait)}${f.tr.nom}</span><span>${w.id === 'mains' ? '' : `<img src="img/icone-${w.id}.webp" alt="">`}${w.nom}</span><span>${u?.nom || ''}</span></div>`; el.animate([{ opacity: 0, transform: `translateX(${el === g ? -30 : 30}px)` }, { opacity: pale ? .35 : 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1)' }); };
  function peindre() { const f = trouver(o.moi) || COMBATTANTS[0], l = trouver(o.lui) || COMBATTANTS[1]; b.querySelector('h2').textContent = etape ? 'Contre qui ?' : 'Qui es-tu ce soir ?'; carte(g, f, etape === 1); carte(d, l, etape === 0); d.hidden = seul; for (const x of file.children) { x.classList.toggle('a', x.dataset.f === o.moi); x.classList.toggle('b', !seul && x.dataset.f === o.lui); } b.querySelector('#ch-force b').textContent = FORCES[o.force]; b.querySelector('#ch-but b').textContent = o.but; b.querySelector('#ch-force').hidden = seul; b.querySelector('#ch-go span').textContent = seul ? suite : etape ? 'Combattre' : 'Choisir'; }
  const viser = id => { const k = etape ? 'lui' : 'moi'; if (o[k] === id) return; o[k] = id; son.joue('page', .4); garde.ecrire('ht-choix', o); Du.montrer(etape, trouver(id)); peindre(); };
  // la jauge de la règle, sous celles de la vie et du mana ; celle de l'autre sous son nom
  const poser = (ou, apres) => { const e = document.createElement('div'); e.className = 'regle'; e.innerHTML = '<b></b><i></i>'; e.hidden = true; apres ? ou.append(e) : ou.after(e); return e; }, vues = [poser($('jauges'), 1), poser($('chef'), 1)];
  setInterval(() => { for (const k of [0, 1]) { const M = MAGES[k], r = M ? k === X.m ? JOUEUR.rg : M.sacs[X.iJ]?.rg : null, e = vues[k]; e.hidden = !r; if (!r) continue; const R = REGLES[r.id], v = Math.max(0, Math.min(1, r.v)); if (e.f !== r.id) { e.f = r.id; e.firstChild.textContent = R.nom; e.style.setProperty('--n', R.max || 1); e.classList.toggle('pas', !!R.max); const m = Math.max(...r.E.a, 1); e.style.setProperty('--c', `rgb(${r.E.a.map(w => Math.round(255 * Math.pow(.22 + w / m * .78, .7)))})`); } e.style.setProperty('--v', v.toFixed(3)); e.classList.toggle('plein', v > .98); } }, 90); void regles;
  let tient = false; const sous = e => { const x = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#file button'); if (x) viser(x.dataset.f); }; file.addEventListener('pointerdown', e => { tient = true; sous(e); }); b.addEventListener('pointermove', e => { if (tient) sous(e); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { tient = false; });
  file.onclick = e => { const x = e.target.closest('button'); if (x) viser(x.dataset.f); };
  b.querySelector('#ch-force').onclick = () => { o.force = (o.force + 1) % 4; garde.ecrire('ht-choix', o); son.joue('page', .3); peindre(); }; b.querySelector('#ch-but').onclick = () => { o.but = o.but % 3 + 1; garde.ecrire('ht-choix', o); son.joue('page', .3); peindre(); };
  let fin = null, suite = ''; function ouvrir(ami, f, mot) { seul = !!ami; suite = mot || 'C’est moi'; fin = f || null; etape = 0; ouvert = true; $('titre').hidden = true; b.hidden = false; c.entrer('choix'); son.demarrer(); Du.vitrine(trouver(o.moi), trouver(o.lui), LIEU); peindre(); }
  const fermer = () => { ouvert = false; b.hidden = true; Du.quitter(true); };
  b.querySelector('#ch-retour').onclick = () => { if (etape) { etape = 0; return peindre(); } fermer(); c.entrer('titre'); $('titre').hidden = false; fin?.(null); };
  b.querySelector('#ch-go').onclick = () => { if (seul) { fermer(); c.entrer('titre'); return fin?.(trouver(o.moi)); } if (!etape) { etape = 1; son.joue('bonus', .4); return peindre(); } fermer(); son.joue('rang', .7); c.partir({ moiF: trouver(o.moi), lui: trouver(o.lui), force: o.force, but: o.but, haut: true }); };
  // la rue où ils posent
  const LIEU = { x: 39, z: 22, a: Math.PI / 2 };
  function camera(dt) { tv += dt; const k = etape ? 1 : 0; cadre.k += (k - cadre.k) * (1 - Math.exp(-dt * 5)); const s = Math.sin(LIEU.a), q = Math.cos(LIEU.a), y = hauteur(LIEU.x, LIEU.z), u = cadre.k, dec = seul ? .35 : mel(.16, -.16, u), dist = 5.1 + Math.sin(tv * .3) * .08, x = LIEU.x + s * dec, z = LIEU.z + q * dec; cam.position.set(x + q * dist, y + 1.0, z - s * dist); if (cam.fov !== 36) { cam.fov = 36; cam.updateProjectionMatrix(); } cam.lookAt(x, y + .72, z); J.cam.r = 9;
    // une lampe douce devant chacun, sa couleur dans le dos
    for (const [f, e, n] of [[trouver(o.moi), 1, 0], [trouver(o.lui), -1, 1]]) { if (!f || n && seul) continue; const px = LIEU.x + s * .98 * e, pz = LIEU.z + q * .98 * e, m = Math.max(...f.tr.a), v = etape === n ? 1 : .38, L = (a, b, h, r, col, k) => lueur(px + q * a + s * b, y + h, pz - s * a + q * b, r, col, k * v, .05); L(1.7, .5 * e, 1.8, 5, [1.6, 1.45, 1.35], 1.9); L(-.9, .8 * e, 1.8, 3.4, f.tr.a.map(w => w / m * 3), 1.4); L(-.8, -.7 * e, .8, 3, f.tr.a.map(w => w / m * 2.4), 1); } }
  const cadre = { k: 0 }, mel = (p, q, u) => p + (q - p) * u; void LIEUX;
  return { ouvrir, camera, lieu: LIEU, get ouvert() { return ouvert; }, moi: () => trouver(o.moi), o };
}
