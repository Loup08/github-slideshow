/* BAGARRE GÉNÉRALE — scène : sol, eau, ombres, particules, rubans, marques au sol, jauges, caméras. */
import { T, LUM, OMBRE_ZONE, GLSL_FIN, GLSL_TON, GLSL_OMB, charger, decouper, Perso } from './moteur.js';
const V3 = T.Vector3, C = (h) => { const c = new T.Color(); c.setHex(parseInt(h.slice(1), 16), T.LinearSRGBColorSpace); return new T.Color(c.r ** 2.2, c.g ** 2.2, c.b ** 2.2); };
/* ambiance de chaque arène : soleil, ciel, terre, brume, eau (0 eau, 1 épais, 2 vide, 3 glace) */
const AMB = {
  marche: { page: '#f1dfb6', sol: [.5, .8, .42], solC: '#fff0d2', f: 2.1, ciel: '#bcd6ff', terre: '#8a7a62', brume: '#cfe8fa', bord: '#94ac68', eau: ['#1f6d74', '#4fb5ac', '#e9fff8'], te: 0, haut: '#7db7ea' },
  cuisine: { page: '#f4d3a4', sol: [-.45, .85, .35], solC: '#fff1da', f: 2.0, ciel: '#fff0e2', terre: '#94664e', brume: '#ffe3c2', bord: '#bd7f42', eau: ['#4a2413', '#7a4323', '#c08a5c'], te: 1, haut: '#f7c59a' },
  toits: { page: '#1f2850', jour: .74, sol: [.4, .75, -.45], solC: '#e6ebff', f: 1.45, ciel: '#a4b6ee', terre: '#4b4a70', brume: '#27325f', bord: '#506698', eau: ['#0b1026', '#161f44', '#ffd070'], te: 2, haut: '#0e1436' },
  plage: { page: '#f8dfa6', sol: [.35, .88, .3], solC: '#fff2d0', f: 2.25, ciel: '#c2e4ff', terre: '#b59a6a', brume: '#d8f1fb', bord: '#fbdca0', eau: ['#0f7fa8', '#46cfd0', '#ffffff'], te: 0, haut: '#6cc4f0' },
  foire: { page: '#4b3176', jour: .92, sol: [-.4, .7, .5], solC: '#ffe8f0', f: 1.75, ciel: '#d8c4f8', terre: '#6a4a70', brume: '#6d4a94', bord: '#7250a2', eau: ['#a3123f', '#f0447a', '#ffd9e4'], te: 1, haut: '#33215e' },
  ski: { page: '#dbe7f0', sol: [-.5, .7, .4], solC: '#fff3dc', f: 1.7, ciel: '#c9e2ff', terre: '#8fa6c4', brume: '#e6f1fb', bord: '#f0f8ff', eau: ['#6fb2d8', '#a9dcf0', '#ffffff'], te: 3, haut: '#9cc8ee' },
  volcan: { page: '#c98a83', sol: [-.45, .8, .4], solC: '#ffe8cc', f: 2.05, ciel: '#ecc8dc', terre: '#7a566a', brume: '#a8708c', bord: '#6a4a5c', eau: ['#7a1408', '#ff5a10', '#ffe27a'], te: 4, haut: '#5a3a72' },
  metro: { page: '#c9ccd0', sol: [.35, .9, .3], solC: '#fff3d8', f: 1.9, ciel: '#dce8ff', terre: '#8a8478', brume: '#c4d0de', bord: '#a8b2c0', eau: ['#2a2830', '#4a4650', '#cfd6e2'], te: 5, haut: '#6a86b8' },
  versailles: { page: '#ecdfae', sol: [.5, .8, .4], solC: '#fff2cc', f: 2.15, ciel: '#c4dcff', terre: '#8f9a62', brume: '#dcecfa', bord: '#7cbc54', eau: ['#1c7fb8', '#5ccbe8', '#ffffff'], te: 0, haut: '#62b0f2' },
  lune: { page: '#2c2563', sol: [-.5, .75, .45], solC: '#fff4d8', f: 2.0, ciel: '#b8b0ff', terre: '#a8803a', brume: '#3a2f78', bord: '#ffe49a', eau: ['#e08a12', '#ffc23a', '#fff0a8'], te: 1, haut: '#120c3a' },
};
const VSOL = `varying vec3 vW; varying vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vU=vec2(w.x/30.+.5,.5-w.z/44.); gl_Position=projectionMatrix*viewMatrix*w; }`;
const BR = `float h_(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y); }`;

/* en combat, la peinture s'arrête en coups de brosse et laisse le papier nu tout autour */
const PAGE = `uniform vec3 uPage; uniform float uPlie; float page_(vec2 p){ float w=fwidth(p.x)+fwidth(p.y)+.02; if(uPlie<.5||(abs(p.x)<15.&&abs(p.y)<24.)) return 0.; float a=abs(p.x)-18.6-1.7*n_(vec2(p.x*.05+sign(p.x)*7.,p.y*.42))-1.5*n_(vec2(sign(p.x)*3.+p.x*.12,p.y*3.1)); float b=abs(p.y)-28.-2.*n_(vec2(p.x*.42,p.y*.05))-1.6*n_(vec2(p.x*3.1,p.y*.12)); return smoothstep(-w,w,max(a,b)); }`;

