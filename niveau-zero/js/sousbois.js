// Le sous-bois : rochers, souches, buissons, fougères, fleurs et roseaux (scans allégés, voir atelier/plantes.py).
// Rien n'est rangé d'avance : le semis se calcule autour de la caméra, case par case, toujours le même au même endroit.
import { hy2, hy3 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { MEM, graine, bruit, matiere, serre, mel, lisse, oct, texImage, ombreur, VUE, OMB_A, OMB_B, CHAMP, dansVue, dansReflet } from './commun.js';
import { hauteur, dens, sol, etatSol, region, NX, X0, VX } from './terrain.js';
import { niveau, trace } from './eau.js';
import { batis, HERBE } from './decor.js';
import MONDE from './lieu.js';
import { COMBAT } from './quel.js';
import { nu } from './monde2.js';
import MODELES from './plantes.js';
import { chezNous, ecart, PLAN, LIEU } from './pluie-plan.js';

const PL = { c: { value: null }, n: { value: null } }, ROCS = ['roc0', 'roc1', 'roc2', 'roc3', 'roc4', 'roc5', 'roc6', 'roc7'], DURS = [...ROCS, 'souche', 'tronc', 'branche'];
const SOLIDE = { roc0: [.95, 1], roc1: [.68, 1.15], roc2: [.78, .8], roc3: [.66, 1], roc4: [.80, .8], roc5: [.5, .45], roc6: [.78, 1], roc7: [.95, 1], souche: [.62, .7] }; // rayon, hauteur
const lire = d => { const g = new THREE.BufferGeometry, p = Float32Array.from(new Int16Array(oct(d.p)), v => v / 32767 * d.e); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(oct(d.n)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(oct(d.u)), 2, true)); g.setAttribute('aF', new THREE.BufferAttribute(new Uint8Array(oct(d.f)), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(oct(d.i)), 1)); return g; };

