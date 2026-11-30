import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { experimentSignal, runtime } from '../app/store';
import { scramble } from '../components/scramble';

const LIST = [
  {
    title: 'Liquid Distortion',
    body: 'A screen-space lens of refractive liquid follows the cursor. Speed bends light; pressing floods the surface.',
    hint: 'Move fast · press and hold',
    tech: ['UV distortion', 'Domain warp', 'Chromatic split'],
  },
  {
    title: 'Chrome Sphere',
    body: 'A near-perfect mirror of a procedural studio. The lights orbit with your hand; every click sends a wave across the metal.',
    hint: 'Move to rotate the light · click to ripple',
    tech: ['Fresnel', 'Procedural env', 'Wave propagation'],
  },
  {
    title: 'Particle Field',
    body: 'Tens of thousands of points riding a noise vector field. The cursor parts them; hold to gather the swarm, release to let it burst.',
    hint: 'Move to part · hold, then release',
    tech: ['Vector field', 'Additive points', 'Pointer forces'],
  },
  {
    title: 'Noise Displacement',
    body: 'Ridged simplex terrain wrapped on a sphere, drawn as topographic contours. Horizontal sets frequency, vertical sets amplitude.',
    hint: 'X → frequency · Y → amplitude · click to reseed',
    tech: ['Ridged simplex', 'Contour lines', 'fwidth AA'],
  },
  {
    title: 'Morphing Geometry',
    body: 'One mesh, four analytic bodies (sphere, cube, octahedron, bloom) interpolated on the GPU with a vertical twist.',
    hint: 'Click to morph · X → twist',
    tech: ['Shape blending', 'Twist field', 'FD normals'],
  },
];

/** EXPERIMENTS — a pinned lab. Scroll steps through five live shader studies. */
export function Experiments() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const off = experimentSignal.subscribe((i) => {
      if (i < 0) return;
      setActive(i);
      if (title.current) scramble(title.current, LIST[i].title, 0.9);
      gsap.fromTo(
        '.lab-copy > *:not(h3)',
        { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.8, ease: 'power3.out', overwrite: true },
      );
    });
    const ctx = gsap.context(() => {
      gsap.to('.lab-bar i', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true },
      });
    }, root);
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  const goTo = (i: number) => {
    const el = root.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    const y = top + span * ((i + 0.5) / LIST.length);
    runtime.lenis ? runtime.lenis.scrollTo(y, { duration: runtime.reduced ? 0 : 1.6 }) : window.scrollTo(0, y);
  };

  const item = LIST[active];
  return (
    <section id="lab" className="lab" ref={root}>
      <div className="sticky">
        <header className="kicker mono lab-head">
          <span>(03)</span>
          <span>Experiments</span>
          <span className="lab-bar"><i /></span>
        </header>

        <ul className="lab-list" data-no-gl>
          {LIST.map((e, i) => (
            <li key={e.title} className={i === active ? 'is-active' : ''}>
              <button type="button" onClick={() => goTo(i)}>
                <span className="mono">0{i + 1}</span>
                <span>{e.title}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="lab-copy">
          <span className="mono lab-index">
            EXP 0{active + 1} <span className="dim">/ 05</span>
          </span>
          <h3 ref={title} className="lab-title display">{LIST[0].title}</h3>
          <p className="lab-body">{item.body}</p>
          <p className="lab-hint mono">
            <span className="lab-pulse" /> {item.hint}
          </p>
          <ul className="lab-tech mono">
            {item.tech.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
