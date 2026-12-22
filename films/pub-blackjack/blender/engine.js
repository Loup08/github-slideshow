/* Le moteur d'image : chaque image = N rendus décalés (temps, objectif, sous-pixel, lampe) additionnés en flottant,
   d'où un vrai flou de bougé, une vraie profondeur de champ et des ombres douces ; puis halo, courbe de film, grain. */
const W = 1080, H = 1920;
const R = new THREE.WebGLRenderer({antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.outputEncoding = THREE.LinearEncoding; R.toneMapping = THREE.NoToneMapping;
const HF = THREE.HalfFloatType, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, {type: HF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...(o.depthBuffer ? {depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType)} : {}), ...o});
const FSG = new THREE.PlaneGeometry(2, 2), FSC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), FSM = new THREE.Mesh(FSG), FSS = new THREE.Scene(); FSM.frustumCulled = false; FSS.add(FSM);
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const fx = (frag, uniforms = {}, o = {}) => new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + frag, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, x]) => [k, {value: x}])), depthTest: false, depthWrite: false, toneMapped: false, ...o});
const blit = (m, target, u = {}) => { for (const k in u) m.uniforms[k].value = u[k]; FSM.material = m; R.setRenderTarget(target); R.render(FSS, FSC); };
const add = fx('uniform sampler2D t; uniform vec2 j; uniform float w; void main(){ gl_FragColor = vec4(min(texture2D(t, v + j).rgb, vec3(24.)) * w, w); }', {t: null, j: new THREE.Vector2(), w: 1}, {transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation});
/* occlusion ambiante : 7 points tirés au sort à chaque sous-rendu, adoucis par l'accumulation */
const addAO = fx(`uniform sampler2D t, d; uniform vec2 j, res; uniform float w, near, far, rot, th, asp, ao; float lin(vec2 q){ float z = texture2D(d, q).x * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
void main(){ vec2 q = v + j; vec3 c = min(texture2D(t, q).rgb, vec3(24.)); float z = lin(q), o = 0.; if (z < far * .9) { vec2 k = vec2(1. / asp, 1.) / (2. * th * z); float dzx = lin(q + vec2(2. * res.x, 0.)) - z, dzy = lin(q + vec2(0., 2. * res.y)) - z, ex = lin(q - vec2(2. * res.x, 0.)) - z, ey = lin(q - vec2(0., 2. * res.y)) - z; if (abs(ex) < abs(dzx)) dzx = -ex; if (abs(ey) < abs(dzy)) dzy = -ey; vec2 g = vec2(dzx, dzy) / (2. * res);
 for (int i = 0; i < 7; i++) { float a = rot + float(i) * 2.39996, r = .42 * (float(i) + .6) / 7.; vec2 e = vec2(cos(a), sin(a)) * r * k; float dz = z + dot(g, e) - lin(q + e); o += clamp(dz * 1.6 / r - .08, 0., 1.) * smoothstep(1.1, .35, dz); } o = 1. - ao * o / 7.; } else o = 1.; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * mix(o, 1., smoothstep(1., 3., l)) * w, w); }`, {t: null, d: null, j: new THREE.Vector2(), res: new THREE.Vector2(), w: 1, near: .05, far: 60, rot: 0, th: 1, asp: 1, ao: .9}, {transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation});
