// Chargement des modèles, lumière volumique et matière unique de toute la ville.
import * as T from '../lib/three.module.min.js';
export { T };
export const VMIN = [-378, -1.5, -378], VTAI = [756, 63, 756], VN = [252, 21, 252]; // grille de lumière : mailles de 3 m
export const U = {
  uT: { value: 0 }, uCam: { value: new T.Vector3() }, uVol: { value: null }, uDir: { value: null }, uBruit: { value: null }, uAtlas: { value: null },
  uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uLueur: { value: new T.Color() }, uAmb: { value: new T.Color() }, uAmbB: { value: new T.Color() }, uBrC: { value: new T.Color() },
  uBr: { value: .0045 }, uPluie: { value: .6 }, uFlash: { value: 0 }, uFlashD: { value: new T.Vector3(0, .3, -1) }, uNeon: { value: 1 }, uLune: { value: new T.Vector3(.33, .3, -.9).normalize() }, uLuneC: { value: new T.Color(.5, .55, .75) },
};
export const COMMUN = /* glsl */`
precision highp float; precision highp sampler3D;
uniform float uT, uBr, uPluie, uFlash, uNeon; uniform vec3 uCam, uZen, uHor, uLueur, uAmb, uAmbB, uBrC, uFlashD, uLune, uLuneC; uniform sampler3D uVol, uDir; uniform sampler2D uBruit;
const vec3 VMIN = vec3(${VMIN.map((x) => x.toFixed(1))}), VTAI = vec3(${VTAI.map((x) => x.toFixed(1))});
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 vol(vec3 p){ vec4 v = texture(uVol, (p-VMIN)/VTAI); v.rgb = v.rgb*v.rgb*6.*uNeon; v.rgb /= 1.+.22*max(v.r, max(v.g, v.b)); return v; }
vec3 cielB(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(uHor, uZen, 1.-exp(-y*3.2)); float l = max(dot(normalize(vec3(d.x,.0,d.z)+1e-4), vec3(0,0,-1)),0.); c += uLueur*exp(-y*5.)*(.45+.55*l*l); return c + uFlash*vec3(.5,.55,.8)*(.25+.75*pow(max(dot(d,uFlashD),0.),4.)); }
vec3 brume(vec3 c, vec3 p, float eco){
  vec3 v = p-uCam; float d = length(v); v /= d; float hh = exp(-max(p.y, 0.)*.012);
  float x = d*uBr*mix(.55, 1., hh);
#ifdef LOIN
  x *= .4;
#endif
  float f = 1.-exp(-x-x*x*.55);
  vec3 b = uBrC + uLueur*.35*exp(-max(v.y,0.)*6.) + uFlash*vec3(.16,.18,.28);
  if(eco < .5){ float a = min(d, 9.), e = min(d, 34.), g = min(d, 90.);
    vec3 s = vol(uCam+v*a*.6).rgb*a + vol(uCam+v*(a+e)*.5).rgb*(e-a)*.8 + vol(uCam+v*(e+g)*.5).rgb*(g-e)*.55; c = mix(c, b, f) + s*uBr*.42; return c; }
  return mix(c, b, f);
}`;
const VERT = /* glsl */`
in vec4 aN, aC, aQ; in vec2 aUv;
#ifdef INST
in vec4 aI, aS, aT;
#else
uniform vec4 uTeinte, uRect; uniform float uGraine;
#endif
uniform float uT, uPluie; uniform vec3 uLo, uE; uniform vec3 uCam;
out vec3 vP, vN; out vec4 vC, vQ, vT; out vec2 vUv; flat out float vG;
#ifdef BALEINE
uniform float uNage;
vec3 plie(vec3 p){ float z = p.z; float a = .0016*(z-10.)*(z-10.)*(z < 10. ? 1. : .15); p.y += sin(uNage + z*.085)*a*1.3; p.x += sin(uNage*.5 + z*.06 + 1.)*a*.7;
  float s = smoothstep(4.2, 14., abs(p.x))*step(-6., z); p.y += sin(uNage*1.0-.6)*s*s*5.; return p; }
#endif
void main(){
  vec3 p = uLo + position*uE, n = aN.xyz; int g = int(aQ.w*255.+.5); vUv = aUv; vC = aC; vQ = aQ;
#ifdef BALEINE
  { vec3 q = plie(p), t = plie(p+vec3(0,0,.3)), s = plie(p+vec3(.3,0,0)); vec3 Z = normalize(t-q), X = normalize(s-q), Y = cross(Z, X); n = X*n.x+Y*n.y+Z*n.z; p = q; }
#endif
#ifdef INST
  vT = aT; vG = aS.w; p *= aS.xyz; n /= max(aS.xyz, .001); float c = cos(aI.w), s = sin(aI.w);
  if(g == 3){ float w = sin(uT*1.7+aI.x+p.x*.8+p.y*.5)*.05+sin(uT*4.3+p.z*2.1+p.x)*.025; p += vec3(w, w*.4, w*.7)*min(1., p.y*.3)*(1.+uPluie); }
  p = vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z) + aI.xyz; n = vec3(c*n.x+s*n.z, n.y, -s*n.x+c*n.z);
#else
  vT = g == 2 ? uRect : uTeinte; vG = uGraine; p = (modelMatrix*vec4(p,1.)).xyz; n = mat3(modelMatrix)*n;
#endif
  vP = p; vN = n; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}`;
