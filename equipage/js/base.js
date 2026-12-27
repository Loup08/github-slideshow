// Base : chargement des modèles, air et lumière partagés par toutes les matières, image finale
import * as THREE from '../lib/three.module.min.js';
export { THREE };
const V3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
export const U = { temps: { value: 0 }, uSun: V3(.45, .24, -.86), cSol: V3(), cHaut: V3(), cHor: V3(), cHorS: V3(), cBas: V3(), uBrume: { value: .003 }, uEclair: { value: 0 }, uLampes: { value: 1 }, uMouille: { value: 0 }, uCouv: { value: 0 }, uFoyer: { value: 1 }, tBois: { value: null }, tRoche: { value: null }, tMerA: { value: null }, tMerB: { value: null }, tNuA: { value: null }, tNuB: { value: null }, uBord: { value: new THREE.Vector3() }, uMoi: { value: new THREE.Vector4() }, uNuit: { value: 0 }, uCoupe: { value: new THREE.Vector4() }, tSol: { value: null }, uFeuP: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, .1)) }, uFeuC: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) } };
export const serre = (x, a, b) => Math.min(b, Math.max(a, x)), al = (a, b, t) => a + (b - a) * t, liss = (a, b, x) => { const t = serre((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ang = (a, b, t) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * t; };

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
export const image = (url, srgb, rep = true) => new THREE.TextureLoader().loadAsync(url).then(t => { t.flipY = !/mer|nuages/.test(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });

// Un seul pixel « impossible » (0/0) deviendrait un point blanc qui bave : on l'arrête à la sortie de chaque matière.
export const SAIN = 'float lisse_(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t);} float sain1(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u?0.:clamp(x,0.,60.);} vec3 sain(vec3 c){return vec3(sain1(c.r),sain1(c.g),sain1(c.b));}\n';
// le ciel dans une direction, et la brume qui fond tout objet lointain dans ce ciel
export const AIR = SAIN + `uniform vec3 uSun,cSol,cHaut,cHor,cHorS,cBas; uniform float uBrume,uEclair,temps; uniform vec4 uFeuP[6]; uniform vec3 uFeuC[6];
vec3 feux(vec3 p,vec3 n){ vec3 o=vec3(0.); for(int i=0;i<6;i++){ vec3 v=uFeuP[i].xyz-p; float d=dot(v,v),k=max(0.,1.-d/(uFeuP[i].w*uFeuP[i].w)); o+=uFeuC[i]*(k*k*(clamp(dot(n,v)/sqrt(d+.01),0.,1.)*.75+.25)/(d+.4)); } return o; }
vec3 ciel(vec3 d){ float s=clamp(dot(d,uSun),0.,1.); float k=.5+.5*dot(normalize(d.xz+vec2(1e-4,2e-4)),normalize(uSun.xz)); k=k*k*k; vec3 h=mix(cHor,cHorS,k); vec3 c=mix(h,cHaut,1.-exp(-max(d.y,0.)*3.1)); float s2=s*s,s8=s2*s2*s2*s2; c+=cSol*(s8*.07+s8*s8*s8*s8*.10); return c+uEclair*vec3(.10,.12,.18); }
vec3 air(vec3 c,vec3 p){ vec3 v=p-cameraPosition; float d=length(v); float x=d*uBrume; float f=1.-exp(-x*sqrt(x+1e-4)); vec3 w=v/max(d,1e-3); w.y=max(w.y,0.)*.7+.015; return mix(c,ciel(normalize(w)),f); }
vec3 ambiance(vec3 n){ return mix(cBas,mix(cHaut,cHor,.55)*1.25,clamp(n.y*.5+.5,0.,1.))+cHorS*.22*clamp(dot(n,normalize(vec3(uSun.x,.1,uSun.z)))*.6+.4,0.,1.)+uEclair*vec3(.35,.42,.6)*clamp(n.y*.5+.6,0.,1.); }
`;
export const airU = () => ({ uSun: U.uSun, cSol: U.cSol, cHaut: U.cHaut, cHor: U.cHor, cHorS: U.cHorS, cBas: U.cBas, uBrume: U.uBrume, uEclair: U.uEclair, temps: U.temps, uFeuP: U.uFeuP, uFeuC: U.uFeuC });

/** matière physique : lumière cuite (carte ou sommets), soleil en direct avec ombres, reflets du ciel, pluie */
export function matiere(o) {
  const m = new THREE.MeshStandardMaterial({ side: o.simple ? THREE.FrontSide : THREE.DoubleSide, map: o.map || null, roughness: .7, metalness: 0 }); if (o.simple) m.shadowSide = THREE.FrontSide;
  const cuit = o.cuit || '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, airU(), { uLampes: U.uLampes, uFoyer: U.uFoyer, uMouille: U.uMouille, tBois: U.tBois, tRoche: U.tRoche, tCuitL: { value: o.lampes || null }, tCuitC: { value: o.cielCuit || null }, uMx: { value: o.mx || new THREE.Vector2(1, 1) }, tMerA: U.tMerA, uMoi: U.uMoi, uCoupe: U.uCoupe, tSol: U.tSol }, o.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 teinte; ${cuit === 'carte' ? 'attribute vec2 uv2; varying vec2 vL;' : cuit === 'sommets' ? 'attribute vec4 cuit; varying vec4 vL;' : 'attribute vec4 ao; varying vec4 vL;'} ${o.equipe ? 'attribute vec3 iC; varying vec3 vC;' : ''} ${o.teteV || ''} varying vec4 vT; varying vec3 vPos,vNW,vLoc; varying vec2 vU; uniform float temps;`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=vec3(normal); vec3 pT=position; ${o.sommet || ''}`)
      .replace('#include <begin_vertex>', `vec3 transformed=pT; vT=${o.navire ? 'vec4(teinte.rgb*vec3(4.,4.,5.),teinte.a)' : 'vec4(teinte.rgb*teinte.rgb,teinte.a)'}; vL=${cuit === 'carte' ? 'uv2' : cuit === 'sommets' ? 'cuit' : 'ao'}; ${o.equipe ? 'vC=iC;' : ''} vU=${o.navire || o.uv ? 'uv' : 'vec2(0.)'};
#ifdef USE_INSTANCING
vLoc=(instanceMatrix*vec4(pT,1.)).xyz; vNW=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
#else
vLoc=pT; vNW=normalize(mat3(modelMatrix)*objectNormal);
#endif
vPos=(modelMatrix*vec4(vLoc,1.)).xyz; ${o.apres || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${AIR}
uniform mediump sampler2DArray tSol; ${o.tete || ''} uniform vec4 uMoi,uCoupe; uniform float uLampes,uFoyer,uMouille; uniform vec2 uMx; uniform sampler2D tBois,tRoche,tMerA${cuit === 'carte' ? ',tCuitL,tCuitC' : ''}; varying ${cuit === 'carte' ? 'vec2' : 'vec4'} vL; ${o.equipe ? 'varying vec3 vC;' : ''} varying vec4 vT; varying vec3 vPos,vNW,vLoc; varying vec2 vU;
vec3 gE; float gO,gPr=1.;
vec3 relief(vec3 n,vec2 nt,vec2 uv,float k){ vec3 q0=dFdx(vPos),q1=dFdy(vPos); vec2 s0=dFdx(uv),s1=dFdy(uv); vec3 a=cross(q1,n),b=cross(n,q0); vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float d=max(max(dot(T,T),dot(B,B)),1e-20); return normalize(n+(T*nt.x+B*nt.y)*(k/sqrt(d))); }
vec3 lamp(vec3 p,vec3 n,vec3 q,vec3 c){ vec3 v=q-p; float d=dot(v,v)+.35; return c*(clamp(dot(n,v)/sqrt(d),0.,1.)*.8+.2)/d; }
vec3 lampes(vec3 p,vec3 n){ vec3 o=vec3(1.,.60,.30)*1.05; return (lamp(p,n,vec3(-2.6,3.6,10.2),o)+lamp(p,n,vec3(2.6,3.6,10.2),o)+lamp(p,n,vec3(-3.2,2.,-1.2),o)+lamp(p,n,vec3(3.2,2.,-1.2),o)+lamp(p,n,vec3(0.,3.2,-11.7),o)+lamp(p,n,vec3(0.,.85,3.0),vec3(1.,.36,.08)*3.*uFoyer))*uLampes; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
${o.simple ? '' : `{ float pr=smoothstep(.55,${o.ajour ? '2.4' : '1.15'},distance(vPos,cameraPosition)); vec3 dm=uMoi.xyz-cameraPosition; float tm=dot(vPos-cameraPosition,dm)/max(dot(dm,dm),1e-3); if(uMoi.w>.5&&tm>0.&&tm<.80) pr=min(pr,smoothstep(${o.ajour ? '.7,1.7' : o.coupe ? '.55,1.15' : '.42,.80'},length(vPos-cameraPosition-dm*tm))); ${o.coupe ? 'pr=min(pr,1.-uCoupe.w*smoothstep(uCoupe.y-.10,uCoupe.y+.02,vLoc.y)*(1.-smoothstep(3.4,5.,distance(vLoc.xz,uCoupe.xz))));' : ''} if(pr<.03)discard; if(pr<.99)gPr=clamp(pr+(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5)*.24,0.,1.); }`}
vec3 c=max(vT.rgb,0.); float a=vT.a,r=.72,me=0.; vec3 em=vec3(0.); vec3 nW=normalize(vNW)*(gl_FrontFacing?1.:-1.); ${o.code || ''}
${cuit === 'carte' ? 'vec4 lu=vec4(texture2D(tCuitL,vL).rgb,texture2D(tCuitC,vL).r); lu*=lu;' : cuit === 'sommets' ? 'vec4 lu=vL*vL;' : 'vec4 lu=vec4(0.,0.,0.,vL.r*vL.r);'}
float mou=${o.sec ? '0.' : 'uMouille*smoothstep(-.1,.5,nW.y)'}; float fl=${o.sec ? '0.' : 'mou*smoothstep(.50,.72,texture2D(tMerA,vLoc.xz*.11).b)*smoothstep(.8,.97,nW.y)'}; c*=1.-.42*mou; r=mix(r,.24,mou*(1.-me)); r=mix(r,.05,fl); nW=normalize(mix(nW,normalize(vNW),fl));
gO=lu.a*${cuit ? 'uMx.y' : '1.'}; gE=ambiance(nW)*gO+${cuit ? 'mix(vec3(dot(lu.rgb,vec3(.33,.55,.12))),lu.rgb,.72)*uMx.x*uLampes*(.75+.25*uFoyer)' : o.equipe ? 'lampes(vLoc,nW)*(.35+.65*lu.a)' : 'vec3(0.)'}+feux(vPos,nW)*${cuit ? '.8' : '(.4+.6*lu.a)'}; diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(nW,0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=r;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me*.88;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=em;')
      .replace('#include <lights_fragment_maps>', `
#if defined( RE_IndirectDiffuse )
  irradiance += PI * gE;
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp(gO*1.15+.08,0.,1.) + (gE-ambiance(nW)*gO)*.55;
#endif`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=sain(air(gl_FragColor.rgb,vPos)); gl_FragColor.a*=gPr;');
  };
  if (o.ajour) m.alphaTest = o.ajour; if (!o.simple) m.alphaToCoverage = true;
  m.customProgramCacheKey = () => JSON.stringify([cuit, !!o.coupe, !!o.ajour, !!o.equipe, !!o.navire, !!o.sec, !!o.simple, !!o.uv, o.code, o.sommet, o.apres, o.tete, o.teteV, !!o.map]); return m;
}
const BOIS = 'vec3 b=texture2D(tBois,vU).rgb; float g=b.r*b.r*2.; ', LAITON = 'c=mix(vec3(.78,.52,.23),vec3(.93,.70,.38),texture2D(tMerA,vLoc.zy*.35+vLoc.x*.2).b); me=1.; r=.24+.16*texture2D(tBois,vLoc.zx*.31+vLoc.y*.4).r;';
export const CODES = {
  bois: BOIS + 'c*=mix(.55,1.25,clamp(g,0.,1.4)); r=.62-.20*g; nW=relief(nW,b.gb-.5,vU,.9);', peint: BOIS + 'c*=mix(.8,1.1,g); r=.34+.12*b.r; nW=relief(nW,b.gb-.5,vU,.35);', laiton: LAITON, fer: 'me=.7; r=.5;', corde: 'c*=.7+.5*step(.5,fract((vLoc.x+vLoc.y+vLoc.z)*9.)); r=.95;', charbon: 'c*=1.4; r=.38;',
  toile: 'float f=.94+.10*texture2D(tBois,vU*3.7).r; float co=lisse_(.035,.0,abs(fract(vU.x*1.6)-.5)); c*=f*(1.-.22*co); r=.80; float dos=clamp(-dot(nW,uSun),0.,1.); em=c*cSol*dos*.10;',
  lueur: 'em=c*vec3(7.,5.2,3.6)*(.35+.65*uLampes);', braises: 'vec2 q=vU-.5; float n=texture2D(tMerA,q*.5+vec2(0.,-temps*.16)).r*texture2D(tMerA,q*.9+vec2(.3,-temps*.27)).b; float v=smoothstep(.05,.75,n+.30-length(q)*.35); em=mix(vec3(1.5,.16,.02),vec3(7.,3.3,.85),v)*(.35+uFoyer); c=vec3(0.);', simple: 'c=diffuseColor.rgb; r=.75;',
  equipe: 'if(a>.85&&a<.95){c*=vC; r=.60;} else if(a<.3){em=c*5.;} else if(a<.6){c=vec3(.88,.62,.30); me=1.; r=.28;} else if(c.g>c.r*1.6&&c.r<.12){r=.06; }',
  roche: 'vec3 w=abs(nW); w=w*w; w/=w.x+w.y+w.z; vec3 q=vLoc*.13; vec3 t=texture2D(tRoche,q.zy).rgb*w.x+texture2D(tRoche,q.xz).rgb*w.y+texture2D(tRoche,q.xy).rgb*w.z; float g=t.r*t.r*2.; c*=mix(.45,1.35,g); nW=normalize(nW+(w.x>w.z?vec3(0.,t.b-.5,t.g-.5):vec3(t.g-.5,t.b-.5,0.))*1.1*(1.-w.y)); r=.9; if(a<.3)em=c*6.*(.3+uLampes); ',
  objet: 'if(a<.3){em=c*7.*(.25+uLampes);} else if(a<.45){float f=.90+.14*texture2D(tBois,vU*3.1).r; c*=f; r=.85; em=c*cSol*clamp(-dot(nW,uSun),0.,1.)*.10;} else if(a<.57){c=mix(c,vec3(.80,.56,.28),step(.9,min(c.r,c.b)));c*=mix(.6,1.1,texture2D(tMerA,vLoc.zy*.35+vLoc.x*.2).b); me=1.; r=.34;} else if(a<.70){ vec3 q=vPos*0.+vLoc*.21; vec3 w=abs(normalize(cross(dFdx(vLoc),dFdy(vLoc))+1e-9)); w*=w; w/=w.x+w.y+w.z; vec3 t=texture(tSol,vec3(q.zy,2.)).rgb*w.x+texture(tSol,vec3(q.xz,2.)).rgb*w.y+texture(tSol,vec3(q.xy,2.)).rgb*w.z; c*=vec3(1.,.97,.92)*(.20+1.55*t.r*t.r); float mo=smoothstep(.45,1.,nW.y+(t.r-.5)*.8)*smoothstep(.42,.72,texture2D(tMerA,vLoc.xz*.09+.2).b+(t.r-.5)*.3); c=mix(c,vec3(.10,.15,.035)*(.5+t.r),mo*.62); r=.88; } else if(a<.8){ vec3 b=texture2D(tBois,vU).rgb; float g=b.r*b.r*2.; c*=mix(.5,1.25,clamp(g,0.,1.4)); r=.70-.15*g; nW=relief(nW,b.gb-.5,vU,.9); }',
  scan: 'c=diffuseColor.rgb*1.15; r=.66;',
  ecorce: 'vec3 b=texture(tSol,vec3(vU,3.)).rgb; c*=vec3(.20,.145,.10)*(.35+2.2*b.r*b.r); c=mix(c,vec3(.10,.14,.04)*(.4+b.r),smoothstep(.1,.7,nW.y)*.5); nW=relief(nW,b.gb-.5,vU,1.); r=.92;',
  feuilles: 'c=diffuseColor.rgb*c; nW=normalize(vNW); r=.62; float dos=pow(clamp(dot(normalize(vPos-cameraPosition),uSun),0.,1.),3.)*.8+.16; em=c*cSol*vec3(1.05,1.,.55)*dos*vL.r*vL.r*.24;\n#ifdef USE_INSTANCING_COLOR\nem*=vColor;\n#endif\n',
  raie: 'if(a<.3){em=c*(3.+2.*sin(temps*4.+vLoc.x)); } r=.32;'
};

/** image finale : halo, couleurs, vignette */
export class Image {
  constructor(R) {
    this.R = R; this.k = 1; this.kk = new THREE.Vector2(1, 1); this.lim = new THREE.Vector2(1, 1); this.un = new THREE.Vector2(1, 1); this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }); this.n = 5; this.b = []; for (let i = 0; i < this.n; i++) this.b.push(new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc.add(this.q);
    const M = (f, u, b) => new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, kk: { value: this.un }, lim: { value: this.un }, ...u }, depthTest: false, depthWrite: false, ...(b ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation } : {}), vertexShader: 'varying vec2 v; void main(){v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: SAIN + 'varying vec2 v; uniform sampler2D t; uniform vec2 px,kk,lim;' + f });
    this.bas = M('uniform float seuil; void main(){vec2 w=v*kk; vec3 c=sain(texture2D(t,min(w,lim)).rgb)*.5; for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px; c+=sain(texture2D(t,min(w+o,lim)).rgb)*.125;} if(seuil>0.){c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(seuil,seuil*2.6,l);} gl_FragColor=vec4(c,1.);}', { seuil: { value: 0 } });
    this.haut = M('uniform float k; void main(){vec3 c=vec3(0.); for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px*.5; c+=texture2D(t,v+o).rgb*.1667; c+=texture2D(t,v+vec2(i==0?-1.:i==1?1.:0.,i==2?-1.:i==3?1.:0.)*px).rgb*.0833;} gl_FragColor=vec4(c*k,1.);}', { k: { value: 1 } }, true);
    this.ray = [0, 1].map(() => new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.rayons = M('uniform vec2 so; uniform float pasR; void main(){ vec2 d=(so-v)*pasR; vec3 c=vec3(0.); vec2 q=v; float k=1.,n=0.; for(int i=0;i<12;i++){ c+=texture2D(t,q).rgb*k; n+=k; k*=.93; q+=d; } gl_FragColor=vec4(c/n,1.); }', { so: { value: new THREE.Vector2() }, pasR: { value: .07 } }); this.soleil = new THREE.Vector3(); this.kRay = 0;
    this.fin = M(`uniform sampler2D b,ra; uniform float kRay,net; uniform float expo,tps,voile,peril; vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 lu(vec2 q){ return min(sain(texture2D(t,min(q,lim)).rgb),vec3(6.)); }
void main(){ vec2 w=v*kk; vec3 m=lu(w),h=lu(w+vec2(0.,px.y)),g=lu(w-vec2(0.,px.y)),e=lu(w+vec2(px.x,0.)),f=lu(w-vec2(px.x,0.)); vec3 mi=min(m,min(min(h,g),min(e,f))),ma=max(m,max(max(h,g),max(e,f))); vec3 c=clamp(m+(m*4.-h-g-e-f)*net,mi*.92,ma*1.06); c=max(c,0.)+sain(texture2D(b,v).rgb)*.10+sain(texture2D(ra,v).rgb)*kRay; c*=expo; vec2 q=v-.5; c*=1.-dot(q,q)*.7; c=aces(c); float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,1.10); c=mix(c,c*vec3(1.05,1.0,.93),smoothstep(.3,1.,l)); c=mix(c,vec3(l*.9,l*.25,l*.2),peril*smoothstep(.15,.6,dot(q,q))); c*=voile;
 c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy+tps,vec2(12.9,78.2)))*43758.5)-.5)*.012; gl_FragColor=vec4(c,1.);}`, { b: { value: null }, ra: { value: null }, kRay: { value: 0 }, net: { value: .16 }, expo: { value: 1 }, tps: { value: 0 }, voile: { value: 1 }, peril: { value: 0 } });
  }
  /** netteté : on ne calcule qu'une part de la toile, dont la taille ne change jamais. Rien à refaire, donc jamais d'écran vide. */
  part(k) { const w = this.rt.width, h = this.rt.height, a = Math.max(2, Math.round(w * k)), b = Math.max(2, Math.round(h * k)); this.k = k; this.rt.viewport.set(0, 0, a, b); this.kk.set(a / w, b / h); this.lim.set((a - .5) / w, (b - .5) / h); }
  taille(w, h) { this.rt.setSize(w, h); let a = w >> 1, b = h >> 1; for (const r of this.b) { r.setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } for (const r of this.ray) r.setSize(Math.max(2, w >> 3), Math.max(2, h >> 3)); this.part(this.k); }
  passe(m, src, dst) { m.uniforms.t.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height); const e = src === this.rt; m.uniforms.kk.value = e ? this.kk : this.un; m.uniforms.lim.value = e ? this.lim : this.un; this.q.material = m; this.R.setRenderTarget(dst); this.R.render(this.sc, this.cam); }
  finir() {
    const R = this.R, a = R.autoClear; R.autoClear = false; let s = this.rt; for (const [i, b] of this.b.entries()) { this.bas.uniforms.seuil.value = i ? 0 : .95; this.passe(this.bas, s, b); s = b; }
    this.fin.uniforms.kRay.value = this.kRay; if (this.kRay > .002) { this.rayons.uniforms.so.value.set(this.soleil.x, this.soleil.y); this.rayons.uniforms.pasR.value = .075; this.passe(this.rayons, this.b[2], this.ray[0]); this.rayons.uniforms.pasR.value = .0066; this.passe(this.rayons, this.ray[0], this.ray[1]); } this.fin.uniforms.ra.value = this.ray[1].texture;
    for (let i = this.n - 1; i > 0; i--) { this.haut.uniforms.k.value = .95; this.passe(this.haut, this.b[i], this.b[i - 1]); }
    this.fin.uniforms.b.value = this.b[0].texture; this.passe(this.fin, this.rt, null); R.autoClear = a;
  }
}

/** plusieurs images rangées dans une seule texture à étages */
export async function etages(urls, n = 1024) {
  const d = new Uint8Array(n * n * 4 * urls.length); await Promise.all(urls.map(async (u, i) => { const im = await new THREE.ImageLoader().loadAsync(u), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n); d.set(x.getImageData(0, 0, n, n).data, i * n * n * 4); }));
  const t = new THREE.DataArrayTexture(d, n, n, urls.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
