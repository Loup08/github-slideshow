/* BAGARRE GÉNÉRALE — scène : sol, eau, ombres, particules, rubans, marques au sol, jauges, caméras. */
import { T, LUM, OMBRE_ZONE, GLSL_FIN, GLSL_OMB, charger, decouper, Perso } from './moteur.js';
const V3 = T.Vector3, C = (h) => { const c = new T.Color(); c.setHex(parseInt(h.slice(1), 16), T.LinearSRGBColorSpace); return new T.Color(c.r ** 2.2, c.g ** 2.2, c.b ** 2.2); };
/* ambiance de chaque arène : soleil, ciel, terre, brume, eau (0 eau, 1 épais, 2 vide, 3 glace) */
const AMB = {
  marche: { sol: [.5, .8, .42], solC: '#fff0d2', f: 2.1, ciel: '#bcd6ff', terre: '#8a7a62', brume: '#cfe8fa', bord: '#94ac68', eau: ['#1f6d74', '#4fb5ac', '#e9fff8'], te: 0, haut: '#7db7ea' },
  cuisine: { sol: [-.45, .85, .35], solC: '#fff1da', f: 2.0, ciel: '#fff0e2', terre: '#94664e', brume: '#ffe3c2', bord: '#bd7f42', eau: ['#4a2413', '#7a4323', '#c08a5c'], te: 1, haut: '#f7c59a' },
  toits: { sol: [.4, .75, -.45], solC: '#e6ebff', f: 1.45, ciel: '#a4b6ee', terre: '#4b4a70', brume: '#27325f', bord: '#506698', eau: ['#0b1026', '#161f44', '#ffd070'], te: 2, haut: '#0e1436' },
  plage: { sol: [.35, .88, .3], solC: '#fff2d0', f: 2.25, ciel: '#c2e4ff', terre: '#b59a6a', brume: '#d8f1fb', bord: '#fbdca0', eau: ['#0f7fa8', '#46cfd0', '#ffffff'], te: 0, haut: '#6cc4f0' },
  foire: { sol: [-.4, .7, .5], solC: '#ffe8f0', f: 1.75, ciel: '#d8c4f8', terre: '#6a4a70', brume: '#6d4a94', bord: '#7250a2', eau: ['#a3123f', '#f0447a', '#ffd9e4'], te: 1, haut: '#33215e' },
  ski: { sol: [-.5, .7, .4], solC: '#fff3dc', f: 1.7, ciel: '#c9e2ff', terre: '#8fa6c4', brume: '#e6f1fb', bord: '#f0f8ff', eau: ['#6fb2d8', '#a9dcf0', '#ffffff'], te: 3, haut: '#9cc8ee' },
  volcan: { sol: [-.45, .8, .4], solC: '#ffe8cc', f: 2.05, ciel: '#ecc8dc', terre: '#7a566a', brume: '#a8708c', bord: '#6a4a5c', eau: ['#7a1408', '#ff5a10', '#ffe27a'], te: 4, haut: '#5a3a72' },
  metro: { sol: [.35, .9, .3], solC: '#fff3d8', f: 1.9, ciel: '#dce8ff', terre: '#8a8478', brume: '#c4d0de', bord: '#a8b2c0', eau: ['#2a2830', '#4a4650', '#cfd6e2'], te: 5, haut: '#6a86b8' },
  versailles: { sol: [.5, .8, .4], solC: '#fff2cc', f: 2.15, ciel: '#c4dcff', terre: '#8f9a62', brume: '#dcecfa', bord: '#7cbc54', eau: ['#1c7fb8', '#5ccbe8', '#ffffff'], te: 0, haut: '#62b0f2' },
  lune: { sol: [-.5, .75, .45], solC: '#fff4d8', f: 2.0, ciel: '#b8b0ff', terre: '#a8803a', brume: '#3a2f78', bord: '#ffe49a', eau: ['#e08a12', '#ffc23a', '#fff0a8'], te: 1, haut: '#120c3a' },
};
const VSOL = `varying vec3 vW; varying vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vU=vec2(w.x/30.+.5,.5-w.z/44.); gl_Position=projectionMatrix*viewMatrix*w; }`;
const BR = `float h_(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y); }`;

