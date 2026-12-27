// Géographie du pont : hauteurs, obstacles, chemins. Repère du jeu : la proue est vers -z, tribord vers +x.
const YS = [-10.2, -8.5, -6, -3, 0, 3, 5.5, 7.5, 9, 10.2, 10.9], WS = [2.45, 2.85, 3.25, 3.55, 3.65, 3.5, 3.05, 2.35, 1.55, .72, .10];
export function largeur(z) { const y = -z; if (y <= YS[0] || y >= YS[10]) return 0; let i = 0; while (y > YS[i + 1]) i++; return WS[i] + (WS[i + 1] - WS[i]) * (y - YS[i]) / (YS[i + 1] - YS[i]); }
const RONDS = [[0, 4.35, 1.02], [0, 6.42, .33], [.62, 6.35, .24], [0, -7.9, .46], [2.75, -3.95, .44], [2.05, -4.35, .42], [-2.5, 8.9, .44], [2.55, 8.8, .44], [1.9, 9.45, .44], [2.75, -2.75, .24], [3.0, -2.2, .24], [-1.45, 3.75, .24], [2.95, -.1, .3], [-2.9, .9, .3], [1.3, -9, .28], [-2.6, 7.4, .26]];
const BOITES = [[-2.85, -1.27, -3.18, -1.82], [-3.05, -2.4, -4.8, -3.6], [2.5, 3.2, 1.0, 2.2], [-2.1, -1.5, 8.75, 9.95], [1.67, 1.77, 3.2, 5.1], [-1.77, -1.67, 3.2, 5.1]];
const ESC = x => Math.abs(Math.abs(x) - 2.35) < .60;      // escaliers de la dunette
export function hauteur(x, z) { if (z >= 5.02) return 1.5; if (ESC(x) && z > 3.35) return Math.min(1.5, (z - 3.35) / 1.6 * 1.5); if (z <= -5.02) return .78; if (Math.abs(x) < .85 && z < -4.25) return Math.min(.78, (-4.25 - z) / .75 * .78); return .03; }
export function libre(x, z, r = .24) {
  if (Math.abs(x) > largeur(z) - .28 - r || z > 9.95 - r || z < -9.6) return false; if (Math.abs(z - 5) < .12 + r * .6 && !ESC(x)) return false; if (Math.abs(z + 5) < .12 + r * .6 && Math.abs(x) > .85) return false;
  for (const [a, b, q] of RONDS) if ((x - a) ** 2 + (z - b) ** 2 < (q + r) ** 2) return false; for (const [a, b, c, d] of BOITES) if (x > a - r && x < b + r && z > c - r && z < d + r) return false; return true;
}
export const POSTES = { barre: { x: 0, z: 7.18, cap: Math.PI }, canon: { x: 0, z: -6.62, cap: Math.PI }, foyer: { x: 0, z: 2.95, cap: 0 }, charbon: { x: -.92, z: -2.5, cap: -Math.PI / 2 } };
export const FRAGILES = [[1.7, -.2], [-1.5, .3], [1.2, -3.3], [-.4, -1.2], [1.9, 2.1], [-2.0, 2.2], [.3, 1.2], [-1.2, -6.2], [1.3, -6.4], [-1.5, 7.6], [1.7, 7.4], [2.2, -1.6]];
const NOEUDS = [[0, 7.7], [-2.35, 5.75], [2.35, 5.75], [-2.35, 2.75], [2.35, 2.75], [0, 2.7], [0, 0], [-.7, -2.5], [0, -3.7], [0, -5.7], [-1.0, -7.0], [1.0, -7.0], [1.6, .6], [-1.6, .9], [-1.2, 6.6], [1.4, 6.9], [1.4, -1.8], [-1.2, 5.75], [1.2, 5.75]];
const voit = (a, b) => { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .15); for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; if (!libre(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .2)) return false; } return true; };
const LIENS = NOEUDS.map((a, i) => NOEUDS.map((b, j) => i !== j && voit(a, b) ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0)); export const reseau = { NOEUDS, LIENS, voit };
/** points à suivre pour aller de a à b */
export function chemin(a, b) {
  if (voit(a, b)) return [b]; const n = NOEUDS.length, D = Array(n).fill(1e9), P = Array(n).fill(-1), F = Array(n).fill(0); NOEUDS.forEach((q, i) => { if (voit(a, q)) D[i] = Math.hypot(a[0] - q[0], a[1] - q[1]); }); if (D.every(d => d > 1e8)) { let k = 0; NOEUDS.forEach((q, i) => { if (Math.hypot(a[0] - q[0], a[1] - q[1]) < Math.hypot(a[0] - NOEUDS[k][0], a[1] - NOEUDS[k][1])) k = i; }); D[k] = 0; }
  for (; ;) { let k = -1; for (let i = 0; i < n; i++) if (!F[i] && D[i] < 1e8 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; F[k] = 1; for (let j = 0; j < n; j++) if (LIENS[k][j] && D[k] + LIENS[k][j] < D[j]) { D[j] = D[k] + LIENS[k][j]; P[j] = k; } }
  let f = -1, m = 1e9; NOEUDS.forEach((q, i) => { const d = D[i] + Math.hypot(b[0] - q[0], b[1] - q[1]); if (D[i] < 1e8 && d < m && voit(q, b)) { m = d; f = i; } }); if (f < 0) return [b]; const L = [b]; while (f >= 0) { L.unshift(NOEUDS[f]); f = P[f]; } return L;
}
