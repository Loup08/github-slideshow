// Ce que la physique (chocs.js, moteur Jolt) change au jeu : les morts s'effondrent, les pierres roulent, les maisons s'empilent.
// Tout est décor : aucune règle n'en dépend, une partie à deux reste la même des deux côtés. Sans Jolt (navigateur trop vieux), le jeu fait comme avant.
import * as THREE from '../lib/three.module.min.js';
import { Monde, squelette } from './chocs.js';
import { sol, pente } from './terrain.js';
import { batis } from './decor.js';
import { SOLIDES } from './solides.js';
import { TROUPES, apresPose } from './troupe.js';
import { natif, X } from './mages.js';
import { J, ev } from './jeu.js';
import { coupes, releve, teinteSang, tache, flaque, sang } from './gore.js';
import { gerbe, FUMEE } from './effets.js';
import { objets } from './objets.js';

const V3 = THREE.Vector3, Qt = THREE.Quaternion, serre = (v, a, b) => v < a ? a : v > b ? b : v, va = (a, b) => a + (b - a) * natif(), W = new V3, H = new V3;
export const physique = { M: null, max: 12, duree: 14, objets: 90 }; const tombes = [];
export async function chargerPhysique() { try { const m = await import('../lib/jolt.min.js'); physique.M = new Monde(await m.default(), { sol: (x, y, z) => sol(x, y, z, 30), batis, solides: SOLIDES }); } catch (e) { console.warn('physique absente', e); } }

// ---------- les corps ----------
const SANS = new Set(['serael', 'ouroth', 'premier', 'heros']); // des roues et un livre : ceux-là se dissipent
const os = E => { if (E.chocs) return E.chocs; const g = E.m.geometry; return E.chocs = squelette(E.os, g.attributes.aOs.array, g.attributes.position.array, E.h); };
export function chuter(e, o = {}) { const M = physique.M, E = TROUPES[e.esp]; if (!M || !E || SANS.has(e.esp) || e.D?.fixe || e.pouleD || e.mage || e.pantin || !e.os || (e.perdus | 0) >= 1 << 20 || e.p.distanceTo(J.p) > 80 || tombes.length >= physique.max + 3) return null; // une hécatombe : au-delà, les suivants se dissipent comme avant
  const A = releve(E, e); if (!A || !A.every(Number.isFinite)) return null;
  let perdus = null; if (e.perdus) { perdus = new Uint8Array(E.nb); for (const q of coupes(E)) if (e.perdus & q.bit) for (const j of q.suite) perdus[j] = 1; }
  const gros = e.D.v > 10 || e.boss, k = gros ? .42 : .8, l = Math.hypot(o.kx || 0, o.kz || 0), dx = l ? o.kx / l : 0, dz = l ? o.kz / l : 0, f = l ? Math.min(7, 2 + (o.k || 0) * .5) * (gros ? .85 : 1) : 0, hv = Math.hypot(e.v.x, e.v.z), lim = hv > 13 ? 13 / hv : 1, tour = va(-1, 1), y0 = e.p.y, h = e.h; // le haut du corps part plus vite que les pieds : il bascule
  const c = M.tomber(os(E), E.nb, A, e.ech, perdus, p => { const u = serre((p.y - y0) / h, 0, 1.2), g = .35 + .95 * u; return { x: e.v.x * lim * k * g + dx * f * u + va(-.3, .3), y: serre(e.v.y, -14, 7) * k + f * .28, z: e.v.z * lim * k * g + dz * f * u + va(-.3, .3), wx: dz * f * .5, wy: tour * 1.2, wz: -dx * f * .5 }; }, 45 * Math.pow(h / 1.7, 2.2)); if (!c) return null;
  const t = { c, e, E, t: 0, fin: e.boss ? 9 : physique.duree, l0: e.lueur || 0, vy: 0, sonne: 0 }; e.chute = t; e.fonte = 0; e.heurt = null; tombes.push(t); const vifs = tombes.filter(q => q.t < q.fin - 1.3); for (let i = 0; i < vifs.length - physique.max; i++) vifs[i].fin = vifs[i].t + 1.3; return t; }
