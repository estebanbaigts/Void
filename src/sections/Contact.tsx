import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitChars } from '../components/Split';
import { scramble } from '../components/scramble';
import { runtime } from '../app/store';
import { scrollToSection } from '../app/director';

const EMAIL = 'hello@void.studio';

/** CONTACT — the final transformation and a way out of the void. */
export function Contact() {
  const root = useRef<HTMLElement>(null);
  const mail = useRef<HTMLAnchorElement>(null);
  const clock = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.contact-title .ch-i',
        { yPercent: 120, rotateX: -80 },
        {
          yPercent: 0,
          rotateX: 0,
          duration: 1.6,
          stagger: 0.035,
          ease: 'expo.out',
          scrollTrigger: { trigger: root.current, start: 'top 45%', toggleActions: 'play none none reverse' },
        },
      );
      gsap.fromTo(
        '.contact-reveal',
        { autoAlpha: 0, y: 30 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.2,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: root.current, start: 'top 35%', toggleActions: 'play none none reverse' },
        },
      );
    }, root);

    // Hovering the address charges the sphere
    const el = mail.current!;
    const enter = () => {
      scramble(el, EMAIL, 0.6);
      const e = runtime.engine;
      if (e) gsap.to(e.fx, { burst: 0.22, liquidPulse: 0.5, duration: 0.8, ease: 'expo.out', overwrite: 'auto' });
    };
    const leave = () => {
      const e = runtime.engine;
      if (e) gsap.to(e.fx, { burst: 0, liquidPulse: 0, duration: 1.6, ease: 'elastic.out(1,0.45)', overwrite: 'auto' });
    };
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);

    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Paris' });
    const id = window.setInterval(() => {
      if (clock.current) clock.current.textContent = fmt.format(new Date());
    }, 1000);

    return () => {
      ctx.revert();
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      window.clearInterval(id);
    };
  }, []);

  return (
    <section id="contact" className="contact" ref={root}>
      <header className="kicker mono">
        <span>(05)</span>
        <span>Contact</span>
      </header>

      <h2 className="contact-title display">
        <SplitChars text="Step into" />
        <br />
        <SplitChars text="the void." className="serif" />
      </h2>

      <a className="contact-mail contact-reveal" href={`mailto:${EMAIL}`} ref={mail}>
        {EMAIL}
      </a>

      <div className="contact-grid contact-reveal mono">
        <div>
          <span className="dim">Studio</span>
          <span>12 Rue des Ombres<br />75011 Paris, FR</span>
        </div>
        <div>
          <span className="dim">Elsewhere</span>
          <span>
            <a href="#" onClick={(e) => e.preventDefault()}>Instagram</a> · <a href="#" onClick={(e) => e.preventDefault()}>Are.na</a> ·{' '}
            <a href="#" onClick={(e) => e.preventDefault()}>GitHub</a>
          </span>
        </div>
        <div>
          <span className="dim">Local time</span>
          <span ref={clock}>00:00:00</span>
        </div>
      </div>

      <footer className="contact-foot mono contact-reveal">
        <span>© 2026 VOID Studio</span>
        <button type="button" onClick={() => scrollToSection('entry')}>Return to surface ↑</button>
      </footer>
    </section>
  );
}
