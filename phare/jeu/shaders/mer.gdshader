shader_type spatial;
render_mode blend_mix, depth_draw_always, cull_disabled, specular_schlick_ggx;
uniform sampler2D origine : filter_linear, repeat_disable;
uniform sampler2D ondes : filter_linear_mipmap, repeat_enable;
uniform vec3 fond : source_color = vec3(0.01, 0.07, 0.10);
uniform vec3 clair : source_color = vec3(0.05, 0.30, 0.32);
uniform vec3 ecume : source_color = vec3(0.75, 0.85, 0.88);
uniform float jour = 1.0;
varying vec3 v_m;
void vertex() {
	v_m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float t = TIME;
	float a = 0.16; float l = length(v_m.xz);
	v_m.y += (sin(v_m.x * 0.21 + t * 0.9) + sin(v_m.z * 0.17 - t * 0.7) + sin((v_m.x + v_m.z) * 0.11 + t * 0.5)) * a;
	VERTEX = (inverse(MODEL_MATRIX) * vec4(v_m, 1.0)).xyz;
}
void fragment() {
	vec2 uv0 = (v_m.xz + 128.5) / 256.0; float dedans = step(abs(uv0.x - 0.5), 0.49) * step(abs(uv0.y - 0.5), 0.49);
	float h = mix(-7.0, texture(origine, uv0).r, dedans); float prof = max(0.0, v_m.y - h);
	vec2 a = texture(ondes, v_m.xz * 0.035 + TIME * vec2(0.010, 0.007)).xy, b = texture(ondes, v_m.xz * 0.09 - TIME * vec2(0.013, 0.004)).xy;
	vec2 n = (a + b - 1.0) * 0.55;
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(n.x, 1.0, n.y)), 0.0)).xyz);
	vec3 c = mix(clair, fond, smoothstep(0.0, 5.5, prof));
	float bord = 1.0 - smoothstep(0.0, 0.55, prof);
	float vague = smoothstep(0.72, 1.0, sin(prof * 2.6 + TIME * 1.1 + a.x * 5.0)) * (1.0 - smoothstep(0.4, 2.8, prof));
	float e = clamp(bord + vague * smoothstep(0.42, 0.6, b.y + a.x * 0.2), 0.0, 1.0) * dedans;
	ALBEDO = mix(c, ecume, e * 0.85); ROUGHNESS = mix(0.09, 0.7, e); SPECULAR = 0.6; METALLIC = 0.0;
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	EMISSION = mix(vec3(0.02, 0.045, 0.075), vec3(0.22, 0.34, 0.42), jour) * fr;
	ALPHA = clamp(mix(0.55, 0.97, smoothstep(0.0, 3.0, prof)) + e * 0.4 + fr * 0.3, 0.0, 1.0);
}
