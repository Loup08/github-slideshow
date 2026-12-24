// Ciel, mer, arbres, pluie, pétales, oiseaux.
import * as THREE from '../lib/three.module.min.js';
import { TAILLE, SOLEIL, graine, matiere, U, bruit, lisse } from './commun.js';
import { hauteur, ombre } from './relief.js';

// ---------- ciel ----------
export function faireCiel(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(6000, 40, 24), matiere({
    side: THREE.BackSide, depthWrite: false,
    vert: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    frag: /* glsl */`varying vec3 vD;
      float hs(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float nuage(vec2 p){ vec2 w=vec2(uTemps*.0011,uTemps*.0004); return texture(uBruit,p*.055+w).r*.62+texture(uBruit,p*.16-w*1.6).r*.27+texture(uBruit,p*.47+w*3.).r*.11; }
      void main(){
        vec3 d=normalize(vD); float s=max(dot(d,uSoleil),0.);
        vec3 c=ciel(d);
        float ho=smoothstep(.0,.05,d.y);
        // étoiles, seulement où le ciel est ouvert
        vec3 q=d*170.; vec3 iq=floor(q); float st=step(.9925,hs(iq))*smoothstep(.42,.0,length(fract(q)-.5));
        c+=vec3(.9,.95,1.1)*st*smoothstep(.12,.5,d.y)*(.6+.4*sin(uTemps*2.+hs(iq+3.)*60.))*mix(.8,.35,uAube);
        vec3 disque=mix(vec3(9.,3.1,1.0),vec3(16.,9.6,5.),uAube);
        c+=disque*smoothstep(.99955,.99975,s)+disque*.05*pow(s,420.);
        // deux nappes de nuages éclairées par la tranche
        vec2 p=d.xz/(d.y+.10); vec2 so=normalize(uSoleil.xz);
        float cou=mix(.55,.40,uOrage);
        float n=nuage(p), n2=nuage(p+so*.55);
        float a=smoothstep(cou,cou+.20,n)*ho;
        float ep=clamp((n2-n)*5.+.5,0.,1.);
        vec3 sombre=mix(mix(vec3(.030,.050,.080),vec3(.36,.33,.47),uAube),ciel(vec3(d.x,.03,d.z)),.28);
        vec3 clair=mix(vec3(.34,.19,.20),vec3(1.75,1.02,.74),uAube);
        vec3 cn=mix(clair*(.42+1.5*pow(s,3.)),sombre,ep*.75+.18*smoothstep(cou,cou+.4,n));
        cn+=mix(vec3(1.9,.62,.22),vec3(2.4,1.4,.8),uAube)*pow(s,9.)*(1.-ep)*.8;
        cn+=vec3(1.1,1.3,2.)*uEclair*smoothstep(.5,.75,texture(uBruit,p*.09+uEclair*.01).r)*1.6;
        c=mix(c,cn,a*mix(.72,.95,uOrage));
        c=mix(c,ciel(vec3(d.x,.03,d.z)),1.-smoothstep(-.01,.085,d.y));
        gl_FragColor=vec4(c,1.);
      }` }));
  m.name = 'ciel'; m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return m;
}

