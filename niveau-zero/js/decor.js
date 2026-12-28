// Tout ce qui est posé sur l'île et peut être détruit : maisons, arbres, herbe, gravats.
import { hy2, hy3 } from './calc.js';
import { pan, oterObjet, oterBati } from './pont.js';
import * as THREE from '../lib/three.module.min.js';
import { COMBAT } from './quel.js';
import { PORTEE, MEM, graine, matiere, U, serre, mel, oct, texImage, ombreur, VUE, REFL, OMB_A, OMB_B, OMBREURS as OMB, CHAMP, dansVue, dansReflet } from './commun.js';
import { hauteur, dens, sol0, etatSol, NX, X0, VX } from './terrain.js';
import ALLEGE from './allege.js';
import OCC0 from './occlusion.js';
import OCC2 from './occlusion2.js';
import { CREUX, SOLIDES } from './murs.js';
import { PIECES, COLLECTION } from './pieces.js';
import DEDANS from './interieurs.js';
import { razSousBois } from './sousbois.js';
import ARBRES from './arbres.js';
import MONDE from './lieu.js';

const matVille = (mode = 0) => matiere({
  defines: { MODE: mode }, ombre: true,
  vert: /* glsl */`
    attribute vec3 aUV; attribute float aAO; attribute vec4 aVar; varying vec3 vP,vN,vU; varying float vE,vS; varying vec4 vV; flat varying vec4 vTe;
    void main(){
      vec4 q=vec4(position,1.); q.y*=min(1.,aVar.z);
      vec3 org=vec3(instanceMatrix[3]);
      #if MODE==1
        float b=uTempsM*.9+aVar.x*40.; float s=sin(b)*.05; q.y+=sin(b*.7)*.22; q.xy=mat2(cos(s),sin(s),-sin(s),cos(s))*q.xy;
      #elif MODE==2
        float b=uTempsM*1.3+aVar.x*50.; float s=sin(b)*.10*(1.+uOrage); q.xy=mat2(cos(s),sin(s),-sin(s),cos(s))*q.xy;
      #endif
      vE=max(uNuit,uPluv*.62);
      vec4 p=instanceMatrix*q;
      vP=p.xyz; vN=mat3(instanceMatrix)*normal; vU=aUV; vV=aVar; vS=aAO; vTe=fract(sin(vec4(aVar.x*7.1+.3,aVar.x*13.7+.1,aVar.x*5.3+.7,aVar.x*3.1)*91.17)*437.585); vTe.w=aVar.y; // teintes de ce bâtiment-ci
      gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`
    varying vec3 vP,vN,vU; varying float vE,vS; varying vec4 vV; flat varying vec4 vTe;
    float hz(float x){ return fract(sin(x*91.17)*43758.5453); }
    void main(){
      float dc=distance(vP,cameraPosition);
      #if MODE==0
        if(dc<3.2&&grain(gl_FragCoord.xy)>smoothstep(1.2,3.2,dc)||ouvrirVue(vP,grain(gl_FragCoord.xy+7.),vV.x,1.)) discard; // rien ne bouche la vue
      #endif
      float L=floor(vU.z+.5); vec2 u=vU.xy; if(L==2.||L==3.) u.y=1.-u.y; vec3 t=texture(uMatC,vec3(u,L)).rgb; float lu=dot(t,vec3(.33)); t*=t; vec3 q=texture(uMatN,vec3(u,L)).xyz;
      vec3 n=normalize(vN),T,B; repere(vP,u,n,T,B); float pres=(1.-smoothstep(140.,460.,dc))*(1.-uSimple); vec3 m=normalize(n+(T*(q.x*2.-1.)+B*(q.y*2.-1.))*pres*1.05); float ao=vS*mix(1.,q.z,.75*pres);
      if(L<.5){ vec3 c=vTe.w<.20?vec3(.85,1.,1.15):vTe.w<.36?vec3(.60,1.30,1.15):vTe.w<.60?vec3(1.9,.92,.66):vTe.w<.69?vec3(.46,.48,.55):vTe.w<.90?vec3(1.85,1.32,.70):vec3(.66,.84,1.30); t*=c*1.25; } // chaque toit a sa couleur, chaque laque et chaque crépi aussi
      else if(L==5.){ float k=vTe.x; if(k>.62) t=dot(t,vec3(.75,.2,.05))*(k<.74?vec3(.16,.62,.34):k<.85?vec3(.20,.15,.13):k<.94?vec3(.16,.30,.95):vec3(1.25,.80,.22)); }
      else if(L==3.){ float k=vTe.y; t*=k<.42?vec3(1.):k<.62?vec3(1.12,.92,.64):k<.80?vec3(1.10,.84,.74):vec3(.76,.88,1.02); }
      else if(L==1.) t*=mix(vec3(.72,.70,.72),vec3(1.30,1.16,1.02),vTe.z);
      vec4 sa=texture(uBruit,vP.xz*.045+vP.y*.03); float us=smoothstep(.45,.75,sa.r); if(L==6.) t=mix(t,vec3(.76,.36,.045)*(.5+lu),.78)*mix(1.12,.88,us); else if(L!=2.&&L!=7.) t*=mix(1.12,.62,us); // patine, coulures, mousse
      if(L==4.||L<.5) t=mix(t,vec3(.045,.075,.026),smoothstep(.55,.78,sa.r+n.y*.12)*(L<.5?.45:.7));
      float ruis=0.; if(uPluv>.01){ float g=dot(t,vec3(.30,.55,.15)); vec4 sb=texture(uBruit,vec2(dot(vP.xz,vec2(.71,.70))*.43,vP.y*.16)); vec3 r=L<.5?mix(vec3(g)*vec3(.62,.68,.76),t,.22)*.62:L==5.?mix(t*vec3(.66,.36,.34),vec3(g)*vec3(.62,.52,.46)*.7,smoothstep(.50,.74,sb.r*.7+sa.r*.35)):L==3.?mix(vec3(g),t,.30)*vec3(.70,.66,.60)*mix(1.,.62,smoothstep(.45,.75,sb.r)):L==1.?mix(vec3(g),t,.45)*vec3(.62,.55,.50)*.80:L==6.?t*vec3(.42,.40,.38):L==4.?mix(vec3(g),t,.35)*.62:t; // le bois, la tuile et la laque de la même île, délavés par des années de pluie
        ruis=smoothstep(.52,.70,texture(uBruit,vec2(dot(vP.xz,vec2(.71,.70))*.55,vP.y*.045+uTempsM*.018)).r)*smoothstep(.55,.0,abs(n.y))*pres; t=mix(t,r,uPluv); if(L<.5||L==4.||L==1.) t=mix(t,vec3(.040,.066,.018)*(.5+1.1*sa.g),smoothstep(.58,.80,sa.r*.7+sa.g*.25+max(n.y,0.)*.22)*(L<.5?.55:.35)*uPluv); }
      vec3 V=normalize(cameraPosition-vP), H=normalize(V+uSoleil); float mou=.30+.70*uMouille+ruis*.6*uPluv, bas=1.; t*=mix(1.,.80,uOrage)*mix(.5,1.,smoothstep(-.4,.6,vP.y)); t*=mix(1.,.12,vV.w); vec3 ba,bb; biomes(vP.xz,ba,bb); float nei=max(uNeige,smoothstep(.3,.7,ba.x))*smoothstep(.35,.7,n.y); t=mix(t,vec3(.86,.91,.98),nei);
      float so=soleilVu(vP,n), nl=max(dot(m,uSoleil),0.); vec3 am=ambiance(m), la=lueurs(vP,m);
      vec3 col=t*(jourSoleil()*nl*so*1.15+am*1.25*ao+la*(.3+.7*ao));
      float nv=max(dot(m,V),0.), fr=pow(1.-nv,4.), li=(L<.5||L==5.||L==6.)?1.:L==4.?.4:.22; vec3 R=reflect(-V,m); vec3 en=ciel(vec3(R.x,abs(R.y),R.z)); if(L==6.) en*=vec3(1.5,1.0,.5);
      float rg=clamp(mix(.72,.24,mou*li)+(sa.r-.5)*.35,.18,.95); col+=(jourSoleil()*reflet(m,V,rg)*tranche(nv,.06,rg)*4.*so+en*(fr*.62+(L==6.?.22:.035))*ao+la*(fr*.55+.05))*mou*li;
      if(L==2.||L==7.){
        float vac=.88+.12*sin(uTempsM*(5.+vV.x*4.)+vV.x*90.), al=vE*smoothstep(0.,.35,vE-vV.w*.55)*vac; vec3 ch=mix(vec3(1.,.47,.15),vec3(1.,.66,.33),vV.y);
        float pa=smoothstep(.30,.62,lu);
        #if MODE==0
          float id=floor(vU.x)+floor(vP.y/4.4)*7.+vV.x*53.+floor(dot(n.xz,vec2(3.,7.))); ch*=mix(.30,1.,step(.20,hz(id)));
          if(L==2.&&dc<260.&&uSimple<.5){ vec2 w=vec2(fract(vU.x),u.y); float px=.5+.26*sin(uTempsM*.23*(hz(id+2.)+.4)+hz(id+4.)*40.), po=.012*sin(uTempsM*1.7+id); vec2 e=w-vec2(px,.46+po); // quelqu'un derrière le papier
            float s=min(length(e*vec2(1.,1.15))-.075,max(length((e-vec2(0.,.36))*vec2(1.5,.72))-.20,-(e.y-.06))); ch*=mix(1.,mix(.30,1.,smoothstep(-.012,.05,s)),step(.62,hz(id+9.))); ch*=.72+.5*exp(-dot(w-vec2(.5,.4),w-vec2(.5,.4))*5.); }
        #endif
        col=mix(col,ch*mix(.05,1.,pa)*lu*lu*(L==7.?3.0:2.4),al*mix(.35,1.,pa)); }
      if(vV.w>0.){ vec3 bw=abs(n); bw/=bw.x+bw.y+bw.z; vec4 b1=texture(uBruit,vP.zy*.16)*bw.x+texture(uBruit,vP.xz*.16)*bw.y+texture(uBruit,vP.xy*.16)*bw.z; vec4 b2=texture(uBruit,vP.zy*.61+.3)*bw.x+texture(uBruit,vP.xz*.61+.3)*bw.y+texture(uBruit,vP.xy*.61+.3)*bw.z; float br=smoothstep(.09,.0,abs(b2.r-.5))*smoothstep(.48,.62,b1.r); col+=vec3(2.6,.55,.07)*vV.w*br*(.7+.3*sin(uTempsM*2.+b1.g*20.)); }
      gl_FragColor=vec4(brume(col,vP),1.);
    }`,
});
// ---------- intérieurs ----------
const MEU = { c: { value: null }, n: { value: null } };
// d'une pièce vue de loin par la porte, les grands morceaux suffisent : les murs, le sol, les meubles, pas les bols
const gros = g => { if (g.gros) return g.gros; const p = g.attributes.position.array, ix = g.index.array, l = []; let S = 0; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2], s = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u); S += s; l.push([s, i]); } l.sort((a, b) => b[0] - a[0]); const o = []; let s = 0; for (const [a, i] of l) { if (s > S * .92) break; s += a; o.push(ix[i], ix[i + 1], ix[i + 2]); } return g.gros = new THREE.BufferAttribute(new Uint16Array(o), 1); };
const lirePiece = d => { const g = new THREE.BufferGeometry, p = Float32Array.from(new Int16Array(oct(d.p)), v => v / 32767 * d.e); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(oct(d.n)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Int16Array(oct(d.u)), 2)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(oct(d.c)), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(oct(d.i)), 1)); return g; };
const matPiece = () => matiere({ uniforms: { uMeC: MEU.c, uMeN: MEU.n }, // aC : matière, creux, jour venu des fenêtres, lumière des lanternes
  vert: /* glsl */`
    attribute vec4 aC, aVar; varying vec3 vP,vN; varying vec2 vU; varying vec4 vC,vV;
    void main(){ vec4 q=vec4(position,1.); q.y*=min(1.,aVar.z); vec4 p=instanceMatrix*q; vP=p.xyz; vN=mat3(instanceMatrix)*normal; vC=vec4(aC.x,aC.yzw/255.); vU=aC.x>19.?uv/32767.:uv/2048.; vV=aVar; gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`
    uniform sampler2D uMeC,uMeN; varying vec3 vP,vN; varying vec2 vU; varying vec4 vC,vV;
    void main(){ float g=grain(gl_FragCoord.xy), dc=distance(vP,cameraPosition); if(dc<.35+.5*g||ouvrirVue(vP,grain(gl_FragCoord.xy+7.),vV.x,vC.x>19.5?-1.:0.)) discard;
      float L=floor(vC.x+.5); vec3 t,q; vec2 u=vU; if(L>19.){ t=texture(uMeC,u).rgb; q=texture(uMeN,u).xyz; } else { if(L==2.||L==3.) u.y=1.-u.y; t=texture(uMatC,vec3(u,L)).rgb; q=texture(uMatN,vec3(u,L)).xyz; } float lu=dot(t,vec3(.33)); t*=t;
      vec3 n=normalize(vN),T,B; repere(vP,u,n,T,B); n=normalize(n+(T*(q.x*2.-1.)+B*(q.y*2.-1.))*(L>19.?.9:1.)); t*=mix(1.,.12,vV.w); if(L==5.) t*=mix(vec3(1.),vec3(.50,.42,.44),uPluv);
      vec3 V=normalize(cameraPosition-vP); float so=soleilVu(vP,normalize(vN)), nl=max(dot(n,uSoleil),0.), jour=1.-uNuit, li=L>19.?.35:L==5.||L==6.?1.:L==1.?.45:.08;
      float vac=.93+.07*sin(uTempsM*7.+vV.x*90.)*sin(uTempsM*4.3+vV.y*50.); vec3 lampe=vec3(1.,.56,.25)*vC.w*mix(4.6,4.2,jour)*vac*(1.-vV.w);
      vec3 ciel_=(ambiance(vec3(n.x,.6,n.z))*2.4+jourSoleil()*.30)*(vC.z+.05*vC.y); // le jour entre par la porte et le papier des fenêtres
      vec3 col=t*(jourSoleil()*nl*so*1.1+ciel_+lampe+lueurs(vP,n)*(.4+.6*vC.y));
      float nv=max(dot(n,V),0.), fr=.04+.96*pow(1.-nv,5.); vec3 R=reflect(-V,n); col+=(lampe*(.35+.65*smoothstep(-.2,.8,R.y))+ciel_)*fr*li*(L==6.?2.:.8);
      if(L==2.) col=t*(jourSoleil()*.30+ambiance(vec3(0.,1.,0.))*.95)*(.75+.5*lu)+t*lampe*.6;
      if(L==7.) col=mix(vec3(1.,.47,.15),vec3(1.,.66,.33),vV.y)*lu*lu*2.6*vac*(1.-vV.w);
      gl_FragColor=vec4(brume(col,vP),1.); }` });
// ---------- plantes ----------
const lirePlante = d => { const g = new THREE.BufferGeometry, p = Float32Array.from(new Int16Array(oct(d.p)), v => v / 32767 * d.e); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(oct(d.n)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(oct(d.u)), 2)); g.setAttribute('aF', new THREE.BufferAttribute(new Uint8Array(oct(d.f)), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(oct(d.i)), 1)); return g; };
export const RAM = { c: { value: null }, n: { value: null } }, FONDU = 10;
const matPlante = (bande, sol) => matiere({ // bande : [apparaît, disparaît] en mètres
  uniforms: { uRamC: RAM.c, uRamN: RAM.n, uBande: bande, uSouffle: HERBE.uSouffle }, side: THREE.DoubleSide, alphaToCoverage: true, defines: sol ? { SOL: 1 } : {},
  vert: /* glsl */`
    attribute vec3 aF; attribute vec3 aVar; varying vec3 vP,vN,vF,vL; varying vec2 vU,vV; varying float vG,vD,vB; varying vec2 vT; uniform vec4 uSouffle[4];
    void main(){ vec3 org=instanceMatrix[3].xyz; vec4 p=vec4(position,1.); float hy=max(position.y,0.);
      #ifdef SOL
        float loin=distance(org,cameraPosition); p.xyz*=smoothstep(150.,105.,loin);
      #endif
      p=instanceMatrix*p; float v=uTempsM*(.9+uOrage*.8), raf=.55+.45*sin(uTempsM*.5+org.x*.011+org.z*.008);
      vec3 ve=vec3(sin(v+org.x*.03+hy*.12),0.,cos(v*.8+org.z*.03))*hy*(.026+.034*uOrage)*raf*(.6+hy*.055); // le tronc plie, les rameaux frémissent
      ve+=aF.x*vec3(sin(v*2.6+p.x*.7+p.y*.9+aF.z*6.),sin(v*3.1+p.z*.9)*.5,cos(v*2.3+p.z*.7+aF.z*5.))*(.085+.10*uOrage)*raf;
      { float ra=texture(uBruit,org.xz*.0021-uTempsM*vec2(.011,.006)).r; float rk=smoothstep(.45,.75,ra)*(1.+uOrage*1.6); ve+=vec3(.8,0.,.45)*hy*hy*.0062*rk*(.75+.25*sin(uTempsM*2.3+org.x*.05)); ve+=aF.x*vec3(sin(p.x*2.+uTempsM*9.+aF.z*6.),sin(p.y*2.2+uTempsM*11.)*.6,cos(p.z*2.+uTempsM*8.))*.10*rk; vec2 br=brise(org.xz); float bl=length(br); if(bl>.01){ ve+=vec3(br.x,-bl*.16,br.y)*hy*(.045+.013*hy); ve+=aF.x*vec3(sin(p.x*3.+uTempsM*23.),sin(p.y*3.+uTempsM*27.),cos(p.z*3.+uTempsM*21.))*min(bl,2.)*.17; } } // rafales, puis le vent des sorts
      for(int i=0;i<4;i++){ vec4 w=uSouffle[i]; if(w.w<=0.) continue; vec2 q=org.xz-w.xy; float l=length(q)+.1; float f=exp(-pow((l-w.z)/(5.+w.z*.2),2.))*w.w; ve+=vec3(q.x/l,-.12,q.y/l)*f*hy*(.085+.012*hy); ve+=aF.x*vec3(sin(p.x*3.+uTempsM*31.),sin(p.y*3.+uTempsM*37.),cos(p.z*3.+uTempsM*29.))*f*.22; } // le souffle d'une explosion
      vec4 tr=textureLod(uTrace,org.xz/MONDE+.5,0.); vT=vec2(smoothstep(.15,.6,tr.g),smoothstep(.35,.72,tr.r)*.8); vB=aVar.z>0.&&aVar.z<2.?aVar.z<1.?smoothstep(0.,.08,aVar.z):2.-aVar.z:0.; vT.y=max(vT.y,aVar.z<2.?min(aVar.z,1.):3.-aVar.z); ve*=1.-vT.x*.92;
      #ifdef SOL
        ve*=2.2;
      #endif
      p.xyz+=ve; vP=p.xyz; vL=(instanceMatrix*vec4(position,1.)).xyz-org; vN=normalize(mat3(instanceMatrix)*normal); vU=uv; vF=aF; vV=aVar.xy; vD=distance(org,cameraPosition); vG=length(mat3(instanceMatrix)[0]); gl_Position=projectionMatrix*viewMatrix*p; }`,
  ombre: `varying vec2 vU; uniform sampler2D uRamN; void main(){ if(vU.x>=0.&&texture(uRamN,vU).b<.42) discard; gl_FragColor=vec4(1.); }`,
  frag: /* glsl */`
    uniform sampler2D uRamC,uRamN; uniform vec2 uBande; varying vec3 vP,vN,vF,vL; varying vec2 vU,vV; varying float vG,vD,vB; varying vec2 vT;
    void main(){ float a=1., g=grain(gl_FragCoord.xy), usee=1.; if(distance(vP,cameraPosition)<4.*g+1.2) discard; if(vD<uBande.x-${FONDU}.*g||vD>uBande.y-${FONDU}.*g) discard;
      vec3 t, n=normalize(vN), T, B; float fe=step(0.,vU.x), rug=.06; 
      if(fe<.5&&vU.x<-50.){ vec2 e=vec2(.62,.34); float w=smoothstep(.36,.64,abs(n.x)/(abs(n.x)+abs(n.z)+.001)); vec3 u1=vec3(vL.xy*e,13.), u2=vec3(vL.zy*e+.37,13.); t=mix(texture(uMatC,u1).rgb,texture(uMatC,u2).rgb,w); vec3 q=mix(texture(uMatN,u1).xyz,texture(uMatN,u2).xyz,w); t*=t*q.z*2.9; n=normalize(n+(mix(vec3(1.,0.,0.),vec3(0.,0.,1.),w)*(q.x*2.-1.)+vec3(0.,1.,0.)*(q.y*2.-1.))*1.0); float mo=smoothstep(.1,.6,n.y+vV.y*.5-.2+smoothstep(1.6,.0,vL.y)*.35); t=mix(t,vec3(.055,.085,.030),mo*.6); }
      else if(fe<.5){ repere(vP,vU,n,T,B); vec2 u=vU*vec2(-1.,1.); t=texture(uMatC,vec3(u,13.)).rgb; vec3 q=texture(uMatN,vec3(u,13.)).xyz; t*=t*q.z*1.3; n=normalize(n+(T*(1.-2.*q.x)+B*(q.y*2.-1.))*.9); float mo=smoothstep(.1,.6,n.y+vV.y*.5-.2); t=mix(t,vec3(.055,.085,.030),mo*.6); }
      else { repere(vP,vU,n,T,B); vec3 q=texture(uRamN,vU).xyz; float w=max(fwidth(q.z),.0001); a=clamp((q.z-.42)/w+.5,0.,1.); if(a<.12) discard; t=texture(uRamC,vU).rgb; t*=t;
        n=normalize(n+(T*(q.x*2.-1.)-B*(q.y*2.-1.))*.55); if(vU.x<.5&&vU.y<.25){ t=mix(vec3(dot(t,vec3(.4))),t,1.22)*mix(vec3(1.15,.80,.92),vec3(1.32,1.10,1.12),vV.y)*(.88+.34*vF.z); } else t*=mix(vec3(.72,.88,.80),vec3(1.38,1.20,.72),vV.y*.6+vF.z*.4)*1.25; rug=.13; }
      if(uPluv>.01){ float lu=dot(t,vec3(.30,.55,.15)); vec3 r=fe<.5?mix(vec3(lu),t,.5)*vec3(.62,.58,.54):vU.x<.5&&vU.y<.25?mix(vec3(lu*lu*.7+lu*.60)*vec3(1.75,.10,.05),vec3(lu)*vec3(1.30,.20,.05),vV.y)*(.72+.5*vF.z):mix(vec3(lu)*vec3(.52,.72,.42),t*vec3(.52,.60,.46),.35)*(.70+.5*vF.z); t=mix(t,r,uPluv); } // cèdres sombres, érables rouges
      if(vT.x>.01){ float gg=texture(uBruit,vP.xz*.13+vP.y*.09).g; t=mix(t,mix(vec3(.24,.46,.62),vec3(.80,.90,.98),smoothstep(-.2,.7,n.y)*.6+gg*.5),vT.x*.88); rug=mix(rug,.7,vT.x); }
      if(vT.y>.01){ usee=vF.z*.5+texture(uBruit,vU*5.+vF.z*7.).g*.36+texture(uBruit,vU*17.).r*.24; if(fe>.5&&usee<vT.y*1.15-.02) discard; t=mix(t,vec3(.030,.022,.016),fe>.5?smoothstep(.34,.04,usee-vT.y*1.15):smoothstep(0.,.5,vT.y)*.92); }
      vec3 V=normalize(cameraPosition-vP); float so=soleilVu(vP,n*.8), nl=dot(n,uSoleil), dv=max(dot(-V,uSoleil),0.);
      float li=mix(max(nl,0.),max(nl*.62+.38,0.),fe), tr=fe*(pow(dv,3.)*1.5+.12);
      #ifdef SOL
        float ao=mix(.35,1.,vF.y*clamp((vP.y-0.)*0.+1.-abs(vU.y-.5)*0.,0.,1.));
      #else
        float ao=vF.y;
      #endif
      vec3 c=t*(jourSoleil()*(li+tr)*so*.80+ambiance(n)*mix(vec3(1.),vec3(1.75,1.05,.95),fe*step(vU.x,.5)*step(vU.y,.25)*(1.-uPluv))*1.10*ao+lueurs(vP,n)*(.35+.65*ao)); vec3 ba,bb; biomes(vP.xz,ba,bb); float nei=max(uNeige,ba.x)*smoothstep(.1,.6,n.y)*fe; t=t; c=mix(c,vec3(.8,.86,.95)*(jourSoleil()*so*.4+ambiance(n)),nei*.8);
      c+=jourSoleil()*pow(max(dot(n,normalize(V+uSoleil)),0.),22.)*so*rug*(1.+uOrage)*step(0.,nl)*ao;
      c+=ambiance(vec3(0.,1.,0.))*pow(1.-abs(dot(n,V)),4.)*.05*uMouille*uPluv*ao;
      if(vB>.01){ vec4 b1=texture(uBruit,vec2(atan(vN.x,vN.z)*.09,vP.y*.045)), b2=texture(uBruit,vec2(atan(vN.x,vN.z)*.03,vP.y*.02-uTempsM*.01)); float ve=smoothstep(.085,.0,abs(b1.r-.5))*smoothstep(.42,.62,b2.r); c+=vec3(3.4,.80,.10)*vB*(fe<.5?ve*(.6+.4*sin(uTempsM*3.+vP.y*2.)):smoothstep(.075,.0,usee-vT.y*1.15+.02)*(.7+.3*sin(uTempsM*9.+vF.z*40.))*1.1); } // braises dans l'écorce, feuilles qui rougeoient avant de tomber
      gl_FragColor=vec4(brume(c,vP),a); }` });
