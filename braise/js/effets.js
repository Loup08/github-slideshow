// Particules (feu, embruns, encre), flammes des brasiers, feux follets, ombres masquées.
import * as THREE from '../lib/three.module.min.js';
import { matiere, graine, U } from './commun.js';

const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
const carre = n => { const g = new THREE.InstancedBufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };
const fini = (scene, g, m, o) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.layers.set(1); q.renderOrder = o; scene.add(q); return q; };

export class Particules { // anneau de N particules, calculées sur la carte graphique
  constructor(scene, N = 1100) {
    this.N = N; this.k = 0; const g = carre(N); this.a = ['aP', 'aV', 'aI'].map(n => { const b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; });
    for (let i = 0; i < N; i++) this.a[0].array[i * 4 + 3] = -99;
    fini(scene, g, matiere({ ...PRE, vert: /* glsl */`
      attribute vec4 aP,aV,aI; varying vec2 vU; varying float vT,vK,vG; varying vec3 vP;
      void main(){ float age=uTemps-aP.w, t=age/aV.w; vT=t; vK=aI.x; vG=aI.z; vU=position.xy; if(t<0.||t>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float fr=aI.x<.5?1.6:aI.x<1.5?.8:aI.x<2.5?1.2:1.5; float e=(1.-exp(-fr*age))/fr; vec3 p=aP.xyz+aV.xyz*e;
        if(aI.x<.5) p.y+=age*age*3.5; else if(aI.x<1.5) p.y-=age*age*9.; else if(aI.x<2.5) p+=vec3(sin(age*5.+vG*40.),age*2.5,cos(age*4.+vG*30.))*.7; else p.y+=age*1.5;
        float s=aI.y*(aI.x<.5?mix(.14,1.,pow(t,.7)):aI.x<1.5?mix(.5,1.2,t):aI.x<2.5?1.-t*.6:mix(.6,1.3,t)); vP=p; vec4 q=viewMatrix*vec4(p,1.); float a=vG*6.28+age*(vG-.5)*3.; q.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s; gl_Position=projectionMatrix*q; }`,
      frag: /* glsl */`varying vec2 vU; varying float vT,vK,vG; varying vec3 vP;
      void main(){ float r=length(vU); if(r>1.) discard; vec4 n=texture(uBruit,vU*.13+vec2(vG*7.,vG*3.-vT*.18)); float d=1.-r;
        if(vK<.5){ float f=smoothstep(.0,.55,d*1.15+(n.r-.5)*2.1-vT*.8); vec3 c=mix(vec3(5.2,2.3,.55),vec3(3.2,.60,.07),smoothstep(.0,.42,vT)); c=mix(c,vec3(.50,.07,.02),smoothstep(.38,.9,vT)); gl_FragColor=vec4(c*f*(1.-vT)*.50,f*smoothstep(.45,.9,vT)*(1.-vT)*.55); }
        else if(vK<1.5){ float f=smoothstep(.1,.8,d+(n.r-.5)*1.1)*(1.-vT)*.42; vec3 c=ambiance(vec3(0.,1.,0.))*2.3+jourSoleil()*.22+lampes(vP,eveil(vP.xz))*.4; gl_FragColor=vec4(brume(c,vP)*f,f); }
        else if(vK<2.5){ gl_FragColor=vec4(vec3(5.,1.8,.45)*exp(-r*r*5.)*(1.-vT),0.); }
        else { float f=smoothstep(.0,.6,d+(n.r-.5)*1.4)*(1.-vT)*.85; float b=smoothstep(.25,.0,abs(d+(n.r-.5)*1.4-.18)); gl_FragColor=vec4(vec3(.006,.004,.012)*f+vec3(.16,.04,.36)*b*(1.-vT)*.35,f); } }` }), 5);
  }
  jet(type, x, y, z, vx, vy, vz, vie, taille) { const k = this.k, [P, V, I] = this.a.map(b => b.array); P[k * 4] = x; P[k * 4 + 1] = y; P[k * 4 + 2] = z; P[k * 4 + 3] = U.uTemps.value; V[k * 4] = vx; V[k * 4 + 1] = vy; V[k * 4 + 2] = vz; V[k * 4 + 3] = vie; I[k * 4] = type; I[k * 4 + 1] = taille; I[k * 4 + 2] = Math.random(); this.k = (k + 1) % this.N; this.sale = true; }
  maj() { if (this.sale) for (const b of this.a) b.needsUpdate = true; this.sale = false; }
}

