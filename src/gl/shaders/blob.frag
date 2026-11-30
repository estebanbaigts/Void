// ─────────────────────────────────────────────────────────────
//  BLOB · fragment — liquid chrome
//  Procedural environment reflection + Fresnel + thin-film
//  iridescence + cursor light + optional contour pattern.
// ─────────────────────────────────────────────────────────────
#include <common>
#include <env>

uniform float uTime;
uniform float uIrid;
uniform float uLines;
uniform float uOpacity;
uniform float uDark;
uniform float uGlow;
uniform vec3  uLightPos;

varying vec3 vNormalW;
varying vec3 vPosW;
varying float vField;
varying float vPull;
varying vec3 vDir;

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  if (!gl_FrontFacing) N = -N;
  float NdV = max(dot(N, V), 0.0);
  float fres = pow(1.0 - NdV, 3.0);

  // Mirror reflection, slightly roughened by the noise field
  vec3 R = reflect(-V, N);
  R = normalize(R + 0.04 * vec3(vField, -vField, vField));
  vec3 refl = studioEnv(R, uTime);

  // Chrome is (nearly) all reflection: dark core, strong edges
  vec3 base = vec3(0.035);
  vec3 col = mix(base, refl, 0.62 + 0.38 * fres);

  // Thin-film iridescence driven by view angle + displacement
  float film = fres * 1.4 + vField * 0.55 + vPull * 0.8 + uTime * 0.03;
  vec3 irid = palette(film, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.33, 0.67));
  col = mix(col, col * irid * 1.9 + irid * fres * 0.25, uIrid * (0.25 + 0.75 * fres));

  // Cursor light — a moving specular highlight
  vec3 L = normalize(uLightPos - vPosW);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 180.0) * 4.0;
  float sheen = pow(max(dot(N, H), 0.0), 18.0) * 0.18;
  col += vec3(1.0, 0.97, 0.94) * (spec + sheen);

  // Rim glow
  col += vec3(0.75, 0.82, 1.0) * pow(fres, 2.0) * uGlow;

  // Procedural contour lines of the displacement field (topographic)
  float k = vField * 9.0 - uTime * 0.35;
  float w = fwidth(k);
  float line = 1.0 - smoothstep(0.0, w * 1.2, abs(fract(k) - 0.5));
  float lat = 1.0 - smoothstep(0.0, fwidth(vDir.y * 40.0) * 1.2, abs(fract(vDir.y * 40.0) - 0.5));
  vec3 topo = vec3(0.92, 0.95, 1.0) * (line * 0.85 + lat * 0.1) * (0.35 + 0.65 * fres + 0.4 * NdV) + col * 0.06;
  col = mix(col, topo, uLines);

  col *= 1.0 - uDark * (1.0 - fres * 0.85);
  gl_FragColor = vec4(col * uOpacity, 1.0);
}
