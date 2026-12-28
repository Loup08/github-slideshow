// Haute-Tension : les immeubles. Chacun est fait de cellules de 6 × 4 × 6 m ; on y entre, on les casse étage par étage, et ce qui n'est plus porté tombe.
import { hy2 } from './calc.js';
import * as THREE from '../lib/three.module.min.js';
import { matiere, ombreur, OMBREURS, VUE, REFL, OMB_A, OMB_B, U, couches, serre, mel, graine, dansChamp, NEONS, uNEONS } from './commun.js';
import { LIEUX, TRAME, enVille, TECH as MATIERES } from './monde2.js';
import { couvrir } from './terrain.js';
import { Convoi } from './convoi.js';

export const CX = 6, CY = 4, NX = 118, NZ = 118, NY = 48, OX = -354, OZ = -354, OY = LIEUX.ville.y; const N2 = NX * NZ; export const KC = 13, KY = 12, NC = Math.ceil(NX / KC), NCY = NY / KY;
export const OC = new Uint8Array(N2 * NY), OR = new Uint8Array(N2 * NY), BA = new Uint16Array(N2); // OC : 0 vide, 1 entier, 2 abîmé ; OR : comme au premier jour ; BA : l'immeuble de chaque colonne
export const IM = [null]; // les immeubles
export const STYLES = ['ceramique', 'verre', 'beton', 'machine', 'chantier', 'logements'];
const ix = (x, y, z) => (y * NZ + z) * NX + x, dedans = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ;

// ---------- le plan : un îlot, une idée ----------
const NOMS = ['Tour Ampère', 'Les Disjoncteurs', 'Résidence du Fusible', 'Le Grand Relais', 'Tour Phase', 'Tour Neutre', 'Les Bobines', 'Hôtel Masse', 'Le Condensateur', 'Halle aux Câbles', 'Tour Volta', 'Les Terrasses 220', 'Immeuble Prise de Terre', 'Le Transformateur', 'Tour Galvani', 'Cité des Plombs', 'La Bougie', 'Les Alternatifs', 'Tour Continue', 'Le Court-Jus', 'Banque du Watt', 'Le Paratonnerre', 'Tour Coulomb', 'Les Électrons libres', 'Maison Faraday', 'Le Rhéostat', 'Tour Henry', 'La Triphasée', 'Les Isolants', 'Tour Oersted'];
function construire() { const r = graine(4207); let nn = 0;
  const neuf = (style, teinte) => { const b = { id: IM.length, style, teinte, g: r() * 255 | 0, haut: 0, x: 0, z: 0, n: 0, nom: NOMS[nn++ % NOMS.length], neon: r() < .82 ? r() * NEONS.length | 0 : -1, trait: r() * 4 | 0 }; IM.push(b); return b; };
  const masse = (b, x0, z0, w, d, y0, y1) => { for (let y = y0; y < Math.min(y1, NY - 1); y++) for (let z = z0; z < z0 + d; z++) for (let x = x0; x < x0 + w; x++) { if (!dedans(x, y, z)) continue; const q = ix(x, y, z); if (OR[q]) continue; OR[q] = 1; BA[z * NX + x] = b.id; b.n++; b.haut = Math.max(b.haut, y + 1); b.x += x; b.z += z; } };
  const vide = (x0, z0, w, d, y0, y1) => { for (let y = y0; y < y1; y++) for (let z = z0; z < z0 + d; z++) for (let x = x0; x < x0 + w; x++) if (dedans(x, y, z)) OR[ix(x, y, z)] = 0; };
  for (let k = -3; k <= 3; k++) for (let i = -3; i <= 3; i++) { const X = 2 + (i + 4) * 13, Z = 2 + (k + 4) * 13, d = hy2(i, k) / 4.1, e = () => r() < .5; if (!i && !k) continue; const cle = i + ',' + k; if (['-2,1', '2,-2', '-1,-3'].includes(cle)) { PARCS.push([i * TRAME.pas, k * TRAME.pas]); continue; }
    const H = Math.max(3, Math.round(mel(40, 5, d ** .85) * (.62 + .62 * r()))), quartier = i <= -2 ? [5, 2, 5, 2][r() * 4 | 0] : k <= -2 ? [3, 2, 3, 0][r() * 4 | 0] : d < .5 ? [1, 0, 1, 0, 2][r() * 5 | 0] : [0, 5, 2, 1, 0][r() * 5 | 0], t = r() * 8 | 0;
    const f = d > .82 ? ['cour', 'petits', 'peigne', 'escalier', 'petits'][r() * 5 | 0] : d > .45 ? ['barres', 'escalier', 'cour', 'socle', 'chantier', 'petits', 'percee'][r() * 7 | 0] : ['socle', 'percee', 'barres', 'socle', 'fleche'][r() * 5 | 0];
    if (f === 'socle') { const b = neuf(quartier, t), a = 2 + r() * 2 | 0, w = 5 + r() * 2 | 0, p = 2 + r() * 3 | 0; masse(b, X, Z, 10, 10, 0, p); vide(X + (e() ? 0 : 7), Z + (e() ? 0 : 7), 3, 3, 1, p); masse(b, X + a, Z + a, w, w, p, H - 5); masse(b, X + a + 1, Z + a + 1, w - 2, w - 2, H - 5, H); if (H > 24) masse(b, X + a + 2, Z + a + 2, 2, 2, H, H + 4); }
    else if (f === 'fleche') { const b = neuf(1, t); masse(b, X + 1, Z + 1, 8, 8, 0, H * .4 | 0); masse(b, X + 2, Z + 2, 6, 6, H * .4 | 0, H * .7 | 0); masse(b, X + 3, Z + 3, 4, 4, H * .7 | 0, H); masse(b, X + 4, Z + 4, 2, 2, H, Math.min(46, H + 7)); }
    else if (f === 'percee') { const b = neuf(quartier, t), h = Math.max(12, H), a = h * .38 | 0; masse(b, X + 1, Z + 2, 8, 6, 0, h); vide(X + 3, Z, 4, 10, a, a + Math.max(3, h * .24 | 0)); const c = neuf(4 === quartier ? 0 : 0, t + 1); masse(c, X, Z, 1, 10, 0, 2); masse(c, X + 9, Z, 1, 10, 0, 2); }
    else if (f === 'barres') { const b = neuf(quartier, t), c = neuf(quartier === 1 ? 0 : quartier, t + 3), h2 = Math.max(4, H * (.6 + r() * .5) | 0), s = e(); masse(b, X, Z, s ? 3 : 10, s ? 10 : 3, 0, H); masse(c, s ? X + 7 : X, s ? Z : Z + 7, s ? 3 : 10, s ? 10 : 3, 0, h2); for (let y = 6; y < Math.min(H, h2) - 2; y += 7) masse(b, s ? X + 3 : X + 2 + (y % 5), s ? Z + 2 + (y % 5) : Z + 3, s ? 4 : 2, s ? 2 : 4, y, y + 1); }
    else if (f === 'escalier') { const b = neuf(quartier === 1 ? 0 : quartier, t), s = e(), h = Math.max(6, H); for (let q = 0; q < 5; q++) masse(b, s ? X + q * 2 : X, s ? Z : Z + q * 2, s ? 2 : 10, s ? 10 : 2, 0, Math.max(2, h * (q + 1) / 5 | 0)); }
    else if (f === 'peigne') { const b = neuf(quartier, t), h = Math.max(4, H); masse(b, X, Z, 10, 2, 0, h - 1); for (const q of [0, 4, 8]) masse(b, X + q, Z + 2, 2, 8, 0, Math.max(3, h - (q >> 1))); }
    else if (f === 'cour') { const b = neuf(quartier === 1 ? 5 : quartier, t), h = Math.max(4, Math.min(9, H)); masse(b, X, Z, 10, 10, 0, h); vide(X + 3, Z + 3, 4, 4, 0, NY); vide(X + 4, Z, 2, 3, 0, 2); vide(X + 4, Z + 7, 2, 3, 0, 2); masse(b, X, Z, 3, 3, h, h + 2 + (r() * 3 | 0)); }
    else if (f === 'chantier') { const b = neuf(4, t); masse(b, X + 1, Z + 1, 7, 8, 0, Math.max(8, H)); vide(X + 5, Z + 5, 3, 4, H * .7 | 0, NY); b.grue = true; }
    else { for (const [a, c] of [[0, 0], [6, 0], [0, 6], [6, 6]]) { if (r() < .12) continue; const b = neuf([quartier, 2, 5, 3][r() * 4 | 0], t + (r() * 4 | 0)), h = Math.max(3, H * (.45 + r() * .75) | 0); masse(b, X + a, Z + c, 4, 4, 0, h); if (r() < .4) masse(b, X + a + 1, Z + c + 1, 2, 2, h, h + 1); } } }
  couronne(neuf, masse, vide, r);
  for (const b of IM) if (b) { b.x = OX + (b.x / b.n + .5) * CX; b.z = OZ + (b.z / b.n + .5) * CX; } OC.set(OR); }
