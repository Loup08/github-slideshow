// Le monde sous la mer. Rien n'est dessiné tant que la caméra est à l'air libre.
import { hy2 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { U, matiere, serre, graine, Carreaux } from './commun.js';
import { chargerOcean, majOcean, quitterOcean } from './ocean.js';
import { NF, VF, XF, FO, RIVE, change, fondEn, rive } from './fond.js';

const V3 = THREE.Vector3, FD = { uFond: { value: null } }, HF = new Uint16Array(NF * NF * 2), demi = THREE.DataUtils.toHalfFloat; let carreaux, groupe;
export const GF = /* glsl */`uniform highp sampler2D uFond; const float LF=${(NF * VF).toFixed(1)};
  vec2 uvF(vec2 p){ return (p-(${XF.toFixed(1)}))/LF+.5/${NF.toFixed(1)}; } float fondH(vec2 p){ vec2 h=textureLod(uFond,uvF(p),0.).rg; return h.r+h.g; }`;
const coder = (i0, k0, i1, k1) => { for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const q = k * NF + i, h = FO[q], a = Math.round(h / 2) * 2; HF[q * 2] = demi(a); HF[q * 2 + 1] = demi(h - a); } }; // en deux morceaux : un demi-flottant seul ferait des marches
export function envoyerFond(r) { if (change.x1 >= 0) { coder(change.x0, change.z0, change.x1, change.z1); carreaux.marquer(change.x0, change.z0, change.x1, change.z1); change.x0 = change.z0 = 1e9; change.x1 = change.z1 = -1; } carreaux.envoyer(r, 24, 0, 0); }

