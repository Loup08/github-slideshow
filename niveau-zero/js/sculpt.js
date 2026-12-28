// Les figures des sorts, fondues en une seule sculpture (js/sculptures.js, fabriqué par atelier/sculpter.mjs) : plus belles et bien moins lourdes que vingt pièces. Tant que le fichier n'est pas arrivé, monter() garde les pièces.
import { hy2, hy3 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { oct, U } from './commun.js';

// ---------- la matière : une seule pour toutes ----------
const FORME = { opaque: 1, modele: 2, max: 26, attributs: ['aCo', 'aMa', 'aMv'], entV: 'attribute vec4 aCo,aMa,aMv; varying vec4 vCo,vMa;', entF: 'varying vec4 vCo,vMa;',
  // aA.w : 1 + l'allure ; aB.w : où en est le pas
  deform: /* glsl */`vCo=aCo; vMa=aMa; float al=aA.w-1., ph=aB.w; if(aMv.x!=0.){ float w=abs(aMv.x), f=ph+(aMv.x<0.?3.14159:0.), an=sin(f)*.62*al; l.z+=sin(an)*w; l.y+=((1.-cos(an))*.7+max(0.,cos(f))*.30*al)*w; } else l.y+=abs(sin(ph))*.045*al;
    if(aMv.y>0.){ float b=sin(ph-aMv.y*.55); l.y+=b*aMv.y*.72*al; l.x*=1.-abs(b)*.10*al; n=normalize(n+vec3(-sign(l.x)*b*.5*al,0.,0.)); } if(aMv.z>0.) l.x+=sin(ph*.5+uTemps*1.7+aQ.z*9.-aMv.z*2.2)*aMv.z*(.16+.16*al); if(aMv.w>0.){ l.x+=sin(uTemps*.8+aQ.z*9.)*aMv.w*.10; l.y+=sin(ph*2.+.8)*aMv.w*.05*al; }`,
  frag: /* glsl */`float ao=vCo.a, T=vMa.w*4., fr=1.-max(dot(n,V),0.); vec3 b=vCo.rgb*vCo.rgb, q=vL; { vec3 d=vec3(mod(floor(vQ.x/65536.),256.),mod(floor(vQ.x/256.),256.),mod(vQ.x,256.))/255.; b=mix(b,d*d,vMa.y); b=mix(b,min(vA.rgb*.34+.03,vec3(1.)),vMa.z); }
    float po=max(0.,1.-abs(T-1.)), pi=max(0.,1.-abs(T-2.)), bo=max(0.,1.-abs(T-3.)), me=smoothstep(3.,4.,T); vec3 N=n; float g=bru(q*7.+vQ.z);
    if(po>.01){ vec3 k=q*vec3(15.,6.,15.); float t=bru2(k*1.6); N=normalize(mix(N,bosse(n,k,.4,1.1),po)); b*=mix(1.,.62+.72*t+.22*(g-.5),po); }
    if(pi>.01){ N=normalize(mix(N,bosse(n,q*8.,.35,1.0),pi)); b*=mix(1.,.66+.62*g+.16*bru2(q*21.),pi); }
    if(bo>.01){ float t=bru2(vec3(q.x*15.,q.y*1.8,q.z*15.)); N=normalize(mix(N,bosse(n,vec3(q.x*13.,q.y*2.2,q.z*13.),.35,.45),bo)); b*=mix(1.,.60+.75*t,bo); }
    if(me>.01) N=normalize(mix(N,bosse(n,q*19.,.35,.14),me)); b*=mix(1.,.93+.14*g,1.-max(max(po,pi),max(bo,me)));
    vec3 c=eclaire(b,N,ao*(.7+.3*g))*mix(1.,.45,me); c*=mix(.72,1.,smoothstep(.15,.8,ao)); // les creux restent sombres, même au soleil
    vec3 R=reflect(-V,N); { vec3 k=ciel(R); k=mix(vec3(dot(k,vec3(.3,.5,.2))),k,.45); c+=k*b*me*(.55+.9*fr)*(.35+.65*ao); } float s=max(dot(N,normalize(V+uSoleil)),0.); c+=jourSoleil()*soleilVu(vP,N)*(pow(s,70.)*mix(.10,1.6,me)*(1.-po)+pow(s,14.)*.05*bo)*(vec3(.25)+b);
    c+=b*(ambiance(n)*pow(fr,2.6)*(.55+po*.9)); // le contour prend la lumière, surtout les poils
    if(vMa.x>.01){ float e=bru(q*5.+vec3(0.,-uTemps*1.1,vQ.z*7.)), v=smoothstep(.10,.0,abs(e-.5)); c=mix(c,vA.rgb*(.34+.55*pow(fr,1.5)+.30*e)*(.55+.45*ao)+vB.rgb*(v*.45+pow(fr,4.)*.5),vMa.x); }
    if(vQ.x>16777215.){ float e1=bru(q*2.1+vec3(uTemps*.13,-uTemps*.5,vQ.z*7.)), e2=bru2(q*3.4+vec3(-uTemps*.4,uTemps*.6,vQ.z*3.)), ve=smoothstep(.040,.0,abs(e1-.5))+smoothstep(.026,.0,abs(e2-.5))*.6; c=c*.10*(1.-vMa.x)+c*vMa.x*.8+vA.rgb*(ve*1.0+pow(fr,3.)*.7); } // un corps d'orage : sombre, parcouru de veines vives
    o=vec4(c,1.);` };
const PAL = 'nbgGrvmoBjRpPze', TEINTE = { n: [.026, .026, .034], b: [.86, .83, .76], g: [.26, .15, .07], G: [.15, .08, .038], r: [.46, .035, .035], v: [.07, .22, .08], m: [.42, .43, .47], o: [.95, .62, .17], B: [.10, .23, .46], j: [.75, .55, .12], R: [.32, .14, .065] }; // comme dans tombes.js
// de quoi c'est fait : 0 lisse, 1 poil, 2 pierre, 3 bois, 4 métal ; f : 0 boule rugueuse, 1 boîte, 2 cylindre, 3 cône, 4 boule lisse
const genre = (m, f) => m === 'm' || m === 'o' ? 4 : m === 'p' || m === 'P' ? 2 : f === 0 ? 1 : (m === 'G' || m === 'g') && f < 4 ? 3 : m === 'R' && f < 4 ? 3 : 0;
const table = new Uint8Array(256 * 8); for (let c = 0; c < 80; c++) { const m = PAL[c & 15] || 'n', f = c >> 4, t = TEINTE[m] || [.3, .3, .3]; table.set([...t.map(v => Math.round(Math.sqrt(v) * 255)), 0, m === 'e' ? 255 : 0, m === 'p' || m === 'P' ? 255 : 0, m === 'z' ? 255 : 0, Math.round(genre(m, f) / 4 * 255)], c * 8); }

// ---------- lecture ----------
let D = null, lieu = null, lots = null; const faites = new Map; let numero = 0;
const cle = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h; };
function forme(o) { const B = D, V = new DataView(B.buffer, B.byteOffset + o), nv = V.getUint16(0, true), nt = V.getUint16(2, true), lo = [4, 8, 12].map(q => V.getFloat32(q, true)), k = V.getFloat32(16, true) / 4095; let r = o + 20; const col = m => { const a = r; r += m * nv; return a; }, bas = col(3), haut = col(3), no = col(2), co = col(1), ao = col(1), mo = col(1), pd = col(1);
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), M = new Uint8Array(nv * 4), W = new Float32Array(nv * 4), I = new Uint16Array(nt * 3), dd = k * 4095 / 255; let bouge = 0, vole = 0; for (let q = 0; q < 3; q++) for (let i = 0, a = 0; i < nv; i++) { const z = B[bas + q * nv + i] | B[haut + q * nv + i] << 8; a += z >> 1 ^ -(z & 1); P[i * 3 + q] = lo[q] + a * k; }
  for (let i = 0; i < nv; i++) { let a = (B[no + i] - 128) / 127, b = (B[no + nv + i] - 128) / 127, c = 1 - Math.abs(a) - Math.abs(b); if (c < 0) { const t = (1 - Math.abs(b)) * (a < 0 ? -1 : 1); b = (1 - Math.abs(a)) * (b < 0 ? -1 : 1); a = t; } const l = 127 / hy3(a, b, c); N[i * 4] = a * l; N[i * 4 + 1] = b * l; N[i * 4 + 2] = c * l; const t = B[co + i] * 8; for (let q = 0; q < 3; q++) C[i * 4 + q] = table[t + q]; C[i * 4 + 3] = B[ao + i]; for (let q = 0; q < 4; q++) M[i * 4 + q] = table[t + 4 + q]; const g = B[mo + i], w = B[pd + i] * dd; if (g) { bouge = 1; if (g === 3) vole = 1; W[i * 4 + (g < 3 ? 0 : g - 2)] = g === 2 ? -w : w; } }
  for (let i = 0, h = 0; i < nt * 3; i++) { let d = 0, s = 0, b; do { b = B[r++]; d |= (b & 127) << s; s += 7; } while (b & 128); I[i] = h - d; if (!d) h++; }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint8Array(nv * 4), 4, true)); g.setAttribute('aCo', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aMa', new THREE.BufferAttribute(M, 4, true)); g.setAttribute('aMv', new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); return { g, bouge, vole }; }
export function preparerSculptures(lot) { lots = lot; const g = new THREE.TetrahedronGeometry(1), n = g.attributes.position.count, q = v => new THREE.BufferAttribute(new Float32Array(n * 4).fill(v), 4); g.setAttribute('aCo', q(.5)); g.setAttribute('aMa', q(0)); g.setAttribute('aMv', q(0)); lot('sc', g, FORME, 2); } // un premier lot, pour que la matière soit compilée pendant le chargement
export async function chargerSculptures() { try { const m = (await import('./sculptures.js')).default, z = new Uint8Array(oct(m.z)); m.z = ''; const b = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); lieu = new Map(m.c.map((c, i) => [c, m.o[i]])); D = b; } catch (e) { console.warn('sculptures', e); } } // sinon les pièces restent
export function sculpture(txt) { let s = faites.get(txt); if (s !== undefined || !D) return s || null; const o = lieu.get(cle(txt)); s = null; if (o !== undefined) { const { g, bouge, vole } = forme(o); s = { nom: 'sc' + numero++, bouge, vole }; lots(s.nom, g, FORME); } faites.set(txt, s); return s; }
export const fondues = 'bcsSp';
export const emballer = d => { const [r, g, b] = (d || [.30, .25, .20]).map(v => Math.round(Math.sqrt(Math.min(1, v)) * 255)); return r * 65536 + g * 256 + b; };
// une créature marche avec ses pattes : le pas suit le chemin parcouru
export function marcher(o, p, k) { const t = U.uTemps.value, dt = t - o.t; if (!(dt > 0)) { o.t = Math.min(o.t, t); return; } const d = hy2(p.x - o.x, p.z - o.z), v = dt > .3 || d > 4 * k + 2 ? 0 : d / dt / k; o.t = t; o.x = p.x; o.z = p.z; o.al += ((o.vole ? 1 : Math.min(1, v / 1.6)) - o.al) * (1 - Math.exp(-dt * 9)); o.ph += dt * (o.vole ? 9 : Math.min(v, 8) * 2.6 + .001); o.g.phase = o.ph % 628.3185; o.g.ech = 1 + o.al; }
