import { useEffect, useRef, useState } from 'react';

export const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** True while the element is on screen, so simulations stop working when nobody is looking. */
export function useOnScreen(ref) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

/** Calls fn(dt seconds) once per frame while `on`. Long gaps (hidden tab) are clipped. */
export function useLoop(fn, on) {
  const cb = useRef(fn);
  cb.current = fn;
  useEffect(() => {
    if (!on) return undefined;
    let raf; let last;
    const loop = (now) => {
      const dt = last == null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      cb.current(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}