export const HABIT = { f: null, debut() {}, fin() {} }; // le style « chemin de pluie » (pluie.js) dessine à notre place les arbres proches
class Semis { // une essence : trois lots (proche, moyen, loin) refaits au fil du vol
  constructor(scene, liste, geos, seuils, nom) {
    this.l = liste; this.s = seuils; this.nom = nom; const [S0, S1] = seuils, b = [[-99, S0], [S0, S1], [S1, 1e6]], n = liste.length;
    const lot = (k, cap, masque, bande) => { const g = new THREE.BufferGeometry, G = geos[k]; g.index = G.index; for (const a in G.attributes) g.setAttribute(a, G.attributes[a]); const v = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); g.setAttribute('aVar', v); v.setUsage(THREE.DynamicDrawUsage);
      const m = ombreur(new THREE.InstancedMesh(g, matPlante({ value: new THREE.Vector2(...bande) }), cap), masque); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.name = nom; m.renderOrder = .5; m.matrixAutoUpdate = false; scene.add(m); return { m, v, k: 0, cap }; };
    this.lots = [lot(0, Math.min(n, 60), VUE, b[0]), lot(1, n, 1, b[1]), lot(2, n, 1, b[2]), lot(1, Math.min(n, 60), REFL, [-99, 1e6]), lot(1, Math.min(n, 130), OMB_A | OMB_B, [-99, 1e6]), lot(2, n, OMB_B, [-99, 1e6])];
  }
  maj(c, ombres) { const [S0, S1] = this.s, L = this.lots; for (let i = 0; i < (ombres ? 6 : 4); i++) L[i].k = 0;
    const met = (o, q) => { if (o.k >= o.cap) return; o.m.instanceMatrix.array.set(q.m, o.k * 16); o.v.array[o.k * 3] = q.a; o.v.array[o.k * 3 + 1] = q.b; o.v.array[o.k++ * 3 + 2] = q.feu || 0; };
    for (const q of this.l) { if (q.mort) continue; const d = hy3(q.x - c.x, q.y - c.y, q.z - c.z); if (ombres && d < Math.min(350, PORTEE.max)) met(L[d < 62 ? 4 : 5], q); if (d > Math.min(640, PORTEE.max)) continue; const r = 6 + 7 * q.s, vu = dansVue(q.x, q.y, q.z, r), re = d < 420 && dansReflet(q.x, q.y, q.z, r); if (!vu && !re) continue; if (HABIT.f && !q.feu && HABIT.f(q, d, this.esp)) { if (re && d < S0 - FONDU) met(L[3], q); continue; }
      if (d < S0 + 6) { if (vu) met(L[0], q); if (re && d < S0 - FONDU) met(L[3], q); } if (d > S0 - FONDU - 6 && d < S1 + 6) met(L[1], q); if (d > S1 - FONDU - 6) met(L[2], q); }
    for (let i = 0; i < (ombres ? 6 : 4); i++) { const o = L[i]; o.m.count = o.k; o.m.visible = o.k > 0; if (o.k) { for (const a of [o.m.instanceMatrix, o.v]) { a.clearUpdateRanges(); a.addUpdateRange(0, o.k * a.itemSize); a.needsUpdate = true; } } } }
}

