/* BAGARRE GÉNÉRALE — modèles, matériau, squelette et mélange d'animations.
   Chaque modèle est un .bin compressé sorti de Blender (voir atelier/kit.py : export). */
import * as T from '../lib/three.min.js'; import { ENCRE, PIXEL, HORREUR, bruits } from './style.js';
export { T };
export const MAXOS = 44;
const cache = new Map();
async function degonfler(r) {
  const b = await r.arrayBuffer(); const u = new Uint8Array(b); if (u[0] !== 0x1f || u[1] !== 0x8b) return b; // déjà décompressé par le serveur
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export function charger(url) {
  if (!cache.has(url)) cache.set(url, (async () => {
    for (let essai = 0; ; essai++) { try { const r = await fetch(globalThis.EXT ? url.replace('.bin', '.json') : url); if (!r.ok) throw new Error(url + ' ' + r.status); return lire(await degonfler(globalThis.EXT ? new Response(Uint8Array.from(atob((await r.json())[0]), (c) => c.charCodeAt(0))) : r)); } catch (e) { if (essai > 2) { cache.delete(url); throw e; } await new Promise((k) => setTimeout(k, 400 * (essai + 1))); } }
  })());
  return cache.get(url);
}
const legere = (g, ix) => { const n = new T.BufferGeometry(); for (const k of Object.keys(g.attributes)) n.setAttribute(k, g.attributes[k]); n.setIndex(new T.BufferAttribute(ix, 1)); return n; };
function lire(b) {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n;
  const pr = (T_, k) => { const a = new T_(b, o, k); o += a.byteLength; o += (4 - o % 4) % 4; return a; };
  const g = new T.BufferGeometry(), nv = h.nv;
  g.setAttribute('position', new T.BufferAttribute(pr(Uint16Array, nv * 3), 3)); g.setAttribute('nor', new T.BufferAttribute(pr(Int8Array, nv * 4), 4, true)); g.setAttribute('col', new T.BufferAttribute(pr(Uint8Array, nv * 4), 4, true));
  g.setAttribute('mt', new T.BufferAttribute(pr(Uint8Array, nv * 2), 2, true)); g.setAttribute('peau', new T.BufferAttribute(pr(Uint8Array, nv * 4), 4, false)); g.setIndex(new T.BufferAttribute(pr(h.g32 ? Uint32Array : Uint16Array, h.nt * 3), 1));
  const nb = h.bones.length; h.par = h.bones.map((q) => q.p); h.repos = h.bones.map((q) => q.x); h.rel = h.bones.map((q, i) => q.p < 0 ? q.x : q.x.map((v, k) => v - h.bones[q.p].x[k])); h.idx = {}; h.bones.forEach((q, i) => (h.idx[q.n] = i));
  for (const c of Object.values(h.clips)) { c.q = pr(Int16Array, c.n * nb * 4); c.p = pr(Int16Array, c.n * c.mv.length * 3); }
  h.geo = h.geoL = g; h.nb = nb; if (h.nl) { const d = pr(h.g32 ? Uint32Array : Uint16Array, h.nl * 3), ix = d.slice(); for (let i = 3; i < ix.length; i++) ix[i] += ix[i - 3]; h.geoL = legere(g, ix); } return h;
}
/* encombrement réel d'un modèle ou d'un objet isolé : hauteur, largeur, point le plus bas */
export function mesure(h) {
  if (h.mes) return h.mes; const p = h.geo.attributes.position.array, ix = h.geo.index.array, a = [9e9, 9e9, 9e9], b = [-9e9, -9e9, -9e9]; for (const i of ix) for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; }
  const d = (k) => (b[k] - a[k]) * h.sc; return (h.mes = { h: d(1), l: Math.max(d(0), d(2)), bas: a[1] * h.sc + h.lo[1] });
}
/* sépare un modèle « objets » en une géométrie par os */
export function decouper(h) {
  const r = {}, sk = h.geo.attributes.peau.array, tri = (g, b) => { const ix = g.index.array, l = []; for (let i = 0; i < ix.length; i += 3) if (sk[ix[i] * 4] === b) l.push(ix[i], ix[i + 1], ix[i + 2]); return legere(h.geo, new (h.g32 ? Uint32Array : Uint16Array)(l)); };
  h.bones.forEach((q, b) => { if (b) r[q.n] = { ...h, geo: tri(h.geo, b), geoL: tri(h.geoL, b), clips: {}, nom: q.n }; }); return r;
}

