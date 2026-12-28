shader_type spatial;
// Grands cristaux de la grotte : cœur lumineux, facettes et reflets.
uniform vec3 teinte : source_color = vec3(0.05, 0.75, 0.80);
varying vec3 v_o;
void vertex() { v_o = VERTEX; }
void fragment() {
	float f = clamp(dot(normalize(NORMAL), VIEW), 0.0, 1.0); vec3 w = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
	float facette = 0.5 + 0.5 * sin(dot(w, vec3(7.0, 3.0, 5.0)) * 3.0); float bat = 0.85 + 0.15 * sin(TIME * 1.3 + NODE_POSITION_WORLD.x * 2.0);
	ALBEDO = teinte * 0.6; ROUGHNESS = 0.08; SPECULAR = 0.8; METALLIC = 0.0;
	EMISSION = (teinte * (0.35 + 0.75 * facette) + vec3(0.35, 1.0, 0.9) * pow(1.0 - f, 2.5) * 0.9 + teinte * exp(-v_o.y * 1.4) * 0.5) * bat;
}