// ---------- bâtis ----------
export const RAYON = { maison: 7, auberge: 9, tourelle: 6, pagode: 11, temple: 14, torii: 9, toro: 1.2, barque: 4, brasier: 6, cloture: 2.3, table: 2.2, guirlande: 4.4, banniere: 1.2, foyer: 2, pantin: 1, stele: 1.9, puits: 1.7, etal: 2.3 }, HAUT = { maison: 10, auberge: 16, tourelle: 20, pagode: 46, temple: 18, torii: 27, toro: 4, barque: 3, brasier: 9, cloture: 1.4, table: 2, guirlande: 4, banniere: 6, foyer: 1, pantin: 2.3, stele: 1.2, puits: 3.4, etal: 3.1 };
const OCC = { ...OCC0, ...OCC2 }, PIECE_LUE = new Map; export const BASE = t => COLLECTION[t]?.[0] ?? t; for (const t in COLLECTION) { RAYON[t] = COLLECTION[t][1]; HAUT[t] = COLLECTION[t][2]; }
export const batis = [], arbres = [], gravats = []; let scene, matB, matBarque, matI = null, lots = {}, O = new THREE.Object3D, mauvais = true; const PTS = new THREE.Vector3;
export const evts = { ruine: null, arbre: null, feu: null, abri: false }; // abri : on est à la base, rien ne se casse (refuge.js)
class Lot { // une pièce : version détaillée de près, simple au loin
  constructor(t) { this.t = t; const G = [1, 0].map(f => { const g = PIECES[t](f).geo(), n = g.attributes.position.count, k = OCC[t + f] && new Uint8Array(oct(OCC[t + f])), a = k && k.length === n ? k : new Uint8Array(n).fill(255); g.setAttribute('aAO', new THREE.BufferAttribute(a, 1, true)); return g; }); this.g0 = G[1]; this.cap = t === 'toro' ? 130 : COLLECTION[t] ? 40 : 72; this.pres = DEDANS[t] ? 42 : 62; const mt = t === 'barque' ? matBarque : matB;
    const fin = G[1].clone ? new THREE.BufferGeometry : null, leg = ALLEGE.bati[t]; for (const a in G[1].attributes) fin.setAttribute(a, G[1].attributes[a]); fin.index = leg ? new THREE.BufferAttribute(new Uint16Array(oct(leg)), 1) : G[1].index;
    this.m = [G[0], G[1], fin, G[1], fin].map((g0, f) => { const g = new THREE.BufferGeometry; g.index = g0.index; for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); const v = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); g.setAttribute('aVar', v); const m = new THREE.InstancedMesh(g, mt, this.cap); m.count = 0; m.frustumCulled = false; m.name = 'bati'; m.renderOrder = .2; m.matrixAutoUpdate = false; scene.add(ombreur(m, f < 3 ? VUE : REFL)); m.userData.v = v; return m; }); // vue : détaillée, simple, silhouette ; reflet : simple, silhouette
    this.o = [G[1], G[1]].map((g0, f) => { const g = new THREE.BufferGeometry; g.index = g0.index; for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); const v = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); g.setAttribute('aVar', v); const m = new THREE.InstancedMesh(g, mt, this.cap); m.count = 0; m.frustumCulled = false; m.name = 'bati-ombre'; m.matrixAutoUpdate = false; scene.add(ombreur(m, f ? OMB_B : OMB_A)); m.userData.v = v; return m; }); // ombres : la version simple suffit
    if (DEDANS[t]) { let g0 = PIECE_LUE.get(DEDANS[t]); if (!g0) PIECE_LUE.set(DEDANS[t], g0 = lirePiece(DEDANS[t])); const g = new THREE.BufferGeometry; g.index = g0.index; for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); g.setAttribute('aVar', this.m[0].userData.v); const m = new THREE.InstancedMesh(g, matI ||= matPiece(), 1); m.instanceMatrix = this.m[0].instanceMatrix; m.count = 0; m.frustumCulled = false; m.name = 'dedans'; m.matrixAutoUpdate = false; scene.add(ombreur(m, VUE)); this.d = m; { const h = new THREE.BufferGeometry; h.index = gros(g0); for (const a in g0.attributes) h.setAttribute(a, g0.attributes[a]); const v = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); h.setAttribute('aVar', v); const m = new THREE.InstancedMesh(h, matI, this.cap); m.count = 0; m.frustumCulled = false; m.name = 'dedans'; m.matrixAutoUpdate = false; m.userData.v = v; scene.add(ombreur(m, VUE)); this.dl = m; } } } // même place que la façade détaillée
  maj(cam, ombres) { let nd = 0, nl = 0; /* les maisons dont on voit la porte passent en tête : elles seules montrent leur intérieur */ const n = [0, 0, 0, 0, 0], k = [0, 0], loin = Math.min(this.t === 'toro' ? 260 : 620, PORTEE.max + 12); const met = (m, i, b) => { m.setMatrixAt(i, O.matrix); m.userData.v.setXYZW(i, b.a, b.b, b.pousse, b.brule || 0); };
    for (const b of parType(this.t)) { if (b.mort || b.sous && U.uSous.value < .5) continue; const e = hy3(b.x - cam.x, b.y - cam.y, b.z - cam.z), f = e < this.pres ? 0 : e < 230 ? 1 : 2, fr = e < 75 ? 3 : 4, ym = b.y + b.h * .5, rm = hy2(b.r * 1.5, b.h * .5) + 4, vu = e < loin && n[f] < this.cap && dansVue(b.x, ym, b.z, rm), re = e < 420 && e < loin && n[fr] < this.cap && dansReflet(b.x, ym, b.z, rm), oa = ombres && e < 66 + b.r && k[0] < this.cap, ob = ombres && e < Math.min(this.t === 'toro' ? 110 : 350, PORTEE.max) && k[1] < this.cap; if (!vu && !re && !oa && !ob) continue;
      O.position.set(b.x, b.y, b.z); if (b.px !== undefined) O.rotation.set(b.px, b.ry, b.pz, 'YXZ'); else O.rotation.set(0, b.ry, 0, 'XYZ'); O.scale.setScalar(b.s); O.updateMatrix(); if (vu) { let i = n[f]++; if (!f && this.d && (e < 20 || (cam.x - b.x) * Math.sin(b.ry) + (cam.z - b.z) * Math.cos(b.ry) > e * .15) && dansVue(b.x, b.y + 1.6, b.z, b.r * 1.2 + 1)) if (e > 24) met(this.dl, nl++, b); else { const M = this.m[0].instanceMatrix.array, v = this.m[0].userData.v.array; if (nd < i) { M.copyWithin(i * 16, nd * 16, nd * 16 + 16); v.copyWithin(i * 4, nd * 4, nd * 4 + 4); } i = nd++; } met(this.m[f], i, b); } if (re) met(this.m[fr], n[fr]++, b); if (oa) met(this.o[0], k[0]++, b); if (ob) met(this.o[1], k[1]++, b); }
    const fin = (L, n) => L.forEach((m, f) => { m.count = n[f]; m.visible = n[f] > 0; if (n[f]) for (const a of [m.instanceMatrix, m.userData.v]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[f] * a.itemSize); a.needsUpdate = true; } }); fin(this.m, n); if (ombres) fin(this.o, k); if (this.d) { this.d.count = nd; this.d.visible = nd > 0; fin([this.dl], [nl]); } }
}
const rouge = () => { for (;;) { const a = Math.random(), k = Math.sin((a * 7.1 + .3) * 91.17) * 437.585; if (k - Math.floor(k) < .6) return a; } }; // les villages de l'île gardent leur laque rouge
const types = new Map, RIEN = []; let nbT = -1, derT = null; const parType = t => { if (batis.length !== nbT || batis[nbT - 1] !== derT) { nbT = batis.length; derT = batis[nbT - 1]; types.clear(); for (const b of batis) { const l = types.get(b.t); if (l) l.push(b); else types.set(b.t, [b]); } } return types.get(t) || RIEN; }; // rangés par modèle : sinon chaque modèle relit tous les bâtiments
export function batir(t, x, y, z, ry, s, pousse = 0) { if (!lots[t]) lots[t] = new Lot(t); if (batis.length >= 900) return null; const b = { t, x, y, z, ry, s, a: pousse ? Math.random() : rouge(), b: Math.random(), pousse: pousse ? .02 : 1, sous: y + HAUT[t] * s < -1, r: RAYON[t] * s, h: HAUT[t] * s, vie: t === 'toro' ? 10 : t === 'etal' || t === 'puits' ? 60 : /pagode|temple/.test(BASE(t)) ? 520 : 300, neuf: !!pousse }; batis.push(b); mauvais = true; return b; }
export const oter = q => { if (q.mort) return; q.mort = true; const L = q.esp !== undefined ? arbres : batis, i = L.indexOf(q); if (i >= 0) L.splice(i, 1); mauvais = foretSale = true; }; // sans bruit ni gravats : un lieu qu'on replie
export const modeleArbre = esp => semis.find(l => l.esp === esp).lots[1].m.geometry; // pour montrer où un arbre sera planté
export const modele = t => { if (!lots[t]) lots[t] = new Lot(t); return { g: lots[t].m[1].geometry, mat: matB }; };
const eclats = {}; // la pièce brisée en morceaux, poutre par poutre
function briser(t) { if (eclats[t]) return eclats[t]; const g = lots[t].g0, P = g.attributes.position.array, I = g.index.array, n = P.length / 3, p = Int32Array.from({ length: n }, (_, i) => i), rac = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = rac(I[i]); p[rac(I[i + 1])] = a; p[rac(I[i + 2])] = a; }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], P[i * 3 + c]); hi[c] = Math.max(hi[c], P[i * 3 + c]); } lo[1] = Math.max(lo[1], -1);
  const NB = t === 'toro' ? 3 : BASE(t) === 'pagode' ? 26 : 20, r = graine(8), gr = Array.from({ length: NB }, () => ({ c: lo.map((l, i) => mel(l, hi[i], .12 + .76 * r())), t: [] })); for (let i = 0; i < I.length; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += P[I[i + k] * 3] / 3; y += P[I[i + k] * 3 + 1] / 3; z += P[I[i + k] * 3 + 2] / 3; } let b = 0, m = 1e9; gr.forEach((q, k) => { const d = (q.c[0] - x) ** 2 + (q.c[1] - y) ** 2 + (q.c[2] - z) ** 2; if (d < m) { m = d; b = k; } }); gr[b].t.push(I[i], I[i + 1], I[i + 2]); }
  return eclats[t] = gr.filter(q => q.t.length).map(q => { const vu = new Map, ix = [], o = { position: [], normal: [], aUV: [], aAO: [] }, c = [0, 0, 0]; let nb = 0; for (const i of q.t) { if (!vu.has(i)) { vu.set(i, nb++); for (const a in o) { const A = g.attributes[a]; for (let k = 0; k < A.itemSize; k++) o[a].push(A.array[i * A.itemSize + k]); } for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k]; } ix.push(vu.get(i)); } for (let k = 0; k < 3; k++) c[k] /= nb; let R = 0; for (let i = 0; i < nb; i++) { let d = 0; for (let k = 0; k < 3; k++) { o.position[i * 3 + k] -= c[k]; d += o.position[i * 3 + k] ** 2; } R = Math.max(R, d); }
    const h = new THREE.BufferGeometry; h.setAttribute('position', new THREE.Float32BufferAttribute(o.position, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(o.normal, 3)); h.setAttribute('aUV', new THREE.Float32BufferAttribute(o.aUV, 3)); h.setAttribute('aAO', new THREE.BufferAttribute(new Uint8Array(o.aAO), 1, true)); h.setIndex(ix); const d = [0, 1, 2].map(k => { const l = []; for (let i = 0; i < nb; i++) l.push(Math.abs(o.position[i * 3 + k])); l.sort((a, b) => a - b); return l[nb * .72 | 0]; }); /* le gros du morceau, sans ce qui dépasse : sinon un poteau le tient debout */ return { g: h, c, d, r: Math.sqrt(R) }; }); }
