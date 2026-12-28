shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec3 teinte : source_color = vec3(1.0, 0.85, 0.55); uniform float force = 0.5;
uniform sampler2D bruit : filter_linear_mipmap, repeat_enable;
varying vec3 v_m;
void vertex() { v_m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float b = abs(dot(normalize(NORMAL), VIEW)); float l = 1.0 - UV.y;
	float n = 0.65 + 0.7 * texture(bruit, v_m.xz * 0.012 + v_m.y * 0.02 + TIME * 0.01).r;
	ALBEDO = teinte * pow(b, 2.2) * pow(l, 1.4) * force * n;
}