export const PARCS = [], PLACES = []; // PLACES : ce que quartiers.js pose au milieu d'un îlot [genre, x, z]
// ---------- la couronne : quatre quartiers qui ne ressemblent pas au centre ----------
function couronne(neuf, masse, vide, r) { const O = q => 2 + (q + 4) * 13, au = (genre, i, k) => PLACES.push([genre, i * TRAME.pas, k * TRAME.pas]), e = () => r() < .5;
  // au nord, Les Étages : des tours maigres collées les unes aux autres, des ruelles d'une case, tout empilé de travers
  for (let i = -3; i <= 3; i++) { const X = O(i), Z = O(-4), t = r() * 8 | 0, B = [neuf(5, t), neuf(2, t + 2), neuf(5, t + 5), neuf(3, t + 1)], ruelle = 2 + (r() * 3 | 0) * 2; for (let c = 0; c < 5; c++) for (let a = 0; a < 5; a++) { if (a * 2 === ruelle && c < 3 || r() < .07) continue; const b = B[(a >> 1) * 2 % 4 + (c > 2 ? 1 : 0)], h = 7 + (r() * r() * 17 | 0) + (a % 4 === 0 ? 3 : 0); masse(b, X + a * 2, Z + c * 2, 2, 2, 0, h); if (r() < .45) masse(b, X + a * 2 + (e() ? 1 : 0), Z + c * 2 + (e() ? 1 : 0), 1, 1, h, h + 1 + (r() * 2 | 0)); }
    for (let q = 0; q < 3; q++) { const c = r() * 3 | 0, y = 3 + (r() * 8 | 0), b = B[((ruelle - 2) / 2 >> 1) * 2 % 4]; if (OR[ix(X + ruelle - 1, y, Z + c * 2)]) masse(b, X + ruelle, Z + c * 2, 2, 1, y, y + 1); } }
  // à l'est, Les Arcologies : pyramides, arches, tours en lames
  for (let k = -3; k <= 3; k++) { const X = O(4), Z = O(k), t = r() * 8 | 0, f = ['lames', 'pyramide', 'arche', 'spirale', 'pyramide', 'arche', 'lames'][k + 3];
    if (f === 'pyramide') { const b = neuf(k < 0 ? 1 : 0, t), H = 6 + (r() * 2 | 0); for (let s = 0; s < 5; s++) masse(b, X + s, Z + s, 10 - s * 2, 10 - s * 2, s * H, (s + 1) * H); vide(X + 4, Z, 2, 3, 0, 3); vide(X + 4, Z + 7, 2, 3, 0, 3); }
    else if (f === 'arche') { const b = neuf(0, t), h = 24 + (r() * 6 | 0); masse(b, X, Z + 1, 3, 8, 0, h); masse(b, X + 7, Z + 1, 3, 8, 0, h - 3); masse(b, X + 3, Z + 2, 4, 6, h - 7, h - 3); masse(b, X + 1, Z + 3, 2, 4, h, h + 5); }
    else if (f === 'spirale') { const b = neuf(1, t); masse(b, X + 3, Z + 3, 4, 4, 0, 34); for (let y = 0; y < 32; y++) { const a = (y >> 2) % 4; masse(b, X + [0, 3, 6, 3][a], Z + [3, 0, 3, 6][a], [3, 4, 4, 4][a], [4, 3, 4, 4][a], y, y + 1); } }
    else { const n = [27, 21, 15, 9]; if (k > 0) n.reverse(); n.forEach((h, q) => masse(neuf(q % 2 ? 0 : 1, t + q), X + q * 3, Z + (q % 2), q === 3 ? 1 : 2, 9, 0, h)); } }
  // au sud, Néon-Bas : le marché, bas et serré autour de ses places
  for (let i = -3; i <= 3; i++) { const X = O(i), Z = O(4), t = r() * 8 | 0; if (i % 2 === 0) { const b = neuf(5, t), c = neuf(3, t + 3); masse(b, X, Z, 10, 2, 0, 4 + (r() * 3 | 0)); masse(c, X, Z + 8, 10, 2, 0, 3 + (r() * 3 | 0)); masse(b, X, Z + 2, 2, 2, 0, 3); masse(c, X + 8, Z + 6, 2, 2, 0, 4); vide(X + 4, Z, 2, 2, 0, 2); vide(X + 4, Z + 8, 2, 2, 0, 2); au(i ? 'marche' : 'chat', i, 4); }
    else { for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) { if (r() < .10) continue; const b = neuf([5, 3, 2][r() * 3 | 0], t + a + c), h = 3 + (r() * r() * 9 | 0); masse(b, X + a * 4 - (a > 1 ? 1 : 0), Z + c * 4 - (c > 1 ? 1 : 0), 3, 3, 0, h); } } }
  // à l'ouest, Les Turbines : halles, silos, et ce qui chauffe au milieu
  for (let k = -3; k <= 3; k++) { const X = O(-4), Z = O(k), t = r() * 8 | 0, f = ['silos', 'reacteur', 'halle', 'refroid', 'halle', 'reacteur', 'silos'][k + 3], b = neuf(3, t);
    if (f === 'reacteur') { masse(b, X, Z, 10, 10, 0, 4); vide(X + 2, Z + 2, 6, 6, 0, NY); vide(X + 4, Z, 2, 2, 0, 2); vide(X + 4, Z + 8, 2, 2, 0, 2); masse(b, X, Z, 2, 2, 4, 10); masse(b, X + 8, Z + 8, 2, 2, 4, 8); au('reacteur', -4, k); }
    else if (f === 'refroid') { masse(b, X, Z, 10, 1, 0, 3); masse(b, X, Z + 9, 10, 1, 0, 3); au('refroid', -4, k); }
    else if (f === 'halle') { const h = 4 + (r() * 2 | 0); masse(b, X, Z, 10, 6, 0, h); for (let q = 0; q < 5; q += 2) masse(b, X + q * 2, Z + 1, 2, 4, h, h + 1); const c = neuf(4, t); masse(c, X + 1, Z + 7, 3, 3, 0, 9); const g = neuf(2, t + 1); masse(g, X + 6, Z + 7, 4, 3, 0, 6); }
    else for (const [a, c, h] of [[0, 0, 9], [6, 0, 6], [0, 6, 5], [6, 6, 11]]) { const q = neuf(3, t + a); masse(q, X + a, Z + c, 4, 4, 0, h); masse(q, X + a + 1, Z + c + 1, 2, 2, h, h + 2); } }
  // les passerelles : elles enjambent la rue qui sépare la couronne du reste, au même étage des deux côtés
  let n = 0; const pont = (x, z, dx, dz) => { for (let y = 16; y > 3; y--) { let ok = true; for (let q = 0; q <= 4 && ok; q++) { const p = !!OR[ix(x + dx * q, y, z + dz * q)]; ok = p === (q === 0 || q === 4); } if (!ok) continue; const b = IM[BA[z * NX + x]]; for (let q = 1; q < 4; q++) if (BA[(z + dz * q) * NX + x + dx * q]) return; for (let q = 1; q < 4; q++) masse(b, x + dx * q, z + dz * q, 1, 1, y, y + 1); n++; return; } };
  for (let q = -3; q <= 3; q++) for (const s of [2, 6]) { const m = O(q) + s; pont(m, O(-3), 0, -1); pont(m, O(3) + 9, 0, 1); pont(O(-3), m, -1, 0); pont(O(3) + 9, m, 1, 0); } }

