/* DOUBLE JEU — rendu : post-traitement (bloom, étalonnage), particules, impacts, traceurs, ciel, lumières flash. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE;
  const GFX = (DJ.GFX = { post: false, q: 1, shakeA: 0, time: 0 });

  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const SH = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 vUv;' + fs, uniforms: u, depthTest: false, depthWrite: false });

  GFX.init = function (canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.ACESFilmicToneMapping;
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
      bright: SH('uniform sampler2D tSrc;uniform vec2 uTexel;uniform float uThr;void main(){vec3 c=.25*(texture2D(tSrc,vUv+uTexel*vec2(-1.,-1.)).rgb+texture2D(tSrc,vUv+uTexel*vec2(1.,-1.)).rgb+texture2D(tSrc,vUv+uTexel*vec2(-1.,1.)).rgb+texture2D(tSrc,vUv+uTexel*vec2(1.,1.)).rgb);c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));float k=max(l-uThr,0.)/max(l,1e-4);gl_FragColor=vec4(c*k,1.);}',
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
          c*=uExp*(1.+uFlash)*1.6667;c=aces(c);
          float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=clamp((c-.5)*uCon+.5,0.,1.);c*=uTint;c+=uLift*(1.-c);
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
    const samples = q >= 2 ? Math.min(4, GFX.maxSamples) : 0;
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
    tr.a.copy(a); tr.b.copy(b); tr.len = a.distanceTo(b); tr.t = 0; tr.dur = Math.min(0.12, 0.03 + tr.len / 400); tr.w = w || 0.022;
    tr.m.material.color.copy(col || GFX.hot(0xffd890, 4));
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
        lights: [new T.PointLight(0xffc070, 0, 12, 1.6), new T.PointLight(0xffc070, 0, 12, 1.6)], lt: [0, 0], li: 0,
      };
    }
    const F = GFX.fx;
    scene.add(F.add.obj, F.alpha.obj, F.holes.im, F.scorch.im, F.lights[0], F.lights[1]);
    for (const t of F.tr.list) scene.add(t.m);
    F.holes.clear(); F.scorch.clear();
  };
  GFX.update = function (dt, camera, height) {
    const F = GFX.fx; if (!F) return;
    const sc = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    F.add.mat.uniforms.uScale.value = sc; F.alpha.mat.uniforms.uScale.value = sc;
    F.add.update(dt); F.alpha.update(dt); F.tr.update(dt);
    for (let i = 0; i < 2; i++) { if (F.lt[i] > 0) { F.lt[i] -= dt; F.lights[i].intensity = Math.max(0, F.lights[i].userData.i * (F.lt[i] / F.lights[i].userData.d)); } else F.lights[i].intensity = 0; }
    if (GFX.shakeA > 0) GFX.shakeA = Math.max(0, GFX.shakeA - dt * 2.2);
  };
  GFX.flash = function (p, color, intensity, dist, dur) {
    const F = GFX.fx; if (!F) return;
    const i = F.li; F.li = (F.li + 1) % 2;
    const l = F.lights[i];
    l.position.copy(p); l.color.setHex(color); l.distance = dist; l.userData = { i: intensity, d: dur }; l.intensity = intensity; F.lt[i] = dur;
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
  GFX.fxMuzzle = function (p, d) {
    const F = GFX.fx; if (!F) return;
    for (let i = 0; i < 2; i++) F.alpha.emit(p.x, p.y, p.z, d.x * 1.5 + (R() - 0.5) * 0.4, d.y * 1.5 + 0.3, d.z * 1.5 + (R() - 0.5) * 0.4, 0.5, 0.06, 0.4, 0.6, 0.6, 0.62, 0.22, 3, -0.4);
  };
  GFX.fxExplosion = function (p, big) {
    const F = GFX.fx; if (!F) return;
    const s = big ? 1.6 : 1;
    for (let i = 0; i < 14; i++) F.add.emit(p.x, p.y + 0.4, p.z, (R() - 0.5) * 7 * s, R() * 6 * s, (R() - 0.5) * 7 * s, 0.35 + R() * 0.35, 1.8 * s, 0.4, 4, 1.6 + R(), 0.4, 1, 4, -1);
    for (let i = 0; i < 26; i++) F.add.emit(p.x, p.y + 0.3, p.z, (R() - 0.5) * 18, R() * 12, (R() - 0.5) * 18, 0.4 + R() * 0.6, 0.09, 0.03, 4, 2.4, 0.9, 1, 0.6, 9);
    for (let i = 0; i < 18; i++) F.alpha.emit(p.x + (R() - 0.5), p.y + 0.5, p.z + (R() - 0.5), (R() - 0.5) * 3, 1 + R() * 2.5, (R() - 0.5) * 3, 1.8 + R() * 1.6, 1.2 * s, 3.4 * s, 0.12, 0.11, 0.1, 0.75, 1.2, -0.25);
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
  GFX.fxSmoke = function (p, col) {
    const F = GFX.fx; if (!F) return;
    F.alpha.emit(p.x + (R() - 0.5) * 0.3, p.y, p.z + (R() - 0.5) * 0.3, (R() - 0.5) * 0.4, 0.6 + R() * 0.5, (R() - 0.5) * 0.4, 1.4 + R(), 0.4, 1.6, col ? col[0] : 0.1, col ? col[1] : 0.1, col ? col[2] : 0.1, 0.5, 0.6, -0.2);
  };
  GFX.fxSpark = function (p, n, col) {
    const F = GFX.fx; if (!F) return;
    for (let i = 0; i < n; i++) F.add.emit(p.x, p.y, p.z, (R() - 0.5) * 4, R() * 4, (R() - 0.5) * 4, 0.3 + R() * 0.4, 0.07, 0.02, col[0], col[1], col[2], 1, 1, 9);
  };

  /* ------------------------------------------------------------ ciel, ville au loin, mer */
  GFX.makeSky = function (th, cx, cz) {
    const g = new T.Group();
    const top = new T.Color(th.skyTop || 0x02040c), hor = new T.Color(th.skyHor || th.sky || 0x101a30);
    const md = new T.Vector3(...(th.moonDir || [0.5, 0.45, -0.75])).normalize();
    const dome = new T.Mesh(new T.SphereGeometry(150, 32, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: top }, uHor: { value: hor }, uMoon: { value: md }, uStars: { value: th.stars ? 1 : 0 }, uFlash: { value: 0 }, uMoonC: { value: new T.Color(th.moonCol || 0xfff2d0) } },
      vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `precision highp float;varying vec3 vD;uniform vec3 uTop,uHor,uMoon,uMoonC;uniform float uStars,uFlash;
        float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
        void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(y,.55));
          float m=max(dot(d,uMoon),0.);c+=uMoonC*(pow(m,900.)*6.+pow(m,40.)*.18+pow(m,6.)*.05);
          if(uStars>0.&&d.y>0.){vec3 q=floor(d*260.);float s=h(q);if(s>.996)c+=vec3(1.)*(s-.996)*250.*y;}
          c+=vec3(.6,.7,1.)*uFlash*(.4+y);
          if(d.y<0.)c=mix(uHor,uHor*.4,min(1.,-d.y*4.));
          gl_FragColor=vec4(c,1.);}`,
    }));
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    g.add(dome);
    g.userData.dome = dome;
    const stat = new T.Group();
    if (th.skyline) {
      // immeubles éclairés au loin (une seule instance)
      const c = document.createElement('canvas'); c.width = 64; c.height = 128;
      const x = c.getContext('2d');
      x.fillStyle = '#05070c'; x.fillRect(0, 0, 64, 128);
      for (let j = 4; j < 124; j += 8) for (let i = 4; i < 60; i += 8) if (Math.random() < 0.32) { const w = Math.random(); x.fillStyle = w < 0.6 ? '#ffd890' : w < 0.85 ? '#a8d0ff' : '#ff9a60'; x.globalAlpha = 0.5 + Math.random() * 0.5; x.fillRect(i, j, 4, 4); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter;
      const n = 90;
      const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
      const im = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ map: t, fog: false, color: new T.Color(1.4, 1.3, 1.2) }), n);
      const o = new T.Object3D();
      const arc = th.skyline.arc || [0, Math.PI * 2];
      for (let i = 0; i < n; i++) {
        const a = arc[0] + (arc[1] - arc[0]) * Math.random(), rr = 95 + Math.random() * 40;
        o.position.set(cx + Math.cos(a) * rr, -2, cz + Math.sin(a) * rr);
        o.rotation.y = -a;
        o.scale.set(6 + Math.random() * 12, 8 + Math.random() * (th.skyline.h || 40), 6 + Math.random() * 10);
        o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      }
      im.frustumCulled = false;
      stat.add(im);
    }
    if (th.hills) {
      const pts = [];
      for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push(a); }
      const geo = new T.BufferGeometry(), pos = [];
      for (let i = 0; i < 64; i++) {
        const a0 = pts[i], a1 = pts[i + 1], r = 135;
        const h0 = 10 + Math.sin(a0 * 3) * 6 + Math.sin(a0 * 7 + 1) * 4, h1 = 10 + Math.sin(a1 * 3) * 6 + Math.sin(a1 * 7 + 1) * 4;
        const p = (a, h) => [cx + Math.cos(a) * r, h, cz + Math.sin(a) * r];
        pos.push(...p(a0, -3), ...p(a1, -3), ...p(a1, h1), ...p(a0, -3), ...p(a1, h1), ...p(a0, h0));
      }
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: th.hills, fog: false, side: T.DoubleSide }));
      m.frustumCulled = false;
      stat.add(m);
    }
    g.userData.stat = stat;
    return g;
  };
  GFX.makeSea = function (th, cx, cz) {
    const m = new T.Mesh(new T.PlaneGeometry(500, 500, 1, 1), new T.ShaderMaterial({
      fog: false, transparent: false,
      uniforms: { uT: { value: 0 }, uCol: { value: new T.Color(th.seaCol || 0x04101e) }, uMoon: { value: new T.Vector3(...(th.moonDir || [0.5, 0.45, -0.75])).normalize() }, uCam: { value: new T.Vector3() }, uHor: { value: new T.Color(th.skyHor || th.sky) } },
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp float;varying vec3 vW;uniform float uT;uniform vec3 uCol,uMoon,uCam,uHor;
        void main(){vec3 v=normalize(vW-uCam);float w=sin(vW.x*.7+uT*1.3)*.5+sin(vW.z*.9-uT*1.1)*.5+sin((vW.x+vW.z)*2.3+uT*2.)*.25;
          vec3 n=normalize(vec3(w*.06,1.,cos(vW.z*.8+uT)*.05));vec3 r=reflect(v,n);float s=pow(max(dot(r,uMoon),0.),60.);
          float f=pow(1.-max(dot(-v,n),0.),3.);vec3 c=mix(uCol,uHor,f*.8)+vec3(1.,.95,.8)*s*2.5;
          float d=length(vW.xz-uCam.xz);c=mix(c,uHor,smoothstep(60.,220.,d));gl_FragColor=vec4(c,1.);}`,
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, -0.6, cz);
    m.frustumCulled = false;
    return m;
  };
})();
