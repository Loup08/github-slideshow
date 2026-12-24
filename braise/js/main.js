// Assemblage, vol, règles, caméra, interface.
import * as THREE from '../lib/three.module.min.js';
import { U, preparerMatieres, serre, lisse, mel, graine, TAILLE, NB_BRASIERS } from './commun.js';
import { batirRelief, hauteur, grille, NG, DEFILE } from './relief.js';
import { batirVille, BRASIERS } from './ville.js';
import { faireCiel, faireMer, planter, faireAir, REFLET, AIR } from './nature.js';
import { Dragon, preparerDragon, LONG } from './dragon.js';
import { Particules, faireBrasiers, faireFollets, faireOmbres } from './effets.js';
import { Rendu } from './rendu.js';
import { Son } from './son.js';

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), corps = document.body, Q = new URLSearchParams(location.search);
const garde = { lire(k, d) { try { return JSON.parse(localStorage.getItem('braise.' + k)) ?? d; } catch { return d; } }, ecrire(k, v) { try { localStorage.setItem('braise.' + k, JSON.stringify(v)); } catch {} } };
const reglages = garde.lire('reglages', { image: 'auto', son: 'oui', axe: 'monte' });
const essai = Q.has('essai'), tactile = matchMedia('(pointer:coarse)').matches; corps.classList.toggle('clavier', !tactile);

// ---------- construction ----------
let etape = 0; const souffle = () => { $('barre').style.transform = `scaleX(${Math.min(1, ++etape / 58)})`; return new Promise(r => { const c = new MessageChannel; c.port1.onmessage = r; etape % 3 ? c.port2.postMessage(0) : requestAnimationFrame(() => c.port2.postMessage(0)); }); };
const scene = new THREE.Scene, cam = new THREE.PerspectiveCamera(70, 1, .8, 7000); cam.layers.enable(1);
let rendu, monde, ville, foret, dragon, parts, brasiers, follets, ombres, son = new Son; son.actif = reglages.son === 'oui';
let FOL = [], OMB = [];

// Chemins de feux follets : ils montrent la route sans un mot.
function semerFollets() {
  const L = [], chemin = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); for (let i = 0; i < n; i++) { const p = c.getPointAt((i + .5) / n); p.y = Math.max(p.y, hauteur(p.x, p.z) + 9); L.push({ x: p.x, y: p.y, z: p.z, v: 1, t: 0 }); } };
  chemin([[0, 17, 1090], [0, 15, 945], [0, 9, 840], [0, 11, 700], [0, 20, 590]], 20);
  chemin([[-60, 26, 470], [-190, 22, 430], [-290, 26, 350], [-400, 16, 235], [-520, 16, 118], [-600, 40, 40]], 20);
  chemin([[60, 40, 520], [180, 80, 560], [300, 150, 590], [400, 130, 540], [360, 70, 420]], 14);
  chemin([[-560, 60, 90], [-500, 90, -120], [-620, 120, -300], [-820, 140, -330], [-960, 130, -180], [-880, 135, -40]], 20);
  chemin([[-900, 80, -420], [-760, 30, -600], [-640, 14, -600], [-520, 14, -520], [-330, 60, -400]], 14);
  chemin([[140, 40, 120], ...DEFILE.map(([x, z], i) => [x, 26 + (i % 3) * 14, z])], 30);
  chemin([[680, 180, -230], [820, 230, -300], [800, 300, -430], [650, 340, -400], [660, 345, -290]], 14);
  chemin([[60, 60, 60], [30, 40, -200], [25, 28, -480], [40, 60, -760], [300, 90, -820], [600, 60, -800]], 20);
  return L;
}

async function construire() {
  await souffle(); await preparerMatieres(); await souffle();
  monde = await batirRelief(scene, souffle); ville = await batirVille(scene, monde, souffle);
  const cielMaj = faireCiel(scene, essai && !Q.has('msaa') ? 768 : 1536); faireMer(scene); foret = await planter(scene, monde, ville, souffle); faireAir(scene); await souffle();
  await preparerDragon(); dragon = new Dragon(scene); await souffle(); parts = new Particules(scene); brasiers = faireBrasiers(scene, BRASIERS);
  FOL = semerFollets(); follets = faireFollets(scene, FOL);
  OMB = BRASIERS.slice(1).map((b, i) => ({ b, a: i * 2, p: V(b.x + 30, b.y + 20, b.z), v: V(), vie: 1, mort: 0, c: 0 })); ombres = faireOmbres(scene, OMB.length);
  rendu = new Rendu($('vue'), { capture: essai, msaa: essai && !Q.has('msaa') ? 0 : 4 }); rendu.ciel = cielMaj; peindreCarte(); taille(); await souffle();
}

// ---------- état ----------
const J = { mode: 'titre', cap: Math.PI, tan: 0, roul: 0, vit: 42, flamme: 60, score: 0, chrono: 0, allumes: 0, combo: 0, rase: 0, torii: 0, toriiT: 0, suite: 0, suiteT: 0, choc: 0, touche: 0, ralenti: 1, camera: 0, elan: 0, feu: 0, auto: 0, fini: false, dits: {} };
const etat = BRASIERS.map(() => ({ ok: false, t: 0, chaleur: 0 })), E = { x: 0, y: 0, feu: false, elan: false };
let sil = 0, silT = 0;
function depart(garder) {
  Object.assign(J, { cap: Math.PI, tan: 0, roul: 0, vit: 42, flamme: 60, choc: 0, touche: 0, ralenti: 1, elan: 0, feu: 0, combo: 0, rase: 0, suite: 0 });
  if (!garder) { Object.assign(J, { score: 0, chrono: 0, allumes: 0, fini: false, torii: 0, dits: {} }); etat.forEach((e, i) => { Object.assign(e, { ok: false, t: 0, chaleur: 0 }); U.uBra.value[i].set(BRASIERS[i].x, BRASIERS[i].z, 0, 0); brasiers.regler(i, 0); }); OMB.forEach(o => { o.vie = 1; o.mort = 0; o.p.set(o.b.x + 30, o.b.y + 24, o.b.z); }); FOL.forEach((f, i) => { f.v = 1; follets.regler(i, f.x, f.y, f.z, 1); }); U.uAube.value = 0; U.uOrage.value = 1; }
  dragon.pos.set(0, 17, 1240); orienter(); dragon.placer(dragon.pos, dragon.q); camPos.set(0, 30, 1290); camVise.copy(dragon.pos); majFeux();
}
const eul = new THREE.Euler(0, 0, 0, 'YXZ'); const orienter = () => dragon.q.setFromEuler(eul.set(-J.tan, J.cap, J.roul));

