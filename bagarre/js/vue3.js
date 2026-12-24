/* BAGARRE FUNÈBRE — effets du monde horreur : peur, mains, sang, glas, os qui volent, minuit. */
import { camp } from './sim.js';
const R = (a = 1, b) => (b === undefined ? (Math.random() - .5) * 2 * a : a + Math.random() * (b - a)), PI2 = Math.PI * 2, doux = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const C = { os: [.86, .80, .62], sang: [.78, .07, .09], vert: [.42, 1, .55], terre: [.36, .27, .19], pale: [.80, .92, 1], noir: [.07, .05, .09], brume: [.45, .52, .55], or: [1, .78, .35] };
export const TAILLE3 = { crane: 1.15, corbeau: 1.05, toile: 1.25, stele: 1.35, follet: 1.35, larme: 1.4 };
export const HAUT3 = { veilleur: 1.5, cercueil: 1.7 };
export const POSE3 = { affame: 'goule', bete: 'hurle', decapite: 'tranche', epouvantail: 'corbeau', araignee: 'pattes', croque: 'grogne', dame: 'cri', poupee: 'boitier', veilleur: 'oeil', cercueil: 'grince', ankou: 'faux', puits: 'bulle', boite: 'boitier' };
export const ATT3 = { epouvantail: ['corbeau', .55], araignee: ['toile', .5], veilleur: ['oeil', .3], decapite: ['tranche', .8], ankou: ['faux', .7], cercueil: ['grince', .5], croque: ['grogne', .55], colonne: ['follet', .35], bistrot: ['follet', .45], affame: ['goule', .12], bete: ['grogne', .4], poupee: ['ciseaux', .4], noye: ['bulle', .3], squelette: ['os', .25] };
export const TRACE3 = { follet: [7, [.35, 1, .5], .26, 1], larme: [10, C.sang, .12, 0], crane: [10, C.sang, .11, 0], corbeau: [9, [.12, .11, .16], .14, 0], toile: [0, [.9, .9, .84], .09, 0], stele: [1, [.5, .5, .5], .16, 0] };
/* orientation des projectiles du monde horreur */
export const VOL3 = { follet: (m, q, an) => m.rotation.set(-(q.in || 0), an, 0, 'YXZ'), larme: (m, q, an) => m.rotation.set(-(q.in || 0), an, 0, 'YXZ'), stele: (m, q, an) => m.rotation.set(0, an, Math.sin(q.t * 9) * .15), crane: (m, q, an) => m.rotation.set(q.t * 11, an, 0, 'YXZ'), corbeau: (m, q, an) => { m.rotation.set(-(q.in || 0), an, Math.sin(q.t * 21) * .35, 'YXZ'); m.scale.y = 1.05 * (1 + .45 * Math.sin(q.t * 27)); }, toile: (m, q, an) => m.rotation.set(q.t * 7, an, q.t * 5, 'YXZ') };
export const ZONES3 = { mains: [2, [.10, .07, .05], .72, 0], fosse: [3, [.10, .07, .05], .95, 0], sang: [2, [.42, .03, .05], .62, 0] };
export const CLES3 = { fauche: 'squelette' };
export const PLUS3 = {
  evt3(e, u) {
    const sc = this.sc, son = this.son, U = (id) => this.u.get(id), s = e.s ? U(e.s) : null, pos = (q, h = .5) => ({ x: q.x1, y: (q.y || 0) + q.h * h, z: q.z1 });
    switch (e.k) {
      case 'peur': if (u) { u.peurT = this.t; sc.p({ ...pos(u, 1.18), vy: .7, t: .9, d: 12, r0: .12, r1: .34, c: [1, .95, .6], rot: 0, net: 1 }); if (this.t - (this.dp || -9) > .35) { this.dp = this.t; son.joue('peur', u.x1, .5); } } break;
      case 'effroi': if (u) { u.p.anim.joue('special', { force: true, fondu: .1 }); son.joue('corbeau', u.x1, .9); sc.marque({ x: u.x1, z: u.z1, r0: .3, r1: e.r + .8, t: .7, c: [.9, .75, .3], k: 0 }); this.plumes(u.x1, 1.4, u.z1, 14); } break;
      case 'cri': if (s) { son.joue('cri', s.x1, .9); for (let i = 0; i < 3; i++) this.apres(i * .1, () => { sc.marque({ x: s.x1, z: s.z1, r0: .4, r1: 3.4, t: .6, c: i % 2 ? C.pale : C.vert, k: 0, a: .7 }); sc.p({ ...pos(s, .75), t: .45, d: 3, r0: .3, r1: 2.1, c: C.pale, add: 1, rot: 0 }); }); sc.secousse = Math.max(sc.secousse, .18); } break;
      case 'hante': if (u) { son.joue('fantome', e.x, .7); for (const [x, z, n] of [[e.x, e.z, 10], [e.X, e.Z, 14]]) sc.jet(n, () => ({ x: x + R(.35), y: R(.2, 1.9), z: z + R(.35), vx: R(.7), vy: R(.4, 1.5), vz: R(.7), t: R(.5, .9), d: 1, r0: .2, r1: .75, c: C.pale, a: .65 })); u.vis = 0; } break;
      case 'hurle': if (u) { son.joue('hurle', u.x1, .9); sc.marque({ x: u.x1, z: u.z1, r0: .4, r1: 3.2, t: .55, c: [.9, .2, .15], k: 0, a: .8 }); } break;
      case 'gobe': if (s) { s.pl = 1; son.joue('gobe', s.x1, 1); sc.jet(10, () => ({ x: e.x + R(.3), y: .6, z: e.z + R(.3), vx: (s.x1 - e.x) * 3 + R(1), vy: R(1, 3), vz: (s.z1 - e.z) * 3 + R(1), g: 6, t: .5, d: 10, r0: .15, r1: .06, c: C.sang })); if (u) { u.dedans = 1; if (u.so) for (const m of u.so) m.a = 0; } } break;
      case 'digere': if (s) { s.pl = 1; son.joue('rot', s.x1, .8); s.p.bouche(this.w1); const { x, y, z } = this.w1; sc.jet(7, () => ({ x, y, z, vx: s.dx * R(1, 3) + R(.5), vy: R(.5, 2), vz: s.dz * R(1, 3) + R(.5), g: 1, t: 1, d: 1, r0: .1, r1: .45, c: [.45, .6, .25], a: .7 })); sc.jet(4, () => ({ x, y, z, vx: s.dx * R(2, 4) + R(1), vy: R(2, 4), vz: s.dz * R(2, 4) + R(1), g: 9, t: 1.1, d: 11, r0: .13, r1: .1, c: C.os, vr: 9, sol: 1, net: 1 })); } if (u) u.dedans = 1; break;
      case 'fauche': son.joue('os', e.x, .8); sc.marque({ x: e.x, z: e.z, r0: .2, r1: 1.5, t: .8, c: C.vert, k: 0, add: 1 }); this.ames(e.x, e.z, 6); break;
      case 'glas': { son.joue('glas', e.x, 1); sc.secousse = Math.max(sc.secousse, .35); for (let i = 0; i < 4; i++) this.apres(i * .12, () => sc.marque({ x: e.x, z: e.z, r0: .4, r1: e.r * 1.15, t: .8, c: i % 2 ? C.or : [.7, .6, .4], k: 0, a: .85 })); break; }
    }
  },
  plumes(x, y, z, n) { this.sc.jet(n, () => ({ x: x + R(.4), y, z: z + R(.4), vx: R(2.6), vy: R(.5, 3), vz: R(2.6), g: 1.6, fr: 1.3, t: R(.9, 1.6), d: 9, r0: .17, r1: .14, c: [.13, .12, .17], vr: R(5) })); },
  os(x, y, z, n) { this.sc.jet(n, () => ({ x: x + R(.3), y: y + R(.3), z: z + R(.3), vx: R(2.8), vy: R(1.5, 4.5), vz: R(2.8), g: 11, t: R(.8, 1.4), d: 11, r0: R(.08, .17), r1: .07, c: C.os, vr: R(12), sol: 1, net: 1 })); },
  ames(x, z, n) { this.sc.jet(n, () => ({ x: x + R(.4), y: R(.1, .6), z: z + R(.4), vx: R(.4), vy: R(1, 2.4), vz: R(.4), fr: .6, t: R(.7, 1.3), d: 7, r0: .22, r1: .04, c: [.35, 1, .5], add: 1, rot: 0 })); },
  terre(x, z, n, r = .5) { this.sc.jet(n, () => ({ x: x + R(r), y: .1, z: z + R(r), vx: R(1.8), vy: R(1.5, 4), vz: R(1.8), g: 11, t: R(.6, 1.1), d: 11, r0: R(.07, .17), r1: .06, c: Math.random() < .5 ? C.terre : [.2, .15, .12], vr: R(9), sol: 1, net: 1 })); },
  /* la mort chez les monstres ; renvoie vrai si tout est dit */
  mort3(e, u) {
    const x = u.x1, z = u.z1, y = this.alt(u); if (u.dedans && !u.e.lT) { u.mort = 2; return true; }
    if (e.c === 'squelette') { this.os(x, .5, z, 9); this.son.joue('os', x, .35); u.mort = .3; return true; }
    if (e.c === 'araignee') { this.sc.jet(16, () => ({ x: x + R(.4), y: .5, z: z + R(.4), vx: R(4), vy: R(1, 4), vz: R(4), g: 9, t: .8, d: 10, r0: .18, r1: .09, c: [.55, .75, .3] })); this.son.joue('splat', x, .8); this.son.joue('pattes', x, .7); }
    else if (e.c === 'cercueil') { this.debris(x, y + .3, z, 12, [.35, .22, .16], 4); this.son.joue('casse', x, .6); }
    else if (e.c === 'dame' || e.c === 'ankou') this.ames(x, z, 9); else if (e.c === 'epouvantail') { this.plumes(x, 1.2, z, 12); this.debris(x, .8, z, 8, [.75, .62, .3], 2.5); this.son.joue('corbeau', x, .4); }
    else if (e.c === 'veilleur') { this.sc.jet(8, () => ({ x, y, z, vx: R(2.5), vy: R(0, 3), vz: R(2.5), g: 8, t: .6, d: 10, r0: .13, r1: .06, c: C.sang })); this.son.joue('splat', x, .35); }
    this.son.joue('mort', x, u.d.n > 2 ? .22 : .5); return true;
  },
  /* chaque image : la peur se voit, les morts sortent de terre, le ventre garde ses prisonniers */
  unite3(u, e, x, z, top, dt, t) {
    const sc = this.sc, H = this.t;
    if (e.pe > t && Math.random() < dt * 6) sc.p({ x: x + R(.4), y: top - .1, z: z + R(.3), vy: .9, vx: R(.6), t: .55, d: 10, r0: .09, r1: .05, c: C.pale, rot: 0 });
    if (e.tenu > t && Math.random() < dt * 7) this.terre(x, z, 2, .3);
    if (u.k === 'dame' && Math.random() < dt * 9) sc.p({ x: x + R(.3), y: u.y + R(.1, .5), z: z + R(.3), vx: -u.dx * .5, vy: .2, vz: -u.dz * .5, t: .9, d: 1, r0: .12, r1: .42, c: C.pale, a: .35 });
    if (u.k === 'ankou' && Math.random() < dt * 5) sc.p({ x: x + R(.4), y: R(.05, .4), z: z + R(.4), vy: .4, t: 1, d: 1, r0: .15, r1: .5, c: [.12, .16, .14], a: .5 });
    if (u.k === 'puits' && Math.random() < dt * 3) sc.p({ x: x + R(.4), y: 1.1, z: z + R(.4), vy: .5, t: 1.4, d: 1, r0: .15, r1: .6, c: [.35, .55, .4], a: .45 });
    if (u.k === 'croque' && e.ven && Math.sin(H * 3 + e.id) > .97 && !u.pl) u.pl = 1;
  },
  zones3(z, m, reste, dt) {
    const sc = this.sc, moi = z.eq === this.moi;
    if (z.k === 'mains' || z.k === 'fosse') {
      if (!m.es) { const n = z.k === 'mains' ? 9 : 6; m.es = Array.from({ length: n }, (_, i) => { const o = this.objet('mainmort', 1, moi ? 0 : 1), a = i * 2.4, q = Math.sqrt((i + .4) / n) * z.r * .88; o.gx = Math.cos(a) * q; o.gz = Math.sin(a) * q; o.f = R(0, 6); o.k = R(.85, 1.2); return o; }); this.terre(z.x, z.z, 22, z.r * .8); this.son.joue('mains', z.x, 1); if (z.k === 'fosse') this.son.joue('casse', z.x, .6); }
      const f = Math.min(doux(m.v * 3.2), doux(reste * 3)); for (const o of m.es) { const X = z.x + o.gx, Z = z.z + o.gz, eau = Math.abs(Z) < 1.1 && Math.abs(Math.abs(X) - 5.5) > 1.2; o.mesh.position.set(X, -1.15 * o.k * (1 - f) - (eau ? .35 : 0), Z); o.mesh.scale.setScalar(o.k); o.mesh.rotation.set(Math.sin(this.t * 5 + o.f) * .22, o.f + Math.sin(this.t * 2.2 + o.f) * .7, Math.cos(this.t * 4.3 + o.f) * .22); }
      if (Math.random() < dt * 14) this.terre(z.x, z.z, 2, z.r * .8);
    } else if (z.k === 'sang') {
      if (!m.es) { m.es = [this.objet('nuee', 1.9, 0)]; this.son.joue('averse', z.x, .8); m.sf = this.t; } const f = Math.min(doux(m.v * 2), doux(reste * 2)); const o = m.es[0].mesh; o.position.set(z.x, 2.6 + 2 * (1 - f) + Math.sin(this.t * 1.7) * .1, z.z); o.rotation.y = Math.sin(this.t * .6) * .3; o.scale.setScalar(1.9 * (.4 + .6 * f)); if (this.t - m.sf > .5) { m.sf = this.t; this.son.joue('averse', z.x, .35); }
      if (f > .6) sc.jet(3, () => { const a = R(0, PI2), q = Math.sqrt(Math.random()) * z.r; return { x: z.x + Math.cos(a) * q, y: 3.2, z: z.z + Math.sin(a) * q, vy: -9, t: .34, d: 10, r0: .10, r1: .08, c: [.85, .08, .1], rot: 0, net: 1 }; }); if (Math.random() < dt * 18) { const a = R(0, PI2), q = Math.sqrt(Math.random()) * z.r; sc.marque({ x: z.x + Math.cos(a) * q, z: z.z + Math.sin(a) * q, r0: .05, r1: .34, t: .35, c: C.sang, k: 0 }); }
    }
  },
  sort3(e) {
    const { x, z } = e, sc = this.sc, son = this.son;
    if (e.c === 'mains') { son.joue('peur', x, .4); this.temps(.55, () => { if (Math.random() < .7) this.terre(x, z, 2, 2); }); }
    else if (e.c === 'glas') { const m = this.objet('cloche', 2.3, e.eq === this.moi ? 0 : 1); son.joue('grince', x, .6); this.temps(1.9, (k) => { const t = k * 1.9, a = doux(t * 3) * doux((1.9 - t) * 3.5); m.mesh.position.set(x, 1.1 + 5 * (1 - a), z); m.mesh.rotation.set(0, sc.cote > 0 ? 0 : Math.PI, t < .55 ? -.6 * doux(t * 2) : Math.sin((t - .55) * 9) * .75 * Math.exp(-(t - .55) * 1.1) - .6 * Math.max(0, 1 - (t - .55) * 9)); m.u.uVis.value = Math.min(1, (1.9 - t) * 3); }, () => m.jeter()); }
  },
  pouvoir3(e) {
    const c = camp(e.eq), son = this.son; if (e.p === 'veuve') { son.joue('orgue', 0, 1); for (const x of [0, -.6, .6]) { this.terre(x, 10.3 * c, 8, .5); this.ames(x, 10.3 * c, 5); } } else { son.joue('pelle', 0, 1); this.sc.secousse = Math.max(this.sc.secousse, .4); }
  },
  surprise3() { const sc = this.sc; this.son.joue('minuit', 0, 1); this.temps(6.5, (k) => { sc.noir = doux(k * 8) * doux((1 - k) * 6); if (Math.random() < .25) this.ames(R(9), R(14), 1); }, () => { sc.noir = 0; }); for (const X of [5.5, -5.5]) for (const s of [1, -1]) { this.terre(X, 5 * s, 14, .6); this.ames(X, 5 * s, 6); } },
};
