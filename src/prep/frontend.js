export const FE_CATS = {
  js: { label: 'JavaScript', icon: '🟨', color: '#f5c542', blurb: 'The language questions that start almost every frontend (and Node) interview.' },
  react: { label: 'React', icon: '⚛️', color: '#4cc9f0', blurb: 'How rendering really works, hooks, state and performance.' },
  browser: { label: 'Browser & CSS', icon: '🌐', color: '#3ddc84', blurb: 'Layout, the rendering pipeline, storage and accessibility.' },
  quality: { label: 'Quality', icon: '✅', color: '#b57bff', blurb: 'Types, tests and performance you can measure.' },
};

export const FRONTEND = [
  {
    id: 'closures-scope', n: 1, cat: 'js', icon: '🔒', title: 'Scope, closures & hoisting',
    tagline: 'A function remembers the variables around where it was written.',
    problem: 'The classic loop-with-setTimeout puzzle, "what does this print?" and "implement a counter without globals" test whether you understand lexical scope — the basis for hooks, modules and callbacks.',
    idea: [
      'Scope is decided by **where code is written** (lexical scope), not where it is called. A **closure** is a function plus the variables it captured from its surrounding scopes; those variables stay alive as long as the function does.',
      '`var` is function-scoped and hoisted (initialised to `undefined`). `let` and `const` are block-scoped and hoisted but sit in the **temporal dead zone** until their declaration line, so reading them early throws. Function declarations are hoisted completely; function expressions are not.',
      'Closures power private state, memoisation, partial application, event handlers and React hooks. The flip side is memory: a long-lived closure can keep a large object alive.',
    ],
    terms: [
      { t: 'Lexical scope', d: 'Variable lookup follows the nesting of the source code.' },
      { t: 'TDZ', d: 'The period between entering a block and reaching `let`/`const` where access throws a ReferenceError.' },
      { t: 'IIFE', d: 'A function invoked immediately to create a private scope; modules mostly replaced it.' },
    ],
    say: ['A closure is a function that keeps access to the scope where it was created.', '`let` creates a fresh binding per loop iteration; `var` shares one.', 'Hoisting moves declarations, not initialisations.'],
    watch: ['`for (var i…) setTimeout(() => log(i))` prints the final value for every callback.', 'Capturing a stale value in a closure (very common in React effects).', 'Assuming `const` makes objects immutable; it only fixes the binding.'],
    code: { title: 'Private state and the loop puzzle', lang: 'js', src: `function makeCounter() {
  let count = 0;               // private: only the returned functions can touch it
  return { inc: () => ++count, get: () => count };
}
const c = makeCounter();
c.inc(); c.inc();
console.log(c.get());          // 2   (count is not reachable from outside)

for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));   // 3 3 3
for (let j = 0; j < 3; j++) setTimeout(() => console.log(j));   // 0 1 2` },
    drill: [
      { q: 'What does the `var` loop with `setTimeout` print, and how do you fix it?', a: 'It prints `3 3 3`: all callbacks close over **one** shared `i`, which is 3 by the time the timers fire. Fix it with `let` (a new binding per iteration), an IIFE that passes `i`, or `setTimeout(console.log, 0, i)`.' },
      { q: 'What is the temporal dead zone?', a: 'Between the start of a block and the line that declares a `let`/`const`, the name exists but is uninitialised; reading it throws `ReferenceError`. It exists to catch use-before-define bugs that `var` silently turned into `undefined`.' },
      { q: 'Give two practical uses of closures.', a: 'Encapsulating private state (counters, caches), and factories such as `debounce(fn, ms)` that remember a timer id between calls. React hooks also rely on closures over each render’s values.' },
    ],
    quiz: { q: 'What does `for (let i = 0; i < 3; i++) setTimeout(() => console.log(i))` print?', options: ['3 3 3', '0 1 2', '0 0 0', 'undefined ×3'], answer: 1, why: '`let` creates a new `i` for every iteration, so each callback captures its own value.' },
  },
  {
    id: 'event-loop', n: 2, cat: 'js', icon: '🔁', title: 'The event loop',
    tagline: 'One thread, a call stack and two queues. That is the whole trick.',
    problem: '"In what order do these logs appear?" is the single most common JavaScript question, and understanding it explains why long loops freeze the UI and why promises beat timers.',
    idea: [
      'JavaScript runs your code on **one call stack**. Async work (timers, network, I/O) is done by the host (browser or Node), which later pushes a callback into a queue.',
      'When the stack is empty the loop runs **all microtasks** (promise reactions, `queueMicrotask`, `MutationObserver`) and only then takes **one macrotask** (timers, I/O, UI events). Browsers render between macrotasks, so a never-ending microtask chain can starve rendering.',
      '`async/await` is promise syntax: code after `await` is a microtask. A long synchronous loop blocks everything — input, painting and timers — which is why heavy work moves to Web Workers or is chunked.',
    ],
    terms: [
      { t: 'Microtask', d: 'High-priority queue drained completely after every task.' },
      { t: 'Macrotask', d: 'A unit of work such as a timer callback or click handler; one runs per loop turn.' },
      { t: 'Run-to-completion', d: 'Once a function starts it cannot be interrupted by other JS.' },
    ],
    tryIt: ['Step through the script: why does E print before C?', 'Notice both microtasks (C, D) run before the timer B even though its delay is 0.', 'Predict the output before each step.'],
    say: ['Sync code first, then all microtasks, then one macrotask, then repeat.', '`setTimeout(fn, 0)` means "after the current work and microtasks", not "now".', 'Never block the main thread; offload to workers.'],
    watch: ['Timers are a minimum delay, not a guarantee.', 'Recursive microtasks can freeze the page.', 'Node adds `process.nextTick` (runs before promise microtasks) and phases like `setImmediate`.'],
    code: { title: 'Ordering puzzle with async/await', lang: 'js', src: `async function f() {
  console.log(1);
  await null;            // everything after this is a microtask
  console.log(2);
}
console.log(0);
setTimeout(() => console.log(4), 0);
f();
Promise.resolve().then(() => console.log(3));
console.log('sync');
// 0, 1, sync, 2, 3, 4` },
    drill: [
      { q: 'Why does a `setTimeout(…, 0)` run after a resolved promise callback?', a: 'The promise callback is a microtask and the timer callback is a macrotask. After the current script the loop drains all microtasks before taking the next macrotask.' },
      { q: 'A page freezes while a 2-second loop runs. Why, and what are your options?', a: 'JS is single-threaded, so the loop occupies the stack and the browser cannot handle input or paint. Options: move the work to a Web Worker, split it into chunks scheduled with `setTimeout`/`requestIdleCallback`, or make the algorithm cheaper.' },
      { q: 'What is the difference between `process.nextTick` and `setImmediate` in Node?', a: '`nextTick` runs right after the current operation, before promise microtasks and before the loop continues. `setImmediate` runs in the check phase after I/O callbacks. Overusing `nextTick` can starve I/O.' },
    ],
    quiz: { q: 'Order of output: `console.log(1); setTimeout(()=>console.log(2)); Promise.resolve().then(()=>console.log(3)); console.log(4);`', options: ['1 2 3 4', '1 4 3 2', '1 3 4 2', '1 4 2 3'], answer: 1, why: 'Sync (1, 4), then microtasks (3), then macrotasks (2).' },
  },
  {
    id: 'promises-async', n: 3, cat: 'js', icon: '⏳', title: 'Promises & async/await',
    tagline: 'Compose async work, run it in parallel, and handle failure properly.',
    problem: 'Interviewers check whether you can run requests in parallel, handle errors, cancel work and avoid the "await in a loop" slowdown.',
    idea: [
      'A **Promise** is pending, then fulfilled or rejected, exactly once. `.then` returns a new promise, so chains flatten; a thrown error skips to the next `.catch`. `async` functions always return a promise and `await` unwraps it.',
      'Combinators: `Promise.all` (fail fast, all results), `allSettled` (never rejects; report each), `race` (first to settle), `any` (first to fulfil). Sequential `await` in a loop runs requests one after another — start them together and await the group when they are independent.',
      'Unhandled rejections crash Node and log in browsers, so always handle them. For cancellation use `AbortController`; for timeouts combine `Promise.race` with an abort. Limit concurrency when you have thousands of tasks.',
    ],
    terms: [
      { t: 'Thenable', d: 'Any object with a `then` method; promises adopt it.' },
      { t: 'Backpressure', d: 'Limiting in-flight work so you do not overwhelm a service.' },
      { t: 'AbortController', d: 'Standard way to cancel `fetch` and other APIs.' },
    ],
    say: ['`Promise.all` for independent work; sequential `await` only when order matters.', 'Always catch; `finally` for cleanup.', 'Abort stale requests (search-as-you-type).'],
    watch: ['`forEach(async …)` does not wait.', '`Promise.all` rejects on the first failure but the others keep running.', 'Forgetting `return` inside `.then` loses the value.'],
    code: { title: 'Parallel, resilient fetch with cancel', lang: 'js', src: `async function loadDashboard(userId, { signal } = {}) {
  const [profile, orders, alerts] = await Promise.allSettled([
    fetch(\`/api/users/\${userId}\`, { signal }).then(r => r.json()),
    fetch(\`/api/users/\${userId}/orders\`, { signal }).then(r => r.json()),
    fetch('/api/alerts', { signal }).then(r => r.json()),
  ]);
  return {
    profile: profile.status === 'fulfilled' ? profile.value : null,   // degrade gracefully
    orders:  orders.status === 'fulfilled' ? orders.value : [],
    alerts:  alerts.status === 'fulfilled' ? alerts.value : [],
  };
}
const ctrl = new AbortController();
loadDashboard(42, { signal: ctrl.signal });
// user navigates away → ctrl.abort()` },
    drill: [
      { q: 'How would you fetch 3 independent resources faster than three sequential awaits?', a: 'Start all three promises first and await them together with `Promise.all` (or `allSettled` if partial results are acceptable). Total time becomes the slowest request instead of the sum.' },
      { q: '`Promise.all` vs `allSettled` vs `race` vs `any`?', a: '`all`: all fulfil or fail fast. `allSettled`: waits for everything and reports each outcome. `race`: first to settle, success or failure. `any`: first to fulfil; rejects only if all reject.' },
      { q: 'Implement a simple concurrency limit of N.', a: 'Keep a queue of tasks and start N workers; each worker loops `while (queue.length) await queue.shift()()`. Await `Promise.all` of the workers. This prevents opening thousands of sockets at once.' },
    ],
    quiz: { q: 'Three independent API calls each take 300 ms. Total time with `await a(); await b(); await c();` vs `Promise.all`?', options: ['900 ms vs 300 ms', '300 ms vs 300 ms', '900 ms vs 900 ms', '300 ms vs 900 ms'], answer: 0, why: 'Sequential awaits add up; `Promise.all` runs them concurrently, so you wait for the slowest.' },
  },
  {
    id: 'this-prototypes', n: 4, cat: 'js', icon: '🧬', title: 'this, prototypes & equality',
    tagline: 'The few language rules behind most "weird JavaScript" questions.',
    problem: '`this`, `==` vs `===`, `typeof null` and prototype chains are the standard probes for whether you really know the language or only a framework.',
    idea: [
      '`this` is set by **how a function is called**: method call (`obj.fn()` → `obj`), plain call (`undefined` in strict mode), `new` (the new object), `call/apply/bind` (explicit). **Arrow functions** have no own `this`; they use the surrounding one, which is why they suit callbacks but not object methods.',
      'Objects inherit through the **prototype chain**: a missing property is looked up on `obj.__proto__`, then its prototype and so on. `class` is syntax over this. `Object.create(proto)` and `Object.getPrototypeOf` are the primitives.',
      '`===` compares without coercion; `==` coerces and has surprising results (`null == undefined`, `"1" == 1`). Use `===` and `Object.is` (for `NaN`, `-0`). Objects are compared by reference; clone with `structuredClone` or spread (shallow).',
    ],
    terms: [
      { t: 'Binding', d: '`call`, `apply`, `bind` choose `this` explicitly; `bind` returns a new function.' },
      { t: 'Shallow vs deep copy', d: 'Spread copies one level; nested objects stay shared.' },
      { t: 'Truthy / falsy', d: 'Falsy: false, 0, -0, 0n, "", null, undefined, NaN. Everything else is truthy, including `[]` and `{}`.' },
    ],
    say: ['`this` depends on the call site; arrows capture it lexically.', 'Use `===` always, and remember reference equality for objects.', '`typeof null === "object"` is a historical bug.'],
    watch: ['Passing `obj.method` as a callback loses `this`.', '`[] + {}` and other coercion trivia are rarely worth memorising; know the rules instead.', 'Mutating a shallow copy mutates the original’s nested data.'],
    code: { title: 'Losing and fixing this', lang: 'js', src: `const user = {
  name: 'Ada',
  hello() { return 'Hi ' + this.name; },
  later() { setTimeout(function () { console.log(this?.name); }, 0); },     // this !== user
  laterArrow() { setTimeout(() => console.log(this.name), 0); },           // arrow keeps user
};
const fn = user.hello;
fn();                          // undefined name: this is lost
fn.call({ name: 'Grace' });    // "Hi Grace"
const bound = user.hello.bind(user);
bound();                       // "Hi Ada"` },
    drill: [
      { q: 'How is `this` determined?', a: 'By the call site: `obj.fn()` → obj; `fn()` → undefined (strict) or global; `new Fn()` → new object; `fn.call(x)` → x. Arrow functions ignore these and use the enclosing `this`.' },
      { q: 'Explain the prototype chain.', a: 'Every object has an internal link to a prototype. Property lookup walks up this chain until it finds the name or reaches `null`. Methods defined on a class live on its prototype and are shared by all instances.' },
      { q: '`==` vs `===`?', a: '`===` checks type and value. `==` coerces types first (`0 == "0"`, `null == undefined`). Prefer `===`; the single idiomatic use of `==` is `x == null` to test both null and undefined.' },
    ],
    quiz: { q: 'You pass `user.hello` as `button.onclick = user.hello`. What is `this` inside?', options: ['user', 'the button element', 'window always', 'undefined always'], answer: 1, why: 'As a DOM event handler (non-arrow) `this` is the element that received the event.' },
  },
  {
    id: 'modern-js', n: 5, cat: 'js', icon: '✨', title: 'Modern JS & immutability',
    tagline: 'The syntax and habits that make code (and React state) predictable.',
    problem: 'Interviewers expect fluent use of destructuring, spread, optional chaining, array methods and modules — and an understanding of why immutable updates matter.',
    idea: [
      '**Destructuring**, **spread/rest**, **template literals**, `?.` and `??` remove boilerplate. `??` only treats `null`/`undefined` as missing (unlike `||`, which also swallows `0` and `""`). **ES modules** (`import`/`export`) are static, so bundlers can tree-shake.',
      'Prefer array methods to loops for transforms: `map`, `filter`, `reduce`, `find`, `some`, `every`, `flatMap`. They return new arrays and read declaratively. `Map`/`Set` beat plain objects/arrays when you need arbitrary keys or uniqueness and fast lookup.',
      '**Immutability**: build new objects/arrays instead of mutating (`{...state, a: 1}`, `arr.toSorted()`). Reference changes are cheap to detect, which is how React, Redux and memoisation know something changed. For deep updates use spread chains, `structuredClone`, or a library like Immer.',
    ],
    terms: [
      { t: 'Tree-shaking', d: 'Removing unused exports at build time (needs static ES modules).' },
      { t: 'Pure function', d: 'Same input → same output, no side effects.' },
      { t: 'Debounce / throttle', d: 'Wait for quiet vs. cap the rate of calls.' },
    ],
    say: ['`??` for defaults, `?.` for safe access.', 'Never mutate state; create a new value.', 'Debounce for search input, throttle for scroll.'],
    watch: ['`arr.sort()` mutates; use `toSorted` or copy first.', '`||` default hides valid falsy values like `0`.', 'Spread is shallow.'],
    code: { title: 'Immutable update + debounce', lang: 'js', src: `const state = { user: { name: 'Ada', tags: ['a'] }, count: 0 };
const next = { ...state, user: { ...state.user, tags: [...state.user.tags, 'b'] } };
// state is untouched; next.user is a new reference, next.count is shared

const port = config.port ?? 3000;          // 0 would be kept (|| would replace it)
const city = user?.address?.city;          // undefined instead of throwing

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
const onInput = debounce((q) => search(q), 300);` },
    drill: [
      { q: 'Difference between `??` and `||`?', a: '`a || b` uses b for any falsy a (0, "", false). `a ?? b` uses b only when a is `null` or `undefined`, so legitimate zeros and empty strings are preserved.' },
      { q: 'Why does React care about immutable updates?', a: 'React compares references to decide whether to re-render or recompute. If you mutate an object in place the reference is unchanged, so memoised children and effects miss the change.' },
      { q: 'Implement debounce and explain when to throttle instead.', a: 'Debounce clears and restarts a timer on each call so the function fires after calls stop (search box). Throttle allows at most one call per interval (scroll/resize handlers) so updates are steady.' },
    ],
    quiz: { q: 'You want a default of 3000 but `0` is a valid port. Which is correct?', options: ['`port || 3000`', '`port ?? 3000`', '`port && 3000`', '`port ? port : 3000`'], answer: 1, why: '`??` only replaces null/undefined, so `0` is kept.' },
  },
  {
    id: 'react-rendering', n: 6, cat: 'react', icon: '🔄', title: 'How React renders',
    tagline: 'Render = call your component. Commit = touch the DOM. They are not the same.',
    problem: '"Why did this component re-render?" and "what is the virtual DOM?" are staples. A clear mental model separates candidates who guess from those who debug.',
    idea: [
      'A component is a **function from props and state to UI**. When state changes React **renders** (calls the function) the component and, by default, **all its children**, producing a tree of elements. It **diffs** that against the previous tree (reconciliation) and **commits** only the minimal DOM changes.',
      '**Keys** tell reconciliation which list item is which: stable ids keep state attached to the right row; array indexes break when the list reorders. Different element types at the same position reset state.',
      'State updates are **batched** and applied on the next render; `setX(x + 1)` twice in one handler uses the same stale `x`, so use `setX(v => v + 1)`. In development, StrictMode intentionally double-invokes renders and effects to expose impure code.',
    ],
    terms: [
      { t: 'Reconciliation', d: 'Diffing old and new element trees to decide DOM updates.' },
      { t: 'Render vs commit', d: 'Render is pure computation; commit applies DOM changes and runs effects.' },
      { t: 'Key', d: 'Identity hint for list items; should be stable and unique among siblings.' },
    ],
    tryIt: ['Click “Parent state changes” with memo off: the child re-renders although nothing changed for it.', 'Turn memo on: the child is skipped.', 'Now make the prop unstable: memo no longer helps.'],
    say: ['Re-render when state, props (parent render) or context change.', 'Rendering must be pure; side effects belong in effects/handlers.', 'Keys must be stable ids, not indexes, for dynamic lists.'],
    watch: ['"Virtual DOM is faster than the DOM" is an oversimplification; it makes updates declarative and batched.', 'Mutating state directly.', 'Creating components inside components (resets state every render).'],
    code: { title: 'Functional update + stable keys', lang: 'jsx', src: `function Todos() {
  const [todos, setTodos] = useState([]);
  const [n, setN] = useState(0);

  const add = (text) =>
    setTodos((prev) => [...prev, { id: crypto.randomUUID(), text }]);   // never mutate prev

  const bumpTwice = () => { setN((v) => v + 1); setN((v) => v + 1); };  // n + 2, not n + 1

  return (
    <ul>
      {todos.map((t) => <li key={t.id}>{t.text}</li>)}   {/* stable key, not index */}
    </ul>
  );
}` },
    drill: [
      { q: 'What triggers a re-render?', a: 'A state change in the component, a re-render of its parent (unless memoised and props equal), or a change in a context value it consumes. Props changing is simply the parent re-rendering with new values.' },
      { q: 'Why are keys important?', a: 'Keys let React match old and new children. With index keys, inserting at the top shifts every key so state (inputs, focus) sticks to the wrong rows and extra DOM work happens. Use stable ids.' },
      { q: 'What is the virtual DOM?', a: 'A lightweight description of the UI as plain objects. React diffs successive descriptions and applies minimal real DOM operations, letting you write UI declaratively. The benefit is predictability and batching, not magic speed.' },
    ],
    quiz: { q: 'A child wrapped in `React.memo` still re-renders every time the parent does. A likely cause?', options: ['memo only works on class components', 'The parent passes a new inline object/function prop each render', 'Keys are missing', 'StrictMode is on'], answer: 1, why: 'Memo shallow-compares props; a new object or function each render is never equal.' },
  },
  {
    id: 'hooks', n: 7, cat: 'react', icon: '🪝', title: 'Hooks & effects',
    tagline: 'useEffect is for syncing with the outside world, not for deriving data.',
    problem: 'Stale closures, missing dependencies and infinite loops are the favourite hook bugs. Interviewers ask you to fix one live.',
    idea: [
      '`useState` holds state; `useRef` holds a mutable value that does **not** trigger renders (DOM nodes, timers, previous values); `useMemo`/`useCallback` cache a value or function between renders; `useReducer` centralises complex transitions; `useContext` reads shared values.',
      '`useEffect` runs **after** commit to synchronise with something external (subscriptions, timers, network, document title). It re-runs when a dependency changes, and its **cleanup** runs before the next effect and on unmount. Every reactive value you read inside must be listed — otherwise you get a stale closure.',
      'You often do not need an effect: derive values during render, handle user actions in event handlers, and use a data library (React Query, SWR) rather than hand-rolling fetch effects. Rules of Hooks: call them at the top level, in the same order, only in components or custom hooks.',
    ],
    terms: [
      { t: 'Stale closure', d: 'An effect or callback capturing an old render’s value because it was missing from deps.' },
      { t: 'Cleanup', d: 'Function returned from an effect to undo it (unsubscribe, clear timer, abort).' },
      { t: 'Custom hook', d: 'A function named `useX` that composes hooks to share logic.' },
    ],
    say: ['Effects synchronise; they do not compute.', 'Always clean up what you start.', 'Dependency array = every reactive value used inside.'],
    watch: ['Fetching in an effect without handling race conditions or aborts.', 'Putting objects/functions created each render in deps (infinite loop).', 'Setting state derived from props in an effect.'],
    code: { title: 'Fetch effect without races', lang: 'jsx', src: `function useUser(id) {
  const [state, setState] = useState({ loading: true, user: null, error: null });
  useEffect(() => {
    const ctrl = new AbortController();
    setState({ loading: true, user: null, error: null });
    fetch(\`/api/users/\${id}\`, { signal: ctrl.signal })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((user) => setState({ loading: false, user, error: null }))
      .catch((error) => { if (error.name !== 'AbortError') setState({ loading: false, user: null, error }); });
    return () => ctrl.abort();      // id changed or unmounted: ignore the old response
  }, [id]);
  return state;
}` },
    drill: [
      { q: 'Explain the dependency array.', a: 'It lists values from the component scope that the effect reads. React re-runs the effect when any changed (by `Object.is`). `[]` means once after mount; omitting it means after every render. Missing deps cause stale values.' },
      { q: 'A counter in `setInterval` inside an effect with `[]` always shows 0. Why?', a: 'The callback closed over the first render’s `count`. Fix with the functional update `setCount(c => c + 1)` or include `count` in deps and re-create the interval.' },
      { q: '`useMemo` vs `useCallback` vs `useRef`?', a: '`useMemo` caches a computed value, `useCallback` caches a function identity (same as `useMemo(() => fn)`), `useRef` stores a mutable box that persists without causing re-renders. Memo hooks are optimisations, not guarantees.' },
    ],
    quiz: { q: 'Which belongs in `useEffect`?', options: ['Computing a filtered list from props', 'Subscribing to a WebSocket and unsubscribing on cleanup', 'Formatting a date for display', 'Calculating a total from state'], answer: 1, why: 'Subscriptions synchronise with an external system and need cleanup; the others should be computed during render.' },
  },
  {
    id: 'state-management', n: 8, cat: 'react', icon: '🗃️', title: 'State management',
    tagline: 'Put state in the smallest place that works, and treat server data differently.',
    problem: '"Redux or Context?" is really "what kind of state is this?". Good answers classify state and pick the lightest tool.',
    idea: [
      'Classify state: **local UI** (modal open, input text), **shared client** (theme, cart), **server cache** (users, orders from an API) and **URL state** (filters, page). Most "global state" is really server cache — React Query/SWR give caching, dedup, retries and background refresh for free.',
      'Start local; **lift state up** to the nearest common parent when siblings need it. Use Context for rarely-changing values (theme, auth user); every consumer re-renders when the value changes, so it is a poor fit for fast-changing data. Reach for Redux Toolkit/Zustand/Jotai when many distant components share frequently-updating client state and you want devtools and predictable transitions.',
      '**Forms**: controlled inputs are simple but re-render per keystroke; libraries (React Hook Form) use refs to limit it. Keep derived data out of state (compute it) and keep a single source of truth.',
    ],
    terms: [
      { t: 'Prop drilling', d: 'Passing props through layers that do not use them; fix with composition or context.' },
      { t: 'Single source of truth', d: 'Each fact lives in exactly one place.' },
      { t: 'Optimistic update', d: 'Update the UI first, roll back if the server rejects.' },
    ],
    say: ['Server state ≠ client state.', 'Context is dependency injection, not a store.', 'Derive, do not duplicate.'],
    watch: ['Storing derived data (e.g. `filteredList`) in state; it goes stale.', 'One giant context that re-renders the whole tree.', 'Putting everything in Redux "just in case".'],
    code: { title: 'Reducer + server cache', lang: 'jsx', src: `// client state with a reducer
function cartReducer(state, action) {
  switch (action.type) {
    case 'add': return { ...state, items: [...state.items, action.item] };
    case 'remove': return { ...state, items: state.items.filter((i) => i.id !== action.id) };
    default: return state;
  }
}
const [cart, dispatch] = useReducer(cartReducer, { items: [] });

// server state with React Query: caching, dedup, retry, refetch on focus
const { data, isPending, error } = useQuery({
  queryKey: ['orders', userId],
  queryFn: () => fetch(\`/api/orders?user=\${userId}\`).then((r) => r.json()),
  staleTime: 60_000,
});` },
    drill: [
      { q: 'When would you choose Redux/Zustand over Context?', a: 'When many components across the tree read and update frequently-changing shared state and you need selective subscriptions, middleware or time-travel debugging. Context re-renders all consumers on any change, so keep it for slow-moving values.' },
      { q: 'What is lifting state up?', a: 'Moving state to the closest common ancestor of the components that need it, passing it down with props and callbacks. It keeps one source of truth and is the first tool before any library.' },
      { q: 'How do you implement an optimistic update?', a: 'Update the cache/UI immediately, send the mutation, and on error roll back to the snapshot (React Query’s `onMutate`/`onError`) and refetch on settle to reconcile with the server.' },
    ],
    quiz: { q: 'A list of products fetched from an API and used on three pages is best managed with…', options: ['A giant React Context', 'A server-state cache like React Query/SWR', 'Local `useState` in each page', 'A global variable'], answer: 1, why: 'It is server data: caching, deduplication, invalidation and refetching are what a query library solves.' },
  },
  {
    id: 'react-performance', n: 9, cat: 'react', icon: '🚀', title: 'React performance',
    tagline: 'Measure first. Then split, virtualise and memoise with intent.',
    problem: 'Senior frontend interviews ask how you would speed up a slow list, a heavy bundle or a laggy form — and expect a measured, ordered answer.',
    idea: [
      '**Measure** with React DevTools Profiler (why did it render?) and browser performance traces before optimising. Most slowness is: too much rendered at once, an expensive computation per render, or a huge bundle.',
      'Fixes in order of payoff: **render less** (virtualise long lists with react-window/virtuoso, paginate), **render rarely** (move state down, `React.memo`, stable props, `useMemo` for expensive work), **ship less** (code-split routes with `lazy`/`Suspense`, lazy-load images, tree-shake, avoid huge deps), and **defer work** (`useTransition`/`useDeferredValue` keep typing responsive while a heavy list updates).',
      'Network matters as much as rendering: cache API responses, compress, serve images in modern formats at the right size, preload critical resources, and use SSR/SSG/streaming to show content before JS loads. Memoisation has a cost; do not wrap everything.',
    ],
    terms: [
      { t: 'Virtualisation', d: 'Rendering only the rows in the viewport.' },
      { t: 'Code splitting', d: 'Loading JS for a route or feature only when needed.' },
      { t: 'Concurrent rendering', d: 'React can pause low-priority renders so urgent input stays responsive.' },
    ],
    say: ['Profile, then fix the biggest cost.', 'Virtualise lists over a few hundred rows.', 'Split the bundle by route.'],
    watch: ['Premature `useMemo` everywhere.', 'Context value objects recreated on every render.', 'Huge inline images and unoptimised fonts.'],
    code: { title: 'Lazy route + transition', lang: 'jsx', src: `const Reports = lazy(() => import('./Reports'));      // separate chunk, loaded on demand

function Search({ items }) {
  const [q, setQ] = useState('');
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState('');

  const onChange = (e) => {
    setQ(e.target.value);                              // urgent: keep the input responsive
    startTransition(() => setQuery(e.target.value));   // non-urgent: heavy list update
  };
  const results = useMemo(() => items.filter((i) => i.name.includes(query)), [items, query]);
  return (<>
    <input value={q} onChange={onChange} />
    {isPending && <Spinner />}
    <VirtualList rows={results} />
  </>);
}` },
    drill: [
      { q: 'A table with 10,000 rows is slow. What do you do?', a: 'Profile first. Then virtualise so only visible rows are in the DOM, paginate or filter server-side, memoise row components with stable props, and avoid per-row expensive work or inline styles/functions that defeat memo.' },
      { q: 'How would you reduce a 2 MB JS bundle?', a: 'Analyse it (source-map-explorer), code-split by route, lazy-load heavy components, replace large libraries (moment → date-fns/dayjs), enable tree-shaking and compression (brotli), and defer third-party scripts.' },
      { q: 'What do `useTransition` and `useDeferredValue` do?', a: 'They mark updates as low priority so React can interrupt them for urgent ones, keeping typing and clicks smooth while a heavy render is computed in the background.' },
    ],
    quiz: { q: 'What should you do before adding `useMemo` everywhere to fix a slow page?', options: ['Rewrite in another framework', 'Profile to find what is actually slow', 'Disable StrictMode', 'Move all state to Redux'], answer: 1, why: 'Optimise the measured bottleneck; blanket memoisation adds cost and complexity.' },
  },
  {
    id: 'css-layout', n: 10, cat: 'browser', icon: '📐', title: 'CSS: box model, flex & grid',
    tagline: 'Know the cascade, centre things confidently, and pick flex or grid on purpose.',
    problem: '"Centre a div", "explain specificity" and "flex vs grid" are classic live exercises, and layout bugs are where many frontends lose time.',
    idea: [
      '**Box model**: content + padding + border + margin. `box-sizing: border-box` makes `width` include padding and border (set it globally). Vertical margins between siblings can **collapse**. `position`: static (default), relative (offset, keeps space), absolute (relative to nearest positioned ancestor), fixed (viewport), sticky (relative until a threshold).',
      '**Cascade & specificity**: origin and importance, then specificity (inline > id > class/attribute/pseudo-class > element), then source order. Avoid `!important` and deep selectors; use a naming scheme (BEM) or CSS modules/utility classes. Custom properties (`--x`) give theming.',
      '**Flexbox** is one-dimensional (a row or a column): great for components, navbars and centring. **Grid** is two-dimensional: great for page layouts and card galleries (`repeat(auto-fit, minmax(240px, 1fr))`). Use **media/container queries** and relative units (`rem`, `%`, `clamp()`) for responsive design, mobile-first.',
    ],
    terms: [
      { t: 'Specificity', d: 'Weight of a selector; higher wins regardless of order.' },
      { t: 'Stacking context', d: 'A scope for `z-index`; created by position+z-index, opacity, transform, etc.' },
      { t: 'Mobile-first', d: 'Base styles for small screens, then `min-width` queries to enhance.' },
    ],
    tryIt: ['Set justify-content: center and align-items: center to centre items both ways.', 'Switch to column and watch the axes swap.', 'Enable wrap in a 230 px container and see items flow to a new line.'],
    say: ['Flex for one dimension, grid for two.', '`border-box` everywhere.', 'Specificity beats source order; avoid `!important`.'],
    watch: ['`z-index` fights caused by stacking contexts.', 'Using fixed pixel widths for responsive layouts.', 'Percent heights without a defined parent height.'],
    code: { title: 'Centering + responsive grid', lang: 'css', src: `*, *::before, *::after { box-sizing: border-box; }

.center { display: grid; place-items: center; min-height: 100dvh; }   /* centre anything */

.cards {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));        /* responsive, no media query */
}
.title { font-size: clamp(1.25rem, 2vw + 1rem, 2.25rem); }            /* fluid type */

@media (min-width: 768px) { .sidebar { display: block; } }             /* mobile-first enhancement */` },
    drill: [
      { q: 'How do you centre a div horizontally and vertically?', a: 'Easiest: on the parent `display: grid; place-items: center;` (or flex with `justify-content` and `align-items` set to center). For absolutely positioned: `inset: 0; margin: auto` with a fixed size.' },
      { q: 'Explain CSS specificity.', a: 'A selector scores by type: inline styles, then ids, then classes/attributes/pseudo-classes, then elements. Higher specificity wins; equal specificity goes to the later rule. `!important` overrides it, so avoid it.' },
      { q: 'Flexbox or Grid?', a: 'Flexbox when laying items out along a single axis and letting content size drive it (nav, toolbar, a card’s internals). Grid when you need rows and columns together or want the layout to define sizes (page shell, galleries).' },
    ],
    quiz: { q: 'You need a responsive card gallery that wraps with a minimum card width of 240 px. Best tool?', options: ['float: left', 'CSS Grid with repeat(auto-fit, minmax(240px, 1fr))', 'table layout', 'Absolute positioning'], answer: 1, why: 'Auto-fit with minmax makes the number of columns adapt without media queries.' },
  },
  {
    id: 'rendering-pipeline', n: 11, cat: 'browser', icon: '🖼️', title: 'Rendering pipeline & Web Vitals',
    tagline: 'From bytes to pixels, and how to measure whether it feels fast.',
    problem: '"What happens when you type a URL?" and "how do you improve LCP?" show whether you understand what the browser does with your code.',
    idea: [
      'The browser parses HTML into the **DOM** and CSS into the **CSSOM**, combines them into a **render tree**, computes **layout** (geometry), **paints** and **composites** layers on the GPU. Scripts without `defer`/`async` block HTML parsing; CSS blocks rendering. Changing layout properties (width, top) forces reflow; `transform` and `opacity` often only need compositing.',
      '**Core Web Vitals**: **LCP** (largest content painted, ≲ 2.5 s), **INP** (responsiveness to interactions, ≲ 200 ms) and **CLS** (layout shift, ≲ 0.1). Improve LCP by shrinking and prioritising the hero image/CSS, using a CDN, preloading, and server rendering. Improve INP by cutting long tasks. Improve CLS by reserving space (width/height, aspect-ratio, font fallbacks).',
      'Other levers: HTTP caching and compression, HTTP/2 or 3, `preconnect`, lazy-loaded below-the-fold images, `font-display: swap`, and avoiding layout thrash (batch DOM reads then writes).',
    ],
    terms: [
      { t: 'Critical rendering path', d: 'Steps needed to render the first pixels.' },
      { t: 'Reflow vs repaint', d: 'Recompute geometry (costly) vs redraw pixels (cheaper).' },
      { t: 'defer vs async', d: '`defer` runs in order after parsing; `async` runs as soon as downloaded, unordered.' },
    ],
    say: ['DOM + CSSOM → render tree → layout → paint → composite.', 'Animate `transform`/`opacity`.', 'LCP, INP, CLS are the user-centric metrics.'],
    watch: ['Render-blocking scripts in `<head>` without defer.', 'Images without dimensions cause layout shift.', 'Reading layout (`offsetHeight`) between writes in a loop.'],
    code: { title: 'Fast-loading head', lang: 'html', src: `<head>
  <link rel="preconnect" href="https://cdn.example.com" crossorigin>
  <link rel="preload" as="image" href="/hero.avif" fetchpriority="high">
  <link rel="stylesheet" href="/critical.css">
  <script src="/app.js" defer></script>
</head>
<body>
  <img src="/hero.avif" width="1200" height="600" alt="Product hero" fetchpriority="high">
  <img src="/below.avif" width="600" height="400" alt="" loading="lazy" decoding="async">
</body>` },
    drill: [
      { q: 'What happens when you type a URL and press Enter?', a: 'URL parse → DNS lookup → TCP connect → TLS handshake → HTTP request (possibly via CDN/cache/load balancer) → response → parse HTML, fetch CSS/JS/images → build DOM/CSSOM → layout → paint → composite; JS then runs and may update the DOM.' },
      { q: '`defer` vs `async` scripts?', a: 'Both download in parallel without blocking parsing. `defer` executes after the document is parsed, in order. `async` executes as soon as it is ready, in any order — use it for independent scripts like analytics.' },
      { q: 'How do you improve LCP?', a: 'Identify the LCP element (often the hero image), serve it small and in a modern format from a CDN, preload it with high priority, remove render-blocking CSS/JS, and consider server rendering so HTML contains it directly.' },
    ],
    quiz: { q: 'Which animation property is cheapest because it usually avoids layout and paint?', options: ['left', 'width', 'transform', 'margin-top'], answer: 2, why: '`transform` (and `opacity`) can be handled by the compositor without reflow.' },
  },
  {
    id: 'browser-storage', n: 12, cat: 'browser', icon: '🍪', title: 'Cookies, storage & HTTP caching',
    tagline: 'Where data lives in the browser, and who else can read it.',
    problem: '"Where do you store the auth token?" is a security and architecture question in disguise.',
    idea: [
      '**Cookies** are sent automatically with matching requests; flags matter: `HttpOnly` (JS cannot read), `Secure` (HTTPS only), `SameSite` (CSRF defence), `Path/Domain`, expiry. **localStorage** (persistent) and **sessionStorage** (per tab) are synchronous, string-only and readable by any script on the page, so an XSS bug exposes everything in them. **IndexedDB** stores large structured data asynchronously; the **Cache API/Service Workers** enable offline.',
      'For session tokens the safer default is an **HttpOnly, Secure, SameSite cookie** plus CSRF protection; keep access tokens short-lived. Never store secrets in localStorage.',
      '**HTTP caching**: `Cache-Control: max-age`, `immutable` for fingerprinted assets (`app.3f9a.js`), `no-cache` (revalidate) vs `no-store` (never cache), `ETag`/`Last-Modified` for conditional requests returning `304`. Cache hashed static assets for a year and HTML briefly.',
    ],
    terms: [
      { t: 'Same-origin policy', d: 'Scripts can only read data from their own scheme + host + port; CORS relaxes it for reads.' },
      { t: 'ETag', d: 'Version fingerprint used for conditional requests (`If-None-Match`).' },
      { t: 'Service worker', d: 'Proxy script between page and network enabling offline and push.' },
    ],
    say: ['Auth tokens: HttpOnly Secure SameSite cookies.', 'localStorage is XSS-readable.', 'Fingerprint assets and cache them forever.'],
    watch: ['`no-cache` does not mean "do not cache".', 'SameSite=None requires Secure.', 'Caching HTML for a year and being unable to ship a fix.'],
    code: { title: 'Cookie + cache headers', lang: 'http', src: `Set-Cookie: sid=9f2c…; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600

# fingerprinted JS/CSS — safe to cache forever
Cache-Control: public, max-age=31536000, immutable

# HTML — always revalidate so deploys show up
Cache-Control: no-cache
ETag: "v42"
# client later sends:  If-None-Match: "v42"   →  server replies 304 Not Modified` },
    drill: [
      { q: 'localStorage vs sessionStorage vs cookies?', a: 'localStorage persists until cleared, sessionStorage lasts for the tab, both are JS-readable and not sent automatically. Cookies are sent with every matching request and can be HttpOnly. Cookies are limited to ~4 KB.' },
      { q: 'Where would you keep a JWT in a SPA?', a: 'Prefer an HttpOnly Secure SameSite cookie (set by the server) so scripts cannot steal it, with CSRF protection; or keep a short-lived access token in memory and rotate via an HttpOnly refresh cookie. Avoid localStorage.' },
      { q: '`no-cache` vs `no-store`?', a: '`no-cache` allows storing but requires revalidation before reuse. `no-store` forbids storing the response at all (sensitive data).' },
    ],
    quiz: { q: 'Which cookie flag stops JavaScript from reading the cookie (limiting XSS damage)?', options: ['Secure', 'SameSite', 'HttpOnly', 'Path'], answer: 2, why: '`HttpOnly` hides the cookie from `document.cookie`.' },
  },
  {
    id: 'accessibility', n: 13, cat: 'browser', icon: '♿', title: 'Accessibility (a11y)',
    tagline: 'Semantic HTML first, ARIA only to fill gaps.',
    problem: 'Accessibility is a legal and quality requirement. Candidates who mention keyboard use, semantics and testing stand out immediately.',
    idea: [
      'Start with **semantic HTML**: `button` for actions, `a` for navigation, `label` tied to inputs, headings in order, landmarks (`nav`, `main`). A `div onClick` has no keyboard, focus or role; a real `button` gets all of it for free.',
      '**ARIA** (`role`, `aria-label`, `aria-expanded`, `aria-live`) adds meaning where HTML cannot, but "no ARIA is better than bad ARIA". Ensure **keyboard** operation (Tab order, visible focus, Esc to close dialogs, focus trapped in modals and restored after), **contrast** (WCAG AA 4.5:1 for body text), text alternatives for images, and not conveying information by colour alone.',
      'Test with a keyboard, a screen reader (VoiceOver/NVDA), axe/Lighthouse, and `eslint-plugin-jsx-a11y`. Respect `prefers-reduced-motion`.',
    ],
    terms: [
      { t: 'WCAG', d: 'Web Content Accessibility Guidelines; levels A, AA, AAA.' },
      { t: 'Accessible name', d: 'The label assistive tech announces for an element.' },
      { t: 'Focus management', d: 'Moving focus deliberately when UI changes (dialogs, route changes).' },
    ],
    say: ['Use the right element before reaching for ARIA.', 'Everything must work with a keyboard.', 'Contrast 4.5:1 for text.'],
    watch: ['Removing the focus outline without a replacement.', 'Icon-only buttons with no label.', 'Placeholder text as the only label.'],
    code: { title: 'Accessible toggle and form field', lang: 'jsx', src: `<button
  aria-expanded={open}
  aria-controls="filters"
  onClick={() => setOpen(!open)}
>
  Filters
</button>
<div id="filters" hidden={!open}>…</div>

<label htmlFor="email">Email</label>
<input id="email" type="email" autoComplete="email" aria-describedby="email-err" aria-invalid={!!err} />
<p id="email-err" role="alert">{err}</p>

<button aria-label="Close dialog"><svg aria-hidden="true">…</svg></button>` },
    drill: [
      { q: 'Why not use a `div` with an onClick as a button?', a: 'It is not focusable, has no role, does not respond to Enter/Space and is not announced as a button. A native `<button>` provides all of that, so you avoid re-implementing it (and getting it wrong).' },
      { q: 'How do you make a modal accessible?', a: 'Use `role="dialog"` + `aria-modal` + an accessible name; move focus into it on open, trap Tab inside, close on Esc, and return focus to the trigger on close. Prefer the native `<dialog>` element.' },
      { q: 'How would you test accessibility?', a: 'Automated checks (axe, Lighthouse, jsx-a11y lint) catch ~30–40% of issues; add keyboard-only walkthroughs, screen-reader passes and zoom/contrast checks.' },
    ],
    quiz: { q: 'An icon-only close button has no text. What do you add?', options: ['`title` only', 'An accessible name such as `aria-label="Close"`', 'A bigger icon', 'Nothing; icons are self-explanatory'], answer: 1, why: 'Screen readers need a text alternative to announce the button’s purpose.' },
  },
  {
    id: 'typescript-testing', n: 14, cat: 'quality', icon: '🧪', title: 'TypeScript & frontend testing',
    tagline: 'Types catch shape bugs; tests catch behaviour bugs. Use both.',
    problem: 'Most teams use TypeScript and Jest/Vitest + Testing Library. Expect to read types fluently and explain what you would test and why.',
    idea: [
      '**TypeScript** adds static types that disappear at runtime. Know: `interface` vs `type`, unions and narrowing, generics, `unknown` vs `any` (prefer `unknown`), `readonly`, utility types (`Partial`, `Pick`, `Omit`, `Record`), and discriminated unions for state machines. Types do not validate runtime data — validate API responses with a schema library (zod).',
      '**Testing Trophy**: mostly integration tests that render components and interact like a user (React Testing Library: query by role/label, `userEvent`), some unit tests for pure logic, a few end-to-end tests (Playwright/Cypress) for critical flows, and static checks (TypeScript, ESLint) at the base. Test **behaviour**, not implementation details (do not assert on state or CSS class names).',
      'Mock the network boundary (MSW) rather than your own modules, keep tests deterministic (fake timers, no real clocks or random), and treat flaky tests as bugs.',
    ],
    terms: [
      { t: 'Discriminated union', d: 'A union with a literal `kind`/`status` field that lets TS narrow the type.' },
      { t: 'Generic', d: 'A type parameter that makes a function or type reusable and still type-safe.' },
      { t: 'MSW', d: 'Mock Service Worker: intercepts network calls at the boundary.' },
    ],
    say: ['`unknown` over `any`; narrow before use.', 'Test what the user sees and does.', 'Few E2E tests, many integration tests.'],
    watch: ['Casting with `as` to silence the compiler.', 'Snapshot tests of large trees nobody reviews.', 'Testing implementation details so refactors break tests.'],
    code: { title: 'Discriminated union + RTL test', lang: 'tsx', src: `type Remote<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; data: T };

function render(r: Remote<User[]>) {
  switch (r.status) {                       // TS narrows r in each case
    case 'loading': return <Spinner />;
    case 'error':   return <p role="alert">{r.message}</p>;
    case 'ok':      return <UserList users={r.data} />;
  }
}

test('shows an error when the API fails', async () => {
  server.use(http.get('/api/users', () => new HttpResponse(null, { status: 500 })));
  render(<Users />);
  expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i);
});` },
    drill: [
      { q: '`interface` vs `type`?', a: 'Both describe shapes. Interfaces can be extended/merged and suit object contracts and classes; `type` handles unions, intersections, mapped and conditional types. On plain objects they are largely interchangeable — be consistent.' },
      { q: 'Why `unknown` instead of `any`?', a: '`any` turns off checking. `unknown` forces you to narrow (typeof, instanceof, schema parse) before use, so unsafe operations are caught at compile time.' },
      { q: 'What do you test in a React component?', a: 'Observable behaviour: what renders for given props/state, what happens on user events, loading/error/empty states and accessibility — using roles and labels, with the network mocked. Not internal state or implementation structure.' },
    ],
    quiz: { q: 'Your API response is typed `User[]` but the server sometimes returns `null`. What catches this?', options: ['TypeScript at compile time', 'Runtime validation (e.g. zod) at the boundary', 'ESLint', 'Nothing can'], answer: 1, why: 'Types are erased at runtime; validate untrusted data where it enters your app.' },
  },
];