// Flamme et colonne de lumière de chaque brasier. aB : position, état (0 éteint → 1 allumé)
export function faireBrasiers(scene, L) {
  const etat = new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(b => [b.x, b.y + 11.5, b.z, 0])), 4), g1 = carre(L.length), g2 = carre(L.length); g1.setAttribute('aB', etat); g2.setAttribute('aB', etat); etat.setUsage(THREE.DynamicDrawUsage);
  fini(scene, g1, matiere({ ...PRE, vert: `attribute vec4 aB; varying vec2 vU; varying float vF,vG; void main(){ vU=position.xy*.5+.5; vF=aB.w; vG=aB.x*.013; vec3 d=cameraPosition-aB.xyz; vec3 l=normalize(vec3(d.z,0.,-d.x)); vec3 p=aB.xyz+l*position.x*8.5+vec3(0.,(vU.y*21.-2.5)*min(1.,aB.w*1.2),0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    frag: `varying vec2 vU; varying float vF,vG; void main(){ if(vF<=0.) discard; float t=uTemps; vec2 u=vec2(vU.x-.5,vU.y); float n=texture(uBruit,vec2(u.x*.42+vG,u.y*.20-t*.34)).r, m=texture(uBruit,vec2(u.x*.9-vG,u.y*.42-t*.62)).r; float w=mix(.36,.02,pow(u.y,.75)); float d=1.-abs(u.x+(n-.5)*.42*u.y)/w; float f=d*.9+(n*.65+m*.5-.62)*1.5-u.y*.75+.12; float a=smoothstep(0.,.45,f)*smoothstep(0.,.07,u.y); vec3 c=mix(vec3(2.6,.42,.05),vec3(7.5,4.2,1.3),smoothstep(.25,1.05,f)); gl_FragColor=vec4(c*a*vF,a*.25); }` }), 4);
  fini(scene, g2, matiere({ ...PRE, vert: `attribute vec4 aB; varying vec2 vU; varying float vF,vD; void main(){ vU=vec2(position.x,position.y*.5+.5); vF=aB.w; vec3 d=cameraPosition-aB.xyz; vD=length(d); vec3 l=normalize(vec3(d.z,0.,-d.x)); vec3 p=aB.xyz+l*position.x*(3.+vD*.012)+vec3(0.,vU.y*420.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    frag: `varying vec2 vU; varying float vF,vD; void main(){ float b=exp(-vU.x*vU.x*5.)*pow(1.-vU.y,2.2)*(1.-smoothstep(.85,1.,abs(vU.x))); float p=.75+.25*sin(uTemps*2.4-vU.y*22.); vec3 c=mix(vec3(.10,.42,.75)*p,vec3(1.1,.42,.10)*.55,smoothstep(0.,.3,vF)); gl_FragColor=vec4(c*b*.62*smoothstep(25.,120.,vD),0.); }` }), 4);
  return { regler(i, v) { etat.array[i * 4 + 3] = v; etat.needsUpdate = true; } };
}

export function faireFollets(scene, L) { // petites flammes à cueillir
  const n = L.length, g = carre(n), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aO', a);
  fini(scene, g, matiere({ ...PRE, vert: `attribute vec4 aO; varying vec2 vU; varying float vA,vG; void main(){ vU=position.xy; vG=fract(aO.x*.137+aO.z*.071); vec3 p=aO.xyz; p.y+=sin(uTemps*2.+vG*40.)*.5; vec4 q=viewMatrix*vec4(p,1.); vA=aO.w*(1.-smoothstep(500.,700.,-q.z)); q.xy+=position.xy*(3.4+max(-q.z-80.,0.)*.010)*aO.w; gl_Position=projectionMatrix*q; }`,
    frag: `varying vec2 vU; varying float vA,vG; void main(){ if(vA<=0.) discard; vec2 u=vU*vec2(1.,.82)+vec2(0.,.16); float n=texture(uBruit,vec2(u.x*.16+vG,u.y*.11-uTemps*.34)).r-.5; float w=u.y>0.?mix(.34,.0,min(u.y*1.25,1.)):.34; float r=u.y>0.?abs(u.x+n*u.y*.9)/max(w,.01):length(u)/.34; float f=1.-smoothstep(.55,1.05,r); float h=exp(-dot(vU,vU)*4.2)*(1.-smoothstep(.7,1.,length(vU))); gl_FragColor=vec4((vec3(5.,2.4,.7)*f+vec3(1.,.36,.08)*h*.9)*vA,0.); }` }), 4);
  L.forEach((o, i) => a.array.set([o.x, o.y, o.z, 1], i * 4)); a.needsUpdate = true;
  return { regler(i, x, y, z, v) { a.array.set([x, y, z, v], i * 4); a.needsUpdate = true; } };
}

export function faireOmbres(scene, n) { // masques de théâtre portés par de l'encre
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, N, N);
  const h = g.createRadialGradient(128, 120, 30, 128, 128, 150); h.addColorStop(0, 'rgba(255,255,255,.5)'); h.addColorStop(1, 'rgba(70,50,60,.75)'); g.fillStyle = h; g.fillRect(0, 0, N, N);
  const sym = f => { for (const s of [1, -1]) { g.save(); g.translate(128, 0); g.scale(s, 1); f(); g.restore(); } };
  sym(() => { g.fillStyle = '#0a0508'; g.beginPath(); g.moveTo(16, 112); g.quadraticCurveTo(48, 82, 88, 88); g.quadraticCurveTo(62, 122, 16, 112); g.fill(); g.fillStyle = '#b01a18'; g.beginPath(); g.moveTo(14, 82); g.quadraticCurveTo(50, 44, 98, 52); g.quadraticCurveTo(54, 62, 18, 92); g.fill(); g.beginPath(); g.moveTo(40, 128); g.quadraticCurveTo(58, 160, 48, 196); g.quadraticCurveTo(46, 160, 30, 134); g.fill(); g.beginPath(); g.moveTo(0, 20); g.quadraticCurveTo(16, 36, 0, 70); g.fill(); g.fillStyle = '#0a0508'; g.beginPath(); g.moveTo(0, 178); g.quadraticCurveTo(30, 170, 52, 184); g.quadraticCurveTo(28, 206, 0, 202); g.fill(); g.fillStyle = 'rgba(80,60,60,.55)'; g.beginPath(); g.ellipse(9, 150, 6, 4, 0, 0, 7); g.fill(); });
  g.fillStyle = '#ff5a20'; sym(() => { g.beginPath(); g.ellipse(52, 100, 8, 5, -.2, 0, 7); g.fill(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  const p = [], u = [], ix = [], m = 14; for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const x = i / m * 2 - 1, y = j / m * 2 - 1, k = y < 0 ? 1 - .42 * Math.pow(-y, 1.6) : 1 - .22 * y * y, X = x * Math.sqrt(Math.max(0, 1 - y * y * .55)) * k, nez = Math.exp(-(x * x * 60 + (y + .12) * (y + .12) * 14)); p.push(X * 2.1, y * 2.8, (1 - x * x) * 1.1 * (1 - y * y * .4) + nez * .55); u.push(i / m, j / m); } for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
  const go = new THREE.BufferGeometry; go.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); go.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); go.setIndex(ix); go.computeVertexNormals();
  const q = new THREE.InstancedMesh(go, matiere({ uniforms: { uT: { value: t } }, side: THREE.DoubleSide, vert: `varying vec3 vP,vN; varying vec2 vU; void main(){ vec4 p=instanceMatrix*vec4(position,1.); vP=p.xyz; vN=mat3(instanceMatrix)*normal; vU=uv; gl_Position=projectionMatrix*viewMatrix*p; }`, frag: `uniform sampler2D uT; varying vec3 vP,vN; varying vec2 vU; void main(){ vec3 t=texture(uT,vU).rgb; float o=step(.8,t.r)*step(t.b,.25)*step(.3,t.g); t*=t; vec3 n=normalize(vN); if(!gl_FrontFacing){ n=-n; t*=.05; o=0.; } vec3 c=t*(ambiance(n)*2.2+jourSoleil()*(max(dot(n,uSoleil),0.)+.12)+feu(vP,n))+vec3(6.,1.5,.3)*o; gl_FragColor=vec4(brume(c,vP),1.); }` }), n);
  q.frustumCulled = false; q.name = 'ombres'; scene.add(q); return q;
}
