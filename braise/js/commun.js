// Ce que tous les matériaux partagent : lumière, ciel, brume, bruit, nappe de lanternes.
import * as THREE from '../lib/three.module.min.js';

export const TAILLE = 3400;          // côté du monde, en mètres
export const NB_BRASIERS = 9;
export const SOLEIL = new THREE.Vector3(0.30, 0.215, -0.93).normalize();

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
export const U = {
  uTemps: { value: 0 }, uAube: { value: 0 }, uOrage: { value: 1 }, uEclair: { value: 0 },
  uSoleil: { value: SOLEIL }, uBruit: { value: null }, uLampes: { value: null }, uRelief: { value: null },
  uBra: { value: Array.from({ length: NB_BRASIERS }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uFeu: { value: new THREE.Vector4(0, -999, 0, 0) },
  // ombres : A suit la caméra au plus près, B couvre le quartier, L (hauteur d'ombre des pics) tout le reste
  uOmbA: { value: null }, uOmbB: { value: null }, uOmbL: { value: null }, uMatA: { value: new THREE.Matrix4 }, uMatB: { value: new THREE.Matrix4 }, uPixA: { value: new THREE.Vector2(1, 1) }, uPixB: { value: new THREE.Vector2(1, 1) },
  uMatC: { value: null }, uMatN: { value: null },
};
// ---------- images cuites dans Blender ----------
const image = src => new Promise((ok, ko) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => ko(Error('image absente : ' + src)); i.src = src; });
export async function texImage(src, aniso = 4) {
  const t = new THREE.Texture(await image(src)); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export async function couches(src, cote, col, nb, aniso = 2) { // planche → tableau de textures raccordables
  const i = await image(src), c = document.createElement('canvas'); c.width = c.height = cote; const g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(cote * cote * 4 * nb);
  for (let k = 0; k < nb; k++) { g.drawImage(i, (k % col) * cote, (k / col | 0) * cote, cote, cote, 0, 0, cote, cote); d.set(g.getImageData(0, 0, cote, cote).data, k * cote * cote * 4); }
  const t = new THREE.DataArrayTexture(d, cote, cote, nb); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export const oct = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
export async function preparerMatieres() { U.uBruit.value = textureBruit(); [U.uMatC.value, U.uMatN.value] = await Promise.all([couches('img/mat-c.webp', 512, 4, 16, 4), couches('img/mat-n.webp', 512, 4, 16, 4)]); }

export const GLSL = /* glsl */`
uniform float uTemps,uAube,uOrage,uEclair;
uniform vec3 uSoleil;
uniform sampler2D uBruit,uLampes,uRelief;
uniform vec4 uBra[${NB_BRASIERS}];
uniform vec4 uFeu;
#define MONDE ${TAILLE.toFixed(1)}
precision highp sampler2DShadow; precision highp sampler2DArray;
uniform highp sampler2DShadow uOmbA,uOmbB; uniform highp sampler2D uOmbL; uniform mat4 uMatA,uMatB; uniform vec2 uPixA,uPixB;
#ifdef SIMPLE
const float uSimple=1.;
#else
const float uSimple=0.;
#endif

uniform highp sampler2DArray uMatC,uMatN;

vec3 ciel(vec3 d){
  float h=max(d.y,0.), s=max(dot(d,uSoleil),0.);
  vec3 zen=mix(vec3(.016,.040,.085),vec3(.085,.190,.420),uAube);
  vec3 mid=mix(vec3(.052,.100,.165),vec3(.400,.420,.640),uAube);
  vec3 hor=mix(vec3(.140,.165,.225),vec3(1.10,.660,.480),uAube);
  vec3 c=mix(hor,mid,smoothstep(0.,.20,h)); c=mix(c,zen,smoothstep(.10,.72,h));
  vec3 lueur=mix(vec3(1.30,.42,.17),vec3(1.7,.98,.50),uAube);
  c+=lueur*(pow(s,5.)*.30*exp(-h*4.5)+pow(s,22.)*.55*exp(-h*1.2));
  return c+vec3(.35,.42,.62)*uEclair*(.35+.65*exp(-h*2.));
}
// Allumage : 1 là où un brasier rallumé a réveillé les lanternes.
float eveil(vec2 p){
  float a=0.;
  for(int i=0;i<${NB_BRASIERS};i++){ vec4 b=uBra[i]; if(b.w>0.) a=max(a,min(b.w*8.,1.)*(1.-smoothstep(b.z-40.,b.z,distance(p,b.xy)))); }
  return a;
}
// Front de l'onde de lumière, pour un liseré qui court sur le décor.
float onde(vec2 p){
  float a=0.;
  for(int i=0;i<${NB_BRASIERS};i++){ vec4 b=uBra[i]; if(b.w>0.&&b.w<.999) a+=(1.-b.w)*exp(-pow((distance(p,b.xy)-b.z+20.)/16.,2.)); }
  return a;
}
vec3 lampes(vec3 p,float ev){
  vec4 t=texture(uLampes,p.xz/MONDE+.5);
  float dy=p.y-t.a*420.;
  return t.rgb*t.rgb*5.5*ev*exp(-dy*dy/520.);
}
vec3 feu(vec3 p,vec3 n){
  vec3 l=uFeu.xyz-p; float d2=dot(l,l);
  return vec3(1.,.43,.12)*uFeu.w*(.35+.65*max(dot(n,l)/sqrt(d2+.01),0.))/(1.+d2*.006);
}
vec3 ambiance(vec3 n){
  vec3 haut=mix(vec3(.120,.190,.290),vec3(.40,.46,.66),uAube), bas=mix(vec3(.050,.085,.110),vec3(.24,.21,.24),uAube);
  vec3 c=mix(bas,haut,n.y*.5+.5);
  c+=mix(vec3(.050,.085,.110),vec3(.10,.10,.14),uAube)*max(dot(n,normalize(vec3(-.5,.35,.8))),0.);
  return c+vec3(.5,.6,.85)*uEclair*max(n.y*.6+.4,0.);
}
vec3 jourSoleil(){ return mix(vec3(1.35,.60,.34),vec3(2.5,1.55,.92),uAube)*mix(1.,.72,uOrage); }
float grain(vec2 p){ return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715)))); }
#ifdef EN_FRAG
float voir(highp sampler2DShadow s,vec3 q,vec2 px,float r){
  float a=grain(gl_FragCoord.xy)*6.2832,c=cos(a),d=sin(a); mat2 m=mat2(c,d,-d,c); vec2 k=px*r;
  return (texture(s,vec3(q.xy+m*vec2(-.33,-.94)*k,q.z))+texture(s,vec3(q.xy+m*vec2(.94,-.20)*k,q.z))+texture(s,vec3(q.xy+m*vec2(-.61,.66)*k,q.z))+texture(s,vec3(q.xy+m*vec2(.25,.35)*k,q.z)))*.25;
}
#endif
float soleilLoin(vec3 p){ return smoothstep(-9.,1.,p.y-texture(uOmbL,p.xz/MONDE+.5).r); }
#ifdef EN_FRAG
// Part de soleil reçue par p : ombre fine près de la caméra, large ensuite, puis celle des montagnes.
float soleilVu(vec3 p,vec3 n){
  float r=1.; vec3 b=(uMatB*vec4(p+n*1.1,1.)).xyz, eb=abs(b-.5); float kb=smoothstep(.43,.495,max(eb.x,max(eb.y,eb.z)));
  vec3 a=(uMatA*vec4(p+n*.22,1.)).xyz, ea=abs(a-.5); float ka=smoothstep(.42,.49,max(ea.x,max(ea.y,ea.z)));
  if(uSimple>.5) return kb<1.?mix(texture(uOmbB,b),soleilLoin(p),kb):soleilLoin(p);
  if(ka>0.){ r=kb<1.?voir(uOmbB,b,uPixB,1.5):1.; if(kb>0.) r=mix(r,soleilLoin(p),kb); }
  if(ka<1.) r=mix(voir(uOmbA,a,uPixA,2.1),r,ka);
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
vec3 brume(vec3 c,vec3 p){
  vec3 v=p-cameraPosition; float d=length(v); vec3 r=v/d;
  float k=.0085, dy=v.y;
  float e=exp(-k*max(cameraPosition.y,0.)); float t=k*dy; float it=abs(t)>.001?(1.-exp(-t))/t:1.;
  float dens=mix(.00032,.00052,uOrage);
  float f=1.-exp(-d*(dens*.42+dens*1.75*e*it));
  vec3 fc=ciel(normalize(vec3(r.x,max(r.y,0.)*.6+.035,r.z)));
  return mix(c,fc,clamp(f,0.,1.));
}
`;

// Une matière ; avec « ombre », elle projette aussi : même géométrie, vue depuis le soleil.
export function matiere(o) {
  const { vert, frag, uniforms = {}, ombre, simple = !!ombre, ...reste } = o;
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: GLSL + vert, fragmentShader: '#define EN_FRAG\n' + GLSL + frag, ...reste });
  if (ombre) m.userData.ombre = new THREE.ShaderMaterial({ uniforms: m.uniforms, defines: { ...reste.defines, OMBRE: 1 }, vertexShader: GLSL + vert, fragmentShader: typeof ombre === 'string' ? GLSL + ombre : 'void main(){ gl_FragColor=vec4(1.); }', side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3 });
  if (simple) m.userData.simple = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: GLSL + vert, fragmentShader: '#define EN_FRAG\n' + GLSL + frag, ...reste, defines: { ...reste.defines, SIMPLE: 1 } }); // version courte, pour le reflet
  return m;
}
// Calques : 0 partout, 1 vue seule, 2 reflet seul, 3 ombre proche, 4 ombre large.
export const VUE = 2, REFL = 4, OMB_A = 8, OMB_B = 16, OMBREURS = [];
export const ombreur = (m, calques = 1 | OMB_A | OMB_B) => { m.layers.mask = calques; OMBREURS.push({ m, v: m.material, o: m.material.userData.ombre, s: m.material.userData.simple }); return m; };
