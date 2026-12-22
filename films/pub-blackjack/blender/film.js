/* Le film : pose(T) place tout à l'instant T, draw(T) tourne l'image et pose les mots dessus. */
const CC0 = 12.55, CCs = .42, REC = 42.8, VA = [28.0, 29.75, 31.5, 33.25, 35.0, 36.75, 38.5, 40.25], VG = .8, V0 = 26.85, VUP = VA[7] + .9, T0 = 11.9, CUT1 = 12.2, SIM0 = 38.86;
const D2R = Math.PI / 180, set = (o, x, y, z) => o.position.set(x, y, z), CNAME = {'#c62828': 'red', '#1f5fbf': 'blue', '#178a4c': 'green', '#1b1b1b': 'black', '#2a2a2a': 'black', '#6b2a9a': 'violet'};
/* ---- studio cast (chip radius 1, camera at 10) ---- */
const skey = new THREE.SpotLight(0xffffff, 1.5, 0, .5, .6, 0); skey.color.copy(col('#fff0da')); skey.position.set(-4.5, 7, 9); skey.castShadow = true; skey.shadow.mapSize.set(2048, 2048); skey.shadow.bias = -.002; skey.shadow.normalBias = .02; skey.shadow.camera.near = 3; skey.shadow.camera.far = 24; studio.add(skey, skey.target);
const srim = new THREE.DirectionalLight(0xffffff, .9); srim.color.copy(col('#ff9a5a')); srim.position.set(5, 2.5, -4); studio.add(srim);
const hero = chip('hero', 1), ace = card('A', 's', 1.5), king = card('R', 'h', 1.5); studio.add(hero, ace, king);
const br = rng(11), burst = Array.from({length: 13}, (_, i) => { const a = -.32 + i / 12 * (Math.PI + .64) + (br() - .5) * .2; const g = chip(CN[i % 5], .34 + br() * .14); studio.add(g); return {g, a, d: 1.5 + br() * 1.2, z: -3.4 + br() * 5.2, spin: (br() - .5) * 6, tilt: br() * Math.PI}; });
const er = rng(23), boom = Array.from({length: 30}, (_, i) => { const a = er() * Math.PI * 2, el = er() - .5, g = chip(CN[i % 5], .26 + er() * .2, 0); studio.add(g); return {g, dir: new THREE.Vector3(Math.cos(a), Math.sin(a) * .9 + .2, el * 1.9).normalize(), d: 1.7 + er() * 2.1, spin: (er() - .5) * 9, tilt: er() * Math.PI}; });
const phone = new THREE.Group(); studio.add(phone); const SW = 600, SH = 1290, SS = 2, screenCv = document.createElement('canvas'); screenCv.width = SW * SS; screenCv.height = SH * SS; screenCv.getContext('2d').scale(SS, SS);
const screenTex = new THREE.CanvasTexture(screenCv); screenTex.encoding = THREE.sRGBEncoding; screenTex.anisotropy = 8;
const PSC = 2.262, letters = new THREE.Group(); studio.add(letters); let LT = [];
/* ---- feature panels ---- */
const FEAT = [['Stratégie de base', ['Règles françaises,', 'sans carte cachée']], ['Comptage Hi-Lo', ['Vrai compte et', 'conseil d\'assurance']], ['À plusieurs', ['Jusqu\'à 5 joueurs', 'en direct']]];
const panels = FEAT.map((f, i) => { const cv = document.createElement('canvas'); cv.width = 1500; cv.height = 640; const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.60, .683), new THREE.MeshBasicMaterial({map: t, transparent: true, toneMapped: false, depthWrite: false})); m.material.color.setScalar(.95); studio.add(m); m.userData = {cv, t, f, i}; return m; });
function paintPanel({cv, t, f, i}) { const c = cv.getContext('2d'); c.clearRect(0, 0, 1500, 640); c.save(); c.shadowColor = '#000c'; c.shadowBlur = 50; c.shadowOffsetY = 20; rr(c, 50, 40, 1400, 530, 70); const b = c.createLinearGradient(0, 40, 0, 570); b.addColorStop(0, '#1c2b25f5'); b.addColorStop(1, '#0a1410f8'); c.fillStyle = b; c.fill(); c.restore();
  const e = c.createLinearGradient(0, 40, 1400, 570); e.addColorStop(0, '#fff0b8'); e.addColorStop(.35, '#c99a3c'); e.addColorStop(.7, '#7a5418'); e.addColorStop(1, '#f0cf7a'); c.lineWidth = 6; c.strokeStyle = e; rr(c, 53, 43, 1394, 524, 67); c.stroke();
  c.save(); rr(c, 84, 74, 400, 462, 44); c.clip(); const im = featArt[i]; if (im) c.drawImage(im, 0, 0, im.width, im.height, 53, 74, 462, 462); c.restore(); c.lineWidth = 3; c.strokeStyle = '#e5bd5588'; rr(c, 84, 74, 400, 462, 44); c.stroke();
  c.textAlign = 'left'; c.fillStyle = C.gold; let fs = 112; c.font = `700 ${fs}px Cinzel`; while (c.measureText(f[0]).width > 890) c.font = `700 ${--fs}px Cinzel`; c.fillText(f[0], 530, 232); c.fillStyle = '#f4ede3'; c.font = '500 80px Inter, sans-serif'; f[1].forEach((l, j) => c.fillText(l, 530, 350 + j * 100)); t.needsUpdate = true; }