/* ---------- matériau unique : tout le jeu est éclairé de la même façon */
export const LUM = { uSol: { value: new T.Vector3(.45, .8, .4).normalize() }, uSolC: { value: new T.Color(2.2, 2.0, 1.75) }, uCiel: { value: new T.Color(.75, .85, 1.05) }, uTerre: { value: new T.Color(.42, .36, .32) }, uBrume: { value: new T.Color(.7, .8, .9) }, uBrumeD: { value: new T.Vector2(45, 110) }, uOmb: { value: null }, uOmbF: { value: .5 }, uT: { value: 0 }, uJour: { value: 1 }, uTrait: { value: new T.Vector3(.034, .004, 1) }, uGrain: { value: bruits(T) }, uPlie: { value: 1 }, uBout: { value: 0 }, uGr: { value: new T.Vector3(1 / 256, .035, 1) }, uPas: { value: 3.4 }, uFlam: { value: 1 }, uMasq: { value: 0 } };
export const OMBRE_ZONE = [17, 24]; // demi-largeur, demi-longueur couvertes par la carte d'ombres
const VS_OS = `
uniform vec4 uOs[${MAXOS * 3}]; uniform vec3 uLo; uniform float uSc; attribute vec4 nor, col, peau; attribute vec2 mt;
mat4x3 os_(float i){ int k=int(i+.5)*3; vec4 a=uOs[k],b=uOs[k+1],c=uOs[k+2]; return mat4x3(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z,a.w,b.w,c.w); }
void peau_(out vec3 p,out vec3 n){ vec3 v=position*uSc+uLo; float w=peau.z/255.; mat4x3 M=os_(peau.x)*w; if(w<.996) M+=os_(peau.y)*(1.-w); p=M*vec4(v,1.); n=mat3(M[0],M[1],M[2])*nor.xyz; }`;
export const GLSL_OMB = `
uniform sampler2D uOmb; uniform float uOmbF;
float ombre_(vec3 w){ vec2 u=vec2(w.x/${(OMBRE_ZONE[0] * 2).toFixed(1)}+.5,.5-w.z/${(OMBRE_ZONE[1] * 2).toFixed(1)}); vec2 e=vec2(1.1/1024.,1.1/1448.); float s=texture2D(uOmb,u).r*2.; s+=texture2D(uOmb,u+e).r+texture2D(uOmb,u-e).r+texture2D(uOmb,u+vec2(e.x,-e.y)).r+texture2D(uOmb,u+vec2(-e.x,e.y)).r; vec2 bo=step(vec2(.004),u)*step(u,vec2(.996)); return 1.-uOmbF*s/6.*bo.x*bo.y; }`;
/* encre : tout est rendu comme un lavis posé sur du blanc, le papier est ajouté à la fin (scene.js). pixel : couleurs brutes, la palette est appliquée à la fin. */
export const GLSL_FIN = `
uniform vec3 uBrume; uniform vec2 uBrumeD; uniform sampler2D uGrain; uniform vec3 uGr;
vec3 aff_(vec3 c){ return pow(clamp(c,0.,1.),vec3(1./2.2)); }
${ENCRE ? `
/* s : couleur de la matière (affichage) ; o : encre ajoutée par l'ombre ; f : force du pigment */
vec3 lavis_(vec3 s,float o,float f){ float mx=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b)),l=dot(s,vec3(.3,.58,.12)); float sa=(mx-mn)/max(mx,.04); vec3 P=mix(vec3(1.),s/max(mx,.04),clamp(sa*1.7,0.,1.)*f); P=mix(P,vec3(dot(P,vec3(.3,.58,.12))),.16); float n=smoothstep(.55,.06,l); return P*exp(-(1.9*n+.26*(1.-l)+o)*vec3(1.,.965,.88)); }
vec3 ton_(vec3 c){ return aff_(c); }` : HORREUR ? `
/* le burin : des traits réguliers à l'écran quelle que soit la distance (la trame se dédouble en douceur), plus ou moins larges selon la lumière t.
   s : coordonnée qui avance d'un trait à l'autre ; g : sa variation par pixel ; e : écart voulu entre deux traits, en pixels */