// ---------- le sol ----------
const PF = 24, tuiles = []; let sols = [];
function dalle(n) { const p = [], ix = [], N = n + 2; for (let k = 0; k <= N; k++) for (let i = 0; i <= N; i++) { const b = i === 0 || k === 0 || i === N || k === N ? 1 : 0; p.push(serre(i - 1, 0, n) / n * PF, b, serre(k - 1, 0, n) / n * PF); if (i < N && k < N) { const q = k * (N + 1) + i; ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } } const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; } // bord rabattu : pas de fente entre deux finesses
function faireSol() {
  const m = matiere({ uniforms: FD, side: THREE.DoubleSide, vert: GF + `varying vec3 vP; varying float vR; void main(){ vec2 q=instanceMatrix[3].xz+position.xz; vec4 b=textureLod(uBruit,q*.031,0.); float h=fondH(q); vR=h; h+=(b.r-.5)*1.5+(textureLod(uBruit,q*.11,0.).g-.5)*.5; vP=vec3(q.x,h-position.y*2.,q.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    frag: GF + /* glsl */`varying vec3 vP; varying float vR;
    void main(){ vec3 V=cameraPosition-vP; float d=length(V); V/=d; vec2 q=vP.xz, dx=dFdx(q), dy=dFdy(q); float prof=uNivS-vP.y;
      vec2 e=vec2(2.6,0.); vec3 N=normalize(vec3(fondH(q-e.xy)-fondH(q+e.xy),5.2,fondH(q-e.yx)-fondH(q+e.yx))); vec3 g=normalize(cross(dFdx(vP),dFdy(vP))); if(g.y<0.) g=-g; N=normalize(N+g*.35);
      vec4 b=texture(uBruit,q*.013), c=texture(uBruit,q*.057);
      float roc=smoothstep(.88,.70,N.y+(c.r-.5)*.30+(b.g-.5)*.18), peu=smoothstep(26.,17.,prof), noir=smoothstep(40.,56.,prof);
      // sable ridé par la houle
      float w=dot(q,normalize(vec2(.8,.6)))*2.1+(b.r-.5)*26.+(c.g-.5)*5.; float rid=sin(w)*.5+.5; vec3 sab=mix(vec3(.62,.52,.37),vec3(.33,.32,.30),smoothstep(18.,42.,prof))*(.74+.36*c.b)*mix(.86,1.08,rid); vec2 rn=normalize(vec2(.8,.6))*cos(w)*.22*(1.-smoothstep(16.,46.,d));
      vec4 pe=vec4(textureGrad(uMatC,vec3(q*.22,11.),dx*.22,dy*.22).rgb,1.); float ca=smoothstep(.56,.70,b.b+(c.r-.5)*.4); sab=mix(sab,pe.rgb*pe.rgb*1.35,ca*.8);
      vec3 col=sab, n=normalize(N+vec3(rn.x,0.,rn.y)); float ao=1.;
      if(roc>.01){ vec3 r,dn; float a; biplan(vP*.15,dFdx(vP)*.15,dFdy(vP)*.15,N,8.,r,dn,a); vec3 r2,d2; float a2; biplan(vP*.6,dFdx(vP)*.6,dFdy(vP)*.6,N,8.,r2,d2,a2); r*=r*(.5+r2.g*1.2)*vec3(1.05,.95,.86);
        vec3 w3=N*N; w3/=w3.x+w3.y+w3.z; vec3 q3=vP*.083; float e1=texture(uBruit,q3.zy).g*w3.x+texture(uBruit,q3.xz).g*w3.y+texture(uBruit,q3.xy).g*w3.z; q3=vP*.019+.4; float qui=texture(uBruit,q3.zy).r*w3.x+texture(uBruit,q3.xz).r*w3.y+texture(uBruit,q3.xy).r*w3.z, enc=smoothstep(.44,.60,e1)*smoothstep(-.1,.6,N.y+.35); vec3 cr=mix(mix(vec3(.40,.09,.17),vec3(.48,.21,.07),smoothstep(.41,.46,qui)),mix(vec3(.22,.12,.30),vec3(.10,.24,.14),smoothstep(.55,.60,qui)),smoothstep(.49,.53,qui)); r=mix(r,cr*(.45+r2.g*1.5),enc*.75*(1.-noir)); // algues et éponges collées à la pierre
        col=mix(col,r,roc); n=normalize(mix(n,normalize(N+dn*.8+d2*.5),roc)); ao=mix(1.,a*a2,roc*.8); }
      col*=mix(1.,.42,noir);
      float nl=max(dot(n,normalize(uSoleil+vec3(0.,.8,0.))),0.), so=prof<24.?mix(soleilVu(vP,N),1.,smoothstep(14.,24.,prof)):1.; float k=caustique(vP);
      vec3 li=jourSoleil()*nl*so*(.55+k*1.9*exp(-prof*.045))*.62+ambiance(n)*ao*1.15+lueurs(vP,n);
      vec3 o=col*li; // au plus profond, la roche luit d'elle-même par les failles
      if(noir>.01){ float v1=abs(texture(uBruit,q*.017+c.rg*.02).r-.5), v2=abs(texture(uBruit,q*.043+.3).g-.5); float vei=smoothstep(.035,.0,v1)*smoothstep(.48,.62,b.g)+smoothstep(.02,.0,v2)*smoothstep(.10,.0,v1)*.5; o+=mix(vec3(.05,1.1,1.5),vec3(.55,.20,1.9),smoothstep(.4,.6,b.r))*vei*noir*(1.6+.7*sin(uTempsM*.9+b.r*30.)); }
      gl_FragColor=vec4(brume(o,vP),1.); }` });
  sols = [16, 6].map(n => { const s = new THREE.InstancedMesh(dalle(n), m, 200); s.count = 0; s.frustumCulled = false; s.name = 'fond'; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); groupe.add(s); return s; });
}
const FR = new THREE.Frustum, PM = new THREE.Matrix4, SP = new THREE.Sphere;
function majSol(cam) { const R = 135, x0 = Math.floor((cam.position.x - R) / PF), x1 = Math.floor((cam.position.x + R) / PF), z0 = Math.floor((cam.position.z - R) / PF), z1 = Math.floor((cam.position.z + R) / PF), n = [0, 0];
  for (let k = z0; k <= z1; k++) for (let i = x0; i <= x1; i++) { const x = (i + .5) * PF, z = (k + .5) * PF, h = fondEn(x, z), d = hy2(x - cam.position.x, z - cam.position.z); if (d > R + 14) continue; SP.center.set(x, h, z); SP.radius = 34; if (!FR.intersectsSphere(SP)) continue; const L = d < 62 ? 0 : 1, s = sols[L]; if (n[L] >= 200) continue; const a = s.instanceMatrix.array, o = n[L]++ * 16; a.fill(0, o, o + 16); a[o] = a[o + 5] = a[o + 10] = a[o + 15] = 1; a[o + 12] = i * PF; a[o + 14] = k * PF; }
  sols.forEach((s, L) => { s.count = n[L]; s.visible = n[L] > 0; s.instanceMatrix.needsUpdate = true; }); }

export async function chargerAbysse(scene, souffle) {
  groupe = new THREE.Group; groupe.name = 'abysse'; scene.add(groupe); coder(0, 0, NF - 1, NF - 1); change.x1 = -1; change.x0 = change.z0 = 1e9; const t = FD.uFond.value = new THREE.DataTexture(HF, NF, NF, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; carreaux = new Carreaux(t, HF, NF, 32, 'hf2');
  faireSol(); await chargerOcean(groupe, souffle); groupe.traverse(m => m.layers.set(1)); await souffle();
}
export function majAbysse(dt, cam, mage) { const on = U.uSous.value > .5; if (groupe.visible = on) { FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); majSol(cam); majOcean(dt, cam, FR, mage); } else quitterOcean(); }