// ---------- les murs ----------
const PEINT = [[.80, .78, .73], [.83, .36, .10], [.10, .27, .30], [.72, .68, .58], [.17, .19, .22], [.78, .60, .24], [.44, .50, .52], [.62, .20, .12]]; // crème, orange de chantier, pétrole, sable, graphite, ocre, gris bleu, brique
export const matVille = (chute = false) => matiere({ side: THREE.DoubleSide, ombre: `void main(){ gl_FragColor=vec4(1.); }`, uniforms: { ...TECH, ...(chute ? { uCh: { value: 1 } } : { uCh: { value: 0 } }) },
  vert: /* glsl */`attribute vec4 aF; varying vec3 vP,vQ,vVr; flat varying vec3 vN,vR; flat varying vec4 vF;
    void main(){ vec3 q=position*(65535./90.); vec4 p=modelMatrix*vec4(q,1.), F=floor(aF*255.+.5); int f=int(F.x); vR=f==0?vec3(1.,0.,0.):f==1?vec3(-1.,0.,0.):f==2?vec3(0.,0.,1.):f==3?vec3(0.,0.,-1.):f==4?vec3(0.,1.,0.):vec3(0.,-1.,0.); mat3 m=mat3(modelMatrix); vN=m*vR; vQ=q; vP=p.xyz; vVr=transpose(m)*(cameraPosition-p.xyz); vF=F; gl_Position=projectionMatrix*viewMatrix*p; }`,
  frag: /* glsl */`uniform highp sampler2DArray uTC,uTN; uniform float uCh; uniform vec3 uPeint[8]; varying vec3 vP,vQ,vVr; flat varying vec3 vN,vR; flat varying vec4 vF;
    float h1(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    uniform vec3 uNeons[6]; vec3 lampe(float h){ if(uPluv>.5) return h<.62?vec3(1.0,.64,.33):h<.90?vec3(.86,.90,.92):vec3(.45,.80,.86); return h<.36?vec3(1.0,.72,.42):h<.60?vec3(.80,.92,1.0):h<.74?vec3(1.0,.22,.62):h<.88?vec3(.22,.85,1.0):vec3(.62,.30,1.0); }
    // l'intérieur vu par la fenêtre : une vraie boîte derrière la vitre, avec ses murs, son plafonnier et ses meubles
    vec3 piece(vec2 p,vec3 d,vec3 id,float style,out float allume){
      float a=h1(id+3.1), b=h1(id*1.7+9.2), nu=max(uNuit,.0); allume=step(a,mix(.16,mix(.66,.44,uPluv),nu)); d.z=max(d.z,1e-3); d.xy+=vec2(1e-5);
      vec3 t=vec3(((d.x>0.?6.:0.)-p.x)/d.x,((d.y>0.?3.72:.28)-p.y)/d.y,5.4/d.z); float m=min(t.x,min(t.y,t.z)); vec3 h=vec3(p+d.xy*m,d.z*m);
      vec3 mur=mix(vec3(.62,.58,.52),mix(vec3(.20,.33,.36),vec3(.66,.34,.16),step(.5,b)),step(.72,h1(id+7.7))), c;
      if(m==t.y){ if(d.y>0.){ vec2 q=abs(fract(vec2(h.x/3.,h.z/2.7))-.5); c=mix(vec3(.55),vec3(6.)*lampe(b)*allume+vec3(.6)*(1.-allume),step(max(q.x-.16,q.y-.10),0.)); return c*(allume*.9+.10); } c=mix(vec3(.20,.15,.11),vec3(.24,.25,.27),step(.5,b)); }
      else if(m==t.z){ vec2 g=vec2(h.x/6.,(h.y-.28)/3.44); c=mur; float po=step(abs(g.x-.22),.085)*step(g.y,.62); c=mix(c,c*.35,po); float et=step(.45,g.x)*step(g.x,.92)*step(.10,g.y)*step(g.y,.72)*step(.4,b); if(et>.5){ vec2 k=vec2(g.x*22.,g.y*9.); c=mix(vec3(.13,.09,.06),mix(vec3(.5,.18,.10),vec3(.12,.32,.36),h1(vec3(floor(k),id.x)))*(.4+h1(vec3(floor(k),id.y))),step(.18,fract(k.y))*step(h1(vec3(floor(k),id.z)),.75)); } }
      else c=mur*.86;
      // un meuble à mi-profondeur
      float tz=(1.7+b*1.6)/d.z; if(tz<m){ vec2 f=p+d.xy*tz; float x0=1.2+a*2.4, w=1.1+b, me=step(abs(f.x-x0),w)*step(f.y,.28+.78)*step(.28,f.y), ec=step(abs(f.x-x0-.2),.42)*step(abs(f.y-1.42),.27), di=step(abs(f.x-x0+w*.5),.30)*step(f.y,1.35)*step(.28,f.y); if(me+di>.5){ c=vec3(.12,.11,.10)+.06*b; } if(ec>.5) c=vec3(.10,.35,.42)*(allume*2.+.15); }
      float prof=1.-h.z/9.; return c*(allume>.5?lampe(b)*(1.15+.55*nu)*(.55+.45*h.y/4.)*prof:(ambiance(vec3(0.,.4,0.))*.17+jourSoleil()*.012)*prof*prof); }
    void main(){
      if(vF.y>8.5&&vF.y<9.5){ vec3 q=vQ; float l=q.y+q.x+q.z, g=vF.w, d0=distance(vP,cameraPosition), va=fract(sin(floor(uTempsM*7.+g)*91.7)*437.5), mal=step(236.,g)*step(va,.30), on=pow(.5+.5*sin(l*.09-uTempsM*(1.6+mod(g,3.))+g),18.); vec3 c=uNeons[int(vF.z+.5)]*(1.15+2.2*on)*(1.-.85*mal)*(.35+.95*uNuit)*mix(1.,.46,uPluv); c+=vec3(.55)*(1.-smoothstep(4.,40.,d0))*(1.-uPluv*.8); gl_FragColor=vec4(brume(c,vP),1.); return; }
      float dist=distance(vP,cameraPosition); vec3 V=(cameraPosition-vP)/dist, N=vN, vr=normalize(vVr); bool ar=!gl_FrontFacing; int fa=int(vF.x+.5), ge=int(vF.y+.5); float st=floor(vF.z+.5), g0=vF.w; vec3 ce=floor((vQ-vR*.02)/vec3(6.,4.,6.)); if(ar) N=-N;
      vec3 id=ce+g0*vec3(.37,.11,.71); float hc=h1(id), nu=uNuit, pres=(1.-smoothstep(45.*uFin,150.*uFin,dist))*(1.-uSimple); vec3 pe=uPeint[int(mod(g0,8.))], pe2=uPeint[int(mod(g0*3.+2.,8.))];
      vec3 alb=vec3(.5), em=vec3(0.), nm=vec3(0.,0.,1.); float rug=.75, met=0., oc=1., so=-1.; vec3 refl=vec3(0.); 
      if(ge>9){ // l'intérieur, pour de vrai : sol, plafond, cloisons percées d'une porte
        vec3 id2=vec3(ce.x+ce.z*7.,ce.y,g0); if(ge==11) id2=vec3(ce.x+ce.z*7.,ce.y,g0); float al=step(h1(id2+3.1),mix(.16,.66,nu)), b=h1(id2*1.7+9.2); vec3 la=lampe(b), n=N; vec2 q=fa<2?vec2(mod(vQ.z,6.),mod(vQ.y,4.)):fa<4?vec2(mod(vQ.x,6.),mod(vQ.y,4.)):mod(vQ.xz,vec2(6.)); vec3 c;
        if(ge==12){ if(abs(q.x-3.)<1.35&&q.y<3.1) discard; float ca=step(abs(abs(q.x-3.)-1.42),.07)*step(q.y,3.17)+step(abs(q.y-3.14),.07)*step(abs(q.x-3.),1.49); c=mix(mix(vec3(.62,.58,.52),pe,.45),vec3(.05),min(ca,1.)); c*=.82+.3*texture(uBruit,q*.12+g0).r; c=mix(c,vec3(.06),step(q.y,.42)*(1.-min(ca,1.))*.7); }
        else if(ge==11){ vec2 k=abs(fract(q/vec2(3.,2.7))-.5); float pa=step(max(k.x-.16,k.y-.10),0.); em=la*pa*al*5.; vec2 jo=abs(fract(q/1.5)-.5); c=vec3(.50,.50,.49)*(1.-.4*step(.485,max(jo.x,jo.y))); }
        else { float bo=step(.5,b); vec3 t=texture(uTC,vec3(vQ.xz*.23,1.)).rgb; vec2 l=vec2(fract(vQ.x*4.5),0.); c=mix(vec3(.24,.14,.075)*(.7+.5*h1(vec3(floor(vQ.x*4.5),floor(vQ.z*.4+h1(vec3(floor(vQ.x*4.5),1.,1.))),2.))),t*t*1.1,bo); c*=.75+.4*texture(uBruit,vQ.xz*.06).r; rug=.35; }
        vec3 V2=reflect(-V,n); vec3 co=c*(la*al*(.75+.5*nu)*(ge==11?.35:1.)+ambiance(n)*.38+vec3(.03,.04,.06)+lueurs(vP,n))+em; if(ge==10) co+=la*al*pow(max(V2.y,0.),24.)*.5; float so2=max(dot(n,uSoleil),0.)>0.?soleilVu(vP,n):0.; co+=c*jourSoleil()*max(dot(n,uSoleil),0.)*so2; gl_FragColor=vec4(brume(co,vP),1.); return; }
      if(fa<4){ // une façade
        bool X=fa<2; vec2 m=vec2(X?vQ.z:vQ.x,vQ.y), ci=vec2(X?ce.z:ce.x,ce.y), q=m-ci*vec2(6.,4.); vec3 rr=-vr, d=vec3(X?rr.z:rr.x,rr.y,max(dot(rr,-vR),.02)); float rdc=step(ce.y,.5); vec3 sr=uSoleil; 
        vec4 O; float pf,mn; bool plein=false; float W=6.;
        if(st<.5){ O=vec4(-1.,7.,1.02,3.30); pf=.34; mn=1.5; plein=h1(vec3(ci.x,g0,floor(ce.y/9.)))<.10; }
        else if(st<1.5){ O=vec4(-1.,7.,.34,3.86); pf=.09; mn=1.5; }
        else if(st<2.5){ W=3.; O=vec4(.62,2.38,.92,2.86); pf=.46; mn=.88; plein=h1(id+vec3(floor(q.x/3.),0.,5.))<.10; }
        else if(st<3.5){ O=vec4(.7,5.3,2.30,3.16); pf=.24; mn=.92; plein=hc<.55; }
        else if(st<4.5){ O=vec4(.42,5.58,.42,3.9); pf=.0; mn=9.; }
        else { O=vec4(.34,5.66,.16,3.42); pf=1.45; mn=1.33; plein=hc<.07; }
        if(rdc>.5&&st!=4.){ W=6.; O=vec4(.28,5.72,.14,3.02); pf=.62; mn=1.81; plein=hc<.22; }
        bool coupe=ge==2||ge==7; if(coupe){ O=vec4(-1.,7.,.34,3.80); pf=0.; mn=99.; plein=false; W=6.; float ro=texture(uBruit,m*.11).r; O.z+=ro*.22; O.w-=ro*.30; }
        float qx=W<4.?mod(q.x,3.):q.x; vec2 p=vec2(qx,q.y); if(ge==6&&!coupe){ float tr=texture(uBruit,m*.075+g0*.1).r+texture(uBruit,m*.31).g*.22; if(tr>.66) { coupe=true; pf=.15; O=vec4(-1.,7.,-1.,5.); mn=99.; } }
        if(rdc>.5&&st!=4.&&!plein&&!coupe&&abs(q.x-3.)<1.35&&q.y<3.02) discard; // la porte est ouverte
        if(coupe&&ge!=6&&dist<17.&&uCh<.5) discard; // de près, on voit la vraie pièce
        bool ouv=!plein&&p.x>O.x&&p.x<O.z*0.+O.y&&p.y>O.z&&p.y<O.w;
        // le mur lui-même
        vec2 tm=m*.21; float L=st<.5?0.:st<1.5?4.:st<2.5?3.:st<3.5?5.:3.; float ech=st<2.5&&st>1.5?.16:st>2.5&&st<3.5?.30:.24; vec3 tc=texture(uTC,vec3(m*ech,L)).rgb, tn=texture(uTN,vec3(m*ech,L)).xyz; tc*=tc; float gris=dot(tc,vec3(.33));
        if(st<.5){ alb=mix(vec3(.60,.59,.56),pe,step(.86,h1(vec3(g0,floor(ce.y/6.),1.)))*.9)*(.82+gris*.9); vec2 jo=abs(fract(m/vec2(1.5,1.)+vec2(0.,.02))-.5); float j=smoothstep(.488,.497,max(jo.x,jo.y)); alb*=1.-.45*j*pres; rug=.34; }
        else if(st<1.5){ alb=vec3(.055,.062,.070)+pe*.05; rug=.30; met=.6; }
        else if(st<2.5){ alb=tc*vec3(1.75,1.68,1.56); rug=.88; nm=vec3((tn.xy*2.-1.)*.8,1.); alb=mix(alb,alb*pe2*1.6,step(.80,h1(vec3(g0,ci.x,2.)))*.75); }
        else if(st<3.5){ alb=mix(vec3(gris*2.4),pe*(.45+gris*2.6),.82); rug=.46; met=.25; nm=vec3((tn.xy*2.-1.)*1.1,1.); }
        else if(st<4.5){ alb=tc*1.5; rug=.9; nm=vec3((tn.xy*2.-1.)*.8,1.); }
        else { alb=mix(tc*1.75,mix(vec3(.62,.60,.55),pe,.75)*(.7+gris),step(.35,h1(vec3(g0,ci.x,3.)))); rug=.8; }
        if(rdc>.5&&!coupe){ alb=mix(vec3(.075,.078,.082),pe2*.55,.35)*(.7+gris*1.2); rug=.5; }
        float cou=texture(uBruit,vec2(m.x*.55,m.y*.035+g0*.13)).r, sal=texture(uBruit,m*.013+g0*.07).r; alb*=mix(1.,.62,smoothstep(.50,.78,cou)*(st>1.5?.8:.38))*(.80+.4*sal); // coulures et crasse
        oc=mix(1.,smoothstep(-.4,.5,3.98-q.y)*.35+.65,pres);
        if(ge==6||ge==2) alb*=mix(.22,1.,smoothstep(.35,.75,texture(uBruit,m*.045+.31).r+.10)); // la suie du coup
        if(coupe&&!(p.y>O.z&&p.y<O.w)) { alb=tc*1.2; vec2 fe=fract(m*vec2(2.6,2.6)); float r=length(fe-.5); alb=mix(alb,vec3(.16,.065,.035),smoothstep(.16,.12,r)*step(.4,h1(vec3(floor(m*2.6),1.)))); rug=.95; } // la tranche de la dalle et ses fers
        if(ar&&!coupe){ if(ouv){ vec2 mu=abs(vec2(fract(p.x/mn+.0)-.5,0.)); if(mu.x<.5-.045/mn*1.) discard; alb=vec3(.05); rug=.4; } else { alb=mix(vec3(.55,.52,.47),pe,.25)*(.8+.3*sal); rug=.9; } nm=vec3(0.,0.,1.); }
        else if(ar) discard;
        else if(ouv){
          float s=pf/d.z; vec2 pp=p+d.xy*s; vec2 lo=vec2(O.x,O.z), hi=vec2(O.y,O.w); vec3 mu0=alb; bool jambe=false; vec3 nj=vec3(0.,0.,1.);
          if(pp.x<lo.x||pp.x>hi.x||pp.y<lo.y||pp.y>hi.y){ jambe=true; vec2 t=vec2(((d.x>0.?hi.x:lo.x)-p.x)/(abs(d.x)<1e-4?1e-4:d.x),((d.y>0.?hi.y:lo.y)-p.y)/(abs(d.y)<1e-4?1e-4:d.y)); float tm2=min(t.x,t.y), pr=tm2*d.z; nj=t.x<t.y?vec3(-sign(d.x),0.,0.):vec3(0.,-sign(d.y),0.); alb=mu0*(st>4.5?1.05:.9); oc=mix(1.,.42,smoothstep(0.,max(pf,.01),pr)); if(st>4.5&&nj.y>.5) alb=vec3(.30,.22,.15)*(.7+sal*.6); vec3 nr=X?vec3(0.,nj.y,nj.x):vec3(nj.x,nj.y,0.); N=uCh>.5?vN:normalize(nr); nm=vec3(0.,0.,1.); float sn=max(dot(sr,vR),0.); vec2 a=(p+d.xy*tm2)+vec2(X?sr.z:sr.x,sr.y)*(pr/max(sn,.05)); so=sn<=.01||a.x<lo.x||a.x>hi.x||a.y>hi.y||a.y<lo.y?0.:-1.; }
          else { vec2 lim=min(pp-lo,hi-pp); float cad=min(lim.y,1e3); if(O.x>=0.) cad=min(cad,lim.x); float mo=abs(fract(pp.x/mn)-.5)*mn; mo=mn*.5-mo; float fer=min(cad,mn<50.?mo:9.); if(st<1.5&&rdc<.5&&st>.5) fer=min(fer,abs(pp.y-1.0)); 
            // l'ombre du bord sur la vitre
            float sn=max(dot(sr,vR),0.); vec2 a=pp+vec2(X?sr.z:sr.x,sr.y)*(pf/max(sn,.05)); if(pf>.05) so=sn<=.01||a.x<lo.x||a.x>hi.x||a.y>hi.y||a.y<lo.y?0.:-1.;
            if(fer<.045&&!coupe){ alb=vec3(.045,.048,.052); rug=.38; met=.5; oc=.8; }
            else { float al; vec2 pc=W<4.?vec2(pp.x+3.*floor(q.x/3.),pp.y):pp; vec3 id2=vec3(ce.x+ce.z*7.,ce.y,g0)+vec3(fa==1||fa==3?.5:0.); vec3 c=piece(clamp(pc,vec2(.01,.29),vec2(5.99,3.71)),d,id2,st,al);
              float st1=h1(id2+vec3(floor(pp.x/mn),4.,2.)); if(!coupe&&rdc<.5){ float ba=O.w-(O.w-O.z)*(st1<.34?st1*2.6:0.); if(pp.y>ba){ vec3 to=mix(vec3(.62,.58,.50),pe2,.35)*(.55+.45*step(.5,fract(pp.y*11.))*.6+.2); c=to*(ambiance(vR)*.5+jourSoleil()*(so<0.?.18:.0)*max(dot(uSoleil,vR),0.)+lampe(h1(id2*1.7+9.2))*al*.40); } } // des stores plus ou moins baissés
              if(rdc>.5&&!coupe){ c*=2.0; vec2 vi=pp-vec2(0.,.14); c+=lampe(h1(id2+1.3))*.35*(.4+nu); }
              if(coupe||st>3.5&&st<4.5){ em=c; alb=vec3(0.); }
              else { vec3 n=normalize(vR+vec3((h1(id2+vec3(floor(pp.x/mn),1.,1.))-.5)*.012,(h1(id2+vec3(floor(pp.x/mn),2.,1.))-.5)*.012,(st1-.5)*.012)); vec3 nw=uCh>.5?vN:n; float nv=max(dot(nw,V),0.), fr=.045+.90*pow(1.-nv,4.6); fr=mix(fr,.92*fr+.16,st<1.5?1.:.3); vec3 R=reflect(-V,nw); float sk=texture(uBruit,vec2(atan(R.z,R.x)*.62,.17)).r*.50-.10, sky=smoothstep(sk-.015,sk+.015,R.y); vec3 vil=mix(uPal[2]*.16,vec3(.02,.022,.026),.35)+lampe(h1(vec3(floor(R.xz*30.),2.)))*step(.80,h1(floor(vec3(R.xz*46.,R.y*40.))))*.55*nu; vec3 re=mix(vil,ciel(vec3(R.x,abs(R.y),R.z)),sky);
                c*=mix(vec3(.80,.90,.88),vec3(.55,.68,.72),st>.5&&st<1.5?.8:.2); em=c*(1.-fr)+re*fr; so=so<0.?soleilVu(vP,N):0.; em+=jourSoleil()*so*reflet(nw,V,.10)*.5; alb=vec3(0.); so=0.; rug=.1; } } } }
        // enseigne du rez-de-chaussée
        if(rdc>.5&&!plein&&!ar&&!coupe&&q.y>3.14&&q.y<3.84&&q.x>.3&&q.x<5.7&&hc>.42){ float bo=step(.05,min(min(q.y-3.14,3.84-q.y),min(q.x-.3,5.7-q.x))); vec3 en=uNeons[int(hc*60.)%6]*.62; float ba=step(.42,texture(uBruit,vec2(q.x*.9+hc*9.,.4)).r+.12*step(.5,fract(q.y*5.))); alb=vec3(.02); em+=en*mix(.16,1.,ba)*bo*(.25+1.35*nu)+en*(1.-bo)*1.6*nu; }
        if(!ar&&st>4.5&&!plein&&!coupe&&rdc<.5&&q.y>.16&&q.y<1.18&&p.x>.34&&p.x<5.66){ float b=step(.5,h1(vec3(g0,8.,2.))); float bar=max(step(1.12,q.y),step(.78,fract(q.x*7.5))); if(b>.5||bar>.5){ alb=b>.5?mix(pe,vec3(.6,.62,.62),.35):vec3(.06); if(b>.5) alb*=.75+.25*step(.04,abs(fract(q.x/1.33)-.5)); em=vec3(0.); N=vN; so=-1.; rug=.4; oc=1.; } } // le garde-corps du balcon
      } else if(fa==4){ vec2 m=vQ.xz; if(ge==4){ vec3 t=texture(uTC,vec3(m*.19,1.)).rgb; alb=t*t*1.1; float de=texture(uBruit,m*.09).r; alb=mix(alb,vec3(.10,.09,.085),smoothstep(.45,.6,de)); rug=.95; } else if(ge==8){ alb=mix(vec3(.55),pe,.3)*.8; }
          else { vec3 t=texture(uTC,vec3(m*.13,h1(vec3(g0,1.,1.))<.5?0.:1.)).rgb; t*=t; float ga=texture(uBruit,m*.035).r, fl=smoothstep(.60,.70,ga); alb=t*mix(vec3(1.25,1.2,1.12),vec3(.62,.60,.58),h1(vec3(g0,2.,1.))); alb*=1.-.45*fl; rug=mix(.9,.25,fl*.7); vec3 tn=texture(uTN,vec3(m*.13,1.)).xyz; nm=vec3((tn.xy*2.-1.)*.5*(1.-fl),1.); } }
      else { vec2 m=vQ.xz; vec3 t=texture(uTC,vec3(m*.25,4.)).rgb; alb=t*t*.9; vec2 q=abs(fract(m/3.)-.5); em=vec3(1.,.78,.5)*step(q.x,.42)*step(q.y,.03)*(.25+2.2*nu); rug=.6; }
      if(uPluv>.01){ // béton trempé, traînées noires sous chaque rebord, rouille, peinture passée
        float g=dot(alb,vec3(.33)); if(dist>150.) alb=mix(alb,mix(vec3(g),alb,.42)*.64,uPluv); else { float k1=texture(uBruit,vec2(dot(vQ.xz,vec2(1.,1.))*.21+g0*.13,vQ.y*.018)).r, k2=texture(uBruit,vec2(dot(vQ.xz,vec2(1.,1.))*.83,vQ.y*.06+g0*.31)).r, ta=texture(uBruit,vec2(dot(vQ.xz,vec2(1.,1.)),vQ.y)*.045+g0*.21).r, cou2=smoothstep(.46,.70,k1*.62+k2*.42)*(fa<4?1.:.4), rou=smoothstep(.60,.74,k2*.6+ta*.45)*step(.55,h1(vec3(g0,4.,7.)));
        vec3 al=mix(vec3(g)*vec3(1.02,1.,.96),alb,.42)*mix(.92,.40,cou2)*(.72+.5*ta); al=mix(al,vec3(.150,.062,.030)*(.6+g),rou*.55); alb=mix(alb,al,uPluv); rug=mix(rug,mix(rug*.62,.22,smoothstep(.55,.72,texture(uBruit,vec2(dot(vP.xz,vec2(.71,.70))*.55,vP.y*.045+uTempsM*.018)).r)),uPluv*(fa==5?.2:1.)); } }
      vec3 n=N; if(pres>.01&&nm.z<2.&&abs(nm.x)+abs(nm.y)>.001){ vec3 T=fa<2?vec3(0.,0.,1.):vec3(1.,0.,0.), B=fa<4?vec3(0.,1.,0.):vec3(0.,0.,1.); if(uCh<.5) n=normalize(N+(T*nm.x+B*nm.y)*pres*.6); }
      float nl=max(dot(n,uSoleil),0.); if(so<0.) so=nl>0.?soleilVu(vP,N):0.; float cv=cielVu(vP); oc*=mix(cv,1.,fa==4?.0:.15);
      vec3 col=alb*(1.-met*.5)*(jourSoleil()*nl*so+ambiance(n)*oc*1.12+lueurs(vP,n)); vec3 R=reflect(-V,n); float nv=max(dot(n,V),0.); vec3 F=mix(vec3(.04),alb*1.6+.04,met); F+=(max(vec3(1.-rug),F)-F)*pow(1.-nv,5.); col+=jourSoleil()*so*reflet(n,V,rug)*F*1.2+ciel(vec3(R.x,abs(R.y),R.z))*F*(1.-rug)*oc+lueurs(vP,R)*F*(1.-rug);
      col+=em; gl_FragColor=vec4(brume(col,vP),1.); }` });
