import { THREE, U, lireBin, Image as Final } from './moteur.js';
import { batir } from './salle.js';
import { Foule } from './foule.js';
import * as Son from './son.js';
import { Partie, MAX, prenom } from './partie.js';
import { Proie, TOTAL } from './proie.js';
import { Effets } from './effets.js';
import { TETES, COUL } from './foule.js';
import { nettoyer, dansClaude, possible, clair } from './reseau.js';
const $ = i => document.getElementById(i), serre = (x, a, b) => Math.min(b, Math.max(a, x)), al = (a, b, t) => a + (b - a) * t;
const P = new URLSearchParams(location.search), tactile = matchMedia('(pointer:coarse)').matches;
const R = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: false, powerPreference: 'high-performance', stencil: false }); R.setClearColor(0x020306); R.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .12, 90), fin = new Final(R);
let S, F, on = false, minutes = 52, nuit = 0, tNuit = 0, eclairT = 6, eclairs = [], yaw = 0, tang = .07, dist = 3.3, finesse = tactile ? 1.35 : 1.6, tI = 0, im = 0, somme = 0, nIm = 0;
function cadrer() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, finesse); R.setPixelRatio(d); R.setSize(w, h, false); const W = Math.floor(w * d), H = Math.floor(h * d); fin.taille(W, H); const k = tactile ? .5 : .6;  S?.refSol.taille(W * k, H * k); S?.refMir.taille(W * (tactile ? .55 : .75), H * (tactile ? .55 : .75)); cam.aspect = w / h; cam.fov = w > h ? 56 : 74; cam.updateProjectionMatrix(); if (S) S.poussiere.material.uniforms.h.value = H; }
addEventListener('resize', cadrer);

