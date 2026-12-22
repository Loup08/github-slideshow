/* Les gens : squelette posé par cinématique inverse (mains, pieds, regard), peau et tissus éclairés par la lumière cuite de la salle.
   Repère d'une personne : x vers sa gauche, y en haut, z devant elle, pieds à y = 0. */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), QN = () => new THREE.Quaternion(), AX = V3(1, 0, 0), AY = V3(0, 1, 0), AZ = V3(0, 0, 1);
let CASTS = null; const pTex = {}, PEOPLE = [], HAIRCUT = {value: .5}, AMUL = {value: 1};
const pLoad = (dir, n, srgb) => pTex[n] || (pTex[n] = new Promise((ok, no) => new THREE.TextureLoader().load(dir + 'tex/' + n, t => { if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; ok(t); }, undefined, no)));
/* lumière : un cube d'ambiance (six couleurs) à deux hauteurs, mesuré dans la salle cuite */
const CUBEGL = `uniform float uCut, aBase, aMul; uniform vec3 aLo[6]; uniform vec3 aHi[6]; varying vec3 vWN; varying float vHt;
vec3 ambCube(vec3 n) { vec3 q = n * n, lo = q.x * (n.x < 0. ? aLo[1] : aLo[0]) + q.y * (n.y < 0. ? aLo[3] : aLo[2]) + q.z * (n.z < 0. ? aLo[5] : aLo[4]), hi = q.x * (n.x < 0. ? aHi[1] : aHi[0]) + q.y * (n.y < 0. ? aHi[3] : aHi[2]) + q.z * (n.z < 0. ? aHi[5] : aHi[4]); return mix(lo, hi, smoothstep(.5, 1.6, vHt - aBase)) * aMul; }`;
function ambMat(m, u, o = {}) {   // any standard material lit by the cube
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, {uCut: HAIRCUT, aMul: AMUL});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN; varying float vHt;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vWN = mat3(modelMatrix) * objectNormal; vHt = (modelMatrix * vec4(transformed, 1.)).y;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CUBEGL);
    if (o.alpha) f = f.replace('#include <alphatest_fragment>', 'if (diffuseColor.a < uCut) discard;');
    f = f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
 vec3 wN = normalize(inverseTransformDirection(normal, viewMatrix)); vec3 amb = ambCube(wN); ${o.skin ? 'amb = mix(amb, max(amb, ambCube(normalize(wN + vec3(0., .5, 0.)))), vec3(.7, .32, .22));' : ''}
 float bakeL = dot(amb, vec3(.3, .6, .1)); iblIrradiance = vec3(0.); irradiance = amb * PI; radiance *= .12 + .88 * smoothstep(0., .5, bakeL);`);
    if (o.skin || o.cloth) f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n { float fr = pow(1. - clamp(dot(geometry.normal, geometry.viewDir), 0., 1.), 3.); reflectedLight.indirectDiffuse += amb * ${o.skin ? 'diffuseColor.rgb * vec3(.6, .2, .1)' : '(diffuseColor.rgb * .5 + .012)'} * fr; }`);
    s.fragmentShader = f; };
  m.customProgramCacheKey = () => 'amb' + (o.alpha ? 'a' : '') + (o.skin ? 's' : '') + (o.cloth ? 'c' : ''); return m;
}
async function loadCast(dir, names) {
  const man = CASTS = CASTS || await (await fetch(dir + 'people.json')).json(); man.idx = Object.fromEntries(man.bones.map((b, i) => [b, i]));
  await Promise.all((names || Object.keys(man.cast)).map(async n => { const c = man.cast[n]; if (c.geo) return; const buf = await (await fetch(dir + n + '.bin')).arrayBuffer();
    c.geo = await Promise.all(c.parts.map(async p => { const g = new THREE.BufferGeometry(), at = (k, T, o, s, z) => g.setAttribute(k, new THREE.BufferAttribute(new T(buf, o, p.n * s), s, z)); at('position', Float32Array, p.p, 3); at('normal', Float32Array, p.nr, 3); at('uv', Float32Array, p.uv, 2); at('skinIndex', Uint8Array, p.j, 4); at('skinWeight', Uint8Array, p.w, 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, p.i, p.ni), 1));
      if (p.blink != null) { g.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(buf, p.blink, p.n * 3), 3)]; g.morphTargetsRelative = true; } g.boundingSphere = new THREE.Sphere(V3(0, .95, 0), 1.35);
      return {g, p, map: await pLoad(dir, p.mat.map, true), nm: p.mat.normal ? await pLoad(dir, p.mat.normal, false) : null}; }));
    c.J = c.joints.map(a => V3(...a)); c.Tl = c.tails.map(a => V3(...a)); }));
}
const basisQ = (d, n) => { const x = d.clone().normalize(), y = n.clone().addScaledVector(x, -n.dot(x)).normalize(), z = x.clone().cross(y); return QN().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
const qe = (x = 0, y = 0, z = 0) => QN().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
class Person {
  constructor(cast, o = {}) {
    const c = CASTS.cast[cast], B = CASTS.idx, n = CASTS.bones.length; Object.assign(this, {cast, c, B, J: c.J, n, o}); this.g = new THREE.Group(); this.Q = Array.from({length: n}, QN); this.P = Array.from({length: n}, () => V3()); this.mats = [];
    this.u = {aLo: {value: Array.from({length: 6}, () => V3(.3, .25, .2))}, aHi: {value: Array.from({length: 6}, () => V3(.3, .25, .2))}, aBase: {value: 0}};
    const sk = this.sk = new THREE.Skeleton(Array.from({length: n}, () => new THREE.Bone())); sk.computeBoneTexture && sk.computeBoneTexture(); const self = this; this.dirty = true; sk.update = function () { if (!self.dirty) return; self.dirty = false; if (this.boneTexture) this.boneTexture.needsUpdate = true; };
    const I = new THREE.Matrix4();
    for (const {g, p, map, nm} of c.geo) { const skin = p.kind === 'skin', eye = p.kind === 'eyes', hair = /hair|eyeb|eyel/.test(p.kind), sh = p.kind === 'shoes';
      const m = new THREE.MeshStandardMaterial({map, normalMap: nm, skinning: true, morphTargets: p.blink != null, side: p.mat.two || p.kind === 'outfit' ? THREE.DoubleSide : THREE.FrontSide, roughness: skin ? .5 : eye ? .06 : hair ? .48 : sh ? .25 : .8, metalness: 0}); m.color.setRGB(...(o.tint && o.tint[p.kind] || p.mat.tint)); if (p.kind === 'eyelashes') m.color.setRGB(.03, .02, .016);
      m.envMapIntensity = skin ? .7 : eye ? 1.5 : hair ? .9 : sh ? 1 : .45; m.shadowSide = THREE.DoubleSide; ambMat(m, this.u, {alpha: p.mat.alpha, skin, cloth: p.kind === 'outfit'}); if (p.kind === 'outfit' && c.sex < .5 && /dress/.test(p.mat.map)) { m.roughness = .5; m.envMapIntensity = .7; } this.mats.push(m);
      const me = new THREE.SkinnedMesh(g, m); me.bind(sk, I); me.bindMode = 'detached'; me.castShadow = !/eye/.test(p.kind); me.receiveShadow = true; if (p.blink != null) { me.morphTargetInfluences = [0]; (this.lids = this.lids || []).push(me); } this.g.add(me); }
    const w = s => { const S = B['wrist' + s], k = i => this.J[B[`finger${i}-1${s}`]], d = k(3).clone().sub(this.J[S]), pn = k(2).clone().sub(this.J[S]).cross(k(5).clone().sub(this.J[S])).normalize(), tip = c.Tl[B['finger3-3' + s]].clone().sub(k(3)); if (pn.dot(tip.addScaledVector(d, -tip.dot(d) / d.lengthSq())) < 0) pn.negate(); return {d: d.normalize(), pn, qi: basisQ(d, pn).invert(), len: 0}; };
    this.H = {'.L': w('.L'), '.R': w('.R')}; this.limb = {};
    for (const s of ['.L', '.R']) for (const [k, a, b, e] of [['arm', 'upperarm01', 'lowerarm01', 'wrist'], ['leg', 'upperleg01', 'lowerleg01', 'foot']]) { const A = this.J[B[a + s]], M = this.J[B[b + s]], E_ = this.J[B[e + s]], r1 = M.clone().sub(A), r2 = E_.clone().sub(M), nr = k === 'arm' ? r1.clone().cross(r2).normalize() : AX.clone(); this.limb[k + s] = {a: B[a + s], a2: B[a.replace('01', '02') + s], b: B[b + s], b2: B[b.replace('01', '02') + s], e: B[e + s], L1: r1.length(), L2: r2.length(), r2: r2.clone().normalize(), q1: basisQ(r1, nr).invert(), q2: basisQ(r2, nr).invert()}; }
    this.legLen = this.limb['leg.L'].L1 + this.limb['leg.L'].L2; this.ankle = this.J[B['foot.L']].y; this.hipY = this.J[B['upperleg01.L']].y; this.scale = o.scale || 1; this.g.scale.setScalar(this.scale); PEOPLE.push(this);
  }
  fk(i, d) { const p = CASTS.parent[i], Q = this.Q[i], q0 = this.Q[p]; Q.copy(q0); if (d) Q.multiply(d); this.P[i].copy(this.J[i]).sub(this.J[p]).applyQuaternion(q0).add(this.P[p]); return Q; }
  ik(l, t, pole) { const S = this.P[l.a], v = t.clone().sub(S); let D = v.length(); const mx = (l.L1 + l.L2) * .997; D = Math.min(Math.max(D, Math.abs(l.L1 - l.L2) + .02), mx); v.normalize(); const n = pole.clone().cross(v).normalize(), side = v.clone().cross(n).normalize(); if (side.dot(pole) < 0) side.negate(); const c = (l.L1 * l.L1 + D * D - l.L2 * l.L2) / (2 * l.L1 * D), a = Math.acos(clamp(c, -1, 1)), d1 = v.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), K = S.clone().addScaledVector(d1, l.L1), E_ = S.clone().addScaledVector(v, D), d2 = E_.clone().sub(K).normalize();
    this.Q[l.a].copy(basisQ(d1, n)).multiply(l.q1); this.fk(l.a2); this.P[l.b].copy(K); this.Q[l.b].copy(basisQ(d2, n)).multiply(l.q2); this.fk(l.b2); this.P[l.e].copy(E_); return {K, d2, n}; }
  /* p : {pos, yaw, lean, side, twist, look:[yaw,pitch,roll], eyes:[yaw,pitch], L/R:{t, pole, dir, palm, curl, thumb}, l/r:{t, pole, yaw, pitch, toe}, blink} */
  pose(p) {
    const {B, J, Q, P} = this, r = B.root, sh = p.shrug || 0; P[r].copy(J[r]).add(p.pos || V3(0, 0, 0)); Q[r].copy(qe(p.tilt || 0, p.hipYaw || 0, p.hipRoll || 0));
    const L = p.lean || 0, S = p.side || 0, T = p.twist || 0; [['spine05', .15], ['spine04', .25], ['spine03', .25], ['spine02', .2], ['spine01', .15]].forEach(([b, w]) => this.fk(B[b], qe(L * w, T * w, S * w)));
    const [hy, hp, hr] = p.look || [0, 0, 0]; [['neck01', .15], ['neck02', .15], ['neck03', .2], ['head', .5]].forEach(([b, w]) => this.fk(B[b], qe(hp * w, hy * w, (hr || 0) * w)));
    const [ey, ep] = p.eyes || [0, 0]; for (const s of ['.L', '.R']) this.fk(B['eye' + s], qe(ep, ey, 0));
    for (const s of ['.L', '.R']) { const sg = s === '.L' ? 1 : -1, h = p[s === '.L' ? 'L' : 'R'], w = this.H[s], l = this.limb['arm' + s];
      const up = h ? clamp((h.t.y - 1.25) / .6, 0, 1) : 0, fw = h ? clamp((h.t.z - .35) / .4, 0, 1) : 0; this.fk(B['clavicle' + s], qe(0, -sg * fw * .22, sg * (up * .35 + sh - .10 * (1 - up)))); this.fk(B['shoulder01' + s]); this.fk(l.a);
      const t = h ? h.t : V3(sg * .27, .82, .06), pole = h && h.pole || V3(sg * .35, -.4, -1), {d2} = this.ik(l, t, pole); const dir = h && h.dir || d2.clone(), palm = h && h.palm || V3(-sg, 0, .1); const qh = basisQ(dir, palm).multiply(w.qi), W_ = B['wrist' + s]; Q[W_].copy(qh);
      const rel = Q[l.b].clone().invert().multiply(qh), a = l.r2, pr = rel.x * a.x + rel.y * a.y + rel.z * a.z, tw = new THREE.Quaternion(a.x * pr, a.y * pr, a.z * pr, rel.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); Q[l.b2].copy(Q[l.b]).multiply(QN().slerp(tw, .6)); P[l.b2].copy(J[l.b2]).sub(J[l.b]).applyQuaternion(Q[l.b]).add(P[l.b]);
      const cu = h && h.curl != null ? h.curl : .3, th = h && h.thumb != null ? h.thumb : cu * .6, sp = h && h.point; for (let f = 1; f < 6; f++) for (let j = 1; j < 4; j++) { const i = B[`finger${f}-${j}${s}`], k0 = f === 1 ? th : sp && f === 2 ? .08 : sp ? 1.25 : cu * (1 + (f - 3) * .08), axis = w.d.clone().cross(w.pn).normalize(); this.fk(i, QN().setFromAxisAngle(f === 1 ? axis.clone().multiplyScalar(.5).addScaledVector(w.d, -sg * 0).add(w.pn.clone().multiplyScalar(0)).normalize() : axis, k0 * [.85, 1.05, .7][j - 1])); } }
    for (const s of ['.L', '.R']) { const sg = s === '.L' ? 1 : -1, f = p[s === '.L' ? 'l' : 'r'] || {}, l = this.limb['leg' + s]; this.fk(l.a); const t = f.t || V3(sg * .11, this.ankle, 0), yw = f.yaw != null ? f.yaw : sg * .14, pole = f.pole || V3(Math.sin(yw), .05, Math.cos(yw)); this.ik(l, t, pole); Q[l.e].copy(qe(f.pitch || 0, yw - sg * .10, 0)); this.fk(B['toe1-1' + s], qe(f.toe || 0, 0, 0)); }
    const M = this.sk.boneMatrices, q = QN(), v = V3(); for (let i = 0; i < this.n; i++) { const a = Q[i], x2 = a.x * 2, y2 = a.y * 2, z2 = a.z * 2, xx = a.x * x2, xy = a.x * y2, xz = a.x * z2, yy = a.y * y2, yz = a.y * z2, zz = a.z * z2, wx = a.w * x2, wy = a.w * y2, wz = a.w * z2, o = i * 16; v.copy(J[i]).applyQuaternion(a); M[o] = 1 - yy - zz; M[o + 1] = xy + wz; M[o + 2] = xz - wy; M[o + 3] = 0; M[o + 4] = xy - wz; M[o + 5] = 1 - xx - zz; M[o + 6] = yz + wx; M[o + 7] = 0; M[o + 8] = xz + wy; M[o + 9] = yz - wx; M[o + 10] = 1 - xx - yy; M[o + 11] = 0; M[o + 12] = P[i].x - v.x; M[o + 13] = P[i].y - v.y; M[o + 14] = P[i].z - v.z; M[o + 15] = 1; }
    this.dirty = true; if (this.lids) this.lids.forEach(m => { m.morphTargetInfluences[0] = p.blink || 0; });
  }
  joint(n) { return this.P[this.B[n]]; }
}
/* ---- la marche : le pied posé recule exactement à la vitesse du corps, donc il ne glisse pas ---- */
function walkPose(P, dist, o = {}) {
  const sl = o.step || P.legLen * .82, u = dist / (2 * sl), hip = P.hipY, A = P.ankle, st = .62, foot = ph => { ph = ph - Math.floor(ph); const half = sl * st; let z, y = A, pitch = 0, toe = 0;   // ph 0 = heel strike ; stance to st, then swing
      if (ph < st) { const q = ph / st; z = half - 2 * half * q; if (q < .16) pitch = -.32 * (1 - q / .16); else if (q > .58) { const e = (q - .58) / .42; pitch = .95 * e * e; } } else { const q = (ph - st) / (1 - st), e = q * q * (3 - 2 * q); z = -half + 2 * half * e; pitch = q < .45 ? mix(.95, .15, q / .45) : mix(.15, -.32, (q - .45) / .55); y = A + .055 * Math.sin(Math.PI * Math.min(1, q * 1.15)) * (1 - .3 * q); }
      if (pitch > 0) { y += Math.sin(pitch) * .135; z += (1 - Math.cos(pitch)) * .135; toe = -pitch * .75; } else y += Math.sin(-pitch) * .045; return {y, z, pitch, toe}; };
  const l = foot(u), r = foot(u + .5), w = 2 * Math.PI * u, c1 = Math.cos(w), sw = o.swing == null ? 1 : o.swing, nar = o.narrow || .075, bob = -.028 + .016 * Math.cos(2 * w + Math.PI * .1 + Math.PI), sway = .022 * Math.sin(w + .4);
  const arm = (sg, c) => ({t: V3(sg * (.245 + .02 * Math.abs(c)), .86 + .05 * Math.max(0, c) + .015 * Math.abs(c), .04 + .24 * c * sw), pole: V3(sg * .25, -.2, -1), palm: V3(-sg, 0, -.1), curl: .45});
  return {pos: V3(sway, bob, 0), hipYaw: -.10 * c1, hipRoll: .035 * Math.sin(w), tilt: .02, lean: o.lean || .03, twist: .17 * c1, side: -.03 * Math.sin(w), look: o.look || [-.04 * c1, .02, 0], eyes: o.eyes, l: {t: V3(nar + sway * 0, l.y, l.z), pitch: l.pitch, toe: l.toe, yaw: .1}, r: {t: V3(-nar, r.y, r.z), pitch: r.pitch, toe: r.toe, yaw: -.1}, L: o.L || arm(1, -c1), R: o.R || arm(-1, c1), blink: o.blink};
}
/* clignement et petits mouvements de vie, propres à chacun */
const blinkAt = (T, s) => { const per = 2.7 + (s * 1.37 % 1.9), x = ((T + s * 3.1) % per + per) % per; return x < .16 ? Math.sin(Math.PI * x / .16) : 0; };
const nz = (T, s) => Math.sin(T * .73 + s * 7.1) * .5 + Math.sin(T * 1.31 + s * 3.7) * .3 + Math.sin(T * 2.17 + s * 1.9) * .2;
/* assis : hauteur du siège, mains posées à y = hy, z = hz */
function sitPose(P, seat, o = {}) {
  const T = o.T || 0, s = o.s || 0, dy = seat + .075 - P.hipY + .02, fz = o.fz == null ? .34 : o.fz, fy = o.fy == null ? .27 : o.fy, b = .012 * nz(T, s); const foot = sg => ({t: V3(sg * .1, fy + P.ankle, fz + sg * .02), pole: V3(sg * (o.knee || .16), .6, 1), pitch: o.fp == null ? .12 : o.fp, yaw: sg * .12});
  const hand = (sg, h) => h || {t: V3(sg * .2, o.hy || .92, o.hz || .42), pole: V3(sg * .8, -.6, -.5), dir: V3(-sg * .25, -.1, 1), palm: V3(0, -1, 0), curl: .35};
  return {pos: V3(0, dy, o.back || 0), tilt: o.tilt || 0, lean: (o.lean == null ? .10 : o.lean) + b, twist: (o.twist || 0) + b, side: .02 * nz(T * .8, s + 2), look: [(o.look ? o.look[0] : 0) + .05 * nz(T, s + 5), (o.look ? o.look[1] : .08) + .03 * nz(T, s + 9), .04 * nz(T * .6, s + 1)], eyes: o.eyes, L: hand(1, o.L), R: hand(-1, o.R), l: o.l || foot(1), r: o.r || foot(-1), blink: blinkAt(T, s)};
}
function standPose(P, o = {}) { const T = o.T || 0, s = o.s || 0, w = .022 * nz(T * .5, s), b = .01 * nz(T, s + 4), lk = o.look || [0, .03]; return {pos: V3(w, -.012 - (o.down || 0), o.back || 0), tilt: o.tilt || 0, hipRoll: w * 1.2, lean: (o.lean || .02) + b, side: -w * .8, twist: (o.twist || 0) + b * 1.5, look: [lk[0] + .06 * nz(T, s + 5), lk[1] + .03 * nz(T, s + 9), .04 * nz(T * .6, s + 1)], eyes: o.eyes, l: o.l || {t: V3(.105, P.ankle, .02)}, r: o.r || {t: V3(-.105, P.ankle, -.03)}, L: o.L, R: o.R, blink: blinkAt(T, s)}; }
