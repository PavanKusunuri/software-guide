/* Step-through scenes for the <Trace> player. See Trace.jsx for the format. */

const STACK = { id: 'stack', title: 'Call stack', icon: '📚', kind: 'stack' };
const LOG = { id: 'log', title: 'Console', icon: '🖥️', kind: 'log' };
const MEM = (title = 'Memory') => ({ id: 'mem', title, icon: '🧠', kind: 'table' });
const WEB = { id: 'web', title: 'Web APIs / Node APIs', icon: '⏱️', kind: 'queue' };
const MICRO = { id: 'micro', title: 'Microtask queue', icon: '⚡', kind: 'queue' };
const MACRO = { id: 'macro', title: 'Task (macrotask) queue', icon: '📬', kind: 'queue' };

export const SCENES = {
  /* ------------------------------------------------------------ call stack */
  stack: {
    code: `function square(n) {
  return n * n;
}
function sumSquares(a, b) {
  return square(a) + square(b);
}
const total = sumSquares(2, 3);
console.log(total);`,
    panels: [STACK, MEM('Global memory'), LOG],
    steps: [
      { line: 1, say: 'The file starts running inside the Global Execution Context. Function declarations are stored in memory first, so both functions already exist.', set: { stack: [{ t: 'global()', tone: 'key' }], mem: [['square', 'ƒ'], ['sumSquares', 'ƒ'], ['total', '<uninitialised>', 'warn']] } },
      { line: 7, say: 'We call sumSquares(2, 3). JS pushes a new frame on the stack with its own variables: a = 2, b = 3.', add: { stack: [{ t: 'sumSquares(2, 3)', tone: 'hot' }] } },
      { line: 5, say: 'Evaluating the return expression needs square(a) first, so JS pauses sumSquares and calls square(2).', add: { stack: [{ t: 'square(2)', tone: 'hot' }] } },
      { line: 2, say: 'square runs: 2 * 2 = 4. It returns, and its frame is popped (removed) from the stack.', drop: { stack: -1 } },
      { line: 5, say: 'Back in sumSquares: the 4 is remembered. Now square(b) is called with b = 3.', add: { stack: [{ t: 'square(3)', tone: 'hot' }] } },
      { line: 2, say: '3 * 3 = 9. Pop. sumSquares can finish: 4 + 9 = 13.', drop: { stack: -1 } },
      { line: 5, say: 'sumSquares returns 13 and is popped. Only the global frame is left.', drop: { stack: -1 }, edit: { mem: [['total', 13, 'ok']] } },
      { line: 8, say: 'console.log(total) is one more call: push, print 13, pop. The stack is empty, so the program is finished.', add: { log: ['13'] } },
    ],
  },

  /* -------------------------------------------------------------- hoisting */
  hoist: {
    code: `console.log(a);
console.log(greet());
var a = 5;
function greet() { return 'hi'; }
console.log(a);
console.log(b);
let b = 10;`,
    panels: [{ id: 'phase', title: 'Phase', icon: '🚦', kind: 'stack' }, MEM('Memory (global scope)'), LOG],
    steps: [
      { line: [3, 4, 7], say: 'PHASE 1 · CREATION. Before running anything, the engine scans the scope and sets up memory. It has not executed a single line yet.', set: { phase: [{ t: '1 · Creation (scan)', tone: 'key' }] } },
      { line: 3, say: '`var a` is registered and given the value undefined straight away. That is the "hoisting" everyone talks about.', edit: { mem: [['a', 'undefined', 'warn']] } },
      { line: 4, say: 'A function declaration is hoisted completely: name AND body. greet is usable before its line.', edit: { mem: [['greet', 'ƒ greet()', 'ok']] } },
      { line: 7, say: '`let b` is registered too, but NOT initialised. It sits in the Temporal Dead Zone (TDZ) until execution reaches its line.', edit: { mem: [['b', '⛔ TDZ', 'bad']] } },
      { line: 1, say: 'PHASE 2 · EXECUTION. Now lines run top to bottom. console.log(a): a exists but is still undefined.', set: { phase: [{ t: '2 · Execution (run)', tone: 'hot' }] }, add: { log: ['undefined'] } },
      { line: 2, say: 'greet() works before it is "written" because its whole body was hoisted.', add: { log: ['hi'] } },
      { line: 3, say: 'Execution reaches `var a = 5`. Only now does a become 5. (The declaration moved up; the assignment did not.)', edit: { mem: [['a', 5, 'ok']] } },
      { line: 5, say: 'console.log(a) now prints 5.', add: { log: ['5'] } },
      { line: 6, say: 'console.log(b): b is in the TDZ, so reading it throws.', add: { log: [{ t: 'ReferenceError: Cannot access \'b\' before initialization', tone: 'bad' }] } },
    ],
  },

  /* -------------------------------------------------------------- closures */
  closure: {
    code: `function makeCounter() {
  let count = 0;
  return function () {
    count++;
    return count;
  };
}
const next = makeCounter();
console.log(next());
console.log(next());
const other = makeCounter();
console.log(other());`,
    panels: [STACK, { id: 'mem', title: 'Heap: closed-over variables', icon: '🎒', kind: 'table' }, LOG],
    steps: [
      { line: 8, say: 'makeCounter() is called. Its frame is pushed and `count` is created inside it.', set: { stack: ['global()', { t: 'makeCounter()', tone: 'hot' }] }, edit: { mem: [['count (backpack A)', 0, 'ok']] } },
      { line: 3, say: 'It returns an inner function. That function remembers the scope it was born in, a hidden backpack holding `count`.', edit: { mem: [['next → ƒ', 'carries backpack A', 'key']] } },
      { line: 8, say: 'makeCounter() finishes and its frame is popped. A normal local variable would die here, but the inner function still points at `count`, so it survives on the heap.', set: { stack: ['global()'] } },
      { line: 9, say: 'next() runs. It finds `count` in its backpack, not in its own scope, and increments it.', set: { stack: ['global()', { t: 'next()', tone: 'hot' }] }, edit: { mem: [['count (backpack A)', 1, 'ok']] } },
      { line: 9, say: 'It returns 1 and the frame is popped.', set: { stack: ['global()'] }, add: { log: ['1'] } },
      { line: 10, say: 'Calling next() again reuses the same backpack: 1 → 2. The state persisted between calls.', edit: { mem: [['count (backpack A)', 2, 'ok']] }, add: { log: ['2'] } },
      { line: 11, say: 'Calling makeCounter() again creates a brand-new scope and a brand-new backpack. The two counters are independent.', edit: { mem: [['count (backpack B)', 0, 'ok'], ['other → ƒ', 'carries backpack B', 'key']] } },
      { line: 12, say: 'other() increments backpack B only. It prints 1, and counter A is untouched at 2.', edit: { mem: [['count (backpack B)', 1, 'ok']] }, add: { log: ['1'] } },
    ],
  },

  /* ------------------------------------------------------------------ this */
  this: {
    code: `'use strict';
const user = {
  name: 'Asha',
  hi() { return this.name; },
};
user.hi();
const f = user.hi;
f();
f.call({ name: 'Ben' });`,
    panels: [STACK, { id: 'mem', title: 'What is `this`?', icon: '👉', kind: 'table' }, LOG],
    steps: [
      { line: 6, say: 'Rule of thumb: `this` is decided by HOW a function is called, not where it is written. Here the call has a dot: user.hi().', set: { stack: ['global()', { t: 'user.hi()', tone: 'hot' }] }, edit: { mem: [['call style', 'obj.method()', 'key'], ['this', 'user', 'ok']] } },
      { line: 4, say: 'The object left of the dot becomes `this`, so this.name is "Asha".', add: { log: ['"Asha"'] } },
      { line: 7, say: 'We copy the function into a variable. Only the function is copied, not its link to `user`.', set: { stack: ['global()'] }, edit: { mem: [['f', 'ƒ hi (alone)', 'warn']] } },
      { line: 8, say: 'f() has no dot, so there is no object to become `this`. In strict mode / modules `this` is undefined…', set: { stack: ['global()', { t: 'f()', tone: 'hot' }] }, edit: { mem: [['call style', 'plain f()', 'warn'], ['this', 'undefined', 'bad']] } },
      { line: 4, say: '…and `undefined.name` throws. This is the classic "lost this" bug when passing methods as callbacks.', add: { log: [{ t: 'TypeError: Cannot read properties of undefined (reading \'name\')', tone: 'bad' }] }, set: { stack: ['global()'] } },
      { line: 9, say: 'The fix: say what `this` should be. call() (or apply/bind) sets it explicitly. Here `this` is { name: "Ben" }.', set: { stack: ['global()', { t: 'f.call({ name: "Ben" })', tone: 'hot' }] }, edit: { mem: [['call style', 'f.call(obj)', 'key'], ['this', '{ name: "Ben" }', 'ok']] } },
      { line: 4, say: 'Now it returns "Ben". Arrow functions are different: they have no `this` of their own and use the one from where they were written.', add: { log: ['"Ben"'] }, set: { stack: ['global()'] } },
    ],
  },

  /* ------------------------------------------------------------- callbacks */
  callback: {
    code: `function getUser(id, cb) {
  setTimeout(() => cb({ id, name: 'Asha' }), 100);
}
console.log('before');
getUser(1, (user) => {
  console.log('got', user.name);
});
console.log('after');`,
    panels: [STACK, WEB, MACRO, LOG],
    steps: [
      { line: 4, say: 'Synchronous code first: "before" is printed.', set: { stack: ['global()'] }, add: { log: ['before'] } },
      { line: 5, say: 'getUser is called with a callback, a function we pass in to be "called back" later.', add: { stack: [{ t: 'getUser(1, cb)', tone: 'hot' }] } },
      { line: 2, say: 'setTimeout hands the work to the browser/Node timer (not JS itself!). JS does NOT wait for the 100 ms.', add: { web: [{ t: 'timer 100ms', sub: 'then call cb', tone: 'warn' }] } },
      { line: 3, say: 'getUser returns immediately and pops off the stack. The callback hasn\'t run yet.', set: { stack: ['global()'] } },
      { line: 8, say: '"after" prints before the data arrives. That is what asynchronous means: the program keeps going.', add: { log: ['after'] } },
      { line: 8, say: 'Main script ends, the stack is empty. Meanwhile the timer finishes and moves our callback to the task queue.', set: { stack: [] }, drop: { web: 'all' }, add: { macro: [{ t: 'cb({id, name})', tone: 'key' }] } },
      { line: 5, say: 'The event loop sees an empty stack and moves the callback onto it.', drop: { macro: 'all' }, set: { stack: [{ t: 'cb(user)', tone: 'hot' }] } },
      { line: 6, say: 'The callback finally runs and prints the user. Callback = "run this later, when you have the answer".', add: { log: ['got Asha'] } },
      { line: 7, say: 'Done. Stack empty again. Nest several of these inside each other and you get "callback hell", which Promises fix.', set: { stack: [] } },
    ],
  },

  /* ------------------------------------------------------------ event loop */
  loop: {
    code: `console.log('1 start');
setTimeout(() => console.log('2 timeout'), 0);
Promise.resolve().then(() => console.log('3 promise'));
queueMicrotask(() => console.log('4 microtask'));
console.log('5 end');`,
    panels: [STACK, WEB, MICRO, MACRO, LOG],
    steps: [
      { line: 1, say: 'Run the script. Line 1 is synchronous: it runs right now.', set: { stack: ['global()'] }, add: { log: ['1 start'] } },
      { line: 2, say: 'setTimeout(…, 0): the timer is handed to the Web APIs. Even with 0 ms, its callback may only run later through the task queue.', add: { web: [{ t: 'timer 0ms', sub: 'log "2 timeout"', tone: 'warn' }] } },
      { line: 2, say: 'The timer fires almost immediately, so its callback is queued as a TASK (macrotask).', drop: { web: 'all' }, add: { macro: [{ t: 'timeout cb', sub: '2 timeout', tone: 'warn' }] } },
      { line: 3, say: 'Promise.resolve() is already fulfilled, so .then schedules its callback as a MICROTASK.', add: { micro: [{ t: 'then cb', sub: '3 promise', tone: 'key' }] } },
      { line: 4, say: 'queueMicrotask puts a callback in the same microtask queue, behind the first one.', add: { micro: [{ t: 'microtask cb', sub: '4 microtask', tone: 'key' }] } },
      { line: 5, say: 'Last synchronous line runs: "5 end". The script is not done until the stack is empty.', add: { log: ['5 end'] } },
      { line: 5, say: 'The global script finishes and the stack is empty. Rule: drain ALL microtasks before taking the next task.', set: { stack: [] } },
      { line: 3, say: 'Microtask 1 runs…', drop: { micro: 1 }, set: { stack: [{ t: 'then cb', tone: 'key' }] }, add: { log: ['3 promise'] } },
      { line: 4, say: '…then microtask 2. The queue is empty now.', drop: { micro: 1 }, set: { stack: [{ t: 'microtask cb', tone: 'key' }] }, add: { log: ['4 microtask'] } },
      { line: 2, say: 'Only now does the event loop pick the next task: the setTimeout callback. Order: sync → microtasks → tasks.', drop: { macro: 1 }, set: { stack: [{ t: 'timeout cb', tone: 'warn' }] }, add: { log: ['2 timeout'] } },
      { line: 2, say: 'Everything is empty: the loop idles until something new arrives (a click, a response, a timer).', set: { stack: [] } },
    ],
  },

  /* --------------------------------------------------------------- promise */
  promise: {
    code: `const p = new Promise((resolve) => {
  setTimeout(() => resolve(42), 100);
});
p.then((v) => v + 1)
 .then((v) => console.log(v));
console.log('sync done');`,
    panels: [{ id: 'mem', title: 'Promises', icon: '🤝', kind: 'table' }, WEB, MICRO, LOG],
    steps: [
      { line: 1, say: 'new Promise runs its executor function immediately. The promise starts PENDING: a placeholder for a future value.', edit: { mem: [['p', '⏳ pending', 'warn']] } },
      { line: 2, say: 'The executor starts a 100 ms timer and returns. resolve(42) has not been called yet.', add: { web: [{ t: 'timer 100ms', sub: 'resolve(42)', tone: 'warn' }] } },
      { line: 4, say: '.then registers a reaction and instantly returns a NEW promise (p2). Nothing runs yet; p is still pending.', edit: { mem: [['p2 = p.then(+1)', '⏳ pending', 'warn']] } },
      { line: 5, say: 'The second .then creates p3, again pending. We built a chain of promises waiting for p.', edit: { mem: [['p3 = p2.then(log)', '⏳ pending', 'warn']] } },
      { line: 6, say: 'The synchronous line runs first. Promise callbacks are never called synchronously.', add: { log: ['sync done'] } },
      { line: 2, say: '100 ms later the timer fires and calls resolve(42): p becomes FULFILLED with 42. Its reaction goes to the microtask queue.', drop: { web: 'all' }, edit: { mem: [['p', '✅ fulfilled: 42', 'ok']] }, add: { micro: [{ t: 'v => v + 1', sub: 'v = 42', tone: 'key' }] } },
      { line: 4, say: 'The microtask runs (42 + 1). Its return value fulfils p2 with 43 and schedules the next link.', drop: { micro: 1 }, edit: { mem: [['p2 = p.then(+1)', '✅ fulfilled: 43', 'ok']] }, add: { micro: [{ t: 'v => log(v)', sub: 'v = 43', tone: 'key' }] } },
      { line: 5, say: 'The last link logs 43 and returns undefined, so p3 is fulfilled with undefined. Values flow down the chain.', drop: { micro: 1 }, edit: { mem: [['p3 = p2.then(log)', '✅ fulfilled: undefined', 'ok']] }, add: { log: ['43'] } },
    ],
  },

  /* ----------------------------------------------------------------- async */
  async: {
    code: `async function main() {
  console.log('A');
  const v = await fetchNum();
  console.log('C', v);
}
function fetchNum() {
  return new Promise((r) => setTimeout(() => r(7), 100));
}
main();
console.log('B');`,
    panels: [STACK, { id: 'paused', title: 'Paused functions', icon: '⏸️', kind: 'queue' }, WEB, MICRO, LOG],
    steps: [
      { line: 9, say: 'main() is called like any function: it is pushed on the stack and starts running synchronously.', set: { stack: ['global()', { t: 'main()', tone: 'hot' }] } },
      { line: 2, say: 'It runs right up to the first await: "A" is printed immediately. Async functions are not magic; they start synchronously.', add: { log: ['A'] } },
      { line: 3, say: 'fetchNum() is called and starts a 100 ms timer, returning a pending promise.', add: { web: [{ t: 'timer 100ms', sub: 'r(7)', tone: 'warn' }] } },
      { line: 3, say: '`await` pauses main and takes it OFF the stack. Its place and local variables are saved, and control returns to the caller.', set: { stack: ['global()'] }, add: { paused: [{ t: 'main()', sub: 'waiting for promise', tone: 'warn' }] } },
      { line: 10, say: 'The caller continues: "B" prints BEFORE "C". Code after an await always runs later.', add: { log: ['B'] } },
      { line: 10, say: 'The script ends, the stack empties. Nothing blocked: the page could handle clicks right now.', set: { stack: [] } },
      { line: 7, say: '100 ms later the timer calls r(7). The promise is fulfilled, so main\'s continuation is queued as a microtask.', drop: { web: 'all' }, add: { micro: [{ t: 'resume main()', sub: 'v = 7', tone: 'key' }] } },
      { line: 3, say: 'The event loop resumes main from exactly where it paused. `v` is 7.', drop: { micro: 1, paused: 'all' }, set: { stack: [{ t: 'main() (resumed)', tone: 'hot' }] } },
      { line: 4, say: 'The rest of the function runs and prints "C 7". `await` made async code read like sync code, with promises underneath.', add: { log: ['C 7'] } },
    ],
  },

  /* ----------------------------------------------------------------- error */
  error: {
    code: `function parse(s) {
  return JSON.parse(s);
}
try {
  console.log('try');
  parse('{oops');
  console.log('never');
} catch (e) {
  console.log('caught', e.name);
} finally {
  console.log('finally');
}`,
    panels: [STACK, LOG],
    steps: [
      { line: 4, say: 'Entering a try block. JS notes "if anything throws in here, jump to catch".', set: { stack: ['global()', { t: 'try { … }', tone: 'key' }] } },
      { line: 5, say: 'Normal code runs normally.', add: { log: ['try'] } },
      { line: 6, say: 'parse() is called and pushes a frame.', add: { stack: [{ t: 'parse("{oops")', tone: 'hot' }] } },
      { line: 2, say: 'JSON.parse cannot read this text, so it THROWS a SyntaxError.', add: { stack: [{ t: 'JSON.parse(…)', tone: 'bad' }] } },
      { line: 2, say: 'The error unwinds the stack: each frame is removed while JS looks for a catch. parse has none, so we leave it. Line 7 is skipped entirely.', set: { stack: ['global()', { t: 'try { … }', tone: 'bad' }] } },
      { line: 9, say: 'A catch was found. The error object e arrives here, and its name is "SyntaxError". The program is alive again.', set: { stack: ['global()', { t: 'catch (e)', tone: 'warn' }] }, add: { log: ['caught SyntaxError'] } },
      { line: 11, say: 'finally ALWAYS runs: after success, after catch, even after a return or a re-throw. Perfect for cleanup.', set: { stack: ['global()', { t: 'finally', tone: 'ok' }] }, add: { log: ['finally'] } },
      { line: 12, say: 'Done, and the program continued as if nothing happened. Without the try/catch the whole script would have crashed at line 2.', set: { stack: ['global()'] } },
    ],
  },

  /* ------------------------------------------------------------- prototype */
  proto: {
    code: `const animal = { eats: true };
const dog = Object.create(animal);
dog.barks = true;
console.log(dog.barks);
console.log(dog.eats);
console.log(dog.fly);`,
    panels: [
      { id: 'mem', title: 'dog (own properties)', icon: '🐶', kind: 'table' },
      { id: 'p1', title: 'animal  ← dog.[[Prototype]]', icon: '🐾', kind: 'table' },
      { id: 'p2', title: 'Object.prototype  ← animal.[[Prototype]]', icon: '🧬', kind: 'table' },
      LOG,
    ],
    steps: [
      { line: 1, say: 'First we create a plain object `animal` with one property. Behind the scenes every object has a hidden link to a prototype, and animal links to Object.prototype.', edit: { p1: [['eats', 'true', 'ok']], p2: [['toString', 'ƒ'], ['hasOwnProperty', 'ƒ'], ['…', '…']] } },
      { line: 2, say: 'Object.create(animal) makes a new empty object whose prototype link points at `animal`. dog has no properties of its own yet.', edit: { mem: [['[[Prototype]]', '→ animal', 'key']] } },
      { line: 3, say: 'Assigning always writes on the object itself, never on the prototype. dog now owns `barks`.', edit: { mem: [['barks', 'true', 'ok']] } },
      { line: 4, say: 'dog.barks: look on dog first: FOUND. The lookup stops right here.', add: { log: ['true'] } },
      { line: 5, say: 'dog.eats: not on dog… follow the link to animal… FOUND there. This lookup walked one step up the prototype chain.', edit: { p1: [['eats', 'true', 'hot']] }, add: { log: ['true'] } },
      { line: 6, say: 'dog.fly: not on dog, not on animal, not on Object.prototype… next link is null. End of the chain.', edit: { p1: [['eats', 'true', 'ok']], p2: [['toString', 'ƒ', 'warn'], ['hasOwnProperty', 'ƒ', 'warn'], ['…', '…', 'warn']] }, add: { log: ['undefined'] } },
    ],
  },

  /* ------------------------------------------------------------------- new */
  new: {
    code: `class Dog {
  constructor(name) { this.name = name; }
  speak() { return this.name + ' barks'; }
}
const d = new Dog('Rex');
d.speak();`,
    panels: [
      { id: 'mem', title: 'd (the new object)', icon: '🐶', kind: 'table' },
      { id: 'p1', title: 'Dog.prototype (shared)', icon: '🧬', kind: 'table' },
      LOG,
    ],
    steps: [
      { line: 1, say: 'A class is syntax over a constructor function. Defining it creates `Dog` plus Dog.prototype, and speak() is placed on that prototype ONCE.', edit: { p1: [['constructor', '→ Dog', 'key'], ['speak', 'ƒ', 'ok']] } },
      { line: 5, say: '`new Dog("Rex")` step 1: create a fresh empty object and link its [[Prototype]] to Dog.prototype.', edit: { mem: [['[[Prototype]]', '→ Dog.prototype', 'key']] } },
      { line: 2, say: 'Step 2: run the constructor with `this` pointing at that new object. this.name = name stores an OWN property.', edit: { mem: [['name', '"Rex"', 'ok']] } },
      { line: 5, say: 'Step 3: new returns the object, and d now refers to it. Every Dog created gets its own name but shares one speak.', add: { log: [{ t: 'd = Dog { name: "Rex" }', tone: 'ok' }] } },
      { line: 6, say: 'd.speak(): not an own property, so JS climbs to Dog.prototype and finds it. `this` is d, because of the dot.', edit: { p1: [['constructor', '→ Dog', 'key'], ['speak', 'ƒ', 'hot']] }, add: { log: ['"Rex barks"'] } },
    ],
  },

  /* ------------------------------------------------------------- generator */
  generator: {
    code: `function* count() {
  console.log('start');
  const x = yield 1;
  console.log('got', x);
  yield 2;
  return 3;
}
const it = count();
it.next();
it.next('hi');
it.next();`,
    panels: [STACK, { id: 'mem', title: 'Generator object `it`', icon: '🎛️', kind: 'table' }, LOG],
    steps: [
      { line: 8, say: 'Calling count() does NOT run the body. It only creates a generator object, parked at the very start.', set: { stack: ['global()'] }, edit: { mem: [['state', 'suspendedStart', 'warn']] } },
      { line: 9, say: 'it.next() resumes the generator: its frame is pushed and the body runs until the first yield.', add: { stack: [{ t: 'count()', tone: 'hot' }] }, edit: { mem: [['state', 'running', 'hot']] } },
      { line: 2, say: '"start" is printed.', add: { log: ['start'] } },
      { line: 3, say: '`yield 1` PAUSES the generator, remembering exactly where it is, and hands 1 to the caller. The frame leaves the stack.', set: { stack: ['global()'] }, edit: { mem: [['state', 'suspendedYield', 'warn'], ['next() returned', '{ value: 1, done: false }', 'ok']] } },
      { line: 10, say: 'it.next("hi") resumes it AND sends "hi" in: the paused `yield 1` expression now evaluates to "hi".', add: { stack: [{ t: 'count() (resumed)', tone: 'hot' }] }, edit: { mem: [['state', 'running', 'hot'], ['x', '"hi"', 'ok']] } },
      { line: 4, say: 'The log shows the value that came in through next().', add: { log: ['got hi'] } },
      { line: 5, say: '`yield 2` pauses again and hands out 2.', set: { stack: ['global()'] }, edit: { mem: [['state', 'suspendedYield', 'warn'], ['next() returned', '{ value: 2, done: false }', 'ok']] } },
      { line: 11, say: 'The third next() resumes; the function reaches `return 3` and finishes.', add: { stack: [{ t: 'count() (resumed)', tone: 'hot' }] } },
      { line: 6, say: 'return ends the generator: { value: 3, done: true }. Any further next() gives { value: undefined, done: true }. A generator is single-use.', set: { stack: ['global()'] }, edit: { mem: [['state', 'completed', 'ok'], ['next() returned', '{ value: 3, done: true }', 'ok']] } },
    ],
  },
};