const matiereSB = (dur, bande) => matiere({ uniforms: { uPlC: PL.c, uPlN: PL.n, uBande: { value: bande }, uSouffle: HERBE.uSouffle, uPied: HERBE.uPied }, side: dur ? THREE.FrontSide : THREE.DoubleSide, alphaToCoverage: !dur, defines: dur ? { DUR: 1 } : {},
  vert: /* glsl */`
    attribute vec3 aF; attribute vec4 aVar; varying vec3 vP,vN,vF; varying vec2 vU,vT; varying vec4 vV; varying float vD,vH; uniform vec4 uSouffle[4]; uniform vec3 uPied; uniform vec2 uBande;
    void main(){ vec3 org=instanceMatrix[3].xyz; vD=distance(org,cameraPosition); vec4 tr=textureLod(uTrace,org.xz/MONDE+.5,0.); vT=vec2(smoothstep(.15,.6,tr.g),smoothstep(.30,.70,tr.r)); vec3 l=position;
      #ifndef DUR
        l*=(1.-.45*vT.y)*smoothstep(uBande.y,uBande.y*.80,vD); // brûlée, la plante se recroqueville
      #endif
      vec4 p=instanceMatrix*vec4(l,1.); vH=p.y-org.y; float ec=length(instanceMatrix[1].xyz);
      #ifndef DUR
        float raf=smoothstep(.40,.72,texture(uBruit,org.xz*.0062-uTempsM*vec2(.034,.019)).r), k=aF.x*(1.-vT.x*.95)*max(vH,0.); // les mêmes rafales que l'herbe
        vec3 ve=vec3(sin(uTempsM*1.7+org.x*.32+org.z*.21),0.,cos(uTempsM*1.3+org.z*.30))*(.10+.18*uOrage)+vec3(.62,0.,.36)*raf*(.55+.75*uOrage); ve.xz+=brise(org.xz)*.95;
        ve+=vec3(sin(uTempsM*5.3+p.x*3.+aF.z*6.),sin(uTempsM*6.1+p.z*3.)*.6,cos(uTempsM*4.7+p.z*3.+aF.z*5.))*(.035+.09*raf+.10*uOrage);
        for(int i=0;i<4;i++){ vec4 w=uSouffle[i]; if(w.w<=0.) continue; vec2 q=org.xz-w.xy; float r=length(q)+.1; ve.xz+=q/r*exp(-pow((r-w.z)/(2.+w.z*.12),2.))*w.w; }
        vec2 q=org.xz-uPied.xz; float r=length(q)+.05; ve.xz+=q/r*smoothstep(1.1,.25,r)*.9*step(abs(org.y-uPied.y),1.6); // on l'écarte en passant
        p.xyz+=ve*k; p.y-=dot(ve.xz,ve.xz)*k*.25;
      #endif
      vP=p.xyz; vN=normalize(mat3(instanceMatrix)*normal); vU=uv; vF=aF; vV=aVar; gl_Position=projectionMatrix*viewMatrix*p; }`,
  ombre: dur ? true : `varying vec2 vU; uniform sampler2D uPlN; void main(){ if(texture(uPlN,vU).b<.45) discard; gl_FragColor=vec4(1.); }`,
  frag: /* glsl */`
    uniform sampler2D uPlC,uPlN; uniform vec2 uBande; varying vec3 vP,vN,vF; varying vec2 vU,vT; varying vec4 vV; varying float vD,vH;
    void main(){ float g=grain(gl_FragCoord.xy), dc=distance(vP,cameraPosition); if(dc<.5+1.1*g) discard; if(vD<uBande.x-3.*g||vD>uBande.y-uBande.y*.12*g) discard; vec3 V=normalize(cameraPosition-vP), n=normalize(vN), T, B; vec3 q=texture(uPlN,vU).xyz; float a=1.;
      #ifndef DUR
        float w=max(fwidth(q.z),.0001); a=clamp((q.z-.45)/w+.5,0.,1.); if(a<.12) discard; if(vT.y>.01&&vF.z<vT.y*.55) discard; if(!gl_FrontFacing) n=normalize(n*.6-reflect(-n,V)*.0);
      #endif
      vec3 t=texture(uPlC,vU).rgb; t*=t; repere(vP,vU,n,T,B); float fin=1.-smoothstep(25.,90.,dc); n=normalize(n+(T*(q.x*2.-1.)+B*(q.y*2.-1.))*fin*(1.-uSimple)); vec3 ba,bb; biomes(vP.xz,ba,bb); float so=soleilVu(vP,n*.5), nl=dot(n,uSoleil), rug=.85, ao=vF.y; vec4 br=texture(uBruit,vP.xz*.19+vP.y*.13);
      #ifdef DUR
        t*=vV.rgb; float dr=smoothstep(14.,3.,dc); t*=1.+(texture(uBruit,vU*47.).g-.5)*.7*dr; float mo=smoothstep(.45,.80,n.y*.75+br.r*.55)*(1.-ba.x)*(1.-ba.y)*(1.-ba.z)*vV.a; t=mix(t,vec3(.050,.082,.022)*(.7+br.g*.8),mo*.75);
        float pied=smoothstep(.42,.0,vH+(br.g-.5)*.35); t=mix(t,vec3(.060,.055,.030),pied*.55); ao*=mix(1.,.42,smoothstep(.5,0.,vH)); // la terre remonte sur la pierre, l'ombre se tasse au pied
        t*=mix(1.,.52,uMouille*.8); rug=mix(.80,.34,uMouille*(1.-mo)); if(vT.y>.01) t=mix(t,vec3(.030,.026,.022),vT.y*.75);
      #else
        t*=mix(vec3(.90,.98,.80),vec3(1.26,1.16,.96),vV.a*.6+vF.z*.4)*vV.rgb*1.75; float sb=max(uLieu,uPluv); if(uPluv>.01) t=mix(t,mix(vec3(dot(t,vec3(.35,.5,.15))),t,.45),uPluv*(1.-uLieu)); t=mix(t,t*vec3(.50,.52,.46),sb); ao*=mix(1.,.62+.38*vF.x,sb); if(vT.y>.01) t=mix(t,vec3(.030,.022,.016)*(.6+vF.z),vT.y*.92); rug=.62;
      #endif
      float nei=max(uNeige,ba.x)*smoothstep(.25,.7,n.y+(br.r-.5)*.4); t=mix(t,vec3(.80,.86,.94),nei*.88); if(vT.x>.01){ t=mix(t,mix(vec3(.24,.46,.62),vec3(.82,.92,.98),smoothstep(-.2,.7,n.y)*.7),vT.x*.85); rug=mix(rug,.22,vT.x); }
      #ifdef DUR
        vec3 c=t*(jourSoleil()*max(nl,0.)*so*1.12+ambiance(n)*1.2*ao+lueurs(vP,n)); float nv=max(dot(n,V),0.);
        c+=jourSoleil()*so*reflet(n,V,rug)*tranche(nv,.04,rug)*1.4+ciel(vec3(reflect(-V,n).x,abs(reflect(-V,n).y),reflect(-V,n).z))*(tranche(nv,.03,rug)*(1.-rug)*.9)*ao;
      #else
        float dv=max(dot(-V,uSoleil),0.); vec3 c=t*(jourSoleil()*(max(nl*.62+.38,0.)+pow(dv,3.)*1.3+.10)*so*.92+ambiance(n)*1.25*ao+lueurs(vP,n)*(.35+.65*ao)); c+=jourSoleil()*pow(max(dot(n,normalize(V+uSoleil)),0.),18.)*so*.07*(1.+uMouille*2.)*ao;
        c+=vec3(3.,.75,.10)*smoothstep(.78,.95,textureLod(uTrace,vP.xz/MONDE+.5,0.).r)*step(.35,vF.z)*.5; // braises
      #endif
      c+=ciel(vec3(0.,.5,0.))*pow(1.-abs(dot(n,V)),3.)*.10*uMouille*max(uLieu,uPluv)*ao; gl_FragColor=vec4(brume(c*mix(1.,.72,max(uLieu,uPluv)),vP),a); }` });

