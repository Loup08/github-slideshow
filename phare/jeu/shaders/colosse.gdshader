shader_type spatial;
// Le colosse : chaque pierre suit un os calculé par ozz-animation. Les fissures s'embrasent quand il souffre.
#include "res://shaders/roc.gdshaderinc"
uniform sampler2D os_tex : filter_nearest, repeat_disable;
uniform vec3 lueur : source_color = vec3(0.16, 1.0, 0.86);
uniform vec3 colere : source_color = vec3(1.0, 0.34, 0.08);
varying vec3 v_pos; varying vec3 v_n; varying vec3 v_haut; varying float v_lueur; varying float v_eclair; varying float v_brule; varying float v_mal;
void vertex() {
	int l = int(INSTANCE_CUSTOM.x + 0.5); int o = int(CUSTOM0.x * 255.0 + 0.5);
	vec4 a = texelFetch(os_tex, ivec2(o * 3, l), 0), b = texelFetch(os_tex, ivec2(o * 3 + 1, l), 0), c = texelFetch(os_tex, ivec2(o * 3 + 2, l), 0);
	mat4 m = transpose(mat4(a, b, c, vec4(0.0, 0.0, 0.0, 1.0)));
	v_pos = VERTEX; v_n = NORMAL; v_lueur = COLOR.r; v_eclair = INSTANCE_CUSTOM.y; v_brule = INSTANCE_CUSTOM.z; v_mal = INSTANCE_CUSTOM.w;
	VERTEX = (m * vec4(VERTEX, 1.0)).xyz; NORMAL = normalize(mat3(m) * NORMAL); v_haut = normalize(mat3(MODEL_MATRIX) * NORMAL);
	if (COLOR.g > 0.01 && v_mal > COLOR.g) VERTEX = vec3(0.0, 0.3, 0.0); // ce morceau est déjà tombé
}
void fragment() {
	vec3 pli; vec4 c = roc(v_pos * 1.15, normalize(v_n), pli); vec3 col = c.rgb * 0.95;
	col = mix(col, vec3(0.10, 0.17, 0.045), smoothstep(0.45, 0.85, v_haut.y) * 0.75);
	vec3 feu = mix(lueur, colere, smoothstep(0.25, 0.7, v_mal)); float bat = 0.65 + 0.35 * sin(TIME * mix(2.0, 9.0, v_mal) + v_pos.y * 3.0);
	float bord = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	ALBEDO = mix(col, feu, v_lueur); ROUGHNESS = 0.88; SPECULAR = 0.25;
	NORMAL = normalize(NORMAL + (VIEW_MATRIX * vec4(pli, 0.0)).xyz * 0.35 * (1.0 - v_lueur));
	EMISSION = feu * (c.a * c.a * (0.55 + 2.4 * v_mal) * bat + v_lueur * 2.6 * bat) + v_eclair * vec3(1.0, 0.8, 0.45) * (0.22 + bord) + v_brule * vec3(1.6, 0.7, 0.2) * bord + bord * lueur * 0.10;
}