export function ruiner(b, ox, oy, oz, force = 12, brule = 0) { if (b.mort) return; if (evts.abri) { b.vie = Math.max(b.vie, 300); return; } b.mort = true; mauvais = true; const c = Math.cos(b.ry), s = Math.sin(b.ry); batis.splice(batis.indexOf(b), 1); oterBati(b);
  if (gravats.length < 170) for (const e of briser(b.t)) { const g = new THREE.BufferGeometry; g.index = e.g.index; for (const a in e.g.attributes) g.setAttribute(a, e.g.attributes[a]); g.setAttribute('aVar', new THREE.InstancedBufferAttribute(new Float32Array([b.a, b.b, 1, brule]), 4)); const m = ombreur(new THREE.InstancedMesh(g, matB, 1), 1 | OMB_A | OMB_B); m.frustumCulled = false; m.name = 'gravat'; m.matrixAutoUpdate = false; scene.add(m);
    const x = b.x + (c * e.c[0] + s * e.c[2]) * b.s, y = b.y + e.c[1] * b.s, z = b.z + (-s * e.c[0] + c * e.c[2]) * b.s, dx = x - ox, dy = y - oy + 2, dz = z - oz, d = hy3(dx, dy, dz) + 1, f = force * (.6 + Math.random() * .7) / (1 + d * .06); gravats.push({ m, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(dx / d * f, dy / d * f + 3, dz / d * f), q: new THREE.Quaternion().setFromAxisAngle(PTS.set(0, 1, 0), b.ry), w: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(4), s: b.s, r: Math.min(e.r * b.s * .45, 2), age: 0 }); const q = gravats[gravats.length - 1]; q.b = pan(q, e.d); }
  evts.ruine?.(b); }