// ---------- le semis ----------
const PETIT = { cote: 5, ray: 50, n: 6, pres: 7.5 }, GROS = { cote: 15, ray: 175, n: 5, pres: 19 }, BUIS = { ...GROS, ray: 95, pres: 12 };
const FLORE = { // plantes basses : [espèce, poids], densité
  valbrume: [.62, [['fleur1', 1], ['trefle', 6], ['fleur2', 5], ['rosette', 4], ['epis', 3], ['ortie', 2], ['herbette', 2], ['fougere1', 2.5], ['fleur0', 1]]],
  foret: [.80, [['fougere0', 7], ['fougere1', 6], ['ortie', 3], ['feuillage0', 2], ['feuillage1', 2], ['trefle', 3], ['rosette', 2]]],
  lagune: [.66, [['feuillage0', 6], ['feuillage1', 6], ['fougere0', 3], ['fleur0', 3], ['trefle', 2]]],
  canyon: [.20, [['fleur0', 4], ['fleur1', 4], ['epis', 2], ['herbette', 3]]], volcan: [.05, [['epis', 1], ['herbette', 2]]], givre: [.08, [['epis', 1], ['rosette', 1]]],
  cristal: [.40, [['epis', 4], ['fleur2', 3], ['trefle', 3]]], celeste: [.62, [['fleur2', 5], ['trefle', 5], ['fleur1', 4], ['epis', 2]]] };
const MASSE = { // ce qui se voit de loin
  valbrume: [.50, [['roc3', 3], ['roc4', 3], ['roc5', 3], ['roc0', 1.5], ['roc1', 1], ['buisson0', 6], ['buisson1', 6], ['souche', .7], ['tronc', .7], ['branche', 1]]],
  foret: [.80, [['roc0', 3], ['roc1', 3], ['roc2', 3], ['buisson0', 4], ['buisson1', 5], ['souche', 2.4], ['tronc', 2.6], ['branche', 2.5]]],
  lagune: [.50, [['roc3', 3], ['roc4', 3], ['roc5', 3], ['buisson0', 5], ['buisson1', 4], ['tronc', 1.4], ['branche', 1.4]]],
  canyon: [.62, [['roc7', 6], ['roc6', 5], ['roc5', 3], ['branche', 1.6], ['buisson1', 1]]], volcan: [.66, [['roc6', 7], ['roc7', 3], ['roc5', 2], ['tronc', .6]]],
  givre: [.50, [['roc3', 4], ['roc4', 4], ['roc1', 2], ['tronc', 1], ['souche', .8]]], cristal: [.45, [['roc3', 4], ['roc4', 3], ['roc6', 2], ['buisson1', 2]]], celeste: [.45, [['roc3', 3], ['roc4', 3], ['buisson0', 5], ['buisson1', 4]]] };
