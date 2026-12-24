import { JS } from './js.js';
import { REACT } from './react.js';

export const FE_CATS = {
  js: { id: 'js', label: 'JavaScript & TypeScript', icon: '🟨', color: '#f5c542', blurb: 'The language questions asked in almost every frontend and full-stack screen.' },
  react: { id: 'react', label: 'React', icon: '⚛️', color: '#4cc9f0', blurb: 'How React behaves, why it re-renders, and what to do when it is slow or wrong.' },
};
export const FE_LESSONS = [...JS, ...REACT];

/* Everything you can be asked out loud, for the mock round. */
export const QUESTIONS = FE_LESSONS.flatMap((l) => [
  { id: `${l.id}:0`, lesson: l, q: l.ask, a: l.answer },
  ...l.follow.map((f, i) => ({ id: `${l.id}:${i + 1}`, lesson: l, q: f.q, a: f.a })),
]);

export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