uniform float uPas;
float burin_(float s,float g,float t,float e){ float L=log2(1./(max(g,1e-6)*e)), F=floor(L), f=L-F, k=exp2(F), p=e*exp2(f), u=s*k; float a=abs(fract(u+.5)-.5)*p, b=abs(fract(u)-.5)*p, w=clamp(t,0.,1.)*.5*p/(1.+f), w2=w*f; return max(clamp(w-a+.5,0.,1.)*min(1.,w*1.7),clamp(w2-b+.5,0.,1.)*min(1.,w2*1.7)); }
float pente_(float s){ return length(vec2(dFdx(s),dFdy(s))); }
const vec3 OSSEUX=vec3(.945,.905,.815), SANG=vec3(.86,.07,.06);
/* encre d'une couleur : tout devient os, sauf le rouge, qui reste du sang */
vec3 encre_(vec3 c){ float mx=max(c.r,max(c.g,c.b)), l=dot(c,vec3(.3,.58,.12)); float ro=smoothstep(.45,.80,(c.r-max(c.g,c.b))/max(mx,.02)); float bl=smoothstep(.45,.75,(c.b-c.r)/max(mx,.02)); return mix(mix(mix(vec3(max(l,mx*.8)),c,.30)*OSSEUX,vec3(.24,.62,.98)*min(1.,mx*1.5),bl),SANG*min(1.,mx*1.5),ro); }
vec3 ton_(vec3 c){ return aff_(c); }` : `
vec3 ton_(vec3 c){ c=aff_(c); return clamp((c-.04)*1.06,0.,1.); }`}`;
const VS = VS_OS + `
varying vec3 vN,vW,vC; varying vec3 vM; varying vec3 vL; varying float vQ;
uniform vec3 uEq; uniform vec3 uEcr;
void main(){ vec3 p,n; peau_(p,n); p*=uEcr; n/=uEcr; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vL=position*uSc+uLo; vN=normalize(mat3(modelMatrix)*n); vec3 c=col.rgb*col.rgb; vC=mix(c*uEq/.5,c,col.a); vQ=1.-col.a; vM=vec3(mt.x, mt.y<=.503?mt.y*2.:0., mt.y>.503?(mt.y-.5)*2.:0.); gl_Position=projectionMatrix*viewMatrix*w; }`;
/* lumière à deux tons ; jour_ = couleur au soleil, nuit_ = couleur à l'ombre (tirée du ciel de l'arène) */
export const GLSL_TON = `
vec3 jour_(){ return mix(vec3(1.),uSolC/max(uSolC.r,max(uSolC.g,uSolC.b)),${PIXEL ? '.62' : '.8'})*uJour; }
vec3 nuit_(){ vec3 a=mix(uTerre,uCiel,.72); return a/max(dot(a,vec3(.3,.58,.12)),.05)*uJour*${PIXEL ? '.34' : '.47'}; }`;
const FS = `precision highp float; varying vec3 vN,vW,vC,vM,vL; varying float vQ; uniform vec3 uSol,uSolC,uCiel,uTerre; uniform vec4 uTeinte; uniform float uVis,uGel,uT,uJour,uPlie,uBout,uFlam,uMasq;
${GLSL_FIN}
${GLSL_TON}
#ifdef REC
${GLSL_OMB}
#endif
float bay(vec2 p){ p=floor(mod(p,4.)); float a=mod(p.x*2.+p.y*3.,4.); float b=mod(floor(p.x/2.)+floor(p.y/2.)*2.+a*4.,16.); return (b+.5)/16.; }
void main(){
 ${ENCRE || HORREUR ? 'if(uVis<.99 && texture2D(uGrain,vL.xy*.8+vL.z*.31).g>uVis*1.15) discard;' : 'if(uVis<.99 && bay(gl_FragCoord.xy)>uVis) discard;'}
 vec3 N=normalize(vN), V=normalize(cameraPosition-vW); if(!gl_FrontFacing) N=-N; vec3 C=vC; float r=vM.x, m=vM.y;
 C=mix(C,uTeinte.rgb,uTeinte.a);
 if(uGel>0.){ float f=step(.45,N.y+.35*sin(vL.x*17.+vL.z*13.)*sin(vL.y*19.)); C=mix(C,mix(vec3(.25,.55,.9),vec3(.85,.97,1.),f),uGel*.86); r=mix(r,.12,uGel); }
 float nl=dot(N,uSol), sh=1., dv=max(dot(N,V),0.);
 #ifdef REC
 sh=smoothstep(.62,.72,ombre_(vW));
 float ec=.42;
 #else
 float ec=1.;
 #endif
 vec4 g1=texture2D(uGrain,vL.xy*.42*ec+.11), g2=texture2D(uGrain,vL.zy*.42*ec+.47); float cote=smoothstep(.35,.65,abs(N.x)); vec4 g=mix(g1,g2,cote); float lav=(g1.g+g2.g)*.5;
${ENCRE ? `
 vec3 s=aff_(C); float l=dot(s,vec3(.3,.58,.12)), noir=smoothstep(.55,.06,l);
 float t=min(nl,sh*2.-1.)+(lav-.5)*.62; float e1=smoothstep(.17,.09,t), e2=smoothstep(-.34,-.44,t);
 float o=e1*(.40+.35*noir)+e2*.34+.20*exp(-pow((t-.12)/.05,2.))*(1.-noir)+(lav-.5)*.5;                       // ombre en deux jus, bord du lavis plus chargé
 float poil=mix(texture2D(uGrain,vL.xy*vec2(.9,.55)*ec).b,texture2D(uGrain,vL.zy*vec2(.9,.55)*ec).b,cote); float sec=smoothstep(.50,.66,poil+.22*nl)*noir; o-=sec*1.25*(1.-.5*e1);      // pinceau sec dans les noirs
 float f=.86+.30*(lav-.5); vec3 L=lavis_(s,max(o,-.9),f);
 float blanc=smoothstep(.42,.20,dv)*smoothstep(.0,.3,nl)*(1.-noir)*.75; blanc=max(blanc,smoothstep(.62,.80,nl+(lav-.5)*.6)*(1.-noir)*.42); 
 #ifndef REC
 f+=.34*uPlie; L=mix(L,lavis_(s,max(o,-.9),f),uPlie); blanc*=1.-.55*uPlie;      // en combat, vu de loin : couleurs plus franches
 #endif
 L=mix(L,vec3(1.),blanc);                  // réserves de papier côté lumière
 if(m>.05){ vec3 R=reflect(-V,N); float k=smoothstep(.02,.10,R.y+.16*sin(R.x*3.)); L=mix(L,lavis_(s,.75,f),(1.-k)*m*.8); L=mix(L,vec3(1.),smoothstep(.55,.62,R.y)*step(R.y,.90)*m*.85); }
 L=mix(L,s,clamp(vM.z*1.6,0.,1.));
 #ifdef REC
 float ex=max(abs(vW.x)-10.6,(abs(vW.z)-17.4)*.8); float loin=uPlie*smoothstep(0.,9.5,ex+(lav-.5)*4.); L=mix(L,vec3(1.),loin*.92);
 L=mix(L,vec3(1.),(1.-uPlie)*clamp(smoothstep(13.,34.,length(vW.xz-vec2(0.,6.)))*.72+smoothstep(2.6,-.4,vW.y)*smoothstep(9.,26.,length(vW.xz-vec2(0.,6.)))*.5,0.,.93));
 #endif
 float bd=smoothstep(uBrumeD.x,uBrumeD.y,length(cameraPosition-vW)); L=mix(L,vec3(1.),bd);
 gl_FragColor=vec4(L,1.);` : HORREUR ? `
 float t8=floor(uT*8.); vec2 tr8=vec2(fract(t8*.371),fract(t8*.713)); float mx=max(C.r,max(C.g,C.b)), la=pow(clamp(dot(C,vec3(.3,.58,.12)),0.,1.),.42);
 float ro=smoothstep(.5,.85,(C.r-max(C.g,C.b))/max(mx,.02))*step(.04,mx); la=max(la,ro*.62); la=mix(la,max(la,.62),vQ);
 float jo=smoothstep(-.30,.95,nl); float ton=(.05+.98*la)*(.05+1.02*jo*jo);
 #ifdef REC
 vec2 q=abs(vW.xz)-vec2(5.5,8.6); float lp=max(0.,max(1.-length(q)/5.6,1.-length(vec2(vW.x,abs(vW.z)-12.6))/6.)); ton=ton*(.16+.62*uJour*sh)+la*lp*lp*.8*uFlam*max(0.,.35+.65*dot(N,normalize(vec3(-sign(vW.x)*q.x,1.2,-sign(vW.z)*q.y))));
 float ri=smoothstep(.45,.10,dv)*step(-.2,N.y)*.30; float ex=max(abs(vW.x)-9.8,(abs(vW.z)-16.4)*.8); ton=(ton+ri)*mix(1.,.30,uPlie*smoothstep(0.,9.,ex)); ton*=mix(1.,.55+.45*smoothstep(30.,12.,length(vW.xz-vec2(0.,6.))),1.-uPlie);
 #else
 float ri=smoothstep(.62,.18,dv)*smoothstep(-.55,.25,N.y+.5*N.x*-1.); ton=max(ton,.12*la)+ri*(.30+.34*la); ton*=.80+.25*uJour; ton=mix(ton,ton*1.12+.05,uPlie);          // liseré de lune : la silhouette sort du noir
 #endif
 if(m>.05){ vec3 R=reflect(-V,N); float k=smoothstep(.10,.55,R.y+.2*sin(R.x*3.)); ton=mix(ton,.06+k*.95,m*.8); }
 float po=mix(texture2D(uGrain,vL.xy*vec2(.9,.35)*ec+tr8*.03).b,texture2D(uGrain,vL.zy*vec2(.9,.35)*ec+tr8*.03).b,cote);
 float wo=(texture2D(uGrain,vL.xy*.8*ec+tr8).g+texture2D(uGrain,vL.zy*.8*ec-tr8).g-1.)*.045/ec;
 float s1=(dot(vL,vec3(.20,1.,.34))+wo)*4., s2=(dot(vL,vec3(.92,.42,-.55))-wo)*4.; ton*=.70+.60*po;
 float c1=burin_(s1,pente_(s1),min(ton*1.25,.90),uPas), c2=burin_(s2,pente_(s2),clamp(ton*1.5-.62,0.,.80),uPas*1.15); float c=max(c1,c2);
 vec3 K=mix(encre_(aff_(C/max(mx,.02))),aff_(C/max(mx,.02))*.95+.05,vQ); K=mix(K,OSSEUX,(1.-ro)*(1.-vQ)*.45); if(uTeinte.a>0.) K=mix(K,mix(uTeinte.rgb,OSSEUX,.35),uTeinte.a);
 
 #ifdef REC
 vec3 L=K*c+K*ton*.10;
 #else
 vec3 L=K*max(c,ton*(.10+.42*uPlie));
 #endif
 float em=clamp(vM.z*1.8,0.,1.); vec3 E=aff_(clamp(C*1.7+.03,0.,1.)); L=mix(L,E,em);
 if(uGel>0.) L=mix(L,L*vec3(.55,.85,1.),uGel);
 float bd=smoothstep(uBrumeD.x,uBrumeD.y,length(cameraPosition-vW)); L*=1.-bd;
 gl_FragColor=vec4(L,max(em*(1.-bd),uMasq));` : `
 C*=.74+.42*lav; C*=mix(.62,1.,smoothstep(.30,.36,lav+.10*N.y+.05*g.b)); float gr=dot(C,vec3(.3,.58,.12)); C=mix(vec3(gr)*vec3(1.04,1.,.92),C,.90);       // crasse et coulures
 vec3 J=jour_(), O=nuit_(); float b=step(.10,nl)*sh, b2=step(.62,nl)*sh; vec3 L=C*mix(O,J,b); L=mix(L,C*J*1.38,b2);
 if(m>.05){ vec3 R=reflect(-V,N); float k=step(.05,R.y+.12*sin(R.x*3.)); vec3 M=mix(C*O*.5,C*J*.95,k); M=mix(M,mix(C,vec3(1.),.5)*J*1.2,step(.60,R.y)*step(R.y,.84)*k); L=mix(L,M,min(1.,m*1.1)*(.4+.6*max(b,.4))); }
 L+=uCiel/max(max(uCiel.r,uCiel.g),uCiel.b)*.16*step(dv,.42)*step(.1,N.y+N.x*.4)*uJour;                                                              // contre-jour froid
 L=mix(L,C*2.4+.05,clamp(vM.z*1.8,0.,1.));
 #ifdef REC
 float ex=max(abs(vW.x)-9.8,(abs(vW.z)-16.4)*.8); L*=mix(1.,.34,uPlie*smoothstep(0.,8.,ex)*(1.-clamp(vM.z*2.,0.,1.)));
 #endif
 float bd=smoothstep(uBrumeD.x,uBrumeD.y,length(cameraPosition-vW)); L=mix(L,uBrume,bd);
 gl_FragColor=vec4(ton_(L),1.);`}
}`;
/* le trait : la même forme, gonflée et vue de l'intérieur. Il s'épaissit et s'amincit comme une plume, et pèse plus lourd par-dessous. */
const VT = VS_OS + `
varying vec3 vC,vL; varying float vB; uniform vec3 uEcr,uEq; uniform vec3 uTrait; uniform vec2 uBrumeD; uniform float uPlie;
void main(){ vec3 p,n; peau_(p,n); vec3 q=position*uSc+uLo; p*=uEcr; n/=uEcr; vec4 w=modelMatrix*vec4(p,1.); vec3 N=normalize(mat3(modelMatrix)*n); vec4 v=viewMatrix*w; vec3 nv=mat3(viewMatrix)*N; vL=q; float pl=.70+.78*sin(q.x*5.3+q.y*3.1+1.)*sin(q.y*4.7-q.z*3.9)+.35*sin(q.y*11.+q.x*7.)*sin(q.z*9.)+.55*max(-N.y,0.); pl=max(pl,.12); float px=clamp(uTrait.x*projectionMatrix[1][1]/-v.z,uTrait.y*.6,uTrait.y*2.6)*pl*(1.-nor.w);
 #ifndef REC
 px*=1.+.42*uPlie;
 #endif
 ${HORREUR ? 'px=max(px,uTrait.y*.55)*(1.-nor.w)*(1.05+.5*uPlie);' : ''} vec4 c=projectionMatrix*v; vec2 d=vec2(projectionMatrix[0][0],projectionMatrix[1][1])*nv.xy; vec2 R=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.); d=normalize(d*R+1e-5)/R; c.xy+=d*px*c.w; vec4 rc=projectionMatrix*vec4(v.xy,v.z-(.004-2.4*px*v.z/projectionMatrix[1][1]+nor.w*.4),1.); c.z=rc.z/rc.w*c.w; gl_Position=c; vec3 k=col.rgb*col.rgb; vC=mix(k*uEq/.5,k,col.a); vB=smoothstep(uBrumeD.x,uBrumeD.y,length(v.xyz)); }`;