const TEINTE = { canyon: [1.55, .98, .66], volcan: [.36, .31, .30], givre: [.86, .95, 1.08], cristal: [.82, .76, 1.10], lagune: [1.05, 1, .90], valbrume: [1, 1, .97], foret: [.82, .88, .76], celeste: [1.18, 1.14, 1.08] };
const choix = (l, r) => { let s = 0; for (const q of l) s += q[1]; r *= s; for (const q of l) if ((r -= q[1]) <= 0) return q[0]; return l[0][0]; };
const O = new THREE.Object3D, HAUT = new THREE.Vector3(0, 1, 0), NOR = new THREE.Vector3, QA = new THREE.Quaternion, QB = new THREE.Quaternion;
const etatEn = (x, z, k) => { const e = etatSol(); return e[(Math.round((z - X0) / VX) * NX + Math.round((x - X0) / VX)) * 4 + k]; };
export const morts = new Map; let horloge = 0; const cases = [new Map, new Map], lots = {}, chutes = new Set, volants = []; let sale = true; export const signal = { roche: null, plante: null };
function item(k, x, z, y, s, a, r, reg, cle) { // un objet posé, un peu enfoncé, penché avec la pente
  const dur = DURS.includes(k), e = 1.2 + s * .5, dx = hauteur(x + e, z) - hauteur(x - e, z), dz = hauteur(x, z + e) - hauteur(x, z - e); NOR.set(-dx, 2 * e, -dz).normalize(); const f = dur ? (k === 'tronc' || k === 'branche' ? 1 : .75) : .35;
  QA.setFromUnitVectors(HAUT, NOR.lerp(HAUT, 1 - f).normalize()); QB.setFromAxisAngle(HAUT, a); O.quaternion.copy(QA).multiply(QB); const S = SOLIDE[k], h = S ? S[1] * s : 0; O.position.set(x, y - (S ? h * (.14 + r * .16) : k === 'tronc' ? .05 * s : .03), z); O.scale.set(s, s * (dur ? .85 + r * .3 : .9 + r * .25), s); O.updateMatrix();
  const t = dur ? TEINTE[reg].map(v => v * (.86 + r * .26)) : reg === 'cristal' ? [.9, .8, 1.5] : reg === 'canyon' ? [1.25, 1.02, .72] : [1, 1, 1]; return { k, x, y, z, y0: O.position.y, s, m: Float32Array.from(O.matrix.elements), v: [...t, dur ? (reg === 'foret' ? 1 : .55) : r], dur, R: S ? S[0] * s : 0, H: S ? h * .84 : 0, cle, vy: 0 }; }
