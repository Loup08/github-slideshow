/* DOUBLE JEU — matières et modèles : chargement des fichiers fabriqués dans Blender, matériaux PBR éclairés par la planche de lumière et les sondes. */
(function () {
  'use strict';
  const DJ = (window.DJ = window.DJ || {});
  const T = THREE;
  const A = (DJ.A = { inf: null, q: 1, pret: false });
  const V = '?v=11';
  const vide = (r, g, b, a = 255, srgb) => { const t = new T.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };

  /* ---------------------------------------------------------------- éclairage commun à tous les matériaux */
  const NL = 4;
  const U = (A.U = {
    uSonde: { value: vide(60, 60, 60) }, uSD: { value: new T.Vector4(1, 1, 2.5, 3.5) }, uSH: { value: new T.Vector2(0.75, 2.1) },
    uPlaf: { value: vide(0, 0, 0, 0) }, uPD: { value: new T.Vector4(1, 1, 3.5, 0) }, uEnvK: { value: 1 }, uGain: { value: 1 }, uEcl: { value: new T.Color(0, 0, 0) },
    uLP: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLC: { value: Array.from({ length: NL }, () => new T.Vector3()) }, uLD: { value: Array.from({ length: NL }, () => new T.Vector4(0, 0, 0, -2)) },
    uTemps: { value: 0 },
  });
  // lumières dynamiques : 0-1 éclairs (points), 2-3 lampes torches (cônes)
  A.lumiere = function (i, p, c, k, dist, dir, cos) {
    U.uLP.value[i].set(p.x, p.y, p.z, dist); U.uLC.value[i].set(c.r * k, c.g * k, c.b * k);
    if (dir) U.uLD.value[i].set(dir.x, dir.y, dir.z, cos); else U.uLD.value[i].w = -2;
  };
  A.eteint = (i) => U.uLC.value[i].set(0, 0, 0);

  const VS_P = `
    uniform sampler2D uSonde; uniform vec4 uSD; uniform vec2 uSH; varying vec3 vMP; varying vec3 vMN;
    #ifdef SONDE
      varying vec3 vS0, vSX, vSY, vSZ;
      vec4 sonde(vec2 c, float t, float k){ c.x = clamp(c.x, .5, uSD.x - .5) + t * uSD.x; vec2 s = vec2(uSD.x * 4., uSD.y * 2.); float z = clamp(c.y, .5, uSD.y - .5);
        return mix(texture2D(uSonde, vec2(c.x, z) / s), texture2D(uSonde, vec2(c.x, z + uSD.y) / s), k); }
    #endif
    #ifdef COUCHES
      attribute float couche; varying float vCouche;
    #endif
    #ifdef COUPE
      attribute vec4 aMb; varying vec4 vMb; varying vec3 vRep;
    #endif
    #ifdef MONDE
      uniform mat4 uMonde;
    #endif`;
  const VS_F = `
    { vec4 mp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        mp = instanceMatrix * mp;
      #endif
      mp = modelMatrix * mp; vec3 mn = inverseTransformDirection(transformedNormal, viewMatrix);
      #ifdef MONDE
        mp = uMonde * mp; mn = mat3(uMonde) * mn;
      #endif
      vMP = mp.xyz; vMN = mn;
      #ifdef COUPE
        vMb = aMb * 2.; vRep = position;
      #endif
      #ifdef SONDE
        vec2 c = mp.xz / uSD.z; float k = clamp((mp.y - uSH.x) / (uSH.y - uSH.x), 0., 1.);
        vS0 = sonde(c, 0., k).rgb; vSX = sonde(c, 1., k).rgb; vSY = sonde(c, 2., k).rgb; vSZ = sonde(c, 3., k).rgb;
      #endif
      #ifdef COUCHES
        vCouche = couche;
      #endif
    }`;
  const FS_P = `
    varying vec3 vMP; varying vec3 vMN; uniform float uEnvK, uGain; uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}]; uniform vec4 uLD[${NL}]; uniform sampler2D uPlaf; uniform vec4 uPD; uniform float uTemps; uniform vec3 uEcl;
    #ifdef SONDE
      varying vec3 vS0, vSX, vSY, vSZ;
    #endif
    #ifdef MONDE
      uniform mat4 uMonde;
    #endif
    #ifdef COUCHES
      uniform highp sampler2DArray uCC, uCP; uniform float uMet[32]; varying float vCouche; vec4 gCP;
    #endif
    #ifdef MOUILLE
      uniform float uMouille;
      float bru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + vec2(1.), vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
    #endif
    #ifdef COUPE
      // membre arraché : aMb = distance le long de chaque membre (m) ; uCut / uMin = début et fin de ce qui reste ; uPl = plaie
      varying vec4 vMb; varying vec3 vRep; uniform vec4 uCut, uMin, uPl; float gSg = 0.;
      float hch(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float brc(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hch(i), hch(i + vec3(1., 0., 0.)), f.x), mix(hch(i + vec3(0., 1., 0.)), hch(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(hch(i + vec3(0., 0., 1.)), hch(i + vec3(1., 0., 1.)), f.x), mix(hch(i + vec3(0., 1., 1.)), hch(i + vec3(1.)), f.x), f.y), f.z); }
    #endif
    float gR = 1.; vec3 gLoc = vec3(0.);
    vec3 versMonde(vec3 n){ vec3 m = inverseTransformDirection(n, viewMatrix);
      #ifdef MONDE
        m = mat3(uMonde) * m;
      #endif
      return m; }`;
  // couleur + relief + rugosité : « p » = (normale x, normale y, rugosité)
  const FS_MAP = `
    #ifdef COUPE
      float gBr = brc(vRep * 46.) * .65 + brc(vRep * 120.) * .35;
      { vec4 q = vMb + (gBr - .5) * .055; if (any(greaterThan(q, uCut)) || any(lessThan(q, uMin))) discard; }
    #endif
    #ifdef COUCHES
      vec4 sampledDiffuseColor = texture(uCC, vec3(vMapUv, floor(vCouche + .5)));
      diffuseColor *= sampledDiffuseColor;
    #elif defined( USE_MAP )
      vec4 sampledDiffuseColor = texture2D( map, vMapUv );
      diffuseColor *= sampledDiffuseColor;
    #endif
    #ifdef MACRO
      { float m = texture2D(normalMap, vMapUv * .137 + .31).b + texture2D(normalMap, vMapUv * .061).b; diffuseColor.rgb *= .80 + .32 * clamp((m - 2. * MACRO) * 1.6 + .6, 0., 1.4); }
    #endif`;
  const FS_NOR = `
    #ifdef P3
      #ifdef COUCHES
        vec3 mapN = texture(uCP, vec3(vMapUv, floor(vCouche + .5))).xyz;
      #else
        vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz;
      #endif
      mapN.xy = (mapN.xy * 2. - 1.) * normalScale; mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));
      #ifdef MOUILLE
        mapN = normalize(mix(mapN, vec3(0., 0., 1.), gFl));
      #endif
      normal = normalize( tbn * mapN );
    #else
      #include <normal_fragment_maps>
    #endif`;
  const FS_RUG = `
    #ifdef COUPE
      { vec4 a = uCut - vMb, b = vMb - uMin; float d = min(min(min(a.x, a.y), min(a.z, a.w)), min(min(b.x, b.y), min(b.z, b.w))), n = brc(vRep * 21.) * .6 + gBr * .4;
        gSg = max(smoothstep(.15, .02, d + (n - .5) * .16), smoothstep(uPl.w, uPl.w * .35, distance(vRep * vec3(1., .72, 1.), uPl.xyz * vec3(1., .72, 1.)) + (n - .5) * .34));
        float ep = smoothstep(.35, .9, gSg); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.16, .004, .004), vec3(.055, .0012, .0015), ep) * (.75 + .5 * gBr), smoothstep(.12, .5, gSg) * .94); }
    #endif
    float roughnessFactor = roughness;
    #ifdef P3
      #ifdef COUCHES
        roughnessFactor = texture(uCP, vec3(vMapUv, floor(vCouche + .5))).z;
      #else
        roughnessFactor *= texture2D( normalMap, vNormalMapUv ).z;
      #endif
    #elif defined( USE_ROUGHNESSMAP )
      roughnessFactor *= texture2D( roughnessMap, vRoughnessMapUv ).g;
    #endif
    #ifdef COUPE
      roughnessFactor = mix(roughnessFactor, .44, smoothstep(.2, .7, gSg));
    #endif
    #ifdef MOUILLE
      float gFl; { float b = bru(vMP.xz * .42) * .62 + bru(vMP.xz * 1.3) * .28 + bru(vMP.xz * 4.1) * .1; gFl = smoothstep(.60 - uMouille * .28, .72 - uMouille * .22, b) * step(.5, vMN.y); float hum = uMouille * .55; roughnessFactor = mix(mix(roughnessFactor, .34, hum), .045, gFl); diffuseColor.rgb *= 1. - .38 * hum - .30 * gFl; }
    #endif`;
  const FS_MET = `
    float metalnessFactor = metalness;
    #ifdef COUCHES
      metalnessFactor = uMet[int(vCouche + .5)];
    #elif defined( USE_METALNESSMAP )
      metalnessFactor *= texture2D( metalnessMap, vMetalnessMapUv ).b;
    #endif`;
  const FS_LUM = `
    { vec3 nM = versMonde(geometryNormal), vM = versMonde(geometryViewDir); vec3 irr = vec3(0.);
      #ifdef USE_LIGHTMAP
        irr = texture2D( lightMap, vLightMapUv ).rgb; irr *= irr; irr = irr / (1.004 - irr); // valeurs codées en racine de x/(1+x)
        #ifdef SONDE
          { vec3 g = normalize(vMN); vec3 a = max(vS0 + g.x * vSX + g.y * vSY + g.z * vSZ, vS0 * .25) + .002, b = max(vS0 + nM.x * vSX + nM.y * vSY + nM.z * vSZ, vS0 * .25) + .002; float k = dot(b, vec3(.33)) / dot(a, vec3(.33)); irr *= clamp(k, .35, 1.7); }
        #endif
      #elif defined( SONDE )
        irr = max(vS0 + nM.x * vSX + nM.y * vSY + nM.z * vSZ, vS0 * .16);
      #endif
      irr *= uGain;
      float loc = dot(irr, vec3(.3, .5, .2)); gLoc = irr;
      vec3 F0 = material.specularColor; float ro = material.roughness;
      // lumières dynamiques (éclairs de tir, explosions, lampes torches)
      for (int i = 0; i < ${NL}; i++) { vec3 c = uLC[i]; if (c.r + c.g + c.b > .001) { vec3 l = uLP[i].xyz - vMP; float d2 = dot(l, l); float f = 1. - d2 / (uLP[i].w * uLP[i].w); if (f > 0.) { l *= inversesqrt(d2 + 1e-4); float e = f * f / (d2 + .35); if (uLD[i].w > -1.5) e *= smoothstep(uLD[i].w, uLD[i].w + .10, dot(-l, uLD[i].xyz)); float nl = max(dot(nM, l), 0.); irr += c * e * nl;
          vec3 h = normalize(l + vM); float a = max(ro * ro, .02), nh = max(dot(nM, h), 0.), q = nh * nh * (a * a - 1.) + 1.; reflectedLight.directSpecular += c * e * nl * F0 * min(a * a / (q * q * 4. * max(.25, ro)), 12.); } } }
      irradiance += irr * PI;
      #ifdef USE_ENVMAP
        vec3 rd = getIBLRadiance( geometryViewDir, geometryNormal, ro ) * uEnvK * min(loc * 1.25 + .015, 2.6);
        #ifdef SONDE
          // reflet de la source principale (déduit des sondes)
          { vec3 g = vec3(dot(vSX, vec3(.33)), dot(vSY, vec3(.33)), dot(vSZ, vec3(.33))); float m = length(g); if (m > .003) { vec3 h = normalize(g / m + vM); float a = max(ro * ro, .035), nh = max(dot(nM, h), 0.), q = nh * nh * (a * a - 1.) + 1.; rd += (vS0 + .5 * m) * uGain * min(a * a / (q * q), 6.) * .30 * smoothstep(-.1, .4, dot(nM, g / m)); } }
        #endif
        #ifdef REFLET
          // sol lisse : le rayon réfléchi remonte au plafond (lampes, caissons) — carte floutée selon la rugosité
          { vec3 r = reflect(-vM, nM); r.y = max(r.y, .02); float t = (uPD.z - vMP.y) / r.y; vec2 d = r.xz * t; float hd = length(d); vec2 uv = (vMP.xz + d) / (uPD.xy * uSDz); vec4 p = textureLod(uPlaf, uv, clamp(ro * 7.5 + log2(1. + hd * .12), 0., 7.)); float k = p.a * exp(-hd * .055) * step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.); rd = mix(rd, p.rgb * uPD.w, k); }
        #endif
        radiance += rd;
      #endif
    }`;
  /* o : { lm (planche de lumière), sonde, couches, p3, macro, mouille, reflet, monde (matrice) } */
  A.patche = function (m, o) {
    const def = (m.defines = m.defines || {}); def.STANDARD = '';
    if (o.sonde !== false) def.SONDE = '';
    if (o.p3) def.P3 = ''; if (o.couches) def.COUCHES = ''; if (o.macro) def.MACRO = o.macro.toFixed(3); if (o.mouille) def.MOUILLE = ''; if (o.reflet) def.REFLET = ''; if (o.monde) def.MONDE = ''; if (o.ecl) def.ECL = ''; if (o.coupe) def.COUPE = '';
    m.onBeforeCompile = (s) => {
      if (o.monde) s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', T.ShaderChunk.envmap_physical_pars_fragment.replace(/inverseTransformDirection\(\s*reflectVec\s*,\s*viewMatrix\s*\)/g, 'versMonde(reflectVec)'));
      Object.assign(s.uniforms, U);
      if (o.monde) s.uniforms.uMonde = o.monde;
      if (o.ecl) s.uniforms.uEcl = o.ecl;
      if (o.coupe) Object.assign(s.uniforms, o.coupe);
      if (o.mouille) s.uniforms.uMouille = { value: o.mouille };
      if (o.couches) { s.uniforms.uCC = A.cc; s.uniforms.uCP = A.cp; s.uniforms.uMet = A.met; }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VS_P).replace('#include <fog_vertex>', '#include <fog_vertex>' + VS_F);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FS_P).replace('#include <map_fragment>', FS_MAP).replace('#include <roughnessmap_fragment>', FS_RUG).replace('#include <metalnessmap_fragment>', FS_MET)
        .replace('#include <normal_fragment_maps>', FS_NOR).replace('#include <lights_fragment_maps>', FS_LUM.replace('uSDz', '2.5')).replace('#include <emissivemap_fragment>', o.ecl ? '#include <emissivemap_fragment>\n { float fz = 1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.); totalEmissiveRadiance += uEcl * (0.22 + 2.6 * fz * fz + 2.2 * dot(diffuseColor.rgb, vec3(.333))); }' : '#include <emissivemap_fragment>\n totalEmissiveRadiance += uEcl;');
    };
    m.customProgramCacheKey = () => Object.keys(def).sort().map((k) => k + def[k]).join('|');
    return m;
  };

  /* ---------------------------------------------------------------- textures */
  const txC = new Map();
  let aniso = 4;
  function image(url) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(() => res(im), () => res(im)) : res(im)); im.onerror = () => rej(new Error('image ' + url)); im.src = url; }); }
  function reduit(im, k) { if (k >= 1) return im; const c = document.createElement('canvas'); c.width = Math.max(4, im.width * k); c.height = Math.max(4, im.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; }
  A.texture = function (n, srgb, k = 1, rep = true) {
    const key = n + k; if (txC.has(key)) return txC.get(key);
    const p = image('assets/' + n + V).then((im) => { const t = new T.Texture(reduit(im, k)); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = aniso; t.needsUpdate = true; return t; });
    txC.set(key, p); p.catch(() => txC.delete(key)); return p;
  };
  const sol = {};
  // charge les matières nécessaires (couleur + relief) ; renvoie quand tout est prêt
  A.charge = (slots) => Promise.all([...new Set(slots)].map(async (n) => { if (sol[n]) return; const k = A.q >= 2 ? 1 : 0.5; const [c, p] = await Promise.all([A.texture('mat/' + n + '_c.webp', true, k), A.texture('mat/' + n + '_p.webp', false, k)]); sol[n] = { c, p }; }));
  A.libere = (garde) => { for (const n in sol) if (!garde.includes(n)) { sol[n].c.dispose(); sol[n].p.dispose(); delete sol[n]; for (const k of [...txC.keys()]) if (k.startsWith('mat/' + n + '_')) txC.delete(k); } };
  A.taille = (n) => (A.inf.mat[n] ? A.inf.mat[n].t : 2.5);
  A.albedo = (n) => (A.inf.mat[n] ? A.inf.mat[n].a : [0.4, 0.4, 0.4]);

  // matériau d'une surface du niveau (sol, mur, plafond)
  A.surface = function (n, o = {}) {
    const s = sol[n], i = A.inf.mat[n];
    const m = new T.MeshStandardMaterial({ map: s.c, normalMap: s.p, normalScale: new T.Vector2(1, 1), roughness: 1, metalness: i.m > 0.05 ? i.m : 0, vertexColors: !!o.vc, envMap: o.env || null, side: o.side || T.FrontSide });
    if (o.lm) m.lightMap = o.lm;
    return A.patche(m, { p3: true, macro: o.macro === false ? 0 : i.r, mouille: o.mouille, reflet: o.reflet && A.q > 0, lm: !!o.lm });
  };

  /* ---------------------------------------------------------------- matériaux partagés des objets */
  A.cc = { value: null }; A.cp = { value: null }; A.met = { value: new Float32Array(32) };
  async function couches() {
    const [c, p] = await Promise.all([image('assets/mat/couches_c.webp' + V), image('assets/mat/couches_p.webp' + V)]);
    const n = A.inf.couches.length, S = A.q >= 1 ? 512 : 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d', { willReadFrequently: true });
    const cons = (im, srgb, extra) => {
      const d = new Uint8Array(S * S * 4 * (n + 1));
      for (let i = 0; i < n; i++) { x.drawImage(im, 0, i * 512, 512, 512, 0, 0, S, S); d.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); }
      for (let i = 0; i < S * S; i++) d.set(extra, (n * S * S + i) * 4); // couche « lisse » (verre noir, vernis)
      const t = new T.DataArrayTexture(d, S, S, n + 1); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
    };
    A.cc.value = cons(c, true, [255, 255, 255, 255]); A.cp.value = cons(p, false, [128, 128, 14, 255]);
    A.inf.couches.forEach((k, i) => { A.met.value[i] = A.inf.mat[k].m; }); A.met.value[n] = 0;
  }
  const mats = {};
  const LUMI = 2.0;
  // clés : couches, planche, ecran, tableaux, feuilles, verre, cristal, lum
  A.matObjet = function (k, monde) {
    const key = k + (monde ? '@' : ''); if (mats[key]) return mats[key];
    let m; const o = { monde };
    const env = DJ.GFX.envL || DJ.GFX.env;
    if (k === 'couches') { m = new T.MeshStandardMaterial({ vertexColors: true, map: A.blanc, normalMap: A.plat, normalScale: new T.Vector2(0.8, 0.8), envMap: env }); A.patche(m, { couches: true, p3: true, monde }); }
    else if (k === 'planche') { m = new T.MeshStandardMaterial({ vertexColors: true, map: A.pl, roughness: 0.55, envMap: env }); A.patche(m, o); }
    else if (k === 'ecran') { m = new T.MeshStandardMaterial({ vertexColors: false, map: A.pl, emissiveMap: A.pl, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: 0.2, color: 0x222222, envMap: env }); A.patche(m, o); }
    else if (k === 'tableaux') { m = new T.MeshStandardMaterial({ map: A.tb, roughness: 0.5, envMap: env }); A.patche(m, o); }
    else if (k === 'feuilles') { m = new T.MeshStandardMaterial({ vertexColors: true, map: A.fe, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.75, envMap: env }); A.patche(m, o); }
    else if (k === 'verre') { m = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.22, roughness: 0.04, depthWrite: false, side: T.DoubleSide, envMap: env, envMapIntensity: 2.2 }); A.patche(m, o); }
    else if (k === 'cristal') { m = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0x9ad8ff, emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.1, envMap: env, envMapIntensity: 3 }); A.patche(m, o); }
    else m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
    m.name = key; m.userData.partage = true;
    return (mats[key] = m);
  };
  A.majEnv = (env) => { for (const k in mats) if (mats[k].isMeshStandardMaterial) { mats[k].envMap = env; } };

  /* ---------------------------------------------------------------- modèles */
  const glC = new Map();
  A.modele = function (n) {
    if (glC.has(n)) return glC.get(n);
    const p = fetch('assets/' + n + '.glz' + V).then((r) => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).then((b) => { const u = new Uint8Array(b); return u[0] === 0x1f ? T.gunzip(u) : u; })
      .then((u) => new Promise((res, rej) => new T.GLTFLoader().parse(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength), '', res, rej)));
    glC.set(n, p); p.catch(() => glC.delete(n)); return p;
  };
  const OBJ = (A.OBJ = {}); // nom → { cle: BufferGeometry (float), … }
  const cleDe = (s) => (s.startsWith('lum_') ? 'lum' : ['planche', 'ecran', 'tableaux', 'feuilles', 'verre', 'cristal'].includes(s) ? s : 'couches');
  function extrait(meshes) { // liste de THREE.Mesh → { clé: {p,n,u,c,k,i} } en tableaux simples
    const R = {};
    for (const m of meshes) {
      const s = m.material.name, k = cleDe(s), g = m.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, C = g.attributes.color, n = P.count, b = (R[k] = R[k] || { p: [], n: [], u: [], c: [], k: [], i: [], nv: 0 });
      let co = 1, lum = null; const col = new T.Color();
      if (k === 'couches') { co = A.inf.couches.indexOf(s); if (co < 0) co = A.inf.couches.length; }
      if (k === 'lum') lum = col.setHex(parseInt(s.slice(4), 16)).multiplyScalar(LUMI).clone();
      for (let i = 0; i < n; i++) {
        b.p.push(P.getX(i), P.getY(i), P.getZ(i)); b.n.push(N.getX(i), N.getY(i), N.getZ(i)); b.u.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0); b.k.push(co);
        if (lum) b.c.push(lum.r, lum.g, lum.b); else if (C) { const r = C.getX(i), q = C.getY(i), z = C.getZ(i); b.c.push(r * r, q * q, z * z); } else b.c.push(1, 1, 1); // racine carrée → linéaire
      }
      for (let i = 0; i < g.index.count; i++) b.i.push(g.index.getX(i) + b.nv);
      b.nv += n;
    }
    for (const k in R) { const b = R[k]; R[k] = { p: new Float32Array(b.p), n: new Float32Array(b.n), u: new Float32Array(b.u), c: new Float32Array(b.c), k: new Float32Array(b.k), i: new Uint32Array(b.i), nv: b.nv }; }
    return R;
  }
  function geo(b, k) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.BufferAttribute(b.u, 2)); g.setAttribute('color', new T.BufferAttribute(b.c, 3)); if (k === 'couches') g.setAttribute('couche', new T.BufferAttribute(b.k, 1));
    g.setIndex(new T.BufferAttribute(b.nv < 65536 ? new Uint16Array(b.i) : b.i, 1)); g.computeBoundingSphere(); return g;
  }
  A.geo = geo;
  // instance mobile d'un objet (portes, véhicules, objets à ramasser…)
  A.objet = function (n, monde) {
    const o = OBJ[n], g = new T.Group(); if (!o) { console.warn('objet absent', n); return g; }
    o.g = o.g || {}; for (const k in o.b) { o.g[k] = o.g[k] || geo(o.b[k], k); const m = new T.Mesh(o.g[k], A.matObjet(k, monde)); m.userData.partage = true; if (k === 'verre') m.renderOrder = 4; g.add(m); }
    return g;
  };
  A.boite = (n) => { const o = OBJ[n]; if (o.bb) return o.bb; const b = new T.Box3(), v = new T.Vector3(); for (const k in o.b) { const p = o.b[k].p; for (let i = 0; i < p.length; i += 3) b.expandByPoint(v.set(p[i], p[i + 1], p[i + 2])); } return (o.bb = b); };

  /* assemblage du décor fixe : tout est fusionné par matériau et par secteur ; version légère au loin */
  A.Assemblage = function (pas = 15) { this.pas = pas; this.S = new Map(); this.tout = []; };
  A.Assemblage.prototype.pose = function (n, x, y, z, ry = 0, s = 1, teinte = null, sec) {
    const o = OBJ[n]; if (!o) { console.warn('objet absent', n); return; }
    const k = sec || Math.floor(x / this.pas) + '_' + Math.floor(z / this.pas); let S = this.S.get(k); if (!S) this.S.set(k, (S = []));
    const sx = Array.isArray(s) ? s[0] : s, sy = Array.isArray(s) ? s[1] : s, sz = Array.isArray(s) ? s[2] : s;
    S.push([n, x, y, z, ry, sx, sy, sz, teinte ? new T.Color(teinte) : null]); this.tout.push([n, x, y, z, ry, [sx, sy, sz], sec === 'fond']);
  };
  function fusionne(L, loin) {
    const R = {};
    for (const it of L) { const o = OBJ[loin && OBJ[it[0] + '@'] ? it[0] + '@' : it[0]].b; for (const k in o) { const r = (R[k] = R[k] || { nv: 0, ni: 0 }); r.nv += o[k].nv; r.ni += o[k].i.length; } }
    for (const k in R) { const r = R[k]; Object.assign(r, { p: new Float32Array(r.nv * 3), n: new Int8Array(r.nv * 4), u: new Float32Array(r.nv * 2), c: k === 'lum' ? new Float32Array(r.nv * 3) : new Uint8Array(r.nv * 4), k: new Uint8Array(r.nv), i: r.nv < 65536 ? new Uint16Array(r.ni) : new Uint32Array(r.ni), a: 0, b: 0 }); }
    for (const [n, x, y, z, ry, sx, sy, sz, te] of L) {
      const o = OBJ[loin && OBJ[n + '@'] ? n + '@' : n].b, c = Math.cos(ry), s = Math.sin(ry), mi = sx * sy * sz < 0;
      for (const k in o) {
        const q = o[k], r = R[k], a = r.a;
        for (let i = 0; i < q.nv; i++) {
          const px = q.p[i * 3] * sx, pz = q.p[i * 3 + 2] * sz; r.p[(a + i) * 3] = x + px * c + pz * s; r.p[(a + i) * 3 + 1] = y + q.p[i * 3 + 1] * sy; r.p[(a + i) * 3 + 2] = z - px * s + pz * c;
          let nx = q.n[i * 3] / sx, ny = q.n[i * 3 + 1] / sy, nz = q.n[i * 3 + 2] / sz; const l = 127 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l; r.n[(a + i) * 4] = nx * c + nz * s; r.n[(a + i) * 4 + 1] = ny; r.n[(a + i) * 4 + 2] = -nx * s + nz * c;
          r.u[(a + i) * 2] = q.u[i * 2]; r.u[(a + i) * 2 + 1] = q.u[i * 2 + 1]; r.k[a + i] = q.k[i];
          if (k === 'lum') { r.c[(a + i) * 3] = q.c[i * 3]; r.c[(a + i) * 3 + 1] = q.c[i * 3 + 1]; r.c[(a + i) * 3 + 2] = q.c[i * 3 + 2]; }
          else { const t = te && k === 'couches' ? te : null; r.c[(a + i) * 4] = 255 * Math.min(1, q.c[i * 3] * (t ? t.r : 1)); r.c[(a + i) * 4 + 1] = 255 * Math.min(1, q.c[i * 3 + 1] * (t ? t.g : 1)); r.c[(a + i) * 4 + 2] = 255 * Math.min(1, q.c[i * 3 + 2] * (t ? t.b : 1)); r.c[(a + i) * 4 + 3] = 255; }
        }
        for (let i = 0; i < q.i.length; i += 3) { r.i[r.b + i] = q.i[i] + a; r.i[r.b + i + 1] = q.i[i + (mi ? 2 : 1)] + a; r.i[r.b + i + 2] = q.i[i + (mi ? 1 : 2)] + a; }
        r.a += q.nv; r.b += q.i.length;
      }
    }
    const g = new T.Group();
    for (const k in R) {
      const r = R[k], G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(r.p, 3)); G.setAttribute('normal', new T.BufferAttribute(r.n, 4, true)); G.setAttribute('uv', new T.BufferAttribute(r.u, 2)); G.setAttribute('color', k === 'lum' ? new T.BufferAttribute(r.c, 3) : new T.BufferAttribute(r.c, 4, true)); if (k === 'couches') G.setAttribute('couche', new T.BufferAttribute(r.k, 1)); G.setIndex(new T.BufferAttribute(r.i, 1)); G.computeBoundingSphere();
      const m = new T.Mesh(G, A.matObjet(k)); if (k === 'verre') m.renderOrder = 4; m.matrixAutoUpdate = false; g.add(m);
    }
    return g;
  }
  A.Assemblage.prototype.finit = function () {
    const G = new T.Group(); this.lods = []; this.grp = new Map();
    for (const [k, L] of this.S) {
      const pr = fusionne(L, false), leger = L.some((it) => OBJ[it[0] + '@']); const s = new T.Group(); s.add(pr);
      if (leger && k !== 'fond') { const lo = fusionne(L, true); lo.visible = false; s.add(lo); const b = new T.Box3(); for (const it of L) b.expandByPoint(new T.Vector3(it[1], 1, it[3])); this.lods.push({ b, pr, lo }); }
      this.grp.set(k, s); G.add(s);
    }
    this.S.clear(); return G;
  };
  A.Assemblage.prototype.maj = function (x, z, d) { for (const l of this.lods) { const b = l.b, dx = Math.max(b.min.x - x, 0, x - b.max.x), dz = Math.max(b.min.z - z, 0, z - b.max.z), pres = dx * dx + dz * dz < d * d; if (l.pr.visible !== pres) { l.pr.visible = pres; l.lo.visible = !pres; } } };

  /* ---------------------------------------------------------------- démarrage */
  let init;
  A.init = function (avance) {
    if (init) return init;
    A.blanc = vide(255, 255, 255, 255, true); A.plat = vide(128, 128, 255);
    init = (async () => {
      const r = DJ.GFX.r; aniso = Math.min(A.q >= 1 ? 8 : 2, r.capabilities.getMaxAnisotropy());
      A.inf = await fetch('assets/mat.json' + V).then((x) => x.json()); avance && avance(0.1);
      const at = (n, k) => A.texture('mat/' + n + '.webp', true, k, false);
      let nb = 0; const pas = (p) => p.then((x) => { nb++; avance && avance(0.1 + nb * 0.16); return x; });
      const [pl, tb, fe, , ob] = await Promise.all([pas(at('planche', A.q >= 1 ? 1 : 0.5)), pas(at('tableaux', A.q >= 1 ? 1 : 0.5)), pas(at('feuilles', 1)), pas(couches()), pas(A.modele('objets'))]);
      A.pl = pl; A.tb = tb; A.fe = fe; for (const t of [pl, tb, fe]) t.flipY = false;
      // un nœud du fichier = un objet ; ses enfants sans nœud propre sont ses matières
      const as = ob.parser.associations, noeud = (n) => (as.get(n) || {}).nodes !== undefined;
      ob.scene.updateMatrixWorld(true);
      ob.scene.traverse((n) => { if (!noeud(n)) return; const L = n.isMesh ? [n] : n.children.filter((c) => c.isMesh && !noeud(c)); if (L.length) OBJ[n.userData.name || n.name] = { b: extrait(L), pos: n.getWorldPosition(new T.Vector3()) }; });
      A.pret = true; avance && avance(1);
    })();
    init.catch(() => { init = null; });
    return init;
  };
})();
