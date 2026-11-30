// ─────────────────────────────────────────────────────────────
//  PARTICLES · vertex — a shell of points flowing through a
//  noise vector field; repelled (or attracted) by the cursor.
// ─────────────────────────────────────────────────────────────
#include <common>
#include <noise>

uniform float uTime;
uniform float uSize;
uniform float uSpread;
uniform float uFlow;
uniform float uPixelRatio;
uniform vec3  uPointer;   // world-space point under the cursor (z = 0 plane)
uniform float uRepel;     // > 0 repel, < 0 attract
uniform float uPointerVel;
uniform float uScale;

attribute vec4 aRand;
varying float vAlpha;
varying float vTint;

void main() {
  vec3 n = normalize(position);
  vec3 p = n * (1.08 + aRand.x * 0.1) * uScale;

  vec3 q = p * 0.9 + vec3(0.0, uTime * 0.12, uTime * 0.07);
  vec3 flow = snoiseVec3(q);
  p += flow * (0.06 + uFlow * 0.5 * aRand.y);

  // Disperse into a field: each point travels outward along its own path
  vec3 far = n * (2.0 + aRand.z * 5.5) + flow * 1.6;
  p = mix(p, far, uSpread * (0.35 + 0.65 * aRand.w));

  vec4 world = modelMatrix * vec4(p, 1.0);
  vec3 d = world.xyz - uPointer;
  float dist = length(d.xy);
  float field = exp(-dist * dist * 3.2);
  world.xyz += normalize(d + vec3(0.0, 0.0, 0.001)) * field * uRepel * (0.55 + uPointerVel * 2.0);

  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  float size = uSize * (0.35 + aRand.w * aRand.w * 1.4);
  gl_PointSize = size * uPixelRatio * (8.0 / -mv.z);

  float depth = smoothstep(14.0, 3.0, -mv.z);
  vAlpha = (0.35 + 0.65 * aRand.y) * depth * (1.0 + field * abs(uRepel) * 1.5);
  vTint = aRand.z;
}