// ---------- commandes ----------
const touches = new Set, ALIAS = { ArrowUp: 'h', KeyW: 'h', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'g', KeyA: 'g', ArrowRight: 'd', KeyD: 'd', Space: 'feu', ShiftLeft: 'elan', ShiftRight: 'elan' };
addEventListener('keydown', e => { const k = ALIAS[e.code]; if (k && J.mode === 'vol') { touches.add(k); e.preventDefault(); } if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') J.mode === 'vol' ? pause() : J.mode === 'pause' ? reprendre() : J.mode === 'cine' && sortirCine(); if (e.code === 'KeyC' && J.mode === 'vol') changerVue(); if (e.code === 'KeyV') J.mode === 'vol' ? entrerCine() : J.mode === 'cine' && sortirCine(); });
addEventListener('keyup', e => touches.delete(ALIAS[e.code])); addEventListener('blur', () => { touches.clear(); lacher(); });
const pointes = new Map; let manche = null;
function lacher() { pointes.clear(); manche = null; $('manche').classList.remove('on'); }
$('mains').addEventListener('pointerdown', e => {
  if (J.mode !== 'vol') return; e.preventDefault(); const b = e.target.closest('button'); try { $('mains').setPointerCapture(e.pointerId); } catch {}
  if (b) { pointes.set(e.pointerId, b.id === 'b-feu' ? 'feu' : 'elan'); return; }
  if (!manche) { manche = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const m = $('manche'); m.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; m.classList.add('on'); m.firstChild.style.transform = ''; }
});
$('mains').addEventListener('pointermove', e => { if (manche?.id !== e.pointerId) return; const R = 58; let x = e.clientX - manche.x, y = e.clientY - manche.y; const l = Math.hypot(x, y); if (l > R) { manche.x += x - x / l * R; manche.y += y - y / l * R; x *= R / l; y *= R / l; $('manche').style.transform = `translate(${manche.x}px,${manche.y}px)`; } manche.dx = x / R; manche.dy = y / R; $('manche').firstChild.style.transform = `translate(${x * .7}px,${y * .7}px)`; });
for (const t of ['pointerup', 'pointercancel']) $('mains').addEventListener(t, e => { pointes.delete(e.pointerId); if (manche?.id === e.pointerId) { manche = null; $('manche').classList.remove('on'); } });
document.addEventListener('contextmenu', e => e.preventDefault()); for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (J.mode !== 'pause') e.preventDefault(); }, { passive: false });
let padAvant = [];
function lireEntrees() {
  const c = v => Math.sign(v) * Math.pow(Math.abs(v), 1.35); let x = (touches.has('d') ? 1 : 0) - (touches.has('g') ? 1 : 0), y = (touches.has('h') ? 1 : 0) - (touches.has('b') ? 1 : 0), feu = touches.has('feu'), elan = touches.has('elan');
  if (manche) { x = c(manche.dx); y = -c(manche.dy); } for (const v of pointes.values()) v === 'feu' ? feu = true : elan = true;
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (p) { const z = v => Math.abs(v) < .14 ? 0 : v; if (z(p.axes[0]) || z(p.axes[1])) { x = z(p.axes[0]); y = -z(p.axes[1]); } feu ||= p.buttons[0]?.pressed || p.buttons[7]?.pressed; elan ||= p.buttons[1]?.pressed || p.buttons[6]?.pressed; if (p.buttons[3]?.pressed && !padAvant[3]) changerVue(); if (p.buttons[9]?.pressed && !padAvant[9]) pause(); padAvant = p.buttons.map(b => b.pressed); }
  E.x = x; E.y = reglages.axe === 'descend' ? -y : y; E.feu = feu; E.elan = elan;
}

// ---------- pilote automatique (titre, ciné) ----------
const but = V(); let etapeA = 0;
const TOUR = [[0, 40, 900], [0, 16, 760], [0, 34, 600], [-130, 70, 470], [-330, 30, 270], [-560, 24, 80], [-560, 90, -260], [-820, 130, -330], [-700, 60, -600], [-340, 50, -420], [30, 34, -480], [200, 50, -260], [430, 50, -250], [560, 44, -300], [650, 60, -430], [760, 90, -680], [560, 120, -820], [250, 100, -300], [330, 160, 330], [180, 90, 900]];
function piloter() {
  const p = dragon.pos; but.set(...TOUR[etapeA % TOUR.length]); if (Math.hypot(but.x - p.x, but.z - p.z) < 62) etapeA++;
  const vise = (x, z) => { let d = Math.atan2(x, z) - J.cap; return Math.atan2(Math.sin(d), Math.cos(d)); }; let d = vise(but.x - p.x, but.z - p.z), haut = but.y;
  const sonde = a => { let m = 0; for (const l of [35, 70, 110, 150]) { const h = hauteur(p.x + Math.sin(J.cap + a) * l, p.z + Math.cos(J.cap + a) * l); if (h > p.y - 10) m = Math.max(m, (170 - l) / 100 * Math.min(1, (h - p.y + 14) / 20)); } return m; };
  const f = Math.max(sonde(0), sonde(.12), sonde(-.12)); if (f > 0) { const g = sonde(.55), r = sonde(-.55); d = (g < r ? .9 : -.9) * f * 1.6; if (g > .3 && r > .3) haut = p.y + 80; }
  for (const l of [20, 60, 100]) haut = Math.max(haut, Math.min(p.y + 40, hauteur(p.x + Math.sin(J.cap) * l, p.z + Math.cos(J.cap) * l) + 14));
  E.x = serre(-d * 1.5, -1, 1); E.y = serre((haut - p.y) / 45, -.7, .8); E.feu = false; E.elan = false;
}
function trouverEtape() { let m = 1e9; TOUR.forEach((t, i) => { const d = Math.hypot(t[0] - dragon.pos.x, t[2] - dragon.pos.z); if (d < m) { m = d; etapeA = i + 1; } }); }

