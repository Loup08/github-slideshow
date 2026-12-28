shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_always;
// Le lac sous l'île : eau turquoise éclairée par le fond.
uniform sampler2D ondes : filter_linear_mipmap, repeat_enable;
varying vec3 v_m;
void vertex() { v_m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 a = texture(ondes, v_m.xz * 0.11 + TIME * vec2(0.012, 0.009)).xy, b = texture(ondes, v_m.xz * 0.23 - TIME * vec2(0.015, 0.006)).xy; vec2 n = (a + b - 1.0) * 0.5;
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(n.x, 1.0, n.y)), 0.0)).xyz);
	float fil = pow(1.0 - abs(a.x + b.y - 1.0) * 2.2, 8.0); float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	ALBEDO = vec3(0.01, 0.22, 0.26); ROUGHNESS = 0.05; SPECULAR = 0.7; EMISSION = vec3(0.02, 0.34, 0.38) + vec3(0.15, 0.85, 0.8) * clamp(fil, 0.0, 1.0) * 0.55 + vec3(0.1, 0.5, 0.55) * fr * 0.6; ALPHA = 0.74 + fr * 0.2;
}
