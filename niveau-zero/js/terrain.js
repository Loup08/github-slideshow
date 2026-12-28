// L'île est pleine : un champ de distance de 1024×96×1024 cellules. Tout s'y creuse, s'y bâtit, s'y arrache et s'y effondre.
import { hy2, hy3 } from './calc.js';
import { X as QUI, sous } from './mages.js';
import * as THREE from '../lib/three.module.min.js';
import { PORTEE, SOLS, TAILLE, SOLEIL, U, matiere, serre, ombreur, VUE, REFL, OMB_A, OMB_B, Carreaux, trame } from './commun.js';
import MONDE from './lieu.js';
import { COMBAT } from './quel.js';
import * as HT from './monde2.js';
import { REFLET } from './ciel.js';
import { mailler } from './mailler.js';
import { Convoi } from './convoi.js';
import * as Pn from './pluie-plan.js';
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

// ---------- maillage : dans la page quand ça presse, sinon chez des ouvriers à côté ----------
const ALT = { d: alt, x: 0, y: 0, z: 0, sx: AX, sy: AY, sz: AX };
function forme(r) { if (!r) return null; const g = new THREE.BufferGeometry; g.setAttribute('aP', new THREE.BufferAttribute(r.p, 4, true)); g.setAttribute('aN', new THREE.BufferAttribute(r.n, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(r.m, 4, true)); g.setIndex(new THREE.BufferAttribute(r.i, 1)); return g; }
const ouvriers = [], voyages = new Map; let numero = 0; export const chantier = { max: 0, enCours: 0 };
export function embaucher(nb = 2) { for (let i = 0; i < nb; i++) try { const w = new Worker(new URL('./ouvrier.js', import.meta.url), { type: 'module' }); w.n = 0; // s'il ne répond pas, la page fait tout elle-même, comme avant
  w.onmessage = ({ data: o }) => { if (o.pret) { ouvriers.push(w); chantier.max += 2; return; } if (o.rendu) for (const b of o.rendu) if (reserve.length < 16) reserve.push(b); const v = voyages.get(o.id); voyages.delete(o.id); w.n--; chantier.enCours--; v?.(o.g); };
  w.onerror = () => { chantier.enCours -= w.n; w.n = 0; for (const b of blocs) { if (b.part) { b.part = false; b.sale = true; } for (const t of b.t) for (const f of [0, 1]) if (t.part[f]) { t.part[f] = false; t.sale[f] = true; } } const k = ouvriers.indexOf(w); if (k >= 0) { ouvriers.splice(k, 1); chantier.max -= 2; } w.terminate(); }; w.postMessage({ pret: 1 }); } catch { return; } }
let D4 = null, alt2 = null; const reserve = []; function prendre(n) { for (let i = reserve.length - 1; i >= 0; i--) if (reserve[i].byteLength >= n && reserve[i].byteLength < n * 1.6 + 4096) return new Uint8Array(reserve.splice(i, 1)[0], 0, n); return new Uint8Array(Math.ceil(n * .2875) * 4).subarray(0, n); } // les copies resservent : moins de ménage pour la mémoire, moins d'à-coups
function confier(ox, oy, oz, nx, ny, nz, pas, marge, leger, suite) { // il ne reçoit que son coin de roche, avec de quoi voir autour
  const w = ouvriers.reduce((a, b) => b.n < a.n ? b : a), b = (1 + marge) * pas + 6, lo = (v, d) => Math.max(0, v - d) & ~3, x0 = lo(ox, b), y0 = lo(oy, b), z0 = lo(oz, b), hi = (v, n, m) => Math.min(m, (v + n * pas + b + 3) & ~3), x1 = hi(ox, nx, NX), y1 = Math.min(NY, hi(oy, ny, NY) + 8), z1 = hi(oz, nz, NX), sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, B = prendre(sx * sy * sz), ax = sx >> 1, ay = sy >> 1, az = sz >> 1, A = prendre(ax * ay * az); let o = 0;
  const Dm = D4 ||= new Uint32Array(D.buffer), Bm = new Uint32Array(B.buffer, 0, B.length >> 2), am = alt2 ||= new Uint16Array(alt.buffer), Am = new Uint16Array(A.buffer, 0, A.length >> 1), sm = sx >> 2, xm = ax >> 1; // quatre cellules à la fois : tout est calé sur des multiples de quatre
  for (let y = y0; y < y1; y++) for (let z = z0, q = (y * N2 + z0 * NX + x0) >> 2; z < z1; z++, q += NX >> 2) for (let i = 0; i < sm; i++) Bm[o++] = Dm[q + i]; o = 0; for (let y = 0; y < ay; y++) for (let z = 0, q = (((y0 >> 1) + y) * AX * AX + (z0 >> 1) * AX + (x0 >> 1)) >> 1; z < az; z++, q += AX >> 1) for (let i = 0; i < xm; i++) Am[o++] = am[q + i];
  const id = ++numero; voyages.set(id, suite); w.n++; chantier.enCours++; w.postMessage({ id, D: B, a: [sx, sy, sz, ox - x0, oy - y0, oz - z0, nx, ny, nz, pas, marge, true, 0], al: { d: A, x: 0, y: 0, z: 0, sx: ax, sy: ay, sz: az }, leger }, [B.buffer, A.buffer]); }

// ---------- matière ----------
// Haute-Tension : rues, trottoirs, dalles, pistes et grandes routes. Tout est tracé par le calcul, donc net de près.
const SOL_HT = /* glsl */`
      vec3 emHT=vec3(0.); vec2 ndHT=vec2(0.); float maHT=0.,rugHT=.8; { vec4 pl=texture(uPlan,us0+.5/1024.); float ty=floor(texelFetch(uPlan,ivec2(us0*1024.+.5),0).b*255./32.+.5), rd=pl.r*32.; float w=smoothstep(.86,.95,N.y)*(1.-vM.x)*(1.-vM.z)*(1.-vM.w); vec2 q=vP.xz; vec3 A=vec3(.3), nn=vec3(0.,0.,1.); float R=.8, on=0., fw=dist*.0014+.004, pul=uTempsM*.55; vec2 dq=dx.xz, eq=dy.xz;
        #define TX(k,l) textureGrad(uTC,vec3(q*(k),l),dq*(k),eq*(k)).rgb
        #define TN(k,l) (dist<150.*uFin?textureGrad(uTN,vec3(q*(k),l),dq*(k),eq*(k)).xyz*2.-1.:vec3(0.,0.,1.))
        if(w>.01&&uSimple<.5){
          if(ty>.5&&ty<2.5) w*=smoothstep(7.2,8.2,vP.y); // au fond d'un trou, plus de rue : de la roche
          if(ty>.5&&ty<1.5){ on=1.; vec2 c=mod(q+39.,78.)-39., bl=floor((q+39.)/78.); vec2 e=abs(c)-30.; float ex=e.x, ez=e.y, mx=max(ex,ez), hb=fract(sin(dot(bl,vec2(12.99,78.23)))*43758.5);
            if(mx<=0.){ vec3 t=TX(.22,hb<.5?2.:1.); A=t*t*mix(vec3(1.5,1.42,1.30),vec3(1.05,1.12,1.14),hb); nn=TN(.22,hb<.5?2.:1.); R=.72; float g=smoothstep(fw+.05,.05,abs(max(abs(c.x),abs(c.y))-21.)); A=mix(A,A*.45,g); }
            else if(mx<3.2){ vec3 t=TX(.26,1.); A=t*t*vec3(1.42,1.38,1.32); nn=TN(.26,1.); R=.76; float bo=smoothstep(2.86-fw,2.86,mx); A=mix(A,vec3(.42,.41,.39),bo); float li=smoothstep(.055+fw,.055,abs(mx-2.72)); float qc=fract(sin(dot(bl,vec2(27.1,61.7)))*917.3); vec3 lc=qc<.34?vec3(.08,1.75,2.25):qc<.62?vec3(2.5,.16,1.15):qc<.8?vec3(1.9,1.75,.10):vec3(1.05,.26,2.6); float s=ex>ez?q.y:q.x; emHT+=lc*li*(.10+uNuit*1.15)*(.55+2.4*pow(.5+.5*sin(s*.11-pul*3.+bl.x*2.+bl.y),12.)); } // le fil de lumière court le long du trottoir
            else { vec3 t=TX(.19,0.); A=t*t*vec3(.50,.51,.53)*(.8+.45*moy.r); nn=TN(.19,0.); R=.60; bool crois=min(ex,ez)>0.; float s=ex>ez?c.y:c.x, l=9.-(ex>ez?ex:ez), pas=30.-abs(s); float us=smoothstep(.35,.62,texture(uBruit,q*.13).r+.12), pe=0.;
              if(!crois){ pe=max(pe,smoothstep(.09+fw,.09,abs(l))*step(fract(s/6.),.55)*step(4.6,pas)); pe=max(pe,step(.7,pas)*step(pas,3.4)*step(fract(l/1.05+.25),.5)); pe=max(pe,smoothstep(.16+fw,.16,abs(pas-4.3))*step(l,5.8)); }
              A=mix(A,vec3(.62,.60,.54),pe*(.35+.65*us)); float gr=length(fract((q+vec2(0.,13.))/26.)*26.-13.); A*=mix(.4,1.,smoothstep(.42,.46,abs(gr))); } }
          else if(rd<7.4){ on=smoothstep(7.4,6.9,rd); vec3 t=TX(.19,0.); float an=pl.g*3.14159, s=dot(q,vec2(cos(an),sin(an))), us=smoothstep(.30,.6,texture(uBruit,q*.13).r+.12); A=t*t*vec3(.52,.53,.55)*(.8+.45*moy.r); nn=TN(.19,0.); R=.62; float pe=max(smoothstep(.10+fw,.10,abs(rd-5.0)),smoothstep(.09+fw,.09,abs(rd-.16))*step(.5,fract(s*.0833))); A=mix(A,vec3(.66,.52,.20),pe*(.4+.6*us)); if(rd>5.7){ vec3 k=TX(.26,3.); A=k*k*1.5; R=.85; float li=smoothstep(.06+fw,.06,abs(rd-6.2)); emHT+=vec3(1.9,.62,.12)*li*(.12+uNuit*.8)*(.4+2.*pow(.5+.5*sin(s*.10-pul*4.),16.)); } }
          else if(ty>1.5&&ty<2.5){ on=1.; vec3 t=TX(.12,1.); A=t*t*vec3(1.15,1.12,1.06)*(.75+.5*big.r); nn=TN(.12,1.); R=.8; vec2 j=abs(fract(q/12.)-.5)*12.; float jo=smoothstep(5.94-fw,5.97,max(j.x,j.y)); A*=1.-.5*jo; vec2 h=floor(q/24.); float hz=fract(sin(dot(h,vec2(41.3,17.7)))*9731.3); if(hz>.72){ vec2 k=abs(fract(q/24.)-.5)*24.; float b=max(k.x,k.y); float z=step(8.2,b)*step(b,8.8); A=mix(A,mix(vec3(.05),vec3(.74,.42,.08),step(.5,fract((q.x+q.y)*.55))),z*(.55+.35*moy.r)); } }
          else if(ty>2.5&&ty<3.5){ on=1.; vec3 t=TX(.085,3.); A=t*t*vec3(1.05,1.04,1.0)*(.7+.55*big.r); nn=TN(.085,3.); R=.82; vec2 j=abs(fract(q/15.)-.5)*15.; A*=1.-.45*smoothstep(7.42-fw,7.46,max(j.x,j.y)); vec2 c=q-vec2(462.,-372.); float d=length(c), an=atan(c.y,c.x); vec2 pc=vec2(cos(floor(an/1.5708+.5)*1.5708),sin(floor(an/1.5708+.5)*1.5708))*92.; float dp=length(c-pc); float pe=smoothstep(.35+fw,.35,abs(dp-24.))+smoothstep(.2+fw,.2,abs(dp-19.))*step(.5,fract(atan(c.y-pc.y,c.x-pc.x)*3.8197)); A=mix(A,vec3(.75,.30,.06),clamp(pe,0.,1.)*(.5+.4*moy.r)); A=mix(A,vec3(.035,.032,.03),smoothstep(17.,4.,dp)*smoothstep(.25,.6,moy.r+.12)); emHT+=vec3(.2,1.5,1.35)*smoothstep(.12+fw,.12,abs(dp-24.8))*step(.86,fract(atan(c.y-pc.y,c.x-pc.x)*5.0929))*(.25+1.6*uNuit); }
          else if(ty>3.5&&ty<4.5){ on=1.; vec3 t=TX(.30,6.); A=t*t*vec3(.62,.56,.52); nn=TN(.30,6.); R=.5; float tr=smoothstep(.16,.09,t.r); emHT+=vec3(2.6,.55,.06)*tr*(.35+.65*smoothstep(.4,.7,texture(uBruit,q*.02+uTempsM*.01).r))*(.5+uNuit); }
          else if(ty>5.5&&ty<6.5){ on=.92; vec3 t=TX(.12,0.); A=t*t*vec3(.42,.38,.37)*(.5+moy.r); nn=TN(.12,0.); R=.9; A=mix(A,vec3(.14,.055,.03)*(.6+t.r),smoothstep(.55,.72,big.g*.6+moy.g*.5)); }
          else if(ty>6.5){ float d=length(q-vec2(-400.,440.)), k=(d-34.)/23., f=fract(k); on=step(k,5.)*max(smoothstep(.86,.90,f),smoothstep(-.2,-.25,k)); vec3 t=TX(.26,1.); A=t*t*1.3; nn=TN(.26,1.); R=.75; }
          maHT=on*w; A*=.86+.3*big.r; alb=mix(alb,A,maHT); float pz=(1.-smoothstep(50.*uFin,150.*uFin,dist)); m=normalize(mix(m,normalize(N+vec3(nn.x,0.,nn.y)*.55*pz),maHT)); a=mix(a,1.,maHT); v*=1.-maHT; rugHT=R; emHT*=w; ndHT=nn.xy*pz; if(uPluv>.01){ emHT=mix(emHT,mix(emHT,vec3(dot(emHT,vec3(.34,.46,.20)))*vec3(1.25,.80,.42),.7)*.42,uPluv); alb=mix(alb,mix(vec3(dot(alb,vec3(.33))),alb,.6)*vec3(.80,.81,.84)*mix(1.,.62,smoothstep(.42,.70,moy.r*.6+big.g*.4)),maHT*uPluv); rugHT=mix(rugHT,.34,uPluv*.8); } }
        else if(w>.01&&ty>.5&&ty!=5.&&ty<6.5){ maHT=w; alb=mix(alb,vec3(.19,.19,.185),w); v*=1.-w; } }`;
// le sol du style « chemin de pluie » : ses matières, les ronds des gouttes, l'éclat des lanternes sur la pierre mouillée
const PLUIE_SOL = `uniform highp sampler2DArray uSC,uSN;
    vec3 gouttes(vec2 p,float t){ vec3 s=vec3(0.); for(int k=0;k<3;k++){ float e=k==0?2.1:k==1?3.4:1.3; vec2 q=p*e+float(k)*7.3, c=floor(q), f=fract(q)-.5; vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5453); float u=fract(t*(.75+.5*h.z)+h.z*9.), r=length(f-(h.xy-.5)*.5), R=u*.42, w=(r-R)*38.; float a=exp(-w*w*.12)*sin(w*1.4)*(1.-u)*smoothstep(0.,.06,u)*step(.35,h.x); vec2 d=(f-(h.xy-.5)*.5)/max(r,.01); s+=vec3(d*a,abs(a)); } return s; }
    vec3 brillant(vec3 p,vec3 n,vec3 V,float r){ vec3 c=vec3(0.); float a=r*r,a2=a*a; for(int i=0;i<uNbL;i++){ vec3 l=uLum[i].xyz-p; float d2=dot(l,l)+.02, R=uLum[i].w, k=1.-d2/(R*R*2.2); if(k<=0.) continue; l*=inversesqrt(d2); vec3 H=normalize(l+V); float nh=max(dot(n,H),0.), q=nh*nh*(a2-1.)+1.; c+=uLumC[i]*k*k*min(a2/(3.14*q*q*max(dot(l,H),.25)*(r+.4)),30.)*max(dot(n,l),0.); } return c; }
`;
const matRoche = corps => matiere({
  ombre: true, defines: corps ? { CORPS: 1 } : {}, uniforms: { ...(corps ? { uOrig: { value: new THREE.Vector3 } } : {}), ...(COMBAT ? { ...HT.TECH, uReflet: REFLET.uReflet, uMatR: REFLET.uMatR } : SOLS) },
  vert: /* glsl */`attribute vec4 aP,aN,aM; varying vec3 vP,vN,vQ; varying vec4 vM; varying vec2 vA; uniform vec3 uOrig;
    void main(){ vec3 l=aP.xyz*63.998046875;
      #ifndef CORPS
        float t=floor(aP.w*32767.+.5)-1.; if(t>-.5&&t<9000.){ if(t>3071.5){ t-=3072.; l=l*4.+vec3(mod(t,8.)*192.-768.,-18.,floor(t/8.)*192.-768.); } else l+=vec3(mod(t,32.)*48.-768.,floor(t/1024.)*48.-18.,mod(floor(t/32.),32.)*48.-768.); } // dans un wagon (convoi.js), chaque sommet sait de quelle tuile il est
      #endif
      vec4 p=modelMatrix*vec4(l,1.); vP=p.xyz; vN=mat3(modelMatrix)*aN.xyz; vM=aM; vA=vec2(aN.w,0.);
      #ifdef CORPS
        vQ=l+uOrig;
      #else
        vQ=p.xyz;
      #endif
      gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`${COMBAT ? 'uniform sampler2D uPlan; uniform highp sampler2DArray uTC,uTN; \n#ifndef SIMPLE\nuniform sampler2D uReflet; uniform mat4 uMatR;\n#endif\n' : PLUIE_SOL} varying vec3 vP,vN,vQ; varying vec4 vM; varying vec2 vA;
    vec4 cellules(vec3 p){ vec3 i=floor(p), f=p-i, id=vec3(0.); float d1=9.,d2=9.; for(int z=-1;z<2;z++) for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec3 g=vec3(x,y,z), c=i+g; vec3 h=fract(sin(vec3(dot(c,vec3(12.7,31.1,7.4)),dot(c,vec3(26.9,18.3,24.6)),dot(c,vec3(11.3,27.1,9.2))))*4375.5); vec3 r=g+h*.9-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=h; } else if(d<d2) d2=d; } return vec4(id,sqrt(d2)-sqrt(d1)); }
    void main(){
      float dist=distance(vP,cameraPosition); vec3 V=(cameraPosition-vP)/dist, N=normalize(vN); float ao=vA.x, plat=smoothstep(.55,.80,N.y);
      vec4 big=texture(uBruit,vQ.xz*.0061), moy=texture(uBruit,vQ.xz*.037+vQ.y*.01);
      vec3 dx=dFdx(vQ),dy=dFdy(vQ),c=vec3(.47),d=vec3(0.); float pav=0., hsol=.5, a=.8, pres=(1.-smoothstep(70.,330.,dist/uFin))*(1.-uSimple);
      vec2 us0=vP.xz/MONDE+.5; vec3 m=N, roche=vec3(.3), alb=vec3(.3), ba=vec3(0.), bb2=vec3(0.); float v=0.;
      ${COMBAT ? 'bool rueV=N.y>.985&&vM.x+vM.z+vM.w<.004&&max(abs(vP.x),abs(vP.z))<366.&&abs(vP.y-9.)<.45&&abs(texelFetch(uPlan,ivec2(us0*1024.+.5),0).b*255./32.-1.)<.5; if(!rueV)' : ''}{ // dans la rue de Haute-Tension, le bitume cachera tout : rien de la terre d'en dessous n'est calculé
      // roche
      if(plat<.999||vM.x>.01){ if(pres>.01) biplan(vQ*.17,dx*.17,dy*.17,N,8.,c,d,a); a=mix(.8,a,min(pres*4.,1.)); c=mix(vec3(.47),c,.25+.45*pres); c*=c;
        if(dist<34.*uFin&&uSimple<.5){ vec3 c2,d2; float a2; biplan(vQ*.72,dx*.72,dy*.72,N,8.,c2,d2,a2); float k2=1.-smoothstep(14.*uFin,34.*uFin,dist); d+=d2*.7*k2; c*=mix(1.,.45+c2.g*1.35,k2); a*=mix(1.,a2,k2*.6); } a=mix(1.,a,.62); }
      vec3 dm=vec3(0.); float loi=smoothstep(26.,110.,dist)*(1.-uSimple); if(loi>.01&&plat<.98){ vec3 c3; float a3; biplan(vQ*.026,dx*.026,dy*.026,N,8.,c3,dm,a3); vec3 c4,d4; float a4=1.; dm*=loi*(1.-smoothstep(500.,1500.,dist)*.5); c*=mix(1.,.42+c3.g*1.45,loi); a*=mix(1.,a3*a3,loi*.85); } // les montagnes gardent leur relief de loin
      m=normalize(N+d*mix(.25,.95,pres)+dm*1.05);
      float strate=texture(uBruit,vec2(vQ.y*.045+big.r*.35,.37)).r; roche=c*mix(vec3(.80,.88,1.0),vec3(1.36,1.14,.86),smoothstep(.35,.65,strate))*1.15;
      float cou=texture(uBruit,vec2(vQ.x+vQ.z,vQ.y*.07)*.06).r; roche*=mix(1.,.74,smoothstep(.52,.74,cou)*(1.-plat)*(1.-vM.x));
      biomes(vP.xz+(big.rg-.5)*46.+(moy.rg-.5)*4.,ba,bb2);
      { float st=texture(uBruit,vec2(vQ.y*.085+big.r*.22+moy.r*.05,.71)).r, lum=dot(c,vec3(.4)); vec3 can=mix(vec3(.42,.135,.055),mix(vec3(.60,.27,.11),vec3(.70,.46,.27),smoothstep(.55,.72,st)),smoothstep(.36,.52,st))*(.35+lum*1.7); roche=mix(roche,can,ba.y); // grès rayé
        roche=mix(roche,roche*vec3(.20,.18,.19),ba.z); roche=mix(roche,roche*vec3(.80,.94,1.12),ba.x); roche=mix(roche,roche*vec3(.78,.72,1.10),bb2.x*.8); roche=mix(roche,mix(roche*vec3(.75,.80,.68),vec3(.05,.085,.025)*(.4+moy.r*1.3),smoothstep(.35,.6,moy.g+N.y*.35)*.75),bb2.y); roche=mix(roche,(roche*.5+.18)*vec3(1.05,1.0,.90),bb2.z*.7); }
      ${COMBAT ? '' : 'if(uPluv>.01){ float lr=dot(roche,vec3(.35,.45,.20)), ru=smoothstep(.50,.72,texture(uBruit,vec2(vQ.x*.7+vQ.z*.71,vQ.y*.05)*.11).r)*(1.-plat); vec3 rr=mix(vec3(lr)*vec3(.94,.98,1.04),roche,.30+.25*ba.y)*mix(.66,.42,ru); rr=mix(rr,vec3(.036,.058,.018)*(.5+moy.r*1.3),smoothstep(.40,.62,moy.g*.8+N.y*.40)*.70*(1.-ba.y)*(1.-ba.z)*(1.-ba.x)); roche=mix(roche,rr,uPluv); }'}
      vec3 terre=mix(vec3(.20),mix(vec3(dot(c,vec3(.33))),c,.5),.62)*vec3(.86,.60,.41); roche=mix(roche,mix(terre,roche*1.15,smoothstep(.42,.58,moy.g*.5+big.g*.5)),vM.x*(1.-vM.y));
      // sol vivant
      vec4 et=texture(uEtat,us0); v=smoothstep(.30,.60,plat*1.05+(moy.r-.5)*.28+(big.r-.5)*.16)*(1.-vM.x)*(1.-vM.z)*(1.-vM.w);
      alb=roche;
      if(v>.01){ vec2 q=vQ.xz; vec3 g1=vec3(.36,.44,.20), g2=vec3(.42,.36,.28), gn=vec3(.5,.5,.85);
        if(dist<190.*uFin&&uSimple<.5){ g1=textureGrad(uMatC,vec3(q*.34,9.),dx.xz*.34,dy.xz*.34).rgb; g2=textureGrad(uMatC,vec3(q*.17,10.),dx.xz*.17,dy.xz*.17).rgb; gn=textureGrad(uMatN,vec3(q*.34,9.),dx.xz*.34,dy.xz*.34).xyz; }
        float sec=smoothstep(.30,.78,big.r)*.55; // taches larges et peu marquées : vues en rasant, elles s'aplatissent et feraient des bandes sombres en travers de l'écran
         vec3 herbe=mix(mix(g1*g1,g1*.30,.62)*vec3(.80,.95,.46)*1.25,vec3(.110,.150,.046)*(.86+moy.r*.38),smoothstep(60.*uFin,190.*uFin,dist)*.75); herbe=mix(herbe,herbe*vec3(1.75,1.30,.75),sec*.6); herbe*=.88+.29*moy.r;
        vec3 te=g2*g2*vec3(1.25,.98,.72)*1.5; float ch=smoothstep(.30,.62,et.r+(moy.g-.5)*.35); vec3 cu=mix(te*.75,vec3(.46,.40,.10)*(.6+g1.g),smoothstep(.5,.62,et.g)); 
        vec3 sab=vec3(.47,.385,.255)*(.7+.6*g2.g); float bb=smoothstep(.35,.6,et.b+(moy.r-.5)*.3);
        herbe=mix(herbe,cu,step(.5,et.g)*.9); herbe=mix(herbe,te,ch); herbe=mix(herbe,sab,bb*(1.-ch)); herbe=mix(herbe,te*.8,smoothstep(.55,.25,plat)*.6);
        ${COMBAT ? '' : `if(uPluv>.01){ float lh=dot(herbe,vec3(.35,.5,.15)), kp=(1.-smoothstep(70.*uFin,130.*uFin,dist))*(1.-uSimple); vec3 hr=mix(vec3(lh)*vec3(.82,.88,.54),herbe,.30)*.66; float nu=(1.-ch)*(1.-bb)*(1.-ba.y)*(1.-ba.z)*(1.-bb2.x)*(1.-step(.5,et.g));
          if(kp>.01){ if(nu>.02){ vec2 u1=q/2.3, u2=q*mat2(.8,.6,-.6,.8)/3.1; vec3 cf=textureGrad(uSC,vec3(u1,1.),dx.xz/2.3,dy.xz/2.3).rgb, qf=textureGrad(uSN,vec3(u1,1.),dx.xz/2.3,dy.xz/2.3).xyz, cm=textureGrad(uSC,vec3(u2,2.),dx.xz/3.1,dy.xz/3.1).rgb, qm=textureGrad(uSN,vec3(u2,2.),dx.xz/3.1,dy.xz/3.1).xyz; cf*=cf; cm*=cm; // litière et mousse
            float mm=smoothstep(.40,.60,moy.r*.62+big.g*.25+(qm.z-qf.z)*.30); float roug=smoothstep(.46,.66,big.r*.75+moy.g*.25)*smoothstep(.25,.65,moy.r); vec3 cs=mix(mix(cf*vec3(.85,.80,.75),cf.ggg*vec3(2.1,.34,.20)+vec3(.012,0.,0.),roug*.7),mix(cm,cm.ggg*vec3(.80,.95,.42),.45)*vec3(.62,.66,.52)*(.6+.8*moy.g),mm), qs=mix(qf,qm,mm); hr=mix(hr,cs*1.25,kp*nu*.88); gn=mix(gn,vec3(qs.xy,.55+.45*qs.z),kp*nu*uPluv); hsol=mix(hsol,qs.z,nu); }
            if(ch>.01){ vec3 cp=textureGrad(uSC,vec3(q/2.9,0.),dx.xz/2.9,dy.xz/2.9).rgb, qp=textureGrad(uSN,vec3(q/2.9,0.),dx.xz/2.9,dy.xz/2.9).xyz; cp*=cp; float pv=smoothstep(.30,.55,et.r+(moy.g-.5)*.30+(qp.z-.5)*.30)*plat; vec3 mj=vec3(.030,.052,.012)*(.5+1.2*moy.g); cp=mix(cp*(1.15+.65*moy.r),mj,smoothstep(.42,.12,qp.z)*smoothstep(.30,.62,moy.g+.2*big.r)*.9); hr=mix(hr,mix(cp,te*.55,1.-kp),pv); gn=mix(gn,vec3(qp.xy,.45+.55*qp.z),pv*kp*uPluv); hsol=mix(hsol,qp.z,pv); pav=pv*kp*uPluv; } } // les chemins de terre deviennent des pavés
          herbe=mix(herbe,hr,uPluv); }`}
        float cha=ch*.8+.0; herbe=mix(herbe,vec3(.50,.215,.085)*(.6+.8*g2.g),ba.y*(1.-cha*.5)*smoothstep(.12,.55,ba.y+moy.g*.35)); herbe=mix(herbe,vec3(.040,.036,.038)*(.5+g2.g*1.6),ba.z*(1.-cha*.6)); herbe=mix(herbe,herbe*vec3(.55,.72,.62),bb2.y*.8*(1.-ch)); herbe=mix(herbe,herbe*vec3(.95,.72,1.9)+vec3(.012,.0,.03),bb2.x*.75*(1.-ch));
        ${COMBAT ? '' : 'if(vP.x<-370.&&vP.x>-434.){ float pl=smoothstep(29.,21.,abs(vP.x+402.-4.2*sin((vP.z-24.)*.037)))*smoothstep(46.,40.,vP.z)*smoothstep(-150.,-143.,vP.z); herbe=mix(herbe,vec3(.040,.030,.021)*(.45+1.1*g2.g),pl); }'} // le chemin de pluie : sous les pavés, de la terre
        ${COMBAT ? '' : 'herbe=mix(herbe,mix(vec3(dot(herbe,vec3(.35,.5,.15))),herbe,.55)*mix(1.,.72,ba.y),uPluv*max(ba.y,max(ba.z,bb2.x)*.6)); '}alb=mix(roche,herbe,v); m=normalize(mix(m,normalize(N+vec3(gn.x*2.-1.,0.,gn.y*2.-1.)*.85*(1.-smoothstep(40.*uFin,130.*uFin,dist))*(1.+.35*pav)),v)); a=mix(a,gn.z,v); } }
${COMBAT ? SOL_HT : ''}
      // chaleur des impacts récents, glace, cristal, or
      vec3 em=${COMBAT ? 'emHT' : 'vec3(0.)'}; if(ba.z>.05){ float cl=texture(uBruit,vP.xz*.013+3.1).r, q1=texture(uBruit,vQ.xz*.011+.7).r-.5, q2=texture(uBruit,vQ.zx*.013+.2).r-.5; vec2 w=vec2(q1,q2)*.55; float r1=abs(texture(uBruit,vQ.xz*.016+w+vQ.y*.01).r-.5), r2=abs(texture(uBruit,vQ.zx*.041+w*1.7).r-.5), fx=smoothstep(.030,.004,r1)+.55*smoothstep(.020,.003,r2)*smoothstep(.16,.03,r1), li=smoothstep(.09,.0,r1); float k=smoothstep(.47,.62,cl)*ba.z*smoothstep(.1,.7,N.y)*(.65+.35*sin(uTempsM*1.1+cl*40.)); em+=(vec3(3.4,.85,.10)*fx+vec3(.55,.06,.01)*li)*k; }
      float fis=${COMBAT ? 'rueV?0.:' : ''}1.-smoothstep(.0,.34,texture(uMatN,vec3(vQ.xz*.09+vQ.y*.07,8.)).z-.35);
      alb*=mix(1.,.16+.25*moy.r,vM.y);
      // traces du monde vivant : cendre et braises, givre, terre mouillée, fond sous l'eau
      vec4 tr=vec4(0.); float sousL=-99.; if(dist<520.){ vec2 ue=us0+.5/1024.; tr=texture(uTrace,ue); vec4 ee=texture(uEau,ue); sousL=ee.x+ee.y; } float bord=(moy.r-.5)*.55+(moy.g-.5)*.25;
      float bru=smoothstep(.18,.50,tr.r+bord*step(.02,tr.r))*smoothstep(.2,.6,N.y), gi=smoothstep(.22,.55,tr.g+bord*step(.02,tr.g)), mo2=smoothstep(.12,.55,tr.b+bord*.5*step(.02,tr.b))*(1.-gi);
      if(bru>.01){ float ce=texture(uBruit,vQ.xz*.19).r; alb=mix(alb,mix(vec3(.018,.016,.015),vec3(.10,.095,.09),smoothstep(.52,.75,ce)),bru*.93); float vf=smoothstep(.80,.97,tr.r), ve=1.-smoothstep(.0,.075,abs(texture(uBruit,vQ.xz*.07+.3).r-.5)); em+=(vec3(3.2,.80,.10)*ve+vec3(1.6,.32,.03)*smoothstep(.55,.75,ce))*vf*(.6+.4*sin(uTempsM*7.+vQ.x*1.7+vQ.z*2.1))*bru; }
      for(int i=0;i<6;i++){ float t=uTemps-uImpT[i]; if(t>9.) continue; float e=distance(vP,uImpact[i].xyz)/uImpact[i].w; float k=(1.-smoothstep(.75,1.25,e))*exp(-t*.45); if(k>.004) em+=uImpC[i]*k*(.25+2.2*pow(clamp(1.-a+.15*moy.r,0.,1.),2.)+1.4*fis)*(.7+.3*sin(uTempsM*3.+vQ.x*2.+vQ.z)); }
      float gl=max(vM.z,uNeige*smoothstep(.35,.75,N.y+(moy.r-.5)*.3)*.0), poli=gl;
      vec4 ce=vec4(.5,.5,.5,1.); if(max(vM.z,vM.w)>.01){ vec3 qt=vQ+(texture(uBruit,vQ.xz*.05+vQ.y*.04).rgb-.5)*3.2+(moy.gbr-.5)*1.2; ce=cellules(qt*mix(.46,.62,vM.w)*vec3(1.,.62,1.)); ce.w/=.25+1.9*smoothstep(.30,.66,texture(uBruit,vQ.zx*.071+vQ.y*.06).g); m=normalize(mix(m,normalize(N+(ce.xyz-.5)*1.05),max(vM.z,vM.w)*(1.-smoothstep(60.,160.,dist)*.6))); a=mix(a,1.,.8*max(vM.z,vM.w)); } // taillés à facettes, veinés de cassures
      if(vM.z>.01){ float cr=texture(uBruit,vQ.xz*.11+vQ.y*.08).g, pr=texture(uBruit,(vQ-V*.9).xz*.19+(vQ-V*.9).y*.16).r, fe=smoothstep(.055,.0,ce.w); vec3 gc=mix(vec3(.030,.17,.27),vec3(.26,.58,.74),smoothstep(.30,.68,pr)*.65+ce.x*.35); gc=mix(gc,vec3(.80,.91,.97),fe*.42+smoothstep(.45,.85,N.y+(cr-.5)*.7)*.55); alb=mix(alb,gc,vM.z); em+=vec3(.03,.16,.24)*vM.z*(.35+pr*.8)*ambiance(N)+vec3(.10,.42,.60)*vM.z*pow(1.-max(dot(m,V),0.),3.)*.30; }
      if(vM.w>.01){ float pr=texture(uBruit,(vQ-V*.7).xy*.17+(vQ-V*.7).z*.13).g, fe=smoothstep(.050,.0,ce.w); alb=mix(alb,mix(vec3(.050,.018,.13),vec3(.36,.20,.66),pr*.6+ce.y*.4)+fe*vec3(.25,.18,.35),vM.w); em+=vec3(.40,.13,1.15)*vM.w*(.05+pow(1.-max(dot(m,V),0.),3.)*.55+fe*.55+smoothstep(.58,.80,pr)*.40); poli=max(poli,vM.w); }
      float nei=max(uNeige*smoothstep(.30,.72,N.y+(moy.r-.5)*.4),smoothstep(.25,.7,ba.x+(moy.r-.5)*.5)*smoothstep(.34,.66,N.y+(moy.g-.5)*.45)*(1.-vM.z)*(1.-vM.w)*smoothstep(1.,4.,vP.y)); alb=mix(alb,vec3(.66,.71,.79),nei); a=mix(a,1.,nei*.7);
      if(gi>.01){ float cg=texture(uBruit,vQ.xz*.16).g; vec3 vg=mix(vec3(.22,.46,.62),vec3(.74,.86,.95),smoothstep(.1,.6,cg)*.6+.4*moy.r); alb=mix(alb,vg,gi*.88); poli=max(poli,gi*.8); }
      float eau=max((1.-smoothstep(.15,1.1,vP.y+moy.r*.8))*step(vP.y,sousL+1.4),mo2*.85), hum=max(max(eau,uMouille*.62*(1.-v*.55)),poli*.9); alb*=mix(1.,.45,eau)*mix(1.,mix(.74,.62,pav),uMouille);
      float flaq=uMouille*smoothstep(.955,.992,N.y)*smoothstep(.55,.63,moy.g*.6+big.g*.4+uMouille*.05)*step(dist,160.)*(1.-nei)*(1.-gi); if(flaq>.01){ hum=max(hum,flaq); alb*=mix(1.,.55,flaq); vec2 rp=(texture(uBruit,vQ.xz*.5+uTempsM*vec2(.10,.07)).ba-.5)*(.03+.16*uOrage); m=normalize(mix(m,normalize(vec3(rp.x,1.,rp.y)),flaq)); }${COMBAT ? '' : ` float film=v; if(uPluv>.01){ film=v*(1.-pav); float fl=smoothstep(0.,.07,uMouille*(.40+.42*smoothstep(.36,.62,moy.g*.45+moy.r*.6))-hsol+.08)*smoothstep(.975,.998,N.y)*pav*(1.-nei)*(1.-gi); hum=max(hum,pav*uMouille*.92*(1.-nei)); if(max(fl,flaq)>.01&&dist<26.){ vec3 go=gouttes(vP.xz,uTempsM)*smoothstep(26.,6.,dist); m=normalize(mix(m,normalize(vec3(go.x*.34*uOrage*2.,1.,go.y*.34*uOrage*2.)),max(fl,flaq*uPluv))); em+=ambiance(vec3(0.,1.,0.))*go.z*.08*uOrage*2.*max(fl,flaq); } if(fl>.01){ alb*=mix(1.,.55,fl); flaq=max(flaq,fl); hum=max(hum,fl); } }`} // les flaques gardent le ciel
      float prof=sousL-vP.y; if(prof>.03&&dist<130.){ vec2 q=vP.xz*.115; float t=uTempsM*.055; float a1=texture(uBruit,q+vec2(t,t*.6)).g, a2=texture(uBruit,q*1.31-vec2(t*.8,-t*.5)+.37).g; float ca=pow(1.-min(1.,abs(a1-a2)*4.2),5.); alb*=1.+ca*1.7*smoothstep(.10,1.1,prof)*exp(-prof*.22)*(1.-smoothstep(70.,130.,dist)); }
      if(uSous>.5){ float ks=smoothstep(.4,5.,uNivS-vP.y)*v; vec3 sm=vec3(.56,.47,.335)*(.62+.62*moy.g); alb=mix(alb,sm*(alb/max(vec3(dot(alb,vec3(.33))),vec3(.02))*.35+.65)*(1.+caustique(vP)*1.7*exp(-(uNivS-vP.y)*.045)),ks*.9); m=normalize(mix(m,N,ks*.7)); hum*=1.-ks; } // vue du dessous, la plage descend jusqu'au fond
      ${COMBAT ? '' : `if(uEnvers>.01){ // de l'autre côté : une ardoise froide, et des fissures par où le jour s'échappe
        float b1=texture(uBruit,vQ.xz*.031+vQ.y*.027).r, b2=texture(uBruit,vQ.zx*.083+vQ.y*.06+.4).g, b3=texture(uBruit,vQ.xz*.012+.2).r, w1=smoothstep(.030,.0,abs(b1-.5)), w2=smoothstep(.016,.0,abs(texture(uBruit,vQ.zx*.067+vQ.y*.05+.4).r-.47))*.6, ou=smoothstep(.40,.62,b3), pl=smoothstep(.55,.9,N.y);
        vec3 ar=mix(vec3(.030,.034,.044),vec3(.128,.138,.160),moy.r*.7+b2*.4)*mix(.75,1.15,a); { vec4 dl=cellules(vec3(vQ.xz*.21,vQ.y*.3)); ar*=mix(1.,mix(.62,1.25,dl.x)*(1.-.55*smoothstep(.07,.0,dl.w)),pl*(1.-smoothstep(50.,110.,dist))); } ar*=.72+.62*smoothstep(.34,.66,texture(uBruit,vQ.xz*.0165+.7).r); alb=mix(alb,ar*(.65+.6*pl),uEnvers*(1.-bru)); // de vieilles dalles disjointes
        v*=1.-uEnvers; film*=1.-uEnvers; hum*=1.-uEnvers*.6; flaq*=1.-uEnvers; pav*=1.-uEnvers;
        float w3=(w1+w2)*(w1+w2)*ou; em+=(vec3(2.1,1.15,.34)*w3+vec3(1.6,1.45,1.1)*w3*w3*.5+vec3(.34,.13,.02)*smoothstep(.10,.0,abs(b1-.5))*ou)*mix(.62,1.,1.-pl)*(.55+.45*sin(uTempsM*.9+vQ.x*.06+vQ.z*.05))*uEnvers*(1.-smoothstep(120.,170.,dist)); }`}
      ao*=mix(1.,a,.35+.5*pres);
      float nl=max(dot(m,uSoleil),0.), so=nl>0.?soleilVu(vP,N):0., nv=max(dot(m,V),0.), fr=pow(1.-nv,4.), rug=clamp(mix(mix(.92,.58,smoothstep(.10,.55,c.g))+(moy.r-.5)*.3,.90,v),.35,.95); rug=mix(rug,.20,hum*(1.-.8*${COMBAT ? 'v' : 'film'})); rug=mix(rug,.42,nei*.6);${COMBAT ? 'rug=mix(rug,rugHT,maHT); hum=max(hum,maHT*(1.-rugHT)*.75); ao*=cielVu(vP);' : ''}
      vec3 col=alb*(jourSoleil()*nl*so+ambiance(m)*ao*1.12+lueurs(vP,m)*(.4+.6*a));
      ${COMBAT ? 'col+=alb*vec3(.30,.20,.46)*uNuit*smoothstep(8.8,6.,vP.y)*(.55+.45*m.y)*(.5+.5*a);' : ''} // au fond d'un trou, la ville éclaire encore un peu
      col+=alb*jourSoleil()*(1.-so)*.045*ao;
      float f0=mix(.035,.055,poli); vec3 Rm=reflect(-V,m); Rm.y=abs(Rm.y); col+=(jourSoleil()*so*reflet(m,V,rug)*tranche(nv,f0,rug)*1.5+ciel(Rm)*max(fr*mix(.03,.40,hum*(1.-.88*${COMBAT ? 'v' : 'film'})),flaq*tranche(nv,.05,.02)${COMBAT ? '' : '+pav*uMouille*tranche(nv,.032,.28)*1.7'})*ao+lueurs(vP,Rm)*hum*.30${COMBAT ? '' : '+(uPluv>.01&&hum>.05&&dist<48.?brillant(vP,m,V,max(rug,.12))*.10*hum*(.25+pav)*uPluv:vec3(0.))'})*a;
      if(nei>.05&&dist<60.){ float ec=step(.985,fract(sin(dot(floor(vQ*21.),vec3(12.9,78.2,37.7)))*43758.5+dot(V,vec3(3.,7.,5.)))); col+=jourSoleil()*so*ec*nei*.5*(1.-dist/60.); } // la neige scintille
      col+=v*alb*jourSoleil()*pow(max(dot(-V,uSoleil),0.),3.)*so*.55; col+=em;
      ${COMBAT ? `
      #ifndef SIMPLE
      if(maHT>.01&&uMouille>.05&&abs(vP.y-9.)<.7&&dist<190.){ // la chaussée mouillée : miroir net dans les flaques, longues traînées ailleurs
        float fl=smoothstep(mix(.545,.478,uPluv),mix(.60,.560,uPluv),texture(uBruit,vP.xz*.027).r*.70+texture(uBruit,vP.xz*.105+.3).r*.30), g=grain(gl_FragCoord.xy); vec4 pr=uMatR*vec4(vP.x,9.,vP.z,1.); vec2 ru=pr.xy/pr.w+ndHT*mix(.020,.004,fl); vec3 rf=vec3(0.); float et=mix(.15,.004,fl), W=0., te=1.6/float(textureSize(uReflet,0).x);
        for(int i=0;i<4;i++){ float q=(float(i)+g)/4.*2.-1., k=1.-abs(q)*.7; vec2 u=ru+vec2((fract(g*7.3+float(i)*.75)-.5)*max(et*.06,te),q*et); u=1.-abs(1.-abs(u)); vec3 ec=min(texture(uReflet,u).rgb,vec3(5.)); k/=1.+max(ec.r,max(ec.g,ec.b)); rf+=ec*k; W+=k; }
        float fr2=.10+.90*pow(1.-nv,3.2); col*=mix(1.,.55,fl*maHT); col+=rf/W*fr2*mix(.70,1.15,fl)*mix(1.,1.30,uPluv)*maHT*min(uMouille*1.25,1.)*(1.-smoothstep(120.,190.,dist)); }
      #endif` : ''}
      gl_FragColor=vec4(brume(col,vP),1.); }`,
});

// ---------- tuiles : fines tout près, moyennes autour, blocs de 192 m au loin ----------
const tuiles = [], blocs = [], VIDE = new THREE.BufferGeometry; let scene, mat, convoi; VIDE.setAttribute('position', new THREE.BufferAttribute(new Int16Array(4), 4)); VIDE.setIndex([]);
const BC = 4, NB = NCX / BC, T5 = T4 * BC;
class Tuile { // la version fine a son dessin à elle, la moyenne voyage dans le convoi
  constructor(i, j, k) { this.i = i; this.j = j; this.k = k; this.x = X0 + (i + .5) * T4; this.y = Y0 + (j + .5) * T4; this.z = X0 + (k + .5) * T4; this.m = null; this.l = convoi.lot(this.x, this.y, this.z, T4 * .92); this.sale = [true, true]; this.fait = [false, false]; this.part = [false, false]; this.no = [0, 0]; this.quand = [-1e9, -1e9]; this.pres = false; }
  faire(f, loin) { // f : 0 fin, 1 moyen
    const pas = f ? 2 : 1, n = C / pas; this.quand[f] = performance.now(); /* un endroit qu'un sort creuse sans arrêt n'est refait que de temps en temps */ this.sale[f] = false; const no = this.no[f] = ++numero;
    if (loin) { this.part[f] = true; confier(this.i * C, this.j * C, this.k * C, n, n, n, pas, f, f, g => { if (this.no[f] !== no) return; this.poser(f, g); etatRelief.neuf = true; }); } else this.poser(f, mailler(D, NX, NY, NX, this.i * C, this.j * C, this.k * C, n, n, n, pas, f, true, 0, ALT, f));
  }
  poser(f, r) { this.part[f] = false;
    if (f) { if (r) convoi.remplir(this.l, [r.p, r.n, r.m], r.i, r.l, (this.j * NCX + this.k) * NCX + this.i + 1); else convoi.vider(this.l); }
    else { let m = this.m; const g = forme(r); if (!m && g) { m = this.m = ombreur(new THREE.Mesh(g, mat), 0); m.name = 'pres'; m.position.set(X0 + this.i * T4, Y0 + this.j * T4, X0 + this.k * T4); m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); } else if (m) { if (m.geometry !== VIDE) m.geometry.dispose(); m.geometry = g || VIDE; }
      if (g) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(T4 / 2, T4 / 2, T4 / 2), T4 * .92); if (m) m.visible = !!g; }
    this.fait[f] = true; this.calques();
  }
  oublier() { const m = this.m; if (m && m.geometry !== VIDE) { m.geometry.dispose(); m.geometry = VIDE; m.visible = false; } convoi.vider(this.l); for (const f of [0, 1]) { this.sale[f] = true; this.fait[f] = this.part[f] = false; this.no[f] = 0; } this.pres = false; }
  calques() { const v = this.b.proche, p = v && this.pres && this.fait[0]; if (this.m) this.m.layers.mask = p ? VUE | OMB_A | OMB_B : 0; this.l.v = !v || p ? 0 : VUE | OMB_A | OMB_B; this.l.vl = v ? REFL : 0; }
}
class Bloc { // 4×3×4 tuiles vues de loin, d'un seul tenant
  constructor(i, k) { this.i = i; this.k = k; this.x = X0 + (i + .5) * T5; this.z = X0 + (k + .5) * T5; this.t = []; this.proche = false; this.sale = true; this.m = null; this.charge = false; this.quand = -1e9; }
  faire(f, loin) { this.quand = performance.now(); const a = [this.i * BC * C, 0, this.k * BC * C, C, NY / 4, C, 4, 1]; this.sale = false; const no = this.no = ++numero; if (loin) { this.part = true; confier(...a, 1, g => { if (this.no === no) this.poser(g); }); } else this.poser(mailler(D, NX, NY, NX, ...a, true, 0, ALT, 1)); }
  poser(r) { this.part = false; this.m ||= convoi.lot(this.x, Y0 + 72, this.z, 168); if (r) convoi.remplir(this.m, [r.p, r.n, r.m], r.i, r.l, 3073 + this.k * NB + this.i); else convoi.vider(this.m); this.voir(); }
  voir() { const m = this.m; if (!m) return; const v = !this.proche && !(this.d > PORTEE.max * 1.1), loin = this.d > etatRelief.fin; m.v = v && !loin ? VUE : 0; m.vl = v ? loin ? 1 : REFL : 0; } // au bout du monde, la version légère sert aussi à l'image
}
export const etatRelief = { fin: 420, portee: 100, moyen: 250, neuf: false, gen: 0 };
const V = new THREE.Vector3, liste = [], fiches = [], PROCHES = (a, b) => a.d - b.d, noter = (t, f, d) => { const n = liste.length, q = fiches[n] ||= { t: null, f: 0, d: 0 }; q.t = t; q.f = f; q.d = d; liste.push(q); }; // les fiches resservent d'une image à l'autre
let coup = -1e9; // ce qu'on ne voit pas de près attend la fin de la bagarre
export function majTuiles(cam, budget = 5) {
  const LO = PORTEE.max, MO = Math.min(etatRelief.moyen, LO * .62), t0 = performance.now(), o = file[0]; if (o) coup = t0; const calme = budget >= 30 || t0 - coup > 1400; liste.length = 0; if (o) o.t0 ||= t0; const enCours = o && t0 - o.t0 < 350 ? t => (t.i + 1) * C >= o.x0 - 4 && t.i * C <= o.x1 + 4 && (t.k + 1) * C >= o.z0 - 4 && t.k * C <= o.z1 + 4 : () => false; // un endroit encore en train de changer attend d'être fini : on ne le redessine qu'une fois
  for (const b of blocs) { const d = b.d = hy2(Math.max(0, Math.abs(cam.x - b.x) - T5 / 2), Math.max(0, Math.abs(cam.z - b.z) - T5 / 2)); b.voir(); if (d < LO * 1.35 && b.sale && !b.part && (calme || !b.proche || !b.m) && !(b.m && !calme && t0 - b.quand < 900)) noter(b, 2, d + (b.proche ? 900 : b.m ? 40 : -50));
    const veut = d < MO + (b.proche ? 45 : 0); if (!veut) { if (b.proche) { b.proche = false; b.voir(); for (const t of b.t) t.calques(); } if (b.charge && d > MO + Math.min(190, LO * .5)) { b.charge = false; for (const t of b.t) t.oublier(); } continue; }
    b.charge = true; let pret = true; for (const t of b.t) { const e = Math.max(0, hy3(t.x - cam.x, t.y - cam.y, t.z - cam.z) - T4 * .7), p = e < etatRelief.portee + (t.pres ? 14 : 0); if (p !== t.pres) { t.pres = p; t.calques(); } const att = (t.sale[0] || t.sale[1]) && enCours(t); if (!t.fait[1]) pret = false; if (t.sale[1] && !t.part[1] && !(att && t.fait[1]) && (calme || !p || !t.fait[1]) && !(t.fait[1] && !calme && t0 - t.quand[1] < 420)) noter(t, 1, e + (p && t.fait[1] ? 60 : 0)); if (p && t.sale[0] && !t.part[0] && !(att && t.fait[0]) && !(t.fait[0] && !calme && t0 - t.quand[0] < 160)) noter(t, 0, e - (t.fait[0] ? 40 : 0)); }
    if (pret && !b.proche) { b.proche = true; b.voir(); for (const t of b.t) t.calques(); etatRelief.neuf = true; } }
  if (!liste.length) return 0; liste.sort(PROCHES); let n = 0; const loin = budget < 30 && chantier.max; if (loin) { if (trame.plus('tuiles')) return liste.length; budget = .7; }
  for (const { t, f } of liste) { if (loin && chantier.enCours >= chantier.max) break; t.faire(f, loin); n++; etatRelief.neuf = true; if (performance.now() - t0 > budget) break; } return liste.length - n;
}
const salir = (x0, y0, z0, x1, y1, z1) => { const a = v => serre(v / C | 0, 0, NCX - 1), b = v => serre(v / C | 0, 0, NCY - 1); for (let k = a(z0 - 4); k <= a(z1 + 4); k++) for (let i = a(x0 - 4); i <= a(x1 + 4); i++) { blocs[(k / BC | 0) * NB + (i / BC | 0)].sale = true; for (let j = b(y0 - 3); j <= b(y1 + 3); j++) { const t = tuiles[(j * NCX + k) * NCX + i]; t.sale[0] = t.sale[1] = true; } } };
// avant d'abîmer un cube de 32 cellules, on en garde copie : l'île se répare sans tout garder en double
const copies = new Map;
function garder(x0, y0, z0, x1, y1, z1) { const a = (v, m) => serre(v / C | 0, 0, m); for (let j = a(y0, NCY - 1); j <= a(y1, NCY - 1); j++) for (let k = a(z0, NCX - 1); k <= a(z1, NCX - 1); k++) for (let i = a(x0, NCX - 1); i <= a(x1, NCX - 1); i++) { const c = (j * NCX + k) * NCX + i; versions.set(c, (versions.get(c) || 0) + 1); if (copies.has(c)) continue; const S = new Uint8Array(C * C * C); let o = 0; for (let y = j * C; y < j * C + C; y++) for (let z = k * C; z < k * C + C; z++) { const q = y * N2 + z * NX + i * C; S.set(D.subarray(q, q + C), o); o += C; } copies.set(c, S); } }
function colonnes(x0, z0, x1, z1, haute = NY - 1) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const y0 = Math.min(NY - 1, Math.max(haute + 2, Math.ceil((haut[z * NX + x] - Y0) / VX) + 3)); let q = y0 * N2 + z * NX + x, h = -99; for (let y = y0; y > 0; y--, q -= N2) if (D[q - N2] > 128 && D[q] <= 128) { h = Y0 + (y - 1 + (D[q - N2] - 128) / (D[q - N2] - D[q])) * VX; break; } if (h < -13) h = Math.max(h, fondEn(X0 + x * VX, X0 + z * VX)); const Q = z * NX + x, L = liquide.P; if (L && h > haut[Q]) L[Q] = Math.max(0, L[Q] - (h - haut[Q])); haut[Q] = h; } liquide.eveil?.(x0, z0, x1, z1); salirCarte(x0, z0, x1, z1); }

// ---------- modifier la matière ----------
const file = []; export const evts = { creuse: null, chute: null, abri: false }; let guet = null; // abri : le sol ne se laisse plus creuser (la base)
// f(x,y,z) en mètres : positif dedans. mode 0 creuse, 1 ajoute. Les gros volumes s'étalent sur plusieurs images.
export function modifier(x0, y0, z0, x1, y1, z1, f, mode, nature, fini) {
  if (evts.abri) return { vol: 0 };
  if (COMBAT && !mode && Math.abs(x0 + x1) < 740 && Math.abs(z0 + z1) < 740) { y0 = Math.max(y0, 4.4); y1 = Math.max(y1, y0 + 2); } // sous la ville, une dalle que rien ne perce : la mer est juste dessous
  const a = v => serre(Math.floor(vers(v)), 1, NX - 2), b = v => serre(Math.floor(versY(v)), 1, NY - 2), o = { x0: a(x0), x1: a(x1) + 1, y0: b(y0), y1: b(y1) + 1, z0: a(z0), z1: a(z1) + 1, f, mode, nature, fini, vol: 0 }; o.z = o.z0; file.push(o); return o;
}
export function majMatiere(budget = 260000) {
  const t0 = performance.now(), tout = budget > 1e8, permis = Math.max(1.2, 3.5 - Math.max(0, trame.ecoule() - 5) * .6); // au plus 3,5 ms par image, moins si le combat en a déjà pris beaucoup : un gros trou s'étale sur quelques images de plus, sans à-coup
  while (file.length && budget > 0 && (tout || performance.now() - t0 < permis)) { const o = file[0], w = o.x1 - o.x0 + 1, h = o.y1 - o.y0 + 1, zf = Math.min(o.z1, o.z + Math.max(0, (tout ? 1e9 : Math.min(budget, 30000)) / (w * h) | 0)), za = o.z; budget -= w * h * (zf - za + 1); garder(o.x0, o.y0, za, o.x1, o.y1, zf);
    for (let z = za; z <= zf; z++) { const wz = X0 + z * VX; for (let y = o.y0; y <= o.y1; y++) { const wy = Y0 + y * VX; let q = y * N2 + z * NX + o.x0; for (let x = o.x0; x <= o.x1; x++, q++) { const d = o.f(X0 + x * VX, wy, wz); if (d < -6) continue; const v = D[q];
      if (o.mode === 0) { const n = 128 - d * (32 / VX); if (n < v) { const m = n < 0 ? 0 : n; D[q] = m; if (v > 128 && m <= 128) o.vol++; } if (d > -3.2) alt[(y >> 1) * AX * AX + (z >> 1) * AX + (x >> 1)] = o.nature; }
      else { const n = 128 + d * (32 / VX); if (n > v) { D[q] = n > 255 ? 255 : n; if (v <= 128 && n > 128) o.vol++; if (d > -1.6) alt[(y >> 1) * AX * AX + (z >> 1) * AX + (x >> 1)] = o.nature; } } } } }
    if (za === o.z0 && Y0 + o.y0 * VX < -9) sculpter(X0 + o.x0 * VX, X0 + o.z0 * VX, X0 + o.x1 * VX, X0 + o.z1 * VX, o.f, o.mode);
    colonnes(o.x0, za, o.x1, zf, o.y1); salir(o.x0, o.y0, za, o.x1, o.y1, zf); if (o.nature !== 0 || o.mode) brulerSol(o, za, zf);
    if (zf >= o.z1) { file.shift(); o.fini?.(o.vol * VX ** 3); if (o.mode === 0) guet = { t: .12, o: guet ? { x0: Math.min(guet.o.x0, o.x0), x1: Math.max(guet.o.x1, o.x1), y0: Math.min(guet.o.y0, o.y0), y1: Math.max(guet.o.y1, o.y1), z0: Math.min(guet.o.z0, o.z0), z1: Math.max(guet.o.z1, o.z1) } : o }; } else o.z = zf + 1; }
  return file.length;
}
function brulerSol(o, za, zf) { for (let z = za; z <= zf; z++) for (let x = o.x0; x <= o.x1; x++) { const h = haut[z * NX + x], y = serre((h - .6 - Y0) / VX | 0, 0, NY - 1); if (o.nature && o.f(X0 + x * VX, h, X0 + z * VX) > -2.2 && alt[(y >> 1) * AX * AX + (z >> 1) * AX + (x >> 1)]) etat[(z * NX + x) * 4 + 3] = 0; } cEtat.marquer(o.x0, za, o.x1, zf); }
const SIN = Float32Array.from({ length: 4097 }, (_, i) => Math.sin(i / 4096 * Math.PI * 2)), KS = 4096 / (Math.PI * 2), sn = v => { v *= KS; const i = Math.floor(v), f = v - i, k = i & 4095, a = SIN[k]; return a + (SIN[k + 1] - a) * f; }; // sinus en table : ces bruits se calculent des milliers de fois par explosion
const bruitD = (x, y, z) => sn(x * .9 + z * .37) * sn(y * .8 + x * .21) * .5 + sn(z * 1.3 + y * .5) * sn(x * .47 - z * .61) * .5;
const faits = []; // un sort qui creuse à chaque image au même endroit : une fois suffit, chaque trou fait refabriquer du terrain et des ombres
export const creuser = (x, y, z, r, nature = BRUT, fini) => { if (!fini) { const t = performance.now(); while (faits.length && t - faits[0].t > 300) faits.shift(); for (const f of faits) { const d = hy3(x - f.x, y - f.y, z - f.z); if (f.r > r * .93 && (d < r * .32 || t - f.t < 45 && d < r * .8)) return f.o; } if (faits.length < 40) faits.push({ x, y, z, r, t, o: null }); } const e = Math.min(r * .16, 2.6); const o = modifier(x - r - 5, y - r - 5, z - r - 5, x + r + 5, y + r + 5, z + r + 5, (a, b, c) => { const X = a - x, Y = (b - y) * 1.12, Z = c - z, d = r - Math.sqrt(X * X + Y * Y + Z * Z); return d < -6 - e || d > 6 + e ? d : d + bruitD(a, b, c) * e; }, 0, nature, fini); if (!fini && faits.length) faits[faits.length - 1].o = o; return o; }; // loin du bord, le bruit ne change rien
export const boule = (x, y, z, r, nature = BRUT, fini) => { const e = Math.min(r * .2, 2); return modifier(x - r - 5, y - r - 5, z - r - 5, x + r + 5, y + r + 5, z + r + 5, (a, b, c) => { const X = a - x, Y = b - y, Z = c - z, d = r - Math.sqrt(X * X + Y * Y + Z * Z); return d < -6 - e || d > 6 + e ? d : d + bruitD(a, b, c) * e; }, 1, nature, fini); };

// ---------- blocs détachés : ils tombent, ou obéissent à un sort ----------
export const corps = [];
class Corps { // un morceau du monde devenu objet
  constructor(S, sx, sy, sz, ox, oy, oz, nb) {
    const c = [sx * VX / 2, sy * VX / 2, sz * VX / 2]; this.s = S; this.dim = [sx, sy, sz]; this.nb = nb; this.r = Math.cbrt(nb * VX ** 3 / 4.19) + .5; this.p = new THREE.Vector3(X0 + ox * VX + c[0], Y0 + oy * VX + c[1], X0 + oz * VX + c[2]); this.v = new THREE.Vector3; this.w = new THREE.Vector3; this.q = new THREE.Quaternion; this.g = new THREE.Group; this.age = 0; this.libre = true; this.mage = QUI.m;
    const pts = []; for (let z = 0; z < sz; z += 32) for (let y = 0; y < sy; y += 32) for (let x = 0; x < sx; x += 32) { const nx = Math.min(32, sx - x), ny = Math.min(32, sy - y), nz = Math.min(32, sz - z), g = forme(mailler(S, sx, sy, sz, x, y, z, nx, ny, nz, 1, 0, false, BRUT)); if (!g) continue; const M = matRoche(true); M.uniforms.uOrig.value.set(X0 + (ox + x) * VX, Y0 + (oy + y) * VX, X0 + (oz + z) * VX); if (M.userData.ombre) M.userData.ombre.uniforms = M.uniforms;
      const m = ombreur(new THREE.Mesh(g, M), 1 | OMB_A | OMB_B); m.position.set(x * VX - c[0], y * VX - c[1], z * VX - c[2]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(24, 24, 24), 44); this.g.add(m); const a = g.attributes.aP.array; for (let i = 0; i < 10; i++) { const k = (Math.random() * a.length / 4 | 0) * 4; pts.push(new THREE.Vector3(a[k] / 512 + m.position.x, a[k + 1] / 512 + m.position.y, a[k + 2] / 512 + m.position.z)); } }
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
  for (let k = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const X = X0 + (x0 + i) * VX, Y = Y0 + (y0 + j) * VX, Z = X0 + (z0 + k) * VX, d = r - hy3(X - x, Y - y, Z - z) + bruitD(X, Y, Z) * r * .16, v = Math.min(D[(y0 + j) * N2 + (z0 + k) * NX + x0 + i], 128 + d * (32 / VX)); if (i && j && k && i < sx - 1 && j < sy - 1 && k < sz - 1 && v > 0) { S[j * sx * sz + k * sx + i] = v; if (v > 128) nb++; } }
  if (nb < 12) return null; creuser(x, y, z, r * 1.02, BRUT); majMatiere(1e9); return new Corps(S, sx, sy, sz, x0, y0, z0, nb);
}
const G = 3, GX = Math.ceil(NX / G), GY = NY / G, marque = new Int32Array(GX * GX * GY); let tampon2 = 1; export const ancres = MONDE.ancres.map(a => ({ x: a[0], y: a[1], z: a[2], r: a[3], vie: 1 }));
const pleinG = (i, j, k) => D[Math.min(NY - 1, j * G + 1) * N2 + Math.min(NX - 1, k * G + 1) * NX + Math.min(NX - 1, i * G + 1)] > 128;
const PILE = new Int32Array(160000), LOT = new Int32Array(26008), PX = [0, 1, -1, 0, 0, 0], PY = [1, 0, 0, 0, 0, -1], PZ = [0, 0, 0, 1, -1, 0];
function effondrer(o) { // les morceaux que plus rien ne porte se décrochent
  const caisse = new Set; for (const a of ancres) if (a.vie > 0) for (let e = -1; e < 2; e++) caisse.add((Math.floor(versY(a.y) / G) + e) * GX * GX + Math.floor(vers(a.z) / G) * GX + Math.floor(vers(a.x) / G));
  tampon2 += 2; const vu = tampon2, porte = tampon2 + 1; let n = 0; const e = v => serre(v / G | 0, 0, GX - 1);
  for (let j = Math.max(1, (o.y0 / G | 0) - 1); j <= Math.min(GY - 1, (o.y1 / G | 0) + 1); j++) for (let k = e(o.z0 - G); k <= e(o.z1 + G); k++) for (let i = e(o.x0 - G); i <= e(o.x1 + G); i++) { const c0 = j * GX * GX + k * GX + i; if (marque[c0] >= vu || !pleinG(i, j, k)) continue;
    let np = 1, nl = 0, ok = false; PILE[0] = c0; marque[c0] = vu; while (np) { const c = PILE[--np], y = c / (GX * GX) | 0, z = (c / GX | 0) % GX, x = c % GX; LOT[nl++] = c; if (y <= 1 || caisse.has(c) || nl > 26000) { ok = true; break; }
      for (let t = 0; t < 6; t++) { const X = x + PX[t], Y = y + PY[t], Z = z + PZ[t]; if (X < 0 || Z < 0 || X >= GX || Z >= GX || Y >= GY) continue; const q = Y * GX * GX + Z * GX + X, m = marque[q]; if (m === porte) { ok = true; break; } if (m === vu || !pleinG(X, Y, Z)) continue; marque[q] = vu; PILE[np++] = q; } if (ok) break; }
    if (ok) { for (let c = 0; c < nl; c++) marque[LOT[c]] = porte; for (let c = 0; c < np; c++) marque[PILE[c]] = porte; continue; } const lot = Array.from(LOT.subarray(0, nl));
    if (lot.length < 2 || ++n > 5) { if (lot.length < 2) continue; } detacher(lot); }
}
function detacher(lot) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = 0, y1 = 0, z1 = 0; for (const c of lot) { const y = c / (GX * GX) | 0, z = (c / GX | 0) % GX, x = c % GX; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const ox = Math.max(1, x0 * G - 2), oy = Math.max(1, y0 * G - 2), oz = Math.max(1, z0 * G - 2), sx = Math.min(NX - 2, x1 * G + 4) - ox + 1, sy = Math.min(NY - 1, y1 * G + 4) - oy + 1, sz = Math.min(NX - 2, z1 * G + 4) - oz + 1, S = new Uint8Array(sx * sy * sz), pres = new Uint8Array(sx * sy * sz); let nb = 0;
  for (const c of lot) { const Y = (c / (GX * GX) | 0) * G, Z = ((c / GX | 0) % GX) * G, X = (c % GX) * G; for (let j = -1; j < 4; j++) for (let k = -1; k < 4; k++) for (let i = -1; i < 4; i++) { const a = X + i - ox, b = Y + j - oy, d = Z + k - oz; if (a > 0 && b > 0 && d > 0 && a < sx - 1 && b < sy - 1 && d < sz - 1) pres[b * sx * sz + d * sx + a] = 1; } }
  garder(ox, oy, oz, ox + sx, oy + sy, oz + sz); for (let j = 0; j < sy; j++) for (let k = 0; k < sz; k++) for (let i = 0; i < sx; i++) { const q = j * sx * sz + k * sx + i; if (!pres[q]) continue; const w = (oy + j) * N2 + (oz + k) * NX + ox + i; S[q] = D[w]; if (D[w] > 128) nb++; D[w] = 0; }
  colonnes(ox, oz, ox + sx - 1, oz + sz - 1); salir(ox, oy, oz, ox + sx, oy + sy, oz + sz); if (nb < 10) return; const b = new Corps(S, sx, sy, sz, ox, oy, oz, nb); b.w.set((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5).multiplyScalar(6 / (b.r + 3)); b.v.y = -1; return b; }
export function majCorps(dt) { for (const b of [...corps]) sous(b.mage, () => b.maj(dt)); if (guet && !file.length && (guet.t -= dt) < 0) { const o = guet.o; guet = null; effondrer(o); } }

// ---------- cartes de surface ----------
const MT = new Uint16Array(N2 * 2), OH = new Float32Array(N2), demi = THREE.DataUtils.toHalfFloat; let tMap = 0, rang = -1;
export let toits = null; export const couvrir = t => { toits = t; mapSale = true; }; // hauteur des immeubles, pour leur ombre au loin
const aire = { a0: 0, a1: 0, b0: 0, b1: 0, g: 1, h: 0 };
export function majCartes(force) { // l'ombre portée court dans l'axe du soleil, ligne après ligne : on part de ce qui a changé et on s'arrête quand plus rien ne bouge
  const sx = SOLEIL.x, sz = SOLEIL.z, m = Math.max(Math.abs(sx), Math.abs(sz)), px = sx / m, pz = sz / m, ta = SOLEIL.y / m * VX, enZ = Math.abs(sz) >= Math.abs(sx), A = aire, inv = enZ ? pz >= 0 : px >= 0;
  if (force) { rang = -1; mapSale = true; }
  if (rang < 0) { if (!mapSale || (!force && performance.now() - tMap < 160)) return; tMap = performance.now(); mapSale = false; const M = NX - 1, Z = zoneS, a0 = serre(enZ ? Z.z0 : Z.x0, 0, M), a1 = serre(enZ ? Z.z1 : Z.x1, 0, M); if (force) Object.assign(A, { a0: 0, a1: M, b0: 0, b1: M }); else Object.assign(A, { a0: inv ? M - a1 : a0, a1: inv ? M - a0 : a1, b0: serre(enZ ? Z.x0 : Z.z0, 0, M), b1: serre(enZ ? Z.x1 : Z.z1, 0, M) }); A.g = A.b1; A.h = A.b0; rang = A.a0; }
  let budget = force ? 1e12 : 45000, a = rang;
  for (; a < NX && budget > 0; a++) { const dans = a <= A.a1, r0 = Math.max(0, Math.min(dans ? A.b0 : NX, A.g - 2)), r1 = Math.min(NX - 1, Math.max(dans ? A.b1 : -1, A.h + 2)); if (r1 < r0 || !dans && A.h < A.g) { a = NX; break; } budget -= r1 - r0 + 8; let g = NX, d = -1;
    for (let b = r0; b <= r1; b++) { const z = enZ ? (inv ? NX - 1 - a : a) : b, x = enZ ? b : (inv ? NX - 1 - a : a), q = z * NX + x, fx = x + px, fz = z + pz, X = Math.floor(fx), Z = Math.floor(fz); let s = -30; if (X >= 0 && Z >= 0 && X < NX - 1 && Z < NX - 1) { const u = enZ ? fx - X : fz - Z, k = Z * NX + X, k2 = enZ ? k + 1 : k + NX; s = toits ? (Math.max(OH[k], haut[k], toits[k]) * (1 - u) + Math.max(OH[k2], haut[k2], toits[k2]) * u) - ta : (Math.max(OH[k], haut[k]) * (1 - u) + Math.max(OH[k2], haut[k2]) * u) - ta; }
      if (Math.abs(s - OH[q]) > .004) { if (b < g) g = b; if (b > d) d = b; } else if (!dans) continue; OH[q] = s; MT[q * 2] = demi(haut[q]); MT[q * 2 + 1] = demi(s); }
    if (dans) { g = Math.min(g, A.b0); d = Math.max(d, A.b1); } A.g = g; A.h = d; if (d >= g) { const l = inv ? NX - 1 - a : a; if (enZ) cMap.marquer(g, l, d, l); else cMap.marquer(l, g, l, d); } }
  rang = a >= NX ? -1 : a; }
export const etatSol = () => etat; export const salirEtat = (x0 = 0, z0 = 0, x1 = NX, z1 = NX) => cEtat.marquer(x0, z0, x1, z1);
export const envoyerCartes = (r, cam) => { const x = (cam.x - X0) / VX, z = (cam.z - X0) / VX; const n = trame.ecoule() > 9 ? 3 : 1; cMap.envoyer(r, 24 / n, x, z); cEtat.envoyer(r, 12 / n, x, z); };
export let sol0 = null; // carte du sol d'origine
const image = src => new Promise((ok, ko) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => ko(Error('image absente : ' + src)); i.src = src; });
const teindre = () => { for (const [x, y, z, r, n] of MONDE.natures) { const e = v => (v - X0) / VX / 2, f = v => (v - Y0) / VX / 2, R = r / VX / 2; for (let j = Math.max(0, f(y) - R | 0); j <= Math.min(AY - 1, f(y) + R); j++) for (let k = Math.max(0, e(z) - R | 0); k <= Math.min(AX - 1, e(z) + R); k++) for (let i = Math.max(0, e(x) - R | 0); i <= Math.min(AX - 1, e(x) + R); i++) if (hy3(i - e(x), j - f(y), k - e(z)) < R + .5) alt[j * AX * AX + k * AX + i] = n; } };
function crateres() { // un bassin pour chaque lac de lave, au niveau du bord le plus bas
  const col = (x, z) => { const q = (vers(z) | 0) * NX + (vers(x) | 0); for (let y = NY - 2; y > 0; y--) if (D[y * N2 + q] > 128) return Y0 + y * VX; return 0; };
  for (const l of MONDE.laves) { const [x, , z, r] = l, R = r * 1.5; let m = 1e9; for (let i = 0; i < 24; i++) m = Math.min(m, col(x + Math.cos(i * .2618) * R * 1.1, z + Math.sin(i * .2618) * R * 1.1)); l[1] = m - .9; const cy = l[1] + R * .55, q = hy2(R, R * .55), n = Math.ceil(q / VX) + 2, i0 = vers(x) | 0, k0 = vers(z) | 0, j0 = (cy - Y0) / VX | 0;
    for (let j = Math.max(1, j0 - n); j <= Math.min(NY - 1, j0 + n); j++) for (let k = k0 - n; k <= k0 + n; k++) for (let i = i0 - n; i <= i0 + n; i++) { const X = X0 + i * VX, Z = X0 + k * VX, d = q - hy3(X - x, (Y0 + j * VX - cy), Z - z) + Math.sin(X * .7) * Math.sin(Z * .8) * .7; if (d < -4) continue; const o = j * N2 + k * NX + i, v = serre(128 - d / VX * 32, 0, 255); if (v < D[o]) D[o] = v; } } }
function ouvrirMer() { // là où il n'y avait qu'une dalle plate, on retire les cellules : le fond de la mer prend la suite
  const S = -13.4; modeler(haut, NX, VX, X0, S); for (let k = 0; k < NX; k++) for (let i = 0; i < NX; i++) { const q = k * NX + i; if (haut[q] >= S) continue; const x = X0 + i * VX, z = X0 + k * VX; if (rive(x, z) > 3.5) for (let y = 0, o = q; y < 5; y++, o += N2) D[o] = 0; haut[q] = Math.max(haut[q] < -13.9 ? -99 : haut[q], fondEn(x, z)); } }
export async function charger(sc, souffle) {
  scene = sc; mat = matRoche(false); convoi = new Convoi(sc, mat, { nom: 'relief', attributs: [['aP', Int16Array], ['aN', Int8Array], ['aM', Uint8Array]], ri: 8, calques: 1 | VUE | REFL | OMB_A | OMB_B, ordre: .5 }); /* après ce qui est tout près, avant le ciel */ if (COMBAT) await HT.batirRelief(D, haut, { NX, NY, VX, X0, Y0, N2 }, souffle); else { const c = document.createElement('canvas'); c.width = 4096; c.height = 512; const g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }), ims = [0, 1, 2, 3].map(q => image(`img/monde${q}.webp`));
    for (let q = 0; q < 4; q++) { const im = await ims[q], ox = q % 2 * 512, oz = (q >> 1) * 512; for (let l = 0; l < 4; l++) { g.drawImage(im, 0, -l * 512); const d = g.getImageData(0, 0, 4096, 512).data; for (let t = 0; t < 8; t++) for (let h = 0; h < 3; h++) { const s = (l * 8 + t) * 3 + h; for (let z = 0; z < 512; z++) { let o = s * N2 + (oz + z) * NX + ox, p = (z * 4096 + t * 512) * 4 + h; for (let x = 0; x < 512; x++, p += 4) D[o++] = d[p]; } } await souffle(); } } c.width = 1; }
  const lireImage = async (src, w, h) => { const im = await image(src), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return new Uint8Array(g.getImageData(0, 0, w, h).data.buffer); };
  if (COMBAT) { const q = HT.surfaces(haut, NX, VX, X0); etat = q.etat; biome = q.biome; U.uPlan.value = q.plan; } else { etat = await lireImage('img/sol.webp', NX, NX); Pn.depouiller(etat, NX, VX, X0); biome = await lireImage('img/biome.webp', 512, 256); } sol0 = etat.slice(); const tb = new THREE.DataTexture(biome, 512, 256); tb.minFilter = tb.magFilter = THREE.LinearFilter; tb.needsUpdate = true; U.uBiome.value = tb;
  mapTex = new THREE.DataTexture(MT, NX, NX, THREE.RGFormat, THREE.HalfFloatType); mapTex.minFilter = mapTex.magFilter = THREE.LinearFilter; U.uMap.value = mapTex; etatTex = new THREE.DataTexture(etat, NX, NX); etatTex.minFilter = etatTex.magFilter = THREE.LinearFilter; U.uEtat.value = etatTex; etatTex.needsUpdate = mapTex.needsUpdate = true; cMap = new Carreaux(mapTex, MT, NX, 32, 'hf2'); cEtat = new Carreaux(etatTex, etat, NX, 32, 'ub4');
  if (!COMBAT || MONDE.laves.length) crateres(); if (!COMBAT) Pn.tailler(D, { NX, NY, VX, X0, Y0, N2 }); haut.fill(-99); for (let y = NY - 1; y > 0; y--) { const o = y * N2, b = o - N2, h = Y0 + (y - 1) * VX; for (let q = 0; q < N2; q++) { const v = D[b + q]; if (v > 128 && haut[q] === -99 && D[o + q] <= 128) haut[q] = h + (v - 128) / (v - D[o + q]) * VX; } if (y % 16 === 0) await souffle(); } ouvrirMer(); await souffle();
  teindre(); mapSale = true; majCartes(true); await souffle(); for (let k = 0; k < NB; k++) for (let i = 0; i < NB; i++) blocs.push(new Bloc(i, k)); for (let j = 0; j < NCY; j++) for (let k = 0; k < NCX; k++) for (let i = 0; i < NCX; i++) { const t = new Tuile(i, j, k), b = blocs[(k / BC | 0) * NB + (i / BC | 0)]; t.b = b; b.t.push(t); tuiles.push(t); }
  for (let i = 0; i < blocs.length; i++) { blocs[i].faire(); if (i % 4 === 3) await souffle(); }
}
let biome; const RG = ['givre', 'canyon', 'volcan', 'cristal', 'foret', 'lagune'];
export function region(x, z) { if (COMBAT) return HT.region(x, z); const i = serre((x - X0) / (NX * VX) * 256 | 0, 0, 255), k = serre((z - X0) / (NX * VX) * 256 | 0, 0, 255), p = (k * 512 + i) * 4; let m = 'valbrume', v = 110; for (let c = 0; c < 6; c++) { const w = biome[p + (c > 2 ? 1024 : 0) + c % 3]; if (w > v) { v = w; m = RG[c]; } } if (m === 'valbrume') { const [cx, cz, r] = MONDE.regions.celeste; if (hy2(x - cx, z - cz) < r * .85) m = 'celeste'; } return m; }
// un lieu posé de toutes pièces au-dessus de la mer (envers.js) : ses cubes d'abord redeviennent neufs
export function remettre(x0, z0, x1, z1) { const e = v => serre(vers(v) / C | 0, 0, NCX - 1), i0 = e(x0), i1 = e(x1), k0 = e(z0), k1 = e(z1), l = []; file.length = 0; guet = null; for (const b of [...corps]) if (b.p && b.p.x > x0 && b.p.x < x1 && b.p.z > z0 && b.p.z < z1) b.finir();
  for (const c of [...copies.keys()]) { const [i, k, j] = coin(c); if (i / C < i0 || i / C > i1 || k / C < k0 || k / C > k1) continue; const S = copies.get(c); let o = 0; for (let y = j; y < j + C; y++) for (let z = k; z < k + C; z++) { D.set(S.subarray(o, o + C), y * N2 + z * NX + i); o += C; } for (let y = j >> 1; y < j + C >> 1; y++) for (let z = k >> 1; z < k + C >> 1; z++) { const q = y * AX * AX + z * AX + (i >> 1); alt.fill(0, q, q + C / 2); } copies.delete(c); l.push([i, j, k]); }
  for (let z = k0 * C; z < k1 * C + C; z++) { const q = (z * NX + i0 * C) * 4; etat.set(sol0.subarray(q, q + (i1 - i0 + 1) * C * 4), q); } cEtat.marquer(i0 * C, k0 * C, i1 * C + C - 1, k1 * C + C - 1); for (const [i, j, k] of l) { colonnes(i, k, i + C - 1, k + C - 1); salir(i, j, k, i + C, j + C, k + C); } }
export function semerSol(x0, z0, x1, z1, f) { const e = v => serre(vers(v) | 0, 0, NX - 1); for (let z = e(z0); z <= e(z1); z++) for (let x = e(x0); x <= e(x1); x++) { const h = f(X0 + x * VX, X0 + z * VX); if (h === undefined) continue; const q = (z * NX + x) * 4; etat[q] = etat[q + 1] = etat[q + 2] = 0; etat[q + 3] = h; } cEtat.marquer(e(x0), e(z0), e(x1), e(z1)); } // f : 255 de l'herbe, 0 la roche nue
export function refaire() { // la carte redevient neuve
  for (const [c, S] of copies) { const i = c % NCX, k = (c / NCX | 0) % NCX, j = c / (NCX * NCX) | 0; let o = 0; for (let y = j * C; y < j * C + C; y++) for (let z = k * C; z < k * C + C; z++) { D.set(S.subarray(o, o + C), y * N2 + z * NX + i * C); o += C; } } const l = [...copies.keys()]; copies.clear();
  etatRelief.gen++; versions.clear(); refaireFond(); alt.fill(0); teindre(); file.length = 0; guet = null; for (const b of [...corps]) b.finir(); for (const a of ancres) a.vie = 1; etat.set(sol0); cEtat.marquer(0, 0, NX, NX); apres = () => liquide.raz?.(); for (const c of l) { const i = c % NCX * C, k = (c / NCX | 0) % NCX * C, j = (c / (NCX * NCX) | 0) * C; colonnes(i, k, i + C - 1, k + C - 1); salir(i, j, k, i + C, j + C, k + C); } apres(); }
let apres = null;
// comparer et recopier un cube de 32 cellules : à deux, le relief de l'hôte fait foi
const coin = c => [c % NCX * C, (c / NCX | 0) % NCX * C, (c / (NCX * NCX) | 0) * C], versions = new Map;
export const occupe = () => file.length > 0 || !!guet, cubes = () => copies.keys(), version = c => versions.get(c) || 0, cubeValable = c => Number.isInteger(c) && c >= 0 && c < NCX * NCX * NCY;
export function lireCube(c) { const [i, k, j] = coin(c), S = new Uint8Array(C * C * C); let o = 0; for (let y = j; y < j + C; y++) for (let z = k; z < k + C; z++) { const q = y * N2 + z * NX + i; S.set(D.subarray(q, q + C), o); o += C; } return S; }
export function signature(c) { const [i, k, j] = coin(c), s = new Float64Array(64); for (let y = 0; y < C; y++) for (let z = 0; z < C; z++) { const q = (y + j) * N2 + (z + k) * NX + i, b = (y >> 3) * 16 + (z >> 3) * 4; for (let x = 0; x < C; x++) s[b + (x >> 3)] += D[q + x]; } return Uint8Array.from(s, v => Math.round(v / 512)); }
export function poserCube(c, S) { const [i, k, j] = coin(c); garder(i, j, k, i + C - 1, j + C - 1, k + C - 1); let o = 0; for (let y = j; y < j + C; y++) for (let z = k; z < k + C; z++) { D.set(S.subarray(o, o + C), y * N2 + z * NX + i); o += C; } colonnes(i, k, i + C - 1, k + C - 1); salir(i, j, k, i + C, j + C, k + C); }
export function echantillon() { const S = new Uint8Array(512); for (const i of [219, 220, 227, 228, 283, 284, 291, 292]) S[i] = 255; const c = new Corps(S, 8, 8, 8, 200, 90, 200, 8); c.libre = false; return () => c.finir(); }
export const triTuiles = () => tuiles;
