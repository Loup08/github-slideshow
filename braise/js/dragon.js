// Le dragon : un long corps qui suit la trace de sa tête.
import * as THREE from '../lib/three.module.min.js';
import { matiere, graine, serre, lisse, mel, U } from './commun.js';
import M from './modeles.js';

export const LONG = 38, NV = 64;
const oct = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const lire = m => ({ p: Float32Array.from(new Int16Array(oct(m.p)), v => v / 5000), n: Float32Array.from(new Int8Array(oct(m.n)), v => v / 127), c: Float32Array.from(new Uint8Array(oct(m.c)), v => v / 255), i: new Uint16Array(oct(m.i)) });
const rayon = s => { const t = s / LONG; return mel(1.02, 1.42, lisse(0, .22, t)) * Math.pow(Math.max(0, 1 - Math.pow(t, 2.1)), .62) + .06; };

class Maille { // attributs : position, normale, aA (ancre, écailles, souplesse, braise), aC (rgb, ao), aU
  constructor() { this.p = []; this.n = []; this.a = []; this.c = []; this.u = []; this.i = []; }
  som(p, n, a, c, u) { this.p.push(...p); this.n.push(...n); this.a.push(...a); this.c.push(...c); this.u.push(...u); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry; for (const [k, v, n] of [['position', this.p, 3], ['normal', this.n, 3], ['aA', this.a, 4], ['aC', this.c, 4], ['aU', this.u, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(this.i); return g; }
  // mèche : ruban effilé qui part de o selon d, recourbé vers l'arrière
  meche(o, d, lat, long, larg, seg, ancre, ton, creux = .5) {
    const b = this.p.length / 3; for (let i = 0; i <= seg; i++) { const t = i / seg, W = larg * Math.pow(1 - t, .55) * (.55 + .9 * Math.min(1, t * 3)), c = [o[0] + d[0] * long * t * (1 - creux * t), o[1] + d[1] * long * t * (1 - creux * t), o[2] + d[2] * long * t + creux * long * t * t * .8]; const nn = [d[1] * lat[2] - d[2] * lat[1], d[2] * lat[0] - d[0] * lat[2], d[0] * lat[1] - d[1] * lat[0]], s = nn[1] < 0 ? -1 : 1;
      for (const k of [-1, 1]) this.som(c.map((v, j) => v + lat[j] * k * W), nn.map(v => v * s), [ancre === null ? c[2] : ancre, 0, t, t], [...ton, .45 + .55 * t], [k * .5 + .5, t, 1]); if (i) { const q = b + i * 2; this.i.push(q - 2, q - 1, q, q - 1, q + 1, q); } } }
}
const TONS = [[1.0, .42, .09], [1.0, .55, .16], [.90, .25, .05], [1.0, .70, .32]];

function corps() {
  const S = new Maille, r = graine(6), ns = 150, na = 22;
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= na; i++) { const s = j / ns * LONG, a = i / na * 6.28318 - Math.PI / 2, R = rayon(s), x = Math.cos(a), y = Math.sin(a), ve = lisse(-.60, -.80, y), dr = (rayon(Math.min(s + .3, LONG)) - rayon(Math.max(s - .3, 0))) / .6;
    const c = [mel(.62, .90, ve), mel(.105, .60, ve), mel(.045, .27, ve)], ds = lisse(.55, 1, y); S.som([x * R * .94, y * R * 1.06, s], [x, y, dr * -1], [s, 1 - ve, 0, 0], [mel(c[0], .36, ds), mel(c[1], .05, ds), mel(c[2], .04, ds), .62 + .38 * lisse(-1, .4, y)], [i / na, s, ve * .9]); }
  for (let j = 0; j < ns; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; S.i.push(a, a + 1, b, a + 1, b + 1, b); }
  // pattes : ancrées sur une vertèbre, rigides
  const P = lire(M.patte); for (const [s, e] of [[8.2, 1], [23.5, .94]]) for (const q of [-1, 1]) { const o = S.p.length / 3; for (let i = 0; i < P.p.length / 3; i++) S.som([(P.p[i * 3] * e + rayon(s) * .45) * q, P.p[i * 3 + 1] * e - .25, s - P.p[i * 3 + 2] * e], [P.n[i * 4] * q, P.n[i * 4 + 1], -P.n[i * 4 + 2]], [s, P.n[i * 4 + 3], 0, 0], [P.c[i * 4] ** 2.2, P.c[i * 4 + 1] ** 2.2, P.c[i * 4 + 2] ** 2.2, P.c[i * 4 + 3]], [Math.atan2(P.p[i * 3 + 1], P.p[i * 3]) / 6.28, s + P.p[i * 3 + 2] * .8, 0]); for (let i = 0; i < P.i.length; i += 3) q > 0 ? S.i.push(o + P.i[i], o + P.i[i + 2], o + P.i[i + 1]) : S.i.push(o + P.i[i], o + P.i[i + 1], o + P.i[i + 2]);
    for (let k = 0; k < 9; k++) S.meche([(1.25 * e + rayon(s) * .45) * q, -1.1, s + .9 + r() * .4], [q * (.2 + r() * .4), (r() - .3) * .6, .75], [0, 1, 0].map((v, i) => i === 1 ? .8 : i ? .3 : .5 * q), 1.5 + r() * 1.1, .15, 4, s, TONS[r() * 4 | 0], .2); }
  // crinière, crête dorsale, panache
  for (let k = 0; k < 95; k++) { const s = r() * 4.6 - .6, a = Math.PI / 2 + (r() - .5) * 4.0 * (1 - s * .08), R = rayon(Math.max(s, 0)) * .86, x = Math.cos(a), y = Math.sin(a); S.meche([x * R, y * R, s], [x * .62, y * .62 + .1, .62], [-y, x, 0], 2.6 + r() * 2.6, .24 + r() * .14, 6, null, TONS[r() * 4 | 0], .42); }
  for (let s = 4; s < LONG - 2.2; s += .27) { const R = rayon(s) * 1.0, h = (1.55 + r() * .8) * (.35 + .65 * R / 1.42); S.meche([(r() - .5) * .22, R, s], [(r() - .5) * .30, .78, .45], [.35, 0, 1].map(v => v * .8), h, .30 * (.4 + .6 * R / 1.42), 4, null, TONS[r() * 4 | 0], .45); }
  for (let k = 0; k < 46; k++) { const s = LONG - 3 + r() * 2.6, a = r() * 6.283, x = Math.cos(a), y = Math.sin(a); S.meche([x * .15, y * .15, s], [x * .34, y * .40, .86], [-y, x, 0], 2.6 + r() * 3, .26, 6, null, TONS[r() * 4 | 0], .1); }
  return S.geo();
}
function tetes() {
  const faire = (m, extra) => { const S = new Maille, P = lire(m); for (let i = 0; i < P.p.length / 3; i++) S.som([P.p[i * 3], P.p[i * 3 + 1], P.p[i * 3 + 2]], [P.n[i * 4], P.n[i * 4 + 1], P.n[i * 4 + 2]], [0, P.n[i * 4 + 3], 0, 0], [P.c[i * 4] ** 2.2, P.c[i * 4 + 1] ** 2.2, P.c[i * 4 + 2] ** 2.2, P.c[i * 4 + 3]], [Math.atan2(P.p[i * 3 + 1] - .3, P.p[i * 3]) / 6.28, -P.p[i * 3 + 2], 0]); S.i.push(...P.i); extra?.(S); return S.geo(); };
  const r = graine(14);
  const g1 = faire(M.tete, S => {
    for (const q of [-1, 1]) { // yeux
      const o = S.p.length / 3; for (let j = 0; j <= 10; j++) for (let i = 0; i <= 14; i++) { const a = j / 10 * Math.PI, b = i / 14 * 6.283, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; const d = n[0] * q * .80 + n[1] * .12 + n[2] * .58, fente = Math.abs(n[2] * .80 - n[0] * q * .58) < .10; S.som([q * .80 + n[0] * .235, .82 + n[1] * .235, .70 + n[2] * .235], n, [0, 0, 0, d > .70 ? (fente ? 0 : 3) : .25], d > .70 && fente ? [.02, .005, 0, 1] : [1, .60, .14, 1], [0, 0, 0]); }
      for (let j = 0; j < 10; j++) for (let i = 0; i < 14; i++) { const a = o + j * 15 + i; S.i.push(a, a + 1, a + 15, a + 1, a + 16, a + 15); }
      // moustaches : longs filins souples
      const w = S.p.length / 3, n = 26; for (let i = 0; i <= n; i++) { const t = i / n, c = [q * (.42 + 2.5 * Math.pow(t, .6) - .8 * t * t), .42 + Math.sin(t * 3.4) * 1.0 * (1 - t * .3), 2.95 - 9.0 * Math.pow(t, 1.4) + t * .8], R = .075 * (1 - t) + .014; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; S.som([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2]], [Math.cos(a), Math.sin(a), 0], [0, 0, t * .9, t * .3], [1, .62, .24, 1], [0, 0, 0]); } if (i) for (let k = 0; k < 5; k++) { const a = w + i * 5 + k, b = w + i * 5 + (k + 1) % 5; S.i.push(a - 5, a, b - 5, b - 5, a, b); } }
    }
    const av = (o, d, lat, l, la, se, cr) => { const n0 = S.p.length / 3; S.meche([o[0], o[1], -o[2]], [d[0], d[1], -d[2]], [lat[0], lat[1], -lat[2]], l, la, se, 0, TONS[r() * 4 | 0], cr); for (let i = n0; i < S.p.length / 3; i++) { S.p[i * 3 + 2] *= -1; S.n[i * 3 + 2] *= -1; } };
    for (let k = 0; k < 60; k++) { const a = Math.PI / 2 + (r() - .5) * 4.2, x = Math.cos(a), y = Math.sin(a); av([x * .85, .3 + y * .8, -.9 - r() * 1.3], [x * .66, y * .60 + .12, -.55], [-y, x, 0], 2.2 + r() * 2.2, .22, 6, .45); }
    for (const q of [-1, 1]) for (let k = 0; k < 6; k++) av([q * (.55 + k * .09), 1.28 + k * .05, .95 - k * .24], [q * .5, .55, -.6], [.3, .2, .9], .9 + r() * .5, .10, 4, .4);
  });
  const g2 = faire(M.machoire, S => { for (let k = 0; k < 26; k++) { const n0 = S.p.length / 3, z = 2.4 - r() * 2.4; S.meche([(r() - .5) * .7, -.72, -z], [(r() - .5) * .5, -.75, .45], [.8, 0, .5], 1.0 + r() * 1.1 * (z > 1.8 ? 1.5 : 1), .13, 5, 0, TONS[r() * 4 | 0], .35); for (let i = n0; i < S.p.length / 3; i++) { S.p[i * 3 + 2] *= -1; S.n[i * 3 + 2] *= -1; } } });
  return [g1, g2];
}

