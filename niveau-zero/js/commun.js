// Ce que tous les matériaux partagent : lumière, ciel, brume, bruit, lueurs des sorts.
import { LIEU } from './pluie-plan.js';
import { hy2 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { COMBAT } from './quel.js';

export const TAILLE = 1536;          // côté du monde, en mètres
export const NB_LUEURS = 8;
// Le style « chemin de pluie » étendu à toute l'île (réglage « Style du monde ») : ciel gris, bruine, brume, sols trempés, couleurs passées, lumières chaudes aux fenêtres.
// Jusqu'où on génère et on dessine (réglage « Distance de vue »). La brume se ferme juste avant : la limite ne se voit pas.
export const PORTEE = { max: 3000, regler(m) { this.max = m; U.uHoriz.value = m < 2000 ? m : 1e5; } };
export const REEL = { oui: false, w: 0, vite: 0 }, PEINTRE = { attend: false }; // PEINTRE : le ciel ne se repeint pas pendant un plan court dont la lumière n'est que de passage
const vide_ = n => { const t = new THREE.DataArrayTexture(new Uint8Array(4 * 4 * 4 * n).fill(128), 4, 4, n); t.needsUpdate = true; return t; }; export const SOLS = { uSC: { value: vide_(3) }, uSN: { value: vide_(3) } }; // pavés, litière, mousse (img/pluie-s-*.webp), partagés avec pluie.js
export const SOLEIL = (COMBAT ? new THREE.Vector3(-.66, .44, -.52) : new THREE.Vector3(-.50, .56, -.62)).normalize();

// ---------- hasard et bruit reproductibles ----------
export function graine(s) {
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const P = new Uint8Array(512);
{ const r = graine(77), a = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const G3 = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
const fondu = t => t * t * t * (t * (t * 6 - 15) + 10);
const mel = (a, b, t) => a + (b - a) * t;
export function bruit(x, y, z, per = 0) {
  let X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  x -= X; y -= Y; z -= Z;
  const w = v => per ? ((v % per) + per) % per : v & 255;
  const X0 = w(X), X1 = w(X + 1), Y0 = w(Y), Y1 = w(Y + 1), Z0 = Z & 255, Z1 = Z + 1 & 255;
  const g = (i, j, k, a, b, c) => { const q = G3[P[P[P[i] + j] + k] % 12]; return q[0] * a + q[1] * b + q[2] * c; };
  const u = fondu(x), v = fondu(y), t = fondu(z);
  return mel(
    mel(mel(g(X0, Y0, Z0, x, y, z), g(X1, Y0, Z0, x - 1, y, z), u), mel(g(X0, Y1, Z0, x, y - 1, z), g(X1, Y1, Z0, x - 1, y - 1, z), u), v),
    mel(mel(g(X0, Y0, Z1, x, y, z - 1), g(X1, Y0, Z1, x - 1, y, z - 1), u), mel(g(X0, Y1, Z1, x, y - 1, z - 1), g(X1, Y1, Z1, x - 1, y - 1, z - 1), u), v), t);
}
export function fbm(x, y, z, o = 4) {
  let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * bruit(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s;
}
export const serre = (v, a, b) => v < a ? a : v > b ? b : v;
export const lisse = (a, b, v) => { v = serre((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export { mel };

// Texture de bruit raccordable. R : nuages, G : cellules, BA : pente de R.
function textureBruit() {
  const N = 512, h = new Float32Array(N * N), c = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  const r = graine(5), M = 14, pts = [];
  for (let i = 0; i < M * M; i++) pts.push([r(), r()]);
  let mn = 9, mx = -9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0, a = .5, f = 5;
    for (let o = 0; o < 6; o++) { s += a * bruit(x / N * f, y / N * f, o * 7.3, f); f *= 2; a *= .53; }
    h[y * N + x] = s; if (s < mn) mn = s; if (s > mx) mx = s;
    const cx = x / N * M, cy = y / N * M, ix = cx | 0, iy = cy | 0; let m = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const p = pts[((iy + j + M) % M) * M + (ix + i + M) % M], dx = ix + i + p[0] - cx, dy = iy + j + p[1] - cy, q = dx * dx + dy * dy;
      if (q < m) m = q;
    }
    c[y * N + x] = Math.sqrt(m);
  }
  const k = 1 / (mx - mn);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, X = (x + 1) % N, Y = (y + 1) % N, x0 = (x + N - 1) % N, y0 = (y + N - 1) % N;
    d[i * 4] = (h[i] - mn) * k * 255;
    d[i * 4 + 1] = serre(c[i], 0, 1) * 255;
    d[i * 4 + 2] = serre(127.5 + (h[y * N + X] - h[y * N + x0]) * k * 1100, 0, 255);
    d[i * 4 + 3] = serre(127.5 + (h[Y * N + x] - h[y0 * N + x]) * k * 1100, 0, 255);
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ---------- uniformes communs ----------
// Un ciel est un jeu de sept couleurs ; on passe de l'un à l'autre en fondu.
const v3 = (r, g, b) => [r, g, b];
export const CIELS = { //   zénith            milieu            horizon           lueur du soleil   soleil            ambiance haut     ambiance bas     nuages, étoiles
  jour:   [v3(.055,.19,.52), v3(.17,.38,.74), v3(.60,.74,.88), v3(.75,.60,.36), v3(3.5,2.95,2.20), v3(.52,.68,.96), v3(.34,.36,.28), .0, 0],
  // le même jour, vu de chaque région
  jgivre:    [v3(.10,.24,.52), v3(.30,.46,.72), v3(.78,.86,.95), v3(.55,.55,.55), v3(3.0,2.95,2.90), v3(.55,.70,.98), v3(.42,.48,.58), .22, 0],
  jcanyon:   [v3(.075,.20,.50), v3(.30,.40,.62), v3(1.02,.74,.50), v3(1.25,.70,.32), v3(3.9,2.85,1.80), v3(.52,.56,.78), v3(.46,.29,.18), .0, 0],
  jvolcan:   [v3(.050,.035,.050), v3(.17,.10,.10), v3(.62,.26,.14), v3(1.5,.45,.14), v3(2.3,1.15,.62), v3(.28,.20,.22), v3(.26,.11,.06), .72, .2],
  jcristal:  [v3(.10,.09,.42), v3(.34,.26,.68), v3(.92,.66,.92), v3(1.1,.62,.85), v3(2.9,2.25,2.65), v3(.48,.42,.88), v3(.34,.24,.44), .12, .5],
  jforet:    [v3(.060,.17,.34), v3(.22,.38,.46), v3(.62,.74,.58), v3(.95,.85,.40), v3(2.9,2.55,1.60), v3(.36,.50,.56), v3(.20,.27,.15), .30, 0],
  jlagune:   [v3(.030,.22,.58), v3(.12,.50,.80), v3(.62,.88,.95), v3(.95,.85,.60), v3(3.9,3.4,2.60), v3(.48,.74,.98), v3(.40,.46,.38), .0, 0],
  jceleste:  [v3(.13,.24,.60), v3(.48,.55,.85), v3(1.18,.96,.86), v3(1.5,1.05,.62), v3(3.7,3.05,2.25), v3(.60,.66,.94), v3(.42,.38,.36), .10, 0],
  soir:   [v3(.09,.14,.36), v3(.42,.34,.48), v3(1.15,.62,.38), v3(1.6,.75,.30), v3(3.1,1.75,.92), v3(.42,.42,.62), v3(.26,.20,.20), .35, .2],
  aube:   [v3(.10,.16,.42), v3(.46,.40,.62), v3(1.20,.76,.62), v3(1.45,.80,.52), v3(2.9,2.0,1.45), v3(.46,.48,.72), v3(.30,.25,.28), .18, .35],
  nuit:   [v3(.012,.022,.060), v3(.030,.055,.125), v3(.075,.110,.190), v3(.12,.17,.28), v3(.55,.72,1.15), v3(.085,.125,.235), v3(.040,.050,.080), .25, 1],
  envers: [v3(.006,.009,.020), v3(.015,.023,.046), v3(.034,.047,.080), v3(.17,.19,.27), v3(2.25,2.20,2.55), v3(.165,.200,.300), v3(.095,.082,.090), .0, 0], // de l'autre côté (envers.js) : une éclipse, et la nuit partout
  sang:   [v3(.085,.008,.018), v3(.34,.035,.040), v3(.90,.17,.075), v3(1.7,.35,.12), v3(2.7,.72,.42), v3(.34,.13,.15), v3(.20,.055,.05), .8, .3],
  divin:  [v3(.34,.40,.62), v3(.82,.72,.62), v3(1.35,1.12,.78), v3(2.1,1.5,.75), v3(4.0,3.2,2.0), v3(.66,.62,.60), v3(.42,.36,.27), .7, 0],
  neant:  [v3(.010,.004,.030), v3(.075,.018,.150), v3(.26,.075,.42), v3(.45,.15,.95), v3(1.15,.72,2.1), v3(.17,.11,.34), v3(.09,.045,.14), .55, 1.4],
  hiver:  [v3(.24,.33,.46), v3(.42,.51,.62), v3(.72,.79,.86), v3(.35,.33,.30), v3(1.7,1.75,1.85), v3(.48,.56,.70), v3(.30,.33,.38), .9, 0],
  pluie:  [v3(.150,.170,.205), v3(.225,.245,.285), v3(.300,.322,.352), v3(.04,.04,.04), v3(.34,.36,.42), v3(.30,.34,.43), v3(.105,.105,.100), 1., 0], // sous les cèdres, une fin de jour grise
  vert:   [v3(.010,.055,.045), v3(.045,.19,.12), v3(.30,.58,.26), v3(.55,.95,.35), v3(1.7,2.3,1.15), v3(.18,.34,.24), v3(.09,.15,.07), .6, .6],
};
// le ciel de Haute-Tension : il y fait toujours nuit, et la ville éclaire les nuages par en dessous
const NEON = [v3(.010,.012,.042), v3(.040,.030,.115), v3(.215,.085,.235), v3(.26,.11,.34), v3(.42,.55,1.05), v3(.105,.115,.235), v3(.150,.065,.150), .42, .55];
if (COMBAT) Object.assign(CIELS, { jour: NEON, nuit: NEON, soir: [v3(.030,.040,.13), v3(.17,.11,.27), v3(1.05,.40,.34), v3(1.7,.55,.35), v3(2.1,.95,.70), v3(.21,.23,.40), v3(.24,.12,.20), .40, .4], aube: [v3(.05,.10,.26), v3(.26,.22,.44), v3(1.05,.55,.55), v3(1.4,.65,.60), v3(2.3,1.5,1.25), v3(.30,.34,.55), v3(.26,.18,.26), .3, .3] });
export const NEONS = [[.08, 1.75, 2.25], [2.5, .16, 1.15], [1.9, 1.75, .10], [2.6, .62, .06], [1.05, .26, 2.6], [.16, 2.2, .75]]; // cyan, rose vif, jaune acide, orange, violet, vert
// les mêmes, en un seul jeu partagé : dans le style réaliste, la ville garde ses enseignes mais en couleurs de vraies lampes (sodium, rouge, vert d'eau, blanc chaud)
const NEONS_VRAIS = [[.16, .95, 1.02], [1.75, .20, .13], [1.70, 1.02, .42], [1.95, .74, .20], [1.18, 1.06, .92], [.34, .92, .62]]; export const uNEONS = { value: NEONS.map(c => new THREE.Vector3(...c)) }; let kNeon = 0;
const teindreNeons = k => { if (k === kNeon) return; kNeon = k; NEONS.forEach((c, i) => { const d = NEONS_VRAIS[i]; uNEONS.value[i].set(...[0, 1, 2].map(j => c[j] + (d[j] - c[j]) * k)); }); };
export const U = {
  ...(COMBAT ? { uLampes: { value: null }, uPlan: { value: null }, uTrame: { value: 0 } } : {}),
  uFranc: { value: new THREE.Vector4 }, uFrancP: { value: new THREE.Vector4 }, uCoupe: { value: new THREE.Vector4(0, -999, 0, 0) }, uPiece: { value: new THREE.Vector4(-1, 0, 0, 0) }, uPieceR: { value: new THREE.Vector4 }, uFin: { value: 1 }, uPresF: { value: 1 }, uSous: { value: 0 }, uNivS: { value: 0 }, uTemps: { value: 0 }, uTempsM: { value: 0 }, uGel: { value: new THREE.Vector2(-1e4, 0) }, // uTempsM : l'heure du monde, que les sorts de temps ralentissent ou arrêtent ; uTemps : celle du mage et de ses sorts ; uGel : début et durée du dernier arrêt
  uHoriz: { value: 1e5 }, uPanA: { value: null }, uPanB: { value: null }, uFondu: { value: 0 }, uTonA: { value: new THREE.Vector3(1, 1, 1) }, uTonB: { value: new THREE.Vector3(1, 1, 1) }, uPluv: { value: 0 }, uEnvers: { value: 0 }, uLieu: { value: 0 }, uOrage: { value: 0 }, uEclair: { value: 0 }, uNuages: { value: .1 }, uEtoiles: { value: 0 }, uNuit: { value: 0 }, uNeige: { value: 0 }, uBrume: { value: 0 }, uMouille: { value: 0 }, uArc: { value: 0 },
  uSoleil: { value: SOLEIL }, uBruit: { value: null }, uMap: { value: null }, uEtat: { value: null }, uBiome: { value: null },
  uPal: { value: Array.from({ length: 7 }, () => new THREE.Vector3) },
  uLum: { value: Array.from({ length: NB_LUEURS }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLumC: { value: Array.from({ length: NB_LUEURS }, () => new THREE.Vector3) }, uNbL: { value: 0 },
  uImpact: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 1)) }, uImpT: { value: new Float32Array(6).fill(-99) }, uImpC: { value: Array.from({ length: 6 }, () => new THREE.Vector3) },
  uOmbA: { value: null }, uOmbB: { value: null }, uMatA: { value: new THREE.Matrix4 }, uMatB: { value: new THREE.Matrix4 }, uPixA: { value: new THREE.Vector2(1, 1) }, uPixB: { value: new THREE.Vector2(1, 1) },
  uMatC: { value: null }, uMatN: { value: null }, uEau: { value: null }, uTrace: { value: null }, uLiq: { value: null }, uBrise: { value: Array.from({ length: 4 }, () => new THREE.Vector4) }, uBriseD: { value: Array.from({ length: 4 }, () => new THREE.Vector4) }, uRides: { value: null }, uRidesO: { value: new THREE.Vector3(0, 0, 48) },
};
// Climat courant, en fondu vers le climat voulu.
// Par un ciel « vivant », les heures passent (jour, soir, nuit, aube) et le temps change : clair, nuages, brume, pluie, orage, puis l'arc-en-ciel.
// les mêmes heures et les mêmes régions, vues par temps de pluie
const REELS = { jour: [v3(.150,.172,.208), v3(.240,.264,.305), v3(.375,.392,.412), v3(.12,.10,.07), v3(.62,.59,.57), v3(.350,.395,.475), v3(.135,.135,.122), .92, 0],
  jgivre: [v3(.235,.265,.315), v3(.345,.375,.425), v3(.505,.535,.570), v3(.08,.08,.08), v3(.66,.69,.74), v3(.430,.480,.560), v3(.210,.225,.250), 1., 0], jcanyon: [v3(.190,.182,.182), v3(.315,.288,.262), v3(.480,.405,.330), v3(.26,.17,.09), v3(.92,.72,.53), v3(.400,.375,.370), v3(.190,.140,.105), .8, 0],
  jvolcan: [v3(.050,.046,.052), v3(.125,.098,.092), v3(.330,.170,.112), v3(.70,.24,.08), v3(.80,.44,.28), v3(.275,.225,.232), v3(.190,.098,.066), .95, 0], jcristal: [v3(.098,.098,.165), v3(.195,.188,.290), v3(.345,.310,.425), v3(.16,.11,.16), v3(.58,.50,.62), v3(.300,.295,.430), v3(.150,.125,.175), .9, .1],
  jforet: [v3(.100,.128,.122), v3(.175,.212,.198), v3(.285,.325,.295), v3(.12,.13,.07), v3(.52,.55,.45), v3(.315,.375,.375), v3(.125,.145,.110), 1., 0], jlagune: [v3(.125,.180,.218), v3(.232,.300,.338), v3(.405,.455,.468), v3(.14,.13,.09), v3(.70,.68,.62), v3(.340,.420,.480), v3(.150,.165,.150), .85, 0], jceleste: [v3(.215,.232,.290), v3(.365,.372,.420), v3(.580,.535,.490), v3(.34,.26,.17), v3(.98,.86,.70), v3(.430,.450,.525), v3(.215,.195,.185), .8, 0],
  soir: [v3(.070,.092,.155), v3(.185,.195,.265), v3(.430,.330,.290), v3(1.25,.52,.17), v3(1.45,.80,.42), v3(.255,.285,.375), v3(.125,.108,.108), .85, 0], aube: [v3(.115,.130,.170), v3(.250,.240,.275), v3(.500,.400,.345), v3(.52,.32,.18), v3(.92,.68,.50), v3(.305,.315,.385), v3(.150,.130,.128), .8, 0], nuit: [v3(.011,.016,.032), v3(.026,.037,.064), v3(.058,.075,.108), v3(.06,.08,.13), v3(.28,.36,.54), v3(.074,.096,.156), v3(.036,.041,.056), .7, .35],
  sang: [v3(.050,.022,.026), v3(.160,.060,.058), v3(.440,.150,.095), v3(.80,.22,.09), v3(1.1,.42,.27), v3(.235,.135,.145), v3(.120,.052,.046), .95, 0], divin: [v3(.300,.310,.350), v3(.500,.465,.430), v3(.800,.690,.540), v3(.95,.70,.38), v3(1.7,1.4,1.0), v3(.500,.485,.480), v3(.270,.240,.200), .85, 0], neant: [v3(.016,.011,.030), v3(.055,.030,.092), v3(.150,.075,.230), v3(.24,.11,.50), v3(.62,.44,1.05), v3(.130,.102,.225), v3(.066,.042,.094), .8, .3], hiver: [v3(.225,.260,.315), v3(.340,.375,.430), v3(.510,.545,.585), v3(.08,.08,.08), v3(.64,.68,.75), v3(.420,.475,.565), v3(.215,.230,.255), 1., 0], vert: [v3(.018,.045,.040), v3(.050,.115,.082), v3(.190,.300,.165), v3(.26,.40,.17), v3(.80,.98,.60), v3(.155,.235,.180), v3(.078,.108,.062), .85, .1] };
for (const c of Object.values(REELS)) [[1, 1.12], [2, 1.24], [3, 1.3], [4, 1.35], [5, 1.50], [6, 1.45]].forEach(([i, k]) => { c[i] = c[i].map(v => v * k); });
if (COMBAT) { const N = [v3(.013,.017,.025), v3(.040,.047,.060), v3(.150,.138,.130), v3(.20,.14,.10), v3(.40,.46,.56), v3(.205,.232,.285), v3(.165,.140,.118), .92, 0]; Object.assign(REELS, { jour: N, nuit: N, soir: [v3(.030,.034,.048), v3(.090,.084,.092), v3(.330,.225,.165), v3(.75,.36,.16), v3(1.0,.62,.38), v3(.225,.230,.275), v3(.165,.128,.108), .9, 0], aube: [v3(.050,.060,.080), v3(.125,.135,.155), v3(.330,.300,.275), v3(.45,.30,.18), v3(.85,.72,.58), v3(.270,.290,.340), v3(.180,.160,.145), .9, 0] }); }
const BRUINE = COMBAT ? { clair: [.70, .42, 1.15], nuages: [.72, .36, .90], brume: [.62, .38, 2.1], pluie: [.80, .60, 1.25], orage: [.95, 1, 1.0] } : { clair: [.60, .34, .95], nuages: [.62, .24, .70], brume: [.52, .30, 2.3], pluie: [.78, .55, 1.15], orage: [.95, 1, .80] };
const TEMPS = { clair: [0, 0, 0], nuages: [.42, 0, 0], brume: [.35, 0, 1], pluie: [.75, .42, .25], orage: [.95, 1, .12], chemin: [.6, .5, 3.6] }, JOURNEE = 1080, pas = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const climat = { but: 'jour', v: null, orage: 0, region: 'valbrume', vivant: false, h: 60, temps: 'clair', tT: 100, arc: 0, m: [0, 0, 0], nuit: 0, regler(nom, orage = 0) { this.but = nom; this.orage = orage; },
  tirer() { const r = Math.random(), a = this.temps; this.temps = a === 'clair' ? r < .38 ? 'nuages' : r < .55 ? 'brume' : r < .8 ? 'pluie' : 'clair' : a === 'nuages' ? r < .45 ? 'pluie' : r < .65 ? 'orage' : 'clair' : a === 'pluie' ? r < .35 ? 'orage' : 'clair' : 'clair'; this.changer(this.temps, a); },
  changer(n, avant = this.temps) { if (n === 'clair' && (avant === 'pluie' || avant === 'orage')) this.tArc = 75; this.temps = n; this.tT = n === 'clair' ? 110 + Math.random() * 130 : 55 + Math.random() * 60; },
  maj(dt) { const la = this.but === 'envers', chez = LIEU.dedans, reel = REEL.oui && !chez && !la, CI = reel ? REELS : CIELS, jour = this.but === 'jour', vif = jour && this.vivant && !chez; REEL.vite = Math.max(0, REEL.vite - dt); REEL.w += ((REEL.oui ? 1 : 0) - REEL.w) * (1 - Math.exp(-dt * 2.2)); if (Math.abs(REEL.w - (REEL.oui ? 1 : 0)) < .004) REEL.w = REEL.oui ? 1 : 0; U.uPluv.value = la ? 0 : REEL.w; U.uEnvers.value += ((la ? 1 : 0) - U.uEnvers.value) * Math.min(1, dt * 6); if (COMBAT) teindreNeons(REEL.w); let c = chez ? CIELS.pluie : jour && !(COMBAT && reel) && CI['j' + this.region] || CI[this.but] || CIELS[this.but], nuit = jour || this.but === 'divin' || this.but === 'hiver' ? 0 : 1; const k = this.v ? 1 - Math.exp(-dt * 1.4) : 1; if (!this.v) this.v = 1;
    if (vif) { this.h = (this.h + dt) % JOURNEE; if ((this.tT -= dt) < 0) this.tirer(); const h = this.h, so = pas(470, 540, h) * (1 - pas(620, 690, h)), nu = pas(620, 690, h) * (1 - pas(860, 920, h)), au = pas(860, 920, h) * (1 - pas(960, 1040, h)), J = 1 - so - nu - au, A = [[c, J], [CI.soir, so], [CI.nuit, nu], [CI.aube, au]].filter(x => x[1] > .001); if (A.length > 1 || A[0][0] !== c) { const d = []; for (let i = 0; i < 9; i++) d.push(i < 7 ? [0, 1, 2].map(q => A.reduce((s, [x, w]) => s + x[i][q] * w, 0)) : A.reduce((s, [x, w]) => s + x[i] * w, 0)); c = d; } nuit = nu * .95 + so * .25; } if (COMBAT) nuit = 1;
    const t = chez ? TEMPS.chemin : reel ? BRUINE[vif ? this.temps : 'clair'] : vif ? TEMPS[this.temps] : TEMPS.clair, kt = 1 - Math.exp(-dt * (chez || REEL.vite > 0 || this.m[2] > (reel ? 2.4 : 1.1) ? 1.3 : .22)), m = this.m; for (let i = 0; i < 3; i++) m[i] += (t[i] - m[i]) * (this.v2 ? kt : 1); this.v2 = 1; this.tArc = Math.max(0, (this.tArc || 0) - dt); const gris = m[1] * .5 + m[0] * .22;
    for (let i = 0; i < 7; i++) { const p = U.uPal.value[i], g = i < 3 ? gris * .75 : i === 3 || i === 4 ? gris : 0, l = (c[i][0] * .3 + c[i][1] * .5 + c[i][2] * .2) * (i === 4 ? .62 : i === 3 ? .15 : i < 3 ? .72 : 1); p.x += (c[i][0] * (1 - g) + l * g * .95 - p.x) * k; p.y += (c[i][1] * (1 - g) + l * g - p.y) * k; p.z += (c[i][2] * (1 - g) + l * g * 1.06 - p.z) * k; }
    const or = Math.max(this.orage, m[1]), V = U; V.uNuages.value += (Math.max(c[7], m[0]) - V.uNuages.value) * k; V.uEtoiles.value += (c[8] * (1 - m[0]) - V.uEtoiles.value) * k; V.uOrage.value += (or - V.uOrage.value) * k; V.uBrume.value += (m[2] - V.uBrume.value) * k; V.uNuit.value += (nuit - V.uNuit.value) * k; V.uNeige.value += ((this.but === 'hiver' ? 1 : 0) - V.uNeige.value) * k * .5; V.uEclair.value *= Math.exp(-dt * 7);
    V.uMouille.value += (V.uOrage.value > .1 ? (Math.max(reel ? .86 : 0, Math.min(1, V.uOrage.value * 1.6)) - V.uMouille.value) * dt * (chez || REEL.vite > 0 ? 1.2 : .14) : COMBAT && V.uMouille.value < .8 ? Math.min(dt, .8 - V.uMouille.value) : -V.uMouille.value * dt * (REEL.vite > 0 ? .8 : .022)); V.uArc.value += ((this.tArc > 0 && nuit < .3 && !reel ? 1 : 0) - V.uArc.value) * dt * .25; } };
// ---------- images cuites dans Blender ----------
const image = src => new Promise((ok, ko) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => ko(Error('image absente : ' + src)); i.src = src; });
// décodée à côté quand le navigateur sait le faire : une grande image lue sur place arrête le jeu un instant
const BITMAP = typeof createImageBitmap === 'function' && !(/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) && !(+(navigator.userAgent.match(/Version\/(\d+)/) || [])[1] >= 17));
async function peinte(src) { if (BITMAP) try { const q = await fetch(src); if (q.ok) return await createImageBitmap(await q.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch {} return image(src); }
const reduire = async (b, k) => { if (k < 2 || !(typeof ImageBitmap === 'function' && b instanceof ImageBitmap)) return b; try { const p = await createImageBitmap(b, { resizeWidth: b.width / k, resizeHeight: b.height / k, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); b.close(); return p; } catch { return b; } };
export const PETIT = COMBAT && matchMedia('(pointer:coarse)').matches ? 2 : 1; // Haute-Tension sur téléphone : deux combattants à la fois, donc des images de corps deux fois moins larges
// La mémoire : au-delà d'une limite, un iPhone coupe la page et la relance. Une image montée sur la carte graphique n'a donc plus de double ici ; si la carte graphique perd tout, `refaire` la relit.
export const MEM = { mobile: matchMedia('(pointer:coarse)').matches, leger: false }; const montees = new Set;
const sansDouble = (t, refaire) => { t.refaire = refaire; montees.add(t); t.addEventListener('dispose', () => montees.delete(t)); t.onUpdate = () => { const i = t.image; if (i?.data) i.data = null; else i?.close?.(); }; return t; };
export async function remonter() { for (const t of montees) { const i = t.image; t.source = new THREE.Source(i?.depth ? { data: null, width: i.width, height: i.height, depth: i.depth } : null); } for (const t of [...montees]) try { t.source = new THREE.Source(await t.refaire()); t.needsUpdate = true; } catch (e) { console.warn('image', e); } }
export async function texImage(src, aniso = 4, k = 1) { // k : ce qu'on ne voit presque jamais se garde en plus petit
  const lire = async () => { const b = await peinte(src); return reduire(b, MEM.leger && b.width / k >= 2048 ? k * 2 : k); }, t = sansDouble(new THREE.Texture(await lire()), lire); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export function texCanvas(c, aniso = 4) { const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; return t; }
export async function couches(src, cote, col, nb, aniso = 2) { // planche → tableau de textures raccordables
  const lire = async () => { const i = await image(src), c = document.createElement('canvas'); c.width = c.height = cote; const g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(cote * cote * 4 * nb);
  for (let k = 0; k < nb; k++) { g.drawImage(i, (k % col) * cote, (k / col | 0) * cote, cote, cote, 0, 0, cote, cote); d.set(g.getImageData(0, 0, cote, cote).data, k * cote * cote * 4); }
    c.width = c.height = 0; return { data: d, width: cote, height: cote, depth: nb }; };
  const t = sansDouble(new THREE.DataArrayTexture((await lire()).data, cote, cote, nb), lire); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export const oct = s => { if (typeof s !== 'string') return s; if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s).buffer; const b = atob(s), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u.buffer; };
// décode un grand modèle morceau par morceau, en laissant passer des images entre deux
export async function octets(d, cles = 'pnubwimcfl') { for (const k of cles) if (typeof d[k] === 'string' && d[k].length > 60000) { d[k] = oct(d[k]); await new Promise(r => setTimeout(r, 12)); } return d; }
export async function preparerMatieres() { U.uBruit.value = textureBruit(); [U.uMatC.value, U.uMatN.value] = await Promise.all([couches('img/mat-c.webp', 512, 4, 16, 4), couches('img/mat-n.webp', 512, 4, 16, 4)]); }

export const GLSL = /* glsl */`
uniform float uFin; // jusqu'où le sol montre ses détails (1 : au plus loin)
uniform float uSous,uNivS; // la caméra est sous l'eau ; hauteur de la surface au-dessus d'elle
uniform vec2 uGel; uniform float uPresF; uniform float uHoriz,uPluv,uEnvers,uLieu,uBrume,uMouille,uArc,uTemps,uTempsM,uOrage,uEclair,uNuages,uEtoiles,uNuit,uNeige; uniform vec3 uSoleil; uniform vec3 uPal[7];
uniform sampler2D uBruit,uEtat,uBiome,uTrace,uRides; uniform highp sampler2D uEau; uniform sampler2D uLiq; uniform vec3 uRidesO; uniform highp sampler2D uMap; // uMap : hauteur du sol, hauteur d'ombre. uEtat : chemin, culture, sable, herbe
uniform vec4 uLum[${NB_LUEURS}]; uniform vec3 uLumC[${NB_LUEURS}]; uniform int uNbL;
uniform vec4 uFranc,uFrancP; bool tranche(vec3 p){ return uFranc.w>.5&&dot(p-uFrancP.xyz,uFranc.xyz)<uFrancP.w*step(uFranc.w*.040,abs(p.y-uFrancP.y))&&distance(p,uFrancP.xyz)<uFranc.w; } // le héros à cheval sur une déchirure : ce qui est encore de l'autre côté ne se voit pas ; uFrancP.w : sauf à hauteur des mains, on cache encore ça de plus (quand elles seules sortent)
uniform vec4 uCoupe; // le mage est dans une pièce : sa position, et de combien on ouvre la vue
uniform vec4 uPiece,uPieceR; // pièce la plus proche : numéro, plafond, demi-largeur, demi-profondeur ; centre, cosinus, sinus
uniform vec4 uImpact[6]; uniform float uImpT[6]; uniform vec3 uImpC[6];
#define MONDE ${TAILLE.toFixed(1)}
// qui = numéro du bâtiment ; dehors : 1 façade et toit, 0 murs de la pièce, -1 meubles. On retire net ce qui est entre la caméra et le mage.
bool ouvrirVue(vec3 p,float g,float qui,float genre){ if(uCoupe.w<.02||abs(qui-uPiece.x)>1e-5||p.y<uCoupe.y-.72) return false; if(genre>.5||p.y>uPiece.y-.42&&cameraPosition.y>uPiece.y-.42) return g<uCoupe.w; vec3 v=cameraPosition-uCoupe.xyz, q=p-uCoupe.xyz; v.y*=.35; v=normalize(v); float a=dot(q,v); if(genre<-.5) return a>.5&&length(q-v*a)<1.1*uCoupe.w; return a>.6&&g<uCoupe.w; }
precision highp sampler2DShadow; precision highp sampler2DArray;
uniform highp sampler2DShadow uOmbA,uOmbB; uniform mat4 uMatA,uMatB; uniform vec2 uPixA,uPixB;
#ifdef SIMPLE
const float uSimple=1.;
#else
const float uSimple=0.;
#endif
uniform highp sampler2DArray uMatC,uMatN;

${COMBAT ? `#define HT 1
uniform sampler2D uLampes; // la ville vue de dessus : RVB, la lumière des rues et des enseignes ; A, la part de ciel visible entre les tours
vec4 quartier(vec3 p){ vec2 u=p.xz/720.+.5; if(max(abs(u.x-.5),abs(u.y-.5))>.495) return vec4(0.,0.,0.,1.); return textureLod(uLampes,u,0.); }
float cielVu(vec3 p){ return mix(quartier(p).a,1.,smoothstep(6.,95.,p.y-9.)); }
vec3 lampes(vec3 p,vec3 n){ vec3 q=quartier(p).rgb; q=mix(q,mix(q,vec3(dot(q,vec3(.32,.48,.20)))*vec3(1.62,1.06,.60),.78),uPluv); return q*q*exp(-abs(p.y-10.5)*.085)*(.55+.45*n.y*n.y+.35*max(-n.y,0.))*(.10+2.0*uNuit); }
` : ''}vec3 ciel(vec3 d){
  float h=max(d.y,0.), s=max(dot(d,uSoleil),0.);
  vec3 c=mix(uPal[2],uPal[1],smoothstep(0.,.22,h)); c=mix(c,uPal[0],smoothstep(.12,.80,h));
  c+=uPal[3]*(pow(s,5.)*.22*exp(-h*1.6)+pow(s,26.)*.42);
  return c+vec3(.35,.42,.62)*uEclair*(.35+.65*exp(-h*2.));
}
// Lueurs mobiles : projectiles, explosions, auras.
// le vent des sorts, à un endroit du monde : quatre brises au plus (forces.js). uBrise : x, z, rayon, force ; uBriseD : direction, tournoiement, aspiration
uniform vec4 uBrise[4],uBriseD[4];
vec2 brise(vec2 o){ vec2 v=vec2(0.); for(int i=0;i<4;i++){ vec4 b=uBrise[i]; if(b.w<=0.) continue; vec2 q=o-b.xy; float l=length(q)+.1; if(l>b.z) continue; vec4 d=uBriseD[i]; q/=l; v+=(d.xy+vec2(q.y,-q.x)*d.z-q*d.w)*(1.-smoothstep(b.z*.30,b.z,l))*b.w*(.72+.28*sin(uTempsM*(9.+float(i))+o.x*.5+o.y*.7)); } return v; }
vec3 lueurs(vec3 p,vec3 n){
  vec3 c=vec3(0.);
  for(int i=0;i<uNbL;i++){ vec3 l=uLum[i].xyz-p; float d2=dot(l,l), r=uLum[i].w, a=1.-d2/(r*r); if(a>0.) c+=uLumC[i]*a*a*(.28+.72*max(dot(n,l)*inversesqrt(d2+.01),0.)); }
  ${COMBAT ? 'c/=1.+.30*max(c.r,max(c.g,c.b)); c+=lampes(p,n);' : ''}
  return c;
}
vec3 ambiance(vec3 n){
  vec3 c=mix(uPal[6],uPal[5],n.y*.5+.5); c+=uPal[5]*.22*max(dot(n,normalize(vec3(.5,.30,.8))),0.);
  return c+vec3(.5,.6,.85)*uEclair*max(n.y*.6+.4,0.);
}
vec3 jourSoleil(){ return uPal[4]*mix(1.,.45,uOrage); }
// Reflet du soleil selon la rugosité de la matière (GGX), et part de lumière que la tranche d'une matière renvoie (Fresnel).
float reflet(vec3 n,vec3 V,float r){ vec3 H=normalize(V+uSoleil); float a=r*r,a2=a*a,nh=max(dot(n,H),0.),lh=max(dot(uSoleil,H),.32),d=nh*nh*(a2-1.)+1.; return min(a2/(4.*d*d*lh*lh*(r+.5)),24.)*max(dot(n,uSoleil),0.); }
float tranche(float nv,float f0,float r){ return f0+(max(1.-r,f0)-f0)*pow(1.-nv,5.); }
${COMBAT ? 'uniform float uTrame; ' : ''}float grain(vec2 p){ return fract(52.9829189*fract(dot(floor(p)${COMBAT ? '+uTrame*5.588238' : ''},vec2(.06711056,.00583715)))); }
#ifdef EN_FRAG
float voir(highp sampler2DShadow s,vec3 q,vec2 px,float r){
  float a=grain(gl_FragCoord.xy)*6.2832,c=cos(a),d=sin(a); mat2 m=mat2(c,d,-d,c); vec2 k=px*r;
  return (texture(s,vec3(q.xy+m*vec2(-.33,-.94)*k,q.z))+texture(s,vec3(q.xy+m*vec2(.94,-.20)*k,q.z))+texture(s,vec3(q.xy+m*vec2(-.61,.66)*k,q.z))+texture(s,vec3(q.xy+m*vec2(.25,.35)*k,q.z)))*.25;
}
#endif
// régions : a = givre, canyon, volcan ; b = cristal, forêt, lagune
void biomes(vec2 p,out vec3 a,out vec3 b){ vec2 u=clamp(p/MONDE+.5,.004,.996); u.x*=.5; a=textureLod(uBiome,u,0.).rgb; b=textureLod(uBiome,u+vec2(.5,0.),0.).rgb; }
float soleilLoin(vec3 p){ vec2 u=p.xz/MONDE+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return 1.; return smoothstep(-5.,.5,p.y-texture(uMap,u).g); }
float nueeS(vec3 p){ vec2 q=(p.xz-uSoleil.xz*p.y*.8)*.00135+vec2(uTempsM*.0042,uTempsM*.0021); float n=textureLod(uBruit,q,0.).r*.72+textureLod(uBruit,q*3.1+.37,1.).g*.28; return mix(1.,mix(.42,1.,smoothstep(.60,.42,n)),1.-uNuit*.7); }
// La même chose calculée une fois par sommet, pour l'herbe.
float soleilSom(vec3 p){ vec3 a=(uMatA*vec4(p,1.)).xyz, ea=abs(a-.5); float r;
  if(max(ea.x,max(ea.y,ea.z))<.485){ vec2 k=uPixA*1.6; r=(texture(uOmbA,a+vec3(-k.x*.4,-k.y,0.))+texture(uOmbA,a+vec3(k.x,-k.y*.3,0.))+texture(uOmbA,a+vec3(-k.x*.7,k.y*.8,0.)))/3.; }
  else { vec3 b=(uMatB*vec4(p+vec3(0.,.4,0.),1.)).xyz, eb=abs(b-.5); r=max(eb.x,max(eb.y,eb.z))<.49?texture(uOmbB,b):soleilLoin(p); }
  return r*nueeS(p); }
#ifdef EN_FRAG
// Part de soleil reçue par p : ombre fine près de la caméra, large ensuite, puis celle des montagnes.
float nuee(vec3 p){ vec2 q=(p.xz-uSoleil.xz*p.y*.8)*.00135+vec2(uTempsM*.0042,uTempsM*.0021); float n=texture(uBruit,q).r*.72+texture(uBruit,q*3.1+.37).g*.28; return mix(1.,mix(.42,1.,smoothstep(.60,.42,n)),1.-uNuit*.7); } // l'ombre des nuages court sur les plaines
float soleilVu_(vec3 p,vec3 n);
float soleilVu(vec3 p,vec3 n){ return soleilVu_(p,n)*nuee(p); }
float soleilVu_(vec3 p,vec3 n){
  float r=1.; vec3 b=(uMatB*vec4(p+n*.55,1.)).xyz, eb=abs(b-.5); float kb=smoothstep(.43,.495,max(eb.x,max(eb.y,eb.z)));
  vec3 a=(uMatA*vec4(p+n*.09,1.)).xyz, ea=abs(a-.5); float ka=smoothstep(.42,.49,max(ea.x,max(ea.y,ea.z)));
  if(uSimple>.5) return kb<1.?mix(texture(uOmbB,b),soleilLoin(p),kb):soleilLoin(p);
  if(ka>0.){ r=kb<1.?voir(uOmbB,b,uPixB,1.5):1.; if(kb>0.) r=mix(r,soleilLoin(p),kb); }
  if(ka<1.) r=mix((voir(uOmbA,a,uPixA,1.5)*.55+voir(uOmbA,a+vec3(uPixA*.5,0.),uPixA,4.2)*.45),r,ka); // bord net au contact, plus doux autour
  return r;
}
// Repère de la surface d'après les dérivées de ses coordonnées de texture.
void repere(vec3 p,vec2 uv,vec3 n,out vec3 T,out vec3 B){
  vec3 a=dFdx(p),b=dFdy(p); vec2 u=dFdx(uv),v=dFdy(uv); vec3 r1=cross(b,n),r2=cross(n,a);
  T=r1*u.x+r2*v.x; B=r1*u.y+r2*v.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); T*=m; B*=m;
}
// Matière projetée selon les deux axes dominants : couleur, relief, occlusion.
void biplan(vec3 p,vec3 dx,vec3 dy,vec3 n,float L,out vec3 c,out vec3 d,out float ao){
  vec3 a=abs(n);
  ivec3 ma=(a.x>a.y&&a.x>a.z)?ivec3(0,2,1):(a.y>a.z)?ivec3(1,0,2):ivec3(2,0,1), mi=(a.x<a.y&&a.x<a.z)?ivec3(0,2,1):(a.y<a.z)?ivec3(1,0,2):ivec3(2,0,1);
  int k=3-ma.x-mi.x; ivec3 me=k==0?ivec3(0,2,1):k==1?ivec3(1,0,2):ivec3(2,0,1);
  vec2 w=clamp((vec2(a[ma.x],a[me.x])-.5773)/(1.-.5773),0.,1.); w=pow(w,vec2(.35))+vec2(1e-4,0.); w/=w.x+w.y;
  vec3 u=vec3(p[ma.y],p[ma.z],L), v=vec3(p[me.y],p[me.z],L);
  vec2 ux=vec2(dx[ma.y],dx[ma.z]),uy=vec2(dy[ma.y],dy[ma.z]),vx=vec2(dx[me.y],dx[me.z]),vy=vec2(dy[me.y],dy[me.z]);
  vec3 q=textureGrad(uMatN,u,ux,uy).xyz; c=textureGrad(uMatC,u,ux,uy).rgb*w.x; d=vec3(0.); d[ma.y]+=(q.x*2.-1.)*w.x; d[ma.z]+=(q.y*2.-1.)*w.x; ao=q.z*w.x;
  if(w.y>.02){ q=textureGrad(uMatN,v,vx,vy).xyz; c+=textureGrad(uMatC,v,vx,vy).rgb*w.y; d[me.y]+=(q.x*2.-1.)*w.y; d[me.z]+=(q.y*2.-1.)*w.y; ao+=q.z*w.y; } else { c/=w.x; ao/=w.x; }
}
#endif
// Sous l'eau : la lumière se perd en descendant, le rouge d'abord, et le lointain se fond dans le bleu.
vec3 diffusEau(vec3 r,float prof){ vec3 c=mix(vec3(.010,.050,.125),vec3(.030,.235,.310),exp(-prof*.040)); c*=.42+.95*smoothstep(-.75,.95,r.y); return c*(uPal[5]*1.25+uPal[4]*.16*(1.+1.6*pow(max(dot(r,uSoleil),0.),4.)))*exp(-prof*.021)*mix(1.,.55,uOrage)+vec3(.0012,.0045,.0095); }
float caustique(vec3 p){ vec2 q=(p.xz-uSoleil.xz/max(uSoleil.y,.3)*(p.y-uNivS))*.085; float t=uTempsM*.045; float a=texture(uBruit,q+vec2(t,t*.6)).g, b=texture(uBruit,q*1.31-vec2(t*.8,-t*.5)+.37).g; return pow(1.-min(1.,abs(a-b)*4.6),4.); }
#ifdef EN_FRAG
uniform sampler2D uPanA,uPanB; uniform float uFondu; uniform vec3 uTonA,uTonB;
#endif
${COMBAT ? '' : `#ifdef EN_FRAG
// le ciel tel qu'on le voit, nuages compris : ce qui est trop loin s'y efface, sans laisser de silhouette
vec3 cielNu(vec3 d){ vec2 u=vec2(atan(d.x,d.z)/6.28318+.5,sqrt(clamp(d.y,0.,1.))); vec4 n=mix(textureLod(uPanA,u,0.)*vec4(uTonA,1.),textureLod(uPanB,u,0.)*vec4(uTonB,1.),uFondu); n*=smoothstep(0.,.055,d.y); return mix(ciel(d)*(1.-n.a*.985)+n.rgb,ciel(vec3(d.x,.03,d.z)),1.-smoothstep(-.01,.075,d.y)); }
#endif
`}vec4 brumeV(vec3 p){
  vec3 v=p-cameraPosition; float d=length(v); if(uSous>.5) return vec4(diffusEau(v/d,max(uNivS-cameraPosition.y,0.)),1.-exp(-d*.036)); vec3 r=v/d; float k=.016, dy=v.y;
  float e=exp(-k*max(cameraPosition.y,0.)), t=k*dy, it=abs(t)>.001?(1.-exp(-t))/t:1.; float dens=mix(.00085,.0030,max(uOrage*.8,uNuages*.35))+uBrume*.0052;
  float f=1.-exp(-max(d-12.,0.)*(dens*.45+dens*1.2*e*it));
  f=1.-(1.-f)*(1.-smoothstep(uHoriz*.52,uHoriz*.95,length(v*vec3(1.,.5,1.)))); // le bout du monde généré se perd dans la brume
  vec3 fc=ciel(normalize(vec3(r.x,max(r.y,0.)*.6+.045,r.z)));
  ${COMBAT ? '' : `
  #ifdef EN_FRAG
  if(uHoriz<9e3){ float q=smoothstep(uHoriz*.45,uHoriz*.85,d); if(q>0.) fc=mix(fc,cielNu(r),q); }
  #endif
  `}return vec4(fc,clamp(f,0.,1.));
}
vec3 brume(vec3 c,vec3 p){ if(uSous>.5){ vec3 v=p-cameraPosition; float d=length(v); vec3 T=exp(-d*vec3(.072,.036,.030)); c*=exp(-max(uNivS-p.y,0.)*vec3(.042,.013,.009)); return c*T+diffusEau(v/d,max(uNivS-cameraPosition.y,0.))*(1.-T); } vec4 b=brumeV(p); ${COMBAT ? 'if(uPluv>.01){ vec3 q=quartier(p).rgb; q=mix(q,vec3(dot(q,vec3(.32,.48,.20)))*vec3(1.45,.90,.50),.75); b.rgb+=q*q*.85*uPluv*exp(-max(p.y-9.,0.)*.050); } ' : ''}return mix(c,b.rgb,b.a); }
`; // en ville, sous la pluie, les lampadaires éclairent la brume

// Une matière ; avec « ombre », elle projette aussi : même géométrie, vue depuis le soleil.
export function matiere(o) {
  let { vert, frag, uniforms = {}, ombre, simple = !!ombre, franc, ...reste } = o;
  if (franc) { const c = s => (/vec3 vP\b|,vP\b/.test(s) ? '' : 'varying vec3 vP;\n') + s.replace('void main(){', 'void main(){ if(tranche(vP)) discard; '); frag = c(frag); if (ombre) ombre = c(typeof ombre === 'string' ? ombre : 'void main(){ gl_FragColor=vec4(1.); }'); } // peut être coupé net par une déchirure
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: GLSL + vert, fragmentShader: '#define EN_FRAG\n' + GLSL + frag, ...reste });
  if (ombre) m.userData.ombre = new THREE.ShaderMaterial({ uniforms: m.uniforms, defines: { ...reste.defines, OMBRE: 1 }, vertexShader: GLSL + vert, fragmentShader: typeof ombre === 'string' ? GLSL + ombre : 'void main(){ gl_FragColor=vec4(1.); }', side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3 });
  if (simple) m.userData.simple = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: GLSL + vert, fragmentShader: '#define EN_FRAG\n' + GLSL + frag, ...reste, defines: { ...reste.defines, SIMPLE: 1 } }); // version courte, pour le reflet
  return m;
}
// Le champ de la caméra vu de dessus, un peu élargi : ce qui est dans le dos n'est pas envoyé à la carte graphique.
// p : les quatre plans du champ de vision, élargis de 10 degrés ; my : la surface qui reflète
export const CHAMP = { p: new Float32Array(12), tx: 0, ty: 0, my: 0, mv: 0, x: 0, y: 0, z: 0, zoom: 1 /* 1 pour 60 degrés, moins quand la caméra zoome */, a: 0, h: 9, demi: 1, plein: true, n: 0, ax: 0, az: 0, bx: 0, bz: 0 };
export function cadrerChamp(cam) {
  const C = CHAMP, e = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360), tx = t * cam.aspect, a0 = Math.atan2(-e[8], -e[10]), v = Math.abs(e[9]) + 1e-6; C.x = e[12]; C.y = e[13]; C.z = e[14]; C.zoom = t * 1.732;
  let demi = 0, plein = Math.abs(e[1]) / v < tx * 1.15 && Math.abs(e[5]) / v < t * 1.15; // le zénith ou nos pieds sont à l'image
  for (let i = 0; i < 4; i++) { const u = i & 1 ? tx : -tx, w = i & 2 ? t : -t; let d = Math.atan2(-e[8] + e[0] * u + e[4] * w, -e[10] + e[2] * u + e[6] * w) - a0; d = Math.abs(d); if (d > Math.PI) d = 2 * Math.PI - d; demi = Math.max(demi, d); }
  if (demi > 1.32) plein = true; C.demi = demi; let ec = Math.abs(a0 - C.a); if (ec > Math.PI) ec = 2 * Math.PI - ec;
  // tant que les quatre coins de l'image restent dans les plans retenus, rien à refaire
  const p = C.p; let dedans = t > C.ty * .7 && tx > C.tx * .7; for (let i = 0; i < 9 && dedans; i++) { const u = (i % 3 - 1) * tx, w = ((i / 3 | 0) - 1) * t, X = -e[8] + e[0] * u + e[4] * w, Y = -e[9] + e[1] * u + e[5] * w, Z = -e[10] + e[2] * u + e[6] * w; for (let k = 0; k < 12 && dedans; k += 3) if (p[k] * X + p[k + 1] * Y + p[k + 2] * Z < 0) dedans = false; }
  if (dedans && Math.abs(C.my - C.mv) < 1.5 && (plein ? C.plein : !C.plein && ec + demi <= C.h && C.h < demi + .45)) return false;
  C.mv = C.my; C.tx = tx; C.ty = t; const A = Math.min(1.45, Math.atan(tx) + .175), B = Math.min(1.45, Math.atan(t) + .175), sa = Math.sin(A), ca = Math.cos(A), sb = Math.sin(B), cb = Math.cos(B); for (let i = 0; i < 3; i++) { const f = -e[8 + i]; p[i] = f * sa + e[i] * ca; p[3 + i] = f * sa - e[i] * ca; p[6 + i] = f * sb + e[4 + i] * cb; p[9 + i] = f * sb - e[4 + i] * cb; }
  C.plein = plein; C.a = a0; C.h = Math.min(demi + .17, 1.5); C.ax = -Math.cos(a0 - C.h); C.az = Math.sin(a0 - C.h); C.bx = Math.cos(a0 + C.h); C.bz = -Math.sin(a0 + C.h); C.n++; return true;
}
// une boule (centre, rayon) est-elle à l'image ? en haut et en bas aussi : regarder le ciel ou ses pieds ne coûte plus tout ce qui est autour. dansReflet : la même question pour ce que l'eau (ou la rue mouillée) renvoie
export const dansVue = (x, y, z, r) => { const p = CHAMP.p; x -= CHAMP.x; y -= CHAMP.y; z -= CHAMP.z; for (let k = 0; k < 12; k += 3) if (p[k] * x + p[k + 1] * y + p[k + 2] * z < -r) return false; return true; };
export const dansReflet = (x, y, z, r) => dansVue(x, 2 * CHAMP.my - y, z, r);
export const dansChamp = (x, z, r) => { const C = CHAMP; if (C.plein) return true; x -= C.x; z -= C.z; return x * C.ax + z * C.az < r && x * C.bx + z * C.bz < r || x * x + z * z < r * r; };
// Une grande carte tenue à jour par petits carrés : seuls ceux qui ont changé partent vers la carte graphique, et sans jamais l'attendre.
const FORMATS = { ub4: [Uint8Array, 4, 'RGBA', 'UNSIGNED_BYTE'], hf4: [Uint16Array, 4, 'RGBA', 'HALF_FLOAT'], hf2: [Uint16Array, 2, 'RG', 'HALF_FLOAT'] };
const CROIT = (a, b) => a - b; // la distance devant, le numéro du carreau derrière, dans un seul nombre
export class Carreaux {
  constructor(tex, donnees, cote, C, format) { const [A, n, f, t] = FORMATS[format]; Object.assign(this, { tex, d: donnees, cote, C, n, f, t, N: Math.ceil(cote / C), b: new A(C * C * n) }); this.sale = new Uint8Array(this.N * this.N); this.reste = 0; this.b4 = new Uint32Array(this.b.buffer); this.d4 = new Uint32Array(donnees.buffer, donnees.byteOffset, donnees.byteLength >> 2); this.pas = n * A.BYTES_PER_ELEMENT >> 2; }
  marquer(x0, z0, x1, z1) { const { C, N } = this, m = N - 1; for (let k = Math.max(0, z0 / C | 0), K = Math.min(m, z1 / C | 0); k <= K; k++) for (let i = Math.max(0, x0 / C | 0), I = Math.min(m, x1 / C | 0); i <= I; i++) if (!this.sale[k * N + i]) { this.sale[k * N + i] = 1; this.reste++; } }
  debut(r) { const p = r.properties.get(this.tex).__webglTexture; if (!p) return false; const gl = r.getContext(); this.gl = gl; r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, p); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); return true; }
  poser(c) { const { C, N, b, b4, d4, pas, cote, gl } = this, x = c % N * C, z = (c / N | 0) * C, l = C * pas; for (let j = 0, o = 0, q = (z * cote + x) * pas; j < C; j++, q += cote * pas) for (let i = 0; i < l; i++) b4[o++] = d4[q + i]; gl.texSubImage2D(gl.TEXTURE_2D, 0, x, z, C, C, gl[this.f], gl[this.t], b); }
  envoyer(r, max, cx, cz) { if (!this.reste || !this.debut(r)) return; const { N, sale } = this; if (this.reste <= max) { for (let c = 0; c < sale.length; c++) if (sale[c]) { sale[c] = 0; this.poser(c); } this.reste = 0; return; }
    const l = []; for (let c = 0; c < sale.length; c++) if (sale[c]) l.push(Math.min(2047, hy2(c % N + .5 - cx / this.C, (c / N | 0) + .5 - cz / this.C) * 16 | 0) * 65536 + c); l.sort(CROIT); for (let i = 0; i < max && i < l.length; i++) { const c = l[i] & 65535; sale[c] = 0; this.reste--; this.poser(c); } }
}
// Où en est l'image en cours : ce qui peut attendre (relief à retrianguler, cartes à envoyer) passe son tour quand le combat a déjà pris le temps, trois fois de suite au plus.
export const trame = { t0: 0, debut() { this.t0 = performance.now(); }, ecoule() { const d = performance.now() - this.t0; return d < 200 ? d : 0; }, sauts: {}, plus(nom, ms = 8, max = 3) { if (this.ecoule() > ms && (this.sauts[nom] || 0) < max) { this.sauts[nom] = (this.sauts[nom] || 0) + 1; return true; } this.sauts[nom] = 0; return false; } };
// Calques : 0 partout, 1 vue seule, 2 reflet seul, 3 ombre proche, 4 ombre large.
export const VUE = 2, REFL = 4, OMB_A = 8, OMB_B = 16, OMBREURS = [];
export const ombreur = (m, calques = 1 | OMB_A | OMB_B) => { m.layers.mask = calques; OMBREURS.push({ m, v: m.material, o: m.material.userData.ombre, s: m.material.userData.simple }); return m; };
