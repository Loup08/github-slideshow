// Ciel, mer, pluie, neige, pétales, grues.
import * as THREE from '../lib/three.module.min.js';
import { GLSL, graine, matiere, U } from './commun.js';

// ---------- ciel ----------
// Les nuages sont calculés en volume dans un panorama, une bande par image, pendant que l'on fond le précédent dans le nouveau.
const PANO = { uPanA: { value: null }, uPanB: { value: null }, uFondu: { value: 0 }, uTonA: { value: new THREE.Vector3(1, 1, 1) }, uTonB: { value: new THREE.Vector3(1, 1, 1) } };
// La couleur du ciel change plus vite que le panorama : on retient la lumière du moment où il a été peint, et on corrige.
const ton = v => { const a = U.uPal.value[4], b = U.uPal.value[5]; return v.set(a.x * .35 + b.x, a.y * .35 + b.y, a.z * .35 + b.z); };
const rapport = (o, t) => { const n = ton(NT), q = (a, b) => Math.min(3, Math.max(.15, a / Math.max(b, .01))); return o.set(q(n.x, t.x), q(n.y, t.y), q(n.z, t.z)); }, NT = new THREE.Vector3;
export function faireCiel(scene, L = 1536) {
  const H = L / 3 | 0, BANDES = 80, t = [0, 1, 2].map(() => { const r = new THREE.WebGLRenderTarget(L, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.texture.wrapS = THREE.RepeatWrapping; return r; });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, uPas: { value: 0 } }, vertexShader: `varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: GLSL + /* glsl */`
    varying vec2 v; uniform float uPas;
    const float BA=700., HA=1800.;
    float n3(vec2 q,float y,float k){ float i=floor(y), f=y-i; f=f*f*(3.-2.*f); vec4 a=texture(uBruit,q+i*vec2(.37,.19)), b=texture(uBruit,q+(i+1.)*vec2(.37,.19)); return k<.5?mix(a.r,b.r,f):mix(a.g,b.g,f); }
    float dens(vec3 p,float fin){ float h=clamp((p.y-BA)/(HA-BA),0.,1.); vec2 w=vec2(uPas*5.,uPas*2.2);
      float b=texture(uBruit,(p.xz+w)*.0000370+.21).r*.72+texture(uBruit,(p.xz+w*1.4)*.000112+vec2(h*.05,.4)).r*.38;
      float f=n3((p.xz+w*2.)*.00036,p.y*.0042+3.,0.), g=n3(p.xz*.00115,p.y*.0115,1.);
      float s=mix(.70,.46,max(uOrage,uNuages)), pr=h<.18?h/.18:pow(1.-(h-.18)/.82,.75); float d=(b-s)*2.3-(1.-pr)*.62+(f-.5)*.86*fin+(g-.5)*.30*fin; return clamp(d*2.6,0.,1.); }
    void main(){
      float a=(v.x-.5)*6.28318, y=max(v.y*v.y,.0012), r=sqrt(1.-y*y); vec3 d=vec3(sin(a)*r,y,cos(a)*r); float s=max(dot(d,uSoleil),0.);
      float t0=BA/(y+.035), t1=min(HA/(y+.035),t0+9500.); float dt=(t1-t0)/34.; float t=t0+dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      vec3 so=uPal[4]*1.35, amH=uPal[5]*1.25+uPal[1]*.25, amB=uPal[6]*1.1+uPal[2]*.22;
      float ph=.24+.42*pow(s,3.)+1.9*pow(s,18.); vec3 c=vec3(0.); float T=1.; vec3 L=normalize(uSoleil*vec3(1.,1.15,1.)); float dist=0.,pd=0.;
      for(int i=0;i<34;i++){ vec3 p=d*t; p.y=(y+.035)*t; float q=dens(p,1.); if(q>.01){
          float o=0.; for(int j=1;j<5;j++) o+=dens(p+L*(float(j*j)*52.),j<3?1.:0.)*float(j)*.62; float h=clamp((p.y-BA)/(HA-BA),0.,1.);
          vec3 e=so*ph*(exp(-o*1.15)+.22*exp(-o*.32))*(1.-exp(-q*5.))*1.25+mix(amB,amH,h)*(.55+.45*exp(-o*.5)); float k=1.-exp(-q*dt*.0034); c+=T*k*e; dist+=T*k*t; pd+=T*k; T*=1.-k; if(T<.02) break; }
        t+=dt; }
      c+=vec3(.9,1.1,1.8)*uEclair*0.; float al=1.-T; if(pd>.001){ float f=1.-exp(-dist/pd*.000085); c=mix(c,ciel(vec3(d.x,max(d.y,.03),d.z))*al,f); }
      gl_FragColor=vec4(c,al); }` });
  const q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat), qc = new THREE.Camera(); q.frustumCulled = false; let n = -1;
  const peindre = (r, cible, i, nb) => { cible.scissorTest = true; if (!i) ton(cible.ton ||= new THREE.Vector3); const w = Math.ceil(L / nb); cible.scissor.set(i * w, 0, w, H); r.setRenderTarget(cible); r.render(q, qc); };
  const maj = r => { if (n < 0) { mat.uniforms.uPas.value = U.uTemps.value; for (const c of [t[0], t[1]]) peindre(r, c, 0, 1); PANO.uPanA.value = t[0].texture; PANO.uPanB.value = t[1].texture; n = 0; }
    if (n === 0) mat.uniforms.uPas.value = U.uTemps.value + 1.6; peindre(r, t[2], n, BANDES); PANO.uFondu.value = ++n / BANDES; if (n === BANDES) { t.push(t.shift()); PANO.uPanA.value = t[0].texture; PANO.uPanB.value = t[1].texture; PANO.uFondu.value = 0; n = 0; } rapport(PANO.uTonA.value, t[0].ton); rapport(PANO.uTonB.value, t[1].ton); };
  const m = new THREE.Mesh(new THREE.SphereGeometry(6000, 40, 24), matiere({
    side: THREE.BackSide, depthWrite: false, uniforms: PANO,
    vert: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    frag: /* glsl */`varying vec3 vD; uniform sampler2D uPanA,uPanB; uniform float uFondu; uniform vec3 uTonA,uTonB;
      vec4 pano(sampler2D t,vec2 u){ vec2 e=vec2(.62/1536.,.62/512.); return (textureLod(t,u+e*vec2(1.,.4),0.)+textureLod(t,u+e*vec2(-.4,1.),0.)+textureLod(t,u+e*vec2(-1.,-.4),0.)+textureLod(t,u+e*vec2(.4,-1.),0.))*.25; }
      float hs(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        vec3 d=normalize(vD); float s=max(dot(d,uSoleil),0.); vec3 c=ciel(d);
        vec3 q=d*170.; vec3 iq=floor(q); float st=step(.9925,hs(iq))*smoothstep(.42,.0,length(fract(q)-.5));
        c+=vec3(.9,.95,1.1)*st*smoothstep(.12,.5,d.y)*(.6+.4*sin(uTemps*2.+hs(iq+3.)*60.))*uEtoiles;
        vec3 disque=uPal[4]*5.; c+=disque*smoothstep(.99945,.99972,s)+disque*.05*pow(s,420.);
        vec2 u=vec2(atan(d.x,d.z)/6.28318+.5,sqrt(clamp(d.y,.0,1.))); vec4 n=mix(pano(uPanA,u)*vec4(uTonA,1.),pano(uPanB,u)*vec4(uTonB,1.),uFondu); float bas=smoothstep(.0,.055,d.y); n*=bas;
        n.rgb+=vec3(1.1,1.3,2.)*uEclair*n.a*smoothstep(.45,.8,texture(uBruit,d.xz/(d.y+.2)*.12).r)*1.3;
        c=c*(1.-n.a*.985)+n.rgb; c=mix(c,ciel(vec3(d.x,.03,d.z)),1.-smoothstep(-.01,.075,d.y));
        gl_FragColor=vec4(c,1.);
      }` }));
  m.name = 'ciel'; m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return maj;
}

// ---------- lacs de lave ----------
export function faireLave(scene, lacs) {
  const p = [], uv = [], ix = []; for (const [x, y, z, r] of lacs) { const b = p.length / 3, R = r * 1.55; p.push(x, y + .5, z); uv.push(0, y); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28318; p.push(x + Math.cos(a) * R, y + .5, z + Math.sin(a) * R); uv.push(1, y); ix.push(b, b + 1 + (i + 1) % 40, b + 1 + i); } }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, matiere({ side: THREE.DoubleSide, vert: `varying vec3 vP; varying vec2 vU; void main(){ vP=position; vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, frag: /* glsl */`varying vec3 vP; varying vec2 vU;
    void main(){ float h=texture(uMap,vP.xz/MONDE+.5).r; if(h<vU.y-9.) discard; vec2 p=vP.xz; float t=uTemps; vec2 w=texture(uBruit,p*.006+t*.0016).rg-.5; float a=texture(uBruit,p*.017+w*.35+vec2(t*.003,-t*.002)).r, b=texture(uBruit,p*.052-w*.5-t*.004).g, c=abs(a-.5)*2.; float cro=smoothstep(.10,.34,c+(b-.5)*.35), pu=.75+.25*sin(t*1.3+a*14.);
      vec3 ch=mix(vec3(3.6,1.35,.22),vec3(1.9,.22,.02),smoothstep(0.,.25,c)); vec3 k=vec3(.035,.022,.020)*(ambiance(vec3(0.,1.,0.))*2.+.4)+vec3(.55,.06,.01)*(1.-smoothstep(.2,.6,c)); vec3 o=mix(ch*pu,k,cro*.93); float bo=smoothstep(1.6,.1,vP.y-h); o+=vec3(2.6,.7,.10)*bo*.5; gl_FragColor=vec4(brume(o,vP),1.); }` })); m.name = 'lave'; m.frustumCulled = false; m.layers.enable(1); scene.add(m); return m; }

