// Les chemins : une petite carte autour du mage, refaite en continu, que tous les ennemis à pied descendent.
// Le monde se casse et se construit : rien ne peut être calculé d'avance, donc on relit le terrain par bandes, puis on propage la distance.
import { hy2 } from './calc.js';
import { hauteur } from './terrain.js';
import { batis } from './decor.js';
import { heurter, CHOC, SOLIDES } from './murs.js';
import { niveau, gele } from './eau.js';

const N = 76, M = N / 2, NN = N * N, BANDE = 5, ELAN = 1400, DUR = 250; // cases de 1 m
let H = new Float32Array(NN), C = new Uint8Array(NN), H2 = new Float32Array(NN), C2 = new Uint8Array(NN), S = new Uint8Array(NN), S2 = new Uint8Array(NN), ox = 0, oz = 0, ox2 = 0, oz2 = 0;
let D = new Uint16Array(NN).fill(65535), D2 = new Uint16Array(NN), dx = 0, dz = 0, rang = 0, pret = false;
const P = { x: 0, y: 0, z: 0 }, VOIS = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
const SEAUX = Array.from({ length: 512 }, () => []); // file à seaux : tous les coûts d'un pas tiennent sous 512
export const etat = { tours: 0, coupe: false };
const VOISINS = new Map; // cases de 8 m -> bâtiments qui les touchent, refait à chaque lecture
function ranger() { VOISINS.clear(); for (const b of batis) { const q = SOLIDES[b.t]; if (!q) continue; const R = q.R * b.s + .5; if (b.x + R < ox2 || b.z + R < oz2 || b.x - R > ox2 + N || b.z - R > oz2 + N) continue; for (let j = Math.floor((b.z - R - oz2) / 8); j <= (b.z + R - oz2) / 8; j++) for (let i = Math.floor((b.x - R - ox2) / 8); i <= (b.x + R - ox2) / 8; i++) { const k = j * 32 + i, l = VOISINS.get(k); if (l) l.push(b); else VOISINS.set(k, [b]); } } }
const AUCUN = [];

// une case : le sol nu, ou le plancher (on essaie de plus en plus haut) ; au-delà c'est un mur
function lire(k) { const x = ox2 + (k % N) + .5, z = oz2 + (k / N | 0) + .5, h0 = hauteur(x, z), liste = VOISINS.get((k / N >> 3) * 32 + (k % N >> 3)) || AUCUN, b = CHOC.b, cx = CHOC.x, cz = CHOC.z; let c = DUR, h = h0; S2[k] = 0;
  for (let e = 0; e < (liste.length ? 6 : 1); e++) { P.x = x; P.z = z; P.y = h0 + .1 + e * .45; const t = heurter(P, .5, 1.7, 0, .3, true, liste); if (t & 2 && hy2(P.x - x, P.z - z) > .06) continue; if (e && !(t & 1) || t & 1 && !CHOC.appui) continue; c = 0; if (t & 1) { h = P.y; S2[k] = 1; } break; }
  CHOC.b = b; CHOC.x = cx; CHOC.z = cz; const n = niveau(x, z); if (n - h > 1.1 && !gele(x, z)) c = Math.max(c, 45); H2[k] = h; C2[k] = c; }

let front = -1, reste = 0; // la propagation s'étale sur quelques images
function propager(px, pz) { D2.fill(65535); const i0 = Math.min(N - 1, Math.max(0, Math.floor(px - ox))), j0 = Math.min(N - 1, Math.max(0, Math.floor(pz - oz))), s = j0 * N + i0; for (const q of SEAUX) q.length = 0; D2[s] = 0; SEAUX[0].push(s); reste = 1; front = 0; }
function avancer() { let fait = 0, d = front;
  for (; reste > 0 && d < 60000 && fait < ELAN; d++) { const q = SEAUX[d & 511]; fait += q.length; for (let n = 0; n < q.length; n++) { const k = q[n]; reste--; if (D2[k] !== d) continue; const i = k % N, j = k / N | 0;
    for (const [a, b, l] of VOIS) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= N || z >= N) continue; const v = z * N + x; if (a && b && (C[j * N + x] >= DUR || C[z * N + i] >= DUR)) continue; // on ne coupe pas les coins
      const pente = H[k] - H[v], e = d + l + C[v] + (pente > .72 && (S[k] || S[v]) ? 200 : Math.min(110, pente > .9 ? pente * 22 : pente < -4 ? 8 : 0)) | 0; // un plancher se prend par l'escalier, un talus se grimpe
      if (e < D2[v]) { D2[v] = e; SEAUX[e & 511].push(v); reste++; } } } q.length = 0; }
  if (reste > 0 && d < 60000) { front = d; return; } front = -1;
  [D, D2] = [D2, D]; dx = ox; dz = oz; pret = true; etat.tours++; }

// une bande par image ; quand la carte est relue, on propage depuis le mage
export function majChemins(p) { if (front >= 0) { avancer(); return; } if (!rang) { ox2 = Math.floor(p.x) - M; oz2 = Math.floor(p.z) - M; ranger(); } for (let j = rang; j < rang + BANDE && j < N; j++) for (let i = 0; i < N; i++) lire(j * N + i);
  rang += BANDE; if (rang < N) return; rang = 0; [H, H2] = [H2, H]; [C, C2] = [C2, C]; [S, S2] = [S2, S]; ox = ox2; oz = oz2; propager(p.x, p.z); }

// la direction à prendre depuis (x, z) ; faux si la ligne droite convient ou si l'on est hors de la carte
export function versMage(x, z, px, pz, o) { if (!pret) return false; let i = Math.floor(x - dx), j = Math.floor(z - dz); if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return false; const d0 = D[j * N + i], droit = hy2(px - x, pz - z); if (d0 === 65535 || droit < 2.5 || d0 < droit * 11.5 + 12) return false;
  let u = 0, v = 0; const mure = (X, Z) => { const a = Math.floor(X - dx), b = Math.floor(Z - dz); return a < 0 || b < 0 || a >= N || b >= N || C[b * N + a] >= DUR; };
  for (let n = 0; n < 4; n++) { let m = D[j * N + i], a = 0, b = 0; for (const [p, q] of VOIS) { const X = i + p, Z = j + q; if (X < 0 || Z < 0 || X >= N || Z >= N || p && q && (C[j * N + X] >= DUR || C[Z * N + i] >= DUR)) continue; const w = D[Z * N + X]; if (w < m) { m = w; a = p; b = q; } } if (!a && !b) break; i += a; j += b;
    const U = dx + i + .5 - x, V = dz + j + .5 - z, l = hy2(U, V) || 1, ex = -V / l * .42, ez = U / l * .42; let ok = true; if (n) for (let t = .25; t < 1 && ok; t += .15) ok = !mure(x + U * t + ex, z + V * t + ez) && !mure(x + U * t - ex, z + V * t - ez); if (!ok) break; u = U; v = V; } // il vise le plus loin possible sans raser un coin
  const l = hy2(u, v); if (l < .2) return false; o.x = u / l; o.z = v / l; return true; }
export const carte = () => ({ D, H, C, S, dx, dz, N });
