import { OOD } from './dataA.js';
import { MID } from './dataB.js';
import { SOLID } from './dataC.js';
import { OOD2 } from './dataD.js';
import { OOD3 } from './dataE.js';
import { METHOD as METHOD_LESSONS } from './method.js';

// Runnable code lives next to the prose: code/<id>.solution.js, code/<id>.tests.js, code/<id>.before.js
const raw = import.meta.glob('./code/*.js', { query: '?raw', import: 'default', eager: true });
const code = (id, kind) => {
  const src = raw[`./code/${id}.${kind}.js`];
  return src == null ? null : src.replace(/\s+$/, '') + '\n';
};

export const METHOD_GROUP = { id: 'method', label: 'Start here: the method', icon: '🧭', color: '#ff6fa5', blurb: 'How to spend the 45 minutes, how classes relate, and how to answer “now make it thread-safe”.' };
export const GROUPS = [
  { id: 'ood', label: 'Object-oriented design', icon: '🏗️', color: '#4cc9f0', blurb: 'Model real-world systems: parking lot, elevator, chess, booking, expense sharing, a bank ledger, meeting rooms, stock reservations, ride booking and more.' },
  { id: 'patterns', label: 'Design patterns in practice', icon: '🧩', color: '#b57bff', blurb: 'State, Strategy and Observer applied to a vending machine, ATM and logger.' },
  { id: 'ds', label: 'Libraries & data structures', icon: '🗃️', color: '#ffb84d', blurb: 'LRU cache, rate limiter, file system, pub/sub, hash map and ring buffer: the "implement it" questions.' },
  { id: 'conc', label: 'Concurrency (async)', icon: '🧵', color: '#ff7a59', blurb: 'Back-pressure, concurrency limits and mutexes for async code.' },
  { id: 'solid', label: 'SOLID refactors', icon: '🧱', color: '#46d18c', blurb: 'Five before-and-after refactors, one per principle.' },
];

export const PROBLEMS = [...OOD, ...MID, ...SOLID, ...OOD2, ...OOD3].map((p, i) => {
  const before = p.before ? { ...p.before, src: code(p.id, 'before') } : undefined;
  return { ...p, n: i + 1, before, solution: code(p.id, 'solution'), tests: code(p.id, 'tests') };
});
export const BY_ID = Object.fromEntries(PROBLEMS.map((p) => [p.id, p]));
/* Lessons without code to run. Numbered after the problems, so existing numbers stay the same. */
export const METHOD = METHOD_LESSONS.map((l, i) => ({ ...l, n: PROBLEMS.length + i + 1 }));
