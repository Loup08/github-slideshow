shader_type spatial;
// Peau animée par ozz-animation : 3 pixels par os, une ligne par acteur.
uniform sampler2D os_tex : filter_nearest, repeat_disable;
uniform sampler2D atlas : source_color, filter_linear_mipmap;
uniform vec3 teinte : source_color = vec3(1.0);
uniform vec3 yeux : source_color = vec3(0.25, 1.0, 0.85);
uniform float mouille = 0.0;
uniform bool seul = false;
uniform float ligne_seule = 0.0;
varying float v_oeil; varying float v_eclair; varying float v_fondu; varying vec3 v_pos;
mat4 os_mat(int o, int l) {
	vec4 a = texelFetch(os_tex, ivec2(o * 3, l), 0), b = texelFetch(os_tex, ivec2(o * 3 + 1, l), 0), c = texelFetch(os_tex, ivec2(o * 3 + 2, l), 0);
	return transpose(mat4(a, b, c, vec4(0.0, 0.0, 0.0, 1.0)));
}
void vertex() {
	int l = int((seul ? ligne_seule : INSTANCE_CUSTOM.x) + 0.5);
	ivec4 o = ivec4(CUSTOM0 * 255.0 + 0.5); vec4 p = CUSTOM1;
	mat4 m = os_mat(o.x, l) * p.x;
	if (p.y > 0.0) m += os_mat(o.y, l) * p.y;
	if (p.z > 0.0) m += os_mat(o.z, l) * p.z;
	if (p.w > 0.0) m += os_mat(o.w, l) * p.w;
	v_pos = VERTEX;
	VERTEX = (m * vec4(VERTEX, 1.0)).xyz; NORMAL = normalize(mat3(m) * NORMAL);
	v_oeil = COLOR.r; v_eclair = seul ? 0.0 : INSTANCE_CUSTOM.y; v_fondu = seul ? 0.0 : INSTANCE_CUSTOM.z;
}
void fragment() {
	vec3 c = texture(atlas, UV).rgb * teinte;
	float bas = 1.0 - smoothstep(0.0, 1.7, v_pos.y);
	c = mix(c, c * vec3(0.30, 0.52, 0.46), mouille * (0.35 + 0.65 * bas)); // algues et eau
	ALBEDO = c; ROUGHNESS = mix(0.8, 0.34, mouille); SPECULAR = 0.4;
	float bord = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = v_oeil * yeux * 3.0 + v_eclair * vec3(1.0, 0.75, 0.35) * (0.4 + bord) + bord * mouille * vec3(0.03, 0.10, 0.11) + v_fondu * vec3(1.6, 0.7, 0.2) * bord;
}
