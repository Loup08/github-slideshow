// Îles, pics karstiques, arches, cascades. Et la grille de hauteurs qui sert à tout :
// collisions, ombres portées, écume des rivages, mini-carte.
import * as THREE from '../lib/three.module.min.js';
import { TAILLE, SOLEIL, bruit, fbm, graine, serre, lisse, mel, matiere, U } from './commun.js';

export const NG = 1024;
export const grille = new Float32Array(NG * NG).fill(-14);
const versG = v => (v / TAILLE + .5) * NG - .5;

export function hauteur(x, z) {
  const gx = serre(versG(x), 0, NG - 1.001), gz = serre(versG(z), 0, NG - 1.001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = j * NG + i;
  return mel(mel(grille[k], grille[k + 1], u), mel(grille[k + NG], grille[k + NG + 1], u), v);
}
export function poserHauteur(x, z, r, h) {
  const n = Math.ceil(r / TAILLE * NG), ci = Math.round(versG(x)), cj = Math.round(versG(z));
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= NG || b >= NG || i * i + j * j > n * n) continue;
    if (grille[b * NG + a] < h) grille[b * NG + a] = h;
  }
}
function rasteriser(pos, idx) {
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ax = versG(pos[a]), az = versG(pos[a + 2]), bx = versG(pos[b]), bz = versG(pos[b + 2]), cx = versG(pos[c]), cz = versG(pos[c + 2]);
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .3)), x1 = Math.min(NG - 1, Math.floor(Math.max(ax, bx, cx) + .3));
    const z0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - .3)), z1 = Math.min(NG - 1, Math.floor(Math.max(az, bz, cz) + .3));
    const D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-6) continue;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D, w = 1 - u - v;
      if (u < -.15 || v < -.15 || w < -.15) continue;
      const h = u * pos[a + 1] + v * pos[b + 1] + w * pos[c + 1], k = z * NG + x;
      if (h > grille[k]) grille[k] = h;
    }
  }
}