const QG = new THREE.Quaternion;
function majGravats(dt) { for (let i = gravats.length - 1; i >= 0; i--) { const g = gravats[i]; g.age += dt; if (g.b?.b) { g.p.copy(g.b.p); g.q.copy(g.b.q); } else if (!g.pose) { g.v.y -= 24 * dt; g.p.addScaledVector(g.v, dt); const w = g.w.length(); if (w > .01) g.q.premultiply(QG.setFromAxisAngle(PTS.copy(g.w).multiplyScalar(1 / w), w * dt)); const d = dens(g.p.x, g.p.y, g.p.z); if (d < g.r) { g.p.y += (g.r - d) * .8; if (g.v.y < 0) g.v.y *= -.22; g.v.x *= .62; g.v.z *= .62; g.w.multiplyScalar(.55); if (g.v.lengthSq() < 1.2 && g.age > 1) g.pose = true; } }
    const k = g.s * Math.min(1, Math.max(0, (9 - g.age) / 1.5)); g.m.matrix.compose(g.p, g.q, PTS.setScalar(Math.max(k, .001))); g.m.instanceMatrix.array.set(g.m.matrix.elements); g.m.instanceMatrix.needsUpdate = true; g.m.matrix.identity(); if (g.age > 9 || g.p.y < -12) { oterObjet(g.b); scene.remove(g.m); g.m.geometry.dispose(); g.m.dispose(); const o = OMB.findIndex(q => q.m === g.m); if (o >= 0) OMB.splice(o, 1); gravats.splice(i, 1); } } }

