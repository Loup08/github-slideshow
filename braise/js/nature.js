// Ciel, mer, arbres, pluie, pétales, oiseaux.
import * as THREE from '../lib/three.module.min.js';
import { SOLEIL, GLSL, graine, matiere, U, bruit, oct, texImage, ombreur, VUE, REFL, OMB_A, OMB_B } from './commun.js';
import { hauteur, ILES } from './relief.js';
import ARBRES from './arbres.js';

// ---------- ciel ----------
// Les nuages sont calculés en volume dans un panorama, une bande par image, pendant que l'on fond le précédent dans le nouveau.
const PANO = { uPanA: { value: null }, uPanB: { value: null }, uFondu: { value: 0 } };
export function faireCiel(scene, L = 1536) {
  const H = L / 3 | 0, BANDES = 96, t = [0, 1, 2].map(() => { const r = new THREE.WebGLRenderTarget(L, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.texture.wrapS = THREE.RepeatWrapping; return r; });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, uPas: { value: 0 } }, vertexShader: `varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: GLSL + /* glsl */`
    varying vec2 v; uniform float uPas;
    const float BA=850., HA=2050.;
    float dens(vec3 p,float fin){ float h=clamp((p.y-BA)/(HA-BA),0.,1.); vec2 w=vec2(uPas*5.,uPas*2.2);
      float b=texture(uBruit,(p.xz+w)*.0000370+.21).r*.72+texture(uBruit,(p.xz+w*1.4)*.000112+vec2(h*.05,.4)).r*.38;
      float f=texture(uBruit,(p.xz+w*2.)*.00036+vec2(h*.23,-h*.17)).r, g=texture(uBruit,p.xz*.00115+vec2(-h*.6,h*.45)).g;
      float s=mix(.60,.50,uOrage), pr=h<.18?h/.18:pow(1.-(h-.18)/.82,.75); float d=(b-s)*2.3-(1.-pr)*.62+(f-.5)*.62*fin-(1.-g)*0.+(g-.5)*.16*fin; return clamp(d*2.6,0.,1.); }
    void main(){
      float a=(v.x-.5)*6.28318, y=max(v.y*v.y,.0012), r=sqrt(1.-y*y); vec3 d=vec3(sin(a)*r,y,cos(a)*r); float s=max(dot(d,uSoleil),0.);
      float t0=BA/(y+.035), t1=min(HA/(y+.035),t0+9500.); float dt=(t1-t0)/34.; float t=t0+dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      vec3 so=mix(vec3(2.5,.80,.34),vec3(4.4,2.5,1.45),uAube), amH=mix(vec3(.075,.115,.185),vec3(.46,.50,.74),uAube), amB=mix(vec3(.050,.058,.082),vec3(.46,.33,.38),uAube);
      float ph=.24+.42*pow(s,3.)+1.9*pow(s,18.); vec3 c=vec3(0.); float T=1.; vec3 L=normalize(uSoleil*vec3(1.,1.15,1.)); float dist=0.,pd=0.;
      for(int i=0;i<34;i++){ vec3 p=d*t; p.y=(y+.035)*t; float q=dens(p,1.); if(q>.01){
          float o=0.; for(int j=1;j<5;j++) o+=dens(p+L*(float(j*j)*52.),j<3?1.:0.)*float(j)*.62; float h=clamp((p.y-BA)/(HA-BA),0.,1.);
          vec3 e=so*ph*(exp(-o*1.15)+.22*exp(-o*.32))*(1.-exp(-q*5.))*1.25+mix(amB,amH,h)*(.55+.45*exp(-o*.5)); float k=1.-exp(-q*dt*.0034); c+=T*k*e; dist+=T*k*t; pd+=T*k; T*=1.-k; if(T<.02) break; }
        t+=dt; }
      c+=vec3(.9,1.1,1.8)*uEclair*0.; float al=1.-T; if(pd>.001){ float f=1.-exp(-dist/pd*.000085); c=mix(c,ciel(vec3(d.x,max(d.y,.03),d.z))*al,f); }
      gl_FragColor=vec4(c,al); }` });
  const q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat), qc = new THREE.Camera(); q.frustumCulled = false; let n = -1;
  const peindre = (r, cible, i, nb) => { cible.scissorTest = true; const w = Math.ceil(L / nb); cible.scissor.set(i * w, 0, w, H); r.setRenderTarget(cible); r.render(q, qc); };
  const maj = r => { if (n < 0) { mat.uniforms.uPas.value = U.uTemps.value; for (const c of [t[0], t[1]]) peindre(r, c, 0, 1); PANO.uPanA.value = t[0].texture; PANO.uPanB.value = t[1].texture; n = 0; }
    if (n === 0) mat.uniforms.uPas.value = U.uTemps.value + 1.6; peindre(r, t[2], n, BANDES); PANO.uFondu.value = ++n / BANDES; if (n === BANDES) { t.push(t.shift()); PANO.uPanA.value = t[0].texture; PANO.uPanB.value = t[1].texture; PANO.uFondu.value = 0; n = 0; } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(6000, 40, 24), matiere({
    side: THREE.BackSide, depthWrite: false, uniforms: PANO,
    vert: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    frag: /* glsl */`varying vec3 vD; uniform sampler2D uPanA,uPanB; uniform float uFondu;
      float hs(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        vec3 d=normalize(vD); float s=max(dot(d,uSoleil),0.); vec3 c=ciel(d);
        vec3 q=d*170.; vec3 iq=floor(q); float st=step(.9925,hs(iq))*smoothstep(.42,.0,length(fract(q)-.5));
        c+=vec3(.9,.95,1.1)*st*smoothstep(.12,.5,d.y)*(.6+.4*sin(uTemps*2.+hs(iq+3.)*60.))*mix(.9,.25,uAube);
        vec3 disque=mix(vec3(11.,3.9,1.2),vec3(18.,10.8,5.6),uAube); c+=disque*smoothstep(.99945,.99972,s)+disque*.05*pow(s,420.);
        vec2 u=vec2(atan(d.x,d.z)/6.28318+.5,sqrt(clamp(d.y,.0,1.))); vec4 n=mix(textureLod(uPanA,u,0.),textureLod(uPanB,u,0.),uFondu); float bas=smoothstep(.0,.055,d.y); n*=bas;
        n.rgb+=vec3(1.1,1.3,2.)*uEclair*n.a*smoothstep(.45,.8,texture(uBruit,d.xz/(d.y+.2)*.12).r)*1.3;
        c=c*(1.-n.a*.985)+n.rgb; c=mix(c,ciel(vec3(d.x,.03,d.z)),1.-smoothstep(-.01,.075,d.y));
        gl_FragColor=vec4(c,1.);
      }` }));
  m.name = 'ciel'; m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return maj;
}

// ---------- mer ----------
export const REFLET = { uReflet: { value: null }, uMatR: { value: new THREE.Matrix4() }, uSillage: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
const HOULE = /* glsl */`
  vec3 houle(vec2 p,float fin){ // hauteur, pente
    vec3 h=vec3(0.); float t=uTemps, a=mix(.55,1.,uOrage);
    #define VAGUE(X,Z,A,W,F) { vec2 k=vec2(X,Z); float f=dot(p,k)+t*W; float s=sin(f), e=exp(s-1.); h+=vec3(e*A,k*cos(f)*e*A)*a*F; }
    VAGUE(.052,.081,.62,.98,1.) VAGUE(-.113,.071,.36,1.17,1.) VAGUE(.171,.152,.22,1.52,1.) VAGUE(-.241,.263,.13,1.95,fin) VAGUE(.422,-.171,.085,2.15,fin) VAGUE(.31,.61,.055,2.6,fin)
    return h; }`;
export function faireMer(scene) {
  const nr = 96, ns = 120, p = [], ix = []; for (let i = 0; i <= nr; i++) { const r = i === 0 ? 0 : 2.2 * (Math.pow(1.0775, i) - 1) / .0775 * .5 + i * .9; for (let j = 0; j <= ns; j++) { const a = j / ns * 6.28319; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i && j) { const k = i * (ns + 1) + j; ix.push(k, k - ns - 1, k - 1, k - 1, k - ns - 1, k - ns - 2); } } }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, matiere({
    uniforms: REFLET, side: THREE.DoubleSide,
    vert: HOULE + `varying vec3 vP; varying vec4 vR; uniform mat4 uMatR; void main(){ vec3 p=vec3(position.x+cameraPosition.x,0.,position.z+cameraPosition.z); vR=uMatR*vec4(p,1.); float d=length(position.xz); if(d<420.) p.y+=(houle(p.xz,1.-smoothstep(40.,110.,d)).x-.42)*(1.-smoothstep(160.,420.,d))*.95; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    frag: HOULE + /* glsl */`
      varying vec3 vP; varying vec4 vR; uniform sampler2D uReflet; uniform vec4 uSillage[12];
      void main(){
        vec3 V=cameraPosition-vP; float d=length(V); V/=d; float t=uTemps; vec2 p=vP.xz; float pr=exp(-d*.0042), pp=exp(-d*.016);
        vec2 n0=texture(uBruit,p*.0052+vec2(t*.0040,t*.0025)).ba-.5;
        vec3 w1=texture(uMatN,vec3(p*.021+vec2(t*.013,-t*.009),15.)).xyz*2.-1., w2=texture(uMatN,vec3(p.yx*vec2(.067,-.067)+vec2(-t*.027,t*.019),15.)).xyz*2.-1., w3=texture(uMatN,vec3(p*.19+vec2(t*.05,t*.043),15.)).xyz*2.-1.;
        vec3 ho=houle(p,1.); vec2 on=-ho.yz*1.15*(.25+.75*exp(-d*.0022))+(n0*.30+w1.xy*.24*(.35+.65*pr)+w2.xy*.22*(.12+.88*pr)+w3.xy*.20*pp)*mix(.62,1.,uOrage);
        // sillage du dragon qui rase l'eau
        float sil=0.; vec2 sg=vec2(0.);
        if(d<420.) for(int i=0;i<12;i++){ vec4 w=uSillage[i]; if(w.w<=0.) continue; vec2 e=p-w.xy; float r=length(e), R=w.z; float k=exp(-pow((r-R)/(1.6+R*.10),2.))*w.w; sil+=k; sg+=e/(r+.1)*k*sin((r-R)*1.4); }
        on+=sg*.55; vec3 n=normalize(vec3(on.x,1.,on.y));
        float nv=max(dot(n,V),.02), fr=.022+.978*pow(1.-nv,5.);
        vec2 uv=vR.xy/vR.w+n.xz*vec2(.55,1.0)*(.10+.90*min(1.,16./d+.08))*.36;
        vec3 ref=texture(uReflet,clamp(uv,.002,.998)).rgb;
        float h=texture(uRelief,p/MONDE+.5).r*28.-14.; if(abs(p.x)>MONDE*.49||abs(p.y)>MONDE*.49) h=-14.;
        float haut=smoothstep(-9.,-.5,h), so=soleilVu(vec3(p.x,.3,p.y),vec3(0.,1.,0.));
        vec3 fond=mix(mix(vec3(.007,.030,.043),vec3(.018,.080,.096),haut),mix(vec3(.020,.105,.160),vec3(.110,.320,.320),haut),uAube);
        float ev=eveil(p); vec3 la=lampes(vec3(p.x,2.,p.y),ev), am=ambiance(vec3(0.,1.,0.));
        // lumière qui traverse la crête des vagues, face au soleil
        float sss=pow(max(dot(-V,normalize(vec3(uSoleil.x,.05,uSoleil.z))),0.),3.)*smoothstep(.35,1.1,ho.x)*(.4+.6*max(0.,on.x*uSoleil.x+on.y*uSoleil.z+.5));
        vec3 corps=fond*(am*3.+jourSoleil()*so*.32)+la*.045+vec3(.05,.34,.30)*jourSoleil()*sss*so*.42*pr;
        vec3 col=mix(corps,ref,clamp(fr*1.12+.07,0.,1.));
        vec3 H=normalize(V+uSoleil); float nh=max(dot(n,H),0.), sp=pow(nh,420.)*5.+pow(nh,70.)*.16;
        col+=jourSoleil()*sp*so*2.4;
        col+=vec3(1.,.42,.12)*uFeu.w*pow(max(dot(n,normalize(V+normalize(uFeu.xyz-vP))),0.),60.)*.9;
        // écume : rivages, crêtes, sillage
        float ec=texture(uBruit,mat2(.9,.436,-.436,.9)*p*.021+on*.02+t*.002).g, e2=texture(uBruit,mat2(.8,.6,-.6,.8)*p*.037-t*.003).r, e3=texture(uBruit,mat2(.6,-.8,.8,.6)*p*.091+on*.02).r, den=e2*.6+e3*.4;
        float riv=smoothstep(-2.8,-.3,h+sin(t*.8+p.x*.05+e2*7.)*.9), cr=smoothstep(.98,1.42,ho.x+(w1.x+w2.y)*.22+(n0.x)*.5)*uOrage*.75*exp(-d*.010);
        float mou=riv*smoothstep(.40,.72,den*.95+ec*.08)*.60*mix(.35,1.,pr)+cr*smoothstep(.46,.66,den)*.5+sil*smoothstep(.25,.7,den+ec*.25)*.8;
        col=mix(col,vec3(.80,.86,.88)*(am*1.7+jourSoleil()*so*.30+la*.5),clamp(mou,0.,.92));
        if(uOrage>.05&&d<170.){ vec2 c=p*.55; vec2 ic=floor(c); vec2 fc=fract(c)-.5; float r=fract(sin(dot(ic,vec2(12.98,78.23)))*43758.5); float k=fract(t*1.4+r*7.); float a=abs(length(fc-(r-.5)*.4)-k*.34); col+=smoothstep(.05,.0,a)*(1.-k)*uOrage*(1.-d/170.)*(am*.9)*step(.45,r); }
        col+=vec3(1.4,.55,.16)*onde(p)*.35;
        gl_FragColor=vec4(brume(col,vP),1.);
      }` }));
  m.name = 'mer'; m.renderOrder = .5; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m;
}

