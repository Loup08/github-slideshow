/* BAGARRE GÉNÉRALE — modèles, matériau, squelette et mélange d'animations.
   Chaque modèle est un .bin compressé sorti de Blender (voir atelier/kit.py : export). */
import * as T from '../lib/three.min.js';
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
function grain() { // papier : bruit fin + fibres, tiré une fois
  const n = 256, d = new Uint8Array(n * n * 4); let g = 7; const al = () => ((g = g * 16807 % 2147483647) / 2147483647); const b = new Float32Array(n * n); for (let i = 0; i < n * n; i++) b[i] = al(); const at = (x, y) => b[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = at(x, y) * .5 + (at(x + 1, y) + at(x, y + 1) + at(x - 1, y) + at(x, y - 1)) * .125; d.fill(Math.max(0, Math.min(255, (v - .5) * 330 + 128)), (y * n + x) * 4, (y * n + x) * 4 + 4); }
  for (let k = 0; k < 90; k++) { let x = al() * n, y = al() * n, a = al() * 6.3, s = al() > .5 ? 34 : -30; for (let i = 0; i < 14; i++) { const o = ((y | 0) % n * n + (x | 0) % n) * 4; d[o] = d[o + 1] = d[o + 2] = Math.max(0, Math.min(255, d[o] + s)); x = (x + Math.cos(a) + n) % n; y = (y + Math.sin(a) + n) % n; a += (al() - .5) * .5; } }
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const x2 = cv.getContext('2d'), im = x2.createImageData(n, n); for (let i = 0; i < d.length; i++) im.data[i] = i % 4 === 3 ? 255 : d[i]; x2.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
export const LUM = { uSol: { value: new T.Vector3(.45, .8, .4).normalize() }, uSolC: { value: new T.Color(2.2, 2.0, 1.75) }, uCiel: { value: new T.Color(.75, .85, 1.05) }, uTerre: { value: new T.Color(.42, .36, .32) }, uBrume: { value: new T.Color(.7, .8, .9) }, uBrumeD: { value: new T.Vector2(45, 110) }, uOmb: { value: null }, uOmbF: { value: .5 }, uT: { value: 0 }, uJour: { value: 1 }, uHach: { value: 0 }, uTrait: { value: new T.Vector3(.03, .004, 1) }, uGrain: { value: grain() }, uGr: { value: new T.Vector3(1 / 256, .035, 1) } };
export const OMBRE_ZONE = [17, 24]; // demi-largeur, demi-longueur couvertes par la carte d'ombres
const VS_OS = `
uniform vec4 uOs[${MAXOS * 3}]; uniform vec3 uLo; uniform float uSc; attribute vec4 nor, col, peau; attribute vec2 mt;
mat4x3 os_(float i){ int k=int(i+.5)*3; vec4 a=uOs[k],b=uOs[k+1],c=uOs[k+2]; return mat4x3(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z,a.w,b.w,c.w); }
void peau_(out vec3 p,out vec3 n){ vec3 v=position*uSc+uLo; float w=peau.z/255.; mat4x3 M=os_(peau.x)*w; if(w<.996) M+=os_(peau.y)*(1.-w); p=M*vec4(v,1.); n=mat3(M[0],M[1],M[2])*nor.xyz; }`;
export const GLSL_OMB = `
uniform sampler2D uOmb; uniform float uOmbF;
float ombre_(vec3 w){ vec2 u=vec2(w.x/${(OMBRE_ZONE[0] * 2).toFixed(1)}+.5,.5-w.z/${(OMBRE_ZONE[1] * 2).toFixed(1)}); vec2 e=vec2(1.1/1024.,1.1/1448.); float s=texture2D(uOmb,u).r*2.; s+=texture2D(uOmb,u+e).r+texture2D(uOmb,u-e).r+texture2D(uOmb,u+vec2(e.x,-e.y)).r+texture2D(uOmb,u+vec2(-e.x,e.y)).r; vec2 bo=step(vec2(.004),u)*step(u,vec2(.996)); return 1.-uOmbF*s/6.*bo.x*bo.y; }`;
/* rendu « album imprimé » : aplats, une seule ombre franche, encre teintée, papier un peu crème, grain */
export const GLSL_FIN = `
uniform vec3 uBrume; uniform vec2 uBrumeD; uniform sampler2D uGrain; uniform vec3 uGr;
vec3 ton_(vec3 c){ c=clamp(c,0.,1.6); c=c/(1.+max(c-.8,0.)*.55); float l=dot(c,vec3(.3,.58,.12)); c=mix(vec3(l),c,.97); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(vec3(.105,.085,.15),vec3(.995,.968,.905),c); float g=texture2D(uGrain,gl_FragCoord.xy*uGr.x).r-.5; return c+g*uGr.y; }`;
const VS = VS_OS + `
varying vec3 vN,vW,vC; varying vec3 vM; varying vec3 vL;
uniform vec3 uEq; uniform vec3 uEcr;
void main(){ vec3 p,n; peau_(p,n); p*=uEcr; n/=uEcr; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vL=p; vN=normalize(mat3(modelMatrix)*n); vec3 c=col.rgb*col.rgb; vC=mix(c*uEq/.5,c,col.a); vM=vec3(mt.x, mt.y<=.503?mt.y*2.:0., mt.y>.503?(mt.y-.5)*2.:0.); gl_Position=projectionMatrix*viewMatrix*w; }`;
/* lumière à deux tons ; jour_ = couleur au soleil, nuit_ = couleur à l'ombre (tirée du ciel de l'arène) */
export const GLSL_TON = `
vec3 jour_(){ return mix(vec3(1.),uSolC/max(uSolC.r,max(uSolC.g,uSolC.b)),.8)*uJour; }
vec3 nuit_(){ vec3 a=mix(uTerre,uCiel,.72); return a/max(dot(a,vec3(.3,.58,.12)),.05)*uJour*.47; }`;
const FS = `precision highp float; varying vec3 vN,vW,vC,vM,vL; uniform vec3 uSol,uSolC,uCiel,uTerre; uniform vec4 uTeinte; uniform float uVis,uGel,uT,uJour,uHach;
${GLSL_FIN}
${GLSL_TON}
#ifdef REC
${GLSL_OMB}
#endif
float bay(vec2 p){ p=floor(mod(p,4.)); float a=mod(p.x*2.+p.y*3.,4.); float b=mod(floor(p.x/2.)+floor(p.y/2.)*2.+a*4.,16.); return (b+.5)/16.; }
void main(){
 if(uVis<.99 && bay(gl_FragCoord.xy)>uVis) discard;
 vec3 N=normalize(vN), V=normalize(cameraPosition-vW); if(!gl_FrontFacing) N=-N; vec3 C=vC; float r=vM.x, m=vM.y;
 C=mix(C,uTeinte.rgb,uTeinte.a);
 if(uGel>0.){ float f=step(.45,N.y+.35*sin(vL.x*17.+vL.z*13.)*sin(vL.y*19.)); C=mix(C,mix(vec3(.25,.55,.9),vec3(.85,.97,1.),f),uGel*.86); r=mix(r,.12,uGel); }
 float nl=dot(N,uSol), sh=1.;
 #ifdef REC
 sh=smoothstep(.62,.72,ombre_(vW));
 #endif
 float w_=fwidth(nl)*.8+.012, b=smoothstep(.06-w_,.06+w_,nl)*sh;
 vec3 J=jour_(), O=nuit_(); vec3 L=C*mix(O,J,b); L=mix(L,C*J*1.13+.012,smoothstep(.80-w_,.80+w_,nl)*b*.55);
 float dv=max(dot(N,V),0.); vec3 H=normalize(uSol+V); float nh=max(dot(N,H),0.);
 if(m>.05){ vec3 R=reflect(-V,N); float k=smoothstep(-.02,.03,R.y+.12*sin(R.x*3.)); vec3 M=mix(C*O*.62,C*J*1.02,k); M=mix(M,mix(C,vec3(1.),.62)*J,smoothstep(.62,.66,R.y)*step(R.y,.86)*k); L=mix(L,M,min(1.,m*1.15)*(.45+.55*max(b,.4))); }
 float sp=smoothstep(0.,.10,nh-mix(.988,.90,clamp(r*1.25,0.,1.))); L=mix(L,mix(C,vec3(1.),.8)*J,sp*b*smoothstep(.62,.30,r)*.9);
 L+=C*O*.55*smoothstep(.40,.34,dv)*(1.-b)*step(0.,N.y+.3);
 L=mix(L,C*1.12+C*C*.25,clamp(vM.z*1.6,0.,1.));
 if(uHach>0.){ vec2 q=gl_FragCoord.xy*uGr.z; float s=abs(fract((q.x+q.y)*.11+.05*sin(q.x*.06)+.04*sin(q.y*.043))-.5); float e=smoothstep(-.42,.02,nl); L=mix(L,L*.42,uHach*(1.-b)*smoothstep(.10+.13*(1.-e),.05+.13*(1.-e),s)*step(vM.z,.3)); }
 float bd=smoothstep(uBrumeD.x,uBrumeD.y,length(cameraPosition-vW)); L=mix(L,uBrume,bd);
 gl_FragColor=vec4(ton_(L),1.);
}`;
/* le trait : la même forme, gonflée et vue de l'intérieur. Il s'épaissit et s'amincit comme une plume, et pèse plus lourd par-dessous. */
const VT = VS_OS + `
varying vec3 vC; varying float vB; uniform vec3 uEcr,uEq; uniform vec3 uTrait; uniform vec2 uBrumeD;
void main(){ vec3 p,n; peau_(p,n); vec3 q=position*uSc+uLo; p*=uEcr; n/=uEcr; vec4 w=modelMatrix*vec4(p,1.); vec3 N=normalize(mat3(modelMatrix)*n); vec4 v=viewMatrix*w; vec3 nv=mat3(viewMatrix)*N; float pl=.72+.42*sin(q.x*5.3+q.y*3.1+1.)*sin(q.y*4.7-q.z*3.9)+.38*max(-N.y,0.); float px=clamp(uTrait.x*projectionMatrix[1][1]/-v.z,uTrait.y*.6,uTrait.y*2.4)*pl;
 vec4 c=projectionMatrix*v; vec2 d=vec2(projectionMatrix[0][0],projectionMatrix[1][1])*nv.xy; vec2 R=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.); d=normalize(d*R+1e-5)/R; c.xy+=d*px*c.w; c.z+=.00004*c.w; gl_Position=c; vec3 k=col.rgb*col.rgb; vC=mix(k*uEq/.5,k,col.a); vB=smoothstep(uBrumeD.x,uBrumeD.y,length(v.xyz)); }`;
const FT = `precision mediump float; varying vec3 vC; varying float vB; uniform float uVis; uniform vec4 uTeinte; ${GLSL_FIN.replace(/uniform vec2 uBrumeD;/, '')} void main(){ if(uVis<.7) discard; vec3 k=mix(vec3(.012,.008,.024),vC*vC*.32+.004,.45); k=mix(k,uTeinte.rgb*.3,uTeinte.a*.5); gl_FragColor=vec4(ton_(mix(k,uBrume,vB)),1.); }`;
const VO = VS_OS + `uniform vec3 uSol; uniform vec3 uEcr; varying float vH; void main(){ vec3 p,n; peau_(p,n); p*=uEcr; vec4 w=modelMatrix*vec4(p,1.); float y=max(w.y,0.); vH=w.y; vec2 q=w.xz-uSol.xz/uSol.y*y; gl_Position=vec4(q.x/${OMBRE_ZONE[0].toFixed(1)},-q.y/${OMBRE_ZONE[1].toFixed(1)},0.,1.); }`;
const FO = `precision mediump float; uniform float uVis; varying float vH; void main(){ if(vH<-.05) discard; gl_FragColor=vec4(uVis<.7?.35:1.); }`;
export function materiau(h, { recoit = false, equipe = [.05, .22, .9] } = {}) {
  const u = { uOs: { value: Array.from({ length: MAXOS * 3 }, (_, i) => new T.Vector4(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0, 0)) }, uLo: { value: new T.Vector3(...h.lo) }, uSc: { value: h.sc }, uEq: { value: new T.Vector3(...equipe) }, uEcr: { value: new T.Vector3(1, 1, 1) }, uTeinte: { value: new T.Vector4(1, 1, 1, 0) }, uVis: { value: 1 }, uGel: { value: 0 }, ...LUM };
  const m = new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, defines: recoit ? { REC: 1 } : {}, side: T.DoubleSide });
  m.ombre = new T.ShaderMaterial({ uniforms: u, vertexShader: VO, fragmentShader: FO, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide });
  m.trait = new T.ShaderMaterial({ uniforms: u, vertexShader: VT, fragmentShader: FT, side: T.BackSide });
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
      const mv = c.mv, P = c.p, a = i * mv.length * 3, z = a + mv.length * 3; for (let j = 0; j < mv.length; j++) { const b = mv[j]; for (let e = 0; e < 3; e++) p[b * 3 + e] = (P[a + j * 3 + e] * (1 - f) + P[z + j * 3 + e] * f) / 3000; }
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
export const EQUIPES = [[.035, .2, .95], [.92, .035, .05]];
/* un modèle vivant posé dans la scène */
export class Perso {
  constructor(h, equipe = 0, opt = {}) {
    this.h = h; this.mat = materiau(h, { equipe: opt.coul || EQUIPES[equipe], recoit: opt.recoit }); this.mesh = new T.Mesh(opt.pres ? h.geo : h.geoL, this.mat); if (opt.trait !== false) { const t = (this.trait = new T.Mesh(this.mesh.geometry, this.mat.trait)); t.frustumCulled = false; t.renderOrder = 1; this.mesh.add(t); } this.mesh.frustumCulled = false; this.mesh.layers.enable(0); this.mesh.userData.ombre = this.mat.ombre; this.anim = new Anim(h); this.tourne = null; this.cache = -1; this.u = this.mat.uniforms; if (h.clips.idle) this.anim.joue('idle', { fondu: .001 }); this.anim.t = Math.random() * 2; this.anim.avance(.01); this.maj();
  }
  maj() { this.anim.pose(this.u.uOs.value, this.tourne, this.cache); }
  bouche(out) { const m = this.h.meta.muzzle; if (!m) { out.set(0, this.h.h * .6, 0); } else this.anim.point(this.h.idx[m[0]] ?? 0, m[1], m[3], -m[2], out); out.multiply(this.u.uEcr.value); this.mesh.updateMatrixWorld(); return out.applyMatrix4(this.mesh.matrixWorld); }
  jeter() { this.mesh.removeFromParent(); this.mat.dispose(); this.mat.ombre.dispose(); this.mat.trait.dispose(); }
}
