// Le passage : le héros plante ses doigts dans l'air, l'écarte à deux mains, entre, et ses mains ressortent pour refermer derrière lui. Un peu de nuit pendant que l'autre côté se construit,
// puis, là-bas, rien que l'air vide : des doigts en sortent, écartent la fente ; il passe, se retourne et la referme. Un appui passe la scène. Tout est du décor : rien ici ne change la partie.
import * as THREE from '../lib/three.module.min.js';
import { matiere, serre, mel, U, VUE } from './commun.js';
import { J, corpsMage, ev } from './jeu.js';
import * as Ci from './cine.js';
import { majGeste } from './gestes.js';
import { jet, gerbe, lueur, ETINCELLE, ETOILE, FUMEE } from './effets.js';
import { dechirer } from './dechirure.js';
import { rayon, sol } from './terrain.js';
import { niveau } from './eau.js';
import { rayonBati } from './murs.js';
import { EL } from './sorts.js';
import { viderPhysique } from './physique.js';
export const Pa = { film: null };
const V3 = THREE.Vector3, S = Math.sin, K = Math.cos, va = (a, b) => a + (b - a) * Math.random(), pas = (a, b, v) => { const t = serre((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const A = new V3, B = new V3, FOND = 13, H = 2.9, PRISE = .47, OUV = .72, PRES = .32; // hauteur d'une fente ouverte à la main, et où les mains la tiennent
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

// ---------- la fente et les mains ----------
// g : le point au sol sous la fente, n : le côté d'où on la regarde. Les mains suivent les bords (mêmes nombres que « bord », dechirure.js)
const demi = ou => (ou * .255 + .006) * H * .92, bordX = (s, ou) => (PRISE - .5) * .16 * H * .92 + s * demi(ou);
function fente(F, p, n, solide) { const k = F.k; F.ou = 0; F.p = p.clone(); F.n = n; return dechirer({ p: [p.x, p.y - .04, p.z], cap: n, h: H * k, E: F.E, mains: () => F.ou, sol: solide ? undefined : false, son: (a, b, x, z) => ev.son?.(a, b * 2, x, z) }); }
// les deux poignets : ec, le bord suivi ; z, de combien ils dépassent vers la caméra ; w, à quel point ils y sont ; retourne : le héros regarde-t-il la caméra ?
function mains(F, w, z, plus = 0) { const c = corpsMage, m = c.mains ||= {}, k = F.k, fx = K(F.n), fz = -S(F.n), face = Math.cos(c.cap - F.n) > 0; for (const q of ['D', 'G']) { const s = (q === 'D' ? 1 : -1) * (face ? -1 : 1), x = (bordX(s, F.ou) + s * plus) * k; (m[q] ||= {}).w = w; m[q].f = P => P.set(F.p.x + fx * x + S(F.n) * z, F.p.y + PRISE * H * k - .04 + (q === 'D' ? .00 : -.06) * k, F.p.z + fz * x + K(F.n) * z); } }
// le corps coupé au plan de la fente : on garde ce qui est du côté n
const couper = (F, tete = 0) => { U.uFranc.value.set(S(F.n), 0, K(F.n), 4 * F.k); U.uFrancP.value.set(F.p.x, F.p.y + (PRISE * H - .11) * F.k, F.p.z, tete * F.k); }, entier = () => { U.uFranc.value.w = 0; };
function etincelles(F, dt, k) { const y = F.p.y, h = H * F.k; for (let i = dt * k + Math.random(); i > 1; i--) { const s = Math.random() < .5 ? -1 : 1, u = va(.12, .9), x = s * demi(F.ou) * S(u * 3.14) * F.k, v = va(.6, 3); jet(Math.random() < .7 ? ETINCELLE : ETOILE, F.p.x + K(F.n) * x, y + u * h, F.p.z - S(F.n) * x, K(F.n) * s * v + S(F.n) * va(.2, 1.6), va(-1, 2.2), -S(F.n) * s * v + K(F.n) * va(.2, 1.6), va(.3, .8), va(.012, .035), Math.random() < .5 ? F.E.b : F.E.a); } }
// l'air résiste, puis cède d'un coup ; tremble pendant l'effort
const cede = u => u < .55 ? .20 * Math.pow(u / .55, .7) + .010 * S(u * 90) * u : mel(.20, OUV, 1 - Math.pow(1 - (u - .55) / .45, 2.6));
const claque = F => { gerbe(ETOILE, 12, F.p.x, F.p.y + H * F.k * .5, F.p.z, .25, 2.2, .8, .06, F.E.b); lueur(F.p.x, F.p.y + H * F.k * .5, F.p.z, 6, F.E.a, 1.1, .22); ev.son?.('pare', .6, F.p.x, F.p.z); J.choc = Math.max(J.choc, .16); };
const passer_ = (F, a) => F.t0 < a && F.t >= a;

// ---------- le départ ----------
// o : porte (la déchirure qu'on prend, si elle est déjà ouverte), teinte. Rend la main quand la scène est dans la nuit : c'est là qu'on change de monde
export function partir(o) { return new Promise(suite => { const c = corpsMage, E = o.E || EL.lumiere, g = o.porte?.vivante ? o.porte : null, k = J.ech || 1; let n = J.cam.l + Math.PI;
  if (g) { const cp = g.cap ?? Math.atan2(J.p.x - g.p.x, J.p.z - g.p.z), s = (J.p.x - g.p.x) * S(cp) + (J.p.z - g.p.z) * K(cp); n = s < -.2 ? cp + Math.PI : cp; } // on reste du côté d'où l'on vient
  const [a, b] = TEINTES[o.teinte] || TEINTES.base; uP.uA.value.set(...a); uP.uB.value.set(...b); uP.uK.value.set(0, 1, 0); uP.uC.value.set(0, 0);
  const F = Pa.film = { ph: 0, t: 0, t0: 0, tt: 0, vite: false, g, k, n, ou: 0, cote: Math.random() < .5 ? -1 : 1, D: null, E, suite, de: J.p.clone(), cap0: J.cap, vol: !J.sol, p: new V3, av: { al: c.al, air: c.air, vole: c.vole, file: c.file, monte: c.monte, sprint: c.sprint, pitch: c.pitch, lueur: c.lueur, elan: c.elan, poing: c.poing, mains: c.mains, incl: c.incl, arme: c.arme } };
  if (g) F.p.set(g.p.x, J.p.y, g.p.z); else F.p.set(J.p.x - S(n) * .50 * k, J.p.y, J.p.z - K(n) * .50 * k); F.O = J.p.clone(); if (g) { const d = serre((J.p.x - g.p.x) * S(n) + (J.p.z - g.p.z) * K(n), .5, 1.9); F.O.set(g.p.x + S(n) * d, J.p.y, g.p.z + K(n) * d); } // sans reculer
  J.v.set(0, 0, 0); J.vol = false; J.tempoT = 0; J.fin = null; c.sprint = 0; c.ge = null; c.arme = null; c.mains = {}; ev.son?.('cape', .8, J.p.x, J.p.z); Ci.filmer([{ d: 1e3, mage: true, fondu: false, ras: .3, vue: (_, __, dt) => vue(dt) }], { genre: 'passage', fin: finir }); }); }
// l'autre côté est prêt ; p, cap : l'arrivée. Se termine quand le héros est debout et la fente refermée
export function arriver(p, cap) { const F = Pa.film; if (!F) return Promise.resolve(); return new Promise(suite => { F.suite = suite; F.D = p; /* le même : posé au sol ici, il l'est aussi pour l'appelant */ F.capD = cap; F.sortie = true; F.g = null; }); }
export function passer() { if (Pa.film) Pa.film.vite = true; }
const dire = F => { const s = F.suite; F.suite = null; s?.(); };
const dansNuit = F => { F.ph = 1; F.t = F.t0 = 0; const c = corpsMage; if (F.main) F.main.finir(); F.main = null; entier(); voile.material.depthFunc = THREE.AlwaysDepth; voile.renderOrder = 90; voile.visible = true; J.cache = true; c.mains = {}; c.capeNeuve = 1; viderPhysique(); ev.son?.('envol', .7, J.p.x, J.p.z); };
const tourner = (a, b, u) => { let d = (b - a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return a + d * u; };
// avancer d'un bout à l'autre, en marchant
function aller(a, b, u, dt) { const c = corpsMage, x = J.p.x, z = J.p.z; J.p.lerpVectors(a, b, u); const d = Math.hypot(J.p.x - x, J.p.z - z); c.pas = (c.pas || 0) + d * 2.6 / Pa.film.k; c.al = mel(c.al || 0, dt > 0 ? Math.min(.45, d / dt * .16) : 0, .3); }

export function maj(dt) { const F = Pa.film; if (!F) return; const c = corpsMage; F.t0 = F.t; F.t += dt; F.tt += dt; const t = F.t, a = v => passer_(F, v); c.t += dt; if (c.ge) majGeste(c, dt); J.v.set(0, 0, 0); J.choc = Math.max(0, (J.choc || 0) - dt * 1.6); uP.uT.value += dt * 1.2; const R = c.rafale ||= new V3;
  if (F.ph !== 1) { c.air = c.vole = F.ph === 0 && F.vol ? 1 : 0; c.file = c.monte = 0; c.vire = 0; }
  if (F.ph === 0) { const f = F.n + Math.PI; if (F.vite) return dansNuit(F);
    if (F.g) { const u = pas(0, .95, t); A.set(F.p.x - S(F.n) * 1.1, F.O.y, F.p.z - K(F.n) * 1.1); if (t < .35) aller(F.de, F.O, pas(0, .35, t), dt); else aller(F.O, A, pas(.35, 1.05, t), dt); J.cap = c.cap = tourner(F.cap0, f, u); couper(F); c.poing = { D: .5, G: .5 }; if (t > 1.15) dansNuit(F); return; } // déjà ouverte : il la traverse
    // il lève les mains, plante ses doigts, tire
    const lever = pas(0, .30, t), tire = serre((t - .42) / .78, 0, 1), entre = pas(1.28, 1.90, t), ferme = pas(2.32, 2.78, t); if (a(.40)) { F.main = fente(F, F.p, F.n, !F.vol); ev.son?.('siffle-l', .8, J.p.x, J.p.z); }
    F.ou = t < .42 ? 0 : t < 1.95 ? cede(tire) : OUV * (1 - ferme) * (1 - .06 * pas(1.95, 2.3, t));
    if (t < 1.95) { B.set(F.p.x - S(F.n) * .62 * F.k, F.O.y, F.p.z - K(F.n) * .62 * F.k); aller(F.de, B, entre, dt); J.cap = c.cap = tourner(F.cap0, f, pas(0, .28, t)); mains(F, lever * (1 - pas(1.50, 1.78, t)), mel(.20, .05, pas(.28, .44, t)) * F.k, .015 + .05 * (1 - pas(.30, .45, t))); c.incl = [mel(0, .16, pas(.30, .50, t)) * (1 - pas(1.0, 1.25, t)) + .20 * S(entre * 3.14), .03 * S(t * 46) * (t > .45 && t < .95 ? 1 : 0)]; c.poing = { D: mel(.9, .55, tire), G: mel(.9, .55, tire) }; }
    else { if (!F.dos) { F.dos = true; c.capeNeuve = 1; } J.p.set(F.p.x - S(F.n) * PRES * F.k, F.O.y, F.p.z - K(F.n) * PRES * F.k); c.al = 0; J.cap = c.cap = F.n; mains(F, 1, mel(mel(-.30, .10, pas(1.98, 2.20, t)), -.25, pas(2.70, 2.86, t)) * F.k, .01); c.incl = [-.05, 0]; c.poing = { D: 1.0, G: 1.0 }; } // passé, il se retourne : ses mains reviennent refermer
    if (F.main) { couper(F, t > 1.93 ? .8 : 0); etincelles(F, dt, t < 1.2 ? 170 : ferme > 0 && ferme < 1 ? 120 : 20); } R.set(S(F.n) * -14 * F.ou, 2, K(F.n) * -14 * F.ou); if (a(.46)) J.choc = Math.max(J.choc, .15); if (a(.86)) { J.choc = Math.max(J.choc, .4); ev.son?.('faille', 1.2, J.p.x, J.p.z); gerbe(FUMEE, 6, F.p.x, F.p.y + .1, F.p.z, .4, 2, .8, .25, [.12, .10, .15]); } if (a(1.34)) ev.son?.('cape', 1, J.p.x, J.p.z); if (a(2.34)) ev.son?.('siffle-l', .7, F.p.x, F.p.z); if (a(2.78)) { claque(F); J.cache = true; } if (a(2.86)) { F.main?.finir(); F.main = null; J.cache = true; entier(); } if (t > 3.10) dansNuit(F); }
  else if (F.ph === 1) { const T = F.t; uP.uC.value.set(S(T * .9) * .16, K(T * 1.2) * .10); uP.uK.value.set(0, serre(T / .12, 0, 1), F.sortie ? 1 : mel(.25, .8, serre(T / 1.2, 0, 1)));
    if (F.suite && !F.D && T > (F.vite ? .05 : .12)) dire(F); // dans la nuit : on peut changer de monde
    if (F.sortie && T > (F.vite ? 0 : .55)) { const D = F.D, f = F.capD, y = sol(D.x, D.y + 1, D.z, 60), L = niveau(D.x, D.z); if (D.y - y < 55 && L < y + .4) D.y = y + .08; /* les pieds sur le vrai sol ; au-dessus de l'eau, on reste où l'on était */ F.ph = 2; F.t = F.t0 = 0; voile.visible = false; F.k = J.ech || 1; F.n = f; F.p.set(D.x - S(f) * .60 * F.k, D.y, D.z - K(f) * .60 * F.k); F.ou = 0; J.p.set(D.x - S(f) * (.6 + PRES) * F.k, D.y, D.z - K(f) * (.6 + PRES) * F.k); J.cap = c.cap = f; c.capeNeuve = 1; couper(F, .8); } }
  else { const D = F.D, f = F.capD, k = F.k; if (F.vite || t >= 3.75) { Ci.arreter(); return; }
    // l'air vide ; des doigts en sortent, écartent la fente ; il passe, se retourne, la referme
    const tire = serre((t - .52) / .86, 0, 1), sort = pas(1.50, 2.12, t), tour = pas(2.10, 2.42, t), ferme = pas(2.62, 3.04, t), fini = pas(3.16, 3.60, t); if (a(.40)) { F.main = fente(F, F.p, f, true); J.cache = false; } F.ou = t < .42 ? 0 : t < .52 ? .02 : ferme > 0 ? OUV * (1 - ferme) : Math.max(.02, cede(tire));
    if (t < 1.50) { J.p.set(F.p.x - S(f) * PRES * k, D.y, F.p.z - K(f) * PRES * k); c.al = 0; mains(F, 1, mel(-.34, .11, pas(.40, .74, t)) * k, .01); c.poing = { D: mel(.35, 1, pas(.6, .8, t)), G: mel(.35, 1, pas(.6, .8, t)) }; c.incl = [-.05, .02 * S(t * 46) * (t > .55 && t < 1.05 ? 1 : 0)]; J.cap = c.cap = f; }
    else { A.set(F.p.x - S(f) * PRES * k, D.y, F.p.z - K(f) * PRES * k); aller(A, D, sort, dt); J.cap = c.cap = tourner(f, f + Math.PI, tour * (1 - fini)); const w = t < 2.2 ? 1 - pas(1.72, 2.0, t) : pas(2.34, 2.60, t) * (1 - pas(3.04, 3.24, t)); mains(F, w, (t < 2.2 ? .11 : .08) * k, .015); c.incl = [.18 * S(sort * 3.14) + .10 * S(ferme * 3.14), 0]; c.poing = { D: w > .4 ? 1 : .5, G: w > .4 ? 1 : .5 }; }
    if (sort < 1) couper(F, .8 * (1 - pas(1.50, 1.75, t))); else entier(); if (F.main) etincelles(F, dt, t < 1.4 ? 170 : ferme > 0 && ferme < 1 ? 120 : 20); R.set(S(f) * 10 * F.ou, 2, K(f) * 10 * F.ou);
    if (a(.54)) J.choc = Math.max(J.choc, .12); if (a(1.0)) { J.choc = Math.max(J.choc, .4); ev.son?.('faille', 1.2, D.x, D.z); } if (a(1.55)) ev.son?.('cape', 1, D.x, D.z); if (a(2.0)) ev.son?.('atterrit', .5, D.x, D.z); if (a(2.64)) ev.son?.('siffle-l', .7, D.x, D.z); if (a(3.04)) { claque(F); F.main?.finir(); F.main = null; } } }

// ---------- la caméra ----------
function vue() { const F = Pa.film; if (!F) return; const t = F.t, s = F.cote, k = F.k, p = F.p, n = F.n, Y = p.y + H * k * .46, l = F.g ? 2.1 : 1; // une porte ouverte est plus haute : on la regarde de plus loin
  if (F.ph === 0) { const u = pas(0, 2.2, t), v = pas(1.5, 2.2, t); A.set(p.x + S(n) * mel(1.15, 2.45, v) * k * l + K(n) * s * mel(2.3, .8, v) * k * l, Y + mel(.35, .10, v) * k, p.z + K(n) * mel(1.15, 2.45, v) * k * l - S(n) * s * mel(2.3, .8, v) * k * l); B.set(p.x + S(n) * .2 * (1 - v), Y, p.z + K(n) * .2 * (1 - v)); degager(B, A); Ci.poser(A, B, mel(56, 50, u), .7, 0); if (t > 2.95) Ci.C.noir = serre((t - 2.95) / .14, 0, 1); }
  else if (F.ph === 1) { A.copy(J.p).y += 240; /* haut dans le vide : rien d'autre à l'image */ B.set(A.x + S(n), A.y, A.z + K(n)); Ci.poser(A, B, 80, .8, .2 * S(t * 1.3)); Ci.C.noir = Math.max(1 - serre(t / .15, 0, 1), F.sortie ? serre((t - .42) / .12, 0, 1) : 0); }
  else { const u = pas(1.35, 2.3, t); A.set(p.x + S(n) * mel(2.15, 3.1, u) * k + K(n) * s * mel(.45, 1.5, u) * k, Y + mel(.02, .30, u) * k, p.z + K(n) * mel(2.15, 3.1, u) * k - S(n) * s * mel(.45, 1.5, u) * k); B.set(p.x + S(n) * .4 * u, Y - .05 * u, p.z + K(n) * .4 * u); degager(B, A); Ci.poser(A, B, mel(44, 52, u), .7, 0); Ci.C.noir = 1 - serre(t / .18, 0, 1); } }
const A_ = new V3;
function degager(l, p) { const d = A_.copy(p).sub(l).length(); A_.divideScalar(d); const r = Math.min(rayon(l.x, l.y, l.z, A_.x, A_.y, A_.z, d + .4), rayonBati(l.x, l.y, l.z, A_.x, A_.y, A_.z, d + .4)); if (r < d + .2) p.copy(l).addScaledVector(A_, Math.max(.7, r - .25)); }
function finir() { const F = Pa.film; if (!F) return; Pa.film = null; entier(); F.main?.finir(); voile.visible = false; voile.material.depthFunc = THREE.LessEqualDepth; voile.renderOrder = 2; J.cache = false; const c = corpsMage; Object.assign(c, F.av); c.rafale = null; c.air = c.vole = c.file = c.monte = c.sprint = c.al = 0; c.capeNeuve = 1; if (F.D) { J.p.copy(F.D); J.cap = c.cap = F.capD; } J.v.set(0, 0, 0); J.cam.p.copy(J.p); J.cam.r = undefined; dire(F); }