export class Scene {
  constructor(canvas, q = 2) {
    this.q = q; this.canvas = canvas; const r = (this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false; r.debug.checkShaderErrors = !!globalThis.DEBUG;
    this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, .5, 260); this.sOmb = new T.Scene(); this.camO = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.rtO = new T.WebGLRenderTarget(1024, 1448, { depthBuffer: false }); LUM.uOmb.value = this.rtO.texture; this.t = 0; this.secousse = 0;
    this.persos = new Set(); this.res = [1, 1]; this.dpr = 1; this.ciel(); this.lots(); this.vues();
  }
  ciel() { const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, ...LUM }, vertexShader: `varying vec3 v; void main(){ v=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`, fragmentShader: `precision highp float; varying vec3 v; uniform vec3 a,b; ${GLSL_FIN} void main(){ float y=normalize(v).y; gl_FragColor=vec4(ton_(mix(uBrume,a,smoothstep(-.02,.5,y))),1.); }` }); this.mCiel = m; const o = new T.Mesh(new T.SphereGeometry(100, 24, 16), m); o.frustumCulled = false; o.renderOrder = -10; this.s.add(o); }
  taille(w, h, dpr) { this.res = [w, h]; this.dpr = dpr; LUM.uTrait.value.y = 3 / h; LUM.uGr.value.set(1 / 256 / Math.max(1, dpr * .75), .035, 1 / dpr); this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cadres = {}; this.cadrer(true); }

  /* ---------- arène */
  async arene(nom) {
    const [h, tx] = await Promise.all([charger(`arenes/${nom}.bin`), new T.TextureLoader().loadAsync(`arenes/${nom}.webp`)]); const A = AMB[nom]; this.nomA = nom;
    if (this.gA) { this.s.remove(this.gA); this.decor.jeter(); this.tx?.dispose(); this.persos.delete(this.decor); }
    this.uPage ||= { value: new T.Color() }; this.uPlie ||= { value: 1 }; this.soleil(); LUM.uSolC.value.copy(C(A.solC)).multiplyScalar(A.f); LUM.uCiel.value.copy(C(A.ciel)).multiplyScalar(1.05); LUM.uTerre.value.copy(C(A.terre)).multiplyScalar(.95); LUM.uBrume.value.copy(C(A.brume)); this.mCiel.uniforms.a.value.copy(C(A.haut));
    LUM.uOmbF.value = 1; LUM.uJour.value = A.jour || 1; tx.minFilter = T.LinearMipmapLinearFilter; tx.anisotropy = 4; tx.colorSpace = T.NoColorSpace; this.tx = tx;
    const g = (this.gA = new T.Group());
    const ms = new T.ShaderMaterial({ uniforms: { tx: { value: tx }, bord: { value: C(A.bord) }, uPage: this.uPage, uPlie: this.uPlie, pose: this.uPose ||= { value: new T.Vector4(0, 0, 0, 0) }, zone: this.uZone ||= { value: new T.Vector4(0, 0, 0, 0) }, ...LUM }, vertexShader: VSOL, fragmentShader: `precision highp float; varying vec3 vW; varying vec2 vU; uniform sampler2D tx; uniform vec3 bord,uSolC,uCiel,uTerre; uniform float uJour; uniform vec4 pose,zone; ${GLSL_FIN} ${GLSL_TON} ${GLSL_OMB} ${BR} ${PAGE}
      void main(){ vec3 c=texture2D(tx,vU).rgb; c=c*c; vec2 q=abs(vU-.5); float fr=fwidth(vW.x)+fwidth(vW.z)+.03; if(q.x>.42||q.y>.44){ q+=vec2(.028*n_(vec2(vW.x*.1,vW.z*.6))+.03*n_(vec2(vW.x*.2+5.,vW.z*3.7)),.018*n_(vec2(vW.x*.6,vW.z*.1))+.018*n_(vec2(vW.x*3.7,vW.z*.2))); float r=max((q.x-.494)*30.,(q.y-.496)*44.); c=mix(c,bord*.86,smoothstep(-fr,fr,r)); } vec3 L=c*mix(nuit_()*1.12,jour_(),smoothstep(.62,.72,ombre_(vW)));
      if(pose.w>0.){ float z=vW.z*pose.z; float ok=step(1.5,z); if(pose.x>.5&&vW.x<0.) ok=max(ok,step(-6.5,z)*step(z,-1.4)); if(pose.y>.5&&vW.x>0.) ok=max(ok,step(-6.5,z)*step(z,-1.4)); ok*=step(abs(vW.x),9.)*step(abs(z),16.); float inn=step(abs(vW.x),9.)*step(abs(z),16.); vec2 gr=abs(fract(vW.xz)-.5); float li=smoothstep(.46,.5,max(gr.x,gr.y)); L=mix(L,L*vec3(.55,.18,.16)+vec3(.12,.0,.0),(1.-ok)*inn*.62*pose.w); L+=ok*li*vec3(.10,.14,.2)*pose.w; }
      float b=max(smoothstep(uBrumeD.x,uBrumeD.y,length(cameraPosition-vW)),.85*(1.-uPlie)*smoothstep(15.,48.,abs(vW.x))); gl_FragColor=vec4(ton_(mix(mix(L,uBrume,b),uPage,page_(vW.xz))),1.); }` });
    for (const s of [1, -1]) { const o = new T.Mesh(new T.PlaneGeometry(200, 98.9).rotateX(-Math.PI / 2), ms); o.position.set(0, 0, s * (1.1 + 49.45)); g.add(o); }
    const me = new T.ShaderMaterial({ uniforms: { a: { value: C(A.eau[0]) }, b: { value: C(A.eau[1]) }, c: { value: C(A.eau[2]) }, uPage: this.uPage, uPlie: this.uPlie, ...LUM }, vertexShader: VSOL, fragmentShader: `precision highp float; varying vec3 vW; uniform vec3 a,b,c,uSol,uSolC,uCiel,uTerre; uniform float uT,uJour; ${GLSL_FIN} ${GLSL_TON} ${GLSL_OMB} ${BR} ${PAGE}
      void main(){ vec2 p=vW.xz; float bz=1.1-abs(p.y); vec3 L; float sh=ombre_(vW+vec3(0,0,.0));
      vec3 E=vec3(.03,.02,.06); float am=n_(p*vec2(1.7,.9)+vec2(3.,0.)); // am : irrégularité du trait
      ${[`float v=p.y*3.1+.55*sin(p.x*1.15+uT*.9)+.35*sin(p.x*2.7-uT*.6); float cr=abs(fract(v)-.5); float tr=step(.52,n_(vec2(p.x*.75-uT*.55,floor(v)*7.3))); L=mix(a,b,smoothstep(.45,.5,n_(p*vec2(.7,1.3)+vec2(uT*.3,0.)))); L=mix(L,c,tr*smoothstep(.07,.035,cr)); float e=.16+.07*sin(p.x*2.3+uT*1.2)+.06*sin(p.x*5.1-uT); L=mix(L,c,smoothstep(e+.02,e,bz)); L=mix(L,a*.55,smoothstep(.03,.0,abs(bz-e-.05))*.7);`,
        `float n=n_(p*vec2(.9,1.6)+vec2(uT*.2,0.)+n_(p+uT*.07)); L=mix(a,b,step(.5,n)); L=mix(L,c,smoothstep(.035,.0,abs(n-.66))); float e=.14+.12*n_(vec2(p.x*1.8,uT*.2)); L=mix(L,c,smoothstep(e+.02,e,bz));`,
        `L=a; float vo=floor((p.y+1.1)/1.1); float d=vo<.5?1.:-1.; vec2 q=vec2(p.x*.55-uT*1.5*d+vo*3.3,p.y); float id=floor(q.x); float x=fract(q.x)-.5; float on=step(.45,h_(vec2(id,vo))); float z=p.y+.55-1.1*vo; float ph=step(length(vec2(x*1.7,abs(z)-.15)),.075); L=mix(L,b*1.6,on*step(abs(x),.24)*step(abs(z),.28)); L=mix(L,d>0.?vec3(1.,.86,.45):vec3(.9,.14,.1),on*ph); L=mix(L,vec3(.75,.7,.55),step(.5,fract(p.x*.8))*step(abs(p.y),.03));`,
        `float n=n_(p*vec2(.8,1.5)); L=mix(a,b,step(.42,n)); float cr=abs(n_(p*1.3+3.)-.5); L=mix(L,a*.55,smoothstep(.02,.006,cr)*.8); L=mix(L,c,smoothstep(.03,.0,abs(fract((p.x+p.y*2.)*.35)-.5)-.02)*step(.6,n_(p*.9+8.))); float e=.2+.16*n_(vec2(p.x*2.,1.)); L=mix(L,c,smoothstep(e+.02,e,bz));`,
        `float n=n_(p*vec2(.9,1.5)+vec2(uT*.28,0.)+1.3*n_(p*.8-uT*.09)); L=mix(a,b,step(.42,n)); L=mix(L,c,step(.68,n)); L=mix(L,E+a*.2,smoothstep(.02,.0,abs(n-.42))); float e=.14+.12*n_(vec2(p.x*1.6,uT*.25)); L=mix(L,c,smoothstep(e+.02,e,bz));`,
        `L=mix(a,b,step(.6,n_(p*6.))); float tr=step(.5,fract(p.x*1.7+.06*sin(p.y*9.))); L=mix(L,vec3(.24,.13,.09),tr*step(abs(p.y),.98)); float r1=min(abs(abs(p.y)-.28),abs(abs(p.y)-.86)); L=mix(L,E,step(r1,.085)); L=mix(L,c,step(r1,.045));`][A.te]}
      L*=mix(nuit_()*1.15,jour_(),smoothstep(.62,.72,sh)); L=mix(L,uBrume,.85*(1.-uPlie)*smoothstep(15.,48.,abs(p.x))); gl_FragColor=vec4(ton_(mix(L,uPage,page_(p))),1.); }` });
    const eau = new T.Mesh(new T.PlaneGeometry(200, 4.4).rotateX(-Math.PI / 2), me); eau.position.y = [-.3, -.3, -.9, -.16, -.26, -.42][A.te]; g.add(eau);
    this.decor = new Perso(h, 0, { recoit: true, coul: [.5, .5, .5] }); this.decor.anim.t = 0; g.add(this.decor.mesh); this.s.add(g); return g;
  }

  /* en combat le soleil de l'arène ; de près, une lumière de face et des hachures */
  soleil(pres = false) { if (!this.nomA) return; LUM.uSol.value.set(...(pres ? [-.42, .62, .7] : AMB[this.nomA].sol)).normalize(); LUM.uHach.value = pres ? .42 : 0; this.uPage.value.copy(C(AMB[this.nomA].page)); this.uPlie.value = pres ? 0 : 1; }

  /* ---------- lots : une seule passe chacun, quel que soit le nombre d'effets */
  lots() {
    const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    const lot = (n, at, vs, fs, o = {}) => { const g = quad(), d = {}; for (const [k, s] of Object.entries(at)) { d[k] = new Float32Array(n * s); const a = new T.InstancedBufferAttribute(d[k], s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } const m = new T.ShaderMaterial({ uniforms: { ...LUM, ...o.u }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: o.dt !== false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide, polygonOffset: !!o.po, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); const e = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = o.ro || 5; this.s.add(e); return { g, d, n, max: n, e, fin(k) { g.instanceCount = k; e.visible = k > 0; if (k) for (const a of Object.keys(at)) { const b = g.attributes[a]; b.clearUpdateRanges(); b.addUpdateRange(0, k * at[a]); b.needsUpdate = true; } } }; };
    // particules : planche de 4x5 dessins
    this.PMAX = this.q > 1 ? 1400 : 700; this.part = []; this.lP = lot(this.PMAX, { a: 4, b: 4, c: 2 }, `attribute vec4 a,b; attribute vec2 c; varying vec2 vU; varying vec4 vC; varying float vA; void main(){ vU=(vec2(mod(c.x,4.),4.-floor(c.x/4.))+position.xy*.5+.5)/vec2(4.,5.); vC=b; vA=floor(c.y/100.); float r=mod(c.y,100.)-50.; vec4 v=viewMatrix*vec4(a.xyz,1.); vec2 q=position.xy*a.w; float s=sin(r),k=cos(r); v.xy+=vec2(q.x*k-q.y*s,q.x*s+q.y*k); gl_Position=projectionMatrix*v; }`, `precision highp float; varying vec2 vU; varying vec4 vC; varying float vA; uniform sampler2D tx; void main(){ vec4 t=texture2D(tx,vU); float al=t.a*vC.a; vec3 c=vC.rgb*mix(vec3(1.),t.rgb,1.); gl_FragColor=vec4(c*al,vA>.5?0.:al); }`, { u: { tx: { value: planche() } }, ro: 12 });
    // marques au sol
    this.mq = []; this.lM = lot(200, { a: 4, b: 4, c: 4 }, `attribute vec4 a,b,c; varying vec2 vP; varying vec4 vC,vD; varying float vR; void main(){ vP=position.xy; vC=b; vD=c; vR=a.w; vec4 w=vec4(a.x+position.x*a.w,a.y,a.z+position.y*a.w,1.); gl_Position=projectionMatrix*viewMatrix*w; }`, `precision highp float; varying vec2 vP; varying vec4 vC,vD; varying float vR; uniform float uT; ${BR}
      float b_(float e,float d){ float w=fwidth(d)+.004; return smoothstep(e+w,e-w,d); }
      void main(){ float d=length(vP),k=vD.x,al=0.; vec3 c=vC.rgb; float an=atan(vP.y,vP.x); float w=.10/max(vR*.45,.4); float br=.022*sin(an*5.+vD.y*9.+vR)+.014*sin(an*11.-vR*3.); float e0=.965+br;
      if(k<.5){ float t=w*(.62+.38*sin(an*2.+vR*4.)); al=b_(e0,d)*(1.-b_(e0-t,d)); }
      else if(k<1.5){ al=b_(.94+br,d)*.62; al=max(al,b_(.94+br,d)*(1.-b_(.80+br,d))); }
      else if(k<2.5){ float e=.8+.15*sin(an*4.+vD.y)*sin(an*3.-vD.y); al=b_(e,d)*.8; c=mix(c,vec3(1.),.55*b_(.13,length(vP-vec2(-.3,-.32)*e))); c*=mix(.62,1.,b_(e-.05,d)); }
      else if(k<3.5){ float e=.86+.06*sin(an*7.+vD.y)+.04*sin(an*3.-vD.y+uT*.5); al=b_(e,d)*.97; float n=n_(vP*4.+vec2(uT*.5,-uT*.3)); c=mix(c,c*1.35+.03,step(.58,n)); vec2 q=vP*3.5+vec2(0.,uT*.35); float bu=h_(floor(q)); float r=.12+.16*bu, l=length(fract(q)-.5); c=mix(c,c*1.8+.08,b_(r,l)*step(.6,bu)); c=mix(c,vec3(.03,.02,.05),1.-b_(e-.045,d)); }
      else if(k<4.5){ float n=abs(sin(an*3.+vD.y+n_(vP*3.+vD.y)*3.)); al=b_(.13*(1.-d)+.012,n*d)*step(d,.95); }
      else if(k<5.5){ float t=w*1.1; al=max(b_(e0,d)*(1.-b_(e0-t,d))*step(.34,fract(an*2.5465+uT*.35)),b_(e0,d)*.13); }
      else if(k<6.5){ vec2 q=abs(vP); float m=max(q.x,q.y)+.012*sin(vP.x*9.+vP.y*7.); al=b_(.97,m)*mix(.95,.26,b_(.87,m)); }
      else if(k<7.5){ float n=n_(vP*4.+vec2(0.,uT*2.2))*.6+n_(vP*9.+vec2(0.,uT*3.5))*.4; float f=d+.5*n; al=b_(.98,f); c=mix(vec3(.86,.16,.04),vec3(1.,.55,.06),b_(.78,f)); c=mix(c,vec3(1.,.9,.42),b_(.55,f)); }
      else if(k<8.5){ float n=n_(vP*2.5+vec2(uT*.3,vD.y)); float f=d+.45*n; al=b_(1.05,f)*.42+b_(.72,f)*.22; }
      else { float s=mod(an/6.2832*6.+uT*vD.z,1.); al=b_(.99,d)*(1.-b_(.83,d))*step(.3,s)*step(s,.3+.7*smoothstep(.8,1.,d)+.4); }
      gl_FragColor=vec4(c*clamp(al,0.,1.)*vC.a,clamp(al,0.,1.)*vC.a*(1.-vD.w)); }`, { ro: 2, po: 1 });
    // rubans : éclairs, rayons, ficelles
    this.rb = []; this.lR = lot(260, { a: 4, b: 4, c: 4 }, `attribute vec4 a,b,c; varying vec4 vC; varying vec2 vP; varying float vK; uniform vec2 uEc; void main(){ vK=c.w; vP=position.xy; vC=vec4(floor(c.x)/255.,floor(c.y)/255.,floor(c.z)/255.,b.w); vec4 p0=viewMatrix*vec4(a.xyz,1.),p1=viewMatrix*vec4(b.xyz,1.); vec2 d=normalize(p1.xy/-p1.z-p0.xy/-p0.z+1e-6); vec4 p=mix(p0,p1,position.x*.5+.5); p.xy+=vec2(-d.y,d.x)*position.y*a.w+d*position.x*a.w*.35; gl_Position=projectionMatrix*p; }`, `precision highp float; varying vec4 vC; varying vec2 vP; varying float vK; void main(){ float y=abs(vP.y); float w=fwidth(y)+.02; if(vK<.5){ float g=smoothstep(.62+w,.62-w,y); vec3 c=mix(vC.rgb,vec3(1.),smoothstep(.3+w,.3-w,y)); float al=g*vC.a; gl_FragColor=vec4(c*al,al); } else { float al=smoothstep(1.,1.-w,y)*vC.a; vec3 c=mix(vec3(.10,.08,.14),vC.rgb,smoothstep(.66+w,.66-w,y)); gl_FragColor=vec4(c*al,al); } }`, { ro: 9 });
    // jauges de vie
    this.jg = []; this.lJ = lot(90, { a: 4, b: 4, c: 2 }, `attribute vec4 a,b; attribute vec2 c; varying vec2 vP; varying vec4 vB; varying vec2 vC2; varying float vAs; void main(){ vP=position.xy; vB=b; vC2=c; vec4 v=viewMatrix*vec4(a.xyz,1.); vec4 p=projectionMatrix*v; float H=c.x; vAs=a.w/H; p.xy+=position.xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*vec2(a.w,H); p.z-=.02*p.w; gl_Position=p; }`, `precision highp float; varying vec2 vP; varying vec4 vB; varying vec2 vC2; varying float vAs; void main(){ vec2 q=vec2(vP.x*vAs,vP.y); vec2 d=abs(q)-vec2(vAs,1.); float r=max(d.x,d.y)+.05*sin(vP.x*7.+vB.x*3.); float w=fwidth(vP.y); float al=smoothstep(-.02+w,-.02-w,r); float in_=smoothstep(-.30+w,-.30-w,r); vec3 c=vec3(.10,.08,.14); float x=clamp((q.x+vAs-.3)/(2.*vAs-.6),0.,1.); vec3 e=vB.z<.5?vec3(.20,.47,.86):vB.z<1.5?vec3(.88,.24,.20):vB.z<2.5?vec3(.95,.74,.24):vec3(.62,.42,.80); vec3 f=vec3(.96,.92,.82); f=mix(f,vec3(1.,.72,.35),step(x,vB.y)); f=mix(f,e*(vP.y<-.18?.80:1.),step(x,vB.x)); float t=vC2.y; if(t>0.){ float g=fract(x*t); f=mix(f,vec3(.10,.08,.14),step(min(g,1.-g),.045*t/vAs)*step(.03,x)*step(x,.97)*.8); } c=mix(c,f,in_); gl_FragColor=vec4(c*al,al)*vB.w; }`, { ro: 20, dt: false });
  }
  /* ajoute une particule {x,y,z,vx,vy,vz,t (durée),d (dessin),r0,r1,c:[r,g,b],a,g (gravité),add,rot,vr,fr (frottement),sol} */
  p(o) { if (this.part.length < this.PMAX) { o.v = 0; o.rot ??= Math.random() * 6.28; this.part.push(o); } }
  jet(n, f) { const k = Math.ceil(n * (this.q > 1 ? .6 : .35)); for (let i = 0; i < k; i++) this.p(f(i, k)); }
  marque(o) { o.v = 0; this.mq.push(o); return o; }
  ruban(o) { this.rb.push(o); return o; }
  effets(dt) {
    let k = 0; const P = this.part, { a, b, c } = this.lP.d;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.v += dt; if (p.v >= p.t) { P[i] = P[P.length - 1]; P.pop(); i--; continue; } const fr = Math.exp(-(p.fr || 0) * dt); p.vx = (p.vx || 0) * fr; p.vy = (p.vy || 0) * fr - (p.g || 0) * dt; p.vz = (p.vz || 0) * fr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.sol && p.y < .06) { p.y = .06; p.vy *= -.35; p.vx *= .6; p.vz *= .6; p.vr = (p.vr || 0) * .5; } p.rot += (p.vr || 0) * dt; }
    if (P.length > 1) { const vx = this.cam.position; for (const p of P) p.q = (p.x - vx.x) ** 2 + (p.y - vx.y) ** 2 + (p.z - vx.z) ** 2; P.sort((m, n) => n.q - m.q); }
    for (const p of P) { const u = p.v / p.t, r = p.r0 + ((p.r1 ?? p.r0) - p.r0) * (1 - (1 - u) * (1 - u)); a.set([p.x, p.y, p.z, r], k * 4); const al = (p.a ?? 1) * Math.min(1, u / .08) * (p.net ? Math.min(1, (1 - u) / .15) : 1 - u * u); b.set([p.c[0], p.c[1], p.c[2], al], k * 4); c[k * 2] = p.d || 0; c[k * 2 + 1] = (p.add ? 100 : 0) + 50 + (((p.rot + Math.PI) % 6.2832) - Math.PI); k++; } this.lP.fin(k);
    k = 0; { const { a, b, c } = this.lM.d; this.mq = this.mq.filter((m) => { m.v += dt; return m.t === undefined ? !m.fin : m.v < m.t; }); for (const m of this.mq) { if (k >= 200) break; const u = m.t ? m.v / m.t : 0, e = 1 - (1 - u) ** 3; const r = m.r1 !== undefined ? m.r0 + (m.r1 - m.r0) * e : m.r0 * Math.min(1, .2 + m.v * 5); a.set([m.x, (m.y || .03) + k * .0012, m.z, r], k * 4); b.set([...m.c, (m.a ?? 1) * (m.t ? (m.net ? Math.min(1, (1 - u) * 5) : 1 - u) : 1)], k * 4); c.set([m.k || 0, m.g || 0, m.s || 1, m.add ? 1 : 0], k * 4); k++; } this.lM.fin(k); }
    k = 0; { const { a, b, c } = this.lR.d; for (const r of this.rb) { const pts = r.pts; const w = r.w, al = r.a ?? 1; for (let i = 0; i < pts.length - 1 && k < 260; i++) { a.set([pts[i].x, pts[i].y, pts[i].z, w], k * 4); b.set([pts[i + 1].x, pts[i + 1].y, pts[i + 1].z, al], k * 4); c.set([r.c[0], r.c[1], r.c[2], r.k || 0], k * 4); k++; } } this.rb.length = 0; this.lR.fin(k); }
    k = 0; { const { a, b, c } = this.lJ.d; for (const j of this.jg) { if (k >= 90) break; a.set([j.x, j.y, j.z, j.w], k * 4); b.set([j.f, j.g, j.e, j.a ?? 1], k * 4); c.set([j.h, j.n || 0], k * 2); k++; } this.jg.length = 0; this.lJ.fin(k); }
  }
  /* éclair zébré entre deux points */
  eclair(A, B, c, w = .1, a = 1) { const n = 7, pts = []; for (let i = 0; i <= n; i++) { const f = i / n, j = i && i < n ? .32 : 0; pts.push({ x: A.x + (B.x - A.x) * f + (Math.random() - .5) * j, y: A.y + (B.y - A.y) * f + (Math.random() - .5) * j, z: A.z + (B.z - A.z) * f + (Math.random() - .5) * j }); } this.ruban({ pts, w, c, a, k: 0 }); this.ruban({ pts, w: w * 3.4, c, a: a * .35, k: 0 }); }

  /* ---------- caméras : cadrage exact du terrain entre l'en-tête et les cartes */
  vues() { this.vue = 'classique'; this.cote = 1; this.zone = { h: 60, b: 170, g: 0, d: 0 }; this.cadres = {}; this.tr = 1; this.P = { p: new V3(0, 30, 30), l: new V3(), f: 30, s: 1, x: 0, y: 0 }; this.A = null; this.suivi = null; this.cadrer(true); }
  cadre(v) {
    if (this.cadres[v]) return this.cadres[v]; const [W, H] = this.res, c = this.cote, p = new V3(), l = new V3(); let f = 28; const large = W / H > 1;
    const pts = []; const X = 9.3; for (const x of [-X, X]) for (const z of [-15.4, 15.6]) pts.push([x, 0, z * c]); pts.push([0, 3.4, -14.6 * c]);
    if (v === 'dessus') { p.set(0, 60, 2.2 * c); l.set(0, 0, 0); } else if (v === 'tribune') { if (large) p.set(33 * c, 25, 20 * c); else p.set(13 * c, 19, 31 * c); l.set(0, 0, 0); f = large ? 26 : 34; } else { const t = large ? .72 : .96, d = large ? 46 : 52; p.set(0, d * Math.sin(t), d * Math.cos(t) * c); l.set(0, 0, 0); }
    const k = this.cam.clone(); k.fov = f; k.aspect = W / H; k.position.copy(p); k.up.set(0, 1, 0); if (v === 'dessus') k.up.set(0, 0, -c); k.lookAt(l); k.updateProjectionMatrix(); k.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of pts) { const e = new V3(...q).project(k); x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); y0 = Math.min(y0, e.y); y1 = Math.max(y1, e.y); }
    const z = this.zone, gx0 = -1 + 2 * z.g / W, gx1 = 1 - 2 * z.d / W, gy0 = -1 + 2 * z.b / H, gy1 = 1 - 2 * z.h / H, s = Math.min((gx1 - gx0) / (x1 - x0), (gy1 - gy0) / (y1 - y0));
    return (this.cadres[v] = { p, l, f, s, x: (gx0 + gx1) / 2 - s * (x0 + x1) / 2, y: (gy0 + gy1) / 2 - s * (y0 + y1) / 2, d: v === 'dessus' ? 1 : 0 });
  }
  cadrer(net) { if (!this.P) return; if (net) { if (this.vue !== 'libre' && this.vue !== 'epaule') this.applique(this.cadre(this.vue)); this.tr = 1; } }
  passe(v, duree = .9) { this.vue = v; this.A = { p: this.P.p.clone(), l: this.P.l.clone(), f: this.P.f, s: this.P.s, x: this.P.x, y: this.P.y, d: this.P.d || 0 }; this.tr = 0; this.trD = duree; }
  applique(q) { const P = this.P; P.p.copy(q.p); P.l.copy(q.l); P.f = q.f; P.s = q.s; P.x = q.x; P.y = q.y; P.d = q.d || 0; }
  /* prépare tous les programmes pendant l'écran de chargement : pas d'à-coup au premier effet */
  chauffe() { const L = [this.lP, this.lM, this.lR, this.lJ]; for (const l of L) l.e.visible = true; this.r.compile(this.s, this.cam); for (const l of L) l.e.visible = false; }
  camera(dt) {
    const P = this.P; let q;
    if (this.vue === 'libre') q = this.libre; else if (this.vue === 'epaule') { const s = this.suivi; const c = this.cote; if (s) { this.sv ||= { p: s.p.clone(), d: s.d.clone() }; const k = 1 - Math.exp(-4 * dt), k2 = 1 - Math.exp(-1.6 * dt); this.sv.p.lerp(s.p, k); this.sv.d.lerp(s.d, k2); if (this.sv.d.length() < .2) this.sv.d.set(0, 0, -c); const d = this.sv.d.clone().normalize(); q = { p: this.sv.p.clone().addScaledVector(d, -7).add(new V3(0, 5.2, 0)), l: this.sv.p.clone().addScaledVector(d, 4.5).add(new V3(0, .6, 0)), f: 46, s: 1, x: 0, y: .12, d: 0 }; } else { this.sv = null; q = { p: new V3(0, 10.5, 12 * c), l: new V3(0, 0, -2 * c), f: 50, s: 1, x: 0, y: .12, d: 0 }; } } else q = this.cadre(this.vue);
    if (this.tr < 1) { this.tr = Math.min(1, this.tr + dt / this.trD); const u = this.tr, k = u * u * u * (u * (6 * u - 15) + 10), A = this.A; P.p.lerpVectors(A.p, q.p, k); P.l.lerpVectors(A.l, q.l, k); for (const n of ['f', 's', 'x', 'y']) P[n] = A[n] + (q[n] - A[n]) * k; P.d = A.d + ((q.d || 0) - A.d) * k; } else this.applique(q);
    const c = this.cam; c.position.copy(P.p); c.fov = P.f; c.up.set(0, 1, 0).lerp(new V3(0, 0, -this.cote), P.d).normalize(); c.lookAt(P.l);
    if (this.tremble === false) this.secousse = 0; if (this.secousse > .001) { const s = this.secousse * .22; c.position.x += Math.sin(this.t * 71) * s; c.position.y += Math.sin(this.t * 83 + 1) * s; this.secousse *= Math.exp(-7 * dt); }
    this.zv = (this.zv || 0) - (190 * (this.zo || 0) + 17 * (this.zv || 0)) * dt; this.zo = this.tremble === false ? 0 : (this.zo || 0) + this.zv * dt; if (this.zo) P.s *= 1 + this.zo;
    c.updateProjectionMatrix(); const e = c.projectionMatrix.elements; for (let i = 0; i < 4; i++) { e[i * 4] = e[i * 4] * P.s + P.x * e[i * 4 + 3]; e[i * 4 + 1] = e[i * 4 + 1] * P.s + P.y * e[i * 4 + 3]; } c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
    const d = P.p.length(); LUM.uBrumeD.value.set(d + 16, d + 75);
  }
  sol(px, py) { const [W, H] = this.res; const o = new V3(px / W * 2 - 1, 1 - py / H * 2, -1).unproject(this.cam), d = new V3(px / W * 2 - 1, 1 - py / H * 2, .5).unproject(this.cam).sub(o).normalize(); if (d.y > -.01) return null; const k = -o.y / d.y; return { x: o.x + d.x * k, z: o.z + d.z * k }; }
  ecran(v) { const e = v.clone().project(this.cam); return { x: (e.x * .5 + .5) * this.res[0], y: (.5 - e.y * .5) * this.res[1], dv: e.z < 1 }; }

  rendu(dt) {
    this.t += dt; LUM.uT.value = this.t; if (this.decor && this.decor.mesh.visible) { this.decor.anim.avance(dt); this.decor.maj(); } this.camera(dt); this.effets(dt); const r = this.r;
    this.im = (this.im || 0) + 1; if (this.q > 1 || this.im % 2) this.ombres(r);
    r.setRenderTarget(null); r.setClearColor(0, 1); r.clear(); r.render(this.s, this.cam);
  }
  ombres(r) {
    r.setRenderTarget(this.rtO); r.setClearColor(0, 1); r.clear(); // ombres projetées du soleil, à plat, dans une petite carte lissée
    const l = []; if (this.gA) this.s.traverseVisible((o) => { if (o.userData.ombre) { l.push(o, o.material); o.material = o.userData.ombre; o.layers.enable(3); } }); if (l.length) { const c = this.cam, m = c.layers.mask; c.layers.set(3); r.render(this.s, c); c.layers.mask = m; for (let i = 0; i < l.length; i += 2) l[i].material = l[i + 1]; }
  }
}

