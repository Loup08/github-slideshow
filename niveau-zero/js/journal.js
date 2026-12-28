// L'interface des missions : dialogues, suivi, repères dans le monde, carte et voyage.
import { porteProche, agir as passer, entrer as passerChezMoi, possible, FIXE } from './envers.js';
import { COMBAT } from './quel.js';
import { hy2 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import MONDE from './lieu.js';
import { batis } from './decor.js';
import * as Q from './missions.js';
import * as G from './jeu.js';
import { lieuProche, utiliser } from './maisons.js';

const $ = i => document.getElementById(i), { J, F, ev } = G, { M, CB } = Q, V = new THREE.Vector3, W = new THREE.Vector3;
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
export const NOMS = { valbrume: 'Terres de Valbrume', foret: 'Forêt noyée', canyon: 'Canyons rouges', cristal: 'Champs de cristal', volcan: 'Terres de cendre', givre: 'Monts de givre', lagune: 'Lagon de nacre', celeste: 'Jardins célestes' };
let ctx = null; // { mode(), entrer(m), sortir(), annonce, dire, son, cam, taille(), voyage(x,z), relacher }

export function brancher(c) { ctx = c;
  CB.parole = ouvrirParole; CB.change = leger => peindreSuivi(leger); CB.rate = (a, b) => ctx.annonce(a, b);
  CB.village = v => { ctx.annonce(v.nom, 'Village découvert. Tu peux y revenir depuis la carte.', true); ctx.son.joue('rang', .6); G.niveaux(1); ctx.sauver(true); };
  CB.finie = (m, rel) => { ctx.annonce(rel ? rel[0] : m.nom, rel ? rel[1] : `Mission accomplie, ${m.gain} niveaux gagnés`, true); ctx.son.joue('rang', 1); ctx.sauver(true); };
  let premier = true; ev.region = r => { if (J.env) return; if (premier) { premier = false; return; } const d = $('lieu'); d.textContent = NOMS[r] || ''; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); };
  $('parole').onclick = e => { if (!e.target.closest('button')) suivante(); }; $('suivi').onclick = () => ouvrirCarte(); $('b-carte').onclick = () => ouvrirCarte(); $('c-fermer').onclick = fermerCarte; $('b-parler').onclick = agir; $('c-zoom').onclick = zoomer; }

// ---------- dialogue ----------
let D = null, lettres = 0;
function ouvrirParole(nom, pages, choix, mission, apres) { if (ctx.mode() !== 'jeu') { if (apres) D = null, setTimeout(() => ouvrirParole(nom, pages, choix, mission, true), 1200); return; } ctx.relacher(); document.exitPointerLock?.(); D = { nom, pages, choix, mission, i: 0 }; ctx.entrer('parle'); $('parole').hidden = false; document.body.classList.add('parle'); peindreParole(); }
function peindreParole() { const p = $('parole'), fin = D.i === D.pages.length - 1; lettres = 0; p.querySelector('b').textContent = D.nom; p.querySelector('p').textContent = ''; const m = D.mission && fin ? D.mission : null; p.querySelector('em').textContent = m ? `${m.nom}. Récompense : ${m.gain} niveaux${m.rel ? ' et une relique' : ''}.` : ''; const n = p.querySelector('nav'); n.innerHTML = ''; (fin ? D.choix : [['Suite', suivante, 1]]).forEach(([t, f, garde], i) => { const b = document.createElement('button'); b.textContent = t; b.className = i ? 'lien' : 'petit'; b.onclick = e => { e.stopPropagation(); if (garde) return f(); fermerParole(); f?.(); }; n.append(b); }); }
export function suivante() { if (!D) return; if (lettres < D.pages[D.i].length) { lettres = 1e4; return; } if (D.i < D.pages.length - 1) { D.i++; peindreParole(); } }
export function valider() { if (!D) return; if (lettres < D.pages[D.i].length || D.i < D.pages.length - 1) return suivante(); $('parole').querySelector('nav button').click(); }
function fermerParole() { D = null; $('parole').hidden = true; document.body.classList.remove('parle'); ctx.sortir(); }

