shader_type spatial;
// Pierres des tours et morceaux de colosse. INSTANCE_CUSTOM : décalage de matière (xyz), lueur quand la tour se relève (w).
#include "res://shaders/roc.gdshaderinc"
uniform float echelle = 0.55; uniform float eclat = 0.0; uniform vec3 lueur : source_color = vec3(1.0, 0.45, 0.14);
varying vec3 v_pos; varying vec3 v_n; varying vec3 v_haut; varying float v_l; varying vec3 v_t;
void vertex() {
	vec3 e = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz));
	v_pos = VERTEX * e * echelle + INSTANCE_CUSTOM.xyz * 7.0; v_n = NORMAL; v_haut = normalize(mat3(MODEL_MATRIX) * (NORMAL / e)); v_l = INSTANCE_CUSTOM.w; v_t = INSTANCE_CUSTOM.xyz;
}
void fragment() {
	vec3 pli; vec4 c = roc(v_pos, normalize(v_n), pli); vec3 col = c.rgb * (1.15 + 0.35 * v_t.x) * mix(vec3(1.0, 0.95, 0.86), vec3(0.9, 0.97, 1.0), v_t.y);
	col = mix(col, vec3(0.11, 0.18, 0.05), smoothstep(0.6, 0.95, v_haut.y) * 0.6);
	ALBEDO = col; ROUGHNESS = 0.9; SPECULAR = 0.25; NORMAL = normalize(NORMAL + (VIEW_MATRIX * vec4(pli, 0.0)).xyz * 0.4);
	float bord = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	EMISSION = lueur * (c.a * eclat + v_l * (0.35 + 2.0 * bord + 2.0 * c.a));
}
