import { CORE } from './core.js';
import { FUNC } from './func.js';
import { ASYNC } from './async.js';
import { WEB } from './web.js';
import { MACHINE } from './machine.js';
import { MACHINE2 } from './machine2.js';
import { DSA } from './dsa.js';
import { PUZZLES } from './puzzles.js';
import { CHEAT } from './cheat.js';

export const JCATS = {
  core: { id: 'core', label: '1 · Core language', icon: '🧠', color: '#ff7a59', blurb: 'Types, scope, closures, this, prototypes: asked in almost every interview.' },
  func: { id: 'func', label: '2 · Functions & modern JS', icon: '✨', color: '#4cc9f0', blurb: 'Higher-order functions, ES6+ syntax, collections, iterators, modules, Proxy.' },
  async: { id: 'async', label: '3 · Async JavaScript', icon: '⏳', color: '#3ddc84', blurb: 'The event loop, promises, async/await, cancellation, memory and workers.' },
  web: { id: 'web', label: '4 · Browser, DOM & Node', icon: '🌐', color: '#b57bff', blurb: 'Events, rendering performance, storage, CORS, observers, Node runtime and streams.' },
  machine: { id: 'machine', label: '5 · Machine coding', icon: '🛠️', color: '#f5c542', blurb: 'Polyfills and utilities you are asked to write live, each with tests.' },
  dsa: { id: 'dsa', label: '6 · Coding problems', icon: '🧩', color: '#5ce1c6', blurb: 'Data structure and algorithm problems from coding rounds, solved in JavaScript.' },
};

export const LESSONS = [...CORE, ...FUNC, ...ASYNC, ...WEB, ...MACHINE, ...MACHINE2, ...DSA].map((l, i) => ({ ...l, n: i + 1 }));
export const BY_ID = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

/* Practice pages that live beside the lessons */
export const PRACTICE = [
  { id: 'puzzles', icon: '🧪', title: 'Output puzzles' },
  { id: 'qbank', icon: '❓', title: 'Question bank' },
  { id: 'cheat', icon: '📝', title: 'Cheat sheet' },
];

export const QBANK = LESSONS.flatMap((l) => l.qa.map((x) => ({ ...x, lesson: l.id, cat: l.cat })));
export { PUZZLES, CHEAT };

export const PLAN = [
  { w: 'Days 1-3', t: 'Core language', d: 'Types, scope, closures, `this`, prototypes. Do every output puzzle tagged hoisting, closures, this.' },
  { w: 'Days 4-5', t: 'Functions & modern JS', d: 'Currying, destructuring, array methods, Map/Set, iterators. Re-write each example from memory.' },
  { w: 'Days 6-8', t: 'Async', d: 'Event loop first (use the visualiser), then promises, async/await, combinators. Finish all async puzzles.' },
  { w: 'Days 9-10', t: 'Browser & Node', d: 'Events, rendering, storage, CORS, Node runtime and streams. Practise the "why does this fail in production" stories.' },
  { w: 'Days 11-13', t: 'Machine coding & problems', d: 'Type each utility and coding problem from a blank file with a timer: 20 minutes each. Then test with your own edge cases.' },
  { w: 'Day 14', t: 'Mock interview', d: 'Skim the cheat sheet, shuffle the question bank, explain answers out loud.' },
];