// ---------- arbres ----------
const semis = [], ESP = ['cerisier', 'pin', 'feuillu']; let chute, chutes = [];
const mat4 = (x, y, z, s, a, p) => { O.position.set(x, y, z); O.rotation.set((p - .5) * .16, a * 6.283, (a - .5) * .16, 'XYZ'); O.scale.set(s, s * (.88 + p * .26), s); O.updateMatrix(); return Float32Array.from(O.matrix.elements); };
export function planter(esp, x, y, z, s, neuf) { const a = Math.random(), b = Math.random(), q = { x, y: y + 5 * s, z, y0: y, s, esp, m: mat4(x, y, z, s, a, b), a: b, b: a, neuf }; const l = semis.filter(l => l.esp === esp), S = l[Math.random() * l.length | 0]; if (neuf && S.l.length >= S.cap) { const i = S.l.findIndex(t => t.mort); if (i < 0) return null; S.l.splice(i, 1); } S.l.push(q); arbres.push(q); foretSale = true; return q; }
let foretSale = true; export const salirForet = () => { foretSale = true; };
export function abattre(q, ox, oz, brule) { if (q.mort || evts.abri) return; q.mort = true; foretSale = true; const i = arbres.indexOf(q); if (i >= 0) { const juste = arbres.length === grArbres.n; arbres.splice(i, 1); if (juste) grArbres.oter(q); } evts.arbre?.(q, brule); if (chutes.length < 22) { const dx = q.x - ox, dz = q.z - oz, l = hy2(dx, dz) || 1; chutes.push({ q, ax: dz / l, az: -dx / l, t: 0, v: .25 }); } }
function majChutes(dt) { const M = new THREE.Matrix4; for (const c of chutes) { c.t += dt; c.v += dt * 2.6; c.a = Math.min(1.45, (c.a || 0) + c.v * dt); } chutes = chutes.filter(c => c.t < 2.3); for (const L of chute) L.k = 0; for (const c of chutes) { const L = chute[c.q.esp]; if (L.k >= 22) continue; const k = c.t > 1.7 ? Math.max(.01, 1 - (c.t - 1.7) / .6) : 1; QG.setFromAxisAngle(PTS.set(c.ax, 0, c.az), c.a); M.compose(PTS.set(c.q.x, c.q.y0, c.q.z), QG, new THREE.Vector3(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.q.x, -c.q.y0, -c.q.z)).multiply(new THREE.Matrix4().fromArray(c.q.m)); L.av.setXYZ(L.k, c.q.a, c.q.b, c.q.feu || 0); L.av.needsUpdate = true; L.m.setMatrixAt(L.k++, M); } for (const L of chute) { L.m.count = L.k; L.m.visible = L.k > 0; L.m.instanceMatrix.needsUpdate = true; } }

