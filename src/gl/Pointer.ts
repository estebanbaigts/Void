/**
 * Normalised pointer tracking with smoothing and velocity.
 * ndc: [-1, 1] (y up). uv: [0, 1] (y up, matches WebGL uv).
 */
export class Pointer {
  readonly target = { x: 0, y: 0 };
  readonly ndc = { x: 0, y: 0 };
  readonly vel = { x: 0, y: 0 };
  /** smoothed speed in ndc units / second, 0 → ~6 for very fast flicks */
  speed = 0;
  down = false;
  /** true once the user has actually moved the pointer */
  active = false;
  private prev = { x: 0, y: 0 };
  private listeners: Array<() => void> = [];

  constructor() {
    const move = (x: number, y: number) => {
      this.target.x = (x / window.innerWidth) * 2 - 1;
      this.target.y = -((y / window.innerHeight) * 2 - 1);
      this.active = true;
    };
    const onMove = (e: PointerEvent) => move(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) move(t.clientX, t.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    this.listeners.push(
      () => window.removeEventListener('pointermove', onMove),
      () => window.removeEventListener('touchmove', onTouch),
      () => window.removeEventListener('touchstart', onTouch),
    );
  }

  update(dt: number) {
    const k = 1 - Math.exp(-dt * 9);
    this.prev.x = this.ndc.x;
    this.prev.y = this.ndc.y;
    this.ndc.x += (this.target.x - this.ndc.x) * k;
    this.ndc.y += (this.target.y - this.ndc.y) * k;
    const inv = 1 / Math.max(dt, 1e-3);
    const vx = (this.ndc.x - this.prev.x) * inv;
    const vy = (this.ndc.y - this.prev.y) * inv;
    const kv = 1 - Math.exp(-dt * 6);
    this.vel.x += (vx - this.vel.x) * kv;
    this.vel.y += (vy - this.vel.y) * kv;
    this.speed = Math.hypot(this.vel.x, this.vel.y);
  }

  dispose() {
    this.listeners.forEach((off) => off());
  }
}
