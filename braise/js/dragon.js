// Le dragon : un long corps qui suit la trace de sa tête.
import * as THREE from '../lib/three.module.min.js';
import { matiere, graine, serre, lisse, mel, oct, texImage, ombreur, VUE, REFL, OMB_A } from './commun.js';
import M from './modeles.js';

export const LONG = 38, NV = 64;
const lire = m => ({ p: Float32Array.from(new Int16Array(oct(m.p)), v => v / 5000), n: Float32Array.from(new Int8Array(oct(m.n)), v => v / 127), u: Float32Array.from(new Uint16Array(oct(m.u)), v => v / 65535), i: new Uint16Array(oct(m.i)) });
const PEAU = { n: { value: null }, c: { value: null } };
export async function preparerDragon() { [PEAU.n.value, PEAU.c.value] = await Promise.all([texImage('img/dra-n.webp', 8), texImage('img/dra-c.webp', 8)]); }
// aU.z : 0 corps écaillé (aA.y = dos/ventre), 1 poil, 2 pièce cuite dans Blender, 3 lisse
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
    const c = [mel(.50, .90, ve), mel(.050, .58, ve), mel(.022, .25, ve)], ds = lisse(.55, 1, y); S.som([x * R * .94, y * R * 1.06, s], [x, y, dr * -1], [s, 1 - ve, 0, 0], [mel(c[0], .36, ds), mel(c[1], .05, ds), mel(c[2], .04, ds), .62 + .38 * lisse(-1, .4, y)], [i / na, s, 0]); }
  for (let j = 0; j < ns; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; S.i.push(a, a + 1, b, a + 1, b + 1, b); }
  // pattes : ancrées sur une vertèbre, rigides
  const P = lire(M.patte); let np = 0; for (const [s, e] of [[8.2, 1], [23.5, .94]]) for (const q of [-1, 1]) { const o = S.p.length / 3, ph = np++; for (let i = 0; i < P.p.length / 3; i++) S.som([(P.p[i * 3] * e + rayon(s) * .45) * q, P.p[i * 3 + 1] * e - .25, s - P.p[i * 3 + 2] * e], [P.n[i * 3] * q, P.n[i * 3 + 1], -P.n[i * 3 + 2]], [s, q, 0, ph], [1, 1, 1, 1], [P.u[i * 2], P.u[i * 2 + 1], 2]); for (let i = 0; i < P.i.length; i += 3) q > 0 ? S.i.push(o + P.i[i], o + P.i[i + 2], o + P.i[i + 1]) : S.i.push(o + P.i[i], o + P.i[i + 1], o + P.i[i + 2]);
    for (let k = 0; k < 9; k++) S.meche([(1.25 * e + rayon(s) * .45) * q, -1.1, s + .9 + r() * .4], [q * (.2 + r() * .4), (r() - .3) * .6, .75], [0, 1, 0].map((v, i) => i === 1 ? .8 : i ? .3 : .5 * q), 1.5 + r() * 1.1, .15, 4, s, TONS[r() * 4 | 0], .2); }
  // crinière, crête dorsale, panache
  for (let k = 0; k < 190; k++) { const s = r() * 5.4 - .6, a = Math.PI / 2 + (r() - .5) * 4.0 * (1 - s * .08), R = rayon(Math.max(s, 0)) * .86, x = Math.cos(a), y = Math.sin(a); S.meche([x * R, y * R, s], [x * .62, y * .62 + .1, .62], [-y, x, 0], 2.4 + r() * 3.0, .17 + r() * .13, 7, null, TONS[r() * 4 | 0], .42); }
  for (let s = 4; s < LONG - 2.2; s += .17) { const R = rayon(s) * 1.0, h = (1.55 + r() * .8) * (.35 + .65 * R / 1.42); S.meche([(r() - .5) * .22, R, s], [(r() - .5) * .30, .78, .45], [.35, 0, 1].map(v => v * .8), h * (.8 + r() * .4), .24 * (.4 + .6 * R / 1.42), 4, null, TONS[r() * 4 | 0], .45); }
  for (let k = 0; k < 90; k++) { const s = LONG - 3 + r() * 2.6, a = r() * 6.283, x = Math.cos(a), y = Math.sin(a); S.meche([x * .15, y * .15, s], [x * .34, y * .40, .86], [-y, x, 0], 2.8 + r() * 3.6, .20, 7, null, TONS[r() * 4 | 0], .1); }
  return S.geo();
}
function tetes() {
  const faire = (m, extra) => { const S = new Maille, P = lire(m); for (let i = 0; i < P.p.length / 3; i++) S.som([P.p[i * 3], P.p[i * 3 + 1], P.p[i * 3 + 2]], [P.n[i * 3], P.n[i * 3 + 1], P.n[i * 3 + 2]], [0, 1, 0, 0], [1, 1, 1, 1], [P.u[i * 2], P.u[i * 2 + 1], 2]); for (const v of P.i) S.i.push(v); extra?.(S); return S.geo(); };
  const r = graine(14);
  const g1 = faire(M.tete, S => {
    for (const q of [-1, 1]) { // yeux
      const o = S.p.length / 3; for (let j = 0; j <= 10; j++) for (let i = 0; i <= 14; i++) { const a = j / 10 * Math.PI, b = i / 14 * 6.283, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; const d = n[0] * q * .80 + n[1] * .12 + n[2] * .58; S.som([q * .80 + n[0] * .235, .82 + n[1] * .235, .70 + n[2] * .235], n, [0, n[2] * .80 - n[0] * q * .58, 0, 3], [1, .60, .14, 1], [n[1] - .12, d, 3]); }
      for (let j = 0; j < 10; j++) for (let i = 0; i < 14; i++) { const a = o + j * 15 + i; S.i.push(a, a + 1, a + 15, a + 1, a + 16, a + 15); }
      // moustaches : longs filins souples
      const w = S.p.length / 3, n = 26; for (let i = 0; i <= n; i++) { const t = i / n, c = [q * (.42 + 2.5 * Math.pow(t, .6) - .8 * t * t), .42 + Math.sin(t * 3.4) * 1.0 * (1 - t * .3), 2.95 - 9.0 * Math.pow(t, 1.4) + t * .8], R = .075 * (1 - t) + .014; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; S.som([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2]], [Math.cos(a), Math.sin(a), 0], [0, 0, t * .9, t * .3], [1, .62, .24, 1], [9, 0, 3]); } if (i) for (let k = 0; k < 5; k++) { const a = w + i * 5 + k, b = w + i * 5 + (k + 1) % 5; S.i.push(a - 5, a, b - 5, b - 5, a, b); } }
    }
    const av = (o, d, lat, l, la, se, cr) => { const n0 = S.p.length / 3; S.meche([o[0], o[1], -o[2]], [d[0], d[1], -d[2]], [lat[0], lat[1], -lat[2]], l, la, se, 0, TONS[r() * 4 | 0], cr); for (let i = n0; i < S.p.length / 3; i++) { S.p[i * 3 + 2] *= -1; S.n[i * 3 + 2] *= -1; } };
    for (let k = 0; k < 130; k++) { const a = Math.PI / 2 + (r() - .5) * 4.2, x = Math.cos(a), y = Math.sin(a); av([x * .85, .3 + y * .8, -.9 - r() * 1.3], [x * .66, y * .60 + .12, -.55], [-y, x, 0], 2.2 + r() * 2.6, .15, 7, .45); }
    for (const q of [-1, 1]) for (let k = 0; k < 6; k++) av([q * (.55 + k * .09), 1.28 + k * .05, .95 - k * .24], [q * .5, .55, -.6], [.3, .2, .9], .9 + r() * .5, .10, 4, .4);
  });
  const g2 = faire(M.machoire, S => { for (let k = 0; k < 52; k++) { const n0 = S.p.length / 3, z = 2.4 - r() * 2.4; S.meche([(r() - .5) * .7, -.72, -z], [(r() - .5) * .5, -.75, .45], [.8, 0, .5], 1.0 + r() * 1.1 * (z > 1.8 ? 1.5 : 1), .085, 6, 0, TONS[r() * 4 | 0], .35); for (let i = n0; i < S.p.length / 3; i++) { S.p[i * 3 + 2] *= -1; S.n[i * 3 + 2] *= -1; } } });
  return [g1, g2];
}

