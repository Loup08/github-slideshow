// Une déchirure dans l'air : une fente de travers, des bords en éclats, la nuit derrière. Elle s'ouvre d'un coup, éclaire et fend le sol, lance ses griffes, puis se recoud point par point.
// Les failles d'où sortent monstres et gardiens, et les invocations du héros, passent par elle.
import * as THREE from '../lib/three.module.min.js';
import { serre, graine, CHAMP } from './commun.js';
import { fx, lueur, gerbe, jet, eclair, eclatRoche, ETOILE, ETINCELLE, FUMEE } from './effets.js';
import { natif } from './mages.js'; // le vrai hasard : à deux en ligne, une image de plus ou de moins ne doit rien changer au combat
const V3 = THREE.Vector3, S = Math.sin, K = Math.cos, va = (a, b) => a + (b - a) * natif(), pas = (a, b, v) => { const t = serre((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- la forme : tout est dans un seul modèle. aK : morceau, hauteur le long de la fente, côté, travers ; aL : hasard, longueur, angle, profondeur ----------
function modele() { const k = [], l = [], u = [], ix = []; let n = 0; const pt = (a, b, uv) => { k.push(...a); l.push(...b); u.push(...uv); return n++; }, r = graine(41);
  const nappe = (nu, nv, f) => { const o = n; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) f(i / nu, j / nv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } };
  nappe(24, 8, (x, y) => pt([4, y, 0, x], [0, 0, 0, 0], [x, y])); // le sol éclairé, fendu
  nappe(8, 54, (x, y) => pt([0, y, 0, x], [0, 0, 0, 0], [x, y])); // la nuit
  for (let i = 0; i < 88; i++) { const s = i & 1 ? 1 : -1, t = .03 + .94 * (i + r() * .9) / 88, gr = i % 7 === 3 || i % 7 === 4, L = (gr ? .26 + .20 * r() : .07 + .17 * Math.pow(r(), 1.6)) * (.45 + .75 * S(t * 3.14)), an = (r() - .5) * 1.5 + (t - .5) * 1.5, pr = (r() - .30) * 1.2, g = r(); // les éclats du bord : des épines à trois faces, courbées
    const o = n; for (let j = 0; j <= 5; j++) for (let q = 0; q < 3; q++) pt([2, t, s, j / 5], [g, L, an, pr], [q / 3, j / 5]); for (let j = 0; j < 5; j++) for (let q = 0; q < 3; q++) { const a = o + j * 3 + q, b = o + j * 3 + (q + 1) % 3; ix.push(a, b, b + 3, a, b + 3, a + 3); } }
  for (const s of [-1, 1]) for (let b = 0; b < 4; b++) nappe(1, 54, (x, y) => pt([1, y, s, x], [b * .27 + (s + 1) * .1, b, 0, 0], [x, y])); // les filets de lumière qui suivent la déchirure
  for (let i = 0; i < 7; i++) nappe(10, 1, (x, y) => pt([3, .12 + i * .125, i & 1 ? 1 : -1, x], [r(), i, 0, 0], [x, y])); // les points de couture
  const g = new THREE.BufferGeometry, z = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(z, 3)); g.setAttribute('normal', new THREE.BufferAttribute(z.slice().fill(.577), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); g.setAttribute('aL', new THREE.Float32BufferAttribute(l, 4)); g.setIndex(ix); return g; }
// des griffes qui partent en gerbe et se referment sur leur prise, le long de l'axe Y
function griffes() { const k = [], ix = [], u = [], r = graine(7); let n = 0; for (let i = 0; i < 11; i++) { const g = r(), a = i / 11 * 6.283 + r() * .5, R = .35 + .65 * r(), o = n; for (let j = 0; j <= 14; j++) for (let q = 0; q < 3; q++) { k.push(j / 14, a, R, g); u.push(q / 3, j / 14); n++; } for (let j = 0; j < 14; j++) for (let q = 0; q < 3; q++) { const A = o + j * 3 + q, B = o + j * 3 + (q + 1) % 3; ix.push(A, B, B + 3, A, B + 3, A + 3); } }
  const g = new THREE.BufferGeometry, z = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(z, 3)); g.setAttribute('normal', new THREE.BufferAttribute(z.slice().fill(.577), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); g.setIndex(ix); return g; }

const FENTE = /* glsl */`float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
  float brise(float x){ float i=floor(x), f=x-i; return mix(h1(i),h1(i+1.),f)*2.-1.; } // une ligne brisée, pas une vague
  // le bord de la fente : t en hauteur, s le côté, ou l'ouverture, g le hasard de cette faille
  float CALME; // déchirée à la main : les bords sont lisses là où les doigts tirent
  float bord(float t,float s,float ou,float g){ float ca=mix(1.,smoothstep(.02,.20,abs(t-.47))*.8,CALME), le=pow(max(sin(3.14159*pow(t,.86)),0.),1.25), mi=(t-.5)*mix(.46,.16,CALME)+(brise(t*4.+g*17.)*.085+brise(t*11.+g*31.)*.030)*ca; float de=(brise(t*6.+s*5.+g*23.)*.120+brise(t*17.+s*9.+g*11.)*.062)*ca; return mi+s*le*(ou*.255+.006)+de*(le*.85+.10*sin(3.14159*t))*mix(.20,1.,ou); }`;

export function chargerDechirure(lot) {
  // profondeur : elle s'inscrit dans l'image comme un objet plein, sinon l'air ensoleillé du fond passe par-dessus la nuit et la grise
  // le mode porte deux nombres, l'ouverture (partie entière, sur 99) et la couture (décimales)
  lot('dechirure', modele(), { max: 16, profondeur: 1, attributs: ['aK', 'aL'], entV: `attribute vec4 aK,aL; ${FENTE}`,
    deform: /* glsl */`CALME=step(3.5,aQ.w); float ou=floor(aQ.x)/99., co=fract(aQ.x)/.98, G=aQ.z, ty=aK.x, t=aK.y, s=aK.z, w=aK.w; vX=vec4(ty,t,ou,co); vT=vec2(w,s);
      if(ty<.5){ float x0=bord(t,-1.,ou,G), x1=bord(t,1.,ou,G); l=vec3(mix(x0,x1,w),t,-.05*sin(3.14159*w)*ou); }
      else if(ty<1.5){ float b=aL.y, on=sin(t*(17.+b*6.)+uTemps*(2.2+b)+G*20.+s*2.)*.5+.5, x=bord(t,s,ou,G); float lo=s*(.004+b*.017*(.4+on))*(.4+.6*ou), la=(b<.5?.0105:.0058-b*.0008)*(.5+.9*on)*smoothstep(0.,.05,t)*smoothstep(1.,.95,t); l=vec3(x+lo*1.5+(w-.5)*la*2.,t,.012+b*.010); vX.w=on; }
      else if(ty<2.5){ float po=mix(1.,.36,CALME)*smoothstep(.05,.75,ou)*(.88+.12*sin(uTemps*(3.+aL.x*5.)+aL.x*40.)), an=aL.z, L=aL.y*po*(1.-co*.8); vec3 d=normalize(vec3(s*cos(an),sin(an)*.9,aL.w)), e=normalize(vec3(-d.y,d.x,.25)), f=cross(d,e); float q=uv.x*6.28318, cr=w*w*(.9+aL.x)*.55; float ep=mix(1.,.42,CALME)*(.020+.085*aL.y)*pow(1.-w,.8)*(.4+.6*po); l=vec3(bord(t,s,ou,G),t,0.)+d*L*w+e*L*cr*(aL.x>.5?1.:-1.)*.6+(e*cos(q)+f*sin(q))*ep; l.x-=s*.012; }
      else if(ty<3.5){ float i=aL.y, u=smoothstep(i/7.,i/7.+.16,co*1.02), t0=t-.055*s, t1=t+.055*s, x0=bord(t0,-1.,ou,G)-.075, x1=bord(t1,1.,ou,G)+.075, q=w*u; l=vec3(mix(x0,x1,s>0.?q:1.-q),mix(t0,t1,s>0.?q:1.-q)+(uv.y-.5)*.022*sin(3.14159*w)+.02*sin(w*9.42),.05+.05*sin(3.14159*w)); vX.y=u; }
      else { float a=(w-.5)*6.28318, R=t*1.9*smoothstep(0.,.35,ou+.02); l=vec3(sin(a)*R*1.15,0.,cos(a)*R); vL=l; }`,
    monde: /* glsl */`if(aK.x>3.5){ p=instanceMatrix*vec4(l.x*.5,0.,l.z*.5,1.); vec2 um=p.xz/MONDE+.5; float ho=textureLod(uMap,um,0.).r; p.y=(abs(ho-instanceMatrix[3].y)<3.?ho:instanceMatrix[3].y)+.07; if(mod(aQ.w,2.)>.5) p.xyz=instanceMatrix[3].xyz; }`,
    frag: /* glsl */`float ty=vX.x, ou=vX.z, g=vQ.z; vec3 sombre=vA.rgb, clair=vB.rgb;
      if(ty<.5){ // la nuit : trois couches qui glissent l'une derrière l'autre quand on bouge
        vec3 Vl=normalize(cameraPosition-vP); vec2 gl=vec2(Vl.x+Vl.z,Vl.y), q=vL.xy*vec2(1.1,1.5); vec3 c=vec3(0.); float n1=texture(uBruit,q*.10-gl*.10+g+uTemps*.003).r, n2=texture(uBruit,q*.21-gl*.17+g*3.-uTemps*.006).r, ne=smoothstep(.50,.95,n1*.62+n2*.46);
        c=mix(vec3(.0025,.0015,.008),sombre*.055,ne)+clair*.045*pow(ne,3.); for(int i=0;i<4;i++){ float f=float(i); vec2 z=q*(10.+f*9.)-gl*(1.6+f*2.2)+g*7.+f*3.7; vec2 id=floor(z), fr=fract(z)-.5; float h=fract(sin(dot(id,vec2(127.1,311.7))+f*17.)*43758.5453); if(h>(vQ.w>3.5?.90:.66)){ vec2 o=(vec2(fract(h*91.),fract(h*57.))-.5)*.7; float d=length(fr-o), g1=fract(h*23.); c+=mix(vec3(1.),clair,.55)*(smoothstep(.05+.05*g1,.0,d)+.16*smoothstep(.22,.0,d)*g1)*(.45+.55*sin(uTemps*(1.+h*4.)+h*60.))*(1.6-f*.28); } }
        if(mod(floor(vQ.w+.5),4.)>1.5){ float y=vL.y, nu=texture(uBruit,q*vec2(.30,.55)-gl*.05+uTemps*.002).r*.62+texture(uBruit,q*vec2(.8,1.5)-gl*.08).g*.38, co=.24+.10*sin(vL.x*9.+1.)+.05*sin(vL.x*23.); c=mix(vec3(.95,1.02,1.05),vec3(.16,.40,.88),smoothstep(.15,1.,y)); c=mix(c,vec3(1.7,1.6,1.5),smoothstep(.50,.72,nu)*smoothstep(.2,.45,y)); c=mix(mix(vec3(.10,.24,.05),vec3(.22,.40,.10),y/co),c,smoothstep(co-.012,co+.012,y)); } // la porte du retour : derrière, il fait jour
        float w=vT.x, bo=min(w,1.-w); c+=sombre*.55*exp(-bo*26.)+clair*.6*exp(-bo*70.); o=vec4(c,1.)*smoothstep(0.,.02,ou); }
      else if(ty<1.5){ float x=abs(vT.x-.5)*2., c=pow(1.-x,1.4); o=vec4((mix(sombre*1.6,clair*2.1,c)*(.55+1.1*vX.w)+vec3(1.)*pow(c,5.)*.8)*c,.35*c); }
      else if(ty<2.5){ float w=vT.x, ar=abs(fract(vU.x*3.)-.5)*2.; vec3 c=mix(sombre*.05+vec3(.004,.003,.010),sombre*.75,pow(1.-w,3.)); c+=clair*(pow(ar,14.)*1.1*(1.-w*.7)+pow(1.-w,9.)*1.3)+sombre*pow(ar,4.)*.55+sombre*smoothstep(.86,1.,w)*.8; o=vec4(c,1.); }
      else if(ty<3.5){ if(vX.y<.01) discard; float x=1.-abs(vU.y-.5)*2.; o=vec4(mix(sombre*1.4,clair*2.4,x)+vec3(.9)*pow(x,4.),.8)*smoothstep(0.,.05,vU.x)*smoothstep(1.,.95,vU.x); }
      else { float r=vU.y; vec2 q=vP.xz*.16+g*5.; float a1=texture(uBruit,q*1.0).r, a2=texture(uBruit,q*2.3+.3).g, ve=smoothstep(.030,.0,abs(a1-.5))+.7*smoothstep(.026,.0,abs(a2-.5)); float ba=exp(-r*3.1)*(1.-r); vec2 d=vL.xz; float fe=smoothstep(.115,.02,abs(d.y+(a2-.5)*.16)+max(abs(d.x)-.62,0.)*.5); // la dalle fendue : noire au milieu, brûlante au bord
        vec3 c=sombre*(ba*.62+ve*(1.-r)*.95*exp(-r*1.6))+clair*ve*exp(-r*4.5)*.8; float fb=smoothstep(.0,.5,fe)*(1.-smoothstep(.5,1.,fe)); c=mix(c,vec3(0.),smoothstep(.45,.95,fe))+clair*fb*1.1; o=vec4(c,smoothstep(.45,.95,fe)*.96+ve*.15*(1.-r))*smoothstep(1.,.75,r)*ou; }` });
  // a, b : couleurs ; s : [écart, longueur, écart] ; mode : 0 qui s'élance … 1 refermée sur la prise
  lot('griffes', griffes(), { max: 6, profondeur: 1, attributs: ['aK'], entV: 'attribute vec4 aK;',
    deform: /* glsl */`float j=aK.x, an=aK.y, R=aK.z, g=aK.w, lo=smoothstep(0.,1.,clamp(aQ.x,0.,1.)), y=j*min(1.,aQ.x*1.6)*(.86+.18*g); float ec=sin(3.14159*min(1.,j*1.04))*(1.-.35*lo)+.10*(1.-j); vec2 d=vec2(cos(an),sin(an)); float on=sin(j*9.+uTemps*7.+g*30.)*.10*(1.-j*.4), q=uv.x*6.28318, ep=.085*pow(1.-j,.55)*(.6+.8*g); l=vec3(d.x*R*ec+on*d.y,y,d.y*R*ec-on*d.x); l+=vec3(cos(q),0.,sin(q))*ep; vX=vec4(j,g,0.,0.);`,
    frag: /* glsl */`float j=vX.x, ar=pow(abs(fract(vU.x*3.)-.5)*2.,6.); vec3 c=mix(vA.rgb*.9,vA.rgb*.14,smoothstep(.0,.8,j))+vB.rgb*(ar*1.3+pow(1.-j,5.)*.8)+vA.rgb*smoothstep(.85,1.,j)*1.2; o=vec4(c,1.);` });
}

// ---------- la vie d'une déchirure ----------
const BAS = new V3, H1 = new V3, H2 = new V3, Q = new THREE.Quaternion, UP = new V3(0, 1, 0);
// o : p (le sol, au pied), cap (où elle regarde), h (hauteur), E (élément), duree (elle se recoud toute seule), sol (éclater la dalle), son(nom, volume, x, z)
export function dechirer(o) { const h = o.h || 4, E = o.E, son = o.son || (() => {}), P = new V3(o.p.x ?? o.p[0], o.p.y ?? o.p[1], o.p.z ?? o.p[2]); const D = { t: 0, tc: -1, p: P, h, E, vivante: true, prises: [] };
  const lum = c => { const m = Math.max(...c, .4); return c.map(v => v / m); }, a = lum(E.a).map(v => v * 1.15), b = lum(E.b).map(v => .25 + v * .95);
  const q = fx('dechirure', { p: P, w: (o.sol === false ? 1 : 0) + (o.jour ? 2 : 0) + (o.mains ? 4 : 0), q: Q.setFromAxisAngle(UP, o.cap || 0), s: [h * .92, h, h * .92], a, b, mode: 0, vie: 1e6, fondu: 0, entree: .01, f: (q, dt) => { D.t += dt; const t = D.t; let ou = t < .10 ? t * .35 : .035 + .965 * (1 - Math.exp(-(t - .10) * 9)) * (1 + .22 * Math.exp(-(t - .10) * 6) * S((t - .10) * 26)), co = 0;
      if (o.mains) { ou = o.mains(); q.s.set(h * .92, h, h * .92).multiplyScalar(ou > .001 ? 1 : 1e-4); } if (D.tc < 0 && o.duree && t > o.duree) D.coudre(); if (D.tc >= 0) { D.tc += dt; co = serre(D.tc / .42, 0, .999); ou *= 1 - pas(.36, .56, D.tc); if (D.tc > .60) { finir(); return false; } } if (!o.mains) ou += .025 * S(t * 2.3 + q.g * 9) * (co > 0 ? 0 : 1);
      q.mode = Math.floor(serre(ou, 0, 1) * 99) + co * .98; const loin = o.garde && Math.hypot(P.x - CHAMP.x, P.z - CHAMP.z) > 70; if (loin && !D.prises.length) return; /* une porte qui reste ouverte au loin : ni lumière ni étincelles */ lueur(P.x + S(o.cap || 0) * h * .38, P.y + h * .10, P.z + K(o.cap || 0) * h * .38, h * 3, E.a, .6 * serre(ou, 0, 1.2), dt * 1.2 + .001).fixe = 1; if (o.suit) { const c = o.suit(P); if (c !== undefined) { o.cap = c; q.q.setFromAxisAngle(UP, c); } }
      for (let i = dt * h * 5 * ou + natif(); i > 1; i--) { const u = va(.05, .95), c = o.cap || 0, l = va(-.35, .35) * h * S(u * 3.14); jet(natif() < .4 ? ETOILE : ETINCELLE, P.x + K(c) * l, P.y + u * h, P.z - S(c) * l, S(c) * va(.3, 2.2), va(-.4, 1), K(c) * va(.3, 2.2), va(.5, 1.3), va(.02, .06) * Math.sqrt(h), natif() < .5 ? E.b : E.a); }
      for (const g of D.prises) g.maj(dt); D.prises = D.prises.filter(g => !g.fini); } }); q.garde = o.garde; D.fx = q;
  son('faille', serre(h / 9, .35, 1), P.x, P.z); if (o.sol !== false && !o.mains) eclatRoche(P.x, P.y + .2, P.z, Math.min(9, 3 + h * .5 | 0), 3 + h * .5, .16 + h * .035); gerbe(FUMEE, 5, P.x, P.y + .3, P.z, h * .25, 2, 1.1, h * .16, [.10, .08, .13]);
  const finir = () => { D.vivante = false; q.mort = 1; gerbe(ETOILE, 14, P.x, P.y + h * .5, P.z, h * .32, 3, 1.5, .10 * Math.sqrt(h), E.b); gerbe(ETINCELLE, 18, P.x, P.y + h * .5, P.z, h * .28, 5, .6, .05, E.a); lueur(P.x, P.y + h * .3, P.z, h * 2, E.a, .9, .25); };
  D.finir = finir; D.coudre = () => { if (D.tc < 0 && D.vivante) { D.tc = 0; son('pare', .5, P.x, P.z); } }; D.mort = 0; Object.defineProperty(D, 'mort', { set: v => { if (v) D.coudre(); }, get: () => !D.vivante }); // « x.mort = 1 », comme pour les autres effets : elle se recoud
  // une prise : les griffes jaillissent vers la cible (rend un point), se referment, tirent, lâchent. tirer(k, dt) est appelé pendant la traction, k de 0 à 1
  D.saisir = (cible, tirer, duree = .9) => { const g = { t: 0, fini: false }, c0 = o.cap || 0; const G = fx('griffes', { p: P, s: .01, a, b, mode: 0, vie: 1e6, fondu: 0, entree: .01 }); son('ronce', .8, P.x, P.z);
    g.maj = dt => { g.t += dt; const t = g.t, A = H1.set(P.x + S(o.cap || c0) * .1, P.y + h * .42, P.z + K(o.cap || c0) * .1), B = cible(H2), al = t < .22 ? pas(0, .22, t) : t > .22 + duree ? 1 - pas(.22 + duree, .22 + duree + .25, t) : 1; if (!B || t > .5 + duree || !D.vivante) { G.mort = 1; g.fini = true; return; } const d = B.clone().sub(A), L = Math.max(.6, d.length()); G.p.copy(A); G.q.setFromUnitVectors(UP, d.divideScalar(L)); G.s.set(h * .16 + .3, L * al * 1.06, h * .16 + .3); G.mode = serre((t - .10) / .25, 0, 1); if (t > .22 && t < .22 + duree) tirer?.((t - .22) / duree, dt); }; D.prises.push(g); return g; };
  return D; }
// la hauteur d'une sculpture d'après ses pièces (« forme x y z rx ry rz matière »)
export const stature = txt => Math.max(1, ...txt.split(';').map(l => { const a = l.trim().split(' '); return +a[2] + (+a[5] || 0) * .6 || 0; }));