// ---------- vol ----------
const F = V(), av = V(), bouche = V(), dirFeu = V(), T1 = V(), T2 = V(), T3 = V();
function voler(dt) {
  const p = dragon.pos; av.copy(p); const jeu = J.mode === 'vol';
  const elan = E.elan && J.flamme > 1; J.elan = mel(J.elan, elan ? 1 : 0, 1 - Math.exp(-dt * (elan ? 5 : 2.2)));
  J.vit = mel(J.vit, 41 + J.elan * 43 - J.tan * 11, 1 - Math.exp(-dt * 1.7));
  let ex = E.x; const r = Math.hypot(p.x, p.z); if (r > 1430) { let d = Math.atan2(-p.x, -p.z) - J.cap; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = lisse(1430, 1560, r); ex = mel(ex, serre(-d * 2, -1, 1), k); if (jeu && k > .4) dire('Le vent te ramène vers la baie.', 2); }
  J.roul = mel(J.roul, ex * .95, 1 - Math.exp(-dt * 4.2)); J.cap -= J.roul * (1.28 - J.elan * .28) * dt;
  let ty = E.y * .92; const sol = hauteur(p.x, p.z), bas = Math.max(0, sol) ; if (p.y < 9 && ty < 0) ty *= serre((p.y - 2.6) / 6.4, 0, 1); if (p.y > 400) ty = Math.min(ty, (430 - p.y) / 60);
  J.tan = mel(J.tan, ty, 1 - Math.exp(-dt * 3.6)); orienter(); F.set(0, 0, 1).applyQuaternion(dragon.q); p.addScaledVector(F, J.vit * dt); if (p.y < 2.4) { p.y = 2.4; J.tan = Math.max(J.tan, 0); }
  heurter(p, dt);
}
function heurter(p, dt) {
  let hx = 0, hz = 0, hy = 0; const h = hauteur(p.x, p.z);
  if (h > p.y - 2.2) {
    if (h - p.y < 5) { hy = 1; p.y = h + 2.2; } // on glisse par-dessus
    else { const e = 6, gx = hauteur(p.x + e, p.z) - hauteur(p.x - e, p.z), gz = hauteur(p.x, p.z + e) - hauteur(p.x, p.z - e), l = Math.hypot(gx, gz) || 1; hx = -gx / l; hz = -gz / l; for (let i = 0; i < 14 && hauteur(p.x, p.z) > p.y - 2; i++) { p.x += hx * 1.6; p.z += hz * 1.6; } }
  }
  for (const c of monde.capsules) { const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, R = c.r + 1.7, d2 = dx * dx + dy * dy + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) || 1; p.x = c.x + dx / d * R; p.y = c.y + dy / d * R; p.z = c.z + dz / d * R; hx += dx / d; hz += dz / d; if (Math.hypot(hx, hz) < .3) hy = 1; } }
  if (hx || hz) { const s = Math.sin(J.cap), c = Math.cos(J.cap), n = Math.hypot(hx, hz) || 1, pr = (s * hx + c * hz) / n; if (pr < -.05) { let nx = s - hx / n * pr * 1.35, nz = c - hz / n * pr * 1.35; let d = Math.atan2(nx, nz) - J.cap; J.cap += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14); } if (pr < -.35 && J.choc < .15) blesser(12, -pr); }
  else if (hy && J.tan < 0) J.tan *= .5;
}
function blesser(n, f = 1) { J.choc = Math.min(1.2, .5 + f * .6); J.combo = 0; if (J.mode !== 'vol') return; J.flamme = Math.max(0, J.flamme - n); J.touche = 1; son.choc(); for (let i = 0; i < 14; i++) parts.jet(2, dragon.pos.x, dragon.pos.y, dragon.pos.z, (Math.random() - .5) * 40, Math.random() * 22, (Math.random() - .5) * 40, .8 + Math.random(), .5); }

