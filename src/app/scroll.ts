import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { runtime } from './store';

gsap.registerPlugin(ScrollTrigger);

/**
 * Lenis smooth scroll, driven by GSAP's ticker so that scroll, ScrollTrigger
 * and the WebGL frame all advance in the same requestAnimationFrame.
 */
export function setupScroll(reduced: boolean) {
  const lenis = new Lenis({
    duration: reduced ? 0 : 1.15,
    smoothWheel: !reduced,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    wheelMultiplier: 0.9,
    touchMultiplier: 1.2,
  });
  lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);

  const raf = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  lenis.on('scroll', (l: Lenis) => {
    if (runtime.engine) runtime.engine.scrollVelocity = l.velocity / 40;
  });

  runtime.lenis = lenis;
  return () => {
    gsap.ticker.remove(raf);
    lenis.destroy();
    runtime.lenis = null;
  };
}
