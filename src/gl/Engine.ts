import * as THREE from 'three';
import gsap from 'gsap';
import { Blob } from './objects/Blob';
import { Particles } from './objects/Particles';
import { Orbit } from './objects/Orbit';
import { PostPass } from './objects/PostPass';
import { Pointer } from './Pointer';
import { AdaptiveResolution, detectTier, type Tier } from './Quality';
import { initialState, type ExperimentId, type SceneState } from './state';

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const ray = new THREE.Ray();
const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

/** Seconds each body is held in the morph lab before easing into the next. */
const AUTO_MORPH_PERIOD = 3.4;

/** Frame-rate independent exponential smoothing toward `target`. */
const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

/** Per-frame values shared by every update step. */
interface Frame {
  dt: number;
  /** wall-clock seconds, for motion that must not depend on `state.speed` */
  clock: number;
  /** 0.25 with prefers-reduced-motion, else 1 */
  timeScale: number;
  /** pointer speed (ndc/s), clamped; 0 with reduced motion */
  speed: number;
  /** absolute smoothed scroll velocity, clamped */
  scrollKick: number;
}

export interface EngineOptions {
  reducedMotion: boolean;
}

/**
 * VOID render engine. One renderer, one scene, one composite pass.
 * Everything visual is a function of `state` (tweened by GSAP) plus
 * live interaction layers computed here every frame.
 */
export class Engine {
  readonly state: SceneState = { ...initialState };
  readonly pointer = new Pointer();
  readonly tier: Tier;
  readonly quality: AdaptiveResolution;

  /** Short-lived interaction values, tweened on clicks / holds and added on top of `state`. */
  readonly fx = { shapeOffset: 0, seed: 0, burst: 0, spreadPulse: 0, attract: 0, liquidPulse: 0, rippleBoost: 0 };
  /** Normalised scroll velocity fed by Lenis. */
  scrollVelocity = 0;
  experiment: ExperimentId | null = null;
  /** 0 → 1 proximity of the cursor to the blob (also read by the cursor UI). */
  hover = 0;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private target: THREE.WebGLRenderTarget;
  private post = new PostPass();
  private blob: Blob;
  private particles: Particles;
  private orbit: Orbit;
  private root = new THREE.Group();

  private time = 0;
  private autoMorphClock = 0;
  private envRot = 0;
  private hitDir = new THREE.Vector3(0, 0, 1);
  private scrollSmooth = 0;
  private viewHalf = { w: 1, h: 1 };
  private fit = 1;
  private disposed = false;
  private readonly reduced: boolean;
  private readonly onResizeBound = () => this.resize();
  private readonly onDownBound = (e: PointerEvent) => this.onPointerDown(e);
  private readonly onUpBound = () => this.onPointerUp();

