export const CORE2 = [
  /* =============================================================== 7 */
  {
    id: 'callbacks', cat: 'async', icon: '📞', title: 'Callback functions',
    tagline: '"Call me back when you are done."',
    problem: 'JavaScript cannot wait: if it paused for a 2-second network request the whole page would freeze. A callback is the original answer: hand over a function and say "run this later".',
    demos: ['callback'],
    tryIt: ['Notice "after" prints **before** "got Asha".', 'Watch the timer live in the Web APIs box while the stack keeps working.', 'See the callback travel Web API → task queue → stack.'],
    body: [
      {
        h: 'What is a callback?',
        p: ['A **callback** is simply a function passed as an argument to another function, to be called later. That works because functions are first-class values. There are two flavours:'],
        list: ['**Synchronous callbacks** run immediately, inside the function you passed them to: `[1,2,3].map(cb)`, `arr.forEach(cb)`, `arr.sort(cb)`.', '**Asynchronous callbacks** run later, after something finishes: `setTimeout(cb, ms)`, `button.addEventListener("click", cb)`, `fs.readFile(path, cb)`.'],
        code: [{ t: 'Sync vs async callback', src: `[1, 2, 3].forEach((n) => console.log('sync', n));   // runs right now, in order\nconsole.log('A');\nsetTimeout(() => console.log('async'), 0);          // runs later\nconsole.log('B');\n// sync 1, sync 2, sync 3, A, B, async` }],
      },
      {
        h: 'Error-first callbacks (the Node.js convention)',
        p: ['Before promises, Node standardised on **error-first callbacks**: the first argument is the error (or `null`), the second is the result. You always check the error first.'],
        code: [{ t: 'Error-first style', src: `const fs = require('node:fs');\nfs.readFile('config.json', 'utf8', (err, data) => {\n  if (err) {                 // 1. always handle the error first\n    console.error('Could not read file', err.message);\n    return;                  // 2. and stop: don't fall through!\n  }\n  console.log(JSON.parse(data));\n});\n\n// Writing your own\nfunction divide(a, b, callback) {\n  if (b === 0) return callback(new Error('Divide by zero'));\n  callback(null, a / b);\n}\ndivide(10, 2, (err, result) => console.log(err ?? result));` }],
      },
      {
        h: 'Callback hell (the pyramid of doom)',
        p: ['When one async step depends on the previous one, callbacks nest deeper and deeper. Error handling is repeated at every level, and the flow reads sideways instead of top to bottom.'],
        code: [{ t: 'Callback hell → flat with promises', src: `// 😱 nested\ngetUser(1, (err, user) => {\n  if (err) return handle(err);\n  getOrders(user.id, (err, orders) => {\n    if (err) return handle(err);\n    getItems(orders[0].id, (err, items) => {\n      if (err) return handle(err);\n      console.log(items);\n    });\n  });\n});\n\n// 😌 the same logic with promises + async/await (see later lessons)\ntry {\n  const user   = await getUser(1);\n  const orders = await getOrders(user.id);\n  const items  = await getItems(orders[0].id);\n  console.log(items);\n} catch (err) { handle(err); }` }],
      },
      {
        h: 'Problems with callbacks',
        list: ['**Inversion of control**: you hand your function to code you do not control. It might call it twice, never, or too early.', '**Hard error handling**: errors cannot be caught by an outer `try/catch` because the callback runs on a *later* stack.', '**Hard composition**: running things in parallel, in sequence, with a timeout, with retries, all get awkward.'],
        code: [{ t: 'try/catch does not cross the async boundary', src: `try {\n  setTimeout(() => { throw new Error('late'); }, 0);\n} catch (e) {\n  console.log('never reached');   // the throw happens on a different stack\n}` }],
        tip: 'Callbacks are still everywhere (events, array methods, timers). They are the **foundation**: promises and async/await are better ways to *use* them for one-shot async results.',
      },
    ],
    terms: [{ t: 'Callback', d: 'A function passed to another function to be called later.' }, { t: 'Error-first', d: 'Node convention: callback(err, result).' }, { t: 'Callback hell', d: 'Deeply nested callbacks that are hard to read and debug.' }, { t: 'Inversion of control', d: 'You give your code to someone else to call.' }],
    use: ['Event listeners and array methods.', 'Simple one-off timers.'],
    watch: ['Forgetting `return` after calling the callback with an error.', 'Calling a callback both sync and async (inconsistent: "releasing Zalgo").', 'Nesting more than two levels deep: switch to promises.'],
    interview: [{ q: 'What is callback hell and how do you avoid it?', a: 'Deeply nested async callbacks. Avoid with named functions, promises (.then chains) and async/await, which flatten the flow and centralise error handling.' }],
    quiz: [{ q: 'Which statement about this code is true?\n\nconsole.log(1);\nsetTimeout(() => console.log(2), 0);\nconsole.log(3);', options: ['Prints 1 2 3', 'Prints 1 3 2', 'Prints 2 1 3', 'Prints 3 2 1'], answer: 1, why: 'Even a 0 ms timer callback waits in the task queue until the synchronous code finishes.' }],
  },

  /* =============================================================== 8 */
  {
    id: 'hof', cat: 'async', icon: '🏭', title: 'Higher-order functions',
    tagline: 'Functions that take or return functions: the heart of functional JS.',
    problem: 'Loops that all look alike (filter some, transform some, add up some) can be replaced by a few small, reusable building blocks that read like a sentence.',
    demos: ['pipeline', 'debounce'],
    tryIt: ['Change the **map callback** and watch every stage re-run.', 'Move the **filter** slider: only the callback changed, not the pipeline.', 'In the second lab, fire a burst of events and compare debounce with throttle.'],
    body: [
      {
        h: 'What makes a function "higher-order"?',
        p: ['A **higher-order function (HOF)** is a function that does at least one of these: (1) **takes** a function as an argument, or (2) **returns** a function. Every callback-taking array method is a HOF; every function factory is a HOF.'],
        code: [{ t: 'Taking and returning functions', src: `// takes a function\nfunction repeat(n, action) {\n  for (let i = 0; i < n; i++) action(i);\n}\nrepeat(3, (i) => console.log('step', i));\n\n// returns a function\nfunction greaterThan(limit) {\n  return (x) => x > limit;     // closure remembers limit\n}\n[3, 8, 12].filter(greaterThan(5)); // [8, 12]` }],
      },
      {
        h: 'The big three: map, filter, reduce',
        list: ['**`map(fn)`**: transform each item → new array, same length.', '**`filter(fn)`**: keep items where `fn` is truthy → new array, maybe shorter.', '**`reduce(fn, start)`**: fold everything into **one** value (number, object, array, anything).'],
        code: [{ t: 'Imperative vs declarative', src: `const orders = [\n  { id: 1, total: 40, paid: true },\n  { id: 2, total: 15, paid: false },\n  { id: 3, total: 75, paid: true },\n];\n\n// Imperative: HOW\nlet revenue = 0;\nfor (let i = 0; i < orders.length; i++) {\n  if (orders[i].paid) revenue += orders[i].total;\n}\n\n// Declarative: WHAT\nconst revenue2 = orders\n  .filter((o) => o.paid)\n  .map((o) => o.total)\n  .reduce((sum, t) => sum + t, 0);   // 115\n\n// reduce can build anything: group by status\nconst byStatus = orders.reduce((acc, o) => {\n  (acc[o.paid ? 'paid' : 'unpaid'] ??= []).push(o.id);\n  return acc;\n}, {});\n// { paid: [1, 3], unpaid: [2] }` }],
        trap: 'Always pass the **initial value** to `reduce`. Without it, an empty array throws a TypeError and the first item is used as the accumulator (a classic type bug).',
      },
      {
        h: 'Writing your own HOFs: once, debounce, retry',
        code: [
          { t: 'once & debounce', src: `function once(fn) {\n  let done = false, result;\n  return function (...args) {\n    if (!done) { done = true; result = fn.apply(this, args); }\n    return result;\n  };\n}\nconst init = once(() => console.log('initialised'));\ninit(); init();   // logs only once\n\nfunction debounce(fn, wait) {\n  let timer;\n  return (...args) => {\n    clearTimeout(timer);                       // restart the countdown\n    timer = setTimeout(() => fn(...args), wait);\n  };\n}\ninput.addEventListener('input', debounce(search, 300));` },
          { t: 'A retry wrapper', src: `const withRetry = (fn, times = 3) => async (...args) => {\n  let lastErr;\n  for (let i = 0; i < times; i++) {\n    try { return await fn(...args); } catch (e) { lastErr = e; }\n  }\n  throw lastErr;\n};\nconst safeFetch = withRetry(fetchJson, 3);` },
        ],
      },
      {
        h: 'Composition & the "pipe" idea',
        code: [{ t: 'pipe: left to right', src: `const pipe = (...fns) => (x) => fns.reduce((v, f) => f(v), x);\n\nconst slugify = pipe(\n  (s) => s.trim(),\n  (s) => s.toLowerCase(),\n  (s) => s.replace(/[^a-z0-9]+/g, '-'),\n  (s) => s.replace(/^-|-$/g, ''),\n);\nslugify('  Hello, World! JS ');  // "hello-world-js"` }],
        tip: 'Small pure functions + HOFs = code that is easy to test, reuse and reason about. This is exactly how React hooks, Express middleware and Redux reducers are built.',
      },
    ],
    terms: [{ t: 'HOF', d: 'A function that takes and/or returns functions.' }, { t: 'Declarative', d: 'Describe what you want, not the loop steps.' }, { t: 'Pure', d: 'No side effects: map/filter callbacks should be pure.' }, { t: 'Composition', d: 'Combining small functions into a bigger one.' }, { t: 'Debounce / Throttle', d: 'Limit how often a function fires.' }],
    use: ['Data transformation pipelines.', 'Wrappers that add behaviour: logging, retry, caching, timing.', 'Rate limiting events (scroll, resize, search-as-you-type).'],
    watch: ['`forEach` + `push` where `map`/`filter` would do.', 'Side effects inside `map`/`filter` callbacks.', 'Very long chains on huge arrays: each step allocates a new array.'],
    interview: [{ q: 'What is a higher-order function? Give examples.', a: 'A function that accepts a function and/or returns one. map, filter, reduce, setTimeout, addEventListener, and your own debounce/once wrappers are examples.' }, { q: 'Implement debounce.', a: 'Return a function that clears the previous timer and starts a new setTimeout(fn, wait). Only the last call in a burst runs.' }],
    quiz: [
      { q: 'What does [1,2,3,4].filter(x => x % 2).map(x => x * 10) return?', options: ['[10, 30]', '[20, 40]', '[10, 20, 30, 40]', '[1, 3]'], answer: 0, why: 'filter keeps odd numbers (1, 3) and map multiplies by 10: [10, 30].' },
      { q: 'Which of these is NOT a higher-order function?', options: ['setTimeout', 'arr.map', 'Math.sqrt', 'addEventListener'], answer: 2, why: 'Math.sqrt takes a number, not a function, and returns a number.' },
    ],
  },

  /* =============================================================== 9 */
  {
    id: 'eventloop', cat: 'async', icon: '🔄', title: 'The event loop',
    tagline: 'Call stack, Web APIs, microtasks and tasks: who runs when.',
    problem: 'Why does `setTimeout(fn, 0)` run *after* a promise callback? Why does an async function print its second half later? One diagram answers every "order of output" question.',
    demos: ['loop'],
    tryIt: ['Predict the console order **before** pressing play, then check.', 'Watch the stack empty *before* the microtasks run.', 'Notice the timeout callback only runs after **all** microtasks.'],
    body: [
      {
        h: 'The five actors',
        list: ['**Call stack**: where JS code runs (one thing at a time).', '**Web APIs / Node APIs**: timers, network, DOM events, disk. They work *outside* the JS thread.', '**Task queue (macrotasks)**: finished timers, I/O callbacks, UI events waiting for their turn.', '**Microtask queue**: promise reactions (`.then/.catch/.finally`), `await` continuations, `queueMicrotask`, `MutationObserver`.', '**The event loop**: the endless loop that moves work from the queues onto the stack.'],
      },
      {
        h: 'The loop, in plain steps',
        p: ['Each turn of the event loop does this:'],
        list: ['1. Run the current **task** until the call stack is empty (your script is the first task).', '2. Run **every** microtask until the microtask queue is empty (microtasks that queue more microtasks run in this same step).', '3. Let the browser **render** if needed.', '4. Take the **next task** from the task queue and go to step 1.'],
        tip: 'Memorise: **sync code → all microtasks → (render) → one macrotask → all microtasks → …** Promises beat timers, always.',
      },
      {
        h: 'Predict the output',
        code: [
          { t: 'Classic interview puzzle', src: `console.log('1');\nsetTimeout(() => console.log('2'), 0);\nPromise.resolve().then(() => console.log('3'));\n(async () => {\n  console.log('4');\n  await null;\n  console.log('5');\n})();\nconsole.log('6');\n\n// Output: 1 4 6 3 5 2\n// sync: 1, 4 (async fn runs synchronously until its first await), 6\n// microtasks: 3 (then), 5 (continuation after await)\n// task:       2 (timeout)` },
          { t: 'Microtasks can starve the page', src: `function loop() { Promise.resolve().then(loop); }\nloop();   // ❌ microtask queue never empties: the page can never render or click\n\nfunction loop2() { setTimeout(loop2, 0); }\nloop2();  // ✅ each turn lets the browser paint and handle events in between` },
        ],
      },
      {
        h: 'Timers are minimums, not promises',
        p: ['`setTimeout(fn, 100)` means "no sooner than 100 ms". If the stack is busy, the callback waits. Browsers also clamp nested timers to ≥ 4 ms and throttle background tabs. For animation use `requestAnimationFrame`, which runs just before the next paint.'],
        code: [{ t: 'Breaking up long work', src: `// Process a huge array without freezing the UI\nasync function processAll(items) {\n  for (let i = 0; i < items.length; i += 500) {\n    items.slice(i, i + 500).forEach(handle);\n    await new Promise((r) => setTimeout(r, 0));   // yield to the event loop\n  }\n}` }],
      },
      {
        h: 'In Node.js',
        p: ['Node uses libuv and has extra phases (timers → I/O → check → close), plus `process.nextTick`, which runs **before** promise microtasks, and `setImmediate`, which runs in the check phase. The mental model (stack, microtasks first, then tasks) is the same.'],
      },
    ],
    terms: [{ t: 'Event loop', d: 'Moves callbacks from queues to the stack when the stack is empty.' }, { t: 'Macrotask (task)', d: 'setTimeout, setInterval, I/O, UI events.' }, { t: 'Microtask', d: 'Promise reactions, await continuations, queueMicrotask.' }, { t: 'Starvation', d: 'Endless microtasks that block rendering.' }],
    use: ['Explaining/debugging execution order.', '`queueMicrotask` to defer work until after the current code but before rendering.'],
    watch: ['Assuming `setTimeout(..., 0)` is immediate.', 'Long synchronous work delays every callback, so timers can fire late.', 'Infinite microtask chains freeze the page.'],
    interview: [{ q: 'Why does a resolved promise callback run before setTimeout 0?', a: 'Promise reactions are microtasks, which are drained completely after the current task and before the next macrotask. A timer callback is a macrotask.' }],
    quiz: [
      { q: 'console.log("A");\nsetTimeout(() => console.log("B"));\nPromise.resolve().then(() => console.log("C"));\nconsole.log("D");\n\nOrder?', options: ['A B C D', 'A D C B', 'A D B C', 'A C D B'], answer: 1, why: 'Sync first: A, D. Then microtask C. Then the timer task B.' },
      { q: 'What runs first after the main script finishes?', options: ['The next setTimeout callback', 'All pending microtasks', 'A single microtask', 'The browser reloads'], answer: 1, why: 'The microtask queue is drained completely before any further task runs.' },
    ],
  },

  /* ============================================================== 10 */
  {
    id: 'promises', cat: 'async', icon: '🤝', title: 'Promises',
    tagline: 'A value that will exist later, with a state machine and a chain.',
    problem: 'Callbacks nest and cannot be composed. A promise is an object that *represents* a future result, so you can attach handlers, chain steps and combine many async operations.',
    demos: ['promise', 'combinators'],
    tryIt: ['Watch p move from ⏳ pending to ✅ fulfilled, and the value flow down the chain.', 'In the combinator lab, make task A fail and compare `all`, `allSettled`, `race` and `any`.', 'Make *all* tasks fail with `any` selected.'],
    body: [
      {
        h: 'Three states, settled once',
        p: ['A promise is always in exactly one state: **pending** (waiting), **fulfilled** (finished with a value) or **rejected** (failed with a reason). Once settled it never changes again. `fulfilled` and `rejected` together are called **settled**.'],
        code: [{ t: 'Creating and consuming', src: `const wait = (ms, value) =>\n  new Promise((resolve, reject) => {\n    if (ms < 0) return reject(new Error('negative time'));\n    setTimeout(() => resolve(value), ms);\n  });\n\nwait(500, 'done')\n  .then((v)  => console.log(v))        // "done"\n  .catch((e) => console.error(e))      // runs only on rejection\n  .finally(()  => console.log('cleanup')); // runs either way` }],
        tip: 'The executor function passed to `new Promise` runs **immediately and synchronously**. Only the `.then` callbacks are asynchronous (microtasks).',
      },
      {
        h: 'Chaining: how values and errors flow',
        p: ['`.then()` always returns a **new promise**. What you return from the callback becomes the next value: a plain value passes straight on; a returned promise is *awaited* first (so you can sequence async steps flatly). A thrown error or rejected promise skips down to the next `.catch`.'],
        code: [{ t: 'A chain with an error', src: `fetch('/api/user/1')\n  .then((res) => {\n    if (!res.ok) throw new Error('HTTP ' + res.status);  // → jumps to catch\n    return res.json();                                   // returns a promise: awaited\n  })\n  .then((user) => fetch('/api/orders?u=' + user.id))     // returns a promise\n  .then((res) => res.json())\n  .then((orders) => console.log(orders.length))\n  .catch((err) => console.error('Something failed:', err))  // one handler for the lot\n  .finally(() => hideSpinner());`  }],
        trap: 'A very common bug: forgetting `return` inside `.then`. The next step then receives `undefined` and does not wait for your inner promise.',
      },
      {
        h: 'The combinators: running many promises',
        list: ['**`Promise.all([...])`**: wait for **all** to succeed; rejects as soon as **one** fails. Results keep input order.', '**`Promise.allSettled([...])`**: wait for all to finish regardless; gives `{status, value|reason}` for each. Never rejects.', '**`Promise.race([...])`**: the first to **settle** (success *or* failure) wins. Good for timeouts.', '**`Promise.any([...])`**: the first to **succeed** wins; rejects with `AggregateError` only if all fail.', '**`Promise.resolve(x)` / `Promise.reject(e)`**: make an already-settled promise.', '**`Promise.withResolvers()`** (ES2024): get `{ promise, resolve, reject }` without the executor.'],
        code: [{ t: 'Parallel vs sequential, timeouts', src: `// Parallel: total time ≈ the slowest (~500 ms)\nconst [user, posts] = await Promise.all([getUser(), getPosts()]);\n\n// Sequential by mistake: total time = sum (~1000 ms)\nconst u = await getUser();\nconst p = await getPosts();\n\n// Don't let one failure hide the others\nconst results = await Promise.allSettled(urls.map((u) => fetch(u)));\nresults.filter((r) => r.status === 'rejected').forEach((r) => console.warn(r.reason));\n\n// Timeout with race\nconst timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));\nconst data = await Promise.race([fetch(url), timeout(3000)]);` }],
      },
      {
        h: 'Unhandled rejections & wrapping callbacks',
        p: ['A rejected promise with no `.catch` triggers an `unhandledrejection` event (browsers) or crashes the process by default (Node 15+). Always end chains with `.catch`, or use `try/catch` with `await`.', 'Wrap callback APIs once ("promisify") and use promises everywhere after that.'],
        code: [{ t: 'Promisify a callback API', src: `const readFileP = (path) =>\n  new Promise((resolve, reject) => {\n    fs.readFile(path, 'utf8', (err, data) => (err ? reject(err) : resolve(data)));\n  });\n\n// Node ships one: const { readFile } = require('node:fs/promises');\n// and util.promisify(fn) for any error-first function.\n\nwindow.addEventListener('unhandledrejection', (e) => report(e.reason));` }],
      },
    ],
    terms: [{ t: 'Pending / fulfilled / rejected', d: 'The three states. Settled = fulfilled or rejected.' }, { t: 'then / catch / finally', d: 'Attach handlers; each returns a new promise.' }, { t: 'Thenable', d: 'Any object with a .then method: promises can adopt it.' }, { t: 'AggregateError', d: 'The error from Promise.any when every promise rejects.' }],
    use: ['One-shot async results: network requests, file reads, timers.', 'Parallel work with Promise.all / allSettled.'],
    watch: ['Forgetting `return` in a `.then`.', 'Nesting `.then` inside `.then` (flatten instead).', 'Using `all` when one failure shouldn\'t cancel the rest (use `allSettled`).', 'A promise runs as soon as it is created, so create it only when you want the work to start.'],
    interview: [{ q: 'Promise.all vs allSettled vs race vs any?', a: 'all: all succeed or first reject. allSettled: wait for all, report each outcome. race: first to settle. any: first to fulfil, AggregateError if none do.' }, { q: 'What does .then return?', a: 'A new promise, resolved with the callback\'s return value (or adopting a returned promise), rejected if the callback throws.' }],
    quiz: [
      { q: 'Promise.resolve(1)\n  .then((x) => { x + 1; })\n  .then((x) => console.log(x));\n\nWhat prints?', options: ['2', '1', 'undefined', 'NaN'], answer: 2, why: 'The first callback has braces but no return, so the next value is undefined.' },
      { q: 'You need results of 3 independent requests, and a failure of one must NOT hide the other two. Use:', options: ['Promise.all', 'Promise.race', 'Promise.allSettled', 'await each in sequence'], answer: 2, why: 'allSettled waits for all and reports each outcome without rejecting.' },
    ],
  },

  /* ============================================================== 11 */
  {
    id: 'async', cat: 'async', icon: '⏳', title: 'async / await',
    tagline: 'Promises that read like ordinary top-to-bottom code.',
    problem: 'Promise chains are better than callbacks, but loops, branches and error handling in `.then` chains are still awkward. `async/await` is syntax sugar over promises that fixes it.',
    demos: ['async'],
    tryIt: ['Watch `main()` get **paused and removed from the stack** at `await`.', 'See "B" print before "C": code after `await` is always later.', 'Notice the resumed function continues with `v = 7`.'],
    body: [
      {
        h: 'The two keywords',
        list: ['**`async function`** always returns a **promise**. A returned value becomes the fulfilled value; a thrown error becomes a rejection.', '**`await promise`** (only inside async functions and ES modules) *pauses that function* until the promise settles, then gives you the value (or throws the rejection reason). Other code keeps running while it waits: nothing blocks.'],
        code: [{ t: 'Before and after', src: `// Promise chain\nfunction showUser(id) {\n  return fetch('/api/users/' + id)\n    .then((r) => r.json())\n    .then((u) => console.log(u.name))\n    .catch(console.error);\n}\n\n// async/await: same thing\nasync function showUser2(id) {\n  try {\n    const res = await fetch('/api/users/' + id);\n    if (!res.ok) throw new Error('HTTP ' + res.status);\n    const user = await res.json();\n    console.log(user.name);\n  } catch (err) {\n    console.error(err);\n  }\n}\n\nconst r = showUser2(1);   // r is a Promise even though we wrote no 'new Promise'` }],
      },
      {
        h: 'What await really does',
        p: ['`await x` is roughly `Promise.resolve(x).then(continuation)`. The function is split at each `await`: the part **before** runs synchronously, the part **after** runs later as a microtask. That is why async functions start executing right away but resume later.'],
        code: [{ t: 'Order of execution', src: `async function demo() {\n  console.log('1');\n  await null;            // yield: the rest runs as a microtask\n  console.log('3');\n}\ndemo();\nconsole.log('2');\n// 1 2 3` }],
      },
      {
        h: 'Sequential vs parallel (the #1 performance mistake)',
        p: ['`await` in a row makes steps **sequential**. If the steps do not depend on each other, start them all first and await together.'],
        code: [{ t: 'Parallelise independent work', src: `// ❌ slow: 3 s total when each call takes 1 s\nconst a = await fetchA();\nconst b = await fetchB();\nconst c = await fetchC();\n\n// ✅ fast: ~1 s\nconst [a2, b2, c2] = await Promise.all([fetchA(), fetchB(), fetchC()]);\n\n// ❌ forEach does NOT wait for async callbacks!\nitems.forEach(async (item) => { await save(item); });\nconsole.log('done?');   // prints before any save finishes\n\n// ✅ sequential\nfor (const item of items) await save(item);\n// ✅ parallel\nawait Promise.all(items.map((item) => save(item)));` }],
      },
      {
        h: 'Error handling & cleanup',
        code: [{ t: 'try / catch / finally with await', src: `async function load() {\n  showSpinner();\n  try {\n    const data = await getData();    // a rejection becomes a thrown error here\n    return transform(data);\n  } catch (err) {\n    if (err.name === 'AbortError') return null;   // expected\n    throw err;                       // unexpected: let the caller decide\n  } finally {\n    hideSpinner();                   // always runs\n  }\n}\n\n// Handling per-call without try/catch noise\nconst safe = (p) => p.then((v) => [null, v], (e) => [e]);\nconst [err, user] = await safe(getUser());` }],
        trap: '`return somePromise` inside `try` without `await` skips your catch: the rejection happens after the function has left the `try`. Use `return await somePromise` when you want the local `catch` to run.',
      },
      {
        h: 'More await patterns',
        code: [{ t: 'Top-level await, async iteration, loops', src: `// Top-level await in ES modules (ES2022)\nconst config = await (await fetch('/config.json')).json();\n\n// for await...of: consume async streams / paginated APIs\nasync function* pages() {\n  for (let p = 1; p <= 3; p++) yield (await fetch('/api?page=' + p)).json();\n}\nfor await (const page of pages()) console.log(page);\n\n// Cancel with AbortController\nconst ctrl = new AbortController();\nfetch(url, { signal: ctrl.signal });\nsetTimeout(() => ctrl.abort(), 2000);` }],
      },
    ],
    terms: [{ t: 'async function', d: 'Always returns a promise.' }, { t: 'await', d: 'Pauses the async function until a promise settles.' }, { t: 'Top-level await', d: 'await at the top of an ES module.' }, { t: 'AbortController', d: 'Standard way to cancel fetches and other async work.' }],
    use: ['Any promise-based API: fetch, database drivers, fs/promises.', 'Sequential steps where each needs the previous result.'],
    watch: ['Accidentally sequential awaits.', '`forEach` with async callbacks.', 'Forgetting to `await` (you get a Promise instead of a value).', 'Swallowing errors: always handle or rethrow.'],
    interview: [{ q: 'Is async/await blocking?', a: 'No. await pauses only the async function; the call stack is freed and other code (and the event loop) continue. The continuation runs later as a microtask.' }, { q: 'What does an async function return if it returns 5?', a: 'A promise fulfilled with 5. If it throws, a promise rejected with that error.' }],
    quiz: [
      { q: 'async function f() { return 1; }\nconsole.log(f());\n\nWhat prints?', options: ['1', 'Promise { 1 }', 'undefined', 'A SyntaxError'], answer: 1, why: 'async functions always return a Promise. You must await it (or .then) to get 1.' },
      { q: 'Three independent requests each take 1 s. Using three sequential awaits takes about:', options: ['1 s', '3 s', '0 s', '2 s'], answer: 1, why: 'Sequential awaits add up. Use Promise.all to run them in parallel (~1 s).' },
    ],
  },

  /* ============================================================== 12 */
  {
    id: 'errors', cat: 'async', icon: '🛡️', title: 'Error handling',
    tagline: 'try / catch / finally, custom errors and async failures.',
    problem: 'Things go wrong: bad JSON, network down, `undefined.x`. Good error handling keeps your app alive, tells the user something useful and leaves a trail for developers.',
    demos: ['error'],
    tryIt: ['Watch the thrown error **unwind the stack** until a `catch` is found.', 'See that line 7 (`never`) is skipped.', '`finally` runs even after the catch.'],
    body: [
      {
        h: 'try / catch / finally',
        code: [{ t: 'The three blocks', src: `try {\n  const data = JSON.parse(input);   // may throw SyntaxError\n  render(data);\n} catch (err) {                     // runs only if something threw\n  console.error(err.name, err.message);\n} finally {\n  stopSpinner();                    // ALWAYS runs: success, error, return, even rethrow\n}\n\n// Optional catch binding (ES2019) when you don't need the error\ntry { riskyThing(); } catch { fallback(); }` }],
        p: ['`try/catch` only catches **synchronous** errors thrown while the `try` block is on the stack. For promises use `.catch()` or `await` inside the `try`.'],
      },
      {
        h: 'The Error object & built-in types',
        list: ['`Error`: base class with `name`, `message`, `stack`, and (ES2022) `cause`.', '`TypeError` (wrong type, `undefined is not a function`), `ReferenceError` (name not defined, TDZ), `SyntaxError` (bad code or JSON), `RangeError` (bad number/stack overflow), `URIError`, `EvalError`, `AggregateError` (several errors, from `Promise.any`).'],
        code: [{ t: 'Throwing and checking', src: `function setAge(n) {\n  if (typeof n !== 'number') throw new TypeError('age must be a number');\n  if (n < 0) throw new RangeError('age cannot be negative');\n  return n;\n}\ntry { setAge('x'); }\ncatch (e) {\n  if (e instanceof TypeError) console.log('type problem:', e.message);\n  else throw e;                 // not ours: rethrow, never swallow\n}\n\n// You can throw anything, but always throw Error objects (they carry a stack)\n// throw 'oops';                // ❌ no stack trace` }],
      },
      {
        h: 'Custom errors and error causes',
        code: [{ t: 'Domain errors with context', src: `class ValidationError extends Error {\n  constructor(field, message, options) {\n    super(message, options);     // options.cause (ES2022) keeps the original error\n    this.name = 'ValidationError';\n    this.field = field;\n  }\n}\nclass HttpError extends Error {\n  constructor(status, message) { super(message); this.name = 'HttpError'; this.status = status; }\n}\n\ntry {\n  try { JSON.parse('{bad'); }\n  catch (e) { throw new ValidationError('body', 'Body is not valid JSON', { cause: e }); }\n} catch (e) {\n  console.log(e.name, e.field, e.cause.name);  // ValidationError body SyntaxError\n}` }],
      },
      {
        h: 'Errors in async code',
        code: [{ t: 'Where do async errors go?', src: `// ❌ callback errors escape try/catch\ntry { setTimeout(() => { throw new Error('x'); }, 0); } catch {}\n\n// ✅ await turns rejections back into throws\nasync function run() {\n  try { await fetchData(); }\n  catch (e) { handle(e); }\n}\n\n// ✅ promise chains: .catch at the end\nfetchData().then(use).catch(handle);\n\n// Global safety nets (log them, don't rely on them)\nwindow.addEventListener('error', (e) => report(e.error));\nwindow.addEventListener('unhandledrejection', (e) => report(e.reason));\n// Node: process.on('uncaughtException' / 'unhandledRejection', ...)\n\n// fetch only rejects on NETWORK failure: check res.ok yourself!\nconst res = await fetch(url);\nif (!res.ok) throw new HttpError(res.status, res.statusText);` }],
      },
      {
        h: 'Guidelines',
        list: ['**Catch where you can do something useful** (retry, fallback, show a message); otherwise let it bubble up.', '**Never swallow errors silently** (`catch {}`) without a comment explaining why.', '**Rethrow** errors you cannot handle, and preserve the original with `cause`.', 'Use **`finally`** for cleanup (spinners, locks, file handles).', 'Validate input early and fail fast with clear messages. Use **optional chaining** to avoid whole classes of `undefined` errors.'],
      },
    ],
    terms: [{ t: 'throw', d: 'Raises an error and unwinds the stack.' }, { t: 'catch', d: 'Handles an error thrown in the matching try.' }, { t: 'finally', d: 'Always runs: cleanup code.' }, { t: 'Error.cause', d: 'Links the underlying error (ES2022).' }, { t: 'Unhandled rejection', d: 'A rejected promise nobody handled.' }],
    use: ['Wrapping parsing, I/O and network calls.', 'Custom error classes for domain failures.'],
    watch: ['Empty catch blocks that hide bugs.', 'Expecting try/catch to catch errors from callbacks or un-awaited promises.', '`fetch` does not reject on HTTP 404/500.', 'Throwing strings instead of Error objects.'],
    interview: [{ q: 'Does finally run if there is a return in try?', a: 'Yes. finally runs after the return expression is evaluated and before the function actually returns. A return inside finally overrides it.' }, { q: 'How do you handle errors in async/await?', a: 'Wrap awaits in try/catch (or attach .catch), check res.ok for fetch, and rethrow or report errors you cannot handle.' }],
    quiz: [
      { q: 'try {\n  setTimeout(() => { throw new Error("boom"); }, 0);\n} catch (e) { console.log("caught"); }\n\nWhat happens?', options: ['"caught" is logged', 'The error is uncaught: the callback runs after try/catch has finished', 'Nothing happens at all', 'SyntaxError'], answer: 1, why: 'The callback runs later on a fresh stack, outside the try block, so the error is uncaught.' },
      { q: 'fetch("/missing") returns a 404. What does the promise do?', options: ['Rejects with an HTTPError', 'Resolves: you must check res.ok', 'Throws synchronously', 'Retries automatically'], answer: 1, why: 'fetch only rejects on network failures; HTTP error statuses resolve normally.' },
    ],
  },
];
