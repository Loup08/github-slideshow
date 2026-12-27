// Les règles, sans aucune image : le vaisseau, les dangers, l'équipage. Un seul appareil fait tourner ceci, ce qui prépare le jeu en ligne.
import { hauteur, libre, chemin, POSTES, FRAGILES } from './pont.js';
const serre = (x, a, b) => Math.min(b, Math.max(a, x)), al = (a, b, t) => a + (b - a) * t, H = Math.hypot, hasard = (a, b) => a + Math.random() * (b - a);
const tourne = (a, b, t) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * t; };
const REPOS = [[0, 0], [1.5, .9], [-1.5, -.6], [1.5, -1.6]];
export const TOTAL = 1750, NOMS = ['Toi', 'Gaspard', 'Ondine', 'Barnabé'], PIVOT = { x: 0, y: 1.72, z: -7.9 }, RAYON = [9.5, 7, 11.5, 15];
export class Jeu {
  constructor() { this.neuf(); }
  neuf(solo = true) {
    Object.assign(this, { t: 0, dist: 0, px: 0, v: 8, psi: 0, tourner: 0, roue: 0, p: 74, alt: 1.5, coque: 100, phase: 'jeu', degats: [], raies: [], tirs: [], canon: { y: 0, p: .12, cool: 0, recul: 0 }, evts: [], nd: 0, tRaie: 13, tFoudre: 9, secousse: 0, surchauffe: 0, stats: { raies: 0, reparations: 0, charbon: 0, chocs: 0 }, tFin: 0 });
    const D = [[0, -.6], [0, 7.18], [1.2, -5.8], [-.6, 1.6]]; this.E = D.map(([x, z], i) => ({ i, nom: NOMS[i], bot: i > 0, x, z, h: hauteur(x, z), cap: Math.PI, vx: 0, vz: 0, porte: null, poste: null, act: null, pense: hasard(.2, 1), but: null, chem: null })); this.E[1].poste = 'barre';
    this.iles = []; let c = 0; for (let d = 190; d < TOTAL - 130; d += hasard(84, 112)) { c = serre(c + hasard(-34, 34), -34, 34); const type = Math.random() * 3 | 0; this.iles.push({ d, x: c, type, s: hasard(.85, 1.15), a: hasard(0, 6), y: hasard(3, 13), r: RAYON[type] }); if (Math.random() < .75) { const cote = c > 0 ? -1 : 1; this.iles.push({ d: d + hasard(-34, 34), x: cote * hasard(62, 120), type: Math.random() * 3 | 0, s: hasard(.9, 1.5), a: hasard(0, 6), y: hasard(-4, 20), r: 11 }); } }
    for (let k = 0; k < 7; k++) this.iles.push({ d: hasard(60, 300), x: (k % 2 ? 1 : -1) * hasard(70, 150), type: k % 3, s: hasard(1, 1.5), a: k, y: hasard(-2, 18), r: 11 }); this.iles.push({ d: TOTAL + 62, x: 40, type: 3, s: 1.15, a: .9, y: 3, r: 15 });
  }
  dire(t, o = {}) { this.evts.push({ t, ...o }); }
  // ---------- ce qu'un équipier peut faire là où il est ----------
  possible(e) {
    if (e.poste === 'canon') return { t: 'tir', nom: 'Tirer' }; if (e.poste === 'barre') return null; if (e.act) return null; const pr = (q, r) => H(e.x - q.x, e.z - q.z) < r && Math.abs(hauteur(q.x, q.z) - e.h) < .8;
    if (e.porte && pr(POSTES.foyer, 1.25)) return { t: 'enfourner', nom: 'Enfourner' }; let m = null, b = 1.55; for (const d of this.degats) { const q = H(e.x - d.x, e.z - d.z); if (q < b && Math.abs(d.h - e.h) < .8 && !d.par) { b = q; m = d; } } if (m) return { t: 'reparer', nom: m.type === 'feu' ? 'Éteindre' : 'Réparer', d: m };
    if (!e.porte && pr(POSTES.charbon, 1.25)) return { t: 'prendre', nom: 'Charbon' }; if (pr(POSTES.barre, 1.2)) return { t: 'barre', nom: 'Barre' }; if (pr(POSTES.canon, 1.35)) return { t: 'canon', nom: 'Canon' }; return null;
  }
  agir(e) {
    const a = this.possible(e); if (!a || this.phase !== 'jeu') return false; if (a.t === 'tir') return this.tirer(e);
    if (a.t === 'barre' || a.t === 'canon') { const o = this.E.find(q => q.poste === a.t); if (o) { if (!o.bot) return false; o.poste = null; o.but = null; o.pense = .8; o.x += .75; if (!libre(o.x, o.z)) o.x -= 1.5; } e.porte = null; e.poste = a.t; e.vx = e.vz = 0; this.dire('poste', { e, p: a.t }); return true; }
    if (a.t === 'reparer') { e.porte = null; a.d.par = e; e.act = { t: 'reparer', d: a.d, k: 0, n: e.bot ? 3.6 : 2.3 }; } else e.act = { t: a.t, k: 0, n: .55 }; e.vx = e.vz = 0; return true;
  }
  quitter(e) { if (!e.poste) return; if (e.poste === 'canon') { const y = this.canon.y; e.x = serre(Math.sin(y) * 1.28, -1.1, 1.1); e.z = PIVOT.z + Math.max(.9, Math.cos(y) * 1.28); } e.poste = null; if (!e.bot) this.tourner = 0; this.dire('quitte', { e }); }
  lacher(e) { if (e.act?.d) e.act.d.par = null; e.act = null; }
  tirer(e) {
    const c = this.canon; if (c.cool > 0) return false; c.cool = .95; c.recul = 1; const cp = Math.cos(c.p), dir = [-Math.sin(c.y) * cp, Math.sin(c.p), -Math.cos(c.y) * cp], o = [PIVOT.x + dir[0] * 1.5, PIVOT.y + .03 + dir[1] * 1.5, PIVOT.z + dir[2] * 1.5], V = 62; let m = null, b = e.bot ? .10 : .17;
    for (const r of this.raies) { if (r.mort) continue; const [x, y, z] = this.local(r), d = H(x - o[0], y - o[1], z - o[2]), tt = d / V, q = [x + r.vx * tt - o[0], y + r.vy * tt - o[1], z + r.vz * tt - o[2]], l = H(...q), a = Math.acos(serre((q[0] * dir[0] + q[1] * dir[1] + q[2] * dir[2]) / l, -1, 1)); if (a < b) { b = a; m = q.map(v => v / l); } }
    const u = m || dir; this.tirs.push({ x: o[0], y: o[1], z: o[2], u, v: V, t: 0, bot: e.bot }); this.dire('tir', { o, u, e }); return true;
  }
  cible() { const c = this.canon, cp = Math.cos(c.p), d = [-Math.sin(c.y) * cp, Math.sin(c.p), -Math.cos(c.y) * cp]; return this.raies.find(r => { if (r.mort) return false; const q = [r.x - PIVOT.x, r.y - PIVOT.y, r.z - PIVOT.z], l = H(...q); return l < 110 && Math.acos(serre((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / l, -1, 1)) < .16; }); }
  local(r) { return [r.x, r.y, r.z]; }       // les raies vivent dans le repère du vaisseau
  abime(x, z, type) { if (this.degats.length > 7) return; let b = null, m = 1e9; for (const [a, c] of FRAGILES) { if (this.degats.some(d => H(d.x - a, d.z - c) < .5)) continue; const q = H(a - x, c - z) + Math.random(); if (q < m) { m = q; b = [a, c]; } } if (!b) return; const d = { id: this.nd++, x: b[0], z: b[1], h: hauteur(...b), type, t: 0, k: 0, par: null }; this.degats.push(d); this.dire('degat', { d }); }
  choc(n, x, z) { this.coque = Math.max(0, this.coque - n); this.secousse = 1; this.dire('choc', { n, x, z }); }
  // ---------- le temps passe ----------
  maj(dt) {
    this.t += dt; const c = this.canon; c.cool = Math.max(0, c.cool - dt); c.recul = Math.max(0, c.recul - dt * 3.2); this.secousse = Math.max(0, this.secousse - dt * 1.3); const jeu = this.phase === 'jeu', av = this.dist / TOTAL;
    // chaudière : elle fait avancer et tient l'altitude
    if (jeu) this.p = Math.max(0, this.p - dt * (1.25 + .35 * av)); if (this.p > 100) { this.p = 88; this.surchauffe = 1; this.abime(0, 2, 'feu'); this.dire('surchauffe'); } this.surchauffe = Math.max(0, this.surchauffe - dt * .4);
    const pil = this.E.find(e => e.poste === 'barre'); let cons = pil ? this.tourner : 0; if (pil?.bot) cons = this.tourner = al(this.tourner, this.piloter(), 1 - Math.exp(-dt * 3)); if (!pil) cons = Math.sin(this.t * .23) * .4;     // sans pilote, le vent décide
    this.roue = al(this.roue, cons * 2.4, 1 - Math.exp(-dt * 4)); this.psi = al(this.psi, cons * .50, 1 - Math.exp(-dt * .95)); const bout = serre((TOTAL - this.dist) / 60, .0, 1), vit = this.phase === 'perdu' ? 5 : 11.5 * (.42 + .58 * serre(this.p / 55, 0, 1)) * (.15 + .85 * bout); this.v = al(this.v, vit, 1 - Math.exp(-dt * .8)); const px0 = this.px, d0 = this.dist, a0 = this.alt;
    this.dist += this.v * Math.cos(this.psi) * dt; this.px += this.v * Math.sin(this.psi) * 1.15 * dt; if (Math.abs(this.px) > 52) { this.px = Math.sign(this.px) * 52; this.psi *= 1 - dt * 2; }
    this.alt = al(this.alt, this.phase === 'perdu' ? -44 : serre((this.p - 42) * .075, -6, 3), 1 - Math.exp(-dt * (this.phase === 'perdu' ? .22 : .35))); this.dep = [this.px - px0, this.alt - a0, this.dist - d0];
    if (jeu && this.alt < -2.2) { this.coque -= dt * 1.3; } for (const i of this.iles) if (jeu && !i.touche && i.type < 3 && Math.abs(i.d - this.dist) < 14 + i.r * i.s) { const dx = this.px - i.x, q = H(dx, (i.d - this.dist) * .8); if (q < i.r * i.s * .82 + 6.5) { i.touche = true; this.stats.chocs++; const s = Math.sign(dx || 1); this.px += s * 3; this.psi = s * .32; this.v *= .45; this.choc(13, s * -3, 0); this.abime(-s * 2.5, 1, 'breche'); this.abime(-s * 2, -3, 'breche'); } }
    if (jeu) { this.dangers(dt, av); for (const d of [...this.degats]) { d.t += dt; this.coque -= dt * (d.type === 'feu' ? .55 : .42); if (d.type === 'feu' && d.t > 17) { d.t = 6; this.abime(d.x, d.z, 'feu'); } } if (this.coque <= 0) { this.coque = 0; this.phase = 'perdu'; this.dire('perdu'); for (const e of this.E) this.lacher(e); } else if (this.dist >= TOTAL - 1.5) { this.phase = 'gagne'; this.dire('gagne'); } } else this.tFin += dt;
    this.voler(dt); for (const e of this.E) this.vivre(e, dt);
  }
  dangers(dt, av) {
    if ((this.tRaie -= dt) < 0 && av < .9) { const orage = av > .28 && av < .74; this.tRaie = orage ? hasard(13, 18) : hasard(19, 26); const n = orage && Math.random() < .5 ? 2 : 1; for (let k = 0; k < n && this.raies.length < 3; k++) { const s = Math.random() < .5 ? -1 : 1; this.raies.push({ x: s * hasard(18, 60), y: hasard(6, 26), z: -165 - k * 22, vx: 0, vy: 0, vz: 20, e: 'approche', t: 0, s, a: 0, ph: Math.random() * 6, pas: 0, cap: 0, roulis: 0, tang: 0 }); } this.dire('raie', { n }); }
    if (av > .3 && av < .72 && (this.tFoudre -= dt) < 0) { this.tFoudre = hasard(17, 26); this.dire('foudre'); const [x, z] = FRAGILES[Math.random() * FRAGILES.length | 0]; this.abime(x, z, 'feu'); this.choc(3, x, z); }
  }
  voler(dt) {
    for (const r of [...this.raies]) {
      r.t += dt; let X, Y, Z, k = 1.1; if (r.mort) { r.vy -= 14 * dt; r.vz = al(r.vz, 14, dt); r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; r.roulis += dt * 3.5 * r.s; if (r.t > 3.2) this.raies.splice(this.raies.indexOf(r), 1); continue; }
      const v0 = r.e === 'pique' ? 21 : r.e === 'fuite' ? 20 : 17;
      if (r.e === 'approche') { X = r.s * 26; Y = 9; Z = -22; k = .9; if (r.z > -42) { r.e = 'cercle'; r.t = 0; r.a = Math.atan2(r.x, -r.z); r.d = hasard(4.5, 7.5); } }
      else if (r.e === 'cercle') { const a = r.a + r.t * .42 * r.s; X = Math.sin(a) * 27; Z = -10 - Math.cos(a) * 24; Y = 8 + Math.sin(r.t * .9 + r.ph) * 3.5; if (r.t > r.d && this.phase === 'jeu' && r.z < 8) { r.e = 'pique'; r.t = 0; r.but = FRAGILES[Math.random() * FRAGILES.length | 0]; this.dire('pique', { r }); } }
      else if (r.e === 'pique') { X = r.but[0]; Z = r.but[1]; Y = 3.6; k = 1.9; if (H(r.x - X, r.y - Y, r.z - Z) < 3.4 || r.t > 5) { if (r.t <= 5) { this.choc(6, r.but[0], r.but[1]); this.abime(...r.but, Math.random() < .35 ? 'feu' : 'breche'); this.dire('griffe', { r }); } r.e = 'fuite'; r.t = 0; r.pas++; r.s = r.x > 0 ? 1 : -1; } }
      else { X = r.s * (r.pas > 2 ? 160 : 34); Y = 17; Z = r.pas > 2 ? 90 : -24; k = 1.5; if (r.pas > 2 && r.t > 7) { this.raies.splice(this.raies.indexOf(r), 1); continue; } if (r.pas <= 2 && r.t > 2.6) { r.e = 'cercle'; r.t = 0; r.a = Math.atan2(r.x, -(r.z + 10)); r.d = hasard(5, 9); } }
      const dx = X - r.x, dy = Y - r.y, dz = Z - r.z, l = Math.max(1, H(dx, dy, dz)), f = 1 - Math.exp(-dt * k), v = Math.min(v0, l * 1.4 + 4); r.vx = al(r.vx, dx / l * v, f); r.vy = al(r.vy, dy / l * v, f); r.vz = al(r.vz, dz / l * v, f); r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt;
      if (r.e !== 'pique' && r.e !== 'approche') { const d = H(r.x, r.y - 5); if (d < 13 && Math.abs(r.z) < 14) { r.x += (r.x || .1) / d * (13 - d) * dt * 3; r.y += Math.max(.3, (r.y - 5) / d) * (13 - d) * dt * 3; } }   // on contourne les ballons
      const cap = Math.atan2(r.vx, r.vz + 1e-4), av = r.cap; r.cap = tourne(r.cap, cap, 1 - Math.exp(-dt * 3.5)); let w = (r.cap - av) / Math.max(dt, .001); if (Math.abs(w) > 9) w = 0; r.roulis = al(r.roulis, serre(-w * .55, -.9, .9), 1 - Math.exp(-dt * 3)); r.tang = al(r.tang, Math.atan2(-r.vy, H(r.vx, r.vz) + 3), 1 - Math.exp(-dt * 4));
    }
    for (const s of [...this.tirs]) { s.t += dt; const n = 3; let fini = s.t > 2.6; for (let i = 0; i < n && !fini; i++) { s.x += s.u[0] * s.v * dt / n; s.y += s.u[1] * s.v * dt / n - 2 * s.t * dt / n; s.z += s.u[2] * s.v * dt / n; for (const r of this.raies) if (!r.mort && H(s.x - r.x, s.y - r.y, s.z - r.z) < 2.5) { r.mort = true; r.t = 0; r.vx += s.u[0] * 12; r.vy += 4; r.vz += s.u[2] * 12; this.stats.raies++; this.dire('touche', { r }); fini = true; break; } } if (fini) this.tirs.splice(this.tirs.indexOf(s), 1); }
  }
  vivre(e, dt) {
    if (e.act) { const a = e.act; a.k += dt / a.n; if (a.t === 'reparer') { a.d.k = a.k; const w = Math.atan2(a.d.x - e.x, a.d.z - e.z); e.cap = tourne(e.cap, w, 1 - Math.exp(-dt * 10)); } else e.cap = tourne(e.cap, POSTES[a.t === 'prendre' ? 'charbon' : 'foyer'].cap, 1 - Math.exp(-dt * 12));
      if (a.k >= 1) { if (a.t === 'prendre') e.porte = 'charbon'; else if (a.t === 'enfourner') { e.porte = null; this.p += 19; this.stats.charbon++; this.dire('charbon', { e }); } else { this.degats.splice(this.degats.indexOf(a.d), 1); this.coque = Math.min(100, this.coque + 5); this.stats.reparations++; this.dire('repare', { d: a.d, e }); } e.act = null; } }
    else if (e.poste === 'barre') { e.x = al(e.x, POSTES.barre.x, 1 - Math.exp(-dt * 9)); e.z = al(e.z, POSTES.barre.z, 1 - Math.exp(-dt * 9)); e.cap = tourne(e.cap, Math.PI, 1 - Math.exp(-dt * 9)); e.vx = e.vz = 0; }
    else if (e.poste === 'canon') { if (e.bot) this.viser(e, dt); const y = this.canon.y, f = 1 - Math.exp(-dt * 11); e.x = al(e.x, PIVOT.x + Math.sin(y) * 1.24, f); e.z = al(e.z, PIVOT.z + Math.cos(y) * 1.24, f); e.cap = tourne(e.cap, y + Math.PI, f); e.vx = e.vz = 0; }
    if (e.bot) this.penser(e, dt); if (!e.poste) this.bouger(e, dt); e.h = al(e.h, e.poste === 'canon' ? .78 : hauteur(e.x, e.z), 1 - Math.exp(-dt * 16));
  }
  bouger(e, dt) {
    const nx = e.x + e.vx * dt, nz = e.z + e.vz * dt, ok = (x, z) => libre(x, z) && Math.abs(hauteur(x, z) - e.h) < .5; if (ok(nx, nz)) { e.x = nx; e.z = nz; } else if (ok(nx, e.z)) e.x = nx; else if (ok(e.x, nz)) e.z = nz; else if (!libre(e.x, e.z)) { for (let r = .1; r < 2; r += .1) for (let a = 0; a < 6.3; a += .5) if (libre(e.x + Math.sin(a) * r, e.z + Math.cos(a) * r)) { e.x += Math.sin(a) * r; e.z += Math.cos(a) * r; return; } }
    for (const o of this.E) if (o !== e && Math.abs(o.h - e.h) < 1) { const dx = e.x - o.x, dz = e.z - o.z, q = H(dx, dz); if (q < .52 && q > .001) { const k = (.52 - q) * Math.min(1, dt * 8), x = e.x + dx / q * k, z = e.z + dz / q * k; if (ok(x, z)) { e.x = x; e.z = z; } } }
  }
  /** commande d'un joueur : direction voulue sur le pont */
  marcher(e, dx, dz, dt) { if (e.poste) { e.vx = e.vz = 0; return; } const l = H(dx, dz); if (e.act) { if (l > .5 && e.act.t === 'reparer' && e.act.k > .08) this.lacher(e); else { e.vx = e.vz = 0; return; } } const V = e.porte ? 2.35 : 2.9, k = 1 - Math.exp(-dt * 11), m = Math.min(1, l); e.vx = al(e.vx, l > .01 ? dx / l * m * V : 0, k); e.vz = al(e.vz, l > .01 ? dz / l * m * V : 0, k); if (l > .1) e.cap = tourne(e.cap, Math.atan2(e.vx, e.vz), 1 - Math.exp(-dt * 11)); }
  // ---------- équipiers de l'ordinateur ----------
  piloter() { let m = 0, b = 1e9; for (let x = -46; x <= 46; x += 4) { let c = Math.abs(x - this.px) * .5 + Math.abs(x) * .22; for (const i of this.iles) { const d = i.d - this.dist; if (d < -14 || d > 135 || i.type === 3) continue; const q = i.r * i.s * .82 + 11; if (Math.abs(i.x - x) < q) c += (q - Math.abs(i.x - x)) * (150 - d) * .06; } if (c < b) { b = c; m = x; } } return serre((m - this.px) * .085 - this.psi * 1.1, -1, 1); }
  viser(e, dt) { const c = this.canon; let m = null, b = 1e9; for (const r of this.raies) { if (r.mort || r.z > -2) continue; const d = H(r.x, r.y, r.z - PIVOT.z); if (d < 75 && d < b) { b = d; m = r; } } let y = Math.sin(this.t * .4) * .5, p = .15; if (m) { const t = b / 62; y = Math.atan2(-(m.x + m.vx * t), -(m.z + m.vz * t - PIVOT.z)); p = Math.atan2(m.y + m.vy * t - PIVOT.y, H(m.x, m.z - PIVOT.z)); } y = serre(y, -1.9, 1.9); const k = 1 - Math.exp(-dt * (m ? 2.0 : 1)); c.y = al(c.y, y, k); c.p = al(c.p, serre(p, -.3, .95), k); e.tir = (e.tir ?? 2) - dt; if (m && e.tir < 0 && Math.abs(c.y - y) < .09 && b < 55) { e.tir = hasard(1.6, 3.4); this.tirer(e); } }
  penser(e, dt) {
    if (e.act) return; if (this.phase !== 'jeu') { e.vx = e.vz = 0; return; } const B = this.E.filter(o => o.bot), pris = (t, d) => this.E.some(o => o !== e && (o.poste === t || o.but?.t === t && (!d || o.but.d === d)));
    if ((e.pense -= dt) < 0) { e.pense = hasard(.5, 1.1); const L = []; if (!this.E.some(o => o.poste === 'barre' && !o.bot) && !pris('barre')) L.push({ t: 'barre', k: 200 }); const ch = e.porte ? 170 : this.p < 66 && !pris('charbon') ? 60 + (66 - this.p) * 1.7 : 0; if (ch) L.push({ t: 'charbon', k: ch }); for (const d of this.degats) if (!d.par && d.t > 1.6 && !pris('reparer', d)) L.push({ t: 'reparer', d, k: (d.type === 'feu' ? 96 : 84) - H(d.x - e.x, d.z - e.z) * 2 }); const viv = this.raies.filter(r => !r.mort && r.e !== 'approche').length; if (!this.E.some(o => o.poste === 'canon' && !o.bot) && !pris('canon')) L.push({ t: 'canon', k: viv ? 88 : 20 });
      L.sort((a, b) => b.k - a.k); const n = L[0] || { t: 'attendre' }, pl = e.poste ? { barre: 200, canon: viv ? 90 : 20 }[e.poste] : 0; if (e.poste) { if ((n.k || 0) > pl + 8 && n.t !== e.poste) { this.quitter(e); e.but = n; e.chem = null; } } else if (!e.but || n.t !== e.but.t || n.d !== e.but.d) { e.but = n; e.chem = null; } }
    if (e.poste) return; const b = e.but; if (b?.t === 'attendre') { const r = REPOS[e.i]; if (H(r[0] - e.x, r[1] - e.z) < .4) { e.chem = null; e.vx *= .8; e.vz *= .8; return; } } if (!b || b.d && !this.degats.includes(b.d)) { e.but = null; e.vx *= .8; e.vz *= .8; return; }
    const q = b.t === 'attendre' ? { x: REPOS[e.i][0], z: REPOS[e.i][1] } : b.t === 'reparer' ? b.d : b.t === 'charbon' ? POSTES[e.porte ? 'foyer' : 'charbon'] : POSTES[b.t], arr = b.t === 'reparer' ? .75 : b.t === 'attendre' ? 0 : .35; if (H(q.x - e.x, q.z - e.z) < arr) { e.chem = null; const a = this.possible(e); if (a && (a.t !== 'reparer' || b.t === 'reparer')) this.agir(e); return; }
    if (!e.chem || H(e.chem.but.x - q.x, e.chem.but.z - q.z) > .3 || (e.chem.t += dt) > 3) { e.chem = chemin([e.x, e.z], [q.x, q.z]); e.chem.but = { x: q.x, z: q.z }; e.chem.t = 0; } const c = e.chem[0]; if (e.chem.length > 1 && H(c[0] - e.x, c[1] - e.z) < .28) e.chem.shift(); const [cx, cz] = e.chem[0], l = Math.max(.01, H(cx - e.x, cz - e.z)), V = 2.05, k = 1 - Math.exp(-dt * 8); e.vx = al(e.vx, (cx - e.x) / l * V, k); e.vz = al(e.vz, (cz - e.z) / l * V, k); e.cap = tourne(e.cap, Math.atan2(e.vx, e.vz), 1 - Math.exp(-dt * 9));
  }
}