const nuancier = (tete, uD) => matiere({
  side: THREE.DoubleSide, alphaToCoverage: true, uniforms: uD, defines: tete ? { TETE: 1 } : {},
  ombre: `varying vec3 vU; void main(){ if(vU.z>.5&&vU.z<1.5&&abs(vU.x*2.-1.)>.75-vU.y*.4) discard; gl_FragColor=vec4(1.); }`,
  vert: /* glsl */`
    attribute vec4 aA,aC; attribute vec3 aU; uniform sampler2D uVert; uniform float uVit; uniform vec2 uTraine; varying vec3 vP,vN,vU,vX,vY; varying vec4 vA,vC; varying float vE;
    vec4 lire(float s,int r){ float t=clamp(s/${LONG.toFixed(1)},0.,1.)*${(NV - 1).toFixed(1)}; int i=int(t); return mix(texelFetch(uVert,ivec2(i,r),0),texelFetch(uVert,ivec2(min(i+1,${NV - 1}),r),0),fract(t)); }
    void main(){
      vec3 q=position, n=normal; float t=aA.z; float ph=uTemps*(5.+uVit*3.)-position.z*.8; vX=vec3(1.,0.,0.); vY=vec3(0.,1.,0.);
      #ifdef TETE
        ph=uTemps*(5.+uVit*3.)+position.z*.8;
      #endif
      vec3 sw=vec3(0.);
      if(t>0.){ float f=aC.g*23.+position.x*1.7+position.y*1.3; // onde qui descend la mèche, plus un frisson propre à chacune
        sw=vec3(sin(ph+f*.35)*.75+sin(ph*2.3+f)*.28,(cos(ph*.83+f*.4+1.)*.6+cos(ph*1.9+f)*.25),0.)*t*t*(.50+.30*uVit); sw.xy+=uTraine*t*t*vec2(1.7,1.4); }
      #ifdef TETE
        vec4 p=modelMatrix*vec4(q+sw,1.); vP=p.xyz; vN=mat3(modelMatrix)*n; vX=modelMatrix[0].xyz; vY=modelMatrix[1].xyz;
      #else
        float s=aA.x; vec3 P=lire(s,0).xyz, X=normalize(lire(s,1).xyz), Y=normalize(lire(s,2).xyz), F=cross(X,Y);
        float dep=q.z-s;
        if(aU.z>1.5&&aU.z<2.5){ // pattes : elles rament, et se plaquent dans l'élan
          float a=(sin(uTemps*2.5+aA.w*1.9+s*.2)*.24-.10)*(1.-uVit*.55)+uVit*.62, pli=smoothstep(.7,2.6,-q.y)*(sin(uTemps*2.5+aA.w*1.9-.9)*.22+uVit*.25); a+=pli; float c=cos(a), e=sin(a); vec2 k=vec2(q.y+.2,dep); k=mat2(c,e,-e,c)*k; q.y=k.x-.2; dep=k.y; n.yz=mat2(c,e,-e,c)*n.yz; vA=aA; }
        else if(aU.z<.5) q.xy*=1.+.022*sin(uTemps*1.7-s*.45)*smoothstep(1.,7.,s)*smoothstep(30.,18.,s); // respiration
        q+=sw; if(s>${LONG.toFixed(1)}) dep+=s-${LONG.toFixed(1)};
        vP=P+X*q.x+Y*q.y-F*dep; vN=X*n.x+Y*n.y-F*n.z; vX=X; vY=Y;
      #endif
      vA=aA; vC=aC; vU=aU; vE=eveil(vP.xz); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
    }`,
  frag: /* glsl */`
    uniform float uBraise,uCharge,uTouche,uPaup; uniform sampler2D uDraN,uDraC; varying vec3 vP,vN,vU,vX,vY; varying vec4 vA,vC; varying float vE;
    void main(){
      vec3 V=normalize(cameraPosition-vP), n=normalize(vN), g0=n; float genre=vU.z; bool poil=genre>.5&&genre<1.5;
      float a=1., ao=vC.a, gl=.5, dure=46.; vec3 col=vC.rgb, em=vec3(0.); float pouls=.55+.45*sin(uTemps*2.2-vA.x*.55);
      if(poil){ // poils : fibres fines, reflet étiré le long de la mèche
        float f=texture(uBruit,vec2(vU.x*.9+vC.g*3.,vU.y*.055+vC.g)).r, g=texture(uBruit,vec2(vU.x*2.6+vC.r*5.,vU.y*.03+vC.b)).r; float br=smoothstep(.30,.70,f*.55+g*.45);
        float bord=1.-abs(vU.x*2.-1.); a=smoothstep(.02,.30,bord+(g-.5)*1.1-vU.y*.42); if(a<.25) discard; if(dot(n,V)<0.) n=-n; n=normalize(n+vX*(vU.x-.5)*.9);
        col*=mix(.22,1.18,br)*mix(.42,1.2,vU.y); em=vec3(1.,.34,.06)*pow(vU.y,2.6)*uBraise*(.55+.6*br); gl=.20; dure=14.; }
      else if(genre>1.5&&genre<2.5){ // tête, mâchoire, pattes : détail cuit depuis la sculpture
        vec3 q=texture(uDraN,vU.xy).xyz*2.-1.; vec3 c=texture(uDraC,vU.xy).rgb; col=c*c*1.1; col*=vec3(1.05,.86,.80);
        #ifdef TETE
          n=normalize(vX*q.x+vY*q.y+cross(vX,vY)*q.z);
        #else
          vec3 F=cross(vX,vY); float r=(sin(uTemps*2.5+vA.w*1.9+vA.x*.2)*.24-.10); q.x*=vA.y; q.z=-q.z; n=normalize(vX*q.x+vY*q.y-F*q.z);
        #endif
        float rouge=smoothstep(.10,.35,c.r-c.g), creux=smoothstep(.34,.12,dot(c,vec3(.5,.4,.1))); em=vec3(1.,.28,.05)*rouge*creux*uBraise*(.10*pouls+uCharge*.35); gl=.85; ao=1.; }
      else if(genre<.5){ // corps : écailles en relief, plaques du ventre
        #ifndef TETE
          if(dot(n,V)<-.25) n=-n;
        #endif
        vec2 u=vec2(vU.x*3.,vU.y*.335); float ve=1.-vA.y; vec3 T,B; repere(vP,u,n,T,B); vec4 e=vec4(texture(uMatC,vec3(u,12.)).rgb,1.), q=vec4(texture(uMatN,vec3(u,12.)).xyz,1.);
        vec3 pl=texture(uMatN,vec3(u.x,vU.y*.24,14.)).xyz; T=normalize(T); B=normalize(B); vec3 r=mix(q.xyz,pl,ve); vec3 m=normalize(n+(T*(r.x*2.-1.)+B*(r.y*2.-1.))*1.15);
        float dos=smoothstep(.2,.9,1.-ve); col*=mix(1.,mix(.50,1.42,e.r)*mix(.35,1.,r.z),dos); col=mix(col,vec3(1.,.55,.18)*(.6+.5*e.r),e.g*(1.-e.b)*dos*.55+smoothstep(.35,.7,e.g)*dos*.42); col*=mix(1.,.45+.62*pl.z,ve);
        float creux=smoothstep(.62,.18,q.z); em=vec3(1.,.27,.045)*creux*dos*uBraise*(.42*pouls+uCharge*1.8)+vec3(1.,.34,.06)*ve*(1.-pl.z)*uBraise*(.5*pouls+uCharge*1.4); n=m; ao*=mix(.45,1.,r.z); gl=1.05; dure=mix(60.,26.,e.g); }
      else if(vA.w>2.){ // œil : iris de braise strié, pupille fendue, paupière
        float o=smoothstep(uPaup+.10,uPaup-.04,abs(vU.x)), r=length(vec2(vA.y,vU.x)), dv=step(0.,vU.y), st=texture(uBruit,vec2(atan(vA.y,vU.x)*.55,r*.12)).r, iris=smoothstep(.60,.52,r)*dv, pu=smoothstep(.085,.13,abs(vA.y)*(1.+1.4*vU.x*vU.x)+smoothstep(.36,.52,abs(vU.x))*.2);
        vec3 ir=mix(vec3(1.9,1.05,.20),vec3(1.0,.16,.02),smoothstep(.10,.52,r))*mix(.45,1.35,st); col=mix(vec3(.10,.045,.025),ir*.25,iris)*mix(.03,1.,pu); em=ir*iris*pu*(1.1+uBraise*.7)*o; col=mix(vec3(.20,.018,.012),col,o); gl=mix(.4,1.8,o); dure=260.; }
      float so=soleilVu(vP,g0*.6), nl=dot(n,uSoleil), dv=max(dot(-V,uSoleil),0.); vec3 H=normalize(V+uSoleil), R=reflect(-V,n); float nv=max(dot(n,V),0.), fr=pow(1.-nv,5.);
      vec3 c=col*(jourSoleil()*(max(nl,0.)*1.55*so+.06)+ambiance(n)*2.05*ao+lampes(vP,vE)*(.55+.45*max(-n.y,0.))*1.1+feu(vP,n)*.35);
      if(poil) c+=col*jourSoleil()*so*(pow(dv,3.)*1.7+.16);
      vec3 env=ciel(vec3(R.x,abs(R.y)*.9+.04,R.z)); env=mix(env,vec3(.012,.026,.036),smoothstep(.05,-.35,R.y)*.75);
      c+=(jourSoleil()*pow(max(dot(n,H),0.),dure)*2.1*so*step(0.,nl)+env*(.045+fr*.60)*ao+lampes(vP,vE)*(.05+fr*.5))*gl*mix(1.,1.35,uOrage)*mix(vec3(1.),col*1.6+.25,.45);
      c+=jourSoleil()*pow(1.-nv,3.)*pow(dv,1.5)*.55*ao*so+em+vec3(.5,.62,.9)*uTouche*(fr+.15);
      gl_FragColor=vec4(brume(c,vP),a);
    }` });

