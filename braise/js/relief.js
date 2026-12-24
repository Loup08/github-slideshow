// Îles, pics karstiques, arches, cascades. Et la grille de hauteurs qui sert à tout :
// collisions, ombres portées, écume des rivages, mini-carte.
import * as THREE from '../lib/three.module.min.js';
import { TAILLE, SOLEIL, bruit, fbm, graine, serre, lisse, mel, matiere, U, oct, couches, ombreur, VUE, REFL, OMB_A, OMB_B } from './commun.js';
import FALAISES from './falaises.js';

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

// Cinq falaises sculptées puis cuites dans Blender, trois niveaux de détail chacune.
let MODELES;
function preparerFalaises() {
  return FALAISES.map((f, q) => ({ asp: f.asp, n: f.n.map(({ a, b, p }) => {
    const v = Float32Array.from(new Int16Array(oct(p)), x => x / 32767 * 3), w = a + 1, uv = new Float32Array((b + 1) * w * 3), idx = [];
    let y = 0; for (let i = 0; i < w; i++) y += v[((b - 1) * w + i) * 3 + 1] / w; for (let i = 0; i < w; i++) v[(b * w + i) * 3 + 1] = y; // sommet arasé
    for (let j = 0; j <= b; j++) for (let i = 0; i < w; i++) uv.set([i / a, (Math.round(j * 1023 / b) + .5) / 1024, q], (j * w + i) * 3);
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const k = j * w + i; idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
    const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('aUV', new THREE.BufferAttribute(uv, 3)); g.setIndex(idx); g.computeBoundingSphere(); return { g, a, b, v, idx };
  }) }));
}
function dresser(p, r) { // choisit la falaise la plus proche en proportions et la pose
  const as = (p.h + 14) / p.R * (.9 + r() * .2); let q = 0; MODELES.forEach((m, i) => { if (Math.abs(Math.log(m.asp / as)) < Math.abs(Math.log(MODELES[q].asp / as))) q = i; });
  if (r() < .3) q = (q + 1 + (r() * 4 | 0)) % 5; p.q = q; p.a = r() * 6.283;
  p.m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, -14, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.a), new THREE.Vector3(p.R, p.h + 14, p.R));
  const e = p.m.elements, monde = v => { const o = new Float32Array(v.length); for (let i = 0; i < v.length; i += 3) { o[i] = e[0] * v[i] + e[8] * v[i + 2] + e[12]; o[i + 1] = e[5] * v[i + 1] + e[13]; o[i + 2] = e[2] * v[i] + e[10] * v[i + 2] + e[14]; } return o; };
  const n0 = MODELES[q].n[0], w = monde(n0.v); p.an = [...Array(n0.b + 1)].map((_, j) => [...Array(n0.a)].map((_, i) => { const k = (j * (n0.a + 1) + i) * 3; return [w[k], w[k + 1], w[k + 2]]; }));
  p.haut = p.an[n0.b][0][1]; rasteriser(monde(MODELES[q].n[1].v), MODELES[q].n[1].idx);
}
function mailleArche(x, z, ang, L, H, R, s, sortie, capsules) {
  const base = sortie.pos.length / 3, nl = 72, nc = 32, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let j = 0; j <= nl; j++) {
    const t = j / nl * Math.PI, cx = -Math.cos(t) * L, cy = Math.sin(t) * H - 12, tx = Math.sin(t) * L, ty = Math.cos(t) * H, m = Math.hypot(tx, ty);
    const px = -ty / m, py = tx / m, rr = R * (1 + .7 * Math.pow(Math.abs(Math.cos(t)), 2.5));
    if (j % 3 === 0) capsules.push({ x: x + ca * cx, y: cy, z: z + sa * cx, r: rr * .95 });
    for (let i = 0; i < nc; i++) {
      const a = i / nc * 6.2832, u = Math.cos(a), v = Math.sin(a);
      const n = fbm(cx * .045 + u + s, cy * .045, v + s, 5), cr = Math.abs(bruit(cx * .09 + u * 2, cy * .05, v * 2 + s));
      const q = rr * (1 + n * 1.1 + (cr - .2) * .6), lx = cx + px * u * q, ly = cy + py * u * q, lz = v * q;
      sortie.pos.push(x + ca * lx - sa * lz, ly, z + sa * lx + ca * lz); sortie.ao.push(serre(.5 + cr * 1.4, .3, 1) * (u < 0 ? .75 : 1));
    }
  }
  for (let j = 0; j < nl; j++) for (let i = 0; i < nc; i++) {
    const a = base + j * nc + i, b = base + j * nc + (i + 1) % nc, c = a + nc, d = b + nc;
    sortie.idx.push(a, b, c, b, d, c);
  }
}