// ---------- mer ----------
export const REFLET = { uReflet: { value: null }, uMatR: { value: new THREE.Matrix4() }, uSillage: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
export function faireMer(scene) {
  const g = new THREE.PlaneGeometry(14000, 14000, 24, 24); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, matiere({
    uniforms: REFLET,
    vert: `varying vec3 vP; varying vec4 vR; uniform mat4 uMatR; void main(){ vP=position; vR=uMatR*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    frag: /* glsl */`
      varying vec3 vP; varying vec4 vR; uniform sampler2D uReflet; uniform vec4 uSillage[12];
      void main(){
        vec3 V=cameraPosition-vP; float d=length(V); V/=d; float t=uTemps;
        vec2 p=vP.xz;
        vec2 n1=texture(uBruit,p*.0052+vec2(t*.0040,t*.0025)).ba-.5, n2=texture(uBruit,p*.019-vec2(t*.011,-t*.006)).ba-.5, n3=texture(uBruit,p*.071+vec2(-t*.021,t*.033)).ba-.5;
        float pr=exp(-d*.0035), pp=exp(-d*.012);
        vec2 on=n1*.55+n2*.62*(.35+.65*pr)+n3*.75*pp; on*=mix(.55,.95,uOrage);
        // sillage du dragon qui rase l'eau
        float sil=0.; vec2 sg=vec2(0.);
        if(d<420.) for(int i=0;i<12;i++){ vec4 w=uSillage[i]; if(w.w<=0.) continue; vec2 e=p-w.xy; float r=length(e), R=w.z; float k=exp(-pow((r-R)/(1.6+R*.10),2.))*w.w; sil+=k; sg+=e/(r+.1)*k*sin((r-R)*1.4); }
        on+=sg*.8;
        vec3 n=normalize(vec3(-on.x*.42,1.,-on.y*.42));
        float nv=max(dot(n,V),.02), fr=.025+.975*pow(1.-nv,5.);
        vec2 uv=vR.xy/vR.w+n.xz*vec2(.55,.95)*(.12+.88*min(1.,18./d+.10))*.34;
        vec3 ref=texture(uReflet,clamp(uv,.002,.998)).rgb;
        float h=texture(uRelief,p/MONDE+.5).r*28.-14.; if(abs(p.x)>MONDE*.49||abs(p.y)>MONDE*.49) h=-14.;
        float haut=smoothstep(-9.,-.5,h);
        vec3 fond=mix(mix(vec3(.008,.030,.045),vec3(.030,.130,.155),haut),mix(vec3(.025,.110,.170),vec3(.120,.330,.330),haut),uAube);
        float ev=eveil(p);
        vec3 la=lampes(vec3(vP.x,2.,vP.z),ev);
        vec3 col=mix(fond*(ambiance(vec3(0.,1.,0.))*3.)+la*.10,ref,clamp(fr*1.15+.10,0.,1.));
        vec3 H=normalize(V+uSoleil); float sp=pow(max(dot(n,H),0.),260.)*3.+pow(max(dot(n,H),0.),40.)*.10;
        col+=jourSoleil()*sp*2.4;
        col+=vec3(1.,.42,.12)*uFeu.w*pow(max(dot(n,normalize(V+normalize(uFeu.xyz-vP))),0.),60.)*.9;
        // écume : rivages, crêtes, sillage
        float ec=texture(uBruit,p*.045+on*.02+t*.004).g, e2=texture(uBruit,p*.13-t*.01).r;
        float riv=smoothstep(-2.6,-.4,h+sin(t*.8+p.x*.05+e2*7.)*.8);
        float mou=riv*smoothstep(.40,.74,e2*.95+ec*.08)*.55*mix(.4,1.,pr)+smoothstep(.74,.92,e2+n1.x*.9)*.10*uOrage*pr+sil*smoothstep(.25,.7,e2+ec*.3)*.75;
        col+=mou*(ambiance(vec3(0.,1.,0.))*1.5+jourSoleil()*.10+la*.35);
        // pluie : petites piqûres claires près de la caméra
        if(uOrage>.05&&d<170.){ vec2 c=p*.55; vec2 ic=floor(c); vec2 fc=fract(c)-.5; float r=fract(sin(dot(ic,vec2(12.98,78.23)))*43758.5); float k=fract(t*1.4+r*7.); float a=abs(length(fc-(r-.5)*.4)-k*.34); col+=smoothstep(.05,.0,a)*(1.-k)*uOrage*(1.-d/170.)*(ambiance(vec3(0.,1.,0.))*.9)*step(.45,r); }
        col+=vec3(1.4,.55,.16)*onde(p)*.35;
        gl_FragColor=vec4(brume(col,vP),1.);
      }` }));
  m.name = 'mer'; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m;
}

// ---------- arbres ----------
function feuillage() {
  const N = 256, c = document.createElement('canvas'); c.width = N * 2; c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), r = graine(8);
  // gauche : bouquets de cerisier — droite : touffes de pin. R = clarté, le reste vient de la teinte.
  for (let i = 0; i < 250; i++) {
    const a = r() * 6.28, q = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q, s = 6 + r() * 8, v = 110 + i / 250 * 145 | 0; g.save(); g.translate(x, y); g.rotate(r() * 6); g.fillStyle = `rgb(${v},${v},${v})`;
    for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.beginPath(); g.ellipse(s * .55, 0, s * .62, s * .40, 0, 0, 7); g.fill(); } g.fillStyle = `rgb(${v * .55 | 0},${v * .4 | 0},${v * .4 | 0})`; g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill(); g.restore();
  }
  for (let i = 0; i < 130; i++) {
    const a = r() * 6.28, q = Math.sqrt(r()), x = N + 128 + Math.cos(a) * q * 92, y = 128 + Math.sin(a) * q * 80, v = 70 + i / 130 * 185 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 4.6;
    for (let k = 0; k < 15; k++) { const b = -Math.PI / 2 + (r() - .5) * 2.9, l = 14 + r() * 17; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; return t;
}
function arbre(type, detail, s) {
  const r = graine(s), p = [], n = [], u = [], c = [], ix = [];
  const S = (P, N, U, C) => { p.push(...P); n.push(...N); u.push(...U); c.push(...C); return p.length / 3 - 1; };
  const branche = (a, b, r1, r2, seg = detail ? 5 : 3) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map(v => v / l), q = Math.abs(t[1]) > .95 ? [1, 0, 0] : [0, 1, 0]; let e = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]]; const m = Math.hypot(...e); e = e.map(v => v / m); const f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]]; const o = p.length / 3;
    for (const [P, R] of [[a, r1], [b, r2]]) for (let i = 0; i <= seg; i++) { const w = i / seg * 6.283, N = e.map((v, k) => v * Math.cos(w) + f[k] * Math.sin(w)); S(P.map((v, k) => v + N[k] * R), N, [-1, 0], [0, .7, 0]); }
    for (let i = 0; i < seg; i++) ix.push(o + i, o + i + 1, o + i + seg + 1, o + i + 1, o + i + seg + 2, o + i + seg + 1); };
  const touffe = (x, y, z, R, ap, nb, cx, cy, cz) => { for (let i = 0; i < nb; i++) { const a = r() * 6.283, h = Math.acos(1 - 1.75 * r()), q = R * Math.pow(r(), .35), P = [x + Math.sin(h) * Math.cos(a) * q, y + Math.cos(h) * q * ap, z + Math.sin(h) * Math.sin(a) * q]; let N = [P[0] - cx, (P[1] - cy) * 1.3, P[2] - cz]; const m = Math.hypot(...N) || 1; N = N.map(v => v / m);
      const T = R * (detail ? .62 : 1) * (.8 + r() * .5), ax = r() * 6.283, el = (type ? .25 : (r() - .3) * 1.3), e = [Math.cos(ax), 0, Math.sin(ax)], f = [-Math.sin(ax) * Math.sin(el), Math.cos(el), Math.cos(ax) * Math.sin(el)], ao = .42 + .58 * Math.min(1, q / R) * (.55 + .45 * N[1]), o = p.length / 3, ry = type ? .62 : 1, q0 = r() < .5 ? 0 : 1;
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S(P.map((v, k) => v + e[k] * i * T + f[k] * j * T * ry), N, [((i * (q0 ? -1 : 1) + 1) / 2 * .98 + .01 + type) / 2, (j + 1) / 2 * .98 + .01], [1, ao, .3 + r() * .7]);
      ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  if (type === 0) { // cerisier : tronc tordu, canopée en nuages
    let a = [0, -1, 0]; const pts = [[.5, 1.8, .2], [.1, 3.6, -.3]]; pts.forEach((b, i) => { branche(a, b, .55 - i * .1, .45 - i * .1); a = b; });
    const nb = 5; for (let i = 0; i < nb; i++) { const w = i / nb * 6.283 + r(), q = 2.6 + r() * 1.6, b = [Math.cos(w) * q, 5.4 + r() * 1.8, Math.sin(w) * q]; branche(a, b, .3, .1); touffe(b[0], b[1] + .5, b[2], 2.5, .72, detail ? 15 : 4, 0, 4.4, 0); } touffe(0, 7.6, 0, 2.7, .7, detail ? 16 : 5, 0, 4.4, 0);
  } else { // pin des falaises : plateaux de verdure
    let a = [0, -1.5, 0]; const L = [[.7, 2.2, .3], [.2, 4.8, .9], [1.3, 7, .5]]; L.forEach((b, i) => { branche(a, b, .5 - i * .12, .38 - i * .12); const w = i * 2.3 + r(), q = 2.7 - i * .5, e = [b[0] + Math.cos(w) * q, b[1] + .5, b[2] + Math.sin(w) * q]; if (i < 2) { branche(b, e, .2, .08); touffe(...e, 2.1 - i * .2, .34, detail ? 10 : 2, e[0], e[1] - 2, e[2]); } a = b; }); touffe(1.3, 7.3, .5, 2.4, .42, detail ? 12 : 3, 1.3, 5.2, .5);
  }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
export async function planter(scene, monde, ville, souffle) {
  const r = graine(31), tex = feuillage(), cer = [], pin = [];
  for (const [x, y, z, ny] of monde.arbres) if (!ville.obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] * .8)) pin.push([x, y - .6, z, .75 + r() * .8]);
  const semer = (n, cx, cz, R, hmin, hmax, L, ec, s0, s1) => { for (let i = 0, e = 0; i < n && e < n * 12; e++) { const a = r() * 6.283, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, h = hauteur(x, z); if (h < hmin || h > hmax || bruit(x * .012, z * .012, 4) < -.12 || Math.abs(hauteur(x + 3, z) - h) > 3.4 || Math.abs(hauteur(x, z + 3) - h) > 3.4 || ville.obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + ec)) continue; L.push([x, h - .4, z, s0 + r() * s1]); i++; } };
  semer(520, -800, -130, 430, 2.2, 140, cer, 3, 1.0, .9); semer(70, 0, 300, 175, 3, 40, cer, 2, .7, .5); semer(60, 0, 300, 175, 3, 40, pin, 2, .8, .5); semer(90, 660, -430, 230, 2, 30, pin, 3, .9, .6);
  await souffle();
  const mat = matiere({
    uniforms: { uFeuille: { value: tex } }, side: THREE.DoubleSide, alphaToCoverage: true,
    vert: /* glsl */`
      attribute vec3 aF; attribute vec2 aVar; varying vec3 vP,vN,vF; varying vec2 vU,vV; varying float vE,vO;
      void main(){ vec4 p=instanceMatrix*vec4(position,1.); float k=aF.x; float v=uTemps*(1.1+uOrage*.9);
        p.xyz+=k*vec3(sin(v+p.x*.09+p.y*.2),sin(v*1.7+p.z*.3)*.35,cos(v*.8+p.z*.1))*(.10+.16*uOrage)*(1.+aF.z);
        vP=p.xyz; vN=mat3(instanceMatrix)*normal; vU=uv; vF=aF; vV=aVar; vE=eveil(p.xz); vO=onde(p.xz); gl_Position=projectionMatrix*viewMatrix*p; }`,
    frag: /* glsl */`
      uniform sampler2D uFeuille; varying vec3 vP,vN,vF; varying vec2 vU,vV; varying float vE,vO;
      void main(){ float a=1.; vec3 t; float l=.6; vec3 n=normalize(vN); float d=distance(vP,cameraPosition);
        if(vU.x<0.) t=vec3(.075,.050,.042);
        else { vec4 q=texture(uFeuille,vU); a=clamp((q.a-.45)*3.2+.5+min(d*.0006,.25),0.,1.); if(a<.3) discard; l=q.r/max(q.a,.3);
          vec3 ce=mix(vec3(.52,.14,.24),vec3(1.05,.56,.66),l*vF.z*.6+l*.4+vV.y*.12-.08), pi=mix(vec3(.022,.060,.050),vec3(.10,.19,.10),l*vF.z+vV.y*.15); t=vU.x<.5?ce:pi; }
        vec3 V=normalize(cameraPosition-vP); float nl=max(dot(n,uSoleil)*.6+.4,0.); float tr=pow(max(dot(-V,uSoleil),0.),4.)*.9;
        vec3 c=t*((jourSoleil()*(nl*.85+tr)*vV.x*1.2+ambiance(n)*1.75)*vF.y+lampes(vP,vE)*(.75+.5*max(-n.y,0.))*(.4+l*.7)+feu(vP,n));
        c+=vec3(1.5,.55,.2)*vO*t*2.5;
        gl_FragColor=vec4(brume(c,vP),a); }` });
  const o = new THREE.Object3D, lots = [];
  const poser = (L, type, nv) => { // lots carrés : près = détaillé, loin = simple
    const cases = new Map; L.forEach((q, i) => { const k = (Math.floor(q[0] / 330)) + ',' + (Math.floor(q[2] / 330)) + ',' + i % nv; (cases.get(k) || cases.set(k, []).get(k)).push(q); });
    const G = [...Array(nv).keys()].map(i => [arbre(type, 1, 50 + i + type * 9), arbre(type, 0, 50 + i + type * 9)]);
    for (const [k, l] of cases) { const v = +k.split(',')[2], paire = [0, 1].map(d => { const g = new THREE.BufferGeometry; g.index = G[v][d].index; for (const a in G[v][d].attributes) g.setAttribute(a, G[v][d].attributes[a]); const m = new THREE.InstancedMesh(g, mat, l.length), va = new Float32Array(l.length * 2), h = graine(l.length * 7 + v);
        l.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set((h() - .5) * .15, h() * 6.28, (h() - .5) * .15); o.scale.setScalar(q[3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); va[i * 2] = ombre(q[0], q[1] + 7, q[2]); va[i * 2 + 1] = h(); });
        g.setAttribute('aVar', new THREE.InstancedBufferAttribute(va, 2)); m.computeBoundingSphere(); m.name = type ? 'pins' : 'cerisiers'; scene.add(m); return m; }); lots.push({ c: paire[0].boundingSphere, pres: paire[0], loin: paire[1] }); } };
  poser(cer, 0, 2); await souffle(); poser(pin, 1, 1); await souffle();
  return { lots, maj(cam, portee) { for (const l of lots) { const d = l.c.center.distanceTo(cam) - l.c.radius, p = d < portee; l.pres.layers.mask = p ? 2 : 0; l.loin.layers.mask = p ? 1 << 2 : 1; } for (const q of ville.inst.petits) q.m.layers.mask = q.c.center.distanceTo(cam) - q.c.radius < q.d ? q.k : 0; }, nb: cer.length + pin.length };
}

// ---------- pluie, pétales, lucioles : un nuage de points qui suit la caméra ----------
export function faireAir(scene) {
  const quad = (n, frag, vert, extra = {}) => { const g = new THREE.InstancedBufferGeometry, r = graine(n), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, matiere({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uVent: AIR.uVent }, vert, frag, ...extra })); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 6; scene.add(m); return m; };
  const pluie = quad(2600, `varying vec2 vU; varying float vA; void main(){ gl_FragColor=vec4((ambiance(vec3(0.,1.,0.))*2.4+jourSoleil()*.12)*1.,vA*(1.-abs(vU.x))*(1.-vU.y*vU.y)); }`,
    `attribute vec4 aR; varying vec2 vU; varying float vA; uniform vec3 uVent; void main(){ vec3 B=vec3(70.,46.,70.); vec3 v=vec3(6.,-46.,3.); vec3 p=aR.xyz*B+v*uTemps*(.85+.3*aR.w); p=mod(p-cameraPosition,B)-B*.5; float d=length(p); vec3 dir=normalize(v-uVent*.55); vec3 s=normalize(cross(dir,p)); vec3 w=p+cameraPosition+s*position.x*(.010+.0009*d)+dir*position.y*(.7+length(uVent)*.007); vU=position.xy; vA=.30*uOrage*step(aR.w,uOrage)*smoothstep(1.5,7.,d)*(1.-smoothstep(24.,35.,d))*step(0.,w.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`);
  const petales = quad(900, `varying vec2 vU; varying float vA; varying vec3 vC; void main(){ float r=length(vU*vec2(1.,1.5)); if(r>1.) discard; gl_FragColor=vec4(vC*(.75+.35*vU.x),vA*smoothstep(1.,.8,r)); }`,
    `attribute vec4 aR; varying vec2 vU; varying float vA; varying vec3 vC; void main(){ vec3 B=vec3(90.,50.,90.); vec3 p=aR.xyz*B+vec3(5.,-2.6,3.)*uTemps*(.6+.8*aR.w)+vec3(sin(uTemps*1.3+aR.w*40.),cos(uTemps+aR.x*30.)*.6,cos(uTemps*1.1+aR.y*40.))*1.6; p=mod(p-cameraPosition,B)-B*.5; float d=length(p); vec3 w=p+cameraPosition; float t=uTemps*(2.+aR.w*3.)+aR.x*20.; vec3 e=vec3(cos(t),sin(t*.7)*.6,sin(t)), f=normalize(cross(e,vec3(sin(t*.5),1.,.3))); float s=.13+.10*aR.w; w+=e*position.x*s+f*position.y*s; float z=smoothstep(560.,330.,distance(w.xz,vec2(-800.,-130.))); vU=position.xy; vA=z*smoothstep(1.,5.,d)*(1.-smoothstep(34.,45.,d))*step(0.,w.y); vC=mix(vec3(.8,.32,.42),vec3(1.2,.7,.78),aR.y)*(ambiance(vec3(0.,1.,0.))*2.2+jourSoleil()*.25+lampes(w,eveil(w.xz))*.7); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`);
  const braises = quad(420, `varying vec2 vU; varying float vA; void main(){ float r=dot(vU,vU); gl_FragColor=vec4(vec3(5.,1.9,.5)*exp(-r*4.)*vA,0.); }`,
    `attribute vec4 aR; varying vec2 vU; varying float vA; void main(){ vec3 B=vec3(120.,60.,120.); vec3 p=aR.xyz*B+vec3(1.4,1.7,.8)*uTemps*(.4+aR.w)+vec3(sin(uTemps*.7+aR.w*40.),0.,cos(uTemps*.6+aR.y*40.))*3.; p=mod(p-cameraPosition,B)-B*.5; float d=length(p); vec3 w=p+cameraPosition; vA=eveil(w.xz)*smoothstep(3.,12.,d)*(1.-smoothstep(44.,60.,d))*(.5+.5*sin(uTemps*3.+aR.x*50.))*step(0.,w.y)*smoothstep(70.,20.,w.y); vec4 q=viewMatrix*vec4(w,1.); q.xy+=position.xy*(.10+.10*aR.z); vU=position.xy; gl_Position=projectionMatrix*q; }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // grues : deux ailes qui battent, en formation
  { const n = 54, g = new THREE.InstancedBufferGeometry, a = new Float32Array(n * 4), r = graine(3); for (let i = 0; i < n; i++) { const k = i % 9, v = i / 9 | 0; a.set([v, k, r(), r()], i * 4); }
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1.5, 0, 0, -1.1, 1.5, 0, .1, 3.3, 0, -.6, 0, 0, 1.5, 0, 0, -1.1, -1.5, 0, .1, -3.3, 0, -.6], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 4, 6, 5, 6, 7, 5]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, matiere({ side: THREE.DoubleSide, vert: `attribute vec4 aR; varying vec3 vP; varying float vS; void main(){ float v=aR.x; vec2 C=v<1.?vec2(0.,300.):v<2.?vec2(-800.,-130.):v<3.?vec2(640.,-430.):v<4.?vec2(-300.,700.):v<5.?vec2(300.,100.):vec2(-300.,-700.); float R=190.+v*34.; float a=uTemps*(9./R)*(mod(v,2.)<1.?1.:-1.)+v*1.7; float sg=mod(v,2.)<1.?1.:-1.; float k=aR.y; float rang=ceil(k*.5), cote=mod(k,2.)<1.?1.:-1.; vec3 o=vec3(C.x+cos(a)*R,72.+v*17.+sin(a*2.)*12.,C.y+sin(a)*R); vec3 f=vec3(-sin(a),0.,cos(a))*sg, l=vec3(f.z,0.,-f.x); o+=-f*rang*5.5+l*cote*rang*5.+vec3(0.,aR.z*2.,0.); float b=sin(uTemps*5.5+aR.w*6.+k*.5); vec3 q=position; q.y+=b*pow(abs(q.x),1.3)*.42; vec3 w=o+l*q.x+vec3(0.,q.y,0.)+f*q.z; vP=w; vS=abs(position.x); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, frag: `varying vec3 vP; varying float vS; void main(){ vec3 c=mix(vec3(.85,.87,.92),vec3(.05,.05,.07),smoothstep(2.,2.6,vS)); gl_FragColor=vec4(brume(c*(ambiance(vec3(0.,1.,0.))*1.9+jourSoleil()*.3),vP),1.); }` })); m.frustumCulled = false; m.layers.set(1); scene.add(m); }
  return { pluie, petales, braises };
}
export const AIR = { uVent: { value: new THREE.Vector3() } };
