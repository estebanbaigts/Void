// ─────────────────────────────────────────────────────────────
//  BLOB · vertex
//  A unit icosphere is (1) morphed between analytic shapes,
//  (2) displaced by domain-warped simplex noise, (3) pulled by
//  the cursor and (4) rippled by clicks. Normals are rebuilt
//  per-vertex with finite differences on the tangent plane.
// ─────────────────────────────────────────────────────────────
#include <common>
#include <noise>

uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uRidge;
uniform float uShape;
uniform float uTwist;
uniform float uSeed;
uniform vec3  uHit;          // local-space direction of the cursor
uniform float uHitStrength;
uniform float uHitRadius;
uniform vec4  uRipples[4];   // xyz = local dir, w = birth time
uniform float uRippleAmp;

varying vec3 vNormalW;
varying vec3 vPosW;
varying float vField;
varying float vPull;
varying vec3 vDir;

vec3 shapeOf(vec3 n) {
  vec3 a = abs(n);
  vec3 cube = n / max(a.x, max(a.y, a.z)) * 0.74;
  cube = mix(cube, n * 0.86, 0.22);                          // keep edges soft
  vec3 octa = n / (a.x + a.y + a.z) * 1.32;
  octa = mix(octa, n * 0.95, 0.16);                          // soften the crease
  float lon = atan(n.z, n.x);
  float c = sqrt(max(1.0 - n.y * n.y, 0.0));                 // cos(lat), pole-safe
  vec3 bloom = n * (0.92 + 0.26 * sin(lon * 5.0) * c * c + 0.12 * n.y * n.y);

  float s = mod(uShape, 4.0);
  vec3 p = n;
  p = mix(p, cube,  smoothstep(0.0, 1.0, clamp(s, 0.0, 1.0)));
  p = mix(p, octa,  smoothstep(0.0, 1.0, clamp(s - 1.0, 0.0, 1.0)));
  p = mix(p, bloom, smoothstep(0.0, 1.0, clamp(s - 2.0, 0.0, 1.0)));
  p = mix(p, n,     smoothstep(0.0, 1.0, clamp(s - 3.0, 0.0, 1.0)));
  return p;
}

float noiseField(vec3 n) {
  float t = uTime;
  vec3 q = n * uFreq + uSeed;
  float warp = snoise(q * 0.55 + vec3(0.0, t * 0.35, 0.0));
  float smoothN = snoise(q + warp * 0.85 + vec3(t * 0.4, -t * 0.2, t * 0.3));
  float ridged = 1.0 - abs(snoise(q * 1.6 + warp * 0.5 - t * 0.25));
  ridged = ridged * ridged * 1.35 - 0.45;
  return mix(smoothN, ridged, uRidge);
}

float rippleField(vec3 n) {
  float r = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = uTime - uRipples[i].w;
    if (age < 0.0 || age > 4.0) continue;
    float d = acos(clamp(dot(n, uRipples[i].xyz), -1.0, 1.0));
    float front = age * 1.4;
    float env = exp(-pow((d - front) * 3.2, 2.0)) * exp(-age * 1.1);
    r += sin((d - front) * 22.0) * env;
  }
  return r * uRippleAmp;
}

vec3 displaced(vec3 n, out float field, out float pull) {
  field = noiseField(n);
  float g = distance(n, uHit) / uHitRadius;
  pull = exp(-g * g) * uHitStrength;
  float disp = 1.0 + uAmp * field + pull * 0.32 + rippleField(n);
  vec3 p = shapeOf(n) * disp;
  p.xz = rot2(p.y * uTwist) * p.xz;
  return p;
}

void main() {
  vec3 n = normalize(position);
  vec3 up = abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t = normalize(cross(n, up));
  vec3 b = cross(n, t);
  const float eps = 0.006;

  float f0, f1, f2, p0, p1, p2;
  vec3 P  = displaced(n, f0, p0);
  vec3 Pt = displaced(normalize(n + t * eps), f1, p1);
  vec3 Pb = displaced(normalize(n + b * eps), f2, p2);
  vec3 nrm = normalize(cross(Pt - P, Pb - P));

  vec4 world = modelMatrix * vec4(P, 1.0);
  vPosW = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * nrm);
  vField = f0;
  vPull = p0;
  vDir = n;
  gl_Position = projectionMatrix * viewMatrix * world;
}