const featArt = [];
/* ---- gold dust, out of focus like the rest ---- */
const dr = rng(7), dust = Array.from({length: 110}, () => [dr() * 7 - 3.5, dr() * 10 - 5, dr() * 11 - 4, .2 + dr() * .5, dr()]), dustT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.62, '#ddd'); gr.addColorStop(.86, '#999'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), dustG = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({map: dustT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}), dust.length); dustG.frustumCulled = false; studio.add(dustG);
const dM = new THREE.Matrix4(), dC = new THREE.Color(), dG = col('#ffc561'); function setDust(T, a, focus, ap, cz) { dustG.visible = a > 0; dust.forEach(([x, y, z, s, r], i) => { const yy = ((y + T * s * .3 + 5) % 10 + 10) % 10 - 5, coc = ap * Math.abs(cz - z - focus) / focus * .62, q = .008 + .010 * r + coc, tw = .55 + .45 * Math.sin(T * 3 * s + i * 2.4); dM.makeScale(q, q, q).setPosition(x + .2 * Math.sin(T * s + i), yy, z); dustG.setMatrixAt(i, dM); dustG.setColorAt(i, dC.copy(dG).multiplyScalar(a * tw * Math.min(3, 5e-4 / (q * q)))); }); dustG.instanceMatrix.needsUpdate = dustG.instanceColor.needsUpdate = true; }
/* ---- cast of the blackjack table (metres, in the station's own frame) ---- */
const Y0 = .55, seatA = i => Math.PI / 2 + (2 - i) * .47, onArc = (r, a) => [Math.cos(a) * r * BJR, Y0 - Math.sin(a) * r * BJR], SHOEP = [.70, Y0 - .27];
const G7 = stG[7], ccards = COUNT.map(([r, s]) => { const g = card(r, s, CW * 1.1); G7.add(g); return g; }), seatCards = [], seatChips = [], DEAL0 = 19.0, DEALs = .16, DEALER_AT = 19.8;
SEATS.forEach(([, c0, c1, c2], i) => { const a = seatA(i);
  [c1, c2].forEach((cd, r) => { const g = card(cd[0], cd[1], CW * 1.3); G7.add(g); const [x, y] = onArc(.455, a), off = (r - .5) * .066; seatCards.push({g, at: r === 0 ? DEAL0 + i * DEALs : DEALER_AT + DEALs * (1 + i), x: x + off * Math.sin(a), y: y + off * Math.cos(a) + r * .012, rz: Math.PI / 2 - a + (r ? -.07 : .06), lay: r}); });
  for (let j = 0; j < 5; j++) { const g = chip(j === 4 ? CN[(i + 2) % 5] : CNAME[c0], CR_ * 1.15, 0); G7.add(g); const [x, y] = onArc(.70, a); seatChips.push({g, at: 18.0 + i * .14 + j * .06, x: x + ((i * 7 + j * 3) % 5 - 2) * .0012, y: y + ((i + j * 2) % 5 - 2) * .0012, z: HT + CT_ * 1.15 * (2 * j + 1) * 1.05, i}); } });
{ const g = card('6', 'c', CW * 1.3), h = card('back', '', CW); G7.remove(h); G7.add(g); seatCards.push({g, at: DEALER_AT, x: 0, y: Y0 - .27, rz: 0, lay: 0}); }
/* ---- billiards: the break, simulated once (the old film's solver, in table metres) ---- */
const BR = .0345, PL = 1.3, PLL = 2.6, POCK = [[-.66, -1.31], [.66, -1.31], [-.69, 0], [.69, 0], [-.66, 1.31], [.66, 1.31]], SIMD = 3.2, SIMHZ = 240;
const sim = (() => {
  const jr = rng(77), RACK = [[1], [9, 2], [10, 8, 3], [11, 7, 14, 4], [5, 13, 15, 6, 12]], balls = [{n: 0, x: .012, y: -.65, vx: .05, vy: 12.5}];
  RACK.forEach((row, r) => row.forEach((n, j) => balls.push({n, x: (j - r / 2) * (2 * BR + .0005) + (jr() - .5) * .002, y: .62 + r * (2 * BR + .0005) * .866, vx: 0, vy: 0})));
  balls.forEach(b => { b.q = new THREE.Quaternion(); b.in = false; b.sunk = -1; });
  let broke = false; const frames = [], events = [], dt = 1 / 960, steps = Math.round(SIMD / dt), every = 960 / SIMHZ, ax = new THREE.Vector3(), dq = new THREE.Quaternion();
  for (let s = 0; s <= steps; s++) {
    const t = s * dt;
    if (s % every === 0) frames.push(balls.map(b => [b.x, b.y, b.q.x, b.q.y, b.q.z, b.q.w, b.sunk]));
    for (const b of balls) { if (b.sunk >= 0) continue; const v = Math.hypot(b.vx, b.vy); if (v > 0) { const nv = Math.max(0, v - (1.1 + .25 * v) * dt); b.vx *= nv / v; b.vy *= nv / v; }
      b.x += b.vx * dt; b.y += b.vy * dt; const d = Math.hypot(b.vx, b.vy) * dt; if (d > 0) { ax.set(-b.vy, b.vx, 0).normalize(); dq.setFromAxisAngle(ax, d / BR); b.q.premultiply(dq); }
      for (const [px, py] of POCK) if (Math.hypot(b.x - px, b.y - py) < .072) { b.sunk = t; b.vx = b.vy = 0; events.push({t, k: 'pot', n: b.n}); }
      if (b.sunk >= 0) continue;
      const lx = PL / 2 - BR, ly = PLL / 2 - BR;
      if (Math.abs(b.x) > lx) { b.x = Math.sign(b.x) * lx; if (Math.abs(b.vx) > .4) events.push({t, k: 'rail', s: Math.abs(b.vx)}); b.vx *= -.75; }
      if (Math.abs(b.y) > ly) { b.y = Math.sign(b.y) * ly; if (Math.abs(b.vy) > .4) events.push({t, k: 'rail', s: Math.abs(b.vy)}); b.vy *= -.75; } }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { const a = balls[i], b = balls[j]; if (a.sunk >= 0 || b.sunk >= 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * BR || d === 0) continue;
      const nx = dx / d, ny = dy / d, rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, ov = (2 * BR - d) / 2;
      a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; if (rv <= 0) continue;
      if (!broke && (a.n === 0 || b.n === 0)) { broke = true; const cx0 = 0, cy0 = .62 + 2 * BR * 1.73; balls.forEach(o => { if (o.n === 0) return; const ox = o.x - cx0, oy = o.y - cy0, ol = Math.hypot(ox, oy) || 1, m = 1.6 + jr() * 2.6; o.vx += ox / ol * m + (jr() - .5) * .8; o.vy += oy / ol * m + 1.2; }); }
      const imp = rv * .97; a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny; if (rv > .25) events.push({t, k: 'hit', s: rv}); }
  }
  return {frames, events};
})();
const PK = .8846, G6 = new THREE.Group(); G6.rotation.z = -Math.PI / 2; stG[6].add(G6); const RACKN = [0, 1, 9, 2, 10, 8, 3, 11, 7, 14, 4, 5, 13, 15, 6, 12]; let pballs = [];
/* ---- once the room is in ---- */
let beyond, plA, plB, plC, thumbs = [], wheelBase = {};
const view = (p, t, fov) => { cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(t); cam.fov = fov; return cam; };
// a studio of soft boxes, only for the gold title and the rim of the phone
const softbox = (() => { let e; return () => { if (e) return e; const s = new THREE.Scene(), bx = (x, y, z, w, h, c, I) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: col(c).multiplyScalar(I), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; s.background = col('#1c1206'); bx(0, 6, 4, 14, 2.6, '#fff0d2', 5); bx(0, 1.6, 9, 12, 1.3, '#ffe3ae', 1.9); bx(0, -5, 6, 14, 3, '#8a6420', 1.3); bx(-8, 1, 2, 2, 8, '#ffd9a0', 3); bx(8, 1, 2, 2, 8, '#ffdc9a', 2.4); bx(0, 0, -8, 12, 8, '#30200a', 1); e = PMREM.fromScene(s, .015).texture; return e; }; })();
const log = m => console.log('SHOT', (performance.now() / 1000).toFixed(1), m), QUICK = /quick/.test(location.search);
async function init() {
  await loadWorld(); log('room');
  for (const n of ['body', 'bezel', 'screen', 'btn']) { const o = dyn['d9_phone_' + n]; o.traverse(x => { if (!x.isMesh) return; x.castShadow = true; if (n === 'screen') { x.material = new THREE.MeshBasicMaterial({map: screenTex, toneMapped: false}); x.material.color.setScalar(1.5); screenTex.flipY = false; x.castShadow = false; } else { const m = n === 'bezel' ? phys({color: 0x010101, roughness: .05, clearcoat: 1}, .9) : new THREE.MeshPhysicalMaterial({color: col('#9a8c80'), metalness: 1, roughness: .22, envMap: softbox(), envMapIntensity: 1}); x.material = m; } }); o.position.x += 40; o.position.multiplyScalar(PSC); o.scale.multiplyScalar(PSC); phone.add(o); }
  { const s = dyn['d9_phone_screen'].isMesh ? dyn['d9_phone_screen'] : dyn['d9_phone_screen'].children[0], m = new THREE.Mesh(s.geometry, phys({color: 0x000000, metalness: 0, roughness: .03, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}, .55)); m.position.copy(dyn['d9_phone_screen'].position); m.quaternion.copy(dyn['d9_phone_screen'].quaternion); m.scale.copy(dyn['d9_phone_screen'].scale); m.position.z += .004; phone.add(m); }
  const gold = new THREE.MeshPhysicalMaterial({color: col('#fff0b4'), metalness: 1, roughness: .2, envMap: softbox(), envMapIntensity: 1.25}); for (let i = 0; i < 9; i++) { const o = dyn['d9_L' + i], p = new THREE.Group(); o.position.x += 50; o.traverse(x => { if (x.isMesh) { x.material = gold; x.castShadow = x.receiveShadow = true; x.geometry.computeBoundingBox(); } }); const x0 = o.position.x; p.add(o); o.position.set(0, 0, 0); p.position.x = x0; letters.add(p); LT.push(p); }
  pballs = RACKN.map(n => { const s = dyn['d6_pball_' + n], src = s.isMesh ? s : s.children[0], m = new THREE.Mesh(src.geometry, src.material); s.visible = false; delete dyn['d6_pball_' + n]; m.castShadow = true; m.userData.q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(n * 1.3, n * 2.1, n * .7)); G6.add(m); return m; });
  for (const k0 in dyn) if (/^d\d_/.test(k0)) wheelBase[k0] = {p: dyn[k0].position.clone(), q: dyn[k0].quaternion.clone()};
  probe(9); roomSet(27.5, true); hdrBoost(3.2); key.intensity = 0;
  plA = plate(sc3, view(loc(2, .6, -11.2, 1.7), loc(2.05, 0, 1, 2.9), 62), 30); plB = plate(sc3, view(loc(6.1, 0, -9.0, 1.6), loc(6.1, 0, 1, 2.5), 58), 34); plC = plate(sc3, view(loc(7.5, 0, -12.5, 1.5), loc(7.5, 0, 0, 3.9), 70), 26); hdrBoost(1); { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.26), new THREE.MeshBasicMaterial({map: plate(sc3, view(loc(0, 0, -15, 2.0), loc(0, 0, 0, 2.5), 60), 9), toneMapped: false})); m.material.color.setScalar(1.7); m.position.set(HX, 2.2, -2.4); sc3.add(m); beyond = m; beyond.visible = false; }
  log('plates'); if (QUICK) { const c = document.createElement('canvas'); c.width = 960; c.height = 860; thumbs = Array(8).fill(c); panels.forEach(m => paintPanel(m.userData)); return; }
  // stills are shot once (shoot.js --stills), then read back
  const load = n => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = A_ + 'stills/' + n + '.jpg'; });
  if (!/stills/.test(location.search)) { thumbs = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(i => load('t' + i))); (await Promise.all([0, 1, 2].map(i => load('f' + i)))).forEach((x, i) => { featArt[i] = x; }); panels.forEach(m => paintPanel(m.userData)); return; }
  // stills of the real room for the recap and the feature panels
  const still = (T, i, p, t, fov, n = 24, ap = .012, w = 480, h = 430) => { roomSet(T, true); probe(i); keyAt(i, i === 2 || i === 4 ? 0 : .1, i === 2 || i === 4 ? -1.6 : -.2, 2.95, i === 2 || i === 4 ? .6 : 1.3, .8); const a0 = cam.aspect; const o = {scene: sc3, cam, key, keySize: .12, ap, focus: p.distanceTo(t)}; shoot(T, n, () => { cam.aspect = W / H; view(p, t, fov); return o; }, 0); finish({ex: .95, bl: .05, vg: .15, gr: 0, sat: 1.1, wash: 0, seed: 0, tint: new THREE.Vector3(1, 1, 1)}); const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const s = R.domElement, sw = s.width, sh = sw * h / w; c.getContext('2d').drawImage(s, 0, (s.height - sh) / 2, sw, sh, 0, 0, w * 2, h * 2); cam.aspect = a0; return c; };
  const TH = [[29.4, [-.95, -1.25, 1.75], [-.62, .02, .9]], [30.6, [-.9, -1.25, 1.8], [-.58, .02, .9]], [33.0, [-.5, -1.9, 1.62], [-.02, 0, 1.42]], [34.6, [.35, -1.05, 1.55], [.02, .02, .86]], [36.4, [-1.0, -1.55, 1.62], [-.45, 0, 1.3]], [38.2, [-.45, -1.1, 1.6], [.0, .0, .86]], [38.6, [-.35, -.85, 1.28], [.5, .02, .88]], [21.9, [-.3, -1.05, 1.5], [0, .12, .88]]];
  thumbs = TH.map(([T, p, t], i) => still(T, i, loc(i, ...p), loc(i, ...t), i === 2 || i === 4 ? 78 : 62));
  featArt[0] = still(21.9, 7, loc(7, -.12, -.62, 1.2), loc(7, .0, .04, .87), 58, 24, .01, 450, 450); featArt[1] = still(15.6, 7, loc(7, .1, -.62, 1.28), loc(7, -.02, .02, .87), 66, 24, .01, 450, 450); featArt[2] = still(21.9, 7, loc(7, 1.5, -2.3, 2.0), loc(7, 0, .05, .85), 66, 24, .01, 450, 450);
}
const hdr0 = {}; function hdrBoost(f) { for (const n in hdrM) { hdr0[n] = hdr0[n] || hdrM[n].color.clone(); hdrM[n].color.copy(hdr0[n]).multiplyScalar(f); } reels.forEach(r => r.m.color.setScalar(f > 1 ? 1.6 : .95)); }
/* ---- everything that moves in the room, at time T ---- */
const zq = (o, base, a) => { o.quaternion.copy(base.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a)); };
function roomSet(T, still_) {
  const D = dyn, B = wheelBase; if (!B.d0_rotor) return;
  // roulette: the ball loses speed, drops, bounces, then rides with the wheel
  { const w = T * 1.5, r = .40, c = [-.68, 0, HT + .02]; zq(D.d0_rotor, B.d0_rotor, w); const t1 = 28.95, u = clamp((T - 26.5) / (t1 - 26.5), 0, 1), after = Math.max(0, T - t1), aL = -(t1 * 1.5) + 2.2, a = T < t1 ? aL - (1 - u) ** 1.6 * 9 : aL - 0 - after * -1.5 * -1, rad = T < t1 ? mix(.90, .70, E.i3(clamp((u - .55) / .45, 0, 1))) : .655 + .02 * Math.abs(Math.sin(after * 14)) * Math.exp(-after * 5), z = T < t1 ? mix(.045, .02, E.i3(clamp((u - .55) / .45, 0, 1))) : .006 + .03 * Math.abs(Math.sin(after * 11)) * Math.exp(-after * 6); D.d0_rball.position.copy(loc(0, c[0] + Math.cos(-a) * r * rad, c[1] + Math.sin(-a) * r * rad, c[2] + z)); }
  { const r = .44, t1 = 30.95, u = clamp((T - 28.4) / (t1 - 28.4), 0, 1), e = 1 - (1 - u) ** 1.9, aF = -14 / 18 * TAU_, a = aF + (1 - e) * 15, rad = mix(.90, .82 * 330 / 512, E.i2(clamp((u - .35) / .65, 0, 1))) + .06 * Math.sin(u * 30) * (1 - u) * (u > .4 ? 1 : 0), z = mix(.065, .012, E.i2(clamp((u - .3) / .7, 0, 1))); D.d1_bball.position.copy(loc(1, -.62 + Math.cos(a) * r * rad, Math.sin(a) * r * rad, HT + .02 + z)); }
  reels.forEach(({m, c, r}) => { const go = 30.9 + c * .06, stop = [31.62, 31.80, 31.98][r] + (c === 1 ? 0 : .25 * (c + 1)), idx = c === 1 ? ART.STRIPS[r].indexOf(7) : [2, 5, 3][(r + c) % 3], p = k(T, go, stop, E.back), turns = [2, 3, 4][r]; m.map.offset.y = (idx + .5) / 8 - .8125 + turns * (1 - p) + (T < go ? .0 : 0); });
  // billiards
  { const f = clamp((T - SIM0) * SIMHZ, 0, sim.frames.length - 1.001), i = Math.floor(f), u = f - i, A = sim.frames[i], Bf = sim.frames[Math.min(i + 1, sim.frames.length - 1)]; pballs.forEach((m, n) => { const a = A[n], b = Bf[n], sunk = a[6] >= 0; m.position.set(mix(a[0], b[0], u) * PK, mix(a[1], b[1], u) * PK, HT + BR * PK - (sunk ? .09 : 0)); m.visible = !(sunk && f / SIMHZ > a[6] + .15); m.quaternion.set(a[2], a[3], a[4], a[5]).multiply(m.userData.q0); });
    const back = k(T, 38.0, 38.55, E.sine) * .16, hit = k(T, SIM0 - .11, SIM0 + .02, E.i2), out = k(T, SIM0 + .25, SIM0 + .9, E.io || E.sine), gap = .012 + back * (1 - hit) - .02 * hit; D.d6_cue.position.copy(loc(6, -.65 * PK - BR * PK - gap - out * .7, .012 * PK, HT + BR * PK + .008 + out * .12)); }
  // blackjack table: the count, then the shared deal
  const cOut = i => k(T, 16.75 + i * .035, 17.2 + i * .035, E.i2);
  ccards.forEach((g, i) => { const a = CC0 + i * CCs; g.visible = T >= a && T < 17.5; if (!g.visible) return; const th = Math.PI / 2 + (3 - i) * .172, [x, y] = onArc(.47, th), p = k(T, a, a + .42, E.o3), ex = cOut(i), fl = k(T, a + .06, a + .34, E.sine);
    g.position.set(mix(SHOEP[0], x, p) + ex * -1.3, mix(SHOEP[1], y, p) + ex * .22, HT + .0012 + i * .0004 + Math.sin(p * Math.PI) * .075); g.rotation.set(0, mix(Math.PI, 0, fl), mix(-.9, Math.PI / 2 - th, p) + ex * 1.2); });
  seatChips.forEach(c => { c.g.visible = T >= c.at && T < 26; const p = k(T, c.at, c.at + .2, E.i2), b = T > c.at + .2 ? .008 * Math.max(0, 1 - (T - c.at - .2) / .18) * Math.abs(Math.sin((T - c.at - .2) * 26)) : 0; c.g.position.set(c.x, c.y, mix(HT + .35, c.z, p) + b); c.g.rotation.set(0, 0, c.i + c.z * 300); });
  seatCards.forEach(c => { c.g.visible = T >= c.at && T < 26 || T > 39; if (!c.g.visible) return; const p = k(T, c.at, c.at + .4, E.o3); c.g.position.set(mix(SHOEP[0], c.x, p), mix(SHOEP[1], c.y, p), HT + .0012 + c.lay * .0009 + Math.sin(p * Math.PI) * .09); c.g.rotation.set(0, mix(Math.PI, 0, k(T, c.at + .05, c.at + .35, E.sine)), mix(-.9, c.rz, p)); });
  if (T > 39) seatChips.forEach(c => { c.g.visible = true; });
  // doors
  const op = k(T, 25.9, 27.0, E.i2) * 1.75; D.hingeL.rotation.y = op; D.hingeR.rotation.y = -op;
}
/* ---- the visit ---- */
const visitAt = T => VA.reduce((u, a, i) => i ? u + k(T, a - VG, a, x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2) : u, 0);
const HOLD = [   // camera and target when it lands, and when it leaves, in each station's frame
  [[-.75, -4.05, 2.15], [-.12, 0, 1.62], [-.62, -3.15, 2.05], [-.30, 0, 1.45]], [[.55, -4.05, 2.15], [.0, 0, 1.62], [-.20, -3.2, 2.05], [-.20, 0, 1.45]], [[-.75, -3.9, 1.7], [0, 0, 1.62], [.12, -2.95, 1.62], [0, 0, 1.52]], [[.7, -4.0, 2.2], [.05, 0, 1.6], [.10, -3.1, 2.1], [0, 0, 1.42]],
  [[.85, -3.8, 1.75], [0, 0, 1.6], [.05, -2.85, 1.62], [0, 0, 1.48]], [[-.7, -4.0, 2.2], [-.03, 0, 1.6], [-.05, -3.1, 2.1], [0, 0, 1.42]], [[-1.1, -3.9, 2.0], [.06, 0, 1.58], [-.35, -3.2, 2.15], [.05, 0, 1.42]], [[.6, -4.2, 2.25], [0, 0, 1.62], [0, -3.6, 2.2], [0, 0, 1.5]]];
