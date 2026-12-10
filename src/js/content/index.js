import { CORE1 } from './core1.js';
import { CORE2 } from './core2.js';
import { CORE3 } from './core3.js';
import { ES1 } from './es1.js';
import { ES2 } from './es2.js';

export const CORE_CATS = {
  foundations: { id: 'foundations', label: 'Foundations', icon: '🧱', color: '#ff9f43', blurb: 'How the engine runs code: types, hoisting, scope, functions and `this`.' },
  async: { id: 'async', label: 'Async & functional', icon: '⚡', color: '#4cc9f0', blurb: 'Callbacks, higher-order functions, the event loop, promises, async/await and errors.' },
  data: { id: 'data', label: 'Working with data', icon: '🗄️', color: '#3ddc84', blurb: 'Arrays, strings and objects: the daily tools.' },
  oop: { id: 'oop', label: 'Objects & OOP', icon: '🏛️', color: '#b57bff', blurb: 'Prototypes, inheritance and classes.' },
  browser: { id: 'browser', label: 'Platform & practice', icon: '🌐', color: '#ff6b81', blurb: 'The DOM, built-ins, and the gotchas that trip everyone up.' },
};

export const ES_CATS = {
  map: { id: 'map', label: 'Start here', icon: '🗺️', color: '#4cc9f0', blurb: 'Vocabulary, stages and the yearly rhythm.' },
  es6: { id: 'es6', label: 'ES2015 (ES6)', icon: '🚀', color: '#ff9f43', blurb: 'The giant leap: the language as we write it today.' },
  mid: { id: 'mid', label: 'ES2016 – ES2019', icon: '🌱', color: '#3ddc84', blurb: 'async/await, object spread, flat, fromEntries.' },
  modern: { id: 'modern', label: 'ES2020 – ES2022', icon: '✨', color: '#b57bff', blurb: '?. and ??, logical assignment, class fields, top-level await.' },
  now: { id: 'now', label: 'ES2023 – ES2026+', icon: '🔮', color: '#ff6b81', blurb: 'Immutable arrays, groupBy, iterator helpers, Set maths, what is next.' },
};

const eraOf = (t) => (t.year === 0 ? 'map' : t.year === 2015 ? 'es6' : t.year <= 2019 ? 'mid' : t.year <= 2022 ? 'modern' : 'now');

const number = (list) => list.map((t, i) => ({ ...t, n: i + 1 }));

export const CORE = number([...CORE1, ...CORE2, ...CORE3]);
export const ES = number([...ES1, ...ES2].map((t) => ({ ...t, cat: eraOf(t), body: t.body || [], features: t.features || [], tryIt: t.tryIt || [], demos: t.demos || [] })));

/* year → feature list, parsed from "[ES2017] name" tags (falls back to the topic's year). */
export const BY_YEAR = (() => {
  const out = {};
  ES.forEach((t) => (t.features || []).forEach((f) => {
    const m = f.n.match(/^\[ES(\d{4})\]\s*(.*)$/);
    const y = m ? Number(m[1]) : t.year;
    if (!y) return;
    (out[y] ||= []).push({ name: m ? m[2] : f.n, topic: t.id });
  }));
  return out;
})();
