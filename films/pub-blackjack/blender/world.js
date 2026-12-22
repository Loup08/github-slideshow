/* Le salon cuit dans Blender, les reflets, les cartes et les jetons. */
const A_ = 'assets/', RS = 7, NB = 8, HT = .86, BJR = 1.18, HX = 40, TAU_ = Math.PI * 2, CW = .0865, CR_ = .0325, CT_ = .0052;
const sc3 = new THREE.Scene(), studio = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .05, 60), scam = new THREE.PerspectiveCamera(35, W / H, .1, 100);
const zup = new THREE.Group(); zup.rotation.x = -Math.PI / 2; sc3.add(zup);
const stG = Array.from({length: 8}, (_, i) => { const g = new THREE.Group(), a = i / 8 * TAU_; g.rotation.z = -a; g.position.set(RS * Math.sin(a), RS * Math.cos(a), 0); zup.add(g); return g; });
// station frame (x right, y to the wall, z up) → world ; i may be fractional
const loc = (i, x, y, z) => { const a = i / 8 * TAU_, X = x * Math.cos(a) + (RS + y) * Math.sin(a), Y = -x * Math.sin(a) + (RS + y) * Math.cos(a); return new THREE.Vector3(X, z, -Y); };
const col = h => new THREE.Color(h).convertSRGBToLinear();
const TL = new THREE.TextureLoader(), waits = [], tex = (n, srgb = true) => { const t = TL.load(A_ + 'tex/' + n + '.png', undefined, undefined, () => console.error('texture', n)); waits.push(new Promise(ok => { const w = () => t.image && t.image.complete ? ok() : setTimeout(w, 30); w(); })); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
const TEXC = {}, T_ = (n, s) => TEXC[n] || (TEXC[n] = tex(n, s));
/* baked materials: the light map gives the diffuse light, the probe gives the reflections, held back where the baked light is weak; the lamp only casts the shadows of what moves */
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= all\(/g, 'bakeSh *= all(').replace(/RE_Direct\( directLight, geometry, material, reflectedLight \);/g, '');
function bakedMat(m, lm, o = {}) {
  m.lightMap = lm; m.lightMapIntensity = 1; m.envMapIntensity = o.env || 1;
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'float bakeSh = 1.;\n' + LFB)
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('irradiance += lightMapIrradiance;', 'float bakeL = dot(lightMapIrradiance, vec3(.3, .6, .1)) / PI; lightMapIrradiance *= mix(.30, 1., bakeSh); irradiance += lightMapIrradiance;') + '\n iblIrradiance = vec3(0.); float bakeO = mix(.16, 1., smoothstep(0., .4, bakeL)) * mix(.55, 1., bakeSh); radiance = radiance * bakeO + lightMapIrradiance / PI * 1.15 * metalnessFactor;\n#ifdef CLEARCOAT\n clearcoatRadiance *= bakeO;\n#endif\n'); };
  m.customProgramCacheKey = () => 'baked'; return m;
}
const HDR = {E_bulb: ['#ffcf8a', 9], E_shade: ['#ffdca8', 4.2], E_cove: ['#ffb860', 3.2], E_sconce: ['#ffc67e', 3.4], E_line: ['#ff2a20', 2.4], E_btn: ['#ffb040', 1.7], E_btnr: ['#ff2a18', 2], E_sign: ['#ffbe5c', 1.75], E_beacon: ['#ff8a40', 3], E_key: ['#ffd070', 1.5], E_keyr: ['#ff3020', 1.8]};
const hdrM = {}, hdrMat = n => hdrM[n] || (hdrM[n] = (([c, k]) => { const m = new THREE.MeshBasicMaterial({toneMapped: false, side: THREE.DoubleSide}); m.color.copy(col(c)).multiplyScalar(k); return m; })(HDR[n]));
const dyn = {}, parts = {}, reels = [], screens = [];
const key = new THREE.SpotLight(0xffffff, 1.6, 0, .62, .5, 0); key.color.copy(col('#ffe0b4')); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0012; key.shadow.normalBias = .002; key.shadow.camera.near = .6; key.shadow.camera.far = 6; sc3.add(key, key.target);
const keyAt = (i, x = 0, y = 0, z = 2.95, I = 1.5, ang = .62, tx = 0, ty = 0) => { key.position.copy(loc(i, x, y, z)); key.target.position.copy(loc(i, tx, ty, HT)); key.target.updateMatrixWorld(); key.intensity = I; key.angle = ang; };
let PMREM, probes = [], hallProbe;
async function loadWorld() {
  const man = await (await fetch(A_ + 'lm.json')).json(), lms = {};
  await Promise.all(Object.entries(man).map(async ([k, n]) => { const d = new Uint16Array(await (await fetch(A_ + 'lm_' + k + '.bin')).arrayBuffer()), t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, HF); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; lms[k] = t; }));
  const g = await new Promise((ok, no) => new THREE.GLTFLoader().load(A_ + 'salon.glb', ok, undefined, no)); g.scene.updateMatrixWorld(true); const all = []; g.scene.traverse(o => o.isMesh && all.push(o)); sc3.add(g.scene);
  const cache = {};
  for (const o of all) {
    const top = o.parent && o.parent !== g.scene ? o.parent : o, gn = top.name, mn = o.material.name.replace(/\.\d+$/, ''), isDyn = /^d\d_/.test(gn);
    if (isDyn) { dyn[gn] = top; o.castShadow = true; o.receiveShadow = true; } else (parts[gn] = parts[gn] || []).push(o);
    const st = isDyn ? +gn[1] : /^(st|pr)\d/.test(gn) ? +gn[2] : -1; if (/^pr/.test(gn)) o.castShadow = true; o.userData.st = gn === 'hall' || st === 8 ? 8 : st;
    if (HDR[mn]) { o.material = hdrMat(mn); o.castShadow = false; continue; }
    if (/^E_/.test(mn)) { const map = o.material.map ? o.material.map.clone() : null; if (map) { map.needsUpdate = true; map.wrapT = THREE.RepeatWrapping; map.encoding = THREE.sRGBEncoding; map.anisotropy = 8; } o.material = new THREE.MeshBasicMaterial({map, toneMapped: false}); o.material.color.setScalar(/reel/.test(mn) ? .95 : /top/.test(mn) ? 1.5 : 1.25); o.castShadow = false; const q = /E_reel(\d)(\d)/.exec(mn); if (q) reels.push({m: o.material, c: +q[1], r: +q[2]}); if (/vp/.test(mn)) screens.push(o.material); continue; }
    const id = (isDyn ? 'dyn' + st : gn) + '|' + mn; if (!cache[id]) { const m = cache[id] = o.material.clone(); m.side = THREE.DoubleSide; if (m.map) m.map.anisotropy = 8; if (mn === 'crystal') { m.metalness = 1; m.roughness = .08; m.color.setRGB(1, 1, 1); m.flatShading = true; } if (!isDyn && lms[gn]) bakedMat(m, lms[gn]); m.userData.st = o.userData.st; if (/^cloth/.test(mn) || /^f_/.test(mn) || mn === 'carpet' || mn === 'damask' || mn === 'velvet') m.envMapIntensity = .25; if (/^(f_|cloth_)/.test(mn)) m.color.multiplyScalar(.74); }
    o.material = cache[id]; if (!isDyn) o.receiveShadow = true;
  }
  for (const s of ['L', 'R']) { const d = dyn['d8_door' + s], p = new THREE.Group(); p.position.set(HX + (s === 'L' ? -1.15 : 1.15), 0, 0); sc3.add(p); p.attach(d); dyn['hinge' + s] = p; }
  for (const k in dyn) if (/^d9_/.test(k)) { dyn[k].parent.remove(dyn[k]); }
  await Promise.all(waits);
  console.log('SHOT', (performance.now() / 1000).toFixed(1), 'loaded', all.length);
  // reflections: two passes, so that gold shows the lit room and the room shows its gold
  PMREM = new THREE.PMREMGenerator(R); const mats = new Set(); sc3.traverse(o => o.isMesh && mats.add(o.material)); key.castShadow = false; key.intensity = 0; const isHall = o => o.userData.st === 8;
  for (let pass = 0; pass < 2; pass++) {
    const P = [];
    for (let i = 0; i <= 9; i++) { const ct = new THREE.WebGLCubeRenderTarget(256, {type: HF, format: THREE.RGBAFormat, generateMipmaps: false}), cc = new THREE.CubeCamera(.25, 40, ct); cc.position.copy(i < 8 ? loc(i, 0, -1.5, 1.75) : i === 8 ? new THREE.Vector3(HX, 1.6, 2.2) : new THREE.Vector3(0, 2.2, 0)); for (const k in dyn) dyn[k].visible = false; R.setClearColor(0, 1); R.autoClear = true; cc.update(R, sc3); R.autoClear = false; R.getContext().finish(); console.log('SHOT', (performance.now() / 1000).toFixed(1), 'probe', pass, i); P.push(PMREM.fromCubemap(ct.texture).texture); ct.dispose(); }
    probes = P; for (const m of mats) if (m.isMeshStandardMaterial) { const s = m.userData.st; m.envMap = P[s == null || s < 0 ? 9 : s]; m.needsUpdate = true; }
  }
  for (const k in dyn) dyn[k].visible = true; key.castShadow = true; R.setRenderTarget(null);
}
/* cartes et jetons */
const cardG = (() => { const w = 1, h = 1.4, r = .055, s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); const f = new THREE.ShapeGeometry(s, 8), p = f.attributes.position, u = f.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + .5, p.getY(i) / h + .5); const e = new THREE.ExtrudeGeometry(s, {depth: .008, bevelEnabled: false, curveSegments: 8}); e.translate(0, 0, -.004); return {f, e}; })();
const envs = [];   // materials that follow a probe
const phys = (o, env = 1) => { const m = new THREE.MeshPhysicalMaterial(o); m.envMapIntensity = env; envs.push(m); return m; };
const paper = phys({color: col('#e9e2d2'), roughness: .6}), cardM = {}, SUIT = {s: 's', h: 'h', d: 'd', c: 'c'};
const faceMat = n => cardM[n] || (cardM[n] = phys({map: T_('card-' + n), color: new THREE.Color(.90, .91, .92), roughness: .58, clearcoat: .10, clearcoatRoughness: .3}, .6));
function card(rank, st, w = 1) { const g = new THREE.Group(), a = new THREE.Mesh(cardG.f, faceMat(rank + st)), b = new THREE.Mesh(cardG.f, faceMat('back')), e = new THREE.Mesh(cardG.e, paper); a.position.z = .0045; b.position.z = -.0045; b.rotation.y = Math.PI; g.add(a, b, e); g.scale.setScalar(w); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.userData.w = w; g.userData.card = rank + st; return g; }
const chipP = [[0, .16], [.62, .16], [.655, .172], [.70, .172], [.725, .15], [.93, .156], [.985, .12], [1, .06], [1, -.06], [.985, -.12], [.93, -.156], [.725, -.15], [.70, -.172], [.655, -.172], [.62, -.16], [0, -.16]].map(([r, z]) => new THREE.Vector2(r, -z));
const chipG = [96, 48].map(n => { const g = new THREE.LatheGeometry(chipP, n), p = g.attributes.position, u = g.attributes.uv, idx = g.index.array, a = [], b = []; for (let i = 0; i < idx.length; i += 3) { const r = Math.min(...[0, 1, 2].map(k => Math.hypot(p.getX(idx[i + k]), p.getZ(idx[i + k])))); (r < .97 ? a : b).push(idx[i], idx[i + 1], idx[i + 2]); }
  const ng = g.toNonIndexed(); const np = [], nn = [], nu = []; const gp = g.attributes.normal; for (const [L, face] of [[a, 1], [b, 0]]) for (const i of L) { np.push(p.getX(i), p.getY(i), p.getZ(i)); nn.push(gp.getX(i), gp.getY(i), gp.getZ(i)); face ? nu.push(.5 + p.getX(i) / 2, .5 - p.getZ(i) / 2 * (p.getY(i) >= 0 ? 1 : -1)) : nu.push(u.getX(i), u.getY(i)); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(np, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(nu, 2)); o.addGroup(0, a.length, 0); o.addGroup(a.length, b.length, 1); ng.dispose(); return o; });
const CN = ['red', 'blue', 'green', 'black', 'violet'], chipMs = {};
const chipMat = n => chipMs[n] || (chipMs[n] = [phys({map: T_('chip-' + n), bumpMap: T_('chip-height', false), bumpScale: n === 'hero' ? .012 : .008, roughness: .36, clearcoat: .55, clearcoatRoughness: .16}), phys({map: T_('chipedge-' + (n === 'hero' ? 'red' : n)), roughness: .4, clearcoat: .5, clearcoatRoughness: .2})]);
// a chip whose faces look along ±z
function chip(n, r = 1, hi = 1) { const g = new THREE.Group(), m = new THREE.Mesh(chipG[hi ? 0 : 1], chipMat(n)); m.rotation.x = Math.PI / 2; m.scale.setScalar(r); m.castShadow = m.receiveShadow = true; const s = new THREE.Group(); s.add(m); g.add(s); g.userData.m = s; g.userData.chip = n; g.userData.r = r; return g; }
const probe = i => { for (const m of envs) if (m.envMap !== probes[i]) { const f = !m.envMap; m.envMap = probes[i]; if (f) m.needsUpdate = true; } };
