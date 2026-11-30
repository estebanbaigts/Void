import gsap from 'gsap';

const running = new WeakMap<HTMLElement, gsap.core.Tween>();
const GLYPHS = '░▒▓<>/\\[]{}=+*^?#_01ΔΣΩ';

/**
 * Text "decoding" transition: characters resolve left → right
 * through a stream of glyph noise.
 */
export function scramble(el: HTMLElement, to: string, duration = 0.9) {
  const from = el.textContent ?? '';
  const len = Math.max(from.length, to.length);
  const p = { t: 0 };
  running.get(el)?.kill();
  const tween = gsap.to(p, {
    t: 1,
    duration,
    ease: 'power2.out',
    onUpdate: () => {
      let out = '';
      for (let i = 0; i < len; i++) {
        const local = p.t * (len + 6) - i;
        if (local >= 6) out += to[i] ?? '';
        else if (local > 0) out += to[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        else out += from[i] ?? '';
      }
      el.textContent = out;
    },
    onComplete: () => {
      el.textContent = to;
    },
  });
  running.set(el, tween);
  return tween;
}
