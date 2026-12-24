// Plan de la ville, instances, lampes et obstacles.
import { T, U, matieres, volume, VMIN, VTAI } from './moteur.js';
import { E } from './enseignes.js';
export const RX = [[-300, 24], [-205, 30], [-112, 18], [0, 46], [112, 18], [205, 28], [300, 24]], RZ = [[-312, 24], [-222, 20], [-118, 22], [-20, 22], [95, 72], [205, 20], [312, 24]];
export const PONTON = 3.4, LAGUNE = [-103, -300, 103, -129];
const inter = (R) => R.slice(1).map(([c, w], i) => [R[i][0] + R[i][1] / 2, c - w / 2]);
export const BX = inter(RX), BZ = inter(RZ);
let graine = 7; export const al = () => { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; };
const pick = (l) => l[al() * l.length | 0], hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
export const quartier = (x, z) => x < -121 ? 0 : x > 121 ? 2 : 1;
export const NOMS = ['Pigalle-sur-Mer', 'Grands Boulevards', 'La Défense d\'Eau', 'Le Champ-de-Mer', 'La Seine'];
export const lieu = (x, z) => x > -121 && x < 121 && z < -129 ? 3 : z > 59 && z < 131 ? 4 : quartier(x, z);
const LISERE = [['#ff3d9a', '#ff5a3c', '#c04aff'], ['#35e8d8', '#35e8d8', '#ffb03a'], ['#3d8bff', '#35d8ff', '#7a5cff']];
const TOILES = ['#c8323c', '#1f7a6a', '#d98a2b', '#2f4f9a', '#7a2a5a', '#3a7a3f'];
export const inst = new Map(), lampes = [], pleins = [], obst = { boites: [], ronds: [], rampes: [] }, points = { garde: [], canards: [], cascades: [] };
/** x,y,z,rot, sx,sy,sz,graine, teinte ou cadre d'image */
export function pose(m, x, y, z, r = 0, s = 1, t = [1, 1, 1, 1], g = al()) { const S = Array.isArray(s) ? s : [s, s, s]; if (!inst.has(m)) inst.set(m, []); inst.get(m).push([x, y, z, r, ...S, g, ...(t.length === 3 ? [...t, 1] : t)]); }
export function lampe(x, y, z, c, f = 1, R = 20) { lampes.push([x, y, z, c[0] * c[0] * f, c[1] * c[1] * f, c[2] * c[2] * f, R]); }
const boite = (x0, y0, z0, x1, y1, z1) => pleins.push([x0, y0, z0, x1, y1, z1]);
function enseigne(m, e, x, y, z, r, w, h, d, f = 1, R = 18) { pose(m, x, y, z, r, [w, h, d], e.r); const s = Math.sin(r), c = Math.cos(r); const k = f * Math.min(3, .5 + w * h * .09); lampes.push([x + s * (d / 2 + 1), y + h / 2, z + c * (d / 2 + 1), e.c[0] * k, e.c[1] * k, e.c[2] * k, R]); }
/** rangée d'immeubles : point de départ, direction u, normale n (angle r), longueur */
function rangee(x, z, r, L, q, opt = {}) {
  const ux = Math.cos(r), uz = -Math.sin(r), nx = Math.sin(r), nz = Math.cos(r); let mods = []; const jeu = opt.jeu || [['h8', 'h8', 'club', 'h12', 'h8'], ['h16', 'h12', 'h16', 'h8'], ['h16', 'h12']][q], W = { h16: 16, h12: 12, h8: 8, club: 16, magasin: 32 };
  let reste = L; while (reste > 6) { let m = pick(jeu); if (W[m] > reste + 3) m = reste > 9.5 ? 'h12' : 'h8'; mods.push(m); reste -= W[m]; }
  const k = L / mods.reduce((a, m) => a + W[m], 0); let u = 0;
  mods.forEach((m, i) => { const w = W[m] * k, a = u + w / 2, px = x + ux * a, pz = z + uz * a; u += w; const sy = m === 'magasin' ? 1 : .94 + al() * .13; pose(m, px, 0, pz, r, [k, sy, 1], hex(pick(TOILES))); if (opt.loin) return;
    lampes.push([px + nx * 1.6, 2.3, pz + nz * 1.6, 1.9, .95, .36, 15]);
    const P = q === 0 ? .92 : .66, dev = (e, dx, y, w_, h_, d_, off, f, R) => enseigne('enseigne', e, px + ux * dx + nx * off, y, pz + uz * dx + nz * off, r, w_, h_, d_, f, R);
    if (m === 'club') { dev(pick(E.h), 0, 5.3, 9.5, 2.3, .4, .5, 1.6, 26); if (al() < .7) drapeau(px + ux * w * .36, pz + uz * w * .36, r, 5.4, 1.35, 5.6, nx, nz, 1.5); }
    else if (m === 'magasin') { enseigne('lettres', E.toit[0], px + nx * .8, 20.2, pz + nz * .8, r, 20, 3.75, 1, 2.4, 30); }
    else { if (al() < P) dev(pick(E.h), m === 'h8' ? 0 : (al() < .5 ? -1 : 1) * w * .23, m === 'h8' ? 2.9 : 3.42, Math.min(w * .42, 5.2), .82, .2, .34, 1.2, 15);
      if (al() < P * .8) drapeau(px + ux * w * (al() < .5 ? -.42 : .42), pz + uz * w * (al() < .5 ? -.42 : .42), r, 5 + al() * 2.5, 1.1, 4.4, nx, nz, 1);
      if (q === 0 && al() < .5) { const e = pick(E.rond); dev(e, w * .3 * (al() < .5 ? -1 : 1), 6.2 + al() * 5, 1.7, 1.7, .25, .4, 1.6, 17); }
      if (al() < (q === 0 ? .2 : .1) && m !== 'h8') { const e = pick(E.toit); pose('lettres', px + nx * -.2, (m === 'h12' ? 20.8 : 21) * sy, pz + nz * -.2, r, [w * .85, w * .85 * .19, 1], e.r); lampes.push([px + nx * 1.5, 23, pz + nz * 1.5, ...e.c.map((v) => v * 1.5), 24]); } }
  });
}
function drapeau(x, z, r, y, w, h, nx, nz, f) { const e = pick(E.v); enseigne('enseigne', e, x + nx * (w / 2 + .35), y, z + nz * (w / 2 + .35), r + Math.PI / 2, w, h, .26, f, 19); }
function quais(x0, z0, x1, z1, q, dense = 1) { // pontons autour d'un îlot
  const cote = (x, z, r, L) => { const ux = Math.cos(r), uz = -Math.sin(r), nx = Math.sin(r), nz = Math.cos(r), n = Math.round((L + 0) / 8), k = L / n / 8, c = hex(pick(LISERE[q])), au = (a, b) => [x + ux * a + nx * b, z + uz * a + nz * b];
    for (let i = 0; i < n; i++) { const a = (i + .5) * 8 * k, [px, pz] = au(a, PONTON / 2); pose('ponton', px, 0, pz, r, [k, 1, 1], c); lampe(px + nx * 2.4, .6, pz + nz * 2.4, c, .55, 8); if (al() < .42) pose('garde', px, 0, pz, r, [k, 1, 1]);
      if (al() < .6 * dense) { const [ax, az] = au(a + (al() - .5) * 4, .9 + al() * 1.5); pose('passant' + (al() * 4 | 0), ax, .34, az, al() * 6.3, .95 + al() * .12, hex(pick(['#d8434e', '#e8b23a', '#3f8fb0', '#e6e2d8', '#5a4a8a', '#2f7a5a']))); }
      const t = al(); if (t < .16 * dense) { const [ax, az] = au(a, 1.75); pose('parasol', ax, .02, az, al() * 6, 1, hex(pick(TOILES))); lampe(ax, 1.7, az, [1, .7, .35], .7, 8); } else if (t < .2) { const [ax, az] = au(a, 1.3); pose('morris', ax, 0, az, al() * 6, 1, E.morris); lampe(ax, 3.4, az, [1, .8, .5], .7, 9); } else if (t < .235 && k > .9) { const [ax, az] = au(a, 1.5); pose('kiosque', ax, .3, az, r, 1); lampe(ax + nx * 1.6, 1.8, az + nz * 1.6, [1, .75, .4], 1.1, 11); }
      if (i % 3 === 1) { const [lx, lz] = au(a + 4 * k, PONTON - .5); pose('lampadaire', lx, .1, lz, r, 1, c); lampe(lx, 5.6, lz, [1, .74, .42], 2.1, 19); lampe(lx, 3, lz, c, .5, 9); }
      else if (al() < .13 * dense) { const m = al() < .6 ? 'barque' : 'auto', [bx, bz] = au(a, PONTON + 1.25); const b = r + Math.PI / 2 + (al() < .5 ? Math.PI : 0) + (al() - .5) * .16; pose(m, bx, m === 'auto' ? -.12 : .02, bz, b, 1, hex(pick(['#b8303a', '#2f6f8f', '#d8a53a', '#dcd8cc', '#3a5a4a']))); obst.ronds.push([bx, bz, 1.25, 1]); }
    } };
  cote(x0, z1, 0, x1 - x0); cote(x1, z0, Math.PI, x1 - x0); cote(x1, z1, Math.PI / 2, z1 - z0); cote(x0, z0, -Math.PI / 2, z1 - z0);
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const c = hex(LISERE[q][0]), sx = x === x0 ? -1 : 1, sz = z === z0 ? -1 : 1; pose('ponton', x + sx * PONTON / 2, 0, z + sz * PONTON / 2, sz > 0 ? 0 : Math.PI, [PONTON / 8, 1, 1], c); pose('bouee', x + sx * (PONTON + .9), 0, z + sz * (PONTON + .9), 0, .8, c); }
  obst.boites.push([x0 - PONTON - .15, z0 - PONTON - .15, x1 + PONTON + .15, z1 + PONTON + .15]);
}
function guirlandes(x0, z0, x1, z1, y) { const n = Math.hypot(x1 - x0, z1 - z0), r = -Math.atan2(z1 - z0, x1 - x0), c = [[1, .75, .4], [1, .4, .5], [.4, 1, .85], [1, .85, .5]]; pose('guirlande', (x0 + x1) / 2, y, (z0 + z1) / 2, r, [n, 2.4, 1]);
  for (let i = 1; i < 15; i++) { const t = i / 15; pose('ampoule', x0 + (x1 - x0) * t, y - 2.16 * (1 - (2 * t - 1) ** 2) - .12, z0 + (z1 - z0) * t, 0, 1.25, c[i % 4]); } lampe((x0 + x1) / 2, y - 2, (z0 + z1) / 2, [1, .7, .45], 1.3, 16); }