const nuancier = (tete, uD) => matiere({
  side: THREE.DoubleSide, alphaToCoverage: true, uniforms: uD, defines: tete ? { TETE: 1 } : {},
  vert: /* glsl */`
    attribute vec4 aA,aC; attribute vec3 aU; uniform sampler2D uVert; uniform float uVit; varying vec3 vP,vN,vU; varying vec4 vA,vC; varying float vE;
    vec4 lire(float s,int r){ float t=clamp(s/${LONG.toFixed(1)},0.,1.)*${(NV - 1).toFixed(1)}; int i=int(t); return mix(texelFetch(uVert,ivec2(i,r),0),texelFetch(uVert,ivec2(min(i+1,${NV - 1}),r),0),fract(t)); }
    void main(){
      vec3 q=position; float t=aA.z; float ph=uTemps*(6.+uVit*3.)-position.z*.9;
      #ifdef TETE
        ph=uTemps*(5.+uVit*3.)+position.z*.8;
      #endif
      vec3 sw=vec3(sin(ph+position.x*2.),cos(ph*.83+position.y*2.+1.)*.8,0.)*t*t*.55;
      #ifdef TETE
        vec4 p=modelMatrix*vec4(q+sw,1.); vP=p.xyz; vN=mat3(modelMatrix)*normal;
      #else
        q+=sw; float s=aA.x; vec3 P=lire(s,0).xyz, X=normalize(lire(s,1).xyz), Y=normalize(lire(s,2).xyz), F=cross(X,Y);
        float dep=q.z-s; if(s>${LONG.toFixed(1)}) dep+=s-${LONG.toFixed(1)};
        vP=P+X*q.x+Y*q.y-F*dep; vN=X*normal.x+Y*normal.y-F*normal.z;
      #endif
      vA=aA; vC=aC; vU=aU; vE=eveil(vP.xz); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
    }`,
  frag: /* glsl */`
    uniform float uBraise,uCharge,uTouche; varying vec3 vP,vN,vU; varying vec4 vA,vC; varying float vE;
    vec3 ecaille(vec2 u){ // hauteur, liseré, creux
      float h=0.,b=0.; vec2 g=vec2(24.,2.7); vec2 p=u*g; float best=-1.;
      for(int j=0;j<2;j++){ float r=floor(p.y)-float(j); vec2 c=vec2(fract(p.x+mod(r,2.)*.5)-.5,p.y-r); 
        float d=length(vec2(c.x*1.06,max(c.y-.62,0.)*1.30)); if(d<.54&&best<0.){ best=1.; h=(1.-c.y*.42)*(1.-pow(abs(c.x)*1.75,3.)*.5); b=smoothstep(.40,.52,d); } }
      return vec3(h,b,best<0.?1.:0.); }
    void main(){
      vec3 V=normalize(cameraPosition-vP); vec3 n=normalize(vN); bool poil=vU.z>.99&&vA.y==0.;
      #ifdef TETE
        if(!gl_FrontFacing&&!poil) n=-n;
      #else
        if(gl_FrontFacing&&!poil) n=-n;
      #endif
      float a=1.; vec3 col=vC.rgb, em=vec3(0.); float gl=.35;
      float dist=distance(vP,cameraPosition);
      if(poil){ // poils
        float f=texture(uBruit,vec2(vU.x*.55+vC.g*3.,vU.y*.10+vC.g)).r; float g=texture(uBruit,vec2(vU.x*1.7+vC.r,vU.y*.05)).r;
        float bord=1.-abs(vU.x*2.-1.); a=smoothstep(.02,.35,bord+(f-.5)*.9-vU.y*.35); if(a<.25) discard;
        col*=mix(.28,1.1,f*.5+g*.6)*mix(.55,1.15,vU.y); em=vec3(1.,.36,.07)*pow(vU.y,2.5)*uBraise*.85; gl=.15;
      } else {
        vec2 u=vU.xy; float pr=1.-smoothstep(45.,120.,dist);
        if(vU.z>.5){ float k=fract(vU.y*1.9); col*=mix(1.,.45+.75*smoothstep(0.,.35,k),pr); float dh=(smoothstep(0.,.3,k)-smoothstep(.8,1.,k)); n=normalize(n+vec3(0.,dh*.12*pr,0.)); }
        else { vec3 e=ecaille(u); float m=vA.y*pr; 
          vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(e.x)*r1+dFdy(e.x)*r2)*.16; n=normalize(mix(n,normalize(abs(det)*n-clamp(g,-abs(det)*2.,abs(det)*2.)),m));
          col=mix(col,col*(.45+.75*e.x),m); col=mix(col,vec3(1.,.56,.20),e.y*m*.62); col=mix(col,vec3(.05,.008,.004),e.z*m);
          float pouls=.55+.45*sin(uTemps*2.2-vU.y*.55); em+=vec3(1.,.30,.05)*(e.z*.9+e.y*.25)*m*uBraise*(.7*pouls+uCharge*2.);
          gl=mix(.5,1.,m); }
        em+=vC.rgb*vC.rgb*vA.w*step(.3,vA.w)*.75;
      }
      float ao=vC.a; float nl=max(dot(n,uSoleil),0.); vec3 H=normalize(V+uSoleil); vec3 R=reflect(-V,n); float fr=pow(1.-max(dot(n,V),0.),4.);
      vec3 c=col*(jourSoleil()*(nl*1.35+.10)+ambiance(n)*2.1*ao+lampes(vP,vE)*(.55+.45*max(-n.y,0.))*1.1);
      c+=(jourSoleil()*(pow(max(dot(n,H),0.),42.)*1.6)+ciel(vec3(R.x,abs(R.y),R.z))*(.05+fr*.42)*ao+lampes(vP,vE)*fr*.4)*gl;
      c+=jourSoleil()*fr*pow(max(dot(-V,uSoleil),0.),1.5)*.45*ao+em+vec3(.5,.62,.9)*uTouche*(fr+.15);
      gl_FragColor=vec4(brume(c,vP),a);
    }` });