// ---------- plan de la baie ----------
export const ILES = [
  { x: 0, z: 300, r: 175, h: 26, s: 1 },        // le port
  { x: -800, z: -130, r: 400, h: 104, s: 2 },   // la colline aux cerisiers
  { x: 660, z: -430, r: 210, h: 10, s: 3 },     // la plage des crocs
];
const iles = (x, z) => {
  let h = -14;
  for (const i of ILES) {
    const d = Math.hypot(x - i.x, z - i.z) / i.r; if (d > 1.4) continue;
    const n = fbm(x * .008 + i.s * 9, z * .008, i.s, 4);
    const e = 1 - d - n * .55;
    if (e <= -.3) continue;
    const bosse = lisse(0, 1, e) * i.h * (1 + n * .5) + lisse(-.04, .07, e) * 5 - 4 + lisse(-.3, 0, e) * 3;
    h = Math.max(h, bosse + bruit(x * .05, z * .05, 3) * 1.2 * lisse(0, .2, e));
  }
  return h;
};
// Couloirs à laisser libres : le canal d'arrivée, le défilé des crocs, l'allée des torii.
export const DEFILE = [[330, -120], [430, -250], [560, -300], [650, -420], [640, -560], [760, -680], [930, -700]];
const COULOIRS = [[[0, 1500], [0, 480]], ...DEFILE.slice(1).map((p, i) => [DEFILE[i], p]), [[-300, 330], [-520, 130]], [[-60, 200], [330, -120]], [[-380, -420], [-700, -640]], [[0, 100], [60, -900]]];
const distSeg = (x, z, [[ax, az], [bx, bz]]) => { const dx = bx - ax, dz = bz - az, t = serre(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const libre = (x, z, r) => COULOIRS.every(c => distSeg(x, z, c) > r + 34) && Math.hypot(x, z - 330) > r + 300 && Math.hypot(x + 800, z + 130) > r + 390;

function listePics() {
  const r = graine(4242), L = [];
  const ajout = (x, z, R, h, sat = true) => {
    L.push({ x, z, R, h, s: r() * 100, lx: (r() - .5) * .7, lz: (r() - .5) * .7 });
    if (sat) for (let k = 0, n = r() * 3 | 0; k < n; k++) {
      const a = r() * 6.28, q = R * (.9 + r() * .5), rr = R * (.35 + r() * .3), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q;
      if (libre(X, Z, rr)) L.push({ x: X, z: Z, R: rr, h: h * (.3 + r() * .4), s: r() * 100, lx: (r() - .5) * .8, lz: (r() - .5) * .8 });
    }
  };
  // Pics placés à la main : ils cadrent l'arrivée et portent des brasiers.
  ajout(-235, 830, 48, 175); ajout(262, 905, 40, 135); ajout(330, 560, 44, 118, false);
  ajout(730, -330, 74, 330); ajout(-330, -560, 50, 210); ajout(-150, 1130, 24, 62); ajout(175, 1270, 20, 48);
  // Les crocs : massif serré autour du défilé.
  for (let i = 0, e = 0; i < 24 && e < 900; e++) {
    const a = r() * 6.28, q = Math.sqrt(r()) * 480, x = 640 + Math.cos(a) * q, z = -430 + Math.sin(a) * q, R = 34 + r() * 40;
    if (!libre(x, z, R) || L.some(p => Math.hypot(p.x - x, p.z - z) < (p.R + R) * .95)) continue;
    ajout(x, z, R, 130 + r() * 230); i++;
  }
  // Pics épars, puis la couronne qui ferme l'horizon.
  for (let i = 0, e = 0; i < 20 && e < 900; e++) {
    const x = (r() - .5) * 2300, z = (r() - .5) * 2300, R = 26 + r() * 34;
    if (!libre(x, z, R) || Math.hypot(x - 640, z + 430) < 520 || L.some(p => Math.hypot(p.x - x, p.z - z) < (p.R + R) * 2)) continue;
    ajout(x, z, R, 80 + r() * 190); i++;
  }
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * 6.283 + r() * .12, q = 1420 + r() * 180, x = Math.cos(a) * q, z = Math.sin(a) * q;
    if (Math.abs(x) < 190 && z > 0) continue;
    ajout(serre(x, -1600, 1600), serre(z, -1600, 1600), 60 + r() * 50, 170 + r() * 260, false);
  }
  return L;
}

function maillePic(p, seg, nr, sortie) {
  const base = sortie.pos.length / 3, fond = -14, anneaux = [];
  const profil = t => .66 * Math.pow(Math.max(0, 1 - Math.pow(t, 3.4)), .5) + .5 * Math.exp(-t * 7) + .10 * Math.exp(-Math.pow((t - .72) * 5, 2));
  for (let j = 0; j <= nr; j++) {
    const t = j / nr, y0 = fond + (p.h - fond) * Math.pow(t, .92), pr = profil(t), an = [];
    for (let i = 0; i < seg; i++) {
      const a = i / seg * 6.2832, dx = Math.cos(a), dz = Math.sin(a), yy = y0 / p.R;
      const n1 = fbm(dx * 1.35 + p.s, yy * .6, dz * 1.35 + p.s, 4);
      const cr = Math.abs(bruit(dx * 3.6 + p.s, yy * .42 + 5, dz * 3.6)) , n3 = bruit(dx * 9 + p.s, yy * 2.6, dz * 9);
      const r = p.R * pr * (1 + n1 * 1.05 + (cr - .22) * .62 + n3 * .10);
      const tt = Math.pow(t, 1.5) * p.R, y = y0 + (n1 * .30 + n3 * .05) * p.R * lisse(.55, .95, t);
      const X = p.x + dx * r + p.lx * tt, Z = p.z + dz * r + p.lz * tt;
      sortie.pos.push(X, y, Z); sortie.ao.push(serre(.42 + cr * 1.5 + n1 * .5 + t * .15, .25, 1)); an.push([X, y, Z]);
    }
    anneaux.push(an);
  }
  for (let j = 0; j < nr; j++) for (let i = 0; i < seg; i++) {
    const a = base + j * seg + i, b = base + j * seg + (i + 1) % seg, c = a + seg, d = b + seg;
    sortie.idx.push(a, c, b, b, c, d);
  }
  return anneaux;
}
function mailleArche(x, z, ang, L, H, R, s, sortie, capsules) {
  const base = sortie.pos.length / 3, nl = 40, nc = 18, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let j = 0; j <= nl; j++) {
    const t = j / nl * Math.PI, cx = -Math.cos(t) * L, cy = Math.sin(t) * H - 12, tx = Math.sin(t) * L, ty = Math.cos(t) * H, m = Math.hypot(tx, ty);
    const px = -ty / m, py = tx / m, rr = R * (1 + .7 * Math.pow(Math.abs(Math.cos(t)), 2.5));
    if (j % 3 === 0) capsules.push({ x: x + ca * cx, y: cy, z: z + sa * cx, r: rr * .95 });
    for (let i = 0; i < nc; i++) {
      const a = i / nc * 6.2832, u = Math.cos(a), v = Math.sin(a);
      const n = fbm(cx * .045 + u + s, cy * .045, v + s, 4), cr = Math.abs(bruit(cx * .09 + u * 2, cy * .05, v * 2 + s));
      const q = rr * (1 + n * 1.1 + (cr - .2) * .6), lx = cx + px * u * q, ly = cy + py * u * q, lz = v * q;
      sortie.pos.push(x + ca * lx - sa * lz, ly, z + sa * lx + ca * lz); sortie.ao.push(serre(.5 + cr * 1.4, .3, 1) * (u < 0 ? .75 : 1));
    }
  }
  for (let j = 0; j < nl; j++) for (let i = 0; i < nc; i++) {
    const a = base + j * nc + i, b = base + j * nc + (i + 1) % nc, c = a + nc, d = b + nc;
    sortie.idx.push(a, b, c, b, d, c);
  }
}

