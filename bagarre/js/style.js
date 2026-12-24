/* BAGARRE GÉNÉRALE — les deux habillages du jeu : « encre » (encre de Chine sur papier de riz) et « pixel » (pixel sombre).
   Le choix se fait par l'adresse (?style=encre ou ?style=pixel) ou par le bouton de l'accueil ; il est gardé en mémoire. */
const EXT = !!globalThis.EXT, garde = (o, v) => { try { if (v) globalThis[o].setItem('bagarre-style', v); return globalThis[o].getItem('bagarre-style'); } catch { return null; } };
const ok = (s) => s === 'encre' || s === 'pixel' || s === 'horreur', demande = [new URLSearchParams(location.search).get('style'), location.hash.slice(1), garde('localStorage'), garde('sessionStorage'), String(globalThis.name || '').replace('style-', '')].find(ok);
export const STYLE = demande || 'encre', ENCRE = STYLE === 'encre', PIXEL = !ENCRE, HORREUR = STYLE === 'horreur';   // l'horreur se dessine en pixels, avec ses propres couleurs
globalThis.HORREUR = HORREUR; document.documentElement.dataset.style = PIXEL ? 'pixel' : 'encre'; if (HORREUR) document.documentElement.dataset.monde = 'horreur';
export function change(s) {
  garde('localStorage', s); garde('sessionStorage', s); globalThis.name = 'style-' + s;   // si la mémoire du navigateur est coupée, le nom de la fenêtre suffit
  if (EXT) { if (ok(location.hash.slice(1))) location.hash = s; location.reload(); return; }
  const u = new URL(location.href); u.hash = ''; u.searchParams.set('style', s); location.replace(u);
}

/* bruits partagés par toutes les matières : R grain fin, G lavis (grandes taches), B poils du pinceau (étirés en hauteur), A fibres du papier */
export function bruits(T) {
  const n = 256, d = new Uint8Array(n * n * 4); let g = 7; const al = () => ((g = g * 16807 % 2147483647) / 2147483647);
  const val = (cx, cy) => { const t = Float32Array.from({ length: cx * cy }, al); return (x, y) => { const u = x / n * cx, v = y / n * cy, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const at = (p, q) => t[((q % cy) + cy) % cy * cx + ((p % cx) + cx) % cx]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const L = [val(5, 5), val(11, 11), val(26, 26), val(60, 60)], P = [val(70, 4), val(128, 7), val(34, 3)], F = Float32Array.from({ length: n * n }, al), f = (x, y) => F[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4, gr = f(x, y) * .5 + (f(x + 1, y) + f(x, y + 1) + f(x - 1, y) + f(x, y - 1)) * .125, la = L[0](x, y) * .46 + L[1](x, y) * .28 + L[2](x, y) * .16 + L[3](x, y) * .10, po = P[0](x, y) * .5 + P[1](x, y) * .3 + P[2](x, y) * .2;
    const e = (v, k) => Math.max(0, Math.min(255, (v - .5) * k + 128)); d[o] = e(gr, 330); d[o + 1] = e(la, 430); d[o + 2] = e(po, 400); d[o + 3] = 128;
  }
  for (let k = 0; k < 260; k++) { let x = al() * n, y = al() * n, a = al() * 6.3; const s = al() > .45 ? 46 : -40, m = 10 + al() * 26; for (let i = 0; i < m; i++) { const o = ((y | 0) % n * n + (x | 0) % n) * 4 + 3; d[o] = Math.max(0, Math.min(255, d[o] + s)); x = (x + Math.cos(a) + n) % n; y = (y + Math.sin(a) + n) % n; a += (al() - .5) * .6; } }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t;
}

/* la palette du style pixel : 52 couleurs sales, et une table qui donne la plus proche de n'importe quelle couleur */
export const PALETTE = ('0a090e 14121a 201c28 302a37 473f4c 675c64 8f8480 bdb29e e6dcc0 fbf6e4 ' + '24100e 431a14 6b2b1f 984628 c06e3a dc9c5c efca92 ' + '2f0812 5c0c18 96141f c92a26 ec5b3a ' + '0f1b16 1b3024 2f4c31 4f6e3b 7f9448 b5bd5e ' + '0b1522 13283e 1a4460 2a6f90 55a5b8 9fd6d2 ' + '1e1032 3a1c4e 612d6c 954582 cf7c9c ' + '5a3c10 9c6e18 dba62c f7de7c ' + '2e2618 4c3e28 74623f a08c60').split(' ');
/* Bagarre Funèbre : os, sang séché, moisissure et feux follets */
const FUNEBRE = ('07080b 0f1216 191e22 283033 3c4648 566261 7c8a84 a9b4a6 d4dac6 f2f5e4 ' + '1c0f0d 33191a 4c2a22 6b4230 8f6246 b58a64 d8b88e ' + '24060b 460a12 7a0f1a b01c22 dc4a35 ' + '0b1712 14291d 24452c 3f6b3c 6e9a4a a8cc62 ' + '0a2a22 0f5038 1f8a54 46d07c 9dffb8 ' + '0a1320 12263a 1c4058 2f6a86 5ea2b4 a9dcd8 ' + '170f26 2b1a3c 47284f 6b3f6c 966a92 ' + '4a3210 86601a c69430 f4d070 ' + '26211a 40372a 63563f 8c7a5a').split(' ');
export function tablePalette(T) {
  const lin = (v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), lab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; };
  const C = (HORREUR ? FUNEBRE : PALETTE).map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))), K = C.map((c) => lab(c[0] / 255, c[1] / 255, c[2] / 255)), d = new Uint8Array(1024 * 32 * 4);
  for (let b = 0; b < 32; b++) for (let g = 0; g < 32; g++) for (let r = 0; r < 32; r++) { const q = lab(r / 31, g / 31, b / 31); let m = 9e9, k = 0; for (let i = 0; i < K.length; i++) { const e = (q[0] - K[i][0]) ** 2 * 1.1 + ((q[1] - K[i][1]) ** 2 + (q[2] - K[i][2]) ** 2) * 1.5; if (e < m) { m = e; k = i; } } const o = (g * 1024 + b * 32 + r) * 4; d.set(C[k], o); d[o + 3] = 255; }
  const t = new T.DataTexture(d, 1024, 32, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t;
}
