import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { runtime, experimentSignal } from '../app/store';

const HINTS = ['press', 'click', 'hold', 'click', 'click'];

/** Custom cursor: a dot, an inertial ring that reacts to the blob, and a contextual hint. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    document.documentElement.classList.add('has-cursor');
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08, ease: 'power3' });
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08, ease: 'power3' });
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3' });
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3' });

    let overUi = false;
    const move = (e: PointerEvent) => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      overUi = !!(e.target as HTMLElement)?.closest('a, button');
    };
    window.addEventListener('pointermove', move, { passive: true });

    const down = () => gsap.to(ring.current, { scale: 0.7, duration: 0.2 });
    const up = () => gsap.to(ring.current, { scale: 1, duration: 0.6, ease: 'elastic.out(1,0.4)' });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);

    let hoverState = -1;
    const tick = () => {
      const hover = runtime.engine?.hover ?? 0;
      const exp = experimentSignal.get();
      const state = overUi ? 2 : exp >= 0 || hover > 0.5 ? 1 : 0;
      if (state !== hoverState) {
        hoverState = state;
        ring.current!.dataset.state = String(state);
        if (label.current) label.current.textContent = state === 1 ? (exp >= 0 ? HINTS[exp] : 'touch') : '';
      }
    };
    gsap.ticker.add(tick);
    return () => {
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="cursor" aria-hidden="true">
      <div className="cursor-ring" ref={ring}>
        <span ref={label} />
      </div>
      <div className="cursor-dot" ref={dot} />
    </div>
  );
}
