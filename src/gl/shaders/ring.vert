uniform float uTime;
varying vec3 vNormalW;
varying vec3 vPosW;
varying float vU;
void main() {
  vU = uv.x;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosW = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
