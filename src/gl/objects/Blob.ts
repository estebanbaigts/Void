import * as THREE from 'three';
import { shaders } from '../shaders';

export function createBlobUniforms() {
  return {
    uTime: { value: 0 },
    uAmp: { value: 0.15 },
    uFreq: { value: 1.2 },
    uRidge: { value: 0 },
    uShape: { value: 0 },
    uTwist: { value: 0 },
    uSeed: { value: 0 },
    uHit: { value: new THREE.Vector3(0, 0, 1) },
    uHitStrength: { value: 0 },
    uHitRadius: { value: 0.55 },
    uRipples: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 1, -100)) },
    uRippleAmp: { value: 0.045 },
    uIrid: { value: 0.3 },
    uLines: { value: 0 },
    uOpacity: { value: 1 },
    uDark: { value: 0 },
    uGlow: { value: 0.25 },
    uLightPos: { value: new THREE.Vector3(2, 2, 3) },
    uEnvRot: { value: 0 },
    uEnvWarm: { value: 0.6 },
  };
}

export type BlobUniforms = ReturnType<typeof createBlobUniforms>;

export class Blob {
  readonly mesh: THREE.Mesh<THREE.IcosahedronGeometry, THREE.ShaderMaterial>;
  readonly uniforms: BlobUniforms;
  private rippleIndex = 0;

  constructor(detail: number) {
    this.uniforms = createBlobUniforms();
    const material = new THREE.ShaderMaterial({
      vertexShader: shaders.blob.vertex,
      fragmentShader: shaders.blob.fragment,
      uniforms: this.uniforms,
    });
    this.mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, detail), material);
    // Displacement can push the surface outside the base bounds.
    this.mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.2);
  }

  ripple(localDir: THREE.Vector3, time: number) {
    const r = this.uniforms.uRipples.value[this.rippleIndex];
    r.set(localDir.x, localDir.y, localDir.z, time);
    this.rippleIndex = (this.rippleIndex + 1) % 4;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
