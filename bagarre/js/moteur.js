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
function lire(b) {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n;
  const pr = (T_, k) => { const a = new T_(b, o, k); o += a.byteLength; o += (4 - o % 4) % 4; return a; };
  const g = new T.BufferGeometry(), nv = h.nv;
  g.setAttribute('position', new T.BufferAttribute(pr(Uint16Array, nv * 3), 3)); g.setAttribute('nor', new T.BufferAttribute(pr(Int8Array, nv * 4), 4, true)); g.setAttribute('col', new T.BufferAttribute(pr(Uint8Array, nv * 4), 4, true));
  g.setAttribute('mt', new T.BufferAttribute(pr(Uint8Array, nv * 2), 2, true)); g.setAttribute('peau', new T.BufferAttribute(pr(Uint8Array, nv * 4), 4, false)); g.setIndex(new T.BufferAttribute(pr(h.g32 ? Uint32Array : Uint16Array, h.nt * 3), 1));
  const nb = h.bones.length; h.par = h.bones.map((q) => q.p); h.repos = h.bones.map((q) => q.x); h.rel = h.bones.map((q, i) => q.p < 0 ? q.x : q.x.map((v, k) => v - h.bones[q.p].x[k])); h.idx = {}; h.bones.forEach((q, i) => (h.idx[q.n] = i));
  for (const c of Object.values(h.clips)) { c.q = pr(Int16Array, c.n * nb * 4); c.p = pr(Int16Array, c.n * c.mv.length * 3); }
  h.geo = g; h.nb = nb; return h;
}
/* encombrement réel d'un modèle ou d'un objet isolé : hauteur, largeur, point le plus bas */
export function mesure(h) {
  if (h.mes) return h.mes; const p = h.geo.attributes.position.array, ix = h.geo.index.array, a = [9e9, 9e9, 9e9], b = [-9e9, -9e9, -9e9]; for (const i of ix) for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; }
  const d = (k) => (b[k] - a[k]) * h.sc; return (h.mes = { h: d(1), l: Math.max(d(0), d(2)), bas: a[1] * h.sc + h.lo[1] });
}
/* sépare un modèle « objets » en une géométrie par os */
export function decouper(h) {
  const r = {}, g = h.geo, sk = g.attributes.peau.array, ix = g.index.array;
  h.bones.forEach((q, b) => { if (!b) return; const l = []; for (let i = 0; i < ix.length; i += 3) if (sk[ix[i] * 4] === b) l.push(ix[i], ix[i + 1], ix[i + 2]); const n = new T.BufferGeometry(); for (const k of ['position', 'nor', 'col', 'mt', 'peau']) n.setAttribute(k, g.attributes[k]); n.setIndex(l); r[q.n] = { ...h, geo: n, clips: {}, nom: q.n }; });
  return r;
}