function semer(ix, iz, G, gros) {
  const L = [], r = graine((ix * 73856093 ^ iz * 19349663 ^ (gros ? 83492791 : 0)) >>> 0), c = G.cote, x0 = ix * c, z0 = iz * c, pres = batis.filter(b => Math.abs(b.x - x0) < b.r + c * 2 && Math.abs(b.z - z0) < b.r + c * 2), vil = MONDE.villages.some(v => hy2(v.x - x0, v.z - z0) < v.r * .95);
  L.cx = ix; L.cz = iz;
  const mettre = (k, x, z, s, n) => { const y = hauteur(x, z), cle = `${gros ? 'g' : 'p'}${ix},${iz},${n}`; if (y < -13 || morts.has(cle)) return null; if (pres.some(b => hy2(b.x - x, b.z - z) < b.r * 1.05 + s)) return null; const i = item(k, x, z, y, s, r() * 6.283, r(), region(x, z), cle); L.push(i); return i; };
  if (chezNous(x0 + c / 2, z0 + c / 2)) { // le chemin de pluie : fougères et mousses serrées contre l'allée
    for (let n = 0; n < (gros ? 7 : 26); n++) { const x = x0 + r() * c, z = z0 + r() * c, u = r(), w = r(), e = r(), a = ecart(x, z), t = bruit(x * .16 + 3, 5.1, z * .16); if (a < PLAN.demi + (gros ? 2.3 : .75) || a > 31) continue; if (gros) { if (u > .62) continue; const k = choix([['roc0', 4], ['roc1', 4], ['roc2', 3], ['buisson1', 3], ['souche', 1.4], ['tronc', 1.6], ['branche', 2]], w), roc = k.startsWith('roc'), s = roc ? .35 + e * e * 1.5 : .6 + e * .5; const i = mettre(k, x, z, s, n * 10); if (i && roc) for (let q = 0; q < 3; q++) { const b = r() * 6.283, d = i.R * (.9 + r() * .8) + .25; mettre('roc' + (r() * 3 | 0), x + Math.sin(b) * d, z + Math.cos(b) * d, s * (.18 + r() * .3), n * 10 + q + 1); } continue; }
      if (u > (a < 9 ? .95 : .55) * (t > -.12 ? 1 : .45)) continue; mettre(choix(t > .08 ? [['fougere0', 7], ['fougere1', 7], ['ortie', 1.5], ['feuillage1', 1]] : [['fougere1', 3], ['fougere0', 2], ['herbette', 5], ['epis', 2], ['rosette', 3], ['trefle', 3]], w), x, z, .55 + e * .65, n * 10); } return L; }
  for (let n = 0; n < G.n; n++) { const x = x0 + r() * c, z = z0 + r() * c, u = r(), w = r(), e = r(), y = hauteur(x, z), n0 = niveau(x, z), eau = n0 > -50 ? n0 - y : -9; if (y < -1 || COMBAT && nu(x, z)) continue; const reg = region(x, z), masse = bruit(x * .035 + 9, 3.1, z * .035); // les plantes vont par taches
    if (!gros && eau > -.12 && eau < .75 && (reg === 'valbrume' || reg === 'foret' || reg === 'lagune') && bruit(x * .05, 7.7, z * .05) > .08) { if (u < .85) mettre('roseau', x, z, .75 + e * .5, n * 10); continue; }
    if (eau > -.05 || y < .9) { if (gros && y > -.6 && u < .22) { const k = choix([['roc3', 3], ['roc4', 3], ['roc5', 4]], w); mettre(k, x, z, .5 + e * e * 1.9, n * 10); } continue; }
    const pt = hy2(hauteur(x + 1.5, z) - hauteur(x - 1.5, z), hauteur(x, z + 1.5) - hauteur(x, z - 1.5)) / 3; if (etatEn(x, z, 0) > 80 || etatEn(x, z, 1) > 110) continue; const T = (gros ? MASSE : FLORE)[reg]; if (!T) continue;
    if (!gros) { if (pt > .75 || etatEn(x, z, 2) > 90 && reg !== 'canyon' || etatEn(x, z, 3) < 125 && reg !== 'canyon' && reg !== 'volcan') continue; const d = T[0] * mel(.35, 1.5, lisse(-.35, .4, masse)); if (u > d) continue; const zone = bruit(x * .05 + 31, 1.7, z * .05 + 5) * .5 + .5; mettre(choix(T[1], serre(zone * .75 + w * .35 - .05, 0, .999)), x, z, .75 + e * .65, n * 10); continue; }
    if (vil || u > T[0] * mel(.55, 1.35, lisse(-.3, .4, masse))) continue; let k = choix(T[1], w); if (pt > .55 && !k.startsWith('roc')) k = 'roc' + (e * 6 | 0); if (pt > 1.6) continue; const roc = k.startsWith('roc');
    const s = roc ? .45 + Math.pow(e, 2.6) * 2.7 : k.startsWith('buisson') ? .75 + e * .75 : k === 'tronc' ? .9 + e * .9 : k === 'souche' ? .7 + e * .7 : .9 + e * .8; const i = mettre(k, x, z, s, n * 10);
    if (i && roc && s > 1) for (let q = 0, nb = 2 + r() * 3 | 0; q < nb; q++) { const a = r() * 6.283, d = i.R * (1 + r() * .7) + .3; const lr = T[1].filter(v => v[0].startsWith('roc')); mettre(lr[r() * lr.length | 0][0], x + Math.sin(a) * d, z + Math.cos(a) * d, s * (.16 + r() * .26), n * 10 + q + 1); } } // un gros rocher a toujours ses éclats
  return L; }