export const ombre = (x, y, z) => { const i = serre(versG(x) | 0, 0, NG - 1), j = serre(versG(z) | 0, 0, NG - 1); return lisse(-9, 1, y - ombreH[j * NG + i]); };

const matRelief = pic => matiere({
  ombre: true, defines: pic ? { PIC: 1 } : {}, uniforms: { uFalN: FAL.n, uFalC: FAL.c },
  vert: /* glsl */`
    varying vec3 vP,vN; varying float vE,vO;
    #ifdef PIC
      attribute vec3 aUV; varying vec3 vU; flat varying vec4 vR;
    #endif
    void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vE=eveil(p.xz); vO=onde(p.xz);
      #ifdef PIC
        vU=aUV; vec3 X=modelMatrix[0].xyz; float R=length(X); vR=vec4(X.x/R,X.z/R,R/modelMatrix[1].y,0.); vN=vec3(0.);
      #else
        vN=normal;
      #endif
      gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`
    varying vec3 vP,vN; varying float vE,vO; uniform highp sampler2DArray uFalN,uFalC;
    #ifdef PIC
      varying vec3 vU; flat varying vec4 vR;
    #endif
    void main(){
      float dist=distance(vP,cameraPosition), ao=1., banc=.5, plat; vec3 V=(cameraPosition-vP)/dist, N;
      #ifdef PIC
        const float ASP[5]=float[5](${FALAISES.map(f => f.asp.toFixed(1)).join(',')});
        vec3 o=texture(uFalN,vU).xyz*2.-1.; o=normalize(vec3(o.x,o.y*vR.z*ASP[int(vU.z+.5)],o.z)); N=vec3(o.x*vR.x-o.z*vR.y,o.y,o.x*vR.y+o.z*vR.x);
        vec3 k=texture(uFalC,vU).rgb; ao=k.r; banc=k.g; plat=max(k.b*.9,smoothstep(.45,.8,N.y));
      #else
        N=normalize(vN); plat=smoothstep(.52,.80,N.y);
      #endif
      vec4 big=texture(uBruit,vP.xz*.0061), moy=texture(uBruit,vP.xz*.031);
      vec3 dx=dFdx(vP),dy=dFdy(vP),c=vec3(.47),d=vec3(0.); float a=.8, pres=(1.-smoothstep(90.,520.,dist))*(1.-uSimple); if(pres>.01) biplan(vP*.085,dx*.085,dy*.085,N,8.,c,d,a); a=mix(.8,a,min(pres*4.,1.)); c=mix(vec3(.47),c,.22+.40*pres); c*=c;
      if(dist<70.&&uSimple<.5){ vec3 c2,d2; float a2; biplan(vP*.37,dx*.37,dy*.37,N,8.,c2,d2,a2); float k2=1.-smoothstep(30.,70.,dist); d+=d2*.7*k2; c*=mix(1.,.45+c2.g*1.35,k2); a*=mix(1.,a2,k2*.6); } a=mix(1.,a,.62);
      vec3 m=normalize(N+d*mix(.25,.95,pres));
      // calcaire : bancs chauds et bancs gris, coulures sombres, pied mouillé
      vec3 roche=c*mix(vec3(.80,.86,1.0),vec3(1.32,1.10,.86),smoothstep(.25,.8,banc+(big.r-.5)*.5))*1.05;
      float cou=texture(uBruit,vec2(vP.x+vP.z,vP.y*.07)*.043).r; roche*=mix(1.,.42,smoothstep(.52,.74,cou)*(1.-plat));
      // végétation : elle s'accroche aux replats
      float haut=smoothstep(2.2,6.,vP.y+moy.r*4.), v=smoothstep(.30,.62,plat*1.05+(moy.r-.5)*.55+(big.r-.5)*.35)*haut;
      vec3 g1=vec3(.32,.40,.22), g2=vec3(.42,.36,.28), gn=vec3(.5,.5,.85); if(v>.01&&dist<270.&&uSimple<.5){ g1=textureGrad(uMatC,vec3(vP.xz*.17,9.),dx.xz*.17,dy.xz*.17).rgb; g2=textureGrad(uMatC,vec3(vP.xz*.075,10.),dx.xz*.075,dy.xz*.075).rgb; gn=textureGrad(uMatN,vec3(vP.xz*.17,9.),dx.xz*.17,dy.xz*.17).xyz; } float ter=smoothstep(.50,.68,moy.r*.6+big.g*.45);
      vec3 herbe=mix(g1*g1*vec3(1.05,1.25,.8)*1.5,g2*g2*1.1,ter*.75); herbe=mix(vec3(.050,.078,.026)*(.6+moy.r*.9),herbe,1.-smoothstep(60.,260.,dist)); herbe*=.65+.75*big.r;
      float rose=smoothstep(430.,260.,distance(vP.xz,vec2(-800.,-130.))); herbe=mix(herbe,vec3(.50,.20,.26)*(.5+g1.g),rose*smoothstep(.44,.62,moy.r*.65+g1.g*.35)*.72);
      vec3 alb=mix(roche,herbe,v); m=normalize(mix(m,normalize(N+vec3(gn.x*2.-1.,0.,gn.y*2.-1.)*.8*(1.-smoothstep(40.,140.,dist))),v)); a=mix(a,gn.z,v);
      #ifndef PIC
        float gr=(1.-smoothstep(1.2,4.2,vP.y+(moy.r-.5)*3.))*plat; if(gr>.01){ vec3 q=textureGrad(uMatC,vec3(vP.xz*.21,11.),dx.xz*.21,dy.xz*.21).rgb,qn=textureGrad(uMatN,vec3(vP.xz*.21,11.),dx.xz*.21,dy.xz*.21).xyz; alb=mix(alb,q*q*.8,gr); m=normalize(mix(m,normalize(N+vec3(qn.x*2.-1.,0.,qn.y*2.-1.)*.9),gr)); a=mix(a,qn.z,gr); }
      #endif
      float eau=1.-smoothstep(.3,3.2,vP.y+moy.r*2.6), hum=max(eau,uOrage*.55*(1.-v*.6)); alb*=mix(1.,.42,eau)*mix(1.,.78,uOrage);
      ao*=mix(1.,a,.35+.5*pres);
      float nl=max(dot(m,uSoleil),0.), so=nl>0.?soleilVu(vP,N):0., mi=max(dot(m,normalize(V+uSoleil)),0.), fr=pow(1.-max(dot(m,V),0.),4.);
      vec3 col=alb*(jourSoleil()*nl*so*1.7+ambiance(m)*ao*1.5+lampes(vP,vE)*(.35+.65*a)+feu(vP,m)*1.2);
      col+=alb*jourSoleil()*(1.-so)*.05*ao; // rebond
      col+=(jourSoleil()*pow(mi,mix(14.,70.,hum))*so*mix(.06,.42,hum)*step(.001,nl)+ciel(reflect(-V,m))*fr*ao*mix(.05,.34,hum))*a;
      col+=v*alb*jourSoleil()*pow(max(dot(-V,uSoleil),0.),3.)*so*.8;
      col+=vec3(1.4,.55,.16)*vO*(.25+a)*alb*6.;
      gl_FragColor=vec4(brume(col,vP),1.);
    }`,
});
const FAL = { n: { value: null }, c: { value: null } };

export async function batirRelief(scene, souffle) {
  const pics = listePics(), sect = new Map(), capsules = [], arbres = [], chutes = [];
  const secteur = (x, z) => { const k = Math.round(x / 700) + ',' + Math.round(z / 700); if (!sect.has(k)) sect.set(k, { pos: [], ao: [], idx: [] }); return sect.get(k); };
  const rnd = graine(91);
  [FAL.n.value, FAL.c.value] = await Promise.all([couches('img/fal-n.webp', 1024, 2, 5), couches('img/fal-c.webp', 1024, 2, 5)]); MODELES = preparerFalaises(); await souffle();
  let n = 0; const rp = graine(17); for (const p of pics) { dresser(p, rp); if (!(++n % 14)) await souffle(); }
  // îles : une grille chacune
  for (const i of ILES) {
    const m = 170, e = i.r * 1.35, S = { pos: [], ao: [], idx: [] };
    for (let z = 0; z <= m; z++) for (let x = 0; x <= m; x++) {
      const X = i.x + (x / m * 2 - 1) * e, Z = i.z + (z / m * 2 - 1) * e; S.pos.push(X, iles(X, Z), Z); S.ao.push(1);
    }
    S.tuiles = new Map; for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) {
      const a = z * (m + 1) + x, b = a + 1, c = a + m + 1, d = c + 1;
      if (Math.max(S.pos[a * 3 + 1], S.pos[b * 3 + 1], S.pos[c * 3 + 1], S.pos[d * 3 + 1]) < -9) continue;
      S.idx.push(a, c, b, b, c, d); const k = (z / 34 | 0) * 5 + (x / 34 | 0); (S.tuiles.get(k) || S.tuiles.set(k, []).get(k)).push(a, c, b, b, c, d);
    }
    sect.set('ile' + i.s, S); await souffle();
  }
  const ARCHES = [[495, -275, 1.9, 44, 74, 13, 3], [648, -492, 1.65, 46, 92, 15, 8], [845, -690, 1.35, 42, 66, 12, 21], [30, -480, .1, 62, 88, 17, 33]];
  for (const a of ARCHES) mailleArche(...a.slice(0, 7), secteur(a[0], a[1]), capsules);
  for (const [k, S] of sect) if (k.startsWith('ile')) rasteriser(S.pos, S.idx);
  await souffle();
  const mat = matRelief(false), matP = matRelief(true), noms = [];
  for (const [, S] of sect) {
    if (!S.idx.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); g.setIndex(S.idx); g.computeVertexNormals();
    for (const idx of S.tuiles?.values() || [S.idx]) { // les îles vont par dalles : seules celles qu'on voit sont dessinées
      const h = new THREE.BufferGeometry, vu = new Map, ix = [], P = [], N = []; for (const i of idx) { let k = vu.get(i); if (k === undefined) { k = P.length / 3; vu.set(i, k); for (let c = 0; c < 3; c++) { P.push(S.pos[i * 3 + c]); N.push(g.attributes.normal.array[i * 3 + c]); } } ix.push(k); }
      h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); h.setIndex(ix); const m = ombreur(new THREE.Mesh(h, mat)); m.name = 'relief'; m.matrixAutoUpdate = false; scene.add(m); noms.push(m); }
    await souffle();
  }
  for (const p of pics) { // trois maillages par pic, un seul montré à la fois
    p.lod = MODELES[p.q].n.map(({ g }) => { const m = ombreur(new THREE.Mesh(g, matP), 0); m.name = 'pic'; m.matrixAutoUpdate = false; m.matrix.copy(p.m); m.matrixWorld.copy(p.m); scene.add(m); return m; });
    const an = p.an, nr = an.length - 1, seg = an[0].length; if (Math.hypot(p.x, p.z) > 1500) continue;
    for (let k = 0, e = 0, N = p.R * .34 | 0; k < N && e < 160; e++) { const j = 4 + (nr - 6) * Math.sqrt(rnd()) | 0, i = rnd() * seg | 0, a = an[j][i], b = an[j + 2][i], c = an[j][(i + 3) % seg]; // replats où un arbre peut tenir
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], y = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
      if (a[1] < 10 || y < .5) continue; arbres.push([a[0], a[1], a[2], y]); k++; }
  }
  await souffle();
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
  const maj = cam => { for (const p of pics) { const d = Math.hypot(p.x - cam.x, p.z - cam.z) - p.R, k = d < 230 ? 0 : d < 760 ? 1 : 2; if (p.k === k) continue; p.k = k; p.lod.forEach((m, i) => { m.layers.mask = (i === k ? VUE | OMB_A : 0) | (i === (k ? 2 : 1) ? REFL : 0) | (i === 1 ? OMB_B : 0); }); } };
  return { pics, arbres, capsules, chutes, reliefs: noms, maj };
}

function cascade(p, mi, seg, nr) {
  const pts = [], larg = 4.5 + p.R * .07; let rmax = 0;
  for (let j = Math.round(nr * .90); j >= 0; j--) {
    const v = p.an[j][mi]; let dx = v[0] - p.x, dz = v[2] - p.z; const r = Math.hypot(dx, dz); dx /= r; dz /= r;
    rmax = Math.max(rmax, r); const q = Math.max(r, rmax * .985) + 2.2;
    pts.push([p.x + dx * q, v[1], p.z + dz * q, dx, dz]); if (v[1] < -1) break;
  }
  const b = pts[pts.length - 1], X = b[0] + b[3] * 5, Z = b[2] + b[4] * 5; return { pts, larg, pied: [X, Math.max(0, hauteur(X, Z)), Z] };
}
function mailleCascades(L) {
  const fo = [], pos = [], uv = [], idx = [];
  for (const c of L) {
    let s = 0, prev;
    for (const q of c.pts) {
      if (prev) s += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]);
      for (let k = 0; k <= 4; k++) {
        const u = k / 4 * 2 - 1, W = c.larg * (1 + s * .0035), b = (1 - u * u) * 1.6;
        pos.push(q[0] - q[4] * u * W + q[3] * b, q[1], q[2] + q[3] * u * W + q[4] * b); uv.push(u, s); fo.push(c.pied[1]);
      }
      if (prev) { const o = pos.length / 3 - 10; for (let k = 0; k < 4; k++) idx.push(o + k, o + k + 5, o + k + 1, o + k + 1, o + k + 5, o + k + 6); }
      prev = q;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFond', new THREE.Float32BufferAttribute(fo, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, matiere({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vert: `attribute float aFond; varying float vF; varying vec2 vU; varying vec3 vP; void main(){ vF=aFond; vU=uv; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    frag: /* glsl */`varying float vF; varying vec2 vU; varying vec3 vP;
      void main(){
        // filets étirés par la chute : fins et rapides, brisés en paquets d'écume
        float t=uTemps, v=vU.y, x=vU.x; float o=(texture(uBruit,vec2(x*.11,v*.004-t*.10)).r-.5)*.35;
        float a=texture(uBruit,vec2(x*.95+o+.3,v*.0040-t*.17)).r, b=texture(uBruit,vec2(x*2.3+o*2.,v*.0085-t*.33)).r, c=texture(uBruit,vec2(x*.42-o,v*.016-t*.46)).r;
        float bord=1.-smoothstep(.30,1.,abs(x)+(a-.5)*.75), d=smoothstep(.24,.62,a*.42+b*.33+c*.25)*bord, cl=smoothstep(.36,.68,b*.5+a*.25+c*.25), pied=smoothstep(26.,0.,vP.y-vF);
        d=max(d,pied*bord*.8); float so=soleilVu(vP,vec3(0.,.5,.5)); vec3 am=ambiance(vec3(0.,.6,.6));
        vec3 col=mix(vec3(.16,.25,.31),vec3(.92,1.0,1.06),max(cl,pied*.7))*(am*2.0+jourSoleil()*so*(.35+.5*pow(max(dot(normalize(vP-cameraPosition),uSoleil),0.),3.)))+feu(vP,vec3(0.,1.,0.))*.4;
        gl_FragColor=vec4(brume(col,vP),clamp(d*1.15,0.,.93)*smoothstep(0.,14.,v)*smoothstep(-.5,3.5,vP.y-vF+a*3.-1.));
      }` }));
  m.name = 'cascades'; m.renderOrder = 2; return m;
}

