import type { Engine } from '../gl/Engine';
import type Lenis from 'lenis';

/** Minimal singletons shared between React and the imperative layers. */
export const runtime: {
  engine: Engine | null;
  lenis: Lenis | null;
  reduced: boolean;
  entered: boolean;
} = { engine: null, lenis: null, reduced: false, entered: false };

type Listener<T> = (v: T) => void;
export function createSignal<T>(initial: T) {
  let value = initial;
  const subs = new Set<Listener<T>>();
  return {
    get: () => value,
    set(v: T) {
      if (v === value) return;
      value = v;
      subs.forEach((fn) => fn(v));
    },
    subscribe(fn: Listener<T>) {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
  };
}

/** Active section label for the HUD, active experiment index for the lab UI. */
export const sectionSignal = createSignal<{ index: number; label: string }>({ index: 0, label: 'Entry' });
export const experimentSignal = createSignal<number>(-1);
export const enteredSignal = createSignal<boolean>(false);