class Lots { // un modèle : une version proche, une version lointaine
  constructor(scene, nom) { const buis = nom.startsWith('buisson'), G = buis ? BUIS : DURS.includes(nom) ? GROS : PETIT, dur = DURS.includes(nom), g = MODELES[nom].map(lire); this.G = G; this.l = [[-99, G.pres, 0, G !== PETIT ? 1 : VUE], [G.pres, G.ray, 1, VUE], [-99, 1e6, 1, G !== PETIT ? OMB_A | OMB_B : OMB_A]].map(([b0, b1, k, masque]) => { const b = [b0, b1], cap = G !== PETIT ? (k ? 260 : 60) : (k ? 420 : 110), q = new THREE.BufferGeometry; q.index = g[k].index; for (const a in g[k].attributes) q.setAttribute(a, g[k].attributes[a]); const v = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); v.setUsage(THREE.DynamicDrawUsage); q.setAttribute('aVar', v); const m = ombreur(new THREE.InstancedMesh(q, matiereSB(dur, new THREE.Vector2(...b)), cap), masque); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.renderOrder = .4; m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; m.name = 'sousbois'; scene.add(m); return { m, v, cap, n: 0 }; }); }
  raz() { for (const o of this.l) o.n = 0; }
  met(i, d) { if (d > this.G.ray) return; const p = this.G.pres; if (this.G === PETIT ? d < p : d < 46 || i.s > 1.3) this.pose(this.l[2], i); const r = 3 + i.s * 2; if (!dansVue(i.x, i.y, i.z, r) && !(this.G !== PETIT && dansReflet(i.x, i.y, i.z, r))) return; if (d < p + 1) this.pose(this.l[0], i); if (d > p - 4) this.pose(this.l[1], i); }
  pose(o, i) { if (o.n >= o.cap) return; o.m.instanceMatrix.array.set(i.m, o.n * 16); o.v.array.set(i.v, o.n++ * 4); }
  fin() { for (const o of this.l) { o.m.count = o.n; o.m.visible = o.n > 0; if (o.n) for (const a of [o.m.instanceMatrix, o.v]) { a.clearUpdateRanges(); a.addUpdateRange(0, o.n * a.itemSize); a.needsUpdate = true; } } }
}
export async function chargerSousBois(scene, souffle) { [PL.c.value, PL.n.value] = await Promise.all([texImage('img/plantes-c.webp', 4, COMBAT ? 4 : MEM.mobile ? 2 : 1), texImage('img/plantes-n.webp', 4, COMBAT ? 4 : 1)]); for (const k in MODELES) lots[k] = new Lots(scene, k); await souffle(); }
export const reglerSousBois = q => { portee = q; sale = true; }; let portee = 1, px = 1e9, pz = 0, tV = 0, iV = 0; // portée des plantes basses selon la machine
export function razSousBois() { morts.clear(); chutes.clear(); volants.length = 0; for (const c of cases) c.clear(); sale = true; }

