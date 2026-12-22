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