// ---------- commandes : pouce gauche marche, pouce droit regarde ; ordinateur : ZQSD et souris ----------
const manche = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, oeil = { id: null, x: 0, y: 0 }, T = new Set();
const vue = $('vue'); vue.addEventListener('pointerdown', e => { if (!on) return; vue.setPointerCapture?.(e.pointerId); if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && manche.id === null) { Object.assign(manche, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); $('manche').style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`; } else if (oeil.id === null) Object.assign(oeil, { id: e.pointerId, x: e.clientX, y: e.clientY }); });
vue.addEventListener('pointermove', e => { if (e.pointerId === manche.id) { let x = (e.clientX - manche.ox) / 52, y = (e.clientY - manche.oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } manche.x = x; manche.y = y; $('pouce').style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (e.pointerId === oeil.id) { const k = e.pointerType === 'mouse' ? .0042 : .0062; yaw -= (e.clientX - oeil.x) * k; tang = serre(tang + (e.clientY - oeil.y) * k * .7, -.42, .62); oeil.x = e.clientX; oeil.y = e.clientY; } });
const lache = e => { if (e.pointerId === manche.id) { manche.id = null; manche.x = manche.y = 0; $('manche').style.opacity = 0; $('pouce').style.transform = ''; } if (e.pointerId === oeil.id) oeil.id = null; }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) vue.addEventListener(k, lache);
vue.addEventListener('wheel', e => { dist = serre(dist + e.deltaY * .002, 1.9, 5); }, { passive: true }); vue.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; T.add(e.code); if (!on) return; if (e.code === 'KeyR') saluer(); if (e.code === 'KeyF') masque(); if (e.code === 'KeyG') danser(); if (e.code === 'KeyN') minuit(); if (e.code === 'Space' || e.code === 'KeyE') J.tenter(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); }); addEventListener('keyup', e => T.delete(e.code)); addEventListener('blur', () => T.clear());
document.addEventListener('visibilitychange', () => Son.veille(document.hidden));
const saluer = () => { if (!F.moi.duo) F.moi.saluer(); }, masque = () => { if (!F.moi.duo && !J.on) F.changer(F.moi); };
function danser() { if (N.invitation > 0) N.accepter(); else if (F.moi.duo) N.arreter(); else N.danser(); }
let eD = -1, tF = 9, bD = '';  // étape de ma danse, temps depuis que j'en suis sorti
function danseur(dt) { // renvoie la clarté de l'image : un court fondu cache le changement de pose
  const d = F.moi.duo, e = d ? d.e : -1; if (e !== eD) { if (e === 2) { sec = true; dire('Tu danses. Vu d’ici, tu es un invité comme les autres.'); } if (eD === 2) { sec = true; tF = 0; } eD = e; } tF += dt;
  const b = N.invitation > 0 ? 'Accepter' : d ? 'Arrêter' : 'Danser'; if (b !== bD) { bD = b; $('danser').lastChild.textContent = b; $('danser').classList.toggle('appel', b === 'Accepter'); $('danser').setAttribute('aria-pressed', !!d); for (const k of ['masque', 'saluer']) $(k).disabled = !!d; }
  return e === 1 ? serre((1.55 - d.t) / .25, 0, 1) : e === 2 ? serre(d.t / .35, 0, 1) : serre(tF / .35, 0, 1); }
let sec = false;
function minuit(ordre) { if (nuit || (N.role === 'invite' || J.on) && ordre !== true) return; nuit = 1; tNuit = 0; minutes = 60; for (let i = 0; i < 5; i++) Son.cloche(i * 1.75); Son.noir(true); $('minuit').disabled = true; dire(J.on ? 'Minuit. Trouve ta proie, et frappe.' : 'Minuit. Les bougies s’éteignent…'); }
let tm; function dire(t, ms = 3600) { $('mot').textContent = t; $('mot').classList.add('vu'); clearTimeout(tm); tm = setTimeout(() => $('mot').classList.remove('vu'), ms); }
$('saluer').onclick = saluer; $('masque').onclick = masque; $('danser').onclick = danser; $('minuit').onclick = () => minuit(); let mus = true; $('musique').onclick = () => { mus = !mus; Son.couper(mus); $('musique').classList.toggle('non', !mus); $('musique').setAttribute('aria-pressed', mus); };

// ---------- entrer, seul ou à plusieurs ----------
let N = null, J = null, X = null;
function ouvrirBal(muet) { if (!S || on) return; Son.lancer(); on = true; N.dedans = true; F.arriver(F.moi); document.body.classList.add('jeu'); yaw = F.moi.cap + Math.PI; tI = 0; panneau(false); veiller(); if (muet !== 1) setTimeout(() => dire(tactile ? 'Pouce gauche pour marcher, pouce droit pour regarder' : 'ZQSD ou flèches pour marcher, glisse la souris pour regarder'), 1200); }
$('flaner').onclick = ouvrirBal; $('entrer').onclick = () => { if (!S || on) return; ouvrirBal(1); J.lancer(); };
const veiller = () => navigator.wakeLock?.request('screen').catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden && on) veiller(); });
const etape = e => { document.body.dataset.etape = e; $('erreur').textContent = ''; };
const panneau = b => { $('salon').hidden = !b; if (b) $('salon').querySelector('button:not([hidden])')?.focus({ preventScroll: true }); };
try { $('nom').value = localStorage.getItem('bal-nom') || ''; } catch {} $('code').value = nettoyer(P.get('code')); $('code').oninput = () => { $('code').value = nettoyer($('code').value); };
$('amis').onclick = () => { if (!possible()) { etape('ailleurs'); return; } etape('amis'); }; $('retour').onclick = $('retour2').onclick = () => etape('');
const occupe = b => { for (const k of ['creer', 'joindre', 'retour']) $(k).disabled = b; };
async function lier(f, m) { const n = $('nom').value.trim(); if (!n) { $('erreur').textContent = 'Écris d’abord ton prénom.'; $('nom').focus(); return; } try { localStorage.setItem('bal-nom', n); } catch {} Son.lancer(); occupe(true); $('erreur').textContent = m; try { await f(prenom(n)); $('erreur').textContent = ''; document.body.classList.add('ligne'); $('sigle').textContent = $('grand').textContent = N.code; afficher(); if (!on) panneau(true); } catch (e) { console.warn(e); $('erreur').textContent = clair(e); } occupe(false); }
$('creer').onclick = () => lier(n => N.creer(n), 'On ouvre les portes…');
$('joindre').onclick = () => { const c = nettoyer($('code').value); if (c.length < 4) { $('erreur').textContent = 'Le code fait quatre lettres.'; $('code').focus(); return; } lier(n => N.entrer(c, n), 'On cherche le bal…'); };
$('code').onkeydown = e => { if (e.key === 'Enter') $('joindre').click(); };
function afficher() { // le salon : qui est là, le code, et ce que l'hôte peut régler
  const L = N.l || [], h = N.role === 'hote'; $('liste').replaceChildren(...L.map(j => { const li = document.createElement('li'); li.textContent = j.nom; const s = document.createElement('span'); s.textContent = [j.id === 0 && 'hôte', j.id === N.id && 'toi'].filter(Boolean).join(', '); li.append(s); return li; }));
  $('combien').textContent = `${L.length} sur ${MAX}`; $('nb').textContent = L.length; $('ouvrir').hidden = !h || on; $('noms').hidden = !h; $('noms').textContent = N.noms ? 'Cacher les prénoms' : 'Montrer les prénoms'; $('fermer').hidden = !on; $('attente').hidden = h || on; $('partie').hidden = !h || J.on; $('partie').textContent = J.fait ? 'Rejouer' : 'Lancer la partie'; hud();
}
const demarrer = () => { const neuf = !on; if (neuf) { N.ouvrir(); ouvrirBal(1); } panneau(false); setTimeout(() => { J.lancer(); afficher(); }, neuf ? 1800 : 50); }; $('partie').onclick = demarrer;
$('ouvrir').onclick = () => { N.ouvrir(); ouvrirBal(); afficher(); setTimeout(() => dire('Touche le code, en haut à gauche, pour lancer la partie.', 5000), 6000); }; $('noms').onclick = () => N.montrerNoms(!N.noms); $('badge').onclick = () => { afficher(); panneau($('salon').hidden); }; $('fermer').onclick = () => panneau(false);
$('partager').onclick = async () => { const url = `${location.origin}${location.pathname}?code=${N.code}`, t = $('partager'); try { if (tactile && navigator.share) return await navigator.share({ title: 'Le Bal des Masques', text: `Rejoins-moi au bal, code ${N.code}`, url }); await navigator.clipboard.writeText(url); t.textContent = 'Lien copié'; } catch (e) { if (e?.name === 'AbortError') return; t.textContent = url; } setTimeout(() => t.textContent = 'Envoyer le lien', 4000); };
const partirDuBal = () => { N.fermer(); setTimeout(() => location.href = location.pathname, 350); }; $('quitter').onclick = partirDuBal; $('accueil').onclick = () => location.href = location.pathname; addEventListener('pagehide', () => N?.net?.dire({ t: 'adieu' }));
// ---------- chacun sa proie : carnet, frappe, score ----------
const NOMS = { volto: 'blanc', colombine: 'colombine', lune: 'lune', chat: 'chat', arlequin: 'arlequin', peste: 'peste' };
const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t !== undefined) e.textContent = t; return e; };
function hud() {
  const p = !!J?.on, c = J?.carnet, v = J?.vue; document.body.classList.toggle('partie', p); $('minuit').hidden = p || N.role === 'invite'; $('masque').hidden = p; $('frapper').hidden = !p; $('carnet').hidden = !p || !c; if (!p || !c) return;
  $('proie').textContent = c.nom; const L = [el('p', '', c.da ? 'En robe' : 'En manteau')]; if (c.c.length) { const d = el('div', 'tons'); for (const i of c.c) { const s = el('i'); s.style.background = '#' + COUL[i][0].clone().multiplyScalar(2.2).getHexString(); if (d.firstChild && c.c.length < 3) d.append(el('span', '', 'ou')); d.append(s); } L.push(d); }
  if (c.m.length) { const d = el('div', 'tetes'); for (const i of c.m) { const s = el('i'); s.style.backgroundPosition = `${i * 20}% 0`; s.title = NOMS[TETES[i]]; if (d.firstChild) d.append(el('span', '', 'ou')); d.append(s); } L.push(d); } if (c.l) L.push(el('p', '', 'Vue ' + c.l)); $('indices').replaceChildren(...L);
  if (v) { const moi = v.s.find(s => s[0] === N.id); $('heure').textContent = nuit === 1 ? `Nuit ${v.m} sur ${TOTAL}` : nuit ? 'La lumière revient' : `Minuit dans ${v.r} s`; $('score').textContent = `${moi ? moi[2] : 0} pt${moi && moi[2] > 1 ? 's' : ''}`; }
}
function boutonFrapper() { const b = $('frapper'), pret = !!J.vise; b.disabled = !pret; b.classList.toggle('appel', pret); X.viser(J.vise); }
// quand on frappe, l'œil tourne vers le museau du loup ; quand on est pris, il se tourne vers l'attaquant
let film = null; const tourner = (a, b, k) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return a + d * k; };
function filmer(dt) { if (!film) return; film.t += dt; const r = film.t > film.d; yaw = tourner(yaw, r ? film.av : film.y, 1 - Math.exp(-dt * (r ? 5 : film.v))); tang = al(tang, r ? film.ta : .03, 1 - Math.exp(-dt * 5)); if (film.t > film.d + (film.retour ? .8 : 0)) film = null; }
let tC = 0, peurV = 0; function battre(dt) { const k = J.on ? J.peur : 0; peurV = al(peurV, k, 1 - Math.exp(-dt * 3)); $('peur').style.opacity = (peurV * .85).toFixed(2); if (k > 0 && (tC -= dt) <= 0) { tC = 1.15 - .5 * k; Son.coeur(.4 + .6 * k); } }
const loin = (x, z) => serre(1.15 - Math.hypot(x - F.moi.x, z - F.moi.z) / 14, .08, 1);
const jeu = { nuit: () => nuit, dire: (t, ms) => dire(t, ms), vue: () => hud(), horloge: m => { minutes = m; nuit = 0; tNuit = 0; Son.noir(false); }, reste: () => Math.max(0, (60 - minutes) * 7), indice: t => { Son.tinte(); setTimeout(() => dire(t, 4200), nuit === 2 ? 1500 : 0); $('carnet').classList.remove('neuf'); void $('carnet').offsetWidth; $('carnet').classList.add('neuf'); },
  regles: () => { $('fin2').hidden = true; panneau(false); $('regles').hidden = false; hud(); }, renais: () => { film = null; yaw = F.moi.cap + Math.PI; sec = true; tF = 0; manche.x = manche.y = 0; }, pris: () => navigator.vibrate?.(200),
  coup: (g, v) => { Son.grogne(loin(g.x, g.z)); X.eclat(g.x, g.h + 1.1, g.z); if (g === F.moi) film = { t: 0, d: 2.1, y: g.cap + .8, av: yaw, ta: tang, v: 6, retour: true }; else if (v === F.moi) film = { t: 0, d: 2.6, y: Math.atan2(v.x - g.x, v.z - g.z) + .12, av: yaw, ta: tang, v: 9 }; }, plumes: (x, y, z) => { X.eclat(x, y, z); Son.plumes(loin(x, z)); },
  fin: v => { J.fait = true; const L = [...v.s].sort((a, b) => b[2] - a[2] || b[3] - a[3]); const ex = L.filter(s => s[2] === L[0][2] && s[3] === L[0][3]); $('gagnant').textContent = ex.length > 1 ? 'Égalité au bal' : L[0][0] === N.id ? 'Tu gagnes le bal !' : `${L[0][1]} gagne le bal`; $('rangs').replaceChildren(...L.map(s => { const li = el('li', s[0] === N.id ? 'moi' : '', s[1]); li.append(el('span', '', `${s[3]} prise${s[3] > 1 ? 's' : ''}`), el('b', '', `${s[2]}`)); return li; })); $('rejouer').hidden = N.role === 'invite'; $('regles').hidden = true; $('fin2').hidden = false; F.moi.absent = false; J.peur = 0; hud(); if (N.role !== 'solo') afficher(); } };
$('compris').onclick = () => { $('regles').hidden = true; dire(tactile ? 'Pouce gauche pour marcher, pouce droit pour regarder' : 'ZQSD pour marcher, souris pour regarder, espace pour frapper'); }; $('frapper').onclick = () => J.tenter(); $('rejouer').onclick = () => { $('fin2').hidden = true; J.lancer(); if (N.role !== 'solo') afficher(); }; $('rester').onclick = () => { $('fin2').hidden = true; };
const crochets = { nuit: () => nuit, dire: t => dire(t), liste: () => afficher(), bal: () => { ouvrirBal(); afficher(); }, etat: () => [minutes, nuit], eclair: k => foudre(k),
  coupe: b => { $('reseau').textContent = b ? 'Connexion perdue, on te ramène au bal…' : ''; if (!b) dire('Te revoilà.'); }, perdu: m => { panneau(false); $('reseau').textContent = ''; $('raison').textContent = m; $('fin').hidden = false; },
  heure: (m, n) => { if (n === 1 && nuit !== 1) { nuit = 0; minuit(true); } else if (n !== nuit) { if (nuit === 1) { Son.noir(false); if (!J.on) dire('La lumière revient. Compte les invités.'); } nuit = n; } minutes = m; } };
// les prénoms suivent les têtes ; à minuit, on ne reconnaît plus personne
const et = new Map(), Pn = new THREE.Vector3();
function etiquettes() {
  const L = !on || nuit === 1 ? [] : J.on ? (J.vue?.rev || []).map(([r, nom]) => ({ id: r, nom, g: J.qui(r) })) : N.role !== 'solo' && N.noms ? (N.l || []).map(j => ({ ...j, g: j.id === N.id ? null : F.autres.get(j.id) })) : [], vus = new Set();
  for (const j of L) { const g = j.g; if (!g || g === F.moi || g.absent) continue; const [x, h, z] = F.tenant(g), d = Math.hypot(x - cam.position.x, z - cam.position.z); Pn.set(x, h + 2.02, z).project(cam); if (Pn.z > 1 || d > 15 || Math.abs(Pn.x) > 1.1 || Math.abs(Pn.y) > 1.1) continue; vus.add(j.id); let e = et.get(j.id); if (!e) { e = document.createElement('b'); $('etiquettes').append(e); et.set(j.id, e); } if (e.textContent !== j.nom) e.textContent = j.nom; e.style.transform = `translate(${((Pn.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - Pn.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; e.style.opacity = serre((15 - d) / 4, 0, 1); }
  for (const [id, e] of et) if (!vus.has(id)) { e.remove(); et.delete(id); }
  if (N.lie) { const s = N.silence() ? 'L’hôte a quitté l’écran du jeu. On l’attend…' : ''; if ($('reseau').textContent !== s) $('reseau').textContent = s; }
}

// ---------- caméra ----------
const cible = new THREE.Vector3(), pos = new THREE.Vector3(), reg = new THREE.Vector3(), Pi = new THREE.Vector3(), Ri = new THREE.Vector3();
const PLANS = [[[-1.6, 1.7, 11.6], [1.4, 2.5, 11.2], [0, 3.2, -4], [0, 3.3, -4]], [[7.3, 1.7, 6], [6.6, 1.8, -2], [-6, 2.1, 1], [-7, 2.4, -1]], [[-1.4, 4.0, -11.2], [1.6, 3.8, -10.8], [0, 1.6, 2], [0, 1.8, 2]], [[-7.4, 1.3, -3.4], [-6.7, 1.5, 3], [8, 2.2, -1], [8, 2.4, 2]]];
function accueil(t) { const D = 11, i = Math.floor(t / D) % PLANS.length, k = (t % D) / D, p = PLANS[i], e = k; cam.position.fromArray(p[0]).lerp(Pi.fromArray(p[1]), e); Ri.fromArray(p[2]).lerp(Pi.fromArray(p[3]), e); cam.lookAt(Ri); fin.fin.uniforms.voile.value = serre(Math.min(k * 9, (1 - k) * 9), 0, 1); }
function suivre(dt, sec) {
  const g = F.moi; cible.set(g.x, g.h + 1.52, g.z); const cx = Math.sin(yaw) * Math.cos(tang), cy = Math.sin(tang), cz = Math.cos(yaw) * Math.cos(tang); const long = F.moi.absent ? 1.25 : F.moi.duo?.e === 2 ? dist + .9 : dist; let d = long;
  for (let i = 1; i <= 26; i++) { const q = long * i / 26, x = cible.x + cx * q, y = cible.y + cy * q + .12, z = cible.z + cz * q; let non = x < -8.05 || x > 8.6 || Math.abs(z) > 12.7 || y < .3 || y > 10 || (y > 5.1 && Math.abs(x) > 5.2 && y < 7); if (y < 5.4) for (const [a, b] of F.lieu.c) if (Math.hypot(x - a, z + b) < .52) non = true; const h = F.lieu.hauteur(x, z); if (h < 8 && y < h + .35) non = true; if (non) { d = Math.max(.75, q - .28); break; } }
  dVu = d < dVu ? al(dVu, d, 1 - Math.exp(-dt * 16)) : al(dVu, d, 1 - Math.exp(-dt * 3)); if (sec) dVu = d; pos.set(cible.x + cx * dVu, cible.y + cy * dVu + .12, cible.z + cz * dVu); const ep = .3 + .14 * serre(2 - dVu, 0, 1); pos.x += Math.cos(yaw) * ep; pos.z -= Math.sin(yaw) * ep; reg.set(cible.x + Math.cos(yaw) * ep - cx * 4, cible.y - cy * 4, cible.z - Math.sin(yaw) * ep - cz * 4); cam.position.copy(pos); cam.lookAt(reg);
}
let dVu = 3.3;
function joueur(dt) {
  if (F.moi.duo?.e > 0 || F.moi.absent) return; if (F.moi.loup > 0) { F.moi.vx = F.moi.vz = 0; return; }
  const g = F.moi; let x = manche.x, y = manche.y; const k = (...c) => c.some(q => T.has(q)) ? 1 : 0; x += k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); y += k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (g.sT < 2) x = y = 0; const v = k('ShiftLeft', 'ShiftRight') || l > .97 && manche.id !== null ? 2.1 : 1.5, c = Math.cos(yaw), s = Math.sin(yaw), vx = (x * c + y * s) * v, vz = (y * c - x * s) * v, e = 1 - Math.exp(-dt * 7);
  g.vx = al(g.vx, vx, e); g.vz = al(g.vz, vz, e); F.avancer(g, dt); if (l > .12) { let d = (Math.atan2(g.vx, g.vz) - g.cap) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; g.cap += d * (1 - Math.exp(-dt * 7)); } let r = (yaw + Math.PI - g.cap) % 6.2832; if (r > Math.PI) r -= 6.2832; if (r < -Math.PI) r += 6.2832; g.ly = al(g.ly, Math.abs(r) < 1.9 ? serre(r, -.62, .62) : 0, 1 - Math.exp(-dt * 4));
}
// ---------- ambiance ----------
function foudre(k) { eclairs = [[tps, k]]; Son.tonnerre(.5 + Math.random() * .9, k); }   // une seule lueur, qui monte et s'éteint en douceur : jamais de clignotement
function ambiance(dt, t) {
  if (N?.role === 'invite') ; else if (nuit) { tNuit += dt; if (nuit === 1 && tNuit > (J?.on ? 17 : 11.5)) { nuit = 2; Son.noir(false); if (!J?.on) dire('La lumière revient. Compte les invités.'); } if (nuit === 2 && tNuit > (J?.on ? 21.5 : 15)) { nuit = 0; minutes = 52; $('minuit').disabled = false; } } else if (on && !J.fini && !(N.role === 'solo' && J.on && !$('regles').hidden)) { minutes += dt / (J.on ? 7 : 9); if (minutes >= 60) minuit(true); }
  const vise = nuit === 1 ? 0 : 1, vac = 1 + .022 * Math.sin(t * 7.1) * Math.sin(t * 3.3) + .015 * Math.sin(t * 11.7); C = al(C, vise, 1 - Math.exp(-dt * (vise ? 1.1 : 1.9))); U.chaud.value = C * vac; noirci = al(noirci, 1 - vise, 1 - Math.exp(-dt * 1.4)); F.valse = al(F.valse, vise, 1 - Math.exp(-dt * 1.2));
  if (N?.role !== 'invite' && (eclairT -= dt) < 0) { eclairT = nuit === 1 ? 2.6 + Math.random() * 3 : 11 + Math.random() * 14; const k = .5 + Math.random() * .5; foudre(k); N?.net?.dire({ t: 'ecl', k }); }
  let e = 0; for (const [d, v] of eclairs) if (t > d) e += v * (1 - Math.exp(-(t - d) * 14)) * Math.exp(-(t - d) * 3.2); U.eclair.value = e; U.froid.value = al(.62, 1.3, noirci) + e * .5;
  const m = Math.min(60, minutes) / 60 * Math.PI * 2; S.hm.rotation.z = -m; S.hh.rotation.z = -(11 + Math.min(60, minutes) / 60) / 12 * Math.PI * 2; S.cadran.color.setRGB(1, .93, .8).multiplyScalar(.12 + .85 * C + .35 * noirci + e); for (const k of ['toile0', 'toile1']) S[k].color.setRGB(.30 * C + .02, .25 * C + .032, .19 * C + .055).addScalar(e * .1);
  scene.environmentIntensity = 1; fin.fin.uniforms.expo.value = al(1.12, 1.85, noirci); fin.fin.uniforms.nuit.value = noirci; fin.fin.uniforms.tps.value = t % 7;
}
let C = 1, noirci = 0;
function rendre() {
  R.info.reset(); cam.updateMatrixWorld(); const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const O = F.ombres, m = S.miroirs, voitM = f.intersectsObject(m) && cam.position.x < 8.9;
  // sol, puis miroirs (une image sur deux sur téléphone), puis la vue
  U.passe.value = 1; const menu = ['fleur_v', 'cadre_v', 'fauteuil_v', 'fer_v']; S.sol.visible = O.visible = S.poussiere.visible = false; for (const k of menu) S.objets[k].visible = false; S.refSol.rendre(R, scene, cam); S.sol.visible = O.visible = true; for (const k of menu) S.objets[k].visible = true;
  if (voitM && (!tactile || im % 2 === 0 || P.has('photo'))) { m.visible = false; S.refMir.rendre(R, scene, cam); m.visible = true; } S.poussiere.visible = true; U.passe.value = 0;
  R.setRenderTarget(fin.rt); R.clear(); R.render(scene, cam); fin.finir(); im++;
}
function doser(ms) { somme += ms; if (++nIm < 50) return; const m = somme / nIm; somme = nIm = 0; if (m > 27 && finesse > .7) { finesse = Math.max(.7, finesse * .85); cadrer(); } else if (m < 15.5 && finesse < (tactile ? 1.6 : 2) && !doser.b) { finesse = Math.min(tactile ? 1.6 : 2, finesse * 1.08); cadrer(); } if (m > 27) doser.b = true; }
let der = 0, tps = 0;
function boucle(ms) { requestAnimationFrame(boucle); const br = ms - der; der = ms; const dt = Math.min(.05, br / 1000); if (dt <= 0 || document.hidden) return; pasDeTemps(dt); rendre(); if (br < 200 && !P.has('photo')) doser(br); }
function pasDeTemps(dt) { tps += dt; U.temps.value = tps; if (on) { N.avant(dt); joueur(dt); filmer(dt); J.maj(dt); boutonFrapper(); battre(dt); } F.maj(dt, cam.position, on ? .75 : 1.9, tactile ? 10 : 25); if (on) { tI += dt; const v = danseur(dt); suivre(dt, tI < .1 || sec); sec = false; fin.fin.uniforms.voile.value = serre(tI * 1.2, 0, 1) * v; } else accueil(tps); ambiance(dt, tps); if (on) { N.apres(dt); cam.updateMatrixWorld(); etiquettes(); } }

// ---------- chargement ----------
const TOT = 3.1e6, av = {}; const jauge = (k, n) => { av[k] = n; $('jauge').style.transform = `scaleX(${serre((av.a || 0) / TOT + (av.b || 0) / TOT, 0, .97)})`; };
try {
  const [salle, inv, loup, info] = await Promise.all([lireBin('modeles/salle.bin', n => jauge('a', n)), lireBin('modeles/invites.bin', n => jauge('b', n)), lireBin('modeles/loup.bin'), fetch('modeles/salle.json').then(r => r.json()), document.fonts?.load('600 100px "Bodoni Moda"').catch(() => 0)]);
  S = await batir(scene, salle, info); F = new Foule(scene, inv.G, info, loup.G); N = new Partie(F, crochets); J = N.jeu = new Proie(F, N, jeu); X = new Effets(scene); cadrer();
  { // l'or et le vernis reflètent la vraie salle : on la photographie une fois à 360°
    const cr = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 90, cr); cc.position.set(0, 2.6, 2.5); U.passe.value = 1; F.maj(.01, cc.position); scene.add(cc); cc.update(R, scene); scene.remove(cc); U.passe.value = 0; const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromCubemap(cr.texture).texture; cr.dispose(); }
  $('jauge').style.transform = 'scaleX(1)'; document.body.classList.add('pret'); $('entrer').disabled = false; $('entrer').textContent = 'Jouer contre l’ordi'; $('flaner').disabled = $('amis').disabled = false; if (nettoyer(P.get('code')).length === 4 && possible()) { document.body.classList.add('convie'); etape('amis'); }
  window.Bal = { J, X, danser, danse: () => F.moi.duo ? F.moi.duo.e : -1, N, F, S, U, cam, R, fin, scene, pas: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) pasDeTemps(dt); }, rendre, minuit, vue: (x, z, c, y, a) => { F.moi.x = x; F.moi.z = z; F.moi.h = F.lieu.hauteur(x, z); F.moi.cap = c; yaw = y; tang = a ?? tang; }, etat: () => ({ finesse, minutes, nuit, C, dVu }) };
  if (!P.has('photo')) requestAnimationFrame(t => { der = t; boucle(t); });
} catch (e) { console.error(e); $('entrer').textContent = 'Le bal n’a pas pu s’ouvrir. Recharge la page.'; $('detail').textContent = String(e.message || e); }
