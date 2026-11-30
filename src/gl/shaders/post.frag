// ─────────────────────────────────────────────────────────────
//  POST · composite — liquid UV distortion around the cursor,
//  velocity-driven chromatic split, lens warp, tone map, grain.
// ─────────────────────────────────────────────────────────────
#include <common>
#include <noise>

uniform sampler2D tScene;
uniform vec2  uResolution;
uniform vec2  uPointer;     // uv space
uniform vec2  uPointerVel;  // uv / frame (smoothed)
uniform float uTime;
uniform float uLiquid;
uniform float uAberration;
uniform float uWarp;
uniform float uGrain;
uniform float uFlash;
uniform float uReveal;
uniform float uVignette;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;

  // Barrel / tunnel warp used during scene transitions
  vec2 cc = uv - 0.5;
  float r2 = dot(cc * vec2(aspect, 1.0), cc * vec2(aspect, 1.0));
  uv = 0.5 + cc * (1.0 - uWarp * 0.35 * r2) / (1.0 + uWarp * 0.25);

  // Liquid lens following the cursor
  vec2 toP = (uv - uPointer) * vec2(aspect, 1.0);
  float d = length(toP);
  float speed = length(uPointerVel);
  float lens = exp(-d * d * 14.0);
  vec2 dir = toP / max(d, 1e-4);
  uv -= dir / vec2(aspect, 1.0) * lens * uLiquid * (0.012 + speed * 0.9);
  uv -= uPointerVel * lens * uLiquid * 2.5;

  // Slow flowing domain warp — the whole image breathes
  vec2 flow = vec2(snoise(vec3(uv * 2.2, uTime * 0.12)), snoise(vec3(uv * 2.2 + 7.3, uTime * 0.12)));
  uv += flow * uLiquid * 0.0035;

  // Chromatic split grows with cursor speed and towards the edges
  vec2 ca = (cc * 0.006 + uPointerVel * lens * 1.4) * uAberration * (1.0 + speed * 30.0);
  vec3 col;
  col.r = texture2D(tScene, uv + ca).r;
  col.g = texture2D(tScene, uv).g;
  col.b = texture2D(tScene, uv - ca).b;

  col = aces(col * 1.05);
  col = pow(col, vec3(1.0 / 1.08));

  float vig = smoothstep(1.25, 0.25, length(cc * vec2(aspect * 0.8, 1.0)));
  col *= mix(1.0, vig, uVignette);

  col += uFlash;
  col *= uReveal;

  float grain = hash12(vUv * uResolution + fract(uTime * 13.7) * 117.0) - 0.5;
  col += grain * uGrain;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
