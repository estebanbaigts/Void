import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { runtime, sectionSignal, enteredSignal } from '../app/store';
import { scrollToSection } from '../app/director';
import { scramble } from './scramble';

const NAV = [
  { id: 'form', label: 'Form' },
  { id: 'lab', label: 'Lab' },
  { id: 'about', label: 'Studio' },
  { id: 'contact', label: 'Contact' },
];

/** Fixed interface layer: wordmark, nav, section index, live telemetry, scroll gauge. */
export function HUD() {
  const root = useRef<HTMLDivElement>(null);
  const sectionLabel = useRef<HTMLSpanElement>(null);
  const indexRef = useRef<HTMLSpanElement>(null);
  const telemetry = useRef<HTMLSpanElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const offEntered = enteredSignal.subscribe((v) => {
      if (v) gsap.to(root.current, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' });
    });
    const offSection = sectionSignal.subscribe(({ index, label }) => {
      setActive(index);
      if (sectionLabel.current) scramble(sectionLabel.current, label.toUpperCase(), 0.7);
      if (indexRef.current) indexRef.current.textContent = String(index + 1).padStart(2, '0');
    });

    let frame = 0;
    const tick = () => {
      const e = runtime.engine;
      if (!e) return;
      frame++;
      if (bar.current) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.current.style.transform = `scaleY(${max > 0 ? window.scrollY / max : 0})`;
      }
      if (frame % 6 !== 0) return;
      const p = e.pointer.target;
      if (coords.current) coords.current.textContent = `X ${p.x >= 0 ? '+' : '−'}${Math.abs(p.x).toFixed(3)}  Y ${p.y >= 0 ? '+' : '−'}${Math.abs(p.y).toFixed(3)}`;
      if (telemetry.current && frame % 30 === 0)
        telemetry.current.textContent = `${Math.round(e.fps)} FPS · ${e.dpr.toFixed(2)}× · ${e.tier.name.toUpperCase()}`;
    };
    gsap.ticker.add(tick);
    return () => {
      offEntered();
      offSection();
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="hud" ref={root}>
      <a className="hud-logo" href="#entry" onClick={(e) => (e.preventDefault(), scrollToSection('entry'))}>
        VOID<sup>®</sup>
      </a>
      <nav className="hud-nav" aria-label="Sections">
        {NAV.map((n, i) => (
          <a
            key={n.id}
            href={`#${n.id}`}
            className={active === i + 1 ? 'is-active' : ''}
            onClick={(e) => {
              e.preventDefault();
              scrollToSection(n.id);
            }}
          >
            <span className="mono">0{i + 1}</span> {n.label}
          </a>
        ))}
      </nav>
      <div className="hud-bl mono">
        <span ref={indexRef}>01</span>
        <span className="hud-sep" />
        <span ref={sectionLabel}>ENTRY</span>
      </div>
      <div className="hud-br mono">
        <span ref={coords}>X +0.000 Y +0.000</span>
        <span ref={telemetry} className="dim">FPS</span>
      </div>
      <div className="hud-gauge" aria-hidden="true">
        <div ref={bar} />
      </div>
    </div>
  );
}