const FT = HORREUR ? `precision highp float; uniform float uVis,uMasq; void main(){ if(uVis<.7) discard; gl_FragColor=vec4(0.,0.,0.,uMasq); }` : `precision highp float; varying vec3 vC,vL; varying float vB; uniform float uVis; uniform vec4 uTeinte; ${GLSL_FIN.replace(/uniform vec2 uBrumeD;/, '')} void main(){ if(uVis<.7) discard; vec4 g=texture2D(uGrain,vL.xy*.7+vL.zz*.33); if(g.g<.27) discard; float d=.90-.5*smoothstep(.52,.72,g.b)-.35*smoothstep(.40,.27,g.g); vec3 k=mix(vec3(1.),vec3(.07,.065,.085)+.10*vC,clamp(d,.2,1.)); gl_FragColor=vec4(mix(k,vec3(1.),vB),1.); }`;
const VO = VS_OS + `uniform vec3 uSol; uniform vec3 uEcr; varying float vH; void main(){ vec3 p,n; peau_(p,n); p*=uEcr; vec4 w=modelMatrix*vec4(p,1.); float y=max(w.y,0.); vH=w.y; vec2 q=w.xz-uSol.xz/uSol.y*y; gl_Position=vec4(q.x/${OMBRE_ZONE[0].toFixed(1)},-q.y/${OMBRE_ZONE[1].toFixed(1)},0.,1.); }`;
const FO = `precision mediump float; uniform float uVis; varying float vH; void main(){ if(vH<-.05) discard; gl_FragColor=vec4(uVis<.7?.35:1.); }`;
export function materiau(h, { recoit = false, equipe = [.05, .22, .9] } = {}) {
  const u = { uOs: { value: Array.from({ length: MAXOS * 3 }, (_, i) => new T.Vector4(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0, 0)) }, uLo: { value: new T.Vector3(...h.lo) }, uSc: { value: h.sc }, uEq: { value: new T.Vector3(...equipe) }, uEcr: { value: new T.Vector3(1, 1, 1) }, uTeinte: { value: new T.Vector4(1, 1, 1, 0) }, uVis: { value: 1 }, uGel: { value: 0 }, ...LUM };
  const m = new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, defines: recoit ? { REC: 1 } : {}, side: T.DoubleSide });
  m.ombre = new T.ShaderMaterial({ uniforms: u, vertexShader: VO, fragmentShader: FO, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide });
  m.trait = new T.ShaderMaterial({ uniforms: u, vertexShader: VT, fragmentShader: FT, defines: recoit ? { REC: 1 } : {}, side: T.BackSide });
  return m;
}