export function batir() {
  BX.forEach(([x0, x1], i) => BZ.forEach(([z0, z1], j) => {
    if ((i === 2 || i === 3) && j < 2) return; const q = quartier((x0 + x1) / 2), parc = i === 2 && j === 4, moul = i === 1 && j === 2, D = 14, C = 14;
    quais(x0, z0, x1, z1, q, q === 1 ? 1 : .8);
    if (parc) { for (let k = 0; k < 26; k++) { const x = x0 + 5 + al() * (x1 - x0 - 10), z = z0 + 5 + al() * (z1 - z0 - 10); pose(al() < .5 ? 'arbre' : 'arbre2', x, .2, z, al() * 6, .9 + al() * .7, hex('#35e8d8')); if (k % 3 === 0) { pose('lampadaire', x + 3, 0, z, 0, 1, hex('#35e8d8')); lampe(x + 3, 5.6, z, [1, .74, .42], 2.2, 20); } }
      for (let x = x0 + 4; x < x1; x += 8) for (let z = z0 + 1.7; z < z1; z += 3.4) pose('dalle', x, -.02, z, 0, [(x1 - x0) / 80, .9, 1], [.05, .1, .1]); guirlandes(x0 + 6, z0 + 20, x1 - 6, z0 + 24, 7); guirlandes(x0 + 6, z0 + 44, x1 - 6, z0 + 40, 7); return; }
    if (q === 2) { // tours
      const l = [['verre', 'ronde', 'gradin'], ['ronde', 'gradin', 'verre'], ['gradin', 'verre', 'ronde']][(i + j * 2) % 3], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, dz = (z1 - z0) / 4 + 1.5, c = hex(pick(['#35d8ff', '#7a5cff', '#ff4a9a', '#3d8bff', '#ffb03a'])), c2 = hex(pick(['#35ffd0', '#ff5a7a', '#3d8bff']));
      [[cx - 17, cz - dz, 0], [cx + 17, cz - dz + (z1 - z0) * .04, 1], [cx + (j % 2 ? 14 : -14), cz + dz - 1, 2]].forEach(([x, z, k]) => { const m = l[k], r = (al() * 4 | 0) * Math.PI / 2, sy = .7 + al() * .5, w = m === 'gradin' ? 14 : 12.2; pose(m, x, 0, z, r, [1, sy, 1], k % 2 ? c2 : c); const h = { verre: 74, ronde: 100, gradin: 17 }[m] * sy; boite(x - w, -1.5, z - (m === 'gradin' ? 11 : w), x + w, h, z + (m === 'gradin' ? 11 : w));
        for (let a = 0; a < 4; a++) { const n = a * Math.PI / 2, s = Math.sin(n), o = Math.cos(n); lampes.push([x + s * (w + 2), 2.5, z + o * (w + 2), .9, 1.1, 1.4, 18]); for (let y = 12; y < Math.min(h, 55); y += 16) lampes.push([x + s * (w + 1.5) + o * w * .8, y, z + o * (w + 1.5) - s * w * .8, ...(k % 2 ? c2 : c).map((v) => v * v * 1.1), 17]);
          if (m !== 'ronde' && al() < .75) { const e = pick(E.pub), H = 9 + al() * 4; enseigne('enseigne', e, x + s * (w + .3), 6 + al() * 6, z + o * (w + .3), n, H * .75, H, .5, 2.2, 34); } }
        if (m === 'gradin') for (const s of [0, 1]) { const rr = r + s * Math.PI, px = x + Math.sin(rr) * 11.3, pz = z + Math.cos(rr) * 11.3; pose('cascade', px, .1, pz, rr, [7, 17.3 * sy, 1.3], E.eau); points.cascades.push([px, pz]); lampe(px + Math.sin(rr) * 3, 4, pz + Math.cos(rr) * 3, [.4, .85, 1], 2.2, 20); } });
      const a = [x0 + 6, x1 - 6]; for (const x of a) for (const z of [z0 + 7, z1 - 7, cz]) { pose(al() < .3 ? 'arbre' : 'arbre2', x, .2, z, al() * 6, .85 + al() * .3, c); }
      for (let x = x0 + 4; x < x1; x += 8) for (let z = z0 + 1.7; z < z1; z += 3.4) pose('dalle', x, -.03, z, 0, [(x1 - x0) / Math.round((x1 - x0) / 8) / 8, .9, 1], [.02, .04, .08]);
      return; }
    const cotes = [[x0, z1, 0], [x1, z1, Math.PI / 2], [x1, z0, Math.PI], [x0, z0, -Math.PI / 2]];
    if (moul) { rangee(x1, z0, Math.PI, x1 - x0, q); rangee(x0, z0, -Math.PI / 2, z1 - z0, q); boite(x0, -1.5, z0, x1, 20, z0 + D); boite(x0, -1.5, z0, x0 + D, 20, z1); const mx = x1 - 20, mz = z1 - 20; pose('moulin', mx, .1, mz, Math.PI / 4); points.ailes = [mx + 3.35, 16.3, mz + 3.35, Math.PI / 4]; boite(mx - 4, 0, mz - 4, mx + 4, 18, mz + 4);
      for (let k = 0; k < 8; k++) { const a = k * .785; lampe(mx + Math.sin(a) * 7, 5, mz + Math.cos(a) * 7, [1, .35, .25], .9, 18); lampe(mx + Math.sin(a) * 6, 14, mz + Math.cos(a) * 6, [1, .5, .3], .7, 16); }
      const e = E.toit[3]; pose('lettres', mx + 5.6, 5.7, mz + 5.6, Math.PI / 4, [13, 2.45, 1], e.r); lampe(mx + 9, 7, mz + 9, [1, .3, .6], 2.6, 26); for (let x = x0 + 4; x < x1; x += 8) for (let z = z0 + 1.7; z < z1; z += 3.4) pose('dalle', x, -.03, z, 0, [(x1 - x0) / 72, .9, 1], [.05, .02, .04]);
      for (let k = 0; k < 22; k++) { const x = x0 + D + 4 + al() * (x1 - x0 - D - 6), z = z0 + D + 4 + al() * (z1 - z0 - D - 6); if (Math.hypot(x - mx, z - mz) < 9) continue; if (k % 5 === 0) { pose('arbre', x, .2, z, al() * 6, 1, hex('#ff3d9a')); lampe(x, 1.8, z, [1, .3, .6], 1, 12); } else if (k % 5 === 1) { pose('lampadaire', x, .1, z, 0, 1, hex('#ff3d9a')); lampe(x, 5.6, z, [1, .7, .4], 2.1, 19); } else { pose('parasol', x, .02, z, al() * 6, 1, hex(pick(TOILES))); pose('passant' + (al() * 4 | 0), x + 1.7, .34, z, al() * 6, 1, hex(pick(TOILES))); lampe(x, 1.7, z, [1, .7, .35], .8, 9); } }
      guirlandes(x0 + D, z0 + D + 6, x1 - 2, z0 + D + 12, 8); guirlandes(x0 + D + 6, z0 + D, x0 + D + 10, z1 - 2, 8); return; }
    for (const [x, z, r] of [[x1 - 7, z1 - 7, 0], [x1 - 7, z0 + 7, Math.PI / 2], [x0 + 7, z0 + 7, Math.PI], [x0 + 7, z1 - 7, -Math.PI / 2]]) { const w = .96 + al() * .08; pose('coin', x, 0, z, r, [1, w, 1], hex(pick(TOILES))); const s = Math.sin(r + Math.PI / 4), c = Math.cos(r + Math.PI / 4); lampes.push([x + s * 9, 2.4, z + c * 9, 2.2, 1.1, .45, 17]);
      if (al() < .85) { const e = pick(q ? E.h : E.rond); q ? enseigne('enseigne', e, x + s * 8.1, 4.4, z + c * 8.1, r + Math.PI / 4, 3.8, .95, .25, 1.2, 16) : enseigne('enseigne', e, x + s * 8.3, 5, z + c * 8.3, r + Math.PI / 4, 2, 2, .3, 2, 20); } }
    cotes.forEach(([x, z, r], k) => { const ux = Math.cos(r), uz = -Math.sin(r), L = (k % 2 ? z1 - z0 : x1 - x0) - 2 * C, mag = i === 3 && j === 2 && k === 3; rangee(x + ux * C, z + uz * C, r, L, q, mag ? { jeu: ['magasin'] } : {}); });
    boite(x0, -1.5, z0, x1, 22, z0 + D); boite(x0, -1.5, z1 - D, x1, 22, z1); boite(x0, -1.5, z0, x0 + D, 22, z1); boite(x1 - D, -1.5, z0, x1, 22, z1);
  }));
  // enceinte : la ville se referme sur elle-même
  const Rm = 312, Zm = 324; for (const [x, z, r, L, q] of [[-Rm, Zm, Math.PI / 2, 2 * Zm, 0], [Rm, -Zm, -Math.PI / 2, 2 * Zm, 1], [-Rm, -Zm, 0, 2 * Rm, 1], [Rm, Zm, Math.PI, 2 * Rm, 1]]) { rangee(x, z, r, L, q, { jeu: ['h16', 'h12', 'h16', 'h8'] }); const ux = Math.cos(r), uz = -Math.sin(r), nx = Math.sin(r), nz = Math.cos(r), n = Math.round(L / 8);
    for (let i = 0; i < n; i++) { const a = (i + .5) * L / n, c = hex(LISERE[q][0]); pose('ponton', x + ux * a + nx * 1.7, 0, z + uz * a + nz * 1.7, r, [L / n / 8, 1, 1], c); lampe(x + ux * a + nx * 4, .6, z + uz * a + nz * 4, c, .5, 8); if (i % 4 === 0) { pose('lampadaire', x + ux * a + nx * 2.8, .1, z + uz * a + nz * 2.8, r, 1, c); lampe(x + ux * a + nx * 2.8, 5.6, z + uz * a + nz * 2.8, [1, .74, .42], 2, 19); } }
    for (let a = 20; a < L; a += 34 + al() * 26) { const m = pick(['verre', 'ronde', 'verre', 'gradin']); pose(m, x + ux * a - nx * (32 + al() * 40), 0, z + uz * a - nz * (32 + al() * 40), 0, [1.1, .5 + al() * .6, 1.1], hex(pick(['#35d8ff', '#ff4a9a', '#ffb03a', '#7a5cff']))); } }
  boite(-378, -1.5, -378, -Rm, 22, 378); boite(Rm, -1.5, -378, 378, 22, 378); boite(-378, -1.5, -378, 378, 22, -Zm); boite(-378, -1.5, Zm, 378, 22, 378);
  obst.boites.push([-500, -500, -Rm + PONTON, 500], [Rm - PONTON, -500, 500, 500], [-500, -500, 500, -Zm + PONTON], [-500, Zm - PONTON, 500, 500]);
  // le grand boulevard : arbres rouges, réverbères, guirlandes
  for (const s of [-1, 1]) for (let z = 292, k = 0; z > -122; z -= 13.5, k++) { if (z > 52 && z < 138 || Math.abs(z - 205) < 14 || Math.abs(z + 20) < 15) continue; const x = s * 15.4; if (k % 3 === 2) { pose('lampadaire', x, 0, z, 0, 1.25, hex('#35e8d8')); lampe(x, 7, z, [1, .74, .42], 2.6, 23); lampe(x, 3, z, [.2, .9, .85], .8, 11); obst.ronds.push([x, z, .5, 0]); } else { pose(k % 4 === 1 ? 'arbre2' : 'arbre', x, 0, z, al() * 6, 1.02 + al() * .25, hex('#35e8d8')); lampe(x, 1.6, z, [1, .5, .5], .9, 11); obst.ronds.push([x, z, 1.5, 0]); } }
  for (const z of [262, 178, 26, -62]) guirlandes(-23, z, 23, z - 3, 13);
  for (const [x, z] of [[-112, 170], [-112, 250], [112, 30], [112, 165], [-112, -165], [-112, -255], [205, 20], [-205, -170]]) guirlandes(x - 9, z, x + 9, z + 2, 9);
  // ponts de pierre sur la Seine, passerelles, métro aérien
  for (const x of [-63, 63, 254]) { pose('pont', x, 0, 95, 0); for (const z of [60, 83.4, 106.6, 130]) obst.boites.push([x - 7.6, z - 2.6, x + 7.6, z + 2.6]); for (const s of [-1, 1]) for (const z of [71, 95, 119]) lampe(x + s * 7, 6, z, [.3, .9, .85], 1.1, 14); lampe(x, 3, 71, [1, .6, .3], 1.4, 14); lampe(x, 3, 95, [1, .6, .3], 1.4, 14); lampe(x, 3, 119, [1, .6, .3], 1.4, 14); boite(x - 5, 6, 60, x + 5, 8.5, 130); }
  for (const [x, z, r] of [[-63, -20, 1], [63, -20, 1], [-254, -118, 1], [-155, 205, 1], [156, -118, 1], [254, 205, 1], [112, -222, 0]]) { pose('passerelle', x, 0, z, r ? Math.PI / 2 : 0, r ? 1 : [.8, 1, 1], hex('#ffb03a')); for (let k = -1; k < 2; k++) lampe(x + (r ? 1.8 : k * 8), 6, z + (r ? k * 8 : 1.8), [1, .72, .4], 1.2, 14); }
  for (let z = -314; z < 320; z += 20) { pose('viaduc', -205, 0, z, 0, 1, hex(z > 131 ? '#ffb03a' : '#ff3d9a')); for (const s of [-1, 1]) obst.ronds.push([-205 + s * 2.6, z, 1.05, 0]); lampe(-201, 4, z, [1, .24, .6], .9, 13); lampe(-209, 4, z, [1, .24, .6], .9, 13); boite(-208.5, 7.5, z - 10, -201.5, 9.5, z + 10); }
  // la dame de fer dans sa lagune
  pose('eiffel', 0, 0, -215, 0, 1, hex('#ffb03a')); for (const x of [-26.5, 26.5]) for (const z of [-26.5, 26.5]) { obst.boites.push([x - 7.9, -215 + z - 7.9, x + 7.9, -215 + z + 7.9]); lampe(x, 9, -215 + z, [1, .6, .25], 6, 34); lampe(x * .7, 25, -215 + z * .7, [1, .6, .25], 5, 36); } lampe(0, 44, -215, [1, .6, .25], 9, 45);
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; if (Math.abs(Math.sin(a)) < .12 || Math.abs(Math.cos(a)) < .12) continue; const x = Math.sin(a) * 74, z = -215 + Math.cos(a) * 66; pose('bouee', x, 0, z, 0, 1, hex(k % 2 ? '#ffb03a' : '#ff4a4a')); lampe(x, 1.6, z, k % 2 ? [1, .7, .25] : [1, .3, .3], .7, 10); obst.ronds.push([x, z, .7, 2]); }
  for (const [x, z, r] of [[-60, -160, .6], [66, -262, 2.4], [-78, -250, 1.2]]) { pose('mouche', x, .1, z, r, 1, hex('#ffb03a')); for (const k of [-8, 0, 8]) { lampe(x + Math.sin(r) * k, 3, z + Math.cos(r) * k, [1, .7, .35], 2.2, 17); obst.ronds.push([x + Math.sin(r) * k, z + Math.cos(r) * k, 3.8, 0]); } }
  pose('basilique', -520, 0, -700, 0, 3.2);
  for (const [x, z, r] of [[-23, 142, Math.PI / 2], [23, -45, -Math.PI / 2], [-121, 20, -Math.PI / 2 * -1], [190, -60, -Math.PI / 2]]) { pose('metro', x + Math.sin(r) * 0, .3, z, r, 1, hex('#ffb03a')); lampe(x + Math.sin(r) * 3, 3, z + Math.cos(r) * 3, [1, .5, .15], 1.8, 13); }
  // tremplins
  for (const [x, z, r] of [[0, 128, Math.PI], [-130, 95, -Math.PI / 2], [150, 95, Math.PI / 2], [205, -160, 0], [0, -110, Math.PI], [112, -60, Math.PI], [-300, 100, 0], [300, -90, Math.PI], [-60, -290 + 14, Math.PI / 2], [-150, -312 + 0, -Math.PI / 2], [40, 312, Math.PI / 2], [-112, 160, 0], [205, 250, Math.PI]]) { pose('rampe', x, 0, z, r, 1, hex('#ffb03a')); obst.rampes.push([x, z, r]); lampe(x, 3, z, [1, .7, .25], 1.4, 13); }
  // canards perdus
  points.canards = [[63, 118], [0, -215], [-205, 36], [-300, -300], [300, 300], [112, -300], [254, 71], [205, 60], [-112, -250], [0, 300]];
  volume(lampes, pleins);
}
/** instances triées à chaque image : détail près de la caméra, version légère au loin, rien hors champ */
export class Foule {
  constructor(scene, geos, sommet) {
    this.l = []; const P = { coin: 95, h16: 95, h12: 90, h8: 80, club: 110, magasin: 140, verre: 120, ronde: 130, gradin: 120, ponton: 46 }, loinMax = { garde: 90, passant0: 110, passant1: 110, passant2: 110, passant3: 110, parasol: 130, guirlande: 160, ampoule: 170, ponton: 330, dalle: 260, morris: 170, kiosque: 170, barque: 170, auto: 170, bouee: 220, metro: 170, lampadaire: 260, arbre: 330, arbre2: 330, passerelle: 330, viaduc: 420, enseigne: 420 };
    for (const [m, L] of inst) { const A = Float32Array.from(L.flat()), n = L.length, g0 = geos[m + 0] || geos[m], g1 = geos[m + 0] && geos[m + 1], holo = m === 'lettres', eau = m === 'cascade'; const S = g0.boundingSphere, by = S.center.y, br = Math.max(S.radius, Math.hypot(S.center.x, S.center.z) + S.radius * .9);
      const mk = (g) => { const b = new T.InstancedBufferGeometry(); b.index = g.index; for (const k in g.attributes) b.setAttribute(k, g.attributes[k]); const ib = new T.InstancedInterleavedBuffer(new Float32Array(n * 12), 12); ib.setUsage(T.DynamicDrawUsage); ['aI', 'aS', 'aT'].forEach((k, i) => b.setAttribute(k, new T.InterleavedBufferAttribute(ib, 4, i * 4))); b.instanceCount = 0;
        const [a, r] = matieres(g, {}, { INST: 1, ...(holo ? { HOLO: 1 } : {}), ...(eau ? { HOLO: 1 } : {}), ...(m === 'eiffel' || m === 'basilique' ? { LOIN: 1 } : {}) }, holo || eau ? { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: eau ? T.DoubleSide : T.FrontSide } : /arbre|garde/.test(m) ? { side: T.DoubleSide } : {}); const M = new T.Mesh(b, a); M.frustumCulled = false; M.mA = a; M.mR = r; M.ib = ib; scene.add(M); return M; };
      this.l.push({ m, A, n, by, br, d0: P[m] || 1e9, max: loinMax[m] || 1e9, M: g1 ? [mk(g0), mk(g1)] : [mk(g0)] }); }
  }
  trier(cam, q = 1) {
    const e = cam.matrixWorld.elements, cx = e[12], cz = e[14], cy = e[13], fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz); const tv = Math.tan(cam.fov * Math.PI / 360) * Math.max(cam.aspect, 1) * 1.06, plongee = Math.abs(e[9]) > .55 || fl < .5; let tri = 0;
    const ux = fx / fl, uz = fz / fl, k = Math.hypot(1, tv);
    for (const o of this.l) { const [a, b] = o.M, da = a.ib.array, db = b && b.ib.array; let i0 = 0, i1 = 0; const d0 = o.d0 * q, mx = o.max * q;
      for (let i = 0, p = 0; i < o.n; i++, p += 12) { const x = o.A[p] - cx, z = o.A[p + 2] - cz, r = o.br * Math.max(o.A[p + 4], o.A[p + 6]); const d2 = x * x + z * z; if (d2 > (mx + r) * (mx + r)) continue;
        if (!plongee && d2 > r * r) { const av = x * ux + z * uz, la = Math.abs(x * uz - z * ux); if (av < -r || la - Math.max(av, 0) * tv > r * k) continue; }
        let D = da, j = i0; if (db && d2 > d0 * d0) { D = db; j = i1++; } else i0++; j *= 12; for (let c = 0; c < 12; c++) D[j + c] = o.A[p + c]; }
      o.M.forEach((M, i) => { const c = i ? i1 : i0; M.geometry.instanceCount = c; M.visible = c > 0; tri += c * M.geometry.index.count / 3; if (c) { M.ib.clearUpdateRanges(); M.ib.addUpdateRange(0, c * 12); M.ib.needsUpdate = true; } }); }
    return tri;
  }
}
