shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
// Sol creusable : la couche se déduit de la pente, de l'altitude et de la profondeur sous la surface d'origine.
uniform sampler2DArray couleur : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2DArray relief : filter_linear_mipmap, repeat_enable;
uniform sampler2D origine : filter_linear, repeat_disable; // hauteur avant tout coup de pioche
uniform sampler2D piste : filter_linear, repeat_disable;
varying vec3 v_monde; varying vec3 v_norm;
void vertex() { v_monde = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; v_norm = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment() {
	vec3 n = normalize(v_norm); vec3 p = v_monde;
	vec2 uv0 = (p.xz + 128.5) / 256.0;
	float h0 = texture(origine, uv0).r; float prof = h0 - p.y;
	vec4 g = texture(couleur, vec3(p.xz * 0.021, 0.0)); // grande échelle, casse la répétition
	float bruit = g.g * 2.2;
	float creuse = smoothstep(0.35, 0.8, prof);
	float pente = 1.0 - n.y;
	float roche = smoothstep(0.24, 0.42, pente + (bruit - 0.6) * 0.18);
	float sable = 1.0 - smoothstep(1.6, 3.0, p.y + (bruit - 0.6) * 1.6);
	float chemin = texture(piste, uv0).r * (1.0 - creuse) * (1.0 - roche);
	// Dessus : herbe ou sable. Flancs : roche ou terre fraîche.
	vec2 uh = p.xz * 0.16;
	float cd = mix(0.0, 2.0, step(0.5, sable));
	vec3 dessus = mix(texture(couleur, vec3(uh, 0.0)).rgb, texture(couleur, vec3(uh, 2.0)).rgb, clamp(max(sable, chemin * 0.75), 0.0, 1.0));
	vec3 rd = mix(texture(relief, vec3(uh, 0.0)).xyz, texture(relief, vec3(uh, 2.0)).xyz, max(sable, chemin));
	vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
	vec2 uc = abs(n.x) > abs(n.z) ? p.zy : p.xy; uc = mix(uc, p.xz, step(0.72, abs(n.y))) * 0.17;
	float couche = prof > 2.6 + bruit ? 1.0 : 3.0; // terre près de la surface, roche plus bas
	couche = mix(1.0, couche, step(0.5, creuse));
	vec3 flanc = texture(couleur, vec3(uc, couche)).rgb; vec3 rf = texture(relief, vec3(uc, couche)).xyz;
	flanc *= mix(1.0, 0.85 + 0.3 * sin(p.y * 2.3 + bruit * 5.0) * 0.5, 0.5);
	float f = clamp(max(roche, creuse), 0.0, 1.0);
	vec3 c = mix(dessus * mix(vec3(1.15, 1.05, 0.9), vec3(0.75, 0.95, 0.9), clamp(bruit, 0.0, 1.0)), flanc, f);
	float mousse = (1.0 - creuse) * roche * smoothstep(0.55, 0.9, n.y + bruit * 0.25);
	c = mix(c, vec3(0.13, 0.19, 0.06), mousse * 0.5);
	float humide = 1.0 - smoothstep(0.1, 1.5, p.y);
	c *= mix(1.0, 0.5, humide);
	c *= mix(1.0, 0.42, creuse * smoothstep(3.0, 7.5, prof)); // sous l'île, le ciel n'éclaire plus
	ALBEDO = c; ROUGHNESS = mix(0.95, 0.35, humide); SPECULAR = mix(0.25, 0.5, humide);
	vec3 r = mix(rd, rf, f) * 2.0 - 1.0;
	vec3 nb = normalize(n + (vec3(r.x, 0.0, -r.y) * (1.0 - abs(n.y) * 0.3)) * 0.75);
	NORMAL = normalize((VIEW_MATRIX * vec4(nb, 0.0)).xyz);
	AO = mix(1.0, 0.55, creuse * smoothstep(0.0, 6.0, prof)); AO_LIGHT_AFFECT = 0.5;
}
