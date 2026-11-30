#include <common>
uniform float uTime;
uniform float uOpacity;
varying vec3 vNormalW;
varying vec3 vPosW;
varying float vU;
void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  float fres = pow(1.0 - abs(dot(N, V)), 2.0);
  // a travelling comet of light along the ring
  float head = fract(vU - uTime * 0.06);
  float comet = pow(head, 14.0) * 3.0;
  float dash = step(0.5, fract(vU * 180.0)) * 0.25;
  vec3 col = vec3(0.6 + fres) * (0.18 + dash) + vec3(1.0) * comet;
  gl_FragColor = vec4(col * uOpacity, 1.0);
}
