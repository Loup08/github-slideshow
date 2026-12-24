// Chaîne d'image : reflet de la mer, scène HDR, halo, rayons, étalonnage.
import * as THREE from '../lib/three.module.min.js';
import { SOLEIL, U } from './commun.js';
import { REFLET } from './nature.js';

const VS = `varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export class Rendu {
  constructor(canvas, qualite) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: qualite.capture });
    r.autoClear = false; r.info.autoReset = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1);
    this.q = { ech: 1, reflet: .42, msaa: 4, ...qualite };
    const t = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    this.scene = t({ depthBuffer: true, samples: this.q.msaa }); this.miroir = t({ depthBuffer: true, samples: 0 });
    this.bas = [...Array(5)].map(() => t()); this.haut = [...Array(4)].map(() => t()); this.rayons = t();
    REFLET.uReflet.value = this.miroir.texture;
    this.camR = new THREE.PerspectiveCamera(); this.camR.layers.set(0); this.camR.layers.enable(2);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), null); this.quad.frustumCulled = false; this.qc = new THREE.Camera();
    const m = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 v; uniform sampler2D a; uniform vec2 px;` + frag, uniforms: { a: { value: null }, px: { value: new THREE.Vector2() }, ...u }, depthTest: false, depthWrite: false });
    this.mSeuil = m(`void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); vec3 s=min(texture(a,v+o*px).rgb,vec3(14.)); c+=s/(1.+max(s.r,max(s.g,s.b))*.25); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.55,1.7,l),1.); }`);
    this.mBas = m(`void main(){ vec3 c=texture(a,v).rgb*4.; c+=texture(a,v+px).rgb+texture(a,v-px).rgb+texture(a,v+vec2(px.x,-px.y)).rgb+texture(a,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`);
    this.mHaut = m(`uniform sampler2D b; uniform float f; void main(){ vec3 c=texture(a,v+vec2(px.x*2.,0.)).rgb+texture(a,v-vec2(px.x*2.,0.)).rgb+texture(a,v+vec2(0.,px.y*2.)).rgb+texture(a,v-vec2(0.,px.y*2.)).rgb; c+=2.*(texture(a,v+px).rgb+texture(a,v-px).rgb+texture(a,v+vec2(px.x,-px.y)).rgb+texture(a,v+vec2(-px.x,px.y)).rgb); gl_FragColor=vec4(texture(b,v).rgb+c/12.*f,1.); }`, { b: { value: null }, f: { value: .85 } });
    this.mRay = m(`uniform vec2 so; uniform float vis; void main(){ vec2 d=(so-v)/20.*.85; vec2 p=v+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5); vec3 c=vec3(0.); float w=1.; for(int i=0;i<20;i++){ c+=texture(a,p).rgb*w; w*=.93; p+=d; } gl_FragColor=vec4(c*vis*.05,1.); }`, { so: { value: new THREE.Vector2 }, vis: { value: 0 } });
    this.mFin = m(/* glsl */`uniform sampler2D halo,ray; uniform float t,vitesse,choc,cine,aube,nuit; uniform vec2 fuite;
      vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
      void main(){
        vec2 d=v-fuite; float r=length(d*vec2(px.y/px.x,1.)*.9); vec3 c;
        float k=vitesse*smoothstep(.16,.85,r)*.055+choc*.012;
        if(k>.0004){ c=vec3(0.); float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); for(int i=0;i<7;i++){ float q=(float(i)+j)/7.; c+=texture(a,v-d*k*q).rgb; } c/=7.; c.r=mix(c.r,texture(a,v-d*k*1.3).r,.3); }
        else c=texture(a,v).rgb;
        c+=texture(halo,v).rgb*mix(.105,.055,aube)+texture(ray,v).rgb*mix(1.,.45,aube);
        c*=mix(1.32,.86,aube); c=max(c-aube*.028,0.); c=aces(c);
        float l=dot(c,vec3(.25,.65,.10)); c=mix(vec3(l),c,1.12);
        c=mix(c,c*vec3(.93,1.,1.09),(1.-smoothstep(0.,.45,l))*.55); c=mix(c,c*vec3(1.06,1.,.93),smoothstep(.35,1.,l)*.7);
        float vg=length((v-.5)*vec2(1.05,1.1)); c*=1.-smoothstep(.38,.92,vg)*.42;
        c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
        c*=1.-nuit;
        gl_FragColor=vec4(c,1.); }`,
      { halo: { value: null }, ray: { value: null }, t: { value: 0 }, vitesse: { value: 0 }, choc: { value: 0 }, cine: { value: 0 }, aube: U.uAube, nuit: { value: 0 }, fuite: { value: new THREE.Vector2(.5, .5) } });
    this.v3 = new THREE.Vector3(); this.n = 0;
  }
  taille(w, h, dpr) {
    const k = Math.min(dpr, 2) * this.q.ech; this.W = Math.max(8, Math.round(w * k)); this.H = Math.max(8, Math.round(h * k));
    this.r.setSize(this.W, this.H, false); this.scene.setSize(this.W, this.H); this.miroir.setSize(this.W * this.q.reflet | 0, this.H * this.q.reflet | 0);
    let a = this.W >> 1, b = this.H >> 1; this.bas.forEach((t, i) => { t.setSize(Math.max(a, 2), Math.max(b, 2)); if (i < 4) this.haut[i].setSize(Math.max(a, 2), Math.max(b, 2)); if (i === 1) this.rayons.setSize(Math.max(a, 2), Math.max(b, 2)); a >>= 1; b >>= 1; });
  }
  passe(m, src, dst) { m.uniforms.a.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height); this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.quad, this.qc); }
  reflet(scene, cam) { // caméra jumelle sous l'eau, plan de coupe oblique au ras de la surface
    const c = this.camR; cam.updateMatrixWorld(); const p = this.v3.setFromMatrixPosition(cam.matrixWorld), e = cam.matrixWorld.elements;
    c.position.set(p.x, -p.y, p.z); const vise = new THREE.Vector3(p.x - e[8], -(p.y - e[9]), p.z - e[10]); c.up.set(-e[4], e[5], -e[6]); c.lookAt(vise); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    REFLET.uMatR.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -.25, 0)).applyMatrix4(c.matrixWorldInverse), q = new THREE.Vector4(), P = c.projectionMatrix, k = P.elements;
    q.x = (Math.sign(pl.normal.x) + k[8]) / k[0]; q.y = (Math.sign(pl.normal.y) + k[9]) / k[5]; q.z = -1; q.w = (1 + k[10]) / k[14];
    const v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); v.multiplyScalar(2 / v.dot(q)); k[2] = v.x; k[6] = v.y; k[10] = v.z + 1; k[14] = v.w;
    c.projectionMatrixInverse.copy(P).invert();
    this.r.setRenderTarget(this.miroir); this.r.clear(); this.r.render(scene, c);
  }
  image(scene, cam, fx) {
    const r = this.r; r.info.reset(); this.n++;
    if (this.q.reflet > .3 || this.n & 1) this.reflet(scene, cam);
    r.setRenderTarget(this.scene); r.clear(); r.render(scene, cam);
    this.passe(this.mSeuil, this.scene, this.bas[0]); for (let i = 1; i < 5; i++) this.passe(this.mBas, this.bas[i - 1], this.bas[i]);
    let h = this.bas[4]; for (let i = 3; i >= 0; i--) { this.mHaut.uniforms.b.value = this.bas[i].texture; this.passe(this.mHaut, h, this.haut[i]); h = this.haut[i]; }
    const s = this.v3.copy(SOLEIL).multiplyScalar(5000).add(cam.position).project(cam), dv = SOLEIL.dot(cam.getWorldDirection(new THREE.Vector3()));
    this.mRay.uniforms.so.value.set(s.x * .5 + .5, s.y * .5 + .5); this.mRay.uniforms.vis.value = Math.max(0, Math.min(1, dv * 2.2 - .4)); this.passe(this.mRay, this.bas[1], this.rayons);
    const u = this.mFin.uniforms; u.halo.value = h.texture; u.ray.value = this.rayons.texture; for (const k in fx) if (k in u) (u[k].value.copy ? u[k].value.copy(fx[k]) : u[k].value = fx[k]);
    this.passe(this.mFin, this.scene, null);
  }
}
