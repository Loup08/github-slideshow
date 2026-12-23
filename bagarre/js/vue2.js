/* BAGARRE GÉNÉRALE — effets de la deuxième fournée : nouvelles cartes, patrons, surprises d'arène. */
import { Perso, charger } from './moteur.js'; import { camp, HZ, D } from './sim.js'; import { CARTES } from './cartes.js';
const R = (a = 1, b) => (b === undefined ? (Math.random() - .5) * 2 * a : a + Math.random() * (b - a)), PI2 = Math.PI * 2, doux = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const C = { or: [1, .82, .3], rose: [1, .45, .75], bleu: [.35, .65, 1], rouge: [1, .3, .25], blanc: [1, 1, 1], eau: [.75, .93, 1], violet: [.72, .4, 1], poussiere: [.85, .78, .68], feu: [1, .5, .1], vert: [.4, 1, .5] };
export const PLUS = {
  evt2(e, u) {
    const sc = this.sc, son = this.son, U = (id) => this.u.get(id), s = e.s ? U(e.s) : null, pos = (q, h = .5) => ({ x: q.x1, y: (q.y || 0) + q.h * h, z: q.z1 });
    switch (e.k) {
      case 'couche': if (u) { u.p.anim.joue('dead', { force: true, fondu: .1 }); son.joue('mort', e.x, .5); this.poussiere(e.x, e.z, 9, .9, [.95, .88, .66]); } break;
      case 'lance': if (u) { u.vire = e.c === 'trampo' ? 1 : e.c === 'pince' ? 0 : 2; u.crochet = e.c === 'pince' ? 1 : 0; if (e.c === 'trampo') son.joue('boing', u.x1, .9); else if (e.c === 'pince') son.joue('pince', u.x1, 1); else son.joue('saut', u.x1, .5); } break;
      case 'atterrit': if (u) { u.crochet = 0; this.poussiere(e.x, e.z, 8, e.r || .8); if (e.r) { sc.marque({ x: e.x, z: e.z, r0: .3, r1: e.r * 1.15, t: .45, c: C.or, k: 0, add: 1 }); this.debris(e.x, .1, e.z, 5, [.72, .68, .62], 2.6); sc.secousse = Math.max(sc.secousse, .25); son.joue('coup2', e.x, .8); } else son.joue('coup', e.x, .4); } break;
      case 'chant': if (s) { son.joue('chant', s.x1, .9); for (let i = 0; i < 3; i++) this.apres(i * .16, () => sc.marque({ x: s.x1, z: s.z1, r0: .5, r1: 5.2, t: .9, c: i % 2 ? C.eau : C.rose, k: 0, a: .45 })); sc.jet(16, (i, n) => ({ ...pos(s, .9), vx: Math.cos(i / n * PI2) * 4, vz: Math.sin(i / n * PI2) * 4, vy: R(.3, 1.2), fr: .8, t: 1.1, d: i % 3 ? 6 : 5, r0: .12, r1: .3, c: i % 2 ? C.rose : C.eau, rot: R(.3), net: 1 })); for (const id of e.ids) { const q = U(id); if (q) sc.p({ ...pos(q, 1.15), vy: .8, t: 1, d: 5, r0: .1, r1: .35, c: C.rose, rot: 0, net: 1 }); } } break;
      case 'contreut': if (s) { son.joue('contreut', s.x1, 1); sc.p({ ...pos(s, .75), t: .3, d: 0, r0: 1.8, r1: .5, c: C.blanc, add: 1 }); } break;
      case 'allonge': if (s) { son.joue('langue', s.x1, .4); this.poussiere(s.x1 + s.dx * 2.4, s.z1 + s.dz * 2.4, 5, .5); } break;
      case 'aspire': if (s) { s.p.bouche(this.w1); const { x, y, z } = this.w1, a0 = Math.atan2(s.dx, s.dz); sc.jet(3, () => { const a = a0 + R(.55), r = R(1.6, 3.4), X = s.x1 + Math.sin(a) * r, Z = s.z1 + Math.cos(a) * r, Y = R(.15, 1.4), t = R(.22, .36); return { x: X, y: Y, z: Z, vx: (x - X) / t, vy: (y - Y) / t, vz: (z - Z) / t, t, d: Math.random() < .3 ? 11 : 0, r0: .12, r1: .03, c: [.95, .95, 1], a: .7, vr: 8 }; }); if (this.t - (s.sf || 0) > .7) { s.sf = this.t; son.joue('aspi', s.x1, .45); } } break;
      case 'avale': if (s) { s.pl = 1; son.joue('plop', s.x1, .8); s.p.bouche(this.w1); sc.jet(6, () => ({ x: e.x, y: .5, z: e.z, vx: (this.w1.x - e.x) * 4 + R(.6), vy: R(1), vz: (this.w1.z - e.z) * 4 + R(.6), t: .26, d: 1, r0: .25, r1: .08, c: C.blanc })); } break;
      case 'baffe': if (u) { const p = pos(u, .55); this.choc(p, 2.1); sc.p({ ...p, t: .35, d: 3, r0: .3, r1: 1.7, c: C.or, add: 1, rot: 0 }); sc.jet(6, () => ({ ...p, vx: R(3), vy: R(1, 4), vz: R(3), g: 7, t: .8, d: 2, r0: .2, r1: .12, c: C.or, vr: 7, net: 1 })); son.joue('baffe', u.x1, 1); } break;
      case 'pince': if (u) sc.jet(6, () => ({ ...pos(u, 1), vx: R(1.5), vy: R(1, 2), vz: R(1.5), g: 4, t: .6, d: 2, r0: .15, r1: .08, c: C.rose, vr: 6 })); break;
      case 'poulet': { if (s) { s.p.anim.joue('attack', { force: true, coup: .45, fondu: .1 }); s.at = this.t; s.occ = this.t + .85; } if (u) { son.joue('magie', u.x1, .9); setTimeout(() => son.joue('poule', u.x1, 1), 180); this.nuage(u, [.85, .7, 1]); if (s) { s.p.bouche(this.w1); const A = { x: this.w1.x, y: this.w1.y, z: this.w1.z }; this.temps(.25, (k) => sc.eclair(A, pos(u, .5), [200, 130, 255], .08, 1 - k)); } } break; }
      case 'depoule': if (u) { this.nuage(u, [1, 1, 1]); son.joue('plop', u.x1, .7); } break;
      case 'fente': if (u) { son.joue('epee', u.x1, .9); u.p.anim.joue('spin', { force: true, fondu: .05 }); const x0 = u.x1, z0 = u.z1; this.temps(.5, (k) => { const m = u.p.mesh.position; for (const [o, w] of [[.15, .05], [-.15, .05], [0, .13]]) sc.ruban({ pts: [{ x: x0 + o, y: .8 + o, z: z0 }, { x: m.x + o, y: .8 + o, z: m.z }], w: w * (1 - k), c: [255, 235, 180], a: .8 * (1 - k) }); }); } break;
      case 'plante': if (u) { u.p.anim.joue('special', { force: true, fondu: .12 }); u.occ = this.t + .8; son.joue('plop', u.x1, .5); this.apres(.35, () => this.poussiere(u.x1 + u.dx * .7, u.z1 + u.dz * .7, 5, .4, [.55, .4, .28])); } break;
      case 'rase': if (u) son.joue('avion', u.x1, .7); break;
      case 'rafale': if (s) { son.joue('tir', e.x, .35); sc.p({ x: e.x, y: .15, z: e.z, t: .2, d: 4, r0: .8, r1: .3, c: C.or, add: 1 }); this.debris(e.x + R(.3), .1, e.z + R(.3), 2, [.7, .62, .5], 1.8); s.p.bouche(this.w1); const A = { x: this.w1.x, y: this.w1.y, z: this.w1.z }; this.temps(.09, () => sc.ruban({ pts: [A, { x: e.x, y: .1, z: e.z }], w: .05, c: [255, 220, 130] })); s.p.anim.joue('attack', { fondu: .1 }); s.at = this.t; } break;
      case 'glisse': if (u) { son.joue('glisse', e.x, .9); const b = this.objet('banane', 1.1), vx = R(3), vz = R(3); this.temps(.7, (k) => { const t = k * .7; b.mesh.position.set(e.x + vx * t, 4 * t - 6 * t * t + .1, e.z + vz * t); b.mesh.rotation.set(t * 9, 0, t * 12); }, () => b.jeter()); } break;
      case 'patron': { const p = this.pat && this.pat[e.j]; if (p) { p.m.anim.joue('attack', { force: true, fondu: .12 }); p.at = this.t; } this.pouvoir(e); this.surPatron && this.surPatron(e); break; }
      case 'alerte': son.joue('alerte', 0, .8); this.surAlerte && this.surAlerte(e); break;
      case 'surprise': this.surprise(e); break;
      case 'cible': { const g = e.c === 'volcan'; sc.marque({ x: e.x, z: e.z, r0: g ? 1.5 : 1.3, t: .95, c: g ? C.feu : [.75, .8, 1], k: 5, net: 1 }); if (g) { const o = this.objet('lave', 1.25), sx = e.x + R(3), sz = e.z + R(2); this.temps(.9, (k) => { const f = k * k; o.mesh.position.set(sx + (e.x - sx) * k, 13 * (1 - f) + .2, sz + (e.z - sz) * k); o.mesh.rotation.set(k * 9, k * 5, 0); if (Math.random() < .7) sc.p({ x: o.mesh.position.x, y: o.mesh.position.y, z: o.mesh.position.z, t: .5, d: 7, r0: .5, r1: .1, c: [1, R(.35, .6), .08], add: 1, vy: 1 }); }, () => o.jeter()); } break; }
      case 'foudre': { const A = { x: e.x + R(1.5), y: 13, z: e.z + R(1.5) }, B = { x: e.x, y: .1, z: e.z }; son.joue('tonnerre', e.x, .9); this.temps(.32, (k) => { if ((k * 9 | 0) % 2 === 0) sc.eclair(A, B, [190, 215, 255], .16, 1 - k * .5); }); sc.p({ x: e.x, y: .4, z: e.z, t: .3, d: 0, r0: 3.4, r1: 1, c: [.8, .9, 1], add: 1 }); sc.marque({ x: e.x, z: e.z, r0: 1.1, t: 2.6, c: [.08, .08, .12], k: 4, g: R(0, 9), a: .8, net: 1 }); this.debris(e.x, .1, e.z, 8, [.5, .55, .7], 3); sc.secousse = Math.max(sc.secousse, .4); break; }
      case 'bombe': this.explosion(e.x, .4, e.z, 1.15); this.debris(e.x, .1, e.z, 7, [.4, .22, .18], 3); son.joue('boum', e.x, .7); sc.secousse = Math.max(sc.secousse, .35); break;
    }
  },
  nuage(u, c) { const x = u.x1, z = u.z1, y = (u.y || 0) + .5; this.sc.jet(12, (i, n) => ({ x, y, z, vx: Math.cos(i / n * PI2) * 2.4, vz: Math.sin(i / n * PI2) * 2.4, vy: R(-.2, 1.4), fr: 3, t: R(.5, .8), d: 1, r0: .35, r1: .95, c, a: .9 })); this.sc.jet(8, () => ({ x, y, z, vx: R(3), vy: R(1, 4), vz: R(3), g: 6, t: .8, d: 2, r0: .16, r1: .06, c: C.or, vr: 8 })); },
  /* une carte change de corps (la Voyante transforme en poule) */
  muter(u, e) {
    const h = this.mod[e.k]; if (!h) { u.k = e.k; u.d = D(e); return; } const a = u.p, d = D(e); u.p = new Perso(h, u.eq === this.moi ? 0 : 1); u.k = e.k; u.d = d; u.ech = (d.ech || 1) * 1.2 * (e.k === 'poule' ? 1.45 : 1); u.h = h.h * u.ech; u.vh = d.vol ? (['pigeon', 'montgolfiere'].includes(e.k) ? 1.9 : 1.5) : 0; u.vol = d.vol; u.cache = h.meta.hide ? h.idx[h.meta.hide] : undefined; u.p.mesh.scale.setScalar(u.ech); u.p.mesh.position.copy(a.mesh.position); u.p.mesh.rotation.y = u.ang; this.sc.s.add(u.p.mesh); a.jeter(); u.at = -9; u.charge = 0; this.couleur(u);
  },
  /* ---------- patrons à côté du bistrot */
  async patrons(S) {
    if (this.pat) return; this.pat = []; const vus = [0, 0];
    await Promise.all(S.j.map(async (j, i) => { const n = vus[j.eq]++, c = camp(j.eq), h = await charger(`modeles/${j.pat}.bin`); if (!this.pat) return; const m = new Perso(h, j.eq === this.moi ? 0 : 1); m.mesh.position.set((n ? -1 : 1) * 2.75, 0, 14.7 * c); m.mesh.rotation.y = c > 0 ? Math.PI : 0; m.mesh.scale.setScalar(1.3); this.sc.s.add(m.mesh); this.pat[i] = { m, at: -9, eq: j.eq, c }; }));
  },
  pouvoir(e) {
    const sc = this.sc, son = this.son, c = camp(e.eq), col = e.eq === this.moi ? C.bleu : C.rouge;
    if (e.p === 'germaine') { son.joue('tchin', 0, 1); for (const u of this.u.values()) if (u.e.tour && u.eq === e.eq && !u.mort) { sc.jet(16, () => ({ x: u.x1 + R(1), y: R(2, 4), z: u.z1 + R(1), vx: R(1), vy: R(1, 3), vz: R(1), g: 5, t: 1, d: 10, r0: .2, r1: .1, c: [1, .16, .36] })); sc.marque({ x: u.x1, z: u.z1, r0: .4, r1: 2.8, t: .8, c: [1, .25, .45], k: 0, add: 1 }); } }
    else if (e.p === 'raymond') { son.joue('vent', 0, 1); sc.secousse = Math.max(sc.secousse, .4); }
    else if (e.p === 'lulu') { son.joue('guitare', 0, 1); for (let i = 0; i < 4; i++) this.apres(i * .14, () => sc.marque({ x: 2.7, z: 14.7 * c, r0: 1, r1: 26, t: 1.1, c: i % 2 ? C.rose : C.or, k: 0, a: .5 })); for (const u of this.u.values()) if (!u.bat && u.eq === e.eq && !u.mort) sc.jet(7, () => ({ x: u.x1, y: .6, z: u.z1, vx: R(2), vy: R(1, 4), vz: R(2), g: 4, t: .8, d: 6, r0: .2, r1: .3, c: C.or, rot: R(.4), net: 1 })); }
    else { son.joue('silence', 0, 1); for (let i = 0; i < 14; i++) sc.p({ x: R(8.5), y: R(.4, 2.5), z: c * R(1, 14), vy: .3, t: R(.8, 1.6), d: 6, r0: .25, r1: .4, c: [.75, .78, .9], rot: R(.4), net: 1, a: .7 }); sc.marque({ x: 0, z: 7.5 * c, r0: 9, t: 1.4, c: [.6, .65, .9], k: 1, a: .45 }); }
  },
  /* ---------- surprises d'arène */
  surprise(e) {
    const sc = this.sc, son = this.son; this.surSurprise && this.surSurprise(e);
    switch (e.c) {
      case 'marche': son.joue('klaxon', -5, 1); break; case 'cuisine': son.joue('roule', 0, 1); break; case 'foire': son.joue('bonus', 0, 1); break; case 'volcan': son.joue('gros', 0, .8); sc.secousse = .9; break; case 'toits': son.joue('tonnerre', 0, .6); break;
      case 'plage': son.joue('vague', 0, 1); for (let i = 0; i < 9; i++) for (const s of [1, -1]) this.apres(R(0, .5), () => sc.marque({ x: -8.4 + i * 2.1, z: s * R(1.6, 2.4), r0: 1.2, r1: 2.3, t: R(4, 5), c: [.42, .82, .9], k: 2, a: .65, g: R(0, 9), net: 1 })); this.temps(5, () => { for (const s of [1, -1]) if (Math.random() < .6) sc.p({ x: R(9), y: .1, z: s * 1.2, vz: s * R(2, 4.5), vy: R(1, 2.4), g: 6, t: .8, d: Math.random() < .5 ? 10 : 1, r0: .14, r1: .4, c: C.eau, a: .8 }); }); break;
      case 'ski': son.joue('vent', 0, 1); this.temps(5, () => { sc.jet(5, () => ({ x: -11 + R(1), y: R(.2, 5), z: R(15), vx: R(12, 19), vy: R(-1, .3), t: R(.9, 1.4), d: Math.random() < .5 ? 8 : 0, r0: .13, r1: .16, c: C.blanc, a: .85, vr: 4 })); }); break;
      case 'metro': { son.joue('gong', 0, .9); for (const s of [1, -1]) { const o = this.objet('rame', 1.15); this.temps(2.2, (k) => { o.mesh.position.set(s * 10.6, 0, s * (24 - 48 * k)); o.mesh.rotation.y = s > 0 ? Math.PI : 0; }, () => o.jeter()); } break; }
      case 'versailles': son.joue('vague', 0, .8); for (const X of [2.8, -2.8]) for (const Z of [5, -5]) { const o = this.objet('jetdeau', 1.7), k = sc.marque({ x: X, z: Z, r0: 1.7, c: C.eau, k: 5, a: .9 }); this.temps(6.6, (u) => { const t = u * 6.6, a = doux(t * 2) * doux((6.6 - t) * 2); o.mesh.position.set(X, -1.9 + 1.95 * a, Z); o.mesh.scale.set(1.7, 1.7 * (1 + .08 * Math.sin(t * 13)), 1.7); o.mesh.rotation.y = t * 1.4; if (Math.random() < .5) sc.p({ x: X + R(.5), y: 1.6 * a, z: Z + R(.5), vx: R(1.6), vy: R(1, 2), vz: R(1.6), g: 7, t: .8, d: 10, r0: .12, r1: .06, c: C.eau }); }, () => { o.jeter(); k.fin = 1; }); } break;
      case 'lune': son.joue('fantome', 0, .7); this.temps(5, () => { if (Math.random() < .5) sc.p({ x: R(9), y: R(.1, 1), z: R(14), vy: R(.6, 1.6), t: 1.8, d: 4, r0: .15, r1: .3, c: [1, .95, .6], add: 1 }); }); break;
    }
  },
  /* objets pilotés par l'état : camion, trampoline, balai, camionnette, rouleaux, lots */
  suivre(S) {
    const F = (this.fix ||= new Map()), vus = new Set(); const met = (id, n, k, x, z, ry, extra = {}) => { vus.add(id); let o = F.get(id); if (!o) { o = { m: this.objet(n, k, extra.eq ?? 0), x0: x, z0: z, x1: x, z1: z, t: 0 }; F.set(id, o); } o.x0 = o.x1; o.z0 = o.z1; o.x1 = x; o.z1 = z; o.ry = ry; Object.assign(o, extra); return o; };
    for (const s of S.sorts) {
      s.vid ||= `s${s.k}${s.x}${s.z}${S.t - s.t}`; const eq = s.eq === this.moi ? 0 : 1;
      if (s.k === 'camion' && s.cx !== undefined) met(s.vid, 'camion', 1.3, s.cx, s.z, s.dir > 0 ? Math.PI / 2 : -Math.PI / 2, { r: 'camion', eq });
      if (s.k === 'trampoline') met(s.vid, 'trampoline', 1.75, s.x, s.z, 0, { r: 'trampo', eq, age: s.t / HZ, reste: (72 - s.t) / HZ });
      if (s.k === '_balai' && s.F !== undefined) { const c = camp(s.eq); this.sc.jet(9, () => ({ x: R(9), y: R(.1, .8), z: c * s.F + R(.4), vz: -c * R(4, 8), vy: R(.5, 2), vx: R(1), fr: 1.5, t: R(.4, .8), d: 1, r0: .3, r1: 1.1, c: C.poussiere, a: .7 })); met(s.vid, 'balaige', 1, 0, c * s.F, c > 0 ? Math.PI : 0, { r: 'balai', eq }); }
    }
    const u = S.sur; if (u && u.x !== undefined) { if (u.k === 'marche') met('livreur', 'camionnette', 1.05, u.x, 0, Math.PI / 2, { r: 'livreur' }); if (u.k === 'cuisine') for (const s of [1, -1]) met('rl' + s, 'rouleau', 1.05, 0, s * u.x, 0, { r: 'rouleau', s }); }
    for (const c of S.lots) met('l' + c.x + ',' + c.z, 'caisse', 1.25, c.x, c.z, 0, { r: 'lot', age: (S.t - c.t) / HZ });
    for (const [id, o] of F) if (!vus.has(id)) { if (o.r === 'trampo') this.poussiere(o.x1, o.z1, 8, 1.6); o.m.jeter(); o.halo && (o.halo.fin = 1); F.delete(id); }
  },
  rendre2(a, dt) {
    const sc = this.sc, H = this.t; if (this.fix) for (const o of this.fix.values()) {
      const m = o.m.mesh, x = o.x0 + (o.x1 - o.x0) * a, z = o.z0 + (o.z1 - o.z0) * a; o.t += dt; m.position.set(x, 0, z); m.rotation.y = o.ry;
      if (o.r === 'camion' || o.r === 'livreur') { m.position.y = (o.r === 'livreur' ? .02 : 0) + Math.abs(Math.sin(H * 17)) * .06; m.rotation.z = Math.sin(H * 23) * .02; const d = Math.sign(o.x1 - o.x0) || 1; if (Math.random() < dt * 40) sc.p({ x: x - d * 2, y: .3, z: z + R(.7), vx: -d * R(1, 3), vy: R(.3, 1.2), t: .8, d: 1, r0: .25, r1: .9, c: [.75, .72, .68], a: .7 }); if (o.r === 'camion' && Math.random() < dt * 14) sc.p({ x: x - d, y: 2.2, z: z + R(.6), vx: -d * 2, vy: R(1, 3), vz: R(2), g: 8, t: 1, d: 11, r0: .16, c: [.3, .32, .36], vr: 8, sol: 1 }); if (!o.kl) { o.kl = 1; this.son.joue('klaxon', -d * 8, 1); } }
      else if (o.r === 'trampo') { const f = doux(o.age * 4) * doux((o.reste || 0) * 5), i = Math.max(0, (this.tbo || 0) - H); m.scale.set(1.75 * (.3 + .7 * f), 1.75 * f * (1 - .45 * Math.sin(i * 26) * i * 3), 1.75 * (.3 + .7 * f)); m.rotation.y = H * .3; }
      else if (o.r === 'rouleau') { m.position.y = .4; m.rotation.x = o.s * H * 9; if (Math.random() < dt * 22) sc.p({ x: x + R(1.6), y: .1, z: z - o.s * .3, vy: R(.4, 1), t: .6, d: 1, r0: .15, r1: .6, c: [1, .95, .85], a: .7 }); }
      else if (o.r === 'lot') { const f = Math.min(1, o.age / .6), k = o.age; m.position.y = .15 + 9 * (1 - f * f) + (f >= 1 ? Math.abs(Math.sin(H * 3)) * .22 : 0); m.rotation.y = H; o.halo ||= sc.marque({ x, z, r0: 1.1, c: C.or, k: 5, a: .9 }); if (Math.random() < dt * 7) sc.p({ x: x + R(.6), y: R(.3, 1.2), z: z + R(.6), vy: .7, t: .8, d: 4, r0: .2, r1: .02, c: C.or, add: 1 }); }
      else if (o.r === 'balai') { m.position.y = .55 + Math.abs(Math.sin(H * 14)) * .15; m.rotation.z = Math.sin(H * 14) * .12; }
    }
    if (this.pat) for (const p of this.pat) if (p) { const an = p.m.anim; if (an.nom === 'attack' && an.fini() || H - p.at > 1.8 && an.nom === 'attack') an.joue('idle', { fondu: .25 }); if (this.fete === p.eq && an.nom === 'idle' && p.m.h.clips.win) an.joue('win', { fondu: .3 }); an.avance(dt); p.m.maj(); }
  },
  effetPose(f, x, z) {
    const sc = this.sc, J = (n, d, c, o = {}) => this.apres(.3, () => sc.jet(n, (i, m) => ({ x: x + R(.4), y: .3, z: z + R(.4), vx: Math.cos(i / m * PI2) * R(1.5, 3), vz: Math.sin(i / m * PI2) * R(1.5, 3), vy: R(2.5, 5), g: 7, t: R(.8, 1.2), d, r0: .18, r1: .1, c: c[i % c.length], vr: 6, net: 1, ...o })));
    ({ p_confettis: () => J(24, 15, [C.bleu, C.blanc, C.rouge, C.or]), p_coeurs: () => J(14, 5, [C.rose, [1, .25, .4]], { rot: 0, vr: 0, r0: .12, r1: .3, g: 3 }), p_etoiles: () => J(16, 2, [C.or, [1, .95, .7]]), p_notes: () => J(14, 6, [C.violet, C.bleu, C.rose], { rot: 0, vr: 0, r0: .15, r1: .28, g: 3 }), p_plumes: () => J(18, 9, [C.blanc, [1, .85, .6]], { g: 2, fr: 1.4, t: 1.5 }), p_bulles: () => J(16, 3, [C.eau, [.6, .85, 1]], { g: -.5, fr: 1.6, r0: .08, r1: .26, vr: 0, rot: 0 }), p_flammes: () => J(20, 7, [[1, .5, .1], [1, .75, .2]], { add: 1, g: 2, r0: .4, r1: .05, rot: 0, vr: 0 }), p_eclairs: () => { J(12, 4, [C.bleu, C.blanc], { add: 1 }); this.apres(.3, () => this.temps(.25, (k) => { for (let i = 0; i < 3; i++) sc.eclair({ x, y: .2, z }, { x: x + R(1.6), y: R(1.5, 3), z: z + R(1.6) }, [160, 215, 255], .06, 1 - k); })); } })[f]?.();
  },
  propre2() { if (this.fix) { for (const o of this.fix.values()) o.m.jeter(); this.fix.clear(); } if (this.pat) { for (const p of this.pat) p && p.m.jeter(); this.pat = null; } for (const m of this.zo.values()) { if (m.ob) m.ob.jeter(); if (m.es) for (const o of m.es) o.jeter(); } this.zo.clear(); },
  sort2(e) {
    const { x, z } = e, sc = this.sc, son = this.son, c = e.eq === this.moi ? C.bleu : C.rouge;
    if (e.c === 'banane') { son.joue('saut', x, .8); [[0, 0], [1.4, .9], [-1.4, .9], [.9, -1.4], [-.9, -1.4]].forEach((p, i) => { const o = this.objet('banane', 1.15), X = x + p[0], Z = z + p[1], c0 = camp(e.eq) * 14; this.temps(.6, (k) => { o.mesh.position.set(X * k, 5 * 4 * k * (1 - k) + .1, c0 + (Z - c0) * k); o.mesh.rotation.set(k * 12 + i, k * 7, 0); }, () => { o.jeter(); son.joue('splat', X, .25); }); }); }
    else if (e.c === 'camion') { const n = x >= 0 ? -1 : 1; for (const s of [1, -1]) this.temps(2.6, (k) => sc.ruban({ pts: [{ x: -9.2, y: .06, z: z + s * 1.45 }, { x: 9.2, y: .06, z: z + s * 1.45 }], w: .05, c: c.map((v) => v * 255), a: .75 * doux((1 - k) * 4) * (.6 + .4 * Math.sin(k * 40)), k: 1 })); for (let i = 0; i < 6; i++) this.apres(i * .09, () => sc.p({ x: n * (-7.5 + i * 3), y: .3, z, t: .5, d: 12, r0: .25, r1: .5, c, rot: 0, net: 1 })); }
    else if (e.c === 'trampoline') { son.joue('boing', x, .5); this.poussiere(x, z, 10, 1.8); }
  },
};
