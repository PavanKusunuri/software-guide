import { useEffect, useRef, useState } from 'react';
import { Btn } from '../../playbook/ui.jsx';

export const prefersReduced = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

/* Autoplay flag that starts paused for people who asked for less motion. */
export const useAuto = () => useState(() => !prefersReduced());

/* fn(dtMs, now) on every animation frame while `on` */
export function useRaf(fn, on = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return undefined;
    let id; let last = performance.now();
    const loop = (t) => { ref.current(Math.max(0, t - last), t); last = t; id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [on]);
}

export const PlayBtn = ({ on, set, label = 'animation' }) => (
  <Btn small onClick={() => set((v) => !v)}>{on ? `⏸ Pause ${label}` : `▶ Play ${label}`}</Btn>
);

/* Verdict strip under a stage */
export const Say = ({ tone = '', children }) => <p className={`pb-flag ${tone}`} role="status">{children}</p>;