/* dessins des particules, tracés à la plume une fois pour toutes : aplat blanc (il prend la couleur de l'effet) et contour presque noir */
function planche() {
  const S = 128, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S * 5; const x = cv.getContext('2d'); let g = 5; const al = () => ((g = g * 16807 % 2147483647) / 2147483647);
  const encre = (P, { w = 7, ombre } = {}) => { x.lineJoin = 'round'; x.fillStyle = '#fff'; x.fill(P); if (ombre) { x.save(); x.clip(P); x.fillStyle = 'rgba(70,60,95,.34)'; x.fill(ombre); x.restore(); } x.strokeStyle = '#1c1526'; x.lineWidth = w; x.stroke(P); };
  const C2 = (...l) => { const p = new Path2D(); for (const [a, b, r] of l) { p.moveTo(a + r, b); p.arc(a, b, r, 0, 7); } return p; };
  const D = [
    () => { const P = new Path2D(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, r = 50 + al() * 5; P.lineTo(Math.cos(a) * r, Math.sin(a) * r); } P.closePath(); x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 6; x.fill(P); x.stroke(P); }, // 0 pastille
    () => { const B = [[-20, 10, 27], [20, 12, 27], [0, -14, 30], [-30, -10, 17], [30, -8, 18]]; x.fillStyle = '#1c1526'; x.fill(C2(...B.map(([a, b, r]) => [a, b, r + 5.5]))); x.fillStyle = '#fff'; x.fill(C2(...B)); x.save(); x.clip(C2(...B)); x.fillStyle = 'rgba(110,100,140,.34)'; x.fill(C2([-10, 46, 34], [30, 42, 30])); x.restore(); x.strokeStyle = '#1c1526'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.arc(-4, -10, 15, 3.5, 5.2); x.stroke(); x.beginPath(); x.arc(20, 12, 13, 5.3, 6.9); x.stroke(); }, // 1 nuage de poussière
    () => { const P = new Path2D(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 25 : 53, a = i * Math.PI / 5 - 1.52; P.lineTo(Math.cos(a) * r * (.94 + al() * .1), Math.sin(a) * r * (.94 + al() * .1)); } P.closePath(); encre(P); }, // 2 étoile
    () => { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { x.lineWidth = 6 + i * 2; x.beginPath(); x.arc(0, 0, 50, i * 2.1 + .1, i * 2.1 + 1.85); x.stroke(); } }, // 3 anneau brisé
    () => { const P = new Path2D(); P.moveTo(0, -57); P.quadraticCurveTo(8, -9, 55, 0); P.quadraticCurveTo(8, 9, 0, 57); P.quadraticCurveTo(-8, 9, -55, 0); P.quadraticCurveTo(-8, -9, 0, -57); x.fillStyle = '#fff'; x.fill(P); }, // 4 éclat
    () => { const P = new Path2D(); P.moveTo(0, 48); P.bezierCurveTo(-78, -8, -36, -60, 0, -22); P.bezierCurveTo(36, -60, 78, -8, 0, 48); encre(P); }, // 5 cœur
    () => { const P = new Path2D(); P.ellipse(-24, 34, 19, 14, -.3, 0, 7); P.moveTo(48, 24); P.ellipse(30, 24, 19, 14, -.3, 0, 7); x.strokeStyle = '#1c1526'; x.lineWidth = 20; x.lineJoin = 'round'; const T_ = new Path2D(); T_.moveTo(-10, 32); T_.lineTo(-10, -38); T_.lineTo(44, -48); T_.lineTo(44, 22); x.stroke(T_); x.lineWidth = 11; x.stroke(P); x.strokeStyle = x.fillStyle = '#fff'; x.fill(P); x.lineWidth = 9; x.stroke(T_); }, // 6 note
    () => { const P = new Path2D(); P.moveTo(0, 54); P.bezierCurveTo(-54, 44, -34, -8, -8, -56); P.bezierCurveTo(-4, -22, 22, -24, 18, -44); P.bezierCurveTo(54, 6, 42, 48, 0, 54); const I = new Path2D(); I.rect(-64, -64, 128, 128); I.moveTo(0, 48); I.bezierCurveTo(-26, 40, -16, 12, 0, -8); I.bezierCurveTo(22, 14, 24, 40, 0, 48); x.fillStyle = '#fff'; x.fill(P); x.save(); x.clip(P); x.fillStyle = 'rgba(150,20,10,.38)'; x.fill(I, 'evenodd'); x.restore(); x.strokeStyle = '#1c1526'; x.lineWidth = 5; x.stroke(P); }, // 7 flamme
    () => { x.strokeStyle = '#fff'; x.lineWidth = 8; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -52); x.moveTo(0, -32); x.lineTo(14, -45); x.moveTo(0, -32); x.lineTo(-14, -45); x.stroke(); x.restore(); } }, // 8 flocon
    () => { x.rotate(.5); const P = new Path2D(); P.moveTo(0, 50); P.bezierCurveTo(-27, 20, -23, -38, 0, -54); P.bezierCurveTo(23, -38, 27, 20, 0, 50); encre(P, { w: 5 }); x.lineWidth = 4; x.beginPath(); x.moveTo(0, 60); x.lineTo(0, -36); x.moveTo(12, 14); x.lineTo(2, 24); x.moveTo(-14, 0); x.lineTo(-2, 10); x.stroke(); }, // 9 plume
    () => { const P = new Path2D(); P.moveTo(0, -54); P.bezierCurveTo(10, -20, 36, 0, 33, 22); P.arc(0, 20, 33, 0, Math.PI); P.bezierCurveTo(-36, 0, -10, -20, 0, -54); encre(P, { w: 6 }); }, // 10 goutte
    () => { const P = new Path2D(), O = new Path2D(); for (const [a, b] of [[-34, -30], [22, -42], [44, 6], [16, 40], [-38, 28]]) P.lineTo(a, b); P.closePath(); for (const [a, b] of [[48, 4], [16, 46], [-42, 32], [-4, 6]]) O.lineTo(a, b); encre(P, { ombre: O }); }, // 11 caillou
    () => { x.lineJoin = 'round'; const P = new Path2D(); P.moveTo(-15, -52); P.lineTo(17, -54); P.lineTo(9, 14); P.lineTo(-7, 14); P.closePath(); P.moveTo(13, 38); P.arc(1, 38, 13, 0, 7); encre(P, { w: 9 }); }, // 12 alerte
    () => { const P = new Path2D(); [[-16, -46], [17, -48], [16, -17], [46, -16], [48, 15], [17, 16], [16, 47], [-17, 46], [-16, 17], [-47, 16], [-46, -17], [-17, -16]].forEach((q) => P.lineTo(...q)); P.closePath(); encre(P); }, // 13 croix
    () => { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 1; i < 44; i++) { const f = (k) => [Math.cos(k * .34) * (4 + k * 1.1), Math.sin(k * .34) * (4 + k * 1.1)]; x.lineWidth = 4 + i * .22; x.beginPath(); x.moveTo(...f(i - 1)); x.lineTo(...f(i)); x.stroke(); } }, // 14 spirale
    () => { const P = new Path2D(); [[-34, -18], [30, -24], [36, 16], [-29, 21]].forEach((q) => P.lineTo(...q)); P.closePath(); x.fillStyle = '#fff'; x.fill(P); }, // 15 confetti
    () => { const P = new Path2D(), I = new Path2D(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, k = al(), r = i % 2 ? 25 + k * 6 : 42 + k * 17; P.lineTo(Math.cos(a) * r, Math.sin(a) * r); I.lineTo(Math.cos(a) * (i % 2 ? 13 : 24 + k * 7), Math.sin(a) * (i % 2 ? 13 : 24 + k * 7)); } P.closePath(); I.closePath(); x.lineJoin = 'round'; x.strokeStyle = '#1c1526'; x.lineWidth = 6; x.stroke(P); x.fillStyle = '#d9d2c8'; x.fill(P); x.fillStyle = '#fff'; x.fill(I); }, // 16 choc
    () => { const P = new Path2D(); P.moveTo(-60, 0); P.quadraticCurveTo(0, -9, 58, -3); P.lineTo(58, 3); P.quadraticCurveTo(0, 9, -60, 0); x.fillStyle = '#1c1526'; x.fill(P); }, // 17 trait de vitesse
  ];
  D.forEach((f, i) => { x.save(); x.beginPath(); x.rect(i % 4 * S, (i / 4 | 0) * S, S, S); x.clip(); x.translate(i % 4 * S + S / 2, (i / 4 | 0) * S + S / 2); f(); x.restore(); }); const t = new T.CanvasTexture(cv); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = false; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t;
}
let obj = null; export async function objets() { if (!obj) { const L = await Promise.all(['', 2, 3].map((n) => charger(`modeles/objets${n}.bin`))); obj = Object.assign({}, ...L.map(decouper)); } return obj; }
