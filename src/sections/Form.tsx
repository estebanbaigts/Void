import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitWords } from '../components/Split';
import { runtime } from '../app/store';

const STAGES = [
  { n: 'I', name: 'Sphere', note: 'Surface tension. A closed system at rest, until touched.' },
  { n: 'II', name: 'Cube', note: 'Structure emerges. Edges negotiate with the liquid.' },
  { n: 'III', name: 'Octahedron', note: 'Fracture lines. Matter remembers every gesture.' },
];

/**
 * FORM — the central object under the cursor. The section is a sticky
 * stage; scrolling morphs the object, captions follow the morph.
 */
export function Form() {
  const root = useRef<HTMLElement>(null);
  const readout = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.form-title .w-i',
        { yPercent: 120 },
        {
          yPercent: 0,
          stagger: 0.06,
          duration: 1.4,
          ease: 'expo.out',
          scrollTrigger: { trigger: root.current, start: 'top 60%', toggleActions: 'play none none reverse' },
        },
      );
      gsap.to('.form-title', {
        yPercent: -18,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true },
      });

      const items = gsap.utils.toArray<HTMLElement>('.form-stage');
      let current = -1;
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const i = Math.min(STAGES.length - 1, Math.floor(self.progress * 3.2));
          if (i === current) return;
          current = i;
          items.forEach((el, k) => el.classList.toggle('is-active', k === i));
          gsap.fromTo(
            items[i].querySelectorAll('.form-stage-name .ch-i, .form-stage-note'),
            { yPercent: 40, autoAlpha: 0 },
            { yPercent: 0, autoAlpha: 1, duration: 0.9, stagger: 0.04, ease: 'expo.out' },
          );
        },
      });
      gsap.to('.form-progress i', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true },
      });
    }, root);

    const cells = readout.current?.querySelectorAll<HTMLElement>('[data-k]');
    let f = 0;
    const tick = () => {
      const e = runtime.engine;
      if (!e || !cells || ++f % 4) return;
      const r = root.current!.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const vals: Record<string, string> = {
        amp: e.state.amp.toFixed(3),
        freq: e.state.freq.toFixed(2),
        morph: (e.state.shape % 4).toFixed(2),
        pull: e.hover.toFixed(2),
        vel: e.pointer.speed.toFixed(2),
      };
      cells.forEach((c) => (c.textContent = vals[c.dataset.k!]));
    };
    gsap.ticker.add(tick);
    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <section id="form" className="form" ref={root}>
      <div className="sticky">
        <header className="kicker mono">
          <span>(02)</span>
          <span>Form</span>
          <span className="form-progress"><i /></span>
        </header>

        <h2 className="form-title display">
          <SplitWords text="Form follows" as="span" />
          <br />
          <SplitWords text="the hand." as="em" className="serif" />
        </h2>

        <ol className="form-stages">
          {STAGES.map((s) => (
            <li className={`form-stage${s.n === 'I' ? ' is-active' : ''}`} key={s.n}>
              <span className="mono form-stage-n">{s.n}</span>
              <span className="form-stage-name">
                {[...s.name].map((c, i) => (
                  <span className="ch" key={i}>
                    <span className="ch-i">{c}</span>
                  </span>
                ))}
              </span>
              <p className="form-stage-note">{s.note}</p>
            </li>
          ))}
        </ol>

        <p className="form-hint mono">Move the cursor across the surface · move fast · press</p>

        <div className="readout mono" ref={readout} aria-hidden="true">
          <span>AMP <b data-k="amp" /></span>
          <span>FREQ <b data-k="freq" /></span>
          <span>MORPH <b data-k="morph" /></span>
          <span>PULL <b data-k="pull" /></span>
          <span>VEL <b data-k="vel" /></span>
        </div>
      </div>
    </section>
  );
}
