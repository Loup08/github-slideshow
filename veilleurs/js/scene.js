// Le décor, la lumière, la caméra et la mesure de fluidité.
import * as THREE from 'three';
import { GLTFLoader } from './../lib/ext/GLTFLoader.js';
import { MeshoptDecoder } from './../lib/ext/meshopt_decoder.module.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const VERS_SOLEIL = V(-.55, .72, .42).normalize();
export const toile = document.getElementById('toile');
export const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance', stencil: false });
rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap; rendu.shadowMap.autoUpdate = true;
export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .1, 400);
export const temps = { value: 0 }, nuit = { value: 0 }; // nuit : 1 quand un ultime assombrit le monde
const assombris = [];
export const lumieres = l => { const s = new THREE.DirectionalLight(0xfff0d8, 2.5), h = new THREE.HemisphereLight(0xcfe0ff, 0xb89a96, 1.75); s.position.copy(VERS_SOLEIL).multiplyScalar(20); l.add(s, s.target, h); return s; };
const soleil = lumieres(scene); soleil.castShadow = true; soleil.shadow.mapSize.set(1024, 1024); Object.assign(soleil.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 4, far: 36 }); soleil.shadow.radius = 2.5; soleil.shadow.bias = -.002;

// ---- Ciel : peint une seule fois dans une image, puis simplement affiché
function ciel() {
	const cible = new THREE.WebGLRenderTarget(2048, 1024, { minFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
	const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float b(vec2 p,float T){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float x0=mod(i.x,T),x1=mod(i.x+1.,T);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
float fb(vec2 p,float T){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*b(p,T);p*=2.;T*=2.;a*=.5;}return s;}
vec3 c(int x){return pow(vec3((x>>16)&255,(x>>8)&255,x&255)/255.,vec3(2.2));}
void main(){float a=u.x,e=(u.y-.5)*3.14159;float y=max(e,0.);
 vec3 k=mix(c(0xffd9a8),c(0xf79c9a),smoothstep(0.,.16,y));k=mix(k,c(0x9c86d8),smoothstep(.10,.42,y));k=mix(k,c(0x3f63c4),smoothstep(.32,.95,y));
 float d=distance(vec2((a-.785)*6.283*cos(e),e),vec2(0.,.17));k+=c(0xffc070)*exp(-d*3.2)*.55+c(0xfff0c8)*(smoothstep(.062,.055,d)*.9+exp(-d*14.)*.8);
 for(int i=0;i<3;i++){float f=float(i),s=5.+f*4.;vec2 p=vec2(a*s*2.,(e-.02*f)*s*(1.5+f*.2)+f*7.3);float n=fb(p,s*2.),n2=fb(p+vec2(-.16,.20),s*2.);float bande=smoothstep(.03+.05*f,.15+.08*f,e)*(1.-smoothstep(.40+.12*f,.75+.12*f,e));float q=smoothstep(.50,.60,n*bande+.12*bande);float l=smoothstep(-.02,.10,n-n2);
  vec3 cc=mix(c(0xc98bb8),c(0xfff1dc),l);cc=mix(cc,k,.30-.08*f);cc+=c(0xffb070)*exp(-d*2.6)*.35;k=mix(k,cc,q*.92);}
 for(int i=0;i<4;i++){float f=float(i),T=9.+f*8.;float r=.085-f*.017+(.13-f*.022)*(fb(vec2(a*T,f*3.7),T)-.42)*(1.6);r*=.55+.45*smoothstep(.02,.16,abs(a-.75-.02*f));float q=smoothstep(r+.0015,r-.0015,e);vec3 cc=mix(c(0xc79fd0),c(0x5a63b0),f/3.);cc=mix(cc,c(0xffcfae),smoothstep(.09,-.02,e)*(.75-f*.12));k=mix(k,cc,q);}
 k+=(h(gl_FragCoord.xy*.013)-.5)/180.;gl_FragColor=vec4(pow(max(k,0.),vec3(1./2.2)),1.);}` });
	const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); rendu.setRenderTarget(cible); rendu.render(s, camera); rendu.setRenderTarget(null); m.dispose();
	cible.texture.colorSpace = THREE.NoColorSpace; cible.texture.wrapS = THREE.RepeatWrapping;
	const d = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: cible.texture }, nuit }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform float nuit;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(mix(c,c*c*vec3(.20,.24,.46),nuit),1.);}' })); d.renderOrder = -10; scene.add(d); return d;
}
export const dome = ciel();
// ---- La mer, façon dessin animé
{ const g = new THREE.PlaneGeometry(600, 600); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: temps, nuit }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `uniform float t,nuit;varying vec3 w;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float b(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float d=length(w.xz-cameraPosition.xz);float k=smoothstep(20.,260.,d);vec3 c=mix(vec3(.10,.52,.66),vec3(.98,.74,.66),k);c=mix(c,vec3(.24,.66,.74),smoothstep(24.,10.,length(w.xz))*.7);
 vec2 p=w.xz*vec2(.12,.34);float n=b(p+vec2(t*.10,t*.16))*.6+b(p*2.3-vec2(t*.2,t*.05))*.4;float l=smoothstep(.60,.64,n)*(1.-k);c=mix(c,vec3(.72,.93,.93),l*.55);
 float s=exp(-abs(w.x)*(.05+.9/(d*.12+1.)))*smoothstep(-6.,-40.,w.z);c+=vec3(1.,.78,.46)*s*(.25+.9*smoothstep(.52,.62,n));
 gl_FragColor=vec4(mix(c,c*c*vec3(.14,.22,.42),nuit),1.);}` })); m.position.y = -8.4; m.renderOrder = -9; scene.add(m); }

const charge = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), im = new THREE.TextureLoader();
export const glb = u => charge.loadAsync(u);
export async function arene() {
	const [g, sol, decor] = await Promise.all([glb('modeles/arene.glb'), im.loadAsync('modeles/sol.jpg'), im.loadAsync('modeles/decor.jpg')]);
	for (const t of [sol, decor]) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
	g.scene.traverse(o => { if (!o.isMesh) return; const nom = /sol|decor|vivant/.exec(o.name + o.parent.name)?.[0]; o.matrixAutoUpdate = false;
		if (nom === 'vivant') { o.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); o.material.onBeforeCompile = s => { s.uniforms.t = temps; s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float q=t*1.6+uv.y*6.283+position.x*.6;transformed+=vec3(sin(q),sin(q*1.7)*.35,cos(q*.8))*uv.x*.075;'); }; }
		else o.material = new THREE.MeshBasicMaterial({ map: nom === 'sol' ? sol : decor });
		assombris.push(o.material); });
	scene.add(g.scene);
	const o = new THREE.Mesh(new THREE.CircleGeometry(7.5, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x2b1d58, opacity: .46 })); o.position.y = .055; o.receiveShadow = true; o.renderOrder = 1; scene.add(o);
	const r = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 9.8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: temps, nuit }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,nuit;varying vec2 u;float an(float r,float c,float e){return smoothstep(e,e*.35,abs(r-c));}
void main(){float r=length(u),a=atan(u.y,u.x),s=an(r,.95,.010)+an(r,.90,.005)+an(r,.42,.008);float p=a+t*.05;float k=fract(p*24./6.2832);s+=step(.82,r)*step(r,.875)*step(.25,k)*step(k,.62)*step(.35,fract(sin(floor(p*24./6.2832)*7.1)*43.7))*.8;float q=6.2832/8.,b=mod(a-t*.03,q)-q*.5;vec2 v=r*vec2(cos(b),abs(sin(b)));s+=smoothstep(.007,.002,abs(dot(v-vec2(.42,0.),normalize(vec2(.17,.40)))))*step(r,.80)*step(.42,r);
 float o=.55+.45*sin(t*1.5-r*7.);gl_FragColor=vec4(vec3(.25,.95,.95)*s*o*(.34+nuit*.9),1.);}` })); r.position.y = .06; r.renderOrder = 2; scene.add(r);
}
// ---- Caméra : des plans qui s'enchaînent, avec un léger souffle
const C = { p: V(0, 5, 12), v: V(0, 1, 0), f: 50, p0: V(), v0: V(), f0: 50, p1: V(0, 5, 12), v1: V(0, 1, 0), f1: 50, t: 1, d: 1, secousse: 0 };
export let portrait = true;
export function plan(p, v, f = 50, d = .6) { C.p0.copy(C.p); C.v0.copy(C.v); C.f0 = C.f; C.p1.copy(p); C.v1.copy(v); C.f1 = f; C.t = 0; C.d = d; if (!d) { C.t = 1; C.p.copy(p); C.v.copy(v); C.f = f; } }
export const PLANS = { combat: d => portrait ? plan(V(.9, 7.0, 14.9), V(0, .1, -1.5), 47, d) : plan(V(1.2, 5.0, 11.6), V(0, -.45, -.5), 41, d), titre: d => portrait ? plan(V(-1.8, 2.0, 10.4), V(.3, 3.2, 0), 58, d) : plan(V(-3, 2, 11), V(.6, 2.4, 0), 44, d) };
export const secouer = q => C.secousse = Math.max(C.secousse, q);
export function cadre(dt) {
	if (C.t < 1) { C.t = Math.min(1, C.t + dt / C.d); const k = C.t < .5 ? 4 * C.t ** 3 : 1 - (-2 * C.t + 2) ** 3 / 2; C.p.lerpVectors(C.p0, C.p1, k); C.v.lerpVectors(C.v0, C.v1, k); C.f = C.f0 + (C.f1 - C.f0) * k; }
	const t = temps.value; C.secousse = Math.max(0, C.secousse - dt * 2.4); const s = C.secousse ** 2 * .5;
	camera.position.set(C.p.x + Math.sin(t * .5) * .07 + Math.sin(t * 71) * s, C.p.y + Math.sin(t * .37) * .05 + Math.sin(t * 83) * s, C.p.z); camera.lookAt(C.v); if (camera.fov !== C.f) { camera.fov = C.f; camera.updateProjectionMatrix(); }
}
// ---- Taille et fluidité
export const mesure = { ips: 60, min: 999, somme: 0, n: 0, ech: 0, baisses: 0 }; let t0 = 0, n = 0, lent = 0;
export function taille() { const l = innerWidth, h = innerHeight; portrait = h > l; rendu.setPixelRatio(Math.min(devicePixelRatio, [2, 1.6, 1.25, 1][mesure.baisses])); rendu.setSize(l, h, false); camera.aspect = l / h; camera.updateProjectionMatrix(); }
export function compter(ms, actif) { n++; if (!t0) t0 = ms; if (ms - t0 < 1000) return false; mesure.ips = Math.round(n * 1000 / (ms - t0)); const long = ms - t0 > 2500; t0 = ms; n = 0; if (long || !actif) return true;
	mesure.somme += mesure.ips; mesure.n++; mesure.min = Math.min(mesure.min, mesure.ips); lent = mesure.ips < 48 ? lent + 1 : 0; if (lent >= 3 && mesure.baisses < 3) { mesure.baisses++; lent = 0; taille(); } return true; }
export function dessiner() { const k = 1 - nuit.value * .72; for (const m of assombris) m.color.setRGB(k * (1 - nuit.value * .25), k * (1 - nuit.value * .1), Math.min(1, k * (1 + nuit.value * .5))); rendu.render(scene, camera); }
addEventListener('resize', taille); taille();