// ---------- règles ----------
const marquer = n => { J.score += Math.round(n); }; let bravoT = 0;
function bravo(t) { const b = $('bravo'); b.textContent = t; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
let direT = 0; function dire(t, d = 5) { $('dire').textContent = t; $('dire').classList.add('on'); direT = d; } const direUne = (k, t, d) => { if (!J.dits[k]) { J.dits[k] = 1; dire(t, d); } };
function majFeux() { $('feux').innerHTML = etat.map(e => `<i class="${e.ok ? 'ok' : ''}"></i>`).join(''); }

function regles(dt) {
  const p = dragon.pos, t = U.uTemps.value; if (J.allumes < NB_BRASIERS) J.chrono += dt;
  // follets
  J.suiteT -= dt; if (J.suiteT < 0) J.suite = 0;
  for (let i = 0; i < FOL.length; i++) { const f = FOL[i]; if (f.v <= 0) { f.t -= dt; if (f.t < 0) { f.v = 1; f.X = undefined; follets.regler(i, f.x, f.y, f.z, 1); } continue; } const X = f.X ?? f.x, Y = f.Y ?? f.y, Z = f.X === undefined ? f.z : f.Z, dx = p.x - X, dy = p.y - Y, dz = p.z - Z, d = Math.hypot(dx, dy, dz);
    if (d < 6) { f.v = 0; f.t = 45; follets.regler(i, 0, -99, 0, 0); J.flamme = Math.min(100, J.flamme + 9); J.suite++; J.suiteT = 2.2; marquer(10 * Math.min(J.suite, 10)); son.follet(J.suite); for (let k = 0; k < 5; k++) parts.jet(2, X, Y, Z, F.x * 30 + (Math.random() - .5) * 26, (Math.random() - .5) * 26, F.z * 30 + (Math.random() - .5) * 26, .7, .55); }
    else if (d < 19) { const k = Math.min(1, dt * (30 - d) * .55); f.X = X + dx * k; f.Y = Y + dy * k; f.Z = Z + dz * k; follets.regler(i, f.X, f.Y, f.Z, 1); } else if (f.X !== undefined) { f.X = undefined; follets.regler(i, f.x, f.y, f.z, 1); } }
  // torii traversés
  J.toriiT -= dt; for (const o of ville.toriis) { const c = Math.cos(o.a), s = Math.sin(o.a), n = q => (q.x - o.x) * s + (q.z - o.z) * c, a = n(av), b = n(p); if (a * b < 0 && Math.abs((p.x - o.x) * c - (p.z - o.z) * s) < 12 * o.s && p.y < o.y + 24 * o.s) { J.torii = J.toriiT > 0 ? J.torii + 1 : 1; J.toriiT = 7; marquer(100 * J.torii); J.flamme = Math.min(100, J.flamme + 6); son.torii(J.torii); bravo(J.torii > 1 ? 'Torii ×' + J.torii : 'Torii'); } }
  // frôlement : raser l'eau ou la roche à pleine vitesse
  const c = Math.cos(J.cap), s = Math.sin(J.cap); let pres = p.y < 6.5 ? 1 : 0; for (const k of [-9, 9]) if (hauteur(p.x + c * k, p.z - s * k) > p.y) pres = 1; if (hauteur(p.x, p.z) > p.y - 9 && hauteur(p.x, p.z) > 0) pres = 1;
  if (pres && J.vit > 36) { J.rase = Math.min(1.2, J.rase + dt * 3); J.combo += dt * (1 + J.elan); J.flamme = Math.min(100, J.flamme + dt * 3.2); if (J.combo > 1.2 && Math.floor(J.combo * 1.25) !== Math.floor((J.combo - dt * (1 + J.elan)) * 1.25)) { marquer(15 * Math.floor(J.combo * 1.25)); if (bravoT <= 0) { bravo('Frôlement ' + Math.floor(J.combo * 10)); bravoT = 1; } } } else { J.rase -= dt * 1.6; if (J.rase <= 0) { J.rase = 0; J.combo = 0; } } bravoT -= dt;
  // souffle
  const feu = E.feu && J.flamme > .5; J.feu = mel(J.feu, feu ? 1 : 0, 1 - Math.exp(-dt * 12)); J.flamme = serre(J.flamme - dt * (feu ? 17 : 0) - dt * (E.elan && J.elan > .2 ? 9 : 0) + (J.flamme < 35 && !feu && !E.elan ? dt * 3.5 : 0), 0, 100);
  dragon.bouche(bouche); dirFeu.copy(F); let proche = null, pd = 1e9; const cibler = (q, y, port) => { T1.set(q.x, y, q.z).sub(bouche); const d = T1.length(), a = T1.normalize().dot(F); if (d < port && a > .62 && d / a < pd) { pd = d / a; proche = T1.clone(); } };
  BRASIERS.forEach((b, i) => etat[i].ok || cibler(b, b.y + 12, 85)); OMB.forEach(o => o.vie > 0 && cibler(o.p, o.p.y, 80)); if (proche) dirFeu.lerp(proche, .88).normalize();
  $('b-feu').classList.toggle('appel', !!proche && !feu && J.flamme > 5);
  if (feu) {
    for (let i = 0, n = dt * 95; i < n; i++) if (n - i > Math.random()) { const e = .085, k = 88 + Math.random() * 26; parts.jet(0, bouche.x, bouche.y, bouche.z, (dirFeu.x + (Math.random() - .5) * e * 2) * k + F.x * J.vit, (dirFeu.y + (Math.random() - .5) * e * 2) * k + F.y * J.vit, (dirFeu.z + (Math.random() - .5) * e * 2) * k + F.z * J.vit, .5 + Math.random() * .4, 4.2 + Math.random() * 4.6); }
    if (Math.random() < dt * 40) parts.jet(2, bouche.x, bouche.y, bouche.z, dirFeu.x * 90 + (Math.random() - .5) * 30, dirFeu.y * 90 + Math.random() * 20, dirFeu.z * 90 + (Math.random() - .5) * 30, 1.6, .45);
    const touche = (q, y, port, an) => { T1.set(q.x, y, q.z).sub(bouche); const d = T1.length(); return d < port && T1.dot(dirFeu) / d > an; };
    BRASIERS.forEach((b, i) => { const e = etat[i]; if (!e.ok && touche(b, b.y + 12, 78, .95)) { e.chaleur += dt; if (e.chaleur > .55) embraser(i); } });
    for (const o of OMB) if (o.vie > 0 && touche(o.p, o.p.y, 74, .94)) { o.vie -= dt * 2.6; if (o.vie <= 0) { o.mort = 1; marquer(250); J.flamme = Math.min(100, J.flamme + 22); bravo('Ombre dissipée'); son.bruite(300, 3000, 1.2, .8); for (let k = 0; k < 26; k++) parts.jet(k % 3 ? 3 : 2, o.p.x, o.p.y, o.p.z, (Math.random() - .5) * 60, (Math.random() - .3) * 50, (Math.random() - .5) * 60, 1.2 + Math.random(), k % 3 ? 5 : .8); } }
  } else etat.forEach(e => e.chaleur = Math.max(0, e.chaleur - dt * .3));
  // aide au fil du vol
  if (J.chrono > 1.2) direUne('a', tactile ? 'Glisse ton pouce à gauche pour voler. Suis les feux follets.' : 'Flèches ou ZQSD pour voler. Suis les feux follets.', 7);
  if (!etat[0].ok && dist(BRASIERS[0]) < 170) direUne('b', tactile ? 'Un brasier éteint. Vise-le et maintiens Souffle.' : 'Un brasier éteint. Vise-le et maintiens Espace.', 7);
  if (J.allumes === 1 && etat[0].t > 6) direUne('c', tactile ? 'Encore huit. Élan pour filer, les losanges bleus te guident.' : 'Encore huit. Maj pour filer, les losanges bleus te guident.', 6); if (J.flamme < 12) direUne('d', 'Ta flamme baisse. Cueille des follets ou rase l’eau pour la raviver.', 6);
}
const dist = b => Math.hypot(b.x - dragon.pos.x, b.y + 12 - dragon.pos.y, b.z - dragon.pos.z);
function embraser(i, muet) {
  const e = etat[i], b = BRASIERS[i]; if (e.ok) return; e.ok = true; e.t = 0; J.allumes++; majFeux(); if (muet) { e.t = 60; return; }
  $('dire').classList.remove('on'); marquer(1000); J.flamme = 100; J.ralenti = .32; J.choc = .7; son.embrase(); bravo(b.nom); for (let k = 0; k < 90; k++) { const a = Math.random() * 6.28, r = Math.random(); parts.jet(k % 3 ? 2 : 0, b.x, b.y + 13, b.z, Math.cos(a) * r * 34, 16 + Math.random() * 52, Math.sin(a) * r * 34, 1.4 + Math.random() * 1.8, k % 3 ? .8 : 9); }
  if (J.allumes === 5) dire('L’orage recule. Tu as rallumé la moitié de la baie.', 5); if (J.allumes === NB_BRASIERS) setTimeout(finir, 4200);
}
function finir() { if (J.fini) return; J.fini = true; const m = garde.lire('record', null), r = { s: J.score, t: Math.round(J.chrono) }, mieux = !m || r.s > m.s; if (mieux) garde.ecrire('record', r); $('bilan').textContent = `Les neuf brasiers brûlent. ${r.s.toLocaleString('fr-FR')} points en ${duree(r.t)}. ${mieux ? (m ? 'C’est ton nouveau record.' : 'C’est ton premier record.') : `Ton record : ${m.s.toLocaleString('fr-FR')} points.`}`; J.mode = 'fin'; corps.classList.remove('vol'); lacher();
  $('voile').style.cssText = 'transition:none;opacity:1'; J.cap = Math.PI; J.tan = J.roul = 0; dragon.pos.set(-20, 74, 1010); orienter(); dragon.placer(dragon.pos, dragon.q); etapeA = 1; TOUR[0][1] = 70; TOUR[1][1] = 62; TOUR[2][1] = 90; planCine = 2; planT = 0; setTimeout(() => { $('voile').style.cssText = 'transition:opacity 2s;opacity:0'; $('fin').hidden = false; }, 500); }
const duree = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;

const oM = new THREE.Object3D;
function ombresMaj(dt) {
  const p = dragon.pos, jeu = J.mode === 'vol', t = U.uTemps.value;
  OMB.forEach((o, i) => { if (o.vie <= 0) { oM.scale.setScalar(.0001); oM.position.set(0, -500, 0); oM.updateMatrix(); ombres.setMatrixAt(i, oM.matrix); return; }
    const gardee = !etat[i + 1].ok; T1.copy(p).sub(o.p); const d = T1.length(); o.c -= dt; o.a += dt * .55; const chasse = jeu && d < 190 && o.c <= 0; if (chasse && !o.vu) { o.vu = 1; son.ombre(); direUne('o', tactile ? 'Une ombre ! Souffle sur son masque avant qu’elle ne vole ta flamme.' : 'Une ombre ! Souffle sur son masque avant qu’elle ne vole ta flamme.', 6); } if (d > 260) o.vu = 0;
    T2.set(o.b.x + Math.cos(o.a) * 34 - o.p.x, o.b.y + 24 + Math.sin(t * .9 + i) * 6 - o.p.y, o.b.z + Math.sin(o.a) * 34 - o.p.z); if (chasse) T2.copy(T1).addScaledVector(F, d * .35); const vm = chasse ? 38 : 24; T2.normalize().multiplyScalar(vm); if (!gardee && !chasse) T2.y = 14; o.v.lerp(T2, 1 - Math.exp(-dt * 1.6)); o.p.addScaledVector(o.v, dt); o.p.y = Math.max(o.p.y, Math.max(0, hauteur(o.p.x, o.p.z)) + 6);
    if (jeu && d < 7.5 && o.c <= 0) { o.c = 5; blesser(20, .8); o.v.addScaledVector(T1.normalize(), -90); }
    oM.position.copy(o.p); oM.scale.setScalar(1.25 * (.7 + .3 * o.vie)); oM.lookAt(d < 260 ? p : T1.copy(o.p).add(o.v)); oM.rotateZ(Math.sin(t * 2.2 + i) * .16); oM.updateMatrix(); ombres.setMatrixAt(i, oM.matrix);
    if (o.p.distanceTo(cam.position) < 420 && Math.random() < dt * 26) { T2.set(0, 0, -1.6).applyQuaternion(oM.quaternion); parts.jet(3, o.p.x + T2.x + (Math.random() - .5) * 2, o.p.y + T2.y + (Math.random() - .5) * 3, o.p.z + T2.z + (Math.random() - .5) * 2, T2.x * 5 + (Math.random() - .5) * 5, (Math.random() - .6) * 5, T2.z * 5 + (Math.random() - .5) * 5, 1.1 + Math.random() * .7, 3.6 + Math.random() * 2.6); } });
  ombres.instanceMatrix.needsUpdate = true;
}

// ---------- monde vivant ----------
let prochainEclair = 6, eclair = 0;
function ambianceMaj(dt, vrai) {
  U.uTemps.value += dt; etat.forEach((e, i) => { if (!e.ok) return; e.t += dt; const a = serre(e.t / 5.5, 0, 1); U.uBra.value[i].set(BRASIERS[i].x, BRASIERS[i].z, 20 + 430 * (1 - Math.pow(1 - a, 2.2)), Math.max(.001, a)); brasiers.regler(i, serre(e.t / .8, 0, 1)); });
  const n = J.allumes / NB_BRASIERS, k = 1 - Math.exp(-dt * .35); U.uAube.value = mel(U.uAube.value, Math.pow(n, 1.7), k); U.uOrage.value = mel(U.uOrage.value, serre(1 - n * 1.35, 0, 1), k);
  prochainEclair -= dt; if (prochainEclair < 0 && U.uOrage.value > .35) { eclair = .75; prochainEclair = 9 + Math.random() * 14; setTimeout(() => J.mode === 'vol' && son.tonnerre(), 900 + Math.random() * 900); } eclair = Math.max(0, eclair - dt * 2.1); U.uEclair.value = eclair * (Math.sin(eclair * 40) > -.3 ? 1 : .35);
  // sillage et embruns
  const p = dragon.pos; const S = REFLET.uSillage.value; for (const w of S) if (w.w > 0) { w.z += dt * 7.5; w.w -= dt * .42; } silT -= dt;
  if (p.y < 8 && hauteur(p.x, p.z) < 0 && J.mode !== 'pause') { const f = 1 - p.y / 8; if (silT <= 0) { silT = .22; S[sil++ % 12].set(p.x, p.z, 1.2, .55 + f * .6); } for (let i = 0, m = dt * 75 * f; i < m; i++) if (m - i > Math.random()) { const j = Math.random() * 14 | 0, q = dragon.pts[j]; if (q.y > 7) continue; const c = Math.cos(J.cap), s = Math.sin(J.cap), l = Math.random() < .5 ? -1 : 1; parts.jet(1, q.x + c * l * 1.4, .3, q.z - s * l * 1.4, c * l * (7 + Math.random() * 12) + F.x * J.vit * .35, 8 + Math.random() * 13, -s * l * (7 + Math.random() * 12) + F.z * J.vit * .35, .9 + Math.random() * .7, 2 + Math.random() * 2.6); } }
  for (const c of monde.chutes) if (Math.random() < dt * 9 && Math.hypot(c.pied[0] - cam.position.x, c.pied[2] - cam.position.z) < 460) parts.jet(1, c.pied[0] + (Math.random() - .5) * c.larg * 2, c.pied[1] + 1, c.pied[2] + (Math.random() - .5) * c.larg * 2, (Math.random() - .5) * 14, 9 + Math.random() * 10, (Math.random() - .5) * 14, 2.2, 9 + Math.random() * 6);
  dragon.u.uBraise.value = mel(dragon.u.uBraise.value, .15 + J.flamme / 100 * .95, .05); dragon.u.uCharge.value = J.feu; dragon.u.uTouche.value = J.touche = Math.max(0, J.touche - dt * 2.2); dragon.ouvert = mel(dragon.ouvert, J.feu, 1 - Math.exp(-dt * 14));
  dragon.bouche(bouche); U.uFeu.value.set(bouche.x + F.x * 10, bouche.y + F.y * 10, bouche.z + F.z * 10, J.feu * (1.9 + Math.random() * .7) + .10);
}

// ---------- caméra ----------
const camPos = V(0, 40, 1290), camVise = V(), camHaut = V(0, 1, 0); let fov = 70, planCine = 0, planT = 0, planA = 0;
function camera(dt) {
  const p = dragon.pos, portrait = innerHeight > innerWidth, k = v => 1 - Math.exp(-dt * v); let tf = portrait ? 80 : 66;
  if (J.mode === 'vol' || J.mode === 'pause') {
    if (J.camera === 0 || J.camera === 1) {
      const D = J.camera ? 13.5 : portrait ? 31 : 27, H = J.camera ? 5.4 : portrait ? 11.5 : 9.4; T1.set(Math.sin(J.cap), Math.sin(J.tan) * .82, Math.cos(J.cap)).normalize(); T2.copy(p).addScaledVector(T1, -D * (1 + J.elan * .10)); T2.y += H; camPos.lerp(T2, k(J.camera ? 9 : 5.6)); T2.copy(p).addScaledVector(T1, 20); T2.y += J.camera ? 3.4 : 2.2; camVise.lerp(T2, k(11)); camHaut.set(Math.cos(J.cap) * J.roul * -.0, 1, 0); camHaut.set(-Math.cos(J.cap) * J.roul * .30, 1, Math.sin(J.cap) * J.roul * .30).normalize(); camPos.y = Math.max(camPos.y, Math.max(1.6, hauteur(camPos.x, camPos.z) + 2)); }
    else { T1.set(0, 2.15, -1.6).applyQuaternion(dragon.q).add(p); T1.addScaledVector(F, 1.5); camPos.copy(T1); T2.set(0, 1.4, 40).applyQuaternion(dragon.q).add(p); camVise.copy(T2); camHaut.set(0, 1, 0).applyQuaternion(dragon.q); tf += 8; }
    tf += J.elan * 15 - J.feu * 3;
  } else { // plans de cinéma : on change d'axe toutes les quelques secondes
    planT -= dt; if (planT <= 0) { planT = 8.5; if (J.mode === 'fin') planCine = 2; planA = Math.random() * 6.28; planCine = J.mode === 'titre' && planCine === 0 ? 1 : planCine + 1; const m = planCine % 5; if (m === 2 || m === 0) { T1.copy(p).addScaledVector(F, 120); camPos.set(T1.x + Math.cos(J.cap) * 26, Math.max(p.y + 6, 5), T1.z - Math.sin(J.cap) * 26); camPos.y = Math.max(camPos.y, hauteur(camPos.x, camPos.z) + 5); } else placerCine(1); }
    const m = planCine % 5; if (m === 2 || m === 0) tf = mel(portrait ? 58 : 44, portrait ? 40 : 26, lisse(20, 150, camPos.distanceTo(p))); else placerCine(k(3)); camVise.lerp(T2.copy(p).addScaledVector(F, m === 3 ? 10 : portrait ? -1 : -7).add(T3.set(0, J.mode === 'cine' ? 0 : portrait ? -9 : -3, 0)), planT > 8.4 ? 1 : k(9));  camHaut.set(0, 1, 0);
  }
  function placerCine(q) { const m = planCine % 5, a = J.cap + (m === 1 ? .62 + (8.5 - planT) * .07 : m === 3 ? 3.5 - (8.5 - planT) * .06 : -1.15 + (8.5 - planT) * .06), D = (m === 3 ? (J.mode === 'fin' ? 46 : 34) : 25) * (portrait ? 1.35 : 1); T1.set(p.x + Math.sin(a) * D, p.y + (m === 1 ? 1.5 : m === 3 ? (J.mode === 'fin' ? 19 : 11) : 5), p.z + Math.cos(a) * D); T1.y = Math.max(T1.y, hauteur(T1.x, T1.z) + 4, 2); q >= 1 ? camPos.copy(T1) : camPos.lerp(T1, q); }
  J.choc = Math.max(0, J.choc - dt * 1.7); const c = J.choc * J.choc, t = U.uTemps.value * 38; cam.position.copy(camPos); cam.position.x += Math.sin(t * 1.1) * c * .9; cam.position.y += Math.sin(t * 1.37 + 2) * c * .9; cam.up.copy(camHaut); cam.lookAt(T2.copy(camVise)); fov = mel(fov, tf, planT > 8.4 && J.mode !== 'vol' ? 1 : k(4)); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  AIR.uVent.value.copy(F).multiplyScalar(J.vit * (J.mode === 'vol' ? 1 : .2));
}

// ---------- interface ----------
let fondCarte;
function peindreCarte() { const N = 264, c = fondCarte = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const h = grille[(y / N * NG | 0) * NG + (x / N * NG | 0)], h2 = grille[Math.max(0, (y / N * NG | 0) - 3) * NG + Math.max(0, (x / N * NG | 0) - 3)], i = (y * N + x) * 4, s = serre((h - h2) / 90 + .5, 0, 1), r = h > .5; im.data.set(r ? [58 + s * 110, 72 + s * 96, 84 + s * 70, 255] : [16, 34, 52, 235], i); } g.putImageData(im, 0, 0); }
let hudT = 0; const vus = {}; const texte = (id, v) => { if (vus[id] !== v) { vus[id] = v; $(id).textContent = v; } };
function interfaceMaj(dt) {
  if ((direT -= dt) < 0) $('dire').classList.remove('on'); texte('score', J.score.toLocaleString('fr-FR')); texte('chrono', duree(J.chrono)); $('arc').style.strokeDashoffset = (100 - J.flamme).toFixed(1); $('b-feu').classList.toggle('vide', J.flamme < 18); $('b-feu').classList.toggle('on', E.feu); $('b-elan').classList.toggle('on', E.elan);
  let m = null, md = 1e9; BRASIERS.forEach((b, i) => { if (!etat[i].ok) { const d = dist(b); if (d < md) { md = d; m = b; } } }); const c = $('cible');
  if (!m || md < 45) c.style.opacity = 0; else { T1.set(m.x, m.y + 22, m.z); const w = innerWidth, h = innerHeight; T2.copy(T1).applyMatrix4(cam.matrixWorldInverse); const der = T2.z > 0; T1.project(cam); let x = (T1.x * .5 + .5) * w, y = (-T1.y * .5 + .5) * h; const mx = 96, hb = 104, bb = tactile ? 210 : 90; let bord = der || x < mx || x > w - mx || y < hb || y > h - bb; if (bord) { let dx = x - w / 2, dy = y - h / 2; if (der) { dx = -dx; dy = Math.abs(dy) * .3; } const s = Math.min((w / 2 - mx) / Math.abs(dx || 1), (dy > 0 ? h / 2 - bb : h / 2 - hb) / Math.abs(dy || 1)); x = w / 2 + dx * s; y = h / 2 + dy * s; c.style.setProperty('--a', Math.atan2(dy, dx) + Math.PI / 4 + 'rad'); } if (x > w - 190 && y < 268) { y = 268; bord = true; } c.classList.toggle('bord', bord); c.style.opacity = 1; c.style.transform = `translate(${x | 0}px,${y | 0}px)`; const l = c.lastChild, s = `${m.nom} ${Math.round(md / 10) * 10} m`; if (l.textContent !== s) l.textContent = s; }
  if ((hudT -= dt) < 0) { hudT = .08; const g = $('carte').getContext('2d'), N = 264, z = 1.9, P = v => (v / TAILLE + .5) * N * z, px = P(dragon.pos.x), pz = P(dragon.pos.z); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#102234'; g.fillRect(0, 0, N, N); g.translate(N / 2, N / 2); g.rotate(J.cap - Math.PI); g.translate(-px, -pz); g.drawImage(fondCarte, 0, 0, N * z, N * z); BRASIERS.forEach((b, i) => { let x = P(b.x) - px, y = P(b.z) - pz; const l = Math.hypot(x, y), R = N / 2 - 16; if (l > R) { x *= R / l; y *= R / l; } g.fillStyle = etat[i].ok ? '#ffb04a' : '#8fd4ff'; g.beginPath(); g.arc(px + x, pz + y, etat[i].ok ? 8 : 10, 0, 7); g.fill(); g.strokeStyle = '#0b1420'; g.lineWidth = 3; g.stroke(); }); g.setTransform(1, 0, 0, 1, N / 2, N / 2); g.fillStyle = '#ff5a1f'; g.strokeStyle = '#f7ead0'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 6); g.lineTo(-12, 13); g.closePath(); g.stroke(); g.fill(); }
}
$('manche').innerHTML = '<i></i>';
function changerVue() { J.camera = (J.camera + 1) % 3; bravo(['Poursuite', 'Rapprochée', 'Entre les cornes'][J.camera]); }
function lancer() { son.demarrer(); $('titre').hidden = true; corps.classList.add('vol'); depart(); J.mode = 'vol'; J.camera = 0; }
function pause() { if (J.mode !== 'vol') return; J.mode = 'pause'; $('pause').hidden = false; corps.classList.remove('vol'); son.pause(true); touches.clear(); lacher(); }
function reprendre() { $('pause').hidden = true; J.mode = 'vol'; corps.classList.add('vol'); son.pause(false); derniere = 0; }
let retour = 'vol'; function entrerCine(de = 'vol') { retour = de; J.mode = 'cine'; $('pause').hidden = true; $('titre').hidden = true; corps.classList.remove('vol'); son.demarrer(); son.pause(false); planT = 0; planCine = 0; trouverEtape(); lacher(); touches.clear(); }
function sortirCine() { if (retour === 'titre') { J.mode = 'titre'; $('titre').hidden = false; son.pause(true); } else { J.mode = 'vol'; corps.classList.add('vol'); } }
$('jouer').onclick = lancer; $('spectacle').onclick = () => entrerCine('titre'); $('b-pause').onclick = pause; $('b-cam').onclick = changerVue; $('reprendre').onclick = reprendre; $('cine').onclick = () => entrerCine(); $('recommencer').onclick = () => { depart(); reprendre(); }; $('continuer').onclick = () => { $('fin').hidden = true; J.mode = 'vol'; corps.classList.add('vol'); }; $('rejouer').onclick = () => { $('fin').hidden = true; depart(); J.mode = 'vol'; corps.classList.add('vol'); };
$('vue').addEventListener('pointerup', () => J.mode === 'cine' && planT < 8 && sortirCine());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (J.mode === 'vol') pause(); else son.pause(true); } });
document.querySelector('.touches').innerHTML = (tactile ? [['Pouce gauche', 'diriger'], ['Souffle', 'cracher le feu'], ['Élan', 'accélérer'], ['Appareil photo', 'changer de vue'], ['Mode ciné', 'le dragon vole seul ; touche l’écran pour revenir']] : [['Flèches, ZQSD', 'diriger'], ['Espace', 'cracher le feu'], ['Maj', 'accélérer'], ['C', 'changer de vue'], ['V', 'mode ciné, l’interface disparaît'], ['Manette', 'stick, A, B']]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
for (const k of ['image', 'son', 'axe']) { const d = $('r-' + k), m = () => d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === reglages[k])); d.onclick = e => { const v = e.target.dataset.v; if (!v) return; reglages[k] = v; garde.ecrire('reglages', reglages); m(); if (k === 'son') son.couper(v === 'non'); if (k === 'image') { niveau = v === 'belle' ? 0 : v === 'legere' ? 4 : 1; appliquer(); } }; m(); }

