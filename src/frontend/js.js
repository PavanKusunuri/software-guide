/* JavaScript lessons 01-08.
   quiz options are [text, explanation]; the FIRST option is the correct one. The UI shuffles them. */
export const JS = [
  {
    id: 'event-loop', n: 1, cat: 'js', icon: '🔁', title: 'The event loop',
    ask: 'How does the event loop decide what runs first?',
    tagline: 'One thread, two queues, and the most common output puzzle in interviews.',
    problem: "JavaScript runs your code on **one thread**, yet it handles clicks, timers and network calls without blocking. Interviewers show you ten lines of code mixing `setTimeout`, promises and logs, and ask for the exact output.",
    idea: [
      "The engine runs one piece of code to completion on the **call stack**. Slow work (timers, network, user input) is handled outside by the browser or Node, which queues a callback when the work is ready.",
      "There are two kinds of queue. **Tasks** hold timers, clicks and message events. **Microtasks** hold promise callbacks, `await` continuations and `queueMicrotask`. When the stack is empty the engine drains **every** microtask, then takes **one** task, then repeats. Browsers may paint between tasks.",
      "So the order is always: synchronous code, then all microtasks, then the next task. A long synchronous loop, or a microtask that keeps queueing more microtasks, blocks clicks and painting.",
    ],
    tryIt: ['Write down your guess for each puzzle before pressing Next.', 'In puzzle 2, find the exact line where the function pauses.', 'In puzzle 3, explain why “micro 2” beats a timer that was queued earlier.'],
    code: { title: 'Keep the page responsive', lang: 'js', src: `// Blocks clicks and painting until it finishes
for (const row of millionRows) process(row);

// setTimeout queues a TASK, so the browser can paint in between
setTimeout(nextChunk, 0);

// A promise queues a MICROTASK, so the browser can NOT paint in between
Promise.resolve().then(nextChunk);` },
    answer: "JavaScript has a single call stack. Asynchronous work is done by the host, which queues a callback when it is ready. When the stack is empty, the event loop first drains the whole microtask queue, which holds promise callbacks and await continuations. Then it takes one task, such as a timer or click. So synchronous logs come first, promise callbacks second, and setTimeout last, even with a zero delay. In practice this means long synchronous work freezes the page, so I split it into chunks or move it to a Web Worker.",
    follow: [
      { q: 'Does setTimeout(fn, 0) run after exactly 0 ms?', a: 'No. Zero is a minimum. It waits for the current code, all microtasks and any earlier tasks. Browsers also clamp deeply nested timers to at least 4 ms.' },
      { q: 'How would you keep the UI responsive during heavy computation?', a: 'Split the work into chunks and yield with a task between them, or move it to a Web Worker, which has its own thread. A promise chain does not help, because microtasks run before the browser can paint.' },
      { q: 'How is Node different from the browser?', a: 'The core idea is the same. Node’s loop has phases (timers, poll, check and others), has `setImmediate` for the check phase, and runs `process.nextTick` callbacks before promise microtasks in CommonJS code.' },
    ],
    mistakes: ['Saying “promises run in parallel”. The callbacks still run one at a time on one thread.', 'Thinking an async function is asynchronous from its first line. It runs synchronously until the first `await`.', 'Saying “microtasks are faster”. They have priority; they are not quicker.'],
    challenge: { q: 'Process a huge array without freezing the page. Write `processInChunks(items, fn, size)` that returns a promise.', hint: 'Do `size` items, then wait for a task (not a microtask) before the next batch.', lang: 'js', src: `async function processInChunks(items, fn, size = 500) {
  for (let i = 0; i < items.length; i += size) {
    for (const item of items.slice(i, i + size)) fn(item);
    // Yield with a task so clicks and painting get a turn
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}`, note: 'Say the cost out loud: total time goes up slightly, but no single block is long. Browsers with `scheduler.yield()` offer a better way to yield.' },
    quiz: [
      { q: 'Which runs first once the current script finishes?', options: [['A `.then` callback on a resolved promise', 'Correct. It is a microtask, and all microtasks run before the next task.'], ['A `setTimeout(fn, 0)` queued earlier', 'It was queued earlier, but it is a task, so it waits for the microtask queue to empty.'], ['Whichever was queued first', 'Order only holds inside one queue. Microtasks always go before the next task.']] },
      { q: 'A microtask queues another microtask, forever. What happens?', options: [['The page freezes: tasks and painting never get a turn', 'Correct. The loop will not move on until the microtask queue is empty.'], ['Timers still fire between them', 'Timers are tasks. They only run after the microtask queue is empty.'], ['A stack overflow error', 'Each microtask starts with an empty stack, so the stack does not grow.']] },
    ],
  },
  {
    id: 'closures', n: 2, cat: 'js', icon: '🎒', title: 'Closures & scope',
    ask: 'What is a closure, and where have you used one?',
    tagline: 'A function remembers the variables around it, even after the outer function returns.',
    problem: "You loop three times and schedule a log in each pass. You expect `0 1 2` and get `3 3 3`. The same rule causes stale values in React hooks, so it comes up in almost every frontend interview.",
    idea: [
      "A **closure** is a function plus the variables that were in scope where it was **written**. The function keeps a live link to those variables, **not a copy** of their values.",
      "`var` is scoped to the whole function, so a loop has **one** `i` that every callback shares. By the time the timers fire it is 3. `let` is scoped to the block, and a `for` loop creates a **new** `i` for each pass, so each callback has its own.",
      "Closures give you private state, memoisation, debounce, event handlers and every React hook. The cost is memory: whatever a live function closes over cannot be garbage collected.",
    ],
    tryIt: ['Run with `var`, then with `let`. Look at how many boxes for `i` exist.', 'Try the older fix, where a function call creates the new scope.'],
    code: { title: 'Private state with a closure', lang: 'js', src: `function createCounter() {
  let count = 0;                 // nobody outside can touch this
  return {
    increment: () => ++count,
    value: () => count,
  };
}

const a = createCounter();
const b = createCounter();       // separate call, separate count
a.increment(); a.increment();
a.value(); // 2
b.value(); // 0` },
    answer: "A closure is a function together with the variables from the scope where it was defined. It keeps access to them even after the outer function has returned. It holds the variable itself, not a snapshot. That explains the classic loop bug: with var, all callbacks share one variable and print its final value, while let creates a new binding per iteration. I use closures for private state, memoisation and debouncing. They also explain stale state in React: a callback sees the values from the render that created it.",
    follow: [
      { q: 'Can closures cause memory leaks?', a: 'Yes. If a long-lived function, such as a listener you never remove, closes over a large object, that object stays in memory. Remove listeners and clear timers when you are done.' },
      { q: 'What is the temporal dead zone?', a: '`let` and `const` are hoisted but not initialised. Reading them before their declaration line throws a ReferenceError. `var` gives `undefined` instead.' },
      { q: 'What is a stale closure in React?', a: 'A callback or effect created in one render keeps that render’s values. If it runs later, for example in an interval, it reads old state. Fix it with correct dependencies or a functional update.' },
    ],
    mistakes: ['Saying a closure copies the value. It keeps the variable, so later changes are visible.', 'Defining it only as “a function inside a function”. The link to the outer variables is the point.', 'Giving no real use. Always follow the definition with an example from your own work.'],
    challenge: { q: 'Write `memoize(fn)`: the second call with the same arguments returns the saved result.', hint: 'Keep a Map in the closure. Then say what your key cannot handle.', lang: 'js', src: `function memoize(fn) {
  const cache = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}`, note: 'Mention the limits yourself: JSON keys fail for functions, Maps and circular objects, and the cache grows forever. A real version accepts a key function and a size limit (LRU).' },
    quiz: [
      { q: '`for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` prints:', options: [['3 3 3', 'Correct. One shared `i`, already 3 when the timers run.'], ['0 1 2', 'That is what `let` prints, because each pass gets its own `i`.'], ['2 2 2', 'The loop only stops once `i` reaches 3, so the final value is 3.']] },
      { q: 'What does a closure hold on to?', options: [['The variable itself, so later changes are visible', 'Correct. It is a live link, not a snapshot.'], ['A copy of the value when the function was created', 'If that were true, the `var` loop would print 0 1 2.'], ['Only variables passed as arguments', 'It can reach any variable in the scopes where it was written.']] },
    ],
  },
  {
    id: 'this', n: 3, cat: 'js', icon: '👉', title: 'this, bind & arrow functions',
    ask: 'How is the value of this decided?',
    tagline: 'For normal functions, look at how it is called, not where it is written.',
    problem: "`user.greet()` works. You pass `user.greet` to a button and it crashes with “cannot read properties of undefined”. The function did not change; the way it was called did.",
    idea: [
      "For a normal function, `this` is set **at call time**. Check in this order: called with `new` → the new object. Called with `call`, `apply` or `bind` → the object you gave. Called as `obj.fn()` → the object before the dot. Called plainly as `fn()` → `undefined` in strict mode and modules, or the global object in old sloppy code.",
      "**Arrow functions have no `this` of their own.** They use the one from the surrounding code, like any other closed-over variable. `call` and `bind` cannot change it.",
      "So use arrows for callbacks inside methods, and use normal methods on objects and classes.",
    ],
    tryIt: ['Take the method off the object and call it. Why is `this` lost?', 'Switch to an arrow function and try `.call(admin)`. Does it change anything?'],
    code: { title: 'Losing this, and three fixes', lang: 'js', src: `class Timer {
  seconds = 0;
  tick() { this.seconds++; }

  start() {
    setInterval(this.tick, 1000);             // broken: this is lost
    setInterval(() => this.tick(), 1000);     // fix 1: arrow
    setInterval(this.tick.bind(this), 1000);  // fix 2: bind
  }

  tick2 = () => { this.seconds++; };          // fix 3: arrow class field
}` },
    answer: "For normal functions, this depends on how the function is called. With new, it is the new object. With call, apply or bind, it is what I pass in. With a method call, it is the object before the dot. A plain call gives undefined in strict mode. Arrow functions are different: they have no this of their own and take it from the surrounding scope. That is why passing a method as a callback loses this, and why wrapping it in an arrow or using bind fixes it.",
    follow: [
      { q: 'What is the difference between call, apply and bind?', a: '`call` runs the function now with separate arguments. `apply` runs it now with an array of arguments. `bind` runs nothing; it returns a new function with `this` fixed.' },
      { q: 'What happens if you bind twice?', a: 'The first one wins. A bound function ignores later attempts to change `this`.' },
      { q: 'What else do arrow functions lack?', a: 'They have no `arguments` object and no `prototype`, and they cannot be called with `new`.' },
    ],
    mistakes: ['Saying `this` is “the object where the function was defined”.', 'Using an arrow function as an object method and expecting `this` to be the object.', 'Forgetting that modules and classes are always strict, so a lost `this` is `undefined`.'],
    challenge: { q: 'Implement `Function.prototype.bind` as `myBind(fn, thisArg, ...preset)`.', hint: 'Return a function that joins the preset and later arguments, then uses `apply`.', lang: 'js', src: `function myBind(fn, thisArg, ...preset) {
  return function (...later) {
    return fn.apply(thisArg, [...preset, ...later]);
  };
}`, note: 'Say what is missing: the real `bind` also supports being called with `new`, which ignores `thisArg`.' },
    quiz: [
      { q: 'In a module: `const g = user.greet; g();` where greet is a normal method. What is `this`?', options: [['`undefined`', 'Correct. It is a plain call, and modules are strict.'], ['`user`', 'Only if you call it as `user.greet()`. Here nothing is before the dot.'], ['The `g` variable', '`this` is never the variable holding the function.']] },
      { q: 'What does `arrowFn.call(other)` do to `this`?', options: [['Nothing: the arrow keeps the `this` of its surrounding code', 'Correct. Arrows have no `this` to replace.'], ['Sets it to `other`', 'That works for normal functions only.'], ['Throws a TypeError', 'The call is allowed. The first argument is just ignored for `this`.']] },
    ],
  },
  {
    id: 'prototypes', n: 4, cat: 'js', icon: '🧬', title: 'Prototypes & classes',
    ask: 'How does inheritance work in JavaScript?',
    tagline: 'Objects link to other objects. Classes are mostly a cleaner way to write that.',
    problem: "You never defined `toString` on your object, but calling it works. Where does it come from? Interviewers use this to check whether you know what `class` does underneath.",
    idea: [
      "Every object has a hidden link to another object, its **prototype**. When you read a property that is missing, JavaScript follows the links upward until it finds it or reaches `null`. This is the **prototype chain**.",
      "`class Dog extends Animal` builds that chain: `dog → Dog.prototype → Animal.prototype → Object.prototype → null`. Methods live **once** on the prototype and all instances share them. Fields are created on each instance.",
      "**Writing** is different from reading. Assigning `dog.speak = …` normally creates a property on `dog` itself, which hides (**shadows**) the one above. The prototype is not changed.",
    ],
    tryIt: ['Look up `toString` and count the links.', 'Look up `fly`. What do you get after the last link?', 'Tick “own speak”, then look up `speak` again.'],
    code: { title: 'What class builds for you', lang: 'js', src: `class Animal {
  speak() { return 'some sound'; }
}
class Dog extends Animal {
  name = 'Rex';                 // own property, one per instance
  bark() { return 'Woof'; }     // on Dog.prototype, shared
}

const dog = new Dog();
Object.hasOwn(dog, 'name');                    // true
Object.hasOwn(dog, 'bark');                    // false
Object.getPrototypeOf(dog) === Dog.prototype;  // true
dog.speak();                                   // found on Animal.prototype` },
    answer: "JavaScript uses prototypal inheritance. Every object links to a prototype. When I read a property the object does not have, the engine walks up the chain until it finds it or reaches null. The class syntax sets up the same links: methods go on the prototype and are shared, and fields go on each instance. Assigning a property normally creates it on the object itself and shadows the inherited one. In application code I prefer composition, and use inheritance only for a clear is-a relationship.",
    follow: [
      { q: 'What is the difference between __proto__ and prototype?', a: '`prototype` is a property on constructor functions and classes. `__proto__` is an old accessor for an object’s own link. After `new Dog()`, the object’s link points to `Dog.prototype`. Use `Object.getPrototypeOf` in real code.' },
      { q: 'What does new do?', a: 'It creates an object linked to the constructor’s `prototype`, runs the constructor with `this` set to it, and returns it, unless the constructor returns another object.' },
      { q: 'Are classes only syntactic sugar?', a: 'Mostly, but not completely. Classes must be called with `new`, always run in strict mode, and support truly private `#fields`.' },
    ],
    mistakes: ['Saying methods are copied into each instance. They are shared through the link.', 'Extending built-ins such as `Array.prototype` in app code. It affects everyone.', 'Using `for…in` on objects and forgetting that it also visits inherited enumerable keys.'],
    challenge: { q: 'Build an `EventEmitter` with `on`, `off`, `once` and `emit`.', hint: 'Map of event name → Set of handlers. Let `on` return an unsubscribe function.', lang: 'js', src: `class EventEmitter {
  #handlers = new Map();

  on(event, fn) {
    if (!this.#handlers.has(event)) this.#handlers.set(event, new Set());
    this.#handlers.get(event).add(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    this.#handlers.get(event)?.delete(fn);
  }

  once(event, fn) {
    const off = this.on(event, (...args) => {
      off();
      fn(...args);
    });
    return off;
  }

  emit(event, ...args) {
    // Copy first: a handler may unsubscribe while we loop
    for (const fn of [...(this.#handlers.get(event) ?? [])]) fn(...args);
  }
}`, note: 'Likely follow-ups: what if one handler throws, and should `off` work with a function passed to `once`? (Here it does not; use the returned function.)' },
    quiz: [
      { q: 'You create 1,000 `Dog` objects. How many copies of the `bark()` method exist?', options: [['One, on `Dog.prototype`', 'Correct. Instances reach it through the prototype link.'], ['1,000, one per instance', 'That happens with arrow class fields such as `bark = () => {}`, not with methods.'], ['None until it is first called', 'It is created when the class definition runs.']] },
      { q: 'What happens after `dog.speak = () => "hi"`?', options: [['`dog` gets its own `speak`; other dogs are unchanged', 'Correct. It shadows the inherited method.'], ['`Animal.prototype.speak` is replaced for everyone', 'Assignment writes to the object itself, not to the prototype.'], ['It throws, because `speak` is inherited', 'Inherited normal properties can be shadowed freely.']] },
    ],
  },
  {
    id: 'promises', n: 5, cat: 'js', icon: '🤝', title: 'Promises & async/await',
    ask: 'When would you use all, allSettled, race or any?',
    tagline: 'Run independent work together, and decide what one failure should do.',
    problem: "A dashboard makes three requests with three `await` lines and takes 1.6 s. They do not depend on each other. Could it take 0.8 s, and what should happen if one of them fails?",
    idea: [
      "A **promise** is a value that will arrive later. It is pending, then settles **once** as fulfilled or rejected. `await` pauses the function until then and throws if the promise is rejected, so `try/catch` works.",
      "Awaiting one by one makes requests run **one after another**. Start independent work first, then wait for all of it. `Promise.all` fails as soon as one fails. `allSettled` waits for everything and reports each result. `race` follows the first to settle, good or bad. `any` takes the first **success**.",
      "Rejecting early does **not cancel** the other requests. For real cancellation, pass an `AbortSignal`.",
    ],
    tryIt: ['Compare total time for one by one and `Promise.all`.', 'Make request B fail. Which strategies still give you A and C?', 'With B failing, compare `race` and `any`.'],
    code: { title: 'Parallel with partial failure', lang: 'js', src: `// 1.6 s: each waits for the previous one
const user = await getUser();
const orders = await getOrders();

// 0.8 s: started together
const [u, o] = await Promise.all([getUser(), getOrders()]);

// Show what you can, even if one part fails
const results = await Promise.allSettled([getUser(), getOrders()]);
const loaded = results
  .filter((r) => r.status === 'fulfilled')
  .map((r) => r.value);

// Real cancellation (fetch rejects after 5 s)
await fetch('/api/orders', { signal: AbortSignal.timeout(5000) });` },
    answer: "If calls are independent I start them together rather than awaiting one by one, so total time is the slowest call instead of the sum. I choose the combinator by what failure means. Promise.all when I need every result, because it rejects on the first failure. allSettled when partial results are useful, like dashboard widgets. race for the first to settle, for example a timeout. any for the first success, such as mirror servers. None of them cancels the remaining work, so I use an AbortController for that.",
    follow: [
      { q: 'What is wrong with using await inside forEach?', a: '`forEach` ignores the returned promises, so the code after it runs before the work is done and errors go unhandled. Use `for…of` for one at a time, or `Promise.all(items.map(...))` for parallel.' },
      { q: 'You have 10,000 URLs. Is Promise.all fine?', a: 'No, it starts all 10,000 at once. Limit concurrency: run, say, 10 workers that each take the next URL from a shared list.' },
      { q: 'What happens to an unhandled rejection?', a: 'Browsers fire `unhandledrejection` and log an error. Modern Node ends the process by default. Always catch at the boundary.' },
    ],
    mistakes: ['Writing `await a(); await b();` for independent calls.', 'Forgetting that `fetch` does not reject on 404 or 500. Check `res.ok`.', 'Thinking `Promise.all` cancels the other requests when one fails.'],
    challenge: { q: 'Implement `Promise.all`.', hint: 'Keep results in input order, count completions, and handle an empty list.', lang: 'js', src: `function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const list = [...items];
    const results = new Array(list.length);
    let left = list.length;
    if (left === 0) return resolve(results);

    list.forEach((item, i) => {
      // Promise.resolve also accepts plain values
      Promise.resolve(item).then((value) => {
        results[i] = value;            // keep input order
        if (--left === 0) resolve(results);
      }, reject);                      // first rejection wins
    });
  });
}`, note: 'The three things interviewers check: order, the empty array, and plain (non-promise) values.' },
    quiz: [
      { q: 'Three independent calls take 300, 800 and 500 ms. How long does `Promise.all` take?', options: [['About 800 ms', 'Correct. They overlap, so you wait for the slowest.'], ['About 1,600 ms', 'That is the sum, which you get by awaiting one by one.'], ['About 300 ms', 'That is `race` or `any`, which stop at the first result.']] },
      { q: 'A page has five independent widgets, and one API is down. Which fits best?', options: [['`Promise.allSettled`', 'Correct. Four widgets render, and the fifth shows an error.'], ['`Promise.all`', 'One failure rejects the whole group, so you lose the four good results.'], ['`Promise.race`', 'You would only get the first one to settle.']] },
    ],
  },
  {
    id: 'references', n: 6, cat: 'js', icon: '🪞', title: 'Equality, copies & references',
    ask: 'What is the difference between a shallow and a deep copy?',
    tagline: 'Two variables can point to the same object. Many UI bugs start there.',
    problem: "You copy a settings object with `{ ...settings }`, change the copy’s address, and the original changes too. In React, the opposite happens: you change state and the screen does not update.",
    idea: [
      "**Primitives** (strings, numbers, booleans) are compared by value. **Objects and arrays** are compared by **reference**: `{} === {}` is false, because they are two different objects.",
      "A **shallow copy** (`{ ...obj }`, `[...arr]`, `slice`) copies only the top level. Nested objects are still shared. A **deep copy** (`structuredClone`) copies everything, but costs more and cannot copy functions.",
      "React and `memo` check with `Object.is`, so they compare references. Mutating an object keeps the same reference and React sees no change. Create a new object along the changed path instead.",
    ],
    tryIt: ['Choose Spread and change the city. Did the original change?', 'Choose Assign. Is `copy === original` true?', 'Which method keeps the original fully safe?'],
    code: { title: 'Updating nested data safely', lang: 'js', src: `const user = { name: 'Asha', address: { city: 'Pune', pin: 411001 } };

// Copy only the path you change; share the rest
const moved = {
  ...user,
  address: { ...user.address, city: 'Delhi' },
};

user.address.city;       // 'Pune'
moved === user;          // false, so React sees a change

// == converts types, === does not
0 == '';                 // true
null == undefined;       // true
NaN === NaN;             // false (use Number.isNaN)` },
    answer: "Primitives are compared by value, objects by reference. A shallow copy, like the spread operator, creates a new outer object but shares nested ones, so changing a nested field affects both. A deep copy duplicates everything; I would use structuredClone, which handles dates, maps and cycles but not functions. In React I avoid both mutation and full deep copies: I copy only the path that changes, so reference checks stay cheap and unchanged parts keep their identity.",
    follow: [
      { q: 'Why not JSON.parse(JSON.stringify(obj))?', a: 'It turns dates into strings, drops `undefined` and functions, turns `NaN` into null, empties Maps and Sets, and throws on circular references.' },
      { q: 'When is == acceptable?', a: 'The one common case is `value == null`, which checks for both null and undefined. Otherwise use `===`.' },
      { q: 'Is const immutable?', a: 'No. `const` stops you reassigning the variable. The object it points to can still change. `Object.freeze` stops changes, but only at the top level.' },
    ],
    mistakes: ['Calling spread a deep copy.', 'Using `sort()` or `reverse()` on React state. They mutate; use `toSorted()` or copy first.', 'Deep-cloning all state on every update. It is slow and breaks memoisation.'],
    challenge: { q: 'Write `deepClone(value)` for objects, arrays and dates, including circular references.', hint: 'A WeakMap from original to copy solves cycles. Store the copy before you go deeper.', lang: 'js', src: `function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value);

  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);               // before recursing, for cycles
  for (const key of Object.keys(value)) {
    copy[key] = deepClone(value[key], seen);
  }
  return copy;
}`, note: 'Then say: “In production I would use `structuredClone`.” Name what this skips: Map, Set, class prototypes and symbol keys.' },
    quiz: [
      { q: '`const b = { ...a }; b.address.city = "Delhi";` What happens to `a`?', options: [['`a.address.city` is also "Delhi"', 'Correct. Spread is shallow, so `address` is shared.'], ['Nothing, `b` is independent', 'Only the top level is independent.'], ['It throws, because `a` is const', '`const` does not protect object contents.']] },
      { q: 'You run `state.items.push(x); setItems(state.items)`. Why may React not re-render?', options: [['The array reference did not change', 'Correct. `Object.is` says old and new are the same.'], ['`push` is asynchronous', '`push` runs immediately. The data did change; the reference did not.'], ['React only watches object state', 'It works with any value, as long as you pass a new one.']] },
    ],
  },
  {
    id: 'debounce', n: 7, cat: 'js', icon: '⏱️', title: 'Debounce & throttle',
    ask: 'Implement debounce. How is it different from throttle?',
    tagline: 'Fewer calls from noisy events. The most requested “write this now” question.',
    problem: "A search box calls the API on every key press. Typing “javascript” sends 10 requests, and 9 of them are wasted. A scroll handler fires dozens of times per second.",
    idea: [
      "**Debounce** waits for silence. Every new event restarts the timer, so the function runs once, after the user **stops**. Use it for search boxes, autosave and resize.",
      "**Throttle** limits the rate. It runs at most once per interval **while** events keep coming. Use it for scroll, drag and progress updates.",
      "Both are closures around a timer. Debounce can also run on the **leading** edge, which is useful for blocking double clicks.",
    ],
    tryIt: ['Type a full sentence quickly and compare the three counters.', 'Keep typing without a pause. Which counter stays at 0?', 'Raise the wait to 1,000 ms. When does it start to feel slow?'],
    code: { title: 'Throttle (leading edge)', lang: 'js', src: `function throttle(fn, wait) {
  let last = -Infinity;
  return function (...args) {
    const now = Date.now();
    if (now - last < wait) return;   // too soon, skip
    last = now;
    fn.apply(this, args);
  };
}

window.addEventListener('scroll', throttle(updateHeader, 100));
// Note: this simple version drops the final event.
// Add a trailing timer if the last position matters.` },
    answer: "Both reduce how often a function runs. Debounce waits until events stop for a set time and then runs once, so it fits search input and autosave. Throttle runs at most once per interval while events continue, so it fits scroll and drag. I implement debounce with a closure that keeps a timer id: each call clears the old timer and starts a new one. In React I also clean up the timer on unmount and keep the debounced function stable between renders, or debounce the value instead.",
    follow: [
      { q: 'Why does debounce sometimes “not work” in a React component?', a: 'Calling `debounce(...)` inside the component body creates a new function, with its own timer, on every render. Keep one instance with `useMemo` or a ref, or debounce the value in an effect.' },
      { q: 'Does debouncing remove the need to handle race conditions?', a: 'No. Two requests can still overlap when a response is slow. Abort the old request or ignore its result.' },
      { q: 'What would you use for scroll animations?', a: '`requestAnimationFrame`, which runs once per frame. To detect when an element becomes visible, use `IntersectionObserver` instead of scroll events.' },
    ],
    mistakes: ['Mixing the two up. Debounce = after it stops. Throttle = steady rate.', 'Losing `this` and the arguments in your implementation.', 'Leaving no way to cancel, so the callback fires after the component is gone.'],
    challenge: { q: 'Implement `debounce(fn, wait)` with a `cancel()` method.', hint: 'One timer id in the closure. Use a normal function so `this` passes through.', lang: 'js', src: `function debounce(fn, wait) {
  let timer;
  function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  }
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}`, note: 'Common extension: a `leading` option that runs on the first call and ignores the rest until the quiet period ends.' },
    quiz: [
      { q: 'Autosave a document while the user writes. They may type for minutes without stopping. What is the risk of a plain debounce?', options: [['It may not save until they stop, so add a maximum wait', 'Correct. Libraries offer `maxWait` for this reason.'], ['It saves on every key press', 'That is what happens with no debounce at all.'], ['It saves too often', 'Continuous typing keeps restarting the timer, so it saves too rarely.']] },
      { q: 'You want to update a progress marker while the user scrolls. Which one?', options: [['Throttle', 'Correct. It gives steady updates during the scroll.'], ['Debounce', 'The marker would stay still and then jump when scrolling stops.'], ['Neither, handle every event', 'It can work, but it wastes work on updates nobody can see.']] },
    ],
  },
  {
    id: 'typescript', n: 8, cat: 'js', icon: '🔷', title: 'TypeScript essentials',
    ask: 'What is the difference between any and unknown?',
    tagline: 'Let the compiler catch the bug before the interviewer does.',
    problem: "An API returns `null` for a deleted user and the page crashes on `user.name`. TypeScript could have caught it, but someone typed the response as `any`.",
    idea: [
      "**`any`** switches checking off. **`unknown`** means “I do not know yet”: you must check it before you use it. Prefer `unknown` for data from outside.",
      "**Narrowing** is how TypeScript follows your checks. After `if (user === null) return`, it knows `user` is not null. A **discriminated union** gives each case a shared literal field, such as `status`, so invalid combinations cannot exist.",
      "**Generics** keep the link between input and output types. And remember: types are removed when the code is built. They do **not** check API data at runtime, so validate at the edge (for example with Zod).",
    ],
    tryIt: ['Start with `any`. Where does the bug show up?', 'Switch to `User | null` and read the error.', 'See how the union forces you to handle loading and errors.'],
    code: { title: 'Make bad states impossible', lang: 'ts', src: `type User = { id: string; name: string };

// Bad: allows loading AND error AND data together
type Loose = { loading: boolean; error?: string; data?: User };

// Good: exactly one case at a time
type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; user: User };

function view(s: State): string {
  switch (s.status) {
    case 'loading': return 'Loading…';
    case 'error':   return s.message;
    case 'ready':   return s.user.name;
    default: {
      const missing: never = s;   // compile error if a case is added
      return missing;
    }
  }
}` },
    answer: "any turns type checking off, and it spreads to everything it touches. unknown is the safe version: I must narrow it before I use it, so I use it for external data. I model UI state as discriminated unions, for example loading, error or ready, so the compiler forces me to handle every case. Generics let me write reusable functions without losing types. Types disappear at build time, so I still validate API responses at runtime at the boundary.",
    follow: [
      { q: 'Interface or type?', a: 'For object shapes they are nearly the same. An `interface` can be extended by declaring it again. A `type` can also describe unions, tuples and mapped types. Pick one default for the team.' },
      { q: 'Which utility types do you use?', a: '`Partial<T>` for updates, `Pick` and `Omit` for smaller shapes, `Record<K, V>` for maps, and `ReturnType<F>` to reuse a function’s output type.' },
      { q: 'What does "structural typing" mean?', a: 'Types match by shape, not by name. Any object with the right fields fits, even if it never mentions your type.' },
    ],
    mistakes: ['Using `as User` on API data. That is a promise to the compiler, not a check.', 'Making many fields optional instead of using a union.', 'Turning `strict` off to silence errors.'],
    challenge: { q: 'Write a type-safe `groupBy(items, key)` where a wrong key is a compile error.', hint: 'Two type parameters: `T`, and `K extends keyof T`.', lang: 'ts', src: `function groupBy<T, K extends keyof T>(items: T[], key: K): Map<T[K], T[]> {
  const groups = new Map<T[K], T[]>();
  for (const item of items) {
    const group = groups.get(item[key]);
    if (group) group.push(item);
    else groups.set(item[key], [item]);
  }
  return groups;
}

const people = [
  { name: 'Asha', team: 'web' },
  { name: 'Ben', team: 'api' },
  { name: 'Chen', team: 'web' },
];
groupBy(people, 'team').get('web'); // Asha and Chen
// groupBy(people, 'age');          // compile error`, note: 'A Map avoids a trap: object keys become strings, so grouping by a number would lose its type.' },
    quiz: [
      { q: 'What is the best type for the result of `JSON.parse` on outside data?', options: [['`unknown`, then validate it', 'Correct. The compiler makes you check it first.'], ['`any`, because it could be anything', 'That is what `JSON.parse` returns by default, and it hides every mistake.'], ['`User`, using `as User`', 'A cast checks nothing. Bad data fails later, far from the cause.']] },
      { q: 'The API starts sending `age` as a string, but your type says number. When does TypeScript notice?', options: [['Never: types are gone at runtime', 'Correct. Only runtime validation catches this.'], ['When the response arrives', 'No type checks exist in the running code.'], ['At the next build', 'The build only sees your code, not the live API.']] },
    ],
  },
];