/* ---------- matériau unique : tout le jeu est éclairé de la même façon */
export const LUM = { uSol: { value: new T.Vector3(.45, .8, .4).normalize() }, uSolC: { value: new T.Color(2.2, 2.0, 1.75) }, uCiel: { value: new T.Color(.75, .85, 1.05) }, uTerre: { value: new T.Color(.42, .36, .32) }, uBrume: { value: new T.Color(.7, .8, .9) }, uBrumeD: { value: new T.Vector2(45, 110) }, uOmb: { value: null }, uOmbF: { value: .5 }, uT: { value: 0 } };
export const OMBRE_ZONE = [17, 24]; // demi-largeur, demi-longueur couvertes par la carte d'ombres
const VS_OS = `
uniform vec4 uOs[${MAXOS * 3}]; uniform vec3 uLo; uniform float uSc; attribute vec4 nor, col, peau; attribute vec2 mt;
mat4x3 os_(float i){ int k=int(i+.5)*3; vec4 a=uOs[k],b=uOs[k+1],c=uOs[k+2]; return mat4x3(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z,a.w,b.w,c.w); }
void peau_(out vec3 p,out vec3 n){ vec3 v=position*uSc+uLo; float w=peau.z/255.; mat4x3 M=os_(peau.x)*w; if(w<.996) M+=os_(peau.y)*(1.-w); p=M*vec4(v,1.); n=mat3(M[0],M[1],M[2])*nor.xyz; }`;
export const GLSL_OMB = `
uniform sampler2D uOmb; uniform float uOmbF;
float ombre_(vec3 w){ vec2 u=vec2(w.x/${(OMBRE_ZONE[0] * 2).toFixed(1)}+.5,.5-w.z/${(OMBRE_ZONE[1] * 2).toFixed(1)}); vec2 e=vec2(1.1/1024.,1.1/1448.); float s=texture2D(uOmb,u).r*2.; s+=texture2D(uOmb,u+e).r+texture2D(uOmb,u-e).r+texture2D(uOmb,u+vec2(e.x,-e.y)).r+texture2D(uOmb,u+vec2(-e.x,e.y)).r; vec2 bo=step(vec2(.004),u)*step(u,vec2(.996)); return 1.-uOmbF*s/6.*bo.x*bo.y; }`;
export const GLSL_FIN = `
uniform vec3 uBrume; uniform vec2 uBrumeD;
vec3 ton_(vec3 c){ c*=.68; float l=dot(c,vec3(.3,.55,.15)); c=max(mix(vec3(l),c,1.18),0.); c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;
const VS = VS_OS + `
varying vec3 vN,vW,vC; varying vec3 vM; varying vec3 vL;
uniform vec3 uEq; uniform vec3 uEcr;
void main(){ vec3 p,n; peau_(p,n); p*=uEcr; n/=uEcr; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vL=p; vN=normalize(mat3(modelMatrix)*n); vec3 c=col.rgb*col.rgb; vC=mix(c*uEq/.5,c,col.a); vM=vec3(mt.x, mt.y<=.503?mt.y*2.:0., mt.y>.503?(mt.y-.5)*2.:0.); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `precision highp float; varying vec3 vN,vW,vC,vM,vL; uniform vec3 uSol,uSolC,uCiel,uTerre; uniform vec4 uTeinte; uniform float uVis,uGel,uT;
${GLSL_FIN}
#ifdef REC
${GLSL_OMB}
#endif
float bay(vec2 p){ p=floor(mod(p,4.)); float a=mod(p.x*2.+p.y*3.,4.); float b=mod(floor(p.x/2.)+floor(p.y/2.)*2.+a*4.,16.); return (b+.5)/16.; }
void main(){
 if(uVis<.99 && bay(gl_FragCoord.xy)>uVis) discard;
 vec3 N=normalize(vN), V=normalize(cameraPosition-vW); if(!gl_FrontFacing) N=-N; vec3 C=vC; float r=vM.x, m=vM.y;
 C=mix(C,uTeinte.rgb,uTeinte.a);
 if(uGel>0.){ float f=smoothstep(.2,.9,N.y+.35*sin(vL.x*17.+vL.z*13.)*sin(vL.y*19.)); C=mix(C,mix(vec3(.25,.55,.9),vec3(.85,.97,1.),f),uGel*.82); r=mix(r,.12,uGel); }
 float nl=dot(N,uSol), d=smoothstep(-.12,.95,nl), sh=1.;
 #ifdef REC
 sh=ombre_(vW); 
 #endif
 vec3 amb=mix(uTerre,uCiel,N.y*.5+.5); vec3 L=C*(1.-m)*(amb+uSolC*d*sh);
 vec3 H=normalize(uSol+V); float nh=max(dot(N,H),0.), g=max(r*r,.012), sp=pow(nh,2./(g*g)-2.+.001)*(.045+.0/g)/(g*g*3.2+.02);
 vec3 R=reflect(-V,N); float fr=pow(1.-max(dot(N,V),0.),4.); vec3 env=mix(uTerre*.7,uCiel*1.25,smoothstep(-.25,.45,R.y+.1*(1.-r))); env+=uSolC*.55*smoothstep(.75,1.,dot(R,uSol))*(1.-r);
 vec3 F0=mix(vec3(.04),C,m); L+=min(sp,6.)*uSolC*F0*sh*d; L+=env*(F0+(1.-F0)*fr*(1.-r)*.6)*(m>0.?1.:.8)*(1.-r*.75);
 L+=uCiel*C*pow(1.-max(dot(N,V),0.),2.5)*.55*(N.y*.4+.6);
 L+=C*vM.z*2.6;
 float bd=smoothstep(uBrumeD.x,uBrumeD.y,length(cameraPosition-vW)); L=mix(L,uBrume,bd);
 gl_FragColor=vec4(ton_(L),1.);
}`;
const VO = VS_OS + `uniform vec3 uSol; uniform vec3 uEcr; varying float vH; void main(){ vec3 p,n; peau_(p,n); p*=uEcr; vec4 w=modelMatrix*vec4(p,1.); float y=max(w.y,0.); vH=w.y; vec2 q=w.xz-uSol.xz/uSol.y*y; gl_Position=vec4(q.x/${OMBRE_ZONE[0].toFixed(1)},-q.y/${OMBRE_ZONE[1].toFixed(1)},0.,1.); }`;
const FO = `precision mediump float; uniform float uVis; varying float vH; void main(){ if(vH<-.05) discard; gl_FragColor=vec4(uVis<.7?.35:1.); }`;
export function materiau(h, { recoit = false, equipe = [.05, .22, .9] } = {}) {
  const u = { uOs: { value: Array.from({ length: MAXOS * 3 }, (_, i) => new T.Vector4(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0, 0)) }, uLo: { value: new T.Vector3(...h.lo) }, uSc: { value: h.sc }, uEq: { value: new T.Vector3(...equipe) }, uEcr: { value: new T.Vector3(1, 1, 1) }, uTeinte: { value: new T.Vector4(1, 1, 1, 0) }, uVis: { value: 1 }, uGel: { value: 0 }, ...LUM };
  const m = new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, defines: recoit ? { REC: 1 } : {}, side: T.DoubleSide });
  m.ombre = new T.ShaderMaterial({ uniforms: u, vertexShader: VO, fragmentShader: FO, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide });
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
    this.h = h; this.mat = materiau(h, { equipe: opt.coul || EQUIPES[equipe], recoit: opt.recoit }); this.mesh = new T.Mesh(h.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.layers.enable(0); this.mesh.userData.ombre = this.mat.ombre; this.anim = new Anim(h); this.tourne = null; this.cache = -1; this.u = this.mat.uniforms; if (h.clips.idle) this.anim.joue('idle', { fondu: .001 }); this.anim.t = Math.random() * 2; this.anim.avance(.01); this.maj();
  }
  maj() { this.anim.pose(this.u.uOs.value, this.tourne, this.cache); }
  bouche(out) { const m = this.h.meta.muzzle; if (!m) { out.set(0, this.h.h * .6, 0); } else this.anim.point(this.h.idx[m[0]] ?? 0, m[1], m[3], -m[2], out); out.multiply(this.u.uEcr.value); this.mesh.updateMatrixWorld(); return out.applyMatrix4(this.mesh.matrixWorld); }
  jeter() { this.mesh.removeFromParent(); this.mat.dispose(); this.mat.ombre.dispose(); }
}
