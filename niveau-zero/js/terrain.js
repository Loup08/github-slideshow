// L'île est pleine : un champ de distance de 1024×96×1024 cellules. Tout s'y creuse, s'y bâtit, s'y arrache et s'y effondre.
import * as THREE from '../lib/three.module.min.js';
import { TAILLE, SOLEIL, U, matiere, serre, ombreur, VUE, REFL, OMB_A, OMB_B, Carreaux } from './commun.js';
import MONDE from './monde.js';
import { fondEn, rive, modeler, sculpter, refaireFond } from './fond.js';

export const NX = 1024, NY = 96, VX = 1.5, Y0 = -18, X0 = -768, C = 32;
const N2 = NX * NX, NCX = NX / C, NCY = NY / C, T4 = C * VX;
export const D = new Uint8Array(N2 * NY), haut = new Float32Array(N2).fill(-14); // D > 128 : plein, 32 pas par cellule
const AX = NX / 2, AY = NY / 2, alt = new Uint8Array(AX * AX * AY); // nature des parois ouvertes, une case pour 2 cellules
export const BRUT = 1, BRULE = 2, GLACE = 3, CRISTAL = 4, OR = 5;
let etat, mapTex, etatTex, cMap, cEtat, mapSale = true; const zoneS = { x0: 0, z0: 0, x1: 1e9, z1: 1e9 }; // la part du relief qui a changé
const salirCarte = (x0, z0, x1, z1) => { if (mapSale) { x0 = Math.min(x0, zoneS.x0); z0 = Math.min(z0, zoneS.z0); x1 = Math.max(x1, zoneS.x1); z1 = Math.max(z1, zoneS.z1); } Object.assign(zoneS, { x0, z0, x1, z1 }); mapSale = true; };
export const liquide = { P: null, eveil: null, raz: null }; // l'eau posée dessus (eau.js) : elle suit le sol qui change
const vers = v => (v - X0) / VX, versY = v => (v - Y0) / VX;

// ---------- lecture ----------
export function dens(x, y, z) { // distance à la surface, en mètres : négative dans la roche
  const a = vers(x), b = versY(y), c = vers(z); if (b >= NY - 1.01) return 6; const fo = y < -7 ? serre((y - fondEn(x, z)) * .85, -3, 6) : 6; if (b < 0 || a < 0 || c < 0 || a >= NX - 1.01 || c >= NX - 1.01) return fo;
  const i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, q = j * N2 + k * NX + i;
  const e = (D[q] * (1 - u) + D[q + 1] * u) * (1 - w) + (D[q + NX] * (1 - u) + D[q + NX + 1] * u) * w, f = (D[q + N2] * (1 - u) + D[q + N2 + 1] * u) * (1 - w) + (D[q + N2 + NX] * (1 - u) + D[q + N2 + NX + 1] * u) * w;
  const d = (128 - e - (f - e) * v) * (VX / 32); return d < fo ? d : fo;
}
export function pente(x, y, z, o) { const e = .8; o.set(dens(x + e, y, z) - dens(x - e, y, z), dens(x, y + e, z) - dens(x, y - e, z), dens(x, y, z + e) - dens(x, y, z - e)); const l = o.length(); return l > 1e-4 ? o.multiplyScalar(1 / l) : o.set(0, 1, 0); }
export function hauteur(x, z) { const a = vers(x), c = vers(z); if (a < 0 || c < 0 || a >= NX - 1.01 || c >= NX - 1.01) return fondEn(x, z); const i = a | 0, k = c | 0, u = a - i, w = c - k, q = k * NX + i; return (haut[q] * (1 - u) + haut[q + 1] * u) * (1 - w) + (haut[q + NX] * (1 - u) + haut[q + NX + 1] * u) * w; }
export function sol(x, y, z, bas = 90) { // premier sol sous le point
  let d = dens(x, y, z), y0 = y; if (d < 0) { for (let i = 0; i < 80 && d < 0; i++) { y += 1; d = dens(x, y, z); } }
  while (d > .03 && y0 - y < bas) { y -= Math.max(d * .8, .12); d = dens(x, y, z); } return y;
}
export function rayon(ox, oy, oz, dx, dy, dz, max) { let t = 0; for (let i = 0; i < 160 && t < max; i++) { const d = dens(ox + dx * t, oy + dy * t, oz + dz * t); if (d < .12) return t; t += Math.max(d * .85, .2); } return max; }