const TECH = { ...MATIERES, uPeint: { value: PEINT.map(c => new THREE.Vector3(...c)) }, uNeons: uNEONS };

// ---------- des cellules aux murs ----------
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
// genres : 0 façade, 2 tranche ouverte par la casse, 3 toit, 4 plancher à nu, 5 dessous, 6 façade abîmée, 8 acrotère
const lireOC = (x, y, z) => dedans(x, y, z) ? OC[ix(x, y, z)] : 0, lireOR = (x, y, z) => dedans(x, y, z) ? OR[ix(x, y, z)] : 0;
let PO = new Uint16Array(4 * 40000), FA = new Uint8Array(4 * 40000), II = new Uint32Array(6 * 20000), nv = 0, ni = 0;
export const debutMaille = () => { nv = ni = 0; };
export function finMaille() { if (!ni) return null; const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.BufferAttribute(PO.slice(0, nv * 4), 4, true)); g.setAttribute('aF', new THREE.BufferAttribute(FA.slice(0, nv * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(nv < 65536 ? Uint16Array.from(II.subarray(0, ni)) : II.slice(0, ni), 1)); return g; }
export function quad(f, a, b, c, d, ge, b0) { if (nv + 4 > PO.length / 4) { const p = new Uint16Array(PO.length * 2), q = new Uint8Array(FA.length * 2), r = new Uint32Array(II.length * 2); p.set(PO); q.set(FA); r.set(II); PO = p; FA = q; II = r; } const v = nv, st = b0.style, g = b0.g; for (let i = 0; i < 4; i++) { const p = i === 0 ? a : i === 1 ? b : i === 2 ? c : d, o = nv * 4; PO[o] = p[0] * 90; PO[o + 1] = p[1] * 90; PO[o + 2] = p[2] * 90; FA[o] = f; FA[o + 1] = ge; FA[o + 2] = st; FA[o + 3] = g; nv++; } II[ni++] = v; II[ni++] = v + 1; II[ni++] = v + 2; II[ni++] = v; II[ni++] = v + 2; II[ni++] = v + 3; }
const GRILLE = new Int32Array(64 * 64), COINS = [0, 1, 2, 3].map(() => [0, 0, 0]), PAS_C = [CX, CY, CX]; // un immeuble qui casse se retriangule souvent : tout ça ressert
// lit(x,y,z) : 0 vide, 1 entier, 2 abîmé ; bornes en cellules
export function mailler(lit, x0, y0, z0, x1, y1, z1, libre = false, brut = false) { nv = ni = 0; const M = GRILLE, q = COINS;
  for (let f = 0; f < 6; f++) { const [dx, dy, dz] = DIRS[f], ax = f < 2 ? 0 : f < 4 ? 2 : 1, A = [x0, y0, z0], Z = [x1, y1, z1], u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, nu = Z[u] - A[u], nw = Z[v] - A[v], c = [0, 0, 0];
    for (let s = A[ax]; s < Z[ax]; s++) { let plein = false; M.fill(0, 0, nu * nw); for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { c[ax] = s; c[u] = A[u] + i; c[v] = A[v] + j; const e = lit(c[0], c[1], c[2]); if (!e) continue; const X = c[0] + dx, Y = c[1] + dy, W = c[2] + dz; if (lit(X, Y, W) || f === 5 && Y < 0) continue; const b = BA[c[2] * NX + c[0]], neuf = lireOR(X, Y, W) && BA[W * NX + X] === b, ge = f < 4 ? neuf ? 2 : e === 2 ? 6 : 0 : f === 4 ? neuf ? 4 : 3 : 5; M[j * nu + i] = 1 + ge + b * 16; plein = true; }
      if (!plein) continue; for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { const k = M[j * nu + i]; if (!k) continue; let w = 1, h = 1; while (i + w < nu && M[j * nu + i + w] === k) w++; boucle: while (j + h < nw) { for (let q = 0; q < w; q++) if (M[(j + h) * nu + i + q] !== k) break boucle; h++; } for (let a = 0; a < h; a++) M.fill(0, (j + a) * nu + i, (j + a) * nu + i + w);
        const S = (s + (dx + dy + dz > 0 ? 1 : 0)) * PAS_C[ax], u0 = (A[u] + i) * PAS_C[u], u1 = (A[u] + i + w) * PAS_C[u], v0 = (A[v] + j) * PAS_C[v], v1 = (A[v] + j + h) * PAS_C[v], B = IM[(k - 1) >> 4]; for (let e = 0; e < 4; e++) { const o = q[e]; o[ax] = S; o[u] = e === 1 || e === 2 ? u1 : u0; o[v] = e > 1 ? v1 : v0; } if (f === 4 || f === 0 || f === 3) quad(f, q[3], q[2], q[1], q[0], (k - 1) & 15, B); else quad(f, q[0], q[1], q[2], q[3], (k - 1) & 15, B); i += w - 1; } } }
  if (!libre) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (lit(x, y, z) === 1 && !lit(x, y + 1, z) && !lireOR(x, y + 1, z)) { const B = IM[BA[z * NX + x]]; if (B.style === 4) continue; const Y = (y + 1) * CY, H = Y + .9, e = .3; for (let f = 0; f < 4; f++) { const [dx, , dz] = DIRS[f]; if (lireOR(x + dx, y, z + dz)) continue; const a = f < 2 ? [(x + (dx > 0 ? 1 : 0)) * CX, z * CX, (z + 1) * CX] : [(z + (dz > 0 ? 1 : 0)) * CX, x * CX, (x + 1) * CX], s = f < 2 ? dx : dz, p = (d, t, h) => f < 2 ? [a[0] - s * d, h, t] : [t, h, a[0] - s * d]; const R = (q, i) => i ? q.reverse() : q, iv = f === 0 || f === 3; quad(f, ...R([p(0, a[1], Y), p(0, a[2], Y), p(0, a[2], H), p(0, a[1], H)], iv), 8, B); quad(f ^ 1, ...R([p(e, a[1], Y), p(e, a[2], Y), p(e, a[2], H), p(e, a[1], H)], !iv), 8, B); quad(4, ...R([p(0, a[1], H), p(0, a[2], H), p(e, a[2], H), p(e, a[1], H)], iv), 8, B); } }
  if (!libre) neons(lit, x0, y0, z0, x1, y1, z1);
  return brut ? ni > 0 : finMaille(); } // brut : le résultat reste dans PO, FA, II

// Les tubes de néon : arêtes des tours et bords des toits, par longs traits ; ils s'éteignent là où l'immeuble est cassé.
function tube(a, b, B) { const e = .13, F = { style: B.neon, g: B.g }, m = [0, 1, 2].map(i => Math.max(0, Math.min(a[i], b[i]) - e)), M = [0, 1, 2].map(i => Math.max(a[i], b[i]) + e), P = (x, y, z) => [x ? M[0] : m[0], y ? M[1] : m[1], z ? M[2] : m[2]]; quad(0, P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), 9, F); quad(1, P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), 9, F); quad(2, P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), 9, F); quad(3, P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), 9, F); quad(4, P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), 9, F); quad(5, P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), 9, F); }
function neons(lit, x0, y0, z0, x1, y1, z1) { const o = .16;
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const b = BA[z * NX + x]; if (!b) continue; const B = IM[b]; if (B.neon < 0 || B.style === 4) continue;
    if (B.trait !== 1) for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { let d = -1; for (let y = y0; y <= y1; y++) { const la = y < y1 && lit(x, y, z) && !lit(x + dx, y, z) && !lit(x, y, z + dz) && !lireOR(x + dx, y, z) && !lireOR(x, y, z + dz) && !(B.trait === 2 && y % 6 > 3); if (la && d < 0) d = y; if (!la && d >= 0) { const X = (x + (dx > 0 ? 1 : 0)) * CX + dx * o, Z = (z + (dz > 0 ? 1 : 0)) * CX + dz * o; tube([X, d * CY + (d ? 0 : 3.6), Z], [X, y * CY, Z], B); d = -1; } } }
    for (let y = y0; y < y1; y++) { if (!lit(x, y, z) || !(B.trait !== 3 && !lit(x, y + 1, z) && !lireOR(x, y + 1, z) || B.trait === 3 && y % 8 === 7)) continue; const Y = (y + 1) * CY + (B.trait === 3 ? -.2 : .95); if (!lireOR(x + 1, y, z)) tube([(x + 1) * CX + o, Y, z * CX], [(x + 1) * CX + o, Y, (z + 1) * CX], B); if (!lireOR(x - 1, y, z) && x) tube([x * CX - o, Y, z * CX], [x * CX - o, Y, (z + 1) * CX], B); if (!lireOR(x, y, z + 1)) tube([x * CX, Y, (z + 1) * CX + o], [(x + 1) * CX, Y, (z + 1) * CX + o], B); if (!lireOR(x, y, z - 1) && z) tube([x * CX, Y, z * CX - o], [(x + 1) * CX, Y, z * CX - o], B); } } }

