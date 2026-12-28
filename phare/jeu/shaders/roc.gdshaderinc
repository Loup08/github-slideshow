// Pierre du colosse (Material Maker) projetée sur trois axes. L'alpha de la couleur garde les fissures.
uniform sampler2D pierre : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D relief : filter_linear_mipmap, repeat_enable;
vec4 roc(vec3 p, vec3 n, out vec3 pli) {
	vec3 w = pow(abs(n), vec3(6.0)); w /= w.x + w.y + w.z + 0.0001;
	vec4 c = texture(pierre, p.zy) * w.x + texture(pierre, p.xz) * w.y + texture(pierre, p.xy) * w.z;
	vec2 a = texture(relief, p.zy).xy * 2.0 - 1.0, b = texture(relief, p.xz).xy * 2.0 - 1.0, d = texture(relief, p.xy).xy * 2.0 - 1.0;
	pli = vec3(0.0, -a.y, a.x) * w.x + vec3(b.x, 0.0, -b.y) * w.y + vec3(d.x, -d.y, 0.0) * w.z; return c;
}