// Textures dérivées : relief (pour l'eau), et hauteur d'ombre — l'altitude au-dessus de laquelle on voit le soleil.
let ombreH;
export function finirGrille() {
  const d = new Uint8Array(NG * NG);
  for (let i = 0; i < d.length; i++) d[i] = serre((grille[i] + 14) / 28 * 255, 0, 255);
  const t = new THREE.DataTexture(d, NG, NG, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uRelief.value = t;
  const H = ombreH = new Float32Array(NG * NG).fill(-40), dx = SOLEIL.x / -SOLEIL.z, chute = SOLEIL.y / -SOLEIL.z * TAILLE / NG; // balayage rangée par rangée, dos au soleil
  for (let z = 1; z < NG; z++) for (let x = 0; x < NG; x++) { const X = serre(x + dx, 0, NG - 1.001), i = X | 0, u = X - i, k = (z - 1) * NG + i; H[z * NG + x] = Math.max(mel(H[k], H[k + 1], u), mel(grille[k], grille[k + 1], u)) - chute; }
  const h = new Uint16Array(NG * NG); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(H[i]);
  const o = new THREE.DataTexture(h, NG, NG, THREE.RedFormat, THREE.HalfFloatType); o.minFilter = o.magFilter = THREE.LinearFilter; o.needsUpdate = true; U.uOmbL.value = o;
}