export class Dragon {
  constructor(scene) {
    this.tab = new Float32Array(NV * 3 * 4); this.tex = new THREE.DataTexture(this.tab, NV, 3, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    this.u = { uVert: { value: this.tex }, uBraise: { value: .6 }, uCharge: { value: 0 }, uVit: { value: 0 }, uTouche: { value: 0 } };
    this.corps = new THREE.Mesh(corps(), nuancier(0, this.u)); const [g1, g2] = tetes(), mt = nuancier(1, this.u);
    this.tete = new THREE.Mesh(g1, mt); this.gueule = new THREE.Mesh(g2, mt); this.gueule.position.set(0, -.1, -.4); g2.translate(0, .1, .4); this.tete.add(this.gueule); this.tete.matrixAutoUpdate = true;
    for (const m of [this.corps, this.tete, this.gueule]) { m.frustumCulled = false; m.name = 'dragon'; } scene.add(this.corps, this.tete);
    this.pos = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.trace = []; this.ouvert = 0; this.t = 0;
    this.X = new THREE.Vector3(); this.Y = new THREE.Vector3(); this.F = new THREE.Vector3(); this.pts = [...Array(NV)].map(() => new THREE.Vector3());
  }
  placer(p, q) { // pose initiale : trace droite derrière la tête
    this.pos.copy(p); this.q.copy(q); this.trace.length = 0; const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q), y = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    for (let i = 0; i < 90; i++) this.trace.push({ x: p.x - f.x * i * .6, y: p.y - f.y * i * .6, z: p.z - f.z * i * .6, a: y.x, b: y.y, c: y.z });
  }
  maj(dt, vitesse, boost) {
    this.t += dt * (1 + boost * .8); const T = this.trace, p = this.pos, y = this.Y.set(0, 1, 0).applyQuaternion(this.q);
    const d = T[1], e = Math.hypot(p.x - d.x, p.y - d.y, p.z - d.z), tete = { x: p.x, y: p.y, z: p.z, a: y.x, b: y.y, c: y.z };
    T[0] = tete; if (e > .6) { T.unshift({ ...tete }); if (T.length > 110) T.pop(); }
    // vertèbres à distance constante le long de la trace, plus une ondulation qui grandit vers la queue
    const pas = LONG / (NV - 1); let k = 0, reste = 0, a = T[0], b = T[1], L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1e-4; const U2 = this.haut ||= [...Array(NV)].map(() => new THREE.Vector3());
    for (let i = 0; i < NV; i++) {
      let s = i * pas; while (reste + L < s && k < T.length - 2) { reste += L; k++; a = T[k]; b = T[k + 1]; L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1e-4; }
      const u = serre((s - reste) / L, 0, 1.5); this.pts[i].set(mel(a.x, b.x, u), mel(a.y, b.y, u), mel(a.z, b.z, u)); U2[i].set(mel(a.a, b.a, u), mel(a.b, b.b, u), mel(a.c, b.c, u)).normalize();
    }
    const F = this.F, X = this.X, brut = this.brut ||= this.pts.map(() => new THREE.Vector3()); this.pts.forEach((v, i) => brut[i].copy(v));
    for (let i = 0; i < NV; i++) {
      const s = i * pas, am = lisse(1.5, 22, s) * mel(1.35, .95, boost), ph = this.t * 3.1 - s * .30; F.copy(brut[Math.max(i - 1, 0)]).sub(brut[Math.min(i + 1, NV - 1)]).normalize(); X.crossVectors(U2[i], F).normalize(); y.crossVectors(F, X);
      this.pts[i].addScaledVector(y, Math.sin(ph) * am * 1.05).addScaledVector(X, Math.sin(ph * .62 + .8) * am * 1.25);
      if (this.pts[i].y < .9) this.pts[i].y = mel(this.pts[i].y, .9, .8);
    }
    const t = this.tab; for (let i = 0; i < NV; i++) {
      F.copy(this.pts[Math.max(i - 1, 0)]).sub(this.pts[Math.min(i + 1, NV - 1)]).normalize(); X.crossVectors(U2[i], F).normalize(); y.crossVectors(F, X); const v = this.pts[i];
      t.set([v.x, v.y, v.z, 0], i * 4); t.set([X.x, X.y, X.z, 0], (NV + i) * 4); t.set([y.x, y.y, y.z, 0], (NV * 2 + i) * 4);
    }
    this.tex.needsUpdate = true; this.u.uVit.value = boost;
    this.F.set(0, 0, 1).applyQuaternion(this.q); this.tete.position.copy(p).addScaledVector(this.F, 1.5); this.tete.quaternion.copy(this.q); this.tete.position.y += Math.sin(this.t * 3.1 + .6) * .12;
    this.gueule.rotation.x = .10 + this.ouvert * .62 + Math.sin(this.t * 1.3) * .03;
  }
  bouche(v) { return v.set(0, -.15, 3.3).applyQuaternion(this.q).add(this.tete.position); }
}