const FRAG = /* glsl */`
in vec3 vP, vN; in vec4 vC, vQ, vT; in vec2 vUv; flat in float vG; out vec4 sortie; uniform sampler2D uAtlas; uniform float uOpa;
vec3 reflet(vec3 p, vec3 R, float r){
  vec4 a = vol(p+R*2.5), b = vol(p+R*9.), c = vol(p+R*24.);
  vec3 s = cielB(R)*mix(a.a, b.a*c.a, .7)*(R.y > -.05 ? 1. : .35); return s*(1.-.3*r) + a.rgb*.22 + b.rgb*.34 + c.rgb*.34;
}
float bande(float x, float c, float l){ float w = fwidth(x)*1.2+1e-5; return smoothstep(c-l-w, c-l+w*.2, x)*(1.-smoothstep(c+l-w*.2, c+l+w, x)); }
void main(){
  int g = int(vQ.w*255.+.5); vec3 N = normalize(vN), V = normalize(uCam-vP); if(dot(N,V) < 0. && g == 3) N = -N;
#ifdef REFLET
  if(vP.y < -.05) discard;
#endif
  vec3 alb = vC.rgb*vC.rgb; float ao = vC.a, ru = vQ.x, me = vQ.y, em = vQ.z*8., al = 1.; vec3 lum = vec3(0);
  float D = length(uCam-vP);
  if(g == 4){ lum = vT.rgb*vT.rgb*3.4*uNeon*(.92+.08*sin(uT*31.+vG*40.)); float cl = h1(vG+floor(uT*7.)); if(fract(vG*7.31) > .955 && cl > .72) lum *= .25; sortie = vec4(brume(lum, vP, 1.), 1.); return; }
  if(g == 2){
    vec2 q = vT.xy+vUv*vT.zw; vec4 t = texture(uAtlas, q); vec3 c = t.rgb*t.rgb;
#ifdef HOLO
    float sc = .8+.2*sin(vP.y*14.-uT*5.); sortie = vec4(c*2.6*sc*t.a*uNeon*exp(-D*uBr*1.1), 1.); return;
#endif
    em = max(em, .001); lum = c*em*2.1*uNeon; alb = c*.35; ru = .25; float cl = h1(floor(uT*9.)+vG*99.); if(fract(vG*3.77) > .95 && cl > .8) lum *= .35;
    if(em > .6) lum *= .9+.1*sin(vUv.y*220.);
  }
  if(g == 7){   // ferronnerie
    float x = vUv.x, y = vUv.y, w = fwidth(x)+fwidth(y); float k = fract(x*7.)-.5; float b = 1.-smoothstep(.09, .09+w*7., abs(k));
    vec2 q = vec2((fract(x*1.75)-.5)/1.75, y-.52); float r = length(q); b = max(b*step(.2, y)*step(y, .84), 0.); b = max(b, 1.-smoothstep(.022, .022+w, abs(r-.2))); b = max(b, 1.-smoothstep(.02, .02+w, abs(r-.09)));
    b = max(b, step(.93, y)); b = max(b, step(y, .06)); b = max(b, 1.-smoothstep(.018,.018+w,abs(y-.18))); b = max(b, 1.-smoothstep(.018,.018+w,abs(y-.84)));
    al = mix(b, .5, smoothstep(.12, .45, w)); if(al < .2) discard; ao = .8;
  }
  if(g == 3){ vec2 q = vUv*2.-1.; float r = length(q); if(r > .98 && D < 60.) discard; alb *= .8+.5*h1(floor(vP.x*3.)+floor(vP.y*3.)*7.+floor(vP.z*3.)*13.); }
  if(g == 5) alb = vT.rgb*vT.rgb*vC.rgb;
  vec4 L = vol(vP+N*1.4); vec4 dv = texture(uDir, (vP+N*.6-VMIN)/VTAI); vec3 dl = dv.xyz*2.-1.; float co = min(length(dl), 1.); dl = normalize(dl+1e-4);
  float sk = L.a;
#ifndef REFLET
  bool pierre = g == 0 && ru > .89 && ru < .915;
  if(pierre || (g == 0 && ru > .39 && D < 120.)){
    vec2 q = abs(N.x) > .6 ? vP.zy : abs(N.y) > .6 ? vP.xz : vP.xy; vec4 b = texture(uBruit, q*.043), b2 = texture(uBruit, q*vec2(.35,.06)+.3); float d = b.r*.6+texture(uBruit, q*.31).g*.4;
    alb *= .72+.56*d; ru = clamp(ru+(b.g-.5)*.3, .05, 1.);
    if(pierre){ alb *= mix(1., .62+.5*b2.r, .75); float l = abs(fract(q.y/.52)-.5), m = abs(fract(q.x/1.1+step(1., mod(q.y/.52, 2.))*.5)-.5); float w = clamp(D*.012, 0., 1.); if(abs(N.y) < .5) alb *= 1.-(1.-w)*.28*max(smoothstep(.47,.5,l), smoothstep(.488,.5,m)); }
    float eau = 1.-smoothstep(.15, .95+b.r*.9, vP.y); if(vP.y > -2. && ru > .3){ alb = mix(alb, alb*vec3(.34,.42,.38), eau); ru = mix(ru, .22, eau); }
    if(N.y > .5){ float f = (.35+.65*uPluie)*sk; alb *= 1.-.45*f; ru = mix(ru, .12+.25*b.r, f*.85); } else if(pierre) ru = mix(ru, .45, .4*uPluie*b2.r);
  }
#endif
  // diffus : ciel, néons (directionnels quand la lumière vient d'un côté), rebond de l'eau
  vec3 amb = mix(uAmbB, uAmb, N.y*.5+.5)*(.12+.88*sk) + uFlash*vec3(.5,.6,.9)*sk*(.4+.6*max(dot(N,uFlashD),0.)) + uLuneC*max(dot(N,uLune),0.)*sk*sk;
  float w = mix(.55, max(dot(N, dl)*.85+.15, 0.)*1.5, co*.9); vec3 dif = amb*ao + L.rgb*w*mix(ao, 1., .3);
  if(g == 3) dif = amb*ao*1.5 + L.rgb*(.75+.4*max(dot(-N,dl),0.))*ao;
  float nv = max(dot(N, V), 0.); vec3 R = reflect(-V, N);
  if(g == 1){   // fenêtre : une vraie pièce derrière la vitre
    float id = floor(vC.r*255.+.5), wi = vC.b*8., he = vQ.x*8.; int ty = int(vC.g*255./16.+.5); float s = h1(id*1.37+vG*91.7), s2 = h1(id*3.1+vG*17.3), s3 = h1(id*7.7+vG*5.1);
    vec3 Tg = normalize(cross(vec3(0,1,0), N)); vec3 col = vec3(0); float lit = ty == 1 ? 1. : ty == 2 ? step(.52, h1(floor(vP.y/3.7)+vG*31.)*.55+s*.45) : step(.5, s);
    vec3 cl = ty == 2 ? mix(vec3(.75,.9,1.), vec3(1.,.78,.5), step(.7, s2)) : s2 < .74 ? vec3(1.,.6,.27) : s2 < .85 ? vec3(.35,.6,1.) : s2 < .93 ? vec3(1.,.3,.55) : vec3(.4,1.,.75);
    float I = lit*(ty == 1 ? 1.5 : ty == 2 ? .62 : .85)*(.55+.7*s3);
#ifndef REFLET
    if(D < 150.){
      vec3 d = vec3(dot(-V, Tg), -V.y, dot(V, N)); float rw = ty == 0 ? wi+1.3 : wi, rh = he+.45, rd = ty == 2 ? 5. : ty == 1 ? 3. : 3.2; vec3 q = vec3((vUv.x-.5)*wi, vUv.y*he+.1, 0.);
      vec3 inv = 1./(abs(d)+1e-4); vec3 tt = vec3((rw*.5-q.x*sign(d.x))*inv.x, (d.y > 0. ? rh-q.y : q.y)*inv.y, rd*inv.z); float t = min(tt.x, min(tt.y, tt.z)); vec3 h = q+d*t; float z = h.z/rd;
      vec3 mu = mix(vec3(.62,.5,.4), vec3(.4,.5,.55), s3)*(.6+.6*s2); vec3 c;
      if(t == tt.z){ c = mu; vec2 k = vec2(h.x, h.y);
        if(ty == 1){ vec2 e = vec2(k.x*5.2, k.y*1.9), f = fract(e); float r = h2(floor(e)+id); vec3 b = mix(vec3(.62,.46,.32), .5+.5*cos(6.28*(vec3(0.,.33,.6)+r*1.7)), .38)*(.45+.6*r); float hb = .45+.4*r; float w = f.y < hb*.7 ? .34 : .34*(1.-smoothstep(hb*.7, hb, f.y)*.7); c = mix(vec3(.17,.10,.065), b, step(abs(f.x-.5), w)*step(.1,f.y)*step(f.y,hb)*step(.12, r)); c += vec3(.5,.3,.14)*smoothstep(.75, 1., f.y)*.6; }
        else if(ty == 0){ float r = step(abs(k.x-(s-.5)*1.4), .42)*step(abs(k.y-1.5), .3); c = mix(c, .5+.5*cos(6.28*(vec3(.1,.4,.7)+s3)), r*.8); c = mix(c, vec3(.16,.1,.07), step(k.y, .75)*step(abs(k.x+.4), .9)); }
        else c = mix(c, vec3(.9), step(.75, h2(floor(k*vec2(1.2,1.))+id))*.4); }
      else if(t == tt.y) c = d.y > 0. ? vec3(.85)+(ty == 2 ? 2.6*step(.42, abs(fract(h.z*.55)-.5)) : 0.) : vec3(.28,.18,.12);
      else c = mu*.75;
      float la = exp(-1.1*length(h-vec3((s3-.5)*rw*.5, rh-.55, rd*.55))); c *= .35+1.5*la; 
      if(ty != 1 && s3 > .62){ float tp = 1.5/max(d.z,.02); vec3 k = q+d*tp; if(tp < t){ float px = k.x-(s-.5)*rw*.6-sin(uT*.25+id)*.12; float per = max(step(length(vec2(px, k.y-1.55)), .13), step(abs(px), .22-.05*step(1.25,k.y))*step(k.y, 1.42)); c = mix(c, vec3(.03,.025,.03), per); } }
      if(ty == 1){ float tp = .7/max(d.z,.02); vec3 k = q+d*tp; if(tp < t && k.y < .75){ vec2 e = vec2(k.x*2.4, k.y); float r = h2(vec2(floor(e.x), id)); if(k.y < .3 || (abs(fract(e.x)-.5) < .32 && k.y < .38+.32*r)) c = k.y < .3 ? vec3(.12,.07,.05) : .45+.45*cos(6.28*(vec3(.0,.2,.45)+r*2.)); } }
      col = c*cl*I*1.9;
      if(ty == 0){ float cu = .1+.2*s2, x = min(vUv.x, 1.-vUv.x); if(x < cu) col = mix(vec3(.55,.3,.2), vec3(.8), s)*cl*I*(.55+.25*sin(x*90.))*(.6+.6*vUv.y); if(s3 < .16) col = cl*I*(.55+.12*sin(vUv.y*60.)); }
      if(lit < .5) col = c*.02;
    } else
#endif
    col = cl*I*(ty == 1 ? .75 : .62);
    float fx = vUv.x*wi, fy = vUv.y*he, m = max(max(1.-smoothstep(.05,.07,min(fx, wi-fx)), 1.-smoothstep(.05,.07,min(fy, he-fy))), ty == 0 ? max(bande(fx, wi*.5, .035), max(bande(fy, he*.4, .02), bande(fy, he*.74, .025))) : ty == 1 ? bande(fy, he*.8, .03) : bande(fx, wi*.5, .02));
    vec3 ca = ty == 0 ? vec3(.33,.33,.31) : vec3(.03,.035,.045); float F = .07+.9*pow(1.-nv, 4.);
#ifdef REFLET
    vec3 rf = cielB(R)*sk*.8;
#else
    vec3 rf = reflet(vP, R, 0.)*(.85+.3*texture(uBruit, vP.xy*.2+vP.z*.2).r);
#endif
    col = mix(col*(1.-F)+rf*F*1.1, ca*dif+col*.05, m*step(D, 170.)); sortie = vec4(brume(col, vP,
#ifdef REFLET
    1.
#else
    0.
#endif
    ), 1.); return;
  }
  if(em > 0. && g != 2){ lum = alb*em*(g == 8 ? .25+3.*pow(max(0., sin(uT*3.+h1(floor(vP.x*2.)+floor(vP.y*2.)*3.+floor(vP.z*2.)*7.)*44.)), 24.) : 1.)*mix(1., uNeon, .5); }
  vec3 F0 = mix(vec3(.04), alb, me); float F = pow(1.-nv, 5.);
  float gl = 1.-ru; vec3 sp = vec3(0);
#ifdef REFLET
  sp = (cielB(R)*sk+L.rgb*.4)*(F0*gl);
#else
  if(ru < .75){ vec3 Fs = F0+(max(vec3(gl), F0)-F0)*F; sp = reflet(vP+N*.3, R, ru)*Fs*mix(1., gl, .5)*mix(ao, 1., .25); float e = exp2(1.+gl*8.); sp += L.rgb*co*pow(max(dot(R,dl),0.), e)*(e*.05+.2)*Fs*2.2; }
  if(g == 5 || g == 6){ float cc = .04+.96*F; vec3 c = reflet(vP+N*.2, R, 0.); float e = max(dot(R, dl), 0.); sp += c*cc*ao*1.1 + L.rgb*co*(pow(e, 90.)*2.6+pow(e,12.)*.35)*(.12+cc);
    if(D < 12.){ float gt = texture(uBruit, vP.xz*2.7+vP.y).a; sp += (c+uAmb)*smoothstep(.72,.8,gt)*.12*uPluie*max(N.y,0.); } }
#endif
  vec3 col = alb*(1.-me*.85)*dif + sp + lum;
#ifdef BALEINE
  col += alb*(1.-abs(dot(N,V)))*uLueur*.6;
#endif
  sortie = vec4(brume(col, vP,
#ifdef REFLET
  1.
#else
  em > 2. ? 1. : 0.
#endif
  ), al*uOpa);
}`;
function mk(def, u, opt = {}) { return new T.ShaderMaterial({ glslVersion: T.GLSL3, defines: def, uniforms: { ...U, uOpa: { value: 1 }, ...u }, vertexShader: VERT, fragmentShader: COMMUN + FRAG, ...opt }); }
/** paire de matières : vue directe et vue dans l'eau */
export function matieres(geo, u = {}, def = {}, opt = {}) {
  u = { uLo: { value: new T.Vector3(...geo.lo) }, uE: { value: new T.Vector3(...geo.e) }, ...u };
  return [mk(def, u, { alphaToCoverage: !opt.blending, ...opt }), mk({ ...def, REFLET: 1 }, u, { ...opt, side: opt.side === T.DoubleSide ? T.DoubleSide : T.BackSide })];
}
export async function charger(nom, suivi) {
  const r = await fetch(`modeles/${nom}.json`); if (!r.ok) throw new Error(`${nom} : ${r.status}`);
  let txt; if (suivi && r.body) { const l = r.body.getReader(), m = []; for (;;) { const { done, value } = await l.read(); if (done) break; m.push(value); suivi(value.length); } txt = await new Blob(m).text(); } else txt = await r.text();
  const z = Uint8Array.from(atob(JSON.parse(txt)[0]), (c) => c.charCodeAt(0));
  const b = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, res = {};
  for (const [k, d] of Object.entries(tete)) {
    const g = new T.BufferGeometry(); g.lo = d.lo; g.e = d.e;
    const p = new Uint16Array(b, o + d.p, d.v * 4), a = (T_, B, taille, norm) => new T.BufferAttribute(B, taille, norm);
    g.setAttribute('position', a(0, p, 4, true)); g.setAttribute('aN', a(0, new Int8Array(b, o + d.n, d.v * 4), 4, true)); g.setAttribute('aC', a(0, new Uint8Array(b, o + d.c, d.v * 4), 4, true)); g.setAttribute('aQ', a(0, new Uint8Array(b, o + d.q, d.v * 4), 4, true));
    const h = new Uint16Array(b, o + d.t, d.v * 2), f = new Float32Array(d.v * 2); for (let i = 0; i < f.length; i++) f[i] = T.DataUtils.fromHalfFloat(h[i]); g.setAttribute('aUv', a(0, f, 2, false));
    g.setIndex(a(0, d.l ? new Uint32Array(b, o + d.x, d.i) : new Uint16Array(b, o + d.x, d.i), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(d.lo[0] + d.e[0] / 2, d.lo[1] + d.e[1] / 2, d.lo[2] + d.e[2] / 2), Math.hypot(...d.e) / 2); res[k] = g;
  }
  return res;
}
/** bruit fractal bouclé : R grand, G fin, B normale…, A gouttes */
export function bruit(n = 256) {
  let g = 1234567; const al = () => ((g = Math.imul(g ^ (g >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const couche = (f0, oct) => { const o = new Float32Array(n * n); let s = 0; for (let k = 0, f = f0, a = 1; k < oct; k++, f *= 2, a *= .55) { const G = Float32Array.from({ length: f * f }, al); s += a;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0, p = u - i, q = v - j, a0 = p * p * (3 - 2 * p), b0 = q * q * (3 - 2 * q), i1 = (i + 1) % f, j1 = (j + 1) % f;
      o[y * n + x] += a * ((G[j * f + i] * (1 - a0) + G[j * f + i1] * a0) * (1 - b0) + (G[j1 * f + i] * (1 - a0) + G[j1 * f + i1] * a0) * b0); } } let lo = 9, hi = -9; for (const v of o) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return o.map((v) => (v - lo) / (hi - lo)); };
  const A = couche(4, 6), B = couche(16, 4), C = couche(6, 5), D = couche(32, 3), d = new Uint8Array(n * n * 4), e = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { d[i * 4] = A[i] * 255; d[i * 4 + 1] = B[i] * 255; d[i * 4 + 2] = C[i] * 255; d[i * 4 + 3] = D[i] * 255; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const h = (M, X, Y) => M[((Y + n) % n) * n + (X + n) % n], k = (y * n + x) * 4; // normales de vaguelettes (deux échelles)
    e[k] = 128 + (h(C, x + 1, y) - h(C, x - 1, y)) * 900; e[k + 1] = 128 + (h(C, x, y + 1) - h(C, x, y - 1)) * 900; e[k + 2] = 128 + (h(B, x + 1, y) - h(B, x - 1, y)) * 420; e[k + 3] = 128 + (h(B, x, y + 1) - h(B, x, y - 1)) * 420; }
  const f = (q) => { const t = new T.DataTexture(q, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return [f(d), f(e)];
}
/** lumière volumique : chaque néon éclaire les mailles visibles autour de lui ; l'alpha garde la part de ciel visible */
export function volume(lampes, boites) {
  const [X, Y, Z] = VN, N = X * Y * Z, m = VTAI[0] / X, plein = new Uint8Array(N), I = (x, y, z) => (z * Y + y) * X + x;
  for (const b of boites) { const a = [0, 1, 2].map((k) => Math.max(0, Math.round((b[k] - VMIN[k]) / m))), c = [0, 1, 2].map((k) => Math.min(VN[k], Math.round((b[k + 3] - VMIN[k]) / m))); for (let z = a[2]; z < c[2]; z++) for (let y = a[1]; y < c[1]; y++) for (let x = a[0]; x < c[0]; x++) plein[I(x, y, z)] = 1; }
  const C = new Float32Array(N * 3), D = new Float32Array(N * 3), W = new Float32Array(N);
  for (const [lx, ly, lz, r, g, b, R] of lampes) {
    const u = (lx - VMIN[0]) / m - .5, v = (ly - VMIN[1]) / m - .5, w = (lz - VMIN[2]) / m - .5, K = R / m;
    for (let z = Math.max(0, Math.ceil(w - K)); z <= Math.min(Z - 1, w + K); z++) for (let y = Math.max(0, Math.ceil(v - K)); y <= Math.min(Y - 1, v + K); y++) for (let x = Math.max(0, Math.ceil(u - K)); x <= Math.min(X - 1, u + K); x++) {
      const dx = u - x, dy = v - y, dz = w - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > K * K) continue; const i = I(x, y, z); let vis = 1; const n = Math.sqrt(d2) | 0;
      for (let k = 1; k < n; k++) { const t = k / n; if (plein[I(Math.round(x + dx * t), Math.round(y + dy * t), Math.round(z + dz * t))]) { vis *= .25; if (vis < .05) break; } }
      if (vis < .05) continue; const f = 1 - d2 / (K * K), a = vis * f * f / (.6 + d2 * .55), l = Math.sqrt(d2) + .5, s = a * (r + g + b);
      C[i * 3] += r * a; C[i * 3 + 1] += g * a; C[i * 3 + 2] += b * a; D[i * 3] += dx / l * s; D[i * 3 + 1] += dy / l * s; D[i * 3 + 2] += dz / l * s; W[i] += s;
    } }
  // ciel visible : 9 rayons, une maille sur deux
  const ray = [[0, 1, 0]]; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .2, e = k % 2 ? .5 : 1.05; ray.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]); }
  const S = new Float32Array(N).fill(-1), H = new Uint8Array(X * Z); for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) for (let y = Y - 1; y >= 0; y--) if (plein[I(x, y, z)]) { H[z * X + x] = y + 1; break; }
  for (let z = 0; z < Z; z += 2) for (let x = 0; x < X; x += 2) for (let y = 0; y < Y; y++) { let s = 0; for (const [a, b, c] of ray) { let ok = 1; for (let t = 1.2; t < 34; t *= 1.28) { const p = Math.round(x + a * t), q = y + b * t, r = Math.round(z + c * t); if (q >= Y || p < 0 || r < 0 || p >= X || r >= Z) break; if (H[r * X + p] > q) { ok = 0; break; } } s += ok * (b * .8 + .2); }
    const v = s / 6.2; for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) if (z + j < Z && x + k < X) S[I(x + k, y, z + j)] = Math.min(1, v); }
  const a = new Uint8Array(N * 4), b = new Uint8Array(N * 4), q = (v) => Math.min(255, Math.sqrt(v / 6) * 255);
  for (let i = 0; i < N; i++) { a[i * 4] = q(C[i * 3]); a[i * 4 + 1] = q(C[i * 3 + 1]); a[i * 4 + 2] = q(C[i * 3 + 2]); a[i * 4 + 3] = S[i] * 255; const w = W[i] || 1; for (let k = 0; k < 3; k++) b[i * 4 + k] = 127.5 + D[i * 3 + k] / w * 127; b[i * 4 + 3] = 255; }
  const f = (d) => { const t = new T.Data3DTexture(d, X, Y, Z); t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  U.uVol.value = f(a); U.uDir.value = f(b);
}
