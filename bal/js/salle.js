// La salle : matières, bougies, fenêtres, horloge, miroirs
import { THREE, U, decor, Reflet, matSol, matMiroir, image, SAIN } from './moteur.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export async function batir(scene, { G, H }, info) {
  const [cC, cF, dam, mar, pla, tap, fau, t1, t2] = await Promise.all([image('img/chaud.jpg', 0, 0), image('img/froid.jpg', 0, 0), image('img/damas.jpg'), image('img/marbre.jpg'), image('img/plafond.jpg', 1), image('img/tapis.jpg', 1), image('img/fauteuil.jpg', 1), image('img/toile1.jpg', 1, 0), image('img/toile2.jpg', 1, 0)]);
  U.carteC.value = cC; U.carteF.value = cF; U.damas.value = dam; U.marbre.value = mar; U.mx.value.set(H.max[0] * 2.1, H.max[1] * 1.15);
  { // position dans la carte de lumière d'un point du sol : transformation affine relevée sur ses quatre coins
    const g = G.sol_c, p = g.attributes.position, l = g.attributes.uv2, P = i => [p.getX(i), p.getZ(i), l.getX(i), l.getY(i)], a = P(0), v = [1, 2, 3].map(P), bx = v.find(q => Math.abs(q[1] - a[1]) < .01), bz = v.find(q => Math.abs(q[0] - a[0]) < .01);
    const X = [(bx[2] - a[2]) / (bx[0] - a[0]), (bx[3] - a[3]) / (bx[0] - a[0])], Z = [(bz[2] - a[2]) / (bz[1] - a[1]), (bz[3] - a[3]) / (bz[1] - a[1])]; U.solA.value.set(X[0], X[1], Z[0], Z[1]); U.sol0.value.set(a[2] - a[0] * X[0] - a[1] * Z[0], a[3] - a[0] * X[1] - a[1] * Z[1]);
  }
  const S = { objets: {} }, W = '#fff';
  const D = {
    damas: [{ c: W, r: .8 }, `{float m=texture2D(uDamas,vU*vec2(.78,.52)).r; float t=texture2D(uDamas,vU*4.).g; c=mix(vec3(.098,.010,.014),vec3(.245,.050,.026),m)*(.78+.3*t); r=mix(.85,.42,m);}`],
    stuc: [{ c: '#cdbfa6', r: .75 }, `{vec3 m=marbre(vPos,vNW,.4); c*=.86+.22*m.g;}`],
    or: [{ c: W, m: 1, r: .32 }, `{float a=vT.a; vec3 m=marbre(vPos,vNW,.9); vec3 g=mix(vec3(.74,.50,.24),vec3(.98,.77,.46),m.g); c=mix(vec3(.78,.68,.5),g,a); me=a; r=mix(.5,.24+.22*m.b,a); em=(1.-a)*vec3(1.,.48,.16)*1.3*uChaud;}`],
    cadre: [{ c: W, m: 1, r: .4 }, `{vec3 m=marbre(vPos,vNW,.9); c=mix(vec3(.46,.29,.12),vec3(.82,.60,.32),m.g); r=.3+.25*m.b;}`],
    bois: [{ c: W, r: .38 }, `{float a=abs(vNW.y)>.5?vPos.x:vPos.y; float g=texture2D(uMarbre,vec2((vPos.x+vPos.z)*.9,vPos.y*.09)).g*.6+texture2D(uMarbre,vec2((vPos.x+vPos.z)*3.,vPos.y*.2)).b*.4; c=mix(vec3(.030,.013,.007),vec3(.115,.050,.022),g); r=.3+.2*g;}`],
    fer: [{ c: '#0b0a0a', r: .5, m: .3 }],
    marbre: [{ c: W, r: .28 }, `{vec3 m=marbre(vPos,vNW,.42); c=mix(vec3(.66,.60,.51)*(.8+.3*m.g),vec3(.33,.24,.16),m.r*.75);}`],
    verde: [{ c: W, r: .16 }, `{vec3 m=marbre(vPos*vec3(1.,.8,1.)+vPos.yxy*.12,vNW,.55); vec3 m2=marbre(vPos,vNW,1.6); c=mix(mix(vec3(.010,.030,.024),vec3(.030,.095,.070),m.g),vec3(.50,.58,.48),clamp(m.r*.85+m2.r*.3,0.,1.)); r=.14+.1*m.b;}`],
    velours: [{ c: W, r: .9 }, `{float t=texture2D(uDamas,vU*vec2(2.,1.)).g; c=vec3(.15,.008,.014)*(.75+.4*t); float ndv=abs(dot(normalize(vNormal),normalize(vViewPosition))); c+=vec3(.22,.025,.035)*pow(max(0.,1.-ndv),2.2);}`],
    tapis: [{ c: W, r: .95, map: tap }], plafond: [{ c: W, r: .8 }, `{c=texture2D(uPlaf,vPos.xz/5.2).rgb; }`], nappe: [{ c: '#d8ccb6', r: .85 }, `{float m=texture2D(uDamas,vU*vec2(1.1,.8)).r; c*=.86+.2*m;}`], fauteuil: [{ c: W, r: .6, map: fau }], fleur: [{ c: '#7a0a14', r: .6 }]
  };
  for (const [k, g] of Object.entries(G)) {
    const [n, f] = k.split('_'); if (n === 'sol') continue; let [o, mo] = D[n]; if (n === 'plafond') { o = { ...o, map: pla }; g.attributes.uv.array.forEach((v, i, a) => { a[i] = v / 5.2; }); mo = ''; }
    const m = new THREE.Mesh(g, decor(o, f === 'c', mo || '')); m.matrixAutoUpdate = false; scene.add(m); S.objets[k] = m;
  }
  // sol poli
  S.refSol = new Reflet(V3(0, 0, 0), V3(0, 1, 0), true); S.sol = new THREE.Mesh(G.sol_c, matSol(S.refSol)); S.sol.material.side = THREE.DoubleSide; scene.add(S.sol);
  // miroirs : tous dans le même plan, un seul reflet suffit
  S.refMir = new Reflet(V3(8.985, 0, 0), V3(-1, 0, 0), false); { const F = info.miroirs.map(([c, l, b, s]) => { const f = new THREE.Shape(); f.moveTo(-l / 2, b); f.lineTo(l / 2, b); f.lineTo(l / 2, s); f.absarc(0, s, l / 2, 0, Math.PI); f.lineTo(-l / 2, b); const g = new THREE.ShapeGeometry(f, 20); g.rotateY(-Math.PI / 2); g.translate(8.985, 0, -c); return g; }); S.miroirs = new THREE.Mesh(fondre(F), matMiroir(S.refMir)); scene.add(S.miroirs); }
  // toiles
  { const P = [[], []]; for (const [x, y, z, k, rz, i] of info.tableaux) { const g = new THREE.PlaneGeometry(.45 * k, .56 * k); g.translate(0, .387 * k, .024 * k); g.rotateY(rz); g.translate(x, z, -y); P[i % 2].push(g); } P.forEach((l, i) => { const m = new THREE.MeshBasicMaterial({ map: [t1, t2][i] }); scene.add(new THREE.Mesh(fondre(l), m)); S['toile' + i] = m; }); }
  ciel(scene, S, info); flammes(scene, S, info.flammes); horloge(scene, S, info.horloge); poussiere(scene, S); return S;
}
export function fondre(L) { const P = [], N = [], T = [], I = []; let b = 0; for (const g of L) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); T.push(...g.attributes.uv.array); I.push(...Array.from(g.index.array, i => i + b)); b += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g; }
const BRUIT = `float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float b(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return b(p)*.5+b(p*2.1+3.)*.27+b(p*4.3+7.)*.15+b(p*8.7)*.08;}`;
function ciel(scene, S, info) {
  const u = { t: U.temps, e: U.eclair, f: U.froid };
  const m = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 12, Math.PI * 1.45, Math.PI * 1.1), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){d=(modelMatrix*vec4(position,1.)).xyz-cameraPosition; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: SAIN + `varying vec3 d; uniform float t,e,f; ${BRUIT} void main(){ vec3 v=normalize(d); vec2 q=vec2(atan(v.z,-v.x),v.y); float n=fb(q*vec2(3.,6.)+vec2(t*.025,0.)), n2=fb(q*vec2(5.,9.)-vec2(t*.04,2.)); vec3 L=normalize(vec3(-1.,.72,.2)); float s=dot(v,L);
 vec3 c=mix(vec3(.018,.035,.075),vec3(.07,.12,.21),n)*(.6+v.y); float lune=smoothstep(.9988,.9991,s)*(.75+.4*b(v.zy*60.)); float vo=smoothstep(.35,.7,n2); c+=vec3(1.5,1.75,2.1)*lune*(1.-.55*vo)+vec3(.20,.32,.52)*pow(max(s,0.),60.)*(.4+vo)+vec3(.06,.10,.17)*pow(max(s,0.),8.); c+=vec3(.5,.65,1.)*e*(.12+n*.4);
 float ar=.02+.10*fb(vec2(q.x*9.,1.))+.12*fb(vec2(q.x*26.,4.))+.05*b(vec2(q.x*90.,2.)); c=mix(vec3(.004,.006,.010),c,smoothstep(-.004,.012,v.y-ar+.03)); gl_FragColor=vec4(sain(c*(.45+f*.55)),1.); }` })); m.renderOrder = -2; scene.add(m); S.ciel = m;
  // vitres : pluie qui ruisselle
  const V = info.fenetres.map(([c, l, b, s]) => { const f = new THREE.Shape(); f.moveTo(-l / 2, b); f.lineTo(l / 2, b); f.lineTo(l / 2, s); f.absarc(0, s, l / 2, 0, Math.PI); f.lineTo(-l / 2, b); const g = new THREE.ShapeGeometry(f, 14); g.rotateY(Math.PI / 2); g.translate(-9.32, 0, -c); return g; });
  const vi = new THREE.Mesh(fondre(V), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p; uniform float t,e,f; ${BRUIT} float go(vec2 q,float s){ q.x*=s; float i=floor(q.x), v=.25+h(vec2(i,3.))*.7; q.x+=.25*sin(q.y*5.+i); float y=q.y*1.3+t*v+h(vec2(i,1.))*9., fy=fract(y); float x=abs(fract(q.x)-.5); return smoothstep(.16,.0,x)*smoothstep(0.,.05,fy)*pow(1.-fy,6.)*step(.45,h(vec2(i,floor(y)))); }
void main(){ float g=go(p.zy,9.)+go(p.zy+3.7,17.)*.7; float bu=pow(b(p.zy*vec2(3.,3.)),2.); gl_FragColor=vec4(vec3(.45,.62,.95)*(f+.15),0.)*1.; float a=clamp(g*.26+bu*.10+e*.06,0.,.5); gl_FragColor=vec4(vec3(.40,.58,.95)*(.25+.5*f+e),a); }` })); scene.add(vi);
  // rais de lune
  const P = [], Q = [], d = V3(1, -.72, -.2), I = []; let n = 0;
  info.fenetres.forEach(([c, l, b, s], w) => { for (let k = 0; k < 3; k++) { const z = -c + (k - 1) * l / 3, tp = s + (k === 1 ? l / 2 : l * .33); for (const [y, t] of [[b, 0], [tp, 0], [tp, 1], [b, 1]]) { const L = t * y / .72; P.push(-9.1 + d.x * L, y + d.y * L, z + d.z * L); Q.push(t, y === b ? 0 : 1, w * 3 + k); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I);
  const ra = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...u, c: U.chaud }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute vec3 q; varying vec3 v,p; void main(){v=q;p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: SAIN + `varying vec3 v,p; uniform float t,f,e,c; ${BRUIT} void main(){ float n=.45+.9*fb(vec2(p.x*.7-t*.05,p.y*.8+v.z*3.+t*.03)); float a=smoothstep(0.,.14,v.y)*smoothstep(1.,.80,v.y)*pow(clamp(1.-v.x,0.,1.),1.3)*n; gl_FragColor=vec4(vec3(.36,.56,1.)*a*(.0065*f+.008*e)*(1.4-.5*c),1.); gl_FragColor.rgb=sain(gl_FragColor.rgb); }` })); ra.frustumCulled = false; ra.renderOrder = 5; scene.add(ra); S.rais = ra;
}
function flammes(scene, S, F) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(F.length * 4); F.forEach(([x, y, z, s], i) => a.set([x, z, -y, s], i * 4)); g.setAttribute('f', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = F.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: U.temps, c: U.chaud }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 f; varying vec2 v; varying float s,k; uniform float t,c; float h(float n){return fract(sin(n*91.7)*4375.5);} void main(){ s=h(f.x*3.1+f.z*7.7+f.y); v=position.xy*2.; k=smoothstep(s*.75,s*.75+.2,c); float w=f.w*5.2; vec4 p=viewMatrix*vec4(f.xyz+vec3(0.,f.w*.42,0.),1.); p.xyz*=1.-.06/length(p.xyz); p.xy+=position.xy*w; gl_Position=projectionMatrix*p; }`,
    fragmentShader: SAIN + `varying vec2 v; varying float s,k; uniform float t; void main(){ float vac=.9+.1*sin(t*9.+s*40.)*sin(t*5.3+s*17.); vec2 p=v; p.x+=.035*sin(t*4.+s*30.+p.y*7.)*max(0.,p.y+.2); float y=(p.y+.2)/.42; float w=.062*sqrt(max(0.,y))*max(0.,1.-y)*2.6+1e-3; float co=smoothstep(w,w*.25,abs(p.x))*step(0.,y)*step(y,1.); float r=length(v); float ha=pow(max(0.,1.-r),3.); vec3 c=mix(vec3(1.,.42,.10),vec3(1.,.80,.45),smoothstep(.9,.1,y))*co*7.*vac+vec3(1.,.42,.13)*ha*.42*vac; gl_FragColor=vec4(sain(c*k),1.); }` })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); S.flammes = m;
}
function horloge(scene, S, [x, y, z, r]) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.translate(512, 512); const f = g.createRadialGradient(0, 0, 40, 0, 0, 512); f.addColorStop(0, '#f4e4bd'); f.addColorStop(.7, '#e2c48c'); f.addColorStop(1, '#a9803f'); g.fillStyle = f; g.fillRect(-512, -512, 1024, 1024);
  g.strokeStyle = g.fillStyle = '#1c0f0a'; for (const [q, l] of [[490, 6], [420, 3], [262, 3]]) { g.lineWidth = l; g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke(); } for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); g.fillRect(i % 5 ? -2 : -7, -486, i % 5 ? 4 : 14, 62); g.restore(); }
  g.font = '600 104px "Bodoni Moda",Didot,Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((t, i) => { g.save(); g.rotate(i * Math.PI / 6); g.translate(0, -344); g.scale(.82, 1.15); g.fillText(t, 0, 0); g.restore(); });
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(0, -240); g.quadraticCurveTo(34, -130, 0, -56); g.quadraticCurveTo(-34, -130, 0, -240); g.globalAlpha = .28; g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const G = new THREE.Group(); G.position.set(x, z, -y + .02); const m = new THREE.MeshBasicMaterial({ map: t }); G.add(new THREE.Mesh(new THREE.CircleGeometry(r, 48), m));
  const ai = (l, w) => { const s = new THREE.Shape(); s.moveTo(-w * .5, -l * .18); s.lineTo(-w, l * .55); s.lineTo(0, l); s.lineTo(w, l * .55); s.lineTo(w * .5, -l * .18); const o = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#120806' })); G.add(o); return o; };
  S.hh = ai(r * .55, .055); S.hm = ai(r * .84, .038); S.hh.position.z = .03; S.hm.position.z = .045; const b = new THREE.Mesh(new THREE.CircleGeometry(.08, 20), new THREE.MeshBasicMaterial({ color: '#120806' })); b.position.z = .055; G.add(b); scene.add(G); S.cadran = m;
}
function poussiere(scene, S) {
  const n = 260, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 17, Math.random() * 7, (Math.random() - .5) * 25], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { t: U.temps, c: U.chaud, f: U.froid, h: { value: 700 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float t,h; varying float k; void main(){ vec3 p=position; float s=p.x*13.; p+=vec3(sin(t*.13+s),sin(t*.09+s*2.)*.8,cos(t*.11+s)); vec4 q=viewMatrix*vec4(p,1.); k=(.5+.5*sin(t*.7+s*5.))*smoothstep(.6,2.,-q.z); gl_PointSize=min(6.,.011*h/-q.z); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float k; uniform float c,f; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((vec3(1.,.62,.30)*c+vec3(.3,.5,1.)*f*.5)*k*.24*max(0.,1.-r),1.); }' })); m.frustumCulled = false; scene.add(m); S.poussiere = m;
}
