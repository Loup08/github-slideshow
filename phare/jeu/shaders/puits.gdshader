shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// Lumière de la grotte qui monte par le puits.
void fragment() {
	float b = abs(dot(normalize(NORMAL), VIEW)); float h = clamp(UV.y * 2.0, 0.0, 1.0);
	float r = 0.75 + 0.25 * sin(UV.x * 38.0 + TIME * 0.4) * sin(UV.x * 17.0 - TIME * 0.27);
	r *= mix(0.3, 1.0, smoothstep(3.0, 9.0, distance(NODE_POSITION_WORLD.xz, CAMERA_POSITION_WORLD.xz)));
	ALBEDO = vec3(0.04, 0.42, 0.42) * pow(h, 1.7) * smoothstep(0.0, 0.12, 1.0 - h) * pow(b, 1.8) * r;
}