// ---------- suivi ----------
function peindreSuivi(leger) { const r = Q.resume(), s = $('suivi'); s.hidden = !r; if (!r) return; s.innerHTML = `<b>${esc(r.nom)}</b><span>${esc(r.texte)}${r.compte ? ` <i>${esc(r.compte)}</i>` : ''}</span>${r.aide ? `<small>${esc(r.aide)}</small>` : ''}`; s.classList.toggle('annexe', !r.histoire); if (leger) { s.classList.remove('bat'); void s.offsetWidth; s.classList.add('bat'); } }

// ---------- repères ----------
function pointer(k, but, bord = .80) { const [L, H] = ctx.taille(), cam = ctx.cam, d = hy2(but.x - J.p.x, but.z - J.p.z); V.copy(but).applyMatrix4(cam.matrixWorldInverse); const av = V.z < 0; V.copy(but).project(cam); let x = V.x, y = V.y; if (!av) { x = -x; y = -Math.abs(y) - .4; } const dedans = av && Math.abs(x) < .84 && Math.abs(y) < .72; if (!dedans) { const m = Math.max(Math.abs(x) / bord, Math.abs(y) / .55) || 1; x /= m; y /= m; } if (F.actuel && y > .34 && Math.abs(x) < .5) y = .34; // sous la barre du boss
  k.style.opacity = 1; k.style.transform = `translate(${((x * .5 + .5) * L).toFixed(1)}px,${((.5 - y * .5) * H - (dedans ? 22 : 0)).toFixed(1)}px)`; k.style.setProperty('--a', (dedans ? 135 : Math.atan2(x * L, y * H) * 180 / Math.PI - 45) + 'deg'); const t = Math.round(d) + ' m'; if (k.t !== t) k.children[1].textContent = k.t = t; }
const marques = Array.from({ length: 6 }, () => { const s = document.createElement('i'); return s; }); let tR = 0, visibles = [], qui = null;
export function maj(dt) { if (!marques[0].parentNode) $('signes').append(...marques);
  if (D) { J.inv = Math.max(J.inv, .6); const t = D.pages[D.i]; if (lettres < t.length) { lettres += dt * 55; $('parole').querySelector('p').textContent = t.slice(0, lettres | 0); } else if ($('parole').querySelector('p').textContent.length < t.length) $('parole').querySelector('p').textContent = t; }
  // la faille d'abord, puis l'objectif
  let f = null; if (F.faille && !J.calme) { let m = null, s = 1e9; for (const e of G.ennemis) if (!e.mort && !e.D.fixe) { const d = e.c.distanceTo(J.p); if (d < s) { s = d; m = e.c; } } f = m && !F.faille.l.length ? m : W.set(F.faille.x, F.faille.y + 3, F.faille.z); if (m && s < 26) f = null; } if (f) pointer($('cap'), f); else $('cap').style.opacity = 0;
  const b = !D && Q.but(); if (b && hy2(b.x - J.p.x, b.z - J.p.z) > 4) pointer($('but'), W.set(b.x, (b.y ?? G.J.p.y) + 2.8, b.z), .74); else $('but').style.opacity = 0;
  if ((tR -= dt) < 0) { tR = .2; visibles = M.pnj.filter(p => !p.g.loin && p.g.p.distanceTo(J.p) < 90).map(p => [p, Q.signe(p)]).filter(p => p[1]).slice(0, 6); qui = D ? null : Q.voisin() || lieuProche(J) || porteProche(); const bt = $('b-parler'); bt.hidden = !qui; if (qui && bt.q !== qui) { bt.children[0].textContent = qui.texte || `Parler à ${qui.nom}`; } bt.q = qui; peindreTemps(); if (Q.ETAPES[M.etape?.t]?.compte) peindreSuivi(); }
  const [L, H] = ctx.taille(); marques.forEach((s, i) => { const v = visibles[i]; if (!v) { s.style.opacity = 0; return; } V.copy(v[0].g.p); V.y += 2.6; V.project(ctx.cam); if (V.z > 1 || Math.abs(V.x) > 1.05 || Math.abs(V.y) > 1.05) { s.style.opacity = 0; return; } if (s.textContent !== v[1]) s.textContent = v[1]; s.style.opacity = 1; s.style.transform = `translate(${((V.x * .5 + .5) * L).toFixed(1)}px,${((.5 - V.y * .5) * H).toFixed(1)}px)`; }); }