// ---------- plantes ----------
// Géométries et rameaux viennent de Blender. Chaque plante passe d'un niveau de détail à l'autre par un fondu tramé.
const lirePlante = d => { const g = new THREE.BufferGeometry, p = Float32Array.from(new Int16Array(oct(d.p)), v => v / 32767 * d.e); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(oct(d.n)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(oct(d.u)), 2)); g.setAttribute('aF', new THREE.BufferAttribute(new Uint8Array(oct(d.f)), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(oct(d.i)), 1)); return g; };
const RAM = { c: { value: null }, n: { value: null } }, FONDU = 16;
const matPlante = (bande, sol) => matiere({ // bande : [apparaît, disparaît] en mètres
  uniforms: { uRamC: RAM.c, uRamN: RAM.n, uBande: bande }, side: THREE.DoubleSide, alphaToCoverage: true, defines: sol ? { SOL: 1 } : {},
  vert: /* glsl */`
    attribute vec3 aF; attribute vec2 aVar; varying vec3 vP,vN,vF; varying vec2 vU,vV; varying float vE,vO,vG,vD; uniform vec3 uVent;
    void main(){ vec3 org=instanceMatrix[3].xyz; vec4 p=vec4(position,1.); float hy=max(position.y,0.);
      #ifdef SOL
        float loin=distance(org,cameraPosition); p.xyz*=smoothstep(150.,105.,loin);
      #endif
      p=instanceMatrix*p; float v=uTemps*(.9+uOrage*.8), raf=.55+.45*sin(uTemps*.5+org.x*.011+org.z*.008);
      vec3 ve=vec3(sin(v+org.x*.03+hy*.12),0.,cos(v*.8+org.z*.03))*hy*(.012+.020*uOrage)*raf; // le tronc plie, les rameaux frémissent
      ve+=aF.x*vec3(sin(v*2.6+p.x*.7+p.y*.9+aF.z*6.),sin(v*3.1+p.z*.9)*.5,cos(v*2.3+p.z*.7+aF.z*5.))*(.035+.065*uOrage)*raf;
      #ifdef SOL
        ve*=2.2;
      #endif
      p.xyz+=ve; vP=p.xyz; vN=normalize(mat3(instanceMatrix)*normal); vU=uv; vF=aF; vV=aVar; vE=eveil(p.xz); vO=onde(p.xz); vD=distance(org,cameraPosition); vG=length(mat3(instanceMatrix)[0]); gl_Position=projectionMatrix*viewMatrix*p; }`,
  ombre: `varying vec2 vU; uniform sampler2D uRamN; void main(){ if(vU.x>=0.&&texture(uRamN,vU).b<.42) discard; gl_FragColor=vec4(1.); }`,
  frag: /* glsl */`
    uniform sampler2D uRamC,uRamN; uniform vec2 uBande; varying vec3 vP,vN,vF; varying vec2 vU,vV; varying float vE,vO,vG,vD;
    void main(){ float a=1., g=grain(gl_FragCoord.xy); if(distance(vP,cameraPosition)<16.*g+3.) discard; if(vD<uBande.x-${FONDU}.*g||vD>uBande.y-${FONDU}.*g) discard;
      vec3 t, n=normalize(vN), T, B; float fe=step(0.,vU.x), rug=.06; repere(vP,vU,n,T,B);
      if(fe<.5){ vec2 u=vU*vec2(-1.,1.); t=texture(uMatC,vec3(u,13.)).rgb; vec3 q=texture(uMatN,vec3(u,13.)).xyz; t*=t*q.z*1.3; n=normalize(n+(T*(1.-2.*q.x)+B*(q.y*2.-1.))*.9); float mo=smoothstep(.1,.6,n.y+vV.y*.5-.2); t=mix(t,vec3(.055,.085,.030),mo*.6); }
      else { vec3 q=texture(uRamN,vU).xyz; float w=max(fwidth(q.z),.0001); a=clamp((q.z-.42)/w+.5,0.,1.); if(a<.12) discard; t=texture(uRamC,vU).rgb; t*=t;
        n=normalize(n+(T*(q.x*2.-1.)-B*(q.y*2.-1.))*.55); if(vU.x<.5&&vU.y<.5){ t=mix(vec3(dot(t,vec3(.4))),t,1.22)*mix(vec3(1.15,.80,.92),vec3(1.32,1.10,1.12),vV.y)*(.88+.34*vF.z); } else t*=mix(vec3(.72,.88,.80),vec3(1.38,1.20,.72),vV.y*.6+vF.z*.4)*1.25; rug=.13; }
      vec3 V=normalize(cameraPosition-vP); float so=soleilVu(vP,n*.8), nl=dot(n,uSoleil), dv=max(dot(-V,uSoleil),0.);
      float li=mix(max(nl,0.),max(nl*.62+.38,0.),fe), tr=fe*(pow(dv,3.)*1.5+.12);
      #ifdef SOL
        float ao=mix(.35,1.,vF.y*clamp((vP.y-0.)*0.+1.-abs(vU.y-.5)*0.,0.,1.));
      #else
        float ao=vF.y;
      #endif
      vec3 c=t*(jourSoleil()*(li+tr)*so*1.45+ambiance(n)*mix(vec3(1.),vec3(1.75,1.05,.95),fe*step(vU.x,.5)*step(vU.y,.5))*1.85*ao+lampes(vP,vE)*(.55+.45*max(-n.y,0.))*(.35+.65*ao)+feu(vP,n)*1.2);
      c+=jourSoleil()*pow(max(dot(n,normalize(V+uSoleil)),0.),22.)*so*rug*(1.+uOrage)*step(0.,nl)*ao;
      c+=vec3(1.5,.55,.2)*vO*t*2.5;
      gl_FragColor=vec4(brume(c,vP),a); }` });