// ---------- herbe : des touffes accrochées à la carte des hauteurs, tout se calcule sur la carte graphique ----------
export const HERBE = { uSouffle: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uPied: { value: new THREE.Vector3 } };
function faireHerbe(n, pas, ray, haut, brins, lod) {
  const p = [], ix = [], r = graine(3 + lod); for (let b = 0; b < brins; b++) { const a = r() * 6.283, d = r() * pas * .62, h = .55 + r() * .6, w = [.0135, .040, .0075][lod] * (1 + r() * .7), pl = .30 + r() * .65, k = p.length / 5, seg = lod === 1 ? 1 : 2; for (let i = 0; i <= seg; i++) { const t = i / (seg + (lod ? 0 : 0)); for (const s of i === seg ? [0] : [-1, 1]) p.push(Math.cos(a) * d + s * Math.sin(a) * w, t * h, Math.sin(a) * d - s * Math.cos(a) * w, a, pl); } ix.push(k, k + 1, k + 2); }
  const g = new THREE.InstancedBufferGeometry, b = new THREE.InterleavedBuffer(new Float32Array(p), 5); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('aB', new THREE.InterleavedBufferAttribute(b, 2, 3)); if (lod !== 1) { const jx = []; for (let k = 0; k < p.length / 5; k += 5) jx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); g.setIndex(jx); } else g.setIndex(ix); const demi = n >> 1, dmin = lod === 1 ? 16 : 0, cote = lod === 1 ? 4 : 8;
  // le tapis est coupé en petits carrés (3,7 m, 7 m au loin, 1,8 m à nos pieds) ; on n'envoie que ceux qui sont à l'image
  const carres = []; let total = 0; for (let J = -demi; J < demi; J += cote) for (let I = -demi; I < demi; I += cote) { const l = []; for (let j = J; j < Math.min(J + cote, demi); j++) for (let i = I; i < Math.min(I + cote, demi); i++) { const d = hy2(i * pas, j * pas); if (d <= ray + pas && d >= dmin - pas * 2) l.push(i, j); } if (l.length) { const x = (I + cote / 2) * pas, z = (J + cote / 2) * pas; carres.push({ x, z, d: hy2(x, z), ij: new Int16Array(l) }); total += l.length / 2; } } carres.sort((a, b) => a.d - b.d);
  const aCase = new THREE.InstancedBufferAttribute(new Int16Array(total * 2), 2); aCase.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aCase', aCase); const rc = cote * pas * 1.05 + 1.2, vu = { n: -1, x: 0, y: 0, z: 0 };
  const m = new THREE.Mesh(g, matiere({ uniforms: HERBE, side: THREE.DoubleSide, defines: { PAS: pas.toFixed(3), RAY: ray.toFixed(1), LOD: lod },
    vert: /* glsl */`attribute vec2 aB,aCase; varying vec3 vB,vL; varying vec4 vC,vF; varying float vG; uniform vec4 uSouffle[4]; uniform vec3 uPied;
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec2 k=floor(cameraPosition.xz/PAS)+aCase; float a=hh(k), b=hh(k+7.3); vec2 o=(k+vec2(a,b))*PAS; float d=distance(o,cameraPosition.xz);
        vec2 u=o/MONDE+.5; vec4 et=textureLod(uEtat,u,0.); float e=1.5/MONDE, h=textureLod(uMap,u,0.).r, hx=textureLod(uMap,u+vec2(e,0.),0.).r-textureLod(uMap,u-vec2(e,0.),0.).r, hz=textureLod(uMap,u+vec2(0.,e),0.).r-textureLod(uMap,u-vec2(0.,e),0.).r; vec3 n=normalize(vec3(-hx,3.,-hz));
        vec3 b1,b2; biomes(o+(vec2(a,b)-.5)*24.,b1,b2); float mo=texture(uBruit,o*.017).r, dens=smoothstep(.36,.60,mo+.15), houle=texture(uBruit,o*.083+.3).g, cult=step(.5,et.g); float vit=step(.5,et.a)*step(et.r,.42)*step(et.b,.45)*step(a*.98,smoothstep(.70,.86,n.y))*step(1.0+a*.9,h)*(1.-uNeige*.7)*step(b*.98,mix(.72,1.,dens)*(1.-b1.y*.93)*(1.-b1.z)*(1.-b1.x*.75)*(1.-b2.z*.5));
        #if LOD==1
          vit*=smoothstep(16.,25.,d);
        #endif
        { vec2 q=o-uPieceR.xy; q=vec2(uPieceR.z*q.x-uPieceR.w*q.y,uPieceR.w*q.x+uPieceR.z*q.y); vit*=step(1.,max(abs(q.x)/max(uPiece.z,.01),abs(q.y)/max(uPiece.w,.01))); } // pas d'herbe à travers le plancher
        vec4 tr=textureLod(uTrace,u+.5/1024.,0.), ee=textureLod(uEau,u+.5/1024.,0.); float pe=ee.x+ee.y-h; vit*=(1.-smoothstep(.16,.42,tr.r+(b-.5)*.2))*(1.-smoothstep(.35,.9,pe)); vG=smoothstep(.15,.5,tr.g); float cour=smoothstep(.02,.35,pe);
        float t=position.y, s=vit*(1.-smoothstep(RAY*.72,RAY,d))*${haut.toFixed(2)}*(.55+.75*a)*mix(.50,1.45,smoothstep(.30,.68,houle))*mix(.80,1.20,dens)*mix(1.,2.1,cult)*mix(.40,1.,smoothstep(.5,2.2,d)); if(s<.02||h<cameraPosition.y-60.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        vec3 p=position*vec3(1.,s,1.); float raf=smoothstep(.40,.72,texture(uBruit,o*.0062-uTempsM*vec2(.034,.019)).r); vec2 ve=vec2(sin(uTempsM*1.7+o.x*.32+o.y*.21),cos(uTempsM*1.3+o.y*.30))*(.10+.22*uOrage)+(vec2(.62,.36)+vec2(sin(uTempsM*9.+o.x*2.),cos(uTempsM*8.+o.y*2.))*.10)*raf*(.75+uOrage)*(1.-vG)+vec2(cos(aB.x),sin(aB.x))*aB.y*.55; ve+=clamp(ee.zw,-3.,3.)*.55*cour;
        for(int i=0;i<4;i++){ vec4 w=uSouffle[i]; if(w.w<=0.) continue; vec2 q=o-w.xy; float l=length(q)+.1; ve+=q/l*exp(-pow((l-w.z)/(2.+w.z*.12),2.))*w.w; }
        ve+=brise(o)*1.15; vec2 q=o-uPied.xz; float l=length(q)+.05; ve+=q/l*smoothstep(1.1,.2,l)*1.4*step(abs(h-uPied.y),1.5);
        p.xz+=ve*t*t*s; p.y-=dot(ve,ve)*t*t*s*.22; p+=vec3(o.x,h-.05-(1.-n.y)*.3,o.y); p.y+=dot(position.xz,vec2(-n.x,-n.z))/n.y; vB=vec3(b1.x,b2.x,b2.y); vec3 N=normalize(n+vec3(ve.x,0.,ve.y)*.30*t+vec3(sin(aB.x),0.,-cos(aB.x))*.22), V=normalize(cameraPosition-p); float so=soleilSom(p+vec3(0.,.22,0.)), nl=max(dot(N,uSoleil),0.), tv=pow(max(dot(-V,uSoleil),0.),4.)*1.5+.25; vL=jourSoleil()*(nl*.8+tv*t)*so*1.15+ambiance(N)*(.48+.80*t)*1.15+lueurs(p,N)*(.3+.7*t); vF=brumeV(p); /* lumière et brume : par sommet */ vC=vec4(t,b,mo,cult+step(.90,a)*step(.2,et.g)*(1.-cult)*2.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    frag: /* glsl */`varying vec3 vB,vL; varying vec4 vC,vF; varying float vG; void main(){ float t=vC.x; vec3 c=mix(vec3(.070,.120,.026),mix(vec3(.165,.285,.050),vec3(.31,.33,.10),smoothstep(.42,.70,vC.z)*.65+vC.y*.28),t*.85+.10); c=mix(c,mix(vec3(.10,.075,.02),vec3(.72,.52,.13),t),step(.5,vC.w)*step(vC.w,1.5)); if(vC.w>1.5&&t>.72) c=vC.y<.33?vec3(.85,.80,.92):vC.y<.66?vec3(.95,.62,.08):vec3(.62,.16,.55);
      c=mix(c,c*vec3(1.0,.72,2.3)+vec3(.02,0.,.06)*t,vB.y*.8); c=mix(c,c*vec3(.55,.80,.72),vB.z*.7); c=mix(c,vec3(.66,.71,.79),max(uNeige,vB.x)*smoothstep(.15,.8,t)*.85); if(uPluv>.01){ float lu=dot(c,vec3(.35,.5,.15)); c=mix(c,mix(vec3(lu)*vec3(.74,.88,.42),c,.30)*mix(.62,1.16,t),uPluv*(1.-max(uNeige,vB.x)*.8)); } c=mix(c,mix(vec3(.16,.34,.46),vec3(.72,.88,.98),t),vG*.9); if(uEnvers>.01){ c=mix(c,mix(vec3(.010,.015,.022),vec3(.150,.200,.250),t*t),uEnvers); c+=vec3(1.9,1.05,.30)*smoothstep(.78,1.,t)*step(.90,vC.y)*(.5+.5*sin(uTempsM*1.6+vC.z*40.+vC.y*30.))*uEnvers; } gl_FragColor=vec4(mix(c*vL,vF.rgb,vF.a),1.); }` })); m.layers.set(1); m.frustumCulled = false; m.name = 'herbe'; m.userData.cadrer = () => { const C = CHAMP; m.visible = m.userData.oui !== false && C.y - hauteur(C.x, C.z) < ray * 1.15 + 6; if (!m.visible || vu.n === C.n && hy3(C.x - vu.x, (C.y - vu.y) * 4, C.z - vu.z) < 4) { if (m.visible) m.visible = g.instanceCount > 0; return; } vu.n = C.n; vu.x = C.x; vu.y = C.y; vu.z = C.z;
      let k = 0; const A = aCase.array; for (const c of carres) { const x = C.x + c.x, z = C.z + c.z; if (!dansVue(x, hauteur(x, z) + .3, z, rc)) continue; A.set(c.ij, k); k += c.ij.length; } g.instanceCount = k / 2; m.visible = k > 0; if (k) { aCase.clearUpdateRanges(); aCase.addUpdateRange(0, k); aCase.needsUpdate = true; } };
  scene.add(m); return m;
}
export let herbes = [];

export async function poser(sc, souffle) {
  scene = sc; [RAM.c.value, RAM.n.value, MEU.c.value, MEU.n.value] = await Promise.all([texImage('img/ram-c.webp', 4, COMBAT ? 2 : 1), texImage('img/ram-n.webp', 4, COMBAT ? 4 : 1), texImage('img/meubles-c.webp', 4, COMBAT ? 8 : MEM.mobile ? 2 : 1), texImage('img/meubles-n.webp', 4, COMBAT ? 8 : 1)]); matB = matVille(0); matBarque = matVille(1);
  await peupler(souffle); const S = [30, 108];
  const r = graine(9), par = ESP.map(n => ARBRES[n].map(() => [])); for (const [e, x, y, z, s] of MONDE.arbres) { const a = r(), b = r(); if (gene(x, z)) { r(); continue; } par[e][r() * par[e].length | 0].push({ x, y: y + 5 * s, z, y0: y, s, esp: e, m: mat4(x, y, z, s, a, b), a: b, b: a }); }
  ESP.forEach((nom, e) => ARBRES[nom].forEach((G, i) => { const l = par[e][i], cap = l.length + 40, plein = l.slice(); l.length = cap; const s = new Semis(scene, l, G.map(lirePlante), S, nom); for (const q of plein) q.va = i; s.l = plein; s.cap = cap; s.esp = e; semis.push(s); for (const q of plein) arbres.push(q); }));
  chute = ESP.map(nom => { const g = lirePlante(ARBRES[nom][0][1]); const av = new THREE.InstancedBufferAttribute(new Float32Array(66).fill(.5), 3); g.setAttribute('aVar', av); const m = ombreur(new THREE.InstancedMesh(g, matPlante({ value: new THREE.Vector2(-99, 1e6) }), 22), VUE | OMB_A); m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); return { m, av, k: 0 }; }); await souffle();
  herbes = [faireHerbe(92, .46, 21, .35, 7, 0), faireHerbe(74, 1.75, 64, .42, 9, 1), faireHerbe(66, .23, 7.4, .31, 7, 2)]; // près des pieds, l'herbe est deux fois plus serrée
}
// Une maison où l'on entre : le sol passe sous le plancher, et la porte donne du côté dégagé.
function asseoir(t, x, y, z, ry, s) { let mieux = null; for (const [q, malus] of [[0, 0], [Math.PI, .5], [Math.PI / 2, 2], [-Math.PI / 2, 2]]) { const [Y, g] = asseoirVers(t, x, y, z, ry + q, s); if (!mieux || g + malus < mieux[2]) mieux = [Y, ry + q, g + malus]; } return mieux; }
function asseoirVers(t, x, y, z, ry, s) { const q = CREUX[t], c = Math.cos(ry), n = Math.sin(ry), W = (a, b) => [x + (c * a + n * b) * s, z + (-n * a + c * b) * s]; let trop = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const [X, Z] = W(i / 4 * (q.w / 2 + .5), j / 4 * (q.d / 2 + .5)); trop = Math.max(trop, hauteur(X, Z) + .10 - y - q.y * s); } y += Math.min(trop, 2.5);
  const pres = MONDE.batis.filter(o => { const R = SOLIDES[o[0]]?.R; return R && !(o[1] === x && o[3] === z) && Math.abs(o[1] - x) < R * o[5] + q.d * s + 24 * s + 4 && Math.abs(o[3] - z) < R * o[5] + q.d * s + 24 * s + 4; }), gene = k => { let g = 0; for (let i = 1; i < 8; i++) for (const a of [-1.2, 1.2]) { const [X, Z] = W(a, k * (q.d / 2 + i * 1.7)), h = hauteur(X, Z); g += Math.max(0, h - y - q.y * s - .3) * 3 + Math.max(0, y - 2.5 - h) + (h < .4 ? 1 : 0); for (const o of pres) { const R = SOLIDES[o[0]].R, d = hy2(o[1] - X, o[3] - Z); if (d > R * o[5] + 1) continue; const C = Math.cos(o[4]), N = Math.sin(o[4]), ex = X - o[1], ez = Z - o[3], lx = (C * ex - N * ez) / o[5], lz = (N * ex + C * ez) / o[5]; if (SOLIDES[o[0]].some(p => Math.abs(lx - p.x) < p.a + .8 && Math.abs(lz - p.z) < p.d + .8 && o[2] + p.y1 * o[5] > h + .5 && o[2] + p.y0 * o[5] < h + 2)) g += 2; } } return g; };
  return [y, gene(1)]; }
// Aucun arbre dans une maison, sur ses marches ou devant sa porte.
function gene(x, z) { for (const b of batis) { const q = CREUX[b.t]; if (!q || Math.abs(x - b.x) > 40 || Math.abs(z - b.z) > 40) continue; const c = Math.cos(b.ry), n = Math.sin(b.ry), ex = x - b.x, ez = z - b.z, lx = (c * ex - n * ez) / b.s, lz = (n * ex + c * ez) / b.s; if (Math.abs(lx) < q.w / 2 + 1.6 && Math.abs(lz) < q.d / 2 + 1.6 || Math.abs(lx) < 2.4 && lz > 0 && lz < q.d / 2 + 10) return true; } return false; }
// Deux maisons ne se chevauchent pas : la plus petite s'écarte, et une pagode miniature grandit assez pour qu'on y entre.
let ecarte = false; function ecarter() { const T = MONDE.batis.filter(b => CREUX[b[0]]), r = b => Math.max(CREUX[b[0]].w, CREUX[b[0]].d) / 2 * b[5]; for (const b of T) if (/pagode|temple/.test(b[0]) && b[5] < .6) b[5] = .6;
  T.sort((a, b) => r(b) - r(a)); T.forEach((b, i) => { for (let tour = 0; tour < 4; tour++) { let bouge = false; for (let k = 0; k < i; k++) { const o = T[k], dx = b[1] - o[1], dz = b[3] - o[3], d = hy2(dx, dz) || .01, m = r(b) + r(o) * .92 + (/pagode|temple/.test(o[0]) ? 3.4 : 1.4); if (d < m) { const x = b[1] + dx / d * (m - d), z = b[3] + dz / d * (m - d), h = hauteur(x, z); if (h > .8 && Math.abs(h - hauteur(b[1], b[3])) < 2.5) { b[1] = x; b[3] = z; b[2] = Math.min(h, b[2] + 1.5); bouge = true; } } } if (!bouge) break; } }); }
async function peupler(souffle) { if (!ecarte) { ecarte = true; ecarter(); } for (const [t, x, y0, z, ry0, s] of MONDE.batis) { const neuf = !lots[t], [y, ry] = CREUX[t] ? asseoir(t, x, y0, z, ry0, s) : [y0, ry0]; batir(t, x, y, z, ry, s); if (neuf) await souffle(); } }
export async function preparerCollection(souffle) { for (const t in COLLECTION) if (!lots[t]) { lots[t] = new Lot(t); await souffle(); } } // tout est prêt avant le premier sort
export const surRefaire = { f: null };
export async function refaireDecor() { for (const b of batis.splice(0)) b.mort = true; const vus = new Set; for (const S of semis) for (const q of S.l) { q.mort = false; q.feu = 0; if (!q.neuf) vus.add(q); else q.mort = true; } razSousBois(); arbres.length = 0; arbres.push(...vus); foretSale = mauvais = true; await peupler(async () => {}); etatDecor.gen++; surRefaire.f?.(); }
// ce qui est près d'un point, sans relire toute l'île : une grille de 24 m, refaite quand la liste change
class Grille { constructor(L) { this.L = L; this.n = -1; this.c = new Map; } ranger() { const { L, c } = this; c.clear(); this.n = L.length; this.der = L[L.length - 1]; for (const q of L) { const k = Math.floor(q.z / 24) * 4096 + Math.floor(q.x / 24), l = c.get(k); if (l) l.push(q); else c.set(k, [q]); } } oter(q) { const l = this.c.get(Math.floor(q.z / 24) * 4096 + Math.floor(q.x / 24)), i = l ? l.indexOf(q) : -1; if (i >= 0) l.splice(i, 1); this.n = this.L.length; this.der = this.L[this.n - 1]; }
  pres(x, z, r, f) { const { L } = this; if (L.length !== this.n || L[L.length - 1] !== this.der) this.ranger(); if (r > 150) return L.filter(f); const o = [], i1 = Math.floor((x + r) / 24), k1 = Math.floor((z + r) / 24); for (let k = Math.floor((z - r) / 24); k <= k1; k++) for (let i = Math.floor((x - r) / 24); i <= i1; i++) { const l = this.c.get(k * 4096 + i); if (l) for (const q of l) if (f(q)) o.push(q); } return o; } }
const grBatis = new Grille(batis), grArbres = new Grille(arbres);
export function touches(x, y, z, r) { return grBatis.pres(x, z, r + 45, b => hy2(b.x - x, b.z - z) < r + b.r * .75 && y - r < b.y + b.h && y + r > b.y - 1); } // bâtis atteints par une boule
export function arbresPres(x, y, z, r) { return grArbres.pres(x, z, r, q => Math.abs(q.x - x) < r && Math.abs(q.z - z) < r && hy2(q.x - x, q.z - z) < r && y - r < q.y0 + 9 * q.s && y + r > q.y0); }
let px = 1e9, py = 0, pz = 0, tV = 0;
let sousAv = 0; export function majDecor(cam, dt) { if (sousAv !== U.uSous.value) { sousAv = U.uSous.value; mauvais = true; } majGravats(dt); if (chutes.length || chute.some(c => c.k)) majChutes(dt); for (const b of batis) if (b.pousse < 1) { b.pousse = Math.min(1, b.pousse + dt * 1.6); mauvais = true; }
  if ((tV += dt) > .35) { tV = 0; for (const b of [...batis]) if (b.t !== 'barque' && b.pousse >= 1) { const h = hauteur(b.x, b.z); if (h < b.y - 1.6 && dens(b.x, b.y + .4, b.z) > 1.5) ruiner(b, b.x, b.y - 4, b.z, 3); } for (const q of [...arbres]) if (dens(q.x, q.y0 - .5, q.z) > .9) abattre(q, q.x + Math.random() - .5, q.z + Math.random() - .5); }
}
export const etatDecor = { neuf: false, gen: 0 }; let vuN = -1;
export function cadrerDecor(cam) { // après la caméra : listes de ce qui est à l'image, et de ce qui fait de l'ombre
  const loin = hy3(cam.x - px, cam.y - py, cam.z - pz) > 5, tourne = vuN !== CHAMP.n; vuN = CHAMP.n; if (foretSale || mauvais) etatDecor.neuf = true;
  if (loin || foretSale || tourne) { HABIT.debut(); for (const s of semis) s.maj(cam, loin || foretSale); HABIT.fin(); } if (loin || mauvais || tourne) for (const t in lots) lots[t].maj(cam, loin || mauvais); if (loin) { px = cam.x; py = cam.y; pz = cam.z; } foretSale = mauvais = false; for (const h of herbes) h.userData.cadrer(); }