const DN = 'uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 s = texture2D(t, v + vec2(x, y) * px).rgb; if (th > 0.) { s = min(s, vec3(9.)); float l = max(s.r, max(s.g, s.b)); s *= smoothstep(th * .75, th * 2.2, l); } float k = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); c += s * k; } gl_FragColor = vec4(c / 16., 1.); }';
const down = fx(DN, {t: null, px: new THREE.Vector2(), th: 0});
const up = fx('uniform sampler2D t; uniform vec2 px; uniform float w; void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float k = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); c += texture2D(t, v + vec2(x, y) * px).rgb * k; } gl_FragColor = vec4(c / 16. * w, 1.); }', {t: null, px: new THREE.Vector2(), w: 1}, {transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation});
const post = fx(`uniform sampler2D t, b; uniform float ex, bl, vg, seed, gr, sat, wash; uniform vec3 tint, wcol;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33 + seed); return fract((q.x + q.y) * q.z); }
vec3 film(vec3 x){ // AgX (approximation de B. Wrensch), un peu plus contrasté
 mat3 A = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104), B = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
 x = clamp((log2(max(A * x, vec3(1e-10))) + 12.47393) / 16.5, 0., 1.); vec3 p = x * x, q = p * p; x = 15.5 * q * p - 40.14 * q * x + 31.96 * q - 6.868 * p * x + .4298 * p + .1191 * x - .00232;
 x = pow(max(x, vec3(0.)), vec3(1.22)) * 1.04; float l = dot(x, vec3(.2126, .7152, .0722)); x = l + 1.22 * (x - l); return clamp(B * x, 0., 1.); }
void main(){ vec3 c = texture2D(t, v).rgb + texture2D(b, v).rgb * bl; vec2 d = (v - .5) * vec2(.72, 1.); c *= tint * ex * mix(1., smoothstep(.78, .18, length(d)), vg); c = mix(c, wcol, wash); c = film(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); 
 float n = h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 71.7) - 1.; c += n * gr * (1. - .6 * l); gl_FragColor = vec4(c, 1.); }`, {t: null, b: null, ex: 1, bl: .06, vg: .5, seed: 0, gr: .03, sat: 1.05, wash: 0, tint: new THREE.Vector3(1, 1, 1), wcol: new THREE.Vector3(0, 0, 0)});
