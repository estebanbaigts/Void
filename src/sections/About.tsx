import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitWords } from '../components/Split';
import { scramble } from '../components/scramble';
import { runtime } from '../app/store';

const WORDS = ['light', 'noise', 'matter', 'silence', 'time', 'gravity'];
const MANIFESTO =
  'VOID is an independent studio for real-time graphics. We write shaders the way others write poems: compact, precise, a little dangerous. Every pixel on this page is computed, never painted.';

const DISCIPLINES = [
  { k: 'R/01', t: 'Real-time graphics', d: 'WebGL, WebGPU and custom render pipelines for the browser.' },
  { k: 'R/02', t: 'Shader art', d: 'Procedural surfaces, signed distance worlds, generative systems.' },
  { k: 'R/03', t: 'Spatial installations', d: 'Large-format, sensor-driven pieces for galleries and stages.' },
  { k: 'R/04', t: 'Creative R&D', d: 'Prototypes and tooling for brands that want to be early.' },
];

/** ABOUT — studio presentation with scroll-driven typography over a reactive 3D backdrop. */
export function About() {
  const root = useRef<HTMLElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const marquee = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Manifesto: each word lights up as it is read (scrubbed)
      gsap.fromTo(
        '.about-manifesto .w-i',
        { opacity: 0.12 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: '.about-manifesto', start: 'top 80%', end: 'bottom 45%', scrub: true },
        },
      );
      gsap.fromTo(
        '.about-title .w-i',
        { yPercent: 120, skewY: 8 },
        {
          yPercent: 0,
          skewY: 0,
          duration: 1.4,
          stagger: 0.07,
          ease: 'expo.out',
          scrollTrigger: { trigger: '.about-title', start: 'top 85%', toggleActions: 'play none none reverse' },
        },
      );
      gsap.utils.toArray<HTMLElement>('.discipline').forEach((el, i) => {
        gsap.fromTo(
          el,
          { autoAlpha: 0, y: 50 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 1.2,
            delay: (i % 2) * 0.12,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' },
          },
        );
        gsap.fromTo(el.querySelector('.discipline-line'), { scaleX: 0 }, {
          scaleX: 1, duration: 1.6, ease: 'expo.inOut',
          scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' },
        });
      });
      gsap.utils.toArray<HTMLElement>('.stat b').forEach((el) => {
        const to = Number(el.dataset.to);
        const o = { v: 0 };
        gsap.to(o, {
          v: to,
          duration: 2,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 90%' },
          onUpdate: () => {
            el.textContent = String(Math.round(o.v));
          },
        });
      });
    }, root);

    // Rotating word — text transition by decoding
    let i = 0;
    const id = window.setInterval(() => {
      if (!word.current) return;
      i = (i + 1) % WORDS.length;
      scramble(word.current, WORDS[i], runtime.reduced ? 0.01 : 1.1);
    }, 2400);

    // Marquee: drifts continuously, skews and accelerates with scroll velocity
    const track = marquee.current!;
    let x = 0;
    let skew = 0;
    const tick = (_t: number, dtMs: number) => {
      const v = runtime.lenis?.velocity ?? 0;
      const reduced = runtime.reduced;
      x -= (dtMs / 1000) * (reduced ? 0 : 40 + Math.abs(v) * 30) * (v < 0 ? -1 : 1);
      const w = track.scrollWidth / 2;
      if (w > 0) x = ((x % w) - w) % w;
      skew += ((reduced ? 0 : Math.max(-12, Math.min(12, v * 0.6))) - skew) * 0.1;
      track.style.transform = `translate3d(${x}px,0,0) skewX(${-skew}deg)`;
    };
    gsap.ticker.add(tick);

    return () => {
      ctx.revert();
      window.clearInterval(id);
      gsap.ticker.remove(tick);
    };
  }, []);

  const strip = 'Sculpting light · Rendering silence · Computing matter · ';
  return (
    <section id="about" className="about" ref={root}>
      <header className="kicker mono">
        <span>(04)</span>
        <span>Studio</span>
      </header>

      <h2 className="about-title display">
        <SplitWords text="We sculpt" />
        <br />
        <span className="about-rot serif">
          <span ref={word}>light</span>
          <span className="about-caret" />
        </span>
      </h2>

      <SplitWords text={MANIFESTO} as="p" className="about-manifesto" />

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track" ref={marquee}>
          <span>{strip.repeat(3)}</span>
          <span>{strip.repeat(3)}</span>
        </div>
      </div>

      <div className="disciplines">
        {DISCIPLINES.map((d) => (
          <article className="discipline" key={d.k}>
            <span className="discipline-line" />
            <span className="mono dim">{d.k}</span>
            <h3>{d.t}</h3>
            <p>{d.d}</p>
          </article>
        ))}
      </div>

      <div className="stats">
        <div className="stat"><b data-to="64">0</b><span className="mono">Shaders shipped</span></div>
        <div className="stat"><b data-to="12">0</b><span className="mono">Installations</span></div>
        <div className="stat"><b data-to="60">0</b><span className="mono">Frames / second</span></div>
      </div>
    </section>
  );
}