// ---------- les morceaux de ville à l'écran ----------
export const blocs = []; let scene, mat, convoi; export const matiereVille = () => mat;
class Bloc { constructor(i, j, k) { Object.assign(this, { i, j, k, sale: true }); this.x = OX + (i + .5) * KC * CX; this.z = OZ + (k + .5) * KC * CX; this.y = OY + (j + .5) * KY * CY; this.l = convoi.lot(this.x, this.y, this.z, 62); this.l.v = VUE | REFL | OMB_A | OMB_B; }
  faire() { this.sale = false; if (mailler(lireOC, this.i * KC, this.j * KY, this.k * KC, Math.min(NX, (this.i + 1) * KC), Math.min(NY, (this.j + 1) * KY), Math.min(NZ, (this.k + 1) * KC), false, true)) convoi.remplir(this.l, [PO.subarray(0, nv * 4), FA.subarray(0, nv * 4)], II.subarray(0, ni)); else convoi.vider(this.l); } }
export async function chargerVille(sc, souffle) { scene = sc; construire(); eclairer(); mat = matVille(); convoi = new Convoi(sc, mat, { nom: 'ville', attributs: [['position', Uint16Array], ['aF', Uint8Array]], ri: 1.6, calques: VUE | REFL | OMB_A | OMB_B, ordre: -10, pos: [OX, OY, OZ] }); /* les immeubles d'abord : ils cachent le reste, qui ne sera pas calculé */ for (let k = 0; k < NC; k++) for (let i = 0; i < NC; i++) for (let j = 0; j < NCY; j++) blocs.push(new Bloc(i, j, k)); let n = 0; for (const b of blocs) { b.faire(); if (++n % 24 === 0) await souffle(); } }
export async function chargerMatieres() { [MATIERES.uTC.value, MATIERES.uTN.value] = await Promise.all([couches('img/tech-c.webp', 512, 4, 8, 3), couches('img/tech-n.webp', 512, 4, 8, 2)]); }
// ---------- la lumière de la ville, vue de dessus ----------
const NL = 360, LU = new Uint8Array(NL * NL * 4); let texL; // 2 m par point, 720 m de côté (commun.js, quartier)
const couleurs = NEONS.map(c => { const m = Math.max(...c); return c.map(v => v / m); });
function eclairer() { const S = new Float32Array(NL * NL * 3), r = graine(91), pose = (x, z, R, c, k) => { const i0 = Math.max(0, Math.floor((x - R) / 2 + NL / 2)), i1 = Math.min(NL - 1, Math.ceil((x + R) / 2 + NL / 2)), k0 = Math.max(0, Math.floor((z - R) / 2 + NL / 2)), k1 = Math.min(NL - 1, Math.ceil((z + R) / 2 + NL / 2)); for (let b = k0; b <= k1; b++) for (let a = i0; a <= i1; a++) { const X = (a - NL / 2 + .5) * 2, Z = (b - NL / 2 + .5) * 2, d = hy2(X - x, Z - z) / R; if (d >= 1) continue; const w = (1 - d) ** 2 * k, o = (b * NL + a) * 3; for (let q = 0; q < 3; q++) S[o + q] += c[q] * w; } };
  for (let k = -5; k < 5; k++) for (let i = -5; i < 5; i++) { const x = (i + .5) * TRAME.pas, z = (k + .5) * TRAME.pas; if (!enVille(x, z, 9)) continue; for (let t = -33; t <= 33; t += 22) { const c = couleurs[(i * 5 + k * 3 + 48) % 6]; pose(x + 7, z + t, 16, c, .55); pose(x + t, z - 7, 16, c, .55); } }
  for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) if (OR[ix(x, 0, z)]) for (const [dx, , dz] of DIRS.slice(0, 4)) if (!lireOR(x + dx, 0, z + dz) && r() < .34) pose(OX + (x + .5 + dx * .8) * CX, OZ + (z + .5 + dz * .8) * CX, 9 + r() * 5, couleurs[r() * 6 | 0], .75 + r() * .6);
  const T = new Float32Array(N2); for (let q = 0; q < N2; q++) { let y = 0; while (y < NY && OR[y * N2 + q]) y++; for (let t = NY - 1; t > y; t--) if (OR[t * N2 + q]) { y = t + 1; break; } T[q] = y * CY; }
  const V = new Float32Array(N2); for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { let s = 0; for (let a = 0; a < 12; a++) { const u = Math.cos(a * Math.PI / 6), w = Math.sin(a * Math.PI / 6); let m = 0; for (let d = 1; d < 12; d++) { const X = Math.round(x + u * d), Z = Math.round(z + w * d); if (X < 0 || Z < 0 || X >= NX || Z >= NZ) break; m = Math.max(m, T[Z * NX + X] / (d * CX)); } s += 1 - m / Math.sqrt(1 + m * m); } V[z * NX + x] = s / 12; }
  for (let b = 0; b < NL; b++) for (let a = 0; a < NL; a++) { const o = b * NL + a, X = (a - NL / 2 + .5) * 2, Z = (b - NL / 2 + .5) * 2, fx = serre((X - OX) / CX - .5, 0, NX - 1.01), fz = serre((Z - OZ) / CX - .5, 0, NZ - 1.01), i = fx | 0, k = fz | 0, u = fx - i, w = fz - k, q = k * NX + i, dehors = !enVille(X, Z, 7); for (let c = 0; c < 3; c++) LU[o * 4 + c] = serre(S[o * 3 + c] * 165, 0, 255); LU[o * 4 + 3] = dehors ? 255 : 255 * (.22 + .78 * ((V[q] * (1 - u) + V[q + 1] * u) * (1 - w) + (V[q + NX] * (1 - u) + V[q + NX + 1] * u) * w)); }
  texL = new THREE.DataTexture(LU, NL, NL); texL.minFilter = texL.magFilter = THREE.LinearFilter; texL.needsUpdate = true; U.uLampes.value = texL;
  const H = new Float32Array(1024 * 1024).fill(-99); for (let k = 0; k < 1024; k++) for (let i = 0; i < 1024; i++) { const x = Math.floor((-768 + i * 1.5 - OX) / CX), z = Math.floor((-768 + k * 1.5 - OZ) / CX); if (x >= 0 && z >= 0 && x < NX && z < NZ && T[z * NX + x]) H[k * 1024 + i] = OY + T[z * NX + x]; } couvrir(H); }
export const etatVille = () => ({ blocs: blocs.filter(b => b.l.ni).length, tri: blocs.reduce((s, b) => s + b.l.ni / 3, 0), wagons: convoi.wagons.length, im: IM.length - 1, cel: OC.reduce((a, b) => a + (b ? 1 : 0), 0) });
void [OMBREURS, U, serre, dansChamp];