let RS_ = 2 / 3, RT = null, ACC = null, CH = [];
function targets(scale, out = 1) { RS_ = scale; [RT, ACC, ...CH].forEach(x => x && x.dispose()); RT = rt(Math.round(W * scale), Math.round(H * scale), {depthBuffer: true}); ACC = rt(W * out, H * out); CH = Array.from({length: 7}, (_, i) => rt(Math.max(2, W * out >> i + 1), Math.max(2, H * out >> i + 1))); R.setSize(W * out, H * out, false); }
function finish(o, target = null) {
  let src = ACC; CH.forEach((c, i) => { blit(down, c, {t: src.texture, px: new THREE.Vector2(1 / src.width, 1 / src.height), th: i ? 0 : 1.1}); src = c; });
  for (let i = CH.length - 2; i >= 0; i--) blit(up, CH[i], {t: CH[i + 1].texture, px: new THREE.Vector2(1 / CH[i + 1].width, 1 / CH[i + 1].height), w: .92});
  blit(post, target, {t: ACC.texture, b: CH[0].texture, ...o});
}
const seqs = n => Array.from({length: n}, (_, s) => { const p = (s + .5) / n, f = x => x - Math.floor(x), a = f(.5 + s * .7548776662), b = f(.5 + s * .5698402910), rr_ = Math.sqrt((s + .5) / n), th = s * 2.39996323, q = (s * 5 + 3) % n; return {u: (q + .5) / n - .5, jx: a - .5, jy: b - .5, lx: rr_ * Math.cos(th), ly: rr_ * Math.sin(th), la: f(s * .618034) * 6.2832, lr: Math.sqrt(f(.25 + s * .41421356))}; });
const SH_T = .5 / 30, tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3();
// pose(T) → {scene, cam, focus, ap, plate, key, keySize, post…}
function shoot(T, N, pose, blurT = SH_T) {
  blit(add, ACC, {w: 0, t: null}); R.setRenderTarget(ACC); R.setClearColor(0, 0); R.clear(true, false, false); let o;
  for (const s of seqs(N)) {
    o = pose(T + s.u * blurT); const c = o.cam; c.updateProjectionMatrix(); c.updateMatrixWorld();
    c.matrixWorld.extractBasis(tmpA, tmpB, tmpC); const ox = s.lx * o.ap, oy = s.ly * o.ap, th = Math.tan(c.fov * Math.PI / 360), sv = c.position.clone();
    c.position.addScaledVector(tmpA, ox).addScaledVector(tmpB, oy); const e = c.projectionMatrix.elements;
    e[8] += -ox / (o.focus * th * c.aspect) + 2 * s.jx / RT.width; e[9] += -oy / (o.focus * th) + 2 * s.jy / RT.height + (o.shift || 0); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
    let kp; if (o.key) { kp = o.key.position.clone(); o.key.position.x += Math.cos(s.la) * s.lr * o.keySize; o.key.position.z += Math.sin(s.la) * s.lr * o.keySize; o.key.updateMatrixWorld(); }
    if (o.before) o.before(s, c); if (o.plate) o.plate(RT); else { R.setRenderTarget(RT); R.setClearColor(0, 1); R.clear(true, true, false); }
    R.setRenderTarget(RT); if (o.plate) R.clear(false, true, false); R.shadowMap.needsUpdate = true; if (o.scene) R.render(o.scene, c);
    c.position.copy(sv); if (kp) o.key.position.copy(kp); if (o.ao) blit(addAO, ACC, {t: RT.texture, d: RT.depthTexture, j: new THREE.Vector2(-s.jx / RT.width, -s.jy / RT.height), res: new THREE.Vector2(1 / RT.width, 1 / RT.height), w: 1 / N, near: c.near, far: c.far, rot: s.la, th, asp: c.aspect, ao: o.ao}); else blit(add, ACC, {t: RT.texture, j: new THREE.Vector2(-s.jx / RT.width, -s.jy / RT.height), w: 1 / N});
  }
  o = pose(T); o.cam.updateProjectionMatrix(); if (o.shift) { o.cam.projectionMatrix.elements[9] += o.shift; o.cam.projectionMatrixInverse.copy(o.cam.projectionMatrix).invert(); } o.cam.updateMatrixWorld(); return o;
}
/* fond flou : une vue du salon passée dans un vrai disque de confusion */
const bokeh = fx('uniform sampler2D t; uniform vec2 rad; void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 420; i++) { float r = sqrt((float(i) + .5) / 420.), a = float(i) * 2.39996323; float k = .75 + .55 * smoothstep(.6, 1., r); c += min(texture2D(t, v + vec2(cos(a), sin(a)) * r * rad).rgb, vec3(60.)) * k; w += k; } gl_FragColor = vec4(c / w, 1.); }', {t: null, rad: new THREE.Vector2()});
const soft = fx('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); float w = 0.; for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) { float k = exp(-float(x * x + y * y) / 5.); c += texture2D(t, v + vec2(x, y) * px).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.); }', {t: null, px: new THREE.Vector2()});
const PW_ = 1080, PH_ = 1536;
function plate(scene, cam, radius) { const a = rt(PW_, PH_, {depthBuffer: true}), b = rt(PW_, PH_), c = rt(PW_, PH_); R.setRenderTarget(a); R.setClearColor(0, 1); R.clear(true, true, false); cam.aspect = PW_ / PH_; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.render(scene, cam); blit(bokeh, b, {t: a.texture, rad: new THREE.Vector2(radius / PW_, radius / PH_)}); blit(soft, c, {t: b.texture, px: new THREE.Vector2(1.2 / PW_, 1.2 / PH_)}); a.dispose(); b.dispose(); return c.texture; }
// plates side by side: x = 0 shows a, x = 1 shows b (whip pan between them)
const plateM = fx('uniform sampler2D a, b; uniform vec4 xf; uniform vec3 g; void main(){ vec2 q = (v - .5) * vec2(.703 * .82, .82) * xf.z + .5 + vec2(0., xf.y); q.x += xf.x; float s = q.x; vec3 c = s < 1. ? texture2D(a, vec2(s, q.y)).rgb : texture2D(b, vec2(s - 1., q.y)).rgb; gl_FragColor = vec4(c * g, 1.); }', {a: null, b: null, xf: new THREE.Vector4(0, 0, 1, 0), g: new THREE.Vector3(1, 1, 1)});
