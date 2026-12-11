/* Section 3: Asynchronous JavaScript */
export const ASYNC = [
  {
    id: 'event-loop', cat: 'async', icon: '♻️', title: 'Call stack & the event loop',
    tagline: 'One thread, two queues, and a strict order for who runs next.',
    ask: "The most important topic in the whole guide. Expect 'what is the output?' with timers, promises and `async/await` mixed together.",
    idea: [
      "JavaScript runs your code on **one thread** with a **call stack**: functions push when called and pop when they return. Slow work (timers, network, file I/O) is handed to the **host** (browser Web APIs or Node's libuv) which runs it in the background and later puts a callback in a queue.",
      "There are two kinds of queue. The **macrotask queue** (a.k.a. task queue) holds `setTimeout`/`setInterval` callbacks, I/O, UI events, `MessageChannel`. The **microtask queue** holds promise callbacks (`.then/.catch/.finally`), code after `await`, `queueMicrotask` and `MutationObserver`.",
      "**The loop:** run the current script to completion → **drain the entire microtask queue** (including microtasks queued by microtasks) → in browsers maybe render → take **one** macrotask → drain microtasks again → repeat. So *a resolved promise always beats a `setTimeout(0)`*.",
      "Consequences: a long synchronous loop **blocks** everything (clicks, rendering, timers). `setTimeout(fn, 0)` really means \"after at least 0ms and after the current work and all microtasks\". An endless chain of microtasks can **starve** rendering and timers.",
    ],
    demo: 'eventloop',
    codes: [
      { title: 'Ordering rules', src: `console.log('1 sync');
setTimeout(() => console.log('5 timeout'), 0);
Promise.resolve().then(() => console.log('3 promise'));
queueMicrotask(() => console.log('4 queueMicrotask'));
console.log('2 sync');`, out: `1 sync
2 sync
3 promise
4 queueMicrotask
5 timeout` },
      { title: 'async functions and await', src: `async function f() { return 1; }
console.log(f() instanceof Promise);
f().then((v) => console.log('then', v));
(async () => {
  console.log('before');
  await null;
  console.log('after await');
})();
console.log('end');`, out: `true
before
end
then 1
after await` },
    ],
    traps: ["Timers are *minimum* delays, not guarantees: a busy stack delays them (and browsers clamp nested timers to ≥4ms).", "`await x` always yields to the microtask queue, even if `x` is not a promise.", "In Node, `process.nextTick` runs before promise microtasks, and `setImmediate` runs in the check phase after I/O (see Node.js runtime)."],
    qa: [
      { q: 'Explain the event loop.', a: "JS is single-threaded. The call stack runs synchronous code; async work is delegated to the host and its callbacks queue up. When the stack is empty the loop drains all microtasks, then runs one macrotask, then repeats." },
      { q: 'Microtask vs macrotask?', a: "Microtasks (promise reactions, `queueMicrotask`, code after `await`) run right after the current task and before the next macrotask. Macrotasks (timers, I/O, UI events) run one per loop turn. Microtasks have priority." },
      { q: 'Why does setTimeout(fn, 0) not run immediately?', a: "The callback must wait in the macrotask queue until the current script finishes and all microtasks have run. Browsers also enforce minimum delays on nested timers." },
      { q: 'How do you avoid blocking the main thread?', a: "Break work into chunks (`setTimeout`/`requestIdleCallback`/`scheduler.yield`), use Web Workers for CPU-heavy tasks, stream data, and avoid giant synchronous loops and JSON operations." },
    ],
    related: ['promises', 'async-await', 'node-runtime'],
  },
  {
    id: 'promises', cat: 'async', icon: '🤝', title: 'Callbacks & Promises',
    tagline: 'From callback hell to chainable, composable futures.',
    ask: "\"What are the states of a Promise?\", \"how does chaining and error propagation work?\" and writing `promisify` or `new Promise` wrappers.",
    idea: [
      "A **callback** is a function you hand to async code to call later. Nested callbacks (**callback hell**) are hard to read, and error handling and control flow are manual (Node's convention: `(err, result)`).",
      "A **Promise** is an object representing a future value with three states: **pending → fulfilled** or **pending → rejected**. Once settled it never changes. The executor runs **synchronously**; the `.then` callbacks always run **asynchronously** (microtask).",
      "`.then(onOk, onErr)` returns a **new promise**, enabling chains. Returning a value passes it on; returning a promise waits for it; throwing (or a rejection) skips to the next `.catch`. `.catch` can **recover** by returning a value, and `.finally` runs either way without changing the result.",
      "**Unhandled rejections** crash Node (since v15) and log errors in browsers: always end chains with `.catch` or use `try/catch` with `await`. Wrap callback APIs with `new Promise` or `util.promisify`.",
    ],
    codes: [
      { title: 'Chaining, errors and recovery', src: `const wait = (ms, v, fail) => new Promise((res, rej) =>
  setTimeout(() => (fail ? rej(new Error(v)) : res(v)), ms));

wait(10, 'a')
  .then((v) => { console.log(v); return wait(10, 'b'); })
  .then((v) => { console.log(v); throw new Error('boom'); })
  .then(() => console.log('skipped'))
  .catch((e) => { console.log('caught', e.message); return 'recovered'; })
  .then((v) => console.log(v))
  .finally(() => console.log('finally'));`, out: `a
b
caught boom
recovered
finally` },
      { title: 'Executor is sync, then is async, settles once', src: `const p = new Promise((res, rej) => {
  console.log('executor runs now');
  res(1); res(2); rej(new Error('ignored'));
});
p.then((v) => console.log('value', v));
console.log('sync after');`, out: `executor runs now
sync after
value 1` },
    ],
    traps: ["Forgetting to `return` the inner promise inside `.then` breaks the chain (the next step runs early with `undefined`).", "`.then(a).catch(b)` is not the same as `.then(a, b)`: only the first catches errors thrown by `a`.", "`new Promise(async (res) => ...)` swallows errors thrown inside; avoid the async executor."],
    qa: [
      { q: 'What are the states of a promise?', a: "Pending, fulfilled, rejected. Fulfilled and rejected are 'settled' and immutable." },
      { q: 'What does .then return?', a: "A new promise, resolved with the callback's return value (or adopting the returned promise), rejected if the callback throws. That makes chaining possible." },
      { q: 'What is callback hell and how do you avoid it?', a: "Deeply nested callbacks that are hard to read and error-handle. Use named functions, promises, `async/await`, and small composable helpers." },
      { q: 'Implement sleep / promisify.', a: "`const sleep = ms => new Promise(r => setTimeout(r, ms));` and `promisify = fn => (...a) => new Promise((res, rej) => fn(...a, (e, v) => e ? rej(e) : res(v)))`." },
    ],
    related: ['event-loop', 'async-await', 'combinators'],
  },
  {
    id: 'async-await', cat: 'async', icon: '⏳', title: 'async / await & error handling',
    tagline: 'Promises that read like synchronous code, with the same traps.',
    ask: "\"Sequential vs parallel awaits\", \"why doesn't `forEach` wait?\" and how errors travel through async code.",
    idea: [
      "`async` functions **always return a promise**. `await p` pauses *that function* (not the thread) until `p` settles, resuming in a microtask; a rejection becomes a thrown exception you handle with `try/catch/finally`.",
      "**Sequential vs parallel:** `await a(); await b();` runs one after the other. To run concurrently start both first, then wait: `await Promise.all([a(), b()])`. Accidentally serial awaits are the #1 async performance bug in code reviews.",
      "Loops: `for...of` with `await` is sequential; `arr.forEach(async ...)` **fires all and does not wait**; `await Promise.all(arr.map(async ...))` is parallel. For a concurrency limit use a pool (see Machine coding).",
      "Top-level `await` works in ES modules. Always handle errors: an `async` function that throws returns a rejected promise, and if nobody awaits it you get an *unhandled rejection*.",
    ],
    codes: [{
      title: 'Sequential vs parallel, errors, forEach trap', src: `const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let log = [];
const task = async (n) => { log.push('start' + n); await wait(10); log.push('end' + n); };

for (const n of [1, 2]) await task(n);
console.log(log.join(' '));
log = [];
await Promise.all([1, 2].map(task));
console.log(log.join(' '));

try { await Promise.reject(new Error('bad')); }
catch (e) { console.log('caught', e.message); }
finally { console.log('cleanup'); }

[1, 2].forEach(async (n) => { await wait(5); console.log('forEach', n); });
console.log('forEach does not wait');
await wait(20);`,
      out: `start1 end1 start2 end2
start1 start2 end1 end2
caught bad
cleanup
forEach does not wait
forEach 1
forEach 2`,
    }],
    traps: ["`return promise` inside `try` without `await` skips the `catch` (the rejection happens after the function exits). Use `return await` when you need the catch.", "`await` in a loop serialises requests; use `Promise.all` when iterations are independent.", "Errors thrown in an un-awaited promise are unhandled rejections."],
    qa: [
      { q: 'What does async/await compile down to?', a: "Promises (and historically generators). An `async` function returns a promise; `await` subscribes to a promise and resumes the function as a microtask." },
      { q: 'How do you run promises in parallel with await?', a: "Create them first, then `await Promise.all([...])`. Not `await` inside the loop body for independent tasks." },
      { q: 'How do you handle errors in async code?', a: "`try/catch` around `await`, `.catch` on promise chains, and a global handler (`unhandledrejection` event / `process.on('unhandledRejection')`) as a last-resort logger." },
    ],
    related: ['promises', 'combinators', 'machine-pool'],
  },
  {
    id: 'combinators', cat: 'async', icon: '🏁', title: 'Promise.all / allSettled / race / any',
    tagline: 'Four ways to wait for many promises, and when each one fits.',
    ask: "Very common: \"difference between `all` and `allSettled`?\" and then \"implement `Promise.all`\" (see Machine coding).",
    idea: [
      "**`Promise.all`**: resolves with an array of results in input order when **all** succeed; **rejects immediately** on the first rejection (others keep running but are ignored). Use when every result is required.",
      "**`Promise.allSettled`**: waits for **all** to finish and never rejects; each item is `{ status, value | reason }`. Use for batch jobs where partial success is fine.",
      "**`Promise.race`**: settles with the **first settled** promise (success *or* failure). Classic use: a **timeout** by racing against a rejecting timer. **`Promise.any`**: first **fulfilled**; rejects with `AggregateError` only if all reject. Use for redundant mirrors or fallbacks.",
      "Remember none of these can **cancel** the losing work; pair with `AbortController` when requests should really stop. `Promise.withResolvers()` gives you `{ promise, resolve, reject }` without the executor boilerplate.",
    ],
    codes: [{
      title: 'The four combinators', src: `const ok = (v, ms) => new Promise((r) => setTimeout(() => r(v), ms));
const bad = (m, ms) => new Promise((_, rej) => setTimeout(() => rej(new Error(m)), ms));

console.log(await Promise.all([ok(1, 20), ok(2, 5)]));
console.log(await Promise.allSettled([ok('x', 5), bad('nope', 5)]));
console.log(await Promise.race([ok('slow', 30), ok('fast', 5)]));
console.log(await Promise.any([bad('e1', 5), ok('winner', 15)]));
try { await Promise.all([ok(1, 20), bad('fail fast', 5)]); } catch (e) { console.log(e.message); }
try { await Promise.any([bad('a', 1), bad('b', 1)]); } catch (e) { console.log(e.constructor.name, e.errors.length); }`,
      out: `[ 1, 2 ]
[ { status: 'fulfilled', value: 'x' }, { status: 'rejected', reason: Error: nope } ]
fast
winner
fail fast
AggregateError 2`,
    }],
    traps: ["`Promise.all([])` resolves immediately with `[]`; `Promise.any([])` rejects.", "Results of `all` keep **input order**, not completion order.", "`race` with a timeout does not stop the slow operation."],
    qa: [
      { q: 'all vs allSettled?', a: "`all` fails fast on the first rejection; `allSettled` always waits for everything and reports each outcome." },
      { q: 'race vs any?', a: "`race` takes the first promise to settle, even if it rejects. `any` takes the first to fulfil and ignores rejections unless all fail." },
      { q: 'How do you add a timeout to a promise?', a: "`Promise.race([work, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])`, ideally combined with `AbortSignal.timeout(ms)` to cancel the real work." },
    ],
    related: ['promises', 'machine-promise'],
  },
  {
    id: 'debounce', cat: 'async', icon: '🎚️', title: 'Debounce vs throttle',
    tagline: 'Two ways to tame a firehose of events: wait for quiet, or cap the rate.',
    ask: "Asked in conceptual form (\"when would you use each?\") and as a coding task (see Machine coding).",
    idea: [
      "**Debounce** delays the call until the events have **stopped** for N ms. Every new event resets the timer. Use for *search-as-you-type*, auto-save, window-resize recalculation: \"run once when the user pauses\".",
      "**Throttle** guarantees the function runs **at most once per N ms**, no matter how many events arrive. Use for scroll/mousemove handlers, drag, analytics pings and rate limiting: \"run regularly while events continue\".",
      "Variants: **leading** (fire on the first event) vs **trailing** (fire after the last); `requestAnimationFrame` is a throttle tied to the display refresh. Both are closures holding a timer or a timestamp.",
      "Try the visualiser below: tap the button quickly and watch how the raw events turn into far fewer debounced and throttled calls.",
    ],
    demo: 'debounce',
    codes: [{
      title: 'Both in a few lines', src: `function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}
function throttle(fn, ms) {
  let last = 0;
  return (...a) => { const now = Date.now(); if (now - last >= ms) { last = now; fn(...a); } };
}
const d = debounce((x) => console.log('debounced', x), 30);
const t = throttle((x) => console.log('throttled', x), 30);
for (let i = 1; i <= 5; i++) { d(i); t(i); }`,
      out: `throttled 1
debounced 5`,
    }],
    traps: ["Creating the debounced function **inside** a render or handler (a new closure each time) defeats it: create it once.", "Debounced functions need `cancel`/`flush` for cleanup (e.g. on unmount).", "Throttle should usually keep the trailing call so the final state is not lost."],
    qa: [
      { q: 'Debounce vs throttle?', a: "Debounce waits until activity stops, then fires once. Throttle fires at a steady maximum rate during activity. Debounce for 'final value' tasks (search), throttle for 'continuous feedback' (scroll)." },
      { q: 'How would you implement debounce with leading and trailing options?', a: "Track a timer. If `leading` and no timer is active, call immediately. On each event reset the timer; when it expires, call if `trailing` and there were calls after the leading one." },
    ],
    related: ['closures', 'machine-debounce'],
  },
  {
    id: 'abort', cat: 'async', icon: '🛑', title: 'fetch, AbortController & race conditions',
    tagline: 'Cancel what you no longer need and ignore stale answers.',
    ask: "Full-stack favourite: \"how do you cancel a request?\", \"`fetch` doesn't reject on 404: why?\", \"how do you stop an out-of-order response overwriting newer data?\"",
    idea: [
      "`fetch` rejects **only on network failure** (or abort). HTTP errors like 404/500 *resolve* with `res.ok === false`, so always check `res.ok`. The body is a one-shot stream: call `res.json()` **once**.",
      "**`AbortController`** gives you a `signal` to pass to `fetch` (or your own async code). `controller.abort()` makes the pending promise reject with an `AbortError`. `AbortSignal.timeout(ms)` creates a signal that aborts itself; `AbortSignal.any([...])` merges signals.",
      "**Race conditions:** typing 'a', 'ab', 'abc' fires three requests; if the first returns last it overwrites the right answer. Fix by aborting the previous request, or by remembering a request id and ignoring stale responses. In React, do this in the `useEffect` cleanup.",
      "Other must-knows: **retries** only for idempotent requests with exponential backoff and jitter, **timeouts** on every call, and sending credentials with `credentials: 'include'` (CORS rules apply).",
    ],
    codes: [
      { title: 'A cancellable fetch (browser / Node 18+)', src: `// not runnable here: needs a server
const ctrl = new AbortController();
const timer = setTimeout(() => ctrl.abort(), 3000);
try {
  const res = await fetch('/api/users', { signal: ctrl.signal });
  if (!res.ok) throw new Error('HTTP ' + res.status);   // fetch does not reject on 404/500
  const users = await res.json();
} catch (e) {
  if (e.name === 'AbortError') console.log('cancelled or timed out');
  else throw e;
} finally {
  clearTimeout(timer);
}` },
      { title: 'Abort works with any promise code', src: `const ctrl = new AbortController();
const slow = (signal) => new Promise((res, rej) => {
  const t = setTimeout(() => res('done'), 50);
  signal.addEventListener('abort', () => { clearTimeout(t); rej(signal.reason); });
});
const p = slow(ctrl.signal);
ctrl.abort(new Error('user cancelled'));
try { await p; } catch (e) { console.log(e.message, ctrl.signal.aborted); }
console.log(typeof AbortSignal.timeout);`, out: `user cancelled true
function` },
    ],
    traps: ["Aborting after the response resolved does nothing; aborting mid-body-read rejects `res.json()`.", "Retrying non-idempotent requests (POST payments) can double-charge. Use idempotency keys.", "Forgetting to clear timers/listeners after success leaks memory."],
    qa: [
      { q: 'Does fetch reject on a 404?', a: "No. It resolves with `res.ok === false`. It only rejects for network errors or aborts, so check `res.ok` or `res.status`." },
      { q: 'How do you cancel a fetch?', a: "Create an `AbortController`, pass `controller.signal` in the options, and call `controller.abort()`. The promise rejects with `AbortError`." },
      { q: 'How do you prevent out-of-order responses?', a: "Abort the previous request when a new one starts, or tag each request with an incrementing id and ignore responses that aren't the latest." },
    ],
    related: ['combinators', 'cors'],
  },
  {
    id: 'memory', cat: 'async', icon: '🧹', title: 'Memory, garbage collection & Web Workers',
    tagline: 'What stays alive, what leaks, and how to move heavy work off the main thread.',
    ask: "\"How does garbage collection work?\", \"name 4 causes of memory leaks\" and \"when would you use a Web Worker?\"",
    idea: [
      "JavaScript uses **automatic garbage collection** with **mark-and-sweep**: starting from **roots** (globals, the current call stack, active closures) the engine marks everything reachable and frees the rest. Reference counting alone fails on cycles, which is why it isn't used.",
      "**Leaks = things that stay reachable by accident:** forgotten timers/intervals, event listeners never removed, closures capturing big objects, detached DOM nodes still referenced from JS, ever-growing global caches/arrays, and un-cleaned subscriptions. Use `WeakMap`/`WeakRef` for caches keyed by objects.",
      "**Finding leaks:** Chrome DevTools → Memory → heap snapshots (compare before/after), the Performance monitor for a sawtooth that never returns to baseline; Node: `--inspect` and `process.memoryUsage()`.",
      "**Web Workers** (Node: `worker_threads`) run JS on **another thread** with their own event loop and memory. They communicate by **message passing** (structured clone, or transfer `ArrayBuffer`s for zero-copy) and cannot touch the DOM. Use them for parsing, image/video processing, encryption, and big computations.",
    ],
    codes: [{
      title: 'A leak and its fix (not runnable here)', src: `// LEAK: listener + timer keep 'bigData' alive forever
function mount() {
  const bigData = new Array(1e6).fill('x');
  window.addEventListener('resize', () => console.log(bigData.length));
  setInterval(() => console.log(bigData.length), 1000);
}

// FIX: keep handles and release them on teardown
function mountSafe() {
  const bigData = new Array(1e6).fill('x');
  const onResize = () => console.log(bigData.length);
  window.addEventListener('resize', onResize);
  const id = setInterval(onResize, 1000);
  return () => { window.removeEventListener('resize', onResize); clearInterval(id); };
}

// Worker: move CPU-heavy work off the main thread
const worker = new Worker('./sum-worker.js');
worker.postMessage({ n: 1e9 });
worker.onmessage = (e) => console.log('result', e.data);
// sum-worker.js: onmessage = ({ data }) => { let s = 0; for (let i = 0; i < data.n; i++) s += i; postMessage(s); };` }],
    traps: ["`delete obj.big` or setting a variable to `null` helps only if no other reference remains.", "Workers copy data via structured clone: sending huge objects back and forth can cost more than the work.", "`WeakRef` and `FinalizationRegistry` timing is non-deterministic: never rely on them for logic."],
    qa: [
      { q: 'How does JavaScript garbage collection work?', a: "Mark-and-sweep: from roots, mark all reachable objects; unmarked ones are freed. Engines like V8 use generational collection (young/old space) with incremental and concurrent marking to avoid long pauses." },
      { q: 'Common causes of memory leaks?', a: "Unremoved event listeners, uncleared timers, closures holding large data, global variables, detached DOM nodes, unbounded caches, and forgotten subscriptions." },
      { q: 'When would you use a Web Worker?', a: "For CPU-heavy work that would freeze the UI: large data processing, parsing, image manipulation, crypto, search indexes. Not for DOM work or tiny tasks." },
    ],
    related: ['closures', 'collections'],
  },
];