function peindreTemps() { const c = $('chrono'); c.hidden = !(M.temps > 0); if (M.temps > 0) c.textContent = M.temps.toFixed(0) + ' s'; }
export function agir() { if (!qui || ctx.mode() !== 'jeu') return false; const p = qui; $('b-parler').hidden = true; if (p.envers) return passer(p), true; if (p.lieu) utiliser(p, ctx); else Q.parler(p); return true; }

// ---------- carte ----------
let choix = null, grand = false; const pc = v => ((v + 768) / 1536 * 100).toFixed(2) + '%';
function ouvrirCarte() { if (ctx.mode() !== 'jeu') return; ctx.relacher(); document.exitPointerLock?.(); ctx.entrer('carte'); $('carte').hidden = false; choix = null; peindreCarte(); if (grand) centrer(); }
export function fermerCarte() { $('carte').hidden = true; ctx.sortir(); }
function zoomer() { grand = !grand; $('c-monde').classList.toggle('grand', grand); $('c-zoom').textContent = grand ? 'Voir tout' : 'Agrandir'; if (grand) centrer(); }
function centrer() { const m = $('c-monde'), p = m.firstElementChild; m.scrollLeft = (J.p.x + 768) / 1536 * p.offsetWidth - m.clientWidth / 2; m.scrollTop = (J.p.z + 768) / 1536 * p.offsetHeight - m.clientHeight / 2; }
function peindreCarte() { const T = $('c-points'), b = Q.but(), L = []; for (const v of MONDE.villages) { const vu = M.villages.has(v.nom), n = vu && M.pnj.some(p => p.v === v && Q.signe(p)); L.push(`<button class="village ${vu ? '' : 'flou'}" data-v="${v.nom}" style="left:${pc(v.x)};top:${pc(v.z)}">${n ? '<i>!</i>' : ''}<span>${vu ? v.nom : '?'}</span></button>`); }
  G.BOSS.forEach((q, k) => { const r = Q.HISTOIRE[k + 1]?.etapes.at(-1).reg, R = MONDE.repaires[r], fait = M.faites.has('h' + (k + 1)); if (fait || M.m?.id === 'h' + (k + 1)) L.push(`<button class="repaire ${fait ? 'fait' : ''}" data-b="${k}" style="left:${pc(R[0])};top:${pc(R[1])}" aria-label="${esc(q[3])}"></button>`); });
  if (!COMBAT) L.push(`<button class="chezmoi" data-m="1" style="left:${pc(FIXE.x)};top:${pc(FIXE.z)}"><span>Ma base</span></button>`);
  if (b) L.push(`<b class="objectif" style="left:${pc(b.x)};top:${pc(b.z)}"></b>`); L.push(`<b class="moi" style="left:${pc(J.p.x)};top:${pc(J.p.z)};--c:${(-J.cap * 180 / Math.PI + 180).toFixed(0)}deg"></b>`); T.innerHTML = L.join('');
  T.onclick = e => { const q = e.target.closest('button'); if (!q) return; choix = q.dataset.m ? { m: 1 } : q.dataset.v ? { v: MONDE.villages.find(v => v.nom === q.dataset.v) } : { b: +q.dataset.b }; peindreFiche(); }; peindreFiche(); }