function visitCam(T) {
  const u = visitAt(T), i = Math.min(7, Math.floor(u + 1e-6)), f = u - i, at = j => { const h = HOLD[j], q = k(T, VA[j] - .25, VA[j] + 1.75, E.lin); return {p: h[0].map((v, n) => mix(v, h[2][n], q)), t: h[1].map((v, n) => mix(v, h[3][n], q))}; };
  let A = at(i); if (f > 1e-5 && i < 7) { const B = at(i + 1), pull = Math.sin(Math.PI * f); A = {p: A.p.map((v, n) => mix(v, B.p[n], f) + (n === 1 ? -.5 * pull : n === 2 ? .12 * pull : 0)), t: A.t.map((v, n) => mix(v, B.t[n], f))}; }
  let p = loc(u, ...A.p), t = loc(u, ...A.t), fov = 57, shift = -.25, ap = .010;
  if (T < VA[0]) { const q = k(T, V0, VA[0] + .1, x => 1 - (1 - x) ** 2.4); const s0 = loc(0, .5, -14.6, 3.1), s1 = loc(0, 0, -1, 2.6); p = s0.lerp(p, q); t = s1.lerp(t, q); fov = mix(66, 57, q); shift = mix(-.08, -.25, q); }
  if (T > VUP) { const q = k(T, VUP, VUP + 2.2, E.sine), a = 7 + (T - VUP) * .16, p1 = loc(a, 0, -10.4, 3.5), t1 = loc(a, 0, -1, 2.3); p.lerp(p1, q); t.lerp(t1, q); fov = mix(57, 68, q); shift = mix(-.25, 0, q); ap = mix(.01, .06, k(T, REC - .8, REC + .3)); }
  return {p, t, fov, shift, ap, u};
}
const seg = T => T < CUT1 ? 'studio' : T < TT + .55 ? 'table' : T < V0 ? 'hall' : T < Te + .45 ? 'visit' : 'end';
let shotO = {};
function pose(T) {
  const s = seg(T);
  if (s === 'studio' || s === 'end') return studioPose(T, s === 'end' ? T - OFF : T);
  for (const n in parts) parts[n].forEach(o => { o.parent !== sc3 && (o.visible = n === 'hall' ? s === 'hall' : s !== 'hall'); });
  beyond.visible = s === 'hall'; G7.visible = G6.visible = s !== 'hall'; roomSet(T); let p, t, fov, shift = 0, ap, f;
  if (s === 'table') {
    const wh = k(T, CUT1, CUT1 + .5, E.expo), up = k(T, 17.0, 18.35, x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), slow = k(T, CUT1, 17, E.lin), late = k(T, 18, TT + .5, E.lin);
    const a = [mix(.10, -.06, slow) + (1 - wh) * .9, mix(-1.02, -.94, slow), 1.50], at = [0 + (1 - wh) * 2.6, .02, .905], b = [mix(.40, -.15, late), mix(-2.35, -2.0, late), 4.15], bt = [0, -.02, .86], q = up;
    p = loc(7, ...a.map((v, i) => mix(v, b[i], q))); t = loc(7, ...at.map((v, i) => mix(v, bt[i], q))); fov = mix(56, 60, q); shift = mix(.02, -.03, q); ap = mix(.009, .006, q); f = p.distanceTo(loc(7, 0, mix(0, -.1, q), HT)); keyAt(7, .15, -.1, 2.95, 1.3, .62); probe(7);
  } else if (s === 'hall') {
    const q = k(T, TT + .6, 26.2, E.sine), r = k(T, 26.0, V0 + .1, E.i2); p = new THREE.Vector3(HX + .12 * Math.sin(T * .8), mix(1.35, 1.6, q), mix(6.3, 4.0, q) - r * 2.6); t = new THREE.Vector3(HX, mix(1.95, 1.7, q), 0); fov = mix(58, 56, q); ap = .012; f = p.z; keyAt(0, 0, 0, 9, 0); key.position.set(HX, 3.9, 2.6); key.target.position.set(HX, 1.2, 0); key.target.updateMatrixWorld(); key.intensity = .9; key.angle = .75; probe(8);
  } else { const v = visitCam(T); ({p, t, fov, shift, ap} = v); f = Math.min(p.distanceTo(t), 4.2); const j = Math.round(v.u); const KP = [[-.55, -.1, .9], [-.55, -.1, .9], [0, -1.6, .8], [0, -.1, 1.3], [0, -1.6, .6], [0, -.1, 1.3], [.1, 0, 1.25], [.15, -.1, 1.3]][j]; keyAt(j, KP[0], KP[1], 2.95, KP[2], .75); probe(j); }
  cam.aspect = W / H; view(p, t, fov); return Object.assign(shotO, {scene: sc3, cam, focus: f, ap, shift, key, keySize: .10, plate: null});
}
function studioPose(T, t) {
  const end = T >= Te; probe(9); letters.visible = end;
  const dim = 0, flare = Math.max(0, 1 - Math.abs(t - 3.25) / .5) * .5 + (end ? Math.max(0, 1 - (t - 12.6) / .7) * 1 : 0);
  skey.intensity = (mix(1.0, 1.35, k(t, 0, 2.4, E.sine)) + flare) * (end ? .95 : 1); srim.intensity = t > 5.3 && !end ? .5 : .9;
  let cz = 10, fov = 35; if (t < 2.4) cz = mix(10, 9.6, k(t, 0, 2.2, E.sine)); else if (t < 5.3) cz = mix(10, 9.35, k(t, 2.4, 5.3, E.sine)); else if (!end) cz = mix(10, 9.4, k(t, 6, 11.9, E.sine)); else cz = mix(10, 9.55, k(t, 13.4, 17, E.sine)); if (end) fov = mix(29, 35, k(t, 12.6, 13.3, E.expo));
  let sx = 0, sy = 0; for (const [ti, a] of [[3.22, .02], [12.6, .03], [14.8, .016]]) { const d = t - ti; if (d >= 0 && d < .28) { const f = (1 - d / .28) ** 2 * a; sx += f * Math.sin(d * 95); sy += f * Math.cos(d * 77); } }
  const drift = t > 8.6 && !end ? .22 * Math.sin((t - 8.6) * .5) : end ? .12 * Math.sin((t - 12.6) * .5) : .15 * Math.sin(t * .6); scam.position.set(sx + drift, sy, cz); scam.lookAt(drift * .6, 0, 0); scam.fov = fov; let focus = cz - .4, ap = .10;
  // hero chip
  hero.visible = !end ? t < 2.75 : t > 13.85;
  if (!end && t < 2.75) { const ant = k(t, 1.9, 2.15, E.o2), out = k(t, 2.15, 2.7, E.i3), z = mix(3.5, 4.1, k(t, 0, 1.9, E.sine)) - .35 * ant - 3 * out; set(hero, 3.2 * out, .25 - .08 * ant + 5.5 * out, z); hero.rotation.set(-.34 + .07 * Math.sin(t * 1.3) - .3 * ant + 2.5 * out, mix(-.75, .28, k(t, 0, 2, E.sine)), .1 * Math.sin(t * .9) + 2 * out); hero.userData.m.rotation.z = -.35 + t * .28 + out * 8; hero.scale.setScalar(1); if (t < 2.2) { focus = cz - z - .1; ap = .055; } }
  else if (end && t > 13.85) { const p = k(t, 13.9, 14.8, E.expo), land = k(t, 14.8, 15.6, E.el), sq = t < 14.8 ? 0 : 1 - land; set(hero, 0, mix(5.2, .92, p) + (t > 14.8 ? .05 * Math.sin((t - 14.8) * 2) : 0), mix(-2, .4, p)); hero.rotation.set(mix(3.6, -.22, p), .30 * Math.sin((t - 14.8) * .9) * p, mix(1.4, -.08, p)); hero.userData.m.rotation.z = mix(-6, 0, p); hero.scale.set(.95 * (1 + .14 * sq), .95 * (1 - .2 * sq), .95 * (1 + .14 * sq)); }
  const on = !end && t > 2.35 && t < 6;
  for (const [g, a, fx0, fy0, tx, ty, tz, rz] of [[ace, 2.5, -3.2, 3.8, -.52, .62, 1.0, -.13], [king, 2.66, 3.3, 4.4, .52, .5, 1.25, .14]]) { g.visible = on; if (!on) continue; const p = k(t, a, a + .72, E.expo), px = k(t, a, a + .72, E.o2), land = a + .55, sq = t > land ? 1 - k(t, land, land + .55, E.el) : 0, ex = k(t, 5.2, 5.75, E.i3), bob = Math.sin((t - a) * 1.6) * .04;
    set(g, mix(fx0, tx, px) + ex * (tx * 2 - 4), mix(fy0, ty, p) + bob + ex * 2.2, mix(-2, tz, p) - ex * 3); g.rotation.set(-.14 + .06 * Math.sin(t), mix(Math.PI * 1.15, 0, k(t, a + .05, a + .6, E.o3)) + .12 * Math.sin(t * .8 + a), mix(rz * 4, rz, p) + ex); g.scale.set(1.45 * (1 + .07 * sq), 1.45 * (1 - .07 * sq), 1.45); }
  burst.forEach((b, i) => { b.g.visible = !end && t > 3.2 && t < 6; if (!b.g.visible) return; const p = k(t, 3.2 + i * .012, 4.4, E.expo), ex = k(t, 5.15, 5.75, E.i2), d = b.d * p + .12 * (t - 3.2); set(b.g, Math.cos(b.a) * d * (b.z > 1 ? .9 : 1.05) - ex * 7, .45 + Math.sin(b.a) * d * 1.2 - .1 * (t - 3.2), b.z); b.g.rotation.set(b.tilt + t * .8, b.spin * p + t * .4, t * .3 * b.spin); b.g.scale.setScalar(mix(.2, 1, p)); });
  const swp = !end ? k(T, T0, T0 + .34, E.i2) : 0; phone.visible = !end && t > 5.5;
  if (phone.visible) { const ant = k(t, 5.55, 5.8, E.o2), up_ = k(t, 5.8, 6.75, E.expo), turn = k(t, 5.8, 7.1, E.o3), side = k(t, 8.6, 9.5, E.o3); set(phone, mix(0, -.93, side) - swp * 7, mix(-5.4, -.2, up_) - .25 * ant * (1 - up_) + .05 * Math.sin((t - 6) * 1.1), mix(.2, -.1, side)); phone.rotation.set(mix(.25, .03, turn) + .02 * Math.sin(t * .9), mix(.95, .24, turn) + mix(0, .2, side) + .05 * Math.sin(t * .7), mix(-.08, .02, turn)); }
  panels.forEach((m, i) => { const a = 9.0 + i * .18, p = k(t, a, a + .75, E.back); m.visible = !end && t > a; set(m, mix(4.6, .775, p) - swp * 7 + .04 * Math.sin((t - a) * 1.3 + i), 1.02 - i * .80 + .04 * Math.sin((t - a) * 1.1 + i * 2), .75 + i * .08); m.rotation.set(0, -.12, mix(.2, 0, p)); });
  boom.forEach(b => { b.g.visible = end; if (!end) return; const p = k(t, 12.6, 13.7, E.expo), fall = Math.max(0, t - 13.4), d = b.d * p + .45 * fall * Math.exp(-fall * .3); set(b.g, b.dir.x * d * 1.05, b.dir.y * d * 1.25 - .10 * fall, b.dir.z * d * 1.3 - 1.8 * k(t, 13.3, 15, E.sine)); b.g.rotation.set(b.tilt + t * .5, b.spin * p + t * .3, t * .2 * b.spin); b.g.scale.setScalar(mix(.3, 1, p)); });
  if (end) { letters.scale.set(LSC, LSC * 1.12, LSC * .8); set(letters, 0, -.72, .35); LT.forEach((p, i) => { const q = k(t, 14.15 + i * .045, 14.75 + i * .045, E.expo), b = k(t, 14.45 + i * .045, 15.2 + i * .045, E.el); p.visible = t > 14.15 + i * .045; p.position.y = mix(5, 0, q); p.position.z = mix(5, 0, q); p.rotation.x = mix(-2.2, 0, q) + .05 * Math.sin((t - 14.8) * 1.4 + i * .5); }); }
  setDust(T, t > 5.3 && !end ? .6 : 1, focus, ap, cz);
  // backdrop: whip pan from the warm hall to the green wall, and out towards the table
  const wp = k(t, 5.05, 5.8, x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2), pan = !end ? wp + .55 * swp : 0, gl = end ? 1.0 + 2.0 * Math.max(0, 1 - (t - 12.6) / .5) : mix(.75, 1, k(t, 0, 1.5)) + .5 * Math.max(0, 1 - Math.abs(t - 3.25) / .4), zoom = 1 - .012 * (end ? t - 12.6 : t);
  return Object.assign(shotO, {scene: studio, cam: scam, focus, ap, shift: 0, key: skey, keySize: .8, plate: target => { const u = plateM.uniforms; u.a.value = end ? plC : plA; u.b.value = plB; u.xf.value.set(pan + drift * .10 + sx * .4, sy * .4, zoom, 0); u.g.value.set(gl, gl, gl).multiplyScalar(wp > .5 ? 1.5 : 1.5); blit(plateM, target); }});
}
let LSC = 1;
/* ---- image ---- */
const cv = document.getElementById('cv'), g = cv.getContext('2d'); cv.width = W; cv.height = H; let NS = 8;
const FAST = [[2.1, 2.8], [5.05, 6.3], [11.8, 12.75], [16.75, 18.3], [25.9, 28.0], ...VA.slice(1).map(a => [a - VG, a]), [VUP + .2, REC], [45.85, 46.7], [46.9, 48.2]];
function samples(T) { return FAST.some(([a, b]) => T >= a && T <= b) ? Math.round(NS * 1.7) : NS; }
function draw(T, n) {
  T = clamp(T, 0, DUR); tCur = T; if (T > 5.4 && T < CUT1) drawScreen(T);
  screens.forEach(m => m.color.setScalar(1.2)); shoot(T, n || samples(T), pose);
  const s = seg(T), t = s === 'end' ? T - OFF : T, wash = s === 'visit' ? .80 * k(T, VUP + .7, REC + .2, E.sine) : 0, fl = s === 'end' ? Math.max(0, 1 - (t - 12.6) / .45) * 1.6 : 0;
  const door = s === 'hall' ? k(T, 25.95, V0, E.i2) : 0, flash = s === 'visit' ? (1 - k(T, V0, V0 + .75, E.o2)) : 0;
  finish({ex: s === 'studio' ? .92 : s === 'end' ? .92 : s === 'hall' ? 1.7 : s === 'visit' ? 1.45 : 1.15, bl: s === 'studio' || s === 'end' ? .07 : .075, vg: s === 'visit' ? .5 : .6, gr: .035, sat: 1.0, seed: Math.floor(T * 24) % 17, wash, tint: new THREE.Vector3(1.02, 1, .97), wcol: new THREE.Vector3(.010, .004, .005)});
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(R.domElement, 0, 0, W, H); g.textBaseline = 'alphabetic';
  const light = (a, y = .5, r = 1250) => { if (a <= 0) return; g.globalCompositeOperation = 'screen'; const f = g.createRadialGradient(W / 2, H * y, 0, W / 2, H * y, r); f.addColorStop(0, `rgba(255,246,222,${Math.min(1, a)})`); f.addColorStop(.55, `rgba(255,205,120,${Math.min(1, a * .75)})`); f.addColorStop(1, `rgba(229,160,70,${Math.min(1, a * a * .8)})`); g.fillStyle = f; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; };
  if (door) light(door * 1.1, .50, 500 + 1500 * door); if (flash) light(flash * 1.1); if (fl) { g.fillStyle = `rgba(255,248,225,${Math.min(.95, fl * .6)})`; g.fillRect(0, 0, W, H); }
  overlays(g, T, t, s);
}
