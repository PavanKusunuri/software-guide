/* Section 1: Core language. Every `out` is verified against real Node by scripts/verify-jsprep.mjs */
export const CORE = [
  {
    id: 'types', cat: 'core', icon: '🔤', title: 'Data types & typeof',
    tagline: 'Seven primitives, one object type, and a few famous typeof surprises.',
    ask: "Opening question in many interviews. They want the list of types, why `typeof null` is `'object'`, and whether you know floating-point and `BigInt` limits.",
    idea: [
      "JavaScript has **7 primitive types**: `string`, `number`, `boolean`, `undefined`, `null`, `symbol` and `bigint`. Everything else (arrays, functions, dates, maps) is an **object**. Primitives are immutable and compared **by value**; objects are compared **by reference**.",
      "`typeof` returns a string, and has two famous quirks. `typeof null === 'object'` is a bug from the first version of JavaScript that can never be fixed without breaking the web. Arrays are also `'object'`, so use `Array.isArray()`. Functions give `'function'` even though they are objects.",
      "All numbers are 64-bit IEEE-754 floats. That is why `0.1 + 0.2 !== 0.3` and why integers are only exact up to `Number.MAX_SAFE_INTEGER` (2^53 - 1). Use `BigInt` for bigger integers, and compare floats with a tolerance. For money, store integer cents.",
      "`undefined` means **\"no value was assigned\"** (missing argument, missing property, function without `return`). `null` means **\"intentionally empty\"**. `NaN` is the one value not equal to itself, and `typeof NaN` is `'number'`.",
    ],
    codes: [{
      title: 'typeof and number surprises', src: `console.log(typeof 42, typeof 'hi', typeof true, typeof undefined);
console.log(typeof null, typeof [], typeof function () {}, typeof Symbol());
console.log(typeof 10n, typeof NaN);
console.log(Array.isArray([]), null === undefined, null == undefined);
console.log(0.1 + 0.2, 0.1 + 0.2 === 0.3, Math.abs(0.3 - (0.1 + 0.2)) < Number.EPSILON);
console.log(Number.MAX_SAFE_INTEGER, 9007199254740993n);`,
      out: `number string boolean undefined
object object function symbol
bigint number
true false true
0.30000000000000004 false true
9007199254740991 9007199254740993n`,
    }],
    traps: ["`typeof undeclaredVariable` is `'undefined'` (no error), but reading an undeclared variable throws `ReferenceError`.", "`NaN === NaN` is `false`. Use `Number.isNaN(x)`, not the global `isNaN('abc')` which coerces first.", "`new String('a')` is an object, not a primitive. `typeof new String('a')` is `'object'`. Avoid wrapper constructors."],
    qa: [
      { q: 'Why is typeof null "object"?', a: "A bug in the original implementation: values were tagged with a type bit and the null pointer shared the object tag. It was never fixed for backward compatibility. Check null with `x === null`." },
      { q: 'Primitive vs reference types?', a: "Primitives are immutable and copied by value; assigning gives an independent copy. Objects are stored on the heap and variables hold a reference, so two variables can point at the same object and mutate it." },
      { q: 'Why does 0.1 + 0.2 not equal 0.3 and how do you handle it?', a: "Binary floats cannot represent 0.1 or 0.2 exactly. Compare with `Math.abs(a - b) < Number.EPSILON`, round with `toFixed`, or keep money as integer cents (or use `BigInt` / a decimal library)." },
      { q: 'null vs undefined?', a: "`undefined` is the default \"nothing assigned yet\"; `null` is an explicit \"empty\" a programmer sets. `null == undefined` is true but `null === undefined` is false." },
    ],
    related: ['coercion', 'references'],
  },
  {
    id: 'scope', cat: 'core', icon: '🔭', title: 'var / let / const, scope & hoisting',
    tagline: 'Where a name lives, and why it exists before the line that declares it.',
    ask: "Classic output-prediction question: hoisting, the temporal dead zone and the `var`-in-a-loop trap with `setTimeout`.",
    idea: [
      "**Scope** decides where a name can be seen. `var` is **function-scoped**; `let` and `const` are **block-scoped** (inside any `{ }`). `const` stops *re-assignment*, not mutation: a `const` array can still be pushed to.",
      "**Hoisting** means declarations are processed before code runs. `var x` is hoisted and initialised to `undefined`. `function f() {}` declarations are hoisted *with their body*, so you can call them before they appear. `let`/`const`/`class` are hoisted too but stay **uninitialised** in the **temporal dead zone (TDZ)** until their line runs, so touching them early throws `ReferenceError`.",
      "A function *expression* (`var f = function(){}`) only hoists the variable, not the function, so calling it early gives `TypeError: f is not a function`.",
      "In a `for (let i...)` loop each iteration gets its **own binding** of `i`. With `var` there is a single shared `i`, which is why callbacks created in the loop all see the final value.",
    ],
    codes: [
      { title: 'Hoisting and the TDZ', src: `console.log(a);
var a = 1;
try { console.log(b); } catch (e) { console.log(e.name); }
let b = 2;
console.log(hello());
function hello() { return 'hi'; }
try { fe(); } catch (e) { console.log(e.name); }
var fe = function () {};`, out: `undefined
ReferenceError
hi
TypeError` },
      { title: 'var vs let in a loop', src: `for (var i = 0; i < 3; i++) setTimeout(() => console.log('var', i), 0);
for (let j = 0; j < 3; j++) setTimeout(() => console.log('let', j), 0);`, out: `var 3
var 3
var 3
let 0
let 1
let 2` },
    ],
    traps: ["`var` declarations at the top level of a classic script become properties of `window`; `let`/`const` do not.", "Function declarations inside blocks behave differently in sloppy vs strict mode. Avoid them.", "`typeof x` is NOT safe for a `let` variable in its TDZ; it also throws."],
    qa: [
      { q: 'Explain hoisting.', a: "The engine creates bindings for declarations before executing code. `var` is set to `undefined`, function declarations are fully available, `let`/`const`/`class` exist but cannot be accessed until initialised (TDZ)." },
      { q: 'What is the temporal dead zone?', a: "The time between entering a scope and the line where a `let`/`const`/`class` is initialised. Accessing the name in that window throws `ReferenceError`, which catches use-before-define bugs that `var` hides." },
      { q: 'Why does var in a loop with setTimeout print the same number?', a: "`var` has one binding for the whole function, so all callbacks close over the same `i`, which is `3` when the timers fire. Use `let` (a fresh binding per iteration) or an IIFE." },
      { q: 'Does const make an object immutable?', a: "No. It prevents re-assigning the variable. Use `Object.freeze` (shallow) or a deep freeze / immutable data to prevent mutation." },
    ],
    related: ['closures', 'this'],
  },
  {
    id: 'coercion', cat: 'core', icon: '🎭', title: 'Type coercion & equality',
    tagline: '`==` vs `===`, truthy vs falsy, and why `[] + {}` is not a riddle once you know the rules.',
    ask: "Expect \"what does `[] == false` give?\" style questions, and the follow-up \"which do you use and why?\".",
    idea: [
      "**Coercion** is JavaScript silently converting a value's type. `+` with any string operand does **string concatenation**; `-`, `*`, `/` always convert to **numbers**. `==` allows coercion; `===` does not.",
      "The **falsy** values are exactly eight: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN` (plus `document.all` in browsers). *Everything else is truthy*, including `'0'`, `'false'`, `[]` and `{}`.",
      "`==` follows a rule table: `null == undefined` is true and equals nothing else; if one side is a number and the other a string, the string becomes a number; booleans become numbers first; objects become primitives via `valueOf`/`toString`. That is why `'0' == false` and `[1] == 1` are both true.",
      "**Practical rule:** use `===` always. The one accepted exception is `x == null` as a shorthand for \"null or undefined\". For `NaN` and `-0` use `Object.is`.",
    ],
    codes: [{
      title: 'Coercion cheat-run', src: `console.log(1 + '2', '3' - 1, '3' * '4', true + 1, [] + {});
console.log(null == undefined, null == 0, null >= 0, NaN == NaN, [1] == 1, '' == 0, '0' == false);
console.log(Boolean(''), Boolean('0'), Boolean([]), Boolean({}), !!NaN, !!-0);
console.log(Object.is(NaN, NaN), Object.is(0, -0), [NaN].includes(NaN), [NaN].indexOf(NaN));`,
      out: `12 2 12 2 [object Object]
true false true false true true true
false true true true false false
true false true -1`,
    }],
    traps: ["`null >= 0` is true but `null == 0` is false: relational operators coerce, `==` has its own rule for null.", "`[] == ![]` is true (`![]` is `false` → 0, `[]` → '' → 0).", "`parseInt('08')` is fine today but always pass a radix; `Number('')` is `0`, `Number(' 12 ')` is 12, `Number('12px')` is `NaN`."],
    qa: [
      { q: '== vs === ?', a: "`===` compares type and value with no conversion. `==` converts types first using a complex table. Use `===` by default so code is predictable." },
      { q: 'List the falsy values.', a: "`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Empty arrays and objects are truthy." },
      { q: 'What does [] + {} and {} + [] return?', a: "`[] + {}` is `'[object Object]'` (both become strings). As a statement `{} + []` the leading `{}` is parsed as an empty block, so you get `+[]` which is `0`. Inside an expression, e.g. `({}) + []`, it is `'[object Object]'`." },
      { q: 'Difference between || and ??', a: "`||` falls back for any falsy value (so `0` and `''` are replaced). `??` falls back only for `null` / `undefined`, so `count ?? 10` keeps a legitimate `0`." },
    ],
    related: ['types', 'modern-syntax'],
  },
  {
    id: 'closures', cat: 'core', icon: '🎒', title: 'Closures',
    tagline: 'A function remembers the variables from where it was born.',
    ask: "The single most asked JS concept. Be ready to define it, give a real use (private state, memoize, debounce), and fix the loop bug.",
    idea: [
      "A **closure** is a function bundled with a reference to the **lexical environment** it was created in. Even after the outer function has returned, the inner function can still read and change the outer variables, because they are kept alive on the heap as long as something references them.",
      "Closures give you **private state** (no other code can touch `count` below), **function factories**, **partial application**, memoisation caches, `once`, debounce/throttle timers, and module patterns. React hooks are built on them too.",
      "Closures capture **variables, not values**. If the variable later changes, the closure sees the new value. That is exactly the `var` loop bug, and why stale closures appear in React effects.",
      "Memory: a closure keeps the *whole captured scope* reachable. Holding a large object you no longer need inside a long-lived closure (event listener, timer) is a classic **memory leak**.",
    ],
    codes: [
      { title: 'Private state and factories', src: `function makeCounter() {
  let count = 0;
  return { inc: () => ++count, dec: () => --count, get: () => count };
}
const c1 = makeCounter();
const c2 = makeCounter();
c1.inc(); c1.inc(); c2.inc();
console.log(c1.get(), c2.get(), c1.count);`, out: `2 1 undefined` },
      { title: 'The loop bug and two fixes', src: `const fns = [];
for (var i = 0; i < 3; i++) fns.push(() => i);
console.log(fns.map((f) => f()));

const withIife = [];
for (var k = 0; k < 3; k++) ((n) => withIife.push(() => n))(k);
console.log(withIife.map((f) => f()));

const withLet = [];
for (let m = 0; m < 3; m++) withLet.push(() => m);
console.log(withLet.map((f) => f()));`, out: `[ 3, 3, 3 ]
[ 0, 1, 2 ]
[ 0, 1, 2 ]` },
    ],
    traps: ["Closures capture the *variable*; mutating it later changes what the closure returns.", "A forgotten `setInterval` or listener that closes over big data keeps it alive forever.", "Creating a closure per item in a hot loop costs memory; share one function when the captured values are not needed."],
    qa: [
      { q: 'What is a closure?', a: "A function together with the lexical scope in which it was defined. It can access that scope's variables even after the outer function has finished executing." },
      { q: 'Real-world uses?', a: "Data privacy / module pattern, function factories, currying and partial application, memoization, once/debounce/throttle, event handlers and callbacks that need context, React hooks." },
      { q: 'How can closures cause memory leaks?', a: "The captured scope stays reachable while the closure is reachable. A long-lived callback (listener, timer, cache) that closes over large objects stops them being garbage collected. Remove listeners, clear timers, null out references." },
      { q: 'Write a function that adds N (add(2)(3) === 5).', a: "`const add = (a) => (b) => a + b;` The inner arrow closes over `a`. Extending to unlimited chaining is a common follow-up (see Currying)." },
    ],
    related: ['scope', 'hof', 'memory'],
  },
  {
    id: 'this', cat: 'core', icon: '👉', title: 'The `this` keyword',
    tagline: 'Decided by HOW a function is called, not where it is written (except arrows).',
    ask: "Guaranteed output-puzzle material. Memorise the five binding rules and their priority.",
    idea: [
      "`this` is set **at call time**. Rules, from highest to lowest priority: **1. `new`** (`this` is the fresh object) → **2. explicit** (`call`, `apply`, `bind`) → **3. implicit** (`obj.method()` so `this` is `obj`) → **4. default** (plain call: `undefined` in strict mode and modules, the global object in sloppy mode).",
      "**Arrow functions have no `this` of their own.** They use the `this` of the surrounding scope at the place they were written, and it can never be changed with `call`/`bind`. That is why they are great as callbacks inside methods and wrong as object methods or constructors.",
      "The most common bug: **losing `this`** by passing a method as a callback (`setTimeout(obj.method)`) or destructuring it (`const { method } = obj`). Fix with `bind`, an arrow wrapper, or class fields that use arrows.",
      "`bind` returns a new function with `this` (and optionally leading arguments) fixed permanently. Calling `.call` on a bound function cannot change its `this`.",
    ],
    codes: [
      { title: 'Lost this vs arrow', src: `'use strict';
function Timer() {
  this.seconds = 0;
  this.tickArrow = () => ++this.seconds;
  this.tickRegular = function () { return this === undefined ? 'lost this' : ++this.seconds; };
}
const t = new Timer();
const { tickArrow, tickRegular } = t;
console.log(tickArrow(), tickRegular());`, out: `1 lost this` },
      { title: 'call / apply / bind', src: `function greet(greeting, punct) { return greeting + ', ' + this.name + punct; }
const ada = { name: 'Ada' };
console.log(greet.call(ada, 'Hi', '!'), greet.apply(ada, ['Yo', '?']));
const bound = greet.bind(ada, 'Hey');
console.log(bound('.'), bound.call({ name: 'Bob' }, '!'));`, out: `Hi, Ada! Yo, Ada?
Hey, Ada. Hey, Ada!` },
    ],
    traps: ["Arrow functions as object methods: `this` is the outer scope, not the object.", "Callbacks to `forEach`/`map` lose `this` unless an arrow or the `thisArg` parameter is used.", "In a DOM event handler written as a normal function, `this` is the element (`event.currentTarget`); with an arrow it is not."],
    qa: [
      { q: 'How is this determined?', a: "By the call site: `new` > `call/apply/bind` > method call on an object > default binding (undefined in strict mode / global in sloppy). Arrows ignore all of this and inherit `this` lexically." },
      { q: 'call vs apply vs bind?', a: "`call(thisArg, a, b)` invokes now with arguments listed; `apply(thisArg, [a, b])` invokes now with an array; `bind(thisArg, ...)` returns a new function to invoke later." },
      { q: 'Why can\'t you use an arrow function as a constructor?', a: "Arrows have no own `this`, no `prototype` and no `[[Construct]]`, so `new` throws `TypeError`." },
      { q: 'What does this print: const f = obj.method; f()?', a: "The method is detached, so it is a plain call: `this` is `undefined` (strict/modules) or the global object, never `obj`. Accessing `this.x` gives a TypeError or `undefined`." },
    ],
    related: ['closures', 'prototypes', 'hof'],
  },
  {
    id: 'prototypes', cat: 'core', icon: '🧬', title: 'Prototypes, classes & inheritance',
    tagline: 'Objects inherit from other objects. `class` is a friendlier coat of paint.',
    ask: "\"Explain the prototype chain\" and \"is JS classical or prototypal?\" are near-universal. Be able to draw `d → Dog.prototype → Animal.prototype → Object.prototype → null`.",
    idea: [
      "Every object has a hidden link `[[Prototype]]` (read it with `Object.getPrototypeOf(obj)`; `__proto__` is the legacy accessor) to another object. When you read `obj.x` and `obj` doesn't have it, the engine walks up this **prototype chain** until it finds `x` or hits `null`.",
      "Functions used with `new` have a `prototype` property. `new F()` creates an object whose `[[Prototype]]` is `F.prototype`. Methods are placed there once and **shared** by all instances, which saves memory.",
      "`class` syntax (ES2015) is **syntactic sugar over this mechanism**: methods go on `Class.prototype`, `extends` links the prototypes, `super` calls the parent. Still, classes add real things: strict mode, non-enumerable methods, `#private` fields, `static` members, and a required `new`.",
      "`Object.create(proto)` builds an object with a chosen prototype and no constructor call. Setting a property always writes to the object itself (**shadowing**), never to the prototype; reading walks the chain.",
    ],
    demo: 'proto',
    codes: [
      { title: 'Constructor + prototype chain', src: `function Animal(name) { this.name = name; }
Animal.prototype.speak = function () { return this.name + ' makes a sound'; };
function Dog(name) { Animal.call(this, name); }
Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
Dog.prototype.speak = function () { return this.name + ' barks'; };
const d = new Dog('Rex');
console.log(d.speak(), d instanceof Animal, Object.getPrototypeOf(d) === Dog.prototype);`, out: `Rex barks true true` },
      { title: 'The same thing with class', src: `class Animal {
  #secret = 'hidden';
  constructor(name) { this.name = name; }
  speak() { return this.name + ' makes a sound'; }
  static create(n) { return new this(n); }
}
class Dog extends Animal {
  speak() { return super.speak() + ' (woof)'; }
}
const d = Dog.create('Rex');
console.log(d.speak());
console.log(typeof Animal, Object.getPrototypeOf(Dog) === Animal, d.hasOwnProperty('speak'), 'speak' in d, d.secret);`, out: `Rex makes a sound (woof)
function true false true undefined` },
    ],
    traps: ["`for...in` also walks inherited enumerable properties; guard with `Object.hasOwn(obj, key)`.", "Arrow functions as prototype methods lose `this`.", "Never mutate built-in prototypes (`Array.prototype.foo = ...`): it breaks other code. Polyfill only for standard features, guarded by an existence check."],
    qa: [
      { q: 'What is the prototype chain?', a: "The linked list of objects the engine searches when a property is not found on an object itself. It ends at `Object.prototype` and then `null`." },
      { q: 'prototype vs __proto__?', a: "`F.prototype` is a property on a constructor function: the object that will become the prototype of instances. `obj.__proto__` (or `Object.getPrototypeOf(obj)`) is the actual link from an instance to its prototype." },
      { q: 'Are ES6 classes real classes?', a: "They are syntax over prototypal inheritance. `typeof Class` is `'function'` and methods live on `Class.prototype`. Differences: not hoisted like functions, always strict, calling without `new` throws, and private `#fields`." },
      { q: 'How does instanceof work?', a: "It checks whether `Constructor.prototype` appears anywhere in the object's prototype chain." },
      { q: 'Composition vs inheritance?', a: "Prefer composition: build behaviour by combining small objects/functions, because deep inheritance couples classes tightly. Mixins and `Object.assign` are lightweight tools for this." },
    ],
    related: ['this', 'objects'],
  },
  {
    id: 'references', cat: 'core', icon: '📎', title: 'Value vs reference, copying & immutability',
    tagline: 'Why changing a "copy" can change the original.',
    ask: "\"How do you deep-clone an object?\" and \"is JS pass by value or by reference?\" are interview staples (precisely: always by value, where the value of an object variable is a reference).",
    idea: [
      "JavaScript is **always pass-by-value**. For objects, the value being copied is the **reference**. So a function can *mutate* the object you pass in, but re-assigning its parameter does not affect your variable.",
      "**Shallow copies** (`{...obj}`, `Object.assign`, `arr.slice()`, `[...arr]`) copy only the top level: nested objects are still shared. **Deep copies** duplicate everything: `structuredClone(obj)` is the modern built-in (handles Dates, Maps, Sets, cycles; throws on functions).",
      "`JSON.parse(JSON.stringify(x))` is the old trick but it loses `undefined`, functions, `Symbol`s, turns Dates into strings, drops `Map`/`Set`, and throws on cycles.",
      "**Immutability** means producing a *new* value instead of editing in place (`{ ...state, count: state.count + 1 }`). `Object.freeze` is shallow and only prevents changes; in sloppy mode failed writes are silent, in strict mode they throw.",
    ],
    codes: [
      { title: 'Shallow vs deep, and what a function can change', src: `const a = { n: 1, nested: { x: 1 } };
const b = a;
const shallow = { ...a };
const deep = structuredClone(a);
b.n = 2;
shallow.nested.x = 99;
console.log(a.n, a.nested.x, deep.nested.x);

function change(obj, num) { obj.v = 1; obj = { v: 2 }; num = 5; }
const o = { v: 0 }; let n = 0;
change(o, n);
console.log(o.v, n);`, out: `2 99 1
1 0` },
      { title: 'freeze is shallow, JSON copy is lossy', src: `const frozen = Object.freeze({ list: [1], n: 1 });
frozen.n = 2;
frozen.list.push(2);
console.log(frozen.n, frozen.list);
console.log(JSON.parse(JSON.stringify({ d: new Date(0), u: undefined, f() {} })));`, out: `1 [ 1, 2 ]
{ d: '1970-01-01T00:00:00.000Z' }` },
    ],
    traps: ["`const copy = original` copies nothing; both names point at one object.", "`Array(3).fill([])` fills with the **same** array three times.", "Spread is shallow; nested state mutated through a 'copy' causes missed re-renders in React."],
    qa: [
      { q: 'Is JavaScript pass by value or reference?', a: "Always by value. Primitives copy the value. For objects the value is a reference, so mutations through it are visible to the caller, but re-assigning the parameter is not." },
      { q: 'Ways to deep clone?', a: "`structuredClone` (best default), a recursive custom clone, `JSON.parse(JSON.stringify())` for plain JSON-safe data, or a library like lodash `cloneDeep`." },
      { q: 'Shallow vs deep copy?', a: "Shallow copies only the first level, nested objects stay shared. Deep copy recursively duplicates every level so the copy is fully independent." },
      { q: 'How do you make an object truly immutable?', a: "Recursively `Object.freeze` it (deep freeze), or use persistent data structures (Immer, Immutable.js) and treat state as read-only by convention plus `readonly` in TypeScript." },
    ],
    related: ['types', 'machine-clone'],
  },
  {
    id: 'objects', cat: 'core', icon: '🧰', title: 'Objects in depth: descriptors, getters, keys',
    tagline: 'Property attributes, `Object.*` helpers and the iteration order rules.',
    ask: "Appears as \"how do you make a property read-only / non-enumerable?\" and \"what order do keys come out in?\".",
    idea: [
      "Every property has **attributes**: `value`, `writable`, `enumerable`, `configurable`. `Object.defineProperty` lets you set them. Non-enumerable properties are skipped by `Object.keys`, `for...in` and `JSON.stringify`.",
      "**Getters and setters** let a property run code on read/write (validation, derived values). They live in the object literal or class as `get x()` / `set x(v)`.",
      "`Object.keys / values / entries` return own enumerable string keys; `Object.fromEntries` goes back. `Object.hasOwn(o, k)` is the modern `hasOwnProperty`. **Key order:** integer-like keys ascending first, then strings in insertion order, then symbols.",
      "Three levels of locking: `preventExtensions` (no new props), `seal` (no add/delete, can edit), `freeze` (no add/delete/edit). All are **shallow**.",
    ],
    codes: [{
      title: 'Descriptors, accessors, order, seal', src: `const o = { a: 1, b: 2 };
Object.defineProperty(o, 'hidden', { value: 42, enumerable: false });
console.log(Object.keys(o), o.hidden, JSON.stringify(o));

const acct = {
  _bal: 10,
  get balance() { return this._bal; },
  set balance(v) { if (v < 0) throw new RangeError('negative'); this._bal = v; },
};
acct.balance = 25;
console.log(acct.balance);

console.log(Object.keys({ b: 1, 2: 1, a: 1, 1: 1 }));
console.log(Object.entries({ x: 1, y: 2 }), Object.fromEntries([['k', 1]]));

const s = Object.seal({ p: 1 });
s.p = 2; s.q = 3; delete s.p;
console.log(s, Object.isFrozen(s), Object.isSealed(s));`,
      out: `[ 'a', 'b' ] 42 {"a":1,"b":2}
25
[ '1', '2', 'b', 'a' ]
[ [ 'x', 1 ], [ 'y', 2 ] ] { k: 1 }
{ p: 2 } false true`,
    }],
    traps: ["`for...in` iterates inherited keys; `for...of` needs an iterable (plain objects are not).", "Spread / `Object.assign` copy only own enumerable properties and invoke getters (they copy the value, not the accessor).", "Deleting an array element with `delete arr[i]` leaves a hole; use `splice`."],
    qa: [
      { q: 'How do you create a read-only property?', a: "`Object.defineProperty(o, 'x', { value: 1, writable: false })`, a getter without a setter, or `Object.freeze` for the whole object." },
      { q: 'for...in vs for...of vs Object.keys?', a: "`for...in` loops enumerable string keys including inherited ones. `for...of` loops values of an iterable (array, string, Map, Set). `Object.keys` returns own enumerable keys as an array." },
      { q: 'freeze vs seal vs preventExtensions?', a: "preventExtensions: cannot add. seal: cannot add or remove, can modify. freeze: cannot add, remove or modify. All are shallow." },
    ],
    related: ['prototypes', 'references'],
  },
];
