/* DOUBLE JEU — rendu : post-traitement (bloom, étalonnage), particules, impacts, traceurs, ciel, lumières flash. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE;
  const GFX = (DJ.GFX = { post: false, q: 1, shakeA: 0, time: 0 });

  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const SH = (fs, u) => { const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 vUv;' + fs, uniforms: u, depthTest: false, depthWrite: false }); m.brut = true; return m; };
  // ciel, mer, particules… : même exposition et mêmes couleurs que le décor quand on dessine directement à l'écran (qualité basse)
  T.ShaderMaterial.prototype.onBeforeCompile = function (sh) {
    if (this.brut || this.isRawShaderMaterial || sh.fragmentShader.includes('colorspace_fragment')) return;
    const f = sh.fragmentShader, i = f.lastIndexOf('}'); sh.fragmentShader = f.slice(0, i) + '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n' + f.slice(i);
  };

  GFX.init = function (canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = T.SRGBColorSpace;
    // même courbe que le rendu complet, pour que la qualité basse (sans post-traitement) ne soit pas plus sombre
    const Tm = T.ShaderChunk.tonemapping_pars_fragment, V0 = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
    T.ShaderChunk.tonemapping_pars_fragment = Tm.replace(V0, `vec3 djA(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      vec3 CustomToneMapping( vec3 color ) { vec3 c=color*toneMappingExposure*3.; float m=max(c.r,max(c.g,c.b)); vec3 a=djA(c); float n=djA(vec3(m)).r; c=mix(a,c*(n/max(m,1e-4)),.25); return clamp(mix(c,c*c*(3.-2.*c),.12),0.,1.); }`);
    r.toneMapping = T.ShaderChunk.tonemapping_pars_fragment === Tm ? T.ACESFilmicToneMapping : T.CustomToneMapping;
    GFX.r = r;
    const gl2 = r.capabilities.isWebGL2;
    GFX.gl2 = gl2;
    GFX.hdr = gl2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    GFX.maxSamples = gl2 ? r.capabilities.maxSamples || 0 : 0;
    GFX.qScene = new T.Scene();
    GFX.qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    GFX.quad = new T.Mesh(new T.PlaneGeometry(2, 2));
    GFX.quad.frustumCulled = false;
    GFX.qScene.add(GFX.quad);
    const tex = { value: null };
    GFX.M = {
      bright: SH('uniform sampler2D tSrc;uniform vec2 uTexel;uniform float uThr;void main(){vec3 c=.25*(texture2D(tSrc,vUv+uTexel*vec2(-1.,-1.)).rgb+texture2D(tSrc,vUv+uTexel*vec2(1.,-1.)).rgb+texture2D(tSrc,vUv+uTexel*vec2(-1.,1.)).rgb+texture2D(tSrc,vUv+uTexel*vec2(1.,1.)).rgb);if(!(dot(c,c)<1e8))c=vec3(0.);c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));float k=max(l-uThr,0.)/max(l,1e-4);gl_FragColor=vec4(c*k,1.);}',
        { tSrc: { value: null }, uTexel: { value: new T.Vector2() }, uThr: { value: 1 } }),
      blur: SH('uniform sampler2D tSrc;uniform vec2 uDir;void main(){vec3 c=texture2D(tSrc,vUv).rgb*.227;c+=(texture2D(tSrc,vUv+uDir*1.385).rgb+texture2D(tSrc,vUv-uDir*1.385).rgb)*.316;c+=(texture2D(tSrc,vUv+uDir*3.231).rgb+texture2D(tSrc,vUv-uDir*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',
        { tSrc: { value: null }, uDir: { value: new T.Vector2() } }),
      comp: SH(`uniform sampler2D tScene,tB1,tB2;uniform float uBloom,uExp,uSat,uCon,uVig,uDmg,uAb,uGrain,uTime,uFlash;uniform vec3 uTint,uLift;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
        vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
        void main(){vec2 d=vUv-.5;vec3 c;
          if(uAb>0.){vec2 o=d*uAb*dot(d,d)*4.;c=vec3(texture2D(tScene,vUv+o).r,texture2D(tScene,vUv).g,texture2D(tScene,vUv-o).b);}else c=texture2D(tScene,vUv).rgb;
          c+=(texture2D(tB1,vUv).rgb*.55+texture2D(tB2,vUv).rgb*.9)*uBloom;
          c*=uExp*(1.+uFlash)*2.9;{float m=max(c.r,max(c.g,c.b));vec3 a=aces(c);float n=aces(vec3(m)).r;c=mix(a,c*(n/max(m,1e-4)),.25);}
          float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=clamp(mix(c,c*c*(3.-2.*c),(uCon-1.)*2.2),0.,1.);c*=uTint;c+=uLift*(1.-c);
          float r=length(d*vec2(1.,.82));c*=1.-uVig*smoothstep(.32,.85,r);
          c=mix(c,vec3(.55,0.,0.),uDmg*smoothstep(.22,.75,r));
          c=srgb(clamp(c,0.,1.));c+=(h(vUv*vec2(913.,577.)+uTime)-.5)*uGrain;
          gl_FragColor=vec4(c,1.);}`,
        { tScene: { value: null }, tB1: { value: null }, tB2: { value: null }, uBloom: { value: 0.6 }, uExp: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uVig: { value: 0.35 }, uDmg: { value: 0 }, uAb: { value: 0 }, uGrain: { value: 0.03 }, uTime: { value: 0 }, uFlash: { value: 0 }, uTint: { value: new T.Vector3(1, 1, 1) }, uLift: { value: new T.Vector3(0, 0, 0) } }),
    };
    void tex;
    GFX.env = makeEnv(r);
    return r;
  };

  function rt(w, h, o) {
    return new T.WebGLRenderTarget(w, h, Object.assign({ type: GFX.hdr ? T.HalfFloatType : T.UnsignedByteType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }, o || {}));
  }
  GFX.setup = function (w, h, q) {
    // w,h en pixels réels (taille du tampon)
    GFX.q = q;
    GFX.post = q >= 1 && GFX.gl2;
    GFX.W = w; GFX.H = h;
    for (const k of ['rt', 'b1', 'b2', 'b3', 'b4']) if (GFX[k]) { GFX[k].dispose(); GFX[k] = null; }
    if (!GFX.post) return;
    const samples = Math.min(q >= 2 ? 4 : 2, GFX.maxSamples);
    GFX.rt = rt(w, h, { depthBuffer: true, samples });
    if (!GFX.hdr) GFX.rt.texture.colorSpace = T.SRGBColorSpace;
    const w4 = Math.max(4, w >> 2), h4 = Math.max(4, h >> 2), w8 = Math.max(2, w >> 3), h8 = Math.max(2, h >> 3);
    GFX.b1 = rt(w4, h4); GFX.b2 = rt(w4, h4); GFX.b3 = rt(w8, h8); GFX.b4 = rt(w8, h8);
    GFX.sz = [w4, h4, w8, h8];
  };
  function pass(mat, target) { GFX.quad.material = mat; GFX.r.setRenderTarget(target); GFX.r.render(GFX.qScene, GFX.qCam); }

  // p : { exposure, bloom, sat, con, tint:[r,g,b], lift:[r,g,b], vig, dmg, ab, grain, flash }
  GFX.render = function (scene, cam, vScene, vCam, p) {
    const r = GFX.r;
    GFX.time += 0.016;
    if (!GFX.post) {
      r.setRenderTarget(null);
      r.toneMappingExposure = p.exposure * (1 + (p.flash || 0));
      r.autoClear = true; r.render(scene, cam);
      r.autoClear = false; r.clearDepth(); r.render(vScene, vCam);
      r.autoClear = true;
      return;
    }
    r.setRenderTarget(GFX.rt);
    r.autoClear = true; r.render(scene, cam);
    r.autoClear = false; r.clearDepth(); r.render(vScene, vCam);
    r.autoClear = true;
    const M = GFX.M, [w4, h4, w8, h8] = GFX.sz;
    M.bright.uniforms.tSrc.value = GFX.rt.texture; M.bright.uniforms.uTexel.value.set(1 / GFX.W, 1 / GFX.H); M.bright.uniforms.uThr.value = GFX.hdr ? 1.0 : 0.82;
    pass(M.bright, GFX.b1);
    M.blur.uniforms.tSrc.value = GFX.b1.texture; M.blur.uniforms.uDir.value.set(1 / w4, 0); pass(M.blur, GFX.b2);
    M.blur.uniforms.tSrc.value = GFX.b2.texture; M.blur.uniforms.uDir.value.set(0, 1 / h4); pass(M.blur, GFX.b1);
    M.bright.uniforms.tSrc.value = GFX.b1.texture; M.bright.uniforms.uTexel.value.set(0.5 / w4, 0.5 / h4); M.bright.uniforms.uThr.value = 0;
    pass(M.bright, GFX.b3);
    M.blur.uniforms.tSrc.value = GFX.b3.texture; M.blur.uniforms.uDir.value.set(1 / w8, 0); pass(M.blur, GFX.b4);
    M.blur.uniforms.tSrc.value = GFX.b4.texture; M.blur.uniforms.uDir.value.set(0, 1 / h8); pass(M.blur, GFX.b3);
    const u = M.comp.uniforms;
    u.tScene.value = GFX.rt.texture; u.tB1.value = GFX.b1.texture; u.tB2.value = GFX.b3.texture;
    u.uBloom.value = p.bloom; u.uExp.value = p.exposure; u.uSat.value = p.sat; u.uCon.value = p.con;
    u.uTint.value.set(p.tint[0], p.tint[1], p.tint[2]); u.uLift.value.set(p.lift[0], p.lift[1], p.lift[2]);
    u.uVig.value = p.vig; u.uDmg.value = p.dmg; u.uAb.value = p.ab; u.uGrain.value = p.grain; u.uTime.value = GFX.time % 100; u.uFlash.value = p.flash || 0;
    pass(M.comp, null);
  };

  /* ------------------------------------------------------------ carte d'environnement (reflets des armes) */
  function makeEnv(r) {
    const s = new T.Scene();
    const g = new T.BoxGeometry(10, 10, 10);
    const pos = g.attributes.position, cols = [];
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); const k = y > 0 ? 0.9 : 0.05; cols.push(k, k * 0.95, k * 0.9); }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const pan = (x, y, z, w, h, c) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    pan(0, 4.9, 0, 6, 2, new T.Color(4, 3.8, 3.5)); pan(4.9, 1, 0, 2, 4, new T.Color(1.6, 1.4, 1.2)); pan(-4.9, 1.5, 2, 2, 3, new T.Color(0.6, 0.8, 1.4));
    const pm = new T.PMREMGenerator(r);
    const tx = pm.fromScene(s, 0.02).texture;
    pm.dispose();
    return tx;
  }

  /* ------------------------------------------------------------ couleurs lumineuses (pour le bloom) */
  GFX.hot = (hex, k) => new T.Color(hex).multiplyScalar(k);

  /* ------------------------------------------------------------ particules */
  const PV = `attribute vec4 col;attribute float size;varying vec4 vC;uniform float uScale;
    void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}`;
  const PF = `varying vec4 vC;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;gl_FragColor=vec4(vC.rgb,vC.a*(1.-r)*(1.-r));}`;
  function PSys(n, additive) {
    this.n = n; this.i = 0;
    const g = (this.g = new T.BufferGeometry());
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('col', new T.BufferAttribute(this.col, 4).setUsage(T.DynamicDrawUsage));
    g.setAttribute('size', new T.BufferAttribute(this.size, 1).setUsage(T.DynamicDrawUsage));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    this.mat = new T.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: { uScale: { value: 400 } }, transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending });
    this.obj = new T.Points(g, this.mat);
    this.obj.frustumCulled = false;
    this.obj.renderOrder = additive ? 3 : 2;
    this.d = new Float32Array(n * 16); // vx vy vz life max s0 s1 r g b a drag grav x y z
    this.alive = 0;
  }
  PSys.prototype.emit = function (x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag, grav) {
    const i = this.i; this.i = (this.i + 1) % this.n;
    const d = this.d, o = i * 16;
    d[o] = vx; d[o + 1] = vy; d[o + 2] = vz; d[o + 3] = life; d[o + 4] = life; d[o + 5] = s0; d[o + 6] = s1;
    d[o + 7] = r; d[o + 8] = g; d[o + 9] = b; d[o + 10] = a; d[o + 11] = drag; d[o + 12] = grav; d[o + 13] = x; d[o + 14] = y; d[o + 15] = z;
    this.alive = this.n;
  };
  PSys.prototype.update = function (dt) {
    const d = this.d, P = this.pos, C = this.col, S = this.size;
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const o = i * 16;
      if (d[o + 3] <= 0) { if (S[i] !== 0) { S[i] = 0; C[i * 4 + 3] = 0; } continue; }
      any = true;
      d[o + 3] -= dt;
      const k = Math.max(0, d[o + 3] / d[o + 4]);
      const dr = Math.max(0, 1 - d[o + 11] * dt);
      d[o] *= dr; d[o + 1] = d[o + 1] * dr - d[o + 12] * dt; d[o + 2] *= dr;
      d[o + 13] += d[o] * dt; d[o + 14] += d[o + 1] * dt; d[o + 15] += d[o + 2] * dt;
      if (d[o + 14] < 0.02 && d[o + 12] > 0) { d[o + 14] = 0.02; d[o + 1] *= -0.3; d[o] *= 0.6; d[o + 2] *= 0.6; }
      P[i * 3] = d[o + 13]; P[i * 3 + 1] = d[o + 14]; P[i * 3 + 2] = d[o + 15];
      S[i] = d[o + 6] + (d[o + 5] - d[o + 6]) * k;
      C[i * 4] = d[o + 7]; C[i * 4 + 1] = d[o + 8]; C[i * 4 + 2] = d[o + 9]; C[i * 4 + 3] = d[o + 10] * Math.min(1, k * 3);
    }
    if (any || this.alive) {
      this.g.attributes.position.needsUpdate = true; this.g.attributes.col.needsUpdate = true; this.g.attributes.size.needsUpdate = true;
      if (!any) this.alive = 0;
    }
  };

  GFX.particules = (n, add) => new PSys(n, add);

  /* ------------------------------------------------------------ flammes, explosions, fumée : planche animée rendue dans Blender */
  const FV = `attribute vec4 q;attribute vec4 r;varying vec4 vQ;varying vec4 vR;uniform float uScale;
    void main(){vQ=q;vR=r;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(1400.,q.x*uScale/max(.25,-mv.z));gl_Position=projectionMatrix*mv;vR.w*=smoothstep(.25,.9,-mv.z);}`;
  const FF = `varying vec4 vQ;varying vec4 vR;uniform sampler2D t;
    vec4 im(float f,vec2 p,float k){f=clamp(floor(f),0.,15.);vec2 c=vec2(k*4.+mod(f,4.),floor(f/4.));vec2 u=(c+clamp(p,.006,.994))/vec2(12.,8.);vec3 a=texture2D(t,vec2(u.x,1.-u.y)).rgb;float b=texture2D(t,vec2(u.x,.5-u.y)).r;return vec4(a*a,b);}
    void main(){vec2 p=gl_PointCoord-.5;float c=cos(vQ.w),s=sin(vQ.w);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)discard;float f=vQ.y;vec4 a=mix(im(f,p,vQ.z),im(f+1.,p,vQ.z),fract(f));gl_FragColor=vec4(a.rgb*vR.rgb,a.a*(vQ.z<.5?.6:1.))*vR.w;}`;
  function Feu(n) {
    this.n = n; this.L = []; const g = (this.g = new T.BufferGeometry()); this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 4); this.r = new Float32Array(n * 4);
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('q', new T.BufferAttribute(this.q, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('r', new T.BufferAttribute(this.r, 4).setUsage(T.DynamicDrawUsage)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); g.setDrawRange(0, 0);
    const tx = new T.TextureLoader().load('assets/fx/feu.webp?v=11'); tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.colorSpace = T.NoColorSpace;
    this.mat = new T.ShaderMaterial({ vertexShader: FV, fragmentShader: FF, uniforms: { uScale: { value: 400 }, t: { value: tx } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation }); this.obj = new T.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 3;
  }
  // k : 0 flamme, 1 explosion, 2 fumée ; f0→f1 : images parcourues pendant la vie
  Feu.prototype.emit = function (k, x, y, z, s0, s1, vie, o = {}) { if (this.L.length >= this.n) this.L.shift(); this.L.push({ k, x, y, z, s0, s1, vie, t: 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, f0: o.f0 || 0, f1: o.f1 == null ? 15 : o.f1, rot: o.rot || 0, c: o.c || [1, 1, 1], a: o.a == null ? 1 : o.a, ent: o.ent || 0.05 }); };
  Feu.prototype.update = function (dt, cam) {
    const L = this.L, P = this.p, Q = this.q, R_ = this.r; for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; e.t += dt; if (e.t >= e.vie) { L.splice(i, 1); continue; } e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; }
    const c = cam.position; for (const e of L) e.d = (e.x - c.x) ** 2 + (e.y - c.y) ** 2 + (e.z - c.z) ** 2; L.sort((a, b) => b.d - a.d);
    for (let i = 0; i < L.length; i++) { const e = L[i], k = e.t / e.vie, s = e.s0 + (e.s1 - e.s0) * Math.sqrt(k); P[i * 3] = e.x; P[i * 3 + 1] = e.y; P[i * 3 + 2] = e.z; Q[i * 4] = s; Q[i * 4 + 1] = Math.min(14.999, e.f0 + (e.f1 - e.f0) * k); Q[i * 4 + 2] = e.k; Q[i * 4 + 3] = e.rot; R_[i * 4] = e.c[0]; R_[i * 4 + 1] = e.c[1]; R_[i * 4 + 2] = e.c[2]; R_[i * 4 + 3] = e.a * Math.min(1, k / e.ent) * Math.min(1, (1 - k) * 3); }
    this.g.setDrawRange(0, L.length); for (const n of ['position', 'q', 'r']) this.g.attributes[n].needsUpdate = true;
  };

  /* ------------------------------------------------------------ impacts (décalcomanies) */
  function decalTex(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    if (kind === 'hole') {
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.25, 'rgba(10,8,6,.95)'); g.addColorStop(0.45, 'rgba(40,35,30,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    } else {
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`; x.beginPath(); x.arc(32 + (Math.random() - 0.5) * 30, 32 + (Math.random() - 0.5) * 30, 4 + Math.random() * 14, 0, 7); x.fill(); }
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(0.6, 'rgba(10,6,2,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function DecalPool(n, size, kind) {
    this.n = n; this.i = 0;
    const m = new T.MeshBasicMaterial({ map: decalTex(kind), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.im = new T.InstancedMesh(new T.PlaneGeometry(size, size), m, n);
    this.im.frustumCulled = false;
    this.im.renderOrder = 1;
    const z = new T.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) this.im.setMatrixAt(i, z);
    this.o = new T.Object3D();
  }
  DecalPool.prototype.add = function (p, n, s) {
    const o = this.o;
    o.position.set(p.x + n.x * 0.012, p.y + n.y * 0.012, p.z + n.z * 0.012);
    o.lookAt(p.x + n.x, p.y + n.y, p.z + n.z);
    o.rotateZ(Math.random() * 6.28);
    o.scale.setScalar(s || 1);
    o.updateMatrix();
    this.im.setMatrixAt(this.i, o.matrix);
    this.im.instanceMatrix.needsUpdate = true;
    this.i = (this.i + 1) % this.n;
  };
  DecalPool.prototype.clear = function () { const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < this.n; i++) this.im.setMatrixAt(i, z); this.im.instanceMatrix.needsUpdate = true; };

  /* ------------------------------------------------------------ traceurs */
  const _d = new T.Vector3(), _t = new T.Vector3();
  function Tracers(n) {
    this.list = [];
    const g = new T.BoxGeometry(1, 1, 1); g.translate(0, 0, -0.5);
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: GFX.hot(0xffd890, 4), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 3;
      this.list.push({ m, t: 0, a: new T.Vector3(), b: new T.Vector3(), len: 0 });
    }
    this.i = 0;
  }
  Tracers.prototype.add = function (a, b, col, w) {
    const tr = this.list[this.i]; this.i = (this.i + 1) % this.list.length;
    tr.a.copy(a); tr.b.copy(b); tr.len = a.distanceTo(b); tr.t = 0; tr.dur = Math.min(0.12, 0.03 + tr.len / 400); tr.w = 0.022 * (w || 1);
    tr.m.material.color.setHex(col || 0xffd890).multiplyScalar(4);
    tr.m.visible = true;
  };
  Tracers.prototype.update = function (dt) {
    for (const tr of this.list) {
      if (!tr.m.visible) continue;
      tr.t += dt;
      const k = tr.t / tr.dur;
      if (k >= 1) { tr.m.visible = false; continue; }
      // segment lumineux qui file vers la cible
      const seg = Math.min(tr.len, 3 + tr.len * 0.25);
      const head = Math.min(tr.len, k * (tr.len + seg));
      const tail = Math.max(0, head - seg);
      const m = tr.m;
      _d.subVectors(tr.b, tr.a).normalize();
      m.position.copy(tr.a).addScaledVector(_d, tail);
      _t.copy(m.position).sub(_d);
      m.lookAt(_t);
      m.scale.set(tr.w, tr.w, Math.max(0.01, head - tail));
      m.material.opacity = 1 - k * 0.5;
    }
  };

  /* ------------------------------------------------------------ système d'effets lié à une scène */
  GFX.attach = function (scene) {
    if (!GFX.fx) {
      GFX.fx = {
        add: new PSys(700, true), alpha: new PSys(500, false),
        holes: new DecalPool(180, 0.13, 'hole'), scorch: new DecalPool(20, 3.2, 'scorch'), tr: new Tracers(40),
        lights: [0, 1].map(() => ({ p: new T.Vector3(), c: new T.Color(), i: 0, d: 1, dist: 10 })), lt: [0, 0], li: 0, feu: new Feu(170),
      };
    }
    const F = GFX.fx;
    F.feu.L.length = 0; scene.add(F.feu.obj, F.add.obj, F.alpha.obj, F.holes.im, F.scorch.im);
    for (const t of F.tr.list) scene.add(t.m);
    F.holes.clear(); F.scorch.clear();
  };
  GFX.update = function (dt, camera, height) {
    const F = GFX.fx; if (!F) return;
    const sc = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    F.add.mat.uniforms.uScale.value = sc; F.alpha.mat.uniforms.uScale.value = sc;
    F.add.update(dt); F.alpha.update(dt); F.tr.update(dt); F.feu.mat.uniforms.uScale.value = sc; F.feu.update(dt, camera); if (DJ.GORE) DJ.GORE.update(dt, sc);
    for (let i = 0; i < 2; i++) { const l = F.lights[i]; if (F.lt[i] > 0) { F.lt[i] -= dt; DJ.A.lumiere(i, l.p, l.c, Math.max(0, (l.i * F.lt[i]) / l.d), l.dist); } else DJ.A.eteint(i); }
    if (GFX.shakeA > 0) GFX.shakeA = Math.max(0, GFX.shakeA - dt * 2.2);
  };
  GFX.flash = function (p, color, intensity, dist, dur) {
    const F = GFX.fx; if (!F) return;
    const i = F.li; F.li = (F.li + 1) % 2;
    const l = F.lights[i]; l.p.copy(p); l.c.setHex(color); l.dist = dist; l.d = dur; l.i = intensity * 0.16; F.lt[i] = dur;
  };
  GFX.tracer = (a, b, col, w) => GFX.fx && GFX.fx.tr.add(a, b, col, w);
  GFX.hole = (p, n) => GFX.fx && GFX.fx.holes.add(p, n, 0.7 + Math.random() * 0.6);
  GFX.scorchAt = (p) => GFX.fx && GFX.fx.scorch.add(p, { x: 0, y: 1, z: 0 }, 0.8 + Math.random() * 0.4);
  GFX.shake = (a) => { GFX.shakeA = Math.min(1.2, Math.max(GFX.shakeA, a)); };
  const R = Math.random;
  GFX.fxImpact = function (p, n, kind) {
    const F = GFX.fx; if (!F) return;
    if (kind === 'blood') {
      for (let i = 0; i < 6; i++) F.alpha.emit(p.x, p.y, p.z, (R() - 0.5) * 2 + n.x, (R() - 0.3) * 2, (R() - 0.5) * 2 + n.z, 0.35 + R() * 0.3, 0.12, 0.45, 0.35, 0.02, 0.02, 0.8, 3, 2);
      return;
    }
    if (kind === 'metal' || kind === 'shield') {
      for (let i = 0; i < 9; i++) F.add.emit(p.x, p.y, p.z, n.x * 3 + (R() - 0.5) * 5, n.y * 3 + R() * 4, n.z * 3 + (R() - 0.5) * 5, 0.2 + R() * 0.25, 0.06, 0.02, 3, 2.2, 0.8, 1, 1, 9);
      return;
    }
    for (let i = 0; i < 4; i++) F.add.emit(p.x, p.y, p.z, n.x * 2 + (R() - 0.5) * 4, n.y * 2 + R() * 3, n.z * 2 + (R() - 0.5) * 4, 0.12 + R() * 0.15, 0.05, 0.02, 2.5, 1.8, 0.8, 1, 1, 9);
    for (let i = 0; i < 3; i++) F.alpha.emit(p.x + n.x * 0.05, p.y + n.y * 0.05, p.z + n.z * 0.05, n.x * 0.8 + (R() - 0.5) * 0.6, n.y * 0.8 + R() * 0.6, n.z * 0.8 + (R() - 0.5) * 0.6, 0.5 + R() * 0.5, 0.12, 0.6, 0.55, 0.52, 0.48, 0.45, 2.5, -0.3);
  };
  GFX.fxMuzzle = function (p, d, k = 1) {
    const F = GFX.fx; if (!F) return;
    F.feu.emit(2, p.x + d.x * 0.25, p.y + d.y * 0.25, p.z + d.z * 0.25, 0.16 * k, 0.75 * k, 0.55, { vx: d.x * 1.3, vy: d.y * 1.3 + 0.35, vz: d.z * 1.3, rot: R() * 6.28, c: [0.5, 0.5, 0.52], a: 0.2, ent: 0.12 });
  };
  GFX.fxExplosion = function (p, big) {
    const F = GFX.fx; if (!F) return;
    const s = big ? 1.6 : 1;
    for (let i = 0; i < 3; i++) F.feu.emit(1, p.x + (R() - 0.5) * 0.7 * s, p.y + (0.8 + i * 0.35) * s, p.z + (R() - 0.5) * 0.7 * s, (2.6 + R()) * s, (4.2 + R()) * s, 0.75 + R() * 0.35, { rot: (R() - 0.5) * 5, vy: 0.8, c: [2.6, 2.2, 2], ent: 0.02 });
    for (let i = 0; i < 26; i++) F.add.emit(p.x, p.y + 0.3, p.z, (R() - 0.5) * 18, R() * 12, (R() - 0.5) * 18, 0.4 + R() * 0.6, 0.09, 0.03, 4, 2.4, 0.9, 1, 0.6, 9);
    for (let i = 0; i < 5; i++) F.feu.emit(2, p.x + (R() - 0.5) * 1.6 * s, p.y + (0.8 + R()) * s, p.z + (R() - 0.5) * 1.6 * s, 2.2 * s, 5 * s, 2.2 + R() * 1.4, { rot: R() * 6.28, vy: 0.7 + R() * 0.6, vx: (R() - 0.5) * 1.2, vz: (R() - 0.5) * 1.2, c: [0.22, 0.2, 0.19], a: 0.8, ent: 0.15 });
    GFX.flash(p, 0xff9a40, big ? 120 : 70, big ? 22 : 16, 0.35);
  };
  GFX.fxDust = function (p, n, col) {
    const F = GFX.fx; if (!F) return;
    for (let i = 0; i < n; i++) F.alpha.emit(p.x + (R() - 0.5) * 0.6, p.y, p.z + (R() - 0.5) * 0.6, (R() - 0.5) * 1.5, R() * 1.2, (R() - 0.5) * 1.5, 0.8 + R() * 0.8, 0.3, 1.2, col[0], col[1], col[2], 0.35, 2, -0.1);
  };
  GFX.fxGlass = function (p) {
    const F = GFX.fx; if (!F) return;
    for (let i = 0; i < 26; i++) F.add.emit(p.x + (R() - 0.5) * 2, p.y + (R() - 0.5) * 2, p.z + (R() - 0.5) * 2, (R() - 0.5) * 5, R() * 3, (R() - 0.5) * 5, 0.8 + R() * 0.6, 0.06, 0.04, 0.8, 1.4, 1.8, 0.9, 0.5, 9);
  };
  GFX.fxSplash = function (p) {
    const F = GFX.fx; if (!F) return;
    F.add.emit(p.x, 0.04, p.z, (R() - 0.5) * 0.6, 0.8 + R(), (R() - 0.5) * 0.6, 0.15, 0.05, 0.02, 0.5, 0.6, 0.8, 0.6, 1, 9);
  };
  GFX.fxMote = function (p) {
    const F = GFX.fx; if (!F) return;
    F.add.emit(p.x, p.y, p.z, (R() - 0.5) * 0.15, (R() - 0.5) * 0.08, (R() - 0.5) * 0.15, 4 + R() * 3, 0.035, 0.035, 0.5, 0.45, 0.35, 0.35, 0.1, 0);
  };
  GFX.fxFeu = function (p) {
    const F = GFX.fx; if (!F) return;
    F.add.emit(p[0] + (R() - 0.5) * 0.3, p[1], p[2] + (R() - 0.5) * 0.3, (R() - 0.5) * 0.3, 0.9 + R() * 0.9, (R() - 0.5) * 0.3, 0.4 + R() * 0.4, 0.34, 0.06, 2.6, 1.0 + R() * 0.4, 0.22, 0.7, 0.5, -0.4);
    if (R() < 0.12) F.add.emit(p[0], p[1] + 0.3, p[2], (R() - 0.5) * 0.8, 1.4 + R(), (R() - 0.5) * 0.8, 1.2, 0.03, 0.01, 4, 1.8, 0.4, 1, 0.4, -0.3);
  };
  GFX.fxSmoke = function (p, col) {
    const F = GFX.fx; if (!F) return;
    F.alpha.emit(p.x + (R() - 0.5) * 0.3, p.y, p.z + (R() - 0.5) * 0.3, (R() - 0.5) * 0.4, 0.6 + R() * 0.5, (R() - 0.5) * 0.4, 1.4 + R(), 0.4, 1.6, col ? col[0] : 0.1, col ? col[1] : 0.1, col ? col[2] : 0.1, 0.5, 0.6, -0.2);
  };
  GFX.fxSpark = function (p, n, col) {
    const F = GFX.fx; if (!F) return;
    for (let i = 0; i < n; i++) F.add.emit(p.x, p.y, p.z, (R() - 0.5) * 4, R() * 4, (R() - 0.5) * 4, 0.3 + R() * 0.4, 0.07, 0.02, col[0], col[1], col[2], 1, 1, 9);
  };

  /* ------------------------------------------------------------ ciel, ville au loin, mer, bassins */
  const BRUIT = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}`;
  const CIEL = `vec3 ciel(vec3 d,float dt){float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(y,.42));c+=uLueur*exp(-y*9.);
      float m=max(dot(d,uMoon),0.);vec2 q=d.xz/(d.y+.22)*1.5;float nu=fb(q+vec2(uT*.006,uT*.002));nu=smoothstep(uCouv,uCouv+.42,nu)*smoothstep(.0,.16,d.y);
      if(dt>0.){float r=acos(min(m,1.));float dq=smoothstep(.032,.030,r);vec2 mu=(d.xz-uMoon.xz)*40.;c+=uMoonC*dq*(1.6+.9*n2(mu*2.2)-.7*smoothstep(.45,.7,n2(mu+3.)))*(1.-nu*.75);
        if(uStars>0.&&d.y>0.){vec3 g=floor(d*210.);float s=fract(sin(dot(g,vec3(12.9898,78.233,37.719)))*43758.5453);vec3 f=fract(d*210.)-.5;c+=vec3(.9,.95,1.)*step(.9965,s)*max(0.,1.-dot(f,f)*7.)*(s-.996)*320.*y*(1.-nu)*(1.-dq);}}
      c+=uMoonC*(pow(m,220.)*.35+pow(m,18.)*.10);vec3 nc=uHor*1.1+uLueur*.6*exp(-y*5.)+uMoonC*(.05+.5*pow(m,7.));c=mix(c,nc,nu*.82);c+=vec3(.6,.7,1.)*uFlash*(.3+y+nu*1.4);
      if(d.y<0.)c=mix(uHor+uLueur,uHor*.35,min(1.,-d.y*4.));return c;}`;
  const UCIEL = 'uniform vec3 uTop,uHor,uMoon,uMoonC,uLueur;uniform float uStars,uFlash,uT,uCouv;';
  GFX.makeSky = function (th, cx, cz) {
    const g = new T.Group(), hor = new T.Color(th.skyHor || 0x101a30), ville = th.skyline ? 1 : 0.35;
    const u = (GFX.uCiel = { uTop: { value: new T.Color(th.skyTop || 0x02040c).multiplyScalar(1.6) }, uHor: { value: hor.clone().multiplyScalar(0.9) }, uLueur: { value: new T.Color(th.lueur || 0x5a3418).multiplyScalar(ville * 0.55) }, uMoon: { value: new T.Vector3(...(th.moonDir || [0.5, 0.45, -0.75])).normalize() }, uStars: { value: th.stars ? 1 : 0.4 }, uFlash: { value: 0 }, uMoonC: { value: new T.Color(th.moonCol || 0xfff2d0) }, uT: { value: 0 }, uCouv: { value: th.rain ? 0.12 : 0.42 } });
    const dome = new T.Mesh(new T.SphereGeometry(200, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `precision highp float;varying vec3 vD;${UCIEL}${BRUIT}${CIEL}void main(){gl_FragColor=vec4(ciel(normalize(vD),1.),1.);}` }));
    dome.renderOrder = -10; dome.frustumCulled = false; g.add(dome); g.userData.dome = dome;
    const stat = new T.Group(), A = DJ.A; let sd = 5; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    if (th.skyline) {
      // ville au loin : immeubles à retraits, façades éclairées, feux rouges sur les toits
      const b = { p: [], n: [], u: [], c: [], i: [] }, r = { p: [], n: [], u: [], c: [], i: [] }, arc = th.skyline.arc || [0, Math.PI * 2], N = Math.round(((arc[1] - arc[0]) / 6.283) * 210), hk = th.skyline.h || 40;
      const boite = (x, y, z, w, h, d, ry, cas, k, br) => {
        const [cu, cv, cw, ch] = cas, cs = Math.cos(ry), sn = Math.sin(ry);
        for (const [nx, nz, W] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) {
          const tx = nz || 0, tz = -nx || 0, ox = nx * w / 2, oz = nz * d / 2, a = b.p.length / 3, s0 = Math.min(1, W / 38), s1 = Math.min(1, h / 48);
          for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { const px = ox + tx * i * W, pz = oz + tz * i * W; b.p.push(x + px * cs + pz * sn, y + j * h, z - px * sn + pz * cs); b.n.push(0, 0, 1); b.u.push(cu + cw * (i + 0.5) * s0, cv + ch * (1 - j * s1)); const l = br * (0.75 + 0.35 * (nx * 0.6 + nz * 0.3)); b.c.push(l * k[0], l * k[1], l * k[2]); }
          b.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
        }
      };
      for (let i = 0; i < N; i++) {
        const a = arc[0] + (arc[1] - arc[0]) * R(), loin = R(), rr = 92 + loin * 80, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, w = 9 + R() * 13, d = 9 + R() * 13, h = (7 + Math.pow(R(), 2.2) * hk * 1.35) * (0.8 + loin * 0.5), cas = A.inf.planche['ville' + Math.floor(R() * 4)], br = 1.5 - loin * 0.75, k = [1, 0.97 - loin * 0.04, 0.95 + loin * 0.1];
        boite(x, -4, z, w, h, d, -a, cas, k, br); if (h > 26) { const h2 = h * (0.18 + R() * 0.2); boite(x, h - 4, z, w * 0.62, h2, d * 0.62, -a, cas, k, br); if (R() < 0.7) { const q = r.p.length / 3, y = h + h2 - 2; for (const [u1, v1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { r.p.push(x - Math.sin(a) * u1 * 0.45, y + v1 * 0.45, z + Math.cos(a) * u1 * 0.45); r.n.push(0, 0, 1); r.u.push(0, 0); r.c.push(5, 0.4, 0.3); } r.i.push(q, q + 1, q + 2, q, q + 2, q + 3); } }
      }
      const im = new T.Mesh(DJ.LX.geom(b), new T.MeshBasicMaterial({ map: A.pl, vertexColors: true, fog: false, side: T.DoubleSide })); im.frustumCulled = false; stat.add(im);
      if (r.p.length) { const m = new T.Mesh(DJ.LX.geom(r), new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide })); m.frustumCulled = false; stat.add(m); }
    }
    if (th.hills) {
      // collines en plusieurs plans, villages éclairés
      for (const [r, h, c, sd2] of [[185, 34, 0.75, 1], [150, 21, 0.5, 4], [118, 11, 0.32, 9]]) {
        const p = [], ix = [], n = 128, H = (a) => h * (0.35 + 0.45 * Math.sin(a * 2 + sd2) ** 2 + 0.25 * Math.sin(a * 5 + sd2 * 2) ** 2 + 0.06 * Math.sin(a * 23 + sd2) + 0.05 * Math.sin(a * 41)); for (let i = 0; i <= n; i++) { const a = (i / n) * 6.28319; p.push(cx + Math.cos(a) * r, -4, cz + Math.sin(a) * r, cx + Math.cos(a) * r, H(a), cz + Math.sin(a) * r); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
        const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix); const m = new T.Mesh(G, new T.MeshBasicMaterial({ color: hor.clone().multiplyScalar(c).add(new T.Color(0x05080a)), fog: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = -5; stat.add(m);
        const q = [], qc = []; for (let i = 0; i < 90; i++) { const a = Math.floor(R() * 9) * 0.7 + R() * 0.35 + sd2, y = R() * 0.62 * H(a); q.push(cx + Math.cos(a) * (r - 1), y, cz + Math.sin(a) * (r - 1)); const w = R(), l = 0.4 + R(); qc.push(1.3 * l, (w < 0.7 ? 0.85 : 1.1) * l, (w < 0.7 ? 0.45 : 1.2) * l); } const Q = new T.BufferGeometry(); Q.setAttribute('position', new T.Float32BufferAttribute(q, 3)); Q.setAttribute('color', new T.Float32BufferAttribute(qc, 3)); const P = new T.Points(Q, new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false })); P.frustumCulled = false; stat.add(P);
      }
    }
    g.userData.stat = stat; return g;
  };
  GFX.makeSea = function (th, cx, cz) {
    const m = new T.Mesh(new T.PlaneGeometry(900, 900, 1, 1), new T.ShaderMaterial({ fog: false, uniforms: Object.assign({ uCol: { value: new T.Color(th.seaCol || 0x04101e) }, uCam: { value: new T.Vector3() }, uCote: { value: th.skyline ? 1 : 0.25 } }, GFX.uCiel),
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp float;varying vec3 vW;uniform vec3 uCol,uCam;uniform float uCote;${UCIEL}${BRUIT}${CIEL}
        float ho(vec2 p){float t=uT;return n2(p*.32+vec2(t*.25,t*.12))*1.1+n2(p*.9-vec2(t*.35,-t*.3))*.42+n2(p*2.6+vec2(-t*.6,t*.5))*.14+n2(p*6.5+t*.9)*.04;}
        void main(){vec3 v=normalize(vW-uCam);float d=length(vW.xz-uCam.xz),e=.12+d*.004,k=1./(1.+d*.02);vec2 p=vW.xz;float a=ho(p),b=ho(p+vec2(e,0.)),c=ho(p+vec2(0.,e));
          vec3 n=normalize(vec3((a-b)/e*.32*k,1.,(a-c)/e*.32*k));vec3 r=reflect(v,n);r.y=abs(r.y)+.02;r=normalize(r);float f=.03+.97*pow(1.-max(dot(-v,n),0.),5.);
          vec3 co=mix(uCol*1.4+vec3(.0,.012,.014)*a,ciel(r,0.),f);float s=max(dot(r,uMoon),0.);co+=uMoonC*(pow(s,420.)*7.+pow(s,40.)*.22)*(.3+f*2.);
          // reflets des lumières de la côte
          float ang=atan(r.z,r.x)*46.;float li=step(.72,h2(vec2(floor(ang),3.)))*exp(-pow(fract(ang)-.5,2.)*18.);co+=mix(vec3(1.,.62,.28),vec3(.6,.8,1.),h2(vec2(floor(ang),9.)))*li*uCote*.55*smoothstep(.16,.02,r.y)*f*3.*(.6+.8*n2(p*1.7+uT));
          co=mix(co,uHor*.8+uLueur*.5,smoothstep(120.,420.,d));gl_FragColor=vec4(co,1.);}` }));
    m.rotation.x = -Math.PI / 2; m.position.set(cx, -0.6, cz); m.frustumCulled = false; return m;
  };
  // piscine : carrelage vu à travers l'eau, caustiques, reflet du ciel
  GFX.bassin = function (L, cells) {
    const C = 2.5, b = { p: [], n: [], u: [], i: [] }; for (const [x, z] of cells) { const a = b.p.length / 3; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { b.p.push((x + i) * C, -0.12, (z + j) * C); b.n.push(0, 1, 0); b.u.push(0, 0); } b.i.push(a, a + 2, a + 1, a, a + 3, a + 2); }
    const m = new T.Mesh(DJ.LX.geom(b), new T.ShaderMaterial({ uniforms: { tC: { value: L.matC('carrelage') }, uT: { value: 0 }, uHor: { value: new T.Color(L.th.skyHor) }, uP: { value: L.th.rain ? 1 : 0 } }, vertexShader: 'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `precision highp float;varying vec3 vW;uniform sampler2D tC;uniform float uT,uP;uniform vec3 uHor;${BRUIT}
        float ho(vec2 p){float g=0.;if(uP>0.){vec2 q=p*1.6,i=floor(q);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=i+vec2(a,b);float r=h2(c),t=fract(uT*.9+r),d=length(q-c-vec2(h2(c+3.),h2(c+7.)));g+=sin((d-t*1.2)*26.)*exp(-abs(d-t*1.2)*9.)*(1.-t)*.12;}}return n2(p*1.1+uT*.35)*.5+n2(p*2.7-uT*.5)*.2+g;}
        void main(){vec3 v=normalize(vW-cameraPosition);vec2 p=vW.xz;float a=ho(p),b=ho(p+vec2(.06,0.)),c=ho(p+vec2(0.,.06));vec3 n=normalize(vec3((a-b)*2.4,1.,(a-c)*2.4));vec3 r=refract(v,n,.75);vec2 q=p+r.xz/max(.2,-r.y)*1.5;
          float w=n2(q*1.9+uT*.4)+n2(q*2.3-uT*.33);float ca=pow(1.-abs(w-1.),7.);vec3 t=texture2D(tC,q*.55).rgb;float pr=.55+.45*n2(q*.35);vec3 co=t*vec3(.04,.42,.5)*(.55*pr+ca*.85);
          float f=.03+.97*pow(1.-max(dot(-v,n),0.),5.);vec3 rr=reflect(v,n);co=mix(co,uHor*1.2+vec3(1.,.6,.3)*.15*pow(n2(rr.xz*7.),4.),f);gl_FragColor=vec4(co,1.);}` })); L.anim.push((dt) => { m.material.uniforms.uT.value += dt; }); return m;
  };
})();
