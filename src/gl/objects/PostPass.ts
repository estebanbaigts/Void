import * as THREE from 'three';
import { shaders } from '../shaders';

/** Single full-screen composite pass (no EffectComposer overhead). */
export class PostPass {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  readonly uniforms = {
    tScene: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uPointerVel: { value: new THREE.Vector2() },
    uTime: { value: 0 },
    uLiquid: { value: 0 },
    uAberration: { value: 0 },
    uWarp: { value: 0 },
    uGrain: { value: 0.045 },
    uFlash: { value: 0 },
    uReveal: { value: 0 },
    uVignette: { value: 0.85 },
  };
  private readonly quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor() {
    // A single oversized triangle covers the screen with no diagonal seam.
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    const material = new THREE.ShaderMaterial({
      vertexShader: shaders.post.vertex,
      fragmentShader: shaders.post.fragment,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(geo, material);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  dispose() {
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