export class Scene {
  constructor(canvas, q = 2) {
    this.q = q; this.canvas = canvas; const r = (this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false; r.debug.checkShaderErrors = !!globalThis.DEBUG;
    this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, .5, 260); this.sOmb = new T.Scene(); this.camO = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.rtO = new T.WebGLRenderTarget(1024, 1448, { depthBuffer: false }); LUM.uOmb.value = this.rtO.texture; this.t = 0; this.secousse = 0;
    this.persos = new Set(); this.res = [1, 1]; this.dpr = 1; this.ciel(); this.lots(); this.vues();
  }
  ciel() { const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, ...LUM }, vertexShader: `varying vec3 v; void main(){ v=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`, fragmentShader: `precision highp float; varying vec3 v; uniform vec3 a,b; ${GLSL_FIN} void main(){ float y=normalize(v).y; gl_FragColor=vec4(ton_(mix(uBrume,a,smoothstep(-.02,.5,y))),1.); }` }); this.mCiel = m; const o = new T.Mesh(new T.SphereGeometry(100, 24, 16), m); o.frustumCulled = false; o.renderOrder = -10; this.s.add(o); }
  taille(w, h, dpr) { this.res = [w, h]; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cadres = {}; this.cadrer(true); }

  /* ---------- arène */
  async arene(nom) {
    const [h, tx] = await Promise.all([charger(`arenes/${nom}.bin`), new T.TextureLoader().loadAsync(`arenes/${nom}.jpg`)]); const A = AMB[nom]; this.nomA = nom;
    if (this.gA) { this.s.remove(this.gA); this.decor.jeter(); this.tx?.dispose(); this.persos.delete(this.decor); }
    LUM.uSol.value.set(...A.sol).normalize(); LUM.uSolC.value.copy(C(A.solC)).multiplyScalar(A.f); LUM.uCiel.value.copy(C(A.ciel)).multiplyScalar(1.05); LUM.uTerre.value.copy(C(A.terre)).multiplyScalar(.95); LUM.uBrume.value.copy(C(A.brume)); this.mCiel.uniforms.a.value.copy(C(A.haut));
    LUM.uOmbF.value = nom === 'toits' ? .42 : .55; tx.minFilter = T.LinearMipmapLinearFilter; tx.anisotropy = 4; tx.colorSpace = T.NoColorSpace; this.tx = tx;
    const g = (this.gA = new T.Group());
    const ms = new T.ShaderMaterial({ uniforms: { tx: { value: tx }, bord: { value: C(A.bord) }, pose: this.uPose ||= { value: new T.Vector4(0, 0, 0, 0) }, zone: this.uZone ||= { value: new T.Vector4(0, 0, 0, 0) }, ...LUM }, vertexShader: VSOL, fragmentShader: `precision highp float; varying vec3 vW; varying vec2 vU; uniform sampler2D tx; uniform vec3 bord,uSolC,uCiel; uniform vec4 pose,zone; ${GLSL_FIN} ${GLSL_OMB}
      void main(){ vec3 c=texture2D(tx,vU).rgb; c=c*c; vec2 e=smoothstep(vec2(.5,.5),vec2(.455,.47),abs(vU-.5)); float k=e.x*e.y; c=mix(bord*.75,c,k); vec3 L=pow(c,vec3(1.12))*(uCiel*.36+uSolC*.58*ombre_(vW));
      if(pose.w>0.){ float z=vW.z*pose.z; float ok=step(1.5,z); if(pose.x>.5&&vW.x<0.) ok=max(ok,step(-6.5,z)*step(z,-1.4)); if(pose.y>.5&&vW.x>0.) ok=max(ok,step(-6.5,z)*step(z,-1.4)); ok*=step(abs(vW.x),9.)*step(abs(z),16.); float inn=step(abs(vW.x),9.)*step(abs(z),16.); vec2 gr=abs(fract(vW.xz)-.5); float li=smoothstep(.46,.5,max(gr.x,gr.y)); L=mix(L,L*vec3(.55,.18,.16)+vec3(.12,.0,.0),(1.-ok)*inn*.62*pose.w); L+=ok*li*vec3(.10,.14,.2)*pose.w; }
      float b=max(smoothstep(uBrumeD.x,uBrumeD.y,length(cameraPosition-vW)),.85*smoothstep(15.,48.,abs(vW.x))); gl_FragColor=vec4(ton_(mix(L,uBrume,b)),1.); }` });
    for (const s of [1, -1]) { const o = new T.Mesh(new T.PlaneGeometry(200, 98.9).rotateX(-Math.PI / 2), ms); o.position.set(0, 0, s * (1.1 + 49.45)); g.add(o); }
    const me = new T.ShaderMaterial({ uniforms: { a: { value: C(A.eau[0]) }, b: { value: C(A.eau[1]) }, c: { value: C(A.eau[2]) }, ...LUM }, vertexShader: VSOL, fragmentShader: `precision highp float; varying vec3 vW; uniform vec3 a,b,c,uSol,uSolC,uCiel; uniform float uT; ${GLSL_FIN} ${GLSL_OMB} ${BR}
      void main(){ vec2 p=vW.xz; float bz=1.1-abs(p.y); vec3 L; float sh=ombre_(vW+vec3(0,0,.0));
      ${[`vec2 q=p*1.3+vec2(uT*.45,0.); float n=n_(q*1.6+n_(q*2.+uT*.3)*1.4); float ca=pow(1.-abs(n_(q*2.4+uT*.25)-n_(q*2.1-uT*.3+7.)),9.); L=mix(a,b,n*.8)+ca*.28*c; float f=n_(p*vec2(2.2,1.)+vec2(uT*.35,0.)); float m=smoothstep(.34+.22*f,.12*f,bz+.05*sin(uT*1.4+p.x)); vec2 pi=abs(vec2(abs(p.x)-5.5,p.y)); float pil=smoothstep(.32,.0,abs(pi.x-1.25)-.02+.12*f); m=max(m,pil*.65); L=mix(L,c*.9,m*.85); vec3 V=normalize(cameraPosition-vW); vec3 N=normalize(vec3((n_(q*3.+.1)-n_(q*3.))*3.,1.,(n_(q*3.+vec2(0.,.1))-n_(q*3.))*3.)); L=L*(uCiel*.5+uSolC*.42*sh)+pow(max(dot(N,normalize(V+uSol)),0.),90.)*uSolC*.8;`,
        `vec2 q=p*.9+vec2(uT*.22,0.); float n=n_(q*1.4+2.*vec2(n_(q+uT*.08),n_(q+5.-uT*.06))); float s=smoothstep(.42,.5,n)*smoothstep(.62,.52,n); L=mix(a,b,n)+s*.18*c; float m=smoothstep(.3,.05,bz+.08*n); L=mix(L,c,m*.7); vec3 V=normalize(cameraPosition-vW); float e=.06; vec3 N=normalize(vec3((n_(q*1.4+vec2(e,0.))-n_(q*1.4))*4.,1.,(n_(q*1.4+vec2(0.,e))-n_(q*1.4))*4.)); L=L*(uCiel*.5+uSolC*.42*sh)+pow(max(dot(N,normalize(V+uSol)),0.),60.)*uSolC*.55+pow(1.-max(dot(N,V),0.),3.)*uCiel*.25;`,
        `L=mix(a,b,smoothstep(0.,1.1,bz)*.3); float vo=floor((p.y+1.1)/1.1); float d=vo<.5?1.:-1.; vec2 q=vec2(p.x*.55-uT*1.5*d+vo*3.3,p.y); float id=floor(q.x); float x=fract(q.x)-.5; float on=step(.45,h_(vec2(id,vo))); float z=p.y+.55-1.1*vo+ (vo<.5?0.:-.0); float ph=smoothstep(.09,.0,length(vec2(x*.9,abs(z)-.13))); L+=on*ph*(d>0.?vec3(1.6,1.35,.8):vec3(1.5,.18,.1)); L+=on*.25*smoothstep(.45,0.,length(vec2((x-.18*d)*.8,z*1.4)))*vec3(1.,.8,.45); L+=.05*step(.5,fract(p.x*.8))*smoothstep(.04,.02,abs(p.y));`,
        `vec2 q=p*1.1; float n=n_(q*2.); float cr=pow(1.-abs(n_(q*1.7+3.)*2.-1.),14.)+pow(1.-abs(n_(q*3.1+9.)*2.-1.),22.)*.7; L=mix(a,b,n)+cr*.5*c; float m=smoothstep(.35,.05,bz+.15*n); L=mix(L,c,m*.9); vec3 V=normalize(cameraPosition-vW); L=L*(uCiel*.55+uSolC*.45*sh)+pow(max(dot(vec3(0,1,0),normalize(V+uSol)),0.),40.)*uSolC*.4+pow(1.-max(V.y,0.),3.)*uCiel*.4; L+=step(.985,n_(p*22.+floor(uT*3.)))*.7;`,
        `vec2 q=p*.8+vec2(uT*.28,0.); float n=n_(q*1.5+2.*vec2(n_(q*1.2+uT*.1),n_(q+5.-uT*.08))); float cr=smoothstep(.38,.62,n); L=mix(a,b,cr*.9+.1); L+=c*pow(cr,4.)*(.9+.25*sin(uT*2.+p.x)); float pl=smoothstep(.56,.62,n_(q*2.2+9.)); L=mix(L,a*.35,pl*.75); float m=smoothstep(.32,.0,bz); L=mix(L,c*1.5,m*.7);`,
        `float g=n_(p*14.); L=mix(a,b,g); float tr=step(.5,fract(p.x*1.7)); L=mix(L,vec3(.20,.13,.09)*(1.+.4*g),tr*step(abs(p.y),.98)); float r1=min(abs(abs(p.y)-.28),abs(abs(p.y)-.86)); float ra=smoothstep(.075,.05,r1); L=mix(L,c*(.65+.5*smoothstep(.03,.0,r1)),ra); L*=uCiel*.42+uSolC*.42*sh; float d=fract(uT*.11)*60.-30.; L+=.0*d;`][A.te]}
      L=mix(L,uBrume,.85*smoothstep(15.,48.,abs(p.x))); gl_FragColor=vec4(ton_(L),1.); }` });
    const eau = new T.Mesh(new T.PlaneGeometry(200, 2.6).rotateX(-Math.PI / 2), me); eau.position.y = [-.3, -.3, -.9, -.16, -.26, -.42][A.te]; g.add(eau);
    this.decor = new Perso(h, 0, { recoit: true, coul: [.5, .5, .5] }); this.decor.anim.t = 0; g.add(this.decor.mesh); this.s.add(g); return g;
  }

  /* ---------- lots : une seule passe chacun, quel que soit le nombre d'effets */
  lots() {
    const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    const lot = (n, at, vs, fs, o = {}) => { const g = quad(), d = {}; for (const [k, s] of Object.entries(at)) { d[k] = new Float32Array(n * s); const a = new T.InstancedBufferAttribute(d[k], s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } const m = new T.ShaderMaterial({ uniforms: { ...LUM, ...o.u }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: o.dt !== false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide, polygonOffset: !!o.po, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); const e = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = o.ro || 5; this.s.add(e); return { g, d, n, max: n, e, fin(k) { g.instanceCount = k; e.visible = k > 0; if (k) for (const a of Object.keys(at)) { const b = g.attributes[a]; b.clearUpdateRanges(); b.addUpdateRange(0, k * at[a]); b.needsUpdate = true; } } }; };
    // particules : planche de 4x4 dessins
    this.PMAX = this.q > 1 ? 1400 : 700; this.part = []; this.lP = lot(this.PMAX, { a: 4, b: 4, c: 2 }, `attribute vec4 a,b; attribute vec2 c; varying vec2 vU; varying vec4 vC; varying float vA; void main(){ vU=(vec2(mod(c.x,4.),3.-floor(c.x/4.))+position.xy*.5+.5)/4.; vC=b; vA=floor(c.y/100.); float r=mod(c.y,100.)-50.; vec4 v=viewMatrix*vec4(a.xyz,1.); vec2 q=position.xy*a.w; float s=sin(r),k=cos(r); v.xy+=vec2(q.x*k-q.y*s,q.x*s+q.y*k); gl_Position=projectionMatrix*v; }`, `precision highp float; varying vec2 vU; varying vec4 vC; varying float vA; uniform sampler2D tx; void main(){ vec4 t=texture2D(tx,vU); float al=t.a*vC.a; vec3 c=vC.rgb*mix(vec3(1.),t.rgb,1.); gl_FragColor=vec4(c*al,vA>.5?0.:al); }`, { u: { tx: { value: planche() } }, ro: 12 });
    // marques au sol
    this.mq = []; this.lM = lot(96, { a: 4, b: 4, c: 4 }, `attribute vec4 a,b,c; varying vec2 vP; varying vec4 vC,vD; varying float vR; void main(){ vP=position.xy; vC=b; vD=c; vR=a.w; vec4 w=vec4(a.x+position.x*a.w,a.y,a.z+position.y*a.w,1.); gl_Position=projectionMatrix*viewMatrix*w; }`, `precision highp float; varying vec2 vP; varying vec4 vC,vD; varying float vR; uniform float uT; ${BR}
      void main(){ float d=length(vP),k=vD.x,al=0.; vec3 c=vC.rgb; float an=atan(vP.y,vP.x); float w=.09/max(vR*.4,.35);
      if(k<.5) al=smoothstep(1.,1.-w,d)*smoothstep(1.-w*3.,1.-w,d);
      else if(k<1.5) al=smoothstep(1.,.0,d)*.9;
      else if(k<2.5){ float e=.78+.16*n_(vP*3.+vD.y); al=smoothstep(e,e-.12,d)*.62; c=mix(c,vec3(1.),.35*smoothstep(.55,.8,n_(vP*5.+vD.y+uT*.1))); }
      else if(k<3.5){ float e=.86+.12*sin(an*7.+vD.y)*.5+.06*n_(vP*4.+uT*.4); al=smoothstep(e,e-.05,d)*.96; float n=n_(vP*4.+vec2(uT*.5,-uT*.3)); c=mix(c,c*vec3(1.25,1.2,1.5),smoothstep(.55,.75,n)); vec2 g=fract(vP*3.5+vec2(0.,uT*.35))-.5; float b=h_(floor(vP*3.5+vec2(0.,uT*.35))); float r=.12+.16*b; c+=.35*smoothstep(r,r-.05,length(g))*step(.55,b); c*=mix(.72,1.,smoothstep(e,e-.14,d)); }
      else if(k<4.5){ float n=abs(sin(an*3.+vD.y+n_(vP*3.+vD.y)*3.)); al=smoothstep(.12*(1.-d)+.02,.0,n*d)*smoothstep(1.,.6,d)*.85; al=max(al,smoothstep(.45,.1,d)*.4); }
      else if(k<5.5){ al=smoothstep(1.,1.-w,d)*(.16+.75*smoothstep(1.-w*3.,1.-w*1.5,d)*step(.35,fract(an*2.5465+uT*.5))); }
      else if(k<6.5){ vec2 q=abs(vP); float m=max(q.x,q.y); al=smoothstep(1.,.97,m)*(.35+.65*smoothstep(.86,.9,m)); }
      else if(k<7.5){ float n=n_(vP*4.+vec2(0.,uT*2.2))*.6+n_(vP*9.+vec2(0.,uT*3.5))*.4; al=smoothstep(1.,.35,d+.45*n)*1.1; c=mix(vec3(1.,.25,.03),vec3(1.,.9,.4),smoothstep(.45,.8,n+.25*(1.-d))); }
      else if(k<8.5){ float n=n_(vP*2.5+vec2(uT*.3,vD.y)); al=smoothstep(1.,.3,d)*(.35+.4*n); }
      else { float s=mod(an/6.2832*6.+uT*vD.z,1.); al=smoothstep(1.,.96,d)*smoothstep(.8,.84,d)*step(.25,s); }
      gl_FragColor=vec4(c*clamp(al,0.,1.)*vC.a,clamp(al,0.,1.)*vC.a*(1.-vD.w)); }`, { ro: 2, po: 1 });
    // rubans : éclairs, rayons, ficelles
    this.rb = []; this.lR = lot(260, { a: 4, b: 4, c: 4 }, `attribute vec4 a,b,c; varying vec4 vC; varying vec2 vP; varying float vK; uniform vec2 uEc; void main(){ vK=c.w; vP=position.xy; vC=vec4(floor(c.x)/255.,floor(c.y)/255.,floor(c.z)/255.,b.w); vec4 p0=viewMatrix*vec4(a.xyz,1.),p1=viewMatrix*vec4(b.xyz,1.); vec2 d=normalize(p1.xy/-p1.z-p0.xy/-p0.z+1e-6); vec4 p=mix(p0,p1,position.x*.5+.5); p.xy+=vec2(-d.y,d.x)*position.y*a.w+d*position.x*a.w*.35; gl_Position=projectionMatrix*p; }`, `precision highp float; varying vec4 vC; varying vec2 vP; varying float vK; void main(){ float y=abs(vP.y); if(vK<.5){ float g=exp(-y*y*7.); vec3 c=mix(vC.rgb,vec3(1.),smoothstep(.35,.0,y)); gl_FragColor=vec4(c*g*vC.a,0.); } else { float l=1.-y*y; float al=smoothstep(1.,.75,y)*vC.a; gl_FragColor=vec4(vC.rgb*(.55+.6*l)*al,al); } }`, { ro: 9 });
    // jauges de vie
    this.jg = []; this.lJ = lot(90, { a: 4, b: 4, c: 2 }, `attribute vec4 a,b; attribute vec2 c; varying vec2 vP; varying vec4 vB; varying vec2 vC2; varying float vAs; void main(){ vP=position.xy; vB=b; vC2=c; vec4 v=viewMatrix*vec4(a.xyz,1.); vec4 p=projectionMatrix*v; float H=c.x; vAs=a.w/H; p.xy+=position.xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*vec2(a.w,H); p.z-=.02*p.w; gl_Position=p; }`, `precision highp float; varying vec2 vP; varying vec4 vB; varying vec2 vC2; varying float vAs; void main(){ vec2 q=vec2(vP.x*vAs,vP.y); vec2 d=abs(q)-vec2(vAs-1.,0.); float r=length(max(d,0.))+min(max(d.x,d.y),0.); float al=smoothstep(1.,.86,r); vec3 c=vec3(.07,.06,.09); float in_=smoothstep(.72,.6,r); float x=vP.x*.5*(vAs/(vAs-.45))+.5; vec3 e=vB.z<.5?vec3(.25,.62,1.):vB.z<1.5?vec3(1.,.27,.24):vB.z<2.5?vec3(1.,.85,.3):vec3(.72,.45,1.); vec3 f=vec3(.22,.2,.26); f=mix(f,vec3(1.,.95,.75),step(x,vB.y)); f=mix(f,e*(1.05+.35*vP.y),step(x,vB.x)); float t=vC2.y; if(t>0.){ float g=fract(x*t); f*=1.-.35*smoothstep(.06/vAs*t*.5,.0,min(g,1.-g))*step(.02,x)*step(x,.98); } c=mix(c,f,in_); gl_FragColor=vec4(c*al,al)*vB.w; }`, { ro: 20, dt: false });
  }
  /* ajoute une particule {x,y,z,vx,vy,vz,t (durée),d (dessin),r0,r1,c:[r,g,b],a,g (gravité),add,rot,vr,fr (frottement),sol} */
  p(o) { if (this.part.length < this.PMAX) { o.v = 0; o.rot ??= Math.random() * 6.28; this.part.push(o); } }
  jet(n, f) { const k = this.q > 1 ? n : Math.ceil(n / 2); for (let i = 0; i < k; i++) this.p(f(i, k)); }
  marque(o) { o.v = 0; this.mq.push(o); return o; }
  ruban(o) { this.rb.push(o); return o; }
  effets(dt) {
    let k = 0; const P = this.part, { a, b, c } = this.lP.d;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.v += dt; if (p.v >= p.t) { P[i] = P[P.length - 1]; P.pop(); i--; continue; } const fr = Math.exp(-(p.fr || 0) * dt); p.vx = (p.vx || 0) * fr; p.vy = (p.vy || 0) * fr - (p.g || 0) * dt; p.vz = (p.vz || 0) * fr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.sol && p.y < .06) { p.y = .06; p.vy *= -.35; p.vx *= .6; p.vz *= .6; p.vr = (p.vr || 0) * .5; } p.rot += (p.vr || 0) * dt; }
    if (P.length > 1) { const vx = this.cam.position; for (const p of P) p.q = (p.x - vx.x) ** 2 + (p.y - vx.y) ** 2 + (p.z - vx.z) ** 2; P.sort((m, n) => n.q - m.q); }
    for (const p of P) { const u = p.v / p.t, r = p.r0 + ((p.r1 ?? p.r0) - p.r0) * (1 - (1 - u) * (1 - u)); a.set([p.x, p.y, p.z, r], k * 4); const al = (p.a ?? 1) * Math.min(1, u / .08) * (p.net ? Math.min(1, (1 - u) / .15) : 1 - u * u); b.set([p.c[0], p.c[1], p.c[2], al], k * 4); c[k * 2] = p.d || 0; c[k * 2 + 1] = (p.add ? 100 : 0) + 50 + (((p.rot + Math.PI) % 6.2832) - Math.PI); k++; } this.lP.fin(k);
    k = 0; { const { a, b, c } = this.lM.d; this.mq = this.mq.filter((m) => { m.v += dt; return m.t === undefined ? !m.fin : m.v < m.t; }); for (const m of this.mq) { if (k >= 96) break; const u = m.t ? m.v / m.t : 0, e = 1 - (1 - u) ** 3; const r = m.r1 !== undefined ? m.r0 + (m.r1 - m.r0) * e : m.r0 * Math.min(1, .2 + m.v * 5); a.set([m.x, (m.y || .03) + k * .0012, m.z, r], k * 4); b.set([...m.c, (m.a ?? 1) * (m.t ? (m.net ? Math.min(1, (1 - u) * 5) : 1 - u) : 1)], k * 4); c.set([m.k || 0, m.g || 0, m.s || 1, m.add ? 1 : 0], k * 4); k++; } this.lM.fin(k); }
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
  camera(dt) {
    const P = this.P; let q;
    if (this.vue === 'libre') q = this.libre; else if (this.vue === 'epaule') { const s = this.suivi; const c = this.cote; if (s) { this.sv ||= { p: s.p.clone(), d: s.d.clone() }; const k = 1 - Math.exp(-4 * dt), k2 = 1 - Math.exp(-1.6 * dt); this.sv.p.lerp(s.p, k); this.sv.d.lerp(s.d, k2); if (this.sv.d.length() < .2) this.sv.d.set(0, 0, -c); const d = this.sv.d.clone().normalize(); q = { p: this.sv.p.clone().addScaledVector(d, -7).add(new V3(0, 5.2, 0)), l: this.sv.p.clone().addScaledVector(d, 4.5).add(new V3(0, .6, 0)), f: 46, s: 1, x: 0, y: .12, d: 0 }; } else { this.sv = null; q = { p: new V3(0, 10.5, 12 * c), l: new V3(0, 0, -2 * c), f: 50, s: 1, x: 0, y: .12, d: 0 }; } } else q = this.cadre(this.vue);
    if (this.tr < 1) { this.tr = Math.min(1, this.tr + dt / this.trD); const u = this.tr, k = u * u * u * (u * (6 * u - 15) + 10), A = this.A; P.p.lerpVectors(A.p, q.p, k); P.l.lerpVectors(A.l, q.l, k); for (const n of ['f', 's', 'x', 'y']) P[n] = A[n] + (q[n] - A[n]) * k; P.d = A.d + ((q.d || 0) - A.d) * k; } else this.applique(q);
    const c = this.cam; c.position.copy(P.p); c.fov = P.f; c.up.set(0, 1, 0).lerp(new V3(0, 0, -this.cote), P.d).normalize(); c.lookAt(P.l);
    if (this.tremble === false) this.secousse = 0; if (this.secousse > .001) { const s = this.secousse * .22; c.position.x += Math.sin(this.t * 71) * s; c.position.y += Math.sin(this.t * 83 + 1) * s; this.secousse *= Math.exp(-7 * dt); }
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

/* dessins des particules, tracés une fois pour toutes */
function planche() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S * 4; const x = cv.getContext('2d'); const D = [
    () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); }, // 0 lueur
    () => { for (const [a, b, r] of [[-14, 8, 34], [16, 10, 32], [0, -14, 36], [-24, -8, 22], [26, -8, 22]]) { const g = x.createRadialGradient(a - 6, b - 10, 2, a, b, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(240,240,244,.8)'); g.addColorStop(1, 'rgba(215,215,225,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }, // 1 fumée
    () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 54, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }, // 2 étoile
    () => { x.lineWidth = 9; x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.stroke(); }, // 3 anneau
    () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -56); x.quadraticCurveTo(5, -5, 56, 0); x.quadraticCurveTo(5, 5, 0, 56); x.quadraticCurveTo(-5, 5, -56, 0); x.quadraticCurveTo(-5, -5, 0, -56); x.fill(); }, // 4 éclat
    () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 48); x.bezierCurveTo(-80, -8, -36, -62, 0, -22); x.bezierCurveTo(36, -62, 80, -8, 0, 48); x.fill(); }, // 5 cœur
    () => { x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 10; x.beginPath(); x.ellipse(-24, 34, 18, 13, -.3, 0, 7); x.fill(); x.beginPath(); x.ellipse(30, 24, 18, 13, -.3, 0, 7); x.fill(); x.beginPath(); x.moveTo(-10, 32); x.lineTo(-10, -38); x.lineTo(44, -48); x.lineTo(44, 22); x.stroke(); }, // 6 note
    () => { const g = x.createLinearGradient(0, 56, 0, -56); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,.55)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 54); x.bezierCurveTo(-54, 44, -34, -8, -8, -56); x.bezierCurveTo(-4, -22, 22, -24, 18, -44); x.bezierCurveTo(54, 6, 42, 48, 0, 54); x.fill(); }, // 7 flamme
    () => { x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -52); x.moveTo(0, -34); x.lineTo(14, -46); x.moveTo(0, -34); x.lineTo(-14, -46); x.stroke(); x.restore(); } }, // 8 flocon
    () => { x.rotate(.5); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 58); x.bezierCurveTo(-26, 20, -22, -40, 0, -56); x.bezierCurveTo(22, -40, 26, 20, 0, 58); x.fill(); x.strokeStyle = 'rgba(120,120,130,.7)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 60); x.lineTo(0, -46); x.stroke(); }, // 9 plume
    () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -54); x.bezierCurveTo(10, -20, 38, 0, 34, 24); x.arc(0, 22, 34, 0, Math.PI); x.bezierCurveTo(-38, 0, -10, -20, 0, -54); x.fill(); }, // 10 goutte
    () => { x.fillStyle = '#fff'; x.beginPath(); for (const [a, b] of [[-34, -30], [22, -42], [44, 6], [16, 40], [-38, 28]]) x.lineTo(a, b); x.fill(); x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); for (const [a, b] of [[44, 6], [16, 40], [-38, 28], [-4, 6]]) x.lineTo(a, b); x.fill(); }, // 11 éclat de pierre
    () => { x.fillStyle = '#fff'; x.font = '900 104px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 0, 6); }, // 12 alerte
    () => { x.fillStyle = '#fff'; x.fillRect(-18, -50, 36, 100); x.fillRect(-50, -18, 100, 36); }, // 13 croix
    () => { x.strokeStyle = '#fff'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .36, r = 6 + i * 1.15; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }, // 14 spirale
    () => { x.fillStyle = '#fff'; x.fillRect(-34, -20, 68, 40); }, // 15 confetti
  ];
  D.forEach((f, i) => { x.save(); x.beginPath(); x.rect(i % 4 * S, (i / 4 | 0) * S, S, S); x.clip(); x.translate(i % 4 * S + S / 2, (i / 4 | 0) * S + S / 2); f(); x.restore(); }); const t = new T.CanvasTexture(cv); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = false; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t;
}
let obj = null; export async function objets() { if (!obj) { const [a, b] = await Promise.all([charger('modeles/objets.bin'), charger('modeles/objets2.bin')]); obj = { ...decouper(a), ...decouper(b) }; } return obj; }
