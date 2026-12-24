// Eau, ciel, pluie, et la chaîne d'image : reflet plan, lueur, étalonnage.
import { T, U, COMMUN } from './moteur.js';
const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const VS = 'out vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }', camP = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const passe = (u, f, o = {}) => { const m = new T.Mesh(tri, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, vertexShader: VS, fragmentShader: 'precision highp float; in vec2 v; out vec4 o;\n' + f, depthTest: false, depthWrite: false, ...o })); m.frustumCulled = false; return m; };
const V = (v) => ({ value: v });
// ------------------------------------------------ houle, même formule côté processeur et côté carte graphique
const HOULE = [[.11, .07, .9, .055], [-.06, .16, 1.25, .045], [.31, -.12, 1.9, .028], [-.22, -.35, 2.5, .017]];
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const large = (x, z) => 1 + 2.6 * Math.max(ss(56, 72, z) * (1 - ss(118, 134, z)), ss(112, 84, Math.abs(x)) * ss(-118, -140, z) * 1.0);
export function houle(x, z, t) { let h = 0; for (const [a, b, w, k] of HOULE) h += k * Math.sin(a * x + b * z + w * t); return h * large(x, z) * (1 + U.uPluie.value * .8); }
const HG = `float large(vec2 p){ return 1.+2.6*max(smoothstep(56.,72.,p.y)*(1.-smoothstep(118.,134.,p.y)), (1.-smoothstep(84.,112.,abs(p.x)))*(1.-smoothstep(-140.,-118.,p.y))); }
vec3 houle(vec2 p){ vec3 r = vec3(0); float a; ${HOULE.map(([a, b, w, k]) => `a = ${a}*p.x+${b}*p.y+${w}*uT; r += ${k}*vec3(sin(a), cos(a)*${a}, cos(a)*${b});`).join(' ')} return r*large(p)*(1.+uPluie*.8); }`;
/** sillages : équation d'onde sur une dalle de 56 m qui suit le joueur ; b garde l'écume */
export class Sillage {
  constructor(rd, n) { const f = () => new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.a = f(); this.b = f(); this.n = n; this.t = 56; this.c = new T.Vector2(); this.o = new T.Vector2(); this.src = Array.from({ length: 10 }, () => new T.Vector4()); this.rd = rd; this.acc = 0;
    this.u = { uA: V(null), uDec: V(new T.Vector2()), uPx: V(1 / n), uS: V(this.src), uP: V(0), uR: V(0) };
    this.m = passe(this.u, `uniform sampler2D uA; uniform vec2 uDec; uniform float uPx, uP, uR; uniform vec4 uS[10];
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))+uR)*43758.5453); }
      void main(){ vec2 q = v+uDec; vec4 c = texture(uA, q); float l = texture(uA, q+vec2(uPx,0)).r, r = texture(uA, q-vec2(uPx,0)).r, t = texture(uA, q+vec2(0,uPx)).r, b = texture(uA, q-vec2(0,uPx)).r;
        float fo = (texture(uA, q+vec2(uPx,uPx)*1.2).b+texture(uA, q+vec2(-uPx,uPx)*1.2).b+texture(uA, q+vec2(uPx,-uPx)*1.2).b+texture(uA, q-vec2(uPx,uPx)*1.2).b)*.25;
        float vi = c.g+((l+r+t+b)*.25-c.r)*.62; vi *= .982; float hh = (c.r+vi)*.994; float e = mix(c.b, fo, .16)*.9855;
        for(int i=0;i<10;i++){ vec4 s = uS[i]; if(s.z != 0.){ float d = length((v-s.xy)*56.); float k = exp(-d*d/1.1); hh -= s.z*k*.09; e = min(1.6, e+s.w*exp(-d*d/.55)*.5); } }
        if(h(floor(v/uPx)) > 1.-uP*.0006) hh -= .035;
        vec2 bd = min(v, 1.-v); float m = smoothstep(0., .06, min(bd.x, bd.y)); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) m = 0.; o = vec4(hh*m, vi*m, e*m, 1.); }`); this.sc = new T.Scene().add(this.m); this.k = 0; }
  /** sources : [x, z, force, écume] */
  pas(dt, x, z, S) { const px = this.t / this.n; this.acc = Math.min(this.acc + dt, .05); while (this.acc > 1 / 60) { this.acc -= 1 / 60; const nx = Math.round(x / px) * px, nz = Math.round(z / px) * px; this.u.uDec.value.set((nx - this.c.x) / this.t, (nz - this.c.y) / this.t); this.c.set(nx, nz);
    for (let i = 0; i < 10; i++) { const s = S[i]; s && Math.abs(s[0] - nx) < 27 && Math.abs(s[1] - nz) < 27 ? this.src[i].set((s[0] - nx) / this.t + .5, (s[1] - nz) / this.t + .5, s[2], s[3]) : this.src[i].set(0, 0, 0, 0); }
    this.u.uA.value = this.a.texture; this.u.uP.value = U.uPluie.value; this.u.uR.value = (this.k += 1.37) % 97; this.rd.setRenderTarget(this.b); this.rd.render(this.sc, camP); [this.a, this.b] = [this.b, this.a]; } this.rd.setRenderTarget(null); }
}
export function eau(vaguelettes) {
  const n = 150, pos = [], id = [], f = (i) => { const t = i / n * 2 - 1; return Math.sign(t) * (Math.abs(t) * 26 + Math.abs(t) ** 5 * 480); }; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(f(i), 0, f(j)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; id.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(id);
  const u = { ...U, uRef: V(null), uMat: V(new T.Matrix4()), uVag: V(vaguelettes), uSil: V(null), uSilC: V(new T.Vector2()), uC: V(new T.Vector2()), uPhare: V(new T.Vector4()), uPhareD: V(new T.Vector4(0, 0, -1, 1)) };
  const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, vertexShader: `precision highp float; uniform float uT, uPluie; uniform vec2 uC, uSilC; uniform sampler2D uSil; uniform mat4 uMat; out vec3 vP; out vec4 vR; ${HG}
    void main(){ vec2 p = position.xz+uC; float h = houle(p).x; vec2 s = (p-uSilC)/56.+.5; if(all(greaterThan(s, vec2(0)))&&all(lessThan(s, vec2(1)))) h += textureLod(uSil, s, 0.).r*.9; vP = vec3(p.x, h, p.y); vR = uMat*vec4(p.x, h*.3, p.y, 1.); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`,
  fragmentShader: COMMUN + HG + `uniform sampler2D uRef, uVag, uSil; uniform vec2 uSilC; uniform vec4 uPhare, uPhareD; in vec3 vP; in vec4 vR; out vec4 sortie;
    vec2 goutte(vec2 p, float k){ vec2 c = floor(p), f = fract(p); vec2 r = vec2(0); float h = h2(c+k); float t = fract(uT*(.75+h*.6)+h*9.); vec2 o = .25+.5*vec2(h2(c+k+3.1), h2(c+k+7.7)); vec2 d = f-o; float l = length(d); if(h > uPluie*.95+.03) return r; float w = l-t*.42; return d/(l+1e-3)*sin(w*60.)*exp(-w*w*900.)*(1.-t)*(1.-t); }
    void main(){ vec3 V = uCam-vP; float D = length(V); V /= D; vec2 p = vP.xz; vec3 ho = houle(p); vec2 n = -ho.yz; float pr = smoothstep(150., 12., D);
      vec4 a = texture(uVag, p*.052+uT*vec2(.011,.017)), b = texture(uVag, p*.137-uT*vec2(.019,.008)), c = texture(uVag, p*.021+uT*vec2(-.004,.006)); float lg = large(p);
      vec2 w = ((a.xy-.5)*.55+(b.zw-.5)*.42*pr+(c.xy-.5)*.6)*(.5+.32*uPluie)*(.75+.2*lg); n += w*.62;
      vec2 s = (p-uSilC)/56.+.5; float ec = 0.; if(all(greaterThan(s, vec2(.01)))&&all(lessThan(s, vec2(.99)))){ vec2 e = vec2(1./256.,0); vec4 q = texture(uSil, s); vec2 g = vec2(texture(uSil, s+e.xy).r-texture(uSil, s-e.xy).r, texture(uSil, s+e.yx).r-texture(uSil, s-e.yx).r); n -= g*1.5; ec = q.b; }
      if(D < 34. && uPluie > .02){ float k = 1.-smoothstep(14., 34., D); n += (goutte(p*1.6, 0.)+goutte(p*2.3+4.3, 11.)+goutte(p*1.1+1.7, 23.))*.5*k; }
      vec3 N = normalize(vec3(n.x, 1., n.y)); float nv = max(dot(N, V), .02); vec4 L = vol(vP+vec3(0,1.5,0));
      vec2 uv = vR.xy/vR.w; vec2 dep = vec2(n.x, n.y); vec3 fw = normalize(vec3(-V.x,0,-V.z)); vec2 e = vec2(dot(dep, vec2(-fw.z, fw.x)), dot(dep, fw.xz)); uv += e*vec2(.09,.17)*(.25+.75*pr)/(1.+D*.012);
      float lod = clamp(1.1+D*.012+uPluie*.8, 0., 4.5); vec3 rf = (textureLod(uRef, uv, lod).rgb*.5+textureLod(uRef, uv+vec2(0., .012+.02*pr), lod+.8).rgb*.27+textureLod(uRef, uv-vec2(0., .016+.03*pr), lod+1.2).rgb*.23);
      float F = .14+.86*pow(1.-nv, 3.6); vec3 fond = vec3(.012,.05,.062)*(uAmb*5.*(.3+.7*L.a)) + vec3(.05,.13,.14)*L.rgb*.55 + uFlash*vec3(.02,.05,.08); fond += vec3(.02,.08,.08)*max(ho.x*2.+.1, 0.)*uAmb*3.;
      vec3 col = mix(fond, rf*.96, F); vec3 dl = normalize(texture(uDir, (vP+vec3(0,1.5,0)-VMIN)/VTAI).xyz*2.-1.+1e-4); vec3 R = reflect(-V, N); col += L.rgb*pow(max(dot(R, dl),0.), 60.)*.9*pr;
      if(uPhare.w > 0.){ vec3 d = vP-uPhare.xyz; float l = length(d); float k = pow(max(dot(d/l, uPhareD.xyz),0.), 18.)*uPhare.w; col += k*vec3(.75,.9,1.)*(.10+.5*ec+1.6*pow(max(dot(R, normalize(uPhare.xyz-vP)),0.), 12.)+max(-N.z*uPhareD.z-N.x*uPhareD.x,0.)*1.6)*14./(4.+l*l*.12); }
      if(ec > .01){ vec2 q = p+n*.25; float g1 = texture(uBruit, q*.42).g, g2 = texture(uBruit, q*1.15+.37).g, g3 = texture(uBruit, q*2.9).a; float den = 1.-abs(g1*2.-1.)*.75; den = den*.5+(1.-abs(g2*2.-1.))*.34+g3*.26; float e2 = clamp(ec*.8, 0., 1.); float m = smoothstep(1.02-e2*.82, 1.22-e2*.72, den+.12)*smoothstep(.0, .16, ec);
        vec3 bl = (uAmb*1.35*(.3+.7*L.a)+L.rgb*.6+uFlash*.4)*vec3(.8,.93,.97); col = mix(col, bl*vec3(.35,.75,.78)*.55, min(1., ec*.55)*.6); col = mix(col, bl*(.42+.42*g3+.5*g1*g1), m*.9); }
      sortie = vec4(brume(col, vP, 0.), 1.); }` })); m.frustumCulled = false; m.u = u; return m;
}
export function ciel() {
  const g = new T.SphereGeometry(1, 40, 20), m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, side: T.DoubleSide, depthWrite: false, vertexShader: 'out vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: COMMUN + `in vec3 d; out vec4 sortie;
    float nu(vec2 p){ return texture(uBruit, p).r*.55+texture(uBruit, p*2.3+.3).b*.3+texture(uBruit, p*5.1).g*.15; }
    void main(){ vec3 r = normalize(d); vec3 c = cielB(r); float y = max(r.y, .0);
      float cl = dot(r, uLune); vec3 l = uLuneC*(smoothstep(.99795,.9983, cl)*1.5*(.75+.5*texture(uBruit, r.xy*4.).r) + pow(max(cl,0.), 260.)*.55 + pow(max(cl,0.), 24.)*.16);
      vec2 p = r.xz/(y+.13)*.055; float a = nu(p+uT*vec2(.0011,.0006)), b = nu(p*1.35+uT*vec2(-.0006,.0014)+a*.09+.4); float n = smoothstep(.40, .80, a*.62+b*.5+uPluie*.05);
      float rel = clamp((nu(p+uT*vec2(.0011,.0006)+vec2(.012,-.02))-a)*3.2+.5, 0., 1.); vec3 ns = mix(uHor*.62, uHor*1.25+uLueur*.75, rel)*(.75+.4*(1.-y)); ns += uFlash*vec3(.7,.75,1.)*(.3+2.*pow(max(dot(r,uFlashD),0.),10.)*b); ns += uLuneC*pow(max(cl,0.), 16.)*.35*rel;
      c = mix(c+l, ns, n*smoothstep(.0,.16,y)*.88); 
      float az = atan(r.x, -r.z); // lignes de toits perdues dans la brume
      for(int i=0;i<3;i++){ float f = float(i), k = 34.+f*21., q = az*k/6.2832*2.+f*7.3, id = floor(q), fr = fract(q); float h = h1(id+f*31.); float H = (.035+.06*h*h+.05*step(.86, h))*(1.-f*.22)+.012*f; H += .02*step(abs(fr-.5), .05)*step(.7, h1(id*3.+f)); float s = smoothstep(H+.0012, H-.0012, r.y);
        vec3 b2 = mix(uBrC+uLueur*.35, uBrC*.45, .20+.24*f); vec2 w = vec2(fr*7., r.y*(330.-f*30.)); float lu = step(.80, h2(floor(w)+id*7.+f))*step(.25, fract(w.x))*step(.35, fract(w.y))*step(r.y, H-.006); b2 += lu*mix(vec3(1.,.6,.28), vec3(.35,.8,1.), step(.72, h1(id*7.)))*(.12+.10*f)*uNeon; c = mix(c, b2, s*(1.-smoothstep(.0,-.02,r.y)*0.)); }
      sortie = vec4(c, 1.); }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
export function pluie(n) {
  const b = new T.InstancedBufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); b.setIndex([0, 1, 2, 0, 2, 3]); const r = new Float32Array(n * 4).map(Math.random); b.setAttribute('aR', new T.InstancedBufferAttribute(r, 4)); b.instanceCount = n;
  const u = { ...U, uVit: V(new T.Vector3()), uLong: V(1) }; const m = new T.Mesh(b, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: COMMUN + `in vec4 aR; uniform vec3 uVit; uniform float uLong; out vec2 q; out vec3 c; void main(){ vec3 B = vec3(34., 20., 34.); vec3 ch = vec3(1.6, -17.-aR.w*7., .8); vec3 p = aR.xyz*B+ch*uT; p = mod(p-uCam, B)-B*.5+uCam; vec3 dv = ch-uVit; vec3 ax = dv*.022*uLong; vec3 V = normalize(uCam-p); vec3 si = normalize(cross(ax, V)); float D = length(p-uCam); float ep = .0035+D*.00075;
      vec3 w = p+ax*(position.y-.5)+si*position.x*ep; q = vec2(position.x, position.y); vec4 L = vol(p); c = (uAmb*1.2*L.a+L.rgb*.55+uFlash*.6)*(aR.w < uPluie ? 1. : 0.)*smoothstep(1.2, 3.5, D)*smoothstep(17., 11., D)*step(0., w.y); gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); if(aR.w > uPluie || L.a < .1) gl_Position = vec4(2,2,2,1); }`,
    fragmentShader: 'precision highp float; in vec2 q; in vec3 c; out vec4 o; void main(){ float a = (1.-q.x*q.x)*smoothstep(0.,.3,q.y)*smoothstep(1.,.6,q.y); o = vec4(c*a*.42, 1.); }' })); m.frustumCulled = false; m.u = u; m.renderOrder = 5; return m;
}
/** gerbes, embruns, étincelles : billes étirées, simulées par le processeur, éclairées par la grille */
export class Gerbe {
  constructor(n) { this.n = n; this.k = 0; this.P = new Float32Array(n * 8); this.V = new Float32Array(n * 4); const b = new T.InstancedBufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); b.setIndex([0, 1, 2, 0, 2, 3]); this.ib = new T.InstancedInterleavedBuffer(this.P, 8); this.ib.setUsage(T.DynamicDrawUsage); b.setAttribute('aP', new T.InterleavedBufferAttribute(this.ib, 4, 0)); b.setAttribute('aW', new T.InterleavedBufferAttribute(this.ib, 4, 4)); b.instanceCount = n;
    this.m = new T.Mesh(b, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: COMMUN + `in vec4 aP, aW; out vec2 q; out vec4 c; void main(){ float l = aW.w; q = position.xy; vec3 v = (viewMatrix*vec4(aW.xyz, 0.)).xyz; vec4 p = viewMatrix*vec4(aP.xyz, 1.); float s = length(v.xy); vec2 d = s > .1 ? v.xy/s : vec2(0,1); vec2 e = vec2(-d.y, d.x); float al = 1.+min(s*.09, 2.2)*step(aP.w, .3); p.xy += (d*position.y*al+e*position.x)*aP.w; vec4 L = vol(aP.xyz+vec3(0,.5,0)); c = vec4((uAmb*1.9*(.35+.65*L.a)+L.rgb*.8+uFlash*.5)*vec3(.86,.95,1.), clamp(l, 0., 1.)); if(l <= 0.) p = vec4(0,0,9,1); gl_Position = projectionMatrix*p; }`,
      fragmentShader: 'precision highp float; uniform sampler2D uBruit; in vec2 q; in vec4 c; out vec4 o; void main(){ float r = dot(q,q); if(r > 1.) discard; float a = smoothstep(1., .25, r+.9*(texture(uBruit, q*.16+c.a*.37+c.rg).g-.45)); o = vec4(c.rgb, a*min(1., c.a*1.6)*.72); }' })); this.m.frustumCulled = false; this.m.renderOrder = 4; }
  jet(x, y, z, vx, vy, vz, taille, vie) { const i = this.k = (this.k + 1) % this.n, p = i * 8; this.P[p] = x; this.P[p + 1] = y; this.P[p + 2] = z; this.P[p + 3] = taille; this.P[p + 4] = vx; this.P[p + 5] = vy; this.P[p + 6] = vz; this.P[p + 7] = 1; this.V[i] = 1 / vie; }
  pas(dt) { const P = this.P; for (let i = 0, p = 0; i < this.n; i++, p += 8) { if (P[p + 7] <= 0) continue; P[p + 7] -= dt * this.V[i]; P[p + 5] -= 9 * dt; const f = 1 - .9 * dt; P[p + 4] *= f; P[p + 6] *= f; P[p] += P[p + 4] * dt; P[p + 1] += P[p + 5] * dt; P[p + 2] += P[p + 6] * dt; P[p + 3] *= 1 + dt * .4; if (P[p + 1] < 0) P[p + 7] = 0; } this.ib.needsUpdate = true; }
}
export class Image_ {
  constructor(rd) { this.rd = rd; this.n = 6; const G = 'uniform sampler2D uA; uniform vec2 uPx;';
    this.bas = passe({ uA: V(null), uPx: V(new T.Vector2()), uPr: V(0) }, G + 'uniform float uPr; void main(){ vec3 c = vec3(0); float w = 0.; for(int i=0;i<4;i++){ vec2 d = vec2(i<2?-1.:1., i%2==0?-1.:1.); vec3 s = min(texture(uA, v+d*uPx).rgb, vec3(24.)); float k = uPr > .5 ? 1./(1.+max(s.r,max(s.g,s.b))) : 1.; c += s*k; w += k; } c /= w; if(uPr > .5){ float l = max(c.r,max(c.g,c.b)); c *= smoothstep(.45, 1.5, l); } o = vec4(c, 1.); }');
    this.haut = passe({ uA: V(null), uPx: V(new T.Vector2()), uK: V(1) }, G + 'uniform float uK; void main(){ vec3 c = texture(uA, v).rgb*4.; c += (texture(uA, v+vec2(uPx.x,0)).rgb+texture(uA, v-vec2(uPx.x,0)).rgb+texture(uA, v+vec2(0,uPx.y)).rgb+texture(uA, v-vec2(0,uPx.y)).rgb)*2.; c += texture(uA, v+uPx).rgb+texture(uA, v-uPx).rgb+texture(uA, v+uPx*vec2(1,-1)).rgb+texture(uA, v+uPx*vec2(-1,1)).rgb; o = vec4(c/16.*uK, 1.); }', { blending: T.AdditiveBlending, transparent: true });
    this.fin = passe({ uA: V(null), uB: V(null), uT: U.uT, uBruit: U.uBruit, uVit: V(0), uRat: V(1), uLB: V(0), uExp: V(1.25), uFx: V(1), uFond: V(0) }, `uniform sampler2D uA, uB, uBruit; uniform float uT, uVit, uRat, uLB, uExp, uFx, uFond;
      vec3 aces(vec3 c){ c = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c = (c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c, 0., 1.); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 u = v, c = v-.5;
        vec3 s; float r2 = dot(c,c); if(uVit > .01){ s = vec3(0); float j = h(gl_FragCoord.xy+fract(uT))*.083; for(int i=0;i<12;i++){ float k = (float(i)/12.+j)*uVit*r2*.24; s += texture(uA, u-c*k).rgb; } s /= 12.; } else s = texture(uA, u).rgb;
        if(uFx > .5){ float ca = r2*.006*(1.+uVit*2.); s.r = mix(s.r, texture(uA, u-c*ca).r, .7*(1.-min(uVit,1.))); s.b = mix(s.b, texture(uA, u+c*ca).b, .7*(1.-min(uVit,1.))); }
        vec3 b = texture(uB, u).rgb; s = s+b*.115; s *= uExp; s *= 1.-smoothstep(.12, .75, r2)*.62; s = aces(s);
        s = pow(s, vec3(1./2.2)); float l = dot(s, vec3(.3,.59,.11)); s = mix(vec3(l), s, 1.16); s = mix(s, s*s*(3.-2.*s), .22); s += vec3(-.004,.0,.016)*(1.-l)*(1.-l); s += (h(gl_FragCoord.xy+fract(uT*7.))-.5)*.022;
        if(uLB > 0.) s *= step(uLB, v.y)*step(v.y, 1.-uLB); s = mix(s, vec3(.01,.015,.03), uFond); o = vec4(s, 1.); }`);
    this.sc = new T.Scene(); this.cam = camP; }
  taille(w, h, ech, msaa) { const W = Math.max(2, Math.round(w * ech)), H = Math.max(2, Math.round(h * ech)); if (this.main && this.W === W && this.H === H && this.ms === msaa) return; this.main?.dispose(); this.b?.forEach((x) => x.dispose()); this.W = W; this.H = H; this.ms = msaa; this.main = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: msaa, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.b = []; let a = W, b = H; for (let i = 0; i < this.n; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.b.push(new T.WebGLRenderTarget(a, b, { type: T.HalfFloatType, depthBuffer: false })); } }
  dessine(m, cible) { this.sc.children.length = 0; this.sc.children.push(m); this.rd.setRenderTarget(cible); this.rd.render(this.sc, camP); }
  finir() { const { rd } = this; rd.autoClear = false; let s = this.main, u = this.bas.material.uniforms; for (let i = 0; i < this.n; i++) { u.uA.value = s.texture; u.uPx.value.set(.5 / s.width * (i ? 1 : 1), .5 / s.height); u.uPr.value = i ? 0 : 1; this.dessine(this.bas, this.b[i]); s = this.b[i]; }
    u = this.haut.material.uniforms; for (let i = this.n - 1; i > 0; i--) { u.uA.value = this.b[i].texture; u.uPx.value.set(1 / this.b[i].width, 1 / this.b[i].height); u.uK.value = 1; this.dessine(this.haut, this.b[i - 1]); }
    u = this.fin.material.uniforms; u.uA.value = this.main.texture; u.uB.value = this.b[0].texture; u.uRat.value = this.W / this.H; this.dessine(this.fin, null); rd.autoClear = true; }
}
/** caméra miroir sous la surface */
export class Miroir {
  constructor(w, h) { this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.cam = new T.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.mat = new T.Matrix4(); }
  taille(w, h) { this.rt.setSize(Math.max(8, w | 0), Math.max(8, h | 0)); }
  rendre(rd, scene, cam, caches, foule) {
    const c = this.cam; c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); const S = new T.Matrix4().makeScale(1, -1, 1); c.matrixWorld.multiplyMatrices(S, cam.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.matrixWorldAutoUpdate = false;
    this.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const vis = caches.map((o) => o.visible); caches.forEach((o) => { o.visible = false; }); const chg = []; scene.traverseVisible((o) => { if (o.mR) { chg.push(o); o.material = o.mR; } }); const y = U.uCam.value.y; U.uCam.value.y = -y;
    rd.setRenderTarget(this.rt); rd.clear(); rd.render(scene, c); for (const o of chg) o.material = o.mA; U.uCam.value.y = y; caches.forEach((o, i) => { o.visible = vis[i]; }); }
}
