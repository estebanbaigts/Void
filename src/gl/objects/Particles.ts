import * as THREE from 'three';
import { shaders } from '../shaders';

export class Particles {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly uniforms = {
    uTime: { value: 0 },
    uSize: { value: 2.4 },
    uSpread: { value: 0 },
    uFlow: { value: 0.2 },
    uPixelRatio: { value: 1 },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uRepel: { value: 1 },
    uPointerVel: { value: 0 },
    uScale: { value: 1 },
    uOpacity: { value: 0 },
  };

  constructor(count: number) {
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 4);
    // Fibonacci sphere: an even, organic distribution on the shell
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      pos[i * 3] = Math.cos(th) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(th) * r;
      rnd[i * 4] = Math.random();
      rnd[i * 4 + 1] = Math.random();
      rnd[i * 4 + 2] = Math.random();
      rnd[i * 4 + 3] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

    const material = new THREE.ShaderMaterial({
      vertexShader: shaders.particles.vertex,
      fragmentShader: shaders.particles.fragment,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geo, material);
    this.points.renderOrder = 2;
  }

  dispose() {
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