class Semis { // une essence : trois lots (proche, moyen, loin) refaits au fil du vol
  constructor(scene, liste, geos, seuils, nom) {
    this.l = liste; this.s = seuils; this.nom = nom; const [S0, S1] = seuils, b = [[-99, S0], [S0, S1], [S1, 1e6]], n = liste.length;
    const lot = (k, cap, masque, bande) => { const g = new THREE.BufferGeometry, G = geos[k]; g.index = G.index; for (const a in G.attributes) g.setAttribute(a, G.attributes[a]); const v = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); g.setAttribute('aVar', v); v.setUsage(THREE.DynamicDrawUsage);
      const m = ombreur(new THREE.InstancedMesh(g, matPlante({ value: new THREE.Vector2(...bande) }), cap), masque); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.name = nom; m.matrixAutoUpdate = false; scene.add(m); return { m, v, k: 0, cap }; };
    this.lots = [lot(0, Math.min(n, 170), VUE, b[0]), lot(1, n, 1 | OMB_B, b[1]), lot(2, n, 1 | OMB_B, b[2]), lot(1, Math.min(n, 170), REFL | OMB_A | OMB_B, [-99, 1e6])];
  }
  maj(c) { const [S0, S1] = this.s; for (const o of this.lots) o.k = 0;
    const met = (o, q) => { if (o.k >= o.cap) return; o.m.instanceMatrix.array.set(q.m, o.k * 16); o.v.array[o.k * 2] = q.a; o.v.array[o.k++ * 2 + 1] = q.b; };
    for (const q of this.l) { const d = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); if (d < S0 + 14) { met(this.lots[0], q); if (d < S0 - FONDU) met(this.lots[3], q); } if (d > S0 - FONDU - 14 && d < S1 + 14) met(this.lots[1], q); if (d > S1 - FONDU - 14) met(this.lots[2], q); }
    for (const o of this.lots) { o.m.count = o.k; o.m.visible = o.k > 0; if (o.k) { for (const a of [o.m.instanceMatrix, o.v]) { a.clearUpdateRanges(); a.addUpdateRange(0, o.k * a.itemSize); a.needsUpdate = true; } } } }
}
export async function planter(scene, monde, ville, souffle) {
  [RAM.c.value, RAM.n.value] = await Promise.all([texImage('img/ram-c.webp'), texImage('img/ram-n.webp')]);
  const r = graine(31), cer = [[], []], pin = [[], []], feu = [], o = new THREE.Object3D;
  const poser = (L, x, y, z, s, pen = .12) => { o.position.set(x, y, z); o.rotation.set((r() - .5) * pen, r() * 6.283, (r() - .5) * pen); o.scale.set(s, s * (.88 + r() * .26), s); o.updateMatrix(); L.push({ x, y: y + 5 * s, z, m: Float32Array.from(o.matrix.elements), a: r(), b: r() }); };
  const loin = (x, z, e) => !ville.obstacles.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + e);
  for (const [x, y, z, ny] of monde.arbres) if (loin(x, z, -3)) r() < .62 ? poser(pin[r() * 2 | 0], x, y - .4, z, .8 + r() * .75, .3) : poser(feu, x, y - .5, z, .55 + r() * .5, .3);
  const semer = (n, cx, cz, R, hmin, hmax, choix, ec, s0, s1) => { for (let i = 0, e = 0; i < n && e < n * 12; e++) { const a = r() * 6.283, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, h = hauteur(x, z); if (h < hmin || h > hmax || bruit(x * .012, z * .012, 4) < -.12 || Math.abs(hauteur(x + 3, z) - h) > 3.4 || Math.abs(hauteur(x, z + 3) - h) > 3.4 || !loin(x, z, ec)) continue; poser(choix(), x, h - .3, z, s0 + r() * s1); i++; } };
  const C = () => cer[r() * 2 | 0], P = () => pin[r() * 2 | 0], F = () => feu;
  semer(430, -800, -130, 430, 2.2, 140, C, 3, 1.0, .8); semer(90, -800, -130, 430, 2.2, 140, F, 3, .8, .6); semer(80, 0, 300, 175, 3, 40, C, 2, .7, .45); semer(50, 0, 300, 175, 3, 40, P, 2, .75, .45); semer(46, 0, 300, 175, 3, 40, F, 2, .55, .4); semer(80, 660, -430, 230, 2, 30, P, 3, .9, .6); semer(40, 660, -430, 230, 2, 30, F, 3, .7, .5);
  await souffle();
  const lots = [], S = [92, 330]; for (const [nom, L] of [['cerisier', cer], ['pin', pin], ['feuillu', [feu]]]) L.forEach((l, i) => { if (l.length) lots.push(new Semis(scene, l, ARBRES[nom][i].map(lirePlante), S, nom)); });
  await souffle();
  // sous-bois : semé par carrés de 40 m, on ne garde que ce qui entoure la caméra
  const cases = new Map, K = 40, tas = [['roseau', 1500, .55, .75], ['fougere', 420, .7, .8], ['buisson', 420, .8, 1.0]].map(([n, cap, s0, s1], t) => { const g = lirePlante(ARBRES[n][0][0]), v = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); g.setAttribute('aVar', v); const m = ombreur(new THREE.InstancedMesh(g, matPlante({ value: new THREE.Vector2(-99, 1e6) }, true), cap), VUE | (t === 2 ? OMB_A : 0)); m.frustumCulled = false; m.count = 0; m.name = 'sousbois'; m.matrixAutoUpdate = false; scene.add(m); return { m, v, cap, k: 0, s0, s1 }; });
  const semis = (x, y, z, t) => { const L = [], T = tas[t]; poser(L, x, y, z, T.s0 + r() * T.s1, .25); const q = L[0]; q.t = t; const k = Math.floor(x / K) + ',' + Math.floor(z / K); (cases.get(k) || cases.set(k, []).get(k)).push(q); };
  for (const i of ILES) for (let k = 0, n = i.r * i.r * .085; k < n; k++) { const a = r() * 6.283, q = Math.sqrt(r()) * i.r * 1.15, x = i.x + Math.cos(a) * q, z = i.z + Math.sin(a) * q, h = hauteur(x, z); if (h < 2.6 || bruit(x * .05, z * .05, 9) < -.18 || !loin(x, z, -1)) continue; const u = r(); semis(x, h - .15, z, u < .78 ? 0 : u < .9 ? 1 : 2); }
  for (const [x, y, z] of monde.arbres) for (let k = 0; k < 3; k++) { const X = x + (r() - .5) * 9, Z = z + (r() - .5) * 9, h = hauteur(X, Z); if (Math.abs(h - y) < 4) semis(X, h - .4, Z, r() < .5 ? 2 : r() * 2 | 0); }
  await souffle();
  let px = 1e9, py = 0, pz = 0; const cS = new THREE.Vector3;
  const sousbois = c => { for (const t of tas) t.k = 0; const i0 = Math.floor(c.x / K), j0 = Math.floor(c.z / K); const L = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const l = cases.get(i0 + i + ',' + (j0 + j)); if (l) L.push(l); }
    for (const l of L) for (const q of l) { const t = tas[q.t]; if (t.k >= t.cap || Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) > 152) continue; t.m.instanceMatrix.array.set(q.m, t.k * 16); t.v.array[t.k * 2] = q.a; t.v.array[t.k++ * 2 + 1] = q.b; }
    for (const t of tas) { t.m.count = t.k; t.m.visible = t.k > 0; t.m.instanceMatrix.needsUpdate = t.v.needsUpdate = true; } };
  return { lots, nb: lots.reduce((a, l) => a + l.l.length, 0), maj(cam) { if (Math.hypot(cam.x - px, cam.y - py, cam.z - pz) > 7) { px = cam.x; py = cam.y; pz = cam.z; for (const l of lots) l.maj(cam); sousbois(cam); } monde.maj(cam); ville.maj(cam); for (const q of ville.inst.petits) q.m.layers.mask = q.c.center.distanceTo(cam) - q.c.radius < q.d ? q.k : 0; } };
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
