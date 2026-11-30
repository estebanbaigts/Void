import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Engine } from './gl/Engine';
import { runtime } from './app/store';
import { setupScroll } from './app/scroll';
import { prefersReducedMotion } from './app/motion';
import { Cursor } from './components/Cursor';
import { HUD } from './components/HUD';
import { Entry } from './sections/Entry';
import { Form } from './sections/Form';
import { Experiments } from './sections/Experiments';
import { About } from './sections/About';
import { Contact } from './sections/Contact';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const [status, setStatus] = useState<'boot' | 'ready' | 'nogl'>('boot');

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    const reduced = prefersReducedMotion();
    runtime.reduced = reduced;
    document.documentElement.classList.toggle('reduced-motion', reduced);

    const canvas = document.getElementById('gl') as HTMLCanvasElement;
    let engine: Engine;
    try {
      engine = new Engine(canvas, { reducedMotion: reduced });
      engine.warmup();
    } catch (err) {
      console.error(err);
      setStatus('nogl');
      return;
    }
    runtime.engine = engine;
    const tick = (_time: number, deltaMs: number) => engine.update(deltaMs / 1000);
    gsap.ticker.add(tick);
    const disposeScroll = setupScroll(reduced);

    const lost = (e: Event) => {
      e.preventDefault();
      setStatus('nogl');
    };
    canvas.addEventListener('webglcontextlost', lost);

    setStatus('ready');
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      gsap.ticker.remove(tick);
      disposeScroll();
      engine.dispose();
      runtime.engine = null;
    };
  }, []);

  if (status === 'nogl') {
    return (
      <div className="nogl">
        <h1 className="display">VOID</h1>
        <p className="mono">This experience needs WebGL 2. Try a recent desktop browser.</p>
      </div>
    );
  }
  if (status !== 'ready') return null;

  return (
    <>
      <Cursor />
      <HUD />
      <main>
        <Entry />
        <Form />
        <Experiments />
        <About />
        <Contact />
      </main>
    </>
  );
}
