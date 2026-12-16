/* "What does this print?" puzzles. `out` is verified against real Node by scripts/verify-jsprep.mjs */
export const PUZZLES = [
  { tag: 'hoisting', code: `console.log(typeof x, typeof y);
var x = 1;
function y() {}`, out: `undefined function`, why: "`var x` is hoisted and initialised to `undefined`. The function declaration `y` is hoisted with its body." },
  { tag: 'hoisting', code: `var foo = 1;
function foo() {}
console.log(typeof foo);`, out: `number`, why: "Function declarations are hoisted above `var`, but the assignment `foo = 1` runs afterwards and overwrites it." },
  { tag: 'hoisting', code: `try { typeof z; let z = 1; } catch (e) { console.log(e.name); }`, out: `ReferenceError`, why: "`z` is in the temporal dead zone, so even `typeof` throws for a `let`." },
  { tag: 'hoisting', code: `var v = 'global';
(function () {
  console.log(v);
  var v = 'local';
})();`, out: `undefined`, why: "The inner `var v` is hoisted to the top of the function and shadows the outer `v`, but it is not assigned yet." },
  { tag: 'hoisting', code: `const f = function g() { return typeof g; };
console.log(f(), typeof g);`, out: `function undefined`, why: "The name of a named function expression is only visible inside the function itself." },
  { tag: 'closures', code: `for (var i = 0; i < 3; i++) {
  setTimeout(function () { console.log(i); }, i * 10);
}`, out: `3
3
3`, why: "One shared `var i` is already `3` when the timers fire. Use `let` for a binding per iteration." },
  { tag: 'closures', code: `function Counter() {
  let c = 0;
  this.inc = () => ++c;
}
const c1 = new Counter(), c2 = new Counter();
c1.inc(); c1.inc();
console.log(c1.inc(), c2.inc());`, out: `3 1`, why: "Each `new Counter()` has its own closure over its own `c`." },
  { tag: 'closures', code: `function f(a, b = () => a) {
  var a = 2;
  return b();
}
console.log(f(1));`, out: `1`, why: "With default parameters there is a separate parameter scope. `b` closes over the parameter `a`, while `var a = 2` creates a different variable in the body scope." },
  { tag: 'this', code: `'use strict';
const o = {
  n: 'o',
  f() { return () => this.n; },
  g() { return function () { return this === undefined; }; },
};
console.log(o.f()(), o.g()());`, out: `o true`, why: "The arrow takes `this` from `f` (so `o`). The plain inner function is called without an owner, so `this` is `undefined` in strict mode." },
  { tag: 'this', code: `'use strict';
const user = { name: 'Ann', say() { return this?.name; } };
const say = user.say;
console.log(user.say(), say(), (user.say)(), (0, user.say)());`, out: `Ann undefined Ann undefined`, why: "`(user.say)()` keeps the reference so `this` is `user`. The comma operator `(0, user.say)` returns the bare function, losing the owner, just like `say()`." },
  { tag: 'this', code: `function P() { this.a = 1; return { b: 2 }; }
function Q() { this.a = 1; return 5; }
console.log(new P(), new Q());`, out: `{ b: 2 } Q { a: 1 }`, why: "A constructor that returns an **object** replaces the new instance. Returning a primitive is ignored." },
  { tag: 'async', code: `console.log(1);
setTimeout(() => console.log(2), 0);
Promise.resolve().then(() => console.log(3)).then(() => console.log(4));
console.log(5);`, out: `1
5
3
4
2`, why: "Sync code first (1, 5). Then the microtask queue drains completely, including the chained `.then` (3, 4). Only then the timer macrotask (2)." },
  { tag: 'async', code: `async function a() { console.log('a1'); await b(); console.log('a2'); }
async function b() { console.log('b'); }
a();
console.log('main');`, out: `a1
b
main
a2`, why: "`a()` runs synchronously until the first `await`. The rest of `a` is a microtask, so `main` prints before `a2`." },
  { tag: 'async', code: `setTimeout(() => console.log('t1'), 0);
setTimeout(() => console.log('t2'), 0);
Promise.resolve().then(() => {
  console.log('p1');
  setTimeout(() => console.log('t3'), 0);
});
queueMicrotask(() => console.log('p2'));
console.log('s');`, out: `s
p1
p2
t1
t2
t3`, why: "Sync `s`, then both microtasks, then timers in the order they were registered (`t3` was registered last)." },
  { tag: 'async', code: `async function run() {
  for (const n of [1, 2, 3]) { await null; console.log(n); }
}
run();
console.log('after run');`, out: `after run
1
2
3`, why: "`run()` returns at the first `await`. Each loop step resumes in a microtask, after the synchronous `after run`." },
  { tag: 'async', code: `Promise.resolve().then(() => { console.log(1); return Promise.resolve(2); }).then((v) => console.log(v));
Promise.resolve().then(() => console.log('a')).then(() => console.log('b')).then(() => console.log('c')).then(() => console.log('d'));`, out: `1
a
b
c
2
d`, why: "Returning a promise from `.then` costs about **two extra microtask ticks**, so the other chain advances `b` and `c` before `2` arrives." },
  { tag: 'async', code: `Promise.resolve(1).then(2).then((v) => console.log(v));`, out: `1`, why: "A non-function argument to `.then` is ignored, so the value passes straight through." },
  { tag: 'async', code: `Promise.reject(new Error('x'))
  .then(() => console.log('then'), () => console.log('onRejected'))
  .then(() => console.log('next'))
  .catch(() => console.log('never'));`, out: `onRejected
next`, why: "The second argument of `.then` handles the rejection and returns normally, so the chain continues as fulfilled." },
  { tag: 'async', code: `Promise.resolve('x').finally(() => 'ignored').then((v) => console.log(v));
Promise.reject(new Error('e')).finally(() => {}).catch((e) => console.log(e.message));`, out: `x
e`, why: "`finally` never changes the outcome: its return value is ignored and the original value/error passes through." },
  { tag: 'control flow', code: `function f() { try { return 'try'; } finally { console.log('finally'); } }
console.log(f());
function g() { try { throw 1; } catch { return 'catch'; } finally { return 'finally'; } }
console.log(g());`, out: `finally
try
finally`, why: "`finally` always runs, before the function actually returns. A `return` inside `finally` overrides earlier returns and throws." },
  { tag: 'coercion', code: `console.log([] + {}, 1 + null, 1 + undefined, '5' + 3, '5' - 3, +'', +'abc', +true);`, out: `[object Object] 1 NaN 53 2 0 NaN 1`, why: "`+` concatenates if either side is a string; otherwise numeric. `null` is `0`, `undefined` is `NaN`, `''` is `0`." },
  { tag: 'coercion', code: `console.log([] == false, [0] == false, [1] == true, [[]] == 0, null == false, undefined == null, NaN != NaN);`, out: `true true true true false true true`, why: "Arrays convert to strings then numbers (`[]` → `''` → 0). `null` only loosely equals `undefined`, so `null == false` is false." },
  { tag: 'coercion', code: `console.log(typeof typeof 1, typeof [] === typeof {}, typeof NaN, typeof null, typeof class {}, void 0);`, out: `string true number object function undefined`, why: "`typeof` always returns a string. Arrays and `null` are `'object'`. Classes are functions." },
  { tag: 'coercion', code: `console.log(Math.max(), Math.min(), [] + null + 1, [1, 2, 3] + [4, 5, 6]);`, out: `-Infinity Infinity null1 1,2,34,5,6`, why: "`Math.max()` with no args is `-Infinity` (identity for max). Arrays become comma-joined strings under `+`." },
  { tag: 'coercion', code: `console.log(+[], +{}, [] * 2, '3' + 4 + 5, 3 + 4 + '5');`, out: `0 NaN 0 345 75`, why: "Left-to-right: `'3' + 4` is already a string. `3 + 4` is `7` first, then `'75'`." },
  { tag: 'numbers', code: `console.log(0.1 * 3, 9007199254740992 + 1, 5 / 0, -5 % 3, 2 ** -1);`, out: `0.30000000000000004 9007199254740992 Infinity -2 0.5`, why: "Float rounding, loss of precision past 2^53, division by zero gives `Infinity`, and `%` takes the sign of the dividend." },
  { tag: 'functions', code: `console.log(['1', '7', '11'].map(parseInt));`, out: `[ 1, NaN, 3 ]`, why: "`map` passes `(value, index)`, so it runs `parseInt('7', 1)` (invalid radix → NaN) and `parseInt('11', 2)` (binary → 3)." },
  { tag: 'functions', code: `function f(a) { arguments[0] = 99; return a; }
function g(a) { 'use strict'; arguments[0] = 99; return a; }
console.log(f(1), g(1));`, out: `99 1`, why: "In sloppy mode `arguments` is linked to the parameters. In strict mode it is not." },
  { tag: 'arrays', code: `const a = [1, 2, 3];
a[10] = 11;
console.log(a.length, a.filter(() => true).length, a.indexOf(undefined), a.includes(undefined));`, out: `11 4 -1 true`, why: "Holes are skipped by `filter` and `indexOf`, but `includes` treats them as `undefined`." },
  { tag: 'arrays', code: `console.log([1, 2] == '1,2', [10, 9, 1].sort(), [3, 2, 1].sort() === [3, 2, 1].sort(), [...'abc'].reverse().join(''));`, out: `true [ 1, 10, 9 ] false cba`, why: "Default `sort` compares strings. Two different array objects are never `===` equal." },
  { tag: 'objects', code: `const o = { b: 1, 1: 1, a: 1, [Symbol('s')]: 1, 0: 1 };
console.log(Object.keys(o).join());`, out: `0,1,b,a`, why: "Integer-like keys come first in ascending order, then string keys in insertion order. Symbols are not included in `Object.keys`." },
  { tag: 'objects', code: `const k1 = {}, k2 = { a: 1 };
const o = {};
o[k1] = 'x';
o[k2] = 'y';
console.log(Object.keys(o), o['[object Object]']);`, out: `[ '[object Object]' ] y`, why: "Object keys are strings, so both objects become `'[object Object]'`. Use a `Map` for object keys." },
  { tag: 'objects', code: `const a = { x: 1 };
const b = a;
delete b.x;
console.log(a.x, a === b, {} === {}, [] === []);`, out: `undefined true false false`, why: "`a` and `b` are the same object. Two separate literals are never strictly equal." },
  { tag: 'objects', code: `const a = { n: { v: 1 } };
const b = { ...a };
b.n.v = 2;
console.log(a.n.v, structuredClone(a) === a);`, out: `2 false`, why: "Spread is shallow, so the nested object is shared. `structuredClone` creates a new object." },
  { tag: 'prototypes', code: `function F() {}
F.prototype.x = 1;
const a = new F(), b = new F();
a.x = 2;
console.log(a.x, b.x, F.prototype.x);
F.prototype.x = 5;
console.log(a.x, b.x);`, out: `2 1 1
2 5`, why: "Assigning `a.x` creates an own property (shadowing). Reads of `b.x` still walk to the prototype, so they see later changes." },
  { tag: 'classes', code: `class A {
  static count = 0;
  constructor() { A.count++; }
  get double() { return A.count * 2; }
}
new A(); new A();
console.log(A.count, new A().double);`, out: `2 6`, why: "Arguments are evaluated left to right: `A.count` is `2` first, then a third instance is created and `double` reads `3 * 2`." },
];
