// Là où l'eau (ou la lave, le sang, le miel…) passe un bord, un rideau tombe : un morceau par case qui se vide (levres, eau.js), orienté dans le sens du courant.
// Il part à plat sur la nappe du haut, se courbe, accélère, se déchire en mèches, et finit dans la brume. Avant, la nappe elle-même s'étirait en pointes blanches.
import { hy2 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { matiere } from './commun.js';
import { levres, NATURES, ride } from './eau.js';
import { NX, X0, VX, haut } from './terrain.js';
import { jet, lueur, reglage, FUMEE, GOUTTE, FLAMME } from './effets.js';
import { natif } from './mages.js';

const MAX = 520, vn = (a, b) => a + (b - a) * natif(); let m, O, D, C_, tB = 0, son = 0;
export function faireCascades(scene) {
  const nu = 4, nv = 15, p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(i / nu * 2 - 1, j / nv, 0); if (i && j) { const k = j * (nu + 1) + i; ix.push(k, k - nu - 1, k - 1, k - 1, k - nu - 1, k - nu - 2); } }
  const g = new THREE.InstancedBufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const at = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; O = at('aO'); D = at('aD'); C_ = at('aC'); g.instanceCount = 1;
  m = new THREE.Mesh(g, matiere({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vert: /* glsl */`attribute vec4 aO,aD,aC; varying vec3 vP; varying vec4 vC; varying vec4 vK; varying float vU; void main(){ if(aO.w<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float s=position.y*1.10-.10, u=position.x; vec2 d=aD.xy, t=vec2(d.y,-d.x); float f=aD.z, H=aO.w; vec3 q=aO.xyz; float ch=0., tau=0.; float vis=aC.w>.75?.35:1.;
      if(s<0.){ q.xz+=d*(s/.10)*2.1; q.y+=.05; } else { ch=(s*s*.55+s*.45)*H; tau=sqrt(2.*ch/9.8); q.y-=ch; float v=(1.7+min(f*1.6,3.6))*vis; q.xz+=d*v*tau/(1.+tau*.55); }
      float w=(.98+.10*sin(tau*5.+aO.x))*(1.+min(.45,tau*.10)); q.xz+=t*u*w; q.xz+=d*sin(tau*7.-uTempsM*6.+u*2.+aO.z)*.05*tau; vP=q; vC=aC; vK=vec4(u*w+dot(aO.xz,t),tau,f,s<0.?s:ch/H); vU=u; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
    frag: /* glsl */`varying vec3 vP; varying vec4 vC; varying vec4 vK; varying float vU; void main(){ float tau=vK.y, t=uTempsM, vis=vC.a>.75?.22:1.; float ond=(texture(uBruit,vec2(vK.x*.11,(tau-t*vis)*.14)).b-.5)*1.5, X=vK.x+ond*min(1.,tau*1.6); vec2 a=vec2(X*.27,(tau-t*vis)*.19), b=vec2(X*.71+.3,(tau-t*vis)*.37);
      float n1=texture(uBruit,a).r, n2=texture(uBruit,b).g, n3=texture(uBruit,vec2(X*1.7,(tau-t*vis)*.13)).b; float n=n1*.5+n2*.3+n3*.2, plein=clamp(vK.z*1.5,0.,1.);
      float seuil=mix(.52,.20,plein)+tau*mix(.075,.035,plein); float al=smoothstep(seuil-.05,seuil+.13,n-smoothstep(.62,1.,abs(vU))*.30)*smoothstep(1.,.975,vK.w)*mix(1.,.66,smoothstep(.45,1.,vK.w))*smoothstep(-.10,-.035,vK.w); if(al<.01) discard;
      vec3 V=normalize(cameraPosition-vP), am=ambiance(vec3(0.,.6,0.)), la=lueurs(vP,vec3(0.,1.,0.)); float so=soleilVu(vP,vec3(0.,1.,0.)), tr=pow(max(dot(-V,uSoleil),0.),4.); vec3 c;
      if(vC.a<.1){ float ec=smoothstep(.36,.66,n2*.55+n1*.45+min(.28,tau*.12)); vec3 fond=vec3(.045,.17,.19)*(am*1.5+jourSoleil()*so*.35)+vec3(.05,.40,.36)*jourSoleil()*tr*so*.5; c=mix(fond,vec3(.74,.83,.87)*(am*1.0+jourSoleil()*so*(.26+.5*tr)+la*.6),ec); al*=mix(.62,.94,ec); }
      else if(vC.a>.75){ float h=smoothstep(.40,.66,n); c=mix(vec3(.05,.02,.012)*(am+.3)+vC.rgb*.10,vC.rgb*(.8+.9*n2)+vec3(.5,.2,.02)*smoothstep(.7,.9,n+plein*.1),h); al=max(al,smoothstep(.2,.5,al)); }
      else { c=vC.rgb*(am*1.25+jourSoleil()*so*.55+la*.6)*(.6+.8*n2)+vec3(.8)*jourSoleil()*so*smoothstep(.60,.74,n3)*.10+am*.05*smoothstep(.55,.7,n1); al*=.96; }
      al*=smoothstep(.3,2.2,distance(vP,cameraPosition)); gl_FragColor=vec4(brume(c,vP)*al,al); }` }));
  m.name = 'cascades'; m.renderOrder = -4; m.frustumCulled = false; m.layers.set(1); scene.add(m); return m; }
export const chute = { fort: 0 }; // ce qu'on en entend
export const rideaux = []; // de l'eau lâchée en l'air par un sort (averse, dans nature.js) : { x, y, z, h, dx, dz, f, g, k } ; y le haut, h ce qui est déjà tombé
export function majCascades(dt, cam) {
  if (!m) return; let n = 0, fort = 0; const o = O.array, d = D.array, c = C_.array, cx = cam.position.x, cz = cam.position.z, cy = cam.position.y; tB += dt; const jets = tB > .045; if (jets) tB = 0; let nj = 0;
  if (levres.size) for (const [q, l] of levres) { if (n >= MAX || l.f < .012) continue; const x = X0 + q % NX * VX, z = X0 + (q / NX | 0) * VX, H = l.y - l.b; if (H < 1.6) continue; const e = hy2(x - cx, z - cz); if (e > 420) continue; const L = hy2(l.dx, l.dz) || 1, dx = l.dx / L, dz = l.dz / L, k = n * 4, N = NATURES[l.k]; o[k] = x + dx * VX * .55; o[k + 1] = l.y; o[k + 2] = z + dz * VX * .55; o[k + 3] = H + .4; d[k] = dx; d[k + 1] = dz; d[k + 2] = Math.min(1.6, l.f); d[k + 3] = l.g; if (N.c) { c[k] = N.c[0]; c[k + 1] = N.c[1]; c[k + 2] = N.c[2]; c[k + 3] = N.em === 1 ? 1 : .5; } else c[k] = c[k + 1] = c[k + 2] = c[k + 3] = 0; n++; fort += Math.min(1, l.f) * H / (8 + e);
    if (jets && e < 130 && nj < 9 * reglage.densite && natif() < .30) { nj++; const T = Math.sqrt(2 * H / 9.8), v = 1.7 + Math.min(l.f * 1.6, 3.6), px = x + dx * (VX * .55 + v * T / (1 + T * .55)), pz = z + dz * (VX * .55 + v * T / (1 + T * .55)), r = Math.min(3.4, .6 + H * .07 + l.f), col = N.c ? N.c.map(w => w * 1.2) : [.72, .85, .92]; if (l.k === 1) { jet(FLAMME, px, l.b + .3, pz, vn(-1, 1), vn(1, 3), vn(-1, 1), .7, .8, [2.6, .7, .1]); if (natif() < .4) lueur(px, l.b + 1.5, pz, 10, N.c, .7, .12); }
      else { jet(FUMEE, px + vn(-1, 1), l.b + .4, pz + vn(-1, 1), vn(-1, 1) + dx, vn(.6, 1.8), vn(-1, 1) + dz, 1.5, r, N.c ? N.c.map(w => w * .7) : [.62, .74, .80]); for (let i = 0; i < 2; i++) jet(GOUTTE, px, l.b + .2, pz, vn(-3, 3) + dx * 2, vn(2, 4 + H * .12), vn(-3, 3) + dz * 2, .8, vn(.06, .16), col); } if (natif() < .5) ride(px, pz, vn(.4, .9), -.09); } }
  for (const l of rideaux) { if (n >= MAX || l.h < .3) continue; const k = n * 4, N = NATURES[l.k]; o[k] = l.x; o[k + 1] = l.y; o[k + 2] = l.z; o[k + 3] = l.h; d[k] = l.dx; d[k + 1] = l.dz; d[k + 2] = l.f; d[k + 3] = l.g; if (N.c) { c[k] = N.c[0]; c[k + 1] = N.c[1]; c[k + 2] = N.c[2]; c[k + 3] = N.em === 1 ? 1 : .5; } else c[k] = c[k + 1] = c[k + 2] = c[k + 3] = 0; n++; }
  chute.fort += (Math.min(1.4, fort) - chute.fort) * Math.min(1, dt * 3); if (!n) { o[3] = 0; n = 1; } m.geometry.instanceCount = n; for (const a of [O, D, C_]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } void cy; void haut; void son;
}
