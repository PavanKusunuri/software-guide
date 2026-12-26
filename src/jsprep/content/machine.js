/* Section 5: Machine-coding round: polyfills & utilities. Each solution ships with a test whose output is verified. */
export const MACHINE = [
  {
    id: 'machine-bind', cat: 'machine', icon: '🔗', title: 'Polyfill: call, apply, bind',
    tagline: 'Implement the three `this`-binding methods from scratch.',
    ask: "Task: \"Write `Function.prototype.myCall/myApply/myBind`.\" Tests whether you truly understand `this`, `Symbol` keys and `new` with bound functions.",
    idea: [
      "**call** trick: temporarily make the function a **method** of the context object (`ctx[key] = fn; ctx[key](...args)`), because implicit binding sets `this` to the object. Use a `Symbol` as the key so you never overwrite a real property, and delete it afterwards. `apply` is `call` with an array.",
      "**bind** returns a new function that calls the original with the fixed `this` and **pre-filled args** followed by the new ones. The hard bit: when the bound function is used with **`new`**, `this` must be the new object (the bound `this` is ignored) and the prototype chain should still reach the original.",
      "Edge cases worth mentioning: `null`/`undefined` context falls back to the global object (sloppy) and primitives are boxed with `Object()`.",
    ],
    codes: [{
      title: 'Solution + tests', src: `Function.prototype.myCall = function (ctx, ...args) {
  ctx = ctx == null ? globalThis : Object(ctx);
  const key = Symbol('fn');
  ctx[key] = this;
  try { return ctx[key](...args); } finally { delete ctx[key]; }
};
Function.prototype.myApply = function (ctx, args = []) { return this.myCall(ctx, ...args); };
Function.prototype.myBind = function (ctx, ...bound) {
  const fn = this;
  function bf(...args) { return fn.apply(this instanceof bf ? this : ctx, [...bound, ...args]); }
  bf.prototype = Object.create(fn.prototype);
  return bf;
};

function greet(g, p) { return g + ', ' + this.name + p; }
console.log(greet.myCall({ name: 'Ada' }, 'Hi', '!'), greet.myApply({ name: 'Bo' }, ['Yo', '?']));
const b = greet.myBind({ name: 'Cy' }, 'Hey');
console.log(b('.'));
function Pt(x, y) { this.x = x; this.y = y; }
const BP = Pt.myBind(null, 1);
const p = new BP(2);
console.log(p.x, p.y, p instanceof Pt);`, out: `Hi, Ada! Yo, Bo?
Hey, Cy.
1 2 true` }],
    traps: ["Using a plain string key like `'fn'` can collide with a real property.", "Forgetting the `new` case makes bound constructors misbehave.", "Not deleting the temporary property pollutes the context object."],
    qa: [
      { q: 'How does call() work internally?', a: "It invokes the function with `this` set to the given object and the arguments spread. The polyfill gets the same effect by calling the function as a method of that object." },
      { q: 'What happens if you `new` a bound function?', a: "The bound `this` is ignored; the new instance becomes `this`, and bound arguments are still prepended." },
    ],
    related: ['this', 'hof'],
  },
  {
    id: 'machine-array', cat: 'machine', icon: '🧱', title: 'Polyfill: map, filter, reduce, flat',
    tagline: 'Re-create the array methods, including the sparse-array and "no initial value" rules.',
    ask: "Task: \"Implement `Array.prototype.map/filter/reduce` and a `flat(depth)`.\" Interviewers watch for `thisArg`, holes (`i in this`) and the empty-reduce error.",
    idea: [
      "Loop with an index and call the callback as `cb.call(thisArg, value, index, array)`. Skip **holes** with `i in this`, as the spec does. `map` writes into the same index of a new array; `filter` pushes when truthy.",
      "`reduce` without an initial value takes the **first existing element** as the accumulator and starts from the next one; on an empty array it must throw `TypeError`. That is why `...init` (rest) is used to tell \"no initial value\" apart from `undefined` passed on purpose.",
      "`flat(depth)`: recurse while `depth > 0`. Push items one by one (don't use `concat` for the leaf, it would flatten arrays you want to keep).",
    ],
    codes: [{
      title: 'Solution + tests', src: `Array.prototype.myMap = function (cb, thisArg) {
  const out = [];
  for (let i = 0; i < this.length; i++) if (i in this) out[i] = cb.call(thisArg, this[i], i, this);
  return out;
};
Array.prototype.myFilter = function (cb, thisArg) {
  const out = [];
  for (let i = 0; i < this.length; i++) if (i in this && cb.call(thisArg, this[i], i, this)) out.push(this[i]);
  return out;
};
Array.prototype.myReduce = function (cb, ...init) {
  let i = 0, acc;
  if (init.length) acc = init[0];
  else {
    while (i < this.length && !(i in this)) i++;
    if (i >= this.length) throw new TypeError('Reduce of empty array with no initial value');
    acc = this[i++];
  }
  for (; i < this.length; i++) if (i in this) acc = cb(acc, this[i], i, this);
  return acc;
};
const flat = (arr, d = 1) =>
  arr.reduce((acc, x) => (Array.isArray(x) && d > 0 ? acc.push(...flat(x, d - 1)) : acc.push(x), acc), []);

console.log([1, 2, 3].myMap((x) => x * 2), [1, 2, 3, 4].myFilter((x) => x % 2 === 0));
console.log([1, 2, 3].myReduce((a, b) => a + b), [1, 2, 3].myReduce((a, b) => a + b, 10));
console.log(flat([1, [2, [3, [4]]]]), flat([1, [2, [3, [4]]]], Infinity));
try { [].myReduce((a, b) => a + b); } catch (e) { console.log(e.name); }`,
      out: `[ 2, 4, 6 ] [ 2, 4 ]
6 16
[ 1, 2, [ 3, [ 4 ] ] ] [ 1, 2, 3, 4 ]
TypeError` }],
    traps: ["Using `init === undefined` to detect a missing initial value is wrong; use `arguments.length` or rest args.", "Forgetting `i in this` makes sparse arrays behave differently from the real methods.", "Never ship such polyfills on `Array.prototype` without an `if (!Array.prototype.x)` guard."],
    qa: [
      { q: 'Why does reduce throw on an empty array with no initial value?', a: "There is no first element to use as the accumulator and no result to return, so the spec throws a `TypeError`." },
      { q: 'What does the `thisArg` parameter do?', a: "It sets `this` inside the callback (for non-arrow callbacks), as in `arr.map(fn, ctx)`." },
    ],
    related: ['array-methods', 'machine-bind'],
  },
  {
    id: 'machine-promise', cat: 'machine', icon: '🤞', title: 'Polyfill: Promise, Promise.all, allSettled, race',
    tagline: 'A tiny Promise with chaining, plus the combinators on top of the real one.',
    ask: "Task: \"Implement `Promise.all`\" (most common) or \"build a Promise class\" (senior rounds). The spec detail they look for: order of results, empty input, microtask timing.",
    idea: [
      "**Promise.all:** keep a results array indexed by input position and a remaining counter. Wrap each item in `Promise.resolve` so plain values work. Resolve when the counter hits 0, reject on the first failure. Handle the empty input (resolve `[]`).",
      "**allSettled** = `all` over promises that never reject (map each to `{status, value|reason}`). **race** = subscribe `resolve/reject` of the outer promise to every input; the first to settle wins.",
      "**MyPromise:** state + value + a list of handlers. `then` returns a **new promise**; handlers run in a **microtask** (`queueMicrotask`) so they are always async. Resolving with a thenable adopts its state; `catch` is `then(undefined, f)`; `finally` passes the original value/error through.",
    ],
    codes: [
      { title: 'Combinators on the real Promise', src: `const myAll = (items) => new Promise((resolve, reject) => {
  const arr = [...items];
  const out = new Array(arr.length);
  let left = arr.length;
  if (!left) return resolve(out);
  arr.forEach((p, i) => Promise.resolve(p).then((v) => { out[i] = v; if (--left === 0) resolve(out); }, reject));
});
const myAllSettled = (items) => myAll([...items].map((p) => Promise.resolve(p).then(
  (value) => ({ status: 'fulfilled', value }),
  (reason) => ({ status: 'rejected', reason }))));
const myRace = (items) => new Promise((res, rej) => { for (const p of items) Promise.resolve(p).then(res, rej); });

const delay = (v, ms) => new Promise((r) => setTimeout(() => r(v), ms));
console.log(await myAll([delay('a', 20), 'plain', delay('c', 5)]));
console.log(await myAllSettled([delay(1, 5), Promise.reject(new Error('no'))]));
console.log(await myRace([delay('slow', 30), delay('fast', 5)]));
try { await myAll([delay(1, 20), Promise.reject(new Error('first fails'))]); } catch (e) { console.log(e.message); }
console.log(await myAll([]));`, out: `[ 'a', 'plain', 'c' ]
[ { status: 'fulfilled', value: 1 }, { status: 'rejected', reason: Error: no } ]
fast
first fails
[]` },
      { title: 'A minimal Promise class', src: `class MyPromise {
  #state = 'pending'; #value; #handlers = [];
  constructor(executor) {
    const settle = (state, value) => {
      this.#state = state; this.#value = value;
      this.#handlers.forEach((h) => this.#run(h));
    };
    const fulfil = (v) => { if (v && typeof v.then === 'function') v.then(fulfil, fail); else settle('fulfilled', v); };
    const fail = (e) => settle('rejected', e);
    let done = false;
    const resolve = (v) => { if (!done) { done = true; fulfil(v); } };
    const reject = (e) => { if (!done) { done = true; fail(e); } };
    try { executor(resolve, reject); } catch (e) { reject(e); }
  }
  #run({ onOk, onErr, resolve, reject }) {
    queueMicrotask(() => {
      const ok = this.#state === 'fulfilled';
      const cb = ok ? onOk : onErr;
      if (typeof cb !== 'function') return ok ? resolve(this.#value) : reject(this.#value);
      try { resolve(cb(this.#value)); } catch (e) { reject(e); }
    });
  }
  then(onOk, onErr) {
    return new MyPromise((resolve, reject) => {
      const h = { onOk, onErr, resolve, reject };
      if (this.#state === 'pending') this.#handlers.push(h); else this.#run(h);
    });
  }
  catch(f) { return this.then(undefined, f); }
  finally(f) {
    return this.then(
      (v) => MyPromise.resolve(f()).then(() => v),
      (e) => MyPromise.resolve(f()).then(() => { throw e; }));
  }
  static resolve(v) { return v instanceof MyPromise ? v : new MyPromise((r) => r(v)); }
}

new MyPromise((res) => setTimeout(() => res(1), 10))
  .then((v) => { console.log('a', v); return v + 1; })
  .then((v) => new MyPromise((res) => res(v * 10)))
  .then((v) => { console.log('b', v); throw new Error('x'); })
  .catch((e) => 'recovered from ' + e.message)
  .finally(() => console.log('fin'))
  .then(console.log);
console.log('sync first');`, out: `sync first
a 1
b 20
fin
recovered from x` },
    ],
    traps: ["Storing results with `push` instead of by index breaks input order.", "Not wrapping with `Promise.resolve` crashes on plain values.", "Running handlers synchronously breaks the guarantee that `.then` is always async (and the output order puzzles)."],
    qa: [
      { q: 'How do you implement Promise.all?', a: "Resolve an outer promise once every input has fulfilled, store each result at its original index, and reject immediately on the first rejection. Handle empty input and non-promise values." },
      { q: 'Why must then-callbacks be async?', a: "So that code behaves consistently whether the promise was already settled or not (no 'Zalgo'). The spec uses the microtask queue." },
    ],
    related: ['promises', 'combinators', 'event-loop'],
  },
  {
    id: 'machine-debounce', cat: 'machine', icon: '⏱️', title: 'Debounce & throttle (with leading/trailing, cancel)',
    tagline: 'The production-grade versions, not the 3-line ones.',
    ask: "Task: \"Implement debounce\" then the follow-ups: leading edge, `cancel`, `flush`, preserving `this` and arguments, and a throttle that keeps the trailing call.",
    idea: [
      "**Debounce** state: one `timer` and the `pending` call (`this` + args). Each call resets the timer. With `leading: true` the first call in a burst runs immediately; the trailing call only fires if there were *further* calls (like lodash). `cancel()` clears the timer and pending call; `flush()` runs the pending call now.",
      "**Throttle** state: timestamp of the last run and an optional trailing timer. If enough time passed, run now; otherwise remember the latest call and schedule it for when the window ends, so the final state is never lost.",
      "Always forward `this` and arguments (`fn.apply(ctx, args)`) so it works as an object method.",
    ],
    codes: [{
      title: 'Solution + tests', src: `function debounce(fn, ms, { leading = false, trailing = true } = {}) {
  let timer, pending = null;
  function debounced(...args) {
    const first = timer === undefined;
    if (leading && first) fn.apply(this, args);
    else pending = { ctx: this, args };
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      if (trailing && pending) { const { ctx, args } = pending; pending = null; fn.apply(ctx, args); }
      pending = null;
    }, ms);
  }
  debounced.cancel = () => { clearTimeout(timer); timer = undefined; pending = null; };
  debounced.flush = () => {
    if (timer === undefined) return;
    clearTimeout(timer); timer = undefined;
    if (trailing && pending) { const p = pending; pending = null; fn.apply(p.ctx, p.args); }
  };
  return debounced;
}

function throttle(fn, ms) {
  let last = 0, timer, pending;
  return function throttled(...args) {
    const remaining = ms - (Date.now() - last);
    pending = { ctx: this, args };
    if (remaining <= 0) {
      clearTimeout(timer); timer = undefined; last = Date.now(); pending = null;
      fn.apply(this, args);
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now(); timer = undefined;
        if (pending) { const p = pending; pending = null; fn.apply(p.ctx, p.args); }
      }, remaining);
    }
  };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const d = debounce((x) => out.push('d' + x), 30);
d(1); d(2); d(3);
await wait(60);
const dl = debounce((x) => out.push('dl' + x), 30, { leading: true, trailing: false });
dl(1); dl(2); dl(3);
await wait(60);
const c = debounce((x) => out.push('never' + x), 30);
c(1); c.cancel();
await wait(60);
const t = throttle((x) => out.push('t' + x), 40);
t(1); t(2); t(3);
await wait(80);
console.log(out.join(' '));`, out: `d3 dl1 t1 t3` }],
    traps: ["Arrow-function wrappers lose the caller's `this`; use a `function` and `fn.apply(this, args)`.", "Using only a timestamp for debounce can't run the trailing call (you need a timer).", "Don't recreate the debounced function on every render."],
    qa: [
      { q: 'How is leading+trailing debounce different from plain debounce?', a: "It fires once at the start of a burst, and again at the end only if more calls arrived, so a single call isn't executed twice." },
      { q: 'Why add cancel/flush?', a: "Cancel prevents a delayed call after teardown (component unmount). Flush forces the pending call before leaving (e.g. save on blur)." },
    ],
    related: ['debounce', 'closures'],
  },
  {
    id: 'machine-memo', cat: 'machine', icon: '🧠', title: 'memoize, once & infinite currying',
    tagline: 'Closure-based utilities that show up in almost every interview.',
    ask: "Task: \"Write `memoize`\", \"write `once`\", \"`sum(1)(2)(3)()` should return 6\". Watch the cache key, `this`, and recursion through the memoized name.",
    idea: [
      "**memoize**: a `Map` from a cache key to the computed value. A key from `JSON.stringify(args)` handles multiple args; allow a custom `resolver` for objects. Recursive functions (fib) must call the *memoized* version to benefit: O(2ⁿ) becomes O(n).",
      "**once**: a boolean flag + stored result in a closure. Later calls return the stored result without calling `fn`.",
      "**Infinite currying**: return a function that accumulates until it is called with no argument (the terminator). Another variant uses `valueOf`/`toString` so the chain coerces to a number.",
    ],
    codes: [{
      title: 'Solution + tests', src: `function memoize(fn, resolver = (...a) => JSON.stringify(a)) {
  const cache = new Map();
  const m = function (...args) {
    const k = resolver(...args);
    if (cache.has(k)) return cache.get(k);
    const v = fn.apply(this, args);
    cache.set(k, v);
    return v;
  };
  m.cache = cache;
  return m;
}
let calls = 0;
const square = memoize((n) => { calls++; return n * n; });
console.log(square(4), square(4), square(5), calls);
const fib = memoize((n) => (n < 2 ? n : fib(n - 1) + fib(n - 2)));
console.log(fib(50));

const once = (fn) => {
  let done = false, result;
  return function (...a) { if (!done) { done = true; result = fn.apply(this, a); } return result; };
};
const init = once(() => { console.log('init!'); return 42; });
console.log(init(), init());

const sum = (a) => (b) => (b === undefined ? a : sum(a + b));
console.log(sum(1)(2)(3)());`, out: `16 16 25 2
12586269025
init!
42 42
6` }],
    traps: ["Memoizing impure functions (time, random, I/O) returns stale answers.", "`JSON.stringify` keys ignore functions/undefined and are slow for big args; unbounded caches leak (use an LRU or `WeakMap` for object keys).", "Memoizing async functions caches the *promise*: decide whether rejected promises should stay cached."],
    qa: [
      { q: 'How does memoization work?', a: "It stores results keyed by arguments, so repeated calls with the same inputs return the cached value instead of recomputing. It trades memory for time and requires pure functions." },
      { q: 'How would you limit the memoize cache?', a: "Add a max size with LRU eviction (see the LRU lesson), or a TTL per entry." },
    ],
    related: ['closures', 'hof', 'machine-lru'],
  },
  {
    id: 'machine-clone', cat: 'machine', icon: '🧬', title: 'deepClone, deepEqual, get(path) & flatten object',
    tagline: 'Recursion over objects with the edge cases interviewers probe.',
    ask: "Task: \"Deep clone an object\" (handle cycles, Date, Map, Set), then \"deep equal\", lodash-style `get`, and flattening nested keys.",
    idea: [
      "**deepClone:** primitives return as-is; keep a `WeakMap` of already-cloned objects to **handle cycles**; special-case `Date`, `RegExp`, `Map`, `Set`; for arrays/objects recurse over keys, preserving the prototype with `Object.create(Object.getPrototypeOf(v))`. (Or just use `structuredClone` and say so first!)",
      "**deepEqual:** `Object.is` fast path, then compare prototypes, key counts, and recurse. **Key order does not matter**, because each key of `a` is looked up in `b`. For **cycles**, remember which pairs are already being compared. Say what you treat as identity only (here `Set` members and `Map` keys).",
      "**get(obj, 'a.b.0.c', default):** split the path and walk with optional chaining; return the default only for `undefined`. **flatten object:** recurse building `'a.b.c'` keys.",
    ],
    codes: [{
      title: 'Solution + tests', src: `function deepClone(v, seen = new WeakMap()) {
  if (v === null || typeof v !== 'object') return v;
  if (seen.has(v)) return seen.get(v);
  if (v instanceof Date) return new Date(v);
  if (v instanceof RegExp) return new RegExp(v.source, v.flags);
  let out;
  if (v instanceof Map) {
    out = new Map(); seen.set(v, out);
    v.forEach((x, k) => out.set(deepClone(k, seen), deepClone(x, seen)));
    return out;
  }
  if (v instanceof Set) {
    out = new Set(); seen.set(v, out);
    v.forEach((x) => out.add(deepClone(x, seen)));
    return out;
  }
  out = Array.isArray(v) ? [] : Object.create(Object.getPrototypeOf(v));
  seen.set(v, out);
  for (const k of Object.keys(v)) out[k] = deepClone(v[k], seen);
  return out;
}
const src = { n: 1, d: new Date(0), re: /a/g, m: new Map([['k', { z: 1 }]]), s: new Set([1]), arr: [1, { x: 2 }] };
src.self = src;
const c = deepClone(src);
console.log(c !== src, c.self === c, c.arr[1] !== src.arr[1], c.d instanceof Date, c.m.get('k').z, c.re.flags);

function isEqual(a, b, seen = new Map()) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (a instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (a instanceof RegExp) return String(a) === String(b);
  // cycles: a pair we are already comparing further up counts as equal; the rest of the walk decides
  if (!seen.has(a)) seen.set(a, new Set());
  if (seen.get(a).has(b)) return true;
  seen.get(a).add(b);
  if (a instanceof Map) return a.size === b.size && [...a].every(([k, v]) => b.has(k) && isEqual(v, b.get(k), seen));
  if (a instanceof Set) return a.size === b.size && [...a].every((v) => b.has(v));
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.hasOwn(b, k) && isEqual(a[k], b[k], seen));
}
console.log(isEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), isEqual({ a: 1 }, { a: 1, b: undefined }), isEqual(NaN, NaN));
const x = { name: 'a' }, y = { name: 'a' };
x.self = x; y.self = y;
console.log(isEqual(x, y), isEqual({ a: 1, b: 2 }, { b: 2, a: 1 }));       // cycles, key order
console.log(isEqual(new Date(0), new Date(1)), isEqual(new Map([['k', [1]]]), new Map([['k', [1]]])));

const get = (o, path, def) => {
  const r = path.split('.').reduce((x, k) => x?.[k], o);
  return r === undefined ? def : r;
};
console.log(get({ a: { b: [10, { c: 3 }] } }, 'a.b.1.c'), get({}, 'x.y', 'dflt'));

const flatten = (o, p = '') => Object.entries(o).reduce((acc, [k, v]) =>
  (v && typeof v === 'object' && !Array.isArray(v) ? { ...acc, ...flatten(v, p + k + '.') } : { ...acc, [p + k]: v }), {});
console.log(flatten({ a: 1, b: { c: 2, d: { e: 3 } } }));`,
      out: `true true true true 1 g
true false true
true true
false true
3 dflt
{ a: 1, 'b.c': 2, 'b.d.e': 3 }` }],
    traps: ["Without the `seen` map a circular structure overflows the stack.", "Cloning class instances with `{...v}` loses their prototype/methods.", "Functions are copied by reference in any clone; `structuredClone` throws on them."],
    qa: [
      { q: 'How do you handle circular references in deep clone?', a: "Keep a `WeakMap` from original to clone; when you meet an object you've already seen, return its clone instead of recursing." },
      { q: 'How does deep equal avoid looping forever on circular objects?', a: "Keep a `Map` from each object in `a` to the objects of `b` it is being compared with. Meeting the same pair again returns `true`: if anything else differs, the walk still finds it and returns `false`." },
      { q: 'Why not JSON.parse(JSON.stringify())?', a: "It drops `undefined`, functions and symbols, stringifies Dates, loses Maps/Sets, and throws on cycles." },
    ],
    related: ['references', 'objects'],
  },
  {
    id: 'machine-emitter', cat: 'machine', icon: '📣', title: 'EventEmitter / Pub-Sub',
    tagline: '`on`, `off`, `once`, `emit`: the observer pattern in 15 lines.',
    ask: "Task: \"Build an event emitter.\" Follow-ups: unsubscribe function, `once`, removing a `once` listener by its original function, and not breaking when a listener removes itself during `emit`.",
    idea: [
      "Store a `Map<eventName, Set<listener>>`. `on` adds and returns an **unsubscribe function** (great API). `emit` calls each listener with the args.",
      "**Iterate over a copy** of the listeners during `emit`, otherwise a listener that unsubscribes (like `once`) mutates the collection mid-loop and skips others.",
      "`once` wraps the listener in a function that removes itself first and then calls the original. Keep a reference to the original (`wrapper.original`) so `off(evt, original)` still works.",
    ],
    codes: [{
      title: 'Solution + tests', src: `class Emitter {
  #h = new Map();
  on(evt, fn) {
    if (!this.#h.has(evt)) this.#h.set(evt, new Set());
    this.#h.get(evt).add(fn);
    return () => this.off(evt, fn);
  }
  off(evt, fn) {
    const s = this.#h.get(evt);
    if (!s) return;
    for (const h of s) if (h === fn || h.original === fn) s.delete(h);
  }
  once(evt, fn) {
    const w = (...a) => { this.off(evt, w); fn(...a); };
    w.original = fn;
    return this.on(evt, w);
  }
  emit(evt, ...args) {
    const list = [...(this.#h.get(evt) ?? [])];
    list.forEach((fn) => fn(...args));
    return list.length > 0;
  }
}
const e = new Emitter();
const off = e.on('msg', (x) => console.log('A', x));
e.once('msg', (x) => console.log('once', x));
e.emit('msg', 1);
e.emit('msg', 2);
off();
console.log(e.emit('msg', 3), e.emit('nobody'));`, out: `A 1
once 1
A 2
false false` }],
    traps: ["Mutating the listener set while iterating it.", "A listener that throws stops the remaining listeners; decide whether to catch per listener.", "Forgetting to unsubscribe is the #1 source of leaks with emitters."],
    qa: [
      { q: 'Observer vs pub/sub?', a: "In the observer pattern observers subscribe directly to a subject. Pub/sub adds a broker/channel between publishers and subscribers so they don't know each other." },
      { q: 'How do you avoid memory leaks with emitters?', a: "Always unsubscribe (return an unsubscribe function, use `AbortSignal`, clean up in teardown) and cap listener counts." },
    ],
    related: ['events', 'closures'],
  },
  {
    id: 'machine-pool', cat: 'machine', icon: '🚦', title: 'Retry with backoff & promise pool (concurrency limit)',
    tagline: 'The two async utilities every backend/full-stack interview eventually asks for.',
    ask: "Task: \"Retry a flaky call with exponential backoff\" and \"run 100 requests but only 5 at a time\".",
    idea: [
      "**retry:** loop `try { return await fn() } catch`, wait (`sleep`) and **multiply the delay** each time (exponential backoff; add random **jitter** in real life), rethrow when out of attempts. Only retry **idempotent** or safe operations and only for retryable errors (network, 5xx, 429).",
      "**pool:** start `limit` **workers**; each worker repeatedly takes the next task index from a shared counter, awaits it and stores the result at its index. When all workers finish, all tasks are done, and at most `limit` run at once. Results keep input order.",
      "Bonus: `Promise.all` on 1000 tasks starts them all at once and may overload a server or hit rate limits. The pool is the fix.",
    ],
    codes: [{
      title: 'Solution + tests', src: `const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function retry(fn, { retries = 3, delay = 10, factor = 2 } = {}) {
  let wait = delay;
  for (let attempt = 0; ; attempt++) {
    try { return await fn(attempt); }
    catch (e) {
      if (attempt >= retries) throw e;
      await sleep(wait);
      wait *= factor;
    }
  }
}

async function pool(tasks, limit) {
  const results = new Array(tasks.length);
  let next = 0;
  async function worker() {
    while (next < tasks.length) { const i = next++; results[i] = await tasks[i](); }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

let attempts = 0;
console.log(await retry(async () => { if (++attempts < 3) throw new Error('flaky'); return 'ok after ' + attempts; }));
try { await retry(async () => { throw new Error('always'); }, { retries: 1, delay: 1 }); }
catch (e) { console.log('gave up:', e.message); }

let running = 0, peak = 0;
const job = (v, ms) => async () => { running++; peak = Math.max(peak, running); await sleep(ms); running--; return v; };
console.log(await pool([job('a', 20), job('b', 5), job('c', 5), job('d', 5), job('e', 5)], 2), 'peak', peak);`,
      out: `ok after 3
gave up: always
[ 'a', 'b', 'c', 'd', 'e' ] peak 2` }],
    traps: ["Retrying non-idempotent calls (payments) causes duplicates: use idempotency keys.", "Synchronized retries from many clients cause a thundering herd: add jitter.", "In the pool, `next++` is safe only because JS is single-threaded; in worker threads you'd need atomics."],
    qa: [
      { q: 'What is exponential backoff and why jitter?', a: "Wait longer after each failure (1s, 2s, 4s...) to give the server time to recover. Jitter randomises the wait so many clients don't retry at the same instant." },
      { q: 'How do you limit concurrency of async tasks?', a: "Run N workers that pull from a shared queue (or use a semaphore). `Promise.all` alone starts everything at once." },
    ],
    related: ['async-await', 'combinators', 'abort'],
  },
  {
    id: 'machine-lru', cat: 'machine', icon: '🗂️', title: 'LRU cache',
    tagline: 'O(1) get/put using the insertion order of a `Map`.',
    ask: "Task: \"Design an LRU cache with `get` and `put` in O(1).\" The classic answer is hashmap + doubly linked list; in JS a `Map` gives you both in one.",
    idea: [
      "A `Map` iterates in **insertion order**. To mark a key as *recently used*, **delete and re-insert** it so it moves to the end. The **least recently used** key is therefore always `map.keys().next().value`.",
      "`get`: if missing return `undefined`; otherwise move to the end and return. `put`: delete the key if present, insert at the end, and if `size > capacity` evict the first key.",
      "Say out loud the alternative: a hash map pointing into a doubly linked list gives the same O(1), and is what you'd write in languages without ordered maps.",
    ],
    codes: [{
      title: 'Solution + tests', src: `class LRUCache {
  #cap; #map = new Map();
  constructor(cap) { this.#cap = cap; }
  get(k) {
    if (!this.#map.has(k)) return undefined;
    const v = this.#map.get(k);
    this.#map.delete(k);
    this.#map.set(k, v);          // mark as most recently used
    return v;
  }
  put(k, v) {
    this.#map.delete(k);
    this.#map.set(k, v);
    if (this.#map.size > this.#cap) this.#map.delete(this.#map.keys().next().value);
  }
  keys() { return [...this.#map.keys()]; }
}
const c = new LRUCache(2);
c.put('a', 1); c.put('b', 2);
c.get('a');
c.put('c', 3);
console.log(c.keys(), c.get('b'), c.get('a'));`, out: `[ 'a', 'c' ] undefined 1` }],
    traps: ["Forgetting to refresh recency on `get` turns it into a FIFO cache.", "`if (!cache.get(k))` mis-handles stored falsy values like `0`; use `has`.", "No TTL means stale data; combine LRU with expiry when needed."],
    qa: [
      { q: 'Why is a Map suitable for an LRU cache?', a: "It preserves insertion order and has O(1) `get/set/delete`, so moving a key to the end and evicting the first key are both constant time." },
      { q: 'What would you change for a distributed cache?', a: "Use Redis with `maxmemory-policy allkeys-lru`, think about consistency and TTLs, and cache stampedes (request coalescing)." },
    ],
    related: ['collections', 'machine-memo'],
  },
  {
    id: 'machine-utils', cat: 'machine', icon: '🧰', title: 'Warm-ups: chunk, uniqBy, shuffle, anagram, palindrome, FizzBuzz',
    tagline: 'Small problems that open many interviews. Do them fast and cleanly.',
    ask: "Short tasks used as a warm-up or phone screen. Interviewers check correctness, edge cases and big-O, not cleverness.",
    idea: [
      "**chunk:** slice in steps of `n`. **uniqBy:** keep the *first* item per key using a `Map`/`Set` (O(n)). **shuffle:** Fisher–Yates (swap each element with a random earlier one), which is unbiased, unlike `sort(() => Math.random() - 0.5)`.",
      "**Anagram:** compare sorted letters (O(n log n)) or count frequencies (O(n)). **Palindrome:** normalise (lowercase, strip non-alphanumerics) then compare to the reverse. **FizzBuzz:** check `15` first.",
      "For each: state the complexity, name edge cases (empty input, duplicates, unicode), and offer the optimisation.",
    ],
    codes: [{
      title: 'Solutions + tests', src: `const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const uniqBy = (a, f) => [...a.reduce((m, x) => (m.has(f(x)) ? m : m.set(f(x), x)), new Map()).values()];
const shuffle = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};
const isAnagram = (a, b) => [...a.toLowerCase()].sort().join('') === [...b.toLowerCase()].sort().join('');
const isPalindrome = (s) => { const t = s.toLowerCase().replace(/[^a-z0-9]/g, ''); return t === [...t].reverse().join(''); };
const freq = (s) => [...s].reduce((m, c) => ((m[c] = (m[c] ?? 0) + 1), m), {});
const fizz = (n) => Array.from({ length: n }, (_, i) => {
  const k = i + 1;
  return k % 15 === 0 ? 'FizzBuzz' : k % 3 === 0 ? 'Fizz' : k % 5 === 0 ? 'Buzz' : k;
});

console.log(chunk([1, 2, 3, 4, 5], 2), uniqBy([{ id: 1, v: 'a' }, { id: 1, v: 'b' }, { id: 2, v: 'c' }], (x) => x.id));
const s = shuffle([1, 2, 3, 4, 5]);
console.log(s.length, [...s].sort().join(''));
console.log(isAnagram('Listen', 'Silent'), isPalindrome('A man, a plan, a canal: Panama'), freq('hello'));
console.log(fizz(15).slice(-5).join(' '));`,
      out: `[ [ 1, 2 ], [ 3, 4 ], [ 5 ] ] [ { id: 1, v: 'a' }, { id: 2, v: 'c' } ]
5 12345
true true { h: 1, e: 1, l: 2, o: 1 }
11 Fizz 13 14 FizzBuzz` }],
    traps: ["`arr.sort(() => Math.random() - 0.5)` is biased and inconsistent across engines.", "`[...str]` splits by code point, `str.split('')` by UTF-16 unit; emoji differ.", "Mutating the input array when the spec says return a new one."],
    qa: [
      { q: 'Why is Fisher–Yates better than sorting randomly?', a: "It produces every permutation with equal probability in O(n); a random comparator violates sort's assumptions and is biased." },
      { q: 'How do you check an anagram in O(n)?', a: "Count character frequencies in a `Map` (increment for one string, decrement for the other) and check all counts are zero." },
    ],
    related: ['array-methods', 'collections'],
  },
];
