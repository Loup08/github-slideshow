shader_type spatial;
uniform sampler2D atlas : source_color, filter_linear_mipmap;
void vertex() { }
void fragment() { ALBEDO = texture(atlas, UV).rgb * vec3(0.62, 0.78, 0.74); ROUGHNESS = 0.45; EMISSION = COLOR.r * vec3(0.1, 0.5, 0.4); }
