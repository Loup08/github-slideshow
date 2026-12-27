// Moteur du Bal : chargement, matières éclairées par la lumière cuite, sol poli, miroirs, image finale
import * as THREE from '../lib/three.module.min.js';
export { THREE };
export const U = { chaud: { value: 1 }, froid: { value: .55 }, temps: { value: 0 }, eclair: { value: 0 }, mx: { value: new THREE.Vector2(1, 1) }, carteC: { value: null }, carteF: { value: null }, damas: { value: null }, marbre: { value: null },
  sol0: { value: new THREE.Vector2() }, solA: { value: new THREE.Vector4() }, passe: { value: 0 } };
const FROID = 'vec3(.42,.62,1.)';

async function octets(url, avance, k = 1) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const L = r.body.getReader(), T = []; let n = 0; for (;;) { const { done, value } = await L.read(); if (done) break; T.push(value); n += value.length; avance?.(n * k); } return new Blob(T);
}
export async function lireBin(url, avance) {
  let b, t; const tete = async x => new Uint8Array(await x.slice(0, 2).arrayBuffer());
  try { b = await octets(url, avance); t = await tete(b); if (!(t[0] === 0x1f && t[1] === 0x8b)) throw 0; }
  catch { // hébergement qui ne sert pas les fichiers binaires : même contenu en texte (atelier/en-texte.sh)
    const s = atob((await (await octets(url.replace('.bin', '.txt'), avance, .75)).text()).trim()), o = new Uint8Array(s.length); for (let i = 0; i < o.length; i++) o[i] = s.charCodeAt(i); b = new Blob([o]); }
  b = await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  const buf = await b.arrayBuffer(), h = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, h))), o = 4 + h, TY = { uint16: Uint16Array, int8: Int8Array, int16: Int16Array, uint8: Uint8Array, uint32: Uint32Array }, G = {};
  for (const [nom, g] of Object.entries(H.groupes)) {
    const geo = new THREE.BufferGeometry();
    for (const [k, [d, ty, c]] of Object.entries(g.a)) {
      const a = new TY[ty](buf, o + d, g.n * c);
      if (k === 'position') { const p = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = H.lo[j] + a[i * c + j] / 65535 * (H.hi[j] - H.lo[j]); geo.setAttribute(k, new THREE.BufferAttribute(p, 3)); }
      else if (k === 'uv') { const p = new Float32Array(g.n * 2); for (let i = 0; i < p.length; i++) p[i] = a[i] / 1024; geo.setAttribute(k, new THREE.BufferAttribute(p, 2)); }
      else geo.setAttribute(k, new THREE.BufferAttribute(a, c, true));
    }
    geo.setIndex(new THREE.BufferAttribute(new TY[g.i[1]](buf, o + g.i[0], g.i[2]), 1)); geo.computeBoundingSphere(); G[nom] = geo;
  }
  return { G, H };
}
export const image = (url, srgb, rep = true) => new THREE.TextureLoader().loadAsync(url).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });

const LUMIERE = `
#if defined( RE_IndirectDiffuse )
  irradiance += PI * E;
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  { float lE = dot(E, vec3(.3,.55,.15)); float oc = clamp(lE*2.2+.22, 0., 1.4);
    radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * oc * (vec3(uChaud) + ${FROID}*uFroid*.10); }
#endif`;
// clair de lune adouci : il éclaire les coins sombres mais ne peut plus blanchir ce qui est déjà clair
const LUNE = 'float lune(float x){return x/(1.+2.4*x);}\n';
// Un seul pixel « impossible » (0/0) devient un néon blanc après le halo, et chaque puce graphique a les siens (iPhone surtout) : on les arrête à la sortie de chaque matière.
export const SAIN = 'float sain1(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u?0.:clamp(x,0.,60.);} vec3 sain(vec3 c){return vec3(sain1(c.r),sain1(c.g),sain1(c.b));}\n';
const SORTIE = '#include <opaque_fragment>\ngl_FragColor.rgb=sain(gl_FragColor.rgb);';
const TETE = SAIN + LUNE + `uniform float uChaud,uFroid,uTemps; uniform vec2 uMx; uniform sampler2D uDamas,uMarbre,uCarteC,uCarteF; varying vec4 vT; varying vec3 vPos,vNW;
vec3 or_(float k){return mix(vec3(.60,.40,.18),vec3(.98,.75,.43),k);}`;
function brancher(m, s, extra) {
  Object.assign(s.uniforms, { uChaud: U.chaud, uFroid: U.froid, uTemps: U.temps, uMx: U.mx, uDamas: U.damas, uMarbre: U.marbre, uCarteC: U.carteC, uCarteF: U.carteF, uSol0: U.sol0, uSolA: U.solA }, extra);
}
/** matière du décor. motif : code GLSL qui modifie c (couleur), r (rugosité), me (métal), em (émission) */
export function decor(o, carte, motif = '') {
  const m = new THREE.MeshStandardMaterial({ color: o.c, roughness: o.r ?? .7, metalness: o.m ?? 0, side: THREE.DoubleSide, map: o.map || null });
  m.onBeforeCompile = s => {
    brancher(m, s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 teinte; ${carte ? 'attribute vec2 uv2; varying vec2 vL;' : 'attribute vec4 cuit; varying vec4 vL;'} varying vec4 vT; varying vec3 vPos,vNW; varying vec2 vU;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvT=vec4(teinte.rgb*vec3(4.,4.,5.),teinte.a); vL=${carte ? 'uv2' : 'cuit'}; vPos=(modelMatrix*vec4(position,1.)).xyz; vNW=normal; vU=uv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${TETE}\nvarying ${carte ? 'vec2' : 'vec4'} vL; varying vec2 vU;
vec3 marbre(vec3 p,vec3 n,float k){n=pow(abs(n),vec3(6.));n/=n.x+n.y+n.z;return texture2D(uMarbre,p.zy*k).rgb*n.x+texture2D(uMarbre,p.xz*k).rgb*n.y+texture2D(uMarbre,p.xy*k).rgb*n.z;}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\nvec3 c=diffuseColor.rgb*max(vT.rgb,0.); float r=roughness,me=metalness; vec3 em=vec3(0.);\n${motif}\ndiffuseColor.rgb=c;
vec4 lu=${carte ? 'vec4(texture2D(uCarteC,vL).rgb,texture2D(uCarteF,vL).r)' : 'vL'}; lu*=lu; vec3 E=lu.rgb*uMx.x*uChaud+${FROID}*lune(lu.a*uMx.y*uFroid);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=r;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me*.84;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=em;').replace('#include <opaque_fragment>', SORTIE).replace('#include <lights_fragment_maps>', LUMIERE);
  };
  m.customProgramCacheKey = () => 'decor' + carte + motif; return m;
}
/** matière des invités : lumière lue sur le sol sous leurs pieds, étoffe animée dans le nuanceur */
export function etoffe(tete) {
  const m = new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    brancher(m, s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 teinte; attribute vec4 ao; attribute vec4 iA,iB; attribute vec3 iC,iD,iE; varying vec4 vT; varying vec3 vPos,vNW,vC,vD,vE; varying vec2 vU; varying float vAo; uniform float uTemps;
void tissu(inout vec3 p,inout vec3 n){ float w=clamp((.99-p.y)/.99,0.,1.); w=w*w*(1.6-.6*w);
  float a=-iA.z*w, ca=cos(a), sa=sin(a); mat2 R=mat2(ca,-sa,sa,ca); p.xz=R*p.xz; n.xz=R*n.xz;
  p.xz*=1.+iB.z*w; p.xz-=iA.xy*w;
  float an=atan(p.x,p.z); p.xz+=normalize(p.xz+1e-4)*w*w*(.25+iB.x)*.016*(sin(an*3.+uTemps*2.1+iB.w)+sin(an*5.-uTemps*2.9+iB.w*2.));
  for(int i=0;i<2;i++){ float q=i==0?1.:-1.; vec2 g=vec2((p.x-q*.1)/.105,(p.y-.5)/.27); float k=exp(-dot(g,g))*smoothstep(0.,.16,p.z)*max(0.,sin(iA.w+(i==0?0.:PI)))*iB.x; p.z+=k*.085; n.y+=k*(p.y-.5)*1.6; n.x+=k*(p.x-q*.1)*4.; }
  float b=iB.y*smoothstep(.86,1.18,p.y), cb=cos(b), sb=sin(b); vec2 v=vec2(p.y-.98,p.z); p.y=.98+v.x*cb-v.y*sb; p.z=v.x*sb+v.y*cb; float ny=n.y*cb-n.z*sb; n.z=n.y*sb+n.z*cb; n.y=ny; n=normalize(n); }`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=normal; vec3 pT=position; ${tete ? '' : 'tissu(pT,objectNormal);'}`)
      .replace('#include <begin_vertex>', `vec3 transformed=pT; vT=vec4(teinte.rgb*teinte.rgb,teinte.a); vAo=ao.r; vC=iC; vD=iD; vE=iE; vU=uv; vPos=(modelMatrix*instanceMatrix*vec4(pT,1.)).xyz; vNW=normalize(mat3(instanceMatrix)*objectNormal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${TETE}\nvarying vec3 vC,vD,vE; varying vec2 vU; varying float vAo; uniform vec2 uSol0; uniform vec4 uSolA;
vec2 auSol(vec2 q){ q=clamp(q,vec2(-8.6,-5.6),vec2(8.6,12.6)); return uSol0+q.x*uSolA.xy+q.y*uSolA.zw; }`)
      .replace('#include <map_fragment>', `float a=vT.a,r=.62,me=0.,yeux=0.; vec3 c=max(vT.rgb,0.); float mo=texture2D(uDamas,vU*vec2(2.6,1.75)).r;
if(a>.94){c=vC*mix(.95,1.9,mo); r=mix(.7,.42,mo);} else if(a>.82){c=vE; c*=mix(.8,1.9,mo); r=mix(.7,.4,mo);} else if(a>.62){c=mix(vD,or_(.8),mo*.85); me=mo*.8; r=.42;} else if(a>.35){c=or_(.85); me=1.; r=.3;} ${tete === 'loup' ? 'else if(a>.1){c=vec3(.9,.4,.05); yeux=1.; r=.2;}' : ''} else if(c.r<.01){r=.15;}
diffuseColor.rgb=c; vec3 nW=normalize(vNW)*(gl_FrontFacing?1.:-1.);
vec3 e1=textureLod(uCarteC,auSol(vPos.xz),3.).rgb; e1*=e1; vec3 dC=normalize(vec3(-vPos.x*.55,3.2,clamp(1.6-vPos.z,-3.,3.)*.35));
vec3 E=e1*uMx.x*uChaud*max(.34,.74+.66*dot(nW,dC))*1.35;
vec2 om=vPos.xz+vec2(1.,-.2)*vPos.y/.72; float e2=textureLod(uCarteF,auSol(om),.5).r, e3=textureLod(uCarteF,auSol(vPos.xz),4.).r; vec3 dF=normalize(vec3(-1.,.72,.2));
E+=${FROID}*lune(max(0.,uMx.y*uFroid*(e2*e2*max(dot(nW,dF),0.)*1.3+e3*e3*(.75+.6*dot(nW,normalize(vec3(-1.,.3,0.))))))); E+=vec3(.040,.026,.017)*uChaud+vec3(.017,.027,.045)*uFroid; E*=pow(clamp(vAo,0.,1.),1.6);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=r;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me*.84;').replace('#include <emissivemap_fragment>', tete === 'loup' ? 'totalEmissiveRadiance+=vec3(1.,.40,.04)*yeux*1.6+vec3(.045,.075,.13)*uFroid*(.10+pow(clamp(1.-abs(dot(nW,normalize(cameraPosition-vPos+1e-4))),0.,1.),2.))*(1.-yeux);' : '').replace('#include <opaque_fragment>', SORTIE)
      .replace('#include <lights_fragment_maps>', LUMIERE.replace('irradiance += PI * E;', 'irradiance += PI * E * (1.+1.3*pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),3.));'));
  };
  m.customProgramCacheKey = () => 'etoffe' + tete; return m;
}

/** reflet plan : rend la scène vue de l'autre côté du plan (point p, normale n) */
export class Reflet {
  constructor(p, n, mip) { this.p = p; this.n = n; this.cam = new THREE.PerspectiveCamera(); this.mat = new THREE.Matrix4(); this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, samples: 0 }); }
  taille(w, h) { this.rt.setSize(Math.max(16, w | 0), Math.max(16, h | 0)); }
  rendre(R, scene, cam) {
    const n = this.n, p = this.p, c = this.cam, pc = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), v = p.clone().sub(pc); if (v.dot(n) > 0) return false;
    v.reflect(n).negate().add(p); const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld), l = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(pc), t = p.clone().sub(l).reflect(n).negate().add(p);
    c.position.copy(v); c.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); c.lookAt(t); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    this.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - .003; e[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const a = R.getRenderTarget(); R.setRenderTarget(this.rt); R.clear(); R.render(scene, c); R.setRenderTarget(a); return true;
  }
}
export function matSol(ref) {
  return new THREE.ShaderMaterial({
    uniforms: { uR: { value: ref.rt.texture }, uM: { value: ref.mat }, uChaud: U.chaud, uFroid: U.froid, uMx: U.mx, uC: U.carteC, uF: U.carteF, uMarbre: U.marbre, uPasse: U.passe, uEclair: U.eclair },
    vertexShader: `attribute vec2 uv2; varying vec2 vL; varying vec3 vP; varying vec4 vR; uniform mat4 uM; void main(){vL=uv2; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vR=uM*w; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: SAIN + LUNE + `varying vec2 vL; varying vec3 vP; varying vec4 vR; uniform sampler2D uR,uC,uF,uMarbre; uniform float uChaud,uFroid,uPasse; uniform vec2 uMx;
#define PI 3.14159265
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float aa(float d){float w=max(fwidth(d),1e-4);return smoothstep(-w,w,d);}   // jamais une largeur nulle : 0/0 sur iPhone
// marbres : 0 noir, 1 ivoire, 2 rouge
vec4 pierre(float t,vec2 id,vec2 p,vec2 dx,vec2 dy){ float a=floor(h(id)*4.)*PI/2.; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); vec3 m=textureGrad(uMarbre,R*p*.34+vec2(h(id+7.),h(id+3.)),R*dx*.34,R*dy*.34).rgb; float v=h(id+1.)*.25+.87;
  if(t<.5)return vec4(mix(vec3(.018,.017,.021)*(.5+m.g),vec3(.42,.36,.28),m.r*.75)*v,.055);
  if(t<1.5)return vec4(mix(vec3(.43,.36,.275)*(.78+.34*m.g),vec3(.30,.21,.13),m.r*.8)*v,.04);
  return vec4(mix(vec3(.21,.022,.022)*(.6+.8*m.g),vec3(.62,.40,.32),m.r*.7)*v,.05); }
void main(){ vec2 p=vP.xz, q=p-vec2(0.,1.9); vec2 dx=dFdx(p),dy=dFdy(p); vec4 c; float L=0.; // L : filet de laiton
  vec2 k=mat2(.7071,-.7071,.7071,.7071)*q/1.05, id=floor(k), f=abs(fract(k)-.5); float ch=mod(id.x+id.y,2.);
  c=pierre(ch,id,p,dx,dy); float jo=max(f.x,f.y); float joint=1.-aa(.4925-jo);
  // cabochons rouges aux croisements
  vec2 kc=fract(k+.5)-.5, ic=floor(k+.5); float ca=.15-(abs(kc.x)+abs(kc.y)); vec4 cr=pierre(2.,ic+50.,p,dx,dy); c=mix(c,cr,aa(ca)); L=max(L,aa(.012-abs(ca))); joint*=1.-aa(ca);
  // médaillon
  float r=length(q), an=atan(q.x,q.y); if(r<4.3){ L=0.; float n=16., s=PI*2./n, i=floor(an/s+.5), a=an-i*s; vec4 m;
    if(r>3.55){ float s2=PI*2./32., j=floor(an/s2); m=pierre(mod(j,2.)<.5?2.:0.,vec2(j,9.),p,dx,dy); L=max(L,aa(.012-abs(fract(an/s2+.5)-.5)*s2*r)); }
    else { float l=mod(i,2.)<.5?3.3:2.35, dent=(l-r)*tan(.19)*(mod(i,2.)<.5?1.:1.)-abs(a)*r; float b=mod(i,2.)<.5?1.:2.; vec4 fo=pierre(0.,vec2(3.,4.),p,dx,dy); float cote=step(0.,a); vec4 br=pierre(b,vec2(i,cote),p,dx,dy); br.rgb*=mix(.62,1.12,cote); m=mix(fo,br,aa(dent)); if(r>.95)L=max(L,aa(.013-abs(dent)));
      if(r<.95){ m=pierre(2.,vec2(1.,1.),p,dx,dy); float a6=cos(an*8.)*.16+.55-r; m=mix(m,pierre(1.,vec2(2.,8.),p,dx,dy),aa(a6)); L=max(L,aa(.012-abs(a6))); m=mix(m,pierre(0.,vec2(5.),p,dx,dy),aa(.22-r)); L=max(L,aa(.014-abs(r-.22))); } }
    c=mix(c,m,aa(4.3-r)); joint*=aa(r-4.3); L=max(L,max(aa(.03-abs(r-4.27)),max(aa(.024-abs(r-3.55)),aa(.02-abs(r-.95)))*step(r,4.2))); }
  // bandes le long des colonnes et des murs
  float bx=abs(abs(p.x)-5.8), bz=abs(p.y)-12.1; float ba=max(.42-bx,max(abs(p.x)-8.3,bz)); if(ba>-.1){ vec2 ib=vec2(floor(p.y/1.4),floor(p.x/1.4)); vec4 b=pierre(0.,ib+90.,p,dx,dy); c=mix(c,b,aa(ba)); joint*=1.-aa(ba); L=mix(L,0.,aa(ba)); L=max(L,aa(.022-abs(ba))); }
  c.rgb*=1.-.6*joint; 
  vec4 lu=vec4(texture2D(uC,vL).rgb,texture2D(uF,vL).r); lu*=lu; vec3 E=lu.rgb*uMx.x*uChaud+vec3(.42,.62,1.)*lune(lu.a*uMx.y*uFroid);
  vec3 V=normalize(cameraPosition-vP); float nv=max(V.y,.02), F=c.a+(1.-c.a)*pow(1.-nv,5.);
  vec3 lai=vec3(.62,.43,.21); vec3 base=mix(c.rgb*.86,lai*.34,L)*E, refl;
  if(uPasse>.5) refl=E*.35; else { vec3 m=texture2D(uMarbre,p*.21).rgb; vec2 u=vR.xy/vR.w+(m.gb-.5)*.010+(texture2D(uMarbre,p*1.7).gb-.5)*.0035; float lod=.7+1.6*(1.-F)*nv;
    refl=textureLod(uR,u,lod).rgb*.4+(textureLod(uR,u+vec2(.0022,.004),lod+.6).rgb+textureLod(uR,u-vec2(.0022,.004),lod+.6).rgb+textureLod(uR,u+vec2(0.,-.007),lod+1.2).rgb)*.2; float lr=dot(refl,vec3(.3,.55,.15)); refl*=1./(1.+lr*.9); }   // les flammes se devinent dans le marbre, sans éblouir
  vec3 kr=mix(vec3(F*1.05+.075),lai*(.12+.25*F),L)*(1.-.6*joint); gl_FragColor=vec4(sain(base*(1.-kr*.5)+refl*kr),1.); }` });
}
export function matMiroir(ref) {
  return new THREE.ShaderMaterial({ uniforms: { uR: { value: ref.rt.texture }, uM: { value: ref.mat }, uPasse: U.passe, uChaud: U.chaud, uFroid: U.froid, uMarbre: U.marbre, uOk: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vP; varying vec4 vR; uniform mat4 uM; void main(){vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vR=uM*w; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: SAIN + `varying vec3 vP; varying vec4 vR; uniform sampler2D uR,uMarbre; uniform float uPasse,uChaud,uFroid; void main(){ vec3 m=texture2D(uMarbre,vP.zy*.45).rgb, m2=texture2D(uMarbre,vP.zy*1.9).rgb;
  float jz=abs(fract(vP.z/.7667+.0)-.5), jy=abs(fract((vP.y-.35)/.8125)-.5); float j=smoothstep(.4925,.4975,max(jz,jy));
  vec3 c=uPasse>.5?vec3(.10,.07,.05)*uChaud+vec3(.02,.03,.05)*uFroid:texture2D(uR,vR.xy/vR.w+(m2.gb-.5)*.0025).rgb; float ta=smoothstep(.62,.95,m.b*.6+m2.g*.5); c*=mix(vec3(.80,.77,.70),vec3(.30,.25,.19),ta); c*=1.-.55*j; gl_FragColor=vec4(min(sain(c),vec3(9.)),1.);} ` });
}

/** image finale : halo des lumières, contraste, vignette */
export class Image {
  constructor(R) {
    this.R = R; this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }); this.n = 5; this.b = []; for (let i = 0; i < this.n; i++) this.b.push(new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc.add(this.q);
    const M = (f, u, b) => new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, ...u }, depthTest: false, depthWrite: false, ...(b ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation } : {}), vertexShader: 'varying vec2 v; void main(){v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: SAIN + 'varying vec2 v; uniform sampler2D t; uniform vec2 px;' + f });
    this.bas = M('uniform float seuil; void main(){vec3 c=sain(texture2D(t,v).rgb)*.5; for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px; c+=sain(texture2D(t,v+o).rgb)*.125;} if(seuil>0.){c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(seuil,seuil*2.6,l);} gl_FragColor=vec4(c,1.);}', { seuil: { value: 0 } });
    this.haut = M('uniform float k; void main(){vec3 c=vec3(0.); for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px*.5; c+=texture2D(t,v+o).rgb*.1667; c+=texture2D(t,v+vec2(i==0?-1.:i==1?1.:0.,i==2?-1.:i==3?1.:0.)*px).rgb*.0833;} gl_FragColor=vec4(c*k,1.);}', { k: { value: 1 } }, true);
    this.fin = M(`uniform sampler2D b; uniform float expo,nuit,tps,voile; vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){ vec3 c=sain(texture2D(t,v).rgb)+sain(texture2D(b,v).rgb)*.115; c*=expo; vec2 q=v-.5; c*=1.-dot(q,q)*.85; c=aces(c); { float m=dot(c,vec3(.25,.6,.15)), gris=1.-smoothstep(.10,.45,c.r-c.b); float g=mix(.32,.17,nuit); if(m>g) c*=mix(1.,(g+(m-g)*.38)/m,gris); } float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,1.08); c=mix(c,c*vec3(.86,.95,1.12)+vec3(.004,.008,.02),nuit); c*=voile;
 c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy+tps,vec2(12.9,78.2)))*43758.5)-.5)*.016; gl_FragColor=vec4(c,1.);}`, { b: { value: null }, expo: { value: 1 }, nuit: { value: 0 }, tps: { value: 0 }, voile: { value: 1 } });
  }
  taille(w, h) { this.rt.setSize(w, h); let a = w >> 1, b = h >> 1; for (const r of this.b) { r.setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } }
  passe(m, src, dst) { m.uniforms.t.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height); this.q.material = m; this.R.setRenderTarget(dst); this.R.render(this.sc, this.cam); }
  finir() {
    const R = this.R, a = R.autoClear; R.autoClear = false; let s = this.rt; for (const [i, b] of this.b.entries()) { this.bas.uniforms.seuil.value = i ? 0 : 1.15; this.passe(this.bas, s, b); s = b; }
    for (let i = this.n - 1; i > 0; i--) { this.haut.uniforms.k.value = .95; this.passe(this.haut, this.b[i], this.b[i - 1]); }
    this.fin.uniforms.b.value = this.b[0].texture; this.passe(this.fin, this.rt, null); R.autoClear = a;
  }
}
