shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// Lueur au-dessus d'un filon : visible seulement de près.
void fragment() {
	float d = distance(NODE_POSITION_WORLD, CAMERA_POSITION_WORLD); float k = 1.0 - smoothstep(20.0, 34.0, d);
	k *= mix(0.12, 1.0, smoothstep(3.0, 9.0, distance(NODE_POSITION_WORLD.xz, CAMERA_POSITION_WORLD.xz))); // de près, il ne doit pas éblouir
	float b = abs(dot(normalize(NORMAL), VIEW)); float v = 1.0 - UV.y * 2.0; float h = clamp(1.0 - UV.y * 2.0, 0.0, 1.0);
	h = pow(clamp(UV.y * 2.0, 0.0, 1.0), 2.0);
	ALBEDO = vec3(0.10, 0.55, 0.85) * h * pow(b, 1.6) * k * (0.65 + 0.35 * sin(TIME * 2.4 + NODE_POSITION_WORLD.x));
}
