// Les scènes filmées, avec le moteur du jeu : l'ouverture et l'arrivée des gardiens.
// Une scène est une suite de plans : { d: durée, lieu: [x, z] où poser le mage, debut(), vue(u, t) → pose la caméra, texte, net: distance nette, flou: force, fondu: false pour enchaîner sans noir }
import * as THREE from '../lib/three.module.min.js';
import { U, climat, serre, mel } from './commun.js';
import * as T from './terrain.js';
import { J, corpsMage, naitre, ennemis, crier, onde, SUSPENDU } from './jeu.js';
import { TROUPES, chargerBoss } from './troupe.js';
import { jouer, lire } from './gestes.js';
import { VISAGE } from './heros.js';
import { EL, boum, nettoyer } from './sorts.js';
import { fx, gerbe, jet, lueur, eclair, eclatRoche, FLAMME, FUMEE, ETINCELLE, ETOILE } from './effets.js';

const V3 = THREE.Vector3, S = Math.sin, K = Math.cos, TAU = Math.PI * 2, alea = Math.random, va = (a, b) => a + (b - a) * alea(), doux = u => u * u * (3 - 2 * u), sol = (x, z) => Math.max(T.hauteur(x, z), 0);
export const C = { on: false, genre: '', net: 0, flou: 0, t: 0, k: 0, noir: 0 };
export const lien = { entrer: null, sortir: null, decor: null, neuf: null }; // branchés par main.js
const $ = i => document.getElementById(i); let L = [], fin = null, attente = 0, cam = null; const A = new V3, B = new V3, D = new V3;

// ---------- le film ----------
export function filmer(plans, o = {}) { if (C.on) arreter(); L = plans; fin = o.fin || null; C.on = true; C.genre = o.genre || ''; C.k = -1; C.t = 0; C.noir = o.noir ?? 0; C.coupe = false; J.mx = J.mz = 0; const c = $('cine'); c.hidden = false; c.className = C.genre; $('cine-dit').textContent = ''; $('cine-nom').className = ''; void c.offsetWidth; c.classList.add('on'); lien.entrer?.(); VISAGE.uPres.value = 5; J.repos = -99; suivant(); }
function suivant() { L[C.k]?.sortie?.(); C.k++; const p = L[C.k]; if (!p) return arreter(); C.t = 0; if (p.lieu) { J.p.set(p.lieu[0], sol(p.lieu[0], p.lieu[1]) + .05, p.lieu[1]); J.v.set(0, 0, 0); J.vol = false; J.cap = p.cap ?? J.cap; J.cam.p.copy(J.p); } J.cache = !p.mage; p.debut?.(); attente = p.fondu === false ? 0 : p.attente || 14; const d = $('cine-dit'); d.classList.remove('on'); if (p.texte) { d.textContent = p.texte; void d.offsetWidth; d.classList.add('on'); d.style.animationDuration = `${p.d - .3}s`; } }
export function arreter() { if (!C.on) return; L[C.k]?.sortie?.(); C.on = false; J.cache = false; VISAGE.uPres.value = 1; J.repos = 0; C.flou = 0; L = []; const c = $('cine'); c.classList.remove('on'); $('cine-dit').classList.remove('on'); $('cine-nom').className = ''; setTimeout(() => { if (!C.on) c.hidden = true; }, 500); const f = fin; fin = null; f?.(); lien.sortir?.(); }
export function majCine(c, dt) { // après la simulation : pose la caméra du plan en cours
  cam = c; let p = L[C.k]; if (!p) return; const pret = attente <= 0;
  if (pret) { C.t += dt; if (C.t >= p.d) { suivant(); if (!C.on) return; p = L[C.k]; } }
  const s = L[C.k + 1], f = p.fondu === false ? 1 : serre(C.t / .5, 0, 1), g = s && s.fondu !== false || !s && C.genre !== 'gardien' ? serre((p.d - C.t) / .4, 0, 1) : 1; C.noir = 1 - Math.min(f, g);
  const u = serre(C.t / p.d, 0, 1); C.net = p.net || 0; C.flou = p.flou ?? 0; p.vue(u, C.t, dt); const h = sol(cam.position.x, cam.position.z) + (p.ras ?? .35); if (cam.position.y < h) cam.position.y = h;
  if (attente > 0) { attente--; C.noir = 1; lien.decor?.(cam); if (attente === 0) lien.neuf?.(); }
}
// la caméra respire toujours un peu, comme portée à l'épaule
export function poser(p, l, fov, tr = 1, roul = 0) { const t = U.uTemps.value, c = Math.min(.05, J.choc * .09), cx = c * S(t * 31), cy = c * S(t * 37 + 1); // un tremblement continu : tiré au hasard à chaque image, il faisait sauter la caméra
  cam.position.copy(p); cam.position.x += (S(t * .7) * .02 + S(t * 1.9) * .006) * tr + cx; cam.position.y += (S(t * .9 + 1) * .018 + S(t * 2.3) * .005) * tr + cy; cam.lookAt(l); cam.rotateZ(roul + S(t * .45) * .004 * tr); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } }
const degage = (l, p) => { D.copy(p).sub(l); const d = D.length(); D.divideScalar(d); const r = T.rayon(l.x, l.y, l.z, D.x, D.y, D.z, d + .6); if (r < d + .5) p.copy(l).addScaledVector(D, Math.max(r - .7, d * .3)); return p; }; // rien entre la caméra et ce qu'elle filme
const chemin = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'centripetal'); return (u, v) => c.getPoint(serre(u, 0, 1), v); };
const survol = (a, b, f0, f1, o = {}) => { const x = chemin(a), y = chemin(b); return u => { const k = o.lisse ? doux(u) : u; x(k, A); y(k, B); if (o.sol) { A.y += sol(A.x, A.z); B.y += sol(B.x, B.z); } poser(A, B, mel(f0, f1, u), o.tr); }; };

// ---------- l'arrivée d'un gardien ----------
const ENTREE = { vorn: 'terre', azgarod: 'ciel', serael: 'ciel', morkhaim: 'terre', ithuriel: 'ciel', ouroth: 'ciel', premier: 'terre' };
export function arriver(e) {
  const E = EL[e.elt] || EL.sang, h = e.h, genre = ENTREE[e.esp] || 'terre', flotte = !!SUSPENDU[e.esp], pied = sol(e.p.x, e.p.z), y0 = flotte ? pied + h * .72 : e.p.y, mi = flotte ? 0 : .5, x0 = e.p.x, z0 = e.p.z, de = new V3(e.p.x - J.p.x, 0, e.p.z - J.p.z), d0 = de.length() || 1; de.divideScalar(d0); const co = new V3(-de.z, 0, de.x), [n1, n2] = e.nom.split(', '); let tE = 0, choc = false; e.s.pause = 9; J.inv = Math.max(J.inv, 8); J.cap = Math.atan2(de.x, de.z); const vie = e.vie;
  const monter = dt => { // le corps suit l'entrée : il sort de terre, ou il descend du ciel
    tE += dt; e.vie = vie; const u = serre(tE / 1.9, 0, 1), k = genre === 'ciel' ? 1 - (1 - u) ** 3 : doux(u), y = genre === 'ciel' ? y0 + (1 - k) * h * 3.2 : y0 - (1 - k) * h * 1.05; e.p.set(x0, u < 1 ? y : Math.max(e.p.y, y0 - 1), z0); e.v.set(0, 0, 0); e.c.set(x0, e.p.y + (flotte ? 0 : h * .55), z0); e.s.pause = Math.max(e.s.pause || 0, .4);
    if (u < 1) { const n = dt * 60; for (let i = alea() + n * .5; i > 1; i--) { const a = alea() * TAU, r = e.r * va(.8, 2.2), x = x0 + S(a) * r, z = z0 + K(a) * r, q = sol(x, z); if (genre === 'terre') { jet(FUMEE, x, q + .3, z, S(a) * 3, va(1, 5), K(a) * 3, va(1, 1.9), h * .24, E.id === 'feu' ? [.12, .09, .08] : [.36, .31, .26]); if (E.id === 'feu') jet(FLAMME, x, q, z, 0, va(3, 8), 0, va(.6, 1.2), h * .20, [2.6, .72, .10]); if (alea() < .3) jet(ETINCELLE, x, q, z, S(a) * 4, va(4, 11), K(a) * 4, 1.4, .16, E.b); } else { jet(ETOILE, x, e.p.y + va(0, h), z, 0, va(-3, 1), 0, 1.6, .30, E.b); jet(ETINCELLE, x0 + va(-1, 1) * e.r, e.p.y + va(0, h), z0 + va(-1, 1) * e.r, 0, va(4, 10), 0, 1, .16, E.a); } } if (genre === 'terre') { J.choc = Math.max(J.choc, .22); if (alea() < dt * 9) eclatRoche(x0 + va(-1, 1) * e.r * 1.5, y0 + .5, z0 + va(-1, 1) * e.r * 1.5, 4, 8, va(.25, .6), [.32, .26, .21]); } lueur(x0, e.p.y + h * .4, z0, h * 4, E.a, .35, .1); }
    else if (!choc) { choc = true; J.choc = 1; boum(new V3(x0, y0, z0), h * .55, E, 0, { trou: 0, casse: false }); onde(x0, y0, z0, h * 3, E, .9); if (E.id !== 'terre') for (let i = 0; i < 3; i++) eclair([x0 + va(-9, 9), y0 + 60, z0 + va(-9, 9)], [x0 + va(-3, 3), y0, z0 + va(-3, 3)], E.b); }
  };
  if (genre === 'ciel') fx('tube', { p: [x0, y0 - 1, z0], s: [e.r * 1.6, 90, e.r * 1.6], mode: 1, a: E.a, b: E.b, k: .35, vie: 2.6, fondu: .5 });
  const tete = v => { const q = TROUPES[e.esp]; if (q?.id.tete !== undefined && tE > .2) { q.lieu('tete', v); if (v.distanceTo(e.c) < h * 1.2) return v; } return v.set(e.p.x, e.p.y + (flotte ? 0 : h * .78), e.p.z); }, vise = new V3; let vu = false;
  filmer([
    { d: 2.0, mage: true, fondu: false, net: 0, vue(u, t, dt) { monter(dt); A.copy(J.p).addScaledVector(de, -4.2 + u * .8).addScaledVector(co, 1.5 - u * .7); A.y += mel(1.45, 1.75, u); B.set(x0, y0 + h * mi * mel(.9, 1, u), z0); poser(degage(B.clone(), A), B, mel(52, 44, doux(u)), 1.6); } },
    { d: 2.1, mage: true, fondu: false, debut() { crier(e, 2.4); }, get net() { return cam ? cam.position.distanceTo(vise) : 0; }, flou: 1, vue(u, t, dt) { monter(dt); tete(D); if (!vu) { vise.copy(D); vu = true; } vise.lerp(D, 1 - Math.exp(-dt * 6)); const a = mel(-.55, .25, doux(u)), r = Math.max(h * .85, 4); A.set(x0, 0, z0).addScaledVector(de, -K(a) * r).addScaledVector(co, S(a) * r); A.y = vise.y - h * mel(.28, .16, u); poser(degage(vise.clone(), A.clone()), vise, mel(44, 34, u), 2); } },
    { d: 2.3, mage: true, fondu: false, debut() { $('cine-nom').innerHTML = `<b></b><span></span>`; $('cine-nom').children[0].textContent = n1; $('cine-nom').children[1].textContent = n2 ? n2[0].toUpperCase() + n2.slice(1) : ''; $('cine-nom').className = 'on'; }, vue(u, t, dt) { monter(dt); const r = h * mel(2.1, 1.85, u), a = mel(.62, .5, u); A.set(x0, 0, z0).addScaledVector(de, -K(a) * r).addScaledVector(co, S(a) * r); A.y = pied + h * .10 + 1.2; B.set(x0, e.p.y + h * mi, z0).addScaledVector(co, -h * .55); poser(degage(e.c.clone(), A), B, 46, 1.2); } },
  ], { genre: 'gardien', fin() { e.p.set(x0, y0, z0); e.v.set(0, 0, 0); e.vie = vie; e.s.pause = .35; e.cd = 1.2; J.inv = Math.max(J.inv, 1.5); J.cam.l = J.cap; J.cam.t = .06; } });
}

