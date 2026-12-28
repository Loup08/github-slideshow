// Les bâtiments sont solides : murs, planchers, garde-corps et toits, dans le repère de chaque pièce (voir PIECES dans decor.js).
import { hy2 } from './calc.js';
import { batis } from './decor.js';
import { serre } from './commun.js';
import { heurterRoche } from './sousbois.js';
import { CREUX, SOLIDES } from './solides.js';
export { CREUX, SOLIDES };
export const ville = { heurter: null, dans: null, rayon: null, casser: null }; // branché par ville-casse.js quand la page ouvre Haute-Tension

// Rangés par cases de 16 m, refaits quand un bâtiment naît ou tombe : on ne regarde que ceux d'ici, dans le même ordre.
const CASE = 16, MARGE = 3, grille = new Map, AUCUN = []; let nb = -1, dernier = null;
function ranger() { nb = batis.length; dernier = batis[nb - 1]; grille.clear(); for (const b of batis) { const S = SOLIDES[b.t]; if (!S) continue; const R = S.R * b.s + MARGE; for (let k = Math.floor((b.z - R) / CASE); k <= (b.z + R) / CASE; k++) for (let i = Math.floor((b.x - R) / CASE); i <= (b.x + R) / CASE; i++) { const c = k * 4096 + i, l = grille.get(c); if (l) l.push(b); else grille.set(c, [b]); } } }
const ici = (x, z, r) => { if (r > MARGE - .6) return batis; if (batis.length !== nb || batis[nb - 1] !== dernier) ranger(); return grille.get(Math.floor(z / CASE) * 4096 + Math.floor(x / CASE)) || AUCUN; };

// Hauteur du dessus d'une pièce au point local (x, z).
function dessus(q, x, z) { if (!q.t) return q.y1; const t = serre(Math.min((q.a - Math.abs(x - q.x)) / Math.max(q.a - q.tw, .01), (q.d - Math.abs(z - q.z)) / Math.max(q.d - q.td, .01)), 0, 1); return q.y + .1 + q.h * (t * .42 + t * t * .58); }

// Sort un corps (pieds en p, rayon r, taille h) des bâtiments. Rend 0 : rien, 1 : posé dessus, 2 : contre un mur, plus la normale et le bâtiment dans CHOC.
export const CHOC = { x: 0, z: 0, b: null, mur: false, plafond: false, appui: 1 };
export function heurter(p, r, h, vy, dt, monte = true, liste = ici(p.x, p.z, r)) { let etat = 0; CHOC.b = null; CHOC.mur = CHOC.plafond = false; CHOC.appui = 1;
  for (const b of liste) { const S = SOLIDES[b.t]; if (!S) continue; const s = b.s, D = S.R * s + r, dx = p.x - b.x, dz = p.z - b.z; if (dx > D || dx < -D || dz > D || dz < -D) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry);
    for (const q of S) { const y0 = b.y + q.y0 * b.pousse * s; if (p.y + h <= y0) continue; if (p.y >= b.y + q.y1 * b.pousse * s + .12) continue;
      const ex = p.x - b.x, ez = p.z - b.z, x = (c * ex - n * ez) - q.x * s, z = (n * ex + c * ez) - q.z * s, a = q.a * s, d = q.d * s, ox = a + r - Math.abs(x), oz = d + r - Math.abs(z); if (ox <= 0 || oz <= 0) continue;
      const cx = Math.abs(x) - a, cz = Math.abs(z) - d; if (cx > 0 && cz > 0 && cx * cx + cz * cz >= r * r) continue; // coins arrondis
      const haut = b.y + dessus(q, x / s + q.x, z / s + q.z) * b.pousse * s, sous = haut - p.y; if (sous <= -.12) continue;
      const dedans = q.t || q.g === 1 || cx < r * .85 && cz < r * .85; // assez au-dessus de la pièce pour y tenir
      if (sous <= 0) { if (vy <= 0 && dedans) { p.y = haut; etat |= 1; if (q.g !== 1) CHOC.appui = 0; } continue; }
      if (monte && dedans && vy <= .5 && sous < (q.g === 1 ? .85 : q.t ? .7 : .32) * Math.max(1, h / 1.8)) { p.y += Math.min(sous, dt * 7 + Math.max(0, -vy * dt)); etat |= 1; if (q.g !== 1) CHOC.appui = 0; continue; }
      if (vy > 0 && p.y < y0 && p.y + h - y0 < Math.max(.6, vy * dt * 2)) { p.y = y0 - h; CHOC.plafond = true; continue; }
      let mx = 0, mz = 0; if (cx > 0 && cz > 0) { const l = hy2(cx, cz), k = (r - l) / l; mx = Math.sign(x) * cx * k; mz = Math.sign(z) * cz * k; } else if (ox < oz) mx = (x < 0 ? -1 : 1) * ox; else mz = (z < 0 ? -1 : 1) * oz;
      const l = hy2(mx, mz) || 1, k = Math.min(1, .55 / l); mx *= k; mz *= k; // si une maison pousse sur quelqu'un, il en sort en douceur
      const wx = c * mx + n * mz, wz = -n * mx + c * mz; p.x += wx; p.z += wz; const w = hy2(wx, wz) || 1; CHOC.x = wx / w; CHOC.z = wz / w; CHOC.b = b; CHOC.mur ||= !!q.m; etat |= 2; } }
  if (r < 2.5) etat |= heurterRoche(p, r, h, vy, dt, CHOC); if (ville.heurter) etat |= ville.heurter(p, r, h, vy, dt, CHOC); return etat; }

