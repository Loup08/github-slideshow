// Le film d'ouverture : l'aube, le vaisseau, l'équipage au complet et tout ce qui nage dans le ciel.
import { THREE, U, al, serre, liss } from './base.js';
import { sol, monde } from './pont.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, douce = u => u * u * (3 - 2 * u), L3 = (a, b, u) => a.clone().lerp(b, u);
const mat = (x, y, z, rx, ry, rz, k = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(k, k, k));
const VIT = 9, AZ = 47 * PI / 180;
export class Cine {
  /** n : nombre de joueurs montrés (1 à 4) */
  constructor(J, Q, M, n, joue) {
    Object.assign(this, { J, Q, M, n: serre(n, 1, 4), joue, t: 0, i: -1, noir: 0, fini: false }); this.plans = this.scenario(); this.duree = this.plans.reduce((s, p) => s + p.d, 0);
    J.neuf({ graine: 77 }); monde.quai = J.quai = null; J.manoeuvre = null; J.raies.length = J.debris.length = J.degats.length = J.volants.length = J.betes.length = 0; J.phase = 'jeu'; J.v = VIT; J.p = 62; J.om = 0; J.orage = 0; J.secousse = 0; J.alt = 0; J.psi = AZ - .30; J.dep = [0, 0, 0]; J.t = 0; J.reg = 'clair';
    // la dernière image montre une île au loin : on choisit d'où partir pour l'avoir là
    J.explorer(); const f = [...J.iles.values()].filter(q => q).sort((a, b) => Math.hypot(a.X, a.Z) - Math.hypot(b.X, b.Z))[0], D = VIT * this.duree + f.R + 45, c = S(J.psi), d = C(J.psi); J.x = f.X - c * D + d * 40; J.z = f.Z - d * D + c * 40; J.explorer(); for (const e of J.E) Object.assign(e, { act: null, poste: null, porte: null, vx: 0, vz: 0, air: false, bot: true, frappe: null, ko: 0 });
  }
  placer(L) { this.J.E.forEach((e, i) => { const p = L[i]; e.cache = i >= this.n || !p; if (!p) return; const [x, z, cap, poste] = p; Object.assign(e, { x, z, cap, poste: poste || null, vx: 0, vz: 0, h: sol(x, z, 3) ?? 0 }); this.Q.a[i].neuf = true; }); }
  scenario() {
    const bord = [[0, 7.35, PI, 'barre'], [-2.9, -1.2, -PI / 2 - .25], [-2.95, .3, -PI / 2 + .12], [-2.9, -2.6, -PI / 2 - .5]], proue = { 1: [[0, -4.4, PI]], 2: [[-.55, -4.4, PI + .08], [.55, -4.2, PI - .05]], 3: [[0, -4.1, PI], [-1.05, -4.5, PI - .1], [1.05, -4.4, PI + .1]], 4: [[-.5, -4.2, PI + .03], [.55, -4.35, PI - .05], [-1.5, -4.5, PI - .12], [1.55, -4.6, PI + .12]] }[this.n];
    return [
      { d: 8.5, w: 0, f: 34, E: bord, a: [V(30, -2.5, 50), V(22, 2, 34)], b: [V(16, 6.5, -30), V(5, 4, -8)], titre: [2.6, 7.4] },                 // l'aube, le vaisseau file vers le soleil
      { d: 7.5, w: 0, f: 38, E: bord, a: [V(-37, .5, 15), V(-33, 6, -9)], b: [V(-9, 1, 2), V(-8, 1.6, 0)], dit: 'On dit qu’au bout du ciel dort un Léviathan.' },          // la baleine
      { d: 6.5, w: 1, f: 34, E: bord, a: [V(2.75, 3.25, 5.0), V(2.05, 3.05, 5.35)], b: [V(-.35, 2.85, 7.5), V(-.25, 2.8, 7.4)] },                    // à la barre
      { d: 7, w: 1, f: 36, E: this.n > 1 ? bord : [[-2.9, -1.2, -PI / 2 - .25]], a: [V(.5, 1.75, 3.7), V(-.3, 1.55, 2.5)], b: [V(-4.6, .95, -2.6), V(-4.4, 1.0, -3)], dit: 'Cinq gardiens portent les éclats qui le réveillent.' },     // au bastingage
      { d: 6.5, w: 0, f: 44, E: bord, a: [V(-10, -9, -24), V(9, -7, -20)], b: [V(0, .5, 4), V(-1, 1, 3)] },                                        // dessous : requins et raies
      { d: 6, w: 0, f: 40, E: bord, a: [V(25, 11, -20), V(23, 8, 2)], b: [V(3, 4.6, 0), V(2, 4, -4)] },                                    // mouettes
      { d: 10, w: 1, f: 42, E: proue, a: [V(.9, 1.55, .2), V(.3, 3.1, 4.6)], b: [V(.2, 1.35, -8), V(.4, 2.6, -30)], dit: 'Vous, vous avez un vaisseau.' }         // la proue, le soleil, l'île
    ];
  }
  maj(dt) {
    const J = this.J; this.t += dt; let t = this.t, i = 0; while (i < this.plans.length - 1 && t >= this.plans[i].d) t -= this.plans[i++].d; const p = this.plans[i]; if (i !== this.i) { this.i = i; this.placer(p.E); this.joue('plan', i); } this.tp = t; this.p = p;
    J.t += dt; J.heure = (.968 + .012 * this.t / this.duree) % 1; J.v = VIT; const x = J.x, z = J.z; J.om = .05 * S(J.t * .35); J.x += S(J.psi) * VIT * dt; J.z += C(J.psi) * VIT * dt; J.roue = al(J.roue || 0, 1.1 * S(J.t * .5), 1 - Math.exp(-dt * 2)); J.dep = [J.x - x, 0, -(J.z - z)]; if ((this.tx = (this.tx || 0) - dt) < 0) { this.tx = 1; J.explorer(); }
    // raies : elles passent sous l'objectif, puis montent avec le vaisseau
    const R = J.raies; while (R.length < 4) R.push({ id: -R.length - 1, x: 0, y: -40, z: 0, cap: PI, roulis: 0, tang: 0, ph: R.length * 1.7, e: 'vol', vx: 0, vy: 0, vz: 0 }); R.forEach((r, k) => { const q = J.t * .32 + k * 1.57; if (i === 4) { r.x = -7 + k * 4.4 + S(q) * 2; r.y = -5.5 - 1.6 * (k % 2) + S(q * 1.7); r.z = 9 - t * 3.2 + k * 2.4; r.roulis = .35 * C(q); r.tang = -.15; } else if (i === 6) { r.x = (k % 2 ? 1 : -1) * (13 + k * 3 + S(q) * 2); r.y = 2.5 + k + S(q * 1.3) * 1.5; r.z = 4 - t * 2.6 - k * 5; r.roulis = (k % 2 ? 1 : -1) * .25 + .2 * S(q); r.tang = -.08; } else if (i === 0) { r.x = 16 - k * 3.2 + S(q); r.y = -3.4 + k * .9 + S(q * 1.7) * .6; r.z = 30 - t * 5.5 - k * 4; r.roulis = .3 * S(q); r.tang = -.12; } else { r.x = 24 + k * 6; r.y = 6 + 2 * S(q); r.z = -10 + k * 7; } r.cap = PI + .12 * S(q); });
    this.noir = Math.min(serre(this.t / 1.6, 0, 1), serre((this.duree - this.t) / 1.1, 0, 1), i ? serre(t / .16, .35, 1) : 1); if (this.t >= this.duree) this.fini = true;
  }
  /** tout ce qui nage et vole ; B : l'afficheur des bêtes */
  peupler(B, dt) {
    const i = this.i, t = this.tp, T = this.J.t, M = this.M, banc = (x, y, z, n, r, k = 1.2, g = 0) => { for (let q = 0; q < n; q++) { const a = q * 2.4 + T * .35, l = r * (.25 + .75 * ((q * 37 % 23) / 23)); B.nager('poisson', mat(x + S(a) * l, y + C(a * 1.31 + q) * l * .45 + .25 * S(T * 1.6 + q), z + (q % 17) * r * .28 - r * 2 + S(q * 5.1) * .5, .10 * C(T * 1.7 + q), PI + .22 * S(T * .8 + q * .4), .25 * S(T + q), k * (.8 + .4 * (q * 13 % 7) / 7)), T * 12 + q * 1.3); } };
    const baleine = (x, y, z, tg, ro, k, ph = 0) => { B.nager('baleine', mat(x, y, z, tg, PI, ro, k), T * 1.25 + ph); if ((T + ph) % 6 < .9 && Math.random() < dt * 60) M.ne(6, x + (Math.random() - .5) * .4, y + 1.5 * k, z - 1.9 * k, { vx: (Math.random() - .5) * 1.4, vy: 4.5 + Math.random() * 2, vz: 3, s: .5, ds: 1.6, a: .5, d: 1.5, fr: .7 }); };
    if (i === 0) { banc(21 - t * .9, -1.8 + .3 * t, 22 - t * 1.7, 80, 2.8, 1); baleine(-24, -3 + S(T * .5) * 1.5, -34 + t, -.08, .05, 2.1, 1); }
    if (i === 1) { const u = t / 7.5, y = -12 + 11.2 * douce(serre(u * 1.5, 0, 1)) - 2.2 * douce(serre(u * 2 - 1.1, 0, 1)), tg = -.42 * (1 - serre(u * 1.7, 0, 1)) + .16 * serre(u * 2 - 1.1, 0, 1); baleine(-17, y, 5 - 5 * u, tg, .12 + .10 * S(T * .6), 1.75); baleine(-25.5, y - 4.6 + 2.4 * u, 11 - 7 * u, tg * .7, .2, .8, 2.4); if (u < .55) for (let q = 0; q < 3; q++) if (Math.random() < dt * 30) M.ne(6, -15 + (Math.random() - .5) * 5, y - 1.5, 8 * Math.random(), { vy: -1.5, vz: 5, s: 1.2, ds: 2, a: .30, d: 1.7 }); banc(-23, .6 + .4 * t, -10 + t * .5, 60, 2.4, .9); }
    if (i === 2) { baleine(-15 + t * .3, 2.6 + S(T * .5), 19 - t, -.05, .15, 1.4, 3); for (let q = 0; q < 4; q++) B.oiseau(-6 - q * 1.5 + S(T * .5 + q) * .8, 4.4 + q * .4 + S(T * .9 + q * 2) * .5, 15 + q * 1.6 - t * .7, PI, T * 7 + q * 1.8, 1, .15 * S(T + q)); }
    if (i === 3) { baleine(-16.5, -.6 + S(T * .55) * .9 + t * .12, 1.5 - t * .9, -.06, .22 + .08 * S(T * .4), 1.7, 4); banc(-8.6, 1.1 + .4 * S(T * .7), -5 + t * .3, 46, 1.5, .9); }
    if (i === 4) { for (let q = 0; q < 5; q++) { const a = q * 1.26 + T * .30; B.nager('requin', mat(S(a) * (8 + q), -3.6 - (q % 3) * 1.5 + S(T * .7 + q) * .6, C(a) * 7 - 3, .06 * S(T + q), PI + .7 * C(a), -.28 * S(a), 1.15 + .12 * (q % 3)), T * 3.6 + q * 1.4); } banc(3 - t, -6.2, -13 + t * .8, 80, 3.4, 1); }
    if (i === 5) { for (let q = 0; q < 12; q++) { const x = 17.5 - (q % 4) * 1.5 + S(T * .45 + q * 1.3) * 1.1, z = -9 + (q / 4 | 0) * 3.2 + t * 1.1 + C(T * .37 + q) * .8; B.oiseau(x, 7.4 + (q % 3) * .75 - t * .1 + S(T * .8 + q * 2) * .45, z, PI + .10 * S(T * .6 + q), T * (6.5 + (q % 4) * .3) + q * 1.9, 1.05, .22 * S(T * .5 + q)); } baleine(-19, -1.5 + S(T * .5), 3 - t * .7, -.04, -.1, 1.7, 1.5); }
    if (i === 6) { baleine(11.5 + t * .15, -.4 + S(T * .5) * 1.1 + t * .22, 1 - t * 1.7, -.10, -.18, 1.6, 2); for (let q = 0; q < 9; q++) { const s = q % 2 ? 1 : -1; B.oiseau(s * (3.5 + (q >> 1) * 1.3) + S(T * .5 + q) * .7, 4.2 + (q >> 1) * .55 + t * .14 + S(T * .9 + q * 2) * .4, -9 - (q >> 1) * 2.4 - t * .8, PI, T * 6.8 + q * 1.7, 1.05, .2 * S(T * .6 + q)); } banc(-9, .5 + S(T * .6) * .7 + t * .2, -9 - t * .8, 70, 2.3, 1.1); }
  }
  camera(cam) {
    const p = this.p, u = douce(serre(this.tp / p.d, 0, 1)) * .75 + .25 * serre(this.tp / p.d, 0, 1), por = innerWidth / innerHeight, W = p.w ? this.M.navire.matrixWorld : new THREE.Matrix4().makeRotationY(-this.J.psi), T = this.t, tr = p.w ? .010 : .05; const o = L3(p.a[0], p.a[1], u).add(V(S(T * .9) * tr, S(T * 1.23) * tr, C(T * .77) * tr)), v = L3(p.b[0], p.b[1], u);
    cam.up.set(0, 1, 0); cam.position.copy(o).applyMatrix4(W); cam.lookAt(v.applyMatrix4(W)); const f = por < 1 ? Math.min(75, p.f * 1.7) : por < 1.5 ? p.f * 1.12 : p.f; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); U.uMoi.value.w = 0; U.uCoupe.value.w = 0;
    if (this.i !== 0 && this.i !== 6) this.gene = null; else { this.gene ||= new Set(this.M.iles.filter(q => { const a = Math.atan2(q.x, -q.z) - this.J.psi; return Math.abs(Math.atan2(S(a), C(a))) < .55; })); for (const q of this.gene) q.m.visible = false; }      // rien ne doit cacher l'île et le soleil
    const s = U.uSun.value, P = cam.position; for (const n of this.nuages || []) if (n.haut) { const x = n.x - P.x, y = n.y - P.y, z = n.z - P.z, l = Math.hypot(x, y, z) || 1; n.k = liss(.10, .34, Math.acos(serre((x * s.x + y * s.y + z * s.z) / l, -1, 1)) - n.s * .45 / l); }      // le soleil reste dégagé
  }
  get titre() { const q = this.p?.titre; return !!q && this.tp > q[0] && this.tp < q[1]; }
  get texte() { const p = this.p; return p?.dit && this.tp > .9 && this.tp < p.d - .7 ? p.dit : ''; }
}
