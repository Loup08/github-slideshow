shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled, shadows_disabled;
varying float v_h; varying float v_t;
void vertex() {
	vec3 o = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz; v_h = UV.y; v_t = INSTANCE_CUSTOM.x;
	float v = sin(TIME * 1.8 + o.x * 0.35 + o.z * 0.22) * 0.5 + sin(TIME * 3.1 + o.x * 0.9) * 0.2;
	VERTEX *= smoothstep(1.4, 3.6, distance(o, CAMERA_POSITION_WORLD)); // pas de brin devant l'objectif
	VERTEX.xz += vec2(v, v * 0.5) * v_h * v_h * 0.28; NORMAL = vec3(0.0, 1.0, 0.0);
}
void fragment() { vec3 c = mix(vec3(0.05, 0.13, 0.03), mix(vec3(0.30, 0.42, 0.10), vec3(0.55, 0.47, 0.18), v_t), v_h); ALBEDO = c; ROUGHNESS = 1.0; BACKLIGHT = c * 0.5; NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz); }