// Le point est-il dans un bâtiment (marge r) ? Les planchers comptent si plancher est vrai.
export function dansBati(px, py, pz, r = 0, plancher = false) { for (const b of ici(px, pz, r)) { const S = SOLIDES[b.t]; if (!S) continue; const s = b.s, D = S.R * s + r, ex = px - b.x, ez = pz - b.z; if (ex > D || ex < -D || ez > D || ez < -D) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry), x = (c * ex - n * ez) / s, z = (n * ex + c * ez) / s, y = (py - b.y) / s, m = r / s;
    for (const q of S) if ((plancher || q.g !== 1) && Math.abs(x - q.x) < q.a + m && Math.abs(z - q.z) < q.d + m && y > q.y0 - m && y < dessus(q, x, z) + m) return b; } return ville.dans ? ville.dans(px, py, pz, r) : null; }

// Dans quelle pièce est ce point ? (le bâtiment, ou rien)
// la pièce la plus proche, pour l'herbe et la vue en coupe
export function pieceProche(p, v, w) { let m = 40, b = null; for (const a of batis) if (CREUX[a.t]) { const d = hy2(a.x - p.x, a.z - p.z) - a.r; if (d < m) { m = d; b = a; } } if (!b) { v.set(-1, 0, 0, 0); return; } const q = CREUX[b.t]; v.set(b.a, b.y + (q.y + q.h - .12) * b.s, (q.w / 2 + 1.6) * b.s, (q.d / 2 + 1.6) * b.s); w.set(b.x, b.z, Math.cos(b.ry), Math.sin(b.ry)); }
export function dansPiece(p) { for (const b of batis) { const q = CREUX[b.t]; if (!q || b.pousse < 1) continue; const s = b.s, ex = p.x - b.x, ez = p.z - b.z; if (Math.abs(ex) > 13 || Math.abs(ez) > 13) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry), y = (p.y - b.y) / s; if (y > q.y - .6 && y < q.y + q.h && Math.abs(c * ex - n * ez) / s < q.w / 2 && Math.abs(n * ex + c * ez) / s < q.d / 2) return b; } return null; }

// Première rencontre d'un rayon (direction unitaire) avec un mur ou un toit ; max s'il n'y en a pas.
export function rayonBati(ox, oy, oz, dx, dy, dz, max, sauf) { let m = max; for (const b of batis) { const S = SOLIDES[b.t]; if (!S || b === sauf) continue; const s = b.s, ex = ox - b.x, ez = oz - b.z, R = S.R * s, w = -(ex * dx + ez * dz), D2 = ex * ex + ez * ez; if (D2 > (m + R) * (m + R) || w < -R) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry), O = [(c * ex - n * ez) / s, (oy - b.y) / s, (n * ex + c * ez) / s], V = [(c * dx - n * dz) / s, dy / s, (n * dx + c * dz) / s];
    for (const q of S) for (let f = q.t ? 1 : 0; f >= 0; f--) { if (q.g) break; const a = f ? (q.a + q.tw) / 2 : q.a, d = f ? (q.d + q.td) / 2 : q.d, L = [q.x - a, q.y0, q.z - d], H = [q.x + a, q.t ? q.y + q.h * (f ? .6 : .2) : q.y1, q.z + d]; let t0 = -1e9, t1 = 1e9; for (let i = 0; i < 3; i++) { if (Math.abs(V[i]) < 1e-7) { if (O[i] < L[i] || O[i] > H[i]) { t0 = 1e9; break; } continue; } const u = (L[i] - O[i]) / V[i], v = (H[i] - O[i]) / V[i]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 > 0 && t0 < t1 && t0 < m) m = t0; } } return ville.rayon ? Math.min(m, ville.rayon(ox, oy, oz, dx, dy, dz, m)) : m; }
