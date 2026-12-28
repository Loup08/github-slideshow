shader_type sky;
uniform float jour = 1.0; uniform float crepuscule = 0.0;
uniform sampler2D nuages : filter_linear_mipmap, repeat_enable;
float h31(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void sky() {
	vec3 d = EYEDIR; float y = max(d.y, 0.0);
	vec3 cj = mix(vec3(0.62, 0.76, 0.84), vec3(0.16, 0.38, 0.66), pow(y, 0.5));
	vec3 cn = mix(vec3(0.075, 0.150, 0.230), vec3(0.012, 0.028, 0.075), pow(y, 0.45));
	vec3 c = mix(cn, cj, jour);
	vec3 s = LIGHT0_ENABLED ? LIGHT0_DIRECTION : vec3(0.0, 1.0, 0.0); float a = dot(d, s);
	c = mix(c, mix(vec3(0.95, 0.42, 0.18), vec3(0.42, 0.18, 0.36), smoothstep(0.0, 0.45, y)), crepuscule * (1.0 - smoothstep(0.0, 0.6, y)) * (0.45 + 0.55 * max(0.0, a)));
	float nuit = 1.0 - jour;
	vec3 q = d * 90.0; vec3 g = floor(q); float t = h31(g); vec3 o = vec3(h31(g + 11.0), h31(g + 23.0), h31(g + 37.0)) * 0.6 + 0.2;
	float e = step(0.955, t) * smoothstep(0.10 + 0.12 * fract(t * 91.0), 0.0, length(fract(q) - o)); e *= 0.65 + 0.35 * sin(TIME * 1.7 + t * 400.0);
	c += e * 1.6 * nuit * nuit * smoothstep(0.03, 0.3, y) * mix(vec3(1.0, 0.85, 0.7), vec3(0.7, 0.85, 1.0), fract(t * 57.0));
	float disque = smoothstep(0.9990, 0.9994, a);
	c += disque * mix(vec3(0.95, 0.96, 0.88), vec3(1.0, 0.9, 0.7) * 2.0, jour) + pow(max(a, 0.0), 90.0) * mix(vec3(0.16, 0.22, 0.30), vec3(0.5, 0.38, 0.2), jour);
	if (d.y > 0.01) {
		vec2 u = d.xz / (d.y + 0.18) * 0.09; float n = texture(nuages, u + TIME * 0.0012).r * 0.62 + texture(nuages, u * 2.7 - TIME * 0.002).r * 0.38;
		float k = smoothstep(0.50, 0.74, n) * smoothstep(0.01, 0.16, d.y);
		vec3 cc = mix(vec3(0.060, 0.095, 0.15) + pow(max(a, 0.0), 6.0) * vec3(0.10, 0.13, 0.17), vec3(0.93, 0.94, 0.95), jour);
		cc = mix(cc, vec3(0.95, 0.50, 0.32), crepuscule * 0.7); c = mix(c, cc, k * 0.85);
	}
	COLOR = c;
}