// ---------- maillage : une cellule, un sommet (surface nets) ----------
const MB = 38, tampon = new Uint8Array(MB ** 3), lien = new Int32Array(MB ** 3), PO = new Int16Array(4 * 30000), NO = new Int8Array(4 * 30000), MO = new Uint8Array(4 * 30000), IX = new Uint16Array(6 * 60000);
const COIN = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], AR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
// n cellules par côté, pas en cellules du champ, lire(x,y,z) en coordonnées du champ ; origine ox,oy,oz ; marge : débord qui cache les raccords
function mailler(src, sx, sy, sz, ox, oy, oz, nx, ny, nz, pas, marge, plein, libre) {
  const m0 = 1 + marge, W = nx + 2 + 2 * marge, H = ny + 2 + 2 * marge, P = nz + 2 + 2 * marge, WH = W * H; let mn = 255, mx = 0;
  for (let k = 0; k < P; k++) { const z = oz + (k - m0) * pas; for (let j = 0; j < H; j++) { const y = Math.max(plein ? 0 : -9, oy + (j - m0) * pas); let o = k * WH + j * W; // sous la première couche, la roche des îles continue et la mer reste ouverte
    if (y < 0 || y >= sy || z < 0 || z >= sz) { tampon.fill(0, o, o + W); mn = 0; continue; }
    const b = y * sx * sz + z * sx; for (let i = 0; i < W; i++) { const x = ox + (i - m0) * pas, v = x < 0 || x >= sx ? 0 : src[b + x]; tampon[o++] = v; if (v < mn) mn = v; if (v > mx) mx = v; } } }
  if (mx <= 128 || mn > 128) return null;
  let nv = 0, ni = 0; const dec = [0, 1, W, W + 1, WH, WH + 1, WH + W, WH + W + 1], v8 = [0, 0, 0, 0, 0, 0, 0, 0], ech = VX * Math.min(pas, 2) * 512 / (pas > 2 ? 2 : 1);
  for (let k = 0; k < P - 1; k++) for (let j = 0; j < H - 1; j++) { let o = k * WH + j * W; for (let i = 0; i < W - 1; i++, o++) {
    const a = tampon[o], b = tampon[o + 1], c = tampon[o + W], d = tampon[o + W + 1], e = tampon[o + WH], f = tampon[o + WH + 1], g = tampon[o + WH + W], h = tampon[o + WH + W + 1];
    const ma = (a > 128) + (b > 128) + (c > 128) + (d > 128) + (e > 128) + (f > 128) + (g > 128) + (h > 128); if (ma === 0 || ma === 8) { lien[o] = -1; continue; }
    v8[0] = a; v8[1] = b; v8[2] = c; v8[3] = d; v8[4] = e; v8[5] = f; v8[6] = g; v8[7] = h; let px = 0, py = 0, pz = 0, n = 0;
    for (let q = 0; q < 12; q++) { const A = AR[q], p = v8[A[0]], r = v8[A[1]]; if ((p > 128) === (r > 128)) continue; const t = (128.001 - p) / (r - p), s = COIN[A[0]], u = COIN[A[1]]; px += s[0] + (u[0] - s[0]) * t; py += s[1] + (u[1] - s[1]) * t; pz += s[2] + (u[2] - s[2]) * t; n++; }
    px /= n; py /= n; pz /= n; let gx = a + c + e + g - b - d - f - h, gy = a + b + e + f - c - d - g - h, gz = a + b + c + d - e - f - g - h; const l = 1 / (Math.hypot(gx, gy, gz) || 1); gx *= l; gy *= l; gz *= l;
    if (nv >= 29990) { lien[o] = -1; continue; } lien[o] = nv; const X = i - m0 + px, Y = j - m0 + py, Z = k - m0 + pz, q = nv * 4; PO[q] = X * ech; PO[q + 1] = Y * ech; PO[q + 2] = Z * ech; PO[q + 3] = 0; NO[q] = gx * 127; NO[q + 1] = gy * 127; NO[q + 2] = gz * 127;
    // occlusion : la roche voisine cache-t-elle le ciel ?
    const wx = ox + X * pas, wy = oy + Y * pas, wz = oz + Z * pas; let ao = 1; if (!libre) { const s = (d, e) => { const x = wx + gx * d | 0, y = wy + gy * d + e | 0, z = wz + gz * d | 0; return x < 0 || z < 0 || y < 0 || x >= sx || z >= sz || y >= sy ? 0 : src[y * sx * sz + z * sx + x]; };
      ao -= .28 * serre((s(1.7, 0) - 74) / 90, 0, 1) + .30 * serre((s(3.4, 0) - 26) / 110, 0, 1) + .16 * serre((s(3, 4) - 20) / 110, 0, 1) + .14 * serre((s(5, 9) - 10) / 110, 0, 1); }
    NO[q + 3] = serre(ao, .08, 1) * 127; let ty = 0; if (libre) ty = libre; else { const x = wx - gx * .8 >> 1, y = wy - gy * .8 >> 1, z = wz - gz * .8 >> 1; if (x >= 0 && z >= 0 && y >= 0 && x < AX && z < AX && y < AY) ty = alt[y * AX * AX + z * AX + x]; }
    MO[q] = ty === BRUT || ty === BRULE ? 255 : 0; MO[q + 1] = ty === BRULE ? 255 : 0; MO[q + 2] = ty === GLACE ? 255 : 0; MO[q + 3] = ty === CRISTAL ? 255 : 0; if (ty === OR) PO[q + 3] = 32000; nv++;
  } lien[k * WH + j * W + W - 1] = -1; }
  const f = (a, b, c, d, inv) => { a = lien[a]; b = lien[b]; c = lien[c]; d = lien[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) { IX[ni++] = a; IX[ni++] = c; IX[ni++] = b; IX[ni++] = b; IX[ni++] = c; IX[ni++] = d; } else { IX[ni++] = a; IX[ni++] = b; IX[ni++] = c; IX[ni++] = b; IX[ni++] = d; IX[ni++] = c; } };
  for (let k = 1; k < P - 1; k++) for (let j = 1; j < H - 1; j++) { let o = k * WH + j * W + 1; for (let i = 1; i < W - 1; i++, o++) { const s = tampon[o] > 128;
    if (s !== tampon[o + 1] > 128) f(o - W - WH, o - WH, o - W, o, !s); if (s !== tampon[o + W] > 128) f(o - 1 - WH, o - 1, o - WH, o, !s); if (s !== tampon[o + WH] > 128) f(o - 1 - W, o - W, o - 1, o, !s); if (ni > 359000) break; } }
  if (!ni) return null; const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.BufferAttribute(PO.slice(0, nv * 4), 4)); g.setAttribute('aN', new THREE.BufferAttribute(NO.slice(0, nv * 4), 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(MO.slice(0, nv * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(IX.slice(0, ni), 1)); return g;
}

// ---------- matière ----------
const matRoche = corps => matiere({
  ombre: true, defines: corps ? { CORPS: 1 } : {}, uniforms: corps ? { uOrig: { value: new THREE.Vector3 } } : {},
  vert: /* glsl */`attribute vec4 aN,aM; varying vec3 vP,vN,vQ; varying vec4 vM; varying vec2 vA; uniform vec3 uOrig;
    void main(){ vec3 l=position.xyz/512.; vec4 p=modelMatrix*vec4(l,1.); vP=p.xyz; vN=mat3(modelMatrix)*aN.xyz; vM=aM; vA=vec2(aN.w,0.);
      #ifdef CORPS
        vQ=l+uOrig;
      #else
        vQ=p.xyz;
      #endif
      gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`varying vec3 vP,vN,vQ; varying vec4 vM; varying vec2 vA;
    vec4 cellules(vec3 p){ vec3 i=floor(p), f=p-i, id=vec3(0.); float d1=9.,d2=9.; for(int z=-1;z<2;z++) for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec3 g=vec3(x,y,z), c=i+g; vec3 h=fract(sin(vec3(dot(c,vec3(12.7,31.1,7.4)),dot(c,vec3(26.9,18.3,24.6)),dot(c,vec3(11.3,27.1,9.2))))*4375.5); vec3 r=g+h*.9-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=h; } else if(d<d2) d2=d; } return vec4(id,sqrt(d2)-sqrt(d1)); }
    void main(){
      float dist=distance(vP,cameraPosition); vec3 V=(cameraPosition-vP)/dist, N=normalize(vN); float ao=vA.x, plat=smoothstep(.55,.80,N.y);
      vec4 big=texture(uBruit,vQ.xz*.0061), moy=texture(uBruit,vQ.xz*.037+vQ.y*.01);
      vec3 dx=dFdx(vQ),dy=dFdy(vQ),c=vec3(.47),d=vec3(0.); float a=.8, pres=(1.-smoothstep(70.,330.,dist))*(1.-uSimple);
      // roche
      if(plat<.999||vM.x>.01){ if(pres>.01) biplan(vQ*.17,dx*.17,dy*.17,N,8.,c,d,a); a=mix(.8,a,min(pres*4.,1.)); c=mix(vec3(.47),c,.25+.45*pres); c*=c;
        if(dist<34.&&uSimple<.5){ vec3 c2,d2; float a2; biplan(vQ*.72,dx*.72,dy*.72,N,8.,c2,d2,a2); float k2=1.-smoothstep(14.,34.,dist); d+=d2*.7*k2; c*=mix(1.,.45+c2.g*1.35,k2); a*=mix(1.,a2,k2*.6); } a=mix(1.,a,.62); }
      vec3 dm=vec3(0.); float loi=smoothstep(26.,110.,dist)*(1.-uSimple); if(loi>.01&&plat<.98){ vec3 c3; float a3; biplan(vQ*.026,dx*.026,dy*.026,N,8.,c3,dm,a3); vec3 c4,d4; float a4=1.; dm*=loi*(1.-smoothstep(500.,1500.,dist)*.5); c*=mix(1.,.42+c3.g*1.45,loi); a*=mix(1.,a3*a3,loi*.85); } // les montagnes gardent leur relief de loin
      vec3 m=normalize(N+d*mix(.25,.95,pres)+dm*1.05);
      float strate=texture(uBruit,vec2(vQ.y*.045+big.r*.35,.37)).r; vec3 roche=c*mix(vec3(.80,.88,1.0),vec3(1.36,1.14,.86),smoothstep(.35,.65,strate))*1.15;
      float cou=texture(uBruit,vec2(vQ.x+vQ.z,vQ.y*.07)*.06).r; roche*=mix(1.,.74,smoothstep(.52,.74,cou)*(1.-plat)*(1.-vM.x));
      vec3 ba,bb2; biomes(vP.xz+(big.rg-.5)*46.+(moy.rg-.5)*9.,ba,bb2);
      { float st=texture(uBruit,vec2(vQ.y*.085+big.r*.22+moy.r*.05,.71)).r, lum=dot(c,vec3(.4)); vec3 can=mix(vec3(.42,.135,.055),mix(vec3(.60,.27,.11),vec3(.70,.46,.27),smoothstep(.55,.72,st)),smoothstep(.36,.52,st))*(.35+lum*1.7); roche=mix(roche,can,ba.y); // grès rayé
        roche=mix(roche,roche*vec3(.20,.18,.19),ba.z); roche=mix(roche,roche*vec3(.80,.94,1.12),ba.x); roche=mix(roche,roche*vec3(.78,.72,1.10),bb2.x*.8); roche=mix(roche,mix(roche*vec3(.75,.80,.68),vec3(.05,.085,.025)*(.4+moy.r*1.3),smoothstep(.35,.6,moy.g+N.y*.35)*.75),bb2.y); roche=mix(roche,(roche*.5+.18)*vec3(1.05,1.0,.90),bb2.z*.7); }
      vec3 terre=mix(vec3(.20),mix(vec3(dot(c,vec3(.33))),c,.5),.62)*vec3(.86,.60,.41); roche=mix(roche,mix(terre,roche*1.15,smoothstep(.42,.58,moy.g*.5+big.g*.5)),vM.x*(1.-vM.y));
      // sol vivant
      vec2 us0=vP.xz/MONDE+.5, us=us0; vec4 et=texture(uEtat,us); float v=smoothstep(.30,.60,plat*1.05+(moy.r-.5)*.55+(big.r-.5)*.3)*(1.-vM.x)*(1.-vM.z)*(1.-vM.w);
      vec3 alb=roche; float mouil=0.;
      if(v>.01){ vec2 q=vQ.xz; vec3 g1=vec3(.36,.44,.20), g2=vec3(.42,.36,.28), gn=vec3(.5,.5,.85);
        if(dist<190.&&uSimple<.5){ g1=textureGrad(uMatC,vec3(q*.34,9.),dx.xz*.34,dy.xz*.34).rgb; g2=textureGrad(uMatC,vec3(q*.17,10.),dx.xz*.17,dy.xz*.17).rgb; gn=textureGrad(uMatN,vec3(q*.34,9.),dx.xz*.34,dy.xz*.34).xyz; }
        float sec=smoothstep(.40,.68,big.r); vec3 herbe=mix(mix(g1*g1,g1*.30,.62)*vec3(.80,.95,.46)*1.25,vec3(.110,.150,.046)*(.6+moy.r*.9),smoothstep(60.,190.,dist)*.75); herbe=mix(herbe,herbe*vec3(1.75,1.30,.75),sec*.6); herbe*=.70+.65*moy.r;
        vec3 te=g2*g2*vec3(1.25,.98,.72)*1.5; float ch=smoothstep(.30,.62,et.r+(moy.g-.5)*.35); vec3 cu=mix(te*.75,vec3(.46,.40,.10)*(.6+g1.g),smoothstep(.5,.62,et.g)); 
        vec3 sab=vec3(.47,.385,.255)*(.7+.6*g2.g); float bb=smoothstep(.35,.6,et.b+(moy.r-.5)*.3);
        herbe=mix(herbe,cu,step(.5,et.g)*.9); herbe=mix(herbe,te,ch); herbe=mix(herbe,sab,bb*(1.-ch)); herbe=mix(herbe,te*.8,smoothstep(.55,.25,plat)*.6);
        float cha=ch*.8+.0; herbe=mix(herbe,vec3(.50,.215,.085)*(.6+.8*g2.g),ba.y*(1.-cha*.5)*smoothstep(.12,.55,ba.y+moy.g*.35)); herbe=mix(herbe,vec3(.040,.036,.038)*(.5+g2.g*1.6),ba.z*(1.-cha*.6)); herbe=mix(herbe,herbe*vec3(.55,.72,.62),bb2.y*.8*(1.-ch)); herbe=mix(herbe,herbe*vec3(.95,.72,1.9)+vec3(.012,.0,.03),bb2.x*.75*(1.-ch));
        alb=mix(roche,herbe,v); m=normalize(mix(m,normalize(N+vec3(gn.x*2.-1.,0.,gn.y*2.-1.)*.85*(1.-smoothstep(40.,130.,dist))),v)); a=mix(a,gn.z,v); }
      // chaleur des impacts récents, glace, cristal, or
      vec3 em=vec3(0.); if(ba.z>.05){ float cl=texture(uBruit,vP.xz*.013+3.1).r, q1=texture(uBruit,vQ.xz*.011+.7).r-.5, q2=texture(uBruit,vQ.zx*.013+.2).r-.5; vec2 w=vec2(q1,q2)*.55; float r1=abs(texture(uBruit,vQ.xz*.016+w+vQ.y*.01).r-.5), r2=abs(texture(uBruit,vQ.zx*.041+w*1.7).r-.5), fx=smoothstep(.030,.004,r1)+.55*smoothstep(.020,.003,r2)*smoothstep(.16,.03,r1), li=smoothstep(.09,.0,r1); float k=smoothstep(.47,.62,cl)*ba.z*smoothstep(.1,.7,N.y)*(.65+.35*sin(uTemps*1.1+cl*40.)); em+=(vec3(3.4,.85,.10)*fx+vec3(.55,.06,.01)*li)*k; }
      float fis=1.-smoothstep(.0,.34,texture(uMatN,vec3(vQ.xz*.09+vQ.y*.07,8.)).z-.35);
      alb*=mix(1.,.16+.25*moy.r,vM.y);
      // traces du monde vivant : cendre et braises, givre, terre mouillée, fond sous l'eau
      vec4 tr=vec4(0.); float sousL=-99.; if(dist<520.){ vec2 ue=us0+.5/1024.; tr=texture(uTrace,ue); vec4 ee=texture(uEau,ue); sousL=ee.x+ee.y; } float bord=(moy.r-.5)*.55+(moy.g-.5)*.25;
      float bru=smoothstep(.18,.50,tr.r+bord*step(.02,tr.r))*smoothstep(.2,.6,N.y), gi=smoothstep(.22,.55,tr.g+bord*step(.02,tr.g)), mo2=smoothstep(.12,.55,tr.b+bord*.5*step(.02,tr.b))*(1.-gi);
      if(bru>.01){ float ce=texture(uBruit,vQ.xz*.19).r; alb=mix(alb,mix(vec3(.018,.016,.015),vec3(.10,.095,.09),smoothstep(.52,.75,ce)),bru*.93); float vf=smoothstep(.80,.97,tr.r), ve=1.-smoothstep(.0,.075,abs(texture(uBruit,vQ.xz*.07+.3).r-.5)); em+=(vec3(3.2,.80,.10)*ve+vec3(1.6,.32,.03)*smoothstep(.55,.75,ce))*vf*(.6+.4*sin(uTemps*7.+vQ.x*1.7+vQ.z*2.1))*bru; }
      for(int i=0;i<6;i++){ float t=uTemps-uImpT[i]; if(t>9.) continue; float e=distance(vP,uImpact[i].xyz)/uImpact[i].w; float k=(1.-smoothstep(.75,1.25,e))*exp(-t*.45); if(k>.004) em+=uImpC[i]*k*(.25+2.2*pow(clamp(1.-a+.15*moy.r,0.,1.),2.)+1.4*fis)*(.7+.3*sin(uTemps*3.+vQ.x*2.+vQ.z)); }
      float gl=max(vM.z,uNeige*smoothstep(.35,.75,N.y+(moy.r-.5)*.3)*.0), poli=gl;
      vec4 ce=vec4(.5,.5,.5,1.); if(max(vM.z,vM.w)>.01){ vec3 qt=vQ+(texture(uBruit,vQ.xz*.05+vQ.y*.04).rgb-.5)*3.2+(moy.gbr-.5)*1.2; ce=cellules(qt*mix(.46,.62,vM.w)*vec3(1.,.62,1.)); ce.w/=.25+1.9*smoothstep(.30,.66,texture(uBruit,vQ.zx*.071+vQ.y*.06).g); m=normalize(mix(m,normalize(N+(ce.xyz-.5)*1.05),max(vM.z,vM.w)*(1.-smoothstep(60.,160.,dist)*.6))); a=mix(a,1.,.8*max(vM.z,vM.w)); } // taillés à facettes, veinés de cassures
      if(vM.z>.01){ float cr=texture(uBruit,vQ.xz*.11+vQ.y*.08).g, pr=texture(uBruit,(vQ-V*.9).xz*.19+(vQ-V*.9).y*.16).r, fe=smoothstep(.055,.0,ce.w); vec3 gc=mix(vec3(.030,.17,.27),vec3(.26,.58,.74),smoothstep(.30,.68,pr)*.65+ce.x*.35); gc=mix(gc,vec3(.80,.91,.97),fe*.42+smoothstep(.45,.85,N.y+(cr-.5)*.7)*.55); alb=mix(alb,gc,vM.z); em+=vec3(.03,.16,.24)*vM.z*(.35+pr*.8)*ambiance(N)+vec3(.10,.42,.60)*vM.z*pow(1.-max(dot(m,V),0.),3.)*.30; }
      if(vM.w>.01){ float pr=texture(uBruit,(vQ-V*.7).xy*.17+(vQ-V*.7).z*.13).g, fe=smoothstep(.050,.0,ce.w); alb=mix(alb,mix(vec3(.050,.018,.13),vec3(.36,.20,.66),pr*.6+ce.y*.4)+fe*vec3(.25,.18,.35),vM.w); em+=vec3(.40,.13,1.15)*vM.w*(.05+pow(1.-max(dot(m,V),0.),3.)*.55+fe*.55+smoothstep(.58,.80,pr)*.40); poli=max(poli,vM.w); }
      float nei=max(uNeige*smoothstep(.30,.72,N.y+(moy.r-.5)*.4),smoothstep(.25,.7,ba.x+(moy.r-.5)*.5)*smoothstep(.34,.66,N.y+(moy.g-.5)*.45)*(1.-vM.z)*(1.-vM.w)*smoothstep(1.,4.,vP.y)); alb=mix(alb,vec3(.66,.71,.79),nei); a=mix(a,1.,nei*.7);
      if(gi>.01){ float cg=texture(uBruit,vQ.xz*.16).g; vec3 vg=mix(vec3(.22,.46,.62),vec3(.74,.86,.95),smoothstep(.1,.6,cg)*.6+.4*moy.r); alb=mix(alb,vg,gi*.88); poli=max(poli,gi*.8); }
      float eau=max((1.-smoothstep(.15,1.1,vP.y+moy.r*.8))*step(vP.y,sousL+1.4),mo2*.85), hum=max(max(eau,uMouille*.62*(1.-v*.55)),poli*.9); alb*=mix(1.,.45,eau)*mix(1.,.74,uMouille);
      float flaq=uMouille*smoothstep(.955,.992,N.y)*smoothstep(.55,.63,moy.g*.6+big.g*.4+uMouille*.05)*step(dist,160.)*(1.-nei)*(1.-gi); if(flaq>.01){ hum=max(hum,flaq); alb*=mix(1.,.55,flaq); vec2 rp=(texture(uBruit,vQ.xz*.5+uTemps*vec2(.10,.07)).ba-.5)*(.03+.16*uOrage); m=normalize(mix(m,normalize(vec3(rp.x,1.,rp.y)),flaq)); } // les flaques gardent le ciel
      float prof=sousL-vP.y; if(prof>.03&&dist<130.){ vec2 q=vP.xz*.115; float t=uTemps*.055; float a1=texture(uBruit,q+vec2(t,t*.6)).g, a2=texture(uBruit,q*1.31-vec2(t*.8,-t*.5)+.37).g; float ca=pow(1.-min(1.,abs(a1-a2)*4.2),5.); alb*=1.+ca*2.6*smoothstep(.03,.4,prof)*exp(-prof*.22)*(1.-smoothstep(70.,130.,dist)); }
      ao*=mix(1.,a,.35+.5*pres);
      float nl=max(dot(m,uSoleil),0.), so=nl>0.?soleilVu(vP,N):0., nv=max(dot(m,V),0.), fr=pow(1.-nv,4.), rug=clamp(mix(mix(.92,.58,smoothstep(.10,.55,c.g))+(moy.r-.5)*.3,.90,v),.35,.95); rug=mix(rug,.20,hum); rug=mix(rug,.42,nei*.6);
      vec3 col=alb*(jourSoleil()*nl*so+ambiance(m)*ao*1.12+lueurs(vP,m)*(.4+.6*a));
      col+=alb*jourSoleil()*(1.-so)*.045*ao;
      float f0=mix(.035,.055,poli); vec3 Rm=reflect(-V,m); Rm.y=abs(Rm.y); col+=(jourSoleil()*so*reflet(m,V,rug)*tranche(nv,f0,rug)*1.5+ciel(Rm)*max(fr*mix(.03,.40,hum),flaq*tranche(nv,.05,.02))*ao+lueurs(vP,Rm)*hum*.30)*a;
      if(nei>.05&&dist<60.){ float ec=step(.985,fract(sin(dot(floor(vQ*21.),vec3(12.9,78.2,37.7)))*43758.5+dot(V,vec3(3.,7.,5.)))); col+=jourSoleil()*so*ec*nei*.5*(1.-dist/60.); } // la neige scintille
      col+=v*alb*jourSoleil()*pow(max(dot(-V,uSoleil),0.),3.)*so*.55; col+=em;
      gl_FragColor=vec4(brume(col,vP),1.); }`,
});

// ---------- tuiles : fines tout près, moyennes autour, blocs de 192 m au loin ----------
const tuiles = [], blocs = [], VIDE = new THREE.BufferGeometry; let scene, mat; VIDE.setAttribute('position', new THREE.BufferAttribute(new Int16Array(4), 4)); VIDE.setIndex([]);
const BC = 4, NB = NCX / BC, T5 = T4 * BC;
class Tuile {
  constructor(i, j, k) { this.i = i; this.j = j; this.k = k; this.x = X0 + (i + .5) * T4; this.y = Y0 + (j + .5) * T4; this.z = X0 + (k + .5) * T4; this.m = [null, null]; this.sale = [true, true]; this.fait = [false, false]; this.pres = false; }
  faire(f) { // f : 0 fin, 1 moyen
    const pas = f ? 2 : 1, n = C / pas, g = mailler(D, NX, NY, NX, this.i * C, this.j * C, this.k * C, n, n, n, pas, f, true); let m = this.m[f];
    if (!m && g) { m = this.m[f] = ombreur(new THREE.Mesh(g, mat), 0); m.name = f ? 'loin' : 'pres'; m.position.set(X0 + this.i * T4, Y0 + this.j * T4, X0 + this.k * T4); m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); }
    else if (m) { if (m.geometry !== VIDE) m.geometry.dispose(); m.geometry = g || VIDE; }
    if (g) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(T4 / 2, T4 / 2, T4 / 2), T4 * .92); if (m) m.visible = !!g; this.sale[f] = false; this.fait[f] = true; this.calques();
  }
  oublier() { for (const f of [0, 1]) { const m = this.m[f]; if (m && m.geometry !== VIDE) { m.geometry.dispose(); m.geometry = VIDE; m.visible = false; } this.sale[f] = true; this.fait[f] = false; } this.pres = false; }
  calques() { const v = this.b.proche, p = v && this.pres && this.fait[0]; if (this.m[0]) this.m[0].layers.mask = p ? VUE | OMB_A | OMB_B : 0; if (this.m[1]) this.m[1].layers.mask = !v ? 0 : p ? REFL : 1 | OMB_A | OMB_B; }
}
class Bloc { // 4×3×4 tuiles vues de loin, d'un seul tenant
  constructor(i, k) { this.i = i; this.k = k; this.x = X0 + (i + .5) * T5; this.z = X0 + (k + .5) * T5; this.t = []; this.proche = false; this.sale = true; this.m = null; this.charge = false; }
  faire() { const g = mailler(D, NX, NY, NX, this.i * BC * C, 0, this.k * BC * C, C, NY / 4, C, 4, 1, true); if (!this.m) { const m = this.m = ombreur(new THREE.Mesh(VIDE, mat), 1); m.name = 'horizon'; m.position.set(X0 + this.i * T5, Y0, X0 + this.k * T5); m.scale.setScalar(4); m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); } const m = this.m; if (m.geometry !== VIDE) m.geometry.dispose(); m.geometry = g || VIDE; if (g) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(24, 18, 24), 42); this.sale = false; m.visible = !!g && !this.proche; }
}
export const etatRelief = { portee: 100, moyen: 250, neuf: false };
const V = new THREE.Vector3, liste = [];
export function majTuiles(cam, budget = 5) {
  const t0 = performance.now(), o = file[0]; liste.length = 0; if (o) o.t0 ||= t0; const enCours = o && t0 - o.t0 < 350 ? t => (t.i + 1) * C >= o.x0 - 4 && t.i * C <= o.x1 + 4 && (t.k + 1) * C >= o.z0 - 4 && t.k * C <= o.z1 + 4 : () => false; // un endroit encore en train de changer attend d'être fini : on ne le redessine qu'une fois
  for (const b of blocs) { const d = b.d = Math.hypot(Math.max(0, Math.abs(cam.x - b.x) - T5 / 2), Math.max(0, Math.abs(cam.z - b.z) - T5 / 2)); if (b.sale && !(b.proche && b.m && o)) liste.push([b, 2, d + (b.proche ? 900 : b.m ? 40 : -50)]);
    const veut = d < etatRelief.moyen + (b.proche ? 45 : 0); if (!veut) { if (b.proche) { b.proche = false; if (b.m) b.m.visible = b.m.geometry !== VIDE; for (const t of b.t) t.calques(); } if (b.charge && d > etatRelief.moyen + 190) { b.charge = false; for (const t of b.t) t.oublier(); } continue; }
    b.charge = true; let pret = true; for (const t of b.t) { const e = Math.max(0, Math.hypot(t.x - cam.x, t.y - cam.y, t.z - cam.z) - T4 * .7), p = e < etatRelief.portee + (t.pres ? 14 : 0); if (p !== t.pres) { t.pres = p; t.calques(); } const att = (t.sale[0] || t.sale[1]) && enCours(t); if (t.sale[1] && !(att && t.fait[1])) { liste.push([t, 1, e + (p && t.fait[1] ? 60 : 0)]); if (!t.fait[1]) pret = false; } if (p && t.sale[0] && !(att && t.fait[0])) liste.push([t, 0, e - (t.fait[0] ? 40 : 0)]); }
    if (pret && !b.proche) { b.proche = true; if (b.m) b.m.visible = false; for (const t of b.t) t.calques(); etatRelief.neuf = true; } }
  if (!liste.length) return 0; liste.sort((a, b) => a[2] - b[2]); let n = 0;
  for (const [t, f] of liste) { t.faire(f); n++; etatRelief.neuf = true; if (performance.now() - t0 > budget) break; } return liste.length - n;
}
const salir = (x0, y0, z0, x1, y1, z1) => { const a = v => serre(v / C | 0, 0, NCX - 1), b = v => serre(v / C | 0, 0, NCY - 1); for (let k = a(z0 - 4); k <= a(z1 + 4); k++) for (let i = a(x0 - 4); i <= a(x1 + 4); i++) { blocs[(k / BC | 0) * NB + (i / BC | 0)].sale = true; for (let j = b(y0 - 3); j <= b(y1 + 3); j++) { const t = tuiles[(j * NCX + k) * NCX + i]; t.sale[0] = t.sale[1] = true; } } };
// avant d'abîmer un cube de 32 cellules, on en garde copie : l'île se répare sans tout garder en double
const copies = new Map;
function garder(x0, y0, z0, x1, y1, z1) { const a = (v, m) => serre(v / C | 0, 0, m); for (let j = a(y0, NCY - 1); j <= a(y1, NCY - 1); j++) for (let k = a(z0, NCX - 1); k <= a(z1, NCX - 1); k++) for (let i = a(x0, NCX - 1); i <= a(x1, NCX - 1); i++) { const c = (j * NCX + k) * NCX + i; if (copies.has(c)) continue; const S = new Uint8Array(C * C * C); let o = 0; for (let y = j * C; y < j * C + C; y++) for (let z = k * C; z < k * C + C; z++) { const q = y * N2 + z * NX + i * C; S.set(D.subarray(q, q + C), o); o += C; } copies.set(c, S); } }
function colonnes(x0, z0, x1, z1) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { let q = (NY - 1) * N2 + z * NX + x, h = -99; for (let y = NY - 1; y > 0; y--, q -= N2) if (D[q - N2] > 128 && D[q] <= 128) { h = Y0 + (y - 1 + (D[q - N2] - 128) / (D[q - N2] - D[q])) * VX; break; } if (h < -13) h = Math.max(h, fondEn(X0 + x * VX, X0 + z * VX)); const Q = z * NX + x, L = liquide.P; if (L && h > haut[Q]) L[Q] = Math.max(0, L[Q] - (h - haut[Q])); haut[Q] = h; } liquide.eveil?.(x0, z0, x1, z1); salirCarte(x0, z0, x1, z1); }

// ---------- modifier la matière ----------
const file = []; export const evts = { creuse: null, chute: null }; let guet = null;
// f(x,y,z) en mètres : positif dedans. mode 0 creuse, 1 ajoute. Les gros volumes s'étalent sur plusieurs images.
export function modifier(x0, y0, z0, x1, y1, z1, f, mode, nature, fini) {
  const a = v => serre(Math.floor(vers(v)), 1, NX - 2), b = v => serre(Math.floor(versY(v)), 1, NY - 2), o = { x0: a(x0), x1: a(x1) + 1, y0: b(y0), y1: b(y1) + 1, z0: a(z0), z1: a(z1) + 1, f, mode, nature, fini, vol: 0 }; o.z = o.z0; file.push(o); return o;
}
export function majMatiere(budget = 260000) {
  const t0 = performance.now(), tout = budget > 1e8; // au plus 3,5 ms par image : un gros trou s'étale sur quelques images de plus, sans à-coup
  while (file.length && budget > 0 && (tout || performance.now() - t0 < 3.5)) { const o = file[0], w = o.x1 - o.x0 + 1, h = o.y1 - o.y0 + 1, zf = Math.min(o.z1, o.z + Math.max(0, (tout ? 1e9 : Math.min(budget, 30000)) / (w * h) | 0)), za = o.z; budget -= w * h * (zf - za + 1); garder(o.x0, o.y0, za, o.x1, o.y1, zf);
    for (let z = za; z <= zf; z++) { const wz = X0 + z * VX; for (let y = o.y0; y <= o.y1; y++) { const wy = Y0 + y * VX; let q = y * N2 + z * NX + o.x0; for (let x = o.x0; x <= o.x1; x++, q++) { const d = o.f(X0 + x * VX, wy, wz); if (d < -6) continue; const v = D[q];
      if (o.mode === 0) { const n = 128 - d * (32 / VX); if (n < v) { const m = n < 0 ? 0 : n; D[q] = m; if (v > 128 && m <= 128) o.vol++; } if (d > -3.2) alt[(y >> 1) * AX * AX + (z >> 1) * AX + (x >> 1)] = o.nature; }
      else { const n = 128 + d * (32 / VX); if (n > v) { D[q] = n > 255 ? 255 : n; if (v <= 128 && n > 128) o.vol++; if (d > -1.6) alt[(y >> 1) * AX * AX + (z >> 1) * AX + (x >> 1)] = o.nature; } } } } }
    if (za === o.z0 && Y0 + o.y0 * VX < -9) sculpter(X0 + o.x0 * VX, X0 + o.z0 * VX, X0 + o.x1 * VX, X0 + o.z1 * VX, o.f, o.mode);
    colonnes(o.x0, za, o.x1, zf); salir(o.x0, o.y0, za, o.x1, o.y1, zf); if (o.nature !== 0 || o.mode) brulerSol(o, za, zf);
    if (zf >= o.z1) { file.shift(); o.fini?.(o.vol * VX ** 3); if (o.mode === 0) guet = { t: .12, o: guet ? { x0: Math.min(guet.o.x0, o.x0), x1: Math.max(guet.o.x1, o.x1), y0: Math.min(guet.o.y0, o.y0), y1: Math.max(guet.o.y1, o.y1), z0: Math.min(guet.o.z0, o.z0), z1: Math.max(guet.o.z1, o.z1) } : o }; } else o.z = zf + 1; }
  return file.length;
}
function brulerSol(o, za, zf) { for (let z = za; z <= zf; z++) for (let x = o.x0; x <= o.x1; x++) { const h = haut[z * NX + x], y = serre((h - .6 - Y0) / VX | 0, 0, NY - 1); if (o.nature && o.f(X0 + x * VX, h, X0 + z * VX) > -2.2 && alt[(y >> 1) * AX * AX + (z >> 1) * AX + (x >> 1)]) etat[(z * NX + x) * 4 + 3] = 0; } cEtat.marquer(o.x0, za, o.x1, zf); }
const bruitD = (x, y, z) => Math.sin(x * .9 + z * .37) * Math.sin(y * .8 + x * .21) * .5 + Math.sin(z * 1.3 + y * .5) * Math.sin(x * .47 - z * .61) * .5;
export const creuser = (x, y, z, r, nature = BRUT, fini) => { const e = Math.min(r * .16, 2.6); return modifier(x - r - 5, y - r - 5, z - r - 5, x + r + 5, y + r + 5, z + r + 5, (a, b, c) => r - Math.hypot(a - x, (b - y) * 1.12, c - z) + bruitD(a, b, c) * e, 0, nature, fini); };
export const boule = (x, y, z, r, nature = BRUT, fini) => { const e = Math.min(r * .2, 2); return modifier(x - r - 5, y - r - 5, z - r - 5, x + r + 5, y + r + 5, z + r + 5, (a, b, c) => r - Math.hypot(a - x, b - y, c - z) + bruitD(a, b, c) * e, 1, nature, fini); };

// ---------- blocs détachés : ils tombent, ou obéissent à un sort ----------
export const corps = [];
class Corps { // un morceau du monde devenu objet
  constructor(S, sx, sy, sz, ox, oy, oz, nb) {
    const c = [sx * VX / 2, sy * VX / 2, sz * VX / 2]; this.s = S; this.dim = [sx, sy, sz]; this.nb = nb; this.r = Math.cbrt(nb * VX ** 3 / 4.19) + .5; this.p = new THREE.Vector3(X0 + ox * VX + c[0], Y0 + oy * VX + c[1], X0 + oz * VX + c[2]); this.v = new THREE.Vector3; this.w = new THREE.Vector3; this.q = new THREE.Quaternion; this.g = new THREE.Group; this.age = 0; this.libre = true;
    const pts = []; for (let z = 0; z < sz; z += 32) for (let y = 0; y < sy; y += 32) for (let x = 0; x < sx; x += 32) { const nx = Math.min(32, sx - x), ny = Math.min(32, sy - y), nz = Math.min(32, sz - z), g = mailler(S, sx, sy, sz, x, y, z, nx, ny, nz, 1, 0, false, BRUT); if (!g) continue; const M = matRoche(true); M.uniforms.uOrig.value.set(X0 + (ox + x) * VX, Y0 + (oy + y) * VX, X0 + (oz + z) * VX); if (M.userData.ombre) M.userData.ombre.uniforms = M.uniforms;
      const m = ombreur(new THREE.Mesh(g, M), 1 | OMB_A | OMB_B); m.position.set(x * VX - c[0], y * VX - c[1], z * VX - c[2]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(24, 24, 24), 44); this.g.add(m); const a = g.attributes.position.array; for (let i = 0; i < 10; i++) { const k = (Math.random() * a.length / 4 | 0) * 4; pts.push(new THREE.Vector3(a[k] / 512 + m.position.x, a[k + 1] / 512 + m.position.y, a[k + 2] / 512 + m.position.z)); } }
    this.pts = pts; scene.add(this.g); this.g.position.copy(this.p); corps.push(this);
  }
  maj(dt) { this.age += dt; if (this.libre) { this.v.y -= 22 * dt; this.p.addScaledVector(this.v, dt); const w = this.w.length(); if (w > 1e-4) this.q.premultiply(Q.setFromAxisAngle(V.copy(this.w).multiplyScalar(1 / w), w * dt)); } this.g.position.copy(this.p); this.g.quaternion.copy(this.q);
    if (this.libre && this.age > .12) for (const o of this.pts) { V.copy(o).applyQuaternion(this.q).add(this.p); if (V.y < -6 || dens(V.x, V.y, V.z) < -.35) return this.choc?.(V) ?? evts.chute?.(this, V.clone()); } if (this.age > 25) this.finir(); }
  finir() { if (this.mort) return; this.mort = true; scene.remove(this.g); for (const m of this.g.children) { m.geometry.dispose(); const i = OMB.findIndex(o => o.m === m); if (i >= 0) OMB.splice(i, 1); } const i = corps.indexOf(this); if (i >= 0) corps.splice(i, 1); }
}
import { OMBREURS as OMB } from './commun.js';
const Q = new THREE.Quaternion;
export function arracher(x, y, z, r) { // emporte une boule de décor, irrégulière
  const a = v => serre(Math.floor(vers(v)), 2, NX - 3), b = v => serre(Math.floor(versY(v)), 2, NY - 2), x0 = a(x - r - 3), x1 = a(x + r + 3), y0 = b(y - r - 3), y1 = b(y + r + 3), z0 = a(z - r - 3), z1 = a(z + r + 3), sx = x1 - x0 + 1, sy = y1 - y0 + 1, sz = z1 - z0 + 1, S = new Uint8Array(sx * sy * sz); let nb = 0;
  for (let k = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const X = X0 + (x0 + i) * VX, Y = Y0 + (y0 + j) * VX, Z = X0 + (z0 + k) * VX, d = r - Math.hypot(X - x, Y - y, Z - z) + bruitD(X, Y, Z) * r * .16, v = Math.min(D[(y0 + j) * N2 + (z0 + k) * NX + x0 + i], 128 + d * (32 / VX)); if (i && j && k && i < sx - 1 && j < sy - 1 && k < sz - 1 && v > 0) { S[j * sx * sz + k * sx + i] = v; if (v > 128) nb++; } }
  if (nb < 12) return null; creuser(x, y, z, r * 1.02, BRUT); majMatiere(1e9); return new Corps(S, sx, sy, sz, x0, y0, z0, nb);
}
const G = 3, GX = Math.ceil(NX / G), GY = NY / G, marque = new Int32Array(GX * GX * GY); let tampon2 = 1; export const ancres = MONDE.ancres.map(a => ({ x: a[0], y: a[1], z: a[2], r: a[3], vie: 1 }));
const pleinG = (i, j, k) => D[Math.min(NY - 1, j * G + 1) * N2 + Math.min(NX - 1, k * G + 1) * NX + Math.min(NX - 1, i * G + 1)] > 128;
function effondrer(o) { // les morceaux que plus rien ne porte se décrochent
  const caisse = new Set; for (const a of ancres) if (a.vie > 0) for (let e = -1; e < 2; e++) caisse.add((Math.floor(versY(a.y) / G) + e) * GX * GX + Math.floor(vers(a.z) / G) * GX + Math.floor(vers(a.x) / G));
  tampon2 += 2; const vu = tampon2, porte = tampon2 + 1; let n = 0; const e = v => serre(v / G | 0, 0, GX - 1);
  for (let j = Math.max(1, (o.y0 / G | 0) - 1); j <= Math.min(GY - 1, (o.y1 / G | 0) + 1); j++) for (let k = e(o.z0 - G); k <= e(o.z1 + G); k++) for (let i = e(o.x0 - G); i <= e(o.x1 + G); i++) { const c0 = j * GX * GX + k * GX + i; if (marque[c0] >= vu || !pleinG(i, j, k)) continue;
    const pile = [c0], lot = []; marque[c0] = vu; let ok = false; while (pile.length) { const c = pile.pop(), y = c / (GX * GX) | 0, z = (c / GX | 0) % GX, x = c % GX; lot.push(c); if (y <= 1 || caisse.has(c) || lot.length > 26000) { ok = true; break; }
      const t = (X, Y, Z) => { if (X < 0 || Z < 0 || X >= GX || Z >= GX || Y >= GY) return; const q = Y * GX * GX + Z * GX + X; if (marque[q] === porte) { ok = true; return; } if (marque[q] === vu || !pleinG(X, Y, Z)) return; marque[q] = vu; pile.push(q); }; t(x, y + 1, z); t(x + 1, y, z); t(x - 1, y, z); t(x, y, z + 1); t(x, y, z - 1); t(x, y - 1, z); if (ok) break; }
    if (ok) { for (const c of lot) marque[c] = porte; for (const c of pile) marque[c] = porte; continue; }
    if (lot.length < 2 || ++n > 5) { if (lot.length < 2) continue; } detacher(lot); }
}
function detacher(lot) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = 0, y1 = 0, z1 = 0; for (const c of lot) { const y = c / (GX * GX) | 0, z = (c / GX | 0) % GX, x = c % GX; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const ox = Math.max(1, x0 * G - 2), oy = Math.max(1, y0 * G - 2), oz = Math.max(1, z0 * G - 2), sx = Math.min(NX - 2, x1 * G + 4) - ox + 1, sy = Math.min(NY - 1, y1 * G + 4) - oy + 1, sz = Math.min(NX - 2, z1 * G + 4) - oz + 1, S = new Uint8Array(sx * sy * sz), pres = new Uint8Array(sx * sy * sz); let nb = 0;
  for (const c of lot) { const Y = (c / (GX * GX) | 0) * G, Z = ((c / GX | 0) % GX) * G, X = (c % GX) * G; for (let j = -1; j < 4; j++) for (let k = -1; k < 4; k++) for (let i = -1; i < 4; i++) { const a = X + i - ox, b = Y + j - oy, d = Z + k - oz; if (a > 0 && b > 0 && d > 0 && a < sx - 1 && b < sy - 1 && d < sz - 1) pres[b * sx * sz + d * sx + a] = 1; } }
  garder(ox, oy, oz, ox + sx, oy + sy, oz + sz); for (let j = 0; j < sy; j++) for (let k = 0; k < sz; k++) for (let i = 0; i < sx; i++) { const q = j * sx * sz + k * sx + i; if (!pres[q]) continue; const w = (oy + j) * N2 + (oz + k) * NX + ox + i; S[q] = D[w]; if (D[w] > 128) nb++; D[w] = 0; }
  colonnes(ox, oz, ox + sx - 1, oz + sz - 1); salir(ox, oy, oz, ox + sx, oy + sy, oz + sz); if (nb < 10) return; const b = new Corps(S, sx, sy, sz, ox, oy, oz, nb); b.w.set((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5).multiplyScalar(6 / (b.r + 3)); b.v.y = -1; return b; }
export function majCorps(dt) { for (const b of [...corps]) b.maj(dt); if (guet && !file.length && (guet.t -= dt) < 0) { const o = guet.o; guet = null; effondrer(o); } }

// ---------- cartes de surface ----------
const MT = new Uint16Array(N2 * 2), OH = new Float32Array(N2), demi = THREE.DataUtils.toHalfFloat; let tMap = 0, rang = -1;
const aire = { a0: 0, a1: 0, b0: 0, b1: 0, g: 1, h: 0 };
export function majCartes(force) { // l'ombre portée court dans l'axe du soleil, ligne après ligne : on part de ce qui a changé et on s'arrête quand plus rien ne bouge
  const sx = SOLEIL.x, sz = SOLEIL.z, m = Math.max(Math.abs(sx), Math.abs(sz)), px = sx / m, pz = sz / m, ta = SOLEIL.y / m * VX, enZ = Math.abs(sz) >= Math.abs(sx), A = aire, inv = enZ ? pz >= 0 : px >= 0;
  if (force) { rang = -1; mapSale = true; }
  if (rang < 0) { if (!mapSale || (!force && performance.now() - tMap < 160)) return; tMap = performance.now(); mapSale = false; const M = NX - 1, Z = zoneS, a0 = serre(enZ ? Z.z0 : Z.x0, 0, M), a1 = serre(enZ ? Z.z1 : Z.x1, 0, M); if (force) Object.assign(A, { a0: 0, a1: M, b0: 0, b1: M }); else Object.assign(A, { a0: inv ? M - a1 : a0, a1: inv ? M - a0 : a1, b0: serre(enZ ? Z.x0 : Z.z0, 0, M), b1: serre(enZ ? Z.x1 : Z.z1, 0, M) }); A.g = A.b1; A.h = A.b0; rang = A.a0; }
  let budget = force ? 1e12 : 45000, a = rang;
  for (; a < NX && budget > 0; a++) { const dans = a <= A.a1, r0 = Math.max(0, Math.min(dans ? A.b0 : NX, A.g - 2)), r1 = Math.min(NX - 1, Math.max(dans ? A.b1 : -1, A.h + 2)); if (r1 < r0 || !dans && A.h < A.g) { a = NX; break; } budget -= r1 - r0 + 8; let g = NX, d = -1;
    for (let b = r0; b <= r1; b++) { const z = enZ ? (inv ? NX - 1 - a : a) : b, x = enZ ? b : (inv ? NX - 1 - a : a), q = z * NX + x, fx = x + px, fz = z + pz, X = Math.floor(fx), Z = Math.floor(fz); let s = -30; if (X >= 0 && Z >= 0 && X < NX - 1 && Z < NX - 1) { const u = enZ ? fx - X : fz - Z, k = Z * NX + X, k2 = enZ ? k + 1 : k + NX; s = (Math.max(OH[k], haut[k]) * (1 - u) + Math.max(OH[k2], haut[k2]) * u) - ta; }
      if (Math.abs(s - OH[q]) > .004) { if (b < g) g = b; if (b > d) d = b; } else if (!dans) continue; OH[q] = s; MT[q * 2] = demi(haut[q]); MT[q * 2 + 1] = demi(s); }
    if (dans) { g = Math.min(g, A.b0); d = Math.max(d, A.b1); } A.g = g; A.h = d; if (d >= g) { const l = inv ? NX - 1 - a : a; if (enZ) cMap.marquer(g, l, d, l); else cMap.marquer(l, g, l, d); } }
  rang = a >= NX ? -1 : a; }
export const etatSol = () => etat; export const salirEtat = (x0 = 0, z0 = 0, x1 = NX, z1 = NX) => cEtat.marquer(x0, z0, x1, z1);
export const envoyerCartes = (r, cam) => { const x = (cam.x - X0) / VX, z = (cam.z - X0) / VX; cMap.envoyer(r, 24, x, z); cEtat.envoyer(r, 12, x, z); };
export let sol0 = null; // carte du sol d'origine
const image = src => new Promise((ok, ko) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => ko(Error('image absente : ' + src)); i.src = src; });
const teindre = () => { for (const [x, y, z, r, n] of MONDE.natures) { const e = v => (v - X0) / VX / 2, f = v => (v - Y0) / VX / 2, R = r / VX / 2; for (let j = Math.max(0, f(y) - R | 0); j <= Math.min(AY - 1, f(y) + R); j++) for (let k = Math.max(0, e(z) - R | 0); k <= Math.min(AX - 1, e(z) + R); k++) for (let i = Math.max(0, e(x) - R | 0); i <= Math.min(AX - 1, e(x) + R); i++) if (Math.hypot(i - e(x), j - f(y), k - e(z)) < R + .5) alt[j * AX * AX + k * AX + i] = n; } };
function crateres() { // un bassin pour chaque lac de lave, au niveau du bord le plus bas
  const col = (x, z) => { const q = (vers(z) | 0) * NX + (vers(x) | 0); for (let y = NY - 2; y > 0; y--) if (D[y * N2 + q] > 128) return Y0 + y * VX; return 0; };
  for (const l of MONDE.laves) { const [x, , z, r] = l, R = r * 1.5; let m = 1e9; for (let i = 0; i < 24; i++) m = Math.min(m, col(x + Math.cos(i * .2618) * R * 1.1, z + Math.sin(i * .2618) * R * 1.1)); l[1] = m - .9; const cy = l[1] + R * .55, q = Math.hypot(R, R * .55), n = Math.ceil(q / VX) + 2, i0 = vers(x) | 0, k0 = vers(z) | 0, j0 = (cy - Y0) / VX | 0;
    for (let j = Math.max(1, j0 - n); j <= Math.min(NY - 1, j0 + n); j++) for (let k = k0 - n; k <= k0 + n; k++) for (let i = i0 - n; i <= i0 + n; i++) { const X = X0 + i * VX, Z = X0 + k * VX, d = q - Math.hypot(X - x, (Y0 + j * VX - cy), Z - z) + Math.sin(X * .7) * Math.sin(Z * .8) * .7; if (d < -4) continue; const o = j * N2 + k * NX + i, v = serre(128 - d / VX * 32, 0, 255); if (v < D[o]) D[o] = v; } } }
function ouvrirMer() { // là où il n'y avait qu'une dalle plate, on retire les cellules : le fond de la mer prend la suite
  const S = -13.4; modeler(haut, NX, VX, X0, S); for (let k = 0; k < NX; k++) for (let i = 0; i < NX; i++) { const q = k * NX + i; if (haut[q] >= S) continue; const x = X0 + i * VX, z = X0 + k * VX; if (rive(x, z) > 3.5) for (let y = 0, o = q; y < 5; y++, o += N2) D[o] = 0; haut[q] = Math.max(haut[q] < -13.9 ? -99 : haut[q], fondEn(x, z)); } }
export async function charger(sc, souffle) {
  scene = sc; mat = matRoche(false); { const c = document.createElement('canvas'); c.width = 4096; c.height = 512; const g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }), ims = [0, 1, 2, 3].map(q => image(`img/monde${q}.webp`));
    for (let q = 0; q < 4; q++) { const im = await ims[q], ox = q % 2 * 512, oz = (q >> 1) * 512; for (let l = 0; l < 4; l++) { g.drawImage(im, 0, -l * 512); const d = g.getImageData(0, 0, 4096, 512).data; for (let t = 0; t < 8; t++) for (let h = 0; h < 3; h++) { const s = (l * 8 + t) * 3 + h; for (let z = 0; z < 512; z++) { let o = s * N2 + (oz + z) * NX + ox, p = (z * 4096 + t * 512) * 4 + h; for (let x = 0; x < 512; x++, p += 4) D[o++] = d[p]; } } await souffle(); } } c.width = 1; }
  const lireImage = async (src, w, h) => { const im = await image(src), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return new Uint8Array(g.getImageData(0, 0, w, h).data.buffer); };
  etat = await lireImage('img/sol.webp', NX, NX); sol0 = etat.slice(); biome = await lireImage('img/biome.webp', 512, 256); const tb = new THREE.DataTexture(biome, 512, 256); tb.minFilter = tb.magFilter = THREE.LinearFilter; tb.needsUpdate = true; U.uBiome.value = tb;
  mapTex = new THREE.DataTexture(MT, NX, NX, THREE.RGFormat, THREE.HalfFloatType); mapTex.minFilter = mapTex.magFilter = THREE.LinearFilter; U.uMap.value = mapTex; etatTex = new THREE.DataTexture(etat, NX, NX); etatTex.minFilter = etatTex.magFilter = THREE.LinearFilter; U.uEtat.value = etatTex; etatTex.needsUpdate = mapTex.needsUpdate = true; cMap = new Carreaux(mapTex, MT, NX, 32, 'hf2'); cEtat = new Carreaux(etatTex, etat, NX, 32, 'ub4');
  crateres(); haut.fill(-99); for (let y = NY - 1; y > 0; y--) { const o = y * N2, b = o - N2, h = Y0 + (y - 1) * VX; for (let q = 0; q < N2; q++) { const v = D[b + q]; if (v > 128 && haut[q] === -99 && D[o + q] <= 128) haut[q] = h + (v - 128) / (v - D[o + q]) * VX; } if (y % 16 === 0) await souffle(); } ouvrirMer(); await souffle();
  teindre(); mapSale = true; majCartes(true); await souffle(); for (let k = 0; k < NB; k++) for (let i = 0; i < NB; i++) blocs.push(new Bloc(i, k)); for (let j = 0; j < NCY; j++) for (let k = 0; k < NCX; k++) for (let i = 0; i < NCX; i++) { const t = new Tuile(i, j, k), b = blocs[(k / BC | 0) * NB + (i / BC | 0)]; t.b = b; b.t.push(t); tuiles.push(t); }
  for (let i = 0; i < blocs.length; i++) { blocs[i].faire(); if (i % 4 === 3) await souffle(); }
}
let biome; const RG = ['givre', 'canyon', 'volcan', 'cristal', 'foret', 'lagune'];
export function region(x, z) { const i = serre((x - X0) / (NX * VX) * 256 | 0, 0, 255), k = serre((z - X0) / (NX * VX) * 256 | 0, 0, 255), p = (k * 512 + i) * 4; let m = 'valbrume', v = 110; for (let c = 0; c < 6; c++) { const w = biome[p + (c > 2 ? 1024 : 0) + c % 3]; if (w > v) { v = w; m = RG[c]; } } if (m === 'valbrume') { const [cx, cz, r] = MONDE.regions.celeste; if (Math.hypot(x - cx, z - cz) < r * .85) m = 'celeste'; } return m; }
export function refaire() { // la carte redevient neuve
  for (const [c, S] of copies) { const i = c % NCX, k = (c / NCX | 0) % NCX, j = c / (NCX * NCX) | 0; let o = 0; for (let y = j * C; y < j * C + C; y++) for (let z = k * C; z < k * C + C; z++) { D.set(S.subarray(o, o + C), y * N2 + z * NX + i * C); o += C; } } const l = [...copies.keys()]; copies.clear();
  refaireFond(); alt.fill(0); teindre(); file.length = 0; guet = null; for (const b of [...corps]) b.finir(); for (const a of ancres) a.vie = 1; etat.set(sol0); cEtat.marquer(0, 0, NX, NX); apres = () => liquide.raz?.(); for (const c of l) { const i = c % NCX * C, k = (c / NCX | 0) % NCX * C, j = (c / (NCX * NCX) | 0) * C; colonnes(i, k, i + C - 1, k + C - 1); salir(i, j, k, i + C, j + C, k + C); } apres(); }
let apres = null;
export function echantillon() { const S = new Uint8Array(512); for (const i of [219, 220, 227, 228, 283, 284, 291, 292]) S[i] = 255; const c = new Corps(S, 8, 8, 8, 200, 90, 200, 8); c.libre = false; return () => c.finir(); }
export const triTuiles = () => tuiles;
