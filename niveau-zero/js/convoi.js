// Des centaines de morceaux de décor, quelques envois : le relief et la ville partageaient chacun un dessin par morceau, plusieurs centaines par image avec les ombres et le reflet.
// Ici les morceaux d'une même matière voyagent dans quelques grands wagons ; à chaque passe, on dit d'un seul coup à la carte graphique lesquels dessiner (WEBGL_multi_draw ; sans lui, three.js les dessine un par un).
import * as THREE from '../lib/three.module.min.js';
import { ombreur } from './commun.js';
const PLEIN = 65472, V = 32, I = 96, F = new THREE.Frustum, M = new THREE.Matrix4; // jamais le sommet 65535 : pour la carte graphique, il veut dire « coupe ici »
class Place { // les trous libres d'un wagon
  constructor(n) { this.l = [[0, n]]; }
  prendre(n) { const l = this.l; for (let i = 0; i < l.length; i++) { const q = l[i]; if (q[1] - q[0] >= n) { const a = q[0]; if ((q[0] += n) === q[1]) l.splice(i, 1); return a; } } return -1; }
  rendre(a, n) { const l = this.l, b = a + n; let i = 0; while (i < l.length && l[i][0] < a) i++; const g = l[i - 1], d = l[i], cg = g && g[1] === a, cd = d && d[0] === b; if (cg && cd) { g[1] = d[1]; l.splice(i, 1); } else if (cg) g[1] = b; else if (cd) d[0] = a; else l.splice(i, 0, [a, b]); }
}
class Wagon {
  constructor(C, nv) { const o = C.o, g = this.g = new THREE.BufferGeometry, ni = nv * o.ri | 0; this.sommets = new Place(nv); this.traits = new Place(ni); this.lots = [];
    this.a = o.attributs.map(([nom, T]) => { const a = new THREE.BufferAttribute(new T(nv * 4), 4, true); g.setAttribute(nom, a); return a; }); g.setIndex(this.i = new THREE.BufferAttribute(new (nv > 65535 ? Uint32Array : Uint16Array)(ni), 1));
    const m = this.m = ombreur(new THREE.Mesh(g, C.mat), o.calques); g.boundingSphere = new THREE.Sphere(new THREE.Vector3, 1e4); m.name = o.nom; m.frustumCulled = m.matrixAutoUpdate = false; if (o.pos) { m.position.set(...o.pos); m.updateMatrix(); } m.renderOrder = o.ordre || 0; m._multiDrawInstances = null; m._multiDrawCount = 0; m._multiDrawStarts = new Int32Array(64); m._multiDrawCounts = new Int32Array(64);
    m.onBeforeRender = (r, s, cam) => this.choisir(cam); C.scene.add(m); }
  choisir(cam) { const k = cam.layers.mask, m = this.m, l = CHOIX; let n = 0; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = F.planes, e = cam.matrixWorld.elements, trie = cam.isPerspectiveCamera;
    dehors: for (const o of this.lots) { if (!((o.v | o.vl) & k)) continue; for (let i = 0; i < 6; i++) { const p = P[i], q = p.normal; if (q.x * o.x + q.y * o.y + q.z * o.z + p.constant < -o.r) continue dehors; } if (trie) o.d = (o.x - e[12]) ** 2 + (o.y - e[13]) ** 2 + (o.z - e[14]) ** 2; l[n++] = o; }
    l.length = n; if (trie && n > 1) l.sort(PRES); if (m._multiDrawStarts.length < n) { m._multiDrawStarts = new Int32Array(n * 2); m._multiDrawCounts = new Int32Array(n * 2); } const S = m._multiDrawStarts, N = m._multiDrawCounts, b = this.i.array.BYTES_PER_ELEMENT; let c = 0;
    for (let i = 0; i < n; i++) { const o = l[i], leger = !(o.v & k); if (!(leger ? o.nl : o.ni)) continue; S[c] = (leger ? o.i + o.ni : o.i) * b; N[c++] = leger ? o.nl : o.ni; } m._multiDrawCount = c; l.length = 0; }
}
const CHOIX = [], PRES = (a, b) => a.d - b.d, dire = (a, d, n) => { a.addUpdateRange(d, n); a.needsUpdate = true; };
export class Convoi { // o : { nom, attributs: [[nom, type]], ri : place pour les triangles, par sommet ; calques ; ordre ; pos }
  constructor(scene, mat, o) { Object.assign(this, { scene, mat, o, wagons: [] }); }
  lot(x, y, z, r) { return { x, y, z, r, v: 0, vl: 0, w: null, s: 0, ns: 0, i: 0, ni: 0, nl: 0, pi: 0, d: 0 }; } // v : quelles caméras voient la version pleine, vl : la légère
  remplir(o, A, tri, leger, marque = 0) { this.vider(o); const nv = A[0].length >> 2, ni = tri.length, nl = leger ? leger.length : 0, ps = Math.ceil(nv / V) * V, pi = Math.ceil((ni + nl) / I) * I; let w = null, s = -1, i = -1;
    for (const c of this.wagons) { if ((s = c.sommets.prendre(ps)) < 0) continue; if ((i = c.traits.prendre(pi)) < 0) { c.sommets.rendre(s, ps); continue; } w = c; break; }
    if (!w) { this.wagons.push(w = new Wagon(this, Math.max(PLEIN, ps, Math.ceil(pi / this.o.ri / V + 1) * V))); s = w.sommets.prendre(ps); i = w.traits.prendre(pi); }
    Object.assign(o, { w, s, ns: ps, i, ni, nl, pi }); w.lots.push(o); A.forEach((t, k) => { w.a[k].array.set(t, s * 4); dire(w.a[k], s * 4, nv * 4); }); if (marque) { const t = w.a[0].array; for (let q = s * 4 + 3, f = q + nv * 4; q < f; q += 4) t[q] = marque; }
    const t = w.i.array; for (let q = 0; q < ni; q++) t[i + q] = tri[q] + s; for (let q = 0, d = i + ni; q < nl; q++) t[d + q] = leger[q] + s; dire(w.i, i, ni + nl); }
  vider(o) { const w = o.w; if (!w) return; w.sommets.rendre(o.s, o.ns); w.traits.rendre(o.i, o.pi); const l = w.lots, k = l.indexOf(o); l[k] = l[l.length - 1]; l.pop(); o.w = null; o.ni = o.nl = 0; }
}