  constructor(canvas: HTMLCanvasElement, opts: EngineOptions) {
    this.reduced = opts.reducedMotion;
    this.tier = detectTier();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    this.quality = new AdaptiveResolution(this.tier.maxDpr, () => this.resize());

    const halfFloat =
      this.renderer.extensions.has('EXT_color_buffer_half_float') || this.renderer.extensions.has('EXT_color_buffer_float');
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      samples: this.tier.msaa,
      depthBuffer: true,
    });
    this.post.uniforms.tScene.value = this.target.texture;

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    this.camera.position.set(0, 0, 6);

    this.blob = new Blob(this.tier.blobDetail);
    this.particles = new Particles(this.tier.particles);
    this.orbit = new Orbit(this.tier.satelliteDetail);

    this.root.add(this.blob.mesh);
    this.scene.add(this.root, this.particles.points, this.orbit.group);

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('pointerdown', this.onDownBound);
    window.addEventListener('pointerup', this.onUpBound);
    window.addEventListener('pointercancel', this.onUpBound);
    this.resize();
  }

  /** Compile every program up-front so the intro never hitches. */
  warmup() {
    this.renderer.compile(this.scene, this.camera);
    this.renderer.compile(this.post.scene, this.post.camera);
  }

  // ───────────────────────────── interaction ─────────────────────────────
  //  Each experiment has its own press / release behaviour. Outside the lab,
  //  pressing on the blob sends a ripple across its surface.

  private isUiTarget(e: PointerEvent) {
    const el = e.target as HTMLElement | null;
    return !!el?.closest('a, button, input, textarea, [data-no-gl]');
  }

  private onPointerDown(e: PointerEvent) {
    if (this.isUiTarget(e)) return;
    this.pointer.down = true;
    const t = this.time;
    switch (this.experiment) {
      case 'liquid':
        gsap.to(this.fx, { liquidPulse: 1, burst: 0.35, duration: 0.6, ease: 'expo.out', overwrite: 'auto' });
        break;
      case 'chrome':
        this.blob.ripple(this.localHit(), t);
        gsap.fromTo(this.fx, { rippleBoost: 1 }, { rippleBoost: 0, duration: 2.5, ease: 'power2.out', overwrite: 'auto' });
        break;
      case 'particles':
        gsap.to(this.fx, { attract: 1, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
        break;
      case 'noise':
        gsap.to(this.fx, { seed: this.fx.seed + 3.7, burst: 0.25, duration: 1.4, ease: 'expo.inOut', overwrite: 'auto' });
        gsap.to(this.fx, { burst: 0, duration: 1.2, delay: 0.6, ease: 'power2.out' });
        break;
      case 'morph':
        gsap.to(this.fx, { shapeOffset: Math.round(this.fx.shapeOffset) + 1, duration: 1.6, ease: 'elastic.out(1, 0.55)', overwrite: 'auto' });
        break;
      default:
        if (this.hover > 0.35) this.blob.ripple(this.localHit(), t);
    }
  }

  private onPointerUp() {
    if (!this.pointer.down) return;
    this.pointer.down = false;
    if (this.experiment === 'liquid') {
      gsap.to(this.fx, { liquidPulse: 0, burst: 0, duration: 1.8, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' });
    }
    if (this.experiment === 'particles' || this.fx.attract > 0) {
      gsap.to(this.fx, { attract: 0, duration: 0.3, overwrite: 'auto' });
      gsap.fromTo(this.fx, { spreadPulse: 0.9 * Math.max(this.fx.attract, 0.4) }, { spreadPulse: 0, duration: 2.6, ease: 'expo.out' });
    }
  }

  /** Cursor direction expressed in the blob's local (rotating) space, as the shader expects. */
  private localHit() {
    tmpQ.copy(this.blob.mesh.quaternion).invert();
    return tmpV2.copy(this.hitDir).applyQuaternion(tmpQ).normalize();
  }

  /** Switch the interaction model. Leaving the morph lab settles the shape back to a sphere. */
  setExperiment(id: ExperimentId | null) {
    if (this.experiment === id) return;
    const prev = this.experiment;
    this.experiment = id;
    if (prev === 'morph') {
      // Fold the auto-play into the offset, then ease to the next multiple of 4 (= sphere).
      const total = this.fx.shapeOffset + this.autoMorphShape();
      this.autoMorphClock = 0;
      this.fx.shapeOffset = total;
      gsap.to(this.fx, { shapeOffset: Math.ceil(total / 4) * 4, duration: 1.4, ease: 'power3.inOut', overwrite: 'auto' });
    }
    if (prev === 'particles') {
      gsap.to(this.fx, { attract: 0, spreadPulse: 0, duration: 0.6, overwrite: 'auto' });
    }
    if (prev === 'liquid') {
      gsap.to(this.fx, { liquidPulse: 0, burst: 0, duration: 0.6, overwrite: 'auto' });
    }
  }

  // ───────────────────────────── frame ─────────────────────────────

  /**
   * Advance and draw one frame. Called by the GSAP ticker so the scene
   * stays in lockstep with Lenis and ScrollTrigger.
   */
  update(dt: number) {
    if (this.disposed) return;
    const frame = this.beginFrame(dt);

    this.updateCamera(frame);
    this.updateBlobTransform(frame);
    this.updateCursorHit(frame);
    this.updateBlobUniforms(frame);
    this.updateOrbit(frame);
    this.updateParticles(frame);
    this.updatePost(frame);

    // Scene → offscreen target, then the composite pass → screen.
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.post.scene, this.post.camera);
  }

  /** Advance clocks and derive the per-frame interaction scalars shared by every layer. */
  private beginFrame(rawDt: number): Frame {
    const dt = Math.min(rawDt, 1 / 20); // clamp after tab switches / long frames
    const timeScale = this.reduced ? 0.25 : 1;
    this.time += dt * this.state.speed * timeScale * 2.4;
    this.pointer.update(dt);
    this.quality.sample(dt);
    this.scrollSmooth = damp(this.scrollSmooth, this.scrollVelocity, 4, dt);

    return {
      dt,
      timeScale,
      clock: performance.now() / 1000,
      speed: this.reduced ? 0 : Math.min(this.pointer.speed, 6),
      scrollKick: this.reduced ? 0 : Math.min(Math.abs(this.scrollSmooth), 3),
    };
  }

  /** Gentle camera parallax against the cursor: the cheapest way to sell depth. */
  private updateCamera({ dt }: Frame) {
    const cam = this.camera;
    const p = this.pointer.ndc;
    cam.position.x = damp(cam.position.x, p.x * 0.35, 2.5, dt);
    cam.position.y = damp(cam.position.y, p.y * 0.22, 2.5, dt);
    cam.position.z = this.state.camZ;
    cam.lookAt(0, 0, 0);
  }

  /**
   * Place, scale and orient the core object. `blobX`/`blobY` are expressed in
   * viewport units so presets stay valid at any aspect ratio; on portrait
   * screens a horizontal offset becomes a vertical one to free room for text.
   */
  private updateBlobTransform({ dt, timeScale, scrollKick }: Frame) {
    const s = this.state;
    const { w, h } = this.viewHalf;
    const portrait = w < h;
    const x = portrait ? s.blobX * w * 0.12 : s.blobX * w * 0.65;
    const y = portrait ? s.blobY * h + Math.abs(s.blobX) * h * 0.5 : s.blobY * h;
    this.root.position.set(x, y, 0);
    this.root.scale.setScalar(Math.max(s.blobScale * this.fit, 0.0001));

    const mesh = this.blob.mesh;
    const p = this.pointer.ndc;
    mesh.rotation.y += dt * (0.1 + scrollKick * 0.35) * timeScale;
    mesh.rotation.x = damp(mesh.rotation.x, -p.y * 0.35, 3, dt);
    mesh.rotation.z = damp(mesh.rotation.z, -p.x * 0.12, 3, dt);
    mesh.updateMatrixWorld();
    mesh.visible = s.blobOpacity > 0.01 && s.blobScale > 0.001;
  }

  /**
   * Project the cursor onto the blob. Instead of an exact (and expensive,
   * displacement-unaware) raycast, we take the point of the view ray closest to
   * the blob centre: it gives a stable direction even when the cursor is
   * outside the silhouette, so the surface "reaches" toward the hand.
   */
  private updateCursorHit({ dt }: Frame) {
    const p = this.pointer;
    const center = this.root.position;
    const scale = this.root.scale.x;

    tmpV.set(p.ndc.x, p.ndc.y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    ray.set(this.camera.position, tmpV);
    ray.closestPointToPoint(center, tmpV2);

    const distN = tmpV2.distanceTo(center) / scale; // 1.0 ≈ on the silhouette
    const dir = tmpV2.sub(center);
    // bias toward the viewer so the hit lands on the visible hemisphere
    dir.addScaledVector(tmpV.negate(), Math.max(0, 1 - distN) * scale).normalize();
    this.hitDir.lerp(dir, 1 - Math.exp(-dt * 10)).normalize();

    const over = p.active ? THREE.MathUtils.smoothstep(2.0, 0.6, distN) : 0;
    this.hover = damp(this.hover, over, 8, dt);
  }

  /** Map state + interaction layers onto the blob shader. */
  private updateBlobUniforms({ dt, timeScale, clock, speed, scrollKick }: Frame) {
    const s = this.state;
    const p = this.pointer;
    const u = this.blob.uniforms;

    // Noise lab: the cursor drives frequency (X) and amplitude (Y).
    const freq = s.freq * (1 + s.pointerNoise * p.ndc.x * 0.55);
    const ampMod = 1 + s.pointerNoise * p.ndc.y * 0.9;

    // Morph lab: hold each body for a beat, then ease into the next one.
    if (this.experiment === 'morph') this.autoMorphClock += dt * s.autoMorph * timeScale;

    u.uTime.value = this.time;
    u.uAmp.value = (s.amp + speed * 0.025 + scrollKick * 0.04 + this.fx.burst) * ampMod;
    u.uFreq.value = freq;
    u.uRidge.value = s.ridge;
    u.uShape.value = s.shape + this.fx.shapeOffset + this.autoMorphShape();
    u.uTwist.value = s.twist + this.scrollSmooth * 0.25 + p.ndc.x * 0.8 * s.autoMorph;
    u.uSeed.value = this.fx.seed;

    u.uHit.value.copy(this.localHit());
    u.uHitStrength.value = this.hover * s.hit * (0.75 + speed * 0.12 + (p.down ? 0.5 : 0)) + this.fx.liquidPulse * 0.6;
    u.uHitRadius.value = 0.5 + this.fx.liquidPulse * 0.25;
    u.uRippleAmp.value = 0.04 + this.fx.rippleBoost * 0.03;

    u.uIrid.value = s.irid;
    u.uLines.value = s.lines;
    u.uDark.value = s.dark;
    u.uGlow.value = s.glow;
    u.uOpacity.value = s.blobOpacity;

    // The studio slowly turns on its own; the cursor adds a controllable offset.
    this.envRot = damp(this.envRot, p.ndc.x * s.envFollow + clock * 0.04, 3, dt);
    u.uEnvRot.value = this.envRot;
    u.uLightPos.value.set(p.ndc.x * this.viewHalf.w * 1.2, p.ndc.y * this.viewHalf.h * 1.2, 3.5);
  }

  /** Satellites orbit the core with per-object parallax; the ring slowly precesses. */
  private updateOrbit({ dt, timeScale, clock }: Frame) {
    const s = this.state;
    const p = this.pointer.ndc;
    const orb = this.orbit;
    const visible = s.satellites > 0.01;
    orb.group.position.copy(this.root.position);

    for (const sat of orb.satellites) {
      sat.mesh.visible = visible;
      if (!visible) continue;
      const a = clock * sat.speed * timeScale + sat.phase;
      const r = sat.radius * this.fit;
      sat.mesh.position.set(
        Math.cos(a) * r + p.x * sat.depth * 0.4,
        Math.sin(a) * r * Math.sin(sat.tilt) + p.y * sat.depth * 0.3,
        Math.sin(a) * r * Math.cos(sat.tilt),
      );
      sat.mesh.scale.setScalar(sat.size * s.satellites * this.fit);
      sat.mesh.rotation.y = clock * 0.4;
      sat.uniforms.uTime.value = this.time * 1.3;
      sat.uniforms.uEnvRot.value = this.envRot;
      sat.uniforms.uLightPos.value.copy(this.blob.uniforms.uLightPos.value);
    }

    orb.ring.visible = s.ring > 0.01;
    orb.ringUniforms.uTime.value = clock;
    orb.ringUniforms.uOpacity.value = s.ring;
    orb.ring.scale.setScalar((0.85 + s.ring * 0.15) * this.fit * Math.max(s.blobScale, 0.6));
    orb.ring.rotation.z += dt * 0.05 * timeScale;
    orb.ring.rotation.x = 1.25 + p.y * 0.15;
  }

  /** Particle shell / dust field. Skipped entirely when invisible. */
  private updateParticles({ dt, timeScale, clock, speed, scrollKick }: Frame) {
    const s = this.state;
    const points = this.particles.points;
    points.visible = s.particles > 0.01;
    if (!points.visible) return;

    // Cursor position on the z = 0 plane, where the shell lives.
    if (!ray.intersectPlane(zPlane, tmpV)) tmpV.set(99, 99, 0);

    const pu = this.particles.uniforms;
    pu.uTime.value = clock * timeScale + this.time * 0.2;
    pu.uOpacity.value = s.particles;
    pu.uSpread.value = Math.min(s.spread + this.fx.spreadPulse, 1.6);
    pu.uFlow.value = s.flow + scrollKick * 0.15;
    pu.uPointer.value.copy(tmpV);
    pu.uRepel.value = this.reduced ? 0 : s.repel * (1 - this.fx.attract * 2.4); // < 0 while holding = attract
    pu.uPointerVel.value = speed * 0.15;
    pu.uScale.value = this.fit;
    points.position.copy(this.root.position);
    points.rotation.y += dt * 0.04 * timeScale;
  }

  /** Composite pass: liquid lens, chromatic split, transition warp/flash, fade. */
  private updatePost({ dt, clock }: Frame) {
    const s = this.state;
    const p = this.pointer;
    const post = this.post.uniforms;
    const motion = this.reduced ? 0 : 1;

    post.uTime.value = clock;
    post.uPointer.value.set(p.ndc.x * 0.5 + 0.5, p.ndc.y * 0.5 + 0.5);
    // velocity converted from ndc/s to uv/frame
    post.uPointerVel.value.set(p.vel.x * 0.5 * dt * motion, p.vel.y * 0.5 * dt * motion);
    post.uLiquid.value = s.liquid * (1 + this.fx.liquidPulse * 1.5) * motion;
    post.uAberration.value = this.reduced ? s.aberration * 0.3 : s.aberration;
    post.uWarp.value = s.warp;
    post.uFlash.value = s.flash;
    post.uReveal.value = s.reveal;
  }

  /** Discrete shape index produced by the morph lab's auto-play. */
  private autoMorphShape() {
    const t = this.autoMorphClock / AUTO_MORPH_PERIOD;
    return Math.floor(t) + THREE.MathUtils.smoothstep(0.55, 1, t % 1);
  }

  // ───────────────────────────── sizing ─────────────────────────────

  /** Resize the drawing buffer, offscreen target and derived view extents. */
  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = this.quality.dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const bw = Math.floor(w * dpr);
    const bh = Math.floor(h * dpr);
    this.target.setSize(bw, bh);
    this.post.uniforms.uResolution.value.set(bw, bh);
    this.particles.uniforms.uPixelRatio.value = dpr;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const dist = this.camera.position.z;
    this.viewHalf.h = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * dist;
    this.viewHalf.w = this.viewHalf.h * this.camera.aspect;
    // shrink everything on narrow screens so the core never overflows
    this.fit = Math.min(1, this.viewHalf.w / 1.55);
  }

  get fps() {
    return this.quality.fps;
  }

  get dpr() {
    return this.quality.dpr;
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointerdown', this.onDownBound);
    window.removeEventListener('pointerup', this.onUpBound);
    window.removeEventListener('pointercancel', this.onUpBound);
    this.pointer.dispose();
    this.blob.dispose();
    this.particles.dispose();
    this.orbit.dispose();
    this.post.dispose();
    this.target.dispose();
    this.renderer.dispose();
  }
}
