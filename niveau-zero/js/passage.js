// Le passage : ce qu'on voit quand on traverse une déchirure. L'air est aspiré, le héros plonge dedans, la caméra le suit dans un couloir de nuit pendant que l'autre côté se construit,
// puis la nuit se fend, on découvre l'arrivée d'en haut, il en tombe et se reçoit. Un appui passe la scène. Tout est du décor : rien ici ne change la partie.
import * as THREE from '../lib/three.module.min.js';
import { matiere, serre, mel, VUE } from './commun.js';
import { J, corpsMage, ev } from './jeu.js';
import * as Ci from './cine.js';
import { jouer, lire, majGeste } from './gestes.js';
import { jet, gerbe, lueur, eclatRoche, ETINCELLE, ETOILE, FUMEE, PETALE } from './effets.js';
import { dechirer } from './dechirure.js';
import { rayon, hauteur, sol } from './terrain.js';
import { rayonBati } from './murs.js';
import { EL } from './sorts.js';
import { viderPhysique } from './physique.js';
export const Pa = { film: null };
const V3 = THREE.Vector3, S = Math.sin, K = Math.cos, va = (a, b) => a + (b - a) * Math.random(), pas = (a, b, v) => { const t = serre((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, UP = new V3(0, 1, 0);
const A = new V3, B = new V3, C = new V3, FOND = 13, PLONGE = .98, REVELE = 1.02, POSE = 1.52, FIN = 2.45;
// les trois voyages : couleur des fissures, couleur du bout du couloir
const TEINTES = { base: [[2.3, 1.35, .42], [1.05, 1.15, 1.9]], ile: [[.75, 1.35, 2.2], [2.3, 2.15, 1.75]], defi: [[2.5, .30, .22], [1.5, .22, .40]] };

// ---------- le couloir : un fond tendu derrière le héros, percé d'une fente quand on arrive ----------
let voile = null; const uP = { uA: { value: new V3 }, uB: { value: new V3 }, uT: { value: 0 }, uK: { value: new V3 } /* fente ouverte, force, bout du couloir */, uC: { value: new THREE.Vector2 } };
export function chargerPassage(scene) { const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  voile = new THREE.Mesh(g, matiere({ uniforms: uP, side: THREE.DoubleSide, vert: `varying vec2 vU; void main(){ vec2 t=vec2(1./projectionMatrix[0][0],1./projectionMatrix[1][1]); vU=position.xy*vec2(t.x/t.y,1.); gl_Position=projectionMatrix*vec4(position.xy*t*${FOND}.*1.04,-${FOND}.,1.); }`,
    frag: /* glsl */`uniform vec3 uA,uB,uK; uniform float uT; uniform vec2 uC; varying vec2 vU;
      float ha(float x){ return fract(sin(x*127.1)*43758.5453); }
      float li(float x){ float i=floor(x), f=x-i; return mix(ha(i),ha(i+1.),f)*2.-1.; }
      void main(){
        // la fente par où l'on sort : mêmes bords brisés que les déchirures de l'île
        float ou=uK.x, bo=1e3; if(ou>.001){ float e=ou*ou*3.4+ou*.30, t=vU.y/(.25+ou*1.9), le=max(0.,1.-t*t), s=vU.x>0.?1.:-1.; float x=(vU.x-uC.x*(1.-ou))-li(vU.y*3.+4.)*.06*ou; float w=e*pow(le,.8)*(1.+.30*li(vU.y*5.+s*7.)+.14*li(vU.y*17.+s*3.)); bo=abs(x)-w; if(bo<0.&&le>0.) discard; }
        vec2 p=vU-uC; float r=length(p)+1e-4, a=atan(p.y,p.x)+.45*log(r)+uT*.22, L=clamp(log2(.045/r)+4.,0.,7.); float z=.42/r+uT*2.6, u=a/6.28318;
        float n1=textureLod(uBruit,vec2(u*2.,z*.11),L*.8).r, n2=textureLod(uBruit,vec2(u*4.+.3,z*.23),L).g, n3=textureLod(uBruit,vec2(u*9.,z*.52),L).r;
        float roc=n1*.55+n2*.30+n3*.15, ds=textureLod(uBruit,vec2(u*4.+.312,z*.23+.012),L).g-n2;
        float loin=smoothstep(.03,.55,r), pres=smoothstep(.10,1.25,r);
        vec3 c=mix(vec3(.010,.012,.026),vec3(.075,.085,.125),smoothstep(.35,.75,roc))*(.55+9.*max(0.,-ds))*mix(1.,.32,pres); // la roche de nuit, éclairée par le bout
        c+=uB*.16*max(0.,-ds)*3.*exp(-r*1.6);
        float ve=smoothstep(.034,.0,abs(n1-.5-.05*(n3-.5)))+.55*smoothstep(.020,.0,abs(n2-.52)), pu=.35+.65*pow(.5+.5*sin(z*1.7-uT*9.+n1*8.),3.); c+=uA*ve*pu*loin*.95; c+=uA*.10*smoothstep(.16,.0,abs(n1-.5))*pu*loin; // les fissures, où la lumière court
        for(int i=0;i<3;i++){ float f=float(i), k=34.+f*31., q=u*k; float id=floor(mod(q,k)), h=ha(id+f*57.3), w=abs(fract(q)-.5)*2.; float l=fract(.20/r*(.6+h)+uT*(1.1+h*1.3)+h*9.); c+=mix(uB,vec3(1.6),h)*step(.62,h)*pow(max(0.,1.-w),5.)*pow(l,9.)*smoothstep(.05,.5,r)*(1.3-f*.3); } // ce qui file
        float fe=exp(-abs(p.x+.05*li(p.y*9.))*26.)*exp(-p.y*p.y*14.); c+=(uB*(exp(-r*7.)*.9+exp(-r*2.4)*.13)+vec3(1.)*fe*1.1+uB*fe*.8)*uK.z; // le bout
        c*=uK.y; c+=(uA*1.6+vec3(.7))*exp(-max(bo,0.)*34.)+uA*.55*exp(-max(bo,0.)*8.)*step(.001,ou); gl_FragColor=vec4(c,1.); }` }));
  voile.frustumCulled = false; voile.visible = false; voile.layers.mask = VUE; voile.matrixAutoUpdate = false; voile.renderOrder = 2; voile.name = 'passage'; scene.add(voile); }
export const pret = () => !!voile && !Ci.C.on && !Pa.film;

// ---------- le départ ----------
// o : porte (la déchirure qu'on prend, s'il y en a une), teinte. Rend la main quand on est dans le couloir : c'est là qu'on change de monde
export function partir(o) { return new Promise(suite => { const c = corpsMage, E = o.E || EL.lumiere; let g = o.porte, n, cree = false; if (!g || !g.vivante) { const a = J.cam.l, d = 2.7; cree = true; n = a + Math.PI; const y = J.p.y; g = dechirer({ p: [J.p.x + S(a) * d, y, J.p.z + K(a) * d], cap: n, h: 5, E, sol: J.sol ? undefined : false }); g.cap = n; }
  else { const cp = g.cap ?? Math.atan2(J.p.x - g.p.x, J.p.z - g.p.z), s = (J.p.x - g.p.x) * S(cp) + (J.p.z - g.p.z) * K(cp); n = s < -.2 ? cp + Math.PI : cp; } // on reste du côté d'où l'on vient
  const O = new V3(g.p.x + S(n) * 2.5, J.p.y, g.p.z + K(n) * 2.5); if (Math.abs(O.y - g.p.y) > 2.5) O.y = g.p.y; if (J.sol) { const h = hauteur(O.x, O.z); if (Math.abs(h - O.y) < 1.6) O.y = h + .02; }
  const [a, b] = TEINTES[o.teinte] || TEINTES.base; uP.uA.value.set(...a); uP.uB.value.set(...b); uP.uK.value.set(0, 1, 0);
  Pa.film = { ph: 0, t: cree ? -.30 : 0, tt: 0, vite: false, g, n, cote: Math.random() < .5 ? -1 : 1, O, D: null, E, suite, h: g.h || 5, de: J.p.clone(), av: { al: c.al, air: c.air, vole: c.vole, file: c.file, monte: c.monte, sprint: c.sprint, pitch: c.pitch, lueur: c.lueur, elan: c.elan, poing: c.poing }, corde: 0 };
  J.v.set(0, 0, 0); J.vol = false; J.tempoT = 0; J.fin = null; c.sprint = 0; jouer(c, { ...lire('.24 ba = r d|.20 lo = p y|.16 ar = P F|9 ar = P F'), libre: true });
  ev.son?.('faille', 1.3, J.p.x, J.p.z); ev.son?.('cape', 1, J.p.x, J.p.z); Ci.filmer([{ d: 1e3, mage: true, fondu: false, ras: -1e4, vue: (_, __, dt) => vue(dt) }], { genre: 'passage', fin: finir }); }); }
// l'autre côté est prêt ; p, cap : l'arrivée. Se termine quand le héros est debout
export function arriver(p, cap) { const F = Pa.film; if (!F) return Promise.resolve(); return new Promise(suite => { F.suite = suite; F.D = p.clone(); F.capD = cap; F.sortie = true; F.g = null; }); }
export function passer() { if (Pa.film) Pa.film.vite = true; }
const dire = F => { const s = F.suite; F.suite = null; s?.(); };

function aspirer(F, dt, k) { const G = F.g.p, h = F.h, cy = G.y + h * .45; for (let i = dt * 150 * k + Math.random(); i > 1; i--) { const a = va(0, 6.28), r = va(2.5, 7), x = G.x + S(F.n) * va(.6, 5) + S(a) * r * .6, z = G.z + K(F.n) * va(.6, 5) + K(a) * r * .6, y = G.y + Math.abs(va(-.2, 1)) * h * .9, v = va(1.3, 2.3) * (1 + k), t = Math.random(); jet(t < .55 ? ETINCELLE : t < .75 ? ETOILE : t < .9 ? PETALE : FUMEE, x, y, z, (G.x - x) * v, (cy - y) * v, (G.z - z) * v, .9 / v, t < .75 ? va(.015, .05) : t < .9 ? va(.05, .10) : va(.25, .5), t < .75 ? (t < .3 ? F.E.b : F.E.a) : t < .9 ? [.16, .24, .09] : [.22, .21, .20], 0, 0); } }
const dansCouloir = F => { F.ph = 1; F.t = 0; const c = corpsMage; voile.visible = true; c.ge = null; c.capeNeuve = 1; if (!F.haut) { F.haut = new V3(F.O.x, Math.max(F.O.y, 0) + 240, F.O.z); F.cap = F.n + Math.PI; } J.p.copy(F.haut); viderPhysique(); ev.son?.('envol', 1.2, J.p.x, J.p.z); ev.son?.('rayon', .5, J.p.x, J.p.z); };

export function maj(dt) { const F = Pa.film; if (!F) return; const c = corpsMage, t0 = F.t; F.t += dt; F.tt += dt; const t = F.t, a = v => t0 < v && t >= v; c.t += dt; if (c.ge) majGeste(c, dt); J.v.set(0, 0, 0); J.choc = Math.max(0, (J.choc || 0) - dt * 1.6); uP.uT.value += dt * mel(1, 1.5, serre(F.tt / 2, 0, 1)); const R = c.rafale ||= new V3;
  if (F.ph === 0) { // devant la déchirure : l'air y court, il prend appui, il saute
    if (F.vite) { dansCouloir(F); } else { const u = serre(t / .40, 0, 1), s = pas(.40, 1.0, t) * serre((t - .40) / .6, 0, 1), k = serre((t + .3) / .7, 0, 1); aspirer(F, dt, .5 + k); F.g.fx && F.g.fx.s.set(F.h * (.92 + .35 * k), F.h * (1 + .10 * k), F.h * .92);
      const w = serre(F.tt / .16, 0, 1); A.copy(F.O).addScaledVector(B.set(S(F.n), 0, K(F.n)), -.25 * u - s * 5.2); A.y += s * F.h * .20 + S(s * 3.14) * .25; J.p.lerpVectors(F.de, A, w * w * (3 - 2 * w)); J.cap = c.cap = F.n + Math.PI; const e = pas(.40, .62, t); c.air = e; c.vole = e; c.file = pas(.46, .72, t); c.al = .25 * (1 - e); c.monte = .4 * e; R.set(-S(F.n) * (8 + 26 * k), 3, -K(F.n) * (8 + 26 * k)); lueur(F.g.p.x + S(F.n) * .8, F.g.p.y + F.h * .45, F.g.p.z + K(F.n) * .8, 6, F.E.a, .20 + .35 * k, dt * 1.2 + .001).fixe = 1; if (a(.02)) J.choc = Math.max(J.choc, .25); if (a(.42)) { ev.son?.('elan', 1.2, J.p.x, J.p.z); ev.son?.('siffle-l', 1, J.p.x, J.p.z); gerbe(FUMEE, 7, F.O.x, F.O.y + .1, F.O.z, .4, 2.5, .7, .30, [.34, .32, .29]); } if (t >= PLONGE) dansCouloir(F); } }
  if (F.ph === 1) { // le couloir
    const T = F.t; const f = F.cap, sx = S(T * 2.1) * .55, sy = K(T * 1.7) * .30; J.p.set(F.haut.x + K(f) * sx, F.haut.y + sy, F.haut.z - S(f) * sx); J.cap = c.cap = f; c.air = c.vole = c.file = 1; c.al = 0; c.monte = .15 + .2 * S(T * 1.7); c.vire = K(T * 2.1) * .32; R.set(-S(f) * 30, 4, -K(f) * 30); uP.uC.value.set(S(T * .9) * .16, K(T * 1.2) * .10); uP.uK.value.set(0, mel(.6, 1, serre(T / .12, 0, 1)), F.sortie ? 1 : mel(.25, .8, serre(T / 1.2, 0, 1)));
    for (let i = dt * 90 + Math.random(); i > 1; i--) { const g = va(0, 6.28), r = va(.9, 3.4), d = va(5, 11), h = va(20, 34); jet(Math.random() < .75 ? ETINCELLE : ETOILE, J.p.x + S(f) * d + K(f) * S(g) * r, J.p.y + .6 + K(g) * r, J.p.z + K(f) * d - S(f) * S(g) * r, -S(f) * h, 0, -K(f) * h, .55, va(.010, .032), Math.random() < .5 ? F.E.a : F.E.b, 0, 0); }
    lueur(J.p.x + S(f) * 1.8, J.p.y + 1.4, J.p.z + K(f) * 1.8, 6, uP.uB.value.toArray(), .85, dt * 1.2 + .001).fixe = 1;
    if (F.suite && !F.D && T > (F.vite ? .05 : .42)) dire(F); // assez loin : on peut changer de monde
    if (F.sortie && F.tt > (F.vite ? 0 : PLONGE + 1.25)) tomber(F); }
  if (F.ph === 2) { const D = F.D, f = F.capD, T = F.t; J.cap = c.cap = f; if (F.vite || T >= FIN) { Ci.arreter(); return; }
    const ou = F.bas ? .62 : REVELE * .92; uP.uK.value.x = pas(0, ou, T) * 1.05; if (T > ou * 1.03) voile.visible = false; const v = serre(T / POSE, 0, 1), q = v * v * (.35 + .65 * v);
    if (T < POSE) { const s = F.bas ? pas(.25, 1, v) : 1 - (1 - v) ** 1.5; J.p.lerpVectors(F.H, D, s); J.p.y = mel(F.H.y, D.y, F.bas ? pas(.5, 1, v) : q); const e = pas(.45, .85, v); c.air = 1; c.vole = 1 - e; c.file = F.bas ? .3 * (1 - e) : 1 - e; c.monte = -.7 * v; c.al = 0; c.vire = mel(c.vire || 0, 0, .1); R.set(-S(f) * 12, 8 + 22 * v, -K(f) * 12); lueur(J.p.x, J.p.y + 1.2, J.p.z, 4, F.E.a, .35 * (1 - v), dt * 1.2 + .001).fixe = 1; if (Math.random() < dt * 60) jet(ETOILE, J.p.x + va(-.4, .4), J.p.y + va(.2, 1.6), J.p.z + va(-.4, .4), 0, 1, 0, .8, va(.03, .07), F.E.b); }
    else { J.p.copy(D); c.air = c.vole = c.file = c.monte = 0; R.set(0, 6 * (1 - pas(POSE, POSE + .4, T)), 0); }
    if (a(REVELE) && !F.bas || F.bas && a(.02)) ouvrirDerriere(F); if (a(POSE - .14)) jouer(c, { ...lire('.13 db = P k|.20 db lo P k|.40 re = p y|.30 re re d d'), libre: true });
    if (a(POSE)) { J.choc = Math.max(J.choc, F.bas ? .2 : .45); ev.son?.('atterrit-l', 1.2, D.x, D.z); ev.son?.('cape', .8, D.x, D.z); for (let i = 0; i < 26; i++) { const g = i / 26 * 6.28 + va(-.1, .1), w = va(2, 5.5); jet(i % 3 ? FUMEE : ETINCELLE, D.x + S(g) * .4, D.y + .08, D.z + K(g) * .4, S(g) * w, va(.2, 1.1), K(g) * w, va(.4, .9), i % 3 ? va(.16, .34) : va(.015, .04), i % 3 ? [.30, .28, .27] : F.E.b); } if (!F.bas) eclatRoche(D.x, D.y + .1, D.z, 6, 2.6, .07); } if (a(POSE + .30)) F.derr?.coudre(); } }
// on sort de la nuit : d'en haut si le ciel est libre, sinon de plain-pied
function tomber(F) { const D = F.D, f = F.capD; F.ph = 2; F.t = 0; { const y = sol(D.x, D.y + 1, D.z, 4); if (Math.abs(y - D.y) < .6) D.y = y + .02; } /* les pieds sur le vrai sol, pas au-dessus */ let h = 12; for (const [dx, dz] of [[0, 0], [-S(f) * 4, -K(f) * 4], [-S(f) * 7, -K(f) * 7]]) h = Math.min(h, rayon(D.x + dx, D.y + 1.8, D.z + dz, 0, 1, 0, 15) - 2, (rayonBati(D.x + dx, D.y + 1.8, D.z + dz, 0, 1, 0, 15)) - 2); { const l = Math.hypot(7, 12), r = rayon(D.x, D.y + 1.5, D.z, -S(f) * 7 / l, 12 / l, -K(f) * 7 / l, l + 2); if (r < l) h = 0; }
  F.bas = !(h > 9); { const b = F.bas; voile.material.depthFunc = b ? THREE.AlwaysDepth : THREE.LessEqualDepth; voile.renderOrder = b ? 90 : 2; } F.H = F.bas ? new V3(D.x - S(f) * 3.2, D.y + .7, D.z - K(f) * 3.2) : new V3(D.x - S(f) * 6, D.y + h, D.z - K(f) * 6); J.p.copy(F.H); corpsMage.capeNeuve = 1; ev.son?.('faille', 1.2, D.x, D.z); ev.son?.('siffle-l', .9, D.x, D.z); }
function ouvrirDerriere(F) { const f = F.capD, H = F.H; F.derr = dechirer({ p: F.bas ? [H.x, F.D.y, H.z] : [H.x - S(f) * .5, H.y - 2.0, H.z - K(f) * .5], cap: f, h: F.bas ? 4.6 : 6, E: F.E, sol: F.bas ? undefined : false }); if (F.derr.fx) F.derr.t = .3; }

// ---------- la caméra ----------
function vue(dt) { const F = Pa.film; if (!F) return; const t = F.t, c = corpsMage;
  if (F.ph === 0) { const n = F.n, s = F.cote, k = pas(.50, PLONGE + .16, t), kk = k * k, G = F.g.p, w = serre(F.tt / .35, 0, 1); C.set(G.x, G.y + F.h * .47, G.z); A.set(F.O.x + S(n) * mel(3.0, 2.5, w) + K(n) * s * 1.55, F.O.y + 1.25, F.O.z + K(n) * mel(3.0, 2.5, w) - S(n) * s * 1.55); degager(B.set(F.O.x, F.O.y + 1.4, F.O.z), A); B.set(C.x + S(n) * .12, C.y, C.z + K(n) * .12); A.lerp(B, kk); B.set(J.p.x, J.p.y + 1.2, J.p.z).lerp(C, .45 + .55 * pas(.2, .7, t)); B.addScaledVector(A_.set(S(n), 0, K(n)), -4 * k); Ci.poser(A, B, mel(50, 96, kk), .6 * (1 - k), s * .30 * kk); }
  else if (F.ph === 1) { const f = F.cap, e = 1 - pas(0, .5, t); suivreDos(f, 0, 3.5 - 1.6 * e, mel(72, 100, e), .22 * S(t * 1.3)); }
  else if (F.bas || t >= REVELE + .10) { const D = F.D, f = F.capD, u = serre((t - REVELE) / (FIN - REVELE), 0, 1), s = F.cote; A.set(D.x + S(f) * mel(4.6, 3.9, u) + K(f) * s * 1.5, D.y + mel(1.45, 1.75, u), D.z + K(f) * mel(4.6, 3.9, u) - S(f) * s * 1.5); degager(B.set(D.x, D.y + 1.2, D.z), A); B.set(mel(D.x, J.p.x, .55), Math.max(D.y + .95, mel(D.y + 1.1, J.p.y + 1.1, .72)), mel(D.z, J.p.z, .55)); Ci.poser(A, B, F.bas ? 50 : 58, .5, s * .03); }
  else suivreDos(F.capD, pas(0, .8, t) * .62, 3.6, mel(72, 64, pas(0, .8, t)), .22 * S(F.tt * 1.3) * (1 - pas(0, .5, t))); }
const A_ = new V3;
function suivreDos(f, tang, d, fov, roul) { const h = K(tang), y = S(tang); A.set(J.p.x - S(f) * h * d, J.p.y + 1.15 + y * d + .25, J.p.z - K(f) * h * d); B.set(J.p.x + S(f) * h * 6, J.p.y + .95 - y * 6, J.p.z + K(f) * h * 6); Ci.poser(A, B, fov, .8, roul); }
function degager(l, p) { const d = A_.copy(p).sub(l).length(); A_.divideScalar(d); const r = Math.min(rayon(l.x, l.y, l.z, A_.x, A_.y, A_.z, d + .4), rayonBati(l.x, l.y, l.z, A_.x, A_.y, A_.z, d + .4)); if (r < d + .2) p.copy(l).addScaledVector(A_, Math.max(.7, r - .25)); }
function finir() { const F = Pa.film; if (!F) return; Pa.film = null; voile.visible = false; voile.material.depthFunc = THREE.LessEqualDepth; voile.renderOrder = 2; const c = corpsMage; Object.assign(c, F.av); c.rafale = null; c.air = c.vole = c.file = c.monte = c.sprint = c.al = 0; c.capeNeuve = 1; if (F.D) { J.p.copy(F.D); J.cap = c.cap = F.capD; if (F.derr?.vivante) F.derr.coudre(); } J.v.set(0, 0, 0); J.cam.p.copy(J.p); J.cam.r = undefined; dire(F); }