export function ombre(x, y, z) {
  let o = 1, d = 12;
  for (let i = 0; i < 26; i++) {
    const h = hauteur(x + SOLEIL.x * d, z + SOLEIL.z * d), e = (y + SOLEIL.y * d - h) / (d * .10 + 4);
    if (e < o) o = e; if (o < -1) return 0; d *= 1.17; d += 2;
  }
  return lisse(-.6, 1, o);
}

const matRelief = () => matiere({
  uniforms: { uRose: { value: 0 } },
  vert: /* glsl */`
    attribute vec2 aLum; varying vec3 vP,vN; varying vec2 vL; varying float vE,vO;
    void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normal; vL=aLum; vE=eveil(p.xz); vO=onde(p.xz); gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`
    varying vec3 vP,vN; varying vec2 vL; varying float vE,vO;
    void main(){
      vec3 n=normalize(vN), w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z;
      vec4 a=texture(uBruit,vP.zy*vec2(.021,.0095)), b=texture(uBruit,vP.xz*.021), c=texture(uBruit,vP.xy*vec2(.021,.0095));
      vec4 a2=texture(uBruit,vP.zy*.085), b2=texture(uBruit,vP.xz*.085), c2=texture(uBruit,vP.xy*.085);
      float g=a.r*w.x+b.r*w.y+c.r*w.z, f=a2.r*w.x+b2.r*w.y+c2.r*w.z, ce=a.g*w.x+b.g*w.y+c.g*w.z;
      vec3 pb=vec3(0.,a.a-.5,a.b-.5)*w.x+vec3(b.b-.5,0.,b.a-.5)*w.y+vec3(c.b-.5,c.a-.5,0.)*w.z;
      vec3 pf=vec3(0.,a2.a-.5,a2.b-.5)*w.x+vec3(b2.b-.5,0.,b2.a-.5)*w.y+vec3(c2.b-.5,c2.a-.5,0.)*w.z;
      vec3 m=normalize(n-pb*1.25-pf*.95);
      float pres=1.-smoothstep(30.,170.,distance(vP,cameraPosition));
      if(pres>0.){ vec4 q=w.x>w.y&&w.x>w.z?texture(uBruit,vP.zy*.33):w.y>w.z?texture(uBruit,vP.xz*.33):texture(uBruit,vP.xy*.33); f=mix(f,f*.45+q.r*.55,pres*.75); vec3 qn=w.x>w.y&&w.x>w.z?vec3(0.,q.a-.5,q.b-.5):w.y>w.z?vec3(q.b-.5,0.,q.a-.5):vec3(q.b-.5,q.a-.5,0.); m=normalize(m-qn*.8*pres); }
      float strate=sin(vP.y*.34+g*9.)*.5+.5;
      vec3 roche=mix(vec3(.105,.110,.130),vec3(.330,.300,.285),smoothstep(.25,.78,g*.62+strate*.18+f*.22));
      roche*=.62+.55*smoothstep(.1,.55,ce);
      float mousse=smoothstep(.16,.46,m.y+(g-.5)*.75-.10);
      vec3 vert=mix(vec3(.030,.075,.052),vec3(.125,.180,.070),f*.75+m.y*.25);
      float rose=smoothstep(420.,250.,distance(vP.xz,vec2(-800.,-130.)));
      vert=mix(vert,vec3(.52,.23,.29),rose*smoothstep(.46,.66,f*.6+b.r*.45)*.8);
      vec3 alb=mix(roche,vert,mousse*step(1.5,vP.y+g*4.)*1.);
      alb*=mix(.38,1.,smoothstep(.2,3.8,vP.y+f*3.));
      float ao=vL.y*(.6+.4*smoothstep(.2,.6,f));
      float nl=max(dot(m,uSoleil),0.);
      vec3 V=normalize(cameraPosition-vP);
      float fr=pow(1.-max(dot(m,V),0.),4.);
      vec3 col=alb*(jourSoleil()*nl*vL.x*1.5+ambiance(m)*ao*1.35+lampes(vP,vE)*(.6+.4*ao)+feu(vP,m));
      col+=jourSoleil()*fr*max(dot(-V,uSoleil)*.5+.5,0.)*.22*vL.x*ao;
      col+=vec3(1.4,.55,.16)*vO*(.25+f)*alb*6.;
      gl_FragColor=vec4(brume(col,vP),1.);
    }`,
});

export async function batirRelief(scene, souffle) {
  const pics = listePics(), sect = new Map(), capsules = [], arbres = [], chutes = [];
  const secteur = (x, z) => { const k = Math.round(x / 700) + ',' + Math.round(z / 700); if (!sect.has(k)) sect.set(k, { pos: [], ao: [], idx: [] }); return sect.get(k); };
  const rnd = graine(91);
  let n = 0;
  for (const p of pics) {
    const loin = Math.hypot(p.x, p.z) > 1380, seg = loin ? 30 : serre(p.R * .95 | 0, 24, 62), nr = loin ? 24 : serre(p.h / 6.5 | 0, 16, 46);
    p.an = maillePic(p, seg, nr, secteur(p.x, p.z));
    p.haut = Math.max(...p.an[nr].map(v => v[1]));
    if (!(++n % 14)) await souffle();
  }
  // îles : une grille chacune
  for (const i of ILES) {
    const m = 110, e = i.r * 1.35, S = { pos: [], ao: [], idx: [] };
    for (let z = 0; z <= m; z++) for (let x = 0; x <= m; x++) {
      const X = i.x + (x / m * 2 - 1) * e, Z = i.z + (z / m * 2 - 1) * e; S.pos.push(X, iles(X, Z), Z); S.ao.push(1);
    }
    for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) {
      const a = z * (m + 1) + x, b = a + 1, c = a + m + 1, d = c + 1;
      if (Math.max(S.pos[a * 3 + 1], S.pos[b * 3 + 1], S.pos[c * 3 + 1], S.pos[d * 3 + 1]) < -9) continue;
      S.idx.push(a, c, b, b, c, d);
    }
    sect.set('ile' + i.s, S); await souffle();
  }
  const ARCHES = [[495, -275, 1.9, 44, 74, 13, 3], [648, -492, 1.65, 46, 92, 15, 8], [845, -690, 1.35, 42, 66, 12, 21], [30, -480, .1, 62, 88, 17, 33]];
  for (const a of ARCHES) mailleArche(...a.slice(0, 7), secteur(a[0], a[1]), capsules);
  for (const [k, S] of sect) if (k.startsWith('ile')) rasteriser(S.pos, S.idx);
  for (const p of pics) { // les pics seulement : une arche n'est pas un champ de hauteurs
    const pos = p.an.flat(2), seg = p.an[0].length, idx = [];
    for (let j = 0; j < p.an.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; idx.push(a, a + seg, b, b, a + seg, b + seg); }
    rasteriser(pos, idx);
  }
  await souffle();
  const mat = matRelief(), noms = [];
  for (const [k, S] of sect) {
    if (!S.idx.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); g.setIndex(S.idx); g.computeVertexNormals();
    const N = g.attributes.normal.array, lum = new Float32Array(S.pos.length / 3 * 2);
    for (let i = 0; i < lum.length / 2; i++) {
      const x = S.pos[i * 3], y = S.pos[i * 3 + 1], z = S.pos[i * 3 + 2];
      lum[i * 2] = ombre(x + N[i * 3] * 6, y + N[i * 3 + 1] * 6 + 1, z + N[i * 3 + 2] * 6); lum[i * 2 + 1] = S.ao[i];
      if (y > 9 && N[i * 3 + 1] > .5 && !k.startsWith('ile') && Math.hypot(x, z) < 1500 && rnd() < .26) arbres.push([x, y, z, N[i * 3 + 1]]);
    }
    g.setAttribute('aLum', new THREE.BufferAttribute(lum, 2));
    const m = new THREE.Mesh(g, mat); m.name = 'relief'; m.matrixAutoUpdate = false; scene.add(m); noms.push(m); await souffle();
  }
  // cascades : elles suivent la paroi, anneau par anneau
  const grands = pics.filter(p => Math.hypot(p.x - 640, p.z + 430) < 620 && p.h > 170 && p.R > 38).slice(0, 7);
  const extra = pics.filter(p => p.x === -235 || p.x === -330);
  for (const p of [...extra, ...grands]) {
    const seg = p.an[0].length, nr = p.an.length - 1; let mi = 0, md = 1e9; // face au couloir le plus proche
    const vise = p.x < 0 ? [0, p.z] : DEFILE.reduce((a, q) => Math.hypot(q[0] - p.x, q[1] - p.z) < Math.hypot(a[0] - p.x, a[1] - p.z) ? q : a);
    p.an[nr >> 1].forEach((v, i) => { const d = Math.hypot(v[0] - vise[0], v[2] - vise[1]); if (d < md) { md = d; mi = i; } });
    chutes.push(cascade(p, mi, seg, nr));
  }
  scene.add(mailleCascades(chutes));
  finirGrille();
  return { pics, arbres, capsules, chutes, reliefs: noms };
}

function cascade(p, mi, seg, nr) {
  const pts = [], larg = 4.5 + p.R * .07; let rmax = 0;
  for (let j = Math.round(nr * .90); j >= 0; j--) {
    const v = p.an[j][mi]; let dx = v[0] - p.x, dz = v[2] - p.z; const r = Math.hypot(dx, dz); dx /= r; dz /= r;
    rmax = Math.max(rmax, r); const q = Math.max(r, rmax * .985) + 2.2;
    pts.push([p.x + dx * q, v[1], p.z + dz * q, dx, dz]); if (v[1] < -1) break;
  }
  const b = pts[pts.length - 1]; return { pts, larg, pied: [b[0] + b[3] * 3, 0, b[2] + b[4] * 3] };
}
function mailleCascades(L) {
  const pos = [], uv = [], idx = [];
  for (const c of L) {
    let s = 0, prev;
    for (const q of c.pts) {
      if (prev) s += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]);
      for (let k = 0; k <= 4; k++) {
        const u = k / 4 * 2 - 1, W = c.larg * (1 + s * .0035), b = (1 - u * u) * 1.6;
        pos.push(q[0] - q[4] * u * W + q[3] * b, q[1], q[2] + q[3] * u * W + q[4] * b); uv.push(u, s);
      }
      if (prev) { const o = pos.length / 3 - 10; for (let k = 0; k < 4; k++) idx.push(o + k, o + k + 5, o + k + 1, o + k + 1, o + k + 5, o + k + 6); }
      prev = q;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, matiere({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vert: `varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    frag: /* glsl */`varying vec2 vU; varying vec3 vP;
      void main(){
        float v=vU.y+ (vU.y*vU.y)*.0; float t=uTemps;
        float a=texture(uBruit,vec2(vU.x*.16+.3,v*.0062-t*.21)).r, b=texture(uBruit,vec2(vU.x*.42,v*.013-t*.36)).r, c=texture(uBruit,vec2(vU.x*.9,v*.03-t*.6)).r;
        float bord=1.-smoothstep(.35,1.,abs(vU.x)+ (a-.5)*.9);
        float d=smoothstep(.30,.72,a*.45+b*.4+c*.25)*bord;
        vec3 col=mix(vec3(.28,.40,.48),vec3(.95,1.05,1.12),smoothstep(.35,.75,b*.6+c*.4))*(ambiance(vec3(0.,.6,.6))*2.3+jourSoleil()*.10)+feu(vP,vec3(0.,1.,0.))*.4;
        gl_FragColor=vec4(brume(col,vP),clamp(d*1.25,0.,.94)*smoothstep(0.,14.,vU.y));
      }` }));
  m.name = 'cascades'; m.renderOrder = 2; return m;
}

// Textures dérivées : relief (pour l'eau) et rien d'autre à faire en jeu.
export function finirGrille() {
  const d = new Uint8Array(NG * NG);
  for (let i = 0; i < d.length; i++) d[i] = serre((grille[i] + 14) / 28 * 255, 0, 255);
  const t = new THREE.DataTexture(d, NG, NG, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uRelief.value = t;
}
