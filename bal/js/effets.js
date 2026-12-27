// Plumes et fumée d'une disparition, anneau sous la personne visée
import { THREE, U, SAIN } from './moteur.js';
const N = 46, B = 6;
export class Effets {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); this.o = new THREE.InstancedBufferAttribute(new Float32Array(N * B * 4), 4); for (let i = 0; i < N * B; i++) this.o.setW(i, -99); g.setAttribute('o', this.o); const s = new Float32Array(N * B * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N * B; this.k = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: U.temps, c: U.chaud }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 o,s; uniform float t; varying vec2 v; varying vec3 w; varying float a,fum; void main(){ float d=t-o.w, L=s.w<.3?1.3:3.2+s.x*1.4; bool fu=s.w<.3; v=position.xy; w=s.xyz; fum=fu?1.:0.; a=d<0.||d>L?0.:1.; vec3 p=o.xyz; float an=s.x*6.283, k=1.-exp(-d*3.2);
        if(fu){ p+=vec3(cos(an),0.,sin(an))*k*.42*s.y; p.y+=(s.z-.55)*1.3+k*.25; a*=.42*(1.-smoothstep(.1,L,d))*smoothstep(0.,.1,d); vec4 e=viewMatrix*vec4(p,1.); e.xy+=v*(.22+.42*k); gl_Position=projectionMatrix*e; if(a<=0.)gl_Position=vec4(2.,2.,2.,1.); return; }
        p+=vec3(cos(an),0.,sin(an))*k*(.25+.95*s.y); p.y+=(s.z-.5)*1.1+k*.55-d*d*.10-d*.22; p.xz+=vec2(sin(d*2.6+an*3.),cos(d*2.1+an*5.))*.09*k; p.y=max(p.y,.03); a*=(1.-smoothstep(L*.75,L,d))*smoothstep(1.1,1.7,distance(p,cameraPosition)); float r=an*4.+d*(1.2+s.y*2.), i=an*2.+sin(d*2.3+an)*1.1; vec3 x=vec3(cos(r),sin(i)*.55,sin(r)), y=normalize(vec3(-sin(r)*sin(i),cos(i)*.9,cos(r)*sin(i))+.001); if(p.y<.04){x=vec3(cos(an),0.,sin(an)); y=vec3(-sin(an),0.,cos(an));}
        p+=x*v.x*.026+y*v.y*.085; gl_Position=a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: SAIN + `varying vec2 v; varying vec3 w; varying float a,fum; uniform float c; void main(){ float e=c*.8+.2; if(fum>.5){ float r=length(v); gl_FragColor=vec4(vec3(.05,.055,.075)*e,a*pow(max(0.,1.-r),1.4)); return; } float l=.95*sqrt(max(0.,1.-v.y*v.y))*(.62+.38*v.y*-1.); if(abs(v.x)>l)discard; float ti=smoothstep(.16,.04,abs(v.x)); vec3 k=w.z>.72?vec3(.62,.55,.45):vec3(.035,.032,.045)+vec3(.05,.06,.09)*abs(v.x); gl_FragColor=vec4(sain(mix(k,k*1.9+.03,ti)*e),a); }` }));
    m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.m = m;
    this.an = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: U.temps }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float t; void main(){ float r=length(v), an=atan(v.y,v.x+1e-5)+t*.5; float g=1.-smoothstep(.02,.06,abs(r-.80)); float d=step(.25,fract(an/6.2832*6.)); gl_FragColor=vec4(.75,.10,.05,g*d*.95+.16*max(0.,1.-abs(r-.80)*5.)); }' })); this.an.visible = false; this.an.renderOrder = 3; scene.add(this.an);
  }
  eclat(x, y, z) { const k = this.k; this.k = (k + 1) % B; for (let i = 0; i < N; i++) this.o.setXYZW(k * N + i, x, y, z, U.temps.value + Math.random() * .05); this.o.needsUpdate = true; }
  viser(g) { this.an.visible = !!g; if (g) this.an.position.set(g.x, g.h + .02, g.z); }
}