function peindreFiche() { const f = $('c-fiche'), g = $('c-liste'), n = Q.niveauVu(); let h = ''; f.innerHTML = '';
  if (choix?.m) h = '<h3>Ma base</h3><p>De l’autre côté de l’air. La porte dorée reste ouverte ici, et le bouton de la faille, en haut de l’écran, t’y emmène d’où tu veux.</p><button class="petit" data-a="base">Y entrer</button> <button class="petit clair" data-a="porte">Aller à la porte</button>';
  else if (choix?.v) { const v = choix.v, vu = M.villages.has(v.nom); h = `<h3>${vu ? v.nom : 'Village inconnu'}</h3><p>${vu ? `${Q.ANCIENS[v.nom]} y habite.` : 'Va le découvrir à pied, ou en volant.'}</p>${vu ? '<button class="petit" data-a="aller">Voyager ici</button>' : ''}`; }
  else if (choix && choix.b >= 0) { const q = G.BOSS[choix.b], fait = M.faites.has('h' + (choix.b + 1)); h = `<h3>${esc(q[3])}</h3><p>${fait ? 'Vaincu. Il se souvient de toi.' : 'Il t’attend.'}</p>${fait ? '<button class="petit" data-a="revanche">L’affronter à nouveau</button>' : ''}`; }
  else { const r = Q.resume(); h = r ? `<h3>${esc(r.nom)}</h3><p>${esc(r.texte)} ${r.compte ? `<i>${esc(r.compte)}</i>` : ''}</p>` : '<h3>Tout est fait</h3><p>Le monde est à toi.</p>'; }
  f.innerHTML = h; f.onclick = e => { const a = e.target.dataset.a; if (a === 'base') { fermerCarte(); if (possible()) passerChezMoi('base'); else ctx.dire('Pas maintenant.'); return; } if (a === 'porte') { fermerCarte(); ctx.voyage(FIXE.x + 7, FIXE.z + 9); return; } if (a === 'aller') { const v = choix.v; fermerCarte(); ctx.voyage(v.x + 6, v.z + 6); } if (a === 'revanche') { const k = choix.b, R = MONDE.repaires[Q.HISTOIRE[k + 1].etapes.at(-1).reg]; fermerCarte(); Q.activer(null); ctx.voyage(R[0] + R[2] * .8, R[1] + 4, () => ctx.revanche(k, R)); } };
  const carte = m => { const c = M.cours[m.id], fait = M.faites.has(m.id), ok = Q.permise(m), st = fait ? 'Fait' : c ? (M.active === m.id ? 'Suivie' : 'Suivre') : ok ? m.ou : `Niv. ${m.niv}`; return `<button data-m="${m.id}" class="${fait ? 'fait' : c ? 'encours' : ok ? '' : 'clos'}" ${M.active === m.id ? 'aria-current="true"' : ''}><b>${esc(m.nom)}</b><span>${c ? esc(m.etapes[c.e].dit) : esc(m.ou === st ? Q.donneur(m) : m.ou)}</span><em>${st}</em></button>`; };
  const hs = Q.HISTOIRE.filter((m, i) => i <= Q.HISTOIRE.findIndex(q => !M.faites.has(q.id)) || M.faites.has(m.id)), an = [...Q.ANNEXES].sort((a, b) => rangM(a) - rangM(b) || a.niv - b.niv); g.innerHTML = `<h4>Histoire <span>${Q.HISTOIRE.filter(m => M.faites.has(m.id)).length} / ${Q.HISTOIRE.length}</span></h4>${hs.map(carte).reverse().join('')}<h4>Villages <span>${Q.ANNEXES.filter(m => M.faites.has(m.id)).length} / ${Q.ANNEXES.length}</span></h4>${an.map(carte).join('')}`;
  g.onclick = e => { const q = e.target.closest('button'); if (!q) return; const m = Q.TOUTES.find(x => x.id === q.dataset.m); if (M.cours[m.id]) { if (M.active !== m.id) Q.activer(m.id); choix = null; peindreCarte(); return; } choix = { v: MONDE.villages.find(v => v.nom === m.ou) }; peindreFiche(); }; }
const rangM = m => M.faites.has(m.id) ? 3 : M.cours[m.id] ? 0 : Q.permise(m) ? 1 : 2;
export { ouvrirCarte };