export class Dragon {
  constructor(scene) {
    this.tab = new Float32Array(NV * 3 * 4); this.tex = new THREE.DataTexture(this.tab, NV, 3, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    this.u = { uVert: { value: this.tex }, uBraise: { value: .6 }, uCharge: { value: 0 }, uVit: { value: 0 }, uTouche: { value: 0 }, uPaup: { value: 1 }, uTraine: { value: new THREE.Vector2 }, uDraN: PEAU.n, uDraC: PEAU.c };
    this.corps = new THREE.Mesh(corps(), nuancier(0, this.u)); const [g1, g2] = tetes(), mt = nuancier(1, this.u);
    this.tete = new THREE.Mesh(g1, mt); this.gueule = new THREE.Mesh(g2, mt); this.gueule.position.set(0, -.1, -.4); g2.translate(0, .1, .4); this.tete.add(this.gueule); this.tete.matrixAutoUpdate = true;
    for (const m of [this.corps, this.tete, this.gueule]) { m.frustumCulled = false; m.name = 'dragon'; ombreur(m, VUE | REFL | OMB_A); } scene.add(this.corps, this.tete);
    this.qt = new THREE.Quaternion(); this.qa = new THREE.Quaternion(); this.regard = new THREE.Vector2(); this.clin = 3; this.eu = new THREE.Euler(0, 0, 0, 'YXZ'); this.pos = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.trace = []; this.ouvert = 0; this.t = 0;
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
    this.F.set(0, 0, 1).applyQuaternion(this.q); this.tete.position.copy(p).addScaledVector(this.F, 1.5); // la tête devance le virage, le cou suit ; paupières et traîne de la crinière
    const lo = this.qa.invert().multiply(this.q), kr = 1 - Math.exp(-dt * 5), gx = serre(lo.y / Math.max(dt, .004), -1.4, 1.4), gy = serre(lo.x / Math.max(dt, .004), -1.2, 1.2); this.qa.copy(this.q); this.regard.x += (gx - this.regard.x) * kr; this.regard.y += (gy - this.regard.y) * kr; this.u.uTraine.value.set(-this.regard.x * .9, this.regard.y * .8 - boost * .12);
    this.tete.quaternion.copy(this.q).multiply(this.qt.setFromEuler(this.eu.set(this.regard.y * .30 + Math.sin(this.t * 1.55 + 1) * .035 - this.ouvert * .05, this.regard.x * .42 + Math.sin(this.t * .93) * .05, -this.regard.x * .16 + Math.sin(this.t * .71) * .04))); this.tete.position.y += Math.sin(this.t * 3.1 + .6) * .12;
    this.clin -= dt; if (this.clin < 0) this.clin = Math.random() < .2 ? .35 : 2.2 + Math.random() * 4; this.u.uPaup.value = mel(1.05 - this.ouvert * .35 - boost * .25, -.12, serre(1 - Math.abs(this.clin - .1) / .1, 0, 1));
    this.gueule.rotation.x = .10 + this.ouvert * .62 + Math.sin(this.t * 1.3) * .03;
  }
  bouche(v) { return v.set(0, -.15, 3.3).applyQuaternion(this.q).add(this.tete.position); }
}
