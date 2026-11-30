// ─────────────────────────────────────────────────────────────
//  Procedural studio environment — no HDRI, pure maths.
//  Soft-box strips on a black stage give the chrome its reflections.
// ─────────────────────────────────────────────────────────────
uniform float uEnvRot;
uniform float uEnvWarm;

float softRect(vec2 p, vec2 c, vec2 halfSize, float soft) {
  vec2 d = abs(p - c) - halfSize;
  float o = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  return 1.0 - smoothstep(-soft, soft, o);
}

vec3 studioEnv(vec3 dir, float time) {
  dir.xz = rot2(uEnvRot) * dir.xz;
  float lon = atan(dir.z, dir.x);          // [-PI, PI]
  float lat = asin(clamp(dir.y, -1.0, 1.0)); // [-PI/2, PI/2]
  vec2 ll = vec2(lon, lat);

  vec3 col = vec3(0.0);

  // Overhead light ceiling strip
  col += vec3(1.0) * 2.6 * softRect(ll, vec2(0.0, 1.25), vec2(PI, 0.12), 0.08);
  // Key soft box (top right)
  col += vec3(1.0, 0.98, 0.95) * 3.2 * softRect(ll, vec2(-1.1, 0.45), vec2(0.28, 0.42), 0.05);
  // Thin vertical rim strips
  col += vec3(0.85, 0.9, 1.0) * 2.4 * softRect(ll, vec2(1.9, 0.15), vec2(0.035, 0.7), 0.02);
  col += vec3(1.0) * 1.4 * softRect(ll, vec2(-2.6, 0.1), vec2(0.02, 0.9), 0.015);
  // Warm accent kicker
  col += vec3(1.0, 0.55, 0.3) * uEnvWarm * 1.6 * softRect(ll, vec2(2.7, -0.15), vec2(0.18, 0.12), 0.08);

  // Front panel behind the camera — gives the facing side a broad reflection
  col += vec3(0.9, 0.93, 1.0) * 0.55 * softRect(ll, vec2(1.35, 0.3), vec2(0.5, 0.28), 0.25);
  // Ground bounce so lower faces never die to pure black
  col += vec3(0.16, 0.16, 0.18) * softRect(ll, vec2(0.0, -1.0), vec2(PI, 0.35), 0.35);
  // Faint ambient dome
  col += vec3(0.05) * smoothstep(-0.2, 1.2, lat);

  // Horizon haze and a very dark floor gradient
  float horizon = exp(-abs(lat + 0.04) * 14.0);
  col += vec3(0.55, 0.6, 0.7) * horizon * 0.22;
  col += vec3(0.02) * smoothstep(-0.2, -1.4, lat);

  // Slow liquid caustic bands crossing the ceiling (gives life to the reflections)
  float bands = sin(lon * 3.0 + lat * 6.0 + time * 0.25) * 0.5 + 0.5;
  col += vec3(0.08) * pow(bands, 8.0) * smoothstep(0.0, 0.9, lat);

  return col;
}
