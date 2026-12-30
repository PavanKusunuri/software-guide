/* JavaScript Interview Labs: the questions interviewers actually ask, each with a demo that runs real code. */

export const JL_CATS = {
  core: { id: 'core', label: 'Core language', icon: '🧬', color: '#f5c542', blurb: 'this, closures, equality and copying: the rules behind most "what is the output?" questions.' },
  async: { id: 'async', label: 'Async & timing', icon: '⏱️', color: '#4cc9f0', blurb: 'Promise combinators and rate-limiting helpers, run for real with real timers.' },
};

export const JL_LESSONS = [
  {
    id: 'js-this', n: 1, cat: 'core', icon: '👉', title: 'this: how it is decided',
    tagline: 'this is not about where a function is written. It is about how it is called.',
    question: 'How does this work in JavaScript? What is the difference between call, apply, bind and arrow functions?',
    say: "“For a normal function, this is decided at call time. obj.method() sets this to obj. A plain function call has no object, so this is undefined in strict mode (the global object otherwise). new creates a fresh object and uses it as this. call, apply and bind let me choose this explicitly: call and apply run the function now, bind returns a new function with this fixed. Arrow functions have no this of their own: they use the this of the surrounding code where they were written, which is why they are good for callbacks but bad as object methods.”",
    why: [
      "It is one of the **top three** JavaScript interview questions, usually as a code snippet: *what does this print?*",
      "The classic trap is **extracting a method** (`const f = obj.method; f()`) or passing it as a callback, which loses `this`.",
    ],
    idea: [
      "Look at the **call site**, not the definition. Ask: *what is to the left of the dot when the function is called?* If there is an object, that is `this`. If nothing, it is `undefined` (strict mode, which modules and classes always use).",
      "`call(thisArg, a, b)` and `apply(thisArg, [a, b])` call the function immediately with a chosen `this`. `bind(thisArg)` returns a **new** function permanently tied to that `this`.",
      "**Arrow functions** do not have their own `this`, `arguments` or `new`. They read `this` from the enclosing scope, fixed when the arrow is created. `call` and `bind` cannot change it.",
    ],
    terms: [
      { t: 'Call site', d: 'The place where the function is called. It decides `this` for normal functions.' },
      { t: 'Implicit binding', d: '`obj.fn()`: `this` is `obj`.' },
      { t: 'Explicit binding', d: '`call`, `apply`, `bind` choose `this` yourself.' },
      { t: 'Lexical this', d: 'Arrow functions use the `this` of the code around them.' },
    ],
    steps: [
      { t: 'Is it an arrow function?', d: 'Then `this` is whatever it was where the arrow was created. Stop.' },
      { t: 'Called with new?', d: '`this` is the brand-new object being constructed.' },
      { t: 'Called with call / apply / bind?', d: '`this` is the object you passed.' },
      { t: 'Called as obj.fn()?', d: '`this` is `obj`. Otherwise it is `undefined` (strict) or the global object.' },
    ],
    use: [
      'Use **arrow functions for callbacks** inside methods (`setTimeout`, `map`, event handlers) so `this` stays the object.',
      'Use **bind** to hand a method to something that will call it later: `button.onclick = this.handle.bind(this)`.',
      'Use normal **method syntax** (not arrows) for object methods and prototype methods.',
    ],
    watch: [
      '**Extracting a method** loses `this`: `const f = user.getName; f()` is not `user.getName()`.',
      'An arrow function as an **object method** gets the outer `this`, not the object.',
      'You cannot rebind an arrow function: `call` and `bind` ignore the `this` you pass.',
    ],
    code: { title: 'Same function, different call sites', lang: 'js', src: `const user = {
  name: "Asha",
  regular() { return this && this.name; },
  arrow: () => typeof this,              // this of the surrounding code, not user
};

user.regular();                  // "Asha"      (called on user)
const f = user.regular;
f();                             // undefined   (no object to the left of the dot)
f.call({ name: "Ravi" });        // "Ravi"      (explicit)
const g = f.bind({ name: "Meera" });
g();                             // "Meera"     (bound forever)
new (function () { this.x = 1; })();   // this is the new object` },
    followUps: [
      { q: 'What does bind do to a function that is already bound?', a: 'Nothing useful. A bound function keeps the first `this` you gave it; binding again cannot change it (extra arguments are still added).' },
      { q: 'Why does this get lost in a callback?', a: 'Because the callback is later called as a plain function, with no object to the left of the dot. Use an arrow function or `bind`.' },
      { q: 'What is this at the top level of a module?', a: '`undefined`. In a classic script it is `window` (browser) or `globalThis`. Modules are always strict mode.' },
    ],
    tryIt: [
      'Press each call style and read the result next to the code that was run.',
      'Compare **obj.method()** with **extracted function**: the same function returns a different `this`.',
      'Try **arrow as a method** and **bind**: arrows cannot be rebound, bound functions cannot be re-bound.',
    ],
    quiz: {
      q: 'const f = user.getName; f(); (strict mode). What is this inside getName?',
      options: ['user', 'undefined', 'window', 'The function f'],
      answer: 1,
      why: 'f() is a plain call with nothing to the left of the dot, so in strict mode this is undefined. Extracting a method loses its object.',
    },
  },

  {
    id: 'js-closure-loop', n: 2, cat: 'core', icon: '🎒', title: 'Closures and the loop bug: var vs let',
    tagline: 'Three timers, one variable: why var prints 3,3,3 and let prints 0,1,2.',
    question: 'What does this print and why? for (var i = 0; i < 3; i++) setTimeout(() => console.log(i), 0). How do you fix it?',
    say: "“It prints 3, 3, 3. var is function-scoped, so the whole loop shares one i. The callbacks run after the loop has finished, when i is already 3, and closures capture the variable, not its value at that moment. The fix is let, which creates a fresh binding of i for each iteration, so the callbacks print 0, 1, 2. Before let, the fix was an IIFE or passing i as an argument to create a new scope per iteration.”",
    why: [
      "The **most famous** JavaScript interview snippet. It tests closures, scope and the event loop in one question.",
      "A good answer names the cause (**shared binding captured by reference**), not just the fix.",
    ],
    idea: [
      "A **closure** remembers the variables around it, **by reference**. With `var`, the loop has **one** `i` for all iterations. Every callback closes over that same `i`.",
      "`setTimeout` callbacks run **after** the synchronous loop finishes. By then `i` is `3`, so every callback sees `3`.",
      "`let` in a `for` loop creates a **new binding for each iteration**. Each callback closes over its own `i`, which never changes afterwards.",
    ],
    terms: [
      { t: 'Closure', d: 'A function plus the variables from the scope where it was created.' },
      { t: 'var', d: 'Function-scoped. One variable for the whole function, including loops.' },
      { t: 'let', d: 'Block-scoped. In a for loop, a fresh binding for each iteration.' },
      { t: 'IIFE', d: 'Immediately-invoked function expression: creates a new scope, the pre-let fix.' },
    ],
    steps: [
      { t: 'Loop runs synchronously', d: 'All 3 iterations finish before any timer callback can run.' },
      { t: 'Callbacks are queued', d: 'Each `setTimeout` schedules a callback that remembers a variable called `i`.' },
      { t: 'Loop ends', d: 'With `var`, the single `i` is now `3`. With `let`, each iteration kept its own `0`, `1`, `2`.' },
      { t: 'Callbacks run', d: 'Each reads its `i`: shared `3` (var) or its own value (let).' },
    ],
    use: [
      'Prefer **`let` and `const`** everywhere; avoid `var` in new code.',
      'For async callbacks in loops, make sure each callback has **its own** variable.',
      'Use closures deliberately for **private state**, counters and function factories.',
    ],
    watch: [
      '`var` also **leaks out of blocks** (if, for) and is hoisted as `undefined`.',
      'Closures keep captured data alive: a long-lived callback holding a huge object can leak memory.',
      'The bug applies to **any async callback** in a loop: fetch, promises, event handlers.',
    ],
    code: { title: 'Three fixes', lang: 'js', src: `// Bug: one shared i
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i), 0);   // 3 3 3

// Fix 1: let gives each iteration its own i
for (let i = 0; i < 3; i++) setTimeout(() => console.log(i), 0);   // 0 1 2

// Fix 2: IIFE creates a new scope per iteration
for (var j = 0; j < 3; j++) (function (k) { setTimeout(() => console.log(k), 0); })(j);

// Fix 3: pass the value as an argument to setTimeout
for (var m = 0; m < 3; m++) setTimeout((v) => console.log(v), 0, m);` },
    followUps: [
      { q: 'Is the variable captured by value or by reference?', a: 'By **reference**. The closure sees later changes to the variable. `let` per iteration works because each iteration has a different variable.' },
      { q: 'Would it change if the delay was 1000ms?', a: 'No. The loop finishes in microseconds either way, so `var` still prints `3, 3, 3`.' },
      { q: 'How do closures create private state?', a: 'Return functions from an outer function: the outer variable cannot be reached except through those functions (module pattern, counters, memoisation).' },
    ],
    tryIt: [
      'Press **Run all three versions** and compare the real outputs.',
      'Change the loop count: `var` always prints the final value.',
      'Read which version uses which fix in the code beneath the results.',
    ],
    quiz: {
      q: 'for (var i = 0; i < 4; i++) setTimeout(() => console.log(i)); What is printed?',
      options: ['0 1 2 3', '4 4 4 4', '3 3 3 3', 'undefined x4'],
      answer: 1,
      why: 'One shared var i. The loop ends with i = 4, then all four callbacks run and read 4.',
    },
  },

  {
    id: 'js-equality', n: 3, cat: 'core', icon: '⚖️', title: '== vs === vs Object.is, and truthiness',
    tagline: '=== compares without converting. == converts first, by rules that surprise people.',
    question: 'What is the difference between == and ===? What are the falsy values? Why is NaN !== NaN?',
    say: "“=== is strict equality: same type and same value, no conversion. == is loose equality: if the types differ, JavaScript converts them first, which gives surprises like 0 == '' being true. I use === by default. The only common == use is x == null to check null and undefined together. The falsy values are false, 0, -0, 0n, the empty string, null, undefined and NaN. NaN is not equal to itself by the IEEE standard, so I use Number.isNaN or Object.is to check it. Object.is is like === except that Object.is(NaN, NaN) is true and Object.is(0, -0) is false.”",
    why: [
      "Everyone gets asked it. The **follow-up** (`[] == ![]`, `null == 0`) separates people who memorised from people who understand the rules.",
      "It tests whether you write **predictable code**: default to `===`.",
    ],
    idea: [
      "`===` never converts. Different types means `false`. Objects are equal only if they are the **same reference**.",
      "`==` converts when types differ. `null == undefined` is `true` (and equal to nothing else). A number and a string compare as numbers. Booleans become numbers first. Objects become primitives via `valueOf` / `toString`.",
      "**Truthiness** is separate: in `if (x)`, exactly eight values are falsy: `false, 0, -0, 0n, \"\", null, undefined, NaN`. Everything else, including `[]`, `{}` and `\"0\"`, is truthy.",
    ],
    terms: [
      { t: 'Strict equality (===)', d: 'Same type and same value. No conversion.' },
      { t: 'Loose equality (==)', d: 'Converts types using the abstract equality rules, then compares.' },
      { t: 'Object.is', d: 'Same as === except NaN equals NaN and +0 differs from -0.' },
      { t: 'Falsy', d: 'A value that becomes false in a boolean context: 8 of them.' },
    ],
    steps: [
      { t: 'Same type?', d: '`==` behaves like `===`: compare directly.' },
      { t: 'null and undefined', d: '`null == undefined` is true; neither equals anything else.' },
      { t: 'Number and string', d: 'The string is converted to a number, then compared.' },
      { t: 'Boolean or object', d: 'Booleans become numbers; objects become primitives; then compare again.' },
    ],
    use: [
      'Default to **`===` and `!==`**. Turn on the `eqeqeq` lint rule.',
      '`value == null` is an accepted shortcut for "null or undefined".',
      'Use **`Number.isNaN(x)`** to test for NaN. The global `isNaN("abc")` converts first and lies.',
      'Compare objects and arrays by **content** with your own function or a library, not `===`.',
    ],
    watch: [
      '`[] == false` is `true` but `[]` is **truthy**: the two conversions are different.',
      '`typeof null` is `"object"`, a historical bug.',
      '`0.1 + 0.2 !== 0.3`: floating point, not an equality problem. Compare with a tolerance.',
    ],
    code: { title: 'Surprises and the safe habits', lang: 'js', src: `0 == ""            // true   (both become 0)
"0" == false       // true
null == undefined  // true
null == 0          // false  (null only equals undefined)
NaN === NaN        // false
Object.is(NaN, NaN)   // true
Object.is(0, -0)      // false
[] == ![]          // true   (famous trap)

// habits
if (x === 5) {}
if (value == null) {}              // null or undefined
Number.isNaN(x);                   // not isNaN(x)
const falsy = [false, 0, -0, 0n, "", null, undefined, NaN];` },
    followUps: [
      { q: 'Why is typeof null "object"?', a: 'A bug from the first version of JavaScript that could never be fixed without breaking the web. Check for null with `value === null`.' },
      { q: 'How do I compare two objects?', a: '`===` compares references. For content, compare fields, use `JSON.stringify` for simple data (order and type limits apply), or a deep-equal helper.' },
      { q: 'What is the difference between null and undefined?', a: '`undefined` means "no value was given" (missing argument, uninitialised variable). `null` means "deliberately empty". `null == undefined` but `null !== undefined`.' },
    ],
    tryIt: [
      'Pick two values and read all three results: **==**, **===** and **Object.is**.',
      'Try **0** and **""**, **null** and **undefined**, **NaN** and **NaN**, **0** and **-0**.',
      'Look at the **truthiness** row: only the eight falsy values are false.',
    ],
    quiz: {
      q: 'Which of these is true?',
      options: ['NaN === NaN', 'null == 0', 'null == undefined', '[] === []'],
      answer: 2,
      why: 'null == undefined is true by a special rule. NaN is never equal to itself, null does not convert to 0 in ==, and two array literals are different references.',
    },
  },

  {
    id: 'js-copy', n: 4, cat: 'core', icon: '🧬', title: 'Shallow vs deep copy',
    tagline: 'Objects are references. Spread copies one level; structuredClone copies everything it can.',
    question: 'How do you copy an object in JavaScript? What is the difference between a shallow and a deep copy?',
    say: "“Assigning an object copies the reference, so both variables point to the same object. A shallow copy, with spread or Object.assign, creates a new top-level object but nested objects are still shared. A deep copy duplicates nested objects as well. structuredClone is the modern built-in: it handles nested objects, arrays, Dates, Maps and Sets, and circular references, but throws on functions. JSON.parse(JSON.stringify(x)) is the old trick, but it drops undefined and functions, turns Dates into strings and fails on circular data. For state updates in React I copy only the path I change.”",
    why: [
      "It tests whether you understand **reference vs value**, which causes real bugs in state management.",
      "It is also a common **coding task** (implement deepClone), so the limits of each approach matter.",
    ],
    idea: [
      "Primitives (numbers, strings, booleans) are copied by **value**. Objects and arrays are copied by **reference**: `b = a` makes two names for one object.",
      "A **shallow copy** (`{ ...a }`, `Object.assign({}, a)`, `a.slice()`) copies the first level. Nested objects inside are still the **same** objects.",
      "A **deep copy** duplicates every level. `structuredClone(a)` does it correctly for data. JSON round-tripping works only for plain JSON-safe data.",
    ],
    terms: [
      { t: 'Reference', d: 'A pointer to an object. Copying it does not copy the object.' },
      { t: 'Shallow copy', d: 'New top-level object, shared nested objects.' },
      { t: 'Deep copy', d: 'New objects at every level.' },
      { t: 'structuredClone', d: 'Built-in deep clone for data: Dates, Maps, Sets, circular refs. Throws on functions.' },
    ],
    steps: [
      { t: 'Assign', d: '`const b = a` : same object, two names.' },
      { t: 'Shallow copy', d: '`{ ...a }` : new outer object, inner objects shared.' },
      { t: 'Mutate a nested value', d: '`copy.address.city = "X"` changes the original too if it was shallow.' },
      { t: 'Deep copy', d: '`structuredClone(a)` : nothing is shared, so mutations stay separate.' },
    ],
    use: [
      '**Spread** for flat objects and for immutable updates: `{ ...state, count: state.count + 1 }`.',
      '**structuredClone** when you need a true independent copy of plain data.',
      'For nested updates, copy **only the path** you change: `{ ...s, user: { ...s.user, name } }`.',
    ],
    watch: [
      '**JSON copy** loses `undefined`, functions, `Symbol`s, turns `Date` into a string and drops `Map` and `Set`.',
      '`structuredClone` throws on **functions** and does not keep class prototypes.',
      'Spread is **shallow**: a nested change leaks into the original. This is the number one state bug.',
    ],
    code: { title: 'Which copy shares what?', lang: 'js', src: `const a = { name: "Asha", address: { city: "Pune" }, joined: new Date() };

const same    = a;                              // same object
const shallow = { ...a };                       // address is SHARED
const viaJson = JSON.parse(JSON.stringify(a));  // joined becomes a string
const deep    = structuredClone(a);             // joined stays a Date

shallow.address.city = "Delhi";
console.log(a.address.city);       // "Delhi"  (leaked!)

deep.address.city = "Goa";
console.log(a.address.city);       // unchanged` },
    followUps: [
      { q: 'Does Object.assign deep copy?', a: 'No, it is shallow, exactly like spread. Nested objects are shared.' },
      { q: 'Does structuredClone copy methods?', a: 'No, it throws a DataCloneError for functions, and class instances become plain objects. It is for **data**.' },
      { q: 'How would you write deepClone yourself?', a: 'Recurse: return primitives as is, copy arrays with map, copy objects key by key, handle Date, and keep a WeakMap of visited objects to survive circular references.' },
    ],
    tryIt: [
      'Pick a copy method, then press **Mutate the copy\'s nested value**.',
      'Watch whether the **original** changed too: assign and spread leak, structuredClone does not.',
      'Look at the **Date** field and the **function**: JSON and structuredClone each handle them differently.',
    ],
    quiz: {
      q: 'const copy = { ...original }; copy.address.city = "X"; What happens to original.address.city?',
      options: ['Unchanged', 'It becomes "X" too', 'It becomes undefined', 'Throws an error'],
      answer: 1,
      why: 'Spread is a shallow copy. The nested address object is the same object in both, so the change shows up in the original.',
    },
  },

  {
    id: 'js-promise-combinators', n: 5, cat: 'async', icon: '🤝', title: 'Promise.all, allSettled, race and any',
    tagline: 'Four ways to wait for several promises. They differ in what counts as success.',
    question: 'What is the difference between Promise.all, Promise.allSettled, Promise.race and Promise.any?',
    say: "“Promise.all waits for every promise and returns all results, but rejects as soon as any one rejects. Promise.allSettled waits for all of them and never rejects: it gives a status and value or reason for each. Promise.race settles with the first promise to settle, success or failure. Promise.any resolves with the first one to succeed and only rejects if every promise fails, with an AggregateError. I use all when everything is required, allSettled when partial results are fine, race for timeouts, and any for the fastest of several mirrors.”",
    why: [
      "A standard async question. The **trick** is the failure behaviour of each.",
      "It leads to real design questions: **timeouts**, **partial failure** and **fallbacks**.",
    ],
    idea: [
      "All four take an iterable of promises and return **one** promise. They differ in the rule for settling.",
      "**all**: fulfils with an **array** of results when all fulfil; rejects with the **first** rejection (fail-fast). **allSettled**: always fulfils with `{ status, value | reason }` for each.",
      "**race**: copies the **first settled** promise, good or bad. **any**: copies the **first fulfilled**; if all reject, rejects with an `AggregateError`.",
    ],
    terms: [
      { t: 'Fail-fast', d: '`Promise.all` rejects immediately on the first rejection; the others keep running but are ignored.' },
      { t: 'Settled', d: 'A promise that is finished: either fulfilled or rejected.' },
      { t: 'AggregateError', d: 'The error `Promise.any` rejects with when every promise rejected.' },
      { t: 'Timeout race', d: 'Racing a request against a timer promise that rejects.' },
    ],
    steps: [
      { t: 'Start all promises', d: 'They run in parallel from the moment they are created.' },
      { t: 'Each one settles', d: 'At its own time, fulfilled or rejected.' },
      { t: 'Combinator applies its rule', d: 'all: all ok or first fail. allSettled: all settled. race: first settled. any: first ok.' },
      { t: 'You get one result', d: 'A single promise that you `await` or `.then`.' },
    ],
    use: [
      '**all**: load several required resources together (user + orders + settings).',
      '**allSettled**: dashboards and batch jobs where some failures are acceptable.',
      '**race**: add a **timeout** to a request.',
      '**any**: query several mirrors or caches and take the first success.',
    ],
    watch: [
      '`Promise.all` does **not cancel** the other promises when one rejects. Use `AbortController` if you must stop work.',
      'An **empty array**: `all` and `allSettled` resolve with `[]`; `race` never settles; `any` rejects.',
      '`race` can return a **failure** if the fastest promise rejects. Use `any` if you want the first success.',
    ],
    code: { title: 'Choosing the right one', lang: 'js', src: `const [user, orders] = await Promise.all([getUser(), getOrders()]);   // all required

const results = await Promise.allSettled([a(), b(), c()]);
results.forEach((r) => r.status === "fulfilled" ? use(r.value) : log(r.reason));

const data = await Promise.race([fetchData(), timeout(3000)]);        // timeout pattern
const fastest = await Promise.any([mirror1(), mirror2(), mirror3()]); // first success

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms));` },
    followUps: [
      { q: 'How do you add a timeout to fetch?', a: '`Promise.race([fetch(url), timeout(ms)])`, and also pass an `AbortController` signal so the request is actually cancelled.' },
      { q: 'What if I need results in order?', a: '`Promise.all` and `allSettled` keep the **same order as the input array**, regardless of which finished first.' },
      { q: 'What if I need to limit concurrency?', a: 'Process in batches or use a pool: a small function that keeps N promises running and starts the next when one settles (p-limit).' },
    ],
    tryIt: [
      'Set each task to **succeed** or **fail**, then press **Run**. Real timers run (300, 600 and 900 ms).',
      'Compare the four results: when does each combinator settle and with what?',
      'Fail only the **fastest** task: **race** rejects while **any** still succeeds.',
    ],
    quiz: {
      q: 'Three requests: one fails after 100 ms, two succeed later. Which combinator still gives you the two successes?',
      options: ['Promise.all', 'Promise.race', 'Promise.allSettled', 'None of them'],
      answer: 2,
      why: 'allSettled waits for all and reports each outcome. all rejects at 100 ms, race settles with the failure.',
    },
  },

  {
    id: 'js-debounce-throttle', n: 6, cat: 'async', icon: '🎚️', title: 'Debounce vs throttle',
    tagline: 'Debounce waits for quiet. Throttle lets one call through per interval.',
    question: 'What is the difference between debounce and throttle? When would you use each? Can you implement debounce?',
    say: "“Both limit how often a function runs for events that fire rapidly. Debounce waits until the events stop: it delays the call until there has been a quiet period of N milliseconds, and each new event restarts the timer. I use it for search-as-you-type and auto-save. Throttle runs the function at most once per N milliseconds while events keep coming, so it is steady. I use it for scroll, resize and mouse-move handlers. To implement debounce I keep a timer id in a closure: each call clears the previous timer and starts a new setTimeout.”",
    why: [
      "A **very common live-coding question** because it combines closures and timers.",
      "Interviewers also ask **which one for which event**, which shows practical experience.",
    ],
    idea: [
      "A burst of events can be hundreds per second. Running an expensive function (an API call, a layout read) for each one wastes work.",
      "**Debounce** collapses a burst into **one call after it ends** (trailing edge). Nothing runs while the user is still typing.",
      "**Throttle** guarantees a **regular rhythm**: the first call runs, then further calls are ignored until the interval has passed.",
    ],
    terms: [
      { t: 'Debounce', d: 'Run once, after N ms of silence.' },
      { t: 'Throttle', d: 'Run at most once every N ms.' },
      { t: 'Trailing edge', d: 'The call happens at the end of the burst or interval.' },
      { t: 'Leading edge', d: 'The call happens at the start of the burst or interval.' },
    ],
    steps: [
      { t: 'Events fire quickly', d: 'Typing, scrolling, resizing, dragging.' },
      { t: 'Debounce', d: 'Each event clears the old timer and sets a new one. Only the last timer survives and fires.' },
      { t: 'Throttle', d: 'A call is allowed only if `now - lastRun >= interval`. Others are dropped.' },
      { t: 'Result', d: 'Far fewer calls than events, with different timing.' },
    ],
    use: [
      '**Debounce:** search box suggestions, form validation, auto-save, window resize end.',
      '**Throttle:** scroll position tracking, mousemove, infinite scroll checks, game input.',
      'In React, create the debounced function **once** (`useMemo` / `useRef`) and clean up on unmount.',
    ],
    watch: [
      'A debounced function recreated on every render never debounces anything.',
      'Debounce can **starve**: if events never stop, it never runs. Use throttle (or a max wait) then.',
      'Remember `this` and arguments: forward them with `fn.apply(this, args)`.',
    ],
    code: { title: 'Both in a few lines', lang: 'js', src: `function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);                        // restart the countdown
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

function throttle(fn, interval) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= interval) { last = now; fn.apply(this, args); }
  };
}

input.addEventListener("input", debounce(search, 300));
window.addEventListener("scroll", throttle(onScroll, 100));` },
    followUps: [
      { q: 'How do you cancel a debounced call?', a: 'Return a `cancel` method from your debounce that calls `clearTimeout(timer)`. Useful on component unmount.' },
      { q: 'What is requestAnimationFrame throttling?', a: 'For visual updates, run the handler at most once per frame using `requestAnimationFrame`, instead of a fixed number of milliseconds.' },
      { q: 'Leading vs trailing debounce?', a: 'Leading runs the function on the **first** event then ignores the rest of the burst (good for button clicks). Trailing runs at the **end**. Libraries such as lodash support both.' },
    ],
    tryIt: [
      'Press **Burst of 20 events** and watch the three rows: **every event**, **debounced**, **throttled**.',
      'Raise the **wait** and run again: debounce fires once, later. Throttle fires more or less often.',
      'Press **Single events** slowly (further apart than the wait): debounce fires for every one.',
    ],
    quiz: {
      q: 'Which is the better fit for an autocomplete search box?',
      options: ['Throttle at 100 ms', 'Debounce at about 300 ms', 'Neither, call the API on every keystroke', 'requestAnimationFrame'],
      answer: 1,
      why: 'You only care about the final text after the user pauses. Debounce waits for the pause; throttle would still fire mid-word.',
    },
  },
];