/* ---------- animation : échantillonnage + fondu enchaîné entre n'importe quelles poses */
export class Anim {
  constructor(h) {
    this.h = h; const n = h.nb; this.q = new Float32Array(n * 4); this.p = new Float32Array(n * 3); this.q0 = new Float32Array(n * 4); this.p0 = new Float32Array(n * 3); this.Q = new Float32Array(n * 4); this.X = new Float32Array(n * 3);
    this.f = 1; this.fd = .15; this.clip = null; this.t = 0; this.v = 1; this.cache = -1; this.sur = null; this.ech(0);
  }
  /* lance un clip ; coup = durée (s) entre maintenant et l'image du coup */
  joue(nom, { fondu = .16, vit = 1, coup = 0, reste = 0, force = false, t = 0 } = {}) {
    const c = this.h.clips[nom]; if (!c) return false; if (this.nom === nom && !force) { this.v = vit; return true; }
    this.q0.set(this.q); this.p0.set(this.p); this.f = 0; this.fd = fondu; this.nom = nom; this.clip = c; this.t = t; this.v = vit; this.coup = coup; this.reste = reste; return true;
  }
  fini() { return !this.clip || (!this.clip.loop && this.t >= this.clip.dur); }
  avance(dt) {
    const c = this.clip; if (c) { let v = this.v; if (this.coup && c.hit) { const th = c.hit * c.dur; if (this.t < th) v *= th / this.coup; else if (this.reste > 0) v *= Math.min(1.6, Math.max(.75, (c.dur - th) / this.reste)); } this.t += dt * v; if (c.loop) { this.t %= c.dur; if (this.t < 0) this.t += c.dur; } else if (this.t > c.dur) this.t = c.dur; }
    if (this.f < 1) this.f = Math.min(1, this.f + dt / this.fd);
    this.ech();
  }
  ech() {
    const h = this.h, nb = h.nb, c = this.clip, q = this.q, p = this.p;
    if (c) {
      const x = c.t1 = Math.min(c.n - 1.0001, this.t / c.dur * (c.n - 1)), i = x | 0, f = x - i, A = i * nb * 4, B = A + nb * 4, k = 1 / 32767; const Q = c.q; for (let j = 0; j < nb * 4; j++) q[j] = (Q[A + j] * (1 - f) + Q[B + j] * f) * k;
      for (let b = 0; b < nb; b++) { const r = h.rel[b]; p[b * 3] = r[0]; p[b * 3 + 1] = r[1]; p[b * 3 + 2] = r[2]; }
      const mv = c.mv, P = c.p, kp = c.kp || 3000, a = i * mv.length * 3, z = a + mv.length * 3; for (let j = 0; j < mv.length; j++) { const b = mv[j]; for (let e = 0; e < 3; e++) p[b * 3 + e] = (P[a + j * 3 + e] * (1 - f) + P[z + j * 3 + e] * f) / kp; }
    } else for (let b = 0; b < nb; b++) { q[b * 4] = q[b * 4 + 1] = q[b * 4 + 2] = 0; q[b * 4 + 3] = 1; const r = h.rel[b]; p[b * 3] = r[0]; p[b * 3 + 1] = r[1]; p[b * 3 + 2] = r[2]; }
    if (this.f < 1) { const w = this.f * this.f * (3 - 2 * this.f), q0 = this.q0, p0 = this.p0; for (let b = 0; b < nb; b++) { const j = b * 4; const d = q0[j] * q[j] + q0[j + 1] * q[j + 1] + q0[j + 2] * q[j + 2] + q0[j + 3] * q[j + 3], s = d < 0 ? -1 : 1; for (let e = 0; e < 4; e++) q[j + e] = q0[j + e] * (1 - w) * s + q[j + e] * w; for (let e = 0; e < 3; e++) p[b * 3 + e] = p0[b * 3 + e] * (1 - w) + p[b * 3 + e] * w; } }
    for (let b = 0; b < nb; b++) { const j = b * 4, l = 1 / Math.hypot(q[j], q[j + 1], q[j + 2], q[j + 3]); q[j] *= l; q[j + 1] *= l; q[j + 2] *= l; q[j + 3] *= l; }
  }
  /* calcule les matrices et les range dans les uniformes ; extra : {os: [ax,ay,az angle…]} rotations ajoutées (tête de tourelle) */
  pose(uOs, tourne, cache) {
    const h = this.h, nb = h.nb, q = this.q, p = this.p, Q = this.Q, X = this.X, par = h.par;
    for (let b = 0; b < nb; b++) {
      const j = b * 4, e = b * 3, a = par[b]; let x = q[j], y = q[j + 1], z = q[j + 2], w = q[j + 3], px = p[e], py = p[e + 1], pz = p[e + 2];
      if (tourne && tourne[b]) { const t = tourne[b], X_ = t[0], Y = t[1], Z = t[2], W = t[3]; const nx = W * x + X_ * w + Y * z - Z * y, ny = W * y - X_ * z + Y * w + Z * x, nz = W * z + X_ * y - Y * x + Z * w, nw = W * w - X_ * x - Y * y - Z * z; x = nx; y = ny; z = nz; w = nw; }
      if (a >= 0) {
        const A = a * 4, E = a * 3, X_ = Q[A], Y = Q[A + 1], Z = Q[A + 2], W = Q[A + 3]; const nx = W * x + X_ * w + Y * z - Z * y, ny = W * y - X_ * z + Y * w + Z * x, nz = W * z + X_ * y - Y * x + Z * w, nw = W * w - X_ * x - Y * y - Z * z; x = nx; y = ny; z = nz; w = nw;
        const tx = 2 * (Y * pz - Z * py), ty = 2 * (Z * px - X_ * pz), tz = 2 * (X_ * py - Y * px); const rx = px + W * tx + Y * tz - Z * ty, ry = py + W * ty + Z * tx - X_ * tz, rz = pz + W * tz + X_ * ty - Y * tx; px = X[E] + rx; py = X[E + 1] + ry; pz = X[E + 2] + rz;
      }
      Q[j] = x; Q[j + 1] = y; Q[j + 2] = z; Q[j + 3] = w; X[e] = px; X[e + 1] = py; X[e + 2] = pz;
      const s = cache === b ? .0001 : 1, r = h.repos[b], xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
      const m0 = (1 - 2 * (yy + zz)) * s, m1 = 2 * (xy - wz) * s, m2 = 2 * (xz + wy) * s, m3 = 2 * (xy + wz) * s, m4 = (1 - 2 * (xx + zz)) * s, m5 = 2 * (yz - wx) * s, m6 = 2 * (xz - wy) * s, m7 = 2 * (yz + wx) * s, m8 = (1 - 2 * (xx + yy)) * s;
      uOs[e].set(m0, m1, m2, px - m0 * r[0] - m1 * r[1] - m2 * r[2]); uOs[e + 1].set(m3, m4, m5, py - m3 * r[0] - m4 * r[1] - m5 * r[2]); uOs[e + 2].set(m6, m7, m8, pz - m6 * r[0] - m7 * r[1] - m8 * r[2]);
    }
  }
  /* position (repère du modèle) d'un point attaché à un os */
  point(b, x, y, z, out) { const r = this.h.repos[b], j = b * 4, X_ = this.Q[j], Y = this.Q[j + 1], Z = this.Q[j + 2], W = this.Q[j + 3]; x -= r[0]; y -= r[1]; z -= r[2]; const tx = 2 * (Y * z - Z * y), ty = 2 * (Z * x - X_ * z), tz = 2 * (X_ * y - Y * x); return out.set(this.X[b * 3] + x + W * tx + Y * tz - Z * ty, this.X[b * 3 + 1] + y + W * ty + Z * tx - X_ * tz, this.X[b * 3 + 2] + z + W * tz + X_ * ty - Y * tx); }
}
export const EQUIPES = ENCRE ? [[.05, .20, .50], [.80, .07, .035]] : HORREUR ? [[.07, .36, .78], [.82, .022, .018]] : [[.03, .30, .62], [.80, .03, .04]];
/* un modèle vivant posé dans la scène */
export class Perso {
  constructor(h, equipe = 0, opt = {}) {
    this.h = h; this.mat = materiau(h, { equipe: opt.coul || EQUIPES[equipe], recoit: opt.recoit }); this.mesh = new T.Mesh(opt.pres ? h.geo : h.geoL, this.mat); if (!PIXEL && opt.trait !== false) { const t = (this.trait = new T.Mesh(this.mesh.geometry, this.mat.trait)); t.frustumCulled = false; t.renderOrder = 1; this.mesh.add(t); } this.mesh.frustumCulled = false; this.mesh.layers.enable(0); this.mesh.userData.ombre = this.mat.ombre; this.anim = new Anim(h); this.tourne = null; this.cache = -1; this.u = this.mat.uniforms; if (h.clips.idle) this.anim.joue('idle', { fondu: .001 }); this.anim.t = Math.random() * 2; this.anim.avance(.01); this.maj();
  }
  maj() { this.anim.pose(this.u.uOs.value, this.tourne, this.cache); }
  bouche(out) { const m = this.h.meta.muzzle; if (!m) { out.set(0, this.h.h * .6, 0); } else this.anim.point(this.h.idx[m[0]] ?? 0, m[1], m[3], -m[2], out); out.multiply(this.u.uEcr.value); this.mesh.updateMatrixWorld(); return out.applyMatrix4(this.mesh.matrixWorld); }
  jeter() { this.mesh.removeFromParent(); this.mat.dispose(); this.mat.ombre.dispose(); this.mat.trait.dispose(); }
}
