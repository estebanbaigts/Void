import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { presets, EXPERIMENTS, type Preset, type SceneState } from '../gl/state';
import { runtime, sectionSignal, experimentSignal } from './store';

gsap.registerPlugin(ScrollTrigger);

/** A scene change placed on the scroll axis (`at` and `dur` are in viewport heights). */
type Step = { at: number; dur: number; to: Preset; ease?: string };

const SECTIONS = [
  { id: 'entry', label: 'Entry' },
  { id: 'form', label: 'Form' },
  { id: 'lab', label: 'Experiments' },
  { id: 'about', label: 'Studio' },
  { id: 'contact', label: 'Contact' },
];

/**
 * The scroll director: one master GSAP timeline scrubbed by the whole page.
 * 1 unit of timeline time == 1 viewport height of scroll, so a scene change
 * can be placed exactly where its section sits in the document.
 * Every tween is a fromTo built from a running "cumulative" state, which
 * makes the timeline deterministic and safe to rebuild on resize.
 */
export function buildDirector() {
  const engine = runtime.engine;
  if (!engine) return () => {};
  const state = engine.state;

  let master: gsap.core.Timeline | null = null;
  let triggers: ScrollTrigger[] = [];

  const build = () => {
    master?.scrollTrigger?.kill();
    master?.kill();
    triggers.forEach((t) => t.kill());
    triggers = [];

    const vh = window.innerHeight;
    const top = (id: string) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top / vh + window.scrollY / vh : 0;
    };
    const F = top('form');
    const L = top('lab');
    const A = top('about');
    const C = top('contact');
    const total = Math.max(1, (document.documentElement.scrollHeight - vh) / vh);

    const steps: Step[] = [
      { at: Math.max(0.05, F - 0.95), dur: 0.85, to: presets.form },
      { at: F + 0.45, dur: 0.55, to: { shape: 1, twist: 0.25, irid: 0.4 }, ease: 'power2.inOut' },
      { at: F + 1.25, dur: 0.55, to: { shape: 2, twist: -0.2, amp: 0.06 }, ease: 'power2.inOut' },
      { at: F + 2.0, dur: 0.4, to: { shape: 4, twist: 0, amp: 0.12 }, ease: 'power2.inOut' },
      { at: L - 0.7, dur: 0.7, to: presets.liquid },
      ...EXPERIMENTS.slice(1).map((id, i) => ({ at: L + i + 0.75, dur: 0.5, to: presets[id], ease: 'power2.inOut' })),
      { at: A - 0.8, dur: 0.9, to: presets.about },
      { at: C - 0.9, dur: 0.9, to: { ...presets.contact, shape: 4 } },
      { at: C - 0.2, dur: 0.6, to: { shape: 7 } },
    ];

    master = gsap.timeline({ paused: true, defaults: { ease: 'power1.inOut' } });
    const cumulative: SceneState = { ...state, ...presets.entry, shape: 0 } as SceneState;
    // keep the "shape" channel continuous: 4 == sphere again (mod 4 in the shader)
    for (const step of steps) {
      const keys = Object.keys(step.to) as (keyof SceneState)[];
      const from: Preset = {};
      keys.forEach((k) => (from[k] = cumulative[k]));
      master.fromTo(state, from, { ...step.to, duration: step.dur, ease: step.ease ?? 'power1.inOut', immediateRender: false }, step.at);
      Object.assign(cumulative, step.to);
    }
    // pad the timeline so its duration maps exactly onto the scrollable height
    master.set({}, {}, total);

    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      scrub: runtime.reduced ? true : 1.1,
      animation: master,
    });
    triggers.push(st);

    // Section labels for the HUD
    SECTIONS.forEach((s, index) => {
      const el = document.getElementById(s.id);
      if (!el) return;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 45%',
          onToggle: (self) => self.isActive && sectionSignal.set({ index, label: s.label }),
        }),
      );
    });

    // Active experiment — enables its specific interaction model in the engine
    const lab = document.getElementById('lab');
    if (lab) {
      triggers.push(
        ScrollTrigger.create({
          trigger: lab,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            const i = Math.min(EXPERIMENTS.length - 1, Math.floor(self.progress * EXPERIMENTS.length * 0.9999));
            setExperiment(i);
          },
          onLeave: () => setExperiment(-1),
          onLeaveBack: () => setExperiment(-1),
          onEnter: (self) => setExperiment(Math.floor(self.progress * EXPERIMENTS.length)),
          onEnterBack: () => setExperiment(EXPERIMENTS.length - 1),
        }),
      );
    }
    ScrollTrigger.refresh();
  };

  const setExperiment = (i: number) => {
    if (experimentSignal.get() === i) return;
    experimentSignal.set(i);
    engine.setExperiment(i >= 0 ? EXPERIMENTS[i] : null);
  };

  build();
  let raf = 0;
  let lastW = window.innerWidth;
  const onResize = () => {
    // ignore mobile URL-bar height jitter; rebuild on real layout changes
    if (Math.abs(window.innerWidth - lastW) < 2 && window.matchMedia('(pointer: coarse)').matches) return;
    lastW = window.innerWidth;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => setTimeout(build, 150));
  };
  window.addEventListener('resize', onResize);

  return () => {
    window.removeEventListener('resize', onResize);
    master?.kill();
    triggers.forEach((t) => t.kill());
  };
}

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (runtime.lenis) runtime.lenis.scrollTo(el, { duration: runtime.reduced ? 0 : 2.2 });
  else el.scrollIntoView();
}
