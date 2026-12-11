/* Section 2: Functions & modern JavaScript */
export const FUNC = [
  {
    id: 'hof', cat: 'func', icon: '🧮', title: 'Higher-order functions, currying & composition',
    tagline: 'Functions are values: pass them, return them, combine them.',
    ask: "\"Implement `curry`\", \"what is a higher-order function?\", \"compose vs pipe\". Short, whiteboard friendly, and always built on closures.",
    idea: [
      "Functions are **first-class**: they can be stored in variables, passed as arguments and returned. A **higher-order function (HOF)** takes or returns a function. `map`, `filter`, `reduce`, `setTimeout` and `addEventListener` are all HOFs.",
      "**Currying** turns `f(a, b, c)` into `f(a)(b)(c)`. **Partial application** pre-fills some arguments (`bind` does this). Both rely on closures to remember earlier arguments, and make small reusable specialised functions.",
      "**Composition** chains functions so the output of one feeds the next. `pipe(f, g)(x)` runs left to right (`g(f(x))`); `compose(f, g)(x)` runs right to left (`f(g(x))`).",
      "An **IIFE** (`(function(){ ... })()`) runs immediately and creates a private scope. It was the module pattern before ES modules and is still used for one-off async setup `(async () => { ... })()`.",
    ],
    codes: [{
      title: 'Currying and composition', src: `const add = (a) => (b) => a + b;
const curry = (fn) => function c(...args) {
  return args.length >= fn.length ? fn(...args) : (...more) => c(...args, ...more);
};
const sum3 = curry((a, b, c) => a + b + c);
console.log(add(2)(3), sum3(1)(2)(3), sum3(1, 2)(3), sum3(1)(2, 3));

const compose = (...fns) => (x) => fns.reduceRight((v, f) => f(v), x);
const pipe = (...fns) => (x) => fns.reduce((v, f) => f(v), x);
const inc = (x) => x + 1;
const dbl = (x) => x * 2;
console.log(compose(inc, dbl)(5), pipe(inc, dbl)(5));
console.log(['1', '2', '3'].map(parseInt));`,
      out: `5 6 6 6
11 12
[ 1, NaN, NaN ]`,
    }],
    traps: ["`['1','2','3'].map(parseInt)` gives `[1, NaN, NaN]` because `map` passes `(value, index)` and `parseInt` treats the index as a radix.", "`fn.length` counts parameters before the first default/rest, so currying fails on `(a, b = 1) => ...`.", "Over-composing hurts stack traces and readability; name intermediate steps."],
    qa: [
      { q: 'What is a higher-order function?', a: "A function that accepts functions as arguments and/or returns a function. It enables abstraction over behaviour, e.g. `arr.filter(predicate)`." },
      { q: 'Currying vs partial application?', a: "Currying converts a multi-argument function into a chain of single-argument functions. Partial application fixes some arguments and returns a function expecting the rest (any number)." },
      { q: 'Implement compose / pipe.', a: "`pipe = (...fns) => x => fns.reduce((v, f) => f(v), x)`; `compose` uses `reduceRight`. Extend to async by awaiting each step." },
      { q: 'What is a pure function?', a: "Same inputs always give the same output and it causes no side effects (no mutation of outside state, I/O, randomness, time). Pure functions are easy to test, memoize and reason about." },
    ],
    related: ['closures', 'machine-memo'],
  },
  {
    id: 'modern-syntax', cat: 'func', icon: '✨', title: 'Destructuring, spread/rest, defaults, `?.` and `??`',
    tagline: 'The ES2015-2022 syntax every modern code base is written in.',
    ask: "Often combined into a quick code-reading round: predict the result of nested destructuring, defaults and optional chaining.",
    idea: [
      "**Destructuring** unpacks arrays/objects into variables, with renaming (`{ a: x }`), **defaults** (`{ role = 'guest' }`), nesting and rest (`[first, ...others]`). Defaults apply only when the value is `undefined` (not `null`).",
      "**Spread** (`...x` in a call, array or object literal) expands an iterable/object; **rest** (`...args` in a parameter or pattern) collects the remainder. Same dots, opposite direction. Object spread is a *shallow* copy and later keys win.",
      "**Optional chaining** `a?.b`, `a?.[k]`, `a?.()` short-circuits to `undefined` if the left side is `null`/`undefined`. **Nullish coalescing** `??` supplies a default only for `null`/`undefined`. Logical assignment (`??=`, `||=`, `&&=`) combines them.",
      "Also worth naming: template literals, shorthand properties/methods, computed keys `{ [k]: v }`, tagged templates, numeric separators (`1_000_000`), `Array.prototype.at`, and `Object.hasOwn`.",
    ],
    codes: [{
      title: 'Read this code aloud', src: `const user = { id: 1, profile: { name: 'Ada', langs: ['js', 'go'] } };
const { id, profile: { name, langs: [first, ...others] }, role = 'guest' } = user;
console.log(id, name, first, others, role);

const merged = { ...{ a: 1, b: 2 }, ...{ b: 3 } };
const [x, y = 10, ...rest] = [1, undefined, 3, 4];
console.log(merged, x, y, rest);

function f(a, b = a * 2, ...more) { return [a, b, more.length]; }
console.log(f(1), f(1, 5, 7, 8));

console.log(user?.address?.city, user.profile?.name, user.nope?.(), 0 || 'd', 0 ?? 'd', null ?? 'd');
let z = null; z ??= 5;
let w = 0; w ||= 7;
let v = 1; v &&= 9;
console.log(z, w, v);`,
      out: `1 Ada js [ 'go' ] guest
{ a: 1, b: 3 } 1 10 [ 3, 4 ]
[ 1, 2, 0 ] [ 1, 5, 2 ]
undefined Ada undefined d 0 d
5 7 9`,
    }],
    traps: ["A default is used for `undefined` only: `const { a = 1 } = { a: null }` leaves `a` as `null`.", "Destructuring `null`/`undefined` throws `TypeError`; add `= {}` as a fallback.", "Spread of an object copies own enumerable props only, shallowly, and does not copy the prototype."],
    qa: [
      { q: 'Spread vs rest?', a: "Spread expands a collection into individual items (call args, array/object literals). Rest gathers remaining items into an array/object (function params, destructuring). Rest must be last." },
      { q: '?? vs || ?', a: "`||` treats all falsy values as missing; `??` only `null`/`undefined`. Use `??` when `0`, `''` or `false` are valid." },
      { q: 'How do you swap two variables without a temp?', a: "`[a, b] = [b, a];` using array destructuring assignment." },
    ],
    related: ['coercion', 'references'],
  },
  {
    id: 'array-methods', cat: 'func', icon: '📚', title: 'Array methods: map, filter, reduce & friends',
    tagline: 'Know which method returns what, and which ones mutate.',
    ask: "Nearly every coding round uses these. `reduce` for grouping/counting, `sort` comparator and \"does it mutate?\" are the usual follow-ups.",
    idea: [
      "**Transform:** `map` (same length, new values), `filter` (subset), `flat`/`flatMap`, `reduce` (fold anything into one value). **Search:** `find`, `findIndex`, `findLast`, `includes`, `indexOf`, `some`, `every`.",
      "**Mutating** methods: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `copyWithin`. **Non-mutating** counterparts (ES2023): `toSorted`, `toReversed`, `toSpliced`, `with`. Interviewers love asking which is which.",
      "`sort()` with no comparator sorts **as strings** (`[10, 2, 1]` becomes `[1, 10, 2]`). Pass `(a, b) => a - b` for numbers. Sorting is stable in modern engines.",
      "`reduce` is the Swiss-army knife: always give an **initial value** (without it, an empty array throws). `forEach` cannot be stopped or awaited; use `for...of` for early exit and sequential `await`.",
    ],
    codes: [{
      title: 'Everyday array toolkit', src: `const nums = [5, 1, 10, 2];
console.log([...nums].sort(), [...nums].sort((a, b) => a - b));

const people = [{ n: 'A', age: 30 }, { n: 'B', age: 25 }, { n: 'C', age: 30 }];
console.log(people.filter((p) => p.age > 26).map((p) => p.n));
console.log(nums.reduce((s, n) => s + n, 0), nums.find((n) => n > 4), nums.findIndex((n) => n > 4), nums.some((n) => n > 9), nums.every((n) => n > 0));

const grouped = people.reduce((acc, p) => { (acc[p.age] ??= []).push(p.n); return acc; }, {});
console.log(grouped);
console.log([1, [2, [3, [4]]]].flat(Infinity), [[1, 2], [3]].flatMap((a) => a), Array.from({ length: 3 }, (_, i) => i * i));
console.log([3, 1, 2].toSorted(), [1, 2, 3].at(-1));`,
      out: `[ 1, 10, 2, 5 ] [ 1, 2, 5, 10 ]
[ 'A', 'C' ]
18 5 0 true true
{ '25': [ 'B' ], '30': [ 'A', 'C' ] }
[ 1, 2, 3, 4 ] [ 1, 2, 3 ] [ 0, 1, 4 ]
[ 1, 2, 3 ] 3`,
    }],
    traps: ["`arr.sort()` mutates and compares as strings.", "`async` callbacks in `forEach`/`map` do not wait: use `for...of` with `await`, or `await Promise.all(arr.map(...))`.", "`arr.length = 0` empties an array in place; `arr = []` only rebinds the variable."],
    qa: [
      { q: 'map vs forEach?', a: "`map` returns a new array of the callback results (use it to transform). `forEach` returns `undefined` (use it for side effects). Neither can be broken out of." },
      { q: 'How do you remove duplicates from an array?', a: "`[...new Set(arr)]` for primitives. For objects dedupe by a key with a `Map` or `reduce`." },
      { q: 'Implement groupBy / count occurrences with reduce.', a: "Fold into an object: `arr.reduce((acc, x) => { acc[x] = (acc[x] ?? 0) + 1; return acc; }, {})`. Newer engines also have `Object.groupBy`." },
      { q: 'What does reduce without an initial value do?', a: "It uses the first element as the accumulator and starts at the second element; on an empty array it throws a `TypeError`. Always pass an initial value." },
    ],
    related: ['hof', 'collections'],
  },
  {
    id: 'modules', cat: 'func', icon: '📦', title: 'Modules: ES modules vs CommonJS',
    tagline: '`import`/`export` (static, async-ready) vs `require`/`module.exports` (dynamic, sync).',
    ask: "Full-stack roles hit this on day one: \"why does `require` fail with `type: module`?\", tree shaking, circular imports.",
    idea: [
      "**ES modules (ESM)**: `import`/`export`, **statically analysable** (so bundlers can tree-shake), always strict, top-level `await`, exports are **live bindings** (importers see later changes). Loaded asynchronously. Standard in browsers and modern Node (`.mjs` or `\"type\": \"module\"`).",
      "**CommonJS (CJS)**: `require()`/`module.exports`, loaded **synchronously** at runtime, so `require` can be called conditionally. Exports are **copies of values** at require time. Still everywhere in older Node code.",
      "Modules are **evaluated once** and cached, which is why a module-level object is effectively a singleton. **Circular imports** work but may see half-initialised exports.",
      "`import()` (dynamic import) returns a Promise and enables **code splitting** and lazy loading. Default vs named exports: prefer named exports for better refactoring and tree shaking.",
    ],
    codes: [{
      title: 'Same module, two systems (not runnable here)', src: `// ----- ESM -----
// math.js
export const PI = 3.14159;
export default function area(r) { return PI * r * r; }
// app.js
import area, { PI } from './math.js';
const { sum } = await import('./lazy.js');   // dynamic, returns a Promise

// ----- CommonJS -----
// math.cjs
module.exports = { PI: 3.14159, area: (r) => 3.14159 * r * r };
// app.cjs
const { PI, area } = require('./math.cjs');   // synchronous, can be inside an if`,
    }],
    traps: ["Mixing: you cannot `require()` an ES module (use dynamic `import()`), but ESM can import CJS.", "`__dirname`/`__filename` do not exist in ESM; use `import.meta.url`.", "Circular dependencies may give `undefined` for imports that are used too early."],
    qa: [
      { q: 'ESM vs CommonJS differences?', a: "ESM: static, async loading, live bindings, strict, tree-shakable, top-level await. CJS: dynamic `require`, synchronous, value copies, `module.exports`, not statically analysable." },
      { q: 'What is tree shaking?', a: "Bundlers remove exports that are never imported. It only works reliably with static ESM syntax and side-effect-free modules." },
      { q: 'How do you lazy-load a module?', a: "Dynamic `import('./x.js')` which returns a promise. Frameworks use it for route-level code splitting." },
    ],
    related: ['closures', 'async-await'],
  },
  {
    id: 'collections', cat: 'func', icon: '🗃️', title: 'Map, Set, WeakMap, WeakSet & Symbol',
    tagline: 'The data structures that beat plain objects for specific jobs.',
    ask: "\"Map vs Object?\", \"what is a WeakMap for?\" and \"how do you dedupe or intersect arrays?\"",
    idea: [
      "**Map**: key/value pairs where keys can be *anything* (objects, `NaN`), insertion-ordered, with a real `.size`, fast add/remove and no prototype-key collisions. Prefer it to objects used as dictionaries.",
      "**Set**: unique values with `O(1)` `has`. Perfect for dedupe, membership tests and set algebra (union, intersection). Equality uses SameValueZero, so `NaN` equals `NaN`.",
      "**WeakMap / WeakSet**: keys must be objects and are held **weakly**, so they don't prevent garbage collection. Not iterable, no `size`. Use for private data or metadata attached to objects (caches, DOM node metadata) without leaks.",
      "**Symbol**: a unique, non-string key. Used for hidden properties and well-known protocols (`Symbol.iterator`, `Symbol.asyncIterator`, `Symbol.toPrimitive`). `Symbol.for(key)` shares symbols across the global registry.",
    ],
    codes: [{
      title: 'Choosing the right collection', src: `const m = new Map([['a', 1]]);
m.set({ k: 1 }, 'obj').set(NaN, 'nan');
console.log(m.size, m.get(NaN), m.has('a'));

const s = new Set([1, 2, 2, 3, 3]);
console.log(s, [...s], new Set('hello').size);

const wm = new WeakMap();
let key = { id: 1 };
wm.set(key, 'meta');
console.log(wm.get(key), wm.has({}));

const id = Symbol('id');
const o = { [id]: 1, n: 2 };
console.log(Object.keys(o), o[id], Symbol('a') === Symbol('a'), Symbol.for('a') === Symbol.for('a'));

const a = new Set([1, 2, 3]);
const b = new Set([2, 3, 4]);
console.log([...a].filter((x) => b.has(x)), [...new Set([...a, ...b])]);`,
      out: `3 nan true
Set(3) { 1, 2, 3 } [ 1, 2, 3 ] 4
meta false
[ 'n' ] 1 false true
[ 2, 3 ] [ 1, 2, 3, 4 ]`,
    }],
    traps: ["`map[key]` on a Map does not work; use `.get(key)`.", "`JSON.stringify(new Map())` is `{}`; convert with `Object.fromEntries(map)`.", "A `WeakMap` cannot be iterated or cleared; that is by design."],
    qa: [
      { q: 'Map vs Object?', a: "Map allows any key type, keeps insertion order, has `.size`, is iterable and has better performance for frequent adds/removes. Objects are best for fixed-shape records and JSON." },
      { q: 'What is a WeakMap and why use it?', a: "A map whose object keys are weakly referenced; entries disappear when the key is garbage collected. Ideal for caching or private metadata keyed by objects without causing memory leaks." },
      { q: 'How do you find the intersection of two arrays?', a: "Put one in a `Set` and `filter` the other with `set.has` for `O(n + m)`, instead of the `O(n*m)` `includes` approach." },
    ],
    related: ['array-methods', 'memory'],
  },
  {
    id: 'iterators', cat: 'func', icon: '🔁', title: 'Iterators & generators',
    tagline: 'A protocol for "give me the next value", and functions you can pause.',
    ask: "\"How does `for...of` work?\", \"what is a generator?\" and the async generator / lazy-sequence follow-up.",
    idea: [
      "An **iterable** has a `[Symbol.iterator]()` method returning an **iterator**: an object with `next()` that returns `{ value, done }`. `for...of`, spread, destructuring, `Array.from`, `Map`/`Set` constructors and `Promise.all` all consume this protocol.",
      "A **generator** (`function*`) is a function you can **pause** with `yield` and resume with `next(value)`. It automatically implements the iterator protocol, and values can flow *in* via `next(x)` as well as out.",
      "Generators are **lazy**: they compute values on demand, so infinite sequences and pipelines are cheap. `async function*` plus `for await...of` handles streams and paginated APIs.",
      "Generators also underpin early async libraries (co, redux-saga): `async/await` is essentially generators + promises built into the language.",
    ],
    codes: [{
      title: 'Custom iterable, generator, lazy pipeline', src: `const range = {
  from: 1, to: 3,
  [Symbol.iterator]() {
    let c = this.from; const t = this.to;
    return { next: () => (c <= t ? { value: c++, done: false } : { value: undefined, done: true }) };
  },
};
console.log([...range], Math.max(...range));

function* idGen() {
  let id = 1;
  while (true) { const reset = yield id++; if (reset) id = 1; }
}
const g = idGen();
console.log(g.next().value, g.next().value, g.next(true).value, g.next().value);

function* take(it, n) { let i = 0; for (const x of it) { if (i++ >= n) return; yield x; } }
function* nat() { let n = 0; while (true) yield n++; }
console.log([...take(nat(), 4)]);`,
      out: `[ 1, 2, 3 ] 3
1 2 1 2
[ 0, 1, 2, 3 ]`,
    }],
    traps: ["A generator object is consumed once; iterating it a second time gives nothing.", "`for...of` on a plain object throws `TypeError: not iterable`.", "Infinite generators with spread (`[...nat()]`) hang; always bound with `take`."],
    qa: [
      { q: 'What is the iterator protocol?', a: "An iterable implements `[Symbol.iterator]()` which returns an iterator whose `next()` returns `{ value, done }`. Language features like `for...of` and spread rely on it." },
      { q: 'What is a generator and when would you use one?', a: "A pausable function using `yield`. Use it for lazy/infinite sequences, custom iteration, and step-by-step state machines." },
      { q: 'for...of vs forEach with async?', a: "`for...of` honours `await` inside the loop body (sequential), while `forEach` ignores returned promises." },
    ],
    related: ['async-await', 'collections'],
  },
  {
    id: 'proxy', cat: 'func', icon: '🕵️', title: 'Proxy & Reflect',
    tagline: 'Intercept reads, writes and more on any object.',
    ask: "A \"senior\" question: how do Vue 3 and MobX get reactivity? Be able to write a validating or logging Proxy.",
    idea: [
      "`new Proxy(target, handler)` wraps an object. The **handler** defines **traps** for fundamental operations: `get`, `set`, `has`, `deleteProperty`, `ownKeys`, `apply`, `construct`, and more. Operations on the proxy run your trap instead of (or before) touching the target.",
      "**Reflect** mirrors those operations as functions (`Reflect.get`, `Reflect.set`, ...). Inside a trap, call the matching `Reflect` method to perform the default behaviour correctly (with the right `this`/receiver).",
      "Uses: **validation**, **logging**, **default values**, **negative array indices**, **reactivity** (track reads, trigger on writes: Vue 3), **API clients** that build URLs from property access, and **access control**.",
      "Cost: proxies are slower than plain objects and have invariants the engine enforces (e.g. you can't lie about a non-configurable property). Use them at boundaries, not in hot loops.",
    ],
    codes: [{
      title: 'Validation, logging and defaults', src: `const target = { name: 'Ada', age: 30 };
const logged = new Proxy(target, {
  get(t, k, r) { console.log('get', String(k)); return Reflect.get(t, k, r); },
  set(t, k, v, r) {
    if (k === 'age' && typeof v !== 'number') throw new TypeError('age must be number');
    return Reflect.set(t, k, v, r);
  },
  has(t, k) { return String(k).startsWith('_') ? false : k in t; },
});
logged.name;
logged.age = 31;
try { logged.age = 'x'; } catch (e) { console.log(e.message); }
console.log(target.age, 'name' in logged, '_x' in logged);

const withDefault = new Proxy({}, { get: (t, k) => (k in t ? t[k] : 0) });
withDefault.hits++;
console.log(withDefault.hits);`,
      out: `get name
age must be number
31 true false
1`,
    }],
    traps: ["Forgetting to `return true` from a `set` trap throws in strict mode.", "A proxy is not equal (`===`) to its target, and some built-ins (Map, Date) need the real object for their internal slots.", "Heavy proxying in hot code paths is slow."],
    qa: [
      { q: 'What is a Proxy and give a use case?', a: "An object that intercepts operations (`get`, `set`, ...) on another object. Use cases: validation, logging, reactive state (Vue 3), default values, access control." },
      { q: 'Why use Reflect inside traps?', a: "It performs the default operation with correct semantics (receiver, return values) so the trap can add behaviour without re-implementing it." },
    ],
    related: ['objects', 'prototypes'],
  },
];
