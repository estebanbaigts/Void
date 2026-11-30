/**
 * GPU budget manager. Picks a static tier at boot (geometry density,
 * particle count, MSAA) and then adapts the pixel ratio at runtime
 * from measured frame times to hold ~60 fps.
 */
export interface Tier {
  name: 'high' | 'medium' | 'low';
  blobDetail: number;
  satelliteDetail: number;
  particles: number;
  msaa: number;
  maxDpr: number;
}

export function detectTier(): Tier {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (coarse || small) {
    return { name: 'low', blobDetail: 30, satelliteDetail: 8, particles: 9000, msaa: 0, maxDpr: 1.5 };
  }
  if (cores <= 4) {
    return { name: 'medium', blobDetail: 40, satelliteDetail: 12, particles: 18000, msaa: 2, maxDpr: 1.5 };
  }
  return { name: 'high', blobDetail: 56, satelliteDetail: 16, particles: 32000, msaa: 4, maxDpr: 2 };
}

export class AdaptiveResolution {
  dpr: number;
  private readonly min = 0.7;
  private acc = 0;
  private frames = 0;
  private cooldown = 2; // seconds before the first decision (shader warm-up)
  private upgrades = 0;
  fps = 60;

  constructor(private readonly max: number, private readonly onChange: (dpr: number) => void) {
    this.dpr = Math.min(window.devicePixelRatio || 1, max);
  }

  sample(dt: number) {
    this.acc += dt;
    this.frames++;
    this.cooldown -= dt;
    if (this.acc < 1) return;
    this.fps = this.frames / this.acc;
    const fps = this.fps;
    this.acc = 0;
    this.frames = 0;
    if (this.cooldown > 0) return;

    if (fps < 50 && this.dpr > this.min) {
      this.set(Math.max(this.min, this.dpr - (fps < 35 ? 0.35 : 0.2)));
      this.cooldown = 1.5;
    } else if (fps > 58.5 && this.dpr < Math.min(window.devicePixelRatio || 1, this.max) && this.upgrades < 3) {
      this.set(Math.min(this.max, this.dpr + 0.15));
      this.upgrades++;
      this.cooldown = 4;
    }
  }

  private set(v: number) {
    this.dpr = Math.round(v * 100) / 100;
    this.onChange(this.dpr);
  }
}