// ---------- image adaptative ----------
const NIVEAUX = [{ ech: 1, reflet: .5, ombre: 1 }, { ech: .85, reflet: .42, ombre: 1 }, { ech: .74, reflet: .34, ombre: .75 }, { ech: .62, reflet: .28, ombre: .75 }, { ech: .5, reflet: .24, ombre: .5 }];
let niveau = reglages.image === 'belle' ? 0 : reglages.image === 'legere' ? 4 : 1, cumul = 0, nb = 0, monte = 0;
function taille() { if (!rendu) return; rendu.taille(innerWidth, innerHeight, devicePixelRatio || 1); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
function appliquer() { if (!rendu) return; const n = NIVEAUX[niveau]; rendu.q.ech = n.ech; rendu.q.reflet = n.reflet; rendu.q.ombre = n.ombre; taille(); }
addEventListener('resize', taille); addEventListener('orientationchange', () => setTimeout(taille, 250));
function mesurer(ms) { if (reglages.image !== 'auto' || essai || ms > 1500) return; cumul += ms; if (++nb < (niveau > 2 ? 75 : 45)) return; const m = cumul / nb; cumul = nb = 0; if (m > 20.5 && niveau < 4) { niveau = Math.min(4, niveau + (m > 34 ? 2 : 1)); monte = -8; appliquer(); } else if (m < 17.4 && niveau > 0) { if (++monte > 4) { niveau--; monte = -6; appliquer(); } } else monte = Math.min(monte, 0); }

// ---------- boucle ----------
let derniere = 0, lissee = 16.7;
function simuler(dt0) {
  J.ralenti = Math.min(1, J.ralenti + dt0 * .42); let reste = Math.min(dt0, .1) * (J.mode === 'vol' ? J.ralenti : 1);
  if (J.mode === 'vol') lireEntrees(); else piloter();
  while (reste > 1e-5) { const dt = Math.min(reste, 1 / 60); reste -= dt; voler(dt); if (J.mode === 'vol') regles(dt); else J.feu = mel(J.feu, 0, .1); ombresMaj(dt); dragon.maj(dt, J.vit, J.elan); ambianceMaj(dt); if (J.mode === 'fin' && J.allumes < 9) break; }
  camera(Math.min(dt0, .1)); if (J.mode === 'vol') interfaceMaj(dt0);
  son.maj({ vitesse: serre((J.vit - 25) / 60, 0, 1), pluie: U.uOrage.value, feu: J.feu, eau: serre(1 - dragon.pos.y / 8, 0, 1) * (hauteur(dragon.pos.x, dragon.pos.z) < 0 ? 1 : 0), proche: J.rase, allumes: J.allumes });
}
const fuite = new THREE.Vector2;
function dessiner() { parts.maj(); foret.maj(cam.position); T1.copy(camPos).addScaledVector(F, 400).project(cam); fuite.set(serre(T1.x * .5 + .5, .2, .8), serre(T1.y * .5 + .5, .2, .8)); rendu.image(scene, cam, { t: U.uTemps.value % 10, vitesse: J.mode === 'vol' ? J.elan : 0, choc: J.choc, fuite }); }
function boucle(t) { requestAnimationFrame(boucle); if (J.mode === 'pause' || document.hidden) { derniere = 0; return; } const ms = derniere ? t - derniere : 16; derniere = t; mesurer(ms); lissee = Math.abs(ms - lissee) > 12 ? ms : lissee + (ms - lissee) * .18; simuler(Math.min(lissee, 100) / 1000); // le temps du jeu ignore la gigue de l’horloge
  dessiner(); }

// Avant le premier envol : tout compiler et tout envoyer à la carte graphique, pour qu’aucune image ne trébuche ensuite.
function chauffer() {
  const T = [], w = rendu.scene; scene.traverse(m => { if (m.isMesh) { T.push([m, m.frustumCulled, m.layers.mask, m.visible, m.isInstancedMesh ? m.count : 0]); m.frustumCulled = false; m.visible = true; m.layers.mask = m.material.userData.ombre ? 31 : m.layers.mask & 1 ? 7 : 2; if (m.isInstancedMesh && !m.count) m.count = 1; } });
  const W = innerWidth, H = innerHeight; rendu.taille(64, 64, 1); rendu.image(scene, cam, {}); for (const [m, f, l, v, n] of T) { m.frustumCulled = f; m.layers.mask = l; m.visible = v; if (m.isInstancedMesh) m.count = n; } rendu.neuf = true; appliquer();
}
construire().then(() => {
  depart(); trouverEtape(); etapeA = 0; appliquer();
  const demarrer = d => { if (d?.ok) { d.ok.forEach((v, i) => v && embraser(i, true)); Object.assign(J, { score: d.score, chrono: d.chrono, dits: d.dits || {} }); } };
  simuler(.016); chauffer(); dessiner(); $('barre').style.transform = 'scaleX(1)'; $('jouer').disabled = false; $('jouer').firstChild.textContent = 'Prendre son envol'; $('spectacle').hidden = false; corps.classList.remove('charge');
  const h = window.claude?.hot; h?.snapshot?.(() => ({ ok: etat.map(e => e.ok), score: J.score, chrono: J.chrono, dits: J.dits })); const reprise = d => { if (d?.ok?.some(Boolean)) { const l = lancer; $('jouer').onclick = () => { l(); demarrer(d); }; } }; h?.ready ? h.ready(reprise) : reprise(h?.data);
  if (essai) window.B = { J, E, U, dragon, cam, etat, BRASIERS, OMB, FOL, scene, rendu, lancer, embraser, simuler, dessiner, depart, touches, camPos, orienter, hauteur, entrerCine, changerVue, son, finir }; else requestAnimationFrame(boucle);
}).catch(e => { console.error(e); const p = $('panne'); p.hidden = false; p.textContent = 'Le jeu n’a pas pu démarrer : il lui faut un navigateur récent avec WebGL 2.'; });
$('vue').addEventListener('webglcontextlost', e => { e.preventDefault(); const p = $('panne'); p.hidden = false; p.textContent = 'L’image s’est arrêtée. Recharge la page pour repartir.'; });
