shader_type spatial;
// Braise : un cube de charbon fendu, chaud au cœur.
#include "res://shaders/roc.gdshaderinc"
uniform float chaleur = 1.0; varying vec3 v_pos; varying vec3 v_n;
void vertex() { v_pos = VERTEX; v_n = NORMAL; }
void fragment() {
	vec3 pli; vec4 c = roc(v_pos * 1.25 + 0.31, normalize(v_n), pli); float bat = 0.75 + 0.25 * sin(TIME * 3.0 + v_pos.y * 9.0); float bord = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	ALBEDO = mix(vec3(0.42, 0.13, 0.05), vec3(0.75, 0.30, 0.10), c.g); ROUGHNESS = 0.75; NORMAL = normalize(NORMAL + (VIEW_MATRIX * vec4(pli, 0.0)).xyz * 0.25);
	EMISSION = vec3(1.0, 0.30, 0.05) * (0.28 + bord * 0.7) * chaleur + vec3(1.0, 0.55, 0.14) * c.a * 2.6 * bat * chaleur;
}