export const dissoudre = t => { t.fin = Math.min(t.fin, t.t + .7); };
function suivre(t, dt) { const { c, e } = t; t.t += dt; e.coup = Math.max(0, (e.coup || 0) - dt * 6); e.lueur = t.l0 * Math.max(0, 1 - t.t / 1.2); e.fonte = serre((t.t - t.fin + 1.2) / 1.2, 0, 1); // le regard s'éteint, puis le corps se défait
  const v = c.p.y - (t.y ?? c.p.y), w = dt > 0 ? v / dt : 0; t.y = c.p.y; if (t.vy < -3 && w > t.vy * .35 && t.t - t.sonne > .25) { t.sonne = t.t; const k = serre(e.h / 2.4, .4, 2.6), f = Math.min(1, -t.vy / 9); ev.son?.(k > 1.4 ? 'lourd' : 'pas', (.6 + f * .6) * Math.min(1.4, k + .3), c.p.x, c.p.z); gerbe(FUMEE, 3 + k * 4 * f | 0, c.p.x, c.p.y - .1, c.p.z, .4 * k, 1.5 + k, .9, .5 + k * .5, [.45, .40, .33]); if (k > 1.4 && c.p.distanceTo(J.p) < 40) J.choc = Math.max(J.choc, .16 * f * k); if (sang.oui) flaque(c.p, 2, .5 * k, teinteSang(e)); } t.vy = w; e.c.copy(c.p); }
export function dessinerCorps(FR) { for (const t of tombes) { S.center.copy(t.c.p); S.radius = t.e.h * 1.3; if (TROUPES[t.e.esp] !== t.E || !FR.intersectsSphere(S) || t.E.k >= t.E.max) continue; t.E.poserCorps(t.c.T, t.e); apresPose.f?.(t.E, t.e); } for (const f of fantomes) if (f.t > .05) f.E.poserCorps(f.T, f.e); } const S = new THREE.Sphere;

// ---------- les objets ----------
const libre = (x, z) => physique.M && physique.M.objets.size < physique.objets && Math.hypot(x - J.p.x, z - J.p.z) < 70;
objets.pierre = (x, y, z, vx, vy, vz, s) => { if (!libre(x, z)) return null; const a = natif() * 6.28; return physique.M.poser(new V3(x, y, z), new Qt().setFromAxisAngle(W.set(va(-1, 1), 1, va(-1, 1)).normalize(), a), W.set(vx, vy, vz), H.set(va(-7, 7), va(-4, 4), va(-7, 7)), [s * .62, s * .52, s * .58], 30 * s * s * s + 2); };
objets.pan = (g, d) => { if (!libre(g.p.x, g.p.z)) return null; const s = g.s * .8; return physique.M.poser(g.p.clone(), g.q.clone(), g.v, g.w, d.map(v => Math.max(.08, v * s)), 60 + d[0] * d[1] * d[2] * 30); };
objets.oter = x => physique.M.oterObjet(x); objets.oterBati = b => physique.M?.oterBati(b);
export const pousser = (x, y, z, r, f, dir) => { const M = physique.M; if (M && (M.corps.size || M.objets.size)) M.souffler(x, y, z, r, f, dir); };

export function majPhysique(dt) { const M = physique.M; majFantomes(dt); if (!M || !(dt > 1e-5)) return; if (M.corps.size || M.objets.size) M.mage(J.p, .34 * J.ech, 1.8 * J.ech, dt); M.avancer(dt); for (let i = tombes.length - 1; i >= 0; i--) { const t = tombes[i]; suivre(t, dt); if (t.t > t.fin || TROUPES[t.e.esp] !== t.E || t.c.p.y < -40) { M.oterCorps(t.c); tombes.splice(i, 1); } } }
export function viderPhysique() { fantomes.length = 0; tombes.length = 0; physique.M?.vider(); }

// ---------- l'esquive laisse des silhouettes ----------
const fantomes = []; let tF = 0;
export function tracer(E, e, vite, dt, c) { if (!E || X.m) return; tF -= dt; if (!vite || tF > 0 || fantomes.length > 5) return; tF = .045; const a = (E.k - 1) * E.lg * 4; if (a < 0) return; fantomes.push({ E, t: 0, T: E.T.slice(a, a + E.nb * 12), e: { chev: e.chev, pal: e.pal, perdus: e.perdus, ombre: 1, teinte: [c[0] * .5, c[1] * .5, c[2] * .5], fonte: .3, lueur: 0 } }); }
function majFantomes(dt) { for (let i = fantomes.length - 1; i >= 0; i--) { const f = fantomes[i]; f.t += dt; f.e.fonte = .32 + f.t / .36 * .68; if (f.t > .36) fantomes.splice(i, 1); } }
