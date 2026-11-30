import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitChars } from '../components/Split';
import { runtime, enteredSignal } from '../app/store';
import { presets } from '../gl/state';
import { buildDirector, scrollToSection } from '../app/director';

/**
 * ENTRY — black screen, a loader, the liquid sphere condenses out of nothing,
 * the wordmark rises, and "Enter" dives through the surface into the site.
 */
export function Entry() {
  const root = useRef<HTMLElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const loader = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const engine = runtime.engine!;
    const s = engine.state;
    const reduced = runtime.reduced;
    let ready = false;
    let entered = false;
    let disposeDirector: (() => void) | null = null;

    const ctx = gsap.context(() => {
      Object.assign(s, presets.entry, { blobScale: 0, amp: 0.9, liquid: 2, reveal: 0, particles: 0 });

      if (reduced) {
        gsap.set(loader.current, { autoAlpha: 0 });
        Object.assign(s, presets.entry, { reveal: 1 });
        gsap.set('.entry .ch-i', { yPercent: 0 });
        gsap.set('.entry-reveal', { autoAlpha: 1, y: 0 });
        ready = true;
        return;
      }

      const c = { v: 0 };
      const tl = gsap.timeline({ delay: 0.2, onComplete: () => void (ready = true) });
      tl.to(c, {
        v: 100,
        duration: 1.9,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (counter.current) counter.current.textContent = String(Math.round(c.v)).padStart(3, '0');
        },
      })
        .to('.loader-line', { scaleX: 1, duration: 1.9, ease: 'power2.inOut' }, 0)
        .to(loader.current, { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, '+=0.15')
        .to(s, { reveal: 1, duration: 1.2, ease: 'power2.out' }, '<')
        // the sphere condenses: grows from a point, high-amplitude liquid settling down
        .to(s, { blobScale: 1, duration: 2.8, ease: 'expo.out' }, '<')
        .to(s, { amp: presets.entry.amp, liquid: presets.entry.liquid, duration: 3.6, ease: 'power3.out' }, '<')
        .to(s, { particles: presets.entry.particles, duration: 2.5, ease: 'power2.out' }, '<0.6')
        .fromTo('.entry-title .ch-i', { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.6, stagger: 0.09, ease: 'expo.out' }, '<0.1')
        .fromTo('.entry-reveal', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1, ease: 'power3.out' }, '<0.6');
    }, root);

    const enter = () => {
      if (!ready || entered) return;
      entered = true;
      runtime.entered = true;
      const done = () => {
        runtime.lenis?.start();
        disposeDirector = buildDirector();
        enteredSignal.set(true);
        scrollToSection('form');
      };
      if (reduced) return done();

      const tl = gsap.timeline();
      tl.to('.entry-title .ch-i', { yPercent: -115, duration: 0.9, stagger: 0.05, ease: 'expo.in' })
        .to('.entry-reveal', { autoAlpha: 0, y: -16, duration: 0.5, stagger: 0.04, ease: 'power2.in' }, 0)
        // dive through the liquid surface
        .to(s, { blobScale: 6.5, amp: 0.45, warp: 1.2, aberration: 3.5, liquid: 3, duration: 1.4, ease: 'expo.in' }, 0.15)
        .to(s, { flash: 1, duration: 0.3, ease: 'power2.in' }, '-=0.3')
        .set(s, { blobScale: 0.15, amp: 0.8 })
        .to(s, { flash: 0, warp: 0, duration: 1.4, ease: 'power3.out' })
        .to(s, { blobScale: 1, amp: presets.entry.amp, aberration: presets.entry.aberration, liquid: presets.entry.liquid, duration: 2.2, ease: 'expo.out' }, '<')
        .to('.entry-title .ch-i', { yPercent: 0, duration: 1.4, stagger: 0.06, ease: 'expo.out' }, '<0.4')
        .set('.entry-enter', { display: 'none' })
        .to('.entry-reveal:not(.entry-enter)', { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.05 }, '<');
      // hand over to scroll before the settle finishes, so it feels continuous
      tl.add(done, 1.9);
    };

    const onIntent = (e: Event) => {
      if (e.type === 'keydown' && !['ArrowDown', 'PageDown', ' ', 'Enter'].includes((e as KeyboardEvent).key)) return;
      if (e.type === 'keydown' && (e.target as HTMLElement).closest('button')) return;
      enter();
    };
    window.addEventListener('wheel', onIntent, { passive: true });
    window.addEventListener('touchmove', onIntent, { passive: true });
    window.addEventListener('keydown', onIntent);
    const button = root.current?.querySelector<HTMLButtonElement>('.entry-enter');
    button?.addEventListener('click', enter);

    // scrubbed exit of the hero while scrolling down
    const exit = gsap.context(() => {
      gsap.to('.entry-title', {
        yPercent: -35,
        letterSpacing: '0.12em',
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, root);

    return () => {
      window.removeEventListener('wheel', onIntent);
      window.removeEventListener('touchmove', onIntent);
      window.removeEventListener('keydown', onIntent);
      button?.removeEventListener('click', enter);
      ctx.revert();
      exit.revert();
      disposeDirector?.();
    };
  }, []);

  return (
    <section id="entry" className="entry" ref={root}>
      <div className="loader" ref={loader} aria-hidden="true">
        <span className="mono loader-k">Initialising void</span>
        <span className="loader-count mono" ref={counter}>000</span>
        <span className="loader-line" />
      </div>

      <h1 className="entry-title">
        <SplitChars text="VOID" />
      </h1>

      <div className="entry-meta">
        <p className="entry-reveal entry-tag mono">( Experimental WebGL Studio · Est. 2026 )</p>
        <p className="entry-reveal entry-lede">
          We sculpt <em>light</em>, noise &amp; matter
          <br /> in real time.
        </p>
        <button className="entry-reveal entry-enter" type="button">
          <span className="entry-enter-ring" />
          <span>Enter</span>
        </button>
      </div>
    </section>
  );
}