function perdre(i, C) { i.mort = true; morts.set(i.cle, horloge); chutes.delete(i); sale = true; }
export function majSousBois(cam, dt, budget = 40) { horloge += dt; const bouge = hy2(cam.x - px, cam.z - pz) > 2.2; if (bouge) { px = cam.x; pz = cam.z; sale = true; }
  let reste = budget; for (const gi of [1, 0]) { const G = gi ? GROS : PETIT, M = cases[gi], R = G.ray * (gi ? 1 : portee), n = Math.ceil(R / G.cote), cx = Math.floor(cam.x / G.cote), cz = Math.floor(cam.z / G.cote); if (bouge) G.manque = true; if (reste > 0 && G.manque) { G.manque = false; for (let d = 0; d <= n && reste > 0; d++) for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b += Math.abs(a) === d ? 1 : 2 * d || 1) { if (hy2(a, b) * G.cote > R + G.cote) continue; const k = (cx + a) * 100003 + cz + b; if (M.has(k)) continue; if (reste-- <= 0) { G.manque = true; break; } M.set(k, semer(cx + a, cz + b, G, gi)); sale = true; } }
    if (M.size > (n * 2 + 5) ** 2 * 1.3) for (const [k, l] of M) if (hy2((l.cx + .5) * G.cote - cam.x, (l.cz + .5) * G.cote - cam.z) > R * 1.3 + G.cote * 2) { M.delete(k); for (const i of l) chutes.delete(i); } }
  if ((tV += dt) > .12) { tV = 0; for (const M of cases) { const V = [...M.values()], n = Math.ceil(V.length / 5); for (let j = 0; j < n; j++) for (const i of V[(iV * n + j) % V.length]) { if (i.mort || chutes.has(i)) continue; const h = hauteur(i.x, i.z); if (h < i.y - .55) { if (i.dur) chutes.add(i); else { perdre(i); signal.plante?.(i); } } else if (h > i.y + 1.1) perdre(i); else if (!i.dur && dens(i.x, i.y - .28, i.z) > .12) { const g = sol(i.x, i.y + .3, i.z, 2); if (i.y - g > .6) { perdre(i); signal.plante?.(i); } else { i.y0 += g - i.y; i.y = g; i.m[13] = i.y0; sale = true; } } else if (!i.dur && i.k !== 'roseau' && niveau(i.x, i.z) > i.y + 1.3) perdre(i); } } iV = (iV + 1) % 5; for (const [k, t] of morts) if (horloge - t > 300) { morts.delete(k); } }
  for (const i of chutes) { i.vy -= 22 * dt; const h = hauteur(i.x, i.z); i.y0 += i.vy * dt; i.y += i.vy * dt; if (i.y <= h) { i.y0 += h - i.y; i.y = h; if (i.vy < -4) signal.roche?.(i, serre(-i.vy / 16, .2, 1)); chutes.delete(i); i.vy = 0; } i.m[13] = i.y0; sale = true; } // le sol s'est dérobé : la pierre tombe avec lui
  for (let j = volants.length - 1; j >= 0; j--) { const e = volants[j]; e.t += dt; e.v.y -= 22 * dt; e.p.addScaledVector(e.v, dt); const h = hauteur(e.p.x, e.p.z) + e.s * .2; if (e.p.y < h) { e.p.y = h; e.v.y *= -.35; e.v.x *= .6; e.v.z *= .6; e.w *= .5; } e.a += e.w * dt; QB.setFromAxisAngle(e.x, e.a); O.position.copy(e.p); O.quaternion.copy(QB); O.scale.setScalar(e.s * serre((7 - e.t) / 1.2, .001, 1)); O.updateMatrix(); e.i.m.set(O.matrix.elements); sale = true; if (e.t > 7) volants.splice(j, 1); }
}
let vuN = -1, pairS = 0; export function cadrerSousBois(cam) { pairS ^= 1; if (vuN !== CHAMP.n) { vuN = CHAMP.n; sale = true; } else if (pairS) return; // la vue n'a pas bougé : une plante arrachée peut attendre l'image suivante
  if (!sale) return; sale = false; for (const k in lots) lots[k].raz(); const f = cam.y; for (const [gi, G] of [PETIT, GROS].entries()) { const R = G.ray * (gi ? 1 : portee) * (LIEU.dedans ? gi ? .34 : .50 : 1); for (const l of cases[gi].values()) for (const i of l) { if (i.mort) continue; const X = i.x - cam.x, Y = i.y - f, Z = i.z - cam.z, d = Math.sqrt(X * X + Y * Y + Z * Z); if (d < R) lots[i.k].met(i, d); } } for (const e of volants) lots[e.i.k].met(e.i, Math.min(hy2(e.p.x - cam.x, e.p.z - cam.z), GROS.pres - 5)); for (const k in lots) lots[k].fin(); }

