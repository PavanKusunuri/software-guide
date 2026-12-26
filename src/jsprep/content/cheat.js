/* One-page revision sheet */
export const CHEAT = [
  { t: 'Types & equality', icon: '🔤', items: [
    "7 primitives: string, number, boolean, undefined, null, symbol, bigint. Everything else is an object.",
    "`typeof null === 'object'` (bug), arrays are objects: use `Array.isArray`.",
    "Falsy: `false 0 -0 0n '' null undefined NaN`. Everything else is truthy.",
    "Use `===`. `x == null` is the one OK `==`. `NaN` only equals itself via `Object.is`.",
    "`??` falls back for null/undefined only; `||` for any falsy value.",
  ] },
  { t: 'Scope & closures', icon: '🔭', items: [
    "`var`: function scope, hoisted as `undefined`. `let/const`: block scope, TDZ before the declaration line.",
    "Function declarations hoist with their body; function expressions do not.",
    "Closure = function + the lexical scope it was created in. Captures variables, not values.",
    "Loop + `setTimeout` bug: `var` shares one binding; `let` creates one per iteration.",
  ] },
  { t: 'this', icon: '👉', items: [
    "Priority: `new` > `call/apply/bind` > `obj.method()` > default (undefined in strict).",
    "Arrow functions have no own `this`/`arguments`/`prototype`; cannot be `new`ed.",
    "`bind` returns a new function; `call/apply` invoke immediately (list vs array of args).",
  ] },
  { t: 'Objects & prototypes', icon: '🧬', items: [
    "Property lookup walks the prototype chain to `Object.prototype` then `null`.",
    "`class` is sugar over prototypes: methods live on `Class.prototype`.",
    "Always pass-by-value; objects hold references. Spread/`assign` are shallow; `structuredClone` is deep.",
    "`freeze` (no change) ⊃ `seal` (no add/delete) ⊃ `preventExtensions` (no add). All shallow.",
    "Key order: integer keys ascending, then strings by insertion, then symbols.",
  ] },
  { t: 'Event loop', icon: '♻️', items: [
    "Order: sync code → ALL microtasks → (render) → ONE macrotask → microtasks → repeat.",
    "Microtasks: promise reactions, `await` continuations, `queueMicrotask`. Macrotasks: timers, I/O, UI events.",
    "Node: `nextTick` > promise microtasks > timers > `setImmediate` (check phase).",
    "An `async` function runs synchronously until its first `await`.",
    "Returning a promise from `.then` costs extra ticks.",
  ] },
  { t: 'Promises & async', icon: '⏳', items: [
    "`all`: fail-fast; `allSettled`: never rejects; `race`: first to settle; `any`: first to fulfil (AggregateError).",
    "`then` returns a new promise; `catch` recovers; `finally` passes values through.",
    "`forEach(async ...)` doesn't wait. Use `for...of` + `await` or `Promise.all(map())`.",
    "`fetch` rejects only on network errors; check `res.ok`. Cancel with `AbortController`.",
  ] },
  { t: 'Arrays & collections', icon: '📚', items: [
    "Mutating: `push pop shift unshift splice sort reverse fill`. Non-mutating: `map filter slice concat toSorted toReversed`.",
    "`sort()` defaults to string order: pass `(a, b) => a - b`.",
    "`reduce` needs an initial value for empty arrays.",
    "`Set` for unique/membership, `Map` for any-key dictionaries, `WeakMap` for object-keyed metadata without leaks.",
  ] },
  { t: 'Browser & Node', icon: '🌐', items: [
    "Events: capture ↓, target, bubble ↑. Delegation = one listener + `event.target.closest()`.",
    "Layout thrashing: batch reads then writes. Animate `transform/opacity` with `requestAnimationFrame`.",
    "Auth tokens: `HttpOnly; Secure; SameSite` cookies, not `localStorage`.",
    "CORS is enforced by the browser; non-simple requests send an `OPTIONS` preflight.",
    "Node: one JS thread + libuv thread pool. CPU work → `worker_threads`; use all cores → `cluster`/processes.",
    "Streams process chunks; respect backpressure; prefer `pipeline`.",
  ] },
  { t: 'Interview habits', icon: '🎯', items: [
    "Restate the problem, ask about edge cases (empty, duplicates, huge input), then code.",
    "Say the complexity out loud. Mention the built-in (`structuredClone`, `Promise.all`) before re-implementing it.",
    "Test with 2-3 examples including the weird one. Keep functions small and named.",
  ] },
];
