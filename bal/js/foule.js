// Les invités : valseurs, promeneurs, petits groupes, et le joueur. Tout se cale sur la valse.
import { THREE, etoffe } from './moteur.js';
export const TETES = ['volto', 'colombine', 'lune', 'chat', 'arlequin', 'peste'];
const DAME = { colombine: 1, chat: 1 };
const COUL = [['#4a0710', '#d8c4a0'], ['#06352b', '#cdbb98'], ['#0d1a45', '#b9b4c4'], ['#33104a', '#d2b28a'], ['#0b0b0e', '#6a0d16'], ['#5b2f0a', '#e0cfa6'], ['#0a3a47', '#d5c5a5'], ['#5c0f33', '#d9c2b0'], ['#8a7a58', '#5a0c14'], ['#1c2417', '#a88a4c']].map(c => c.map(x => new THREE.Color(x)));
const al = (a, b, t) => a + (b - a) * t, ang = (a, b, t) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; }, serre = (x, a, b) => Math.min(b, Math.max(a, x));
const TEMPO = 150 / 60;       // battements par seconde de la valse

/** hauteur du sol et obstacles (x, z du jeu) */
export class Lieu {
  constructor(info) { this.c = info.colonnes; this.e = info.escalier; }
  dem(k) { return 2.7 + 1.5 * Math.max(0, 1 - k / 10) ** 2; }
  hauteur(x, z) {
    const y = -z, E = this.e, ax = Math.abs(x); if (y > E.YP + .02) return ax < 5.35 ? E.ZP : 0; if (y < E.Y0 - 1) return 0;
    let k = (y - E.Y0) / E.PR; for (let i = 0; i < 4; i++) { const w = this.dem(k); k = (y - E.Y0 + .75 * (1 - serre(k, 0, E.N) / E.N) * Math.max(0, 1 - (x / w) ** 2)) / E.PR; }
    if (k <= -.5) return 0; const w = this.dem(Math.max(0, k)); if (ax < w - .3) return serre(k + .5, 0, E.N) * E.HM; return ax < w + .45 && k > -.4 ? 9 : 0;
  }
  libre(x, z, h, r = .36) {
    const y = -z; if (x < -7.85 || x > 7.6 || y < -12.5 || y > 12.4) return false; for (const c of this.c) if (Math.hypot(x - c[0], y - c[1]) < r + .44) return false; if (Math.hypot(Math.abs(x) - 4.39, y - 6.42) < r + .3) return false;   // colonnes, piliers du bas de l'escalier
   
    if (y < -11.05 && Math.abs(Math.abs(x) - 4.6) < 2.1 + r - .1) return false; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (Math.abs(this.hauteur(x + a, z + b) - h) > .52) return false; return true;
  }
}
class Lot {          // un modèle en deux finesses, dessiné en une fois
  constructor(scene, G, nom, n, mat) {
    this.m = [nom, nom + '_loin'].map(k => { const g = G[k].clone(); for (const [a, c] of [['iA', 4], ['iB', 4], ['iC', 3], ['iD', 3], ['iE', 3]]) g.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * c), c).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
  }
  zero() { for (const m of this.m) m.count = 0; }
  pose(pres, M, o) { const m = this.m[pres ? 0 : 1], i = m.count++, a = m.geometry.attributes; m.setMatrixAt(i, M); a.iA.setXYZW(i, ...o.A); a.iB.setXYZW(i, ...o.B); a.iC.setXYZ(i, o.c[0].r, o.c[0].g, o.c[0].b); a.iD.setXYZ(i, o.c[1].r, o.c[1].g, o.c[1].b); const e = o.habit; e ? a.iE.setXYZ(i, e.r, e.g, e.b) : a.iE.setXYZ(i, o.c[0].r * .22 + .016, o.c[0].g * .22 + .014, o.c[0].b * .22 + .017); }
  fin() { for (const m of this.m) { m.instanceMatrix.needsUpdate = true; for (const k of ['iA', 'iB', 'iC', 'iD', 'iE']) m.geometry.attributes[k].needsUpdate = true; m.visible = m.count > 0; } }
}
class Invite {
  constructor(tete, c, x, z, cap) { Object.assign(this, { tete, c, x, z, cap, h: 0, vx: 0, vz: 0, tr: 0, pas: Math.random() * 6, vit: 0, salut: 0, sT: 9, g: Math.random() * 100, ly: 0, lp: 0, but: null, att: Math.random() * 6 }); }
  saluer() { if (this.sT > 2.4) this.sT = 0; }
}
export class Foule {
  constructor(scene, G, info) {
    this.lieu = new Lieu(info); const mc = etoffe(false), mt = etoffe(true); this.lots = { couple: new Lot(scene, G, 'couple', 8, mc), domino: new Lot(scene, G, 'domino', 28, mc), dame: new Lot(scene, G, 'dame', 28, mc) }; for (const t of TETES) this.lots[t] = new Lot(scene, G, 'tete_' + t, 30, mt);
    this.ombres = this.ombre(scene, 48); this.valse = 1; this.phase = 0; this.t = 0; this.zero = { A: [0, 0, 0, 0], B: [0, 0, 0, 0] };
    this.couples = Array.from({ length: 7 }, (_, i) => ({ i, c: COUL[[0, 1, 3, 8, 2, 7, 6][i]], t: [i % 2 ? 'chat' : 'colombine', ['volto', 'peste', 'arlequin', 'volto', 'lune', 'volto', 'arlequin'][i]], r: 0, a: i * 1.3 }));
    // promenade : deux allées, une traverse devant les portes
    const N = this.noeuds = []; for (const s of [-1, 1]) for (const y of [-8.8, -4.4, 0, 4.4, 8.8]) N.push({ x: s * 7.05, z: -y, v: [] }); for (const x of [-4, -1.4, 1.4, 4]) N.push({ x, z: 9.55, v: [] }); const L = (a, b) => { N[a].v.push(b); N[b].v.push(a); };
    for (const o of [0, 5]) for (let i = 0; i < 4; i++) L(o + i, o + i + 1); L(0, 10); L(10, 11); L(11, 12); L(12, 13); L(13, 5);
    this.gens = []; const T = i => TETES[i % 6];
    for (let i = 0; i < 8; i++) { const k = [1, 3, 6, 8, 10, 12, 4, 9][i], g = new Invite(T(i * 5 + 1), COUL[(i * 3 + 1) % 10], N[k].x, N[k].z, i); g.n = k; g.marche = true; this.gens.push(g); }
    // petits groupes qui bavardent : devant les portes, au pied de l'escalier, entre deux colonnes (hors du passage et de la piste)
    for (const [x, z, l, a0] of [[0, 11.25, [5, 1, 0], .5], [4.6, -9, [2, 3], .9], [-4.6, -9, [0, 1, 4], 0], [-5.8, 0, [4, 1], 0], [5.8, 4.4, [2, 3], 0]]) l.forEach((t, i) => { const a = a0 + i * 2 * Math.PI / l.length, r = l.length > 2 ? .84 : .74, g = new Invite(T(t), COUL[(t * 2 + i * 3 + (z | 0) + 20) % 10], x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI); g.cap0 = g.cap; this.gens.push(g); });
    for (const [x, t, c] of [[-1.9, 0, 4], [2.0, 1, 3]]) { const g = new Invite(T(t), COUL[c], x, -11.5, x * -.12); g.h = info.escalier.ZP; g.cap0 = g.cap; this.gens.push(g); }
    this.moi = new Invite('volto', COUL[0], 0, 9.3, Math.PI); this.duo = null;
  }
  ombre(scene, n) { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; void main(){float r=length(v); gl_FragColor=vec4(0.,0.,0.,.78*pow(max(0.,1.-r),1.15));}' }), n); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m; }
  changer(o) { o.tete = TETES[(TETES.indexOf(o.tete) + 1) % 6]; o.c = COUL[(COUL.indexOf(o.c) + 3) % 10]; }
  // ---------- le joueur danse ----------
  /** invite la personne la plus proche dont la silhouette complète la sienne ; les deux se saluent */
  inviter() {
    const m = this.moi, d = o => Math.hypot(o.x - m.x, o.z - m.z), l = this.gens.filter(o => !!DAME[o.tete] !== !!DAME[m.tete] && o.h < .1).sort((a, b) => d(a) - d(b)), p = l[0]; if (!p || this.duo) return null;
    this.duo = { p, x0: p.x, z0: p.z, pret: false }; if (d(p) < 5) { p.cap = Math.atan2(m.x - p.x, m.z - p.z); m.cap = p.cap + Math.PI; } p.sT = m.sT = 0; p.vx = p.vz = m.vx = m.vz = 0; return p;
  }
  /** entre dans la ronde, à mi-chemin entre deux couples, au plus près */
  entrer() { const m = this.moi, D = this.duo; let b = 99; for (let i = 0; i < 6; i++) { const [x, z] = this.ronde(i + .5), q = Math.hypot(x - m.x, z - m.z); if (q < b) { b = q; D.i = i + .5; } } D.a = m.cap; D.pret = true; m.h = 0; const e = DAME[m.tete], f = e ? m : D.p, h = e ? D.p : m; D.c = { i: D.i, duo: true, c: f.c, habit: h.c[0], ch: h.c, t: [f.tete, h.tete], a: Math.random() * 6, x: m.x, z: m.z }; }
  /** quitte la ronde : le cavalier retrouve sa place, le joueur sort au premier endroit libre */
  quitter() {
    const m = this.moi, { p, x0, z0, c } = this.duo; this.duo = null; p.x = x0; p.z = z0; p.vx = p.vz = 0; p.att = 1; const ok = (x, z) => this.lieu.libre(x, z, 0) && this.lieu.hauteur(x, z) < .05 && this.couples.every(o => Math.hypot(o.x - x, o.z - z) > 1.5) && this.gens.every(o => Math.hypot(o.x - x, o.z - z) > 1.15);
    for (let r = 0; r < 9; r += .3) for (let k = 0; k < 16; k++) { const x = c.x + r * Math.cos(k * Math.PI / 8), z = c.z + r * Math.sin(k * Math.PI / 8); if (ok(x, z)) { m.x = x; m.z = z; m.h = 0; m.vx = m.vz = 0; m.capP = m.cap; return; } }
  }
  ronde(i) { const a = this.phase / 6 * .55 / 1.9 + i / 6 * Math.PI * 2; return [Math.cos(a) * 3.75, 1.7 + Math.sin(a) * 5.3]; }
  promener(g, dt) {
    const N = this.noeuds; if (g.att > 0) { g.att -= dt; g.vx *= .85; g.vz *= .85; g.cap = ang(g.cap, g.vue ?? g.cap, 1 - Math.exp(-dt * 2.2)); if (g.att <= 0) { const v = N[g.n].v.filter(k => k !== g.av || N[g.n].v.length < 2); g.av = g.n; g.n = v[Math.random() * v.length | 0] ?? g.n; g.dx = (Math.random() - .5) * (Math.abs(N[g.n].x) > 5 ? .5 : .9); g.dz = (Math.random() - .5) * .9; } return; }
    g.demi = (g.demi || 0) - dt; if (g.demi < 0 && g.av !== undefined) for (const o of this.gens) { // face à face dans une allée étroite : l'un des deux fait demi-tour
      if (o === g || !o.marche || this.gens.indexOf(o) > this.gens.indexOf(g)) continue; const ex = o.x - g.x, ez = o.z - g.z, q = Math.hypot(ex, ez); if (q < 1.75 && (ex * g.vx + ez * g.vz) / q > .3) { const a = g.n; g.n = g.av; g.av = a; g.demi = 2.5; break; } }
    const n = N[g.n], X = n.x + (g.dx || 0), Z = n.z + (g.dz || 0), dx = X - g.x, dz = Z - g.z, d = Math.hypot(dx, dz); if (d < .35) { if (Math.random() < .5) { g.att = 3 + Math.random() * 7; g.vue = Math.abs(n.x) > 5 ? (n.x > 0 ? 1 : -1) * Math.PI / 2 * (Math.random() < .6 ? 1 : -1) : Math.random() < .5 ? Math.PI : 0; } else g.att = .01; return; }
    let ax = dx / d, az = dz / d; for (const o of this.tous()) { if (o === g) continue; const ex = g.x - o.x, ez = g.z - o.z, q = Math.hypot(ex, ez); if (q < 1.5 && q > .01) { const k = (1.5 - q) * 1.5; ax += ex / q * k - ez / q * k * .6; az += ez / q * k + ex / q * k * .6; } }
    for (const [cx, cy] of this.lieu.c) { const ex = g.x - cx, ez = g.z + cy, q = Math.hypot(ex, ez); if (q < 1.2) { ax += ex / q * (1.2 - q) * 4; az += ez / q * (1.2 - q) * 4; } }
    const l = Math.hypot(ax, az) || 1, v = .95; g.vx = al(g.vx, ax / l * v, 1 - Math.exp(-dt * 4)); g.vz = al(g.vz, az / l * v, 1 - Math.exp(-dt * 4)); this.avancer(g, dt); g.cap = ang(g.cap, Math.atan2(g.vx, g.vz), 1 - Math.exp(-dt * 5));
  }
  *tous() { yield* this.gens; yield this.moi; }
  ecarter() { for (const g of this.gens) if (g.marche && g !== this.duo?.p) for (const o of this.gens) if (o !== g) { const ex = g.x - o.x, ez = g.z - o.z, q = Math.hypot(ex, ez), m = DAME[g.tete] || DAME[o.tete] ? 1.1 : .84; if (q < m && q > .001) { const k = (m - q) * (o.marche ? .5 : 1) / q; if (this.lieu.libre(g.x + ex * k, g.z + ez * k, g.h)) { g.x += ex * k; g.z += ez * k; } } } }
  avancer(g, dt) { // glisse le long des obstacles, écarte les gens
    let nx = g.x + g.vx * dt, nz = g.z + g.vz * dt; if (!this.lieu.libre(nx, nz, g.h)) { if (this.lieu.libre(nx, g.z, g.h)) nz = g.z; else if (this.lieu.libre(g.x, nz, g.h)) nx = g.x; else { nx = g.x; nz = g.z; } }
    for (const o of this.tous()) if (o !== g && Math.abs(o.h - g.h) < 1) { const ex = nx - o.x, ez = nz - o.z, q = Math.hypot(ex, ez), m = DAME[g.tete] || DAME[o.tete] ? 1.08 : .82; if (q < m && q > .001) { nx += ex / q * (m - q); nz += ez / q * (m - q); } }
    if (g === this.moi) for (const c of this.couples) { const ex = nx - c.x, ez = nz - c.z, q = Math.hypot(ex, ez), m = 1.35; if (q < m && q > .001) { nx += ex / q * (m - q); nz += ez / q * (m - q); } }
    if (!this.lieu.libre(nx, nz, g.h)) { nx = g.x; nz = g.z; } g.x = nx; g.z = nz; const h = this.lieu.hauteur(nx, nz); if (h < 8) g.h = al(g.h, h, 1 - Math.exp(-dt * 14));
  }
  suivre(g, dt) { // étoffe, pas, tête
    const v = Math.hypot(g.vx, g.vz), dc = ((g.cap - (g.capP ?? g.cap) + 9.4248) % 6.2832) - 3.1416; g.capP = g.cap; g.tr = al(g.tr, serre(dc / Math.max(dt, .001) * .16, -.55, .55), 1 - Math.exp(-dt * 6)); g.vit = al(g.vit, v, 1 - Math.exp(-dt * 7)); g.pas += dt * (g.vit * 4.6); g.sT += dt; const s = g.sT < 2.4 ? Math.sin(Math.PI * serre(g.sT / 2.4, 0, 1)) ** 1.0 : 0; g.salut = al(g.salut, s * .62, 1 - Math.exp(-dt * 9));
    const c = Math.cos(g.cap), n = Math.sin(g.cap), av = g.vx * n + g.vz * c, la = g.vx * c - g.vz * n; g.tx = al(g.tx || 0, la * .13, 1 - Math.exp(-dt * 5)); g.tz = al(g.tz || 0, av * .13, 1 - Math.exp(-dt * 5));
  }
  maj(dt, cam, loin = .75, fin = 25) {   // loin : personne ne se dessine plus près que ça ; fin : carré de la distance des modèles détaillés
    this.t += dt; this.phase += dt * TEMPO * this.valse; const V = this.valse, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), UN = new THREE.Vector3(1, 1, 1), Eu = new THREE.Euler(0, 0, 0, 'YXZ'), H = new THREE.Matrix4(), O = this.ombres; O.count = 0; for (const l of Object.values(this.lots)) l.zero(); this.ecarter();
    const om = (x, h, z, a, b, r) => { M.compose(P.set(x, h + .008, z), Q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r), new THREE.Vector3(a, 1, b)); O.setMatrixAt(O.count++, M); };
    const tete = (nom, MB, y, z, ya, pi, ro, c, pres) => { H.compose(P.set(0, y, z), Q.setFromEuler(Eu.set(pi, ya, ro)), UN).premultiply(MB); this.lots[nom].pose(pres, H, { ...this.zero, c }); };
    // valse : chaque couple tourne sur lui-même (un tour en six temps) et autour du médaillon
    for (const c of this.duo?.pret ? [...this.couples, this.duo.c] : this.couples) {
      const seul = c.i === 6, k = this.phase / 6, tour = k * .55 / 1.9, a = (seul ? -tour * 2 : tour + c.i / 6 * Math.PI * 2), R = seul ? [.75, .75] : [3.75, 5.3]; c.x = Math.cos(a) * R[0]; c.z = 1.7 + Math.sin(a) * R[1]; if (c.duo) for (const o of [this.moi, this.duo.p]) { o.x = c.x; o.z = c.z; } const b = this.phase, m3 = (b % 3) / 3, bal = Math.sin(m3 * Math.PI * 2 - .6);
      const rot = -k * Math.PI * 2 - .10 * Math.sin(b / 3 * Math.PI * 2) + c.a; Eu.set(.018 * Math.sin(b / 6 * Math.PI * 2) * V, rot, .028 * Math.sin(b / 3 * Math.PI) * V); const MB = new THREE.Matrix4().compose(P.set(c.x, .012 + .016 * (1 + bal) * V, c.z), Q.setFromEuler(Eu), UN), pres = cam.distanceToSquared(P) < fin;
      if (Math.hypot(cam.x - c.x, cam.z - c.z) < loin * .6 + .75) continue;
      this.lots.couple.pose(pres, MB, { A: [0, 0, -.30 * V, 0], B: [.15 + .5 * V, 0, .07 * V, c.i], c: c.c, habit: c.habit }); tete(c.t[0], MB, 1.60, .29, Math.PI - .35 + .1 * Math.sin(this.t * .5 + c.i), 0, .05, c.c, pres); tete(c.t[1], MB, 1.68, -.20, -.28 + .08 * Math.sin(this.t * .4 + c.i * 2), .03, 0, c.ch || c.c, pres); om(c.x, 0, c.z, 1.75, 2.15, rot);
    }
    for (const g of this.tous()) {
      const D = this.duo; if (D && (g === D.p || g === this.moi)) { if (D.pret) continue; this.suivre(g, 0.0001); g.sT += dt; g.salut = al(g.salut, .62 * Math.sin(Math.PI * serre(g.sT / 1.9, 0, 1)), 1 - Math.exp(-dt * 9)); g.vit *= .9; }
      else if (g !== this.moi) { if (g.marche) this.promener(g, dt * (.25 + .75 * V)); else { g.cap = ang(g.cap, g.cap0 + .12 * Math.sin(this.t * .23 + g.g), .05); if (Math.random() < dt * .018) g.saluer(); } const d = Math.hypot(this.moi.x - g.x, this.moi.z - g.z); let y = .35 * Math.sin(this.t * .31 + g.g) * Math.sin(this.t * .17 + g.g * 2); if (d < 3.2 && Math.abs(g.h - this.moi.h) < 1) { const w = ang(0, Math.atan2(this.moi.x - g.x, this.moi.z - g.z) - g.cap, 1); if (Math.abs(w) < 1.5) y = serre(w, -.62, .62); } g.ly = al(g.ly, y, 1 - Math.exp(-dt * 2.5)); g.lp = .05 * Math.sin(this.t * .9 + g.g) * (g.marche ? .4 : 1); }
      if (!(D && (g === D.p || g === this.moi))) this.suivre(g, dt); const da = DAME[g.tete], co = da ? 'dame' : 'domino', w = Math.min(1, g.vit / 1.2), bob = .014 * Math.abs(Math.sin(g.pas)) * w; Eu.set(.035 * w, g.cap, .016 * Math.sin(g.pas) * w + .006 * Math.sin(this.t * .8 + g.g)); const MB = new THREE.Matrix4().compose(P.set(g.x, g.h + bob, g.z), Q.setFromEuler(Eu), UN), pres = g === this.moi || cam.distanceToSquared(P) < fin;
      if (g !== this.moi && Math.hypot(cam.x - g.x, cam.z - g.z) < loin) continue;
      this.lots[co].pose(pres, MB, { A: [g.tx, g.tz, g.tr, g.pas], B: [w * .9, g.salut, 0, g.g], c: g.c }); const hy = (da ? 1.60 : 1.665) - .98, hz = da ? .01 : 0, cb = Math.cos(g.salut), sb = Math.sin(g.salut); tete(g.tete, MB, .98 + hy * cb - hz * sb, hy * sb + hz * cb, g.ly, g.salut * 1.25 + g.lp, 0, g.c, pres); const e = da ? 1.75 : 1.2; if (Math.abs(g.h - this.lieu.hauteur(g.x, g.z)) < .06 && (g.h < .05 || g.h > 2.1)) om(g.x, g.h, g.z, e, e, 0);
    }
    for (const l of Object.values(this.lots)) l.fin(); O.instanceMatrix.needsUpdate = true;
  }
}