// ---------- l'ouverture ----------
export function ouverture(o = {}) {
  const garde = { p: J.p.clone(), cap: J.cap, l: J.cam.l, t: J.cam.t, d: J.cam.d, niv: J.niv, arme: J.arme, vol: J.vol, but: climat.but, viv: climat.vivant, h: climat.h, nue: climat.temps }, figur = []; J.arme = null; climat.vivant = false;
  const ciel = (n, or = 0) => { climat.regler(n, or); climat.v = null; climat.maj(.016); climat.v = 1; }, ote = () => { for (const e of figur) { const i = ennemis.indexOf(e); if (i >= 0) ennemis.splice(i, 1); } figur.length = 0; };
  const acteur = (esp, x, z, cap, ech, elt) => { if (!TROUPES[esp]) return null; const e = naitre(esp, x, sol(x, z), z, { ech, boss: 1, nom: '', cap, lueur: .9, t0: null, elt }); e.s.pause = 99; e.cd = 99; e.garde = 99; figur.push(e); return e; };
  const tient = (e, x, y, z, cap) => { if (!e) return; e.p.set(x, y, z); e.v.set(0, 0, 0); e.cap = cap; e.s.pause = 9; e.cd = 99; e.c.set(x, y + e.h * .55, z); };
  const tete = v => { TROUPES.heros.lieu('tete', v); if (v.distanceTo(J.p) > 4) v.copy(J.p).setY(J.p.y + 1.62); return v; };
  chargerBoss('vorn').then(() => chargerBoss('azgarod')); const X = o.x ?? -60, Z = o.z ?? 114, cap = o.cap ?? Math.PI * .98;
  filmer([
    ...PLANS({ ciel, ote, acteur, tient, tete, X, Z, cap }),
  ], { genre: 'film', noir: 1, fin() { ote(); nettoyer(); climat.vivant = garde.viv; climat.h = garde.h; ciel(garde.but); J.arme = garde.arme; J.niv = garde.niv; J.p.copy(garde.p); J.v.set(0, 0, 0); J.vol = garde.vol; J.cap = garde.cap; J.cam.l = garde.l; J.cam.t = garde.t; J.cam.d = garde.d; J.cam.r = undefined; J.cam.p.copy(J.p); J.inv = 3; corpsMage.ge = null; o.fin?.(); } });
}
const LAC = [30, 62], doigt = new V3, V = new V3;
function PLANS({ ciel, ote, acteur, tient, tete, X, Z, cap }) {
  let e = null, n = 0; const dx = S(cap), dz = K(cap), cx = -dz, cz = dx; // l'avant et la droite du mage
  return [
    // l'aube au ras du lac
    { d: 6.4, lieu: [X, Z], debut() { ciel('aube'); }, texte: 'Ici, chacun naît avec un niveau.', vue: survol([[86, .75, 96], [92, .85, 84], [102, 2.2, 66]], [[86, 5, 20], [92, 7, 10], [98, 11, 0]], 46, 42), net: 30, flou: .25, ras: .4 },
    // l'herbe et les fleurs
    { d: 4.6, lieu: [-96, 88], vue: survol([[-100, .55, 94], [-97.5, .62, 91]], [[-90, .75, 82], [-88, 1.3, 80]], 34, 32, { sol: true }), net: 3.2, flou: 1.2, ras: .25 },
    // le village s'éveille
    { d: 5.4, lieu: [0, 190], texte: 'Les forgerons, douze. Les chevaliers, quarante.', debut() { ciel('jour'); }, vue: survol([[-36, 2.2, 150], [-34, 9, 146], [-30, 19, 142]], [[-6, 5, 196], [0, 5, 204], [6, 4, 214]], 52, 48, { sol: true, lisse: true }) },
    // les terres lointaines
    { d: 2.7, lieu: [540, -40], vue: survol([[462, 40, 44], [486, 33, 22]], [[560, 14, -70], [560, 12, -86]], 56, 52) },
    { d: 2.7, lieu: [-480, 440], vue: survol([[-430, 9, 400], [-462, 6, 438]], [[-560, 8, 540], [-575, 9, 560]], 54, 50) },
    { d: 2.7, lieu: [500, -470], texte: 'Et tout en haut, il y a eux.', debut() { ciel('soir'); }, vue: survol([[430, 30, -400], [470, 36, -440]], [[570, 40, -560], [580, 44, -570]], 54, 48) },
    // les gardiens
    { d: 3.6, lieu: [430, 380], attente: 26, debut() { ciel('soir'); e = acteur('vorn', 400, 60, 0, 1.6, 'espace'); n = 0; }, vue(u, t) { const x = 400, z = 60, y = sol(x, z); tient(e, x, y, z, .25); if (e && !n && t > .5) { n = 1; crier(e, 2.8); } const h = e?.h || 9; A.set(x + mel(5, 2.5, u), y + mel(1.0, 1.7, u), z + h * mel(1.45, 1.2, u)); B.set(x, y + h * .68, z); poser(A, B, mel(48, 42, u), 1.5); }, sortie() { ote(); }, net: 13, flou: .5 },
    { d: 3.8, lieu: [430, 380], attente: 26, debut() { ciel('sang', .5); e = acteur('azgarod', 400, 60, 0, 1.8, 'feu'); n = 0; }, vue(u, t, dt) { const x = 400, z = 60, y = sol(x, z) + 7 - doux(u) * 5; if (e) e.air = 1; tient(e, x, y, z, -.2); if (e && !n && t > .7) { n = 1; crier(e, 2.6); eclair([x - 14, y + 70, z - 25], [x - 9, y - 7, z - 25], EL.foudre.b); U.uEclair.value = .8; } if (alea() < dt * 40) jet(ETINCELLE, x + va(-9, 9), y + va(-6, 6), z + va(-4, 8), .6, va(1, 4), .4, 2.4, .12, [3, 1.1, .2]); const h = e?.h || 9; A.set(x - mel(6, 4, u), y - 5 + u, z + h * mel(1.7, 1.35, u)); B.set(x, y + h * .5, z); poser(A, B, mel(52, 46, u), 1.8); }, sortie() { ote(); } },
    // et lui
    { d: 4.4, mage: true, lieu: [X, Z], cap, debut() { ciel('jour'); corpsMage.ge = null; }, vue(u) { A.set(J.p.x - dx * mel(3.4, 2.5, u) + cx * .7, J.p.y + mel(.5, 1.25, u), J.p.z - dz * mel(3.4, 2.5, u) + cz * .7); B.set(J.p.x + dx * 4 + cx * .15, J.p.y + mel(1.7, 1.6, u), J.p.z + dz * 4 + cz * .15); poser(A, B, 44); }, net: 3, flou: .8, texte: 'Toi, tu es à zéro.' },
    { d: 3.0, mage: true, fondu: false, vue(u) { tete(V); A.copy(V).addScaledVector(D.set(dx, 0, dz), .95).addScaledVector(doigt.set(cx, 0, cz), mel(.42, .30, u)); A.y += .02; B.copy(V); B.y += .05; poser(A, B, mel(31, 28, u), .4); }, net: .98, flou: 1.6 },
    // l'étincelle
    { d: 3.4, mage: true, fondu: false, debut() { jouer(corpsMage, lire('.4 pi re n d|1.7 pi re n d|.4 pi re d d|.6 re = d d')); n = 0; }, vue(u, t, dt) { TROUPES.heros.lieu('doigtsD', doigt); if (doigt.distanceTo(J.p) > 4) doigt.copy(J.p).setY(J.p.y + 1.2); doigt.y += .12; if (t > .5 && t < 2.1) { const k = serre((t - .5) * 2, 0, 1); lueur(doigt.x, doigt.y, doigt.z, 3.4, [2.4, .8, .15], .8 * k, .08); if (alea() < dt * 34) jet(FLAMME, doigt.x + va(-.02, .02), doigt.y, doigt.z + va(-.02, .02), 0, .25, 0, .28, .11 * k + .03, [2.6, .8, .15]); if (alea() < dt * 14) jet(ETINCELLE, doigt.x, doigt.y, doigt.z, va(-.4, .4), va(.4, 1.1), va(-.4, .4), .6, .014, [3, 1.4, .3]); } else if (t >= 2.1 && !n) { n = 1; for (let i = 0; i < 7; i++) jet(FUMEE, doigt.x, doigt.y, doigt.z, va(-.12, .12), va(.2, .5), va(-.12, .12), 1.2, .13, [.45, .43, .42]); } B.copy(doigt).lerp(tete(V), .30); A.copy(B).addScaledVector(D.set(dx, 0, dz), 1.25).addScaledVector(V.set(cx, 0, cz), mel(.75, .6, u)); A.y += .06; poser(A, B, 36, .5); }, net: 1.4, flou: 1.2 },
    { d: 3.4, mage: true, texte: 'Pour l’instant.', attente: 20, lieu: [X, Z], cap, debut() { n = 0; J.vol = true; J.p.y += 9; J.niv = 100; ciel('soir', .3); }, vue(u, t, dt) { const y = sol(X, Z) + 9 + u * 1.5; J.p.set(X, y, Z); J.v.set(0, 0, 0); J.vol = true; if (!n) { n = 1; jouer(corpsMage, lire('.4 cl = u v|1 co = u v|3 co = u v')); for (let i = 0; i < 3; i++) fx('disque', { p: [X, y + 1, Z], dir: new V3(S(i * 2) * .5, 1, K(i * 2) * .5).normalize(), s: 3.2 + i * 1.6, mode: [0, 3, 7][i], a: EL.arcane.a, b: EL.arcane.b, vie: 4, f: (q, h) => { q.w += h * (i % 2 ? -1.4 : 1.4); } }); } lueur(X, y + 1, Z, 34, EL.arcane.a, 1.4, .1); if (alea() < dt * 9) { const a = cap + va(1.1, TAU - 1.1), r = va(14, 34), x = X + S(a) * r, z = Z + K(a) * r; eclair([X, y + 1.4, Z], [x, sol(x, z), z], EL.foudre.b); U.uEclair.value = .35; J.choc = Math.max(J.choc, .3); } if (alea() < dt * 60) { const a = alea() * TAU, r = va(2, 9); jet(ETOILE, X + S(a) * r, y - 8 + alea() * 6, Z + K(a) * r, 0, va(3, 8), 0, 1.5, .18, EL.arcane.b); } A.set(X + dx * mel(7, 4.2, doux(u)) + cx * 1.6, y - mel(2.2, .7, doux(u)), Z + dz * mel(7, 4.2, doux(u)) + cz * 1.6); B.set(X, y + 1.1, Z); poser(A, B, mel(54, 44, doux(u)), 2); }, sortie() { J.vol = false; J.niv = 0; } },
    // le titre
    { d: 4.8, mage: true, lieu: [X, Z], cap, debut() { nettoyer(); ciel('jour'); $('cine-nom').innerHTML = '<b>Niveau Zéro</b>'; $('cine-nom').className = 'titre'; }, vue(u) { const r = mel(3.2, 8.5, doux(u)); A.set(X - dx * r + cx * .6, J.p.y + mel(1.6, 3.4, doux(u)), Z - dz * r + cz * .6); B.set(X + dx * 6, J.p.y + mel(1.6, 2.4, u), Z + dz * 6); poser(A, B, 50); }, sortie() { $('cine-nom').className = ''; } },
  ];
}
