// Le fond de la mer : une nappe de hauteurs, une valeur tous les 3 m, bien plus large que l'île.
// Sous -14 m il n'y a plus de cellules : c'est elle qui porte le mage, arrête les sorts, se creuse et se comble.
import { hy2 } from './calc.js';
import { bruit, lisse, mel } from './commun.js';
export const NF = 768, VF = 3, XF = -1152, FO = new Float32Array(NF * NF).fill(-60), RIVE = new Float32Array(NF * NF); let neuf = null; // RIVE : distance à la côte
export const change = { x0: 1e9, z0: 1e9, x1: -1, z1: -1 }; // ce qui a bougé depuis le dernier envoi à la carte graphique
// Les lieux : x, z, rayon aplani, profondeur, transition
export const LIEUX = { cite: [30, 560, 46, -39, 34], epave: [-335, -330, 20, -33, 22], fumeurs: [120, 690, 26, -61, 30], jardin: [-300, 330, 0, 0, 0] };
const lire = (T, x, z) => { let a = (x - XF) / VF, b = (z - XF) / VF; a = a < 0 ? 0 : a > NF - 1.001 ? NF - 1.001 : a; b = b < 0 ? 0 : b > NF - 1.001 ? NF - 1.001 : b; const i = a | 0, k = b | 0, u = a - i, w = b - k, q = k * NF + i; return (T[q] * (1 - u) + T[q + 1] * u) * (1 - w) + (T[q + NF] * (1 - u) + T[q + NF + 1] * u) * w; };
export const fondEn = (x, z) => lire(FO, x, z), rive = (x, z) => lire(RIVE, x, z);
// haut : hauteur du sol des îles, n cases de v mètres à partir de o. Tout ce qui est sous « seuil » devient la mer.
export function modeler(haut, n, v, o, seuil) {
  const D = RIVE.fill(1e4); for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (haut[k * n + i] >= seuil) D[Math.round((o + k * v - XF) / VF) * NF + Math.round((o + i * v - XF) / VF)] = 0;
  const a = VF, b = VF * Math.SQRT2; // distance à la terre, en deux balayages
  for (let k = 0; k < NF; k++) for (let i = 0; i < NF; i++) { const q = k * NF + i; let m = D[q]; if (i) m = Math.min(m, D[q - 1] + a); if (k) { m = Math.min(m, D[q - NF] + a); if (i) m = Math.min(m, D[q - NF - 1] + b); if (i < NF - 1) m = Math.min(m, D[q - NF + 1] + b); } D[q] = m; }
  for (let k = NF - 1; k >= 0; k--) for (let i = NF - 1; i >= 0; i--) { const q = k * NF + i; let m = D[q]; if (i < NF - 1) m = Math.min(m, D[q + 1] + a); if (k < NF - 1) { m = Math.min(m, D[q + NF] + a); if (i) m = Math.min(m, D[q + NF - 1] + b); if (i < NF - 1) m = Math.min(m, D[q + NF + 1] + b); } D[q] = m; }
  for (let k = 0; k < NF; k++) for (let i = 0; i < NF; i++) { const q = k * NF + i, d = D[q]; if (d < 1) { FO[q] = -14; continue; }
    const x = XF + i * VF, z = XF + k * VF, g = bruit(x * .0085, 3.3, z * .0085), m = bruit(x * .024 + 7, 9.1, z * .024), e = Math.max(0, d + g * 20), pl = lisse(5, 16, d);
    let h = -13.7 - 3.2 * lisse(3, 30, d) - 21 * lisse(26, 78, e) - 24 * lisse(80, 175, e); // plateau de corail, tombant, plaine, abysses
    h += (g * 3.4 + m * 2.2) * lisse(14, 50, d) + bruit(x * .075, 1.7, z * .075) * .9 * pl;
    const c = 1 - Math.abs(bruit(x * .0125 + 40, 5.5, z * .0125)) * 5; if (c > 0) h -= c * c * 9 * lisse(35, 70, d); // failles
    const p = bruit(x * .031 + 90, 2.2, z * .031); if (p > .34) h += (p - .34) * 95 * lisse(22, 55, d); // aiguilles et monts sous-marins
    FO[q] = Math.max(-68, Math.min(h, -13.7 - .25 * pl)); }
  for (const [x, z, r, y, t] of Object.values(LIEUX)) if (r) for (let k = 0; k < NF; k++) for (let i = 0; i < NF; i++) { const e = hy2(XF + i * VF - x, XF + k * VF - z); if (e < r + t && D[k * NF + i] > 6) FO[k * NF + i] = mel(y + bruit(i * .3, 1, k * .3) * .5, FO[k * NF + i], lisse(r, r + t, e)); }
  neuf = FO.slice(); Object.assign(change, { x0: 0, z0: 0, x1: NF - 1, z1: NF - 1 });
}
// Un sort creuse (mode 0) ou ajoute (mode 1) : on suit la même forme que dans le relief des îles.
export function sculpter(x0, z0, x1, z1, f, mode) { let n = 0; const b = v => Math.max(0, Math.min(NF - 1, v)), i0 = b(Math.ceil((x0 - XF) / VF)), i1 = b(Math.floor((x1 - XF) / VF)), k0 = b(Math.ceil((z0 - XF) / VF)), k1 = b(Math.floor((z1 - XF) / VF));
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const q = k * NF + i, x = XF + i * VF, z = XF + k * VF; let h = FO[q]; const a = h; if (mode === 0) while (h > -92 && f(x, h - .4, z) > 0) h -= .8; else while (h < -14.4 && f(x, h + .4, z) > 0) h += .8; if (h !== a) { FO[q] = h; n++; } }
  if (n) { change.x0 = Math.min(change.x0, i0); change.z0 = Math.min(change.z0, k0); change.x1 = Math.max(change.x1, i1); change.z1 = Math.max(change.z1, k1); } return n; }
export function refaireFond() { if (neuf) { FO.set(neuf); Object.assign(change, { x0: 0, z0: 0, x1: NF - 1, z1: NF - 1 }); } }