// ---------- mer ----------
export const REFLET = { uReflet: { value: null }, uMatR: { value: new THREE.Matrix4() }, uSillage: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
const HOULE = /* glsl */`
  vec3 houle(vec2 p,float fin){ // hauteur, pente
    vec3 h=vec3(0.); float t=uTemps, a=mix(.55,1.,uOrage);
    #define VAGUE(X,Z,A,W,F) { vec2 k=vec2(X,Z); float f=dot(p,k)+t*W; float s=sin(f), e=exp(s-1.); h+=vec3(e*A,k*cos(f)*e*A)*a*F; }
    VAGUE(.052,.081,.62,.98,1.) VAGUE(-.113,.071,.36,1.17,1.) VAGUE(.171,.152,.22,1.52,1.) VAGUE(-.241,.263,.13,1.95,fin) VAGUE(.422,-.171,.085,2.15,fin) VAGUE(.31,.61,.055,2.6,fin)
    return h; }`;
export function faireMer(scene) {
  const nr = 96, ns = 120, p = [], ix = []; for (let i = 0; i <= nr; i++) { const r = i === 0 ? 0 : 2.2 * (Math.pow(1.0775, i) - 1) / .0775 * .5 + i * .9; for (let j = 0; j <= ns; j++) { const a = j / ns * 6.28319; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i && j) { const k = i * (ns + 1) + j; ix.push(k, k - ns - 1, k - 1, k - 1, k - ns - 1, k - ns - 2); } } }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, matiere({
    uniforms: REFLET, side: THREE.DoubleSide,
    vert: HOULE + `varying vec3 vP; varying vec4 vR; uniform mat4 uMatR; void main(){ vec3 p=vec3(position.x+cameraPosition.x,0.,position.z+cameraPosition.z); vR=uMatR*vec4(p,1.); float d=length(position.xz); vec2 um=p.xz/MONDE+.5; float hm=(um.x<0.||um.y<0.||um.x>1.||um.y>1.)?-14.:textureLod(uMap,um,0.).r; if(d<420.) p.y+=(houle(p.xz,1.-smoothstep(40.,110.,d)).x-.42)*(1.-smoothstep(160.,420.,d))*mix(.10,.8,smoothstep(-6.,-13.,hm)); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    frag: HOULE + /* glsl */`
      varying vec3 vP; varying vec4 vR; uniform sampler2D uReflet; uniform vec4 uSillage[12];
      void main(){
        vec3 V=cameraPosition-vP; float d=length(V); V/=d; float t=uTemps; vec2 p=vP.xz; float pr=exp(-d*.0042), pp=exp(-d*.016);
        vec2 n0=texture(uBruit,p*.0052+vec2(t*.0040,t*.0025)).ba-.5;
        vec3 w1=texture(uMatN,vec3(p*.021+vec2(t*.013,-t*.009),15.)).xyz*2.-1., w2=texture(uMatN,vec3(p.yx*vec2(.067,-.067)+vec2(-t*.027,t*.019),15.)).xyz*2.-1., w3=texture(uMatN,vec3(p*.19+vec2(t*.05,t*.043),15.)).xyz*2.-1.;
        vec3 ho=houle(p,1.); vec2 on=-ho.yz*1.15*(.25+.75*exp(-d*.0022))+(n0*.30+w1.xy*.24*(.35+.65*pr)+w2.xy*.22*(.12+.88*pr)+w3.xy*.20*pp)*mix(.50,1.,uOrage);
        // sillage du dragon qui rase l'eau
        float sil=0.; vec2 sg=vec2(0.);
        if(d<420.) for(int i=0;i<12;i++){ vec4 w=uSillage[i]; if(w.w<=0.) continue; vec2 e=p-w.xy; float r=length(e), R=w.z; float k=exp(-pow((r-R)/(1.6+R*.10),2.))*w.w; sil+=k; sg+=e/(r+.1)*k*sin((r-R)*1.4); }
        on+=sg*.55; vec3 n=normalize(vec3(on.x,1.,on.y));
        float nv=max(dot(n,V),.02), fr=.022+.978*pow(1.-nv,5.);
        vec2 uv=vR.xy/vR.w+n.xz*vec2(.55,1.0)*(.10+.90*min(1.,16./d+.08))*.36;
        vec3 ref=texture(uReflet,clamp(uv,.002,.998)).rgb;
        float h=(abs(p.x)>MONDE*.49||abs(p.y)>MONDE*.49)?-14.:texture(uMap,p/MONDE+.5).r;
        float haut=smoothstep(-9.,-.5,h), so=soleilVu(vec3(p.x,.3,p.y),vec3(0.,1.,0.));
        vec3 fond=mix(vec3(.010,.075,.130),vec3(.075,.330,.330),haut*haut);
        vec3 la=lueurs(vec3(p.x,.4,p.y),vec3(0.,1.,0.)), am=ambiance(vec3(0.,1.,0.));
        // lumière qui traverse la crête des vagues, face au soleil
        float sss=pow(max(dot(-V,normalize(vec3(uSoleil.x,.05,uSoleil.z))),0.),3.)*smoothstep(.35,1.1,ho.x)*(.4+.6*max(0.,on.x*uSoleil.x+on.y*uSoleil.z+.5));
        vec3 corps=fond*(am*1.5+jourSoleil()*so*.30)+la*.10+vec3(.05,.34,.30)*jourSoleil()*sss*so*.42*pr;
        vec3 col=mix(corps,ref,clamp(fr*1.12+.07,0.,1.));
        vec3 H=normalize(V+uSoleil); float nh=max(dot(n,H),0.), sp=pow(nh,420.)*5.+pow(nh,70.)*.16;
        col+=jourSoleil()*sp*so*2.4;
        for(int i=0;i<uNbL;i++){ vec3 l=uLum[i].xyz-vP; float k=length(l); col+=uLumC[i]*pow(max(dot(n,normalize(V+l/k)),0.),90.)*max(1.-k/(uLum[i].w*2.5),0.)*.9; }
        // écume : rivages, crêtes, sillage
        float ec=texture(uBruit,mat2(.9,.436,-.436,.9)*p*.021+on*.02+t*.002).g, e2=texture(uBruit,mat2(.8,.6,-.6,.8)*p*.037-t*.003).r, e3=texture(uBruit,mat2(.6,-.8,.8,.6)*p*.091+on*.02).r, den=e2*.6+e3*.4;
        float riv=smoothstep(-1.5,-.1,h+sin(t*.8+p.x*.05+e2*7.)*.9), cr=smoothstep(.98,1.42,ho.x+(w1.x+w2.y)*.22+(n0.x)*.5)*uOrage*.75*exp(-d*.010);
        float mou=riv*smoothstep(.40,.72,den*.95+ec*.08)*.60*mix(.35,1.,pr)+cr*smoothstep(.46,.66,den)*.5+sil*smoothstep(.25,.7,den+ec*.25)*.8;
        col=mix(col,vec3(.80,.86,.88)*(am*1.2+jourSoleil()*so*.32+la*.5),clamp(mou,0.,.92));
        if(uOrage>.05&&d<170.){ vec2 c=p*.55; vec2 ic=floor(c); vec2 fc=fract(c)-.5; float r=fract(sin(dot(ic,vec2(12.98,78.23)))*43758.5); float k=fract(t*1.4+r*7.); float a=abs(length(fc-(r-.5)*.4)-k*.34); col+=smoothstep(.05,.0,a)*(1.-k)*uOrage*(1.-d/170.)*(am*.9)*step(.45,r); }
                gl_FragColor=vec4(brume(col,vP),1.);
      }` }));
  m.name = 'mer'; m.renderOrder = .5; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m;
}

// ---------- pluie, pétales, lucioles : un nuage de points qui suit la caméra ----------
export function faireAir(scene) {
  const quad = (n, frag, vert, extra = {}) => { const g = new THREE.InstancedBufferGeometry, r = graine(n), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, matiere({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uVent: AIR.uVent }, vert, frag, ...extra })); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 6; scene.add(m); return m; };
  const pluie = quad(2600, `varying vec2 vU; varying float vA; void main(){ gl_FragColor=vec4((ambiance(vec3(0.,1.,0.))*2.4+jourSoleil()*.12)*1.,vA*(1.-abs(vU.x))*(1.-vU.y*vU.y)); }`,
    `attribute vec4 aR; varying vec2 vU; varying float vA; uniform vec3 uVent; void main(){ vec3 B=vec3(70.,46.,70.); vec3 v=vec3(6.,-46.,3.); vec3 p=aR.xyz*B+v*uTemps*(.85+.3*aR.w); p=mod(p-cameraPosition,B)-B*.5; float d=length(p); vec3 dir=normalize(v-uVent*.55); vec3 s=normalize(cross(dir,p)); vec3 w=p+cameraPosition+s*position.x*(.010+.0009*d)+dir*position.y*(.7+length(uVent)*.007); vU=position.xy; vA=.30*uOrage*step(aR.w,uOrage)*smoothstep(1.5,7.,d)*(1.-smoothstep(24.,35.,d))*step(0.,w.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`);
  const petales = quad(900, `varying vec2 vU; varying float vA; varying vec3 vC; void main(){ float r=length(vU*vec2(1.,1.5)); if(r>1.) discard; gl_FragColor=vec4(vC*(.75+.35*vU.x),vA*smoothstep(1.,.8,r)); }`,
    `attribute vec4 aR; varying vec2 vU; varying float vA; varying vec3 vC; void main(){ vec3 B=vec3(90.,50.,90.); vec3 p=aR.xyz*B+vec3(5.,-2.6,3.)*uTemps*(.6+.8*aR.w)+vec3(sin(uTemps*1.3+aR.w*40.),cos(uTemps+aR.x*30.)*.6,cos(uTemps*1.1+aR.y*40.))*1.6; p=mod(p-cameraPosition,B)-B*.5; float d=length(p); vec3 w=p+cameraPosition; float t=uTemps*(2.+aR.w*3.)+aR.x*20.; vec3 e=vec3(cos(t),sin(t*.7)*.6,sin(t)), f=normalize(cross(e,vec3(sin(t*.5),1.,.3))); float s=.13+.10*aR.w; w+=e*position.x*s+f*position.y*s; float z=smoothstep(170.,90.,distance(w.xz,vec2(-228.,-10.))); vU=position.xy; vA=z*smoothstep(1.,5.,d)*(1.-smoothstep(34.,45.,d))*step(0.,w.y); vC=mix(vec3(.8,.32,.42),vec3(1.2,.7,.78),aR.y)*(ambiance(vec3(0.,1.,0.))*2.2+jourSoleil()*.25+lueurs(w,vec3(0.,1.,0.))*.4); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`);
  const braises = quad(420, `varying vec2 vU; varying float vA; void main(){ float r=dot(vU,vU); gl_FragColor=vec4(vec3(5.,1.9,.5)*exp(-r*4.)*vA,0.); }`,
    `attribute vec4 aR; varying vec2 vU; varying float vA; void main(){ vec3 B=vec3(120.,60.,120.); vec3 p=aR.xyz*B+vec3(1.4,1.7,.8)*uTemps*(.4+aR.w)+vec3(sin(uTemps*.7+aR.w*40.),0.,cos(uTemps*.6+aR.y*40.))*3.; p=mod(p-cameraPosition,B)-B*.5; float d=length(p); vec3 w=p+cameraPosition; vA=uNuit*.6*smoothstep(3.,12.,d)*(1.-smoothstep(44.,60.,d))*(.5+.5*sin(uTemps*3.+aR.x*50.))*step(0.,w.y)*smoothstep(70.,20.,w.y); vec4 q=viewMatrix*vec4(w,1.); q.xy+=position.xy*(.10+.10*aR.z); vU=position.xy; gl_Position=projectionMatrix*q; }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // grues : deux ailes qui battent, en formation
  { const n = 54, g = new THREE.InstancedBufferGeometry, a = new Float32Array(n * 4), r = graine(3); for (let i = 0; i < n; i++) { const k = i % 9, v = i / 9 | 0; a.set([v, k, r(), r()], i * 4); }
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1.5, 0, 0, -1.1, 1.5, 0, .1, 3.3, 0, -.6, 0, 0, 1.5, 0, 0, -1.1, -1.5, 0, .1, -3.3, 0, -.6], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 4, 6, 5, 6, 7, 5]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, matiere({ side: THREE.DoubleSide, vert: `attribute vec4 aR; varying vec3 vP; varying float vS; void main(){ float v=aR.x; vec2 C=v<1.?vec2(0.,150.):v<2.?vec2(-220.,0.):v<3.?vec2(220.,80.):v<4.?vec2(-100.,-200.):v<5.?vec2(120.,-150.):vec2(40.,0.); float R=70.+v*22.; float a=uTemps*(9./R)*(mod(v,2.)<1.?1.:-1.)+v*1.7; float sg=mod(v,2.)<1.?1.:-1.; float k=aR.y; float rang=ceil(k*.5), cote=mod(k,2.)<1.?1.:-1.; vec3 o=vec3(C.x+cos(a)*R,46.+v*13.+sin(a*2.)*7.,C.y+sin(a)*R); vec3 f=vec3(-sin(a),0.,cos(a))*sg, l=vec3(f.z,0.,-f.x); o+=-f*rang*3.+l*cote*rang*2.7+vec3(0.,aR.z*2.,0.); float b=sin(uTemps*5.5+aR.w*6.+k*.5); vec3 q=position; q.y+=b*pow(abs(q.x),1.3)*.42; vec3 w=o+(l*q.x+vec3(0.,q.y,0.)+f*q.z)*.55; vP=w; vS=abs(position.x); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, frag: `varying vec3 vP; varying float vS; void main(){ vec3 c=mix(vec3(.85,.87,.92),vec3(.05,.05,.07),smoothstep(2.,2.6,vS)); gl_FragColor=vec4(brume(c*(ambiance(vec3(0.,1.,0.))*1.9+jourSoleil()*.3),vP),1.); }` })); m.frustumCulled = false; m.layers.set(1); scene.add(m); }
  const neige = quad(1800, `varying vec2 vU; varying float vA; void main(){ gl_FragColor=vec4((ambiance(vec3(0.,1.,0.))+jourSoleil()*.3),vA*smoothstep(1.,.2,length(vU))); }`,
    `attribute vec4 aR; varying vec2 vU; varying float vA; void main(){ vec3 B=vec3(44.,30.,44.); vec3 p=aR.xyz*B+vec3(2.5,-2.4,1.2)*uTemps*(.6+.7*aR.w)+vec3(sin(uTemps*.9+aR.w*40.),0.,cos(uTemps*.7+aR.y*40.)); p=mod(p-cameraPosition,B)-B*.5; float d=length(p); vA=uNeige*smoothstep(.8,3.,d)*(1.-smoothstep(16.,22.,d))*.9; vec4 q=viewMatrix*vec4(p+cameraPosition,1.); q.xy+=position.xy*(.035+.04*aR.z); vU=position.xy; gl_Position=projectionMatrix*q; }`);
  return { maj() { pluie.visible = U.uOrage.value > .02; braises.visible = U.uNuit.value > .02; neige.visible = U.uNeige.value > .02; } };
}
export const AIR = { uVent: { value: new THREE.Vector3() } };
