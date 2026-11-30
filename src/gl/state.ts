/**
 * The whole 3D scene is driven by one flat, tweenable object.
 * GSAP timelines (intro, scroll director) write into it; the engine
 * reads it every frame and maps it onto uniforms. Interaction layers
 * (pointer, clicks, scroll velocity) are added on top inside the engine.
 */
export interface SceneState {
  // blob surface
  amp: number;
  freq: number;
  speed: number;
  ridge: number;
  shape: number;
  twist: number;
  irid: number;
  lines: number;
  dark: number;
  glow: number;
  hit: number;
  // blob transform
  blobOpacity: number;
  blobScale: number;
  blobX: number;
  blobY: number;
  // satellites / ring
  satellites: number;
  ring: number;
  // particles
  particles: number;
  spread: number;
  flow: number;
  repel: number;
  // post
  liquid: number;
  aberration: number;
  warp: number;
  flash: number;
  reveal: number;
  // camera
  camZ: number;
  // per-experiment pointer mappings
  pointerNoise: number;
  autoMorph: number;
  envFollow: number;
}

export type Preset = Partial<SceneState>;

export const initialState: SceneState = {
  amp: 0.6, freq: 1.4, speed: 0.35, ridge: 0, shape: 0, twist: 0, irid: 0.35, lines: 0, dark: 0, glow: 0.25, hit: 0.7,
  blobOpacity: 1, blobScale: 0, blobX: 0, blobY: 0,
  satellites: 0, ring: 0,
  particles: 0, spread: 0.6, flow: 0.2, repel: 1,
  liquid: 0.6, aberration: 0.6, warp: 0, flash: 0, reveal: 0,
  camZ: 6,
  pointerNoise: 0, autoMorph: 0, envFollow: 0.3,
};

export const presets = {
  entry: {
    amp: 0.16, freq: 1.35, speed: 0.35, ridge: 0, shape: 0, twist: 0, irid: 0.35, lines: 0, dark: 0, glow: 0.25, hit: 0.7,
    blobOpacity: 1, blobScale: 1, blobX: 0, blobY: 0, satellites: 0, ring: 0,
    particles: 0.25, spread: 0.85, flow: 0.2, repel: 1, liquid: 0.6, aberration: 0.6, camZ: 6,
    pointerNoise: 0, autoMorph: 0, envFollow: 0.3,
  },
  form: {
    amp: 0.1, freq: 1.1, speed: 0.3, irid: 0.25, glow: 0.3, hit: 1.25, blobScale: 1.08, blobX: 0, blobY: 0,
    satellites: 1, ring: 1, particles: 0.15, spread: 0.9, liquid: 0.7, aberration: 0.8, envFollow: 0.8,
  },
  // Experiments — each one is a distinct shader configuration
  liquid: {
    amp: 0.32, freq: 0.85, speed: 0.55, ridge: 0, shape: 0, twist: 0.15, irid: 0.6, lines: 0, glow: 0.35, hit: 1.6,
    blobScale: 1, blobX: 0.55, satellites: 0, ring: 0, particles: 0, liquid: 2.2, aberration: 1.2, envFollow: 0.4,
    pointerNoise: 0, autoMorph: 0,
  },
  chrome: {
    amp: 0.025, freq: 1.0, speed: 0.2, ridge: 0, shape: 0, twist: 0, irid: 0.08, lines: 0, glow: 0.15, hit: 0.35,
    blobScale: 1.15, blobX: 0.55, particles: 0, liquid: 0.25, aberration: 0.4, envFollow: 3.2,
    pointerNoise: 0, autoMorph: 0,
  },
  particles: {
    amp: 0.05, blobOpacity: 0, blobScale: 0.55, blobX: 0.55, particles: 1, spread: 0.0, flow: 0.25, repel: 1,
    liquid: 0.4, aberration: 0.5, irid: 0.2, lines: 0, envFollow: 0.4, pointerNoise: 0, autoMorph: 0,
  },
  noise: {
    amp: 0.32, freq: 1.7, speed: 0.25, ridge: 1, shape: 0, twist: 0, irid: 0, lines: 1, glow: 0.1, hit: 0.6,
    blobOpacity: 1, blobScale: 1, blobX: 0.55, particles: 0, spread: 0.9, liquid: 0.3, aberration: 0.5,
    pointerNoise: 1, autoMorph: 0, envFollow: 0.4,
  },
  morph: {
    amp: 0.06, freq: 1.2, speed: 0.3, ridge: 0, shape: 1, twist: 0, irid: 0.45, lines: 0, glow: 0.3, hit: 0.8,
    blobOpacity: 1, blobScale: 1, blobX: 0.55, particles: 0, liquid: 0.5, aberration: 0.6,
    pointerNoise: 0, autoMorph: 1, envFollow: 0.8,
  },
  about: {
    amp: 0.22, freq: 1.0, speed: 0.22, ridge: 0.35, shape: 0, twist: 0.35, irid: 0.2, lines: 0.45, dark: 0.72, glow: 0.2, hit: 0.9,
    blobOpacity: 1, blobScale: 1.4, blobX: 1.05, blobY: 0, satellites: 0, ring: 0,
    particles: 0.5, spread: 1, flow: 0.3, liquid: 0.5, aberration: 0.5, pointerNoise: 0, autoMorph: 0, envFollow: 0.4,
  },
  contact: {
    amp: 0.08, freq: 1.3, speed: 0.4, ridge: 0, shape: 3, twist: 0.9, irid: 0.95, lines: 0, dark: 0, glow: 0.5, hit: 1.2,
    blobOpacity: 1, blobScale: 0.82, blobX: 0, blobY: 0.12, satellites: 0, ring: 1,
    particles: 0.7, spread: 0.08, flow: 0.4, liquid: 0.9, aberration: 0.8, pointerNoise: 0, autoMorph: 0, envFollow: 0.8,
  },
} satisfies Record<string, Preset>;

export const EXPERIMENTS = ['liquid', 'chrome', 'particles', 'noise', 'morph'] as const;
export type ExperimentId = (typeof EXPERIMENTS)[number];