// ---------- ce qu'on heurte, ce qu'on brise ----------
export function* autour(x, z, r, gi = 1) { const G = gi ? GROS : PETIT, M = cases[gi], a = Math.floor((x - r - 3) / G.cote), b = Math.floor((x + r + 3) / G.cote), c = Math.floor((z - r - 3) / G.cote), d = Math.floor((z + r + 3) / G.cote); for (let i = a; i <= b; i++) for (let k = c; k <= d; k++) { const l = M.get(i * 100003 + k); if (l) for (const q of l) if (!q.mort) yield q; } }
export function heurterRoche(p, r, h, vy, dt, C) { let e = 0; const co = GROS.cote, M = cases[1], x0 = Math.floor((p.x - r - 3) / co), x1 = Math.floor((p.x + r + 3) / co), z0 = Math.floor((p.z - r - 3) / co), z1 = Math.floor((p.z + r + 3) / co); for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const l = M.get(a * 100003 + b); if (l) for (const i of l) { if (i.mort || !i.R || i.H < .35) continue; const dx = p.x - i.x, dz = p.z - i.z, d = Math.sqrt(dx * dx + dz * dz), R = i.R + r * .6; if (d >= R || p.y > i.y + i.H + .1 || p.y + h < i.y - .3) continue; const haut = i.y + i.H * (1 - Math.pow(d / R, 5)), sous = haut - p.y; if (sous <= 0) { if (vy <= 0 && sous > -.1) { p.y = haut; e |= 1; } continue; }
    if (sous < (i.H > 1.1 ? .30 : .55) && vy <= .5) { p.y += Math.min(sous, dt * 6); e |= 1; continue; } const k = Math.min(R - d, .4), l = d || 1; p.x += dx / l * k; p.z += dz / l * k; C.x = dx / l; C.z = dz / l; C.b = null; e |= 2; } } return e; }
export function briserSousBois(x, y, z, r, force = 10) { let n = 0; for (const gi of [1, 0]) for (const i of autour(x, z, r, gi)) { const d = hy3(i.x - x, i.y - y, i.z - z); if (d > r + i.R * .6) continue; if (!i.dur) { if (d < r * .8) { perdre(i); signal.plante?.(i); } continue; } if (r < i.R * .8) continue; perdre(i); n++; signal.roche?.(i, 1);
    const nb = Math.min(7, 3 + i.s * 2 | 0); for (let q = 0; q < nb && volants.length < 70; q++) { const a = Math.random() * 6.283, s = i.s * (.16 + Math.random() * .20), k = i.R ? (ROCS.includes(i.k) ? i.k : 'branche') : 'branche', dx = i.x - x, dz = i.z - z, l = hy2(dx, dz) || 1, f = force * (.4 + Math.random() * .6); volants.push({ i: { k, m: new Float32Array(16), v: i.v, x: 0, y: 0, z: 0 }, p: new THREE.Vector3(i.x + Math.sin(a) * i.R * .5, i.y + i.H * .6, i.z + Math.cos(a) * i.R * .5), v: new THREE.Vector3(dx / l * f * .6 + Math.sin(a) * 3, 3 + Math.random() * f * .6, dz / l * f * .6 + Math.cos(a) * 3), x: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), a: 0, w: 4 + Math.random() * 8, s, t: Math.random() }); } } return n; }
export const compte = () => { let a = 0, t = 0; for (const k in lots) for (const o of lots[k].l) { a += o.n; t += o.n * o.m.geometry.index.count / 3; } return [a, t | 0, cases[0].size, cases[1].size]; };
