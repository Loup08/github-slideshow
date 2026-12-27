// Chaîne d'image : ombres du soleil, reflet de la mer, scène HDR, occlusion et lumière dans l'air, halo, étalonnage.
import * as THREE from '../lib/three.module.min.js';
import { SOLEIL, U, GLSL, OMBREURS, CHAMP } from './commun.js';
import { REFLET } from './ciel.js';
import { COMBAT } from './quel.js';
import { LIEU, PLAN } from './pluie-plan.js';

const MOB = 6, GIGUE = Array.from({ length: 16 }, (_, i) => [2, 3].map(b => { let f = 1, r = 0, n = i + 1; while (n) { f /= b; r += f * (n % b); n = n / b | 0; } return r - .5; })); // seize petits décalages bien répartis
const VS = `varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const CASC = [{ l: 44, h: 32, avant: 27, recul: 240, fond: 110, W: 2048, H: 1536 }, { l: 215, h: 150, avant: 125, recul: 420, fond: 300, W: 2048, H: 1408 }];
function compact(gl) { try { if (!gl.getExtension('EXT_color_buffer_float')) return false; const f = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R11F_G11F_B10F, 8, 8); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && [...gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)].includes(4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); return ok; } catch { return false; } }
export class Rendu {
  constructor(canvas, qualite) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: qualite.capture });
    r.autoClear = false; r.info.autoReset = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1);
    this.q = { ech: 1, reflet: .42, msaa: 4, ombre: 1, air: 1, ...qualite };
    const T = o => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }), leger = compact(r.getContext()) ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : {}, t = o => T({ ...leger, ...o }); // image HDR sur 32 bits au lieu de 64 : moitié moins de mémoire à déplacer
    this.scene = t({ depthBuffer: true, samples: this.q.msaa }); this.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.miroir = t({ depthBuffer: true, samples: 0 });
    this.bas = [...Array(5)].map(() => t()); this.haut = [...Array(4)].map(() => t()); this.rayons = t(); this.air = T(); this.air2 = T();
    REFLET.uReflet.value = this.miroir.texture;
    this.camR = new THREE.PerspectiveCamera(); this.camR.layers.set(0); this.camR.layers.enable(2);
    this.casc = CASC.map((c, i) => { const cam = new THREE.OrthographicCamera(-c.l, c.l, c.h, -c.h, 1, c.recul + c.fond); cam.layers.set(3 + i); return { ...c, cam, rt: null, u: U[i ? 'uMatB' : 'uMatA'].value, px: U[i ? 'uPixB' : 'uPixA'].value, cle: i ? 'uOmbB' : 'uOmbA', c: new THREE.Vector3(1e9, 0, 0) }; }); this.ombresTaille(1);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), null); this.quad.frustumCulled = false; this.qc = new THREE.Camera();
    this.part = 1; this.e = { value: new THREE.Vector2(1, 1) }; this.bord = { value: new THREE.Vector2(1, 1) }; // part de la cible où la scène est dessinée : elle rétrécit quand la carte graphique peine, sans rien recréer
    const COIN = `uniform vec2 ech,bord; vec2 S(vec2 u){ return min(max(u,0.)*ech,bord); }`, m = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 v; uniform sampler2D a; uniform vec2 px;` + COIN + frag, uniforms: { a: { value: null }, px: { value: new THREE.Vector2() }, ech: this.e, bord: this.bord, ...u }, depthTest: false, depthWrite: false });
    this.mSeuil = m(`void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); vec3 s=min(texture(a,S(v+o*px)).rgb,vec3(14.)); c+=s/(1.+max(s.r,max(s.g,s.b))*.25); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.55,1.7,l),1.); }`);
    this.mBas = m(`void main(){ vec3 c=texture(a,v).rgb*4.; c+=texture(a,v+px).rgb+texture(a,v-px).rgb+texture(a,v+vec2(px.x,-px.y)).rgb+texture(a,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`);
    this.mHaut = m(`uniform sampler2D b; uniform float f; void main(){ vec3 c=texture(a,v+vec2(px.x*2.,0.)).rgb+texture(a,v-vec2(px.x*2.,0.)).rgb+texture(a,v+vec2(0.,px.y*2.)).rgb+texture(a,v-vec2(0.,px.y*2.)).rgb; c+=2.*(texture(a,v+px).rgb+texture(a,v-px).rgb+texture(a,v+vec2(px.x,-px.y)).rgb+texture(a,v+vec2(-px.x,px.y)).rgb); gl_FragColor=vec4(texture(b,v).rgb+c/12.*f,1.); }`, { b: { value: null }, f: { value: .85 } });
    this.mRay = m(`uniform vec2 so; uniform float vis,part; void main(){ vec2 d=(so-v)/16.*.85*part; vec2 p=v; vec3 c=vec3(0.); float w=1.; for(int i=0;i<16;i++){ c+=texture(a,p).rgb*w; w*=.92; p+=d; } gl_FragColor=vec4(c*vis,1.); }`, { part: { value: 1 }, so: { value: new THREE.Vector2 }, vis: { value: 0 } });
    // Demi-résolution. Alpha : occlusion ambiante. RVB : lumière prise dans la brume, découpée par les ombres.
    this.mAir = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, ...(COMBAT ? { uTrame: { value: 0 } } : {}), ech: this.e, bord: this.bord, z: { value: this.scene.depthTexture }, inv: { value: new THREE.Matrix4 }, oeil: { value: new THREE.Vector3 }, px: { value: new THREE.Vector2 }, foc: { value: 1 } }, vertexShader: VS, fragmentShader: '#define EN_FRAG\n' + GLSL + COIN + /* glsl */`
      varying vec2 v; uniform highp sampler2D z; uniform mat4 inv; uniform vec3 oeil; uniform vec2 px; uniform float foc;
      ivec2 T; // taille de la scène en points. On lit toujours un point entier et on se place à son centre : à cheval entre deux points, ou juste au bord, la pente du sol serait fausse et une ligne sombre barrerait l'écran
      vec3 lieu(ivec2 i){ i=clamp(i,ivec2(0),T-1); vec4 p=inv*vec4((vec2(i)+.5)/vec2(T)*2.-1.,texelFetch(z,i,0).r*2.-1.,1.); return p.xyz/p.w; }
      void main(){
        T=ivec2(1./px+.5); ivec2 I=ivec2(v*vec2(T)); vec3 P=lieu(I), r=P-oeil; float d=length(r); r/=d; if(texelFetch(z,clamp(I,ivec2(0),T-1),0).r>.999999) d=4000.; float g=grain(gl_FragCoord.xy), ao=1.;
        if(d<240.){ // disque d'échantillons autour du point, pesés contre sa normale
          vec3 e=lieu(I+ivec2(1,0))-P,e2=P-lieu(I-ivec2(1,0)),f=lieu(I+ivec2(0,1))-P,f2=P-lieu(I-ivec2(0,1)); if(I.x>=T.x-1||I.x>0&&dot(e2,e2)<dot(e,e)) e=e2; if(I.y>=T.y-1||I.y>0&&dot(f2,f2)<dot(f,f)) f=f2;
          vec3 n=normalize(cross(e,f)); if(dot(n,r)>0.) n=-n; float R=min(1.1+d*.020,.34*d/foc), s=0.; vec2 k=vec2(px.x/px.y,1.)*min(R*foc/d*.5,.16); // tout près, le rayon se réduit avec l'image : sinon le sol noircit
          for(int i=0;i<9;i++){ float q=(float(i)+g)/9., a=float(i)*2.39996+g*6.2832; vec2 o=v+vec2(cos(a),sin(a))*k*(.12+.88*q); vec3 w=lieu(ivec2((1.-abs(1.-abs(o)))*vec2(T)))-P; // hors de l'écran il n'y a rien à voir : on replie, sinon une bande sombre longe les bords
            float l=dot(w,w); s+=max(0.,dot(w,n)-.012*d*.12-.03)/(l+.05*R)*smoothstep(R*R*4.,0.,l)*R; }
          s*=.30*smoothstep(1.,9.,d); ao=mix(1./(1.+s*1.25),1.,smoothstep(45.,240.,d)); } // jamais noir : l'ombre se tasse en douceur
        if(uSous>.5){ // sous l'eau : des rais de lumière découpés par les vagues, qui faiblissent en descendant
          float L=min(d,75.), c=max(dot(r,uSoleil),0.); vec3 so=vec3(0.); vec2 inc=uSoleil.xz/max(uSoleil.y,.35);
          for(int i=0;i<10;i++){ float q=(float(i)+g)/10., t=L*q; vec3 p=oeil+r*t; float pr=uNivS-p.y; if(pr<0.) break; vec2 s=p.xz+inc*pr; float n=texture(uBruit,s*.021+uTempsM*vec2(.0052,.0031)).g, m=texture(uBruit,s*.047-uTempsM*vec2(.0040,-.0061)).r; so+=pow(smoothstep(.40,.74,n*.62+m*.42),2.)*exp(-pr*vec3(.055,.030,.026)-t*vec3(.060,.034,.028))*L*.1; }
          vec3 la=vec3(0.); for(int i=0;i<uNbL;i++){ vec3 o=uLum[i].xyz-oeil; float b=dot(o,r), h2=max(dot(o,o)-b*b,0.), h=sqrt(h2+uLum[i].w*uLum[i].w*.0012+.02), R=uLum[i].w; float e=clamp(1.-h/R,0.,1.); la+=uLumC[i]*e*e*(atan((d-b)/h)+atan(b/h))/h; }
          gl_FragColor=vec4(jourSoleil()*so*(.20+.9*pow(c,3.))*vec3(.35,.85,.95)*.035+la*.07,mix(1.,ao,exp(-d*.045))); return; }
        float L=min(d,260.), c=max(dot(r,uSoleil),0.), ph=.07+.55*pow(c,3.)+.9*pow(c,24.); vec3 so=vec3(0.);
        for(int i=0;i<9;i++){ float q=(float(i)+g)/9.; q*=q; float t=L*q, dt=L*2.*sqrt(q)/9.; vec3 p=oeil+r*t; if(p.y<0.) break; float nu=texture(uBruit,p.xz*.0065+vec2(uTempsM*.006,p.y*.012)).r*.65+texture(uBruit,p.zx*.021-vec2(uTempsM*.011,p.y*.03)).g*.35; float den=exp(-max(p.y-8.,0.)*.018)*mix(.30,1.85,smoothstep(.32,.66,nu)); // la brume roule par nappes
          vec3 b=(uMatB*vec4(p,1.)).xyz; vec3 eb=abs(b-.5); float vu=max(eb.x,max(eb.y,eb.z))<.49?texture(uOmbB,b):soleilLoin(p); so+=vu*den*dt*exp(-t*.004); }
        vec3 la=vec3(0.); for(int i=0;i<uNbL;i++){ vec3 o=uLum[i].xyz-oeil; float b=dot(o,r), h2=max(dot(o,o)-b*b,0.), h=sqrt(h2+uLum[i].w*uLum[i].w*.0012+.02), R=uLum[i].w; float e=clamp(1.-h/R,0.,1.); la+=uLumC[i]*e*e*(atan((d-b)/h)+atan(b/h))/h; } // halo de chaque lueur, intégré le long du regard
        vec3 air=jourSoleil()*so*ph*(mix(.0016,.0030,max(uOrage,uNuages*.5))+uBrume*.0032)+la*.055;
        ao=mix(1.,ao,exp(-max(d-12.,0.)*(mix(.00085,.0030,max(uOrage*.8,uNuages*.35))+uBrume*.0052)*1.7)); gl_FragColor=vec4(air,ao); }` });
    this.mFlou = m(`uniform highp sampler2D z; uniform vec2 nf; float li(float d){ return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); } void main(){ float d=li(texture(z,S(v)).r); vec4 s=vec4(0.); float w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 u=v+(vec2(x,y)+.5)*px; float e=abs(li(texture(z,S(u)).r)-d)/(d*.04+.3); float k=exp(-e*e)+.0001; s+=texture(a,u)*k; w+=k; } gl_FragColor=s/w; }`, { z: { value: this.scene.depthTexture }, nf: { value: new THREE.Vector2 } });
    // Mise au point des scènes filmées : 28 prises en spirale, chacune pesée selon sa propre distance pour que le fond ne bave pas sur le sujet
    this.mNet = m(/* glsl */`uniform float plein; vec2 F(vec2 u){ return plein>.5?u:S(u); } uniform highp sampler2D z; uniform vec2 nf; uniform float net,flou; float li(float d){ return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); } float cer(float d){ return clamp(abs(d-net)/d*flou,0.,1.); }
      void main(){ float d=li(texture(z,S(v)).r), c0=cer(d), g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; vec3 s=texture(a,F(v)).rgb; float w=1.; vec2 R=vec2(px.x/px.y,1.)*.013;
        for(int i=0;i<28;i++){ float q=sqrt((float(i)+.5)/28.), t=float(i)*2.39996+g; vec2 u=v+vec2(cos(t),sin(t))*q*R; float e=li(texture(z,S(u)).r), c=cer(e); if(e>d+.05*d) c=min(c,c0*1.6); float k=smoothstep(q-.18,q+.06,c); vec3 x=texture(a,F(u)).rgb; s+=min(x,vec3(12.))*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { z: { value: this.scene.depthTexture }, nf: { value: new THREE.Vector2 }, net: { value: 5 }, flou: { value: 0 }, plein: { value: 0 } });
    this.mFin = m(/* glsl */`uniform float plein; vec2 F(vec2 u){ return plein>.5?u:S(u); } uniform sampler2D halo,ray,air; uniform float uNuitP,uPluvP,uLieuP; uniform float t,vitesse,choc,cine,expo,nuit,gris,trait; uniform vec3 teinte; uniform vec2 fuite;
      vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
      float lum(vec3 c){ return dot(c,vec3(.25,.65,.10)); }
      void main(){
        vec2 d=v-fuite; float r=length(d*vec2(px.y/px.x,1.)*.9); vec3 c=texture(a,F(v)).rgb;
        float k=vitesse*smoothstep(.16,.85,r)*.055+choc*.012;
        if(k>.0008){ vec3 s=vec3(0.); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<7;i++){ float q=(float(i)+j)/7.; s+=texture(a,F(v-d*k*q)).rgb; } c=s/7.; c.r=mix(c.r,texture(a,F(v-d*k*1.3)).r,.3); }
        else { vec3 n=texture(a,F(v+vec2(0.,px.y))).rgb,s=texture(a,F(v-vec2(0.,px.y))).rgb,e=texture(a,F(v+vec2(px.x,0.))).rgb,o=texture(a,F(v-vec2(px.x,0.))).rgb; vec3 mo=(n+s+e+o)*.25; float l=lum(c),m=lum(mo); float g=clamp((l-m)/(m+.05),-.30,.30)*${COMBAT ? '.62' : '.24'}; c*=1.+g; } // netteté
        vec4 ai=texture(air,v); c*=mix(ai.a,1.,smoothstep(.9,2.6,lum(c))); c+=ai.rgb;
        c+=texture(halo,v).rgb*mix(.055,.095,uNuitP)${COMBAT ? '*(1.+1.5*uPluvP)' : ''}+texture(ray,v).rgb*mix(.30,.60,uNuitP);
        c*=expo*mix(1.,${COMBAT ? '1.26' : '1.24'},uPluvP*(1.-uLieuP)); c=aces(c); c*=teinte;
        float l=lum(c); c=mix(vec3(l),c,mix(1.10,${COMBAT ? '.94' : '1.02'},uPluvP)*(1.-gris)); if(uPluvP>.01){ c=mix(c,c*c*(3.-2.*c),.10*uPluvP); c=mix(c,c*vec3(.94,1.01,1.04),(1.-smoothstep(.05,.5,l))*.7*uPluvP); }
        c=mix(c,c*vec3(.90,1.,1.10),(1.-smoothstep(0.,.45,l))*.6); c=mix(c,c*vec3(1.07,1.,.92),smoothstep(.35,1.,l)*.7);
        float vg=length((v-.5)*vec2(1.05,1.1)); c*=1.-smoothstep(.38,.92,vg)*.26;
        if(trait>0.){ float q=smoothstep(.10,.17,l); c=mix(c,vec3(1.-q),trait); } // l'image d'un coup décisif : à l'encre
        c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;
        c*=1.-nuit;
        gl_FragColor=vec4(c,1.); }`,
      { plein: { value: 0 }, halo: { value: null }, ray: { value: null }, air: { value: null }, t: { value: 0 }, vitesse: { value: 0 }, choc: { value: 0 }, cine: { value: 0 }, expo: { value: .92 }, uNuitP: U.uNuit, uPluvP: U.uPluv, uLieuP: U.uLieu, gris: { value: 0 }, trait: { value: 0 }, teinte: { value: new THREE.Vector3(1, 1, 1) }, nuit: { value: 0 }, fuite: { value: new THREE.Vector2(.5, .5) } });
    // Haute-Tension : l'image se recompose sur plusieurs images de suite. La scène est dessinée plus petite et décalée d'une fraction de point à chaque fois ; on replace l'image d'avant grâce à la profondeur, et les néons restent nets.
    if (COMBAT) { this.q.msaa = 0; this.scene.samples = 0; this.tem = [t(), t()]; this.vpA = new THREE.Matrix4; this.cA = new THREE.Vector3(1e9, 0, 0); this.dA = new THREE.Vector3; this.mob = [];
      this.mTem = m(/* glsl */`uniform highp sampler2D z; uniform sampler2D h; uniform highp mat4 inv,av; uniform vec2 gi; uniform float neuf; uniform vec4 mo[${MOB}]; uniform vec3 md[${MOB}];
        vec3 T(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 D(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.012); }
        vec3 Y(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),(c.r-c.b)*.5,dot(c,vec3(-.25,.5,-.25))); } vec3 X(vec3 y){ float t=y.x-y.z; return vec3(t+y.y,y.x+y.z,t-y.y); }
        vec3 avant(vec2 u){ vec2 t=vec2(textureSize(h,0)), p=u*t-.5, f=fract(p), c=floor(p)+.5, a=f*(-.5+f*(1.-.5*f)), b=1.+f*f*(-2.5+1.5*f), d=f*(.5+f*(2.-1.5*f)), e=f*f*(-.5+.5*f), m=b+d, q=(c-1.)/t, s=(c+2.)/t, r=(c+d/m)/t; float A=m.x*a.y,B=a.x*m.y,C=m.x*m.y,E=e.x*m.y,G=m.x*e.y;
          return max((texture(h,vec2(r.x,q.y)).rgb*A+texture(h,vec2(q.x,r.y)).rgb*B+texture(h,r).rgb*C+texture(h,vec2(s.x,r.y)).rgb*E+texture(h,vec2(r.x,s.y)).rgb*G)/(A+B+C+E+G),0.); }
        void main(){ vec2 s=v/px+gi; ivec2 I=ivec2(floor(s)), M=ivec2(1./px+.5)-1, zi=clamp(I,ivec2(0),M); vec3 so=vec3(0.),m1=vec3(0.),m2=vec3(0.); float sw=0., wc=0., zm=texelFetch(z,zi,0).r;
          for(int i=0;i<9;i++){ ivec2 o=ivec2(i%3-1,i/3-1), q=clamp(I+o,ivec2(0),M); vec3 c=Y(T(min(texelFetch(a,q,0).rgb,vec3(80.)))); vec2 d=vec2(I+o)+.5-s; float w=exp(-2.29*dot(d,d)); so+=c*w; sw+=w; wc=max(wc,w); m1+=c; m2+=c*c; if((i&1)==0&&i!=4){ float k=texelFetch(z,q,0).r; if(k<zm){ zm=k; zi=q; } } }
          vec3 cu=so/sw; vec4 p=inv*vec4((vec2(zi)+.5)*px*2.-1.,zm*2.-1.,1.); vec3 P=p.xyz/p.w; for(int i=0;i<${MOB};i++) if(mo[i].w>0.){ vec3 k=P-mo[i].xyz; if(dot(k,k)<mo[i].w*mo[i].w){ P-=md[i]; break; } } // ce qui bouge emporte son image avec lui
          vec4 c=av*vec4(P,1.); vec2 vi=c.xy/c.w*.5+.5-(vec2(zi)+.5-gi)*px, hu=v+vi; vec3 my=m1/9., et=sqrt(max(m2/9.-my*my,0.))*1.15; float al=mix(.045,.15,wc)+min(length(vi/px)*.012,.10); if(neuf>.5||hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.) al=1.;
          vec3 hi=clamp(Y(T(avant(hu))),min(my-et,cu),max(my+et,cu)); gl_FragColor=vec4(max(D(X(mix(hi,cu,al))),0.),1.); }`, { z: { value: this.scene.depthTexture }, h: { value: null }, inv: { value: new THREE.Matrix4 }, av: { value: new THREE.Matrix4 }, gi: { value: new THREE.Vector2 }, neuf: { value: 1 }, mo: { value: Array.from({ length: MOB }, () => new THREE.Vector4) }, md: { value: Array.from({ length: MOB }, () => new THREE.Vector3) } }); }
    this.leger = !!leger.type; this.eauVue = 30; this.v3 = new THREE.Vector3(); this.av = new THREE.Vector3(); this.n = 0; this.neuf = true;
  }
  sonder() { // la carte graphique dit si un bout d'eau est à l'image : sans eau, pas de reflet à calculer
    const m = REFLET.mer, gl = this.r.getContext(), q = gl.createQuery(); let en = false, pose = -1; this.eauVue = 30; if (!m) return; this.sonde = true;
    m.onBeforeRender = (r, s, c) => { if (c !== this.camV) return; // une question toutes les 10 images, la réponse lue 5 images plus tard : on n'attend jamais la carte graphique
      if (pose >= 0 && this.n - pose >= 5 && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { if (gl.getQueryParameter(q, gl.QUERY_RESULT)) this.eauVue = 14; pose = -1; }
      if (pose < 0 && this.n % 10 === 0) { gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q); en = true; pose = this.n; } };
    m.onAfterRender = () => { if (en) { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); en = false; } }; }
  ombresTaille(k) { if (k === this.kOmb) return; this.neuf = true; this.kOmb = k; for (const c of this.casc) { c.rt?.dispose(); const w = c.W * k | 0, h = c.H * k | 0; c.rt = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }); const d = c.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; U[c.cle].value = d; c.px.set(1 / w, 1 / h); c.c.set(1e9, 0, 0); } }
  taille(w, h, dpr) {
    const k = Math.min(dpr, COMBAT ? 2.5 : 2) * this.q.ech; if (!this.tem && this.scene.samples && this.scene.samples !== this.q.msaa) { this.scene.dispose(); this.scene.samples = this.q.msaa; } const f = this.q.air < .5 ? 4 : this.q.air < 1 ? 3 : 2; this.W = Math.max(8, Math.round(w * k)); this.H = Math.max(8, Math.round(h * k)); const z = COMBAT ? Math.min(1, Math.min(dpr, 2) * .92 / k) : 1, W = Math.round(this.W * z), H = Math.round(this.H * z); // halo et brume sont flous par nature : ils ne suivent pas la grande finesse
    this.r.setSize(this.W, this.H, false); this.scene.setSize(this.W, this.H); this.miroir.setSize(this.W * this.q.reflet | 0, this.H * this.q.reflet | 0); this.air.setSize(W / f | 0, H / f | 0); this.air2.setSize(W / f | 0, H / f | 0); if (this.tem) for (const t of this.tem) t.setSize(this.W, this.H); this.cA?.set(1e9, 0, 0); this.ombresTaille(this.q.ombre);
    let a = W >> 1, b = H >> 1; this.bas.forEach((t, i) => { t.setSize(Math.max(a, 2), Math.max(b, 2)); if (i < 4) this.haut[i].setSize(Math.max(a, 2), Math.max(b, 2)); if (i === 1) this.rayons.setSize(Math.max(a, 2), Math.max(b, 2)); a >>= 1; b >>= 1; });
  }
  passe(m, src, dst) { m.uniforms.a.value = src.texture; const c = src === this.scene; m.uniforms.px.value.set(1 / (c ? this.w : src.width), 1 / (c ? this.h : src.height)); this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.quad, this.qc); }
  ombres(scene, cam) { // la carte large ne se refait que quand on a avancé : le décor ne bouge pas
    const av = cam.getWorldDirection(this.av); av.y = 0; av.normalize(); let fait = false;
    this.casc.forEach((c, i) => {
      const k = this.v3.copy(cam.position).addScaledVector(av, c.avant); k.y = i ? 25 : cam.position.y - 3;
      /* un sort qui creuse et qui casse salit les ombres à chaque instant : la carte large attend un tiers de seconde entre deux dessins, la proche suit son tour */ if (!i && this.q.alterne && this.n & 1 && !this.tout && c.c.x < 1e8) return; if (i) { const d = k.distanceTo(c.c), e = this.n - this.nL; this.neufL ||= this.neuf; if (!this.tout && d < 32 && e < (this.geant ? 4 : 240) && !(this.neufL && e >= 20)) return; this.nL = this.n; this.neufL = false; } c.c.copy(k);
      const o = c.cam; o.position.copy(k).addScaledVector(SOLEIL, c.recul); o.lookAt(k); o.updateMatrixWorld(); // calage sur la grille de l'ombre : pas de scintillement
      const e = o.matrixWorldInverse.copy(o.matrixWorld).invert().elements, px = 2 * c.l / c.rt.width, py = 2 * c.h / c.rt.height; const x = e[12] - Math.round(e[12] / px) * px, y = e[13] - Math.round(e[13] / py) * py; o.translateX(x); o.translateY(y); o.updateMatrixWorld();
      c.u.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(o.projectionMatrix).multiply(o.matrixWorldInverse);
      if (!fait) { fait = true; for (const q of OMBREURS) { q.m.material = q.o; const f = q.m.userData.foule; if (f) q.m.count = f.o; } }
      this.r.setRenderTarget(c.rt); this.r.clear(); this.r.render(scene, o);
    });
    if (fait) for (const q of OMBREURS) { q.m.material = q.v; const f = q.m.userData.foule; if (f) q.m.count = f.v; } this.neuf = false;
  }
  reflet(scene, cam) { // caméra jumelle sous l'eau, plan de coupe oblique au ras de la surface
    const c = this.camR; cam.updateMatrixWorld(); const p = this.v3.setFromMatrixPosition(cam.matrixWorld), e = cam.matrixWorld.elements;
    const rue = this.rue, y0 = rue || REFLET.uPlan.value; CHAMP.my = y0; c.position.set(p.x, 2 * y0 - p.y, p.z); const vise = new THREE.Vector3(p.x - e[8], 2 * y0 - (p.y - e[9]), p.z - e[10]); c.up.set(-e[4], e[5], -e[6]); c.lookAt(vise); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    REFLET.uMatR.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    if (this.tem) { const g = GIGUE[(this.n >> 1) % 16], k = c.projectionMatrix.elements; k[8] -= 2 * g[0] / this.miroir.width; k[9] -= 2 * g[1] / this.miroir.height; } // le miroir aussi se décale un peu : ses néons perdent leurs marches
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y0 + (rue === 9 ? .16 : rue ? .05 : -.25), 0)).applyMatrix4(c.matrixWorldInverse), q = new THREE.Vector4(), P = c.projectionMatrix, k = P.elements;
    q.x = (Math.sign(pl.normal.x) + k[8]) / k[0]; q.y = (Math.sign(pl.normal.y) + k[9]) / k[5]; q.z = -1; q.w = (1 + k[10]) / k[14];
    const v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); v.multiplyScalar(2 / v.dot(q)); k[2] = v.x; k[6] = v.y; k[10] = v.z + 1; k[14] = v.w;
    c.projectionMatrixInverse.copy(P).invert();
    for (const q of OMBREURS) q.m.material = q.s; this.r.setRenderTarget(this.miroir); this.r.clear(); this.r.render(scene, c); for (const q of OMBREURS) q.m.material = q.v;
  }
  image(scene, cam, fx) {
    if (!this.sonde && REFLET.mer) this.sonder(); const r = this.r; r.info.reset(); this.n++; scene.matrixWorldAutoUpdate = false; scene.updateMatrixWorld(); cam.updateMatrixWorld();
    this.ciel?.(r); this.vif?.(r, cam); this.ombres(scene, cam);
    this.camV = cam; this.rue = COMBAT ? Math.max(Math.abs(cam.position.x), Math.abs(cam.position.z)) < 386 && cam.position.y > 9.1 && cam.position.y < 90 && 9 : LIEU.dedans && cam.position.y > PLAN.y + .15 && cam.position.y < PLAN.y + 45 && PLAN.y + .04; if (this.tout || this.n & 1 && (!this.lent || this.n & 2) && (--this.eauVue > 0 || this.rue)) this.reflet(scene, cam); /* lent : beaucoup d'eau en mouvement, le miroir du monde se refait deux fois moins souvent */ // en ville, le miroir sert à la chaussée mouillée
    this.w = Math.max(8, Math.round(this.W * this.part)); this.h = Math.max(8, Math.round(this.H * this.part)); this.scene.viewport.set(0, 0, this.w, this.h); this.e.value.set(this.w / this.W, this.h / this.H); this.bord.value.set((this.w - .5) / this.W, (this.h - .5) / this.H);
    const TE = this.tem, e8 = cam.projectionMatrix.elements, p8 = e8[8], p9 = e8[9]; let g = null; if (TE) { g = GIGUE[this.n % 16]; const q = this.mTem.uniforms; q.av.value.copy(this.vpA); this.vpA.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); q.gi.value.set(g[0], g[1]); const d = cam.getWorldDirection(this.av); q.neuf.value = this.cA.distanceTo(cam.position) > 14 || d.dot(this.dA) < .7 ? 1 : 0; this.cA.copy(cam.position); this.dA.copy(d); this.mob.forEach((o, i) => { if (i < MOB) { q.mo.value[i].set(o.p.x, o.p.y, o.p.z, o.r); q.md.value[i].copy(o.d); } }); for (let i = this.mob.length; i < MOB; i++) q.mo.value[i].w = 0; e8[8] -= 2 * g[0] / this.w; e8[9] -= 2 * g[1] / this.h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); U.uTrame.value = this.n % 16; }
    r.setRenderTarget(this.scene); r.clear(); r.render(scene, cam);
    const A = this.mAir.uniforms; A.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); A.oeil.value.copy(cam.position); A.px.value.set(1 / this.w, 1 / this.h); A.foc.value = 1 / Math.tan(cam.fov * Math.PI / 360);
    this.quad.material = this.mAir; r.setRenderTarget(this.air); r.render(this.quad, this.qc); this.mFlou.uniforms.nf.value.set(cam.near, cam.far); this.passe(this.mFlou, this.air, this.air2); let nette = this.scene;
    if (TE) { const q = this.mTem.uniforms; q.inv.value.copy(A.inv.value); e8[8] = p8; e8[9] = p9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); q.h.value = TE[0].texture; this.passe(this.mTem, this.scene, TE[1]); TE.reverse(); nette = TE[0]; this.e.value.set(1, 1); this.bord.value.set(1, 1); }
    this.passe(this.mSeuil, nette, this.bas[0]); for (let i = 1; i < 5; i++) this.passe(this.mBas, this.bas[i - 1], this.bas[i]);
    let h = this.bas[4]; for (let i = 3; i >= 0; i--) { this.mHaut.uniforms.b.value = this.bas[i].texture; this.passe(this.mHaut, h, this.haut[i]); h = this.haut[i]; }
    const s = this.v3.copy(SOLEIL).multiplyScalar(5000).add(cam.position).project(cam), dv = SOLEIL.dot(cam.getWorldDirection(this.av));
    this.mRay.uniforms.so.value.set(s.x * .5 + .5, s.y * .5 + .5); this.mRay.uniforms.vis.value = Math.max(0, Math.min(1, dv * 2.2 - .4)) * .05; this.mRay.uniforms.part.value = 1; this.passe(this.mRay, this.bas[1], this.rayons); this.mRay.uniforms.vis.value = .1087; this.mRay.uniforms.part.value = 1 / 16; this.passe(this.mRay, this.rayons, this.bas[1]); // deux passes sans bruit : large, puis fine
    const u = this.mFin.uniforms; u.halo.value = h.texture; u.ray.value = this.bas[1].texture; u.air.value = this.air2.texture; for (const k in fx) if (k in u) (u[k].value.copy ? u[k].value.copy(fx[k]) : u[k].value = fx[k]);
    let vue = nette; u.plein.value = 0; if (fx.flou > .01) { if (!this.nette) this.nette = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (this.nette.width !== this.W || this.nette.height !== this.H) this.nette.setSize(this.W, this.H); this.nette.repos = 0; const n = this.mNet.uniforms; n.nf.value.set(cam.near, cam.far); n.net.value = fx.net || 5; n.flou.value = fx.flou; if (TE) { n.plein.value = 1; this.e.value.set(this.w / this.W, this.h / this.H); this.bord.value.set((this.w - .5) / this.W, (this.h - .5) / this.H); } this.passe(this.mNet, nette, this.nette); vue = this.nette; u.plein.value = 1; } else if (this.nette && ++this.nette.repos > 600) { this.nette.dispose(); this.nette = null; }
    this.passe(this.mFin, vue, null);
  }
}
