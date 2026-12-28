// Les personnages : ombrage d'animé (deux tons, métal, reflet des cheveux), trait, cheveux et tissus qui bougent, expressions, gestes partagés.
import * as THREE from 'three';
import * as SK from './../lib/ext/SkeletonUtils.js';
import { glb, scene, V, rendu, VERS_SOLEIL } from './scene.js';
const MODELES = {}; let GESTES = {}; export const HEROS = ['chevalier', 'mage', 'rodeuse'], MORTS = ['sbire', 'larron', 'sorcier', 'guerrier'], TAILLE = 1.3;
const REPOS = { chevalier: 'repos_epee', mage: 'vol', rodeuse: 'repos_lames', sbire: 'repos_lames', larron: 'repos_garde', sorcier: 'repos_mage', guerrier: 'repos_hache' };
export async function charger(fait = () => {}, qui = [...HEROS, ...MORTS]) {
	await Promise.all([...qui.map(async n => { const g = await glb(`modeles/${n}.glb`); MODELES[n] = g.scene; fait(); }), glb('modeles/gestes.glb').then(g => { GESTES = Object.fromEntries(g.animations.map(a => [a.name, a])); fait(); })]);
}
const SOMMET = `attribute vec4 color,_fx;attribute vec3 _lisse;varying vec2 vU;varying vec3 vN,vP,vC;varying vec4 vF;uniform float trait,echelle;
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
void main(){vU=uv;vC=pow(color.rgb,vec3(2.2));vF=_fx;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
vN=mat3(modelMatrix)*objectNormal;
#include <begin_vertex>
#include <morphtarget_vertex>
#ifdef TRAIT
transformed+=_lisse*1.27*clamp(-modelViewMatrix[3].z*.00062,.0014,.0052)*trait/echelle;
#endif
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vec4 q=viewMatrix*w;
#ifdef TRAIT
q.xyz*=1.+(.006+.045*vF.z)/length(q.xyz); // recule le trait sans le déplacer à l'écran, surtout entre les mèches
#endif
gl_Position=projectionMatrix*q;
}`;
const FONTE = `if(fonte>0.){vec2 q=floor(gl_FragCoord.xy/2.);if(fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453)<fonte)discard;}`;
const IMAGE = `uniform sampler2D map;uniform vec3 soleil,bord,coul;uniform float blanc,forceBord,fonte;varying vec2 vU;varying vec3 vN,vP,vC;varying vec4 vF;
void main(){vec4 t=texture2D(map,vU);float a=clamp((t.a-.45)/max(fwidth(t.a),.02)+.5,0.,1.);if(a<.02)discard;${FONTE}
vec3 b=t.rgb*vC,N=normalize(vN),E=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;float d=dot(N,soleil)*.5+.5;
vec3 ombre=mix(vec3(.50,.43,.70),vec3(.93,.60,.58),vF.w);vec3 c=mix(b*ombre,b*vec3(1.10,1.05,.99),smoothstep(.455,.505,d));c*=mix(1.,.86,(1.-smoothstep(.20,.26,d))*(1.-vF.w));
vec3 R=reflect(-E,N);float h=R.y*.5+.5,m=.42*smoothstep(.30,.36,h)+.33*smoothstep(.55,.60,h)+.5*smoothstep(.80,.84,h)-.25*smoothstep(.46,.49,h)*(1.-smoothstep(.49,.55,h));c=mix(c,b*mix(vec3(.34,.30,.52),vec3(1.12,1.08,1.02),m)+vec3(.55)*smoothstep(.93,.95,max(dot(normalize(soleil+E),N),0.)),vF.x);
float an=N.y-E.y*.55;c+=vF.z*(.10+.9*t.g)*vC*.62*smoothstep(.17,.11,abs(an-.40))*smoothstep(-.1,.4,dot(N,E));
float fr=1.-max(dot(N,E),0.);c+=bord*(.22+.9*dot(b,vec3(.33)))*smoothstep(.68,.80,fr)*smoothstep(-.12,.02,dot(N,E))*forceBord*(.25+.75*smoothstep(-.2,.6,dot(N,normalize(vec3(-soleil.x,.5,-soleil.z)))))*(1.-.6*vF.w);
c=mix(c,t.rgb*vC*1.75+.08,vF.y);gl_FragColor=vec4(mix(c*coul,vec3(1.),blanc),a);
#include <colorspace_fragment>
}`;
const TRAIT = `uniform sampler2D map;uniform vec3 encre,coul;uniform float fonte;varying vec2 vU;varying vec3 vC;varying vec4 vF;void main(){if(fonte>.02)discard;vec4 t=texture2D(map,vU);if(t.a<.45)discard;gl_FragColor=vec4(mix(encre,t.rgb*vC*.30,.55)*coul,1.);
#include <colorspace_fragment>
}`;
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), m1 = new THREE.Matrix4(), UN = V(1, 1, 1);
const REGLES = [[/^Hair/, .85, .0, .42], [/Skirt/, 1.0, .15, .35], [/^pan/, .42, .42, .30], [/^cape/, .16, .62, .22], [/./, .5, .3, .3]]; // raideur, poids, freinage
class Tissus { // cheveux, capes et pans de manteau : chaque os est tiré vers sa place, freiné, et repoussé par le corps
	constructor(p, noms) {
		this.p = p; this.L = []; const s = new Set(noms); p.modele.traverse(o => { if (!o.isBone || !s.has(o.name)) return; const f = o.children.find(c => c.isBone && s.has(c.name)), r = REGLES.find(r => r[0].test(o.name)); const bout = f ? f.position.clone() : o.position.clone().setLength(Math.min(.12, Math.max(.04, o.position.length()))); if (/^(cape|pan)/.test(o.name) && !f) bout.copy(o.position); this.L.push({ o, axe: bout.clone().normalize(), l: bout.length(), a: V(), b: V(), r, corps: /^(cape|pan)/.test(o.name) }); });
		this.B = ['C_Hips', 'C_Chest', 'L_UpperLeg', 'R_UpperLeg', 'L_LowerLeg', 'R_LowerLeg'].map((n, i) => ({ o: p.os['J_Bip_' + n], r: [.17, .16, .10, .10, .08, .08][i], c: V(), sous: i > 1 && i < 4 ? .2 : 0 })); this.vent = Math.random() * 9; this.neuf = true;
	}
	avancer(dt) {
		const n = dt > .022 ? 2 : 1; dt = Math.min(dt, .05) / n; if (dt <= 0) return; const e = this.p.objet.getWorldScale(v4).x; this.p.objet.updateMatrixWorld(true); this.vent += dt * n; const vx = Math.sin(this.vent * 1.7) * .5 + Math.sin(this.vent * 3.1) * .3 + .5;
		for (const b of this.B) { b.c.set(0, -b.sous, 0).applyMatrix4(b.o.matrixWorld); }
		for (let k = 0; k < n; k++) for (const s of this.L) {
			const { o } = s, pm = o.parent.matrixWorld; pm.decompose(v1, q1, v2); const tete = v1.copy(o.position).applyMatrix4(pm), L = s.l * e; const cible = v2.copy(s.axe).applyQuaternion(q1);
			if (this.neuf || s.a.distanceToSquared(tete) > 4) { s.a.copy(tete).addScaledVector(cible, L); s.b.copy(s.a); }
			const [, raideur, pese, frein] = s.r, x = v3.copy(s.a).sub(s.b).multiplyScalar(1 - frein).add(s.a).addScaledVector(cible, raideur * dt * e * 1.6); x.y -= pese * dt * e; x.x += vx * dt * .16 * (pese + .12); x.z -= vx * dt * .05; x.sub(tete).setLength(L).add(tete);
			if (s.corps) for (const b of this.B) { const R = b.r * e, d2 = x.distanceToSquared(b.c); if (d2 < R * R) { x.sub(b.c).setLength(R).add(b.c).sub(tete).setLength(L).add(tete); } }
			s.b.copy(s.a); s.a.copy(x); x.sub(tete).normalize().applyQuaternion(q2.copy(q1).invert()); o.quaternion.setFromUnitVectors(s.axe, x); o.updateMatrix(); o.matrixWorld.multiplyMatrices(pm, o.matrix);
		} this.neuf = false;
	}
}
export class Perso {
	constructor(type, sc = scene) {
		this.type = type; this.morts = MORTS.includes(type); this.objet = new THREE.Group(); const src = MODELES[type], m = this.modele = SK.clone(src), meta = src.userData; this.meta = meta; this.ech = TAILLE; m.scale.setScalar(TAILLE); this.objet.add(m); sc.add(this.objet);
		this.u = { blanc: { value: 0 }, bord: { value: new THREE.Color(this.morts ? 0x7fc8ff : 0xffcf9a) }, forceBord: { value: .55 }, coul: { value: new THREE.Color(1, 1, 1) }, fonte: { value: 0 }, soleil: { value: VERS_SOLEIL }, trait: { value: 1 }, echelle: { value: meta.echelle }, encre: { value: new THREE.Color(this.morts ? 0x0a0c1c : 0x1c0c18) } };
		const mailles = []; m.traverse(o => { if (o.isSkinnedMesh) mailles.push(o); if (o.isBone) o.matrixAutoUpdate = true; }); this.map = mailles[0].material.map; this.map.anisotropy = 4;
		this.mat = new THREE.ShaderMaterial({ uniforms: { ...this.u, map: { value: this.map } }, vertexShader: SOMMET, fragmentShader: IMAGE, side: THREE.DoubleSide, alphaToCoverage: true }); this.matT = new THREE.ShaderMaterial({ uniforms: { ...this.u, map: { value: this.map } }, vertexShader: SOMMET, fragmentShader: TRAIT, side: THREE.BackSide, defines: { TRAIT: 1 } });
		this.traits = []; for (const o of mailles) { o.material = this.mat; o.frustumCulled = false;  const g = new THREE.BufferGeometry(); Object.assign(g.attributes, o.geometry.attributes); g.index = o.geometry.index; g.morphAttributes = o.geometry.morphAttributes; g.morphTargetsRelative = o.geometry.morphTargetsRelative; g.setDrawRange(0, meta.traits[o.name === 'corps' ? 0 : 1]); const t = new THREE.SkinnedMesh(g, this.matT); t.bind(o.skeleton, o.bindMatrix); t.frustumCulled = false; t.castShadow = o.name === 'corps'; if (o.morphTargetInfluences) { t.morphTargetInfluences = o.morphTargetInfluences; this.visage = o; } o.parent.add(t); this.traits.push(t); }
		this.mix = new THREE.AnimationMixer(m); this.os = {}; m.traverse(o => { if (o.isBone) this.os[o.name] = o; }); this.hanche = this.os.J_Bip_C_Hips; this.h0 = this.hanche.position.clone(); this.tissus = new Tissus(this, meta.ressorts ?? []); this.repos = REPOS[type]; this.actuel = null; this.cligne = 1 + Math.random() * 3; this.humeur = {}; this.traine = [];
	}
	geste(nom, { fondu = .12, vite = 1, boucle = false, de = 0 } = {}) { // rend la durée réelle
		const c = GESTES[nom]; if (!c) throw new Error('geste ' + nom); const a = this.mix.clipAction(c); a.reset(); a.time = de; a.timeScale = vite; a.setLoop(boucle ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.enabled = true; a.setEffectiveWeight(1);
		if (this.actuel && this.actuel !== a) { a.fadeIn(fondu); this.actuel.fadeOut(fondu); } a.play(); this.actuel = a; this.nom = nom; return (c.duration - de) / vite;
	}
	attendre(fondu = .25) { this.geste(this.repos, { boucle: true, fondu, vite: .9 + Math.random() * .2 }); this.mine({}); }
	mine(h) { this.humeur = h; } // expression du visage : colere, joie, douleur, cri
	caler() { const p = this.hanche.position; if (this.hs && p.equals(this.hs)) return; p.multiplyScalar(this.h0.y).add(this.h0); (this.hs ??= V()).copy(p); } // les gestes comptent en hauteurs de hanche ; three.js ne réécrit pas une valeur qui n'a pas changé
	figer(nom, t) { this.geste(nom, { fondu: 0 }); for (let k = 0; k < 24; k++) { this.mix.setTime(Math.max(0, t - .4 + k / 57.5)); this.caler(); this.tissus.avancer(1 / 58); } }
	avancer(dt) {
		this.mix.update(dt); this.caler(); if (this.u.blanc.value > 0) this.u.blanc.value = Math.max(0, this.u.blanc.value - dt * 7); this.tissus.avancer(dt); if (this.os.orbes) this.os.orbes.rotation.y += dt * 1.6;
		if (this.visage) { const d = this.visage.morphTargetDictionary, w = this.visage.morphTargetInfluences; this.cligne -= dt; if (this.cligne < -.16) this.cligne = 1.5 + Math.random() * 3.5; const f = this.humeur.joie || this.humeur.douleur ? 0 : this.cligne < 0 ? Math.sin(-this.cligne / .16 * Math.PI) : 0; for (const k in d) { const c = k === 'cligne' ? Math.max(f, this.humeur.cligne ?? 0) : this.humeur[k] ?? 0; w[d[k]] += (c - w[d[k]]) * Math.min(1, dt * (k === 'cligne' ? 60 : 14)); } }
	}
	place(p, vers) { this.objet.position.copy(p); this.maison = p.clone(); this.objet.rotation.y = this.cap = vers; this.tissus.neuf = true; }
	regarder(p) { this.objet.rotation.y = Math.atan2(p.x - this.objet.position.x, p.z - this.objet.position.z); }
	point(n = 'C_Chest') { return n === 'arme' ? V(...(this.meta.arme?.[1] ?? [0, 0, 0])).sub(this.reposOs(this.meta.main)).applyMatrix4(this.os[this.meta.main].matrixWorld) : this.os['J_Bip_' + n].getWorldPosition(V()); }
	reposOs(n) { this._r ??= {}; if (!this._r[n]) { const s = MODELES[this.type].getObjectByName(n), v = V(); for (let o = s; o; o = o.parent) if (o.isBone) v.add(o.position); this._r[n] = v; } return this._r[n]; }
	retirer() { this.objet.removeFromParent(); this.mat.dispose(); this.matT.dispose(); }
}
// Illustrations des cartes : chaque héros prend la pose et on le photographie au chargement.
const POSES = { taille: ['chevalier', 'lourd', .62, -.55, '#ffb43a', '#b3401e', 'cri'], rempart: ['chevalier', 'garde', .5, .45, '#ffd98a', '#4b62b8', 'colere'], jugement: ['chevalier', 'coupe_a', .40, 1.1, '#fff3b8', '#ff8a1f', 'cri'],
	deferlante: ['mage', 'sort_tir', .3, -.35, '#8ff0ff', '#1f5fd0', 'colere'], rosee: ['mage', 'eclat', .9, .3, '#d8ffd0', '#22a58c', 'joie'], lame: ['mage', 'eclat', 2.7, -.25, '#c8f6ff', '#2436c9', 'colere'],
	entaille: ['rodeuse', 'lames', .4, -.5, '#ffd0b0', '#c02a6a', 'colere'], danse: ['rodeuse', 'croix', .3, .35, '#ffe0a0', '#a32850', 'cri'], petales: ['rodeuse', 'croix', .62, -.6, '#ffe6ee', '#d92f7c', 'joie'] };
export function illustrer() {
	const L = 232, H = 300, s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, L / H, .1, 50), r = {}, fond = document.createElement('canvas'); fond.width = L; fond.height = H; const f = fond.getContext('2d'), t = new THREE.CanvasTexture(fond); t.colorSpace = THREE.SRGBColorSpace; s.background = t; const pr = rendu.getPixelRatio(); rendu.setPixelRatio(1); rendu.setSize(L, H, false); const om = rendu.shadowMap.enabled; rendu.shadowMap.enabled = false;
	for (const [art, [type, geste, quand, tour, c1, c2, mine]] of Object.entries(POSES)) {
		const g = f.createRadialGradient(L * .5, H * .42, 10, L * .5, H * .5, H * .72); g.addColorStop(0, c1); g.addColorStop(1, c2); f.fillStyle = g; f.fillRect(0, 0, L, H); f.save(); f.translate(L * .5, H * .45); f.globalAlpha = .22; f.fillStyle = '#fff'; for (let i = 0; i < 22; i++) { f.rotate(6.2832 / 22 + Math.sin(i * 7) * .09); f.beginPath(); f.moveTo(46, 0); f.lineTo(330, -5 - (i * 5) % 11); f.lineTo(330, 6 + (i * 3) % 9); f.fill(); } f.restore(); t.needsUpdate = true;
		const p = new Perso(type, s); p.objet.rotation.y = tour; p.figer(geste, quand); if (p.visage) p.visage.morphTargetInfluences[p.visage.morphTargetDictionary[mine]] = 1; s.updateMatrixWorld(true); const c = p.point('C_Head'); cam.position.set(c.x + .25, c.y - .02, c.z + 3.5); cam.lookAt(c.x, c.y - .20, c.z); rendu.render(s, cam);
		const k = document.createElement('canvas'); k.width = L; k.height = H; k.getContext('2d').drawImage(rendu.domElement, 0, 0, L, H); r[art] = k.toDataURL('image/jpeg', .9); p.retirer();
	}
	rendu.shadowMap.enabled = om; rendu.setPixelRatio(pr); t.dispose(); return r;
}
