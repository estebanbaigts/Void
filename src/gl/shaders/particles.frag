uniform float uOpacity;
varying float vAlpha;
varying float vTint;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  vec3 col = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.92, 0.85), vTint);
  gl_FragColor = vec4(col * a * vAlpha * uOpacity, 1.0);
}
