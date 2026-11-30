import * as THREE from 'three';
import { shaders } from '../shaders';
import { createBlobUniforms, type BlobUniforms } from './Blob';

interface Satellite {
  mesh: THREE.Mesh<THREE.IcosahedronGeometry, THREE.ShaderMaterial>;
  uniforms: BlobUniforms;
  radius: number;
  speed: number;
  phase: number;
  tilt: number;
  size: number;
  depth: number;
}

/**
 * Abstract companions: small liquid-chrome droplets orbiting the core
 * (same shader program as the blob) and a hairline ring of light.
 * Their parallax against the cursor sells the depth of the scene.
 */
export class Orbit {
  readonly group = new THREE.Group();
  readonly satellites: Satellite[] = [];
  readonly ring: THREE.Mesh<THREE.TorusGeometry, THREE.ShaderMaterial>;
  readonly ringUniforms = { uTime: { value: 0 }, uOpacity: { value: 0 } };

  constructor(detail: number) {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    const defs = [
      { radius: 2.1, speed: 0.22, phase: 0.4, tilt: 0.35, size: 0.2, depth: 0.5 },
      { radius: 2.6, speed: -0.15, phase: 2.6, tilt: -0.5, size: 0.12, depth: 0.9 },
      { radius: 1.75, speed: 0.31, phase: 4.4, tilt: 0.9, size: 0.085, depth: 0.3 },
    ];
    for (const d of defs) {
      const uniforms = createBlobUniforms();
      uniforms.uAmp.value = 0.12;
      uniforms.uFreq.value = 1.1;
      uniforms.uIrid.value = 0.5;
      uniforms.uSeed.value = d.phase * 10;
      const mat = new THREE.ShaderMaterial({
        vertexShader: shaders.blob.vertex,
        fragmentShader: shaders.blob.fragment,
        uniforms,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.group.add(mesh);
      this.satellites.push({ mesh, uniforms, ...d });
    }

    const ringMat = new THREE.ShaderMaterial({
      vertexShader: shaders.ring.vertex,
      fragmentShader: shaders.ring.fragment,
      uniforms: this.ringUniforms,
    });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.0045, 6, 400), ringMat);
    this.ring.rotation.set(1.25, 0.15, 0.4);
    this.group.add(this.ring);
  }

  dispose() {
    this.satellites[0]?.mesh.geometry.dispose();
    this.satellites.forEach((s) => s.mesh.material.dispose());
    this.ring.geometry.dispose();
    this.ring.material.dispose();
  }
}
